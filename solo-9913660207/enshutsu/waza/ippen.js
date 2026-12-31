// 試す/enshutsu/utsusu.mjs が、VFX支部の「一片の閃き」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, back, blast, clamp, ground, aim} = yobu("舞台");
const {PAL} = yobu("色");
const 雷 = yobu("部品_雷");
const 光 = yobu("部品_光");
const {seal} = yobu("部品_陣");
const {sin, cos, atan2, hypot, exp, min, max, abs, PI} = Math, Q = PI / 2, F = 1 / 60;
const BOLT = {core: [1, .985, .90], mid: [1, .80, .30], deep: [.12, .22, .58]};
const FIRE = [19, 32, 47, 53].map(n => n * F - 2e-4), FLY = 5 * F, HIT = FIRE.map(t => t + FLY);        // 端数で1コマ遅れないよう、ほんの少し早い
const info = {sec: 1.90, stops: [[HIT[0] + F, F], [HIT[1] + F, F], [HIT[3] + 1.7 * F, 3 * F]], HIT: HIT[0], HITS: HIT};
const REACH = 2.1, EYE = 5;
const TURNED = `vec2 plane(vec2 q){q*=${REACH.toFixed(2)};vec3 c=vec3(0.,0.,${EYE.toFixed(1)}),d=vec3(q,0.)-c;vec3 X=c+d*((h-dot(nn,c))/dot(nn,d));return vec2(dot(X,uu),dot(X,vv));}`;
const GEM = `
float sg(vec2 q,vec2 a,vec2 b){vec2 e=b-a,w=q-a;return length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.));}
vec4 fx(vec2 p){
  vec2 P=p*D;float g=-.20*L,ex=max(abs(cos(ph)),abs(sin(ph)))*Wd,w=P.x>g?(L-P.x)/(L-g):(P.x+L)/(g+L);vec2 q=vec2(P.x,abs(P.y)),a=vec2(g,ex);
  float d=min(sg(q,a,vec2(L,0.)),sg(q,a,vec2(-L,0.)));if(w>0.&&q.y<ex*w)d=-d;
  float v=P.y/(Wd*max(w,.02)),rd=9.;vec3 N=vec3(0.,0.,1.);
  for(int k=0;k<4;k++){float u=ph+float(k)*1.5708,y0=cos(u),y1=cos(u+1.5708);if(sin(u+.7854)>0.&&v<=max(y0,y1)&&v>=min(y0,y1))N=vec3(0.,cos(u+.7854),sin(u+.7854));if(sin(u)>.06)rd=min(rd,abs(v-y0));}
  N=normalize(vec3(P.x>g?.34:-.62,N.yz));vec3 l=normalize(vec3(rot(la)*vec2(-.42,.74),.52));
  float df=max(dot(N,l),0.),sp=pow(max(reflect(-l,N).z,0.),9.),ax=exp(-v*v*5.)*smoothstep(0.,.55,w),z=ridge(vec2(P.x*.045+sd-t*1.4,v*.9+sd*3.)),hh=clamp(ht,0.,1.),ov=max(ht-1.,0.);
  vec3 cold=mix(vec3(.012,.05,.13),vec3(.06,.52,.74),df*df*1.2)+vec3(.60,.96,1.)*(sp*.95+pow(z,9.)*.8*ax),warm=mix(vec3(.60,.33,.010),vec3(1.,.93,.30),smoothstep(.02,.74,df))+vec3(1.,.95,.74)*(sp*.5+pow(z,7.)*.7*ax);
  vec3 c=mix(cold,warm,smoothstep(.08,.92,hh*(.62+.62*ax)));                                                       // 灼けても、面の明るい所と陰を残す
  c+=vec3(1.,.96,.80)*pow(ridge(vec2(P.x*.026-t*13.+sd,v*1.5+sd*2.)),6.)*ov*5.*smoothstep(0.,.35,w)*exp(-v*v*1.6);           // 飛ぶ間だけ、中を稲妻が走る
  float ln=exp(-v*v*30.)*smoothstep(0.,.42,w)*(.55+.45*smoothstep(-L,L*.4,P.x));c+=vec3(1.,.95,.78)*ln*(.12+1.15*hh+2.4*ov)+vec3(1.,.78,.26)*ax*(.16*hh+.35*ov);     // 芯の光は、稜に沿って細く走る
  float rp=min(rd*Wd*w,abs(P.x-g)*1.2);c+=mix(vec3(.45,.92,1.),vec3(1.,.90,.62),hh)*smoothstep(1.6,.2,rp)*(.42+.30*hh);
  float rw=clamp(Wd*.13,1.4,3.2),up_=.55+.45*sin(P.x/L*5.+t*3.+sd)+.35*sign(P.y);c=mix(c,vec3(.01,.03,.09)+vec3(.42,.17,.01)*hh,smoothstep(-rw-2.2,-rw-1.1,d)*(1.-.35*hh));
  c=mix(c,mix(vec3(.92,.54,.13),vec3(1.,.95,.80),clamp(up_*.7+hh*.4,0.,1.))*(1.12+.62*ht),smoothstep(-rw-.6,-rw+.6,d));
  float in_=smoothstep(.7,-.7,d),o=max(d,0.),e=smoothstep(1.,.72,max(abs(p.x),abs(p.y)));
  float m=ap*1.36-.18-clamp(P.x/L*.5+.5,0.,1.)+(noise(P*.13+sd)-.5)*.26,see=ap>.999?1.:smoothstep(0.,.03,m),lip=ap>.999?0.:exp(-max(m,0.)*16.)*see,far=ap>.999?1.:smoothstep(-.05,.25,ap*1.36-.18-clamp(P.x/L*.5+.5,0.,1.));
  float fl_=smoothstep(.85,1.3,ht),sk=mix(1.,.16+2.1*pow(noise(vec2(P.x*.020+t*17.,P.y*.34+sd)),2.),fl_);
  vec3 hl=(vec3(1.,.92,.38)*exp(-o/mix(4.5,2.8,fl_))*(.22+.85*min(ht,1.1))+mix(vec3(.10,.60,.95),vec3(1.,.82,.22),.25+.45*hh)*exp(-o/mix(17.,14.,fl_))*(.16+.30*ht)*sk)*e*far;hl*=mix(1.,.22,smoothstep(.45*L,L,P.x));hl+=vec3(1.,.96,.80)*exp(-abs(P.y)/1.5)*smoothstep(L+44.,L-6.,P.x)*smoothstep(.3*L,L,P.x)*max(ht-.5,0.)*1.7*far;c+=vec3(1.,.95,.80)*lip*2.;
  return vec4(c*in_*see+hl*(1.-in_),in_*see*.97+(1.-in_)*min((exp(-o/11.)*mix(.42,.20,fl_)*e+max(hl.r,hl.b)*.35)*far,.9))*k;}`;
const CHAMBER = TURNED + `
float band_(float x,float w){x/=w;return exp(-x*x);}
vec4 fx(vec2 p){
  vec2 q=plane(p);float r=length(q),an=atan(q.y,q.x)+th;vec3 c=vec3(0.);float A=0.;if(r>1.5||r<.3)return vec4(0.);
  float fr=noise(q*7.+3.)*.7+noise(q*24.)*.3,keep=1.-smoothstep(gn*1.3-.18,gn*1.3,fr)*step(.001,gn);keep=gn>0.?smoothstep(gn*1.25-.12,gn*1.25+.02,fr):1.;float edge=gn>0.?smoothstep(.10,0.,fr-gn*1.25)*keep:0.;
  float cs=abs(cos(an*2.)),wd=mix(.004,.034,pow(cs,2.4)),y=r-RC-.012*(1.-cs),ar=smoothstep(wd+.007,wd-.004,abs(y)),lt=.45+.55*smoothstep(-wd,wd,y);
  float seen=smoothstep(0.,.25,ap*1.3-abs(sin(an))*.0-fract(an/6.2832+.5));vec3 gold=mix(vec3(.55,.24,.03),vec3(1.,.82,.44),lt)+vec3(1.,.95,.8)*pow(max(.5+.5*cos(an*3.-t*4.),1e-3),18.)*.7;
  c+=gold*ar*seen*1.15;A=max(A,ar*seen);
  for(int i=0;i<4;i++){float a=float(i)*1.5708-th;vec2 e=vec2(cos(a),sin(a)),w=vec2(dot(q,e)-RC,dot(q,vec2(-e.y,e.x)));
    float dd=(abs(w.x)/.150+abs(w.y)/.205-1.)*.121,fm=smoothstep(.030,.020,abs(dd+.012)),in_=smoothstep(-.030,-.040,dd),on=smoothstep(float(i)*.16,float(i)*.16+.30,ap);
    float up_=.5+.5*sign(w.x)*.6+.4*sign(w.y)*.5;vec3 f=mix(vec3(.62,.28,.04),vec3(1.,.88,.55),clamp(up_,0.,1.))*(1.05+2.2*ho[i]);
    vec3 b=mix(vec3(.008,.03,.08),vec3(.05,.45,.70),.25*ld[i])+vec3(1.,.68,.20)*ho[i]*(1.9*exp(-dot(w,w)*170.)+.20);
    c=mix(c,b,in_*on);A=max(A,in_*on*.86);c=mix(c,f,fm*on);A=max(A,fm*on);
    float gl=exp(-max(dd,0.)*19.)*step(0.,dd);c+=vec3(1.,.76,.30)*gl*on*(.10+.62*ho[i])+vec3(.1,.6,.95)*gl*gl*on*.18;
    float bk=atan(dot(q,vec2(-e.y,e.x)),dot(q,e));if(sw>.03&&bk>0.&&bk<sw){float x=bk/sw;                       // 回った跡の、弧の光
      c+=mix(vec3(1.,.90,.60),vec3(.12,.72,.98),smoothstep(0.,.6,x))*smoothstep(0.,.04,bk)*(1.-x)*band_(r-RC,.10*(1.-x*.7)+.01)*(.6+.9*noise(vec2(r*46.,bk*3.)))*1.4*(.35+.65*ld[i]);}}
  c+=vec3(1.,.85,.5)*edge*A*1.6;return vec4(c*keep,min(A,1.)*keep*.96)*smoothstep(1.5,1.3,r);}`;
const GLINT = `
vec4 fx(vec2 p){
  float X=p.x*asp,s_=X<0.?1.:lop,u=abs(p.x)/(op*s_);if(u>=1.)return vec4(0.);float y=p.y+.05*sin(p.x*2.2+sd)*u;
  float w=(pow(1.-u,2.3)*.60+.014)*mix(1.,.55,a),wc=pow(1.-u,.85)*.075+.004,n1=noise(vec2(X*1.5-sign(X)*a*5.+sd,y*7.+sd)),n2=noise(vec2(X*2.6-sign(X)*a*9.,y*26.+sd*3.)),n3=noise(vec2(X*1.1,y*64.+sd*5.)),e=abs(y)/w;
  float gap=smoothstep(.18,1.,a),hole=smoothstep(gap*1.05-.02,gap*1.05+.18,e+(n1-.5)*.7+u*.30*(1.-gap));hole=mix(1.,hole,smoothstep(.12,.22,a));
  float core=(smoothstep(1.,.25,abs(y)/wc)*(.55+.45*(1.-u))+smoothstep(.30,.05,e+(n1-.5)*.2)*.6)*(1.-smoothstep(.16,.62,a)),sh=smoothstep(1.,.12,e+(n1-.5)*.7)*(.16+1.25*n2*n2+.9*n3*n3*n3),hr=smoothstep(2.6,.4,e)*pow(n3,5.)*2.2*(1.-u);
  float c0=exp(-(X*X*3.+y*y*9.)/(.10+.05*n1))*(1.-smoothstep(.05,.45,a)),cold=clamp(u*.75+e*.45+a*.9-.35,0.,1.);
  vec3 g=mix(a1,a2,clamp(e*1.1+a*.8,0.,1.)),b=mix(b1,b2,clamp(e*.8+a*.7,0.,1.)),m=mix(g,b,smoothstep(.35,.75,cold));m=mix(m,vec3(1.,.95,.97)*max(m.r,max(m.g,m.b)),4.*cold*(1.-cold)*.35);
  vec3 o_=(m*(sh*1.9+hr)*hole+a1*core*3.2*hole+a1*c0*3.)*k*smoothstep(1.,.82,u);return vec4(o_,clamp(max(o_.r,max(o_.g,o_.b))*.62,0.,.93));}`;
const BIT = `vec4 fx(vec2 p){float d=abs(p.x)+abs(p.y),in_=smoothstep(.86,.76,d),f=p.y>0.?(p.x>-.12?1.:.60):(p.x>-.12?.34:.12),h=max(1.-length(p),0.),rm=smoothstep(.58,.74,d);
  vec3 c=mix(col*vec3(.20,.22,.34),mix(col,vec3(1.,.97,.86),.22),f)+vec3(1.,.96,.84)*cover*(.35+f);c=mix(c,mix(col,vec3(1.,.95,.78),.6)*1.2,rm*.85);
  return vec4((c*in_+col*h*h*.55*(1.-in_))*gain,(in_*.95+h*h*.25)*min(gain,1.));}`;
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(5.5, 8.5); C.cell(11.5, 8.5); D.cell(13.6, 5.9); B.cell(3.5, 11);
  const a0 = A.at.slice(), c0 = C.at.slice(), K = [.80, .90, .95, 1.7];
  const kick = t => FIRE.reduce((v, T, i) => v + (t < T ? 0 : [1, 1, 1.1, 2.2][i] * min(1, (t - T + F) * 40) * exp(-(t - T) * 15)), 0);
  const R = 122, TILT = .92, RC = .90, H0 = .10, LEN = 1.24, near = max(0, 300 - hypot(c0[0] - a0[0], c0[1] - a0[1])), hm = aim(142 - near, -24 - .3 * near), home = [a0[0] + hm[0], a0[1] + hm[1]], at = t => { const k = kick(t), [x, y] = aim(-9 * k, -1.5 * k); return [home[0] + x, home[1] + y]; };      // 相手が近い時は、弾倉をAの背中側へ下げる
  const a = atan2(home[1] - c0[1], c0[0] - home[0]), nn = [cos(a) * sin(TILT), sin(a) * sin(TILT), cos(TILT)], dn = hypot(nn[0] * nn[1], 1 - nn[1] ** 2, nn[2] * nn[1]);
  const vv = [-nn[0] * nn[1] / dn, (1 - nn[1] ** 2) / dn, -nn[2] * nn[1] / dn], uu = [vv[1] * nn[2] - vv[2] * nn[1], vv[2] * nn[0] - vv[0] * nn[2], vv[0] * nn[1] - vv[1] * nn[0]];
  const cast = (t, X) => { const [x, y] = at(t), k = EYE / (EYE - X[2]); return [x + X[0] * R * k, y - X[1] * R * k, k]; }, add = (p, q, k) => p.map((v, i) => v + q[i] * k);
  const step = (t, i0, i1) => { const x = seg(t, i0 * F, i1 * F); return x <= 0 ? 0 : back(x) * smooth(min(1, x * 2.2)); };
  const turn = t => Q * (step(t, 21, 30) + step(t, 35, 44) + step(t, 48.5, 52.5)) + (t > FIRE[3] ? 2.6 * blast(t - FIRE[3], 2.4) : 0);
  const pull = (i, t) => t < FIRE[i] ? smooth(seg(t, FIRE[i] - [.08, .07, .12, .035][i], FIRE[i] - F)) : 0;
  const BORN = [.040, .005, .155, .072], AXIS = nn;
  const shard = (i, t) => { const p = i * Q - turn(t), rad = uu.map((u, j) => u * cos(p) + vv[j] * sin(p)), f = back(seg(t, .19 + i * .008, .28 + i * .008)), into = 1 - easeOut(seg(t, BORN[i], BORN[i] + .09));
    let dir = rad.map((v, j) => mix(v, AXIS[j], f)); const l = hypot(...dir); dir = dir.map(v => v / l);
    const root = add(add(rad.map(v => v * RC), nn, H0), rad, into * .55), mid = add(add(root, dir, LEN * .34), nn, -.24 * pull(i, t)); return {tail: cast(t, add(mid, dir, -LEN / 2)), tip: cast(t, add(mid, dir, LEN / 2)), z: mid[2]}; };
  const gun0 = shard(0, .30), gun = [(gun0.tail[0] + gun0.tip[0]) / 2, (gun0.tail[1] + gun0.tip[1]) / 2], muzzle = gun0.tip.slice(0, 2);
  const GOAL = [[-28, -18], [-26, 20], [-32, -10], [-26, 6]].map(([x, y]) => aim(x, y)).map(([x, y]) => [c0[0] + x, c0[1] + y]);
  seal(s, {at, to: c0, away: 0, size: R * 2, tilt: TILT, emblem: '閃', T0: 0, HIT: FIRE[3], T1: 1.72, draw: .24, power: .62, seed: 3});
  const ch = s.quad({size: 10, frag: CHAMBER, u: {nn, uu, vv, h: H0, RC, th: 0, sw: 0, ap: 0, gn: 0, ld: [0, 0, 0, 0], ho: [0, 0, 0, 0]}});
  s.tick(t => { const g = seg(t, FIRE[3] + .10, 1.66), [x, y] = at(t); ch.on = t > .01 && g < 1; if (!ch.on) return; ch.set(x, y, R * 2 * REACH); const u = ch.u;
    u.th = turn(t); u.sw = clamp((turn(t) - turn(t - .045)) * 1.0, 0, 1.5); u.ap = easeOut(seg(t, .01, .20)); u.gn = g; u.ld = FIRE.map(T => t < T ? 1 : 0); u.ho = FIRE.map(T => t < T ? 0 : exp(-(t - T) * 5.5)); });
  雷.bolt(s, {t0: .0, from: () => { const [x, y] = aim(34, 6); return [A.at[0] + x, A.at[1] + y]; }, to: at, size: .42, strikes: 2, rough: .20, branches: 5, hit: 0, seed: 21});
  光.gather(s, {at, T: .285, dur: .28, r: 200, n: 210, w: .52, core: 0, floor: .5, warp: 6, seed: 22});
  const cone = (T, at_, dir, open, n, v0, life, seed, w = 1, layer = 'front') => s.particles(n, seed, (r, i) => { const d = dir + (r() + r() - 1) * open, v = v0 * (.18 + r() ** 1.5), z = (3.5 + r() ** 2 * 12) * w, l = life * (.4 + .65 * r()), c = i % 3 ? PAL.金 : PAL.海, o = (r() - .5) * 16;
    return t => { const q = t - T; if (q <= 0 || q > l) return null; const j = q / l, e = v * blast(q, 7); return {x: at_[0] + cos(d) * e - sin(dir) * o, y: at_[1] + sin(d) * e + cos(dir) * o + 190 * q * q, size: z * (2 - j), wide: z * (1 - .6 * j), stretch: 3.2, color: 光.tone(c, .95 - .75 * j), gain: 2.2 * (1 - j) ** 1.1}; }; },
    {layer, frag: `vec4 fx(vec2 p){float x=p.x*.5+.5,w=pow(x,1.05)*pow(max(1.-x,0.),.8)*3.1,e=abs(p.y)/max(w,.015);if(e>1.)return vec4(0.);float b=1.-e*e,c=smoothstep(.6,.0,e)*smoothstep(.1,.75,x);return vec4((col*b*b*(.35+.8*x)+mix(col,vec3(1.),.65)*c*1.5)*gain,b*min(gain*.32,.75));}`});
  const puff = (T, p, dir, z, life, k, seed) => { const m = s.quad({size: 10, frag: `vec4 fx(vec2 p){vec2 q=vec2(p.x*2.3,p.y);float r=length(q);if(r>1.)return vec4(0.);vec2 d=q/max(r,1e-3);float n=noise(d*2.2+sd),m=noise(d*7.+sd*2.),f=noise(d*26.+sd*3.),R_=(.30+.42*g)*(.86+.28*n),o=r-R_,torn=smoothstep(.34+a*.50,.62+a*.45,n*.55+m*.45+.12);
      float b=exp(-o*o/(.0022*(1.-a*.7)*(.5+m)))*torn,ray=pow(f,3.)*smoothstep(-.02,.02,o)*exp(-max(o,0.)*(7.+9.*m))*torn*2.6,in_=exp(-max(-o,0.)*9.)*step(o,0.)*torn*.30;
      vec3 c=(mix(c2,c1,clamp(b*1.2,0.,1.))*b*2.6+mix(c3,c2,clamp(o*6.,0.,1.))*ray*1.5+c2*in_*.7)*k*(1.-a*a)*smoothstep(1.,.85,r);return vec4(c,min(max(c.r,max(c.g,c.b))*.5,.8));}`, u: {a: 0, g: 0, k, sd: seed, c1: PAL.金.core, c2: PAL.海.mid, c3: PAL.金.mid}});
    s.tick(t => { const q = max(0, t - T), x = q / life; m.on = t >= T && x < 1; if (!m.on) return; m.u.a = x; m.u.g = blast(q + F, 13); const e = 54 * blast(q, 7); m.set(p[0] + cos(dir) * e, p[1] + sin(dir) * e, z * .66, z, dir); }); };
  const glint = (T, p, {len, w, rot, life, seed, lop = .8}) => { const m = s.quad({size: 10, frag: GLINT, u: {a: 0, op: 0, k: 0, asp: len / w, lop, sd: seed * 3.3, a1: BOLT.core, a2: BOLT.mid, b1: PAL.海.core, b2: PAL.海.mid}});
    s.tick(t => { const q = max(0, t - T), x = q / life; m.on = t >= T - 1e-6 && x < 1; if (!m.on) return; m.set(p[0], p[1], len, w, rot); m.u.a = x; m.u.op = .55 + .45 * blast(q + F, 34); m.u.k = 1.15 * (1 - x ** 2.2); }); };
  const flying = (i, t) => { const T = FIRE[i], p = GOAL[i], e = clamp((t - T + F * .5) / (FLY + F * .5)), r = atan2(p[1] - gun[1], p[0] - gun[0]), L = 74 * (1 + .55 * min(1, e * 2)), W = 23 * (1 - .15 * e), far = hypot(p[0] - gun[0], p[1] - gun[1]) - L * .75, d = mix(-26, far, e ** 1.15);
    return {x: gun[0] + cos(r) * d, y: gun[1] + sin(r) * d, r, L, W, e}; };
  const wake = i => t => { const g = flying(i, t), k = t < HIT[i] ? -.15 : .75; return [g.x + cos(g.r) * g.L * k, g.y + sin(g.r) * g.L * k]; };
  FIRE.forEach((T, i) => { const h = HIT[i], p = GOAL[i], big = i === 3, dir = atan2(p[1] - gun[1], p[0] - gun[0]), k = K[i];
    光.spear(s, {from: gun, to: p, T: h + F * 1.3, over: 20, w: big ? 62 : 44, fly: FLY, life: big ? .24 : .13, bits: big ? 70 : 44, pal: BOLT, seed: 31 + i});
    雷.bolt(s, {t0: T + F * .5, from: muzzle, to: wake(i), size: big ? .66 : .46, strikes: big ? 3 : 2, rough: .05, branches: big ? 7 : 5, hit: 0, seed: 41 + i});
    光.flash(s, {at: muzzle, T, size: big ? 260 : 190, life: .05, seed: 51 + i}); cone(T, muzzle, dir, .55, big ? 46 : 26, big ? 240 : 170, .30, 61 + i, .9); puff(T, muzzle, dir, [170, 180, 185, 270][i], [.17, .17, .17, .26][i], [.9, .95, .95, 1.15][i], 65 + i * 2.7);
    const o = {at: p, T: h + F * (big ? 2.2 : 1), pal: BOLT, pal2: PAL.海};                                  // 4発目は、止めの間に×だけを見せて、明けてから爆ぜる
    光.flash(s, {at: p, T: h, size: [200, 230, 220, 360][i], life: .05, pal: BOLT, seed: 71 + i});
    光.nova(s, {...o, at: big ? c0 : p, size: big ? 620 : [280, 330, 330][i], life: big ? .42 : .25, k: big ? .84 : 1, up: .25, layer: 'floor', seed: 75 + i});
    光.streaks(s, {...o, n: big ? 170 : 60, reach: big ? 420 : 220, w: big ? .72 : .62, k: big ? .85 : 1, life: big ? .55 : .30, layer: 'floor', seed: 81 + i});
    cone(h, p, dir, .62, big ? 110 : 44, big ? 430 : 260, big ? .55 : .36, 85 + i, big ? 1.1 : .85);
    glint(h, big ? c0 : p, {len: [300, 320, 340, 620][i], w: [70, 74, 80, 128][i], rot: [-.80, .72, -.72, .72][i], life: [.26, .26, .28, .32][i], seed: 91 + i, lop: [.85, 1.1, .9, 1.05][i]}); if (big) glint(h, c0, {len: 580, w: 120, rot: -.72, life: .32, seed: 95, lop: .92});
    光.glow(s, {actor: C, T: h, r: big ? 3.4 : 2.0, life: big ? .8 : .28, k: big ? 1 : .8, seed: 95 + i});
    s.particles(big ? 60 : 20, 101 + i, (r, j) => { const d = dir + (r() + r() - 1) * (j % 3 ? 1.3 : 3), v = (big ? 330 : 210) * (.25 + r() ** 1.3), up = 90 + r() * 230, z = (big ? 15 : 13) + r() ** 2 * 30, l = (big ? .98 : .62) * (.55 + .45 * r()), f = r() * 6.28, w = (r() < .5 ? -1 : 1) * (9 + r() * 15), sp = r() * 6.28, c = j % 3 ? PAL.金 : PAL.海;
      return t => { const q = t - h; if (q <= 0 || q > l) return null; const x = q / l, e = v * blast(q, 4.6), fc = cos(f + w * q), y = p[1] + sin(d) * e * .7 - up * q + 620 * q * q; return {x: p[0] + cos(d) * e, y, size: z * (1 - .35 * x), wide: max(1.8, z * .44 * abs(fc) * (1 - .35 * x)), spin: sp + w * .35 * q, color: 光.tone(c, .75 - .35 * x), gain: 1.5 * (1 - x ** 2.5), cover: max(0, fc) ** 8 * 1.4}; }; }, {frag: BIT});
  });
  const gems = [0, 3, 1, 2].map(i => ({i, m: s.quad({size: 10, frag: GEM, u: {D: [1, 1], L: 1, Wd: 1, ph: 0, la: 0, ht: 0, ap: 0, k: 1, sd: i * 2.7 + 1}})}));
  s.tick(t => { for (const {i, m} of gems) { const T = FIRE[i], h = HIT[i]; m.on = t > BORN[i] && t < h; if (!m.on) continue; let x, y, L, W, r, ht, ph = .5 + i * .4 + turn(t) * 1.0;
    if (t < T) { const g = shard(i, t), w = pull(i, t); x = (g.tail[0] + g.tip[0]) / 2; y = (g.tail[1] + g.tip[1]) / 2; L = hypot(g.tip[0] - g.tail[0], g.tip[1] - g.tail[1]) / 2; r = atan2(g.tip[1] - g.tail[1], g.tip[0] - g.tail[0]); W = .185 * R * (g.tail[2] + g.tip[2]) / 2; ht = .20 + .55 * exp(-max(0, t - BORN[i] - .08) * 12) + .85 * w; if (w > .5) { x += sin(t * 190) * 1.3 * w; } ph += w * .8; }
    else { const g = flying(i, t); ({x, y, r, L, W} = g); ht = 1.35; ph += .8 + g.e * 5; }
    const mx = L + 60, my = W + 60; m.set(x, y, mx * 2, my * 2, r); m.u.D = [mx, my]; m.u.L = L; m.u.Wd = W; m.u.ph = ph; m.u.la = r; m.u.ht = ht; m.u.ap = min(1, seg(t, BORN[i], BORN[i] + .10)); } });
  雷.cling(s, {t0: HIT[3] + .06, t1: 1.30, actor: C, power: .70, seed: 122}); 雷.cling(s, {t0: 1.26, t1: 1.68, actor: C, power: .36, seed: 126});
  雷.crawl(s, {t0: HIT[3] + F, at: C.foot.slice(), reach: 2.3, roots: 9, size: .92, run: 11, life: .50, seed: 123}); 雷.crawl(s, {t0: 1.22, at: C.foot.slice(), reach: 1.5, roots: 5, size: .55, life: .40, seed: 124}); 雷.crawl(s, {t0: 1.50, at: C.foot.slice(), reach: 1.25, roots: 4, size: .46, life: .32, seed: 127});
  光.embers(s, {actor: C, T: HIT[3] + .10, n: 60, r: 1.2, h: 190, dur: .5, life: .8, seed: 125});
  s.particles(54, 127, (r, i) => { const u = .06 + .88 * r(), T = HIT[3] - .03 + r() * .10, l = .42 + r() * .5, z = 5 + r() ** 2 * 11, v = (r() - .5) * 90, w = 20 + r() * 70, f = r() * 6.28, c = i % 3 ? PAL.金 : PAL.海;
    return t => { const q = t - T; if (q <= 0 || q > l) return null; const x = q / l; return {x: mix(muzzle[0], GOAL[3][0], u) + w * blast(q, 3) * .8 + sin(q * 4 + f) * 5, y: mix(muzzle[1], GOAL[3][1], u) + v * blast(q, 4) + 70 * q * q, size: z * (1 - .5 * x), spin: 0, color: 光.tone(c, .85 - .6 * x), gain: 1.9 * min(1, q * 14) * (1 - x) ** .9}; }; });
  const T0 = HIT[3] + .02, LAND = 1.47, spot = ground(10.55, 9.25), hop = t => { const x = seg(t, T0, LAND), y = seg(t, LAND, LAND + .13); return [mix(c0[0] - 10, spot[0], x) - 11 * blast(t - LAND, 5), mix(c0[1] - 10, spot[1], x) - 250 * 4 * x * (1 - x) * (1 - .25 * x) - 16 * 4 * y * (1 - y)]; };
  const last = s.quad({size: 10, frag: GEM, u: {D: [1, 1], L: 1, Wd: 1, ph: 0, la: 0, ht: 0, ap: 1, k: 1, sd: 7.7}});
  s.tick(t => { last.on = t > T0 && t < 1.86; if (!last.on) return; const [x, y] = hop(t), sp = 15 * blast(min(t, LAND) - T0, 1.7) + (t > LAND ? 1.0 * blast(t - LAND, 9) : 0), L = 23, W = 8.5; last.set(x, y, (L + 34) * 2, (W + 34) * 2, sp - .9); const u = last.u; u.D = [L + 34, W + 34]; u.L = L; u.Wd = W; u.la = sp - .9; u.ph = sp * 1.7; u.ht = .55 + .8 * exp(-abs(t - LAND - .06) * 18); u.k = min(1, (t - T0) * 20); u.ap = 1 - .999 * smooth(seg(t, LAND + .16, 1.86)); });
  光.flare(s, {at: hop, T: LAND + .02, size: 92, wide: 2.6, life: .30, rot: -.10, seed: 128}); 光.glow(s, {at: spot, T: LAND, r: .9, life: .45, k: .8, seed: 129}); cone(LAND, spot, -PI / 2, 1.1, 14, 80, .32, 130, .6);
  s.particles(22, 131, (r, i) => { const T = LAND + .14 + r() * .20, l = .20 + r() * .20, z = 5 + r() * 9, v = 30 + r() * 80, dx = (r() - .5) * 46, f = r() * 6.28; return t => { const q = t - T; if (q <= 0 || q > l) return null; const x = q / l, [X, Y] = hop(LAND + .5); return {x: X + dx * (.4 + x) + sin(q * 9 + f) * 4, y: Y - v * x, size: z * (1 - .5 * x), spin: 0, color: 光.tone(i % 3 ? PAL.金 : PAL.海, .9 - .5 * x), gain: 2 * min(1, q * 20) * (1 - x)}; }; });
  const PUSH = [[17, -9, .10], [15, 9, -.12], [18, -8, .09], [58, -8, .24]];
  光.hurt(s, C, t => { let fl = 0; HIT.forEach((h, i) => { const q = t - h; if (q >= 0) fl = max(fl, [.34, .36, .40, 1][i] * (q < .034 ? 1 : exp(-(q - .034) * (i === 3 ? 13 : 17)))); }); return {flash: fl}; });
  return t => {
    let x = 0, y = 0, r = 0; HIT.forEach((h, i) => { const q = t - h; if (q < 0) return; const e = min(1, (q + F) / (2 * F)) * exp(-q * (i === 3 ? 4.4 : 13)); x += PUSH[i][0] * e; y += PUSH[i][1] * e; r += PUSH[i][2] * e * (i === 3 ? cos(q * 9) : 1); if (i === 3) y -= 26 * sin(PI * min(1, q / .30)) * (q < .30); });
    C.px(x, y); C.turn(1, r); A.px(-4.5 * kick(t) - 5 * smooth(seg(t, .20, .30)) * (1 - seg(t, FIRE[0], FIRE[0] + .05)), 0);
    s.dim(max(.25 * smooth(seg(t, .20, .30)) * (1 - seg(t, FIRE[0], HIT[0])), .30 * smooth(seg(t, .66, .77)) * (1 - seg(t, HIT[3], HIT[3] + F)), t >= HIT[3] ? .30 * exp(-(t - HIT[3]) * 5) : 0), [960, 520], 620);
    HIT.forEach((h, i) => { const q = t - h; if (q >= 0 && q < .6) { const m = [2, 2, 2.5, 6.5][i]; s.shake(m * exp(-q * 11) * cos(q * 52), m * .7 * exp(-q * 11) * cos(q * 44)); } });
  };
}

return { info, build };
};
