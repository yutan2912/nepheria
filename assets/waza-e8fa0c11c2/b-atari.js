// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_当たり」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, ground, cellPx} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {lamps} = yobu("部品_灯");
const {rift, swell} = yobu("部品_居合");
const {sin, cos, exp, min, max, atan2} = Math;
const impact = (s, {pal, cell, at, dir = [1, 0], fd = [1, 0], T, pow = 1, n = 220, spread = .5, run = 2.4, R = 2.2 + .9 * pow, seed = 1, lamp = 1, dent = .24}) => {
  const c = [...cell], K = cellPx(...c) / 97.4, th = atan2(dir[1], dir[0]), fl = run ? swell(s, {pal, seed: seed * 3 + 1, st: 1}) : null, grid = 術.warpGrid(s, {cell: c, R, pal, edge: pal.core, seed: seed * 3 + 2});
  if (lamp) lamps(s, 1, seed + 400, () => t => { const q = t - T; return q >= 0 && q < .3 ? {x: at[0], y: at[1], size: 270 * pow * lamp * K, stretch: 1, spin: 0, hot: 1.3, gain: 1.45 * exp(-q * 11)} : null; }, {pal});
  if (n) 火.motes(s, n, seed + 420, r => { const a = th + (r() + r() - 1) * spread * 1.5, v = (50 + 430 * r() ** 1.4) * (.5 + .5 * pow), l = .2 + .45 * r(), z = 2.6 + 6 * r() ** 2, m = (r() - .5) * 76, g = 54 * r(); return t => { const q = t - T, j = q / l; if (j <= 0 || j >= 1) return null; const k = v * blast(q, 5.5); return {x: at[0] + (cos(a) * k - sin(th) * m) * K, y: at[1] + (sin(a) * k * .9 + cos(th) * m + g * j * j) * K, size: z, stretch: 2.5, hot: 1.15 - .6 * j, gain: 2.2 * (1 - j)}; }; }, {pal});
  const g1 = ground(c[0] - fd[0] * 1.5, c[1] - fd[1] * 1.5), g2 = ground(c[0] + fd[0] * run, c[1] + fd[1] * run);
  return {set(t) { const q = t - T, on = q > 0; fl?.draw(on && q < 1.1 ? [{p: [g1, g2], w: 270 * K * (.6 + .4 * pow), a: min(1, .62 + .2 * pow) * exp(-q * 3.5), heat: .72 + .6 * exp(-q * 9)}] : []); grid.set({k: on ? (.6 + .4 * pow) * exp(-q * 3) : 0, amt: on ? dent * exp(-q * 6) : 0, tw: 0, sz: .6, in_: .1, rg: on ? (R - .1) * blast(q, 4.6) : -1, rk: on ? exp(-q * 3.5) : 0}); }};
};
const flight = (s, {pal, seed = 1, half = 110, layer = 'front'}) => { const m = rift(s, {pal, seed, half, layer}); return {draw(t, {a, b, T0, T1, op = .12, hot = 1.5, tail = .55, fade = .24, k = 1}) { const q = t - T0, z = t - T1; if (q < -1 / 120 || z > fade) return m.draw([]); const h = min(1, max(.05, (q + 1 / 60) / (T1 - T0))), tl = z < 0 ? max(0, h - tail) : mix(max(0, 1 - tail), .97, smooth(seg(z, 0, fade))), p = j => [mix(a[0], b[0], j), mix(a[1], b[1], j)]; m.draw([{p: [p(tl), p(h)], op: op * (z < 0 ? 1 : exp(-z * 12)), hot: z < 0 ? hot : hot * exp(-z * 8) + .2, a: k * (z < 0 ? 1 : 1 - smooth(seg(z, fade * .25, fade * .85))), x: seed}]); }}; };

return { impact, flight };
};
