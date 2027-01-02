// 試す/enshutsu/utsusu.mjs が、VFX支部の「逆巻く血潮」から作った。ここは直さない
export default (yobu) => {
const {clamp, seg, mix, smooth, blast, rng, ground} = yobu("舞台");
const 術 = yobu("部品_術");
const {lamps} = yobu("部品_灯");
const {aura} = yobu("部品_体");
const {rift, swell} = yobu("部品_居合");
const {impact} = yobu("部品_当たり");
const {brush, arc, gush, bead, spill} = yobu("部品_血");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2, floor} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.65, HIT: .62, stops: [[.655, .13]], light: 1, bloom: .35};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.血; A.cell(5.5, 8.5); C.cell(11.0, 8.5); B.cell(3.9, 6.0); D.cell(13.8, 10.8);
  const P = [...A.cellAt], Q = [...C.cellAt], K = C.k, KA = A.k, c0 = [...C.at], l = hypot(c0[0] - A.at[0], c0[1] - A.at[1]) || 1, e = [(c0[0] - A.at[0]) / l, (c0[1] - A.at[1]) / l], n = [-e[1], e[0]], lq = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, fd = [(Q[0] - P[0]) / lq, (Q[1] - P[1]) / lq], GO = .58, HIT = .62, END = 1.65, h = [A.at[0] + e[0] * 66 * KA, A.at[1] + e[1] * 66 * KA - 6 * KA], R = rng(23);
  const jet = gush(s), core = rift(s, {pal, seed: 1, half: 120 * K}), br = brush(s, {seed: 3, max: 1300}), fl = swell(s, {pal, seed: 4, st: 1}), lit = 術.pool(s, {cell: Q, R: 2.7, pal, seed: 5, dark: .3}), hand = 術.pool(s, {cell: [P[0] + fd[0] * .6, P[1] + fd[1] * .6], R: 2.0, pal, seed: 6, dark: .3}), au = aura(s, C, pal), pull = 術.warpGrid(s, {cell: P, R: 3.0, pal, edge: pal.core, seed: 7}), boom = impact(s, {pal, cell: Q, at: c0, dir: e, fd, T: HIT, pow: 1.4, n: 0, run: 2.8, R: 3.3, seed: 20});
  const SP = Array.from({length: 8}, (_, i) => { const a = i * 2.4 + .6 * R(), d = .6 + 1.2 * R(), th = a + .5 + .9 * R(), l = .75 + .65 * R(), c = [P[0] + cos(a) * d, P[1] + sin(a) * d], k = (R() - .5) * .7; return {c, x: i, d: .11 * R(), w: 56 + 46 * R(), up: 24 + 60 * R(), p: Array.from({length: 19}, (_, j) => { const m = j / 18 * 2 - 1, u = l * m, v = k * (1 - m * m) * l; return ground(c[0] + cos(th) * u - sin(th) * v, c[1] + sin(th) * u + cos(th) * v); })}; });
  bead(s, 150, 30, r => { const o = SP[floor(r() * 8)], a = r() * TAU, d = .95 * r(), [x, y] = ground(o.c[0] + cos(a) * d, o.c[1] + sin(a) * d), t0 = .05 + .20 * r(), T = .20 + .12 * r(), up = 40 + 90 * r(), z = 5 + 13 * r() ** 2; return t => { const j = (t - t0) / T; if (j >= 1) return null; if (j <= 0) return {x, y, size: z * .8 * KA, stretch: 1, spin: a, hot: 0, a: .85 * smooth(seg(t, 0, .05))}; const k = j ** 2.1; return {x: mix(x, h[0], k), y: mix(y, h[1], k) - 4 * up * j * (1 - j) * .6 * KA, size: z * KA * (1 - .4 * k), stretch: 1.3, hot: .2 + .8 * k, a: 1}; }; });
  spill(s, 170, 31, {T: HIT, at: c0, dir: atan2(e[1], e[0]), spread: .40, v0: 2300, up: 150, r0: 50, K}); spill(s, 50, 32, {T: HIT, at: c0, dir: atan2(-e[1], -e[0]), spread: 1.1, v0: 560, up: 140, K});
  const fb = brush(s, {seed: 7, max: 320, layer: 'floor'}), LL = l - 66 * KA + 230 * K, TR = Array.from({length: 19}, (_, i) => { const o = (i / 18 * 2 - 1), c = 1 - o * o; return {o: (o * 62 + (R() - .5) * 18) * (.6 + .5 * R()), d: .075 * R(), l: 210 + 230 * R() + 90 * c, end: LL * (.66 + .34 * R()) + 40 * c, h: (R() - .5) * 44, w: 40 + 46 * R() + 26 * c, x: i}; });
  lamps(s, 1, 9, () => t => { const k = smooth(seg(t, .18, .46)), q = t - GO; return k > 0 && q < .05 ? {x: h[0], y: h[1], size: (150 - 62 * smooth(seg(t, .42, .52))) * KA, hot: .42 + .34 * smooth(seg(t, .40, GO)), gain: k * (1 - smooth(seg(q, .01, .05)))} : null; }, {pal});
  return t => {
    const z = t - HIT, Z = max(0, z), b = z > 0 ? exp(-z * 4.5) : 0, off = 1 - smooth(seg(t, END - .55, END - .05)), g = smooth(seg(t, .06, .46)), hold = smooth(seg(t, .44, .52)) * (t < GO ? 1 : 0), k = seg(t, GO, HIT);
    s.dim((.34 * smooth(seg(t, .02, .42)) + .14 * hold) * (1 - smooth(seg(t, .95, 1.45))), [(A.at[0] + c0[0]) / 2, (A.at[1] + c0[1]) / 2], l * .46 + 260 * K); boom.set(t);
    const F = [], L = []; for (const o of SP) { const q = seg(t, .07 + o.d, .42 + o.d); if (q >= 1) continue; const c = {p: o.p.map(([x, y], i) => { const e_ = smooth(clamp((q * 1.55 - .55 * (1 - i / 18)) / 1, 0, 1)), m = e_ ** 1.7; return [mix(x, h[0], m), mix(y, h[1], m) - o.up * sin(PI * e_) * KA]; }), w: o.w * (1 - .55 * q) * KA, side: o.x % 2 ? 1 : -1, hot: .04 + .9 * smooth(seg(q, .05, .6)), dry: .40 - .22 * q, a: smooth(seg(t, 0, .05)), x: o.x}; (q > 0 ? L : F).push(c); } fb.draw(F);
    if (t > GO) for (const o of TR) { const q = t - GO - o.d; if (q <= 0) continue; const hd = o.end * min(1, q / .055) + 34 * blast(max(0, q - .055), 3) * K, tl = max(0, hd - o.l * K * (1 - .45 * smooth(seg(q, .12, .7)))), at = m => [h[0] + e[0] * m + n[0] * o.o * K * (.30 + .70 * m / LL), h[1] + e[1] * m + n[1] * o.o * K * (.30 + .70 * m / LL) + 22 * smooth(seg(q, .2, .9)) * K]; L.push({p: arc(at(tl), at(hd), o.h * K, 18), w: o.w * K, side: o.o > 0 ? 1 : -1, hot: 1.75 * exp(-q * 5.2), dry: .03 + .98 * smooth(seg(q, .05 + .20 * ((o.x * 7) % 5) / 5, .46 + .42 * ((o.x * 7) % 5) / 5)), a: 1, x: 20 + o.x}); } br.draw(L);
    const tl = smooth(seg(z, .03, .19)), p = m => [h[0] + e[0] * LL * m, h[1] + e[1] * LL * m]; jet.draw(k > 0 && tl < .95 ? [{a: p(tl), b: p(max(.14, k)), w: (176 + 40 * b) * K, hot: .62, op: 1 - .9 * tl, x: 1}] : []); core.draw(k > 0 && z < .14 ? [{p: [p(tl), p(max(.14, k))], op: .03, hot: 2.2 * exp(-Z * 7), a: 1 - smooth(seg(z, .04, .14)), x: 2}] : []);
    pull.set({k: .8 * g * (t < GO ? 1 : 0), amt: .55 * g, tw: 0, sz: 1, in_: .2, rg: -1, rk: 0}); hand.set((1.0 * g + .5 * hold) * (t < GO ? 1 : exp(-(t - GO) * 7))); fl.draw(k > 0 ? [{p: [ground(P[0] + fd[0] * .5, P[1] + fd[1] * .5), ground(Q[0] + fd[0] * 2.4, Q[1] + fd[1] * 2.4)], w: 280 * K, a: .95 * exp(-Z * 3.2), heat: .85 + .6 * exp(-Z * 8)}] : []);
    lit.set(1.1 * b * off); au.set(1.0 * b * off, 240, 268); A.flash = .25 * g * (t < GO ? 1 : 0) + .5 * (t > GO ? exp(-(t - GO) * 9) : 0); A.px((t < GO ? -e[0] * 8 * g : -e[0] * 16 * exp(-(t - GO) * 8)) * KA, 0); C.flash = .9 * (z > 0 ? exp(-max(0, z - .03) * 9) : 0); C.px(e[0] * 22 * (z > 0 ? exp(-z * 5.5) * min(1, z / .03) : 0) * K, 0); C.turn(1, (sign(e[0]) || 1) * .14 * (z > 0 ? exp(-z * 6) : 0));
  };
}

return { info, build };
};
