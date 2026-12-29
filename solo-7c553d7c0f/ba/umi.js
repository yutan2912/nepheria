// 盤のまわりの海。盤を、海へ突き出した防波堤の突端として見せる(縁石、錆びた係船柱、打ち寄せる波、沖の夕日の照り返し、雲の中の音のない稲光)。
// 盤と同じカメラで描くので、盤を回すと海も一緒に回る。盤に隠れる所は計算しないので軽い。
// 盤の床の絵と潮溜まりの水(yukamizu.js)も、この canvas に 海→床→水 の順で重ねる。u.mizu がその部品(用意ができるまでと、使えない時は null)
// 使い方: const u = Umi.make(置く要素, { hard }); u.kamera(盤のカメラ, 1マスのpx); u.ugoku();   WebGL が使えなければ make は null を返す。描く用意ができると u.dekita が真になり、u.ondekita を呼ぶ
// GLSL は、重い部品(空、波)の呼び出しを1か所ずつにしてある。Windows では、書いた所の数だけ中身が写されて、用意に時間がかかるため
import { YukaMizu } from './yukamizu.js';
const FS = `precision highp float;
uniform vec2 uR,uV,uB;uniform vec3 uE,uX,uY,uZ;uniform float uD,uS,uOrtho,uC,uT,uHard,uPx;uniform vec3 uFl;uniform vec4 uW[13];uniform sampler2D uNz;
const float RIM=1.15,SEA=1.5;const vec2 SOL=vec2(-.42,-.9075);
float h1(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
float no(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(uNz,(i+f+.5)/256.).r;}
float fbm(vec2 p){float s=0.,a=.5333;for(int i=0;i<4;i++){s+=a*no(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
// 空。低い雲の腹は暗く、水平線の切れ間だけが夕日で明るい。hiro は、照り返しの帯を広げる量
vec3 sora(vec3 r,float hiro){
  float e=max(r.z,0.);vec2 a=normalize(r.xy+1e-4);float az=max(dot(a,SOL),0.),n=fbm(r.xy/(e+.22)*.9+vec2(uT*.010,3.));
  vec3 c=mix(vec3(.050,.066,.096),vec3(.115,.145,.195),smoothstep(.12,.85,e))*(.45+1.1*n);
  float b=exp(-pow(e/(.085+.075*az+hiro),1.5));
  c+=mix(vec3(2.10,1.02,.42),vec3(2.0,.42,.20),uHard)*b*(.10+.95*pow(az,2.6))*(.55+.75*n);
  c+=mix(vec3(.46,.66,1.),vec3(.62,.60,1.),uHard)*uFl.x*exp(-dot(a-uFl.yz,a-uFl.yz)*2.4)*smoothstep(.02,.30,e)*(.35+1.2*n*n);
  return c;}
// 波の高さと傾き。向きの近い、頂の尖った波を重ねる。q をずらしながら足すので、同じ形が並ばない。uW は1枚ごとの (向き, 細かさ, 進み)
vec3 nami(vec2 p,int n){
  float a=1.,s=0.,g=.55;vec3 h=vec3(0.);vec2 q=p+(vec2(no(p*.13),no(p*.13+vec2(17.,5.)))-.5)*4.5;   // 大きな波の頂が、まっすぐな線にならないように曲げる
  for(int i=0;i<13;i++){if(i>=n)break;vec4 w=uW[i];float x=dot(q,w.xy)*w.z-w.w,e=exp(sin(x)-1.),k=e*cos(x)*a;q-=w.xy*k*g;h+=vec3(e*a,w.xy*k*w.z);s+=a;a*=.79;g*=.80;}
  return h/s;}
float soto(vec2 p){vec2 q=max(-p,p-uB)-RIM;return length(max(q,0.))+min(max(q.x,q.y),0.);}   // 縁石の外までの距離(中は負)
float juu(vec3 q){                                                 // 係船柱(原点が根元)
  float r=length(q.xy),a=max(r-(.105+.075*smoothstep(.16,.0,q.z)),q.z-.36),b=length(vec3(q.xy,(q.z-.37)*1.75))-.205,c=max(r-.27,abs(q.z-.02)-.025);
  float k=clamp(.5+.5*(b-a)/.07,0.,1.);return min(mix(b,a,k)-.07*k*(1.-k),c);}
vec2 dokoro(vec2 p){                                               // いちばん近い係船柱の根元。縁石の上に7マスごと、角には置かない
  vec2 q=max(-p,p-uB),g=min(floor(clamp(p,vec2(0.),uB-.01)/7.)*7.+3.5,uB-1.2);float v=RIM*.60;
  return q.x>q.y?vec2(p.x<uB.x*.5?-v:uB.x+v,g.y):vec2(g.x,p.y<uB.y*.5?-v:uB.y+v);}
void main(){
  vec2 s=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y)/uR*uV-uV*.5;vec3 O,D,q3;   // s は画面の真ん中からのpx
  if(uOrtho>.5){q3=vec3(s/uS,9e3)+uE-vec3(0.,0.,uD);D=-vec3(uX.z,uY.z,uZ.z);O=vec3(dot(uX,q3),dot(uY,q3),dot(uZ,q3));}
  else{O=vec3(dot(uX,uE),dot(uY,uE),dot(uZ,uE));q3=vec3(s,-uD);D=vec3(dot(uX,q3),dot(uY,q3),dot(uZ,q3));}
  O=O/uC+vec3(uB*.5,0.);D=normalize(D);
  vec3 c=vec3(0.),R=D,Vv=-D,Ls=normalize(vec3(SOL,.42));float w=1.,hiro=0.;   // できあがりは c + w*空(R)
  if(D.z<-.004){
    float t0=-O.z/D.z;vec2 p=O.xy+D.xy*t0;
    if(p.x>.03&&p.y>.03&&p.x<uB.x-.03&&p.y<uB.y-.03){gl_FragColor=vec4(.09,.10,.12,1.);return;}   // 盤の下
    float fp=t0*uPx;vec3 lo=vec3(-RIM,-RIM,-SEA-3.),hi=vec3(uB+RIM,0.),t1=(lo-O)/D,t2=(hi-O)/D,tn=min(t1,t2),tf=max(t1,t2);
    float a=max(max(tn.x,tn.y),tn.z),b=min(min(tf.x,tf.y),tf.z),kv=a>0.?clamp((b-a)/(fp*1.6),0.,1.):0.;bool ue=a<=tn.z;vec3 P=O+D*a;
    if(kv>0.&&!ue){float u=tn.x>tn.y?P.y:P.x;kv*=smoothstep(-fp,fp,P.z+SEA-(no(vec2(u*.55,uT*.35))-.42)*.62);}
    if(kv<1.){                                                     // 海
      float t=(-SEA-O.z)/D.z,far,A=1.02;vec2 m=O.xy+D.xy*t;vec3 h=vec3(0.);
      for(int i=0;i<2;i++){int n=i==0?6:13;h=nami(m,n);if(i==0){t=(-SEA+(h.x-.42)*A*.8-O.z)/D.z;m=O.xy+D.xy*t;}}
      far=smoothstep(70.,320.,length(m-uB*.5));float ft=max(t*uPx,.02),d=soto(m),gust=smoothstep(.30,.72,no(m*.055+vec2(uT*.02,uT*.013)));
      vec2 sl=h.yz*A*mix(.62,1.12,gust)*mix(1.,.55,far)+vec2(no(m*5.2+uT*vec2(.9,.5))-.5,no(m*5.2+vec2(31.,17.)-uT*vec2(.6,.8))-.5)*.17*(1.-smoothstep(.02,.16,ft));
      vec3 N=normalize(vec3(-sl,1.));R=reflect(D,N);R.z=abs(R.z);float F=.02+.98*pow(1.-max(dot(N,Vv),0.),5.);
      c=mix(vec3(.0075,.0225,.0330),vec3(.0100,.0170,.0290),uHard)+mix(vec3(.018,.068,.074),vec3(.030,.045,.062),uHard)*pow(clamp(h.x*1.25-.18,0.,1.),2.4)*(.65+.8*gust);   // 頂は薄いので、中の光が透ける
      c*=1.+.9*dot(N.xy,SOL);c+=mix(vec3(.088,.050,.026),vec3(.090,.026,.018),uHard)*pow(clamp(dot(N,normalize(vec3(SOL,.62)))*1.55-.72,0.,1.),2.2)*(.6+.7*gust);
      c=c*(1.-F)+mix(vec3(9.,4.6,1.9),vec3(8.,2.1,1.0),uHard)*pow(max(dot(R,normalize(vec3(SOL,.055))),0.),260.)*F*(1.-far*.6);w=F*1.25;hiro=.13;
      // 泡。波の頂の白波と、壁に寄せて返す波。細い筋が網目につながる
      vec2 pw=m+(vec2(no(m*.9+uT*.11),no(m*.9+vec2(9.,4.)-uT*.09))-.5)*1.5;float n1=fbm(pw*1.15+vec2(uT*.06,-uT*.05)),n2=no(m*4.3+uT*.25),ami=pow(1.-abs(2.*fbm(pw*1.9+11.-uT*.04)-1.),5.);
      float yo=.50+.30*sin(uT*.85+no(m*.33)*7.),k=d+(n1-.5)*1.15,ring=smoothstep(yo+.60,yo-.30,k)*(.34+.80*ami+.18*n2),line=exp(-pow((k-yo-.42)*4.6,2.))*.42*(.35+.9*ami);
      float awa=clamp(max(smoothstep(.66,.88,h.x+.30*(n1-.5))*(.25+.95*ami)*smoothstep(.30,.80,gust+.3*(n1-.5))*.80,max(ring,line)+smoothstep(3.4,.5,k)*ami*.40),0.,1.)*(1.-far)*.86;
      vec3 L=vec3(.215,.262,.325)+mix(vec3(.30,.165,.085),vec3(.30,.09,.06),uHard)*max(dot(N,normalize(vec3(SOL,.30))),0.)+vec3(.30,.42,.60)*uFl.x*.25;
      c=mix(c,L*(.62+.5*n2),awa);w*=1.-awa;float kage=1.-.42*exp(-max(d,0.)*1.7)*(1.-awa);c*=kage;w*=kage;   // 壁のきわは暗い
      float az=max(dot(normalize(D.xy),SOL),0.),kasu=smoothstep(90.,520.,length(m-uB*.5))*.92;w*=1.-kasu;
      c=mix(c,(vec3(.062,.080,.112)+mix(vec3(1.62,.79,.33),vec3(1.5,.33,.16),uHard)*(.10+.95*pow(az,2.6)))*.72,kasu);
    }
    if(kv>0.){                                                     // 縁石の上と、防波堤の壁
      vec3 cc,N,iro;float u,v,ton,n,nure,yami=1.,am;vec2 e=vec2(0.);
      if(ue){vec2 q=max(-p,p-uB);bool yoko=q.x>q.y;v=max(q.x,q.y);u=yoko?p.y:p.x;float id=yoko?(p.x<0.?1.:2.):(p.y<0.?3.:4.),uu=u/2.35+id*.37,fu=fract(uu)*2.35;ton=h1(floor(uu)*3.1+id*17.);
        n=fbm(p*2.6+id);float n2=no(p*13.),b2=no(p*4.7+3.),lod=1.-smoothstep(.03,.12,fp);
        e=(vec2(no(p*13.+vec2(.35,0.))-n2,no(p*13.+vec2(0.,.35))-n2)*.9+vec2(no(p*4.7+vec2(3.3,3.))-b2,no(p*4.7+vec2(3.,3.3))-b2)*1.1)*lod;
        N=normalize(vec3(-e+(yoko?vec2(p.x<0.?-1.:1.,0.):vec2(0.,p.y<0.?-1.:1.))*smoothstep(RIM-.17,RIM-.02,v+(n-.5)*.10)*.85,1.));   // 外の角は、波で丸く欠けている
        nure=clamp(smoothstep(.25,1.,v/RIM+(n-.5)*.9)*.9+.12,0.,1.);float lw=max(fp*.8,.016);am=.52;
        iro=mix(vec3(.098,.103,.112),vec3(.150,.148,.144),ton)*(.42+.98*n+.24*(no(p*31.)-.5))*mix(vec3(1.),vec3(.82,.88,.82),smoothstep(.45,.7,no(p*.9+40.)));
        yami=(1.-.82*(1.-smoothstep(.020,.020+lw*2.,min(fu,2.35-fu)+(n2-.5)*.03)))*(1.-.88*(1.-smoothstep(.045,.045+lw*2.2,v)));
        vec2 r=p-dokoro(p);float sh=clamp(dot(r,-SOL),0.,1.25);yami*=(1.-.62*smoothstep(.24,.06,length(r+SOL*sh))*(1.-sh*.45))*(1.-.45*exp(-dot(r,r)*16.));
      }else{bool xs=tn.x>tn.y;u=xs?P.y:P.x;float sg=xs?-sign(D.x):-sign(D.y),ro=-P.z/.56,row=floor(ro),uu=u/1.9+mod(row,2.)*.5+(xs?.2:.7),mz=P.z+SEA-.1;ton=h1(floor(uu)*5.+row*9.);n=fbm(vec2(u,P.z)*2.2+row);
        N=normalize(vec3(xs?vec2(sg,(n-.5)*.7):vec2((n-.5)*.7,sg),.25+(n-.5)*.5));float nr=smoothstep(1.15,.15,mz+(n-.5)*.7);nure=.35+.55*nr;am=.52;
        iro=mix(vec3(.120,.124,.128),vec3(.17,.165,.155),ton)*(.55+.7*n)*mix(vec3(1.),vec3(.46,.56,.46),nr)*.85;yami=1.-.72*(1.-smoothstep(.015,.05,min(min(fract(uu),1.-fract(uu))*1.9,min(fract(ro),1.-fract(ro))*.56)));
        iro=mix(iro,vec3(.42,.50,.60),smoothstep(.40,.0,mz+(n-.5)*.5)*smoothstep(.35,.62,no(vec2(u*5.,P.z*6.+uT*.6)))*.8);}
      cc=iro*(vec3(am,am*1.19,am*1.54)*(.45+.55*N.z)+mix(vec3(1.24,.70,.38),vec3(1.14,.40,.27),uHard)*max(dot(N,Ls),0.)+vec3(.6,.8,1.1)*uFl.x*.18)*(1.-.42*nure)*yami;
      c=mix(c,cc,kv);w=mix(w,nure*(.035+.5*pow(1.-max(dot(N,Vv),0.),5.))*yami,kv);if(kv>.5){R=reflect(D,N);R.z=abs(R.z);hiro=.05;}
    }
    if(soto(p)<.7){                                                // 係船柱。いちばん近付いた所で、縁をなめらかにする
      float t=(-O.z+.52)/D.z,dm=9.;vec2 pa=O.xy+D.xy*t;vec3 qm=vec3(0.);
      if(soto(pa)<.35){vec3 m=vec3(dokoro(mix(pa,p,.6)),0.);for(int i=0;i<16;i++){vec3 q=O+D*t-m;float dd=juu(q);if(dd<dm){dm=dd;qm=q;}if(dd<.005||t>t0)break;t+=max(dd*.9,.006);}
        float kb=clamp(1.-dm/(fp*1.1),0.,1.);if(kb>0.){vec2 e=vec2(.012,0.);float d0=juu(qm);vec3 N=normalize(vec3(juu(qm+e.xyy)-d0,juu(qm+e.yxy)-d0,juu(qm+e.yyx)-d0));float n=no(qm.xy*6.+qm.z*4.+m.xy*3.)*.7+no(qm.xy*15.+qm.z*9.)*.3;
          vec3 b3=mix(vec3(.052,.040,.036),vec3(.205,.082,.034),smoothstep(.36,.68,n))*(.7+.6*n)*(.45+.55*smoothstep(0.,.16,qm.z));
          c=mix(c,b3*(vec3(.52,.62,.80)*(.45+.55*N.z)+mix(vec3(1.24,.70,.38),vec3(1.14,.40,.27),uHard)*max(dot(N,Ls),0.)),kb);w=mix(w,.03,kb);if(kb>.5){R=reflect(D,N);R.z=abs(R.z);}}}}
  }
  c+=w*sora(R,hiro);
  vec2 u=s/uV;c*=1.-.40*smoothstep(.22,.95,dot(u,u)*2.2);c*=1.35;c=c*(1.+c*.10)/(1.+c*.72);
  gl_FragColor=vec4(pow(max(c,0.),vec3(1./2.2))+(h1(dot(gl_FragCoord.xy,vec2(.071,.113))+fract(uT))-.5)/150.,1.);}`;
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', fract = (x) => x - Math.floor(x), hash = (n) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
// 波の向きと細かさと速さ。風は沖(夕日の方)から防波堤へ吹く
const NAMI = Array.from({ length: 13 }, (_, k) => { const t = 1.12 + (fract(Math.sin(k * 127.1 + 3.7) * 43758.5453) - .5) * 2.5; return { x: Math.cos(t), y: Math.sin(t), f: .55 * 1.27 ** k, w: .95 * 1.115 ** k, k: k * 2.1 }; });

export class Umi {
  /** 置く要素の中の、いちばん奥に canvas を敷く */
  static make(host, { hard = false, canvas = document.createElement('canvas'), omosa = null } = {}) {
    let g = null; for (const k of ['webgl2', 'webgl']) try { g ??= canvas.getContext(k, { antialias: false, alpha: true, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true }); } catch { /* 使えない */ } if (!g) return null;
    // 用意を裏で進められないブラウザ(Firefox)では使わない。用意の間、画面ごと固まって、何も押せなくなるため
    if (!g.getExtension('KHR_parallel_shader_compile')) { g.getExtension('WEBGL_lose_context')?.loseContext(); return null; }
    const u = new Umi(); u.canvas = canvas; u.g = g; u.hard = +hard; u.omosa = omosa; u.#yoi();
    canvas.setAttribute('aria-hidden', 'true'); canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;z-index:-1;pointer-events:none;display:none'; host.style.isolation = 'isolate'; host.prepend(canvas);
    const t0 = performance.now(); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); u.#owaru('描く部品が失われた', performance.now() - t0 < 60000); }); return u;
  }
  /** 画の細かさ(CSSの1pxに何画素か)。重い時は自分で下げる */
  arasa = Math.min(1.25, Math.max(1, (globalThis.devicePixelRatio || 1) * .7)); dekita = false; mizu = null; saikai = 0; tomeT = 0; #umiKey = ''; #umiLast = 0; #cam = null; #key = ''; #hikari = 0; #fl = [6, 0, -1]; #id = 0; #last = 0; #osoi = 33; #kazu = 0; #totemo = 0; t = 40 + Math.random() * 200;
  #owaru(naze, omoi = false) { if (this.shinda) return; this.sumu?.(); if (omoi) this.omosa?.omoi('umi', naze); this.shinda = true; this.dekita = false; this.tomaru(); this.canvas.remove(); this.mizu?.owari(); this.mizu = null; console.warn('[抽出戦闘] 動く海をやめて、背景の絵にする:', naze); this.onshinda?.(); }
  #yoi() {
    this.sumu = this.omosa?.hajime('umi', '動く海の用意');
    const g = this.g, p = g.createProgram(), so = [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]].map(([t, s]) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); g.attachShader(p, o); return o; }); g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p);
    // 用意は裏で進めて、済むまで待つ。先に答えを聞くと、その間ずっと画面が固まる
    const x = g.getExtension('KHR_parallel_shader_compile'), t0 = performance.now(), mi = () => {
      if (this.shinda) return; if (x && !g.getProgramParameter(p, x.COMPLETION_STATUS_KHR)) { if (performance.now() - t0 > 20000) return this.#owaru('用意に20秒かかった', true); return setTimeout(mi, 60); }
      if (!g.getProgramParameter(p, g.LINK_STATUS)) return this.#owaru(so.map((o) => g.getShaderInfoLog(o)).join(' ') + g.getProgramInfoLog(p));
      g.useProgram(p); this.u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const { name } = g.getActiveUniform(p, i); this.u[name.replace('[0]', '')] = g.getUniformLocation(p, name); }
      this.p = p; g.bindBuffer(g.ARRAY_BUFFER, this.b = g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
      const nz = new Uint8Array(65536); for (let i = 0; i < 65536; i++) nz[i] = hash(i * 1.37 + 5) * 256; g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.LUMINANCE, 256, 256, 0, g.LUMINANCE, g.UNSIGNED_BYTE, nz);
      for (const [k, v] of [[g.TEXTURE_WRAP_S, g.REPEAT], [g.TEXTURE_WRAP_T, g.REPEAT], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_MIN_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v); g.uniform1i(this.u.uNz, 0);
      this.yoiMs = Math.round(performance.now() - t0); this.tameshi = true; this.#tamesu(() => { this.canvas.style.display = 'block'; this.dekita = true; this.egaku(); this.ondekita?.();
      const m = new YukaMizu(g, (ok, naze) => { if (this.shinda) return; this.sumu?.(); setTimeout(() => { if (!this.shinda) this.omosa?.karui('umi'); }, 20000); if (!ok) return console.warn('[抽出戦闘] 床の水は、今までの印のまま出す:', naze); m.shizuka = !this.#id; m.susumu(this.t); this.mizu = m; this.egaku(); this.ondekita?.(); }); });
    }; setTimeout(mi, 0);
  }
  /** 見せる前に小さい絵を描いてみて、元の大きさだと1枚に何msかかるかを見積もる。大きいまま試すと、遅いPCではそれだけで画面が止まる。
   *  まず縦横1/8、軽ければ1/4で見る。初めの1枚は組み立ての時間が混ざるので数えない。ほかの仕事で混んだだけの遅れを数えないよう、3枚のいちばん短い物を使う */
  async #tamesu(ok) {
    if (this.omosa) for (let i = 0; i < 60 && !this.#cam && !this.shinda; i++) await new Promise((r) => setTimeout(r, 50));   // 盤のカメラが届くまで
    if (this.omosa && this.#cam) {
      const c = this.#cam, kaku = async (n) => { const [w, h] = [c.viewW, c.viewH].map((v) => Math.max(8, Math.round(v * this.arasa / n))); this.canvas.width = w; this.canvas.height = h; this.#umiE(c, w, h); return this.omosa.egakiowari(this.g); };
      this.hatsuMs = Math.round(await kaku(8));
      for (const [n, dame] of [[8, 3000], [4, 500]]) {
        let m = Infinity; for (let i = 0; i < 3 && !this.shinda && (m - 9) * n * n > dame; i++) m = Math.min(m, await kaku(n)); if (this.shinda) return;
        this.mitsumori = Math.round(Math.max(0, m - 9) * n * n); if (this.mitsumori > dame) return this.#owaru(`1枚描くのに${this.mitsumori}msかかる見込み`, true);
      }
    }
    this.tameshi = false; ok();
  }
  /** 盤のカメラを受け取る。cam は { viewW, viewH, boardW, boardH, panX, panY, panZ, ortho, orthoScale, d(遠近), m(盤→画面の回転、9つ) }、cell は1マスのpx。動いていれば、盤と同じコマで描く */
  kamera(cam, cell) {
    const key = [cam.viewW, cam.viewH, cam.boardW, cam.boardH, cam.panX, cam.panY, cam.panZ, +!!cam.ortho, cam.dpr ?? 1, cell, ...cam.m].map((x) => +(+x).toFixed(4)).join(); if (key === this.#key) return; this.#key = key; this.#cam = { ...cam, cell }; this.egaku();
  }
  /** 1枚描く。umi が偽で、カメラも同じなら、海は前に描いた物を使い、床と水だけを描き直す */
  egaku(umi = true) {
    const c = this.#cam, { g, canvas, mizu } = this; if (!c || !this.dekita && !this.tameshi || c.viewW < 2 || c.viewH < 2) return;
    const W = Math.round(c.viewW * this.arasa), H = Math.round(c.viewH * this.arasa), saizu = (w, h) => { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } };
    if (!mizu) { saizu(W, H); return this.#umiE(c, W, H); }
    // 海は粗さ(arasa)どおりに描いて引き伸ばし、床と水は盤と同じ細かさで描く。床の絵がぼけないように
    const key = this.#key + W; if (umi || key !== this.#umiKey) { this.#umiKey = key; mizu.umiE(W, H); this.#umiE(c, W, H); }
    const k = Math.min(2, c.dpr ?? 1), w = Math.round(c.viewW * k), h = Math.round(c.viewH * k); saizu(w, h); mizu.egaku(c, w, h);
  }
  #umiE(c, W, H) {
    const { g, u } = this; g.disable(g.BLEND); g.useProgram(this.p); g.bindBuffer(g.ARRAY_BUFFER, this.b); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.viewport(0, 0, W, H); const m = c.m, T = this.t; g.uniform2f(u.uR, W, H); g.uniform2f(u.uV, c.viewW, c.viewH); g.uniform2f(u.uB, c.boardW / c.cell, c.boardH / c.cell); g.uniform3f(u.uE, -c.panX, -c.panY, c.d - c.panZ);
    g.uniform3f(u.uX, m[0], m[3], m[6]); g.uniform3f(u.uY, m[1], m[4], m[7]); g.uniform3f(u.uZ, m[2], m[5], m[8]); g.uniform4fv(u.uW, NAMI.flatMap((n) => [n.x, n.y, n.f, (T * n.w - n.k) % (Math.PI * 2)]));
    for (const [k, v] of [['uD', c.d], ['uS', c.orthoScale ?? 1], ['uOrtho', +!!c.ortho], ['uC', c.cell], ['uT', T % 1800], ['uHard', this.hard], ['uPx', 1 / (c.d * this.arasa)]]) g.uniform1f(u[k], v); g.uniform3f(u.uFl, this.#hikari, this.#fl[1], this.#fl[2]);
    g.drawArrays(g.TRIANGLES, 0, 3); this.maisuu = (this.maisuu ?? 0) + 1;
  }
  /** 雲の中の稲光。明るさだけを返す。強く瞬かせない */
  #inazuma(dt) { this.#fl[0] -= dt; if (this.#fl[0] < -1.3) { this.#fl[0] = (this.hard ? 5 : 9) + Math.random() * (this.hard ? 6 : 11); const a = -Math.PI / 2 + (Math.random() - .5) * 2.4; this.#fl[1] = Math.cos(a); this.#fl[2] = Math.sin(a); } const t = -this.#fl[0]; return t < 0 ? 0 : (Math.min(1, t * 9) * Math.exp(-t * 4.2) + (t > .3 ? .6 * Math.min(1, (t - .3) * 9) * Math.exp(-(t - .3) * 3.6) : 0)) * (this.hard ? .85 : .6); }
  /** 動かし始める。1秒に30枚まで。追い付かないPCでは、画を粗くし、それでも駄目なら止め絵にする(カメラが動いた時だけ描く) */
  ugoku() {
    if (this.#id || this.shinda || matchMedia('(prefers-reduced-motion: reduce)').matches) return this; this.#last = 0;
    const step = (now) => { this.#id = requestAnimationFrame(step); if (document.hidden || !this.#cam || !this.dekita || !this.canvas.isConnected) { this.#last = 0; return; } if (!this.#last) { this.#last = now; return; } const isogu = this.mizu?.isogu, dt = now - this.#last; if (this.tomeE && this.mizu && this.saikai < 3 && now - this.tomeT > 20000) { this.saikai++; this.tomeE = false; this.#osoi = 33; this.#kazu = 0; this.arasa = Math.max(.7, this.arasa); }   // 頭脳が考えている間など、一時だけ重かった時は、しばらくしてまた動かす
      if (this.tomeE && !isogu) { this.#last = now; return; } if (dt < (this.mizu?.hayai ? 10 : 31)) return; this.#last = now;   // 水が湧く間と電気の間は、水だけ細かく描く
      this.t += Math.min(dt, 100) / 1000; this.mizu?.susumu(this.t); const umi = !this.tomeE && now - this.#umiLast >= 31; if (umi) { this.#hikari = this.#inazuma(Math.min(.4, (now - this.#umiLast) / 1000)); this.#umiLast = now; } this.egaku(umi);
      if (dt < 100) this.#totemo = Math.max(0, this.#totemo - .25); else if (dt >= 400 && !this.tomeE && ++this.#totemo > 7) return this.#owaru('1枚に0.4秒より長くかかり続けた', true);   // とても遅いPCは、下の平均には入らない
      if (dt < 400 && !isogu && !this.tomeE) { this.#osoi += (dt - this.#osoi) * .06; if (++this.#kazu > 45 && this.#osoi > 58) { this.#kazu = 0; this.#osoi = 33; if (this.arasa > .5) this.arasa = Math.max(.5, this.arasa * .7); else { console.warn('[抽出戦闘] 海を止め絵にする(追い付かない)'); this.tomeE = true; this.tomeT = now; this.#hikari = 0; if (!this.mizu) this.tomaru(); } } } };
    this.#id = requestAnimationFrame(step); return this;
  }
  /** 水のマスや床の絵が変わった後に呼ぶ。動きを止めている間も、変わった物だけは出す */
  mizuKawatta() { if (this.mizu?.kawatta && (!this.#id || this.tomeE)) { this.mizu.susumu(this.t); this.egaku(false); } }
  tomaru() { cancelAnimationFrame(this.#id); this.#id = 0; }
}
