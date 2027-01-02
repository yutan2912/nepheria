// 試す/enshutsu/utsusu.mjs が、VFX支部の「トリル・エクセキューション」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {slash} = yobu("部品_灯");
const {aura, gather} = yobu("部品_体");
const {rift, swell} = yobu("部品_居合");
const {impact} = yobu("部品_当たり");
const {cord, swoosh} = yobu("部品_弦");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 3.3, HIT: .98, HITS: [.98, 1.24, 1.44, 1.94], stops: [[1.005, .05], [1.265, .05], [1.465, .06], [1.995, .18]], light: 1, bloom: .36};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(7.5, 8.5); C.cell(10.0, 8.5); B.cell(5.2, 6.0); D.cell(13.4, 10.8);
  const pal = PAL.付与, HITS = [.98, 1.24, 1.44, 1.94], SW = [.20, .17, .14, .44], END = 3.3, P = [...A.cellAt], Q = [...C.cellAt], K = C.k, c0 = [...C.at], a0 = [...A.at], l = hypot(c0[0] - a0[0], c0[1] - a0[1]) || 1, d = [(c0[0] - a0[0]) / l, (c0[1] - a0[1]) / l], up = (() => { const n = [-d[1], d[0]]; return n[1] > 0 ? [-n[0], -n[1]] : n; })(), h = [a0[0] + d[0] * 22 * K, a0[1] + d[1] * 22 * K - 6 * K], lq = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, fd = [(Q[0] - P[0]) / lq, (Q[1] - P[1]) / lq], sx = sign(d[0]) || 1;
  const whip = cord(s, {pal, seed: 1, max: 300, N: 44}), arc = swoosh(s, {pal, seed: 9}), cut = slash(s, {pal, seed: 2}), floor = rift(s, {pal, seed: 3, half: 130 * K, layer: 'floor'}), fl = swell(s, {pal, seed: 4, st: 1}), lit = 術.pool(s, {cell: Q, R: 3.3, pal, seed: 5, dark: .25}), mine = 術.pool(s, {cell: P, R: 2.4, pal, seed: 6, dark: .25}), au = aura(s, A, pal), pull = 流.rays(s, {cell: P, R: 3.4, pal, seed: 7, fall: .9, bend: .05, hot: 1.2});
  const ANG = [-.40, -.28, -.50], PW = [.8, .95, 1.1, 2.1], boom = HITS.map((T, i) => impact(s, {pal, cell: Q, at: i < 3 ? c0 : [c0[0], c0[1] + 10 * K], dir: i < 3 ? d : [d[0], d[1] - .22], fd, T, pow: PW[i], n: [150, 170, 200, 300][i], spread: [.4, .4, .4, .42][i], run: i < 3 ? 1.5 : 3.6, R: [2.2, 2.4, 2.6, 4.6][i], seed: 20 + i}));
  gather(s, A, {pal, seed: 30, n: 420, T1: .78, R: 2.9, h: 46});
  火.motes(s, 340, 31, r => { const m = -.3 + 1.9 * r(), t0 = HITS[3] + .06 + .9 * r() ** 1.3, q0 = .4 + .6 * r(), z = 2.6 + 5.6 * r() ** 2, v = 50 + 190 * r(), dr = (r() - .5) * 70, f = r() * TAU, [x, y] = ground(mix(P[0], Q[0], m), mix(P[1], Q[1], m)); return t => { const j = (t - t0) / q0; if (j <= 0 || j >= 1) return null; return {x: x + (dr * easeOut(j) + 7 * sin(j * 5 + f)) * K, y: y - v * easeOut(j) * K, size: z * (1 - .4 * j), stretch: 1.5, hot: 1.1 - .75 * j, gain: 2.0 * min(1, j * 8) * (1 - j)}; }; }, {pal});
  const LAG = .055, KEY = [[0, 2.3, 0], [.50, 2.5, 0], [.76, 2.85, 0], [.925, 0, 1], [.985, 0, 0], [1.08, -2.1, 2], [1.115, -2.2, 0], [1.19, 0, 1], [1.245, 0, 0], [1.31, 1.9, 2], [1.335, 2.0, 0], [1.39, 0, 1], [1.445, 0, 0], [1.64, 3.25, 2], [1.79, 3.50, 0], [1.89, 0, 1], [9, 0, 0]];
  const TH = t => { for (let i = 1; i < KEY.length; i++) if (t < KEY[i][0]) { const [a, x] = KEY[i - 1], [b, y, e] = KEY[i], k = seg(t, a, b); return mix(x, y, e === 1 ? k ** 1.9 : e === 2 ? 1 - (1 - k) ** 2 : smooth(k)); } return 0; }, LEN = l + 4 * K, NS = 36;
  const curve = (t, g = 1) => { const o = [[h[0], h[1]]]; let [x, y] = h; for (let i = 1; i <= NS; i++) { const m = i / NS, a = TH(t - LAG * m) + (t < .8 ? .34 * sin(t * 6 - m * 5) * m : 0), q = LEN * g / NS; x += (d[0] * cos(a) + up[0] * sin(a)) * q; y += (d[1] * cos(a) + up[1] * sin(a)) * q; o.push([x, y]); } return o; }, on = (c, m) => { const f = m * NS, i = min(NS - 1, f | 0), k = f - i; return [mix(c[i][0], c[i + 1][0], k), mix(c[i][1], c[i + 1][1], k)]; };
  const mid = t => { let [x, y] = h; const q = LEN * .66 / 12; for (let i = 1; i <= 12; i++) { const a = TH(t - LAG * .66 * i / 12), c = cos(a), s_ = sin(a); x += (d[0] * c + up[0] * s_) * q; y += (d[1] * c + up[1] * s_) * q; } return [x, y]; };
  return t => {
    const c = smooth(seg(t, 0, .78)), n = HITS.filter(T => t > T).length, last = n ? t - HITS[n - 1] : 9, hit = n ? exp(-last * [9, 9, 9, 3.6][n - 1]) : 0, z = t - HITS[3], Z = max(0, z), off = 1 - smooth(seg(t, END - .7, END - .05)), hush = smooth(seg(t, 1.56, 1.72)) * (z < 0 ? 1 : 0);
    s.dim((.50 * smooth(seg(t, .02, .6)) + .16 * hush - (z > 0 ? .20 * exp(-z * 7) : 0)) * (1 - smooth(seg(t, 2.35, END - .15))), [(a0[0] + 2 * c0[0]) / 3, (a0[1] + 2 * c0[1]) / 3], l * .4 + 330 * K); boom.forEach(b => b.set(t)); if (z > 0 && z < .3) s.shake(0, 8 * sin(z * 84) * exp(-z * 12));
    pull.set(t < .84 ? 1.2 * smooth(seg(t, .02, .16)) * (1 - smooth(seg(t, .70, .80))) : 0, {go: mix(3.3, 1.2, c), flow: 2 * t + 16 * t * t, core: .7 * c, hole: -1}); mine.set((.9 * c * (t < .8 ? 1 : .5) + .3 * hush) * (1 - smooth(seg(t, 1.95, 2.4)))); au.set((1.0 * c * (t < .8 ? 1 : .55) + .5 * hush) * (1 - smooth(seg(t, 1.95, 2.5))), 244, 280); A.flash = max(.40 * c * exp(-max(0, t - .8) * 6), .35 * hush, .3 * hit * (n < 4 ? 1 : .5));
    const gr = smooth(seg(t, .30, .66)), now = curve(t, gr), fd_ = 1 - smooth(seg(z, .10, .42)), sp = abs(TH(t) - TH(t - .012)) / .012; whip.draw(t > .30 && z < .42 ? [{path: m => on(now, m), w: x => (z > 0 ? 92 : 74) * K * (1 - .74 * x), a: smooth(seg(t, .30, .36)) * fd_, heat: .75 + .55 * c + .75 * hit + .35 * hush, x: 9}] : []);
    const SWP = [[.925, 1], [1.19, -1], [1.39, 1], [1.89, 1]].map(([e, sd], i) => { const T = HITS[i], dt = i === 3 ? .115 : .085; if (t < e - dt * .9 || t > T + (i === 3 ? .16 : .09)) return null; const tt = min(t, T), p = []; for (let j = 0; j <= 22; j++) p.push(mid(max(e - dt - .02, tt - dt * (1 - j / 22)))); return {p, w: LEN * .72, side: -sd * sx, a: (1 - smooth(seg(t, T + .01, T + (i === 3 ? .16 : .09)))) * smooth(seg(t, e - dt * .9, e - dt * .5)), heat: i === 3 ? 1.9 : 1.35, x: i * 1.7}; }); arc.draw(SWP);
    cut.draw(t, [...HITS.slice(0, 3).map((T, i) => ({at: [c0[0] + (i - 1) * 5 * K, c0[1] + [-16, 14, 0][i] * K], a: sx > 0 ? ANG[i] : PI - ANG[i], len: [270, 300, 330][i] * K, bow: .05, T, w: [84, 92, 104][i] * K, life: .26, heat: 1.7 + .15 * i})), {at: [c0[0] + d[0] * 60 * K, c0[1] + d[1] * 60 * K + 4 * K], a: atan2(d[1], d[0]) + .03 * sx, len: 560 * K, bow: .02, T: HITS[3], w: 140 * K, life: .50, heat: 2.4}]);
    const g = k => ground(mix(P[0], Q[0], k), mix(P[1], Q[1], k)), ex = 1 + 2.3 / lq * blast(Z + F1, 30); floor.draw(z > -F1 * .5 ? [{p: [g(.28), g(ex)], op: .30 * blast(Z + F1, 50) * (1 - .78 * smooth(seg(z, .08, .5))), hot: 2.1 * exp(-Z * 2.2) + .55, a: off, x: 5}] : []);
    fl.draw(n ? [{p: [g(n < 4 ? .55 : .05), g(n < 4 ? 1.7 : ex + .25)], w: (n < 4 ? 210 : 430) * K, a: (n < 4 ? .75 * hit : .30 + .70 * exp(-Z * 2.4)) * off, heat: n < 4 ? .8 : .75 + .7 * exp(-Z * 6)}] : []); lit.set((n < 4 ? .7 * hit : .35 + 1.0 * exp(-Z * 3)) * off);
    C.flash = min(.97, .9 * hit); const kx = n ? (n < 4 ? [10, 12, 14][n - 1] : 26) * exp(-last * (n < 4 ? 11 : 6)) * min(1, last / .025) * K : 0; C.px(d[0] * kx, d[1] * kx + (n === 4 ? 14 * exp(-Z * 7) * min(1, Z / .03) * K : 0)); C.turn(1, n ? sx * (n < 4 ? [.10, -.12, .14][n - 1] : .24) * exp(-last * (n < 4 ? 10 : 5)) : 0); A.px(n ? -d[0] * 4 * hit * K : -d[0] * 7 * smooth(seg(t, .6, .78)) * K, 0);
  };
}

return { info, build };
};
