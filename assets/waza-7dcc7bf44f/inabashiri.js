// 試す/enshutsu/utsusu.mjs が、VFX支部の「稲走り」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, ground, stand} = yobu("舞台");
const 雷 = yobu("部品_雷");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, abs} = Math, TAU = PI * 2;
const info = {sec: 1.15, HIT: .183, light: .8, bloom: .28};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(6.5, 8.5); C.cell(8.5, 8.5); B.cell(4.2, 5.9); D.cell(9.9, 7.5);
  const P = A.cellAt, G = C.cellAt, L = hypot(G[0] - P[0], G[1] - P[1]) || 1, e = [(G[0] - P[0]) / L, (G[1] - P[1]) / L], n = [-e[1], e[0]], F1 = 1 / 60, KICK = 9 * F1, LAND = KICK + 2 * F1, END = 1.15, wide = min(1, L / 1.6), N = L < 1.5 ? 2 : L < 2.9 ? 3 : min(7, Math.round(L * 1.2));
  const on = (x, y = 0) => [P[0] + e[0] * x + n[0] * y, P[1] + e[1] * x + n[1] * y], turnAt = Array.from({length: N + 1}, (_, i) => i === 0 || i === N ? [L * i / N, 0] : [L * (i / N + (i % 2 ? -.06 : .035)), (i % 2 ? -.66 : .62) * wide]), px = ([x, y], h = 0) => { const c = on(x, y), g = ground(...c); return [g[0], g[1] - h * stand(...c).k]; };
  const pal = PAL.雷, sub = PAL.雷橙;
  const suck = 流.rays(s, {cell: P, R: 2.3, pal, seed: 1, fall: .8, bend: .9, hot: 1.0}), glow = 術.pool(s, {cell: () => A.cellAt, R: 1.35, pal, seed: 2, dark: .2});
  雷.crawl(s, {t0: .0, at: ground(...P), reach: 1.7, roots: 9, size: .62, run: 16, life: .12, pal, sub, seed: 3}); 雷.cling(s, {t0: .0, t1: KICK, actor: A, power: 1.15, pal, sub, seed: 4});
  const gone = t => t > KICK + F1 * .5, near = (i, r) => px([r * cos(i * 2.4 + .4), r * sin(i * 2.4 + .4)], 24);
  for (let i = 0; i < N; i++) { 雷.bolt(s, {t0: KICK - F1 * 1.02, from: t => gone(t) ? px(turnAt[i], 24) : near(i, .12), to: t => gone(t) ? px(turnAt[i + 1], 24) : near(i, .75), size: .72, strikes: 5, rough: .055, branches: 3, hit: 0, pal, sub, seed: 10 + i, shape: {reach: 46, cords: 1}}); }
  流.wake(s, {P, G, T0: KICK - .06, du: .06, pw: 1, from: LAND - F1 * .5, wd: .95, pal, seed: 5, k: .55});
  雷.burstArcs(s, {t0: KICK, at: ground(...P), n: 7, reach: 80, size: .45, flat: true, pal, sub, seed: 6, sparks: .4});
  雷.nova(s, {t0: LAND, at: () => A.at, size: 170, life: .22, squash: .9, pal, sub, seed: 7}); 雷.flare(s, {t0: LAND, at: () => A.at, size: 260, life: .16, pal, seed: 8});
  雷.burstArcs(s, {t0: LAND, at: () => A.at, n: 9, reach: 128, size: .55, pal, sub, seed: 9, sparks: .8}); 雷.crawl(s, {t0: LAND, at: ground(...G), reach: 2.0, roots: 10, size: .66, run: 8, life: .46, pal, sub, seed: 11});
  雷.cling(s, {t0: LAND, t1: .80, actor: A, power: .9, pal, sub, seed: 12});
  return t => {
    const q = t - KICK, z = t - LAND, c = smooth(seg(t, 0, KICK)), there = z > -F1 * .5, run = q > F1 * .5 && !there; C.alpha = 0;
    suck.set((.25 + .8 * c) * smooth(seg(t, 0, .04)) * (q < 0 ? 1 : exp(-q * 30)), {go: mix(2.3, 1.2, c), flow: 6 * t + 50 * t * t, core: .9 * c * c});
    glow.set(q < 0 ? .5 * c : !there ? 0 : (.85 * exp(-z * 3) + .18 * (.7 + .3 * sin(t * 61))) * (1 - smooth(seg(t, .72, 1.05))));
    A.cell(...(there ? G : P)); A.px(0, q < 0 ? 4 * c : 0); A.flash = q < 0 ? .35 * c * (.7 + .3 * sin(t * 90)) : there ? .95 * exp(-max(0, z) * 9) + .10 * (sin(t * 73) > .4) * (1 - seg(t, .6, .8)) : 1; A.alpha = run ? 0 : 1;
  };
}

return { info, build };
};
