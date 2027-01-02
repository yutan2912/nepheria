// 試す/enshutsu/utsusu.mjs が、VFX支部の「曳航の鉤縄」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, ground, stand, goal} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {aura, gather} = yobu("部品_体");
const {rift, swell} = yobu("部品_居合");
const {impact} = yobu("部品_当たり");
const {cord} = yobu("部品_弦");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.7, HIT: .28, HITS: [.28, .72], stops: [[.755, .09]], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.銀; A.cell(5.5, 8.5); C.cell(11.5, 8.5); B.cell(4.2, 5.8); D.cell(9.2, 11.4);
  const P = [...A.cellAt], Q = [...C.cellAt], off0 = [Q[0] - 11.5, Q[1] - 8.5], L = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, e = [(P[0] - Q[0]) / L, (P[1] - Q[1]) / L], far = max(0, min(3, L - 1)), G = goal('C') ?? [Q[0] + e[0] * far, Q[1] + e[1] * far], GO = .16, BITE = .28, YANK = .56, DU = .16, ARR = YANK + DU, END = 1.7, K = C.k, q0 = [...C.at], gs = stand(...G), d = (() => { const x = A.at[0] - q0[0], y = A.at[1] - q0[1], l = hypot(x, y) || 1; return [x / l, y / l]; })(), n = [-d[1], d[0]], hand = [A.at[0] - d[0] * 30 * K, A.at[1] - d[1] * 30 * K], e1 = (() => { const x = G[0] - Q[0], y = G[1] - Q[1], l = hypot(x, y) || 1; return [x / l, y / l]; })();
  const line = cord(s, {pal, seed: 1}), core = rift(s, {pal, seed: 2, half: 100 * K}), fl = swell(s, {pal, seed: 3, st: 1}), bite = impact(s, {pal, cell: Q, at: [q0[0] + d[0] * 14 * K, q0[1]], dir: d, fd: e, T: BITE, pow: .75, n: 130, spread: .5, run: 1.3, seed: 20}), stop = impact(s, {pal, cell: G, at: [gs.x, gs.y + 20 * K], dir: d, fd: e1, T: ARR, pow: 1.15, n: 260, spread: .42, run: 2.6, seed: 21}), dust = 流.fog(s, {cell: G, R: 3.2, pal: PAL.砂, light: pal.mid, dir: e1, wid: 1.1, seed: 4}), au = aura(s, C, pal), mine = 術.pool(s, {cell: P, R: 1.5, pal, seed: 5, dark: .25}), foot = 術.pool(s, {cell: Q, R: 1.9, pal, seed: 6, dark: .25});
  流.wake(s, {P: Q, G, T0: YANK, du: DU, pw: 1.3, wd: 1.15, k: 1.1, md: 0, pal, seed: 7}); gather(s, A, {pal, seed: 10, n: 110, T1: GO, R: 1.3, h: 46});
  火.motes(s, 240, 11, r => { const m = r(), o = (r() - .5) * 96, t0 = YANK + DU * m ** .8 + .01, l = .25 + .45 * r(), z = 2.6 + 5.4 * r() ** 2, v = 50 + 190 * r(); return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const x = mix(q0[0], gs.x, m), y = mix(q0[1], gs.y, m), k = v * blast(q, 6) * K; return {x: x + d[0] * k + n[0] * o * .5 * K, y: y + 30 * K + d[1] * k + n[1] * o * .6 * K + 16 * j * j, size: z, stretch: 2.6, hot: 1.05 - .55 * j, gain: 2.1 * (1 - j)}; }; }, {pal}); 火.motes(s, 110, 12, r => { const m = r(), t0 = ARR + .05 + .05 * r(), l = .35 + .4 * r(), z = 2.4 + 4 * r() ** 2, dr = (r() - .5) * 50, g = 50 * r(); return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; return {x: mix(hand[0], gs.x, m) + n[0] * dr * easeOut(j), y: mix(hand[1], gs.y, m) + n[1] * dr * easeOut(j) + g * j * j, size: z, stretch: 1.6, hot: 1 - .5 * j, gain: 1.9 * (1 - j)}; }; }, {pal});
  return t => {
    const b = t - BITE, y = t - YANK, z = t - ARR, ten = smooth(seg(t, BITE + .02, YANK)), k = y > 0 ? min(1, seg(t, YANK, ARR) ** 1.35) : 0, off = 1 - smooth(seg(t, END - .5, END - .05)), c = smooth(seg(t, 0, GO));
    s.dim(.34 * smooth(seg(t, .02, .40)) * (1 - smooth(seg(t, ARR + .2, ARR + .75))), [(A.at[0] + q0[0]) / 2, (A.at[1] + q0[1]) / 2], (L * 48 + 200) * K); bite.set(t); stop.set(t);
    C.cell(mix(Q[0], G[0], k) - off0[0], mix(Q[1], G[1], k) - off0[1]); C.px(b > 0 && y < 0 ? 2.8 * ten * sin(t * 170) : z > 0 ? d[0] * 9 * exp(-z * 10) * sin(min(1, z / .04) * PI / 2) * K : 0, 0); C.turn(1, (y > 0 ? .17 * exp(-max(0, z) * 6) * smooth(seg(y, 0, .05)) : .05 * ten) * -(sign(d[0]) || 1) * -1); C.flash = max(b > 0 ? .8 * exp(-b * 10) : 0, .25 * ten * (y < 0 ? 1 : 0), z > 0 ? .9 * exp(-z * 9) : 0);
    const end = [C.at[0] + d[0] * 20 * K, C.at[1] + d[1] * 20 * K], h = t < BITE ? seg(t, GO, BITE) : 1, am = b < 0 ? 0 : (15 * exp(-b * 9) + 3.2 * ten) * K, P_ = m => { const w = am * sin(PI * m) * sin(t * 150 + m * 5); return [mix(hand[0], end[0], m) + n[0] * w, mix(hand[1], end[1], m) + n[1] * w]; };
    line.draw(t > GO && z < .07 ? [{path: P_, from: 0, to: max(.03, h), w: (44 + 16 * ten) * K, a: 1 - smooth(seg(z, .01, .07)), heat: .85 + .55 * ten + .7 * exp(-max(0, b) * 9) * (b > 0 ? 1 : 0), head: b < 0 ? 1 : 0}] : []); core.draw(t > GO && z < .06 ? [{p: [b < 0 ? P_(max(0, h - .6)) : hand, b < 0 ? P_(h) : end], op: b < 0 ? .07 : .015 + .05 * (y > 0 ? 1 : 0), hot: b < 0 ? 1.4 : .35 + 1.15 * ten ** 2, a: (b < 0 ? 1 : .35 + .65 * ten) * (1 - smooth(seg(z, 0, .06))), x: 1}] : []);
    fl.draw(y > 0 && y < 1 ? [{p: [ground(Q[0] - e1[0] * .6, Q[1] - e1[1] * .6), ground(G[0] + e1[0] * 1.2, G[1] + e1[1] * 1.2)], w: 200 * K, a: smooth(seg(y, 0, .06)) * exp(-max(0, z) * 4), heat: .95}] : []);
    mine.set((.7 * c * exp(-max(0, t - BITE) * 3) + .5 * ten * (y < 0 ? 1 : exp(-y * 6))) * off); foot.set(b > 0 ? (.6 * exp(-b * 6) + .55 * ten) * (y < 0 ? 1 : exp(-y * 9)) : 0); au.set(((b > 0 ? .5 * ten + .6 * exp(-b * 8) : 0) * (y < 0 ? 1 : exp(-max(0, z) * 4)) + (z > 0 ? .7 * exp(-z * 5) : 0)) * off, 232, 262); A.flash = .35 * c * exp(-max(0, t - GO) * 6) + .2 * ten * (y < 0 ? 1 : exp(-y * 12)); A.px(y > 0 ? -d[0] * -10 * exp(-y * 8) * min(1, y / .04) * K : -d[0] * 3 * ten, 0);
    dust.set(z > 0 ? .8 * smooth(seg(z, 0, .05)) * (1 - smooth(seg(z, .25, .8))) : 0, {go: 2.9 * blast(max(0, z), 6), hole: .1 + 2.0 * smooth(seg(z, .08, .75)), flow: 1.3 * blast(max(0, z), 4), lit: 1.1 * exp(-max(0, z) * 5)});
  };
}

return { info, build };
};
