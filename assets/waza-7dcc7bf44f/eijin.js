// 試す/enshutsu/utsusu.mjs が、VFX支部の「鋭刃」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {lamps} = yobu("部品_灯");
const {aura} = yobu("部品_体");
const {rift, swell} = yobu("部品_居合");
const {impact} = yobu("部品_当たり");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.7, HIT: .66, HITS: [.08, .32, .66], stops: [[.70, .11]], light: .95, bloom: .34};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.鉄, hot = PAL.付与; A.cell(8.5, 8.5); 術.crowd(s, {C: [13.0, 6.6], D: [13.2, 10.8]}); B.cell(5.2, 5.8);
  const P = [...A.cellAt], K = A.k, [x0, y0] = A.at, g1 = ground(P[0] + 1, P[1]), g0 = ground(...P), fy = g0[1], sl = (g1[1] - g0[1]) / (g1[0] - g0[0]), ld = 1 / hypot(1, sl), u = [ld, sl * ld], END = 1.7, ST = [[.08, .25], [.32, .47], [.66, .80]], X = [x0 + 40 * K, y0 + 4 * K];
  const lit = 術.pool(s, {cell: [P[0] + .6, P[1]], R: 2.6, pal: hot, seed: 4, dark: .25}), cold = 術.pool(s, {cell: P, R: 2.1, pal, seed: 5, dark: .25}), au = aura(s, A, pal), jet = rift(s, {pal, seed: 6, half: 70 * K}), fl = swell(s, {pal, seed: 7, st: 1}), boom = impact(s, {pal, cell: P, at: X, dir: u, T: ST[2][0], pow: .95, n: 0, run: 0, R: 2.8, seed: 20, lamp: .8});
  ST.forEach(([a, b], i) => 火.motes(s, [420, 420, 360][i], 10 + i, r => { const t0 = mix(a, b, r()), w = (r() + r() - 1) * [.95, .40, .035][i], an = [.26, .12, 0][i] + w, v = [560, 840, 1500][i] * (.30 + .80 * r()), l = [.34, .30, .24][i] * (.6 + .9 * r()), z = [3.0, 3.0, 2.6][i] + [5.4, 4.8, 3.6][i] * r() ** 2, g = [1500, 1300, 0][i], y1 = fy + (-34 + 92 * r()) * K, c = cos(an), q_ = sin(an), vx = (u[0] * c - u[1] * q_) * v, vy = (u[1] * c + u[0] * q_) * v - [130, 60, 0][i] * r(), H_ = max(8, (y1 - X[1]) / K), tb = g ? (-vy + sqrt(vy * vy + 2 * g * H_)) / g : 9, v1 = (vy + g * tb) * .42, t1 = g ? 2 * v1 / g : 9, v2 = v1 * .42; return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; let x = vx * q, y; if (q < tb) y = X[1] + (vy * q + .5 * g * q * q) * K; else { x = vx * tb + vx * .72 * (q - tb); let n = q - tb, vb = v1; if (n > t1) { n -= t1; vb = v2; } y = y1 - max(0, vb * n - .5 * g * n * n) * K; } return {x: X[0] + x * K, y, size: z * (1 - .3 * j), stretch: [5.5, 6.5, 8][i] * (q < tb ? 1 : .6), hot: [1.2, 1.25, 1.3][i] - .85 * j, gain: 2.5 * (1 - j * j)}; }; }, {pal: i < 2 ? hot : pal}));
  火.motes(s, 170, 15, r => { const m = r() ** .8, t0 = ST[2][0] + .12 + .30 * m + .06 * r(), l = .30 + .40 * r(), z = 2.2 + 3.8 * r() ** 2, dy = (r() - .5) * 46, dx = 20 + 50 * r(); return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const e = easeOut(j); return {x: X[0] + (u[0] * (400 * m + dx * e)) * K, y: X[1] + (u[1] * (400 * m + dx * e) + dy * e) * K, size: z * (1 - .4 * j), stretch: 1.5, hot: 1 - .6 * j, gain: 1.9 * (1 - j)}; }; }, {pal});
  lamps(s, 1, 20, () => t => { const i = ST.findIndex(([a, b]) => t >= a - .06 && t <= b + .10); if (i < 0) return null; const [a, b] = ST[i], g = smooth(seg(t, a - .06, a)) * (1 - smooth(seg(t, b - .02, b + .10))); return {x: X[0], y: X[1], size: [230, 250, 330][i] * K * (.92 + .08 * sin(t * 150)), stretch: 1, spin: 0, hot: 1.3, gain: [1.5, 1.7, 2.1][i] * g}; }, {pal});
  return t => {
    const on = ST.map(([a, b], i) => smooth(seg(t, a - .02, a + .02)) * (1 - smooth(seg(t, b, b + .12)))), z = t - ST[2][0], Z = max(0, z), g = z > 0 ? exp(-z * 5) : 0, off = 1 - smooth(seg(t, END - .5, END - .04)), fk = .80 + .20 * sin(t * 130) * sin(t * 71), hush = smooth(seg(t, .50, .62)) * (z < 0 ? 1 : exp(-z * 4)), rub = max(on[0], on[1]);
    s.dim((.26 * smooth(seg(t, 0, .10)) + .14 * hush) * (1 - smooth(seg(t, .95, 1.5))), [x0 + 110 * K, y0], 340 * K); boom.set(t);
    const L = 400 * blast(Z + F1 * .6, 26), T_ = 400 * smooth(seg(z, .14, .44)); jet.draw(z > -F1 * .5 && z < .44 ? [{p: [[X[0] + u[0] * (T_ - 16) * K, X[1] + u[1] * (T_ - 16) * K], [X[0] + u[0] * L * K, X[1] + u[1] * L * K]], op: .035 + .05 * exp(-Z * 16), hot: 2.3 - 1.3 * smooth(seg(z, .05, .4)), a: 1 - smooth(seg(z, .30, .44)), x: 1}] : []);
    fl.draw(z > 0 ? [{p: [g0, ground(P[0] + 4.4, P[1])], w: 150 * K, a: .75 * exp(-z * 4.5), heat: .9}] : []);
    lit.set((.75 * on[0] + .85 * on[1]) * fk); cold.set((.22 * smooth(seg(t, 0, .08)) + .9 * g) * off); au.set((.32 * smooth(seg(t, 0, .08)) + .25 * rub + .9 * g) * off, 226, 254); A.flash = .18 * rub * fk + .55 * g; A.px((-3 * rub * fk - 7 * (z > 0 ? exp(-z * 10) * min(1, z / .03) : 0)) * K, 0);
  };
}

return { info, build };
};
