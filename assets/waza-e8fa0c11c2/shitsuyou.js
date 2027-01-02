// 試す/enshutsu/utsusu.mjs が、VFX支部の「執拗な刃」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, easeOut, blast, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {lamps} = yobu("部品_灯");
const {aura} = yobu("部品_体");
const {groove} = yobu("部品_溝");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.4, HIT: .84, HITS: [.24, .54, .84], stops: [[.855, .13]], light: .95, bloom: .34};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.執; A.cell(8.5, 8.5); 術.crowd(s, {C: [13.0, 6.6], D: [13.2, 10.8]}); B.cell(5.2, 5.8);
  const P = [...A.cellAt], K = A.k, END = 2.4, ST = [.14, .44, .74], DU = .10, SP = 1.22, RAD = 1.62, gr = groove(s, {cell: P, R: 2.9, rad: RAD, phi: 0, sp: SP, du: DU, sg: 1, pal, seed: 2}), lit = 術.pool(s, {cell: [P[0] + 1.0, P[1]], R: 2.5, pal, seed: 4, dark: .25}), au = aura(s, A, pal), G = (x, r) => ground(...gr.at(x, r));
  lamps(s, 3, 5, (r, i) => t => { const x = (t - ST[i]) / DU; if (x < 0 || x > 1.25) return null; const [px, py] = G(min(1, x)); return {x: px, y: py - 4 * K, size: [150, 180, 260][i] * K, stretch: 1, spin: 0, hot: 1.25, gain: [1.1, 1.3, 1.7][i] * (1 - seg(x, 1, 1.25))}; }, {pal});
  ST.forEach((T, i) => 火.motes(s, [90, 130, 300][i], 10 + i, r => { const x = .06 + .92 * r(), t0 = T + DU * x, [u, v] = gr.at(x), e = gr.tan(x), o = gr.out(x), w = .55 + .9 * r(), sp_ = (1.2 + 4.2 * r() ** 1.6) * [.7, .85, 1.1][i], l = .16 + .34 * r(), z = 2.4 + 5 * r() ** 2, h = (12 + 70 * r() ** 2) * [.6, .8, 1][i]; return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const k = sp_ * blast(q, 7) / 7 * 2.4, [x_, y_] = ground(u + (e[0] * 1.0 + o[0] * w) * k, v + (e[1] * 1.0 + o[1] * w) * k); return {x: x_, y: y_ - 4 * h * j * (1 - j) * K, size: z, stretch: 2.6, hot: 1.15 - .7 * j, gain: 2.1 * (1 - j)}; }; }, {pal}));
  火.motes(s, 300, 20, r => { const x = .04 + .92 * r(), t0 = ST[2] + DU * x + .04 + .95 * r() ** 1.5, l = .35 + .55 * r(), z = 2.4 + 5.2 * r() ** 2, v = 34 + 120 * r(), dr = (r() - .5) * 44, f = r() * TAU, [bx, by] = G(x, RAD + (r() - .5) * .12); return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; return {x: bx + (dr * easeOut(j) + 6 * sin(j * 5 + f)) * K, y: by - v * easeOut(j) * K, size: z * (1 - .4 * j), stretch: 1.5, hot: 1.05 - .75 * j, gain: 2.0 * min(1, j * 8) * (1 - j)}; }; }, {pal});
  return t => {
    const n = ST.filter(T => t > T).length, last = n ? t - ST[n - 1] : 9, pk = n ? exp(-max(0, last - DU) * [9, 8, 4.5][n - 1]) * [.5, .7, 1][n - 1] * seg(last, 0, DU * .6) : 0, off = 1 - smooth(seg(t, END - .7, END - .04)), c = smooth(seg(t, 0, .14));
    s.dim(.34 * smooth(seg(t, .01, .16)) * (1 - smooth(seg(t, 1.35, 2.1))) - (n === 3 ? .10 * pk : 0), [A.at[0] + 60 * K, A.at[1]], 330 * K); gr.set(off, ST.map(T => t - T));
    lit.set((.18 * (n ? 1 : 0) + .85 * pk) * off); au.set((.45 * c * (n ? .4 : 1) + .55 * pk) * off, 226, 252); A.flash = min(.9, .25 * c * (n ? 0 : 1) + .55 * pk);
    const k = n ? seg(last, 0, DU) : 0, e = n && last < .5 ? gr.tan(min(1, k)) : [0, 0], w = n ? sin(PI * min(1, last / .30)) * (last < .30 ? 1 : 0) : 0; A.px((e[0] * 6 + 5 * w) * w * [.8, .9, 1.4][max(0, n - 1)] * K, e[1] * 7 * w * K); A.turn(1, .07 * w * (n === 3 ? 1.5 : 1));
  };
}

return { info, build };
};
