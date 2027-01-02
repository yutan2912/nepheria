// アプリ版の舞台。VFX支部の 舞台.js の代わりに、技のファイルへ渡す物を作り、透明な1枚の画面に描く。
// 支部の 舞台.js と違う所: 盤の絵を描かない(透けていて、下に本物の盤が見える)。駒は、本物の盤から写した絵で描く。マスは masu.js で、今の対戦のマスに読み替える
import { THREE, Renderer, gamen as G } from './gl.js';
import { CELL, GP } from './masu.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), seg = (t, a, b) => clamp((t - a) / (b - a)), mix = (a, b, x) => a + (b - a) * x, easeOut = (x) => 1 - (1 - x) ** 3, easeIn = (x) => x ** 3, smooth = (x) => x * x * (3 - 2 * x), back = (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
const env = (t, a, b, c, d) => smooth(seg(t, a, b)) * (1 - smooth(seg(t, c, d))), blast = (q, k = 6) => (q <= 0 ? 0 : 1 - Math.exp(-q * k));
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const NOISE = `
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float ridge(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*(1.-abs(2.*noise(p)-1.));p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s/.9375;}
`;
const VS = `out vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const VI = `in vec4 iA,iB,iC;out vec2 vUv;out vec4 vB,vC;void main(){vUv=uv;vB=iB;vC=iC;vec2 q=position.xy*iA.zw;q=vec2(q.x*iB.x-q.y*iB.y,q.x*iB.y+q.y*iB.x);gl_Position=projectionMatrix*viewMatrix*vec4(iA.xy+q,0.,1.);}`;
const VR = `in vec2 aUv;in vec4 aC;out vec2 vUv;out vec4 vC;void main(){vUv=aUv;vC=aC;gl_Position=projectionMatrix*viewMatrix*vec4(position.xy,0.,1.);}`;
const PREMUL = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const ADD = { ...PREMUL, blendDst: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };
const SPARK = `vec4 fx(vec2 p){float d=max(0.,1.-length(p));return vec4(col*d*d*gain*2.,d*cover);}`;
// 駒。bd は、名札と体力の棒を除いた体の四角(板の中の真ん中と半分の長さ)。光る(flash)のは体だけ
const KOMA = `vec4 fx(vec2 p){vec2 q=p*.5+.5;vec4 c=texture(map,q);vec3 k=c.rgb*tint;vec2 b=(p-bd.xy)/bd.zw;float lum=dot(c.rgb/max(c.a,.01),vec3(.3,.59,.11)),in_=smoothstep(1.06,.94,max(abs(b.x),abs(b.y)));k=mix(k,vec3(c.a),flash*in_*mix(.16,1.,smoothstep(.06,.26,lum)));return vec4(k,c.a)*alpha;}`;
// 仕上げ。床の色は分からないので、暗い石の色を決めて、光が床を照らす分だけを足す
const JOIN = 'void main(){vec4 f=texture(a,vUv),g=texture(b,vUv);o=vec4(min(f.rgb*(1.-clamp(g.a,0.,1.)*.6)+g.rgb,vec3(6.)),1.);}', DOWN = 'void main(){o=(texture(a,vUv+px)+texture(a,vUv-px)+texture(a,vUv+px*vec2(1,-1))+texture(a,vUv+px*vec2(-1,1)))*.25;}';
const UP = 'void main(){vec4 s=texture(a,vUv)*4.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)if(i!=0||j!=0)s+=texture(a,vUv+px*vec2(i,j))*(i==0||j==0?2.:1.);o=s/16.+texture(b,vUv);}';
const LAST = `uniform vec2 dc[6];uniform int dn;uniform vec3 yuka;uniform float fl_;vec2 mir(vec2 q){return clamp(q,vec2(.5/1920.,.5/1080.),1.-vec2(.5/1920.,.5/1080.));}
void main(){vec2 v0=vec2(mix(vUv.x,1.-vUv.x,fl_),vUv.y),ed=min(v0,1.-v0)*vec2(1920.,1080.),u=mir(v0+sh*smoothstep(vec2(0.),vec2(170.),ed)),w=texture(wp,u).xy*vec2(1./1920.,1./1080.);vec4 F=texture(fl,mir(u+w*.7)),T=texture(tk,mir(u+w*.3)),G=texture(fr,mir(u+w*.25));
  vec3 b=texture(bl,u).rgb,lt=texture(l3,u).rgb*.62+texture(l4,u).rgb*.9+texture(l5,u).rgb*1.1;lt=lt/(1.+.35*max(lt.r,max(lt.g,lt.b)));
  float dh=0.;for(int i=0;i<dn;i++){vec2 d=(vec2(u.x,1.-u.y)*vec2(1920.,1080.)-dc[i])/dm.z;dh=max(dh,exp(-dot(d,d)*2.2));}float dk=1.-dm.w*mix(1.,.62,dh),q=1.-.74*smoothstep(.26,.60,dot(yuka,vec3(.3,.59,.11))*dk),nokori=dk;
  vec3 c=(yuka*dk*1.5+.012)*lt*li*1.25*q;float Fa=clamp(F.a,0.,1.);c=c*(1.-Fa)+F.rgb;nokori*=1.-Fa;
  vec3 tb=mix(T.rgb,vec3(dot(T.rgb,vec3(.3,.5,.2))),.38),tk_=T.rgb*mix(1.,dk,.7)+(tb*.70+T.a*.045)*lt*li*q;c=c*(1.-T.a)+tk_;nokori*=1.-T.a;
  float ink=smoothstep(.5,.95,T.a)*(1.-smoothstep(.10,.30,dot(T.rgb/max(T.a,.01),vec3(.3,.59,.11))/max(mix(1.,dk,.7),.3))),Ga=clamp(G.a,0.,1.)*(1.-.62*ink);vec3 e=G.rgb*(1.-.62*ink)+b*k*mix(.4,1.,q)*(1.-.45*ink);c=c*(1.-Ga)+e;nokori*=1.-Ga;
  c+=yuka*nokori;float m=max(c.r,max(c.g,c.b));if(m>1.)c=mix(c/m,vec3(1.),.74*(1.-exp(-(m-1.)*.42)));c=max(c-yuka*nokori,0.);o=vec4(c*fade,1.-mix(1.,nokori,fade));}`;
/** 見本の盤の駒の並び。技が置き直さない時の初めのマス */
const RAW = { A: [5.5, 8.5], B: [3.5, 5.5], C: [11.5, 8.5], D: [12.5, 5.5] };

export class Butai {
  /** canvas を1枚作る。WebGL が使えない時は例外を出す */
  constructor() {
    const c = this.canvas = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); c.dataset.enshutsu = ''; c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;display:none;background:transparent;transform-origin:0 0';
    this.R = new Renderer(c); this.shinda = false; this.oboe = new Map(); c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.shinda = true; this.onshinda?.(); });
    /** CPUで描いているPCか */
    this.osoi = /swiftshader|llvmpipe|software|basic render/i.test(this.R.name);
  }
  /** 描く細かさ。1920×1080 と同じ画素の数を超えない */
  komakasa(S, k = 1) { const dpr = globalThis.devicePixelRatio || 1; return Math.min(1, Math.sqrt(1920 * 1080 * k / (S.W * S.H)), Math.max(.42, S.s * Math.min(dpr, 2) * 1.35)); }

  /**
   * 技を1つ組み立てる。
   *  kumi    名 → ファイルの中身(utsusu.mjs が作った関数)。技そのものは kumi['技']
   *  S       写し方(masu.js の utsushi)
   *  sprites { A: { canvas, x, y, w, h, bd } か null }。x,y,w,h は駒の足元(マスの真ん中)から見た css px
   */
  kumitate({ kumi, S, sprites, yuka = [.17, .19, .23], k = 1, sei = {} }) {
    const R = this.R, live = new Set(), ima = new Map(), kesu = () => { this.seiri(); G.live = null; G.mats = null; R.sweep(live); };
    Object.assign(G, { W: S.W, H: S.H, k: this.komakasa(S, k), live, mats: [] }); for (const n in S.uni) (R.common[n] ??= {}).value = S.uni[n];
    try {
      const M = S.O ? { ...S.O, THREE, W: S.W, H: S.H, MW: Math.min(S.W, S.MW ?? S.W) } : { THREE, W: S.W, H: S.H, ground: S.ground, cellOf: S.cellOf, cellPx: S.cellPx, mihon: S.mihon, CELL, GP, NOISE, clamp, seg, mix, easeOut, easeIn, smooth, back, env, blast, rng, stand: (u, v) => { const [x, y] = S.ground(u, v), z = S.cellPx(u, v) / 97.4; return { x, y: y - 51 * z, k: z }; } };
      const yobu = (na) => { if (na === '舞台') return M; if (na.startsWith('覚え:')) { let m = this.oboe.get(na); if (!m) this.oboe.set(na, (m = new Map())); return m; } if (!ima.has(na)) { const f = kumi[na]; if (!f) throw new Error('部品が無い: ' + na); ima.set(na, f(yobu)); } return ima.get(na); };
      const waza = yobu('技'), I = waza.info, solo = !!(I.SOLO && S.O && !S.basho.D), kawaku = !!(I.DRY && S.O && !Object.values(S.basho.charge ?? {}).some((n) => n > 0)),
        // 唱えただけの時(CAST)と、つながる敵が居ない時(SOLO)は短い形。つながる敵が居る時の数字は、最後の当たりに合わせる
        { sec, stops = [], light = 1, bloom = .34, HIT } = I.CAST && S.O && !S.basho.C ? { ...I, sec: I.CAST, stops: [] } : solo ? { ...I, sec: I.SOLO, stops: I.stops.slice(0, 2) } : I.SOLO && S.O ? { ...I, HIT: I.HITS.at(-1) } : kawaku ? { ...I, sec: I.DRY } : I, B = this.stage({ S, M, sprites, yuka, light: light * (sei.light ?? 1), bloom: bloom * (sei.bloom ?? 1), stops, build: waza.build });
      return { sec: sec + stops.reduce((a, [, d]) => a + d, 0), HIT: ((h) => h + stops.reduce((a, [T, d]) => a + (T < h ? d : 0), 0))([HIT].flat()[0]), mats: [...new Set([...B.mats, ...(G.mats ?? [])])], draw: B.draw, suteru: () => { for (const r of live) R.freeTarget(r); }, sprite: B.sprite, owaru: kesu, S, solo };
    } catch (e) { kesu(); throw e; }
  }

  /** 1度描いた下絵を、次の技のために取っておく。重くなりすぎたら、古い物から捨てる(次に要る時に描き直す) */
  seiri(max = 300e6) {
    const l = []; for (const m of this.oboe.values()) for (const [k, v] of m) { const ts = Object.values(v ?? {}).filter((x) => x?.isTexture); let b = 0; for (const t of ts) { t.nokosu = true; b += this.R.omosa(t); } l.push([m, k, ts, b]); }
    let s = l.reduce((a, x) => a + x[3], 0); for (const [m, k, ts, b] of l) { if (s <= max) break; if (!b) continue; for (const t of ts) this.R.suteru(t); m.delete(k); s -= b; } this.nokori = s;
  }

  stage({ S, M, sprites, yuka, light, bloom, stops, build }) {
    const { R } = this, { W, H } = S, { ground, stand } = M, oki = S.O?.uchi, mine = oki?.here, keep = (f) => { const p = oki?.here; return p?.board ? (...a) => { const o = oki.here; oki.use(p); try { return f(...a); } finally { oki.use(o); } } : f; }, cam = new THREE.OrthographicCamera(0, W, 0, H, -10, 10), mats = [], ticks = [], pre = [], scenes = { floor: new THREE.Scene(), token: new THREE.Scene(), front: new THREE.Scene(), warp: new THREE.Scene() };
    const tex = (c, { mip = false } = {}) => { const x = new THREE.CanvasTexture(c); x.generateMipmaps = mip; x.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; if (mip) x.anisotropy = 8; return x; };
    let order = 0; const typeOf = (v) => (typeof v === 'number' ? 'float' : v?.isTexture ? 'sampler2D' : 'vec' + v.length);
    const material = (frag, u = {}, kind = 'plain', blend = PREMUL) => {
      const uniforms = { t: { value: 0 }, ...(oki && /\bbd[MBTF]\b/.test(frag) ? oki.here.board ?? oki.BOARD : {}) }; for (const k in u) uniforms[k] = { value: u[k] };
      const decl = Object.entries(u).map(([k, v]) => `uniform ${typeOf(v)} ${k};`).join(''), head = kind === 'inst' ? 'in vec4 vB,vC;\n#define col vC.rgb\n#define gain vB.z\n#define cover vB.w\n#define id vC.w\n' : kind === 'ribbon' ? 'in vec4 vC;\n#define col vC\n' : '';
      const m = new THREE.ShaderMaterial({ ...blend, glslVersion: THREE.GLSL3, uniforms, vertexShader: kind === 'inst' ? VI : kind === 'ribbon' ? VR : VS, fragmentShader: `precision highp float;in vec2 vUv;out vec4 outColor;uniform float t;${decl}\n${head}${NOISE}\n${frag}\nvoid main(){outColor=fx(${kind === 'ribbon' ? 'vUv' : 'vec2(vUv.x*2.-1.,1.-vUv.y*2.)'});}` });
      mats.push(m); return m;
    };
    const put = (geometry, m, layer) => { const mesh = new THREE.Mesh(geometry, m); mesh.frustumCulled = false; mesh.renderOrder = order++; scenes[layer].add(mesh); return mesh; };
    const bind = (m) => new Proxy({}, { get: (_, k) => m.uniforms[k].value, set: (_, k, v) => { m.uniforms[k].value = v; return true; } }), sub = (into, g, m) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; into.add(x); return x; };
    const world = { sx: 0, sy: 0, dim: 0, dc: [[W / 2, H / 2]], dr: 900 };
    const s = {
      W, H, THREE, renderer: R, camera: cam, texture: tex, material, put, bind, blend: { PREMUL, ADD }, before(fn) { pre.push(keep(fn)); }, tick(fn) { ticks.push(keep(fn)); },
      quad({ at = [0, 0], size = 100, rot = 0, frag, u, layer = 'front', blend }) {
        const m = material(frag, u, 'plain', blend), mesh = put(new THREE.PlaneGeometry(1, 1), m, layer), [w, h] = [size].flat();
        const o = { mesh, u: bind(m), set(x, y, w, h = w, r = 0) { mesh.position.set(x, y, 0); mesh.scale.set(w, h, 1); mesh.rotation.z = r; return o; }, get on() { return mesh.visible; }, set on(v) { mesh.visible = !!v; } };
        return o.set(at[0], at[1], w, h ?? w, rot);
      },
      decal({ cell, size, frag, u, layer = 'floor', blend, div = 28 }) {
        const m = material(frag, u, 'plain', blend), g = new THREE.PlaneGeometry(1, 1, div, div), p = g.attributes.position, uv = g.attributes.uv, mesh = put(g, m, layer);
        const o = { mesh, u: bind(m), move(cu, cv, sz, r = 0) { const c = Math.cos(r), n = Math.sin(r), f = S.ita(cu, cv); for (let i = 0; i < p.count; i++) { const a = (uv.getX(i) - .5) * sz, b = (uv.getY(i) - .5) * sz, q = f(a * c - b * n, a * n + b * c); p.setXY(i, q[0], q[1]); } p.needsUpdate = true; return o; }, get on() { return mesh.visible; }, set on(v) { mesh.visible = !!v; } };
        return o.move(cell[0], cell[1], size);
      },
      particles(n, seed, make, opt = {}) {
        const { frag = SPARK, layer = 'front', blend, into } = typeof opt === 'string' ? { frag: opt } : opt, r = rng(seed), ps = Array.from({ length: n }, (_, i) => [make(r, i), r()]), g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1);
        g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv);
        const [A, B, C] = ['iA', 'iB', 'iC'].map((k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }), m = material(frag, opt.u ?? {}, 'inst', blend), mesh = into ? sub(into, g, m) : put(g, m, layer);
        ticks.push(keep((t) => {
          let k = 0;
          for (const [at, id] of ps) {
            const e = at(t); if (!e) continue;
            const o = at(t - 1 / 60); let dx = o ? e.x - o.x : 0, dy = o ? e.y - o.y : 0; if (!o || dx * dx + dy * dy > 8100) { const f = at(t + 1 / 60), nx = f ? f.x - e.x : 0, ny = f ? f.y - e.y : 0; if (!o || dx * dx + dy * dy > 6 * (nx * nx + ny * ny) + 8100) { dx = nx; dy = ny; if (dx * dx + dy * dy > 90000) dx = dy = 0; } } const ang = e.spin ?? Math.atan2(dy, dx);
            A.setXYZW(k, e.x, e.y, e.size + Math.hypot(dx, dy) * (e.stretch ?? 0), e.wide ?? e.size); B.setXYZW(k, Math.cos(ang), Math.sin(ang), e.gain ?? 1, e.cover ?? 0); C.setXYZW(k, ...(e.color ?? [1, 1, 1]), e.id ?? id); k++;
          }
          g.instanceCount = k; mesh.visible = k > 0; A.needsUpdate = B.needsUpdate = C.needsUpdate = true;
        }));
        return { mesh, u: bind(m) };
      },
      ribbon({ max = 4096, frag, u, layer = 'front', blend, into, min = 0 }) {
        const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(max * 6), 3), U = new THREE.BufferAttribute(new Float32Array(max * 4), 2), C = new THREE.BufferAttribute(new Float32Array(max * 8), 4), I = new THREE.BufferAttribute(new Uint32Array(max * 6), 1);
        for (const a of [P, U, C, I]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', P); g.setAttribute('aUv', U); g.setAttribute('aC', C); g.setIndex(I);
        const m = material(frag, u, 'ribbon', blend), mesh = into ? sub(into, g, m) : put(g, m, layer);
        return { mesh, u: bind(m), draw(list) {
          let v = 0, k = 0;
          for (const { p, w, c = [1, 1, 1, 1], uv = [0, 1] } of list) { if (p.some((q) => q[0] < -4000)) continue;   // 居ない人の所を通る帯は、画面を横切るので描かない
            const n = p.length; if (n < 2 || v / 2 + n > max) continue; const len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const L = len[n - 1] || 1;
            for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[i], d = p[Math.min(n - 1, i + 1)]; let x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = d[0] - b[0], y2 = d[1] - b[1]; const l1 = Math.hypot(x1, y1) || 1, l2 = Math.hypot(x2, y2) || 1; if (i === 0) { x1 = x2 / l2; y1 = y2 / l2; } else { x1 /= l1; y1 /= l1; } if (i === n - 1) { x2 = x1; y2 = y1; } else { x2 /= l2; y2 /= l2; }
              let nx = -(y1 + y2), ny = x1 + x2; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl; const mt = 1 / Math.max(.45, nx * -y1 + ny * x1), sN = len[i] / L, hw = Math.max(min, typeof w === 'function' ? w(sN, i) : w) / 2 * mt, cc = typeof c === 'function' ? c(sN, i) : c, uS = mix(uv[0], uv[1], sN);
              P.setXYZ(v, b[0] + nx * hw, b[1] + ny * hw, 0); P.setXYZ(v + 1, b[0] - nx * hw, b[1] - ny * hw, 0); U.setXY(v, uS, 1); U.setXY(v + 1, uS, -1); C.setXYZW(v, ...cc); C.setXYZW(v + 1, ...cc);
              if (i < n - 1) { I.setX(k++, v); I.setX(k++, v + 1); I.setX(k++, v + 2); I.setX(k++, v + 1); I.setX(k++, v + 3); I.setX(k++, v + 2); } v += 2; } }
          g.setDrawRange(0, k); mesh.visible = k > 0; P.needsUpdate = U.needsUpdate = C.needsUpdate = I.needsUpdate = true; } };
      },
      warp(o) { return s.quad({ ...o, layer: 'warp', blend: ADD }); }, shake(x, y) { world.sx += x; world.sy += y; },
      dim(k, at = [W / 2, H / 2], r = 900) { if (k <= world.dim) return; world.dim = k; world.dr = r; world.dc = (Array.isArray(at[0]) ? at : [at]).slice(0, 6); }, actor: {},
    };
    // ---- 駒 ----  絵は、本物の盤から写した物。居ない人は、描かない
    const f = S.gyaku ? -1 : 1, nuru = {}, nurie = (c) => { const x = tex(c); x.premultiplyAlpha = true; return x; };
    for (const n of ['B', 'F', 'E', 'D', 'A', 'C']) { if (n > 'D' && !sprites[n]) continue;
      const sp = sprites[n] ?? null, cv = sp?.canvas ?? Object.assign(document.createElement('canvas'), { width: 2, height: 2 }), m = material(KOMA, { map: nurie(cv), flash: 0, alpha: 1, tint: [1, 1, 1], bd: sp?.bd ? [sp.bd[0] * f, sp.bd[1], sp.bd[2], sp.bd[3]] : [0, 0, 1, 1] }), mesh = put(new THREE.PlaneGeometry(1, 1), m, 'token'); mesh.visible = !!sp;
      const z0 = sp ? 1 / S.s : 1, st = { u: RAW[n]?.[0] ?? 0, v: RAW[n]?.[1] ?? 0, dx: 0, dy: 0, scale: 1, rot: 0 }; let kiso = 0;   // kiso 絵を写した時の、その場所の大きさ
      const koko = () => { if (!oki) return [st.u, st.v]; const [a, b] = mine.bySelf && n !== 'A' ? [0, 0] : mine.slip[n] ?? [0, 0]; return [st.u + a, st.v + b]; };   // 本当のマスに居る人は、見本からずれた分だけ動かす
      const sync = () => { const c = koko(), p = stand(...c), [ax, ay] = oki ? M.aim(st.dx, st.dy) : [st.dx, st.dy], k = (kiso ? p.k / kiso : 1) * st.scale, g = sp ? [(sp.x + sp.w / 2) * z0 * f, (sp.y + sp.h / 2) * z0] : [0, 0], d = 51 * p.k; o.x = p.x + ax; o.y = p.y + ay; o.k = p.k; mesh.position.set(o.x + g[0] * k, o.y + d + g[1] * k, 0); if (sp) mesh.scale.set(sp.w * z0 * k, sp.h * z0 * k, 1); mesh.rotation.z = oki ? st.rot * Math.cos(oki.spin) : st.rot; mesh.renderOrder = oki ? Math.round(c[1] * 100) + 1 : Math.round(p.y) + 1; return o; };
      const o = { name: n, inai: !sp, x: 0, y: 0, k: 1, u: bind(m), get at() { return [o.x, o.y]; }, get raw() { return [st.dx, st.dy]; }, get cellAt() { return koko(); }, get foot() { return ground(...koko()); },
        cell(u, v) { st.u = u; st.v = v; return sync(); }, px(dx, dy) { st.dx = dx; st.dy = dy; return sync(); }, turn(scale, rot = 0) { st.scale = scale; st.rot = rot; return sync(); },
        set flash(v) { m.uniforms.flash.value = v; }, set alpha(v) { m.uniforms.alpha.value = v; mesh.visible = !!sp && v > 0; }, set tint(v) { m.uniforms.tint.value = v; } };
      nuru[n] = { sp, moto() { kiso = stand(...koko()).k; if (sp?.k) kiso = sp.k / S.s; sync(); }, kaeru(c) { m.uniforms.map.value = nurie(c); } }; s.actor[n] = sync();
    }
    if (oki) { mine.sync = () => { for (const a of Object.values(s.actor)) a.turn(1, 0); }; oki.use(mine); }
    const update = build(s); for (const n in nuru) nuru[n].moto();

    // ---- 仕上げ ----
    const rt = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }), L = { floor: rt(W, H), token: rt(W, H), front: rt(W, H), warp: rt(W / 2, H / 2) }, sum = rt(W / 2, H / 2), mips = Array.from({ length: 6 }, (_, i) => rt(W / 2 ** (i + 1), H / 2 ** (i + 1))), glow = Array.from({ length: 6 }, (_, i) => rt(W / 2 ** (i + 1), H / 2 ** (i + 1)));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), scr = new THREE.Scene(); scr.add(screen);
    const post = (frag, names) => { const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: Object.fromEntries([...names.map((n) => [n, { value: null }]), ['px', { value: [0, 0] }], ['k', { value: bloom / 6 }], ['li', { value: light }], ['sh', { value: [0, 0] }], ['dm', { value: [0, 0, 1, 0] }], ['fade', { value: 1 }]]), vertexShader: 'out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D ${names.join(',')};uniform vec2 px,sh;uniform float k,li,fade;uniform vec4 dm;\n${frag}` }); mats.push(m); m.uniforms.t = { value: 0 }; return m; };
    const join = post(JOIN, ['a', 'b']), down = post(DOWN, ['a']), up = post(UP, ['a', 'b']), last = post(LAST, ['fl', 'tk', 'fr', 'wp', 'bl', 'l3', 'l4', 'l5']), LU = last.uniforms; LU.dc = { value: Array.from({ length: 6 }, () => [W / 2, H / 2]) }; LU.dn = { value: 1 }; LU.yuka = { value: yuka }; LU.fl_ = { value: S.gyaku ? 1 : 0 };
    const pass = (m, set, to) => { for (const n in set) m.uniforms[n].value = set[n]; const a = set.a; if (a) m.uniforms.px.value = [1 / a.image.width, 1 / a.image.height]; screen.material = m; R.setRenderTarget(to); R.render(scr, cam); };
    const clock = (raw) => { let t = raw; for (const [T, d] of stops) { if (raw <= T) break; const x = Math.min(d, raw - T); t -= x; raw -= x; } return t; };
    const draw = (raw, { fade = 1 } = {}) => {
      oki?.use(mine); const t = clock(raw); world.sx = world.sy = world.dim = 0; for (const m of mats) m.uniforms.t.value = t;
      for (const a of Object.values(s.actor)) { a.px(0, 0); a.turn(1, 0); a.flash = 0; a.alpha = 1; a.tint = [1, 1, 1]; }
      update?.(t, raw); for (const f of ticks) f(t, raw); for (const f of pre) f(t, R);
      for (const n in L) { R.setRenderTarget(L[n]); R.clear(); R.render(scenes[n], cam); }
      pass(join, { a: L.floor.texture, b: L.front.texture }, sum); let src = sum; mips.forEach((m) => { pass(down, { a: src.texture }, m); src = m; }); pass(down, { a: mips[5].texture }, glow[5]); for (let i = 4; i >= 0; i--) pass(up, { a: i === 4 ? mips[5].texture : glow[i + 1].texture, b: mips[i].texture }, glow[i]);
      LU.sh.value = [-world.sx / W, world.sy / H]; LU.dm.value = [0, 0, world.dr, world.dim]; world.dc.forEach((c, i) => { LU.dc.value[i] = c; }); LU.dn.value = world.dc.length; LU.fade.value = fade;
      pass(last, { fl: L.floor.texture, tk: L.token.texture, fr: L.front.texture, wp: L.warp.texture, bl: glow[0].texture, l3: mips[3].texture, l4: mips[4].texture, l5: mips[5].texture }, null);
      return { t, yure: [world.sx * S.s * f, world.sy * S.s], kurai: world.dim * fade };
    };
    return { draw, mats, sprite: nuru, s };
  }
  /** 画面の大きさを合わせて、見えるようにする。途中で窓の大きさが変わっても絵が伸びないように、始めた時の px で固める(変わった分は、narasu.js が盤の向きに合わせて直す) */
  dasu(S) { const c = this.canvas, w = Math.max(2, Math.round(G.W * G.k)), h = Math.max(2, Math.round(G.H * G.k)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } c.style.width = S.w + 'px'; c.style.height = S.h + 'px'; c.style.transform = c.style.boxShadow = ''; c.style.display = 'block'; }
  kakusu() { this.canvas.style.display = 'none'; }
}
