// 置く物(oku.js)の、置くマスの選び方。働きごとに分ける。
//   本人がターンの始めに中に居ると得をする物(《湧き水》): 次の自分のターンの始めに立っている見込みの所から、効く広さの内
//   味方が入ると得をする物(《待宵》): 体力の減った味方の、すぐ動ける隣。中に居る間だけ得をする物(煤煙、《旧き印》): 狙われる味方を多く入れる所
//   敵が入ると困る物(渦): 敵がこれから通る、目の前のマス。敵が中に居る間だけ困る物(潮溜まり): 敵が今居る所(moves.js の元の選び方)
//   壁: 敵と、守りたい味方の間。どれでもない物(窓、《影武者》)は、moves.js の元の選び方
// 行動原理で場所を決めた時は、M.okiba(マスの並び → そこへ置いてよいか)に合うマスだけから、同じ見方で選ぶ。
import { okuOf, yoshi } from './oku.js';
import { avgDice } from './spec.js';
import { isUp, isMain, isHostile, gapOf, dist } from './engine.js';

const E9 = 1e-9, kagi = (c) => `${c.x},${c.y}`, tonari = (p, q) => Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) <= 1;
/** c に立った時の、一番近い敵までの距離 */
const chika = (A, hs, c) => { let v = 30; for (const h of hs) v = Math.min(v, gapOf(A, h, c)); return v; };
/** l の中で f が一番小さい物 */
const ichiban = (l, f) => { let b = null, v = Infinity; for (const c of l) { const x = f(c); if (x < v - E9) { v = x; b = c; } } return b; };
/** 角のマスから、置く四角のマス */
const shikaku = (c, n) => { const o = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) o.push({ x: c.x + i, y: c.y + j }); return o; };
/** 本人がターンの始めに近くに居ると得をする物(《湧き水》)なら、その広さ。ほかの物は 0 */
export const izumiR = (d) => { const o = okuOf(d); return o?.toku === 'ji' ? o.r : 0; };
/** 置いた物が場に出来るマス(1マスを選ぶ呪文の分) */
export const okuMasu = (d, c) => c.cells ?? (c.pos ? shikaku(c.pos, okuOf(d)?.hen ?? 1) : []);

/** 行動原理で場所を決めた時(okuTe)は、その呪文だけを持たせた写しで手を並べる。後ろで戦う人か、どこに立ちたいか、足元で得をする呪文を持っているかは、本人を見て決める(写しで見ると、後ろで戦う人まで前で戦う人に見えて、敵の寄りに置いていた) */
const hon = (s, A) => s.actors[A.id] ?? A;
/** 次の自分のターンの始めに、立っている見込みの所。計画の途中(M.yuki が在る時)は、ここから歩ける所のうち居心地の一番良いマス、ほかの時は今居る所 */
function tatsu(M, s, A) {
  if (!M.yuki) return A.pos; let left = 0; try { left = M.m.flow.remainingMove(s, A.id); } catch { /* 読めない時は、もう歩かない */ } const l = left >= 1 ? M.m.flow.reachableCells(s, A.id, false) : []; return l.length ? M.yuki(s, A, [{ x: A.pos.x, y: A.pos.y }, ...l])[0] ?? A.pos : A.pos;
}
/** ターンの始めに近くに居ると得をする物。p(立つ見込みの所)のすぐ近くで、その次に動く先 q へ寄せたマス。広さの端に置くと、1歩ずれただけで外れる */
function izumi(M, s, A, o, hs, cs) {
  if (M.yuki && izumiNo(s, A)?.some((q) => dist(A.pos, q) <= q.r + 3)) return []; // まだ働く水源へ、次のターンまでに戻れる
  const p = tatsu(M, s, A), h = hs.length ? ichiban(hs, (b) => gapOf(A, b, p)) : null, g = h ? Math.max(0.5, dist(p, h.pos)) : 1, mae = !M.ushi.gara(s, A) ? 1 : -1, out = [];
  const saki = (k) => (h ? { x: p.x + k * 2 * o.r * (h.pos.x - p.x) / g, y: p.y + k * 2 * o.r * (h.pos.y - p.y) / g } : p), put = (p1, q) => { const c = ichiban(cs, (c) => (dist(c, p1) <= o.r + E9 ? 0.45 * dist(c, q) + dist(c, p1) : Infinity)); if (c && !out.some((b) => b.x === c.x && b.y === c.y)) out.push(c); };
  put(p, saki(mae)); if (!M.yuki) put(p, saki(-mae)); if (p.x !== A.pos.x || p.y !== A.pos.y) put(A.pos, p); return out; // 後ろで戦う人は下がる方、前で戦う人は寄る方を先に。開戦前は、逆の方も。計画の途中は、動かない時の分も
}
/** 味方が入ると得をする物。自分の分はこれから立つ所、ほかの人の分は敵から遠い方の隣。体力の減った人が居なければ、置かない */
function yasumi(M, s, A, hs, cs) {
  const l = M.allies(s, A).filter(isMain).map((b) => ({ b, v: M.topOf(b) - b.hp.now })).filter((q) => q.v >= 4).sort((p, q) => q.v - p.v), out = [];
  for (const { b } of l.slice(0, 3)) { const p = b.id === A.id ? tatsu(M, s, A) : b.pos, c = ichiban(cs, (c) => (b.id === A.id && c.x === p.x && c.y === p.y ? -99 : tonari(c, b.pos) ? (b.id === A.id ? dist(c, p) : -0.5 * chika(A, hs, c)) : Infinity)); if (c && !out.includes(c)) out.push(c); }
  return out;
}
/** 敵 h が、次のターンに寄って来る見込みの相手 */
const nerau = (M, s, A, h) => ichiban(M.allies(s, A), (b) => gapOf(h, b) + 0.02 * b.hp.now);
/** 敵が入ると困る物。敵の目の前から、寄って来る道の2マスを多く含む所。敵が今居るマスを含むと、入った事にならない */
function michi(M, s, A, o, hs, cs) {
  const out = [], mi = M.allies(s, A); for (const h of hs) {
    const t = nerau(M, s, A, h), g = t ? dist(h.pos, t.pos) : 0; if (!(g > 1.5)) continue; const P = [1, 2].filter((k) => k < g - 0.5).map((k) => kagi({ x: Math.round(h.pos.x + k * (t.pos.x - h.pos.x) / g), y: Math.round(h.pos.y + k * (t.pos.y - h.pos.y) / g) }));
    const c = ichiban(cs, (c) => { const l = shikaku(c, o.hen), n = new Set(l.map(kagi)); if (l.some((q) => gapOf(A, h, q) < 0.5) || mi.some((b) => n.has(kagi(b.pos)))) return Infinity; const v = P.reduce((z, k, i) => z + (n.has(k) ? 2 - 0.5 * i : 0), 0); return v ? -v + 0.05 * dist(c, h.pos) : Infinity; }); if (c && !out.includes(c)) out.push(c);
  } return out;
}
/** 敵 h から守りたい味方。近い人、後ろで戦う人、体力の減った人から。もう h の隣に居る人との間には壁を置けないので、ほかの人が居る時は選ばない(選ぶと、前で殴り合っている人の横や敵の裏に置いて、後ろの人への道が空く) */
export const mamoru = (M, s, A, h) => ichiban(M.allies(s, A).filter(isMain), (b) => gapOf(h, b) - (M.ushi.gara(s, b) ? 3 : 0) - 4 * (1 - b.hp.now / Math.max(1, M.topOf(b))) + (gapOf(h, b) <= 1.5 ? 90 : 0)) ?? A;
/** 壁を置く時に、敵 h の前のどちらへ寄せるか。壁でない物は、元のとおり自分の方 */
export const kabeSaki = (M, s, A, def, h) => (okuOf(def)?.kabe ? mamoru(M, s, A, h).pos : A.pos);
/** 1マスの壁。敵の隣で、守りたい味方への道の上。もう隣まで来ている時は、間に入れられない */
function kabe(M, s, A, hs, cs) { const out = []; for (const h of hs) { const p = mamoru(M, s, A, h).pos; if (dist(h.pos, p) <= 1.5) continue; const c = ichiban(cs, (c) => (gapOf(A, h, c) <= 1.5 ? dist(c, p) : Infinity)); if (c && !out.includes(c)) out.push(c); } return out; }

/** 置いたマスの並び1つの良さ(大きいほど良い)。行動原理で場所を決めた時と、煤煙のように味方を入れる物で使う */
function yosa(M, s, A, o, hs) {
  const noru = o.komaru === 'naka' && ashiba(s, A, o), al = M.allies(s, A), p = o.toku === 'ji' ? tatsu(M, s, A) : null, hetta = al.filter((b) => M.topOf(b) - b.hp.now >= 4), yoru = hetta.length ? hetta : [A];
  return (cells) => {
    const uchi = (b) => cells.some((c) => gapOf(A, b, c) <= Math.max(0.5, o.r + E9)); let z = 0, near = 30; for (const c of cells) near = Math.min(near, chika(A, hs, c));
    if (o.toku === 'mikata' && o.itsu === 'naka') { for (const b of al) if (uchi(b)) z += hs.some((h) => gapOf(b, h) <= 1.5) && !o.r ? 0.3 : M.ushi.gara(s, b) ? 1.5 : 1; for (const h of hs) if (uchi(h)) z += o.komaru ? 0.6 : -2; return z; }
    if (o.toku === 'ji') return -Math.max(0, Math.min(...cells.map((c) => dist(c, p))) - o.r) + 0.02 * near; if (o.toku === 'mikata') return -Math.min(...yoru.map((b) => Math.min(...cells.map((c) => dist(c, b.pos))))) + 0.05 * near;
    if (o.kabe || o.komaru === 'hairu') { let v = 30; for (const h of hs) { const q = o.kabe ? mamoru(M, s, A, h) : nerau(M, s, A, h) ?? A; for (const c of cells) v = Math.min(v, dist(c, h.pos) + dist(c, q.pos) - dist(h.pos, q.pos) + 0.2 * dist(c, h.pos) + (dist(c, h.pos) < 0.5 ? 3 : 0)); } return -v; } // 敵と味方を結ぶ線に近く、敵に近い所
    if (o.komaru) { for (const h of hs) if (uchi(h)) z += 3; for (const b of al) if (uchi(b)) z += noru && b.id === A.id ? 1.5 : -1; } return z - 0.1 * near; // noru: 足元に在ると得をする呪文を持つ人は、敵が入らない時は自分の足元に置く
  };
}
/** 1マスを選んで置く物の、置くマスの候補(cs は選べるマスの全部)。元の選び方のままの物は null */
export function masuErabi(M, s, A, def, hs, cs) {
  const o = okuOf(def), lim = M.okiba; if (!o || !hs.length && !lim) return null; A = hon(s, A); const l = lim ? cs.filter((c) => lim(shikaku(c, o.hen))) : cs;
  let out = o.toku === 'ji' ? izumi(M, s, A, o, hs, l) : o.toku === 'mikata' ? yasumi(M, s, A, hs, l) : o.komaru === 'hairu' ? michi(M, s, A, o, hs, l) : o.kabe ? kabe(M, s, A, hs, l) : null;
  if (lim && !out?.length) { const f = yosa(M, s, A, o, hs), v = new Map(l.map((c) => [c, f(shikaku(c, o.hen))])); out = l.sort((a, b) => v.get(b) - v.get(a) || dist(a, A.pos) - dist(b, A.pos)).slice(0, 2); }
  return out && (out.length || o.toku) ? out.slice(0, 3) : null; // 得をする人が居ない時は、置く手を出さない
}
/** マスの組を選んで置く物(3×3マス、2マスの壁、窓など)の候補。元の選び方のままの物は null。ok はそのマスを選べるか */
export function kumiErabi(M, s, A, def, cp, hs, ok) {
  const o = okuOf(def), lim = M.okiba, n = cp.max; if (!o || cp.kind === 'path' || cp.kind === 'dash' || cp.shape === 'line' || !lim && !(o.toku === 'mikata')) return null; A = hon(s, A);
  const hen = cp.shape === 'square' ? Math.round(Math.sqrt(n)) : 1, L = [], B = s.board, R = 13, f = yosa(M, s, A, o, hs), out = [], has = new Set();
  for (let x = Math.max(0, A.pos.x - R); x <= Math.min(B.cols - 1, A.pos.x + R); x++) for (let y = Math.max(0, A.pos.y - R); y <= Math.min(B.rows - 1, A.pos.y + R); y++) if (ok({ x, y })) L.push({ x, y });
  const aru = new Set(L.map(kagi)), kumi = []; if (hen > 1) { for (const c of L) { const q = shikaku(c, hen); if (q.every((z) => aru.has(kagi(z)))) kumi.push(q); } } else if (n <= 1) for (const c of L) kumi.push([c]);
  else { const l1 = lim ? L.filter((c) => lim([c])) : L, v = new Map(L.map((c) => [c, f([c])])), P = o.bara && lim ? l1 : L; for (const c of l1.slice().sort((a, b) => v.get(b) - v.get(a)).slice(0, 4)) { const q = [c], r = P.filter((z) => z !== c).sort((a, b) => v.get(b) - v.get(a)); while (q.length < n) { const i = r.findIndex((z) => cp.shape !== 'connected' || q.some((w) => Math.abs(w.x - z.x) + Math.abs(w.y - z.y) === 1)); if (i < 0) break; q.push(r.splice(i, 1)[0]); } if (q.length >= cp.min) kumi.push(q); } } // 2マスの壁や窓は、一番良いマスから順に足す
  const l = kumi.filter((q) => !lim || lim(q)).map((cells) => ({ cells, v: f(cells) - 0.02 * dist(cells[0], A.pos) })).filter((q) => lim || q.v > 0.2).sort((a, b) => b.v - a.v);
  for (const { cells } of l) { const k = new Set(cells.map(kagi)), t = Object.values(s.actors).filter((b) => isUp(b) && k.has(kagi(b.pos))), na = t.map((b) => b.id).sort().join() + (t.length ? '' : out.length); if (has.has(na)) continue; has.add(na); out.push({ cells, targets: t.map((b) => b.id), tag: '=' + cells.map(kagi).join('_'), foes: t.filter((b) => isHostile(A, b)).length, me: t.some((b) => b.id === A.id) }); if (out.length >= (lim ? 2 : 3)) break; }
  return out;
}
/** 範囲の真ん中を選ぶ呪文で、行動原理に合う真ん中のマス */
export const mannaka = (M, s, A, def, reach) => { const o = okuOf(def), l = [], B = s.board, no = new Set(B.blocked), R = Math.min(30, reach); if (!M.okiba || !o) return null; for (let x = Math.max(0, Math.ceil(A.pos.x - R)); x <= Math.min(B.cols - 1, A.pos.x + R); x++) for (let y = Math.max(0, Math.ceil(A.pos.y - R)); y <= Math.min(B.rows - 1, A.pos.y + R); y++) { const c = { x, y }; if (dist(c, A.pos) <= R + E9 && !no.has(kagi(c)) && M.okiba([c]) && (!o.aki || !M.m.board.occupantsAt(s, c).length)) l.push(c); } return l; };
const ashi = new WeakMap(), ashimoto = (d) => { let v = ashi.get(d); if (v) return v; v = new Set(); const miru = (e) => { if (e.metric === 'inZone' && e.of === 'caster') v.add(e.zone); for (const k in e) { const x = e[k]; if (x && typeof x === 'object') miru(x); else if (typeof x === 'string') { const q = /linkedZone:([^|]+)/.exec(x); if (q) v.add(q[1]); } } }; miru({ effect: d.effect }); ashi.set(d, v); return v; };
/** その場所が足元に在ると強くなる呪文(潮溜まりなら《リクリース》《シュティリス》)を、本人が持っているか */
const ashiba = (s, A, o) => !!o.na && (hon(s, A).spells ?? []).some((id) => s.spells[id] && ashimoto(s.spells[id]).has(o.na));
/** 中の敵が困る場所を、自分の足元に置いてよいか。足元に在ると強くなる呪文を持つ人だけ。持たない人が置いても、何も起きない */
export const jibunNi = (s, A, def) => { const o = okuOf(def); return o?.komaru !== 'naka' || !o.na || ashiba(s, A, o); };
/** 味方を守りながら敵を弱らせる範囲(《旧き印》)は、敵も一緒に入る所が良い。ほかの物は null */
export const mazeTen = (def, q) => { const o = okuOf(def); return o?.toku === 'mikata' && o.komaru ? q.friends * 10 + q.foes * 6 : null; };

/** 行動原理で場所を決めた呪文 id の手を、lim に合うマスだけで作る */
export function okuTe(M, s, A, id, lim, when) { const z = M.okiba; M.okiba = lim; try { return M.casts(s, { ...A, spells: [id] }, when); } finally { M.okiba = z; } }
/** 同じ事を、装備の能力(窓を開けるなど)で。itemId はその装備 */
export function okuKidou(M, s, A, itemId, lim) { const z = M.okiba; M.okiba = lim; try { return M.activates(s, { ...A, equipment: (A.equipment ?? []).filter((e) => e.item.id === itemId) }); } finally { M.okiba = z; } }

const yomi = new WeakMap(), hiku = (e) => { let v = yomi.get(e); if (v !== undefined) return v; v = null; for (const t of e.triggers ?? []) { const q = t.on === 'turn-start' && /^near-cell:(-?\d+),(-?\d+):(\d+(?:\.\d+)?)/.exec(String(t.condition ?? '')); if (!q) continue; v ??= { x: +q[1], y: +q[2], r: +q[3], mp: 0, re: 0, hp: 0 }; for (const w of t.effect ?? []) { if (w.type === 'mp') v.mp += Number(w.delta) || 0; else if (w.type === 'resist') v.re -= Number(w.delta) || 0; else if (w.type === 'heal') v.hp += avgDice(w.dice); } } yomi.set(e, v); return v; };
/** もう置いてある、ターンの始めに近くに居ると得をする物のうち、次の自分のターンの始めにも働く物。戻り: [{ x, y, r 広さ, mp, re 下がる抵抗, hp }] */
export function izumiNo(s, A) { let o = null; for (const e of A.effects) { if (e.suspended || !e.triggers?.length) continue; const v = hiku(e); if (v && !(e.duration?.type === 'rounds' && e.duration.startRound + e.duration.rounds <= s.round.number + 1)) (o ??= []).push(v); } return o; }
/** 近くに居ると働く物の、置いた所の印。計画が、置いた所だけの違う2つの場面を、同じ場面と見なさないようにする(見なすと、先に並ぶ1つのマスしか読まれない) */
export const ichiJi = (e) => { const v = e.triggers?.length ? hiku(e) : null; return v ? `@${v.x},${v.y}` : ''; };
/** A がそこへ立つと得をするマスの見分けの一覧。ターンの始めに戻る物の広さの内と、入ると体力が戻る物(体力の減っている時だけ)。計画が、行き先の候補に1つずつ足す */
export function yoiMasu(M, s, A) {
  const o = (izumiNo(s, A) ?? []).map((q) => (c) => dist(c, q) <= q.r + E9); if (s.placed?.length && M.topOf(A) - A.hp.now >= 4) for (const p of s.placed) { const w = s.actors[p.ownerId]; if (p.triggers?.length && w && w.side === A.side && p.triggers.some((t) => t.who === 'ally' && /enter/.test(String(t.on)) && yoshi(t.effect) > 0)) o.push((c) => p.cells.some((q) => q.x === c.x && q.y === c.y)); }
  return o;
}
