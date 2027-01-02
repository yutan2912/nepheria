// 試す/enshutsu/utsusu.mjs が、VFX支部の「ハープトワーフ_帰還」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, ground, stand, foe, away} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {slash} = yobu("部品_灯");
const {rift, swell} = yobu("部品_居合");
const {impact} = yobu("部品_当たり");
const {cord, strings} = yobu("部品_弦");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.9, HIT: .38, stops: [[.415, .14]], light: 1, bloom: .35};
function build(s) {
  for (const n of ['E', 'F']) if (s.actor[n] && Array.isArray(foe(n))) s.actor[n].cell(...foe(n));   // 3人目と4人目。アプリの舞台は、自分では置いてくれない
  const {A, B, C, D} = s.actor, pal = PAL.糸; A.cell(5.5, 8.5); const w0 = away(); C.cell(11.5 + w0[0], 8.5 + w0[1]); B.cell(4.2, 6.0); D.cell(...(foe('D') ?? [8.6, 8.5]));
  const P = [...A.cellAt], Q = [...C.cellAt], K = A.k, s1 = stand(...Q), c0 = [s1.x, s1.y], l = hypot(c0[0] - A.at[0], c0[1] - A.at[1]) || 1, e = [(c0[0] - A.at[0]) / l, (c0[1] - A.at[1]) / l], n = [-e[1], e[0]], lq = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, fd = [(Q[0] - P[0]) / lq, (Q[1] - P[1]) / lq], GO = .34, HIT = .38, END = 1.9, h = [A.at[0] + e[0] * 30 * K, A.at[1] + e[1] * 30 * K];
  const vict = ['C', 'D', 'E', 'F'].filter(k => s.actor[k] && foe(k) !== null && (k < 'E' || Array.isArray(foe(k)))).map(k => s.actor[k]).filter(a => { const x = a.cellAt[0] - P[0], y = a.cellAt[1] - P[1]; return abs(-x * fd[1] + y * fd[0]) < .75 && x * fd[0] + y * fd[1] > .4; });
  const th = cord(s, {pal, seed: 1, max: 160, N: 44}), vib = strings(s, {pal, seed: 7, W: 84 * K}), line = rift(s, {pal, seed: 2, half: 120 * K}), cut = slash(s, {pal, seed: 3}), fl = swell(s, {pal, seed: 4, st: 1}), hand = 術.pool(s, {cell: P, R: 1.9, pal, seed: 5, dark: .25}), tip = 術.pool(s, {cell: Q, R: 1.6, pal, seed: 6, dark: .2}), boom = vict.map((a, i) => impact(s, {pal, cell: [...a.cellAt], at: [...a.at], dir: [-e[0], -e[1]], fd: [-fd[0], -fd[1]], T: HIT, pow: 1.15, n: 190, spread: .30, run: 0, R: 2.6, seed: 20 + i}));
  火.motes(s, 210, 10, r => { const m = .04 + .92 * r(), o = (r() < .5 ? -1 : 1) * (40 + 80 * r()), t1 = .10 + .20 * r(), q0 = .12 + .08 * r(), z = 2.4 + 4.6 * r() ** 2; return t => { const j = (t - t1 + q0) / q0; if (j <= 0 || j >= 1) return null; const k = 1 - j * j; return {x: mix(h[0], c0[0], m) + n[0] * o * k * K, y: mix(h[1], c0[1], m) + n[1] * o * k * K, size: z, stretch: 2.0, hot: .7 + .5 * j, gain: 1.9 * min(1, j * 4)}; }; }, {pal});
  火.motes(s, 300, 11, r => { const m = r(), t0 = HIT + .05 + .55 * r() ** 1.4, l0 = .35 + .5 * r(), z = 2.4 + 5 * r() ** 2, v = 24 + 90 * r(), dr = (r() - .5) * 60, f = r() * TAU, o = (r() - .5) * 16; return t => { const j = (t - t0) / l0; if (j <= 0 || j >= 1) return null; return {x: mix(h[0], c0[0], m) + n[0] * o + (dr * easeOut(j) + 6 * sin(j * 5 + f)) * K, y: mix(h[1], c0[1], m) + n[1] * o - v * easeOut(j) * K, size: z * (1 - .4 * j), stretch: 1.5, hot: 1.05 - .7 * j, gain: 2 * min(1, j * 8) * (1 - j)}; }; }, {pal});
  return t => {
    const z = t - HIT, q = t - GO, b = z > 0 ? exp(-z * 4.5) : 0, off = 1 - smooth(seg(t, END - .5, END - .05)), c = smooth(seg(t, 0, .30));
    s.dim((.44 * smooth(seg(t, .02, .28)) - .14 * (z > 0 ? exp(-z * 7) : 0)) * (1 - smooth(seg(t, .90, 1.6))), [(A.at[0] + c0[0]) / 2, (A.at[1] + c0[1]) / 2], l * .48 + 240 * K); boom.forEach(x => x.set(t));
    const P_ = m => [mix(h[0], c0[0], m), mix(h[1], c0[1], m)]; vib.draw(q < .01 && t > .08 ? [{a: h, b: c0, amp: .12 + .62 * c ** 2 * (1 - smooth(seg(t, .29, GO))), n: t < .18 ? 1 : 2, heat: .6 + .8 * c, op: smooth(seg(t, .08, .12)), x: 1}] : []); th.draw(q < .02 ? [{path: P_, from: 0, to: smooth(seg(t, 0, .10)), w: (26 + 20 * c) * K, a: 1, heat: .65 + .85 * c ** 2, x: 1}] : []);
    const k0 = seg(q, 0, .034), T_ = smooth(seg(z, .10, .42)); line.draw(q > -F1 * .5 && z < .46 ? [{p: [[mix(c0[0] + e[0] * 50 * K, h[0], .62 * T_), mix(c0[1] + e[1] * 50 * K, h[1], .62 * T_)], [mix(c0[0], h[0] - e[0] * 24 * K, max(.3, k0)), mix(c0[1], h[1] - e[1] * 24 * K, max(.3, k0))]], op: .03 + .20 * exp(-max(0, z) * 9), hot: 2.3 - 1.5 * smooth(seg(z, .05, .42)), a: 1 - smooth(seg(z, .30, .46)), x: 1}] : []);
    cut.draw(t, vict.map((a, i) => ({at: [...a.at], a: atan2(e[1], e[0]) + [-.10, .07, -.05, .09][i % 4], len: 400 * K, bow: .03, T: HIT, w: 120 * K, life: .42, heat: 2.2}))); vict.forEach(a => { a.flash = .95 * (z > 0 ? exp(-max(0, z - .03) * 8) : 0); a.px(-e[0] * 15 * (z > 0 ? exp(-z * 7) * min(1, z / .03) : 0) * K, -e[1] * 15 * (z > 0 ? exp(-z * 7) * min(1, z / .03) : 0) * K); });
    fl.draw(q > 0 ? [{p: [ground(...P), ground(Q[0] + fd[0] * .6, Q[1] + fd[1] * .6)], w: 210 * K, a: (.85 * exp(-max(0, z) * 3) + .08) * off, heat: .8 + .6 * exp(-max(0, z) * 7)}] : []); tip.set(.7 * c * (q < 0 ? 1 : exp(-q * 12))); hand.set((.4 * c * (q < 0 ? 1 : 1) + .9 * b) * off); A.flash = .15 * c + .75 * (z > 0 ? exp(-z * 7) : 0); A.px(z > 0 ? -e[0] * 9 * exp(-z * 8) * min(1, z / .03) * K : e[0] * 4 * c * K, 0);
  };
}

return { info, build };
};
