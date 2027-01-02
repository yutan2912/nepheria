// 試す/enshutsu/utsusu.mjs が、VFX支部の「簒奪の杯」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, rng, ground} = yobu("舞台");
const 術 = yobu("部品_術");
const {aura, risers} = yobu("部品_体");
const {caustic, column, stream} = yobu("部品_水光");
const {swell} = yobu("部品_居合");
const {impact} = yobu("部品_当たり");
const {brush, bead, spill} = yobu("部品_血");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2, floor} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.1, HIT: .24, HITS: [.24, .70], stops: [[.27, .07]], light: .95, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor, red = PAL.血, pal = PAL.命; A.cell(5.5, 8.5); C.cell(11.0, 8.5); B.cell(4.2, 6.0); D.cell(13.6, 10.8);
  const P = [...A.cellAt], Q = [...C.cellAt], K = C.k, a0 = [...A.at], c0 = [...C.at], l = hypot(c0[0] - a0[0], c0[1] - a0[1]) || 1, v = [(a0[0] - c0[0]) / l, (a0[1] - c0[1]) / l], HIT = .24, GET = .70, END = 2.1, R = rng(21);
  const rb = brush(s, {seed: 2, max: 900}), gs = stream(s, {pal, seed: 2, n: 11}), pc = 術.pool(s, {cell: Q, R: 2.0, pal: red, seed: 3, dark: .3}), auC = aura(s, C, red), auA = aura(s, A, pal), gl = caustic(s, {cell: P, R: 2.1, pal, seed: 5}), col = column(s, {cell: P, pal, seed: 6, hw: 66, h: 280, front: .14}), pull = 術.warpGrid(s, {cell: Q, R: 2.2, pal: red, edge: red.core, seed: 7}), sw = swell(s, {pal: red, seed: 8, st: 1}), sg = swell(s, {pal, seed: 9, st: 1}), boom = impact(s, {pal: red, cell: Q, at: c0, dir: v, fd: v, T: HIT, pow: .8, n: 0, run: 0, R: 2.1, seed: 20});
  risers(s, P, {pal, seed: 10, n: 80, T: GET, span: .6, R: .5, h: 120}); spill(s, 50, 31, {T: HIT, at: c0, dir: atan2(v[1], v[0]), spread: .8, v0: 620, up: 150, K});
  const W = Array.from({length: 15}, (_, i) => ({T: HIT + .02 + .46 * (i / 15) ** 1.1 + .03 * R(), T_: .40 + .08 * R(), h: (i % 3 - 1) * 46 + 74 + 40 * (R() - .5), w: 40 + 34 * R(), ln: .26 + .14 * R(), o: (R() - .5) * 34, x: i})), sgn = v[0] < 0 ? 1 : -1, path = (o, m) => { const k = 4 * m * (1 - m), nk = .05 + .95 * smooth(min(1, 2.3 * abs(m - .5))); return [mix(c0[0], a0[0], m) - v[1] * o.o * nk * K, mix(c0[1], a0[1], m) + v[0] * o.o * nk * K - ((74 * (1 - nk) + o.h * nk) * k) * K]; }, seg_ = (o, a, b) => Array.from({length: 17}, (_, i) => path(o, mix(a, b, i / 16))), mid = [(a0[0] + c0[0]) / 2, (a0[1] + c0[1]) / 2 - 60 * K], fm = ground((P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2);
  bead(s, 54, 33, r => { const t0 = .44 + .62 * r(), x = mid[0] + (r() - .5) * 34 * K, y = mid[1] + (r() - .5) * 20 * K, fy = fm[1] + (r() - .5) * 26 * K, z = (5 + 8 * r() ** 2) * K, dx = (r() - .5) * 40; return t => { const q = t - t0, yy = y + 30 * q * K + 620 * q * q * K; return q <= 0 || yy > fy ? null : {x: x + dx * q * K, y: yy, size: z, stretch: 1.4, hot: 0, a: 1}; }; });
  return t => {
    const z = t - HIT, Z = max(0, z), b = z > 0 ? exp(-z * 5) : 0, y = t - GET, Y = max(0, y), g = smooth(seg(t, GET - .06, GET + .12)), c = y > 0 ? exp(-y * 3.6) : 0, off = 1 - smooth(seg(t, END - .65, END - .05)), dr = smooth(seg(t, HIT, HIT + .10)) * (1 - smooth(seg(t, .80, 1.10)));
    s.dim(.32 * smooth(seg(t, .02, .2)) * (1 - smooth(seg(t, 1.1, 1.7))), [(a0[0] + c0[0]) / 2, (a0[1] + c0[1]) / 2], l * .5 + 230 * K); boom.set(t);
    const L = []; for (const o of W) { const q = (t - o.T) / o.T_; if (q <= 0) continue; const hd = min(1, q ** 1.25), tl = max(0, min(1, ((t - o.T - .05) / (o.T_ * 1.12)) ** 1.25 - o.ln * (1 - seg(q, .9, 1.5)))); if (tl >= .985) continue; const a = {w: o.w * K, side: o.x % 2 ? 1 : -1, hot: .55 + .8 * exp(-q * 2.2), dry: .07, a: smooth(seg(q, 0, .08)), x: o.x}; if (tl < .5) { const e = min(hd, .5); if (e - tl > .02) L.push({...a, p: seg_(o, tl, e)}); } } rb.draw(L); gs.draw(t, {a: [mix(mid[0], c0[0], .20), mix(mid[1], c0[1], .20) - 6 * K], b: [a0[0], a0[1]], go: seg(t, .52, GET), tl: smooth(seg(t, .98, 1.26)), w: 92 * K, k: 1, heat: 1.05 + .3 * c});
    pull.set({k: .9 * dr, amt: .45 * dr, tw: 0, sz: 1, in_: .2, rg: -1, rk: 0}); pc.set((.6 * smooth(seg(t, .02, .22)) * (z < 0 ? 1 : 0) + .22 * dr + .7 * b)); auC.set(.5 * smooth(seg(t, .02, .22)) * (z < 0 ? 1 : 0) + .32 * dr + .5 * b, 226, 250); C.flash = .25 * smooth(seg(t, .05, .22)) * (z < 0 ? 1 : 0) + .88 * (z > 0 ? exp(-z * 9) : 0) + .10 * dr; C.tint = [1, 1 - .35 * dr, 1 - .35 * dr]; C.px((v[0] * 12 * dr + 1.5 * dr * sin(t * 150)) * K, v[1] * 12 * dr * K);
    sw.draw(dr > 0 ? [{p: [ground(...Q), ground(mix(Q[0], P[0], .5), mix(Q[1], P[1], .5))], w: 150 * K, a: .6 * dr, heat: .7}] : []); sg.draw(g > 0 || t > .5 ? [{p: [ground(mix(Q[0], P[0], .5), mix(Q[1], P[1], .5)), ground(...P)], w: 150 * K, a: .6 * smooth(seg(t, .5, .66)) * (1 - smooth(seg(t, 1.0, 1.3))), heat: .7}] : []);
    gl.set(.95 * g * off, {r: 1.5 * (.6 + .4 * easeOut(seg(t, GET, GET + .4))), hot: .75 + .5 * c, core: .3 * c}); col.set(.8 * g * off, {go: easeOut(seg(t, GET - .05, GET + .35)), up: smooth(seg(t, 1.25, END - .08)), heat: .72 + .45 * c}); auA.set((.7 * g + .4 * c) * off, 236, 264); A.flash = .3 * c * g;
  };
}

return { info, build };
};
