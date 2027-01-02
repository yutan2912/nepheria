// 試す/enshutsu/utsusu.mjs が、VFX支部の「柘榴の殻」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, ground} = yobu("舞台");
const 術 = yobu("部品_術");
const {aura} = yobu("部品_体");
const {swell} = yobu("部品_居合");
const {impact, flight} = yobu("部品_当たり");
const {brush, spill, stain, grains, seeds, spray} = yobu("部品_血");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2, floor} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.75, HIT: .34, HITS: [.34, .54], stops: [[.36, .09], [.56, .06]], light: .95, bloom: .33};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.血, warm = PAL.狙い; A.cell(6.5, 8.5); C.cell(11.0, 7.9); B.cell(4.4, 6.2); D.cell(12.6, 11.0);
  const P = [...A.cellAt], Q = [...C.cellAt], K = A.k, KC = C.k, a0 = [...A.at], c0 = [...C.at], l = hypot(c0[0] - a0[0], c0[1] - a0[1]) || 1, v = [(c0[0] - a0[0]) / l, (c0[1] - a0[1]) / l], lq = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, fd = [(Q[0] - P[0]) / lq, (Q[1] - P[1]) / lq], HIT = .34, OUT = .43, H2 = .54, END = 1.75, f0 = ground(...P), hp = [a0[0] + v[0] * 78 * K, a0[1] + v[1] * 78 * K];
  const sh = grains(s, {seed: 2, den: 4.3}), atk = flight(s, {pal: warm, seed: 1, half: 44 * K}), back = flight(s, {pal, seed: 2, half: 90 * K}), fl = swell(s, {pal, seed: 3, st: 1}), pa = 術.pool(s, {cell: P, R: 2.0, pal, seed: 4, dark: .3}), pc = 術.pool(s, {cell: Q, R: 1.9, pal, seed: 5, dark: .25}), auC = aura(s, C, pal), st = stain(s, {cell: Q, R: 1.7, seed: 6, dir: fd}), ring = 術.warpGrid(s, {cell: P, R: 2.4, pal, edge: pal.core, seed: 7}), boom = impact(s, {pal, cell: Q, at: c0, dir: v, fd, T: H2, pow: .95, n: 0, run: 1.5, R: 2.4, seed: 20});
  seeds(s, 56, 30, r => { const o = (r() - .5) * 74, f = r() * TAU, d = .035 * r(), T = .085 + .03 * r(), z = (10 + 13 * r()) * K, ov = 30 + 110 * r() ** 2, lf = .16 + .16 * r(); return t => { const q = t - OUT - d; if (q <= 0) { const w = t - HIT; return w > .02 ? {x: hp[0] - v[1] * o * K - v[0] * abs(o) * .30 * K + 5 * v[0] * seg(w, .02, .08) * K, y: hp[1] + v[0] * o * K - v[1] * abs(o) * .30 * K, size: z, stretch: 1, spin: f, hot: .9, a: smooth(seg(w, .02, .05))} : null; } const j = q / T; if (j < 1) { const m = j ** 1.15, sp = 1 - .45 * m; return {x: mix(hp[0], c0[0], m) - v[1] * o * sp * K, y: mix(hp[1], c0[1], m) + v[0] * o * sp * K, size: z, stretch: 1.9, hot: 1.0, a: 1}; } const u = q - T; if (u > lf) return null; return {x: c0[0] - v[1] * o * .55 * K + v[0] * ov * blast(u, 9) * K, y: c0[1] + v[0] * o * .55 * K + v[1] * ov * blast(u, 9) * K + 420 * u * u * K, size: z * .8, stretch: 1.4, hot: .8 * exp(-u * 12), a: 1 - smooth(seg(u, lf * .5, lf))}; }; });
  seeds(s, 84, 31, r => { const a = atan2(v[1], v[0]) + (r() - .5) * 2.6, rr = 62 + 44 * r(), x = a0[0] + cos(a) * rr * K, y = a0[1] - 2 * K + sin(a) * rr * K, t0 = 1.02 + .42 * (.5 + .5 * sin(a) * rr / 84) * r() + .08 * r(), fy = f0[1] + (r() - .3) * 26 * K, z = (8 + 10 * r()) * K, f = r() * TAU; return t => { const q = t - t0, yy = y + 640 * q * q * K; return q <= 0 || yy > fy ? null : {x: x + cos(a) * 14 * q * K, y: yy, size: z, stretch: 1.1, hot: .15, a: 1}; }; });
  spill(s, 90, 32, {T: H2, at: c0, dir: atan2(v[1], v[0]), spread: .6, v0: 1250, up: 120, K: KC});
  const br = brush(s, {seed: 6, max: 260});
  return t => {
    const z = t - HIT, Z = max(0, z), b = z > 0 ? exp(-z * 7) : 0, y = t - H2, Y = max(0, y), c = y > 0 ? exp(-y * 5) : 0, off = 1 - smooth(seg(t, END - .4, END - .04)), go = 1.35 * smooth(seg(t, .01, .25)), out = smooth(seg(t, 1.0, 1.55));
    s.dim(.32 * smooth(seg(t, .0, .16)) * (1 - smooth(seg(t, 1.0, 1.5))), [(a0[0] * 2 + c0[0]) / 3, (a0[1] * 2 + c0[1]) / 3], l * .5 + 220 * K); boom.set(t);
    atk.draw(t, {a: c0, b: hp, T0: .25, T1: HIT, op: .02, hot: 1.5, tail: .34, fade: .05}); back.draw(t, {a: hp, b: c0, T0: OUT, T1: H2, op: .06, hot: 1.7, tail: .7, fade: .16});
    sh.set({x: A.at[0], y: A.at[1] - 2 * K, size: 236 * K, k: 1, go, hole: t > OUT - .03 ? .48 * smooth(seg(t, OUT - .03, OUT + .03)) : 0, out, hot: .85 + .25 * b, flash: 1.9 * b, dv: v, hp: [v[0] * .86, v[1] * .86]});
    fl.draw(t > OUT ? [{p: [ground(P[0] + fd[0] * .9, P[1] + fd[1] * .9), ground(Q[0] + fd[0] * 1.2, Q[1] + fd[1] * 1.2)], w: 190 * K, a: .9 * (y < 0 ? seg(t, OUT, H2) : exp(-Y * 4)), heat: .9}] : []);
    br.draw(y > 0 && y < .6 ? [[-.42, 104], [-.04, 176], [.36, 120]].flatMap(([o, L0], j) => spray(t, {at: c0, a: atan2(v[1], v[0]) + o, T: H2 + .012 * j, v: L0, n: 6, cone: .15, w: 17, K: KC, id: 40 + j})) : []);
    ring.set({k: 1.0 * b, amt: -.3 * b, tw: 0, sz: 1, in_: .2, rg: 2.2 * blast(Z, 7), rk: .9 * b}); pa.set((.30 * smooth(seg(t, .02, .2)) * (1 - out) + .55 * b) * off); pc.set(1.0 * c * off); auC.set(1.1 * c * off, 232, 260); st.set({k: y > 0 ? 1 : 0, g: .95 * blast(Y, 14), e: smooth(seg(y, .3, .95)), lit: exp(-Y * 7)}); C.flash = .30 * exp(-abs(t - .25) * 14) + .92 * (y > 0 ? exp(-y * 9) : 0); C.px(v[0] * 13 * (y > 0 ? exp(-y * 7) * min(1, y / .03) : 0) * KC, 0); A.px(-v[0] * 5 * b * K, 0); A.flash = .2 * b;
  };
}

return { info, build };
};
