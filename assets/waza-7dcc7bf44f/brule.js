// 試す/enshutsu/utsusu.mjs が、VFX支部の「ブリュレ」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, rng, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min} = Math, TAU = PI * 2;
const info = {sec: 2.9, HIT: 1.25, light: .6, bloom: .22};
const CRUST = 火.HEAT + `
vec2 pt(vec2 i){return i+.5+(vec2(hash(i+1.7),hash(i+8.3))-.5)*.86;}
float edge(vec2 g){vec2 i=floor(g),b=vec2(0.);float m=9.,e=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 j=i+vec2(x,y),d=pt(j)-g;float l=dot(d,d);if(l<m){m=l;b=j;}}vec2 s=pt(b);for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 j=i+vec2(x,y);if(abs(j.x-b.x)+abs(j.y-b.y)<.5)continue;vec2 o=pt(j);e=min(e,dot(.5*(s+o)-g,normalize(o-s)));}return e;}
float skin(vec2 p){float n=fbm(p*3.+sd);return fbm(p*5.5+n*1.8+vec2(0.,t*.10*(1.-cr)))*.65+ridge(p*2.3+n+sd)*.35;}
vec4 fx(vec2 p){
  float r=length(p),n=fbm(p*2.7+sd),m=fbm(p*7.+sd*2.+n);if(r>1.)return vec4(0.);
  float rim=.86+(n-.5)*.42,in_=smoothstep(rim,rim-.10,r),o=(rim-r)/rim+(m-.5)*.34,g=go*1.35-o,cov=smoothstep(0.,.09,g)*in_,fr=exp(-g*g*170.)*in_*(1.-cr);
  float h=skin(p);vec2 e=vec2(.018,0.),d=vec2(skin(p+e.xy)-h,skin(p+e.yx)-h)/e.x;vec3 N=normalize(vec3(-d*.34,1.));
  float sp=pow(max(dot(N,normalize(vec3(-.30,.55,.80))),0.),26.),sp2=pow(max(dot(N,normalize(vec3(.5,.35,.75))),0.),12.),dk=smoothstep(.15,1.1,g+(m-.5)*.5);
  vec3 c=mix(vec3(.62,.27,.045),vec3(.13,.042,.012),dk*.8+(h-.5)*.5)*(.55+.9*h)+vec3(1.,.80,.46)*sp*.95+vec3(.9,.42,.10)*sp2*.28;
  float w=edge(p*4.6+n*.7+sd),cw=smoothstep(.060,.0,w-.012)*step(.001,cr)*smoothstep(0.,.25,cr*1.4-r+.1),gl=exp(-w*w*90.)*cr;
  c=c*(1.-cw*.9)+heat(.55+.5*ho)*(cw*1.5+gl*.38)*ho+heat(clamp(fr*1.0+.12,0.,1.))*fr*1.35+heat(.36)*pow(m,3.)*1.6*(1.-dk)*cov;
  float A=max(cov*.93,fr*.7)*smoothstep(0.,.3,(1.-gone*1.35)+(m-.5)*.7);return vec4(c*A,A);
}`;
function build(s) {
  const {A, B, C, D} = s.actor, HIT = 1.25; A.cell(5.5, 8.5); C.cell(10.5, 8.5); D.cell(13.5, 5.5); B.cell(4, 11.5);
  const at = () => C.cellAt, [au, av] = A.cellAt, [cu, cv] = at(), way = Math.atan2(cv - av, cu - au), R0 = 1.02, END = 2.9, on = (a, r) => ground(at()[0] + cos(a) * r, at()[1] + sin(a) * r);
  const FAR = Math.hypot(cu - au, cv - av), way_ = k => { const d = mix(.45, FAR - R0, k), o = .13 * sin(k * 9.5) * (1 - k); return ground(au + cos(way) * d - sin(way) * o, av + sin(way) * d + cos(way) * o); }, tr = 火.trail(s, {layer: 'floor', seed: 3});
  火.motes(s, 110, 4, r => { const k = r(), t0 = .30 * k, l = .25 + .5 * r(), z = 3 + 7 * r() ** 2, o = (r() - .5) * 60; return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const [x, y] = way_(k); return {x: x + o * j, y: y - 46 * easeOut(j) * (.6 + z / 7), size: z * (1 - .4 * j), hot: 1 - .7 * j, gain: 1.8 * (1 - j)}; }; }, {layer: 'floor'});
  const crust = s.decal({cell: at(), size: 3.3, frag: CRUST, u: {go: 0, cr: 0, ho: 0, gone: 0, sd: 3.1, ...火.heatU()}});
  const list = Array.from({length: 26}, (_, i) => { const a = way + PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) / 26 * TAU, T0 = .30 + .30 * Math.ceil(i / 2) / 13, z = .7 + .5 * ((i * 7) % 5) / 4; return {a, o: {at: t => on(a, mix(R0, .74, smooth(seg(t, .6, HIT))) + .03 * sin(t * 5 + i)), T0, T1: HIT + .34 + .12 * (i % 3), h: (sin(a) > .1 ? 62 : 138) * z, w: 96, k: 1, hk: t => 1 + .45 * smooth(seg(t, .7, HIT))}}; });
  const back = list.filter(x => sin(x.a) <= .1).sort((p, q) => sin(p.a) - sin(q.a)), front = list.filter(x => sin(x.a) > .1).sort((p, q) => sin(p.a) - sin(q.a));
  火.flames(s, back.map(x => x.o), {seed: 5, wd: .8}); 火.flames(s, front.map(x => x.o), {seed: 6, wd: .8, layer: 'front', cover: .6});
  const v = 火.veil(s, {layer: 'floor', k: .8, seed: 2}), vf = 火.veil(s, {k: .6, seed: 5});
  火.puffs(s, 26, 7, r => { const a = r() * TAU, d = .3 + .6 * r(), t0 = .55 + 1.3 * r(), l = .9 + .5 * r(), z = 74 + 62 * r(); return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const [x, y] = on(a, d); return {x: x + 16 * sin(q * 2 + a), y: y - 190 * j - 24, size: z * (.5 + .9 * j), life: min(1, q * 5) * (1 - j) ** .8 * .9, lit: [x, y + 50], shine: 1.8 * (1 - j) ** 2, hot: .6 * (1 - j) ** 4}; }; }, {op: .42, layer: 'floor'});
  const band = 火.fireBands(s, {seed: 12}), rot = t => 2.2 * t + 7.5 * seg(t, .35, HIT + .1) ** 2.6;
  const R = rng(31), jet = Array.from({length: 15}, (_, i) => { const a = i / 15 * TAU + .5 * R(), d = .30 + .72 * R(), z = .7 + .7 * R(), f = sin(a) > .15; return {f, y: sin(a) * d, o: {at: on(a, d), T0: HIT + .05 * R(), T1: HIT + .48 + .24 * R(), h: (f ? 92 : 215) * z, w: 78, grow: .07, hk: t => 1 + .7 * exp(-(t - HIT) * 7), hot: .98, fade: .34}}; }).sort((p, q) => p.y - q.y);
  火.flames(s, jet.filter(x => !x.f).map(x => x.o), {seed: 13, wd: .8}); 火.flames(s, jet.filter(x => x.f).map(x => x.o), {seed: 14, wd: .8, layer: 'front', cover: .5});
  火.flakes(s, 90, 8, r => { const a = r() * TAU, d = .3 + .75 * r(), vx = 60 + 170 * r(), up = 170 + 290 * r(), z = 6 + 14 * r() ** 1.8, l = .55 + .5 * r(); return t => { const q = t - HIT, j = q / l; if (j <= 0 || j >= 1) return null; const [x, y] = on(a, d); return {x: x + cos(a) * vx * q * 1.6, y: y + sin(a) * vx * .6 * q - up * q + 560 * q * q, size: z * (1 - .3 * j), hot: 1.1 * (1 - j) ** 1.2, a: 1 - j ** 4, turn: q * 11}; }; });
  火.motes(s, 170, 9, r => { const a = r() * TAU, d = .2 + .8 * r(), v = 60 + 210 * r() ** 1.3, up = 120 + 330 * r() ** 1.4, l = .28 + .55 * r(), z = 3 + 8 * r() ** 2; return t => { const q = t - HIT, j = q / l; if (j <= 0 || j >= 1) return null; const [x, y] = on(a, d); return {x: x + cos(a) * v * blast(q, 6), y: y + sin(a) * v * .5 * blast(q, 6) - up * blast(q, 4) * .8 + 170 * q * q, size: z * (1 - .4 * j), stretch: 2.2, hot: 1.12 - .7 * j, gain: 2.4 * (1 - j)}; }; });
  火.burning(s, C, 3, {T: HIT + .16, T1: END, h: 205, r: .78, a0: -.833, fat: .40, step: .08, seed: 10, glow: 1.4}); 火.sparksUp(s, {at: () => C.foot, n: 110, r: 88, T: .5, dur: 1.9, h: 270, life: .9, size: 8, seed: 11});
  const hz = 火.haze(s, {size: 230});
  return t => {
    const q = t - HIT, u = crust.u; crust.on = t > .3; crust.move(...at(), 3.3); u.go = smooth(seg(t, .38, 1.16)); u.cr = q > 0 ? min(1, q * 9) : 0; u.ho = q > 0 ? .18 + 1.1 * exp(-q * 3.2) : 0; u.gone = smooth(seg(t, 2.2, END));
    const bk = smooth(seg(t, .36, .62)) * (1 - smooth(seg(q, .02, .20))); band(bk > 0 ? Array.from({length: 6}, (_, i) => { const up = i % 2, tight = smooth(seg(t, .5, HIT)), w0 = rot(t) * (up ? 1.12 : 1) + i / 6 * TAU, len = 1.5 + .7 * tight; return {p: Array.from({length: 33}, (_, m) => { const e = m / 32, a = w0 + e * len, d = mix(1.18, up ? .62 : .80, tight) * (1 + .35 * blast(q, 8) + .05 * sin(e * 8 + i)), [X, Y] = on(a, d), f = sin(a) > 0; return [X, Y - (up ? (f ? 26 : 120) : (f ? 8 : 54)) * (.35 + .65 * e) * (.4 + .6 * tight), f]; }), w: e => (9 + 34 * Math.sqrt(e) * (1.06 - e) * 1.9) * (up ? .8 : 1.1), c: e => [.5 + .65 * e, sin(min(1, e * 1.04) * PI * .96) ** .6 * bk]}; }) : []);
    const k = smooth(seg(t, 0, .34)); tr.draw(t < .62 ? [{p: Array.from({length: 22}, (_, i) => way_(mix(max(0, k - .5), k, i / 21))), w: x => 9 + 36 * x, c: x => [.35 + .75 * x, (.25 + .75 * x) * (1 - seg(t, .34, .62)), 0, 0]}] : []);
    const [x, y] = C.foot, e = smooth(seg(t, .55, 1)) * (1 - smooth(seg(t, 2.1, 2.8))); v.draw(e > 0 ? [[-52, 0, 270], [48, 2.1, 240], [2, 4, 300]].map(([d, ph, h], i) => ({p: 火.riseWay(x + d, y - 6, h, t, {ph, sway: 20}), w: k => 16 + 108 * k, a: .8 * e, id: .2 + i * .27, tint: k => .75 * (1 - k) ** 3})) : []); vf.draw([]);
    hz.set(x, y - 80, 380, 340); hz.u.k = 9 * smooth(seg(t, .4, .9)) * (1 - smooth(seg(t, 1.9, 2.6)));
    s.dim(.12 * smooth(seg(t, .3, .8)) * (1 - smooth(seg(t, 1.5, 2.2))), [x, y - 30], 420); if (q > 0) { C.px(3 * exp(-q * 9) * sin(q * 70), 0); C.flash = .7 * exp(-q * 11); }
  };
}

return { info, build };
};
