// 試す/enshutsu/utsusu.mjs が、VFX支部の「待宵」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, blast, ground, cellPx} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {tile} = yobu("部品_残像");
const {shafts} = yobu("部品_柱");
const {gather, risers, trail} = yobu("部品_体");
const {caustic, stream} = yobu("部品_水光");
const {wait} = yobu("部品_置き物");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.4, HIT: .58, light: .8, bloom: .30};
function build(s) {
  const {A, B} = s.actor, M = [9.5, 8.5], pal = PAL.命; A.cell(5.5, 8.5); 術.crowd(s, {C: [12.8, 6.2], D: [13.6, 10.2]}); B.cell(4.2, 11);
  const g0 = ground(...A.cellAt), g1 = ground(...M), K = cellPx(...M) / 97.4, GO = .20, ARR = .36, FALL = .46, HIT = .58, OUT = 1.35, END = 2.4;
  const run = stream(s, {pal, seed: 1, n: 5, layer: 'floor'}), moonB = shafts(s, {pal: PAL.風, layer: 'floor', seed: 3, wpx: 90, cw: 2.6, dark: .15, ftl: .15, sf: 1}), moon = shafts(s, {pal: PAL.風, seed: 2, wpx: 90, cw: 3.4, dark: .1, ftl: .15, sf: 1}), cell = tile(s, {cell: M, pal, edge: pal.core, seed: 4}), net = caustic(s, {cell: M, R: 2.3, pal: PAL.風, seed: 5}), lit = 術.pool(s, {cell: M, R: 2.2, pal, seed: 6, dark: .2}), hand = 術.pool(s, {cell: () => A.cellAt, R: 1.1, pal, seed: 7, dark: .2}), stay = wait(s, {cell: M, seed: 2});
  gather(s, A, {pal, seed: 10, n: 90, T1: GO, R: 1.1}); trail(s, {pal, seed: 11, n: 60, from: () => g0, to: () => g1, T0: GO, T1: ARR, w: 10});
  const ray = [[0, 104, .36], [-36, 46, .36], [32, 40, .36]].map(([x, w, h], i) => ({p: [[g1[0] + (x * 1.6 - 190) * K, g1[1] - 1000 * K], [g1[0] + x * .5 * K, g1[1] + 6 * K]], w: w * K, h, d: i * .035, x: i * 3 + 1}));
  火.motes(s, 190, 12, r => { const o = (r() - .5) * 96, h = 30 + 470 * r() ** 1.2, t0 = HIT + .02 + .80 * r(), l = .55 + .6 * r(), z = 2.6 + 5.2 * r() ** 2, f = r() * TAU; return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const y = h - 60 * j; return {x: g1[0] + (o - y * .19 + 5 * sin(j * 5 + f)) * K, y: g1[1] - y * K, size: z, hot: 1 - .3 * j, gain: 1.9 * sin(j * PI)}; }; }, {pal: PAL.風});
  risers(s, M, {pal, seed: 13, n: 110, T: HIT + .1, span: 1.2, R: .55, h: 80, l0: .5});
  return t => {
    const z = t - HIT, Z = max(0, z), off = 1 - smooth(seg(t, OUT - .35, OUT + .45)), hit = z > 0 ? exp(-z * 3.6) : 0, rest = smooth(seg(t, OUT, OUT + .5)), cv = smooth(seg(t, OUT - .55, OUT + .35)); stay.set({k: smooth(seg(z, .05, .5)), lit: .55 + .45 * cv, beam: cv});
    s.dim(.28 * smooth(seg(t, .10, .5)) * (1 - smooth(seg(t, OUT + .1, END - .2))), [g1[0], g1[1] - 60 * K], 300 * K);
    hand.set(1.1 * smooth(seg(t, 0, .14)) * exp(-max(0, t - GO) * 7)); A.flash = .45 * smooth(seg(t, 0, .15)) * exp(-max(0, t - GO) * 7);
    run.draw(t, t > GO - .02 && t < ARR + .3 ? {a: g0, b: g1, go: seg(t, GO - .02, ARR + .02), tl: seg(t, GO + .10, ARR + .24), w: 22 * K, k: 1, heat: 1.3} : null);
    cell.set(t > ARR - .02 ? (.7 + 1.1 * exp(-max(0, t - ARR) * 6) + .8 * hit) * off : 0, 1.3 * smooth(seg(t, ARR - .02, ARR + .12))); lit.set(t > ARR ? (.25 * smooth(seg(t, ARR, ARR + .1)) + (z > 0 ? .32 + .7 * hit : 0)) * off : 0);
    net.set(z > 0 ? off : 0, {r: .2 + .95 * blast(Z, 4) + .6 * blast(Z, 2) * (1 - rest * .5), rg: .9 * hit, hot: (.72 + .75 * hit) * (1 + .10 * sin(Z * 6)), core: .6 * hit, fl: .10 + .10 * hit});
    const L = ray.map(o => ({p: o.p, w: o.w, from: smooth(seg(t, OUT + o.d, OUT + .6 + o.d)) * .9, to: 1, a: smooth(seg(t, FALL + o.d, HIT + o.d + .03)) * (1 - smooth(seg(t, OUT + .2 + o.d, OUT + .65 + o.d))), heat: o.h + .42 * hit + .03 * sin(t * 6 + o.x), x: o.x})).filter(o => o.from < o.to); moonB.draw(L); moon.draw(L.slice(0, 1).map(o => ({...o, w: o.w * .8, a: o.a * .45})));
  };
}

return { info, build };
};
