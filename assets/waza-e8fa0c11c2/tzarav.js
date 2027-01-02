// 試す/enshutsu/utsusu.mjs が、VFX支部の「ツァラヴ」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, rng, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {AURA} = yobu("部品_脈");
const {tempo} = yobu("部品_間");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, sqrt} = Math, TAU = PI * 2;
const info = {sec: 2.8, HIT: 1.66, light: .8, bloom: .26};
function act(s) {
  const {A, B, C, D} = s.actor; A.cell(8.5, 8.5); B.cell(4.6, 10.9); C.cell(12.9, 7.4); D.cell(13.8, 4.6);
  const [U, V] = A.cellAt, K = A.k, OUT = .22, TURN = .58, HIT = 1.0, END = 1.75, FAR = 1.75, H0 = 46;
  const R = rng(21), L = Array.from({length: 340}, () => { const a = R() * TAU, d = .42 + (FAR - .42) * sqrt(R()), h = 6 + 128 * R() ** 1.25 * (1.15 - .5 * d / FAR), t0 = OUT + .15 * R() ** 1.4, z = 2.6 + 7.5 * R() ** 3; return {a, d, h, t0, z, tt: TURN + .24 * (1 - d / FAR) + .05 * R(), ti: 0}; }); for (const o of L) o.ti = min(HIT - .16, o.tt + .07);
  const pos = (o, t) => { const u = blast(t - o.t0, 5.6), j = seg(t, o.ti, HIT + .015) ** 2.5, d = o.d * (.10 + .90 * u + .05 * max(0, t - o.t0)) * (1 - j), h = mix(mix(H0, o.h, u), H0, j), [x, y] = ground(U + cos(o.a) * d, V + sin(o.a) * d); return [x, y - h * K]; };
  const fogR = 流.fog(s, {cell: [U, V], R: 2.2, pal: {core: [1, .55, .48], mid: [.62, .05, .07], deep: [.20, 0, .02]}, light: PAL.血.mid, seed: 3}), suck = 流.rays(s, {cell: [U, V], R: 2.5, pal: PAL.MP, seed: 4, fall: .9, bend: .5, hot: 1.05}), bleed = 流.rays(s, {cell: [U, V], R: 2.5, pal: PAL.血, seed: 4, fall: .9, bend: .5, hot: 1.0});        // 出て行く血と、戻る魔力は、床の同じ筋を通る
  const red = 術.pool(s, {cell: [U, V], R: 1.5, pal: PAL.血, seed: 5, dark: .3}), blue = 術.pool(s, {cell: [U, V], R: 1.7, pal: PAL.MP, seed: 6, dark: .25}), aura = s.quad({size: 10, layer: 'floor', frag: AURA, u: {k: 0, s1: PAL.MP.core, s2: PAL.MP.mid, s3: PAL.MP.deep}});
  火.motes(s, 70, 7, r => { const a = r() * TAU, d = .9 + 1.0 * r(), t1 = .06 + .17 * r(), l = .16 + .08 * r(), z = 2.5 + 4 * r(), h = 20 + 80 * r(); return t => { const j = (t - t1 + l) / l; if (j <= 0 || j >= 1) return null; const k = d * (1 - j * j), [x, y] = ground(U + cos(a) * k, V + sin(a) * k); return {x, y: y - mix(h, H0, j), size: z, stretch: 2.4, hot: .5 + .4 * j, gain: 1.5 * min(1, j * 4)}; }; }, {pal: PAL.血});
  for (const [layer, f] of [['floor', 0], ['front', 1]]) 術.drops(s, L.length, 8 + f, (r, i) => { const o = L[i]; if (i % 3 || +(sin(o.a) > -.15) !== f) return () => null; return t => { if (t < o.t0 || t > o.tt + .07) return null; const [x, y] = pos(o, t); return {x, y, size: .85 * o.z * (1 - .35 * smooth(seg(t, o.tt - .02, o.tt + .07))), stretch: .75, lit: .55 + .5 * exp(-(t - o.t0) * 9), a: smooth(seg(t, o.t0, o.t0 + .03)) * (1 - smooth(seg(t, o.tt, o.tt + .07)))}; }; }, {layer, pal: PAL.血});
  火.motes(s, L.length, 12, (r, i) => { const o = L[i], z = 3 + 5.5 * r() ** 2; return t => { if (t < o.t0 || t > o.tt + .05) return null; const [x, y] = pos(o, t); return {x, y, size: z, stretch: .8, hot: .42 + .35 * exp(-(t - o.t0) * 8), gain: 1.5 * smooth(seg(t, o.t0, o.t0 + .03)) * (1 - smooth(seg(t, o.tt - .02, o.tt + .05)))}; }; }, {pal: PAL.血});
  火.motes(s, L.length, 10, (r, i) => { const o = L[i % L.length], ox = 0, oy = 0, dt = .02 * r(), z = o.z * .9 + 2.2; return t => { if (t < o.tt || t > HIT + .01) return null; const [x, y] = pos(o, t - dt), q = t - o.tt; return {x: x + ox, y: y + oy, size: z, stretch: 2.3, hot: .50 + .45 * exp(-q * 13) + .22 * seg(t, o.ti, HIT), gain: 1.9 * smooth(seg(q, 0, .03))}; }; }, {pal: PAL.MP});
  return t => {
    const z = t - HIT, off = 1 - smooth(seg(t, END - .5, END - .04)), o = t - OUT, turn = smooth(seg(t, TURN - .02, TURN + .26)), c = smooth(seg(t, 0, OUT));
    fogR.set(o > 0 ? .9 * smooth(seg(o, 0, .07)) * (1 - turn) : 0, {go: 1.95 * blast(o, 7), hole: -.3, flow: 1.3 * blast(o, 4), lit: .5 + 1.2 * exp(-o * 7)});
    bleed.set(o > 0 ? 1.15 * smooth(seg(o, 0, .05)) * (1 - turn) : 0, {go: 2.3 * blast(o, 5.2), hole: -1, flow: -1.5 * blast(o, 4), core: .5 * exp(-max(0, o) * 9)});
    red.set((.55 * c * (o < 0) + (o > 0 ? .95 * exp(-o * 1.6) : 0)) * (1 - turn));
    suck.set(1.15 * turn * (z < 0 ? 1 : exp(-z * 9)), {go: mix(2.4, 1.1, smooth(seg(t, TURN + .1, HIT))), flow: 4 * max(0, t - TURN) + 15 * max(0, t - TURN) ** 2.2, core: z < 0 ? .5 * seg(t, TURN + .1, HIT) ** 2 : .6 * exp(-z * 8)});
    blue.set((z < 0 ? .5 * turn : .25 + .95 * exp(-z * 2.6)) * off * (t > TURN - .02));
    const au = z > 0 ? 1.05 * smooth(seg(z, 0, .05)) * (exp(-z * 2.4) + .16) * off : 0; aura.on = au > .003; aura.set(A.at[0], A.at[1] - 4, 226 * K, 250 * K); aura.u.k = au;
    A.flash = z > 0 ? .55 * exp(-z * 6) : o > 0 ? .5 * exp(-o * 12) : .15 * c; const w = smooth(seg(t, OUT, OUT + .06)) * (1 - turn); A.tint = [1, 1 - .28 * w, 1 - .28 * w];
  };
}
const build = tempo(act, [[0,0],[0.4,0.22],[1,0.58],[1.4,0.8],[1.66,1],[2.8,1.75]]);

return { info, build };
};
