// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_体」から作った。ここは直さない
export default (yobu) => {
const {ground, mix, blast} = yobu("舞台");
const 火 = yobu("部品_火煙");
const {palU} = yobu("部品_流");
const {AURA} = yobu("部品_脈");
const {sin, cos, PI, min, sqrt} = Math, TAU = PI * 2;
const aura = (s, who, pal) => { const m = s.quad({size: 10, layer: 'floor', frag: AURA, u: {k: 0, ...palU(pal)}}); return {set(k, w = 232, h = 268) { m.on = k > .003; if (m.on) { m.set(who.at[0], who.at[1] - 4, w * who.k, h * who.k); m.u.k = k; } }}; };
const gather = (s, who, {pal, seed, n = 90, T0 = 0, T1 = .2, R = 1.3, h = 50, gain = 2}) => 火.motes(s, n, seed, r => { const a = r() * TAU, d = .5 + R * r(), t1 = T0 + .06 + (T1 - T0 - .06) * r(), l = .13 + .08 * r(), z = 3 + 5 * r() ** 2, hh = 70 * r(); return t => { const j = (t - t1 + l) / l; if (j <= 0 || j >= 1) return null; const k = 1 - j * j, [x, y] = ground(who.cellAt[0] + cos(a) * d * k, who.cellAt[1] + sin(a) * d * k); return {x, y: y - hh * k - h * (1 - k), size: z, stretch: 1.9, hot: .6 + .45 * j, gain: gain * min(1, j * 4)}; }; }, {pal});
const risers = (s, cell, {pal, seed, n = 140, T, span = .6, R = .6, h = 150, l0 = .5}) => 火.motes(s, n, seed, r => { const a = r() * TAU, d = .1 + R * sqrt(r()), t0 = T + span * r() ** 1.3, l = l0 + .5 * r(), hh = h * (.4 + .8 * r()), z = 3 + 6 * r() ** 2, f = r() * TAU, [x, y] = ground(cell[0] + cos(a) * d, cell[1] + sin(a) * d); return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; return {x: x + 6 * sin(j * 4 + f), y: y - hh * (1 - (1 - j) ** 1.6), size: z * (1 - .4 * j), stretch: 1.4, hot: 1 - .6 * j, gain: 2 * min(1, j * 8) * (1 - j)}; }; }, {pal});
const trail = (s, {pal, seed, n = 60, from, to, T0, T1, w = 26}) => 火.motes(s, n, seed, r => { const m = .08 + .88 * r(), t0 = mix(T0, T1, m) + .03 * r(), l = .3 + .4 * r(), z = 2.5 + 5 * r() ** 2, o = w * 2 * (r() - .5), g = 14 + 20 * r(); return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const a = from(), b = to(); return {x: mix(a[0], b[0], m) + (b[0] > a[0] ? 1 : -1) * 16 * blast(q, 5), y: mix(a[1], b[1], m) + o - g * j, size: z * (1 - .4 * j), stretch: 1.5, hot: .95 - .5 * j, gain: 1.9 * (1 - j)}; }; }, {pal});

return { aura, gather, risers, trail };
};
