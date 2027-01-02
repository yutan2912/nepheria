// 試す/enshutsu/utsusu.mjs が、VFX支部の「嵐芯_探索者」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, rng, ground} = yobu("舞台");
const 術 = yobu("部品_術");
const {aura} = yobu("部品_体");
const {brush, bead, mist, SEA, SEAB, CLOUD} = yobu("部品_血");
const 雷 = yobu("部品_雷");
const {splash: umi} = yobu("部品_水");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2, floor} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.3, HIT: 1.06, stops: [[1.095, .10]], light: 1, bloom: .34};
function build(s) {
  const {A, B, C, D} = s.actor, T = 術.ally(s), pal = PAL.海白, sea = PAL.海, sky = {core: [.90, .97, 1], mid: [.36, .62, .90], deep: [.05, .13, .26]}, zap = {pal: PAL.雷, sub: PAL.海}; A.cell(5.5, 8.5); T.cell(9.5, 8.5); if (T !== C) C.cell(12.8, 6.2); D.cell(13.6, 10.6);
  const Q = [...T.cellAt], K = T.k, t0 = [...T.at], f = ground(...Q), HIT = 1.06, END = 2.3, R = rng(19), hp = [t0[0] + 34 * K, t0[1] - 6 * K], BT = [.26, .46, .62, .75, .86, .95];
  const fb = brush(s, {pal, seed: 2, max: 900, layer: 'floor', body: SEA}), hb = brush(s, {pal, seed: 3, max: 900, body: SEA}), cl = mist(s, {cell: Q, R: 3.1, pal: sky, seed: 4, dens: 1.15, body: CLOUD}), ch = mist(s, {cell: Q, R: 3.1, pal: sky, seed: 8, layer: 'front', dens: .5, body: CLOUD}), lit = 術.pool(s, {cell: Q, R: 2.7, pal: sea, seed: 5, dark: .35}), au = aura(s, T, sea), grid = 術.warpGrid(s, {cell: Q, R: 3.0, pal: sea, edge: pal.core, seed: 6});
  BT.forEach((T0, i) => { const a = i * 2.4 + .7, r = [1.6, 1.5, 1.3, 1.1, .9, .7][i], g = ground(Q[0] + cos(a) * r, Q[1] + sin(a) * r); 雷.bolt(s, {t0: T0, from: [g[0], g[1] - 18 * K], to: hp, size: .22 + .04 * i, strikes: 2, rough: .18, branches: 4, hit: 0, ...zap, seed: 10 + i}); });
  雷.skyBolt(s, {t0: HIT - 2 / 60, to: () => [hp[0], hp[1] + 14 * K], size: .72, strikes: 3, floor: .45, ...zap, seed: 21}); 雷.cling(s, {t0: HIT, t1: 1.62, actor: T, power: 1.1, ...zap, seed: 3}); 雷.cling(s, {t0: 1.60, t1: 2.08, actor: T, power: .55, ...zap, seed: 4});
  umi(s, {cell: Q, T: HIT - .03, size: 1.7, power: .86, wet: .6, lit: t => .9 * (1 - seg(t, HIT + .1, HIT + .6)), seed: 6});
  bead(s, 30, 33, r => { const T0 = HIT + .34 + .7 * r(), x = hp[0] + (r() - .5) * 26 * K, y = hp[1] + 8 * K, z = (5 + 6 * r()) * K, fy = f[1] + (r() - .4) * 16 * K; return t => { const q = t - T0, yy = y + 640 * q * q * K; return q <= 0 || yy > fy ? null : {x, y: yy, size: z, stretch: 1.3, hot: .1, a: 1}; }; }, {pal, body: SEAB});
  const SW = Array.from({length: 15}, (_, i) => ({a: i * 2.4 + .5 * R(), r: .70 + 1.30 * R(), sp: .75 + .55 * R(), w: 30 + 40 * R(), d: .10 * R(), h: 8 + 34 * R(), x: i})), W = t => 2.4 * t + 9.5 * max(0, t) ** 3.1;
  return t => {
    const z = t - HIT, Z = max(0, z), b = z > 0 ? exp(-z * 4.5) : 0, off = 1 - smooth(seg(t, END - .55, END - .05)), g = smooth(seg(t, .02, .30)), in_ = seg(t, .46, HIT) ** 2.0, fk = z < 0 ? BT.reduce((m, T0) => max(m, t >= T0 ? exp(-(t - T0) * 15) : 0), 0) : 0;
    s.dim((.34 * g + .10 * in_ * (z < 0 ? 1 : 0)) * (1 - smooth(seg(t, 1.5, 2.1))), [t0[0], t0[1]], 360 * K);
    const F = [], H = []; for (const o of SW) { const q = smooth(seg(t, o.d, o.d + .24)), e = min(1, max(0, in_ * 1.12 - o.d * .9)), rr = o.r * (1 - e) ** .9 + .04, th = o.a + W(t) * o.sp, span = (.50 + .85 * in_) * (1 + .3 * o.sp); if (q <= 0 || z > .02 || e > .985) continue; const P = Array.from({length: 17}, (_, i) => { const m = i / 16, a = th - span * (1 - m), [x, y] = ground(Q[0] + cos(a) * rr * (1 + .12 * (1 - m)), Q[1] + sin(a) * rr * (1 + .12 * (1 - m))); return [mix(x, hp[0], e ** 2.2), mix(y - o.h * q * K, hp[1], e ** 1.6)]; }); (e > .25 || sin(th - span * .5) > .15 ? H : F).push({p: P, w: o.w * (1 - .5 * e) * K, side: 1, hot: .34 + .6 * in_ + .6 * fk, dry: .30 + .2 * (1 - q), a: q, x: o.x}); }
    fb.draw(F); hb.draw(H);
    const cg = g * (z < 0 ? 1 : 1 - smooth(seg(z, 0, .16))), cr = mix(2.75, .7, in_ ** .8) * smooth(seg(t, -.08, .26)), sp = {go: cr, hole: -1, fl: 0, rt: -W(t) * .85, sh: 1.15}; cl.set(cg, {...sp, lit: .10 + .62 * fk + .25 * in_}); ch.set(.8 * cg * smooth(seg(t, .08, .34)), {...sp, go: cr * .92, hole: .5 * (1 - in_), lit: .06 + .5 * fk + .2 * in_});
    grid.set({k: .8 * in_ * (z < 0 ? 1 : 0) + 1.0 * b, amt: z < 0 ? .55 * in_ : -.35 * exp(-z * 7), tw: 0, sz: 1.1, in_: .15, rg: z > 0 ? 3.0 * blast(Z, 6) : -1, rk: .9 * b}); lit.set((.16 * g * (z < 0 ? 1 : 0) + .35 * fk + .95 * b + .22 * (z > 0 ? 1 : 0)) * off); au.set((.30 * in_ * (z < 0 ? 1 : 0) + .8 * b + .32 * (z > 0 ? 1 : 0)) * off, 226, 254); T.flash = .20 * fk + .8 * (z > 0 ? exp(-z * 9) : 0); A.flash = T === A ? T.flash : .4 * exp(-t * 7);
  };
}

return { info, build };
};
