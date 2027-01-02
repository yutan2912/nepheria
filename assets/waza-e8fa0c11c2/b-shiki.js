// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_術式」から作った。ここは直さない
export default (yobu) => {
const {RAMP, palU} = yobu("部品_流");
const MURK = RAMP + `
vec4 fx(vec2 p){float r=length(p);if(r>1.)return vec4(0.);float n=fbm(p*2.3+vec2(sd,-t*.8)),m=noise(vec2(p.x*7.+sd+n*3.,p.y*15.-t*5.)),z=noise(vec2(p.x*30.+sd,floor((p.y+t*1.9)*34.)*3.7)),q=noise(vec2(p.x*6.+sd,t*7.));
  float rg=smoothstep(1.,.30,r+(n-.5)*.75),un=smoothstep(wy,wy-.10,p.y),d=rg*smoothstep(.30,.66,n*.70+m*.38)*un*k;
  float L=exp(-pow((p.y-wy)*30.,2.)),g=exp(-abs(p.y-wy)*8.)*step(0.,1.),hx=smoothstep(.96,.12,abs(p.x));float H=(L*1.25+g*.34*(.5+q))*hx*w;
  return vec4(mix(vec3(.035,.02,.07),vec3(.24,.14,.36),m)*d+s2*pow(z,8.)*d*1.9+ramp(H)*H*1.7,clamp(d*.86+H*.45,0.,.9));}`;
const murk = (s, {pal, seed = 1, layer = 'front'}) => { const m = s.quad({size: 10, layer, frag: MURK, u: {k: 0, wy: 1, w: 0, sd: seed * 2.3, ...palU(pal)}}); return {u: m.u, set([x, y], K, o) { m.on = o.k > .003 || o.w > .003; if (!m.on) return; m.set(x, y, 216 * K, 216 * K); Object.assign(m.u, o); }}; };
const LATT = RAMP + `
vec2 h22(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
vec4 vor(vec2 x,out vec2 cv){vec2 n=floor(x),f=x-n;float a=9.,b=9.,id=0.;vec2 cr_=vec2(0.);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),h=h22(n+g),r=g+.10+.80*h-f;float d=dot(r,r);if(d<a){b=a;a=d;id=fract(h.x*7.31+h.y*3.7);cr_=r;}else if(d<b)b=d;}cv=cr_;return vec4(sqrt(b)-sqrt(a),id,sqrt(a),0.);}
vec4 fx(vec2 p){float R=length(p);if(R>1.)return vec4(0.);vec2 q=(p-hp-mv)/(1.+push)+hp,cv,c2;float d=length(q-hp);vec4 v=vor(q*3.3+sd,cv),w=vor(q*6.1-sd*1.7,c2);float e=v.x,id=v.y,cd=length(q*vec2(1.05,.92)+cv/3.3),in_=step(cd+(id-.5)*.34,.60),on=smoothstep(id*.72,id*.72+.28,bd)*in_*smoothstep(1.,.90,R);if(on<=0.)return vec4(0.);
  float c=smoothstep(cr,cr-.10,d),hot=exp(-max(cr-d,0.)*4.)*c,b=clamp((br*1.9-d*.55-id*.35)/.5,0.,1.),gap=.02+.70*b*b,body=smoothstep(gap,gap+.04,e),aa=fwidth(e),ln=smoothstep(.055+aa,.012,max(e-gap,0.))*step(gap*.5,e),gw=exp(-abs(e-gap)*(e<gap?60.:9.))*(1.-b*b),fl=noise(q*4.+vec2(0.,t*.9)+sd);
  float a=id*6.283,fc=dot(-cv,vec2(cos(a),sin(a)))*.9+.5,li=(.05+.42*pow(clamp(fc,0.,1.),2.2)+.10*fl)*body*(1.-b*b*.85),in2=exp(-w.x*26.)*.34*body*(1.-b)*(1.-c);
  vec3 o=(g3+g2*1.15*li)*li*1.5+g2*(gw*.20+in2)*(1.-c*.6)+(g2*.5+g1*.8)*ln*(.55+.35*fl)*(1.-c);o+=ramp((ln*.9+gw*.35)*(.75+1.1*hot))*(ln+gw*.35)*c*(.8+2.6*hot)*(1.-b*b)+(s2*.5+s1*.5)*li*c*b*(1.-b)*1.6;
  float lf=1.-b*b*b;return vec4(o*on*k*lf,clamp((li*.75+ln*.35)*on,0.,.7)*k*lf*lf);}`;
const lattice = (s, {pal, own, seed = 1, layer = 'front'}) => { const m = s.quad({size: 10, layer, frag: LATT, u: {k: 0, bd: 0, cr: -1, br: 0, push: 0, hp: [0, 0], mv: [0, 0], sd: seed * 4.7, ...palU(pal), g1: own.core, g2: own.mid, g3: own.deep}}); return {u: m.u, set([x, y], S, o) { m.on = o.k > .003; if (!m.on) return; m.set(x, y, S, S); Object.assign(m.u, o); }}; };

return { murk, lattice };
};
