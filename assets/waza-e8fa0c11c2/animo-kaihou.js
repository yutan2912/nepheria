// 試す/enshutsu/utsusu.mjs が、VFX支部の「アニモ_解放」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {gather} = yobu("部品_体");
const {swell} = yobu("部品_居合");
const {impact} = yobu("部品_当たり");
const {sun, arch} = yobu("部品_陽");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.3, HIT: .76, HITS: [.76], stops: [[.80, .15]], light: 1, bloom: .36};
function build(s) {
  const {A, B, C, D} = s.actor, T = 術.ally(s), pal = PAL.付与; A.cell(5.5, 8.5); T.cell(9.5, 8.5); if (T !== C) C.cell(12.6, 6.4); D.cell(13.6, 10.4);
  const GO = .05, ARR = .26, IN = .32, DK = .58, HIT = .76, END = 2.3, K = T.k, U = [...T.cellAt], len = hypot(T.at[0] - A.at[0], T.at[1] - A.at[1]), self = len < 30, h = max(96 * K, min(200 * K, len * .44)), DA = .66, X = [T.at[0] + cos(DA) * 37 * K, T.at[1] - sin(DA) * 37 * K], fy = ground(...U)[1];
  const sn = sun(s, {who: T, pal, seed: 2}), br = arch(s, {pal, seed: 3, n: 8}), lit = 術.pool(s, {cell: U, R: 3.1, pal, seed: 5, dark: .25}), hand = 術.pool(s, {cell: () => A.cellAt, R: 1.3, pal, seed: 4, dark: .2}), boom = impact(s, {pal, cell: U, at: X, dir: [cos(DA), -sin(DA)], T: HIT, pow: 1.3, n: 0, run: 0, R: 4.0, seed: 20, lamp: .30}), fl = swell(s, {pal, seed: 6, st: 1});
  gather(s, A, {pal, seed: 10, n: 70, T1: GO + .02, R: 1.1}); gather(s, T, {pal, seed: 11, n: 130, T0: IN, T1: DK - .02, R: 2.3, h: 46, gain: .8});
  火.motes(s, 260, 14, r => { const t0 = HIT + .10 + 1.05 * r() ** 1.2, a = -.9 + 2.4 * r(), v = 60 + 210 * r() ** 1.6, l = .45 + .45 * r(), z = 2.4 + 4.6 * r() ** 2, g = 1150, y1 = fy + (-16 + 42 * r()) * K, vx = cos(a) * v, vy = -abs(sin(a)) * v * .8; return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const H_ = (y1 - X[1]) / K, tb = (-vy + sqrt(vy * vy + 2 * g * H_)) / g; let y = X[1] + (vy * q + .5 * g * q * q) * K; if (q > tb) { const w = q - tb, vb = (vy + g * tb) * .36; y = y1 - (vb * w - .5 * g * w * w) * K; if (y > y1) y = y1; } return {x: X[0] + vx * q * K, y, size: z, stretch: 2.1, hot: 1.15 - .8 * j, gain: 2.1 * (1 - j)}; }; }, {pal});
  return t => {
    const q = t - HIT, Q = max(0, q), in_ = seg(t, IN, DK - .04) ** 1.7, up_ = t > ARR ? exp(-(t - ARR) * 9) : 0, b = q > 0 ? exp(-q * 4) : 0, off = 1 - smooth(seg(t, END - .5, END - .04)), blk = smooth(seg(t, IN + .06, DK - .02)) * (q < 0 ? 1 : 1 - smooth(seg(q, .10, .42))), c = smooth(seg(t, 0, .06)), fk = .86 + .14 * sin(t * 53) * sin(t * 31);
    s.dim((q < 0 ? .22 * smooth(seg(t, 0, .2)) + .34 * smooth(seg(t, IN, DK)) : .56 - .22 * smooth(seg(q, .06, .30))) * (1 - smooth(seg(t, HIT + .55, HIT + 1.25))), [(A.at[0] + 3 * T.at[0]) / 4, (A.at[1] + 3 * T.at[1]) / 4], 350 * K); boom.set(t);
    hand.set(1.1 * c * exp(-max(0, t - .20) * 8)); A.flash = .45 * c * exp(-max(0, t - .18) * 8);
    br.draw(t, !self && t > GO && t < .60 ? {a: [A.at[0], A.at[1] - 8 * K], b: [T.at[0], T.at[1] - 6 * K], h, go: seg(t, GO, ARR) ** .8, tl: seg(t, ARR - .04, ARR + .14), k: 1, heat: 1.4, pulse: [(t - ARR + .2) / .2].filter(v => v > -.2 && v < 1.15)} : null);
    sn.set(c * off, {cor: q < 0 ? (.55 + .9 * up_) * (1 - in_) + .40 * smooth(seg(t, DK - .08, DK)) : .40 + .45 * b, rc: q < 0 ? (.75 + .75 * up_) * (1 - in_) + .50 * in_ : .55 + .55 * b, hot: q < 0 ? .85 + .7 * up_ + .5 * in_ * (1 - smooth(seg(t, DK - .06, DK))) : .7 + .5 * b, rim: q < 0 ? .45 + .65 * in_ : 1.2 * exp(-q * 2.2) + .22, dark: .93 * blk, dia: q < 0 ? .20 * smooth(seg(t, HIT - .10, HIT)) : (.80 + 2.6 * exp(-q * 3.2)) * fk, da: DA});
    fl.draw(q > 0 ? [{p: [ground(U[0] - 2.2, U[1] + .5), ground(U[0] + 2.8, U[1] - .6)], w: 400 * K, a: (.30 * exp(-q * 9) + .40 * smooth(seg(q, .05, .22)) * exp(-max(0, q - .2) * 2.6) + .08) * off, heat: .72}] : []);
    lit.set((q < 0 ? (.35 + .5 * up_) * (1 - in_) : .24 + .36 * smooth(seg(q, .05, .2)) * exp(-max(0, q - .2) * 3)) * off); T.flash = q < 0 ? (.06 + .25 * up_) * (1 - in_) : .45 * smooth(seg(q, .10, .30)) * exp(-max(0, q - .25) * 4); T.px(q > 0 ? -cos(DA) * 8 * exp(-q * 8) * min(1, q / .03) * K : 0, q > 0 ? sin(DA) * 5 * exp(-q * 8) * min(1, q / .03) * K : 0);
  };
}

return { info, build };
};
