// 試す/enshutsu/utsusu.mjs が、VFX支部の「止血」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {AURA} = yobu("部品_脈");
const {tempo} = yobu("部品_間");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt} = Math, TAU = PI * 2;
const info = {sec: 1.5, HIT: .34, light: .8, bloom: .26};
function act(s) {
  const {A, B, C, D} = s.actor, T = 術.ally(s); A.cell(5.5, 8.5); T.cell(9.5, 8.5); if (T !== C) C.cell(12.6, 6.6); D.cell(13.6, 10.4);
  const END = 1.35, GO = .14, self = hypot(T.at[0] - A.at[0], T.at[1] - A.at[1]) < 30, LEN = hypot(T.cellAt[0] - A.cellAt[0], T.cellAt[1] - A.cellAt[1]), ARR = GO + (self ? .06 : .056 + .016 * LEN), [U, V] = T.cellAt, K = T.k;
  const shot = 流.band(s, {pal: PAL.命, seed: 6, er: 5.5, core: 1.0, full: .9, wpx: 56, taper: [.6, .22], thin: [.06, .04]}), sink = 流.rays(s, {cell: [U, V], R: 2.0, pal: PAL.命, seed: 9, fall: .8, bend: .5, hot: 1.0});
  const glow = 術.pool(s, {cell: () => T.cellAt, R: 1.5, pal: PAL.命, seed: 7, dark: .2}), hand = 術.pool(s, {cell: () => A.cellAt, R: 1.0, pal: PAL.命, seed: 8, dark: .2}), aura = s.quad({size: 10, layer: 'floor', frag: AURA, u: {k: 0, s1: PAL.命.core, s2: PAL.命.mid, s3: PAL.命.deep}});
  火.motes(s, 70, 10, r => { const a = r() * TAU, d = .5 + .9 * r(), t1 = .05 + .10 * r(), l = .12 + .06 * r(), z = 3 + 5 * r() ** 2, h = 60 * r(); return t => { const j = (t - t1 + l) / l; if (j <= 0 || j >= 1) return null; const k = 1 - j * j, [x, y] = ground(A.cellAt[0] + cos(a) * d * k, A.cellAt[1] + sin(a) * d * k); return {x, y: y - h * k - 46 * (1 - k), size: z, stretch: 1.8, hot: .6 + .4 * j, gain: 2 * min(1, j * 4)}; }; }, {pal: PAL.命});
  if (!self) 火.motes(s, 50, 12, r => { const m = .1 + .85 * r(), t0 = mix(GO, ARR, m) + .02, l = .3 + .4 * r(), z = 2.5 + 5 * r() ** 2, oy = 26 * (r() - .5), up = 10 + 22 * r(); return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; return {x: mix(A.at[0], T.at[0], m) + 14 * blast(t - t0, 5), y: mix(A.at[1], T.at[1], m) + oy - up * j, size: z * (1 - .4 * j), stretch: 1.4, hot: .95 - .5 * j, gain: 1.9 * (1 - j)}; }; }, {pal: PAL.命});
  火.motes(s, 120, 11, r => { const a = r() * TAU, d = .12 + .48 * sqrt(r()), t0 = ARR + .06 + .45 * r() ** 1.3, l = .45 + .45 * r(), h = 60 + 130 * r(), z = 3 + 6 * r() ** 2, f = r() * TAU; return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const [x, y] = ground(U + cos(a) * d, V + sin(a) * d); return {x: x + 6 * sin(j * 4 + f), y: y - h * (1 - (1 - j) ** 1.6), size: z * (1 - .4 * j), stretch: 1.4, hot: 1 - .6 * j, gain: 2 * min(1, j * 8) * (1 - j)}; }; }, {pal: PAL.命});
  return t => {
    const z = t - ARR, off = 1 - smooth(seg(t, END - .5, END - .05));
    hand.set(.9 * smooth(seg(t, 0, .12)) * exp(-max(0, t - GO) * 9)); A.flash = .35 * smooth(seg(t, 0, .12)) * exp(-max(0, t - GO) * 10);
    if (!self && t > GO && z < .24) { const k = seg(t, GO, ARR), [x0, y0] = A.at, [x1, y1] = T.at, hd = max(.03, k), N = 24, out = 1 - smooth(seg(z, .08, .24)); shot.draw([{p: Array.from({length: N + 1}, (_, i) => { const m = hd * i / N; return [mix(x0, x1, m), mix(y0, y1, m)]; }), w: min(58, hypot(x1 - x0, y1 - y0) * hd * .55), age: m => max(0, t - mix(GO, ARR, hd * m)), a: m => min(1, m * 5) * out, heat: 1.15}]); } else shot.draw([]);
    sink.set(z > 0 ? 1.15 * smooth(seg(z, 0, .05)) * (1 - smooth(seg(z, .22, .5))) : 0, {go: mix(1.9, .8, smooth(seg(z, .05, .45))), flow: 1 + 5 * z + 9 * z * z, core: .8 * exp(-max(0, z) * 7)});
    glow.set(z > 0 ? (1.0 * exp(-z * 2.4) + .18) * smooth(seg(z, 0, .05)) * off : 0);
    const au = z > 0 ? smooth(seg(z, 0, .10)) * 1.25 * exp(-max(0, z - .16) * 2.3) * off : 0; aura.on = au > .003; aura.set(T.at[0], T.at[1] - 2, 220 * K, 245 * K); aura.u.k = au;
    T.flash = z > 0 ? .75 * exp(-z * 6) : 0;
  };
}
const build = tempo(act, [[0,0],[0.2,0.14],[0.34,0.26],[1.5,1.35]]);

return { info, build };
};
