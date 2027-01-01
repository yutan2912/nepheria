// 場に在る物(置かれた場・渦・壁・構成体、近くで番を始めると戻る泉、マスに据えた働き、開けた窓)を、名前で引く。
// 行動原理(genri.js)の「場にあるか」「近くにいるか」「そばに立つ」と、「唱えた効果が残っているか」が使う。
// 場の物は、2か所に分かれて在る。
//   s.placed        置かれた物。誰が置いた物でも見る。置いた本人だけが使える物(《影武者》の構成体のように、本人の効果と結び付いた物)は、自分の分だけ
//   駒の effects    本人に付いた効果で、条件の字 near-cell:x,y:広さ の中にマスが在る物(《湧き水》の水源)。得をするのは本人だけなので、自分に付いた分だけを見る。オーラをマスに据えた物は、誰の物でも見る
// 敵が隠した物は、伏せる層(mask.js)が先に外している。
import { gapOf, sizeOf, isHostile } from './engine.js';
import { nfkc } from './spec.js';

const namae = new Map();
/** 名前を比べるための形。括弧と空きを外し、字の幅をそろえる。先読みで何度も呼ぶので、1度直した名前は覚えておく */
export const na = (v) => { let k = namae.get(v); if (k === undefined) { if (namae.size > 5000) namae.clear(); namae.set(v, k = nfkc(v).replace(/[《》〈〉『』「」【】[\]]/g, '').toLowerCase()); } return k; };

/** 良い状態の名前。規則の表に良い物と書いてある物と、付いた人が得をする物。場面の statusDefs には、後から足された状態しか入っていないので、元からの分はここに持つ(nokoru.js の YOI と、隠密。試す/genri/nokoru/katachi.mjs で比べる) */
export const YOI = new Set('隠密 颶風 鉄の呼吸 無拍子 紙一重 刃止め 磐石 錨 久遠の狙撃 励鋒 煙隠れ ボディ・ワープ 宇宙の蜜酒 魔化 玻璃の匣 号令 預かり 重心 土置き 晶鱗 清書 残像'.split(' '));
/** 場面の状態の表の、良い物の名前。表の鍵は書いたままの名前(全角や大文字も在る)なので、na を通して比べる。表1つにつき1度だけ作る */
const yoiHyou = new WeakMap(), yoiNo = (d) => { let o = yoiHyou.get(d); if (!o) { o = new Set(); for (const k in d) if (d[k]?.polarity === 'beneficial') o.add(na(k)); yoiHyou.set(d, o); } return o; };
/** 名前 k(na を通した字)の状態が、良い物か */
export const yoiJoutai = (s, k) => YOI.has(k) || !!s.statusDefs && yoiNo(s.statusDefs).has(k);

const NEAR = /^near-cell:(-?\d+),(-?\d+):/, yonda = new Map();
/** 条件の字から、置いた所のマスを読む。近くに居る事を見る字でなければ null */
const okiMasu = (t) => { const k = t?.condition; if (typeof k !== 'string') return null; let v = yonda.get(k); if (v === undefined) { const q = NEAR.exec(k); if (yonda.size > 500) yonda.clear(); yonda.set(k, v = q ? { x: +q[1], y: +q[2] } : null); } return v; };
/** 置いた本人の効果と結び付いているか(その物が消えると、本人の効果も消える) */
const hontai = (s, p) => (s.actors[p.ownerId]?.effects ?? []).some((e) => e.note === 'placed:' + p.id);

/** A から見た、場に在る物の全部。名前(置いた呪文の名前でも引ける) → { ue: 上に立てる物のマス, kabe: 上に立てない物(壁と構成体)のマス } */
export function baMono(s, A) {
  const o = new Map(), put = (n1, id, cells, kabe) => { const a = na(n1), b = id ? na(s.spells?.[id]?.name) : ''; for (const n of a === b ? [a] : [a, b]) { if (!n) continue; let q = o.get(n); if (!q) o.set(n, q = { ue: [], kabe: [] }); (kabe ? q.kabe : q.ue).push(...cells); } };
  for (const p of s.placed ?? []) if (p.cells?.length && (p.ownerId === A.id || p.kind !== 'construct' || !hontai(s, p))) put(p.name, p.spellId, p.cells, p.blocks === true || p.kind === 'construct' || p.kind === 'wall');
  for (const e of A.effects ?? []) if (!e.suspended) for (const t of e.triggers ?? []) { const c = okiMasu(t); if (c) { put(e.name, e.sourceSpellId, [c], false); break; } }
  for (const b of Object.values(s.actors)) for (const e of b.effects ?? []) if (e.aura?.anchor?.kind === 'cell' && e.aura.anchor.cell && !e.suspended) put(e.name, e.sourceSpellId, [e.aura.anchor.cell], false);
  for (const w of s.windows?.[A.id] ?? []) if (w.cell) put('窓', null, [w.cell], false);
  return o;
}

const hikidashi = new Map();
/** 駒 b が p に居る時の、マスの並び l までの一番近い距離。先読みは、置き方の同じ場面を何千も見るので、並びが同じなら前に数えた分を使う */
function chikai(l, b, p) {
  let v = Infinity; if (l.length < 4) { for (const c of l) v = Math.min(v, gapOf(b, { pos: c }, p)); return v; }
  let t = l.hyou; if (!t) { let k = ''; for (const c of l) k += c.x + ',' + c.y + ';'; t = hikidashi.get(k); if (!t) { if (hikidashi.size > 400) hikidashi.clear(); hikidashi.set(k, t = new Map()); } l.hyou = t; }
  const k = p.x + ',' + p.y + '/' + sizeOf(b); const w = t.get(k); if (w !== undefined) return w; for (const c of l) v = Math.min(v, gapOf(b, { pos: c }, p)); t.set(k, v); return v;
}
/** 駒 b が p に居る時、物 q から v マス以内(斜めの隣は1マス。0 は、その上)に入っていれば 0、外れていれば、あと何マスか(1より小さい数は返さない)。上に立てない物は、隣に居れば「その上」と数える。q が無ければ null */
export function hazure(q, b, p, v) {
  if (!q) return null; const soto = (d, hiro) => (d <= hiro + 0.05 ? 0 : Math.max(1, d - hiro));
  if (v >= 1) return soto(Math.min(q.ue.length ? chikai(q.ue, b, p) : Infinity, q.kabe.length ? chikai(q.kabe, b, p) : Infinity), Math.max(1.5, v)); return q.ue.length ? soto(chikai(q.ue, b, p), 0) : soto(chikai(q.kabe, b, p), 1.5);
}

/** その呪文が張る障壁の名前(kabe)と、ほかの人に付ける状態の名前(tsuke) */
const nokosu = new WeakMap(), KARA = { kabe: [], tsuke: [] }, fukaku = (v, f) => { if (!v || typeof v !== 'object') return; f(v); for (const x of Object.values(v)) fukaku(x, f); };
const nokosuNo = (d) => { if (!d) return KARA; let v = nokosu.get(d); if (!v) { const k = new Set(), t = new Set(); fukaku([d.effect, d.modes], (e) => { if (e.type === 'barrier') k.add(na(e.name ?? '障壁')); else if (e.type === 'status' && e.id && !/caster|self/.test(String(e.target ?? ''))) t.add(e.id); }); nokosu.set(d, v = k.size || t.size ? { kabe: [...k], tsuke: [...t] } : KARA); } return v; };
/** me が唱えた呪文 ids の効果が、まだどこかに残っているか。駒に付いた効果、置いた物、後で起きるように仕掛けた物を、唱えた人と呪文の印で見る。場から外れている人に付いた分も見る。倒れた人(戦闘不能か死亡)に付いたままの分は、数えない(数えると、立っている別の人へ掛け直す決まりが働かない)。
 *  印では分からない物が2つ在る。障壁には印が残らない。もう付いている状態([帯電]など)に重ねた時は、初めに付けた人の印だけが残る。どちらも、この戦いで1度でも唱えていて(tonaeta: id → はい・いいえ)、
 *  同じ名の、自分の張った障壁が誰かに在る時、その呪文の付ける状態が、悪い物なら敵の誰かに、良い物なら味方の誰かに在る時は、残っていると見る */
export function nokoruKa(s, me, ids, tonaeta) {
  for (const p of s.placed ?? []) if (p.ownerId === me && ids.includes(p.spellId)) return true;
  const A = s.actors[me], kabe = new Set(), warui = new Set(), yoi = new Set(); for (const id of ids) { const l = nokosuNo(s.spells[id]); if (l === KARA || !tonaeta(id)) continue; for (const n of l.kabe) kabe.add(n); for (const n of l.tsuke) (yoiJoutai(s, na(n)) ? yoi : warui).add(na(n)); }
  for (const b of Object.values(s.actors)) {
    if (b.dead || b.incapacitated) continue; const w = isHostile(A, b) ? warui : yoi; for (const e of b.effects ?? []) if (e.sourceId === me && ids.includes(e.sourceSpellId) || w.size && w.has(na(e.name))) return true;
    if (kabe.size) for (const y of b.barriers ?? []) if (y.sourceId === me && y.remaining > 0 && kabe.has(na(y.name))) return true;
  }
  for (const q of s.scheduled ?? []) if (q.ownerId === me && q.sourceName && ids.some((id) => na(s.spells[id]?.name) === na(q.sourceName))) return true; return false;
}
