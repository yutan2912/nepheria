// 試す/enshutsu/utsusu.mjs が、VFX支部の「石柱_壊れる」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, blast, ground, cellPx} = yobu("舞台");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {chips, shade} = yobu("部品_岩");
const {pillar} = yobu("部品_置き物");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.7, HIT: .16, stops: [[.18, .05]], light: .8, bloom: .28};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.付与; A.cell(5.5, 8.5); C.cell(9.5, 8.5); B.cell(4.2, 6.0); const q = [...C.cellAt]; 術.crowd(s, {C: [12.6, 7.0], D: [11.4, 10.8]}); const K = cellPx(...q) / 97.4, g = ground(...q), HIT = .16, END = 1.7, pil = pillar(s, {cell: q, seed: 2});
  const d1 = 流.fog(s, {cell: q, R: 2.8, pal: PAL.砂, light: pal.mid, seed: 5}), d2 = 流.fog(s, {cell: q, R: 1.7, pal: PAL.砂, light: pal.mid, seed: 6, layer: 'front', op: .6}), lit = 術.pool(s, {cell: q, R: 2.0, pal, seed: 7, dark: .2});
  const RUB = r => { const f = r() ** .8, a = r() * TAU, h0 = 132 * f, t0 = HIT + .20 * (1 - f) + .07 * r(), m_ = r(), R_ = .10 + .50 * sqrt(m_) + .95 * f * r() ** 1.4, fl = sqrt(h0 / 700) + .05, z = (10 + 23 * r() ** 2.0) * (1.12 - .45 * min(1, R_ / 1.3)), sp = (r() - .5) * 15, a0 = r() * 6, x0 = cos(a) * 24, hop = 9 + 20 * r(), th = 1.10 + .38 * r(); return t => { const u = t - t0; if (u <= 0 || u > th) return null; const k = min(1, u / fl), b = seg(u, fl, fl + .18), m = .26 + .52 * k + .22 * (1 - (1 - seg(u, fl, fl + .34)) ** 2), [x, y] = ground(q[0] + cos(a) * R_ * m * 1.18, q[1] + sin(a) * R_ * m * .92), h = (h0 * (1 - k * k) + 4 * hop * b * (1 - b)) * K, e = smooth(seg(u, th - .34, th)); return {x: x + x0 * (1 - k) * .4 * K, y: y - h + 3 * e * K, h, size: z * K * (1 - .45 * e), a: smooth(seg(u, 0, .03)) * (1 - e), lit: .55 * exp(-u * 5) + .04, spin: a0 + sp * min(u, fl + .16), stretch: k < 1 ? 1.15 : 1}; }; };
  shade(s, 130, 11, RUB); chips(s, 130, 11, RUB, {pal});
  return t => { const z = t - HIT, Z = max(0, z), c = smooth(seg(t, 0, HIT)); pil.set({k: 1, up: z < 0 ? 1 : 1 - seg(z, 0, .24), heat: z < 0 ? .36 + 1.1 * c : .5 * exp(-z * 9), hit: .5 * (z > 0 ? exp(-z * 14) : .2 * c), dx: 2.4 * c * sin(t * 190) * (1 - seg(z, 0, .1)) * K}); lit.set(.8 * c * (z < 0 ? 1 : exp(-z * 5)));
    d1.set(z > 0 ? .95 * smooth(seg(z, .06, .18)) * (1 - smooth(seg(z, .5, 1.35))) : 0, {go: .4 + 2.0 * blast(max(0, z - .06), 4), hole: -.1 + 1.6 * smooth(seg(z, .25, 1.3)), flow: 1, lit: .5 * exp(-Z * 4)}); d2.set(z > 0 ? .8 * smooth(seg(z, .02, .12)) * (1 - smooth(seg(z, .25, .85))) : 0, {go: .8 + .8 * blast(Z, 5), hole: -.2, flow: 1, lit: .5 * exp(-Z * 5)}); };
}

return { info, build };
};
