// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_日食」から作った。ここは直さない
export default (yobu) => {
const {palU} = yobu("部品_流");
const SUN = `
vec4 fx(vec2 p){float r=length(p),aa=.006;vec2 d=p/max(r,1e-4),mo=p-off*R0;float rm=length(mo),M=smoothstep(R0+aa,R0-aa,rm)*moon*mix(1.,smoothstep(2.7*R0,1.25*R0,r),smoothstep(.35,1.3,length(off)));vec3 c=vec3(0.);
  float s_=smoothstep(R0*.97+aa,R0*.97-aa,r),mu=sqrt(max(0.,1.-r*r/(R0*R0)));c+=mix(s2*1.1,s1*1.5,mu)*s_*sun;
  float q=max(0.,r-R0)/R0,a=noise(d*2.5+sd),b=noise(d*6.1+sd*2.3),f=pow(clamp(a*1.3-.22,0.,1.),1.6)+.40*pow(b,3.),fi=.30+.52*noise(d*19.+vec2(q*.55,sd))+.52*pow(noise(d*47.+vec2(-q*.8,sd*1.7)),1.6),br=1.+.05*sin(t*2.3+a*9.);
  float in_=exp(-q*7.5)*.95,mid=exp(-q*(1.60-.95*f)/max(.2,br))*(.07+1.0*f)*fi,hz=.07*exp(-q*.75);float C=(in_*(.45+.75*fi)+mid+hz)*smoothstep(1.,.62,r);
  vec3 cc=mix(s3,s2,smoothstep(.02,.45,C))*C+s1*pow(C,2.2)*.60;c+=cc*(cor*(1.-s_)+sun*.22*(1.-s_));
  c*=1.-M;
  float li=exp(-pow((rm-R0)/(.007),2.))*cor*moon*smoothstep(.9,.05,length(off));c+=s1*li*.55*(1.-.5*M);
  vec2 u=p-vec2(cos(da),sin(da))*R0*.985;float ru=length(u);c+=dia*(s1*(exp(-ru*ru*900.)*3.+exp(-ru*ru*70.)*.7)+s2*exp(-ru*9.)*.5+s1*(exp(-abs(u.y)*150.)*exp(-abs(u.x)*5.)+.6*exp(-abs(u.x)*170.)*exp(-abs(u.y)*8.))*.9)*smoothstep(1.,.7,r);
  return vec4(c,max(M*.97,min(.6,max(c.r,c.b)*.35)))*k;}`;
const eclipse = (s, {R, pal, seed = 1, wide = 4.6}) => { const q = s.quad({size: R * wide * 2, layer: 'floor', frag: SUN, u: {R0: 1 / wide, sun: 0, cor: 0, off: [2, 0], moon: 0, dia: 0, da: 0, sd: seed * 2.77, k: 1, ...palU(pal)}}), fq = s.quad({size: 10, layer: 'front', frag: `vec4 fx(vec2 p){float r=length(p);return vec4((s2*exp(-r*r*5.)*.42+s1*exp(-r*r*26.)*.35)*k*smoothstep(1.,.6,r),0.);}`, u: {k: 0, ...palU(pal)}}); return {set(x, y, o) { const k = o.k ?? 1; q.on = k > .003; if (!q.on) { fq.on = false; return; } q.set(x, y, R * wide * 2); Object.assign(q.u, o); const a = o.da ?? 0; fq.on = (o.dia ?? 0) > .02; fq.u.k = (o.dia ?? 0) * k; fq.set(x + Math.cos(a) * R, y - Math.sin(a) * R, R * 2.6); }}; };
const KIZAMI = `float h1(float n){return fract(sin(n*127.13+4.7)*43758.5453);}float ln_(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
float ji(vec2 u,float i){float a=h1(i*7.3),b=h1(i*5.1+2.),c=h1(i*3.7+5.),e=h1(i*9.1+8.),x=a<.5?.30:.70,d=ln_(u,vec2(x,.06),vec2(x,.94));d=min(d,ln_(u,vec2(x,.20+.3*c),vec2(1.-x,.10+.5*e)));if(b>.3)d=min(d,ln_(u,vec2(x,.55+.3*e),vec2(1.-x,.92-.4*c)));if(b<.5)d=min(d,ln_(u,vec2(.15,.5),vec2(.85,.5+.2*(a-.5))));if(c>.6)d=min(d,ln_(u,vec2(1.-x,.35),vec2(1.-x,.75)));return d;}
vec4 fx(vec2 p){p.y=-p.y;vec2 P=p*RM;float r=length(P),th=atan(P.y,P.x)/6.2831853+.5;if(r<r0-.06||r>r1+.06)return vec4(0.);float i=floor(th*N),f=fract(th*N),sec=floor(th*3.),T=sec<1.?ts.x:sec<2.?ts.y:ts.z,lag=fract(th*3.)*.07,q=T-lag;if(q<0.)return vec4(0.);
  vec2 u=vec2(f*1.5-.25,(r-r0)/(r1-r0));float d=(u.x>0.&&u.x<1.)?ji(u,i+3.):9.,w=.085,g=smoothstep(w,w-.05,d),hot=exp(-q*7.),em=.16*exp(-q*1.2)+.05,ed=exp(-pow((abs(r-(r0+r1)*.5)-(r1-r0)*.5-.03)/.012,2.)),sh=smoothstep(w+.10,w,d);
  float H=(g*1.3+ed*.8)*(hot*1.9+em)+exp(-max(0.,d-w)*9.)*.35*hot*step(d,8.);return vec4((mix(s3,s2,min(1.,H*1.2))*H+s1*pow(H,2.)*.5)*k,(max(sh*.70,ed*.6))*k*(1.-.3*hot));}`;
const inscribe = (s, {cell, r0 = 1.42, r1 = 1.76, n = 33, pal}) => { const RM = r1 + .12, m = s.decal({cell, size: RM * 2, div: 30, frag: KIZAMI, u: {RM, r0, r1, N: n, ts: [-1, -1, -1], k: 0, ...palU(pal)}}); return {set(ts, k) { m.on = k > .003 && ts.some(x => x > 0); if (!m.on) return; m.u.ts = ts; m.u.k = k; }}; };
const shadeBand = s => { const r = s.ribbon({max: 200, layer: 'floor', frag: 'vec4 fx(vec2 p){float a=smoothstep(1.,.25,abs(p.y))*smoothstep(0.,.10,p.x)*smoothstep(1.,.62,p.x);return vec4(0.,0.,0.,a*col.a);}'}); return {draw(p, w, a) { r.draw(a > .003 && p.length > 1 ? [{p, w, c: [0, 0, 0, a]}] : []); }}; };

return { eclipse, inscribe, shadeBand };
};
