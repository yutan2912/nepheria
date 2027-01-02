// 試す/enshutsu/utsusu.mjs が、VFX支部の「盾壁展開」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {wall, floorLight, seam, 琥珀} = yobu("部品_壁");
const {sin, cos, exp, PI, hypot, min} = Math;
const info = {sec: 3.0, HIT: .70, light: .60, bloom: .20};
function build(s) {
  const {A, C, D} = s.actor, HIT = .70, GO = .54, OUT = 2.25, H = 282, T = 術.ally(s); A.cell(8.5, 8.5); T.cell(10.5, 9.5); if (T !== C) C.cell(14.5, 7.5); D.cell(14.5, 4.5);
  const cA = [...A.cellAt], cT = [...T.cellAt], two = hypot(cA[0] - cT[0], cA[1] - cT[1]) > .3;
  const sets = [[A, cA, 2]].concat(two ? [[T, cT, 3]] : []).sort((p, q) => ground(...p[1])[1] - ground(...q[1])[1]).map(([p, c, seed]) => {
    const g = 術.pool(s, {cell: c, R: 3.2, pal: 琥珀, dark: .30, seed}), w = wall(s, {cell: c, style: 'A', seed, R: 2.3, TH: .56, h: H}), j0 = seam(s, {cell: c, w, h: H, seed});
    const arc = (a, d) => { const [x, y] = ground(...c), K = (ground(c[0], c[1] + .5)[1] - y) * 2, w0 = a * w.TH * .8 + w.ph; return [x + (sin(w0) * w.R + d * a) * 97, y + (cos(w0) * w.R - w.R + .95 + d * .9) * K]; };
    火.motes(s, 120, seed + 10, r => { const sd = r() < .5 ? -1 : 1, t0 = .08 + .46 * r(), l = .16 + .20 * r(), a0 = 1.7 + 1.1 * r(), hh = 6 + 200 * r() ** 2.4, z = 2 + 4 * r() ** 2; return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1 || t > HIT) return null; const [x, y] = arc(sd * mix(a0, .35, j ** 1.7), 0); return {x, y: y - hh * (1 - .4 * j), size: z, stretch: 3.2, hot: .6 + .5 * j, gain: 2 * sin(j * PI) ** .7}; }; }, {pal: 琥珀});
    火.motes(s, 90, seed + 30, r => { const h0 = H * r() ** .7 * .95, v = 90 + 250 * r() ** 1.6, l = .20 + .34 * r(), z = 1.8 + 2.8 * r() ** 2, dx = (r() - .5), t0 = HIT + .05 * r(); return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const [x, y] = arc(0, 0), d = v * blast(q, 4); return {x: x + dx * (8 + d * .16), y: y - h0 - d, size: z, stretch: 3, hot: 1.2 - .6 * j, gain: 2.4 * (1 - j)}; }; }, {pal: 琥珀});
    火.motes(s, 230, seed + 20, r => { const a = (r() - .5) * 1.8, v = .5 + 2.9 * r() ** 1.5, l = .28 + .55 * r(), z = 2 + 4.6 * r() ** 2.2, hop = 4 + 46 * r() ** 2.4, t0 = HIT + .10 * r() ** 1.6; return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const [x, y] = arc(a * (1 + .35 * j), .05 + v * blast(q, 4)); return {x, y: y - 3 - hop * sin(min(1, j * 1.15) * PI), size: z, stretch: 2.6, hot: 1.15 - .75 * j, gain: 2.3 * (1 - j)}; }; }, {pal: 琥珀});
    火.puffs(s, 58, seed + 21, r => { const a = (r() - .5) * 2.3, v = .5 + 2.1 * r(), l = .9 + .9 * r(), z = 170 + 130 * r(), t0 = HIT - .01 + .04 * r(); return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const [x, y] = arc(a, .05 + v * blast(q, 3)); return {x, y: y - 8 - 22 * j, size: z * (.55 + .6 * easeOut(j)), life: smooth(min(1, q / .10)) * (1 - j) ** .9 * .54, lit: arc(0, 0), shine: 2.0 * exp(-q * 2.3), hot: .20 * exp(-q * 4.2)}; }; }, {op: .50, layer: 'floor', light: 琥珀.mid});
    const f = floorLight(s, {cell: c, w, seed});    // 土けむりの上に重ねる
    火.motes(s, 60, seed + 40, r => { const a = (r() - .5) * 1.7, t0 = HIT + .25 + 1.1 * r(), l = .6 + .6 * r(), h0 = H * (.1 + .75 * r()), z = 2 + 3 * r() ** 2, dr = (r() - .5) * 30; return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const [x, y] = arc(a, .06); return {x: x + dr * j, y: y - h0 - 26 * j, size: z, hot: .9 - .4 * j, gain: 1.3 * sin(j * PI)}; }; }, {pal: 琥珀});
    return {p, g, w, f, j0}; });
  return t => {
    const q = t - HIT, on = q >= 0, go = seg(t, GO, HIT), out = smooth(seg(t, OUT, 2.95)), near = easeOut(seg(t, .06, .48)), of = on ? 0 : mix(1.30, .62, .72 * near + .28 * seg(t, .06, GO)) * (1 - go ** 2.3);
    for (const e of sets) {
      e.w.set({k: smooth(seg(t, .06, .28)) * (1 - out), of, smr: on ? .8 * exp(-q * 16) : .16 * near + .80 * go, hot: on ? 1.25 * exp(-q * 3.0) : 0, cool: on ? 1 : .35, fil: on ? 1.1 * exp(-q * .9) : .12 * near, pu: on ? 1.5 * easeOut(seg(q, 0, .50)) : -1});
      e.f.set({rail: (on ? .8 * exp(-q * 18) : .85 * smooth(seg(t, .04, .30)) * (.6 + .5 * go)), tip: on ? 0 : mix(2.6, of + .02, seg(t, .04, .40)), ray: on ? 1.7 * exp(-q * 2.0) : 0, rg: on ? 3.8 * blast(q, 6) : 0, wv: on ? 1.25 * exp(-q * 2.5) : 0, wf: on ? 3.0 * blast(q, 3.0) : 0, cs: on ? .55 * smooth(seg(q, .05, .4)) * (1 - out) : 0});
      e.j0.set({hot: on ? 1.2 * exp(-q * 5.2) : 0, up: on ? blast(q, 7) : 0, fan: on ? 2.6 * exp(-q * 2.7) : 0});
      e.g.set((.18 * smooth(seg(t, .05, .4)) + (on ? .34 * exp(-q * 1.9) + .10 : 0)) * (1 - out), .45 + .35 * go + (on ? 1.0 * blast(q, 3.4) : 0), 0); e.p.flash = on ? .10 * exp(-q * 6) : 0; }
    s.dim(.36 * smooth(seg(t, .04, .50)) * (1 - smooth(seg(t, 1.4, 2.6))), ground((cA[0] + cT[0]) / 2, (cA[1] + cT[1]) / 2), 900);
  };
}

return { info, build };
};
