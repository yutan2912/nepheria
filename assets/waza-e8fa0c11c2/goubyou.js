// 試す/enshutsu/utsusu.mjs が、VFX支部の「剛錨」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, rng, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {AURA} = yobu("部品_脈");
const {tile} = yobu("部品_残像");
const {threads} = yobu("部品_糸");
const {tempo} = yobu("部品_間");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.3, HIT: .44, light: .8, bloom: .26};
function act(s) {
  const {A, B, C, D} = s.actor; A.cell(8.5, 8.5); B.cell(4.6, 10.9); C.cell(12.9, 7.4); D.cell(13.8, 4.6);
  const [U, V] = A.cellAt, K = A.k, [X, Y] = A.at, O = ground(U, V), pal = PAL.銀, HIT = .22, END = 1.55;
  const grid = 術.warpGrid(s, {cell: [U, V], R: 2.3, pal, edge: PAL.銀.core, seed: 2}), base = tile(s, {cell: [U, V], pal, edge: PAL.銀.core, seed: 3}), line = threads(s, {pal, layer: 'floor', seed: 5}), post = ['floor', 'front'].map((layer, i) => 流.band(s, {pal, layer, seed: 15 + i, er: 0, core: .9, full: .95, wpx: 70, taper: [.5, .04], thin: [.08, .7]})), pool = 術.pool(s, {cell: [U, V], R: 1.6, pal, seed: 6, dark: .3}), dust = 流.fog(s, {cell: [U, V], R: 2.9, pal: PAL.砂, light: PAL.銀.mid, seed: 7}), slam = 流.rays(s, {cell: [U, V], R: 2.5, pal, seed: 8, fall: 1.1, bend: .05, hot: .9});
  const fall = ['floor', 'front'].map((layer, i) => 流.band(s, {pal, layer, seed: 9 + i, er: 0, core: .45, full: .9, wpx: 40, taper: [.55, .10], thin: [.05, .35]})), aura = s.quad({size: 10, layer: 'floor', frag: AURA, u: {k: 0, ...流.palU(pal)}});
  const Q4 = [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]].map(([a, b], i) => ({p: ground(U + a, V + b), front: b > 0, d: [.012, 0, .022, .008][i], x: i * 5})), E8 = [[-.5, 0], [.5, 0], [-.5, 1], [.5, 1]].flatMap(([o, f]) => [-1, 1].map(g => ({o, f, g, r: 1.5 + .9 * ((Math.abs(o * 7.3 + f * 3.1 + g * 1.7) * 3.7) % 1)})));
  const R = rng(12), F = Array.from({length: 9}, (_, i) => ({a: (i + .5) / 9 * TAU + .3 * R(), t0: .02 + .075 * R(), w: 22 + 20 * R(), top: 150 + 60 * R(), x: R() * 9}));
  火.motes(s, 170, 13, r => { const a = r() * TAU, v = .7 + 1.9 * r(), l = .2 + .4 * r(), t0 = HIT + .015 * r(), z = 2.6 + 5.5 * r() ** 2, h = 3 + 12 * r() ** 2; return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const k = .3 + v * blast(q, 7.5), [x, y] = ground(U + cos(a) * k, V + sin(a) * k); return {x, y: y - h * (1 - j), size: z, stretch: 2.4, hot: 1 - .55 * j, gain: 2 * (1 - j)}; }; }, {pal, layer: 'floor'});
  return t => {
    const z = t - HIT, off = 1 - smooth(seg(t, END - .55, END - .05)), c = smooth(seg(t, 0, HIT));
    for (const [i, m] of fall.entries()) m.draw(F.filter(f => (sin(f.a) > 0) === !!i).flatMap(f => { const u = seg(t, f.t0, HIT), hy = u ** 2.6, ty = max(0, (u - .18) / .82) ** 2.2, gone = 1 - smooth(seg(z, 0, .07)), x = X + cos(f.a) * 40 * K, y1 = O[1] + sin(f.a) * 13 * K, y0 = y1 - f.top * K; if (u <= .02 || gone <= 0) return []; const a = smooth(seg(u, .40, .72)) * gone, tp = z > 0 ? mix(ty, 1, seg(z, 0, .06)) : min(ty, hy - .05); return [{p: Array.from({length: 13}, (_, n) => [x, mix(y0, y1, mix(tp, hy, n / 12))]), w: f.w * K, age: 0, a, heat: .7 + .6 * hy, x: f.x}]; }));
    for (const [i, m] of post.entries()) m.draw(Q4.filter(q => q.front === !!i).flatMap(q => { const T = HIT + q.d, u = seg(t, T - .13, T), y = t - T, a = smooth(seg(u, .30, .62)) * (1 - smooth(seg(y, .10, .55))); if (u <= 0 || a <= .004) return []; const hy = u ** 2.4, top = 250 * K, ty = y > 0 ? smooth(seg(y, .02, .42)) * .96 : max(0, hy - .62); return [{p: Array.from({length: 13}, (_, n) => [q.p[0], q.p[1] - top * (1 - mix(ty, hy, n / 12))]), w: mix(46, 30, smooth(seg(y, 0, .25))) * K, age: 0, a, heat: y > 0 ? .75 + .9 * exp(-y * 9) : .8 + .5 * hy, x: q.x}]; }));
    line.draw(z > 0 ? E8.map((l, i) => { const g = l.r * easeOut(seg(z, .01, .26)), q = (z - .12) * 1.15 - i * .035, P = m => { const a = l.g * (.5 + g * m); return l.f ? ground(U + l.o, V + a) : ground(U + a, V + l.o); }; return {p: [0, .25, .5, .75, 1].map(P), w: 17 * K, a: off * (.95 - .25 * smooth(seg(z, .3, .9))), heat: .72 + .9 * exp(-z * 6), x: i * 3, gl: q > 0 ? q % .9 * 1.2 : -9}; }) : []);
    const sink = z < 0 ? .05 * c : mix(.62, .34, smooth(seg(z, .05, .5))) * off; grid.set((z < 0 ? .35 * c : 1) * off, {amt: sink, tw: 0, sz: .62, in_: z < 0 ? .2 * c : .16 + .5 * exp(-z * 4), rg: -1, rk: 0});
    base.set(z < 0 ? .25 * c : (1.35 * exp(-z * 3.2) + .40) * off, 1.2); pool.set(z < 0 ? .45 * c * c : (1.0 * exp(-z * 3.4) + .22) * off); slam.set(z > 0 ? .7 * exp(-z * 8) : 0, {go: 2.5 * blast(max(0, z), 11), hole: -.2 + 1.9 * smooth(seg(z, .02, .4)), flow: -2.0 * blast(max(0, z), 6), core: .8 * exp(-max(0, z) * 14)});
    dust.set(z > 0 ? .85 * smooth(seg(z, 0, .04)) * (1 - smooth(seg(z, .2, .8))) : 0, {go: 2.7 * blast(max(0, z), 6), hole: -.3 + 2.0 * smooth(seg(z, .05, .7)), flow: 1.2 * blast(max(0, z), 4), lit: .9 * exp(-max(0, z) * 6)});
    const au = z > 0 ? (.9 * exp(-z * 4) + .18) * off : .25 * c; aura.on = au > .003; aura.set(X, Y + 2, 206 * K, 226 * K); aura.u.k = au; A.px(0, z < 0 ? -2.5 * c : 5.5 * exp(-z * 16) + 2 * off * smooth(seg(z, 0, .05))); A.flash = z > 0 ? .75 * exp(-z * 8) : .25 * c;
  };
}
const build = tempo(act, [[0,0],[0.42,0.2],[0.45,0.23],[0.95,0.6],[2.3,1.55]]);

return { info, build };
};
