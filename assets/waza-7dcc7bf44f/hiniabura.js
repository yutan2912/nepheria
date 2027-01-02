// 試す/enshutsu/utsusu.mjs が、VFX支部の「火に油」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, rng, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, atan2, sqrt} = Math, TAU = PI * 2;
const info = {sec: 2.4, HIT: .52, light: .6, bloom: .22};
function build(s) {
  const {A, B, C, D} = s.actor, HIT = .52, END = 2.4; A.cell(4.5, 8.5); C.cell(10.5, 8.5); D.cell(13.5, 5.5); B.cell(3.5, 11.5);
  const P = [A.at[0] + 36, A.at[1] - 10], Q = [C.at[0] - 8, C.at[1] - 4], L = hypot(Q[0] - P[0], Q[1] - P[1]), ux = (Q[0] - P[0]) / L, uy = (Q[1] - P[1]) / L, a0 = atan2(uy, ux), on = (a, d) => ground(C.cellAt[0] + cos(a) * d, C.cellAt[1] + sin(a) * d);
  const hush = t => 1 - .72 * smooth(seg(t, .27, .40)) * (1 - smooth(seg(t, HIT - .02, HIT + .03)));
  const oil = s.decal({cell: C.cellAt, size: 3.2, frag: 火.HEAT + `vec4 fx(vec2 p){float r=length(p),n=fbm(p*2.3+5.),m=fbm(p*5.+n*2.+t*.15),a=atan(p.y,p.x),e=go*(.62+.38*noise(vec2(a*1.9+4.,2.)))-(r+(n-.5)*.42);if(e<0.||r>1.)return vec4(0.);float b=smoothstep(0.,.05,e),rim=exp(-e*e*420.),sh=pow(ridge(p*2.1+m*1.5+vec2(0.,t*.2)),5.);vec3 c=s3*(.7+m)+s2*(sh*.85+rim*.75)+s1*pow(sh,3.)*.5+heat(fi*(.35+.75*m))*fi*(.25+1.1*pow(m,2.))*1.6;float w=smoothstep(0.,.25,(1.-gone*1.3)+(n-.5)*.6);return vec4(c*b*w,b*w*.82);}`, u: {go: 0, fi: 0, gone: 0, ...術.palU(PAL.油), ...火.heatU()}});
  火.burning(s, C, 5, {T: HIT + .10, first: 3, T1: END, h: 176, r: .66, fat: .46, a0: -.92, seed: 4, glow: 1.2, hk: t => t < HIT ? .72 * hush(t) : 1 + .35 * exp(-(t - HIT) * 3)});
  const jet = 術.liquid(s, {pal: PAL.油, seed: 2, flow: 14}), jet2 = 術.liquid(s, {pal: PAL.油, seed: 5, flow: 17});
  術.drops(s, 70, 3, (r, i) => { const k = r(), t0 = .10 + .15 * k + .03 * r(), l = .16 + .22 * r(), o = (r() - .5) * 120, z = 3 + 6 * r() ** 2; return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const d = L * k + 190 * q; if (d > L + 20) return null; return {x: P[0] + ux * d - uy * o * j, y: P[1] + uy * d + ux * o * j + 160 * q * q, size: z * (1 - .4 * j), lit: .5}; }; }, {pal: PAL.油});
  術.drops(s, 90, 4, r => { const w = a0 + (r() + r() - 1) * 2.2, v = 70 + 210 * r(), up = 60 + 190 * r(), l = .3 + .3 * r(), z = 3 + 7 * r() ** 2, t0 = .24 + .12 * r(); return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; return {x: Q[0] + cos(w) * v * q * 2.4, y: Q[1] + sin(w) * v * q * 1.3 - up * q + 620 * q * q, size: z * (1 - .3 * j), lit: .5}; }; }, {pal: PAL.油});
  const R = rng(7), big = Array.from({length: 26}, (_, i) => { const a = i * 2.399, d = 1.12 * sqrt((i + .5) / 26), f = sin(a) * d > .16, z = (.8 + .4 * R()) * (1.25 - .62 * d); return {f, y: sin(a) * d, o: {at: on(a, d), T0: HIT + .05 * d, T1: HIT + .52 + .34 * R(), h: (f ? 104 : 285) * z, w: 128, grow: .06, hk: t => 1 + .55 * exp(-(t - HIT) * 6), hot: 1.02, fade: .4}}; }).sort((p, q) => p.y - q.y);
  火.flames(s, big.filter(x => !x.f).map(x => x.o), {seed: 8}); 火.flames(s, big.filter(x => x.f).map(x => x.o), {seed: 9, layer: 'front', cover: .45});
  火.puffs(s, 34, 10, (r, i) => { const a = r() * TAU, d = 20 + 90 * r(), t0 = HIT + .02 + .22 * r(), l = .9 + .55 * r(), z = 100 + 90 * r(), up = 210 + 150 * r(); return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const e = easeOut(j); return {x: C.foot[0] + cos(a) * d * (.4 + 1.1 * e), y: C.foot[1] - 30 - up * e + sin(a) * d * .4, size: z * (.4 + 1.0 * e), life: (1 - j) ** .8, lit: [C.foot[0], C.foot[1] - 60], shine: 2.6 * (1 - j) ** 2, hot: 2.8 * exp(-q * 5)}; }; }, {layer: 'floor', op: .78});
  const sp = Array.from({length: 12}, (_, i) => { const a = i / 12 * TAU + .4 * R(), d = 1.0 + .75 * R(), t = .26 + .14 * R(); return {a, d, t, up: 90 + 130 * R(), to: on(a, d), f: sin(a) > .1}; });
  火.motes(s, 12 * 9, 11, (r, i) => { const b = sp[i % 12], lag = (i / 12 | 0) * .014, z = 17 - (i / 12 | 0) * 1.4; return t => { const j = (t - HIT - lag) / b.t; if (j <= 0 || j >= 1) return null; return {x: mix(C.foot[0], b.to[0], j), y: mix(C.foot[1] - 20, b.to[1], j) - b.up * 4 * j * (1 - j), size: z, stretch: 1, hot: 1.1 - lag * 5, gain: 1.9 - lag * 9}; }; });
  火.flames(s, sp.map(b => ({at: b.to, T0: HIT + b.t, T1: HIT + b.t + .55 + .4 * R(), h: 66 + 34 * R(), w: 62, grow: .08, hot: .96})), {seed: 12});
  火.motes(s, 220, 13, r => { const a = r() * TAU, v = 60 + 260 * r() ** 1.2, up = 120 + 420 * r() ** 1.2, l = .3 + .55 * r(), z = 3 + 9 * r() ** 2; return t => { const q = t - HIT, j = q / l; if (j <= 0 || j >= 1) return null; const [x, y] = on(a, .3); return {x: x + cos(a) * v * blast(q, 6), y: y + sin(a) * v * .5 * blast(q, 6) - up * blast(q, 4) * .8 + 170 * q * q, size: z * (1 - .4 * j), stretch: 2.4, hot: 1.12 - .7 * j, gain: 2.4 * (1 - j)}; }; });
  火.sparksUp(s, {at: () => C.foot, n: 150, r: 90, T: HIT, dur: 1.4, h: 380, life: 1, size: 8, seed: 14});
  const gl = 術.pool(s, {cell: C.cellAt, R: 2.1, seed: 5});
  return t => {
    const q = t - HIT, f = t - .10, go = seg(t, .10, .22), off = seg(t, .26, .36);
    const mk = (w, am, ph) => [{p: Array.from({length: 25}, (_, i) => { const m = mix(off, go, i / 24), o = am * sin(m * 7 - t * 32 + ph) * sin(m * PI); return [P[0] + ux * L * m - uy * o, P[1] + uy * L * m + ux * o]; }), w: x => w * (.45 + .55 * sin(min(1, .1 + x) * PI * .9)), c: () => [.45, 1, 1, 0]}]; if (f > 0 && off < .98) { jet.draw(mk(46, 4, 0)); jet2.draw(mk(20, 11, 2)); } else { jet.draw([]); jet2.draw([]); }
    oil.on = t > .22 && t < END; oil.u.go = 1.0 * easeOut(seg(t, .22, .50)) + .25 * blast(q, 7); oil.u.fi = q > 0 ? 1.0 * exp(-q * 1.3) * smooth(seg(q, 0, .16)) + .12 : .14; oil.u.gone = smooth(seg(t, 1.6, END));
    gl.set((q < 0 ? .5 * hush(t) : .4 + .6 * exp(-q * 4)) * (1 - smooth(seg(t, 1.8, END))), .15 + 1.0 * blast(q, 5), q > 0 ? 1.0 * exp(-q * 5) : 0);
    A.px(f > 0 ? -9 * exp(-f * 9) : 0, 0); if (q > 0) { C.flash = .8 * exp(-q * 10); C.turn(1 + .07 * exp(-q * 9)); } else C.px(6 * exp(-max(0, t - .22) * 9) * (t > .22), 0);
    s.dim(.12 * smooth(seg(t, .26, .42)) * (1 - smooth(seg(t, 1.3, 2.1))), Q, 700);
  };
}

return { info, build };
};
