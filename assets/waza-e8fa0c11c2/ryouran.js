// 試す/enshutsu/utsusu.mjs が、VFX支部の「繚乱の紅」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, rng, ground, foe} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {aura} = yobu("部品_体");
const {brush, arc, bead, spill, stain, mist, spray} = yobu("部品_血");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2, floor} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.2, HIT: .84, stops: [[.875, .11]], light: 1, bloom: .33};
function build(s) {
  for (const n of ['E', 'F']) if (s.actor[n] && Array.isArray(foe(n))) s.actor[n].cell(...foe(n));   // 3人目と4人目。アプリの舞台は、自分では置いてくれない
  const {A, B, C, D} = s.actor, pal = PAL.血; A.cell(8.5, 8.5); 術.crowd(s, {C: [10.8, 7.6], D: [7.2, 10.6]}); B.cell(3.6, 6.2); const P = [...A.cellAt], K = A.k, g0 = ground(...P), GO = .34, HIT = .84, END = 2.2, RR = 3.75, R = rng(9);
  const front = t => RR * (1 - exp(-max(0, t - GO) * 7.5)), vict = ['C', 'D', 'E', 'F'].filter(k => s.actor[k] && foe(k) !== null && (k < 'E' || Array.isArray(foe(k)))).map(k => s.actor[k]).filter(a => max(abs(a.cellAt[0] - P[0]), abs(a.cellAt[1] - P[1])) <= 3.5).map((a, i) => ({a, i, K: a.k, at: [...a.at], c: [...a.cellAt]}));
  const low = mist(s, {cell: P, R: 4.9, seed: 2}), lit = 術.pool(s, {cell: P, R: 3.6, pal, seed: 5, dark: .3}), grid = 術.warpGrid(s, {cell: P, R: 4.2, pal, edge: pal.core, seed: 6}), st = vict.map((v, i) => stain(s, {cell: v.c, R: 1.75, seed: 21 + i})), vp = vict.map((v, i) => 術.pool(s, {cell: v.c, R: 1.7, pal, seed: 31 + i, dark: .25})), auA = aura(s, A, pal), auV = vict.map(v => aura(s, v.a, pal)), br = brush(s, {seed: 4, max: 2600}), high = mist(s, {cell: P, R: 4.9, seed: 7, layer: 'front', dens: .62});
  火.motes(s, 240, 11, r => { const a = r() * TAU, t0 = GO + .22 * r() ** 2, l = .7 + 1.0 * r(), d1 = .5 + 3.2 * sqrt(r()), z = 2.2 + 4.2 * r() ** 2, h = 10 + 60 * r() ** 1.8, f = r() * TAU; return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const d = d1 * (1 - exp(-q * 7.5)) + .25, [x, y] = ground(P[0] + cos(a) * d, P[1] + sin(a) * d); return {x: x + 5 * sin(q * 4 + f) * K, y: y - h * smooth(seg(q, 0, .5)) * (1 - .6 * j) * K, size: z, stretch: 1.6, hot: 1.0 - .5 * j, gain: 1.6 * sin(PI * j)}; }; }, {pal});
  const IN = vict.flatMap(v => Array.from({length: 11}, (_, i) => ({v, a: (i + .8 * R()) / 11 * TAU, d: .11 * R(), r0: 1.35 + .95 * R(), h: (R() - .5) * 60, w: 62 + 46 * R(), x: i + v.i * 11})));
  for (const v of vict) { spill(s, 70, 30 + v.i, {T: HIT, at: v.at, spread: 1, v0: 760, up: 210, r0: 26, K: v.K}); bead(s, 46, 50 + v.i, r => { const a = r() * TAU, d = .8 + .7 * r(), t0 = .56 + .16 * r(), l = .14 + .10 * r(), z = 5 + 8 * r() ** 2, [x, y] = ground(v.c[0] + cos(a) * d, v.c[1] + sin(a) * d); return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const k = j ** 1.9; return {x: mix(x, v.at[0], k), y: mix(y - 10 * v.K, v.at[1], k), size: z * v.K, stretch: 1.6, hot: .9 * k, a: min(1, j * 5)}; }; }); }
  return t => {
    const q = t - GO, z = t - HIT, Z = max(0, z), b = q > 0 ? exp(-q * 4) : 0, bz = z > 0 ? exp(-z * 5) : 0, off = 1 - smooth(seg(t, END - .8, END - .05)), c = smooth(seg(t, 0, .24)), suck = smooth(seg(t, .22, .32)), F = front(t), cl = smooth(seg(t, .58, HIT));
    s.dim((.30 * smooth(seg(t, .02, .28)) + .10 * suck * (q < 0 ? 1 : 0) + .10 * cl * (z < 0 ? 1 : 0)) * (1 - smooth(seg(t, 1.3, 1.95))), g0, 560 * K);
    auA.set(q < 0 ? 1.1 * c * (1 - .7 * suck) : .8 * b, 240, 268); A.flash = q < 0 ? .35 * c + .3 * suck : .8 * exp(-q * 8); A.tint = [1, 1 - .22 * c * off, 1 - .22 * c * off];
    const fl = 1.5 * (1 - exp(-max(0, q) * 2.2)), sink = smooth(seg(z, .15, 1.35)); low.set(q > 0 ? smooth(seg(q, 0, .05)) * (1 - smooth(seg(z, .40, 1.28))) : .7 * c * (1 - suck), {go: q > 0 ? .7 + F : 1.35 - .6 * suck, hole: -1 + 2.2 * sink, fl, lit: .30 + .95 * b + .30 * cl * (1 - sink) + .5 * bz}); high.set(q > 0 ? smooth(seg(q, 0, .06)) * (1 - .45 * cl) * (1 - smooth(seg(z, .0, .8))) : 0, {go: .5 + F, hole: -1 + 3.0 * smooth(seg(t, .46, 1.3)), fl: fl * 1.25, lit: .25 + 1.0 * b});
    lit.set((.5 * c * (q < 0 ? 1 : 0) + .9 * b) * off); grid.set({k: q > 0 ? 1.0 * exp(-q * 3) : .5 * suck, amt: q > 0 ? -.35 * exp(-q * 6) : .35 * suck, tw: 0, sz: 1.2, in_: .1, rg: q > 0 ? F : -1, rk: q > 0 ? 1.0 * exp(-q * 3.4) : 0});
    const SP = z > 0 && z < .6 ? vict.flatMap(v => [[-1.57, 168], [-1.02, 96], [-2.10, 104]].flatMap(([a, L0], j) => spray(t, {at: v.at, a: a + .18 * sin(v.i * 3 + j), T: HIT + .012 * j, v: L0, n: 7, cone: .24, w: 17, K: v.K, id: 20 + v.i * 5 + j}))) : [];
    br.draw(t > .56 && z < .12 ? SP.concat(IN.map(o => { const u = seg(t, .57 + o.d, .79 + o.d * .45); if (u <= 0) return null; const hd = u ** 1.6, tl = max(0, seg(t, .64 + o.d, HIT + .02)) ** 1.5, p = ground(o.v.c[0] + cos(o.a) * o.r0, o.v.c[1] + sin(o.a) * o.r0), g = [o.v.at[0] + cos(o.a) * 12 * o.v.K, o.v.at[1] + sin(o.a) * 10 * o.v.K]; return tl < .98 ? {p: arc([p[0], p[1] - 8 * K], g, o.h * o.v.K, 16, tl, max(tl + .05, hd)), w: m => o.w * (.25 + .9 * m) * o.v.K, side: o.x % 2 ? 1 : -1, hot: .10 + .85 * hd * hd, dry: .30, a: smooth(seg(u, 0, .12)) * (1 - smooth(seg(z, 0, .10))), x: o.x} : null; }).filter(Boolean)) : SP);
    vict.forEach((v, i) => { v.a.flash = z > 0 ? .97 * exp(-max(0, z - .02) * 8) : .30 * cl; v.a.tint = [1, 1 - .32 * (z > 0 ? 1 : cl) * off, 1 - .32 * (z > 0 ? 1 : cl) * off]; v.a.px((2.2 * cl * (z < 0 ? 1 : 0) * sin(t * 150) + 4 * bz * sin(t * 120)) * v.K, 0); auV[i].set((.5 * cl * (z < 0 ? 1 : 0) + 1.35 * bz) * off, 240, 270); vp[i].set((.25 * cl * (z < 0 ? 1 : 0) + 1.15 * bz) * off); st[i].set({k: z > 0 ? 1 : 0, g: blast(Z, 15), e: smooth(seg(z, .35, 1.25)), lit: exp(-Z * 6)}); });
  };
}

return { info, build };
};
