// 試す/enshutsu/utsusu.mjs が、VFX支部の「白羽の矢」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, rng, ground} = yobu("舞台");
const 術 = yobu("部品_術");
const {aura} = yobu("部品_体");
const {rift, swell} = yobu("部品_居合");
const {impact} = yobu("部品_当たり");
const {cord} = yobu("部品_弦");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.5, HIT: .38, stops: [[.415, .10]], light: .95, bloom: .34};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.灯; A.cell(4.5, 8.5); C.cell(13.0, 8.5); B.cell(3.4, 6.0); D.cell(10.2, 11.4);
  const P = [...A.cellAt], Q = [...C.cellAt], K = C.k, c0 = [...C.at], dist = hypot(Q[0] - P[0], Q[1] - P[1]), far = dist >= 7.95, ti = far ? 0 : mix(.72, .34, seg(dist, 1, 8)), l = hypot(c0[0] - A.at[0], c0[1] - A.at[1]) || 1, e = [(c0[0] - A.at[0]) / l, (c0[1] - A.at[1]) / l], n = [-e[1], e[0]], fd = [(Q[0] - P[0]) / (dist || 1), (Q[1] - P[1]) / (dist || 1)], GO = .14, HIT = .38, END = 1.5, W = min(190, 60 + l * .17) * K, R = rng(71);
  const RAY = Array.from({length: 30}, (_, i) => {const a = i * 2.399963, q = sqrt((i + .6) / 30); return {o: cos(a) * q, v: sin(a) * q, d: R() * .06, w: 11 + 20 * R() ** 1.8, h: .75 + .6 * R(), b: 1.25 + .45 * R(), x0: -.05 - .09 * R()}; }), rays = cord(s, {pal, seed: 1, max: 30 * 20, N: 17}), lance = rift(s, {pal, seed: 2, half: 110 * K}), fl = swell(s, {pal, seed: 3, st: 1}), hand = 術.pool(s, {cell: P, R: 1.4, pal, seed: 4, dark: .2}), lit = 術.pool(s, {cell: Q, R: 2.4, pal, seed: 5, dark: .25}), au = aura(s, C, pal), boom = impact(s, {pal, cell: Q, at: c0, dir: e, fd, T: HIT, pow: far ? 1.25 : .55, n: far ? 230 : 110, spread: far ? .20 : .75, run: far ? 2.6 : 1.2, seed: 20});
  
  const at = (o, m) => { const x = mix(max(0, 1 - m) ** o.b, 1, ti * smooth(seg(m, .2, 1))), y = o.o * W * x, j = mix(o.x0, 1, m); return [mix(A.at[0], c0[0], j) + n[0] * y, mix(A.at[1], c0[1], j) + n[1] * y - o.v * W * .42 * x]; };
  return t => {
    const z = t - HIT, b = z > 0 ? exp(-z * 5) : 0, off = 1 - smooth(seg(t, END - .5, END - .05)), c = smooth(seg(t, 0, GO));
    s.dim(.32 * smooth(seg(t, .02, .2)) * (1 - smooth(seg(t, .72, 1.2))), [(A.at[0] + 2 * c0[0]) / 3, (A.at[1] + 2 * c0[1]) / 3], l * .44 + 190 * K); boom.set(t); hand.set(1.1 * c * exp(-max(0, t - GO) * 9)); A.flash = .6 * c * exp(-max(0, t - GO) * 9); A.px(-e[0] * 6 * c * exp(-max(0, t - GO) * 10), 0);
    rays.draw(RAY.map((o, i) => { const k = (t - GO - o.d) / (HIT - GO - o.d); if (k <= 0) { const c_ = smooth(seg(t, .01 + o.d * .8, .10 + o.d * .4)); return {path: m => at(o, m), from: 0, to: .07 * c_ + .001, w: o.w * .9 * K, a: c_, heat: 1.0 * o.h, head: .5, x: i}; } const h = max(.07, min(1, k ** 1.12)), tl = k < 1 ? max(0, h - .62) : .38 + .62 * smooth(seg(t, HIT, HIT + .10)); return {path: m => at(o, m), from: tl, to: h, w: o.w * K, a: smooth(seg(t, GO + o.d, GO + o.d + .03)), heat: o.h * (1.05 + .8 * h ** 2), head: .85, x: i}; }));
    const L = 300 * blast(max(0, z) + F1, 32), T_ = mix(-70, 190, smooth(seg(z, .10, .36))); lance.draw(far && z > -F1 * .5 && z < .40 ? [{p: [[c0[0] + e[0] * T_ * K, c0[1] + e[1] * T_ * K], [c0[0] + e[0] * L * K, c0[1] + e[1] * L * K]], op: .05 + .16 * exp(-max(0, z) * 12), hot: 2.3 - 1.5 * smooth(seg(z, .05, .36)), a: 1 - smooth(seg(z, .26, .40)), x: 1}] : []);
    fl.draw(t > GO && z < .6 ? [{p: [ground(P[0] + fd[0] * .6, P[1] + fd[1] * .6), ground(Q[0] + fd[0] * (far ? 2.2 : .4), Q[1] + fd[1] * (far ? 2.2 : .4))], w: 190 * K, a: (z < 0 ? .55 * smooth(seg(t, GO, HIT)) : .55 + .4 * b) * (1 - smooth(seg(z, .05, .6))), heat: .8}] : []); lit.set((far ? 1 : .6) * b * off); au.set((far ? 1.2 : .7) * b * off, 236, 264); C.flash = (far ? .97 : .6) * (z > 0 ? exp(-max(0, z - .02) * 9) : 0); C.px(e[0] * (far ? 14 : 5) * (z > 0 ? exp(-z * 8) * min(1, z / .03) : 0) * K, 0);
  };
}

return { info, build };
};
