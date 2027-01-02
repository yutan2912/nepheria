// 試す/enshutsu/utsusu.mjs が、VFX支部の「消光」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {AURA} = yobu("部品_脈");
const {sheen} = yobu("部品_幕");
const {lamps, umbra} = yobu("部品_灯");
const {impact, flight} = yobu("部品_当たり");
const {column} = yobu("部品_水光");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.2, HIT: .90, HITS: [.57, .90], stops: [[.60, .11]], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(5.5, 8.5); C.cell(10.5, 8.5); B.cell(4.2, 6.1); D.cell(13.4, 10.6);
  const P = [...A.cellAt], Q = [...C.cellAt], lit = PAL.灯, pal = PAL.付与, K = C.k, CUT = [.40, .48, .57], IN = .70, HIT = .90, END = 2.2, heart = () => [C.at[0], C.at[1] - 6 * K];
  const aura = s.quad({size: 10, layer: 'floor', frag: AURA, u: {k: 0, ...流.palU(lit)}}), auraF = s.quad({size: 10, layer: 'front', frag: AURA, u: {k: 0, ...流.palU(lit)}}), glow = sheen(s, {cell: Q, R: 2.8, pal: lit, seed: 3, lim: 2.3, even: .8}), dark = umbra(s, {cell: Q, R: 3.0, seed: 4}), suck = 流.rays(s, {cell: Q, R: 2.8, pal: lit, seed: 5, fall: 1.2, bend: .06, hot: .95, kf: 1.5}), mine = 術.pool(s, {cell: P, R: 1.1, pal, seed: 6, dark: .2}), cuts = 流.band(s, {pal, seed: 7, er: 0, core: 1.7, full: .8, wpx: 36, taper: [.4, .4], thin: [.02, .02]}), fly = CUT.map((T, i) => flight(s, {pal, seed: 20 + i, half: 80 * K})), col = column(s, {cell: Q, pal: lit, seed: 24, hw: 80, h: 390}), boom = impact(s, {pal, cell: Q, at: [C.at[0], C.at[1] - 6 * K], dir: [cos(-.91), sin(-.91)], fd: [(Q[0] - P[0]) / (hypot(Q[0] - P[0], Q[1] - P[1]) || 1), (Q[1] - P[1]) / (hypot(Q[0] - P[0], Q[1] - P[1]) || 1)], T: CUT[2], pow: .95, n: 240, spread: .30, run: 1.7, seed: 25}), dot = lamps(s, 1, 9, () => t => { const k = smooth(seg(t, IN + .04, HIT - .02)) * (t < HIT ? 1 : 1 - seg(t, HIT, HIT + 2.5 * F1)); return k > .01 ? {x: heart()[0], y: heart()[1], size: mix(40, 78, k) * K, hot: 1 + .5 * k, gain: 2.2 * k} : null; }, {pal: lit});
  火.motes(s, 170, 10, r => { const a = r() * TAU, d = 44 + 84 * sqrt(r()), t0 = .04 + .34 * r(), z = 3 + 6 * r() ** 2, f = r() * TAU, w = 3 + 5 * r(), t1 = IN + .12 * r() * (d / 128), l = HIT - t1 - .01 * r(); return t => { if (t < t0 || t >= t1 + l) return null; const [x, y] = heart(), j = max(0, (t - t1) / l), k = 1 - j ** 2.1; return {x: x + cos(a) * d * .86 * k * K, y: y + (sin(a) * d - 8 * (t - t0)) * k * K, size: z, stretch: 1, hot: .75 + .35 * j, gain: (1.2 + .7 * sin(t * w + f)) * smooth(seg(t, t0, t0 + .12)) * (1 - .75 * seg(j, .3, .95))}; }; }, {pal: lit});
  火.motes(s, 60, 11, r => { const a = r() * TAU, d = .4 + .8 * r(), t1 = .05 + .24 * r(), l = .10 + .05 * r(), z = 2.6 + 4.5 * r() ** 2, h = 60 * r(); return t => { const j = (t - t1 + l) / l; if (j <= 0 || j >= 1) return null; const k = 1 - j * j, [x, y] = ground(P[0] + cos(a) * d * k, P[1] + sin(a) * d * k); return {x, y: y - h * k - 50 * (1 - k), size: z, stretch: 1.8, hot: .6 + .4 * j, gain: 1.9 * min(1, j * 4)}; }; }, {pal});
  火.motes(s, 46, 12, r => { const x0 = (r() - .5) * 96, y0 = (r() - .5) * 100, t0 = HIT + .03 + .35 * r(), l = .5 + .5 * r(), z = 2.4 + 3.4 * r(), v = 24 + 46 * r(); return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const [x, y] = heart(); return {x: x + x0 * K, y: y + (y0 + v * j) * K, size: z, stretch: 1.2, hot: .46 - .25 * j, gain: 1.5 * sin(j * PI)}; }; }, {pal: PAL.雷橙});
  const a0_ = [...A.at], ANG = [-.86, -.98, -.90], LEN = [300, 356, 286], OFF = [-34, 2, 36];
  return t => {
    boom.set(t); const z = t - HIT, on = smooth(seg(t, .04, .36)), sk = seg(t, IN, HIT), gone = z > 0, hold = gone ? smooth(seg(z, 0, .03)) * (1 - smooth(seg(z, .42, 1.12))) : 0, hit3 = CUT.reduce((m, T) => m + (t > T ? exp(-(t - T) * 16) : 0), 0), [x, y] = heart();
    const au = gone ? 0 : on * (1 - .55 * sk ** 2) * (1.25 + .5 * hit3 + .8 * sk ** 2), sz = 1 - .86 * smooth(sk); aura.on = auraF.on = au > .003; aura.set(x, y, 268 * K * sz, 300 * K * sz); aura.u.k = au; auraF.set(x, y, 190 * K * sz, 220 * K * sz); auraF.u.k = au * .34; glow.set(gone ? 0 : on * (.85 + .5 * hit3) * (1 - sk ** 2), {r: .34, wi: .5, wo: .95 * (1 - .6 * sk), hot: .85});
    s.dim(gone ? .54 * hold : .38 * on * (1 - .25 * sk), [(a0_[0] + 2 * x) / 3, y], 300 * K); col.set(gone ? 0 : on * (1 - smooth(seg(sk, .75, 1))), {go: (.42 + .30 * on + .25 * hit3) * (1 - .88 * sk ** 1.6), heat: .55 + .9 * hit3 + .9 * sk, w: 1 - .6 * sk ** 1.5}); mine.set(.65 * smooth(seg(t, 0, .2)) * (1 - smooth(seg(t, .55, .8)))); A.flash = .3 * smooth(seg(t, 0, .2)) * (1 - smooth(seg(t, .5, .7)));
    const a0 = [A.at[0], A.at[1] - 8], out = [], run = []; CUT.forEach((T, i) => { const q = t - T, c = cos(ANG[i]), n = sin(ANG[i]), le = LEN[i] * K * (1 - .96 * sk ** 1.4), ox = OFF[i] * K * (1 - sk ** 1.4), S0 = [x + ox - c * LEN[i] * K / 2, y - n * LEN[i] * K / 2]; if (!i) fly[i].draw(t, {a: a0, b: [x, y], T0: T - .05, T1: T, op: .05, hot: 1.3, fade: .11}); if (q > 0 && !gone) { const h = min(1, .2 + q / .045); out.push({p: Array.from({length: 13}, (_, k) => { const m = (k / 12 * h - .5) * le; return [x + ox + c * m, y + n * m]; }), w: (58 + 44 * exp(-q * 14)) * K, age: 0, a: 1, heat: 1.05 + .9 * exp(-q * 14) + .5 * sk, x: i * 7}); } }); cuts.draw(out);
    suck.set(0, {go: mix(2.7, .9, sk ** 1.5), flow: 10 * sk ** 2.2, hole: -1, core: .5 * sk ** 3}); dark.set(max(hold * .95, gone ? 0 : .7 * smooth(seg(sk, .15, .9))));
    C.tint = [1 - .64 * hold, 1 - .66 * hold, 1 - .56 * hold]; C.flash = gone ? 0 : min(.7, .18 * on + .5 * hit3 + .35 * sk ** 3); C.px(hit3 * 4 * sin(t * 170), 0);
  };
}

return { info, build };
};
