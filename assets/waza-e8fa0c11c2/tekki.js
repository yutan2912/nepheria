// 試す/enshutsu/utsusu.mjs が、VFX支部の「鉄騎の進軍」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, ground, stand} = yobu("舞台");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {aura, gather, risers} = yobu("部品_体");
const {swell} = yobu("部品_居合");
const {impact} = yobu("部品_当たり");
const {bow, sheet} = yobu("部品_波頭");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.9, HIT: .39, stops: [[.43, .12]], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.鉄; A.cell(5.5, 8.5); C.cell(8.5, 8.5); B.cell(4.0, 5.8); D.cell(12.6, 8.6);
  const P = [...A.cellAt], G = [...C.cellAt], L = hypot(G[0] - P[0], G[1] - P[1]) || 1, e = [(G[0] - P[0]) / L, (G[1] - P[1]) / L], KICK = .34, DU = 3 * F1, LAND = KICK + DU, END = 1.9, K = A.k, gs = stand(...G), ps = stand(...P), sx = (() => { const x = gs.x - ps.x, y = gs.y - ps.y, q = hypot(x, y) || 1; return [x / q, y / q]; })(), fr = .74, MID = [(P[0] + G[0]) / 2 + e[0] * .8, (P[1] + G[1]) / 2 + e[1] * .8];
  const wave = bow(s, {cell: MID, R: L / 2 + 3.2, pal, seed: 1}), sh = sheet(s, {pal, seed: 2}), sink = 術.warpGrid(s, {cell: P, R: 2.0, pal, edge: pal.core, seed: 3}), shade = 術.pool(s, {cell: P, R: 1.9, pal, seed: 4, dark: .35}), lit = 術.pool(s, {cell: [G[0] + e[0] * .5, G[1] + e[1] * .5], R: 2.7, pal, seed: 5, dark: .25}), fl = swell(s, {pal, seed: 6, st: 1}), au = aura(s, A, pal), nose = ground(G[0] + e[0] * fr, G[1] + e[1] * fr), boom = impact(s, {pal, cell: [G[0] + e[0] * .6, G[1] + e[1] * .6], at: [nose[0], nose[1] - 24 * K], dir: sx, fd: e, T: LAND, pow: 1.1, n: 90, spread: .40, run: 2.4, R: 3.2, seed: 20});
  流.wake(s, {P, G, T0: KICK, du: DU, pw: 1, wd: 1.05, k: 1.15, md: 0, pal, seed: 7}); gather(s, A, {pal, seed: 10, n: 150, T1: KICK - .04, R: 1.7, h: 20});
  const dust = [-1, 1].map((q, i) => 流.fog(s, {cell: G, R: 3.0, pal: PAL.砂, light: pal.mid, dir: [e[0] * .45 - e[1] * q * .9, e[1] * .45 + e[0] * q * .9], wid: .75, seed: 8 + i}));
  risers(s, G, {pal: PAL.命, seed: 12, n: 90, T: LAND + .42, span: .35, R: .6, h: 120});
  return t => {
    const c = smooth(seg(t, .02, KICK - .05)), k = seg(t, KICK, LAND), z = t - LAND, Z = max(0, z), b = z > 0 ? exp(-z * 4.5) : 0, off = 1 - smooth(seg(t, END - .6, END - .05)), gone = t > KICK && t < LAND, pos = z < 0 ? mix(0, L, k) : L, f = z < 0 ? mix(.50, fr, c) + pos : L + fr + 1.15 * blast(Z, 6);
    s.dim(.32 * smooth(seg(t, .02, .28)) * (1 - smooth(seg(t, .75, 1.3))), [(ps.x + 2 * gs.x) / 3, (ps.y + 2 * gs.y) / 3], L * 42 + 250 * K); boom.set(t);
    C.alpha = 0; A.alpha = gone ? 0 : 1; if (z >= 0) A.cell(8.5, 8.5); A.px(z < 0 ? -sx[0] * 7 * c * K : sx[0] * 12 * exp(-z * 7) * (1 - exp(-z * 40)) * K, z < 0 ? 5 * c * K : 4 * exp(-z * 6) * K); A.turn(1, (sign(sx[0]) || 1) * (z < 0 ? -.05 * c : .15 * exp(-z * 6))); A.flash = z < 0 ? .25 * c : .75 * exp(-z * 7);
    sink.set({k: .9 * c * (z < 0 ? 1 : exp(-z * 8)), amt: .9 * c * (z < 0 ? 1 : 0), tw: 0, sz: .8, in_: .2, rg: -1, rk: 0}); shade.set(.8 * c * (1 - k));
    const on = [P[0] + e[0] * f, P[1] + e[1] * f]; wave.set(z < 0 ? c : exp(-z * 3.2), {at: on, e, hot: z < 0 ? .55 + .5 * c + .8 * k : .9 + .8 * exp(-z * 7), tail: z < 0 ? .22 + 1.2 * k : .35 + .9 * exp(-z * 5)});
    const q = pos + fr - .04; sh.draw({at: [P[0] + e[0] * q, P[1] + e[1] * q], e, h: (70 + 90 * c + 40 * b) * (1 - .35 * smooth(seg(t, END - .7, END - .05))), wd: 1.10, a: c * off, heat: z < 0 ? .45 + .5 * c + .5 * k : .62 + 1.0 * b});
    fl.draw(t > KICK ? [{p: [ground(P[0] - e[0] * .3, P[1] - e[1] * .3), ground(G[0] + e[0] * (fr + .9), G[1] + e[1] * (fr + .9))], w: 230 * K, a: .85 * exp(-Z * 4), heat: .9}] : []); dust.forEach(x => x.set(z > 0 ? .85 * smooth(seg(z, 0, .05)) * (1 - smooth(seg(z, .25, .85))) : 0, {go: 2.7 * blast(Z, 5.5), hole: .2 + 1.9 * smooth(seg(z, .08, .8)), flow: 1.2 * blast(Z, 4), lit: 1.2 * exp(-Z * 5)}));
    lit.set((z > 0 ? .25 + .9 * b : 0) * off); au.set((z < 0 ? .5 * c * (1 - k) : .35 + .9 * b) * off, 236, 264);
  };
}

return { info, build };
};
