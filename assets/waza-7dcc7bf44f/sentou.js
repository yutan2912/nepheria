// 試す/enshutsu/utsusu.mjs が、VFX支部の「貫く尖塔」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, ground, foe, cellPx} = yobu("舞台");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {aura, gather} = yobu("部品_体");
const {swell} = yobu("部品_居合");
const {impact} = yobu("部品_当たり");
const {chips, cracks} = yobu("部品_岩");
const {cord} = yobu("部品_弦");
const {pillar} = yobu("部品_置き物");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.6, HIT: .28, stops: [[.315, .12]], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.付与; A.cell(5.5, 9.8); C.cell(10.5, 8.5); B.cell(4.0, 7.0); const given = Array.isArray(foe('D')), O = given ? foe('D') : [C.cellAt[0] - 3, C.cellAt[1] - .4]; D.cell(...(given ? foe('D') : [13.6, 10.6]));
  const P = [...A.cellAt], Q = [...C.cellAt], K = C.k, c0 = [...C.at], o = ground(...O), KO = cellPx(...O) / 97.4, r0 = [o[0], o[1] - 34 * KO], l = hypot(c0[0] - r0[0], c0[1] - r0[1]) || 1, e = [(c0[0] - r0[0]) / l, (c0[1] - r0[1]) / l], n = [-e[1], e[0]], lq = hypot(Q[0] - O[0], Q[1] - O[1]) || 1, fd = [(Q[0] - O[0]) / lq, (Q[1] - O[1]) / lq], GO = .24, HIT = .28, BK = .56, END = 1.6, LEN = l + 92 * K;
  const pil = pillar(s, {cell: O, seed: 2}), core = cord(s, {pal, seed: 1, max: 60, N: 16}), ck = cracks(s, {cell: O, R: 1.3, pal, seed: 2}), lo = 術.pool(s, {cell: O, R: 1.9, pal, seed: 3, dark: .25}), lit = 術.pool(s, {cell: Q, R: 2.3, pal, seed: 4, dark: .25}), dust = 流.fog(s, {cell: O, R: 2.5, pal: PAL.砂, light: pal.mid, seed: 5}), d2 = 流.fog(s, {cell: Q, R: 2.6, pal: PAL.砂, light: pal.mid, dir: fd, wid: .8, seed: 6}), fl = swell(s, {pal, seed: 7, st: 1}), au = aura(s, C, pal), boom = impact(s, {pal, cell: Q, at: c0, dir: e, fd, T: HIT, pow: 1.1, n: 190, spread: .36, run: 1.8, seed: 20});
  gather(s, A, {pal, seed: 10, n: 80, T1: .12, R: 1.1});
  const NS = 64, LANCE = Array.from({length: NS}, (_, i) => i / (NS - 1)); chips(s, NS, 14, (r, i) => { const m = LANCE[i], w = (1 - m) ** .8, o_ = (r() - .5) * 46 * w, z = 26 + 52 * w * (.7 + .6 * r()), h0 = 40 + 84 * r(), x0 = (r() - .5) * 52, d = .006 + .030 * m * r(), ax = atan2(e[1], e[0]), a0 = ax + (r() - .5) * .70 * (.35 + w), ret = BK + .16 * (1 - m) + .03 * r(), tip = i === NS - 1, p1 = [r0[0] + e[0] * LEN * (.05 + .95 * m) + n[0] * o_ * K, r0[1] + e[1] * LEN * (.05 + .95 * m) + n[1] * o_ * K], p0 = [o[0] + x0 * KO, o[1] - h0 * KO];
    return t => { const q = seg(t, GO - .010 + d, GO + 2.4 * F1 + d * .5), b = smooth(seg(t, ret, ret + .20)); if (q <= 0 || b >= 1) return null; const k = b > 0 ? 1 - b : q ** .7, arc = b > 0 ? 34 * sin(PI * b) : 0, j = t > HIT ? 2.2 * exp(-(t - HIT) * 9) * sin(t * 150 + i) : 0; return {x: mix(p0[0], p1[0], k) + j * n[0] * K, y: mix(p0[1], p1[1], k) + j * n[1] * K - arc * K, size: z * K * (tip ? 2.4 : 1.35), wide: z * K * (tip ? .74 : .74), a: smooth(seg(t, GO - .01 + d, GO + d)), lit: .22 + 1.05 * exp(-max(0, t - HIT) * 6) + .6 * sin(PI * b), spin: (tip ? ax : a0) + 2.2 * b}; }; }, {pal});
  chips(s, 34, 11, r => { const a = r() * TAU, q = .15 + .6 * r(), [x, y] = ground(O[0] + cos(a) * q, O[1] + sin(a) * q), f = r() * 6, z = 5 + 9 * r() ** 2; return t => { if (t < .05 || t > GO + .02) return null; const u = (t * (5 + f) + f) % 1, k = smooth(seg(t, .05, GO)); return {x, y: y - 4 * (8 + 24 * k) * u * (1 - u) * KO, size: z * KO, a: smooth(seg(t, .05, .09)), lit: .4 + .5 * k, spin: a + t * 7}; }; }, {pal});
  chips(s, 60, 12, r => { const w = (r() - .5) * 1.1, v = 160 + 360 * r(), l0 = .5 + .5 * r(), z = 6 + 20 * r() ** 2.2, g = 900, vy = -60 - 160 * r(), sp_ = (r() - .5) * 24, a0 = r() * 6, fy = ground(...Q)[1] + (-10 + 40 * r()) * K; return t => { const q = t - HIT; if (q <= 0 || q > l0) return null; const k = blast(q, 4) / 4, x = c0[0] + (e[0] * cos(w) + n[0] * sin(w)) * v * k * K, y = min(fy, c0[1] + (e[1] * v * k + vy * q + .5 * g * q * q) * K); return {x, y, size: z * K, a: 1 - smooth(seg(q, l0 - .25, l0)), lit: 1.1 * exp(-q * 5) + .05, spin: a0 + sp_ * k}; }; }, {pal});
  chips(s, 70, 13, r => { const m = .10 + .85 * r(), t0 = BK + .02 + .16 * (1 - m) + .05 * r(), z = 5 + 15 * r() ** 2, l0 = .55 + .3 * r(), g = 850, o_ = (r() - .5) * 40 * (1 - m), dx = (r() - .5) * 90, sp_ = (r() - .5) * 18, a0 = r() * 6; return t => { const q = t - t0; if (q <= 0 || q > l0) return null; const x = r0[0] + e[0] * LEN * m + n[0] * o_ * K + dx * blast(q, 4) / 4 * K, y0 = r0[1] + e[1] * LEN * m + n[1] * o_ * K, fy = mix(o[1], ground(...Q)[1], m) + 8 * K, y = min(fy, y0 + .5 * g * q * q * K); return {x, y, size: z * K, a: 1 - smooth(seg(q, l0 - .25, l0)), lit: .25 * exp(-q * 4), spin: a0 + sp_ * min(q, .35)}; }; }, {pal});
  return t => {
    const z = t - HIT, Z = max(0, z), b = z > 0 ? exp(-z * 5) : 0, off = 1 - smooth(seg(t, END - .5, END - .05)), c = smooth(seg(t, .02, GO)), bk = seg(t, BK, BK + .18) ** 1.6; if (given) D.alpha = 0;
    s.dim(.30 * smooth(seg(t, .02, .22)) * (1 - smooth(seg(t, .80, 1.35))), [(r0[0] + 2 * c0[0]) / 3, (r0[1] + 2 * c0[1]) / 3], l * .4 + 240 * K); boom.set(t); A.flash = .5 * smooth(seg(t, 0, .10)) * exp(-max(0, t - .12) * 7);
    const go = seg(t, GO, GO + 2.4 * F1), bk1 = smooth(seg(t, BK, BK + .26)), br = z > 0 ? exp(-z * 6) : 1; core.draw(go > 0 && bk1 < .98 ? [{path: m => [mix(r0[0], r0[0] + e[0] * LEN * .94, m), mix(r0[1], r0[1] + e[1] * LEN * .94, m)], from: 0, to: go * (1 - bk1), w: 92 * K, a: .9 * (1 - bk1), heat: .5 + 1.1 * br, head: .3, x: 1}] : []);
    pil.set({k: 1, up: t < GO ? 1 : t < BK ? mix(1, .46, smooth(seg(t, GO, GO + .05))) : mix(.46, 1, smooth(seg(t, BK + .10, BK + .36))), heat: .34 + 1.0 * c * (t < BK ? 1 : exp(-(t - BK - .3) * 3.5) * (t > BK + .3 ? 1 : 0) + (t <= BK + .3 ? 1 : 0)), hot: t < BK ? 0 : exp(-max(0, t - BK - .36) * 4), hit: .25 * c * (t < GO ? 1 : exp(-(t - GO) * 12)), dx: (t < GO ? 1.8 * c * sin(t * 170) : -e[0] * 5 * exp(-(t - GO) * 9)) * KO});
    ck.set((t < BK ? .4 + .6 * c : 1 - smooth(seg(t, BK, END - .2))) * smooth(seg(t, .02, .08)) * off, {go: .3 + .6 * c, heat: (t < GO ? .4 + 1.0 * c : .6 + .9 * exp(-(t - GO) * 6)) * (.88 + .12 * sin(t * 60)), sq: .5}); lo.set((.55 * c * (t < GO ? 1 : exp(-(t - GO) * 2.5))) * off); lit.set(.85 * b); au.set(1.0 * b * off, 234, 262);
    fl.draw(t > GO ? [{p: [o, ground(Q[0] + fd[0] * 1.3, Q[1] + fd[1] * 1.3)], w: 170 * K, a: .7 * exp(-Z * 4.5), heat: .85}] : []); dust.set((t < GO ? .4 * c : .75 * (1 - smooth(seg(t, .75, END - .1)))) * off, {go: .7 * c + 1.3 * blast(max(0, t - GO), 5), hole: -.1 + 1.3 * smooth(seg(t, .5, 1.4)), flow: 1, lit: .9 * exp(-max(0, t - GO) * 4)}); d2.set(z > 0 ? .8 * smooth(seg(z, 0, .04)) * (1 - smooth(seg(z, .25, .8))) : 0, {go: 2.3 * blast(Z, 6), hole: .1 + 1.6 * smooth(seg(z, .08, .7)), flow: 1.2, lit: 1.2 * exp(-Z * 5)});
    C.flash = .9 * (z > 0 ? exp(-max(0, z - .02) * 9) : 0); C.px(e[0] * 15 * (z > 0 ? exp(-z * 6) * min(1, z / .03) : 0) * K, 0); C.turn(1, (sign(e[0]) || 1) * .12 * (z > 0 ? exp(-z * 6) : 0));
  };
}

return { info, build };
};
