// 味方に出せる、ほかの参加者のPC。提出されたキャラシから、戦うのに要る所だけを抜いた写しを使う。
//   控え      サイトに同梱の ../nakama/(味方の札/作る.mjs が作る)。絵はここにしか無い。公開の許可がまだの時などは空で、味方は荷物のNPCだけになる
//   サーバー  提出が変わるたびに記録のサーバーへ届く、新しい写し(utsushi.js が送る)。始める画面だけが読む。選んだ人の分は、部屋ごとに端末へ置き、裏の頁(外と話せない)はそこから読む
// サーバーにつながらない時は、控えだけで今までどおり遊べる
import { JIBUN, readUtsushi, writeUtsushi } from './heya.js';
import { eWo, eNo, hex, kana, shirushi, npcKensa, tsureKagi } from './usumeru.js';
import * as genri from '../atama/genri-kotoba.js';
import * as jiku from '../atama/sabukon.js';

const HERE = new URL('../nakama/', import.meta.url), at = (f) => (f ? new URL(f, HERE).href : null), MATSU = 1500;   // MATSU: サーバーの答えを待つ長さ。読み始めた時から数える(台帳の答えを待つ間も進むので、待ちが足し合わない)
let list = null, dame = [];
/** NPC設定(役職とNPC設定.md)を、今の形にそろえる。サーバー、同梱の控え、部屋に置いた写しの、どれを読む時も通す。知らない条件や行動の原理、知らない軸や核、前の版が付けていた動きのメモは、ここで落ちる */
export const npcNo = (v) => npcKensa(v, genri, jiku);
/** 控えの並び。[{ id, name, e: 絵の在りか(無ければ null), kao: 顔の場所, moto: 元の絵の印, npc: NPC設定, at: いつの構成か }] */
export async function ichiran() {
  if (list) return list;
  try { const r = await fetch(at('ichiran.json')); if (r.status === 404) return (list = []); if (!r.ok) throw new Error(r.status); const j = await r.json(); dame = j?.dasanai ?? []; return (list = (j?.v === 1 && Array.isArray(j.list) ? j.list : []).map((x) => ({ ...x, e: at(x.e), npc: npcNo(x.npc) }))); } catch (e) { console.warn('[無人バトル] 味方の札を読めない', e); return []; } // 読めなかった時は、次に呼ばれた時にもう一度読む
}
/** 元の絵の印が同じ札。名前を変えた人の絵を借りるのに使う */
export const onajiE = (l, moto) => (moto ? l.find((x) => x.moto === moto || x.moto2 === moto) : null) ?? null;

// ---------------------------------------------------------------- サーバーの写し
let saba = null, hajimeta = 0, tsureIma = [];               // tsureIma: 運営が直したNPCの味方の写し
/** 1つの頁で1度だけ読む。読めなければ null */
export const saki = () => (saba ??= globalThis.__nativeLocalStorage ? Promise.resolve(null) : (async () => {
  hajimeta = performance.now(); try {
    const { KIROKU } = await import('../basho.js'); if (!KIROKU) return null; const j = await (await fetch(KIROKU + '/utsushi', { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(10000) })).json();
    if (!j?.ok || j.v !== 1 || !Array.isArray(j.l)) throw new Error(j?.wake ?? '答えの形が違う'); tsureIma = Array.isArray(j.tsure) ? j.tsure.filter((x) => typeof x?.xml === 'string' && typeof x.k === 'string') : []; return j;
  } catch (e) { console.warn('[無人バトル] 味方の新しい構成を読めない。控えを使う', e); return null; }
})());
/** サーバーの今の並びを、写しを抜いて軽く読む。[{ id, name, at, npc }]。npc はサーバーに在るまま。読めなければ null */
async function karuiNama() {
  try { const { KIROKU } = await import('../basho.js'); if (!KIROKU) return null; const j = await (await fetch(KIROKU + '/utsushi?karui=1', { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) })).json(); return j?.ok && Array.isArray(j.l) ? j.l : null; } catch { return null; }
}
/** 上の並びの npc を、今の形にそろえた物 */
export const karui = async () => (await karuiNama())?.map((x) => ({ ...x, npc: npcNo(x.npc) })) ?? null;
const onajiNarabi = (a, b) => a.length === b.length && a.every((x) => b.some((y) => y.id === x.id && y.name === x.name && y.at === x.at && JSON.stringify(y.npc) === JSON.stringify(x.npc)));
/** 前に読んだ後に、誰かが構成や設定を変えていたら読み直す。kanarazu: 変わったかを見ずに読み直す。読み直したら true */
export async function yominaosu(kanarazu = false) {
  if (!saba) return false; const mae = saba, j = await mae, l = await karuiNama(); if (!l || saba !== mae || !kanarazu && j && onajiNarabi(j.l, l)) return false;
  saba = null; if (await saki()) return true; saba = mae; return false;
}
/** その部屋に連れていく味方(ids)の写しを、今サーバーに在る物にする。盤に駒を置く前に呼ぶ。答えが遅い時は、選んだ時の物のまま進む */
export async function ima(room, ids, ms = 2000) {
  const j = await Promise.race([saki(), new Promise((r) => setTimeout(r, ms, null))]); if (!j) return; const mae = readUtsushi(room), l = (await awaseru(await ichiran(), j)).filter((x) => x.xml && ids.includes(x.id) && x.at >= (mae[x.id]?.at ?? 0));
  if (l.length || tsureIma.length) oku(room, [...Object.entries(mae).filter(([id]) => !l.some((x) => x.id === id)).map(([id, u]) => ({ id, ...u })), ...l]);
}
/** 控えの並びに、サーバーの写しを重ねる。同じ人は新しい方を使う。共有をやめた人は外す。控えに無い人は後ろに足す(絵は、同じ絵の控えがあれば借りる) */
export async function awaseru(l, j) {
  if (!j) return l; const shin = new Map(), hito = async (n) => (await hex('hito/' + kana(n))).slice(0, 16);
  for (const s of j.l.filter((s) => typeof s?.xml === 'string' && typeof s.name === 'string' && s.name).sort((a, b) => b.at - a.at)) if (!shin.has(kana(s.name)) && !dame.includes(await shirushi(s.name))) shin.set(kana(s.name), { ...s, npc: npcNo(s.npc) });
  const out = [], nashi = [...shin.values()].filter((s) => !l.some((x) => kana(x.name) === kana(s.name)));
  for (const x of l) {
    const s = shin.get(kana(x.name)); if (s) out.push(s.at > (x.at ?? 0) ? { ...x, name: s.name, at: s.at, npc: s.npc, xml: s.xml, moto: x.moto } : x);
    else if (!j.hiita?.includes(await hito(x.name)) && !nashi.some((s) => s.moto && onajiE([x], s.moto))) out.push(x);   // 後ろの条件は、名前を変えた人の前の札
  }
  for (const s of nashi) { const b = onajiE(l, s.moto); out.push({ id: s.id, name: s.name, e: b?.e ?? null, kao: b?.kao ?? null, moto: s.moto, npc: s.npc, at: s.at, xml: s.xml }); }
  return out;
}
/** 自分が提出したPCを除いた並び。味方に出せるのは、ほかの参加者のPCだけ。自分のキャラと同じ名前の札を外す。サーバーの答えは少しだけ待つ */
export async function hoka(jibun = []) { const na = new Set(jibun.map(kana)), [l, j] = await Promise.all([ichiran(), Promise.race([saki(), new Promise((r) => setTimeout(r, Math.max(0, hajimeta + MATSU - performance.now()), null))])]); return (await awaseru(l, j)).filter((x) => !na.has(kana(x.name))); }
/** 選んだ人のうち、サーバーの写しで出す人の分を、その部屋の物として端末に置く。置けなければ例外 */
export function oku(room, l) { const o = Object.fromEntries([...tsureIma.map((x) => ({ ...x, id: 'tsure:' + x.k })), ...l.filter((x) => x?.xml && !tsureIma.some((t) => x.id === 'tsure:' + t.k))].map(({ id, name, at, npc, moto, xml }) => [id, { name, at, npc, moto, xml }])); if (Object.keys(o).length) writeUtsushi(o, room); }

// ---------------------------------------------------------------- 絵と札
/** 同じ名前のPCの札。自分のシートに絵が無い時に、立ち絵だけ借りる。無ければ null */
export const onaji = async (name) => (await ichiran()).find((x) => x.e && kana(x.name) === kana(name)) ?? null;
/** その絵の、目で測った顔の場所 [左右, 上下, 頭の高さ]。hash は絵の中身の印。知らない絵なら null */
export const kaoOf = async (hash) => (hash ? (await ichiran()).find((x) => [x.moto, x.moto2].some((m) => m && hash.startsWith(m)))?.kao ?? null : null);
/** その番号の札が、この部屋で使えるか。サーバーに聞かずに、控えと、部屋に置いた写しだけで決める */
export const aruka = async (id) => !!readUtsushi()[id] || (await ichiran()).some((x) => x.id === id);
/** 自分の写し(seki/utsushi.js の jibunNo)を、その部屋の物として端末に置く。置けなければ例外 */
export const okuJibun = (room, u) => writeUtsushi({ ...readUtsushi(room), [JIBUN]: { name: u.name, at: Date.now(), npc: u.npc, moto: u.moto, xml: u.xml } }, room);
/** 自分の写し。絵は端末にしか無いので、表の頁に渡してもらう(eNoMoto。シートに絵が無い人は、同じ名前の札の絵)。アプリは絵を中身の印で呼ぶので、シートの欄も、渡された絵の印に合わせる */
async function jibunFuda(eNoMoto) {
  const u = readUtsushi()[JIBUN]; if (!u) return null; const o = { id: JIBUN, name: u.name, at: u.at, npc: npcNo(u.npc), xml: u.xml, blob: null };
  try { const b = await eNoMoto?.(); if (!b) return o; const m = await b.arrayBuffer(); return { ...o, xml: eWo(u.xml, await hex(m)), blob: new Blob([m], { type: b.type }) }; } catch (e) { console.warn('[抽出戦闘] 自分の駒の絵を付けられない', e); return o; }   // 絵が無くても戦える。別の頁の Blob は、そのままだと絵として受け取ってもらえないので作り直す
}
/** NPCの味方(カインなど)のシートと絵。a は相手の表(gamen/aite.js)の allies の1件。シートは同梱の ../tsure/ の物 */
export async function tsureFuda(a) {
  const r = await fetch(new URL('../tsure/' + a.fuda, import.meta.url)); if (!r.ok) throw new Error('味方の札が無い: ' + a.id);
  let blob = null; try { const q = await fetch(new URL('../ba/e/' + a.e, import.meta.url)); if (q.ok) blob = await q.blob(); } catch { /* 絵が無くても戦える */ }
  const o = { id: a.id, name: a.name, npc: npcNo(a.npc), xml: await r.text(), blob }, k = await tsureKagi(a.id), u = tsureIma.find((x) => x.k === k) ?? readUtsushi()['tsure:' + k]; if (!u) return o;
  // 運営が直した写し。役職を選んでいなければ、相手の表の役職のまま
  try { const npc = npcNo(u.npc); return { ...o, at: u.at, npc: npc.yaku ? npc : { ...npc, yaku: o.npc.yaku }, xml: eWo(u.xml, blob ? await hex(await blob.arrayBuffer()) : '') }; } catch (e) { console.warn('[抽出戦闘] 直したNPCの札が読めない。同梱の札を使う', e); return o; }
}
/** 1人分のシートと絵。部屋に置いた写しがあればそれを、無ければ控えを使う。どちらも無ければ null。eNoMoto: 自分の絵を返す関数(自分の写しの時だけ使う) */
export async function fuda(id, eNoMoto = null) {
  if (id === JIBUN) return jibunFuda(eNoMoto);
  const l = await ichiran(), u = readUtsushi()[id], x = l.find((y) => y.id === id) ?? onajiE(l, u?.moto); if (!x && !u) return null;
  let xml = null, blob = null; if (x) { const r = await fetch(at(x.id + '.xml')); if (r.ok) xml = await r.text(); else if (!u) throw new Error('味方の札が無い: ' + id); }
  if (x?.e) try { const q = await fetch(x.e); if (q.ok) blob = await q.blob(); } catch { /* 絵が無くても戦える */ }
  // 本体は絵を中身の印で呼ぶ。サーバーの写しの印は元の絵の物なので、手元にある控えの絵の印に替える
  if (u) try { return { ...x, id, name: u.name, at: u.at, npc: npcNo(u.npc), xml: eWo(u.xml, xml && blob ? eNo(xml) : ''), blob }; } catch (e) { if (!xml) throw e; console.warn('[無人バトル] 味方の新しい構成が読めない。控えを使う', e); }
  return { ...x, xml, blob };
}
