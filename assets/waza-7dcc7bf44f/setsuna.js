// 試す/enshutsu/utsusu.mjs が、VFX支部の「刹那の完備」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const 晶 = yobu("部品_晶");
const {AURA} = yobu("部品_脈");
const {tempo} = yobu("部品_間");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt} = Math, TAU = PI * 2;
const info = {sec: 1.7, HIT: .67, light: .8, bloom: .28};
function act(s) {
  const {A, B, C, D} = s.actor; A.cell(8.5, 8.5); B.cell(4.6, 10.9); C.cell(12.9, 7.4); D.cell(13.8, 4.6);
  const [U, V] = A.cellAt, F = A.foot, T3 = [.02, .12, .22], HIT = .58, END = 1.5;
  const gem = 晶.facets(s, {cell: [U, V], pal: PAL.MP, seed: 3, R: 2.15, rr: [.78, 1.28, 1.80]}), flow = 流.rays(s, {cell: [U, V], R: 3.1, pal: PAL.MP, seed: 4, fall: 1.1, bend: .22, hot: 1.05}), pool = 術.pool(s, {cell: [U, V], R: 1.5, pal: PAL.MP, seed: 5, dark: .25});
  const aura = s.quad({size: 10, layer: 'floor', frag: AURA, u: {k: 0, s1: PAL.MP.core, s2: PAL.MP.mid, s3: PAL.青紫.mid}});
  火.motes(s, 190, 9, r => { const a = r() * TAU, d = 1.1 + 1.9 * r(), t1 = .36 + .22 * r(), l = .16 + .12 * r(), z = 3 + 6 * r() ** 2, h = 10 + 90 * r() * r(); return t => { const j = (t - t1 + l) / l; if (j <= 0 || j >= 1) return null; const k = 1 - j ** 1.8, [x, y] = ground(U + cos(a) * d * k, V + sin(a) * d * k); return {x, y: y - h * k - 30 * (1 - k), size: z, stretch: 2, hot: .6 + .5 * j, gain: 2.1 * min(1, j * 4)}; }; }, {pal: PAL.MP});
  火.motes(s, 70, 10, r => { const a = r() * TAU, d = .2 + .45 * sqrt(r()), t0 = HIT + .35 * r(), l = .45 + .4 * r(), h = 60 + 120 * r(), z = 3 + 5 * r() ** 2; return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const [x, y] = ground(U + cos(a) * d, V + sin(a) * d); return {x, y: y - h * (1 - (1 - j) ** 1.6), size: z * (1 - .4 * j), stretch: 1.4, hot: 1 - .6 * j, gain: 1.9 * min(1, j * 8) * (1 - j)}; }; }, {pal: PAL.MP});
  return t => {
    const q = t - HIT, on = T3.map(a => t - a), fold = seg(t, .36, HIT) ** 1.5; let hit = 0; for (const a of T3) hit += t > a ? exp(-(t - a) * 15) : 0;
    if (q < 0) gem.set(1, on, fold); else { gem.set(.85 * (1 - smooth(seg(t, END - .6, END - .06))), [q, -1, -1], 0); gem.u.rr = [.62, .62, .62]; } if (q < 0) gem.u.rr = [.78, 1.28, 1.80]; flow.set(1.05 * smooth(seg(t, .26, .40)) * (q < 0 ? 1 : exp(-q * 18)), {go: mix(3.1, 1.3, smooth(seg(t, .36, HIT))), flow: 2.2 * t + 15 * max(0, t - .24) ** 2 * 3, core: 1.1 * seg(t, .4, HIT) ** 2});
    pool.set((.30 * hit + .5 * seg(t, .36, HIT) * (q < 0) + (q > 0 ? 1.1 * exp(-q * 2.6) : 0)) * (1 - smooth(seg(t, END - .5, END - .05))), -1, 0);
    const au = (q < 0 ? .7 * seg(t, .38, HIT) ** 1.5 : 1.25 * exp(-q * 2.4)) * (1 - smooth(seg(t, END - .5, END - .05))); aura.on = au > .003; aura.set(A.at[0], A.at[1] - 4, 220, 245); aura.u.k = au;
    A.flash = min(.85, .14 * hit + .35 * seg(t, .42, HIT) ** 2 * (q < 0) + (q > 0 ? .8 * exp(-q * 6) : 0)); const g = q > 0 ? exp(-q * 2.2) : seg(t, .4, HIT); A.tint = [1 - .24 * g, 1 - .02 * g, 1 + .22 * g];
  };
}
const build = tempo(act, [[0,0],[0.58,0.5],[0.67,0.58],[1.7,1.5]]);

return { info, build };
};
