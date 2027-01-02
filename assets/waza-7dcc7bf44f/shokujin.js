// 試す/enshutsu/utsusu.mjs が、VFX支部の「蝕刃の雫」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, rng, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {aura, gather} = yobu("部品_体");
const {swell} = yobu("部品_居合");
const {impact} = yobu("部品_当たり");
const {brush, arc, bead, spill, eat} = yobu("部品_血");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2, floor} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.9, HIT: .30, stops: [[.33, .10]], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.血; A.cell(5.5, 8.5); C.cell(11.0, 8.5); B.cell(4.2, 6.0); D.cell(13.6, 10.8);
  const P = [...A.cellAt], Q = [...C.cellAt], K = C.k, c0 = [...C.at], f = ground(...Q), l = hypot(c0[0] - A.at[0], c0[1] - A.at[1]) || 1, e = [(c0[0] - A.at[0]) / l, (c0[1] - A.at[1]) / l], n = [-e[1], e[0]], lq = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, fd = [(Q[0] - P[0]) / lq, (Q[1] - P[1]) / lq], GO = .20, HIT = .30, MELT = .46, END = 1.9, h = [A.at[0] + e[0] * 44 * K, A.at[1] + e[1] * 44 * K], R = rng(17);
  const br = brush(s, {seed: 2, max: 900}), fl = swell(s, {pal, seed: 3, st: 1}), lit = 術.pool(s, {cell: Q, R: 2.2, pal, seed: 4, dark: .25}), hand = 術.pool(s, {cell: P, R: 1.3, pal, seed: 5, dark: .2}), au = aura(s, C, pal), er = eat(s, {cell: Q, R: 1.75, pal, seed: 7}), boom = impact(s, {pal, cell: Q, at: c0, dir: e, fd, T: HIT, pow: .95, n: 120, spread: .34, run: 1.6, seed: 20});
  gather(s, A, {pal, seed: 10, n: 90, T1: GO - .03, R: 1.2, h: 46}); spill(s, 70, 30, {T: HIT, at: c0, dir: atan2(e[1], e[0]), spread: .55, v0: 1200, up: 90, K});
  const DR = Array.from({length: 9}, (_, i) => ({x: (i / 8 - .5) * 74 + (R() - .5) * 8, y: -26 + 30 * R(), d: .22 * R(), v: .55 + .5 * R(), w: 22 + 22 * R(), x0: i}));
  bead(s, 46, 31, r => { const o = DR[floor(r() * 9)], t0 = MELT + .18 + o.d + .75 * r(), x = o.x + (r() - .5) * 8, z = 7 + 9 * r(); return t => { const q = t - t0, y0 = c0[1] + 26 * K, y = y0 + 760 * q * q * K, fy = f[1] + (-8 + 20 * ((x * 7) % 1)) * K; return q <= 0 || y > fy ? null : {x: c0[0] + x * K, y, size: z * K, stretch: 1.4, hot: .15, a: 1}; }; });
  火.motes(s, 120, 12, r => { const a = r() * TAU, d = .95 * sqrt(r()), t0 = .75 + .7 * r(), l = .35 + .35 * r(), z = 2.4 + 4 * r() ** 2, v = 24 + 50 * r(), [x, y] = ground(Q[0] + cos(a) * d, Q[1] + sin(a) * d); return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; return {x, y: y - v * j * K, size: z, hot: .75 - .4 * j, gain: 1.6 * sin(PI * j)}; }; }, {pal});
  const blade = (x, y, k) => { const a = [x + (e[0] * -34 - n[0] * 62 * k) * K, y + (e[1] * -34 - n[1] * 62 * k) * K], b = [x + (e[0] * -34 + n[0] * 62 * k) * K, y + (e[1] * -34 + n[1] * 62 * k) * K]; return arc(a, b, -44 * K, 18); };
  return t => {
    const z = t - HIT, Z = max(0, z), b = z > 0 ? exp(-z * 5) : 0, off = 1 - smooth(seg(t, END - .5, END - .05)), c = smooth(seg(t, .02, GO - .02)), m = seg(t, GO, HIT) ** 1.1, me = seg(t, MELT, MELT + .22);
    s.dim(.32 * smooth(seg(t, .02, .2)) * (1 - smooth(seg(t, 1.0, 1.6))), [(A.at[0] + 2 * c0[0]) / 3, (A.at[1] + 2 * c0[1]) / 3], l * .4 + 230 * K); boom.set(t); hand.set(.9 * c * exp(-max(0, t - GO) * 9)); A.flash = .45 * c * exp(-max(0, t - GO) * 9); A.px(-e[0] * 9 * c * exp(-max(0, t - GO) * 9) * K, 0);
    const x = z < 0 ? mix(h[0], c0[0], m) : c0[0] + 4 * sin(t * 140) * exp(-z * 14) * K, y = z < 0 ? mix(h[1], c0[1], m) : c0[1], L = []; if (t > .03 && me < 1) L.push({p: blade(x, y, .35 + .65 * c), w: 66 * K, side: -1, hot: z < 0 ? .5 + 1.1 * c : .55 + 1.2 * exp(-z * 7), dry: (1 - c) * .6 + me * .9, a: 1, x: 1});
    if (t > GO) for (let i = 0; i < 7; i++) { const o = (i - 3) * 19 + 5 * sin(i * 9), ln = (130 + 150 * ((i * 41) % 7) / 7) * (z < 0 ? m : 1), sh = smooth(seg(z, .02 + .01 * i, .34)), bx = 10 - 44 * (o / 62) ** 2 - 12, hx = x + (e[0] * bx + n[0] * o) * K, hy = y + (e[1] * bx + n[1] * o) * K, L0 = ln * (1 - .75 * sh); if (L0 > 20 && sh < .98) L.push({p: arc([hx - e[0] * L0 * K, hy - e[1] * L0 * K], [hx, hy], (i % 2 ? 5 : -5) * K, 14), w: m_ => (22 + 12 * (i % 3)) * (.18 + .82 * m_ ** .8) * K, side: o > 0 ? -1 : 1, hot: 1.25 * exp(-Z * 9), dry: .10 + .95 * sh, a: 1, x: 30 + i}); }
    for (const o of DR) { const q = t - MELT - o.d; if (q <= 0) continue; const len = (78 * blast(q * o.v, 3.6)) * K, xx = c0[0] + o.x * K, y0 = c0[1] + o.y * K, tp = y0 + len * .55 * smooth(seg(q, .30, 1.0)); L.push({p: arc([xx, tp], [xx + 2 * K, min(f[1] + 6 * K, y0 + len + 8 * K)], 3 * (o.x0 % 2 ? 1 : -1) * K, 12), w: o.w * K, side: o.x0 % 2 ? 1 : -1, hot: .65 * exp(-q * 5) + .10, dry: .04 + .95 * smooth(seg(q, .55, 1.15)), a: 1, x: 10 + o.x0}); } br.draw(L);
    fl.draw(t > GO ? [{p: [ground(P[0] + fd[0] * .6, P[1] + fd[1] * .6), ground(Q[0] + fd[0] * .8, Q[1] + fd[1] * .8)], w: 170 * K, a: .7 * (z < 0 ? m : exp(-Z * 5)), heat: .8}] : []); const g = smooth(seg(t, MELT + .14, 1.35)); er.set({k: g > 0 ? 1 - smooth(seg(t, END - .22, END - .03)) : 0, g: .12 + .88 * g, hot: 1.25 - .75 * smooth(seg(t, 1.2, END - .1)), out: smooth(seg(t, 1.3, END - .05))}); lit.set((.85 * b + .42 * g) * off); au.set((.9 * b + .35 * g) * off, 232, 260); C.flash = .9 * (z > 0 ? exp(-z * 9) : 0); C.tint = [1, 1 - .30 * g * off, 1 - .30 * g * off]; C.px(e[0] * 10 * (z > 0 ? exp(-z * 8) * min(1, z / .03) : 0) * K, 0);
  };
}

return { info, build };
};
