// 試す/enshutsu/utsusu.mjs が、VFX支部の「利息」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {lamps} = yobu("部品_灯");
const {aura, risers} = yobu("部品_体");
const {caustic, column} = yobu("部品_水光");
const {impact} = yobu("部品_当たり");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const edge = (who, len = 330, ang = -.62) => { const K = who.k, c = [who.at[0] + 6 * K, who.at[1] + 2 * K], u = [cos(ang), sin(ang)]; return {c, u, ang, p: m => [c[0] + u[0] * (m - .5) * len * K, c[1] + u[1] * (m - .5) * len * K]}; };
const info = {sec: 2.1, HIT: 1.10, HITS: [.36, 1.10], stops: [[1.15, .08]], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.MP; A.cell(8.5, 8.5); 術.crowd(s, {C: [13.0, 6.6], D: [13.2, 10.8]}); B.cell(5.2, 5.8);
  const P = [...A.cellAt], g = ground(...P), K = A.k, DROP = .36, RET = 1.10, END = 2.1, [x0, y0] = A.at, net = caustic(s, {cell: P, R: 3.4, pal, seed: 1}), col = column(s, {cell: P, pal, seed: 2, hw: 80, h: 430}), lit = 術.pool(s, {cell: P, R: 2.8, pal, seed: 3, dark: .25}), au = aura(s, A, pal), pull = 流.rays(s, {cell: P, R: 3.3, pal, seed: 4, fall: .9, bend: .05, hot: 1.15}), boom = impact(s, {pal, cell: P, at: [x0, y0], dir: [0, -1], T: RET, pow: 1.1, n: 0, run: 0, R: 3.3, seed: 20, lamp: .9}), tick = impact(s, {pal, cell: P, at: [g[0], g[1] + 10 * K], dir: [0, -1], T: DROP, pow: .5, n: 60, spread: .8, run: 0, R: 1.7, seed: 21});
  lamps(s, 1, 10, () => t => { if (t > DROP + .02) return null; const k = smooth(seg(t, .02, .16)), f = seg(t, .27, DROP) ** 2; return {x: x0, y: mix(y0 - 4 * K, g[1] + 8 * K, f), size: 118 * K * k, stretch: 1, spin: 0, hot: 1.25, gain: 1.4 * k}; }, {pal});
  火.motes(s, 420, 11, r => { const a = r() * TAU, q = .35 + 2.5 * sqrt(r()), t0 = DROP + .05 + .16 * q + .08 * r(), t1 = .84 + .20 * r(), z = 2.8 + 5.8 * r() ** 2, h = 5 + 26 * r() ** 2, f = r() * TAU; return t => { if (t < t0 || t > t1 + .12) return null; const j = smooth(seg(t, t1 - .14, t1 + .12)) ** 1.6, k = 1 - j, [x, y] = ground(P[0] + cos(a) * q * k, P[1] + sin(a) * q * k); return {x, y: y - (h * k + 40 * j) * K, size: z, stretch: j > 0 ? 2.2 : 1, hot: .75 + .4 * j, gain: (1.35 + .5 * sin(t * 8 + f)) * smooth(seg(t, t0, t0 + .1)) * (1 - smooth(seg(j, .85, 1)))}; }; }, {pal}); risers(s, P, {pal, seed: 12, n: 260, T: RET, span: .55, R: .85, h: 300});
  return t => {
    const d = t - DROP, D0 = max(0, d), z = t - RET, Z = max(0, z), b = z > 0 ? exp(-z * 4) : 0, grow = smooth(seg(d, 0, .55)), in_ = smooth(seg(t, .86, RET)), off = 1 - smooth(seg(t, END - .6, END - .05));
    s.dim(.32 * smooth(seg(t, .04, .6)) * (1 - smooth(seg(t, RET + .4, RET + .95))), A.at, 330 * K); boom.set(t); tick.set(t);
    net.set(d > 0 ? off : 0, {r: z < 0 ? mix(.15 + 2.55 * blast(D0, 3.2), .7, in_) : .7 + 2.2 * blast(Z, 3.6), rg: z < 0 ? 1.1 * exp(-D0 * 3) + .7 * in_ : 1.2 * b, hot: z < 0 ? .62 + .5 * exp(-D0 * 5) + .5 * in_ : .6 + .9 * b, core: z < 0 ? .7 * exp(-D0 * 6) + .8 * in_ : .8 * b, fl: .12});
    pull.set(z < 0 ? .9 * in_ * (1 - smooth(seg(z, -.05, 0))) : 0, {go: mix(3.2, 1.1, in_), flow: 2 * t + 20 * max(0, t - .8) ** 2, core: .6 * in_, hole: -1});
    col.set(smooth(seg(z, 0, .04)), {go: .5 + .6 * blast(Z, 10), up: smooth(seg(z, .35, .95)), heat: .9 + 1.5 * b, w: 1 - .2 * smooth(seg(z, 0, .7))}); lit.set((d > 0 ? .25 * grow + .4 * in_ * (z < 0 ? 1 : 0) + .9 * b : .12) * off); au.set((.25 * smooth(seg(t, .02, .2)) + .5 * in_ * (z < 0 ? 1 : 0) + (z > 0 ? .4 + 1.1 * b : 0)) * off, 236, 272); A.flash = z > 0 ? .85 * exp(-z * 6) : .15 * smooth(seg(t, .02, .2)) * (1 - seg(t, .27, .34));
  };
}

return { info, build };
};
