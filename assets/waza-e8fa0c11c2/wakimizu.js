// 試す/enshutsu/utsusu.mjs が、VFX支部の「湧き水」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, ground} = yobu("舞台");
const {潮冠, 飛沫, 霧, 寄せ波} = yobu("部品_潮冠");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 脈 = yobu("部品_脈");
const {well} = yobu("部品_置き物");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt} = Math, TAU = PI * 2;
const info = {sec: 2.9, HIT: .62, light: .8, bloom: .26};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(5.5, 8.5); C.cell(10.5, 8.5); B.cell(4.2, 5.6); D.cell(14.3, 5.6);
  const [U, V] = C.cellAt, F = ground(U, V), HIT = .62, END = 2.9;
  const v = 脈.veins(s, {cell: [U, V], pal: PAL.海, pulse: PAL.海白, seed: 11, n: 7, reach: 2.5, r0: .03, wide: 1.25, base: .55, wander: 2.1}), far = v.far, w = well(s, {cell: [U, V], seed: 2}), glow = 術.pool(s, {cell: [U, V], R: 1.9, pal: PAL.海, seed: 3, dark: .1});
  const beat = [0, 1, 2, 3, 4].map(i => [.06 + .09 * i, .06 + .09 * i + .46 - .04 * i]);
  寄せ波(s, {pal: PAL.海白, mid: [.12, .58, .76], deep: [.0, .11, .22], from: [U, V, HIT - .02, 1.05], to: [U, V, HIT + .22, 1.62], seed: 5});
  const cr = 潮冠(s, {pal: PAL.海白, cell: [U, V], lean: [0, -1], T: HIT - .03, high: .54, dip: 0, R0: .12, R1: .66, out: 2.15, far: 2.15, Te: .42, life: .96, fingers: 7, seed: 4}); 霧(s, cr, {n: 40, T: HIT - .03, size: 1.15, seed: 12}); 飛沫(s, cr, {n: 420, T: HIT - .03, pal: PAL.海白, seed: 7, size: 1.15, up: 2.2});
  火.motes(s, 110, 5, r => { const a = r() * TAU, d = .5 + 1.6 * r(), h = 60 + 190 * r(), t1 = .34 + .30 * r(), l = .26 + .16 * r(), z = 3 + 6 * r() ** 2; return t => { const j = (t - t1 + l) / l; if (j <= 0 || j >= 1) return null; const k = 1 - j ** 1.9, [x, y] = ground(U + cos(a) * d * k, V + sin(a) * d * k); return {x, y: y - h * k, size: z, stretch: 1.7, hot: .55 + .5 * j, gain: 2 * min(1, j * 4)}; }; }, {pal: PAL.海});
  火.motes(s, 90, 6, r => { const a = r() * TAU, d = .62 * sqrt(r()), t0 = .95 + 1.15 * r(), l = .6 + .5 * r(), h = 50 + 110 * r(), z = 3 + 5 * r() ** 2, f = r() * TAU, sw = 5 + 7 * r(); return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const [x, y] = ground(U + cos(a) * d, V + sin(a) * d); return {x: x + sw * sin(j * 4 + f), y: y - h * (1 - (1 - j) ** 1.5), size: z * (1 - .4 * j), stretch: 1.3, hot: .95 - .5 * j, gain: 1.9 * min(1, j * 7) * (1 - j)}; }; }, {pal: PAL.MP});
  return t => {
    const q = t - HIT, pos = beat.map(([a, b]) => t < a || t > b ? -1 : far * (1 - seg(t, a, b) ** 1.6)); C.alpha = 0;
    v.set(smooth(seg(t, 0, .22)) * (1 - smooth(seg(t, HIT + .05, HIT + .75))), {grow: far + .4, edge: 0, cut: mix(far + .5, .3, smooth(seg(t, HIT - .1, HIT + .6)))}, pos);
    const k = smooth(seg(q, -.04, .06)), b = q > 0 ? exp(-q * 3) : 0;
    w.set({k, rad: blast(q + .03, 5) + .22 * b * smooth(seg(q, 0, .12)), up: q < 0 ? 0 : 1 + .8 * b, glow: q < 0 ? 0 : .9 + 1.3 * b});
    glow.set((q < 0 ? .75 * seg(t, .1, HIT) ** 2 : .7 * exp(-q * 3.2)) );
    cr.set(t, .5 * b); A.flash = .22 * smooth(seg(t, 0, .15)) * (1 - smooth(seg(t, .3, .6)));
  };
}

return { info, build };
};
