// 試す/enshutsu/utsusu.mjs が、VFX支部の「返礼」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, ground, stand} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {ghost} = yobu("部品_残像");
const {lamps} = yobu("部品_灯");
const {aura, gather, trail} = yobu("部品_体");
const {stream} = yobu("部品_水光");
const {rift, swell} = yobu("部品_居合");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.0, HIT: .34, HITS: [.34, .84], stops: [[.85, .11]], light: .85, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor, T = 術.ally(s), pal = PAL.付与, hot = PAL.狙い; A.cell(5.5, 8.5); T.cell(9.5, 8.5); if (T !== C) C.cell(13.2, 6.6); D.cell(13.6, 10.6);
  const GO = .20, self = hypot(T.at[0] - A.at[0], T.at[1] - A.at[1]) < 30, ARR = GO + (self ? .07 : .13), IN = .84, OUT = .86, END = 2.0, K = T.k, U = [...T.cellAt], f0 = (self ? 0 : atan2(U[1] - A.cellAt[1], U[0] - A.cellAt[0])) - .14, c0 = cos(f0), q0 = sin(f0), at = r => { const o = stand(U[0] + c0 * r, U[1] + q0 * r); return [o.x, o.y]; }, gr = r => ground(U[0] + c0 * r, U[1] + q0 * r), N = at(.30), F = at(5.4), e = (() => { const l = hypot(F[0] - N[0], F[1] - N[1]); return [(F[0] - N[0]) / l, (F[1] - N[1]) / l]; })();
  const give = stream(s, {pal, seed: 1, n: 9}), inn = rift(s, {pal: hot, seed: 2, half: 90 * K}), out = rift(s, {pal, seed: 3, half: 170 * K}), fl = swell(s, {pal, seed: 4, st: 1}), hand = 術.pool(s, {cell: () => A.cellAt, R: 1.2, pal, seed: 5, dark: .2}), lit = 術.pool(s, {cell: () => T.cellAt, R: 2.3, pal, seed: 6, dark: .25}), au = aura(s, T, pal), rim = ghost(s, {who: T, pal, edge: pal.core, rim: 1, seed: 7, nb: 1}), pull = 流.rays(s, {cell: U, R: 2.7, pal, seed: 8, fall: .9, bend: .05, hot: 1.1}), grid = 術.warpGrid(s, {cell: U, R: 3.2, pal, edge: pal.core, seed: 9});
  gather(s, A, {pal, seed: 10, n: 110, T1: GO}); if (!self) trail(s, {pal, seed: 11, n: 70, from: () => A.at, to: () => T.at, T0: GO, T1: ARR}); gather(s, T, {pal, seed: 12, n: 150, T0: ARR, T1: ARR + .34, R: 2.0, h: 46});
  lamps(s, 2, 13, (r, i) => t => { const q = t - [IN, OUT + .01][i]; if (q < 0 || q > .26) return null; return {x: N[0], y: N[1], size: (i ? 270 : 150) * K, stretch: 1, spin: 0, hot: 1.3, gain: 1.5 * exp(-q * (i ? 11 : 20))}; }, {pal});
  火.motes(s, 260, 14, r => { const a = (r() - .5) * .9, v = (60 + 560 * r() ** 1.4), l = .20 + .45 * r(), z = 2.8 + 6.5 * r() ** 2, g = 50 * r(), th = atan2(e[1], e[0]) + a; return t => { const q = t - OUT, j = q / l; if (j <= 0 || j >= 1) return null; const k = (12 + v * blast(q, 5.5)) * K; return {x: N[0] + cos(th) * k, y: N[1] + sin(th) * k * .85 + g * j * j, size: z, stretch: 2.5, hot: 1.15 - .6 * j, gain: 2.3 * (1 - j)}; }; }, {pal});
  return t => {
    const a = t - ARR, on = smooth(seg(t, ARR, ARR + .30)), off = 1 - smooth(seg(t, END - .6, END - .05)), q = t - OUT, Q = max(0, q), b = q > 0 ? exp(-q * 5) : 0, got = a > 0 ? exp(-a * 7) : 0, w = smooth(seg(a, 0, .30));
    s.dim((.38 * smooth(seg(t, .05, .45)) - .20 * b * (q > 0 ? 1 : 0)) * (1 - smooth(seg(t, OUT + .25, OUT + .9))), T.at, 320 * K);
    hand.set(1.1 * smooth(seg(t, 0, .14)) * exp(-max(0, t - GO) * 8)); A.flash = .5 * smooth(seg(t, 0, .15)) * exp(-max(0, t - GO) * 8);
    give.draw(t, !self && t > GO - .02 && a < .34 ? {a: A.at, b: T.at, go: seg(t, GO - .02, ARR + .02), tl: seg(t, GO + .12, ARR + .28), w: 34 * K, k: 1, heat: 1.3} : null);
    pull.set(a > 0 && a < .42 ? .85 * smooth(seg(a, 0, .05)) * (1 - smooth(seg(a, .30, .42))) : 0, {go: mix(2.6, 1.0, w), flow: 2 * a + 14 * a * a, core: .7 * w, hole: -1}); grid.set({k: a > 0 ? (q < 0 ? .55 * w : .55 + .6 * b) * off : 0, amt: q < 0 ? -.28 * w : .24 * b, tw: 0, sz: .6, in_: .2, rg: q > 0 ? 3.1 * blast(q, 4.5) : -1, rk: q > 0 ? 1.1 * exp(-q * 3.5) : 0});
    const y = t - IN, hd = seg(t, IN - .07, IN); inn.draw(hd > 0 && q < .02 ? [{p: [at(mix(5.4, .30, max(0, hd - .62))), at(mix(5.4, .30, hd))], op: .10, hot: 1.5, a: 1, x: 1}] : []);
    const o = q > -F1 * .5 ? .46 * blast(Q + F1, 52) * (1 - smooth(seg(q, .06, .34)) ** 1.2) : 0; out.draw(q > -F1 * .5 && q < .62 ? [{p: [at(.20 + 3.6 * smooth(seg(q, .14, .58))), at(mix(2.4, 6.6, min(1, (Q + F1) / .034)))], op: o, hot: mix(1.7, .25, smooth(seg(q, .05, .20))), a: 1 - smooth(seg(q, .32, .60)), x: 2}] : []);
    fl.draw(q > 0 && q < 1 ? [{p: [gr(-.9), gr(7.2)], w: 290 * K, a: .78 * exp(-q * 3.6), heat: .78 + .6 * exp(-q * 9)}] : hd > 0 && q <= 0 ? [] : []);
    const j = q > 0 ? exp(-q * 10) * 15 : y > 0 ? 7 : 0; T.px(-e[0] * j * K, -e[1] * j * K); T.flash = min(.97, .75 * got + (y > 0 && q <= 0 ? .9 : 0) + 1.0 * exp(-Q * 8) * (q > 0 ? 1 : 0)); lit.set(((.30 + .5 * got) * (a > 0 ? 1 : 0) + .8 * b) * off); au.set((.75 * on + .7 * got + 1.1 * b) * off, 236, 268); rim.set(T.at, K, {k: (1.0 + .9 * b) * on * off, op: 1, sl: 0});
  };
}

return { info, build };
};
