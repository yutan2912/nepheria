// 試す/enshutsu/utsusu.mjs が、VFX支部の「嵐芯_命中」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, rng, ground} = yobu("舞台");
const 術 = yobu("部品_術");
const {aura} = yobu("部品_体");
const {impact} = yobu("部品_当たり");
const 雷 = yobu("部品_雷");
const {pool: tide} = yobu("部品_水");
const {潮冠, 飛沫, 霧, 寄せ波} = yobu("部品_潮冠");
const {刃膜} = yobu("部品_刃膜");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2, floor} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.5, HIT: .12, stops: [[.155, .10]], light: .95, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.海白, sea = PAL.海, zap = {pal: PAL.雷, sub: PAL.海}; A.cell(8.5, 8.5); C.cell(9.5, 8.5); B.cell(5.6, 6.2); D.cell(13.0, 10.6);
  const P = [...A.cellAt], Q = [...C.cellAt], K = C.k, a0 = [...A.at], c0 = [...C.at], f = ground(...Q), l = hypot(c0[0] - a0[0], c0[1] - a0[1]) || 1, v = [(c0[0] - a0[0]) / l, (c0[1] - a0[1]) / l], lq = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, fd = [(Q[0] - P[0]) / lq, (Q[1] - P[1]) / lq], HIT = .12, END = 1.5, O = [Q[0] - fd[0] * 1.06, Q[1] - fd[1] * 1.06], R = rng(41);
  const lit = 術.pool(s, {cell: Q, R: 2.1, pal: sea, seed: 5, dark: .35}), au = aura(s, C, sea), hit = impact(s, {pal, cell: Q, at: c0, dir: v, fd, T: HIT, pow: .38, n: 90, run: 1.2, R: 1.7, seed: 9, lamp: .24, dent: .2});
  tide(s, {cells: [[...Q, HIT + .05]], burst: 0});
  const far = [Q[0] + fd[0] * .55, Q[1] + fd[1] * .55]; 寄せ波(s, {pal, mid: [.10, .52, .70], deep: [.0, .09, .19], from: [...Q, .14, 1.10], to: [...far, .22, 1.55], seed: 3});
  const cr = 潮冠(s, {pal, cell: Q, lean: fd, T: .135, high: .98, dip: .34, R0: .40, R1: .86, out: 1.5, far: 3.3, Te: .24, life: .78, fingers: 9, seed: 6}); 霧(s, cr, {n: 44, T: .135, t0: .04, t1: .42, size: 1.15, seed: 12}); 飛沫(s, cr, {n: 460, T: .135, t0: .05, t1: .42, pal, seed: 7, size: 1.1, up: 1.6});
  const blade = 刃膜(s, {pal, mid: [.20, .70, .90], deep: [.0, .09, .20], zap: PAL.雷, cell: O, dir: fd, R: 1.74, span: 2.6, width: 1.0, h: 44, tilt: 20, T0: .055, T1: .145, life: .60, seed: 3});
  雷.cling(s, {t0: HIT + .02, t1: .80, actor: C, power: .8, ...zap, seed: 3});
  for (let i = 0; i < 8; i++) { const x = .24 + .68 * ((i * .618) % 1), th = atan2(fd[1], fd[0]) + (x - .5) * 2.6 + .10 + (R() - .5) * .7, T = .150 + .20 * R() * R(), far = .45 + .80 * R(), from = blade.at(x, .04, T + .03), to = ground(O[0] + cos(th) * (1.74 + far), O[1] + sin(th) * (1.74 + far)); 雷.bolt(s, {t0: T, from, to, size: .13 + .10 * R(), strikes: 1 + (i % 3 === 0 ? 1 : 0), rough: .24, branches: 4, hit: 0, ...zap, seed: 7 + i}); }
  const drop = s.particles(220, 77, (r, i) => { const x = .12 + .84 * r(), q = r() * .8, tb = blade.born(x) + .03 + .16 * r() * r(), p0 = blade.at(x, q, tb), p1 = blade.at(min(x + .02, 1), q, tb), e = hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, sp = (150 + 420 * r() * r()) * K, out = (r() - .3) * 120 * K, d = [(p1[0] - p0[0]) / e, (p1[1] - p0[1]) / e], vx = d[0] * sp + d[1] * out, vy = d[1] * sp - d[0] * out - 60 * K * r(), li = .26 + .30 * r(), sz = (2.2 + 4.6 * r() * r()) * K, br = r();
    return t => { const a = t - tb; if (a < 0 || a > li) return null; const k = (1 - exp(-a * 3.2)) / 3.2, x = p0[0] + vx * k, y = p0[1] + vy * k + 420 * K * a * a, wx = vx * exp(-a * 3.2), wy = vy * exp(-a * 3.2) + 840 * K * a, w = hypot(wx, wy); return {x, y, size: sz * (1 - .5 * a / li), color: br > .55 ? pal.core : [.30, .80, .96], gain: (br > .55 ? 1.5 : .9) * (1 - seg(a, li * .6, li)), cover: .5, stretch: 1 + min(w / 190, 3.2), spin: atan2(wy, wx)}; }; });
  return t => {
    const z = t - HIT, b = z > 0 ? exp(-z * 5) : 0, off = 1 - smooth(seg(t, .8, 1.25)); s.dim(.28 * smooth(seg(t, 0, .07)) * (1 - smooth(seg(t, .55, 1.0))), c0, 300 * K); hit.set(t); cr.set(t, .8 * b);
    blade.set(t, t < .16 ? 1 : max(0, 1 - (t - .16) / .30)); lit.set((.34 * b + .15 * (z > 0 ? 1 : 0)) * off); au.set(.35 * b * off, 226, 252); C.flash = .9 * (z > 0 ? exp(-z * 12) : 0); const kn = 15 * (z > 0 ? exp(-z * 8) * min(1, z / .03) : 0) * K; C.px(v[0] * kn, v[1] * kn); const st = (-6 * smooth(seg(t, 0, .045)) + 24 * smooth(seg(t, .045, HIT))) * (1 - smooth(seg(t, .3, .6))) * K; A.px(v[0] * st, v[1] * st);
  };
}

return { info, build };
};
