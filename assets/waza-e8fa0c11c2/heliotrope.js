// 試す/enshutsu/utsusu.mjs が、VFX支部の「ヘリオトロープ」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, foe, away} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {aura, gather} = yobu("部品_体");
const {impact} = yobu("部品_当たり");
const {cord, swoosh} = yobu("部品_弦");
const {dimple} = yobu("部品_膜");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.5, HIT: .47, stops: [[.505, .11]], light: .9, bloom: .33};
function build(s) {
  const {A, B, C, D} = s.actor, T = 術.ally(s), pal = PAL.銀, hot = PAL.狙い; A.cell(9.2, 9.8); const w0 = away(); T.cell(7.4 + w0[0], 8.6 + w0[1]); if (T !== C) C.cell(12.6, 4.8); D.cell(...(foe('D') ?? [12.6, 11.2])); const E_ = Array.isArray(foe('D')) ? D : T !== C ? C : D;
  const K = A.k, P = [...A.cellAt], S0 = E_.at, Tt = [...T.at], GO = .38, HIT = .47, END = 1.5, l = hypot(Tt[0] - S0[0], Tt[1] - S0[1]) || 1, a = [(Tt[0] - S0[0]) / l, (Tt[1] - S0[1]) / l], S_ = [S0[0] + a[0] * 34 * K, S0[1] + a[1] * 34 * K], lt = l - 70 * K;
  const pj = (A.at[0] - S_[0]) * a[0] + (A.at[1] - S_[1]) * a[1], m0 = min(lt * .72, max(lt * .26, pj - 165 * K)), M = [S_[0] + a[0] * m0, S_[1] + a[1] * m0], g = (() => { const x = M[0] + a[0] * 70 * K - A.at[0], y = M[1] + a[1] * 70 * K - A.at[1], q = hypot(x, y) || 1; return [x / q, y / q]; })(), G = [A.at[0] + g[0] * 60 * K, A.at[1] + g[1] * 60 * K], dq = hypot(G[0] - M[0], G[1] - M[1]), C1 = [M[0] + a[0] * dq * .62, M[1] + a[1] * dq * .62], mb = m0 / (m0 + dq * 1.16);
  const way = (m, k = 1, o = 0) => { let x, y, tx, ty; if (m < mb) { const q = m / mb * m0; x = S_[0] + a[0] * q; y = S_[1] + a[1] * q; tx = a[0]; ty = a[1]; } else { const u = (m - mb) / (1 - mb), v = 1 - u; x = v * v * M[0] + 2 * u * v * C1[0] + u * u * G[0]; y = v * v * M[1] + 2 * u * v * C1[1] + u * u * G[1]; tx = v * (C1[0] - M[0]) + u * (G[0] - C1[0]); ty = v * (C1[1] - M[1]) + u * (G[1] - C1[1]); const w = hypot(tx, ty) || 1; tx /= w; ty /= w; } if (k < 1) { const z = m * lt; x = mix(S_[0] + a[0] * z, x, k); y = mix(S_[1] + a[1] * z, y, k); } return [x - ty * o, y + tx * o]; };
  const field = swoosh(s, {pal, seed: 1, max: 300}), rim = cord(s, {pal, seed: 6, max: 120, N: 26}), line = cord(s, {pal: hot, seed: 2, max: 240, N: 48}), core = cord(s, {pal: hot, seed: 3, max: 90, N: 26}), seal = dimple(s, {pal, hot, seed: 4}), lit = 術.pool(s, {cell: P, R: 2.3, pal, seed: 5, dark: .25}), au = aura(s, A, pal), ang = [-g[1], g[0]], boom = [1, -1].map((q, i) => impact(s, {pal: hot, cell: P, at: G, dir: [-g[0] * .2 + ang[0] * q, -g[1] * .2 + ang[1] * q], T: HIT, pow: .95 - .35 * i, n: 60, spread: .42, run: 0, lamp: 1 - i, R: 2.6 - 1.6 * i, seed: 20 + i}));
  gather(s, A, {pal, seed: 10, n: 90, T1: .14, R: 1.2, h: 46});
  火.motes(s, 70, 11, r => { const o = (r() - .5) * 190 * K, t0 = .10 + .34 * r(), q0 = .20 + .16 * r(), z = 2.4 + 4.4 * r() ** 2, m0_ = mb + (1 - mb) * .35 * r() - .06; return t => { const j = (t - t0) / q0; if (j <= 0 || j >= 1) return null; const m = mix(m0_, 1, j ** 1.5), [x, y] = way(m, 1, o * (1 - .85 * seg(m, mb, 1))); return {x, y, size: z, stretch: 2.2, hot: .7 + .4 * j, gain: 1.8 * sin(PI * j)}; }; }, {pal});
  return t => {
    const z = t - HIT, Z = max(0, z), b = z > 0 ? exp(-z * 5) : 0, off = 1 - smooth(seg(t, END - .5, END - .05)), aim = seg(t, .02, .13), bend = smooth(seg(t, .15, .34)), fk = smooth(seg(t, .08, .22)) * (z < 0 ? 1 : exp(-z * 6));
    s.dim(.32 * smooth(seg(t, .02, .22)) * (1 - smooth(seg(t, .85, 1.4))), [(A.at[0] + M[0]) / 2, (A.at[1] + M[1]) / 2], 360 * K); boom.forEach(x => x.set(t));
    const gr = sin(PI * seg(t, .12, .42)), b0 = mix(1, mb - .20, smooth(seg(t, .08, .26))), hf = x => mix(118, 26, x ** .8) * (1.1 - .22 * bend) * K; field.draw(b0 < .98 ? [1, -1].map((q, i) => ({p: Array.from({length: 25}, (_, j) => { const x = j / 24, m = mix(b0, 1, x); return way(m, mix(.30, 1, bend), q * hf(x) * .5); }), w: x => hf(x), side: q, a: fk, heat: 1.05 + .7 * gr, x: 3 * i + 1})) : []);
    rim.draw(b0 < .98 ? [1, -1].map((q, i) => ({path: x => way(mix(b0, 1, x), mix(.30, 1, bend), q * hf(x) * .96), from: 0, to: 1, w: 26 * K, a: fk, heat: .62 + .6 * gr, head: 1, x: i})) : []);
    const m = t < GO ? 0 : max(.06, seg(t, GO, HIT) ** 1.25), tl = z > 0 ? smooth(seg(z, .10, .46)) : 0; line.draw([aim > 0 && z < .46 ? {path: x => way(x, bend), from: z > 0 ? .9 * tl : 0, to: z < 0 ? aim : 1, w: (t < GO ? 15 + 9 * sin(PI * bend) : z < 0 ? 24 : 24 + 40 * exp(-z * 9)) * K, a: 1 - smooth(seg(z, .26, .46)), heat: (t < GO ? .62 + .5 * sin(PI * bend) : z < 0 ? .8 : .55 + 1.3 * exp(-z * 8)), head: 0, x: 8} : null]);
    core.draw(t > GO && z < .07 ? [{path: way, from: max(0, m - .42) + (z > 0 ? .42 * smooth(seg(z, 0, .07)) : 0), to: m, w: 92 * K, a: 1, heat: 1.9, head: 1, x: 7}, {path: way, from: max(0, m - .26) + (z > 0 ? .26 * smooth(seg(z, 0, .07)) : 0), to: m, w: 34 * K, a: 1, heat: 2.4, head: 1, x: 6}] : []);
    seal.set({at: G, dir: g, r: 170 * K, k: z > 0 ? 1.4 * exp(-max(0, z - .15) * 3.2) : .22 * bend, rr: .08 + 1.1 * blast(Z, 5), dk: .5, heat: 1.1 * exp(-Z * 7)}); lit.set((.30 * fk + .95 * b) * off); au.set((.40 * fk + 1.15 * b) * off, 236, 264); A.flash = .18 * fk + .75 * (z > 0 ? exp(-z * 8) : 0); const kb = z > 0 ? 14 * exp(-z * 8) * min(1, z / .03) : 0; A.px(-g[0] * kb * K - g[0] * 4 * bend * (z < 0 ? 1 : 0) * K, -g[1] * kb * K);
  };
}

return { info, build };
};
