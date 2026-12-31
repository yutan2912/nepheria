// 建造物(盤に置かれた物のうち、HPがあって壊せる物。石柱、関門、影武者など)を読む所。
// 考え始めた時に、盤に本当に置かれている物だけを数える(hajime)。1つも置かれていない間は kenzou(s) が null を返し、ほかの動きは1つも変わらない。物や人の名前では分けない。
//
// 壊す値打ちは2つだけを数える(どちらも勝ち目の対数)。
//   道 … その物が道を塞いでいて、壊すと近づけるようになる分
//   害 … 持ち主が、その物を起点にして撃てる呪文(《貫く尖塔》のような物)の、この先の分。ほかの攻撃でも同じだけ傷つけられる分は引く
// 同じ物が2つ残っている間は、片方を壊しても、もう片方から撃てるので、1つ目を壊す値打ちは小さくなる。
import { isUp, isHostile, isMain, dist, gapOf } from './engine.js';
import { specOf, avgDice, walk } from './spec.js';
import { spellWorth, armorOf, naguru, bukiOf } from './kit.js';
import { tomaru } from './yokoku.js';

let MOTO = null; // 考え始めた時に、盤にあった物の番号。null の間は絞らない
const aru = (p) => p.hp && p.hp.now > 0 && p.cells?.length;
/** 考え始めるたびに呼ぶ。読みの中で出た物(相手が持っているかもしれない呪文で、置いた事にした石柱など)は数えない。数えると、建造物の無い対戦でも手が変わり、読むのも遅くなる */
export function hajime(s) { MOTO = new Set(); for (const p of s.placed ?? []) if (aru(p)) MOTO.add(p.id); }
/** 今ある、壊せる物。無ければ null */
export function kenzou(s) { const P = s.placed; if (!P || !P.length || MOTO && !MOTO.size) return null; let o = null; for (const p of P) if (aru(p) && (!MOTO || MOTO.has(p.id))) (o ??= []).push(p); return o; }
/** 残っている丈夫さ(0〜1) */
const nokori = (z) => Math.min(1, z.hp.now / Math.max(1, z.hp.max ?? z.hp.now));
/** A が歩く時に、その物が道を塞ぐか */
const fusagu = (s, A, z) => { if (z.blocks) return true; if (!z.barrierAgainst) return false; const O = s.actors[z.ownerId]; return !O || isHostile(O, A); };
/** A が壊してよい物か。味方の物は、道を塞いでいても壊さない */
const teki = (s, A, z) => { const O = s.actors[z.ownerId]; return !O || isHostile(O, A); };
/** 壊す手の的に渡す、駒の形をした物 */
export const mato = (z, p) => { let c = z.cells[0]; for (const q of z.cells) if (dist(q, p) < dist(c, p)) c = q; return { id: z.id, pos: { x: c.x, y: c.y }, size: 'medium' }; };

// ---- 道 ----
const TOI = 24; // 歩いて行けない時の、回り道の長さ
const michiMemo = new Map();
const MINNA = {}; // 建造物が1つも無かった時の道(壁だけの道)を見る時の印
/** 通れないマスの集まり。skip の物は、壊れたとして数えない */
function kabe(s, A, L, skip) {
  const no = new Set(s.board.blocked); for (const z of L) if (z.blocks && (skip === MINNA || z === skip)) for (const c of z.cells) no.delete(`${c.x},${c.y}`);
  if (skip !== MINNA) for (const z of L) if (z !== skip && !z.blocks && fusagu(s, A, z)) for (const c of z.cells) no.add(`${c.x},${c.y}`); return no;
}
/** p から q へまっすぐ歩くと、通れないマスに当たるか */
function ataru(no, p, q) { const n = 4 * Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y)); for (let i = 1; i < n; i++) if (no.has(`${Math.round(p.x + (q.x - p.x) * i / n)},${Math.round(p.y + (q.y - p.y) * i / n)}`)) return true; return false; }
/** A がそこまでまっすぐ歩けるか(石柱などが途中を塞いでいないか)を答える物。壁の表は1度だけ作る */
export function tooreru(s, A) { const L = kenzou(s); if (!L) return () => true; const no = kabe(s, A, L, null); return (q) => !ataru(no, A.pos, q); }
/** q から広げた、各マスまで歩く遠さ(縦横 1、斜め 1.41)。行けないマスは Infinity */
function hiroge(s, no, q) {
  const W = s.board.cols, H = s.board.rows, D = new Float64Array(W * H).fill(Infinity), B = [[]], at = (x, y) => y * W + x; const G = new Uint8Array(W * H); for (const c of no) { const i = c.indexOf(','), x = +c.slice(0, i), y = +c.slice(i + 1); if (x >= 0 && y >= 0 && x < W && y < H) G[at(x, y)] = 1; } D[at(q.x, q.y)] = 0; B[0].push(at(q.x, q.y));
  for (let k = 0; k < B.length; k++) for (const i of B[k] ?? []) {
    const d = D[i]; if (Math.round(d * 5) < k) continue; const x = i % W, y = (i - x) / W;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      if (!dx && !dy) continue; const u = x + dx, v = y + dy; if (u < 0 || v < 0 || u >= W || v >= H) continue; const j = at(u, v); if (G[j] || dx && dy && G[at(u, y)] && G[at(x, v)]) continue;
      const e = d + (dx && dy ? 1.4142 : 1); if (e < D[j] - 1e-9) { D[j] = e; const n = Math.round(e * 5); (B[n] ??= []).push(j); }
    }
  }
  return D;
}
const tooku = (s, no, p) => { const k = `${p.x},${p.y}|${[...no].join(' ')}`; let D = michiMemo.get(k); if (!D) { if (michiMemo.size > 400) michiMemo.clear(); michiMemo.set(k, D = hiroge(s, no, p)); } return D; };
const hachi = (p, q) => { const a = Math.abs(p.x - q.x), b = Math.abs(p.y - q.y); return Math.max(a, b) + 0.4142 * Math.min(a, b); };
/** T の所から広げた遠さ。A がまっすぐ歩いて行ける時は null */
export function ukai(s, A, T, skip = null) {
  const L = kenzou(s); if (!L && !s.board.blocked.length) return null; const no = kabe(s, A, L ?? [], skip); if (!no.size) return null; no.delete(`${T.pos.x},${T.pos.y}`); if (!ataru(no, A.pos, T.pos)) return null;
  return tooku(s, no, T.pos);
}
/** A が T へ歩く時の、回り道の長さ(まっすぐ歩ける時は 0) */
export function mawari(s, A, T, skip = null) { const D = ukai(s, A, T, skip); return D ? Math.min(TOI, Math.max(0, D[A.pos.y * s.board.cols + A.pos.x] - hachi(A.pos, T.pos))) : 0; }

/** 道が塞がれて近づけない事の、一番重い時の損(勝ち目の対数)。近づかないと何もできない者が閉め出された時の分 */
const MICHI = 2.5;
const tozasu = (e) => Math.min(1, e / 15);
/** 何も壊さずに歩いて行ける所(12マスまで)のうち、相手に一番近い所からの遠さ */
function koko(s, A, L, foes) { const W = s.board.cols, D = tooku(s, kabe(s, A, L, null), A.pos); let b = Infinity; for (let i = 0; i < D.length; i++) if (D[i] <= 12) { const c = { x: i % W, y: Math.floor(i / W) }; for (const g of foes) b = Math.min(b, gapOf(A, g, c)); } return b; }
/** 歩いて近づかないと出せない火力の割合(0〜1)。near の遠さから同じだけ撃てる者は 0 で、道が塞がれても困らない */
function tarinai(A, t, near) { const mp = Math.max(A.mp.now, A.mp.max); let here = 0, all = 0; for (const w of t) { if (w.mp > mp) continue; // MPは戻せるので、今の残りでは見ない(残りで見ると、壊しかけてやめるのを繰り返す)
  const v = w.dmg * w.hit; if (v > all) all = v; if (v > here && w.range + 0.45 >= near) here = v; } return all > 0 ? 1 - here / all : 0; }
/** 一番近い相手までの、道の様子。e: 建造物のせいで増えた回り道(元からある壁の分は数えない)、z: 壊すと一番開く物、e1: それを壊した時の回り道。建造物に塞がれていない時は null */
export function michi(s, A, foes) {
  const L = kenzou(s); if (!L) return null; let b = null, bt = Infinity; for (const g of foes) { const n = gapOf(A, g), e = n > 1.5 ? mawari(s, A, g) : 0; if (n + e < bt) { bt = n + e; b = { g, near: n, e, e1: e, z: null }; } }
  if (!b || b.e < 1.5) return null; const moto = Math.min(...foes.map((g) => gapOf(A, g) + mawari(s, A, g, MINNA))) - b.near; if (b.e - moto < 1.5) return null;
  for (const z of L) if (fusagu(s, A, z) && teki(s, A, z)) for (const g of foes) { const e = Math.max(moto, gapOf(A, g) + mawari(s, A, g, z) - b.near); if (e < b.e1 - 0.5) { b.e1 = e; b.z = z; } }
  if (!b.z) { let v = Infinity; for (const z of L) if (fusagu(s, A, z) && teki(s, A, z)) { const p = mato(z, A.pos).pos, w = dist(p, A.pos) + dist(p, b.g.pos); if (w < v) { v = w; b.z = z; b.e1 = b.e - 0.5 * (b.e - moto); } } } // 2つ以上が重なって塞いでいる時は、通り道に近い物から壊す。1つだけでは開かないので、半分に数える
  b.e -= Math.max(0, moto); b.e1 -= Math.max(0, moto);
  return b;
}

// ---- 害 ----
const kiMemo = new WeakMap();
/** 自分の建造物を起点にして撃つ呪文の、1回のダメージ(装甲を引く前)。そういう呪文でなければ 0 */
const kiten = (m, d) => { let v = kiMemo.get(d); if (v === undefined) { v = 0; if (specOf(m, d).anchor) walk(m.spellG7.stepsOf(d), (e) => { if (e.type === 'spireStrike' || e.type === 'damage') v = Math.max(v, avgDice(e.dice ?? e.damage)); }); kiMemo.set(d, v); } return v; };
/** 持ち主ごとの、建造物から得ている分。{ O, I: 全部でいくらか, L: [{z, q}] q はその物が役に立つ見込み } */
export function gai(m, s, L, table) {
  const out = []; for (const O of new Set(L.map((z) => s.actors[z.ownerId]))) {
    if (!isUp(O) || O.castLockRounds > 0) continue; let sp = null, dmg = 0; for (const id of O.spells ?? []) { const d = s.spells[id], v = d ? kiten(m, d) : 0; if (v > dmg && specOf(m, d).mp <= O.mp.now) { dmg = v; sp = specOf(m, d); } }
    if (!sp) continue; const hs = Object.values(s.actors).filter((b) => isUp(b) && isHostile(O, b) && !b.noTurnTarget); if (!hs.length) continue;
    const own = L.filter((z) => z.ownerId === O.id).map((z) => { let near = Infinity, T = null; for (const h of hs) { const d = dist(z.cells[0], h.pos); if (d < near) { near = d; T = h; } } const far = dist(O.pos, z.cells[0]); return { z, T, q: 0.8 * (0.3 + 0.7 * nokori(z)) * (near <= sp.anchor.targetWithin + 0.05 ? 1 : near <= sp.anchor.targetWithin + 4 ? 0.5 : 0.15) * (far <= sp.anchor.range + 0.05 ? 1 : far <= sp.anchor.range + 4 ? 0.7 : 0.3) }; });
    const T = own.reduce((a, b) => (b.q > a.q ? b : a)).T, net = (d, p, magic) => Math.max(0.25 * d, d - Math.max(0, armorOf(m, s, T, magic) - p)); let alt = 0; for (const o of table(O)) if (o.act && o.mp <= O.mp.now) alt = Math.max(alt, net(o.dmg, o.pierce ?? 0, o.magic) * o.hit);
    const d = net(dmg, 0, true), plus = Math.max(0.3 * d, d - 0.7 * alt), n = Math.min(2.5, O.mp.now / Math.max(1, sp.mp)); out.push({ O, I: 1.9 * Math.min(1.2, plus / Math.max(3, T.hp.now)) * n, L: own });
  }
  return out;
}
const matome = (L, skip = null) => { let p = 1; for (const x of L) if (x.z !== skip) p *= 1 - x.q; return (1 - p) / 0.8; };
/** 壊す手を1回打った後に、どれだけ進んだか(0〜1)。全部壊した時に、合わせて 1 になる。hp0: 読み始めた時の残り */
export function susumi(s, n, id, hp0) { const a = s.placed?.find((z) => z.id === id), b = n.placed?.find((z) => z.id === id), x = a?.hp?.now ?? 0, y = Math.max(0, b?.hp?.now ?? 0); return x > 0 ? 0.7 * Math.max(0, x - y) / Math.max(1, hp0) + (y <= 0 ? 0.3 : 0) : 0; }

/** A から見た、壊す値打ちのある物。値打ちの大きい順に [{ z, v }] */
export function neuchi(m, s, A, foes, table) {
  const L = kenzou(s); if (!L || !foes.length) return []; const v = new Map();
  for (const g of gai(m, s, L, table)) { if (!isHostile(g.O, A)) continue; const all = matome(g.L); for (const x of g.L) v.set(x.z, g.I * (all - matome(g.L, x.z))); }
  const r = michi(s, A, foes); if (r?.z) { let n = 0; for (const a of Object.values(s.actors)) if (a.side === A.side && isMain(a) && isUp(a)) n++; v.set(r.z, (v.get(r.z) ?? 0) + MICHI * tarinai(A, table(A), koko(s, A, L, foes)) * (tozasu(r.e) - tozasu(r.e1)) / Math.max(1, n)); }
  return [...v].map(([z, x]) => ({ z, v: x })).filter((o) => o.v > 0.02).sort((a, b) => b.v - a.v);
}

// ---- 壊す手 ----
/** A が z を壊す手。戻りは [{ c: 手, r: 1回でどれだけ壊れるか(0〜1) }]。far: 今は届かない武器の手も、届く距離を付けて出す */
export function kowasuTe(mv, s, A, z, { calm = false, far = false } = {}) {
  const m = mv.m, P = m.placedTarget, out = []; if (A.casting || !P) return out; let arm = z.armor ?? 0; try { const a = P.placedEffectiveArmor?.(s, z); if (typeof a === 'number') arm = a; } catch { /* 読めない時は書いてある装甲で見る */ }
  const put = (c, dmg, hit, range) => { const r = hit * Math.min(1, Math.max(0, dmg - arm) / z.hp.now); if (r > 0) out.push({ c: { ...c, kz: z.id }, r, range }); };
  if (mv.canAttackNow(A)) for (const w of bukiOf(m, s, A)) {
    if (tomaru(A, w)) continue; const x = naguru(m, s, A, w), kind = w.kind === 'magic' ? 'melee' : w.kind, range = kind === 'melee' ? Math.max(1.5, w.range) : w.range; let no; try { no = P.placedTargetProblem(s, A.id, z.id, { spec: { attackerId: A.id, targetId: z.id, kind, weaponId: w.id, skill: w.skill, damageDice: w.damageDice, pierce: w.pierce } }); } catch { no = true; } if (no && !far) continue;
    put({ key: `atk:${w.id}:${z.id}`, t: 'atk', a: A.id, weaponId: w.id, target: z.id }, x.dmg * (w.unique?.structureMult ?? 1) + (w.pierce === 'all' ? arm : Math.min(arm, Number(w.pierce) || 0)), x.hit, no ? range : 0);
  }
  if (!calm) for (const id of A.spells ?? []) {
    const d = s.spells[id]; if (!d) continue; const sp = specOf(m, d); if (!sp.harmful || sp.interruptOnly || sp.counter || sp.reaction || sp.modes.length || sp.usesX || sp.cellsPick || sp.needsCell || sp.anchor || sp.shed || sp.count > 1 || sp.area || sp.allocationTotal || sp.mp > A.mp.now) continue;
    let ok = false; try { ok = m.spellTarget.spellAcceptsPlaced(d) && m.spell.castBlocker(s, A.id, id, {}) === null && m.spellTarget.placedSpellTargetProblem(s, A.id, z.id, d, {}) === null; } catch { ok = false; } if (!ok) continue;
    const w = spellWorth(m, d); let dmg = w.dmg; walk(m.spellG7.stepsOf(d), (e) => { if (e.type === 'damageObstacle') dmg = Math.max(dmg, avgDice(e.dice)); }); put({ key: `c:${id}:${z.id}`, t: 'cast', a: A.id, spellId: id, targets: [z.id] }, dmg + Math.min(arm, w.pierce ?? 0), 1, 0);
  }
  return out.sort((a, b) => b.r - a.r);
}
