// 試す/enshutsu/utsusu.mjs が、VFX支部の「夜行_戻り」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, ground, stand} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {ghost, tile} = yobu("部品_残像");
const {sheen} = yobu("部品_幕");
const {aura} = yobu("部品_体");
const {rift, swell} = yobu("部品_居合");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sign} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.5, HIT: .34, HITS: [.34], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(9.5, 8.5); C.cell(5.5, 8.5); B.cell(3.4, 5.8); D.cell(11.4, 10.2);
  const P = [...A.cellAt], G = [...C.cellAt], L = hypot(G[0] - P[0], G[1] - P[1]) || 1, e = [(G[0] - P[0]) / L, (G[1] - P[1]) / L], KICK = .28, LAND = KICK + 2 * F1, HIT = .34, END = 1.5, pal = PAL.夜, p0 = stand(...P), p1 = stand(...G), K = (p0.k + p1.k) / 2, dx = p1.x - p0.x, dy = p1.y - p0.y, l = hypot(dx, dy) || 1, d = [dx / l, dy / l], n = [-d[1], d[0]], S0 = [p0.x - d[0] * 56 * K, p0.y - d[1] * 56 * K], S1 = [p1.x + d[0] * 76 * K, p1.y + d[1] * 76 * K], WD = .50 * max(.6, min(1, (l + 132 * K) / (520 * K))), ln = k => [mix(S0[0], S1[0], k), mix(S0[1], S1[1], k)];
  const cut = rift(s, {pal, seed: 21, half: 150 * K}), under = swell(s, {pal, seed: 22}), pin = tile(s, {cell: G, pal, edge: pal.core, seed: 6}), film = sheen(s, {cell: G, R: 2.8, lim: 2.4, pal, seed: 23, even: .6}), stay = 術.pool(s, {cell: G, R: 1.9, pal, seed: 24, dark: .3}), gone = ghost(s, {who: A, pal, edge: pal.core, seed: 25, nb: 9}), au = aura(s, A, pal);
  流.wake(s, {P, G: [G[0] + e[0] * .8, G[1] + e[1] * .8], T0: KICK, du: .05, pw: 1, wd: .75, k: .9, md: 0, pal, seed: 26});
  火.motes(s, 220, 30, r => { const m = .08 + .86 * r(), sd = r() < .5 ? -1 : 1, v = (26 + 130 * r() ** 1.5) * sin(m * PI), q0 = .25 + .5 * r(), z = 2.8 + 5.5 * r() ** 2, g = 60 + 150 * r(); return t => { const q = t - HIT, j = q / q0; if (j <= 0 || j >= 1) return null; const [x, y] = ln(m), k = (14 + v * blast(q, 6)) * K, w = g * blast(q, 5) * K; return {x: x + n[0] * sd * k + d[0] * w, y: y + n[1] * sd * k * .8 + d[1] * w, size: z, stretch: 2.4, hot: 1.1 - .6 * j, gain: 2.1 * (1 - j) * smooth(seg(q, 0, .04))}; }; }, {pal});
  return t => {
    const c = smooth(seg(t, .02, KICK)), q = t - KICK, z = t - LAND, y = t - HIT, off = 1 - smooth(seg(t, END - .5, END - .04)), moved = q > F1 * .5, hit = y > 0 ? exp(-y * 6) : 0;
    s.dim(.46 * smooth(seg(t, .02, .24)) * (1 - smooth(seg(t, HIT + .15, HIT + .7))), [(p0.x + p1.x) / 2, (p0.y + p1.y) / 2], (l * .5 + 160) * K); C.alpha = 0;
    pin.set((q < 0 ? .5 + .9 * c : 1.5 * exp(-q * 3.4)) * smooth(seg(t, 0, .05)) * off, 1.3); au.set(q < 0 ? .7 * c : (.35 + 1.1 * hit) * off, 236, 262); stay.set(z > 0 ? (.35 + .7 * exp(-z * 4)) * off : .35 * c); film.set(y > 0 ? 1.15 * exp(-y * 3.6) : 0, {r: .3 + 1.2 * blast(max(0, y), 5.5), wi: .6, wo: .6, hot: .9 + .5 * hit});
    A.cell(...(moved ? G : P)); A.alpha = moved && z < -F1 * .5 ? 0 : 1; A.flash = z > -F1 * .5 ? .95 * exp(-max(0, z) * 8) : q > -F1 * 1.5 ? 1 : .25 * c; A.px(q < 0 ? -d[0] * 7 * c : d[0] * 6 * exp(-max(0, z) * 9), q < 0 ? 5 * c : 4 * exp(-max(0, z) * 8)); gone.set([p0.x, p0.y], p0.k, {k: q > 0 ? 1.1 * exp(-q * 4) : 0, op: 1 - .85 * smooth(seg(q, .06, .5)), sl: .08 + .4 * smooth(seg(q, .02, .5))});
    const open = y < 0 ? 0 : .62 * WD * blast(y, 50) * (1 - smooth(seg(y, .12, .40)) ** 1.3), run = min(1, max(0, q + F1) / (2 * F1)), link = q < -F1 * .5; cut.draw(t > .08 && y < .75 ? [link ? {p: [[p1.x, p1.y + 6], [mix(p1.x, p0.x, smooth(seg(t, .08, .22))), mix(p1.y, p0.y, smooth(seg(t, .08, .22))) + 6]], op: 0, hot: .2 + .6 * c, a: .75 * c, x: 1} : {p: [S0, ln(max(.02, run))], op: open, hot: y < 0 ? 1.4 : mix(1.25, .05, smooth(seg(y, .03, .11))) + (y > .38 ? 1.1 * exp(-(y - .38) * 8) : 0), a: 1 - smooth(seg(y, .42, .74)), x: 1}] : []);
    under.draw(q > 0 && q < 1 ? [{p: [ground(P[0] - e[0] * 1.0, P[1] - e[1] * 1.0), ground(G[0] + e[0] * 1.3, G[1] + e[1] * 1.3)], w: 240 * K, a: .8 * exp(-q * 3.6), heat: .40 + .4 * exp(-max(0, y) * 9) * (y > 0 ? 1 : 0)}] : []);
  };
}

return { info, build };
};
