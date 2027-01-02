// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_居合」から作った。ここは直さない
export default (yobu) => {
const {RAMP, palU} = yobu("部品_流");
const {hypot} = Math;
const RIFT = RAMP + `
vec4 fx(vec2 p){float x=p.x,op=col.b,L=col.a,hot=col.r,n=noise(vec2(x*L*1.15+sd,2.7)),n2=noise(vec2(x*L*3.7+sd*2.,9.1+t*1.5)),pr=pow(clamp(sin(3.14159*pow(x,.88)),0.,1.),1.25);
  float y=p.y-(n-.5)*.10*op,w=op*pr*(.50+.20*(n-.5)+.045*(n2-.5)),d=(abs(y)-w)*hf,tip=smoothstep(0.,.10,x)*smoothstep(1.,.90,x);
  float in_=smoothstep(1.6,-1.6,d)*step(.004,op),rim=(exp(-abs(d)*.34)*1.5+exp(-abs(d)*.12)*.55)*mix(1.,.9+.5*n2,op),ou=exp(-max(d,0.)*.028)*.44*(.25+.75*pr)*(.45+op);
  float s1_=noise(vec2(x*L*.50-t*7.,y*5.+sd)),s2_=noise(vec2(x*L*1.5-t*13.,y*17.+sd*3.)),fl=.50*smoothstep(.50,.95,s1_)+.95*pow(smoothstep(.52,1.,s2_),2.),h1_=clamp(hot,0.,1.);
  float v=y/max(w,.02),bd=exp(-v*v*mix(15.,46.,smoothstep(.10,.42,op))),sk=noise(vec2(x*L*.34-t*9.,y*26.+sd*5.)),sl=noise(vec2(x*L*.8-t*15.,y*52.+sd*7.));
  float nb=fbm(vec2(x*L*.55+sd,y*4.2+t*.25)),st=pow(smoothstep(.80,1.,noise(vec2(x*L*9.+sd,y*34.))),3.);
  float edge=smoothstep(1.,.80,abs(p.y)),H=((rim+ou)*(.50+.55*min(hot,1.5))+in_*(hot*(.05+1.15*bd+.30*smoothstep(.45,.9,sk)+.28*pow(smoothstep(.5,1.,sl),2.))+fl*.55*(.15+h1_)+(1.-h1_)*(.10*pow(nb*1.5,3.)+1.1*st)))*tip*edge;
  vec3 c=ramp(H*.86)*(.06+1.06*H)+in_*(1.-h1_)*(s3*.30+s2*.20*pow(nb*1.4,2.))*tip;
  return vec4(c*col.g,clamp(in_*mix(.94,.45,h1_)*tip+H*.30,0.,.94)*col.g);}`;
const rift = (s, {pal, layer = 'front', half = 170, seed = 1, max = 800}) => { const m = s.ribbon({max, frag: RIFT, layer, u: {sd: seed * 3.9, hf: half, ...palU(pal)}});
  return {draw: L => m.draw(L.filter(o => o.a > .004 && hypot(o.p[1][0] - o.p[0][0], o.p[1][1] - o.p[0][1]) > 4).map(o => { const [a, b] = o.p, N = 26, l = hypot(b[0] - a[0], b[1] - a[1]); return {p: Array.from({length: N + 1}, (_, i) => [a[0] + (b[0] - a[0]) * i / N, a[1] + (b[1] - a[1]) * i / N]), w: half * 2, c: [o.hot ?? 1, o.a, o.op ?? 0, l / 100]}; }))}; };
const SWELL = RAMP + `vec4 fx(vec2 p){float pr=pow(clamp(sin(3.14159*p.x),0.,1.),.8),n=noise(vec2(p.x*col.a*.9+sd,p.y*2.)),x_=p.x*col.a,n2=noise(vec2(x_*.8-t*4.5+sd,p.y*10.)),n3=noise(vec2(x_*1.7-t*8.,p.y*25.+sd*3.)),H=exp(-p.y*p.y*5.5)*smoothstep(1.,.7,abs(p.y))*pr*mix(.62+.6*n,.20+.26*n+.95*pow(n2,2.1)+.85*pow(n3,3.),st)*col.r;return vec4(ramp(H*.85)*(.06+H)*col.g,clamp(H*.22,0.,.4)*col.g);}`;
const swell = (s, {pal, layer = 'floor', seed = 1, st = 0}) => { const m = s.ribbon({max: 300, frag: SWELL, layer, u: {st, sd: seed * 2.7, ...palU(pal)}}); return {draw: L => m.draw(L.filter(o => o.a > .004).map(({p: [a, b], w, heat = 1, a: k}) => ({p: Array.from({length: 17}, (_, i) => [a[0] + (b[0] - a[0]) * i / 16, a[1] + (b[1] - a[1]) * i / 16]), w, c: [heat, k, 0, hypot(b[0] - a[0], b[1] - a[1]) / 100]})))}; };

return { rift, swell };
};
