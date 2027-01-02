// 試す/enshutsu/utsusu.mjs が、VFX支部の「ハープトワーフ」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth} = yobu("舞台");
const 術 = yobu("部品_術");
const {lamps, slash} = yobu("部品_灯");
const {aura, gather} = yobu("部品_体");
const {impact, flight} = yobu("部品_当たり");
const {cord, strings} = yobu("部品_弦");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.7, HIT: .29, stops: [[.325, .09]], light: .9, bloom: .33};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.糸; A.cell(5.5, 8.5); C.cell(10.5, 8.5); B.cell(4.2, 6.0); D.cell(8.4, 11.2);
  const P = [...A.cellAt], Q = [...C.cellAt], K = C.k, c0 = [...C.at], l = hypot(c0[0] - A.at[0], c0[1] - A.at[1]) || 1, e = [(c0[0] - A.at[0]) / l, (c0[1] - A.at[1]) / l], n = [-e[1], e[0]], lq = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, fd = [(Q[0] - P[0]) / lq, (Q[1] - P[1]) / lq], GO = .20, HIT = .29, END = 1.7, h = [A.at[0] + e[0] * 30 * K, A.at[1] + e[1] * 30 * K];
  const bolt = flight(s, {pal, seed: 1, half: 110 * K}), th = cord(s, {pal, seed: 2, max: 200, N: 40}), vib = strings(s, {pal, seed: 6, W: 74 * K}), lit = 術.pool(s, {cell: Q, R: 2.3, pal, seed: 3, dark: .25}), hand = 術.pool(s, {cell: P, R: 1.3, pal, seed: 4, dark: .2}), au = aura(s, C, pal), cut = slash(s, {pal, seed: 5}), boom = impact(s, {pal, cell: Q, at: c0, dir: e, fd, T: HIT, pow: 1.1, n: 220, spread: .34, run: 2.0, seed: 20});
  gather(s, A, {pal, seed: 10, n: 120, T1: GO - .02, R: 1.3, h: 46});
  lamps(s, 3, 11, (r, i) => t => { const m = (t - .52 - .30 * i) / .24; if (m <= 0 || m >= 1) return null; const q = smooth(m); return {x: mix(C.at[0], h[0], q), y: mix(C.at[1], h[1], q), size: (150 - 16 * i) * K, stretch: 1, spin: 0, hot: 1.25, gain: 1.5 * sin(PI * m) ** .6}; }, {pal});
  return t => {
    const z = t - HIT, b = z > 0 ? exp(-z * 5) : 0, off = 1 - smooth(seg(t, END - .5, END - .05)), c = smooth(seg(t, 0, GO - .03)), rel = t > GO ? exp(-(t - GO) * 12) : 1;
    s.dim(.32 * smooth(seg(t, .02, .22)) * (1 - smooth(seg(t, .85, 1.45))), [(A.at[0] + c0[0]) / 2, (A.at[1] + c0[1]) / 2], l * .46 + 230 * K); boom.set(t); hand.set((.9 * c * rel + .25 * (z > 0 ? 1 : 0)) * off); A.px(-e[0] * 12 * c * rel * K + (t > GO ? e[0] * 8 * sin(PI * seg(t, GO, GO + .2)) * K : 0), 0); A.turn(1, -.10 * c * rel * (sign(e[0]) || 1)); A.flash = .45 * c * rel;
    bolt.draw(t, {a: h, b: c0, T0: GO, T1: HIT, op: .11, hot: 1.9, tail: .5, fade: .10});
    const hd = seg(t, GO, HIT), am = z > 0 ? (.72 * exp(-z * 3.4) + .10) * off : 0, E_ = [C.at[0] - e[0] * 18 * K, C.at[1] - e[1] * 18 * K]; th.draw(t > GO ? [{path: m => { return [mix(h[0], E_[0], m), mix(h[1], E_[1], m)]; }, from: 0, to: hd, w: (30 + 26 * b) * K, a: off, heat: .80 + 1.1 * b, x: 1}] : c > .2 ? [{path: m => [h[0] - e[0] * 12 * c * K + n[0] * (m - .5) * 70 * c * K, h[1] - e[1] * 12 * c * K + n[1] * (m - .5) * 70 * c * K], w: 24 * K, a: c, heat: 1.1, x: 2}] : []);
    vib.draw(z > 0 ? [{a: h, b: E_, amp: am, n: z < .30 ? 1 : 2, heat: .75 + .6 * b, op: off, x: 1}] : []);
    cut.draw(t, [{at: c0, a: atan2(e[1], e[0]) + .05, len: 330 * K, bow: .02, T: HIT, w: 84 * K, life: .30, heat: 2}]); lit.set(.95 * b * off); au.set((z > 0 ? .25 + .95 * b : 0) * off, 234, 262); C.flash = .9 * (z > 0 ? exp(-z * 9) : 0); C.px(e[0] * 12 * (z > 0 ? exp(-z * 8) * min(1, z / .03) : 0) * K, 0);
  };
}

return { info, build };
};
