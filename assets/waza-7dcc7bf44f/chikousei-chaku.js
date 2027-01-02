// 試す/enshutsu/utsusu.mjs が、VFX支部の「遅効性返報術_着」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast} = yobu("舞台");
const 術 = yobu("部品_術");
const {lamps} = yobu("部品_灯");
const {aura} = yobu("部品_体");
const {rift} = yobu("部品_居合");
const {impact} = yobu("部品_当たり");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.35, HIT: .46, stops: [[.495, .07]], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor, hot = PAL.狙い; A.cell(8.5, 8.5); 術.crowd(s, {C: [13.0, 6.6], D: [13.2, 10.8]}); B.cell(5.2, 5.8);
  const P = [...A.cellAt], K = A.k, HIT = .46, END = 1.35, [x0, y0] = A.at, d = (() => { const l = hypot(1, .16); return [-1 / l, .16 / l]; })(), X = m => [x0 + d[0] * m * K, y0 + d[1] * m * K], go = rift(s, {pal: hot, seed: 1, half: 120 * K}), boom = impact(s, {pal: hot, cell: P, at: [x0, y0], dir: d, fd: [-1, .3], T: HIT, pow: .85, n: 190, spread: .4, run: 1.9, seed: 20}), au = aura(s, A, hot), lit = 術.pool(s, {cell: P, R: 1.9, pal: hot, seed: 2, dark: .25}), B3 = [.05, .20, .32, .40];
  lamps(s, 1, 10, () => t => { if (t > HIT) return null; const b = .35 + .65 * max(...B3.map((T, i) => t > T - .03 ? smooth(seg(t, T - .03, T)) * exp(-max(0, t - T) * (9 + 3 * i)) * (.7 + .1 * i) : 0)); return {x: x0, y: y0 + 6 * K, size: (110 + 50 * b) * K, stretch: 1, spin: 0, hot: 1 + .3 * b, gain: 1.5 * b * smooth(seg(t, 0, .05))}; }, {pal: hot});
  return t => {
    const z = t - HIT, b = z > 0 ? exp(-z * 5) : 0, off = 1 - smooth(seg(t, END - .5, END - .05)), p = z < 0 ? max(...B3.map(T => t > T ? exp(-(t - T) * 10) : 0)) : 0; s.dim(.24 * smooth(seg(t, .02, .3)) * (1 - smooth(seg(t, HIT + .2, HIT + .7))), A.at, 260 * K); boom.set(t);
    go.draw(z > -F1 * .5 && z < .42 ? [{p: [X(mix(-80, 270, smooth(seg(z, .06, .38)))), X(mix(60, 300, min(1, (max(0, z) + F1) / .04)))], op: .24 * blast(max(0, z) + F1, 50) * (1 - smooth(seg(z, .05, .28))), hot: 1.6 - 1.2 * smooth(seg(z, .05, .22)), a: 1 - smooth(seg(z, .2, .4)), x: 1}] : []);
    lit.set((.45 * p + .8 * b) * off); au.set((.6 * p + 1.1 * b) * off, 230, 258); A.flash = .25 * p + .9 * (z > 0 ? exp(-z * 9) : 0); A.px(z > 0 ? d[0] * 13 * exp(-z * 9) * min(1, z / .03) * K : 1.2 * p * sin(t * 150), 0);
  };
}

return { info, build };
};
