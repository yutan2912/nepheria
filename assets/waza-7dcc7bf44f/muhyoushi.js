// 試す/enshutsu/utsusu.mjs が、VFX支部の「無拍子」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, rng, ground, stand} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {ghost} = yobu("部品_残像");
const {tempo} = yobu("部品_間");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.65, HIT: .519, light: .8, bloom: .26};
function act(s) {
  const {A, B, C, D} = s.actor; A.cell(8.5, 8.5); B.cell(4.6, 10.9); C.cell(12.9, 7.4); D.cell(13.8, 4.6);
  const [U, V] = A.cellAt, K = A.k, at = [A.at[0], A.at[1]], pal = PAL.付与, edge = PAL.白風.mid, HIT = .235, OUT = .37, BACK = OUT + 2 * F1, END = 1.25, off = [1.0, .12], W = [U + off[0], V + off[1]], on = (x, y, h) => { const q = stand(U + x, V + y), g = ground(U + x, V + y); return [g[0], g[1] - h * q.k]; };
  const copy = ghost(s, {who: A, pal, edge, seed: 2, layer: 'floor', nb: 9, rim: 1}), dbl = [1, 2].map(i => ghost(s, {who: A, pal, edge, seed: 4 + i, layer: 'floor', nb: 8, rim: 1}));
  const g0 = 術.pool(s, {cell: [U, V], R: 1.35, pal, seed: 5, dark: .2}), g1 = 術.pool(s, {cell: W, R: 1.1, pal, seed: 6, dark: .2}), slip = 流.rays(s, {cell: [U + off[0] * .5, V + off[1] * .5], R: 1.5, pal, dir: [off[0], off[1]].map(v => v / hypot(...off)), wid: .7, seed: 7, fall: 1, bend: .1, hot: 1.1});
  const wind = 流.band(s, {pal: PAL.白風, seed: 8, er: 0, core: .0, full: .62, dark: .35, wpx: 110, taper: [.5, .22], thin: [.1, .18]}), thin = 流.band(s, {pal: PAL.白風, seed: 9, er: 0, core: .15, full: .75, dark: .25, wpx: 40, taper: [.5, .35], thin: [.05, .25]}), dust = 流.fog(s, {cell: [U, V], R: 2.7, pal: PAL.砂, light: PAL.付与.mid, dir: [0, 1], wid: .75, seed: 10});
  const wa = ground(U, V - 1), wb = ground(U, V + 1), wl = hypot(wb[0] - wa[0], wb[1] - wa[1]), wd = [(wb[0] - wa[0]) / wl, (wb[1] - wa[1]) / wl];        // 風の向き(画面)
  const R = rng(3), gs = Array.from({length: 8}, (_, i) => ({y: (i % 2 ? 1 : -1) * (.10 + .07 * i), h: 10 + 86 * R(), w: 18 + 30 * R(), t0: HIT - .05 + .05 * R(), len: 1.3 + 1.1 * R(), a: .32 + .34 * R()}));
  火.motes(s, 150, 11, r => { const a = r() * TAU, d = 30 * sqrt(r()), x0 = at[0] + cos(a) * d * K, y0 = at[1] + sin(a) * d * K, t0 = HIT + .05 * r(), l = .22 + .4 * r(), v = 60 + 210 * r(), z = 2.6 + 5 * r() ** 2, dy = (r() - .5) * 46; return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const f = v * blast(q, 4.5); return {x: x0 + dy * j + wd[0] * f, y: y0 + wd[1] * f, size: z, stretch: 2.2, hot: 1 - .55 * j, gain: 2 * (1 - j)}; }; }, {pal});
  return t => {
    const w = t - HIT, b = t - BACK, offK = 1 - smooth(seg(t, END - .5, END - .05)), pre = t < 0, away = !pre && t < OUT, here = pre || b > -F1 * .5;
    slip.set(away ? 1.1 * exp(-t * 9) : pre ? .55 * smooth(seg(t, -.30, -.02)) : 0, {go: 1.45, hole: -.2 + 1.2 * blast(t, 6), flow: -1.5 * blast(t, 6), core: 0});
    const br = smooth(seg(w, -.01, .11)); copy.set([at[0] + wd[0] * 80 * K * blast(max(0, w), 5), at[1] + wd[1] * 80 * K * blast(max(0, w), 5)], K, {k: !pre && w < .16 ? (.95 + .12 * sin(t * 120)) * (1 - .3 * br) : 0, op: 1 - br, sl: .05 + .95 * br});
    g0.set(pre ? .5 * smooth(seg(t, -.30, 0)) : (here ? .30 + .75 * exp(-b * 4) : .55 * exp(-max(0, w) * 7)) * offK); g1.set(pre ? 0 : away ? .8 * exp(-t * 2.2) : .5 * exp(-(t - OUT) * 12));
    if (w > -.07 && w < .42) { const x1 = mix(-3.6, 3.3, easeOut(seg(w, -.07, .09))), x0 = -3.6, N = 26; wind.draw([{p: Array.from({length: N + 1}, (_, i) => on(0, mix(x0, x1, i / N), 46)), w: min(112, (x1 - x0) * 34) * K, age: m => max(0, w - mix(-.07, .09, 1 - sqrt(max(0, 1 - m * (x1 - x0) / 6.9)))), a: m => min(1, m * 4) * (1 - smooth(seg(w, .09, .26))), heat: .62}]); } else wind.draw([]);
    thin.draw(gs.flatMap(g => { const q = t - g.t0; if (q <= 0 || q > .5) return []; const hx = -2.6 + 6.2 * blast(q, 6), a = g.a * smooth(seg(q, 0, .04)) * (1 - smooth(seg(q, .12, .36))); return [{p: Array.from({length: 15}, (_, i) => on(g.y, hx - g.len * (1 - i / 14), g.h)), w: g.w * K, age: 0, a: m => a * min(1, m * 2.5), heat: .85, x: g.y * 9}]; }));
    dust.set(w > 0 ? .8 * smooth(seg(w, 0, .05)) * (1 - smooth(seg(w, .2, .7))) : 0, {go: 2.4 * blast(w, 6), hole: -.6 + 1.8 * smooth(seg(w, .05, .7)), flow: 1.2 * blast(w, 4), lit: .8 * exp(-max(0, w) * 7)});
    dbl.forEach((g, i) => { const k = here && !pre ? (.20 + .55 * exp(-b * 5)) * offK : 0, dx = (i ? 1 : -1) * (7 + 26 * exp(-max(0, b) * 11) + 3 * sin(t * 31 + i * 2)) * K; g.set([at[0] + dx, at[1]], K, {k, op: 1, sl: .03}); });
    A.cell(...(here ? [U, V] : W)); A.alpha = away || here ? 1 : 0; A.flash = pre ? .15 * smooth(seg(t, -.30, 0)) : here ? .8 * exp(-b * 9) : .65 * exp(-t * 10);
  };
}
const build = tempo(act, [[0,-0.2],[0.2,0],[0.46,0.19],[0.64,0.33],[0.72,0.4],[1.65,1.25]]);

return { info, build };
};
