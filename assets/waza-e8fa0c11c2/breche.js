// 試す/enshutsu/utsusu.mjs が、VFX支部の「ブレシュ」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, ground, foe, cellPx} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {lamps} = yobu("部品_灯");
const {gather} = yobu("部品_体");
const {rift} = yobu("部品_居合");
const {impact} = yobu("部品_当たり");
const {chips, cracks} = yobu("部品_岩");
const {pillar} = yobu("部品_置き物");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.3, HIT: .62, stops: [[.685, .13]], light: 1, bloom: .33};
function build(s) {
  for (const n of ['E', 'F']) if (s.actor[n] && Array.isArray(foe(n))) s.actor[n].cell(...foe(n));   // 3人目と4人目。アプリの舞台は、自分では置いてくれない
  const {A, B, C, D} = s.actor, pal = PAL.付与; A.cell(5.0, 8.5); C.cell(10.5, 8.5); const Q = [...C.cellAt]; 術.crowd(s, {C: [12.2, 7.6], D: [9.6, 10.2]}); B.cell(4.2, 5.8);
  const P = [...A.cellAt], K = cellPx(...Q) / 97.4, g = ground(...Q), HIT = .62, END = 2.3, lq = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, e = [(Q[0] - P[0]) / lq, (Q[1] - P[1]) / lq], ck = cracks(s, {cell: Q, R: 2.75, pal, seed: 1}), lit = 術.pool(s, {cell: Q, R: 3.4, pal, seed: 3, dark: .25}), ring = 術.warpGrid(s, {cell: Q, R: 3.4, pal: PAL.砂, edge: pal.core, seed: 4}), dust = 流.fog(s, {cell: Q, R: 4.0, pal: PAL.砂, light: pal.mid, seed: 5}), d2 = 流.fog(s, {cell: Q, R: 2.6, pal: PAL.砂, light: pal.mid, seed: 6, layer: 'front', op: .55}), hand = 術.pool(s, {cell: P, R: 1.3, pal, seed: 7, dark: .2}), cue = rift(s, {pal, seed: 8, half: 40, layer: 'floor'}), boom = impact(s, {pal, cell: Q, at: [g[0], g[1] - 30 * K], dir: [0, -1], T: HIT, pow: 1.5, n: 0, run: 0, R: 4.0, seed: 20});
  gather(s, A, {pal, seed: 10, n: 90, T1: .09, R: 1.2});
  chips(s, 46, 11, r => { const a = r() * TAU, q = .2 + .75 * r(), [x, y] = ground(Q[0] + cos(a) * q, Q[1] + sin(a) * q), f = r() * 6, z = 4 + 7 * r() ** 2; return t => { if (t < .16 || t > HIT) return null; const u = (t * (4.5 + f) + f) % 1, k = smooth(seg(t, .16, .5)); return {x, y: y - 4 * (10 + 26 * k) * u * (1 - u) * K, size: z * K, a: smooth(seg(t, .16, .22)), lit: .35 + .6 * k, spin: a + t * 6}; }; }, {pal});
  chips(s, 190, 12, r => { const a = r() * TAU, R_ = .5 + 2.3 * sqrt(r()), h = (26 + 150 * r() ** 2) * (1.15 - R_ / 4), z = 9 + 36 * r() ** 2.6, T = .20 + .22 * r(), sp = (r() - .5) * 26, a0 = r() * 6, hh = 20 + 46 * r(), th = 1.55 + .6 * r(); return t => { const q = t - HIT; if (q <= 0 || q > th) return null; const k = min(1, q / T), b = seg(q, T, T * 1.6), m = .16 + .84 * (1 - (1 - k) ** 3.4) * (1 + .12 * b), [x, y] = ground(Q[0] + cos(a) * R_ * m, Q[1] + sin(a) * R_ * m), up = k < 1 ? hh * (1 - k) + 4 * h * k * (1 - k) : 4 * h * .16 * b * (1 - b); return {x, y: y - up * K, size: z * K, a: 1 - smooth(seg(q, th - .45, th)), lit: 1.3 * exp(-q * 5) + .05, spin: a0 + sp * min(q, T * 1.6), stretch: k < 1 ? 1.25 : 1}; }; }, {pal});
  lamps(s, 1, 14, () => t => { const q = t - HIT; return q >= 0 && q < .3 ? {x: g[0], y: g[1] - 34 * K, size: 560 * K * (1 - .3 * q), hot: .70, gain: 1.35 * exp(-q * 13)} : null; }, {pal});
  火.motes(s, 120, 13, r => { const a = r() * TAU, dl = .10 * r(), R_ = .6 + 2.5 * r(), h = 20 + 130 * r() ** 2, z = 2.6 + 5.4 * r() ** 2, l = .22 + .38 * r(); return t => { const j = (t - HIT - dl) / l; if (j <= 0 || j >= 1) return null; const m = .25 + .75 * easeOut(j), [x, y] = ground(Q[0] + cos(a) * R_ * m, Q[1] + sin(a) * R_ * m); return {x, y: y - (30 * (1 - j) + 4 * h * j * (1 - j)) * K, size: z, stretch: 1.5, hot: 1.05 - .8 * j, gain: 1.7 * min(1, j * 6) * (1 - j)}; }; }, {pal});
  const pil = pillar(s, {cell: Q, seed: 2});
  return t => {
    const q = t - HIT, Z = max(0, q), b = q > 0 ? exp(-q * 5) : 0, off = 1 - smooth(seg(t, END - .6, END - .05)), gr = smooth(seg(t, .12, .50)), suck = smooth(seg(t, .50, .59)) * (q < 0 ? 1 : 0);
    s.dim((.30 * smooth(seg(t, .04, .40)) + .18 * suck) * (1 - smooth(seg(t, .95, 1.6))), g, 380 * K); boom.set(t); hand.set(1.1 * smooth(seg(t, 0, .09)) * exp(-max(0, t - .1) * 7)); A.flash = .5 * smooth(seg(t, 0, .09)) * exp(-max(0, t - .1) * 7);
    const c0 = seg(t, .07, .15), c1 = smooth(seg(t, .12, .32)), L_ = m => ground(P[0] + e[0] * mix(.4, lq - .3, m), P[1] + e[1] * mix(.4, lq - .3, m)); cue.draw(c0 > 0 && c1 < .99 ? [{p: [L_(c1), L_(c0)], op: .05, hot: 1.3, a: 1, x: 1}] : []);
    ck.set(off, {go: q < 0 ? .42 * gr : .46 + .60 * blast(Z + F1, 26), heat: q < 0 ? (.45 + .9 * gr) * (1 - .80 * suck) * (.88 + .12 * sin(t * 60)) : 1.9 * exp(-q * 6) + .30 * exp(-q * 1.6), sq: .55});
    pil.set({k: q < 0 ? 1 : 0, up: 1, heat: .34 + 1.5 * gr * (1 - .75 * suck), hit: .16 * gr + .5 * suck, dx: (1.2 * gr + 2.6 * suck) * sin(t * 170) * K});
    lit.set(((q < 0 ? .5 * gr * (1 - suck) : .15 + 1.15 * b)) * off); ring.set({k: q > 0 ? 1.3 * exp(-q * 3) : .5 * gr, amt: q > 0 ? -.55 * exp(-q * 7) : .10 * gr * sin(t * 90), tw: 0, sz: 1.0, in_: .1, rg: q > 0 ? .3 + 3.0 * blast(q, 4.4) : -1, rk: q > 0 ? 1.7 * exp(-q * 3.4) : 0});
    dust.set(q > 0 ? .95 * smooth(seg(q, 0, .04)) * (1 - smooth(seg(q, .35, 1.25))) : .35 * gr, {go: q > 0 ? .7 + 2.9 * blast(q, 5) : .9 * gr, hole: q > 0 ? .1 + 2.5 * smooth(seg(q, .10, 1.1)) : -.2, flow: 1.4 * blast(Z, 4), lit: 1.4 * exp(-Z * 5)}); d2.set(q > 0 ? .7 * smooth(seg(q, 0, .03)) * (1 - smooth(seg(q, .10, .55))) : 0, {go: 1.0 + 1.4 * blast(Z, 6), hole: -.1 + 1.6 * smooth(seg(q, .05, .5)), flow: 1, lit: 1.8 * exp(-Z * 6)});
    for (const a of [C, D]) { const x = a.cellAt[0] - Q[0], y = a.cellAt[1] - Q[1], m = max(abs(x), abs(y)); if (m > 2.6 || q <= .03) continue; const v = exp(-(q - .03) * 7), o = [a.at[0] - g[0], a.at[1] - g[1]], w = hypot(...o) || 1; a.flash = .9 * v; a.px((o[0] / w * 12 * v * min(1, (q - .03) / .03) + 3 * v * sin(t * 150)) * K, 0); }
  };
}

return { info, build };
};
