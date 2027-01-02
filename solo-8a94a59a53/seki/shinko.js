// 進行役。裏の頁の中で、KPの代わりに戦闘を始め、敵と味方NPCを頭脳で動かし、終わらせる。
// 決める材料はいつも規則の状態だけなので、読み込み直しても続きから動く。
import { load, url, cls } from './mitsukeru.js';
import { ROOM, JIBUN, makase, sleep, until, patchRecord, pcIds, kyakuSeki, readKaki, writeKaki, readUtsushi, writeUtsushi } from './heya.js';
import { kosoji } from './katazuke.js';
import * as senkiB from './senki.js';
import * as honmono from '../atama/atama.js';
import { hope, lifter, raises, canPay, tomatteru } from '../atama/engine.js';
import { tsutsumu } from '../atama/harai.js';
import { levelOf, tomoOf, tomoFuda, tsureOf, heyaE } from './nimotsu.js';
import { tsutaeru, matsuBun, modottaBun, yomuKoro } from './shirase.js';
import { na } from '../gamen/tachie.js';
import { mikata, teki, koudou, masuNo } from '../gamen/tsuyosa.js';
import { fuda, tsureFuda } from './nakama.js';
import { kokuinNo, tsukete } from '../atama/sabukon.js';

const WAIT_MAX = 4000;       // 演出を待つ上限
const OSOI = { max: 9000, yomu: 1400, aruku: 400, te: 800, wari: 700 };   // ゆっくりの間(ms)。演出を待つ上限、結果を読む間、歩いただけの後と前、字幕を出してから手を動かすまで、割り込みの前
const THINK_MAX = 12000;     // 1回の考える時間の上限。越えたら頭脳を作り直して既定の手で進む
const DECIDE_MAX = 18000;    // 1つの場面に使う時間の上限(断られて聞き直す分も入る)
const STEPS_MAX = 40;        // 1手番の手数の上限
const REJECT_MAX = 3;

const withLimit = (p, ms, what) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error(what + ' が時間切れ')), ms); })]).finally(() => clearTimeout(t)); };
const base = (id) => String(id).split('|')[0].replace(/#[0-9]+$/, '');

/** kunren は訓練場の時だけ渡る。{ brain: 標的の頭脳, ura: 計測と道具 } */
export async function shinko({ S, record, packs, foe, kunren = null, Session }) {
  const brain = kunren?.brain ?? honmono;
  const log = (...a) => { S.log.push([Math.round(performance.now()), ...a]); if (S.log.length > 600) S.log.splice(0, 200); };
  const combat = await until(() => S.combat, 20000);
  if (!combat) throw new Error('戦闘のまとめ役が作られなかった');
  const session = combat.injector.get(Session);
  const { GameCharacter } = await load('chara'), { ObjectStore } = await load('store');
  const { dataLibrary } = await load('dictionary');
  const pieces = () => ObjectStore.instance.getObjects(GameCharacter);
  const main = (a) => !a.summoner && !a.summonKind;
  const KAWARI = record.kawari ?? 30, inai = new Map(), nanori = new Map(); let modotta = null, nushiMemo = '';   // 招いた人が抜けた時の物。待つ秒数、持ち主 → 抜けた時刻、持ち主 → 名、最後に戻った人
  const piece = (id) => ObjectStore.instance.get(id);
  const page = () => { try { return parent !== window ? parent.__nepSoloPage : null; } catch { return null; } };
  // 保存できない端末(プライベートブラウズなど)では、保存が返って来ない事がある。待ち続けて対戦を止めない
  const save = (all = true) => withLimit(Promise.resolve(session.saveNow(all)), 6000, '保存').catch((e) => { log(String(e?.message ?? e)); return false; });
  // 本体の自動の手は使わない。頭脳と二重に答えてしまう
  combat.autoNpc.set(false); combat.autoOpportunity.set(false);

  // ---- 部屋が出来るのを待つ ----
  const ready = await until(async () => session.dataLoaded && (await packs.get(ROOM))?.applied, 45000, 100);
  if (!ready) throw new Error('部屋が出来なかった');
  await dataLibrary.ready();
  const entry = await packs.get(ROOM), placed = Object.entries(entry.pieceIds ?? {});
  const keys = Object.fromEntries(placed.map(([k, id]) => [id, k])), bosses = (foe.boss ?? []).map((k) => entry.pieceIds?.[k]).filter(Boolean);
  const tsure = new Set();   // 写しから出した、NPCの味方(カインなど)の駒
  if (!combat.isInCombat() && (!placed.length || !placed.every(([, id]) => piece(id)))) {
    // 部屋を作った直後に閉じられると、荷物は「置いた」のに部屋の保存が間に合っていない事がある。まっさらから作り直す
    const n = +(sessionStorage.getItem('solo.redo') ?? 0);
    if (n >= 2) throw new Error('相手の駒が無い');
    sessionStorage.setItem('solo.redo', String(n + 1));
    S.stage = 'redo'; await session.remove(ROOM); location.reload(); return;
  }
  const MANEKI = kyakuSeki(record);   // 招待の席の数。0 なら、これまでの1人の対戦
  const ura = kunren ? await kunren.ura.tsunagu({ S, combat, piece, log }) : null;
  let yameta = false, owaru = false, yame; const yamete = new Promise((ok) => { yame = ok; });   // 投了したか、終わらせ始めたか、投了を待つ約束
  const utsushi = senkiB.utsusu(kunren ? '' : ROOM);
  const senki = kunren ? null : await senkiB.tsukeru({ record, isHito: isPlayers, log, kikai: () => page()?.kikai?.(), yomi: () => { const a = S.atama, x = a?.stat; return x ? { te: x.thinks, kai: x.iters, ms: Math.round(x.ms), haya: x.quick, tochuu: x.tochuu ?? 0, kitei: x.defaults, koware: x.caught + x.errors + x.remade, hito: a.team?.length ?? 0 } : null; }, npc: (id) => S.npc?.[id] ?? null }).catch((e) => { log('戦いの記録', String(e)); return null; });   // 1戦の記録。訓練場は残さない
  tsutsumu(combat.compute);   // 敵が《呪文貫き》などで狙われた時、払うと動けなくなるなら代金を断る
  guardChoices(combat, log);
  const kaki = ura ? [] : readKaki(); keepResults(); // 訓練場は、書き留めずに保存だけする
  skipAllies(); senki?.kiku(combat.compute);
  const mise = kunren ? null : await import('./akasu.js'); if (mise) try { for (const c of pieces()) if (c.location.name === 'table') mise.hiraku(combat, c); } catch (e) { log('値の開示', String(e)); console.error('[抽出戦闘]', e); }   // 訓練場は ura.js が開く
  try { await (await import('./ura-naosu.js')).uraNaosu({ combat, S, log }); } catch (e) { log('裏の直し', String(e)); console.error('[無人バトル]', e); }
  try { (await import('../enshutsu/ura.js')).tsukeru(combat, log); } catch (e) { log('専用の演出', String(e)); console.error('[抽出戦闘] 専用の演出', e); }
  if (!ura) try { const m = await import('./mamoru.js'); await m.mamoru({ combat, piece, log }); await m.tateru({ S, combat, log }); } catch (e) { log('駒の数字', String(e)); console.error('[無人バトル]', e); }
  const mate = await tomo();
  await heyaNoE();
  await saveKaki(true);
  await sleep(60); // 送り待ちの物を出し切ってから開く
  S.stage = 'room'; S.door = true;

  // ---- 遊ぶ人の駒が来たら始める ----
  const bring = new Set(pcIds(record)), need = bring.size + MANEKI, kita = new Map();   // kita: 駒 → 来た順
  /** 遊ぶ人の駒。立てた人は記録の人数分、招いた人は、つながっている人の1人1体(選び直して来た人は、後に出した方) */
  const mine = () => {
    const l = pieces().filter((c) => c.hasOwner && c.location.name === 'table'); if (!MANEKI) return l; const hito = new Map();
    for (const c of l) if (!bring.has(c.getAttribute('libraryId'))) { if (!kita.has(c.identifier)) kita.set(c.identifier, kita.size); const o = hito.get(c.owner); if (c.ownerIsOnline && (!o || kita.get(o.identifier) < kita.get(c.identifier))) hito.set(c.owner, c); }
    return [...l.filter((c) => bring.has(c.getAttribute('libraryId'))), ...hito.values()];
  };
  if (MANEKI) await manekiSuru(mine);
  S.pcOnTable = () => mine().length; S.onTable = (id) => pieces().some((c) => c.location.name === 'table' && c.getAttribute('libraryId') === id);
  if (!combat.isInCombat()) {
    if (record.state === 'win' || record.state === 'lose' || record.state === 'draw') { S.over = { verdict: record.state, rounds: record.round ?? 0, wake: record.wake ?? '' }; S.stage = 'over'; return; }
    const sorou = () => until(() => mine().length >= need && mate() && mine(), MANEKI ? 6 * 3600e3 : 10 * 60e3, 100); let pcs = await sorou();
    while (MANEKI && pcs) { await sleep(1800); if (mine().length >= need) { pcs = mine(); break; } pcs = await sorou(); }   // 最後に来た人が待合に立つのを、全員が見てから始める。その間に抜けたら、また待つ
    if (!pcs) throw new Error('遊ぶ人の駒が来なかった');
    await sleep(150); // 駒と中身は続けて届く。中身が揃ってから始める
    if (MANEKI) for (const c of pieces()) if (c.hasOwner && c.location.name === 'table' && !pcs.includes(c)) c.destroy();   // 待っている間に抜けた人と、選び直す前の駒
    await start(pcs.map((c) => c.identifier), mate().map((c) => c.identifier));
  }

  /** 招いた人の頁は、この裏の頁を直に読めないので、見せてよい事だけを送る。始まった後に来た、駒を持っていない人は帰す(空いた席を取られると、抜けた本人が戻れない) */
  async function manekiSuru(mine) {
    let tsugi = '', tojita = false, tatakau = [];   // tatakau: 戦っている人の駒。立てた人が先頭
    const sen = () => combat.isInCombat();
    S.hito = () => { const a = sen() ? combat.freshState()?.actors : null; if (a) { const l = pieces().filter((c) => c.hasOwner && a[c.identifier] && main(a[c.identifier])), own = (c) => bring.has(c.getAttribute('libraryId')); if (l.length) tatakau = [...l.filter(own), ...l.filter((c) => !own(c))].map((c) => c.identifier); } return a || tatakau.length ? tatakau : mine().map((c) => c.identifier); };
    S.bun = () => { const n = S.shirase; return !sen() || S.over ? '' : tsunagari() || (S.matsu ? matsuBun(S.matsu) : n && yomuKoro(performance.now() - n.at) ? n.text : ''); };
    S.erabi = () => { const st = sen() && !S.over ? combat.freshState() : null, q = st?.flow?.preCombat?.queue; return (q ?? []).filter((id) => isPlayers(st, id)).map((id) => ({ id, name: na(st.actors[id]?.name) })); };
    const { kotowaru, ima } = await tsutaeru(() => ({ stage: S.stage, sen: sen(), over: S.over, bun: S.bun(), erabi: S.erabi(), foe: foe.name ?? '', aite: record.foe, level: record.level ?? null, nushi: na(record.pcName), seki: need, hito: S.hito(), tomo: tomoOf(record).filter((x) => x.v !== 'hito').map(({ v, name, moto }) => ({ v, name, ...(moto ? { moto } : {}) })), tsugi, tojita }));
    S.tsugi = (room) => { tsugi = room; ima(); }; S.tojiru = () => { tojita = true; ima(); };
    const net = (await load('network')).Network.instance, okuru = new Set();
    setInterval(() => {
      if (!sen()) return; const l = pieces().filter((c) => c.hasOwner), nushi = new Set(l.map((c) => c.owner)), a = combat.freshState()?.actors ?? {};
      for (const c of l) if (a[c.identifier] && main(a[c.identifier])) { nanori.set(c.owner, na(c.name)); rusu(c); }   // 考えている間も、抜けた人と戻った人をすぐ知らせる
      for (const p of net.peers ?? []) { if (!p.userId || nushi.has(p.userId) || okuru.has(p.peerId)) continue; okuru.add(p.peerId); log('帰した', p.peerId.slice(0, 12)); kotowaru(p.peerId, 'hajimatta'); setTimeout(() => net.disconnect(p), 400); }
    }, 500);
  }

  // 相手とNPCの味方の駒の絵と、盤の床と背景。続きから開いた時は、部屋の保存に絵の元が入っていないので、毎回置く
  async function heyaNoE() {
    const l = heyaE(record); if (!l.length) return;
    try { const im = cls(await load('images'), 'addAsync', 'getCatalog', 'synchronize').instance; await Promise.all(l.map(async (u) => im.addAsync(await (await fetch(u)).blob()))); } catch (e) { log('駒と床の絵', String(e)); }
    // 戦闘背景のぼかしと暗さは荷物に書けないので、部屋の見た目へ直に入れる(何も書かないと、ぼかし14・半分の暗さになり、海が見えない)
    const h = foe.haikei; if (h) try { const k = cls(await load('keshiki'), 'setBattleBlur', 'setBattleDim').instance; if (k.battleBlur !== h.boke) k.setBattleBlur(h.boke); if (k.battleDim !== h.kurasa) k.setBattleDim(h.kurasa); } catch (e) { log('背景の見た目', String(e)); }
  }

  // 味方に連れていく、ほかの参加者のPC。提出されたシートの写し(nakama.js)を、持ち主の無い駒にして置く(持ち主がいると、割り込みの窓も手番も遊ぶ人に来る)。
  // KPが自分のキャラを出す時の道(deployOwn)を通すので、シートの中身と置くマスは、本人が出した時と同じになる。元のキャラの持ち主の欄は空けて、書き戻しが起きないようにする
  // 返すのは、連れてきた順の駒の並びを読む関数。1人でも欠けていれば null
  async function tomo() {
    const ids = tomoFuda(record).filter((id) => !piece(entry.pieceIds?.[id])), lib = (id) => 'nakama-' + id, find = (id) => pieces().find((c) => !c.hasOwner && c.getAttribute('libraryId') === lib(id));
    for (const id of ids) {
      const had = find(id), npc = tsureOf(record, id); let n = null; try { n = await (npc ? tsureFuda(npc) : fuda(id, () => page()?.jibunE?.())); } catch (e) { if (!had) throw e; } if (!n && !had) throw new Error('味方の札が無い: ' + id);
      // 絵は中身の印で呼ばれる。続きから開いた時も、部屋の保存には絵の元が入っていないので、毎回置く
      if (n?.blob) try { await cls(await load('images'), 'addAsync', 'getCatalog', 'synchronize').instance.addAsync(n.blob); } catch (e) { log('味方の絵', String(e)); }
      if (!had) combat.injector.get(cls(await load('libraryDeploy'), 'deployFromLibrary', 'createFromRequest')).deployOwn(n.xml, lib(id), 1, '', []);
      const c = find(id); if (!c) throw new Error('味方の駒を作れなかった: ' + id); if (npc) tsure.add(c.identifier); if (n?.npc) (S.npc ??= {})[c.identifier] = setteiNo(n.npc, c);   // キャラシの NPC設定と行動原理。頭脳が、その人の動きを決めるのに使う
    }
    /** 対戦の間に、本人が設定を変えた時(表の頁が見張って呼ぶ)。変わっていれば真 */
    S.kaeru = (id, npc) => {
      const c = find(id), v = setteiNo(npc, c); if (!c || JSON.stringify(v) === JSON.stringify(S.npc?.[c.identifier] ?? setteiNo({}))) return false;
      (S.npc ??= {})[c.identifier] = v; const u = readUtsushi(); if (u[id]) try { writeUtsushi({ ...u, [id]: { ...u[id], npc } }); } catch { /* 続きから開いた時に、もう1度替わるだけ */ }
      S.shirase = { text: id === JIBUN ? `${na(c.name)}の動き方を、直したキャラシに合わせました。` : `${na(c.name)}の動き方を、本人が変えました。`, at: performance.now() }; log('設定が変わった', na(c.name), JSON.stringify(v)); if (id === JIBUN) S.mite?.kaeta(combat.freshState()); return true;
    };
    return () => { const l = ids.map(find); return l.every(Boolean) ? l : null; };
  }

  /** 札の NPC設定 から、頭脳に渡す分。c: その人の駒。核に選んだ刻印を着けていないビルドで出ている時は、核を外して渡す(札には、本人が選んだまま残る) */
  function setteiNo(n, c = null) { return { yaku: n.yaku ?? null, ichi: n.ichi ?? null, mamoru: n.mamoru ?? null, jiku: tsukete(n.jiku ?? [], kokuinNo(c?.detailDataElement?.getFirstElementByName('刻印')?.value)), genri: n.genri ?? [], off: n.off ?? [] }; }

  // 荷物に書いてある編成・陣営・HPの上書き・開戦前発動の決まりを、KPの「戦闘開始」と同じように読む
  async function start(pcs, tomos) {
    const prep = ObjectStore.instance.get('NepheriaCombatState')?.prepScenario ?? {}, by = prep.byPcCount ?? {}, n = pcs.length, kazu = Math.max(1, n);   // kazu: 荷物の編成を引く人数。自分のキャラもAIに任せる対戦は、遊ぶ人の駒が無いので、1人の時の編成にする
    const near = Object.keys(by).map(Number).filter(Number.isFinite).sort((a, b) => Math.abs(a - kazu) - Math.abs(b - kazu) || a - b)[0];
    const listed = by[String(kazu)] ?? by[prep.default] ?? by[String(near)] ?? placed.map(([, id]) => id);
    const npcs = [...new Set([...listed, ...(prep.always ?? []), ...bosses, ...tomos])].filter((id) => piece(id) && !pcs.includes(id));
    const sides = Object.fromEntries(pcs.map((id) => [id, 'pc']));
    for (const id of npcs) sides[id] = tomos.includes(id) ? 'pc' : prep.flags?.[id]?.side ?? 'foe';
    const over = {}; // KPに聞く印(数でない値)は、荷物の元の値のままにする
    for (const [id, o] of Object.entries(prep.overrides?.[String(kazu)] ?? {})) over[id] = Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === 'number'));
    // 体力の式(gamen/tsuyosa.js)。装備で増える分は、本体が startCombat の中で駒のシートに足してから startCombatNow を呼ぶ。その間に掛けて、装備の分も入った値の何倍かにする。訓練場では変えない
    const now = combat.startCombatNow, all = n + npcs.filter((id) => sides[id] === 'pc').length, hito = n + tomos.filter((id) => !tsure.has(id)).length, level = levelOf(record), ken = kunren ? 1 : koudou(all, foe.koudou); // hito: 味方に連れてきたPCも入れた、PCの人数(NPCの味方は入れない)
    const kakeru = (o) => {
      const r = { ...o };
      for (const id of [...pcs, ...npcs]) {
        const hyou = o[id]?.HP !== undefined, moto = hyou ? o[id].HP : Number(piece(id).status?.getValue('HP', 'max'));
        if (moto > 0) r[id] = { ...o[id], HP: sides[id] === 'pc' ? mikata(moto, { pcs: hito, all }) : teki(moto, { pcs: hito, all, level, hyou }) };
      }
      log('体力', Object.entries(r).map(([id, v]) => `${keys[id] ?? (tomos.includes(id) ? '味方' : 'PC')}${v.HP}`).join()); return r;
    };
    if (!kunren) combat.startCombatNow = function (a, b, c, d, o, ...x) { return now.call(this, a, b, c, d, kakeru(o ?? {}), ...x); };
    // 味方に連れてきたPCを、エンジンの中でもPCとして数える(本体は、駒の持ち主が居るかで決めている)。荷物の「PCが全員倒れたら敗北」も、これで全員が倒れた時になる。
    // 速さが同じPCの順は「当人たちが決める」と本体が知らせてくるので、先に決まった事にしておく(id の順のまま)
    const comp = combat.compute, resolve = comp.resolve, kaeru = n > 1 || tomos.length > 0 || ken > 1;
    if (kaeru) comp.resolve = function (s, i, ...x) {
      if (i?.type === 'combatStart') {
        // 相手のMPと術式抵抗の上限を、人数で増やす。駒の札に先に書くと、装備の分が後から乗る時と先に乗っている時とで値が変わるので、装備まで乗った参加者の値に足す(駒の札は、mamoru.js が戦闘の記録に合わせる)
        if (!kunren && foe.masu) for (const a of i.participants) if (bosses.includes(a.id)) { const z = masuNo(all, foe.masu); a.mp = { ...a.mp, now: a.mp.now + z.MP, max: a.mp.max + z.MP }; a.resistCap = (a.resistCap ?? foe.masu.moto ?? 10) + z.teikou; log('MPと抵抗', `${keys[a.id]} ${a.mp.max} ${a.resistCap}`); }
        for (const a of i.participants) { if (tomos.includes(a.id)) a.isPc = true; if (ken > 1 && bosses.includes(a.id)) a.actionRights = Math.max(ken, a.actionRights ?? 1); } // 敵の行動権は、戦う人数で決まる
        // 知らせの鍵は、速さが同じ者の id を並べた物。誰と誰が同じになるかは始まるまで分からないので、2人以上の組を全部書いておく
        const m = [...pcs, ...tomos].sort(); for (let j = 3; j < 1 << m.length; j++) { const g = m.filter((_, q) => j >> q & 1); if (g.length > 1) (s.undefinedRules ??= []).push({ id: 'solo_jun' + j, rule: '2.2.3', text: '速さが同じPCは、決まった順に動きます', key: g.join('|') }); }
      }
      return resolve.call(this, s, i, ...x);
    };
    for (let i = 0; i < 3 && !combat.isInCombat(); i++) {
      await combat.startCombat([...pcs, ...npcs], [], npcs, sides, over, foe.opening ?? prep.openingCast ?? []);
      await until(() => combat.isInCombat(), 3000);
    }
    delete combat.startCombatNow; if (kaeru) { if (Object.hasOwn(comp, 'resolve')) delete comp.resolve; if (comp.resolve !== resolve) comp.resolve = resolve; }
    if (!combat.isInCombat()) throw new Error('戦闘を始められなかった');
    log('開戦', npcs.map((id) => keys[id] ?? '味方').join());
  }

  // 手の結果は、どれも persist を通って場に書かれ、表の頁に届く。その前に書き留め、部屋の保存が済んだら書き留めを消す。
  // 開き直した時は、部屋に間に合わなかった結果を書き留めから足す。だから、読み込み直しても出目を振り直せない
  function mark(s) { return JSON.stringify([s.round, s.stack?.items.map((x) => x.id), s.stack?.window?.passed, s.pendingChoice?.id, s.log?.length, s.stackHistory?.length, Object.values(s.actors).map((a) => [a.id, a.hp.now, a.mp.now, a.pos, a.economy])]); }
  function keepResults() {
    const write = combat.persist.bind(combat), quiet = { history: { kind: 'silent' }, note: 'skip' }, cur = combat.freshState();
    if (kaki.length && cur?.inCombat) {
      const now = mark(cur), at = kaki.findIndex((x) => x.b === now), last = kaki.at(-1);
      const list = at >= 0 ? kaki.slice(at) : mark(last.s) === now ? [] : [{ ...last, e: [], o: quiet }];
      for (const x of list) write(x.s, x.e, x.o);
      if (list.length) log('書き留めから足した', list.length, at);
    }
    let saving = null, more = false, bad = 0;
    const keep = async () => { do { more = false; if (await saveKaki(false)) { bad = 0; S.hozon = true; } else if (++bad >= 2) S.hozon = false; } while (more); };
    combat.persist = (s, e, o) => {
      const c = ura ? null : combat.freshState();
      if (c?.inCombat) { kaki.push({ b: mark(c), s, e, o: o?.history?.kind === 'record' ? o : quiet }); if (kaki.length > 8) kaki.shift(); writeKaki(kaki); }
      const r = write(s, e, o); senki?.mita(s);
      if (saving) more = true; else saving = keep().finally(() => { saving = null; });
      return r;
    };
  }
  async function saveKaki(all) { const n = kaki.at(-1), ok = (await save(all)) !== false; if (ok && n) { kaki.splice(0, kaki.indexOf(n) + 1); writeKaki(kaki); } return ok; }
  // 味方のNPCの呪文と攻撃には、遊ぶ人の応答を聞かずに進める。味方の呪文を対象にする物(《換骨奪胎》など)を持つ時と、本体の設定で自動のパスを切っている時は、これまでどおり聞く
  function skipAllies() {
    const real = combat.compute.runIntents.bind(combat.compute);
    const asks = () => { try { const l = parent.localStorage; return l.getItem('nepheria.stackAuto.autoPass') === '0' || l.getItem('nepheria.stackAuto.holdAll') === '1'; } catch { return false; } };
    const uses = (s, a) => (a.spells ?? []).some((id) => { const d = s.spells?.[id]; return d && /味方が発動した|味方の(呪文|攻撃)/.test(String(d.target ?? '')) && a.mp.now >= (typeof d.mp === 'number' ? d.mp : 0); });
    // 殴った本人に「続けて呪文を唱えるか」を聞く窓(『双掌の詩』)は、公開版の直し/こまかい直し/規則/tsuzuki.mjs で、唱えられる呪文が在る時だけ開き、帯と手札に出るようにした。ここでは見送らない
    combat.compute.runIntents = async (state, intents, flags) => {
      let r = await real(state, intents, flags);
      for (let i = 0; i < 8 && r?.newState && !r.rejections?.length; i++) {
        const s = r.newState, w = s.stack?.window, id = w?.awaiting.find((x) => !w.passed.includes(x)), a = s.actors[id], top = s.stack?.items.find((x) => x.id === w?.topId), own = s.actors[top?.ownerId];
        if (!w || s.pendingChoice || !a || !own || own.id === a.id || own.side !== a.side || !isPlayers(s, id) || isPlayers(s, own.id) && !MANEKI || uses(s, a) || MANEKI && s.holdPriority?.includes(id) || asks()) break;
        const q = await real(s, [{ type: 'pass', actorId: id }], flags); if (q.rejections?.length) break;
        r = { ...q, events: [...r.events, ...q.events], rejections: r.rejections, rngDraws: (r.rngDraws ?? 0) + (q.rngDraws ?? 0) };
      }
      return r;
    };
  }

  // ---- 頭脳 ----
  function makeAtama() { return new brain.Atama({ rulesUrl: url('rules'), fastUrl: new URL('../kisoku/kisoku.js', import.meta.url).href, boss: bosses.length ? bosses : undefined }); }
  async function startAtama() {
    try { S.atama = makeAtama(); await withLimit(Promise.resolve(S.atama.ready()), 15000, '頭脳の準備'); }
    catch (e) { log('頭脳の準備に失敗', String(e)); }
  }
  function dropAtama() { const a = S.atama; S.atama = null; try { a?.stop?.(); } catch {} try { a?.close?.(); } catch {} }
  function remakeAtama() { dropAtama(); try { S.atama = makeAtama(); } catch (e) { S.atama = null; log('頭脳を作り直せない', String(e)); } }
  /** 自分のキャラもAIに任せた時の、自分の駒。自分で動かす対戦では null */
  const jibunId = () => (makase(record) ? pieces().find((c) => !c.hasOwner && c.getAttribute('libraryId') === 'nakama-' + JIBUN)?.identifier ?? null : null), waga = (st, id) => isPlayers(st, id) || id === jibunId();
  const mite = S.mite = makase(record) ? await import('./genri-mite.js').then((m) => m.miteNo({ S, me: jibunId })).catch((e) => { log('行動原理の控え', String(e)); return null; }) : null;   // 自分のキャラもAIに任せる時の、働いた行動原理の控え
  const jimaku = makase(record) ? await import('./jimaku.js').then((m) => m.jimakuNo({ S, log })).catch((e) => { log('字幕', String(e)); return null; }) : null;   // 誰が何をするかと、その結果の字幕
  /** 値も能力も全部見せている敵。味方の頭脳だけに渡す */
  const kaijiNo = (st, id) => (mise && st.actors[id]?.side === 'pc' ? Object.values(st.actors).filter((a) => a.side === 'foe' && main(a) && mise.zenbu(piece(a.id))).map((a) => a.id) : undefined);
  let kotae = null;   // 頭脳の、一番新しい答え
  let mute = 0; // 続けて返事が来なかった回数。壊れた頭脳を毎回12秒ずつ待つと対戦にならないので、待つ時間を縮める
  async function think(state, d, rejected, budget) {
    try {
      if (!S.atama) remakeAtama();
      const settei = S.npc?.[d.actorId], r = await withLimit(Promise.resolve(S.atama.think({ state: structuredClone({ ...saki(state), _down: { ...fell } }), actorId: d.actorId, kind: d.kind, rejected, keys, npc: S.npc ?? {}, kaiji: kaijiNo(state, d.actorId), hayai: !!S.hayai })), Math.min(THINK_MAX, budget, mute ? Math.max(3000, THINK_MAX / 2 ** mute) : Infinity), '頭脳');
      mute = 0; kotae = S.npc?.[d.actorId] === settei ? r : { ...r, genri: null };   // 考えている間に本人が設定を直したら、前の決まりで答えた物なので、板には出さない
      const its = r?.intents;
      if (!Array.isArray(its) || !its.length || !its.every((x) => x && typeof x === 'object' && typeof x.type === 'string')) throw new Error('頭脳の答えの形が違う');
      senki?.isoida(state, d.actorId, String(r.note ?? ''), r.ms); return its;
    } catch (e) { if (yameta) return null; log('頭脳', String(e?.message ?? e)); senki?.reigai('頭脳', e?.message ?? e); S.brainErrors = (S.brainErrors ?? 0) + 1; if (/時間切れ/.test(String(e))) { mute++; remakeAtama(); } return null; }
  }

  // ---- 場面 ----
  function isPlayers(st, id) { const p = piece(id); return p ? p.hasOwner && !rusu(p) : !!st.actors[id]?.isPc; }
  /** 招いた人が抜けて、待つ時間を越えたか。越えたら、その駒は頭脳が動かす。戻って来たら、次の手から本人に返る */
  function rusu(p) {
    if (!MANEKI || p.owner === nushiId()) return false; const now = performance.now();
    if (p.ownerIsOnline) { if (inai.delete(p.owner)) { modotta = { owner: p.owner, at: now }; log('戻った', p.name); } return false; }
    const at = inai.get(p.owner); if (at === undefined) { inai.set(p.owner, now); log('抜けた', p.name); return false; }
    return now - at > KAWARI * 1000;
  }
  /** 立てた人の印。同じ頁の中に居るので、抜ける事は無い */
  function nushiId() { return (nushiMemo ||= pieces().find((c) => c.hasOwner && pcIds(record).includes(c.getAttribute('libraryId')))?.owner ?? ''); }
  /** 抜けた人と戻った人の知らせの1行 */
  function tsunagari() {
    const now = performance.now(), l = [...inai].filter(([o]) => nanori.has(o)), dai = l.filter(([, at]) => now - at > KAWARI * 1000), machi = l.filter((x) => !dai.includes(x)), yobu = (x) => x.map(([o]) => nanori.get(o)).join('と');
    if (machi.length) return `${yobu(machi)}とのつながりが切れました。${KAWARI}秒戻らなければ、代わりに自動で動かします。`;
    if (modotta && now - modotta.at < 6000 && nanori.has(modotta.owner)) return modottaBun(nanori.get(modotta.owner));
    return dai.length ? `${yobu(dai)}が戻るまで、自動で動かしています。` : '';
  }
  /** 倒れても、隔離されて自分で戻ってくる者(《コル・レディウィウム》を着けた者)か */
  function jiriki(a) { return (a?.equipment ?? []).some((e) => e.item?.id === 'cor-redivivum'); }
  /** 勝ち負けで数えるPC。遊ぶ人の駒と、味方に連れてきたPC(NPCの味方のカインは数えない)。自分で戻ってくる者は、ほかにPCがいる間は数えない(1人で残ると、何度でも戻って対戦が終わらない) */
  function isPcs(st, id) { const pc = (a) => isPlayers(st, a.id) || !!a.isPc && a.side === 'pc' && !tsure.has(a.id), a = st.actors[id]; return !!a && pc(a) && !(jiriki(a) && Object.values(st.actors).some((b) => b !== a && main(b) && pc(b) && !jiriki(b))); }
  /** 割り込みの窓と開戦前は、誰から返事をしてもよい(規則は順番を決めていない)。頭脳の駒が残っていれば、人の返事を待たずに済ませる。
   *  頭脳は、次に返事をする者を場面から自分で選ぶので、人の分を済んだ事にした写しを渡す。場に書く方は、元のまま。1人の対戦では何も変えない */
  function saki(st) {
    if (!MANEKI || !st?.inCombat || st.pendingChoice) return st;
    const w = st.stack.window, q = st.flow?.preCombat?.queue;
    if (w) { const left = w.awaiting.filter((id) => !w.passed.includes(id)), hito = left.filter((id) => isPlayers(st, id)); return hito.length && hito.length < left.length ? { ...st, stack: { ...st.stack, window: { ...w, passed: [...w.passed, ...hito] } } } : st; }
    if (q?.length > 1 && !st.stack.items.length) { const npc = q.filter((id) => !isPlayers(st, id)); if (npc.length && npc.length < q.length) return { ...st, flow: { ...st.flow, preCombat: { ...st.flow.preCombat, queue: [...npc, ...q.filter((id) => !npc.includes(id))] } } }; }
    return st;
  }
  function next(st) { try { return brain.nextDecision(saki(st)); } catch (e) { log('nextDecision', String(e)); return fallbackNext(st); } }
  const keyOf = (st, d) => [d.kind, d.actorId, d.topId ?? '', d.kind === 'choice' ? (d.choice ?? st.pendingChoice)?.id : '', st.round.number, st.round.activeIndex, st.stack.items.length].join('/');
  const down = (a) => !a || a.dead || a.incapacitated;
  const fell = {}; // 遊ぶ人の駒が倒れたラウンド
  /** 表の「倒せば勝ち」が全員倒れるか、敵が1人も残らなければ勝ち。PC(遊ぶ人の駒と、味方に連れてきたPC)が全員倒れたら負け。荷物が決めた勝敗も見る。
   *  味方がそのラウンドのうちに起こせる時と、起こす呪文を受けて戻る途中の時は、まだ負けにしない */
  function verdictOf(st) {
    if (ura) return null; // 訓練場に勝ち負けは無い
    const all = Object.values(st.actors), mine = all.filter((a) => isPcs(st, a.id) && main(a)), foes = all.filter((a) => a.side === 'foe' && main(a));
    const said = (st.scenarioResults ?? []).map((r) => r.verdict);
    const won = (bosses.length > 0 && bosses.every((id) => down(st.actors[id]))) || (foes.length > 0 && foes.every(down)) || said.includes('win');
    for (const a of mine) if (a.incapacitated) fell[a.id] ??= st.round.number; else delete fell[a.id];
    const lost = (mine.length > 0 && mine.every((a) => (down(a) || jiriki(a) && a.isolated && a.banishReturn?.healOnReturn) && !hope(st, a, fell[a.id]))) || said.includes('lose');   // 自分で戻ってくる者だけの組は、場に誰もいなくなった時に負け
    return won && lost ? 'draw' : won ? 'win' : lost ? 'lose' : said.includes('draw') ? 'draw' : null;
  }
  /** 遊ぶ人の駒が全員倒れても対戦が続いている間、その訳を表の頁に出すための材料 */
  function tell(st) {
    const mine = ura ? [] : Object.values(st.actors).filter((a) => isPcs(st, a.id) && main(a));
    if (!mine.length || !mine.every(down) || verdictOf(st)) { S.matsu = null; return; }
    const a = mine.find((x) => x.isolated) ?? mine[0], b = Object.values(st.actors).filter((x) => x !== a && x.side === a.side && main(x) && !down(x)).sort((x, y) => !!lifter(st, y) - !!lifter(st, x))[0];
    S.matsu = { who: a.name, helper: b?.name ?? '', spell: (b && lifter(st, b)?.name) ?? '', back: a.isolated ? a.banishReturn?.returnRound ?? 0 : 0 };
  }
  /** 遊ぶ人の駒が倒れ、起こす呪文を持つ味方がいるのに負けた時の、1文の訳。結果の窓に出す(無いと、急に負けたように見える) */
  function okosenai(st) {
    const all = Object.values(st?.actors ?? {}), a = all.find((x) => waga(st, x.id) && main(x) && down(x)), nokori = a ? null : all.find((x) => x.side === 'pc' && main(x) && jiriki(x) && !down(x)); if (!a) return nokori && all.some((x) => x !== nokori && x.side === 'pc' && main(x)) ? `${nokori.name}のほかは全員が倒れ、すぐに起こせる見込みもありませんでした。` : '';
    for (const b of all) {
      if (b === a || b.side !== a.side || !main(b) || isPlayers(st, b.id)) continue; const d = (b.spells ?? []).map((id) => st.spells[id]).find((x) => x && raises(x)); if (!d) continue;
      if (a.isolated) return `${b.name}が倒れたため、${a.name}は立ち上がれませんでした。`;
      if (b.spellStates?.[d.id]?.unusable?.by === 'shed') return `${b.name}は${d.name}を落剝していて、唱えられませんでした。`;
      if (!down(b) && !b.isolated && !b.banished && fell[a.id] === st.round.number && tomatteru(st, b, d.id)) return `${b.name}の${d.name}はクールダウン中で、唱えられませんでした。`;
      const why = down(b) ? 'も倒れていて' : b.isolated || b.banished ? 'は戦場を離れていて' : fell[a.id] !== st.round.number ? 'は、そのラウンドのうちに' : b.limitCasting || (b.castLockRounds ?? 0) > 0 ? 'は限界詠唱の最中で' : b.resist?.current >= b.resist?.cap ? 'は術式抵抗が上限に達していて' : !canPay(st, b) ? 'は行動権を使い切っていて' : b.mp.now < (+d.mp || 0) ? 'はMPが足りず' : 'はHPが足りず';
      return `${b.name}${why}${/[てずで]$/.test(why) ? '、' : ''}${d.name}を唱えられませんでした。`;
    }
    return '';
  }
  /** 味方が倒れた時に、いつ戻るかを1度だけ知らせる。自分が倒れても味方のPCが立っている時は、対戦が続く事を知らせる */
  const left = {};
  function tellAllies(st) {
    if (ura) return; for (const a of Object.values(st.actors)) {
      if (a.side !== 'pc' || !main(a)) continue; const own = waga(st, a.id), tate = own && Object.values(st.actors).find((b) => b !== a && isPcs(st, b.id) && main(b) && !down(b) && !b.isolated); if (own && !tate) continue; const out = down(a) || !!a.isolated || !!a.banished, was = left[a.id]; left[a.id] = out; if (!out || was || was === undefined) continue;
      if (own) { S.shirase = { text: `${a.name}が倒れました。${tate.name}が立っている間は、対戦が続きます。`, at: performance.now() }; continue; }
      const R = a.banishReturn?.returnRound; S.shirase = { text: `${a.name}が${a.hp.now <= 0 ? '倒れました' : '戦場を離れました'}。${R > st.round.number ? `${R}ラウンドの始めに戻ります。` : ''}`, at: performance.now() };
    }
  }
  const open = (st) => st.pendingChoice || st.stack.window || st.stack.items.length || st.flow?.pendingMove;

  // 静まるまで待つ。見せる相手は表の頁なので、表の頁の演出も見る
  const busy = () => combat.serial.busy || combat.ledger.holding().length > 0 || combat.fx.inFlight > 0 || combat.walking.size > 0 || !!page()?.busy?.();
  const isogu = () => !!(ura || S.hayai || yameta); // 訓練と、早送り(gamen/hayaoku.js)の間と、投了した後は、演出を長く待たない
  /** 間を置く。速さを替えた時と、投了した時は、すぐ切り上げる */
  async function matsu(ms) { const osoi = S.osoi, made = performance.now() + ms; while (performance.now() < made && !isogu() && S.osoi === osoi) await sleep(Math.max(1, Math.min(50, made - performance.now()))); }
  async function settle(extra = 0, max = WAIT_MAX) {
    if (isogu()) { extra = 0; max = 700; }
    const t0 = performance.now(); let clear = 0;
    await sleep(120); // 表の頁に届くまでの間
    while (performance.now() - t0 < (isogu() ? Math.min(700, max) : max) - extra) { if (busy()) clear = 0; else if (++clear >= 3) break; await sleep(40); }
    if (extra) await sleep(extra);
  }

  // ---- 1手を渡す(同じ列に並び、渡す直前に場面を確かめる) ----
  async function act(intents, key, who) {
    let out = { moved: true };
    await combat.enqueue(async () => {
      if (combat.paused() || yameta) return;
      const cur = combat.freshState();
      if (!cur?.inCombat) return;
      if (key && keyOf(cur, next(cur)) !== key) return;
      if (combat.ledger.holding().length) { out = { wait: true }; return; }
      out = { reason: '規則の計算に失敗した' };
      const st = combat.refreshFromTable(structuredClone(cur));
      const r = await combat.compute.runIntents(st, intents, { ...combat.engineFlags(st), autoNpc: false, autoOpportunity: false });
      if (r.rejections.length) { out = { reason: String(r.rejections[0].reason ?? '断られた') }; return; }
      // 知らない手や、もう済んだ手は、断られずに何も起きない。進まない手として扱う。
      // 開戦前の番を終える手のように、出来事が無くても場面が進む物があるので、中身が変わったかで見る
      if (!changed(st, r)) { out = { reason: '何も起きなかった' }; senki?.kotowari(st, intents, out.reason); return; }
      combat.finishRun(intents, r, { note: { responders: [who] } });
      out = { ok: true };
    });
    return out;
  }

  function changed(st, r) { try { return brain.moved(st, r); } catch { return r.events.length > 0; } }

  /** 必ず進む答えを、弱い順に試す */
  async function forceOn(st, d, key) {
    const ladder = [];
    try { ladder.push(brain.defaultIntent(st, d)); } catch (e) { log('defaultIntent', String(e)); }
    ladder.push(...lastResort(st, d));
    for (const it of ladder) {
      if (!it?.type) continue;
      const r = await act([it], key, d.actorId);
      log('既定', d.kind, it.type, r.ok ? '' : r.reason ?? (r.moved ? '場面が動いた' : '待ち'));
      if (r.ok || r.moved || r.wait) return r;
    }
    if (d.kind === 'choice') return (await breakChoice()) ? { ok: true } : { reason: '選択を抜けられない' };
    if (d.kind === 'window' && await breakStack(d.actorId)) return { ok: true };
    return { reason: '進められない' };
  }

  // 同じ選択が何度も出る時の保険。選ぶ余地を消して、規則に自動で選ばせる
  async function breakChoice() {
    let ok = false;
    await combat.enqueue(async () => {
      const cur = combat.freshState(); const q = cur?.pendingChoice;
      if (!q?.resume) return;
      const st = combat.refreshFromTable(structuredClone(cur));
      delete st.pendingChoice; delete st.presets; st.interactive = false;
      const r = await combat.compute.runIntents(st, [q.resume], { ...combat.engineFlags(st), autoNpc: false, autoOpportunity: false });
      if (r.rejections.length) return;
      r.newState.interactive = true;
      combat.finishRun([q.resume], r, { note: { responders: [q.actorId] } }); ok = true;
    });
    log('選択の輪を抜ける', ok); return ok;
  }

  // 解決そのものが断られる物が積まれると(誰も運んでいない時の《肩替え》など)、誰もパスできず、強制の解決も断られる。一番上を外して先へ進める
  async function breakStack(who) {
    let ok = false;
    await combat.enqueue(async () => {
      const cur = combat.freshState(); if (!cur?.stack.items.length) return;
      const st = combat.refreshFromTable(structuredClone(cur)), top = st.stack.items.pop(), it = { type: 'kpForceResolve' }; st.stack.window = null;
      const r = await combat.compute.runIntents(st, [it], { ...combat.engineFlags(st), autoNpc: false, autoOpportunity: false });
      if (r.rejections.length) return;
      r.newState.log?.push({ t: r.newState.clock ?? 0, kind: 'rule', text: `《${st.spells?.[top.spellId]?.name ?? top.effectName ?? '技'}》は、いまは効果を出せないので取り消しました`, rule: '6.4.5' });
      combat.finishRun([it], r, { note: { responders: [who] } }); ok = true;
    });
    log('積まれた物を外す', ok); return ok;
  }

  // ---- 本番 ----
  async function run() {
    let turnKey = '', steps = 0, sameKey = '', same = 0, idleSince = 0, round = -1, nudged = 0;
    const seen = new Map();
    addEventListener('pagehide', () => { save(); }); let miseta = '';
    for (;;) {
      try {
        if (yameta) return finish('lose');
        const st = combat.freshState();
        if (!st?.inCombat) { if (S.over) return; await sleep(200); if (!combat.freshState()?.inCombat) { log('戦闘が外から終わった'); return finish(null); } continue; }
        if (mise) { const k = Object.keys(st.actors).join(); if (k !== miseta) { miseta = k; try { log('能力の開示', mise.akasu(combat, piece)); } catch (e) { log('能力の開示', String(e)); console.error('[抽出戦闘]', e); } } }   // 途中で増えた敵も、出た時に全部見せる
        tell(st); tellAllies(st);
        if (st.round.number !== round) { round = st.round.number; patchRecord({ state: 'playing', round }); }
        if (!open(st) && verdictOf(st)) {
          await settle(0, S.osoi ? OSOI.max : WAIT_MAX - 1000); jimaku?.kekka(st); if (!isogu()) await sleep(S.osoi ? OSOI.yomu : 1000);
          const now = combat.freshState(), v = now && !open(now) && verdictOf(now);
          if (v) return finish(v);
          continue;
        }
        if (ura?.tomaru(st)) { await sleep(150); continue; }
        const d = next(st);
        if (d.kind === 'over') { await sleep(100); continue; }
        if (d.kind === 'stuck') {
          idleSince ||= performance.now();
          if (performance.now() - idleSince > 6000 && !busy() && nudged++ < 20) { idleSince = 0; log('止まりかけ', st.round.phase, st.round.step); await forceOn(st, { kind: 'stuck', actorId: st.round.order[st.round.activeIndex] }, null); }
          await sleep(120); continue;
        }
        idleSince = 0;
        if (st.passiveOffers?.length && await shirase(st, d)) continue;
        const key = keyOf(st, d);
        S.scene = key;
        if (isPlayers(st, d.actorId)) { sameKey = ''; ponder(st); await sleep(60); continue; }

        const tk = st.round.number + '/' + st.round.activeIndex + '/' + d.actorId;
        if (d.kind === 'turn' && tk !== turnKey) { turnKey = tk; steps = 0; seen.clear(); extra = S.osoi ? Math.max(extra, OSOI.aruku) : 500; save(false); }
        if (key === sameKey) same++; else { sameKey = key; same = 0; }
        if (d.kind === 'choice') {
          const q = st.pendingChoice, sig = q.kind + q.actorId + q.items.map((x) => x.id).join();
          const n = (seen.get(sig) ?? 0) + 1; seen.set(sig, n);
          if (n > 6) { seen.delete(sig); if (await breakChoice()) continue; }
        }
        await decide(st, d, key, ++steps > STEPS_MAX || same > 25);
      } catch (e) { S.loopErrors = (S.loopErrors ?? 0) + 1; log('進行', String(e?.stack ?? e).slice(0, 300)); console.error('[無人バトル]', e); await sleep(300); }
    }
  }

  /** 相手のターンの途中で出た「行動権を使わずに唱えてよい」知らせ(HPが半分になると張れる《檣頭電光》など)。次の自分のターンには消えているので、頭脳の駒の分は、その場で答える */
  let shiraseta = '';
  async function shirase(st, d) {
    if (st.stack.items.length || st.pendingChoice || typeof S.atama?.shirase !== 'function') return false;
    const k = combat.persistSeq + ''; if (k === shiraseta) return false; shiraseta = k;
    for (const o of st.passiveOffers) {
      if (isPlayers(st, o.actorId) || d.kind === 'turn' && d.actorId === o.actorId) continue;   // 自分のターンの中なら、ほかの手と比べて選ぶ
      const its = S.atama.shirase(st, o); if (!its) continue;
      if (jimaku?.te(st, { kind: 'shirase', actorId: o.actorId }, its) && S.osoi) await matsu(OSOI.wari);
      const r = await act(its, null, o.actorId); if (!r.ok) jimaku?.torikesu(); log('知らせ', st.actors[o.actorId]?.name, o.spellId, r.ok ? '' : r.reason ?? '待ち');
      if (r.ok) { S.hands = (S.hands ?? 0) + 1; return true; } if (r.wait) shiraseta = '';
    }
    return false;
  }

  let extra = 0;     // 次の手の前に、静まってから足す間
  let pondered = '';
  function ponder(st) {
    const k = combat.persistSeq + '';
    if (k === pondered) return; pondered = k;
    try { Promise.resolve(S.atama?.ponder?.({ state: structuredClone(st), keys })).catch(() => {}); } catch {}
  }

  async function decide(st, d, key, forced) {
    const t0 = performance.now(), rejected = [];
    const nothing = d.kind === 'window' && !canAnswer(d.actorId);
    const lead = d.kind === 'choice' ? 0 : nothing || S.hayai ? 100 : 380;
    // 手番の手は、前の演出を待つ間に考える。応答と選択は、相手を待たせないので演出を待たない
    // 手番を終える時は、次の者の合図がすぐ出るので、静まってからの間(extra)を足さない
    let calm = null, ma = 0;
    if ((d.kind === 'turn' || S.osoi && d.kind === 'pre') && !forced) { ma = extra; extra = 0; calm = settle(0, S.osoi ? OSOI.max : WAIT_MAX - ma).then(() => { jimaku?.kekka(st); return performance.now(); }); }
    while (!forced && rejected.length < REJECT_MAX && performance.now() - t0 < DECIDE_MAX) {
      const intents = await Promise.race([think(st, d, rejected, DECIDE_MAX - (performance.now() - t0)), yamete]), t1 = performance.now(); let shizu = 0;
      if (yameta) return;
      if (!intents) break;
      if (calm) { shizu = await calm; const left = ma - (performance.now() - shizu); if (left > 0 && !isogu() && (S.osoi || intents[0].type !== 'endTurn')) await matsu(left); }
      else { const left = lead - (performance.now() - t0); if (left > 0) await sleep(left); }
      if (!intents.every((x) => owns(st, x, d.actorId))) { rejected.push({ intents, reason: 'ほかの駒の手' }); senki?.kotowari(st, intents, 'ほかの駒の手'); continue; }
      const ji = jimaku?.te(st, d, intents); if (ji && S.osoi) await matsu(OSOI[ji]);   // ゆっくりの時は、手を動かす前に、字幕を読む間を置く
      const r = await act(intents, key, d.actorId); if (!r.ok) jimaku?.torikesu();
      log(d.kind, st.actors[d.actorId]?.name, intents.map((x) => x.type + (x.spellId ? ':' + x.spellId : '')).join('+'), Math.round(performance.now() - t0) + 'ms', r.ok ? '' : r.reason ?? (r.moved ? '場面が動いた' : '待ち'), Math.round(t1 - t0), shizu ? Math.round(shizu - t0) : 0);   // 終わりの2つは、考えた時間と、前の演出が静まるまでの時間(ms)
      if (r.ok) { S.hands = (S.hands ?? 0) + 1; after(intents); try { mite?.mita(st, d, kotae); } catch (e) { log('行動原理の控え', String(e)); console.error('[抽出戦闘]', e); } return; }
      if (r.moved) return;
      if (r.wait) { await sleep(150); return; }
      rejected.push({ intents, reason: r.reason });
    }
    S.defaults = (S.defaults ?? 0) + 1;
    if (calm) { await calm; jimaku?.tojiru(); }
    const r = await forceOn(st, d, key);
    if (!r.ok) await sleep(200);
  }
  function canAnswer(id) { try { const o = combat.optionsFor(id); return !!(o.dodge || o.martial || o.shield || o.powerContest || o.counter || o.freeDodge); } catch { return true; } }
  const owns = (st, it, id) => { const who = it.attack?.attackerId ?? it.actorId ?? it.casterId ?? it.attackerId ?? it.holderId ?? it.shooterId; return who === undefined || who === id || !isPlayers(st, who); };
  /** ゆっくりの時は、割り込みの返事を挟んでも、手の後の間を縮めない。見送りとターンの終わりには、間を足さない */
  function after(intents) {
    const aruku = intents.every((x) => x.type === 'move'); if (!S.osoi) { extra = aruku ? 250 : 500; return; }
    if (!intents.every((x) => /^(pass|endTurn|choice|decline|skip|endPreCombat)/.test(x.type))) extra = Math.max(extra, aruku ? OSOI.aruku : OSOI.yomu);
  }

  /** 投了。いまの手が済みしだい、負けで終わる。終わらせ始めた後は、何もしない */
  if (!ura) S.tooryou = () => { if (yameta || owaru || S.over) return false; yameta = true; yame(null); log('投了'); return true; };

  async function finish(verdict) {
    owaru = true; const st = combat.freshState(), rounds = st?.round?.number || round0();
    const v = verdict ?? 'draw', nageta = yameta && v === 'lose', wake = nageta ? '投了しました。' : v === 'lose' ? okosenai(st) : '';
    log('終わり', v, rounds);
    dropAtama();
    // 結果を先に記録する。終える途中で閉じられても、勝敗は残る
    patchRecord({ state: v, round: rounds, wake }); if (senki) await withLimit(senki.owari(v, rounds, st, nageta ? { tooryou: true } : {}), 2000, '戦いの記録').catch((e) => log(String(e)));
    // チャットに残る戦闘のまとめにも、同じ勝敗を書く(味方のNPCが残って負けた時、本体は「決着なし」と数える)
    const sum = combat.buildCombatSummary.bind(combat), out = Object.values(st?.actors ?? {}).filter((a) => main(a) && down(a) && (v === 'win' ? a.side === 'foe' : isPcs(st, a.id))).map((a) => a.name).join('、');
    if (v !== 'draw') combat.buildCombatSummary = (e) => sum({ ...e, scenarioResults: [...(e.scenarioResults ?? []).filter((r) => r.verdict === 'note'), { id: 'solo', verdict: v, label: nageta ? '投了' : `${out}が戦闘不能` }] });
    if (combat.isInCombat()) await withLimit(Promise.resolve(combat.endCombat()), 5000, '戦闘の終了').catch((e) => log(String(e)));
    await save();
    S.over = { verdict: v, rounds, wake }; S.stage = 'over';
  }
  function round0() { return record.round ?? 0; }

  await startAtama();
  await ura?.hajimaru();
  S.stage = 'fighting';
  patchRecord({ state: 'playing', round: combat.freshState()?.round.number ?? 0 });
  await save();
  senki?.mita(combat.freshState());
  setTimeout(() => withLimit(utsushi, 10000, '前の版の記録').catch((e) => log(String(e))).then(() => kosoji(session, log)).catch((e) => log('片付け', String(e))), 8000);
  await run();
}

/** 頭脳の nextDecision が壊れている時の代わり。誰の番かだけを見る */
function fallbackNext(s) {
  if (!s.inCombat) return { kind: 'over' };
  if (s.pendingChoice) return { kind: 'choice', actorId: s.pendingChoice.actorId, choice: s.pendingChoice };
  const w = s.stack.window, a = w?.awaiting.find((i) => !w.passed.includes(i));
  if (a) return { kind: 'window', actorId: a, topId: w.topId };
  const f = s.flow ?? {}, m = f.pendingMove;
  const shot = s.delayShotOffers?.[0]; if (shot) return { kind: 'delayShot', actorId: shot.shooterId ?? shot.actorId, offer: shot };
  if (m?.reelOffers?.[0]) return { kind: 'reel', actorId: m.reelOffers[0].casterId, offer: m.reelOffers[0] };
  if (m?.chainOffers?.[0]) return { kind: 'chain', actorId: m.chainOffers[0].holderId, offer: m.chainOffers[0] };
  if (m?.offers?.[0]) return { kind: 'opportunity', actorId: m.offers[0].attackerId, offer: m.offers[0] };
  if (f.preCombat?.queue?.length) return { kind: 'pre', actorId: f.preCombat.queue[0] };
  if (f.delayWindow) { const x = Object.values(s.actors).find((y) => y.delayed && !(f.delayPassed ?? []).includes(y.id)); if (x) return { kind: 'delayWindow', actorId: x.id }; }
  const id = s.round.order[s.round.activeIndex];
  return s.round.phase === 'turns' && id ? { kind: 'turn', actorId: id } : { kind: 'stuck' };
}

/** 頭脳の既定の答えまで断られた時の答え */
function lastResort(s, d) {
  const id = d.actorId;
  switch (d.kind) {
    case 'choice': return s.pendingChoice?.kind === 'triggerOrder' ? [orderIntent(s, s.pendingChoice)] : [{ type: 'choice', actorId: id, choiceId: s.pendingChoice?.id, auto: true }];
    case 'window': return [{ type: 'pass', actorId: id }, { type: 'kpForceResolve' }];
    case 'opportunity': return [{ type: 'declineOpportunity', attackerId: id }];
    case 'reel': return [{ type: 'declineReelIn', casterId: id, spellId: d.offer?.spellId }];
    case 'chain': return [{ type: 'declineChain', holderId: id }];
    case 'delayShot': return [{ type: 'declineDelayShot', shooterId: id }];
    case 'pre': return [{ type: 'endPreCombat', actorId: id }];
    case 'delayWindow': return [{ type: 'skipDelayWindow', actorId: id }];
    case 'turn': return [{ type: 'endTurn', actorId: id }, { type: 'endTurn', actorId: id, forced: true }];
    default: return [...(s.stack.items.length ? [{ type: 'kpForceResolve' }] : []), ...(id ? [{ type: 'endTurn', actorId: id, forced: true }] : [])];
  }
}

// 積む順の答えを choice で返すと、同じ解決の中に2組ある時に永久に聞かれ続ける。覚えさせる形なら1回で抜ける。
// 覚えさせる並びは後ろの物ほど先に起きるので、画面で選ばれた順(前の物ほど先)を逆にして渡す
function orderIntent(state, q, picked) {
  const ids = (picked ? [...picked].reverse() : q.items.map((x) => x.id)).map(base);
  const rest = q.items.map((x) => base(x.id));
  const now = [...new Set([...ids, ...rest])];
  const old = (state.actors[q.actorId]?.triggerOrder ?? []).filter((x) => !now.includes(x));
  return { type: 'triggerOrder', actorId: q.actorId, order: [...old, ...now] };
}
/** 遊ぶ人の「積む順」の答えも、同じ輪に入らないように直してから規則に渡す */
function guardChoices(combat, log) {
  const real = combat.compute.runIntents.bind(combat.compute);
  combat.compute.runIntents = (state, intents, flags) => {
    const q = state.pendingChoice, it = intents.length === 1 ? intents[0] : null;
    if (q?.kind === 'triggerOrder' && it?.type === 'choice' && it.choiceId === q.id) { log('積む順を直した'); return real(state, [orderIntent(state, q, it.order)], flags); }
    return real(state, intents, flags);
  };
}
