// 試す/enshutsu/utsusu.mjs が、VFX支部の「恩赦の鐘」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast} = yobu("舞台");
const 術 = yobu("部品_術");
const {umbra} = yobu("部品_灯");
const {aura, risers} = yobu("部品_体");
const {caustic, column} = yobu("部品_水光");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.6, HIT: .40, stops: [[.44, .07]], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor, T = 術.ally(s), pal = PAL.銀, iron = PAL.煙; A.cell(5.5, 8.5); T.cell(9.5, 8.5); if (T !== C) C.cell(12.6, 6.4); D.cell(13.6, 10.4);
  const P = [...A.cellAt], U = [...T.cellAt], LEN = hypot(U[0] - P[0], U[1] - P[1]), GO = .14, HIT = .40, END = 1.6, K = T.k, [x0, y0] = T.at, wave = 術.warpGrid(s, {cell: P, R: LEN + 2.6, pal, edge: pal.core, seed: 1}), mine = caustic(s, {cell: P, R: 2.0, pal, seed: 2}), knot = 術.warpGrid(s, {cell: U, R: 2.5, pal, edge: iron.core, seed: 3}), open = 術.warpGrid(s, {cell: U, R: 3.0, pal, edge: pal.core, seed: 4}), shade = umbra(s, {cell: U, R: 1.5, tone: [.02, .02, .035], seed: 5}), col = column(s, {cell: U, pal, seed: 6, hw: 74, h: 330}), net = caustic(s, {cell: U, R: 2.7, pal, seed: 7}), au = aura(s, T, pal), lit = 術.pool(s, {cell: U, R: 2.3, pal, seed: 8, dark: .2});
  risers(s, U, {pal, seed: 10, n: 210, T: HIT + .03, span: .7, R: 1.0, h: 210, l0: .5});
  return t => {
    const z = t - HIT, Z = max(0, z), b = z > 0 ? exp(-z * 5) : 0, off = 1 - smooth(seg(t, END - .55, END - .05)), w = t - GO, held = smooth(seg(t, 0, .08)) * (z < 0 ? 1 : exp(-z * 18)), ten = smooth(seg(t, .22, HIT));
    s.dim(.28 * smooth(seg(t, .02, .22)) * (1 - smooth(seg(t, HIT + .25, HIT + .8))), [(A.at[0] + 2 * x0) / 3, (A.at[1] + 2 * y0) / 3], 310 * K);
    mine.set(smooth(seg(t, 0, .1)) * (1 - smooth(seg(t, .5, .9))), {r: .4 + 1.3 * blast(max(0, w), 5), rg: w > 0 ? 1.1 * exp(-w * 4) : .2, hot: w > 0 ? .6 + .8 * exp(-w * 6) : .5 + .5 * seg(t, 0, GO), core: w > 0 ? .8 * exp(-w * 6) : .5 * seg(t, 0, GO), fl: .12}); A.flash = .6 * (w > 0 ? exp(-w * 8) : smooth(seg(t, 0, GO)));
    wave.set({k: w > 0 ? 1.25 * (z < 0 ? 1 : exp(-z * 3)) : 0, amt: w > 0 ? .08 * exp(-Z * 6) : 0, tw: 0, sz: 1.2, in_: .0, rg: w > 0 ? (LEN + .1) * (w / (HIT - GO)) ** .85 : -1, rk: w > 0 ? 1.5 * (z < 0 ? 1 : exp(-z * 4)) : 0});
    knot.set({k: .62 * held, amt: (1.5 + .10 * ten * sin(t * 130)) * held, tw: .22 * held, sz: .9, in_: .35, rg: -1, rk: 0}); shade.set(.85 * held);
    open.set({k: z > 0 ? 1.35 * exp(-z * 3.2) : 0, amt: 1.5 * exp(-Z * 20), tw: .22 * exp(-Z * 20), sz: .8, in_: .25 * b, rg: z > 0 ? .2 + 2.9 * blast(z, 4.2) : -1, rk: z > 0 ? 1.6 * exp(-z * 3) : 0});
    col.set(smooth(seg(z, 0, .04)), {go: .45 + .65 * blast(Z, 10), up: smooth(seg(z, .20, .75)), heat: .7 + 1.0 * exp(-Z * 6), w: 1 - .25 * smooth(seg(z, 0, .6))}); net.set(z > 0 ? off : 0, {r: .3 + 2.1 * blast(Z, 4), rg: 1.1 * b, hot: .5 + .85 * b, core: .6 * b, fl: .10}); au.set((z > 0 ? .4 + 1.0 * b : 0) * off, 236, 268); lit.set(.8 * b * off); T.flash = z > 0 ? .8 * exp(-z * 7) : 0; T.px(held * (.7 + 1.3 * ten) * sin(t * 140), 5 * held * K); T.tint = [mix(1, .58, held), mix(1, .60, held), mix(1, .70, held)];
  };
}

return { info, build };
};
