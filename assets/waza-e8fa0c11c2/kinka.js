// 試す/enshutsu/utsusu.mjs が、VFX支部の「金貨の雨」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, rng, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {coins, dome} = yobu("部品_金");
const {tempo} = yobu("部品_間");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt} = Math, TAU = PI * 2;
const info = {sec: 2.2, HIT: 1.08, light: .8, bloom: .28};
function act(s) {
  const {A, B, C, D} = s.actor, T = 術.ally(s); A.cell(5.5, 8.5); T.cell(10.5, 8.5); if (T !== C) C.cell(13.6, 6.4); D.cell(14.2, 10.6);
  const pal = PAL.付与, [U, V] = T.cellAt, K = T.k, O = ground(U, V), GO = .14, FULL = .84, HIT = .90, END = 1.85, self = hypot(T.at[0] - A.at[0], T.at[1] - A.at[1]) < 30, RX = 86 * K, RY = 92 * K, CX = T.at[0], CY = T.at[1] - 2 * K;
  const floor = 術.pool(s, {cell: [U, V], R: 1.9, pal, seed: 2, dark: .25}), hand = 術.pool(s, {cell: () => A.cellAt, R: 1.0, pal, seed: 3, dark: .2});
  if (!self) 火.motes(s, 60, 4, r => { const a = r() * TAU, d = .4 + .7 * r(), t1 = .05 + .11 * r(), l = .12 + .05 * r(), z = 3 + 5 * r() ** 2, h = 70 * r(); return t => { const j = (t - t1 + l) / l; if (j <= 0 || j >= 1) return null; const k = d * (1 - j * j), [x, y] = ground(A.cellAt[0] + cos(a) * k, A.cellAt[1] + sin(a) * k); return {x, y: y - mix(h, 46, j), size: z, stretch: 1.8, hot: .6 + .4 * j, gain: 2 * min(1, j * 4)}; }; }, {pal});
  const N = 190, R = rng(31), L = Array.from({length: N}, (_, i) => { const y = .05 + .93 * R() ** .8, a = R() * TAU, r = sqrt(1 - y * y), n = [cos(a) * r, y, sin(a) * r], k = i / N; return {n, x: CX + n[0] * RX, y: CY - y * RY, tl: GO + .12 + (FULL - GO - .12) * (k * .92 + .08 * R()), sp: 1650 + 800 * R(), z: (8 + 7 * R() ** 1.5) * K, w: 16 + 15 * R(), ph: R() * TAU, tilt: (R() - .5) * .5, fr: n[2] > -.05}; });
  const skin = dome(s, {pal, seed: 5, hits: L.filter(o => o.fr).slice(0, 96).map(o => [...o.n, o.tl])});
  for (const layer of ['floor', 'front']) coins(s, N, 7, (r, i) => { const o = L[i]; if (o.fr !== (layer === 'front')) return () => null; return t => { const q = t - o.tl; if (q < -.27 || q > .02) return null; return {x: o.x, y: o.y + min(0, q) * o.sp, size: o.z, c: cos(o.ph + t * o.w), hot: 1.05, a: smooth(seg(q, -.27, -.20)), tilt: o.tilt}; }; }, {layer, pal});
  const M = Array.from({length: 64}, () => { const a = R() * TAU, d = .95 + .65 * sqrt(R()), [x, y] = ground(U + cos(a) * d, V + sin(a) * d * .9); return {x, y, tl: GO + .14 + .60 * R(), sp: 1650 + 800 * R(), z: (7 + 6 * R()) * K, w: 14 + 12 * R(), ph: R() * TAU}; });
  coins(s, M.length, 8, (r, i) => { const o = M[i]; return t => { const q = t - o.tl; if (q < -.27 || q > .01) return null; return {x: o.x, y: o.y + q * o.sp, size: o.z, c: cos(o.ph + t * o.w), hot: 1, a: smooth(seg(q, -.27, -.20))}; }; }, {layer: 'floor', pal});
  火.motes(s, 190, 11, (r, i) => { const o = M[i % M.length], a = r() * TAU, v = 10 + 26 * r(), l = .16 + .2 * r(), z = 2.5 + 3.5 * r(); return t => { const q = t - o.tl, j = q / l; if (j <= 0 || j >= 1) return null; return {x: o.x + cos(a) * v * blast(q, 9), y: o.y + sin(a) * v * .6 * blast(q, 9), size: z, stretch: 1.6, hot: 1 - .5 * j, gain: 1.8 * (1 - j)}; }; }, {pal, layer: 'floor'});
  火.motes(s, 460, 9, (r, i) => { const o = L[i % N]; if (!o.fr) return () => null; const g = .30 + .55 * r(), l = .20 + .26 * r(), z = 2.4 + 4 * r() ** 2, dx = .18 * (r() - .5); return t => { const q = t - o.tl, j = q / l; if (j <= 0 || j >= 1) return null; const y = o.n[1] - g * 1.5 * j ** 1.5, a = Math.atan2(o.n[0], max(.15, o.n[2])) + dx * j, rr = sqrt(max(0, 1 - y * y)); return {x: CX + sin(a) * rr * RX, y: CY - y * RY, size: z, stretch: 2.2, hot: 1 - .5 * j, gain: 1.9 * (1 - j)}; }; }, {pal});
  s.particles(120, 10, r => { const a = r() * TAU, d = .78 * sqrt(r()), x = CX + cos(a) * d * RX * 1.1, y = CY - sqrt(1 - d * d) * RY, tl = GO + .11 + .64 * r(), sp = 2000 + 700 * r(), ln = 80 + 130 * r(); return t => { const q = t - tl; if (q < -.25 || q > 0) return null; return {x, y: y + q * sp - ln * .4, size: ln, wide: 5, spin: PI / 2, stretch: 0, gain: .55 * smooth(seg(q, -.25, -.17)), cover: .12, color: pal.mid}; }; }, {});
  return t => {
    const z = t - HIT, got = seg(t, GO + .12, FULL), off = 1 - smooth(seg(t, END - .6, END - .06));
    hand.set(self ? 0 : 1.0 * smooth(seg(t, 0, .12)) * exp(-max(0, t - .16) * 7)); A.flash = self ? 0 : .4 * smooth(seg(t, 0, .12)) * exp(-max(0, t - .16) * 9);
    floor.set((z < 0 ? .85 * smooth(got) : .25 + .95 * exp(-z * 2.6)) * off);
    skin.set(CX, CY, RX, RY, {k: off, film: z < 0 ? .62 * smooth(got) : .62 + .55 * exp(-z * 3) - .45 * smooth(seg(z, .1, .7)), lv: z < 0 ? mix(1.05, -.25, got) : -1.2, wv: z > -.05 ? 1.1 - 2.3 * easeOut(seg(z, -.05, .22)) : 2, hot: z > -.05 ? 1.3 * exp(-max(0, z - .05) * 5) : 0});
    T.flash = z > 0 ? .55 * exp(-z * 6) : .14 * got;
  };
}
const build = tempo(act, [[0,0],[0.17,0.14],[1.08,0.9],[2.2,1.85]]);

return { info, build };
};
