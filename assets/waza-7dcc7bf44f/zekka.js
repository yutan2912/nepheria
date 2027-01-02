// 試す/enshutsu/utsusu.mjs が、VFX支部の「舌禍」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, goal} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.55, HIT: .335, light: .8, bloom: .26};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(6.5, 8.5); C.cell(9.5, 8.5); B.cell(4.2, 6.1); D.cell(12.6, 6.2);
  const P = [...A.cellAt], Q = [...C.cellAt], gap = [Q[0] - 9.5, Q[1] - 8.5], L = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, e = [(Q[0] - P[0]) / L, (Q[1] - P[1]) / L], far0 = max(min(1, L), L - 2), G = goal('C') ?? [P[0] + e[0] * far0, P[1] + e[1] * far0], GO = .26, HIT = .335, WRAP = .48, YANK = .70, STOP = .80, FREE = .87, END = 1.55, pal = PAL.筋, far = hypot(G[0] - Q[0], G[1] - Q[1]), back = [-e[0], -e[1]];
  const tone = {pal, er: 0, core: .28, full: 1.0, dark: .62, wpx: 62}, lash = 流.band(s, {...tone, seed: 3, taper: [.10, .30], thin: [.55, .12]}), coilF = 流.band(s, {...tone, seed: 4, taper: [.10, .22], thin: [.5, .15]}), coilB = 流.band(s, {...tone, seed: 5, layer: 'floor', taper: [.10, .22], thin: [.5, .15]}), slap = 流.rays(s, {cell: Q, R: 3.2, pal, dir: e, wid: 1.0, seed: 6, fall: 1.1, bend: .2, hot: 1.1}), hot = 術.pool(s, {cell: () => C.cellAt, R: 2.2, pal, seed: 7, dark: .2}), mine = 術.pool(s, {cell: P, R: 1.1, pal, seed: 8, dark: .2}), dust = 流.fog(s, {cell: G, R: 2.0, pal: PAL.砂, light: PAL.筋.mid, dir: back, wid: 1.0, seed: 9});
  if (far > .3) 流.wake(s, {P: Q, G, T0: YANK, du: STOP - YANK, pw: .6, pal, seed: 10, k: .55, wd: .7});
  火.motes(s, 210, 11, r => { const a = (r() - .5) * 1.7, v = 60 + 250 * r(), l = .2 + .36 * r(), z = 2.8 + 5.5 * r() ** 2, y0 = (r() - .5) * 46; return t => { const q = t - HIT, j = q / l; if (j <= 0 || j >= 1) return null; const b = st.b, k = v * blast(q, 7), c = cos(a), n = sin(a); return {x: b[0] + (st.d[0] * c - st.d[1] * n) * k, y: b[1] + y0 + (st.d[1] * c + st.d[0] * n) * k * .8, size: z, stretch: 2.3, hot: 1.05 - .55 * j, gain: 2 * (1 - j)}; }; }, {pal});
  const a0 = A.at, b0 = C.at, l0 = hypot(b0[0] - a0[0], b0[1] - a0[1]) || 1, st = {b: [...b0], d: [(b0[0] - a0[0]) / l0, (b0[1] - a0[1]) / l0]}, K = C.k, sd = sign(st.d[0]) || 1;
  return t => {
    const z = t - HIT, pl = seg(t, YANK, STOP) ** 2.2, off = 1 - smooth(seg(t, END - .45, END - .04)), held = smooth(seg(t, HIT, HIT + .06)) * (1 - smooth(seg(t, STOP, FREE + .05))), c = [mix(Q[0], G[0], pl), mix(Q[1], G[1], pl)]; C.cell(c[0] - gap[0], c[1] - gap[1]);
    const a = [A.at[0], A.at[1] - 4], b = C.at, l = hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1], d[0]], str = smooth(seg(t, WRAP, YANK)) * (1 - smooth(seg(t, STOP, FREE)));
    C.px(z > 0 ? d[0] * (9 * exp(-z * 13) - 6 * str) + (str > .1 && t < YANK ? 1.3 * sin(t * 160) : 0) : 0, z > 0 ? d[1] * (9 * exp(-z * 13) - 6 * str) : 0); C.turn(1, z > 0 ? sd * (.07 * exp(-z * 9) - .06 * str) : 0);
    const w = smooth(seg(t, .02, .20)), u = seg(t, GO, HIT) ** 1.5, r = seg(t, FREE, FREE + .14) ** 1.6, tip0 = [a[0] + (-d[0] * 148 - n[0] * sd * 62) * K * w, a[1] + (-d[1] * 148 - n[1] * sd * 62) * K * w], hit = [b[0] - d[0] * 30 * K, b[1] - d[1] * 30 * K], tip = t < GO ? tip0 : r > 0 ? [mix(hit[0], a[0], r), mix(hit[1], a[1], r)] : [mix(tip0[0], hit[0], u), mix(tip0[1], hit[1], u)];
    const belly = t < GO ? 34 * w : z < 0 ? mix(34, -128, smooth(seg(u, 0, .45))) : r > 0 ? 54 * sin(r * PI) : -128 * exp(-z * 15) * cos(z * 24) + (str > .1 && t < YANK ? 2 * sin(t * 180) : 0), cm = t < GO ? .5 : mix(.5, .62, u), ct = [mix(a[0], tip[0], cm) + n[0] * sd * belly * K, mix(a[1], tip[1], cm) + n[1] * sd * belly * K], on = (t > .02 && t < FREE + .14) ? smooth(seg(t, .02, .10)) * (1 - seg(r, .8, 1)) : 0, N = 30;
    lash.draw(on > .01 ? [{p: Array.from({length: N + 1}, (_, i) => { const m = i / N; return [(1 - m) ** 2 * a[0] + 2 * m * (1 - m) * ct[0] + m * m * tip[0], (1 - m) ** 2 * a[1] + 2 * m * (1 - m) * ct[1] + m * m * tip[1]]; }), w: mix(84, 60, max(u, str)) * K, age: 0, a: on, heat: .80 + .35 * str + .5 * (z > 0 ? exp(-z * 10) : u * .4)}] : []);
    const wr = smooth(seg(t, HIT - .005, WRAP)) * (1 - smooth(seg(t, STOP + .01, FREE + .02))), M = 44, T0 = d[0] > 0 ? PI : 0, tight = mix(1.12, .94, smooth(seg(t, HIT, WRAP + .08))), pts = Array.from({length: M + 1}, (_, i) => { const q = i / M * wr, th = T0 - sd * q * 3.3 * PI; return {f: sin(th) > -.02, p: [b[0] + cos(th) * 50 * K * tight, b[1] + (sin(th) * 15 * tight - 24 + 52 * q) * K]}; }), F = [], Bk = []; if (wr > .03) { let run = [pts[0]]; const put = () => { if (run.length > 1) (run[1].f ? F : Bk).push({p: run.map(x => x.p), w: 42 * K, age: 0, a: 1, heat: 1.0 + .4 * str + .6 * (z > 0 ? exp(-z * 9) : 0), x: F.length * 3 + Bk.length * 5}); }; for (let i = 1; i <= M; i++) { if (run.length > 1 && pts[i].f !== run.at(-1).f) { put(); run = [run.at(-1)]; } run.push(pts[i]); } put(); } coilF.draw(F); coilB.draw(Bk);
    slap.set(z > 0 ? 1.6 * exp(-z * 5.5) : 0, {go: 3.1 * blast(max(0, z), 11), hole: -.4 + 1.6 * smooth(seg(z, .03, .45)), flow: -1.7 * blast(max(0, z), 6), core: .8 * exp(-max(0, z) * 15)}); hot.set(z > 0 ? (.8 * exp(-z * 5) + .35 * held) * off : 0); mine.set((.55 * w * (1 - smooth(seg(t, FREE, FREE + .2))) + .5 * (t > FREE + .12 ? exp(-(t - FREE - .12) * 6) : 0)) * off);
    const y = t - STOP; dust.set(far > .3 && y > 0 ? .7 * smooth(seg(y, 0, .05)) * (1 - smooth(seg(y, .18, .6))) : 0, {go: 1.8 * blast(max(0, y), 7), hole: -.4 + 1.2 * smooth(seg(y, .08, .55)), flow: .9 * blast(max(0, y), 4), lit: .7 * exp(-max(0, y) * 6)}); C.flash = z > 0 ? .8 * exp(-z * 10) : 0; A.flash = .2 * w * (1 - smooth(seg(t, FREE, FREE + .2)));
  };
}

return { info, build };
};
