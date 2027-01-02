// 試す/enshutsu/utsusu.mjs が、VFX支部の「誘蛾灯」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, rng, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, atan2, sqrt} = Math, TAU = PI * 2;
const info = {sec: 2.8, HIT: 1.15, light: .34, bloom: .20};
function build(s) {
  const {A, B, C, D} = s.actor, HIT = 1.15, END = 2.8; A.cell(6.5, 8.5); C.cell(11.5, 8.5); D.cell(14.5, 5.5); B.cell(4.5, 11.5);
  const P = [C.at[0], C.at[1] - 8], Q = [A.at[0], A.at[1] - 14], L = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, ux = (Q[0] - P[0]) / L, uy = (Q[1] - P[1]) / L, ga = 術.pool(s, {cell: A.cellAt, R: 1.7, pal: PAL.真鍮, dark: .1, seed: 2}), gc = 術.pool(s, {cell: C.cellAt, R: 1.3, pal: PAL.蛾, dark: .3, seed: 3});
  const lamp = s.quad({size: 10, layer: 'floor', frag: `vec4 fx(vec2 p){float r=length(p),a=atan(p.y,p.x),n=fbm(p*2.2+vec2(0.,-t*.8)),ry=pow(ridge(vec2(a*2.2+sin(t*1.7)*.05,r*.7-t*.55)),3.)*smoothstep(.05,.35,r),g=exp(-r*r*26.)*.60+exp(-r*4.4)*.40,e=pow(smoothstep(1.,.0,r),1.3);float h=(g*(.55+.9*n)+ry*.85*exp(-r*2.2)*(.5+k)*(.4+n))*e*k;return vec4(mix(vec3(1.,.36,.06),s2,smoothstep(.0,.40,h))*h*1.15+s1*smoothstep(.55,1.2,h)*.8,h*.10);}`, u: {k: 0, ...術.palU(PAL.真鍮)}});
  const way = (m, o, ph, t) => { const sw = sin(m * 7 + ph - t * 2) * o * sin(m * PI) ** .6; return [P[0] + ux * L * m - uy * sw, P[1] + uy * L * m + ux * sw - 60 * sin(m * PI) * (.4 + .6 * sin(ph))]; };
  const orb = (w, d, h) => [Q[0] + cos(w) * d, Q[1] + sin(w) * d * .42 - h];
  const dust = (n, seed, pal, z0, z1, late) => 火.motes(s, n, seed, r => { const t0 = .30 + (late ? 1.0 : .52) * r(), t1 = max(t0 + .38, HIT - .24 + .55 * r() * (late ? 1.6 : 1)), o = 20 + 80 * r(), ph = r() * TAU, z = z0 + z1 * r() ** 2, w0 = r() * TAU, d = 86 + 80 * r(), h = -40 + 96 * r(), sp = 2.6 + 2.2 * r(), out = END - .7 * r(), gold = pal === PAL.真鍮; return t => { if (t <= t0 || t >= out) return null; const j = seg(t, t0, t1) ** 1.9, tw = .7 + .3 * sin(t * 19 + ph), f = min(1, (t - t0) * 6) * smooth(seg(out - t, 0, .35)); if (j < 1) { if (gold && j < .25) return null; const [x, y] = way(j, o, ph, t), [a, b] = orb(w0, d, h), k = smooth(seg(j, .72, 1)); return {x: mix(x, a, k), y: mix(y, b, k), size: z, stretch: 1.6, hot: .6 + .4 * j, gain: 1.9 * f * tw}; } const q = t - t1, hop = Math.abs(sin(q * sp + ph)) - Math.abs(sin(ph)), g = min(1, q * 4), [x, y] = orb(w0, d * (1 + .42 * hop * g), h); return {x: x + g * (15 * sin(q * 7.3 + ph) + 8 * sin(q * 15.1 + ph * 2)), y: y + g * (12 * sin(q * 8.9 + ph * 1.7) + 7 * sin(q * 17.3 + ph)), size: z * 1.05, stretch: 1.6, hot: .92, gain: 1.9 * f * tw}; }; }, {pal});
  dust(230, 4, PAL.蛾, 4, 8, true); dust(150, 5, PAL.真鍮, 3, 7, true);
  const MO = {core: [.80, .64, 1], mid: [.46, .30, .86]}, vl = 火.veil(s, {pal: MO, tint: [.95, .55, .16], k: .85, seed: 6, max: 1600}), vb = 火.veil(s, {pal: MO, tint: [.95, .55, .16], k: .85, seed: 7, max: 1600, layer: 'floor'});
  術.around(s, 34, 8, (r, i) => { const w = i / 34 * TAU, z = 44 + 34 * r(), t0 = .16 + .2 * r(), dy = (r() - .5) * 30; return t => { if (t <= t0 || t >= END) return null; const e = seg(t, t0, t0 + .3), o = smooth(seg(t, 2.1, END - .05)), a = w + .14 * sin(t * 2.6 + i), k = smooth(seg(t, .5, HIT)); return {x: C.at[0] + cos(a) * 56 + ux * 26 * k * (1 + .5 * sin(w * 3)), y: C.at[1] - 24 + sin(a) * 18 + dy, size: z, life: e * (1 - o) * .8, front: sin(a) > .1, lit: Q, shine: 1.0 * smooth(seg(t, .3, .8)), hot: .08}; }; }, {op: .32, pal: PAL.蛾, light: PAL.真鍮.mid});
  const R = rng(9), rim = Array.from({length: 15}, (_, i) => { const a = -PI * (-.05 + 1.1 * i / 14), z = .75 + .5 * R(); return {at: ground(A.cellAt[0] + cos(a) * .62, A.cellAt[1] + sin(a) * .5), T0: HIT + .03 * R(), T1: HIT + .75 + .55 * R(), h: 225 * z * (.65 + .45 * sin(-a)), w: 84, grow: .11, hot: .66, k: .6, fade: .55}; }); 火.flames(s, rim, {seed: 10, pal: PAL.真鍮, cover: .3});
  火.motes(s, 150, 11, r => { const w = r() * TAU, v = 80 + 230 * r() ** 1.2, l = .4 + .6 * r(), z = 3 + 8 * r() ** 2; return t => { const q = t - HIT, j = q / l; if (j <= 0 || j >= 1) return null; const d = 24 + v * blast(q, 5); return {x: Q[0] + cos(w) * d, y: Q[1] + sin(w) * d * .8 - 40 * j, size: z, stretch: 2, hot: 1.05 - .5 * j, gain: 2.2 * (1 - j)}; }; }, {pal: PAL.真鍮});
  火.motes(s, 40, 12, r => { const w = r() * TAU, d = 40 + 30 * r(), t0 = HIT + .1 + .8 * r(), l = .5 + .4 * r(), z = 3 + 5 * r(); return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; return {x: C.at[0] + cos(w + j) * d, y: C.at[1] + sin(w + j) * d * .8 - 30 * j, size: z, hot: .9, gain: 1.8 * sin(j * PI)}; }; }, {pal: PAL.真鍮});
  return t => {
    const q = t - HIT, on = smooth(seg(t, .02, .30)), end = 1 - smooth(seg(t, 2.15, END)), fl = 1 + .05 * sin(t * 13) + .04 * sin(t * 23 + 1), k = (.62 * on + .25 * seg(t, .5, HIT) + (q > 0 ? .55 * exp(-q * 2.2) : 0)) * end * fl; lamp.on = k > .01; lamp.set(Q[0], Q[1] - 20, 660 * (.7 + .3 * on), 660 * (.7 + .3 * on)); lamp.u.k = k;
    ga.set((.22 * on + (q > 0 ? .35 * exp(-q * 2.4) : 0)) * end * fl, .2 + 1.2 * blast(q, 4), q > 0 ? .5 * exp(-q * 4) : 0); gc.set(.5 * smooth(seg(t, .15, .45)) * end);
    const Fs = [], Bs = [], a = smooth(seg(t, .34, .6)) * (1 - smooth(seg(t, HIT + .15, 1.9))); if (a > .01) for (let i = 0; i < 6; i++) { const g = easeOut(seg(t, .34 + .03 * i, .95)) ** 1.2, lo = .85 * smooth(seg(t, HIT - .05, 1.8)); (i % 2 ? Fs : Bs).push({p: Array.from({length: 31}, (_, m) => way(mix(lo, g, m / 30), 20 + 9 * i, i * 1.05, t)), w: 58, a: x => a * .62 * sin(min(1, .08 + .86 * x) * PI), id: i / 6, tint: x => mix(lo, g, x) ** 1.5, dark: .15}); } vl.draw(Fs); vb.draw(Bs);
    A.flash = q > 0 ? .6 * exp(-q * 5) : 0; A.turn(1 + .06 * smooth(seg(t, .6, HIT)) * end + (q > 0 ? .05 * exp(-q * 7) : 0)); A.tint = [1, 1, 1].map((v, i) => v * (1 + [.16, .10, .0][i] * on * end)); const drawn = smooth(seg(t, .4, HIT)) * end; C.px(ux * 9 * drawn, uy * 9 * drawn); C.tint = [1 - .22 * drawn, 1 - .30 * drawn, 1 - .12 * drawn];
    s.dim(.15 * smooth(seg(t, .05, .5)) * end, Q, 620);
  };
}

return { info, build };
};
