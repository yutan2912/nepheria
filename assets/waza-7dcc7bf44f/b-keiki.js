// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_計器」から作った。ここは直さない
export default (yobu) => {
const {W, H, MW} = yobu("舞台");
const 式 = `
const float PI2=6.2831853;
float L(float d,float w){return clamp(w-abs(d)+.5,0.,1.);}
float B(vec2 p,vec2 b){vec2 d=abs(p)-b;return clamp(.5-max(d.x,d.y),0.,1.);}
float dA(float a,float c){return abs(mod(a-c+3.1415927,PI2)-3.1415927);}
float arc(float a,float c,float h,float r){return clamp((h-dA(a,c))*r+.5,0.,1.);}
float rp(float a,float n){return abs(fract(a*n/PI2+.5)-.5)*PI2/n;}
vec2 pol(vec2 q,float a){float c=cos(a),s=sin(a);return vec2(q.x*c+q.y*s,-q.x*s+q.y*c);}
vec3 gm(float s){return mix(vec3(.36,.22,.05),mix(vec3(.90,.63,.17),vec3(1.,.93,.66),smoothstep(.55,1.,s)),smoothstep(-.05,.6,s));}
vec3 cm(float s){return mix(vec3(.03,.21,.29),mix(vec3(.30,.81,.95),vec3(.86,1.,1.),smoothstep(.6,1.,s)),smoothstep(-.05,.6,s));}
`;
const WAKU = 式 + `
vec4 fx(vec2 p){vec2 q=p*vec2(hx,540.),m=abs(q),sg=sign(q);float r=length(q),a=atan(q.y,q.x),yb=540.-bh,in_=step(m.y,yb);vec3 c=vec3(0.);float al=0.;
  al=(1.-in_)*.985*pw;float yo=m.y-yb,tx=q.x+sx,g5=abs(fract(tx/120.+.5)-.5)*120.,g1=abs(fract(tx/24.+.5)-.5)*24.,wi=step(m.x,hx*pw*1.02);
  c+=gm(.45)*L(yo-1.,1.)*.75*wi+gm(.5)*(L(g1,.8)*step(4.,yo)*step(yo,11.)*.50+L(g5,1.2)*step(4.,yo)*step(yo,20.)*.85)*wi*smoothstep(hx,hx-260.,m.x);
  float tr=yo-24.;c+=gm(.95)*step(0.,tr)*step(tr,12.)*L(q.x-rx,tr*.62)*pw;
  float ra=952.-(1.-pw)*160.,s_=mix(.35,1.,.5+.5*sin(a*3.+1.)),on=in_*smoothstep(0.,.25,pw)*step(abs(q.y),yb*pw);
  c+=gm(s_)*(L(r-ra,1.7)+L(r-ra+13.,.8)*.4)*on;float n1=rp(a+ar*.4,240.)*r,n5=rp(a+ar*.4,48.)*r;c+=gm(.7)*(L(n1,.8)*step(ra-24.,r)*step(r,ra-15.)*.6+L(n5,1.3)*step(ra-34.,r)*step(r,ra-15.))*on;
  float c1=fract((a+ar)*3.82);c+=cm(.55+.35*sin(a*5.))*L(r-ra+52.,3.6)*step(.12,c1)*step(c1,.80)*on+cm(.8)*L(r-ra+52.,6.5)*step(.80,c1)*step(c1,.825)*on;
  float c2=fract((a-ar*1.6)*7.64);c+=mix(gm(.8),cm(.7),step(.5,fract((a-ar*1.6)*3.82)))*L(r-ra+80.,5.5*sin(clamp(c2/.62,0.,1.)*3.1416))*step(c2,.62)*on;
  vec2 e=vec2(934.,yb-26.)-m+vec2((1.-pw)*-60.);float cr=max(B(e-vec2(62.,3.),vec2(62.,3.)),B(e-vec2(3.,62.),vec2(3.,62.))),ci=max(B(e-vec2(58.,16.),vec2(42.,1.2)),B(e-vec2(16.,58.),vec2(1.2,42.))),ck=max(L(mod(e.x,20.)-10.,1.)*B(e-vec2(62.,16.),vec2(40.,5.)),L(mod(e.y,20.)-10.,1.)*B(e-vec2(16.,62.),vec2(5.,40.)));
  c+=gm(.95-min(e.x+e.y,130.)/150.)*cr*pw+gm(.55)*max(ci,ck)*.8*pw+gm(1.)*B(e-vec2(16.),vec2(5.))*pw;al=max(al,cr*pw);
  vec2 k=q-sg*vec2(hx,540.);float kr=length(k),ka=atan(k.y,k.x)+ar*2.2*sg.x*sg.y,kv=smoothstep(0.,.3,pw);
  float k1=max(max(arc(ka,.4,.72,150.),arc(ka,2.3,.5,150.)),max(arc(ka,3.9,.62,150.),arc(ka,5.35,.26,150.)));c+=gm(.35+.6*pow(.5+.5*sin(ka*2.+1.),2.))*L(kr-150.,6.5)*k1*kv+gm(.95)*L(kr-150.,10.)*max(arc(ka,1.0,.07,150.),arc(ka,4.3,.07,150.))*kv;
  c+=gm(.4+.4*sin(ka+.6))*L(kr-208.,1.6)*kv+gm(.7)*(L(rp(ka*-1.,36.)*kr,1.1)*step(194.,kr)*step(kr,204.)+L(rp(ka*-1.,4.)*kr,8.)*L(kr-208.,6.))*kv;
  c+=cm(.6)*L(kr-104.,2.6)*step(.42,fract(ka*-1.3*40./PI2))*kv+cm(.35)*L(kr-122.,.8)*kv;
  vec2 d=q-vec2(-406.,-540.+bh*.46);float X=d.x-d.y*.35,I=floor(X/58.),F=X-I*58.-29.,ib=step(0.,I)*step(I,13.5),bo=B(vec2(F,d.y),vec2(26.,11.)),bi=B(vec2(F,d.y),vec2(23.5,8.5)),fl=clamp(rc-I,0.,1.),g=step(4.5,I);
  vec3 mc=mix(cm(.62),gm(.82),g);c+=(mc*(bo-bi)*.55+mc*bi*step((F+23.5)/47.,fl)*(.85+.5*lk+1.3*cg*step(abs(I-ci),.5)))*ib*pw;c+=gm(1.)*B(d-vec2(293.,20.),vec2(1.5,6.))*pw+gm(.8)*B(d-vec2(555.,20.),vec2(258.,.8))*pw*.7;
  c+=gm(1.)*hot*(L(yo-1.,2.)+L(r-ra,3.)*on+cr)*.9;c*=1.-.13*step(.5,fract(q.y*.25));al=max(al,min(1.,max(c.r,c.b)*.8));return vec4(c,al)*k_;}`;
const full = (s, frag, u, layer) => { const m = s.quad({at: [W / 2, H / 2], size: 10, layer, frag, u: {...u, hx: 540 * MW / H}}); m.set(MW / 2, H / 2, MW, H); return m; };
function hud(s) { const m = full(s, WAKU, {k_: 0, pw: 0, bh: 108, sx: 0, rx: 0, ar: 0, rc: 0, lk: 0, hot: 0, ci: -9, cg: 0}, 'front'); return {set(o) { m.on = (o.k_ ?? 1) > .004 && o.pw > .002; if (m.on) Object.assign(m.u, {k_: 1, ...o}); }}; }
const HOGAN = 式 + `
float dots(vec2 q,float P,float w,float pd){vec2 g=abs(fract(q/P+.5)-.5)*P,e=abs(fract(q/pd+.5)-.5)*pd;return max(L(g.x,w)*step(e.y,pd*.27),L(g.y,w)*step(e.x,pd*.27));}
vec4 fx(vec2 p){vec2 q=p*vec2(hx,540.),o=q-rt,q1=q+rt*.05,q2=q+rt*.12;float P=60.,wp=step(p.x*.5+.5,wi),ed=exp(-pow((p.x*.5+.5-wi)*26.,2.))*step(wi,1.02),nr=exp(-dot(o,o)/90000.);
  vec2 g=fract(q1/P+.5)-.5,C=floor(q1/P);float dm=clamp(4.6-(abs(g.x)+abs(g.y))*P+.5,0.,1.),H=dots(q1,P,.75,6.)*(.34+.5*nr)+dm*(.42+.6*nr);
  vec2 g2=(fract(q2/180.)-.5)*180.;float pl=max(B(g2,vec2(9.,.9)),B(g2,vec2(.9,9.)));float bl=step(.978,hash(C+floor(t*7.)*3.1));
  vec2 gc=abs(fract(q1/P)-.5)*P;float fi=step(max(gc.x,gc.y),P*.5-5.)*bl*(.10+.16*step(P*.5-6.5,max(gc.x,gc.y))),hl=(L(o.y,.8)*(1.-smoothstep(hx,hx+540.,abs(o.x)))+L(o.x,.8))*.50*hr,ht=(L(o.y,5.)*L(abs(fract(o.x/20.+.5)-.5)*20.,.7)+L(o.x,5.)*L(abs(fract(o.y/20.+.5)-.5)*20.,.7))*.40*hr;
  vec3 A=cm(.55),c=A*(H+pl*.55+fi)+cm(.8)*ed*.6*(H*3.+.25)+mix(cm(.75),gm(.9),gd)*(hl+ht);
  float sy=abs(q.y-sc);c+=cm(.7)*(L(sy,1.)*.8+exp(-max(0.,sc<0.?q.y-sc:sc-q.y)*.0)*exp(-sy*.05)*.05)*sk;
  return vec4(c*wp*k,H*.3*k*wp);}`;
function grid(s) { const m = full(s, HOGAN, {k: 0, rt: [0, 0], wi: 0, hr: 0, gd: 0, sc: 900, sk: 0}, 'floor'); return {set(o) { m.on = o.k > .004; if (m.on) Object.assign(m.u, o); }}; }
const SEN = 式 + `
vec4 fx(vec2 p){vec2 q=p*vec2(hx,540.)-ce;float r=length(q),a=atan(q.y,q.x)/PI2+.5,o=0.,w=0.;for(int j=0;j<2;j++){float N=j==0?110.:260.,x=a*N,I=floor(x),h=hash(vec2(I,float(j)+sd)),h2=hash(vec2(I,float(j)+7.));if(h<.42)continue;float d=abs(fract(x)-.5-(h2-.5)*.6)*r*PI2/N,W=(j==0?1.5:.7)*(.4+r*.0011),u=r/(260.+420.*h2)+ph*(.7+.9*h2)+h*9.,ds=smoothstep(.10,.16,fract(u))*smoothstep(1.,.55,fract(u));o+=L(d,W)*ds*(j==0?1.:.75)*(.35+.65*h);}
  o*=smoothstep(r0,r0+130.,r);return vec4(mix(gm(.72),cm(.7),cy_)*o*k,o*k*.5);}`;
function rays(s, seed = 1) { const m = full(s, SEN, {k: 0, ce: [0, 0], ph: 0, r0: 240, sd: seed, cy_: 0}, 'floor'); return {set(o) { m.on = o.k > .004; if (m.on) Object.assign(m.u, o); }}; }
const SHOJUN = 式 + `
vec3 ret(vec2 q){vec2 q1=q+lag*.35,q2=q+lag*.75,q3=q+lag*1.2;vec3 c=vec3(0.);float r=length(q),a=atan(q.y,q.x),dr=step(fract(a/PI2+.25),ap);
  float me=.45+.45*sin(a*2.-1.1);c+=mix(cm(me),gm(me),gd)*L(r-176.,1.5)*dr;float t1=rp(a,72.)*r,t2=rp(a,12.)*r;c+=mix(cm(.6),gm(.75),gd)*(L(t1,.8)*step(163.,r)*step(r,171.)*.7+L(t2,1.4)*step(154.,r)*step(r,171.))*dr;
  vec2 qa=abs(q);qa=qa.x>qa.y?qa:qa.yx;c+=mix(cm(.9),gm(.95),gd)*(B(qa-vec2(180.,0.),vec2(5.,10.))-B(qa-vec2(181.,0.),vec2(2.,4.)))*dr;
  float th=mod(1.5708-a,PI2)/PI2*14.,I=floor(th),f=fract(th);c+=mix(cm(.75),gm(.95),step(4.5,I))*L(r-193.,3.2)*step(.07,f)*step(f,.93)*step(th,rc)*(.8+.6*lk)*dr+cm(.3)*L(r-193.,.8)*.5*dr;
  float r1=length(q1),a1=atan(q1.y,q1.x)-A1,m1=.5+.45*sin(a1*2.+.4);float s1=max(max(arc(a1,.3,.72,148.),arc(a1,2.35,.42,148.)),arc(a1,4.3,.66,148.));c+=mix(cm(m1),gm(m1),gd)*(L(r1-147.,4.6)*s1+L(r1-147.,7.5)*max(arc(a1,.95,.055,148.),arc(a1,3.72,.055,148.)))*dr;
  float a2=a1+A1-A2;c+=mix(cm(.7),mix(cm(.8),gm(.8),.0),gd)*L(r1-129.,2.6)*step(.45,fract(a2*54./PI2))*dr;
  float r2=length(q2),a3=atan(q2.y,q2.x)-A3,rc_=92.+op*22.,m3=.42+.5*sin(a3*2.+2.),pl=max(max(arc(a3,0.,.60-.13*op,rc_),arc(a3,1.5708,.60-.13*op,rc_)),max(arc(a3,3.1416,.60-.13*op,rc_),arc(a3,-1.5708,.60-.13*op,rc_)));
  float nt=max(L(rp(a3,4.)*r2,5.),0.)*step(r2,rc_-4.),bd=L(r2-rc_,11.)*pl*(1.-nt),ie=L(r2-rc_,8.)*max(max(arc(a3,0.,.56-.13*op,rc_),arc(a3,1.5708,.56-.13*op,rc_)),max(arc(a3,3.1416,.56-.13*op,rc_),arc(a3,-1.5708,.56-.13*op,rc_)))*(1.-L(rp(a3,4.)*r2,8.)*step(r2,rc_-1.));
  c+=mix(cm(m3*.55),gm(m3*.8),gd)*bd*.9+mix(cm(.9),gm(1.),gd)*(bd-ie)*.55*bd+mix(cm(.8),gm(.9),gd)*L(r2-rc_+9.,6.)*bd*.0;
  float r3=length(q3),a4=atan(q3.y,q3.x);c+=cm(.8)*L(r3-66.,1.1)*dr+cm(.55)*L(rp(a4,36.)*r3,.8)*step(58.,r3)*step(r3,64.)*dr;
  float ax=qa.x,ay=qa.y;c+=mix(cm(.95),cm(.95),gd)*(L(ay,.9)*step(20.+op*26.,ax)*step(ax,158.)+L(ay,2.4)*step(116.,ax)*step(ax,140.)*.9)*dr+mix(cm(1.),gm(1.),gd)*(L(r-5.,1.)+clamp(2.-r,0.,1.));
  vec2 b=vec2(38.+op*20.)-abs(q);float br=max(B(b-vec2(8.,1.),vec2(8.,1.5)),B(b-vec2(1.,8.),vec2(1.5,8.)));c+=mix(cm(.9),gm(1.),gd)*br*lk_;return c;}
vec4 fx(vec2 p){vec2 q=p*hf/sc;float r=length(q);if(r>215.)return vec4(0.);vec3 c;if(ca>.2){vec3 x=ret(q+vec2(ca,ca*.25)),y=ret(q-vec2(ca,ca*.25)),z=ret(q);c=vec3(max(z.r,max(x.r,x.b)),z.g,max(z.b,max(y.b,y.r)));c.g=max(c.g,y.g*.6);}else c=ret(q);
  float l=max(c.r,max(c.g,c.b));c=mix(c,vec3(l*1.25),wh);c*=1.+hot;float dk=smoothstep(205.,150.,r)*.42;return vec4(c,clamp(max(dk,l*.9),0.,1.))*k;}`;
function reticle(s, layer = 'front') { const m = s.quad({size: 10, layer, frag: SHOJUN, u: {hf: [220, 220], sc: 1, k: 0, lag: [0, 0], ap: 1, A1: 0, A2: 0, A3: 0, op: 1, gd: 0, rc: 0, lk: 0, lk_: 0, ca: 0, wh: 0, hot: 0}});
  return {set({at, sc = 1, k = 1, ...o}) { m.on = k > .004; if (!m.on) return; const h = 218 * sc; m.set(at[0], at[1], h * 2, h * 2); Object.assign(m.u, {hf: [h, h], sc, k, ...o}); }}; }
const SHIRUSHI = 式 + `
vec4 fx(vec2 p){vec2 q=p*110.,b=vec2(54.+44.*op)-abs(q-vec2(0.,-4.));vec3 A=mix(cm(.85),gm(.95),gd);float br=max(B(b-vec2(11.,1.5),vec2(11.,1.9)),B(b-vec2(1.5,11.),vec2(1.9,11.))),dt=max(L(abs(q.y+4.)-54.-44.*op,.7)*step(.5,fract(q.x/8.)),L(abs(q.x)-54.-44.*op,.7)*step(.5,fract(q.y/8.)))*step(max(abs(q.x),abs(q.y+4.)),55.+44.*op)*.35;
  float x=ng*max(L((q.x-(q.y+4.))*.7071,1.3),0.)*step(max(abs(q.x),abs(q.y+4.)),50.);return vec4(A*(br+dt+x*.7),br*.9)*k;}`;
function mark(s) { const m = s.quad({size: 220, layer: 'front', frag: SHIRUSHI, u: {k: 0, op: 1, gd: 0, ng: 0}}); return {set({at, k = 1, z = 1, ...o}) { m.on = k > .004; if (m.on) { m.set(at[0], at[1], 220 * z, 220 * z); Object.assign(m.u, {k, ...o}); } }}; }
const DAN = 式 + `
vec4 fx(vec2 p){vec2 q=p*hf;float a=abs(q.y),X=q.x+(a-g)*.55*gd,yo=a-g-op,h=len*.5,ins=step(abs(X),h),wi=step(X/len+.5,dr);if(yo>th+12.||abs(X)>h+2.)return vec4(0.);vec3 c=vec3(0.);float body=0.;
  if(gd>.5){vec2 bp=vec2(X,yo-th*.5);float b=B(bp,vec2(h-3.,th*.5)),fr=b-B(bp,vec2(h-4.3,th*.5-1.2)),in_=B(bp,vec2(h-6.4,th*.5-3.2)),m=smoothstep(-h,h,X);body=b;
    c+=gm(.34+.62*m)*in_*(.10+.90*f)+gm(1.)*in_*L(yo-4.4,1.1)*f*.6+gm(.90+.1*f)*fr*(.92+.08*f);
    float ru=yo-th-7.;c+=gm(.75)*(L(ru,.9)*step(0.,X)*step(X,h-3.)*.8+B(vec2(X-h+6.,ru),vec2(3.,2.2))*1.1)*(.70+.30*f);c+=gm(.8)*L(yo+5.,.7)*ins*(.45+.30*f);}
  else{float s1=abs(fract((q.x-h)/9.+.5)-.5)*9.,s5=abs(X-h+1.);c+=cm(.85)*L(yo,1.2)*ins+cm(.6)*(L(s1,.7)*step(0.,yo)*step(yo,5.)*.7+L(s5,1.3)*step(0.,yo)*step(yo,12.)*1.3)*ins+cm(.6)*L(yo-12.,.9)*step(.5,fract(X/18.))*ins*.8;}
  float Xc=(q.x+a*.55-fw)/44.,u=fract(Xc),ar=step(.80,u)*smoothstep(g-3.,g-4.5,a)*smoothstep(3.,4.5,a)*ins;c+=gm(1.)*ar*ch*gd;
  c*=wi;float l=max(c.r,max(c.g,c.b));c=mix(c,vec3(l*1.25),clamp(fl,0.,1.))*(1.+fl*.5);float dk=ins*wi*step(yo,th+4.)*.62;return vec4(c,clamp(max(dk,max(body*(.6+.4*f)*wi,l)*.94),0.,1.))*k;}`;
function dan(s, {gold = 1} = {}) { const m = s.quad({size: 10, layer: 'front', frag: DAN, u: {hf: [1, 1], len: 60, g: 12, th: 8, op: 0, f: 0, fl: 0, dr: 1, ch: 0, fw: 0, gd: gold, k: 0}});
  return {set({at, rot, z = 1, len, g, th, op = 0, k = 1, ...o}) { m.on = k > .004; if (!m.on) return; const y = g + op + th + 12, x = len / 2 + (gold ? y * .55 : 0) + 6; m.set(at[0], at[1], x * 2 * z, y * 2 * z, rot); Object.assign(m.u, {hf: [x, y], len, g, th, op, k, ...o}); }}; }
const rail = s => s.ribbon({max: 900, min: 2.2, layer: 'front', u: {}, frag: 式 + `
vec4 fx(vec2 p){float y=abs(p.y),x=p.x*24.-t*col.a*20.,f=fract(x);float ln=smoothstep(.62,.34,y),pu=step(.72,f)*step(f,.98)*smoothstep(1.,.8,y);vec3 A=mix(cm(.7),gm(.85),col.r);return vec4((A*ln*.75+mix(A*1.3,vec3(1.),col.g)*pu*.9)*col.b,(ln*.6+pu*.4)*col.b);}`});
const shot = (s, max = 400) => s.ribbon({max, layer: 'front', u: {len: 10}, frag: 式 + `
vec4 fx(vec2 p){float y=p.y,a=abs(y),x=p.x*len,sd=y<0.?1.:-1.,X=x*.62-t*16.+sd*.25+a*.55,f=fract(X),I=floor(X);float co=smoothstep(.36,.30,a),gp=smoothstep(.40,.37,a)-co,pn=step(.10,f)*step(f,.40+.45*hash(vec2(I,sd)))*smoothstep(.40,.43,a)*smoothstep(.80,.76,a),ln=smoothstep(.90,.93,a)*smoothstep(1.,.97,a),l2=smoothstep(.40,.42,a)*smoothstep(.47,.45,a);
  vec3 A=mix(cm(.75),gm(.9),col.r),W=mix(vec3(.80,.97,1.),vec3(1.,.985,.94),col.r);vec3 c=W*co*1.35+mix(A,vec3(1.),col.g)*(pn*.95+l2*.8+ln*.55);return vec4(c,max(co,max(pn*.95,(1.-smoothstep(.94,1.,a))*.55)))*col.b;}`});
const HARETSU = 式 + `
vec4 fx(vec2 p){vec2 q=pol(p*560.,0.);float r=length(q),a=atan(q.y,q.x),fw=.5+.5*cos(a);vec3 c=vec3(0.);float al=0.;
  float r2=300.+240.*e1,r1=70.+230.*e1;{float N=190.,x=(a/PI2+.5)*N,I=floor(x),h=hash(vec2(I,3.)),h2=hash(vec2(I,9.)),d=abs(fract(x)-.5)*r*PI2/N,o=L(d,(.5+1.5*h)*(.3+r*.0022))*step(.30,h)*step(r1+110.*h2,r)*step(r,r2-90.*h*h2)*(.55+.45*h2);c+=gm(.45+.5*h2)*o*ld;al=max(al,step(r,r2)*smoothstep(0.,.25,ld)*.72*bk);}
  vec2 q1=q-vec2(46.*e1,0.);float s1=length(q1),b1=atan(q1.y,q1.x),R1=70.+260.*e1,w1=15.*(1.-e1)+5.5,sg=1.-max(max(L(dA(b1,1.15)*s1,16.),L(dA(b1,-1.05)*s1,16.)),max(L(dA(b1,2.9)*s1,16.),L(dA(b1,-2.6)*s1,9.)));
  {float dd=w1-abs(s1-R1),bn=clamp(dd+.5,0.,1.),fr=bn-clamp(dd-.9,0.,1.),in_=clamp(dd-2.6,0.,1.),ma=.38+.60*pow(.5+.5*sin(b1*2.+1.2),1.4),ti=s1-R1+w1+5.;
    c+=mix(gm(ma)*in_+gm(1.)*fr*.95,vec3(1.,.98,.92)*bn,wt)*sg*rk;c+=gm(.75)*(L(rp(b1,96.)*s1,.8)*step(-8.,ti)*step(ti,0.)*.7+L(rp(b1,16.)*s1,1.4)*step(-16.,ti)*step(ti,0.))*sg*rk;c+=gm(.6)*L(s1-R1*.78,1.)*rk*.8;}float R3=R1*1.28,b3=rp(b1+.4,6.);c+=gm(.45+.5*sin(b1*3.)*sin(b1*3.))*L(s1-R3,2.8)*step(b3,.33)*rk+gm(1.)*L(s1-R3,5.5)*step(abs(b3-.30),.022)*rk;c+=cm(.75)*L(s1-R1*.60,2.6)*step(rp(b1+.2,5.),.42)*rk*smoothstep(.1,.3,e1);
  for(int j=0;j<2;j++){float N=j==0?22.:34.,x=(a/PI2+.5)*N,I=floor(x),h=hash(vec2(I,float(j)*5.+1.)),f=abs(fract(x)-.5)*2.,len=(j==0?330.:215.)*(.34+.80*h*h)*(.62+1.0*fw*fw)*sp,o=step(r,len*(1.-f));c=mix(c,j==0?mix(gm(.95),vec3(1.),wt*.6):vec3(1.,.99,.95),o);al=max(al,o);}
  float co=clamp((66.*sp-r)*.5,0.,1.);c=mix(c,vec3(1.),co);al=max(al,max(co,min(1.,max(c.r,c.b))));return vec4(c,al)*k;}`;
function burst(s) { const m = s.quad({size: 1120, layer: 'front', frag: HARETSU, u: {k: 0, e1: 0, ld: 0, bk: 0, rk: 0, wt: 0, sp: 0}}); return {set({at, rot, k = 1, ...o}) { m.on = k > .004; if (m.on) { m.set(at[0], at[1], 1120, 1120, rot); Object.assign(m.u, {k, ...o}); } }}; }
const bits = (s, n, seed, make, layer = 'front') => s.particles(n, seed * 41 + 3, make, {layer, frag: 式 + `
vec4 fx(vec2 p){vec2 b=vec2(.92,.92*col.g);float d=max(abs(p.x)-b.x,abs(p.y)-b.y);if(d>0.)return vec4(0.);float e=step(-.24*min(1.,col.g*2.),d);vec3 A=mix(cm(.8),gm(.9),col.r);return vec4(mix(A*(.45+.65*e),vec3(1.),col.b),.8)*gain;}`});
function glitch(s) { const m = s.warp({at: [W / 2, H / 2], size: 10, u: {k: 0, f: 0, cy: 0}, frag: `vec4 fx(vec2 p){float y=p.y*540.,b=floor(y/27.),b2=floor(y/81.),h=hash(vec2(b,f)),h2=hash(vec2(b2,f+3.));float w=exp(-abs(y-cy)*.0042);return vec4(((h-.5)*step(.66,h2)*2.+(h2-.5)*step(.8,h))*k*w,0.,0.,0.);}`}); m.set(MW / 2, H / 2, MW, H); return {set(k, f, cy) { m.on = k > .3; if (m.on) { m.u.k = k; m.u.f = f; m.u.cy = (H / 2 - cy) * 1080 / H; } }}; }

return { 式, hud, grid, rays, reticle, mark, dan, rail, shot, burst, bits, glitch };
};
