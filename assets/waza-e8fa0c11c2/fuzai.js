// 試す/enshutsu/utsusu.mjs が、VFX支部の「不在証明」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, rng, stand} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {tempo} = yobu("部品_間");
const {PAL: スゥ} = yobu("部品_スゥ色");
const {ghost, tile} = yobu("部品_残像");
const {sin, cos, exp, PI, max, min, floor} = Math, TAU = PI * 2;
const info = {sec: 1.9, HIT: .82, light: .8, bloom: .26};
function act(s) {
  const {A, B, C, D} = s.actor; A.cell(8.5, 8.5); B.cell(4.6, 10.9); C.cell(12.9, 7.4); D.cell(13.8, 4.6);
  const [U, V] = A.cellAt, K = A.k, CUT = .17, HIT = .60, END = 1.45, pal = スゥ.藍, edge = スゥ.真鍮.mid;
  const grid = 術.warpGrid(s, {cell: [U, V], R: 2.9, seed: 2});
  const at = [[-2, 0], [1, -1], [1, 2], [-1, 1], [2, 0], [0, -2], [-1, -1], [2, 1]].map(([x, y], i) => ({c: [U + x, V + y], t0: CUT + .005 + .042 * i, l: .125 + .03 * (i % 3)})).sort((p, q) => p.c[1] - q.c[1]);
  const G = at.map((o, i) => ({...o, q: stand(...o.c), g: ghost(s, {who: A, pal, edge, seed: i + 2, layer: o.c[1] < V ? 'floor' : 'front'}), f: tile(s, {cell: o.c, pal, edge, seed: i + 3})}));
  const own = ghost(s, {who: A, pal, edge, seed: 11, nb: 8}), dbl = [1, 2].map(i => ghost(s, {who: A, pal, edge, seed: 12 + i, layer: 'floor', nb: 8})), here = tile(s, {cell: [U, V], pal, edge, seed: 15});
  const P = rng(5); 火.motes(s, 170, 6, (r, i) => { const o = i % 3 ? G[i % G.length] : {q: stand(U, V), t0: i % 2 ? CUT : HIT}, side = r() < .5 ? -1 : 1, v = 26 + 84 * r(), h = (r() - .5) * 62, t0 = o.t0 + .03 * r(), l = .16 + .26 * r(), z = 2.5 + 5 * r() ** 2; return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; return {x: o.q.x + side * (16 + v * blast(t - t0, 9)), y: o.q.y + h, size: z, stretch: 2.4, hot: 1 - .6 * j, gain: 2.1 * (1 - j)}; }; }, {pal: スゥ.藍});
  const hz = 火.haze(s, {size: 300});
  return t => {
    const q = t - CUT, z = t - HIT, c = smooth(seg(t, 0, CUT)), mid = q > 0 && z < 0, off = 1 - smooth(seg(t, END - .55, END - .05));
    grid.set(smooth(seg(t, 0, .10)) * (1 - smooth(seg(t, HIT + .05, HIT + .55))), {amt: q < 0 ? 1.5 * c * c : z < 0 ? 1.5 * exp(-q * 7) - .30 * (1 - exp(-q * 7)) : -.30 * exp(-z * 6) * cos(z * 11), tw: 0, sz: .5 + .5 * c, in_: z < 0 ? .25 + .4 * c : .65 * exp(-z * 4), rg: 2.9 * blast(max(0, q), 5), rk: q > 0 ? .30 * exp(-q * 4) : 0});
    for (const {c: cc, q: p, g, f, t0, l} of G) { const u = (t - t0) / l, on = u > 0 && u < 1, i = smooth(seg(t, t0, t0 + .045)), o = smooth(seg(t, t0 + l - .05, t0 + l)); g.set([p.x, p.y], p.k, on ? {k: 1.0, op: i * (1 - o), sl: .95 * (1 - i) - .95 * o} : {k: 0}); f.set(u > 0 ? .9 * smooth(seg(t, t0, t0 + .03)) * exp(-max(0, t - t0 - l * .6) * 9) : 0, min(1.2, 1.4 * i)); }
    const back = smooth(seg(t, HIT - .02, HIT + .085)), sl = q < 0 ? .22 * seg(t, CUT - .05, CUT) : z < -.02 ? .22 + .55 * smooth(seg(q, 0, .06)) : .77 * (1 - back);
    own.set([A.at[0], A.at[1]], K, {k: q < -.05 ? 0 : z < -.02 ? .45 + .55 * exp(-max(0, q) * 9) : (1.15 * exp(-max(0, z - .06) * 5)) * off, op: 1, sl});
    dbl.forEach((g, i) => { const k = z > .05 ? (.16 + .50 * exp(-(z - .05) * 3)) * off : 0, dx = (i ? 1 : -1) * (9 + 7 * sin(t * 5.2 + i * 2)) * K; g.set([A.at[0] + dx, A.at[1]], K, {k, op: 1, sl: .05 * sin(t * 7 + i)}); });
    here.set((mid ? .5 : z >= 0 ? 1.0 * exp(-z * 2.6) + .12 : .5 * c) * off, 1.2);
    A.alpha = q < 0 ? 1 : z < 0 ? .16 : mix(.16, 1, back); A.flash = z >= 0 ? .55 * exp(-z * 8) : .25 * c;
    hz.on = t < HIT + .3; hz.set(A.at[0], A.at[1], 330 * K, 260 * K); hz.u.k = q < 0 ? 9 * c : 9 * exp(-q * 5) + (z > 0 ? 7 * exp(-z * 9) : 0);
  };
}
const build = tempo(act, [[0,0],[0.26,0.17],[0.82,0.6],[1.9,1.45]]);

return { info, build };
};
