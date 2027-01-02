// 試す/enshutsu/utsusu.mjs が、VFX支部の「励磁」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, rng, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 雷 = yobu("部品_雷");
const {impact} = yobu("部品_当たり");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.7, HIT: .46, HITS: [.46, .56, .66, .78], stops: [[.825, .10]], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(5.5, 8.5); C.cell(10.5, 8.5); B.cell(4.2, 6.1); D.cell(13.4, 10.2);
  const pal = PAL.雷, sub = PAL.雷橙, P = [...A.cellAt], Q = [...C.cellAt], HITS = [.46, .56, .66, .78], L = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, e = [(Q[0] - P[0]) / L, (Q[1] - P[1]) / L], g = (a, r) => ground(Q[0] + cos(a) * r, Q[1] + sin(a) * r), foot = ground(...Q), body = () => [C.at[0], C.at[1] + 4], a0 = atan2(-e[1], -e[0]), near = [Q[0] - e[0] * 1.9, Q[1] - e[1] * 1.9];
  雷.cling(s, {t0: 0, t1: .24, actor: A, power: .7, pal, sub, seed: 1}); 雷.bolt(s, {t0: .12, from: ground(...P), to: ground(...near), size: .24, strikes: 2, rough: .11, branches: 5, hit: 0, pal, sub, seed: 2, layer: 'floor'});
  const R = rng(4), N = 20; for (let i = 0; i < N; i++) { const v = i % 4, T = HITS[v] - .10 - .03 * R(), a = a0 + TAU * ((i * .382) % 1) + .3 * R(), r = 1.35 + .65 * R(); 雷.bolt(s, {t0: T, from: g(a, r), to: [foot[0] + (R() - .5) * 24, foot[1] + (R() - .5) * 10], size: .15 + .035 * v, strikes: 2, rough: .17, branches: 4, hit: 0, pal, sub, seed: 10 + i, layer: 'floor'}); }
  HITS.forEach((T, i) => { const k = [.5, .62, .76, 1][i]; 雷.pool(s, {t0: T, at: foot, size: 2.6 + 1.7 * k, gain: .75 * k, life: .55, pal, seed: 30 + i}); 雷.flare(s, {t0: T, at: body, size: 230 + 230 * k, life: .16 + .10 * k, gain: .65 + .65 * k, pal, seed: 34 + i}); 雷.cling(s, {t0: T, t1: i < 3 ? HITS[i + 1] + .05 : 1.5, actor: C, power: [.6, .9, 1.25, 1.7][i], pal, sub, seed: 38 + i}); });
  雷.nova(s, {t0: HITS[3], at: body, size: 340, life: .30, squash: .95, pal, sub, seed: 44});
  const boom = impact(s, {pal, cell: Q, at: [C.at[0], C.at[1]], dir: [0, -1], T: HITS[3], pow: 1.0, n: 200, spread: 2.1, run: 0, seed: 60}), glow = 術.pool(s, {cell: Q, R: 2.8, pal, seed: 61, dark: .25});
  火.motes(s, 220, 50, r => { const a = r() * TAU, d = .9 + 1.5 * r(), T = HITS[r() * 4 | 0] + .02, l = .12 + .07 * r(), z = 2.6 + 4.5 * r() ** 2; return t => { const j = (t - T + l) / l; if (j <= 0 || j >= 1) return null; const [x, y] = g(a, d * (1 - j ** 1.9)); return {x, y: y - 4 - 30 * j ** 3, size: z, stretch: 2.4, hot: .6 + .5 * j, gain: 2.1 * min(1, j * 4)}; }; }, {pal});
  return t => { const y = t - HITS[3], Y = max(0, y), mid = [(A.at[0] + C.at[0] * 2) / 3, C.at[1]]; s.dim(.31 * smooth(seg(t, .02, .34)) * (1 - smooth(seg(t, 1.05, 1.6))), mid, (L * 42 + 210) * C.k); boom.set(t); glow.set(t > HITS[0] ? .8 * max(0, ...HITS.map((T, i) => t > T ? [.4, .5, .65, 1][i] * exp(-(t - T) * 6) : 0)) + .25 * (1 - smooth(seg(t, 1.25, 1.65))) : 0); const sh = HITS.reduce((m, T, i) => m + (t > T ? [.4, .5, .65, 1][i] * exp(-(t - T) * 12) : 0), 0), on = smooth(seg(t, HITS[0], HITS[3])) * (1 - smooth(seg(t, 1.35, 1.65))); C.flash = min(.95, .8 * sh + .10 * on); C.px(2.6 * sin(t * 165) * min(1, sh + .22 * on), 0); A.flash = .25 * smooth(seg(t, 0, .08)) * (1 - smooth(seg(t, .16, .32))); };
}

return { info, build };
};
