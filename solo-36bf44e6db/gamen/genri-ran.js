// キャラシの編集画面の中で、「行動原理」と「役職」と「サブコンセプト」を決める画面。「NPCとして出す時」のカード(npc-ran.js)のボタンから開く。
// 編集画面の中身(目次と欄)を、その場で入れ替えて出す。上の「保存」「閉じる」は、アプリの物のまま使える。
//   一覧(ichiran)       働く決まりを、強い順に並べる。自分で足した動き → サブコンセプトの決まり → 呪文の決まり → 役職の決まり
//   1つの動き(hitotsu)  自分で足した動きを組む。いつ、何をする、どれくらい守る
//   決まりの中身(kimari) サブコンセプトと呪文と役職の決まりを読む。元にして書き換える
//   選ぶ(erabu)         左に組、真ん中に項目、右にその中身(数、名前、呪文)。役職を選ぶ画面(yaku)も同じ形
//   サブコンセプト(sabu) 左で軸(自傷軸、出血軸など)を入れて、右でその軸の核の呪文を決める。右には選んだ核だけを出し、押すとほかの候補が開く。軸の見立ては jiku-mitate.js が出す
// 条件の組(genri-kotoba.js の moshi と mata の1つずつ)は、画面の字では「場合」と呼ぶ
// 条件と行動の言葉、文、書く形は atama/genri-kotoba.js だけを見る。ここはシートの字を書き換えるだけで、しまうのはアプリの「保存」に任せる
import * as K from '../atama/genri-kotoba.js';
import { JOUTAI, JOUTAI_HOKA, nokoru } from '../atama/nokoru.js';
import { okuHaba, okuMade } from '../atama/oku.js';
import { YAKU, yakuOf, ichiOf } from '../atama/yaku.js';
import { JIKU_MADE, KAKU_MADE, jikuNa, kakuNa, kakuId, na as sabuNa, yomu as sabuYomu, kaku as sabuKaku, demoto } from '../atama/sabukon.js';
import { load, url, cls, obj, fn } from '../seki/mitsukeru.js';
import { GENRI_JI } from '../seki/usumeru.js';

export const make = (tag, cls = '', o = {}, ...ko) => { const e = document.createElement(tag); e.className = cls; for (const [k, v] of Object.entries(o)) if (k === 'data') Object.assign(e.dataset, v); else if (/^(aria-|role$|style$)/.test(k)) e.setAttribute(k, v); else e[k] = v; e.append(...ko.filter((x) => x !== null && x !== undefined && x !== false)); return e; };
export const fude = (na) => make('i', 'material-icons', { textContent: na, 'aria-hidden': 'true' });
const botan = (cls, o, ...ko) => make('button', cls, { type: 'button', ...o }, ...ko);
const RAN = '行動原理', SABU = 'サブコンセプト', OMAKASE = 'おまかせ', KOKORO = { 3: 'ほかの手より先にする', 2: 'もっと良い手が無ければ、する', 0: '条件がそろっている間は、しない' };
const NASHI = '今のビルドで使える軸がありません。', KIMENAI = '今は、軸を決めずに動きます。';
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

let mitateS = null;
/** 手持ちに合う軸の見立て。規則と軸の表が大きいので、ほかの物と別に読む。読めなければ null で、サブコンセプトが選べず、その決まりが並ばないだけ(次に編集画面を開いた時に、もう1度読む) */
const mitateNo = () => (mitateS ??= import('./jiku-mitate.js').then(async (m) => ({ ...m, mitate: await m.sonaeru({ load, cls, obj, fn }) })).catch((e) => { mitateS = null; console.warn('[無人バトル] サブコンセプトの見立てを用意できない', e); return null; }));

const tadasuL = (l) => (Array.isArray(l) ? l : []).map((g, i) => K.tadasu(g, i)).filter(Boolean);
/** その役職の決まり。まだ書かれていない役職は、一番近い役職(moto)の物を借りる */
function yakuKimari(S, id) { if (!K.jidou('yaku', id)) return null; const k = S.yaku[id] ?? S.yaku[YAKU.find((x) => x.id === id)?.moto]; return k ? { wake: String(k.wake ?? ''), genri: tadasuL(k.genri) } : null; }

// ---------------------------------------------------------------- その人の持ち物。名前から選べるように、呪文・武器・技・状態を並べる
const kakko = (t) => [...String(t ?? '').matchAll(/\[([^[\]\n]{1,20}?)(?:[(（]X[)）])?\]/g)].map((m) => m[1]);
const hitotsuzutsu = (l) => [...new Set(l)];
/** 技能の判定に失敗した時だけ付く物を外した定義。戦いの中では起きないので、残す物の並びに出さない */
const shippaiNuki = (d) => (d.rules?.standing?.some?.((x) => x?.onSkillFail) ? { ...d, rules: { ...d.rules, standing: d.rules.standing.map((x) => ({ ...x, onSkillFail: undefined })) } } : d);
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
  const kaita = [...tsukau, ...ima, ...koku, ...zenbu, ...motsu].flatMap((d) => kakko(bun(d))).filter((n) => !oku.has(n)), minna = [...Object.values(sp).filter((d) => D.dataLibrary.isPublicSpell?.(d.id) ?? true), ...Object.values(it).filter((d) => D.dataLibrary.isPublicItem?.(d.id) ?? true)];
  // 使った後に何かを残す物(nokoru.js)。2つ残す物も1行にまとめる。出すビルドの物が先
  const nokosu = [], ireru = (l, aru, shu) => { for (const d of l) { const id = `${shu}:${d.id ?? d.name}`, n = nokoru(shippaiNuki(d)); if (n.length && !nokosu.some((x) => x.id === id)) nokosu.push({ id, na: d.name, jumon: shu === 'ju' ? d.id : '', aru, l: n }); } };
  ireru(tsukau, true, 'ju'); ireru(ima, true, 'so'); ireru([...waza.values()].filter((x) => x.aru && !x.moto.length && x.def).map((x) => ({ ...x.def, name: x.n })), true, 'wa'); ireru(zenbu, false, 'ju'); ireru(motsu, false, 'so');
  /** 人に付く物の名前。標準の状態異常は、別に並べるので入れない。置く物は、本人に付いている効果としても見える物(水源など)だけ。残す相手が分かる物は、dare に付く物だけ。説明の文にだけ出てくる名前は、だれに付くか分からないので、いつも並べる */
  const nokori = nokosu.flatMap((x) => x.l), hyoujun = new Set(JOUTAI.map((x) => x.na)), tsukuNa = (dare) => hitotsuzutsu([...nokori.filter((x) => (x.kata === 'oki' ? dare === 'me' && K.JIBUN_NO.get(x.na)?.tsuku : !x.dare.length || x.dare.includes(dare))).map((x) => x.na), ...kaita.filter((n) => !nokori.some((x) => x.na === n))]).filter((n) => !hyoujun.has(n));
  // だれかが場に置く物の名前と、効く広さ。置いた本人だけが得をする物は、ほかの人の分を見ても意味が無いので入れない。人に付く物の名前は、手で書く欄の候補に使う
  const dareka = [...minna, ...motsu].flatMap(nokoru), ba = new Map(), koho = hitotsuzutsu([...JOUTAI_HOKA, ...[...nokori, ...dareka].filter((x) => x.kata === 'tsuki')].map((x) => x.na)).filter((n) => !hyoujun.has(n)); for (const x of dareka) if (x.kata === 'oki' && !x.jibun) ba.set(x.na, Math.max(ba.get(x.na) ?? 0, x.haba));
  // okeru: 出すビルドで置ける物。kasanari: 名前 → 数が重なるか。kieru: 敵が入ると消える場(待宵)。敵がその上に居る事は無い
  const okeru = new Set(nokosu.filter((x) => x.aru).flatMap((x) => x.l).filter((y) => y.kata === 'oki').map((y) => y.na)), kasanari = new Map(); for (const y of nokori) kasanari.set(y.na, !!(kasanari.get(y.na) || y.kasane));
  const kieru = new Set([...minna, ...zenbu].flatMap((d) => (Array.isArray(d.effect) ? d.effect : [])).filter((e) => e?.triggers?.some?.((q) => q.on === 'field-entered' && q.who === 'hostile' && q.effect?.some?.((w) => w.type === 'removeField'))).map((e) => e.name));
  return { jumon, tsukau: new Set(tsukau.map((d) => d.id)), buki: { te, hoka }, waza: [...waza.values()].sort((a, b) => b.aru - a.aru), nokosu, tsukuNa: { me: tsukuNa('me'), foe: tsukuNa('foe'), ally: tsukuNa('ally') }, koho, ba, okeru, kasanari, kieru, oki: hitotsuzutsu(okimono(Object.values(sp).filter((d) => D.dataLibrary.isPublicSpell?.(d.id) ?? true))), defs: tsukau, sp, zenJumon: Object.values(sp).filter((d) => tsukau.includes(d) || jumon.some((x) => x.l.includes(d)) || (D.dataLibrary.isPublicSpell?.(d.id) ?? true)).map((d) => d.name) };
}

// ---------------------------------------------------------------- 条件どうしの食い違い
const HYOUJUN = new Set([...JOUTAI, ...JOUTAI_HOKA].filter((x) => x.warui).map((x) => x.na));
const KURABE_E = { ge: (a, b) => a >= b, le: (a, b) => a <= b, eq: (a, b) => a === b };
/** 1つの組の中に、一緒には起きない条件があれば、その2つの番号。無ければ null */
export function kuichigai(l) {
  const kazu = (j) => typeof j.v === 'number' && /^(kazu|wari|jumonkazu)$/.test(K.joukenOf(j.k)?.kata);
  for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) {
    const a = l[i], b = l[k], onaji = a.k === b.k && (a.n ?? '') === (b.n ?? ''), futatsu = (f) => f(a, b) || f(b, a);
    if (onaji && kazu(a) && a.k !== 'roundgoto') { const e = [a, b].find((x) => x.h === 'eq'), h = e === a ? b : a; if (e ? !KURABE_E[h.h](e.v, h.v) : a.h !== b.h && (a.h === 'ge' ? a.v > b.v : b.v > a.v)) return [i, k]; }
    else if (onaji && a.h !== b.h && (a.h === 'nai' || b.h === 'nai')) { const [n, y] = a.h === 'nai' ? [a, b] : [b, a]; if (K.joukenOf(a.k)?.kata !== 'oki' || n.v >= y.v) return [i, k]; }   // 「2マス以内にいる」と「上にいない」は、一緒に起きる
    if (futatsu((x, y) => x.k === y.k && x.n === K.IJOU && x.h === 'nai' && y.h === 'ge' && HYOUJUN.has(y.n))) return [i, k];                                  // 「状態異常が付いていない」と「[出血]が付いている」
    if (futatsu((x, y) => x.k === 'oki.aru' && x.h === 'nai' && /^oki\.(me|teki|mi)$/.test(y.k) && y.h === 'aru' && x.n === y.n)) return [i, k];                    // 場に無い物の近くには居られない
    if (a.k === b.k && a.n !== b.n && (K.joukenOf(a.k)?.kata === 'erabi' ? ![a.n, b.n].includes('dareka') : a.k === 'mi.na' && a.h === 'aru' && b.h === 'aru')) return [i, k];
    if (futatsu((x, y) => x.k === 'kaisen' && (/^wa\./.test(y.k) || y.k === 'roundgoto' || y.k === 'round' && y.h !== 'le'))) return [i, k];                          // 開戦前は、まだラウンドが始まっていない
    if (futatsu((x, y) => x.k === 'mi.taore' && /^mi\.hpr?$/.test(y.k) && y.h === 'ge' && y.v > 0)) return [i, k];
    if (futatsu((x, y) => x.v === 0 && x.h !== 'ge' && { 'teki.nin': /^teki\.(?!nin|ato)|^oki\.teki/, 'mikata.nin': /^mi\.(?!taore)|^oki\.mi/, 'mikata.taore': /^mi\.taore/ }[x.k]?.test(y.k))) return [i, k];   // 1人も居ない
  }
  return null;
}
/** 組 q に割り込みの条件(攻撃された時など)が付いているのに、割り込む時には出来ない事か */
const warikomenai = (g, q) => !!g.suru && q.some((j) => /^wa\./.test(j.k)) && (/^(ichi|nerai|nokosu)$/.test(K.koudouOf(g.suru.k)?.kumi) || /^(gen|surinuke)$/.test(g.suru.k));
const onajiJ = (a, b) => ['k', 'h', 'v', 'n'].every((x) => (a[x] ?? '') === (b[x] ?? ''));
/** 条件の組の並びを、原理に入れ直す。空になった組は消える。組が1つも無ければ「いつも」 */
function kumiIreru(g, l) { const q = l.filter((x) => x.length); g.moshi = q[0] ?? []; if (q.length > 1) g.mata = q.slice(1); else delete g.mata; return g; }

// ---------------------------------------------------------------- 「効果と場」で選べる条件。中身は、付いている効果(me・teki・mi.tsuki)と、場に在る物(oki.*)と、唱えた効果が残っているか(ju.nokoru)
const TSUKI = { me: 'me.tsuki', foe: 'teki.tsuki', ally: 'mi.tsuki' }, tsukiJ = (n, dare) => Object.keys(TSUKI).filter((x) => !dare?.length || dare.includes(x)).map((x) => ({ k: TSUKI[x], h: 'ge', v: 1, n }));
/** 場に在る物。haba: 効く広さ。置いた本人だけが使う物(K.JIBUN_NO)では、敵と味方がどこに居るかを聞かない。kieru: 敵が入ると消える物では、敵が1マス以内に居るかから聞く */
const okiJ = (n, haba, kieru = false) => { const b = K.JIBUN_NO.get(n); return [{ k: 'oki.aru', h: 'aru', n }, ...(!b ? ['oki.me', 'oki.teki', 'oki.mi'] : b.soba ? ['oki.me'] : []).map((k) => ({ k, h: 'aru', v: Math.max(haba ?? 0, kieru && k === 'oki.teki' ? 1 : 0), n }))]; };
/** 持ち物1つから選べる条件。自分だけに残る物は「付いている」「場にある」と同じ事なので、唱えた効果が残っているかは聞かない */
const nokosuJ = (x, kieru) => [...x.l.flatMap((y) => (y.kata === 'oki' ? okiJ(y.na, y.haba, kieru.has(y.na)) : tsukiJ(y.na, y.dare))), ...(x.jumon && x.l.some((y) => (y.kata === 'oki' ? !y.jibun : y.dare.some((d) => d !== 'me'))) ? [{ k: 'ju.nokoru', h: 'aru', n: x.jumon }] : [])];
/** 触れた時に出す説明。「敵に[緋鎖]が付いている」と「《結縛》の効果が残っている」の、どちらも選べる時に出す */
const CHIGAI = { 'me.tsuki': 'だれが付けた物でも当てはまります', 'teki.tsuki': 'だれが付けた物でも当てはまります。その敵を、相手に選べます', 'mi.tsuki': 'だれが付けた物でも当てはまります。その味方を、相手に選べます', 'ju.nokoru': '自分が唱えた分だけを見ます。だれに残っているかは問いません' };
/** 真ん中の列に出す、残す物の名前。持ち物と同じ名前なら出さず、頭が同じなら後ろだけを出す(フロッタージュ → 物理装甲-1、粗悪な取引 → 装甲)。4つ以上の時は、初めの2つと数だけにする。zen: みな並べる */
const nokoriNa = (x, zen = false) => { const l = x.l.map((y) => (y.na === x.na ? '' : y.na.startsWith(x.na) ? y.na.slice(x.na.length).normalize('NFKC').replace(/^[(:・\s]+|\)$/g, '') : y.na)).filter(Boolean); return !zen && l.length > 3 ? `${l.slice(0, 2).join('、')}など${l.length}つ` : l.join('、'); };
const IJOU = [{ id: K.IJOU, na: 'どれか1つでも', title: '状態異常が、1つでも付いている時' }, ...JOUTAI.filter((x) => x.warui).map((x) => ({ id: x.na, na: x.na, title: x.setsumei }))];
const DOCHIRA = { tsuki: [['ge', '付いている'], ['nai', '付いていない']], okiaru: [['aru', 'ある'], ['nai', 'ない']], oki: [['aru', 'いる'], ['nai', 'いない']], jumon: [['aru', '残っている'], ['nai', '残っていない']] };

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
  const b = l.map((x) => botan('gr-eru', { role: 'radio', data: { v: String(x.id ?? '') }, title: x.title ?? '', onclick: () => { shirusu(x.id); erabu(x.id); } }, make('span', '', { textContent: x.na }), x.setsumei && make('small', '', { textContent: x.setsumei }))), shirusu = (id) => { l.forEach((x, i) => b[i].setAttribute('aria-checked', String((x.id ?? '') === (id ?? '')))); tabHitotsu(b); };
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
  let S = null, sec = null, naka = null, owari = null, ue = 0, mai = [], shirase = null, eta = '', hikae = { kagi: null, m: null }; const michi = new Map();   // S: 読み込んだ物、mai: 開いている画面の重なり(一番後ろが今出ている物)、michi: 条件 → それを選んだ時の、左と真ん中の列。直しに戻った時に、同じ所を開く
  let kakichu = false; const genri = () => K.yomu(yomu(RAN)), kakikomu = (na, v) => { kakichu = true; try { kaku(na, v); } finally { kakichu = false; } }, shimau = (o) => kakikomu(RAN, K.kaku(o));   // kakichu: 自分で書いている間は、変わった知らせで描き直さない
  const buildOf = (c) => { const id = yomu('出すビルド'); return id ? preset(c).find((x) => x.id === id) ?? null : null; };
  /** 持ち物。シートの、もとになる欄が変わった時だけ作り直す */
  function mono() {
    const c = chara(), d = c?.detailDataElement, kagi = JSON.stringify([yomu('出すビルド'), ...['呪文', '定着呪文', '編成プリセット', '装備名', '所持数', '個人倉庫', '手持ち', '装着', '装備中', '刻印'].map((n) => String(d?.getFirstElementByName(n)?.value ?? '')), d?.children.find((x) => x.name === '武器')?.children.map((x) => x.children.map((y) => y.value))]);
    if (hikae.kagi !== kagi) hikae = { kagi, m: temoto(c, buildOf(c), preset(c), S) }; return hikae.m;
  }
  const yakuIma = () => yakuOf(yomu('役職')), sabuIma = () => sabuYomu(yomu(SABU));
  let M = K.jidou('kaku') ? undefined : null, mi = { kagi: null, v: null, k: new Map() }, matsu = 0;   // M: 見立ての働き(undefined は読んでいる間)、mi: 今のキャラシの見立てと、選んだ並びごとの決まりの控え
  /** 見立てを、今のキャラシに合わせる。装備や呪文、出すビルド、役職が前と同じなら何もしない。答え: 変わったか */
  function mitateru() {
    const c = M && chara(); if (!c) return false; const setsu = c.detailDataElement?.children.find((x) => x.name === 'NPC設定')?.toXml?.() ?? '', zen = c.toXml(), xml = setsu ? zen.replace(setsu, () => '') : zen, b = buildOf(c)?.id ?? '', y = yakuIma()?.id ?? null, kagi = JSON.stringify([b, y]) + xml;
    if (mi.kagi === kagi) return false; mi = { kagi, v: null, k: new Map() }; try { mi.v = M.mitate(xml, b, y); } catch (e) { console.warn('[無人バトル] サブコンセプトを見立てられない', e); } return true;
  }
  /** サブコンセプトの決まり。j: 選んだ並び(渡さなければ今の物、空ならおまかせ)。{ l: 決まり, off: 重なるので外れる、呪文の決まりの id } */
  function kakuKimari(j = sabuIma()) { if (!mi.v) return { l: [], off: [] }; const k = JSON.stringify(j); let r = mi.k.get(k); if (!r) { try { const x = mi.v.kimari(j); r = { l: tadasuL(x.l), off: x.off, ids: new Set(x.l.map((g) => g.id)) }; } catch (e) { console.warn('[無人バトル] サブコンセプトの決まりを読めない', e); r = { l: [], off: [] }; } mi.k.set(k, r); } return r; }
  /** おまかせの時に使う軸。見立てが在っても、頭脳がおまかせの人に決まりを足さない時は、空 */
  const jidouIma = () => (kakuKimari([]).l.length ? mi.v.jidou : []);
  /** 決まりを、出どころごとに分ける。[{ kagi, na, l: [決まり…] }] */
  function kakuKumi() { const m = new Map(); for (const g of kakuKimari().l) { const e = demoto(g.id), d = e ? { kagi: e.kagi, na: e.na || `《${jumonOf(e.jumon)?.name ?? ''}》` } : { kagi: '', na: SABU }; if (!m.has(d.kagi)) m.set(d.kagi, { ...d, l: [] }); m.get(d.kagi).l.push(g); } return [...m.values()]; }
  /** 選んだ軸と核のうち、出すビルドに合わない物を知らせる文。無ければ空。合う物が足りない軸でも、核に入れた呪文を持っていれば知らせない */
  function sabuNai(l = sabuIma()) {
    if (!mi.v) return ''; const of = (q) => mi.v.l.find((y) => y.id === q.id), tarinai = (q) => !of(q) && !q.kaku.some(mi.v.motsu), jiku = l.filter(tarinai).map((q) => jikuNa(q.id)), kaku = [...new Set(l.filter((q) => !tarinai(q)).flatMap((q) => q.kaku.filter((k) => !mi.v.motsu(k))))].map((k) => `《${kakuNa(k)}》`);
    return [kaku.length && `今のビルドに、${kaku.join('と')}がありません`, jiku.length && `今のビルドでは、${jiku.join('と')}に合う呪文や装備が足りません`].filter(Boolean).join('。');
  }
  /** 呪文の決まり。出すビルドの呪文から決まる。サブコンセプトの決まりと重なる物は、頭脳と同じに外す */
  function jiku() { if (!K.jidou('jiku')) return []; const kasanaru = new Set(kakuKimari().off); try { return (S.jiku?.(mono().defs) ?? []).filter((x) => K.jidou('jiku', x.jiku)).map((x) => ({ ...x, genri: tadasuL(x.genri).filter((g) => !kasanaru.has(g.id)) })).filter((x) => x.genri.length); } catch (e) { console.warn('[無人バトル] 呪文の決まりを読めない', e); return []; } }
  const kimariZenbu = () => [...kakuKumi().flatMap((x) => x.l.map((g) => ({ g, na: `${x.na}の決まり`, wake: '', naze: '' }))), ...jiku().flatMap((x) => x.genri.map((g) => ({ g, na: `《${x.na}》の決まり`, wake: x.wake, naze: '理由' }))), ...((y) => (y ? (yakuKimari(S, y.id)?.genri ?? []).map((g) => ({ g, na: `${y.na}の決まり`, wake: yakuKimari(S, y.id).wake, naze: '戦い方' })) : []))(yakuIma())];

  // ---- 名前と文
  /** 「その敵」「その味方」と言える条件があるか。割り込みの条件は、攻撃した敵と狙われた味方を指す */
  const { sono } = K;
  const jumonOf = (n) => { const m = mono(); return m.sp[n] ?? Object.values(m.sp).find((d) => d.name === n) ?? null; }, wazaNa = (n) => { const x = mono().waza.find((y) => y.n === n); return x?.moto.length && /^(使用|使う|食べる|飲む|投げつける)$/.test(n) ? x.moto.join('か') : `〈${n}〉`; };
  /** 場に置く物を選んでいれば、その定義。置く物でなければ null */
  const okuDef = (s) => { const d = s?.k === 'ju' ? jumonOf(s.n) : s?.k === 'no' ? mono().waza.find((y) => y.n === s.n)?.def : null; return okuHaba(d) ? d : null; };
  const C = { oku: (s) => okuMade(okuDef(s)), hp: (n) => !!jumonOf(n)?.extraCost?.hpExpr, jumon: (n) => `《${n ? jumonOf(n)?.name ?? n : '…'}》`, buki: (n) => n, nouryoku: (n) => (n ? wazaNa(n) : '…'), waza: (n) => (jumonOf(n) ? `《${jumonOf(n).name}》` : n) };
  const bunJ = (j) => (j ? K.bunJouken(/^(tsuki|na)$/.test(K.joukenOf(j.k)?.kata) && !j.n ? { ...j, n: '…' } : j, C) : '…'), bunK = (g) => {
    if (!g.suru) return '…'; const s = K.bunKoudou(g.suru.k === 'noru' && !g.suru.n ? { ...g, suru: { ...g.suru, n: '…' } } : g, C), { to, jun } = g.suru;
    return K.JUN[to] && !jun && !sono(g, to) ? s.replace(/その(敵|味方)/, '$1') : s;   // 相手を選ぶ条件が無いのに「その敵」とは言わない
  };
  const shirushiJ = (t, on = true) => (on ? make('mark', 'gr-ima', { textContent: t }) : t), sabuBun = (g) => (kakuKimari().ids?.has(g.id) ? mi.v.bun : (t) => t), bunE = (g, moshi, k = false, f = (t) => t) => [make('span', 'gr-moshi', {}, ...moshi), make('span', 'gr-suru', {}, shirushiJ(f(bunK(g)), k))];
  /** 1行の文を、条件とする事に分ける。言い回しは K.bun と同じで、「または」の前で行を変える。k: する事を決めている時は、そこに印を付ける。サブコンセプトの決まりは、ほかの人の呪文の名も書いてある事があるので、持っていない名を落とす(sabuBun) */
  function bun(g, k = false) {
    const l = K.kumiNo(g), katsu = l.length > 1 ? '、かつ' : '、', f = sabuBun(g), moshi = l.flatMap((q, a) => [...(a ? ['、', make('br'), 'または'] : []), f(q.map(bunJ).join(katsu))]);
    return bunE(g, g.moshi.length ? ['もし', ...moshi, 'なら、'] : ['いつも、'], k, f);
  }
  /** 画面の上に大きく出す文。条件が長い時は、数だけを言う(中身は、1つの動きの画面では、すぐ下に並んでいる) */
  function bunUe(g, k = false) {
    const l = K.kumiNo(g), e = l.length > 2 ? [`もし、${l.length}つの場合のどれかに当てはまるなら、`] : K.bunMoshi(g, C).length > 110 ? [l.length > 1 ? 'もし、2つの場合のどちらかに当てはまるなら、' : `もし、${g.moshi.length}つの条件がみなそろったら、`] : null;
    return e ? bunE(g, e, k) : bun(g, k);
  }
  /** 条件を決めている間の文。組 q の i 番目に印を付ける。その組がそろうだけで動くので、ほかの組は出さない。同じ組のほかの条件が長い時は、数だけを言う */
  function bunKumi(g, q, i) {
    const l = K.kumiNo(g), x = l[q], ima = shirushiJ(bunJ(x[i])), hoka = x.filter((_, k) => k !== i).map(bunJ), katsu = l.length > 1 ? '、かつ' : '、', moshi = hoka.join('').length > 80 ? [`もし、ほかの${hoka.length}つの条件と、`, ima, 'がそろったら、'] : ['もし', ...x.flatMap((j, k) => [...(k ? [katsu] : []), k === i ? ima : bunJ(j)]), 'なら、'];
    return bunE(g, [...(q ? ['または、'] : []), ...moshi]);
  }
  /** 置いた本人だけが使う物(水源、影武者、窓)で、今のビルドでは置けない物か。ほかの人が置いた分は、頭脳が見ない */
  const okenai = (n) => K.JIBUN_NO.has(n) && !mono().okeru.has(n), jibunMiru = (j) => /^(oki\.|me\.tsuki$)/.test(j.k) && okenai(j.n), oku1 = (n) => `[${n}]を置く物`;
  /** 条件を決めている所に出す知らせ。今のビルドで置けない物を見る条件は、「ある」なら当てはまらず、「ない」ならいつも当てはまる */
  const okenaiT = (j) => (j && jibunMiru(j) ? `今のビルドに${oku1(j.n)}が無いので、${j.h === 'nai' ? 'いつも当てはまります' : '当てはまりません'}。` : '');
  /** 数が重なる物か。重ならない物と、「状態異常が付いている」には、いくつ以上かを聞かない */
  const kasanaru = (j) => j.n !== K.IJOU && (j.v > 1 || (mono().kasanari.get(j.n) ?? true));
  /** 出すビルドに無い物の名前。naiJ: 条件の組 q が使う呪文と、置く物、naiK: する事が使う物。1つでもあれば、そこは働かない */
  const naiJ = (q) => hitotsuzutsu([...q.filter((j) => /^jumon/.test(K.joukenOf(j.k)?.kata) && j.n && !mono().tsukau.has(jumonOf(j.n)?.id)).map((j) => C.jumon(j.n)), ...q.filter((j) => j.h !== 'nai' && jibunMiru(j)).map((j) => oku1(j.n))]);
  function naiK({ suru: s }) {
    const m = mono(), ju = (n) => (n && !m.tsukau.has(jumonOf(n)?.id) ? C.jumon(n) : ''), bu = (n) => (n && !m.buki.te.includes(n) ? n : ''), k = K.koudouOf(s?.k)?.n;
    return k === 'jumon' ? ju(s.n) : k === 'buki' ? bu(s.n) : k === 'waza' && s.n ? (jumonOf(s.n) ? ju : bu)(s.n) : k === 'nouryoku' && !m.waza.find((x) => x.n === s.n)?.aru ? C.nouryoku(s.n) : k === 'nokorimono' && okenai(s.n) ? oku1(s.n) : '';
  }
  /** 組 q が、いつまでもそろわない理由。そろう事があるなら空 */
  const sorowanai = (g, q) => { const n = naiJ(q); return n.length ? `今のビルドに${n.join('と')}が無い` : kuichigai(q) ? '条件が一緒には起きない' : warikomenai(g, q) ? '割り込む時には出来ない' : ''; };
  /** その動きが、いつまでも働かない理由。組が1つでもそろうなら、働くので空 */
  function hatarakanai(g) { const n = naiK(g), l = K.kumiNo(g).map((q) => sorowanai(g, q)), w = hitotsuzutsu(l); return n ? `今のビルドに${n}が無いので、働きません` : l.every(Boolean) ? `${w.length > 1 ? 'どの場合の条件もそろわない' : w[0]}ので、働きません` : yuzuru(g); }
  /** 対戦に渡るのは、上から GENRI_JI 字まで(usumeru.js)。そこに入りきらない動きの id */
  function hamidasu(l) { let n = 1; const i = l.findIndex((g) => (n += JSON.stringify(g).length + 1) > GENRI_JI); return new Set(i < 0 ? [] : l.slice(i).map((g) => g.id)); }
  /** 動きは働くが、働かない組が混ざっている時の知らせ */
  function hatarakanaiKumi(g) { const l = K.kumiNo(g), n = l.map((q, a) => (sorowanai(g, q) ? a + 1 : 0)).filter(Boolean); return l.length > 1 && n.length ? `${n.join('つ目と')}つ目の場合は、${n.length > 1 ? '条件がそろわない' : sorowanai(g, l[n[0] - 1])}ので、働きません` : ''; }
  /** サブコンセプトの決まりが、本人の決めた事に譲って働かない理由。分け方は頭脳(atama/genri.js の kiruNo と kaita)と同じ */
  function yuzuru(g) {
    if (!kakuKimari().ids?.has(g.id)) return ''; const { k, n } = g.suru, onaji = (h) => h.on && h.suru.k === k && h.suru.n === n, na = { jumon: C.jumon, nouryoku: C.nouryoku, waza: C.waza, shurui: (n) => K.SHURUI.find((x) => x.id === n)?.na, okimono: (n) => `[${n}]` }[K.koudouOf(k)?.n] ?? C.buki;
    return ichiOf(yomu('立ち位置')) && /^(hanareru|yoru|todoku|ushiro|aida|soba)$/.test(k) ? '立ち位置を決めてあるので、働きません' : yomu('守る相手').trim() && /^(aida|soba)$/.test(k) ? '守る相手を決めてあるので、働きません' : n && genri().l.some(onaji) ? `${na(n)}の動きを自分で足してあるので、働きません` : '';
  }

  // ---- 直す
  const atarashiiId = (o) => { let id = 'g-' + Date.now().toString(36); while (o.l.some((x) => x.id === id)) id += 'x'; return id; };
  /** 敵にも味方にも向けられる呪文と能力か。「どの敵でも」「どの味方でも」を選べる。片方にしか向けられない物は、「おまかせ」が同じ意味になる */
  const dorede = (s) => { const d = K.koudouOf(s.k), to = d?.to ?? []; return d?.kumi === 'waza' && (d.n === 'jumon' && jumonOf(s.n) ? aiteOf(jumonOf(s.n), to) : to).length > 2; };
  const totonoeru = (g) => { const s = g.suru; if (s && K.JUN[s.to] && !s.jun && !sono(g, s.to) && !okuDef(s) && !dorede(s)) s.jun = s.to === 'foe' ? 'toru' : 'abunai'; return g; };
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
    if (sec) return; ue = waku.scrollTop; naka = make('div', 'gr-naka'); sec = make('section', 'gr', { 'aria-label': { yaku: '役職', sabu: SABU }[m.kata] ?? RAN, tabIndex: -1, data: { testid: 'genri' } }, naka); shirase = null; mai = [m]; waku.style.display = 'none'; waku.after(sec);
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
  /** 選ぶ画面の列で、選んである項目が下に隠れていたら、見える所まで流す */
  const miseru = (e) => { for (const x of e.querySelectorAll('.gr-kou[aria-selected="true"]')) x.scrollIntoView({ block: 'nearest' }); };
  /** 今の画面を描き直す。スクロールとフォーカスは、できるだけ元の所に置く */
  function egaku() {
    if (!sec) return; if (!S) { naka.replaceChildren(atama('キャラシに戻る', RAN)); return; }
    mitateru(); let m = koko(); while (mai.length > 1 && (m.kata === 'hitotsu' && !imaG(m) || m.kata === 'erabu' && !imaG(m.oya) || m.kata === 'kimari' && !kimariZenbu().some((x) => x.g.id === m.id))) { mai.pop(); m = koko(); }   // 別の窓の変更と合わさって、開いていた物が無くなった時
    eta = shirushi(); const e = document.activeElement, f = m.fuda ?? (iru() ? e.dataset?.f : null), y = m.ue ?? (naka.dataset.kata === m.kata ? sec.scrollTop : 0); m.fuda = m.ue = null; naka.dataset.kata = m.kata; naka.replaceChildren(...GAMEN[m.kata](m).filter(Boolean)); miseru(naka); sec.scrollTop = y;
    const saki = (f && [...sec.querySelectorAll('[data-f]')].find((x) => x.dataset.f === f)) || (iru() ? null : sec.querySelector('[data-hajime]') ?? sec.querySelector('.gr-modoru')); saki?.focus({ preventScroll: !f });
  }
  /** シートの、この画面に出る所。同じなら描き直さない */
  const shirushi = () => JSON.stringify([yomu(RAN), yomu('役職'), yomu(SABU), yomu('立ち位置'), yomu('守る相手'), S && mono() && hikae.kagi, kinshi()]) + mi.kagi;
  function atama(modoruNa, na, ...migi) { return make('header', 'gr-atama', {}, botan('gr-modoru', { onclick: modoru, data: { testid: 'genri-modoru', f: 'modoru' } }, fude('arrow_back'), modoruNa), na && make('h3', '', { textContent: na }), make('span', 'gr-aida'), ...migi); }
  const shiraseE = () => make('div', 'gr-shirase', { role: 'status' }, ...(shirase ? [shirase.t, shirase.b && botan('gr-moji', { textContent: shirase.b, onclick: shirase.f, data: { testid: 'genri-shirase', f: 'shirase' } })] : []));

  // ---- 一覧
  function kirikae(on, f, kawaru) { const b = botan('gr-kirikae', { role: 'switch', 'aria-checked': String(on), 'aria-label': 'この動きを使う', title: on ? '使っています。押すと切ります' : '切ってあります。押すと使います', data: { f }, onclick: () => { kawaru(!on); egaku(); } }, make('span')); b.disabled = kinshi(); return b; }
  function gyou(g, on, kesuE, hirakuE, tsukami = null, hami = false) {
    const n = on && (hami ? '全体が長すぎるので、働きません' : hatarakanai(g) || hatarakanaiKumi(g)), naka = botan('gr-gyou-naka', { onclick: hirakuE, data: { f: 'gyou-' + g.id, testid: 'genri-gyou' } }, ...bun(g), fude('chevron_right'), n && make('span', 'gr-nai', { textContent: n }));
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
  const kado = (id, na, migi, ...ko) => make('section', 'gr-kado', { data: { testid: 'genri-kado-' + id } }, make('header', '', {}, make('h4', '', {}, ...[na].flat()), ...migi), ...ko), narabiE = (l) => make('ul', '', { role: 'list' }, ...l);
  function ichiran(m) {
    const o = genri(), dame = kinshi(), j = jiku(), y = yakuIma(), k = y && yakuKimari(S, y.id), kiri = (id) => (on) => { const o = genri(); o.off = on ? o.off.filter((x) => x !== id) : [...o.off, id]; shimau(o); }, gyouK = (g) => gyou(g, !o.off.includes(g.id), kiri(g.id), () => susumu({ kata: 'kimari', id: g.id })), ippai = o.l.length >= K.GENRI_MADE, hami = hamidasu(o.l);
    const tasu = !dame && botan('gr-ao', { title: ippai ? `足せるのは${K.GENRI_MADE}個までです` : '', disabled: ippai, data: { testid: 'genri-tasu', f: 'tasu', hajime: '' }, onclick: () => susumu({ kata: 'hitotsu', id: null, shita: { id: '', on: true, moshi: [], suru: null, tsuyo: 2 } }) }, fude('add'), '動きを足す');
    // サブコンセプトの決まりは数が多いので、出どころごとにたたんでおく
    m.aita ??= new Set(); const kumiE = (x) => { const on = m.aita.has(x.kagi), n = x.l.filter((g) => !o.off.includes(g.id) && !hatarakanai(g)).length; return make('div', 'gr-tatami', {}, botan('gr-tatami-atama', { 'aria-expanded': String(on), data: { f: 'kumi-' + x.kagi, testid: 'genri-tatami' }, onclick: () => { if (!m.aita.delete(x.kagi)) m.aita.add(x.kagi); egaku(); } }, fude('expand_more'), make('span', '', { textContent: `${x.na}の決まり` }), make('small', '', { textContent: n < x.l.length ? `${x.l.length}個中${n}個` : `${n}個` })), on && narabiE(x.l.map(gyouK))); };
    return [atama('キャラシに戻る', RAN, shiraseE()), make('div', 'gr-hon', {}, make('p', 'gr-setsumei', { textContent: '食い違った時は、上にある動きが勝ちます。' + (ippai && !dame ? `足せる動きは${K.GENRI_MADE}個までです。` : '') }),
      kado('jibun', '自分で足した動き', [tasu], o.l.length > 0 && narabiE(o.l.map((g) => gyou(g, g.on, (on) => { const o = genri(); o.l.find((x) => x.id === g.id).on = on; shimau(o); }, () => susumu({ kata: 'hitotsu', id: g.id }), !dame && o.l.length > 1 && tsukamiNo(g), hami.has(g.id))))),
      mi.v && kado('sabukon', [SABU, !sabuIma().length && make('small', '', { textContent: OMAKASE })].filter(Boolean), [!dame && botan('gr-hai', { textContent: sabuIma().length ? SABU + 'を変える' : SABU + 'を選ぶ', data: { testid: 'genri-sabukon', f: 'sabukon' }, onclick: () => susumu({ kata: 'sabu' }) })], ...((l) => (l.length ? l.map(kumiE) : [make('p', 'gr-kara', { textContent: sabuIma().length ? '選んだ軸に合う呪文や装備が、今のビルドでは足りません。' : mi.v.l.length ? KIMENAI : NASHI })]))(kakuKumi())),
      j.length > 0 && kado('jiku', '呪文の決まり', [], ...j.map((x) => { const d = jumonOf(x.jumon); return make('div', 'gr-jiku', {}, make('h5', '', {}, make('span', 'gr-keitou', { textContent: (d?.school ?? '').slice(0, 1), style: `border-color:var(--sb-c-${d?.school},var(--iac-border))` }), x.na), narabiE(x.genri.map(gyouK))); })),
      !(y ? K.jidou('yaku', y.id) : K.JIDOU.yaku === true) ? kado('yaku', '役職', [!dame && botan('gr-hai', { textContent: y ? '役職を変える' : '役職を選ぶ', data: { testid: 'genri-yaku', f: 'yaku' }, onclick: () => susumu({ kata: 'yaku' }) })], make('p', 'gr-kara', { textContent: y ? `${y.na}。${y.toki}` : 'おまかせ。装備や呪文を見て、合う役職を自動で決めます。' })) : kado('yaku', y ? `${y.na}の決まり` : '役職の決まり', [!dame && botan('gr-hai', { textContent: y ? '役職を変える' : '役職を選ぶ', data: { testid: 'genri-yaku', f: 'yaku' }, onclick: () => susumu({ kata: 'yaku' }) })], k ? narabiE(k.genri.map(gyouK)) : make('p', 'gr-kara', { textContent: y ? 'この役職の決まりは、まだありません。' : '役職を選ぶと、その役の動きがここに並びます。' })))];
  }

  // ---- 決まりの中身
  function kimari(m) {
    const x = kimariZenbu().find((y) => y.g.id === m.id), dame = kinshi(), ippai = genri().l.length >= K.GENRI_MADE;
    return [atama(RAN + 'に戻る', x.na), make('div', 'gr-hon', {}, make('p', 'gr-bun', {}, ...bun(x.g)), x.wake && make('div', 'gr-dan', {}, make('h4', '', { textContent: x.naze }), make('p', '', { textContent: x.wake })),
      !dame && make('div', 'gr-dan', {}, make('span'), make('div', '', {}, botan('gr-ao', { textContent: 'これを元に書き換える', disabled: ippai, title: ippai ? `足せるのは${K.GENRI_MADE}個までです` : '', data: { testid: 'genri-moto', f: 'moto', hajime: '' }, onclick: () => kakikae(x.g) }), make('p', 'gr-setsumei', { textContent: 'この決まりを切り、同じ中身を自分の動きとして足します。' }))))];
  }

  // ---- 1つの動き
  function hitotsu(m) {
    const g = imaG(m), dame = kinshi(), d = K.koudouOf(g.suru?.k), l = g.moshi.length ? K.kumiNo(g) : [], zenbu = K.joukenNo(g).length, n = naiK(g), minna = l.length > 0 && l.every((q) => sorowanai(g, q));
    /** 組 q の知らせ。組が2つ以上ある時は、ほかの組がそろえば動くので「この場合は」と言う */
    const chuui = (q) => {
      const ku = kuichigai(q), onaji = q.findIndex((a, i) => q.findIndex((b) => onajiJ(a, b)) !== i), x = naiJ(q), dore = `${minna ? 'この動き' : 'この場合'}は働きません。`, i = q.findIndex((j) => j.h === 'nai' && jibunMiru(j));
      return x.length ? `今のビルドに${x.join('と')}が無いので、${dore}` : ku ? `「${bunJ(q[ku[0]])}」と「${bunJ(q[ku[1]])}」は、一緒には起きません。${dore}` : warikomenai(g, q) ? `割り込む時に「${bunK({ ...g, tsuyo: -1 })}」は出来ません。${dore}` : onaji >= 0 ? `「${bunJ(q[onaji])}」が2つあります。` : i >= 0 ? `今のビルドに${oku1(q[i].n)}が無いので、「${bunJ(q[i])}」は、いつも当てはまります。` : '';
    };
    /** 行1つ。mae: 前の行とのつなぎの字 */
    const ko = (t, f, hirakuE, hazusu, mae) => { const na = [mae && make('small', '', { textContent: mae }), make('span', '', { textContent: t })]; return dame ? make('li', '', {}, ...na) : make('li', '', {}, botan('gr-ko', { onclick: hirakuE, data: { f, testid: 'genri-ko' } }, ...na, fude('chevron_right')), hazusu && botan('gr-maru', { 'aria-label': `「${t}」を外す`, title: '外す', onclick: hazusu, data: { f: 'hazusu-' + f } }, fude('close'))); };
    const erabuJ = (q, i) => () => susumu({ kata: 'erabu', nani: 'j', oya: m, q, i }), hazusuJ = (q, i) => () => { naosu(m, (g) => { const l = K.kumiNo(g); l[q].splice(i, 1); return kumiIreru(g, l); }); egaku(); };
    const tasuJ = (q, i, na, f, cls = '') => botan('gr-tasu ' + cls, { data: { testid: f === 'mata' ? 'genri-mata' : 'genri-jouken', f, ...(!g.suru && !zenbu ? { hajime: '' } : {}) }, onclick: erabuJ(q, i) }, fude('add'), na), ippai = zenbu >= K.JOUKEN_ZENBU, made = (t) => make('span', 'gr-made', { textContent: t }), tasuK = (q, a) => !dame && !ippai && (q.length < K.JOUKEN_MADE ? tasuJ(a, q.length, '条件を足す', 'jouken' + (a || '')) : made(`条件は${K.JOUKEN_MADE}個までです`));   // 上限に着いたら、ボタンの代わりに、いくつまでかを同じ所に出す
    /** 組(画面では「場合」)1つ。中は「かつ」、組と組の間は「または」。組が1つだけなら、足すボタンは枠の外に置く */
    const kumiE = (q, a) => { const c = chuui(q); return [a > 0 && make('p', 'gr-mata', {}, make('span', '', { textContent: 'または' })), make('div', 'gr-kumi', { role: 'group', 'aria-label': l.length > 1 ? `${a + 1}つ目の場合` : '条件', data: { testid: 'genri-kumi1' } }, make('ul', 'gr-kos', { role: 'list' }, ...q.map((j, i) => ko(bunJ(j), 'j' + (a ? a + '-' : '') + i, erabuJ(a, i), hazusuJ(a, i), i > 0 && 'かつ'))), l.length > 1 && tasuK(q, a)), c && make('p', 'gr-chuui', { textContent: c, role: 'status', data: { testid: 'genri-chuui' } })]; };
    return [atama(RAN + 'に戻る', '', !dame && m.id && botan('gr-hai', { textContent: 'この動きを消す', data: { testid: 'genri-kesu', f: 'kesu' }, onclick: () => kesu(m) }), !dame && botan('gr-ao', { textContent: 'できた', disabled: !m.id, title: m.id ? '' : 'する事を選ぶと足せます', data: { testid: 'genri-dekita', f: 'dekita' }, onclick: modoru })),
      make('div', 'gr-hon', {}, make('p', 'gr-bun', { data: { testid: 'genri-bun' } }, ...bunUe(g)),
        make('div', 'gr-dan' + (dame ? ' is-yomu' : ''), {}, make('h4', '', { textContent: 'いつ' }), make('div', '', {}, ...(l.length ? l.flatMap(kumiE) : [dame && make('p', '', { textContent: 'いつも' })]),
          !dame && make('div', 'gr-tasus', {}, l.length < 2 && tasuK(g.moshi, 0), ippai ? made(`条件は、全部で${K.JOUKEN_ZENBU}個までです`) : l.length > 0 && (l.length < K.KUMI_MADE ? tasuJ(l.length, 0, 'または、別の場合を足す', 'mata', 'gr-usui') : made(`場合は${K.KUMI_MADE}つまでです`))))),
        make('div', 'gr-dan' + (dame ? ' is-yomu' : ''), {}, make('h4', '', { textContent: '何をする' }), make('div', '', {}, g.suru ? make('ul', 'gr-kos gr-kumi', { role: 'list' }, ko(bunK({ ...g, tsuyo: d.tsuyo.includes(0) && g.tsuyo === 0 ? 0 : -1 }), 'k', () => susumu({ kata: 'erabu', nani: 'k', oya: m }))) : botan('gr-tasu', { data: { testid: 'genri-koudou', f: 'k' }, onclick: () => susumu({ kata: 'erabu', nani: 'k', oya: m }) }, fude('add'), 'する事を選ぶ'), n && make('p', 'gr-chuui', { textContent: `今のビルドに${n}が無いので、この動きは働きません。` }))),
        g.suru && make('div', 'gr-dan', { data: { testid: 'genri-tsuyo' } }, make('h4', '', { textContent: 'どれくらい守る' }), dame ? make('p', '', { textContent: K.TSUYOSA.find((x) => x.id === g.tsuyo).na }) : make('div', 'gr-tsuyo', {}, hitotsuErabu('どれくらい守る', K.TSUYOSA.filter((x) => d.tsuyo.includes(x.id)).map((x) => ({ ...x, setsumei: KOKORO[x.id] })), g.tsuyo, (v) => { naosu(m, (g) => ({ ...g, tsuyo: v })); egaku(); sec.querySelector('[data-testid="genri-tsuyo"] [aria-checked="true"]')?.focus(); }, { yoko: true }))))];
  }

  // ---- 選ぶ
  /** 左の列(種類)と真ん中の列(項目)。l: [{ id, na, setsumei 下に出す説明, ato 右に出す名前, title 触れた時に出す字, wake 並びの分け目の見出し }]、erabu(id, 押したか)。{ na, aku, kazu, osu } は、続きを開け閉めする見出し */
  function retsu(na, l, ima, erabu, { testid, hidari, migi }) {
    const b = l.map((x) => (x.osu ? botan('gr-hiraku', { 'aria-expanded': String(x.aku), onclick: x.osu, data: { testid: 'genri-hiraku' } }, make('span', '', { textContent: x.na }), make('small', '', { textContent: x.kazu }), fude(x.aku ? 'expand_less' : 'expand_more')) : botan(x.ato ? 'gr-kou gr-kou-yoko' : 'gr-kou', { role: 'option', data: { v: x.id }, title: x.title ?? '', onclick: () => era(x.id, true) }, make('span', '', { textContent: x.na }), (x.setsumei || x.ato) && make('small', '', { textContent: x.setsumei || x.ato })))), kou = b.filter((e) => e.dataset.v !== undefined), shirusu = (id) => { for (const e of kou) e.setAttribute('aria-selected', String(e.dataset.v === id)); tabHitotsu(kou); }, era = (id, osu) => { shirusu(id); erabu(id, osu); };
    shirusu(ima); return yajirushi(make('div', 'gr-retsu', { role: 'listbox', 'aria-label': na, data: { testid } }, ...b.flatMap((e, i) => [!!l[i].wake && l[i].wake !== l[i - 1]?.wake && midashi(l[i].wake), e])), '.gr-kou, .gr-hiraku', { erabu: (x) => { if (x.dataset.v !== undefined) era(x.dataset.v, false); }, hidari, migi: () => { const x = document.activeElement; if (x.dataset.v === undefined) return; if (x.getAttribute('aria-selected') === 'true') migi(); else era(x.dataset.v, true); } });
  }
  const fokasuRetsu = (id) => { const e = sec?.querySelector(`[data-testid="${id}"]`), b = e?.querySelector('[aria-selected="true"]') ?? e?.querySelector('.gr-kou'); b?.focus({ preventScroll: true }); b?.scrollIntoView({ block: 'nearest' }); };
  /** 右の列の、最初に決める物へ移る。決める物が無ければ、決めるボタンへ */
  const fokasuNaka = () => (sec?.querySelector('.gr-nakami :is(.gr-shibori, .gr-kazu, [tabindex="0"])') ?? sec?.querySelector('.gr-kimeru:not(:disabled)'))?.focus();
  /** 3つの列の画面。左を選ぶと真ん中が、真ん中を選ぶと右が変わる。o: { ue: 上に出す物, kumi, kumiIma, kouOf(種類, 並べ直す働き), kouIma, kumiEra(種類), kouEra(項目), shibori(種類): 真ん中の列の上に置く絞り込みの欄 { v, kaeru(字) }。要らなければ null, nakami(): 右に出す物, kimeruNa, kimeru(), taran(): 足りない物 } */
  function san(modoruNa, na, o) {
    const mannaka = make('div', 'gr-waku'), nakami = make('div', 'gr-nakami', { data: { testid: 'genri-nakami' } }), b = botan('gr-ao gr-kimeru', { textContent: o.kimeruNa, data: { testid: 'genri-kimeru' }, onclick: () => { if (!o.taran()) o.kimeru(); } });
    const kawaru = () => { const t = o.taran(); b.disabled = !!t; b.title = t ? `${t}を選ぶと決められます` : ''; o.kawaru?.(); }, migi = () => { nakami.replaceChildren(...[o.nakami(kawaru, migi)].flat(Infinity).filter(Boolean)); nakami.scrollTop = 0; kawaru(); };
    let hako = null; const koRetsu = () => { const l = o.kouOf(o.kumiIma(), narabu); return l.length ? retsu('項目', l, o.kouIma(), (id, osu) => { o.kouEra(id); migi(); if (osu) fokasuNaka(); }, { testid: 'genri-koumoku', hidari: () => fokasuRetsu('genri-kumi'), migi: fokasuNaka }) : make('p', 'gr-kara', { textContent: 'その名前の物はありません。' }); };
    /** 真ん中の列だけを並べ直す。絞り込みの欄は作り直さない(打っている途中の字が消えるため) */
    const narabu = () => { const f = hako.contains(document.activeElement), e = koRetsu(); hako.replaceWith(e); hako = e; const h = f && e.querySelector('.gr-hiraku'); if (h) { h.focus(); if (h.getAttribute('aria-expanded') === 'true') h.scrollIntoView({ block: 'start' }); } };
    const koR = () => {
      const s = o.shibori?.(o.kumiIma()), uchi = s && make('input', 'gr-uchi gr-shibori', { type: 'text', placeholder: '名前で絞り込む', autocomplete: 'off', value: s.v, 'aria-label': '名前で絞り込む', data: { testid: 'genri-kou-shibori' } });
      uchi?.addEventListener('input', () => { s.kaeru(uchi.value); narabu(); }); uchi?.addEventListener('keydown', (e) => { if (e.isComposing) return; const b = hako.querySelector('.gr-kou'); if (e.key === 'ArrowDown' && b) { e.preventDefault(); b.focus(); } if (e.key === 'Enter' && uchi.value && b) { e.preventDefault(); b.click(); } });
      hako = koRetsu(); mannaka.replaceChildren(...[uchi, hako].filter(Boolean)); mannaka.scrollTop = 0; miseru(mannaka);
    };
    const hidari = make('div', 'gr-waku', {}, retsu('種類', o.kumi, o.kumiIma(), (id, osu) => { o.kumiEra(id); koR(); migi(); if (osu) fokasuRetsu('genri-koumoku'); }, { testid: 'genri-kumi', migi: () => fokasuRetsu('genri-koumoku') })); koR(); migi();
    // 数を打った所や、選んである物の上で Enter を押すと決まる。左の矢印で、真ん中の列へ戻る
    nakami.addEventListener('keydown', (e) => { if (e.isComposing) return; if (e.key === 'Enter' && e.target.matches('.gr-kazu, .gr-uchi, [aria-checked="true"], .gr-fuda[aria-pressed="true"]') && !b.disabled) { e.preventDefault(); b.click(); } else if (e.key === 'ArrowLeft' && !e.defaultPrevented && !e.target.matches('input')) { e.preventDefault(); fokasuRetsu('genri-koumoku'); } });
    const h = (o.kouIma() ? nakami.querySelector('.gr-kazueru:not(.is-kesu) .gr-kazu') : null) ?? (o.kouIma() ? mannaka : hidari).querySelector('[tabindex="0"]'); if (h) h.dataset.hajime = ''; return [atama(modoruNa, na), o.ue, make('div', 'gr-san', {}, hidari, mannaka, nakami), b];
  }
  /** 条件の初めの形、行動の初めの形 */
  function hajime(J, id) {
    if (J) { const d = K.joukenOf(id); return { k: id, h: d.h[0], ...(d.v !== undefined ? { v: d.v } : {}), ...(d.kata === 'erabi' ? { n: d.erabi[0].id } : /^(tsuki|jumon|jumonkazu|na)$/.test(d.kata) ? { n: '' } : {}) }; }
    const d = K.koudouOf(id); return { k: id, ...(d.n === 'shurui' ? { n: K.SHURUI[0].id } : {}), ...(d.to ? { to: d.to[0] } : {}), ...(d.v ? { v: d.v.v } : {}), ...(d.by ? { by: d.by.v } : {}) };
  }
  /** 「効果と場」の真ん中の列。今のビルドに無い物は、たたんでおく(選んでいる物がそこに在る時は開く)。字で絞り込んでいる間は、どれも並べる。m.kou: 今選んでいる項目(持ち物から消えた呪文の時は、一番下に足す)、m.shiboru: 絞り込む字、m.aku: 開いているか */
  function kokaRetsu(m, narabu) {
    const x = mono(), NAI = '今のビルドに無い物', t = narasu(m.shiboru), minna = [{ id: 'joutai', na: '状態異常', zen: JOUTAI.map((y) => y.na).join('、') }, { id: 'hoka', na: '味方や敵が置く物', zen: [...x.ba.keys()].join('、') }, ...x.nokosu.map((y) => { const zen = nokoriNa(y, true); return { id: y.id, na: y.na, ato: nokoriNa(y), zen, title: zen && `${y.na} ${zen}`, wake: y.aru ? '自分の呪文と装備が残す物' : NAI }; })];
    if (m.kou && !minna.some((y) => y.id === m.kou)) minna.push({ id: m.kou, na: jumonOf(m.kou.slice(3))?.name ?? m.kou.slice(3), wake: NAI });
    if (t) return minna.filter((y) => [y.na, y.zen].some((s) => narasu(s).includes(t))); const i = minna.findIndex((y) => y.wake === NAI); if (i < 0) return minna; m.aku ??= minna.slice(i).some((y) => y.id === m.kou);
    return [...minna.slice(0, i), { na: NAI, aku: m.aku, kazu: minna.length - i, osu() { m.aku = !m.aku; narabu(); } }, ...(m.aku ? minna.slice(i).map((y) => ({ ...y, wake: '' })) : [])];
  }
  /** 「効果と場」の項目を開いた時の形 { l: 選べる条件の並び, i: 選んでいる番号 }。moto: もう決めてある条件 */
  function kokaHajime(kou, moto = null) {
    const x = mono().nokosu.find((y) => y.id === kou), { ba, kieru } = mono(), l = x ? nokosuJ(x, kieru) : kou === 'joutai' ? (moto ? tsukiJ(moto.n) : []) : moto?.k === 'ju.nokoru' ? [moto] : moto ? okiJ(moto.n, ba.get(moto.n), kieru.has(moto.n)) : [], i = moto ? l.findIndex((j) => j.k === moto.k && j.n === moto.n) : 0;
    if (moto && i < 0) l.push(moto); else if (moto) l[i] = moto; return { l, i: i < 0 ? l.length - 1 : i };
  }
  /** もう決めてある条件が、「効果と場」のどの項目か */
  const kokaKou = (j) => { const l = mono().nokosu; return j.k === 'ju.nokoru' ? 'ju:' + (jumonOf(j.n)?.id ?? j.n) : (l.find((x) => x.l.some((y) => y.kata === 'oki' && y.na === j.n))?.id ?? 'hoka'); };
  const michiK = (j) => `${j.k} ${j.n ?? ''}`;
  /** 条件か、する事を1つ選ぶ画面。m.oya.mae: 前に決めた条件の、左の列。次の条件は、そこを開いて始める。m: { nani: 'j' 条件 / 'k' する事, oya: 1つの動きの画面, q: 条件の組, i: その中の番号 }。m.kou: 真ん中の列で選んでいる項目、m.kari: 今組んでいる物 */
  function erabu(m) {
    const J = m.nani === 'j', oya = imaG(m.oya), kumiL = K.kumiNo(oya), moto = (J ? kumiL[m.q]?.[m.i] : oya.suru) ?? null, kumi = J ? K.KUMI_J : K.KUMI_K, zen = J ? K.JOUKEN : K.KOUDOU, of = J ? K.joukenOf : K.koudouOf, koka = () => J && m.kumi === 'koka';
    const kariNo = () => { const o = m.oboe.get(m.kou); return (koka() ? o?.l[o.i] : o) ?? null; };
    if (!m.oboe) {   // 選び直しても、途中まで決めた数や名前は残す
      m.oboe = new Map(); m.saigo = new Map(); m.kari = moto && structuredClone(moto); const w = J && moto ? michi.get(michiK(moto)) : null; m.kumi = w?.kumi ?? of(moto?.k)?.kumi ?? (J ? m.oya.mae : null) ?? kumi[0].id;
      if (moto) { m.kou = w?.kou ?? (koka() ? kokaKou(moto) : moto.k); m.oboe.set(m.kou, koka() ? kokaHajime(m.kou, m.kari) : m.kari); m.saigo.set(m.kumi, m.kou); }
    }
    const ue = make('p', 'gr-bun', { data: { testid: 'genri-bun' } }), osameru = (g) => { if (J) { const l = K.kumiNo(g); (l[m.q] ??= [])[m.i] = m.kari; kumiIreru(g, l); } else { g.suru = m.kari; const d = of(m.kari?.k); if (d && !d.tsuyo.includes(g.tsuyo)) g.tsuyo = d.tsuyo.includes(2) ? 2 : d.tsuyo[0]; if (m.kari) totonoeru(g); } return g; }, kariG = () => osameru(structuredClone(oya));
    return san('やめて戻る', J ? '条件' : 'する事', {
      ue: make('div', 'gr-ue', {}, ue), kumi: kumi.filter((x) => zen.some((y) => y.kumi === x.id)), kumiIma: () => m.kumi, kouOf: (id, narabu) => (J && id === 'koka' ? kokaRetsu(m, narabu) : zen.filter((x) => x.kumi === id)), kouIma: () => m.kou, shibori: (id) => (J && id === 'koka' && mono().nokosu.length > 10 ? { v: m.shiboru ?? '', kaeru(v) { m.shiboru = v; } } : null),
      kumiEra(id) { m.kumi = id; m.kou = m.saigo.get(id); m.kari = kariNo(); m.shiboru = ''; }, kouEra(id) { m.kou = id; if (!m.oboe.has(id)) m.oboe.set(id, koka() ? kokaHajime(id) : hajime(J, id)); m.kari = kariNo(); m.saigo.set(m.kumi, id); m.sagasu = ''; m.hiroge = false; },
      nakami(kawaru, kakinaoshi) { const g = kariG(); return koka() ? m.kou && nakaKoka(m, kawaru) : m.kari ? (J ? nakaJ : nakaK)(m, g, kawaru, kakinaoshi) : []; },
      kawaru() { const g = kariG(); ue.replaceChildren(...(J ? bunKumi(g, m.q, m.i) : bunUe(g, true))); },
      kimeruNa: J ? 'この条件にする' : 'この動きにする', taran() { if (!m.kari) return koka() ? { joutai: '状態の名前', hoka: '物の名前' }[m.kou] ?? '条件' : J ? '条件' : 'する事'; const d = of(m.kari.k), x = J ? d.kata : d.n; return m.kari.n ? '' : { tsuki: '状態の名前', na: '味方の名前', jumon: '呪文', jumonkazu: '呪文', nouryoku: '使う物', nokorimono: '物の名前' }[x] ?? ''; },
      kimeru() { const k = m.kari; if (J) { m.oya.mae = m.kumi; michi.set(michiK(k), { kumi: m.kumi, kou: m.kou }); } naosu(m.oya, (g) => { m.kari = k; return osameru(g); }); mai.at(-2).fuda = J ? 'j' + (m.q ? m.q + '-' : '') + m.i : 'k'; modoru(); },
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
  /** 名前を選ぶ所。kumi: [{ na, l: [名前か { id, na, setsumei, title 触れた時に出す説明 }] }]、kaku: 並びに無い名前を書く欄の字、koho: 書き始めると出る候補の名前。頭脳は名前を字のまま比べるので、書き間違いを防ぐ */
  function naEru(na, kumi, ima, erabu, kaku = '', koho = []) {
    const f = [], shirusu = (id) => { for (const b of f) b.setAttribute('aria-pressed', String(b.dataset.v === (id ?? ''))); tabHitotsu(f); }, hako = make('div', '', {}, ...kumi.filter((x) => x.l.length).flatMap((x) => [x.na && midashi(x.na), make('div', 'gr-fudas', {}, ...x.l.map((n) => { const y = typeof n === 'string' ? { id: n, na: n } : n, b = botan('gr-fuda', { data: { v: y.id }, title: y.title ?? '', onclick: () => { shirusu(y.id); if (uchi) uchi.value = ''; erabu(y.id); } }, make('span', '', { textContent: y.na }), y.setsumei && make('small', '', { textContent: y.setsumei })); f.push(b); return b; }))].filter(Boolean)));
    const uchi = kaku ? make('input', 'gr-uchi', { type: 'text', maxLength: 40, autocomplete: 'off', value: f.some((b) => b.dataset.v === ima) ? '' : ima ?? '', placeholder: kaku, 'aria-label': kaku, data: { testid: 'genri-na' } }) : null, tsukau = () => { const t = uchi.value.replace(/[[\]《》]/g, '').trim(); shirusu(t); erabu(t); };
    const l = uchi && koho.length > 0 && make('datalist', '', { id: 'gr-koho' }, ...koho.filter((n) => !f.some((b) => b.dataset.v === n)).map((n) => make('option', '', { value: n }))); if (l) uchi.setAttribute('list', l.id);
    uchi?.addEventListener('input', (e) => { if (!e.isComposing) tsukau(); }); uchi?.addEventListener('compositionend', tsukau); shirusu(ima); return make('div', 'gr-naeru', { 'aria-label': na, role: 'group' }, yajirushi(hako, '.gr-fuda', { hidari: () => fokasuRetsu('genri-koumoku') }), uchi, l);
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
    if (d.kata === 'tsuki') {
      const hako = make('div'), kotowari = make('p', 'gr-chuui', { role: 'status' }), dasu = () => { const k = kazuEru({ na: 'いくつ以上', id: 'v', v: j.v ?? d.v, min: d.min, max: d.max, tani: '以上', kawaru: (v) => kaeru({ v }) }); k.classList.toggle('is-kesu', j.h === 'nai' || !kasanaru(j)); hako.replaceChildren(k); kotowari.textContent = okenaiT(j); }; dasu();
      return [make('div', 'gr-kazudan', {}, hitotsuErabu('付いているか', [{ id: 'ge', na: '付いている' }, { id: 'nai', na: '付いていない' }], j.h, (h) => { kaeru({ h, v: j.v ?? d.v }); dasu(); }, { yoko: true }), hako), naEru('状態', [{ na: '状態異常', l: IJOU }, { na: '自分の呪文や装備で付く物', l: x.tsukuNa[d.to ?? 'me'].map((n) => (K.JIBUN_NO.has(n) ? { id: n, na: n, title: `自分の[${n}]が場にある間は、離れていても付いています` } : n)) }], j.n, (n) => { kaeru({ n, ...(n === K.IJOU && j.v > 1 ? { v: 1 } : {}) }); dasu(); }, 'ほかの状態の名前を書く', x.koho), kotowari];
    }
    if (d.kata === 'na') { const l = make('div'), kaku = (na) => l.replaceChildren(naEru('味方', [{ na: '', l: na }], j.n, (n) => kaeru({ n }), 'PCの名前を書く')); kaku([]); nafuda().then((na) => { if (l.isConnected && na.length && !l.contains(document.activeElement)) kaku(na); }).catch(() => { /* 名前を書く欄は残る */ }); return [hitotsuErabu('どちらの時か', [{ id: 'aru', na: 'この人の時' }, { id: 'nai', na: 'この人以外の時' }], j.h, (h) => kaeru({ h }), { yoko: true }), l]; }
    return [];
  }
  /** 「効果と場」の中身。選べる条件を文で並べ、選んだ物の、はい・いいえと数を、その下で決める。状態異常と、味方や敵が置く物は、先に名前を選ぶ */
  function nakaKoka(m, kawaru) {
    const x = mono(), o = m.oboe.get(m.kou), na = { joutai: [IJOU, 'ほかの状態の名前を書く', x.koho], hoka: [[...x.ba.keys()], 'ほかの物の名前を書く'] }[m.kou], shita = make('div', 'gr-naka-dan');
    const naraberu = () => {
      m.kari = o.l[o.i] ?? null; if (!m.kari) { shita.replaceChildren(); return kawaru(); }
      const komaka = make('div', 'gr-kazudan'), kotowari = make('p', 'gr-chuui', { role: 'status' }), dore = hitotsuErabu('どんな時か', o.l.map((j, i) => ({ id: String(i), na: bunJ(j), title: o.l.some((y) => y.k === 'ju.nokoru') ? CHIGAI[j.k] : '' })), String(o.i), (i) => { o.i = +i; m.kari = o.l[o.i]; dasu(); kawaru(); }), kaeru = (y) => { Object.assign(m.kari, y); dore.children[o.i].firstChild.textContent = bunJ(m.kari); kawaru(); };
      const dasu = () => {
        const j = m.kari, d = K.joukenOf(j.k), kazu = (d.kata === 'oki' || d.kata === 'tsuki' && kasanaru(j)) && kazuEru({ na: d.kata === 'oki' ? '何マス以内' : 'いくつ以上', id: 'v', v: j.v ?? d.v, min: d.min, max: d.max, tani: d.kata === 'oki' ? d.tani : '以上', kawaru: (v) => kaeru({ v }) }), kesu = () => { if (kazu) kazu.classList.toggle('is-kesu', d.kata === 'tsuki' && j.h === 'nai'); kotowari.textContent = okenaiT(j); }; kesu();
        komaka.replaceChildren(...[hitotsuErabu('どちらの時か', DOCHIRA[d.kata].map(([id, na]) => ({ id, na })), j.h, (h) => { kaeru({ h, ...(d.kata === 'tsuki' ? { v: j.v ?? d.v } : {}) }); kesu(); }, { yoko: true }), kazu].filter(Boolean));
      };
      dasu(); shita.replaceChildren(dore, komaka, kotowari); kawaru();
    };
    const erande = (n) => { if (!n) o.l = []; else if (!o.l.length) { o.l = m.kou === 'joutai' ? tsukiJ(n) : okiJ(n, x.ba.get(n), x.kieru.has(n)); o.i = m.kou === 'joutai' ? 1 : 0; } else if (m.kou === 'joutai') for (const j of o.l) { j.n = n; if (n === K.IJOU) j.v = 1; } else { const { k, h } = o.l[o.i], l = okiJ(n, x.ba.get(n), x.kieru.has(n)); o.i = Math.max(0, l.findIndex((j) => j.k === k)); for (const j of l) if (j.k === k) j.h = h; o.l = l; } naraberu(); };
    naraberu(); return [na && naEru('名前', [{ na: '', l: na[0] }], o.l[0]?.n, erande, na[1], na[2]), shita];
  }
  /** その呪文を向けられる相手。空なら、相手を選ぶ呪文ではない */
  function aiteOf(d, to) { const t = d?.target ?? ''; if (/^自身$|呪文|攻撃1つ/.test(t)) return []; const l = /敵対者/.test(t) || d?.targetSide === 'hostile' ? ['auto', 'foe'] : /自身(か|または)/.test(t) || d?.targetSide === 'ally' ? ['auto', 'me', 'ally'] : /味方/.test(t) ? ['auto', 'ally'] : to; return to.filter((x) => l.includes(x)); }
  /** だれに、どの敵に(どの味方に)。相手が敵だけか味方だけの時は、1つの並びにまとめる。場に置く物の時は、だれの近くに置くかと、何マス以内か */
  function aiteEru(s, to, g, kawaru) {
    const oku = okuDef(s), AITE = { auto: 'おまかせ', me: '自分', foe: '敵', ally: '味方' }, na = (t) => (t === 'foe' ? 'どの敵' : 'どの味方'), narabi = (t) => [...(sono(g, t) ? [{ id: '', na: `条件に当てはまる${AITE[t]}` }] : oku || dorede(s) ? [{ id: '', na: `どの${AITE[t]}でも` }] : []), ...K.JUN[t]], jun = (v) => { if (v) s.jun = v; else delete s.jun; };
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
    if (d.n === 'nokorimono') {   // 選んだ物の効く広さを、何マス以内かの初めの数にする
      const l = new Map(x.nokosu.flatMap((y) => y.l).filter((y) => y.kata === 'oki' && (K.JIBUN_NO.get(y.na)?.soba ?? true)).map((y) => [y.na, y.haba])), kazu = make('div'), kotowari = make('p', 'gr-chuui', { role: 'status' }), dasu = () => { kazu.replaceChildren(kazuEru({ na: d.na, id: 'v', ...d.v, v: s.v, kawaru: (v) => { s.v = v; kawaru(); } })); kotowari.textContent = okenai(s.n) ? `今のビルドに${oku1(s.n)}が無いので、この動きは働きません。` : ''; }; dasu();
      return [naEru('物', [{ na: '自分の呪文や装備で置く物', l: [...l.keys()] }, { na: '味方や敵が置く物', l: [...x.ba.keys()].filter((n) => !l.has(n)) }], s.n, (n) => { s.v = l.get(n) ?? x.ba.get(n) ?? s.v; erande(n); dasu(); }, 'ほかの物の名前を書く'), kazu, kotowari];
    }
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

  // ---- サブコンセプトを選ぶ
  /** 軸を3つまで入れて、軸ごとに核を2つまで決める。押すたびにシートへ書くので、右上の「できた」は戻るだけ。
   *  m: この画面を開いている間の覚え。aita: ほかの候補を開いてある軸、oboe: 外した軸の核(入れ直した時に戻す) */
  function sabu(m) {
    const l = mi.v?.l ?? [], of = (id) => l.find((x) => x.id === id), jidou = jidouIma(), oboe = (m.oboe ??= new Map()), b = buildOf(chara()), migi = make('div', 'gr-nakami', { data: { testid: 'genri-sabu-ima' } }), gyou = [...l.map((x) => x.id), ...sabuIma().map((q) => q.id).filter((id) => !of(id))];   // 選んであるのに今のビルドでは成り立たない軸も、外せるように最後に並べる
    const kaku = (j) => { for (const q of sabuIma()) if (q.kaku.length && !j.some((x) => x.id === q.id)) oboe.set(q.id, q.kaku); kakikomu(SABU, sabuKaku(j)); utsusu(); };
    const osu = (id) => { const j = sabuIma(), i = j.findIndex((q) => q.id === id), kn = of(id)?.kaku ?? [], mae = (oboe.get(id) ?? []).filter((k) => !kn.length || mi.v.motsu(k)), hajimeK = of(id)?.hajime ?? []; shirase = m.aita = null; m.ji = ''; if (i >= 0) j.splice(i, 1); else if (j.length < JIKU_MADE) j.push({ id, kaku: mae.length ? mae : hajimeK.length ? hajimeK : kn.slice(0, 1) }); else { shirase = { t: `入れられるのは${JIKU_MADE}つまでです。` }; return utsusu(); } kaku(j); if (i < 0) migi.lastElementChild?.scrollIntoView({ block: 'nearest' }); };
    const omakase = () => { const mae = yomu(SABU); if (!mae) return; m.aita = null; shirase = { t: 'おまかせに戻しました。', b: '元に戻す', f: () => { shirase = null; kakikomu(SABU, mae); utsusu(); hajime().focus(); } }; kaku([]); };
    const ueBun = make('small'), ue = botan('gr-jikue is-omakase', { onclick: omakase, data: { f: 'jiku-', testid: 'genri-jiku' } }, make('span', '', { textContent: OMAKASE }), ueBun), rows = gyou.map((id) => botan('gr-jikue', { role: 'checkbox', data: { f: 'jiku-' + id, v: id, testid: 'genri-jiku' }, onclick: () => osu(id) }, make('span', 'gr-ban'), make('span', '', { textContent: jikuNa(id) }))), hajime = () => rows.find((e) => sabuIma()[0]?.id === e.dataset.v) ?? ue;
    const yomuKaku = (k) => make('p', 'gr-kakuna', {}, make('span', '', { textContent: kakuNa(k) })), dan = (id, atama, ...ko) => make('section', 'gr-erabijiku', { data: { v: id } }, make('header', '', {}, ...atama), ...ko);
    /** 1つの軸の核。選んだ核だけを出しておき、押すと候補と検索の欄が下に開いて、付け外しできる。まだ選んでいなければ、初めから開いておく。今のビルドに無い核も、外せるように並べる */
    function kakuE(q) {
      const kn = of(q.id)?.kaku ?? [], zen = [...kn, ...q.kaku.filter((k) => !kn.includes(k))], aita = m.aita === q.id;
      const osuK = (k) => () => { const x = sabuIma(), y = x.find((z) => z.id === q.id), i = y.kaku.indexOf(k); m.aita = q.id; shirase = null; if (i >= 0) y.kaku.splice(i, 1); else if (y.kaku.length < KAKU_MADE) { y.kaku.push(k); m.ji = ''; } else { shirase = { t: `核は、1つの軸に${KAKU_MADE}つまでです。どれかを外してから選んでください。` }; return utsusu(); } kaku(x); };
      const eru = (k) => botan('gr-eru', { role: 'checkbox', 'aria-checked': String(q.kaku.includes(k)), onclick: osuK(k), data: { v: k } }, make('span', '', { textContent: kakuNa(k) }), mi.v && !mi.v.motsu(k) && make('small', '', { textContent: '今のビルドに無い' }));
      /** 字の入った名前を、今のビルドに在る物、その字で始まる物の順に */
      const sagasu = (t) => [...new Set([...zen, ...mono().zenJumon.map(kakuId)])].map((k) => ({ k, n: narasu(kakuNa(k)), a: mi.v?.motsu(k) ? 0 : 1 })).filter((x) => x.n.includes(t)).sort((a, b) => a.a - b.a || b.n.startsWith(t) - a.n.startsWith(t) || a.n.length - b.n.length).slice(0, 12).map((x) => x.k);
      const narabi = () => {
        const hako = make('div', 'gr-tate', { role: 'group', 'aria-label': `${jikuNa(q.id)}の核` }), uchi = make('input', 'gr-uchi', { type: 'text', maxLength: 40, autocomplete: 'off', value: m.aita === q.id ? m.ji ?? '' : '', placeholder: '呪文を検索', 'aria-label': `${jikuNa(q.id)}の核にする呪文を検索`, data: { testid: 'genri-kaku-sagasu' } });
        const dasu = () => { const t = narasu(uchi.value.replace(/[《》]/g, '').trim()), k = t ? sagasu(t) : zen; hako.replaceChildren(...(k.length ? k.map(eru) : t ? [make('p', 'gr-kara', { textContent: '見つかりません。' })] : [])); }, utta = () => { m.aita = q.id; m.ji = uchi.value; dasu(); };
        uchi.addEventListener('input', (e) => { if (!e.isComposing) utta(); }); uchi.addEventListener('compositionend', utta); dasu(); return make('div', 'gr-dan2', {}, midashi(`核(${KAKU_MADE}つまで)`), uchi, hako);
      };
      if (!q.kaku.length) return [narabi()];
      return [botan('gr-eru gr-kaku', { 'aria-expanded': String(aita), title: aita ? '' : '核を変える', data: { v: q.kaku.join(' '), f: 'kaku-' + q.id, testid: 'genri-kaku' }, onclick: () => { m.aita = aita ? null : q.id; m.ji = ''; shirase = null; utsusu(); if (m.aita) [...migi.children].find((e) => e.dataset.v === q.id)?.scrollIntoView({ block: 'nearest' }); } }, ...q.kaku.map((k) => make('span', '', { textContent: kakuNa(k) })), fude('expand_more')), aita && narabi()];
    }
    /** 今の並びを、左の印と右の列に写す */
    function utsusu() {
      const j = sabuIma(), jun = (id) => j.findIndex((q) => q.id === id) + 1; ue.setAttribute('aria-pressed', String(!j.length)); for (const e of rows) { const n = jun(e.dataset.v); e.setAttribute('aria-checked', String(n > 0)); e.firstChild.textContent = n || ''; }
      ueBun.textContent = j.length ? jidou.map((q) => jikuNa(q.id)).join('・') : '';   // おまかせを選んでいる間は、右の列に今の軸が並ぶので、ここには書かない
      const a = document.activeElement, mae = migi.contains(a) ? a.closest('.gr-erabijiku')?.dataset.v : null, maeK = mae && a.getAttribute('role') === 'checkbox' ? a.dataset.v : null;   // mae: 描き直す前に触っていた軸
      migi.replaceChildren(...(j.length ? [...j.map((q, i) => { const nai = sabuNai([q]); return dan(q.id, [make('span', 'gr-jun', { textContent: String(i + 1) }), make('h4', '', { textContent: jikuNa(q.id) }), i > 0 && botan('gr-maru', { 'aria-label': `${jikuNa(q.id)}を1つ上へ`, title: '1つ上へ', data: { f: 'ue-' + q.id }, onclick: () => { const x = sabuIma(); x.splice(i - 1, 0, ...x.splice(i, 1)); shirase = null; kaku(x); } }, fude('arrow_upward'))].filter(Boolean),
          nai && make('p', 'gr-chuui', { textContent: nai + '。' }), ...kakuE(q)); })]
        : jidou.length ? [midashi('今の軸'), ...jidou.map((q) => dan(q.id, [make('h4', '', { textContent: jikuNa(q.id) })], ...q.kaku.map(yomuKaku)))] : [!l.length && make('p', 'gr-kara', { textContent: NASHI })]).filter(Boolean));
      // 押したボタンは描き直すと無くなる。同じ軸の同じボタン、核の欄、左の同じ軸の順に探して、フォーカスを置く(どこにも無いと、Esc で戻れなくなる)
      if (mae) { const s = [...migi.children].find((e) => e.dataset.v === mae); (maeK && [...s?.querySelectorAll('[role=checkbox]') ?? []].find((e) => e.dataset.v === maeK) || a.matches('.gr-maru') && s?.querySelector('.gr-maru') || s?.querySelector('.gr-kaku') || rows.find((e) => e.dataset.v === mae) || ue).focus({ preventScroll: true }); }
      sec?.querySelector('.gr-shirase')?.replaceWith(shiraseE()); eta = shirushi();
    }
    // 右の列のキー。上下の矢印で核の間を動き、左の矢印で左の同じ軸へ戻る。候補を開いている時の Esc は、候補を閉じるだけにする
    yajirushi(migi, '.gr-eru'); migi.addEventListener('keydown', (e) => { const v = e.target.closest('.gr-erabijiku')?.dataset.v; if (e.key === 'ArrowLeft' && !e.defaultPrevented && !e.target.matches('input')) { e.preventDefault(); rows.find((x) => x.dataset.v === v)?.focus(); } else if (e.key === 'Escape' && !e.isComposing && m.aita && m.aita === v) { e.preventDefault(); e.stopPropagation(); m.aita = null; utsusu(); } });
    const migiE = () => { const v = document.activeElement?.dataset.v, s = [...migi.children].find((e) => v && e.dataset.v === v); (s?.querySelector('.gr-eru') ?? s?.querySelector('button') ?? migi.querySelector('.gr-eru') ?? migi.querySelector('button'))?.focus(); };
    hajime().dataset.hajime = ''; utsusu();
    return [atama(mai.length > 1 ? RAN + 'に戻る' : 'キャラシに戻る', SABU, shiraseE(), botan('gr-ao', { textContent: 'できた', data: { testid: 'genri-dekita', f: 'dekita' }, onclick: modoru })), make('div', 'gr-san is-futatsu', {}, yajirushi(make('div', 'gr-waku', { role: 'group', 'aria-label': '軸' }, ue, l.length > 0 && midashi(`${b ? `「${b.name}」` : '今のビルド'}で使える軸`), ...rows.slice(0, l.length), rows.length > l.length && midashi('今は使えない軸'), ...rows.slice(l.length)), '.gr-jikue', { migi: migiE }), migi)];
  }

  const GAMEN = { ichiran, kimari, hitotsu, erabu, yaku, sabu }, kawatta = () => { tojita?.(null); egaku(); };
  junbi().then((s) => { S = s; kawatta(); }).catch((e) => console.warn('[無人バトル] 行動原理を読めない', e));
  if (M === undefined) mitateNo().then((m) => { M = m; mitateru(); kawatta(); });
  return {
    genri: () => hiraku({ kata: 'ichiran' }), yaku: () => hiraku({ kata: 'yaku' }), sabu: () => hiraku({ kata: 'sabu' }), aiteiru: () => !!sec,
    /** カードに出すサブコンセプト。{ l: 選べるか, erabi: 選んだ物の名前, jidou: 今の見立ての名前, bikou: 添える1行 }。読んでいる間は undefined、頭脳が使わない版では null */
    sabukon() { if (M === undefined) return undefined; if (!K.jidou('kaku')) return null; const nai = sabuNai(); return { l: !!M && !!S, erabi: sabuIma().map(sabuNa).join('・'), jidou: jidouIma().map((q) => jikuNa(q.id) + q.kaku.map((k) => `《${kakuNa(k)}》`).join('')).join('・'), bikou: !M ? '軸の一覧を読み込めませんでした。開き直すと選べます' : nai || (mi.v && !mi.v.l.length ? NASHI : '') }; },
    /** 働いている動きの数。まだ読み終わっていなければ null */
    kazu() { if (!S) return null; const o = genri(), hami = hamidasu(o.l); return [...o.l.filter((g) => g.on && !hami.has(g.id)), ...kimariZenbu().filter((x) => !o.off.includes(x.g.id)).map((x) => x.g)].filter((g) => !hatarakanai(g)).length; },
    /** シートの中身が変わった時に呼ぶ */
    egaku() { if (kakichu) return; if (sec && S && eta !== shirushi()) egaku(); if (M && !sec) { clearTimeout(matsu); matsu = setTimeout(() => { if (waku.isConnected && mitateru()) kawatta(); }, 300); } },   // 見立ては、続けて直している間は待って、落ち着いてから1度だけ出し直す
  };
}
