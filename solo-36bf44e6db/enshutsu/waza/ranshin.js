// 試す/enshutsu/utsusu.mjs が、VFX支部の「嵐芯」から作った。ここは直さない
export default (yobu) => {
/* 拍の表(秒。HIT 1.35、長さ 4.0、止め無し。回る物は止めずに加速させる)
 *  0.00-0.45 組み上がる  陣が開き、床の水が左へ回り始める。銛が水から線で描かれ、0.45 には全身が立つ。青黒い雲が2つ湧く
 *  0.45-0.95 嵐         雲が銛を囲んで回る(3本の腕)。雨、風の帯、稲妻が輪から結晶へ。間が .18 → .10 秒と詰まる。銛の前だけ雲に窓を開け、全身を見せる
 *  0.95-1.35 吸われる    輪が 2.3 → 0.2 マスへ縮み、結晶へ持ち上がる。回りは 2.6 → 42 rad/秒(16倍)。水が柱になって巻き上がり、盤は沈む
 *  1.35      ドンッ     銛が白く灼け、返しが花に開く。嵐の光が回った勢いのまま外へ、海水の大きな花、雷の刃が穂先から伸びる。陣が金に灼ける。A は後ろへ押される
 *  1.35-1.70 まとう      海水が柄を駆け上がって巻く。花びらはしずくに裂けて落ちる。床を波と稲妻が走る
 *  1.70-1.96 取る、ためる 銛が A の手へ飛び、左の奥へ引き絞る
 *  1.965-2.10 一振り     左から手前、右へ270度。遅く入って後半が最速、2.10 から流れて止まる。水の三日月と、外の縁の稲妻。敵にも味方にも届かせない
 *  2.10-2.50 残心        銛を構えたまま、刃と水が生きている。三日月は穴があいてしずくになり、床に水の跡が残る
 *  2.50-2.80 収まる      銛が先からほどけ、光の筋になって手元へ
 *  2.80-4.00 残る        力が足元へ落ちて、水と電気の輪が開き、回り続ける(3ラウンドの付与)。最後のコマまで消さない
 */
const {THREE, W, H, seg, mix, clamp, smooth, easeIn, easeOut, blast, env, rng, ground, stand, cellPx, sub, tight} = yobu("舞台");
const {PAL} = yobu("色");
const {gather} = yobu("部品_光");
const 雷 = yobu("部品_雷");
const 光 = yobu("部品_光");
const 水 = yobu("部品_水");
const {sigil} = yobu("部品_陣");
const {figure} = yobu("部品_絵");
const {sin, cos, exp, log, max, min, abs, hypot, floor, ceil, sqrt, atan2, PI, sign} = Math, TAU = PI * 2;
const HIT = 1.35, OU = 10.0, OV = 9.3, LEN = 440, EZ = 100.9, ZC = 3.5; let FOOT;     // 銛の足元のマス、長さ(px)、1マスの高さ(px)、結晶の高さ(マス)
const info = {sec: 4.0, stops: [], HIT};
const mix3 = (a, b, x) => a.map((v, i) => mix(v, b[i], x));
const SP0 = .16, W0 = 2.6, W1 = 42, KW = log(W1 / W0) / (HIT - SP0);
const omega = t => W0 * exp(KW * clamp(t - SP0, 0, HIT - SP0)), turned = t => (omega(t) - W0) / KW + W0 * min(0, t - SP0);
/** 嵐の輪の半径と高さ(マス)。ゆっくり寄り、終わりに一気に結晶へ */
const ringR = t => mix(2.30, .16, seg(t, .40, HIT) ** 4.2) + .7 * (1 - easeOut(seg(t, .16, .55))), ringZ = t => mix(1.20, 2.75, seg(t, .40, HIT) ** 1.6) + (ZC - 2.75) * seg(t, 1.16, HIT) ** 1.5;
/** マス(u, v)と高さ z(マス)を画面の px に。at3 は銛の足元から数えた物(x 右、y 手前、z 上) */
const S3 = (u, v, z) => { const g = ground(u, v); return [g[0], g[1] - z * EZ * (1 + .011 * (v - OV))]; }, at3 = (x, y, z) => S3(OU + x, OV + y, z);
const VIEW = [.188, .807, .559];          // 見る人へ向かう向き(マスの座標で長さ1)
/** 中点をずらして作る、角のある折れ線 */
function zig(seed, a, b, rough, n = 5) {
  const r = rng(seed); let p = [a, b];
  for (let lv = 0, am = rough; lv < n; lv++, am *= .57) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const [x0, y0] = p[i - 1], [x1, y1] = p[i], f = .32 + r() * .36, d = (r() - .5) * 2 * am * hypot(b[0] - a[0], b[1] - a[1]), l = hypot(x1 - x0, y1 - y0) || 1; q.push([mix(x0, x1, f) - (y1 - y0) / l * d, mix(y0, y1, f) + (x1 - x0) / l * d], p[i]); } p = q; }
  return p;
}
/** 曲がった道に、稲妻の折れを付ける。path(0〜1)=>[x,y]、amp は折れの大きさ(px)、n は節の数 */
function jag(path, seed, amp, n = 26) {
  const r = rng(seed), k = [2, 5, 11, 23].map(m => ({m, v: Array.from({length: m + 2}, () => r() * 2 - 1)})), P = [];
  for (let i = 0; i <= n; i++) { const x = i / n, a = path(max(0, x - .01)), b = path(min(1, x + .01)), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, c = path(x); let d = 0; k.forEach(({m, v}, j) => { const q = x * m, h = floor(q); d += mix(v[h], v[h + 1], q - h) * [.55, .50, .34, .20][j]; }); d *= amp * min(1, 6 * min(x, 1 - x) + .08); P.push([c[0] - (b[1] - a[1]) / l * d, c[1] + (b[0] - a[0]) / l * d]); }
  return P;
}
const NOISE3 = `
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float cell(vec3 p,float n,float s){p*=n;vec3 i=floor(p),f=fract(p);float a=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 c=vec3(x,y,z),o=h33(mod(i+c,n)+s)-f+c;a=min(a,dot(o,o));}return clamp(1.-a*1.15,0.,1.);}
float grad(vec3 p,float n,float s){p*=n;vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);float r=0.;for(int k=0;k<8;k++){vec3 c=vec3(k&1,(k>>1)&1,(k>>2)&1),g=h33(mod(i+c,n)+s)*2.-1.,w=mix(1.-u,u,c);r+=dot(g,f-c)*w.x*w.y*w.z;}return r;}`;
/** くり返しても継ぎ目の出ない、立体の雑音の箱。r 大きい瘤、g 細かい瘤 */
function noiseBox(s, n = 96) {
  const R = s.renderer, rt = new THREE.WebGL3DRenderTarget(n, n, n, {type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false});
  for (const k of ['wrapS', 'wrapT', 'wrapR']) rt.texture[k] = THREE.RepeatWrapping;
  const m = new THREE.ShaderMaterial({glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: {z: {value: 0}}, vertexShader: 'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `precision highp float;in vec2 u;out vec4 o;uniform float z;${NOISE3}
    void main(){vec3 p=vec3(u,z);float a=cell(p,4.,0.),b=cell(p,8.,7.),c=cell(p,16.,19.);o=vec4(a*.62+b*.27+c*.11,b*.55+c*.45,.5+.85*(grad(p,4.,3.)*.62+grad(p,8.,11.)*.30+grad(p,16.,23.)*.18),1.);}`});
  const sc = new THREE.Scene(), me = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), cam = new THREE.Camera(); me.frustumCulled = false; sc.add(me);
  for (let i = 0; i < n; i++) { m.uniforms.z.value = (i + .5) / n; R.setRenderTarget(rt, i); R.render(sc, cam); }
  R.setRenderTarget(null); m.dispose(); return rt.texture;
}
const STORM = `precision highp float;precision highp sampler3D;in vec2 vUv;out vec4 outColor;
uniform sampler3D nz;uniform vec2 c0,sz;uniform vec4 F[4];uniform float t,face,ph,sh,sm,R,tube,Zr,Zc,den,hot,key,ero,gl,thin,ext,eye,win;
const vec2 EU=vec2(100.2,11.8),EV=vec2(-23.3,67.1);const float EZ=100.9;
float prof(float q){return smoothstep(eye*.55,eye+.34,q)*smoothstep(1.62+ext,1.02,q)+thin*(face>0.?.18:.55)*smoothstep(.05,.3,q)*smoothstep(1.,.5,q);}
float dens(vec3 p,float lod){
  float r=length(p.xy),q=r/R;if(q>1.75+ext)return -1.;
  float th=atan(p.y,p.x),L=log(q+.04),a=th+ph-sh*L,Z=mix(Zc,Zr,smoothstep(.0,.80,q)),dz=(p.z-Z)/tube;
  float arm=.5+.5*cos(3.*a+1.1*sin(a+1.)),h=(mix(.34,.02,thin)+.86*pow(arm,1.+2.2*thin))*prof(q),d=h-abs(dz)*(dz>0.?.80:1.15);if(d<-.75)return d;
  float S=pow(2.2/R,.70);vec2 w=vec2(cos(a),sin(a))*r*S;vec3 P=vec3(w,p.z*S*1.1);float n=0.,m=0.;
  if(sm>.02){vec2 c=vec2(cos(sm),sin(sm)),e=vec2(cos(sm*2.),sin(sm*2.));vec2 w1=vec2(w.x*c.x-w.y*c.y,w.x*c.y+w.y*c.x),w2=vec2(w.x*c.x+w.y*c.y,-w.x*c.y+w.y*c.x),w3=vec2(w.x*e.x-w.y*e.y,w.x*e.y+w.y*e.x),w4=vec2(w.x*e.x+w.y*e.y,-w.x*e.y+w.y*e.x);
    n=texture(nz,P*.26).r*.28+(texture(nz,vec3(w1,P.z)*.26).r+texture(nz,vec3(w2,P.z)*.26).r)*.21+(texture(nz,vec3(w3,P.z)*.26).r+texture(nz,vec3(w4,P.z)*.26).r)*.15;
    m=lod>.5?.46:(texture(nz,P*.70+.3).r+texture(nz,vec3(w1,P.z)*.70+.3).r+texture(nz,vec3(w2,P.z)*.70+.3).r)/3.;}
  else{n=texture(nz,P*.26).r;m=lod>.5?.46:texture(nz,P*.70+.3).r;}
  d+=(n-.52)*1.25+(m-.46)*.62-1.5*smoothstep(1.22+ext*.86,1.70+ext,q);
  if(lod<.5)d+=(texture(nz,vec3(w,P.z*1.6)*1.55+vec3(0.,0.,t*.06)).g-.45)*.26*(1.-min(sm*4.,.8));
  if(win>0.&&face>0.){float X=(p.x-.2325*p.y)*.973;d-=win*exp(-X*X/.62)*smoothstep(-.1,.35,p.y);}      // 銛の前だけ、雲に窓を開ける
  return d-ero;}
void main(){
  vec2 px=c0+(vUv-.5)*sz;float x0=px.x/EU.x,z0=(EU.y*x0-px.y)/EZ;vec3 o=vec3(x0,0.,z0),D=vec3(-EV.x/EU.x,1.,(EV.y+EU.y*-EV.x/EU.x)/EZ);
  float yh=-D.x*x0/(1.+D.x*D.x),Y=R*(1.7+ext)+.1,y1=face>0.?Y:yh,y0=face>0.?yh:-Y,lo=min(Zr,Zc)-tube*1.5,hi=max(Zr,Zc)+tube*1.7;y1=min(y1,(hi-z0)/D.z);y0=max(y0,(lo-z0)/D.z);if(y0>=y1){outColor=vec4(0.);return;}
  float len=length(D),dy=max(.028,(y1-y0)/100.),y=y1,T=1.;vec3 C=vec3(0.),V=D/len;
  y-=dy*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  for(int i=0;i<110;i++){if(y<y0||T<.015)break;vec3 p=o+D*y;float d=dens(p,0.);
    if(d<=0.){y-=clamp(-d*.34*tube,dy,.17);continue;}
    float a=1.-exp(-smoothstep(0.,.32,d)*den*dy*len*14.);
    if(a>.003){
      vec2 e=vec2(.07,0.);float b0=dens(p,1.);vec3 N=normalize(vec3(b0-dens(p+e.xyy,1.),b0-dens(p+e.yxy,1.),b0-dens(p+e.yyx,1.))+1e-4);
      float r=length(p.xy);vec3 K=normalize(vec3(-.55,-.10,.83)),toC=vec3(0.,0.,Zc)-p;float dc=length(toC);toC/=dc;
      float ok=max(0.,dens(p+K*.14,1.))*1.2+max(0.,dens(p+K*.34,1.))*1.4,oc=max(0.,dens(p+toC*.16,1.))*1.0+max(0.,dens(p+toC*.42,1.))*1.3;
      float cav=1.-smoothstep(0.,.55,d),kd=clamp(dot(N,K)*.66+.34,0.,1.)*exp(-ok*3.0),fr=pow(1.-clamp(dot(N,V),0.,1.),2.5),cd=clamp(dot(N,toC)*.6+.4,0.,1.)*exp(-oc*2.0)/(.22+dc*dc*.55);
      vec3 c=vec3(.0035,.009,.024)+vec3(.010,.030,.060)*clamp(dot(N,V)*.5+.5,0.,1.)*cav;
      c+=vec3(.045,.150,.235)*kd*kd*key*(.30+.70*cav)+vec3(.42,.80,.96)*(fr*.8+.10)*kd*kd*key*cav;
      c+=(vec3(.02,.34,.74)*cd+vec3(.50,.93,1.)*cd*cd*.55)*hot;
      for(int j=0;j<4;j++){if(F[j].w<.01)continue;vec3 l=F[j].xyz-p;float q=dot(l,l);l/=sqrt(q);float o1=max(0.,dens(p+l*.2,1.))*1.2,g=F[j].w/(.06+q*2.2)*exp(-o1*1.6)*(.35+.65*clamp(dot(N,l)*.6+.4,0.,1.));c+=vec3(.05,.30,.86)*min(g,.8)+mix(vec3(.50,.84,1.),vec3(1.,.97,.88),smoothstep(.5,1.6,g))*smoothstep(.25,1.1,g)*g*.8;}
      float gq=smoothstep(1.6+ext,.2,r/R);c+=mix(vec3(.05,.42,.86),vec3(1.,.86,.52),smoothstep(.55,1.,gq)*.55)*gl*(.12+.88*cav*cav)*gq;
      C+=T*a*c;T*=1.-a;}
    y-=dy*(1.+smoothstep(.1,.5,d)*.8);}
  vec2 g=smoothstep(vec2(1.),vec2(.95),abs(vUv*2.-1.));outColor=vec4(C,1.-T)*g.x*g.y;}`;
/** 嵐。state(t) は毎コマの値(無い時は null)。back() で銛の奥の半分、front() で手前の半分を層に置く */
function storm(s, state) {
  const U = {nz: {value: noiseBox(s)}, c0: {value: new THREE.Vector2()}, sz: {value: new THREE.Vector2()}, F: {value: Array.from({length: 4}, () => new THREE.Vector4())}}; for (const k of ['t', 'ph', 'sh', 'sm', 'R', 'tube', 'Zr', 'Zc', 'den', 'hot', 'key', 'ero', 'gl', 'thin', 'ext', 'eye', 'win']) U[k] = {value: 0};
  const list = [], half = face => { const m = new THREE.ShaderMaterial({...s.blend.PREMUL, glslVersion: THREE.GLSL3, uniforms: {...U, face: {value: face}}, vertexShader: 'out vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: STORM}); list.push(s.put(new THREE.PlaneGeometry(1, 1), m, 'floor')); };
  s.tick(t => { const o = state(t); for (const m of list) m.visible = !!o; if (!o) return; U.t.value = t; for (const k in o) if (k !== 'F') U[k].value = o[k];
    U.F.value.forEach((v, i) => v.set(...(o.F?.[i] ?? [0, 0, 0, 0]))); const e = o.R * (1.75 + o.ext), w = 2 * (e * 104 + 20), y0 = -e * 70 - (max(o.Zr, o.Zc) + o.tube * 1.7) * 101, y1 = e * 70 - (min(o.Zr, o.Zc) - o.tube * 1.5) * 101;
    U.c0.value.set(0, (y0 + y1) / 2); U.sz.value.set(w, y1 - y0); for (const m of list) { m.position.set(FOOT[0], FOOT[1] + (y0 + y1) / 2, 0); m.scale.set(w, y1 - y0, 1); } });
  return {back: () => half(-1), front: () => half(1)};
}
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
    return vec4(c*mix(vec3(.34,.62,.80),vec3(1.),tone)*al*cv,al*cv);
  }`;
const SUBS = 8, SHUT = 1 / 90;       // 1コマを割って重ね、流れのぶれと縁のなめらかさを出す
/** back は銛の奥、front は手前。どちらも駒の下に描く。place(どちら) を呼んだ順に層へ乗る */
function waterFace(s, pal) {
  const lag = {value: 0}, one = () => ({scene: new THREE.Scene(), rt: new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter})});
  const o = {back: one(), front: one(), lag, subs: [], place(k, tone) { const q = o[k]; q.face = s.quad({at: [W / 2, H / 2], size: [W, H], layer: 'floor', u: {map: q.rt.texture, core: pal.core, mid: pal.mid, deep: pal.deep, tone, nm: 1}, frag: SHADE}); }}, J = [[-7, -1], [-5, 5], [-3, -5], [-1, 1], [1, 7], [3, -3], [5, 3], [7, -7]].map(p => p.map(v => v / 16));
  s.before((t, R) => {
    const n0 = SUBS * ((t > .95 && t < HIT + .3) || (t > 1.8 && t < 2.3) ? 2 : 1), n = sub(n0), on = [];          // 速く回る間は倍に割る
    for (const q of [o.back, o.front]) {
      q.face.on = q.scene.children.some(c => c.visible); if (!q.face.on) continue; on.push(q); R.setRenderTarget(q.rt); R.clear(); q.face.u.nm = SUBS / n;
    }
    if (on.length) for (let i = 0; i < n; i++) { lag.value = SHUT * tight(n0) * (t < HIT ? mix(1, .42, smooth(seg(t, .85, 1.2))) : 1) * i / n; for (const f of o.subs) f(t - lag.value);
      for (const q of on) { q.scene.position.set(J[i % 8][0], J[i % 8][1], 0); q.scene.updateMatrixWorld(); q.rt.texture.generateMipmaps = i === n - 1; R.setRenderTarget(q.rt); R.render(q.scene, s.camera); } }
    lag.value = 0;
  });
  return o;
}
const PUTS = `\n#define PUT(T,F,B,S) (vec4(T,(T)*(F),B,(T)*(S))/${SUBS}.)\n`;
const BLOB = PUTS + `vec4 fx(vec2 p){
  float x=p.x*.5+.5,n=noise(vec2(x*4.2+id*31.,id*7.)),n2=noise(vec2(x*10.+id*13.,id*3.+5.)),lump=smoothstep(.30,.74,n*.68+n2*.32+.22*(x-.5)),wob=(noise(vec2(x*2.4+id*11.,id*5.))-.5)*.9*(1.1-x);
  float w=smoothstep(0.,.16,x)*sqrt(max(1.-pow(max(x-.86,0.)/.14,2.),0.))*(.10+.80*lump),e=abs(p.y-wob)/max(w,.02);if(e>1.||w<.04)discard;
  float y=1.-e*e;float T=cover*y*sqrt(y)*(.35+.65*lump)*4.;return PUT(T,col.r,0.,col.g);}`;
const BEAD = `vec4 fx(vec2 p){float x=p.x*.5+.5,w=pow(x,1.2)*pow(max(1.-x,0.),.42)*2.3,e=abs(p.y)/max(w,.02);if(e>1.)discard;float b=1.-e*e,c=smoothstep(.6,.0,e)*smoothstep(.2,.9,x);vec3 q=col*b*(.4+.8*x)+vec3(1.)*c*.9;return vec4(q*gain,b*min(gain,1.)*.8);}`;
const STRAND = PUTS + `vec4 fx(vec2 p){float x=p.x,e=abs(p.y),id=col.r*37.,n=noise(vec2(x*4.+id,p.y*1.3+id)),n2=noise(vec2(x*13.+id*2.,p.y*3.4+id)),lim=1.-.66*n*n-.22*n2,b=smoothstep(lim,lim-.5,e);if(b<=0.)discard;
  float T=b*sqrt(max(1.-e*e,0.))*smoothstep(0.,.30,x)*smoothstep(1.,.95,x)*col.g*(.40+1.15*n);return PUT(T,col.b*(.30+n2)+1.3*smoothstep(lim-.34,lim-.04,e)+.9*smoothstep(.86,1.,x),0.,col.a);}`;
const DISC = PUTS + `
  vec2 dir(float a){return vec2(cos(a),sin(a));}
  float n3(vec3 p){float i=floor(p.z),f=fract(p.z);f=f*f*(3.-2.*f);return mix(noise(p.xy+i*17.31),noise(p.xy+i*17.31+17.31),f);}
  vec4 fx(vec2 g){
    float r=length(g),a=-atan(g.y,g.x),L=log(r+.16);vec2 d=dir(a);
    float rim=ext+((noise(d*2.1+4.)-.5)*.62+(noise(d*6.3+9.)-.5)*.30+(noise(d*17.+2.)-.5)*.12)*min(1.,ext),b=rim-r;if(b<=0.||amt<=0.)discard;
    float th=a+1.55*L-turn-lag*spd,n1=n3(vec3(dir(th)*1.9,L*1.0+inn)),n2=n3(vec3(dir(th+.5*n1)*4.7,L*1.7+inn*1.5+5.)),n4=n3(vec3(dir(th+.3*n1)*11.,L*3.2+inn*2.1+9.)),n5=n3(vec3(dir(th)*27.,L*7.+inn*3.+3.));
    float lane=smoothstep(.40,.74,n2*.62+n1*.38),fine=smoothstep(.40,.78,n4*.62+n5*.38),in_=smoothstep(0.,.34,b);
    float T=in_*(.22+.95*lane+.42*fine)*amt-ero*(.45+1.1*(1.-n2)+.7*(1.-lane));if(T<=0.)discard;
    float F=.04+1.05*lane*smoothstep(.30,.75,n4*.5+n5*.5)+1.15*smoothstep(.36,.04,b)*(.35+.9*n4)+.5*ero;
    return PUT(T,F*fo,li*exp(-r*r*1.4),.84+.26*n1);
  }`;
/** 床を回る水。cell 真ん中、R 板の半径。state(t) は {ext 半径, amt 量, turn 角, spd 速さ, inn 内への流れ, ero 崩れ, fo 泡, li 光} か null */
function swirl(s, face, {cell: [cu, cv], R = 3.1, state}) {
  const N = 132, M = 30, P = [], Q = [], C = [], ix = [];
  for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) { const a = j / N * TAU, r = .02 + (R - .02) * i / M, [x, y] = ground(cu + cos(a) * r, cv + sin(a) * r); P.push(x, y, 0); Q.push(cos(a) * r, sin(a) * r); C.push(1, 1, 1, 1); }
  for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(ix);
  const mat = s.material(DISC, {lag: 0, ext: 0, amt: 0, turn: 0, spd: 0, inn: 0, ero: 0, fo: 1, li: 0}, 'ribbon', s.blend.ADD); mat.uniforms.lag = face.lag;
  const mesh = new THREE.Mesh(g, mat), u = s.bind(mat); mesh.frustumCulled = false; face.back.scene.add(mesh);
  s.tick(t => { const o = state(t); mesh.visible = !!o; if (o) for (const k in o) u[k] = o[k]; });
}
const HEAT_LINE = `vec4 fx(vec2 p){float W=col.z,h=col.y,y=abs(p.y)*W,q=max(y-h,0.);float e=smoothstep(h+.9,h-.9,y)*min(1.,h*1.4)*(1.25+.5*min(1.,h*.4))+exp(-q/(h*.55+1.4))*.62*min(1.,h*1.2)+exp(-q/(min(h,7.)*1.7+7.))*(.10+.03*min(h,6.));e*=col.x*smoothstep(W,W*.5,y);return col.w<.5?vec4(e,0.,0.,e):vec4(0.,e,0.,e);}`;
const HEAT = `
vec3 ramp(float E,vec3 d,vec3 m,vec3 c){m=max(mix(vec3(dot(m,vec3(.3,.59,.11))),m,1.24),0.);vec3 q=mix(d,m,.32+.68*smoothstep(.02,.45,E))*min(E,1.2),hi=mix(m,c,.62)*1.22;return mix(mix(q*1.12,hi,smoothstep(.80,1.45,E)),mix(c,vec3(1.),.45)*1.6,smoothstep(1.35,2.05,E));}
vec4 fx(vec2 _){vec2 g=gl_FragCoord.xy,E=texture(map,g/vec2(1920.,1080.)).rg;float a=max(E.x,E.y);if(a<.004)return vec4(0.);float n=noise(g*.03+vec2(t*5.,-t*3.))*.55+ridge(g*.05-t*2.)*.45;E*=mix(vec2(.12+1.15*n*n+.35*n),vec2(1.),smoothstep(.35,1.15,E));
  float w=smoothstep(-.22,.22,(E.y-E.x)/(E.x+E.y+.02));return vec4(mix(ramp(E.x,d0,m0,c0),ramp(E.y,d1,m1,c1),w)*pw,min(max(E.x,E.y)*.95,.95)*min(pw,1.));}`;
/** 毎コマ draw([{p 点の並び, h 芯の半分の幅(数か x=>px), I 明るさ(数か x=>), k 0金/1海}]) */
function pen(s, max_ = 3600) {
  const scene = new THREE.Scene(), rt = new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType, depthBuffer: false}), line = s.ribbon({max: max_, frag: HEAT_LINE, into: scene, blend: {...s.blend.PREMUL, blendEquation: THREE.MaxEquation}});
  const face = s.quad({at: [W / 2, H / 2], size: [W, H], layer: 'floor', frag: HEAT, u: {map: rt.texture, pw: 1, d0: PAL.金.deep, m0: PAL.金.mid, c0: PAL.金.core, d1: PAL.海.deep, m1: PAL.海.mid, c1: PAL.海.core}}); let on = false;
  s.before((t, R) => { if (!on) return; R.setRenderTarget(rt); R.clear(); R.render(scene, s.camera); });
  return {face, draw(list) { on = face.on = list.length > 0; if (!on) return; line.draw(list.map(({p, h, I = 1, k = 0}) => { const f = typeof h === 'function' ? h : () => h, g = typeof I === 'function' ? I : () => I; return {p, w: x => 2 * (f(x) + (min(f(x), 7) * 1.7 + 7) * 3), c: x => [g(x), f(x), f(x) + (min(f(x), 7) * 1.7 + 7) * 3, k]}; })); }};
}
const ART = {k: .22, w: 2340, h: 1200, tip: 1000, gem: 560};                // figure「銛」の絵の寸法(絵の px)。k は LEN の時の倍率
const HLEN = ART.tip * ART.k / EZ;                                          // 真ん中から先までのマス
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = hypot(...a) || 1; return a.map(v => v / l); };
/** 銛の置き方 {c 真ん中[u,v,z], d 先の向き(マスの座標で長さ1), k 倍率} から、道具一式を作る */
function frame({c, d, k}) {
  const [x, y, z] = d, e2 = [1 - x * x / (1 + z), -x * y / (1 + z), -x], e3 = [-x * y / (1 + z), 1 - y * y / (1 + z), -y];
  /** 軸の上 h(マス)、軸からの離れ r(マス)、まわりの角 a の点。[px, py, 手前への近さ] */
  const pt = (h, r, a) => { const ca = cos(a) * r * k, sa = sin(a) * r * k, H = h * k, q = [0, 1, 2].map(i => d[i] * H + e2[i] * ca + e3[i] * sa), g = S3(c[0] + q[0], c[1] + q[1], c[2] + q[2]); return [g[0], g[1], (e2[0] * ca + e3[0] * sa) * VIEW[0] + (e2[1] * ca + e3[1] * sa) * VIEW[1] + (e2[2] * ca + e3[2] * sa) * VIEW[2]]; };
  const T = pt(HLEN, 0, 0), B = pt(-HLEN, 0, 0), len = hypot(T[0] - B[0], T[1] - B[1]);
  return {c, d, k, e2, e3, pt, T, B, len, rot: atan2(T[1] - B[1], T[0] - B[0]), mid: [(T[0] + B[0]) / 2, (T[1] + B[1]) / 2], ka: max(.02, len / (2 * ART.tip)), kb: ART.k * k};
}
const SEA = `
vec3 sea(float x,vec3 D,vec3 M,vec3 C){x=clamp(x,0.,1.12);x=mix(x,smoothstep(0.,1.,x),.55);vec3 T=mix(D,M,.55)*vec3(.55,1.04,.92),c=mix(D*vec3(.3,.18,.26),D*.92,smoothstep(0.,.26,x));c=mix(c,T,smoothstep(.2,.48,x));c=mix(c,mix(M,C,.10)*vec3(1.,1.06,.97),smoothstep(.42,.72,x));c=mix(c,mix(M,C,.8),smoothstep(.72,.92,x));return mix(c,C*1.06,smoothstep(.9,1.08,x));}
vec3 metal(float x,vec3 D,vec3 M,vec3 C){x=clamp(x,0.,1.12);vec3 c=mix(D*.2,mix(D,M,.35)*vec3(.52,.55,.9),smoothstep(0.,.3,x));c=mix(c,mix(M,C,.12)*.9,smoothstep(.24,.56,x));c=mix(c,mix(M,C,.5),smoothstep(.5,.8,x));return mix(c,C*1.08,smoothstep(.78,1.02,x));}
float sq(float x){return x*x;}`;
const TAPS = 10;
const SPEAR = SEA + `
vec4 one(vec2 q){
  vec2 uv=q/box+.5;if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return vec4(0.);
  float ay=abs(q.y),hw=q.x<96.?1e4:q.x<112.?52.:q.x<332.?66.:q.x<404.?94.:q.x<520.?mix(80.,128.,(q.x-404.)/116.):q.x<660.?mix(128.,146.,(q.x-520.)/140.):q.x<860.?mix(146.,86.,(q.x-660.)/200.):mix(86.,12.,(q.x-860.)/140.),keep=1.-smoothstep(hw-3.,hw+4.,ay);
  vec4 P=texture(pa,uv,-.5),L=texture(li,uv,-.5),N4=texture(nm,uv);float A=P.a*keep;if(A<.004)return vec4(0.);vec3 m=P.rgb/max(P.a,1e-3);
  vec2 g=q/200.,fl=g*3.+vec2(t*.5,-t*.9);float n0=noise(fl),wet=1.-m.g;vec2 rip=vec2(n0-noise(fl+vec2(.35,0.)),n0-noise(fl+vec2(0.,.35)));
  vec3 N=normalize(vec3(N4.xy*1.25+rip*.6*wet,1.)),S=normalize(vec3(sun,.55)),HV=normalize(S+vec3(0.,0.,1.));float lit=dot(N.xy,S.xy),sp=max(dot(N,HV),0.),edge=smoothstep(.15,.95,length(N4.xy));
  float cau=pow(ridge(g*2.1+vec2(-t*1.6,t*.2)+rip*1.6),6.),x=m.r+lit*mix(.36,.40,m.g)-L.b*.30+cau*.45*wet,band=.5+.5*sin((N.y*2.6+N.x*1.4+m.r*2.)*3.1);
  vec3 c=mix(sea(x,D1,M1,C1),metal(x*.88+.08*band,D2,M2,C2),m.g);c+=mix(C1*(pow(sp,60.)*.95+pow(sp,9.)*.05),C2*(pow(sp,46.)*.95+pow(sp,9.)*.16),m.g)+wet*M1*(edge*.10+cau*.45)+(M1*.9+C1*.75)*m.b*(1.1+.5*cau+hot);
  float run=pow(.5+.5*sin(q.x*.011-t*19.+N4.w*5.),14.),la=max(L.r,L.g);vec3 ln=(mix(M1,C1,.72)*L.r+mix(M2,C2,.38)*L.g)*(.95+run*2.4*vol+hot*1.4);c=mix(c,ln/max(la,.2),min(la,1.)*.92);
  float bar=exp(-sq((q.x/1000.-sheen)/.07));c+=mix(C1,C2,m.g)*bar*(.30+1.2*edge+.5*m.r)*shine;
  c=c*(1.+hot*.7)+mix(mix(M1,C1,.5),mix(M2,C2,.6),m.g)*hot*(.05+.85*edge);c=mix(c,mix(C1,C2,.35)*1.9,flash);
  if(gone>0.){float h=abs(q.x+447.)/(q.x>-447.?1447.:553.)+(noise(q/70.)-.5)*.16,z=1.14-gone*1.24,k=1.-smoothstep(z-.05,z,h);c+=mix(M1,C1,.7)*2.4*smoothstep(z-.26,z,h);A*=k;}
  return vec4(c*A,A*.97);}
vec4 fx(vec2 _){vec2 g=vec2(gl_FragCoord.x,1080.-gl_FragCoord.y);vec4 S=vec4(0.);for(int i=0;i<n;i++){vec2 d=g-Y[i];S+=one(vec2(dot(X[i].xy,d),dot(X[i].zw,d)));}return S/float(n);}`;
/** 柄と穂の板。pose(t) は frame()。look(t) は {hot, flash, sheen, shine, vol, gone, spread ぶれの秒} か null */
function spearCore(s, art, pose, look) {
  const X = Array.from({length: TAPS}, () => new THREE.Vector4()), Y = Array.from({length: TAPS}, () => new THREE.Vector2());
  const b = s.quad({size: 10, layer: 'floor', frag: 'uniform vec4 X[' + TAPS + '];uniform vec2 Y[' + TAPS + '];uniform int n;' + SPEAR, u: {pa: art.pa, li: art.li, nm: art.nm, box: [art.w, art.h], sun: [0, 0], D1: PAL.海.deep, M1: PAL.海.mid, C1: PAL.海.core, D2: PAL.金.deep, M2: PAL.金.mid, C2: PAL.金.core, hot: 0, flash: 0, sheen: -9, shine: 0, vol: 1, gone: 0}});
  Object.assign(b.mesh.material.uniforms, {X: {value: X}, Y: {value: Y}, n: {value: 1}});
  s.tick(t => { const o = look(t); b.on = !!o; if (!o) return; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const n = o.spread ? TAPS : 1; b.mesh.material.uniforms.n.value = n;
    for (let i = 0; i < n; i++) { const f = pose(t - (o.spread ?? 0) * i / n), c = cos(f.rot), v = sin(f.rot); X[i].set(c / f.ka, v / f.ka, v / f.kb, -c / f.kb); Y[i].set(...f.mid); for (const [px, py] of [f.T, f.B]) { x0 = min(x0, px); x1 = max(x1, px); y0 = min(y0, py); y1 = max(y1, py); } }
    const m = 60; b.set((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 + 2 * m, y1 - y0 + 2 * m); const f = pose(t), c = cos(f.rot), v = sin(f.rot); b.u.sun = [-.5 * c - .72 * v, -.5 * v + .72 * c]; for (const k of ['hot', 'flash', 'sheen', 'shine', 'vol', 'gone']) b.u[k] = o[k] ?? 0; });
}
const PETAL = SEA + `
vec4 fx(vec2 p){
  float x=p.x,v=p.y,e=abs(v),lit=v<0.?col.r:col.g,aw=fwidth(e)*1.2+.01,A=smoothstep(1.,1.-aw,e)*smoothstep(1.,.985,x);if(A<=0.)discard;
  float f=fract(x*3.4-e*.9+(v<0.?.0:.37)),fa=smoothstep(.0,.62,f)*smoothstep(1.,.90,f),cau=pow(ridge(vec2(x*3.-t*2.4,v*1.1+col.b*9.)),5.);
  float gold=smoothstep(.60-aw,.60,e)*smoothstep(.02,.2,x),b=.16+.62*lit+.20*fa*(v<0.?1.:.4)-.22*smoothstep(.45,.60,e)+.18*x+.35*cau*(1.-gold);
  vec3 c=mix(sea(b,D1,M1,C1),metal(.22+.75*lit+.35*smoothstep(.98,.7,e)-.25*smoothstep(.72,.60,e),D2,M2,C2),gold);
  float rib=smoothstep(.055+aw,.02,e)*smoothstep(.98,.6,x),ol=smoothstep(.90-aw,.94,e),sep=smoothstep(aw*1.5,0.,abs(e-.60))*smoothstep(.05,.2,x);
  c=mix(c,D1*.25,sep*.75);c=mix(c,mix(M1,C1,.8)*1.05,max(rib,ol)*.85);
  float run=pow(.5+.5*sin(x*7.-t*21.+col.b*6.),10.);c+=(mix(M2,C2,.5)*(rib+ol*.8)*2.2+M2*.25)*run*vol;        // 根元から先へ走る電気
  c=c*(1.+hot*.8)+mix(M1,C1,.6)*hot*(.10+.9*smoothstep(.5,1.,e)+.6*x*x);c=mix(c,mix(C1,C2,.4)*1.9,flash);
  float k=1.;if(gone>0.){float h=x+(noise(vec2(x*7.,v*3.+col.b*20.))-.5)*.4,z=1.25-gone*1.6;k=smoothstep(z,z-.06,h);c+=mix(M1,C1,.7)*2.*smoothstep(z-.2,z,h);}
  return vec4(c*A*k,A*k)*col.a;}`;
const SHEET = PUTS + `float sq2(float x){return x*x;}
vec4 fx(vec2 p){float x=p.x,v=p.y,e=abs(v),id=col.b*37.;
  float n=noise(vec2(x*2.6-q*2.4+id,v*1.3+id)),f=noise(vec2(x*4.4-q*6.+id*1.7,v*5.5+id*2.)),g=noise(vec2(x*9.-q*10.+id*3.,v*13.+id));
  float lim=.98-.36*n*smoothstep(.0,.5,x)-.12*f,b=smoothstep(lim,lim-.10,e);if(b<=0.)discard;
  float vein=smoothstep(.42,.74,f*.62+g*.38),lip=exp(-sq2((e-lim+.12)/.09)),tip=smoothstep(.66,.97,x+(n-.5)*.34),age=q*2.7-.52+.30*x,m=n*.46+f*.34+g*.20,hole=smoothstep(age-.10,age+.02,m);
  float T=b*(.24+.66*vein+1.0*lip+.85*tip)*smoothstep(0.,.10,x)*smoothstep(1.,.95,x)*hole*thick*col.a;if(T<.004)discard;
  return PUT(T,.04+.80*lip*(.4+f)+1.0*tip*(.3+f)+1.2*smoothstep(age+.14,age,m),li*(1.-.55*x)*b,1.0);}`;
/** 花。list は {a まわりの角, L 長さ, W 幅, id} の並び。shape(t, 花びら, frame) は {root [h, r], th0 根元の向き, th1 先の向き(軸の先からの角), L, W, twist, al} か null */
function bloom(s, {list, pose, shape, frag, u, blend, into}) {
  const NS = 14, NV = 6, V = (NS + 1) * (NV + 1), N = list.length, made = {};
  const LG = norm([-.55, .30, .80]);
  const make = side => { const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(N * V * 3), 3), Q = new THREE.BufferAttribute(new Float32Array(N * V * 2), 2), K = new THREE.BufferAttribute(new Float32Array(N * V * 4), 4), ix = [];
    for (const a of [P, Q, K]) a.setUsage(THREE.DynamicDrawUsage); for (let n = 0; n < N; n++) for (let i = 0; i < NS; i++) for (let j = 0; j < NV; j++) { const a = n * V + i * (NV + 1) + j, b = a + NV + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    g.setAttribute('position', P); g.setAttribute('aUv', Q); g.setAttribute('aC', K); g.setIndex(ix); const m = s.material(frag, {...u}, 'ribbon', blend), mesh = into ? new THREE.Mesh(g, m) : s.put(g, m, 'floor'); if (into) { mesh.frustumCulled = false; into[side].scene.add(mesh); } return {side, P, Q, K, g, mesh, u: s.bind(m)}; };
  let ribs = []; const draw = t => { const f = pose(t), T = []; let any = false;
    for (const o of list) { const q = shape(t, o, f); if (!q) continue; any = true; const {root: [h0, r0], th0, th1, L, W: wd, twist = 0, al = 1, prof} = q, pts = []; let h = h0, r = r0; const a0 = o.a + (q.spin ?? 0);
      for (let i = 0; i <= NS; i++) { const x = i / NS, th = mix(th0, th1, smooth(x)), a = a0 + twist * x; if (i) { h += cos(th) * L / NS; r += sin(th) * L / NS; }
        const w = prof ? wd * prof(x) : wd * 1.62 * x ** .55 * (1 - x) ** .62 + .02 * (1 - x), nh = sin(th), nr = -cos(th), row = [];
        for (let j = 0; j <= NV; j++) { const v = j / NV * 2 - 1, cup = v * v * w * .42, hh = h + nh * cup, rr = r + nr * cup, tw = v * w, R = hypot(rr, tw), A = a + atan2(tw, max(.001, rr)); row.push(f.pt(hh, R, A)); }
        const rad = [0, 1, 2].map(i => cos(a) * f.e2[i] + sin(a) * f.e3[i]), tan = [0, 1, 2].map(i => -sin(a) * f.e2[i] + cos(a) * f.e3[i]), nn = [0, 1, 2].map(i => f.d[i] * nh + rad[i] * nr), sg = dot3(nn, VIEW) > 0 ? 1 : -1, li = k => clamp(dot3(norm([0, 1, 2].map(i => nn[i] * sg + k * .55 * tan[i])), LG) * .62 + .38);
        pts.push({row, l: [li(1), li(-1)], x}); }
      T.push({o, pts, al, z: pts[9].row[NV / 2][2]}); }
    ribs = T;
    for (const m of Object.values(made)) { m.mesh.visible = any; if (!any) continue; const L = T.filter(q => m.side === 'back' ? q.z <= 0 : q.z > 0).sort((a, b) => a.z - b.z); let k = 0;
      for (const {o, pts, al} of L) for (const {row, l, x} of pts) row.forEach(([px, py], j) => { m.P.setXYZ(k, px, py, 0); m.Q.setXY(k, x, j / NV * 2 - 1); m.K.setXYZW(k, l[0], l[1], o.id, al); k++; });
      m.g.setDrawRange(0, L.length * NS * NV * 6); m.P.needsUpdate = m.Q.needsUpdate = m.K.needsUpdate = true; } };
  s.tick(draw);
  return {draw, get ribs() { return ribs; }, put: side => made[side] = make(side), set: (k, v) => { for (const m of Object.values(made)) m.u[k] = v; }};
}
const BLADE = `float sq3(float x){return x*x;}
vec4 fx(vec2 p){float l=(p.x*.5+.5)/ln,z=floor(t*20.);if(l>1.12)discard;
  float n=noise(vec2(l*7.-t*13.,z*2.7)),y=p.y+(n-.5)*.03*smoothstep(.02,.35,l),w=.185*smoothstep(-.05,.20,l)*pow(max(1.-l,0.),.86)+.004,q=abs(y)/w;
  float aw=fwidth(q)+.03,body=smoothstep(1.+aw,1.-aw,q)*step(l,1.),st=smoothstep(.35,.72,noise(vec2(l*3.5-t*15.,y*34.))),core=smoothstep(1.,.62,q);
  vec3 c=mix(vec3(1.,.70,.18)*1.3,vec3(1.,1.,.97)*(2.5+1.6*st),core)*body;
  float d=max(q-1.,0.)*w,ga=smoothstep(1.12,.35,l)*smoothstep(-.02,.2,l)*(1.-body),gl=exp(-d*7.);c+=(exp(-d*26.)*vec3(1.,.60,.14)*.95+exp(-d*7.5)*vec3(.03,.48,1.)*.80)*ga;
  float ed=smoothstep(1.,.72,abs(p.y));return vec4(c*k*ed,clamp(body*.95+gl*ga*.30,0.,1.)*min(k,1.)*ed);}`;
const WIND = `vec4 fx(vec2 p){float x=p.x,y=p.y,id=col.r*41.;
  float n=noise(vec2(x*2.2+id,y*1.2+id*.7)),f=noise(vec2(x*3.4+id*2.,y*3.6+id)),g=noise(vec2(x*6.+id,y*8.+id*3.)),q=abs(y)+(n-.5)*.75;
  float ed=smoothstep(1.,.12,q),en=smoothstep(0.,.45,x)*smoothstep(1.,.78,x),st=smoothstep(.30,.78,f*.66+g*.34),b=ed*en*(.10+.95*st*st);
  vec3 c=mix(mix(deep*1.5,mid*.9,.25+.75*st),core,smoothstep(.55,1.,st)*.75);return vec4(c*b*col.g,b*col.b)*col.a;}`;
const COMET = `vec4 fx(vec2 p){float x=p.x,w=pow(x,1.1)*pow(max(1.-x,0.),.32)*1.75,e=abs(p.y)/max(w,.03);if(e>1.)discard;float b=1.-e*e;return vec4((col.rgb*b*(.35+.75*x)+vec3(1.)*smoothstep(.62,.0,e)*x*x*.95)*col.a,b*min(col.a,1.)*.55);}`;
/** 筋の道。q 0(外で生まれる)→1(結晶) */
const pull = (o, tau) => { const q = clamp((tau - o.T) / o.life), r = o.r0 * (1 - q ** o.p) + .03, a = o.a0 - (turned(tau) - turned(o.T)) * (1 + .35 * q) - .9 * q; return [cos(a) * r, sin(a) * r, mix(o.z0, ZC, q ** (o.zp ?? 1.6)), q]; };
/** 道の尾を、手前と奥に分けて帯にする。o.tr は尾の秒。put(帯, 点の並び, 奥行きの並び, q の並び) */
function trail(o, t, n, put, arc = 2.5) {
  const e = (t - o.T) / o.life; if (e <= 0 || t > o.T + o.life + o.tr) return; const p = [], y = [], q = [], hd = min(t, o.T + o.life), tl = max(o.T, t - min(o.tr, arc / omega(t))); if (hd - tl < .003) return;
  for (let i = 0; i <= n; i++) { const c = pull(o, mix(tl, hd, i / n)); p.push(at3(c[0], c[1], c[2])); y.push(c[1]); q.push(c[3]); } put(e, p, y, q);
}
const GRAB = 1.70, SW0 = 1.965, SW1 = 2.105, OFF = 2.90, AU = 7.5, AV = 9.5, HAND = [AU + .12, AV - .02, .62], DEG = PI / 180;
/** 振りの角(度)。左の奥から、手前を通って、右の奥へ。ためて、はじけて、流れて止まる */
const swing = t => { const x = seg(t, SW0, SW1), e = x ** 2.3 / (x ** 2.3 + (1 - x) ** 1.7); return 226 + 14 * smooth(seg(t, 1.86, SW0)) - 268 * e - 16 * (1 - exp(-max(0, t - SW1 + .02) * 9)); };
const GO0 = 2.50, RING = 2.80, goneAt = t => seg(t, GO0, 2.84) ** 1.25;
const spear = t => {
  const q = t - HIT, st = {c: [OU, OV, 2.28 + (q > 0 ? -.13 * exp(-q * 9) * cos(q * 30) + .05 * sin(q * 7) * min(1, q * 4) : 0)], d: norm([.05 * sin(t * 6.3) * min(1, max(q, 0) * 4), .03 * sin(t * 4.7), 1]), k: 1};
  if (t < GRAB) return frame(st);
  const f = smooth(seg(t, GRAB, 1.885)), ph = swing(t) * DEG, el = mix(.62, .10, smooth(seg(t, 1.90, SW0 + .05))) + .34 * smooth(seg(t, SW1 - .01, 2.32)), k = mix(1, .80, f), dh = [cos(ph) * cos(el), sin(ph) * cos(el), sin(el)], c1 = [0, 1, 2].map(i => HAND[i] + dh[i] * .78);
  const hop = sin(PI * f), d = norm([0, 1, 2].map(i => mix(st.d[i], dh[i], f ** 1.3) + (i === 2 ? .15 * hop : 0))), c = [0, 1, 2].map(i => mix(st.c[i], c1[i], f) + (i === 2 ? .55 * hop : 0));
  return frame({c, d, k});
};
function build(s) {
  FOOT = ground(OU, OV);        // 撃つたびに決め直す
  const {A, B, C, D} = s.actor; A.cell(7.5, 9.5); B.cell(4.0, 11.5); C.cell(13.5, 6.0); D.cell(14.0, 10.5);
  gather(s, {at: [FOOT[0], FOOT[1] - 300], T: HIT + .02, dur: .55, r: 560, n: 620, swirl: 2.8, pal: PAL.海, pal2: PAL.青白, k: 1.25, w: 1.4, seed: 21});   // 当たりの直前まで、水が加速して吸い込まれる
  const O = [OU, OV], [fx, fy] = FOOT, y1 = fy - LEN / 2 - 10, GEM = at3(0, 0, ZC), face = waterFace(s, PAL.海);
  const shade = s.decal({cell: O, size: 9, layer: 'floor', u: {k: 0}, frag: `vec4 fx(vec2 p){float r=length(p)+(fbm(p*2.4+3.)-.5)*.4,d=smoothstep(1.,.15,r);return vec4(vec3(.0,.005,.018)*d*k,d*k);}`});
  sigil(s, {cell: O, size: 5.2, emblem: '嵐芯', T0: 0, HIT, T1: 2.5, pal1: PAL.金, pal2: PAL.海, spin: -1, whirl: 24, gather: .25, seed: 3});
  swirl(s, face, {cell: O, R: 2.2, state: t => t < .02 || t > HIT + .26 ? null : {ext: mix(.2, .95, easeOut(seg(t, .02, .3))) + .85 * seg(t, .3, HIT) ** 2, amt: smooth(seg(t, .02, .12)), turn: turned(t) * .9 + 3 * t, spd: omega(t) * .9 + 3, inn: .3 * t + .06 * turned(t), ero: 1.5 * smooth(seg(t, HIT, HIT + .24)), fo: 1.1, li: .2 + .5 * seg(t, .7, HIT) ** 2}});
  const rb = rng(41), BOLT = [.44, .62, .77, .89, .985, 1.06, 1.12, 1.17, 1.21, 1.245, 1.275, 1.30, 1.32].map((T, i) => ({T, a: 2.2 + i * 2.4 + rb() * .8, L: .15 - .004 * i, w: 3.6 + .3 * i, sd: 100 + i * 13}));
  const boltAt = o => t => turned(t) - turned(o.T);
  const cloud = storm(s, t => { if (t < .16 || t >= HIT) return null; const g = smooth(seg(t, .16, .60)), x = seg(t, .80, HIT), R = ringR(t);
    const F = BOLT.filter(o => t >= o.T && t < o.T + .22).slice(-4).map(o => { const a = o.a - boltAt(o)(t), q = t - o.T; return [cos(a) * R * .8, sin(a) * R * .8, ringZ(t) + .1, (.9 + .07 * o.w) * min(1, .4 + q * 40) * exp(-q * 12)]; });
    return {ph: turned(t), sh: 1.3 + 1.5 * seg(t, .3, HIT), sm: min(omega(t) / 230, .085), R, tube: mix(.26, .60, g) * mix(1, .60, x * x), Zr: ringZ(t), Zc: ZC, den: mix(.45, 1, g), hot: .12 + 1.25 * seg(t, .4, HIT) ** 2.2, key: 1.35, ero: .95 * (1 - g) + .10 * x, gl: 1.5 * x ** 2.2, thin: smooth(seg(t, .75, 1.2)), ext: 1.5 * smooth(seg(t, .85, 1.25)), eye: mix(.62, .22, seg(t, .7, HIT) ** 1.4), win: 1.5 * (1 - smooth(seg(t, .74, 1.02))), F}; });
  cloud.back();
  const penB = pen(s);
  face.place('back', .70);
  const wr = rng(91), many = (n, f) => Array.from({length: n}, (_, i) => { const u = (i + wr()) / n; return {u, a0: wr() * TAU, id: wr(), g: .6 + .6 * wr(), ...f(u, i)}; });
  const wind = many(46, u => { const T = .10 + .98 * u ** .8; return {T, life: min(HIT - T, mix(.75, .28, u) * (.8 + .4 * wr())), r0: (2.3 + wr() * 1.2) * mix(1.04, .50, u ** 2), z0: .5 + wr() * 1.5, p: mix(2.2 + wr() * 1.6, 1.4, u ** 3), zp: 2.2, w: 46 + wr() * 74, tr: .13 + wr() * .07}; });
  const tide = many(54, u => { const T = .50 + .70 * u ** .62, life = min(HIT + .002 - T, mix(.75, .24, u) * (.85 + .3 * wr())); return {T, life, r0: .55 + wr() * 1.15, z0: .02 + wr() * .2, p: 1.3 + wr() * .9, zp: 1.9, w: 18 + wr() ** 2 * 34, tr: .055 + wr() * .035}; });
  const drip = many(340, (u, i) => { const T = .16 + 1.12 * u ** .8, k = i % 6 === 2; return {T, life: min(HIT - T, mix(.6, .20, u) * (.7 + .6 * wr())), r0: (1.5 + wr() * 2.0) * mix(1.05, .48, u ** 2), z0: wr() * wr() * 2.2, p: 1.5 + wr() * 1.6, w: 2.6 + wr() ** 3 * 5.5, tr: .026 + wr() * .026, c: k ? [1, .74, .28] : wr() < .5 ? PAL.海.mid : [.42, .90, 1]}; });
  const wU = {core: PAL.海.core, mid: PAL.海.mid, deep: PAL.海.deep}, band = (frag, u, m) => s.ribbon({max: m, frag, u, layer: 'floor', min: 1.6}), at_ = (a, x) => a[min(a.length - 1, floor(x * (a.length - 1) + .5))];
  const windB = band(WIND, wU, 1600), dripB = band(COMET, {}, 4200);
  const tideB = s.ribbon({max: 1600, frag: STRAND, into: face.back.scene, blend: s.blend.ADD}), tideF = s.ribbon({max: 1600, frag: STRAND, into: face.front.scene, blend: s.blend.ADD});
  const drawTide = t => { const back = [], front = []; if (t < HIT) for (const o of tide) trail(o, t, 26, (e, p, y, q) => { const w = x => o.w * (1 - .55 * at_(q, x)) * (.30 + .70 * x) * 2, c = g => x => [o.id, o.g * 1.5 * smooth(seg(g * at_(y, x), -.10, .10)) * min(1, e * 5), .35, .95]; if (y.some(v => v < .1)) back.push({p, w, c: c(-1)}); if (y.some(v => v > -.1)) front.push({p, w, c: c(1)}); }); tideB.draw(back); tideF.draw(front); };
  s.tick(drawTide); face.subs.push(drawTide);
  const sway = t => .016 * sin(t * 5.1) * smooth(seg(t, .4, .7)), shiver = t => 3.4 * seg(t, .55, HIT) ** 2.2, own = [];
  const keep = Object.create(s, {quad: {value: o => { const q = s.quad(o); own.push(q.mesh); return q; }}, particles: {value: (...a) => { const q = s.particles(...a); own.push(q.mesh); return q; }}});
  const fig = figure(keep, {name: '銛', at: t => [fx + shiver(t) * sin(t * 211), mix(fy + LEN * .55, y1, easeOut(seg(t, .05, .36))) + shiver(t) * .6 * sin(t * 173)], dive: fy + 4, rot: t => -PI / 2 + sway(t), size: LEN, T0: .03, HIT: .44, T1: 4.2, pal1: PAL.海, pal2: PAL.金, how: '霧散', layer: 'floor', shadow: 0, seed: 2});
  s.tick(t => { if (t >= HIT) for (const m of own) m.visible = false; });
  const petals = Array.from({length: 13}, (_, i) => ({a: i < 7 ? i / 7 * TAU + .22 : (i - 7 + .5) / 6 * TAU + .1, big: i < 7, L: i < 7 ? 1.62 : 1.10, W: i < 7 ? .285 : .20, id: (i * .377) % 1, dl: i < 7 ? 0 : .025}));
  const heat = t => { const q = t - HIT; return {hot: 1.5 * exp(-q * 5) + .25 + .9 * env(t, 1.84, 1.95, 2.02, 2.2), flash: .78 * exp(-q * 28), vol: 1 + .8 * exp(-q * 3), gone: goneAt(t)}; }, fade = t => 1 - smooth(seg(t, GO0, GO0 + .20));
  const opened = (t, o) => { const q = t - HIT + .018 - o.dl; return q <= 0 ? 0 : 1 - exp(-q * 23) * cos(q * 27); };
  const flower = bloom(s, {list: petals, pose: spear, frag: PETAL, u: {D1: PAL.海.deep, M1: PAL.海.mid, C1: PAL.海.core, D2: PAL.金.deep, M2: PAL.金.mid, C2: PAL.金.core, hot: 0, flash: 0, vol: 1, gone: 0},
    shape: (t, o) => { if (t < HIT || t > OFF) return null; const k = opened(t, o), br = .035 * sin(t * 13 + o.id * 9); return {root: [o.big ? 1.10 : 1.02, .15], th0: mix(2.72, 1.72, k) + br, th1: mix(2.80, o.big ? .88 : 1.12, k) + br * 2, L: o.L * mix(.9, 1, min(1, k)), W: o.W * mix(.7, 1, min(1, k)), twist: .22 * k}; }});
  const whirl = s.quad({at: GEM, size: [1560, 1100], layer: 'floor', u: {q: 0, k: 0, m: PAL.海.mid, d: PAL.海.deep, c: PAL.海.core}, frag: `vec4 fx(vec2 p){vec2 o=p*vec2(780.,-550.),g=vec2(67.1*o.x+23.3*o.y,100.2*o.y-11.8*o.x)/6998.;float r=length(g),F=3.65*(1.-exp(-(q+.03)*17.))+.25;if(r>F+.4)discard;
    float s=atan(g.y,g.x)-1.75*log(r+.12)+9.*(1.-exp(-q*7.)),ph=1.6*log(r+.2)-q*5.;vec2 e=vec2(cos(s),sin(s));float n1=noise(e*1.7+vec2(ph*.5,3.)),n2=noise(e*4.3+vec2(ph,7.)),n3=noise(e*11.+vec2(ph*2.,1.)),n4=noise(e*27.+vec2(ph*4.,5.));
    float a=smoothstep(.34,.72,n1*.50+n2*.34+n3*.16),f=smoothstep(.36,.80,n3*.55+n4*.45),ed=smoothstep(F,F*.66,r+(n2-.5)*1.1),tr=smoothstep(q*3.4-.42,q*3.4-.05,n2*.5+n3*.5),lead=smoothstep(F*.35,F*.86,r);
    float b=ed*tr*(a*(.50+.75*f)*(.45+.70*lead)+.16*lead+.85*exp(-r*r/(.45+q*3.)));vec3 h=mix(mix(d*1.6,m,smoothstep(.05,.45,b)),c,smoothstep(.42,.95,b));h=mix(h,vec3(1.,.72,.26)*1.2,smoothstep(.62,.80,n1*.5+n3*.5)*lead*.8);
    return vec4(h*b*k,clamp(b*k*.42,0.,.75));}`});
  s.tick(t => { const q = t - HIT; whirl.on = q >= 0 && q < .42; whirl.u.q = max(0, q) + .012; whirl.u.k = 3.4 * exp(-q * 8) + .45 * exp(-q * 2); });
  flower.put('back');
  spearCore(s, fig.art, spear, t => t < HIT || t > OFF ? null : {...heat(t), sheen: ((t - HIT - .10) * 1.9) % 2.3 - 1.15, shine: 1.2, spread: t > GRAB ? 1 / 60 : 0});
  flower.put('front');
  s.tick(t => { if (t < HIT) return; const h = heat(t); h.gone = min(1, h.gone * 1.7); for (const k of ['hot', 'flash', 'vol', 'gone']) flower.set(k, h[k]); });
  face.place('front', 1);
  cloud.front();
  const windF = band(WIND, wU, 1600), dripF = band(COMET, {}, 4200);
  s.tick(t => { const wb = [], wf = [], db = [], df = []; if (t < HIT) {
      const clear = (p, x) => { const c = at_(p, x), d = max(abs(c[0] - fx) / 105, abs(c[1] - (fy - 330)) / 150); return mix(mix(.12, .5, seg(t, 1.1, HIT)), 1, smooth(seg(d, .7, 1.25))); };
      for (const o of wind) trail(o, t, 26, (e, p, y, q) => { const w = x => o.w * (1 - .55 * at_(q, x)), c = g => x => [o.id, o.g * (.5 + .9 * at_(q, x)) * (.42 + 1.0 * seg(t, .85, HIT)), .30, smooth(seg(g * at_(y, x), -.12, .12)) * min(1, e * 4) * (g > 0 ? clear(p, x) : 1)]; if (y.some(v => v < .12)) wb.push({p, w, c: c(-1)}); if (y.some(v => v > -.12)) wf.push({p, w, c: c(1)}); });
      for (const o of drip) trail(o, t, 9, (e, p, y, q) => { const v = y[y.length - 1] > 0; (v ? df : db).push({p, w: o.w * (1.15 - .4 * q[q.length - 1]) * 2, c: [...o.c, o.g * min(1, e * 7) * (.7 + .8 * q[q.length - 1]) * (v ? .4 + .6 * clear(p, .8) : 1)]}); }, 1.0 - .45 * seg(t, 1.05, 1.3)); }
    windB.draw(wb); windF.draw(wf); dripB.draw(db); dripF.draw(df); });
  const penF = pen(s);
  s.tick(t => { const back = [], front = []; if (t < HIT) for (const o of BOLT) { const q = t - o.T; if (q < 0 || q > o.L) continue; const v = floor(q * 60 / 3), R = ringR(t) * 1.02, Z = ringZ(t), a = o.a - boltAt(o)(t) * .6, k = min(1, .5 + q * 30) * (1 - (q / o.L) ** 2.2), hd = min(1, .45 + q * 34);
      const road = x => { const r = R * (1 - x) ** .8 + .03, b = a - 1.5 * x; return at3(cos(b) * r, sin(b) * r, mix(Z + .15, ZC, x ** 1.4)); }, list = sin(a - .5) > 0 ? front : back;
      const sm = clamp(R / 1.1, .22, 1), P = jag(road, o.sd + v * 7, (24 + 4 * o.w) * sm); list.push({p: P.slice(0, max(2, ceil(P.length * hd))), h: x => o.w * (.45 + .55 * sm) * (.55 + .5 * x) * (hd < 1 ? 1 - .9 * x ** 3 : 1), I: x => k * (.85 + .4 * x)});
      list.push({p: jag(x => road(x * hd), o.sd + v * 7 + 3, 46 * sm), h: 1.1, I: .8 * k, k: 1});
      for (let j = 0; j < 5; j++) { const r = rng(o.sd * 3 + v * 11 + j), i = floor((.08 + .16 * j + .08 * r()) * P.length), c = P[i], th = r() * TAU, l = 40 + 90 * r(); list.push({p: zig(o.sd + v * 5 + j, c, [c[0] + cos(th) * l, c[1] + sin(th) * l * .7], .2, 4), h: x => (o.w * .34 + .5) * (1 - x), I: x => .85 * k * (1 - .6 * x), k: j % 3 === 2 ? 1 : 0}); }
      const ring = x => { const b = a + 1.9 * x, r = R * (1 + .05 * sin(x * 9)); return at3(cos(b) * r, sin(b) * r, Z + .22); }; list.push({p: jag(ring, o.sd + v * 7 + 5, 22 * sm), h: x => (o.w * .55 * sm) * (1 - x) + .4, I: x => k * (1 - .7 * x)}); }
    penB.draw(back); penF.draw(front); });
  for (const sg of [1, -1]) s.particles(sg > 0 ? 420 : 200, 61 + sg, r => { const T = .30 + r() * .72, a0 = sg * (.08 + r() * 2.98), rr = .62 + .85 * r(), l = .10 + .05 * r(), z = 2.4 + r() ** 3 * 2.4, b = .4 + .6 * r(); return t => { const q = (t - T) / l; if (q < 0 || q > 1) return null; const R = ringR(T) * rr, w = omega(T), [x, y] = at3(cos(a0) * R, sin(a0) * R, (ringZ(T) - .15) * (1 - q)), sl = clamp(w * .035, .1, .55) * (sin(a0) > 0 ? 1 : -1); return {x: x + sl * 80 * (q - 1), y, size: 28 + 22 * b, wide: z, spin: PI / 2 - sl, color: PAL.海.mid.map((v, i) => mix(v, PAL.海.core[i], .5)), gain: .9 * b * min(1, q * 6) * (1 - .6 * seg(T, .8, 1.02)), cover: .3}; }; },
    {layer: 'floor', frag: `vec4 fx(vec2 p){float x=p.x*.5+.5,w=pow(x,.7)*pow(max(1.-x,0.),.16)*1.35,e=abs(p.y)/max(w,.02);if(e>1.)return vec4(0.);float b=(1.-e*e)*(.12+.88*x);return vec4(mix(col,vec3(1.),smoothstep(.5,1.,x)*.5)*b*gain,b*cover);}`});
  const COIL = Array.from({length: 5}, (_, i) => ({i, a: i * 2.09 + .4, dl: i * .012, w: [36, 34, 30, 20, 18][i], r: [.25, .27, .25, .36, .38][i], n: [2.3, 2.1, 2.5, 1.8, 2.0][i], g: [2.2, 2.1, 2.0, 1.2, 1.1][i]}));
  const coilB = s.ribbon({max: 700, frag: STRAND, into: face.back.scene, blend: s.blend.ADD}), coilF = s.ribbon({max: 700, frag: STRAND, into: face.front.scene, blend: s.blend.ADD});
  const drawCoil = t => { const back = [], front = []; if (t >= HIT && t < OFF) { const f = spear(t), out = 1 - goneAt(t);
      for (const o of COIL) { const q = t - HIT - o.dl; if (q <= 0) continue; const hd = 1 - (1 - min(1, q / .15)) ** 1.7, thin = mix(1, .62, smooth(seg(q, .25, .8))) * out, N = 46, p = [], y = [], spin = 16 * q + 20 * (1 - exp(-q * 4)) / 4 * 1.6; if (thin < .03) continue;
        for (let i = 0; i <= N; i++) { const x = i / N * hd, h = mix(-2.02, .98, x), r = o.r * (1 + .28 * sin(x * 11 - t * 17 + o.i * 2)) * mix(1.5, 1, min(1, x * 5)) * (1 + .7 * smooth(seg(x, .84, 1))), c = f.pt(h, r, o.a - o.n * TAU * x * .9 + spin); p.push(c); y.push(c[2]); }
        const w = x => o.w * thin * (.55 + .45 * sin(x * 15 - t * 19 + o.i)) * f.k + 5 * thin, c = g => x => [(o.i * .31) % 1, o.g * smooth(seg(g * at_(y, x), -.05, .05)) * min(1, thin * 1.4), .30 + .5 * exp(-q * 3), .98];
        back.push({p, w, c: c(-1)}); front.push({p, w, c: c(1)}); } } coilB.draw(back); coilF.draw(front); };
  s.tick(drawCoil); face.subs.push(drawCoil);
  const slip = band(WIND, wU, 260);
  s.tick(t => { const l = [], al = env(t, GRAB + .02, GRAB + .07, 1.84, 1.95); if (al > .01) [-1.8, -1.0, -.2, .6, 1.3, 2.1, 2.9].forEach((h, i) => { const p = []; for (let j = 0; j <= 20; j++) { const c = spear(max(GRAB, t - .15 * (1 - j / 20))).pt(h, 0, 0); p.push([c[0], c[1]]); } if (hypot(p[20][0] - p[0][0], p[20][1] - p[0][1]) > 6) l.push({p, w: x => [62, 54, 50, 70, 84, 58, 40][i] * (.35 + .65 * x), c: [.13 * i + .07, 1.5, .25, al * .9]}); }); slip.draw(l); });
  const blade = s.quad({size: 10, layer: 'floor', frag: BLADE, u: {k: 0, ln: 1}}), penZ = pen(s, 900);
  s.tick(t => { const q = t - HIT, z = []; blade.on = q > .008 && t < OFF - .1; if (!blade.on) { penZ.draw(z); return; } const f = spear(t), held = smooth(seg(t, GRAB, 1.94)), sq = max(.34, f.len / LEN / f.k), L = mix(262, 330, held) * f.k * sq, b = f.pt(mix(1.42, 1.50, held), 0, 0), c = cos(f.rot), v = sin(f.rot), ln = min(1, q / .05) * (.84 + .16 * exp(-q * 6) + .035 * sin(t * 41)) * fade(t), Wd = 34 * f.k;
    blade.set(b[0] + c * L / 2, b[1] + v * L / 2, L, 200 * f.k, f.rot); blade.u.ln = max(.02, ln); blade.u.k = (.95 + 1.1 * exp(-q * 8) + .6 * env(t, 1.88, 1.98, 2.06, 2.2)) * fade(t);
    const vv = floor(t * 20), on = fade(t), P = (x, o) => [b[0] + c * L * x * ln - v * o, b[1] + v * L * x * ln + c * o];
    for (let k = 0; k < 3; k++) { const sd = k === 0 ? 1 : k === 1 ? -1 : 0, ph = vv * 2.4; z.push({p: jag(x => P(.01 + 1.05 * x, (sd ? sd * (.62 + .10 * sin(x * 9 + ph)) : .75 * sin(x * 7.5 + ph)) * Wd * (1 - x) ** .80), 800 + k * 31 + vv * 7, 12 * (1 - .3 * k), 22), h: x => [1.9, 1.6, 1.1][k] * (1 - .8 * x) + .2, I: x => on * [.95, .9, .8][k] * (1 - .3 * x), k: k === 2 ? 1 : 0}); }
    for (let k = 0; k < 5; k++) { const r = rng(840 + k * 13 + vv * 5), x = .05 + .7 * r(), sd = r() < .5 ? -1 : 1, a = P(x, sd * Wd * .5), l = (34 + 74 * r()) * f.k, e = P(x + l * (.4 + .5 * r()) / L / max(ln, .2), sd * (Wd * .5 + l * .75)); z.push({p: zig(860 + k * 17 + vv * 3, a, e, .22, 4), h: x => 1.9 * (1 - x) + .3, I: x => on * (1 - .7 * x), k: k % 3 === 1 ? 1 : 0}); }
    penZ.draw(z); });
  const gem = s.quad({at: GEM, size: 700, layer: 'floor', u: {k: 0, g: 0, tw: 0, m: PAL.海.mid, c: PAL.青白.core}, frag: `vec4 fx(vec2 p){float r=length(p);if(r>1.)discard;float a=atan(p.y,p.x)-1.9*log(r+.03)-tw;vec2 d=vec2(cos(a),sin(a));float n=noise(d*2.6+3.),f=noise(d*8.+7.),h=noise(d*21.),s=r/g;
    float w=exp(-s*s*1.6),fil=.10+1.1*n*n+1.4*pow(f*h*1.9,1.6);vec3 o=(mix(m,c,clamp(1.25-s*1.1,0.,1.))*w*fil*1.6+c*exp(-s*s*13.)*1.7)*k;return vec4(o*smoothstep(1.,.8,r),clamp(w*fil*k*.35,0.,.6));}`});
  s.tick(t => { const x = seg(t, .35, HIT); gem.on = t > .35 && t < HIT; gem.u.k = .30 * smooth(seg(t, .35, .6)) + 1.0 * x ** 3; gem.u.g = mix(.09, .24, x ** 2.2); gem.u.tw = -turned(t) * 1.3; });
  const petal2 = Array.from({length: 17}, (_, i) => { const big = i < 9; return {a: big ? i / 9 * TAU + .3 + .10 * ((i * 7) % 5 - 2) : (i - 9) / 8 * TAU + .1 * ((i * 3) % 5 - 2), id: (i * .377 + .05) % 1, big, dl: big ? (i * 3 % 4) * .007 : .012 + (i % 3) * .008, L: (big ? 2.75 : 2.15) * (.86 + .07 * ((i * 5) % 5)), W: big ? .66 : .52}; });
  const curl = (t, o) => { const q = t - HIT - o.dl; if (q <= .003 || q > .60) return null; const e = blast(q + .012, 21), g = max(0, q - .10), spin = -1.5 * blast(q, 5) - .5 * q, near = cos(o.a + spin + .5 * e - 1.342); return {root: [o.big ? .74 : .92, .13], th0: mix(.12, o.big ? 1.12 : .72, e) + .5 * g, th1: mix(.05, o.big ? 1.72 : 1.16, e) + 1.9 * g, L: o.L * (.22 + .78 * e) * (1 + .35 * g), W: o.W * (.35 + .65 * e), twist: .85 * e, spin, al: min(1, .5 + q * 30) * (1 - .62 * smooth(seg(near, .55, .95)))}; };
  const sea = bloom(s, {list: petal2, pose: () => spear(HIT), frag: SHEET, blend: s.blend.ADD, into: face, u: {q: 0, thick: 1, li: 0}, shape: curl}); sea.put('back'); sea.put('front'); face.subs.push(sea.draw);
  s.tick(t => { const q = max(0, t - HIT); sea.set('q', q); sea.set('thick', 2.3 * (1 - .5 * seg(q, .2, .55))); sea.set('li', 1.5 * exp(-q * 11)); });
  const penS = pen(s, 1600);
  s.tick(t => { const z = [], q = t - HIT; if (q > .01 && q < .40) { const v = floor(t * 20), al = 1 - smooth(seg(q, .16, .40)); for (const {o, pts} of sea.ribs) { if (!o.big) continue; const n = pts.length - 1, w = o.big ? 1 : .7, path = x => { const j = x * n, i = min(n - 1, floor(j)), A0 = pts[i].row[3], B0 = pts[i + 1].row[3]; return [mix(A0[0], B0[0], j - i), mix(A0[1], B0[1], j - i)]; }; z.push({p: jag(path, 1000 + floor(o.id * 997) + v * 7, 20, 18), h: x => w * (2.4 * (1 - x) + .7) * seg(x, .05, .3), I: x => al * seg(x, .05, .25) * (1.05 - .4 * x)}); } } penS.draw(z); });
  光.glow(s, {cell: O, T: HIT + .01, r: 5.4, life: 1.1, k: .5, pal: PAL.青白, pal2: PAL.海, seed: 5});
  const gust = s.decal({cell: O, size: 8.4, layer: 'floor', u: {q: 0, k: 0, m: PAL.海.mid, d: PAL.海.deep, c: PAL.海.core}, frag: `vec4 fx(vec2 p){float r=length(p)*4.2,F=3.5*(1.-exp(-(q+.02)*11.))+.2;if(r>F+.4)discard;
    float s=atan(-p.y,p.x)-1.35*log(r+.15)+7.*(1.-exp(-q*6.)),ph=1.8*log(r+.2)-q*5.;vec2 e=vec2(cos(s),sin(s));float n1=noise(e*2.3+vec2(ph*.6,9.)),n2=noise(e*6.+vec2(ph,2.)),n3=noise(e*15.+vec2(ph*2.4,6.)),n4=noise(e*34.+vec2(ph*4.,8.));
    float a=smoothstep(.36,.74,n1*.46+n2*.34+n3*.20),f=smoothstep(.38,.78,n3*.5+n4*.5),ed=smoothstep(F,F*.80,r+(n2-.5)*.7),rim=ed*smoothstep(F*.62,F*.93,r+(n3-.5)*.4),tr=smoothstep(q*2.6-.40,q*2.6-.05,n2*.45+n3*.55);
    float b=tr*(ed*a*(.25+.85*f)*(.5+.5*smoothstep(0.,F,r))+rim*(.25+.8*f));vec3 h=mix(mix(d*1.4,m,smoothstep(.05,.5,b)),c,smoothstep(.55,1.1,b));return vec4(h*b*k,clamp(b*k*.55,0.,.85));}`});
  s.tick(t => { const q = t - HIT; gust.on = q >= 0 && q < .5; gust.u.q = max(0, q); gust.u.k = 1.9 * exp(-q * 5); });
  const crownP = Array.from({length: 17}, (_, i) => ({a: i / 17 * TAU + .05 * ((i * 7) % 5 - 2), id: (i * .613 + .2) % 1, big: true, dl: .012 + (i * 5 % 4) * .010, L: 1.05 + .16 * ((i * 3) % 4), W: 1})), wall = x => .80 * (1 - x ** 2.4) ** .55 + .02;
  const lap = (t, o) => { const q = t - HIT - o.dl; if (q <= .003 || q > .66) return null; const e = blast(q, 6.2), g = max(0, q - .16); return {root: [-2.26, .22 + 2.72 * e], th0: mix(.10, .85, e) + 1.1 * g, th1: mix(.35, 1.75, e) + 1.7 * g, L: o.L * (.30 + .70 * min(1, q / .09)) * (1 - .50 * seg(q, .26, .62)), W: .24 + 1.02 * e, twist: .30, spin: -1.9 * blast(q, 4), prof: wall}; };
  const crown = bloom(s, {list: crownP, pose: () => spear(HIT), frag: SHEET, blend: s.blend.ADD, into: face, u: {q: 0, thick: 1, li: 0}, shape: lap}); crown.put('back'); crown.put('front'); face.subs.push(crown.draw);
  s.tick(t => { const q = max(0, t - HIT); crown.set('q', max(0, q * .92 - .02)); crown.set('thick', 2.5 * (1 - .5 * seg(q, .25, .6))); crown.set('li', 1.1 * exp(-q * 9)); });
  s.particles(420, 72, (r, i) => { const o = crownP[floor(r() * 17)], T = HIT + o.dl + .05 + .46 * r() ** 1.3, q0 = lap(T, o), q1 = lap(T + .012, o), sd = (r() * 2 - 1) * .5, z = 2.2 + r() ** 5 * 9, c = i % 7 === 0 ? PAL.金 : PAL.海, g = .8 + .7 * r(), up = .8 + 3.0 * r() ** 1.4, out = .6 + 1.8 * r(), l = .26 + .5 * r(), a = o.a + (q0?.spin ?? 0) + sd / 2, R = (q0?.root[1] ?? 1) + .5 * r(), vr = clamp(((q1?.root[1] ?? 1) - (q0?.root[1] ?? 1)) / .012, 0, 9) * .7 + out;
    return t => { const q = t - T; if (q <= 0 || q > l) return null; const e = (1 - exp(-q * 3)) / 3, h = .35 + up * e - 5.5 * q * q; if (h < 0) return null; const [x, y] = at3(cos(a) * (R + vr * e) + sin(a) * 1.8 * e, sin(a) * (R + vr * e) - cos(a) * 1.8 * e, h), j = q / l; return {x, y, size: z * 1.3, wide: z, stretch: 1.15, color: mix3(c.core, c.mid, min(1, .2 + j * 1.6)), gain: g * 1.3 * (1 - j * j) * min(1, .3 + q * 30)}; }; }, {layer: 'floor', frag: BEAD});
  雷.crawl(s, {t0: HIT + .02, at: () => FOOT, reach: 3.1, roots: 9, size: 1.1, life: .6, seed: 14}); 雷.burstArcs(s, {t0: HIT + .02, at: GEM, n: 7, reach: 330, size: .95, seed: 15, layer: 'floor'});
  const burn = s.quad({at: GEM, size: 760, layer: 'floor', u: {k: 0, m: PAL.海.mid}, frag: `vec4 fx(vec2 p){float r=length(p*vec2(1.,1.12)),w=exp(-r*r*42.),g=exp(-r*r*10.);return vec4((vec3(1.,.99,.96)*w*2.6+mix(m,vec3(1.),.2)*g*.34)*k*smoothstep(1.,.7,r),clamp(w*k*.8+g*k*.08,0.,.9));}`});
  s.tick(t => { const q = t - HIT; burn.on = q >= 0 && q < .2; burn.u.k = 1.15 * exp(-q * 30); });
  const bend = s.warp({at: GEM, size: [1700, 1150], u: {R: 0, k: 0}, frag: `vec4 fx(vec2 p){vec2 o=p*vec2(850.,575.);float r=length(o*vec2(1.,1.45))/100.,w=exp(-pow((r-R)/.42,2.))*k;return vec4(normalize(o+1e-3)*w,0.,0.);}`});
  s.tick(t => { const q = t - HIT; bend.on = q >= 0 && q < .34; bend.u.R = .4 + 7.4 * (1 - exp(-q * 6)); bend.u.k = 15 * exp(-q * 7); });
  const spot = (o, t, x, v) => { const q = curl(t, o); if (!q) return null; const n = 10; let [h, r] = q.root; for (let i = 1; i <= n; i++) { const th = mix(q.th0, q.th1, smooth(i / n)); h += cos(th) * q.L * x / n; r += sin(th) * q.L * x / n; } const a = o.a + q.spin + q.twist * x + v * q.W * .7 / max(r, .3); return [cos(a) * r, sin(a) * r, 2.28 + h]; };
  s.particles(620, 71, (r, i) => { const o = petal2[floor(r() * petal2.length)], T = HIT + o.dl + .035 + .40 * r() ** 1.5, x = .45 + .57 * r() ** .6, sd = r() * 2 - 1, p0 = spot(o, T, x, sd) ?? [0, 0, 2.3], p1 = spot(o, T + .012, x, sd) ?? p0, vv = p0.map((c, k) => clamp((p1[k] - c) / .012, -11, 11) * (.55 + .5 * r()) + (r() - .5) * 1.6), l = .30 + r() * .55, z = 2.2 + r() ** 5 * 9, c = i % 6 === 0 ? PAL.金 : PAL.海, g = .8 + .7 * r();
    return t => { const q = t - T; if (q <= 0 || q > l) return null; const e = (1 - exp(-q * 3)) / 3, h = p0[2] + vv[2] * e - 5.5 * q * q; if (h < 0) return null; const [X, Y] = at3(p0[0] + vv[0] * e, p0[1] + vv[1] * e, h), j = q / l; return {x: X, y: Y, size: z * 1.3, wide: z, stretch: 1.15, color: mix3(c.core, c.mid, min(1, .2 + j * 1.6)), gain: g * 1.3 * (1 - j * j) * min(1, .3 + q * 30)}; }; }, {layer: 'floor', frag: BEAD});
  const PASS = Array.from({length: 61}, (_, i) => { const a = mix(swing(SW0), swing(SW1) - 6, i / 60); let lo = SW0 - .01, hi = SW1 + .08; for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; swing(m) > a ? lo = m : hi = m; } return {a: a * DEG, T: (lo + hi) / 2}; });
  const MOON = PUTS + `vec4 fx(vec2 p){float x=p.x,v=p.y*.5+.5,q=col.r;float n=noise(vec2(x*7.-q*5.,v*2.2)),f=noise(vec2(x*13.-q*9.,v*8.)),g=noise(vec2(x*30.-q*14.,v*20.));     // v 0内 →1外
    float ed=smoothstep(0.,.55,v+(n-.5)*.55)*smoothstep(1.,.955,v),st=smoothstep(.34,.72,f*.6+g*.4),age=q*1.75-.36+(1.-x)*.36+smoothstep(.36,.58,q)*1.1,m=n*.42+f*.32+g*.26,tear=smoothstep(age-.05,age+.05,m);
    float T=ed*(.26+1.30*st)*tear*col.g;if(T<=.003)discard;return PUT(T,.16+1.3*smoothstep(.80,.97,v)*(.5+f)+.55*smoothstep(age+.09,age+.01,m)+.35*smoothstep(.60,.78,g),.35*smoothstep(.6,1.,v)*exp(-q*7.),1.02);}`;
  const moonB = s.ribbon({max: 200, frag: MOON, into: face.back.scene, blend: s.blend.ADD}), moonShape = (i, q) => { const x = i / 60, w = sin(PI * clamp(.03 + .97 * x) ** .85) ** .55, ro = (2.55 + .95 * smooth(seg(x, .0, .55))) * (1 - .10 * seg(x, .85, 1)) + .55 * blast(q, 3), wd = 1.75 * w * (1 + .1 * q); return [ro, max(.02, wd)]; };
  const drawMoon = t => { const list = []; if (t > SW0 && t < SW0 + .95) { const p = [], ws = []; for (let i = 0; i <= 60; i++) { const o = PASS[i]; if (o.T > t) break; const q = t - o.T, [ro, wd] = moonShape(i, q), m = ro - wd / 2, z = .52 - .30 * q; p.push(S3(AU + cos(o.a) * m, AV + sin(o.a) * m, z)); const a = S3(AU + cos(o.a) * ro, AV + sin(o.a) * ro, z), b = S3(AU + cos(o.a) * (ro - wd), AV + sin(o.a) * (ro - wd), z); ws.push(hypot(a[0] - b[0], a[1] - b[1])); }
      if (p.length > 2) { const n = p.length - 1; list.push({p, w: (x, i) => ws[i], uv: [0, n / 60], c: (x, i) => [max(0, t - PASS[i].T), 2.6 * (1 - .62 * seg(t - PASS[i].T, .12, .6)), 0, 1]}); } } moonB.draw(list); };
  s.tick(drawMoon); face.subs.push(drawMoon);
  const WET = PUTS + `vec4 fx(vec2 p){float x=p.x*9.,v=p.y,q=col.r;float n=noise(vec2(x*1.1,v*1.5+3.)),f=noise(vec2(x*2.9+7.,v*3.6)),g=noise(vec2(x*7.+2.,v*8.)),m=n*.52+f*.33+g*.15-.16*v*v,th=.40+q*.24,b=smoothstep(th,th+.10,m)*smoothstep(1.,.72,abs(v))*col.a;if(b<=.01)discard;
    float rp=.5+.5*sin((m-th)*60.-t*13.);return PUT(b*(.42+.30*smoothstep(th,th+.2,m)+.16*rp),.22+.9*smoothstep(th+.11,th+.02,m),0.,.95);}`;
  const wetB = s.ribbon({max: 240, frag: WET, into: face.back.scene, blend: s.blend.ADD});
  s.tick(t => { const l = []; if (t > SW1 && t < 3.55) l.push({p: PASS.map((o, i) => { const [ro, wd] = moonShape(i, .2), m = ro - wd * .42; return ground(AU + cos(o.a) * m, AV + sin(o.a) * m); }), w: x => 118 * sin(PI * clamp(.04 + .94 * x)) ** .5, c: (x, i) => [max(0, t - PASS[i].T - .1), 0, 0, smooth(seg(t, PASS[i].T + .05, PASS[i].T + .30))]});
    if (t > HIT + .22 && t < HIT + 1.35) for (const [r, w, T, sd] of [[2.55, 120, .26, 0], [1.35, 105, .20, .5]]) l.push({p: Array.from({length: 49}, (_, i) => { const a = sd * 4 - i / 48 * TAU * .995 - .5 * blast(t - HIT, 3); return ground(OU + cos(a) * r, OV + sin(a) * r); }), w, uv: [sd, sd + 1.5], c: x => [max(0, t - HIT - T) * 1.35, 0, 0, smooth(seg(t, HIT + T, HIT + T + .16)) * smooth(min(1, 12 * min(x, 1 - x)))]}); wetB.draw(l); });
  const penM = pen(s), LIT = `vec4 fx(vec2 p){float x=p.x,v=p.y*.5+.5,q=col.r;float n=noise(vec2(x*9.-q*7.,v*3.)),f=noise(vec2(x*17.-q*12.,v*13.)),ed=smoothstep(.45,.96,v)*smoothstep(1.,.97,v),b=ed*(.25+1.1*smoothstep(.40,.75,f))+exp(-abs(v-.955)*46.)*(.7+.6*n);vec3 c=mix(vec3(.08,.62,1.),mix(vec3(1.,.74,.26),vec3(1.,.98,.90),smoothstep(.5,1.,b)),smoothstep(.72,.97,v+(n-.5)*.2));return vec4(c*b*col.g*1.5,b*.25*min(col.g,1.));}`;
  const lit = s.ribbon({max: 200, frag: LIT, layer: 'floor'});
  s.tick(t => { const list = [], z = []; if (t > SW0 && t < SW0 + .62) { const p = [], ws = [], out = []; for (let i = 0; i <= 60; i++) { const o = PASS[i]; if (o.T > t) break; const q = t - o.T, [ro, wd] = moonShape(i, q), m = ro - wd / 2, h = .52 - .30 * q; p.push(S3(AU + cos(o.a) * m, AV + sin(o.a) * m, h)); const a = S3(AU + cos(o.a) * ro, AV + sin(o.a) * ro, h), b = S3(AU + cos(o.a) * (ro - wd), AV + sin(o.a) * (ro - wd), h); ws.push(hypot(a[0] - b[0], a[1] - b[1])); out.push(a); }
      if (p.length > 2) { const n = p.length - 1; list.push({p, w: (x, i) => ws[i], uv: [0, n / 60], c: (x, i) => [max(0, t - PASS[i].T), exp(-max(0, t - PASS[i].T) * 8), 0, 1]});
        const v = floor(t * 20), pathO = x => { const j = x * n, i = min(n - 1, floor(j)); return [mix(out[i][0], out[i + 1][0], j - i), mix(out[i][1], out[i + 1][1], j - i)]; }, al = 1 - smooth(seg(t, SW1 + .06, SW0 + .60));
        for (let k = 0; k < 3; k++) z.push({p: jag(pathO, 300 + k * 17 + v * 5, [16, 30, 44][k], 34), h: x => [3.4, 1.8, 1.2][k] * (.35 + .75 * x), I: x => al * (.35 + .8 * x), k: k === 2 ? 1 : 0});
        for (let k = 0; k < 7; k++) { const r = rng(500 + k * 31 + v * 7), x = .15 + .83 * r(), c = pathO(x), a = atan2(c[1] - A.at[1] - 40, c[0] - A.at[0]) - .7 + (r() - .5), l = 50 + 90 * r(); z.push({p: zig(700 + k * 11 + v * 3, c, [c[0] + cos(a) * l, c[1] + sin(a) * l], .2, 4), h: x => 1.9 * (1 - x), I: x => al * .9 * (1 - .6 * x)}); } } } lit.draw(list); penM.draw(z); });
  s.particles(420, 73, (r, i) => { const o = PASS[floor(r() ** .75 * 60)], ro = moonShape(PASS.indexOf(o), 0)[0] + .02 - r() ** 4 * .5, v = 3.5 + r() ** 1.3 * 9, out = .8 + r() * 2.0, up = .3 + r() * 2.2, l = .26 + r() * .5, z = 2.2 + r() ** 5 * 10, c = i % 5 === 0 ? PAL.金 : PAL.海, g = .8 + .7 * r(), tx = sin(o.a), ty = -cos(o.a); return t => { const q = t - o.T; if (q <= 0 || q > l) return null; const e = (1 - exp(-q * 5)) / 5, h = .5 + up * e - 3.6 * q * q; if (h < 0) return null; const [x, y] = S3(AU + cos(o.a) * (ro + out * e) + tx * v * e, AV + sin(o.a) * (ro + out * e) + ty * v * e, h), j = q / l; return {x, y, size: z * 1.4, wide: z, stretch: 1.0, color: mix3(c.core, c.mid, min(1, j * 2)), gain: g * 1.5 * (1 - j * j) * min(1, .3 + q * 30)}; }; }, {layer: 'floor', frag: BEAD});
  s.particles(300, 74, (r, i) => { const k = floor(r() ** .8 * 60), o = PASS[k], T = o.T + .20 + .36 * r(), [ro, wd] = moonShape(k, .3), m = ro - wd * r() ** 1.4, out = .3 + r() * 1.6, tg = .6 + r() * 2.6, up = .7 + r() * 2.0, l = .28 + r() * .42, z = 2.2 + r() ** 4 * 7, c = i % 7 === 0 ? PAL.金 : PAL.海, g = .8 + .6 * r(), ax = cos(o.a), ay = sin(o.a); return t => { const q = t - T; if (q <= 0 || q > l) return null; const e = (1 - exp(-q * 3)) / 3, h = .25 + up * q - 5 * q * q; if (h < 0) return null; const [x, y] = S3(AU + ax * (m + out * e) + ay * tg * e, AV + ay * (m + out * e) - ax * tg * e, h), j = q / l; return {x, y, size: z * 1.3, wide: z, stretch: 1.1, color: mix3(c.core, c.mid, min(1, .2 + j * 1.5)), gain: g * 1.25 * (1 - j * j) * min(1, .3 + q * 30)}; }; }, {layer: 'floor', frag: BEAD});
  const rs = rng(77), HH = -.78 / .80, HX = t => spear(t).pt(HH, 0, 0), BACK = Array.from({length: 46}, (_, i) => { const u = i / 45, h = i % 7 === 6 ? mix(-1.9, -1.2, rs()) : mix(2.9, -.5, u) + (rs() - .5) * .3, d = clamp(abs(h - HH) / (h > HH ? 3.2 : 1.2)); return {h, T: GO0 + .31 * (1 - d) ** .8 * .95, life: .17 + .11 * rs(), r: .16 + .42 * rs(), a: rs() * TAU, w: 5 + 9 * rs() ** 2, c: i % 3 === 0 ? [1, .74, .28] : i % 3 === 1 ? PAL.海.mid : PAL.海.core, wd: 5 + 5 * rs()}; });
  const backR = s.ribbon({max: 1400, frag: COMET, layer: 'floor', min: 1.6});
  s.tick(t => { const l = []; if (t > GO0 - .02 && t < RING + .12) for (const o of BACK) { const e = (t - o.T) / o.life; if (e <= 0 || e > 1.35) continue; const f = spear(o.T), p = []; for (let i = 0; i <= 14; i++) { const u = clamp(e - .42 * (1 - i / 14) * (.3 + e)) ** 1.7, c = f.pt(mix(o.h, HH, u), o.r * sin(PI * min(1, .12 + u * .88)) , o.a - o.wd * u); p.push([c[0], c[1]]); } if (hypot(p[14][0] - p[0][0], p[14][1] - p[0][1]) < 3) continue; l.push({p, w: o.w * (1.2 - .5 * min(1, e)) * 1.4, c: [...o.c, 1.7 * min(1, e * 6) * (1 - smooth(seg(e, 1, 1.35)))]}); } backR.draw(l); });
  const palm = s.quad({at: [0, 0], size: 360, layer: 'floor', u: {k: 0, tw: 0, m: PAL.海.mid, c: PAL.青白.core}, frag: `vec4 fx(vec2 p){float r=length(p);if(r>1.)discard;float a=atan(p.y,p.x)-2.2*log(r+.04)-tw;vec2 d=vec2(cos(a),sin(a));float n=noise(d*2.1+3.),f=noise(d*7.+7.),w=exp(-r*r*9.);return vec4((mix(m,c,clamp(1.2-r*2.6,0.,1.))*w*(.25+1.5*n*n+.9*f*f)+c*exp(-r*r*70.)*1.5)*k*smoothstep(1.,.75,r),w*k*.35);}`});
  s.tick(t => { const k = smooth(seg(t, GO0 + .10, RING - .02)) * exp(-max(0, t - RING + .02) * 9); palm.on = k > .01; if (palm.on) { const h = HX(min(t, OFF)); palm.set(h[0], h[1], 340 + 120 * seg(t, RING - .02, RING + .2)); palm.u.k = 1.3 * k; palm.u.tw = t * 22; } });
  const beat = t => env(t, 3.14, 3.20, 3.22, 3.46) + env(t, 3.56, 3.62, 3.64, 3.90);          // 力が2度、脈を打つ
  const R0 = 1.02, ringOn = t => smooth(seg(t, RING, RING + .09)), ringR_ = t => { const q = max(0, t - RING); return R0 * (1 - .82 * exp(-q * 15) + .30 * exp(-q * 5) * sin(min(q * 13, PI)) + .07 * beat(t)); }, ringA = t => -(6.2 * (t - RING) + 13 * (1 - exp(-max(0, t - RING) * 2.6)) / 2.6);
  const pool = s.decal({cell: [AU, AV], size: 4.2, layer: 'floor', u: {k: 0, tw: 0, m: PAL.海.mid, d: PAL.海.deep, c: PAL.海.core}, frag: `vec4 fx(vec2 p){float r=length(p)*2.1,a=atan(p.y,p.x);if(r>2.)discard;float s=a-1.3*log(r+.1)-tw;vec2 e=vec2(cos(s),sin(s));float n=noise(e*2.2+vec2(r*1.5,4.)),f=noise(e*6.+vec2(r*4.-t*1.5,1.)),g=noise(e*17.+vec2(r*9.-t*3.,2.)),q=(r-1.06)/(r>1.06?.46:.20),b=exp(-q*q)*(.20+1.15*n),l=smoothstep(.44,.80,n*.35+f*.40+g*.25)*exp(-q*q*1.4);
    float dk=smoothstep(1.55,.85,r)*.42;vec3 h=mix(d*1.2,m,.30+.5*n)*b*.42+mix(m,c,.6)*l*.75;return vec4(h*k,clamp(dk*min(k,1.)+(b*.5+l*.4)*k,0.,.85));}`});      // 内側は暗く沈めて、HP の字を読めるままにする
  s.tick(t => { const on = ringOn(t); pool.on = on > 0; pool.u.k = on * (.62 + .7 * exp(-max(0, t - RING) * 6) + .55 * beat(t)); pool.u.tw = -ringA(t) * .9; });
  const HOOP = PUTS + `vec4 fx(vec2 p){float a=(p.x-.5)*6.28318*col.b,v=p.y,q=col.r;vec2 d=vec2(cos(a),sin(a));float n=noise(d*2.3+col.a*7.+vec2(t*.6,0.)),f=noise(vec2(d*6.+col.a*3.)+v*1.4),g=noise(d*15.+v*4.),lim=.96-.50*n*n-.20*f,b=smoothstep(lim,lim-.5,abs(v));float T=b*sqrt(max(1.-v*v,0.))*(.35+1.2*n+.5*smoothstep(.45,.7,g))*col.g*smoothstep(0.,.16,p.x)*smoothstep(1.,.96,p.x);if(T<.003)discard;return PUT(T,.10+1.1*smoothstep(lim-.30,lim-.04,abs(v))+.7*smoothstep(.62,.8,g)+.8*smoothstep(.88,1.,p.x),0.,1.05);}`;
  const hoopB = s.ribbon({max: 420, frag: HOOP, into: face.back.scene, blend: s.blend.ADD});
  const wave = (a, t, k) => .5 + .5 * sin(a * 3 + k * 2 + t * 3.1) * sin(a * 2 - t * 2.3 + k), drawHoop = t => { const f = []; if (t > RING) for (let k = 0; k < 4; k++) { const on = ringOn(t - k * .02); if (on <= 0) continue; const N = 60, p = [], L = [5.3, 4.3, 3.2, 2.5][k], a0 = ringA(t) * [1, .92, 1.1, 1.05][k] + k * 1.7, r = ringR_(t) * [1, .88, 1.13, 1.03][k], hi = 1 + 1.6 * exp(-(t - RING) * 6) + 1.5 * beat(t); for (let i = 0; i <= N; i++) { const a = a0 + (1 - i / N) * L * on, w = wave(a, t, k); p.push(S3(AU + cos(a) * r * (1 + .06 * w), AV + sin(a) * r * (1 + .06 * w), (.06 + .20 * w * [1, .7, .5, 1.5][k]) * hi)); } f.push({p, w: x => [62, 44, 30, 26][k] * (.36 + .84 * x), c: [0, [2.9, 2.4, 1.9, 2.0][k] * on, L * on / TAU, k * .23]}); } hoopB.draw(f); };
  s.tick(drawHoop); face.subs.push(drawHoop);
  const penR = pen(s, 900);
  s.tick(t => { const z = []; if (t > RING) { const on = ringOn(t), v = floor(t * 20), hot = 1 + .7 * exp(-(t - RING) * 5) + .55 * beat(t); for (let k = 0; k < 3; k++) { const r = rng(900 + k * 7 + floor(v / 2) * 13), beat = .62 + .38 * sin(t * 7 + k * 2.1), a0 = ringA(t) * 1.05 + k * 2.1, L = 1.6 + r() * 1.0, R = ringR_(t), path = x => { const a = a0 + (1 - x) * L; return S3(AU + cos(a) * R, AV + sin(a) * R, .18 + .14 * wave(a, t, k)); }; z.push({p: jag(path, 900 + k * 17 + v * 5, 14, 22), h: x => 2.7 * hot * (.15 + .95 * sin(PI * min(1, .04 + x ** 1.5 * .96)) ** .7), I: x => on * beat * (.35 + .85 * sin(PI * min(1, .04 + x ** 1.5 * .95)) ** .6)}); for (let j = 0; j < 2; j++) if (r() < .62) { const c = path(r()), l = (24 + 44 * r()) * hot, a = r() * TAU; z.push({p: zig(950 + v * 3 + k * 5 + j, c, [c[0] + cos(a) * l, c[1] + sin(a) * l * .6 - 14], .2, 3), h: x => 1.7 * (1 - x) + .2, I: on * .9}); } } } penR.draw(z); });
  s.particles(300, 79, (r, i) => { const first = i < 160, T = i < 90 ? RING + .02 + .06 * r() : i < 125 ? 3.17 + .06 * r() : i < 160 ? 3.59 + .06 * r() : RING + .12 + 1.12 * r(), a0 = r() * TAU, v = first ? 1.5 + 3.2 * r() : .5 + .8 * r(), up = first ? 1.2 + 2.6 * r() : 1.0 + 1.5 * r(), l = first ? .30 + .35 * r() : .26 + .30 * r(), z = 2.2 + r() ** 4 * 6, c = i % 4 === 0 ? PAL.金 : PAL.海, g = .8 + .6 * r(); return t => { const q = t - T; if (q <= 0 || q > l) return null; const R = ringR_(T) * 1.02, e = (1 - exp(-q * 3)) / 3, h = .12 + up * q - 4.6 * q * q; if (h < 0) return null; const ax = cos(a0), ay = sin(a0), w = first ? 2.2 : 3.2, [x, y] = S3(AU + ax * (R + v * e) + ay * w * e, AV + ay * (R + v * e) - ax * w * e, h), j = q / l; return {x, y, size: z * 1.3, wide: z, stretch: 1.1, color: mix3(c.core, c.mid, min(1, .2 + j * 1.5)), gain: g * 1.3 * (1 - j * j) * min(1, .3 + q * 30)}; }; }, {layer: 'floor', frag: BEAD});
  return t => {
    shade.on = t < 3; shade.u.k = .55 * smooth(seg(t, .1, .7)) * (1 - smooth(seg(t, 1.6, 2.8)));
    const q = t - HIT;
    s.dim(q < 0 ? .22 * smooth(seg(t, .1, .5)) + .42 * seg(t, .5, HIT) ** 1.6 : max(.44 * exp(-q * 2.2) * (.35 + .65 * seg(q, .03, .10)), .30 * env(t, 1.80, 1.95, 2.10, 2.6), .18 * smooth(seg(t, 2.45, 2.85))), [[fx, fy - 260], [fx, fy - 40], A.at], 520);
    if (q >= 0) s.shake(12 * exp(-q * 7) * cos(q * 52), 24 * exp(-q * 6.5) * cos(q * 41)); if (t > SW0) s.shake(-7 * exp(-900 * (t - SW0 - .05) ** 2), 5 * exp(-900 * (t - SW0 - .07) ** 2));
    { const lean = 7 * seg(t, .3, HIT) ** 1.5 * (q < 0), blow = q < 0 ? 0 : 20 * min(1, q / .03) * exp(-q * 5), wind_ = smooth(seg(t, 1.76, 1.94)) * (1 - smooth(seg(t, SW0, SW0 + .07))), cut = smooth(seg(t, SW0 + .02, SW0 + .11)) * (1 - smooth(seg(t, 2.45, 2.85)));
      A.px(-lean - blow - 22 * wind_ + 24 * cut, -3 * lean * .4 - 6 * wind_ + 9 * cut + (q < 0 ? .5 * lean * sin(t * 61) : 0)); A.turn(1, -.012 * lean - .02 * blow * .4 - .13 * wind_ + .12 * cut); }
    A.flash = .26 * env(t, GO0 + .12, RING, RING + .02, RING + .28); if (t > RING) s.shake(0, 4 * exp(-(t - RING) * 16) * cos((t - RING) * 60));
    if (t > .2 && t < HIT) { const k = .5 + 7 * seg(t, .2, HIT) ** 2.4; s.shake(k * sin(t * 47), k * .7 * sin(t * 59 + 1)); }
  };
}

return { info, build };
};
