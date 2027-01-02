// 試す/enshutsu/utsusu.mjs が、VFX支部の「クラボ」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, blast, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {aura, gather} = yobu("部品_体");
const {rift} = yobu("部品_居合");
const {impact, flight} = yobu("部品_当たり");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.6, HIT: .22, stops: [[.255, .08]], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(5.5, 8.5); C.cell(10.5, 8.5); B.cell(4.2, 6.1); D.cell(13.4, 10.6);
  const pal = PAL.付与, GO = .13, HIT = .22, END = 1.6, P = [...A.cellAt], Q = [...C.cellAt], K = C.k, c0 = [...C.at], l = hypot(c0[0] - A.at[0], c0[1] - A.at[1]) || 1, d = [(c0[0] - A.at[0]) / l, (c0[1] - A.at[1]) / l], n = [-d[1], d[0]], lq = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, fd = [(Q[0] - P[0]) / lq, (Q[1] - P[1]) / lq], BT = [0, .17, .36];
  const bolt = flight(s, {pal, seed: 1, half: 120 * K}), nail = rift(s, {pal, seed: 2, half: 90 * K}), boom = impact(s, {pal, cell: Q, at: c0, dir: d, fd, T: HIT, pow: 1.05, n: 210, spread: .42, run: 2.0, seed: 20}), rip = BT.map((_, i) => 術.warpGrid(s, {cell: Q, R: 3.0, pal, edge: pal.core, seed: 3 + i})), lit = 術.pool(s, {cell: Q, R: 2.4, pal, seed: 7, dark: .25}), au = aura(s, C, pal), mine = 術.pool(s, {cell: P, R: 1.3, pal, seed: 8, dark: .2});
  gather(s, A, {pal, seed: 10, n: 120, T1: GO, R: 1.3, h: 46});
  火.motes(s, 200, 11, r => { const a = r() * TAU, q = .25 + 1.3 * r(), b = (r() * 3) | 0, t0 = HIT + BT[b] + .05 * q, h = (16 + 46 * r()) * (1 - .22 * b), m = .16 + .12 * r(), z = 2.2 + 3.8 * r() ** 2, [x, y] = ground(Q[0] + cos(a) * q, Q[1] + sin(a) * q); return t => { const j = (t - t0) / m; if (j <= 0 || j >= 1) return null; return {x: x + 2 * sin(t * 90 + a), y: y - 4 * h * j * (1 - j) * K, size: z, stretch: 1.2, hot: .9 - .4 * j, gain: 1.8 * (1 - j * j)}; }; }, {pal});
  return t => {
    const z = t - HIT, Z = max(0, z), off = 1 - smooth(seg(t, END - .5, END - .05)), c = smooth(seg(t, 0, GO)), beat = z > 0 ? max(...BT.map((T, i) => z > T ? exp(-(z - T) * 10) * (1 - .22 * i) : 0)) : 0, am = z > 0 ? exp(-z * 2.6) : 0;
    s.dim(.32 * smooth(seg(t, .02, .2)) * (1 - smooth(seg(t, .75, 1.35))), [(A.at[0] + 2 * c0[0]) / 3, (A.at[1] + 2 * c0[1]) / 3], l * .42 + 220 * K); boom.set(t); mine.set(.9 * c * exp(-max(0, t - GO) * 8)); A.flash = .5 * c * exp(-max(0, t - GO) * 8);
    bolt.draw(t, {a: [A.at[0] + d[0] * 20, A.at[1] + d[1] * 20 - 4], b: c0, T0: GO, T1: HIT, op: .10, hot: 1.7, tail: .5, fade: .10});
    const w = 6.5 * am * sin(t * 210) * K, sh = [n[0] * w, n[1] * w]; nail.draw(z > 0 ? [-1, 0, 1].map(i => ({p: [[c0[0] - d[0] * 104 * K + sh[0] * (1.5 + i), c0[1] - d[1] * 104 * K + sh[1] * (1.5 + i)], [c0[0] + d[0] * 26 * K, c0[1] + d[1] * 26 * K]], op: i ? .02 : .07 + .05 * beat, hot: .7 + 1.1 * beat, a: (i ? .45 * am : 1) * off, x: 2 + i})) : []);
    BT.forEach((T, i) => { const q = z - T; rip[i].set({k: q > 0 ? (1.3 - .25 * i) * exp(-q * 3.4) : 0, amt: q > 0 ? .13 * exp(-q * 5) : 0, tw: 0, sz: .7, in_: .0, rg: q > 0 ? .3 + 2.7 * blast(q, 3.6) : -1, rk: q > 0 ? 1.5 * exp(-q * 3.2) : 0}); });
    lit.set((z > 0 ? .30 * am + .75 * beat : 0) * off); au.set((z > 0 ? .35 * am + .9 * beat : 0) * off, 234, 262); C.flash = .75 * beat; C.px(z > 0 ? (8 * am * sin(t * 190) + d[0] * 8 * exp(-z * 9)) * K : 0, z > 0 ? 2.5 * am * sin(t * 230) * K : 0);
  };
}

return { info, build };
};
