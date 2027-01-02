// 試す/enshutsu/utsusu.mjs が、VFX支部の「裂紋」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast} = yobu("舞台");
const 術 = yobu("部品_術");
const {aura} = yobu("部品_体");
const {impact, flight} = yobu("部品_当たり");
const {brush, spill, stain, spray} = yobu("部品_血");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.6, HIT: .54, HITS: [.20, .38, .54], stops: [[.565, .08]], light: .9, bloom: .32};
function build(s) {
  const {A, B, C, D} = s.actor, pal = PAL.血; A.cell(5.5, 8.5); C.cell(10.0, 8.5); B.cell(4.2, 6.0); D.cell(13.4, 10.6);
  const P = [...A.cellAt], Q = [...C.cellAt], K = C.k, c0 = [...C.at], l = hypot(c0[0] - A.at[0], c0[1] - A.at[1]) || 1, e = [(c0[0] - A.at[0]) / l, (c0[1] - A.at[1]) / l], HIT = .54, END = 1.6, BT = [.20, .38], needle = flight(s, {pal, seed: 1, half: 54 * K}), br = brush(s, {seed: 1, max: 1100}), lit = 術.pool(s, {cell: Q, R: 2.1, pal, seed: 2, dark: .25}), au = aura(s, C, pal), st = stain(s, {cell: Q, R: 1.7, seed: 3}), boom = impact(s, {pal, cell: Q, at: c0, dir: e, T: HIT, pow: .8, n: 0, run: 0, R: 2.3, seed: 20});
  const CR = s.quad({size: 10, layer: 'front', u: {k: 0, go: 0, hot: 1, veil: 1, sd: 4.3, c1: pal.core, c2: pal.mid, c3: pal.deep}, frag: `
    float h_(float n){return fract(sin(n)*437.585);}float sg_(vec2 p,vec2 a,vec2 b){vec2 q=b-a;float h=clamp(dot(p-a,q)/dot(q,q),0.,1.);return length(p-a-q*h);}
    vec4 fx(vec2 p){float r=length(p);if(r>.80)return vec4(0.);float ms=smoothstep(.765,.735,r);p+=.05*vec2(noise(p*6.+sd)-.5,noise(p*6.+sd+9.)-.5)*2.;float d=9.,d2=9.;for(int i=0;i<7;i++){float f=float(i),a=f*.8976+(h_(f*17.3+sd)-.5)*.8,mx=.70+.45*h_(f*3.1+sd),s_=0.;vec2 o=vec2(.06,-.08);for(int j=0;j<5;j++){float g=float(j);a+=(h_(f*31.7+g*11.1+sd)-.5)*1.15;float ln=.19,vis=clamp((go*mx-s_)/ln,0.,1.);if(vis<=0.)break;vec2 n=o+vec2(cos(a),sin(a))*ln;float wd=.022*(1.-s_/1.3);d=min(d,sg_(p,o,mix(o,n,vis))-wd);
      float b=a+(h_(f*5.1+g*7.7+sd)>.5?.95:-.95),v2=clamp((go*mx-s_-ln)/.2,0.,1.);if(v2>0.&&h_(f*9.1+g*2.3+sd)>.3){vec2 m=n+vec2(cos(b),sin(b))*.16*v2;d2=min(d2,sg_(p,n,m)-.006);}o=n;s_+=ln;}}
      float H=hot*(smoothstep(.024,-.006,d)*1.35+exp(-max(d,0.)/.05)*.60+smoothstep(.018,-.004,d2)*.85+exp(-max(d2,0.)/.04)*.28)*ms,v=(.58+.22*smoothstep(.2,.7,r))*ms*veil;vec3 c=vec3(.13,0.,.012)*v+mix(c3,c2,smoothstep(.04,.5,H))*H*1.15+c1*smoothstep(.70,1.35,H)*.95;return vec4(c,clamp(v+H*.5,0.,.97))*k;}`});
  const PU = [[HIT, 1], [HIT + .20, .62], [HIT + .42, .36]], VE = [[-.46, 176, 50], [-2.52, 104, 30], [.62, 82, 24]].map(([a, v, n]) => [a + (e[0] < 0 ? 0 : 0), v, n]), JET = PU.flatMap(([T, k], j) => VE.map(([a, v, n], i) => ({T: T + .018 * i, k, a: a + .05 * (j - 1), v: v * k, n: Math.round(n * (.35 + .65 * k)), id: j * 3 + i})));
  for (const o of JET) spill(s, o.n, 31 + o.id, {T: o.T, T1: .07, at: [c0[0] + cos(o.a) * 34 * K, c0[1] + sin(o.a) * 32 * K], dir: o.a, spread: .13, v0: 9.4 * o.v, up: 60, r0: 8, size: .9, K}); for (const [i, T] of BT.entries()) spill(s, 14, 50 + i, {T: T + .02, at: c0, spread: 1, v0: 420, up: 90, r0: 34, size: .7, K});
  return t => {
    const z = t - HIT, Z = max(0, z), b = z > 0 ? exp(-z * 6) : 0, off = 1 - smooth(seg(t, END - .4, END - .04)), p0 = exp(-max(0, t - BT[0]) * 9) * (t > BT[0] ? 1 : 0), p1 = exp(-max(0, t - BT[1]) * 9) * (t > BT[1] ? 1 : 0), beat = max(p0, p1);
    s.dim(.30 * smooth(seg(t, .02, .20)) * (1 - smooth(seg(t, .75, 1.15))), c0, 300 * K); boom.set(t); needle.draw(t, {a: [A.at[0] + e[0] * 30 * K, A.at[1] + e[1] * 30 * K], b: c0, T0: .03, T1: .11, op: .05, hot: 1.5, tail: .6, fade: .10}); A.flash = .3 * exp(-t * 9);
    const bl = z > 0 ? max(...PU.map(([T, k]) => t > T ? k * exp(-(t - T) * 8) : 0)) : 0; CR.on = t > .10 && z < .98; CR.set(C.at[0], C.at[1], 96 * K); CR.u.k = smooth(seg(t, .10, .15)) * (1 - smooth(seg(z, .55, .95))); CR.u.go = .24 * smooth(seg(t, .11, .17)) + .28 * smooth(seg(t, BT[0], BT[0] + .05)) + .40 * smooth(seg(t, BT[1], BT[1] + .05)) + .25 * smooth(seg(z, 0, .03)); CR.u.hot = .72 + .8 * beat + .5 * smooth(seg(t, .47, HIT)) + 1.0 * bl - .45 * smooth(seg(z, .3, .9)); CR.u.veil = 1 - .45 * smooth(seg(z, .1, .8));
    br.draw(z > 0 ? JET.flatMap(o => spray(t, {at: c0, a: o.a, T: o.T, v: o.v, n: 6, w: 10 + 8 * o.k, K, id: o.id, hot: 1.7 * o.k})) : []);
    st.set({k: z > 0 ? 1 : 0, g: .9 * blast(Z, 13), e: smooth(seg(z, .45, 1.0)), lit: bl}); lit.set((.30 * beat + .9 * bl) * off); au.set((.45 * beat + .8 * bl) * off, 232, 260); C.flash = z > 0 ? .55 * exp(-z * 14) : 0; C.px(3.4 * (p0 + p1) * sin(t * 130) * K + e[0] * 8 * (z > 0 ? exp(-z * 8) * min(1, z / .03) : 0) * K, 0);
  };
}

return { info, build };
};
