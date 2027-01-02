// 試す/enshutsu/utsusu.mjs が、VFX支部の「タネム」から作った。ここは直さない
export default (yobu) => {
const {clamp, seg, mix, smooth, easeOut, rng, ground} = yobu("舞台");
const 術 = yobu("部品_術");
const {aura, risers} = yobu("部品_体");
const {caustic, column} = yobu("部品_水光");
const {brush, bead} = yobu("部品_血");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2, floor} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.8, HIT: .62, stops: [], light: .9, bloom: .30};
function build(s) {
  const {A, B, C, D} = s.actor, red = PAL.血, pal = PAL.命; A.cell(6.5, 8.5); B.cell(4.4, 6.2); C.cell(11.4, 7.6); D.cell(12.4, 10.6);
  const P = [...A.cellAt], K = A.k, a0 = [...A.at], f = ground(...P), HIT = .62, END = 1.8, R = rng(5);
  const fb = brush(s, {seed: 2, max: 300, layer: 'floor'}), rl = 術.pool(s, {cell: P, R: 1.8, pal: red, seed: 4, dark: .2}), gl = caustic(s, {cell: P, R: 2.3, pal, seed: 5}), col = column(s, {cell: P, pal, seed: 6, hw: 84, h: 330, front: .14}), au = aura(s, A, pal), pull = 術.warpGrid(s, {cell: P, R: 2.2, pal: red, edge: red.core, seed: 7}); risers(s, P, {pal, seed: 10, n: 130, T: HIT, span: .65, R: .75, h: 150});
  const FL = Array.from({length: 7}, (_, i) => { const a = i * 2.4 + .6 * R(), dd = .75 + .8 * R(), th = a + .6 + .9 * R(), l = .55 + .5 * R(), k = (R() - .5) * .6, c = [P[0] + cos(a) * dd, P[1] + sin(a) * dd]; return {x: i, d: .12 * R(), w: 46 + 36 * R(), p: Array.from({length: 17}, (_, j) => { const m = j / 16 * 2 - 1, u = l * m, v = k * (1 - m * m) * l; return ground(c[0] + cos(th) * u - sin(th) * v, c[1] + sin(th) * u + cos(th) * v); })}; });
  bead(s, 60, 31, r => { const a = r() * TAU, d = .7 + 1.0 * r(), t0 = .04 + .22 * r(), l = .16 + .12 * r(), z = 5 + 9 * r() ** 2, [x, y] = ground(P[0] + cos(a) * d, P[1] + sin(a) * d); return t => { const j = (t - t0) / l; if (j >= 1) return null; if (j <= 0) return {x, y, size: z * .8 * K, stretch: 1, spin: a, hot: 0, a: .8 * smooth(seg(t, 0, .05))}; const k = j ** 1.8; return {x: mix(x, f[0] + cos(a) * 20 * K, k), y: mix(y, f[1] - 4 * K, k) - 14 * sin(PI * j) * K, size: z * K, stretch: 1.3, hot: .5 * k, a: 1}; }; });
  return t => {
    const z = t - HIT, off = 1 - smooth(seg(t, END - .65, END - .05)), g = smooth(seg(t, HIT - .05, HIT + .12)), cl = smooth(seg(t, .54, .70)), b = z > 0 ? exp(-z * 4) : 0;
    s.dim(.16 * smooth(seg(t, .02, .3)) * (1 - smooth(seg(t, .9, 1.4))), a0, 260 * K);
    fb.draw(t < .56 ? FL.map(o => { const q = seg(t, .06 + o.d, .42 + o.d); return q < 1 ? {p: o.p.map(([x, y], i) => { const e = smooth(clamp(q * 1.55 - .55 * (1 - i / 16), 0, 1)) ** 1.6; return [mix(x, f[0], e), mix(y, f[1], e)]; }), w: o.w * (1 - .5 * q) * K, side: o.x % 2 ? 1 : -1, hot: .05 + .7 * smooth(seg(q, .05, .6)), dry: .38 - .2 * q, a: smooth(seg(t, 0, .05)), x: o.x} : null; }) : []);
    rl.set(1.0 * smooth(seg(t, .16, .5)) * (1 - cl)); pull.set({k: .7 * smooth(seg(t, .08, .4)) * (1 - cl), amt: .4 * smooth(seg(t, .08, .5)), tw: 0, sz: 1, in_: .2, rg: -1, rk: 0}); gl.set(1.0 * g * off, {r: 1.7 * (.6 + .4 * easeOut(seg(t, HIT, HIT + .4))), hot: .8 + .5 * b, core: .3 * b}); col.set(.72 * g * off, {go: easeOut(seg(t, HIT - .05, HIT + .36)), up: smooth(seg(t, 1.05, END - .08)), heat: .70 + .5 * b}); au.set((.6 * g + .5 * b) * off, 240, 268); A.flash = .16 * smooth(seg(t, .3, .6)) * (1 - g) + .28 * b * g; const rd = .30 * smooth(seg(t, .2, .5)) * (1 - cl); A.tint = [1, 1 - rd, 1 - rd];
  };
}

return { info, build };
};
