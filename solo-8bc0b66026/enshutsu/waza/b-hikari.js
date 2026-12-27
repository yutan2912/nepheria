// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_光」から作った。ここは直さない
export default (yobu) => {
const {THREE, ground, cellOf, cellPx, stand, clamp, seg, mix, easeOut, easeIn, smooth, blast, rng} = yobu("舞台");
const {PAL} = yobu("色");
const {sin, cos, PI, exp, hypot, atan2, max, min, floor, sqrt, abs} = Math, TAU = PI * 2;
const fn = v => typeof v === 'function' ? v : () => v;
const uni = (pal, pal2 = pal) => ({a1: pal.core, a2: pal.mid, a3: pal.deep, b1: pal2.core, b2: pal2.mid, b3: pal2.deep});
const mix3 = (a, b, x) => a.map((v, i) => mix(v, b[i], x));
/** 色の組から、熱さ h(0 冷えた … 1 灼けた)の色を取る */
const tone = (pal, h) => h < .5 ? mix3(pal.deep, pal.mid, clamp(h * 2)) : mix3(pal.mid, pal.core, clamp(h * 2 - 1));
/** 場所の受け方をそろえる。at は [x,y] か t=>[x,y] か駒(s.actor.C)。cell は [u,v] か t=>[u,v] */
function place({at, cell, actor}) {
  const who = actor ?? (at && !Array.isArray(at) && at.cellAt ? at : null);
  if (cell) { const c = fn(cell); return {cell: c, foot: t => ground(...c(t)), at: at && at !== who ? fn(at) : t => { const p = stand(...c(t));
    return [p.x, p.y]; }, k: t => stand(...c(t)).k}; }
  if (who) return {at: () => who.at, foot: () => who.foot, cell: () => who.cellAt, k: () => who.k};
  const p = fn(at); return {at: p, foot: p, cell: t => cellOf(...p(t)), k: t => cellPx(...cellOf(...p(t))) / 97.4};
}
/** 床の上の点を px にする。(u,v) から角 a の向きへ d マス、高さ h px */
const onFloor = (u, v, a, d, h = 0) => { const p = ground(u + cos(a) * d, v + sin(a) * d); return [p[0], p[1] - h]; };
const COV = `float cv(vec3 c,float a){return clamp(max(a,max(c.r,max(c.g,c.b))*.9),0.,.95);}                 // 光の強さぶん、下の盤を隠す(明るい盤でも色が残る)
`;
const LIB = COV + `
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f3(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n3(p);p=p*2.03+17.1;a*=.5;}return s/.9375;}
float r3(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){float n=1.-abs(2.*n3(p)-1.);s+=a*n*n;p=p*2.1+11.3;a*=.5;}return s/.9375;}
`;
const HEAT = `
vec3 heat(float h){vec3 cold=mix(b3,b2,smoothstep(0.,.34,h)),hot=mix(a2,a1,smoothstep(.66,1.,h));float x=smoothstep(.30,.60,h);vec3 c=mix(cold,hot,x);
  float g=4.*x*(1.-x),l=max(c.r,max(c.g,c.b));return mix(c,vec3(1.,.95,.97)*l,g*.6);}
vec3 fire(float h){return mix(mix(a3*smoothstep(0.,.32,h),a2,smoothstep(.34,.74,h)),a1*1.25,smoothstep(.76,1.05,h));}
`;
const COMET = `vec4 fx(vec2 p){float x=p.x*.5+.5,w=pow(x,1.2)*pow(max(1.-x,0.),.4)*2.3,e=abs(p.y)/max(w,.02);if(e>1.)return vec4(0.);
  float b=1.-e*e,c=smoothstep(.55,.0,e)*smoothstep(.15,.85,x);
    return vec4((col*b*b*(.25+.9*x)+mix(col,vec3(1.),.7)*c*1.5)*gain,b*max(cover,min(gain*.32,.75)));}`;
const NEEDLE = `vec4 fx(vec2 p){float x=p.x*.5+.5,w=pow(x,1.05)*pow(max(1.-x,0.),.95)*3.7,e=abs(p.y)/max(w,.015);if(e>1.)return vec4(0.);
  float b=1.-e*e,c=smoothstep(.6,.0,e)*smoothstep(.10,.75,x);
    return vec4((col*b*b*(.35+.8*x)+mix(col,vec3(1.),.65)*c*1.6)*gain,b*max(cover,min(gain*.32,.75)));}`;
const FLECK = `vec4 fx(vec2 p){vec2 q=rot(id*6.28+t*(id-.5)*9.)*p;
  float d=abs(q.x)*(.95+.9*fract(id*7.))+abs(q.y)*(1.3+1.6*fract(id*3.)),b=smoothstep(1.,.15,d),c=smoothstep(.55,.0,d);
  return vec4((col*b+mix(col,vec3(1.),.55)*c*1.3)*gain,b*max(cover,min(gain*.32,.75)));}`;
const BOLT = `vec4 fx(vec2 p){float e=abs(p.y),c=smoothstep(.27,.06,e),g=pow(max(1.-e,0.),3.);
  return vec4((a1*c*2.6+col.rgb*g*1.15)*col.a,max(c*.55,g*.6)*col.a);}`;
const NOVA = LIB + HEAT + `
vec4 fibers(float r,vec2 d0,float er){
  vec3 c=vec3(0.);float A=0.,big=n3(vec3(d0*1.8,sd));
  for(int i=0;i<6;i++){
    float f=float(i)/5.,k=mix(2.6,34.,f*f),z=sd*3.1+float(i)*7.7;vec2 d=rot((i%2==0?1.:-.7)*.9*exp(-r/g*5.))*d0;
    float own=n3(vec3(d*k*.7,z+40.)),len=g*(mix(.26,.17,f)+mix(1.05,.85,f)*own*own*(.35+big))*mix(.55+.75*n3(vec3(d*24.,z)),1.,f),x=r/len;
    float ln=n3(vec3(d*k,r/g*mix(1.6,5.,f)-a*mix(1.5,6.,f)+z)),b=smoothstep(mix(.22,.46,f),mix(.88,.92,f),ln)*smoothstep(1.,mix(.35,.05,f),x);
    b*=mix(.30+1.3*pow(n3(vec3(d*27.,r/g*4.-a*5.+z)),2.),1.,f)*smoothstep(er*1.25-.30,er*1.25+.05,x*.8+ln*.45)*smoothstep(k*1.5*px,k*5.*px,r);
    float T=clamp((1.08-x*.95)*(1.-a*1.45)+.08*f+(ln-.64)*1.35,0.,1.);
    c+=b*mix(fire(T),heat(T*.62),smoothstep(.35,.95,x)*smoothstep(.0,.30,a))*mix(.70,.95,f);A+=b*mix(.60,.22,f);
  }
  return vec4(c,1.-exp(-A*1.9));
}
vec4 fx(vec2 p){
  float r0=length(p);p.y*=p.y<0.?1.+.45*up:1.-.12*up;                                     // 床で爆ぜると、下は短く上は長い
  float r=length(p);if(r>1.)return vec4(0.);
  float an=atan(p.y,p.x);vec2 d=p/max(r,1e-4);
  float s1=noise(d*4.+sd),s2=noise(d*10.+sd*2.),s3=noise(d*34.+sd*3.),h=n3(vec3(d*31.,sd)),len=g*(.14+1.15*pow(s1,1.9)*(.40+s2))*(.62+.62*h);
  float f1=n3(vec3(d*9.,r*3.-a*7.+sd)),f2=n3(vec3(d*30.,r*3.-a*8.+sd)),f3_=n3(vec3(d*74.,r*3.5-a*9.+sd)),
    fil=.04+.45*f1*f1+1.9*f2*f2*f2+3.4*pow(f3_,4.);
  float bm=(smoothstep(.36,.86,s1*.6+s2*.4)*1.5+pow(s3,4.)*.7)*fil*exp(-r/len*1.9)*smoothstep(len*1.15,len*.55,r)*1.75;
  float sh=0.;for(int i=0;i<22;i++){
    float z=float(i)+sd*13.,h2=hash(vec2(z,5.1)),A=(float(i)+hash(vec2(z,1.7))*1.7)*.2856,L=g*(.30+.70*h2*h2),
      wd=mix(.006,.030,pow(hash(vec2(z,9.3)),2.));
    float q=an-A;q=abs(q-6.28318*floor(q/6.28318+.5));float x=r/L,wx=max(wd*mix(1.,.1,x),1.3*px/r);if(x>1.||q>wx)continue;
    sh+=smoothstep(1.,.0,q/wx)*pow(1.-x,.6)*(.4+.9*hash(vec2(z,13.9)));}
  float er=smoothstep(.08,1.,a),cut=smoothstep(er*.8-.16,er*.8+.12,r+(s2-.5)*.25+(h-.5)*.2);
    float tear=smoothstep(er*1.5-.75,er*1.5-.45,n3(vec3(d*15.,r*7.-a*4.+sd)));bm*=cut*tear*ray;sh*=cut*tear*ray;
  vec4 o=fibers(r,d,er);o.rgb*=mix(.34,1.15,smoothstep(.35,2.3,max(o.r,max(o.g,o.b))));
  float rg=r/g,sw=r3(vec3(rot(2.6*exp(-rg*3.2)-a*2.2)*p/g*vec2(4.2,4.2),sd+a*2.6)),in_=smoothstep(.52,.10,rg);               // 塊の中の渦。山と谷で陰を作る
  o.rgb*=mix(1.,.30+1.75*sw,in_*smoothstep(.0,.12,a));o.rgb+=fire(clamp(.42+sw*.75-rg*.7-er*.5,0.,1.))*pow(sw,2.4)*in_*o.a*1.5*(1.-er);
  float cr=r/(g*(.05+.09*s1+.05*s3)),core=exp(-cr*cr*.8)*(1.-smoothstep(.02,.30,a));
  float cold=smoothstep(.30,.78,clamp(a*1.9+r*.85-.32+(h-.5)*.35,0.,1.)),v=bm*(1.+cold*.25);                              // 冷えるほど外の組の色へ
  vec3 c1=mix(mix(a3*1.2,a2,smoothstep(.06,.62,v)),a1,smoothstep(.75,1.9,v)),c2=mix(mix(b3*1.3,b2,smoothstep(.04,.55,v)),b1,smoothstep(.70,1.8,v)),
    c=mix(c1,c2,cold);
  c=mix(c,vec3(1.,.95,.97)*max(c.r,max(c.g,c.b)),4.*cold*(1.-cold)*.55)*v*1.9+heat(clamp(1.25-a*1.3-r*.5,0.,1.))*sh*1.5;
  float al=clamp(o.a*.94+bm*.5+core,0.,.96),e=smoothstep(1.,.80,max(r,r0));
  vec3 o_=(c*(1.-o.a*.45)+o.rgb*1.1+a1*core*4.)*k*e;return vec4(o_,cv(o_,min(al*min(k,1.)*e,max(o_.r,max(o_.g,o_.b))*1.7)));
}`;
/** 光の破裂。中が渦巻く光の繊維の塊と、太さも長さもばらばらの光条が開く。白く灼けて始まり、pal から pal2 へ冷え、根元から抜けて、ちぎれて消える。
 *  size 全体の幅px(いちばん長い光条の先まで)。life 秒。up 0〜1 で上へ長く、下を短くする度合い。rays 光条の強さ(0で塊だけ) */
function nova(s, {at, cell, actor, T, size = 1000, life = .85, pal = PAL.金, pal2 = PAL.海, k = 1, up = .5, rays = 1, seed = 1, layer = 'front'}) {
  const P = place({at, cell, actor}), m = s.quad({size, frag: NOVA, layer, u: {...uni(pal, pal2), a: 0, g: 0, k: 0, up, ray: rays, px: 2 / size,
    sd: seed * 3.7}});
  s.tick(t => {
    const q = t - T, a = q / life; m.on = q >= 0 && a < 1; if (!m.on) return;
    m.set(...P.at(t), size); m.u.a = a; m.u.g = blast(q + .02, 10); m.u.k = k * 1.2 * (1 - a * a) ** .8;
  });
}
const FLASH = LIB + `
vec4 fx(vec2 p){                                                       // 縁を持たない光。細い繊維が、外へ行くほど急に薄れる
  float r=length(p);if(r>1.)return vec4(0.);vec2 d=p/max(r,1e-4);
    float s1=n3(vec3(d*1.9,sd)),s2=n3(vec3(d*7.,sd+3.)),f=n3(vec3(d*26.,r*1.5+sd)),h=n3(vec3(d*70.,r*2.+sd));
  float L=g*(.10+.34*s1*s1+.26*s2*s2*s2),v=exp(-r/L*1.35)*(.12+1.5*f*f*f+1.9*pow(h,4.)+.9*exp(-r/L*2.2))*2.5,c=exp(-r*r/(g*g*(.012+.022*s1)));
  float hl=exp(-abs(p.y)/(.010+.012*s2))*exp(-abs(p.x)/(g*.30))*.9;                                            // 横に走る光のにじみ
  float cut=smoothstep(a*1.2-.5,a*1.2-.05,r/L*.5+f*.6),e=smoothstep(1.,.72,r);v=(v+hl)*mix(1.,cut,step(.01,a));
  vec3 w=mix(a3*1.2,a2,smoothstep(.05,.42,v));w=mix(w,a1,smoothstep(.45,1.3,v));
  vec3 o_=(w*v*1.7+a1*c*5.*(1.-smoothstep(.45,1.,a)))*k*e;return vec4(o_,cv(o_,clamp(v*.40+c,0.,1.)*min(k,1.)*e));
}`;
/** 閃光。山の1〜3コマだけの強い光。白い芯から、縁の無い細い繊維が漏れる。画面全部は塗らない。
 *  size 幅px。life 秒(.05 で3コマ) */
function flash(s, {at, cell, actor, T, size = 700, life = .055, pal = PAL.金, k = 1, seed = 1}) {
  const P = place({at, cell, actor}), m = s.quad({size, frag: FLASH, u: {a1: pal.core, a2: pal.mid, a3: pal.deep, a: 0, g: 0, k: 0, sd: seed * 5.3}});
  s.tick(t => { const q = t - T; m.on = q >= -1e-6 && q < life; if (!m.on) return; m.set(...P.at(t), size); m.u.a = q / life;
    m.u.g = .62 + .38 * min(1, q * 60 / 1.5); m.u.k = k; });
}
const FLARE = LIB + HEAT + `
float line_(float x,float y,float L,float th){x=abs(x)/L;if(x>1.)return 0.;float w=th*pow(1.-x,1.5);
  return smoothstep(w+1.2*px,w*.15,abs(y))*(.35+.65*(1.-x));}
vec4 fx(vec2 p){
  vec2 q=vec2(p.x*asp,p.y);float r=length(q),v=0.,h=0.,o=open;
  float gap=smoothstep(.45,1.,a),cx=abs(q.x)/asp;                      // 消える時は真ん中から左右へ割れる
  float cut=mix(1.,smoothstep(gap*1.1-.12,gap*1.1+.10,cx+(noise(vec2(q.x*26.,sd))-.5)*.35),smoothstep(0.,.2,gap));
  v+=line_(q.x,q.y,asp*.98*o,.030*(1.-a*.6))*cut*1.4;
  for(int i=0;i<8;i++){float z=float(i)+sd*7.,s1=hash(vec2(z,1.)),s2=hash(vec2(z,2.)),s3=hash(vec2(z,3.));
    v+=line_(q.x-(s3-.5)*asp*.5*o,q.y-(s1-.5)*.085,asp*(.10+.42*s2*s2)*o,.010)*cut*.7;}
  v+=(line_(q.y-.02,q.x,.50*o,.022)+line_(q.y,q.x-.018,.24*o,.010)*.7)*(1.-gap);
  for(int i=0;i<9;i++){float z=float(i)+sd*3.,A=(float(i)+hash(vec2(z,6.))*1.4)*.698;vec2 w=rot(A)*q;if(w.x<0.)continue;
    v+=line_(w.x,w.y,(.07+.30*pow(hash(vec2(z,7.)),2.))*o,.008)*(1.-gap)*.8;}
  h=exp(-abs(q.y)*34.)*smoothstep(1.,0.,cx/o)*cut*.55;
  float s1=noise(q/max(r,1e-3)*5.+sd),core=exp(-r*r/(.0016+.0035*s1))*(1.-gap);
  vec3 o_=(mix(heat(clamp(1.05-cx*.95/o,0.,1.)),a1,.35)*v*2.+heat(clamp(.75-cx/o*.7,0.,1.))*h+a1*core*4.)*k;
    return vec4(o_,cv(o_,clamp(v*.5+core,0.,1.)*k*.8));
}`;
/** 閃き(きらっ)。長い横の筋と短い縦の筋、小さい棘の芯。消える時は真ん中から左右へ割れる。刃や石や印が光る瞬間に。
 *  size 縦の長さpx。wide 横は縦の何倍か。rot 傾き(ラジアン) */
function flare(s, {at, cell, actor, T, size = 420, wide = 3.2, life = .34, pal = PAL.金, pal2 = PAL.海, k = 1, rot = 0, seed = 1}) {
  const P = place({at, cell, actor}), m = s.quad({size, frag: FLARE, u: {...uni(pal, pal2), a: 0, k: 0, open: 1, asp: wide, px: 2 / size,
    sd: seed * 2.9}});
  s.tick(t => { const q = t - T; m.on = q >= -1e-6 && q < life; if (!m.on) return; m.set(...P.at(t), size * wide, size, rot); m.u.a = q / life;
    m.u.open = .45 + .55 * blast(q, 45); m.u.k = k * (1 - easeIn(q / life)); });
}
const PILLAR = LIB + HEAT + `
vec4 fx(vec2 p){
  float X=p.x,hy=(p.y*.5+.5)*asp,y=hy/asp,ba=hy-w*.34*(1.-sqrt(max(1.-X*X/(w*w*2.4),0.)));   // 床に立つ筒の、丸い縁からの高さ
  float fl=exp(-max(ba,0.)*1.5/w),wv=w*(.86+.20*y)*(1.+1.15*fl),x=X/wv;if(abs(x)>2.2)return vec4(0.);
  x+=(n3(vec3(hy*.9-t*2.4,sd,0.))-.5)*.42*min(1.,hy*1.4);
  float env=exp(-x*x*2.1),A=0.,ra=n3(vec3(x*5.,hy*.7-t*3.,sd+20.));vec3 c=vec3(0.);
  float head=smoothstep(top,top-.36,y+(ra-.5)*.40+abs(x)*.10),low=smoothstep(er*1.45-.42,er*1.45,y+(ra-.5)*.6);
  for(int i=0;i<5;i++){
    float q=float(i),f=q/4.,F=mix(1.0,6.8,f),V=mix(1.3,3.1,f),wr=(n3(vec3(x*1.4+q*3.,hy*.95-t*V,sd+q))-.5)*mix(1.,.42,f);
    float n=n3(vec3((x+wr)*F,hy*mix(.55,.36,f)-t*V,sd+q*7.3)),
      v=pow(1.-abs(2.*n-1.),mix(3.,9.,f))*env*(.18+1.75*pow(n3(vec3(q*5.,hy*1.5-t*V*2.2,x*2.6)),1.6));
    c+=mix(fire(clamp(.30+v*.8-er*.2,0.,1.)),heat(clamp(.95-abs(x)*.40-er*.4-y*.12,0.,1.)),smoothstep(.5,1.5,abs(x)+er))*v*mix(.60,1.30,f);
      A+=v*mix(.62,.40,f);
  }
  float cw=.13*(.45+1.25*n3(vec3(hy*2.2-t*7.,sd+3.,1.))),core=exp(-x*x/(cw*cw))*(.55+.75*n3(vec3(hy*3.4-t*9.,x*4.,sd)));
  float hx=0.,hb=0.;for(int i=0;i<3;i++){float g=hy*2.3-t*(5.2+float(i))+float(i)*2.1+sd,z=.5+.5*cos(g),
    d=abs(X/(w*(1.+.5*fl))-sin(g)*(1.02+.12*float(i))),l=smoothstep(.10*(.25+z),.0,d)*(.15+z*z);if(i==1)hb+=l;else hx+=l;}   // 巻きつく帯
  core*=smoothstep(0.,1.1*w,ba+(ra-.5)*.5*w);vec2 f0=vec2(X/(w*1.5),(hy-w*.38)/(w*.62));
    float fr=length(f0),fa=n3(vec3(f0/max(fr,.05)*9.,fr*2.-t*4.)),fb=n3(vec3(f0/max(fr,.05)*24.,fr*3.-t*6.));   // 床に当たって広がる光
  float e=smoothstep(0.,.20*w,ba)*head*low,sp=exp(-fr*fr*(1.1+2.2*fa))*(.5+1.6*fb*fb)*low;
  c+=a1*core*2.6+(heat(.80)*hx+heat(.20)*hb*1.5)*.85*(.4+ra); c*=e;c+=(fire(.92-fr*.35)*sp*1.3+a1*exp(-fr*fr*7.)*1.1*low);
    A=A*e+core*1.5*e+sp*.7+(hx+hb)*.2*e;
  c*=mix(.40,1.1,smoothstep(.2,1.7,max(c.r,max(c.g,c.b))));vec3 o_=c*k;return vec4(o_,cv(o_,clamp(1.-exp(-A*1.25),0.,.92)*min(k,1.)));
}`;
const FOOT = LIB + HEAT + `
vec4 fx(vec2 p){
  float r=length(p);if(r>1.||k<=0.)return vec4(0.);vec2 d=p/max(r,1e-4);
    float n=n3(vec3(d*2.6,sd-t*.5)),m=n3(vec3(d*12.,sd+t*.7)),f=n3(vec3(d*40.,r*2.6-t*4.)),g=n3(vec3(d*15.,r*4.-t*5.));
  float L=.30+.55*n*n+.75*m*m*n,x=r/L,b=smoothstep(1.,.12,x)*(.06+1.9*f*f*f+1.1*g*g*g),c=exp(-r*r*46.);
  vec3 o_=(heat(clamp(1.02-x*.72-er*.4,0.,1.))*b*1.7+a1*c*1.4)*k*smoothstep(er*1.1-.2,er*1.1,x+(g-.5)*.4);return vec4(o_,cv(o_,clamp(b*.3,0.,.5)*k));
}`;
/** 光の柱。灼けた芯のまわりを光の糸が昇り、帯が巻きつき、足元で床の上へ光が広がる。噴き上がって細り、裾から離れて上へ抜ける。
 *  w 太さpx。h 高さpx(省くと画面の上まで)。life 秒。床の足元が場所になる */
function pillar(s, {at, cell, actor, T, w = 150, h, life = 1.6, pal = PAL.金, pal2 = PAL.海, k = 1, seed = 1, layer = 'front'}) {
  const P = place({at, cell, actor}), QW = w * 5,
    base = s.decal({cell: [0, 0], size: 1, frag: FOOT, u: {...uni(pal, pal2), k: 0, er: 0, sd: seed * 2.7}});
  const m = s.quad({size: [QW, 1000], frag: PILLAR, layer, u: {...uni(pal, pal2), k: 0, w: .3, top: 0, er: 0, asp: 1, sd: seed * 4.1}});
  s.tick(t => {
    const q = t - T, a = q / life; m.on = base.on = q >= 0 && a < 1; if (!m.on) return;
    const [x, y] = P.foot(t), z = P.k(t), hh = h ?? y + 160, by = y + w * z * .42,
      thin = mix(.35, 1, blast(q, 22)) * (1 - .74 * smooth(seg(a, .22, 1)));
    m.set(x, by - hh / 2, QW, hh); m.u.asp = hh / QW * 2; m.u.top = mix(.12, h ? 1.06 : 1.5, blast(q, 14)); m.u.w = w * z / QW * 2 * .74 * thin;
      m.u.er = smooth(seg(a, .50, 1)); m.u.k = k * mix(1.2, .9, seg(a, 0, .4));
    base.move(...P.cell(t), w / 97 * 5.2 * (.5 + .5 * thin)); base.u.k = k * 1.2 * blast(q, 30) * (1 - seg(a, .8, 1)); base.u.er = seg(a, .3, 1);
  });
}
function ringWall(s, frag, u, half, segs = 120) {
  const n = segs + 1, g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(n * 6), 3),
    U = new THREE.BufferAttribute(new Float32Array(n * 4), 2), I = [];
  P.setUsage(THREE.DynamicDrawUsage); const A = Array.from({length: n}, (_, i) => (half === 'back' ? PI : 0) + PI * i / segs);
  A.forEach((a, i) => { U.setXY(i * 2, a / TAU, 0); U.setXY(i * 2 + 1, a / TAU, 1);
    if (i < segs) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); });
  g.setAttribute('position', P); g.setAttribute('uv', U); g.setIndex(I);
  const m = s.material(frag, u), mesh = s.put(g, m, half === 'back' ? 'floor' : 'front');
  return {mesh, u: s.bind(m), set(cu, cv, R, h, lean = 0, lift = 0) {
    A.forEach((a, i) => { const [bx, by] = ground(cu + cos(a) * R, cv + sin(a) * R),
      [tx, ty] = ground(cu + cos(a) * (R + lean), cv + sin(a) * (R + lean)); P.setXYZ(i * 2, tx, ty - h - lift, 0);
      P.setXYZ(i * 2 + 1, bx, by - lift, 0); });
    P.needsUpdate = true;
  }};
}
const BAND = LIB + HEAT + `
vec4 fx(vec2 p){
  float r=length(p);if(r>1.||k<=0.)return vec4(0.);vec2 d=p/max(r,1e-4);
  float n=n3(vec3(d*2.7,sd)),m=n3(vec3(d*11.,sd+5.)),f=n3(vec3(d*43.,r*2.-R*4.+sd)),g=n3(vec3(d*17.,r*5.-R*6.)),R1=R*(.50+.34*n+.42*m*(.3+f)),
    x=r/max(R1,1e-3);
  float in_=smoothstep(a*1.25-.25,a*1.25+.15,x+(g-.5)*.45+(n-.5)*1.1*a+(m-.5)*.7*a),b=smoothstep(1.,.55,x)*in_*(.05+2.2*f*f*f+1.0*g*g);
  vec3 o_=heat(clamp(1.05-a*1.15-x*.25+(g-.5)*.2,0.,1.))*b*1.6*k;return vec4(o_,cv(o_,clamp(b*.35,0.,.55)*k));
}`;
/** 衝撃。空間のゆがみが走り、床を光が走り、砂ぼこり(水煙)の低い壁が外へ転がる。奥の半分は駒の後ろ、手前は駒の前。
 *  r 届く半径(マス)。h 壁の高さpx。dust 煙の色(砂は既定、水煙は [.60,.74,.82])。thick 煙の濃さ 0〜1。warp ゆがみpx(0で無し) */
function shock(s, {at, cell, actor, T, r = 4.6, h = 95, life = 1.15, pal = PAL.金, pal2 = PAL.海, dust = [.30, .27, .30], thick = .8, k = 1,
  warp = 34, seed = 1}) {
  const P = place({at, cell, actor});
  const band = s.decal({cell: [0, 0], size: 1, frag: BAND, u: {...uni(pal, pal2), a: 0, k: 0, R: 0, sd: seed * 1.7}});
  const lens = s.warp({at: [0, 0], size: 10, u: {R: 0, k: 0, sd: seed},
    frag: `vec4 fx(vec2 p){float r=length(p);if(r>1.)return vec4(0.);vec2 d=p/max(r,1e-3);float f=(r-R*(.92+.16*noise(d*3.+sd)))/(.05+R*.13);
    return vec4(-d*f*exp(-f*f*1.4)*2.2*k*smoothstep(1.,.8,r),0.,0.);}`});
  s.tick(t => {
    const q = t - T, a = q / life; band.on = lens.on = q >= 0 && a < 1; if (!band.on) return;
    const [u, v] = P.cell(t), [x, y] = P.foot(t), z = P.k(t), S = r * 2.6, L = r * 97 * z * 2.6;
    band.move(u, v, S); band.u.R = blast(q + .012, 6) * .98; band.u.a = a; band.u.k = k * 1.45 * (1 - a) ** .8;
    lens.set(x, y - 30 * z, L, L * .78); lens.u.R = blast(q + .02, 6) * .82; lens.u.k = warp * exp(-q * 5.5);
  });
  const N = floor(9 + r * 5);
  for (const back of [1, 0]) s.particles(N, seed * 307 + back, (R, i) => {
    const a = (back ? PI : 0) + PI * (i + R()) / N, d = r * (.62 + .42 * R()), z = h * (1.5 + 1.3 * R()), l = life * (.62 + .38 * R()),
      up = h * (.15 + .5 * R()), v = 4.2 + 2 * R(), hi = R();
    return t => { const q = t - T - .015; if (q <= 0 || q > l) return null;
      const j = q / l, m = P.k(t), [x, y] = onFloor(...P.cell(t), a, .3 + d * blast(q, v), (z * .22 + up * easeOut(j)) * m), [cx, cy] = P.foot(t),
      dl = hypot(cx - x, cy - y) || 1;
      return {x, y, size: z * m * (.42 + .75 * blast(q, 5)) * 1.25, wide: z * m * (.42 + .75 * blast(q, 5)), spin: 0,
        color: [(cx - x) / dl, -(cy - y) / dl + .25, 1.7 * exp(-q * 3.4)], gain: .9 * exp(-q * 8),
        cover: k * min(1, q * 16) * (.72 + .28 * hi) * (1 - j) ** .9}; };
  }, {frag: PUFF, u: {sc: dust, lc: mix3(pal.mid, pal.deep, .38).map(v => v * 1.15), op: thick}, layer: back ? 'floor' : 'front'});
}
const GLOW = LIB + HEAT + `
vec4 fx(vec2 p){                                                       // 芯は内の色、広い所は外の色。放射の繊維で崩して、板に見せない
  float r=length(p);if(r>1.)return vec4(0.);vec2 d=p/max(r,1e-4);
    float n=fbm(p*3.4+vec2(sd,-t*.6)),f=n3(vec3(d*8.,r*2.2-t*1.6+sd)),g=n3(vec3(d*27.,r*2.6-t*2.4)),L=.45+.75*n3(vec3(d*2.2,sd+4.));
  float o=exp(-r*r*5.4/(L*L))*smoothstep(1.,.6,r)*(.05+1.15*n*n+1.1*f*f*f+1.3*pow(g,4.)),in_=exp(-r*r*17.)*(.25+1.2*f+.8*g*g);
  vec3 o_=((b2*.50+b3*.9)*o*1.35+(a2*.65+a3*.75)*in_*hot*1.1)*k*smoothstep(ho-.2,ho+.15,r+(f-.5)*.5);return vec4(o_,cv(o_,0.));
}`;
/** 床の照り。爆ぜた所を芯に、床へ色の付いた光がまだらに溜まる。中から抜けて消える。
 *  r 半径(マス)。life 秒 */
function glow(s, {at, cell, actor, T, r = 6, life = 1.4, pal = PAL.金, pal2 = PAL.海, k = 1, seed = 1}) {
  const P = place({at, cell, actor}), m = s.decal({cell: [0, 0], size: 1, frag: GLOW, u: {...uni(pal, pal2), k: 0, hot: 0, ho: 0, sd: seed * 1.9}});
  s.tick(t => { const q = t - T, a = q / life; m.on = q >= 0 && a < 1; if (!m.on) return; m.move(...P.cell(t), r * 2 * (.72 + .28 * blast(q, 9)));
    m.u.k = k * 1.5 * min(1, q * 30 + .4) * (1 - a) ** 1.3; m.u.hot = exp(-q * 3.2); m.u.ho = -.2 + .9 * seg(a, .35, 1); });
}
const CRAWL = LIB + HEAT + `
vec4 fx(vec2 p){                                                       // 枝分かれしながら外へ走る。R 先頭、g 消える時の途切れ
  float r=length(p);if(r>1.||k<=0.)return vec4(0.);vec2 d=p/max(r,1e-3),w=vec2(fbm(p*6.+sd),fbm(p*6.+sd+9.));
  float v=abs(noise(d*4.4+w*1.05+p*2.6+sd)-.5),u=abs(noise(p*9.+w*2.2+sd*2.)-.5),z=abs(noise(p*19.+w*3.+sd*3.)-.5),
    wd=(.034*pow(max(1.-r,0.),1.3)+.003)*(1.-g*.5);
  float a=smoothstep(wd,wd*.2,v),b=smoothstep(.034,.006,u)*smoothstep(.13,.0,v)*.6+smoothstep(.040,.008,z)*smoothstep(.055,.0,v)*.35,h=exp(-v*13.);
  float m=smoothstep(R,R*.80,r+(w.x-.5)*.25)*smoothstep(1.,.82,r)*smoothstep(.03,.10,r)*smoothstep(g*1.1-.25,g*1.1,noise(p*7.+sd)*.8+.2*r);
  vec3 o_=(a1*(a+b)*2.1+heat(clamp(.95-r*.95,0.,1.))*h*.62)*m*k;return vec4(o_,cv(o_,clamp(a+b,0.,1.)*m*min(k,1.)*.45));
}`;
/** 床を走る雷。枝分かれした電気が床を這って外へ広がり、途切れながら消える。5コマごとに形が変わる。
 *  r 半径(マス)。life 秒 */
function crawl(s, {at, cell, actor, T, r = 6, life = 1, pal = PAL.金, pal2 = PAL.海, k = 1, seed = 1}) {
  const P = place({at, cell, actor}), m = s.decal({cell: [0, 0], size: 1, frag: CRAWL, u: {...uni(pal, pal2), k: 0, R: 0, g: 0, sd: 0}});
  s.tick(t => { const q = t - T, a = q / life; m.on = q >= 0 && a < 1; if (!m.on) return; const f = floor(q * 60 / 5 + .01);
    m.move(...P.cell(t), r * 2); m.u.R = 1.05 * blast(q + .015, 9); m.u.sd = (f * 3.1 + seed * 7.7) % 60; m.u.g = smooth(seg(a, .25, 1));
    m.u.k = k * 1.35 * (1 - a) ** .8 * (f % 3 === 2 ? .7 : 1); });
}
/** 破裂に押されて伸びる光の筋。両端の尖った針が、いくつかの噴き出しに束になって飛ぶ。
 *  n 本数。reach 届く距離px。w 太さの倍率。up 0〜1 で上へ長く飛ぶ度合い */
function streaks(s, {at, cell, actor, T, n = 300, reach = 720, w = 1, life = .85, pal = PAL.金, pal2 = PAL.海, k = 1, up = .4, seed = 1,
  layer = 'front'}) {
  const P = place({at, cell, actor}), R = rng(seed * 97 + 13),
    jets = Array.from({length: 9}, (_, i) => ({a: (i + R() * 1.3) / 9 * TAU, w: .05 + .17 * R(), v: .45 + .75 * R() ** 1.5}));   // 噴き出しの向き、開き、強さ
  s.particles(n, seed * 101 + 7, (r, i) => {
    const jt = i % 5 < 3 ? jets[floor(r() * 9)] : null, a = jt ? jt.a + (r() + r() - 1) * jt.w * 1.6 : r() * TAU,
      v = reach * (jt ? jt.v * (.25 + .95 * r()) : .08 + .62 * r() ** 2), z = (3.5 + r() ** 2.4 * 19) * w, l = life * (.4 + .7 * r()),
      g = i % 4 ? pal : pal2, lo = sin(a) > 0 ? 1 - .35 * up : 1 + .15 * up;
    return t => { const q = t - T; if (q <= 0 || q > l) return null; const j = q / l, d = v * (.05 + .95 * blast(q, 5.2)), [x, y] = P.at(t);
      return {x: x + cos(a) * d, y: y + sin(a) * d * lo + 80 * q * q, size: z * (2.2 - .8 * j), wide: z * (1 - .6 * j), stretch: 3.4,
        color: tone(g, .84 - j * .8), gain: 2.3 * k * (1 - j) ** 1.1}; };
  }, {frag: NEEDLE, layer});
}
/** 火花。放物線で飛び、重さで落ちて、床で一度はねる。
 *  n 数。reach 届く距離(マス)。up 跳ね上がる速さpx/秒。w 太さの倍率 */
function sparks(s, {at, cell, actor, T, n = 220, reach = 5, up = 560, w = 1, life = 1.2, pal = PAL.金, k = 1, seed = 1}) {
  const P = place({at, cell, actor}), G = 1900;
  s.particles(n, seed * 131 + 3, r => {
    const a = r() * TAU, v = reach * (.12 + .95 * r() ** 1.4), U = up * (.15 + 1.0 * r()), z = (3.5 + r() * r() * 10) * w,
      l = life * (.45 + .75 * r()), t1 = 2 * U / G, U2 = U * (.22 + .2 * r()), t2 = t1 + 2 * U2 / G;
    return t => { const q = t - T; if (q <= 0 || q > l) return null;
      const j = q / l, m = P.k(t), h = q < t1 ? U * q - G / 2 * q * q : q < t2 ? U2 * (q - t1) - G / 2 * (q - t1) ** 2 : 0;
      const [x, y] = onFloor(...P.cell(t), a, .15 + v * blast(q, 3), (h + 6) * m);
        return {x, y, size: z * (1 - .5 * j), stretch: 2, color: tone(pal, .86 - j * .7), gain: 2.3 * k * (1 - j) ** .8 * (q > t2 ? .7 : 1)}; };
  }, {frag: COMET});
}
/** 残り火。回りながら瞬くかけらが、ふらふらと昇って消える。余韻に。
 *  n 数。r 湧く半径(マス)。h 昇る高さpx。dur 湧き続ける秒。life 1つの寿命。w 大きさの倍率 */
function embers(s, {at, cell, actor, T, n = 110, r: rad = 2.6, h = 260, dur = 1.4, life = 1.5, w = 1, pal = PAL.金, pal2 = PAL.海, k = 1,
  seed = 1}) {
  const P = place({at, cell, actor});
  s.particles(n, seed * 151 + 9, (r, i) => {
    const a = r() * TAU, d = rad * sqrt(r()), s0 = r() ** 1.5 * dur, l = life * (.5 + .7 * r()), hh = h * (.35 + .9 * r()), f = r() * TAU,
      z = (4 + r() * r() * 11) * w, g = i % 4 ? pal : pal2, sw = 10 + r() * 26;
    return t => { const q = t - T - s0; if (q <= 0 || q > l) return null;
      const j = q / l, m = P.k(t), [x, y] = onFloor(...P.cell(t), a, d + .5 * j, hh * easeOut(j) * m);
      return {x: x + sin(q * 3.1 + f) * sw * j * 1.6 + sin(q * 6.1 + f * 2) * 9, y: y + cos(q * 4.7 + f) * 7,
        size: z * 1.7 * (1 - j) ** .6 * (.7 + .3 * sin(q * 26 + f)), spin: 0, color: tone(g, .74 - .6 * j),
        gain: 2.2 * k * min(1, q * 9) * (1 - j * .6) * (.7 + .3 * sin(q * 19 + f * 3))}; };
  }, {frag: FLECK});
}
const PUFF = LIB + `
vec4 fx(vec2 p){
  float s=id*41.,A=id*6.28+t*(id-.5)*.6;mat2 M=rot(A);vec2 q=M*p;
  float n=fbm(q*1.55+s),m=fbm(q*3.9+s+n*1.5-vec2(0.,t*.22)),h=1.02-dot(p,p)*1.15+(n-.5)*1.7+(m-.5)*.75,
    d=smoothstep(.0,.46,h-(1.-cover)*1.25)*smoothstep(1.,.80,length(p));
  if(d<=0.)return vec4(0.);
  vec2 e=vec2(.09,0.),g=vec2(fbm((q+e.xy)*1.55+s)-n,fbm((q+e.yx)*1.55+s)-n);g=g*M;                 // ひだの傾き
  vec3 N=normalize(vec3(p*.95-g*7.5-(m-.5)*.25,.62));float li=pow(max(dot(N,normalize(vec3(col.xy,.28))),0.),1.5),am=.5+.5*N.y;
  vec3 c=sc*(.22+.85*am*am)*(.55+.95*m)+lc*li*col.z*(.30+1.5*m*m)+lc*gain*pow(m,2.5)*(.4+li)*2.4;
  return vec4(c*d*op,d*op);
}`;
/** 煙と霧。ひだのある塊が膨らみながら昇り、光の来る側だけ照らされる。端から削れて、ちぎれて消える。
 *  n 塊の数。r 湧く半径(マス)。h 湧く高さ、rise 昇る高さ、size 塊の大きさ(px)。push 外へ押される距離(マス)。spread 湧き終わるまでの秒
 *  color 煙の色。light 当たる光の色。from 光の来る点(at と同じ受け方。省くと場所)。glow 照り返し、hot 中からの灼け、op 濃さ */
function smoke(s, {at, cell, actor, T, n = 22, r: rad = 1.6, h = 60, rise = 150, size = 190, life = 1.9, spread = .25, push = 1.2,
  color = [.20, .20, .25], light = [1, .52, .14], from, glow = 1, hot = .6, op = .72, k = 1, seed = 1, layer = 'front'}) {
  const P = place({at, cell, actor}), F = from ? place({at: from}).at : null;
  return s.particles(n, seed * 191 + 11, (r, i) => {
    const a = (i + r() * .8) * 2.399, d = rad * sqrt((i + .5) / n), z = size * (.6 + .75 * r()), s0 = r() * spread, l = life * (.62 + .38 * r()),
      hh = h * r(), up = rise * (.5 + .7 * r());
    return t => { const q = t - T - s0; if (q <= 0 || q > l) return null;
      const j = q / l, m = P.k(t), [x, y] = onFloor(...P.cell(t), a, d + push * blast(q, 4.5) * (.6 + d / (rad + .01) * .5),
      (hh + up * easeOut(j) + 20) * m), [lx, ly] = F ? F(t) : P.at(t), dl = hypot(lx - x, ly - y) || 1;
      return {x, y, size: z * m * (.45 + .85 * blast(q, 3.2)), spin: 0, color: [(lx - x) / dl, -(ly - y) / dl + .15, glow * 1.5 * exp(-q * 2.1)],
        gain: hot * exp(-q * 5.5), cover: k * min(1, q * 9) * (1 - j) ** .85}; };
  }, {frag: PUFF, u: {sc: color, lc: light, op}, layer});
}
const STONE = LIB + HEAT + `
mat3 ax(vec3 u,float a){float c=cos(a),s=sin(a),q=1.-c;
  return mat3(c+u.x*u.x*q,u.x*u.y*q-u.z*s,u.x*u.z*q+u.y*s,u.y*u.x*q+u.z*s,c+u.y*u.y*q,u.y*u.z*q-u.x*s,u.z*u.x*q-u.y*s,u.z*u.y*q+u.x*s,c+u.z*u.z*q);}
vec3 rv(float i,float s){return vec3(hash(vec2(i,s*91.7)),hash(vec2(i+31.,s*57.3)),hash(vec2(i+67.,s*33.1)))*2.-1.;}
vec4 fx(vec2 p){
  mat3 M=ax(normalize(rv(50.,id)),col.x);
    vec3 S=KIND==1?vec3(.40,1.12,.34):vec3(1.,.82,.9),o=(M*vec3(p*1.3,3.))/S,d=(M*vec3(0.,0.,-1.))/S,N=vec3(0.,0.,1.);float t0=-1e3,t1=1e3,t2=-1e3;
  for(int i=0;i<13;i++){vec3 n=rv(float(i),id);if(i<6){vec3 b=vec3(0.);b[i/2]=i%2==0?1.:-1.;n=normalize(b+n*(KIND==1?.18:.34));}else n=normalize(n);
    float D=i<6?.70+.22*hash(vec2(float(i),id*11.)):.72+.20*hash(vec2(float(i),id*17.)),dn=dot(n,d),on=D-dot(n,o),q=on/dn;
    if(abs(dn)<1e-4){if(on<0.)return vec4(0.);}else if(dn<0.){if(q>t0){t2=t0;t0=q;N=n;}else t2=max(t2,q);}else t1=min(t1,q);}
  if(t0>t1)return vec4(0.);
  vec3 q=(o+d*t0)*S,Nv=normalize((N/S)*M);float f=f3(q*3.1+id*30.),cr=smoothstep(1.-cover-.12,1.-cover+.05,f3(q*2.2+id*70.)*1.1);
  float th=t1-t0-(KIND==0?.30*f*f:0.),A=smoothstep(0.,.10,th)*cr,ed=smoothstep(.10,.0,t0-t2)*(KIND==0?.3+f:1.)+smoothstep(.20,.0,th)*.7;
  vec3 L=normalize(vec3(cos(col.y),sin(col.y),.35)),V=vec3(0.,0.,1.);
    float li=max(dot(Nv,L),0.),sky=.5+.5*dot(Nv,normalize(vec3(-.35,.8,.5))),sp=pow(max(dot(reflect(-L,Nv),V),0.),22.);
  vec3 c;
  if(KIND==1){c=mix(b3*1.4,b2,.15+.75*sky*sky)*(.45+.7*f)+b1*pow(sky,6.)*.9+heat(.85)*ed*.95+a2*li*gain*1.1+a1*sp*1.6;return vec4(c*A,A*.90);}
  if(KIND==2){c=sc*(.10+.55*pow(sky,3.)+.25*f)+vec3(1.)*pow(sky,14.)*.8+sc*ed*.8+a2*li*gain*1.3+a1*sp*2.2;return vec4(c*A,A);}
  float g2=f3(q*9.+id*50.);c=sc*(.16+.95*sky*sky)*(.35+1.1*f)*(.55+.9*g2)*(.75+.5*col.z)+sc*ed*.35+fire(.14+.42*li+.28*g2)*(li*li*1.25+ed*1.1+.6*smoothstep(.58,.80,g2))*gain;return vec4(c*A,A);
}`;
const SHADOW = `vec4 fx(vec2 p){return vec4(0.,0.,0.,smoothstep(1.,.1,length(p))*cover);}`;
/** 砕けた破片。大小の多面体が、回りながら持ち上がって重く落ち、影を引き、砂を立て、最後は崩れて砂になる。初めは縁が灼けている。
 *  n 数、うち big が大きい物。reach 届く距離(マス)。up 跳ね上がる速さpx/秒。size 大きさの倍率。kind '石'|'結晶'|'金属'。color 地の色(結晶は pal2 の色)。hot 灼け */
function debris(s, {at, cell, actor, T, n = 46, big = 9, reach = 4.4, up = 620, size = 1, life = 1.9, kind = '石', color, pal = PAL.金,
  pal2 = PAL.海, hot = 1, k = 1, seed = 1}) {
  const P = place({at, cell, actor}), G = 2300, sc = color ?? (kind === '金属' ? [.86, .62, .28] : [.24, .22, .26]), K = {石: 0, 結晶: 1, 金属: 2}[kind] ?? 0,
    R = rng(seed * 173 + 5);
  const L = Array.from({length: n}, (_, i) => {
    const B = i < big, a = (i + R() * .9) * 2.399, v = reach * (B ? .22 + .5 * R() : .2 + .9 * R() ** 1.3),
    U = up * (B ? .75 + .45 * R() : .35 + 1.0 * R()), t1 = 2 * U / G, U2 = U * (.16 + .16 * R()), t2 = t1 + 2 * U2 / G;
    return {B, a, v, t1, t2, U, U2, z: (B ? 24 + 26 * R() : 6 + 14 * R() ** 1.6) * size, w: (R() - .5) * (B ? 9 : 22), f: R() * TAU, id: R(),
      l: life * (.72 + .28 * R()), m: R()}; });
  const where = (o, q, t) => { const h = q < o.t1 ? o.U * q - G / 2 * q * q : q < o.t2 ? o.U2 * (q - o.t1) - G / 2 * (q - o.t1) ** 2 : 0,
    air = min(q, o.t2), d = .25 + o.v * blast(min(q, o.t1) + max(0, air - o.t1) * .35, 2.6), z = P.k(t);
    return {h: h * z, d, z, air, p: onFloor(...P.cell(t), o.a, d)}; };
  s.particles(n, seed + 1, (r, i) => t => { const o = L[i], q = t - T; if (q <= 0 || q > o.l) return null; const e = where(o, q, t);
    return {x: e.p[0] + e.h * .10, y: e.p[1], size: o.z * e.z * (1.5 + e.h / 260), wide: o.z * e.z * (.62 + e.h / 420), spin: 0,
      cover: .62 * k * min(1, q * 14) * (1 - seg(q, o.l * .7, o.l)) / (1 + e.h / 130)}; }, {frag: SHADOW, layer: 'floor'});
  s.particles(n, seed + 2, (r, i) => t => { const o = L[i], q = t - T; if (q <= 0 || q > o.l) return null;
    const e = where(o, q, t), x = e.p[0], y = e.p[1] - e.h - o.z * e.z * .34, [cx, cy] = P.at(t);
    return {x, y, size: o.z * e.z * 1.45, spin: 0, color: [o.f + o.w * e.air, atan2(-(cy - y), cx - x), o.m], gain: hot * k * 1.7 * exp(-q * 2.3),
      cover: 1 - seg(q, o.l * .66, o.l), id: o.id}; }, {frag: STONE.replaceAll('KIND', K), u: {...uni(pal, pal2), sc}});
  s.particles(big * 5, seed + 3, (r, i) => { const o = L[i % big], a = r() * TAU, v = .25 + r() * .6, z = (34 + r() * 40) * size, l = .45 + r() * .35;
    return t => { const q = t - T - o.t1; if (q <= 0 || q > l) return null;
      const e = where(o, o.t1, t), j = q / l, [u, w] = P.cell(t),
      [x, y] = onFloor(u + cos(o.a) * e.d, w + sin(o.a) * e.d, a, v * blast(q, 6), 8 + 26 * easeOut(j));
      return {x, y, size: z * (.5 + .7 * easeOut(j)), spin: 0, color: [0, 1, .15], gain: 0, cover: .62 * (1 - j)}; };
        }, {frag: PUFF, u: {sc: [.36, .33, .35], lc: pal.mid, op: .55}});
}
const CRATER = LIB + HEAT + `
float zz(float x,float s){float i=floor(x),f=x-i;return mix(hash(vec2(i,s)),hash(vec2(i+1.,s)),f)-.5;}   // 折れ線
float dent(float x,float s){return zz(x*8.,s)*.13+zz(x*21.,s+3.)*.045;}
vec4 fx(vec2 p){
  float r=length(p);if(r>1.)return vec4(0.);vec2 d=p/max(r,1e-4);float n=fbm(p*6.+sd),m=1e3;
  for(int i=0;i<12;i++){float s=float(i)+sd*17.,A=(float(i)+hash(vec2(s,1.))*1.1)*.5236,L=(.34+.62*pow(hash(vec2(s,2.)),1.4))*g;vec2 q=rot(A)*p;
    if(q.x<0.||q.x>L)continue;
    float x=q.x/L,y=q.y-dent(q.x,s)*smoothstep(0.,.2,q.x),w=(.0035+.0155*pow(1.-x,1.2)*(.4+hash(vec2(s,4.))))*(1.-er*.9);m=min(m,abs(y)/w);
    for(int j=0;j<3;j++){float u=s*3.+float(j)*7.,x0=L*(.22+.24*float(j)+.12*hash(vec2(u,1.))),
      B=(hash(vec2(u,2.))>.5?1.:-1.)*(.45+.5*hash(vec2(u,3.)));vec2 o=vec2(x0,dent(x0,s)*smoothstep(0.,.2,x0)),z=rot(B)*(q-o);
      float l=L*(.16+.22*hash(vec2(u,5.)))*(1.-x0/L*.4);
      if(z.x>0.&&z.x<l){float v=z.x/l;m=min(m,abs(z.y-dent(z.x+3.,u)*.8*smoothstep(0.,.08,z.x))/((.0025+.009*pow(1.-v,1.2))*(1.-er*.9)));}}}
  float rim=mix(1.7,-.1,er),keep=smoothstep(rim,rim-.35,r+(n-.5)*.4);                                             // 先から根元へ閉じる
  float bowl=smoothstep(.34*g,.05*g,r+(n-.5)*.16)*keep,lip=exp(-pow((r-(.30+.09*(n-.5)*2.)*g)/.055,2.))*keep,cr=smoothstep(1.,.55,m)*keep,
    in_=smoothstep(.98,.40,m)*keep,hc=smoothstep(.75,.0,m)*(.45+.85*noise(p*15.+sd));
  vec2 c1=floor(p*17.+n*2.5);float slab=hash(c1+sd)-.5,joint=smoothstep(.05,.0,abs(noise(p*11.+n*3.)-.5))*bowl;  // 砕けた床の板
  float lit=smoothstep(-.6,.9,-d.y+slab*.8);                                                              // 奥の縁は手前を向くので明るい
  float T=clamp(heat0*(1.25-r*1.5)+(n-.5)*.3,0.,1.);
  vec3 c=(fire(T*(.40+.80*hc))*in_*(.5+2.8*hc*hc)+fire(T*.8)*joint*.7)*smoothstep(0.,.12,heat0)+vec3(.26,.25,.29)*(lip*lit*(.25+.6*smoothstep(.1,.4,abs(slab)))*.55+bowl*max(slab,0.)*.6);
  float halo=exp(-m*.32)*keep*(1.-cr);c+=fire(clamp(T*.62,0.,1.))*halo*.42*heat0;
  return vec4(c*k,clamp(bowl*.74+cr*.92+lip*(1.-lit)*.45,0.,.96)*k);
}`;
/** 床の陥没と、灼けた割れ目。枝のあるひびが走り、中が灼けて、縁から黒く冷え、先から閉じて消える。
 *  size 全体の幅(マス)。life 秒。cool 冷えるまでの秒。heat 灼けの強さ(0で黒いひびだけ) */
function crater(s, {at, cell, actor, T, size = 8, life = 2.6, cool = 1.5, pal = PAL.金, pal2 = PAL.海, heat = 1, k = 1, seed = 1}) {
  const P = place({at, cell, actor}), m = s.decal({cell: [0, 0], size: 1, frag: CRATER, u: {...uni(pal, pal2), g: 0, k: 0, er: 0, heat0: 0,
    sd: seed * 1.3}});
  s.tick(t => { const q = t - T, a = q / life; m.on = q >= 0 && a < 1; if (!m.on) return; m.move(...P.cell(t), size);
    m.u.g = mix(.35, 1, blast(q, 20)); m.u.heat0 = heat * 1.25 * exp(-q / cool * 2.2); m.u.er = smooth(seg(a, .58, 1));
    m.u.k = k * (1 - seg(a, .93, 1)); });
}
const SEED = LIB + HEAT + `
vec4 fx(vec2 p){                                                       // 溜まっていく芯。尖った縁が震える
  float r=length(p);if(r>1.)return vec4(0.);vec2 d=p/max(r,1e-4),e=rot(2.4*exp(-r*2.5)+t*5.)*d;
  float s=n3(vec3(e*3.6,r*5.+t*6.)),h=n3(vec3(e*17.,r*3.+t*9.)),R=g*(.24+.70*s*s*s+.42*h*h*h),x=r/max(R,1e-3);
  float b=smoothstep(1.,.05,x)*(.25+1.3*h*h),c=exp(-r*r/(g*g*.015+1e-4));
  vec3 o_=(heat(clamp(1.-x*.8,0.,1.))*b*1.6+a1*c*3.4)*k;return vec4(o_,cv(o_,clamp(b*.6+c,0.,.9)*k));
}`;
const INFLOW = LIB + HEAT + `
vec4 fx(vec2 p){                                                       // 床を中心へ流れ込む光。R0 は流れ着く輪の半径
  float r=length(p);if(r>1.||k<=0.)return vec4(0.);vec2 d=p/max(r,1e-4);float o=abs(r-R0)+.03,l=log(o)*2.+go;vec2 e=rot(1.5*log(o+.06)*tw)*d;
  float f=n3(vec3(e*6.,l*1.3)),h=n3(vec3(e*25.,l*2.)),m=n3(vec3(e*2.5,l*.6)),x=(r-R0)/(1.-R0);
  float b=(smoothstep(.45,.95,f)*(.3+1.5*h*h)+pow(h,5.)*1.3)*smoothstep(1.,.25,abs(x))*smoothstep(.0,.05,o-.03);
  float ring=R0>0.?exp(-pow((r-R0*(1.+.05*(f-.5)))/(.018+.02*m),2.))*(.4+1.5*h):0.;
  vec3 o_=(heat(clamp(1.02-abs(x)*1.1,0.,1.))*b*(.5+m)+heat(.9)*ring*1.4)*k;return vec4(o_,cv(o_,0.));
}`;
const THREAD = COV + `vec4 fx(vec2 p){float e=abs(p.y),x=p.x,w=pow(x,.8)*pow(max(1.-x,0.),.25)*1.45;e/=max(w,.02);if(e>1.)return vec4(0.);
  vec3 o_=(mix(col.rgb,vec3(1.),.75)*smoothstep(.5,.0,e)*1.5+col.rgb*pow(1.-e,2.)*.9)*x*col.a;return vec4(o_,cv(o_,0.));}`;
/** 溜め。光の粒と糸が、渦を巻いて加速しながら吸い寄せられ、床でも光が流れ込む。3割の粒は周りに漂って待ち、最後の瞬間に一斉に吸い込まれる。
 *  T 集まり切る時刻(ここで全部消えるので、同じ時刻に nova か impact をつなぐ)。dur その前の何秒から始めるか。r 広がりpx。n 粒の数。ring 0なら1点へ、正の数ならその半径(マス)の床の輪へ
 *  swirl 渦の強さ(負で逆回り)。w 粒と糸の太さ。core 芯の大きさ(0で無し)。floor 床の流れ(0で無し)。warp 吸い込むゆがみpx */
function gather(s, {at, cell, actor, T, dur = 1, r: rad = 380, n = 420, ring = 0, swirl = 1.4, pal = PAL.金, pal2 = PAL.海, k = 1, w = 1,
  core = 1, floor: fl = 1, warp = 30, seed = 1, layer = 'front'}) {
  const P = place({at, cell, actor}), S = rad * 2.2 / 97;
  const path = (t, a, d, e, lift) => { const w_ = a + swirl * e * e, D = d * (1 - e), g = ring ? onFloor(...P.cell(t), w_, ring, 6) : P.at(t);
    return [g[0] + cos(w_) * D, g[1] + sin(w_) * D * .62 - lift * 4 * e * (1 - e)]; };
  const inflow = fl && s.decal({cell: [0, 0], size: 1, frag: INFLOW, u: {...uni(pal, pal2), k: 0, go: 0, tw: swirl > 0 ? 1 : -1, R0: 0}});
  s.particles(n, seed * 211 + 5, (r, i) => {
    const late = i % 10 < 3, a = r() * TAU, d = rad * (late ? .35 + .65 * r() : .45 + .75 * r()),
      z = (i % 13 === 0 ? 14 + r() * 10 : 3.5 + r() * r() * 9) * w, life = .30 + r() * .34, s0 = T - dur + r() * max(.05, dur - life),
      lift = (r() - .3) * 120, g = i % 3 ? pal : pal2, f = r() * TAU, br = .55 + r() * .8;
    if (late) { const t0 = T - dur + r() * dur * .65, go = T - .10 - r() * .09; return t => {
      if (t < t0 || t > T) return null; const e = seg(t, go, T) ** 2.4, W_ = a + (t - t0) * .8, dr = d * (1 - .22 * seg(t, t0, go)),
        [x, y] = path(t, W_, dr, e, 0);
      return {x: x + sin(t * 5 + f) * 7 * (1 - e), y: y + cos(t * 4 + f) * 6 * (1 - e), size: z * min(1, (t - t0) * 7), stretch: 2.2,
        color: tone(g, .5 + .5 * e), gain: k * br * 1.9 * min(1, (t - t0) * 6) * (.75 + .25 * sin(t * 21 + f))}; }; }
    return t => { const q = (t - s0) / life; if (q < 0 || q > 1) return null; const e = q ** 2.6, [x, y] = path(t, a, d, e, lift);
      return {x, y, size: z * (1 - .35 * e), stretch: 2.4, color: tone(g, .45 + .6 * e), gain: k * br * 2.1 * min(1, q * 5)}; };
  }, {frag: COMET, layer});
  const r = rng(seed * 223 + 1), th = s.ribbon({max: 1400, frag: THREAD, layer}),
    F = Array.from({length: 30}, (_, i) => ({a: r() * TAU, d: rad * (.7 + .6 * r()), t0: T - dur + (i / 30) ** .75 * (dur - .40) + r() * .05,
    l: .38 + r() * .12, w: (5 + 11 * r() ** 2) * w, g: i % 3 ? pal : pal2, lift: (r() - .3) * 150, b: .6 + .7 * r()}));
  const seedQ = core && !ring && s.quad({size: 1, frag: SEED, layer, u: {...uni(pal, pal2), g: 0, k: 0}});
  const lens = warp && !ring && s.warp({at: [0, 0], size: 1, u: {k: 0},
    frag: `vec4 fx(vec2 p){float r=length(p);vec2 d=p/max(r,1e-3);return vec4(d*k*r*exp(-r*r*5.)*smoothstep(1.,.6,r)*3.,0.,0.);}`});
  s.tick(t => {
    const x = seg(t, T - dur, T), on = t >= T - dur && t <= T; th.mesh.visible = on; if (inflow) inflow.on = on; if (seedQ) seedQ.on = on;
      if (lens) lens.on = on; if (!on) { return; }
    const list = []; for (const o of F) { const q = (t - o.t0) / o.l; if (q <= 0 || q >= 1.25) continue;
      const h = min(1, q) ** 2.2, b = max(0, q - .34) ** 2.2; if (h - b < .002) continue; const p = [];
      for (let i = 0; i <= 16; i++) p.push(path(t, o.a, o.d, mix(b, h, i / 16), o.lift));
      list.push({p, w: o.w, c: [...tone(o.g, .55 + .25 * h), k * o.b * min(1, q * 4)]}); }
    th.draw(list);
    if (inflow) { const R0 = ring ? ring / (S / 2 + ring) : 0, D = ring ? S + ring * 2 : S; inflow.move(...P.cell(t), D); inflow.u.R0 = R0;
      inflow.u.go = x * dur * 3.2 + x ** 4 * 4; inflow.u.k = fl * k * 1.1 * smooth(seg(x, 0, .45)) * (.55 + .8 * x ** 3); }
    const pinch = seg(t, T - .11, T), grow = smooth(seg(x, .15, .95));
    if (seedQ) { seedQ.set(...P.at(t), rad * .75 * core * w); seedQ.u.g = grow * (1 - .72 * easeIn(pinch)); seedQ.u.k = k * smooth(seg(x, .1, .4)); }
    if (lens) { lens.set(...P.at(t), rad * 2.2); lens.u.k = warp * (x ** 2 * .5 + easeIn(pinch)); }
  });
}
const SPEAR = LIB + HEAT + `
vec4 fx(vec2 p){                                                       // x: 0 手前 … 1 先。hd 先頭の位置、er 余韻でほどける
  float x=p.x*.5+.5,y=p.y;if(x>hd)return vec4(0.);
  float u=x/max(hd,.001),sh=pow(u,.62)*pow(max(1.-u,0.),.34)*1.52,w=.17*sh*(1.-er*.62),X=x*asp;
  float n=n3(vec3(X*1.1-t*9.,y*8.,sd)),f=n3(vec3(X*.55-t*12.,y*30.,sd+4.)),g=n3(vec3(X*.42-t*9.,y*74.,sd+8.)),e=abs(y)/max(w,1e-3);
  float core=smoothstep(.52,.0,e+(n-.5)*.25)*(1.-smoothstep(.05,.45,er)),sheath=smoothstep(1.,.25,e+(n-.5)*.55)*(.18+1.5*f*f),
    hair=smoothstep(4.6,.5,e)*pow(g,3.4)*3.4*sh;
  float wk=0.;for(int i=0;i<3;i++){float k1=.16+.13*float(i),bk=(hd-x)*asp,yy=abs(y)-bk*k1*.55-.01;
    wk+=smoothstep(.030,.0,abs(yy))*exp(-bk*(1.6+float(i)*.7))*(1.-er);}   // 先頭から後ろへ開く航跡
  float keep=smoothstep(er*1.35-.32,er*1.35,u*.55+f*.35+g*.25);
  vec3 c=a1*core*3.2+heat(clamp(1.-e*.55-er*.5,0.,1.))*sheath*1.9+heat(clamp(.62-e*.10-er*.4+u*.2,0.,1.))*hair+heat(.7)*wk*1.3;
  vec3 o_=c*keep*k;return vec4(o_,cv(o_,clamp(core+sheath*.6,0.,.9)*keep*k));
}`;
/** 貫く光。細長い紡錘の光が数コマで走り抜け、通った跡が横へほどけて粒になる。
 *  from と to は at と同じ受け方。T は to に届く時刻。over 突き抜ける長さpx。w 太さpx。fly 走る秒(.05で3コマ)。life 余韻の秒。bits ほどける粒の数 */
function spear(s, {from, to, T, over = 170, w = 150, fly = .05, life = .62, pal = PAL.金, pal2 = PAL.海, bits = 70, k = 1, seed = 1,
  layer = 'front'}) {
  const A = place({at: from}), B = place({at: to}),
    m = s.quad({size: 1, frag: SPEAR, layer, u: {...uni(pal, pal2), hd: 0, er: 0, k: 0, asp: 1, sd: seed * 3.3}});
  const line = t => { const [x0, y0] = A.at(t), [x1, y1] = B.at(t), D = hypot(x1 - x0, y1 - y0) || 1, c = (x1 - x0) / D, n = (y1 - y0) / D;
    return {x0, y0, c, n, D, L: D + over}; };
  s.tick(t => { const {x0, y0, c, n, D, L} = line(t), v = L / fly, t0 = T - D / v, q = t - t0; m.on = q >= 0 && q < fly + life; if (!m.on) return;
    const a = seg(q, fly, fly + life), H_ = w * 2;
    m.set(x0 + c * L / 2, y0 + n * L / 2, L, H_, atan2(n, c)); m.u.asp = L / H_ * 2; m.u.hd = clamp((q + 1 / 60) / fly, .06, 1); m.u.er = smooth(a) ;
      m.u.k = k * (1 - a ** 3); });
  s.particles(bits, seed * 241 + 3, (r, i) => {
    const u = r(), side = r() < .5 ? -1 : 1, v = 18 + r() ** 2 * 120, al = 40 + r() * 260, z = 4 + r() * r() * 12, l = .25 + r() * .6,
    g = i % 3 ? pal2 : pal;
    return t => { const {x0, y0, c, n, D, L} = line(t), q = t - (T - D * fly / L + u * fly); if (q <= 0 || q > l) return null;
      const j = q / l, d = u * L + al * blast(q, 5), o = side * (3 + v * blast(q, 4));
      return {x: x0 + c * d - n * o, y: y0 + n * d + c * o + 40 * q * q, size: z * (1 - .5 * j), stretch: 2.2, color: tone(g, 1 - j * .9),
      gain: 2 * k * (1 - j)}; }; }, {frag: COMET, layer});
}
const MOTE = COV + `
vec4 fx(vec2 p){                                                       // cover: ほどけ 0→1。1つの粒が小さい粒に分かれて離れる
  float b=0.,c=0.;for(int i=0;i<4;i++){float a=id*6.28+float(i)*1.9+cover*1.6;vec2 o=vec2(cos(a),sin(a))*cover*(.30+.16*float(i));
    float s=mix(.30,.10+.05*fract(id*7.+float(i)*.37),smoothstep(0.,.5,cover)),r=length(p-o)/s;b+=exp(-r*r*1.5);c+=smoothstep(.62,.12,r);}
  float g=(1.-smoothstep(0.,.4,cover)),x=(smoothstep(.055,.0,abs(p.y))*pow(max(1.-abs(p.x),0.),2.)+smoothstep(.055,.0,abs(p.x))*pow(max(1.-abs(p.y),0.),2.))*g*step(.55,fract(id*13.));
  vec3 o_=(col*(b*.55+x*1.1)+mix(col,vec3(1.),.8)*(c*.6+x*.4))*gain;return vec4(o_,cv(o_,0.));
}`;
const FILM = LIB + `
vec4 fx(vec2 p){
  float x=p.x,e=abs(p.y),n=n3(vec3(x*7.-t*2.,p.y*2.,3.)),l=pow(n3(vec3(x*4.-t*2.6,p.y*15.,9.)),4.)*2.6,tip=smoothstep(0.,.55,x)*smoothstep(1.,.90,x);
  float ed=smoothstep(.22,.0,abs(e-.80)),b=smoothstep(1.,.5,e)*(.05+.28*n*n+l*.7);
    vec3 o_=col.rgb*(b+ed*.30*n)*tip*col.a*smoothstep(.0,.30,x-(1.-x)*.4*n3(vec3(x*15.,p.y*5.,1.)));return vec4(o_,cv(o_,0.));
}`;
/** 駒のまわりを回る線を、奥と手前に分けて描く。list は [{p:[[x,y,手前か]], w, c}] */
function splitDraw(back, front, list) {
  const B = [], F = []; for (const o of list) { let run = [o.p[0]];
    const N = o.p.length, push = (a, b) => (o.p[a][2] ? F : B).push({...o, p: run, uv: [a / (N - 1), b / (N - 1)]}); let a = 0;
    for (let i = 1; i < N; i++) { run.push(o.p[i]); if (o.p[i][2] !== o.p[a][2]) { push(a, i); run = [o.p[i]]; a = i;
      } } if (run.length > 1) push(a, N - 1); }
  back.draw(B); front.draw(F);
}
/** 立ちのぼる光(回復)。足元から光の糸を束ねた帯が駒を巻いて昇り、粒がふわっと上がって、小さい粒に分かれてほどける。MPは PAL.MP、HPは緑の組を渡す。
 *  dur 湧き続ける秒。r 半径(マス)。h 高さpx。n 粒の数。bands 帯の数(0で粒だけ)。w 太さの倍率 */
function motes(s, {at, cell, actor, T, dur = 1.5, r: rad = 1.1, h = 320, n = 140, bands = 3, w = 1.15, pal = PAL.MP, pal2 = pal, k = 1,
  seed = 1}) {
  const P = place({at, cell, actor}), R = rng(seed * 251 + 7), end = dur + 1.3;
  const pool = s.decal({cell: [0, 0], size: 1, frag: INFLOW, u: {...uni(pal, pal2), k: 0, go: 0, tw: 1, R0: 0}});
  const film = ['floor', 'front'].map(layer => s.ribbon({max: 900, frag: FILM, layer})),
    line = ['floor', 'front'].map(layer => s.ribbon({max: 3000, frag: THREAD, layer}));
  const Bd = Array.from({length: bands}, (_, i) => ({a: i * TAU / max(1, bands) + R() * .8, t0: T + i * .15 + R() * .06, turn: 1.25 + R() * .5,
    w: (26 + 12 * R()) * w, h: h * (.85 + .35 * R()), l: 1.15 + R() * .2, g: i % 2 ? pal2 : pal, f: R() * TAU}));
  s.tick(t => {
    const q = t - T, on = q >= 0 && q < end; pool.on = on; for (const m of [...film, ...line]) m.mesh.visible = on; if (!on) return;
    const [u, v] = P.cell(t), z = P.k(t); pool.move(u, v, rad * 4.8); pool.u.go = q * 1.5;
      pool.u.k = k * 1.15 * smooth(seg(q, 0, .3)) * (1 - smooth(seg(q, dur * .5, dur + .6)));
    const films = [], lines = [];
    for (const o of Bd) {
      const x = (t - o.t0) / o.l; if (x <= 0 || x > 1.7) continue;
        const hd = 1.05 * easeOut(min(1, x)), tl = max(0, 1.12 * smooth(seg(x, .25, 1.65))), fade = 1 - seg(x, 1.25, 1.7); if (hd - tl < .02) continue;
        
      const point = (e, off) => { const a = o.a + e * o.turn * TAU, d = rad * (1.18 - .50 * e + .10 * sin(e * 7 + o.f)),
        [X, Y] = onFloor(u, v, a, d, (8 + o.h * e ** 1.15 + off) * z); return [X, Y, sin(a) > 0]; };
      const path = off => { const p = []; for (let i = 0; i <= 44; i++) { const e = mix(tl, hd, i / 44); p.push(point(e, off(e, i / 44))); } return p;
        };
      films.push({p: path(() => 0), w: i => o.w * z * (.35 + .65 * sin(PI * min(1, .12 + i * .82))), c: [...o.g.mid, k * fade * 1.1]});
      for (let j = 0; j < 5; j++) lines.push({p: path((e, i) => sin(e * 9 + o.f + j * 1.26) * o.w * .52 * (.3 + .7 * sin(PI * min(1, i * .9 + .1)))),
        w: (3.5 + (j % 3) * 2.4) * z * w, c: [...tone(o.g, .60 + .08 * j), k * fade * (.55 + .2 * (j % 3))]});
    }
    splitDraw(...film, films); splitDraw(...line, lines);
  });
  s.particles(n, seed * 257 + 1, (r, i) => {
    const a = r() * TAU, d = rad * (.25 + 1.0 * sqrt(r())), s0 = r() ** 1.2 * dur, l = .75 + r() * .75, hh = h * (.45 + .75 * r()), f = r() * TAU,
    z = (i % 7 === 0 ? 30 + r() * 16 : 9 + r() * r() * 20) * w, g = i % 3 ? pal : pal2;
    return t => { const q = t - T - s0; if (q <= 0 || q > l) return null;
      const j = q / l, m = P.k(t), [x, y] = onFloor(...P.cell(t), a + j * .8, d * (1 - .25 * j), (6 + hh * easeOut(j)) * m);
      return {x: x + sin(q * 2.6 + f) * 13 * j, y, size: z * (.6 + .4 * min(1, q * 5)) * (1 + .5 * seg(j, .55, 1)), spin: 0,
      color: tone(g, .72 - .3 * j), gain: 1.35 * k * min(1, q * 7) * (1 - seg(j, .72, 1)), cover: smooth(seg(j, .5, 1))}; }; }, {frag: MOTE});
}
const CURTAIN = LIB + HEAT + `
vec4 fx(vec2 p){
  float h=p.y*.5+.5,an=(p.x*.5+.5)*6.28318,sw=(n3(vec3(cos(an)*1.4,sin(an)*1.4,h*1.6-t*1.8+sd))-.5)*1.1*h;vec2 d=vec2(cos(an+sw),sin(an+sw));
  float n=n3(vec3(d*2.3,h*.5-t*1.1+sd)),tg=smoothstep(.30,.72,n),f=n3(vec3(d*8.,h*1.0-t*2.8+sd)),g=n3(vec3(d*30.,h*.8-t*3.9+sd)),
    u=n3(vec3(d*62.,h*.7-t*4.6+sd));
  float top=(.10+1.05*tg*(.55+.75*f))*up,b=smoothstep(top,top*.05,h)*smoothstep(0.,.13,h+(f-.5)*.10),
    low=smoothstep(er*1.3-.28,er*1.3+.02,h+(f-.5)*.6+(g-.5)*.2+.03);
  float l=(.02+.55*pow(f,3.)+2.1*pow(g,4.)+1.7*pow(u,5.))*(.18+1.15*tg);
  vec3 c=mix(fire(clamp(.30+.75*g+.25*f-h*.30,0.,1.)),heat(clamp(.60-h*.55+(g-.5)*.6,0.,1.)),smoothstep(.12,.60,h+(f-.5)*.4));
  vec3 o_=c*b*l*low*k*1.5;return vec4(o_,cv(o_,clamp(b*l,0.,1.)*low*min(k,1.)*.12));
}`;
/** まとう気。足元の輪から、炎の舌のような光の幕が立ち、風の筋が巻く。駒の奥と手前に分けて描き、駒に付いて行く。裾から離れて昇って消える。
 *  dur まとっている秒。r 半径(マス)。h 高さpx。wind 風の筋の数。bits 舞う粒の数。front 手前の幕の濃さ 0〜1(駒を見せたい時は小さく) */
function aura(s, {at, cell, actor, T, dur = 1.8, r: rad = .82, h = 300, pal = PAL.海, pal2 = PAL.青白, k = 1, wind = 9, bits = 60, front: fk = .5,
  seed = 1}) {
  const P = place({at, cell, actor}), U = i => ({...uni(pal, pal2), up: 0, er: 0, k: 0, sd: seed * 6.1 + i * 13}), R = rng(seed * 263 + 3),
    end = dur + .55;
  const pool = s.decal({cell: [0, 0], size: 1, frag: INFLOW, u: {...uni(pal, pal2), k: 0, go: 0, tw: 1, R0: 0}});
  const W_ = [[0, 'back'], [1, 'back'], [0, 'front'], [1, 'front']].map(([i, half]) => ({i, half, m: ringWall(s, CURTAIN, U(i), half, 60)}));
  const wb = s.ribbon({max: 1200, frag: THREAD, layer: 'floor'}), wf = s.ribbon({max: 1200, frag: THREAD, layer: 'front'});
  const Wd = Array.from({length: wind}, (_, i) => ({a: R() * TAU, t0: T + (i / wind) * dur * .85, l: .55 + R() * .3, d: rad * (1.1 + .75 * R()),
    h: h * (.05 + .62 * R()), w: 9 + 12 * R(), g: i % 2 ? pal : pal2, sp: 4 + 3 * R(), len: 1.6 + 1.2 * R()}));
  s.tick(t => {
    const q = t - T, on = q >= 0 && q < end; pool.on = wb.mesh.visible = wf.mesh.visible = on; for (const o of W_) o.m.mesh.visible = on;
      if (!on) return;
    const [u, v] = P.cell(t), z = P.k(t), er = smooth(seg(q, dur - .05, end)), up = easeOut(seg(q, 0, .28)) * (1 + .55 * exp(-q * 6)),
      kk = k * smooth(seg(q, 0, .10));
    for (const {i, half, m} of W_) { m.set(u, v, rad * (i ? 1.25 : .95) * (1 + .1 * er), h * z * (i ? .78 : 1.1), i ? .30 : .05, 0); m.u.up = up;
      m.u.er = er; m.u.k = kk * (half === 'front' ? fk : 1) * (i ? .8 : 1.15); }
    pool.move(u, v, rad * 4.8); pool.u.go = -q * 2.2; pool.u.k = kk * .95 * (1 - er);
    const list = []; for (const o of Wd) { const x = (t - o.t0) / o.l; if (x <= 0 || x >= 1) continue; const p = [];
      for (let i = 0; i <= 26; i++) { const a = o.a + o.sp * (x * o.l) + (i / 26) * o.len * sin(PI * x) ** .5,
      [X, Y] = onFloor(u, v, a, o.d * (1 + .12 * x), (o.h + 60 * x + 26 * i / 26) * z); p.push([X, Y, sin(a) > 0]);
      } list.push({p, w: o.w, c: [...tone(o.g, .58), kk * sin(PI * x) * 1.15]}); }
    splitDraw(wb, wf, list);
  });
  s.particles(bits, seed * 269 + 1, (r, i) => {
    const a = r() * TAU, d = rad * (.7 + .8 * r()), s0 = r() * dur, l = .5 + r() * .6, hh = h * (.4 + .8 * r()), z = 5 + r() * r() * 12,
    g = i % 3 ? pal : pal2; return t => { const q = t - T - s0; if (q <= 0 || q > l) return null;
    const j = q / l, m = P.k(t), [x, y] = onFloor(...P.cell(t), a + j * 1.6, d, hh * j ** .8 * m);
    return {x, y, size: z * 1.5 * (1 - .5 * j), spin: 0, color: tone(g, .80 - .5 * j), gain: 2 * k * min(1, q * 9) * (1 - j)}; }; }, {frag: FLECK});
}
/** 2点の間を、中点をずらして折れ線にする */
const zig = (r, a, b, n, amp) => { let p = [a, b]; for (let k = 0; k < n; k++, amp *= .56) { const o = [p[0]];
  for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], dx = bx - ax, dy = by - ay, L = hypot(dx, dy) || 1,
  m = (r() - .5) * amp; o.push([(ax + bx) / 2 - dy / L * m, (ay + by) / 2 + dx / L * m], p[i]); } p = o; } return p; };
/** 放射状の雷。破裂の芯から四方へ、枝のある稲妻が走る。3コマごとに形が変わり、終わりに向けて本数が減る。
 *  n 本数。reach 届く距離px。w 太さpx。up 0〜1 で上へ長くする度合い */
function arcs(s, {at, cell, actor, T, n = 11, reach = 640, w = 46, life = .55, pal = PAL.金, pal2 = PAL.海, k = 1, up = .3, seed = 1,
  layer = 'front'}) {
  const P = place({at, cell, actor}), rb = s.ribbon({max: 6000, frag: BOLT, layer, u: uni(pal, pal2)});
  s.tick(t => {
    const q = t - T, a = q / life; rb.mesh.visible = q >= 0 && a < 1; if (!rb.mesh.visible) return;
    const fl = floor(q * 60 / 3 + .01), r = rng(seed * 997 + fl * 71), [x, y] = P.at(t), list = [], g = blast(q + .02, 24),
      kk = k * (1 - a) ** .7 * (fl % 4 === 3 ? .55 : 1), left = 1 - seg(a, .35, 1) * .75;
    for (let i = 0; i < n; i++) {
      const A = (i + r() * .85) / n * TAU, L = reach * (.38 + .72 * r()) * g, lo = sin(A) > 0 ? 1 - .35 * up : 1 + .1 * up,
        m = i % 3 === 0 ? 1.45 : .8, keep = r() < left; if (!keep) { for (let j = 0; j < 60; j++) r(); continue; }
      const p = zig(r, [x, y], [x + cos(A) * L, y + sin(A) * L * lo], 5, L * .36), c = tone(i % 3 ? pal2 : pal, .55);
        list.push({p, w: e => w * m * (1.05 - .85 * e), c: e => [...c, kk * (1 - .35 * e)]});
      for (let j = 0; j < 2; j++) { const o = p[floor(p.length * (.25 + .45 * r()))], B = A + (r() < .5 ? -1 : 1) * (.35 + .6 * r()),
        l = L * (.22 + .25 * r()); list.push({p: zig(r, o, [o[0] + cos(B) * l, o[1] + sin(B) * l * lo], 4, l * .4),
        w: e => w * m * .5 * (1.05 - .9 * e), c: e => [...c, kk * .85 * (1 - .5 * e)]}); }
    }
    rb.draw(list);
  });
}
const HURT = new WeakMap();
/** 駒に足し算で光とずれを付ける。f(t) は {flash, dx, dy, tint} か null。技の側が px や flash を毎コマ付けていても、その上に足す */
function hurt(s, who, f) {
  let m = HURT.get(who); if (m) { m.list.push(f); return; }
  const off = () => who.raw, o0 = [0, 0]; m = {list: [f], last: null}; HURT.set(who, m);
  s.tick(t => {
    const c = off(), d = [c[0] - o0[0], c[1] - o0[1]], L = m.last, own = L && abs(d[0] - L.x) < 1e-6 && abs(d[1] - L.y) < 1e-6,
      base = own ? L.base : d, fb = L && who.u.flash === L.flash ? L.fb : who.u.flash, tb = L && who.u.tint === L.tint ? L.tb : who.u.tint;
    let fl = fb, x = base[0], y = base[1], tint = tb; for (const g of m.list) { const e = g(t); if (!e) continue; fl = max(fl, e.flash ?? 0);
      x += e.dx ?? 0; y += e.dy ?? 0; if (e.tint) tint = tint.map((v, i) => v * e.tint[i]); }
    who.px(x, y); who.flash = fl; who.tint = tint; m.last = {x, y, base, flash: fl, fb, tint, tb};
  });
}
/** 当たり。1回呼ぶだけで、直前の暗い静けさ、1〜3コマの白、爆散、盤が沈んで戻る揺れ、床の照りと割れ目、煙と残り火の余韻、駒が白く灼けてのけぞる所まで起きる。
 *  actor 当たる駒。at か cell も渡すと、爆発はそこで起きて、光とのけぞりだけが駒に付く。from 撃った側(駒か [x,y])。反対へのけぞる
 *  power 1 中の技、2 大技(間の数も可)。size 全体の倍率。kind '雷' 稲妻と石 | '水' 水煙と柱 | '打' 石と土煙。pal、pal2 を省くと kind の色
 *  pre 直前の暗さ。pillar 柱を出すか(省くと大技の雷と水だけ)。crater 割れ目を出すか。shake 揺れの倍率(0で無し)
 *  返り値 {boom 爆ぜる時刻 = T+.05, end 全部が消える時刻} */
function impact(s, {actor, at, cell, T, power = 1, size = 1, kind = '雷', pal, pal2, from, pre = true, pillar: pil, crater: cr = true, shake = 1,
  k = 1, seed = 1}) {
  const P = place({at, cell, actor: cell || at ? undefined : actor}), O = cell ? {cell} : at ? {at} : {actor}, S = size * (.34 + .33 * power),
    big = power >= 1.5, B = T + .05;
  const [p1, p2] = {雷: [PAL.金, PAL.海], 水: [PAL.海, PAL.青白], 打: [PAL.青白, PAL.金]}[kind], a = pal ?? p1, b = pal2 ?? p2, o = {...O, pal: a, pal2: b, seed,
    k}, dustC = kind === '水' ? [.60, .74, .82] : [.25, .26, .32];
  s.tick(t => {
    const q = t - B, p = P.at(t); if (pre && t > T - .32 && q < 0) s.dim((big ? .72 : .5) * smooth(seg(t, T - .32, T)), p, 420 + 420 * S);
      if (q >= 0 && q < 1.4) s.dim((big ? .55 : .38) * exp(-q * 3.6), p, 420 + 520 * S);
    const m = shake * (big ? 46 : 22) * size; if (t >= T && q < 0) s.shake(0, m * .3);
      if (q >= 0 && q < 1) s.shake(m * .4 * exp(-q * 8) * sin(q * 71), m * exp(-q * 7.5) * cos(q * 40));
  });
  if (cr && kind !== '水') crater(s, {...o, T: B, size: 10.5 * S, heat: kind === '打' ? .55 : 1, life: big ? 2.8 : 2.2});
  glow(s, {...o, T: B, r: 7.5 * S, life: big ? 1.5 : 1.1}); if (kind === '雷') crawl(s, {...o, T: B, r: 7 * S, life: big ? 1.15 : .8});
  shock(s, {...o, T: B, r: 5.6 * S, h: 96 * S + 18, dust: dustC, thick: kind === '水' ? .6 : .82, warp: 24 * S});
  smoke(s, {...o, T: B + .02, n: floor(10 + 20 * S), r: 1.5 * S, size: 250 * S + 40, rise: 170 * S, push: 2.3 * S, h: 90 * S,
    color: kind === '水' ? [.52, .68, .78] : [.12, .14, .20], light: mix3(a.mid, a.deep, kind === '雷' ? .5 : .15), op: kind === '水' ? .42 : .74,
    life: big ? 2.1 : 1.6});
  if (pil ?? (big && kind !== '打')) pillar(s, {...o, T: B + .02, w: 150 * S, life: big ? 1.7 : 1.2, k: .95 * k});
  nova(s, {...o, T: B, size: 1750 * S, life: big ? .95 : .75, k: (kind === '打' ? .8 : 1.05) * k});
  if (big) nova(s, {T: B + .035, at: t => { const [x, y] = P.at(t); return [x + 26 * S, y - 215 * S * P.k(t)];
    }, pal: a, pal2: b, seed: seed + 7, size: 1450 * S, up: .8, rays: .22, life: .8, k: (kind === '打' ? .6 : .85) * k});
  streaks(s, {...o, T: B, n: floor(120 + 330 * S), reach: 1050 * S, w: .7 + .3 * S, k: .8 * k});
  if (kind === '雷') arcs(s, {...o, T: B, n: big ? 14 : 8, reach: 1000 * S, w: 34 + 42 * S});
  if (kind !== '水') debris(s, {...o, T: B, n: floor(16 + 44 * S), big: floor(4 + 8 * S), reach: 4.8 * S, up: 340 + 420 * S, size: .55 + .5 * S});
  sparks(s, {...o, T: B, n: floor(70 + 260 * S), reach: 6 * S, up: 380 + 420 * S, w: .8 + .3 * S});
  flash(s, {...o, T, size: 300 + 330 * S, life: .05}); flash(s, {...o, seed: seed + 1, T: B, size: 1150 * S, life: .055});
  flare(s, {...o, T: B, size: 620 * S, wide: 2.1, life: .22});
  embers(s, {...o, T: B + .12, n: floor(30 + 130 * S), r: 3 * S, h: 170 + 190 * S, dur: big ? 1.3 : .8, life: big ? 1.2 : 1});
  if (actor) hurt(s, actor, t => { const q = t - T; if (q < 0 || q > 1.8) return null;
    const f = from ? place({at: from}).at(t) : null, p = stand(...actor.cellAt), dx = f ? p.x - f[0] : 0, dy = f ? p.y - f[1] : 0,
    D = hypot(dx, dy) || 1, w = q < .05 ? q / .05 : exp(-(q - .05) * 6) * cos((q - .05) * 17), A = big ? 40 : 24,
    u = 1 - .45 * exp(-max(0, q - .1) * 2.2) * seg(q, 0, .08);
    return {flash: q < .1 ? 1 : exp(-(q - .1) * 7), dx: f ? dx / D * A * w : 0, dy: f ? dy / D * A * w * .7 : A * .45 * w,
      tint: [mix(u, 1, .25), u, u]}; });
  return {boom: B, end: B + (big ? 2.9 : 2.25)};
}

return { tone, place, nova, flash, flare, pillar, shock, glow, crawl, streaks, sparks, embers, smoke, debris, crater, gather, spear, motes, aura, arcs, hurt, impact };
};
