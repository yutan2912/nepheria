// 空の出来事の描き方。起きる物だけを、その時に用意する(K_名)。s は画面の場所(縦が -1〜1)、P は進み、A は強さ
const UZU = `  // 渦。半径は少し縮み、中心に近いほど大きく回る。m が 1 なら星の行き先、-1 なら絵を拾う元
  vec2 uzu(vec2 s,float m){if(uA<.001)return s;vec2 d=s-uC;float r2=dot(d,d),a=m*uA*(3.4*exp(-r2*3.2)+.5*exp(-r2*.7)),k=1.-m*uA*.34*exp(-r2*2.);return uC+mat2(cos(a),sin(a),-sin(a),cos(a))*d*k;}
`;
const GIZA = `  // 空の割れ目。giza:割れ目の通り道  ana:どれだけ穴の内か(正なら穴)
  float giza(float x){return (n2(vec2(x*1.7,1.))-.5)*.34+(n2(vec2(x*6.,4.))-.5)*.09;}
  float san3(float x){return abs(fract(x)-.5)*2.;}float kado(float x){float k=x*3.3+1.7*n2(vec2(x*1.3,21.));return (san3(k)-.5)*.17*h2(vec2(floor(k+.5),3.))+(san3(x*9.1+n2(vec2(x*4.,5.))*2.)-.5)*.085+(san3(x*23.)-.5)*.022;}
  vec2 yoko(vec2 s){return mat2(.985,-.174,.174,.985)*(s-sC);}
  float ana(vec2 q){float e=clamp(1.-q.x*q.x/max(sN*sN*.8,.001),0.,1.);float fr=smoothstep(-.15,.3,gu*1.45-abs(q.x+.1)/max(sN,.01)-.25*n2(vec2(q.x*5.,11.)));return mix(min(sH,.2),sH,fr)*.42*pow(e,.8)*(.5+.95*n2(vec2(q.x*3.1,7.)))-abs(q.y-giza(q.x))+min(sH,1.)*step(.001,e)*kado(q.x+(q.y>giza(q.x)?0.:3.7));}`;
const KAGE = `  // 影の形。頭と、後ろへなびく触腕
  float kage(vec2 s){if(kA<.001)return 9.;
   if(kM>.5){float b=9.;for(int i=0;i<8;i++){float q=float(i),g=h2(vec2(q,11.)),L=(1.05+1.2*h2(vec2(q,5.)))*kP,x=s.y+1.06,k=clamp(x/max(L,.01),0.,1.);float y=-asp*.42+asp*1.42*(q+.5+.5*(g-.5))/8.+(g-.5)*1.1*k*k+sin(x*(2.4+g*1.6)-T*(.55+g*.4)+q*2.4)*.24*k+sin(k*5.+T*.5+q)*.1*k*k;float th=(.075+.085*g)*pow(1.-k,.8)*(1.+.05*sin(x*30.+q));b=min(b,length(vec2(max(x-L,0.),(s.x-y)*.85))-th);}return b+(n2(s*14.)-.5)*.014;}vec2 p=s-vec2(mix(asp+1.2,-asp-2.2,kP),kS+.06*sin(T*.4));float b=min(length(p*vec2(.8,1.)-vec2(-.18,.05))-.4,length(p*vec2(.7,1.25)-vec2(.12,-.02))-.33);b+=(n2(p*4.5+T*.12)-.5)*.1+(n2(p*15.)-.5)*.025;
   for(int i=0;i<8;i++){float q=float(i),x=p.x-.05,L=1.5+1.3*h2(vec2(q,3.)),k=clamp(x/L,0.,1.);float y=(q-3.5)*.07*(1.+k*3.2)+sin(x*(2.3+q*.21)-T*(.75+q*.05)+q*1.9)*.3*k+sin(x*6.1-T*1.1+q)*.035*k;float th=.1*pow(1.-k,.75)*(1.+.13*sin(x*26.+q));float e=length(vec2(max(x-L,0.)+max(-x,0.),(p.y-y)*.78))-th*smoothstep(-.02,.3,x),m=clamp(.5+.5*(b-e)/.07,0.,1.);b=mix(b,e,m)-.07*m*(1.-m);}return b;}
  `;
const UZ = `   if(uA>.001){float q=length(s-uC),R=.17*uA;c*=1.+uA*1.6*exp(-pow((q-R*1.7)*5.,2.));c*=smoothstep(R*.92,R*1.25,q);c+=vec3(.55,.42,.8)*uA*exp(-pow((q-R*1.18)*55.,2.))*(.35+.65*n2(vec2(atan(s.y-uC.y,s.x-uC.x)*3.,T*1.4)));}
`;
const KG = `if(kA>.001){c+=kA*vec3(.012,.05,.052)*(.45+1.1*n2(s*1.3+T*.05))*exp(-max(d,0.)*1.5);c*=1.-.97*kA*smoothstep(.014,-.012,d);c+=vec3(.05,.13,.13)*kA*exp(-d*d*2600.)*step(0.,d)*(.5+l*3.);}`;
const SAKE = `   if(sA>.001){vec2 q=yoko(s),ks=vec2(8.6,4.4),g=vec2(q.x+(n2(vec2(q.x*1.9,3.))-.5)*1.1*(q.y-giza(q.x)),q.y-giza(q.x)*.8)*ks+(vec2(n2(q*1.3),n2(q*1.3+9.))-.5)*1.5,ig=floor(g),fg=g-ig,mg,mr,nn=vec2(0.);float md=9.,e=9.;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),w=o+vec2(h2(ig+o),h2(ig+o+37.))-fg;float d=dot(w,w);if(d<md){md=d;mr=w;mg=o;}}
    for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 o=mg+vec2(float(x),float(y)),w=o+vec2(h2(ig+o),h2(ig+o+37.))-fg;if(dot(mr-w,mr-w)>.0001){vec2 n=normalize(w-mr);float d=dot(.5*(mr+w),n);if(d<e){e=d;nn=n;}}}
    vec2 id=ig+mg,cq=q+mr/ks;float h=h2(id+3.),h1=h2(id+71.),D=abs(cq.y-giza(cq.x)),wa=(1.-smoothstep(sN*.72,sN,abs(cq.x)+(h-.5)*.22));
    float ware=wa*(1.-smoothstep(.1,.2+.26*hH,D+(h-.5)*.14))*sA,chika=exp(-max(-ana(q),0.)*7.)*hH,ochi=smoothstep(-.015,.05,ana(cq)+(h1-.5)*.1)*step(.02,hH);
    // 奥の宇宙。手前の空とは別の向きで、ゆっくり流れる。見る場所で深さがずれる
    vec2 oq=s*1.55+vec2(.35,-.5)+vec2(T*.012,0.)+.05*vec2(n2(s*3.+T*.1),n2(s*3.+5.-T*.1));float L=dot(texture2D(m,basho(vec2(-oq.y*.9,oq.x*.62))).rgb,vec3(.4,.4,.2)),ki=n2(oq*2.1+T*.05)*.6+n2(oq*5.3-T*.07)*.4;L=L*1.5+ki*ki*.62;
    vec3 oku=vec3(.018,.001,.006)+vec3(.5,.022,.045)*L*L*2.2+vec3(1.1,.34,.16)*pow(L,5.)*1.7;for(int i=0;i<2;i++){vec2 z=oq*(i==0?15.:31.)+float(i)*5.,zi=floor(z);float zh=h2(zi+19.);vec2 zd=z-zi-.25-.5*vec2(h2(zi+5.),h2(zi+8.));oku+=mix(vec3(1.,.42,.3),vec3(1.,.8,.72),h2(zi+2.))*step(.72,zh)*exp(-dot(zd,zd)*(i==0?420.:300.))*(zh-.66)*4.5*(.7+.3*sin(T*2.+zh*90.));}oku*=smoothstep(-.03,.13,ana(q))*.85+.15;oku*=.75+.6*hH*hH;
    // 破片。1枚ごとに少し傾き、映る空がずれる
    vec2 zu=(vec2(h,h1)-.5)*.16*ware*(.35+hH)+nn*.012*ware*exp(-e*9.);vec3 hc=texture2D(m,basho(w+zu)).rgb;hc=pow(mix(vec3(dot(hc,vec3(.3,.6,.1))),hc,.78),vec3(1.45))*.82;hc*=mix(1.,.45+1.25*h1,ware);
    float hi=max(dot(nn,normalize(vec2(-.5,.8))),0.),ana2=max(dot(nn,normalize(vec2(0.,giza(q.x)-q.y)+.0001)),0.);
    hc+=ware*(vec3(.62,.7,.86)*hi*hi*exp(-e*34.)*(.12+.88*h*h)*(.55+.9*exp(-pow((abs(cq.x)-sN)*5.,2.))*(1.-step(.02,hH)))+vec3(.85,.9,1.)*(1.-step(.02,hH))*exp(-e*e*3000.)*exp(-pow((abs(cq.x)-sN+.06)*6.,2.))*.8+vec3(.8,.07,.055)*chika*ana2*exp(-e*20.)*.9);hc*=1.-ware*.8*exp(-e*e*2600.)*(1.-.5*chika);hc+=vec3(.9,.05,.05)*ware*exp(-e*e*5200.)*(chika*1.1+.1*(1.-step(.02,hH)));
    hc+=vec3(.5,.02,.03)*sA*chika*(.05+dot(hc,vec3(.6)))*.9;
    c=mix(c,hc,max(ware,chika*sA));
    // 欠け落ちる時は、縁から縮んで消える
    float nokori=ochi<.001?1.:smoothstep(ochi*.62-.02,ochi*.62+.01,e)*step(ochi,.985);c=mix(oku,c,mix(1.,nokori,step(.02,hH)*sA));
    // 穴から射す光
    float ra=atan(q.y+.05,q.x*.55),hr=length(q*vec2(.6,1.));c+=vec3(.62,.05,.05)*hH*sA*pow(n2(vec2(ra*7.,T*.16))*.6+n2(vec2(ra*19.,-T*.22))*.4,3.2)*1.5*exp(-hr*1.5)*1.5*smoothstep(.05,-.12,ana(q));c+=(vec3(.9,.16,.12)*exp(-max(-ana(q),0.)*5.)+vec3(.16,.03,.035))*jo*jo*1.1*sA;{float f1=fb(vec2(q.x*3.6,(so+T*.17)*4.6)+sd*3.),f2=fb(vec2(q.x*10.,(so+T*.34)*7.)+sd*7.),ot=smoothstep(0.,.012,so)*sA*hH;c*=1.-ot*.9*smoothstep(.34,.66,f1)*exp(-so*4.2);c+=ot*(vec3(.62,.035,.05)*pow(f1*1.5,2.4)*exp(-so*2.5)*1.0+vec3(1.,.27,.06)*pow(smoothstep(.44,.8,f2),1.6)*exp(-so*8.)*2.1+vec3(1.,.55,.25)*exp(-so*70.)*(.3+1.1*f2));for(int i=0;i<3;i++){float fi=float(i);vec2 z=vec2(sq.x*(11.+7.*fi)+sd*3.+.5*n2(vec2(so*5.-T,fi)),(so+T*(.13+.1*fi))*(8.+4.*fi)),zi=floor(z),zd=z-zi-.5-.6*(vec2(h2(zi+fi),h2(zi+9.+fi))-.5);c+=ot*vec3(1.,.42,.14)*step(.7,h2(zi+fi*7.))*exp(-zd.x*zd.x*(260.-50.*fi)-zd.y*zd.y*90.)*exp(-so*5.5)*2.;}}if(tk>.001){float hx=mix(1.25,-3.1,(Kt-6.2)/7.4)*max(sN,.6),b=q.x-hx,cy=.02+.12*sin(q.x*2.3+Kt*.55)+.03*sin(q.x*5.1-Kt*.4),rr=.27*pow(smoothstep(0.,.75,b),.6)*(1.-.5*smoothstep(1.6,3.4,b)),sg=fract(b*7.5),v=(q.y-cy)/max(rr,.001),sp=rr*.34*pow(1.-sg,2.2)*step(0.,v)+rr*.16*pow(1.-sg,2.)*step(v,0.),d=abs(q.y-cy)-rr-sp;float u=clamp(abs(v),0.,1.);vec3 k=vec3(.007,.001,.003)+vec3(.3,.03,.025)*pow(u,5.)*(.5+.7*n2(vec2(b*40.,v*9.)))+vec3(.16,.014,.012)*exp(-sg*9.)*(1.-u*u)*.8+vec3(.07,.006,.008)*n2(vec2(b*26.,v*6.))*(1.-.6*u);float mk=smoothstep(0.,.014,ana(q))*smoothstep(0.,.02,b)*sA*min(1.,tk*6.);c=mix(c,k,smoothstep(.005,-.005,d)*mk);c+=vec3(1.,.16,.08)*exp(-d*d*9000.)*step(0.,d)*mk*.5;}}
`;
const KYOU = `uniform vec2 yb[5];uniform float yk,ym,yh,ya,yl;uniform float jo,tk,gu,T,kA,kP,kS,kM,uA,sN,sH,sA,fA,eP,eD,asp,ug,P,A,Kt;uniform vec2 uC,sC,fC,res,mu;uniform vec4 R;uniform sampler2D ks,kme;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<4;i++){v+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float seg(vec2 p,vec2 a,vec2 b,float r0,float r1){vec2 d=b-a;float k=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*k)-mix(r0,r1,k);}float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
#ifdef K_UZU
@UZU@
#endif
#ifdef K_SAKE
@GIZA@
#endif
#if defined(K_KAGE)||defined(K_SHOKUSHU)
@KAGE@
#endif
#ifdef K_TENTAI
vec3 ten(){return vec3(asp*(.62+.1*R.x),mix(-2.25,-.86,A),1.12);}
#endif
#ifdef K_SEIZA
// 手。指ごとに、付け根・2つの節・爪の先。cu で、ゆっくり曲がる
vec2 tc(){return vec2(asp*(.27+.07*R.x),0.);}
vec2 fu(int f){return f==0?vec2(-.43,.74):f==1?vec2(-.25,.61):f==2?vec2(-.02,.55):f==3?vec2(.21,.59):vec2(.42,.71);}
float fk(int f){return f==0?-1.0:f==1?-.42:f==2?-.07:f==3?.25:.66;}
float fl(int f){return f==0?.86:f==1?1.2:f==2?1.34:f==3?1.22:.98;}
float mg(int f,int j){float c=f==0?.62:f==1?.36:f==2?.12:f==3?-.3:-.52;return j==0?-.22*c:j==1?.75*c:1.15*c;}
vec2 mk(float a){return vec2(sin(a),-cos(a));}
vec2 hz(int f){return -mk(fk(f)*.55)*(1.-yb[f].x)*1.9;}
// 骨1本。高さ z を比べて、手前の物を残す。n は面の向き、uw は骨に沿った場所
void hone(vec2 p,vec2 a,vec2 b,float r0,float r1,float yase,float zo,inout float z,inout vec3 n,inout vec3 uw,inout float de){vec2 e=b-a;float L=length(e),k=clamp(dot(p-a,e)/(L*L),0.,1.);vec2 v=p-a-e*k;float r=mix(r0,r1,k)*(1.-yase*sin(3.1416*k)),d=length(v);de=min(de,d-r);if(d<r){float h=sqrt(r*r-d*d),zz=h+zo;if(zz>z){z=zz;n=vec3(v,h)/r;uw=vec3(k*L,dot(v,vec2(-e.y,e.x))/(L*r),min(k,1.-k)*L);}}}
float te(vec2 p,out vec3 n,out vec3 uw){float z=-9.,de=9.;n=vec3(0.,0.,1.);uw=vec3(0.);vec2 w=vec2(.06,1.24);for(int f=0;f<5;f++){float ff=float(f),an=fk(f),Lf=fl(f),cu=yb[f].y;vec2 of=hz(f),a=fu(f)+of;if(yb[f].x<.02)continue;hone(p,w+of+vec2((ff-2.)*.035,0.),a,.125,.092,.3,-.03,z,n,uw,de);float r=f==0?.078:f==4?.066:.077;hone(p,a,a+vec2(.0001,0.)+mk(an)*.05,r*1.1,r*1.06,0.,.0,z,n,uw,de);
 for(int j=0;j<3;j++){an+=cu*mg(f,j);float sl=Lf*(j==0?.43:j==1?.32:.25);vec2 b=a+mk(an)*sl;if(j<2){hone(p,a,b,r,r*.84,.3,.01,z,n,uw,de);r*=.84;hone(p,b-mk(an)*.03,b+mk(an)*.03,r*1.1,r*1.07,0.,.004,z,n,uw,de);}else{vec2 m=a+mk(an)*sl*.42;hone(p,a,m,r,r*.72,.2,.008,z,n,uw,de);hone(p,m,m+mk(an+.1*sign(mg(f,1)))*sl*.6,r*.66,.001,.0,.004,z,n,uw,de);}a=b;}}return de;}
#endif
#ifdef K_TOKERU
float tare(float x,float t,float q){float n=pow(n2(vec2(x*3.1,q)),2.)*.75+pow(n2(vec2(x*8.5,q+4.)),4.)*1.05+n2(vec2(x*1.3,q+9.))*.35;return 1.12-t*(.5+n*1.9)-.012*sin(x*40.)*t;}
#endif
// 星が見えるか
float san(vec2 p,vec2 a,vec2 b,vec2 c){vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c,q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);float z=sign(e0.x*e2.y-e0.y*e2.x);vec2 d=min(min(vec2(dot(q0,q0),z*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),z*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),z*(v2.x*e2.y-v2.y*e2.x)));return -sqrt(d.x)*sign(d.y);}
// 翼1枚。a:付け根 f:羽ばたき(1で上、-1で下)。先は後ろへ流れ、ひじで折れる
float tsuba(vec2 p,vec2 a,float f,float g){vec2 hj=a+vec2(.04,.40*f+.06),sk=hj+vec2(.3+.12*abs(f),.42*g-.02),ko=a+vec2(.34,.03);float d=min(san(p,a,hj,ko),san(p,hj,sk,ko+vec2(.05,.16*f)));d=min(d,san(p,hj,ko+vec2(.05,.16*f),ko));d=max(d,-(length((p-(sk+ko)*.5-vec2(.1,-.03*f)))-.13));return min(d,min(seg(p,a,hj,.028,.016),seg(p,hj,sk,.016,.003)));}
#ifdef K_SHIN
float hada(vec2 p){p.x=abs(fract(p.x*.5)*2.-1.);return texture2D(ks,vec2(mix(.69,.885,p.x),mix(.315,.415,clamp(p.y,0.,1.)))).g;}
vec3 tooru(vec2 s,float t){if(t<0.||t>3.4)return vec3(0.);float fr=asp+.9-t*(2.*asp+5.2)/2.8,L=s.x-fr,nn=4.5;if(L<-.2||L>nn+.2)return vec3(0.);
 float ny=fb(vec2(L*1.7,s.y*2.2+t*.3)),y0=.17+.27*sin(s.x*1.5+t*1.5)+.06*sin(s.x*3.1-t*2.6),k0=smoothstep(-.6,.9,L)*smoothstep(nn+.6,nn-1.6,L),th=.37*k0+.03,sl=cos(s.x*1.5+t*1.5)*.40,w=(s.y-y0)/(th*sqrt(1.+sl*sl)),na=asin(clamp(w,-1.,1.))/1.5708;
 float hd=hada(vec2(L*1.15+.5*ny,na*.5+.5+.10*(ny-.5)))*.62+hada(vec2(L*.63+3.3,.5-na*.42))*.38;hd=smoothstep(.28,.95,hd);
 float fuchi=smoothstep(1.02,.62,abs(w)+.42*(fb(vec2(L*3.1+w*.8,w*2.3))-.42)),hi=pow(max(sin(na*1.42+.72),0.),2.2);
 vec3 c=fuchi*mix(vec3(.01,.08,.16),vec3(.16,.60,.90),hi*hd)*(.05+1.15*hi)*(.22+1.05*hd*hd);c+=fuchi*vec3(.10,.50,.70)*exp(-pow((w-.80)*6.5,2.))*.34*hd;
 {float z=(w-.72)*th,q=L*2.4-z*5.2,m0=fb(vec2(q,z*2.6+1.))*.65+n2(vec2(q*3.3,z*5.))*.35,ht=(.30+.34*n2(vec2(L*1.9,2.)))*k0;c+=step(0.,z)*smoothstep(0.,.05,z)*smoothstep(ht,0.,z)*smoothstep(.40,.72,m0)*vec3(.06,.40,.60)*1.15;
  float z2=(-w-.72)*th,q2=L*2.-z2*4.;c+=step(0.,z2)*smoothstep(0.,.05,z2)*smoothstep(.26*k0,0.,z2)*smoothstep(.45,.8,fb(vec2(q2+9.,z2*3.)))*vec3(.02,.14,.24);}
 return (c*(.55+.85*fb(s*1.3+vec2(t*.9,-t*.2)))+vec3(.02,.12,.2)*exp(-max(abs(w)-.6,0.)*2.6)*.20*ny)*smoothstep(.1,1.9,L+.7*ny-.3)*smoothstep(nn,nn-1.9,L)*1.25;}
#endif
float mieru(vec2 s){float v=1.;
#ifdef K_UZU
v*=smoothstep(.16*uA,.2*uA,length(s-uC));
#endif
#ifdef K_SAKE
v*=1.-sA*smoothstep(-.06,0.,ana(yoko(s)));
#endif
#if defined(K_KAGE)||defined(K_SHOKUSHU)
v*=1.-kA*smoothstep(.03,-.02,kage(s));
#endif
#ifdef K_ME
v*=1.-.75*A;
#endif
#ifdef K_TOKERU
v*=1.-step(tare(s.x,smoothstep(0.,.72,P)*1.5,3.),s.y)*step(s.y,tare(s.x,smoothstep(.45,1.,P)*3.2,21.)+.02);
#endif
#ifdef K_TENTAI
vec3 q=ten();v*=smoothstep(q.z,q.z+.02,length(s-q.xy));
#endif
#ifdef K_SEIZA
v*=1.-yk;if(ym>.5){vec3 n,q;v*=step(0.,te(s-tc(),n,q));}
#endif
#ifdef K_MIYAKO
v*=1.-A*smoothstep(.2,-.25,s.y);
#endif
#ifdef K_SHINKAI
v*=1.-.9*A;
#endif
#ifdef K_ARUKU
v*=1.-A*smoothstep(.35,-.2,s.y);
#endif
#ifdef K_IRO
v*=1.-.5*A;
#endif
return v;}
`.replace('@UZU@', () => UZU).replace('@GIZA@', () => GIZA).replace('@KAGE@', () => KAGE);
export const VERT = 'varying vec2 u;uniform float zm;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.xy*=zm;}';
export const HOSHI_V = KYOU + `attribute vec3 col;attribute float siz;varying vec3 v;uniform float pr,zm;void main(){float h=fract(sin(dot(position.xy,vec2(12.9898,78.233)))*43758.5453),w=1.1+h*1.9;v=col*(1.+ug*(.34*sin(T*w+h*40.)+.3*sin(T*w*1.73+h*91.)));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.xy*=zm;vec2 s=gl_Position.xy/gl_Position.w*vec2(asp,1.);
#ifdef K_SAKE
{vec2 q=yoko(s);float o=max(-ana(q),0.);s-=mat2(.985,.174,-.174,.985)*normalize(vec2(q.x*.55,q.y>giza(q.x)?1.:-1.))*min(sH,1.)*sA*.26*exp(-o*2.);gl_Position.xy=s/vec2(asp,1.)*gl_Position.w;}
#endif
#ifdef K_UZU
s=uzu(s,1.);gl_Position.xy=s/vec2(asp,1.)*gl_Position.w;
#endif
#ifdef K_SHIN
v*=1.-smoothstep(h*.9,h*.9+.02,eP);v*=1.+2.6*smoothstep(h*.9-.03,h*.9,eP)*step(eP,h*.9+.005);
#endif
#ifdef K_KIERU
float a=.04+.34*h,b=.6+.32*fract(h*7.3);v*=1.-smoothstep(a,a+.03,eP)*(1.-smoothstep(b,b+.015,eP));v*=1.+2.2*smoothstep(b,b+.015,eP)*(1.-smoothstep(b+.015,b+.08,eP));
#endif
v*=mieru(s);gl_PointSize=siz*pr*1.5;}`;
export const SORA_F = KYOU + `varying vec2 u;uniform sampler2D m;uniform mat3 iq;uniform float zm;
// 画面の場所から、空の絵の場所を求める(大きく曲げても崩れない)
vec2 basho(vec2 s){vec3 d=iq*normalize(vec3(s*.48773/zm,-1.));float f=atan(d.z,-d.x)+6.2831853;return vec2((f-3.413434)/2.073145,1.-(acos(clamp(d.y,-1.,1.))-.691068)/1.822408);}
vec3 iroai(vec3 c){return pow(mix(vec3(dot(c,vec3(.3,.6,.1))),c,.78),vec3(1.45))*.82;}vec3 sora(vec2 s){return iroai(texture2D(m,basho(s)).rgb);}
void main(){vec2 s=(gl_FragCoord.xy/res*2.-1.)*vec2(asp,1.),w=s+ug*(vec2(n2(s*1.7+vec2(T*.07,0.)),n2(s*1.7+vec2(7.,-T*.06)))-.5)*.07;
#ifdef K_UZU
w=uzu(s,-1.)+w-s;
#endif
#ifdef K_SHINKAI
w+=A*.03*vec2(sin(s.y*5.+T*1.1)+sin(s.y*11.-T*.8)*.5,cos(s.x*4.+T*.9));
#endif
#ifdef K_SAKE
float hH=min(sH,1.);vec2 sq=yoko(s);float so=max(-ana(sq),0.),sd=sq.y>giza(sq.x)?1.:-1.;vec2 soto=mat2(.985,.174,-.174,.985)*normalize(vec2(sq.x*.55,sd));w+=soto*hH*sA*(.34*exp(-so*2.6)+.03*sin(so*26.+T*5.)*exp(-so*4.));w=sC+(w-sC)*(1.-.09*jo);w+=jo*.05*vec2(sin(Kt*71.)+.6*sin(Kt*113.),cos(Kt*83.)+.6*sin(Kt*127.));
#endif
vec3 c=sora(w);
#ifdef K_SAKE
if(hH>.25){float sj=.42*hH*exp(-so*3.2);c=c*.4+.2*(sora(w+soto*sj*.33)+sora(w+soto*sj*.66)+sora(w+soto*sj));}
#endif
float l=dot(c,vec3(.3,.6,.1));
#ifdef K_UZU
@UZ@
#endif
#ifdef K_ARASHI
c+=(vec3(.05,.065,.09)+c*.9)*fA*exp(-dot(s-fC,s-fC)*.9);
#endif
#ifdef K_KIERU
c*=1.-.85*eD;
#endif
#if defined(K_KAGE)||defined(K_SHOKUSHU)
float d=kage(s);@KG@
#endif
#ifdef K_SAKE
@SAKE@
#endif
#ifdef K_ME
// 無数の目。ばらばらに開き、まばたきし、カーソルを追う
c*=1.-.62*A;{vec2 g=s*vec2(2.5,3.3)+R.xy*20.,ig=floor(g);vec3 k=vec3(0.);float kk=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=ig+vec2(float(x),float(y));float h=h2(o+1.),h1=h2(o+8.),hh=h2(o+15.);if(h<.3)continue;vec2 ce=(o+.5+.5*(vec2(h1,hh)-.5)-R.xy*20.)/vec2(2.5,3.3);float sz=mix(.045,.25,h1*h1*h1)*(.8+.4*h);vec2 q=rot((hh-.5)*.7)*(s-ce)/sz;if(abs(q.x)>1.2||abs(q.y)>.9)continue;
 float at=P*1.25-h1*.42,op=smoothstep(0.,.1,at)*smoothstep(1.13,1.02,P*1.02+h*.1)*(1.-.97*exp(-pow((fract(T*.17+h*9.)-.5)*26.,2.)));float li=pow(max(1.-q.x*q.x,0.),.8)*.56*op,ed=li-abs(q.y-.05*(1.-q.x*q.x));vec2 lo=clamp((mu-ce)*.5,-.3,.3)*vec2(1.,.45);vec2 e=q-lo;float r=length(e),an=atan(e.y,e.x),ir=.43;
 float fi=.45+.75*n2(vec2(an*9.,r*5.+h*30.))+.5*n2(vec2(an*23.,r*3.));float pu=smoothstep(.02,.07,length(e*vec2(2.9-1.3*h,1.))-.17*(1.+.15*sin(T*.9+h*20.)));
 vec3 ic=mix(vec3(.62,.5,.3),vec3(.5,.56,.5),hh)*(.45+.75*h1);vec3 z=vec3(.05,.045,.045)*(1.1-.7*r)*(.5+.8*n2(q*6.))+vec3(.07,.008,.01)*pow(n2(vec2(an*6.,r*2.)),3.);z=mix(z,ic*fi*(.25+1.25*smoothstep(.1,ir,r))*pu*.85,smoothstep(ir+.015,ir-.02,r));z*=1.-.75*exp(-pow((r-ir)*22.,2.));z*=smoothstep(0.,.3,ed)*.85+.15;z*=1.-.55*smoothstep(-.1,.45,q.y);z+=vec3(.5,.55,.6)*exp(-dot(e-vec2(-.15,.17),e-vec2(-.15,.17))*260.)*.45;
 float in_=smoothstep(0.,.025,ed)*step(.01,op),ma=exp(-abs(ed)*13.)*op;k=mix(k,z,in_);k+=(1.-in_)*vec3(.045,.04,.042)*ma*(.6+.6*n2(q*9.));kk=max(kk,max(in_,op*exp(min(ed,0.)*4.)*.85));}
 c=mix(c,k,kk*A);}
#endif
#ifdef K_TENTAI
// 巨大な天体が、下から昇ってくる
{vec3 q=ten();vec2 e=(s-q.xy)/q.z;float r=length(e),he=(r-1.)*q.z;vec3 L=normalize(vec3(-.55,.8,.02));c*=1.-.35*A;c+=vec3(.16,.34,.38)*A*exp(-max(he,0.)*9.)*max(dot(normalize(e),L.xy)+.25,0.)*.55;if(r<1.){vec3 n=vec3(e,sqrt(1.-r*r));vec2 uv=vec2(atan(n.x,n.z)+Kt*.022,asin(n.y))*2.3+R.zw*9.;float f=fb(uv*2.),g=fb(uv*5.+f*2.),cr=0.;for(int i=0;i<4;i++){float fi=float(i),sc=1.1*pow(1.9,fi);vec2 z=rot(fi*1.1)*uv*sc+fi*4.7+.35*vec2(n2(uv*2.+fi),n2(uv*2.+fi+5.)),zi=floor(z);if(h2(zi+fi+21.)<.52)continue;float rr=.05+.25*pow(h2(zi+9.),2.);vec2 zf=fract(z)-.5-(.96-2.*rr)*(vec2(h2(zi),h2(zi+4.))-.5);float dd=length(zf)*(1.+.12*n2(zf*14.+zi));cr+=(smoothstep(rr,rr*.7,dd)*-.3+exp(-pow((dd-rr)/rr*4.5,2.))*.62*dot(normalize(zf+.001),L.xy)*step(.001,dd))*(1.-.16*fi);}
 float b=max(dot(n,L)+.02+(g-.5)*.16,0.);vec3 k=mix(vec3(.19,.23,.24),vec3(.5,.49,.44),f*.7+g*.5)*(.62+cr*.9)*(.75+.5*smoothstep(.35,.7,fb(uv*1.1+8.)));k*=pow(b,.85)*1.6;float v=abs(fb(uv*3.4+5.)-.47);k+=vec3(.03,.5,.44)*exp(-v*95.)*(.35+.3*sin(T*1.2+f*12.))*smoothstep(.35,-.1,dot(n,L))*A;k+=vec3(.3,.55,.6)*pow(1.-n.z,4.)*max(dot(n,L)+.3,0.)*.7;c=mix(c,k,smoothstep(0.,.006,-he));}}
#endif
#ifdef K_MIYAKO
// 沈んだ都市。角度のおかしな塔が、霧の中からせり上がる
{float fo=smoothstep(.75,-.9,s.y)*A;c=mix(c,vec3(.045,.19,.155)*(.3+1.25*fb(s*1.4+vec2(T*.05,-T*.02))),fo*.9);for(int j=0;j<5;j++){float fj=float(j),de=1.-fj/4.,sc=mix(5.2,1.7,fj/4.),ri=mix(-1.9,0.,smoothstep(0.,1.,clamp(A*1.5-fj*.1,0.,1.)));vec2 p=vec2(s.x+fj*3.7+R.x*9.+T*.006*(fj-2.),s.y+1.-ri);float dd=9.,wi=0.;float ix=floor(p.x*sc);for(int i=-2;i<=2;i++){float q=ix+float(i),h=h2(vec2(q,fj+2.)),h1=h2(vec2(q,fj+12.)),H=mix(.34,1.25,h*h)*mix(.95,.62,fj/4.)*(1.+.25*de),le=(h1-.5)*.55,wd=mix(.34,.62,h1)/sc,y=p.y/H;vec2 z=vec2(p.x-(q+.5)/sc-le*p.y*.5,p.y);float ta=mix(1.,.34,smoothstep(0.,1.,y))*(1.-.16*floor(y*3.)/3.),top=H*(1.+(h-.5)*.6*z.x*sc);float d=max(abs(z.x)-wd*ta,z.y-top);d=min(d,max(abs(z.x-wd*.1)-wd*.09*(1.3-y),z.y-top*1.22));if(h1>.72)d=max(d,-(length((z-vec2(0.,H*.62))*vec2(1.,.55))-wd*.3));if(d<dd){dd=d;vec2 c2=vec2(z.x*sc*9.,z.y*34.);wi=0.;}}
 float ins=smoothstep(.004,-.004,dd);vec3 k=mix(vec3(.001,.004,.005),vec3(.036,.16,.13),de*.86)*(.7+.45*n2(p*vec2(70.,7.)))*(.82+.3*smoothstep(.35,.65,n2(vec2(p.x*6.,p.y*26.))));k+=vec3(.08,.3,.24)*exp(-abs(dd)*260.)*(.2+.5*de);k=mix(k,vec3(.05,.2,.165)*(.25+1.1*fb(vec2(p.x*2.-T*.06,p.y*3.)))*(.45+.55*de),smoothstep(.55,0.,p.y)*.8);c=mix(c,k,ins*A);}}
#endif
#ifdef K_SEIZA
{float wk=ya,mi=ym,la=clamp(Kt/5.2,0.,1.)*20.;vec2 q=s-tc()+yh*.014*vec2(sin(Kt*97.),cos(Kt*83.));vec3 k=vec3(0.),co=mix(vec3(.8,.88,1.),vec3(1.,.15,.09),wk);c*=(1.-.42*A)*(1.-yk);
 if(mi>.001){float fo=fb(s*1.3+vec2(T*.035,-T*.05));c+=mi*vec3(.3,.05,.05)*(.12+pow(fo*1.5,2.))*smoothstep(-1.5,.7,s.y)*exp(-pow((q.x-.1)*.62,2.))*(.28+2.5*yh);vec3 n,uw;float de=te(q,n,uw);c*=1.-.45*mi*exp(-max(de,0.)*16.);if(de<0.){float fu2=smoothstep(.05,.0,uw.z),sh=sin(uw.x*210.+5.*n2(q*22.))*fu2*.34+(n2(vec2(uw.x*34.,uw.y*5.))-.5)*.75+(n2(q*95.)-.5)*.35;n=normalize(n+vec3(sh*.30,sh*.36,0.));float bk=max(dot(n,normalize(vec3(.72,.62,-.12))),0.),sd=max(dot(n,normalize(vec3(-.75,-.2,.15))),0.),sp=pow(max(dot(n,normalize(vec3(.42,.5,.76))),0.),22.);float al=.55+.75*n2(vec2(uw.x*16.,uw.y*3.)+q*6.);vec3 hi=vec3(.005,.003,.005)+vec3(.95,.2,.13)*pow(bk,1.5)*al*1.15+vec3(.13,.13,.24)*pow(sd,1.6)*al*.9+vec3(.055,.03,.032)*max(n.z,0.)*al+vec3(.9,.6,.5)*sp*.2*al;hi*=mix(.5,1.,smoothstep(1.1,.5,q.y));hi*=.34+1.5*yh;c=mix(c,hi,smoothstep(0.,-.004,de));}}
 for(int f=0;f<5;f++){vec2 of=mi>.5?hz(f):vec2(0.),a=vec2(.06,1.24)+of,b=fu(f)+of;float an=fk(f),cu=yb[f].y;if(mi>.5&&yb[f].x<.02)continue;for(int j=0;j<4;j++){if(j>0){an+=cu*mg(f,j-1);b=a+mk(an)*fl(f)*(j==1?.43:j==2?.32:.25);}float id=float(f*4+j),z=clamp(la-id,0.,1.);if(z>0.){float d=seg(q,a,mix(a,b,z),0.,0.);k+=co*(exp(-d*d*34000.)*.8+exp(-d*48.)*.085)*yl;}vec2 r=q-b;float d=length(r),on=smoothstep(id*.8-1.5,id*.8,la+1.5),tw=.85+.2*sin(T*1.5+id*2.);k+=on*tw*co*(mi>.5?.3+1.1*yh:yl)*(exp(-d*d*6000.)*2.1+exp(-d*26.)*.2+(exp(-abs(r.x)*260.)*exp(-abs(r.y)*28.)+exp(-abs(r.y)*260.)*exp(-abs(r.x)*28.))*.45);a=b;}}
 c+=k*smoothstep(0.,.05,P);}
#endif
#ifdef K_SHINKAI
{vec3 k=vec3(.006,.05,.072)*(1.15+.75*s.y)+c*vec3(.18,.75,.85)*.8;float ra=0.;vec2 lg=vec2(.3*asp,2.1),di=s-lg;float an=di.x/-di.y;ra=pow(n2(vec2(an*9.,T*.14))*.55+n2(vec2(an*23.+3.,-T*.2))*.45,2.6);k+=vec3(.1,.42,.44)*ra*smoothstep(-1.15,.95,s.y)*1.15;vec2 q=s*3.2;float ca=0.;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.7+T*.7+float(i)),cos(q.x*1.5-T*.6));ca+=1./(.35+abs(sin(q.x)+cos(q.y))*6.);}k+=vec3(.1,.38,.37)*min(pow(ca*.34,1.6),1.)*smoothstep(.2,1.1,s.y)*.42;
 {vec2 p=s-vec2(mix(asp+1.9,-asp-2.3,smoothstep(.1,.95,P)),-.3+.1*sin(Kt*.5));p.y-=.07*sin(p.x*1.6-Kt*.9)*smoothstep(-.6,1.6,p.x);float th=.31*pow(max(1.-pow(abs(p.x-.1)/1.35,2.),0.),.75)*(p.x>.1?1.-.35*(p.x-.1):1.),d=max(abs(p.y)-th,abs(p.x-.1)-1.35);d=min(d,seg(p,vec2(1.3,0.),vec2(1.72,.24),.045,.012));d=min(d,seg(p,vec2(1.3,0.),vec2(1.7,-.2),.045,.012));d=min(d,seg(p,vec2(-.45,-.14),vec2(-.08,-.56+.06*sin(Kt)),.085,.015));d=min(d,seg(p,vec2(-.1,.2),vec2(.2,.43),.07,.012));for(int i=0;i<5;i++){float f=float(i);d=min(d,seg(p,vec2(-1.1+f*.05,-.06-f*.02),vec2(-1.28-.05*f+.05*sin(Kt*1.3+f),-.32-.07*f),.022,.004));}k+=vec3(.02,.1,.1)*exp(-max(d,0.)*3.5);k=mix(k,vec3(.001,.011,.017)+k*.06,smoothstep(.022,-.022,d)*.96);k+=vec3(.9,.95,.6)*exp(-length((p-vec2(-.86,.05))*vec2(1.,1.3))*85.)*1.3;}
 for(int i=0;i<3;i++){float f=float(i);vec2 g=(s+vec2(sin(T*.2+f)*.1,T*(.02+.018*f)))*(7.+f*6.),gi=floor(g),gf=fract(g)-.5-.35*(vec2(h2(gi+f),h2(gi+f+3.))-.5)*2.;k+=vec3(.45,.75,.7)*step(.62,h2(gi+7.))*exp(-dot(gf,gf)*(160.-f*30.))*(.5-.1*f);}c=mix(c,k*(1.-.25*dot(s/vec2(asp,1.),s/vec2(asp,1.))),A);}
#endif
#ifdef K_ARUKU
// 地平の霧の向こうを、とても大きな物が歩いていく
{float fo=smoothstep(1.05,-.5,s.y)*A;vec3 kf=vec3(.36,.285,.18)*(.22+1.05*fb(vec2(s.x*.9-T*.04,s.y*1.8)));c=mix(c*(1.-.3*A),kf,fo*.82);for(int j=0;j<3;j++){float fj=float(j),sc=mix(.72,1.36,fj/2.),bx=mix(asp+1.,-asp-1.5,clamp(P*1.12-.12*(2.-fj)*.5,0.,1.))+(1.-fj)*.75,ph=Kt*(1.05-.12*fj)+fj*2.;vec2 p=(s-vec2(bx,-1.12))/sc;float by=1.18+.035*sin(ph*2.);vec2 b=p-vec2(0.,by);float d=length(b*vec2(.72,1.25)+vec2(0.,.03*sin(b.x*9.)))-.21;d=smin(d,seg(p,vec2(-.2,by+.02),vec2(-.56,by+.16+.03*sin(ph)),.1,.06),.1);d=smin(d,length(p-vec2(-.62,by+.15+.03*sin(ph)))-.085,.06);for(int i=0;i<5;i++){float f=float(i);d=smin(d,seg(p,vec2(-.64+f*.03,by+.1),vec2(-.7+f*.06+.05*sin(Kt*.9+f),by-.14-.09*f),.022,.005),.02);}
 for(int i=0;i<6;i++){float f=float(i),hx=(f-2.5)*.115,a=ph+f*2.4,st=sin(a),li=max(cos(a),0.)*.16;vec2 hp=vec2(hx,by-.1),ft=vec2(hx*2.7-.27*st*-1.,li),kn=mix(hp,ft,.45)+vec2(sign(hx)*.16,.2+li*.5);d=smin(d,seg(p,hp,kn,.05,.03),.05);d=smin(d,seg(p,kn,ft,.03,.016),.012);}d=(d+(n2(p*16.)-.5)*.016)*sc;float de=1.-fj/2.;vec3 k=mix(vec3(.006,.005,.004),kf*.62,de*.72);k=mix(k,kf,smoothstep(-.55,-1.1,s.y)*.75);c=mix(c,k,smoothstep(.007+.012*de,-.006-.012*de,d)*A);}}
#endif
#ifdef K_TOKERU
// 空が黒く溶けて、垂れ落ちる
{float a=tare(s.x,smoothstep(0.,.72,P)*1.5,3.),z=tare(s.x,smoothstep(.45,1.,P)*3.2,21.),d=min(s.y-a,z-s.y);if(d>-.06){float e=.006,g=(tare(s.x+e,smoothstep(0.,.72,P)*1.5,3.)-tare(s.x-e,smoothstep(0.,.72,P)*1.5,3.))/(2.*e),th=smoothstep(0.,.07,d);vec3 n=normalize(vec3(clamp(g,-3.,3.)*.5*exp(-max(d,0.)*16.)+(fb(vec2(s.x*3.2,s.y*1.5+Kt*.34))-.47)*2.1,(1.-th)*-1.2+(fb(vec2(s.x*2.6+7.,s.y*1.7+Kt*.4))-.47)*1.7,.8));vec3 k=vec3(.003,.002,.005)+sora(s+n.xy*.6)*.2;k+=vec3(.5,.46,.72)*pow(max(dot(n,normalize(vec3(-.5,.55,.6))),0.),9.)*.34+vec3(.85,.85,1.)*pow(max(dot(n,normalize(vec3(-.45,.5,.72))),0.),60.)*.9+vec3(.28,.06,.16)*pow(max(dot(n,normalize(vec3(.7,-.3,.5))),0.),5.)*.3+vec3(.42,.4,.6)*exp(-pow((d-.01)*120.,2.))*.32*step(s.y-a,z-s.y)*(.4+.6*n2(s*9.));c*=1.-.5*exp(-max(-d,0.)*40.);c=mix(c,k,smoothstep(-.003,.004,d));}}
#endif
#ifdef K_IRO
// この世に無い色の光。周りの色は抜けていく
{c=mix(c,vec3(l)*vec3(.82,.86,.9)*.75,A*.92);for(int i=0;i<4;i++){float f=float(i),x=s.x*(1.+.1*f)+f*2.3+R.x*7.,wx=x+.34*sin(x*1.3+T*.23+f)+.22*(fb(vec2(x*1.1,T*.09+f))-.5),y0=-.28+.17*f+.3*(n2(vec2(wx*1.1,T*.07+f*5.))-.5)+.1*sin(wx*3.1+T*.2),y=s.y-y0,ry=.25+1.1*pow(n2(vec2(wx*15.,T*.35+f*3.)),2.)+.5*n2(vec2(wx*43.,T*.6)),g=smoothstep(-.02,.045,y)*exp(-max(y,0.)*(2.3+.5*f))*ry;vec3 k=mix(vec3(.95,.06,.62),vec3(.16,.95,.5),smoothstep(0.,.42,y+.14*sin(wx*2.+T*.3)));k=mix(k,vec3(.42,.16,1.),smoothstep(.4,1.1,y));c+=k*g*A*(.52-.06*f);c+=vec3(1.,.72,.95)*exp(-pow(y*26.,2.))*ry*A*.2;}}
#endif
#ifdef K_SHIN
c*=1.-yk;if(kA>.001){vec2 me=vec2(-.1516,.3026),o=(s-mix(vec2(asp*.10,0.)+me,vec2(0.,.05),gu/2.9))/(1.+gu)+me,q=vec2(o.x/1.86+.47,.47-o.y/2.47);float bo=Kt<12.?0.:exp(-(Kt-12.)*4.5),nz=fb(q*vec2(8.,10.)+vec2(0.,-T*.9))*1.35-.15,rv=step(.001,kP)*smoothstep(nz-.10,nz+.10,kP*1.3),mae2=exp(-pow((kP*1.3-nz)*5.,2.))*step(.001,kP)*(1.-step(.999,kP)),hika=min(fA,1.);
 vec2 yu=vec2((fb(s*3.1+vec2(0.,-T*1.9))-.47)*.30,.20*fb(s*vec2(5.,2.)+vec2(3.,-T*2.4)))*bo+vec2(.5,1.)*.011*sin(dot(q,vec2(11.,7.))-T*2.1)*(1.+1.6*bo)*step(.001,kP)+vec2(n2(s*9.+T*.5)-.5,n2(s*9.-T*.6)-.5)*.005;
 vec3 k=texture2D(ks,clamp(q+yu,0.,1.)).rgb,k0=texture2D(ks,clamp(q,0.,1.)).rgb;vec2 w0=q+yu;float waku=smoothstep(0.,.07,w0.x)*smoothstep(1.,.93,w0.x)*smoothstep(0.,.11,w0.y)*smoothstep(1.,.9,w0.y),w1=step(0.,q.x)*step(q.x,1.)*step(0.,q.y);k.gb*=waku;
 float hito=k0.r*w1,wk=1.;float mo=fb(s*vec2(1.3,1.7)+vec2(T*.05,-T*.16)+1.5*n2(s*1.1-T*.07)),mm=pow(mo,2.2)*1.5*exp(-pow(length(o*vec2(.62,.8)),2.)*.9);
 float ko=k.g*(.35+.9*k.g)*(1.-k.r);vec3 b=vec3(.03,.16,.30)*mm*1.15*kP+tooru(s,(Kt-7.5)*1.3);b+=vec3(.16,.80,1.)*(mae2*1.3+bo*.55)*(k.g*.8+k.b)*(.35+.9*fb(s*9.-T*1.1));b+=mix(vec3(.02,.12,.24),vec3(.13,.52,.72),ko*ko)*ko*(.55+.9*mo)*rv;
 float fl=k.b*(.65+.7*n2(s*6.+vec2(0.,-T*2.6)));b+=vec3(.10,.80,.95)*fl*1.05*rv+vec3(.05,.24,.38)*fA*(ko*1.25+mm*1.5+fl*.8);b=b/(1.+.42*dot(b,vec3(.3,.5,.3)));
 float fu=0.,hk0=0.;for(int i=0;i<16;i++){float a=float(i)*2.4,w=.004+.0019*float(i);vec3 z=texture2D(ks,clamp(q+vec2(cos(a),sin(a)*.75)*w,0.,1.)).rgb;fu+=(1.-z.r)*(1.-float(i)/18.);hk0+=z.g+z.b*2.;}fu=hito*fu*.16*(.12+hk0*.14)*(.35+.9*n2(q*vec2(60.,40.)));b=mix(b,vec3(.0015,.002,.004),hito);b+=vec3(.14,.66,.80)*min(fu,1.)*(.55+1.2*fA)*(.45+mo)*max(kP,hika);b+=hito*dot(tooru(s+vec2(0.,.05),(Kt-7.5)*1.3),vec3(.2))*vec3(.3,.8,1.)*fu*9.;b+=hito*vec3(.010,.030,.042)*(.3+fA)*smoothstep(.75,-.1,q.y)*n2(q*vec2(34.,9.));
 c+=b*kA;if(sA>.001){
  vec2 E=vec2((q.x*928.-270.)*4.5,(q.y*1232.-330.)*4.5),mu2;float L0=410.-(E.x-415.)*.70,L1=L0+(1.-sN)*66.*max(0.,1.-pow((E.x-398.)/94.,2.)),Ey=E.y<L1&&E.y>L0-72.?L0-72.+(E.y-L0+72.)*72./(L1-L0+72.):E.y,ake=smoothstep(.04,.75,sN);mu2=(vec2(E.x,Ey)-vec2(180.,230.))/400.;vec3 t=vec3(0.);for(int i=0;i<20;i++){float a=float(i)*2.4,w=.0055*sqrt(float(i)+.3);t+=texture2D(kme,clamp(mu2+vec2(cos(a),sin(a))*w,0.,1.)).rgb*.05;}float mo2=.55+.95*fb(s*3.2+vec2(T*.07,-T*.22));float uchi=smoothstep(.0,.10,mu2.x)*smoothstep(1.,.88,mu2.x)*smoothstep(0.,.1,mu2.y)*smoothstep(1.,.85,mu2.y),a1=min(sA,1.)*mix(.035,1.,ake),a2=max(sA-1.,0.)*ake,px=2.2/(1.+gu);t.r*=uchi;t.b=mix(.36,t.b,uchi);
  vec2 ic=mix(vec2(352.,474.),vec2(415.,431.),uC.x),e=rot(-.22)*(E-ic);float r=length(e/vec2(25.,36.)),li=length((E-ic)*vec2(1.,.95)),ki=smoothstep(12.+6.*(1.-sN),0.,abs(E.y-mix(462.,0.,sN)))*(1.-sN);
  float ak=t.g*uchi*smoothstep(-2.,6.,E.y-L1);
  float an=atan(e.y,e.x),su=.62+.5*n2(vec2(cos(an),sin(an))*6.+r*2.)+.35*n2(vec2(cos(an),sin(an))*15.);vec3 I=mix(vec3(.50,.006,.012),vec3(1.9,.20,.085),smoothstep(-22.,26.,e.y+4.*su))*su*(1.05+.6*a2);I*=1.-.6*smoothstep(.72,1.,r);I*=mix(.05,1.,smoothstep(.10,.52,length(e/vec2(25.,36.)*vec2(1.5,1.)/(1.+.55*uC.y)-vec2(.0,.10))));I+=vec3(1.6,.75,.55)*exp(-dot(e-vec2(7.,-9.),e-vec2(7.,-9.))*.05)*.12;
  float dl=(E.y-L1)*.82;I*=.03+.97*smoothstep(1.,27.,dl);I=mix(I,vec3(dot(I,vec3(.5)))*vec3(1.5,.05,.03),.35);vec3 z=vec3(.13,.030,.026)*(.35+.65*smoothstep(330.,400.,E.x))*(.55+.9*exp(-li*.022)*a1);z=mix(z,I,smoothstep(1.22,.50,r));
  float te=exp(-li*.0200)*1.25+exp(-li*.0066)*.50;vec3 h=vec3(.62,.060,.045)*te*t.b*(.8+.35*fb(E*.03))*(.75+.55*a2)*a1*hito;h*=(1.-.62*t.r)*mo2;h*=mix(1.,.55,smoothstep(20.,-30.,E.y-350.));
  c+=h;c=mix(c,z*a1*(.72+.28*mo2),ak*hito);c*=1.-t.r*.45*ak;c+=(vec3(1.,.07,.04)*exp(-li*.048)*.30*smoothstep(-34.,16.,dl)+vec3(.55,.02,.02)*exp(-li*.016)*.15*mo2)*a1*(1.+.8*a2);}}
#endif
#ifdef K_TSUBASA
// 翼のある物の群れが、天の川を横切る
{c*=1.-.15*A;c+=A*vec3(.1,.13,.19)*(.25+1.05*fb(s*1.1+vec2(T*.03,2.)))*exp(-pow(abs(s.y-.1)*1.1,2.));for(int i=0;i<30;i++){float f=float(i),h=h2(vec2(f,2.)),h1=h2(vec2(f,7.)),h3=h2(vec2(f,13.)),de=.25+.75*h*h,sz=.3*de*de+.035,x=mix(asp+.5,-asp-.9,P*(1.05+.5*de)-h1*.42*(1.05+.5*de)+.1),y=-.55+1.35*h3+.1*sin(Kt*.8+f)-.12*(x/asp);vec2 p=(s-vec2(x,y))/sz;if(abs(p.x)>1.4||abs(p.y)>1.2)continue;float tt=Kt*(5.-2.4*de)+f*1.7,fl=sin(tt),fg=sin(tt-.75);p.y+=.07*fl;p=rot(-.1+.16*(h1-.5))*p;float d=seg(p,vec2(-.26,.03),vec2(.2,0.),.07,.05);d=smin(d,seg(p,vec2(-.28,.04),vec2(-.5,.1),.045,.03),.05);d=min(d,seg(p,vec2(-.5,.1),vec2(-.66,.045),.032,.008));d=min(d,seg(p,vec2(-.49,.12),vec2(-.4,.19),.014,.003));d=smin(d,seg(p,vec2(.2,0.),vec2(.62,-.03+.06*sin(tt*.5)),.045,.014),.04);d=min(d,seg(p,vec2(.62,-.03+.06*sin(tt*.5)),vec2(1.02,.02+.12*sin(tt*.5-.8)),.014,.003));d=min(d,tsuba(p,vec2(-.17,.03),fl,fg));d=min(d,tsuba(p*1.12-vec2(-.1,.02),vec2(-.17,.03),fl*.86,fg*.86));d*=sz;vec3 k=mix(c*.55,vec3(.004,.004,.008),smoothstep(0.,.4,de));c=mix(c,k,smoothstep(.0035,-.002,d)*A);}}
#endif
gl_FragColor=vec4(c+vec3(.010,.014,.022)*(1.-eD*.5)*(1.-yk),1.);}`.replace('@UZ@', () => UZ).replace('@KG@', () => KG).replace('@SAKE@', () => SAKE);
