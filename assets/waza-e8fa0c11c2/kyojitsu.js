// 試す/enshutsu/utsusu.mjs が、VFX支部の「虚実」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth} = yobu("舞台");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {AURA} = yobu("部品_脈");
const {sheen} = yobu("部品_幕");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const {wedge} = yobu("部品_楔");
const info = {sec: 1.7, HIT: .30, stops: [[.335, .10]], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(5.5, 8.5); C.cell(10.5, 8.5); B.cell(4.2, 6.1); D.cell(13.4, 10.6);
  const pal = PAL.付与, END = 1.7, Q = [...C.cellAt], w = wedge(s, {A, C, pal, seed: 2}), cast = sheen(s, {cell: Q, R: 3.2, pal, seed: 12, lim: 2.7, even: .85}), aura = s.quad({size: 10, layer: 'floor', frag: AURA, u: {k: 0, ...流.palU(pal)}});
  const mid = [(A.at[0] + 2 * C.at[0]) / 3, C.at[1]], glow = 術.pool(s, {cell: Q, R: 2.3, pal, seed: 15, dark: .25}), SP = hypot(C.at[0] - A.at[0], C.at[1] - A.at[1]); return t => { s.dim(.30 * smooth(seg(t, .02, .18)) * (1 - smooth(seg(t, .80, 1.45))), mid, SP * .42 + 210 * C.k); const beat = [.78, 1.02].reduce((m, T) => m + (t > T - .03 ? smooth(seg(t, T - .03, T)) * exp(-max(0, t - T) * 9) : 0), 0), off = 1 - smooth(seg(t, END - .36, END - .03)), {z, jolt} = w.draw(t, {scarK: off * (.9 + .3 * beat)}), k = z > 0 ? (1.1 * jolt + .55 * beat + .22) * off : 0; glow.set(1.1 * k); cast.set(.6 * k, {r: .32, wi: .4, wo: .70 + .7 * jolt + .3 * beat, hot: .85 + .5 * jolt}); aura.on = k > .003; aura.set(C.at[0], C.at[1], 226 * C.k, 250 * C.k); aura.u.k = .9 * k; C.flash = max(C.flash ?? 0, .35 * beat * off); };
}

return { info, build };
};
