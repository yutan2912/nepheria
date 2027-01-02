// 試す/enshutsu/utsusu.mjs が、VFX支部の「消光」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {eclipse, inscribe, shadeBand} = yobu("部品_日食");
const {umbra} = yobu("部品_灯");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt} = Math, TAU = PI * 2;
const info = {sec: 2.8, HIT: 1.06, HITS: [1.06, 1.44, 1.60, 1.74], stops: [[1.10, .12]], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(5.5, 8.5); C.cell(10.5, 8.5); B.cell(4.2, 6.1); D.cell(13.4, 10.6);
  const P = [...A.cellAt], Q = [...C.cellAt], K = C.k, lit = PAL.灯, HIT = 1.06, C1 = .46, KZ = [1.44, 1.60, 1.74], OUT = 1.88, END = 2.8, R = 78 * K, heart = () => [C.at[0], C.at[1] - 4 * K], f0 = ground(...P), f1 = ground(...Q), dir = [f1[0] - f0[0], f1[1] - f0[1]], L = hypot(...dir) || 1, ux = dir[0] / L, uy = dir[1] / L;
  const pool = 術.pool(s, {cell: Q, R: 5.4, pal: lit, seed: 2, dark: 0}), near = 術.pool(s, {cell: Q, R: 2.4, pal: lit, seed: 9, dark: 0}), band = shadeBand(s), dark = umbra(s, {cell: Q, R: 3.4, seed: 4}), eat = umbra(s, {cell: P, R: 1.3, seed: 6}), ji = inscribe(s, {cell: Q, pal: lit}), ec = eclipse(s, {R, pal: lit, seed: 3});
  火.motes(s, 40, 12, r => { const a = r() * TAU, d = 1.45 + .3 * r(), t0 = OUT - .12 + .3 * r(), l = .5 + .5 * r(), z = 2.4 + 3.4 * r(), v = 24 + 46 * r(), [x0, y0] = ground(Q[0] + cos(a) * d, Q[1] + sin(a) * d); return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; return {x: x0, y: y0 - v * j * K, size: z, stretch: 1.2, hot: .46 - .25 * j, gain: 1.3 * sin(j * PI)}; }; }, {pal: PAL.雷橙});
  const da = Math.atan2(-uy * .35, ux);        // 最後の粒は、術者から遠い側に残る
  return t => {
    const z = t - HIT, [x, y] = heart(), on = smooth(seg(t, .04, .36)), u = seg(t, C1, HIT), o = 2.06 * (1 - u) ** 1.25, vis = z > 0 ? 0 : min(1, o / 2) ** 1.15, br = 1 + .04 * sin(t * 7);
    let cor = on * (.50 + .58 * smooth(seg(t, .7, HIT))); for (const [i, T] of KZ.entries()) if (t > T) cor *= [.62, .55, .42][i] + (1 - [.62, .55, .42][i]) * exp(-(t - T) * 22); cor *= 1 - smooth(seg(t, OUT - .02, OUT + .05)); const dead = smooth(seg(t, OUT, OUT + .05)), back = smooth(seg(t, 2.08, END - .06)), hit3 = KZ.reduce((m, T) => m + (t > T ? exp(-(t - T) * 14) : 0), 0);
    ec.set(x, y, {sun: on * (z > 0 ? 0 : 1) * br, cor: cor * (1 + .25 * hit3), off: [-ux * o, uy * o * .35], moon: smooth(seg(t, C1 - .04, C1 + .08)) * (1 - back), dia: z < 0 ? .9 * smooth(seg(t, HIT - .16, HIT - .03)) ** 2 : 1.25 * exp(-z * 24), da, k: 1 - smooth(seg(t, 2.05, 2.45))});
    pool.set((.44 * on * vis + .10 * cor * (z > 0 ? 1 : 0) + .5 * (z > 0 ? exp(-z * 20) : 0)) * br); near.set(.24 * on * vis + .14 * cor * (z > 0 ? 1 : 0));
    const g = smooth(seg(t, .26, C1)), h = seg(t, C1 - .02, .80), N = 24, a0 = mix(0, .86, h ** 1.4), a1 = .96 * g; band.draw(a1 - a0 > .02 ? Array.from({length: N}, (_, i) => { const m = mix(a0, a1, i / (N - 1)); return [f0[0] + dir[0] * m, f0[1] + dir[1] * m]; }) : [], m => (50 + 74 * m) * K, .88 * (1 - h ** 2)); eat.set(.85 * smooth(seg(t, .16, .30)) * (1 - smooth(seg(t, .6, .95))));
    dark.set(max(.9 * smooth(seg(t, .8, HIT)), dead) * (1 - back)); ji.set(KZ.map(T => t - T), 1 - smooth(seg(t, 2.2, 2.7)));
    s.dim(z < 0 ? .26 * on + .36 * u ** 2 : mix(.62 + .10 * seg(t, KZ[0], OUT), .84, dead) * (1 - back), [x, y], 520 * K);
    const q = z < 0 ? .45 * u : .62 + .2 * dead, w = q * (1 - .75 * back); C.tint = [1 - w, 1 - w * 1.02, 1 - w * .9]; C.flash = z < 0 ? .22 * on * vis : 0; A.flash = .25 * smooth(seg(t, .1, .26)) * (1 - smooth(seg(t, .4, .7))); C.px(hit3 * 2.2 * sin(t * 170), 0);
  };
}

return { info, build };
};
