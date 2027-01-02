// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_楔」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {impact, flight} = yobu("部品_当たり");
const {sin, cos, exp, PI, max, min, hypot, sign} = Math, TAU = PI * 2;
function wedge(s, {A, C, pal, GO = .20, HIT = .30, deep = [.42, .53], seed = 1}) {
  const P = [...A.cellAt], a = [A.at[0], A.at[1] - 8], b0 = C.at, l = hypot(b0[0] - a[0], b0[1] - a[1]) || 1, d = [(b0[0] - a[0]) / l, (b0[1] - a[1]) / l], K = C.k;
  const body = 流.band(s, {pal, seed, er: .5, core: 1.5, full: 1.05, wpx: 76, taper: [.92, .05], thin: [.01, .35]}), scar = 流.band(s, {pal, seed: seed + 1, er: 0, core: 1.6, full: .7, wpx: 26, taper: [.4, .4], thin: [.02, .02]}), mine = 術.pool(s, {cell: P, R: 1.1, pal, seed: seed + 2, dark: .2});
  const Q = [...C.cellAt], lq = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, bolt = flight(s, {pal, seed: seed + 50, half: 130 * K}), boom = impact(s, {pal, cell: Q, at: [b0[0], b0[1] - 4 * K], dir: d, fd: [(Q[0] - P[0]) / lq, (Q[1] - P[1]) / lq], T: HIT, pow: 1, n: 200, spread: .42, run: 2.1, seed: seed + 51});
  火.motes(s, 60, seed + 30, r => { const q = r() * TAU, dd = .4 + .8 * r(), t1 = .03 + .15 * r(), m = .09 + .05 * r(), z = 2.6 + 4.5 * r() ** 2, h = 60 * r(); return t => { const j = (t - t1 + m) / m; if (j <= 0 || j >= 1) return null; const k = 1 - j * j, [x, y] = ground(P[0] + cos(q) * dd * k, P[1] + sin(q) * dd * k); return {x, y: y - h * k - 50 * (1 - k), size: z, stretch: 1.8, hot: .6 + .4 * j, gain: 1.9 * min(1, j * 4)}; }; }, {pal});
  [HIT, ...deep].forEach((T, i) => 火.motes(s, i ? 36 : 70, seed + 40 + i, r => { const q = (r() - .5) * 1.0, v = (60 + 200 * r()) * (i ? .7 : 1), m = .2 + .3 * r(), z = 2.8 + 5.5 * r() ** 2, y0 = (r() - .5) * 60; return t => { const k = t - T, j = k / m; if (j <= 0 || j >= 1) return null; const f = v * blast(k, 7) * K, [x, y] = C.at; return {x: x + (d[0] * cos(q) - d[1] * sin(q)) * f, y: y + y0 * K + (d[1] * cos(q) + d[0] * sin(q)) * f, size: z, stretch: 2.3, hot: 1.05 - .5 * j, gain: 2 * (1 - j)}; }; }, {pal}));
  return {d, K, hits: [HIT, ...deep], draw(t, {scarK = 1} = {}) { const z = t - HIT, c = smooth(seg(t, 0, GO)), b = C.at, out = [], into = [0, 0]; mine.set(.7 * c * (1 - smooth(seg(t, GO + .05, GO + .3)))); A.flash = .3 * c * (1 - smooth(seg(t, GO, GO + .25)));
    const jolt = [HIT, ...deep].reduce((m, T, i) => m + (t > T ? [1, .55, .7][i] * exp(-(t - T) * 15) : 0), 0), push = z < 0 ? 0 : .5 + .25 * smooth(seg(t, deep[0] - .02, deep[0] + .01)) + .25 * smooth(seg(t, deep[1] - .02, deep[1] + .01)), tip = [b[0] - d[0] * 26 * K, b[1] - 4 * K - d[1] * 26 * K];
    if (t > .06 && t < GO) out.push({p: [0, .25, .5, .75, 1].map(m => [a[0] + d[0] * (14 + 92 * c * m) * K, a[1] + d[1] * (14 + 92 * c * m) * K]), w: mix(24, 74, c) * K, age: 0, a: c, heat: .85 + .5 * c});
    bolt.draw(t, {a: [a[0] + d[0] * 30 * K, a[1] + d[1] * 30 * K], b: [b0[0] - d[0] * 20 * K, b0[1] - 4 * K - d[1] * 20 * K], T0: GO, T1: HIT, op: .15, hot: 1.6, tail: .6, fade: .26}); boom.set(t); if (false) { const h = z < 0 ? seg(t, GO, HIT) ** 1.3 : 1, from = [a[0] + d[0] * 30 * K, a[1] + d[1] * 30 * K], X = m => [mix(from[0], tip[0], m), mix(from[1], tip[1], m)], len = z < 0 ? min(h, .46) : mix(.40, .0, push) + .02, e = z < 0 ? [0, 0] : [d[0] * 34 * push * K, d[1] * 34 * push * K]; out.push({p: Array.from({length: 13}, (_, i) => { const q = X(mix(h - len, h, i / 12)); return [q[0] + e[0], q[1] + e[1]]; }), w: (z < 0 ? 78 : mix(78, 46, push)) * K, age: 0, a: 1 - smooth(seg(t, deep[1] + .01, deep[1] + .14)), heat: 1.2 + .8 * jolt}); } body.draw(out);
    const S = z > 0 ? scarK * smooth(seg(z, 0, .03)) : 0, H = (44 + 18 * push) * K; scar.draw(S > .01 ? [{p: Array.from({length: 11}, (_, i) => [b[0] + 2 * sin(i * 1.3) * K, b[1] + mix(-H, H, i / 10)]), w: (32 + 18 * jolt) * K, age: 0, a: S, heat: 1.1 + .9 * jolt}] : []);
    C.px(z > 0 ? d[0] * 10 * jolt : 0, z > 0 ? d[1] * 10 * jolt : 0); C.flash = min(.95, .85 * jolt); return {z, jolt, c}; }};
}

return { wedge };
};
