// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_弦」から作った。ここは直さない
export default (yobu) => {
const {RAMP, palU} = yobu("部品_流");
const {max, min} = Math;
const CORD = RAMP + `vec4 fx(vec2 p){float x=p.x,y=abs(p.y),c=exp(-p.y*p.y*64.)*1.55+exp(-p.y*p.y*10.)*.55+exp(-y*4.)*.20*smoothstep(1.,.55,y),e=smoothstep(0.,.05,x)*smoothstep(1.,.97,x)*mix(1.,pow(x,1.5)*1.45,col.b),n=.78+.42*noise(vec2(x*12.-t*14.+col.a*9.,col.a*5.)),H=c*e*n*col.r;return vec4(ramp(H*.9)*(.05+1.05*H)*col.g,clamp(H*.36,0.,.72)*col.g);}`;
const cord = (s, {pal, seed = 1, max: M = 900, layer = 'front', N = 30}) => { const m = s.ribbon({max: M, frag: CORD, layer, u: palU(pal)}); return {draw: L => m.draw(L.filter(o => o && o.a > .004 && (o.to ?? 1) - (o.from ?? 0) > .006).map(o => { const a = max(0, o.from ?? 0), b = min(1, o.to ?? 1); return {p: Array.from({length: N + 1}, (_, i) => o.path(a + (b - a) * i / N)), w: o.w, c: [o.heat ?? 1, o.a, o.head ?? 0, (o.x ?? 0) + seed * .37]}; }))}; };
const VIB = RAMP + `vec4 fx(vec2 p){float x=p.x,y=p.y,n=floor(col.a),sd=fract(col.a)*40.,e=sin(3.14159*x*n),A=col.b*abs(e),hair=exp(-pow(y*hw/1.7,2.)),ed=exp(-pow((abs(y)-A)*hw/2.4,2.))*smoothstep(.02,.12,A),fl=smoothstep(A+.02,A*.35,abs(y))*smoothstep(.01,.06,A),st=.45+.75*noise(vec2(y*hw*.30+sd,x*3.-t*2.)),nw=exp(-pow((y-e*col.b*sin(t*(74.+sd)+sd))*hw/2.6,2.))*smoothstep(.02,.08,col.b),gl=exp(-abs(y)*7.)*.11*smoothstep(1.,.4,abs(y));
  float tip=smoothstep(0.,.05,x)*smoothstep(1.,.95,x),H=(hair*mix(1.5,.55,smoothstep(0.,.25,A))+ed*.62+fl*st*.13+nw*1.05+gl)*col.r*tip;return vec4(ramp(H*.82)*(.05+1.0*H)*col.g,clamp(H*.34,0.,.7)*col.g);}`;
const strings = (s, {pal, seed = 1, W = 90, layer = 'front', max: M = 160}) => { const m = s.ribbon({max: M, frag: VIB, layer, u: {hw: W / 2, ...palU(pal)}}); return {draw: L => m.draw(L.filter(o => o && o.op > .004).map(o => ({p: Array.from({length: 9}, (_, i) => [o.a[0] + (o.b[0] - o.a[0]) * i / 8, o.a[1] + (o.b[1] - o.a[1]) * i / 8]), w: W, c: [o.heat ?? 1, o.op, o.amp, (o.n ?? 1) + (((o.x ?? 0) * .137 + seed * .061) % .9)]})))}; };
const SWSH = RAMP + `vec4 fx(vec2 p){float x=p.x,o=.5+.5*p.y*col.b,s=noise(vec2(p.y*7.+col.a*7.,x*1.1+col.a)),q=noise(vec2(p.y*24.-col.a*3.,x*1.8)),e=smoothstep(1.,.88,abs(p.y))*smoothstep(0.,.45,x),b=pow(x,1.8)*(.10+.90*pow(o,2.))*(.25+.6*s+.5*q),r=exp(-pow((1.-o)*11.,2.))*pow(x,1.3)*1.1,H=(b*1.1+r)*col.r*e;return vec4(ramp(H*.85)*(.04+1.0*H)*col.g,clamp(H*.32,0.,.7)*col.g);}`;
const swoosh = (s, {pal, seed = 1, max: M = 500, layer = 'front'}) => { const m = s.ribbon({max: M, frag: SWSH, layer, u: palU(pal)}); return {draw: L => m.draw(L.filter(o => o && o.a > .004 && o.p.length > 2).map(o => ({p: o.p, w: o.w, c: [o.heat ?? 1, o.a, o.side ?? 1, (o.x ?? 0) + seed * .37]})))}; };

return { cord, strings, swoosh };
};
