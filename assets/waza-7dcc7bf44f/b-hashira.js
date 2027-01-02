// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_柱」から作った。ここは直さない
export default (yobu) => {
const {mix} = yobu("舞台");
const {RAMP, palU} = yobu("部品_流");
const {hypot} = Math;
const SHAFT = RAMP + `
vec4 fx(vec2 p){float x=p.x,L=col.a;if(col.g<=0.)return vec4(0.);float tp=mix(mix(.62,1.,smoothstep(0.,.45,x)),1.,sf)*mix(1.,mix(.05,.86,sf),smoothstep(1.-min(.34,ftl/max(L,.3)),1.,x)),Y=p.y/tp,a=abs(Y);if(a>1.)return vec4(0.);
  float s1_=noise(vec2(Y*wpx*.045+col.b*7.3+sd,x*L*.8-t*8.)),s2_=noise(vec2(Y*wpx*.13+col.b*13.1,x*L*1.5-t*14.)),s3_=noise(vec2(Y*wpx*.30+col.b*3.7,x*L*2.2-t*20.));
  float core=exp(-Y*Y*cw),body=pow(max(1.-Y*Y,0.),1.35)*(.16+.60*smoothstep(.34,.90,s1_)+.62*pow(smoothstep(.42,.95,s2_),2.)+.5*pow(smoothstep(.5,1.,s3_),3.)),ft=exp(-(1.-x)*L*1.7);
  float H=(core*1.05+body*.95)*mix(.30,1.,smoothstep(0.,.85,x))*mix(smoothstep(0.,.22,x),smoothstep(0.,.9,x)*smoothstep(1.,.93,x),sf)*(1.+.75*ft)*col.r;return vec4(ramp(H*.92)*(.10+1.08*H)*smoothstep(0.,.10,H)*col.g,clamp(H*dark,0.,.72)*col.g);}`;
const shafts = (s, {pal, layer = 'front', max = 900, seed = 1, wpx = 40, cw = 24, dark = .34, ftl = .62, sf = 0}) => { const m = s.ribbon({max, frag: SHAFT, layer, u: {sd: seed * 3.7, wpx, cw, dark, ftl, sf, ...palU(pal)}});
  return {u: m.u, draw: L => m.draw(L.filter(o => o.a > .004 && o.to - (o.from ?? 0) > .01).map(o => { const [a, b] = o.p, f = o.from ?? 0, P = k => o.path ? o.path(k) : [mix(a[0], b[0], k), mix(a[1], b[1], k)], n = o.path ? 18 : 6, p = Array.from({length: n + 1}, (_, i) => P(mix(f, o.to, i / n))); let l = 0; for (let i = 1; i <= n; i++) l += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return {p, w: o.w, c: [o.heat ?? 1, o.a, o.x ?? 0, l / 100]}; }))}; };
const ZONE = RAMP + `
vec4 fx(vec2 p){vec2 q=abs(p)*S;float b=max(q.x,q.y),e=b-hf_,n=noise(p*S*3.+sd),m=fbm(p*S*2.1+vec2(sd,-t*.5)),in_=smoothstep(.03,-.03,e),ln=exp(-abs(e)*40.),l2=exp(-abs(e+.13)*64.)*in_,co=smoothstep(.50,1.,min(q.x,q.y)/hf_),mid=exp(-min(q.x,q.y)*46.)*in_,out_=exp(-max(e,0.)*3.6)*(1.-in_);
  float sw=smoothstep(go*1.5,go*1.5-.45,length(p*S)/(hf_*1.42)+n*.25);float H=(in_*(.09+(.20+.55*m)*press+.14*pow(b/hf_,4.))+ln*(.62+.75*co)+l2*(.18+.5*co)+mid*(.20+.35*press)+out_*(.10+.42*press))*sw*smoothstep(S,S*.72,b);
  return vec4(ramp(H*.95)*(.12+1.05*H)*smoothstep(0.,.10,H)*k,clamp(H*.34,0.,.55)*k);}`;
const zone = (s, {cell, pal, half = 1, seed = 1}) => { const S = half * 2.1, m = s.decal({cell, size: S * 2, frag: ZONE, u: {S, hf_: half, k: 0, go: 1, press: 0, sd: seed * 2.9, ...palU(pal)}}); return {set(k, {go = 1, press = 0, hf = half} = {}) { m.on = k > .003; if (m.on) Object.assign(m.u, {k, go, press, hf_: hf}); }}; };

return { shafts, zone };
};
