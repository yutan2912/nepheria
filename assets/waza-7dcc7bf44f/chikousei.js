// 試す/enshutsu/utsusu.mjs が、VFX支部の「遅効性返報術」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, ground, stand} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {lamps} = yobu("部品_灯");
const {aura, gather, trail} = yobu("部品_体");
const {stream} = yobu("部品_水光");
const {rift, swell} = yobu("部品_居合");
const {dimple} = yobu("部品_膜");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.1, HIT: .34, HITS: [.34, .74], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor, T = 術.ally(s), pal = PAL.付与, hot = PAL.狙い; A.cell(5.5, 8.5); T.cell(9.5, 8.5); if (T !== C) C.cell(13.2, 6.0); D.cell(13.6, 10.8);
  const GO = .08, HIT = .34, CR = .74, SINK = 1.05, END = 2.1, K = T.k, U = [...T.cellAt], f0 = atan2(U[1] - A.cellAt[1], U[0] - A.cellAt[0]) - .16, c0 = cos(f0), q0 = sin(f0), at = m => { const o = stand(U[0] + c0 * m, U[1] + q0 * m); return [o.x, o.y]; }, N = at(.86), F = at(5.4), l = hypot(F[0] - N[0], F[1] - N[1]), e = [(F[0] - N[0]) / l, (F[1] - N[1]) / l], n = [-e[1], e[0]], X = m => [mix(N[0], F[0], m), mix(N[1], F[1], m)];
  const give = stream(s, {pal, seed: 1, n: 8}), bolt = rift(s, {pal: hot, seed: 2, half: 120 * K}), seal = dimple(s, {pal, hot, seed: 3}), seal2 = dimple(s, {pal, hot, seed: 4}), lit = 術.pool(s, {cell: U, R: 2.3, pal, seed: 5, dark: .25}), au = aura(s, T, pal), fl = swell(s, {pal: hot, seed: 6, st: 1}), stopg = 術.warpGrid(s, {cell: U, R: 2.9, pal, edge: pal.core, seed: 7});
  gather(s, A, {pal, seed: 10, n: 90, T1: GO + .03, R: 1.1}); trail(s, {pal, seed: 11, n: 50, from: () => A.at, to: () => T.at, T0: GO, T1: GO + .14, w: 24});
  lamps(s, 1, 12, () => t => { const q = t - HIT; return q >= 0 && q < .3 ? {x: N[0], y: N[1], size: 250 * K, stretch: 1, spin: 0, hot: 1.25, gain: 1.4 * exp(-q * 11)} : null; }, {pal});
  火.motes(s, 420, 13, r => { const m = .30 + .46 * r(), o = (r() - .5) * 26, t0 = CR + .16 * (.76 - m) + .05 * r(), q0 = .45 + .55 * r(), z = 2.4 + 4.4 * r() ** 2, dr = (r() - .5) * 46, g = 70 + 90 * r(), x0 = 14 * r(); return t => { const j = (t - t0) / q0; if (j <= 0 || j >= 1) return null; const [x, y] = X(m); return {x: x + n[0] * o * K + (dr * easeOut(j) + e[0] * x0 * j) * K, y: y + n[1] * o * K + g * j * j * K, size: z * (1 - .3 * j), stretch: 1.2, hot: 1.0 - .75 * j, gain: 2.0 * (1 - j)}; }; }, {pal: hot});
  lamps(s, 1, 14, () => t => { if (t < CR + .10 || t > END - .05) return null; const k = smooth(seg(t, CR + .16, SINK)), p = [mix(N[0], T.at[0], k), mix(N[1], T.at[1] + 6 * K, k)], b = .52 + .48 * max(exp(-(((t - 1.28) / .11) ** 2)), exp(-(((t - 1.68) / .12) ** 2)), 1 - smooth(seg(t, SINK, SINK + .15))); return {x: p[0], y: p[1], size: (130 - 20 * k) * K, stretch: 1, spin: 0, hot: .95 + .3 * b, gain: 1.45 * b * smooth(seg(t, CR + .10, CR + .2)) * (1 - smooth(seg(t, END - .35, END - .06)))}; }, {pal: hot});
  return t => {
    const q = t - HIT, Q = max(0, q), cr = t - CR, off = 1 - smooth(seg(t, END - .5, END - .05)), hit = q > 0 ? exp(-q * 5) : 0, sk = smooth(seg(t, SINK - .06, SINK)) * exp(-max(0, t - SINK) * 6);
    s.dim(.32 * smooth(seg(t, .02, .24)) * (1 - smooth(seg(t, 1.05, 1.7))), T.at, 310 * K); A.flash = .5 * smooth(seg(t, 0, GO)) * exp(-max(0, t - GO) * 8);
    give.draw(t, t > GO - .02 && t < .55 ? {a: A.at, b: T.at, go: seg(t, GO - .02, .24), tl: seg(t, .18, .48), w: 30 * K, k: 1, heat: 1.25} : null);
    const hd = seg(t, HIT - .08, HIT), sh = q > 0 && cr < 0 ? 2.6 * sin(t * 190) * (.4 + .6 * exp(-q * 5)) : 0, a0 = [N[0] + n[0] * sh, N[1] + n[1] * sh];
    const inn = smooth(seg(cr, .02, .20)), tail = q < 0 ? 1 - max(0, hd - .55) / 1 : mix(.76, .30, smooth(seg(cr, 0, .14)) ), tip = q < 0 ? 1 - hd : 0, far = X(mix(tail, .0, inn)); bolt.draw(hd > 0 && cr < .22 ? [{p: [q < 0 ? X(min(1, tail)) : far, q < 0 ? X(tip) : a0], op: q < 0 ? .13 : .12 * (1 - .5 * smooth(seg(q, .1, .4))), hot: q < 0 ? 1.5 : .55 + 1.0 * exp(-q * 7) + .12 * sin(t * 40), a: 1 - smooth(seg(cr, .14, .22)), x: 1}] : []);
    seal.set({at: N, dir: e, r: 150 * K, k: q > 0 ? 1.3 * (1 - smooth(seg(cr, .05, .35))) : 0, rr: .10 + 1.05 * blast(Q, 5), dk: .9, heat: 1.1 * exp(-Q * 7)}); seal2.set({at: N, dir: e, r: 185 * K, k: q > .16 ? 1.0 * (1 - smooth(seg(cr, .05, .40))) : 0, rr: 1.15 * blast(max(0, q - .16), 3.4), dk: .2, heat: 0});
    fl.draw(hd > 0 && cr < .5 ? [{p: [ground(U[0] + c0 * .2, U[1] + q0 * .2), ground(U[0] + c0 * 5.2, U[1] + q0 * 5.2)], w: 170 * K, a: .7 * (q < 0 ? hd : .45 + .55 * exp(-q * 5)) * (1 - smooth(seg(cr, 0, .5))), heat: .7}] : []);
    stopg.set({k: q > 0 ? (.5 + .5 * exp(-q * 4)) * (1 - smooth(seg(cr, .1, .6))) : 0, amt: q > 0 ? .20 * exp(-q * 5) : 0, tw: 0, sz: .5, in_: .2, rg: q > 0 ? 2.8 * blast(q, 4.5) : -1, rk: q > 0 ? exp(-q * 3.5) : 0}); lit.set((.35 * smooth(seg(t, .18, .30)) + .7 * hit + .5 * sk) * off); au.set((.55 * smooth(seg(t, .18, .30)) * (1 - .4 * smooth(seg(t, 1.1, 1.5))) + .6 * hit + .7 * sk) * off, 236, 264); T.flash = max(.35 * hit, .6 * sk);
  };
}

return { info, build };
};
