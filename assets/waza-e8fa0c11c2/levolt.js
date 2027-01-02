// 試す/enshutsu/utsusu.mjs が、VFX支部の「レイヴォルト」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, ground} = yobu("舞台");
const 雷 = yobu("部品_雷");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.25, HIT: .28, light: .8, bloom: .26};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(5.5, 8.5); C.cell(10.5, 8.5); B.cell(4.2, 6.1); D.cell(13.4, 10.2);
  const pal = PAL.雷, sub = PAL.雷橙, HIT = .28, TWO = .38, K = C.k, G = [...C.cellAt], a = () => [A.at[0], A.at[1] - 6], b = () => [C.at[0], C.at[1] - 2];
  雷.cling(s, {t0: .0, t1: .24, actor: A, power: .75, pal, sub, seed: 2}); 雷.flare(s, {t0: .0, at: b, size: 120, life: .34, gain: .7, pal, seed: 3}); 雷.burstArcs(s, {t0: .01, at: b, n: 5, reach: 62, size: .34, pal, sub, seed: 4, sparks: .5});
  雷.bolt(s, {t0: .16, from: a, to: b, size: .34, strikes: 2, rough: .10, branches: 4, hit: 0, pal, sub, seed: 5});
  雷.bolt(s, {t0: HIT, from: a, to: b, size: .88, strikes: 3, rough: .12, branches: 6, hit: 1, pal, sub, seed: 6}); 雷.bolt(s, {t0: TWO, from: a, to: b, size: .62, strikes: 3, rough: .15, branches: 5, hit: 1, pal, sub, seed: 7});
  for (const [i, t0, z] of [[0, HIT, 1], [1, TWO, .8]]) { 雷.nova(s, {t0, at: b, size: 250 * z, life: .26, squash: .9, pal, sub, seed: 8 + i}); 雷.flare(s, {t0, at: b, size: 380 * z, life: .2, pal, seed: 10 + i}); 雷.burstArcs(s, {t0, at: b, n: 11, reach: 134 * z, size: .58, pal, sub, seed: 12 + i, sparks: 1}); }
  雷.crawl(s, {t0: HIT, at: ground(...G), reach: 1.5, roots: 9, size: .62, run: 8, life: .55, pal, sub, seed: 14}); 雷.pool(s, {t0: HIT, at: ground(...G), size: 4.2, gain: .9, life: .8, pal, seed: 15}); 雷.cling(s, {t0: HIT, t1: 1.02, actor: C, power: 1.1, pal, sub, seed: 16});
  return t => { const k = (T, a) => t > T ? a * exp(-(t - T) * 9) : 0, sh = k(HIT, 1) + k(TWO, .8); C.flash = min(.95, k(HIT, .9) + k(TWO, .7)); C.px(sign(C.at[0] - A.at[0] || 1) * 7 * sh + 2.4 * sin(t * 170) * sh, 0); A.flash = .25 * smooth(seg(t, 0, .1)) * (1 - smooth(seg(t, .24, .4))); };
}

return { info, build };
};
