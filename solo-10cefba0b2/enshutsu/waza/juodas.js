// 試す/enshutsu/utsusu.mjs が、VFX支部の「ユオダス・デベシス」から作った。ここは直さない
export default (yobu) => {
const {THREE, NOISE, CELL, seg, mix, clamp, smooth, easeIn, easeOut, blast, env, rng, ground, stand, cellOf, fit, live, foe, charge} = yobu("舞台");
const {PAL} = yobu("色");
const 雷 = yobu("部品_雷");
const 光 = yobu("部品_光");
const 水 = yobu("部品_水");
const {sigil} = yobu("部品_陣");
const {mark} = yobu("部品_印");
const {sin, cos, exp, log, max, min, abs, hypot, floor, ceil, sqrt, atan2, PI} = Math, TAU = PI * 2;
const HIT = 1.35;
const info = {sec: 3.7, stops: [], HIT, DRY: 3.05};        // DRY は、誰も帯電していなくて水が湧かない時の長さ(雲が消えたら終わり)
const BORN = .27, W0 = 1.6, W1 = 17, LAM = log(W1 / W0) / (HIT - BORN), PSIH = (W1 - W0) / LAM;
const omega = t => t < BORN ? W0 : t < HIT ? W0 * exp(LAM * (t - BORN)) : W1 * exp(-2.6 * (t - HIT)) + .8;
const psi = t => t < BORN ? W0 * (t - BORN) : t < HIT ? W0 * (exp(LAM * (t - BORN)) - 1) / LAM : PSIH + W1 / 2.6 * (1 - exp(-2.6 * (t - HIT))) + .8 * (t - HIT);
const NOISE3 = `
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float cell(vec3 p,float n,float s){p*=n;vec3 i=floor(p),f=fract(p);float a=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 c=vec3(x,y,z),o=h33(mod(i+c,n)+s)-f+c;a=min(a,dot(o,o));}return clamp(1.-a*1.15,0.,1.);}
float grad(vec3 p,float n,float s){p*=n;vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);float r=0.;for(int k=0;k<8;k++){vec3 c=vec3(k&1,(k>>1)&1,(k>>2)&1),g=h33(mod(i+c,n)+s)*2.-1.,w=mix(1.-u,u,c);r+=dot(g,f-c)*w.x*w.y*w.z;}return r;}`;
/** くり返しても継ぎ目の出ない、立体の雑音の箱。r 大きい瘤、g 細かい瘤、b なめらかなうねり */
function noiseBox(s, n = 96) {
  const R = s.renderer, rt = new THREE.WebGL3DRenderTarget(n, n, n, {type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false});
  for (const k of ['wrapS', 'wrapT', 'wrapR']) rt.texture[k] = THREE.RepeatWrapping;
  const m = new THREE.ShaderMaterial({glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: {z: {value: 0}}, vertexShader: 'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `precision highp float;in vec2 u;out vec4 o;uniform float z;${NOISE3}
    void main(){vec3 p=vec3(u,z);float a=cell(p,4.,0.),b=cell(p,8.,7.),c=cell(p,16.,19.);
      o=vec4(a*.62+b*.27+c*.11,b*.55+c*.45,.5+.5*(grad(p,4.,3.)*.62+grad(p,8.,11.)*.30+grad(p,16.,23.)*.18)*1.7,1.);}`});
  const sc = new THREE.Scene(), me = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), cam = new THREE.Camera(); me.frustumCulled = false; sc.add(me);
  for (let i = 0; i < n; i++) { m.uniforms.z.value = (i + .5) / n; R.setRenderTarget(rt, i); R.render(sc, cam); }
  R.setRenderTarget(null); m.dispose(); return rt.texture;
}
const FLAT = .28;      // 奥行きの縮み。横から見た円盤に見せる
const LUMP = (() => { const r = rng(4021), out = [], add = (R, a, y, rad, f) => out.push({R, a, y, r: rad, f, d: r(), e: r(), s: r()}), ring = (n, R, dR, y, dy, rad, dr, f, a0) => { for (let i = 0; i < n; i++) add(R + dR * (r() - .5), a0 + (i + .5 * (r() - .5)) / n * TAU, y + dy * (r() - .5), rad + dr * (r() - .5), f); };
  add(0, 0, .02, 1.10, 0); ring(5, 1.5, .3, 0, .24, .96, .2, .04, .3); ring(8, 2.75, .4, .03, .34, .78, .26, .16, .9); ring(11, 3.85, .5, .05, .42, .52, .24, .42, .1);
  add(.15, 0, .96, .78, .05); ring(5, 1.4, .3, .82, .2, .60, .2, .12, 1.4); ring(7, 2.6, .4, .56, .2, .46, .16, .3, .5);
  add(.1, 2, -.98, .60, .05); ring(5, 1.25, .3, -.84, .16, .52, .14, .12, 2.1); ring(7, 2.45, .4, -.58, .18, .46, .14, .3, 1.1);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) { const x = i / 6; add(3.5 + 2.3 * x, k / 3 * TAU + .6 - x * 1.05 + (r() - .5) * .08, .06 + .16 * (r() - .5) + .10 * x, mix(.56, .20, x), .45 + .5 * x); }
  return out; })();
const NB = LUMP.length, LO = [-9, -2.9, -1.9], HI = [9, 2.9, 2.2], v3 = a => `vec3(${a.map(x => x.toFixed(3))})`;
/** 房を溶かして1つの体にした「中までの深さ」を、毎コマ立体の絵に焼く。r 深さ、g ちぎれやすさ */
const BODY = `precision highp float;in vec2 u;out vec4 o;uniform float z;uniform vec4 B[${NB}];uniform float E[${NB}];
void main(){vec3 p=mix(${v3(LO)},${v3(HI)},vec3(u,z));float s=0.,e=0.;for(int i=0;i<${NB};i++){vec3 d=p-B[i].xyz;d.y*=1.10;float w=exp((B[i].w-length(d))*14.);s+=w;e+=w*E[i];}o=vec4(-log(s+1e-9)/14.,e/(s+1e-9),0.,1.);}`;
const DS = live() ? '.070' : '.040', TE = live() ? '.04' : '.012';
const CLOUD = `precision highp float;precision highp sampler3D;in vec2 vUv;out vec4 outColor;
uniform sampler3D nz,vol;uniform vec4 Z[6],Y[6],H[2];uniform vec2 ext;uniform float t,face,flow,ero,rim,blue,vein,roll,hot,arm,wt,jit,PS,thin;
float hsh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y);}
vec2 uni(vec3 p){return textureLod(vol,(p-${v3(LO)})/(${v3(HI.map((h, i) => h - LO[i]))}),0.).rg;}
float dig(vec3 p,float d,float n){if(p.y>.25)return d;for(int i=0;i<2;i++){if(H[i].z<=.01)continue;vec2 q=vec2(p.x-H[i].x,(p.z-.35)*.8);float r=length(q),a=noise1(vec2(atan(q.y,q.x)*2.2+float(i)*3.,p.y*2.+float(i)));float R=H[i].z*smoothstep(.15,-1.25,p.y)*(.55+.95*a);d=max(d,R-r-n);}return d;}
vec3 dom(vec3 p){p.x-=flow*face;p.y-=roll;return p;}
float arms(vec3 p){if(arm<=0.)return 0.;vec2 g=vec2(p.x,-p.z/${FLAT.toFixed(2)});float R=length(g),th=atan(g.y,g.x)-PS,n=textureLod(nz,vec3(cos(th)*.16,p.y*.22,sin(th)*.16)+.3,0.).b-.5;
  float c=.5+.5*cos(3.*th+1.5*R-8.2*p.y+n*7.);return (pow(c,.7)-.60)*arm*smoothstep(.3,1.6,R)*smoothstep(1.25,.35,p.y);}
float lo(vec3 p){float d=uni(p).r;if(d>1.)return d-.4;vec3 q=dom(p);float a=textureLod(nz,q*.255,0.).r,b=textureLod(nz,q*.66+.31,0.).r;return dig(p,d-(a-.50)*.80-(b-.46)*.40-arms(p),(b-.46)*.60);}
float hi(vec3 p){vec2 dn=uni(p);float d=dn.x;if(d>1.)return d-.4;vec3 q=dom(p);float a=textureLod(nz,q*.255,0.).r,b=textureLod(nz,q*.66+.31,0.).r,c=textureLod(nz,q*1.5+.7,0.).g,w=textureLod(nz,q*vec3(.13,.46,.20)+vec3(.1,t*.03,.4),0.).b,w2=textureLod(nz,q*vec3(.42,1.35,.62)+vec3(.6,t*.05,.2),0.).b;
  d-=(a-.50)*.80+(b-.46)*.40+(c-.45)*.16+arms(p);d=dig(p,d,(b-.46)*.60+(c-.45)*.30);float e=ero*(.35+1.5*dn.y);return d+e*(.42+(w-.5)*3.2+(w2-.5)*1.7);}
void main(){
  vec2 u=vUv*2.-1.;vec3 q0=vec3(u*ext,0.),rd=normalize(vec3(u.x*.06,.34,-1.));
  float zs=face>0.?2.2:0.,ze=face>0.?0.:-1.9,s=${DS}*hsh(gl_FragCoord.xy+jit*17.),S=(zs-ze)/-rd.z,T=1.;vec3 ro=q0+rd*(-zs/-rd.z),C=vec3(0.);
  for(int i=0;i<96;i++){if(s>S||T<${TE})break;vec3 p=ro+rd*s;float d=hi(p);
    if(d>0.){s+=clamp(d*.70,.022,.45);continue;}
    float D=smoothstep(0.,.15,-d),ds=${DS};float a=1.-exp(-D*17.*ds*thin);
    if(a>.002){
      float d0=lo(p);vec2 e=vec2(.06,0.);vec3 N=normalize(vec3(lo(p+e.xyy),lo(p+e.yxy),lo(p+e.yyx))-d0+1e-5);
      float cav=1.-clamp((lo(p+N*.26)-d0)/.26,0.,1.),cav2=1.-clamp((lo(p+N*.60)-d0)/.60,0.,1.),ao=(1.-cav*.85)*(1.-cav2*.60);
      vec3 K=normalize(vec3(-.52,.74,-.22));float oc=0.;oc+=max(0.,.05-lo(p+K*.12))*1.3;oc+=max(0.,.05-lo(p+K*.30))*1.6;oc+=max(0.,-lo(p+K*.62))*1.8;oc+=max(0.,-lo(p+K*1.1))*1.8;float kt=exp(-oc*3.6),kd=clamp(dot(N,K)*.68+.32,0.,1.),fr=pow(1.-clamp(dot(N,-rd),0.,1.),2.2);
      vec3 K2=normalize(vec3(.75,.30,-.30));float k2=clamp(dot(N,K2),0.,1.)*exp(-(max(0.,.05-lo(p+K2*.2))*1.5+max(0.,-lo(p+K2*.6))*2.)*3.6);
      float key=kt*kd,fill=clamp(dot(N,normalize(vec3(-.40,.50,.76))),0.,1.),und=clamp(dot(N,normalize(vec3(-p.x*.22,-.86,.42))),0.,1.);
      vec3 c=vec3(.0022,.0042,.011)*ao+vec3(.013,.034,.062)*fill*fill*ao+vec3(.045,.21,.30)*key*key*rim*ao+vec3(.66,.94,1.)*pow(key,2.2)*(.10+1.9*fr*fr)*rim+vec3(.05,.20,.40)*k2*(.18+1.5*fr*fr)*rim;
      float mid=exp(-(p.x-H[0].x)*(p.x-H[0].x)*.16);
      float nn=smoothstep(.22,.62,textureLod(nz,dom(p)*1.25+.5,0.).r)*1.35;cav*=.35+.65*nn;c+=vec3(.008,.085,.26)*(und*und*.45*ao+fr*und*1.25)*blue*mid+vec3(.05,.38,.92)*pow(cav,2.2)*(.35+.65*cav2)*1.3*blue*vein*mid*smoothstep(.55,-.35,p.y);
      float h=hot*pow(cav,1.8)*(.25+.75*cav2)*1.35;for(int j=0;j<6;j++){float P=Z[j].w;if(P<.004)continue;vec3 ab=Y[j].xyz-Z[j].xyz,l=Z[j].xyz+ab*clamp(dot(p-Z[j].xyz,ab)/max(dot(ab,ab),1e-4),0.,1.)-p;float r=length(l);l/=r;float o=max(0.,-lo(p+l*r*.22))+max(0.,-lo(p+l*r*.5))+max(0.,-lo(p+l*r*.8));h+=P/(.30+r*r*1.15)*exp(-o*r*.70)*(.16+.84*clamp(dot(N,l)*.72+.28,0.,1.));}
      for(int j=0;j<2;j++){vec2 g=vec2(p.x-H[j].x,(p.z-.35)*.8);h+=H[j].w*exp(-max(0.,length(g)-H[j].z*smoothstep(.15,-1.25,p.y)*.9)*4.2)*smoothstep(.1,-.7,p.y);}
      h*=.50+1.0*textureLod(nz,dom(p)*.9+.2,0.).r;h=1.5*(1.-exp(-h/1.5));
      c+=vec3(.05,.33,.86)*min(h,.62)*(1.15-.98*smoothstep(.22,.75,h))+mix(vec3(1.,.72,.28),vec3(1.,.965,.88),smoothstep(.45,1.2,h))*smoothstep(.18,.85,h)*h*1.05;
      C+=T*a*c;T*=1.-a;}
    s+=ds*(1.+D*.5);}
  float A=1.-T;vec2 g=smoothstep(vec2(1.),vec2(.94),abs(u));float m=g.x*g.y;outColor=vec4(C*m,A*m)*wt;}`;
/** 雷雲。at 真ん中の px。geo(t) は形 {B 房, E ちぎれ, flow, roll, ero, arm}、lit(t) は光 {Z, H, rim, blue, vein, hot, dx, dy}。速い時は1コマを割って重ね、回りのぶれを付ける。back() で後ろ半分を、front() で前半分を層に置く */
function stormcloud(s, {at, w, h, on, geo, lit}) {
  const R = s.renderer, nz = noiseBox(s), DIM = live() ? [120, 40, 16] : [180, 58, 42], cam = new THREE.Camera(), full = m => { const sc = new THREE.Scene(), me = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); me.frustumCulled = false; sc.add(me); return sc; };
  const vol = new THREE.WebGL3DRenderTarget(...DIM, {type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false}), VS = 'out vec2 u,vUv;void main(){u=vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const bm = new THREE.ShaderMaterial({glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: {z: {value: 0}, B: {value: LUMP.map(() => new THREE.Vector4())}, E: {value: LUMP.map(() => 0)}}, vertexShader: VS, fragmentShader: BODY}), bs = full(bm);
  const U = {nz: {value: nz}, vol: {value: vol.texture}, t: {value: 0}, ext: {value: new THREE.Vector2(w / 200, h / 200)}, Z: {value: Array.from({length: 6}, () => new THREE.Vector4())}, Y: {value: Array.from({length: 6}, () => new THREE.Vector4())}, H: {value: [new THREE.Vector4(), new THREE.Vector4()]}, wt: {value: 1}, jit: {value: 0}, PS: {value: 0}}; for (const k of ['flow', 'ero', 'rim', 'blue', 'vein', 'roll', 'hot', 'arm', 'thin']) U[k] = {value: 0};
  const K = live() ? .35 : 1, half = face => { const rt = new THREE.WebGLRenderTarget(w * K, h * K, {type: THREE.HalfFloatType, depthBuffer: false}), sc = full(new THREE.ShaderMaterial({...s.blend.ADD, glslVersion: THREE.GLSL3, uniforms: {...U, face: {value: face}}, vertexShader: VS, fragmentShader: CLOUD}));
    return {rt, sc, put: () => q.push(s.quad({at, size: [w, h], u: {map: rt.texture, bl: 0}, frag: 'vec4 fx(vec2 p){vec2 u=p*.5+.5;if(bl<=0.)return texture(map,u);vec4 c=vec4(0.);for(int i=-3;i<=3;i++)c+=texture(map,u+vec2(float(i)*bl,0.));return c/7.;}'}))}; }, q = [], B = half(-1), F = half(1);
  s.tick(t => { const v = on(t), l = v && lit(t); for (const o of q) { o.on = v; if (v) o.set(at[0] + (l.dx ?? 0), at[1] + (l.dy ?? 0), w, h); } });
  s.before(t => { if (!on(t)) return; const l = lit(t); U.t.value = t;
    U.Z.value.forEach((z, i) => { const e = l.Z[i]; z.set(...(e ? [...e.a, e.p] : [0, 0, 0, 0])); U.Y.value[i].set(...(e ? [...e.b, 0] : [0, 0, 0, 0])); }); U.H.value.forEach((z, i) => z.set(...(l.H?.[i] ?? [0, 0, 0, 0]))); for (const k of ['rim', 'blue', 'vein', 'hot', 'thin']) U[k].value = l[k] ?? 0;
    for (const o of [B, F]) { R.setRenderTarget(o.rt); R.clear(); }
    const N0 = clamp(ceil(omega(t) * 400 / 60 * .62 / 4.5), 1, 18), N = N0 > 2 ? (live() ? 3 : N0) : N0; for (const o of q) o.u.bl = live() && N0 > N ? 4.5 * N0 / N / 6 / w : 0;        // 枚数を減らした分、写しの間を横のぶれで埋める
    for (let i = 0; i < N; i++) { const g = geo(t + ((i + .5) / N - .5) * .62 / 60); g.B.forEach((b, j) => bm.uniforms.B.value[j].set(...b)); bm.uniforms.E.value = g.E;
      for (let z = 0; z < DIM[2]; z++) { bm.uniforms.z.value = (z + .5) / DIM[2]; R.setRenderTarget(vol, z); R.render(bs, cam); }
      for (const k of ['flow', 'roll', 'ero', 'arm', 'PS']) U[k].value = g[k] ?? 0; U.wt.value = 1 / N; U.jit.value = i;
      for (const o of [B, F]) { R.setRenderTarget(o.rt); R.render(o.sc, cam); } } });
  return {back: B.put, front: F.put};
}
/** 中点をずらして作る、角のある折れ線。a から b へ。rough は長さに対する曲がり */
function zig(r, a, b, rough, n = 5) {
  let p = [a, b]; const L0 = hypot(b[0] - a[0], b[1] - a[1]);
  for (let lv = 0, am = rough; lv < n; lv++, am *= .57) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const [x0, y0] = p[i - 1], [x1, y1] = p[i], f = .32 + r() * .36, d = (r() - .5) * 2 * am * L0 * (r() < .3 ? 1.5 : .8), L = hypot(x1 - x0, y1 - y0) || 1; q.push([mix(x0, x1, f) - (y1 - y0) / L * d, mix(y0, y1, f) + (x1 - x0) / L * d], p[i]); } p = q; }
  return p;
}
const NS = 330, THUNDER = `precision highp float;in vec2 vUv;out vec4 outColor;uniform vec4 S[${NS}],R[${NS}];uniform int ns,nt;uniform vec2 c0,sz,mask;uniform float k,sd,st,cut,hue;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 p=c0+(vUv-.5)*sz;float my=mask.x==mask.y?1.:smoothstep(mask.x,mask.y,p.y);if(my<=.002){outColor=vec4(0.);return;}
  vec2 q=p+(vec2(noise(p*.040+sd+st*3.1),noise(p*.040+sd+st*2.3+40.))-.5)*6.+(vec2(noise(p*.17+st*5.),noise(p*.17+st*7.+20.))-.5)*4.;
  float m=1e4,mt=1e4,wt=1.,mb=1e4,g1=0.,g2=0.,g3=0.,b1=0.,near=1e4;
  for(int i=0;i<ns;i++){vec4 s=S[i],r=R[i];if(r.z<=.001)continue;vec2 a=q-s.xy,b=s.zw-s.xy;float h=clamp(dot(a,b)/max(dot(b,b),1e-3),0.,1.),w=mix(r.x,r.y,h),d=length(a-b*h),e=d-w+(1.-r.z)*4.;
    near=min(near,d);if(i<nt){if(e<mt){mt=e;wt=w;}}else if(r.w>.5)mb=min(mb,e);else m=min(m,e);
    e=max(e,0.);float z=min(1.,w*.20+.16)*r.z;if(r.w>.5){b1=max(b1,exp(-e/(5.+w*.9))*z);continue;}
    g1=max(g1,exp(-e/(2.2+w*.16))*z);g2=max(g2,exp(-e/(6.+w*.55))*z);g3=max(g3,exp(-e/(20.+w*2.6))*min(1.,w*.05+.12)*r.z);}
  float keep=smoothstep(cut*1.35-.30,cut*1.35,noise(p*.021+sd)*.62+noise(p*.065+sd*3.)*.38),win=smoothstep(235.,60.,near);
  float rg=(noise(p*.055+sd*3.+st*2.)-.5)*wt*.85+(noise(p*.16+sd+st*5.)-.5)*wt*.45,M=mt+rg,core=smoothstep(1.6,-1.6,M)*keep,mid=smoothstep(-.5,-.62*wt-1.,M);
  float str=noise(vec2((p.x+p.y*.12)*.17+sd,p.y*.013-st*2.));
  vec3 c=mix(vec3(1.,.88,.46)*1.35,vec3(1.,.99,.965)*(3.6+1.6*str),mid)*core;
  float thin=smoothstep(1.3,-1.5,m)*keep,sea=smoothstep(1.3,-1.4,mb)*keep;c+=(vec3(1.,.965,.86)*thin*3.0+vec3(.66,.94,1.)*sea*2.3)*(1.-core);
  float n=noise(p*vec2(.030,.011)+vec2(sd,st*4.)),f=noise(p*vec2(.075,.022)+vec2(sd*2.,st*9.)),o=1.-core;
  float hair=pow(1.-abs(2.*noise(p*vec2(.060,.017)+vec2(sd+st*2.,st*3.))-1.),7.)*g2;
  c+=o*(vec3(1.,.80,.27)*g1*.80*keep+vec3(1.,.66,.16)*g2*g2*(.08+.34*f)*keep+vec3(.62,.88,1.)*hair*1.7*keep+vec3(.10,.55,1.)*b1*.75*keep+vec3(.045,.26,.95)*g3*(1.-.55*g2)*(.30+.95*n)*(.25+.75*keep)*win);
  vec2 e=smoothstep(vec2(.5),vec2(.42),abs(vUv-.5));float ed=e.x*e.y*my,a=clamp(core+thin+sea*.8+g1*.55*keep*o+g2*.22*keep*o+g3*.06*win,0.,.98);
  outColor=vec4(c*k*ed,a*min(k,1.)*ed);}`;
/** 線の束の筆。形 {trunk:[{p,w}], thin:[{p,w}]} を渡すと、幹は中に筋のある太い束、ほかは細い白い枝で描く。split は、下の部分を駒の下の層へ回す境目の y */
function plasma(s, {split, seed = 1, layer = 'front'} = {}) {
  const U = {S: {value: Array.from({length: NS}, () => new THREE.Vector4())}, R: {value: Array.from({length: NS}, () => new THREE.Vector4())}, ns: {value: 0}, nt: {value: 0}, c0: {value: new THREE.Vector2()}, sz: {value: new THREE.Vector2()}, k: {value: 0}, sd: {value: seed * 3.7}, st: {value: 0}, cut: {value: 0}}, list = [];
  const one = (ly, a, b) => { const m = new THREE.ShaderMaterial({...s.blend.PREMUL, glslVersion: THREE.GLSL3, uniforms: {...U, mask: {value: new THREE.Vector2(a, b)}}, vertexShader: 'out vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: THUNDER}), me = s.put(new THREE.PlaneGeometry(1, 1), m, ly); me.visible = false; list.push(me); };
  return {top: () => one(layer, ...(split ? [split + 45, split - 45] : [0, 0])), low: () => one('floor', split - 45, split + 45), hide() { for (const m of list) m.visible = false; },
    /** head は幹の道のり(px)の先頭。そこまで描く。gain 明るさ、thick 太さ、cut ちぎれ、st 乱れの番号 */
    draw({trunk = [], thin = [], head = 1e5, gain = 1, thick = 1, cut = 0, st = 0, pad = 250}) { let i = 0, x0 = 1e5, x1 = -1e5, y0 = 1e5, y1 = -1e5;
      const put = (g, tr) => { let al = g.o ?? 0; for (let j = 1; j < g.p.length && i < NS; j++) { const [ax, ay] = g.p[j - 1], [bx, by] = g.p[j], L = hypot(bx - ax, by - ay), on = clamp((head - al) / 60), n = g.p.length - 1, w = x => (typeof g.w === 'function' ? g.w(x) : g.w) * thick * .5; U.S.value[i].set(ax, ay, bx, by); U.R.value[i].set(w((j - 1) / n), w(j / n), on * (g.b ?? 1), g.sea ? 1 : 0); al += L; i++; if (on > 0) { x0 = min(x0, ax, bx); x1 = max(x1, ax, bx); y0 = min(y0, ay, by); y1 = max(y1, ay, by); } } };
      for (const g of trunk) put(g, 1); U.nt.value = i; for (const g of thin) put(g, 0); U.ns.value = i; const on = x1 > x0; for (const m of list) m.visible = on; if (!on) return;
      x0 -= pad; x1 += pad; y0 -= pad; y1 += pad; U.c0.value.set((x0 + x1) / 2, (y0 + y1) / 2); U.sz.value.set(x1 - x0, y1 - y0); for (const m of list) { m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); m.scale.set(x1 - x0, y1 - y0, 1); } U.k.value = gain; U.cut.value = cut; U.st.value = st; }};
}
const lenOf = p => p.reduce((s, q, i) => i ? s + hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);
/** 雷の形。c へ落ちる幹から、ds(ほかの敵の足元。居なければ [])へ1本ずつ分かれる。v を変えると形が変わる */
function forkShape(v, from, [c, ...ds], {w = 50, w2 = 32, twist = 6} = {}) {
  const r = rng(907 + v * 131), P = zig(r, from, [c[0], c[1] - 4], .095, 5), n = P.length - 1, forks = ds.map((d, i) => { const at = floor(n * (.24 + .10 * r() + .12 * i)); return {at, F: zig(r, P[at], [d[0], d[1] - 4], .105, 5), oF: lenOf(P.slice(0, at + 1))}; }), at = forks[0]?.at ?? floor(n * .29), thin = [];
  const kn = Array.from({length: 9}, r), uneven = (x, o) => { const y = x * 6 + o, i = floor(y) % 8, f = smooth(y % 1); return .62 + .76 * mix(kn[i], kn[i + 1], f); };
  const wide = (x, o) => uneven(x, o) * min(1, .55 + x * 4) * (1 + .35 * smooth(seg(x, .86, 1)));
  const trunk = [{p: P, w: x => w * wide(x, .3) * (x < at / n ? 1.18 : .92)}, ...forks.map(({F, oF}) => ({p: F, w: x => w2 * wide(x, 2.1), o: oF}))];
  const wind = (T, o0, n2, amp, wd) => { for (let j = 0; j < n2; j++) { let sd = j % 2 ? -1 : 1; const q = [T[0]], big = .55 + 1.1 * (j / n2); for (let i = 2 + floor(r() * 3); i < T.length - 1; i += 2 + floor(r() * 4)) { const [ax, ay] = T[i - 1], [bx, by] = T[i + 1], L = hypot(bx - ax, by - ay) || 1, z = sd * amp * big * (.45 + .9 * r()); q.push([T[i][0] - (by - ay) / L * z, T[i][1] + (bx - ax) / L * z]); sd = -sd; } q.push(T[T.length - 1]); const z = [q[0]]; for (let i = 1; i < q.length; i++) z.push(...zig(r, q[i - 1], q[i], .15, 1).slice(1)); thin.push({p: z, w: wd * (1.35 - .8 * j / n2) * (.7 + .6 * r()), o: o0, b: 1, sea: j % 3 === 2}); } };
  if (twist) { wind(P, 0, twist, 34, 8); for (const {F, oF} of forks) wind(F, oF, twist - 2, 26, 6.5); }
  const branch = (T, o0, n2, reach, w0) => { for (let j = 0; j < n2; j++) { const i = floor((.10 + .74 * (j + r() * .8) / n2) * (T.length - 1)), a = T[max(0, i - 2)], b = T[min(T.length - 1, i + 2)], sd = j % 2 ? 1 : -1, th = atan2(b[1] - a[1], b[0] - a[0]) + sd * (.40 + .75 * r()), l = reach * (.30 + r() ** 1.7), p = zig(r, T[i], [T[i][0] + cos(th) * l, T[i][1] + sin(th) * l], .16, 3), o = o0 + lenOf(T.slice(0, i + 1));
      thin.push({p, w: x => w0 * (1 - x) ** .8 + .6, o, b: .95}); if (r() < .7) { const g = p[3 + floor(r() * 3)], t2 = th - sd * (.5 + .5 * r()), l2 = l * .45; thin.push({p: zig(r, g, [g[0] + cos(t2) * l2, g[1] + sin(t2) * l2], .16, 2), w: x => w0 * .5 * (1 - x) + .5, o: o + l * .5, b: .8}); } } };
  branch(P, 0, 7, 270, 13); for (const {F, oF} of forks) branch(F, oF, 5, 200, 10);
  return {trunk, thin};
}
const WIND = `vec4 fx(vec2 p){float x=p.x,sd=col.r*41.,e=abs(p.y),L=col.b;vec2 q=vec2(x*2.6*L-sd*2.,p.y*.8+sd);q+=(vec2(noise(q*1.3+3.),noise(q*1.3+11.))-.5)*.7;float n=fbm(q),n2=fbm(q*vec2(1.9,3.1)+7.),st=ridge(q*vec2(.9,4.2)+3.);
  float en=pow(x,.8)*pow(max(1.-x,0.),.45)*2.0,b=max(exp(-e*e*3.4)-exp(-3.4),0.)*en*smoothstep(.30,.66,n*.65+n2*.35+.14*x-.16*e)*(.5+n);if(b<=.002)discard;
  float hi=pow(st,4.)*(.3+1.1*x)*smoothstep(1.,.25,e);vec3 c=mix(vec3(.006,.014,.034),vec3(.060,.155,.255),clamp(n*1.7-.35,0.,1.))+vec3(.42,.76,.96)*hi*.95*col.g;float a=min(b*col.a*1.35,1.);return vec4(c*a,a*.88);}`;
const FUNNEL = `float F(vec2 u,float s){vec2 w=vec2(noise(u*vec2(1.4,2.6)+s),noise(u*vec2(1.4,2.6)+s+5.))-.5;u+=w*.35;return fbm(vec2(u.x*1.5,u.y*3.2)+s)*.55+ridge(vec2(u.x*1.1,u.y*7.5)+s*2.)*.45;}
vec4 fx(vec2 p){float h=.5-p.y*.5,R=(mix(.80,.66,smoothstep(0.,1.,h))-.20*sin(3.1416*pow(h,.85)))*gr,x=p.x/R+(noise(vec2(h*2.6-t*1.7,3.))-.5)*.16,ax=abs(x);if(ax>1.2)discard;float s=sqrt(max(1.-min(ax,1.)*min(ax,1.),0.)),th=asin(clamp(x,-1.,1.)),A=0.,B=0.;
  for(int i=0;i<8;i++){float o=PS-bl*(float(i)+hash(gl_FragCoord.xy*.37))/8.,a=th-o,b=3.14159-th-o;A+=F(vec2(a,h*2.1+a*.24),1.)/8.;B+=F(vec2(b,h*2.1+b*.24),9.)/8.;}
  float ed=smoothstep(1.16,.86,ax+(A-.5)*.5)*smoothstep(0.,.13,h)*smoothstep(1.,.74,h+(A-.5)*.35),li=1./(s+.42),a=smoothstep(.36,.74,A)*.62+smoothstep(.40,.78,B)*.34;a=clamp(a*li*.62*ed*k,0.,.92);
  float hi=pow(smoothstep(.48,.86,A),2.)*(.35+.65*li*.5);vec3 c=mix(vec3(.006,.013,.032),vec3(.055,.140,.235),smoothstep(.35,.75,A*.7+B*.3))+vec3(.30,.62,.90)*hi*br;return vec4(c*a*1.25,a*.92);}`;
const MOTE = `vec4 fx(vec2 p){float x=p.x*.5+.5,w=pow(x,.8)*pow(max(1.-x,0.),.3)*1.55,e=abs(p.y)/max(w,.03);if(e>1.)return vec4(0.);float b=1.-e*e;return vec4((col*b+vec3(.85,.97,1.)*smoothstep(.7,0.,e)*x*.9)*x*gain,b*x*cover);}`;
const FLING = `vec4 fx(vec2 p){float x=p.x,sd=col.r*37.,e=abs(p.y);vec2 q=vec2(x*3.4-sd,p.y*.85+sd);q+=(vec2(noise(q*1.3+3.),noise(q*1.3+11.))-.5)*1.1;float n=fbm(q),n2=fbm(q*vec2(2.1,3.4)+7.),st=ridge(q*vec2(1.0,4.6)+3.);
  float en=pow(x,.75)*pow(max(1.-x,0.),.75)*2.75,b=max(exp(-e*e*3.2)-exp(-3.2),0.)*en*smoothstep(.26,.66,n*.60+n2*.40+.10*x-.20*e)*(.5+1.1*n);if(b<=.003)discard;
  float hi=pow(st,3.6)*(.35+1.0*x)*smoothstep(1.,.2,e)+smoothstep(.55,.80,n2+.25*b)*.45;vec3 c=mix(vec3(.010,.042,.100),vec3(.085,.34,.54),clamp(n*1.6-.25,0.,1.))+vec3(.62,.92,1.)*hi*1.15+vec3(1.,.62,.20)*col.g*hi;float a=min(b*col.a*1.5,1.);return vec4(c*a*1.1,a*.84);}`;
const ROCK = `vec3 turn(vec3 v,float a,float b){float c=cos(a),s=sin(a);v.xz=vec2(c*v.x-s*v.z,s*v.x+c*v.z);c=cos(b);s=sin(b);v.yz=vec2(c*v.y-s*v.z,s*v.y+c*v.z);return v;}
vec4 fx(vec2 p){vec3 X=turn(vec3(1.,0.,0.),col.r,col.g),Y=turn(vec3(0.,1.,0.),col.r,col.g),Z=turn(vec3(0.,0.,1.),col.r,col.g),nn=vec3(0.,0.,1.);float a=-9.,b=9.,b2=9.,top=0.;
  for(int i=0;i<12;i++){float f=float(i),d;vec3 n;if(i<6){n=i<2?Y:i<4?X:Z;if((i&1)==1)n=-n;d=(i<2?.22:.54)+.15*hash(vec2(id*71.,f));}else{float u=hash(vec2(id*93.,f))*6.283,v=hash(vec2(f,id*57.))*1.5-.75;vec3 l=normalize(vec3(cos(u),v,sin(u)));n=X*l.x+Y*l.y+Z*l.z;d=.44+.18*hash(vec2(id*31.,f+4.));}
    float q=(d-dot(n.xy,p))/(abs(n.z)<1e-3?1e-3:n.z);if(n.z>0.){if(q<b){b2=b;b=q;nn=n;top=f;}else b2=min(b2,q);}else a=max(a,q);}
  float al=smoothstep(0.,.10,b-a);if(al<=.01)discard;vec3 P=vec3(p,b);float g=noise(vec2(dot(P,X),dot(P,Z))*5.+id*40.)*.6+noise(vec2(dot(P,X+Y),dot(P,Z-Y))*13.)*.4,ed=smoothstep(.10,.0,b2-b);
  vec3 L=normalize(vec3(col.b,.10,.42));float k=max(dot(nn,L),0.),sk=max(dot(nn,normalize(vec3(-.35,.80,.48))),0.);
  vec3 c=(vec3(.030,.034,.052)+vec3(.075,.105,.165)*sk)*(.55+.9*g)*(top<1.5?1.35:1.)+mix(vec3(1.,.56,.16),vec3(1.,.93,.76),k)*(k*k*1.3+ed*.45*k+ed*.10)*(.6+.7*g)*gain;return vec4(c*al*cover,al*cover);}`;
const PUFF = `float den(vec2 p){vec2 q=p*1.35+vec2(id*37.,id*91.);q+=(vec2(noise(q*1.6+t*.4),noise(q*1.6+9.-t*.4))-.5)*.6;return 1.02-length(p)-(1.-fbm(q)*1.25)*.80-(.5-noise(q*3.4+3.))*.26-col.g*.62;}
vec4 fx(vec2 p){float d=den(p);if(d<=0.)discard;vec2 L=normalize(vec2(col.r,-.25));float s=clamp((d-den(p+L*.20))*2.6+.40,0.,1.),u=clamp((d-den(p+vec2(-.12,.17)))*2.6+.40,0.,1.),a=smoothstep(0.,.42,d)*cover;
  vec3 c=mix(vec3(.010,.017,.034),vec3(.070,.110,.165),u)+mix(mix(vec3(.75,.30,.05),vec3(1.,.80,.44),s),mix(vec3(.05,.26,.60),vec3(.55,.86,1.),s),col.b)*gain*s*s;return vec4(c*a,a);}`;
const FISS = `vec2 h2(vec2 p){return vec2(hash(p+3.1),hash(p+17.7));}
vec3 web(vec2 d,float sd){const float N=11.;float r=length(d),a=atan(d.y,d.x)/6.283185+.5;vec2 w=vec2(noise(d*1.9+sd),noise(d*1.9+sd+7.))-.5,x=vec2(a*N+w.x*1.3,log(r+.22)*2.5+w.y*1.3),b=floor(x),f=fract(x),id=vec2(0.);float d1=9.,d2=9.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(i,j),c=vec2(mod(b.x+o.x+N,N),b.y+o.y),z=o+.10+.80*h2(c+sd)-f;float l=dot(z,z);if(l<d1){d2=d1;d1=l;id=c;}else d2=min(d2,l);}
  return vec3((sqrt(d2)-sqrt(d1))*(r+.22)*.42,hash(id+sd*3.),r);}
vec4 fx(vec2 p){vec2 g=vec2(p.x,-p.y)*half_;vec3 w=web(g-P0,1.),b;float nb=(noise(g*1.7)-.5)*.5;if(FN>1.){b=web(g-P1,5.);if(w.z-b.z*1.12+nb>=0.)w=b;}if(FN>2.){b=web(g-P2,9.);if(w.z-b.z*1.12+nb>=0.)w=b;}if(FN>3.){b=web(g-P3,13.);if(w.z-b.z*1.12+nb>=0.)w=b;}float r=w.z,nz=noise(g*3.1)-.5,on=smoothstep(R,R-.55,r+nz*.7)*smoothstep(1.,.86,length(p));if(on<=.001)discard;
  float wd=(.092*exp(-r*.62)+.014)*open*(.45+1.0*noise(g*5.3+3.)),ln=smoothstep(wd,wd*.25,w.x),ha=exp(-w.x/(wd*1.6+.022)),T=heat*(1.25-.27*r)+(noise(g*4.+vec2(t*3.,-t*2.))-.5)*.30;
  vec3 hc=mix(mix(vec3(.85,.34,.03),vec3(1.,.76,.20),smoothstep(.05,.50,T)),vec3(1.,.98,.90),smoothstep(.45,1.0,T)),c=mix(hc*(1.1+2.4*smoothstep(.4,1.,T)),vec3(.12,.74,1.)*1.3,sea)*ln+mix(vec3(1.,.62,.13)*.55,vec3(.05,.38,.62)*.6,sea)*ha*clamp(T+.35,0.,1.);
  float fc=smoothstep(.55,.10,w.x/(.16+.10*r))*w.y;c+=mix(vec3(1.,.70,.24),vec3(.10,.50,.75),sea)*fc*exp(-r*.75)*.34*heat+vec3(.020,.026,.050)*(.6+.8*w.y);
  on*=mix(1.,smoothstep(2.0,1.2,r),sea);float pl=on*smoothstep(3.9,1.2,r)*(1.-sea*.55);return vec4(c*on*k,on*k*clamp(.86*pl+ln*.5,0.,.95));}`;
const DAY = `vec4 fx(vec2 p){float r=length(p),a=atan(p.y,p.x),n=.62+.76*noise(vec2(cos(a),sin(a))*4.+3.)*(.6+.8*noise(p*5.)),f=pow(max(1.-r,0.),1.9)*n;return vec4(mix(vec3(.12,.32,.90),vec3(.88,.94,1.),clamp(f*1.4,0.,1.))*f*k,0.);}`;
const SHADE = `vec4 fx(vec2 p){vec2 q=p*vec2(1.,1.15);float r=length(q),a=atan(q.y,q.x)-PS+2.6*log(r+.25);vec2 d=vec2(cos(a),sin(a));float n=noise(d*2.2+r*1.3)*.6+noise(d*6.+r*3.)*.4,m=smoothstep(1.,.15,r+(n-.5)*(.35+.55*r));return vec4(vec3(.0,.008,.028)*m*k,m*k*(.72+.5*n));}`;
const POOL = CELL + `vec2 h2(vec2 p){return vec2(hash(p+3.1),hash(p+17.7));}
const vec3 PD[10]=vec3[10](vec3(8.1,11.8,.50),vec3(9.0,13.2,.66),vec3(11.0,13.7,.34),vec3(13.4,14.0,.60),vec3(15.2,12.9,.44),vec3(15.4,10.6,.66),vec3(14.1,8.8,.50),vec3(11.9,8.0,.62),vec3(9.5,8.1,.36),vec3(7.8,9.7,.36));
float sq(vec2 d){d=abs(d);return pow(pow(d.x,3.)+pow(d.y,3.),1./3.);}
vec4 sg(int i){return i==0?S0:i==1?S1:i==2?S2:S3;}
float lobe(vec2 w){float m=99.;for(int i=0;i<4;i++){if(float(i)>=SN)break;vec4 s=sg(i);vec2 q=w-s.xy,ax=s.zw-s.xy;float k=clamp(dot(q,ax)/max(dot(ax,ax),1e-4),0.,1.);m=min(m,sq(q-ax*k));}return m;}
float basin(vec2 g){vec2 w=g+(vec2(noise(g*.8+2.),noise(g*.8+11.))-.5)*.70;return 1.60-lobe(w)+(noise(g*1.7+5.)-.5)*.42+(noise(g*4.1+1.)-.5)*.15+(noise(g*10.)-.5)*.04;}
float puds(vec2 g){vec2 w=g+(vec2(noise(g*1.1+7.),noise(g*1.1+19.))-.5)*1.3;float m=-9.;for(int i=0;i<10;i++){float b=hash(vec2(float(i),4.)),k=smoothstep(RT.x+.10+.45*b,RT.x+.80+.40*b,t);m=max(m,PD[i].z*k-length((w-(PD[i].xy+off))*vec2(1.,1.35))-.4*(1.-k));}return m+(noise(g*4.1+1.)-.5)*.16;}
float flood(vec2 g){vec2 q=max(t-TB,0.);vec2 r=4.0*(1.-exp(-q*4.4))-.22;float n=(noise(g*2.2+9.)-.5)*.62+(noise(g*5.1)-.5)*.24;float m=-99.;for(int i=0;i<4;i++){if(float(i)>=SN)break;vec4 s=sg(i);m=max(m,max(r.x-length(g-s.xy),r.y-length(g-s.zw)));}return m-n;}
float dep(vec2 g){return max(basin(g)-.26*(1.-smoothstep(RT.x,RT.y,t)),puds(g));}
float web(vec2 p,float ph){p+=(vec2(noise(p*.8+ph),noise(p*.8+ph+5.))-.5)*1.3+vec2(sin(p.y*2.3+t*1.9+ph),cos(p.x*2.1-t*1.9+ph))*.13;vec2 b=floor(p);float a=9.,c=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 e=b+vec2(i,j),z=e+.5+.36*sin(t*1.9+6.283*h2(e+ph))-p;float d=length(z);if(d<a){c=a;a=d;}else c=min(c,d);}return exp(-(c-a)*11.);}
float wv(vec2 g){vec2 a=g*vec2(1.25,2.1);a+=(noise(a*.7+3.)-.5)*.8;return noise(a+vec2(t*.75,t*.95))*.55+noise(a*2.1+vec2(-t*.9,t*1.3)+7.)*.27+noise(a*4.6+vec2(t*1.6,-t*1.4)+3.)*.12;}
vec3 rip(vec2 g){vec2 s=vec2(0.);float c=0.;for(int l=0;l<2;l++){float f=float(l),z=1.7+.9*f;vec2 x=g*z+f*7.7,b=floor(x);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=b+vec2(i,j);float h=hash(o+f*31.),P=.44+.26*h,ph=t/P+h*7.,n=floor(ph),q=fract(ph),bn=t-q*P;if(bn<RT.x||bn>mix(RT.x,RT.y,.55+.45*hash(o+n)))continue;vec2 e=x-(o+.5+(h2(o+n*13.7)-.5)*.8);float r=length(e),w=(r-q*1.25)*11.,a=exp(-w*w*.30)*(1.-q)*(1.-q)*smoothstep(1.5,.9,r);s+=e/max(r,.02)*a*sin(w*1.6+1.2);c+=a*max(cos(w*1.3),0.);}}return vec3(s,c);}
vec3 sky(vec3 R){float e=R.z+.22*R.x,g1=smoothstep(.66,.26,e),g2=smoothstep(.45,.85,noise(R.xy*2.6+4.)*.6+noise(R.xy*6.1)*.4);return mix(vec3(.007,.020,.045),vec3(.10,.33,.48),clamp(g1*.85+g2*.32,0.,1.))+vec3(.50,.84,1.)*g1*g1*g1*.95;}
vec4 fx(vec2 p){vec2 g=cellAt();float q=t-min(TB.x,TB.y);if(q<=0.)discard;float dm=basin(g),ds=puds(g),fl=flood(g),rn=smoothstep(RT.x,RT.x+.25,t)*smoothstep(RT.y+.25,RT.y-.5,t);vec2 md=g-(vec2(11.5,11.)+off);float l=length(md);
  float d=max(min(dm-.26*(1.-smoothstep(RT.x,RT.y,t)),fl),ds);d+=(.10*sin(q*11.-l*4.2)*exp(-q*1.9)+.030*sin(q*5.2-l*3.+noise(g*2.)*4.))*smoothstep(-.4,.3,d);
  float film=smoothstep(-2.5,-.25,max(dm,ds*1.6)+(fbm(g*1.25+4.)-.5)*2.6)*smoothstep(.05,.75,q-max(-dm,0.)*.16)*smoothstep(1.,.84,length(p));if(d<-.03&&film<.01)discard;
  float in_=smoothstep(-.010,.020,d),deep=smoothstep(.03,.80,d),e=.05;vec3 rp=rip(g)*max(in_,film*.45);
  vec2 s=vec2(wv(g+vec2(e,0.))-wv(g-vec2(e,0.)),wv(g+vec2(0.,e))-wv(g-vec2(0.,e)))/(2.*e);s=s*(.20+.20*rn+.25*exp(-q*2.))+rp.xy*1.15+md/max(l,.1)*cos(q*11.-l*7.)*.55*exp(-q*2.6);
  vec3 N=normalize(vec3(-s,1.)),V=vec3(0.,.70,.714),R=reflect(-V,N);float F=clamp(.24+.75*pow(1.-max(dot(N,V),0.),2.4),0.,1.);
  vec2 rf=g+s*(.05+.15*deep),gl=abs(fract(rf+.5)-.5);float ln=smoothstep(.045,.006,min(gl.x,gl.y));
  vec3 bed=mix(vec3(.055,.250,.320),vec3(.010,.110,.250),deep)*(.80+.45*noise(rf*2.3));bed*=1.-.50*ln*(1.-.55*deep);float n1=web(rf*1.5,0.),n2=web(rf*2.4+4.,2.4);bed+=vec3(.15,.60,.68)*(n1*.6+n2*.3+n1*n2)*mix(.52,.42,deep)*(.30+1.0*noise(g*.9+3.));
  vec3 c=bed*(1.-F)+sky(R)*F+vec3(.80,.96,1.)*pow(max(dot(R,normalize(vec3(-.30,-.60,.74))),0.),110.)*1.2+vec3(.62,.93,1.)*max(rp.z,0.)*.55;
  vec2 gd=vec2(dep(g+vec2(.06,0.))-dep(g-vec2(.06,0.)),dep(g+vec2(0.,.06))-dep(g-vec2(0.,.06)));float fc=dot(gd/max(length(gd),1e-3),vec2(-.45,-.89)),bub=fbm(g*9.+t*.12),br=smoothstep(.36,.66,noise(g*1.6+7.)*.6+bub*.5);
  c*=1.-.45*exp(-max(d,0.)*13.)*smoothstep(.0,.9,-fc);
  float l1=exp(-pow((d-.022)*36.,2.))*(.10+.90*smoothstep(-.1,.8,fc))*br,l2=exp(-pow((d-.17-(bub-.5)*.18)*26.,2.))*smoothstep(.52,.72,noise(g*2.7+2.))*.35,fr=exp(-max(min(d,fl),0.)*(5.+q*16.))*smoothstep(.25,.75,bub+.22*exp(-q*3.))*exp(-q*2.4)*1.6;
  float fo=clamp(l1*mix(.28,.62,smoothstep(-.3,.1,dm))+l2+fr,0.,1.)*max(in_,smoothstep(-.03,0.,d));
  vec2 gr=(vec2(noise(g*8.),noise(g*8.+5.))-.5)*.34;vec3 fc3=vec3(.004,.010,.022)+sky(reflect(-V,normalize(vec3(-s*.5-gr,1.))))*.50;
  float aw=mix(.70,.95,deep)*in_,af=film*(1.-in_)*(.50+.25*smoothstep(-.12,0.,d));vec3 o=c*aw+fc3*af;float al=aw+af;return vec4(o*(1.-fo)+vec3(.70,.93,.98)*fo*.9,max(al,fo));}`;
/** 雲の腹から床へ降る雨。spots は濡れるマスの真ん中、top は雲の腹の y(px)。雨の筋は雲の中(前半分の後ろ)から出し、上の端を見せない */
const DROPF = .16;
function downpour(s, {spots, from, to, top, amt, seed = 1}) {
  const SL = .16, R = 1.62, mu = [0, 1].map(k => spots.reduce((v, p) => v + p[k], 0) / spots.length), plan = r => { const c = spots[floor(r() * spots.length)], far = r() < .24, w = [r() * TAU, 2.2 + 2.4 * sqrt(r())], u = far ? mu[0] + cos(w[0]) * w[1] : c[0] + (r() * 2 - 1) * R, v = far ? mu[1] + sin(w[0]) * w[1] * .8 : c[1] + (r() * 2 - 1) * R, P = .24 + r() * .20, f = r(), b = .35 + .65 * r(), g = ground(u, v), y0 = top - 70 + r() * 90, L = 64 + r() * 96, z = 2.4 + r() ** 3 * 5.2, th = r();
      return {g, P, f, b, y0, L, z, th, at: t => { const q = (t - from) / P + f, k = floor(q), born = from + (k - f) * P; return born < from || born > to || amt(born) < th ? null : (q - k) * P; }}; };
  const fall = (n, sd, layer) => s.particles(n, sd, r => { const o = plan(r); return t => { const q = o.at(t); if (q === null || q > DROPF) return null; const j = q / DROPF, y = mix(o.y0, o.g[1], j ** 1.12), x = o.g[0] - SL * (o.g[1] - y), l = o.L * min(1, j * 3 + .2); return {x: x + SL * l * .5, y: y - l * .5, size: l, wide: o.z, spin: 1.5708 - SL, color: mix3(PAL.海.mid, PAL.海.core, .35 + .55 * o.b), gain: .95 * o.b * min(1, j * 5), cover: .30 * o.b}; }; },
      {layer, frag: `vec4 fx(vec2 p){float x=p.x*.5+.5,w=pow(x,.7)*pow(max(1.-x,0.),.16)*1.35,e=abs(p.y)/max(w,.02);if(e>1.)return vec4(0.);float b=(1.-e*e)*(.10+.90*x);return vec4(mix(col,vec3(1.),smoothstep(.5,1.,x)*.55)*b*gain,b*cover);}`});
  const pop = (n, sd, layer) => s.particles(n, sd, r => { const o = plan(r), L = .22; return t => { const q = o.at(t - DROPF); const j = q === null ? -1 : q / L; if (j < 0 || j > 1) return null; return {x: o.g[0], y: o.g[1] - 7, size: 84 + 40 * o.b, wide: 48 + 22 * o.b, spin: 0, color: [j, o.b, 0], gain: 1, cover: 0}; }; },
      {layer, frag: `vec4 fx(vec2 p){float j=col.r,b=col.g;vec2 q=vec2(p.x,(p.y+.42)*2.3);float r=length(q),R=.12+.62*(1.-pow(1.-j,2.2)),w=.05+.05*(1.-j),n=noise(vec2(atan(q.y,q.x)*3.,id*40.));
        float ring=smoothstep(w,0.,abs(r-R))*(1.-j)*(.15+1.1*n)*.8;float c=0.;for(int i=0;i<4;i++){float f=float(i),a=(hash(vec2(id*91.,f*1.7))-.5)*2.6,v=.25+1.25*hash(vec2(f*2.3,id*37.)),h=v*j*2.3-2.8*j*j,z=.018+.050*pow(hash(vec2(f+3.,id*71.)),2.);vec2 e=p-vec2(sin(a)*j*1.1,-.36+h*.95);c+=smoothstep(z,z*.2,length(e*vec2(1.,.45)))*(1.-j)*step(-.05,h);}
        float k=ring*.75+c*1.35;return vec4(mix(vec3(.16,.72,.92),vec3(.90,1.,1.),clamp(c+ring*.4,0.,1.))*k*(.5+.8*b),k*.35);}`});
  const veils = () => spots.map((c, i) => { const [cx, cy] = ground(...c), by = cy + 120, w = 430, v = s.quad({at: [cx, (top + by) / 2], size: [w, by - top], u: {k: 0}, frag: `vec4 fx(vec2 p){float y=.5-p.y*.5,x=p.x+(1.-y)*.16;float a=noise(vec2(x*4.2+${i}.,y*.7-t*2.9)),b=noise(vec2(x*19.+a*2.,y*1.6-t*7.5)),c=noise(vec2(x*58.,y*2.4-t*13.));
      float d=smoothstep(.34,.80,a*.55+b*.45)*(.35+.9*pow(c,1.6)),e=smoothstep(1.,.35,abs(x)+.26*(noise(vec2(x*4.,9.))-.5))*smoothstep(0.,.16,y)*smoothstep(1.,.66,y+.22*x*x);return vec4(mix(vec3(.03,.20,.34),vec3(.46,.88,1.),d*c)*d*e*k*.78,d*e*k*.26);}`}); s.tick(t => { const k = t < from ? 0 : smooth(seg(t, from, from + .10)) * amt(t); v.on = k > .004; v.u.k = k; }); });
  return {behind: () => { veils(); fall(240, seed * 13 + 1, 'floor'); }, low: () => pop(170, seed * 13 + 1, 'floor'), front: () => { fall(150, seed * 13 + 2, 'front'); pop(110, seed * 13 + 2, 'front'); }};
}
const mix3 = (a, b, x) => a.map((v, i) => mix(v, b[i], x));
function build(s) {
  const {A, B, C, D} = s.actor, TB = [HIT + .15, HIT + .20], R0 = HIT + .13, R1 = 2.52, GONE = 3.02;      // 水が湧く、雨が降り出す、雨がやむ、雲が消え切る
  A.cell(4.5, 9.5); B.cell(2.5, 12.5); C.cell(10.5, 10.5); D.cell(12.5, 11.5); for (const n of ['E', 'F']) if (foe(n)) s.actor[n]?.cell(...foe(n));
  const foes = ['C', 'D', 'E', 'F'].filter(n => n === 'C' || (n === 'D' ? foe(n) !== null : foe(n))).map(n => ({who: s.actor[n], had: charge(n) ?? 3})), wet = foes.filter(o => o.had > 0), feet = foes.map(o => o.who.foot);
  const M0 = [11.5, 11], MID = [0, 1].map(k => foes.reduce((v, o) => v + o.who.cellAt[k], 0) / foes.length), slide = ground(...MID).map((v, i) => v - ground(...M0)[i]), near = b => fit(...M0, b).map((v, i) => v + (slide[i] ?? 0));
  const SKY = near([1205, 205]), [TX, TY, TW, TH] = near([1204, 640, 1080, 760]), EYE = [-.30, -1.0], eye = [SKY[0] + EYE[0] * 100, SKY[1] - EYE[1] * 100 - 22], a0 = A.at.slice(), hand = [a0[0] + 10, a0[1] - 58], floorY = near([0, 790])[1];
  const [gx, gy] = ground(...A.cellAt).map((v, i) => v - ground(4.5, 9.5)[i]), DK = (foe('C') === undefined && foe('D') === undefined ? [[1204, 700], [1112, 720], [1296, 810]].map(near) : [near([1204, 700]), ...feet.map(([x, y]) => [x, y - 24])]).concat([fit(4.5, 9.5, [560, 570]).map((v, i) => v + [gx, gy][i])]);        // 暗くする中心。最後の1つは術者
  const shade = s.decal({cell: MID, size: 12.5, layer: 'floor', u: {k: 0, PS: 0}, frag: SHADE}), day = s.decal({cell: [11.1 + (MID[0] - 11.5), 9.8 + (MID[1] - 11)], size: 24, layer: 'floor', u: {k: 0}, frag: DAY});
  sigil(s, {cell: MID, size: 7, emblem: '黒雲', T0: .08, HIT, T1: HIT + .62, hold: .06, power: .55, whirl: 24, gather: .35, seed: 5});       // 割れ目が走ると同時に、箔になって散る
  const NO = [0, 0, 0, 0], PW = wet.map(o => o.who.cellAt), gap = (a, b) => Math.max(abs(a[0] - b[0]), abs(a[1] - b[1])), segs = PW.slice(1).map((p, i) => [...(PW.slice(0, i + 1).filter(q => gap(p, q) < 3.1).sort((a, b) => gap(a, p) - gap(b, p))[0] ?? p), ...p]);
  if (PW.length && !segs.some(g => g[0] === PW[0][0] && g[1] === PW[0][1])) segs.unshift([...PW[0], ...PW[0]]);
  const pool = s.decal({cell: MID, size: 12.6, layer: 'floor', div: 28, u: {TB, RT: [R0 + .05, R1], SN: segs.length, S0: segs[0] ?? NO, S1: segs[1] ?? NO, S2: segs[2] ?? NO, S3: segs[3] ?? NO, off: [MID[0] - 11.5, MID[1] - 11]}, frag: POOL});
  const root = [0, 1, 2, 3].map(i => foes[i] ? [0, 1].map(k => foes[i].who.cellAt[k] - MID[k]) : [0, 0]);
  const fiss = s.decal({cell: MID, size: 8.4, layer: 'floor', div: 24, u: {half_: 4.2, FN: foes.length, P0: root[0], P1: root[1], P2: root[2], P3: root[3], R: 0, open: 0, heat: 0, sea: 0, k: 0}, frag: FISS});
  const wr = rng(917), GN = 40, gusts = Array.from({length: GN}, (_, i) => { const T = mix(BORN + .02, HIT - .06, ((i + wr()) / GN) ** .80); return {T, l: mix(.62, .26, seg(T, .3, HIT)) * (.8 + .5 * wr()), a: wr() * TAU, sp: .90 + .22 * wr(), w: 46 + 84 * wr() ** 1.5, r: .86 + .30 * wr(), h0: .45 + .55 * wr(), sd: wr(), g: .4 + .8 * wr(), up: .5 + .5 * wr()}; });
  const mist = o => { const m = s.ribbon({max: 2600, frag: WIND, ...o}); return l => m.draw(l); }, windLow = mist({layer: 'floor'}), windBack = mist({});
  s.particles(150, 918, (r, i) => { const T = mix(BORN + .10, HIT - .05, ((i + r()) / 150) ** .72), l = mix(.70, .30, seg(T, .3, HIT)) * (.8 + .5 * r()), a0 = r() * TAU, sp = .88 + .26 * r(), rr = .62 + .62 * r(), h0 = .55 + .45 * r(), w = 3.2 + 5.5 * r() ** 2.2, gold = r() < .22, b = .5 + .7 * r();
    return t => { const j = (min(t, HIT) - T) / l, q = t - HIT; if (j <= 0 || j >= 1 || q > .30) return null; const h = h0 * (1 - .78 * j ** 1.4), a = a0 + psi(t) * sp, R = mix(4.2, 3.3, smooth(min(1, h * 1.5))) * rr * 100 * (1 + .9 * blast(q, 6)); return {x: TX + R * cos(a), y: mix(SKY[1] + 34, floorY, h) - mix(-.13, .50, smooth(h)) * R * sin(a), size: 7 + w, wide: w * (.8 + .4 * seg(t, .5, HIT)), stretch: .80, color: gold ? PAL.金.mid : PAL.海.mid, gain: 1.25 * b * min(1, j * 5) * (1 - j ** 4) * (1 - seg(q, .04, .30)), cover: .25}; }; }, {frag: MOTE, layer: 'floor'});
  const tube = s.quad({at: [TX, TY], size: [TW, TH], layer: 'floor', u: {PS: 0, bl: 0, gr: 1, k: 0, br: 0}, frag: FUNNEL});
  const big = plasma(s, {split: Math.min(near([0, 590])[1], ...feet.map(p => p[1] - near([0, 0, 153])[2])), seed: 3}), call = plasma(s, {seed: 8}), forms = [0, 1, 2, 3].map(v => forkShape(v, eye, feet)), LEAD = forkShape(7, eye, feet, {w: 11, w2: 9, twist: 0});
  const rain = !wet.length ? {behind() {}, low() {}, front() {}} : downpour(s, {spots: wet.map(o => o.who.cellAt), from: R0, to: R1, top: SKY[1] + 118, amt: t => smooth(seg(t, R0 - .02, R0 + .10)) * (1 - smooth(seg(t, 2.02, R1))), seed: 3});
  big.low(); rain.behind(); rain.low();
  const FLASH = [[.58, -2.6, 1.0], [.76, 2.6, -.4], [.90, -3.0, .4], [1.01, 3.2, .6], [1.10, -3.4, -1.0], [1.175, .8, 3.4], [1.235, -2.6, .8], [1.285, 2.9, -.8], [1.32, -3.2, 2.4]].map(([T, x0, x1], i) => ({T, i, a: [x0, .24 - .1 * (i % 3), 1.1], b: [x1, -.26 + .12 * (i % 2), 1.25], p: .42 + .085 * i}));
  const flick = t => FLASH.reduce((v, f) => { const q = t - f.T; return q < 0 ? v : v + f.p * min(1, q / .02) * exp(-max(0, q - .02) * 13); }, 0);
  const hitGlow = q => q < 0 ? 0 : min(1, .3 + q / .03) * exp(-q * 6) + [[.083, .70], [.167, .50], [.27, .34], [.44, .22]].reduce((v, [T, p]) => v + (q < T ? 0 : p * min(1, (q - T) / .02) * exp(-(q - T) * 9)), 0);
  const geo = t => { const P = psi(t), q = t - HIT, tight = 1 - .12 * smooth(seg(t, .80, HIT)) * (q < 0 ? 1 : exp(-q * 14)), blow = blast(q, 2.0), E = [];
    const Bs = LUMP.map(o => { const g = smooth(seg(t, BORN + .02 + o.d * .16 + o.R * .035, BORN + .30 + o.d * .20 + o.R * .055)), a = o.a + P - (1 - g) * (1.5 + o.e), R = o.R * (1 + (1 - g) * (.8 + .5 * o.e)) * tight * (1 + blow * (.20 + .72 * o.f + .30 * o.e)), gone = seg(q, .50 + .50 * o.s, 1.05 + .55 * o.s);
      E.push(o.f + .3 * o.e); return [R * cos(a), o.y * (1 + .25 * blow) + (1 - g) * (o.e - .5) * .9 + .12 * blow, -FLAT * R * sin(a), o.r * (.25 + .75 * g) - .75 * (1 - smooth(seg(t, BORN + o.d * .12 + o.R * .03, BORN + .10 + o.d * .16 + o.R * .045))) - .75 * gone * gone]; });
    return {B: Bs, E, PS: P, flow: P * 3.3, roll: -t * .05 - P * .03, arm: .52 * smooth(seg(t, .60, 1.20)) * (q < 0 ? 1 : exp(-q * 1.6)), ero: q < 0 ? .55 * (1 - smooth(seg(t, BORN, .85))) : .78 * smooth(seg(q, .10, 1.45))}; };
  const lit = t => { const q = t - HIT, up = smooth(seg(t, .45, HIT)), h = hitGlow(q + .034), Z = FLASH.map(f => { const v = t - f.T; return {a: f.a, b: f.b, p: v < 0 || q > .1 ? 0 : f.p * min(1, v / .02) * exp(-max(0, v - .02) * 11)}; }).sort((a, b) => b.p - a.p).slice(0, 5);
    Z[5] = {a: [EYE[0], -1.25, .75], b: [EYE[0] + .1, -.55, .45], p: q < -.034 ? .95 * smooth(seg(t, .80, HIT - .034)) ** 1.6 : 2.3 * h * exp(-max(0, q) * 4)};
    if (q >= -.05) { Z[0] = {a: [EYE[0] - .9, -.1, .5], b: [-4.0, .1, .3], p: 1.3 * h}; Z[1] = {a: [EYE[0] + .9, .0, .5], b: [4.3, .1, .3], p: 1.3 * h}; }
    const op = q < -.034 ? .16 * smooth(seg(t, 1.0, 1.3)) : mix(.16, 1, easeOut(seg(q, -.034, .07))) * (1 - smooth(seg(q, .12, .50)));
    return {Z, H: [[EYE[0], 0, .95 * op, q < -.034 ? .25 * smooth(seg(t, .9, HIT)) : .7 * h * (1 - smooth(seg(q, .06, .26)))], [0, 0, 0, 0]], rim: q < 0 ? .62 + .12 * up + .38 * flick(t) : (.70 + .5 * h) * (1 - .70 * smooth(seg(q, .40, 1.1))), thin: q < 0 ? 1 : 1 - .96 * smooth(seg(q, .70, 1.62)), blue: q < 0 ? .85 * up : .85 * exp(-q * 1.1), vein: q < 0 ? up : exp(-q * 1.4), hot: .95 * h, dy: q < 0 ? 0 : -12 * exp(-q * 7) * cos(q * 38)}; };
  const cloud = stormcloud(s, {at: SKY, w: 1800, h: 580, on: t => t > BORN && t < GONE, geo, lit});
  cloud.back(); big.top(); rain.front(); cloud.front(); const windTop = mist({});
  s.tick(t => { const q = t - HIT; if (q < -.13 || q > .46) return big.hide();
    if (q < -.004) { const x = seg(q, -.13, -.01); return big.draw({...LEAD, head: 60 + 640 * x ** 1.5, gain: .35 + .5 * x, thick: .8 + .5 * x, st: floor(q * 30)}); }        // 先駆け。細い枝が、だんだん速く床へ降りる
    const v = q < .083 ? 0 : q < .167 ? 1 : q < .25 ? 2 : 3, u = q - [0, .083, .167, .25][v]; big.draw({...forms[v], gain: [1.25, .95, .72, .5][v] * (.62 + .38 * exp(-u * 26)), thick: [1.25, .78, .48, .28][v] * (.80 + .30 * exp(-u * 30)), cut: seg(q, .27, .46), st: floor(q * 20)}); });
  s.tick(t => { const q = t - HIT; tube.on = t > .4 && q < .26; if (!tube.on) return; tube.u.PS = psi(t); tube.u.bl = omega(t) / 60 * .9; tube.u.k = smooth(seg(t, .42, 1.15)) * (.55 + .75 * smooth(seg(t, .8, HIT))) * (1 - seg(q, .03, .24)); tube.u.br = .25 + 1.0 * seg(t, .6, HIT) ** 2; tube.u.gr = mix(1.22, .96, smooth(seg(t, .42, 1.25))) * (1 + .75 * blast(q, 7)); });
  s.tick(t => { const low = [], back = [], top = [], q = t - HIT, fl = blast(q, 7), fade = 1 - seg(q, .02, .26), w0 = omega(min(t, HIT)); if (t > BORN && fade > 0) for (const o of gusts) { const j = (min(t, HIT) - o.T) / o.l; if (j <= 0 || (q < 0 && j >= 1.25)) continue;
      const life = q >= 0 && j > 1 ? 0 : min(1, j * 4) * (1 - seg(j, .95, 1.25)); if (life <= 0) continue; const N = 18, arc = clamp(.40 + w0 * .075, .45, 1.65), span = arc / (w0 * o.l) * .8, pts = [];
      for (let i = 0; i <= N; i++) { const z = clamp(j - span * (1 - i / N), 0, 1.2), h = o.h0 * (1 - z ** (1 + .5 * o.up)), a = o.a + psi(t) * o.sp - arc * (1 - i / N), R = (mix(4.35, 3.35, smooth(min(1, h * 1.5))) + .5 * (1 - z)) * o.r * (1 + .55 * fl) * 100, k = mix(-.13, .50, smooth(h)), y0 = mix(SKY[1] + 34, floorY, h); pts.push([TX + R * cos(a), y0 - k * R * sin(a), h > .40 ? 0 : sin(a) > 0 ? 1 : 2]); }
      const w = o.w * (.6 + .8 * seg(t, .4, HIT)), c = [o.sd, o.g * (.7 + .9 * seg(t, .5, HIT)), 1 + arc * .6, (.55 + .45 * seg(t, .3, 1)) * life * fade]; let from = 0;
      for (let i = 1; i <= N; i++) if (pts[i][2] !== pts[from][2] || i === N) { const e = i === N && pts[i][2] === pts[from][2] ? N : i; if (e - from >= 1) [low, back, top][pts[from][2]].push({p: pts.slice(from, e + 1), w, c, uv: [from / N, e / N]}); from = i; } }
    windLow(low); windBack(back); windTop(top); });
  const sparksIn = FLASH.map((f, i) => { const r = rng(331 + i * 17), q = p => [SKY[0] + p[0] * 100, SKY[1] - p[1] * 100 - 10], P = zig(r, q(f.a), q(f.b), .16, 4), thin = [{p: P, w: x => (5 + 1.1 * i) * min(1, x * 5, (1 - x) * 4) + .8, b: 1}]; for (let j = 0; j < 4 + i; j++) { const k = floor((.1 + .8 * r()) * (P.length - 1)), th = r() * TAU, l = 50 + (60 + 14 * i) * r(); thin.push({p: zig(r, P[k], [P[k][0] + cos(th) * l, P[k][1] + sin(th) * l * .7], .18, 3), w: x => (2.6 + .5 * i) * (1 - x) + .6, b: .9, sea: r() < .3}); } return thin; }), arcs = plasma(s, {seed: 12}); arcs.top();
  s.tick(t => { const on = FLASH.filter(f => t >= f.T && t < f.T + .10); if (!on.length || t > HIT) return arcs.hide(); arcs.draw({thin: on.flatMap(f => sparksIn[f.i].map(g => ({...g, b: g.b * (1 - seg(t - f.T, .04, .10))}))), gain: .75 + .3 * seg(t, .5, HIT), cut: 0, st: floor(t * 24)}); });
  光.gather(s, {at: hand, T: .24, dur: .24, r: 190, n: 150, core: .3, floor: 0, warp: 0, seed: 71}); call.top();
  const callTo = [SKY[0] - 40, SKY[1] + 6], callForms = [0, 1].map(v => { const r = rng(611 + v * 7), P = zig(r, hand, callTo, .085, 5), thin = []; for (let j = 0; j < 8; j++) { const i = floor((.08 + .84 * (j + r() * .7) / 8) * (P.length - 1)), th = atan2(callTo[1] - hand[1], callTo[0] - hand[0]) + (j % 2 ? 1 : -1) * (.4 + .6 * r()), l = 60 + 130 * r(); thin.push({p: zig(r, P[i], [P[i][0] + cos(th) * l, P[i][1] + sin(th) * l], .16, 3), w: x => 8 * (1 - x) + .6, o: lenOf(P.slice(0, i + 1)), b: .95}); } for (let j = 0; j < 3; j++) thin.push({p: P.map(([x, y], i) => [x + (r() - .5) * 46 * sin(PI * i / (P.length - 1)), y + (r() - .5) * 46 * sin(PI * i / (P.length - 1))]), w: 5, b: 1, sea: j % 2 === 0}); return {trunk: [{p: P, w: x => 30 * (.75 + .5 * sin(x * 17 + v))}], thin}; });
  s.tick(t => { const q = t - .235; if (q < 0 || q > .36) return call.hide(); const v = q < .11 ? 0 : 1; call.draw({...callForms[v], head: 40 + 900 * (q / .067) ** 1.3, gain: v ? .7 * exp(-(q - .11) * 4) + .1 : 1.05, thick: v ? .55 : 1.15 - q * 2, cut: seg(q, .16, .36), st: floor(q * 20)}); });
  光.nova(s, {at: callTo, T: .30, size: 520, life: .34, up: 0, k: .75, pal: PAL.青白, pal2: PAL.海, seed: 78}); 光.crawl(s, {actor: A, T: .24, r: 2.2, life: .5, k: .8, seed: 79});
  雷.cling(s, {t0: .05, t1: HIT + .1, actor: A, power: .7, seed: 74});
  const fr = rng(505), arms = Array.from({length: 44}, (_, i) => ({a: (i + fr() * .9) / 44 * TAU * 3, r0: 1.7 + fr() * .9, r1: 3.8 + fr() ** 1.2 * 3.4, bend: .8 + fr() * .8, w: 56 + fr() ** 1.5 * 130, L: .26 + fr() * .24, dl: fr() ** 1.4 * .12, sd: fr(), gold: fr() < .4 ? .3 + .4 * fr() : 0, up: fr() ** 2 * 110})), fling = s.ribbon({max: 2000, frag: FLING, layer: 'floor'});
  s.tick(t => { const q = t - HIT - .035, list = []; if (q > 0 && q < .9) for (const o of arms) { const j = (q - o.dl) / o.L; if (j <= 0 || j >= 1) continue; const h = 1 - (1 - j) ** 3, b = max(0, j - .16) ** 1.5 / .77 * .98; if (h - b < .02) continue; const p = [], turn = 2.6 * (1 - exp(-q * 5));
      for (let i = 0; i <= 20; i++) { const m = mix(b, h, i / 20), R = mix(o.r0, o.r1, m), a = o.a + o.bend * m + turn, [x, y] = ground(MID[0] + cos(a) * R, MID[1] - sin(a) * R); p.push([x, y - o.up * 4 * m * (1 - m)]); } list.push({p, w: o.w * (1 - .55 * j) * min(1, .4 + j * 8), c: [o.sd, o.gold * (1 - j), 0, 1 - j ** 3]}); } fling.draw(list); });
  const lightX = near([1190, 0])[0], stones = (n, sd, layer, front, mid) => s.particles(n, sd, (r, i) => { const [cx, cy] = mid ? [MID[0] + (r() - .5) * 1.6, MID[1] + (r() - .5) * .9] : foes[i % foes.length].who.cellAt, a = mid ? (i + r()) / n * TAU : front ? (i % 2 ? .10 : .74) * PI + (r() - .5) * .7 : r() * TAU, d = mid ? .2 + .5 * r() : front ? 1.2 + .8 * r() : .35 + 1.5 * sqrt(r()), g = ground(cx + cos(a) * d, cy + sin(a) * d), big = mid ? .15 + .55 * r() ** 1.6 : front ? .5 + .5 * r() : r() ** 2.1, sz = 16 + 60 * big, vx = cos(a) * (150 + 430 * r()), vy = sin(a) * (70 + 190 * r()), up = (430 + 760 * r()) * (1 - .30 * big), G = 2650, T = HIT + .012 + d * .016 + .02 * r(), a1 = r() * TAU, b1 = r() * TAU, w1 = (r() - .5) * 26, w2 = (r() - .5) * 26, land = 2 * up / G;
    return t => { const q = t - T; if (q < 0 || q > land + .10) return null; const f = min(q, land), h = up * f - G / 2 * f * f, x = g[0] + vx * f, y = g[1] + vy * f, off = seg(q, land, land + .10); return {x, y: y - h + 6 * off, size: sz * (1 - .5 * off), spin: 0, color: [a1 + w1 * f, b1 + w2 * f, clamp((lightX - x) / 170, -1, 1)], gain: 1.9 * hitGlow(t - HIT) + .55 * exp(-q * 5), cover: 1 - off}; }; }, {frag: ROCK, layer}); stones(46, 811, 'floor', false);
  const puffs = (n, sd, layer, near) => s.particles(n, sd, (r, i) => { const [cx, cy] = foes[i % foes.length].who.cellAt, a = near ? (i % 2 ? mix(-.18, .62, r()) : mix(.38, 1.12, r())) * PI : (i + r()) / n * TAU * 5, r0 = near ? 1.15 : .3, R1 = near ? .5 + 1.2 * r() : 1.2 + 3.2 * r(), sz = near ? 64 + 84 * r() : 70 + 150 * r(), L = near ? .30 + .30 * r() : .50 + .60 * r(), T = HIT + .01 + r() ** 2 * .10 + (near ? .03 : 0), lift = 12 + (near ? 40 : 74) * r() ** 2, x0 = ground(cx, cy)[0];
    return t => { const q = t - T, j = q / L; if (j < 0 || j > 1) return null; const e = blast(q, 6.5), R = r0 + R1 * e, [x, y] = ground(cx + cos(a) * R, cy + sin(a) * R), S = sz * (.35 + .95 * e); return {x, y: y - 16 - lift * e, size: S * .78, wide: S * 1.2, spin: 0, color: [clamp((x0 - x) / 90, -1, 1), j ** 1.3, smooth(seg(q, .06, .26))], gain: 1.5 * hitGlow(t - HIT) * exp(-R * .30) + .20 * exp(-q * 7), cover: (near ? .92 : .80) * min(1, j * 9) * (1 - j) ** .7}; }; }, {frag: PUFF, layer}); puffs(64, 812, 'floor', false);
  光.shock(s, {cell: MID, pal: PAL.青白, pal2: PAL.海, T: HIT + .03, r: 5.4, h: 64, life: .6, k: .30, dust: [.24, .42, .64], thick: .2, warp: 12, seed: 46});
  foes.forEach(({who}, i) => 光.sparks(s, {actor: who, pal: PAL.金, pal2: PAL.海, T: HIT + (i ? .03 : .02), n: i ? 80 : 120, reach: i ? 3.8 : 4.6, up: i ? 600 : 700, life: i ? .9 : 1.0, seed: 55 + i}));
  foes.forEach((o, i) => { o.mark = mark(s, {actor: o.who, on: [[0, 3, '始め']], burst: HIT + [.034, .050, .062, .074][i], seed: 61 + i}); });
  puffs(26, 822, 'front', true); stones(9, 823, 'front', true); stones(20, 824, 'front', false, true);
  const low = (() => { const top = l => (l ?? 'front') === 'front', dn = o => ({...o, layer: top(o.layer) ? 'floor' : o.layer}), sink = m => { m.renderOrder += 6000; return m; };
    return Object.create(s, {put: {value: (g, m, l) => l === 'front' ? sink(s.put(g, m, 'floor')) : s.put(g, m, l)}, quad: {value: o => { const q = s.quad(dn(o)); if (top(o.layer)) sink(q.mesh); return q; }}, ribbon: {value: o => { const q = s.ribbon(dn(o)); if (top(o.layer)) sink(q.mesh); return q; }}, warp: {value: () => ({on: false, u: {}, set() {}})},
      particles: {value: (n, k, make, o = {}) => { const e = typeof o === 'string' ? {frag: o} : o, f = !e.into && top(e.layer), q = s.particles(n, k, make, f ? {...e, layer: 'floor'} : e); if (f) sink(q.mesh); return q; }}}); })();
  wet.forEach(({who}, i) => 水.splash(low, {cell: who.cellAt, T: TB[min(i, 1)] - .03, size: i ? 2.1 : 2.3, power: i ? .85 : .95, wet: 0, seed: 21 + i}));
  if (wet.length) 水.mist(low, {cell: MID, T: 1.95, hold: 1.5, size: 3.6, n: 20, dens: .55, seed: 8});
  const probe = s.put(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial(), 'token'); probe.visible = false; const used = new Set(), meshOf = who => { const m = probe.parent.children.find(m => !used.has(m) && m.material.uniforms?.map?.value === who.u.map); used.add(m); return m; };        // 同じ絵の敵が2体居ても、別々の駒を取る
  const pressed = foes.map(({who}, i) => ({who, m: meshOf(who), lag: .017 * i, k: i ? .9 : 1}));
  const crush = q => { if (q < 0) return [1, 0]; const down = min(1, .55 + q / .035) * (1 - smooth(seg(q, .11, .19))), hop = sin(PI * seg(q, .17, .47)), land = sin(PI * seg(q, .45, .62)), end = sin(PI * seg(q, .60, .76)); return [1 - .36 * down + .13 * sin(PI * seg(q, .15, .34)) - .11 * land + .03 * end, 17 * down - 25 * hop + 3 * land]; };
  s.tick(t => { for (const {who, m, lag, k} of pressed) { const [sy, dy] = crush(t - HIT - lag), y = 1 - (1 - sy) * k, base = 73 * who.k; m.scale.y *= y; m.scale.x *= 1 + (1 - y) * .55; m.position.y += dy * k + base * (1 - y); } });
  return t => {
    const q = t - HIT;
    shade.on = t > .25 && t < GONE; shade.u.PS = psi(t); shade.u.k = .80 * smooth(seg(t, .28, 1.1)) * (1 - smooth(seg(t, 2.1, GONE))) * (q >= 0 ? 1 - .75 * exp(-q * 6) : 1);
    day.on = q >= 0 && q < .6; day.u.k = q < .034 ? 1.15 : .75 * exp(-(q - .034) * 20) + .22 * exp(-abs(q - .09) * 70) + .16 * exp(-abs(q - .175) * 70);
    fiss.on = q >= 0 && q < .95; fiss.u.R = 3.7 * blast(q + .012, 12); fiss.u.open = blast(q + .01, 22) * (1 - .75 * smooth(seg(q, .30, .85))); fiss.u.heat = 1.15 * exp(-q * 3.4); fiss.u.sea = smooth(seg(q, .20, .36)); fiss.u.k = 1 - smooth(seg(q, .26, .60));
    pool.on = wet.length > 0 && t > TB[0];
    s.dim(q < 0 ? .74 * seg(t, .22, HIT) ** .8 : max(.58 * smooth(seg(q, .03, .12)) * (1 - smooth(seg(t, 1.7, 2.9))), 0), q < 0 ? DK[0] : DK.slice(1), q < 0 ? 720 : 520);
    if (q < 0) { const x = seg(t, .7, HIT) ** 2; s.shake(3.2 * x * sin(t * 97), 3.6 * x * cos(t * 83)); } else if (q < 1.1) s.shake(13 * exp(-q * 6.5) * sin(q * 66), 34 * exp(-q * 6) * cos(q * 42) + 8 * exp(-abs(q - .09) * 30) * sin(q * 150));
    const up = smooth(seg(t, .02, .20)) * (1 - smooth(seg(t, .235, .28))), dn = t > .235 ? 12 * exp(-(t - .235) * 9) : 0; A.px(0, -12 * up + dn);
    foes.forEach(({who, mark: m}, i) => { const lag = .017 * i; const u = t - HIT - lag; who.px(...m.kick(t)); if (u >= -1e-4) { who.flash = u < .032 ? .95 : u < .10 ? 0 : .55 * exp(-(u - .10) * 9) * (floor(u * 30) % 2 ? .5 : 1); const d = u >= .032 && u < .083 ? 1 : 0; who.tint = d ? [.34, .34, .46] : [1, 1, 1]; } });
  };
}

return { info, build };
};
