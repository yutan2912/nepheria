// 戦いの記録。1戦に1つ、この端末の IndexedDB(nepheria-senki)に残す。ここからは送らない。送るのは表のページ(okuru.js)。読むのは 試す/senki/matomeru.mjs
//   裏の頁  utsusu(前の版で遊んだ分を1度だけ写す) → tsukeru(1戦の記録を始める。同じ部屋の記録があれば続きを書く)
//   表のページ  utsusu → ids → toridasu
// 記録でつまずいても対戦を止めない。外へ出す関数は、例外を投げない。
// 入れない物: 頭脳の考えの中身、口座の鍵、利用者とキャラの id
import { F } from '../basho.js';
import { listRecords } from './heya.js';
import { foeOf, tomoOf } from './nimotsu.js';
import { na } from '../gamen/tachie.js';

const DB = 'nepheria-senki', NOKOSU = 200, GYOU = 4000, BAN = 1200, SHURUI = 60, SUMI = 'nepheria.senki.utsushita';
// 裏の頁は shim が置き場の名に印を足すので、表の頁の側の物を使う。置き場が1つになり、始める画面からそのまま読める
const omote = (() => { try { return globalThis.__nativeLocalStorage && parent !== window && parent.indexedDB ? parent : window; } catch { return window; } })();
const idb = () => omote.indexedDB, hako = () => globalThis.__nativeLocalStorage ?? localStorage;
const HAN = { shirushi: /\/(solo[^/]*)\/seki\//.exec(import.meta.url)?.[1] ?? '', hontai: F.main ?? '' };

// ---- 置き場 ----
let dbP = null;
const hiraku = () => (dbP ??= new Promise((ok, no) => {
  const r = idb().open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('sen', { keyPath: 'id' }).createIndex('hajime', 'hajime');
  r.onsuccess = () => { const d = r.result; d.onversionchange = d.onclose = () => { d.close(); dbP = null; }; ok(d); };
  r.onerror = r.onblocked = () => no(r.error ?? new Error('記録の置き場を開けない'));
}).catch((e) => { dbP = null; throw e; }));
const tx = async (mode, f) => { const d = await hiraku(); return new Promise((ok, no) => { const t = d.transaction('sen', mode), q = f(t.objectStore('sen')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); };
const yomu = (id) => tx('readonly', (s) => s.get(id)), kaku = (r) => tx('readwrite', (s) => s.put(r));
/** 外へ出す形。続きを書くための控えと、駒の番号を除く */
const hadaka = ({ tk, shita, ...r }) => ({ ...r, hito: r.hito?.map(({ k, ...h }) => h) });
/** 残っている記録の番号。新しい順 */
export const ids = async () => (await tx('readonly', (s) => s.index('hajime').getAllKeys())).reverse();
export const toridasu = async (id) => { const r = await yomu(id); return r && hadaka(r); };
/** 新しい方から200戦まで */
const herasu = () => tx('readwrite', (s) => { let n = 0; s.index('hajime').openKeyCursor(null, 'prev').onsuccess = (e) => { const c = e.target.result; if (!c) return; if (++n > NOKOSU) s.delete(c.primaryKey); c.continue(); }; });

/** 例外の文から、部屋の名などが入る # の後ろを除く */
const fumi = (e, n = 400) => String(e?.stack && !String(e.stack).includes(String(e.message)) ? e.message + '\n' + e.stack : e?.stack ?? e?.message ?? e).replace(/#[\w%=&.:-]{8,}/g, '').slice(0, n);
const nanidoNa = (foe, id) => foe?.levels?.find((l) => l.id === id || l.name === id)?.name ?? foe?.levels?.[0]?.name ?? '';
const atama = (r) => { const foe = foeOf(r); return { v: 1, id: r.room, han: HAN, hajime: r.createdAt ?? Date.now(), owari: null, aite: foe?.name ?? r.foe, nanido: nanidoNa(foe, r.level), pc: na(r.pcName ?? ''), ...(r.makase ? { makase: true } : {}), tomo: tomoOf(r).map((x) => (x.v === 'hito' ? '招待した人' : na(x.name) || (x.v === 'kain' ? 'カイン' : x.v.startsWith('pc:') ? '味方のPC' : x.v))) }; };

/** NPC設定の要点。中身の違いは shirushi で見分ける(どの設定で動いていたかを、後から突き合わせるため) */
const setteiGist = (v) => { const g = Array.isArray(v.genri) ? v.genri : [], s = JSON.stringify([v.yaku, v.ichi, v.mamoru, v.jiku, g]); let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return { yaku: v.yaku ?? null, ichi: v.ichi ?? null, mamoru: v.mamoru ?? null, jiku: (v.jiku ?? []).map((x) => x?.id ?? x), genri: g.length, off: g.filter((x) => x?.on === false).length, shirushi: h.toString(36) }; };

// ---- 1戦の記録 ----
/** isHito は、その駒を今、人が動かしているか。返す物の関数は、どれも例外を投げない。
 *  yomi は、頭脳がこのページで何手考え(te)、何回読み(kai)、何ms使ったか(ms)。遅いPCで読めていない人が居るかを、後から見るため */
export async function tsukeru({ record, isHito, log = () => {}, yomi, kikai, npc }) {
  const mamoru = (f) => (...a) => { try { return f(...a); } catch (e) { log('戦いの記録', String(e)); } };
  let r = null; try { r = await yomu(record.room); } catch (e) { log('戦いの記録', String(e)); }
  const moto = r; if (!r || r.mae) r = { ...atama(record), ...(r?.chat ? { chat: r.chat } : {}), kekka: null, round: 0, hito: [], log: [], ban: [], taore: [], kotowari: [], reigai: [] };
  if (moto) (r.saikai ??= []).push(Date.now()); // 途中で開き直した時刻
  r.han = HAN;
  const yomiMae = moto?.yomi ?? {}, yomiKaku = () => { try { const k = kikai?.(); if (k) r.kikai = k; } catch { /* 端末の様子は無くてもよい */ } for (const h of r.hito) { try { const v = npc?.(h.k); if (v) h.npc = setteiGist(v); } catch { /* 設定は無くてもよい */ } } const y = yomi?.(); if (y) r.yomi = Object.fromEntries(Object.entries(y).map(([k, v]) => [k, k === 'hito' ? v : v + (yomiMae[k] ?? 0)])); };   // 途中で開き直すと0から数え直すので、前の分に足す
  const ban = new Map(r.hito.map((h, i) => [h.k, i])), shita = new Set(r.shita ?? []);
  let tk = r.tk ?? '', machi = 0, kaiteru = null, mada = false, shirase = r.round, yasumi = false;
  /** 送る部分(表のページの okuru.js)に、書けた事を知らせる */
  const shiraseru = () => { try { omote.dispatchEvent(new omote.Event('nepheria-senki')); } catch { /* 送るのが遅れるだけ */ } };
  const hozon = async () => { if (kaiteru) { mada = true; return kaiteru; } kaiteru = (async () => { do { mada = false; try { await kaku(r); } catch (e) { log('戦いの記録', String(e)); } } while (mada); })().finally(() => { kaiteru = null; }); return kaiteru; };
  const ato = () => { machi ||= setTimeout(() => { machi = 0; hozon(); }, 3000); };
  const down = (a) => !!(a.dead || a.incapacitated);
  const names = (l) => [...new Set((l ?? []).map((x) => (typeof x === 'string' ? x : x?.name)).filter(Boolean))];

  /** その場に居る全員を名簿に載せる。k は駒の番号で、人や口座の id は入らない */
  function meibo(st) {
    for (const a of Object.values(st.actors)) {
      if (ban.has(a.id)) continue; ban.set(a.id, r.hito.length);
      r.hito.push({ k: a.id, na: a.name, shu: a.summoner || a.summonKind ? '召喚物' : a.side === 'foe' ? '相手' : isHito(st, a.id) ? '人' : '味方', gawa: a.side, hp: a.hp?.max ?? 0, mp: a.mp?.max ?? 0,
        jumon: names((a.spells ?? []).map((id) => st.spells?.[id]?.name ?? id)), buki: names(a.weapons), af: names((a.equipment ?? []).map((x) => x.item ?? x)).filter((n) => !names(a.weapons).includes(n)) });
    }
  }
  /** 規則の記録の、足された分だけを足す。書き留めから少し前の場面へ戻った時は、戻った所まで切ってから足す */
  function kiroku(l) {
    const onaji = (i, j) => i >= 0 && j >= 0 && r.log[i][1] === l[j]?.text && r.log[i][0] === l[j]?.kind; let n = r.log.length;
    if (r.log.length >= GYOU) return;
    if (n > l.length || (n && !onaji(n - 1, n - 1))) { n = Math.min(n, l.length); while (n && !(onaji(n - 1, n - 1) && (n < 2 || onaji(n - 2, n - 2)))) n--; r.log.length = n; }
    for (const x of l.slice(n, GYOU)) r.log.push([x.kind, x.text]);
  }
  const kenri = (x) => (x === 'ready' ? 1 : x === 'used' || x === 'spent' || !x ? 0 : x);
  // 場面を後で作り直すための細かい控え。前のターンと同じ物は 0 と書く
  const mae = new Map(), onaji = (k, v) => { const t = JSON.stringify(v); if (mae.get(k) === t) return 0; mae.set(k, t); return v; };
  /** 駒の、数字に出ない物。j=付いている状態[名, 数, 続き方, ラウンド] h=この戦いで払ったHP d=[黙っているラウンド, 限界詠唱中] u=使った回数 t=今は使えない呪文 m=品の残り */
  const komaka = (a) => {
    const o = {}, j = (a.effects ?? []).filter((e) => !e.standing && !e.suspended && e.duration?.type !== 'permanent').map((e) => [e.name, e.stacks ?? 1, e.duration?.type ?? '', e.duration?.rounds ?? e.duration?.untilRound ?? 0]), t = Object.entries(a.spellStates ?? {}).filter(([, v]) => v?.unusable).map(([i, v]) => [i, v.unusable]), m = Object.entries(a.inventory ?? {}).filter(([, v]) => v > 0);
    if (j.length) o.j = j; if (a.hpPaidCombat) o.h = a.hpPaidCombat; if (a.castLockRounds || a.limitCasting) o.d = [a.castLockRounds ?? 0, a.limitCasting ? 1 : 0]; if (Object.keys(a.spellUses ?? {}).length) o.u = a.spellUses; if (t.length) o.t = t; if (m.length) o.m = m; return o;
  };
  /** 盤に置かれた物。[名, 種類, 置いた者, 続くラウンド, マスの並び, 体力] */
  const okare = (st) => (st.placed ?? []).map((z) => [z.name, z.kind, ban.get(z.ownerId) ?? -1, z.untilRound ?? 0, (z.cells ?? []).map((c) => [c.x, c.y]), z.hp?.now ?? z.hp ?? null]);
  /** 場に書かれるたびに呼ぶ */
  const mita = mamoru((st) => {
    if (!st?.inCombat || r.kekka) return; meibo(st); kiroku(st.log ?? []); r.round = st.round.number;
    for (const a of Object.values(st.actors)) { if (!down(a)) shita.delete(a.id); else if (!shita.has(a.id)) { shita.add(a.id); r.taore.push([ban.get(a.id), st.round.number]); } } r.shita = [...shita];
    const k = [st.round.number, st.round.phase === 'turns' ? st.round.activeIndex : st.round.phase].join('/'); if (k === tk) return ato();
    tk = r.tk = k; yomiKaku(); const te = st.round.phase === 'turns' ? st.round.order?.[st.round.activeIndex] : null;
    if (r.ban.length < BAN) r.ban.push([st.round.number, te ? ban.get(te) ?? -1 : -1, Date.now() - r.hajime, Object.values(st.actors).map((a) => [ban.get(a.id), a.hp?.now ?? 0, a.mp?.now ?? 0, a.resist?.current ?? 0,
      (a.barriers ?? []).reduce((n, b) => n + (Number(b.value ?? b.amount ?? b.now ?? b.hp?.now ?? b.hp ?? b.remaining) || 0), 0), a.pos?.x ?? null, a.pos?.y ?? null, kenri(a.economy?.actionRight), kenri(a.economy?.moveRight), down(a) ? '倒' : a.isolated || a.banished ? '離' : '', onaji(a.id, komaka(a))]), onaji('盤', okare(st))]);
    const kawatta = shirase !== r.round; shirase = r.round; hozon().then(() => { if (kawatta) shiraseru(); });
  });
  const kazoeru = (l, k, more) => { const x = l.find((y) => y.fumi === k.fumi && y.te === k.te && y.dare === k.dare); if (x) x.n++; else if (l.length < SHURUI) l.push({ ...k, n: 1, ...more }); ato(); };
  const teNa = (st, its) => its.map((x) => x.type + (x.spellId ? '《' + (st?.spells?.[x.spellId]?.name ?? x.spellId) + '》' : '')).join('+');
  /** 断られた手。同じ手の同じ理由は、数だけ増やす */
  const kotowari = mamoru((st, its, riyuu) => { const it = its[0] ?? {}, a = st?.actors?.[it.attack?.attackerId ?? it.actorId ?? it.casterId ?? it.attackerId ?? it.holderId ?? it.shooterId]; kazoeru(r.kotowari, { fumi: String(riyuu).slice(0, 200), te: teNa(st, its), dare: a?.name ?? '' }, { hito: !!a && !!isHito(st, a.id), round: st?.round?.number ?? 0 }); });
  // ResizeObserver の知らせは、ブラウザが描画を1コマ送っただけの物で、例外ではない
  const reigai = mamoru((doko, e) => /^ResizeObserver loop/.test(String(e?.message ?? e)) || (kazoeru(r.reigai, { fumi: fumi(e), te: doko, dare: '' }, { round: r.round }), yasumi || (yasumi = true, setTimeout(() => hozon().then(shiraseru), 5000), setTimeout(() => { yasumi = false; }, 90000))));   // 例外で止まった対戦も届くように、次のラウンドを待たずに送る

  // 表の頁と裏の頁の両方の、捕まらなかった例外と console.error
  for (const [w, na] of new Map([[window, '裏'], [omote, '表']])) mamoru(() => {
    w.addEventListener('error', (e) => { if (e.error || e.message) reigai(na, e.error ?? e.message); });
    w.addEventListener('unhandledrejection', (e) => reigai(na, e.reason));
    const c = w.console.error; w.console.error = function (...a) { reigai(na, a.map((x) => fumi(x)).join(' ')); return c.apply(this, a); };
    w.addEventListener('pagehide', () => { hozon(); });
  })();
  /** 規則に渡した手のうち、断られた物を全部見る。人の手も頭脳の手もここを通る */
  const kiku = mamoru((compute) => { const f = compute.runIntents; compute.runIntents = async function (st, its, ...x) { const q = await f.call(this, st, its, ...x); if (q?.rejections?.length) kotowari(st, its, q.rejections[0].reason ?? '断られた'); return q; }; });
  /** more は、終わり方の印({ tooryou: true } など) */
  const owari = async (kekka, round, st, more = {}) => { try { mita(st); yomiKaku(); Object.assign(r, more); r.kekka = kekka; r.round = round; r.owari = Date.now(); r.saigo = Object.values(st?.actors ?? {}).filter(down).map((a) => ban.get(a.id)); await hozon(); shiraseru(); } catch (e) { log('戦いの記録', String(e)); } };
  await Promise.race([hozon().then(herasu).catch((e) => log('戦いの記録', String(e))), new Promise((ok) => setTimeout(ok, 1500))]);
  /** 頭脳が時間に追われて決めた手。計画どおりに読み切れた手は書かない。[ラウンド, 誰, 決め方, かかったms] */
  const isoida = mamoru((st, id, note, ms) => { const k = /^早指し/.test(note) ? '早指し' : /^既定/.test(note) ? '既定' : /途中\d+人/.exec(note)?.[0]; if (k && (r.isoida ??= []).length < 300) r.isoida.push([st?.round?.number ?? 0, ban.get(id) ?? -1, k, Math.round(ms ?? 0)]); });
  return { mita, kotowari, reigai, kiku, owari, isoida };
}

// ---- 前の版で遊んだ分 ----
/** 部屋に残っている、対戦の流れの文。[名前, 文] の並び。アプリが書いた文だけで、人が打った文は写さない。部屋の置き場が無ければ空 */
async function chatOf(room) {
  const n = 'solo-kp:nepheria-rooms'; if (!(await idb().databases()).some((d) => d.name === n)) return [];
  const d = await new Promise((ok, no) => { const q = idb().open(n); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  try {
    const l = await new Promise((ok, no) => { const q = d.transaction('roomParts').objectStore('roomParts').index('roomId').getAll(room); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }), out = [];
    for (const { text } of l) { if (typeof text !== 'string' || !text.includes('<chat')) continue; for (const c of new DOMParser().parseFromString(`<x>${text.replace(/<\?xml[^>]*\?>/g, '')}</x>`, 'text/xml').querySelectorAll('chat')) { const t = c.textContent.trim(); if (t && (c.getAttribute('tag') ?? '').includes('system-message')) out.push([+c.getAttribute('timestamp') || 0, (c.getAttribute('name') ?? '').replace(/^@i18n:.*/, 'システム'), t.slice(0, 600)]); } }
    return out.sort((a, b) => a[0] - b[0]).slice(-1500).map(([, a, b]) => [a, b]);
  } finally { d.close(); }
}
/** 新しい版を初めて開いた時に1度だけ、勝ちの一覧と、残っている部屋の記録を写す。片付け(katazuke.js)の前に呼ぶ。ima は、これから記録を始める部屋(写さない) */
export async function utsusu(ima = '') {
  try {
    if (hako().getItem(SUMI)) return; const rs = listRecords().filter((r) => r.room !== ima && r.state !== 'new' && foeOf(r) && foeOf(r).kind !== 'kunren'), aru = new Set(await tx('readonly', (s) => s.getAllKeys()));
    for (const r of rs) if (!aru.has(r.room)) { aru.add(r.room); let chat = []; try { if (!tomoOf(r).some((x) => x.v === 'hito')) chat = await chatOf(r.room); } catch { /* 文が取れなくても、勝敗は写す */ } await kaku({ ...atama(r), han: null, mae: true, kekka: r.state === 'playing' ? null : r.state, round: r.round ?? 0, ...(chat.length ? { chat } : {}) }); }
    let wins = []; try { wins = JSON.parse(hako().getItem('nepheria.solo.houshuu') ?? 'null')?.wins ?? []; } catch { /* 無いのと同じ */ }
    for (const w of wins) if (w?.room && w.room !== ima && !aru.has(w.room)) { aru.add(w.room); const foe = foeOf(w); await kaku({ v: 1, id: w.room, han: null, mae: true, hajime: w.at, owari: w.at, aite: foe?.name ?? w.foe, nanido: nanidoNa(foe, w.level), pc: na(w.pcName ?? ''), tomo: Array(+w.tomo || 0).fill('味方'), kekka: 'win', round: 0 }); }
    hako().setItem(SUMI, '1');
  } catch (e) { console.warn('[抽出戦闘] 前の版の記録を写せない', e); }
}

// ---- 書き出し ----
export async function kazu() { try { return await tx('readonly', (s) => s.count()); } catch { return 0; } }
/** 残っている記録を全部、1つのファイルにして落とす */
export async function kakidasu(pc = '') {
  const sen = (await tx('readonly', (s) => s.getAll())).sort((a, b) => b.hajime - a.hajime).map(hadaka);
  const d = new Date(), hi = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join(''), a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ format: 'nepheria-senki', v: 1, kakidashi: d.toISOString(), pc, sen })], { type: 'application/json' }));
  a.download = `抽出戦闘の記録_${pc.replace(/[\\/:*?"<>|\s]+/g, '') || '名無し'}_${hi}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  return { na: a.download, kazu: sen.length };
}
