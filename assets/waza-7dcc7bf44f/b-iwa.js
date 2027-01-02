// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_岩」から作った。ここは直さない
export default (yobu) => {
const {RAMP, palU} = yobu("部品_流");
const {ROCK} = yobu("部品_石絵");
const CHIP = `vec4 fx(vec2 p){float n=floor(fract(id*7.31)*16.);vec2 c=vec2(mod(n,4.),floor(n/4.)),q=(c+clamp(p*vec2(1.,-1.)*.5+.5,.02,.98))/4.;vec2 w=vec2(1./3.,1.);float m=texture(im,(q+vec2(2.,0.))*w).r;if(m<.01)return vec4(0.);vec3 N=texture(im,q*w).xyz*2.-1.,b=texture(im,(q+vec2(1.,0.))*w).xyz;float a=-col.y,C=cos(a),S=sin(a);N.xy=mat2(C,S,-S,C)*N.xy;N=normalize(N);
  float df=max(dot(N,normalize(vec3(-.62,.66,.50))),0.),sky=.5+.5*N.y,bk=max(dot(N,normalize(vec3(.80,.10,.10))),0.);vec3 alb=mix(vec3(.43,.41,.42),vec3(.66,.60,.53),fract(id*13.7))*b.x*(1.+.45*b.y),k=alb*(vec3(1.22,1.13,.98)*df+vec3(.30,.35,.50)*sky*b.z+vec3(.34,.42,.66)*bk*.45+vec3(.24,.15,.08)*(1.-sky)*.8)+vec3(1.,.93,.80)*b.y*(.05+.16*df);
  k+=(s2*(.30*(1.-sky)+.95*b.y+.12)+s1*b.y*b.y*.35)*col.x;return vec4(k*m*cover,m*cover);}`;
const chips = (s, n, seed, make, {pal, layer = 'front'} = {}) => { const im = s.texture(ROCK, {mip: true}); return s.particles(n, seed * 43 + 1, (r, i) => { const f = make(r, i); return t => { const e = f(t); return e && {...e, size: e.size * 1.18, stretch: 0, spin: e.spin ?? 0, color: [e.lit ?? .3, e.spin ?? 0, 0], gain: 1, cover: e.a ?? 1}; }; }, {layer, u: {im, ...palU(pal)}, frag: CHIP}); };
const CRK = RAMP + `
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float edg(vec2 p){vec2 i=floor(p),f=p-i,mr;float a=9.;vec2 mg;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),r=g+h2(i+g)-f;float d=dot(r,r);if(d<a){a=d;mr=r;mg=g;}}a=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=mg+vec2(float(x),float(y)),r=g+h2(i+g)-f;if(dot(mr-r,mr-r)>.0001)a=min(a,dot(.5*(mr+r),normalize(r-mr)));}return a;}
vec4 fx(vec2 p){vec2 q=vec2(p.x,-p.y)*R0;float l=mix(length(q),max(abs(q.x),abs(q.y))*1.08,sq);if(l>R0)return vec4(0.);vec2 w=q+.14*vec2(noise(q*3.+sd),noise(q*3.+sd+9.));float e=edg(w*1.45+sd),e2=edg(w*3.1+sd*2.),r=R0*go*(.72+.50*noise(vec2(atan(q.y,q.x)*2.2+sd,1.)));
  float mk=smoothstep(.36,.60,noise(q*1.25+sd*3.)*.65+noise(q*3.1+sd)*.35+.22*smoothstep(R0*.45,0.,l)),on=smoothstep(r,r-.30,l)*mk,wd=.030+.030*on*(1.-l/R0),c=exp(-pow(e/wd,2.))*1.35+exp(-e/.10)*.30+(exp(-pow(e2/.028,2.))*.62)*smoothstep(.75,.15,l/max(r,.01)),fr=exp(-pow((l-r)/.12,2.))*.5*exp(-e*9.);float H=(c*on*(.55+.65*noise(q*2.+t*1.3))+fr+exp(-l*l*3.)*.30)*heat*smoothstep(R0,R0*.8,l);
  float dk=on*smoothstep(.10,.0,e)*.75;return vec4(ramp(H*.88)*(.04+1.05*H)*k,clamp(dk+H*.35,0.,.85)*k);}`;
const cracks = (s, {cell, R = 1.6, pal, seed = 1}) => { const m = s.decal({cell, size: R * 2, layer: 'floor', frag: CRK, u: {R0: R, k: 0, go: 0, heat: 1, sq: 0, sd: seed * 3.1, ...palU(pal)}}); return {set(k, o = {}) { m.on = k > .003 && (o.go ?? 1) > .01; if (m.on) Object.assign(m.u, {go: 1, heat: 1, sq: 0, ...o, k}); }}; };
const SPK = RAMP + `float h1(float n){return fract(sin(n*127.1)*43758.5453);}
vec4 fx(vec2 p){float x=p.x,Y=p.y*col.a,sd=floor(col.b*97.),q=x*7.+h1(sd),i=floor(q)+sd,f=fract(q),tp=pow(1.-x,1.15)*smoothstep(-.01,.04,x),up=tp*(.52+.48*mix(h1(i),h1(i+1.),f))+.015,dn=tp*(.52+.48*mix(h1(i+40.),h1(i+41.),f))+.015,y=Y>0.?Y/up:Y/dn;if(abs(y)>1.)return vec4(0.);
  float rg=mix(h1(i+80.),h1(i+81.),f)*.6-.30,u=step(rg,y),sh=h1(i+u*7.+120.),n=noise(vec2(x*30.+sd,Y*6.)),n2=noise(vec2(x*90.,Y*18.+sd));vec3 c=mix(vec3(.050,.046,.052),vec3(.36,.33,.31),clamp(u*.36+.40*sh*(.35+.65*u)+.24*(n-.5)+.18*(n2-.5),0.,1.));
  float cr=exp(-pow((f-.5-.5*y*(h1(i+200.)-.5))*15.,2.))*step(.72,h1(i+210.))*smoothstep(1.,.2,abs(y)),e=exp(-pow((y-rg)*9.,2.))*(.30+.9*n),b=smoothstep(.72,1.,y)*.85+smoothstep(-.80,-1.,y)*.2,t_=smoothstep(.66,1.,x),H=(e*.50+b*.55+cr*.75+t_*1.05)*col.r,m=smoothstep(1.,.92,abs(y));return vec4((c*(1.-.5*t_)+ramp(H*.85)*(.04+1.0*H))*m*col.g,m*col.g);}`;
const UP = 1;
const spike = (s, {pal, seed = 1, layer = 'front'}) => { const m = s.ribbon({max: 120, frag: SPK, layer, u: palU(pal)}); return {draw: L => m.draw(L.filter(o => o && o.op > .004).map(o => ({p: Array.from({length: 15}, (_, i) => [o.a[0] + (o.b[0] - o.a[0]) * i / 14, o.a[1] + (o.b[1] - o.a[1]) * i / 14]), w: o.w, c: [o.heat ?? 1, o.op, ((o.x ?? 0) * .137 + seed * .061) % 1, o.b[0] >= o.a[0] ? UP : -UP]})))}; };
/** 欠片の影。chips と同じ n、seed、make を渡すと、同じ道の真下に落ちる。make が h(床からの高さpx)を返すと、その分だけ離れて薄くなる */
const SHADE = `vec4 fx(vec2 p){float r=length(p);return r>1.?vec4(0.):vec4(0.,0.,0.,pow(1.-r,1.3)*cover);}`;
const shade = (s, n, seed, make, {layer = 'floor', k = .62} = {}) => s.particles(n, seed * 43 + 1, (r, i) => { const g = make(r, i); return t => { const e = g(t); if (!e) return null; const h = e.h ?? 0, w = e.size * 1.5; return {x: e.x + w * .10, y: e.y + h + e.size * .26, size: w, wide: w * .56, stretch: 1, spin: 0, gain: 0, cover: (e.a ?? 1) * k / (1 + h * .03), color: [0, 0, 0]}; }; }, {layer, frag: SHADE});

return { chips, cracks, spike, shade };
};
