// キャラシの編集画面の中で、「行動原理」と「役職」を決める画面。「NPCとして出す時」のカード(npc-ran.js)のボタンから開く。
// 編集画面の中身(目次と欄)を、その場で入れ替えて出す。上の「保存」「閉じる」は、アプリの物のまま使える。
//   一覧(ichiran)       働く決まりを、強い順に並べる。自分で足した動き → 呪文の決まり → 役職の決まり
//   1つの動き(hitotsu)  自分で足した動きを組む。いつ、何をする、どれくらい守る
//   決まりの中身(kimari) 呪文と役職の決まりを読む。元にして書き換える
//   選ぶ(erabu)         左に組、真ん中に項目、右にその中身(数、名前、呪文)。役職を選ぶ画面(yaku)も同じ形
// 条件と行動の言葉、文、書く形は atama/genri-kotoba.js だけを見る。ここはシートの字を書き換えるだけで、しまうのはアプリの「保存」に任せる
import * as K from '../atama/genri-kotoba.js';
import { okuHaba, okuMade } from '../atama/oku.js';
import { YAKU, yakuOf } from '../atama/yaku.js';
import { load, url } from '../seki/mitsukeru.js';

export const make = (tag, cls = '', o = {}, ...ko) => { const e = document.createElement(tag); e.className = cls; for (const [k, v] of Object.entries(o)) if (k === 'data') Object.assign(e.dataset, v); else if (/^(aria-|role$|style$)/.test(k)) e.setAttribute(k, v); else e[k] = v; e.append(...ko.filter((x) => x !== null && x !== undefined && x !== false)); return e; };
export const fude = (na) => make('i', 'material-icons', { textContent: na, 'aria-hidden': 'true' });
const botan = (cls, o, ...ko) => make('button', cls, { type: 'button', ...o }, ...ko);
const RAN = '行動原理', OMAKASE = 'おまかせ', KOKORO = { 3: 'ほかの手より先にする', 2: 'もっと良い手が無ければ、する', 0: '条件がそろっている間は、しない' };
/** 自分の呪文や装備に無くても、敵から受ける事が多い状態 */
const YOKU = ['帯電', '燃焼', '出血', '拘束', '鈍足', '朦朧', '沈黙', '盲目', '麻痺', '恐怖', '毒', '気絶'];
const SUDE = ['こぶし', 'キック', '頭突き'];

// ---------------------------------------------------------------- 読み込む物: 役職の決まり、呪文の決まり、アプリの辞書。1つが欠けても、残りで動く
const yomikomu = (f, na) => import(f).then((m) => m[na] ?? null).catch((e) => { console.warn('[無人バトル] 決まりを読めない', f, e); return null; });
/** 強化刻印で使えるようになる技を引く、アプリの関数。名前は公開のたびに変わるので、中身の字で探す。無ければ、刻印の技が並びに出ないだけ */
async function kokuinNo() {
  const moto = url('zoukan'), t = await (await fetch(moto)).text();
  for (const m of t.matchAll(/["'`](\.\/chunk-[\w-]+\.js)["'`]/g)) for (const f of Object.values(await import(new URL(m[1], moto).href))) if (typeof f === 'function' && Function.prototype.toString.call(f).includes('activatedLine')) return f;
  return null;
}
const sugata = () => new Promise((r) => { if (document.querySelector('link[data-genri]')) return r(); const l = make('link', '', { rel: 'stylesheet', href: new URL('./genri-ran.css', import.meta.url).href, data: { genri: '' } }); l.onload = l.onerror = () => r(); document.head.append(l); });
let sonae = null;
/** 一度だけ読む。答え: { yaku: 役職の決まり, jiku: 呪文の決まりを引く関数, D: 辞書, kokuin, souko: 個人倉庫の数え方(アプリの物。無い版では null) } */
export const junbi = () => (sonae ??= Promise.all([yomikomu('../atama/yaku-genri-mae.js', 'YAKU_MAE'), yomikomu('../atama/yaku-genri-ushiro.js', 'YAKU_USHIRO'), yomikomu('../atama/jiku.js', 'jikuNoGenri'), load('dictionary').then(async (D) => { await D.dataLibrary.ready(); return D; }).catch((e) => { console.warn('[無人バトル] 辞書を読めない', e); return null; }), kokuinNo().catch(() => null), load('souko').catch(() => null), sugata()]).then(([mae, ushiro, jiku, D, kokuin, souko]) => ({ yaku: { ...mae, ...ushiro }, jiku, D, kokuin, souko })));

const tadasuL = (l) => (Array.isArray(l) ? l : []).map((g, i) => K.tadasu(g, i)).filter(Boolean);
/** その役職の決まり。まだ書かれていない役職は、一番近い役職(moto)の物を借りる */
function yakuKimari(S, id) { if (!K.jidou('yaku', id)) return null; const k = S.yaku[id] ?? S.yaku[YAKU.find((x) => x.id === id)?.moto]; return k ? { wake: String(k.wake ?? ''), genri: tadasuL(k.genri) } : null; }

// ---------------------------------------------------------------- その人の持ち物。名前から選べるように、呪文・武器・技・状態を並べる
const kakko = (t) => [...String(t ?? '').matchAll(/\[([^[\]\n]{1,20}?)(?:[(（]X[)）])?\]/g)].map((m) => m[1]);
const hitotsuzutsu = (l) => [...new Set(l)];
/** build: 出すビルドに選んだプリセット(無ければ、今の装備)。どの並びも、出すビルドの物が先に来る */
function temoto(c, build, presets, { D, kokuin, souko }) {
  const ran = (n) => String(c.detailDataElement?.getFirstElementByName(n)?.value ?? ''), wake = (s) => s.split(/[、,\n]/).map((x) => x.slice(x.indexOf('=') + 1).trim()).filter(Boolean), narabi = (v) => (Array.isArray(v) ? v : []);
  const sp = D?.dataLibrary.spells() ?? {}, it = D?.dataLibrary.items() ?? {}, juOf = (l) => (D ? D.resolveSpellRefs(l, sp).resolved : []), shiOf = (l) => (D ? D.resolveItemRefs(l, it).resolved : []), tok = (l) => narabi(l).map((x) => x?.token).filter((x) => typeof x === 'string');
  // 個人倉庫にしまい切った物は、並べない(抽出戦闘の写しにも入らない)。どれがしまい切った物かは、アプリの数え方(箱 こまかい直し/規則/souko.mjs の kkMiru)で見る。所持数の欄に行の無い品を、いくつ持っているかも、そちらが決める
  const kura = ran('個人倉庫') ? souko?.kkMiru?.(c, Object.values(it)) : null, nashi = new Set((kura?.hyou ?? []).filter((x) => kura.zen.has(x.key)).flatMap((x) => [x.name, ...shiOf([x.name]).map((d) => d.name)])), teNi = (na) => !nashi.has(na);
  // 呪文
  const teichaku = juOf(wake(ran('定着呪文'))), oboe = juOf(wake(ran('呪文'))), tsukau = build ? juOf(narabi(build.moto.fixed)) : teichaku.length ? teichaku : oboe, mita = new Set(), kasane = (l) => l.filter((d) => !mita.has(d.id) && mita.add(d.id));
  const jumon = [{ na: '定着している呪文', l: kasane(tsukau) }, { na: 'ほかのビルドの呪文', l: kasane([...build ? teichaku : [], ...presets.flatMap((p) => juOf(narabi(p.moto.fixed)))]) }, { na: '定着していない呪文', l: kasane(oboe) }].filter((x) => x.l.length);
  // 品。消耗品は、手持ちや装着に入れなくても使える
  const motsu = shiOf(wake(ran('装備名'))).filter((d) => teNi(d.name)), tsukeru = build ? shiOf([...tok(build.moto.held), ...tok(build.moto.worn)]).filter((d) => teNi(d.name)) : (() => { const l = shiOf([...wake(ran('手持ち')), ...wake(ran('装着'))]); return l.length ? l : shiOf(wake(ran('装備中'))); })(), ima = [...tsukeru, ...motsu.filter((d) => /消耗品/.test(d.category ?? ''))];
  const buki = (l) => l.filter((d) => /^(片手|両手)$/.test(d.slot ?? '') && (d.damage || /盾/.test(d.category ?? ''))).map((d) => d.name), kami = narabi(c.detailDataElement?.children.find((x) => x.name === '武器')?.children).map((x) => String(x.children.find((y) => y.name === '名前')?.value ?? '').trim()).filter((n) => n && teNi(n));
  const te = hitotsuzutsu([...buki(ima), ...(build ? [] : kami.filter((n) => !buki(motsu).includes(n))), ...SUDE]), hoka = hitotsuzutsu([...buki(motsu), ...kami]).filter((n) => !te.includes(n));
  // 技。同じ名前の技(「使用」など)は1つにまとめる。頭脳は、技を名前で引く
  let koku = []; try { koku = JSON.parse(ran('刻印') || '[]'); } catch { /* 刻印の無い人 */ } koku = narabi(koku).filter((x) => x && (build ? narabi(build.moto.engravings).some((y) => y?.name === x.name) : x.equipped));
  const waza = new Map(), tasu = (n, moto, aru, def = null) => { if (!n) return; const x = waza.get(n) ?? { n, moto: [], aru: false, def }; if (moto && !x.moto.includes(moto)) x.moto.push(moto); x.aru ||= aru; waza.set(n, x); }; for (const [l, aru] of [[ima, true], [motsu, false]]) for (const d of l) for (const a of narabi(d.rules?.activated)) tasu(a.name, d.name, aru, a);
  try { for (const x of kokuin?.(c) ?? []) if (koku.some((k) => x.itemId.endsWith(':' + k.id))) tasu(x.act?.name, '', true); } catch { /* 刻印の技が出ないだけ */ }
  // 状態と、置く物。呪文が床に置く物の名前も [ ] で書かれるので、状態から外す
  const okimono = (l) => { const n = [], w = (x) => { if (!x || typeof x !== 'object') return; if (/^place(Zone|Field|Constructs|Aura)$/.test(x.type) && typeof x.name === 'string') n.push(x.name); for (const k in x) w(x[k]); }; for (const d of l) w(d.effect), w(d.modes); return n; };
  const zenbu = [...jumon.flatMap((x) => x.l)], oku = new Set(okimono(Object.values(sp))), bun = (d) => [d.effectText, d.uniqueEffectText, d.effect && typeof d.effect === 'string' ? d.effect : '', d.uniqueEffect, d.skillText].join('\n');
  const joutai = hitotsuzutsu([...tsukau, ...ima, ...koku, ...zenbu, ...motsu].flatMap((d) => kakko(bun(d)))).filter((n) => !oku.has(n));
  return { jumon, tsukau: new Set(tsukau.map((d) => d.id)), buki: { te, hoka }, waza: [...waza.values()].sort((a, b) => b.aru - a.aru), joutai, yoku: YOKU.filter((n) => !joutai.includes(n)), oki: hitotsuzutsu(okimono(Object.values(sp).filter((d) => D.dataLibrary.isPublicSpell?.(d.id) ?? true))), defs: tsukau, sp };
}

// ---------------------------------------------------------------- 条件どうしの食い違い
const KURABE_E = { ge: (a, b) => a >= b, le: (a, b) => a <= b, eq: (a, b) => a === b };
/** 一緒には起きない条件があれば、その2つの番号。無ければ null */
export function kuichigai(l) {
  const kazu = (j) => typeof j.v === 'number' && /^(kazu|wari|jumonkazu)$/.test(K.joukenOf(j.k)?.kata);
  for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) {
    const a = l[i], b = l[k], onaji = a.k === b.k && (a.n ?? '') === (b.n ?? ''), futatsu = (f) => f(a, b) || f(b, a);
    if (onaji && kazu(a) && a.k !== 'roundgoto') { const e = [a, b].find((x) => x.h === 'eq'), h = e === a ? b : a; if (e ? !KURABE_E[h.h](e.v, h.v) : a.h !== b.h && (a.h === 'ge' ? a.v > b.v : b.v > a.v)) return [i, k]; }
    else if (onaji && a.h !== b.h && (a.h === 'nai' || b.h === 'nai')) return [i, k];
    if (a.k === b.k && a.n !== b.n && (K.joukenOf(a.k)?.kata === 'erabi' ? ![a.n, b.n].includes('dareka') : a.k === 'mi.na' && a.h === 'aru' && b.h === 'aru')) return [i, k];
    if (futatsu((x, y) => x.k === 'kaisen' && (/^wa\./.test(y.k) || y.k === 'roundgoto' || y.k === 'round' && y.h !== 'le'))) return [i, k];                          // 開戦前は、まだラウンドが始まっていない
    if (futatsu((x, y) => x.k === 'mi.taore' && /^mi\.hpr?$/.test(y.k) && y.h === 'ge' && y.v > 0)) return [i, k];
    if (futatsu((x, y) => x.v === 0 && x.h !== 'ge' && { 'teki.nin': /^teki\.(?!nin|ato)/, 'mikata.nin': /^mi\.(?!taore)/, 'mikata.taore': /^mi\.taore/ }[x.k]?.test(y.k))) return [i, k];   // 1人も居ない
  }
  return null;
}
/** 割り込みの条件(攻撃された時など)が付いているのに、割り込む時には出来ない事か */
const warikomenai = (g) => !!g.suru && g.moshi.some((j) => /^wa\./.test(j.k)) && (/^(ichi|nerai|nokosu)$/.test(K.koudouOf(g.suru.k)?.kumi) || /^(gen|surinuke)$/.test(g.suru.k));
const onajiJ = (a, b) => ['k', 'h', 'v', 'n'].every((x) => (a[x] ?? '') === (b[x] ?? ''));

// ---------------------------------------------------------------- 部品
/** 矢印キーで、並んでいる物の間を動く。向きの先にある一番近い物へ移る。migi / hidari: 端より先へ行く時 */
function yajirushi(hako, sel, { erabu = null, hidari = null, migi = null } = {}) {
  hako.addEventListener('keydown', (e) => {
    const muki = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key], ima = e.target.closest?.(sel); if (!muki || !ima || e.altKey || e.ctrlKey || e.metaKey || !hako.contains(ima)) return;
    const naka = (x) => { const r = x.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [x0, y0] = naka(ima); let yoi = null, ten = Infinity;
    for (const x of hako.querySelectorAll(sel)) { if (x === ima || x.disabled || !x.getClientRects().length) continue; const [x1, y1] = naka(x), mae = (x1 - x0) * muki[0] + (y1 - y0) * muki[1], yoko = Math.abs((x1 - x0) * muki[1]) + Math.abs((y1 - y0) * muki[0]); if (mae < 4 || muki[0] && yoko > 12) continue; const z = mae + yoko * 3; if (z < ten) { ten = z; yoi = x; } }
    if (yoi) { e.preventDefault(); yoi.focus(); erabu?.(yoi); } else if (muki[0] < 0 && hidari) { e.preventDefault(); hidari(); } else if (muki[0] > 0 && migi) { e.preventDefault(); migi(); }
  });
  return hako;
}
/** タブで止まるのは、並びの中の1つだけにする。選んである物か、無ければ最初の物 */
const tabHitotsu = (l) => { const a = l.find((x) => x.matches('[aria-checked="true"],[aria-selected="true"],[aria-pressed="true"]')) ?? l[0]; for (const x of l) x.tabIndex = x === a ? 0 : -1; return l; };
/** 1つ選ぶ。yoko: 横に並べる。l: [{ id, na, setsumei }] */
function hitotsuErabu(na, l, ima, erabu, { yoko = false } = {}) {
  const b = l.map((x) => botan('gr-eru', { role: 'radio', data: { v: String(x.id ?? '') }, onclick: () => { shirusu(x.id); erabu(x.id); } }, make('span', '', { textContent: x.na }), x.setsumei && make('small', '', { textContent: x.setsumei }))), shirusu = (id) => { l.forEach((x, i) => b[i].setAttribute('aria-checked', String((x.id ?? '') === (id ?? '')))); tabHitotsu(b); };
  shirusu(ima); return yajirushi(make('div', yoko ? 'gr-yoko' : 'gr-tate', { role: 'radiogroup', 'aria-label': na }, ...b), '.gr-eru', { erabu: (x) => x.click() });
}
/** 数を決める。− 、打つ所、＋ 。kizami: 押すたびに動く量 */
function kazuEru({ na, v, min, max, tani, kizami = 1, kawaru, id }) {
  const uchi = make('input', 'gr-kazu', { type: 'text', inputMode: 'numeric', autocomplete: 'off', value: String(v), 'aria-label': na, data: { testid: 'genri-kazu-' + id } }), osameru = (n) => Math.max(min, Math.min(max, n));
  let ima = v; const kaeru = (n, kaku = true) => { ima = osameru(n); if (kaku) uchi.value = String(ima); hiku.disabled = ima <= min; tasu.disabled = ima >= max; kawaru(ima); }, ugoku = (m) => kaeru(kizami > 1 ? (m > 0 ? Math.floor(ima / kizami) + 1 : Math.ceil(ima / kizami) - 1) * kizami : ima + m);
  const hiku = botan('gr-maru', { 'aria-label': na + 'を減らす', tabIndex: -1, onclick: () => ugoku(-1) }, fude('remove')), tasu = botan('gr-maru', { 'aria-label': na + 'を増やす', tabIndex: -1, onclick: () => ugoku(1) }, fude('add')); hiku.disabled = v <= min; tasu.disabled = v >= max;
  const yomu = () => { const t = uchi.value.normalize('NFKC').replace(/[^\d]/g, ''); if (t) kaeru(+t, false); }; uchi.addEventListener('input', (e) => { if (!e.isComposing) yomu(); }); uchi.addEventListener('compositionend', yomu); uchi.addEventListener('change', () => { uchi.value = String(ima); }); uchi.addEventListener('focus', () => uchi.select());
  uchi.addEventListener('keydown', (e) => { const m = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (m) { e.preventDefault(); ugoku(m); } });
  return make('div', 'gr-kazueru', {}, hiku, uchi, tasu, tani && make('span', 'gr-tani', { textContent: tani }));
}
const midashi = (t) => make('h4', 'gr-ko-midashi', { textContent: t });
/** 絞り込みに使う字。平仮名と片仮名、全角と半角を分けない */
const narasu = (s) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[\u3041-\u3096]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 96)).replace(/[\s・･=＝-]/g, '');
/** 呪文1つ。系統の字と色は、アプリの呪文の並びと同じ */
function jumonFuda(d, o = {}) { const k = d.school ?? ''; return botan('gr-jumon', { data: { id: d.id }, ...o }, make('span', 'gr-keitou', { textContent: k.startsWith('クライン') ? '星' : k.slice(0, 1), style: k ? `border-color:var(--sb-c-${k},var(--iac-border))` : 'visibility:hidden' }), make('span', 'gr-jumon-na', { textContent: d.name }), make('small', '', { textContent: [Number.isFinite(d.grade) && d.grade + '級', Number.isFinite(d.mp) && d.mp + 'MP'].filter(Boolean).join(' ') })); }

// ---------------------------------------------------------------- 画面
/** その人の行動原理の画面を用意する。
 *  waku: 編集画面のスクロールする所、chara(): 今のキャラシ、yomu(欄) / kaku(欄, 字): シートの読み書き、preset(キャラシ): [{ id, name, moto }]、kinshi(): 変えられない時、nafuda(): ほかの参加者のPCの名前、tojita(): 閉じた時 */
export function genriNo({ waku, chara, yomu, kaku, preset, kinshi, nafuda, tojita }) {
  let S = null, sec = null, naka = null, owari = null, ue = 0, mai = [], shirase = null, eta = '', hikae = { kagi: null, m: null };   // S: 読み込んだ物、mai: 開いている画面の重なり(一番後ろが今出ている物)
  let kakichu = false; const genri = () => K.yomu(yomu(RAN)), kakikomu = (na, v) => { kakichu = true; try { kaku(na, v); } finally { kakichu = false; } }, shimau = (o) => kakikomu(RAN, K.kaku(o));   // kakichu: 自分で書いている間は、変わった知らせで描き直さない
  const buildOf = (c) => { const id = yomu('出すビルド'); return id ? preset(c).find((x) => x.id === id) ?? null : null; };
  /** 持ち物。シートの、もとになる欄が変わった時だけ作り直す */
  function mono() {
    const c = chara(), d = c?.detailDataElement, kagi = JSON.stringify([yomu('出すビルド'), ...['呪文', '定着呪文', '編成プリセット', '装備名', '所持数', '個人倉庫', '手持ち', '装着', '装備中', '刻印'].map((n) => String(d?.getFirstElementByName(n)?.value ?? '')), d?.children.find((x) => x.name === '武器')?.children.map((x) => x.children.map((y) => y.value))]);
    if (hikae.kagi !== kagi) hikae = { kagi, m: temoto(c, buildOf(c), preset(c), S) }; return hikae.m;
  }
  const yakuIma = () => yakuOf(yomu('役職'));
  /** 呪文の決まり。出すビルドの呪文から決まる */
  function jiku() { if (!K.jidou('jiku')) return []; try { return (S.jiku?.(mono().defs) ?? []).filter((x) => K.jidou('jiku', x.jiku)).map((x) => ({ ...x, genri: tadasuL(x.genri) })).filter((x) => x.genri.length); } catch (e) { console.warn('[無人バトル] 呪文の決まりを読めない', e); return []; } }
  const kimariZenbu = () => [...jiku().flatMap((x) => x.genri.map((g) => ({ g, na: `《${x.na}》の決まり`, wake: x.wake, naze: '理由' }))), ...((y) => (y ? (yakuKimari(S, y.id)?.genri ?? []).map((g) => ({ g, na: `${y.na}の決まり`, wake: yakuKimari(S, y.id).wake, naze: '戦い方' })) : []))(yakuIma())];

  // ---- 名前と文
  /** 「その敵」「その味方」と言える条件があるか。割り込みの条件は、攻撃した敵と狙われた味方を指す */
  const sono = (g, to) => g.moshi.some((j) => K.joukenOf(j.k)?.to === to || /^wa\./.test(j.k));
  const jumonOf = (n) => { const m = mono(); return m.sp[n] ?? Object.values(m.sp).find((d) => d.name === n) ?? null; }, wazaNa = (n) => { const x = mono().waza.find((y) => y.n === n); return x?.moto.length && /^(使用|使う|食べる|飲む|投げつける)$/.test(n) ? x.moto.join('か') : `〈${n}〉`; };
  /** 場に置く物を選んでいれば、その定義。置く物でなければ null */
  const okuDef = (s) => { const d = s?.k === 'ju' ? jumonOf(s.n) : s?.k === 'no' ? mono().waza.find((y) => y.n === s.n)?.def : null; return okuHaba(d) ? d : null; };
  const C = { oku: (s) => okuMade(okuDef(s)), hp: (n) => !!jumonOf(n)?.extraCost?.hpExpr, jumon: (n) => `《${n ? jumonOf(n)?.name ?? n : '…'}》`, buki: (n) => n, nouryoku: (n) => (n ? wazaNa(n) : '…'), waza: (n) => (jumonOf(n) ? `《${jumonOf(n).name}》` : n) };
  const bunJ = (j) => (j ? K.bunJouken(/^(tsuki|na)$/.test(K.joukenOf(j.k)?.kata) && !j.n ? { ...j, n: '…' } : j, C) : '…'), bunK = (g) => {
    if (!g.suru) return '…'; const s = K.bunKoudou(g, C), { to, jun } = g.suru;
    return K.JUN[to] && !jun && !sono(g, to) ? s.replace(/その(敵|味方)/, '$1') : s;   // 相手を選ぶ条件が無いのに「その敵」とは言わない
  };
  /** 1行の文を、条件とする事に分ける。at: 今決めている所(条件の番号か 'k')に印を付ける */
  function bun(g, at = null) {
    const in_ = (t, on) => (on ? make('mark', 'gr-ima', { textContent: t }) : t), l = g.moshi.flatMap((j, i) => [...(i ? ['、'] : []), in_(bunJ(j), at === i)]);
    return [make('span', 'gr-moshi', {}, ...(l.length ? ['もし', ...l, 'なら、'] : ['いつも、'])), make('span', 'gr-suru', {}, in_(bunK(g), at === 'k'))];
  }
  /** その動きが使う物のうち、出すビルドに無い物の名前。あれば、その動きは働かない */
  function nai(g) {
    const m = mono(), out = new Set(), ju = (n) => { if (n && !m.tsukau.has(jumonOf(n)?.id)) out.add(C.jumon(n)); }, bu = (n) => { if (n && !m.buki.te.includes(n)) out.add(n); };
    for (const j of g.moshi) if (/^jumon/.test(K.joukenOf(j.k)?.kata)) ju(j.n);
    const s = g.suru, k = K.koudouOf(s?.k)?.n; if (k === 'jumon') ju(s.n); else if (k === 'buki') bu(s.n); else if (k === 'waza' && s.n) (jumonOf(s.n) ? ju : bu)(s.n); else if (k === 'nouryoku' && !m.waza.find((x) => x.n === s.n)?.aru) out.add(C.nouryoku(s.n)); return [...out];
  }

  /** その動きが、いつまでも働かない理由。働くなら空 */
  function hatarakanai(g) { const n = nai(g); return n.length ? `今のビルドに${n.join('と')}が無いので、働きません` : kuichigai(g.moshi) ? '条件が一緒には起きないので、働きません' : warikomenai(g) ? '割り込む時には出来ないので、働きません' : ''; }

  // ---- 直す
  const atarashiiId = (o) => { let id = 'g-' + Date.now().toString(36); while (o.l.some((x) => x.id === id)) id += 'x'; return id; };
  const totonoeru = (g) => { const s = g.suru; if (s && K.JUN[s.to] && !s.jun && !sono(g, s.to) && !okuDef(s)) s.jun = s.to === 'foe' ? 'toru' : 'abunai'; return g; };
  const imaG = (m) => (m.id ? genri().l.find((x) => x.id === m.id) ?? null : m.shita);
  /** 組んでいる動きを変える。する事が決まった所で、一覧の一番上に入る */
  function naosu(m, f) {
    const g = totonoeru(f(structuredClone(imaG(m)))), o = genri(); if (m.id) { o.l = o.l.map((x) => (x.id === m.id ? g : x)); shimau(o); return; }
    if (!g.suru) { m.shita = g; return; } g.id = atarashiiId(o); o.l.unshift(g); shimau(o); m.id = g.id;
  }
  function kesu(m) {
    const mae = yomu(RAN), o = genri(), moto = m.id.replace(/^k-/, '').replace(/_+$/, ''), kopi = m.id.startsWith('k-') && o.off.includes(moto) && !o.l.some((x) => x.id !== m.id && x.id.startsWith('k-' + moto)); o.l = o.l.filter((x) => x.id !== m.id); if (kopi) o.off = o.off.filter((x) => x !== moto);
    shimau(o); shirase = { t: kopi ? '消して、元の決まりに戻しました。' : '1つ消しました。', b: '元に戻す', f: () => { kakikomu(RAN, mae); shirase = null; egaku(); } }; modoru();
  }
  /** 決まりを切って、同じ中身を自分の動きとして足す */
  function kakikae(g) { const o = genri(), h = structuredClone(g); h.on = true; h.id = 'k-' + g.id; while (o.l.some((x) => x.id === h.id)) h.id += '_'; o.l.unshift(h); if (!o.off.includes(g.id)) o.off.push(g.id); shimau(o); mai.splice(-1, 1, { kata: 'hitotsu', id: h.id }); egaku(); }

  // ---- 開く、進む、戻る
  const koko = () => mai.at(-1), iru = () => document.activeElement !== sec && sec.contains(document.activeElement);   // iru: フォーカスが、この画面のどれかの部品にある
  function hiraku(m) {
    if (sec) return; ue = waku.scrollTop; naka = make('div', 'gr-naka'); sec = make('section', 'gr', { 'aria-label': m.kata === 'yaku' ? '役職' : RAN, tabIndex: -1, data: { testid: 'genri' } }, naka); shirase = null; mai = [m]; waku.style.display = 'none'; waku.after(sec);
    // Esc で1つ戻る。何も無い所や、上の「保存」を押した後でも効くように、編集画面の全体で受ける(「保存していない変更があります」の窓は、この外に出る)
    owari = new AbortController(); (waku.closest('[data-testid="nepheria-library-editor"]') ?? sec).addEventListener('keydown', (e) => { if (e.key !== 'Escape' || e.isComposing || e.defaultPrevented) return; e.preventDefault(); e.stopPropagation(); const s = e.target.closest?.('.gr-shibori'); if (s?.value) { s.value = ''; s.dispatchEvent(new Event('input')); } else modoru(); }, { signal: owari.signal }); egaku();
  }
  function tojiru() { if (!sec) return; const m = mai[0]; owari.abort(); sec.remove(); sec = naka = null; mai = []; eta = ''; waku.style.display = ''; waku.scrollTop = ue; tojita?.(m.kata); }
  const susumu = (m) => { const e = document.activeElement; koko().fuda = e?.dataset?.f ?? null; koko().ue = sec.scrollTop; shirase = null; mai.push(m); egaku(); };
  function modoru() {
    const m = koko(); if (mai.length < 2) return tojiru(); mai.pop();
    if (m.kata === 'hitotsu' && m.id) koko().fuda = 'gyou-' + m.id;
    // 条件だけ組んで、する事を決めずに戻った時。黙って捨てずに、続きから組めるようにする
    if (m.kata === 'hitotsu' && !m.id && m.shita.moshi.length) shirase = { t: 'する事が決まっていないので、足していません。', b: '続きを組む', f: () => susumu(m) };
    egaku();
  }
  /** 今の画面を描き直す。スクロールとフォーカスは、できるだけ元の所に置く */
  function egaku() {
    if (!sec) return; if (!S) { naka.replaceChildren(atama('キャラシに戻る', RAN)); return; }
    let m = koko(); while (mai.length > 1 && (m.kata === 'hitotsu' && !imaG(m) || m.kata === 'erabu' && !imaG(m.oya) || m.kata === 'kimari' && !kimariZenbu().some((x) => x.g.id === m.id))) { mai.pop(); m = koko(); }   // 別の窓の変更と合わさって、開いていた物が無くなった時
    eta = shirushi(); const e = document.activeElement, f = m.fuda ?? (iru() ? e.dataset?.f : null), y = m.ue ?? (naka.dataset.kata === m.kata ? sec.scrollTop : 0); m.fuda = m.ue = null; naka.dataset.kata = m.kata; naka.replaceChildren(...GAMEN[m.kata](m).filter(Boolean)); sec.scrollTop = y;
    const saki = (f && [...sec.querySelectorAll('[data-f]')].find((x) => x.dataset.f === f)) || (iru() ? null : sec.querySelector('[data-hajime]') ?? sec.querySelector('.gr-modoru')); saki?.focus({ preventScroll: !f });
  }
  /** シートの、この画面に出る所。同じなら描き直さない */
  const shirushi = () => JSON.stringify([yomu(RAN), yomu('役職'), S && mono() && hikae.kagi, kinshi()]);
  function atama(modoruNa, na, ...migi) { return make('header', 'gr-atama', {}, botan('gr-modoru', { onclick: modoru, data: { testid: 'genri-modoru', f: 'modoru' } }, fude('arrow_back'), modoruNa), na && make('h3', '', { textContent: na }), make('span', 'gr-aida'), ...migi); }
  const shiraseE = () => make('div', 'gr-shirase', { role: 'status' }, ...(shirase ? [shirase.t, botan('gr-moji', { textContent: shirase.b, onclick: shirase.f, data: { testid: 'genri-shirase', f: 'shirase' } })] : []));

  // ---- 一覧
  function kirikae(on, f, kawaru) { const b = botan('gr-kirikae', { role: 'switch', 'aria-checked': String(on), 'aria-label': 'この動きを使う', title: on ? '使っています。押すと切ります' : '切ってあります。押すと使います', data: { f }, onclick: () => { kawaru(!on); egaku(); } }, make('span')); b.disabled = kinshi(); return b; }
  function gyou(g, on, kesuE, hirakuE, tsukami = null) {
    const n = on && hatarakanai(g), naka = botan('gr-gyou-naka', { onclick: hirakuE, data: { f: 'gyou-' + g.id, testid: 'genri-gyou' } }, ...bun(g), fude('chevron_right'), n && make('span', 'gr-nai', { textContent: n }));
    return make('li', 'gr-gyou' + (on ? '' : ' is-kiri'), { data: { id: g.id } }, tsukami || make('span'), naka, kirikae(on, 'kiri-' + g.id, kesuE));
  }
  /** つかんで並べ替える。押したまま動かすか、矢印キー */
  function tsukamiNo(g) {
    const b = botan('gr-tsukami', { 'aria-label': '並べ替える。上下の矢印キーでも動きます', title: 'つかんで並べ替える。上下の矢印キーでも動きます', data: { f: 'tsukami-' + g.id } }, fude('drag_indicator')), narabi = (l) => { const o = genri(), i = new Map(l.map((id, k) => [id, k])); o.l.sort((a, z) => i.get(a.id) - i.get(z.id)); shimau(o); koko().fuda = 'tsukami-' + g.id; koko().ue = sec.scrollTop; egaku(); };
    b.addEventListener('keydown', (e) => { const m = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!m) return; e.preventDefault(); const l = genri().l.map((x) => x.id), i = l.indexOf(g.id), k = i + m; if (k < 0 || k >= l.length) return; l.splice(k, 0, ...l.splice(i, 1)); narabi(l); });
    b.addEventListener('pointerdown', (e) => {
      if (e.button) return; e.preventDefault(); b.focus(); b.setPointerCapture(e.pointerId); const li = b.closest('li'), ul = li.parentElement, h = sec; let y0 = e.clientY, y = e.clientY, ugoita = false, t = 0; li.classList.add('is-tsukami');
      // 動かした分だけずらして見せ、隣の行の真ん中を越えたら、隣の行の方を動かす(つかんでいる行を動かすと、ブラウザがつかんだ事を忘れる)
      const awaseru = () => { li.style.transform = ''; for (let i = 0; i < 60; i++) { const r = li.getBoundingClientRect(), top = r.top + y - y0, m = li.previousElementSibling, a = li.nextElementSibling, mr = m?.getBoundingClientRect(), ar = a?.getBoundingClientRect(); if (mr && top < mr.top + mr.height / 2) li.after(m); else if (ar && top + r.height > ar.top + ar.height / 2) li.before(a); else break; y0 += li.getBoundingClientRect().top - r.top; ugoita = true; } const r = li.getBoundingClientRect(), u = ul.getBoundingClientRect(); li.style.transform = `translateY(${Math.max(u.top - r.top, Math.min(u.bottom - r.bottom, y - y0))}px)`; };   // 一覧の外へは、はみ出さない
      const hashi = () => { if (!li.isConnected) return owari(); const r = h.getBoundingClientRect(), d = Math.min(0, y - r.top - 104) || Math.max(0, y - r.bottom + 40); if (d) { const s = h.scrollTop; h.scrollTop += Math.sign(d) * Math.min(24, 4 + Math.abs(d) / 2); y0 -= h.scrollTop - s; awaseru(); } t = requestAnimationFrame(hashi); }; t = requestAnimationFrame(hashi);   // 端まで持って行くと、一覧が流れる
      const ugoku = (q) => { y = q.clientY; awaseru(); }, owari = () => { cancelAnimationFrame(t); b.removeEventListener('pointermove', ugoku); b.removeEventListener('pointerup', owari); b.removeEventListener('pointercancel', owari); li.classList.remove('is-tsukami'); li.style.transform = ''; if (ugoita && li.isConnected) narabi([...ul.children].map((x) => x.dataset.id)); };
      b.addEventListener('pointermove', ugoku); b.addEventListener('pointerup', owari); b.addEventListener('pointercancel', owari);
    });
    return b;
  }
  const kado = (id, na, migi, ...ko) => make('section', 'gr-kado', { data: { testid: 'genri-kado-' + id } }, make('header', '', {}, make('h4', '', { textContent: na }), ...migi), ...ko), narabiE = (l) => make('ul', '', { role: 'list' }, ...l);
  function ichiran() {
    const o = genri(), dame = kinshi(), j = jiku(), y = yakuIma(), k = y && yakuKimari(S, y.id), kiri = (id) => (on) => { const o = genri(); o.off = on ? o.off.filter((x) => x !== id) : [...o.off, id]; shimau(o); }, gyouK = (g) => gyou(g, !o.off.includes(g.id), kiri(g.id), () => susumu({ kata: 'kimari', id: g.id })), ippai = o.l.length >= K.GENRI_MADE;
    const tasu = !dame && botan('gr-ao', { title: ippai ? `足せるのは${K.GENRI_MADE}個までです` : '', disabled: ippai, data: { testid: 'genri-tasu', f: 'tasu', hajime: '' }, onclick: () => susumu({ kata: 'hitotsu', id: null, shita: { id: '', on: true, moshi: [], suru: null, tsuyo: 2 } }) }, fude('add'), '動きを足す');
    return [atama('キャラシに戻る', RAN, shiraseE()), make('div', 'gr-hon', {}, make('p', 'gr-setsumei', { textContent: '食い違った時は、上にある動きが勝ちます。' + (ippai && !dame ? `足せる動きは${K.GENRI_MADE}個までです。` : '') }),
      kado('jibun', '自分で足した動き', [tasu], o.l.length > 0 && narabiE(o.l.map((g) => gyou(g, g.on, (on) => { const o = genri(); o.l.find((x) => x.id === g.id).on = on; shimau(o); }, () => susumu({ kata: 'hitotsu', id: g.id }), !dame && o.l.length > 1 && tsukamiNo(g))))),
      j.length > 0 && kado('jiku', '呪文の決まり', [], ...j.map((x) => { const d = jumonOf(x.jumon); return make('div', 'gr-jiku', {}, make('h5', '', {}, make('span', 'gr-keitou', { textContent: (d?.school ?? '').slice(0, 1), style: `border-color:var(--sb-c-${d?.school},var(--iac-border))` }), x.na), narabiE(x.genri.map(gyouK))); })),
      !(y ? K.jidou('yaku', y.id) : K.JIDOU.yaku === true) ? kado('yaku', '役職', [!dame && botan('gr-hai', { textContent: y ? '役職を変える' : '役職を選ぶ', data: { testid: 'genri-yaku', f: 'yaku' }, onclick: () => susumu({ kata: 'yaku' }) })], make('p', 'gr-kara', { textContent: y ? `${y.na}。${y.toki}` : 'おまかせ。装備や呪文を見て、合う役職を自動で決めます。' })) : kado('yaku', y ? `${y.na}の決まり` : '役職の決まり', [!dame && botan('gr-hai', { textContent: y ? '役職を変える' : '役職を選ぶ', data: { testid: 'genri-yaku', f: 'yaku' }, onclick: () => susumu({ kata: 'yaku' }) })], k ? narabiE(k.genri.map(gyouK)) : make('p', 'gr-kara', { textContent: y ? 'この役職の決まりは、まだありません。' : '役職を選ぶと、その役の動きがここに並びます。' })))];
  }

  // ---- 決まりの中身
  function kimari(m) {
    const x = kimariZenbu().find((y) => y.g.id === m.id), dame = kinshi(), ippai = genri().l.length >= K.GENRI_MADE;
    return [atama(RAN + 'に戻る', x.na), make('div', 'gr-hon', {}, make('p', 'gr-bun', {}, ...bun(x.g)), make('div', 'gr-dan', {}, make('h4', '', { textContent: x.naze }), make('p', '', { textContent: x.wake })),
      !dame && make('div', 'gr-dan', {}, make('span'), make('div', '', {}, botan('gr-ao', { textContent: 'これを元に書き換える', disabled: ippai, title: ippai ? `足せるのは${K.GENRI_MADE}個までです` : '', data: { testid: 'genri-moto', f: 'moto', hajime: '' }, onclick: () => kakikae(x.g) }), make('p', 'gr-setsumei', { textContent: 'この決まりを切り、同じ中身を自分の動きとして足します。' }))))];
  }

  // ---- 1つの動き
  function hitotsu(m) {
    const g = imaG(m), dame = kinshi(), d = K.koudouOf(g.suru?.k), ku = kuichigai(g.moshi), onaji = g.moshi.findIndex((a, i) => g.moshi.findIndex((b) => onajiJ(a, b)) !== i), n = g.suru ? nai(g) : [];
    const chuui = ku ? `「${bunJ(g.moshi[ku[0]])}」と「${bunJ(g.moshi[ku[1]])}」は、一緒には起きません。この動きは働きません。` : onaji >= 0 ? `「${bunJ(g.moshi[onaji])}」が2つあります。` : warikomenai(g) ? `割り込む時に「${bunK({ ...g, tsuyo: -1 })}」は出来ません。この動きは働きません。` : '';
    const ko = (t, f, hirakuE, hazusu) => (dame ? make('li', '', { textContent: t }) : make('li', '', {}, botan('gr-ko', { onclick: hirakuE, data: { f, testid: 'genri-ko' } }, make('span', '', { textContent: t }), fude('chevron_right')), hazusu && botan('gr-maru', { 'aria-label': `「${t}」を外す`, title: '外す', onclick: hazusu, data: { f: 'hazusu-' + f } }, fude('close'))));
    return [atama(RAN + 'に戻る', '', !dame && m.id && botan('gr-hai', { textContent: 'この動きを消す', data: { testid: 'genri-kesu', f: 'kesu' }, onclick: () => kesu(m) }), !dame && botan('gr-ao', { textContent: 'できた', disabled: !m.id, title: m.id ? '' : 'する事を選ぶと足せます', data: { testid: 'genri-dekita', f: 'dekita' }, onclick: modoru })),
      make('div', 'gr-hon', {}, make('p', 'gr-bun', { data: { testid: 'genri-bun' } }, ...bun(g)),
        make('div', 'gr-dan' + (dame ? ' is-yomu' : ''), {}, make('h4', '', { textContent: 'いつ' }), make('div', '', {}, g.moshi.length > 0 ? make('ul', 'gr-kos', { role: 'list' }, ...g.moshi.map((j, i) => ko(bunJ(j), 'j' + i, () => susumu({ kata: 'erabu', nani: 'j', oya: m, i }), () => { naosu(m, (g) => { g.moshi.splice(i, 1); return g; }); egaku(); }))) : dame && make('p', '', { textContent: 'いつも' }),
          chuui && make('p', 'gr-chuui', { textContent: chuui, role: 'status', data: { testid: 'genri-chuui' } }), !dame && g.moshi.length < K.JOUKEN_MADE && botan('gr-tasu', { data: { testid: 'genri-jouken', f: 'jouken', ...(g.suru ? {} : { hajime: '' }) }, onclick: () => susumu({ kata: 'erabu', nani: 'j', oya: m, i: g.moshi.length }) }, fude('add'), '条件を足す'))),
        make('div', 'gr-dan' + (dame ? ' is-yomu' : ''), {}, make('h4', '', { textContent: '何をする' }), make('div', '', {}, g.suru ? make('ul', 'gr-kos', { role: 'list' }, ko(bunK({ ...g, tsuyo: d.tsuyo.includes(0) && g.tsuyo === 0 ? 0 : -1 }), 'k', () => susumu({ kata: 'erabu', nani: 'k', oya: m }))) : botan('gr-tasu', { data: { testid: 'genri-koudou', f: 'k' }, onclick: () => susumu({ kata: 'erabu', nani: 'k', oya: m }) }, fude('add'), 'する事を選ぶ'), n.length > 0 && make('p', 'gr-chuui', { textContent: `今のビルドに${n.join('と')}が無いので、この動きは働きません。` }))),
        g.suru && make('div', 'gr-dan', { data: { testid: 'genri-tsuyo' } }, make('h4', '', { textContent: 'どれくらい守る' }), dame ? make('p', '', { textContent: K.TSUYOSA.find((x) => x.id === g.tsuyo).na }) : make('div', 'gr-tsuyo', {}, hitotsuErabu('どれくらい守る', K.TSUYOSA.filter((x) => d.tsuyo.includes(x.id)).map((x) => ({ ...x, setsumei: KOKORO[x.id] })), g.tsuyo, (v) => { naosu(m, (g) => ({ ...g, tsuyo: v })); egaku(); sec.querySelector('[data-testid="genri-tsuyo"] [aria-checked="true"]')?.focus(); }, { yoko: true }))))];
  }

  // ---- 選ぶ
  /** 左の列(組)と真ん中の列(項目)。l: [{ id, na, setsumei }]、erabu(id, 押したか) */
  function retsu(na, l, ima, erabu, { testid, hidari, migi }) {
    const b = l.map((x) => botan('gr-kou', { role: 'option', data: { v: x.id }, onclick: () => era(x.id, true) }, make('span', '', { textContent: x.na }), x.setsumei && make('small', '', { textContent: x.setsumei }))), shirusu = (id) => { for (const e of b) e.setAttribute('aria-selected', String(e.dataset.v === id)); tabHitotsu(b); }, era = (id, osu) => { shirusu(id); erabu(id, osu); };
    shirusu(ima); return yajirushi(make('div', 'gr-retsu', { role: 'listbox', 'aria-label': na, data: { testid } }, ...b), '.gr-kou', { erabu: (x) => era(x.dataset.v, false), hidari, migi: () => { const x = document.activeElement; if (x.getAttribute('aria-selected') === 'true') migi(); else era(x.dataset.v, true); } });
  }
  const fokasuRetsu = (id) => { const e = sec?.querySelector(`[data-testid="${id}"]`), b = e?.querySelector('[aria-selected="true"]') ?? e?.querySelector('.gr-kou'); b?.focus({ preventScroll: true }); b?.scrollIntoView({ block: 'nearest' }); };
  /** 右の列の、最初に決める物へ移る。決める物が無ければ、決めるボタンへ */
  const fokasuNaka = () => (sec?.querySelector('.gr-nakami :is(.gr-shibori, .gr-kazu, [tabindex="0"])') ?? sec?.querySelector('.gr-kimeru:not(:disabled)'))?.focus();
  /** 3つの列の画面。左を選ぶと真ん中が、真ん中を選ぶと右が変わる。o: { ue: 上に出す物, kumi, kumiIma, kouOf(組), kouIma, kumiEra(組), kouEra(項目), nakami(): 右に出す物, kimeruNa, kimeru(), taran(): 足りない物 } */
  function san(modoruNa, na, o) {
    const mannaka = make('div', 'gr-waku'), nakami = make('div', 'gr-nakami', { data: { testid: 'genri-nakami' } }), b = botan('gr-ao gr-kimeru', { textContent: o.kimeruNa, data: { testid: 'genri-kimeru' }, onclick: () => { if (!o.taran()) o.kimeru(); } });
    const kawaru = () => { const t = o.taran(); b.disabled = !!t; b.title = t ? `${t}を選ぶと決められます` : ''; o.kawaru?.(); }, migi = () => { nakami.replaceChildren(...[o.nakami(kawaru, migi)].flat(Infinity).filter(Boolean)); nakami.scrollTop = 0; kawaru(); };
    const koR = () => mannaka.replaceChildren(retsu('項目', o.kouOf(o.kumiIma()), o.kouIma(), (id, osu) => { o.kouEra(id); migi(); if (osu) fokasuNaka(); }, { testid: 'genri-koumoku', hidari: () => fokasuRetsu('genri-kumi'), migi: fokasuNaka }));
    const hidari = make('div', 'gr-waku', {}, retsu('組', o.kumi, o.kumiIma(), (id, osu) => { o.kumiEra(id); koR(); migi(); if (osu) fokasuRetsu('genri-koumoku'); }, { testid: 'genri-kumi', migi: () => fokasuRetsu('genri-koumoku') })); koR(); migi();
    // 数を打った所や、選んである物の上で Enter を押すと決まる。左の矢印で、真ん中の列へ戻る
    nakami.addEventListener('keydown', (e) => { if (e.isComposing) return; if (e.key === 'Enter' && e.target.matches('.gr-kazu, .gr-uchi, [aria-checked="true"], .gr-fuda[aria-pressed="true"]') && !b.disabled) { e.preventDefault(); b.click(); } else if (e.key === 'ArrowLeft' && !e.defaultPrevented && !e.target.matches('input')) { e.preventDefault(); fokasuRetsu('genri-koumoku'); } });
    const h = (o.kouIma() ? nakami.querySelector('.gr-kazu') : null) ?? (o.kouIma() ? mannaka : hidari).querySelector('[tabindex="0"]'); if (h) h.dataset.hajime = ''; return [atama(modoruNa, na), o.ue, make('div', 'gr-san', {}, hidari, mannaka, nakami), b];
  }
  /** 条件の初めの形、行動の初めの形 */
  function hajime(J, id) {
    if (J) { const d = K.joukenOf(id); return { k: id, h: d.h[0], ...(d.v !== undefined ? { v: d.v } : {}), ...(d.kata === 'erabi' ? { n: d.erabi[0].id } : /^(tsuki|jumon|jumonkazu|na)$/.test(d.kata) ? { n: '' } : {}) }; }
    const d = K.koudouOf(id); return { k: id, ...(d.n === 'shurui' ? { n: K.SHURUI[0].id } : {}), ...(d.to ? { to: d.to[0] } : {}), ...(d.v ? { v: d.v.v } : {}), ...(d.by ? { by: d.by.v } : {}) };
  }
  /** 条件か、する事を1つ選ぶ画面。m: { nani: 'j' 条件 / 'k' する事, oya: 1つの動きの画面, i: 条件の番号 } */
  function erabu(m) {
    const J = m.nani === 'j', oya = imaG(m.oya), moto = (J ? oya.moshi[m.i] : oya.suru) ?? null, kumi = J ? K.KUMI_J : K.KUMI_K, zen = J ? K.JOUKEN : K.KOUDOU, of = J ? K.joukenOf : K.koudouOf;
    if (!m.oboe) { m.oboe = new Map(); m.saigo = new Map(); m.kari = moto && structuredClone(moto); m.kumi = of(moto?.k)?.kumi ?? kumi[0].id; if (moto) { m.oboe.set(moto.k, m.kari); m.saigo.set(m.kumi, moto.k); } }   // 選び直しても、途中まで決めた数や名前は残す
    const ue = make('p', 'gr-bun', { data: { testid: 'genri-bun' } }), osameru = (g) => { if (J) g.moshi[m.i] = m.kari; else { g.suru = m.kari; const d = of(m.kari?.k); if (d && !d.tsuyo.includes(g.tsuyo)) g.tsuyo = d.tsuyo.includes(2) ? 2 : d.tsuyo[0]; if (m.kari) totonoeru(g); } return g; }, kariG = () => osameru(structuredClone(oya));
    return san('やめて戻る', J ? '条件' : 'する事', {
      ue: make('div', 'gr-ue', {}, ue), kumi: kumi.filter((x) => zen.some((y) => y.kumi === x.id)), kumiIma: () => m.kumi, kouOf: (id) => zen.filter((x) => x.kumi === id), kouIma: () => m.kari?.k,
      kumiEra(id) { m.kumi = id; m.kari = m.oboe.get(m.saigo.get(id)) ?? null; }, kouEra(id) { m.kari = m.oboe.get(id) ?? hajime(J, id); m.oboe.set(id, m.kari); m.saigo.set(m.kumi, id); m.sagasu = ''; m.hiroge = false; },
      nakami(kawaru, kakinaoshi) { const g = kariG(); return m.kari ? (J ? nakaJ : nakaK)(m, g, kawaru, kakinaoshi) : []; }, kawaru: () => ue.replaceChildren(...bun(kariG(), J ? m.i : 'k')),
      kimeruNa: J ? 'この条件にする' : 'この動きにする', taran() { if (!m.kari) return J ? '条件' : 'する事'; const d = of(m.kari.k), x = J ? d.kata : d.n; return m.kari.n ? '' : { tsuki: '状態の名前', na: '味方の名前', jumon: '呪文', jumonkazu: '呪文', nouryoku: '使う物' }[x] ?? ''; },
      kimeru() { const k = m.kari; naosu(m.oya, (g) => { m.kari = k; return osameru(g); }); mai.at(-2).fuda = J ? 'j' + m.i : 'k'; modoru(); },
    });
  }
  /** 呪文を選ぶ所。選ぶと1行にたたまれて、次に決める物が下に出る */
  function jumonEru(m, ima, erabu, kakinaoshi) {
    const d = ima && jumonOf(ima), hirogeru = () => { m.hiroge = true; kakinaoshi(); sec.querySelector('.gr-shibori')?.focus(); };
    if (ima && !m.hiroge) return make('div', 'gr-erandeiru', { data: { testid: 'genri-jumon-ima' } }, d ? jumonFuda(d, { onclick: hirogeru, tabIndex: -1 }) : make('span', '', { textContent: C.jumon(ima) }), botan('gr-hai', { textContent: '別の呪文にする', onclick: hirogeru, tabIndex: 0 }));
    const shibori = make('input', 'gr-uchi gr-shibori', { type: 'text', placeholder: '呪文の名前で絞り込む', autocomplete: 'off', value: m.sagasu ?? '', 'aria-label': '呪文の名前で絞り込む', data: { testid: 'genri-shibori' } }), hako = make('div', 'gr-jumons'), narabu = () => {
      const t = narasu(m.sagasu), l = mono().jumon.map((x) => ({ na: x.na, l: x.l.filter((d) => !t || [d.name, d.nameEn, d.school].some((s) => narasu(s).includes(t))) })).filter((x) => x.l.length), f = [];
      hako.replaceChildren(...(l.length ? l.flatMap((x) => [midashi(x.na), make('div', 'gr-masu', {}, ...x.l.map((d) => { const b = jumonFuda(d, { 'aria-pressed': String(d.id === ima), onclick: () => { m.hiroge = false; erabu(d.id); kakinaoshi(); fokasuNaka(); } }); f.push(b); return b; }))]) : [make('p', 'gr-kara', { textContent: t ? 'その名前の呪文はありません。' : 'このキャラシには呪文がありません。' })])); tabHitotsu(f);
    };
    shibori.addEventListener('input', () => { m.sagasu = shibori.value; narabu(); }); shibori.addEventListener('keydown', (e) => { if (e.isComposing) return; const b = hako.querySelector('.gr-jumon'); if (e.key === 'ArrowDown' && b) { e.preventDefault(); b.focus(); } if (e.key === 'Enter' && m.sagasu && b) { e.preventDefault(); e.stopPropagation(); b.click(); } }); narabu();
    return make('div', 'gr-jumonran', {}, shibori, yajirushi(hako, '.gr-jumon', { hidari: () => fokasuRetsu('genri-koumoku') }));
  }
  /** 名前を選ぶ所。kumi: [{ na, l: [名前か { id, na, setsumei }] }]、kaku: 並びに無い名前を書く欄の字 */
  function naEru(na, kumi, ima, erabu, kaku = '') {
    const f = [], shirusu = (id) => { for (const b of f) b.setAttribute('aria-pressed', String(b.dataset.v === (id ?? ''))); tabHitotsu(f); }, hako = make('div', '', {}, ...kumi.filter((x) => x.l.length).flatMap((x) => [x.na && midashi(x.na), make('div', 'gr-fudas', {}, ...x.l.map((n) => { const y = typeof n === 'string' ? { id: n, na: n } : n, b = botan('gr-fuda', { data: { v: y.id }, onclick: () => { shirusu(y.id); if (uchi) uchi.value = ''; erabu(y.id); } }, make('span', '', { textContent: y.na }), y.setsumei && make('small', '', { textContent: y.setsumei })); f.push(b); return b; }))].filter(Boolean)));
    const uchi = kaku ? make('input', 'gr-uchi', { type: 'text', maxLength: 40, autocomplete: 'off', value: f.some((b) => b.dataset.v === ima) ? '' : ima ?? '', placeholder: kaku, 'aria-label': kaku, data: { testid: 'genri-na' } }) : null, tsukau = () => { const t = uchi.value.replace(/[[\]《》]/g, '').trim(); shirusu(t); erabu(t); };
    uchi?.addEventListener('input', (e) => { if (!e.isComposing) tsukau(); }); uchi?.addEventListener('compositionend', tsukau); shirusu(ima); return make('div', 'gr-naeru', { 'aria-label': na, role: 'group' }, yajirushi(hako, '.gr-fuda', { hidari: () => fokasuRetsu('genri-koumoku') }), uchi);
  }
  /** 条件の中身 */
  function nakaJ(m, g, kawaru, kakinaoshi) {
    const j = m.kari, d = K.joukenOf(j.k), kaeru = (o) => { Object.assign(j, o); kawaru(); }, x = mono(), KURABE = d.id === 'round' ? { ge: '以降', le: 'まで', eq: 'ちょうど' } : { ge: '以上', le: '以下', eq: 'ちょうど' };
    const kazu = () => make('div', 'gr-kazudan', {}, kazuEru({ na: d.na, id: 'v', v: j.v, min: d.min, max: d.max, tani: d.id === 'round' ? 'ラウンド目' : d.tani, kizami: d.kata === 'wari' ? 5 : 1, kawaru: (v) => kaeru({ v }) }), d.h.length > 1 && hitotsuErabu('比べ方', ['le', 'ge', 'eq'].filter((h) => d.h.includes(h)).map((h) => ({ id: h, na: KURABE[h] })), j.h, (h) => kaeru({ h }), { yoko: true }));
    const dochira = () => d.h.length > 1 && hitotsuErabu('どちらの時か', d.h.map((h) => ({ id: h, na: d.bun(h, 1, j.n || '…', C) })), j.h, (h) => kaeru({ h }));
    if (/^(kazu|wari)$/.test(d.kata)) return [kazu()];
    if (d.kata === 'umu') return [dochira()];
    if (d.kata === 'erabi') return [hitotsuErabu(d.na, d.erabi, j.n, (n) => kaeru({ n }))];
    if (/^jumon/.test(d.kata)) return [jumonEru(m, j.n, (n) => { j.n = n; }, kakinaoshi), j.n && !m.hiroge && (d.kata === 'jumonkazu' ? kazu() : dochira())];
    if (d.kata === 'tsuki') { const k = kazuEru({ na: 'いくつ以上', id: 'v', v: j.v ?? d.v, min: d.min, max: d.max, tani: '以上', kawaru: (v) => kaeru({ v }) }), dasu = () => k.classList.toggle('is-kesu', j.h === 'nai'); dasu(); return [make('div', 'gr-kazudan', {}, hitotsuErabu('付いているか', [{ id: 'ge', na: '付いている' }, { id: 'nai', na: '付いていない' }], j.h, (h) => { kaeru({ h, v: j.v ?? d.v }); dasu(); }, { yoko: true }), k), naEru('状態', [{ na: '自分の呪文や装備で付く物', l: x.joutai }, { na: '敵からよく受ける物', l: x.yoku }], j.n, (n) => kaeru({ n }), 'ほかの状態の名前を書く')]; }
    if (d.kata === 'na') { const l = make('div'), kaku = (na) => l.replaceChildren(naEru('味方', [{ na: '', l: na }], j.n, (n) => kaeru({ n }), 'PCの名前を書く')); kaku([]); nafuda().then((na) => { if (l.isConnected && na.length && !l.contains(document.activeElement)) kaku(na); }).catch(() => { /* 名前を書く欄は残る */ }); return [hitotsuErabu('どちらの時か', [{ id: 'aru', na: 'この人の時' }, { id: 'nai', na: 'この人以外の時' }], j.h, (h) => kaeru({ h }), { yoko: true }), l]; }
    return [];
  }
  /** その呪文を向けられる相手。空なら、相手を選ぶ呪文ではない */
  function aiteOf(d, to) { const t = d?.target ?? ''; if (/^自身$|呪文|攻撃1つ/.test(t)) return []; const l = /敵対者/.test(t) || d?.targetSide === 'hostile' ? ['auto', 'foe'] : /自身(か|または)/.test(t) || d?.targetSide === 'ally' ? ['auto', 'me', 'ally'] : /味方/.test(t) ? ['auto', 'ally'] : to; return to.filter((x) => l.includes(x)); }
  /** だれに、どの敵に(どの味方に)。相手が敵だけか味方だけの時は、1つの並びにまとめる。場に置く物の時は、だれの近くに置くかと、何マス以内か */
  function aiteEru(s, to, g, kawaru) {
    const oku = okuDef(s), AITE = { auto: 'おまかせ', me: '自分', foe: '敵', ally: '味方' }, na = (t) => (t === 'foe' ? 'どの敵' : 'どの味方'), narabi = (t) => [...(sono(g, t) ? [{ id: '', na: `条件に当てはまる${AITE[t]}` }] : oku ? [{ id: '', na: `どの${AITE[t]}でも` }] : []), ...K.JUN[t]], jun = (v) => { if (v) s.jun = v; else delete s.jun; };
    if (to.length === 2 && to[0] === 'auto' && K.JUN[to[1]]) { const t = to[1]; return [make('div', 'gr-dan2', {}, midashi(na(t)), hitotsuErabu(na(t), [{ id: 'auto', na: AITE.auto }, ...narabi(t)], s.to === 'auto' ? 'auto' : s.jun, (v) => { s.to = v === 'auto' ? 'auto' : t; jun(v === 'auto' ? '' : v); kawaru(); }, { yoko: true }))]; }
    const shita = make('div', 'gr-dan2'), dore = () => shita.replaceChildren(...(K.JUN[s.to] ? [midashi(na(s.to)), hitotsuErabu(na(s.to), narabi(s.to), s.jun, (v) => { jun(v); kawaru(); }, { yoko: true })] : [])); dore();
    if (oku) {
      const [min, max] = okuHaba(oku), kazu = make('div', 'gr-dan2'), dasu = () => kazu.replaceChildren(...(s.to === 'auto' ? [] : [kazuEru({ na: '何マス以内', id: 'masu', v: s.masu ?? okuMade(oku), min, max, tani: 'マス以内', kawaru: (v) => { s.masu = v; kawaru(); } })])); dasu();
      return [make('div', 'gr-dan2', {}, midashi('どこに置くか'), hitotsuErabu('どこに置くか', K.koudouOf(s.k).to.map((id) => ({ id, na: id === 'auto' ? AITE.auto : AITE[id] + 'の近く' })), s.to, (v) => { s.to = v; delete s.jun; if (v === 'auto') delete s.masu; else s.masu = okuMade(oku); kawaru(); dasu(); dore(); }, { yoko: true }), kazu), shita];
    }
    return [to.length > 1 && make('div', 'gr-dan2', {}, midashi('だれに'), hitotsuErabu('だれに', to.map((id) => ({ id, na: AITE[id] })), s.to, (v) => { s.to = v; delete s.jun; kawaru(); dore(); }, { yoko: true })), shita];
  }
  /** 行動の中身 */
  function nakaK(m, g, kawaru, kakinaoshi) {
    const s = m.kari, d = K.koudouOf(s.k), x = mono(), out = [], erande = (n) => { if (n) s.n = n; else delete s.n; kawaru(); }, dan = (na, ...e) => make('div', 'gr-dan2', {}, midashi(na), ...e); let to = d.to ?? [];
    const soroeru = () => { if (d.to && !to.includes(s.to)) { s.to = to[0] ?? 'auto'; delete s.jun; } };
    if (d.n === 'jumon') {
      out.push(jumonEru(m, s.n, (n) => { s.n = n; delete s.x; delete s.chouka; delete s.masu; to = okuDef(s) ? d.to : aiteOf(jumonOf(n), d.to); soroeru(); if (okuDef(s) && s.to !== 'auto') s.masu = okuMade(okuDef(s)); }, kakinaoshi)); const j = jumonOf(s.n); if (!s.n || m.hiroge) return out; to = okuDef(s) ? d.to : aiteOf(j, d.to); if (to.length && !to.includes(s.to)) to = [...to, s.to]; out.push(aiteEru(s, to, g, kawaru));
      if (j?.xRange) { const k = make('div'), dasu = () => k.replaceChildren(...(typeof s.x === 'number' ? [kazuEru({ na: '払う数', id: 'x', v: s.x, min: j.xRange.min, max: j.xRange.max, tani: '', kawaru: (v) => { s.x = v; kawaru(); } })] : [])); dasu(); out.push(dan(j.extraCost?.hpExpr ? '払うHP' : '使う数', hitotsuErabu('払う数', [{ id: '', na: 'おまかせ' }, { id: 'max', na: 'できるだけ多く' }, { id: 'min', na: 'できるだけ少なく' }, { id: 'kazu', na: '数を決める' }], typeof s.x === 'number' ? 'kazu' : s.x, (v) => { if (v === 'kazu') s.x = j.xRange.max; else if (v) s.x = v; else delete s.x; kawaru(); dasu(); }, { yoko: true }), k)); }
      if (j?.overflowCost) out.push(dan('超過', hitotsuErabu('超過', [{ id: '', na: 'おまかせ' }, { id: 'true', na: '払う' }, { id: 'false', na: '払わない' }], String(s.chouka ?? ''), (v) => { if (v) s.chouka = v === 'true'; else delete s.chouka; kawaru(); }, { yoko: true })));
      return out;
    }
    if (d.n === 'shurui') { const dare = make('div', 'gr-dan2'), dasu = () => { to = d.to.filter((t) => t !== (/^(kougeki|jakutai)$/.test(s.n) ? 'me' : 'foe') && t !== (/^(kougeki|jakutai)$/.test(s.n) ? 'ally' : '')); soroeru(); kawaru(); dare.replaceChildren(...aiteEru(s, to, g, kawaru).filter(Boolean)); }; out.push(dan('呪文の種類', hitotsuErabu('呪文の種類', K.SHURUI, s.n, (n) => { s.n = n; dasu(); }, { yoko: true })), dare); dasu(); return out; }
    if (d.n === 'buki') out.push(naEru('武器', [{ na: '武器', l: [{ id: '', na: 'どれでも' }, ...x.buki.te] }, { na: '今のビルドで持っていない武器', l: x.buki.hoka }], s.n, erande));
    const dare = make('div', 'gr-naka-dan'), dareDasu = () => dare.replaceChildren(...aiteEru(s, to, g, kawaru).filter(Boolean)); // 能力を選び直すと、場に置く物かどうかが変わるので、作り直す
    if (d.n === 'nouryoku') { const l = (aru) => x.waza.filter((y) => y.aru === aru).map((y) => ({ id: y.n, na: C.nouryoku(y.n), setsumei: C.nouryoku(y.n) === `〈${y.n}〉` ? y.moto.join('、') : '' })); out.push(x.waza.length ? naEru('使う物', [{ na: '使える物', l: l(true) }, { na: '今のビルドでは使えない物', l: l(false) }], s.n, (n) => { delete s.masu; if (n) s.n = n; else delete s.n; if (okuDef(s) && s.to !== 'auto') s.masu = okuMade(okuDef(s)); kawaru(); dareDasu(); }) : make('p', 'gr-kara', { textContent: 'このキャラシには、使える技や道具がありません。' })); if (!x.waza.length) return out; }
    if (d.n === 'okimono') out.push(naEru('避ける物', [{ na: '', l: [{ id: '', na: '何でも' }, ...x.oki] }], s.n, erande, 'ほかの物の名前を書く'));
    if (d.n === 'waza') {
      const nani = make('div'), kata = !s.n ? '' : jumonOf(s.n) ? 'jumon' : 'buki'; m.waza ??= kata; const dasu = () => nani.replaceChildren(...[m.waza === 'buki' ? naEru('武器', [{ na: '', l: [...x.buki.te, ...x.buki.hoka] }], s.n, erande) : m.waza === 'jumon' ? jumonEru(m, s.n && jumonOf(s.n) ? s.n : '', (n) => { s.n = n; }, () => { dasu(); kawaru(); }) : null].filter(Boolean));
      out.push(dan('何が届く所か', hitotsuErabu('何が届く所か', [{ id: '', na: '一番良い攻撃' }, { id: 'buki', na: '武器' }, { id: 'jumon', na: '呪文' }], m.waza, (v) => { m.waza = v; m.hiroge = false; delete s.n; if (v === 'buki') s.n = x.buki.te[0]; kawaru(); dasu(); }, { yoko: true })), nani); dasu();
    }
    if (d.to) { dareDasu(); out.push(dare); }
    if (d.v) out.push(d.by ? dan('払うHPの合計', kazuEru({ na: d.na, id: 'v', v: s.v, ...d.v, kawaru: (v) => { s.v = v; kawaru(); } })) : kazuEru({ na: d.na, id: 'v', min: d.v.min, max: d.v.max, tani: d.v.tani, v: s.v, kawaru: (v) => { s.v = v; kawaru(); } }));
    if (d.by) out.push(dan('いつまでに', kazuEru({ na: 'いつまでに', id: 'by', min: d.by.min, max: d.by.max, tani: d.by.tani, v: s.by, kawaru: (by) => { s.by = by; kawaru(); } }))); return out;
  }

  // ---- 役職を選ぶ
  function yaku(m) {
    const L = [{ id: '', na: OMAKASE, kumi: OMAKASE, toki: '装備や呪文を見て、合う役職を自動で決める' }, ...YAKU], of = (id) => L.find((x) => x.id === id), ima = yakuIma()?.id ?? ''; m.id ??= ima; m.kumi ??= of(m.id).kumi;
    return san(mai.length > 1 ? RAN + 'に戻る' : 'キャラシに戻る', '役職', {
      kumi: [...new Set(L.map((x) => x.kumi))].map((id) => ({ id, na: id })), kumiIma: () => m.kumi, kouOf: (k) => L.filter((x) => x.kumi === k).map((x) => ({ id: x.id, na: x.na, setsumei: x.toki })), kouIma: () => m.id,
      kumiEra(k) { m.kumi = k; m.id = (of(ima).kumi === k ? of(ima) : L.find((x) => x.kumi === k)).id; }, kouEra(id) { m.id = id; },
      nakami() { const k = m.id && yakuKimari(S, m.id); return [make('h4', 'gr-yakuna', {}, of(m.id).na, m.id === ima && make('small', '', { textContent: '今の役職' })), make('p', '', { textContent: k?.wake || of(m.id).toki }), k && midashi('この役職の動き'), k && make('ul', 'gr-yomu', { role: 'list' }, ...k.genri.map((g) => make('li', '', {}, ...bun(g))))]; },
      kimeruNa: 'この役職にする', taran: () => '', kimeru() { kakikomu('役職', of(m.id).id && of(m.id).na); modoru(); },
    });
  }

  const GAMEN = { ichiran, kimari, hitotsu, erabu, yaku };
  junbi().then((s) => { S = s; tojita?.(null); egaku(); }).catch((e) => console.warn('[無人バトル] 行動原理を読めない', e));
  return {
    genri: () => hiraku({ kata: 'ichiran' }), yaku: () => hiraku({ kata: 'yaku' }), aiteiru: () => !!sec,
    /** 働いている動きの数。まだ読み終わっていなければ null */
    kazu() { if (!S) return null; const o = genri(); return [...o.l.filter((g) => g.on), ...kimariZenbu().filter((x) => !o.off.includes(x.g.id)).map((x) => x.g)].filter((g) => !hatarakanai(g)).length; },
    /** シートの中身が変わった時に呼ぶ */
    egaku() { if (sec && S && !kakichu && eta !== shirushi()) egaku(); },
  };
}
