// 試す/enshutsu/utsusu.mjs が、VFX支部の「フロッタージュ」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, rng, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {sin, cos, exp, PI, max, min, hypot} = Math, TAU = PI * 2;
const info = {sec: 2.4, HIT: 1.12, light: .65, bloom: .24};
const RUB = 火.HEAT + `
float seam(vec2 q){vec2 g=floor(q),f=fract(q);float a=9.,b=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(i,j),h=vec2(hash(g+o),hash(g+o+17.3));float d=length(o+h*.85-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}
vec4 fx(vec2 p){
  float r=length(p*vec2(1.,1.04));vec2 q=rot(.62)*p;float n=fbm(p*2.4+3.),pap=noise(p*vec2(74.,70.))*.5+noise(p*150.)*.5,so=0.,ho=0.,gr0=fbm(vec2(q.x*2.6,q.y*22.)+3.);
  for(int i=0;i<4;i++){float f=float(i),c=-.60+.40*f+.05*sin(q.x*3.+f*2.),d=abs(q.y-c),dir=mod(f,2.)<.5?1.:-1.,s=(q.x*dir+1.)*.5+.07*(n-.5),k=i==0?st.x:i==1?st.y:i==2?st.z:st.w;float b=smoothstep(.31,.17,d+(n-.5)*.16);
    float gr=fbm(vec2(q.x*2.2+f*9.,q.y*26.+f*5.)),on=smoothstep(0.,.03,k*1.06-s);so=max(so,on*b*smoothstep(.20,.62,gr*.62+pap*.52));ho+=on*b*exp(-(k*1.06-s)*(3.2+2.*f*.3))*exp(-max(t-(i==0?ta.x:i==1?ta.y:i==2?ta.z:ta.w),0.)*3.4)*step(.001,k)*smoothstep(.25,.75,gr*.7+pap*.4);}
  float ed=smoothstep(1.,.62,r+(n-.5)*.34),se=seam(q*vec2(2.7,6.4)+vec2(n*2.2,fbm(q*5.)*2.4)+7.),ln=smoothstep(.12,.01,se)*smoothstep(.32,.62,noise(q*3.3+11.)),gw=exp(-se*9.),keep=smoothstep(0.,.18,(1.-gone*1.35)+(n-.5)*.7-gw*.12),fade=mix(1.,.30,smoothstep(.62,.26,length(p*vec2(.92,.72)-vec2(0.,.13))));
  so*=ed*keep;float H=ln*so*(.24+.95*hot)+gw*so*hot*.40+ho*ed*1.05+so*pow(gr0,3.)*hot*.9;
  vec3 c=vec3(.052,.046,.054)*(1.+1.6*pap)*so+heat(H)*H*1.55;
  return vec4(c*fade,clamp(so*.80+H*.4,0.,.88)*fade);}`;
function build(s) {
  const {A, B, C, D} = s.actor, HIT = 1.12, END = 2.4; A.cell(5.5, 8.5); C.cell(10.5, 8.5); D.cell(13.5, 5.5); B.cell(4, 11.5);
  const P = [A.at[0] + 40, A.at[1] - 6], Q = [C.at[0], C.at[1] - 6], on = (a, d) => ground(C.cellAt[0] + cos(a) * d, C.cellAt[1] + sin(a) * d), K = C.k;
  const dir = [cos(.62), -sin(.62)], half = 168 * K, ST = [[.30, .52], [.52, .71], [.71, .87], [.87, 1.0]];
  術.stream(s, {P, Q, T0: .04, T1: .24, n: 64, size: 62, life: .5, op: .8, hot: 1.3, shine: 1.6, seed: 2, wide: 44, rise: 40});
  const tail = 火.trail(s, {seed: 3}); 火.motes(s, 90, 4, r => { const k = r(), t0 = mix(.04, .24, k), l = .2 + .35 * r(), z = 3 + 6 * r() ** 2, o = (r() - .5) * 70; return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; return {x: mix(P[0], Q[0], k) + 60 * blast(q, 6), y: mix(P[1], Q[1], k) + o * easeOut(j) + 60 * q * q, size: z, stretch: 2, hot: 1 - .7 * j, gain: 2 * (1 - j)}; }; });
  const rub = s.quad({size: 10, frag: RUB, u: {st: [0, 0, 0, 0], ta: [.52, .71, .87, 1.0], hot: 0, gone: 0, ...火.heatU()}});
  const head = (i, k) => { const d = i % 2 ? 1 - 2 * k : 2 * k - 1, o = (-.60 + .40 * i) * half * .95; return [Q[0] + dir[0] * d * half - dir[1] * -o * -1 * -1, Q[1] + dir[1] * d * half - dir[0] * o]; };
  火.puffs(s, 72, 5, (r, i) => { const m = i % 4, k = r(), t0 = mix(...ST[m], k), l = .3 + .4 * r(), z = 44 + 46 * r(), ox = (r() - .5) * 40, oy = (r() - .5) * 40; return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const [x, y] = head(m, k); return {x: x + ox + dir[0] * (m % 2 ? -1 : 1) * 40 * easeOut(j), y: y + oy - 46 * j, size: z * (.5 + .8 * easeOut(j)), life: (1 - j) ** .9 * .9, lit: [x, y], shine: 2.2 * exp(-q * 8), hot: 1.6 * exp(-q * 11)}; }; }, {op: .62});
  火.motes(s, 210, 6, (r, i) => { const m = i % 4, k = r(), t0 = mix(...ST[m], k), l = .16 + .36 * r(), z = 3 + 6 * r() ** 2, w = (r() + r() - 1) * .9, v = 60 + 190 * r(), sg = m % 2 ? -1 : 1; return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const [x, y] = head(m, k), d = v * blast(q, 7), ax = dir[0] * sg * cos(w) - dir[1] * sin(w), ay = dir[1] * sg * cos(w) + dir[0] * sin(w); return {x: x + ax * d, y: y + ay * d + 200 * q * q, size: z, stretch: 2.4, hot: 1.1 - .7 * j, gain: 2.3 * (1 - j)}; }; });
  const R = rng(9), jet = Array.from({length: 14}, (_, i) => { const a = i / 14 * TAU + .5 * R(), d = .35 + .5 * R(), z = .75 + .6 * R(), f = sin(a) > .15; return {f, y: sin(a) * d, o: {at: on(a, d), T0: HIT + .04 * R(), T1: HIT + .5 + .26 * R(), h: (f ? 88 : 178) * z, w: 92, grow: .06, hk: t => 1 + .6 * exp(-(t - HIT) * 7), hot: 1.02, fade: .34}}; }).sort((p, q) => p.y - q.y);
  火.flames(s, jet.filter(x => !x.f).map(x => x.o), {seed: 10}); 火.flames(s, jet.filter(x => x.f).map(x => x.o), {seed: 11, layer: 'front', cover: .5});
  火.flakes(s, 130, 12, (r, i) => { const w = i % 4 ? -.75 + (r() + r() - 1) * .8 : r() * TAU, v = 90 + 300 * r() ** 1.3, z = 7 + 20 * r() ** 2, l = .5 + .7 * r(), ox = (r() - .3) * 120, oy = (r() - .7) * 120; return t => { const q = t - HIT - .02 * r.length, j = q / l; if (j <= 0 || j >= 1) return null; const d = v * blast(q, 4.5); return {x: Q[0] + ox + cos(w) * d, y: Q[1] + oy + sin(w) * d - 40 * q + 250 * q * q, size: z * (1 - .35 * j), hot: 1.15 * (1 - j) ** 1.3, a: 1 - j ** 3, turn: q * 9}; }; });
  火.motes(s, 150, 13, (r, i) => { const w = i % 3 ? -.75 + (r() + r() - 1) * 1.1 : r() * TAU, v = 90 + 290 * r() ** 1.3, l = .22 + .45 * r(), z = 3 + 8 * r() ** 2; return t => { const q = t - HIT, j = q / l; if (j <= 0 || j >= 1) return null; const d = v * blast(q, 7); return {x: Q[0] + 30 + cos(w) * d, y: Q[1] - 20 + sin(w) * d + 190 * q * q, size: z, stretch: 2.6, hot: 1.12 - .7 * j, gain: 2.4 * (1 - j)}; }; });
  火.puffs(s, 22, 14, r => { const a = r() * TAU, d = .2 + .6 * r(), t0 = HIT + .1 + .7 * r(), l = .8 + .4 * r(), z = 70 + 60 * r(); return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const [x, y] = on(a, d); return {x: x + 20 * j, y: y - 30 - 180 * easeOut(j), size: z * (.5 + .8 * j), life: (1 - j) * min(1, j * 6), lit: C.foot, shine: 1.5 * (1 - j) ** 2, hot: .5}; }; }, {op: .5});
  火.sparksUp(s, {at: () => C.foot, n: 90, r: 80, T: HIT, dur: .9, h: 240, life: .8, seed: 15});
  const gl = 術.pool(s, {cell: C.cellAt, R: 1.7, seed: 3});
  return t => {
    const q = t - HIT, k = ST.map(([a, b]) => smooth(seg(t, a, b)));
    rub.on = t > .3 && t < END - .3; rub.set(Q[0], Q[1], half * 2, half * 2); rub.u.st = k; rub.u.hot = .45 * smooth(seg(t, .8, HIT)) + (q > 0 ? 1.0 * exp(-q * 2.2) : 0); rub.u.gone = smooth(seg(t, HIT + .05, END - .5));
    const f = seg(t, .04, .24); tail.draw(t > .04 && t < .34 ? [{p: Array.from({length: 15}, (_, i) => { const m = mix(max(0, f - .55), f, i / 14); return [mix(P[0], Q[0], m), mix(P[1], Q[1], m) + 6 * sin(m * 12 - t * 50)]; }), w: x => 12 + 52 * x, c: x => [.25 + .5 * x, x * (1 - seg(t, .24, .34)), 0, 0]}] : []);
    gl.set((.25 * smooth(seg(t, .3, .6)) + (q > 0 ? .9 * exp(-q * 2.6) : 0)) * (1 - smooth(seg(t, 1.9, END))));
    let x = 0, y = 0; ST.forEach(([a, b], i) => { const e = seg(t, a, b); if (e > 0 && e < 1) { const g = sin(e * PI) * 7 * (i % 2 ? -1 : 1); x += dir[0] * g; y += dir[1] * g; } }); if (q > 0) { x -= 13 * exp(-q * 8); y += 5 * exp(-q * 8); C.flash = .75 * exp(-q * 11); } C.px(x, y); A.px(...[-7 * exp(-max(0, t - .06) * 9) * (t > .06), 0]);
    s.dim(.10 * smooth(seg(t, .3, .7)) * (1 - smooth(seg(t, 1.5, 2.2))), Q, 700);
  };
}

return { info, build };
};
