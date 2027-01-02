// 試す/enshutsu/utsusu.mjs が、VFX支部の「地の骨格」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, ground, foe, cellPx} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {lamps} = yobu("部品_灯");
const {rift} = yobu("部品_居合");
const {impact} = yobu("部品_当たり");
const {chips, cracks} = yobu("部品_岩");
const {pillar} = yobu("部品_置き物");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.9, HIT: .46, HITS: [.46, .64], stops: [[.49, .05], [.675, .08]], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.付与; A.cell(5.5, 8.5); C.cell(9.5, 7.5); B.cell(4.0, 6.0); const F2 = [foe('D'), foe('C')].find(Array.isArray), given = !!F2, two = given || foe('D') === undefined; D.cell(...(given ? F2 : [7.0, 11.8]));
  const P = [...A.cellAt], CE = [[...C.cellAt], given ? F2 : [C.cellAt[0] + 2.6, C.cellAt[1] + 1.6]].slice(0, two ? 2 : 1), TT = [.46, .64], END = 1.9, KA = A.k;
  const PT = CE.map((q, i) => { const g = ground(...q), K = cellPx(...q) / 97.4, T = TT[i], lq = hypot(q[0] - P[0], q[1] - P[1]) || 1, e = [(q[0] - P[0]) / lq, (q[1] - P[1]) / lq], H = 150;
    lamps(s, 3, 60 + i, (r, j) => t => { const a = smooth(seg(t, T - .22 + .07 * j, T - .10 + .07 * j)), s_ = t - T; return a > 0 && s_ < .45 ? {x: g[0], y: g[1] - (26 + 52 * j) * K, size: 210 * K, hot: .42 + .22 * exp(-Math.max(0, s_) * 8), gain: a * (s_ < 0 ? .6 : .9 * exp(-s_ * 9) * (1 - smooth(seg(s_, .25, .45))))} : null; }, {pal});
    const ST = []; for (let c = 0; c < 7; c++) for (let j = 0; j < 10; j++) { const a = (j + .5 * (c % 2)) / 10 * TAU; ST.push({c, a, v: sin(a)}); } ST.sort((p, q_) => (p.v < -.15) === (q_.v < -.15) ? p.c - q_.c || p.v - q_.v : p.v < -.15 ? -1 : 1);
    chips(s, 70, 50 + i, (r, j) => { const o = ST[j % 70], a = o.a + (r() - .5) * .9, R0 = .65 + .75 * r(), t1 = T - .21 + .030 * o.c + .018 * r(), t0 = t1 - .19 - .08 * r(), sp = (r() - .5) * 9, a0 = r() * 6, z = 29 + 7 * r(), lx = cos(o.a) * 31, ly = o.v * 15; return t => { if (t < t0) return null; const k = min(1, (t - t0) / (t1 - t0)), m = k ** 1.6, [x, y] = ground(q[0] + cos(a) * R0 * (1 - m), q[1] + sin(a) * R0 * (1 - m)); return {x: x + lx * m * K, y: y + ly * m * K - (o.c * 21 + 10) * m * K - 40 * sin(PI * k) * (1 - m) * K, size: z * K, a: smooth(seg(t, t0, t0 + .05)) * (1 - smooth(seg(t, t1, t1 + .05))), lit: .30 + .7 * k, spin: a0 + sp * (1 - m)}; }; }, {pal});
    chips(s, 60, 30 + i, r => { const f = r() ** .8, a = r() * TAU, a1 = r() * TAU, R0 = .55 + .85 * r(), z = 8 + 24 * r() ** 2, t1 = T - .24 + .22 * f, t0 = t1 - .20 - .08 * r(), sp = (r() - .5) * 12, a0 = r() * 6, fall = true, rx = 27 * sqrt(r()); return t => { if (t < t0) return null; const k = min(1, (t - t0) / (t1 - t0)), m = k ** 1.5, [x, y] = ground(q[0] + cos(a) * R0 * (1 - m), q[1] + sin(a) * R0 * (1 - m)), X = x + cos(a1) * rx * m * K, hy = f * H * m + 34 * sin(PI * k) * (1 - m), s_ = t - T; if (fall && s_ > 0) { const w = min(1, s_ / .34), [x2, y2] = ground(q[0] + cos(a) * (.3 + .6 * w), q[1] + sin(a) * (.3 + .6 * w)); return {x: x2, y: y2 - f * H * (1 - w * w) * K, size: z * .7 * K, a: 1 - smooth(seg(s_, .5, .95)), lit: .5 * exp(-s_ * 5), spin: a0 + sp * min(s_, .34)}; } return {x: X, y: y + (4 + 8 * sin(a1)) * m * K - hy * K, size: z * K, a: smooth(seg(t, t0, t0 + .05)) * (1 - smooth(seg(s_, .30, .75))), lit: k < 1 ? .30 + .5 * k : .35 + 1.1 * exp(-s_ * 6), spin: a0 + sp * (1 - m), stretch: k < 1 ? 1.15 : 1}; }; }, {pal});
    火.motes(s, 56, 40 + i, r => { const a = r() * TAU, dl = .07 * r(), v = .5 + 1.3 * r(), l = .22 + .3 * r(), z = 2.4 + 4.6 * r() ** 2, h = 20 + 60 * r() ** 2; return t => { const j = (t - T - dl) / l; if (j <= 0 || j >= 1) return null; const m = .15 + .85 * easeOut(j), [x, y] = ground(q[0] + cos(a) * (.3 + v * m), q[1] + sin(a) * (.3 + v * m)); return {x, y: y - 4 * h * j * (1 - j) * K, size: z, stretch: 1.4, hot: 1.0 - .7 * j, gain: 1.7 * min(1, j * 6) * (1 - j)}; }; }, {pal});
    return {q, g, K, T, lq, e, pil: pillar(s, {cell: q, seed: 2 + i}), ck: cracks(s, {cell: q, R: 1.35, pal, seed: 1 + i}), dust: 流.fog(s, {cell: q, R: 2.7, pal: PAL.砂, light: pal.mid, seed: 5 + i}), lift: 流.fog(s, {cell: q, R: 1.7, pal: PAL.砂, light: pal.mid, seed: 7 + i, layer: 'front', op: .45}), lit: 術.pool(s, {cell: q, R: 2.1, pal, seed: 9 + i, dark: .25}), run: rift(s, {pal, seed: 11 + i, half: 46, layer: 'floor'}), boom: impact(s, {pal, cell: q, at: [g[0], g[1] - 70 * K], dir: [0, -1], T, pow: .95, n: 0, run: 0, R: 2.7, seed: 20 + i, lamp: 0})}; });
  const foot = 術.warpGrid(s, {cell: P, R: 1.9, pal: PAL.砂, edge: pal.core, seed: 15});
  return t => {
    const c = smooth(seg(t, 0, .07)), off = 1 - smooth(seg(t, END - .55, END - .05)), f = t - .06; C.alpha = 0; if (given) D.alpha = 0;
    s.dim(.30 * smooth(seg(t, .04, .34)) * (1 - smooth(seg(t, .95, 1.5))), PT.map(o => [o.g[0], o.g[1] - 60 * o.K]).concat([A.at]).slice(0, 3), 280 * KA); foot.set({k: f > 0 ? 1.1 * exp(-f * 5) : 0, amt: f > 0 ? -.3 * exp(-f * 9) : 0, tw: 0, sz: .7, in_: .1, rg: f > 0 ? .2 + 1.7 * blast(f, 6) : -1, rk: f > 0 ? 1.3 * exp(-f * 6) : 0}); A.px(0, 7 * c * exp(-max(0, f) * 9) * KA); A.flash = .4 * c * exp(-max(0, f) * 7);
    for (const o of PT) { const z = t - o.T, Z = max(0, z), b = z > 0 ? exp(-z * 5) : 0, g0 = o.T - .36, up = smooth(seg(t, g0, o.T - .04)), L_ = m => ground(P[0] + o.e[0] * mix(.35, o.lq - .1, m), P[1] + o.e[1] * mix(.35, o.lq - .1, m)), h = seg(t, .06, g0 + .04), tl = smooth(seg(t, g0 - .04, g0 + .16)); o.run.draw(h > 0 && tl < .99 ? [{p: [L_(tl), L_(h)], op: .06, hot: 1.25, a: 1, x: 1}] : []); o.boom.set(t); const hb = z > 0 ? exp(-z * 10) : 0; o.pil.set({k: 1, up: seg(t, o.T - .24, o.T - .03), heat: z < 0 ? .9 : .36 + .9 * exp(-z * 3), hot: z < 0 ? 1 : exp(-z * 4), hit: .55 * (z > 0 ? exp(-z * 16) : 0), dy: 7 * hb * (1 - exp(-Z * 60)) * o.K});
      o.ck.set((z < 0 ? up : exp(-z * 2.4)) * off, {go: .35 + .55 * up + .2 * blast(Z, 12), heat: z < 0 ? .5 + .5 * up : .5 + 1.2 * b, sq: .5}); o.lit.set((z < 0 ? .35 * up : .25 * exp(-z * 2) + .8 * b) * off);
      o.lift.set(z < 0 ? .75 * up : .75 * exp(-z * 7), {go: 1.15 - .45 * up, hole: -.2, flow: -1.4, lit: .5 + .6 * up}); o.dust.set(z > 0 ? .9 * smooth(seg(z, 0, .04)) * (1 - smooth(seg(z, .28, .95))) : .5 * up, {go: z > 0 ? .5 + 2.0 * blast(z, 5.5) : 1.2 - .5 * up, hole: z > 0 ? .1 + 1.8 * smooth(seg(z, .08, .85)) : -.2, flow: z > 0 ? 1.3 * blast(z, 4) : -1, lit: 1.2 * exp(-Z * 5)}); }
  };
}

return { info, build };
};
