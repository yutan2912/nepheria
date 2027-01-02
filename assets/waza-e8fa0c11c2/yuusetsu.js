// 試す/enshutsu/utsusu.mjs が、VFX支部の「融雪掌」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, blast} = yobu("舞台");
const 術 = yobu("部品_術");
const {aura, gather, risers, trail} = yobu("部品_体");
const {caustic, column, stream} = yobu("部品_水光");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.3, HIT: .41, HITS: [.41, .87], light: .8, bloom: .30};
function build(s) {
  const {A, B, C, D} = s.actor, T = 術.ally(s), pal = PAL.命金; A.cell(5.5, 8.5); T.cell(9.5, 8.5); if (T !== C) C.cell(12.6, 6.4); D.cell(13.6, 10.4);
  const GO = .26, self = hypot(T.at[0] - A.at[0], T.at[1] - A.at[1]) < 30, LEN = hypot(T.cellAt[0] - A.cellAt[0], T.cellAt[1] - A.cellAt[1]), ARR = GO + (self ? .07 : .078 + .018 * LEN), B2 = ARR + .46, END = 2.3, K = T.k, U = [...T.cellAt];
  const flow = stream(s, {pal, seed: 1, n: 11}), col = column(s, {cell: U, pal, seed: 2, hw: 92, h: 470}), net = caustic(s, {cell: U, R: 3.1, pal, seed: 3}), hand = 術.pool(s, {cell: () => A.cellAt, R: 1.4, pal, seed: 4, dark: .2}), glow = 術.pool(s, {cell: () => T.cellAt, R: 2.6, pal, seed: 5, dark: .2}), au = aura(s, T, pal), auA = aura(s, A, pal);
  gather(s, A, {pal, seed: 10, n: 150, T1: GO, R: 1.5}); risers(s, U, {pal, seed: 11, n: 150, T: ARR + .05, span: .5, R: .75, h: 230}); risers(s, U, {pal, seed: 12, n: 230, T: B2, span: .55, R: 1.15, h: 340}); if (!self) trail(s, {pal, seed: 13, n: 110, from: () => A.at, to: () => T.at, T0: GO, T1: ARR, w: 38});
  return t => {
    const z = t - ARR, y = t - B2, Z = max(0, z), Y = max(0, y), off = 1 - smooth(seg(t, END - .7, END - .05)), b1 = z > 0 ? exp(-z * 5) : 0, b2 = y > 0 ? exp(-y * 3.6) : 0;
    s.dim(.34 * smooth(seg(t, .03, .24)) * (1 - smooth(seg(t, B2 + .35, B2 + 1.1))), [(A.at[0] + 2 * T.at[0]) / 3, (A.at[1] + 2 * T.at[1]) / 3], 330 * K);
    hand.set(1.2 * smooth(seg(t, 0, .16)) * exp(-max(0, t - GO - .10) * 6)); auA.set(.9 * smooth(seg(t, .02, .2)) * exp(-max(0, t - GO - .05) * 7), 220, 250); A.flash = .55 * smooth(seg(t, 0, .18)) * exp(-max(0, t - GO) * 6);
    flow.draw(t, !self && t > GO - .02 && z < .5 ? {a: A.at, b: T.at, go: seg(t, GO - .02, ARR + .03), tl: seg(t, GO + .16, ARR + .40), w: 50 * K, k: 1 - smooth(seg(z, .25, .5)), heat: 1.25} : null);
    col.set(smooth(seg(z, 0, .07)), {go: .40 + .42 * blast(Z, 7) + .45 * blast(Y, 6), up: smooth(seg(y, .45, 1.25)), heat: (.80 + .7 * b1 + 1.25 * b2) * smooth(seg(z, 0, .05)), w: .82 + .24 * blast(Y, 8)});
    net.set(z > 0 ? off : 0, {r: .25 + 1.05 * blast(Z, 4.5) + 1.25 * blast(Y, 3.6), rg: .8 * b1 + 1.15 * b2, hot: .62 + .5 * b1 + .75 * b2, core: .5 * b1 + .8 * b2, fl: .10 + .16 * b2}); glow.set(z > 0 ? (.30 + .5 * b1 + .65 * b2) * off : 0);
    au.set(z > 0 ? (.5 + .9 * b1 + 1.2 * b2) * smooth(seg(z, 0, .06)) * off : 0, 236, 280); T.flash = max(.75 * b1, .8 * b2);
  };
}

return { info, build };
};
