// 試す/enshutsu/utsusu.mjs が、VFX支部の「リプリーザ」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, ground, stand, foe} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {AURA} = yobu("部品_脈");
const {ring, sheen} = yobu("部品_幕");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt} = Math, TAU = PI * 2;
const info = {sec: 3.4, HIT: 1.78, light: .8, bloom: .30};
function build(s) {
  for (const n of ['E', 'F']) if (s.actor[n] && Array.isArray(foe(n))) s.actor[n].cell(...foe(n));   // 3人目と4人目。アプリの舞台は、自分では置いてくれない
  const {A, B, C, D} = s.actor; A.cell(8.5, 8.5); const given = ['C', 'D', 'E', 'F'].map(foe).filter(Array.isArray); if (!given.length) { B.cell(4.5, 10.5); C.cell(13.6, 6.5); D.cell(14.5, 9.5); } else for (const n of ['C', 'D']) if (Array.isArray(foe(n))) s.actor[n].cell(...foe(n));
  const pal = PAL.命, me = [...A.cellAt], FAR = 6.15, GO = .45, EDGE = 1.05, TURN = 1.28, HIT = 1.78, BEAT = 2.04, END = 3.4, out = d => GO + (EDGE - GO) * (1 - (1 - min(d, FAR) / FAR) ** (1 / 2.4)), back = d => TURN + (HIT - TURN) * (1 - min(d, FAR) / FAR) ** (1 / 1.9);
  const crest = t => t < GO ? .25 : t < TURN ? FAR * (1 - (1 - seg(t, GO, EDGE)) ** 2.4) + .25 * (1 - seg(t, GO, EDGE)) : FAR * (1 - seg(t, TURN, HIT) ** 1.9);
  const all = [me, ...(given.length ? given : [B.cellAt])].map((c, i) => { const d = hypot(c[0] - me[0], c[1] - me[1]); return {c: [c[0], c[1]], q: stand(...c), foot: ground(...c), big: i ? 1 : 1.3, go: out(d), t: i ? back(d) : HIT}; });
  const wall = ring(s, {cell: me, pal, seed: 2}), film = sheen(s, {cell: me, R: 7.6, lim: 6.5, pal, seed: 2}), soft = 流.fog(s, {cell: me, R: 7.2, pal, light: pal.mid, seed: 4, op: .35}), field = 術.pool(s, {cell: me, R: 6.9, pal, seed: 5, dark: .12}), draw = 流.rays(s, {cell: me, R: 2.8, pal, seed: 6, fall: .9, bend: .12, hot: 1.0, kf: 1.6}), nova = sheen(s, {cell: me, R: 6.2, pal, seed: 8});
  const W = all.map((o, i) => ({...o, col: ring(s, {cell: o.c, pal, seed: 8 + i, n: 40, sil: 1}), cast: i ? sheen(s, {cell: o.c, R: 3.4, pal, seed: 8 + i}) : nova, glow: 術.pool(s, {cell: o.c, R: 1.9 * o.big, pal, seed: 26 + i, dark: .2}), aura: s.quad({size: 10, layer: 'floor', frag: AURA, u: {k: 0, ...流.palU(pal)}})}));
  火.motes(s, 130, 30, r => { const a = r() * TAU, d = .7 + 1.7 * r(), t1 = .12 + .32 * r(), l = .20 + .12 * r(), z = 3 + 5.5 * r() ** 2, h = 70 * r(); return t => { const j = (t - t1 + l) / l; if (j <= 0 || j >= 1) return null; const k = 1 - j ** 1.7, [x, y] = ground(me[0] + cos(a) * d * k, me[1] + sin(a) * d * k); return {x, y: y - h * k - 46 * (1 - k), size: z, stretch: 1.9, hot: .6 + .4 * j, gain: 2 * min(1, j * 4)}; }; }, {pal});
  火.motes(s, 560, 31, r => { const a = r() * TAU, lag = .012 + .05 * r() ** 2, of = -.55 * r() ** 2 + .12 * r(), h = 6 + 150 * r() ** 1.7, z = 2.8 + 6 * r() ** 2.4, f = r() * TAU, t0 = GO + .14 * r(), w = .6 + .8 * r(); return t => { if (t < t0 || t > HIT + lag) return null; const c = crest(t - lag), k = max(.06, c + of * min(1, c / 2)), b = seg(t, TURN, HIT), [x, y] = ground(me[0] + cos(a + .02 * sin(t * 2 + f)) * k, me[1] + sin(a + .02 * sin(t * 2 + f)) * k); return {x, y: y - h * (.45 + .55 * smooth(seg(t, EDGE - .25, TURN)) + .30 * b) - 5 * sin(t * 2.4 * w + f), size: z, stretch: 1.9, hot: .85 + .35 * b - .25 * (h / 156), gain: (1.3 + .9 * b) * (b > 0 ? smooth(seg(k, .35, 1.7)) : 1) * min(1, (t - t0) * 9) * (1 - .35 * smooth(seg(t, EDGE - .2, EDGE)) * (1 - smooth(seg(t, TURN, TURN + .1))))}; }; }, {pal});
  for (const [i, o] of all.entries()) 火.motes(s, i ? 150 : 210, 40 + i, r => { const a = r() * TAU, d = (.10 + .62 * sqrt(r())) * o.big, t0 = o.t + .03 + .75 * r() ** 1.5, l = .6 + .75 * r(), h = (90 + 230 * r()) * o.big, z = 3 + 6.5 * r() ** 2.2, f = r() * TAU; return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const [x, y] = ground(o.c[0] + cos(a) * d, o.c[1] + sin(a) * d); return {x: x + 9 * sin(j * 4 + f), y: y - h * (1 - (1 - j) ** 1.7), size: z * (1 - .4 * j), stretch: 1.5, hot: 1.05 - .6 * j, gain: 2.1 * min(1, j * 9) * (1 - j)}; }; }, {pal});
  return t => {
    const off = 1 - smooth(seg(t, END - 1.0, END - .08)), ou = seg(t, GO, EDGE), ho = smooth(seg(t, EDGE - .08, TURN)), bk = seg(t, TURN, HIT), r = crest(t), z0 = t - HIT, b2 = t - BEAT, on = t > GO && t < HIT + .03;
    draw.set(t < GO + .1 ? 1.15 * smooth(seg(t, 0, .12)) * (1 - smooth(seg(t, GO - .02, GO + .1))) : 0, {go: mix(2.8, 1.3, smooth(seg(t, .05, GO))), flow: 3 * t + 26 * t * t, core: .8 * seg(t, .1, GO) ** 2});
    wall.set(on ? max(.12, r) : 0, mix(mix(150, 205, ho), 290, bk), {T: t, k: on ? smooth(seg(t, GO, GO + .07)) * (1 - seg(t, HIT - .01, HIT + .03)) : 0, up: 1, hot: bk > 0 ? mix(1.10, 1.9, bk ** 1.4) : mix(1.30, .98, ou) + .12 * ho});
    film.set(on ? smooth(seg(t, GO, GO + .07)) * (1 - seg(t, HIT - .01, HIT + .05)) * (1.15 - .25 * ho + .10 * bk) : 0, {r, wi: bk > 0 ? mix(2.0, .9, seg(bk, 0, .3)) : mix(mix(.8, 3.2, ou), 2.0, ho), wo: bk > 0 ? mix(1.0, 3.0, smooth(seg(bk, 0, .55))) : mix(.7, 1.0, ho), hot: bk > 0 ? mix(1.0, 1.12, bk) : 1.1});
    if (t < TURN) { const k = smooth(seg(t, GO, GO + .06)) * (1 - .62 * ho); soft.set(.42 * k, {go: r + .6, hole: r - 2.6, flow: 1.2 * ou, lit: .2}); }
    else { const k = (1 - seg(t, HIT - .01, HIT + .05)) * (.38 + .62 * smooth(seg(t, TURN, TURN + .12))); soft.set(on ? .48 * k : 0, {go: min(7.1, r + 2.1), hole: r - .3, flow: 1.2 - 1.4 * bk, lit: .35}); }
    field.set(t < HIT ? .10 * ho + .14 * bk : (.26 * exp(-z0 * 1.9) + .10) * off);
    for (const [i, o] of W.entries()) { const z = t - o.t, y = t - o.go, K = o.q.k, B2 = b2 > 0 ? exp(-b2 * 5) * smooth(seg(b2, 0, .03)) : 0;
      o.col.set((.78 - .16 * smooth(seg(z, 0, .5))) * o.big, 430 * o.big, {T: t + i, k: z > 0 ? (1.0 * smooth(seg(z, 0, .05)) * exp(-max(0, z - .22) * 1.7) + .5 * B2) * off : 0, up: min(1, .15 + z * 4.5), hot: 1.05 + .8 * exp(-max(0, z) * 5) + .6 * B2});
      o.cast.set(z > 0 ? (.85 * exp(-z * 2.6) + .26 + .55 * B2) * off * smooth(seg(z, 0, .03)) : 0, {r: .5 * o.big, wi: .5, wo: (i ? 1.15 : 2.3) * (.25 + .75 * blast(max(0, z), 9)) * (1 + .35 * B2), hot: .85 + .45 * exp(-max(0, z) * 4) + .3 * B2});
      o.glow.set(z > 0 ? (.80 * exp(-z * 1.8) + .26 + .4 * B2) * off : i ? (y > 0 ? .55 * smooth(seg(y, 0, .06)) * exp(-y * 1.6) : 0) : .75 * smooth(seg(t, 0, .2)) * (1 - .6 * smooth(seg(t, GO, GO + .4)))); const au = z > 0 ? (1.75 * smooth(seg(z, 0, .06)) * exp(-max(0, z - .15) * 1.6) + .9 * B2) * off : i ? (y > 0 ? .35 * exp(-y * 3) : 0) : .5 * smooth(seg(t, .05, GO)) * exp(-max(0, t - GO) * 4); o.aura.on = au > .003; o.aura.set(o.q.x, o.q.y - 34 * o.big, 250 * K * o.big, 372 * K * o.big); o.aura.u.k = au; }
    const fl = (o, a) => { const z = t - o.t; return z > 0 ? .9 * exp(-z * 5) + (b2 > 0 ? .5 * exp(-b2 * 6) : 0) : a; }; A.flash = fl(all[0], .35 * smooth(seg(t, .05, GO)) * exp(-max(0, t - GO) * 6)); if (!given.length) B.flash = fl(all[1], 0); else given.forEach((_, i) => { const a = s.actor['CDEF'[i]]; if (a) a.flash = fl(all[i + 1], 0); });
  };
}

return { info, build };
};
