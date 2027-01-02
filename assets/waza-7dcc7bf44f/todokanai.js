// 試す/enshutsu/utsusu.mjs が、VFX支部の「その刃は届かない」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {ghost} = yobu("部品_残像");
const {lamps} = yobu("部品_灯");
const {aura, gather} = yobu("部品_体");
const {rift, swell} = yobu("部品_居合");
const {dimple} = yobu("部品_膜");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.0, HIT: .54, stops: [[.575, .14]], light: .85, bloom: .32};
function build(s) {
  const {A, B} = s.actor, pal = PAL.鉄, hot = PAL.狙い; A.cell(8.5, 8.5); 術.crowd(s, {C: [13.0, 6.6], D: [13.2, 10.8]}); B.cell(5.2, 5.8);
  const P = [...A.cellAt], g = ground(...P), o0 = [...A.at], K = A.k, HIT = .54, END = 2.0, u = (() => { const v = [620, 205], l = hypot(...v); return [v[0] / l, v[1] / l]; })(), n = [-u[1], u[0]], hx = o0[0] + u[0] * 92 * K, hy = o0[1] + u[1] * 92 * K, far = [hx + u[0] * 600 * K, hy + u[1] * 600 * K];
  const skin = dimple(s, {pal, hot, seed: 2}), skin2 = dimple(s, {pal, hot, seed: 5}), jab = rift(s, {pal: hot, seed: 3, half: 150 * K}), burn = swell(s, {pal: hot, seed: 9, st: 1}), grid = 術.warpGrid(s, {cell: P, R: 3.2, pal, edge: pal.core, seed: 10}), au = aura(s, A, pal), lit = 術.pool(s, {cell: P, R: 2.4, pal, seed: 4, dark: .35}), suck = 流.rays(s, {cell: P, R: 2.7, pal, seed: 5, fall: 1, bend: .06, hot: 1}), rim = ghost(s, {who: A, pal, edge: pal.core, rim: 1, seed: 6, nb: 1});
  lamps(s, 1, 7, () => t => { const q = t - HIT; if (q < 0 || q > .7) return null; const k = 30 * blast(q, 5) * K; return {x: hx - u[0] * k, y: hy - u[1] * k, size: 250 * K * (1 - .5 * seg(q, 0, .7)), stretch: 1, spin: 0, hot: 1.3, gain: 1.5 * exp(-q * 6)}; }, {pal: hot});
  火.motes(s, 340, 11, r => { const sd = r() < .5 ? -1 : 1, v0 = 40 + 270 * r() ** 1.3, back = 18 + 95 * r(), l = .40 + .6 * r(), t0 = HIT + .17 * r() ** 1.7, z = 2.8 + 6.2 * r() ** 2, fall = 30 + 120 * r(), w = (r() - .5) * 24; return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const k = v0 * blast(q, 7), b = -back * (k / 150) ** 2 * .5 + w; return {x: hx + (n[0] * sd * k + u[0] * b) * K, y: hy + (n[1] * sd * k + u[1] * b + fall * j * j) * K, size: z, stretch: 2.3, hot: 1.15 - .8 * j, gain: 2.2 * (1 - j)}; }; }, {pal: hot});
  gather(s, A, {pal, seed: 12, n: 170, T1: .32, R: 1.8, h: 46});
  return t => {
    const q = t - HIT, Q = max(0, q), c = smooth(seg(t, .04, .34)), off = 1 - smooth(seg(t, END - .6, END - .06)), hit = q > 0 ? exp(-q * 4) : 0, set = t > .32 ? exp(-(t - .32) * 8) : 0;
    s.dim(.32 * smooth(seg(t, .04, .40)) * (1 - smooth(seg(t, HIT + .45, HIT + 1.15))), [o0[0] + u[0] * 70 * K, o0[1]], 310 * K);
    suck.set(t < .42 ? .95 * smooth(seg(t, 0, .1)) * (1 - smooth(seg(t, .26, .42))) : 0, {go: mix(2.6, 1.0, c), flow: 2 * t + 14 * t * t, core: .6 * c, hole: -1});
    const go = seg(t, HIT - .07, HIT), sink = 34 * blast(Q, 5) * K, sh = q > 0 ? 3.4 * exp(-q * 5) * sin(t * 210) : 0, tip = [hx - u[0] * sink + n[0] * sh, hy - u[1] * sink + n[1] * sh], tl = q < 0 ? max(0, go - .6) : mix(.34, .96, smooth(seg(q, .04, .56))), pt = m => [mix(far[0], tip[0], m), mix(far[1], tip[1], m)];
    jab.draw(go > 0 && q < .66 ? [{p: [pt(tl), pt(max(.05, go))], op: q < 0 ? .12 : .12 + .13 * blast(q, 20) * (1 - smooth(seg(q, .12, .5))), hot: q < 0 ? 1.5 : 1.7 - 1.3 * smooth(seg(q, .08, .45)), a: 1 - smooth(seg(q, .24, .44)), x: 2}] : []);
    skin.set({at: tip, dir: u, r: 178 * K, k: q > 0 ? 1.45 * (1 - smooth(seg(q, .5, .95))) : 0, rr: .10 + 1.1 * blast(Q, 4.6), dk: 1, heat: 1.5 * exp(-Q * 5)}); skin2.set({at: [hx - u[0] * 16 * K, hy - u[1] * 16 * K], dir: u, r: 220 * K, k: q > .12 ? 1.15 * (1 - smooth(seg(q, .55, 1.0))) : 0, rr: 1.2 * blast(max(0, q - .12), 3.2), dk: .25, heat: 0});
    burn.draw(q > 0 && q < .8 ? [{p: [ground(...P), [g[0] + u[0] * 430 * K, g[1] + u[1] * 430 * K]], w: 200 * K, a: .7 * exp(-q * 4.5), heat: .5 + .4 * exp(-q * 9)}] : []);
    grid.set({k: q > 0 ? 1.1 * exp(-q * 2.4) * off : .6 * c, amt: q > 0 ? .30 * exp(-q * 4) : -.12 * c, tw: 0, sz: .5, in_: .2, rg: q > 0 ? 3.1 * blast(q, 3.4) : -1, rk: q > 0 ? 1.2 * exp(-q * 2.6) : 0}); lit.set((.45 * c + .5 * set + .9 * hit) * off); au.set((.75 * c + .8 * set + .8 * hit) * off, 240, 270); rim.set(A.at, K, {k: (.95 * c + .8 * set + .7 * hit) * off, op: 1, sl: 0});
    A.px(q > 0 ? -u[0] * 8 * exp(-q * 5) * smooth(seg(q, 0, .05)) * K : 0, q > 0 ? -u[1] * 8 * exp(-q * 5) * K : 0); A.flash = .1 * c * (q < 0 ? 1 : 0) + .55 * set + .25 * hit;
  };
}

return { info, build };
};
