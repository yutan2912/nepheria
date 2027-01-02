// 試す/enshutsu/utsusu.mjs が、VFX支部の「スコルダトゥーラ」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {ghost} = yobu("部品_残像");
const {aura, gather} = yobu("部品_体");
const {rift} = yobu("部品_居合");
const {impact} = yobu("部品_当たり");
const {strings} = yobu("部品_弦");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.1, HIT: .56, HITS: [.32, .56], stops: [[.60, .10]], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(5.5, 8.5); C.cell(9.5, 8.5); B.cell(4.2, 6.1); D.cell(12.6, 11.0);
  const pal = PAL.弦, GO = .10, PL = .32, OFF = .56, END = 2.1, P = [...A.cellAt], Q = [...C.cellAt], K = C.k, c0 = [...C.at], l = hypot(c0[0] - A.at[0], c0[1] - A.at[1]) || 1, d = [(c0[0] - A.at[0]) / l, (c0[1] - A.at[1]) / l], n = [-d[1], d[0]], h = [A.at[0] + d[0] * 26 * K, A.at[1] + d[1] * 26 * K], f = [c0[0] + d[0] * 230 * K, c0[1] + d[1] * 230 * K];
  const str = strings(s, {pal, seed: 1, W: 84 * K}), seam = rift(s, {pal, seed: 2, half: 70 * K}), dbl = ghost(s, {who: C, pal, edge: pal.core, rim: 1, seed: 3, nb: 1}), g1 = 術.warpGrid(s, {cell: Q, R: 3.1, pal, edge: pal.core, seed: 4}), g2 = 術.warpGrid(s, {cell: Q, R: 3.1, pal, edge: pal.core, seed: 5}), lit = 術.pool(s, {cell: Q, R: 2.5, pal, seed: 6, dark: .25}), au = aura(s, C, pal), mine = 術.pool(s, {cell: P, R: 1.3, pal, seed: 7, dark: .2}), boom = impact(s, {pal, cell: Q, at: c0, dir: d, T: OFF, pow: .95, n: 0, run: 0, R: 3.1, seed: 20});
  gather(s, A, {pal, seed: 10, n: 110, T1: GO, R: 1.3, h: 46});
  const ST = [{o: -34, to: -58, r: -.05, w: 1.00, p: 0}, {o: 0, to: 12, r: .035, w: 1.43, p: 1.6}, {o: 34, to: 46, r: .085, w: .77, p: 3.9}];
  火.motes(s, 300, 11, r => { const i = (r() * 3) | 0, m = .30 + .66 * r(), sd = r() < .5 ? -1 : 1, v = 30 + 200 * r() ** 1.7, t0 = OFF + .10 * r() ** 2, q0 = .2 + .45 * r(), z = 2.4 + 4.8 * r() ** 2, e = (r() - .5) * 60; return t => { const j = (t - t0) / q0; if (j <= 0 || j >= 1) return null; const k = v * blast(t - t0, 6) * K; return {x: mix(h[0], f[0], m) + n[0] * (ST[i].o * K + sd * k) + d[0] * e * j, y: mix(h[1], f[1], m) + n[1] * (ST[i].o * K + sd * k) + d[1] * e * j, size: z, stretch: 2.0, hot: 1.05 - .6 * j, gain: 2.0 * (1 - j)}; }; }, {pal});
  return t => {
    const a = t - PL, q = t - OFF, Q0 = max(0, q), off = 1 - smooth(seg(t, END - .6, END - .05)), c = smooth(seg(t, 0, GO)), pb = a > 0 ? exp(-a * 7) * (q < 0 ? 1 : 0) : 0, b = q > 0 ? exp(-q * 4.5) : 0, bad = q > 0 ? .30 + .70 * exp(-q * 2.2) : 0, sl = blast(Q0, 24);
    s.dim(.34 * smooth(seg(t, .02, .28)) * (1 - smooth(seg(t, 1.05, 1.75))), [(A.at[0] + 2 * c0[0]) / 3, (A.at[1] + 2 * c0[1]) / 3], l * .42 + 230 * K); boom.set(t); mine.set(.9 * c * exp(-max(0, t - GO) * 5)); A.flash = .5 * c * exp(-max(0, t - GO) * 8);
    str.draw(t > GO ? ST.map((S_, i) => { const go = smooth(seg(t, GO + .02 * i, GO + .13 + .02 * i)), end = smooth(seg(t, END - .65, END - .1)), o = mix(S_.o, S_.to, sl) * K, tl = S_.r * 1.3 * sl * l, am = q < 0 ? .30 * pb : ([.50, .40, .58][i] * (.42 + .58 * exp(-q * 2.4)) * (.82 + .18 * sin(t * [37, 29, 43][i])) * off), p0 = [h[0] + n[0] * (o - tl * .6), h[1] + n[1] * (o - tl * .6)], p1 = [f[0] + n[0] * (o + tl), f[1] + n[1] * (o + tl)], x0 = .45 * end, x1 = max(.02, go) * (1 - .30 * end); return {a: [mix(p0[0], p1[0], x0), mix(p0[1], p1[1], x0)], b: [mix(p0[0], p1[0], x1), mix(p0[1], p1[1], x1)], amp: am, n: q < 0 ? 1 : [3, 5, 2][i], heat: q < 0 ? .80 + .75 * pb + (go < 1 ? .5 : 0) : .72 + .35 * bad + .9 * b, op: off, x: i}; }) : []);
    const SM = [[-20, -30, -.50, 46], [14, -2, -.36, 54], [-8, 26, -.58, 44]]; seam.draw(q > 0 ? SM.map(([x, y, r_, L], i) => { const u = [cos(r_), sin(r_)], k = blast(max(0, q - .03 * i), 26), cx = C.at[0] + x * K, cy = C.at[1] + y * K; return {p: [[cx - u[0] * L * k * K, cy - u[1] * L * k * K], [cx + u[0] * L * k * K, cy + u[1] * L * k * K]], op: .05 + .10 * b + .02 * sin(t * 60 + i * 2), hot: .8 + 1.1 * b + .2 * sin(t * 48 + i), a: k * off, x: 5 + i}; }) : []);
    dbl.set(C.at, K, {k: q > 0 ? (.9 * b + .30 * bad) * off : 0, op: 1, sl: q > 0 ? .20 * (.35 + .65 * b) * sin(t * 47) : 0}); g1.set({k: a > 0 ? 1.1 * exp(-a * 3.5) : 0, amt: a > 0 ? .08 * exp(-a * 5) : 0, tw: 0, sz: .7, in_: 0, rg: a > 0 ? .3 + 2.6 * blast(a, 4) : -1, rk: a > 0 ? 1.3 * exp(-a * 3.5) : 0}); g2.set({k: q > 0 ? 1.3 * exp(-q * 2.6) : 0, amt: q > 0 ? .20 * exp(-q * 3) * (.7 + .3 * sin(t * 50)) : 0, tw: q > 0 ? .10 * exp(-q * 3) * sin(t * 38) : 0, sz: .9, in_: .1, rg: q > 0 ? .3 + 2.7 * blast(q, 3.4) : -1, rk: q > 0 ? 1.5 * exp(-q * 3) : 0});
    lit.set((.45 * pb + (q > 0 ? .3 * bad + .8 * b : 0)) * off); au.set((.4 * pb + (q > 0 ? .3 * bad + 1.0 * b : 0)) * off, 236, 264); C.flash = .45 * pb + .8 * (q > 0 ? exp(-q * 8) : 0); C.px(q > 0 ? 5 * bad * off * sin(t * 47) * K : 0, 0); C.turn(1, q > 0 ? .07 * bad * off * sin(t * 23) : 0);
  };
}

return { info, build };
};
