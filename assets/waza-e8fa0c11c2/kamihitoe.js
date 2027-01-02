// 試す/enshutsu/utsusu.mjs が、VFX支部の「紙一重」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, ground, stand, foe} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {ghost} = yobu("部品_残像");
const {aura, gather, risers} = yobu("部品_体");
const {rift, swell} = yobu("部品_居合");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.0, HIT: .56, HITS: [.56, .84, 1.06], stops: [[.60, .13]], light: .85, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.演算, hot = PAL.狙い; A.cell(8.5, 8.5); 術.crowd(s, {C: [13.4, 7.4], D: [12.9, 11.2]}); B.cell(5.2, 5.8);
  const P = [...A.cellAt], Q = Array.isArray(foe('C')) || foe('C') === undefined ? [...C.cellAt] : [P[0] + 5, P[1] - 1], LQ = hypot(P[0] - Q[0], P[1] - Q[1]) || 1, d = [(P[0] - Q[0]) / LQ, (P[1] - Q[1]) / LQ], n = [-d[1], d[0]], K = A.k, END = 2.0, L0 = 5.4, L1 = 4.6, o0 = stand(...P);
  const on = (r, o) => { const q = stand(P[0] + d[0] * r + n[0] * o, P[1] + d[1] * r + n[1] * o); return [q.x, q.y]; }, gr = (r, o) => ground(P[0] + d[0] * r + n[0] * o, P[1] + d[1] * r + n[1] * o);
  const SL = [[.50, .56], [.79, -.52], [1.01, 0]], off = t => SL.reduce((p, [T, to]) => t > T ? mix(p, to, blast(t - T, 36)) : p, 0), LN = [[.56, .02, .15, 1.45], [.84, .54, .15, 1.45], [1.06, -.50, .36, 1.7]].map(([h, o, w, g], i) => ({h, o, w, g, i, a0: i ? h - .20 : .06, da: i ? .05 : .16}));
  const aim = rift(s, {pal: hot, seed: 1, half: 90 * K}), fire = LN.map((l, i) => rift(s, {pal: hot, seed: 2 + i, half: 170 * K})), fl = swell(s, {pal: hot, seed: 5, st: 1}), au = aura(s, A, pal), lit = 術.pool(s, {cell: P, R: 2.3, pal, seed: 6, dark: .3}), grid = 術.warpGrid(s, {cell: P, R: 3.0, pal, edge: pal.core, seed: 7}), gh = [0, .56, -.52].map((o, i) => ({o, T: SL[i][0], h: LN[i].h, m: ghost(s, {who: A, pal, edge: pal.core, seed: 8 + i, nb: 7})}));
  火.motes(s, 300, 12, (r, i) => { const o = LN[i % 3], x = -1.0 + 5.2 * r() ** 1.2, sd = r() < .5 ? -1 : 1, t0 = o.h + .03 + (x + 1) * .008, l = .2 + .45 * r(), z = (2.6 + 5.6 * r() ** 2) * (i % 3 === 2 ? 1.2 : 1), v = .8 + 3.0 * r() ** 1.3, w = (.1 + .55 * r() ** 1.6) * (i % 3 === 2 ? 1.5 : 1), h = 24 * (r() - .5); return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const [X, Y] = on(x + v * blast(q, 5), o.o + sd * w * blast(q, 6)); return {x: X, y: Y + h + 24 * j * j, size: z, stretch: 2.5, hot: 1.1 - .6 * j, gain: 2.2 * (1 - j)}; }; }, {pal: hot});
  risers(s, P, {pal, seed: 13, n: 120, T: 1.08, span: .4, R: .6, h: 150, l0: .4}); gather(s, A, {pal, seed: 14, n: 90, T0: .0, T1: .36, R: 1.5, h: 46});
  return t => {
    const o = off(t), q = stand(P[0] + n[0] * o, P[1] + n[1] * o), y = t - 1.06, Y = max(0, y), end = 1 - smooth(seg(t, END - .55, END - .05)), sv = SL.reduce((m, [T, to], i) => t > T ? [T, to - (i ? SL[i - 1][1] : 0)] : m, [9, 0]), mv = t > sv[0] ? exp(-(t - sv[0]) * 16) : 0, k = smooth(seg(t, .04, .34));
    s.dim(.42 * smooth(seg(t, .02, .32)) * (1 - smooth(seg(t, 1.12, 1.7))), [o0.x, o0.y], 290 * K);
    A.px(q.x - o0.x, q.y - o0.y); A.turn(1, -.16 * sign(sv[1] * (gr(0, 1)[0] - gr(0, 0)[0]) || 1) * mv); A.flash = .25 * k * (y < 0 ? 1 : exp(-y * 6)) + .5 * mv;
    aim.draw(LN.filter(l => t > l.a0 && t < l.h).map(l => { const m = easeOut(seg(t, l.a0, l.a0 + l.da)), w = smooth(seg(t, l.h - .12, l.h)); return {p: [on(-L0, l.o), on(mix(-L0 + .3, l.i ? .3 : -.05, m), l.o)], op: 0, hot: .15 + .7 * w, a: (.42 + .5 * w) * smooth(seg(t, l.a0, l.a0 + .06)), x: l.i}; }));
    const G = []; LN.forEach((l, i) => { const z = t - l.h; if (z < -F1 * .5 || z > .52) return fire[i].draw([]); const to = min(1, (z + F1) / .05), fr = smooth(seg(z, .12, .46)) * .97, op = l.w * blast(z + F1, 50) * (1 - smooth(seg(z, .07, .30)) ** 1.2), a = 1 - smooth(seg(z, .26, .50)); fire[i].draw([{p: [on(mix(-L0, L1, fr), l.o), on(mix(-L0, L1, to), l.o)], op, hot: mix(l.g, .3, smooth(seg(z, .05, .20))), a, x: i}]); G.push({p: [gr(mix(-L0, L1, fr), l.o), gr(mix(-L0, L1, to), l.o)], w: (150 + 190 * l.w) * K, a: (.62 + .5 * l.w) * exp(-max(0, z) * 4), heat: .5 + .5 * exp(-max(0, z) * 9)}); }); fl.draw(G);
    for (const g of gh) { const z = t - g.T, x = t - g.h, p = stand(P[0] + n[0] * g.o, P[1] + n[1] * g.o); g.m.set([p.x, p.y], K, {k: z > 0 ? 1.35 * exp(-max(0, x) * 4.5) : 0, op: z > 0 ? 1 - .9 * smooth(seg(x, .03, .5)) : 0, sl: x > 0 ? .40 * blast(x, 9) : 0}); }
    const b = y > 0 ? exp(-y * 4) : 0; au.set((.75 * k + .5 * mv + 1.1 * b) * end, 236, 268); lit.set((.5 * k + .7 * b) * end); grid.set({k: (.55 * k + .7 * b) * end, amt: -.22 * k * (y < 0 ? 1 : exp(-y * 8)), tw: 0, sz: .5, in_: .2, rg: y > 0 ? 2.9 * blast(Y, 5) : -1, rk: y > 0 ? .9 * exp(-y * 4) : 0});
  };
}

return { info, build };
};
