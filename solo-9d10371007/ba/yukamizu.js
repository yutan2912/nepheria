// 盤の床の絵と、マスに残る水(潮溜まり)。海(umi.js)と同じ canvas に、海→床→水 の順で重ねる。盤の canvas はこの上に来るので、マスの線と駒は水の上に見える。
// 水の見た目は、VFX支部の合格した部品(潮溜まりの部品4.js の「寄せ」、水面の帯電は同じ部品の zap)の写し。値を変える時は、合格した動画と見比べる。
// 水のマスごとの量は、毎回ここ(JS)で計算して小さい画に書き、GLSL はそれを読むだけ。何マスでも、いつ増えても減っても同じ描き方で済み、隣の水とは自動でつながる。
// 揺れは6秒で1周の sin/cos だけで動かすので、何ラウンド残しても継ぎ目が無い
// 使い方: m.masu([[x,y],…]) 今の水のマス / m.tai([[id,x,y],…]) 帯電して水の上に居る人 / m.den(x,y) そこから電流が走る / m.okure = (マス) => ({ ms, kanmuri }) 技の演出に合わせて、湧くのを遅らせる・冠を出さない / m.nobasu((マス) => 真偽, ms) 湧きかけの水を待たせ直す
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const NOISE = `precision highp float;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
`;
// 盤のマスの座標から画面へ。床と水で同じ物を使う。遠近は w で渡し、GPU に正しく伸ばしてもらう
const VBAN = 'attribute vec2 p;uniform mat3 uH;varying vec2 g;void main(){g=p;vec3 q=uH*vec3(p,1.);gl_Position=vec4(q.xy,0.,q.z);}';
const VMEN = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FMEN = 'precision highp float;varying vec2 v;uniform sampler2D uE;void main(){gl_FragColor=vec4(texture2D(uE,v).rgb,1.);}';
const FYUKA = 'precision highp float;varying vec2 g;uniform sampler2D uE;uniform vec2 uB;void main(){gl_FragColor=texture2D(uE,g/uB);}';
export const ZMAX = 8;
const FMIZU = NOISE + `varying vec2 g;uniform sampler2D uM;uniform vec2 uB;uniform float t,uHiku,uKoma,uPx;uniform vec4 uZ[${ZMAX}];uniform vec2 uZb[${ZMAX}];
vec2 cyc(float ph){return vec2(cos(t*1.0471976+ph),sin(t*1.0471976+ph));}
float cov(float a,float s){return smoothstep(-s,s,a);}
vec4 yomu(vec2 c,float dan){return texture2D(uM,(c+vec2(1.5,1.5+dan*(uB.y+2.)))/vec2(uB.x+2.,(uB.y+2.)*2.));}
float omo(vec2 d){return (cov(d.x,.36)-cov(d.x-1.,.36))*(cov(d.y,.36)-cov(d.y-1.,.36));}
// 水のマスの塊をなめらかに繋いだ濃さ(x)と、引いている度合い(y)と、いちばん濃いマスに届く電気の番号(z。2進の1桁が1つ)
vec3 ike(vec2 q){vec2 b=floor(q),r=vec2(0.),k=b;float mo=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 c=b+vec2(float(i),float(j));vec4 m=yomu(c,0.);float o=(m.r*65280.+m.g*255.)/65535.*1.5*omo(q-c);r+=vec2(o,o*m.a);if(o>mo){mo=o;k=c;}}return vec3(r.x,r.y/max(r.x,1e-4),floor(yomu(k,1.).g*255.+.5));}
// 引いた後の濡れ跡。0.55秒前の水の濃さ(x)と、乾いた度合い(y)
vec2 ato(vec2 q){vec2 b=floor(q),r=vec2(0.);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 c=b+vec2(float(i),float(j));float o=yomu(c,0.).b*1.5*omo(q-c);r+=vec2(o,o*yomu(c,1.).r);}return vec2(r.x,r.y/max(r.x,1e-4));}
vec2 h2(vec2 p){return vec2(hash(p+3.1),hash(p+17.7));}
float web(vec2 p,float ph){p+=(vec2(noise(p*.8+ph),noise(p*.8+ph+5.))-.5)*1.1+vec2(sin(p.y*2.3+t*1.0471976+ph),cos(p.x*2.1-t*1.0471976+ph))*.13;vec2 b=floor(p);float a=9.,c=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 e=b+vec2(float(i),float(j)),z=e+.5+.36*sin(t*1.0471976+6.283*h2(e+ph))-p;float d=length(z);if(d<a){c=a;a=d;}else c=min(c,d);}float w=c-a;return exp(-w*13.)+.30*exp(-w*4.5);}
float net(vec2 p){float a=0.,b=0.;for(int i=0;i<2;i++){float w=i==0?web(p*2.1,0.):web(p*3.3+4.,2.4);if(i==0)a=w;else b=w;}return (a*.62+b*.30+a*b*.9)*(.45+.9*smoothstep(.30,.68,noise(p*.9+3.)));}
float vein(vec2 p,float k){vec2 w=vec2(fbm(p*1.6+k*3.7),fbm(p*1.6+k*5.1+9.))*1.5;float a=abs(noise(p*1.5+w+k*7.3)-.5),b=abs(noise(p*3.4+w*1.6+k*2.9)-.5);return exp(-a*62.)+.55*exp(-b*48.)*smoothstep(.16,.0,a)+.10*exp(-a*12.);}
// 水面を走る電気。uZ = 場所、始まってからの秒、届く半径。uZb = (1なら電流、0なら帯電した人の足元), 消えていく度合い
vec3 zap(float d,float todoku){vec3 o=vec3(0.);for(int i=0;i<${ZMAX};i++){vec4 z=uZ[i];float q=z.z,big=uZb[i].x,l=distance(g,z.xy);if(q<0.||l>z.w||mod(floor(todoku/exp2(float(i))+.01),2.)<.5)continue;
  float k=q<.45?floor(t*uKoma*1.8):floor(t*uKoma)+50.,fr=smoothstep(0.,.35,q*13.-l),am=exp(-q*3.6)*1.35+.78+.40*hash(vec2(k,float(i)+3.)),pt=mix(1.,smoothstep(.26,.50,noise(g*1.1+floor(t*uKoma*.5)*3.1)),smoothstep(.3,.8,q)*big),v=vein(g*1.15,k+float(i)*11.)*pt,sh=exp(-abs(d-.05)*26.)*smoothstep(.40,.62,noise(g*4.+k*3.));
  fr*=uZb[i].y*mix(smoothstep(z.w,z.w*.45,l),1.,big);float x=(v+sh*.9)*am*fr;o+=mix(vec3(1.,.66,.10),vec3(1.,.96,.76),smoothstep(.45,1.25,x))*x*1.25+vec3(1.,.70,.18)*(exp(-q*8.)*.28+.075)*fr;}return o;}
vec2 slope(vec2 p){vec2 r=vec2(0.),a=cyc(0.)*.22,b=cyc(2.)*.20;for(int i=0;i<4;i++){vec2 e=i==0?vec2(.035,0.):i==1?vec2(-.035,0.):i==2?vec2(0.,.035):vec2(0.,-.035),q=p+e;r+=sign(e)*(fbm(q*1.7+a)+.45*fbm(q*4.1+b));}return r/.07;}
void main(){
  float br=.5+.5*sin(t*1.0471976);vec2 wb=vec2(noise(g*1.7),noise(g*1.7+9.))-.5,w2=vec2(fbm(g*5.),fbm(g*5.+4.))-.47,sg=g+wb*.20+w2*.07;vec3 fe=ike(sg);
  float e=fe.y,d=fe.x-.33-.035*br-e*(.10+.55*smoothstep(.35,.65,noise(g*2.7+4.))),d0=-1.;
  if(uHiku>.5){vec2 a=ato(sg+w2*.25);d0=a.x-.45-.5*a.y*(.6+.8*noise(g*3.1));}
  if(max(d,d0)<-.12)discard;
  float in_=smoothstep(-.012,.02,d),deep=smoothstep(.02,.58,d);vec2 s=slope(g);
  vec3 c=mix(vec3(.05,.33,.37),vec3(.004,.075,.155),deep);c*=.80+.45*fbm(g*1.1+s*.1);float n=net(g+s*.07);c+=vec3(.20,.74,.74)*n*mix(.62,.40,deep);
  float sp=pow(max(dot(normalize(vec3(-s*.42,1.)),normalize(vec3(.30,-.42,.86))),0.),90.);c+=vec3(.70,.95,1.)*sp*.12;
  float bub=fbm(g*9.+cyc(1.)*.12),l1=exp(-pow((d-.012)*46.,2.))*smoothstep(.30,.62,bub+.10),l2=exp(-pow((d-.13-.05*br-(bub-.5)*.10)*30.,2.))*smoothstep(.42,.66,noise(g*3.1+2.))*.55,sw=exp(-max(d,0.)*15.)*.16*bub;float foam=clamp(l1+l2+sw,0.,1.)*max(in_,smoothstep(-.03,0.,d));
  float ph=fract(dot(g,vec2(.150,.085))+(noise(g*1.3)-.5)*.10-t/6.),cr=exp(-pow((ph-.5)*26.,2.)),tr=smoothstep(.30,.5,ph)*step(ph,.5);c+=vec3(.30,.80,.82)*(cr*(.25+.75*smoothstep(.35,.7,bub))*.60+tr*n*.40);foam=clamp(foam+cr*smoothstep(.52,.70,bub)*.45*in_,0.,1.);
  float a=mix(.50,.88,deep)*in_,wet=max(smoothstep(-.12,.0,d),smoothstep(.0,.55,d0)*smoothstep(.44,.66,fbm(g*2.6+11.))*.34)*(1.-in_)*.42;foam*=1.-.70*e;
  vec3 r=(c*mix(.72,1.,deep)*in_+vec3(.72,.93,.95)*foam*.80)*1.08+zap(d,fe.z)*in_;   // 1.08 は、見本の光のにじみの分
  float px=uPx*gl_FragCoord.w,gw=clamp(px*.022,1.1,2.4);vec2 gl=(.5-abs(fract(g)-.5))*px;r+=vec3(.14,.28,.31)*max(smoothstep(gw+.6,gw-.6,gl.x),smoothstep(gw+1.1,gw-.3,gl.y))*in_*smoothstep(.05,.4,d);   // マスの線。盤の線は暗く、濃い水の上では沈むので、下に淡い線を敷く
  float m=max(r.r,max(r.g,r.b));if(m>1.)r=mix(r/m,vec3(1.),.7*(1.-exp(-(m-1.)*.45)));
  gl_FragColor=vec4(r,max(max(a,foam*.80),wet));}`;
// 湧いた時の水の冠(部品4)。big は3×3の塊
const VKAN = 'attribute vec2 p;uniform vec4 uR;varying vec2 v;void main(){v=p;gl_Position=vec4(uR.xy+p*uR.zw,0.,1.);}';
const FKAN = NOISE + `varying vec2 v;uniform float q,sd,big;void main(){vec2 p=v;float z=q/.52,H0=1.-exp(-q*19.)-smoothstep(.22,1.,z);vec4 o=vec4(0.);if(z>=1.)discard;for(int k=0;k<3;k++){float sg=k==0?1.:k==1?0.:-1.,in1=k==1?1.:0.,R=mix(.34+.42*(1.-exp(-q*7.)),.17+.24*(1.-exp(-q*7.)),in1),H=max(H0,0.)*mix(1.22,1.45,in1),y0=(p.y+.54)/max(H,.02),fl=R*(1.+mix(.16+.35*z,-.30+.5*z,in1)*clamp(y0,0.,1.)),u=p.x/fl;if(abs(u)>=1.)continue;
  float an=asin(u)*1.5+(k==0?20.:0.),cy=-.54+sg*sqrt(1.-u*u)*R*.40,lb=.5+.5*sin(an*mix(mix(6.,9.,big),mix(4.,5.5,big),in1)+sd+2.2*noise(vec2(an*2.+sd,1.))),n=noise(vec2(an*2.3+sd,sd)),h=H*(.20+.20*n+.34*pow(lb,2.2)*(.35+n))*mix(.55,1.,sqrt(1.-u*u))+.004,y=(p.y-cy)/h;if(y<0.||y>1.04)continue;
  float m=smoothstep(1.04,.96,y),st=fbm(vec2(an*3.+sd,y*1.3-q*5.)),rim=exp(-pow((y-.93)*9.,2.))*(.45+.55*lb),tear=smoothstep(z*1.25-.35,z*1.25-.10,st+.32*lb+.12),a=(.20+.34*st+.10*y)*tear+rim*.70*smoothstep(z*1.1-.30,z*1.1,lb+.15);a=clamp(a,0.,.92)*m*(1.-smoothstep(.72,1.,z));
  vec3 c=mix(vec3(.03,.27,.37),vec3(.24,.70,.76),smoothstep(.35,.75,st))+vec3(.60,.68,.66)*rim+vec3(.5,.6,.6)*smoothstep(.62,.72,st)*.35;o=vec4(c*a,a)+o*(1.-a);}gl_FragColor=min(o,1.);}`;
// 粒(しぶきと火花)。長い辺の四角い点に、伸びた粒を描く
const VTSUBU = 'attribute vec2 p;attribute vec4 a,b;uniform vec2 uV;varying vec4 c;varying vec3 r;void main(){c=b;r=vec3(cos(a.z),sin(a.z),a.w);gl_PointSize=a.x;gl_Position=vec4(p.x/uV.x*2.-1.,1.-p.y/uV.y*2.,0.,1.);}';
const FTSUBU = 'precision highp float;varying vec4 c;varying vec3 r;void main(){vec2 p=gl_PointCoord*2.-1.;p=vec2(p.x*r.x+p.y*r.y,(p.y*r.x-p.x*r.y)*r.z);float d=max(0.,1.-length(p));gl_FragColor=vec4(c.rgb*d*d*2.,d*c.a);}';

export class YukaMizu {
  dekita = false; shizuka = false; okure = null; #m = new Map(); #z = []; #kan = []; #tsubu = []; #mada = true; #mou = false; #kawatta = true; #n = 0; #B = [0, 0]; #t = 0; #yuka = null; #W = 0; #H = 0; #mae = null; #maeDe = false; #hi = 0;
  /** done(真偽) は、用意ができた時か、だめだった時に1度だけ呼ばれる */
  constructor(g, done) {
    this.g = g; const x = g.getExtension('KHR_parallel_shader_compile'), t0 = performance.now(), kumi = { men: [VMEN, FMEN], yuka: [VBAN, FYUKA], mizu: [VBAN, FMIZU], kan: [VKAN, FKAN], tsubu: [VTSUBU, FTSUBU] };
    const P = this.P = {}; for (const [k, src] of Object.entries(kumi)) { const p = g.createProgram(), so = src.map((s, i) => { const o = g.createShader(i ? g.FRAGMENT_SHADER : g.VERTEX_SHADER); g.shaderSource(o, s); g.compileShader(o); g.attachShader(p, o); return o; }); ['p', 'a', 'b'].forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p); P[k] = { p, so }; }
    const mi = () => {
      if (g.isContextLost()) return done(false, '描く部品が失われた'); const a = Object.values(P);
      if (x && a.some(({ p }) => !g.getProgramParameter(p, x.COMPLETION_STATUS_KHR))) return performance.now() - t0 > 20000 ? done(false, '用意に20秒かかった') : setTimeout(mi, 60);
      for (const o of a) { if (!g.getProgramParameter(o.p, g.LINK_STATUS)) return done(false, o.so.map((s) => g.getShaderInfoLog(s)).join(' ') + g.getProgramInfoLog(o.p)); for (let i = 0, n = g.getProgramParameter(o.p, g.ACTIVE_UNIFORMS); i < n; i++) { const { name } = g.getActiveUniform(o.p, i); o[name.replace('[0]', '')] = g.getUniformLocation(o.p, name); } }
      const buf = (d) => { const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); if (d) g.bufferData(g.ARRAY_BUFFER, new Float32Array(d), g.STATIC_DRAW); return b; };
      this.bMen = buf([-1, -1, 1, -1, -1, 1, 1, 1]); this.bYuka = buf(); this.bMizu = buf(); this.bTsubu = buf();
      this.umiT = this.#te(1, g.LINEAR); this.fb = g.createFramebuffer(); this.masuT = this.#te(3, g.NEAREST); this.yoiMs = Math.round(performance.now() - t0); this.dekita = true; done(true);
    }; setTimeout(mi, 0);
  }
  /** 口(1〜3)に、絵の入れ物を1つ作る。口0は海の物 */
  #te(k, f) { const g = this.g, t = g.createTexture(); g.activeTexture(g.TEXTURE0 + k); g.bindTexture(g.TEXTURE_2D, t); for (const [a, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MAG_FILTER, f], [g.TEXTURE_MIN_FILTER, f]]) g.texParameteri(g.TEXTURE_2D, a, v); g.activeTexture(g.TEXTURE0); return t; }
  /** 海を描く先(画の外の置き場)を、その大きさで用意する */
  umiE(W, H) { const g = this.g; if (this.#W !== W || this.#H !== H) { this.#W = W; this.#H = H; g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.umiT); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, W, H, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.activeTexture(g.TEXTURE0); g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.umiT, 0); } else g.bindFramebuffer(g.FRAMEBUFFER, this.fb); }
  /** 床の絵(盤が使うのと同じ ImageBitmap)。同じ物なら何もしない。描ける時は真 */
  yuka(e) {
    if (!this.dekita || !e?.width) return !!this.#yuka; if (this.#yuka === e) return true; const g = this.g, two = typeof WebGL2RenderingContext !== 'undefined' && g instanceof WebGL2RenderingContext;
    g.activeTexture(g.TEXTURE2); if (this.yukaT) g.deleteTexture(this.yukaT); this.yukaT = this.#te(2, g.LINEAR); g.activeTexture(g.TEXTURE2); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, e);
    if (two || !(e.width & e.width - 1 || e.height & e.height - 1)) { g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); } g.activeTexture(g.TEXTURE0); this.#yuka = e; this.#kawatta = true; return true;
  }
  yukaNashi() { if (this.#yuka) { this.#yuka = null; this.#kawatta = true; } }
  /** 今、水の在るマス。前と比べて、増えたマスは湧き、減ったマスは引く。初めて呼ばれた時に在った物(読み込み直しなど)は、もう湧いた後として置く */
  masu(list) {
    const t = this.#t, ima = new Map(list.map((c) => [c[0] + ',' + c[1], c])), fue = [...ima].filter(([k]) => !(this.#m.get(k)?.O === Infinity)).map(([k, c]) => [k, c]), hetta = [...this.#m].filter(([k, c]) => c.O === Infinity && !ima.has(k)).map(([, c]) => c);
    if (!fue.length && !hetta.length) { this.#mada = false; return; }
    if (this.#mada || this.shizuka) { for (const [k, [x, y]] of fue) this.#m.set(k, { x, y, T: -99, O: Infinity, T1: 0 }); for (const c of hetta) this.#m.delete(c.x + ',' + c.y); }
    else {
      for (const ko of katamari(fue.map(([, c]) => c))) {   // つながった塊ごとに、真ん中から外へ湧く
        const o = this.okure?.(ko) ?? {}, T = t + (o.ms ?? 0) / 1000, xs = ko.map((c) => c[0]), ys = ko.map((c) => c[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), san = ko.length === 9 && Math.max(...xs) - x0 === 2 && Math.max(...ys) - y0 === 2, [sx, sy] = san ? [x0 + 1, y0 + 1] : ko[0];
        for (const [x, y] of ko) { const d = Math.hypot(x - sx, y - sy) * (san ? .035 : .07); this.#m.set(x + ',' + y, { x, y, T: T + d, O: Infinity, T1: 0 }); if (!san && o.kanmuri !== false) this.#waku(x + .5, y + .5, T + d, 0); }
        if (san && o.kanmuri !== false) this.#waku(sx + .5, sy + .5, T, 1);
      }
      for (const ko of katamari(hetta.map((c) => [c.x, c.y, c]))) { const mx = ko.reduce((n, c) => n + c[0], 0) / ko.length, my = ko.reduce((n, c) => n + c[1], 0) / ko.length, r = Math.max(1, ...ko.map((c) => Math.hypot(c[0] - mx, c[1] - my))); for (const [x, y, c] of ko) { c.O = t; c.T1 = t + (ko.length > 1 ? .60 - .57 * Math.hypot(x - mx, y - my) / r : .05); } }   // 外のマスから引く
    }
    this.#mada = false; for (const z of this.#z) if (!z.big) z.ko = this.#tsunagari(z.x, z.y); this.#hen();
  }
  /** 冠1つと、しぶき。値は部品4のまま(1マスの幅98pxが元) */
  /** 湧き始めたばかりか、まだ湧いていない水のうち iru([x,y]) の物を、あと ms 待たせる。水の冠も出さない */
  nobasu(iru, ms) {
    const t = this.#t, l = [...this.#m.values()].filter((c) => c.O === Infinity && t - c.T < .3 && iru([c.x, c.y])); if (!l.length) return; const T0 = Math.min(...l.map((c) => c.T));
    const uchi = (p, r) => p.T > t - .3 && l.some((c) => Math.abs(c.x + .5 - p.u) < r && Math.abs(c.y + .5 - p.v) < r); this.#kan = this.#kan.filter((k) => !uchi(k, .1)); this.#tsubu = this.#tsubu.filter((p) => !p.mae || !uchi(p, .9));
    for (const c of l) c.T = t + ms / 1000 + c.T - T0; this.#kawatta = true;
  }
  #waku(u, v, T, big) { this.#kan.push({ u, v, T, big, sd: (this.#n += 5.3) % 97 }); for (let i = 0; i < (big ? 260 : 70); i++) { const r = Math.random, n = big ? 2.7 : 1, a = r() * 6.283, sp = r() * (big ? 210 : 120), up = (big ? 420 : 300) + r() * (big ? 640 : 420); this.#tsubu.push({ u: u + (r() - .5) * n * .8, v: v + (r() - .5) * n * .8, T: T + r() * .1, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .45 - up, g: 2000, life: 2 * up / 2000, z: 3.5 + r() ** 3 * (big ? 12 : 9), mae: 1 }); } }
  /** 水のマスの並びが変わった。描く所(水のマスと、その縁0.34マス)を作り直す */
  #hen() { const q = []; for (const [k, i, j] of this.#ko()) { const x = k[0] + i / 3, y = k[1] + j / 3, X = x + 1 / 3, Y = y + 1 / 3; q.push(x, y, X, y, x, Y, X, y, X, Y, x, Y); } const g = this.g; g.bindBuffer(g.ARRAY_BUFFER, this.bMizu); g.bufferData(g.ARRAY_BUFFER, new Float32Array(q), g.DYNAMIC_DRAW); this.nMizu = q.length / 2; this.#kawatta = true; }
  *#ko() { const mita = new Set(); for (const { x, y } of this.#m.values()) for (let i = -1; i < 4; i++) for (let j = -1; j < 4; j++) { const X = x * 3 + i, Y = y * 3 + j, k = X + ',' + Y; if (mita.has(k)) continue; mita.add(k); yield [[0, 0], X, Y]; } }
  aru(x, y) { return this.#m.get(Math.floor(x) + ',' + Math.floor(y))?.O === Infinity; }
  get kazu() { return this.#m.size; }
  /** 帯電していて、水の上に居る人。居る間、足元の水面が帯電する */
  tai(list) {
    const on = new Map(list.filter(([, x, y]) => this.aru(x, y)).map((a) => [a[0], a]));
    for (const z of this.#z) if (z.id !== undefined) { const a = on.get(z.id); if (a) { on.delete(z.id); if (z.x !== a[1] || z.y !== a[2] || z.end !== Infinity) { z.x = a[1]; z.y = a[2]; z.end = Infinity; z.ko = this.#tsunagari(z.x, z.y); this.#kawatta = true; } } else if (z.end === Infinity) z.end = this.#t + .4; }
    for (const [id, x, y] of on.values()) this.#z.push({ id, x, y, T: this.#t, r: 1.9, big: 0, end: Infinity, ko: this.#tsunagari(x, y) });
  }
  #tsunagari(x, y) { return katamari([...this.#m.values()].filter((c) => c.O === Infinity).map((c) => [c.x, c.y])).find((k) => k.some((c) => c[0] === Math.floor(x) && c[1] === Math.floor(y))) ?? []; }
  /** マス(x,y)の水から電流が走り、つながった水ぜんぶに広がる。水の上でなければ何もしない */
  den(x, y, ms = 2700) {
    if (!this.aru(x, y)) return false; const ko = this.#tsunagari(x, y), r = Math.min(16, Math.max(...ko.map((c) => Math.hypot(c[0] + .5 - x, c[1] + .5 - y))) + 1.2);
    const mae = this.#z.find((z) => z.big && Math.abs(z.x - x) + Math.abs(z.y - y) < .1 && this.#t - z.T < .3); if (mae) return true; this.#z.push({ x, y, T: this.#t, r, big: 1, end: this.#t + ms / 1000, ko }); return true;
  }
  /** 湧く・引く・電気の間は真。その間は細かく描く */
  get isogu() { return this.#mou || this.#ugoku; }   // 動きが済んだ後も1枚だけ描いて、落ち着いた姿を残す
  get #ugoku() { const t = this.#t; return this.#kan.length > 0 || this.#tsubu.length > 0 || this.#z.length > 0 || [...this.#m.values()].some((c) => c.O < Infinity || t - c.T < 1.4); }
  /** 湧く・しぶく・引く間と、電流が走り始めた間は真。その間だけ、1秒に60枚描く */
  get hayai() { const t = this.#t; return this.#kan.length > 0 || this.#tsubu.some((p) => p.mae) || this.#z.some((z) => z.big && t - z.T < 1) || [...this.#m.values()].some((c) => c.O < Infinity || t - c.T < 1.4); }
  get kawatta() { return this.#kawatta; }
  /** 時を進める。t は海と同じ時計(秒)。地図の小さい画も、動いている間だけ書き直す */
  susumu(t) {
    const dt = clamp(t - this.#t, 0, .1); this.#t = t; let kieta = false; for (const [k, c] of this.#m) if (t > c.O + 2.3) { this.#m.delete(k); kieta = true; } if (kieta) this.#hen();
    this.#kan = this.#kan.filter((k) => t < k.T + .52); this.#tsubu = this.#tsubu.filter((p) => t < p.T + p.life); this.#z = this.#z.filter((z) => t < z.end);
    // 火花: 帯電した水面から小さく跳ねる。帯電した人の足元で1秒に26、電流の間は広さに合わせて増やす
    for (const z of this.#z) { z.hi = (z.hi ?? 0) + dt * (z.big ? Math.min(120, 26 + 6 * z.ko.length) : 26); while (z.hi >= 1) { z.hi--; const r = Math.random; let u, v; if (z.big) { const c = z.ko[Math.floor(r() * z.ko.length)]; u = c[0] + .1 + r() * .8; v = c[1] + .1 + r() * .8; } else { u = z.x + (r() - .5) * 1.1; v = z.y + (r() - .5) * 1.1; } if (this.aru(u, v)) this.#tsubu.push({ u, v, T: t, vx: (r() - .5) * 170, vy: -90 - r() * 190, g: 660, life: .16 + r() * .22, z: 4 + r() * 5, hi: 1 }); } }
    if (this.#tsubu.length > 1500) this.#tsubu.splice(0, this.#tsubu.length - 1500);
  }
  #chizu(bw, bh) {   // マスごとの値。上の段 = 水の量(2つの数で細かく)、0.55秒前の量(濡れ跡)、引いた度合い。下の段 = 濡れ跡の乾き。外側に1マスずつ空きを付ける
    const w = bw + 2, h = bh + 2, d = new Uint8Array(w * h * 8), t = this.#t, ryo = (c, t) => { const q = t - c.T; return q <= 0 ? 0 : (1 - Math.exp(-q * 24)) * (1 + .34 * Math.exp(-q * 5) * Math.cos(q * 17)) * (1 - (c.O < Infinity ? sstep(c.T1, c.T1 + .95, t) : 0)); };
    this.hiku = 0; for (const c of this.#m.values()) { const i = ((c.y + 1) * w + c.x + 1) * 4, o = Math.round(clamp(ryo(c, t) / 1.5) * 65535); if (c.x < 0 || c.y < 0 || c.x >= bw || c.y >= bh) continue; d[i] = o >> 8; d[i + 1] = o & 255; if (c.O < Infinity) { this.hiku = 1; d[i + 2] = clamp(ryo(c, t - .55) / 1.5) * 255; d[i + 3] = sstep(c.O, c.O + .9, t) * 255; d[i + w * h * 4] = sstep(c.O + .7, c.O + 1.75, t) * 255; } }
    this.#z.slice(-ZMAX).forEach((z, n) => { for (const [x, y] of z.ko ?? []) if (x >= 0 && y >= 0 && x < bw && y < bh) d[(w * h + (y + 1) * w + x + 1) * 4 + 1] |= 1 << n; });   // 電気は、つながった水にだけ届く
    const g = this.g; g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, this.masuT); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h * 2, 0, g.RGBA, g.UNSIGNED_BYTE, d); g.activeTexture(g.TEXTURE0);
  }
  #tsukau(k, b, stride = 0) { const g = this.g; g.useProgram(this.P[k].p); g.bindBuffer(g.ARRAY_BUFFER, b); g.vertexAttribPointer(0, 2, g.FLOAT, false, stride, 0); return this.P[k]; }
  /** 海→床→水→火花 を、canvas(幅W 高さH)に描く。c は盤のカメラ(umi.js の kamera と同じ物)。湧いている間は、駒より手前の canvas に冠としぶきも描く */
  egaku(c, W, H) {
    const { g } = this, bw = Math.round(c.boardW / c.cell), bh = Math.round(c.boardH / c.cell), { cell, m, viewW, viewH } = c, t = this.#t;
    // マス(x,y) → 画面の px に w を掛けた物。盤の投影と同じ式
    const jiku = (i) => { const a = m[i * 3] * cell, b = m[i * 3 + 1] * cell; return [a, b, -a * c.boardW / cell / 2 - b * c.boardH / cell / 2 + [c.panX, c.panY, c.panZ][i]]; }, X = jiku(0), Y = jiku(1), Z = jiku(2), s = c.orthoScale ?? 1, w3 = c.ortho ? [0, 0, 1 / s] : Z.map((v, i) => (i === 2 ? 1 : 0) - v / c.d);
    this.gamen = (u, v) => { const w = w3[0] * u + w3[1] * v + w3[2]; return [(X[0] * u + X[1] * v + X[2]) / w + viewW / 2, (Y[0] * u + Y[1] * v + Y[2]) / w + viewH / 2, w]; };
    const hm = new Float32Array([0, 1, 2].flatMap((i) => [X[i] * 2 / viewW, -Y[i] * 2 / viewH, w3[i]]));
    if (this.#kawatta || this.isogu || this.#B[0] !== bw || this.#B[1] !== bh) { if (this.#B[0] !== bw || this.#B[1] !== bh) { this.#B = [bw, bh]; g.bindBuffer(g.ARRAY_BUFFER, this.bYuka); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, bw, 0, 0, bh, bw, bh]), g.STATIC_DRAW); } this.#chizu(bw, bh); }
    this.#kawatta = false; this.#mou = this.#ugoku; g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); g.enableVertexAttribArray(0);
    if (this.#kan.length || this.#tsubu.some((p) => p.mae)) this.#maeE(c, W, H); else if (this.#maeDe) { this.#maeDe = false; this.#mae.canvas.style.display = 'none'; }
    g.disable(g.BLEND); let p = this.#tsukau('men', this.bMen); g.uniform1i(p.uE, 1); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    if (this.#yuka) { p = this.#tsukau('yuka', this.bYuka); g.uniform1i(p.uE, 2); g.uniform2f(p.uB, bw, bh); g.uniformMatrix3fv(p.uH, false, hm); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
    if (this.#m.size) {
      g.enable(g.BLEND); g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_ALPHA, g.ZERO, g.ONE); p = this.#tsukau('mizu', this.bMizu); g.uniform1i(p.uM, 3); g.uniform2f(p.uB, bw, bh); g.uniform1f(p.t, t % 600); g.uniform1f(p.uHiku, this.hiku); g.uniform1f(p.uPx, cell * s); g.uniform1f(p.uKoma, this.yurui ? 3 : 11); g.uniformMatrix3fv(p.uH, false, hm);
      const z = new Float32Array(ZMAX * 4).fill(-1), b = new Float32Array(ZMAX * 2); this.#z.slice(-ZMAX).forEach((o, i) => { z.set([o.x, o.y, t - o.T, o.r], i * 4); b.set([o.big, o.end === Infinity ? 1 : clamp((o.end - t) / (o.big ? .55 : .4))], i * 2); }); g.uniform4fv(p.uZ, z); g.uniform2fv(p.uZb, b); g.drawArrays(g.TRIANGLES, 0, this.nMizu); this.#tsubuE((o) => !o.mae, c, W); g.disable(g.BLEND);
    }
  }
  /** そのマスでの、1マスの長さ(画面のpx) ÷ 98。冠と粒の大きさは、部品4の見本(1マス98px)に合わせてある */
  #ookisa(u, v, c) { return c.cell / this.gamen(u, v)[2] / 98; }
  #tsubuE(f, c, W) {
    const a = [], t = this.#t, k = W / c.viewW; for (const p of this.#tsubu) { const q = t - p.T; if (q < 0 || !f(p)) continue; const [x, y] = this.gamen(p.u, p.v), s = this.#ookisa(p.u, p.v, c), wy = p.vy + p.g * q, v = Math.hypot(p.vx, wy), mi = p.z + v / 60 * (p.hi ? 1.9 : 1 + Math.min(1.5, v / 420)), ko = clamp(q / p.life), n = p.hi ? 1.6 * (1 - ko) : .62;
      a.push(x + p.vx * q * s, y + (p.vy * q + p.g / 2 * q * q) * s, Math.max(1.5, mi * s * k), 0, Math.atan2(wy, p.vx), mi / p.z, ...(p.hi ? [1, .82, .32] : [.55, .92, .96]).map((e) => e * n), p.hi ? 0 : .8 * (1 - clamp((ko - .85) / .15))); }
    if (!a.length) return; const { g } = this, r = this.P.tsubu; g.useProgram(r.p); g.bindBuffer(g.ARRAY_BUFFER, this.bTsubu); g.bufferData(g.ARRAY_BUFFER, new Float32Array(a), g.DYNAMIC_DRAW); g.enableVertexAttribArray(1); g.enableVertexAttribArray(2);
    g.vertexAttribPointer(0, 2, g.FLOAT, false, 40, 0); g.vertexAttribPointer(1, 4, g.FLOAT, false, 40, 8); g.vertexAttribPointer(2, 4, g.FLOAT, false, 40, 24); g.uniform2f(r.uV, c.viewW, c.viewH); g.drawArrays(g.POINTS, 0, a.length / 10); g.disableVertexAttribArray(1); g.disableVertexAttribArray(2);
  }
  /** 冠としぶきは駒より手前。同じ描く部品で先に描き、盤の手前に置いた canvas へ写す(描く部品をもう1つ作らないため) */
  #maeE(c, W, H) {
    const { g } = this, cv = g.canvas, t = this.#t; let o = this.#mae; if (!o) { const e = document.createElement('canvas'); e.setAttribute('aria-hidden', 'true'); e.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;display:none'; o = this.#mae = e.getContext('2d'); } const e = o.canvas, ban = [...(cv.parentNode?.querySelectorAll('canvas') ?? [])].filter((x) => x !== cv && x !== e).at(-1);
    if (ban && ban.nextSibling !== e) ban.after(e); if (e.width !== W || e.height !== H) { e.width = W; e.height = H; } g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    for (const k of [...this.#kan].sort((a, b) => this.gamen(a.u, a.v)[1] - this.gamen(b.u, b.v)[1])) { if (t < k.T) continue; const [x, y] = this.gamen(k.u, k.v), s = this.#ookisa(k.u, k.v, c), w = (k.big ? 560 : 235) * s, h = (k.big ? 430 : 250) * s, p = this.#tsukau('kan', this.bMen); g.uniform4f(p.uR, x / c.viewW * 2 - 1, 1 - (y - h * .27) / c.viewH * 2, w / c.viewW, h / c.viewH); g.uniform1f(p.q, t - k.T); g.uniform1f(p.sd, k.sd); g.uniform1f(p.big, k.big); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
    this.#tsubuE((p) => p.mae, c, W); g.disable(g.BLEND); o.clearRect(0, 0, W, H); o.drawImage(cv, 0, 0); if (!this.#maeDe) { this.#maeDe = true; e.style.display = 'block'; }
  }
  owari() { this.#mae?.canvas.remove(); this.dekita = false; }
}
/** 8方向でつながった塊に分ける。中の並びは、貰った順の先頭から近い順 */
export function katamari(l) { const nokori = new Map(l.map((c) => [c[0] + ',' + c[1], c])), out = []; while (nokori.size) { const [k0, c0] = nokori.entries().next().value, ko = [c0]; nokori.delete(k0); for (const c of ko) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = (c[0] + i) + ',' + (c[1] + j), n = nokori.get(k); if (n) { nokori.delete(k); ko.push(n); } } out.push(ko); } return out; }
