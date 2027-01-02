// 試す/enshutsu/utsusu.mjs が、VFX支部の「エクストラ・ムロス」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, ground, stand} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {ghost, tile} = yobu("部品_残像");
const {caustic, column} = yobu("部品_水光");
const {rift, swell} = yobu("部品_居合");
const {zone} = yobu("部品_柱");
const {aura} = yobu("部品_体");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.3, HIT: .21, stops: [[.33, .07]], light: .9, bloom: .33};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.夜; A.cell(6.5, 8.5); C.cell(8.5, 8.5); B.cell(4.4, 5.4); D.cell(11.6, 6.6);
  const P = [...A.cellAt], G = [...C.cellAt], L = hypot(G[0] - P[0], G[1] - P[1]) || 1, e = [(G[0] - P[0]) / L, (G[1] - P[1]) / L], n = [-e[1], e[0]], K = A.k, KICK = 11 * F1, LAND = KICK + 2 * F1, END = 1.3, px = (x, y = 0, h = 0) => { const a = P[0] + e[0] * x + n[0] * y, b = P[1] + e[1] * x + n[1] * y, q = stand(a, b), g = ground(a, b); return [g[0], g[1] - h * q.k]; };
  const area = zone(s, {cell: P, pal, half: 1.5, seed: 1}), from = tile(s, {cell: P, pal, edge: pal.core, seed: 2}), to = tile(s, {cell: G, pal, edge: pal.core, seed: 3}), grid = 術.warpGrid(s, {cell: P, R: 2.5, pal, edge: pal.mid, seed: 4}), body = rift(s, {pal, seed: 5, half: 120 * K}), snap = column(s, {cell: P, pal, seed: 6, hw: 62, h: 250}), under = swell(s, {pal, seed: 7, st: 1}), stay = 術.pool(s, {cell: G, R: 2.1, pal, seed: 8, dark: .3}), film = caustic(s, {cell: G, R: 2.4, pal, seed: 9}), au = aura(s, A, pal), grid1 = 術.warpGrid(s, {cell: P, R: 3.2, pal, edge: pal.core, seed: 14}), gone = ghost(s, {who: A, pal, edge: pal.core, seed: 10, nb: 8}), SN = LAND + .09, gP = ground(...P);
  火.motes(s, 150, 11, r => { const x = L * r(), y = (r() - .5) * .7, h = 8 + 86 * r(), l = .25 + .45 * r(), z = 2.6 + 5 * r() ** 2, v = .2 + 1.1 * r(), t0 = KICK + F1 + .02 * r(); return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const [X, Y] = px(x + v * blast(q, 5), y, h); return {x: X, y: Y, size: z, stretch: 2.2, hot: 1 - .55 * j, gain: 2 * (1 - j)}; }; }, {pal});
  火.motes(s, 90, 12, r => { const sd = r() * 4 | 0, m = (r() - .5) * 2.8, k0 = 1.5, t0 = LAND - .01 + .02 * r(), l = SN - LAND + .05 * r(), z = 3 + 5 * r() ** 2, h = 4 + 40 * r() ** 2; return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const k = mix(k0, .35, j * j), w = m * mix(1, .25, j * j), [X, Y] = ground(P[0] + [k, -k, w, w][sd], P[1] + [w, w, k, -k][sd]); return {x: X, y: Y - h, size: z, stretch: 1.2, hot: .7 + .5 * j, gain: 2.0 * min(1, j * 5) * (1 - smooth(seg(j, .55, .85)))}; }; }, {pal});
  火.motes(s, 170, 13, r => { const a = r() * TAU, d = .1 + .35 * r(), h0 = 110 * r() ** 1.5, t0 = SN + .02 * r(), l = .25 + .35 * r(), z = 2.4 + 4.6 * r() ** 2, v = 40 + 150 * r(), [X, Y] = ground(P[0] + cos(a) * d, P[1] + sin(a) * d); return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; return {x: X, y: Y - h0 - v * easeOut(j), size: z, stretch: 1.8, hot: 1 - .5 * j, gain: 1.9 * (1 - j)}; }; }, {pal});
  return t => {
    const q = t - KICK, z = t - LAND, c = smooth(seg(t, 0, KICK)), gone1 = q > F1 * .5, there = z > -F1 * .5, off = 1 - smooth(seg(t, END - .45, END - .04)); C.alpha = 0;
    const sn = seg(t, LAND, SN) ** 1.7, y = t - SN; area.set((z < 0 ? .25 + .75 * c : y < 0 ? 1.2 + .5 * sn : 1.7 * exp(-y * 7)) * smooth(seg(t, 0, .04)), {go: 1.5 * smooth(seg(t, 0, .10)) + .3, press: z < 0 ? .06 * c : .10 + .9 * sn * (y < 0 ? 1 : exp(-y * 9)), hf: mix(1.5, .46, sn)}); const Y = max(0, y); s.dim(.32 * smooth(seg(t, 0, .12)) * (1 - smooth(seg(t, SN + .12, SN + .6))), [(px(0)[0] + px(L)[0]) / 2, px(L / 2)[1]], (L * 50 + 220) * K); grid1.set({k: y > 0 ? 1.1 * exp(-y * 4) : 0, amt: y > 0 ? -.34 * exp(-y * 6) : 0, tw: 0, sz: .4, in_: .1, rg: y > 0 ? 3.0 * blast(y, 6) : -1, rk: y > 0 ? 1.1 * exp(-y * 5) : 0}); snap.set(y > -F1 * .5 ? 1 : 0, {go: .55 + .6 * blast(Y, 16), up: smooth(seg(y, .08, .50)), heat: 1.1 + 1.9 * exp(-Y * 9), w: 1 - .45 * smooth(seg(y, 0, .4))}); under.draw(q > 0 && q < .9 ? [{p: [ground(P[0] - e[0] * 1.1, P[1] - e[1] * 1.1), ground(G[0] + e[0] * 1.3, G[1] + e[1] * 1.3)], w: 230 * K, a: .85 * exp(-q * 4.5), heat: .5 + .45 * exp(-Y * 9) * (y > 0 ? 1 : 0)}] : []); grid.set({k: (q < 0 ? .7 * c : .7 * exp(-q * 5)), amt: -.42 * c * (q < 0 ? 1 : exp(-q * 7)), tw: 0, sz: .5, in_: .2, rg: q > 0 ? 2.4 * blast(q, 6) : -1, rk: q > 0 ? .8 * exp(-q * 5) : 0});
    from.set(q < 0 ? .7 * c : .7 * exp(-q * 9), 1.3); to.set(there ? (.55 + 1.0 * exp(-max(0, z) * 6)) * off : 0, 1.3); stay.set(there ? (.4 + .8 * exp(-max(0, z) * 5)) * off : 0); au.set(there ? (.4 + 1.1 * exp(-max(0, z) * 5)) * off : .8 * c, 236, 262); film.set(z > 0 ? off : 0, {r: .3 + 1.4 * blast(max(0, z), 5), rg: 1.1 * exp(-max(0, z) * 5), hot: .6 + .8 * exp(-max(0, z) * 5), core: .5 * exp(-max(0, z) * 6), fl: .12});
    body.draw(q > -F1 * .5 && q < .46 ? [{p: [px(-.45 + L * .9 * smooth(seg(q, .14, .44)), 0, 46), px(mix(0, L + .55, min(1, (max(0, q) + F1) / (2 * F1))), 0, 46)], op: .17 * blast(max(0, q), 40) * (1 - smooth(seg(q, .06, .26))), hot: 1.5 - 1.1 * smooth(seg(q, .05, .2)), a: 1 - smooth(seg(q, .2, .44)), x: 1}] : []);
    A.cell(...(there ? G : P)); A.alpha = gone1 && !there ? 0 : 1; A.px(q < 0 ? -5 * c * e[0] : 0, q < 0 ? 4 * c : 0); A.flash = there ? .95 * exp(-max(0, z) * 10) : .3 * c * c; const p0 = stand(...P); gone.set([p0.x, p0.y], p0.k, {k: gone1 ? 1.1 * (y < 0 ? 1 : exp(-y * 16)) : 0, op: gone1 ? 1 - .9 * smooth(seg(y, -.03, .12)) : 0, sl: .05 + .5 * smooth(seg(y, -.03, .10))});
  };
}

return { info, build };
};
