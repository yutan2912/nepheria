// 試す/enshutsu/utsusu.mjs が、VFX支部の「引き綱」から作った。ここは直さない
export default (yobu) => {
const {THREE, W, H, seg, mix, clamp, smooth, easeIn, easeOut, blast, rng, ground, cellPx, stand, away, sub, goal, poolAt, real, onBoard} = yobu("舞台");
const {PAL} = yobu("色");
const 水 = yobu("部品_水");
const 光 = yobu("部品_光");
const 雷 = yobu("部品_雷");
const {sigil} = yobu("部品_陣");
const {figure, rope} = yobu("部品_絵");
const {mark} = yobu("部品_印");
const {sin, cos, PI, exp, max, min, abs, sign, hypot, atan2, floor} = Math, TAU = PI * 2, RAD = PI / 180;
const REL = .53, BITE = .612, TAUT = .637, HIT = .90, DIVE = 1.04, MARK = 1.28;
const UA = 5.5, ROW = 8.5; let UC = 10.5, UP = 8.5, DV = 0;             // 術者、敵、潮溜まりの列と、行。DV 着いた後に横へ流れる分
/** 敵の行。斜めに引いた時は、着水のあと水に押されて、本当のマスの真ん中へ滑る */
const rowC = t => ROW + DV * smooth(seg(t, 1.50, 2.30));
const info = {sec: 2.9, stops: [[1.125, .05]], HIT};
/** 床から z px 浮いた点を、画面の px にする */
const lift = (u, v, z = 0) => { const [x, y] = ground(u, v); return [x, y - z * cellPx(u, v) / 97.4]; };
const OFF = 61 * RAD, LAPS = 2 * TAU, POW = 1.78, HAND = 48;       // OFF 手を離す角(ここから敵への線が、回る円の接線になる)
const ang = t => OFF + LAPS * (1 - clamp(t / REL) ** POW), omega = t => LAPS * POW / REL * clamp(t / REL) ** (POW - 1);
const reach = t => mix(.34, 2.42, easeOut(seg(t, 0, .36)));          // 回る半径(マス)
/** 踏ん張る震え。0〜1。.90 まで強くなり続ける */
const strain = t => t < TAUT || t >= HIT ? 0 : .30 + .70 * seg(t, TAUT, HIT) ** 1.4;
const buzz = (t, a, b) => sin(t * a) * .62 + sin(t * b + 1.7) * .38;
/** 術者 [dx, dy, rot] */
const bodyA = t => {
  if (t < REL) { const w = 11 * seg(t, .02, REL) ** 1.2, a = ang(t); return [-cos(a) * w, -sin(a) * w * .5, -cos(a) * w * .010]; }
  const q = t - REL, go = seg(t, REL, BITE), st = strain(t), back_ = smooth(seg(t, BITE, HIT)), pull = seg(t, HIT, DIVE), rest = smooth(seg(t, DIVE + .06, 1.62));
  const x = mix(-cos(OFF) * 11, 24, easeOut(go)) * (1 - back_) - 19 * back_ - 50 * easeOut(pull), r = mix(-.05, .20, easeOut(go)) * (1 - back_) - .13 * back_ - .16 * easeOut(pull);
  return [x * (1 - rest) + 4.2 * st * buzz(t, 201, 143), (4 * back_ + 5 * pull) * (1 - rest) + 1.4 * st * buzz(t, 167, 229), r * (1 - rest) + .012 * st * buzz(t, 187, 131)];
};
/** 敵のいる列(マス) */
const colC = t => t < TAUT ? UC : t < HIT ? UC - .34 * seg(t, TAUT, HIT) ** 1.7 : t < DIVE ? mix(UC - .34, UP - .06, seg(t, HIT, DIVE) ** 1.6) : UP - .06 * exp(-(t - DIVE) * 7) * cos((t - DIVE) * 15);
/** 敵 [dx, dy, rot] */
const bodyC = t => {
  const b = t - BITE, st = strain(t), lean = smooth(seg(t, TAUT, TAUT + .10)) * (t < HIT ? 1 : 1 - smooth(seg(t, HIT, HIT + .035))), drag = smooth(seg(t, HIT, HIT + .05)) * (1 - smooth(seg(t, DIVE + .10, DIVE + .34))), d = t - DIVE;
  const knock = b > 0 ? exp(-b * 26) * min(1, b * 60) : 0, wary = smooth(seg(t, .30, .53)) * (1 - seg(t, TAUT, TAUT + .06));
  const sink = d > 0 ? 24 * exp(-d * 15) - 30 * sin(min(1, d / .42) * PI) * exp(-d * 2.6) : 0;
  return [5 * wary + 22 * knock + 9 * st * buzz(t, 193, 151), -7 * drag * (d < 0 ? 1 : 0) + sink + 3.6 * st * buzz(t, 173, 211), .05 * wary + .16 * knock + (.12 + .13 * seg(t, TAUT, HIT)) * lean - .52 * drag + .035 * st * buzz(t, 181, 139) + (d > .10 ? .12 * sin(min(1, (d - .10) / .55) * PI * 2) * exp(-(d - .1) * 4) : 0)];
};
const SHADE = `
  vec3 ramp(float v){vec3 c=mix(deep*.92+mid*.05,mix(deep,mid,.42),smoothstep(0.,.30,v));c=mix(c,mid*vec3(.80,.96,1.04),smoothstep(.26,.58,v));return mix(c,core,smoothstep(.58,.98,v))+core*max(v-.98,0.)*1.1;}
  float TH(vec2 u,float l){return textureLod(map,u,l).r*nm;}
  vec2 slope(vec2 u,float l,float e){vec2 d=e/vec2(1920.,1080.);return vec2(TH(u+vec2(d.x,0.),l)-TH(u-vec2(d.x,0.),l),TH(u+vec2(0.,d.y),l)-TH(u-vec2(0.,d.y),l))/(2.*e);}
  vec4 fx(vec2 _){
    vec2 uv=gl_FragCoord.xy/vec2(1920.,1080.);vec4 f=texture(map,uv)*nm,m=textureLod(map,uv,3.)*nm;if(m.r+m.b<.004)return vec4(0.);
    float h=f.r,aw=clamp(fwidth(h)*.9,.03,.22),th=.20,cv=smoothstep(th-aw,th+aw,h);
    vec2 g=slope(uv,0.,1.)/(h+.40),G=slope(uv,3.,7.)/(m.r+.35);
    vec3 N=normalize(vec3(-g*5.-G*6.,1.)),B=normalize(vec3(-G*30.,1.)),L=normalize(vec3(-.42,.74,.52)),HV=normalize(L+vec3(0.,0.,1.));
    float fo=clamp(f.g/max(h,.05),0.,1.4),sh=clamp(f.a/max(h,.05),0.,1.8),dep=1.-exp(-h*.55);
    float dif=dot(B,L)*.5+.5,dn=dot(N,L)*.5+.5,sp=pow(max(dot(N,HV),0.),38.),tr=pow(max(dot(N.xy,vec2(.55,-.83)),0.),1.6),up=pow(1.-N.z,2.)*smoothstep(-.1,.8,N.y);
    float v=(.04+.50*dif*dif+.26*up+.20*tr-.20*dep)*mix(.45,1.12,clamp(sh,0.,1.))+.95*sp*sp+max(sh-1.,0.)*.42;
    vec3 c=ramp(v);float lb=textureLod(map,uv,3.5).b*nm,fk=smoothstep(.38,.92,fo+(dn-.5)*.35);
    c=mix(c,mix(mix(deep,mid,.72),mix(core,vec3(1.),.45),smoothstep(.22,.80,dn))*.97,fk*.90);
    c+=mix(mid,core,.6)*lb*(.5+.8*fk);
    float al=mix(.36,.96,smoothstep(.18,1.4,h));al=max(al,fk*.92);al=max(al,clamp(sp,0.,1.));
    return vec4(c*mix(vec3(.40,.68,.84),vec3(1.),tone)*al*cv,al*cv);
  }`;
const SUBS = 8, SHUT = 1 / 80;                 // 1コマを8枚に割って重ね、流れのぶれと縁のなめらかさを出す
/** lift を足すと、床の層のいちばん上に描く。front が false なら、駒の下の1枚だけ */
function waterFace(s, pal, {lift: up = 9000, front = true} = {}) {
  const one = (layer, tone) => {
    const scene = new THREE.Scene(), rt = new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter});
    const face = s.quad({at: [W / 2, H / 2], size: [W, H], layer, u: {map: rt.texture, core: pal.core, mid: pal.mid, deep: pal.deep, tone, nm: 1}, frag: SHADE});
    if (layer === 'floor') face.mesh.renderOrder += up;
    return {scene, rt, face};
  };
  const o = {back: one('floor', .80), front: front ? one('front', 1) : null, subs: []}, J = [[-7, -1], [-5, 5], [-3, -5], [-1, 1], [1, 7], [3, -3], [5, 3], [7, -7]].map(p => p.map(v => v / 16));
  s.before((t, R) => {
    const live = [o.back, o.front].filter(Boolean).filter(q => { const on = q.scene.children.some(c => c.visible); q.face.on = on; return on; });
    if (!live.length) return;
    for (const q of live) { R.setRenderTarget(q.rt); R.clear(); }
    const n = sub(SUBS); for (const q of live) q.face.u.nm = SUBS / n;
    for (let i = 0; i < n; i++) { for (const f of o.subs) f(t - SHUT * i / n);
      for (const q of live) { q.scene.position.set(J[i][0], J[i][1], 0); q.scene.updateMatrixWorld(); q.rt.texture.generateMipmaps = i === n - 1; R.setRenderTarget(q.rt); R.render(q.scene, s.camera); } }
  });
  return o;
}
const PUTS = `\n#define PUT(T,F,B,S) (vec4(T,(T)*(F),B,(T)*(S))/${SUBS}.)\n`;
const VOR = `
  vec2 vor(vec2 p){vec2 b=floor(p);float a=9.,c=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 e=b+vec2(i,j);float d=length(e+.14+.72*vec2(hash(e+3.1),hash(e+17.7))-p);if(d<a){c=a;a=d;}else c=min(c,d);}return vec2(a,c-a);}
  float skin(vec2 g,float age){
    float n0=noise(g*vec2(.55,.7)),n1=noise(g*vec2(1.1,1.4)+7.),n2=noise(g*vec2(2.7,3.1)+3.);
    vec2 q=g+vec2(n1-.5,(n2-.5)*.8)*.95,A=vor(q),B=vor(q*vec2(1.9,2.2)+31.);
    float wd=.14+.42*n2*n0*1.6,big=1.-smoothstep(0.,wd,A.y),sml=1.-smoothstep(0.,.26,B.y),bd=noise(vec2(g.x*3.6+n1*4.,q.y*2.7))*.6+noise(vec2(g.x*8.,q.y*5.3))*.4;
    float film=mix(.62,-.70,smoothstep(0.,.8,age*.95-.13+(n0-.5)*.8+(n2-.5)*.3));
    return max(film,0.)*(.45+.8*n2)+min(film,0.)+big*mix(.55,1.05,age)*smoothstep(age*1.40-.72,age*1.40-.36,bd)+sml*mix(.20,.42,age)*smoothstep(age*1.7-.72,age*1.7-.36,bd);
  }`;
const BLOB = PUTS + `vec4 fx(vec2 p){
  float x=p.x*.5+.5,n=noise(vec2(x*4.2+id*31.,id*7.)),n2=noise(vec2(x*10.+id*13.,id*3.+5.)),lump=smoothstep(.30,.74,n*.68+n2*.32+.22*(x-.5)),wob=(noise(vec2(x*2.4+id*11.,id*5.))-.5)*.9*(1.1-x);
  float w=smoothstep(0.,.16,x)*sqrt(max(1.-pow(max(x-.86,0.)/.14,2.),0.))*(.10+.80*lump),e=abs(p.y-wob)/max(w,.02);if(e>1.||w<.04)discard;
  float y=1.-e*e;float T=cover*y*sqrt(y)*(.35+.65*lump)*4.;return PUT(T,col.r,0.,col.g);}`;
const BEAD = `vec4 fx(vec2 p){float x=p.x*.5+.5,w=pow(x,1.2)*pow(max(1.-x,0.),.42)*2.3,e=abs(p.y)/max(w,.02);if(e>1.)discard;float b=1.-e*e,c=smoothstep(.6,.0,e)*smoothstep(.2,.9,x);vec3 q=col*b*(.4+.8*x)+vec3(1.)*c*.9;return vec4(q*gain,b*min(gain,1.)*.8);}`;
const LEAF = VOR + PUTS + `
  vec4 fx(vec2 p){
    float q=floor(vC.w)*.001*pace,ln=fract(vC.w)*10.,Ag=age,Th=thick,Fo=foam,Li=li,lf=floor(vC.x+.0005)*.01;
    if(own>.5){Ag=.02+.26*smoothstep(.08,.30,q)+.74*smoothstep(.24,.60,q);Th=mix(1.9,1.,clamp(q/.26,0.,1.));Fo=.42*exp(-q*15.)+.02;Li=1.0*exp(-q*19.);}
    Ag+=(1.-lf)*.55;Th*=lf;
    float s=p.x,v=p.y,sd=fract(vC.x)*41.,n=noise(vec2(s*2.2+sd,v*1.2+sd*3.)),n2=noise(vec2(s*5.2+sd*2.,v*3.6+sd));
    float f=noise(vec2(v*1.5+sd,3.))*.62+noise(vec2(v*4.1+sd,9.))*.38,top=.50+.62*smoothstep(.20,.80,f)-.24*v*v,hx=top-s;if(hx<=0.)discard;
    float w=1.-.34*n*smoothstep(0.,.5,s),ed=1.-abs(v)/w;if(ed<=0.)discard;
    float rim=min(hx*2.4,ed*1.15),tip=smoothstep(.42,.0,hx),flow=noise(vec2(v*vC.y*1.9+(n-.5)*1.6+sd,s*1.1))*.6+noise(vec2(v*vC.y*4.6+(n-.5)*2.2+sd*2.,s*1.9+3.))*.4;
    float ag=clamp(Ag+.40*tip+.34*(n2-.5)-.22*smoothstep(.4,.0,s),0.,1.25),film=max(skin(vec2(s*ln*.55+sd*3.1,v*vC.y*.95+sd*7.),ag),0.);
    float T=(film*(.55+.80*flow)+.85*exp(-pow((rim-.07)/.055,2.))*(1.-.7*ag)*(.4+n2))*smoothstep(0.,.045,rim)*smoothstep(-.03,.17,s+.16*(n2-.6))*Th;
    float fo=Fo+1.15*smoothstep(.20,.02,rim)*(.35+.9*n2)+.95*smoothstep(.62,.80,flow)*(.25+.6*n)+.9*tip*smoothstep(.42,.66,n2)+1.0*smoothstep(.20,.0,s)*(.3+n2);
    return PUT(T,fo,Li*T*(1.-.5*s),vC.z);
  }`;
const JET = PUTS + `vec4 fx(vec2 p){
  float x=p.x,sd=fract(col.r)*37.,brk=floor(col.r)*.01,n=noise(vec2(x*4.4+sd,sd)),n2=noise(vec2(x*11.+sd*2.,3.)),k=(x-.90)/.10,w=mix((1.-.62*x)*(.50+.80*n),k<0.?.0:sqrt(max(1.-(k*2.-1.)*(k*2.-1.),0.))*.95,smoothstep(.86,.91,x));
  float e=abs(p.y+(n2-.5)*.45*x)/max(w,.02);if(e>1.||w<.03)discard;float y=1.-e*e,cut=mix(smoothstep(brk*1.2-.25,brk*1.2,n*.6+n2*.4),1.,smoothstep(.84,.90,x)*(1.-brk*.6));
  float T=y*sqrt(y)*(.5+.7*n)*col.a*cut;if(T<.004)discard;return PUT(T,col.g+.5*smoothstep(.8,1.,x),0.,col.b);}`;
const CHURN = VOR + PUTS + `
  vec4 fx(vec2 g){
    float r=length(g),a=atan(g.y,g.x);vec2 d=vec2(cos(a),sin(a));
    float ex=ext*(.62+.42*noise(d*1.9+3.)+.34*noise(d*4.7+9.)+.12*noise(d*13.)),b=ex-r;if(b<=0.)discard;
    vec2 q=d*(r/max(ext,.2));float n=noise(q*5.+2.),n2=noise(q*13.+7.),n3=noise(q*29.),web_=1.-smoothstep(.0,.20,vor(q*7.5+vec2(n,n2)*.8).y);
    float T=smoothstep(0.,.10,b)*(.42+.75*n*n2*2.+.5*web_*wear+.9*smoothstep(.16,.03,b))*amt-ero*(.55+1.1*(1.-n)+.6*(1.-n2));if(T<=0.)discard;
    float F=.30+1.1*smoothstep(.40,.70,n2*.6+n*.4)*(1.-.6*wear)+1.3*smoothstep(.22,.02,b)*(.3+n2)+.9*web_*wear+.3*n3;
    return PUT(T,F*fo,li*exp(-r*r*1.6),.90+.25*n);
  }`;
const pack = (q, len) => floor(clamp(q, 0, 9) * 1000) + clamp(len, .07, .9), torn = (sd, b) => floor(clamp(b) * 100) + min(sd, .99);
const G = 2500, KD = 6, rise = q => (1 - exp(-KD * q)) / KD, vzOf = h => 41 * h ** .75;   // 初めは速く、すぐ重くなって落ちる
/** 薄い板の並びを1つの形にまとめる(厚みの絵へ描く) */
function sheets(s, scene, count, N, M, frag, u) {
  const V = count * (N + 1) * (M + 1), g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(V * 3), 3), Q = new THREE.BufferAttribute(new Float32Array(V * 2), 2), C = new THREE.BufferAttribute(new Float32Array(V * 4), 4), ix = [];
  for (let l = 0; l < count; l++) { const b0 = l * (N + 1) * (M + 1); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = b0 + i * (M + 1) + j, b = a + M + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } }
  g.setAttribute('position', P); g.setAttribute('aUv', Q); g.setAttribute('aC', C); g.setIndex(ix);
  const mat = s.material(frag, u, 'ribbon', s.blend.ADD), mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; scene.add(mesh);
  return {mesh, u: s.bind(mat), put(id, x, y, q0, q1, c) { P.setXYZ(id, x, y, 0); Q.setXY(id, q0, q1); C.setXYZW(id, ...c); }, done() { P.needsUpdate = Q.needsUpdate = C.needsUpdate = true; }};
}
/**
 * 水の板の並びを立てる。leaves の1枚 {u, v 根元のマス, a 向き(盤の角。180度が左、270度が奥), h 高さpx, o 外へ飛ぶマス, w 幅px, dl 遅れ, k 明るさ, r0 根元の離れ, bend 反り}
 * 速く開いて、上で留まり、重く落ちる。先から筋が伸び、玉にちぎれる。奥は駒の下、手前は駒の上
 */
function crown(s, face, {T, end, leaves, seed, jets: nj = [96, 34], clots = [170, 60], bits = [1300, 420], pace = 1, clear}) {
  const N = 22, M = 8, r = rng(seed); for (const l of leaves) { l.sd = r(); l.r0 ??= .20 + .12 * r(); l.bend ??= (r() - .5) * .35; l.dl ??= .010 * r(); l.k ??= 1; l.front = sin(l.a) > .1 && abs(cos(l.a)) < .86;
    const v = vzOf(l.h); let f = .3; for (let i = 0; i < 12; i++) f = Math.sqrt(max(.001, 2 * v * rise(f) / G)); l.tf = f; }        // tf 先が床へ戻る秒
  const left = (l, q) => 1 - smooth(seg(q, l.tf * .62, l.tf * 1.0));
  /** 板の中の1点。x 根元から先、y 横、q 生まれてからの秒 */
  const spot = (l, x, y, q) => {
    const z = max(0, vzOf(l.h) * x * (1.22 - .22 * x * x) * rise(q) - G / 2 * q * q), out = l.r0 + l.o * x ** 1.35 * blast(q, 10), a = l.a + l.bend * x * x, side = y * l.w * .5 / 97 * (.80 + .45 * sin(PI * min(1, x * .9))) * (.55 + .45 * blast(q, 12));
    return lift(l.u - .16 * x * min(1, q * 8) + cos(a) * out - sin(a) * side, l.v + sin(a) * out + cos(a) * side, z);
  };
  const sets = [false, true].map(front => ({front, list: leaves.filter(l => l.front === front), water: front ? face.front : face.back})).filter(k => k.list.length);
  for (const k of sets) {
    const {list, front} = k, m = sheets(s, k.water.scene, list.length, N, M, LEAF, {age: 0, thick: 1, foam: 0, li: 0, own: 1, pace}), rr = rng(seed + (front ? 9 : 7));
    const jets = Array.from({length: nj[front ? 1 : 0]}, () => ({l: list[floor(rr() * list.length)], y: rr() * 2.2 - 1.1, x0: .35 + .3 * rr(), x1: 1.02 + rr() ** 1.5 * .55, w: 7 + rr() ** 2 * 13, dl: rr() * .02, sd: rr(), fo: .3 + rr() * .7}));
    const rb = s.ribbon({max: 12 * jets.length + 12, frag: JET, into: k.water.scene, blend: s.blend.ADD});
    s.tick(t => { const on = t > T && t < end; m.mesh.visible = on; if (!on) { rb.mesh.visible = false; return; }
      const small = min(1, list[0].h / 160 + .4); rb.draw(jets.flatMap(o => { const q = t - T - o.l.dl - o.dl, f = (1 - seg(q * pace, .34, .62)) * left(o.l, q); return q <= 0 || f <= 0 ? [] : [{p: Array.from({length: 12}, (_, i) => spot(o.l, mix(o.x0, o.x1, i / 11), o.y * (1 + .25 * i / 11), q)), w: o.w * small * (.5 + .5 * f), c: [torn(o.sd, smooth(seg(q * pace, .10, .42))), o.fo, front ? 1.05 : .95, 1.25 * f]}]; })); });
    face.subs.push(t => {
      if (t < T - .02 || t > end + .02) return; let id = 0;
      for (const l of list) { const q = max(0, t - T - l.dl), p1 = spot(l, 1, 0, q), p0 = spot(l, 0, 0, q), c = [torn(l.sd, left(l, q)), l.w / 100, 1, pack(q, max(80, hypot(p1[0] - p0[0], p1[1] - p0[1])) / 1000)], born = t - T - l.dl > 0;
        for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const x = i / N, y = j / M * 2 - 1, [px, py] = born ? spot(l, x, y, q) : p0; c[2] = (front ? .86 : .64) * l.k + .36 * x; m.put(id++, px, py, x, y, c); } }
      m.done();
    });
    for (const z of [0, 1]) s.particles((z ? bits : clots)[front ? 1 : 0], seed + 31 + z + (front ? 7 : 0), rr => {
      const l = list[floor(rr() * list.length)], x = z ? .55 + rr() ** .8 * 1.05 : .6 + rr() * .75, y = rr() * 2.4 - 1.2, dl = l.dl + rr() ** 2 * .06, sz = z ? 2.2 + rr() ** 4 * 8.5 : 9 + rr() ** 2 * 17, len = 24 + rr() * 50, L = (.36 + rr() * .44) / pace, br = .6 + rr() * .8, jx = (rr() - .5) * 80, jy = (rr() - .5) * 100;
      return t => { const q = t - T - dl, j = q / L; if (j < 0 || j > 1) return null; const p = spot(l, x, y, q), f = spot(l, 0, y, q)[1]; if (p[1] > f - 2 && q > .1) return null; const e = blast(q, 3), X = p[0] + jx * e, Y = p[1] + jy * e, off = front && clear ? clear(X, Y) : 1; if (off <= 0) return null;
        return z ? {x: X, y: Y, size: sz * 1.4, wide: sz, stretch: .8, color: [.55, .90, 1], gain: off * br * min(1, .4 + q * 20) * (1 - j * j)} : {x: X, y: Y, size: len * min(1, .3 + q * 12) * (1 - j * .5), wide: sz * (1 - j * .7), color: [.8, 1.05, 0], cover: off * 1.7 * (1 - j * .6)}; };
    }, z ? {frag: BEAD, layer: front ? 'front' : 'floor'} : {frag: BLOB, into: k.water.scene, blend: s.blend.ADD});
  }
}
/** 着水。水が左右へ割れて、大きな1対の翼になって立つ。真ん中は低く、手前は駒の前だけ低く割る。床は泡が沸き立つ */
function plunge(s, face, {T, end, clear}) {
  const r = rng(83), leaves = [], add = (deg, h, o, w, more = {}) => leaves.push({u: UP, v: ROW, a: deg * RAD, h, o, w, ...more});
  const FAN = [[353, 140, 3.35, 210, -.14], [343, 250, 3.15, 260, -.20], [331, 362, 2.75, 300, -.24], [317, 440, 2.12, 310, -.22], [299, 316, 1.22, 220, -.10]];
  for (const m of [1, -1]) for (const [deg, h, o, w, bend] of FAN) { const d = m > 0 ? deg : 540 - deg; add(d + (r() - .5) * 5, h * (.92 + .16 * r()), o * (.94 + .14 * r()), w, {bend: bend * m, k: 1.12, dl: .004 * r()}); add(d - m * (7 + 5 * r()), h * (.58 + .2 * r()), o * (1.12 + .2 * r()), w * .72, {bend: bend * m * .7, k: .86, dl: .014 + .018 * r()}); }
  for (const [d, h] of [[270, 150], [255, 128], [285, 134]]) add(d, h, .72 + .25 * r(), 190, {k: .8, dl: .008});
  for (let i = 0; i < 11; i++) { const x = i / 10 * 2 - 1, m = abs(x); add(90 - x * 84 + (r() - .5) * 6, mix(44, 150, smooth(clamp(m * 1.35 - .30))) * (.85 + .3 * r()), (x < 0 ? mix(1.1, 1.75, m) : mix(1.1, 2.2, m)) * (.85 + .3 * r()), 130 + 40 * r(), {k: .95}); }
  crown(s, face, {T, end, leaves, seed: 83, jets: [84, 26], clear});
  const K = 100, R = 28, m = sheets(s, face.back.scene, 1, R, K, CHURN, {ext: 0, amt: 0, ero: 0, wear: 0, fo: 1, li: 0}); let id = 0;
  for (let i = 0; i <= R; i++) for (let j = 0; j <= K; j++) { const a = j / K * TAU, rr = .02 + 2.6 * i / R, [x, y] = ground(UP + cos(a) * rr, ROW + sin(a) * rr); m.put(id++, x, y, cos(a) * rr, sin(a) * rr, [1, 1, 1, 1]); } m.done();
  s.tick(t => { const q = t - T; m.mesh.visible = q > 0 && q < .60; if (!m.mesh.visible) return; m.u.ext = 1.75 * blast(q + .012, 9) + .3 * q; m.u.amt = min(1, .5 + q * 12); m.u.wear = .7 * smooth(seg(q, .06, .4)); m.u.ero = 1.7 * smooth(seg(q, .07, .58)); m.u.fo = 1 + .4 * exp(-q * 6); m.u.li = .6 * exp(-q * 11); });
}
/** 水の筋を飛ばす。1本 {x, y 根元px, a 向き, h 長さpx, w 太さpx, T 生まれる時, L 寿命, c 曲がり, g 落ち方, sd 種, k 濃さ} */
function spurts(s, scene, list, {thick = 1.25} = {}) {
  const rb = s.ribbon({max: 10 * list.length, frag: JET, into: scene, blend: s.blend.ADD});
  s.tick(t => { const live = list.filter(o => t > o.T && t < o.T + o.L); rb.mesh.visible = live.length > 0; if (!live.length) return;
    rb.draw(live.map(o => { const q = t - o.T, j = q / o.L, d = o.h * blast(q, 16), b0 = .92 * seg(j, .16, 1) ** .8, tx = cos(o.a), ty = sin(o.a);
      return {p: Array.from({length: 9}, (_, n) => { const x = mix(b0, 1, n / 8), e = d * x, k = (o.c ?? 0) * x * x * d; return [o.x + tx * e - ty * k, o.y + ty * e + tx * k + 900 * q * q * (.2 + x) * (o.g ?? 1)]; }), w: o.w * (1 - .5 * j), c: [torn(o.sd, smooth(seg(j, .2, .9))), .55 + .5 * o.sd, 1.05, thick * (o.k ?? 1) * (1 - j * j)]}; })); });
}
/** 引きずられる道。敵が通った所から、左右へ水が割れて立つ。着水へ向けて高くなる */
function wake(s, face) {
  const U0 = UC - .34, U1 = min(UP - .06, U0 - .05), when = u => clamp((U0 - u) / (U0 - U1)) ** (1 / 1.6) * (DIVE - HIT), r = rng(59), leaves = [];
  for (const side of [-1, 1]) for (let i = 0; i < 11; i++) { const u = mix(UC - .48, UP + .35, (i + .6 * r()) / 11), k = clamp((UC - .48 - u) / max(.01, UC - UP - .83)); leaves.push({u: u + .12, v: ROW + side * .10, a: side * (34 + 30 * r()) * RAD, h: mix(58, side < 0 ? 176 : 92, k) * (.8 + .4 * r()), o: mix(.85, 1.75, k) * (.75 + .5 * r()), w: 70 + 46 * r(), r0: .10 + .16 * r(), dl: when(u), k: .98}); }
  crown(s, face, {T: HIT, end: DIVE + .42, leaves, seed: 61, jets: [40, 26], clots: [60, 40], bits: [420, 240], pace: 1.5});
}
const SWIRL = `
  float arc(float r,float d,float R0,float w,float L,float sd){
    float k=1.-clamp(d/L,0.,1.);if(k<=0.||d<0.)return 0.;
    float n=noise(vec2(d*2.3+sd,r*5.+sd)),n2=noise(vec2(d*3.6+sd*3.,r*17.+sd)),n3=noise(vec2(d*5.+sd,r*43.)),wd=w*smoothstep(-.02,.42,d)*(.25+.75*pow(k,.7));
    float x=(R0+.05*(n-.5)-r)/max(wd,.01);if(x<0.||x>1.)return 0.;                                  // 0 が外の縁、1 が内の縁
    float body=smoothstep(0.,.10,x)*pow(1.-x,1.1),fib=.16+.70*smoothstep(.36,.74,n2*.55+n3*.45)+1.2*exp(-x*13.);
    return body*fib*pow(k,1.2)*smoothstep(0.,.10,d)*smoothstep(-.1,.25,k-.5*n2);
  }
  vec4 fx(vec2 p){
    vec2 g=vec2(p.x,-p.y)*half_;float r=length(g);if(r>half_*.98||r<.3)discard;float a=atan(g.y,g.x),d=mod(a-ph,6.2831853);
    float A=arc(r,d-.05,R+.92,1.05,L,1.3),B=arc(r,d+.02,R+.50,.80,L*.80,5.1),C=arc(r,d-.12,R+.05,.62,L*.62,9.7),gd=arc(r,d-.06,R+.84,.15,L*.9,3.3);
    float hot=exp(-d*2.6),v=(A*1.1+B*.8+C*.55)*mix(1.,smoothstep(L*(1.-gone)+.01,L*(1.-gone)-.9,d),step(.001,gone));
    vec3 c=mix(mix(deep,mid,smoothstep(0.,.42,v)),core,smoothstep(.45,1.10,v+hot*.4))*v*(1.05+1.2*hot)+vec3(1.,.72,.22)*gd*(.8+1.4*hot)*(1.-gone);
    return vec4(c*k,clamp(v*.40*k,0.,.7));
  }`;
const BLUR = `vec4 fx(vec2 p){vec4 c=texture(pa,p*.5+.5);float a=c.a;vec3 k=mix(mix(deep,mid,.35+.8*c.r),mix(gd*.6,gc,c.r),step(.5,c.g))*(.55+.9*c.r)+core*pow(c.r,3.)*.8;return vec4(k*a*gain,a*gain*.55);}`;
const HOTS = `vec4 fx(vec2 p){vec2 u=p*.5+.5;vec4 c=texture(pa,u),b=textureLod(pa,u,4.);return vec4((mix(mid,core,c.r)*c.a*(.25+1.1*c.r)+mid*b.a*.30)*gain,0.);}`;
const HEAT = `vec4 fx(vec2 p){float y=abs(p.y),n=noise(vec2(p.x*9.-t*30.,1.))*.6+noise(vec2(p.x*23.-t*61.,5.))*.4,pu=smoothstep(.46,.86,n),e=smoothstep(0.,.05,p.x)*smoothstep(1.,.95,p.x);
  float c=exp(-y*y*34.),h=pow(max(1.-y,0.),2.2);return vec4((mix(mid,core,.75)*c*(.25+1.7*pu)+mid*h*(.30+.9*pu))*e*k,c*pu*.35*min(k,1.)*e);}`;
const LINE = `vec4 fx(vec2 p){float x=p.x*.5+.5,w=pow(x,.8)*smoothstep(1.,.90,x),b=smoothstep(w,0.,abs(p.y)),c=smoothstep(w*.4,0.,abs(p.y));return vec4((col*b+vec3(1.)*c*.8)*gain,b*gain*.3);}`;
const CAUST = VOR + `vec4 fx(vec2 p){
  float r=length(p);if(r>1.)discard;vec2 g=p*5.,d=p/max(r,1e-3);float n=fbm(g*.9+3.),m=fbm(g*.9+11.),lob=.62+.55*noise(d*2.2+4.)+.25*noise(d*6.+1.);
  vec2 w=g*1.15+vec2(n,m)*1.5-d*go*.35;vec2 a=vor(w),b=vor(w*1.9+7.);float net=exp(-a.y*6.5)+.6*exp(-b.y*5.5)*smoothstep(.25,.7,n),x=r/(.62*lob),f=exp(-x*x*3.2)*smoothstep(1.,.7,r);
  vec3 c=mix(mid,core,clamp(net*.7+exp(-x*x*9.)*.5,0.,1.))*f*(.16+.55*net*(.4+n)+.55*exp(-x*x*12.));return vec4(c*k,0.);}`;
const DROPS = 22, FILM = VOR + `
  const vec3 DP[${DROPS}]=vec3[](/*滴*/);
  float net(vec2 p,float ph){p+=(vec2(noise(p*.8+ph),noise(p*.8+ph+5.))-.5)*1.1+vec2(sin(p.y*2.3+t*2.1+ph),cos(p.x*2.1-t*1.9+ph))*.12;float a=vor(p+.22*vec2(sin(t*1.7+ph),cos(t*1.5))).y;return exp(-a*13.)+.30*exp(-a*4.);}
  float vein(vec2 p,float k){vec2 w=vec2(fbm(p*1.6+k*3.7),fbm(p*1.6+k*5.1+9.))*1.5;float a=noise(p*1.5+w+k*7.3)-.5,b=noise(p*3.4+w*1.6+k*2.9)-.5,la=abs(a)/max(fwidth(a),.0012),lb=abs(b)/max(fwidth(b),.0016);return exp(-la*.75)+.17*exp(-la*.15)+.4*exp(-lb*.85)*smoothstep(.13,.0,abs(a));}
  float hgt(vec2 g,float f){return fbm(g*2.4+vec2(-t*.35,t*.2))+.4*fbm(g*6.+vec2(t*.5,0.))+.3*smoothstep(0.,.25,f);}
  float area(vec2 g){
    float r=length(g),n=noise(g*1.5+3.),n2=noise(g*4.3+9.),n3=noise(g*11.);vec2 d=g/max(r,1e-3);
    float R=ext*(.60+.50*noise(d*1.7+2.)+.26*noise(d*4.6+6.)),a=min((R-r)*.8,.6)+(n2-.5)*.15+(n3-.5)*.05;
    float b=.27+.18*(n-.5)*2.+(n2-.5)*.16+(n3-.5)*.05-abs(g.y+.02*sin(g.x*4.))-.7*smoothstep(1.75,2.40,g.x)-smoothstep(.2,-.3,g.x)-step(g.x,head)*9.;
    return wide>.5?max(a,b):b;
  }
  vec4 fx(vec2 p){
    vec2 g=vec2(p.x,-p.y)*half_+vec2(off,0.);float f=area(g);if(f<-.03)return vec4(0.);
    float r=length(g),n1=noise(g*2.3+5.),dr=fbm(g*2.6+5.)*.62+noise(g*8.)*.22+.30*smoothstep(0.,.5,f),lay=smoothstep(dry-.09,dry+.09,dr),w=smoothstep(0.,.045,f)*lay;
    float crest=0.;vec2 N=vec2(0.);
    for(int i=0;i<4;i++){float x=q-.03-float(i)*.17;if(x<0.)continue;float R=.3+2.5*(1.-exp(-x*2.4)),l=(r-R+(n1-.5)*.34)/(.10+.05*x),A=exp(-l*l)*exp(-x*2.3);crest+=A;N-=g/max(r,.05)*l*A;}      // 外へ走る波
    for(int i=0;i<${DROPS};i++){float x=t-DP[i].z;if(x<0.||x>.62)continue;vec2 e=g-DP[i].xy;float L=length(e),k=1.-x/.62,l=(L-x*.80)/.042,l2=(L-x*.46)/.035,A=(exp(-l*l)+.6*exp(-l2*l2))*k*k;crest+=A*.8;N-=e/max(L,.02)*l*A;}      // 落ちた滴の輪
    float e=.03;vec2 S=vec2(hgt(g+vec2(e,0.),f)-hgt(g-vec2(e,0.),f),hgt(g+vec2(0.,e),f)-hgt(g-vec2(0.,e),f))/(2.*e)+N*2.2;
    float deep=smoothstep(.0,.55,f);vec3 c=mix(vec3(.02,.17,.22),vec3(.003,.055,.125),deep)*(.7+.6*n1);
    float wb=net(g*1.9+S*.05,0.)*.62+net(g*3.2+4.+S*.05,2.4)*.32;c+=mix(mid,core,.20)*wb*(.10+.60*hot)*(.25+1.1*n1);
    float sp=pow(max(dot(normalize(vec3(-S*.36,1.)),normalize(vec3(.30,-.42,.86))),0.),70.);c+=core*sp*(.35+.7*hot);
    c+=mix(mid,core,.55)*min(crest,1.3)*(.30+.55*n1)*(.35+hot);
    float bub=fbm(g*8.+vec2(0.,t*.15)),b2=noise(g*23.+3.),fl=vor(g*8.5+vec2(n1,bub)*2.2+g*(.35*q)).y,ed=exp(-pow((f-.022)*42.,2.))*smoothstep(.40,.66,bub*.8+b2*.25),pat=smoothstep(fade,fade+.20,fbm(g*2.9+vec2(7.,2.)))*(smoothstep(.24,.03,fl)*.55+.55*b2)+smoothstep(fade+.12,fade+.34,bub)*.45*b2;
    float fo=clamp(ed*(.42+.5*hot)+pat*.9*smoothstep(0.,.1,f)+min(crest,1.)*smoothstep(.42,.60,bub)*.6,0.,1.)*lay;
    c=mix(c,mix(mix(deep_,mid,.65),core,.15+.75*b2*bub*1.6)*.92,fo*.80);
    float a=mix(.20,.62,deep)*w;a=max(a,fo*.7*smoothstep(-.02,.03,f));
    float qz=t-zt,am=qz<0.?0.:exp(-qz*3.4)*1.3+(.05+.42*pow(hash(vec2(floor(t*8.),3.)),2.))*smoothstep(3.1,2.6,t),k=floor(t*18.),fr=smoothstep(.5,0.,r-qz*9.),pt=mix(1.,smoothstep(.40,.60,noise(g*1.3+floor(t*6.)*3.1)),smoothstep(.1,.5,qz));
    float z=vein(g*1.25,k)*am*fr*pt*smoothstep(2.6,1.4,r)*smoothstep(.0,.10,f)*lay;
    vec3 zk=mix(vec3(1.,.62,.08),vec3(1.,.95,.72),smoothstep(.45,1.2,z))*z*1.25;float zm=clamp(zk.r*1.1,0.,.85);
    return vec4(c*max(w,fo*.9)*(1.-zm)+zk,max(a*(1.-zm*.4),zm*.5))*show;
  }`;
const SMEAR = `vec4 fx(vec2 p){float x=p.x,n=noise(vec2(x*2.-t*11.,p.y*5.+3.))*.5+noise(vec2(x*4.5-t*27.,p.y*15.))*.5,b=smoothstep(1.,.45,abs(p.y)+x*.55*(.4+n)),f=smoothstep(.36,.70,n+.22*(1.-x)),a=b*pow(1.-x,1.25)*(.08+.95*f)*k;return vec4(mix(mid,core,f*.75)*a*1.5,a*.45);}`;
function build(s) {
  UC = 10.5 + away()[0]; UP = goal() ? min(UC, max(UA + 1, goal()[0])) : max(UA + 1, UC - 2);        // 撃つたびに、敵の居る列から決め直す
  DV = goal() ? max(-.6, min(.6, goal()[1] - ROW)) : 0;
  const pond = poolAt(UP, ROW), dry = pond?.length === 0, spot = real(UP, ROW), zap = cell => [{cell, T: MARK - .03, end: 3.6, r: 1.15, k: 1.15}];
  const {A, B, C, D} = s.actor; A.cell(UA, ROW); C.cell(UC, ROW); D.cell(13.5, 5.5); B.cell(2.4, 12.1);
  const offA = (([x, y], p) => [x - p.x, y - p.y])(A.at, stand(UA, ROW)), offC = (([x, y], p) => [x - p.x, y - p.y])(C.at, stand(UC, ROW));
  const posA = t => { const p = stand(UA, ROW), b = bodyA(t); return [p.x + offA[0] + b[0], p.y + offA[1] + b[1]]; };
  const posC = t => { const p = stand(colC(t), rowC(t)), b = bodyC(t); return [p.x + offC[0] + b[0], p.y + offC[1] + b[1]]; };
  const SIZE = 204, BIG = 222, HOLD = [16, 3], tiltTo = (a, b) => atan2(b[1] - a[1], b[0] - a[0]);
  const orbit = (t, r, da = 0) => { const a = ang(t) + da; return lift(UA + cos(a) * r, ROW + sin(a) * r, 50); };
  const shot0 = orbit(REL, reach(REL)), shot1 = (p => [p[0] + HOLD[0], p[1] + HOLD[1]])(posC(BITE)), aim = tiltTo(shot0, shot1);
  const near = (from, to, k) => { let d = (to - from) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return from + d * k; };
  const hookAt = t => t < REL ? orbit(t, reach(t)) : t < BITE ? (q => [mix(shot0[0], shot1[0], q), mix(shot0[1], shot1[1], q)])(seg(t, REL, BITE) ** 1.08) : (p => [p[0] + HOLD[0], p[1] + HOLD[1]])(posC(t));
  const spinOf = t => { const r = reach(t); return tiltTo(orbit(t, r - .5), orbit(t, r + .5, .10)); };
  const hookRot = t => t < REL ? near(spinOf(t), aim, smooth(seg(t, REL - .045, REL))) : t < BITE ? aim : near(aim, tiltTo(handAt(t), hookAt(t)), smooth(seg(t, BITE, TAUT + .01))) - .22 * smooth(seg(t, DIVE, DIVE + .12));
  const hookSize = t => t < REL ? SIZE * mix(.40, 1, easeOut(seg(t, 0, .15))) * mix(clamp(hypot(...orbit(t, reach(t) + .5, .10).map((v, i) => v - orbit(t, reach(t) - .5)[i])) / 97, .70, 1.05), 1, seg(t, REL - .045, REL)) : mix(SIZE, BIG, seg(t, REL, BITE));
  const LEAD = .62, handAng = t => t < REL ? ang(t) - LEAD : mix(OFF - LEAD, .13, smooth(seg(t, REL, BITE)));
  const handAt = t => { const [x, y] = posA(t), a = handAng(t); return [x + cos(a) * HAND, y + sin(a) * HAND * .86 + 4]; };
  sigil(s, {cell: A, size: 3.3, emblem: '綱', T0: 0, HIT: DIVE, T1: 2.35, pal1: PAL.金, pal2: PAL.海, base: PAL.海, spin: 2.6, whirl: 40, power: .42, curtain: .55, seed: 3});
  if (!pond) 水.pool(s, {cells: [[UP, ROW, -5]], burst: 0, zap: zap([UP, ROW]), seed: 5}); else if (!dry) onBoard(() => 水.pool(s, {cells: pond.map(([u, v]) => [u, v, -5]), burst: 0, zap: zap(spot), seed: 5}));
  const HALF = 4.0, sw = s.decal({cell: [UA, ROW], size: HALF * 2, layer: 'floor', frag: SWIRL, u: {half_: HALF, ph: 0, R: 2.2, L: 1, k: 0, gone: 0, core: PAL.青白.core, mid: PAL.海.mid, deep: PAL.海.deep}, div: 36}); sw.mesh.position.y = -50;
  s.tick(t => { const out = seg(t, REL, REL + .11); sw.on = t > .04 && out < 1; if (!sw.on) return; sw.u.ph = ang(min(t, REL)); sw.u.gone = out; sw.u.R = reach(min(t, REL)) + .25 * out; sw.u.L = clamp(omega(min(t, REL)) * .126, .3, 5.7); sw.u.k = smooth(seg(t, .04, .14)) * (.55 + .85 * seg(t, .1, REL)) * (1 - out) ** .7; });
  const under = sw.mesh.renderOrder + .5, fine = waterFace(s, PAL.海, {lift: 0, front: false});      // 振る水と、綱から弾ける水。鉤と綱の下に描く
  const SNAP = [[TAUT, 160, .25, 1.0, 0], [.708, 118, .16, .92, 1], [.762, 140, .155, .98, 2], [.806, 163, .15, 1.04, 3], [.843, 187, .145, 1.1, 4], [.875, 212, .15, 1.18, 5]];      // 綱から水が弾ける [時刻, 高さ, 寿命, 濃さ, 番]。間を詰めながら大きくなる
  const throb = t => SNAP.reduce((a, [T], i) => i && t >= T ? max(a, exp(-(t - T) * 26) * (.4 + .12 * i)) : a, 0);
  const hook = figure(s, {name: '鉤', at: hookAt, size: hookSize, rot: hookRot, T0: -.62, HIT: .03, T1: 2.42, how: '霧散', layer: 'floor', pal1: PAL.海, pal2: PAL.金, shadow: .5, seed: 6}), ring = hook.point('環');
  const K = hook.art, blur = s.particles(16, 9, (_, i) => t => {
    const fast = t < REL ? seg(t, .14, REL) : t < BITE + .02 ? 1 : t > HIT && t < DIVE ? .6 : 0; if (!fast || i === 0) return null;
    const u = t - i / 15 * .026, [x, y] = hookAt(u), z = hookSize(u) / 1600; return {x, y, size: K.w * z, wide: K.h * z, spin: hookRot(u), gain: .20 * fast * (1 - i / 16) ** 2};
  }, {frag: BLUR, layer: 'floor', u: {pa: K.pa, core: PAL.海.core, mid: PAL.海.mid, deep: PAL.海.deep, gc: PAL.金.core, gd: PAL.金.mid}}); blur.mesh.renderOrder = under;
  const hot = t => t < REL ? .30 * seg(t, .20, REL) ** 2 : max(1.5 * exp(-(t - REL) * 9), t >= BITE ? 1.1 * exp(-(t - BITE) * 15) : 0, .9 * throb(t), t >= HIT ? 1.3 * exp(-(t - HIT) * 9) : 0) * (1 - seg(t, 1.3, 1.5));
  s.particles(1, 1, () => t => { const g = hot(t); if (g < .02) return null; const [x, y] = hookAt(t), z = hookSize(t) / 1600; return {x, y, size: K.w * z, wide: K.h * z, spin: hookRot(t), gain: g}; }, {frag: HOTS, layer: 'floor', blend: s.blend.ADD, u: {pa: K.pa, core: PAL.青白.core, mid: PAL.海.mid}});
  const snake = (t, x, L) => {                                                      // 飛ぶ間の波打ち。張ると消えて、震えになる
    if (t < REL) return 0; const go = seg(t, REL, BITE), loose = t < TAUT ? 1 - smooth(seg(t, TAUT - .022, TAUT)) : 0, w = sin(PI * x) ** .7;
    const wave = (20 + 26 * x) * loose * smooth(seg(t, REL, REL + .03)) * sin(x * (9 + 4 * go) - t * 95), st = strain(t), q = t - TAUT;
    const ring_ = q > 0 && t < HIT ? (17 * exp(-q * 20) * sin(q * 210) + 13.5 * st ** 1.3 * buzz(t, 197, 137)) * sin(PI * x) + 5 * st ** 1.5 * sin(3 * PI * x) * sin(t * 229) : 0, d = t - DIVE, limp = d > 0 ? 15 * exp(-d * 5) * sin(x * 6.5 - d * 22) * w : 0;
    return wave * w + ring_ + limp;
  };
  const line = t => {
    const a = ring(t), b = handAt(t), n = 44, out = [];
    if (t < REL + .03) { const u = min(t, REL), r1 = max(.3, reach(u) - 1.06), c = [], back0 = lift(UA + cos(ang(u)) * r1, ROW + sin(ang(u)) * r1, 50);
      for (let i = 0; i <= n; i++) { const x = i / n, r = mix(r1, HAND / 97, x), an = ang(u) - LEAD * x ** 1.25, p = lift(UA + cos(an) * r, ROW + sin(an) * r, 50), f = (1 - x) ** 1.5, g = x ** 2; c.push([p[0] + (a[0] - back0[0]) * f + (b[0] - lift(UA + cos(ang(u) - LEAD) * HAND / 97, ROW + sin(ang(u) - LEAD) * HAND / 97, 50)[0]) * g, p[1] + (a[1] - back0[1]) * f + (b[1] - lift(UA + cos(ang(u) - LEAD) * HAND / 97, ROW + sin(ang(u) - LEAD) * HAND / 97, 50)[1]) * g, 0]); }
      if (t < REL) return c; const k = seg(t, REL, REL + .03), L = straight(a, b, t, n); return c.map((p, i) => [mix(p[0], L[i][0], k), mix(p[1], L[i][1], k), 0]); }
    return straight(a, b, t, n);
  };
  const straight = (a, b, t, n) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, sag = 46 * smooth(seg(t, DIVE, DIVE + .5)); return Array.from({length: n + 1}, (_, i) => { const x = i / n, w = snake(t, x, l); return [mix(a[0], b[0], x) + nx * w, mix(a[1], b[1], x) + ny * w + sag * 4 * x * (1 - x), 0]; }); };
  rope(s, {path: line, w: t => 17 - 2.4 * strain(t), T0: -.6, grow: .1, HIT: TAUT, T1: 2.12, how: '霧散', layer: 'floor', pal1: PAL.海, pal2: PAL.金, aura: .7, seed: 7});
  const hl = s.ribbon({max: 60, frag: HEAT, layer: 'floor', u: {k: 0, core: PAL.青白.core, mid: PAL.海.mid}});
  s.tick(t => { const k = t < TAUT - .01 || t > DIVE + .06 ? 0 : t < HIT ? 1.3 * exp(-(t - TAUT) * 13) + .15 + 1.05 * seg(t, TAUT, HIT) ** 2 + .8 * throb(t) : 1.9 * (1 - seg(t, HIT + .06, DIVE + .06)); hl.mesh.visible = k > .01; if (!hl.mesh.visible) return; hl.u.k = k; hl.draw([{p: line(t), w: 46 + 14 * k}]); });
  const face = waterFace(s, PAL.海);
  for (const z of [0, 1]) s.particles(z ? 760 : 120, 21 + z, r => {
    const tb = .05 + r() ** .62 * (REL - .05), out = r(), a = ang(tb), R = reach(tb), rr = mix(R - .8, R + .85, out), w = omega(tb), [x0, y0] = lift(UA + cos(a) * rr, ROW + sin(a) * rr, 50 + (r() - .5) * 30), v = w * rr * 97 * (.10 + .16 * r()), o = 60 + 260 * r() ** 1.6, vx = sin(a) * v + cos(a) * o, vy = (-cos(a) * v + sin(a) * o) * .66 - 30 - 130 * r(), L = .18 + r() * .30, sz = z ? 1.8 + r() ** 4 * 7 : 6 + r() ** 2 * 12, len = 22 + r() * 46, br = .55 + r() * .8;
    return t => { const q = t - tb, j = q / L; if (j < 0 || j > 1) return null; const e = (1 - exp(-q * 3)) / 3, x = x0 + vx * e, y = y0 + vy * e + 700 * q * q;
      return z ? {x, y, size: sz * 1.4, wide: sz, stretch: 1.1, color: [.55, .90, 1], gain: br * min(1, q * 24) * (1 - j * j)} : {x, y, size: len * min(1, q * 14) * (1 - j * .5), wide: sz * (1 - j * .7), color: [.7, 1.05, 0], cover: 1.5 * (1 - j * .6)}; };
  }, z ? {frag: BEAD, layer: 'floor'} : {frag: BLOB, into: fine.back.scene, blend: s.blend.ADD});
  s.particles(170, 31, r => { const T = mix(REL, BITE + .01, r() ** 1.2), o = (r() - .5), L = .10 + r() * .16, len = 110 + r() * 260, th = 3 + r() ** 2 * 12, c = r() < .16 ? PAL.金 : PAL.海, [x0, y0] = hookAt(T), nx = -sin(aim), ny = cos(aim), back_ = 10 + r() * 90, w = 118;
    return t => { const q = t - T, j = q / L; if (j < 0 || j > 1) return null; const d = -back_ + 210 * q; return {x: x0 + cos(aim) * d + nx * o * w * (1 + j * .5), y: y0 + sin(aim) * d + ny * o * w * (1 + j * .5), size: len * (1 - j * .45), wide: th * (1 - j) + 1.5, spin: aim, color: c.mid, gain: 1.7 * (1 - j) ** 1.4}; }; }, {frag: LINE, layer: 'floor'}).mesh.renderOrder = under;
  { const r = rng(35), L = [], fw = [cos(aim), sin(aim)], nm = [-fw[1], fw[0]], put = (x, y, a, h, w, T, life, c, k = 1) => L.push({x, y, a, h, w, T, L: life, c, k, sd: r()});
    for (let i = 0; i < 52; i++) { const o = (r() - .5) * 2, a = aim + o * .72; put(shot0[0] + nm[0] * o * 62 - fw[0] * 30 * abs(o), shot0[1] + nm[1] * o * 62 - fw[1] * 30 * abs(o), a, (130 + 300 * r() ** 1.3) * cos(o * 1.0), 7 + 13 * r() ** 2, REL + .012 * r(), .20 + .14 * r(), (r() - .5) * .3, 1.15); }
    for (let i = 0; i < 150; i++) { const T = mix(REL + .004, BITE, r()), p = hookAt(T), sd_ = i % 2 ? 1 : -1, off = 14 + 44 * r(), b = 30 + 70 * r(); put(p[0] - fw[0] * b + nm[0] * sd_ * off, p[1] - fw[1] * b + nm[1] * sd_ * off, atan2(nm[1] * sd_ - fw[1] * .75, nm[0] * sd_ - fw[0] * .75) + (r() - .5) * .5, 46 + 120 * r() ** 1.3, 5 + 9 * r() ** 2, T, .17 + .13 * r(), sd_ * (.15 + .3 * r()), .95); }
    for (let i = 0; i < 70; i++) { const o = (r() - .5) * 2, a = aim + o * 1.5; put(shot1[0] - fw[0] * 6, shot1[1] - fw[1] * 6, a, (80 + 210 * r() ** 1.4) * (1 - .45 * abs(o)), 7 + 11 * r() ** 2, BITE + .008 * r(), .20 + .15 * r(), (r() - .5) * .35, 1.1); }
    spurts(s, fine.back.scene, L); }
  const hump = x => max(0, sin(PI * x)) ** .85, thick_ = v => .5 + Math.asin(clamp(v * 2 - 1, -1, 1)) / PI;   // hump 両端が低い山なり、thick_ 真ん中に多い散らばり
  for (const [T, high, L, k, i] of SNAP) {
    const r = rng(300 + i * 17), N = 12, M = 6, fins = [], jets = [];
    const knot = Array.from({length: i ? 3 + i % 2 : 5}, (_, j, n = i ? 3 + i % 2 : 5) => (j + .5 + (r() - .5) * .5) / n), at_ = w => clamp(knot[floor(r() * knot.length)] + (r() - .5) * w, .02, .98);       // 水が房になって出る所
    for (const side of [-1, 1]) {
      for (let j = 0, n = i ? 5 : 12; j < n; j++) { const x = i ? at_(.16) : (j + .5 + (r() - .5) * .6) / n; fins.push({side, x, w: (i ? 96 : 118) * (.8 + .6 * r()), h: high * (.62 + .6 * r()) * hump(x), lean: (.5 - x) * -150 + (r() - .5) * 40, sd: r()}); }
      for (let j = 0, n = i ? 4 + i : 17; j < n; j++) { const x = i ? at_(.20) : thick_(r()); jets.push({side, x, h: high * (.6 + r() ** 1.5 * 1.35) * (.12 + .88 * hump(x)), lean: (.5 - x) * -230 + (r() - .5) * 150, w: 8 + r() ** 1.6 * 17, sd: r(), fo: .3 + .7 * r(), dl: r() * .02}); }
    }
    /** 綱から外へ飛ぶ水。x 根元から先、y 横 */
    const at = (P, o, x, y, q) => { const u = clamp(o.x + y * (o.w0 ?? 0) / P.len), [bx, by] = P.p(u), d = o.h * blast(q, 15) * x, d2 = o.lean * x * x * blast(q, 9); return [bx + P.nx * o.side * d + P.tx * d2, by + P.ny * o.side * d + P.ty * d2 + 900 * q * q * (.25 + x)]; };
    const frame = t => { const l = line(t), n = l.length - 1, dx = l[n][0] - l[0][0], dy = l[n][1] - l[0][1], len = hypot(dx, dy) || 1; return {len, tx: dx / len, ty: dy / len, nx: -dy / len, ny: dx / len, p: u => { const f = u * n, i0 = min(n - 1, floor(f)); return [mix(l[i0][0], l[i0 + 1][0], f - i0), mix(l[i0][1], l[i0 + 1][1], f - i0)]; }}; };
    const m = sheets(s, fine.back.scene, fins.length, N, M, LEAF, {age: 0, thick: 1, foam: 0, li: 0, own: 0, pace: 1}), jb = s.ribbon({max: 900, frag: JET, into: fine.back.scene, blend: s.blend.ADD});
    s.tick(t => { const q = t - T, j = q / L, on = j > 0 && j < 1; m.mesh.visible = jb.mesh.visible = on; if (!on) return; m.u.age = .10 + .9 * smooth(seg(j, .15, .95)); m.u.thick = 1.7 * k * (1 - .45 * j); m.u.foam = .5 * exp(-q * 14) + .08; m.u.li = 1.0 * exp(-q * 18); const brk = smooth(seg(j, .2, .9));
      const P = frame(t); jb.draw(jets.map(o => { const q1 = max(0, q - o.dl), b0 = .9 * seg(j, .25, 1); return {p: Array.from({length: 9}, (_, n) => at(P, o, mix(b0, 1, n / 8), 0, q1)), w: o.w * (1 - .5 * j), c: [torn(o.sd, brk), o.fo, 1, 1.2 * k * (1 - j ** 2)]}; })); });
    fine.subs.push(t => { const q = t - T; if (q < -.02 || q > L + .02) return; let id = 0; const P = frame(max(t, T)), q1 = max(0, q);
      for (const o of fins) { const c = [torn(o.sd, 1), o.w / 90, 1, pack(0, max(70, o.h * blast(q1, 15)) / 1000)]; o.w0 = o.w * .5; for (let a0 = 0; a0 <= N; a0++) for (let b0 = 0; b0 <= M; b0++) { const x = a0 / N, y = b0 / M * 2 - 1, [X, Y] = at(P, o, x, y, q1); c[2] = .82 + .30 * x; m.put(id++, X, Y, x, y, c); } } m.done(); });
    for (const z of [0, 1]) s.particles(z ? (i ? 40 + 16 * i : 190) : (i ? 18 + 7 * i : 70), 41 + i * 2 + z, r => { const x = i ? clamp(knot[floor(r() * knot.length)] + (r() - .5) * .3, .02, .98) : thick_(r()), side = r() < .5 ? -1 : 1, v = high * (4.4 + r() ** 1.6 * 9) * (.15 + .85 * hump(x)), al = (x - .5) * -900 + (r() - .5) * 420, l = .13 + r() * .24, sz = z ? 1.8 + r() ** 4 * 7.5 : 6 + r() ** 2 * 12, len = 18 + r() * 38, br = .6 + r() * .8, dl = r() ** 2 * .03;
      return t => { const q = t - T - dl, j = q / l; if (j < 0 || j > 1) return null; const P = line(T + dl), p = P[floor(x * 44)], n = [P[44][0] - P[0][0], P[44][1] - P[0][1]], m = hypot(...n) || 1, e = (1 - exp(-q * 7)) / 7, X = p[0] - n[1] / m * side * v * e + al * e, Y = p[1] + n[0] / m * side * v * e + 620 * q * q;
        return z ? {x: X, y: Y, size: sz * 1.4, wide: sz, stretch: 1, color: [.55, .90, 1], gain: k * br * min(1, .3 + q * 30) * (1 - j * j)} : {x: X, y: Y, size: len * min(1, .3 + q * 16) * (1 - j * .5), wide: sz * (1 - j * .7), color: [.75, 1.1, 0], cover: 1.6 * k * (1 - j * .6)}; };
    }, z ? {frag: BEAD, layer: 'floor'} : {frag: BLOB, into: fine.back.scene, blend: s.blend.ADD});
  }
  for (const z of [0, 1]) s.particles(z ? 1050 : 180, 61 + z, r => {
    const drag = r() < .55, tb = drag ? mix(HIT, DIVE + .01, r() ** .8) : mix(TAUT, HIT, r() ** .48), u = colC(tb), v = ROW + (r() < .5 ? -1 : 1) * (.10 + .16 * r()), [x0, y0] = ground(u - .10 + (r() - .5) * .3, v), k = drag ? .6 + .9 * seg(tb, HIT, DIVE) : .32 + .95 * seg(tb, TAUT, HIT) ** 1.5, vx = -(120 + 520 * r()) * k + (drag ? 0 : 60), vy = (v < ROW ? -1 : 1) * (30 + 220 * r()) * k - (110 + 420 * r() ** 1.5) * k, L = .16 + r() * .30, sz = z ? 1.8 + r() ** 4 * 7 : 7 + r() ** 2 * 13, len = 24 + r() * 50, br = .6 + r() * .8;
    return t => { const q = t - tb, j = q / L; if (j < 0 || j > 1) return null; const e = (1 - exp(-q * 3.4)) / 3.4, x = x0 + vx * e, y = y0 + vy * e + 760 * q * q;
      return z ? {x, y, size: sz * 1.4, wide: sz, stretch: 1.2, color: [.62, .92, 1], gain: br * min(1, .3 + q * 28) * (1 - j * j)} : {x, y, size: len * min(1, .3 + q * 14) * (1 - j * .5), wide: sz * (1 - j * .7), color: [.8, 1.05, 0], cover: 1.6 * (1 - j * .6)}; };
  }, z ? {frag: BEAD, layer: 'floor'} : {frag: BLOB, into: face.back.scene, blend: s.blend.ADD});
  { const r = rng(63), M = []; for (let i = 0; i < 190; i++) { const d = i % 2 ? 1 : -1, T = mix(HIT + .006, DIVE - .006, r() ** .7), k = seg(T, HIT, DIVE), [x, y] = ground(colC(T) + .05 + .25 * r(), ROW + d * (.12 + .26 * r()));
      M.push({x, y, a: d * (.10 + .50 * r() ** 1.4) * (d < 0 ? 1.25 : .8), h: mix(120, 330, k) * (.45 + .85 * r()), w: 6 + 13 * r() ** 2, T, L: .15 + .12 * r(), c: -d * (.10 + .25 * r()), g: .5, sd: r(), k: 1.1}); }
    for (let i = 0; i < 44; i++) { const d = i % 2 ? 1 : -1, [x, y] = ground(UC - .30 + .2 * r(), ROW + d * (.05 + .25 * r())); M.push({x, y, a: d * (.15 + 1.1 * r()), h: 80 + 170 * r() ** 1.3, w: 7 + 13 * r() ** 2, T: HIT + .010 * r(), L: .18 + .10 * r(), c: -d * .2 * r(), g: .7, sd: r(), k: 1.15}); }        // 足が抜ける
    spurts(s, face.back.scene, M); }                                     // 引きずられる駒の両脇から、後ろへ流れる水
  wake(s, face); plunge(s, face, {T: DIVE - .012, end: 1.98, clear: (x, y) => smooth(seg(x, 745, 830))});
  const P0 = ground(UP, ROW), O = {pal: PAL.青白, pal2: PAL.海}, at0 = [P0[0] - 14, P0[1] - 26];
  光.flash(s, {at: shot1, T: BITE, size: 260, life: .04, ...O, seed: 51});
  光.flash(s, {at: at0, T: DIVE, size: 470, life: .05, ...O, seed: 54});
  { const lt = s.decal({cell: [UP, ROW], size: 10, layer: 'floor', frag: CAUST, u: {k: 0, go: 0, core: PAL.青白.core, mid: PAL.海.mid}}); s.tick(t => { const q = t - DIVE; lt.on = q >= 0 && q < 1.5; if (!lt.on) return; lt.u.k = (1.5 * exp(-q * 13) + .42 * exp(-q * 2.6)) * (1 - seg(q, .9, 1.5)); lt.u.go = 2.6 * blast(q, 4) + .5 * q; }); }
  水.mist(s, {cell: [UP + .2, ROW - 1.5], T: DIVE + .16, size: 2.6, hold: .9, wind: 26, rise: 58, dens: .8, seed: 58});
  const rd = rng(97), wet = Array.from({length: DROPS}, (_, i) => { const a = rd() * TAU, d = .45 + 1.75 * rd() ** .8; return [cos(a) * d * 1.1 + .15, sin(a) * d, DIVE + .46 + 1.15 * (i + rd()) / DROPS]; });
  const HF = 3.3, OFF_ = .55, st = s.decal({cell: [UP + OFF_, ROW], size: HF * 2, layer: 'floor', frag: FILM.replace('/*滴*/', wet.map(p => `vec3(${p.map(v => v.toFixed(3))})`).join(',')), u: {half_: HF, off: OFF_, ext: 0, wide: 0, head: 9, q: 0, hot: 0, dry: -.2, fade: .3, zt: dry ? 1e6 : MARK, show: 1, mid: PAL.海.mid, core: PAL.海.core, deep_: PAL.海.deep}});
  s.tick(t => { st.on = t > TAUT; if (!st.on) return; const q = t - DIVE, u = st.u; u.head = colC(t) - UP + (t < HIT ? .05 : -.05); u.q = q; u.hot = q < 0 ? .5 * strain(t) + 1.3 * seg(t, HIT, HIT + .05) : .10 + .9 * exp(-q * 4.2); u.wide = q > 0 ? 1 : 0; u.show = min(1, .5 + 9 * (t - TAUT));
    u.ext = q > 0 ? 2.5 * blast(q + .01, 6.5) - 1.55 * smooth(seg(t, 1.45, 2.6)) : 0; u.fade = .30 + .36 * smooth(seg(q, .1, .85)); u.dry = -.2 + .72 * smooth(seg(t, 1.95, 2.95)); });
  s.particles(DROPS * 9, 98, (r, i) => { const w = wet[i % DROPS], j = floor(i / DROPS), [x, y] = ground(UP + w[0], ROW + w[1]), a = r() * TAU, v = 30 + 80 * r(), up = 90 + 150 * r(), z = 2.6 + 3.4 * r();
    return t => { const q = t - w[2]; if (!j) return q > 0 || q < -.26 ? null : {x: x + 26 * q, y: y + 1500 * q + 900 * q * q * -.4, size: 34, wide: 5.5, spin: 1.553, color: [.62, .92, 1], gain: 1.1 * smooth(seg(q, -.26, -.16))};
      const l = .26 + .012 * j; return q < 0 || q > l ? null : {x: x + cos(a) * v * q, y: y + sin(a) * v * .5 * q - up * q + 620 * q * q, size: z * 1.3, wide: z, stretch: .9, color: [.62, .92, 1], gain: 1.2 * (1 - (q / l) ** 2)}; };
  }, {frag: BEAD, layer: 'floor'});
  const sm = s.ribbon({max: 40, frag: SMEAR, layer: 'floor', u: {k: 0, core: PAL.青白.core, mid: PAL.海.mid}});
  s.tick(t => { const k = smooth(seg(t, HIT + .015, HIT + .06)) * (1 - seg(t, DIVE + .01, DIVE + .08)); sm.mesh.visible = k > 0; if (!k) return; sm.u.k = 1.15 * k; const n = 18, back_ = min(.10, t - HIT); sm.draw([{p: Array.from({length: n}, (_, i) => { const [x, y] = posC(max(HIT, min(t, DIVE) - back_ * i / (n - 1))); return [x + 30 * i / n, y]; }), w: 118}]); });
  s.particles(150, 79, r => { const tb = mix(TAUT + .02, DIVE, r() ** .48), k = seg(tb, TAUT, DIVE), o = (r() - .5) * 2, x0 = r(), L = mix(.20, .10, k) * (.7 + .6 * r()), len = mix(70, 210, k) * (.6 + .8 * r()), v = mix(500, 2300, k ** 1.5), th = 2.5 + r() ** 3 * 8, c = r() < .14 ? PAL.金 : PAL.海;
    return t => { const q = t - tb, j = q / L; if (j < 0 || j > 1) return null; const a = posC(t), b = posA(t), l = hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, d = l * (-.12 + .85 * x0) + v * q, w = sign(o) * (22 + 70 * abs(o)) * (1 - .80 * clamp(d / l) ** .8); if (d > l - 30) return null; return {x: a[0] + tx * d - ty * w, y: a[1] + ty * d + tx * w, size: len, wide: th * sin(PI * j) + 1, spin: atan2(ty, tx), color: c.mid, gain: (.5 + 1.1 * k) * sin(PI * j)}; }; }, {frag: LINE, layer: 'floor'}).mesh.renderOrder = under;
  const m = mark(s, {actor: C, on: dry ? [] : [[MARK, 2, '水']], fly: .15, seed: 19});
  return t => {
    const q = t - DIVE, a = bodyA(t), c = bodyC(t), k = m.kick(t), st_ = strain(t);
    A.px(a[0], a[1]); A.turn(1, a[2]); C.cell(colC(t), rowC(t)); C.px(c[0] + k[0], c[1] + k[1]); C.turn(1, c[2]);
    const b = t - BITE; C.flash = b >= 0 && b < .22 ? (b < .034 ? 1 : exp(-(b - .034) * 16)) : t < DIVE ? .42 * throb(t) + (t >= HIT ? .5 * exp(-(t - HIT) * 22) : 0) : q >= 0 ? .55 * exp(-q * 16) : 0;
    if (b >= 0 && b < .2) s.shake(9 * exp(-b * 20) * cos(b * 90), 0); if (st_) s.shake(5.2 * st_ ** 1.3 * buzz(t, 199, 157), 2.6 * st_ ** 1.3 * buzz(t, 163, 223)); if (t >= HIT && q < 0) { const g = seg(t, HIT, DIVE); s.shake(-15 * exp(-(t - HIT) * 16) * cos((t - HIT) * 64) + (3 + 6 * g) * buzz(t, 211, 171), (1.5 + 4 * g) * buzz(t, 183, 239)); }        // ガクンと抜けて、着水へ向けて揺れが大きくなる
    if (q >= 0) s.shake(13 * exp(-q * 8) * cos(q * 52), -26 * exp(-q * 7) * cos(q * 44));
    const mid = [(posA(t)[0] + posC(t)[0]) / 2, posA(t)[1] + 20];
    s.dim(q < 0 ? .10 * smooth(seg(t, .05, REL)) + .14 * seg(t, REL, HIT) ** 1.3 : max(.24 * (1 - seg(q, 0, .04)), .20 * exp(-q * 2.2)), [[posA(t)[0], mid[1]], mid, posC(t)], 460);
  };
}

return { info, build };
};
