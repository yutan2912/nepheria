// 試す/enshutsu/utsusu.mjs が、VFX支部の「待宵_発動」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast} = yobu("舞台");
const 術 = yobu("部品_術");
const {tile} = yobu("部品_残像");
const {aura, risers} = yobu("部品_体");
const {caustic, column} = yobu("部品_水光");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.8, HIT: .18, light: .8, bloom: .30};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.命; A.cell(8.5, 8.5); B.cell(5.6, 6.4); C.cell(12.4, 7.0); D.cell(12.9, 10.3);
  const P = [...A.cellAt], K = A.k, T0 = .16, END = 1.8, cell = tile(s, {cell: P, pal, edge: pal.core, seed: 1}), lit = 術.pool(s, {cell: P, R: 2.3, pal, seed: 2, dark: .2}), net = caustic(s, {cell: P, R: 2.9, pal: PAL.風, seed: 5}), col = column(s, {cell: P, pal: PAL.風, seed: 4, hw: 84, h: 560}), au = aura(s, A, pal);
  risers(s, P, {pal, seed: 10, n: 300, T: T0 + .01, span: .55, R: .72, h: 360, l0: .45});
  return t => {
    const z = t - T0, Z = max(0, z), off = 1 - smooth(seg(t, END - .6, END - .05)), hit = z > 0 ? exp(-z * 4) : 0;
    s.dim(.28 * smooth(seg(t, 0, .12)) * (1 - smooth(seg(t, T0 + .6, T0 + 1.3))), A.at, 300 * K);
    cell.set((.5 + 1.1 * smooth(seg(t, .02, T0)) * (z < 0 ? 1 : exp(-z * 3))) * smooth(seg(t, 0, .05)) * off, 1.3); lit.set((.4 * smooth(seg(t, 0, T0)) + (z > 0 ? .25 + .8 * hit : 0)) * off);
    net.set(smooth(seg(t, 0, .06)) * off, {r: mix(.95, .62, smooth(seg(t, .03, T0))) + 1.55 * blast(Z, 4.2), rg: 1.25 * hit, hot: .6 + .5 * smooth(seg(t, .03, T0)) * (z < 0 ? 1 : 0) + .9 * hit, core: .9 * hit, fl: .10 + .14 * hit}); au.set(z > 0 ? (.5 + 1.2 * hit) * smooth(seg(z, 0, .05)) * off : 0, 236, 280);
    col.set(smooth(seg(z, 0, .05)), {go: .45 + .8 * blast(Z, 10), up: smooth(seg(z, .42, 1.15)), heat: .9 + 1.5 * hit, w: 1 - .22 * smooth(seg(z, 0, .7))}); A.flash = z > 0 ? .85 * exp(-z * 5) : .35 * smooth(seg(t, 0, T0));
  };
}

return { info, build };
};
