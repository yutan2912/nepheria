// 試す/enshutsu/utsusu.mjs が、VFX支部の「一滴の宣戦」から作った。ここは直さない
export default (yobu) => {
const {THREE, W, H, seg, mix, clamp, smooth, easeIn, easeOut, blast, env, ground, cellPx, rng} = yobu("舞台");
const {PAL} = yobu("色");
const {sigil} = yobu("部品_陣");
const {mark} = yobu("部品_印");
const {sin, cos, exp, max, min, abs, PI, sqrt, hypot, atan2, floor} = Math, TAU = PI * 2;
const info = {sec: 2.7, stops: [[.957, .067]], HIT: .90};
const HIT = info.HIT, FIRE = .41, STOP = .475, FALL = .56, TOUCH = .835, IGN = 1.10, STRIKE = 1.28, DIVE = 1.40, LAST = 2.30;
const h1 = n => { let x = Math.imul((n | 0) ^ 0x9E3779B9, 0x85EBCA6B); x ^= x >>> 13; x = Math.imul(x, 0xC2B2AE35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
const wob = (x, z = 0) => { const i = floor(x), f = x - i; return mix(h1(i + z * 1013), h1(i + 1 + z * 1013), f * f * (3 - 2 * f)); };   // 丸い波
const kink = (x, z = 0) => { const i = floor(x), f = x - i; return mix(h1(i + z * 1013), h1(i + 1 + z * 1013), f); };                     // 折れ線の波(稲妻)
const pal = p => ({core: p.core, mid: p.mid, deep: p.deep});
const CAUS = `float caus(vec2 p,float T){vec2 i=p;float c=1.;for(int n=0;n<4;n++){float k_=T*(1.-3.5/float(n+1));i=p+vec2(cos(k_-i.x)+sin(k_+i.y),sin(k_-i.y)+cos(k_+i.x));vec2 q=1.25/vec2(sin(i.x+k_),cos(i.y+k_));c+=1./length(q);}
    c/=4.;return pow(abs(1.17-pow(c,1.4)),8.);}`;
const LOOK = CAUS + `
  const float TAU=6.2831853;
  float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
  float turn(float a){return a-TAU*floor(a/TAU+.5);}
  float map(vec3 p);
  vec3 nor(vec3 p){const vec2 e=vec2(.006,-.006);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
  vec3 glowAt(vec2 g){float r=dot(g,g);return lit*(core*.90*exp(-r*8.)+mix(mid,core,.14)*.62*exp(-r*1.8)+mid*.16*exp(-sqrt(r)*1.2));}
#ifndef WB
#define WB 1.
#endif
  vec3 bed(vec2 g,vec3 T);                                                                                  // 水越しに見える底
  vec3 look(vec3 o,vec3 r){
    if(r.z<-.015){vec2 g=o.xy+r.xy*(max(o.z,0.)/-r.z);return glowAt(g)*smoothstep(-.015,-.25,r.z)+deep*.30;}
    vec3 c=vec3(dot(r,er),dot(r,eu),dot(r,ef));float w=dot(c,vec3(-.521,.661,.541));
    return mix(deep*.30,mix(deep,mid,.22)*.55,smoothstep(0.,.9,r.z))+vec3(.90,.98,1.)*(smoothstep(.885,.955,w)*1.9+smoothstep(.55,.95,w)*.22)
      +mix(mid,core,.7)*smoothstep(.10,.02,abs(c.x-.72))*smoothstep(-.1,.4,c.y)*.8+mix(mid,core,.9)*smoothstep(.80,.93,dot(c,vec3(-.430,.560,-.708)))*1.9;}
  vec4 wet(vec3 p,vec3 N,vec3 rd,float fo,float gd){
    float nv=clamp(-dot(N,rd),0.,1.),Fr=.03+.97*pow(1.-nv,4.5),ti=.02;vec3 T=refract(rd,N,.752),q=p;bool bt=false;
    for(int i=0;i<22;i++){q=p+T*ti;if(q.z<.004){bt=true;break;}float d=-map(q);if(d<.0025)break;ti+=max(d,.008);}
    vec3 tr;if(bt)tr=bed(q.xy,T);else{vec3 n2=nor(q),O=refract(T,-n2,1.33);if(dot(O,O)<.01)O=reflect(T,-n2);tr=look(q,O);}
    vec3 ab=exp(-ti*vec3(6.,1.1,.55));float body=1.-exp(-ti*5.),L=lit*exp(-max(p.z,0.)*fall)/(1.+.35*dot(p.xy,p.xy)),up=dot(N,vec3(0.,0.,1.));
    vec3 R=reflect(rd,N),c=look(p,R)*(Fr*1.2+.06)+tr*ab*(.20+.80*body)*(1.-Fr);
    c+=mix(deep,mid,.12)*.34*body+mix(mid,core,clamp(.40*L-.25,0.,1.))*L*(.05+.16*body);
    float web=caus(vec2(atan(p.y,p.x)*4.5+sd,p.z*3.4-t*2.6)+N.xy*.8,t*1.6);c+=mix(mid,core,smoothstep(.1,.9,web))*web*L*.50*smoothstep(.03,.2,p.z)*WB;
    float rim=smoothstep(.30,.92,1.-nv);c+=mix(mid,core,.72)*rim*rim*(.80+.75*L)*(.62+.38*dot(N,eu));              // ふちの光。上を向いた側ほど明るい
    float sp=dot(R,er*-.36+eu*.62+ef*.697);c+=vec3(1.)*(smoothstep(.965,.992,sp)*2.4+smoothstep(.80,.98,sp)*.25);
    float sp2=dot(R,er*.80+eu*.42+ef*.43);c+=mix(mid,core,.85)*smoothstep(.950,.99,sp2)*1.3;
    c=mix(c,mix(mix(deep,mid,.7),vec3(.93,.99,1.),clamp(.25+.5*up+.45*L,0.,1.))*(.70+.55*L),fo);
    vec3 au=vec3(1.,.80,.22)*(.55+.9*rim+1.1*(1.-nv))+vec3(1.,.97,.80)*(1.5*pow(nv,5.)+.8*Fr);c=mix(c,au,gd);
    return vec4(c,clamp(body*.72+Fr*.6+rim*rim*.5+fo*.9+gd,0.,.97));}
`;
const NF = 17, NJ = 7;
const CROWN = `uniform vec4 F[${NF}],E[${NF}],J[${NJ}];
#define WB (1.-cm*step(p.z,lv+.12))
` + LOOK + `
  float n3(vec3 p){float i=floor(p.z),f=fract(p.z);f=f*f*(3.-2.*f);return mix(noise(p.xy+i*17.3),noise(p.xy+(i+1.)*17.3),f);}
  vec3 bed(vec2 g,vec3 T){
    vec2 o=T.xy/max(-T.z,.25);vec3 c=deep*mix(.35,.20,cm)+glowAt(g)*.55*(1.-.86*cm);float v=caus((g+o*.05)*8.5+vec2(noise(g*2.3+t*.3),noise(g*2.3+7.-t*.3))*1.2+sd,t*1.5),u=caus((g+o*.26)*6.+3.+sd,t*1.2);
    v=mix(v,v*sqrt(v)*2.1,cm);c+=mix(mid,core,smoothstep(.15,.9,v))*v*(.55+.95*lit)+mid*u*(.16+.40*lit)*(1.-.4*cm);
    if(el>.01){vec2 w=vec2(n3(vec3(g*2.3,t*.9)),n3(vec3(g*2.3+9.,t*.9)))-.5;float a=abs(n3(vec3(g*3.1+w*1.9,t*1.1+sd))-.5),b=abs(n3(vec3(g*6.2+w*3.1+4.,t*1.6+sd))-.5),l=exp(-a*95.)+.6*exp(-b*80.)*smoothstep(.2,0.,a);c+=(mix(vec3(1.,.80,.20),vec3(1.,.98,.80),smoothstep(.35,.95,l))*l*1.8+vec3(1.,.76,.18)*exp(-a*11.)*.12)*el*(1.+3.*step(.001,w3.y)*exp(-pow((length(g-c3)-w3.x)/.11,2.)));}
    return c;}
  float hfac(vec2 d){return 1.-low*smoothstep(-.15,.80,dot(d,fd));}
  float Rc(float z,float Z){return z<Z?mix(Rb,Rr,pow(max(z,0.)/Z,1.5)):Rr+(z-Z)*(m1+m2*(z-Z));}
  float cosA(float z,float Z){float s=z<Z?1.5*(Rr-Rb)/Z*sqrt(max(z,0.)/Z):m1+2.*m2*(z-Z);return 1./sqrt(1.+s*s);}
  float bnd(vec2 g){vec2 a=abs(g);return (pow(pow(a.x,5.)+pow(a.y,5.),.2)*2.+.20*(noise(g*3.1+vec2(t*.9,0.))*.6+noise(g*7.3-t*.8)*.4-.5))/pr;}      // マスのふちで 1
  float sea(vec2 g,float r,vec2 d){
    float b=bnd(g);
    float h=(lv+rip*(noise(g*9.+vec2(-t*1.7,t))+.7*noise(g*17.+t*2.2)-.85))*sqrt(max(1.-pow(min(b,1.),7.),0.))-.02*step(1.,b);
    for(int i=0;i<3;i++){vec4 w=i==0?w0:i==1?w1:w2;float x=(r-w.x)/w.z;h+=w.y*exp(-x*x)*smoothstep(1.02,.86,b);}
    if(w3.y>.001){float x=(length(g-c3)-w3.x)/w3.z,y=(length(g-c3)-w3.x*.52)/w3.z;h+=w3.y*(exp(-x*x)+.55*exp(-y*y))*smoothstep(1.02,.86,b);}
    if(hs>.001){float x=(r-Rs)/ws,nn=noise(d*7.+vec2(sd,r*3.-t*7.)),mm=noise(d*17.+vec2(r*6.-t*9.,sd)),ff=noise(d*37.+vec2(sd,r*11.-t*12.));h+=hs*exp(-x*x)*(.10+1.5*nn*nn+.9*mm*mm*nn*2.+.25*ff)-.03*(1.-exp(-x*x));}
    return h;}
  float fing(vec3 p,float r,float da,vec4 f,vec4 e,float Z){
    float zb=max(f.z-f.w,0.),zc=clamp(p.z,0.,zb),u=max(zc-Z,0.),ub=max(zb-Z,0.),R=Rc(zc,Z);
    float wg=e.y*u+.07*sin(u*6.5+e.y*60.+t*2.)*min(u*2.,1.),w2=e.y*ub+.07*sin(ub*6.5+e.y*60.+t*2.)*min(ub*2.,1.);
    vec3 q=vec3(2.*r*sin(turn(da-wg)*.5),(r-R)*cosA(zc,Z),p.z-zc),q2=vec3(2.*r*sin(turn(da-w2)*.5),r-Rc(zb,Z),p.z-zb);
    float y=clamp((zc-Z*.8)/max(zb-Z*.8,.05),0.,1.),b=f.y*mix(.30,1.45,smoothstep(0.,.85,zc/Z))*mix(1.,.50,pow(y,.8));
    b*=1.-e.w*(.5-.5*cos((zb-zc)/e.z*TAU));                                                                     // くびれて、粒の列にちぎれる
    return smin(length(q)-b,length(q2)-f.w,.05);}
  float skirt(vec3 p,float r,float th,vec2 d){
    float n=25.,id=floor(fract(th/TAU+1.)*n),K=1e3,bm=0.,Z=max(r2.z,.02),cs=Z/sqrt(Z*Z+(r2.y-r2.x)*(r2.y-r2.x));
    for(int k=-1;k<=1;k++){float i=mod(id+float(k),n),a=hash(vec2(i,3.3)),b=hash(vec2(i,7.7)),c=hash(vec2(i,11.1)),da=turn(th-(i+.5+(a-.5)*.7)/n*TAU);
      float zt=Z*r3*(.70+1.15*b*b),zc=clamp(p.z,0.,zt),R=mix(r2.x,r2.y,pow(zc/Z,1.15));bm+=(.08+.34*b)*exp(-da*da*r*r/.006);
      K=smin(K,length(vec3(2.*r*sin(da*.5),(r-R)*cs,p.z-zc))-(.018+.030*c)*mix(1.35,.60,smoothstep(zt*.4,zt,zc))*smoothstep(0.,.25,r3),.035);}
    if(r2.w>0.){float Zr=Z*r3*(.58+bm),zc=clamp(p.z,0.,Zr),R=mix(r2.x,r2.y,pow(zc/Z,1.15))+.05*(noise(d*4.+sd)-.5),k=noise(d*9.+vec2(zc*5.,sd-t))*.6+noise(d*21.+vec2(sd,zc*9.-t*2.))*.4,h=mix(.050,.016,smoothstep(0.,.45*Z,zc))+.020*smoothstep(Zr-.10,Zr,zc);
      K=smin(K,length(vec2((r-R)*cs,p.z-zc))-mix(-.03,h,smoothstep(1.-r2.w-.12,1.-r2.w+.12,k+.12*step(.99,r2.w))),.05);}
    return K;}
  float map(vec3 p){
    float r=length(p.xy);vec2 d=p.xy/max(r,1e-4);float D=(p.z-sea(p.xy,r,d))*.62;
    if(cr>0.){
      float th=atan(d.y,d.x),hf=hfac(d),Z=max(Zp*hf,.03),x=fract(th/TAU+1.)*${NF}.,bm=0.,K=1e3;int id=int(floor(x));
      for(int k=-1;k<=1;k++){int i=(id+k+${NF})%${NF};vec4 f=F[i],e=E[i];float da=turn(th-f.x);bm+=e.x*exp(-da*da*r*r/.016);K=smin(K,fing(p,r,da,f,e,Z),.05);}
      if(wl>0.){
        float Zr=max(Zm*hf,.02)*(.74+bm+.16*pow(noise(d*13.+sd),2.)),zc=clamp(p.z,0.,Zr),R=Rc(zc,Z)*(1.+.10*(noise(d*2.3+vec2(sd,zc*1.5-t*1.4))-.5)*smoothstep(0.,.5,zc)),
          k=noise(d*5.+vec2(zc*2.6,sd-t*.9))*.62+noise(d*13.+vec2(sd,zc*6.-t*2.))*.38,op=smoothstep(ho*1.25-.30,ho*1.25-.02,k),
          lz=smoothstep(Zr-min(.22,Zr*.6),Zr,zc),h=mix(mix(.10,thW,smoothstep(0.,.4*Z,zc)),rr*(.55+.9*noise(d*8.+sd)),lz*lz);
        h=mix(-.03,h+.02*ho*smoothstep(1.,.2,op),op)*wl;
        K=smin(K,length(vec2((r-R)*cosA(zc,Z),p.z-zc))-h,.10);}
      if(r3>.02)K=smin(K,skirt(p,r,th,d),.06);
      D=smin(D,K,.12);}
    if(jt>0.)for(int i=0;i<${NJ};i++){vec4 j=J[i];if(j.z<.02)continue;float zc=clamp(p.z,0.,j.z),b=j.w*mix(1.5,.34,pow(zc/j.z,.55));D=smin(D,length(vec3(p.xy-j.xy*(1.+.10*zc),p.z-zc))-b,.09);}
    return D;}
  vec4 ray(vec2 px){
    vec2 o=px-ft;vec3 p0=vec3(Ji.x*o.x+Ji.y*o.y,Ji.z*o.x+Ji.w*o.y,0.),p=p0;float sT=-p0.y/ef.y,s1=top/ef.z,s0=0.;
    if(side>0.)s0=max(0.,sT);else s1=min(s1,sT);if(s1<=s0)return vec4(0.);
    float s=s1,d=1.;bool hit=false,in_=side<0.;
    for(int i=0;i<120;i++){p=p0+ef*s;d=map(p);if(in_){if(d<.004){s-=.02;if(s<s0)break;continue;}in_=false;}if(d<.0035){hit=true;break;}s-=max(d*.72,.004);if(s<s0)break;}
    if(!hit)return vec4(0.);
    float r=length(p.xy);vec2 dr=p.xy/max(r,1e-4);vec3 N=nor(p);float up=smoothstep(.03,.2,p.z);
    vec2 f1=vec2(noise(dr*24.+vec2(sd,p.z*3.-t*5.)),noise(dr*24.+vec2(sd+7.,p.z*3.-t*5.)))-.5;N=normalize(N+vec3(-dr.y,dr.x,0.)*f1.x*.55*up+vec3(0.,0.,1.)*f1.y*.20*up);
    float fm=fo*smoothstep(.40,.78,noise(dr*11.+vec2(p.z*4.-t*4.,sd))*.6+noise(dr*31.+vec2(sd,p.z*11.-t*8.))*.4+.12*(1.-up));
    float gd=0.;for(int j=0;j<2;j++){vec4 g=j==0?g0:g1;gd=max(gd,g.w*smoothstep(.22,.06,abs(turn(atan(dr.y,dr.x)-g.x))*r)*smoothstep(g.y,g.z,p.z));}
    vec4 c=wet(p,N,-ef,fm,gd);
    {float b=bnd(p.xy),n_=noise(p.xy*7.+vec2(t*1.3,sd)),e=smoothstep(.85,.95,b)*smoothstep(1.03,.97,b)*smoothstep(.22,.08,p.z)*eg*(.10+1.9*n_*n_),hi=smoothstep(lv+.05,lv+.18,p.z),z_=hi*cm*jt,lo=(1.-hi)*cm;
     c.rgb+=deep*.30*lo*(1.-c.a)+mix(mid,core,.35)*.42*(.55+.45*N.z)*z_;c.a=max(c.a,max(.84*lo,.72*z_));c.rgb+=mix(mid,core,.72)*e*.95;c.a=max(c.a,min(e,.9));
     if(w3.y>.001){float x=(length(p.xy-c3)-w3.x-.02)/.030,l=exp(-x*x)*min(w3.y*9.,1.)*smoothstep(1.02,.90,b)*(.45+.9*noise(p.xy*9.+sd));c.rgb+=mix(mid,core,.85)*l*1.3;c.a=max(c.a,min(l,.9));}}      // 岸と輪の光
    if(side>0.)c.a=min(c.a,mix(.62,.97,smoothstep(lv+.02,lv+.14,p.z)));                                      // 駒の足は、水越しに見せる
    return c;}
  vec4 fx(vec2 _){vec2 px=vec2(gl_FragCoord.x,1080.-gl_FragCoord.y);return (ray(px+vec2(-.125,-.375))+ray(px+vec2(.375,-.125))+ray(px+vec2(.125,.375))+ray(px+vec2(-.375,.125)))*.25*k;}`;
const NB = 9;
const DROP = `uniform vec4 B[${NB}];` + LOOK + `
  vec3 bed(vec2 g,vec3 T){return glowAt(g)+deep*.3;}
  float map(vec3 p){
    p.z-=hz;vec3 c=vec3(dot(p,er),dot(p,eu),dot(p,ef));vec2 u=ax.xy;vec3 q=vec3(dot(c.xy,vec2(u.y,-u.x)),dot(c.xy,u),c.z)*vec3(sqrt(ax.z),1./ax.z,sqrt(ax.z));
    float l=length(q);vec3 n=q/max(l,1e-4);
    float R=B[0].z*(1.+ax.w*((1.5*n.y*n.y-.5)*cos(t*33.)*.9+n.x*n.y*n.z*1.8*sin(t*27.)+(n.x*n.x-n.z*n.z)*.6*sin(t*41.+1.))+.055*sin(n.x*3.6+t*8.)*sin(n.y*3.1-t*6.5)+.030*sin(n.y*6.+t*11.)*sin(n.x*5.-t*7.+n.z*3.)),d=l-R;
    for(int i=1;i<${NB};i++)if(B[i].z>.004)d=smin(d,length(c-vec3(B[i].xy,0.))-B[i].z,max(B[i].w,.01));
    if(tl.x>.03){vec2 e=vec2(dot(c.xy,vec2(u.y,-u.x)),-dot(c.xy,u));float x=clamp(e.y/tl.x,0.,1.),w=tl.y*x*(sin(x*7.-t*44.)+.5*sin(x*15.+t*61.));
      d=smin(d,(length(vec3(e.x-w,e.y-x*tl.x,c.z))-B[0].z*.95*pow(1.-x,1.30)*(1.+.16*x*sin(x*19.-t*30.)))*.85,.10);}      // 通った道に引く尾
    return d*.80;}
  vec4 ray(vec2 px){
    vec2 o=(px-at)/sc;float m=length(vec2(o.x,-o.y))-B[0].z*1.5;for(int i=1;i<${NB};i++)if(B[i].z>.004)m=min(m,length(vec2(o.x,-o.y)-B[i].xy)-B[i].z);
    {vec2 a=vec2(o.x,-o.y),b=-ax.xy*tl.x;m=min(m,length(a-b*clamp(dot(a,b)/max(dot(b,b),1e-4),0.,1.))-B[0].z);}if(m>.16)return vec4(0.);
    vec3 p0=vec3(0.,0.,hz)+er*o.x-eu*o.y,p;float s=.72,d;bool hit=false;
    for(int i=0;i<80;i++){p=p0+ef*s;d=map(p);if(d<.003){hit=true;break;}s-=max(d,.004);if(s<-.72)break;}
    if(!hit)return vec4(0.);
    vec3 W_=nor(p),n=vec3(dot(W_,er),dot(W_,eu),dot(W_,ef));float nv=clamp(n.z,0.,1.),rm=1.-nv,v=.5+.5*dot(n.xy,vec2(.50,-.866)),w2=.5+.5*dot(n.xy,vec2(-.55,.835));
    vec3 c=mix(deep*.30,mix(deep,mid,.42),smoothstep(.25,1.,v))*(.70+.5*rm);                                             // 透ける紺。光の抜ける側ほど明るい
    c+=mix(mid,core,.62)*pow(v,4.5)*smoothstep(.10,.45,rm)*smoothstep(1.02,.62,rm)*1.75;                                // 集まった光の三日月
    float cs=caus(n.xy*4.6+vec2(0.,t*1.2)+sd,t*1.9);c+=mix(mid,core,.5)*cs*.55*pow(v,5.)*smoothstep(1.,.5,rm);
    c+=mix(mid,core,.80)*smoothstep(.55,.95,rm)*(.26+.70*max(v*v,w2*w2*w2));                                             // ふちの細い光
    vec2 h=rot(.62)*(n.xy-vec2(-.40,.50));c+=vec3(1.)*(smoothstep(.035,-.03,length(max(abs(h)-vec2(.15,.045),0.))-.045)*1.9+smoothstep(.988,.996,dot(n,normalize(vec3(.46,-.40,.79))))*1.1);
    c+=mix(mid,core,.30)*gl*(.03+.26*v*v*v);
    return vec4(c,mix(.50,.97,smoothstep(.10,.80,rm)));}
  vec4 fx(vec2 _){
    vec2 px=vec2(gl_FragCoord.x,1080.-gl_FragCoord.y);vec4 c=(ray(px+vec2(-.125,-.375))+ray(px+vec2(.375,-.125))+ray(px+vec2(.125,.375))+ray(px+vec2(-.375,.125)))*.25;
    float r=length((px-at)/sc)/max(B[0].z,.02),o=max(r-.95,0.);c.rgb+=(mid*(.26*exp(-o*3.)+.09*exp(-o*.75))+core*.10*exp(-o*7.))*halo*(1.-c.a)*smoothstep(6.4,3.,r)*smoothstep(.70,1.15,r);
    return c*k;}`;
const STRIP = `vec4 fx(vec2 p){float T=col.r*sqrt(max(1.-p.y*p.y,0.));return T*vec4(1.,col.gba);}`;
const BEAD = `vec4 fx(vec2 p){float r=dot(p,p);if(r>1.)return vec4(0.);return gain*sqrt(1.-r)*vec4(1.,col);}`;
const SHADE = `
  float TH(vec2 u,float l){return textureLod(map,u,l).r;}
  vec2 slope(vec2 u,float l,float e){vec2 d=e/vec2(1920.,1080.);return vec2(TH(u+vec2(d.x,0.),l)-TH(u-vec2(d.x,0.),l),TH(u+vec2(0.,d.y),l)-TH(u-vec2(0.,d.y),l))/(2.*e);}
  vec4 fx(vec2 _){
    vec2 px=gl_FragCoord.xy,uv=px/vec2(1920.,1080.);vec4 f=texture(map,uv),m=textureLod(map,uv,3.);if(m.r<.002)return vec4(0.);
    float h=f.r,th=.07,aw=clamp(fwidth(h)*.8,.012,.09),cv=smoothstep(th-aw,th+aw,h),fo=clamp(f.g/max(h,.04),0.,1.6),lu=clamp(f.b/max(h,.04),0.,2.),gd=clamp(f.a/max(h,.04),0.,1.);
    vec2 g=slope(uv,0.,1.)*8.+slope(uv,1.5,3.)*8.;vec3 N=normalize(vec3(-g,1.));float l=length(N.xy);
    float up=(px.y-fy)/300.,sea=lit*exp(-max(up,0.)*1.9)*smoothstep(-.5,-.1,up+.2);       // 床の下の海から差す光。根元ほど強い
    float key=max(dot(N.xy,vec2(-.50,.86)),0.),und=max(dot(N.xy,vec2(.46,-.89)),0.),dep=1.-exp(-h*1.1);
    float hl=max(smoothstep(.960,.988,dot(N,normalize(vec3(-.36,.44,.82)))),smoothstep(.970,.992,dot(normalize(N.xz),normalize(vec2(-.46,.89))))*smoothstep(-.25,.10,N.y)*smoothstep(.05,.30,h));
    float edge=smoothstep(th+.26,th+.01,h)*smoothstep(.06,.42,l),bl=smoothstep(.02,.20,h-m.r);
    vec3 c=mix(deep,mid,.16)*(.56+.45*N.y)*(.5+.5*lu)+mid*(.13+.40*key)*lu;                              // 体は紺。光は、ふちと、下から透ける所に集める
    c+=mix(mid,core,.45)*pow(und,1.5)*smoothstep(1.02,.72,l)*(.85+1.5*sea);
    c+=mix(mid,core,.85)*smoothstep(.50,.96,l)*(.26+1.35*key)*lu;
    c+=mix(mid,core,.45)*sea*(.04+.34*(1.-dep)+.45*key)+core*edge*(.38+.5*sea)*lu;
    c+=vec3(1.)*hl*(1.35+.4*sea);
    c=mix(c,mix(mix(deep,mid,.75),vec3(.94,.99,1.)*1.08,smoothstep(.05,.75,key+.35*lu-.25*und))*(.8+.5*sea),smoothstep(.40,1.1,fo)*.9);
    vec3 au=vec3(.50,.32,.03)*(.7+.6*N.y)+vec3(1.,.82,.24)*(.35+1.0*key+1.2*pow(und,1.5))+vec3(1.,.97,.76)*(hl*1.7+edge*.6+smoothstep(.6,1.,l)*.8);
    c=mix(c,au*1.3,smoothstep(.05,.8,gd));
    c+=mix(mid,core,.18)*.30*bl*lu*(.55+.45*N.y);float al=max(mix(.17,.86,smoothstep(.07,1.35,h)),.78*bl);al=max(al,max(smoothstep(.40,1.1,fo)*.9,clamp(hl+edge*.5+smoothstep(.6,1.,l)*.6,0.,.95)));al=max(al,gd*.95);
    return vec4(c*al*cv,al*cv);}`;
function makeWater(s) {
  const one = layer => {
    const scene = new THREE.Scene(), rt = new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter});
    const strip = s.ribbon({max: 20000, frag: STRIP, blend: s.blend.ADD}); scene.add(strip.mesh);
    const face = s.quad({at: [W / 2, H / 2], size: [W, H], layer, u: {map: rt.texture, lit: 0, fy: 480, ...pal(PAL.海)}, frag: SHADE});
    return {scene, rt, strip, face};
  };
  const w = {back: one('floor'), front: one('front')};
  s.before((t, R) => { for (const o of [w.back, w.front]) { const on = o.scene.children.some(c => c.visible); o.face.on = on; if (!on) continue; R.setRenderTarget(o.rt); R.clear(); R.render(o.scene, s.camera); } });
  return w;
}
const LIGHT = CAUS + `
  vec4 fx(vec2 p){
    vec2 g=vec2(p.x,-p.y)*S*.5;float r=length(g);if(r>S*.5)return vec4(0.);vec2 d=g/max(r,1e-3);
    float nz=noise(d*2.2+sd)*.6+noise(d*6.+sd)*.4,r1=r*(1.25-.5*nz);vec2 q=g*scl+vec2(noise(g*.9),noise(g*.9+7.))*.7+sd;
    float c=caus(q,t*1.4+sd),c2=caus(q*1.9+5.,t*1.8),in_=smoothstep(R,R*.30,r1)*smoothstep(ho-.35,ho+.25,r1+.02),pool=exp(-r*r/(R*R*.10));
    float v=c*1.0+c2*.45*c;vec3 o=(mix(mid*.8,core,smoothstep(.25,1.3,v))*v*1.65+mix(deep,mid,.30)*.22)*in_+mix(mid,core,.7)*pool*hot;return vec4(o*k,clamp(in_*k*.30,0.,.6)*(1.-min(v,1.)));}`;
const SEAM = `vec4 fx(vec2 p){vec2 g=vec2(p.x,-p.y)*S*.5,a=fract(g+o),f=.5-abs(a-.5);float r=length(g),n=noise(g*1.7+sd)*.6+noise(g*4.3+sd)*.4;if(r>S*.5)return vec4(0.);
  float l=exp(-f.x*f.x*7000.)+exp(-f.y*f.y*7000.)+.22*(exp(-f.x*22.)+exp(-f.y*22.)),x=R*(.72+.56*n)-r,b=smoothstep(0.,.10,x)*exp(-max(x,0.)*w)*(.35+1.1*noise(g*6.-t*3.));
  return vec4(mix(mid,core,smoothstep(.5,1.3,l*b))*l*b*k*smoothstep(S*.5,S*.36,r),0.);}`;
const FOAM = `
  float cel(vec2 p){vec2 b=floor(p);float a=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 e=b+vec2(i,j);a=min(a,length(e+.5+(vec2(hash(e+3.1),hash(e+17.7))-.5)*.84-p));}return a;}
  vec4 fx(vec2 p){
    vec2 g=vec2(p.x,-p.y)*S*.5;float r=length(g);vec2 d=g/max(r,1e-3);
    float n=noise(d*2.4+sd)*.62+noise(d*5.5+sd)*.38,Rn=R*(.74+.42*n);if(r>Rn)return vec4(0.);
    float z=max(R,.2)/1.9;vec2 u=g/z,w=u+(vec2(noise(u*2.4+sd),noise(u*2.4+7.))-.5)*.42;float a=cel(w*4.4+sd),b=cel(w*10.+sd),c2=cel(w*23.+sd);
    float x=(r+z*(.24*a+.10*b))/max(Rn,1e-3);if(x>1.)return vec4(0.);
    float q=a+.34*(b-.30)+.18*(c2-.30),lace=smoothstep(mix(-.05,.52,er),mix(.18,.74,er),q),rim=smoothstep(.78,.96,x)*(1.-er*er);
    float band=smoothstep(1.,.955,x)*smoothstep(mix(.02,.78,er),mix(.46,1.,er),x),f=band*max(lace,rim*.9)*(1.-smoothstep(.60,1.,er));
    float lum=clamp(.34+.55*smoothstep(.12,.75,q)+.38*rim+.34*(noise(u*36.)-.5),0.,1.);
    vec3 c=mix(mix(deep,mid,.70),vec3(.90,.98,1.),smoothstep(.15,.95,lum))*(.72+.50*(1.-er));
    float un=band*(1.-er)*.5;vec3 wet=mix(deep,mid,.30);float al=max(f*mix(.50,.90,lum),un*.7);return vec4(mix(wet*un,c,f)*k,al*k);}`;
const CHARGE = `
  float n3(vec3 p){float i=floor(p.z),f=fract(p.z);f=f*f*(3.-2.*f);return mix(noise(p.xy+i*17.3),noise(p.xy+(i+1.)*17.3),f);}
  vec4 fx(vec2 p){vec2 g=vec2(p.x,-p.y)*S*.5;vec2 a_=abs(g);float r=length(g),bx=max(a_.x,a_.y);
    vec2 w=vec2(n3(vec3(g*2.3,t*.9)),n3(vec3(g*2.3+9.,t*.9)))-.5;float v=abs(n3(vec3(g*2.1+w*1.9,t*.75+sd))-.5),u=abs(n3(vec3(g*4.6+w*3.1+4.,t*1.1+sd))-.5);
    float m=smoothstep(R,R*.55,r*(1.1-.3*n3(vec3(g*1.7,t*.5))))*mix(.18,1.,smoothstep(.18,.44,r)),ln=exp(-v*120.)+.60*exp(-u*95.)*smoothstep(.20,.0,v),gl=exp(-v*12.)*.16;
    vec3 c=mix(vec3(1.,.80,.20),vec3(1.,.98,.80),smoothstep(.35,.95,ln))*ln*1.9+vec3(1.,.76,.18)*gl;return vec4(c*m*k,clamp(ln*m*k*.5,0.,.6));}`;
const BALL = `vec4 fx(vec2 p){float x=p.x*.5+.5,w=mix(sqrt(max(1.-p.x*p.x,0.)),pow(x,.85)*pow(max(1.-x,0.),.42)*1.92,col.g);if(w<.02)return vec4(0.);float Y=p.y/w;if(abs(Y)>1.)return vec4(0.);
  vec2 q=vec2(p.x*mix(1.,.55,col.g)*sqrt(1.-Y*Y*.5),-Y),m=vec2(q.x*vB.x-q.y*vB.y,-(q.x*vB.y+q.y*vB.x));vec3 N=normalize(vec3(m,sqrt(max(1.-dot(m,m),0.))+.06));
  float rim=1.-N.z,f=pow(max(dot(N,normalize(vec3(.45,-.75,.48))),0.),3.),h=smoothstep(.90,.97,dot(N,normalize(vec3(-.42,.58,.70))));
  vec3 c=deep*.60+mid*.05+mix(mid,core,.55)*f*1.35+mix(mid,core,.75)*smoothstep(.40,.95,rim)*.80,g=vec3(1.,.74,.16)*.80+vec3(1.,.92,.52)*(f*1.2+smoothstep(.3,1.,rim)*.9);
  c=mix(c,g,col.r)*col.b+vec3(1.)*h*2.;return vec4(c*gain,clamp(.50+.45*rim+h,0.,1.)*cover);}`;
const GLINT = `vec4 fx(vec2 p){float r=length(p),a=atan(p.y,p.x),n=noise(vec2(cos(a),sin(a))*3.1+sd)*.6+noise(vec2(cos(a),sin(a))*7.3+sd+t*2.)*.4,ry=pow(n,3.2)*2.6*exp(-r*5.2);
  return vec4((vec3(1.,.82,.24)*(exp(-r*7.5)*.42+ry*.55)+vec3(1.,.97,.86)*(exp(-r*r*120.)*2.2+ry*ry*.7))*k*smoothstep(1.,.5,r),0.);}`;
const WIRE = `vec4 fx(vec2 p){float y=abs(p.y),fw=fwidth(p.y),c=smoothstep(.40+fw*.7,.40-fw*.7,y),g=pow(max(1.-y,0.),1.5);
  return vec4((mix(vec3(1.,1.,.94),col.rgb,.08)*c*1.9+col.rgb*g*1.15*(1.-c))*col.a,clamp(max(c,g*.85),0.,1.)*min(col.a,1.));}`;
const GLOWR = `vec4 fx(vec2 p){float y=abs(p.y),g=pow(max(1.-y,0.),2.2);return vec4(col.rgb*g*col.a,0.);}`;
const AU = [1, .82, .20], SEA = [.12, .74, 1];
/** 電流を帯の列にして out.back / out.front に積む(光は out.gb / out.gf)。at(x, t)=[px, py, 手前か]。T から L 秒で、頭が走り、尾が追い付いて消える
 *  w 太さpx  amp 折れの大きさ  fork 枝の数  fl 枝の長さ  back 真なら尾は追わず、その場で薄れる  run 頭が届くまでの割合  jump 真なら4コマごとに形が変わる(落ちる稲妻) */
function wire(out, {at, T, L, w = 9, amp = 1, c = AU, z = 1, g = 1, keep = .46, fork = 1, fl = 60, thin = .5, back = false, run: fast = .34, jump = false, acc = false}, t) {
  const q = (t - T) / L; if (q <= 0 || q >= 1) return; if (jump) z += floor((t - T) * 15) * 31;
  const gone = smooth(seg(q, keep, 1)), hd = (acc ? seg(q, 0, fast) ** 1.2 : easeOut(seg(q, 0, fast))) * (back ? 1 - .60 * gone : 1), tl = back ? 0 : gone, a = g * smooth(min(1, q * 9)) * (1 - seg(q, .66, 1) ** 1.6) * smooth(min(1, (hd - tl) / .30)); if (hd - tl < .02 || a < .01) return;
  const M = 28, P = Array.from({length: M + 1}, (_, i) => at(i / M, t)), len = [0]; for (let i = 1; i <= M; i++) len.push(len[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const all = len[M] || 1, where = x => { const f = clamp(x) * M, i = min(M - 1, floor(f)), e = f - i; return [mix(P[i][0], P[i + 1][0], e), mix(P[i][1], P[i + 1][1], e), P[e < .5 ? i : i + 1][2], mix(len[i], len[i + 1], e), P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]]; };
  const fold = (d, k) => (kink(d / 42 + t * 1.5, k) - .5) * 34 + (kink(d / 16 - t * 2.4, k + 50) - .5) * 15 + (kink(d / 6.5 + t * 3.5, k + 90) - .5) * 4.5;
  const point = x => { const [X, Y, f, d, dx, dy] = where(x), l = hypot(dx, dy) || 1, e = min(1, d / 26, (all - d) / 26), j = amp * e * fold(d, z); return [X - dy / l * j, Y + dx / l * j, f, dx / l, dy / l]; };
  const n = clamp(floor((hd - tl) * all / 3.2), 6, 120), pts = Array.from({length: n + 1}, (_, i) => point(mix(tl, hd, i / n)));
  const width = x => { const e = clamp((x - tl) / max(hd - tl, .05)); return w * mix(1, thin, x ** .8) * (.70 + .60 * wob(x * all / 30 - t * 3, z + 7)) * min(1, .16 + 6 * e, .10 + 7 * (1 - e)) + 1.6; }, shine = x => .66 + .60 * wob(x * all / 46 - t * 4, z + 23);
  let run = [pts[0]], from = 0; const push = (b, f) => { const i0 = from; if (run.length > 1) { const at_ = x => mix(tl, hd, mix(i0, b, x) / n), p = run; (f ? out.front : out.back).push({p, w: x => width(at_(x)), c: x => [...c, a * shine(at_(x))]});
    const step = max(1, floor(p.length / 14)), soft = p.filter((_, i) => i % step === 0 || i === p.length - 1); if (soft.length > 1) (f ? out.gf : out.gb).push({p: soft, w: x => 16 + width(at_(x)) * 3.4, c: x => [c[0], c[1], c[2], a * .20 * shine(at_(x)) * min(1, 6 * x, 6 * (1 - x))]}); } };
  for (let i = 1; i <= n; i++) { run.push(pts[i]); if (!!pts[i][2] !== !!pts[from][2]) { push(i, pts[from][2]); run = [pts[i]]; from = i; } } push(n, pts[from][2]);
  for (let k = 0; k < fork; k++) { const xb = .18 + .62 * h1(z * 13 + k), grow = seg(hd - xb, 0, .22); if (xb < tl || grow <= 0) continue; const b = point(xb), th = atan2(b[4], b[3]) + (h1(z * 17 + k) < .5 ? -1 : 1) * (.45 + .55 * h1(z * 19 + k)), l = min(fl, all * (.20 + .20 * h1(z * 23 + k))) * grow, m = max(3, floor(l / 5)), p = [];
    for (let i = 0; i <= m; i++) { const d = l * i / m, j = amp * .55 * min(1, d / 14) * fold(d, z + 31 + k); p.push([b[0] + cos(th) * d - sin(th) * j, b[1] + sin(th) * d + cos(th) * j]); } (b[2] ? out.front : out.back).push({p, w: x => max(1.8, w * mix(1, thin, xb) * .62 * (1.05 - .92 * x)), c: x => [...c, a * .85 * (1 - .55 * x) * smooth(seg(xb - tl, 0, .12))]}); }
}
function build(s) {
  const {A, B, C, D} = s.actor;
  A.cell(5.5, 8.5); C.cell(9.5, 8.5); D.cell(13, 6); B.cell(3.5, 11);
  const [cu, cv] = [9.5, 8.5], foot = ground(cu, cv), kk = cellPx(cu, cv) / 97.4, a0 = A.at.slice(), c0 = C.at.slice();
  const Ju = ground(cu + .5, cv).map((v, i) => v - ground(cu - .5, cv)[i]), Jv = ground(cu, cv + .5).map((v, i) => v - ground(cu, cv - .5)[i]);
  const SC = hypot(Ju[0], Jv[0]), ZP = sqrt(SC * SC - Ju[1] ** 2 - Jv[1] ** 2), det = Ju[0] * Jv[1] - Jv[0] * Ju[1];               // SC 1マスの px、ZP 高さ1マスの px
  const Ji = [Jv[1] / det, -Jv[0] / det, -Ju[1] / det, Ju[0] / det], ef = (([x, y, z], l) => [x / l, y / l, z / l])([Ji[1] * ZP, Ji[3] * ZP, 1], hypot(Ji[1] * ZP, Ji[3] * ZP, 1));
  const er = [Ju[0] / SC, Jv[0] / SC, 0], eu = [-Ju[1] / SC, -Jv[1] / SC, ZP / SC], fd = [ef[0], ef[1]].map(v => v / hypot(ef[0], ef[1])), CAM = {er, eu, ef};
  const scr = (u, v, z) => { const g = ground(u, v); return [g[0], g[1] - z * ZP]; }, G = 17;                                    // マスと高さ(マス) → px。G は重さ(マス/秒²)
  const RAD = 51, TIP = [a0[0] + 118, a0[1] - 44], OVER = [foot[0], c0[1] - 98 - 22 - RAD * 1.15], END = foot[1] - 30, dir = atan2(OVER[1] - TIP[1], OVER[0] - TIP[0]), ux = cos(dir), uy = sin(dir);   // 名札の上で止まる
  const pull = t => 30 * smooth(seg(t, .33, .40)), far = hypot(OVER[0] - TIP[0], OVER[1] - TIP[1]);
  const path = t => {
    if (t < FIRE) { const d = pull(t); return [TIP[0] - ux * d, TIP[1] - uy * d + 3 * sin(t * 9) * (1 - seg(t, .3, .36))]; }
    if (t < STOP) { const x = mix(-30, far, 1 - (1 - seg(t, FIRE, STOP)) ** 1.35); return [TIP[0] + ux * x, TIP[1] + uy * x]; }
    const q = t - STOP, w = 16 * exp(-q * 14) * sin(q * 42); return [OVER[0] + ux * w, mix(OVER[1], END, seg(t, FALL, TOUCH) ** 2.3) + uy * w]; };      // 行き過ぎて戻る。落ち始めは止まって見え、だんだん速い
  const LX = -.50, LY = .20, LP = scr(cu + LX, cv + LY, .1), LR = 19, last = t => [LP[0], LP[1] - .5 * G * ZP * max(0, LAST - t) * (LAST - t + .22)];      // 最後の一滴。左の岸ぎわへ、まっすぐ落ちる
  const LOW = .52, hfac = a => 1 - LOW * smooth(seg(cos(a) * fd[0] + sin(a) * fd[1], -.15, .80));
  const rf = rng(77), FIN = Array.from({length: NF}, (_, i) => { const a = (i + .5 + (rf() - .5) * .62) / NF * TAU; return {i, a, hf: hfac(a), H: (i % 3 === 1 ? mix(1.75, 2.2, rf()) : mix(2.25, 3.15, rf())), w: mix(.062, .100, rf()), b: mix(.046, .076, rf()), up: mix(.12, .34, rf()), bend: (rf() - .5) * .60, lam: mix(.20, .32, rf()), T: .19 + .07 * rf(), tr: rf()}; });
  const GOLD = [-1, 1].map(sd => FIN.filter(p => p.hf > .8 && p.H > 1.9).reduce((b, p) => cos(p.a) * sd - .3 * abs(sin(p.a)) > cos(b.a) * sd - .3 * abs(sin(b.a)) ? p : b)); GOLD.forEach(p => { p.gold = 1; p.b = .082; p.w = .088; p.T = .40; p.H = 2.55; });
  const shapeAt = q => ({Zp: max(.02, 1.72 * blast(q, 32) * (1 + .10 * seg(q, .08, .20))), Zm: max(.02, 1.72 * blast(q, 32) * (1 + .10 * seg(q, .08, .20)) - 9.5 * max(0, q - .18) ** 2), Rb: .36 + .14 * blast(q, 14) + .30 * max(0, q - .25), Rr: .46 + .62 * blast(q, 15) + .45 * max(0, q - .15), m1: .42 + .16 * seg(q, .12, .5), m2: .06 + .10 * seg(q, .2, .5)});
  const tipZ = (p, q) => max(.0, p.hf * p.H * blast(q, 29) * (1 + .10 * seg(q, .07, .22)) - 7.6 * max(0, q - p.T) ** 2);
  const Rof = (z, Z, S) => z < Z ? mix(S.Rb, S.Rr, (max(z, 0) / Z) ** 1.5) : S.Rr + (z - Z) * (S.m1 + S.m2 * (z - Z));
  /** 柱 p の、x 0 根元 〜 1 先 の点(px) */
  const onFinger = (p, x, q) => { const S = shapeAt(q), Z = max(S.Zp * p.hf, .03), z = max(0, tipZ(p, q) - p.b) * x, u = max(0, z - Z), a = p.a + p.bend * u + .07 * sin(u * 6.5 + p.bend * 60 + (HIT + q) * 2) * min(u * 2, 1), R = Rof(z, Z, S); return scr(cu + cos(a) * R, cv + sin(a) * R, z); };
  /** 角 a のふちの点。[マス, マス, 高さ] */
  const onRim = (a, q) => { const S = shapeAt(q), z = max(.05, S.Zm * hfac(a) * .92), R = Rof(z, max(S.Zp * hfac(a), .03), S); return [cos(a) * R, sin(a) * R, z]; };
  const under = s.quad({size: 10, layer: 'floor', u: {k: 0, deep: PAL.海.deep}, frag: `vec4 fx(vec2 p){float r=dot(p,p);if(r>1.)return vec4(0.);float a=pow(1.-r,1.6)*k;return vec4(deep*.20*a,a);}`});   // 光の下に敷く、深い海の影(明るい盤のため)
  sigil(s, {cell: () => A.cellAt, size: 2.7, emblem: '雫', pal1: PAL.海, pal2: PAL.金, T0: 0, HIT: FIRE, T1: .82, power: .6, curtain: 0, hold: .1, dark: .55, seed: 2});
  const lamp = s.decal({cell: [cu, cv], size: 7, u: {S: 7, R: 1, ho: -1, k: 0, hot: 0, scl: 3, sd: 2.3, ...pal(PAL.海)}, frag: LIGHT});
  const seam = s.decal({cell: [cu, cv], size: 8, u: {S: 8, R: 0, k: 0, w: 2, sd: 1.3, o: [cu % 1, cv % 1], mid: PAL.海.mid, core: PAL.海.core}, frag: SEAM});
  const foam = s.decal({cell: [cu, cv], size: 5, u: {S: 5, R: 0, er: 0, k: 0, sd: 4.1, ...pal(PAL.海)}, frag: FOAM});
  const charge = s.decal({cell: [cu, cv], size: 3.6, u: {S: 3.6, R: .5, k: 0, sd: 1.7}, frag: CHARGE});
  const water = makeWater(s), Fv = new Float32Array(NF * 4), Ev = new Float32Array(NF * 4), Jv_ = new Float32Array(NJ * 4), Bv = new Float32Array(NB * 4);
  const u0 = {k: 1, side: 1, top: 3, cr: 1, wl: 1, jt: 0, low: LOW, lit: 0, el: 0, fo: 0, ho: 0, lv: 0, pr: 1, rip: 0, Zm: 1, Zp: 1, r3: 1, Rb: .5, Rr: 1, m1: .4, m2: 0, thW: .03, rr: .06, fall: 1, hs: 0, Rs: .6, ws: .15, sd: 3.7, r2: [.5, 1, 0, 1],
    ft: foot, fd, Ji, w0: [0, 0, .1, 0], w1: [0, 0, .1, 0], w2: [0, 0, .1, 0], w3: [0, 0, .1, 0], c3: [0, 0], eg: 0, cm: 0, g0: [0, 1, 2, 0], g1: [0, 1, 2, 0], ...CAM, ...pal(PAL.海)};
  const crown = [[-1, 'floor'], [1, 'front']].map(([side, layer]) => { const o = s.quad({at: [foot[0], foot[1] - 90], size: [760, 560], layer, u: {...u0, side}, frag: CROWN}); Object.assign(o.mesh.material.uniforms, {F: {value: Fv}, E: {value: Ev}, J: {value: Jv_}}); return o; });
  const fly = (x0, y0, z0, vx, vy, vz, T, rad, o = {}) => { const L = (vz + sqrt(vz * vz + 2 * G * z0)) / G; return {side: y0 + vy * L * .5 > 0, T, L, at: t => { const k = t - T; if (k <= 0 || k > L) return null; const [x, y] = scr(cu + x0 + vx * k, cv + y0 + vy * k, z0 + vz * k - .5 * G * k * k); return {x, y, size: rad * 2.2, wide: rad * 1.9, stretch: 1.25, gain: min(1, k * 60), cover: 1, color: [o.au ?? 0, clamp(hypot(vx, vy, vz - G * k) / 7 - .25), .75 + .9 * exp(-k * 5)]}; }}; };
  const shed = Array.from({length: 250}, (_, i) => { const r = rng(900 + i * 7), p = FIN[floor(r() * NF)], a = p.a + (r() - .5) * .22, q0 = .03 + .27 * r(), [x, y, z] = onRim(a, q0), vo = .6 + 3.6 * r() ** 1.5, up = (.6 + 4.6 * r() ** 1.3) * p.hf; return fly(x, y, z * (1 + .35 * r()), cos(a) * vo, sin(a) * vo, up, HIT + q0, (1.0 + 6.4 * r() ** 4.5) * kk); });
  const burst = Array.from({length: 230}, (_, i) => { const r = rng(4000 + i * 5), a = r() * TAU, vo = 2.4 + 7.5 * r() ** 1.4, up = .8 + 6.5 * r() ** 1.6; return fly(cos(a) * .45, sin(a) * .45, .05, cos(a) * vo, sin(a) * vo, up, HIT + .004 + .03 * r(), (.8 + 2.4 * r() ** 3) * kk); });
  const plop = Array.from({length: 74}, (_, i) => { const r = rng(6000 + i * 5), a = (i % 2 ? 0 : PI) + (r() - .5) * 2.2, vo = .5 + 2.0 * r(), up = 1.6 + 3.8 * r(); return fly(cos(a) * .40, sin(a) * .30, .1, cos(a) * vo, sin(a) * vo * .6, up, DIVE + .03 * r(), (1.4 + 3.8 * r() ** 2.4) * kk); });
  const hopper = Array.from({length: 130}, (_, i) => { const r = rng(500 + i * 3), a = r() * TAU, d = .30 + .24 * r(), T = 1.62 + 1.08 * r(), up = 1.5 + 2.9 * r() ** 1.5, vo = .1 + .55 * r(); return fly(cos(a) * d, sin(a) * d, .08, cos(a) * vo, sin(a) * vo, up, T, (1.3 + 3.0 * r() ** 2) * kk, {}); });
  const come = Array.from({length: 90}, (_, i) => { const r = rng(700 + i * 3), a = r() * TAU, d = 100 + 150 * r(), T = .0 + .20 * r(), L = .13 + .13 * r(), rad = 1.8 + 4.6 * r() ** 2.2, tw = 1.2 + 1.2 * r(); return {side: sin(a) > -.2, at: t => { const x = (t - T) / L; if (x <= 0 || x >= 1) return null; const e = 1 - x ** 2.2, b = a + tw * (1 - e), P = path(t); return {x: P[0] + cos(b) * d * e, y: P[1] + sin(b) * d * e * .72, size: 2.4 * rad, wide: 1.9 * rad, stretch: 1.0, gain: smooth(min(1, x * 4)), cover: smooth(min(1, x * 4)), color: [0, .8, 1.2]}; }}; });
  const trail = Array.from({length: 46}, (_, i) => { const r = rng(300 + i * 5), u = r(), T0 = mix(FIRE + .005, STOP, u), dly = .025 + .055 * r(), off = (r() + r() - 1) * 46, rad = 1.6 + 4.2 * r() ** 2.2; return {side: true, at: t => { const k = t - T0; if (k <= 0 || k > dly + .06) return null; const P0 = path(T0), Pt = path(t), P1 = [Pt[0] - ux * RAD * .85 - uy * off * .4, Pt[1] - uy * RAD * .85 + ux * off * .4], e = easeIn(seg(k, dly * .4, dly + .06)); return {x: mix(P0[0] + ux * 60 * blast(k, 9) - uy * off * blast(k, 12), P1[0], e), y: mix(P0[1] + uy * 60 * blast(k, 9) + ux * off * blast(k, 12), P1[1], e), size: 2.4 * rad * (1 - .75 * e), wide: 1.9 * rad * (1 - .75 * e), stretch: .6, gain: 1 - e ** 6, cover: 1 - e ** 6, color: [0, .6, 1.2]}; }}; });
  const after = Array.from({length: 16}, (_, i) => { const r = rng(810 + i * 5), dl = .035 + .16 * r(), dx = (r() - .5) * 26, rad = 2 + 4.5 * r() ** 2; return {side: false, at: t => { if (t < FALL + dl * 1.5 || t > TOUCH + dl) return null; const P = path(min(TOUCH, t - dl)); return {x: P[0] + dx, y: P[1] - 14, size: 2.3 * rad, wide: 1.9 * rad, stretch: .9, gain: 1, cover: 1, color: [0, .5, 1.1]}; }}; });
  const drops = [...shed, ...burst, ...plop, ...hopper, ...come, ...trail, ...after]; for (const side of [false, true]) { const l = drops.filter(o => o.side === side); s.particles(l.length, 2, (_, i) => l[i].at, {frag: BALL, u: pal(PAL.海), layer: side ? 'front' : 'floor'}); }
  const m = mark(s, {actor: C, on: [[0, 3, '始め'], [STRIKE, 1, () => [C.at[0] + 66 * C.k, C.at[1] - 52 * C.k]]], arc: 0, fly: .001, seed: 11});
  const glints = GOLD.map(() => s.quad({size: 10, u: {k: 0, sd: 5.3}, frag: GLINT})), spark = s.quad({size: 10, u: {k: 0, sd: 9.1}, frag: GLINT});
  const jewel = ['floor', 'front'].map(layer => { const o = s.quad({size: 10, layer, u: {k: 0, at: [0, 0], sc: SC, hz: 1, ax: [0, 1, 1, 0], lit: .5, gl: 1, halo: 1, fall: .8, sd: 2.2, tl: [0, 0], ...CAM, ...pal(PAL.海)}, frag: DROP}); o.mesh.material.uniforms.B = {value: Bv}; return o; });
  const lens = s.warp({at: [0, 0], size: 10, u: {k: 0}, frag: `vec4 fx(vec2 p){float r=length(p);if(r>1.)return vec4(0.);return vec4(-p*k*smoothstep(1.,.86,r)*(1.32+.60*r*r),0.,0.);}`});
  const threads = {back: s.ribbon({max: 1200, frag: GLOWR, layer: 'floor'}), front: s.ribbon({max: 1200, frag: GLOWR})};
  const TH = Array.from({length: 11}, (_, i) => { const r = rng(40 + i * 9), a = (i + r() * .7) / 11 * TAU, q0 = ground(5.5 + cos(a) * 1.25, 8.5 + sin(a) * 1.25), bend = (r() < .5 ? -1 : 1) * (40 + 50 * r()); return {q0, side: q0[0] > a0[0] + 24, c1: [q0[0] + (q0[0] - a0[0]) * .7, q0[1] - 70 - 80 * r()], c2: [TIP[0] + bend, TIP[1] + 40 + 60 * r()], t0: .0 + .15 * i / 11 + .03 * r(), l: .15 + .05 * r(), w: 12 + 9 * r(), z: i}; });
  const bez = (a, b, c, d, x) => { const y = 1 - x; return [0, 1].map(k => y * y * y * a[k] + 3 * y * y * x * b[k] + 3 * y * x * x * c[k] + x * x * x * d[k]); };
  const wires = {gb: s.ribbon({max: 3000, frag: GLOWR, layer: 'floor'}), gf: s.ribbon({max: 3000, frag: GLOWR}), back: s.ribbon({max: 9000, frag: WIRE, layer: 'floor', min: 1.6}), front: s.ribbon({max: 9000, frag: WIRE, min: 1.6})};
  const LIST = [], rw = rng(4242), sg = () => rw() < .5 ? -1 : 1, add = o => LIST.push({z: LIST.length * 7 + 3, ...o});
  const climb = p => (x, t) => [...onFinger(p, .06 + .94 * x, t - HIT), sin(p.a) > 0];                                                    // 冠の柱を、根元から先へ登る
  const along = (a, r0, r1, bend) => x => { const b = a + bend * x, d = mix(r0, r1, x); return [...ground(cu + cos(b) * d, cv + sin(b) * d), false]; };      // 水面から床へ
  const shore = (a, b, r = .50, z = .08) => x => { const c = mix(a, b, x), n4 = (cos(c) ** 4 + sin(c) ** 4) ** -.25, g_ = scr(cu + cos(c) * r * n4, cv + sin(c) * r * n4, z); return [...g_, sin(c) > .05]; };   // 岸に沿って渡る
  /** 体の脇と水面をつなぐ。sd 左 -1 右 1、y0 体の高さ、r 着く所、a 着く向き、out ふくらみ */
  const link = (sd, y0, a, r, out) => x => { const [bx, by] = C.at, p0 = [bx + sd * sqrt(max(1, 45 * 45 - y0 * y0)) * kk, by + y0 * kk], p3 = scr(cu + sd * cos(a) * r, cv + sin(a) * r, .06), p1 = [p0[0] + sd * out, p0[1] - out * .35], p2 = [p3[0] + sd * out * .75, p3[1] - out * .8], p = bez(p0, p1, p2, p3, x); return [...p, sin(a) > -.1]; };
  GOLD.forEach((p, j) => { for (const [d, T, w_, L] of [[0, -.10, 8, .20], [1, -.16, 6, .17], [-1, -.13, 6, .17], [2, -.06, 5, .16], [0, -.02, 6, .15]]) add({at: climb(FIN[(p.i + d + NF) % NF]), T: IGN + T, L, w: w_, amp: .5, g: 1.4, fork: 1, fl: 24, thin: .9, keep: .22, run: .55}); });
  GOLD.forEach((p, j) => { for (let i = 0; i < 12; i++) { const a = i * 2.4 + rw() * .9, r1 = 20 + 22 * rw(), bd = (rw() - .5) * 1.1, T = IGN + .005 + i * .014; add({back: true, at: (x, t) => { const b = beadAt(p, t), c = a + bd * x, r = mix(6, r1, x); return [b[0] + cos(c) * r, b[1] + sin(c) * r, true]; }, T, L: .065, w: 5, amp: .30, g: 1.5, fork: 1, fl: 10, thin: .35, run: .3}); } });
  const beadAt = (p, t) => onFinger(p, 1, min(t, STRIKE) - HIT), dart = j => x => { const b = beadAt(GOLD[j], STRIKE), sd = j ? 1 : -1, e = [C.at[0] + sd * 41 * kk, C.at[1] - (j ? 2 : 14) * kk], c = [mix(b[0], e[0], .5) + sd * 22, mix(b[1], e[1], .5) - 8], y = 1 - x; return [y * y * b[0] + 2 * y * x * c[0] + x * x * e[0], y * y * b[1] + 2 * y * x * c[1] + x * x * e[1], true]; };
  for (const j of [0, 1]) { add({at: dart(j), T: STRIKE - .034, L: .20, w: 13, amp: 1.0, g: 2.2, fork: 4, fl: 46, thin: .8, back: true, run: .16, jump: true}); add({at: dart(j), T: STRIKE - .02, L: .17, w: 5, amp: 1.7, g: 1.6, fork: 2, fl: 40, thin: .8, back: true, run: .16, jump: true, c: SEA}); }
  for (let i = 0; i < 13; i++) { const a = (i + .3 + rw() * .5) / 13 * TAU, big = i % 3 !== 1, d = (big ? 1.45 : 1.0) + .55 * rw(); add({back: true, at: along(a, .46, d, sg() * (.15 + .25 * rw())), T: DIVE + .012 + .035 * rw(), L: .27 + .15 * rw(), w: big ? 9 : 6, amp: 1.05, g: 1.6, c: i % 4 === 3 ? SEA : AU, fork: big ? 5 : 2, fl: 46, thin: .35, run: .28, jump: big}); }
  for (let i = 0; i < 4; i++) { const a = [.2, 2.9, 4.0, 5.4][i] + rw() * .3; add({at: shore(a, a + sg() * (1.0 + .8 * rw()), .56), T: 1.60 + .05 * i, L: .32, w: 5.5, amp: .6, g: 1.3, c: i % 3 === 2 ? SEA : AU}); }
  const RUN = [1.90, .30], ahead = x => RUN[0] + RUN[1] * x ** .85, front_ = x => PI * (1 - x) * 1.04 - .06;
  for (const [r, w, T, sc, c] of [[.47, 9, 0, .8, AU], [.40, 4, .025, 1.5, SEA]]) add({acc: true, at: x => { const a = front_(x), n4 = (cos(a) ** 4 + sin(a) ** 4) ** -.25; return [...scr(cu + cos(a) * r * n4, cv + sin(a) * r * n4, .12), true]; }, T: RUN[0] + T, L: RUN[1] / .62, w, amp: sc, g: 1.7, fork: 3, fl: 20, thin: .95, run: .62, keep: .26, c});
  const JET = Array.from({length: NJ}, (_, i) => { const x = (i + .5) / NJ, a = front_(x), n4 = (cos(a) ** 4 + sin(a) ** 4) ** -.25, side = abs(cos(a)); return {T: ahead(x), x: cos(a) * .46 * n4, y: sin(a) * .46 * n4, h: mix(.34, 1.05, side ** 2.2) * (.85 + .3 * rw()), w: mix(.040, .066, side)}; });
  JET.forEach((p, i) => { if (i % 3 === 0) add({back: true, at: x => [...scr(cu + p.x * (1 + .3 * x), cv + p.y * (1 + .3 * x), .05 + p.h * 1.15 * x), true], T: p.T, L: .20, w: 5, amp: .7, g: 1.5, fork: 1, fl: 18, thin: .5}); });
  for (let T = 1.70, i = 0; T < 2.72; T += T < 2.2 ? .23 : .13, i++) { const sd = i % 2 ? 1 : -1; add({back: true, at: link(sd, mix(-28, 2, rw()), mix(-.55, .10, rw()), .56 + (i % 3 === 0 ? .30 : .04) * rw(), 6 + 14 * rw()), T, L: .17 + .07 * rw(), w: i % 3 ? 4 : 6, amp: 1.0, g: 1.5, fork: i % 2 + 1, fl: 18, thin: .6, run: .2}); }
  for (const [d, w, T] of [[-1, 8, .05], [1, 8, .07], [-1, 4, .12], [1, 4, .10]]) add({at: shore(PI, PI + d * 3.0, w > 5 ? .57 : .50), T: LAST + T, L: .42, w, amp: w > 5 ? .55 : 1.0, g: 1.6, c: w > 5 ? AU : SEA, fork: 2, fl: 14, thin: .6, run: .60, keep: .22, acc: true});
  return t => {
    const q = t - HIT, P = path(t), pulse = (T, k) => t < T ? 0 : exp(-(t - T) * k);
    const lean = smooth(seg(t, .32, .40)) * (1 - seg(t, FIRE, FIRE + .03)), rec = pulse(FIRE, 8) * seg(t, FIRE, FIRE + .03); A.px(-8 * lean - 15 * rec, 2 * lean);
    const kc = m.kick(t), hop = q > 0 && t < DIVE ? 40 * sin(PI * q / (DIVE - HIT)) ** .8 : 0, w = t - DIVE, sink = w < 0 ? 0 : 11 + 19 * exp(-w * 3.2) * sin(w * 13 + .1) - 11 * exp(-w * 9), zap = t < STRIKE ? 0 : 3.6 * pulse(STRIKE, 2.2) + .8;
    C.px(kc[0] * 1.6 + zap * sin(t * 173), kc[1] * 1.6 - hop + sink + zap * .4 * sin(t * 131 + 1)); C.turn(1, (q > 0 ? .07 * sin(q * 9) * exp(-q * 2.2) : 0) + zap * .005 * sin(t * 97));
    const grow = smooth(seg(t, .07, .32)), fall = seg(t, FALL, TOUCH), sunk = seg(t, TOUCH - .004, TOUCH + .045), still = max(0, t - STOP), fly_ = t > FIRE && t < STOP + .005, vis = t > .05 && t < TOUCH + .045;
    jewel.forEach((o, j) => {
      if (t > 2) { const p = last(min(t, LAST)); o.on = !!j === p[1] - LR * 1.5 > c0[1] - 46 && t > LAST - .27 && t < LAST + .03; if (!o.on) return; Bv.fill(0); Bv[2] = LR * (1 - .7 * seg(t, LAST, LAST + .03)) / SC; o.set(p[0], p[1], LR * 11); Object.assign(o.u, {k: 1 - seg(t, LAST, LAST + .03), at: p, hz: max(.3, (foot[1] - p[1]) / ZP), ax: [0, -1, 1.22, .07], lit: .9, gl: 1.8, halo: 2.4, tl: [.62, .02]}); return; }
      o.on = vis && (j ? t < STOP + .02 : t >= STOP + .02); if (!o.on) return; const R = RAD * (.14 + .86 * grow) * (1 - .8 * sunk);
      for (let i = 0; i < NB; i++) { if (!i) { Bv.set([0, 0, R / SC, 0], 0); continue; }
        if (t < .335) { const e = seg(t, .05 + .017 * i, .17 + .017 * i), a = i * 2.4 + t * 10, d = RAD * 2.1 * (1 - e) ** 1.3; Bv.set([cos(a) * d / SC, sin(a) * d * .8 / SC, RAD * (.24 + .16 * h1(i * 7)) * smooth(seg(e, 0, .25)) * (1 - .5 * seg(e, .8, 1)) / SC, .17], i * 4); }
        else Bv.set([0, 0, 0, 0], i * 4); }
      const wb = .24 * (1 - seg(t, .12, .36)) + .30 * pulse(STOP, 8) + .045, dn = t > FALL - .02, tail = t < STOP ? min(2.5, (hypot(P[0] - TIP[0], P[1] - TIP[1]) * (t > FIRE) + 26 * seg(t, .34, .40)) / SC) : dn ? 1.85 * fall ** 1.25 : 2.5 * (1 - seg(t, STOP, STOP + .085)) ** 1.6, st = fly_ ? 1.30 : 1 + .20 * smooth(seg(t, .33, .40)) * (t < FIRE) - .28 * pulse(STOP, 11) * cos(still * 42) * (t >= STOP) + .34 * fall ** 1.5;
      o.set(P[0], P[1], RAD * 11); Object.assign(o.u, {k: smooth(seg(t, .05, .09)) * (1 - smooth(seg(sunk, .5, 1))), at: P, hz: max(.3, (foot[1] - P[1]) / ZP), ax: dn ? [0, -1, st, wb] : [ux, -uy, st, wb], lit: mix(.55, .95, seg(t, STOP, FALL)), gl: .9 + .5 * smooth(seg(t, STOP, FALL + .05)), halo: .75 + .5 * smooth(seg(t, STOP, FALL + .05)), tl: [tail, dn ? .035 : .06]}); });
    lens.on = vis && t < FALL + .12; if (lens.on) { lens.set(P[0], P[1], RAD * 1.94 * (.14 + .86 * grow)); lens.u.k = RAD * grow * (1 - smooth(seg(t, FALL + .02, FALL + .12))); }
    spark.on = t > .30 && t < .44 || t > RUN[0] && t < RUN[0] + RUN[1] + .10; if (spark.on) { if (t < .5) { spark.set(P[0] - 17, P[1] - 19, 170); spark.u.k = .55 * env(t, .30, .345, .35, .42); } else { const x = seg(t, RUN[0], RUN[0] + RUN[1]) ** 1.18, a = front_(x), n4 = (cos(a) ** 4 + sin(a) ** 4) ** -.25, p = scr(cu + cos(a) * .5 * n4, cv + sin(a) * .5 * n4, .1); spark.set(p[0], p[1], 120); spark.u.k = .95 * env(t, RUN[0], RUN[0] + .03, RUN[0] + RUN[1], RUN[0] + RUN[1] + .09); } }
    lamp.on = t > STOP; if (lamp.on) { if (t < HIT) { const c_ = seg(t, TOUCH, HIT); Object.assign(lamp.u, {R: mix(mix(1.05, .50, fall), .75, c_), ho: -1, k: smooth(seg(t, FALL, FALL + .12)) * mix(.35, 1.5, fall ** 2) + 1.2 * c_, hot: .25 + .9 * fall ** 3 + .5 * c_, scl: 6.6}); }
      else { const tail = .85 * smooth(seg(q, .40, .85)) + .45 * pulse(DIVE, 4) + .5 * pulse(LAST, 5); Object.assign(lamp.u, {R: mix(.75 + 2.75 * blast(q, 14), 1.55, smooth(seg(q, .4, .95))), ho: 1.4 * seg(q, .10, .42) * (1 - smooth(seg(q, .42, .7))) - .4, k: 3.0 * exp(-q * 4.4) + tail, hot: 1.5 * exp(-q * 24), scl: mix(5.2, 7.6, smooth(seg(q, .40, .95)))}); } }
    seam.on = t > TOUCH && q < .9; if (seam.on) { const c_ = seg(t, TOUCH, HIT); Object.assign(seam.u, {R: q < 0 ? .85 * c_ : .85 + 3.6 * blast(q, 8), w: q < 0 ? .6 : mix(.7, 2.2, seg(q, 0, .3)), k: q < 0 ? 1.3 * smooth(c_) : 1.7 * exp(-q * 4.6)}); }
    { const k = q < 0 ? 0 : .80 * smooth(seg(q, 0, .012)) * exp(-max(0, q - .03) * 2.6) + .42 * smooth(seg(t, STRIKE - .03, STRIKE + .02)) * exp(-max(0, t - STRIKE - .05) * 3.0) + .30 * smooth(seg(q, .5, .8)); under.on = k > .01; if (under.on) { under.set(foot[0], foot[1] - 24, 1120, 860); under.u.k = min(.82, k); } }
    foam.on = q > -.012 && q < .62; if (foam.on) Object.assign(foam.u, {R: .42 + 1.05 * blast(q + .012, 11), er: seg(q, .0, .42) ** .7, k: .34 * (1 - .5 * seg(q, .15, .45))});
    charge.on = t > DIVE - .02 && t < DIVE + .8; if (charge.on) { const e = t - DIVE; charge.u.R = .35 + 1.20 * blast(e, 8) * (1 - .45 * smooth(seg(e, .3, .8))); charge.u.k = 1.3 * smooth(seg(e, -.02, .05)) * exp(-max(0, e) * 4.4); }
    const S = shapeAt(q), hit = q > 0, tear = p => 1.25 * smooth(seg(q, .20 + .05 * p.tr + (p.gold ? .10 : 0), .34 + .06 * p.tr + (p.gold ? .10 : 0)));
    FIN.forEach((p, i) => { const cut = p.gold ? seg(t, STRIKE - .01, STRIKE + .05) : 0; Fv.set([p.a, p.w * smooth(seg(q, 0, .05)) * (1 - .35 * seg(q, .2, .5)), tipZ(p, q) * (1 - .22 * cut), p.b * smooth(seg(q, 0, .07)) * (1 - .8 * cut)], i * 4); Ev.set([p.up, p.bend, p.lam * (1 + .6 * seg(q, .2, .5)), tear(p)], i * 4); });
    let jt = 0; JET.forEach((p, i) => { const e = t - p.T, h = e <= 0 ? 0 : p.h * (e < .07 ? 1 - (1 - e / .07) ** 2 : 1 - ((e - .07) / .24) ** 2); if (h > .02) jt = 1; Jv_.set([p.x, p.y, max(0, h), p.w * smooth(seg(h, 0, .12))], i * 4); });
    { const e = t - LAST - .05, h = e <= 0 ? 0 : .60 * (e < .10 ? 1 - (1 - e / .10) ** 2 : 1 - ((e - .10) / .17) ** 2); if (h > .02) { jt = 1; Jv_.set([LX, LY, h, 0.066 * smooth(seg(h, 0, .10))], 0); } }
    const gold = smooth(seg(t, IGN - .02, IGN + .05)) * (1 - smooth(seg(t, STRIKE - .01, STRIKE + .03))), gv = p => { const z = tipZ(p, q); return [atan2(sin(p.a + p.bend * .5), cos(p.a + p.bend * .5)), z - .42, z - .04, gold]; };
    const w1r = w < 0 ? 0 : w < .20 ? mix(.12, .50, w / .20) : mix(.50, .06, seg(w, .20, .52)), lip = env(t, 1.58, 1.66, 1.70, 1.94);
    for (const o of crown) { o.on = t > TOUCH; if (!o.on) continue; Object.assign(o.u, {top: q < .85 ? 3.3 : 1.35, cr: hit && q < .85 ? 1 : 0, wl: hit && q < .58 ? 1 : 0, jt, pr: mix(.12, 1.18, seg(t, TOUCH, HIT) ** .8), eg: smooth(seg(q, .30, .60)), cm: smooth(seg(q, .30, .62)),
      lit: (q < 0 ? 1.2 : 2.0 * exp(-max(0, q - .04) * 2.9) + 1.6 * exp(-q * 60)) + .45 * smooth(seg(q, .1, .5)) + .7 * pulse(STRIKE, 5) + .35 * pulse(DIVE, 5), el: 1.2 * pulse(DIVE - .02, 4.2) + .20 * smooth(seg(t, DIVE, DIVE + .1)) + .45 * pulse(LAST, 3.4), fo: .75 * exp(-max(0, q) * 11), ho: seg(q, .17, .46), lv: .11 * smooth(seg(t, TOUCH, TOUCH + .03)), rip: .022 + .10 * exp(-max(0, q) * 4) + .03 * pulse(DIVE, 4),
      Zm: S.Zm, Zp: S.Zp, Rb: S.Rb, Rr: S.Rr, m1: S.m1, m2: S.m2, thW: .030, rr: .058, fall: mix(.30, .75, seg(q, .04, .30)), hs: q < .58 ? .13 * exp(-max(0, q) * 9) * smooth(seg(q, 0, .03)) : .34 * lip, Rs: q < .58 ? S.Rb + .10 + .8 * max(0, q) : .47 + .10 * seg(t, 1.58, 1.9), ws: q < .58 ? .12 + .2 * max(0, q) : .075,
      r2: [.52 + .30 * max(0, q), .70 + .80 * blast(q, 13) + .5 * max(0, q - .1), .50 * blast(q, 34) + .01, 1 - seg(q, .09, .26)], r3: q < 0 ? 0 : 1 - seg(q, .08, .30) ** 1.6,
      w0: [mix(.04, .52, seg(t, TOUCH, HIT)), .11 * (1 - seg(q, 0, .08)), .07, 0], w1: [w1r, w < 0 ? 0 : .16 * exp(-w * 2.6), .075, 0], w2: [mix(.06, .5, seg(t, RUN[0] + .1, RUN[0] + .4)), .09 * env(t, RUN[0] + .08, RUN[0] + .14, RUN[0] + .3, RUN[0] + .5), .07, 0], g0: gv(GOLD[0]), g1: gv(GOLD[1]),
      w3: [.03 + 1.15 * max(0, t - LAST), t < LAST ? 0 : .15 * exp(-(t - LAST) * 3.4), .062, 0], c3: [LX, LY]}); }
    glints.forEach((o, j) => { const e = (t - IGN + .01) / .26; o.on = e > 0 && e < 1; if (!o.on) return; const b = beadAt(GOLD[j], t); o.set(b[0], b[1], 190); o.u.k = .8 * smooth(min(1, e * 6)) * (1 - e) ** 1.4; });
    const Sw = {back: [], front: []}, Gw = {back: [], front: []};
    for (const o of TH) { const x = (t - o.t0) / o.l; if (x <= 0 || x > 1.7) continue; const hd = min(1, x) ** 1.35, tl = max(0, (x - .62) / 1.08) ** 1.35, pts = []; if (hd - tl < .02) continue; for (let i = 0; i <= 34; i++) { const e = mix(tl, hd, i / 34), p = bez(o.q0, o.c1, o.c2, P, e), n = (wob(e * 5 - t * 6, o.z) - .5) * 26 * sin(PI * e); pts.push([p[0] + n, p[1] + n * .5]); }
      const w_ = e => o.w * (.16 + .84 * sin(PI * min(1, e * .9 + .06))) * (e > .86 ? 1.3 * sqrt(max(0, 1 - ((e - .86) / .14) ** 2)) + .1 : 1) * (.75 + .5 * wob(e * 7 - t * 9, o.z + 20)), k = o.side ? 'front' : 'back'; Sw[k].push({p: pts, w: w_, c: e => [w_(e) / 20, .20 * e, 1.35, 0]}); Gw[k].push({p: pts, w: e => 10 + w_(e) * 2.6, c: e => [.10, .68, .95, .30 * sin(PI * min(1, .1 + e * .9)) * (1 - .7 * seg(t, .20, .30))]}); }
    threads.back.draw(Gw.back); threads.front.draw(Gw.front); water.back.strip.draw(Sw.back); water.front.strip.draw(Sw.front);
    const Wr = {back: [], front: [], gb: [], gf: []}; for (const o of LIST) wire(Wr, o, t); for (const k in Wr) wires[k].draw(Wr[k]);
    s.dim(q < 0 ? max(.34 * smooth(seg(t, .04, .22)), .72 * smooth(seg(t, STOP - .02, FALL + .04))) : .55 - .27 * smooth(seg(q, .45, .95)) - .10 * smooth(seg(q, 1.1, 1.7)), [foot[0], foot[1] - 60], 520);
    if (q >= 0 && q < .8) s.shake(3 * exp(-q * 8) * sin(q * 61), 12 * exp(-q * 7) * cos(q * 43)); if (w > 0 && w < .4) s.shake(0, 5 * exp(-w * 10) * cos(w * 50));
  };
}

return { info, build };
};
