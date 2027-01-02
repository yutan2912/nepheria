// 試す/enshutsu/utsusu.mjs が、VFX支部の「錨を下ろせ_探索者」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, blast, ground, foe} = yobu("舞台");
const 術 = yobu("部品_術");
const {aura} = yobu("部品_体");
const {impact, flight} = yobu("部品_当たり");
const 雷 = yobu("部品_雷");
const {pool: tide} = yobu("部品_水");
const {潮冠, 巻き波, 飛沫, 砕け, 霧, 寄せ波} = yobu("部品_潮冠");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2, floor} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.1, HIT: .28, HITS: [.28, .84], stops: [[.31, .10], [.87, .06]], light: .95, bloom: .31};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.海白, sea = PAL.海, warm = PAL.狙い, zap = {pal: PAL.雷, sub: PAL.海}; A.cell(8.5, 8.5); C.cell(9.5, 8.5); B.cell(5.6, 6.2); D.cell(13.0, 10.6);
  const P = [...A.cellAt], Q = [...C.cellAt], K = A.k, a0 = [...A.at], c0 = [...C.at], f = ground(...P), fc = ground(...Q), l = hypot(c0[0] - a0[0], c0[1] - a0[1]) || 1, v = [(a0[0] - c0[0]) / l, (a0[1] - c0[1]) / l], lq = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, fd = [(Q[0] - P[0]) / lq, (Q[1] - P[1]) / lq], HIT = .28, H2 = .84, face = [a0[0] - v[0] * 36 * K, a0[1] - v[1] * 36 * K];
  const sink = 術.warpGrid(s, {cell: P, R: 2.9, pal: sea, edge: pal.core, seed: 5}), lit = 術.pool(s, {cell: P, R: 2.5, pal: sea, seed: 6, dark: .6}), lc = 術.pool(s, {cell: Q, R: 1.9, pal: sea, seed: 7, dark: .25}), au = aura(s, A, sea);
  tide(s, {cells: [[...P, HIT], [...Q, H2]], burst: 0});
  寄せ波(s, {pal, mid: [.10, .52, .70], deep: [.0, .09, .19], from: [...P, .31, 1.66], to: [...Q, H2, 1.34], seed: 2});
  const cr = 潮冠(s, {pal, cell: P, lean: fd, T: .30, seed: 3}), wv = 巻き波(s, {pal, cell: P, lean: fd, foe: Q, T: .33, seed: 4}), cq = 潮冠(s, {pal, cell: Q, lean: [-fd[0], -fd[1]], T: H2 - .02, high: .64, dip: .5, R0: .46, R1: .98, out: 2.0, far: 1.3, Te: .20, life: .62, fingers: 12, seed: 8}), atk = flight(s, {pal: warm, seed: 1, half: 46 * K}), hit = impact(s, {pal: warm, cell: P, at: face, dir: [-v[0], -v[1]], fd: [-v[0], -v[1]], T: HIT, pow: .5, n: 90, run: 0, R: 1.4, seed: 9, lamp: .5, dent: 0});
  霧(s, cr, {n: 50, T: .30, t0: .04, t1: .40, size: 1.15, seed: 11}); 霧(s, wv, {n: 44, T: .33, t0: .10, t1: .62, size: 1.1, seed: 12}); 飛沫(s, cr, {n: 620, T: .30, pal, seed: 5, size: 1.15, up: 1.6}); 飛沫(s, wv, {n: 420, T: .34, t0: .12, t1: .46, pal, seed: 6, up: 1.5}); 砕け(s, wv, {n: 380, pal, seed: 8});
  雷.bolt(s, {t0: H2 - .05, from: f, to: fc, size: .34, strikes: 2, rough: .16, branches: 5, hit: 0, ...zap, seed: 5, layer: 'floor'}); 雷.cling(s, {t0: H2, t1: 1.45, actor: C, power: .95, ...zap, seed: 3});
  return t => {
    const z = t - HIT, Z = max(0, z), y = t - H2, b = z > 0 ? exp(-z * 5) : 0, c = y > 0 ? exp(-y * 5) : 0, off = 1 - smooth(seg(t, 1.35, 1.85)), dn = smooth(seg(t, .08, .22)), up = smooth(seg(t, 1.0, 1.45));
    s.dim(.32 * smooth(seg(t, .02, .16)) * (1 - smooth(seg(t, 1.15, 1.6))), a0, 330 * K); s.shake(0, z > 0 && z < .2 ? 5 * exp(-z * 16) * sin(z * 120) : 0); hit.set(t); cr.set(t, .9 * (z > 0 ? exp(-z * 7) : 0) + .5 * c); cq.set(t, .6 * c); wv.set(t, .35 * (z > 0 ? exp(-z * 7) : 0) + .35 * c);
    atk.draw(t, {a: [c0[0] + v[0] * 8 * K, c0[1] - 6 * K], b: face, T0: HIT - .07, T1: HIT, op: .05, hot: 1.6, tail: 1, fade: .12});
    sink.set({k: 1.25 * dn * (1 - up), amt: (.95 * dn + .30 * b) * (1 - up), tw: 0, sz: 1.15, in_: .1, rg: z > 0 ? 2.9 * blast(Z, 7) : -1, rk: 1.0 * b}); lit.set((.28 * dn * (z < 0 ? 1 : 0) + .9 * b + .15 * (z > 0 ? 1 : 0) + .14 * smooth(seg(t, .32, .46)) * (1 - smooth(seg(t, .74, 1.0)))) * off); lc.set((.7 * c + .15 * (y > 0 ? 1 : 0)) * off); au.set((.25 * dn + .4 * b) * off, 224, 250);
    A.px(0, (9 * dn + 3 * b) * (1 - up) * K); A.flash = .5 * (z > 0 ? exp(-z * 12) : 0); const st = .15 * smooth(seg(t, .02, .24)) * (1 - smooth(seg(t, .60, 1.0))) * 97 * K, kn = -11 * (y > 0 ? exp(-y * 6) * min(1, y / .03) : 0) * K; C.px(v[0] * (st + kn), v[1] * (st + kn)); C.flash = .8 * (y > 0 ? exp(-y * 9) : 0);
  };
}

return { info, build };
};
