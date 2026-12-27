// 場面。沖に嵐の雲が垂れ、石畳の突端から海を見る。立ち絵は同じ光で照らす(稲光が走ると縁が光る)
// 使い方: const b = await Butai.make(canvas); b.hito = [{ img, x, y, h, flip }]; b.start();  b.to({ hard: 1 }, 700);
//   値: akari 0..1(雷に照らされた明るさのまま保つ) hard 0..1(Hard。雨と赤い夕映え) calm 0..1(勝った後。雲が開いて夕日が差す) yami 0..1(負けた後。光が消える) strike 0..1(落雷) kurasa 0..1(全体を暗く)
//       cam [横, 高さ, 前] look [左右, 上下] fov 画角の逆数  sun 夕日の方角(左右 -1..1)
//   題字の絵は { ji: 1 } を付ける(空の青と夕映えの色が映り、稲光で光る。ashi は 0 にする)。「VS」のように元の色を保ちたい物は { ji: 2 }
//   hito の1件: { img: HTMLImageElement か画像, x: 左右の中心px, y: 下の端px, h: 高さpx, flip, alpha, dark(0..1 暗く), ashi(下の何割を闇に溶かすか), rim(縁の光の強さ), toke(下から何割を透かして消すか。下の切れ目が画面の中に残る絵に使う) }  座標は canvas の CSS px
const FS = `precision highp float;
uniform vec2 uR,uLook; uniform float uT,uHard,uCalm,uYami,uStrike,uKurasa,uF,uSun,uAkari; uniform vec3 uCam; uniform vec4 uFl[3]; uniform vec3 uBolt; uniform sampler2D uFloor,uNz;
const mat2 M=mat2(.8,.6,-.6,.8);
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(uNz,(i+f+.5)/256.).r;}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*nz(p);p=M*p*2.03;a*=.5;}return s;}
float fb3(vec2 p){float a=.55,s=0.;for(int i=0;i<3;i++){s+=a*nz(p);p=M*p*2.1;a*=.5;}return s;}
vec3 yuuhi(){vec3 a=mix(vec3(1.,.67,.30),vec3(.95,.20,.10),uHard*.85);return mix(a,vec3(1.,.72,.38),uCalm);}
const vec3 INA=vec3(.62,.80,1.);
vec3 sky(vec3 d,bool full){
  float y=max(d.y,0.),az=d.x/max(d.z,.15);
  vec3 g=yuuhi();
  vec3 c=mix(vec3(.016,.024,.056),vec3(.082,.112,.20),exp(-y*5.5));
  c=mix(c,mix(vec3(.05,.07,.17),vec3(.62,.36,.26),exp(-y*4.)),uCalm*.85);
  vec2 q=d.xz/(y+.085),w=vec2(uT*.021,uT*.007);
  float a=fb3(q*.42+w),b=full?fbm(q*.95+w*1.8+a*1.9):fb3(q*.95+w*1.8+a*1.9);
  float t=b*.72+a*.42;
  float den=smoothstep(mix(.30,.46,uCalm),mix(.72,.86,uCalm),t);
  vec3 cl=mix(vec3(.052,.070,.130),vec3(.010,.014,.032),smoothstep(.35,.95,t));
  cl+=g*(.055+.42*uCalm)*exp(-y*mix(8.,3.2,uCalm))*(1.15-t)*1.4;
  c=mix(c,cl,den*(1.-.12*uCalm));
  // 雲の下の端と水平線の間に残った夕日
  float hi=mix(.030,.105,uCalm),band=smoothstep(0.,.006,y)*(1.-smoothstep(hi*.35,hi*1.9,y+(b-.5)*.05));
  float side=exp(-pow((az-uSun)/mix(1.15,2.2,uCalm),2.));
  c+=g*band*(.10+side*mix(1.05,1.12,uCalm))*(1.-uYami*.88);
  c+=g*exp(-y*mix(16.,6.,uCalm))*side*mix(.16,.40,uCalm)*(1.-uYami*.8);
  // 雲の中の稲光
  for(int i=0;i<3;i++){vec2 e=q-uFl[i].xy;float r=exp(-dot(e,e)*uFl[i].w);c+=INA*uFl[i].z*r*(.12+1.7*b*b)*(1.-.35*den)*(.55+.45*smoothstep(.2,.7,a));}
  c+=INA*uStrike*(.20+.95*b*b)*exp(-abs(az-uBolt.x)*.9);
  c+=INA*uAkari*(.20+.95*b*b)*exp(-abs(az+.2)*.9);
  return c;
}
float inazuma(vec2 p,float seed){ // 落雷。p は上が1、下が0
  float s=0.;for(int k=0;k<3;k++){float fk=float(k);float am=k==0?.10:.20;float x=(nz(vec2(p.y*5.+seed,fk*7.+seed))-.5)*am+(nz(vec2(p.y*19.+seed,fk*3.))-.5)*am*.36+(nz(vec2(p.y*60.,fk*5.+seed))-.5)*.016;
    float st=k==0?0.:.30+.24*fk;float br=k==0?1.:step(st,1.-p.y)*.0+smoothstep(0.,.06,(1.-st)-p.y)*smoothstep(st-.30,st-.20,1.-p.y+.0)*0.55;
    float side=k==0?0.:(k==1?1.:-1.)*max(0.,(1.-st)-p.y)*.55;float d=abs(p.x-x-side);s+=br*(.0016/(d+.0011)+.010/(d+.045));}
  return s;}
void main(){
  vec2 s=(gl_FragCoord.xy-.5*uR)/uR.y;
  vec3 d=normalize(vec3(s,uF));
  float cp=cos(uLook.y),sp=sin(uLook.y);d.yz=mat2(cp,-sp,sp,cp)*d.yz;
  float cy=cos(uLook.x),sy=sin(uLook.x);d.xz=mat2(cy,sy,-sy,cy)*d.xz;
  vec3 c;float hz=smoothstep(.0,.0035,abs(d.y));
  if(d.y>=0.)c=sky(d,true);
  else{
    float t=uCam.y/-d.y;vec3 p=uCam+d*t;
    float zEnd=13.5;float ed=fb3(vec2(p.x*1.7,3.))*.10;
    bool ishi=p.z<zEnd+ed&&abs(p.x)<9.6;
    if(ishi){
      vec2 uv=p.xz/7.2;vec3 f=texture2D(uFloor,uv).rgb;float lf=dot(f,vec3(.33));
      float far=smoothstep(3.,14.,p.z);
      float pud=smoothstep(mix(.56,.40,uHard),mix(.70,.54,uHard),fb3(p.xz*.55+vec2(4.,1.7)));
      float wet=clamp(.30+.70*pud+uHard*.25,0.,1.);
      vec3 n=normalize(vec3((nz(p.xz*9.+uT*.0)-.5)*.10*(1.-pud*.85)+(lf-.4)*.16*(1.-pud),1.,(nz(p.xz*9.+41.)-.5)*.10*(1.-pud*.85)));
      float rip=pud*uHard;n.xz+=rip*.05*vec2(sin(nz(p.xz*22.+uT*2.6)*18.),cos(nz(p.xz*22.-uT*2.2)*18.));n=normalize(n);
      vec3 r=reflect(d,n);r.y=abs(r.y)+.002;
      float fr=.05+.95*pow(1.-clamp(-d.y,0.,1.),4.2);
      float am=.40+.42*uCalm;float fl=uStrike*1.6+uAkari*1.6;for(int i=0;i<3;i++)fl+=uFl[i].z*.16;
      vec3 alb=f*f*mix(vec3(.55,.68,1.),vec3(1.,.82,.66),uCalm);
      c=alb*(am*(1.-uYami*.5)+fl)*mix(1.,.50,wet);
      c+=sky(normalize(r),false)*fr*mix(.34,1.05,wet)*mix(.55,1.,lf);
      c*=mix(1.,.80,far);
      c*=1.-.75*smoothstep(8.6,9.6,abs(p.x));
      c+=yuuhi()*.05*smoothstep(zEnd-.6,zEnd,p.z)*(1.-uYami);
    }else{
      vec3 o=uCam;o.y+=1.6;float t2=o.y/-d.y;vec3 q=o+d*t2;float fa=smoothstep(14.,90.,q.z);
      vec2 u=vec2(q.x*.35,q.z*.60);float w1=fb3(u+vec2(uT*.10,uT*.22)),w2=fb3(u*2.3-vec2(uT*.16,-uT*.3));
      vec3 n=normalize(vec3((w1-.5)*.55*(1.-fa*.86),1.,(w2-.5)*.75*(1.-fa*.95)));vec3 r=reflect(d,n);r.y=abs(r.y)+.004;
      float fr=.03+.97*pow(1.-max(dot(-d,n),0.),5.);
      c=vec3(.007,.014,.030)+sky(normalize(r),false)*clamp(fr,0.,.85);
      c+=vec3(.10,.13,.17)*smoothstep(.66,.82,w1*.6+w2*.5)*.35*(1.-fa);
    }
    c=mix(c,vec3(.050,.066,.115)+yuuhi()*.05,smoothstep(.030,.0,-d.y)*.55);
  }
  // 落雷。沖の海へ落ちる
  if(uStrike>.002){float y0=(-uLook.y)*uF;vec2 q=vec2(s.x-uBolt.y,(s.y-y0)/(.62-y0));if(q.y>0.&&q.y<1.4){float b=inazuma(vec2(q.x,q.y),uBolt.z);c+=mix(vec3(.55,.76,1.),vec3(1.),clamp(b*.5,0.,1.))*b*min(uStrike*1.5,1.4)*.8;}c+=INA*uStrike*.05;}
  // 雨
  if(uHard>.01){float ra=0.;for(int k=0;k<3;k++){float fk=float(k)+1.;vec2 q=s*vec2(26.,1.55)*fk*.8;q.x+=s.y*4.4*fk*.8;q.y+=uT*(3.1+fk*.5);vec2 id=vec2(floor(q.x),floor(q.y+nz(vec2(floor(q.x)*1.7,fk*9.))*7.));float rn=texture2D(uNz,(id+vec2(fk*31.,.5))/256.).r;float l=smoothstep(.86,.99,rn);float x=abs(fract(q.x)-.5);ra+=l*smoothstep(.10,.0,x)*.10/fk;}
    c+=(INA*.75+yuuhi()*.15)*ra*uHard*(1.+uStrike*2.);}
  float v=dot(s*vec2(uR.y/uR.x*1.45,1.),s*vec2(uR.y/uR.x*1.45,1.));c*=1.-.62*smoothstep(.10,.62,v);
  c*=1.-uYami*.45;c*=1.-uKurasa;
  c=c/(1.+c*.55)*1.28;c=pow(max(c,0.),vec3(.86));
  c+=(texture2D(uNz,(gl_FragCoord.xy+floor(uT*24.)*vec2(37.,17.))/256.).r-.5)*.016;
  gl_FragColor=vec4(c,1.);
}`;
const FH = `precision highp float;varying vec2 v;uniform sampler2D uImg,uBl;uniform float uAlpha,uDark,uAshi,uRim,uIna,uCalm,uHard,uYami,uKurasa,uJi,uToke;uniform vec2 uLd,uLs;uniform vec3 uYuu;
void main(){vec4 t=texture2D(uImg,v);if(t.a<.004)discard;vec3 c=t.rgb/t.a;float L=dot(c,vec3(.3,.59,.11));
  float b=texture2D(uBl,v).a;vec2 e=vec2(.012,.0);vec2 n=vec2(texture2D(uBl,v-e.xy).a-texture2D(uBl,v+e.xy).a,texture2D(uBl,v+e.yx).a-texture2D(uBl,v-e.yx).a);
  float ln=length(n);n=ln>.0001?n/ln:vec2(0.);float ed=smoothstep(.96,.46,b);
  vec3 am=mix(vec3(.80,.87,1.04),vec3(1.06,.97,.88),uCalm);
  if(uJi>.5){vec3 k=mix(uYuu*1.12,vec3(.60,.72,.98),smoothstep(.0,.62,v.y));c*=mix(vec3(1.),k,uJi>1.5?.16:.62)*(1.-uDark)*(1.-uYami*.45);c=c*(1.+uIna*.42)+vec3(.62,.82,1.)*uIna*.16*L;c*=1.-uAshi*smoothstep(.34,0.,v.y)*.96;c*=1.-uKurasa;gl_FragColor=vec4(c,1.)*t.a*uAlpha;return;}
  float hada=smoothstep(.0,.10,c.r-c.b);
  c*=mix(vec3(1.),am,.62-.42*hada)*(1.-.10*uHard)*(1.-uDark)*mix(vec3(1.),vec3(.84,.95,1.20),4.*uDark*(1.-uDark))*(1.-uYami*.34);
  c*=1.-uIna*.20;
  c+=vec3(.66,.83,1.)*ed*smoothstep(-.15,.85,dot(n,uLd))*uIna*uRim*(.40+L*1.25);
  c+=uYuu*ed*smoothstep(.05,.95,dot(n,uLs))*uRim*(.16+L*.62)*(.55+.75*uCalm)*(1.-uYami*.8);
  c*=1.-uAshi*smoothstep(.34,.0,v.y)*.96;c*=1.-uKurasa;
  gl_FragColor=vec4(c,1.)*t.a*uAlpha*(uToke>0.?smoothstep(0.,uToke,v.y):1.);}`;
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', VH = 'attribute vec2 p;uniform vec4 uB;uniform float uFlip;varying vec2 v;void main(){v=vec2(mix(p.x,1.-p.x,uFlip),p.y);gl_Position=vec4(uB.xy+p*uB.zw,0.,1.);}';
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const image = (src) => src instanceof Object ? src : new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
export const ease = { out: (t) => 1 - (1 - t) ** 3, inout: (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), in: (t) => t ** 3, line: (t) => t };
export class Butai {
  /** canvas に場面を描く。mae に2枚目の canvas を渡すと、人物はそちら(透明)に描くので、場面と人物の間に字や部品を挟める */
  static async make(canvas, { floor = new URL('./e/yuka.jpg', import.meta.url).href, scale, mae = null } = {}) { const b = new Butai(); await b.#init(canvas, await image(floor), scale, mae); return b; }
  akari = 0; hard = 0; calm = 0; yami = 0; strike = 0; kurasa = 0; cam = [0, 1.55, 0]; look = [0, .10]; fov = 1.15; sun = -.35; bolt = [.1, .1, 3]; hito = []; ina = 1; hikari = 0; #tw = []; #tex = new Map(); #extra = [];
  async #init(canvas, floor, scale, mae) {
    const gl = (c, alpha) => { const g = c.getContext('webgl', { antialias: false, alpha, premultipliedAlpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: true }); if (!g) throw new Error('WebGLが使えない'); return g; };
    const g = this.g = gl(canvas, false); this.canvas = canvas; this.mae = mae; this.k = mae ? gl(mae, true) : g; this.scale = scale ?? Math.min(1, (devicePixelRatio || 1) * (innerWidth < 700 ? .5 : .75));
    const prog = (g, v, f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); g.attachShader(p, o); } g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = g.getUniformLocation(p, n); } return { p, u }; };
    this.a = prog(g, VS, FS); this.b = prog(this.k, VH, FH);
    const buf = (g, x) => { const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(x), g.STATIC_DRAW); return b; }; this.q1 = buf(g, [-1, -1, 3, -1, -1, 3]); this.q2 = buf(this.k, [0, 0, 1, 0, 0, 1, 1, 1]);
    const nz = new Uint8Array(65536); for (let i = 0; i < 65536; i++) nz[i] = hash(i * 1.37 + 5) * 256; this.nz = this.#texture(g, (t) => g.texImage2D(t, 0, g.LUMINANCE, 256, 256, 0, g.LUMINANCE, g.UNSIGNED_BYTE, nz), true, false);
    this.fl = this.#texture(g, (t) => g.texImage2D(t, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, floor), true, true);
    this.size(); addEventListener('resize', () => this.size());
  }
  #texture(g, put, rep, mip) { const t = g.createTexture(), T = g.TEXTURE_2D; g.bindTexture(T, t); put(T); const w = rep ? g.REPEAT : g.CLAMP_TO_EDGE; g.texParameteri(T, g.TEXTURE_WRAP_S, w); g.texParameteri(T, g.TEXTURE_WRAP_T, w); g.texParameteri(T, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(T, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); if (mip) { g.generateMipmap(T); const e = g.getExtension('EXT_texture_filter_anisotropic'); if (e) g.texParameterf(T, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); } return t; }
  /** canvas の大きさが変わった後に呼ぶ(窓の大きさが変わった時は自分で呼ぶ) */
  size() { const c = this.canvas, r = { width: c.offsetWidth || innerWidth, height: c.offsetHeight || innerHeight }, fine = Math.min(1.5, devicePixelRatio || 1), s = this.mae ? this.scale : Math.max(this.scale, fine); this.w = r.width; this.h = r.height; c.width = Math.round(r.width * s); c.height = Math.round(r.height * s); if (this.mae) { this.mw = this.mae.offsetWidth || innerWidth; this.mh = this.mae.offsetHeight || innerHeight; this.mae.width = Math.round(this.mw * fine); this.mae.height = Math.round(this.mh * fine); } else { this.mw = this.w; this.mh = this.h; } }
  /** 立ち絵の用意。縁の光に使う、ぼかした形も作る */
  #person(img) {
    let t = this.#tex.get(img); if (t) return t; const g = this.k, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, pow = (n) => Math.min(1024, 2 ** Math.ceil(Math.log2(n))), c = document.createElement('canvas'); c.width = pow(w); c.height = pow(h); const cx = c.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(img, 0, 0, c.width, c.height);
    const k = document.createElement('canvas'); k.width = k.height = 256; const x = k.getContext('2d'); if ('filter' in x) { x.filter = 'blur(5px)'; x.drawImage(img, 0, 0, 256, 256); } else { x.globalAlpha = .16; for (let i = 0; i < 24; i++) x.drawImage(img, Math.cos(i * 2.4) * (2 + i * .3), Math.sin(i * 2.4) * (2 + i * .3), 256, 256); }
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const mk = (s, m) => this.#texture(g, (q) => g.texImage2D(q, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, s), false, m); t = { img: mk(c, true), bl: mk(k, false), r: w / h }; g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); this.#tex.set(img, t); return t;
  }
  /** 値を動かす。同じ値の前の動きは、今の値から引き継ぐ。終わる時に解ける Promise を返す */
  to(props, ms = 600, e = ease.out, delay = 0) { const t0 = performance.now() + delay; for (const [k, to] of Object.entries(props)) { this.#tw = this.#tw.filter((x) => x.k !== k); this.#tw.push({ k, to, from: null, t0, ms, e }); } return new Promise((ok) => setTimeout(ok, ms + delay)); }
  /** 動かしている値を、今の所で止める */
  tomeru() { this.#tw = []; }
  /** 雲の中を1度光らせる。x は左右(-3..3)、z は遠さ(2..9) */
  hikaru(x = 0, z = 5, power = 1.6) { this.#extra.push({ t0: performance.now(), x, z, power }); if (this.#extra.length > 3) this.#extra.shift(); }
  /** 落雷。画面の左右の位置(-1が左端、1が右端)の沖へ1本落とす */
  ochiru(sx = 0, power = 1, ms = 620) { const r = this.w / this.h; this.bolt = [sx / this.fov * r * .5, sx * .5 * r, hash(performance.now()) * 50 + 1]; this.strike = power; this.to({ strike: 0 }, ms, (t) => Math.min(1, t < .16 ? .55 * t / .16 : t < .26 ? .55 - .5 * (t - .16) / .1 : t < .34 ? .05 : .05 + .95 * (t - .34) / .66)); }
  render(now = performance.now()) {
    const g = this.g, T = now / 1000;
    for (const x of this.#tw) { if (now < x.t0) continue; const cur = this[x.k]; x.from ??= Array.isArray(cur) ? [...cur] : cur; const k = x.e(Math.min(1, (now - x.t0) / Math.max(1, x.ms))); this[x.k] = Array.isArray(x.to) ? x.to.map((v, i) => x.from[i] + (v - x.from[i]) * k) : x.from + (x.to - x.from) * k; } this.#tw = this.#tw.filter((x) => now < x.t0 + x.ms);
    // 稲光は時刻から決める。同じ時刻なら、いつも同じ絵になる
    const env = (t) => (t < 0 ? 0 : Math.exp(-t * 7) * (.72 + .28 * Math.cos(t * 46)) + (t > .22 ? .75 * Math.exp(-(t - .22) * 5.2) : 0)), fl = [];
    for (let i = 0; i < 3; i++) { const P = [4.3, 6.1, 7.7][i], k = Math.floor(T / P + i * .37), t = T - (k - i * .37) * P - hash(k + i * 50) * 1.4, pw = (.55 + .75 * hash(k * 3 + i)) * (1 + .5 * this.hard) * (1 - this.calm) * (1 - this.yami * .55) * this.ina; fl.push((hash(k * 7 + i) - .5) * 9, 3 + hash(k * 11 + i) * 6, env(t) * pw, .10 + .22 * hash(k * 5 + i)); }
    this.#extra.forEach((x, i) => { const v = env((now - x.t0) / 1000) * x.power; if (v > .01) { fl[i * 4] = x.x; fl[i * 4 + 1] = x.z; fl[i * 4 + 2] = v; fl[i * 4 + 3] = .10; } });
    const near = [0, 1, 2].reduce((a, i) => (fl[i * 4 + 2] > a[0] ? [fl[i * 4 + 2], fl[i * 4] / (fl[i * 4 + 1] + 1)] : a), [0, 0]), power = this.hikari = Math.min(1.6, Math.max(this.akari * 1.5, near[0] * .85 + this.strike * 1.5));
    g.viewport(0, 0, this.canvas.width, this.canvas.height); g.disable(g.BLEND);
    { const { p, u } = this.a; g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, this.q1); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.fl); g.uniform1i(u.uFloor, 0); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.nz); g.uniform1i(u.uNz, 1);
      g.uniform2f(u.uR, this.canvas.width, this.canvas.height); g.uniform2fv(u.uLook, this.look); for (const [n, v] of [['uT', T], ['uHard', this.hard], ['uCalm', this.calm], ['uYami', this.yami], ['uStrike', this.strike], ['uKurasa', this.kurasa], ['uF', this.fov], ['uSun', this.sun], ['uAkari', this.akari]]) g.uniform1f(u[n], v); g.uniform3fv(u.uCam, this.cam); g.uniform4fv(u.uFl, fl); g.uniform3fv(u.uBolt, this.bolt);
      g.drawArrays(g.TRIANGLES, 0, 3); }
    const k = this.k; if (this.mae) { k.viewport(0, 0, this.mae.width, this.mae.height); k.clearColor(0, 0, 0, 0); k.clear(k.COLOR_BUFFER_BIT); }
    if (!this.hito.length) return;
    const { p, u } = this.b; k.useProgram(p); k.enable(k.BLEND); k.blendFunc(k.ONE, k.ONE_MINUS_SRC_ALPHA); k.bindBuffer(k.ARRAY_BUFFER, this.q2); k.enableVertexAttribArray(0); k.vertexAttribPointer(0, 2, k.FLOAT, false, 0, 0); k.uniform1i(u.uImg, 0); k.uniform1i(u.uBl, 1);
    const yy = [1, .67, .30].map((v, i) => v + ([.95, .20, .10][i] - v) * this.hard * .85), lx = this.strike > .05 ? this.bolt[1] * 1.6 : near[1] * 1.4, MW = this.mw, MH = this.mh;
    for (const m of this.hito) {
      const t = this.#person(m.img), H = m.h, W = H * t.r, x = m.x - W / 2, y = MH - m.y, f = m.flip ? -1 : 1, d = (a, b) => { const l = Math.hypot(a, b) || 1; return [a / l * f, b / l]; };
      k.activeTexture(k.TEXTURE0); k.bindTexture(k.TEXTURE_2D, t.img); k.activeTexture(k.TEXTURE1); k.bindTexture(k.TEXTURE_2D, t.bl);
      k.uniform4f(u.uB, x / MW * 2 - 1, y / MH * 2 - 1, W / MW * 2, H / MH * 2); for (const [n, v] of [['uFlip', m.flip ? 1 : 0], ['uAlpha', m.alpha ?? 1], ['uDark', m.dark ?? 0], ['uAshi', m.ashi ?? 1], ['uRim', m.rim ?? 1], ['uIna', power], ['uCalm', this.calm], ['uHard', this.hard], ['uYami', this.yami], ['uKurasa', this.kurasa], ['uJi', +(m.ji ?? 0)], ['uToke', m.toke ?? 0]]) k.uniform1f(u[n], v);
      k.uniform2fv(u.uLd, d(lx - (m.x / MW - .5) * 1.2, .8)); k.uniform2fv(u.uLs, d(this.sun - (m.x / MW - .5) * 1.4, .06)); k.uniform3fv(u.uYuu, yy); k.drawArrays(k.TRIANGLE_STRIP, 0, 4);
    }
  }
  /** 毎コマ描く。maiban に関数を入れると、描く前に呼ぶ(人物の位置を動かす時に使う) */
  start(fps = 60) { let last = 0; const step = (n) => { this.id = requestAnimationFrame(step); if (document.hidden || n - last < 1000 / fps - 4) return; last = n; this.maiban?.(n); this.render(); }; this.id = requestAnimationFrame(step); return this; }
  stop() { cancelAnimationFrame(this.id); }
}
export { image };
