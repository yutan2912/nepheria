// 試す/enshutsu/utsusu.mjs が、VFX支部の「時を追い越す脈拍」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, rng, ground} = yobu("舞台");
const 術 = yobu("部品_術");
const {ghost} = yobu("部品_残像");
const {aura, risers} = yobu("部品_体");
const {swell} = yobu("部品_居合");
const {steam, brush} = yobu("部品_血");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2, floor} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.4, HIT: 1.56, HITS: [.22, .57, .84, 1.04, 1.19, 1.30, 1.38, 1.44, 1.49, 1.56], stops: [], light: .95, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.血; A.cell(6.5, 8.5); B.cell(4.4, 6.2); C.cell(11.4, 7.6); D.cell(12.4, 10.6);
  const P = [...A.cellAt], K = A.k, a0 = [...A.at], f = ground(...P), HIT = 1.56, END = 2.4, BT = [.22, .57, .84, 1.04, 1.19, 1.30, 1.38, 1.44, 1.49, 1.53];
  const pool = 術.pool(s, {cell: P, R: 2.3, pal, seed: 1, dark: .35}), grid = 術.warpGrid(s, {cell: P, R: 2.6, pal, edge: pal.core, seed: 2}), au = aura(s, A, pal), st = steam(s, {seed: 3}), G = [0, 1].map(i => ghost(s, {who: A, pal, edge: [1, .5, .42], seed: 3 + i, nb: 9})), sw = swell(s, {pal, seed: 6, st: 1});
  const R = rng(77), br = brush(s, {seed: 8, max: 1500}), CR = [...BT.slice(0, 9), HIT].flatMap((T, i) => { const last = i === 9, n = last ? 7 : 3 + (i > 4 ? 1 : 0), a0_ = R() * TAU; return Array.from({length: n}, (_, j) => ({T: T + (last ? .012 : .02) * (R() - .5), l: last ? .15 : .25 - .017 * i, a: a0_ + (j + .6 * (R() - .5)) / n * TAU, r: (last ? 210 : 104 + 9 * i) * (.82 + .36 * R()), w: (last ? 92 : 54 + 3 * i) * (.8 + .4 * R()), s: .62 + .34 * R(), x: i * 7 + j})); });
  risers(s, P, {pal, seed: 10, n: 130, T: HIT - .06, span: .28, R: .5, h: 210, l0: .3});
  return t => {
    const z = t - HIT, Z = max(0, z), b = z > 0 ? exp(-z * 4.2) : 0, off = 1 - smooth(seg(t, END - .6, END - .05)), h = smooth(seg(t, .1, HIT)) ** 1.4; let p = 0, pf = 0; BT.forEach((T, i) => { const q = t - T; if (q < 0 || z > 0) return; const a = .50 + .05 * i; p = max(p, a * min(1, q / .02) * exp(-max(0, q - .02) * (7 + 1.2 * i))); pf = max(pf, a * min(1, q / .03) * exp(-max(0, q - .03) * 14)); });
    s.dim((.14 * smooth(seg(t, .02, .2)) + .28 * h * (z < 0 ? 1 : exp(-z * 3))) * (1 - smooth(seg(t, 1.95, 2.35))) * (1 - .25 * p), a0, 300 * K);
    pool.set((.80 * p + .22 * h * (z < 0 ? 1 : 0) + .9 * b) * off); grid.set({k: (1.0 * pf + .25 * h * (z < 0 ? 1 : 0) + .9 * b) * off, amt: z < 0 ? .62 * pf + .18 * h : -.35 * exp(-z * 7), tw: 0, sz: 1, in_: .15, rg: z > 0 ? 2.6 * blast(Z, 6) : -1, rk: 1.0 * b}); au.set((.55 * p + .22 * h * (z < 0 ? 1 : 0) + .7 * b) * off, 214, 244);
    const red = (.20 + .5 * h) * (z < 0 ? .5 + .5 * p : exp(-z * 1.6)) * off; A.tint = [1, 1 - .85 * red, 1 - .85 * red]; A.flash = .22 * p + .10 * h * (z < 0 ? 1 : 0) + .75 * b;
    st.set({x: a0[0], y: a0[1] + 18 * K, w: 190 * K, h: (150 + 130 * (z > 0 ? blast(Z, 9) : 0)) * K, k: z < 0 ? .75 * smooth(seg(t, .7, 1.52)) : off * (1 - smooth(seg(z, .25, .8))), go: z < 0 ? .5 + .5 * h : 1.1 + .4 * blast(Z, 8), hot: z < 0 ? .35 + .6 * p : .30 + 1.3 * b, ph: t * 1.3 + 2.0 * blast(Z, 5)});
    br.draw(CR.map(o => { const q = (t - o.T + o.l) / o.l; if (q <= 0 || q >= 1.25) return null; const e = min(1, q) ** 1.9, rr = mix(o.r, 20, e) * K, sp = o.s * (1 - .25 * e); return {p: Array.from({length: 17}, (_, i) => { const m = i / 16 * 2 - 1, a = o.a + m * sp, rad = rr * (1 + .16 * m * m); return [A.at[0] + cos(a) * rad, a0[1] + sin(a) * rad * .82]; }), w: o.w * (1 - .55 * e) * K, side: 1, hot: .20 + 1.5 * e * e, dry: .10 + .5 * max(0, q - 1) * 4, a: smooth(seg(q, 0, .22)) * (1 - smooth(seg(q, 1, 1.25))), x: o.x}; }).filter(Boolean));
    const u = seg(z, 0, .44), e = blast(Z, 9) * 74 * K, j = z > 0 && z < .20 ? [1, -1, 1, -1, 1, -1, 1, 0, 0, 0, 0, 0][floor(z * 60)] ?? 0 : 0; A.px(j * 13 * exp(-Z * 9) * K + (z < 0 ? 1.6 * h * sin(t * 170) * K : 0), 0); G.forEach((g, i) => { const w = i ? 1 : -1; g.set([a0[0] + w * (18 * K + e), a0[1]], K, {k: z > 0 ? .85 * (1 - smooth(u)) : 0, op: 1 - .7 * smooth(u), sl: .05 + .5 * u}); });
    sw.draw(z > 0 ? [{p: [ground(P[0] - 1.9, P[1]), ground(P[0] + 1.9, P[1])], w: 150 * K, a: .9 * exp(-Z * 5), heat: .9}] : []);
  };
}

return { info, build };
};
