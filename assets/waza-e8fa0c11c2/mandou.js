// 試す/enshutsu/utsusu.mjs が、VFX支部の「万灯」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, rng, ground, foe, cellPx} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {AURA} = yobu("部品_脈");
const {ring, sheen} = yobu("部品_幕");
const {lamps, beams, splash} = yobu("部品_灯");
const {shafts} = yobu("部品_柱");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.9, HIT: 1.42, light: .8, bloom: .28};
function build(s) {
  for (const n of ['E', 'F']) if (s.actor[n] && Array.isArray(foe(n))) s.actor[n].cell(...foe(n));   // 3人目と4人目。アプリの舞台は、自分では置いてくれない
  const {A, B} = s.actor, M = [11.5, 8.5]; A.cell(5.5, 8.5); 術.crowd(s, {C: [10.5, 7.5], D: [12.5, 9.5]}); B.cell(4.2, 11);
  const given = ['C', 'D', 'E', 'F'].filter(n => Array.isArray(foe(n))), vict = (given.length ? given : foe('C') === undefined ? ['C', 'D'] : []).map(n => s.actor[n]).filter(Boolean), pal = PAL.灯, P = [...A.cellAt], GO = .26, AIM = .95, HIT = 1.42, END = 2.9, K = cellPx(...M) / 97.4, hand = [A.at[0], A.at[1] - 26];
  const aims = vict.length ? vict.map(v => ({p: () => v.at, g: [...v.cellAt]})) : [{p: () => ground(...M), g: M}], R = rng(7), N = 190;
  const L = Array.from({length: N}, (_, i) => { const gx = i % 14, gy = i / 14 | 0, u = M[0] + (gx / 13 - .5) * 3.3 + (R() - .5) * .34, v = M[1] + (gy / 13 - .5) * 3.3 + (R() - .5) * .34, h = (70 + 300 * R() ** 1.25) * K, d = hypot(u - P[0], v - P[1]), t0 = GO + .16 * R() + .016 * d, [x, y] = ground(u, v); let to = 0, b = 1e9; aims.forEach((q, j) => { const e = hypot(u - q.g[0], v - q.g[1]) + .9 * R(); if (e < b) { b = e; to = j; } }); return {x, y, h, t0, to, z: (22 + 26 * R() ** 2) * K, f: R() * TAU, w: .6 + .9 * R(), out: HIT + .16 + 1.05 * R() ** 1.15, o: [(R() - .5) * 26 * K, (R() - .5) * 34 * K], late: R(), k: .7 + .45 * R()}; });
  const pos = (o, t) => { const g = blast(max(0, t - o.t0), 9), y = o.y - o.h + 4 * sin(t * 1.7 * o.w + o.f) * K; return [mix(hand[0], o.x + 3 * sin(t * 1.3 * o.w + o.f * 2) * K, g), mix(hand[1], y, g) - 46 * K * sin(g * PI)]; };
  const lum = (o, t) => smooth(seg(t, o.t0, o.t0 + .06)) * (t < HIT ? mix(1, .62, smooth(seg(t, AIM - .12, AIM + .1))) + .5 * seg(t, AIM + .1, HIT) ** 2 + .10 * sin(t * 5 * o.w + o.f) : .95 + 1.1 * exp(-(t - HIT) * 9)) * (1 - smooth(seg(t, o.out, o.out + .22)));
  const rayF = beams(s, {pal, seed: 3, max: 1200}), film = sheen(s, {cell: M, R: 6.6, lim: 5.6, pal, seed: 21, even: .35}), flare = shafts(s, {pal, seed: 22, wpx: 150, cw: 5, dark: .25, ftl: .3}), flareB = shafts(s, {pal, layer: 'floor', seed: 23, wpx: 150, cw: 4, dark: .4, ftl: .3}), shock = ring(s, {cell: M, pal, seed: 21}), area = 術.pool(s, {cell: M, R: 2.5, pal, seed: 4, dark: .12}), mine = 術.pool(s, {cell: P, R: 1.3, pal, seed: 5, dark: .2}), cast = aims.map((q, i) => sheen(s, {cell: q.g, R: 2.6, pal, seed: 6 + i, lim: 2.1, even: .7})), halo = aims.map(() => s.quad({size: 10, layer: 'floor', frag: AURA, u: {k: 0, ...流.palU(pal)}}));
  lamps(s, N, 1, (r, i) => { const o = L[i]; return t => { const k = lum(o, t); if (k <= .01) return null; const [x, y] = pos(o, t), fl = 1 - blast(max(0, t - o.t0), 9); return {x, y, size: o.z * (1 + .25 * exp(-max(0, t - HIT) * 12) * (t > HIT ? 1 : 0)), stretch: 1 + 2.4 * fl, hot: .78 + .35 * k, gain: 1.15 * k * o.k}; }; }, {pal});
  splash(s, N, 2, (r, i) => { const o = L[i]; return t => { const k = lum(o, t) * smooth(seg(t, o.t0 + .16, o.t0 + .4)); return k > .01 ? {x: o.x, y: o.y, size: 54 * K, hot: .8, gain: .34 * k} : null; }; }, {pal});
  火.motes(s, 90, 8, r => { const a = r() * TAU, d = .5 + 1.1 * r(), t1 = .05 + .2 * r(), l = .12 + .06 * r(), z = 2.8 + 5 * r() ** 2, h = 80 * r(); return t => { const j = (t - t1 + l) / l; if (j <= 0 || j >= 1) return null; const k = 1 - j ** 1.8, [x, y] = ground(P[0] + cos(a) * d * k, P[1] + sin(a) * d * k); return {x, y: y - h * k - 70 * (1 - k), size: z, stretch: 1.9, hot: .6 + .5 * j, gain: 2 * min(1, j * 4)}; }; }, {pal});
  aims.forEach((q, i) => 火.motes(s, 90, 20 + i, r => { const a = r() * TAU, d = .1 + .75 * sqrt(r()), l = .45 + .8 * r(), t0 = HIT + .04 + .2 * r(), h = 20 + 150 * r(), z = 2.6 + 5 * r() ** 2, v = 20 + 40 * r(); return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const [x, y] = ground(q.g[0] + cos(a) * d, q.g[1] + sin(a) * d); return {x, y: y - h - v * easeOut(j), size: z, stretch: 1.2, hot: 1.05 - .6 * j, gain: 1.7 * min(1, j * 8) * (1 - j)}; }; }, {pal}));
  return t => {
    const z = t - HIT, c = smooth(seg(t, 0, GO)), aim = seg(t, AIM, HIT), off = 1 - smooth(seg(t, END - .9, END - .05)); mine.set(.8 * c * (1 - smooth(seg(t, GO + .1, GO + .5)))); A.flash = .45 * c * (1 - smooth(seg(t, GO + .05, GO + .4)));
    s.dim(max(.42 * smooth(seg(t, .62, AIM + .1)) * (z < 0 ? 1 : 0), z > 0 ? .34 * (1 - smooth(seg(t, HIT + .3, END - .7))) : 0), ground(...M), 330 * K); if (z > 0 && z < .3) s.shake(0, 5 * sin(z * 70 + 1.2) * exp(-z * 12));
    film.set(z > 0 ? 1.15 * exp(-z * 3.2) : 0, {r: z > 0 ? .9 + 3.4 * blast(z, 5) : 1, wi: 1.0 + 1.4 * blast(max(0, z), 3), wo: .8, hot: .85 + .7 * exp(-max(0, z) * 6)}); shock.set(z > 0 ? 1.0 + 3.3 * blast(z, 5) : 0, mix(150, 36, smooth(seg(z, 0, .4))), {T: t, k: z > 0 ? .9 * smooth(seg(z, 0, .02)) * (1 - smooth(seg(z, .12, .45))) : 0, up: 1, hot: 1.2});
    const fl = aims.map((q, i) => { const g = ground(...q.g), h = (300 + 200 * exp(-max(0, z) * 6)) * K; return {p: [[g[0], g[1] - h], [g[0], g[1] + 10 * K]], from: 0, to: 1, w: mix(150, 92, smooth(seg(z, 0, .3))) * K, a: z > 0 ? 1 - smooth(seg(z, .12, .55)) : 0, heat: 1.05 + .7 * exp(-max(0, z) * 8), x: i * 3}; }); flareB.draw(fl); flare.draw(fl.map(o => ({...o, w: o.w * .7, a: o.a * .55})));
    area.set(.34 * smooth(seg(t, GO + .15, .75)) * (t < HIT ? 1 - .45 * smooth(seg(t, AIM - .1, AIM + .15)) : .8 + .9 * exp(-z * 5)) * off);
    rayF.draw(t > AIM && z < .30 ? L.map((o, i) => { const q = aims[o.to].p(), k = smooth(seg(aim, .34 * o.late, .34 * o.late + .30)), wob = (1 - smooth(seg(aim, .1, .85))) * 26 * K; return {from: pos(o, t), to: [q[0] + o.o[0] + wob * sin(t * 7 * o.w + o.f), q[1] + o.o[1] + wob * cos(t * 6 * o.w + o.f)], w: (z < 0 ? 17 + 11 * aim ** 3 : 46 * exp(-z * 4)) * K, a: k * (z < 0 ? .34 + .40 * aim ** 2 : 1 - smooth(seg(z, .10, .30))), heat: z < 0 ? .52 + .34 * aim ** 3 : 1.55 * exp(-z * 3), x: i}; }) : []);
    aims.forEach((q, i) => { const [x, y] = q.p(); cast[i].set(z > 0 ? (1.25 * exp(-z * 3.4) + .16) * off : .55 * aim ** 3, {r: .28, wi: .4, wo: z > 0 ? .35 + 1.0 * blast(z, 14) : .4, hot: z > 0 ? .95 + .7 * exp(-z * 7) : .8}); const h = z > 0 ? 1.9 * exp(-z * 5) + .25 * exp(-z * 1.2) : .5 * aim ** 3; halo[i].on = h > .003; halo[i].set(x, y - 6, 230 * K, 262 * K); halo[i].u.k = h * off; });
    for (const v of vict) { v.flash = z > 0 ? .98 * exp(-z * 5.5) : .35 * aim ** 2; v.px(z > 0 ? 2.6 * sin(t * 170) * exp(-z * 9) : 0, 0); }
  };
}

return { info, build };
};
