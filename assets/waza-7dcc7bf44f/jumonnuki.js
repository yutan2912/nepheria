// 試す/enshutsu/utsusu.mjs が、VFX支部の「呪文貫き」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, rng} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {lattice} = yobu("部品_術式");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.75, HIT: .52, light: .8, bloom: .26};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(5.5, 8.5); C.cell(10.5, 8.5); B.cell(4.2, 6.1); D.cell(13.4, 10.2);
  const pal = PAL.干渉, own = {core: [1, 1, 1], mid: [.80, .76, .96], deep: [.11, .09, .18]}, P = [...A.cellAt], G = [...C.cellAt], a = [A.at[0], A.at[1] - 4], b0 = C.at, l0 = hypot(b0[0] - a[0], b0[1] - a[1]) || 1, d = [(b0[0] - a[0]) / l0, (b0[1] - a[1]) / l0], K = C.k, b = [b0[0] - d[0] * 66 * K, b0[1] - 10 * K - d[1] * 66 * K], L = hypot(G[0] - P[0], G[1] - P[1]) || 1, e = [(G[0] - P[0]) / L, (G[1] - P[1]) / L], GO = .44, HIT = GO + .02 + .011 * L, END = 1.75, hp = [.10 * (sign(d[0]) || 1), -.06], h = [b[0] + hp[0] * 118 * K, b[1] - hp[1] * 118 * K];
  const frame = lattice(s, {pal, own, seed: 3}), base = 術.pool(s, {cell: G, R: 1.5, pal: own, seed: 4, dark: .3}), focus = 術.pool(s, {cell: P, R: 1.1, pal, seed: 5, dark: .2}), pin = 流.band(s, {pal, seed: 6, er: 2.0, core: 1.3, full: .7, wpx: 30, taper: [.75, .10], thin: [.03, .04]}), air = 流.band(s, {pal, seed: 7, er: 0, core: .1, full: .7, wpx: 34, taper: [.5, .3], thin: [.05, .2]}), push = 流.rays(s, {cell: G, R: 1.8, pal, dir: e, wid: .8, seed: 8, fall: 1.0, bend: .15, hot: 1.0});
  火.motes(s, 100, 9, r => { const q = r() * TAU, dd = 46 + 90 * r(), t1 = .10 + .32 * r(), l = .10 + .08 * r(), z = 2.4 + 4.5 * r() ** 2; return t => { const j = (t - t1 + l) / l; if (j <= 0 || j >= 1 || t > GO) return null; const k = 1 - j ** 1.8; return {x: a[0] + d[0] * 34 * K + cos(q) * dd * k * K, y: a[1] + d[1] * 34 * K + sin(q) * dd * .8 * k * K, size: z, stretch: 2.0, hot: .55 + .5 * j, gain: 2 * min(1, j * 4)}; }; }, {pal});
  火.motes(s, 170, 10, r => { const q = r() * TAU, rr = 108 * sqrt(r()), x0 = cos(q) * rr, y0 = sin(q) * rr, t0 = HIT + .25 + .32 * (hypot(x0 - hp[0] * 118, y0 + hp[1] * 118) / 200) + .08 * r(), l = .3 + .45 * r(), z = 2.6 + 6 * r() ** 2, v = 30 + 130 * r(); return t => { const p = t - t0, j = p / l; if (j <= 0 || j >= 1) return null; const k = v * blast(p, 4) * K; return {x: b[0] + x0 * K + d[0] * k + x0 * .22 * j * K, y: b[1] + y0 * K + d[1] * k + (y0 * .16 + 16) * j * K, size: z, stretch: 1.7, hot: .95 - .5 * j, gain: 1.8 * (1 - j)}; }; }, {pal});
  const R = rng(11), gs = Array.from({length: 6}, (_, i) => ({y: (i % 2 ? 1 : -1) * (6 + 7 * i), w: 12 + 14 * R(), t0: GO + .012 * i, len: .16 + .12 * R(), a: .4 + .4 * R()}));
  return t => {
    const z = t - HIT, bd = smooth(seg(t, .0, .42)), br = seg(z, .24, .86), fade = 1 - smooth(seg(z, .66, 1.05)), still = z > 0 && z < .05;
    frame.set([b[0], b[1]], 236 * K, {k: (z < 0 ? .95 : 1) * fade * smooth(seg(t, 0, .08)), bd: z < 0 ? bd : 1, cr: z > .045 ? 1.9 * smooth(seg(z, .045, .26)) : z > 0 ? .12 : -1, br, push: .42 * smooth(seg(z, .22, 1.0)), mv: [d[0] * .34 * smooth(seg(z, .22, 1.0)), -d[1] * .34 * smooth(seg(z, .22, 1.0))], hp});
    base.set(z < 0 ? .6 * bd : .7 * (1 - smooth(seg(z, .15, .5)))); focus.set(.7 * smooth(seg(t, .05, .35)) * exp(-max(0, t - GO) * 9)); A.flash = .35 * smooth(seg(t, .05, GO)) * exp(-max(0, t - GO) * 9);
    const pre = smooth(seg(t, .26, GO)), o = [a[0] + d[0] * 34 * K, a[1] + d[1] * 34 * K], n = 20, seg2 = (x0, x1, o2) => ({p: Array.from({length: n + 1}, (_, i) => { const m = mix(x0, x1, i / n); return [mix(o[0], h[0], m), mix(o[1], h[1], m)]; }), ...o2}); const out = [];
    if (t < GO && pre > .02) out.push(seg2(-.10 * pre - .05 * pre ** 3, .04 * pre + .004 * sin(t * 210), {w: mix(30, 15, pre) * K, age: 0, a: pre, heat: 1.0 + .5 * pre})); if (t >= GO && z < .34) { const hd = z < 0 ? max(.05, seg(t, GO, HIT)) : 1 + .30 * smooth(seg(z, .045, .12)), tl = z < 0 ? max(-.1, hd - .6) : mix(.35, 1.28, smooth(seg(z, .03, .30))); if (hd - tl > .02) out.push(seg2(tl, hd, {w: 30 * K, age: m => z > .05 ? (z - .05) * .5 * (1 - m) : 0, a: 1 - smooth(seg(z, .12, .32)), heat: still ? 1.7 : 1.35})); } pin.draw(out);
    air.draw(gs.flatMap(g => { const q = t - g.t0; if (q <= 0 || q > .26) return []; const hx = min(.96, 1.25 * blast(q, 9)), al = g.a * smooth(seg(q, 0, .02)) * (1 - smooth(seg(q, .06, .26))); return [{p: Array.from({length: 11}, (_, i) => { const m = max(0, hx - g.len * (1 - i / 10)); return [mix(o[0], h[0], m) - d[1] * g.y * K, mix(o[1], h[1], m) + d[0] * g.y * K]; }), w: g.w * K, age: 0, a: m => al * min(1, m * 2.5), heat: .85, x: g.y}]; }));
    push.set(z > .16 ? 1.0 * exp(-(z - .16) * 5) : 0, {go: 1.7 * blast(max(0, z - .16), 8), hole: -.3 + 1.3 * smooth(seg(z, .2, .7)), flow: -1.3 * blast(max(0, z - .16), 5), core: 0}); const y = z - .24; C.flash = y > 0 ? .6 * exp(-y * 8) : z > 0 ? .25 : .18 * bd; C.px(y > 0 ? d[0] * 6 * exp(-y * 8) : 0, 0);
  };
}

return { info, build };
};
