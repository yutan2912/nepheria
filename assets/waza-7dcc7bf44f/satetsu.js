// 試す/enshutsu/utsusu.mjs が、VFX支部の「蹉跌」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {tile} = yobu("部品_残像");
const {threads} = yobu("部品_糸");
const {tempo} = yobu("部品_間");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.35, HIT: .34, light: .8, bloom: .26};
function act(s) {
  const {A, B, C, D} = s.actor; A.cell(5.5, 8.5); C.cell(10.5, 8.5); B.cell(4.2, 6.1); D.cell(13.4, 10.2);
  const P = [...A.cellAt], G = [...C.cellAt], L = hypot(G[0] - P[0], G[1] - P[1]) || 1, e = [(G[0] - P[0]) / L, (G[1] - P[1]) / L], pal = PAL.銀, HIT = .235, END = 1.1, GO = .03, ARR = GO + .03 + .013 * L, K = C.k, sd = [sign(P[0] - G[0]) || -1, sign(P[1] - G[1]) || -1], on = (u, v, h) => { const g = ground(u, v); return [g[0], g[1] - h * K]; };
  const W = [[0, -.40, .05, 0], [1, .42, -.06, .03], [0, .43, -.04, .055], [1, -.38, .07, .08]].map(([f, o, sl, d]) => ({f, o, sl, t0: ARR - .01 + d, pt: q => { const a = (f ? sd[1] : sd[0]) * mix(.92, -.92, q), b = o + sl * a; return f ? on(G[0] + b, G[1] + a, 7) : on(G[0] + a, G[1] + b, 7); }})), str = threads(s, {pal, seed: 2}), low = 流.band(s, {pal, seed: 3, er: 0, core: .3, full: .8, wpx: 38, taper: [.6, .1], thin: [.05, .3], layer: 'floor'}), glow = 術.pool(s, {cell: G, R: 1.45, pal, seed: 4, dark: .3}), base = tile(s, {cell: G, pal, edge: PAL.銀.core, seed: 5}), hand = 術.pool(s, {cell: P, R: .9, pal, seed: 6, dark: .2}), snap = 流.rays(s, {cell: G, R: 1.6, pal, seed: 7, fall: .8, bend: .15, hot: .95});
  火.motes(s, 84, 8, (r, i) => { const w = W[i % 4], q = r(), sg = r() < .5 ? -1 : 1, v = .1 + .55 * r(), l = .16 + .3 * r(), z = 2.5 + 4.5 * r() ** 2, h = 7 + 10 * r(); return t => { const u = t - HIT, j = u / l; if (j <= 0 || j >= 1) return null; const p = w.pt(q), k = v * 97 * K * blast(u, 8) * sg; return {x: p[0] + (w.f ? k : k * .25), y: p[1] - h * j * .5 + (w.f ? 0 : k * .4), size: z, stretch: 2.2, hot: 1 - .5 * j, gain: 2 * (1 - j)}; }; }, {pal, layer: 'floor'});
  return t => {
    const z = t - HIT, off = 1 - smooth(seg(t, END - .45, END - .05)), hd = seg(t, GO, ARR), list = [];
    hand.set(.6 * smooth(seg(t, 0, .03)) * exp(-max(0, t - .06) * 12));
    const tl = smooth(seg(t, ARR, ARR + .14)); if (hd > .02 && tl < .98) { const run = (o, m) => on(mix(P[0], G[0], m) - e[1] * o * (1 - m * .3), mix(P[1], G[1], m) + e[0] * o * (1 - m * .3), 5), end = 1 - .42 / L; for (const o of [-.16, .05, .2]) list.push({p: Array.from({length: 17}, (_, i) => run(o, mix(tl, hd, i / 16) * end)), w: 15 * K, a: .9 * (1 - tl), heat: 1.05, x: o * 9, gl: hd < 1 ? 1 : -9}); low.draw([{p: Array.from({length: 17}, (_, i) => run(0, mix(max(tl, hd - .6), hd, i / 16) * end)), w: 38 * K, age: 0, a: 1 - tl, heat: .9}]); } else low.draw([]);
    for (const w of W) { const g = easeOut(seg(t, w.t0, w.t0 + .05)); if (g <= 0) continue; const loose = (1 - smooth(seg(t, w.t0 + .02, HIT))) * 7, q = t - w.t0 - .05; list.push({p: Array.from({length: 15}, (_, i) => { const m = g * i / 14, p = w.pt(m); return [p[0], p[1] + loose * sin(m * PI) * K + (z > 0 ? 2.2 * sin(z * 130 + w.o * 9) * sin(m * PI) * exp(-z * 9) : 0)]; }), w: 19 * K, a: off, heat: z > 0 ? .72 + 1.15 * exp(-z * 6) : .95, x: w.o * 20, gl: q > 0 && q < .4 ? q / .16 : g < 1 ? 1 : z > .25 ? ((z - .25) * 1.5 + w.o) % 1.6 : -9}); }
    str.draw(list); glow.set(z > 0 ? (.85 * exp(-z * 4) + .22) * off : .35 * smooth(seg(t, ARR, HIT))); base.set(z > 0 ? (.7 * exp(-z * 5) + .12) * off : .2 * smooth(seg(t, ARR, HIT)), 1.2); snap.set(z > 0 ? .95 * exp(-z * 8) : 0, {go: mix(1.5, .7, smooth(seg(z, 0, .16))), flow: 6 * smooth(seg(z, 0, .2)), core: 0});
    if (z > 0) { const a = C.at[0] - A.at[0]; C.px(-sign(a || 1) * 8 * exp(-z * 9), 3 * exp(-z * 9)); C.turn(1, -sign(a || 1) * .11 * exp(-z * 7)); C.flash = .45 * exp(-z * 10); const st = .4 * off; C.tint = [1 - .36 * st, 1 - .28 * st, 1]; }
  };
}
const build = tempo(act, [[0,0],[0.05,0.03],[0.16,0.12],[0.33,0.225],[0.35,0.245],[1.35,1.1]]);

return { info, build };
};
