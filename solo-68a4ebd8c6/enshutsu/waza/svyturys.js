// 試す/enshutsu/utsusu.mjs が、VFX支部の「シュヴィトゥリース」から作った。ここは直さない
export default (yobu) => {
const {THREE, W, H, CELL, seg, mix, clamp, smooth, easeIn, easeOut, blast, env, ground, cellPx, stand, rng, away, foe, charge} = yobu("舞台");
const {PAL} = yobu("色");
const 光 = yobu("部品_光");
const 水 = yobu("部品_水");
const {sigil} = yobu("部品_陣");
const {figure} = yobu("部品_絵");
const {mark} = yobu("部品_印");
const {sin, cos, exp, log, max, min, abs, PI, sqrt, hypot, atan2, floor} = Math, TAU = PI * 2, mod = (x, m) => x - m * floor(x / m);
const HIT = .90;
const info = {sec: 3.2, stops: [], HIT, light: .72};
const LU = 4.35, LV = 7.35, SIZE = 448, LAMP = .801 * SIZE, ZS = 1 / (97 * .74);       // 灯台の足のマス、絵の長さ(px)、灯の高さ(px)、高さ1pxが何マスか(見下ろす角の分だけ伸ばす)
const AP = [5.5, 9.5], BP = [3, 12]; let CP, DP, PH0, TC, TD;       // 敵の置き場 CP DP と、そこから決まる角と時刻は、撃つたびに locate() で決め直す
const ON = .28, K = 3.93, W0 = 2.05;
const turned = t => t <= ON ? 0 : W0 / K * (exp(K * (t - ON)) - 1), speed = t => W0 * exp(K * max(0, t - ON));
const angOf = ([u, v]) => atan2(v - LV, u - LU), beamAt = t => PH0 - turned(t);
const passAt = a => ON + log(1 + (PH0 - a) * K / W0) / K;
const locate = () => { const [u, v] = away(), d = foe('D'); CP = [9.8 + u, 7.4 + v]; DP = d === null ? CP : d ?? [11 + u, 11.2 + v]; const a = angOf(CP); let b = angOf(DP); if (b - a > PI) b -= TAU; if (b - a < -PI) b += TAU; PH0 = (a + b) / 2 + turned(HIT); TC = passAt(a); TD = passAt(b); [TC, TD, TC + .03, TD + .03].forEach((t, i) => { GEMS[i][3] = t; }); };
const wide = t => mix(.105, .185, easeIn(seg(t, ON, HIT)));                                              // 帯の半分の角。速くなるほど太る
const gain = t => mix(.72, 1.5, easeIn(seg(t, ON, HIT))) * smooth(seg(t, ON, ON + .06)) * (1 - smooth(seg(t, .925, 1.04)));
const blur = t => .5 * speed(t) / 60 * .62, ss = (a, b, x) => smooth(clamp((x - a) / (b - a)));
/** 光の帯が、そのマス(高さ h px)を照らす強さ */
const litAt = (u, v, h, t, tau = .05, tk = .35) => { if (t <= ON) return 0; const r = hypot(u - LU, v - LV), el = atan2((LAMP - h) * ZS, r), V = ss(.34, .52, el) * ss(1.02, .80, el), th = atan2(v - LV, u - LU), ph = beamAt(t), w = speed(t);
  const x = abs(mod(th - ph + PI, TAU) - PI) * cos(el) / (wide(t) + blur(t)), dt = mod(th - ph, TAU), age = dt < min(turned(t), w / K * .985) ? -log(1 - dt * K / w) / K : 9; return (exp(-(x ** 3.2) * 1.1) + tk * exp(-age / tau)) * V * gain(t); };
const FALL = 1.13, GEMS = [['C', -1, 92, 0, 1.13, 1.43], ['D', 1, 100, 0, 1.24, 1.56], ['C', 1, 112, 0, 1.37, 1.68], ['D', -1, 86, 0, 1.47, 1.79]];        // 弾ける時刻は、光の帯が敵を通る時なので locate() が入れる
const FULL = GEMS[3][5];
const STEP = [[FALL, 1.15, .85], [GEMS[0][5], 1.3, 1.15], [GEMS[1][5], 1.45, 1.45], [GEMS[2][5], 1.6, 1.8], [FULL, 1.95, 2.25]];
const BEAM = `
const float PI=3.14159265,TAU=6.2831853;
float side(float th){return mod(th-ph+PI,TAU)-PI;}
vec2 prof(float th,float ce,float tau,float tk){
  float d=abs(side(th))*ce,a=exp(-pow(d/(al+bl),3.2)*1.1),b=exp(-pow(d/(al*.50+bl),2.)),h=exp(-pow(d/(al*.13+bl*.6),2.));
  float dt=mod(th-ph,TAU),age=dt<min(sp,w/kk*.985)?-log(1.-dt*kk/w)/kk:9.;
  return vec2(a*.42+b*.58,h)+vec2(tk*exp(-age/tau),0.);}
float tilt(float el){return smoothstep(.34,.52,el)*smoothstep(1.02,.80,el);}      // 上下の広がり(下向きの角)
float shade(vec2 c,float r,float dz,vec2 k){float R=length(k),x=dot(c,k)/R,y=abs(c.x*k.y-c.y*k.x)/R;if(x<R-.05)return 0.;
  float w=.42+.03*(r-R),top=hz*ZS-dz*R/max(r,.01);return smoothstep(w,w*.6,y)*smoothstep(R-.05,R+.25,x)*smoothstep(1.75,1.15,top);}
float n1(float x,float s){float i=floor(x),f=x-i;return mix(hash(vec2(i,s)),hash(vec2(i+1.,s)),f*f*(3.-2.*f));}
vec3 gold(float x){vec3 c=mix(vec3(.46,.15,.012),vec3(1.,.53,.085),smoothstep(0.,.42,x));c=mix(c,vec3(1.,.77,.31),smoothstep(.36,.92,x));return mix(c,vec3(1.,.96,.84),smoothstep(1.0,1.9,x));}
`;
const VOL = CELL + BEAM + `
vec4 fx(vec2 _){
  vec2 q=vec2(gl_FragCoord.x,1080.-gl_FragCoord.y),o=q-lp;float j=hash(q+fract(t*7.)*31.),acc=0.,hot=0.,sa=mod(atan(o.y,o.x)-ax+PI,TAU)-PI;const int N=64;
  for(int i=0;i<N;i++){float z=(float(i)+j)/float(N)*hz;vec2 c=cellOf(vec2(q.x,q.y+z))-L;float r=length(c),dz=(hz-z)*ZS,el=atan(dz,r),V=tilt(el);if(V<.004||r>reach)continue;
    float th=atan(c.y,c.x),ce=cos(el);vec2 b=prof(th,ce,tau,tk);if(b.x<.004)continue;float rho=length(vec2(r,dz)),fog=noise(c*1.2+vec2(z*.010,-t*.6))*.65+noise(c*3.2+vec2(-z*.02,t*.9))*.35;
    float f=V*smoothstep(reach,reach-2.,r)*(1.-.94*max(shade(c,r,dz,k1),shade(c,r,dz,k2)));acc+=b.x*f*(.40+1.2*fog)/(.60+rho*.25);hot+=b.y*f/(.45+rho*.40);}
  float s1=n1(sa*19.+3.,1.),s2=n1(sa*54.-t*1.1,2.),s3=n1(sa*140.+t*1.7,5.),ray=.26+1.05*s1*s1+1.15*pow(s2,3.)+.8*pow(s3,4.),u=hz*ZS/float(N)*amp;
  acc*=u*ray*1.25;hot*=u*(.30+1.2*s2);float a=1.16*(1.-exp(-acc*.80));
  return vec4(gold(a*.92)*a*1.06+vec3(1.,.93,.74)*hot*1.25,min(a*.72,.78));}`;
const DASH = `
float dash(vec2 g,vec2 z,float s){vec2 a=g/z,i=floor(a);float v=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 k=i+vec2(x,y);float h=hash(k+s),e=hash(k*1.7+s+9.);
  vec2 d=(a-k-.5-(vec2(h,hash(k+s+5.))-.5)*.9);float tw=pow(.5+.5*sin(t*(9.+14.*e)+h*40.),3.);v+=exp(-d.x*d.x*(5.+16.*e)-d.y*d.y*46.)*tw*step(.30,e)*(.4+1.2*h);}return v;}
`;
const FLOOR = CELL + BEAM + DASH + `
vec4 fx(vec2 _){
  vec2 g=cellAt();float edge=smoothstep(0.,.05,g.x)*smoothstep(0.,.05,g.y)*smoothstep(15.,14.95,g.y);if(edge<=0.)return vec4(0.);
  vec2 c=g-L;float r=length(c),dz=hz*ZS,el=atan(dz,r),V=r>reach?0.:tilt(el),th=atan(c.y,c.x);vec2 b=V<.003?vec2(0.):prof(th,cos(el),tau,tk)*V,dr=vec2(cos(th-ph),sin(th-ph));
  float leak=(pow(noise(dr*2.5+5.),2.6)*1.5+pow(noise(dr*7.+9.),3.4)*1.9)*smoothstep(.6,2.2,r)*smoothstep(reach*.86,reach*.3,r)*spk;if(b.x+leak<.004)return vec4(0.);
  float sh=max(max(shade(c,r,dz,k1),shade(c,r,dz,k2)),shade(c,r,dz,k3));vec2 f=abs(fract(g+.5)-.5);float line=smoothstep(.035,.012,min(f.x,f.y));      // マスの線は光を返さない
  vec2 s=vec2(g.x*.97-g.y*.20,g.y+g.x*.09),m=vec2(noise(s*1.1+t*.9),noise(s*1.1-t*.8+7.))-.5;float net=pow(ridge(s*vec2(.75,1.25)+m*1.2+t*.2),6.),fine=pow(ridge(s*vec2(1.7,2.9)-m*1.7+4.),6.);
  float I=((b.x+b.y*.5)*amp*smoothstep(reach,reach-2.,r)*(.22+.78*smoothstep(8.5,3.5,r))+leak)*(1.-.92*sh)*edge,gl=dash(s+m*.2,vec2(.42,.125),1.)*1.1+dash(s+.3,vec2(.21,.070),7.)*.9;
  vec3 o=gold(I*(.36+.55*net))*I*(.26+.62*net+.40*fine)*(1.-.5*line)+mix(vec3(1.,.76,.32),vec3(1.,.97,.88),smoothstep(.3,1.3,gl*I))*gl*I*(.35+.9*net)*1.15;
  return vec4(o,min(I*.30,.45));}`;
const LENS = `
vec4 fx(vec2 p){
  float r=length(p);vec2 d=p/max(r,1e-3);vec3 M=mix(vec3(1.,.64,.17),vec3(.20,.46,1.),b),C=mix(vec3(1.,.97,.86),vec3(.86,.94,1.),b);
  float ray=pow(noise(d*5.+vec2(ph*.7,-ph*.5)),2.)*.7+pow(noise(d*17.+ph),4.)*1.6,g=exp(-r*r*(260.-150.*v))*1.8+exp(-r*(16.-6.*v))*.55;
  float st=ray*exp(-r*(7.5-3.*v))*(.35+1.5*v),bar=(exp(-abs(p.y)*110.)*exp(-abs(p.x)*(5.5-2.6*v))+exp(-abs(p.y)*320.)*exp(-abs(p.x)*3.))*(.35+.75*v);
  vec3 c=(M*(g*.6+st+bar*.8)+C*(pow(g,2.)*.55+st*.35+bar*.6))*k*smoothstep(1.,.6,r);return vec4(c,0.);}`;
const BLUE = `const vec3 C1=vec3(.84,.92,1.),M1=vec3(.24,.48,1.),D1=vec3(.05,.10,.46);
`;
const CASCADE = BLUE + `
vec4 fx(vec2 p){
  float x=p.x,v=sqrt(x+.02),w=(noise(vec2(v*2.4-t*2.4,col.w*9.))-.5)*.6,y=p.y+w*(1.-p.y*p.y);
  float a=noise(vec2(y*2.4+col.w*7.,v*2.6-t*4.2)),b=noise(vec2(y*9.+col.w*3.,v*3.4-t*6.)),c=noise(vec2(y*27.+col.w,v*5.-t*9.)),e=noise(vec2(y*70.+col.w*5.,v*8.-t*13.));
  float thr=pow(b,2.6)*.9+pow(c,3.4)*1.9+pow(e,4.)*1.8,slit=smoothstep(.22+.20*x,.46+.20*x,b*.55+a*.55),ed=1.-.34*a-.14*x,in_=smoothstep(ed,ed-.14,abs(p.y)),rim=smoothstep(ed-.30,ed-.06,abs(p.y))*in_;
  float hd=smoothstep(col.x+.02,col.x-.16*(.2+b),x)*smoothstep(col.y-.02,col.y+.20*(.2+b),x)*smoothstep(1.,.84,x),l=.12+.5*a*slit+thr*.62;
  vec3 o=mix(D1*.55,M1*.95,smoothstep(.15,.62,l))+(C1-M1*.7)*smoothstep(.58,1.2,l)+mix(M1,C1,.8)*rim*c*.9+C1*exp(-x*9.)*.6;
  return vec4(o*mix(.30,1.,slit),clamp(.30+.62*slit,0.,.92)*mix(.45,1.,slit))*in_*hd*col.z;}`;
const GEM = BLUE + `
mat3 R3(vec3 r){float a=cos(r.x),b=sin(r.x),c=cos(r.y),d=sin(r.y),e=cos(r.z),f=sin(r.z);return mat3(e,f,0.,-f,e,0.,0.,0.,1.)*mat3(1.,0.,0.,0.,c,d,0.,-d,c)*mat3(a,0.,-b,0.,1.,0.,b,0.,a);}
vec4 pl(int i){float a=float(i%6)*1.0471976+.26;if(i<6)return vec4(cos(a),0.,sin(a),.42);float s=i<12?1.:-1.;vec3 n=normalize(vec3(cos(a)*.84,.54*s,sin(a)*.84));return vec4(n,n.y*s*(i<12?1.:.86));}
void cut(vec3 o,vec3 d,out float t0,out float t1,out int f0,out int f1){t0=-1e4;t1=1e4;f0=0;f1=0;for(int i=0;i<18;i++){vec4 P=pl(i);float n=dot(P.xyz,d),s=(P.w-dot(P.xyz,o))/n;if(n<0.){if(s>t0){t0=s;f0=i;}}else if(s<t1){t1=s;f1=i;}}}
float rim(vec3 x,int f){float e=9.;vec4 F=pl(f);for(int i=0;i<18;i++){if(i==f)continue;vec4 P=pl(i);float c=dot(P.xyz,F.xyz);if(c<-.2)continue;e=min(e,(P.w-dot(P.xyz,x))/sqrt(max(1.-c*c,1e-3)));}return e;}
vec4 fx(vec2 p){
  p*=1.55;mat3 R=R3(col);vec3 o=transpose(R)*vec3(p,4.),d=transpose(R)*vec3(0.,0.,-1.);float t0,t1,u0,u1;int f0,f1,g0,g1;cut(o,d,t0,t1,f0,f1);float px=fwidth(p.x)*1.4,r=length(p);
  vec3 halo=M1*(exp(-r*r*1.6)*.42+exp(-r*r*5.)*.30)*gain*smoothstep(1.55,.9,r);if(t0>t1)return vec4(halo,0.);
  vec3 x=o+d*t0,n=pl(f0).xyz,N=R*n,q=refract(d,n,.62);cut(x,q,u0,u1,g0,g1);vec3 y=x+q*u1,B=R*pl(g1).xyz;
  float k=clamp(dot(N,normalize(vec3(-.45,.70,.55)))*.62+.34,0.,1.),b=clamp(dot(B,normalize(vec3(.45,-.35,-.82)))*.5+.5,0.,1.),e=rim(x,f0),e2=rim(y,g1);
  float v=.06+.46*k+.46*b*b,spec=pow(max(dot(N,normalize(vec3(-.25,.40,.88))),0.),40.);                 // 暗い面は紺に沈め、明るい面だけを青から白へ
  vec3 c=mix(D1*.40,M1*.88,smoothstep(.26,.62,v));c=mix(c,C1,smoothstep(.64,.98,v)*.9);c+=C1*(smoothstep(.052+px,.012,e)*.95+smoothstep(.05,.01,e2)*.22+spec*1.2)+M1*exp(-dot(p,p)*5.)*.35*gain;float in_=smoothstep(0.,px*2.,t1-t0);
  return vec4(mix(halo,c*(.82+.35*gain),in_),in_*.98)*(1.-cover);}`;
const TAIL = `vec4 fx(vec2 p){float x=p.x,w=pow(x,.7),y=abs(p.y)/max(w,.03);if(y>1.)return vec4(0.);float n=noise(vec2(x*9.-t*9.,p.y*4.+3.)),h=noise(vec2(x*16.-t*14.,p.y*13.));
  float b=pow(1.-y,1.6)*(.25+1.3*n*n+.9*pow(h,3.)),c=smoothstep(.34,.0,y);return vec4((col.rgb*b*1.4+mix(col.rgb,vec3(1.),.75)*c*1.5)*x*col.a,(b*.4+c*.5)*x*min(col.a,1.));}`;
const PATH = CELL + DASH + BLUE + `
vec4 lane(vec2 g,vec2 from,float k,float m,float h){
  if(k<=0.)return vec4(0.);vec2 d=aa-from;float len=length(d);d/=len;vec2 r=g-from;float u=dot(r,d)/len,v=r.x*d.y-r.y*d.x;if(u<-.1||u>1.1||abs(v)>1.6)return vec4(0.);
  float w=mix(.66,.44,u)*(1.+.25*sin(u*9.-t*6.)*sin(u*4.+1.)),e=exp(-pow(v/w,2.)*1.3)*smoothstep(-.02,.16,u)*smoothstep(1.02,.88,u);vec2 s=vec2(g.x*.97-g.y*.20,g.y+g.x*.09);
  float n=noise(vec2(u*5.-t*3.4,v*2.2+3.)),q=dash(s,vec2(.44,.118),3.)*1.25+dash(s+.37,vec2(.24,.072),11.)*1.1,fl=.55+1.5*exp(-pow((u-h)/.24,2.));
  vec3 M=mix(vec3(1.,.58,.13),M1,m),C=mix(vec3(1.,.94,.76),C1,m);return vec4((M*(.16+.30*n*n+1.25*q)+C*q*q*1.1)*e*k*fl,e*k*(.16+.3*min(q,1.)));}
vec4 fx(vec2 _){vec2 g=cellAt();return lane(g,ca,kk.x,mm.x,hh.x)+lane(g,da,kk.y,mm.y,hh.y);}`;
const ORB = `vec4 fx(vec2 p){float x=p.x,w=pow(x,.8)*sqrt(max(1.-pow(max(x-.94,0.)/.06,2.),0.)),y=abs(p.y)/max(w,.03);if(y>1.)return vec4(0.);float h=noise(vec2(x*13.-t*3.,p.y*7.)),g=noise(vec2(x*30.-t*5.,p.y*15.+4.));
  float b=pow(1.-y,2.)*(.35+.9*h*h+1.1*pow(g,3.)),c=smoothstep(.30,.0,y),e=pow(x,1.3)*col.a;return vec4((col.rgb*b*1.3+mix(col.rgb,vec3(1.),.72)*c*(1.1+.9*pow(x,6.)))*e,(b*.3+c*.4)*min(e,1.));}`;
const DOT = `vec4 fx(vec2 p){float r=length(p);if(r>1.)return vec4(0.);float c=exp(-r*r*16.),g=pow(1.-r,2.2);return vec4((col*g*.8+mix(col,vec3(1.),.8)*c*1.6)*gain,0.);}`;
const GLINT = `vec4 fx(vec2 p){float r=length(p),a=exp(-abs(p.y)*26.)*pow(max(1.-abs(p.x),0.),2.4)+exp(-abs(p.x)*26.)*pow(max(1.-abs(p.y),0.),2.4)*.6,c=exp(-r*r*60.);return vec4((col*(a*.9+exp(-r*5.)*.35)+vec3(1.)*(c+a*a*.7))*gain*smoothstep(1.,.7,r),0.);}`;
const CHIP = BLUE + `vec4 fx(vec2 p){float d=1.-(abs(p.x)*2.1+abs(p.y)*1.05);if(d<0.)return vec4(M1*.0,0.);float e=smoothstep(.16,.02,d)+smoothstep(.05,.0,abs(p.x)),s=step(0.,p.x);return vec4((mix(D1,M1,.35+.6*s)+C1*e*.9)*gain,.9)*smoothstep(0.,.06,d)*(1.-cover);}`;
const POND = BLUE + `uniform float wr[5],wk[5];
vec4 fx(vec2 p){float r=length(p)*R;if(r>R)return vec4(0.);vec2 q=p*R,w=vec2(noise(q*.9+t*.35),noise(q*.9-t*.3+7.))-.5;float n=fbm(q*.8+t*.3),net=pow(ridge(q*.85+w*1.1),9.),fine=pow(ridge(q*1.9-w*1.6+3.),8.);
  float body=exp(-pow(r/fill,2.)*1.6),wv=0.;for(int i=0;i<5;i++){float x=(r-wr[i]+(n-.5)*.9)/(.30+.12*wr[i]);wv+=exp(-x*x)*wk[i]*smoothstep(4.2,2.4,r);}
  vec3 c=D1*body*(.4+.7*n)+M1*(net*1.5+fine*.6)*(body*.85+wv*1.5)+mix(M1,C1,.8)*(net*net*1.3+net*fine*2.)*(body+wv*1.2)+M1*wv*.16*n;return vec4(c*k,clamp(body*.62+wv*.25,0.,.72)*k);}`;
function build(s) {
  locate(); const {A, B, C, D} = s.actor, has = {C: foe('C') !== null && charge('C') !== 0, D: foe('D') !== null && charge('D') !== 0}; A.cell(...AP);        // has 原文: [帯電]を受けている敵1体につきMPをさらに2点。受けていない敵からは、結晶も光の道も出さない
  B.cell(...BP); C.cell(...CP); D.cell(...DP);
  const foot = ground(LU, LV), lamp = [foot[0], foot[1] - LAMP], full = {at: [W / 2, H / 2], size: [W, H], layer: 'floor'}, rel = p => [p[0] - LU, p[1] - LV];
  const low = m => (m.renderOrder += 6000, m), top = l => (l ?? 'front') === 'front', sink = f => ({value: o => { const q = f({...o, layer: top(o.layer) ? 'floor' : o.layer}); if (top(o.layer)) low(q.mesh); return q; }});
  const under = (clock = t => t) => Object.create(s, {tick: {value: fn => s.tick((t, raw) => fn(clock(t), raw))}, put: {value: (g, m, l) => l === 'front' ? low(s.put(g, m, 'floor')) : s.put(g, m, l)}, quad: sink(o => s.quad(o)), ribbon: sink(o => s.ribbon(o)), warp: {value: () => ({on: false, u: {}, set() {}})},
    particles: {value: (n, k, make, o = {}) => { const e = typeof o === 'string' ? {frag: o} : o, f = !e.into && top(e.layer), q = s.particles(n, k, make, f ? {...e, layer: 'floor'} : e); if (f) low(q.mesh); return q; }}});
  sigil(s, {cell: AP, size: 4.2, emblem: '灯台', T0: 0, HIT, T1: 2.5, pal1: PAL.金, pal2: PAL.MP, whirl: 24, power: .7, seed: 3});
  const pond = s.decal({cell: AP, size: 9, frag: POND, u: {R: 4.5, fill: 1, k: 0}}), pu = pond.mesh.material.uniforms; pu.wr = {value: [0, 0, 0, 0, 0]}; pu.wk = {value: [0, 0, 0, 0, 0]};
  const road = s.quad({...full, frag: PATH, u: {aa: AP, ca: CP, da: DP, kk: [0, 0], mm: [0, 0], hh: [0, 0]}});
  const uB = {L: [LU, LV], hz: LAMP, ZS, ph: 0, w: 1, kk: K, sp: 0, al: .1, bl: 0, tau: .05, tk: .28, amp: 0, reach: 0, k1: rel(foe('C') === null ? [99, 99] : CP), k2: rel(foe('D') === null ? [99, 99] : DP), lp: lamp, ax: 0};
  const beams = [s.quad({...full, frag: FLOOR, u: {...uB, tau: .10, tk: .55, k3: rel(BP), spk: 0}}), s.quad({...full, frag: VOL, u: {...uB}})];
  const rise = t => { const x = seg(t, .02, .27); return (1 - (1 - x) ** 2.6) * 1.03 - .03 * smooth(seg(t, .24, .38)); };
  figure(s, {name: '灯台', at: t => [foot[0], foot[1] - SIZE * .48 + (1 - rise(t)) * SIZE * 1.02], dive: () => foot[1] + 4, size: SIZE, T0: -1.0, HIT: .30, T1: 3.1, how: '霧散', lamp: 0, layer: 'floor', pal1: PAL.海, pal2: PAL.金, seed: 6});
  beams.push(s.quad({...full, frag: VOL, u: {...uB}}));
  const lens = s.quad({at: lamp, size: 900, layer: 'floor', frag: LENS, u: {k: 0, v: 0, b: 0, ph: 0}});
  水.splash(under(), {cell: [LU, LV], T: .02, size: 2.0, power: 1.25, seed: 4});
  s.particles(900, 71, r => { const u = r() * 19, v = r() * 15, h = 8 + r() ** 1.6 * 230, z = 3 + r() ** 3 * 15, f = r() * TAU, g = .5 + r(); return t => { if (t < ON || t > 1.35) return null; const k = litAt(u, v, h, t, .09, .8); if (k < .03) return null; const p = ground(u, v);
    return {x: p[0] + 10 * sin(t * 2 + f), y: p[1] - h - 14 * t, size: z * 2, spin: 0, color: [1, .78, .34], gain: k * g * (.5 + .5 * sin(t * 38 + f))}; }; }, {frag: DOT});
  const icon = a => () => [a.at[0] + cos(-.66) * 84 * a.k, a.at[1] + sin(-.66) * 84 * a.k];
  if (has.C) mark(s, {actor: C, on: [[0, 2, '始め'], [TC, 1, icon(C)]], arc: 0, fly: .02, seed: 11}); if (has.D) mark(s, {actor: D, on: [[0, 1, '始め'], [TD, 1, icon(D)]], arc: 0, fly: .02, seed: 12});
  s.particles(2, 5, (_, i) => t => { const q = t - (i ? TD : TC); if (q < 0 || q > .5 || !has[i ? 'D' : 'C']) return null; const [x, y] = icon(i ? D : C)(); return {x, y, size: 360 * (.6 + .4 * blast(q, 20)), spin: 0, color: [1, .78, .28], gain: 1.6 * (1 - q / .5) ** 1.6}; }, {frag: GLINT});
  const casc = s.ribbon({max: 600, frag: CASCADE, layer: 'floor'});
  s.particles(170, 91, (r, i) => { const T0 = 1.02 + r() * .78, L = .26 + r() * .16, o = (r() - .5) * 2, z = 4 + r() ** 3 * 13; return t => { const x = (t - T0) / L; if (x <= 0 || x >= 1) return null; const y = x ** 1.7; return {x: mix(lamp[0], A.at[0], x ** .6) + o * (16 + 96 * x ** .8), y: mix(lamp[1], A.foot[1], y), size: z * 1.6, stretch: 1.6, color: i % 3 ? [.24, .48, 1] : [.78, .88, 1], gain: 1.5 * min(1, x * 6) * (1 - x ** 4)}; }; }, {frag: DOT, layer: 'floor'});
  光.aura(under(), {cell: AP, T: FALL, dur: .62, r: 1.2, h: 250, pal: PAL.MP, pal2: PAL.青白, k: .9, wind: 0, bits: 46, front: .35, seed: 2});
  光.aura(under(), {cell: AP, T: FULL - .05, dur: .62, r: 1.42, h: 500, pal: PAL.MP, pal2: PAL.青白, k: 1.15, wind: 0, bits: 90, front: .30, seed: 5});
  const hold = (T, a, slow, len) => t => { const q = t - T; return (q < a ? t : q < a + len ? T + a + (q - a) * slow : t - len * (1 - slow)) + 2.2 * max(0, t - 2.42) ** 1.3; };
  STEP.forEach(([T, size, power], i) => 水.splash(under(i === 4 ? hold(T, .25, .42, .34) : hold(T, 9, 1, 0)), {cell: AP, T, size, power, wet: 0, pal: PAL.MP, seed: 5 + i}));
  const orbs = ['floor', 'front'].map(layer => s.ribbon({max: 1200, frag: ORB, layer})), OT = FULL + .12, spun = t => { const q = max(0, t - OT); return 2.5 * q + 8.5 / 2.3 * (1 - exp(-q * 2.3)); };
  const orbAt = (i, a) => { const [tl, rx, ry, dy] = [[-.36, 112, 48, 2], [.30, 122, 52, 6], [-.05, 92, 38, 22]][i], x = rx * cos(a), y = ry * sin(a); return [A.at[0] + x * cos(tl) - y * sin(tl), A.at[1] + dy + x * sin(tl) + y * cos(tl), sin(a) > 0]; }, headAt = (i, t) => i * TAU / 3 + [1, .92, 1.1][i] * spun(t);
  s.particles(230, 27, (r, i) => { const T0 = OT + .1 + r() * 1.3, L = .45 + r() * .55, z = 3 + r() ** 4 * 13, sw = (r() - .5) * 26, f = r() * TAU; return t => { const q = t - T0; if (q < 0 || q > L) return null; const [x, y] = orbAt(i % 3, headAt(i % 3, T0)), j = q / L; return {x: x + sw * j + 5 * sin(q * 6 + f), y: y - 86 * j ** .8, size: z * 1.6, color: i % 3 ? [.24, .48, 1] : [.74, .86, 1], gain: (1.2 + 1.3 * sin(q * 24 + f) ** 2) * min(1, q * 14) * (1 - j)}; }; }, {frag: DOT, layer: 'floor'});
  const halo = s.quad({at: () => A.at, size: 520, layer: 'floor', frag: `vec4 fx(vec2 p){float r=length(p);return vec4(vec3(.24,.48,1.)*(exp(-r*r*7.)*.8+exp(-r*r*2.2)*.25)*smoothstep(1.,.6,r)*k,0.);}`, u: {k: 0}});
  const tail = s.ribbon({max: 900, frag: TAIL});
  const gemAt = (i, t) => { const [w, sd, up, T0, go, end] = GEMS[i]; if (t < T0 || t > end || !has[w]) return null; const a = s.actor[w], [cx, cy] = a.at, q = min(t, go) - T0, e = blast(q, 8.5), h = [cx + sd * (18 + 62 * e), cy - 40 - up * e - 26 * q + 4 * sin(q * 9 + i)];
    if (t <= go) return h; const x = (t - go) / (end - go), g = x ** 2.7 - .05 * sin(PI * min(1, x * 2)), [ax, ay] = A.at, c = [mix(h[0], ax, .45), min(h[1], ay) - 74], b = (p, o, r) => (1 - g) ** 2 * p + 2 * g * (1 - g) * o + g * g * r; return [b(h[0], c[0], ax), b(h[1], c[1], ay)]; };
  s.particles(4, 21, (r, i) => { const f = r() * 6; return t => { const p = gemAt(i, t); if (!p) return null; const [, sd, , T0, go, end] = GEMS[i], q = t - T0, x = seg(t, go, end), v = gemAt(i, t - .012) ?? p, a = atan2(p[1] - v[1], p[0] - v[0]);
    return {x: p[0], y: p[1], size: 206 * mix(.35, 1, blast(q, 16)) * (1 - .3 * x ** 4), spin: 0, color: [f + q * 5 + 9 * x * x, .35 + .25 * sin(q * 3 + f), mix(sd * -.30 + .12 * sin(q * 5), -(a + PI / 2), smooth(min(1, x * 2.5)))], gain: 1.2 * exp(-q * 6) + .45 + .8 * x * x, cover: 0}; }; }, {frag: GEM});
  s.particles(200, 23, (r, i) => { const g = i % 4, [w, sd, up, T0, go, end] = GEMS[g], a = r() * TAU, d = 58 + r() ** .8 * 84, z = 10 + r() ** 2 * 20, t0 = go + r() * .20, t1 = end + .02 + r() * .16, sp = (r() - .5) * 9; return t => { const q = t - T0; if (q < 0 || t > t1 || !has[w]) return null; const e = blast(q, 9), c = s.actor[w].at, x = seg(t, t0, t1), k = x ** 2.6,
      h = [c[0] + cos(a) * d * e, c[1] - 26 - up * .62 * e + sin(a) * d * .66 * e - 18 * q], [ax, ay] = A.at, m = [mix(h[0], ax, .45), min(h[1], ay) - 60]; return {x: (1 - k) ** 2 * h[0] + 2 * k * (1 - k) * m[0] + k * k * ax, y: (1 - k) ** 2 * h[1] + 2 * k * (1 - k) * m[1] + k * k * ay, size: z * (1 - .5 * k), spin: a + sp * q, gain: 1.1 + 1.4 * exp(-q * 9), cover: 1 - min(1, q * 30) * (1 - seg(x, .9, 1))}; }; }, {frag: CHIP});
  s.particles(4, 25, (_, i) => t => { const q = t - GEMS[i][5]; if (q < 0 || q > .24) return null; return {x: A.at[0], y: A.at[1], size: (300 + 50 * i) * (.6 + .4 * blast(q, 22)), spin: 0, color: [.24, .48, 1], gain: 1.8 * (1 - q / .24) ** 1.5}; }, {frag: GLINT, layer: 'floor'});
  return t => {
    const on = t > ON && t < 1.12, ph = beamAt(t), kb = smooth(seg(-sin(ph), -.1, .3)), far = ground(LU + 6.5 * cos(ph), LV + 6.5 * sin(ph)), ax = atan2(far[1] - lamp[1], far[0] - lamp[0]);
    [1, kb, 1 - kb].forEach((k, i) => { const o = beams[i]; o.on = on && k > .001; if (!o.on) return; o.u.ph = ph; o.u.ax = ax; o.u.w = speed(t); o.u.sp = turned(t); o.u.al = wide(t); o.u.bl = blur(t); o.u.amp = gain(t) * k; o.u.reach = 9.2 * easeOut(seg(t, ON, ON + .14)); });
    beams[0].u.spk = smooth(seg(t, ON, ON + .12)) * mix(.42, .80, easeIn(seg(t, .4, HIT))) * (1 - smooth(seg(t, .90, 1.02)));
    const face = max(max(0, sin(ph)) ** 4, .42 * max(0, -sin(ph)) ** 2 * seg(t, .40, .50)), blue = smooth(seg(t, .97, 1.06)); lens.on = t > .20 && t < 2.7; lens.u.ph = ph; lens.u.v = on ? max(face * .8, .55 * exp(-(((t - HIT) / .03) ** 2))) : 0; lens.u.b = blue;
    lens.u.k = (.9 * seg(t, .24, .29) + 1.3 * exp(-max(0, t - .29) * 16) * (t > .29 ? 1 : 0) + .35 * smooth(seg(t, .42, .56)) + .5 * easeIn(seg(t, .5, HIT)) + 1.2 * exp(-(((t - 1.03) / .05) ** 2))) * (1 - .45 * seg(t, 1.1, 1.3)) * (1 - smooth(seg(t, 1.8, 2.6)));
    for (const [a, c] of [[B, BP], [C, CP], [D, DP]]) { const k = min(1.3, litAt(...c, 40, t)); a.tint = [1 + .30 * k, 1 + .22 * k, 1 - .05 * k]; }
    const n = STEP.reduce((x, [T], i) => x + [.12, .16, .2, .22, .3][i] * smooth(seg(t, T, T + .14)), 0) * (1 - .70 * smooth(seg(t, FULL + .55, 3.1)));
    pond.on = t > FALL - .02; if (pond.on) { pu.fill.value = 1.0 + 1.5 * sqrt(min(1, n)); pu.k.value = smooth(seg(t, FALL, FALL + .1)) * (1 - .25 * smooth(seg(t, 2.3, 3.2))); STEP.forEach(([T], i) => { const q = t - T; pu.wr.value[i] = q > 0 ? .7 + 3.2 * blast(q, 3.4) : 0; pu.wk.value[i] = q > 0 ? (.9 + .16 * i) * exp(-q * 3.2) : 0; }); }
    const hd = seg(t, 1.0, FALL) ** 1.8, tl = seg(t, 1.60, 1.86) ** 1.8; if (t > 1.0 && t < 1.87) { const ex = A.at[0], ey = A.foot[1] + 10;
      casc.draw([[-6, 1, .2], [-34, .60, .5], [34, .54, .8]].map(([o, z, f], i) => ({p: Array.from({length: 40}, (_, j) => { const x = j / 39; return [mix(lamp[0], ex, x ** .55) + o * (.3 + 1.5 * x ** .7) + 5 * sin(x * 7 - t * 9 + i), mix(lamp[1] - 6, ey, x)]; }), w: x => (40 + 128 * x ** .8) * z, c: [hd * 1.18, tl * 1.2 - .2, i ? .85 : 1, f]}))); } else casc.draw([]);
    for (const [i, w] of ['C', 'D'].entries()) { const g = GEMS.filter(g => g[0] === w), T0 = g[0][3], go = g[0][4], end = g[1][5]; road.u.kk[i] = !has[w] ? 0 : smooth(seg(t, T0 + .03, go)) * (1 - smooth(seg(t, end - .02, end + .26))); road.u.mm[i] = smooth(seg(t, T0 + .10, go + .06)); const h = g.find(g => t < g[5] + .04) ?? g[1]; road.u.hh[i] = 1.15 * seg(t, h[4] - .06, h[5]) ** 1.7; } road.on = max(...road.u.kk) > 0;
    tail.draw(GEMS.map((_, i) => i).filter(i => t > GEMS[i][4] && t < GEMS[i][5] + .12).map(i => { const e = GEMS[i][5], T = min(t, e - .001), p = []; for (let j = 0; j <= 16; j++) { const q = gemAt(i, max(GEMS[i][4] - .02, T - .17 * (1 - j / 16))); if (q) p.push(q); } return {p, w: 168, c: [.24, .48, 1, 1.6 * (1 - seg(t, e, e + .12))]}; }).filter(o => o.p.length > 2));
    const ob = [[], []], kO = smooth(seg(t, OT, OT + .30)); if (kO > 0) for (let i = 0; i < 3; i++) { const a = headAt(i, t), len = min(spun(t) + .02, 3.1), P = Array.from({length: 41}, (_, j) => orbAt(i, a - len * (1 - j / 40))); let run = [0]; const cutAt = j => { if (run.length > 1) { const x0 = run[0] / 40, x1 = run.at(-1) / 40; ob[+P[run[1]][2]].push({p: run.map(n => P[n]), w: x => 46 * mix(x0, x1, x) ** .8 + 4, c: x => [.24, .48, 1, 1.7 * kO * mix(x0, x1, x) ** 1.15]}); } run = [j]; };
      for (let j = 1; j <= 40; j++) { run.push(j); if (P[j][2] !== P[j - 1][2]) cutAt(j); } cutAt(40); } orbs.forEach((o, i) => o.draw(ob[i])); halo.on = kO > 0; halo.u.k = kO * (.80 + .14 * sin(t * 5)) * (1 - .30 * seg(t, 2.7, 3.2));
    s.dim(.62 * smooth(seg(t, .22, .82)) * (1 - seg(t, .875, .92)) + .40 * smooth(seg(t, .98, 1.12)) * (1 - smooth(seg(t, 2.0, 2.8))), t < .95 ? [lamp, foot] : [A.at, lamp], 560);
    if (t > HIT - .01) { const q = exp(-(t - HIT + .01) * 13); s.shake(7 * sin(t * 95) * q, 9 * cos(t * 83) * q); }
    A.tint = [1, 1, 1].map(v => v / (1 + .30 * n)); A.px(0, -9 * smooth(seg(t, FALL, FULL)) * (1 - smooth(seg(t, FULL + .3, 2.8))));
  };
}

return { info, build };
};
