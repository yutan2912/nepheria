// 試す/enshutsu/utsusu.mjs が、VFX支部の「活力回復」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, blast, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 脈 = yobu("部品_脈");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt} = Math, TAU = PI * 2;
const info = {sec: 2.1, HIT: 1.08, light: .8, bloom: .28};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(8.5, 8.5); B.cell(4.6, 10.9); C.cell(12.9, 7.4); D.cell(13.8, 4.6);
  const [U, V] = A.cellAt, F = A.foot, HIT = 1.08, END = 2.1, X = () => [A.at[0], A.at[1]];
  const v = 脈.veins(s, {cell: [U, V], body: () => A.at, pal: PAL.命, pulse: PAL.MP, seed: 4, n: 8, reach: 2.35, wide: 1.1}), far = v.far, glow = 術.pool(s, {cell: [U, V], R: 1.5, pal: PAL.命, seed: 2, dark: .25}), blue = 術.pool(s, {cell: [U, V], R: 1.6, pal: PAL.MP, seed: 3, dark: .25});
  const beat = Array.from({length: 6}, (_, i) => [.28 + .088 * i, .28 + .088 * i + .40 - .012 * i]), aura = s.quad({size: 10, layer: 'floor', frag: 脈.AURA, u: {k: 0, s1: PAL.MP.core, s2: PAL.MP.mid, s3: PAL.命.mid}});
  const list = v.all.filter(o => o.p.length > 12);
  火.motes(s, 120, 7, r => { const o = list[Math.floor(r() * list.length)], t0 = .36 + .5 * r(), l = .30 + .22 * r(), z = 3 + 5 * r() ** 2, g = (r() - .5) * .10; return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const i = (1 - j ** 1.6) * (o.p.length - 1), a = o.p[Math.floor(i)], [x, y] = ground(U + a[0] + g, V + a[1] + g); return {x, y: y - 3 - 9 * sin(j * PI), size: z, stretch: 1.5, hot: .6 + .5 * j, gain: 1.9 * min(1, j * 5)}; }; }, {pal: PAL.MP});
  for (const [pal, N, sd] of [[PAL.MP, 90, 8], [PAL.命, 60, 9]]) 火.motes(s, N, sd, r => { const a = r() * TAU, d = .18 + .42 * sqrt(r()), t0 = HIT - .05 + .55 * r() ** 1.3, l = .55 + .5 * r(), h = 90 + 190 * r(), z = 3 + 6 * r() ** 2, w = 5 + 9 * r(), f = r() * TAU; return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const [x, y] = ground(U + cos(a) * d, V + sin(a) * d); return {x: x + w * sin(j * 4 + f), y: y - h * (1 - (1 - j) ** 1.6), size: z * (1 - .4 * j), stretch: 1.4, hot: 1 - .6 * j, gain: 2 * min(1, j * 8) * (1 - j)}; }; }, {pal});
  return t => {
    const q = t - HIT, pos = beat.map(([a, b]) => t < a || t > b ? -1 : far * (1 - seg(t, a, b) ** 1.55)); let hit = 0, got = 0; for (const [, b] of beat) { hit += t > b ? exp(-(t - b) * 13) : 0; got += smooth(seg(t, b, b + .06)) / 6; }
    const w = q > 0 ? far * 1.25 * blast(q, 4.2) : -9; v.set(1 - smooth(seg(t, HIT + .72, HIT + .95)), {hole: q > .1 ? far * 1.25 * blast(q - .1, 2.6) : -1, grow: far * 1.06 * blast(t, 8), cut: far + .5, edge: 1 - seg(t, .3, .5), out: [w, q > 0 ? 1.25 * exp(-q * 2.6) : 0]}, pos); 
    glow.set((.5 * smooth(seg(t, 0, .2)) * (q < 0) + (q > 0 ? .7 * exp(-q * 2.4) : 0)) * (1 - smooth(seg(t, END - .5, END - .05))), q > 0 ? .1 + 1.3 * blast(q, 4) : .3, q > 0 ? .9 * exp(-q * 4) : 0);
    blue.set((.60 * got * (q < 0) + .34 * min(1.2, hit) * (q < 0) + (q > 0 ? .95 * exp(-q * 2.6) : 0)) * (1 - smooth(seg(t, END - .5, END - .05))));
    const au = (q < 0 ? .8 * got ** 1.3 : 1.25 * exp(-q * 1.9)) * (1 - smooth(seg(t, HIT + .5, END - .1))); aura.on = au > .003; aura.set(A.at[0], A.at[1] - 4, 230 + 60 * blast(q, 4), 250 + 70 * blast(q, 4)); aura.u.k = au;
    A.flash = min(.75, .10 * got + .16 * hit + (q > 0 ? .55 * exp(-q * 5) : 0)); A.tint = [1 - .10 * got * (q < .6), 1, 1 + .12 * got * (q < .6)];
  };
}

return { info, build };
};
