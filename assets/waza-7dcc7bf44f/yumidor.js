// 試す/enshutsu/utsusu.mjs が、VFX支部の「ユミドール」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, rng, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs} = Math, TAU = PI * 2;
const info = {sec: 2.9, HIT: 1.45, light: .75, bloom: .28};
function build(s) {
  const {A, B, C, D} = s.actor, HIT = 1.45, END = 2.9; A.cell(8.5, 8.5); B.cell(5, 11.5); C.cell(12.5, 7.5); D.cell(13.5, 4.5);
  const [U, V] = A.cellAt, F = A.foot, X = () => [A.at[0], A.at[1] - 4], on = (a, d) => ground(U + cos(a) * d, V + sin(a) * d), blue = 術.pool(s, {cell: [U, V], R: 2.0, pal: PAL.MP, dark: .25, seed: 2}), warm = 術.pool(s, {cell: [U, V], R: 1.1, seed: 3});
  const path = (w, far, h, k) => { const [x0, y0] = X(), a = w + 2.6 * (1 - k); return [x0 + cos(a) * far * k * (.55 + .45 * k), y0 + sin(a) * far * .42 * k - h * k ** .8]; };
  const reach = (t, t0, t1) => t < t0 ? easeOut(seg(t, t0 - .55, t0)) : 1 - seg(t, t0, t1) ** 2.2;
  for (const [n, seed, L, op] of [[104, 4, PAL.MP.mid, .66], [46, 5, PAL.MP.core, .5]]) 術.around(s, n, seed, r => { const w = r() * TAU, far = 80 + 100 * r(), h = 70 + 170 * r(), t0 = .55 + .32 * r(), t1 = HIT - .22 * r() * r(), z = 74 + 74 * r(); return t => { if (t <= t0 - .55 || t >= t1) return null; const k = reach(t, t0, t1), b = t > t0 ? 1 - k : 0, [x, y] = path(w + .9 * b * b, far, h, k); return {x, y, size: z * (.30 + .75 * k), life: min(1, (t - t0 + .55) * 5) * min(1, k * 5) * .95, front: false, lit: X(), shine: .5 + 3.4 * b ** 1.3, hot: 2.4 * b ** 2.4}; }; }, {op, light: L});
  const vl = 火.veil(s, {tint: PAL.MP.mid, k: 1.35, seed: 5, max: 2200}), vb = 火.veil(s, {tint: PAL.MP.mid, k: 1.35, seed: 6, max: 2200, layer: 'floor'});
  const orb = Array.from({length: 6}, (_, i) => ({w: i / 6 * TAU + .5, far: 180 + 26 * (i % 3), h: 90 + 80 * ((i * 5) % 6) / 5, t0: .62 + .055 * i, t1: 1.02 + .082 * i})), tail = 火.trail(s, {pal: PAL.MP, seed: 7});
  火.motes(s, 6, 8, (r, i) => { const o = orb[i]; return t => { if (t <= o.t0 || t >= o.t1) return null; const k = 1 - seg(t, o.t0, o.t1) ** 2, [x, y] = path(o.w + 1.4 * (1 - k), o.far, o.h, k); return {x, y, size: 24 * min(1, (t - o.t0) * 6), stretch: 1.6, hot: .95, gain: 1.5}; }; }, {pal: PAL.MP});
  火.motes(s, 240, 9, r => { const w = r() * TAU, far = 110 + 190 * r(), h = 180 * r(), t0 = .5 + .6 * r(), l = .32 + .3 * r(), z = 3 + 6 * r() ** 2; return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1 || t > HIT) return null; const [x, y] = path(w + 1.2 * j * j, far, h, 1 - j ** 1.8); return {x, y, size: z, stretch: 1.6, hot: .5 + .6 * j, gain: 2.1 * min(1, j * 4)}; }; }, {pal: PAL.MP});
  const R = rng(10), rim = Array.from({length: 18}, (_, i) => { const a = i / 18 * TAU + .3 * R(), z = .75 + .5 * R(), f = sin(a) > .15; return {f, y: sin(a), o: {at: t => on(a, .40 + .55 * blast(t - HIT, 5)), T0: HIT + .02 * R(), T1: HIT + .55 + .35 * R(), h: (f ? 72 : 190) * z, w: 104, grow: .08, hot: .95, k: .95, fade: .42}}; }).sort((p, q) => p.y - q.y);
  火.flames(s, rim.filter(x => !x.f).map(x => x.o), {seed: 11, pal: PAL.MP, cover: .35}); 火.flames(s, rim.filter(x => x.f).map(x => x.o), {seed: 12, pal: PAL.MP, layer: 'front', cover: .25});
  火.motes(s, 170, 13, r => { const a = r() * TAU, v = 60 + 210 * r() ** 1.2, up = 80 + 260 * r(), l = .35 + .6 * r(), z = 3 + 7 * r() ** 2; return t => { const q = t - HIT, j = q / l; if (j <= 0 || j >= 1) return null; const [x, y] = on(a, .3); return {x: x + cos(a) * v * blast(q, 6), y: y + sin(a) * v * .5 * blast(q, 6) - up * blast(q, 3), size: z * (1 - .4 * j), stretch: 2, hot: 1.1 - .6 * j, gain: 2.2 * (1 - j)}; }; }, {pal: PAL.MP});
  火.sparksUp(s, {at: () => F, n: 130, r: 70, T: HIT, dur: 1.0, h: 280, life: .9, size: 8, seed: 14, pal: PAL.MP});
  火.puffs(s, 26, 15, (r, i) => { const m = i % 2 ? 1 : -1, l = .7 + .5 * r(), z = 56 + 54 * r(), v = 90 + 130 * r(), t0 = HIT + .22 + .28 * r(); return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const [x, y] = X(), e = easeOut(j); return {x: x + m * (30 + v * e), y: y + 10 - 60 * e * e + (r.length + (i % 5) * 6 - 12), size: z * (.35 + 1.0 * e), life: (1 - j) ** .9 * .85, lit: [x, y], shine: 1.8 * (1 - j) ** 2, hot: .3}; }; }, {op: .5, light: PAL.MP.mid});
  return t => {
    const q = t - HIT, back = seg(t, .60, HIT), Fs = [], Bs = [];
    for (let i = 0; i < 8; i++) { const w = i / 8 * TAU + .3, k1 = t < .6 ? easeOut(seg(t, .03 * i, .60)) : 1, lo = 0, hi = k1 * (1 - back ** 2.4 * .98), n = 26; if (q > 0 || hi < .05) continue; const far = 130 + 60 * (i % 3), h = 130 + 100 * ((i * 3) % 8) / 7, pts = Array.from({length: n + 1}, (_, m) => path(w + 1.6 * back * back, far, h, mix(lo, hi, m / n))); (i % 4 === 1 ? Fs : Bs).push({p: pts, w: 92, a: x => (i % 4 === 1 ? .5 : .9) * min(1, t * 5) * (1 - .4 * x), id: i / 8, tint: x => (1 - x) ** .8 * smooth(seg(t, .45, .8)), dark: .55}); }
    vl.draw(Fs); vb.draw(Bs);
    tail.draw(orb.filter(o => t > o.t0 && t < o.t1 + .06).map(o => { const k = seg(t, o.t0, o.t1), e = 1 - seg(t, o.t1, o.t1 + .06), lo = max(0, k - .36); return {p: Array.from({length: 19}, (_, i) => { const m = 1 - mix(lo, k, i / 18) ** 2; return path(o.w + 1.4 * (1 - m), o.far, o.h, m); }), w: x => 5 + 34 * x, c: x => [.35 + .8 * x, x ** .8 * e, 0, 0]}; }));
    let hit = 0; for (const o of orb) hit += exp(-max(0, t - o.t1) * 14) * (t > o.t1); warm.set(.5 * smooth(seg(t, .02, .2)) * (1 - smooth(seg(t, .6, 1.1))));
    const r2 = q - .24; blue.set((.35 * back + .25 * min(1.5, hit) + (q > 0 ? .85 * exp(-q * 1.8) : 0)) * (1 - smooth(seg(t, END - .6, END))), r2 > 0 ? .1 + 1.0 * blast(r2, 4) : .1 + 1.0 * blast(q, 5), r2 > 0 ? 1.1 * exp(-r2 * 4) : q > 0 ? 1.3 * exp(-q * 5) : 0);
    A.flash = min(.8, .22 * hit + (q > 0 ? .8 * exp(-q * 7) : 0)); A.turn(1 + .05 * smooth(back) * (q < 0) + .08 * exp(-max(0, q) * 7) * (q > 0)); A.px(0, q > 0 ? -5 * exp(-q * 5) : -5 * back);
    s.dim(.12 * smooth(seg(t, .3, .9)) * (1 - smooth(seg(t, 1.9, 2.7))), F, 760);
  };
}

return { info, build };
};
