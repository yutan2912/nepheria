// 試す/enshutsu/utsusu.mjs が、VFX支部の「返礼_報復」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {lamps, slash} = yobu("部品_灯");
const {aura, gather} = yobu("部品_体");
const {rift, swell} = yobu("部品_居合");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.6, HIT: .42, stops: [[.52, .12]], light: .85, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.付与; A.cell(5.5, 8.5); C.cell(9.5, 8.5); B.cell(4.4, 11); D.cell(12.8, 6.2);
  const P = [...A.cellAt], Q = [...C.cellAt], a0 = [...A.at], c0 = [...C.at], ds = hypot(c0[0] - a0[0], c0[1] - a0[1]) || 1, e = [(c0[0] - a0[0]) / ds, (c0[1] - a0[1]) / ds], u = (() => { const l = hypot(Q[0] - P[0], Q[1] - P[1]) || 1; return [(Q[0] - P[0]) / l, (Q[1] - P[1]) / l]; })(), K = C.k, GO = .36, HIT = .42, END = 1.6, base = atan2(e[1], e[0]), th = base - .92, v = [cos(th), sin(th)];
  const hurt = slash(s, {pal: PAL.狙い, seed: 1}), back = slash(s, {pal, seed: 2}), mark = rift(s, {pal, seed: 3, half: 90 * K}), link = rift(s, {pal, seed: 4, half: 120 * K}), fl = swell(s, {pal, seed: 5, st: 1}), pull = 流.rays(s, {cell: P, R: 2.4, pal, seed: 7, fall: .9, bend: .05, hot: 1.1}), mine = 術.pool(s, {cell: P, R: 1.7, pal, seed: 9, dark: .25}), lit = 術.pool(s, {cell: Q, R: 2.6, pal, seed: 10, dark: .25}), grid = 術.warpGrid(s, {cell: Q, R: 3.2, pal, edge: pal.core, seed: 11}), auA = aura(s, A, pal), auC = aura(s, C, pal);
  gather(s, A, {pal, seed: 12, n: 120, T0: .08, T1: GO, R: 1.6, h: 46});
  lamps(s, 1, 13, () => t => { const q = t - HIT; return q > 0 && q < .3 ? {x: c0[0], y: c0[1], size: 300 * K, stretch: 1, spin: 0, hot: 1.25, gain: 1.35 * exp(-q * 10)} : null; }, {pal});
  火.motes(s, 280, 14, r => { const sd = r() < .62 ? 1 : -1, a = th + (sd < 0 ? PI : 0) + (r() - .5) * .55 + (sd > 0 ? .25 : -.1), sp = 60 + 430 * r() ** 1.4, l = .22 + .48 * r(), z = 2.8 + 6.5 * r() ** 2, m = (r() - .5) * 120, g = 60 * r(); return t => { const q = t - HIT - .012, j = q / l; if (j <= 0 || j >= 1) return null; const k = sp * blast(q, 5.5); return {x: c0[0] + (v[0] * m + cos(a) * k) * K, y: c0[1] + (v[1] * m + sin(a) * k * .9 + g * j * j) * K, size: z, stretch: 2.6, hot: 1.15 - .6 * j, gain: 2.3 * (1 - j)}; }; }, {pal});
  return t => {
    const f = t - GO, z = t - HIT, Z = max(0, z), w = smooth(seg(t, .10, GO)), hit = z > 0 ? exp(-z * 5) : 0, hurtK = exp(-t * 11);
    s.dim((.40 * smooth(seg(t, .06, .32)) - .22 * hit) * (1 - smooth(seg(t, HIT + .35, HIT + 1.0))), [(a0[0] + c0[0]) / 2, (a0[1] + c0[1]) / 2], (ds * .5 + 190) * K);
    hurt.draw(t, [{at: a0, a: th, len: 300 * K, bow: -.14, T: .0, w: 92 * K, life: .42, heat: 1.7}]);
    const l0 = 118 * K; mark.draw(t > .08 && f < .16 ? [{p: [[a0[0] - v[0] * l0, a0[1] - v[1] * l0], [a0[0] + v[0] * l0, a0[1] + v[1] * l0]], op: .16 * w, hot: .5 + 1.2 * w, a: smooth(seg(t, .08, .18)) * (1 - smooth(seg(f, .03, .16))), x: 1}] : []);
    const run = min(1, max(0, f + F1) / (2 * F1)); link.draw(f > -F1 * .5 && f < .44 ? [{p: [a0, [mix(a0[0], c0[0], run), mix(a0[1], c0[1], run)]], op: z < 0 ? .02 : .13 * exp(-Z * 9), hot: 1.5 - .9 * smooth(seg(z, 0, .2)), a: 1 - smooth(seg(z, .08, .36)), x: 3}] : []);
    back.draw(t, [{at: c0, a: th, len: 470 * K, bow: -.14, T: HIT, w: 160 * K, life: .66, heat: 2.2}, {at: [c0[0] + e[0] * 26 * K, c0[1] + e[1] * 26 * K], a: th + .11, len: 320 * K, bow: -.11, T: HIT + .035, w: 66 * K, life: .5, heat: 1.7}]);
    const g1 = ground(Q[0] - u[0] * 2.0, Q[1] - u[1] * 2.0), g2 = ground(Q[0] + u[0] * 2.8, Q[1] + u[1] * 2.8); fl.draw(z > 0 && z < 1 ? [{p: [g1, g2], w: 290 * K, a: .9 * exp(-z * 3.4), heat: .76 + .6 * exp(-z * 9)}] : []);
    pull.set(f < .02 ? .8 * smooth(seg(t, .08, .16)) * (1 - seg(f, 0, .02)) : 0, {go: mix(2.3, 1.0, w), flow: 2 * t + 16 * t * t, core: .8 * w, hole: -1}); mine.set(.9 * w * (f < 0 ? 1 : exp(-f * 7))); auA.set(w * (f < 0 ? 1.2 : 1.2 * exp(-f * 7)), 236, 266); lit.set(z > 0 ? .25 * (1 - smooth(seg(z, .5, 1.1))) + .85 * hit : 0); auC.set(1.4 * hit, 244, 276);
    grid.set({k: z > 0 ? 1.0 * exp(-z * 3) : 0, amt: z > 0 ? .24 * exp(-z * 6) : 0, tw: 0, sz: .6, in_: .1, rg: z > 0 ? 3.1 * blast(z, 4.5) : -1, rk: z > 0 ? 1.0 * exp(-z * 3.5) : 0});
    A.flash = max(.85 * hurtK, .6 * w * (f < 0 ? 1 : exp(-f * 9))); A.px(-e[0] * 12 * hurtK * min(1, t / .03) * K, -e[1] * 12 * hurtK * min(1, t / .03) * K); C.flash = z > 0 ? .97 * exp(-max(0, z - .08) * 8) : 0; C.px(z > 0 ? e[0] * 22 * exp(-z * 7) * min(1, z / .03) : 0, z > 0 ? e[1] * 22 * exp(-z * 7) : 0);
  };
}

return { info, build };
};
