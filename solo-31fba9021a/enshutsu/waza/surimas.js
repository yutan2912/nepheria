// 試す/enshutsu/utsusu.mjs が、VFX支部の「スーリマス」から作った。ここは直さない
export default (yobu) => {
const {THREE, CELL, seg, mix, smooth, easeIn, easeOut, blast, rng, clamp, ground, cellPx, foe, charge, poolAt, real, inner, onBoard} = yobu("舞台");
const {PAL} = yobu("色");
const 雷 = yobu("部品_雷");
const 光 = yobu("部品_光");
const 水 = yobu("部品_水");
const {sigil, seal} = yobu("部品_陣");
const {mark} = yobu("部品_印");
const {sin, cos, exp, max, min, abs, hypot, atan2, floor, PI} = Math, TAU = PI * 2;
const FIRE = 1.70, HIT = 1.79, RUN = 2.34, BOOM = 2.84, MARK = 3.30;
const info = {sec: 4.6, stops: [[FIRE + .02, .033], [HIT + .062, .133], [BOOM + .05, .05]], HIT, HITS: [HIT, BOOM], SOLO: 3.7};        // SOLO つながる敵が居ない時の長さ(対象を撃つ所までで終わる)
const NB = 14, norm = v => { const l = hypot(...v); return v.map(x => x / l); };
/** 箱の並び [底の x,y,z, 軸の x,y,z, 向き, 半分の幅, 長さ, 半分の奥行, 遅れ(秒), 0 床から伸びる柱 / 1 その場でふくらむ立方体]。x 右、y 上、z 手前。親柱の高さは 1.3 ほど */
function shape(kind, seed, lean) {
  const r = rng(floor(seed * 7919) + kind * 131 + 5), q = (a, b) => a + (b - a) * r(), yw = q(.34, .98), out = [];
  const up = (dx = 0, dz = 0) => norm([dx + lean * .5, 1, dz]), side = k => [[-cos(yw), sin(yw)], [sin(yw), cos(yw)], [cos(yw), -sin(yw)], [-sin(yw), -cos(yw)]][k];   // 0 左手前 1 右手前 2 右奥 3 左奥
  const col = (x, z, a, w, L, d = 0, tw = 0, w2 = w * q(.84, 1.1)) => out.push([x, -.04, z, ...a, yw + tw, w, L, w2, d, 0]);
  const cube = (x, y, z, w, d, a = up(), tw = 0) => out.push([x, y, z, ...a, yw + tw, w, w * 2 * q(.86, 1.1), w, d, 1]);
  const by = (k, w0, w, L, d, a, slide = 0) => { const n = side(k), m = side((k + 1) % 4), e = w0 + w * .55; col(n[0] * e + m[0] * slide, n[1] * e + m[1] * slide, a, w, L, d); };
  const stud = (a, k, w0, y, w, d, slide = 0) => { const n = side(k), m = side((k + 1) % 4), e = w0 + w * .25; cube(a[0] / a[1] * y + n[0] * e + m[0] * slide, y, a[2] / a[1] * y + n[1] * e + m[1] * slide, w, d, a); };
  if (kind === 0) { const a = up(q(-.04, .06), 0); col(0, 0, a, .185, 1.32); by(0, .185, .125, .90, .03, a, .03); by(2, .185, .14, 1.08, .02, a, -.03); by(1, .185, .105, .56, .05, a, -.05); by(3, .185, .10, .72, .06, a); stud(a, 1, .185, .86, .070, .09, .05); stud(a, 0, .185, 1.06, .060, .11, -.04); cube(a[0] * 1.32 + .07, 1.33, -.04, .080, .10, a); }
  if (kind === 1) { const a = up(.40, .04), b = up(-.30, .10); col(-.12, 0, a, .165, 1.36); by(1, .06, .10, .60, .04, a); col(-.30, .05, b, .125, .62, .03, .2); col(.16, -.05, up(.12), .12, .48, .05, -.1); stud(a, 1, .165, .74, .085, .09); stud(a, 0, .165, .46, .070, .11); col(-.06, .26, up(-.05, .22), .085, .34, .06, .3); }
  if (kind === 2) { const a = norm([.20 + lean * .4, 1, .12]), b = norm([-.30, 1, .10]); cube(0, .27, 0, .30, 0, a); cube(.30, .24, .06, .19, .03, b, .25); cube(-.29, .36, .02, .16, .05, a); cube(.08, .62, -.06, .17, .06, a); cube(-.06, .70, .10, .095, .09, a); cube(.30, .50, -.05, .10, .10, b, .25); cube(-.16, .14, .30, .12, .07, up(.2, .1), .5); cube(-.38, .62, 0, .07, .12, a); }
  if (kind === 3) { const n = side(1), a = up(.03, 0); [1.18, .92, .68, .46, .27].forEach((L, i) => { const k = -.32 + i * .19; col(n[0] * k + .02 * i, n[1] * k * .6 - .06, a, .125 - .008 * i, L, .02 * i, 0); }); by(0, .02, .10, .52, .05, a, -.22); by(3, .10, .12, .82, .04, a, .1); stud(a, 0, .06, .80, .07, .10, -.26); cube(-.30, 1.10, -.14, .085, .10, a); }
  if (kind === 4) { const a = up(-.30, .03), b = up(.36, .06); col(-.07, -.05, a, .150, 1.22); col(.10, .03, b, .135, .94, .03, .25); col(.02, .20, up(.05, .16), .11, .46, .05, .1); by(0, .12, .085, .60, .06, a); stud(a, 0, .15, .84, .065, .10); stud(b, 1, .135, .58, .060, .11); col(.34, .10, up(.55, .1), .08, .40, .07, .4); }
  if (kind === 5) { const a = up(.05, 0); cube(0, .21, 0, .235, 0, a); cube(.05, .56, -.02, .180, .04, norm([.10 + lean * .3, 1, -.02]), .42); cube(.07, .84, -.02, .130, .07, norm([-.10 + lean * .3, 1, .05]), -.30); cube(.13, 1.05, -.02, .090, .10, norm([.16 + lean * .3, 1, 0]), .30); by(2, .20, .13, .74, .03, a); by(0, .22, .10, .42, .05, a, .06); cube(-.10, .52, .14, .075, .11, a, .2); }
  const m = NB - out.length; for (let i = 0; i < min(3, m); i++) { const az = q(.15, PI - .15) + (i === 2 ? PI : 0), R = q(.36, .56), w = q(.045, .095); cube(cos(az) * R, w * .55, sin(az) * R * .9, w, .04 + .03 * i, norm([q(-.4, .4), 1, q(-.2, .4)]), q(-.7, .7)); }     // 根元に転がる立方体
  return out;
}
const SALT = `
const vec3 RAY=vec3(0.,-.6,-.8),UPV=vec3(0.,.8,-.6),LT=vec3(-.521,.702,.486),L2=vec3(.60,-.08,.796);
float rise(float x){return 1.-exp(-x*16.)*(cos(x*22.)+.35*sin(x*22.));}                                          // 突き上がって、少し行き過ぎて止まる
vec2 vor(vec2 p){vec2 b=floor(p);float a=9.,c=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 e=b+vec2(i,j);float d=length(e+.12+.76*vec2(hash(e+3.1),hash(e+17.7))-p);if(d<a){c=a;a=d;}else c=min(c,d);}return vec2(a,c-a);}
vec4 one(vec2 P,float U,int row,float q,float er,float ch,float lum,float pl){
  vec3 o=vec3(P.x,0.,0.)+UPV*P.y-RAY*6.;float fl=-o.y/RAY.y,tb=1e5,te=0.,fk=-1.,fe=-1.,fi=0.,rw=float(row);vec3 Q=vec3(0.),D=vec3(0.),hb=vec3(1.),E1=vec3(1.,0.,0.),EA=vec3(0.,1.,0.),E2=vec3(0.,0.,1.);float rim=0.;
  for(int i=0;i<${NB};i++){vec4 A=texelFetch(map,ivec2(i*3,row),0);if(A.w<-.5)break;if(q<=A.w)continue;vec4 B=texelFetch(map,ivec2(i*3+1,row),0),C=texelFetch(map,ivec2(i*3+2,row),0);
    float g=rise(q-A.w);vec3 a=B.xyz,h=vec3(C.x,C.y*.5*g,C.z),c=A.xyz+a*h.y;if(C.w>.5){h=vec3(C.x,C.y*.5,C.z)*max(g,.02);c=A.xyz;}
    vec3 w=o-c,pp=w-RAY*dot(w,RAY);if(dot(pp,pp)>dot(h,h))continue;
    vec3 e1=normalize(cross(a,vec3(sin(B.w),0.,cos(B.w)))),e2=cross(a,e1),p=vec3(dot(w,e1),dot(w,a),dot(w,e2)),d=vec3(dot(RAY,e1),dot(RAY,a),dot(RAY,e2)),m=1./d,k=abs(m)*h,l=-m*p-k,r=-m*p+k;
    float t0=max(l.x,max(l.y,l.z)),t1=min(r.x,min(r.y,r.z));if(t0>=t1||t0>fl||t0>=tb)continue;vec3 H=p+d*t0;
    if(er>0.){vec3 cl=floor((H+d*.004)/.088+float(i)*3.7+.31);float hy=clamp((o.y+RAY.y*t0)/1.30,0.,1.),th=er*1.62-(.50*(1.-hy)+.50*hash(cl.xy+cl.z*7.3+rw*13.));if(th>0.)continue;rim=smoothstep(-.16,0.,th);}      // 上から、小さい立方体に割れて抜ける
    tb=t0;te=min(t1,fl);Q=H;D=d;hb=h;E1=e1;EA=a;E2=e2;fi=float(i);fk=t0==l.x?0.:t0==l.y?1.:2.;fe=t1>=fl?-1.:t1==r.x?0.:t1==r.y?1.:2.;}
  vec3 gp=o+RAY*fl;vec2 G=gp.xz;float gr=length(G*vec2(1.,1.12)),gn=noise(G*6.+rw*3.1),grow=smoothstep(0.,.10,q)*(1.-smoothstep(.55,1.,er));
  float shd=smoothstep(.86,.12,length((G-vec2(.13,-.10))*vec2(1.,1.25))+(gn-.5)*.12)*.62*grow;vec2 vv=vor(G*4.6+rw*5.3+(vec2(noise(G*9.),noise(G*9.+7.))-.5)*.5);
  float ck=smoothstep(.075,.015,vv.y)*smoothstep(.80,.28,gr+(gn-.5)*.5)*grow,pw=smoothstep(.42,.62,noise(G*8.+rw)*.45+noise(G*23.+rw)*.35+noise(G*61.)*.20+.34*(.64-gr))*smoothstep(.88,.42,gr+(gn-.5)*.36)*smoothstep(.02,.26,q)*(1.-er*.8);
  vec4 gd=vec4(vec3(.003,.008,.018)*ck,max(shd,ck*.8));vec3 pc=(mix(vec3(.30,.36,.42),vec3(.97,.98,.97),noise(G*70.)*.6+.35*noise(G*17.))*lum+vec3(1.,.80,.46)*pl*.35);gd.rgb=mix(gd.rgb,pc,pw*.92);gd.a=max(gd.a,pw*.92);
  vec3 fire=mix(vec3(1.,.66,.16),vec3(1.,.95,.80),smoothstep(.5,1.3,ch));gd.rgb+=fire*ch*(ck*.75*smoothstep(.85,.25,gr)+exp(-gr*gr*9.)*.30*grow);
  if(fk<0.)return gd;
  vec3 x=o+RAY*tb,n=(fk<.5?-sign(D.x)*E1:fk<1.5?-sign(D.y)*EA:-sign(D.z)*E2);vec2 u=fk<.5?Q.zy:fk<1.5?Q.xz:Q.xy,hu=fk<.5?hb.zy:fk<1.5?hb.xz:hb.xy;vec3 au=fk<.5?E2:E1,av=fk<1.5&&fk>.5?E2:EA;
  vec2 dd=hu-abs(u);float e=min(dd.x,dd.y);vec3 mw=dd.x<dd.y?sign(u.x)*au:sign(u.y)*av;float al=dd.x<dd.y?u.y:u.x,sm=min(hu.x,hu.y),big=smoothstep(.05,.11,sm),hy=clamp(x.y/1.25,0.,1.),sd_=fk>.5&&fk<1.5?0.:1.;
  float gnn=noise(u*46.+fi*7.+rw)*.55+noise(u*118.+fi)*.45,k0=clamp(dot(n,LT)*.84+.27,0.,1.),k=k0*(.68+.36*smoothstep(0.,.9,x.y))*(.92+.18*gnn);
  float thk=te-tb,tr=exp(-thk*3.2);vec3 Mq=Q+D*thk*.42;float vl=smoothstep(.40,.74,noise(Mq.xy*vec2(9.,5.)+fi*7.)*.5+noise(Mq.zy*vec2(15.,8.)+fi*3.+rw)*.5),cv=smoothstep(.030,.004,abs(fract(dot(Mq,vec3(3.1,1.7,2.3))+fi*.37)-.5)*.5)*step(.5,noise(Mq.xy*6.+fi));
  vec3 de=hb-abs(Q+D*thk);float be=fe<0.?9.:fe<.5?min(de.y,de.z):fe<1.5?min(de.x,de.z):min(de.x,de.y),bl=smoothstep(2.4,.5,be*U);
  vec3 c=mix(mix(vec3(.165,.225,.315),vec3(.52,.59,.66),smoothstep(0.,.50,k)),vec3(1.03,1.01,.975),smoothstep(.36,.90,k));
  c=mix(c,c*1.18+vec3(.10,.115,.12),vl*.55)+vec3(.30,.36,.38)*cv*.5+vec3(.34,.44,.50)*bl*(.70-.45*k0)+vec3(.24,.31,.34)*tr*(1.-.7*k0);
  float st=clamp(sm*.30,.016,.060),lv=floor(e/st),fr=(e/st-lv)*st*U,ho=step(.40,hash(vec2(fi*3.1+fk,rw)))*big*step(.5,lv)*step(lv,2.5)*smoothstep(.34,.50,noise(u*4.6+fi*4.1+rw*2.7)),ws=clamp(dot(-mw,LT)*.75+.45,0.,1.);
  c=mix(c,mix(vec3(.24,.31,.40),vec3(1.04,1.02,.98),ws)*(.60+.55*k0),ho*smoothstep(2.4,.8,fr)*.55)*(1.-.05*min(lv,2.)*ho);
  float le=smoothstep(.30,.86,dot(normalize(n+mw),LT)),wl=mix(1.0,2.9,noise(vec2(al*11.+fi*5.,rw)))*(.6+.6*le),ln=smoothstep(wl+.9,wl-.4,e*U);c=mix(c,vec3(1.10,1.07,1.),ln*step(.34,noise(vec2(al*7.+fi*9.,rw+3.))+.5*le)*mix(.12,.95,le)+smoothstep(1.7,.4,e*U)*.12);
  float gl=step(.988,hash(floor(u*150.)+fi*3.+rw))*step(.5,fract(hash(floor(u*150.)+9.)+t*1.4));c+=vec3(1.,.97,.9)*gl*k0*.7;   // 粉のきらめき
  float wet=(.25+.80*exp(-q*2.6))*(1.-er),rv=noise(vec2(u.x*30.+fi*9.+rw*3.,u.y*2.6+t*1.9))*.6+noise(vec2(u.x*62.+fi*5.,u.y*5.+t*3.4))*.4,run=smoothstep(.52,.66,rv+.08*(1.-hy))*wet*sd_;
  c=mix(c,c*vec3(.62,.84,.92),run*.8)+vec3(.80,.98,1.)*smoothstep(.026,.0,abs(rv+.08*(1.-hy)-.60))*wet*sd_*.50*(.35+k0);
  c=mix(c,vec3(1.,1.,.98)*(.60+.50*k0)*(.86+.26*gnn),(1.-sd_)*.60*smoothstep(.38,.58,noise(u*13.+fi)));       // 上の面に積もる粉
  c=c*lum+(1.-lum)*(vec3(.05,.13,.19)*(tr*1.1+bl*.8)+vec3(.13,.24,.31)*ln*.55);c+=vec3(1.,.82,.50)*pl*clamp(dot(n,L2)*.95+.10,0.,1.)*(.25+.75*exp(-x.y*1.5))*(.75+.5*vl)+vec3(1.,.90,.64)*pl*(ln*.35+tr*.25)*exp(-x.y*1.2);
  float jf=floor(t*15.)+rw,jg=(noise(vec2(Mq.y*8.+fi*3.,jf))-.5)*.16+(noise(vec2(Mq.y*22.,jf*3.+fi))-.5)*.07,cr=length(Mq.xz/max(min(hb.x,hb.z),.03)),lo=exp(-x.y*3.0),zb=exp(-abs(Mq.x+jg)*U*.30)*step(.07,hb.x)*step(hb.x*1.6,hb.y);
  c=mix(c,vec3(1.,.70,.20)*(.45+.85*k0),clamp(ch*(exp(-cr*cr*1.3)*.42+lo*.62),0.,.82));c+=ch*(vec3(1.,.94,.74)*zb*1.25+vec3(1.,.88,.56)*(lo*lo*.70+ln*.22+tr*.16));
  float hp=.075*noise(G*11.+rw*5.)+.050*noise(x.xz*37.),hw=smoothstep(hp+.022,hp-.022,x.y);c=mix(c,pc+fire*ch*.35,hw*.92);                         // 根元は、こぼれた粉に埋もれる
  if(er>0.){vec3 cf=abs(fract(Q/.088+fi*3.7+.31)-.5);float cx=.5-(fk<.5?max(cf.y,cf.z):fk<1.5?max(cf.x,cf.z):max(cf.x,cf.y));c+=vec3(1.,.93,.76)*(smoothstep(.10,.01,cx)*smoothstep(0.,.10,er)*1.5+rim*1.6+smoothstep(0.,.08,er)*exp(-er*7.)*.6);}
  return vec4(c,1.);}
vec4 fx(vec2 p0){float q=cover;if(q<=0.)return vec4(0.);vec2 P=p0*.95;float px=max(abs(dFdx(P.x)),1e-5),U=1./px;P.y+=.62;int row=int(id+.5);
  return (one(P+vec2(-.375,-.125)*px,U,row,q,gain,col.r,col.g,col.b)+one(P+vec2(.125,-.375)*px,U,row,q,gain,col.r,col.g,col.b)+one(P+vec2(.375,.125)*px,U,row,q,gain,col.r,col.g,col.b)+one(P+vec2(-.125,.375)*px,U,row,q,gain,col.r,col.g,col.b))*.25*smoothstep(1.,.93,abs(p0.x));}`;
/** 塩の柱を並べる。list [{at 根元のpx, size 板のpx(親柱の高さは約 .55倍), kind 形 0〜5, T 生える, out 割れ始める, life 割れ切る秒, lean なびき, seed 0〜1, ch t=>中の電気, pl t=>下から照らされる強さ}]。lum(t) まとめて掛ける明るさ */
const salt = (s, list, {layer = 'floor', order, lum = () => 1} = {}) => {
  const data = new Float32Array(list.length * NB * 12).fill(-1); list.forEach((o, j) => shape(o.kind, o.seed, o.lean ?? 0).slice(0, NB).forEach((b, i) => data.set([b[0], b[1], b[2], b[10], b[3], b[4], b[5], b[6], b[7], b[8], b[9], b[11]], (j * NB + i) * 12)));
  const map = new THREE.DataTexture(data, NB * 3, list.length, THREE.RGBAFormat, THREE.FloatType); map.minFilter = map.magFilter = THREE.NearestFilter; map.needsUpdate = true;
  const m = s.particles(list.length, 1, (_, i) => { const o = list[i]; return t => { const q = t - o.T, er = clamp((t - o.out) / (o.life ?? .34)); if (q <= 0 || er >= 1) return null; return {x: o.at[0], y: o.at[1] - o.size * .3263, size: o.size, spin: 0, gain: er, cover: q, color: [o.ch(t), lum(t), o.pl ? o.pl(t) : 0], id: i}; }; }, {frag: SALT, layer, u: {map}});
  if (order) m.mesh.renderOrder = order; return m; };
const CUBE = `vec4 cb(vec2 p){float a=col.x+id*50.,b=id*31.+col.x*.63,z=id*17.;mat3 A=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a)),B=mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b)),Z=mat3(cos(z),sin(z),0.,-sin(z),cos(z),0.,0.,0.,1.),R=A*B*Z,I=transpose(R);
  vec3 h=vec3(.62,mix(.34,.62,fract(id*7.3)),mix(.30,.62,fract(id*13.7))),o=I*vec3(p,3.),d=I*vec3(0.,0.,-1.),m=1./d,k=abs(m)*h,l=-m*o-k,r=-m*o+k;float t0=max(l.x,max(l.y,l.z)),t1=min(r.x,min(r.y,r.z));if(t0>=t1)return vec4(0.);
  vec3 q=o+d*t0,n=t0==l.x?vec3(-sign(d.x),0.,0.):t0==l.y?vec3(0.,-sign(d.y),0.):vec3(0.,0.,-sign(d.z));vec3 w=R*n,e3=(h-abs(q))/1.;float e=t0==l.x?min(e3.y,e3.z):t0==l.y?min(e3.x,e3.z):min(e3.x,e3.y);
  float k0=clamp(dot(w,normalize(vec3(-.52,.70,.49)))*.85+.26,0.,1.);vec3 c=mix(mix(vec3(.09,.13,.20),vec3(.48,.55,.62),smoothstep(0.,.5,k0)),vec3(1.02,1.,.96),smoothstep(.45,.95,k0));c*=.88+.24*noise(q.xy*6.+q.z*5.+id*30.);
  c=mix(c,vec3(1.05,1.02,.96),smoothstep(.12,.03,e)*(.18+.70*k0));c*=1.-.14*step(.17,e)*step(e,.21);c+=vec3(1.,.62,.18)*col.y*(.35+k0);return vec4(c*col.z,1.);}
vec4 fx(vec2 p){float px=max(fwidth(p.x),1e-4);vec4 o=(cb(p+vec2(-.25,-.12)*px)+cb(p+vec2(.12,-.25)*px)+cb(p+vec2(.25,.12)*px)+cb(p+vec2(-.12,.25)*px))*.25;return o*cover;}`;
const GRAIN = `vec4 fx(vec2 p){vec2 q=rot(id*6.28+t*(id-.5)*5.)*p;float d=max(abs(q.x),abs(q.y)*(1.+1.2*fract(id*5.))),b=smoothstep(.56,.34,d),h=exp(-dot(p,p)*3.4)*.38;return vec4((mix(col,vec3(1.),.55)*b*1.25+col*h)*gain,b*min(1.,gain)*cover);}`;
const BEAD = `vec4 fx(vec2 p){float x=p.x*.5+.5,w=pow(x,1.2)*pow(max(1.-x,0.),.42)*2.3,e=abs(p.y)/max(w,.02);if(e>1.)discard;float b=1.-e*e,c=smoothstep(.6,.0,e)*smoothstep(.2,.9,x);vec3 q=col*b*(.4+.8*x)+vec3(1.)*c*.9;return vec4(q*gain,b*min(gain,1.)*.8);}`;
const HAZE = `vec4 fx(vec2 p){float r=length(p);if(r>1.)discard;float n=fbm(p*2.1+id*40.+vec2(0.,t*.5))*.65+noise(p*6.5+id*90.-t*.4)*.35,b=smoothstep(1.,.15,r+(n-.5)*.9);b*=smoothstep(cover*1.15-.35,cover*1.15+.05,n);float l=clamp(.42+.5*p.y+(n-.5)*1.3,0.,1.);return vec4(mix(col*.35,mix(col,vec3(1.),.55),l)*b*gain,b*gain*.72);}`;
const SEA = `vec3 sea(float k){return k<.5?mix(vec3(.004,.042,.120),vec3(.012,.20,.38),k*2.):mix(vec3(.012,.20,.38),vec3(.07,.66,.92),k*2.-1.);}`;
const TIDE = SEA + `
float st(float x,float y,float z){return noise(vec2(x,y)+z*17.3);}
float zig(float F,float k){float f=floor(t*22.)+k*7.;return (st(F/76.,f,sd+3.)-.5)*.95+(st(F/27.,f+3.,sd+4.)-.5)*.36+(st(F/9.,f+5.,sd+6.)-.5)*.13;}
vec4 fx(vec2 p){
  float X=(p.x*.5+.5)*L,Y=p.y*H,fl=t*V,dx=X-xc,R2=dx*dx+Y*Y,rr=max(R2,rc*rc+1.),kk=rc*rc/rr,F=dx*(1.+kk)+xc,S=Y*(1.-kk);if(pw<=0.)return vec4(0.);
  float past=max(F-xc,0.),b=hd-F,cc=F-tl,g=mix(.36,1.,smoothstep(0.,210.,F))*(1.+.32*(st((F-fl*.80)/250.,1.,sd)-.5)+.16*(st((F-fl*.95)/105.,3.,sd)-.5))*(1.+.42*exp(-pow((b-85.)/95.,2.)))*(1.+.16*smoothstep(120.,520.,past));
  float W=w*.5*g*pw,e=S/max(W,1.),ae=abs(e);if(b<-60.||ae>2.3)return vec4(0.);
  float th=asin(clamp(e,-1.,1.)),rl=th+F*.0050-t*12.,a1=st((F-fl*.86)/330.,rl*1.15,sd),a2=st((F-fl*.95)/230.,rl*2.9+a1*2.2,sd+2.),a3=st((F-fl)/165.,rl*6.7+a2*2.,sd+5.),a4=st((F-fl*1.04)/118.,rl*15.+a3*2.,sd+8.);
  float bd=.5+.5*cos(rl*3.+(a1-.5)*4.4),tk=smoothstep(.20,.66,bd*.70+a2*.44-.16*smoothstep(.65,0.,ae)),sl=(st((F-fl*.95)/230.,(rl+.16)*2.9+a1*2.2,sd+2.)-a2)*2.4+(st((F-fl)/165.,(rl+.07)*6.7+a2*2.,sd+5.)-a3)*1.2;
  float lit=clamp(.44+.40*e-sl*1.25-.26*ae*ae+(a2-.5)*.35,0.,1.),rg=1.-abs(2.*a3-1.),rf=1.-abs(2.*a4-1.);
  float foam=clamp(smoothstep(.72,1.02,rg*.55+rf*.32+a2*.26)*.95+smoothstep(.74,1.08,ae+(a2-.5)*.55)*.55+exp(-max(b,0.)/80.)*1.25+smoothstep(260.,600.,past)*.30,0.,1.);
  vec3 c=sea(lit)+vec3(.55,.95,1.)*pow(lit,8.)*.55;c=mix(c,mix(vec3(.16,.50,.68),vec3(.98,1.,1.),clamp(lit*1.45-.08,0.,1.)),foam*.90);
  float m=(S-(st(F/210.-t*8.,2.,sd+9.)-.5)*W*.36)/max(W,1.),ph=exp(-m*m*70.),pr=exp(-m*m*13.),pg=exp(-m*m*3.4),fil=smoothstep(.30,.72,a3*.50+a4*.50);
  vec3 fi=vec3(1.,.72,.22)*pr*(.32+1.05*fil)+vec3(.93,.47,.08)*pg*.40*(.35+fil)+vec3(1.,.97,.88)*ph*(1.05+1.25*fil)+sea(lit)*.30;
  c=mix(c,fi,(1.-tk)*clamp(pg*1.7,0.,1.)*(1.-.6*foam*step(b,150.)));c+=(vec3(.08,.56,.74)*pg*.34+vec3(1.,.80,.42)*pr*.30+vec3(1.,.97,.90)*ph*.55)*tk*(1.-foam*.5);
  for(int j=0;j<2;j++){float k=float(j),dz=abs(S-zig(F,k)*W*(.62+.30*k)),z=smoothstep(2.9-k,.7,dz)+exp(-dz/(10.-3.*k))*.42;c+=vec3(1.,.93,.70)*z*(1.35-.5*k)*smoothstep(20.,90.,F)*smoothstep(1.,.7,ae);}
  float R=sqrt(R2),an=atan(Y,dx),bo=noise(vec2(an*3.2+sd,R/46.-t*16.))*.55+noise(vec2(an*8.5-sd,R/21.-t*30.))*.45,sz=exp(-pow((R-rc*1.22)/(rc*.80),2.))*smoothstep(.62,-.70,dx/max(R,1.))*step(1.,rc);
  c=mix(c,mix(mix(vec3(.05,.52,.78),vec3(1.,.80,.36),smoothstep(.22,.50,bo)),vec3(1.40,1.38,1.30),smoothstep(.42,.70,bo)),clamp(sz*1.5,0.,1.));
  float body=smoothstep(1.07,.84,ae+(a2-.5)*.62+(a3-.5)*.32),spr=smoothstep(.58,.80,a3*.6+a4*.4)*smoothstep(2.1,.9,ae+(a1-.5)*.8)*(1.-body)*.85;
  float cap=smoothstep(-12.,24.,b-46.*ae*ae-(a2-.32)*130.-(a3-.5)*60.),tail=tl<=0.?1.:smoothstep(-30.,110.,cc-(a2-.3)*330.-(a3-.5)*150.),er=smoothstep(OV*.42,OV*.99,past),lo=smoothstep(er*1.25-.24,er*1.25+.02,a2*.42+a3*.34+a1*.24+.07*(1.-ae));
  float k=cap*tail*lo*smoothstep(-6.,26.,F);
  if(ov>0.){float mk=smoothstep(125.,40.,abs(dx))*smoothstep(.25,.95,foam*.9+bd*.25)*ov*.85;return vec4(mix(vec3(.12,.55,.75),vec3(.95,1.,1.),lit)*body,body)*k*mk;}
  return vec4((c*body+mix(vec3(.05,.48,.70),vec3(.88,1.,1.),a4*1.1)*spr)*k,(body*.98+spr*.8)*k);}`;
const WING = SEA + `vec4 fx(vec2 p){float x=p.x,en=max(abs(col.b),.02),sd=col.r*41.,ag=col.g,y=p.y*sign(col.b);
  float a1=noise(vec2(x*2.1+sd,y*1.3+sd)),a2=noise(vec2(x*4.2-sd,y*4.2+a1*2.4)),a3=noise(vec2(x*8.+sd,y*11.+a2*2.6)),a4=noise(vec2(x*15.-sd,y*26.+a3*2.4)),fg=noise(vec2(x*13.+sd,3.))*.5+noise(vec2(x*31.-sd,7.))*.5;
  float hd=smoothstep(0.,.16,x-(a3-.40)*.26-.05*y*y),tl=smoothstep(0.,.50*en,en-x+(a2-.5)*.10),lim=.98-.62*fg*fg-.25*(1.-smoothstep(0.,.5,x)),out_=smoothstep(lim,lim-.16,y),in_=smoothstep(-1.,-.10,y+(a2-.5)*1.1);
  float h=a2*.40+a3*.36+a1*.24,ho=ag*.92-.10+.16*(1.-in_),k=smoothstep(ho,ho+.10,h)*out_*in_*hd*tl;if(k<=.003)discard;
  float st=1.-abs(2.*a3-1.),sf=1.-abs(2.*a4-1.),foam=clamp(smoothstep(lim-.42,lim-.02,y+(a3-.5)*.40)*.95+smoothstep(.66,.98,st*.55+sf*.45)*.70+smoothstep(.20,.02,x)*.7+smoothstep(.10,.0,h-ho)*.35,0.,1.),lit=clamp(.38+.34*y+(a2-.5)*1.15+.30*(a3-.5),0.,1.);
  vec3 c=sea(lit)+vec3(.45,.92,1.)*pow(lit,6.)*.5;c=mix(c,mix(vec3(.24,.60,.78),vec3(1.),clamp(lit*1.35+.05,0.,1.)),foam*.92);c+=mix(vec3(1.,.66,.18),vec3(1.,.94,.76),st)*hot*smoothstep(.15,1.,x/en)*(.20+1.0*st*st*sf);
  float a=k*col.a*mix(.60,.96,foam);return vec4(c*a,a);}`;
const BOW = SEA + `vec4 fx(vec2 p){
  float u=p.x*BX,v=p.y*BY,sg=v<0.?-1.:1.,av=abs(v),wb=noise(vec2(av/95.-t*10.,sg*4.+sd))-.5,wc=noise(vec2(av/38.-t*17.,sg*9.+sd))-.5,P=Pw*(v<0.?1.:.80),f=u+n0-av*av/(2.*P)+wb*(8.+.20*av)+wc*(3.+.09*av),z=av/P,sl=sqrt(1.+z*z),d=f/sl,s=.5*av*sl+.5*P*log(z+sl),S=s/max(ext*(v<0.?1.:.80),1.),S1=clamp(S,0.,1.);
  if(S>1.3||d<-90.)return vec4(0.);
  float a1=noise(vec2(s/150.-t*11.,d/52.+sg*5.+sd)),a2=noise(vec2(s/84.-t*15.,d/20.+a1*2.2)),a3=noise(vec2(s/46.-t*21.,d/8.5+a2*2.2)),a4=noise(vec2(s/25.-t*28.,d/4.+a3*2.)),th=mix(38.,135.,S1),fg=a2*.55+a3*.45,ou=-(4.+80.*S1)*fg*fg*1.5;
  float body=smoothstep(ou-5.,ou+4.,d)*exp(-pow(max(d,0.)/th,1.5)*1.5),tip=smoothstep(1.05,.62,S+(a2-.5)*.6),h=a2*.38+a3*.36+a4*.26,cut_=.06+.46*S1+.26*clamp(d/th,0.,1.)+old*.70,k=body*tip*smoothstep(cut_-.16,cut_+.10,h+.28*exp(-abs(d)/13.)*(1.-old));
  float crest=exp(-abs(d-ou*.3)/(8.+10.*S1)),foam=clamp(crest*1.15+smoothstep(.54,.78,a3*.5+a4*.5)*.75,0.,1.),lit=clamp(.52+(a2-.5)*1.3+.3*(a3-.5)+.25*crest,0.,1.),ho=exp(-s/105.);
  vec3 c=mix(sea(lit),mix(vec3(.26,.70,.90),vec3(1.),lit),foam);c=mix(c,mix(vec3(1.,.74,.26),vec3(1.34,1.30,1.16),smoothstep(.28,.60,a2*.5+a3*.5)),ho*.85)*(1.+.45*crest);
  return vec4(c*k,k*mix(.55,.97,foam))*pw;}`;
const CROWN = SEA + `
vec4 wall(float h,float x,float yy,float bk){if(h<0.)return vec4(0.);float l=max(length(vec2(x,yy)),1.);vec2 d=vec2(x,yy)/l;
  float fg=noise(d*1.7+sd)*.44+noise(d*4.6+sd*2.)*.34+noise(d*11.+sd*3.)*.22,top=Hh*(.16+2.1*fg*fg*fg*2.1),z=h/max(top,1.);if(z>1.)return vec4(0.);
  float a2=noise(d*4.6+vec2(sd,h/130.-t*3.)),a3=noise(d*11.+vec2(h/95.-t*5.,sd+a2*1.5)),a4=noise(d*25.+vec2(sd+a3,h/60.-t*8.)),ho=old*1.15-.22+.30*z*z,k=smoothstep(ho,ho+.13,a2*.40+a3*.36+a4*.24)*smoothstep(1.,.84,z)*smoothstep(-1.,9.,h);
  float rim=smoothstep(.62,.95,z),foam=clamp(rim*.85+smoothstep(.54,.80,a3*.5+a4*.5)*.75+smoothstep(46.,0.,h)*.55,0.,1.),lit=clamp(.34+.46*z+(a2-.5)*1.2,0.,1.);
  vec3 c=mix(sea(lit),mix(vec3(.28,.72,.92),vec3(1.),lit),foam);c+=mix(vec3(1.,.66,.18),vec3(1.,.95,.78),a4)*hot*exp(-h/(Hh*.45))*(.25+1.1*a3*a3);float A=k*mix(.40,.95,foam);return vec4(c*A,A);}
vec4 fx(vec2 p){float x=p.x*QX,y=-p.y*QX+OY,ie=1./(.53*.53),A=ie-fl*fl,B=y*ie-R0*fl,C=x*x+y*y*ie-R0*R0,D=B*B-A*C;if(D<0.)return vec4(0.);float s=sqrt(D),h=half_<1.5?(-B-s)/A:(-B+s)/A,yy=(y+h)/.53;if(half_<1.5?yy>0.:yy<0.)return vec4(0.);
  return wall(h,x,yy,half_)*pw;}`;
const BLAST = `float n3(vec3 p){float i=floor(p.z),f=fract(p.z);f=f*f*(3.-2.*f);return mix(noise(p.xy+i*17.31),noise(p.xy+i*17.31+17.31),f);}
vec4 fx(vec2 p){vec2 q=vec2(p.x>0.?p.x*.80:p.x*1.5,p.y*(1.12+.25*step(p.y,0.)));float r=length(q);if(r>1.4||g<=0.)return vec4(0.);vec2 d=q/max(r,1e-3);
  float lb=n3(vec3(d*1.7,sd))*.55+n3(vec3(d*4.6,sd+4.))*.45,R=g*(.34+.74*lb),x=r/max(R,.02);vec2 s=q/(.30+.70*g),wp=vec2(n3(vec3(s*3.,sd+a*2.)),n3(vec3(s*3.+7.,sd+a*2.)))-.5;
  float f1=1.-abs(2.*n3(vec3(s*3.4+wp*1.7-d*a*1.6,sd+a*1.5))-1.),f2=1.-abs(2.*n3(vec3(s*8.6+wp*3.-d*a*3.,sd+3.+a*2.))-1.),f3=n3(vec3(s*21.-d*a*7.,sd+7.)),tb=f1*.50+f2*.32+f3*.18;
  float ht=1.02-x*.92+(tb-.62)*1.35-a*1.30,cr=smoothstep(.42,.20,f1*.6+f2*.4);                                   // 熱さ。高い所ほど白い。cr は暗い裂け目
  vec3 c=mix(vec3(.004,.035,.105),vec3(.02,.34,.58),smoothstep(-.62,-.22,ht));c=mix(c,vec3(.50,.93,1.),smoothstep(-.30,-.08,ht)*.75*f2);c=mix(c,vec3(.86,.50,.10),smoothstep(-.04,.14,ht));c=mix(c,vec3(1.,.74,.24),smoothstep(.10,.34,ht));c=mix(c,vec3(1.,.90,.62)*1.15,smoothstep(.30,.56,ht));c=mix(c,vec3(1.,.98,.92)*1.9,smoothstep(.54,.86,ht));
  c=mix(c,vec3(.03,.025,.05),cr*smoothstep(.75,.25,ht)*.80);float bd=smoothstep(1.02,.80,x+(tb-.6)*.55)*smoothstep(a*1.30-.30,a*1.30,tb+.12*x+.10);return vec4(c*bd,bd*.96)*k;}`;
const FRAMES = `vec2 pl(vec2 q,float h){vec3 c=vec3(0.,0.,5.),d=vec3(q,0.)-c;float k=(h-dot(nn,c))/dot(nn,d);vec3 X=c+d*k;return vec2(dot(X,uu),dot(X,vv));}
vec4 fx(vec2 p){vec2 q=p*2.3;vec3 o=vec3(0.);float al=0.;int S=int(clamp(blur*30.,1.,10.));
  for(int k=0;k<6;k++){float f=float(k),sz=.645*pow(.77,f)*open,h=.03+ext*(.05+.098*f)+fly*(.5+.9*f),sg=mod(f,2.)<.5?1.:-1.,w=1.+.17*f,a0=sg*turn*w+f*.44;vec2 g0=pl(q,h);float px=min(.05,max(length(dFdx(g0)),length(dFdy(g0)))),lw=.0105*(1.+.10*f),A=0.,B=0.,P=0.;
    for(int j=0;j<S;j++){vec2 g=rot(a0+sg*blur*w*((float(j)+.5)/float(S)-.5))*g0,b=abs(g);float m=max(b.x,b.y),d=m-sz,al_=(b.x>b.y?g.y:g.x)/sz;
      A+=smoothstep(lw+px,lw-px*.4,abs(d))+.62*smoothstep(lw*.45+px,lw*.45-px*.3,abs(d+sz*.105))+smoothstep(px,-px,max(abs(b.x-sz),abs(b.y-sz))-sz*.075)*1.2+.8*smoothstep(px*1.2,0.,abs(d+sz*.052)-sz*.024)*step(.72,fract(al_*5.5+.36));
      P+=smoothstep(px,-px,d)*smoothstep(-sz*.235-px,-sz*.235+px,d)*(.35+.65*smoothstep(-.6,.8,dot(normalize(g+1e-4),vec2(-.6,.8))));B+=exp(-abs(d)*(26.+10.*f));}
    A=min(A/float(S),1.25);B/=float(S);P/=float(S);float lt=base+1.25*exp(-pow((f-K)/.80,2.))+deep*smoothstep(2.,5.,f),ho=clamp(lt*.62-.25,0.,1.);
    vec3 cl=mix(vec3(1.,.66,.17),vec3(1.,.96,.84),ho);o=o*(1.-P*.34)+vec3(.05,.20,.27)*P*(.22+.55*lt);al=al+(1.-al)*P*.40;o+=(cl*A*(.75+.9*ho)+mix(vec3(1.,.52,.10),vec3(1.,.80,.42),ho)*B*.30)*lt;al=max(al,min(A*lt,1.)*.85);}
  return vec4(o,al)*fade;}`;
const POINT = `vec4 fx(vec2 p){float r=length(p),s=1.-g*.60;vec2 q=p/s,z=rot(turn*.5)*q;float x=smoothstep(.026,0.,abs(q.y)*(1.+3.*abs(q.x)))*pow(max(1.-abs(q.x),0.),2.4),a=atan(z.y,z.x);
  float pin=pow(.5+.5*cos(a*4.),18.)*exp(-r/s*8.5)*1.7,ry=pow(noise(vec2(a*4.+sd,sd+floor(t*20.))),3.)*exp(-r/s*7.)*1.3,c=exp(-r*r*mix(300.,560.,g)),h=exp(-pow((r/s-.17)/.035,2.))*(.35+.65*pow(.5+.5*cos(a*2.-turn*.7),3.));
  vec3 o=vec3(1.,.97,.88)*(c*6.+x*1.6+pin)+vec3(1.,.68,.20)*(ry+exp(-r*r*52.)*.62+h*.55*(1.-g))+vec3(.10,.70,.95)*exp(-r*r*12.)*.26;return vec4(o*k,clamp(c+x*.6+pin*.5,0.,.95)*k);}`;
const FEED = `vec4 fx(vec2 p){float x=p.x,sd=col.r*37.,y=p.y,n1=noise(vec2(x*4.5-t*8.+sd,y*1.3+sd)),n2=noise(vec2(x*10.-t*17.+sd,y*3.6+sd)),n3=noise(vec2(x*23.-t*36.+sd,y*8.)),yy=y+(n1-.5)*.75,e=abs(yy);
  float w=smoothstep(1.02,.55,e+(n2-.5)*.7),cr=smoothstep(.34,.02,e)*(.55+.9*n3),st=smoothstep(.50,.74,n2*.55+n3*.45),hd=smoothstep(0.,.07,col.g-x-(n2-.5)*.07),tl=smoothstep(0.,.16,x-col.b-(n2-.5)*.20);
  vec3 c=mix(mix(vec3(.01,.16,.28),vec3(.08,.62,.82),n1),vec3(.90,1.,1.),st)*w*.95;c=mix(c,mix(vec3(1.,.60,.14),vec3(1.,.96,.84),cr)*(1.+1.3*cr),clamp(cr*1.4,0.,1.));float k=hd*tl*col.a;return vec4(c*k,clamp(w*(.45+.5*st)+cr,0.,.96)*k);}`;
const COLLAR = SEA + `vec4 fx(vec2 p){float y=p.y,x=p.x/.46,r=length(vec2(x,y)),R=.24+.66*g,wd=.07+.27*g,u=(R-r)/wd,th=atan(y,x)-t*9.-u*.9;vec2 d=vec2(cos(th),sin(th));if(u<-.6||u>1.2)return vec4(0.);
  float n1=noise(d*.9+sd*9.),n2=noise(d*1.7+vec2(u*2.4,sd)),n3=noise(d*2.6+vec2(sd,u*6.5)),n4=noise(d*4.4+vec2(u*13.,sd)),bn=smoothstep(-.12,.10,u+(n2-.5)*.7)*smoothstep(1.,.25,u+(n1-.5)*.7),h=n2*.36+n3*.38+n4*.26,k=bn*smoothstep(a*.95-.06,a*.95+.16,h+.10*(1.-u)-.06),foam=clamp(smoothstep(.40,-.02,u)*.6+smoothstep(.50,.76,n3*.5+n4*.5)*.8,0.,1.);
  vec3 c=mix(sea(.25+.7*n2),vec3(.93,1.,1.),foam)+vec3(1.,.72,.26)*exp(-a*6.)*smoothstep(.1,.9,u)*.8;float A=k*mix(.35,.92,foam)*(x>0.?1.:.70)*smoothstep(1.,.88,max(abs(p.x),abs(p.y)));return vec4(c*A,A);}`;
const WAVE = CELL + SEA + `vec4 fx(vec2 p){vec2 g=cellAt()-O;float r=length(g),th=atan(g.y,g.x);vec2 d=g/max(r,1e-3);float n1=noise(d*2.1+sd),n2=noise(d*6.3+vec2(sd,r*.6-e*2.)),n3=noise(vec2(th*15.+sd,r*2.2-e*5.)),n4=noise(g*5.2+sd),R=e*Rm*(.78+.44*n1),wd=(.35+.95*e)*(.6+.8*n2),u=(R-r)/wd;
  float bn=smoothstep(-.06,.10,u+(n3-.5)*.34)*smoothstep(1.,.16,u),n5=noise(g*13.+sd),k=bn*smoothstep(a*1.05-.10,a*1.05,n2*.26+n3*.24+n4*.24+n5*.26+.14*(1.-u)),foam=clamp(smoothstep(.40,-.02,u)*.95+smoothstep(.56,.80,n4*.4+n5*.6)*.7,0.,1.),lit=clamp(.35+(n4-.5)*1.2+.4*(1.-u),0.,1.);
  vec3 c=mix(sea(lit),mix(vec3(.30,.66,.80),vec3(1.),lit),foam*.9);float A=k*mix(.42,.92,foam)*(1.-a*a);return vec4(c*A,A);}`;
const GLOW = CELL + `vec4 fx(vec2 p){vec2 g=cellAt()-O;float r=length(g)/Rm;if(r>1.)return vec4(0.);vec2 w=(vec2(noise(g*1.1+t*.7),noise(g*1.1+9.-t*.6))-.5)*1.5;float c1=1.-abs(2.*noise(g*1.7+w+t*.5)-1.),c2=1.-abs(2.*noise(g*3.4+w*1.6-t*.8)-1.),ca=pow(c1,5.)*.9+pow(c2,6.)*.55,f=exp(-r*r*4.2)*(1.-r*r);
  return vec4((mix(vec3(.03,.28,.52),vec3(1.,.70,.24),exp(-r*r*13.)*warm)*(.30+.95*ca)+vec3(1.,.96,.86)*exp(-r*r*40.)*warm*.6)*f*k,0.);}`;
const CRUST = `vec2 pt(vec2 c){return vec2(hash(c+3.1),hash(c*1.7+17.7))*.86+.07;}
vec4 fx(vec2 p){float X=p.x*LEN,Y=p.y*HW;if(X>hd)return vec4(0.);vec2 g=vec2(X,Y*1.55)/31.+vec2(3.7,1.3);g+=(vec2(noise(g*.62),noise(g*.62+9.))-.5)*1.7+(vec2(noise(g*2.3+4.),noise(g*2.3+13.))-.5)*.30;vec2 i=floor(g),f=fract(g),mg=vec2(0.),mr=vec2(0.);float md=9.,d1=9.;
  for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){vec2 c=vec2(a,b),r=c+pt(i+c)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=c;}}
  vec2 en=vec2(0.,1.);for(int b=-2;b<=2;b++)for(int a=-2;a<=2;a++){vec2 c=mg+vec2(a,b),r=c+pt(i+c)-f;if(dot(mr-r,mr-r)>1e-5){vec2 n=normalize(r-mr);float d=dot(.5*(mr+r),n);if(d<d1){d1=d;en=n;}}}
  vec2 id=i+mg,cp=(id+pt(id)+(g*0.-(vec2(noise(id*.62),noise(id*.62+9.))-.5)*1.7)-vec2(3.7,1.3))*31.;float h=hash(id+5.3),cy=abs(cp.y/1.55)/HW,ends=smoothstep(-20.,150.,cp.x)*smoothstep(LEN+20.,LEN-280.,cp.x),dens=smoothstep(1.02,.30,cy+(noise(cp/64.)-.5)*.6)*ends;
  float gone=smoothstep(0.,.30,er*1.5-.55*clamp(cp.x/LEN,0.,1.)-.45*h),on=step(h*.86+.04,dens)*(1.-gone),shr=gone*.45+(1.-smoothstep(.0,.35,dens-h*.86))*.10;if(on<=0.)return vec4(0.);
  float in_=smoothstep(shr,shr+.035,d1),rd=smoothstep(.05+.15*noise(vec2(X,Y)/19.+id),.03,d1-shr)*smoothstep(shr+.008,shr+.036,d1)*smoothstep(.22,.50,noise(vec2(X,Y*1.5)/15.+3.)),gr=noise(vec2(X,Y*1.5)/3.1)*.6+noise(vec2(X,Y*1.5)/7.)*.4,li=.5+.5*dot(en,normalize(vec2(.55,-.80)));
  vec3 pl=mix(vec3(.30,.38,.46),vec3(.86,.90,.92),smoothstep(.18,.92,gr*.75+h*.40+li*.12-.06)),rg=mix(vec3(.26,.34,.42),vec3(1.,.99,.95),smoothstep(.15,.80,li+(gr-.5)*.5));vec3 c=mix(pl,rg,rd)*lum;float a=mix(.16+.34*gr,.80,rd)*in_;
  float ck=exp(-max(d1-shr,0.)*34.),fil=noise(vec2(X/120.-t*.5,p.y*6.))*.65+noise(vec2(X/44.-t*.9,p.y*11.))*.35;vec3 hc=mix(vec3(.02,.42,.72),mix(vec3(1.,.58,.10),vec3(1.,.95,.80),clamp(heat*1.2-.55,0.,1.)),clamp(heat*2.2-.12,0.,1.));
  vec3 gl=hc*(ck*(.22+1.9*smoothstep(.36,.72,fil))+.12*dens*fil)*(.10+1.45*heat);
  float vis=smoothstep(0.,60.,hd-X);return vec4(c*a+gl,a)*vis*on;}`;
/** fn の中で作った物を、床の層の決まった順(order)に置く */
const under = (s, fn, order) => { const old = {particles: s.particles, quad: s.quad, ribbon: s.ribbon, decal: s.decal}, hook = f => (...a) => { const m = f(...a); m.mesh.renderOrder = order; return m; }; Object.assign(s, {particles: hook(old.particles), quad: hook(old.quad), ribbon: hook(old.ribbon), decal: hook(old.decal)}); fn(); Object.assign(s, old); };
/** fn の中で作った物の光を、まとめて k(t) 倍に沈める(後ろを隠す濃さはそのまま) */
const sink = (s, k, fn) => { const box = {value: 1}, old = {particles: s.particles, quad: s.quad, ribbon: s.ribbon, decal: s.decal, put: s.put}, fix = M => { M.fragmentShader = M.fragmentShader.replace('void main(){outColor=fx(', 'uniform float lum_;void main(){outColor=vec4(vec3(lum_),1.)*fx('); M.uniforms.lum_ = box; }, hook = f => (...a) => { const m = f(...a); fix(m.mesh.material); return m; };
  Object.assign(s, {particles: hook(old.particles), quad: hook(old.quad), ribbon: hook(old.ribbon), decal: hook(old.decal), put: (g, m, l) => { fix(m); return old.put(g, m, l); }}); const out = fn(); Object.assign(s, old); s.tick(t => { box.value = k(t); }); return out; };
const EX = .70, SAMPLE = [[9.5, 8.5], [10.5, 8.5], [10.5, 7.5], [11.5, 7.5], [11.5, 6.5], [12.5, 6.5], [12.5, 5.5], [13.5, 5.5], [13.5, 4.5]];
/**
 * 対象Cのマスから、つながった潮溜まり(斜めも隣)をたどって、D(と E、F)の立つマスまでの近道を探す。
 *  返り値 {found 本当の水を渡されたか, cells 描く水のマス, roads [{who, way 道(技の中のマス), board 同じ道(本当の盤のマス。見本では null), STEP, run 走り出す時刻, len 走る秒}]}
 *  place() に water を渡していない時は見本の道。つながる敵が居なければ roads は空で、対象を撃つ所までで終わる
 */
function chain(s) {
  const {C, D} = s.actor, road = (who, way, board) => { const STEP = way.length - 1, len = (BOOM - RUN) * clamp(STEP / 6, .42, 1); return {who, way, board, STEP, run: BOOM - len, len}; }, lake = poolAt(...C.cellAt, true, 160);
  if (!lake) { const way = SAMPLE.map(([u, v]) => [u + C.cellAt[0] - 9.5, v + C.cellAt[1] - 8.5]); return {found: false, cells: way, roads: foe('D') === null ? [] : [road(D, way, null)]}; }
  if (!lake.length) return {found: true, cells: [], roads: []};
  const key = ([u, v]) => floor(u) + ',' + floor(v), has = new Map(lake.map(c => [key(c), c])), cost = new Map([[key(lake[0]), 0]]), from = new Map(), open = [lake[0]];
  while (open.length) { open.sort((a, b) => cost.get(key(b)) - cost.get(key(a))); const p = open.pop(); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const n = has.get(key([p[0] + i, p[1] + j])), k = n && key(n), d = cost.get(key(p)) + (i && j ? 1.5 : 1); if (!n || !(i || j) || d >= (cost.get(k) ?? 1e9)) continue; cost.set(k, d); from.set(k, p); open.push(n); } }
  const roads = [], used = new Set();
  for (const n of ['D', 'E', 'F']) { if (!foe(n)) continue; const r = real(...foe(n)), end = lake.filter(c => max(abs(c[0] - r[0]), abs(c[1] - r[1])) < .8).sort((a, b) => cost.get(key(a)) - cost.get(key(b)))[0]; if (!end || !cost.get(key(end))) continue;
    const board = [end]; while (from.has(key(board[0]))) board.unshift(from.get(key(board[0]))); board.forEach(c => used.add(key(c))); board[0] = real(...C.cellAt); board[board.length - 1] = r; roads.push(road(s.actor[n], board.map(c => inner(...c)), board)); }
  return {found: true, cells: [...lake.filter(c => used.has(key(c))), ...lake.filter(c => !used.has(key(c)))].slice(0, 40), roads};
}
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(2.4, 8.5); C.cell(9.5, 8.5); D.cell(13.5, 4.5); B.cell(3.4, 13.3); for (const n of ['E', 'F']) if (foe(n)) s.actor[n]?.cell(...foe(n));
  const a0 = A.at.slice(), c0 = C.at.slice(), ang = atan2(c0[1] - a0[1], c0[0] - a0[0]), ux = cos(ang), uy = sin(ang), near = max(0, 420 - hypot(c0[0] - a0[0], c0[1] - a0[1])), line = (d, o = 0) => [a0[0] + ux * (d - near) - uy * o, a0[1] + uy * (d - near) + ux * o];        // 相手が近い時は、円盤ごと後ろへ下げる
  const DISC = 205, FOCUS = 306, focus = line(FOCUS), draw = t => 30 * smooth(seg(t, 1.24, 1.56)) * (t < FIRE ? 1 : exp(-(t - FIRE) * 20)) + (t > 1.40 && t < FIRE ? sin(t * 150) * 1.6 * seg(t, 1.40, 1.68) : 0);   // 引き絞り
  const pop = (T, k = 1, rest = .16) => t => { const q = t - T; return q < 0 ? 0 : k * (rest * exp(-q * .8) + 1.10 * exp(-q * 5.2)); };   // 生えた瞬間に電気が走り、残り火になる
  const S0 = .30, W0 = 1.3, W1 = 27, KW = Math.log(W1 / W0) / (FIRE - S0), turn = t => W0 * (exp(KW * (min(t, FIRE) - S0)) - 1) / KW + max(0, t - FIRE) * W1 * .8, speed = t => t < FIRE ? W0 * exp(KW * (t - S0)) : W1 * .8;
  const {found, cells, roads} = chain(s), puddle = () => 水.pool(s, {cells: cells.map(([u, v]) => [u, v, -3]), burst: 0, seed: 5}); if (found) { if (cells.length) onBoard(puddle); } else puddle();
  sink(s, t => mix(.30, .16, smooth(seg(t, 1.2, 1.6))) * (t < FIRE ? 1 : 1 + 1.6 * exp(-(t - FIRE) * 6)), () => sigil(s, {cell: () => A.cellAt, size: 5.6, emblem: '潮流', T0: .02, HIT: FIRE, T1: 2.36, power: .30, whirl: 16, gather: 0, curtain: 0, ripple: 0, amount: .7, hold: .12, seed: 2}));
  const SIZE = 430, tilt = 1.12, disc = t => line(DISC - draw(t));
  const quads = (() => { const q0 = s.quad, got = []; s.quad = o => { const m = q0(o); got.push(m); return m; }; under(s, () => seal(s, {at: disc, to: c0, away: 0, tilt, size: SIZE, emblem: '嵐芯', T0: S0, HIT: FIRE, T1: FIRE + .52, power: .42, layer: 'floor', seed: 3}), 4250); s.quad = q0; return got; })();
  for (const m of quads.slice(1)) { const M = m.mesh.material; M.fragmentShader = M.fragmentShader.replace('vec4 fx(vec2 p){return inked(plane(p));}', 'uniform float blur_;vec4 fx(vec2 p){vec2 q=plane(p);int n=int(clamp(blur_*44.,1.,8.));vec4 o=vec4(0.);for(int i=0;i<n;i++)o+=inked(rot(blur_*((float(i)+.5)/float(n)-.5))*q);return o/float(n);}'); M.uniforms.blur_ = {value: 0}; }
  const fed = t => smooth(seg(t, .98, 1.26)), wheel = t => mix(.26, 1.0, fed(t)) * mix(1, .74, smooth(seg(t, 1.46, 1.64)));
  s.tick(t => { const [aura, rope, word, rose, crest] = quads; rose.on = crest.on = false; if (!rope.on && !word.on) return; const w = turn(t), v = min(.5, speed(t) / 60 * .62), k = t < FIRE ? wheel(t) : 1; for (const [m, d] of [[rope, 1], [word, -1.3]]) { m.u.ang = d * w + .4; m.u.blur_ = v * abs(d); m.u.k *= k; } aura.u.k *= k * .8; });
  const e_ = tilt, nn = [cos(-ang) * sin(e_), sin(-ang) * sin(e_), cos(e_)], dl = hypot(nn[0] * nn[1], 1 - nn[1] ** 2, nn[2] * nn[1]), vv = [-nn[0] * nn[1] / dl, (1 - nn[1] ** 2) / dl, -nn[2] * nn[1] / dl], uu = [vv[1] * nn[2] - vv[2] * nn[1], vv[2] * nn[0] - vv[0] * nn[2], vv[0] * nn[1] - vv[1] * nn[0]];
  const fr = s.quad({size: SIZE * 2.3, layer: 'floor', frag: FRAMES, u: {nn, uu, vv, K: -3, base: 0, deep: 0, ext: 0, turn: 0, blur: 0, open: 0, fly: 0, fade: 0}}); fr.mesh.renderOrder = 4255;
  s.tick(t => { fr.on = t > S0 + .06 && t < FIRE + .13; if (!fr.on) return; const q = t - FIRE, [x, y] = disc(t), f = seg(q, 0, .13); fr.set(x, y, SIZE * 2.3); fr.u.open = easeOut(seg(t, S0 + .06, S0 + .44)); fr.u.turn = turn(t); fr.u.blur = min(.6, speed(t) / 60 * .62); fr.u.ext = .12 + .88 * smooth(seg(t, 1.12, 1.50)); fr.u.K = mix(-1.6, 5.4, seg(t, 1.10, 1.54)); fr.u.base = mix(.20, .34, fed(t)) * (q > 0 ? 3 : 1); fr.u.deep = .62 * smooth(seg(t, 1.36, 1.60)); fr.u.fly = .9 * blast(q, 14); fr.u.fade = 1 - f * f; });
  /** 円盤の面の点(半径1の座標と奥行き)を、画面の px にする */
  const onDisc = (x, y, h, t) => { const [X, Y, Z] = [0, 1, 2].map(i => nn[i] * h + uu[i] * x + vv[i] * y), k = 5 / (5 - Z) * SIZE / 2, c = disc(t); return [c[0] + X * k, c[1] - Y * k]; };
  const POST = [[.7, 5.15, .12, 350, 5, .31], [2.6, 4.45, .38, 390, 4, .77], [4.55, 4.5, .60, 420, 1, .12], [6.45, 5.25, .78, 460, 0, .52]];
  const post = POST.map(([u, v, T, size, kind, seed], i) => ({at: ground(u, v), u, v, size, kind, T, seed, lean: [.12, -.05, -.10, -.22][i], out: 1.00 + i * .035, life: .34, ch: t => pop(T, .85, .10)(t) + .62 * smooth(seg(t, .88 + i * .02, 1.04 + i * .03))}));
  salt(s, post, {order: 4200, lum: t => mix(1, .55, seg(t, .5, .9))});
  post.forEach((o, i) => { 光.shock(s, {cell: [o.u, o.v], T: o.T + .02, r: 1.5, h: 34, life: .5, pal: PAL.金, pal2: PAL.海, dust: [.66, .70, .74], thick: .26, warp: 5, seed: 40 + i}); });
  const feed = post.map((o, i) => { const tip = [o.at[0], o.at[1] - o.size * .34], th = [2.45, 1.9, 1.15, .55][i], rim = onDisc(cos(th), sin(th), 0, 0), up = [mix(tip[0], rim[0], .45), min(tip[1], rim[1]) - [70, 46, 26, 40][i]], bez = x => [0, 1].map(k => (1 - x) ** 2 * tip[k] + 2 * x * (1 - x) * up[k] + x * x * rim[k]);
    return {o, T: o.out - .06, th, at: (x, t) => { if (x < .58) return bez(x / .58); const z = (x - .58) / .42, r = max(0, 1 - z) ** .85; return onDisc(cos(th - 3.0 * z) * r, sin(th - 3.0 * z) * r, .55 * z, t); }}; });
  const fb = s.ribbon({max: 700, frag: FEED, layer: 'floor'}); fb.mesh.renderOrder = 4262;
  s.tick(t => { const list = []; feed.forEach((f, i) => { const q = t - f.T; if (q <= 0 || q > .52) return; const hd = 1.15 * easeIn(min(1, q / .24)) ** .7, tl = 1.1 * smooth(seg(q, .22, .50)); for (const [dw, sd, off] of [[1, i * .23 + .1, 0], [.55, i * .31 + .4, 9]]) { const p = Array.from({length: 40}, (_, j) => { const x = j / 39, a = f.at(x, t); return [a[0] + off * sin(x * 9 + i), a[1] + off * cos(x * 8 + i)]; }); list.push({p, w: x => (16 + 58 * sin(PI * min(1, x * .86)) ** 1.2) * dw, c: [sd, hd, tl - .05, .95]}); } }); fb.draw(list); });
  const ride = (n, seed, frag, big) => under(s, () => s.particles(n, seed, (r, i) => { const f = feed[i % 4], T = f.T + r() * .30, L = .20 + r() * .18, x0 = r() * .10, a = r() * TAU, d = 8 + r() * 46, z = big ? 6 + r() ** 2.4 * 26 : 2.6 + r() ** 3 * 8, w = (r() - .5) * 26, h = r(); return t => { const q = (t - T) / L; if (q <= 0 || q >= 1) return null; const e = mix(q * .35, 1, q ** 2.1), x = mix(x0, 1, e), p = f.at(x, t), k = (1 - e) ** .7, y0 = (1 - min(1, x / .4)) * h * f.o.size * .30;
    return {x: p[0] + cos(a + q * 4) * d * k, y: p[1] + sin(a + q * 4) * d * k + y0, size: z * (1.1 - .7 * e), spin: big ? 0 : undefined, stretch: big ? 0 : 1.2, color: big ? [a + w * q, .35 + .5 * q, 1] : i % 3 ? [.9, .96, 1] : PAL.金.mid, gain: 2 * min(1, q * 8), cover: min(1, q * 9) * (1 - q ** 6)}; }; }, {frag, layer: 'floor'}), 4270);
  ride(170, 21, CUBE, true); ride(420, 22, GRAIN, false);
  under(s, () => { 光.gather(s, {at: focus, T: 1.54, dur: .70, r: 330, n: 230, core: .12, swirl: 1.9, w: .95, warp: 16, k: .8, layer: 'floor', seed: 3}); 雷.ball(s, {t0: 1.12, t1: 1.60, at: t => line(FOCUS - draw(t)), r0: 70, r1: 12, arcs: 12, pull: 5, layer: 'floor', seed: 9}); }, 4275);
  const star = s.quad({at: focus, size: 560, frag: POINT, layer: 'floor', u: {k: 0, g: 0, sd: 3.1, turn: 0}}); star.mesh.renderOrder = 4280; s.tick(t => { star.on = t > 1.30 && t < FIRE; if (!star.on) return; star.set(...line(FOCUS - draw(t)), 560); star.u.k = smooth(seg(t, 1.30, 1.56)) * (1 + .35 * seg(t, 1.5, FIRE)); star.u.g = smooth(seg(t, 1.52, 1.69)); star.u.turn = turn(t); });
  const D0 = hypot(c0[0] - focus[0], c0[1] - focus[1]), OVER = 640, HOLD = .33, OUT = .29, w = 262, L = D0 + OVER, H = w * 1.12, END = FIRE + (HIT - FIRE) + HOLD + OUT;
  光.flash(s, {at: focus, T: FIRE, size: 460, life: .05, seed: 60});
  const beam = (layer, ov, order) => { const m = s.quad({at: [focus[0] + ux * L / 2, focus[1] + uy * L / 2], size: [L, H * 2], rot: ang, layer, frag: TIDE, u: {L, H, w, xc: D0, hd: 0, tl: 0, pw: 0, rc: 0, V: 4700, OV: OVER, ov, sd: 1.37}}); if (order) m.mesh.renderOrder = order;
    s.tick(t => { const q = t - HIT, f = t - FIRE; m.on = f >= 0 && t < END && !(ov && (q < 0 || q > .26)); if (!m.on) return; const x = seg(q, HOLD, HOLD + OUT);
      m.u.hd = q < 0 ? max(70, D0 * (f + .012) / (HIT - FIRE + .012)) : D0 + (OVER + 40) * (1 - exp(-(q + .010) * 15)); m.u.tl = x > 0 ? (L + 260) * x ** 1.25 : 0; m.u.pw = min(1, .62 + f * 9) * (1 + .20 * exp(-max(0, q) * 7) * (q > 0 ? 1 : 0)) * (1 - .30 * smooth(x)); m.u.rc = 60 * smooth(seg(q, -.012, .03)); if (ov) m.u.ov = 1 - smooth(seg(q, .09, .25)); }); return m; };
  beam('floor', 0, 4400); beam('front', 1);
  const out = line(FOCUS + D0 + 430);
  雷.bolt(s, {t0: FIRE + .01, from: focus, to: line(FOCUS + D0 + 60), size: 1.05, strikes: 2, rough: .045, branches: 6, hit: 0, layer: 'floor', seed: 7}); 雷.bolt(s, {t0: HIT + .03, from: line(FOCUS + 60), to: out, size: 1.15, strikes: 4, rough: .05, branches: 9, hit: 0, layer: 'floor', seed: 19});
  return finish(s, {A, B, C, D, a0, c0, ang, ux, uy, line, focus, pop, roads, D0, FOCUS, OVER, w, near});
}
function finish(s, {A, C, D, c0, ang, ux, uy, line, focus, pop, roads, D0, FOCUS, OVER, w, near}) {
  const lone = !roads.length, early = lone ? .90 : 0, runAt = (R, i) => R.run + R.len * (i / R.STEP) ** EX;        // lone つながる敵が居ない。early その時に後始末を早める秒。runAt 雷が道を伝う時刻(だんだん速く)
  /** 放り出される水の翼。arms [{a 向き, v 速さ, k 空気の重さ, d 出続ける秒, lag, w 太さ, b 出る間に振れる角, g 落ちる重さ, U 流れに押される速さ, L 寿命, sd, o 外側の向き ±1}] */
  const fling = (T, at, arms, {layer = 'floor', order, hot = 0} = {}) => { const m = s.ribbon({max: arms.length * 28, frag: WING, layer, u: {hot: 0}}); if (order) m.mesh.renderOrder = order; s.tick(t => { const q0 = t - T, list = []; m.u.hot = hot * exp(-max(0, q0) * 6); if (q0 > 0) for (const o of arms) { const q = q0 - o.lag; if (q <= 0 || q > o.L) continue; const te = min(q, o.d), j = q / o.L, k = o.k ?? 13, U = o.U ?? 0;
    const p = Array.from({length: 26}, (_, i) => { const e = te * i / 25, g = q - e, f = (1 - exp(-g * k)) / k, a = o.a + o.b * (e / o.d - .4); return [at[0] + (o.dx ?? 0) + cos(a) * o.v * f + ux * U * (g - f), at[1] + (o.dy ?? 0) + sin(a) * o.v * f + uy * U * (g - f) + .5 * o.g * g * g]; });
    list.push({p, uv: [0, te / o.d], w: x => o.w * (.40 + .75 * min(1, q * 10)) * (1 + .55 * j) * (.50 + .62 * sin(PI * min(1, x * .86 + .10))), c: [o.sd, j ** 1.2, te / o.d * (o.o ?? 1), 1 - j ** 4]}); } m.draw(list); }); return m; };
  const arc = (n, seed, f) => { const r = rng(seed); return Array.from({length: n}, (_, i) => ({lag: r() * .014, sd: r(), ...f(r, i / (n - 1 || 1), i)})); };
  /** 水の粒。小さくて数が多い。大きい粒はまれ */
  const beads = (T, at, n, seed, f, {layer = 'floor', order, life = 1} = {}) => { const m = s.particles(n, seed, r => { const {a, v, g = 1100, dx = 0, dy = 0, late = 0, U = 0} = f(r), L = (.20 + r() * .42) * life, z = 2.4 + r() ** 4 * 10, k = 7 + r() * 6, br = .5 + r() * .8, gold = r() < .15; return t => { const q = t - T - late, j = q / L; if (j <= 0 || j > 1) return null; const e = (1 - exp(-q * k)) / k; return {x: at[0] + dx + cos(a) * v * e + ux * U * (q - e), y: at[1] + dy + sin(a) * v * e + uy * U * (q - e) + .5 * g * q * q, size: z * 1.35, wide: z, stretch: .34, color: gold ? [1, .76, .30] : [.60, .92, 1], gain: br * (1 - j * j) * 1.3}; }; }, {frag: BEAD, layer}); if (order) m.mesh.renderOrder = order; return m; };
  const haze = (T, at, n, seed, f, order, life = 1) => { const m = s.particles(n, seed, r => { const {a, d, z, up = 0} = f(r), L = (.42 + r() * .40) * life, k = 8; return t => { const q = t - T, j = q / L; if (j <= 0 || j > 1) return null; const e = 1 - exp(-q * k); return {x: at[0] + cos(a) * d * e, y: at[1] + sin(a) * d * e - up * e + 40 * q * q, size: z * (.5 + .7 * e), spin: a + q * .5, color: [.34, .68, .84], gain: .60 * min(1, q * 20) * (1 - j) ** 1.3, cover: j}; }; }, {frag: HAZE, layer: 'floor'}); m.mesh.renderOrder = order; return m; };
  /** 飛び散る岩塩の粒 */
  const chips = (T, at, n, seed, f, {layer = 'floor', order, hot = .8, life = 1} = {}) => { const m = s.particles(n, seed, r => { const {a, v, g = 1300, dx = 0, dy = 0, floor: fy = 1e9} = f(r), L = (.36 + r() * .46) * life, z = 5 + r() ** 4 * 42, k = 5 + r() * 5, w = (r() - .5) * 26, f0 = r() * 6.28; return t => { const q = t - T, j = q / L; if (j <= 0 || j > 1) return null; const e = (1 - exp(-q * k)) / k; return {x: at[0] + dx + cos(a) * v * e, y: min(at[1] + dy + sin(a) * v * e + .5 * g * q * q, fy), size: z * (1 - .55 * j ** 3), spin: 0, color: [f0 + w * (1 - exp(-q * 3)) / 3 * 2, hot * exp(-q * 7), 1], gain: 1, cover: 1 - seg(j, .75, 1)}; }; }, {frag: CUBE, layer}); if (order) m.mesh.renderOrder = order; return m; };
  /** 床の光だまり、床を走る波の輪 */
  const pond = (O, T, Rm, k, life, warm = 1, order = 2990) => { const m = s.decal({cell: O, size: Rm * 2.1, frag: GLOW, u: {O, Rm, k: 0, warm}}); m.mesh.renderOrder = order; s.tick(t => { const q = t - T, j = q / life; m.on = j > 0 && j < 1; if (m.on) { m.u.k = k * min(1, q * 40) * (1 - j) ** 1.8; m.u.warm = warm * exp(-q * 5); } }); };
  const wave = (O, T, Rm, life, seed, order = 3010) => { const m = s.decal({cell: O, size: Rm * 2.6, frag: WAVE, u: {O, Rm, e: 0, a: 0, sd: seed * 3.7}}); m.mesh.renderOrder = order; s.tick(t => { const q = t - T, j = q / life; m.on = j > 0 && j < 1; if (m.on) { m.u.e = blast(q + .012, 6.5); m.u.a = j; } }); };
  [[24, 0, 1.0], [150, .024, .86], [300, .050, .74]].forEach(([d, dt, k], i) => { const T = FIRE + .004 + dt, m = s.quad({size: 10, layer: 'floor', frag: COLLAR, u: {a: 0, g: 0, sd: i * 3.7 + 1}}); m.mesh.renderOrder = i ? 4440 : 4350; s.tick(t => { const q = t - T, a = q / (.34 + .05 * i); m.on = q >= 0 && a < 1; if (!m.on) return; const e = blast(q, 8), z = 600 * k; m.u.a = a; m.u.g = blast(q + .016, 12); m.set(...line(FOCUS + d + 90 * e), z, z, ang); }); });
  chips(FIRE + .01, focus, 70, 71, r => { const up = r() < .5 ? -1 : 1, o = up * (50 + r() ** 1.4 * 110); return {a: ang + up * r() ** 2 * .5, v: 1500 + r() * 5200, g: 500, dx: -uy * o * .4, dy: ux * o * .8}; }, {order: 9500, hot: 1, life: .8});
  beads(FIRE, line(-30), 90, 63, r => ({a: ang + PI + (r() + r() - 1) * .55, v: 500 + r() * 1700, g: 240, dy: (r() - .5) * 90}));
  const o = {actor: C, pal: {...PAL.金, deep: PAL.海.mid}, pal2: PAL.海}, hit = [c0[0], c0[1] + 6], cu = C.cellAt;
  光.flash(s, {actor: C, T: HIT, size: 520, life: .045, seed: 39}); pond(cu, HIT, 6.6, 1.25, .95); wave(cu, HIT + .02, 4.7, .62, 5); 光.crawl(s, {...o, T: HIT + .04, r: 3.4, life: .5, seed: 33});
  const bl = s.quad({at: hit, size: [1180, 820], rot: ang, layer: 'floor', frag: BLAST, u: {g: 0, a: 0, k: 1, sd: 4.3}}); bl.mesh.renderOrder = 4360; s.tick(t => { const q = t - HIT, a = q / .50; bl.on = q >= 0 && a < 1; if (!bl.on) return; bl.set(hit[0] + ux * 90 * blast(q, 8), hit[1] + uy * 90 * blast(q, 8), 1180, 820, ang); bl.u.g = .22 + .72 * blast(q + .012, 17); bl.u.a = a; });
  haze(HIT + .02, hit, 26, 41, r => { const a = ang + (r() * 2 - 1) ** 3 * 2.2; return {a, d: 160 + r() * 380, z: 150 + r() * 210, up: 60 * r()}; }, 4362, .9);
  const pw0 = 1, shell = (layer, k, order) => { const BX = 520, BY = 460, m = s.quad({at: [hit[0] + ux * 220, hit[1] - 18 + uy * 220], size: [BX * 2, BY * 2], rot: ang, layer, frag: BOW, u: {BX, BY, sd: 2.6, ext: 0, n0: 0, Pw: 130, old: 0, pw: 0}}); if (order) m.mesh.renderOrder = order;
    s.tick(t => { const q = t - HIT; m.on = q > -.004 && q < (layer === 'front' ? .24 : .60); if (!m.on) return; m.u.ext = 760 * blast(q + .010, 14) + 150 * max(0, q); m.u.n0 = 74 + 220; m.u.Pw = 112 + 84 * blast(q, 7); m.u.old = smooth(seg(q, .26, .58)); m.u.pw = k * min(1, .5 + q * 30) * (layer === 'front' ? 1 - smooth(seg(q, .08, .23)) : 1 - seg(q, .50, .60)); }); return m; };
  shell('floor', 1, 5000); shell('front', .55);
  const lip = (sg, x) => { const v = x * 250, P = sg < 0 ? 150 : 120; return {dx: ux * (-74 + v * v / 2 / P) - uy * sg * v, dy: uy * (-74 + v * v / 2 / P) + ux * sg * v - 24, a: ang + sg * atan2(1, v / P)}; };
  const peel = (n, seed, sg, w, L) => arc(n, seed, (r, x) => { const e = lip(sg, .30 + .70 * x); return {...e, a: e.a + (r() - .5) * .30, v: (sg < 0 ? 5200 : 3900) * (.6 + .7 * r()), k: 11 + 4 * r(), d: .05 + r() * .07, w: w * (.55 + .8 * r()), b: -sg * (.1 + r() * .3), g: 900, U: 1500 * (.5 + .7 * r()), L: L * (.75 + .5 * r()), o: -sg}; });
  fling(HIT + .012, hit, peel(9, 51, -1, 74, .42), {order: 5005, hot: .5}); fling(HIT + .014, hit, peel(7, 52, 1, 62, .38), {order: 5006, hot: .5}); fling(HIT + .010, hit, peel(15, 53, -1, 20, .40), {order: 5010, hot: .6}); fling(HIT + .012, hit, peel(12, 54, 1, 18, .36), {order: 5011, hot: .6});
  under(s, () => 雷.burstArcs(s, {t0: HIT + .02, at: C, n: 9, reach: 380, size: 1.15, layer: 'floor', seed: 10}), 9120);
  beads(HIT + .008, hit, 760, 64, r => { const sg = r() < .6 ? -1 : 1, e = lip(sg, r() ** .8); return {...e, a: e.a + (r() + r() - 1) * .42, v: 900 + r() ** 1.5 * 7600, U: 2200 * r(), late: r() ** 2 * .22}; }, {order: 9130}); beads(HIT + .03, line(FOCUS + D0 + 120), 260, 65, r => ({a: ang + (r() + r() - 1) * .42, v: 2400 + r() * 7000, g: 500, dy: (r() - .5) * 150}), {order: 9131});
  chips(HIT + .015, hit, 46, 72, r => { const sg = r() < .6 ? -1 : 1, e = lip(sg, r()); return {...e, a: e.a + (r() - .5) * .5, v: 1600 + r() * 6200}; }, {order: 9140, hot: 1.1, life: .9});
  const c = mark(s, {actor: C, on: [[0, 3, '始め']], burst: HIT + .02, seed: 11});
  const dark = t => 1 - .70 * smooth(seg(t, 2.14 - .10 * lone, 2.34 - .06 * lone)) * (1 - .22 * smooth(seg(t, BOOM - .02, BOOM + .40))), hx = (t, R) => clamp((t - R.run) / R.len) ** (1 / EX) * R.STEP;
  const one = (u, v, size, kind, seed, T, k = 1, lean = 0, idx = 0, R = roads[0]) => ({u, v, at: ground(u, v), size, kind, seed, T, lean, idx, out: 9, life: .34, ch: pop(T, k, .10), pl: t => !R || t < R.run - .1 || t > BOOM + .9 ? 0 : (t < BOOM ? .85 * exp(-(((hx(t, R) - idx) / (hx(t, R) > idx ? 2.2 : 1.1)) ** 2)) * smooth(seg(t, R.run - .1, R.run + .04)) : .62 * exp(-(t - BOOM) * 5))});
  const at_ = (k, R = roads[0]) => R ? runAt(R, min(R.STEP, k)) + .015 : 9, OX = cu[0] - 9.5, OY = cu[1] - 8.5, crowd = [A, C, ...roads.map(R => R.who)], off = (list, me) => list.filter(o => crowd.every(w => w === me || hypot(w.cellAt[0] - o.u, w.cellAt[1] - o.v) > .85));        // off ほかの駒が立つ所の柱を抜く
  const cage = off([one(8.45 + OX, 7.55 + OY, 380, 3, .21, HIT + .13, .9, .26), one(9.25 + OX, 6.90 + OY, 560, 1, .63, HIT + .10, .8, .10)], C), cageF = off([one(8.40 + OX, 9.62 + OY, 250, 2, .44, HIT + .22, .9, .20), one(10.42 + OX, 10.05 + OY, 190, 5, .81, HIT + .19, .9, .34)], C);
  const rowB = [], rowF = [], ring = [], ringF = [], folk = crowd.map(o => o.cellAt), paved = roads.flatMap(R => R.way);
  const post = (R, n, k, back) => { const f = k * R.STEP, i = min(R.STEP - 1, floor(f)), p = [0, 1].map(j => mix(R.way[i][j], R.way[i + 1][j], f - i)), [px, py] = ground(...p), far = (q, list, d) => list.every(c => hypot(c[0] - q[0], c[1] - q[1]) > d); let best = null, top = 1e9;
    for (let a = 0; a < 16; a++) for (const r of [1.15, 1.45, 1.8, 2.2]) { const q = [p[0] + cos(a / 16 * TAU) * r, p[1] + sin(a / 16 * TAU) * r], [x, y] = ground(...q), z = r + abs(x - px) / 240; if (z >= top || (back ? y > py - 28 : y < py + 28) || !far(q, paved, .98) || !far(q, folk, 1.15) || !far(q, [...rowB, ...rowF].map(o => [o.u, o.v]), .95)) continue; top = z; best = q; }
    const e = Math.round(k * 7 + n * 3), sd = (.57 + e * .27) % 1; if (best) (back ? rowB : rowF).push(one(...best, back ? 330 + 140 * k : 145 + 40 * k, [4, 0, 3, 5, 2, 1][e % 6], sd, at_(f, R), 1, (sd - .5) * .12, f, R)); };
  roads.forEach((R, n) => {
    const x = R.way[R.STEP][0] - 13.5, y = R.way[R.STEP][1] - 4.5;
    if (R.board) { const m = clamp(Math.round(R.STEP / 2.4), 0, 3); for (let i = 0; i < m; i++) { post(R, n, (i + .72) / (m + .1), true); post(R, n, (i + 1) / (m + .3), false); } }
    else { rowB.push(...[one(10.30, 6.30, 330, 4, .57, at_(1.9), 1, .05, 1.9), one(11.18, 5.42, 390, 0, .18, at_(3.7), 1, .02, 3.7), one(12.05, 4.52, 460, 3, .72, at_(5.5), 1, -.06, 5.5)]); rowF.push(...[one(12.02, 8.95, 150, 5, .27, at_(2.8), 1, 0, 2.8), one(12.98, 7.90, 165, 2, .66, at_(4.6), 1, 0, 4.6), one(13.95, 6.88, 180, 4, .39, at_(6.4), 1, .1, 6.4)]); }
    ring.push(...off([one(13.45 + x, 3.30 + y, 560, 0, (.91 + n * .37) % 1, BOOM + .005, .70, 0, R.STEP + 1, R), one(12.70 + x, 3.62 + y, 400, 1, (.48 + n * .37) % 1, BOOM + .03, .62, -.55, R.STEP + 1, R), one(14.75 + x, 3.85 + y, 440, 4, (.24 + n * .37) % 1, BOOM + .02, .62, .35, R.STEP + 1, R)], R.who)); ringF.push(...off([one(14.70 + x, 5.30 + y, 210, 2, (.53 + n * .37) % 1, BOOM + .04, .62, .2, R.STEP + 1, R)], R.who));
  });
  if (cage.length) salt(s, cage, {order: 4300, lum: dark}); if (cageF.length) salt(s, cageF, {layer: 'front', lum: dark}); if (rowB.length) salt(s, roads[0].board ? [...rowB].sort((p, q) => p.at[1] - q.at[1]) : [...rowB].reverse(), {order: 3700, lum: dark}); if (rowF.length) salt(s, rowF, {order: 9300, lum: dark}); if (ring.length) salt(s, ring, {order: 3690, lum: t => 1 - .58 * smooth(seg(t, BOOM + .10, BOOM + .42))}); if (ringF.length) salt(s, ringF, {layer: 'front', lum: t => 1 - .45 * smooth(seg(t, BOOM + .10, BOOM + .42))});
  const all = [...cage, ...cageF, ...rowF, ...rowB, ...ring, ...ringF]; if (!all.length) all.push(one(...cu, 190, 5, .81, HIT + .19, .9)); all.sort(roads[0]?.board || lone ? (p, q) => p.T - q.T : (p, q) => (p.u - p.v * .7) - (q.u - q.v * .7)); all.forEach((p, i) => { p.out = 3.42 - early + (lone ? .45 : .80) * (i / (all.length - 1)); });
  const U0 = 5.2 - near * (cu[0] - 2.4) / (D0 + FOCUS - near), U1 = 15.2 + cu[0] - 9.5, LEN = hypot(...ground(U1, 8.5).map((v, i) => v - ground(U0, 8.5)[i])), crust = s.ribbon({max: 200, frag: CRUST, layer: 'floor', u: {LEN, HW: 62, hd: 0, er: 0, heat: 0, lum: 1}}); crust.mesh.renderOrder = 3000;
  s.tick(t => { if (t < FIRE + .02 || t > 4.4 - early) { crust.mesh.visible = false; return; } crust.draw([{p: Array.from({length: 40}, (_, i) => ground(mix(U0, U1, i / 39), 8.5)), w: 124}]); crust.u.hd = LEN * 1.2 * seg(t, FIRE + .02, HIT + .14); crust.u.heat = 1.25 * exp(-max(0, t - HIT) * 3.2); crust.u.er = seg(t, 3.1 - early, 4.3 - early); crust.u.lum = mix(.42, .80, dark(t)); });
  roads.forEach((R, n) => {
  const {way, board, STEP} = R;
  const RUNNER = `${CELL}
    vec4 fx(vec2 p){vec2 g=cellAt();const vec2 P[${way.length}]=vec2[](${(board ?? way).map(([u, v]) => `vec2(${u.toFixed(2)},${v.toFixed(2)})`).join(',')});float bd=9.,s=0.,la=0.,bx=9.;
      for(int i=0;i<${STEP};i++){vec2 a=P[i],b=P[i+1]-a,w=g-a;float k=clamp(dot(w,b)/dot(b,b),0.,1.);vec2 r=w-b*k;float d=length(r);if(d<bd){bd=d;s=float(i)+k;la=(b.x*w.y-b.y*w.x);}}
      for(int i=0;i<${way.length};i++){vec2 r=abs(g-P[i]);bx=min(bx,max(r.x,r.y));}
      float wb=(noise(g*3.1)-.5)*.16+(noise(g*8.)-.5)*.06,in_=smoothstep(.54,.40,bx+wb);if(in_<=0.)return vec4(0.);
      float x=pow(clamp((t-T0)/DT,0.,1.),1./EX)*${STEP}.+max(t-T0-DT,0.)*30.,q=(t-T0)-DT*pow(clamp(s/${STEP}.,0.,1.),EX),on=step(0.,q),ho=on*exp(-q*7.),wa=on*exp(-q*1.9);
      float kf=floor(t*17.),mc=(noise(vec2(s*1.7+kf*3.1,kf))-.5)*.62+(noise(vec2(s*5.3+kf*1.7,kf+5.))-.5)*.34+(noise(vec2(s*14.,kf+9.))-.5)*.12,dm=abs(la-mc),m1=smoothstep(.055,.012,dm)+exp(-dm*15.)*.42;
      vec2 w=vec2(noise(g*2.3+kf*1.3),noise(g*2.3+kf*1.3+7.))-.5;float vn=pow(1.-abs(2.*noise(g*3.1+w*1.6+kf*2.7)-1.),9.)+.55*pow(1.-abs(2.*noise(g*6.7+w*2.+kf*4.1)-1.),10.);
      float rp=.5+.5*cos((x-s)*15.-abs(la)*9.),wk=on*exp(-q*5.)*rp*smoothstep(.0,.35,abs(la)+.12);
      float hd=exp(-pow((x-s-.10)/.30,2.))*step(t,T0+DT+.03)*step(0.,t-T0+.02),pre=(1.-on)*exp(-max(s-x,0.)*1.5)*step(T0-.05,t);
      float gd=on*exp(-q*13.),na=on*smoothstep(0.,.10,q)*(1.-smoothstep(.55,1.30,q)),sp=on*(exp(-q*2.4)+.16*(1.-smoothstep(.9,1.5,q))),fl_=.55+.45*noise(vec2(kf*3.7,s*.9));
      vec3 c=vec3(1.,.68,.18)*gd*(.55+.5*vn)+vec3(.006,.045,.13)*na*.8+mix(vec3(1.,.80,.36),vec3(1.,.98,.92),clamp(vn*1.4,0.,1.))*vn*sp*1.15*fl_+vec3(1.,.96,.84)*m1*(ho*2.4+sp*.80*fl_)+vec3(.25,.82,1.)*wk*.75+vec3(.16,.72,.95)*pre*.55*(.4+.8*noise(g*5.-t*3.))+vec3(1.,.98,.90)*hd*(1.2+2.0*exp(-la*la*14.));
      return vec4(c*in_,clamp(gd*.9+na*.62+hd+(vn*sp+m1*sp)*.7,0.,.94)*in_);}`;
  const PX = way.map(([u, v]) => ground(u, v)), edge = way.flatMap(([u, v]) => [[-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]].map(([i, j]) => ground(u + i, v + j))), lo = [0, 1].map(k => min(...edge.map(q => q[k]))), hi = [0, 1].map(k => max(...edge.map(q => q[k])));
  const strip = box => s.quad({...box, layer: 'floor', frag: RUNNER, u: {T0: R.run, DT: R.len, EX}}), rn = board ? onBoard(() => strip({at: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], size: [hi[0] - lo[0], hi[1] - lo[1]]})) : strip({at: [1310, 500], size: [760, 420]}); rn.mesh.renderOrder = 3500; s.tick(t => { rn.on = t > R.run - .06 && t < BOOM + 1.5; });
  const at = x => { const f = clamp(x) * STEP, i = min(STEP - 1, floor(f)); return [mix(PX[i][0], PX[i + 1][0], f - i), mix(PX[i][1], PX[i + 1][1], f - i)]; }, headX = t => clamp((t - R.run) / R.len) ** (1 / EX);
  const orb = s.quad({size: 10, layer: 'floor', frag: `vec4 fx(vec2 p){float r=length(p*vec2(1.,1.5)),a=atan(p.y,p.x),n=noise(vec2(a*2.6+t*9.,r*3.-t*22.))*.6+noise(vec2(a*7.-t*13.,r*7.-t*30.))*.4,c=exp(-r*r*26.),h=exp(-r*r*7.)*(.35+1.1*n*n),f=smoothstep(.03,.0,abs(p.y)*(1.+4.*abs(p.x)))*pow(max(1.-abs(p.x),0.),2.);return vec4(vec3(1.,.97,.88)*(c*3.4+f*1.0)+vec3(1.,.66,.18)*h*1.3+vec3(.12,.70,.95)*exp(-r*r*4.)*.30,clamp(c+h*.4,0.,.9))*k;}`, u: {k: 0}}); orb.mesh.renderOrder = 3650; s.tick(t => { orb.on = t > R.run - .10 && t < BOOM + .02; if (!orb.on) return; const x = headX(t), p = at(x), z = mix(250, 400, x) * (t < R.run ? smooth(seg(t, R.run - .10, R.run)) : 1); orb.set(p[0], p[1] - 10, z); orb.u.k = 1.1; });
  under(s, () => { for (let i = 0; i < STEP; i++) 雷.bolt(s, {t0: runAt(R, i) + .004, from: at(i / STEP), to: at((i + 1) / STEP), size: 1.0 + i * .07, strikes: 2, rough: .13, branches: 2, hit: 0, layer: 'floor', seed: 80 + i * 3 + n * 50}); }, 3600);
  for (let i = 1; i < STEP; i++) fling(runAt(R, i), [PX[i][0], PX[i][1] - 6], arc(5, 160 + i + n * 20, (r, x) => ({a: -PI / 2 + mix(-1.15, 1.15, x) + (r() - .5) * .3, v: 1700 + r() * 1100 + i * 110, k: 12, d: .04 + r() * .03, w: 26 + r() * 24, b: (x - .5) * .9, g: 1500, L: .26 + r() * .12, o: x < .5 ? 1 : -1})), {order: 3640, hot: 1.4});
  beads(0, [0, 0], 260, 95, r => { const x = r(), p = at(x); return {a: -PI / 2 + (r() - .5) * 1.9, v: 900 + r() * 2600, dx: p[0], dy: p[1] + (r() - .5) * 40, late: R.run + R.len * x ** EX}; }, {order: 3660});
  const du = way[STEP], feet = ground(...du), d = {cell: du, pal: {...PAL.金, deep: PAL.海.mid}, pal2: PAL.海}, up0 = [feet[0], feet[1] - 14];
  光.flash(s, {at: [feet[0], feet[1] - 24], T: BOOM, size: 420, life: .05, seed: 101 + n * 7}); pond(du, BOOM, 4.6, 1.2, 1.0); wave(du, BOOM + .015, 3.1, .60, 8); 光.crawl(s, {...d, T: BOOM + .02, r: 2.4, life: .5, seed: 110 + n * 7});
  const b2 = s.quad({at: up0, size: [640, 640], rot: -PI / 2, layer: 'floor', frag: BLAST, u: {g: 0, a: 0, k: 1, sd: 9.7}}); b2.mesh.renderOrder = 3685; s.tick(t => { const q = t - BOOM, a = q / .46; b2.on = q >= 0 && a < 1; if (!b2.on) return; b2.u.g = .20 + .74 * blast(q + .012, 17); b2.u.a = a; });
  haze(BOOM + .02, up0, 18, 42, r => ({a: -PI / 2 + (r() * 2 - 1) * 1.6, d: 60 + r() * 220, z: 120 + r() * 140, up: 60 * r()}), 3687);
  const crown = (half_, layer, order) => { const QX = 330, m = s.quad({at: [feet[0], feet[1] - 210], size: QX * 2, layer, frag: CROWN, u: {QX, OY: -210, half_, sd: 3.3, R0: 0, fl: 0, Hh: 0, old: 0, hot: 0, pw: 0}}); if (order) m.mesh.renderOrder = order;
    s.tick(t => { const q = t - BOOM, j = q / .62; m.on = q > 0 && j < 1; if (!m.on) return; m.u.R0 = 34 + 74 * blast(q + .01, 13); m.u.fl = .10 + .62 * blast(q, 7); m.u.Hh = 250 * blast(q + .012, 15) * (1 - .45 * j * j); m.u.old = smooth(seg(j, .10, .98)) * .95; m.u.hot = 1.5 * exp(-q * 7); m.u.pw = half_ > 1.5 ? 1 - .55 * smooth(seg(q, .12, .30)) : 1; }); return m; };
  crown(1, 'floor', 3705); crown(2, 'front');
  const ringAt = r => { const th = r() * TAU, R = 60 + r() * 50; return {th, dx: cos(th) * R, dy: sin(th) * R * .53 - 20 - r() * 70}; }, spit = arc(20, 58, r => { const e = ringAt(r); return {...e, a: atan2(-1.5 + .45 * sin(e.th), cos(e.th) * 1.1), v: 3600 + r() * 3600, k: 10 + 4 * r(), d: .03 + r() * .06, w: 14 + r() * 26, b: cos(e.th) * .25, g: 1900, L: .38 + r() * .24, o: cos(e.th) < 0 ? 1 : -1}; });
  fling(BOOM + .012, up0, spit, {order: 3708, hot: .9});
  under(s, () => 雷.burstArcs(s, {t0: BOOM + .02, at: [feet[0], feet[1] - 20], n: 9, reach: 270, size: 1.0, layer: 'floor', seed: 109 + n * 7}), 3710);
  beads(BOOM + .008, up0, 460, 66, r => { const e = ringAt(r); return {...e, a: atan2(-1.6 + .5 * sin(e.th), cos(e.th) * 1.2) + (r() - .5) * .4, v: 900 + r() ** 1.4 * 6400, g: 1900, late: r() ** 2 * .12}; }, {order: 3712, life: 1.0}); chips(BOOM + .01, up0, 40, 73, r => { const e = ringAt(r); return {...e, a: atan2(-1.5 + .5 * sin(e.th), cos(e.th) * 1.2) + (r() - .5) * .4, v: 1800 + r() * 5000, g: 1900}; }, {order: 3714, hot: 1.2});
  R.mark = mark(s, charge(R.who.name) > 0 ? {actor: R.who, burst: BOOM + .02, seed: 12 + n} : {actor: R.who, on: [[MARK, 2, '水']], fly: .22, seed: 12 + n});        // 始めから帯電していた敵は爆ぜて消える。していなかった敵には付く
  });
  s.particles(150, 121, (r, i) => { const o = all[i % all.length], T = o.T + .10 + r() * .9, x = o.at[0] + (r() - .5) * o.size * .30, h = r() * o.size * .40 + 8, L = Math.sqrt(2 * h / 900), z = 3 + r() * 3.5; return t => { const q = t - T; if (q <= 0 || q > L || t > o.out) return null; return {x, y: o.at[1] + 4 - h + 450 * q * q, size: z * 1.5, wide: z, stretch: .9, color: [.45, .88, 1], gain: .85 * min(1, q * 14)}; }; }, {frag: BEAD});
  all.forEach((o, i) => { const T = o.out + .05, mid = [o.at[0], o.at[1] - o.size * .22];
    chips(T, mid, floor(9 + o.size / 34), 200 + i, r => ({a: r() * TAU, v: 700 + r() * 2300, g: 900, dx: (r() - .5) * o.size * .22, dy: (r() - .7) * o.size * .34}), {layer: 'front', hot: .9});
    s.particles(3, 240 + i, (r, k) => { const x = (r() - .5) * o.size * .2, y = -r() * o.size * .3, z = o.size * (.42 + .3 * r()), dx = 30 + r() * 60; return t => { const q = t - T, j = q / .62; if (j <= 0 || j > 1) return null; const e = 1 - exp(-q * 6); return {x: o.at[0] + x * (1 + e) + dx * q, y: o.at[1] - o.size * .06 + y * (1 + .3 * e) - 30 * q, size: z * (.55 + .6 * e), spin: k + q * .4, color: [.80, .86, .90], gain: .42 * min(1, q * 24) * (1 - j) ** 1.5, cover: j}; }; }, {frag: HAZE}); });
  s.particles(620, 131, (r, i) => { const o = all[i % all.length], h = r(), T = o.out + .03 + (1 - h) * .16 + r() * .05, x0 = o.at[0] + (r() - .5) * o.size * .26, y0 = o.at[1] - h * o.size * .46, l = min(.45 + r() * .75, 4.58 - early - T), z = 2.8 + r() ** 3 * 8.5, a = r() * TAU, v = 60 + r() ** 1.5 * 420, vy = 20 + r() * 90, f = r() * 6.28, g = i % 4 ? [.92, .96, 1] : PAL.金.mid;
    return t => { const q = t - T, j = q / l; if (q <= 0 || j > 1) return null; const e = (1 - exp(-q * 6)) / 6; return {x: x0 + cos(a) * v * e + 30 * q + 10 * sin(q * 3 + f), y: y0 + sin(a) * v * e - vy * q + 7 * cos(q * 2.6 + f), size: z * (1 - .4 * j), spin: 0, color: g, gain: 1.9 * min(1, q * 20) * (1 - j) ** .9, cover: .5}; }; }, {frag: GRAIN});
  const mids = roads[0]?.board ? roads.map(R => [0, 1].map(k => R.way.reduce((a, p) => a + ground(...p)[k], 0) / R.way.length)) : [1330, 500];        // 水を伝う間に明るく残す所
  return t => {
    const q = t - HIT, f = t - FIRE, b = lone ? -9 : t - BOOM;
    if (f < 0) s.dim(.30 * smooth(seg(t, .1, .9)) + .54 * smooth(seg(t, 1.20, 1.56)), focus, mix(620, 400, smooth(seg(t, 1.2, 1.56)))); else if (q < 0) s.dim(.74, focus, 700); else s.dim(max(.70 * (1 - smooth(seg(q, .30, .55))), (lone ? 0 : .76) * smooth(seg(t, RUN - .24, RUN - .02)) * (1 - smooth(seg(b, .04, .8)))) + .10 * (1 - seg(t, 3.5 - early, 4.3 - early)), q < .36 || lone ? c0 : mids, q < .36 ? 760 : 520);
    if (f >= 0 && q < 0) s.shake(-13 * (1 - f / (HIT - FIRE)), 3); if (q >= 0 && q < 1.1) { s.shake(20 * exp(-q * 6) * cos(q * 44), 27 * exp(-q * 5.6) * cos(q * 37 + .6)); if (q < .36) s.shake(3.5 * sin(q * 97), 3 * sin(q * 83 + 1)); } if (t > RUN && b < 0 && !lone) s.shake(1.6 * sin(t * 120), 2.2 * sin(t * 97)); if (b >= 0 && b < .9) s.shake(9 * exp(-b * 7) * cos(b * 46), 18 * exp(-b * 6.5) * cos(b * 40)); if (t > .1 && t < 1) for (const T of [.12, .38, .60, .78]) { const z = t - T; if (z > 0 && z < .2) s.shake(0, 5 * exp(-z * 18) * cos(z * 60)); }
    const lean = 24 * smooth(seg(t, 1.24, 1.56)), kick = f < 0 ? 0 : 58 * min(1, f / .05) + 9 * seg(t, HIT, 2.1), ret = 1 - smooth(seg(t, 2.4, 3.0)), sh = f > 0 && f < .5 ? 2.6 * sin(f * 118) * (1 - f / .5) : 0;
    A.px(-(f < 0 ? lean : max(kick, lean)) * ret + sh - (t > 1.40 && f < 0 ? 1.5 * sin(t * 160) * seg(t, 1.40, 1.68) : 0), 5 * smooth(seg(t, 1.24, 1.56)) * ret); A.turn(1, f < 0 ? -.07 * smooth(seg(t, 1.24, 1.56)) : -.16 * min(1, f / .05) * exp(-f * 5));
    { const k = c.kick(t); let x = k[0], y = k[1]; if (q > -.01 && q < 1.3) { const push = 74 * blast(q, 15) * (1 - smooth(seg(q, .40, .85))), z = q < .42 ? 4 * sin(q * 130) * (1 - seg(q, .28, .42)) : 0; x += push + z; y += push * .11 + z * .5; const sil = q > .036 && q < .105 ? 1 : 0; C.flash = sil ? 0 : q < .036 ? 1 : exp(-(q - .105) * 9); if (sil) C.tint = [.03, .04, .08]; } C.px(x, y); }
    for (const {who, mark: m} of roads) { const k = m.kick(t); let x = k[0] * 1.6, y = k[1] * 1.6; if (b >= 0 && b < 1.4) { const u1 = b / .40, h = u1 < 1 ? 4 * u1 * (1 - u1) : 0, u2 = (b - .40) / .20, h2 = u2 > 0 && u2 < 1 ? 4 * u2 * (1 - u2) : 0; x += 16 * h; y += -118 * h ** .8 - 14 * h2; who.flash = b < .10 ? 1 : exp(-(b - .10) * 10); } who.px(x, y); }
  };
}

return { info, build };
};
