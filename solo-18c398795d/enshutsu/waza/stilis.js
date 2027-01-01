// 試す/enshutsu/utsusu.mjs が、VFX支部の「シュティリス」から作った。ここは直さない
export default (yobu) => {
const {THREE, W, H, NOISE, CELL, clamp, seg, mix, smooth, easeIn, easeOut, blast, env, rng, ground, cellPx, stand, fit, BOARD, live} = yobu("舞台");
const {PAL} = yobu("色");
const {gather, embers, glow, sparks} = yobu("部品_光");
const {sin, cos, exp, max, min, abs, PI, hypot, floor, atan2, sqrt} = Math, TAU = PI * 2;
const HIT = 1.35, HOLD = 1.80, AU = 7.5, AV = 9.5;
const info = {sec: 4.2, stops: [], HIT};
const still = t => t < HIT - .02 ? t : HIT - .02 + .02 * (1 - exp(-(t - HIT + .02) / .02));      // 荒れの時計。HIT でぴたっと止まる
const tau = w => w + .75 * w ** 2.4;                                                            // 波の進み。どんどん速くなる
const ease5 = x => x * x * x * (x * (x * 6 - 15) + 10);
const calm = t => ease5(seg(t, HOLD, 2.45));
const RIDGES = [], EV = [];
const pair = (T, x, y, a, Hh, len, {rise = .34, D = 1.0} = {}) => {
  for (const b of [a, a + PI]) RIDGES.push({T, x, y, a: b, H: Hh, len, rise, D});
  EV.push({x, y, T, k: Hh / 80, seed: EV.length * 5.3 + 1});
};
pair(.34, -1.45, .55, 1.15, 56, .85, {rise: .30, D: .8});
pair(.50, 1.45, -.95, .25, 74, .95, {rise: .32, D: .9});
pair(.66, -1.35, -1.15, -.35, 86, 1.05, {rise: .34, D: 1.0});
pair(.80, 1.75, .60, 1.80, 70, .85, {rise: .32, D: .9});
pair(.93, .30, -1.75, .05, 100, 1.1, {rise: .34, D: 1.0});
pair(1.05, -1.80, .30, 1.35, 82, .9, {rise: .32, D: .9});
const DOM = 7.4, HN = 512, NW = 2, NR = 8;
const v3 = a => `vec3(${a.map(x => x.toFixed(3)).join(',')})`, line = n => CELL.split('\n').find(l => l.startsWith(n));
const COM = `
const vec3 deep=${v3(PAL.海.deep)},mid=${v3(PAL.海.mid)},core=${v3(PAL.海.core)};
const vec3 V=vec3(0.,.73,.68),L=vec3(-.40,-.66,.636);const vec2 A0=vec2(${AU},${AV});const float DOM=${DOM.toFixed(2)},PI=3.14159265;
${line('uniform float bdM')}
${line('vec2 groundOf')}
${line('vec2 cellOf')}
vec4 scr(vec3 w){vec2 g=groundOf(w.xy);float k=length(groundOf(w.xy+vec2(.5,0.))-groundOf(w.xy-vec2(.5,0.)))/97.4;return vec4(g.x,g.y-w.z*k,(w.y-A0.y)*71.+w.z*.93,k);}
vec4 clipOf(vec3 w){vec4 p=scr(w);return vec4((p.x-rb.x)/rb.z*2.-1.,1.-(p.y-rb.y)/rb.w*2.,-p.z/3000.,1.);}
float sq(float x){return x*x;}
vec2 dirOf(float a){return vec2(cos(a),sin(a));}
vec3 ramp(float v){vec3 c=mix(deep*.30,mix(deep,mid,.30),smoothstep(0.,.34,v));c=mix(c,mid*vec3(.80,.96,1.04),smoothstep(.28,.62,v));return mix(c,core,smoothstep(.62,1.02,v))+core*max(v-1.,0.)*1.1;}
vec2 vor(vec2 p,float z){vec2 b=floor(p);float a=9.,c=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 e=b+vec2(i,j);float d=length(e+.5+(vec2(hash(e+z+3.1),hash(e+z+17.7))-.5)*.84-p);if(d<a){c=a;a=d;}else c=min(c,d);}return vec2(a,c-a);}
float lace(vec2 p,float k){
  p+=(vec2(noise(p*.8+3.),noise(p*.8+17.))-.5)*1.3+(vec2(noise(p*2.9+5.),noise(p*2.9+11.))-.5)*.42;
  float n=noise(p*.9+21.),ka=k*(.45+1.1*n),A=vor(p,0.).y,B=vor(p*2.6+5.,9.).y,C=vor(p*6.3+2.,4.).y;
  float a=smoothstep(ka*.80,ka*.12,A),b=smoothstep(ka*.95,ka*.10,B)*smoothstep(.10,.55,ka),c=smoothstep(ka*.95,.0,C)*smoothstep(.30,.95,ka);
  return clamp(max(a*.9,b*.72)+c*.45,0.,1.)*smoothstep(.02,.14,k);}
vec3 white(float lit,float k){return mix(vec3(.075,.30,.44),vec3(.80,.955,1.),clamp(lit,0.,1.))*(.62+.34*k);}
vec4 n4(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(nz,(i+f+.5)/64.);}
vec3 gloom(vec3 R){float hz=pow(1.-clamp(R.z,0.,1.),2.2),n=fbm(R.xy*2.6+4.);return mix(vec3(.012,.030,.060),vec3(.16,.34,.46),hz*(.35+1.1*n))*(R.y<0.?1.:.55);}
vec3 round_(vec3 R){float u=R.z,m=max(dot(R,L),0.);vec3 c=mix(vec3(.004,.018,.036),vec3(.018,.070,.115),smoothstep(-.2,.9,u));
  c+=vec3(.09,.33,.45)*exp(-sq((u-.10)/.17))*(.25+1.3*n4(vec3(R.xy*2.7,1.7)).x);
  c+=vec3(.72,.94,1.)*pow(m,34.)*3.2+vec3(.14,.42,.56)*pow(m,4.)*.55;
  return c+vec3(.20,.64,.82)*pow(max(dot(R,vec3(.837,-.44,.325)),0.),9.)*.85;}
`;
const HF = COM + `
float edge(vec2 p){vec2 a=abs(p);float s=pow(pow(a.x,3.6)+pow(a.y,3.6),1./3.6);vec2 d=normalize(p+1e-4);
  return ext-s+(fbm(d*1.7+3.)-.5)*.62+(noise(d*6.+vec2(tau*.35,0.))-.5)*.26*amp+(noise(p*3.1+tau*.5)-.5)*.16;}
float wv(vec2 p,float a,float k,float w,float f,float s,float T){return exp(s*(sin(dot(p,dirOf(a))*k-T*w+f)-1.));}
float chop(vec2 p,float T){
  vec2 q=p+(vec2(noise(p*.8+T*.21),noise(p*.8+9.-T*.18))-.5)*1.3+(vec2(noise(p*2.1+T*.3),noise(p*2.1+5.-T*.3))-.5)*.36;
  float h=.36*wv(q,.35,2.5,4.6,0.,1.5,T)+.34*wv(q,3.55,2.8,4.9,1.3,1.5,T)+.26*wv(q,1.75,3.4,5.6,2.1,1.7,T)+.24*wv(q,-1.45,3.1,5.3,.4,1.7,T);
  h+=.17*wv(q,.9,5.6,7.6,2.,2.,T)+.16*wv(q,4.0,6.1,8.2,4.,2.,T)+.13*wv(q,2.5,7.3,8.8,.7,2.,T)+.12*wv(q,-.8,7.9,9.3,3.3,2.,T);
  h+=.07*wv(q,.2,12.5,12.,1.,2.2,T)+.07*wv(q,2.0,13.5,12.6,3.,2.2,T)+.06*wv(q,-2.4,14.8,13.2,5.,2.2,T);
  return h-.62;}
void main(){
  vec2 p=(vUv-.5)*DOM;float sd=edge(p);if(sd<-.3){o=vec4(0.,0.,sd,0.);return;}
  float h=chop(p,tau),h1=chop(p,tau-.22),h2=chop(p,tau-.50),fo=smoothstep(.10,.62,h)+.62*smoothstep(.22,.66,h1)+.42*smoothstep(.26,.70,h2),z=h*50.*amp;
  float in_=smoothstep(0.,.62,sd);fo=fo*amp*.9;
  vec2 pw=p+(vec2(noise(p*1.9+tau*.4),noise(p*1.9+7.))-.5)*.50+(vec2(noise(p*5.3+3.-tau*.6),noise(p*5.3+13.))-.5)*.16;
  for(int i=0;i<nr;i++){vec4 a=Ra[i],b=Rb[i];vec2 d=dirOf(a.z),e=pw-a.xy;float s=dot(e,d),l=dot(e,vec2(-d.y,d.x)),en=exp(-sq(l/b.x)*1.5)*(.72+.56*noise(vec2(l*3.4,float(i)*7.+tau*.6)));
    float pr=s>0.?exp(-sq(s/.13)):exp(-sq(s/.40));z+=a.w*en*pr;fo+=(1.15*exp(-sq((s-.05)/.12))+.55*step(s,0.)*exp(-sq(s/.45)))*en*smoothstep(12.,60.,a.w);}
  for(int i=0;i<NE;i++){vec4 e=EV[i];float q=w-e.z;if(q<=0.)continue;vec2 d=pw-e.xy;float r=length(d),R=.25+2.3*(1.-exp(-q*3.2));
    float ring=exp(-sq((r-R)*3.6))*e.w*exp(-q*3.4);z+=ring*24.;fo+=(1.3*smoothstep(R+.12,R-.55,r)*exp(-q*2.9)+ring*.8)*min(e.w,1.2);}
  fo+=.85*smoothstep(.30,.0,sd)*(.35+.65*amp);
  z+=lvl;{float lim=max(66.*p.y-12.,8.)+260.*smoothstep(.55,1.05,abs(p.x))+300.*step(p.y,.0);z=min(z,lim)-.5*max(4.-abs(z-lim),0.);}      // 術者の手前では、足元より高くしない
  o=vec4(z*in_*mix(.35,1.,smoothstep(.0,.9,sd)),fo*foam,sd,h);
}`;
const SEA_V = COM + `
out vec2 vP;out vec3 vW;
void main(){vP=position.xy;vec4 D=textureLod(hf,vP/DOM+.5,0.);vW=vec3(vP+A0,max(D.r,-40.));gl_Position=clipOf(vW);}`;
const SEA_F = COM + `
in vec2 vP;in vec3 vW;
void main(){
  vec2 uv=vP/DOM+.5;vec4 D=texture(hf,uv);float sd=D.b;if(sd<=0.)discard;if(side>0.&&vP.y<.04)discard;
  float e=1.6/${HN}.,s=1./(2.*e*DOM*97.*.73);
  vec2 g=vec2(texture(hf,uv+vec2(e,0.)).r-texture(hf,uv-vec2(e,0.)).r,texture(hf,uv+vec2(0.,e)).r-texture(hf,uv-vec2(0.,e)).r)*s;
  vec2 m=vec2(noise(vP*17.+tau*1.4),noise(vP*17.+31.-tau*1.2))-.5+.6*(vec2(noise(vP*39.-tau*2.),noise(vP*39.+13.+tau*2.))-.5);
  vec3 N=normalize(vec3(-g-m*.22*amp,1.));float nv=max(dot(N,V),0.),F=.03+.97*pow(1.-nv,4.);vec3 R=reflect(-V,N);R.y=-abs(R.y)*sign(-R.y);
  float hh=vW.z/40.,back=clamp(-N.y*1.3+.25,0.,1.),lit=max(dot(N,L),0.);
  float v=.05+.20*lit*lit+.34*smoothstep(-.1,1.2,hh)*(.45+.75*smoothstep(.0,.9,N.y))+.16*back*smoothstep(.0,1.,hh);
  vec3 c=ramp(v)+gloom(R)*F*1.15;
  float sp=max(dot(R,L),0.);c+=core*(pow(sp,90.)*1.7+pow(sp,14.)*.13);
  float k=clamp(D.g*.60,0.,1.05);vec2 fp=vP*2.7+vec2(tau*.10,0.);float f=lace(fp,k),f2=lace(fp+vec2(-.07,-.09),k);
  c=mix(c,vec3(.035,.33,.47)*(.55+.9*lit),smoothstep(.1,1.,k)*.50);                      // 泡を含んで明るむ水
  c=mix(c,white(.20+.62*lit+.60*(f-f2)+.12*k,k),f*mix(.80,.96,k));
  float a=smoothstep(0.,.035,sd);if(side>0.)a*=smoothstep(12.,30.,vW.z);
  o=vec4(c*a,a);
}`;
const VOL = COM + `
bool fine=false;
float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
const vec2 KC=vec2(.285,.70);const float KR=.285;      // 巻く筒の中心と半径(高さを1として)
float wall(int i,vec3 p,out vec3 m,out vec3 fl){
  vec4 a=Wa[i],b=Wb[i],c=Wc[i];vec2 d=dirOf(a.z),l=vec2(-d.y,d.x),e=p.xy-a.xy;m=p;fl=vec3(0.);if(a.w<8.)return 99.;
  float s,arc;if(abs(b.x)>1e-5){vec2 q=e-d/b.x;float r=length(q);s=1./b.x-r;arc=atan(dot(q,l),-dot(q,d))/b.x;}else{s=dot(e,d);arc=dot(e,l);}
  float bd=max(max(abs(arc)-b.y,max(-s-a.w*.5,s-a.w*.95)),p.z-a.w*1.25);if(bd>40.)return bd*.7;
  vec4 w0=n4(vec3(arc/120.+b.w,p.z/170.-c.x*.3,b.w));float ta=1.-smoothstep(.30,1.,abs(arc)/(arc*c.y>0.?c.z:b.y)),h=a.w*ta*(.86+.28*w0.x);if(h<8.)return max(bd,0.)+8.;
  vec2 q=vec2(s/h+(w0.y-.5)*.10,p.z/h);float cu=b.z,ph1=mix(.9,3.35,cu),D,tc,len,u=min(h/150.,1.5);
  vec4 A=n4(vec3(arc/52.,0.,b.w+c.x*.35)),B=n4(vec3(arc/19.,3.,b.w+c.x*.5)),E=n4(vec3(arc/8.5,7.,b.w));
  float claw=smoothstep(.22,.80,.42*A.x+.38*(1.-abs(2.*B.x-1.))+.24*(1.-abs(2.*E.x-1.))),end=ph1*mix(.66,1.16,claw);      // 波がしらの先は、爪のように裂ける
  vec2 v=q-KC;float ph=atan(v.y,-v.x);if(ph<-1.5708)ph+=2.*PI;
  if(ph<0.){float y=clamp(q.y/KC.y,-.2,1.),k=1.-y;D=abs(q.x+.13*k*k)-mix(.072,.185,k*k);tc=.45*y;len=q.y*h;}
  else{float x=min(ph/end,1.);D=max(abs(length(v)-KR)-mix(.072,.013,pow(x,.8)),(ph-end)*length(v)*.8);tc=.45+.55*x;len=(KC.y+ph*KR)*h;}
  D*=h;m=vec3(arc,len-c.x*200.,s*.5+b.w*40.);float tip=smoothstep(.55,1.,tc);
  vec4 P=n4(vec3(arc/38.,len/150.-c.x*1.3,s/160.+b.w)),Q=n4(vec3(arc/14.,len/80.-c.x*2.5,s/60.+b.w)),S=n4(vec3(arc/6.,len/34.-c.x*4.,s/30.+b.w));
  D+=((P.x-.5)*mix(12.,15.,tip)+(Q.x-.5)*mix(3.,7.,tip))*u;if(fine)D+=((Q.x-.5)*3.+(S.x-.5)*mix(1.8,4.,tip)-sq(1.-abs(2.*Q.y-1.))*3.)*u;
  fl=vec3(tc,P.z*.6+Q.z*.4,0.);return D;}
float crown(vec3 p,out vec3 m,out vec3 fl){
  float R=Ca.w;vec3 d=p-Ca.xyz;m=p;fl=vec3(0.);float bd=max(max(abs(d.x)-R*1.02,abs(d.y)-R*.62),max(d.z-R*1.45,-d.z-R*.3));if(R<6.)return 99.;if(bd>30.)return bd;
  vec4 A=n4(p/118.+Cb.y),B=n4(p/43.+Cb.y),C=n4(p/15.+Cb.y);d+=((A.xyz-.5)*62.+(B.xyz-.5)*21.)*(R/320.)*smoothstep(-.1,.5,d.z/R)+(C.xyz-.5)*3.;d.y/=.52;
  const float N=27.;float z=d.z/R,rh=length(d.xy)/R,ph=atan(d.y,d.x)*N/(2.*PI),k0=floor(ph);
  float rc=.12+.66*pow(max(z,0.),1.6),ds=(rh-rc)*R*.72,D=1e3,tip=0.;
  for(int j=-1;j<=1;j++){float k=k0+float(j);vec4 h=texture(nz,vec3(mod(k,N)*7.+3.5,Cb.y*9.+.5,11.5)/64.);float Lk=(.55+.62*h.x)*(1.-.55*Cb.x),da=(ph-(k+.5+.62*(h.y-.5)+(h.z-.5)*z*1.5))/N*2.*PI*rh*R*mix(1.,.62,abs(d.x)/max(length(d.xy),1.));
    float q=z/Lk,rad=R*mix(.052,.0085,smoothstep(.05,.95,q))*(1.+.5*sin(q*34.+h.w*20.)*smoothstep(.55,.95,q))*(1.-Cb.x);
    float x=max(length(vec2(ds,da))-rad,(z-Lk)*R);if(x<D)tip=q;D=smn(D,x,R*.055);
    vec3 e=vec3(ds,da,(z-Lk)*R);D=smn(D,length(e)-R*(.016+.024*h.w)*(1.-Cb.x),R*.03);
    e=vec3(ds,da-R*.01*(h.x-.5),(z-Lk-.075-.05*h.y)*R);D=min(D,length(e*vec3(1.,1.,.8))-R*(.008+.018*h.z)*(1.-Cb.x));e.z-=R*(.075+.09*h.w);D=min(D,length(e)-R*(.006+.012*h.x)*(1.-Cb.x));}
  float zr=.30+.42*A.w+.20*(B.w-.5)-.7*Cb.x,hole=smoothstep(.52,.70,B.x*.6+C.y*.4)*smoothstep(.12,.45,z);
  D=smn(D,max(abs(ds)-R*mix(.030,.008,smoothstep(0.,.5,z))+hole*R*.03,(z-zr)*R*.6),R*.05);
  {float q=z/(1.12*(1.-.5*Cb.x)),x=max(rh*R*.8-R*mix(.085,.018,smoothstep(0.,1.,q))*(1.+.4*sin(q*24.)*smoothstep(.5,.9,q)),(q-1.)*R);D=smn(D,x,R*.06);D=smn(D,length(vec3(d.xy*vec2(1.,.6),d.z-1.12*R))-R*.042,R*.04);}
  fl=vec3(clamp(max(tip,z/max(zr,.1)*.8),0.,1.),B.y*.6+C.z*.4,1.);m=p;return max(D,-(z+.12)*R);}
float field(vec3 p,out vec3 m,out vec3 fl){float D=1e3;vec3 m2,f2;m=p;fl=vec3(0.);
  for(int i=0;i<nw;i++){float x=wall(i,p,m2,f2);if(x<D){m=m2;fl=f2;}D=smn(D,x,16.);}
  {float x=crown(p,m2,f2);if(x<D){m=m2;fl=f2;}D=smn(D,x,14.);}
  if(side>0.)D=-smn(-D,abs(p.x)-150.-14.*sin(p.z*.045),50.);      // 術者の真ん前には水を立てない
  return D;}
float fd(vec3 p){vec3 a,b;return field(p,a,b);}
in vec2 vUv;
vec3 at(vec2 px,float l){vec2 g=cellOf(px+vec2(0.,l))-A0;return vec3(g*97.,l/(1.02*.73));}
vec4 shade(vec3 p){
  vec3 m,fl;float e=2.;fine=true;vec3 N=normalize(vec3(fd(p+vec3(e,0.,0.))-fd(p-vec3(e,0.,0.)),fd(p+vec3(0.,e,0.))-fd(p-vec3(0.,e,0.)),fd(p+vec3(0.,0.,e))-fd(p-vec3(0.,0.,e)))+vec3(0.,1e-5,1e-5));fine=false;
  float T=0.,TL=0.;for(int i=0;i<8;i++){float s=3.*pow(1.62,float(i)),d=s*.48;T+=clamp(.5-fd(p-V*s)/(4.+s*.35),0.,1.)*d;TL+=clamp(.5-fd(p+L*s)/(4.+s*.35),0.,1.)*d;}      // 厚み: 視線の先と、月の方
  field(p,m,fl);float nl=dot(N,L),nv=abs(dot(N,V)),F=.03+.97*pow(1.-nv,4.),wr=.5+.5*nl;vec3 R=reflect(-V,N),Q=refract(-V,N,.75);
  float th=exp(-TL/46.)*smoothstep(.35,-.35,nl);
  vec3 c=round_(Q)*exp(-T*vec3(.042,.0095,.0055))*1.25+mix(vec3(.004,.042,.085),vec3(.025,.40,.56),th)*(1.-exp(-T/22.))+vec3(.22,.80,1.)*th*th*.55*exp(-T/60.);
  c*=1.+1.6*flash;c+=round_(R)*F*1.3+core*pow(max(dot(R,L),0.),80.)*1.6;
  float k,lit=.10+.90*wr*wr+.6*flash;vec2 fp;
  if(fl.z<.5){k=clamp(mix(.16,.42,smoothstep(.1,.6,fl.x))+.75*smoothstep(.66,1.,fl.x)+.5*smoothstep(.55,.8,fl.y)*smoothstep(.2,.7,fl.x)+.5*smoothstep(50.,0.,p.z),0.,1.05);fp=m.xy/vec2(30.,52.);}
  else{k=clamp(.62*smoothstep(.72,1.05,fl.x)+.35*smoothstep(.56,.8,fl.y)*smoothstep(.2,.6,fl.x),0.,1.);fp=vec2(m.x+m.y*.6,m.z)/22.;}
  float f=lace(fp,k),f2=lace(fp+vec2(-.07,-.09),k);c=mix(c,vec3(.035,.33,.47)*(.4+.9*wr),smoothstep(.2,1.,k)*.40);c=mix(c,white(lit+.55*(f-f2),k),f*mix(.70,.95,k));
  float a=max(mix(.42,1.,1.-exp(-T/24.)),f*k);return vec4(c*a,a);}
void main(){
  vec2 px=box.xy+vec2(vUv.x,1.-vUv.y)*box.zw;o=vec4(0.);if(nw==0)return;
  float yf=side<0.?.04:3.2,l=0.,st=60.;{float y0=at(px,0.).y/97.,y1=at(px,400.).y/97.;l=(yf-y0)/(y1-y0)*400.;for(int i=0;i<3;i++){float y=at(px,l).y/97.,q=at(px,l+4.).y/97.;l+=(yf-y)*4./(q-y);}l=min(l,600.);if(l<0.)return;}
  float lp=l,Dm=1e3,lm=0.;bool in_=false;vec3 p;int i=0;
  for(int k=0;k<16;k++){float la=0.,lb=0.,iro=0.;for(;i<460;i++){if(l<0.||o.a>.97)break;p=at(px,l);if(side<0.?p.y<-330.:p.y<4.)break;
    float sh=99.;if(p.z<190.){sh=p.z*.73-textureLod(hf,p.xy/97./DOM+.5,0.).r;if(sh<1.)break;}
    float D=fd(p);
    if(!in_){if(D<0.){la=l;lb=lp;iro=-1.;in_=true;Dm=1e3;}
      else if(D<Dm){Dm=D;lm=l;}
      else if(Dm<2.4&&D>3.&&o.a<.01){lb=lm;iro=smoothstep(2.4,.2,Dm);Dm=1e3;}      // かすった縁を、なめらかにする
    }else if(D>1.)in_=false;
    lp=l;l-=in_?clamp(-D*.5,2.5,14.):clamp(min(D*.30,sh*.4),1.,16.);if(iro!=0.){i++;break;}}
    if(iro==0.)break;if(iro<0.&&la!=lb)for(int j=0;j<6;j++){float q=.5*(la+lb);if(fd(at(px,q))<0.)la=q;else lb=q;}
    vec4 c=shade(at(px,lb));if(iro<0.)o+=c*(1.-o.a);else o=c*iro;}
}`;
let NZ = null;
/** 64の3乗の、くり返せる乱数の箱 */
function noise3() {
  if (NZ) return NZ; const r = rng(9), n = 64, d = new Uint8Array(n ** 3 * 4); for (let i = 0; i < d.length; i++) d[i] = floor(r() * 256);
  NZ = new THREE.Data3DTexture(d, n, n, n); NZ.format = THREE.RGBAFormat; NZ.type = THREE.UnsignedByteType; NZ.minFilter = NZ.magFilter = THREE.LinearFilter; NZ.wrapS = NZ.wrapT = NZ.wrapR = THREE.RepeatWrapping; NZ.unpackAlignment = 1; NZ.needsUpdate = true; return NZ;
}
const FULL = new THREE.PlaneGeometry(2, 2), FLAT = 'out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const vec4s = n => ({value: Array.from({length: n}, () => new THREE.Vector4())});
function ocean(s) {
  const GRID = 260;        // 海面の網の細かさ
  const U = {...BOARD, t: {value: 0}, w: {value: 0}, tau: {value: 0}, amp: {value: 0}, ext: {value: 0}, lvl: {value: 0}, foam: {value: 1}, side: {value: -1}, freeze: {value: 0}, flash: {value: 0}, hf: {value: null}, nz: {value: noise3()}, box: {value: new THREE.Vector4()}, rb: {value: new THREE.Vector4()},
    EV: {value: EV.map(e => new THREE.Vector4(e.x, e.y, e.T, e.k))}, Ra: vec4s(NR), Rb: vec4s(NR), Wa: vec4s(NW), Wb: vec4s(NW), Wc: vec4s(NW), Ca: {value: new THREE.Vector4()}, Cb: {value: new THREE.Vector4()}, nw: {value: 0}, nr: {value: 0}};
  const head = `precision highp float;precision highp int;precision highp sampler3D;\n#define NE ${EV.length}\nuniform float t,w,tau,amp,ext,lvl,foam,side,freeze,flash;uniform sampler2D hf;uniform sampler3D nz;uniform vec4 EV[NE],box,rb,Ra[${NR}],Rb[${NR}],Wa[${NW}],Wb[${NW}],Wc[${NW}],Ca,Cb;uniform int nw,nr;\n${NOISE}`;
  const mat = (vs, fs, o = {}) => new THREE.ShaderMaterial({glslVersion: THREE.GLSL3, uniforms: U, vertexShader: head + vs, fragmentShader: `${head}layout(location=0) out vec4 o;\n${fs}`, side: THREE.DoubleSide, transparent: true, depthTest: true, depthWrite: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, ...o});
  const target = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o});
  const only = m => { const sc = new THREE.Scene(), q = new THREE.Mesh(FULL, m); q.frustumCulled = false; sc.add(q); return sc; };
  const hfRT = target(HN, HN), hs = only(mat(FLAT, 'in vec2 vUv;' + HF, {blending: THREE.NoBlending, depthTest: false, depthWrite: false}));
  const sc = new THREE.Scene(), sea = new THREE.Mesh(new THREE.PlaneGeometry(DOM, DOM, GRID, GRID), mat(SEA_V, SEA_F)); sea.frustumCulled = false; sc.add(sea);
  const vs = only(mat(FLAT, VOL, {blending: THREE.NoBlending, depthTest: false, depthWrite: false})), SS = 1.25;        // SS 巻く波を描く細かさ
  const g0 = target(W, H), KX = g0.pw / W, KY = g0.ph / H, koma = (w, h, o) => Object.assign(target(w, h, o), {pw: Math.round(w), ph: Math.round(h)});
  const kiru = (x0, y0, x1, y1) => { const r = (v, m, K) => Math.round(clamp(v, 0, m) * K), n = v => max(1, Math.ceil(v / 64)) * 64, a = r(x0, W, KX), b = r(y0, H, KY), w = n(r(x1, W, KX) - a), h = n(r(y1, H, KY) - b); return [a / KX, b / KY, w / KX, h / KY, w, h]; };
  const kado = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ground(AU + a * DOM / 2, AV + b * DOM / 2)), xs = kado.map(p => p[0]), ys = kado.map(p => p[1]), RB = kiru(min(...xs) - 9, min(...ys) - 260, max(...xs) + 9, max(...ys) + 45); U.rb.value.set(...RB);        // 上の260は、波の高さの分
  const one = (layer, box) => {
    const rt = koma(RB[4], RB[5], {depthBuffer: true, samples: 4}), face = s.quad({at: [RB[0] + RB[2] / 2, RB[1] + RB[3] / 2], size: [RB[2], RB[3]], layer, u: {map: rt.texture}, frag: `vec4 fx(vec2 p){return texture(map,p*.5+.5);}`});
    box = kiru(box[0], box[1], box[0] + box[2], box[1] + box[3]); const [x, y, w, h] = box, vt = koma(box[4] * SS, box[5] * SS), vol = s.quad({at: [x + w / 2, y + h / 2], size: [w, h], layer, u: {map: vt.texture}, frag: `vec4 fx(vec2 p){return texture(map,p*.5+.5);}`});
    return {rt, face, vt, vol, box};
  };
  const back = one('floor', fit(AU, AV, [380, 0, 920, 760]).map(Math.round)), front = one('front', fit(AU, AV, [420, 420, 800, 480]).map(Math.round));
  let mae = []; s.before((t, R) => {
    const w = still(t), c = calm(t), fall = ease5(seg(t, HOLD, HOLD + .62)); U.t.value = t; U.w.value = w; U.tau.value = tau(w); U.amp.value = (.34 + .66 * smooth(seg(w, .05, 1.2))) * (1 - c) + .012 * c;
    U.ext.value = mix(1.62, 2.66, easeOut(seg(t, 0, .42))); U.lvl.value = mix(13, 3, c); U.foam.value = 1 - smooth(seg(t, HOLD, 2.25)); U.hf.value = hfRT.texture; U.freeze.value = seg(t, HIT - .02, HIT + .03);
    U.flash.value = .9 * smooth(seg(t, HIT - .10, HIT - .01)) * exp(-max(0, t - HIT) * 9);
    let n = 0;
    { const p = seg(w, HIT - .60, HIT), z = (70 * smooth(seg(p, 0, .4)) + 120 * p ** 1.7 + 85 * p ** 7) * (1 - fall) / .73, cu = smooth(seg(p, .28, .97));
      if (p > 0 && fall < 1) for (const [x, y, a, k, len, nl, kp, seed, dx] of [[-1.86, -.70, .34, 1.06, 1.55, 1.05, .30, 4.2, .62], [1.90, -1.00, PI - .24, .93, 1.4, 1.15, .30, 9.7, .58]]) {
        const o = -dx * (1 - p ** 1.6); U.Wa.value[n].set((x + cos(a) * o) * 97, (y + sin(a) * o) * 97, a, z * k); U.Wb.value[n].set(kp / 97, len * 97, cu, seed); U.Wc.value[n].set(w * 1.5, cos(a) > 0 ? 1 : -1, nl * 97, 0); n++; } }
    U.nw.value = n; n = 0;
    { const q = w - (HIT - .10), on = q > 0 && t < 2.3; U.Ca.value.set(4, -112, 250, on ? 300 * blast(q, 26) : 0); U.Cb.value.set(1.02 * smooth(seg(t, HOLD, 2.25)), 3.1, 0, 0); }
    for (const b of RIDGES) { const p = seg(w, b.T - b.rise, b.T), q = w - b.T; if (p <= 0 || q > .3 || n >= NR) continue; const o = -b.D * (1 - p ** 1.6) + (q > 0 ? .30 * blast(q, 8) : 0);
      U.Ra.value[n].set(b.x + cos(b.a) * o, b.y + sin(b.a) * o, b.a, b.H * smooth(p) ** .85 * (q > 0 ? exp(-((q / .15) ** 1.6)) : 1)); U.Rb.value[n].set(b.len, 0, 0, 0); n++; }
    U.nr.value = n;
    const umi = [w, U.amp.value, U.ext.value, U.lvl.value, U.foam.value].map(v => v.toFixed(4)).join(), nami = umi + [U.flash.value, fall, U.Ca.value.w, U.Cb.value.x].map(v => v.toFixed(3)).join(), ugoku = umi !== mae[0], ugokuNami = nami !== mae[1]; mae = [umi, nami];
    if (ugoku) { R.setRenderTarget(hfRT); R.render(hs, s.camera); }
    for (const [o, sd] of [[back, -1], [front, 1]]) { U.side.value = sd; if (ugoku) { R.setRenderTarget(o.rt); R.clear(); R.render(sc, s.camera); } o.vol.on = U.nw.value > 0; if (o.vol.on && ugokuNami) { U.box.value.set(...o.box); R.setRenderTarget(o.vt); R.render(vs, s.camera); } }
  });
  return {U, back, front};
}
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(AU, AV); B.cell(3.5, 12); C.cell(13, 6); D.cell(13.5, 11);
  ocean(s);
  for (const [i, e] of EV.entries()) sparks(s, {cell: [AU + e.x, AV + e.y], T: e.T, n: 70 + 14 * i, reach: 2.6, up: 300 + 40 * i, w: 1.1, life: Math.min(.7, HIT - e.T), pal: PAL.青白, k: .8, seed: 11 + i});
  glow(s, {actor: A, T: 2.30, r: 6.5, life: 1.8, pal: PAL.MP, pal2: PAL.海, k: 1.0, seed: 3});
  gather(s, {actor: A, T: 2.85, dur: 1.2, r: 470, n: 300, swirl: 0, floor: 0, warp: 0, core: .6, pal: PAL.MP, pal2: PAL.青白, k: .75, w: 1.0, seed: 5});      // 凪なので渦にしない。まっすぐ、静かに
  embers(s, {actor: A, T: 2.55, n: 130, r: 2.4, h: 300, dur: 1.2, life: 1.4, pal: PAL.MP, pal2: PAL.青白, k: 1.0, seed: 7});
  return t => {
    const f = ground(AU, AV); s.dim(.55, [f[0], f[1] - 60], 700);
  };
}

return { info, build };
};
