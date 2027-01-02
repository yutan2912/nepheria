// 試す/enshutsu/utsusu.mjs が、VFX支部の「手繰り寄せ」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, ground, goal} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {tile} = yobu("部品_残像");
const {threads} = yobu("部品_糸");
const {tempo} = yobu("部品_間");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.9, HIT: .77, light: .8, bloom: .26};
function act(s) {
  const {A, B, C, D} = s.actor; A.cell(6.5, 8.5); C.cell(9.5, 8.5); B.cell(4.2, 6.1); D.cell(12.6, 6.2);
  const P = [...A.cellAt], Q = [...C.cellAt], gap = [Q[0] - 9.5, Q[1] - 8.5], L = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, e = [(Q[0] - P[0]) / L, (Q[1] - P[1]) / L], rest = max(min(1, L), L - 3), G = goal('C') ?? [P[0] + e[0] * rest, P[1] + e[1] * rest], GO = .09, ARR = GO + .03 + .013 * L, YANK = .30, HIT = .40, END = 1.3, pal = PAL.銀, back = [-e[0], -e[1]], far = hypot(G[0] - Q[0], G[1] - Q[1]);
  const hand = 術.pool(s, {cell: P, R: 1.1, pal, seed: 2, dark: .2}), str = threads(s, {pal, seed: 3}), low = 流.band(s, {pal, seed: 14, layer: 'floor', er: 0, core: .2, full: .85, wpx: 90, taper: [.3, .2], thin: [.2, .4]}), core = 流.band(s, {pal, seed: 4, er: 0, core: .55, full: .9, wpx: 62, taper: [.2, .12], thin: [.12, .4]}), pin = tile(s, {cell: G, pal, edge: PAL.銀.core, seed: 5}), hold = 流.rays(s, {cell: G, R: 2.8, pal, seed: 6, fall: .8, bend: .25, hot: 1.0}), dust = 流.fog(s, {cell: G, R: 2.0, pal: PAL.砂, light: PAL.銀.mid, dir: back, wid: 1.0, seed: 7}), strain = 流.rays(s, {cell: Q, R: 2.5, pal, dir: back, wid: .8, seed: 8, fall: .8, bend: .2, hot: .9});
  if (far > .3) 流.wake(s, {P: Q, G, T0: YANK, du: HIT - YANK, pw: .6, pal, seed: 9, k: .62, wd: .8});
  火.motes(s, 50, 10, r => { const a = r() * TAU, d = .4 + .8 * r(), t1 = .03 + .06 * r(), l = .07 + .04 * r(), z = 2.6 + 4.5 * r() ** 2, h = 60 * r(); return t => { const j = (t - t1 + l) / l; if (j <= 0 || j >= 1) return null; const k = 1 - j * j, [x, y] = ground(P[0] + cos(a) * d * k, P[1] + sin(a) * d * k); return {x, y: y - h * k - 46 * (1 - k), size: z, stretch: 1.8, hot: .6 + .4 * j, gain: 1.9 * min(1, j * 4)}; }; }, {pal});
  火.motes(s, 190, 11, r => { const m = r() ** .7, t0 = YANK + (HIT - YANK) * m ** .45 + .01 * r(), l = .2 + .32 * r(), v = .4 + 1.3 * r() * (.3 + m), o = (r() - .5) * .7, z = 2.6 + 5 * r() ** 2, h = 3 + 22 * r() ** 1.5, a = (r() - .5) * .7; return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const k = v * blast(q, 6), u = mix(Q[0], G[0], m) + back[0] * k * cos(a) - back[1] * (o + k * sin(a)), w = mix(Q[1], G[1], m) + back[1] * k * cos(a) + back[0] * (o + k * sin(a)), [x, y] = ground(u, w); return {x, y: y - h * (1 - .6 * j), size: z, stretch: 2.1, hot: .95 - .5 * j, gain: 1.9 * (1 - j)}; }; }, {pal, layer: 'floor'});
  return t => {
    const ten = smooth(seg(t, ARR, ARR + .05)) * (1 - smooth(seg(t, HIT, HIT + .05))), k = seg(t, YANK, HIT) ** 2.3, z = t - HIT, off = 1 - smooth(seg(t, END - .5, END - .04)), c = [mix(Q[0], G[0], k), mix(Q[1], G[1], k)]; C.cell(c[0] - gap[0], c[1] - gap[1]);
    const a = A.at, b = C.at, l = hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(a[0] - b[0]) / l, (a[1] - b[1]) / l], K = C.k, pull = ten * (7 + 1.6 * sin(t * 150)) * (t < YANK ? 1 : .6); C.px(d[0] * pull, d[1] * pull); C.turn(1, sign(d[0] || 1) * .075 * ten * (t < YANK ? smooth(seg(t, ARR, YANK)) : 1)); A.px(-d[0] * 5 * smooth(seg(t, YANK - .02, YANK + .03)) * (1 - smooth(seg(t, HIT, HIT + .16))), 0);
    hand.set(.7 * smooth(seg(t, 0, .08)) * (1 - .5 * seg(t, GO, GO + .1)) * (1 - smooth(seg(t, HIT, HIT + .2))));
    const hd = seg(t, GO, ARR), fade = 1 - smooth(seg(z, .02, .20)), sag = (1 - smooth(seg(t, ARR - .01, ARR + .035))) * 24 * K, tail = z > 0 ? smooth(seg(z, .02, .18)) * .9 : 0, H = ten * (.5 + .5 * smooth(seg(t, ARR, YANK))), path = (o, n = 21) => Array.from({length: n}, (_, i) => { const m = mix(tail, hd, i / (n - 1)), w = sin(m * PI); return [mix(a[0], b[0] + d[0] * 30 * K, m) - d[1] * o * K * (.25 + .75 * m), mix(a[1] - 2, b[1], m) + d[0] * o * K * (.25 + .75 * m) + sag * w + (ten > .5 ? 1.5 * sin(t * 190 + o) * w : 0)]; });
    if (hd > .02 && fade > .01 && tail < .95) { str.draw([-30, -15, 0, 14, 29].map((o, i) => ({p: path(o), w: mix(24, 20, H) * K, a: fade, heat: (.95 + .75 * H) * (i % 3 ? 1 : .85), x: i * 3, gl: hd < 1 ? 1 : ten > .3 && t < YANK ? 1 - ((t * 5 + i * .27) % 1) : -9}))); core.draw([{p: path(0), w: mix(66, 40, H) * K, age: 0, a: fade * .95, heat: .75 + .75 * H}]); low.draw([{p: path(0).map(([x, y], i, all) => [x, y + 44 * K]), w: mix(112, 84, H) * K, age: 0, a: fade * .85, heat: .55 + .5 * H}]); } else { str.draw([]); core.draw([]); low.draw([]); }
    strain.set(t > ARR && t < HIT ? 1.3 * ten * (1 - k) : 0, {go: 1.6 + .7 * seg(t, ARR, YANK), flow: -2.5 * (t - ARR), core: 0});
    if (z > -.02) { pin.set((1.25 * exp(-max(0, z) * 2.4) + .42) * smooth(seg(z, -.02, .02)) * off, 1.2); hold.set(1.4 * smooth(seg(z, -.02, .03)) * (1 - smooth(seg(z, .34, .88))), {go: mix(2.8, .95, smooth(seg(z, 0, .30))), flow: 1 + 9 * smooth(seg(z, 0, .3)), core: .7 * exp(-max(0, z) * 8)}); dust.set(.8 * smooth(seg(z, 0, .05)) * (1 - smooth(seg(z, .18, .65))), {go: 1.9 * blast(max(0, z), 7), hole: -.4 + 1.3 * smooth(seg(z, .08, .6)), flow: 1.0 * blast(max(0, z), 4), lit: .9 * exp(-max(0, z) * 6)}); } else { pin.set(0); hold.set(0); dust.set(0); }
    C.flash = z > 0 ? .55 * exp(-z * 9) : t > ARR ? .35 * exp(-(t - ARR) * 14) : 0; const st = z > 0 ? .5 * smooth(seg(z, 0, .05)) * off : 0; C.tint = [1 - .36 * st, 1 - .28 * st, 1]; A.flash = .25 * smooth(seg(t, 0, .08)) * (1 - smooth(seg(t, HIT, HIT + .2)));
  };
}
const build = tempo(act, [[0,0],[0.18,0.09],[0.255,0.165],[0.66,0.29],[0.77,0.4],[1.9,1.3]]);

return { info, build };
};
