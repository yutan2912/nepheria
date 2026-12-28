// 試す/enshutsu/utsusu.mjs が、VFX支部の「ヴェイドロディス」から作った。ここは直さない
export default (yobu) => {
const {THREE, W, H, CELL, clamp, seg, mix, smooth, blast, env, rng, ground, cellPx, paper, foe, charge, waters, poolAt, onBoard} = yobu("舞台");
const {PAL} = yobu("色");
const 光 = yobu("部品_光");
const 水 = yobu("部品_水");
const {sigil} = yobu("部品_陣");
const {mark} = yobu("部品_印");
const {sin, cos, exp, max, min, abs, PI, hypot, floor, atan2, sign, sqrt} = Math, TAU = PI * 2;
const LATE = [[2.32, 1.15], [2.60, .92], [2.90, .72]];                          // 帯電した後の放電。[時刻, 強さ]
const info = {sec: 3.2, stops: [[1.367, .10]], HIT: 1.35};
const HIT = 1.35, BOOM = 1.40, ARR = .40, STAB = 2.10, POP = 1.37;      // 止めの間は、しるしが強く灼けて残る。止めが明けたら2コマで体に吸い込まれ、鏡と一緒に爆ぜる
const CASTER = [5.5, 9.5], ALLY = [3.5, 12.5];
const POOLS = [
  {foe: 'C', u0: 10, u1: 14, v0: 8, v1: 13, at: [11.5, 9.5], pw: 1, had: 3, last: [[12.9, 11.7, 2.50], [10.8, 11.5, 2.76], [13.1, 9.6, 2.97]]},        // 帯電していた敵。主役
  {foe: 'D', u0: 6, u1: 9, v0: 3, v1: 6, at: [7.5, 3.5], pw: .64, had: 0, last: [[8.45, 5.2, 2.65]]},          // 帯電していなかった敵
  {foe: null, u0: 1, u1: 3, v0: 4, v1: 6, at: [2, 4.6], pw: .26, had: 0, last: [[1.7, 5.4, 2.86]]},           // 誰も居ない水。細く、暗く
];
const inside = ([u0, u1, v0, v1], [u, v]) => u > u0 && u < u1 && v > v0 && v < v1;
/** cells(つながった水)の中に取れる、いちばん良い四角 [u0, u1, v0, v1]。must のマスを必ず含む。広い方、手前(鏡の中の雷が見える側)へ続く方、ほかの敵も入る方を選び、術者の足元はなるべく避ける */
function room(cells, must, most, others = [], me) {
  const has = new Set(cells.map(c => c.join())); let best = null, top = -1e9;
  for (const [u, v] of cells) for (let w = 1, tall = most; w <= most; w++) {
    let h = 0; while (h < tall && has.has([u + w - 1, v + h].join())) h++; tall = h; if (!h) break;
    for (let k = 1; k <= h; k++) { const R = [u - .5, u + w - .5, v - .5, v + k - .5]; if (must && !inside(R, must)) continue;
      const z = w * k - .8 * abs(w - k) + (must ? .8 * min(3, R[3] - must[1]) : 0) + 1.5 * others.filter(o => inside(R, o)).length - (me && inside(R, me) ? 1.5 : 0); if (z > top) { top = z; best = R; } } }
  return best;
}
/**
 * 本当の水と敵から、上と同じ形の表を作る。place() に water を渡していない時は null(見本の表を使う)
 *  鏡は、つながった水ごとに、敵の立つマスを含む四角(5×5まで)に張る。鏡からはみ出た水は、ただの水のまま光る。鏡は3枚まで
 *  own: false  鏡を増やさない敵。同じ鏡の中に居る2体目(host がその鏡)と、鏡を張れない所に居る敵(bare)。雷だけが足元に落ちる
 */
function survey(me) {
  const lakes = waters(); if (!lakes) return null;
  const foes = ['C', 'D', 'E', 'F'].filter(n => foe(n)).map(n => ({foe: n, at: foe(n), had: charge(n) ?? 0})), list = [], rest = [];
  for (const e of foes) { let d = 1.6; lakes.forEach((L, i) => L.forEach(c => { const q = max(abs(c[0] - e.at[0]), abs(c[1] - e.at[1])); if (q < d) { d = q; e.lake = i; e.cell = c; } })); }
  const wet = foes.filter(e => e.cell).sort((a, b) => (b.had > 0) - (a.had > 0)), hot = wet.some(e => e.had);
  wet.forEach((e, i) => {
    e.pw = e.had || !hot && !i ? 1 : .64; const L = lakes[e.lake], at = wet.map(o => o.at), host = list.findIndex(P => inside(P.box, e.at)); if (host >= 0) return rest.push({...e, host, box: list[host].box, own: false});
    const free = L.filter(c => !list.some(P => c[0] > P.box[0] - 1 && c[0] < P.box[1] + 1 && c[1] > P.box[2] - 1 && c[1] < P.box[3] + 1)), R = list.length < 3 && room(free, e.cell, 5, at, me);
    if (R) list.push({...e, box: R}); else rest.push({...e, box: room(L, e.cell, 3, [], me), own: false, bare: true});
  });
  lakes.map((L, lake) => ({L, lake, d: min(...L.map(c => hypot(c[0] - me[0], c[1] - me[1])))})).filter(o => o.d < 6.6 && !wet.some(e => e.lake === o.lake)).sort((a, b) => a.d - b.d).slice(0, max(0, 3 - list.length))
    .forEach((o, i) => { const R = room(o.L, null, wet.length ? 3 : 4, [], me); list.push({foe: null, had: 0, lake: o.lake, box: R, cell: [R[0] + .5, R[2] + .5], at: [(R[0] + R[1]) / 2, (R[2] + R[3]) / 2 - .4 * (R[3] - R[2] > 1.5)], pw: wet.length || i ? .26 : .64}); });
  const faces = [me, ...foes.map(e => e.at)], seen = new Set();
  return [...list, ...rest].map(P => {
    let [u0, u1, v0, v1] = P.box; if (u1 - u0 < 1.5) { u0 -= .3; u1 += .3; } if (v1 - v0 < 1.5) { v0 -= .3; v1 += .3; }        // 1マスの水では、額縁が駒に隠れないように、少しだけ広げる
    const spots = [], last = []; if (P.own !== false) for (let u = u0 + .7; u < u1 - .65; u += .3) for (let v = v0 + .7; v < v1 - .4; v += .3) if (faces.every(([a, b]) => abs(u - a) > .72 || v < b - .9)) spots.push([u, v]);
    for (const T of P.pw > .9 ? [2.50, 2.76, 2.97] : P.pw > .5 ? [2.65] : [2.86]) { let best = null, top = .55; for (const c of spots) { const d = min(...[...faces, ...last].map(f => hypot(c[0] - f[0], c[1] - f[1]))); if (d > top) { top = d; best = c; } } if (best) last.push([...best, T]); }
    const wash = !seen.has(P.lake); seen.add(P.lake); return {...P, u0, u1, v0, v1, last, wash};
  });
}
/** 表から、ほかの全部を出す。gate 綱が着く岸の点、dir 照りの渡る向き、boom その水が砕ける時刻 */
const plan = table => table.map((P, i) => {
  const w = P.u1 - P.u0, h = P.v1 - P.v0, mid = [(P.u0 + P.u1) / 2, (P.v0 + P.v1) / 2], a = CASTER, wade = inside([P.u0, P.u1, P.v0, P.v1], a), d = (q => hypot(...q) < .1 ? [0, 1] : q)(wade ? [P.at[0] - a[0], P.at[1] - a[1]] : [mid[0] - a[0], mid[1] - a[1]]);
  const cut = wade ? min(d[0] ? ((d[0] > 0 ? P.u1 : P.u0) - a[0]) / d[0] : 99, d[1] ? ((d[1] > 0 ? P.v1 : P.v0) - a[1]) / d[1] : 99) : max(d[0] ? ((d[0] > 0 ? P.u0 : P.u1) - a[0]) / d[0] : -9, d[1] ? ((d[1] > 0 ? P.v0 : P.v1) - a[1]) / d[1] : -9), gate = [a[0] + d[0] * cut, a[1] + d[1] * cut];
  const l = hypot(...d), e = [d[0] / l, d[1] / l], th = atan2(e[1], e[0]) + .42, dir = [cos(th), sin(th)];
  return {...P, i, w, h, mid, gate, dir, wade, own: P.own !== false, gets: !!P.foe && !P.had, ext: (abs(dir[0]) * w + abs(dir[1]) * h) / 2, wide: max(w, h), foot: ground(...P.at), k: cellPx(...P.at) / 97.4, bx: [P.u0, P.u1, P.v0, P.v1], boom: BOOM + (1 - P.pw) * .055, sd: i * 2.7 + 1};
});
const RAMP = `
vec3 ramp(float E,vec3 d,vec3 m,vec3 c){vec3 q=mix(d,m,.20+.80*smoothstep(.03,.58,E))*min(E*1.12,1.2),hi=mix(m,c,.55)*1.22;return mix(mix(q,hi,smoothstep(.82,1.45,E)),mix(c,vec3(1.),.40)*1.6,smoothstep(1.45,2.25,E));}
vec3 duo(vec3 a,vec3 b,float w){vec3 m=mix(a,b,w);float g=max(m.g-max(m.r,m.b),0.);return m+vec3(g,0.,g);}
vec3 gold(float E){return ramp(E,vec3(.62,.19,.02),vec3(1.,.64,.16),vec3(1.,.96,.84));}
vec3 blue(float E){return ramp(E,vec3(.01,.13,.42),vec3(.10,.68,1.),vec3(.86,1.,1.));}`;
const BOX = CELL + `float box(vec2 g,float grow){vec2 c=vec2(bx.x+bx.y,bx.z+bx.w)*.5,h=vec2(bx.y-bx.x,bx.w-bx.z)*.5,q=abs(g-c)-(h+grow-.30);return length(max(q,0.))+min(max(q.x,q.y),0.)-.30;}`;
const MIRROR = BOX + RAMP + `
float cloud(vec2 p,vec2 w){return fbm(p*2.0+w*1.5)*.66+(1.-ridge(p*3.9+w*1.7+3.))*.50;}
vec3 storm(vec2 g){
  vec2 q=g-ct;float r=length(q);q=rot(sw/(r*r*.30+.85))*q;vec2 p=q*.72+sd*3.1;
  vec2 w=vec2(fbm(p*1.1+vec2(0.,t*.13)),fbm(p*1.1+vec2(7.3,-t*.11)))-.5;
  float h=cloud(p,w),h2=cloud(p+vec2(-.032,-.055),w),lit=smoothstep(-.035,.075,h-h2);
  vec3 c=mix(vec3(.004,.012,.034),vec3(.030,.085,.165),smoothstep(.30,.78,h));
  c+=vec3(.09,.25,.40)*lit*smoothstep(.34,.80,h)*.55;
  for(int i=0;i<3;i++){vec4 L=i==0?l0:i==1?l1:l2;if(L.z<.002)continue;vec2 e=g-L.xy;float F=L.z*exp(-dot(e,e)/(L.w*L.w)),thin=exp(-max(h-.34,0.)*6.8);
    c+=mix(vec3(.80,.42,.16),vec3(1.,.94,.80),clamp(F*thin*1.35,0.,1.))*F*(thin*1.5+lit*.30);}
  return c;
}
vec3 mirror(vec2 g){
  vec3 c=storm(g);vec2 X=groundOf(g);float wv=sin(X.y*.13+t*2.3)*1.2;
  if(ta>.003){float w2=sin(X.y*.17-t*6.)*2.6+sin(X.y*.071+t*3.7)*3.8;vec2 q=vec2(X.x+w2-tk.x,2.*tk.w-X.y-tk.y)/tk.z;                 // 逆さに映る駒。暗く、青く、ゆれる
    float a=smoothstep(46.,40.,length(q))*ta,l=dot(texture(tmap,vec2(150.+q.x,130.-q.y)/300.).rgb,vec3(.3,.6,.1));
    c=mix(c,vec3(.020,.075,.150)*(.55+1.5*l),a*.80*(.45+.55*smoothstep(42.,-40.,q.y)));c+=vec3(.10,.34,.52)*smoothstep(4.,0.,abs(length(q)-42.))*ta*.35;}
  vec2 E=texture(heat,vec2(X.x+wv,1080.-X.y)/vec2(1920.,1080.)).rg;c=c*(1.-.75*smoothstep(.1,1.2,max(E.x,E.y)))+max(gold(E.x),blue(E.y));   // 鏡の中の雷
  vec2 e=g-ct;float s=e.x*.80-e.y*.60;c+=vec3(.16,.30,.38)*(smoothstep(.0,.05,s-1.02)*smoothstep(.62,.57,s-.82)*.34+smoothstep(.0,.04,s-1.58)*smoothstep(.20,.16,s-1.50)*.26);   // 斜めの照り
  return c;
}
`;
const GLASS = MIRROR + `
vec4 fx(vec2 p){
  vec2 g=mid+vec2(p.x,-p.y)*S*.5;float d=box(g,-.10);vec2 bh=vec2(bx.y-bx.x,bx.w-bx.z)*.5;vec4 K=texture(art,(g-mid)/asz+.5);if(d>.95)return vec4(0.);
  vec3 c=vec3(0.);float a=0.,s=dot(g-mid,dir)/ext,f=mix(-1.25,1.45,sweep),sw_=s+(noise(vec2(dot(g,vec2(-dir.y,dir.x))*1.4+sd,t*2.))-.5)*.07;
  float in_=smoothstep(.02,-.015,d),on=smoothstep(f+.004,f-.02,sw_)*in_;
  if(on*glass>.001){vec3 m=mirror(g)*lum;m*=mix(.30,1.,smoothstep(.02,-.34,d));                                               // 額縁の影
    float tail=exp(-max(f-sw_,0.)*ext*1.5)*(1.-smoothstep(.80,1.,sweep));m=mix(m,m*.6+vec3(.10,.30,.40),tail*.60)+vec3(.34,.76,.94)*tail*tail*.62;                // 磨かれたばかりの所は、明るく照って、すっと引く
    a=glass*on;c=m*a;}
  if(sweep>.001&&sweep<.999){float x=(sw_-f)/(1.2/ext);c+=(vec3(.80,1.,1.)*exp(-x*x*900.)*2.6+vec3(.35,.85,1.)*exp(-x*x*90.)*.75+vec3(.10,.45,.80)*exp(-abs(x)*4.5)*.30)*in_;}
  float d2=box(g,.18);vec2 e=(g-mid)/bh;float an=atan(e.y,e.x)-ga;an=abs(atan(sin(an),cos(an)))/3.14159;
  float ring=smoothstep(fr*1.06,fr*1.06-.03,an)*step(.001,fr);
  if(ring>.001&&d>-.34){float l=max(K.r,max(K.g,K.b)),v=fbm(g*3.3+sd)*.44+noise(g*10.+sd)*.17+.44*smoothstep(0.,4.6,length(g-ct)),bx_=v-(burn*1.25-.16),hole=smoothstep(-.012,.022,bx_),run=exp(-pow((an-fr*1.06)*11.,2.))*step(fr,.995);
    float gd=smoothstep(.02,.30,K.r-K.b);vec3 au=K.rgb*(.80+.50*l*l);au+=vec3(1.,.66,.22)*gd*fh*(.25+.9*l)+K.rgb*(1.-gd)*fh*.25*l+K.rgb*run*(.5+1.6*l*l)+vec3(1.,.82,.46)*K.a*pow(run,9.)*1.1;au=mix(au,au*mix(.10,1.,smoothstep(.02,.26,bx_))+K.a*(vec3(1.,.36,.05)*exp(-max(bx_,0.)/.055)*1.3+vec3(1.,.78,.36)*exp(-bx_*bx_/.0006)*1.7),step(.001,burn));
    float A=ring*hole;au*=A;float al=K.a*A;c=c*(1.-al)+au;a=a*(1.-al)+al;float sh=smoothstep(.70,.34,d)*smoothstep(-.02,.1,d)*ring*(1.-burn)*.42*(1.-al);a=max(a,sh);}   // 床に落ちる額縁の影
  return vec4(c,a);
}`;
const KEEP = `
float kbox(vec2 X,vec2 h){vec2 b=abs(X)-h;return length(max(b,0.))+min(max(b.x,b.y),0.);}
vec2 kpos(vec4 f){return (vec2(gl_FragCoord.x,1080.-gl_FragCoord.y)-f.xy)/f.z;}
float keep(vec4 f,float soft){vec2 X=kpos(f);return 1.-f.w*smoothstep(soft,0.,min(length(X)-43.,kbox(X+vec2(0.,82.),vec2(42.,18.))));}
float keepTag(vec4 f){return 1.-f.w*smoothstep(22.,0.,kbox(kpos(f)+vec2(0.,100.),vec2(132.,38.)));}`;
const ENERGY = MIRROR + `
vec4 fx(vec2 p){vec2 g=mid+vec2(p.x,-p.y)*S*.5;float d=box(g,-.04),in_=smoothstep(.03,-.10,d);if(in_<=0.||k<=0.)return vec4(0.);
  vec2 q=g-ct;float r=length(q);vec2 dr=q/(r+.001),w=vec2(fbm(q*1.6+sd+t*.5),fbm(q*1.6+9.-t*.45))-.5;
  float ray=noise(dr*4.6+vec2(w.x*3.,r*1.3-t*4.))*.6+noise(dr*13.+vec2(r*2.4-t*6.,w.y*5.))*.4,lo=mix(.60,.80,smoothstep(0.,.45,eat)),
    a=pow(smoothstep(lo,.98,ridge(q*1.15+w*1.5-q/(r+.4)*t*.5)),1.8),b=pow(smoothstep(lo+.02,.98,ridge(q*2.6+w*2.4+3.7+q/(r+.6)*t*.4)),1.7);
  float E=k*((2.1*exp(-r*r*1.5)*hot+1.25*smoothstep(.46,.84,ray)*smoothstep(.1,.5,r)*exp(-r*.32))*pow(1.-eat,2.2)+2.0*a+1.5*b)*mix(1.,.62,smoothstep(.8,3.4,r));
  E*=1.-smoothstep(0.,.85,eat*1.42-.52*fbm(g*1.7+sd)-.02);
  vec3 c=duo(gold(E),blue(E),clamp(smoothstep(.20,.75,noise(q*1.3+w*2.+4.)*.6+.26*r)+eat*1.4+(1.-hot)*.62,0.,1.));
  vec2 X=groundOf(g)+(vec2(fbm(g*2.7+t*1.9),fbm(g*2.7+7.-t*1.7))-.47)*vec2(70.,18.)*(.2+eat),R=texture(heat,vec2(X.x,1080.-X.y)/vec2(1920.,1080.)).rg;c+=max(gold(R.x),blue(R.y))*wr*(.55+.45*noise(vec2(g.x*2.,g.y*13.-t*5.)));
  return vec4(c*in_,min(1.,max(E*1.2,wr*max(R.x,R.y)*.6))*in_);}`;
const SHARD_V = `in vec2 aUv;in vec4 aC,aD;in vec3 aE;out vec2 vUv;out vec4 vC,vD;out vec3 vE;void main(){vUv=aUv;vC=aC;vD=aD;vE=aE;gl_Position=projectionMatrix*viewMatrix*vec4(position.xy,0.,1.);}`;
const SHARD = `in vec4 vD;in vec3 vE;` + MIRROR + KEEP + `
vec3 world(vec3 R,float z){
  float h=R.z,az=atan(R.x,-R.y),n=fbm(vec2(az*1.5+z,h*2.6)),n2=noise(vec2(az*6.+z,h*8.));
  vec3 c=mix(mix(vec3(.030,.20,.34),vec3(.004,.04,.10),smoothstep(0.,-.6,h))*(.55+.9*n2),mix(vec3(.010,.030,.075),vec3(.10,.23,.38),smoothstep(.34,.72,n))*(1.-.35*h),smoothstep(-.05,.05,h));
  c+=vec3(.46,.84,1.)*exp(-pow((h-.03)/.10,2.))*(.30+.95*n)*(.75+.5*(lg+lb));                                               // 水平線の明るみ
  float ax=az-1.1*sin(z*5.),b1=exp(-ax*ax*13.),b2=exp(-ax*ax*150.);
  c+=(vec3(1.,.66,.22)*b1*(.45+.7*n2)*1.5+vec3(1.,.96,.86)*b2*2.0)*lg*smoothstep(-.12,.22,h);
  return c+(vec3(.08,.58,1.)*b1*(.45+.7*n2)*1.4+vec3(.86,1.,1.)*b2*1.7)*lb*smoothstep(.12,-.22,h);
}
vec4 fx(vec2 p){float e=p.x*p.y,leak=max(col.z-1.,0.),fly=leak>0.?0.:1.,L=clamp(col.z,-1.,1.)*fly,G=max(L,0.),B=max(-L,0.),A=abs(L),z=vD.x,melt=vD.z,a=1.;vec3 c;float dc=length(col.xy-ct);
  vec3 warm=mix(vec3(.46,.88,1.),vec3(1.,.82,.46),clamp(back*1.2+G,0.,1.));
  if(vD.y>.5){float v=smoothstep(.30,.78,noise(gl_FragCoord.xy*vec2(.040,.055)+vE.xy*5.));c=mix(vec3(.02,.09,.16),warm,vD.w*(.35+.65*v))*(.30+.75*vD.w*v+1.1*A)+vec3(1.)*vD.w*vD.w*v*v*smoothstep(.55,1.,p.x)*.75;a=.72;}                    // 厚みの面。上を向く側だけ明るい
  else if(fly<.5){                                                                                                              // ひび。1枚ずつ映る物がずれ、当たった所の近くほど明るく漏れる
    c=mirror(col.xy);float j=.35+1.3*noise(col.xy*8.+3.),w=mix(3.4,.95,smoothstep(.2,2.4,dc))*j;c*=.72+.56*hash(floor(vE.xy*997.));
    c+=mix(vec3(1.,.95,.80),vec3(.45,.90,1.),smoothstep(.4,2.4,dc))*smoothstep(w+.8,.2,e)*leak*(.40+1.7*exp(-dc*.9))*j+vec3(1.,.66,.24)*smoothstep(20.,0.,e)*.32*exp(-dc*1.1)*leak;
    float f=pow(ridge(col.xy*4.6+sd),9.)*exp(-dc*2.0)*2.6;c+=vec3(1.,.95,.84)*f*leak;}
  else{vec3 N=normalize(vE+vec3((col.xy-ct)*.46+sin(sd+col.yx*3.)*.05,0.)),V=vec3(0.,.74,.67),R=2.*dot(N,V)*N-V;
    c=world(R,floor(sd*3.)+hash(floor(vE.xy*3.))*0.);c+=(vec3(1.,.90,.66)*G*G+vec3(.66,.96,1.)*B*B)*(.55+.75*smoothstep(.35,.75,fbm(col.xy*3.+L*2.)));
    float gl=smoothstep(.34,.95,vD.w),ev=.25+1.5*smoothstep(.34,.80,noise(col.xy*4.3+N.xy*2.5+sd)),sq=dot(col.xy-ct,vec2(.80,.60))*2.4+N.x*3.+N.y*2.;             // 冷めるほど、水の透ける澄んだ硝子になる
    c=c*mix(1.,.50,gl)+warm*(smoothstep(2.1,.3,e)*(.14+.9*A+.4*back+.80*gl*ev)+smoothstep(1.7,.0,abs(e-5.))*(.05+.35*A));
    c+=vec3(.50,.88,1.)*(smoothstep(.16,.0,abs(fract(sq)-.5)-.07)*.17+smoothstep(.05,.0,abs(fract(sq+.24)-.5)-.02)*.10)*gl*(.4+.9*noise(col.xy*3.+7.))+vec3(.05,.44,.60)*exp(-max(z,0.)*4.6)*.42*gl;a=mix(mix(.86,.97,max(A,back)),.30,gl);}
  float wet=smoothstep(.012,-.012,z)*fly*step(.0005,melt),hot=smoothstep(melt*1.5-.40,melt*1.5-.02,z*1.5+.40*noise(col.xy*9.));
  c+=vec3(.30,.88,1.)*(1.-hot)*smoothstep(0.,.2,melt)*1.5+vec3(.75,1.,1.)*exp(-pow(z/.026,2.))*step(.0005,melt)*1.5*(1.-melt);
  float nz=noise(col.xy*7.+3.)*.62+noise(col.xy*19.)*.30+.04,dw=1.-col.w,ex=smoothstep(dw-.02,dw+.03,nz);c+=warm*exp(-max(nz-dw,0.)*26.)*step(.002,dw)*1.3;
  float al=smoothstep(-.2,1.,e+vD.y*9.)*ex*mix(1.,.16,wet)*mix(1.,hot,smoothstep(0.,.25,melt))*mix(.08,1.,keep(face,22.)*keep(face2,22.)*keep(face3,22.))*keepTag(tag);return vec4(c*al,a*al);}`;
const BLAST = BOX + RAMP + `
vec4 fx(vec2 p){float up=step(0.,p.y),y=abs(p.y)/mix(sq,1.,up);vec2 q=vec2(p.x*1.25,y);float r=length(q);q.x+=(fbm(q*2.3+vec2(sd,-t*.8))-.5)*.55*r;float th=atan(q.x,q.y+.015);if(r>1.02)return vec4(0.);
  float a=noise(vec2(th*3.1+sd,r*1.3-t*1.4)),b=noise(vec2(th*8.+sd*2.,r*2.6-t*2.6)),c=noise(vec2(th*21.-sd,r*4.6-t*4.)),f=a*.46+b*.34+c*.20;
  float L=g*(.24+.92*pow(noise(vec2(th*3.1+sd*4.,7.)),1.1)+.20*noise(vec2(th*15.,sd)))*mix(.34,1.,exp(-th*th*2.2)),e=smoothstep(L,L*.30,r),fan=mix(.18,1.,exp(-th*th*3.2));
  float E=k*e*fan*(.24+1.9*smoothstep(.36,.74,f)*(1.15-.55*r)+1.1*exp(-r*r*18.))*smoothstep(cut*.95-.20,cut*.95+.06,r+.05+(b-.5)*.22);
  float cool=smoothstep(.22,.88,r/max(g,.05)+(a-.5)*.5)*.9+chill,sea=smoothstep(-.05,.05,p.y+(noise(vec2(p.x*9.+sd,t*2.))*.6+noise(vec2(p.x*23.-sd,t*3.))*.4-.5)*.10),in_=smoothstep(.0,-.16,box(cellAt(),-.12));
  return vec4(mix(blue(E)*in_*.8,duo(gold(E),blue(E),clamp(cool,0.,1.)),sea),0.);}`;
const RIPPLE = n => BOX + `
vec4 fx(vec2 p){vec2 g=mid+vec2(p.x,-p.y)*S*.5;float d=box(g,-.02),in_=smoothstep(.0,-.12,d);if(in_<=0.)return vec4(0.);float H=0.,G=0.;vec4 Z[${n}]=vec4[](${Array.from({length: n}, (_, i) => 'z' + i).join(',')});
  for(int i=0;i<${n};i++){float q=t-Z[i].z;if(q<=0.||q>1.1)continue;vec2 e=g-Z[i].xy;e+=(vec2(noise(g*2.+t*.6),noise(g*2.+7.-t*.6))-.5)*.05;float r=length(e),B=step(5.,Z[i].w),w=(1.15+1.5*B)*(1.-exp(-q*(2.2-.3*B))),am=(Z[i].w-10.*B)*.86*pow(1.-q/1.1,1.5)*smoothstep(.04,.18,w),li=.55+.65*dot(e/(r+.001),vec2(-.50,-.86));
    for(int k=0;k<2;k++){float x=(r-w*(1.-float(k)*.36))/(.011+.020*q);H+=am*exp(-x*x)*li*(1.-float(k)*.45)*step(.02,w*(1.-float(k)*.36));G+=am*exp(-pow(x+1.6,2.))*(1.-li)*.35*(1.-float(k)*.45);}}
  float v=max(H,0.),n=.55+.75*noise(g*6.-t*.6);v*=n;return vec4((vec3(.16,.66,.86)*v+vec3(.80,1.,1.)*v*v*1.1)*in_,min(.55,G)*in_);}`;
const WAVE = `vec4 fx(vec2 p){vec2 g=vec2(p.x,-p.y)*Z*.5;float r=length(g);if(k<=.003||r>Z*.5)return vec4(0.);vec2 d=g/max(r,.001);
  float n=noise(d*2.1+sd)*.52+noise(d*5.7-sd)*.30+noise(d*15.+sd*2.)*.18,L=R*(.42+1.05*n),x=r-L,st=pow(smoothstep(.34,.86,noise(d*21.+vec2(sd,r*.7-t*1.3))*.6+noise(d*47.-vec2(r*1.6-t*2.,sd))*.4),1.4),mist=fbm(g*.9+vec2(sd,-t*.5)-d*t*1.1);
  float E=k*((x>0.?exp(-x*x*9.):exp(x*1.15))*(.10+.95*st*n*1.6)+(x<0.?1.:exp(-x*2.6))*mist*mist*.75)*smoothstep(1.,.66,r/(Z*.5))*smoothstep(.1,.8,r);
  return vec4(mix(vec3(.04,.34,.95),vec3(1.,.72,.34),smoothstep(1.5,.2,r+(n-.5)*1.4)*warm)*E+vec3(.80,.96,1.)*E*E*.30,0.);}`;
const CLASH = BOX + RAMP + `vec4 fx(vec2 p){vec2 q=vec2(p.x,-p.y)*Z*.5,g=ct+q;float r=length(q);if(k<=.003)return vec4(0.);vec2 d=q/max(r,.001);float in_=smoothstep(.05,-.06,box(g,-.08));
  float n=noise(d*4.1+vec2(sd,r-t*3.))*.6+noise(d*12.-vec2(r*2.-t*5.,sd))*.4,E=k*(3.0*exp(-r*r*(7./(w*w)))+1.7*pow(n,2.2)*exp(-r*(1.5/w)));return vec4(duo(gold(E),blue(E),smoothstep(.5,2.2,r/w+(n-.5)))*in_,0.);}`;
const HEAT_V = `
in vec4 iA,iB,iC;out vec2 vUv;out vec4 vB,vC,vE;
void main(){vUv=uv;vB=iB;vC=iC;vec2 a=iA.xy,b=iA.zw,d=b-a;float L=max(length(d),.001);d/=L;float h=max(iB.x,iB.y),R=h*2.+16.+min(h,14.)*9.;
  vec2 q=vec2(mix(-R,L+R,uv.x),mix(-R,R,uv.y)),w=a+d*q.x+vec2(-d.y,d.x)*q.y;vE=vec4(q,L,R);gl_Position=projectionMatrix*viewMatrix*vec4(w,0.,1.);}`;
const HEAT_F = `
in vec4 vE;
vec4 fx(vec2 _){
  float x=clamp(vE.x/vE.z,0.,1.),d=length(vec2(vE.x-clamp(vE.x,0.,vE.z),vE.y)),h=mix(vB.x,vB.y,x),I=mix(vB.z,vB.w,x),R=vE.w;vec2 g=gl_FragCoord.xy;
  float big=smoothstep(2.,7.,h),rag=(noise(g*.075+vC.y*7.)-.5)*1.0+(noise(g*.21+vC.y*3.)-.5)*.7,H=max(h*(1.+rag*big*.70),.9),u=d/H;
  float st=noise(vec2(g.x*.15+g.y*.03,g.y*.030)+vC.y)*.6+noise(vec2(g.x*.34,g.y*.075+3.)+vC.y)*.4,q=max(d-H*.62,0.);
  float E=min(1.,h*1.35)*(mix(1.45,2.45,big)*exp(-u*u*mix(2.9,4.6,big))*(1.-big*.50*smoothstep(.46,.72,st)*smoothstep(.10,.55,u))+.50*exp(-q/(h*.42+1.2))+exp(-q/(min(h,14.)*2.1+7.))*(.075+.0085*min(h,14.)));
  E*=I*smoothstep(R,R*.45,d);return vC.x<.5?vec4(E,0.,0.,E):vec4(0.,E,0.,E);
}`;
const HEAT_OUT = RAMP + KEEP + `
vec4 fx(vec2 _){vec2 g=gl_FragCoord.xy,E=texture(map,g/vec2(1920.,1080.)).rg;if(max(E.x,E.y)<.003)return vec4(0.);E*=keep(f0,11.)*keep(f1,11.)*keep(f2,11.)*keep(f3,11.);
  float n=noise(g*.03+vec2(t*5.,-t*3.))*.55+ridge(g*.05-t*2.)*.45;E*=mix(vec2(.30+1.2*n*n),vec2(1.),smoothstep(.30,1.05,E));
  float w=smoothstep(-.25,.25,(E.y-E.x)/(E.x+E.y+.02)),a=max(E.x,E.y);return vec4(duo(gold(E.x),blue(E.y),w),min(smoothstep(.25,1.5,a)*.95,.95));}`;
/** 熱さの絵を1枚持つ筆。begin → add → end。layer を渡すと、そのまま画面へ塗る。渡さなければ絵(tex)だけ作る */
function heat(s, {cap = 2600, layer} = {}) {
  const hot = {...s.blend.PREMUL, blendEquation: THREE.MaxEquation}, scene = new THREE.Scene(), rt = new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType, depthBuffer: false});
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv);
  const [A, B, C] = ['iA', 'iB', 'iC'].map(k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; });
  const m = s.material(HEAT_F, {}, 'inst', hot); m.vertexShader = HEAT_V; const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; scene.add(mesh);
  const out = layer ? s.quad({at: [W / 2, H / 2], size: [W, H], layer, frag: HEAT_OUT, u: {map: rt.texture, f0: [0, 0, 1, 0], f1: [0, 0, 1, 0], f2: [0, 0, 1, 0], f3: [0, 0, 1, 0]}}) : null;
  let n = 0;
  s.before((t, R) => { if (n || !out) { R.setRenderTarget(rt); R.clear(); if (n) R.render(scene, s.camera); } if (out) out.on = n > 0; });
  return {tex: rt.texture, u: out?.u, begin() { n = 0; },
    /** p 点の並び、h 芯の半分の幅px、I 明るさ(1が普通、1.6で白く灼ける)、k 0金/1青、z 種 */
    add(p, h, I, k = 0, z = 0) { for (let i = 1; i < p.length && n < cap; i++) { if (I[i] <= .004 && I[i - 1] <= .004) continue; A.setXYZW(n, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]); B.setXYZW(n, h[i - 1], h[i], I[i - 1], I[i]); C.setXYZW(n, k, z, 0, 0); n++; } },
    end() { g.instanceCount = n; A.needsUpdate = B.needsUpdate = C.needsUpdate = true; }};
}
/** 額縁を1枚の絵に描く。紺の地、金の縁、大きく巻く波、隅の貝、辺の真ん中の石。飾りは少なく大きく(細かいと、縮んだ時につぶつぶに見える)。w、h はマスの数。余白は四方に .95 マス */
function frameArt(s, w, h) {
  if (min(w, h) < 1.9) { const f = .62, a = frameArt(s, w / f, h / f); return {tex: a.tex, size: a.size.map(v => v * f)}; }        // 小さい水では、飾りごと縮める
  const R = 130, M = .95, c = paper((w + 2 * M) * R, (h + 2 * M) * R), g = c.getContext('2d'); g.scale(R, R); g.translate(w / 2 + M, h / 2 + M); g.lineCap = g.lineJoin = 'round';
  const hw = w / 2 - .10, hh = h / 2 - .10, ring = o => { g.beginPath(); g.roundRect(-hw - o, -hh - o, 2 * (hw + o), 2 * (hh + o), .30 + o); };
  const st = (lw, col) => { g.lineWidth = lw; g.strokeStyle = col; g.stroke(); };
  /** 金の線。暗い縁、金、光る芯の3度塗り */
  const gold = (draw, lw) => { draw(); st(lw + .045, 'rgba(20,7,2,.90)'); draw(); st(lw, '#a9611a'); draw(); st(lw * .74, '#f0b64c'); g.save(); g.translate(-lw * .10, -lw * .16); draw(); st(lw * .30, '#fff6d2'); g.restore(); };
  ring(.17); st(.46, 'rgba(1,6,20,.96)'); ring(.175); st(.30, '#08213f'); ring(.18); st(.16, '#0f4468');
  const side = f => [[0, -hh, 0, w], [hw, 0, PI / 2, h], [0, hh, PI, w], [-hw, 0, -PI / 2, h]].forEach(([x, y, a, len]) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(1, -1); f(len / 2 - .10); g.restore(); });
  const curl = (x, y, r, dir, turn) => { for (let i = 0; i <= 26; i++) { const u = i / 26, a = -PI / 2 + u * turn * TAU, q = r * (1 - u * .78); g.lineTo(x + dir * cos(a) * q, y + sin(a) * q); } };
  side(L => { const n = max(1, Math.round((L - .85) / .66)); for (const d of [-1, 1]) for (let k = 0; k < n; k++) { const z = (L - .95) / n, x = d * (.36 + (k + .5) * z); gold(() => { g.beginPath(); g.moveTo(x - d * z * .60, .085); g.quadraticCurveTo(x - d * z * .12, .085, x + d * z * .10, .215); curl(x + d * z * .16, .205, .088, -d, 1.15); }, .048); } });
  gold(() => ring(.035), .042); gold(() => ring(.345), .078);
  side(() => { const dia = (a, b, y = .19) => { g.beginPath(); g.moveTo(-a, y); g.lineTo(0, y + b); g.lineTo(a, y); g.lineTo(0, y - b); g.closePath(); }, f = c => { g.fillStyle = c; g.fill(); }; dia(.36, .245); f('rgba(16,6,2,.95)'); dia(.325, .215); f('#e8a83e'); dia(.265, .168); f('#5a2c0a'); dia(.24, .150); f('#0a86a8');
    g.beginPath(); g.moveTo(-.24, .19); g.lineTo(0, .34); g.lineTo(0, .19); g.closePath(); f('#5fe6f2'); g.beginPath(); g.moveTo(0, .34); g.lineTo(.24, .19); g.lineTo(0, .19); g.closePath(); f('#19b9d6'); g.beginPath(); g.moveTo(-.24, .19); g.lineTo(0, .04); g.lineTo(0, .19); g.closePath(); f('#0c6f92'); dia(.085, .055, .225); f('#f2ffff'); });
  for (const [sx, sy] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { g.save(); g.translate(sx * (hw - .02), sy * (hh - .02)); g.scale(sx, sy); g.rotate(PI / 4);
    for (const d of [-1, 1]) gold(() => { g.beginPath(); g.moveTo(.06, d * .02); g.bezierCurveTo(-.02, d * .26, -.14, d * .36, -.24, d * .44); curl(-.30, d * .40, .095, -d, 1.1); }, .046);
    const petal = (a, r, wd) => { g.beginPath(); g.moveTo(.02, 0); g.bezierCurveTo(.02 + cos(a - wd) * r * .55, sin(a - wd) * r * .55, .02 + cos(a - wd * .95) * r * .98, sin(a - wd * .95) * r * .98, .02 + cos(a) * r, sin(a) * r); g.bezierCurveTo(.02 + cos(a + wd * .95) * r * .98, sin(a + wd * .95) * r * .98, .02 + cos(a + wd) * r * .55, sin(a + wd) * r * .55, .02, 0); g.closePath(); };
    for (const k of [-2, 2, -1, 1, 0]) { const a = k * .56, r = .70 - abs(k) * .065; petal(a, r, .34); st(.070, 'rgba(18,6,2,.95)'); const f = g.createRadialGradient(.02, 0, .04, .02, 0, r); f.addColorStop(0, '#04122c'); f.addColorStop(.42, '#0d4a70'); f.addColorStop(.78, '#2fb8cf'); f.addColorStop(1, '#d9fbff'); g.fillStyle = f; g.fill(); petal(a, r, .34); st(.040, '#e2a03a'); petal(a, r, .34); st(.014, '#fff2c4');
      g.beginPath(); g.moveTo(.02 + cos(a) * .16, sin(a) * .16); g.lineTo(.02 + cos(a) * r * .78, sin(a) * r * .78); st(.018, 'rgba(255,224,150,.8)'); }
    g.beginPath(); g.arc(.04, 0, .125, 0, TAU); g.fillStyle = '#1c0a02'; g.fill(); g.beginPath(); g.arc(.04, 0, .100, 0, TAU); g.fillStyle = '#efb550'; g.fill(); g.beginPath(); g.arc(.04, 0, .064, 0, TAU); g.fillStyle = '#17a9c6'; g.fill(); g.beginPath(); g.arc(.022, -.018, .022, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.restore(); }
  const x = s.texture(c, {mip: true}); x.premultiplyAlpha = true; x.flipY = false; return {tex: x, size: [w + 2 * M, h + 2 * M]};
}
/** なめらかに変わる 0〜1 の乱数 */
const h1 = n => { let x = Math.imul((n | 0) ^ 0x9E3779B9, 0x85EBCA6B); x ^= x >>> 13; x = Math.imul(x, 0xC2B2AE35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
const wave = (x, z) => { const i = floor(x), f = x - i, a = h1(i + z * 1013), b = h1(i + 1 + z * 1013); return a + (b - a) * f * f * (3 - 2 * f); };
/** 2点を結ぶ折れ線。真ん中を次々にずらす。大きく折れる所と、まっすぐな所の差を付ける */
function jag(r, a, b, amp, lv = 5) {
  let p = [a, b];
  for (let l = 0; l < lv; l++) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const [x0, y0] = p[i - 1], [x1, y1] = p[i], dx = x1 - x0, dy = y1 - y0, m = .36 + r() * .28, k = (r() - .5) * 2, o = sign(k) * abs(k) ** .7 * amp * (l ? 1 : .8); q.push([mix(x0, x1, m) - dy * o, mix(y0, y1, m) + dx * o], p[i]); } p = q; amp *= .92; }
  return p;
}
/** 筋に、道のり len と、頭がここを過ぎる順 S を付ける */
const strand = (p, h0, h9, S0, S9, more) => { const len = [0]; for (let i = 1; i < p.length; i++) len.push(len[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const T = len[p.length - 1] || 1; return {p, len, h: len.map(l => mix(h0, h9, l / T)), S: len.map(l => mix(S0, S9, l / T)), ...more}; };
/** 太い所と細い所に4倍の差を付ける */
const uneven = (f, z) => { f.h = f.h.map((h, j) => h * (.34 + 1.35 * wave(f.len[j] / 58 + 7, z) ** 1.5 + .28 * wave(f.len[j] / 19 + 3, z + 5))); return f; };
/** 幹。足元の真上をほぼまっすぐ落ちる。大きく折れる所を数か所、その間に細かい折れ */
function trunk(r, L, sway) {
  const K = Math.round(L / 112) + 1, big = Array.from({length: K + 1}, (_, i) => { const u = i / K; return [i === K ? 0 : (i % 2 ? 1 : -1) * (12 + r() * 36) * sway * min(1, (1 - u) * 5 + .35), L * (1 - u) + (i && i < K ? (r() - .5) * 44 : 0)]; });
  const p = [big[0]]; for (let i = 1; i <= K; i++) p.push(...jag(r, big[i - 1], big[i], .21, 4).slice(1)); return p;
}
/**
 * 雷1本の形。x は横、y は水面からの高さ(px)。空の L から水面の 0 へ落ちる。pw 強さ(太さと、枝と、寄り添う筋の数)
 * 返り値は筋の並び {p, h 太さ, S 頭がここを過ぎる順 0〜1.3, k 0主/1従, z 種, w 役}。同じ形を y の符号だけ変えて置くと、鏡写しになる
 */
function growBolt(seed, L, pw) {
  const r = rng(seed * 7919 + 5), out = [], main = trunk(r, L, mix(.7, 1.15, pw)), n = main.length, th = mix(.42, 1.22, pw), push = (p, h0, h9, S0, S9, k, w) => { const f = strand(p, h0 * th, h9 * th, S0, S9, {k, w, z: out.length * 1.37 + seed}); out.push(f); return f; };
  uneven(push(main, 12.5, 15, 0, 1, 0, '幹'), seed);
  const C = pw > .9 ? 7 : pw > .5 ? 5 : 2;
  for (let i = 0; i < C; i++) { const ph = r() * TAU, w = (i < 2 ? 20 : 13) + r() * (i < 2 ? 22 : 38), f = (1.1 + r() * 1.7) * L / 500, blue = i % 3 === 2, x = push(main.map(([x, y], j) => { const u = j / (n - 1), e = sin(PI * u) ** .55; return [x + (sin(u * f * TAU + ph) * w * th + (r() - .5) * 11) * e, y + (r() - .5) * 7 * e]; }), i < 2 ? 5.6 : 2.4, i < 2 ? 6 : 2.8, 0, 1, blue ? 1 : 0, '綯い'); uneven(x, seed + i * 3 + 1); }
  let side = r() < .5 ? -1 : 1; const B = Math.round(clamp(L / 56, 5, 13) * mix(.6, 1.1, pw));
  for (let i = 0; i < B; i++) { const j = floor(mix(.05, .86, (i + r() * .8) / B) * n), [x, y] = main[j], u = j / (n - 1), len = mix(215, 92, u) * (.45 + r() * .85) * mix(.6, 1.1, pw), a = (.42 + r() * .52) * side; side = -side;      // 枝。落ちる向きへ、外へ開いて細る
    const tip = [x + sin(a) * len, y - cos(a) * len * .92]; if (tip[1] < 26) tip[1] = 26 + r() * 20; const p = jag(r, [x, y], tip, .20, 4); push(p, 4.6 + r() * 2.6, .6, u, u + .18, 0, '枝');
    for (let m = 0; m < 3; m++) { const o = p[floor((.22 + r() * .55) * p.length)], l2 = len * (.24 + r() * .34), b = a + (r() < .5 ? -1 : 1) * (.35 + r() * .5); push(jag(r, o, [o[0] + sin(b) * l2, max(14, o[1] - cos(b) * l2)], .20, 3), 2.1, .5, u + .09, u + .26, m === 1 ? 1 : 0, '小枝'); } }
  return out;
}
/** 水面を這う電気の根。足元から岸まで。長さも太さも不揃いに。座標はマス。岸を越えない */
function growRoots(seed, P, n) {
  const r = rng(seed * 577 + 3), out = [], [cu, cv] = P.at, in_ = ([u, v]) => [clamp(u, P.u0 + .14, P.u1 - .14), clamp(v, P.v0 + .14, P.v1 - .14)];
  for (let i = 0; i < n; i++) { const a = (i + r() * .95) / n * TAU, c = cos(a), q = sin(a), far = min(c > 0 ? (P.u1 - cu) / c : (P.u0 - cu) / (c || -1e-6), q > 0 ? (P.v1 - cv) / q : (P.v0 - cv) / (q || -1e-6)), l = far * (.42 + r() ** .7 * .56), p = jag(r, [cu + c * .16, cv + q * .16], [cu + c * l, cv + q * l], .20, 4).map(in_), w = .55 + r() * r() * 1.1;
    out.push(uneven(strand(p, 5.6 * w, 1.0, 0, l, {k: i % 3 === 2 ? 1 : 0, z: i * 1.9 + seed}), seed + i)); const m = 1 + floor(r() * 2 + l * .5); for (let b = 0; b < m; b++) { const j = floor((.25 + r() * .5) * p.length), o = p[j], e = a + (r() < .5 ? -1 : 1) * (.5 + r() * .5), d = l * (.22 + r() * .34), S0 = l * j / p.length; out.push(strand(jag(r, o, [o[0] + cos(e) * d, o[1] + sin(e) * d], .20, 3).map(in_), 2.8 * w, .5, S0, S0 + d, {k: r() < .4 ? 1 : 0, z: i * 1.9 + b * .7 + 3 + seed})); } }
  return out;
}
/** 鏡を割る。落ちた所から縁まで、大きい板と細い板を混ぜる。返り値は [[u,v],...] の並び。ぜんぶ合わせると元の四角になる */
function fracture(seed, P, step) {
  const r = rng(seed * 131 + 9), g = .10, X0 = P.u0 + g, X1 = P.u1 - g, Y0 = P.v0 + g, Y1 = P.v1 - g, [cu, cv] = P.at, corner = [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]].map(([x, y]) => atan2(y - cv, x - cu)).sort((a, b) => a - b), th = [];
  corner.forEach((a, i) => { const b = i < 3 ? corner[i + 1] : corner[0] + TAU, n = max(2, Math.round((b - a) / step)); for (let k = 0; k < n; k++) th.push(a + (b - a) * (k + (k ? (r() - .5) * .66 : 0)) / n); });
  const far = a => { const c = cos(a), s = sin(a); return min(c > 0 ? (X1 - cu) / c : c < 0 ? (X0 - cu) / c : 99, s > 0 ? (Y1 - cv) / s : s < 0 ? (Y0 - cv) / s : 99); };
  const F = [.17, .42, .72, 1], G = F.length, pt = th.map(a => F.map((f, j) => { const b = j < G - 1 ? a + (r() - .5) * .20 : a, R = far(b) * (j < G - 1 ? f + (r() - .5) * .15 : corner.includes(a) ? .955 : 1); return [cu + cos(b) * R, cv + sin(b) * R]; })), N = th.length, out = [];
  for (let i = 0; i < N; i++) { const a = pt[i], b = pt[(i + 1) % N]; out.push([[cu, cv], a[0], b[0]]); for (let j = 0; j < G - 1; j++) { const q = [a[j], a[j + 1], b[j + 1], b[j]]; if (r() < .30) out.push(q); else if (r() < .5) out.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); else out.push([q[0], q[1], q[3]], [q[1], q[2], q[3]]); } }
  return out;
}
const VIEW = [0, .74, .67], unit = v => { const l = hypot(...v); return v.map(x => x / l); }, HG = unit([-.10, .30, .95]), HB = unit([.12, .95, -.28]);      // 見る向き、金に光る面の向き、水色に光る面の向き
/** 砕けた鏡の1枚ずつの予定。跳ね上がり、すぐ落ちて、いちばん遠い角(切っ先)から水に刺さる。外へ飛ぶ小さい物は、宙で光の粒にほどける */
function shardPlan(P) {
  const r = rng(977 + P.i * 131), hero = Array.from({length: Math.round(4 + 15 * P.pw)}, (_, i) => {      // 手前へ大きく飛ぶ板。爆ぜる光の前を横切って、宙でほどける
    const a = (i + r() * .8) / Math.round(4 + 15 * P.pw) * TAU, z = (i % 4 === 1 ? .52 + r() * .26 : .16 + r() * .24) * mix(.55, 1, P.pw), n = r() < .5 ? 3 : 4, th0 = r() * TAU, v = Array.from({length: n}, (_, k) => { const b = th0 + (k + (r() - .5) * .55) / n * TAU, l = z * (.62 + r() * .75); return [cos(b) * l, sin(b) * l * .8]; });
    let far = 0, R = 9; for (let k = 0; k < n; k++) { const [x0, y0] = v[k], [x1, y1] = v[(k + 1) % n]; R = min(R, abs(x0 * y1 - x1 * y0) / (hypot(x1 - x0, y1 - y0) || 1)); if (hypot(x0, y0) > hypot(...v[far])) far = k; }
    const d0 = .45 + r() * .35, out = (1.5 + r() * 2.3) * mix(.45, 1, P.pw), c = [P.at[0] + cos(a) * d0, P.at[1] + sin(a) * d0];
    return {hero: 1, c, v, d: 0, R: R * 80, phi: atan2(v[far][1], v[far][0]), len: hypot(...v[far]), top: z, area: z * z, lands: false, to: [c[0] + cos(a) * out, c[1] + sin(a) * out], F: .46 + r() * .24, yaw: (r() - .5) * 5, T: P.boom + r() * .02, H: (1.0 + 2.6 * r()) * mix(.5, 1, P.pw), spin: (r() < .5 ? -1 : 1) * (2.4 + r() * 6), tilt: 0, j: r(), th: .018 + r() * .014};
  });
  const late = P.last.map(([u, v, tl], i) => { const z = [.66, .50, .58][i % 3] * mix(.55, 1, P.pw), q = [[[z, 0], [-z * .55, z * .42], [-z * .72, -z * .18], [-z * .20, -z * .46]], [[z, 0], [-z * .40, z * .52], [-z * .66, -z * .30]], [[z, 0], [z * .05, z * .34], [-z * .80, z * .22], [-z * .46, -z * .38]]][(i + P.i) % 3], F = 1.25, phi = 0; return {hero: 1, late: 1, c: [u - .5, v - .2], v: q, d: 0, R: z * 26, phi, len: z, top: z * .72, area: z * z, lands: true, to: [u, v], F, yaw: PI / 2 + (r() - .5) * .7 + TAU, T: tl - F, H: 13, spin: TAU * 2 + PI / 2 + (r() - .5) * .4, tilt: 0, j: r(), th: .020}; });
  return fracture(41 + P.i * 7, P, P.pw > .9 ? .44 : .56).map(q => {
    const n = q.length, c = [0, 1].map(k => q.reduce((a, p) => a + p[k], 0) / n), v = q.map(p => [p[0] - c[0], p[1] - c[1]]), dc = [c[0] - P.at[0], c[1] - P.at[1]], d = hypot(...dc), a = atan2(dc[1], dc[0]) + (r() - .5) * .7;
    let R = 9, far = 0; for (let k = 0; k < n; k++) { const [x0, y0] = v[k], [x1, y1] = v[(k + 1) % n]; R = min(R, abs(x0 * y1 - x1 * y0) / (hypot(x1 - x0, y1 - y0) || 1)); if (hypot(x0, y0) > hypot(...v[far])) far = k; }
    const phi = atan2(v[far][1], v[far][0]), len = hypot(...v[far]), area = abs(v.reduce((e, p, k) => { const w = v[(k + 1) % n]; return e + p[0] * w[1] - p[1] * w[0]; }, 0)) / 2, top = max(...v.map(([x, y]) => -(x * cos(phi) + y * sin(phi))));
    const lands = area > .15 || r() < .30, F = (.31 + r() * .17) * mix(1, .86, min(1, d / 3)), out = lands ? .15 + r() * .75 : .9 + r() * 1.5, to = [c[0] + cos(a) * out, c[1] + sin(a) * out]; if (lands) { to[0] = clamp(to[0], P.u0 + .35, P.u1 - .35); to[1] = clamp(to[1], P.v0 + .35, P.v1 - .30); }
    const face = PI / 2 + (r() - .5) * 1.5 + (r() < .5 ? PI : 0); let yaw = face - phi; while (yaw > PI) yaw -= TAU; while (yaw < -PI) yaw += TAU;      // 刺さった時に、面がこちらを向く
    return {c, v, d, R: R * 80, phi, len, top, area, lands, to, F, yaw, T: P.boom + d * .013 + r() * .012, H: mix(3.3, 1.2, min(1, d / 2.8)) * (.40 + .80 * r()) * mix(1.12, .75, min(1, area / .6)) * mix(.62, 1, P.pw), spin: (r() < .5 ? 0 : 1) * TAU + PI / 2 + (r() - .5) * .75, tilt: (r() - .5) * .40, j: r(), th: .014 + r() * .014};
  }).concat(hero, late);
}
/** 破片の今。u, v, z(真ん中の高さ、マス)、向き(th 倒れ、ps 回り)、al 濃さ、melt 溶け具合 */
function shardAt(o, t) {
  const q = t - o.T; if (q <= 0) return o.hero ? null : {u: o.c[0], v: o.c[1], z: 0, th: o.tilt * seg(t, HIT + .010, HIT + .03), ps: 0, al: 1, melt: 0, x: 0, q};
  const x = min(1, q / o.F); if (o.late && x < .42) return null; const e = 1 - (1 - x) ** 1.8, a = .40, h = x < a ? 1 - (1 - x / a) ** 2.3 : 1 - ((x - a) / (1 - a)) ** 2.1, w = max(0, q - o.F), th = o.spin * (1 - (1 - x) ** 1.35) + (w > 0 ? .13 * exp(-w * 13) * sin(w * 62) : 0);
  if (!o.lands) { const al = 1 - seg(x, .40, 1); return al <= .01 ? null : {u: mix(o.c[0], o.to[0], e), v: mix(o.c[1], o.to[1], e), z: o.H * h * 1.1 + o.len * .3 * x, th, ps: o.yaw * e, al, melt: 0, x, q}; }
  const sink = w > 0 ? o.len * .58 * (1 - exp(-w * 32)) + max(0, w - .05) ** 1.25 * 3.4 : 0, z = o.H * h + o.len * .94 * smooth(x) - sink, melt = smooth(seg(w, .04, .28)) * .999 + (w > 0 ? .001 : 0);
  return z < -o.top - .05 || melt > .99 ? null : {u: mix(o.c[0], o.to[0], e), v: mix(o.c[1], o.to[1], e), z, th, ps: o.yaw * e, al: 1, melt, x, q};
}
/** 面の向き(3つの成分) */
const normalOf = (o, m) => { const a = o.phi + m.ps, S = sin(m.th); return [cos(a) * S, sin(a) * S, cos(m.th)]; };
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** 光の返し。正は金、負は水色 */
const shine = n => clamp(1.12 * abs(dot3(n, HG)) ** 16 - 1.05 * abs(dot3(n, HB)) ** 16, -1, .999);
function shards(s, G, side) {
  const P = G.P, all = G.shards, back_ = o => !o.hero && o.c[1] < P.at[1] + .1, N = all.reduce((a, o) => a + o.v.length * 9, 0), g = new THREE.BufferGeometry(), at = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(N * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, PO = at('position', 3), UV = at('aUv', 2), CO = at('aC', 4), DO = at('aD', 4), EO = at('aE', 3);
  const mat = s.material(SHARD, {...G.base, back: 0, lg: 0, lb: 0, face: [0, 0, 1, 0], face2: [0, 0, 1, 0], face3: [0, 0, 1, 0], tag: [0, 0, 1, 0]}, 'ribbon'); mat.vertexShader = SHARD_V; const mesh = s.put(g, mat, side), u = s.bind(mat), A = s.actor.A;
  s.tick(t => {
    mesh.visible = t >= HIT + .010; if (!mesh.visible) return;
    const b = t - P.boom; G.sky(u, t); if (b > 0) u.ta = 0; u.back = b > 0 ? exp(-b * 7.5) * mix(.5, 1, P.pw) : 0; u.lg = b > 0 ? (.16 + 1.0 * exp(-b * 5)) * mix(.5, 1, P.pw) : 0; u.lb = b > 0 ? (.22 + .9 * exp(-b * 3.4)) * mix(.5, 1, P.pw) : 0; u.tag = [A.at[0], A.at[1], A.k, seg(b, 0, .1)]; if (P.who) u.face = [...P.who.at, P.who.k, seg(b, .04, .14)]; P.beside?.forEach((o, i) => { u[i ? 'face3' : 'face2'] = [...o.at, o.k, seg(b, .04, .14)]; });
    let n = 0; const crack = seg(t, HIT + .010, HIT + .03), put = (e, U, V, L, al, ed, ra, z, sd, melt, li, N3) => { PO.setXYZ(n, e[0], e[1], 0); UV.setXY(n, ed, ra); CO.setXYZW(n, U, V, L, al); DO.setXYZW(n, z, sd, melt, li); EO.setXYZ(n, ...N3); n++; };
    const now = all.map(o => [o, shardAt(o, t)]).filter(([o, m]) => m && (side === 'floor') === (m.q <= 0 || back_(o))).sort((a, b) => a[1].v - b[1].v);      // ひびの間は、全部を駒の下に敷く
    for (const [o, m] of now) {
      const nn = normalOf(o, m), fv = dot3(nn, VIEW), sg = fv < 0 ? -1 : 1, near = cellPx(m.u, m.v) / 97.4, ca = cos(o.phi), sa = sin(o.phi), a = o.phi + m.ps, cb = cos(a), sb = sin(a), cT = cos(m.th), sT = sin(m.th), gap = (1 - .022 * crack) * (o.hero && !o.late ? 1 + .5 * sin(PI * min(1, m.x * 1.1)) : 1);
      const L = o.late ? (sg0 => (sg0 < 0 ? -1 : 1) * max(.42, abs(sg0)))(shine(nn)) : m.q > 0 ? shine(nn) * seg(m.q, .01, .05) : 1.001 + crack * mix(.35, 1, P.pw), sm = [nn[0] * 1.5, nn[1] * 1.5], NN = m.q > 0 ? nn.map(x => x * sg) : [o.j, o.j * .37, 1];
      const pj = ([x, y], h) => { const al = (x * ca + y * sa) * gap, be = (-x * sa + y * ca) * gap, U = al * cT * cb - be * sb + nn[0] * h, V = al * cT * sb + be * cb + nn[1] * h, Z = m.z - al * sT + nn[2] * h, e = ground(m.u + U, m.v + V); return [e[0], e[1] - Z * 78 * near, Z]; };
      const hv = m.q > 0 ? o.th * sg : 0, O = pj([0, 0], hv), K = o.v.map(p => pj(p, hv)), J = m.q > 0 ? o.v.map(p => pj(p, -hv)) : null, U = o.c[0] + sm[0], V = o.c[1] + sm[1], turn = K.reduce((e, p, k) => { const w = K[(k + 1) % K.length]; return e + p[0] * w[1] - p[1] * w[0]; }, 0);
      if (J) for (let k = 0; k < K.length; k++) { const w = (k + 1) % K.length, A0 = K[k], A1 = K[w], B0 = J[k], B1 = J[w], c2 = (A1[0] - A0[0]) * (B0[1] - A0[1]) - (A1[1] - A0[1]) * (B0[0] - A0[0]); if (c2 * turn > 0) continue;      // 見えている側の、厚みの面だけ
        const ex = A1[0] - A0[0], ey = A1[1] - A0[1], li = clamp(.12 + .95 * max(0, (turn > 0 ? -1 : 1) * -ex / (hypot(ex, ey) || 1))), e = (p, q) => put(p, U, V, L, m.al, q, 1, p[2], 1, m.melt, li, NN); e(A0, 1); e(A1, 1); e(B0, 0); e(A1, 1); e(B1, 0); e(B0, 0); }
      for (let k = 0; k < K.length; k++) { const w = (k + 1) % K.length, p = o.v[k], q = o.v[w]; put(O, U, V, L, m.al, 1, o.R, O[2], 0, m.melt, m.x, NN); put(K[k], U + p[0], V + p[1], L, m.al, 0, o.R, K[k][2], 0, m.melt, m.x, NN); put(K[w], U + q[0], V + q[1], L, m.al, 0, o.R, K[w][2], 0, m.melt, m.x, NN); }
    }
    g.setDrawRange(0, n); PO.needsUpdate = UV.needsUpdate = CO.needsUpdate = DO.needsUpdate = EO.needsUpdate = true;
  });
}
const GLINT = `vec4 fx(vec2 p){vec2 a=abs(p);float s=pow(max(1.-a.x,0.),3.)*exp(-a.y*a.y*2200.*(.25+a.x))+pow(max(1.-a.y,0.),3.)*exp(-a.x*a.x*2600.*(.25+a.y))*.8+exp(-dot(p,p)*34.)*.9;return vec4((col*s*1.3+vec3(1.)*s*s*1.2)*gain,0.);}`;
const DUST = `vec4 fx(vec2 p){float y=abs(p.y)/max(1.-abs(p.x),.02),a=smoothstep(1.,.1,y)*smoothstep(1.,.2,abs(p.x));return vec4((col*a*1.3+vec3(1.)*a*a*.9)*gain,0.);}`;
const MIST = `vec4 fx(vec2 p){float r=length(p);if(r>1.)return vec4(0.);vec2 q=p*1.5+vec2(id*7.3,-t*.32);float n=fbm(q+fbm(q*1.8+3.)*.9),a=pow(smoothstep(.28,.86,n),1.3)*pow(1.-r,1.2)*gain;return vec4(col*a,a*.12);}`;
const DROP = `vec4 fx(vec2 p){float r=length(vec2(p.x+.12,p.y*(1.+.5*smoothstep(-.6,.8,p.x))));return vec4(col*exp(-r*r*5.)*1.2*gain+vec3(1.)*exp(-r*r*26.)*gain*.9,0.)*smoothstep(1.,.7,length(p));}`;
const mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), inOut = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
function build(s) {
  const {A, B, C} = s.actor, found = survey(CASTER), Q = plan(found ?? POOLS); A.cell(...CASTER); B.cell(...ALLY);
  if (found) for (const n of ['C', 'D', 'E', 'F']) if (foe(n)) s.actor[n]?.cell(...foe(n));        // 水に入っていない敵も、本当のマスに立たせておく
  for (const P of Q) { P.who = P.foe ? s.actor[P.foe] : null; P.who?.cell(...P.at); }
  const 鏡 = Q.filter(P => P.own), wet = Q.filter(P => P.who), gains = wet.filter(P => P.gets), pops = wet.filter(P => P.had > 0), OPEN = [-999, 999, -999, 999], NONE = [9990, 9991, 9990, 9991]; gains.forEach((P, n) => { P.nth = n; });
  if (found) for (const P of 鏡) P.beside = [...wet.filter(o => o !== P).map(o => o.who), A].filter(o => abs(o.cellAt[0] - P.mid[0]) < P.w / 2 + 2 && abs(o.cellAt[1] - P.mid[1]) < P.h / 2 + 2).slice(0, 2);
  /** 溜めの高まり 0〜1。当たりまで、ずっと速く上がり続ける */
  const rise = (t, from, pow = 2.2) => t >= HIT ? 1 : seg(t, from, HIT) ** pow;
  if (found) Q.filter(P => P.wash).forEach(P => { const cells = poolAt(...P.cell).map(([u, v]) => [u, v, -4]); onBoard(() => 水.pool(s, {cells, out: 99, burst: 0, seed: 5 + P.i})); });
  else Q.forEach(P => { const cells = []; for (let u = P.u0; u < P.u1; u++) for (let v = P.v0; v < P.v1; v++) cells.push([u, v, -4]); 水.pool(s, {cells, out: 99, burst: 0, seed: 5 + P.i}); });
  const under = 鏡.map(P => s.decal({cell: P.mid, size: P.wide + 5, frag: `vec4 fx(vec2 p){float r=length(p)*(.94+.12*noise(p*3.+sd)),a=k*smoothstep(1.,.25,r);return vec4(vec3(.004,.014,.034)*a,a);}`, u: {k: 0, sd: P.sd}}));
  const spill = Q.map(P => s.decal({cell: P.at, size: 9 * mix(.6, 1, P.pw), frag: `vec4 fx(vec2 p){float r=length(p);if(r>1.||k<=.003)return vec4(0.);float n=fbm(p*3.2+vec2(sd,t*.12)),E=k*(exp(-r*r*7.)-.0009)*(.45+1.1*n)*smoothstep(1.,.7,r);vec3 c=mix(vec3(.05,.34,.80),vec3(1.,.50,.13),warm*(.35+.65*n));c.g=max(c.g,(c.r+c.b)*.50);return vec4(c*E,0.);}`, u: {k: 0, warm: 0, sd: P.sd}}));
  const stood = 鏡.find(P => P.wade), circle = size => sigil(s, {cell: () => A.cellAt, size, emblem: '鏡', T0: 0, HIT, T1: 2.5, seed: 4, whirl: 28, draw: .78, gather: .7, power: .38, curtain: .5});
  if (!stood) circle(3.9);
  const inner = heat(s, {cap: 6400});
  const BEATS = 9, glass = 鏡.map(P => {
    const f = P.who, S = P.wide + 2.1, a = P.at, r = rng(613 + P.i * 17), T = Array.from({length: BEATS}, (_, n) => HIT - .66 * .735 ** n);                    // 稲光の時刻。間がどんどん詰まる
    const spot = T.map((_, n) => { const e = n * 2.4 + r() * 1.2, q = .45 + r() * .9; return [clamp(a[0] + cos(e) * q, P.u0 + .5, P.u1 - .5), clamp(a[1] + abs(sin(e)) * q * 1.5 + .4, P.v0 + .5, P.v1 - .4)]; });
    const base = {bx: P.bx, ct: a, mid: P.mid, S, sw: 0, sd: P.sd, l0: [0, 0, 0, 1], l1: [0, 0, 0, 1], l2: [0, 0, 0, 1], heat: inner.tex, tmap: (f ?? C).u.map, tk: f ? [f.at[0], f.at[1], f.k, f.foot[1]] : [0, 0, 1, 0], ta: 0};
    const beat = (n, t) => { const q = t - T[n]; return q < 0 ? 0 : min(1, q * 60) * exp(-q * mix(6, 17, n / (BEATS - 1))) * mix(.42, 1.30, n / (BEATS - 1)) * mix(.35, 1, P.pw); };
    const sky = (u, t) => { u.sw = 6.4 * rise(t, .44, 2.2) + (t > HIT ? .6 : 0); const L = [0, 1, 2].map(j => { let k = 0, at = spot[j]; for (let n = j; n < BEATS; n += 3) { const b = beat(n, t); if (b > k) { k = b; at = spot[n]; } } return [...at, k, 1.05]; }); if (t > HIT) L[0] = [a[0], a[1] + .4, 1.1 * exp(-max(0, t - P.boom) * 2.2) * P.pw, 1.3]; [u.l0, u.l1, u.l2] = L; u.ta = f ? .95 * smooth(seg(t, .56, .72)) * (1 - smooth(seg(t, 1.12, 1.30))) : 0; };
    return {P, base, sky, beat, spot, art: frameArt(s, P.w, P.h), shards: shardPlan(P), ga: atan2((P.gate[1] - P.mid[1]) / P.h, (P.gate[0] - P.mid[0]) / P.w), S};
  });
  const fire = Q.map(P => P.bare ? null : s.decal({cell: P.mid, size: P.wide + 1, frag: ENERGY, u: {...(P.own ? glass[P.i].base : {...glass[P.host].base, ct: P.at, sd: P.sd}), S: P.wide + 1, k: 0, eat: 0, wr: 0, hot: 1}}));
  const RN = 13, rings = glass.map(({P, shards}) => { const z = {}, rr = rng(733 + P.i), big = shards.filter(o => o.lands && !o.late).sort((a, b) => b.area - a.area).slice(0, 6), lt = shards.filter(o => o.late); for (let k = 0; k < RN; k++) { const o = big[k - 3]; z['z' + k] = k > 8 ? (P.gets && k < 12 ? [...P.at, LATE[k - 9][0] + .02, 1.1 * LATE[k - 9][1]] : (o => o ? [...o.to, o.T + o.F, 10 + 1.25] : [mix(P.u0 + .5, P.u1 - .5, rr()), mix(P.v0 + .7, P.v1 - .5, rr()), 1.98 + (k - 9) * .27 + rr() * .1, .62])(lt[P.gets ? k - 12 : k - 9])) : k === 0 ? [...P.gate, ARR, 1.5] : k === 1 ? [...P.gate, ARR + .07, 1.0] : k === 2 ? (P.who ? [...P.at, P.boom + .52, 1.0] : [0, 0, 99, 0]) : o ? [...o.to, o.T + o.F, .42 + min(.4, o.area)] : [0, 0, 99, 0]; } const S = P.wide + 1; return s.decal({cell: P.mid, size: S, frag: RIPPLE(RN), u: {bx: P.bx, mid: P.mid, S, ...z}}); });
  glass.forEach(G => { const {P} = G; G.d = s.decal({cell: P.mid, size: G.S, frag: GLASS, u: {...G.base, dir: P.dir, ext: P.ext, ga: G.ga, art: G.art.tex, asz: G.art.size, sweep: 0, fr: 0, fh: 0, glass: 1, burn: 0, lum: 1}}); });
  if (stood) circle(clamp(2 * min(CASTER[0] - stood.u0, stood.u1 - CASTER[0], CASTER[1] - stood.v0, stood.v1 - CASTER[1]) + .1, 2.3, 3.9));
  glass.forEach(G => shards(s, G, 'floor'));
  const clash = Q.map(P => s.decal({cell: P.at, size: P.wide * 2 + 1, frag: CLASH, u: {bx: P.bare ? OPEN : P.bx, ct: P.at, Z: P.wide * 2 + 1, k: 0, w: 1, sd: P.sd}}));
  const waves = Q.map(P => { const Z = 12 * mix(.55, 1, P.pw); return {d: s.decal({cell: P.at, size: Z, frag: WAVE, u: {R: 0, k: 0, warm: 1, sd: P.sd, Z}}), w: s.warp({at: P.foot, size: [1000 * P.k * P.pw, 700 * P.k * P.pw], u: {R: 0, k: 0}, frag: `vec4 fx(vec2 p){float r=length(p);if(r>1.)return vec4(0.);float x=(r-R)/(.07+R*.12);return vec4(-p/max(r,.001)*x*exp(-x*x)*2.2*k*smoothstep(1.,.8,r),0.,0.);}`})}; });
  const blasts = Q.map(P => s.quad({at: P.foot, size: [820 * P.k * mix(.45, 1, P.pw), 1080 * P.k * mix(.45, 1, P.pw)], layer: 'floor', frag: BLAST, u: {bx: P.bare ? NONE : P.bx, k: 0, g: 0, cut: 0, sq: .56, chill: 0, sd: P.sd * 1.37}}));
  const low = heat(s, {cap: 9000, layer: 'floor'});
  鏡.forEach(P => s.particles(Math.round(4 + 10 * P.pw), 151 + P.i, r => { const g = ground(mix(P.u0 + .4, P.u1 - .4, r()), mix(P.v0 + .3, P.v1 - .8, r())), T = P.boom + .10 + r() * .55, L = 1.0 + r() * .8, z = (190 + r() * 230) * mix(.6, 1, P.pw) * P.k, up = 60 + r() * 130, dx = (r() - .5) * 60; return t => { const x = (t - T) / L; if (x <= 0 || x >= 1) return null; return {x: g[0] + dx * x, y: g[1] - 30 - up * (1 - (1 - x) ** 1.7), size: z * (.6 + .5 * x), color: [.20, .52, .70], gain: .62 * mix(.7, 1, P.pw) * min(1, x * 7) * (1 - x) ** 1.2}; }; }, {frag: MIST, layer: 'floor'}));
  鏡.forEach(P => s.particles(Math.round(10 + 50 * P.pw), 281 + P.i, r => { const g = ground(mix(P.u0 + .35, P.u1 - .35, r()), mix(P.v0 + .35, P.v1 - .30, r())), T = P.boom + .40 + r() * 1.0, L = .8 + r() * 1.0, z = 14 + r() ** 3 * 52, w = 5 + r() * 8, ph = r() * TAU, c = r() < .30 ? PAL.金 : PAL.海; return t => { const q = t - T, x = q / L; if (q <= 0 || x >= 1) return null; const tw = max(0, sin(q * w + ph)) ** 3; return tw < .02 ? null : {x: g[0] + sin(q * 1.3 + ph) * 3, y: g[1] + 5 * x, size: z * (.4 + .6 * tw), spin: .15 * sin(ph), color: mix3(c.mid, c.core, tw * .5), gain: 1.7 * tw * (1 - x) ** .6 * min(1, q * 8)}; }; }, {frag: GLINT, layer: 'floor'}));
  鏡.forEach(P => s.particles(Math.round(12 + 74 * P.pw), 31 + P.i, r => { const T = HIT - .62 * r() ** 1.5, g0 = ground(mix(P.u0 + .2, P.u1 - .2, r()), mix(P.v0 + .2, P.v1 - .2, r())), v = 330 + r() * 620, z = 3 + r() ** 3 * 7, c = r() < .35 ? PAL.金 : PAL.海; return t => { const q = t - T; if (q <= 0 || t > P.boom) return null; const up = v * q * q * 1.7 + 18 * q; return {x: g0[0], y: g0[1] - up, size: z * 1.6, wide: z, stretch: 2.2, color: c.mid, gain: 1.5 * min(1, q * 12)}; }; }, {frag: DUST, layer: 'floor'}));
  Q.forEach(P => s.particles(Math.round(18 + 104 * P.pw), 71 + P.i, r => { const r0 = r() ** 2, a = (r() + r() - 1) * 1.05, v = (130 + r() ** 1.5 * 470) * mix(.6, 1, P.pw), g0 = ground(P.at[0] + (r() - .5) * 1.9, P.at[1] + (r() - .5) * 1.7), T = P.boom + r() * .05, L = .45 + r() * .60, z = 4 + r() ** 3 * 11, c = r() < .28 ? PAL.金 : PAL.海, fall = 260 + r() * 260;
    return t => { const q = t - T, x = q / L; if (q <= 0 || x >= 1) return null; const d = v * blast(q, 6.5); return {x: g0[0] + sin(a) * d, y: g0[1] - cos(a) * d + fall * max(0, q - .10) ** 2, size: z * 1.7 * (1 - .4 * x), wide: z * (1 - .5 * x), stretch: 3.2, color: mix3(c.mid, c.core, .35 * r0), gain: (.9 + .8 * r0) * (1 - x) ** 1.3 * smooth(seg(d, 24, 130))}; }; }, {frag: DUST}));
  Q.forEach(P => s.particles(Math.round(22 + 118 * P.pw), 131 + P.i, r => { const a = r() * TAU, far = (1.2 + r() ** 1.6 * 2.9) * mix(.5, 1, P.pw), hh = 40 + r() ** 1.4 * 170, T = P.boom + r() * .03, L = .30 + r() * .34, z = 3.5 + r() ** 3 * 10, sp = .45 + r() * .5; return t => { const q = t - T, x = q / L; if (q <= 0 || x >= 1) return null; const d = sp + far * (1 - (1 - x) ** 2), g = ground(P.at[0] + cos(a) * d, P.at[1] + sin(a) * d); return {x: g[0], y: g[1] - hh * P.k * 4 * x * (1 - x) - 4, size: z * 1.5, wide: z * (1 - .4 * x), stretch: 2.6, color: PAL.海.mid, gain: 1.5 * min(1, x * 6) * (1 - x) ** .7}; }; }, {frag: DUST}));
  鏡.forEach(P => s.particles(Math.round(10 + 60 * P.pw), 91 + P.i, r => { const g0 = ground(mix(P.u0, P.u1, r()), mix(P.v0 + .2, P.v1, r())), up = 50 + r() * 230, T = P.boom + .24 + r() * 1.15, L = .7 + r() * .8, v = up / L * (.8 + r() * .3), z = 3.2 + r() ** 3 * 7, w = 4 + r() * 4, ph = r() * TAU, sw = 8 + r() * 16, c = r() < .4 ? PAL.金 : PAL.海;
    return t => { const q = t - T, x = q / L; if (q <= 0 || x >= 1) return null; const tw = .5 + .5 * sin(q * w + ph), X = g0[0] + sin(q * 1.7 + ph) * sw, Y = g0[1] - up + v * q, off = P.who ? smooth(seg(hypot(X - P.who.at[0], Y - P.who.at[1]), 42 * P.who.k, 74 * P.who.k)) : 1; return {x: X, y: Y, size: z * (1.6 + .8 * tw), wide: z * (.7 + .3 * tw), spin: .35 * sin(q * 1.3 + ph), color: mix3(c.mid, c.core, tw * .8), gain: off * (.25 + 1.4 * tw * tw) * smooth(min(1, q * 5)) * (1 - x) ** .8}; }; }, {frag: DUST}));
  wet.forEach((P, n) => { P.mark = mark(s, P.gets ? {actor: P.who, on: [[STAB, 2, ground(P.at[0] + 1.05, P.at[1] + .95)]], arc: 18, fly: .26, seed: 11 + n} : {actor: P.who, on: [[0, P.had, '始め']], burst: POP, seed: 11 + n}); });
  glass.forEach(G => shards(s, G, 'front'));
  Q.forEach(P => 光.sparks(s, {cell: P.at, T: P.boom, n: Math.round(14 + 84 * P.pw), reach: 1.4 + 2.2 * P.pw, up: 300 + 380 * P.pw, w: 1.1, life: .85, pal: P.i % 2 ? PAL.海 : PAL.金, seed: 47 + P.i}));
  glass.forEach(({P, shards}) => { const big = shards.filter(o => o.area > .045);
    s.particles(big.length, 201 + P.i, (r, i) => { const o = big[i], z = (46 + 90 * min(1, o.area * 2.2)) * mix(.6, 1, P.pw); return t => { const q = t - o.T; if (q < .03 || q > o.F) return null; const m = shardAt(o, t); if (!m) return null; const L = abs(shine(normalOf(o, m))); if (L < .62) return null; const g = ground(m.u, m.v); return {x: g[0], y: g[1] - m.z * 78 * P.k, size: z * (.5 + .5 * L), spin: .2 * o.j, color: shine(normalOf(o, m)) > 0 ? PAL.金.mid : PAL.海.mid, gain: 1.5 * smooth(seg(L, .62, .95))}; }; }, {frag: GLINT});
    const land = shards.filter(o => o.lands); s.particles(land.length * 6, 221 + P.i, (r, i) => { const o = land[i % land.length], T = o.T + o.F, a = r() * TAU, d = 12 + r() * 34, hh = 22 + r() * 62 * min(1.3, .5 + o.area * 2), L = .20 + r() * .20, z = 2.4 + r() ** 2 * 4.4, g = ground(...o.to); return t => { const x = (t - T) / L; if (x <= 0 || x >= 1) return null; return {x: g[0] + cos(a) * d * x, y: g[1] + sin(a) * d * .5 * x - hh * 4 * x * (1 - x), size: z * 2, wide: z * 1.3, stretch: 1.6, color: PAL.海.mid, gain: 1.1 * (1 - x) ** .6}; }; }, {frag: DROP}); });
  glass.forEach(({P, shards}) => { const lt = shards.filter(o => o.late); s.particles(lt.length * 26, 231 + P.i, (r, i) => { const o = lt[i % lt.length], T = o.T + o.F, a = r() * TAU, d = 14 + r() * 44, hh = (34 + r() ** 1.6 * 92) * mix(.6, 1, P.pw), L = .30 + r() * .26, z = 3 + r() ** 2 * 6, g = ground(...o.to); return t => { const x = (t - T) / L; if (x <= 0 || x >= 1) return null; return {x: g[0] + cos(a) * d * x, y: g[1] + sin(a) * d * .5 * x - hh * 4 * x * (1 - x), size: z * 2.2, wide: z * 1.3, stretch: 1.8, color: i % 5 ? PAL.海.mid : PAL.金.mid, gain: 1.4 * (1 - x) ** .6}; }; }, {frag: DROP}); });
  glass.forEach(({P, shards}) => { const lt = shards.filter(o => o.late); s.particles(lt.length, 237 + P.i, (r, i) => { const o = lt[i]; return t => { const m = shardAt(o, t), v = shardAt(o, t - .03); if (!m || !v || m.x >= 1) return null; const a = ground(m.u, m.v), b = ground(v.u, v.v), z0 = a[1] - m.z * 78 * P.k, l = min(230, abs((v.z - m.z) * 78) * 3.4); return {x: a[0] + (b[0] - a[0]), y: z0 - l * .5, size: l, wide: 9 * P.k, spin: PI / 2, color: PAL.海.mid, gain: 1.1 * seg(m.x, .5, .8)}; }; }, {frag: `vec4 fx(vec2 p){float x=p.x*.5+.5,y=abs(p.y)/max(pow(1.-x,.7)*smoothstep(0.,.06,x),.02);return vec4((col*smoothstep(1.,.1,y)+vec3(.8)*smoothstep(.4,0.,y))*gain*(1.-x),0.);}`}); });
  鏡.forEach(P => s.particles(Math.round(16 + 84 * P.pw), 171 + P.i, r => { const l = r() * 2 * (P.w + P.h), [u, v] = l < P.w ? [P.u0 + l, P.v0] : l < P.w + P.h ? [P.u1, P.v0 + l - P.w] : l < 2 * P.w + P.h ? [P.u1 - (l - P.w - P.h), P.v1] : [P.u0, P.v1 - (l - 2 * P.w - P.h)], g0 = ground(u + (r() - .5) * .3, v + (r() - .5) * .3), slow = r() < .30, T = P.boom + .12 + r() * (slow ? .9 : .50), L = slow ? .9 + r() * .7 : .35 + r() * .55, up = 40 + r() * 150, dx = (r() - .5) * 70, z = 3 + r() ** 2 * 8, ph = r() * TAU; return t => { const q = t - T, x = q / L; if (q <= 0 || x >= 1) return null; return {x: g0[0] + dx * x + sin(q * 9 + ph) * 6, y: g0[1] - up * (1 - (1 - x) ** 1.6), size: z * (1.5 - .8 * x), wide: z * .8 * (1 - .5 * x), stretch: 1.6, color: mix3(PAL.金.mid, PAL.金.deep, x * .7), gain: 2.0 * (1 - x) ** 1.2 * min(1, q * 20)}; }; }, {frag: DUST}));
  if (鏡.length) s.particles(鏡.length, 241, (r, i) => { const P = 鏡[i], [gx, gy] = [P.mid[0] * 2 - P.gate[0], P.mid[1] * 2 - P.gate[1]], u = gx > P.mid[0] ? P.u1 - .1 : P.u0 + .1, v = gy > P.mid[1] ? P.v1 - .1 : P.v0 + .1, p = ground(u, v), z = 300 * mix(.35, 1, P.pw) * P.k; return t => { const q = t - .80; if (q < 0 || q > .22) return null; const k = sin(PI * min(1, q / .22) ** .6); return {x: p[0], y: p[1], size: z * (.4 + .6 * k), spin: .12 + q * 1.5, color: [.75, .95, 1], gain: 2.2 * k * k}; }; }, {frag: GLINT});
  const sky = heat(s, {cap: 2600, layer: 'front'});
  const rims = Q.map(P => P.who ? s.quad({size: 10, frag: RAMP + `vec4 fx(vec2 p){float r=length(p)*70.,x=r-44.;if(r<24.)return vec4(0.);float up=smoothstep(-.12,.12,p.y/max(length(p),.01)),w=mix(1.,.55,abs(p.x)/max(length(p),.01)),E=k*w*(2.1*exp(-x*x/(x<0.?14.:7.))+.7*exp(-abs(x)/(x<0.?7.:6.)))*smoothstep(1.,.80,length(p));return vec4(mix(blue(E),gold(E),up),0.);}`, u: {k: 0}}) : null);
  const pop = [-.35, .95, 2.05, 3.55, 4.75].map((a, i) => { const r = rng(517 + i * 29), to = (o, e, l) => [o[0] + cos(e) * l, o[1] + sin(e) * l * .80], P0 = to([0, 0], a, 46), L = [250, 190, 170, 240, 150][i] + r() * 60, main = jag(r, P0, to(P0, a, L), .21, 6), out = [uneven(strand(main, 4.6, .7, 0, 1, {k: 0, z: 3 + i}), i + 3)];
    for (let b = 0; b < 4; b++) { const j = floor((.18 + b * .18 + r() * .12) * main.length), l = L * (.52 - b * .08); out.push(strand(jag(r, main[j], to(main[j], a + (b % 2 ? 1 : -1) * (.62 + r() * .5), l), .20, 4), 2.3, .5, j / main.length, j / main.length + .4, {k: b === 1 ? 1 : 0, z: 9 + i * 4 + b})); } return out; });
  gains.forEach((P, n) => s.particles(64, 261 + n * 7, (r, i) => { const a = r() * TAU, c = cos(a), q0 = sin(a), far = min(c > 0 ? (P.u1 - .2 - P.at[0]) / c : (P.u0 + .2 - P.at[0]) / (c || -1e-6), q0 > 0 ? (P.v1 - .2 - P.at[1]) / q0 : (P.v0 + .2 - P.at[1]) / (q0 || -1e-6)), T = STAB - .06 - .34 * r() ** 1.4, L = .22 + r() * .16, z = 3.5 + r() * 5, bend = (r() - .5) * .9; return t => { const x = (t - T + L) / L; if (x <= 0 || x >= 1) return null; const d = far * (1 - x ** 2.4) + .12, e = a + bend * (1 - x), g = ground(P.at[0] + cos(e) * d, P.at[1] + sin(e) * d); return {x: g[0], y: g[1], size: z * 2.8, wide: z * .62, stretch: 2.4, color: i % 4 ? PAL.金.mid : PAL.海.mid, gain: 1.8 * min(1, x * 5)}; }; }, {frag: DUST, layer: 'floor'}));
  gains.forEach((P, n) => s.particles(26, 263 + n * 7, r => { const a = r() * TAU, T = STAB - .10 + r() * .14, L = .18 + r() * .16, z = 5 + r() * 8, tw = (r() - .5) * 3; return t => { const x = (t - T) / L; if (x <= 0 || x >= 1) return null; const e = a + tw * x, [fx, fy] = P.who.foot, K = P.who.k, w = (58 - 16 * x) * K; return {x: fx + cos(e) * w, y: fy + sin(e) * w * .36 - 118 * K * x ** .8, size: z * 1.8, wide: z * .7, stretch: 2.2, color: PAL.金.mid, gain: 2 * (1 - x) ** .6}; }; }, {frag: DUST}));
  const bolts = Q.map(P => ({P, c: P.foot, form: growBolt(21 + P.i * 3, P.foot[1] + 70, P.pw), deep: ground(P.at[0], P.v1)[1] - P.foot[1]}));
  const roots = Q.map(P => growRoots(61 + P.i, P, P.pw > .9 ? 13 : P.pw > .5 ? 10 : 6)), late = gains.map((P, n) => [0, 1, 2].map(j => growRoots(71 + j + n * 5, P, 9 - j)));
  const veins = glass.map(G => G.spot.map((p, n) => growRoots(81 + G.P.i * 11 + n, {...G.P, at: p}, 4 + n % 3)));      // 鏡の中の雲を走る稲妻
  const rope = 鏡.map(P => { const [au, av] = CASTER, d = hypot(P.gate[0] - au, P.gate[1] - av), f = [(P.gate[0] - au) / d, (P.gate[1] - av) / d], n = 44, l0 = 1.86, len = d - l0, bow = (P.i % 2 ? -1 : 1) * min(.26, len * .09);
    return P.wade || len < .25 ? [] : Array.from({length: 3}, (_, j) => (t => { const p = []; for (let k = 0; k <= n; k++) { const u = k / n, l = l0 + len * u, e = bow * sin(PI * u) + (j ? .095 : .03) * sin(u * len * 5.2 - t * t * 13 + j * TAU / 3) * min(1, u * 8) * min(1, (1 - u) * 8) + .05 * sin(u * len * 2.1 + P.i); p.push(ground(au + f[0] * l - f[1] * e, av + f[1] * l + f[0] * e)); } return p; })); });
  const react = (P, t, raw) => { const q = t - HIT, z = P.pw > .9 ? 1 : .8, sg = P.i % 2 ? 1 : -1; if (q < 0) { const x = rise(t, .95, 2); return {dx: 2.8 * x * sin(t * 97 + P.i), dy: 0, rot: 0, flash: 0, tint: [1, 1, 1]}; }
    const f = floor((raw - HIT) * 60 + .01), b = t - P.boom, x = seg(b, 0, .50), up = b > 0 ? 62 * z * sin(PI * x ** .66) : 0, land = b - .50, dk = f < 2 ? 0 : 1 - smooth(seg(b, .03, .17)), j = exp(-max(0, b) * 5);
    return {dx: b < 0 ? (f % 2 ? 6 : -6) * z : z * (9 * j * sin(b * 112) + sg * 8 * sin(PI * x)), dy: -up + (land > 0 ? 9 * exp(-land * 13) * cos(land * 26) : 0), rot: b > 0 ? .13 * j * sin(b * 81) : 0, flash: f < 2 ? 1 : 0, tint: [mix(1, .17, dk), mix(1, .21, dk), mix(1, .33, dk)], dk}; };
  return (t, raw) => {
    const b = t - BOOM, hit = t >= HIT;
    for (const P of Q) { if (!P.who) continue; const e = react(P, t, raw), k = P.mark.kick(t); P.who.px(e.dx + k[0] * 1.6, e.dy + k[1] * 1.6); P.who.turn(1, e.rot); P.who.flash = e.flash; P.who.tint = e.tint; const R = rims[P.i], v = hit ? (b < 0 ? 1.15 : 1.15 * exp(-max(0, t - P.boom) * 7)) * mix(.7, 1, P.pw) : 0; R.on = v > .02 && e.flash < 1; R.set(P.who.at[0], P.who.at[1], 140 * P.who.k); R.u.k = v; }
    A.px(0, -8 * env(t, .03, .34, 1.0, 1.32) + (hit ? 13 * exp(-(t - HIT) * 7) : 0));
    inner.begin(); low.begin(); sky.begin();
    { const hd = seg(t, .08, ARR) ** 1.9, fade = t < HIT ? mix(1, .45, smooth(seg(t, .60, 1.2))) : 0; if (t > .08 && fade > 0) rope.forEach((R, i) => { const pw = mix(.55, 1, Q[i].pw); R.forEach((f, j) => { const p = f(t), n = p.length - 1; low.add(p, p.map((_, k) => pw * (j ? 2.2 : 3.6) * min(1, .35 + k / n * 3)), p.map((_, k) => { const u = k / n; return u > hd ? 0 : fade * pw * ((j ? .58 : .78) + 1.2 * exp(-(hd - u) * 9) * (hd < 1 ? 1 : exp(-(t - ARR) * 6)) + .5 * exp(-(((u - ((t * t * 1.9 + j * .1) % 1.4) + .2) / .12) ** 2))); }), j ? 1 : 0, i * 3 + j); }); }); }
    if (t < HIT) glass.forEach((G, i) => G.spot.forEach((_, n) => { const k = G.beat(n, t); if (k > .01) for (const f of veins[i][n]) inner.add(f.p.map(q => ground(...q)), f.h.map(x => x * .52), f.S.map(() => k * .95), f.k, f.z); }));
    const head = 1.0 * rise(t, .70, 2.3), thick = seg(t, HIT - .017, HIT);
    for (const [n, o] of bolts.entries()) { const {P} = o, q = max(0, t - P.boom), up = ([x, y]) => [o.c[0] + x, o.c[1] - y], dn = ([x, y]) => [o.c[0] + x * .94, o.c[1] + y * .56], dim = y => 1 - .62 * smooth(clamp(y * .56 / o.deep)), pw = mix(.50, 1, P.pw);
      if (t > .70 && t < HIT) for (const f of o.form) { const m = f.w === '幹', y = f.w === '綯い', tiny = f.w === '小枝', hd = min(.985, head); if (tiny && head < .4) continue;
        const h = f.h.map(h => min(m ? 5.2 : 2.4, h * (m ? .26 : .34)) * mix(.8, 1.5, head)), I = f.S.map((S, j) => S > hd ? 0 : pw * ((m ? .62 : y ? .16 : .34) + (m ? 1.25 : .55) * exp(-(hd - S) * 12)) * (.60 + .80 * wave(f.len[j] / 34 - t * 9, floor(f.z * 3) + 2)) * mix(.8, 1.25, head)); low.add(f.p.map(up), h, I, m ? 0 : f.k ^ (y ? 1 : 0), f.z); inner.add(f.p.map(dn), h.map(x => x * 1.25), I.map((x, j) => x * 1.35 * dim(f.p[j][1])), 1, f.z); }
      if (hit && t < P.boom + .50) { const cool = exp(-q * 5.4), cut = seg(q, .05, .48), fat = q > 0 ? .30 + .80 * exp(-q * 10) : mix(.75, 1.12, thick), fl = q > 0 && q < .20 ? .82 + .36 * h1(floor(q * 60 / 2) * 7 + n) : 1;
        for (const f of o.form) { const I = f.S.map((S, j) => { const n = wave(f.len[j] / 34 + 3, floor(f.z * 7)), on = cut > 0 ? smooth(seg(n, cut * 1.25 - .26, cut * 1.25)) : 1; return on * fl * pw * mix(.34, 1.16, cool) * (f.w === '幹' ? 1 : f.w === '綯い' ? .86 : .80); }), h = f.h.map(x => x * fat);
          low.add(f.p.map(up), h, I, f.k, f.z); inner.add(f.p.map(dn), h.map(x => x * .92), I.map((v, j) => v * dim(f.p[j][1])), 1 - f.k, f.z + 3); } } }
    if (t > .84 && t < HIT) { const g = rise(t, .78, 1.9), f = floor(t * 24); for (const P of 鏡) [[P.u0, P.v0], [P.u1, P.v0], [P.u1, P.v1], [P.u0, P.v1]].forEach((c, j) => { const p0 = ground(...c); for (let m = 0; m < 4; m++) { const r = rng(f * 131 + P.i * 17 + j * 5 + m * 71); if (r() > .30 + .65 * g) continue; const l = (30 + 150 * r() ** 1.6) * (.25 + .75 * g) * P.k * mix(.45, 1, P.pw), a = -PI / 2 + (r() - .5) * 1.2, q = jag(r, p0, [p0[0] + cos(a) * l, p0[1] + sin(a) * l], .24, 4), n = q.length - 1; low.add(q, q.map((_, k) => 1.9 * (1 - .75 * k / n)), q.map((_, k) => (.35 + .75 * g) * mix(.55, 1, P.pw) * (1 - .7 * k / n)), m ? 1 : 0, m * 3.1 + j); } }); }
    { const w = t - BOOM - .033; if (w > 0 && w < .42) for (const P of pops) { const [cx, cy] = P.who.at, cut = seg(w, .08, .42); for (const S of pop) for (const f of S) { const run = 1.5 * (1 - exp(-(w + .012) * 60)), g = 1 + .30 * blast(w, 7); sky.add(f.p.map(([x, y]) => [cx + x * g, cy + y * g]), f.h.map(x => x * (.50 + .75 * exp(-w * 10))), f.S.map((q, j) => q > run ? 0 : mix(.45, 1.5, exp(-w * 8)) * smooth(seg(wave(f.len[j] / 24 + 2, floor(f.z * 11)), cut * 1.25 - .28, cut * 1.25))), f.k, f.z); } } }
    { const on = .985 * smooth(seg(b, .02, .10)); wet.slice(0, 4).forEach((P, i) => { sky.u['f' + i] = [...P.who.at, P.who.k, on]; }); }
    Q.forEach((P, i) => { const q = t - P.boom, end = P.gets ? .62 : .72;
      if (q > -.03 && q < end) { const run = 11 * (q + .03), cut = seg(q, .16, end); for (const f of roots[i]) low.add(f.p.map(([u, v], j) => ground(u + .05 * (wave(t * 2.2 + j * .4, i * 7 + j % 5) - .5), v)), f.h.map(x => x * mix(1.1, .5, cut) * mix(.5, 1, P.pw)), f.S.map((S, j) => S > run ? 0 : (.50 + 1.0 * exp(-(run - S) * .5)) * mix(.55, 1, P.pw) * smooth(seg(wave(f.len[j] * 5 + 2, floor(f.z * 9)), cut * 1.25 - .28, cut * 1.25))), f.k, f.z); }
      if (P.gets) { [[1.70, 1.94, .55], [1.86, STAB, .86]].forEach(([T0, T1, k0], w) => { const x = seg(t, T0, T1), fr = 2.9 * (1 - x ** 2.2), out = 1 - smooth(seg(t, T1, T1 + (w ? .34 : .12))); if (x > 0 && out > 0) for (const [n, f] of roots[i].entries()) { if (!w && n % 3 !== 1) continue; low.add(f.p.map(([u, v], j) => ground(u + .04 * sin(j * 2 + t * 9), v)), f.h.map(h => h * (.7 + .6 * x) * mix(.5, 1, out)), f.S.map(S => S < fr ? 0 : k0 * (.40 + 1.35 * exp(-(S - fr) * 1.7)) * out * min(1, x * 6)), f.k, f.z + 5); } });
        LATE.forEach(([T, k0], w) => { const q = t - T, L = .34; if (q <= 0 || q >= L) return; const run = 11 * q, cut = seg(q, .10, L); for (const f of late[P.nth][w]) low.add(f.p.map(([u, v]) => ground(u, v)), f.h.map(h => h * .95), f.S.map((S, j) => S > run ? 0 : k0 * (.45 + .9 * exp(-(run - S) * .7)) * smooth(seg(wave(f.len[j] * 5 + 2, floor(f.z * 9)), cut * 1.25 - .28, cut * 1.25))), f.k, f.z); }); } });
    if (t > BOOM + .55) for (const P of Q) { const left = 1 - seg(t, BOOM + .55, 3.3) ** .8; for (let m = 0; m < 4; m++) { const x = t * 7.5 + m * .27 + P.i * .4, n = floor(x), q = x - n, r = rng(n * 97 + m * 31 + P.i * 1009 + 5); if (r() > (.22 + .60 * left) * mix(.35, 1, P.pw)) continue; const u = mix(P.u0 + .5, P.u1 - .5, r()), v = mix(P.v0 + .5, P.v1 - .4, r()), a = r() * TAU, l = .22 + r() * .55, e = min(1, q * 5) * (1 - q) ** 1.6, pt = jag(r, [u - cos(a) * l, v - sin(a) * l], [u + cos(a) * l, v + sin(a) * l], .30, 4).map(([x, y]) => ground(clamp(x, P.u0 + .2, P.u1 - .2), clamp(y, P.v0 + .2, P.v1 - .2))), N = pt.length - 1; low.add(pt, pt.map((_, k) => 1.9 * sin(PI * (k + .5) / (N + 1)) + .4), pt.map((_, k) => (.35 + .75 * left) * e * sin(PI * (k + .5) / (N + 1)) ** .5), r() < .5 ? 0 : 1, m * 2.3 + P.i); } }
    inner.end(); low.end(); sky.end();
    const lift = rise(t, .62, 2.4);
    glass.forEach(G => { const {P} = G, u = G.d.u, q = t - P.boom; G.sky(u, t); u.sweep = seg(t, ARR + .02, .72) ** 1.35; u.fr = inOut(seg(t, .52, .82)); u.fh = .9 * exp(-max(0, t - .80) * 9) * (t > .80) + .55 * lift * (t < HIT) + (hit ? mix(.7, 1.7, P.pw) * exp(-(t - HIT) * 5) : 0); u.glass = t < HIT + .010 ? 1 : 0; u.lum = mix(.55, 1, P.pw); u.burn = smooth(seg(q, .10, .66)); G.d.on = t > ARR && q < .68; under[P.i].u.k = hit ? .55 * mix(.42, 1, P.pw) * (1 - smooth(seg(q, .25, .9))) : .30 * mix(.42, 1, P.pw) * smooth(seg(t, .5, 1.1)); });
    Q.forEach(P => { const q = t - P.boom;
      const f = fire[P.i]; if (f) { f.on = hit && q < .60; f.u.k = seg(t, HIT, HIT + .015) * (q < 0 ? .85 : 1.0 * exp(-q * 4.4) + .26) * mix(.42, 1, P.pw); f.u.eat = smooth(seg(q, -.02, .54)); f.u.hot = q < 0 ? 1 : exp(-q * 30); f.u.wr = q < 0 ? 0 : .9 * mix(.4, 1, P.pw) * (1 - seg(q, .1, .5)); }
      const c = clash[P.i]; c.on = hit && q < .30 || t > 1.18 && t < HIT; c.u.k = t < HIT ? .55 * rise(t, 1.18, 3) * P.pw : (q < 0 ? 1.0 : .55 * exp(-q * 26)) * mix(.45, 1, P.pw); c.u.w = t < HIT ? .45 : (q < 0 ? .95 : .95 + .9 * blast(q, 14)) * mix(.55, 1, P.pw);
      const S = spill[P.i], pw = mix(.42, 1, P.pw); S.on = t > ARR; S.u.k = pw * (t < HIT ? .20 * smooth(seg(t, ARR, .8)) + .42 * lift : q < 0 ? .95 : 1.05 * exp(-q * 2.6)) + (P.gets ? .42 * seg(t, 1.74, STAB) ** 2.2 * exp(-max(0, t - STAB) * 5) + LATE.reduce((a, [T, k0]) => a + (t > T ? .34 * k0 * min(1, (t - T) * 40) * exp(-(t - T) * 7) : 0), 0) : 0); S.u.warm = P.gets && t > 1.7 ? 1 : t < HIT ? .10 + .3 * lift : exp(-max(q, 0) * 7);
      const {d, w} = waves[P.i]; d.on = q >= 0 && q < .62; w.on = d.on && P.pw > .5; d.u.R = 3.4 * mix(.55, 1, P.pw) * blast(q + .014, 6.5); d.u.k = 1.25 * pw * exp(-q * 5.4) * (1 - seg(q, .34, .62)); d.u.warm = exp(-q * 9); w.u.R = .9 * blast(q + .02, 6); w.u.k = 11 * exp(-q * 6);
      const B_ = blasts[P.i]; B_.on = q > -.01 && q < .56; B_.u.g = .34 + .70 * blast(q + .01, 13); B_.u.k = (P.had ? .40 : .56) * pw * exp(-max(0, q - .02) * 6.5); B_.u.cut = seg(q, .07, .54) ** .9; B_.u.chill = .8 * smooth(seg(q, .08, .34)); });
    rings.forEach(r => { r.on = t > ARR && t < .75 || t > BOOM + .3; });
    if (!Q.length) return;        // 届く所に水が無い時は、陣だけが光って消える
    if (b >= 0 && b < 1.0) s.shake(9 * exp(-b * 6.5) * sin(b * 31), 26 * exp(-b * 6.6) * cos(b * 33)); else if (hit && b < 0) { const f = floor((raw - HIT) * 60 + .01); s.shake(f % 2 ? 3 : -3, f < 2 ? 9 : 5); } else if (t > 1.0) { const x = rise(t, 1.0, 2.4); s.shake(1.6 * x * sin(t * 83), 2.2 * x * sin(t * 71)); }
    s.dim(t < HIT ? .76 * rise(t, .42, 1.7) : b < 0 ? .84 : .66 * exp(-b * 3.4), (wet.length ? wet.map(P => P.who.foot) : [Q[0].foot]), 430);
  };
}

return { info, build };
};
