// 試す/enshutsu/utsusu.mjs が、VFX支部の「翻身」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeIn, blast, ground, stand} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {ghost} = yobu("部品_残像");
const {tempo} = yobu("部品_間");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.8, HIT: .235, light: .8, bloom: .26};
function act(s) {
  const {A, B, C, D} = s.actor; A.cell(6.5, 8.5); C.cell(9.5, 8.5); B.cell(4.2, 5.9); D.cell(5.3, 9.6);
  const P = [...A.cellAt], G = [...C.cellAt], L = hypot(G[0] - P[0], G[1] - P[1]) || 1, e = [(G[0] - P[0]) / L, (G[1] - P[1]) / L], n = [-e[1], e[0]], KICK = 7 * F1, LAND = KICK + 2 * F1, END = 1.25, pal = PAL.銀, neg = [-e[0], -e[1]], qP = stand(...P);
  const on = (x, y = 0, h = 0) => { const u = P[0] + e[0] * x + n[0] * y, v = P[1] + e[1] * x + n[1] * y, q = stand(u, v), g = ground(u, v); return [g[0], g[1] - h * q.k]; };
  const shell = ghost(s, {who: A, pal, edge: PAL.白風.mid, seed: 2, nb: 9, rim: 1}), twist = 流.rays(s, {cell: P, R: 1.9, pal, seed: 3, fall: .8, bend: 1.5, hot: 1.0}), skid = 流.rays(s, {cell: G, R: 1.9, pal, dir: e, wid: .7, seed: 4, fall: 1.1, bend: .2, hot: 1.0}), g0 = 術.pool(s, {cell: P, R: 1.3, pal, seed: 5, dark: .25}), g1 = 術.pool(s, {cell: G, R: 1.3, pal, seed: 6, dark: .25});
  const silk = 流.band(s, {pal, seed: 7, er: 0, core: .35, full: .95, dark: .55, wpx: 105, taper: [.42, .16], thin: [.05, .25]}), hem = 流.band(s, {pal, seed: 8, er: 0, core: .8, full: .7, wpx: 30, taper: [.42, .12], thin: [.05, .1]}), low = 流.band(s, {pal, seed: 9, er: 0, core: .2, full: .8, wpx: 60, taper: [.42, .16], thin: [.05, .25], layer: 'floor'});
  火.motes(s, 130, 10, r => { const m = r(), t0 = LAND + .02 + .26 * m + .05 * r(), l = .3 + .45 * r(), z = 2.5 + 4.5 * r() ** 2, y = (r() - .5) * .5, h = 18 + 62 * r(), dr = .15 + .45 * r(); return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const [x, yy] = on(L * m + dr * blast(q, 4), y, h * (1 - .55 * j * j)); return {x, y: yy, size: z, stretch: 1.5, hot: .95 - .5 * j, gain: 1.8 * (1 - j)}; }; }, {pal});
  return t => {
    const q = t - KICK, z = t - LAND, c = smooth(seg(t, 0, KICK)), off = 1 - smooth(seg(t, END - .55, END - .05)), here = z > -F1 * .5, gone = q > F1 * .5 && !here;
    twist.set((.35 + .95 * c) * smooth(seg(t, 0, .04)) * (q < 0 ? 1 : exp(-q * 14)), {go: mix(1.9, 1.0, c), flow: 4 * t + 60 * t * t, core: .6 * c * c});
    const fall = smooth(seg(q, .16, .46)); shell.set([qP.x - 10 * fall * e[0] * qP.k, qP.y + 9 * fall * qP.k], qP.k, {k: q > F1 * .5 && q < .5 ? (.95 - .35 * fall) * (1 + .35 * exp(-q * 14)) : 0, op: 1 - fall, sl: .06 + .10 * smooth(seg(q, 0, .16)) + .55 * fall});
    if (q > F1 * .5 && z < .5) { const tx = L * easeIn(seg(z, .03, .34)) * .98, hx = L - .04, N = 30, end = 1 - smooth(seg(z, .22, .48)), wv = (x, a, f) => a * sin(x / L * PI) * sin(x * 1.7 - t * 9 + f), path = (o, h, a, f) => Array.from({length: N + 1}, (_, i) => { const x = mix(tx, hx, i / N); return on(x, o + wv(x, .13, f), h + wv(x, a, f + 1.3)); }), len = (hx - tx) / L;
      silk.draw([{p: path(0, 46, 16, 0), w: mix(40, 104, min(1, len * 1.6)), age: 0, a: m => end * (here ? 1 : min(1, (1 - m) * 5)), heat: .95, x: tx}]); hem.draw([{p: path(.10, 78, 18, .5), w: 26, age: 0, a: m => end * (here ? 1 : min(1, (1 - m) * 5)), heat: 1.1, x: 3}, {p: path(-.06, 14, 12, .9), w: 24, age: 0, a: m => end * .9 * (here ? 1 : min(1, (1 - m) * 5)), heat: 1.05, x: 6}]); low.draw([{p: path(0, 2, 0, 0), w: 52, age: 0, a: end * .7, heat: .8, x: 9}]); } else { silk.draw([]); hem.draw([]); low.draw([]); }
    if (here) skid.set(.95 * exp(-max(0, z) * 6), {go: 1.7 * blast(max(0, z), 9), hole: -.3 + 1.4 * smooth(seg(z, .05, .5)), flow: -1.2 * blast(max(0, z), 5), core: 0}); else skid.set(0);
    g0.set(q < 0 ? .6 * c : .6 * exp(-q * 4)); g1.set(here ? (.2 + .8 * exp(-max(0, z) * 3)) * off : 0);
    A.cell(...(here ? G : P)); A.alpha = gone ? 0 : 1; A.flash = here ? .8 * exp(-max(0, z) * 9) : .55 * c * c; C.alpha = 0;
  };
}
const build = tempo(act, [[0,0],[0.2,0.1167],[0.235,0.15],[0.8,0.45],[1.8,1.25]]);

return { info, build };
};
