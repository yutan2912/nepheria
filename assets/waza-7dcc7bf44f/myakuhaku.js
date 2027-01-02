// 試す/enshutsu/utsusu.mjs が、VFX支部の「時を追い越す脈拍」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, ground} = yobu("舞台");
const {lightVeil, core, dust} = yobu("部品_光幕");
const {sin, cos, exp, PI, max, min} = Math, TAU = PI * 2;
const BT = [.20, .56, .85, 1.08, 1.26, 1.40, 1.51, 1.60, 1.67, 1.73], SU = 1.80, SE = 2.12, HIT = 2.24, T2 = 2.52, PU = [2.66, 2.96], T3 = 3.28, END = 4.0;
const info = {sec: 4.0, HIT: 2.24, HITS: [.20, .56, .85, 1.08, 1.26, 1.40, 1.51, 1.60, 1.67, 1.73, 2.24, 2.66, 2.96, 3.28], stops: [], light: .95, bloom: .34};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(6.5, 8.5); B.cell(4.4, 6.2); C.cell(11.4, 7.6); D.cell(12.4, 10.6);
  const P = [...A.cellAt], K = A.k, [hx, hy] = [A.at[0], A.at[1]], v = lightVeil(s, {cell: P, bt: BT}), star = core(s, {at: v.heart, size: 1150 * K}), U = v.U, RED = [1, .10, .14], ICE = [.50, .62, 1];
  const scr = (x, y, z) => { const g = ground(P[0] + x, P[1] + y); return [g[0], g[1] - z * 75 * K]; };
  dust(s, 90, 21, r => { const a = r() * TAU, d = .5 + 3.6 * Math.sqrt(r()), b = .25 + 1.45 * r() ** .8, v1 = .7 + 1.5 * r(), sz = (5 + 9 * r() ** 3) * K, ph = r() * TAU, life = .7 + .5 * r(); return t => { const q = t - b; if (q < 0 || t > SE || (t < SU && q > life)) return null; const e = seg(t, SU, SE - .04 * r.length) ** 2.2, zz = v1 * min(q, SU - b) * (1 + .4 * q), m = 1 - e, [x, y] = scr(cos(a) * d * m + .05 * sin(q * 5 + ph), sin(a) * d * m, mix(zz, .62, e)); return {x, y, z: sz, k: min(1, q * 9) * (t < SU ? 1 - seg(q, life * .55, life) : 1) * (1 - seg(t, SE - .03, SE)) * (.8 + .6 * sin(t * 9 + ph) ** 2), col: RED, st: 1.1}; }; });
  dust(s, 210, 33, r => { const a = r() * TAU, e = r() * 1.35, d = .8 + 4.6 * r() ** .7, sz = (5 + 13 * r() ** 4) * K, c = cos(e) * d, h = sin(e) * d * .9 + .3, o = r(); return t => { const q = t - HIT; if (q < 0) return null; const g = t < T2 ? blast(q, 11 + 5 * o) : blast(T2 - HIT, 11 + 5 * o), q3 = max(0, t - T3), w = g + 1.5 * blast(q3, 3.5) * (.4 + o), fz = smooth(seg(t, T2 - .05, T2 + .05)) * (1 - smooth(seg(t, T3, T3 + .05))), [x, y] = scr(cos(a) * c * w, sin(a) * c * w, mix(.62, h, min(1, g)) + 1.2 * blast(q3, 3) * o); let L = 0; for (const b of PU) { const u = t - b - c / 13; if (u > 0) L = max(L, exp(-u * 6)); } const ic = fz * (1 - min(1, L * 1.2)); return {x, y, z: sz * (1 + .5 * L), k: (.55 + 1.3 * exp(-q * 8) + 1.3 * L * fz + (q3 > 0 ? .8 * exp(-q3 * 5) : 0)) * (1 - smooth(seg(q3, .12 + .2 * o, .34 + .3 * o))), col: RED.map((v, k) => mix(v, ICE[k], ic)), st: 1.1}; }; });
  return t => {
    const z = t - HIT; let pulse = 0, W = []; BT.forEach((b, i) => { const q = t - b, u = q - .115; if (q >= 0 && t < SU + .1) { pulse = max(pulse, min(1, q / .018) * exp(-q * (8 + i * .4)), i < 4 && u >= 0 ? .55 * min(1, u / .018) * exp(-u * 9) : 0); W.push([.25 + q * 8.5, (i < 5 ? 1.35 : .58) * exp(-q * 2.9)]); } }); W = W.slice(-3).map(([r, k]) => [r, k * (1 - seg(t, 1.76, SU + .08))]); const rim = [.2 + 4.75 * blast(seg(t, 1.60, SU), 2.6) / .926, 1.25 * smooth(seg(t, 1.60, 1.76))];        // 最後の1本は端まで走って、折り返して閉じる
    const h = smooth(seg(t, .2, 1.72)), suck = smooth(seg(t, SU, SE)) * (1 - seg(t, SE, SE + .04)), fz = smooth(seg(t, T2 - .04, T2 + .06)) * (1 - smooth(seg(t, T3 - .01, T3 + .05))), q3 = max(0, t - T3); let fp = 0; const PW = PU.map(b => { const q = t - b; if (q > 0) fp = max(fp, min(1, q / .018) * exp(-q * 7)); return q > 0 ? [.2 + q * 13, 1.5 * exp(-q * 2.4)] : [-9, 0]; });
    s.dim(z < 0 ? .36 * smooth(seg(t, 0, .2)) + .34 * h + .22 * smooth(seg(t, SU, SE + .04)) : t < T3 ? mix(.60, .82, fz) : .82 * (1 - smooth(seg(t, T3 + .1, END - .1))), [hx, hy], (430 + 250 * h) * K);
    const bud = smooth(seg(t, 1.52, SU));        // 速い拍のあいだに、帳が花の形へ集まり始める
    if (t < SU) v.set({tt: t, base: .045 + .03 * h, waves: [...W, rim], H: .85 + .75 * h + .3 * pulse, gain: 3.2, flo: 1.2, hole: .7, kB: .40 * bud, bs: mix(1.25, 1.05, bud), lean: .06 * bud});
    else if (z < 0) { const e = seg(t, SU, SE), c = smooth(seg(e, 0, .55)), w = e ** 2.2; v.set({tt: 9, kS: 1 - smooth(seg(e, .05, .5)), base: .075 + .55 * w, waves: [...W, [4.75 * (1 - e ** 1.6) + .2, 1.25 * (1 - .35 * e)]], er: 0, kB: (.40 + .90 * c) * (1 - seg(t, SE - .015, SE + .01)), bs: mix(1.05, .05, e ** 1.9), lean: mix(.06, -.50, c), H: mix(1.9, 2.2, c) * (1 - .6 * e ** 4), gain: mix(3.0, 2.6, c), flo: 1.1, hole: .5}); }
    else { const o = blast(min(z, T2 - HIT + .06), 12), hot = exp(-z * 9); v.set({tt: 9, kS: .7, base: mix(.10 + .30 * hot, .135, fz), cold: fz, waves: z < .5 ? [[.3 + 15 * min(z, .30), 1.5 * exp(-z * 6) * (1 - fz)], ...PW] : PW, kB: 1, bs: .14 + .92 * o + 1.1 * q3, lean: mix(-.1, .20, o) + .5 * q3, H: .4 + 1.55 * o, gain: mix(2.3, 3.0, fz) - .5 * hot, flo: 1.2, er: q3 > 0 ? seg(q3, .0, .46) : 0, hole: .75}); }
    star(z < 0 ? .9 * smooth(seg(t, SU + .12, SE - .01)) ** 2 * (1 - smooth(seg(t, SE - .01, SE + .03))) : t < T3 ? 1.9 * exp(-z * 15) + .30 * exp(-z * 4) * (1 - fz) + .42 * fp : .75 * exp(-q3 * 9));
    const red = z < 0 ? min(1, .2 * h + .7 * pulse + suck) : t < T3 ? .5 + .4 * fp : .7 * exp(-q3 * 2.6); A.tint = [1, 1 - .30 * red, 1 - .26 * red]; A.flash = z < 0 ? .16 * pulse + .5 * suck : t < T2 ? .9 * exp(-z * 7) : .25 * fp + (q3 > 0 ? .5 * exp(-q3 * 5) : 0);
  };
}

return { info, build };
};
