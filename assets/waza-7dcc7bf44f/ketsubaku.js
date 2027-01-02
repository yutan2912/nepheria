// 試す/enshutsu/utsusu.mjs が、VFX支部の「結縛」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, rng, ground} = yobu("舞台");
const 術 = yobu("部品_術");
const {aura} = yobu("部品_体");
const {impact} = yobu("部品_当たり");
const {brush, arc, spill, link} = yobu("部品_血");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2, floor} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.0, HIT: .34, HITS: [.34, .78, 1.18], stops: [[.37, .08]], light: .95, bloom: .33};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.血; A.cell(5.5, 8.5); C.cell(10.5, 8.5); B.cell(4.2, 6.0); D.cell(13.6, 10.8);
  const P = [...A.cellAt], Q = [...C.cellAt], K = C.k, c0 = [...C.at], a0 = [...A.at], fc = ground(...Q), fa = ground(...P), lq = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, fd = [(Q[0] - P[0]) / lq, (Q[1] - P[1]) / lq], HIT = .34, END = 2.0, BT = [HIT, .78, 1.18], R = rng(14);
  const ve = link(s, {from: [P[0] + fd[0] * .25, P[1] + fd[1] * .25], to: [Q[0] - fd[0] * .22, Q[1] - fd[1] * .22], seed: 4}), br = brush(s, {seed: 5, max: 420}), pa = 術.pool(s, {cell: P, R: 1.6, pal, seed: 6, dark: .25}), pc = 術.pool(s, {cell: Q, R: 1.9, pal, seed: 7, dark: .25}), auA = aura(s, A, pal), auC = aura(s, C, pal), boom = impact(s, {pal, cell: Q, at: c0, dir: fd, fd, T: HIT, pow: .8, n: 0, run: 0, R: 2.2, seed: 20});
  spill(s, 46, 31, {T: HIT, at: c0, spread: 1, v0: 560, up: 150, K});
  const CL = [[A, fa, a0, .02, 1], [C, fc, c0, HIT - .03, -1]].flatMap(([who, f, p, T, sd], w) => Array.from({length: 5}, (_, i) => { const m = (i + .5) / 5 * 2 - 1, g = ground((who === A ? P : Q)[0] + fd[0] * .30 * sd - fd[1] * m * .34, (who === A ? P : Q)[1] + fd[1] * .30 * sd + fd[0] * m * .34); return {w, who, g, p, T: T + .06 * R(), m, e: [(R() - .5) * 30, -14 + 34 * (R() - .5)], b: (R() - .5) * 30, x: i + w * 5, th: 9 + 5 * R()}; }));
  return t => {
    const z = t - HIT, Z = max(0, z), b = z > 0 ? exp(-z * 6) : 0, off = 1 - smooth(seg(t, END - .5, END - .05)); let p = 0, q = 9; BT.forEach((T, i) => { if (t >= T) { q = t - T; p = [1, .8, .7][i] * min(1, q / .025) * exp(-max(0, q - .025) * 6); } });
    const gr = (ve.D + .9) * seg(t, .03, HIT) ** 1.35, X = ve.D * seg(q, 0, .30);
    s.dim(.32 * smooth(seg(t, .02, .2)) * (1 - smooth(seg(t, 1.35, 1.85))), [(a0[0] + c0[0]) / 2, (a0[1] + c0[1]) / 2], hypot(c0[0] - a0[0], c0[1] - a0[1]) * .5 + 230 * K); boom.set(t);
    ve.set(off > 0 ? 1 : 0, {grow: t < HIT ? gr : ve.D + 1, edge: 1 - smooth(seg(z, 0, .12)), base: (.74 + .35 * p + .5 * b) * (1 - .4 * smooth(seg(t, 1.3, END))), out: smooth(seg(t, END - .62, END - .04)), p1: X, p2: ve.D - X, k1: q < .34 ? 1.15 * (1 - smooth(seg(q, .24, .34))) : 0, k2: q < .34 ? 1.15 * (1 - smooth(seg(q, .24, .34))) : 0});
    br.draw(CL.map(o => { const e = smooth(seg(t, o.T, o.T + .16)), d = smooth(seg(t, 1.3 + .05 * o.m, 1.85)); if (e <= 0 || d >= .98) return null; const dx = o.who.at[0] - o.p[0]; return {p: arc(o.g, [o.p[0] + dx + o.e[0] * K, o.p[1] + o.e[1] * K], o.b * K, 12, 0, e), w: m => o.th * 2 * (1.1 - .75 * m) * K, side: o.m > 0 ? 1 : -1, hot: .60 + 1.0 * p, dry: .02 + .95 * d, a: .95, x: o.x}; }));
    pa.set((.45 * smooth(seg(t, 0, .1)) * (z < 0 ? 1 : 0) + .62 * p) * off); pc.set((.60 * p + .5 * b) * off); auA.set(.62 * p * off, 222, 248); auC.set((.68 * p + .3 * b) * off, 226, 252); A.flash = .25 * exp(-t * 8) + .50 * p; C.flash = max(.55 * p, .92 * (z > 0 ? exp(-z * 10) : 0)); const red = .30 * (z > 0 ? 1 : 0) * off; C.tint = [1, 1 - red, 1 - red]; A.tint = [1, 1 - red * .8, 1 - red * .8]; C.px(-fd[0] * 9 * (z > 0 ? exp(-z * 9) * min(1, z / .03) : 0) * K, 0);
  };
}

return { info, build };
};
