// 試す/enshutsu/utsusu.mjs が、VFX支部の「嵐芯_探索者」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, rng, ground} = yobu("舞台");
const 術 = yobu("部品_術");
const {stormEye} = yobu("部品_嵐窓");
const {aura} = yobu("部品_体");
const {bead, SEAB} = yobu("部品_血");
const 雷 = yobu("部品_雷");
const {splash: umi} = yobu("部品_水");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min} = Math, TAU = PI * 2;
const info = {sec: 2.9, HIT: 1.46, stops: [[1.495, .10]], light: 1, bloom: .34};
function build(s) {
  const {A, B, C, D} = s.actor, T = 術.ally(s), pal = PAL.海白, sea = PAL.海, sky = {core: [.86, .98, 1], mid: [.20, .66, .92], deep: [.085, .185, .300]}, zap = {pal: PAL.雷, sub: PAL.海}; A.cell(5.5, 8.5); T.cell(9.5, 8.5); if (T !== C) C.cell(12.8, 6.2); D.cell(13.6, 10.6);
  const Q = [...T.cellAt], K = T.k, t0 = [...T.at], f = ground(...Q), HIT = 1.46, END = 2.9, R = rng(19), hp = [t0[0] + 34 * K, t0[1] - 6 * K], BT = [.34, .62, .84, 1.00, 1.12, 1.22, 1.30, 1.37], IN = .98;
  const lit = 術.pool(s, {cell: Q, R: 4.2, pal: sea, seed: 5, dark: .2}), zl = 術.pool(s, {cell: Q, R: 4.6, pal: PAL.雷, seed: 7, dark: 0}), eye = stormEye(s, {cell: Q, R: 2.7, D: 1.05, seed: 3, pal: sky, zap: PAL.雷}), au = aura(s, T, sea);
  const FL = BT.map((T0, i) => { const a = i * 2.4 + 2.2, r = [1.5, 1.35, 1.5, 1.2, 1.1, .9, .7, .5][i]; return {T0, x: cos(a) * r, y: sin(a) * r - .4}; });
  雷.skyBolt(s, {t0: HIT - 2 / 60, to: () => [hp[0], hp[1] + 14 * K], size: .84, strikes: 3, floor: .5, ...zap, seed: 21}); 雷.cling(s, {t0: HIT, t1: 2.10, actor: T, power: 1.15, ...zap, seed: 3}); 雷.cling(s, {t0: 2.08, t1: 2.62, actor: T, power: .55, ...zap, seed: 4});
  umi(s, {cell: Q, T: HIT - .03, size: 1.9, power: .92, wet: .6, lit: t => .9 * (1 - seg(t, HIT + .1, HIT + .6)), seed: 6});
  bead(s, 64, 41, (r, i) => { const a = r() * TAU, d = 1.9 * Math.sqrt(r()) * (1 - .5 * i / 64), [x, y] = ground(Q[0] + cos(a) * d, Q[1] + sin(a) * d), b = IN - .06 + .36 * r(), L = HIT - .01 - b, z = (5 + 11 * r() ** 2.5) * K, bw = (r() - .5) * 60 * K; return t => { const q = (t - b) / L; if (q <= 0 || q >= 1) return null; const e = q ** 2.1, u = 1 - e; return {x: mix(x, hp[0], e) + bw * e * u * 2, y: mix(y, hp[1], e ** .9) - 34 * K * sin(PI * min(1, q * 1.1)) * u, size: z * (1 - .4 * e), stretch: 1.25, hot: .15 + .5 * e, a: min(1, q * 7)}; }; }, {pal, body: SEAB});
  bead(s, 34, 33, r => { const T0 = HIT + .34 + .9 * r(), x = hp[0] + (r() - .5) * 26 * K, y = hp[1] + 8 * K, z = (5 + 6 * r()) * K, fy = f[1] + (r() - .4) * 16 * K; return t => { const q = t - T0, yy = y + 640 * q * q * K; return q <= 0 || yy > fy ? null : {x, y: yy, size: z, stretch: 1.3, hot: .1, a: 1}; }; }, {pal, body: SEAB});
  const W = t => 1.5 * t + 2.7 * max(0, t) ** 3;
  return t => {
    const z = t - HIT, b = z > 0 ? exp(-z * 4.5) : 0, off = 1 - smooth(seg(t, END - .6, END - .05)), g = (1 - exp(-max(0, t - .04) * 7.5)), in_ = seg(t, IN, HIT + .01) ** 2.1, e = seg(t, .3, HIT);
    const fl = FL.map(o => { const q = t - o.T0; return [o.x * (1 - in_), o.y * (1 - in_), q < 0 ? 0 : (1.5 * exp(-q * 16) + (q > .055 ? 1.1 * exp(-(q - .055) * 11) : 0))]; }).filter(o => o[2] > .02).sort((a, b) => b[2] - a[2]).slice(0, 3), fk = z < 0 ? fl.reduce((m, o) => max(m, o[2]), 0) : 0;
    s.dim((.40 * smooth(seg(t, 0, .3)) + .20 * in_ * (z < 0 ? 1 : 0)) * (1 - smooth(seg(t, 1.95, 2.6))), [t0[0], t0[1]], 420 * K);
    eye.set({r: z < 0 ? 2.7 * g * (1 - in_) + .02 : 0, sp: -W(t), core: .22 + .55 * e ** 1.6 + .35 * in_, fl, lift: in_});
    lit.set((z < 0 ? .20 * g - .08 * in_ : .42 * b + .18) * off); zl.set(z < 0 ? (.20 - .12 * in_) * fk : .45 * exp(-z * 8)); au.set((z < 0 ? .5 * in_ : .8 * b + .34) * off, 226, 254); T.flash = .22 * fk + .8 * (z > 0 ? exp(-z * 9) : 0); A.flash = T === A ? T.flash : .4 * exp(-t * 7);
  };
}

return { info, build };
};
