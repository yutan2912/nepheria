// 試す/enshutsu/utsusu.mjs が、VFX支部の「アニモ」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, easeOut, blast} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {gather} = yobu("部品_体");
const {impact} = yobu("部品_当たり");
const {sun, arch} = yobu("部品_陽");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.2, HIT: .40, HITS: [.40, .54, .70], stops: [[.745, .09]], light: .95, bloom: .34};
function build(s) {
  const {A, B, C, D} = s.actor, T = 術.ally(s), pal = PAL.付与; A.cell(5.5, 8.5); T.cell(9.5, 8.5); if (T !== C) C.cell(12.6, 6.4); D.cell(13.6, 10.4);
  const GO = .14, AR = [.40, .54, .70], END = 2.2, K = T.k, U = [...T.cellAt], len = hypot(T.at[0] - A.at[0], T.at[1] - A.at[1]), self = len < 30, h = max(96 * K, min(200 * K, len * .44));
  const sn = sun(s, {who: T, pal, seed: 2}), br = arch(s, {pal, seed: 3, n: 8}), lit = 術.pool(s, {cell: U, R: 2.7, pal, seed: 5, dark: .25}), hand = 術.pool(s, {cell: () => A.cellAt, R: 1.3, pal, seed: 4, dark: .2}), boom = impact(s, {pal, cell: U, at: T.at, dir: [0, -1], T: AR[2], pow: 1.05, n: 0, run: 0, R: 3.2, seed: 20, lamp: .7});
  gather(s, A, {pal, seed: 10, n: 130, T1: GO, R: 1.4});
  火.motes(s, 130, 11, r => { const a = r() * TAU, t0 = AR[(r() * 3) | 0] + .03 + .8 * r() ** 2, l = .5 + .6 * r(), z = 2.4 + 4.6 * r() ** 2, R_ = 40 + 44 * r(), v = 40 + 90 * r(), f = r() * TAU; return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; return {x: T.at[0] + (cos(a) * R_ * (1 + .35 * easeOut(j)) + 6 * sin(j * 4 + f)) * K, y: T.at[1] + (-abs(sin(a)) * R_ - v * easeOut(j)) * K, size: z * (1 - .4 * j), stretch: 1.3, hot: 1 - .6 * j, gain: 1.9 * min(1, j * 8) * (1 - j)}; }; }, {pal});
  return t => {
    const on = AR.map(x => t > x ? blast(t - x, 13) : 0), bt = AR.map((x, i) => t > x ? exp(-(t - x) * 6) * [.55, .7, 1][i] : 0), pk = max(...bt), sink = smooth(seg(t, 1.45, END - .06)), c = smooth(seg(t, 0, GO)), lp = (.36 * on[0] + .30 * on[1] + .34 * on[2]) * (1 - sink), off = 1 - smooth(seg(t, END - .45, END - .03));
    s.dim(.30 * smooth(seg(t, .02, .34)) * (1 - smooth(seg(t, 1.05, 1.8))), [(A.at[0] + 2 * T.at[0]) / 3, (A.at[1] + 2 * T.at[1]) / 3], 340 * K); boom.set(t);
    hand.set(1.1 * c * exp(-max(0, t - .62) * 7)); A.flash = .45 * c * exp(-max(0, t - .60) * 8);
    br.draw(t, !self && t > GO && t < 1.0 ? {a: [A.at[0], A.at[1] - 8 * K], b: [T.at[0], T.at[1] - 6 * K], h, go: seg(t, GO, AR[0] - .02) ** .8, tl: seg(t, AR[2] - .03, AR[2] + .17), k: 1, heat: 1.15, pulse: AR.map(x => (t - x + .24) / .24).filter(v => v > -.2 && v < 1.15)} : null);
    sn.set(t > AR[0] - .01 ? off : 0, {cor: (.70 * on[0] + .8 * pk) * (1 - .5 * sink), rc: (.34 + .66 * lp) * (.80 + .75 * pk) * (1 - .6 * sink), hot: .95 + .65 * pk, rim: (.55 * on[0] + .7 * pk) * (1 - .4 * sink)});
    lit.set((.26 * on[0] + .7 * pk) * off); T.flash = .06 * on[0] * off + .55 * pk ** 2;
  };
}

return { info, build };
};
