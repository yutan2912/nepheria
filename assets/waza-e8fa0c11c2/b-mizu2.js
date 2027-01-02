// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_水」から作った。ここは直さない
export default (yobu) => {
const {THREE, W, H, ground, cellOf, cellPx, clamp, seg, mix, easeOut, rng, NOISE, REAL, BOARD, sub} = yobu("舞台");
const {PAL} = yobu("部品_ジュ色");
const TAU = Math.PI * 2;
const val = v => typeof v === 'function' ? v : () => v;
const tint = pal => ({core: pal.core, mid: pal.mid, deep: pal.deep});
/** at(px) か cell(マス)で受けた場所を、いつもマスの座標で返す関数にする */
const place = o => {
  const f = val(o.cell ?? o.at ?? [960, 540]);
  return o.cell ? f : t => cellOf(...f(t));
};
const WORLD = REAL + `
  const float PI = 3.14159265, TAU = 6.2831853;
  vec3 scr(vec3 w) { vec4 b = boardOf(w.xy); return vec3(b.x, b.y-w.z*b.z, b.w*72.+w.z*.67); }
  float EE(float q) { return (1.-exp(-1.2*q))/1.2; }
  float ZZ(float q, float f) { float e = EE(q); return 2.486*f*e-1.071*(q-e); }
  vec2 dirOf(float a) { return vec2(cos(a), sin(a)); }
  float gL, gS;
  float bead(float s, float w0, float r) {
    float d = (1.-s)*gL; return max(w0*(1.-.74*s)*smoothstep(0., r, d), d<2.*r?2.*sqrt(max(r*r-(d-r)*(d-r), 0.)):0.);
  }
  float lobe(float a, float z) { vec2 d = dirOf(a); return smoothstep(.22, .76, noise(d*1.3+z)*.62+noise(d*3.7+z*2.+9.)*.38); }`;
const WEB = `
  vec2 vor(vec2 p, float per, float z) {
    vec2 b = floor(p); float a = 9., c = 9.;
    for(int j = -1;j <= 1;j++) for(int i = -1;i <= 1;i++) {
      vec2 e = b+vec2(i, j), q = vec2(mod(e.x, per), e.y)+z; float d = length(e+.14+.72*vec2(hash(q+3.1), hash(q+17.7))-p);
      if(d<a) { c = a; a = d; }
      else c = min(c, d);
    }
    return vec2(a, c-a);
  }
  float web(float a, float s, float age, float per, float row, float z) {
    vec2 d = dirOf(a);
    float n0 = noise(d*1.7+vec2(z, s*1.6)), n1 = noise(d*3.1+vec2(s*3.1, z)), n2 = noise(d*7.+vec2(z, s*6.1));
    vec2 q = vec2(a/TAU*per+(n1-.5)*2.4+(n2-.5)*.9, s*row+(n1-.5)*1.6+(n2-.5)*.5+z);
    vec2 A = vor(q, per, z), B = vor(vec2(q.x*2., q.y*2.1), per*2., z+31.);
    float wd = .20+.44*n2*n0*1.6, big = 1.-smoothstep(0., wd, A.y), sml = 1.-smoothstep(0., .26, B.y),
      bead = noise(vec2(q.x*2.7+z, s*24.+n1*5.))*.55+noise(vec2(q.x*5.3, s*51.+z))*.45;
    float film = mix(.62, -.70, smoothstep(0., .80, age*.95-.13+(n0-.5)*.72+(n2-.5)*.26));
    return max(film, 0.)*(.55+.6*n2)+min(film, 0.)+big*mix(.55, 1.05, age)*smoothstep(age*1.40-.72, age*1.40-.36, bead)
      +sml*mix(.30, .45, age)*smoothstep(age*1.7-.72, age*1.7-.36, bead);
  }
  float hole(vec2 p, float k, float z) {
    vec2 b = floor(p); float a = 9.;
    for(int j = -1;j <= 1;j++) for(int i = -1;i <= 1;i++) {
      vec2 e = b+vec2(i, j), q = e+z; float r = hash(q+7.7);
      a = min(a, length(e+.5+(vec2(hash(q+3.1), hash(q+17.7))-.5)*.8-p)-(.12+.40*r*r+.36*k));
    }
    return a;
  }
  float cup(vec2 p, float z) {
    vec2 b = floor(p); float a = 0.;
    for(int j = -1;j <= 1;j++) for(int i = -1;i <= 1;i++) {
      vec2 e = b+vec2(i, j), q = e+z;
      a = max(a, 1.-length(e+.5+(vec2(hash(q+3.1), hash(q+17.7))-.5)*.76-p)/(.40+.48*hash(q+7.7)));
    }
    return a;
  }
  vec3 foam(vec2 p, float k) {
    p += (vec2(noise(p*.9+3.), noise(p*.9+17.))-.5)*1.1+(vec2(noise(p*3.1+5.), noise(p*3.1+11.))-.5)*.18;
    float a = cup(p, 0.), b = cup(p*2.3+5., 9.), c = cup(p*5.3+2., 4.), f = k-max(max(a*.95, b*.70), c*.42);
    return vec3(smoothstep(0., .07, f), smoothstep(0., .42, f), max(b*.6, c));
  }
  vec4 foamy(vec2 p, float k, vec3 deep, vec3 mid, vec3 core) {
    vec3 a = foam(p, k); if(a.x<.004) return vec4(0.);
    float up = a.y-foam(p-vec2(.06, .10), k).y, v = clamp(.34+.34*a.y+.42*up-.18*a.z, 0., 1.);
    vec3 w = mix(core, vec3(dot(core, vec3(.333))), .35);
    return vec4(mix(mix(deep, mid, .55)*.62, w, smoothstep(.08, .72, v))*(.50+.55*v), 1.)*a.x;
  }
  vec4 film(vec2 g, float b, float dry, vec3 deep, vec3 mid, vec3 core) {
    float h = min(b*1.3, .50)+(fbm(g*1.5+7.)-.5)*.62-dry*.82; if(h<0.) return vec4(0.);
    float a = smoothstep(0., .035, h), d = smoothstep(.02, .42, h),
      ln = pow(max(1.-abs(noise(g*2.7+vec2(t*.5, 3.)+(noise(g*5.2+t*.4)-.5)*.9)-.5)*2., 0.), 10.),
      rim = exp(-pow((h-.030)*42., 2.));
    vec3 c = mix(mix(deep, mid, .36)*vec3(.9, .62, .56), deep*.42, d)*(.75+.5*fbm(g*3.1))+mid*ln*mix(.34, .20, d)
      +mix(mid, core, .45)*rim*.30;
    dry = 1.-dry; return vec4(c*(.30+.70*dry), mix(.50, .74, d)*(.62+.38*dry))*a;
  }
  vec3 lace(vec2 p, float k) {
    p += (vec2(noise(p*.7+3.), noise(p*.7+17.))-.5)*1.3+(vec2(noise(p*2.3+5.), noise(p*2.3+11.))-.5)*.22;
    float n = fbm(p*.55+2.)-.5, q = k+n*.9;
    float d = min(min(hole(p, q, 0.), hole(p*2.3+5., q*.95, 9.)*.62), hole(p*5.1+2., q*.8, 4.)*.40);
    return vec3(smoothstep(-.24, .02, d), smoothstep(.0, .045, d)*smoothstep(1.25, .9, q), smoothstep(.02, .22, d));
  }`;
const RAMP = `
  vec3 ramp(float v) {
    vec3 c = mix(deep*.45, mix(deep, mid, .30), smoothstep(0., .30, v));
    c = mix(c, mid*vec3(.80, .96, 1.04), smoothstep(.26, .58, v));
    return mix(c, core, smoothstep(.58, .98, v))+core*max(v-.98, 0.)*1.1;
  }
  const vec3 GOLD = vec3(1., .64, .14), GLOW = vec3(1., .94, .72);`;
const SHADE = RAMP + `
  float TH(vec2 u, float l) { return textureLod(map, u, l).r; }
  vec2 slope(vec2 u, float l, float e) {
    vec2 d = e/vec2(1920., 1080.);
    return vec2(TH(u+vec2(d.x, 0.), l)-TH(u-vec2(d.x, 0.), l), TH(u+vec2(0., d.y), l)-TH(u-vec2(0., d.y), l))/(2.*e);
  }
  vec4 fx(vec2 _) {
    vec2 uv = gl_FragCoord.xy/vec2(1920., 1080.); vec4 f = texture(map, uv), m = textureLod(map, uv, 3.);
    if(m.r+m.b<.004) return vec4(0.);
    float h = f.r, aw = clamp(fwidth(h)*.9, .03, .22), th = .26, cv = smoothstep(th-aw, th+aw, h);
    vec2 g = slope(uv, 0., 1.)/(h+.40), G = slope(uv, 3., 7.)/(m.r+.35);
    vec3 N = normalize(vec3(-g*5.5-G*7., 1.)), B = normalize(vec3(-G*24., 1.)), L = normalize(vec3(-.42, .74, .52)),
      HV = normalize(L+vec3(0., 0., 1.));
    float fo = clamp(f.g/max(h, .05), 0., 1.4), sh = clamp(f.a/max(h, .05), 0., 1.8), dep = 1.-exp(-h*.55);
    float dif = dot(B, L)*.5+.5, dn = dot(N, L)*.5+.5, sp = pow(max(dot(N, HV), 0.), 38.),
      tr = pow(max(dot(N.xy, vec2(.55, -.83)), 0.), 1.6), up = pow(1.-N.z, 2.)*smoothstep(-.1, .8, N.y);
    float v = (.03+.38*dif*dif+.26*up+.20*tr-.10*dep)*mix(.50, 1.10, clamp(sh, 0., 1.))+.95*sp*sp+max(sh-1., 0.)*.42;
    vec3 c = ramp(v);
    float lb = textureLod(map, uv, 3.5).b, fk = smoothstep(.38, .92, fo+(dn-.5)*.35)*(1.-clamp(lb*1.6, 0., .60));
    c = mix(c, mix(mix(deep, mid, .72), mix(core, vec3(1.), .45), smoothstep(.22, .80, dn))*.97, fk*.90);
    float al = mix(.42, .95, smoothstep(.22, 1.3, h)); al = max(al, fk*.92); al = max(al, clamp(sp, 0., 1.));
    float li = textureLod(map, uv+N.xy*.006, 0.).b, lh = textureLod(map, uv, 3.).b; li = li/(1.+.35*li); lh = lh/(1.+3.*lh);
    c = mix(c, c*vec3(1.05, .80, .55), clamp(lh*1.5, 0., .6))+GOLD*lh*(.24+.42*dep+.60*fk+1.5*sp)
      +mix(GOLD, GLOW, smoothstep(.55, 1.8, li))*li*.90;
    return vec4(c*al*cv+(GOLD*lh*.22+GLOW*li*.7)*(1.-cv), al*cv);
  }`;
const BEND = `
  vec4 fx(vec2 _) {
    vec2 uv = gl_FragCoord.xy/vec2(960., 540.), d = 24./vec2(1920., 1080.); float h = textureLod(map, uv, 4.5).r;
    if(h<.03) return vec4(0.);
    vec2 g = vec2(textureLod(map, uv+vec2(d.x, 0.), 4.5).r-textureLod(map, uv-vec2(d.x, 0.), 4.5).r,
      textureLod(map, uv+vec2(0., d.y), 4.5).r-textureLod(map, uv-vec2(0., d.y), 4.5).r)/(h+.5);
    return vec4(clamp(g*3., -3., 3.)*smoothstep(.03, .4, h), 0., 0.);
  }`;
const BASE = {
  transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor,
};
const SUM = {...BASE, blendDst: THREE.OneFactor, blendDstAlpha: THREE.OneFactor};
const OVER = {...BASE, blendDst: THREE.OneMinusSrcAlphaFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor};
const typeOf = v => typeof v === 'number' ? 'float' : v?.isTexture ? 'sampler2D' : 'vec' + v.length;
const LAG = {value: 0}, WT = {value: 1 / 6}, BLUR = 6, SHUT = 1 / 160;     // 速い水は、少し前の時刻も重ねて描いてぶれさせる(6枚、160分の1秒)
const STAND = 5000;                                   // 立ち上がる水は、床に貼る絵より必ず後に描く
const SEAS = new WeakMap();
/** 舞台ごと、描き方ごと、色ごとに1つだけ作る水面。奥(駒の下)と手前(駒の上)の2枚に分ける */
function sea(s, pal, skin = SHADE) {
  if (!SEAS.has(s)) SEAS.set(s, new Map());
  const kinds = SEAS.get(s);
  if (!kinds.has(skin)) kinds.set(skin, new Map());
  const made = kinds.get(skin);
  if (made.has(pal)) return made.get(pal);
  const one = layer => {
    const scene = new THREE.Scene();
    const rt = new THREE.WebGLRenderTarget(W, H, {
      type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    });
    const all = {at: [W / 2, H / 2], size: [W, H]};
    const face = s.quad({...all, layer, u: {map: rt.texture, ...tint(pal)}, frag: skin});
    const bend = s.warp({...all, u: {map: rt.texture}, frag: BEND});
    if (layer === 'floor') face.mesh.renderOrder += STAND;
    return {scene, rt, face, bend};
  };
  const o = {back: one('floor'), front: one('front'), subs: null};      // subs: t => 重ねる枚数。速く回る水は、増やさないと、ぶれの写しが並んで、すだれに見える
  made.set(pal, o);
  s.before((t, R) => {
    const n = sub(o.subs ? Math.round(o.subs(t)) : BLUR); WT.value = 1 / n;
    for (const q of [o.back, o.front]) {
      const on = q.scene.children.some(c => c.visible);
      q.face.on = q.bend.on = on;
      if (!on) continue;
      R.setRenderTarget(q.rt); R.clear();
      for (let i = 0; i < n; i++) {
        LAG.value = SHUT * i / n;
        q.rt.texture.generateMipmaps = i === n - 1;     // 縮めた絵は最後の1回だけ作る
        R.render(q.scene, s.camera);
      }
    }
    LAG.value = 0;
  });
  return o;
}
const shape = (points, index) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); g.setIndex(index);
  return g;
};
/** 帯。x=0〜1(根元から先)、y=-1〜1(幅) */
const strip = n => {
  const p = [], ix = [];
  for (let i = 0; i <= n; i++) {
    p.push(i / n, -1, 0, i / n, 1, 0);
    if (i < n) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  }
  return shape(p, ix);
};
/** 布。x=0〜1(1周)、y=0〜1(根元から先) */
const grid = (n, m) => {
  const p = [], ix = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    p.push(i / n, j / m, 0);
    if (i < n && j < m) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  return shape(p, ix);
};
const CARD = new THREE.PlaneGeometry(1, 1);
/** 1つの形を、種の値だけ変えて n 個並べる。make(r, i) は [[4つ], [4つ]] を返し、GLSL の aA と aB に入る */
const many = (base, n, seed, make) => {
  const r = rng(seed), g = new THREE.InstancedBufferGeometry(), A = new Float32Array(n * 4), B = new Float32Array(n * 4);
  g.index = base.index; g.setAttribute('position', base.attributes.position);
  for (let i = 0; i < n; i++) { const [a, b] = make(r, i); A.set(a, i * 4); B.set(b, i * 4); }
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4));
  g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4));
  g.instanceCount = n;
  return g;
};
const spin = r => [r() * TAU, r(), r(), r()];                              // aA.x か aB.x=向き、ほかは 0〜1
const any = r => [spin(r), [r(), r(), r(), r()]];
const even = r => [[r(), r(), r(), r()], [r(), r(), r(), r()]];           // 全部 0〜1
/** 同じ形を、奥と手前の両方に置く。water を渡すと厚みの絵へ、無ければ画面へ直に描く。GLSL の NOW は (今-T0)/tau、side は奥が負 */
function both(s, geo, u, vs, fs, water) {
  const shared = {...BOARD, t: {value: 0}, lag: LAG, wt: WT, T0: {value: 0}, tau: {value: 1}};
  for (const k in u) shared[k] = {value: u[k]};
  const decl = 'uniform float t,lag,wt,T0,tau,side;'
    + Object.entries(u).map(([k, v]) => `uniform ${typeOf(v)} ${k};`).join('')
    + '\n#define NOW max((t-lag-T0)/tau,0.)\n'
    + (water ? `#define PUT(T,F,B,S) outColor=vec4(T,(T)*(F),(B),(T)*(S))*wt\n` : '')
    + NOISE + WORLD;
  const ms = [-1, 1].map(side => {
    const m = new THREE.ShaderMaterial({
      ...(water ? SUM : OVER), glslVersion: THREE.GLSL3, uniforms: {...shared, side: {value: side}},
      vertexShader: decl + 'in vec4 aA,aB;\n' + vs,
      fragmentShader: 'precision highp float;out vec4 outColor;' + decl + fs,
    });
    if (!water) {
      const mesh = s.put(geo, m, side < 0 ? 'floor' : 'front');
      if (side < 0) mesh.renderOrder += STAND;
      return mesh;
    }
    const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false;
    (side < 0 ? water.back : water.front).scene.add(mesh);
    return mesh;
  });
  return {
    set(v) { for (const k in v) if (shared[k]) shared[k].value = v[k]; },
    set on(v) { for (const m of ms) m.visible = v; },
  };
}
/** 部品をまとめて動かす。T から end 秒の間だけ描き、each(t) で毎コマの値を渡す */
const drive = (s, parts, T, tau, end, each) => s.tick(t => {
  const on = t > T && t < end, v = on ? {t, T0: T, tau, ...each(t)} : null;
  for (const p of parts) { p.on = on; if (on) p.set(v); }
});
/** 置いた場所(マス)、その場所の1マスの大きさ、帯電。毎コマ渡す値 */
const here = (C, L) => t => {
  const c = C(t);
  return {C: c, kk: cellPx(...c) / 97.4, li: L(t)};
};
const SHEET = `
  out vec4 vA, vK; out vec3 vN;
  void main() {
    float a = (position.x-.25)*TAU, s = position.y;
    vec3 c = S(a, s), A = S(a+.04, s)-c, B = S(a, min(s+.03, 1.))-S(a, max(s-.03, 0.)), n = cross(A, B); float l = length(n);
    n = l>1e-5?n/l:vec3(0., 0., 1.); if(n.z<0.)n = -n; vec4 m = M(a, s); vec3 k = K(a, s); vN = n; vA = vec4(a, m.x, m.y, aA.w);
    vK = vec4(m.z*min(1./max(n.z, .36), 2.2)*.56, m.w, k.x, k.y*sign(k.z)+k.z*1e-3);
    gl_Position = projectionMatrix*viewMatrix*vec4(c.xy, 0., 1.);
  }`;
const SHEET_F = WEB + `
  in vec4 vA, vK; in vec3 vN;
  void main() {
    if(side*vK.w<0.) discard; float a = vA.x, y = vA.y, T = vK.x*max(web(a, y, clamp(vA.z, 0., 1.), per, row, vA.w+sd), 0.)*1.5;
    float st = noise(vec2(a*fib, y*5.+vA.w))*.6+noise(vec2(a*fib*2., y*9.+vA.w))*.4;
    float k = blob>0.?smoothstep(.45, 1.1, vK.y):0.;     // 先頭の泡は、筋でなく丸い塊
    if(k>0.) { vec2 q = dirOf(a)*1.5+vec2(vA.w, y*blob); st = mix(st, noise(q*1.9)*.55+noise(q*5.3+7.)*.45, k); }
    float fo = vK.y*mix(1., .10+1.35*smoothstep(.25, .70, st), k)+1.25*smoothstep(.56, .80, st),
      br = clamp(.80+.55*dot(normalize(vN), vec3(-.42, -.74, .52)), .4, 1.25);
    PUT(T, fo, min(T, 1.4)*abs(vK.w)*glow, vK.z*br);
  }`;
/** layers は [[aA の4つ, aB の4つ], ...]。per 横の穴の数、row 縦の穴の数、fib 泡の筋の細かさ、glow 帯電の光の強さ */
const sheet = (s, water, u, layers, glsl, {n = 200, m = 36, per = 17, row = 3.2, fib = 46, glow = .085, blob = 0} = {}) => {
  const geo = many(grid(n, m), layers.length, 1, (r, i) => [layers[i].slice(0, 4), layers[i].slice(4)]);
  return both(s, geo, {...u, per, row, fib, glow, blob}, glsl + SHEET, SHEET_F, water);
};
const THREAD = `
  out vec2 vS; out vec4 vK; out vec2 vI;
  void main() {
    float s = 1.-pow(1.-position.x, 1.5), e = .025; gL = length(P(1.).xy-P(.6).xy)*2.5;
    vec3 a = P(max(s-e, 0.)), b = P(min(s+e, 1.)), c = P(s); vec2 d = b.xy-a.xy; float l = length(d);
    d = l>1e-3?d/l:vec2(0., -1.); vS = vec2(s, position.y); vK = kind(s); vI = vec2(aB.w, old());
    gl_Position = projectionMatrix*viewMatrix*vec4(c.xy+vec2(-d.y, d.x)*position.y*max(wide(s), 0.)*.5, 0., 1.);
  }`;
const THREAD_F = `
  in vec2 vS; in vec4 vK; in vec2 vI;
  void main() {
    float y = max(1.-vS.y*vS.y, 0.), n = noise(vec2(vS.x*11.+vI.x*41., vS.y*.8+vI.x*17.))*.7
      +noise(vec2(vS.x*27.+vI.x*9., vI.x*23.))*.3-.32*vS.y*vS.y+.09;     // 端ほど先に切れるので、切れ目が丸くなる
    float T = vK.x*y*sqrt(y)*smoothstep(vI.y*1.25-.42, vI.y*1.25-.06, n); PUT(T, vK.y, T*vK.z*.13, vK.w);
  }`;
const LINE_F = `
  in vec2 vS; in vec4 vK; in vec2 vI;
  void main() {
    float y = max(1.-vS.y*vS.y, 0.), e = smoothstep(0., .5, vS.x)*smoothstep(1., .75, vS.x), a = y*e*vK.x;
    vec3 c = mix(mix(mid, core, .55), vec3(1.), vK.y); c = mix(c, vec3(1., .80, .36)*1.7, vK.z);
    outColor = vec4(c*a*vK.w, a*.75);
  }`;
/** water を渡すと水の糸、null なら光の筋 */
const threads = (s, water, u, n, seed, make, glsl, m = 16) =>
  both(s, many(strip(m), n, seed, make), u, glsl + THREAD, water ? THREAD_F : LINE_F, water);
const BOLT = `
  out vec2 vS; out float vG;
  vec2 J(float s) {
    float e = .03, k = floor(t*22.)+aB.w*97.; vec2 d = P(min(s+e, 1.)).xy-P(max(s-e, 0.)).xy; d /= max(length(d), 1e-3);
    float w = smoothstep(0., .10, s)*smoothstep(1., .90, s);
    return P(s).xy+vec2(-d.y, d.x)*((noise(vec2(s*8.+k*3.7, k))-.5)*1.4+(noise(vec2(s*25.+k*1.9, k+5.))-.5)*.6)*jag()*w;
  }
  void main() {
    float s = position.x; vec2 a = J(max(s-.012, 0.)), b = J(min(s+.012, 1.)), c = J(s), d = b-a; d /= max(length(d), 1e-3);
    float k = floor(t*22.)+aB.w*97.; vS = vec2(s, position.y); gS = s; vG = amp()*step(.30, hash(vec2(k, 3.)));
    vG *= .55+.9*noise(vec2(s*5.+k, k*.7));
    gl_Position = projectionMatrix*viewMatrix*vec4(c+vec2(-d.y, d.x)*position.y*(8.+5.*aB.z)*(1.-.55*s)*step(.001, vG), 0., 1.);
  }`;
const BOLT_F = `
  in vec2 vS; in float vG;
  void main() {
    float y = abs(vS.y), e = smoothstep(0., .06, vS.x)*smoothstep(1., .80, vS.x);
    outColor = vec4(0., 0., (smoothstep(.36, .12, y)*2.2+exp(-y*4.)*.35*(1.-y))*vG*e, 0.)*wt;
  }`;
const BOLT_D = `
  in vec2 vS; in float vG;
  void main() {
    float y = abs(vS.y), e = smoothstep(0., .06, vS.x)*smoothstep(1., .70, vS.x)*vG, c = smoothstep(.24, .05, y),
      g = exp(-y*3.2)*(1.-y);
    outColor = vec4((vec3(1., .95, .76)*c*2.1+vec3(1., .55, .08)*g*1.1)*e, c*.6*e);
  }`;
/** water を渡すと水の中の光、null なら水の上の金の稲妻 */
const wires = (s, water, u, n, seed, make, glsl) =>
  both(s, many(strip(56), n, seed, make), u, glsl + BOLT, water ? BOLT_F : BOLT_D, water);
const DROP = `
  out vec2 vP; out vec4 vK;
  void main() {
    vec3 a = D(when()), b = D(when()-dt); vec2 d = a.xy-b.xy; float l = length(d); d = l>1e-3?d/l:vec2(0., -1.);
    float z = max(big(), 0.), L = z+min(l, z*7.); vP = position.xy*2.; vK = kind();
    gl_Position = projectionMatrix*viewMatrix*vec4(a.xy-d*(L-z)*.5+d*position.x*L+vec2(-d.y, d.x)*position.y*z, 0., 1.);
  }`;
const DROP_F = `
  in vec2 vP; in vec4 vK;
  void main() {
    float r = length(vP), a = smoothstep(1., .35, r)*vK.x, c = smoothstep(.8, .0, r);
    vec3 q = mix(mix(mid, core, .30), vec3(1.), vK.y*.6+c*.4); q = mix(q, vec3(1., .78, .30)*1.6, vK.z);
    outColor = vec4(q*a*(.75+.75*c*vK.y), a*.9);
  }`;
const drops = (s, u, n, seed, make, glsl, dt = .07) => both(s, many(CARD, n, seed, make), {...u, dt}, glsl + DROP, DROP_F);
const PUFF = (w, h) => `
  out vec2 vP; out vec4 vK;
  void main() {
    vP = position.xy*2.; vK = kind();
    gl_Position = projectionMatrix*viewMatrix*vec4(at().xy+position.xy*vec2(${w.toFixed(2)}, -${h.toFixed(2)})*max(big(), 0.), 0., 1.);
  }`;
const PUFF_F = RAMP + `
  in vec2 vP; in vec4 vK;
  void main() {
    vec2 q = vP*vec2(1.25, 1.7)+vK.w*37.;
    float r = length(vP), n = fbm(q+vec2(0., -t*.35)), m = fbm(q*2.6+n*2.2+vec2(t*.2, 0.)), f = fbm(q*6.5+m*1.5);
    float d = smoothstep(1., .0, r+(n-.5)*1.1)*smoothstep(vK.y-.04, vK.y+.34, m*.55+n*.22+f*.28)*vK.x,
      l = smoothstep(-.7, .7, vP.y+(m-.5)*2.);
    vec3 c = mix(mix(deep, mid, .50), mix(core, vec3(1.), .40)*.96, clamp(l*.62+m*.40, 0., 1.));
    c = mix(c, vec3(1., .78, .38), vK.z*smoothstep(.45, 1., l*.62+m*.40)); outColor = vec4(c*d, d*.78);
  }`;
const FOG_F = RAMP + `
  in vec2 vP; in vec4 vK;
  void main() {
    vec2 q = vP*vec2(2.3, 1.05)+vK.w*37.; float w = fbm(q*.8+vec2(-t*.22, t*.06)); vec2 z = q+vec2(w*1.7, w*.7)-vec2(t*.34, 0.);
    float n = fbm(z*vec2(.9, 2.)), m = ridge(z*vec2(.75, 2.5)+7.), f = fbm(z*vec2(3., 6.5)), r = length(vP*vec2(1., 1.12));
    float d = smoothstep(1., .05, r+(w-.5)*.9)*smoothstep(vK.y-.10, vK.y+.40, n*.45+m*.42+f*.22)*vK.x,
      l = clamp(smoothstep(-.6, .8, vP.y+(n-.5)*1.6)*.5+m*.62+(f-.5)*.4, 0., 1.);
    vec3 c = mix(mix(deep, mid, .34)*.8, mix(core, vec3(1.), .45)*.80, l);
    c = mix(c, vec3(1., .80, .42)*(.35+.65*l), vK.z*smoothstep(.45, .95, l)*.9); outColor = vec4(c*d, d*.66);
  }`;
const SPLAT = `
  out vec2 vP; out vec4 vK;
  void main() {
    vec3 b = scr(vec3(at(), 0.)); float q = qq(), z = max(big(), 0.)*step(0., q)*step(q, 1.)*step(side, 0.);
    vP = position.xy*2.; vK = vec4(q, hash(aA.xy+aB.zw), li, aB.w);
    gl_Position = projectionMatrix*viewMatrix*vec4(b.xy+vec2(position.x*1.5, -position.y-.30)*z, 0., 1.);
  }`;
const SPLAT_F = `
  in vec2 vP; in vec4 vK;
  void main() {
    float q = vK.x, z = vK.y*19., v = 0.; vec2 p = vec2(vP.x*1.5, vP.y+.60);
    float c = min(q/.40, 1.), x = p.x/(.14+.44*c), top = .50*sin(PI*pow(c, .6))*(.15+1.25*noise(vec2(x*3.8+z, z)))*(1.-.30*x*x);
    if(abs(x)<1. && p.y>-.03 && p.y<top)v = (.10+.62*smoothstep(top-.22, top, p.y))*smoothstep(1., .80, abs(x))*(1.-c);
    for(int i = 0;i<3;i++) {
      float f = float(i), h = .9+1.3*hash(vec2(f, z)), m = (hash(vec2(f+9., z))-.5)*2.2, k = max(q-.10-.12*f, 0.);
      vec2 e = p-vec2(m*k, h*(k*2.1-2.7*k*k));
      v = max(v, smoothstep(1., .3, length(e/vec2(.035+.045*hash(vec2(f+3., z)))))*step(.001, k)
        *step(-.05, e.y+h*(k*2.1-2.7*k*k)));
    }
    float r = length(p*vec2(1., 2.1)), R = .12+.95*q, w = smoothstep(.10*(1.-q)+.02, .0, abs(r-R))*pow(1.-q, 1.4)
      *smoothstep(.30, .56, noise(dirOf(atan(p.y, p.x))*1.9+z));
    vec3 a = mix(mix(mid, core, .85), vec3(1., .82, .44), vK.z*step(.5, vK.w)), b = mix(mid, core, .55);
    outColor = vec4(a*v*.92+b*w*.50*(1.-v), max(v*.8, w*.4));
  }`;
const splats = (s, u, n, seed, make, glsl) => both(s, many(CARD, n, seed, make), u, glsl + SPLAT, SPLAT_F);
/** fog を真にすると、横に長いすじ雲 */
const puffs = (s, u, n, seed, make, glsl, fog) =>
  both(s, many(CARD, n, seed, make), u, glsl + (fog ? PUFF(2.1, .84) : PUFF(1.35, .85)), fog ? FOG_F : PUFF_F);
const SPRAY = RAMP + `
  float TH(vec2 u, float l) { return textureLod(map, u, l).r; }
  vec2 slope(vec2 u, float l, float e) {
    vec2 d = e/vec2(1920., 1080.);
    return vec2(TH(u+vec2(d.x, 0.), l)-TH(u-vec2(d.x, 0.), l), TH(u+vec2(0., d.y), l)-TH(u-vec2(0., d.y), l))/(2.*e);
  }
  vec4 fx(vec2 _) {
    vec2 uv = gl_FragCoord.xy/vec2(1920., 1080.); vec4 f = texture(map, uv), m = textureLod(map, uv, 3.);
    if(m.r+m.b<.002) return vec4(0.);
    float h = f.r, z = sqrt(h+.003), zc = sqrt(textureLod(map, uv, 4.).r+.01);
    vec2 g0 = slope(uv, 0., 1.), g = g0*.35+slope(uv, 1., 2.)*.65, G = slope(uv, 4., 16.);
    float cv = clamp(h/(length(g0)*1.5+.006), 0., 1.)*smoothstep(.004, .03, zc*zc-.004), in_ = smoothstep(.0, .05, h);        // in_ ふちの1画素では照りを出さない(点線になる)
    vec3 N = normalize(vec3(-g*6./z*1.5, 1.)), B = normalize(vec3(-G*6./zc*2.2, 1.)), L = normalize(vec3(-.42, .74, .52)),
      R = vec3(2.*N.z*N.xy, 2.*N.z*N.z-1.);
    float fo = clamp(f.g/max(h, .01), 0., 1.3), sh = clamp(f.a/max(h, .01), 0., 2.5), dep = 1.-exp(-z*z*1.5);
    float dif = dot(B, L)*.5+.5, dn = dot(N, L)*.5+.5, rim = pow(1.-N.z, 1.6)*in_,
      sky = smoothstep(-.10, .95, R.y-.35*R.x), key = smoothstep(.84, .95, dot(R, L))*in_,
      tr = pow(max(dot(N.xy, vec2(.49, -.87)), 0.), 1.5)*in_;
    float lit = clamp(sh, 0., 1.), v = (.03+.32*dif*dif+.13*(1.-dep))*mix(.22, 1.35, lit)+.26*sky*(.25+rim)*mix(.35, 1.2, lit)+.36*tr*mix(.4, 1.1, lit)+.80*key*mix(.6, 1., lit)+.55*max(sh-1., 0.);
    vec3 c = ramp(clamp(v, 0., 1.25));
    float fk = smoothstep(.40, .95, fo+(dn-.5)*.6);
    c = mix(c, mix(mix(deep, mid, .55), mix(core, vec3(1.), .4), smoothstep(.22, .78, dn*min(sh+.35, 1.1)))*.96, fk*.88);
    float al = mix(.26, .93, smoothstep(.12, 1.1, z)); al = max(al, rim*.8); al = max(al, fk*.92); al = max(al, clamp(v*1.15-.2, 0., 1.));
    float li = textureLod(map, uv+N.xy*.006, 0.).b, lh = textureLod(map, uv, 3.).b; li = li/(1.+.35*li); lh = lh/(1.+3.*lh);
    c = mix(c, c*vec3(1.05, .80, .55), clamp(lh*1.5, 0., .6))+GOLD*lh*(.24+.42*dep+.60*fk+1.2*key)
      +mix(GOLD, GLOW, smoothstep(.55, 1.8, li))*li*.90;
    return vec4(c*al*cv+(GOLD*lh*.22+GLOW*li*.7)*(1.-cv), al*cv);
  }`;
const RING = `
  float gd(vec2 i, vec2 f, vec2 o, float n) { i += o; return dot(dirOf(TAU*hash(vec2(mod(i.x, n), i.y)+.17)), f-o); }
  float pn(vec2 p, float n) {
    vec2 i = floor(p), f = fract(p), w = f*f*f*(f*(f*6.-15.)+10.), e = vec2(1., 0.);
    return .5+.78*mix(mix(gd(i, f, e.yy, n), gd(i, f, e.xy, n), w.x), mix(gd(i, f, e.yx, n), gd(i, f, e.xx, n), w.x), w.y);
  }`;
const FILM = `
  out vec4 vA, vK; out vec3 vN; out vec2 vL;
  void main() {
    float a = (position.x-.25)*TAU, s = position.y, u = min(s+.03, 1.), v = max(s-.03, 0.);
    vec3 c = S(a, s), A = S(a+.03, s)-S(a-.03, s), B = S(a, u)-S(a, v), n = cross(A, B); float l = length(n);
    n = l>1e-5?n/l:vec3(0., 0., 1.); if(n.z<0.)n = -n;
    vL = vec2(length(A.xy)/.06, length(B.xy)/(u-v)); vA = vec4(a, s, aA.w, aB.w); vN = n;
    vK = vec4(F(a, s), aB.z); gl_Position = projectionMatrix*viewMatrix*vec4(c.xy, 0., 1.);
  }`;
const FILM_F = RING + `
  in vec4 vA; in vec4 vK; in vec3 vN; in vec2 vL;
  void main() {
    float a = vA.x, s = vA.y, z = vA.z*3.7+sd, per = vA.w, row = vK.w, seam = smoothstep(-.16, .04, side*sin(a)); if(seam<=0.) discard;
    float u = (a+sway(a, s, vA.z))/TAU, n1 = pn(vec2(u*per, s*row+z), per), fg = pn(vec2(u*per*1.5, s*2.4+z*2.), per*1.5), cw = vL.x*TAU/per, ch = vL.y/row, wv = min(cw, ch), st = smoothstep(1.3, 2.8, cw/max(ch, 1.));      // wv 波の大きさ(px)。st 横に伸びた所(そのままだと横縞になるので、横を細かくする)
    vec2 p = vec2(u*per+(fg-.5)*.3, s*row+(n1-.5)*.4);
    float n2 = pn(p*vec2(2., 2.1)+vec2(0., z), per*2.), n3 = pn(p*vec2(4., 4.3)+vec2(0., z), per*4.), n4 = pn(p*vec2(8., 7.)+vec2(0., z), per*8.);
    if(st>0.) { vec2 w = p*vec2(1., .5)+vec2((n1-.5)*1.1, z+7.+(fg-.5)*1.5+(n1-.5)*1.1); n2 = mix(n2, pn(w*vec2(4., 2.1), per*4.), st); n3 = mix(n3, pn(w*vec2(8., 4.3), per*8.), st); n4 = mix(n4, pn(w*vec2(16., 7.), per*16.), st); wv = mix(wv, min(cw*.5, ch*1.8), st); }
    n2 = mix(.5, n2, smoothstep(8., 20., wv)); n3 = mix(.5, n3, smoothstep(14., 34., wv)); n4 = mix(.5, n4, smoothstep(40., 80., wv));
    float k = smoothstep(.10, .60, vK.y+.5*s-.2+(vA.z>3.?.42:0.)), top = -.12+.50*s+.36*smoothstep(.62, 1., s)+1.1*pow(smoothstep(.84, 1., s), 2.), e = smoothstep(.3, .8, s),
      q = mix(.5+(mix(.34, .25, e)*n1+mix(.24, .30, e)*n2+mix(.12, .23, e)*n3+mix(.30, .22, e)*fg-.5)*1.45,
        .92-1.7*abs(n1-.5)-1.3*abs(n2-.5)+.7*(n3-.5)+.25*(fg-.5), k)-top-vK.y*(.40+.42*s)-(vA.z>3.?(1.-smoothstep(.15, .66, s))*smoothstep(.12, .85, NOW)*1.05:0.); if(q<=0.) discard;
    float rr = rim*(.35+1.3*n2), x = q/.10, film = thin*(.22+mix(.38, 1.5*n3*n4, smoothstep(.0, .45, s))+.7*n1*n2);
    float T = x<1.?max(rr*rr*x*(2.-x), film*film*x):mix(rr*rr, film*film, smoothstep(1., 2.6, x));
    T *= seam*vK.z/144.;
    vec3 N = normalize(vec3(vN.xy/max(vN.z, .40)+(vec2(n2-.5, n3-.5)*1.7+(n4-.5)*.6)*smoothstep(.05, .5, s), 1.)), L = vec3(-.42, -.74, .52);
    float df = clamp(dot(N, L)*.5+.5, 0., 1.), sp = smoothstep(.80, .97, dot(vec3(2.*N.z*N.xy, 2.*N.z*N.z-1.), L));
    PUT(T, (vK.x+white*smoothstep(.42, .66, n2))*(1.-.6*k)*(.35+2.2*smoothstep(.45, .75, mix(n2, n3*.55+n4*.45, smoothstep(26., 60., wv))))+.75*(1.-k)*(1.-smoothstep(.0, .11, q))*smoothstep(.35, .62, n2), min(T, 1.)*li*.12, (.06+1.0*df*df)*(.62-.38*cos(a)-.16*sin(a)+.62*s+(vA.z>3.?.22:0.)+.45*exp(-NOW*2.6))+.9*sp*smoothstep(.50, .72, n3*.6+n2*.4)*smoothstep(.10, .55, s));
  }`;
/** layers は枚ごとの [aA の4つ, aB の4つ(遅れ, 泡, 縦と横のちぎれの数。横は偶数)]。rim ふちの太さ(px)、thin 膜の厚み(px)、white 白い泡の足し */
const film = (s, water, u, layers, move, glsl, {n = 200, m = 30, ...o}) =>
  both(s, many(grid(n, m), layers.length, 1, (r, i) => [layers[i].slice(0, 4), layers[i].slice(4)]), {...u, ...o}, move + glsl + FILM, move + FILM_F, water);
const ROPE = `
  out vec4 vS, vR, vK;
  void main() {
    float s = position.x, u = min(s+.02, 1.), v = max(s-.02, 0.);
    vec2 a = P(v).xy, b = P(u).xy, d = b-a; float l = length(d); d = l>1e-3?d/l:vec2(0., -1.);
    vR = rope(s); vK = kind(s); float w = vR.x*2.3+1.5; vS = vec4(s, position.y*w, l/(u-v), 0.);
    gl_Position = projectionMatrix*viewMatrix*vec4(P(s).xy+vec2(-d.y, d.x)*position.y*w, 0., 1.);
  }`;
const ROPE_F = `
  in vec4 vS, vR, vK;
  float ball(float k) { return .40+.80*hash(vec2(k+.5, vR.z)); }
  void main() {
    float n = vR.y, ph = vS.x*n, k = min(floor(ph), n-1.), x = ph-k-.5, lam = max(vS.z/n, .5);
    float r = vR.x*mix(ball(k), .5*(ball(k)+ball(k+sign(x))), smoothstep(.2, .5, abs(x))), rr = r*r;
    float th = min(1.33*rr*r/lam, rr*1.25)*(.35+1.3*noise(vec2(vS.z*vS.x/(6.+vR.x)+vR.z, sign(vS.y)*3.))), cut = smoothstep(2.7, 5.4, lam/r+vR.w);
    float y = vS.y-(hash(vec2(k, vR.z+5.))-.5)*r*2.*cut*cut, f = mix(th, rr*.40*(.6+.8*noise(vec2(x*lam/r*.8+k*3., y/r+vR.z))), cut)-cut*x*x*lam*lam*.42-y*y;
    float e = max(sqrt(th)-(1.-vS.x)*vS.z, 0.); f -= e*e*(1.-cut);
    float kb = floor(ph+.5), xb = (ph-kb)*lam, rs = r*.30*hash(vec2(kb, vR.z+9.)); f = max(f, (rs*rs-xb*xb-vS.y*vS.y)*cut);
    if(f<=0.) discard; float T = f/144.*vK.x; PUT(T, vK.y, min(T, 1.)*vK.z*.12, vK.w+.55*cut);
  }`;
const ropes = (s, water, u, n, seed, make, glsl, m = 20) => both(s, many(strip(m), n, seed, make), u, glsl + ROPE, ROPE_F, water);
const BEAD_F = `
  in vec2 vP; in vec4 vK; in vec2 vZ;
  void main() {
    float f = 1.-dot(vP, vP)*(1.+.9*(noise(vP*.9+vZ.y)-.35)); if(f<=0.) discard;
    float T = f*vZ.x*vZ.x/576.*vK.x; PUT(T, vK.y, min(T, 1.)*vK.z*.12, vK.w);
  }`;
const BEAD = DROP.replace('out vec4 vK;', 'out vec4 vK; out vec2 vZ;').replace('min(l, z*7.)', 'min(l, z*2.4)').replace('vK = kind();', 'vK = kind(); vZ = vec2(z, aB.w*91.+aB.x*7.);');
const beads = (s, water, u, n, seed, make, glsl, dt = .02) => both(s, many(CARD, n, seed, make), {...u, dt}, glsl + BEAD, BEAD_F, water);
const RIPPLE = SPLAT.replace('-position.y-.30', '-position.y*.62');
const RIPPLE_F = `
  in vec2 vP; in vec4 vK;
  void main() {
    float q = vK.x, r = length(vP), v = 0.; vec2 d = vP/max(r, 1e-3); float lamp = .62-.38*dot(d, vec2(.55, -.83));
    for(int i = 0;i<2;i++) {
      float k = q-.17*float(i), R = .90*(1.-exp(-k*2.6)), w = .045+.05*k, x = (r-R)/w;
      if(k>0.) v += (exp(-x*x)-.55*exp(-(x+1.7)*(x+1.7)))*pow(max(1.-k, 0.), 1.6)*(1.-.45*float(i));
    }
    float hi = max(v, 0.), lo = max(-v, 0.); vec3 c = mix(mix(mid, core, .15+.75*lamp), vec3(1., .82, .44), vK.z*step(.5, vK.w));
    outColor = vec4(c*hi*lamp*.85+deep*.6*lo*.5, clamp(hi*.45+lo*.5, 0., .8));
  }`;
const ripples = (s, u, n, seed, make, glsl) => both(s, many(CARD, n, seed, make), u, glsl + RIPPLE, RIPPLE_F);
/** 床に広がる泡。濡れた跡の上で、白い泡が外へ広がり、レースにほどける。q は tau で割った時刻、keep の間は湧き続ける */
function foamBed(s, C, {T, tau, size, seed, pal, L, keep = 0, wide = 1, wet = 1}) {
  const S = 3.6 * Math.max(1, size ** .85) * wide;
  const u = {q: 0, sz: size, wd: wide, S, sd: seed * 3.7, li: 0, keep: keep / tau, wt: wet, ...tint(pal)};
  const bed = s.decal({cell: [0, 0], size: S, u, frag: WORLD + WEB + `
    vec4 fx(vec2 p) {
      vec2 g = vec2(p.x, -p.y)*S*.5;
      float r = length(g), an = atan(g.y, g.x), n = noise(dirOf(an)*2.6+sd), e = 1.-exp(-q*2.2), z = max(q-keep, 0.),
        R = (sz*.34+pow(sz, .72)*.66*e*(.60+.80*n))*wd;
      if(r>R*1.3+.05) return vec4(0.);
      float ring = exp(-pow((r-R*.84)/(.11+.20*e*pow(sz, .5)), 2.)), in_ = smoothstep(R*1.04, R*.80, r),
        pat = smoothstep(.30, .68, fbm(g*1.05/pow(sz, .25)+sd*1.7)), old = smoothstep(.5, 5.4, z);
      float k = (ring*(.22+.42*noise(g*2.1+sd))+in_*(.02+.40*pat)+.34*exp(-q*1.5)*in_)*mix(1., .50, old)
        *smoothstep(R*1.20, R*.95, r)*smoothstep(0., .10, q)-.30*old*old;
      float f = 5.0/pow(sz, .20); vec4 a = vec4(0.);
      if(keep>0.) {
        for(int j = 0;j<2;j++) {
          float ph = fract(q*.5+.5*float(j));
          a += (1.-abs(2.*ph-1.))*foamy(g*f/(.78+.55*ph)+sd+float(j)*5., k, deep, mid, core);
        }
      }
      else a = foamy(g*f/(1.+.34*e)+sd, k, deep, mid, core);
      vec4 w = film(g+sd, R*1.02-r, smoothstep(1.7, 7.0, z), deep, mid, core)*wt; float wet = w.a, al = w.a;
      float ray = pow(noise(dirOf(an)*5.+sd*2.), 2.)*1.5+.25;
      vec3 gl = mix(mid, core, .20)*exp(-r*r/(sz*sz*(.10+.42*ray*e)))*exp(-q*2.3)*.42*smoothstep(0., .25, q)
        +mix(mid, core, .8)*exp(-r*r/(sz*sz*.09))*exp(-q*5.)*.7*smoothstep(0., .1, q);
      gl *= smoothstep(R*1.3+.05, R*.85, r);
      float gd = li*exp(-z*.45), kz = floor(t*18.); vec2 zz = g*1.5+kz*3.7; zz += (vec2(noise(zz*2.1), noise(zz*2.1+9.))-.5)*.9;
      float ve = pow(max(1.-abs(noise(zz)-.5)*2., 0.), 34.)*smoothstep(.42, .66, noise(g*1.7+kz*1.9))
        *smoothstep(R*1.25, R*.5, r);
      vec3 c = w.rgb*(1.-a.a)+mix(a.rgb, a.rgb*vec3(1.12, .86, .52), gd*.75); al = max(al, a.a*.94);
      return vec4(c+gl*(1.-gd*.8)+vec3(1., .56, .10)*gd*(wet*.14+exp(-r*r/(sz*sz*.18))*.16)
        +mix(vec3(1., .62, .14), vec3(1., .93, .70), ve)*ve*gd*1.5, al);
    }`});
  const end = T + keep + 6.6 * tau;
  s.tick(t => {
    bed.on = t > T && t < end;
    if (!bed.on) return;
    const c = C(t); bed.move(c[0], c[1], S);
    bed.u.q = (t - T) / tau; bed.u.li = L(t);
  });
}
/**
 * 床から湧く水。縁から膜が輪になって立ち上がり、王冠のように開いて裂け、指のような筋と粒にちぎれて降る。真ん中は塊のまま一段高く噴き上がって崩れる。床には泡と水たまりが残り、乾いて消える
 *  size 広がり(マス)  power 高さの倍率。高さは (104 + 52*size)*power px  wet 床の水たまりの濃さ(0 で泡だけ。潮溜まりの上で使う)
 *  山は T+.3 秒。上がった水は size 1 で T+1.1 秒、size 3 で T+1.4 秒まで。水たまりはその約1.6倍
 */
function splash(s, o = {}) {
  const {T = 0, size = 1, power = 1, wet = 1, lit = 0, pal = PAL.海, seed = 1} = o;
  const C = place(o), L = val(lit), water = sea(s, pal, SPRAY);
  const hh = (104 + 52 * size) * power, tau = .235 + .035 * size, nf = Math.round(9 + 4 * size), fat = 1.18 * size ** .24;
  const u = {C: [0, 0], kk: 1, sz: size, hh, sd: seed * 7.31, li: 0, nf, fat, ...tint(pal)};
  const ring = 2 * Math.round(6 + .9 * size), form = [
    [.31, 1.40, .92, 1.3, 0, .24 + .16 / size, 5, ring],                                     // 縁の冠
    [.14, .70, 1.32, 5.7, .13, .46 + .14 / size, 5, 2 * Math.round(3.4 + .3 * size)],    // 真ん中の噴き上がり。細い輪で一段高く、根元から切れて塊になる
    [.075, .34, 1.30, 9.1, .14, .7, 5, 4],                                                  // 真ん中から高く飛ぶ粒(膜は無い)
  ];
  const pick = r => form[(k => k < .60 ? 0 : k < .90 ? 1 : 2)(r())].slice(0, 4);
  const MOVE = `
    float E2(float q) { return (1.-exp(-.8*q))/.8; }
    float Z2(float q, float f) { float e = E2(q); return 2.304*f*e-1.880*(q-e); }
    vec3 way(float a, float s, vec4 A, float q) {
      vec2 d = dirOf(a), f = d*min(A.x*3.4+.1, 1.); float F = smoothstep(.22, .76, noise(f*1.3+A.w+sd)*.62+noise(f*3.7+(A.w+sd)*2.+9.)*.38), k = max(q-.32*max(1.-s, 0.), 0.), e = E2(k),
        v = mix(.70, 1.10, F)*(1.+(noise(f*4.3+vec2(A.w*3., sd))-.5)*.34)*(1.-.22*max(-d.y, 0.)), up = s*(1.42-.42*s*s), fr = .04*s+1.06*s*s*s,
        fold = (noise(d*3.4+vec2(A.w, s*2.-q*.5))-.5)*.30*s;
      float R = sz*A.x*(1.+(noise(d*2.3+sd+A.w)-.5)*.5)+pow(sz, .72)*(A.y*mix(.62, 1.25, F)*fr+fold)*e;
      vec2 w = vec2(noise(d*1.7+vec2(A.w+sd, s*2.4-q*.35)), noise(d*1.7+vec2(s*2.4-q*.35+31., A.w+sd)))-.5;
      return vec3(C+dirOf(a)*R+w*.62*s*s*pow(sz, .5)*min(e*1.6, 1.), max(hh*A.z*v*Z2(k, up), 0.));
    }
    float sway(float a, float s, float z) {
      vec2 d = dirOf(a); return ((noise(d*2.+vec2(z+sd, s*2.1))-.5)*.60+(noise(d*5.+vec2(s*3.6, z+sd))-.5)*.26)*(.15+s)*(z>3.?1.6:1.);
    }
    float arm(float i, float z) { return i+.5+.74*(hash(vec2(mod(i, nf)+.5, sd+z))-.5); }
    float amp(float i, float z) { return hash(vec2(mod(i, nf)+.5, sd+z+11.)); }
    float show(float a) { return side*sin(a)<0.?0.:1.; }
    float lamp(float a) { return .56-.36*cos(a)-.20*sin(a); }     // 左奥から光。手前の外側と右は影
    `;
  const parts = [
    film(s, water, u, form.slice(0, 2), MOVE, `
      vec3 S(float a, float s) { return scr(way(a, s, aA, max(NOW-aB.x, 0.))); }
      vec3 F(float a, float s) {
        float z = way(a, s, aA, max(NOW-aB.x, 0.)).z/hh, b = exp(-NOW*3.4);
        return vec3(aB.y+1.15*b*noise(dirOf(a)*7.+s*5.)+(.7*b+.55)*smoothstep(.15, .0, z), smoothstep(.25, 2.4, NOW-aB.x)*.80, smoothstep(0., .04, z));
      }`, {rim: 6.5 * fat, thin: 7 * fat, white: Math.max(0, .62 - .16 * size)}),
    ropes(s, water, u, Math.round(nf * 1.5), seed * 97 + 3, (r, i) => [form[0].slice(0, 4), [i < nf ? i : Math.floor(r() * nf), r(), r(), r()]], MOVE + `
      float A0() { return arm(aB.x, aA.w)/nf*TAU; }
      vec3 w3(float x) {
        float p = amp(aB.x, aA.w), s = mix(.50+.2*p, 1., x), m = mix(.75, 1.20, p)*mix(.85, 1.1, aB.w);
        return way(A0()-sway(A0(), s, aA.w)+(aB.z-.5)*.30*x*x, s, aA*vec4(1., mix(1., m*mix(1.05, 1.50, aB.y), x), mix(1., m*mix(1.12, .72, aB.y), x), 1.), NOW);
      }
      vec3 P(float s) { return scr(w3(s)); }
      vec4 rope(float s) { return vec4(kk*fat*show(A0())*(3.4+3.6*aB.y*aB.y)*mix(1.2, .85, s), floor(5.+4.*aB.w+sz*.6), aB.z*91., (NOW-1.)*.9); }
      vec4 kind(float s) { return vec4(smoothstep(0., .22, s)*smoothstep(0., .03, w3(s).z/hh), .10+.35*s*aB.y, li, lamp(A0())+.25*aB.w); }`),
    beads(s, water, u, Math.round(50 + 60 * size), seed * 31 + 5, r => [pick(r), [r() * TAU, r(), r(), r()]], MOVE + `
      float when() { return max(NOW-aB.y*.12, 0.); }
      vec3 w3(float q) { return way(aB.x, .80+.26*aB.y, aA*vec4(1., 1.+.9*aB.w*aB.z, .80+.40*aB.z, 1.), max(q, 0.)); }
      vec3 D(float q) { return scr(w3(q)); }
      float big() { return kk*fat*show(aB.x)*step(.001, when())*smoothstep(0., 6., w3(when()).z)*(1.9+3.2*aB.w*aB.w+6.5*pow(aB.w, 9.)); }
      vec4 kind() { return vec4(1., mix(1.05, .3, smoothstep(.5, 1., aB.w))*(.75+.35*aB.z), li, .75+.5*aB.z); }`, .05),
    drops(s, u, Math.round(170 + 190 * size), seed * 37 + 5, r => [pick(r), [r() * TAU, r(), r(), r()]], MOVE + `
      float when() { return max(NOW-aB.y*.10, 0.); }
      vec3 w3(float q) { return way(aB.x, .76+.40*aB.y, aA*vec4(1., 1.1+1.3*aB.w*aB.z, .90+.5*aB.z, 1.), max(q, 0.)); }
      vec3 D(float q) { return scr(w3(q)); }
      float big() { return kk*show(aB.x)*step(.001, when())*smoothstep(0., 6., w3(when()).z)*(1.4+2.*aB.w)*(.9+.1*sz); }
      vec4 kind() { return vec4(.35+.45*aB.z, .1+.6*aB.z*aB.z, li*step(.4, aB.z), aB.w); }`, .012),
    puffs(s, u, Math.round(5 + 3 * size), seed * 11 + 2, any, MOVE + `
      float qq() { return NOW/3.6; }
      float ee() { return 1.-exp(-qq()*5.); }
      vec3 at() { return scr(vec3(C+dirOf(aA.x)*(sz*(.22+.10*aA.y)+pow(sz, .7)*(.25+.5*aA.z)*ee()), hh*(.05+.30*aA.w*ee()))); }
      float big() { return kk*(70.+46.*sz)*(.5+.6*aB.x)*(.45+.8*ee())*show(aA.x); }
      vec4 kind() {
        return vec4(smoothstep(.02, .20, qq())*(.16+.12*aB.y)*pow(sz, -.35), mix(.18, .95, smoothstep(.05, 1., qq())), li*.6, aB.z);
      }`),
    ripples(s, u, Math.round(12 + 12 * size), seed * 41 + 3, any, MOVE + `
    float qq() { return (NOW-1.15-1.6*aB.x)/(1.0+.4*aB.y); }
    vec2 at() { return C+dirOf(aA.x)*(sz*.30+pow(sz, .72)*(.15+1.15*sqrt(aA.y))); }
    float big() { return kk*(26.+40.*aB.z*aB.z)*pow(sz, .25); }`),
    splats(s, u, Math.round(16 + 22 * size), seed * 47 + 3, any, MOVE + `
    float qq() { return (NOW-1.35-1.7*aB.x)/(.75+.4*aB.y); }
    vec2 at() { return C+dirOf(aA.x)*(sz*.25+pow(sz, .72)*(.25+1.25*sqrt(aA.y))); }
    float big() { return kk*(24.+28.*aB.z*aB.z)*pow(sz, .2); }`),
  ];
  if (lit) parts.push(wires(s, water, u, Math.round(4 + 3 * size), seed * 19 + 1, (r, i) => [form[i % 3].slice(0, 4), spin(r)], MOVE + `
    vec3 P(float s) { return scr(way(aB.x+(aB.y-.5)*1.4*s, s*(.55+.40*aB.z), aA, NOW)); }
    float jag() { return kk*(16.+10.*sz); }
    float amp() { return show(aB.x)*li*smoothstep(2.4, 1.4, NOW)*smoothstep(0., .1, NOW); }`));
  drive(s, parts, T, tau, T + 4.2 * tau, here(C, L));
  foamBed(s, C, {T, tau, size, seed, pal, L, wet});
}
/**
 * 床から噴き上がる太い水柱。根元が張り出し、上で割れて花のように開き、しぶきと霧になる
 *  h 高さ(px)  w 太さの倍率。1 で1マスほど  hold 噴き続ける秒。その後、根元から細って落ちる(h 480 で約1秒)
 */
function geyser(s, o = {}) {
  const {T = 0, h = 480, w = 1, hold = .9, lit = 0, pal = PAL.海, seed = 1} = o;
  const C = place(o), L = val(lit), water = sea(s, pal), tau = .22 + h / 3200;
  const u = {C: [0, 0], kk: 1, w, hh: h, sd: seed * 5.17, li: 0, HOLD: hold / tau, ...tint(pal)};
  const form = [
    [.30, 1.30, .62, 1.3, .05, 1, .14, 0],      // 外の膜。上で大きく開く
    [.22, .95, .84, 4.7, .18, 1, .06, 0],
    [.13, .48, 1.05, 8.9, .50, 1.1, -.02, 0],   // 芯。いちばん高く、泡で白い
  ];
  const petal = r => [.20 + .08 * r(), 1.2 + 2.0 * r() ** 1.4, .62 + .42 * r(), r() * 40];     // 外へ弧を描く水の、開きと高さ
  const MOVE = `
    vec3 way(float a, float q, vec4 A) {
      float m = NOW-q, p = noise(vec2(m*1.9+A.w, A.w))*.6+noise(dirOf(a)*1.4+vec2(A.w, m*1.3))*.4,
        z = hh*A.z*max(ZZ(q, (.62+.38*p+.30*exp(-m*2.2))*(.66+.62*noise(dirOf(a)*2.7+vec2(m*1.1, A.w*3.)))), 0.),
        F = lobe(a+m*.25, A.w+sd), e = EE(q)*1.2;
      float R = w*(A.x*(.62+.70*F)*(1.+(.10+.40*p)*exp(-z/(.05*hh)))+A.y*pow(e, 2.4)*mix(.35, 1.35, F)
        +(noise(dirOf(a)*3.+vec2(A.w, m*2.4))-.5)*.16*e);
      return vec3(C+dirOf(a+(noise(vec2(m*1.6, A.w))-.5)*.5)*R, z);
    }
    float live(float q) { float m = NOW-q; return smoothstep(0., .03, m)*smoothstep(HOLD+.02, HOLD-.02, m); }
    float road(float q, vec4 A) { float z = ZZ(q, 1.); return hh*A.z*(q<1.?z:2.-z)+w*A.y*97.*pow(EE(q)*1.2, 2.4); }
    float show(float a) { return side*sin(a)<0.?0.:1.; }`;
  const parts = [
    sheet(s, water, u, form, MOVE + `
      vec3 S(float a, float s) { return scr(way(a, s*2.62, aA)); }
      vec4 M(float a, float s) {
        float q = s*2.62, m = NOW-q;
        return vec4((road(q, aA)-NOW*hh*1.7)/250., aB.z+1.25*smoothstep(.16, 1.25, q)+.55*smoothstep(.30, 0., m)
          +.75*smoothstep(HOLD-.55, HOLD, m), live(q)*aB.y*smoothstep(1., .92, s), aB.x+.35*smoothstep(.4, 1.3, q)
          +.5*exp(-q*9.));
      }
      vec3 K(float a, float s) { float q = s*2.62; return vec3((1.+.55*exp(-q*7.))*mix(.55, 1., step(0., side)), li, sin(a)); }`,
      {n: 150, m: 70, per: w > 1.3 ? 20 : 12, row: 3.2, fib: 17}),
    threads(s, water, u, Math.round(95 * (.8 + hold) * w ** .5), seed * 71 + 3, r => [petal(r), spin(r)], MOVE + `
      float qq(float s) { return NOW-aB.y*HOLD+(s-1.)*(.26+.34*aB.z); }
      vec3 P(float s) { return scr(way(aB.x, max(qq(s), 0.), aA)); }
      float wide(float s) {
        float q = qq(1.);
        return kk*show(aB.x)*step(.12, q)*step(q, 2.75)*smoothstep(0., .25, s)*bead(s, 5.+13.*aB.w*aB.w, 2.4+4.6*aB.w*aB.z);
      }
      float old() { return .16+.80*smoothstep(.55, 2.5, qq(1.)); }
      vec4 kind(float s) { return vec4(1.3*step(0., qq(s)), .35+.75*s, li*.6, mix(.6, 1.1, step(0., side))); }`, 22),
    threads(s, null, u, Math.round(76 * (1 + hold) * w ** .5), seed * 43 + 9, (r, i) => [form[i % 3].slice(0, 4), spin(r)], MOVE + `
      float qq(float s) { return NOW-aB.y*HOLD+(s-1.)*(.03+.07*aB.z); }
      vec3 P(float s) { return scr(way(aB.x, max(qq(s), 0.), aA)); }
      float wide(float s) { float q = qq(1.); return kk*show(aB.x)*step(0., q)*(1.8+2.*aB.w)*smoothstep(1.7, 1., q); }
      float old() { return 0.; }
      vec4 kind(float s) {
        return vec4(step(0., qq(s))*(.35+.65*aB.w), aB.z, li*step(.35, aB.w), mix(.55, 1.3, step(0., side)));
      }`, 10),
    threads(s, water, u, Math.round(90 * (.5 + hold) * w ** .5), seed * 59 + 7, any, MOVE + `
      float q0() { return (NOW-aB.y*HOLD)/(.55+.35*aB.x); }
      vec3 P(float s) {
        float q = max(q0(), 0.), e = (q*1.6)*(.45+.55*s);
        return scr(vec3(C+dirOf(aA.x+(aA.y-.5)*.6*s)*w*(.16+.14*aA.y+(.26+.34*aA.z)*e*(.6+.6*s)),
          max((60.+90.*aA.w)*(1.8*e-1.25*e*e), 0.)));
      }
      float wide(float s) { float q = q0(); return kk*show(aA.x)*step(0., q)*step(q, 1.)*(5.+9.*aB.z*aB.z)*(1.-.55*s); }
      float old() { return clamp(q0()*.95, 0., 1.); }
      vec4 kind(float s) { return vec4(1.3, .75+.5*aB.w, li*.6, mix(.7, 1.15, step(0., side))); }`, 12),
    drops(s, u, Math.round(900 * (.6 + hold) * w ** .5), seed * 37 + 5, (r, i) => [form[i % 3].slice(0, 4), spin(r)], MOVE + `
      float when() { return NOW-aB.y*HOLD; }
      vec3 w3(float q) { return way(aB.x, max(q, 0.), aA*vec4(1., .8+2.4*aB.z*aB.w, .80+.45*aB.z, 1.)); }
      vec3 D(float q) { return scr(w3(q)); }
      float big() {
        float q = when();
        return kk*show(aB.x)*step(.001, q)*smoothstep(0., 8., w3(q).z)*(1.5+4.6*pow(aB.w, 5.))*smoothstep(2.65, 2., q);
      }
      vec4 kind() { return vec4(.9, .35+.65*aB.z, li*step(.4, aB.z), aB.w); }`),
    puffs(s, u, Math.round(24 + 26 * hold), seed * 13 + 2, (r, i) => [[r() * TAU, i % 2, r(), r()], [r(), r(), r(), r()]], MOVE + `
      float qq() { return (NOW-aB.y*HOLD-aA.y*.7)/2.4; }
      vec3 at() {
        float e = 1.-exp(-max(qq(), 0.)*3.);
        return scr(mix(vec3(C+dirOf(aA.x)*w*(.35+1.1*e*aA.z), hh*(.02+.16*aA.w*e)),
          vec3(C+dirOf(aA.x)*w*(.3+1.2*e*aA.z), hh*(.66+.30*aA.w-.45*qq()*qq())), aA.y));
      }
      float big() { return kk*step(0., qq())*step(qq(), 1.)*(95.+75.*w)*(.6+.6*aB.x)*(.5+.8*qq())*show(aA.x); }
      vec4 kind() {
        return vec4(smoothstep(0., .08, qq())*(.24+.22*aB.w), mix(.16, .95, smoothstep(.05, 1., qq())), li*.6, aB.z);
      }`)];
  parts.push(splats(s, u, Math.round(70 * (.6 + hold)), seed * 47 + 3, any, MOVE + `
    float qq() { return (NOW-1.5-aB.x*(HOLD+.9))/(.8+.4*aB.y); }
    vec2 at() { return C+dirOf(aA.x)*w*(.55+1.75*sqrt(aA.y)); }
    float big() { return kk*(26.+32.*aB.z*aB.z); }`));
  if (lit) parts.push(wires(s, water, u, 7, seed * 23 + 1, (r, i) => [form[1 + i % 2].slice(0, 4), spin(r)], MOVE + `
    vec3 P(float s) { return scr(way(aB.x+(aB.y-.5)*2.6*s, s*min(NOW, .35+.75*aB.z), aA)); }
    float jag() { return kk*34.; }
    float amp() { return show(aB.x)*li*smoothstep(HOLD+.9, HOLD, NOW)*smoothstep(0., .1, NOW); }`));
  drive(s, parts, T, tau, T + hold + 2.7 * tau, here(C, L));
  foamBed(s, C, {T, tau: .27, size: w * 1.15, seed, pal, L, keep: hold, wide: 1.25});
}
/**
 * 道をなめらかな曲線にして、64点の絵(テクスチャ)に焼く。path は [[x, y], ...] か t => 列。3つ目を負にした点は駒の後ろを通る
 *  tex 絵  len 長さ(px)  at(x) 0〜1 の場所の [x, y]  bake(t) 毎コマ呼ぶ。ease を渡すと、長さの順でなく時刻の順に並ぶ
 */
function track(path, ease = x => x) {
  const pts = val(path), N = 64, FINE = 256, data = new Float32Array(N * 4);
  const tex = new THREE.DataTexture(data, N, 1, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  const o = {tex, len: 1};
  o.at = x => {
    const f = clamp(x) * (N - 1), i = Math.min(N - 2, Math.floor(f));
    return [0, 1].map(k => mix(data[i * 4 + k], data[i * 4 + 4 + k], f - i));
  };
  o.bake = t => {
    const p = pts(t).map(q => [q[0], q[1], q[2] ?? 1]), n = p.length - 1;
    const curve = x => {
      const i = Math.min(n - 1, Math.floor(x * n)), f = x * n - i;
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)];
      const on = k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f
        + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3);
      return [on(0), on(1), mix(b[2], c[2], f)];
    };
    const q = Array.from({length: FINE + 1}, (_, i) => curve(i / FINE)), l = [0];
    for (let i = 1; i <= FINE; i++) l.push(l[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    o.len = l[FINE] || 1;
    for (let i = 0, k = 0; i < N; i++) {
      const d = ease(i / (N - 1)) * o.len;
      while (k < FINE - 1 && l[k + 1] < d) k++;
      const f = clamp((d - l[k]) / (l[k + 1] - l[k] || 1));
      for (let j = 0; j < 3; j++) data[i * 4 + j] = mix(q[k][j], q[k + 1][j], f);
    }
    tex.needsUpdate = true;
  };
  return o;
}
const ROAD = `
  vec3 road(float x) {
    float f = clamp(x, 0., 1.)*63.; int i = int(min(floor(f), 62.));
    return mix(texelFetch(way, ivec2(i, 0), 0).xyz, texelFetch(way, ivec2(i+1, 0), 0).xyz, f-float(i));
  }
  vec2 tan_(float x) { vec2 d = road(min(x+.02, 1.)).xy-road(max(x-.02, 0.)).xy; return d/max(length(d), 1e-3); }`;
/**
 * 道に沿って走る太い水の奔流。先頭が泡立ちながら進み、胴は縄のようにねじれて流れ、縁から水の舌としぶきが剥がれる
 *  path [[x, y], ...] か t => 列。2点以上。3つ目に負の数を書いた点([x, y, -1])は駒の後ろを通る
 *  run 着くまで  hold 流れ続ける  out 尾が抜けるまでの秒  w 太さ(px)  sway 胴の揺れ(0 でまっすぐ)
 */
function torrent(s, o = {}) {
  const {path, T = 0, run = .42, hold = .30, out = .38, w = 84, sway = 1, lit = 0, pal = PAL.海, seed = 1} = o;
  const way = track(path), L = val(lit), water = sea(s, pal), end = run + hold + out;
  way.bake(T);
  const u = {way: way.tex, len: way.len, w, sd: seed * 6.13, li: 0, run, hold, out_: out, sway, ...tint(pal)};
  const MOVE = `
    #define CL (t-lag-T0)
    ${ROAD} float headAt(float c) { float q = clamp(c/run, 0., 1.); return q*(1.55-.55*q); }
    float tailAt(float c) { float q = clamp((c-run-hold)/out_, 0., 1.); return q*q*(1.5-.5*q); }
    float gone(float c) { return len*(c/run)*1.05; }
    vec2 mid_(float x, float c) {
      vec2 d = tan_(x); float k = sin(PI*clamp(x, 0., 1.));
      return road(x).xy+vec2(-d.y, d.x)*w*.62*sway*sqrt(k)*((noise(vec2(x*len/210.-c*4.2, sd))-.5)*1.9
        +sin(x*len/85.-c*13.+sd)*.20);
    }
    float body(float x, float hd, float tl) {
      float a = (x-tl)*len, b = (hd-x)*len, g = (x*len-gone(CL))/w;
      return mix(.24*(1.-smoothstep(run+hold, run+hold+.08, CL)), 1., smoothstep(-6., w*1.7, a))
        *(.50+.80*noise(vec2(g*.62, sd+3.))+.42*(noise(vec2(g*1.9, sd+7.))-.5))*(1.+.22*smoothstep(w*2.6, w*.9, b));
    }
    vec3 tube(float x, float r, float ph, float hd, float tl) {
      vec2 d = tan_(x), n = vec2(-d.y, d.x); float R = w*.5*r*body(x, hd, tl);
      return vec3(mid_(x, CL)+n*cos(ph)*R+d*sin(ph)*R*.35, sin(ph)*R);
    }
    float turn(float x, float k) { return k*(x*len/w*1.15-CL*15.); }
    float face(float x) { return side*road(x).z<0.?0.:1.; }`;
  const parts = [
    sheet(s, water, u, [[1.14, 1.05, 1.0, 1.7, .0, .85, .46, 0], [.78, .9, .8, 5.3, .06, 1, .12, 0]], MOVE + `
      float cap(float b) { return clamp(1.-b/(w*1.10), 0., 1.); }
      vec3 S(float a, float s) {
        float hd = headAt(CL), tl = tailAt(CL), x = mix(tl, hd, 1.-pow(1.-s, 1.5)), b = (hd-x)*len, f = cap(b),
          lb = lobe(a+CL*2., aA.w+sd), g = (x*len-gone(CL))/w;
        float r = aA.x*(.62+.76*noise(dirOf(a)*1.9+vec2(aA.w, g*1.5)))*(1.+.70*aA.z*sin(PI*pow(f, .75))*(lb-.25))
          *sqrt(max(1.-f*f, 0.));
        vec3 c = tube(x, r, a+turn(x, aA.y), hd, tl);
        c.xy += tan_(x)*w*(.46*lb*sin(PI*min(f*1.05, 1.))+.34*f*(noise(dirOf(a)*1.6+CL*8.)-.5)); return c;
      }
      vec4 M(float a, float s) {
        float hd = headAt(CL), tl = tailAt(CL), x = mix(tl, hd, 1.-pow(1.-s, 1.5)), b = (hd-x)*len, e = (x-tl)*len,
          g = (x*len-gone(CL));
        float band = smoothstep(.46, .70, noise(dirOf(a)*1.6+vec2(g/w*.55, aA.w)))
          *(.55+.75*noise(dirOf(a)*5.+vec2(g/w*1.8, aA.w)));
        return vec4(g/250., aB.z+.34*cap(b)+.80*smoothstep(w*1.8, 0., e)*step(.001, CL-.06)
          +.60*smoothstep(run+hold, run+hold+out_, CL), aB.y*(1.+.5*cap(b))*smoothstep(0., .02, s)*step(.004, hd-tl), aB.x
          +1.05*cap(b)+1.15*band);
      }
      vec3 K(float a, float s) {
        float x = mix(tailAt(CL), headAt(CL), 1.-pow(1.-s, 1.5));
        return vec3(mix(.50, 1.30, sin(a+turn(x, aA.y))*.5+.5), li, road(x).z);
      }`,
      {n: 72, m: 170, per: 7, row: 2.6, fib: 9, glow: .024, blob: 5}),
    threads(s, water, u, 170, seed * 53 + 7, r => [spin(r), any(r)[1]], MOVE + `
      float born() { return aB.x*(run+hold*.9); }
      float qq() { return (CL-born())/(.10+.17*aA.y); }
      float V() { return len/run*(1.55-1.1*min(born()/run, 1.))*step(born(), run); }
      vec3 P(float s) {
        float c = born(), q = max(CL-c, 0.), hd = max(headAt(c)-.10*w/len, 0.), rr = w*(.05+.15*aA.z*aA.z)*(1.-.55*clamp(qq(), 0., 1.));
        vec2 d = tan_(hd), n = vec2(-d.y, d.x), k = d*(.25+.55*aB.z)*V()+n*sin(aA.x)*w*(2.2+3.6*aA.w)+d*cos(aA.x)*w*(1.+2.*aA.w);
        return vec3(mid_(hd, c)+n*sin(aA.x)*w*.34+k*(1.-exp(-q*7.))/7.+vec2(0., w*7.*q*q)+(d*.8+n*sin(aA.x)*.6)*(s-.5)*2.*rr, 0.);
      }
      float wide(float s) {
        float x = s*2.-1., q = qq();
        return face(headAt(born()))*step(0., q)*step(q, 1.)*2.*sqrt(max(1.-x*x, 0.))*w*(.05+.15*aA.z*aA.z)*(1.-.55*q)*smoothstep(0., .12, q);
      }
      float old() { return .15+.8*clamp(qq(), 0., 1.); }
      vec4 kind(float s) { return vec4(1.5, .55+.6*aB.w, li*.5, .9+.5*aB.y); }`, 8),
    threads(s, water, u, 4, seed * 61 + 5, (r, i) => [[i / 4 * TAU + r() * .9, .90 + .34 * r(), .95 + .2 * r(), r()], [r(), r(), r(), r()]], MOVE + `
      float X(float s) { float hd = headAt(CL), tl = tailAt(CL); return mix(tl, hd-.25*w/len*(1.+aB.x), s); }
      float Z(float s) { return sin(aA.x+turn(X(s), aA.z))*.5+.5; }
      vec3 P(float s) { return tube(X(s), aA.y, aA.x+turn(X(s), aA.z), headAt(CL), tailAt(CL)); }
      float wide(float s) {
        float x = X(s), g = (x*len-gone(CL))/w;
        return face(x)*w*(.16+.20*aB.y)*(.20+1.5*smoothstep(.30, .75, noise(vec2(g*.9, aB.w*31.))))*smoothstep(0., .12, s)
          *smoothstep(0., w*(.6+.7*aB.x), (1.-s)*(headAt(CL)-tailAt(CL))*len);
      }
      float old() { return .34+.6*smoothstep(run+hold, run+hold+out_, CL); }
      vec4 kind(float s) {
        float z = Z(s);
        return vec4(1.4*(.15+.85*z)*step(.01, headAt(CL)-tailAt(CL)),
          1.35*smoothstep(.40, .75, noise(vec2(X(s)*len/60.-gone(CL)/60., aB.w*17.)))*z, li*.22, mix(.45, 1.40, z));
      }`, 90),
    threads(s, null, u, 46, seed * 41 + 9, r => [[r() * TAU, .6 + .6 * r(), 1.05, r()], [r(), r(), r(), r()]], MOVE + `
      float X(float s) { return fract(aB.x+gone(CL)/len*.96)+(s-1.)*(40.+100.*aB.z)/len; }
      float Z(float s) { return sin(aA.x+turn(X(s), aA.z)); }
      vec3 P(float s) { return tube(X(s), aA.y, aA.x+turn(X(s), aA.z), headAt(CL), tailAt(CL)); }
      float wide(float s) { float x = X(1.); return face(x)*step(tailAt(CL)+.02, X(0.))*step(x, headAt(CL))*(1.4+1.9*aB.w); }
      float old() { return 0.; }
      vec4 kind(float s) { return vec4((.30+.70*aB.w)*smoothstep(-.4, .4, Z(s)), aB.z, li*step(.62, aB.w), 1.45); }`, 18),
    threads(s, water, u, 260, seed * 83 + 1, (r, i) => [spin(r), [r(), i % 2, r(), r()]], MOVE + `
      float born() { return aB.x*(run+hold*.95); }
      float qq() { return (CL-born())/(.17+.17*aA.y); }
      vec3 P(float s) {
        float c = born(), q = max(CL-c, 0.)*(.35+.65*s), hd = headAt(c), x = mix(hd*(.08+.9*aB.w), max(hd-.05*w/len, 0.), aB.y),
          v = w*(3.0+3.6*aA.z);
        vec2 d = tan_(x), n = vec2(-d.y, d.x); float go = 1.-smoothstep(run*.75, run, c), sg = sign(sin(aA.x));
        return vec3(mid_(x, c)+n*sg*w*mix(.36, .22, aB.y)+(n*(sg*(.35+.55*abs(sin(aA.x))))+vec2(0., -.40*aA.w)
          +d*(mix(1.1, .55, aB.y)+2.4*go*aA.w-.8*s))*v*q+vec2(0., w*9.*q*q)
          +d*aB.y*step(c, run)*len/run*(1.55-1.1*c/run)*(.50+.62*aB.z)*(1.-exp(-max(CL-c, 0.)*(5.6+1.4*s)))/7., 0.);
      }
      float wide(float s) {
        float q = qq();
        return face(headAt(born()))*step(0., q)*step(q, 1.)*bead(s, w*(.05+.07*aB.z*aB.z), w*(.022+.030*aB.z))
          *smoothstep(0., .15, q);
      }
      float old() { return clamp(qq(), 0., 1.); }
      vec4 kind(float s) { return vec4(1.3, .45+.5*s, li, 1.1); }`, 14),
    drops(s, u, 1900, seed * 29 + 5, (r, i) => [[r() * TAU, r(), i % 5 < 3 ? 1 : 0, r()], [r(), r(), r(), r()]], MOVE + `
      float born() { return aB.x*(run+hold+out_*.6); }
      float when() { return CL-born(); }
      vec3 D(float q) {
        q = max(q, 0.); float hd = headAt(born()), tl = tailAt(born()), x = mix(mix(tl, hd, aA.w), hd-.02*aA.w, aA.z);
        vec2 d = tan_(x), n = vec2(-d.y, d.x); float v = (90.+560.*aB.w*aB.w)*(w/78.), e = (1.-exp(-q*3.5))/3.5;
        vec2 c = mid_(x, born())+n*(aB.y-.5)*w*.9+(dirOf(aA.x)*v
          +d*aA.z*(200.+420.*aB.z)*(1.-smoothstep(run*.8, run, born())*1.4)+vec2(0., -210.*aB.z))*e+vec2(0., 760.*q*q)
          +d*aA.z*len/run*(1.55-1.1*clamp(born()/run, 0., 1.))*(.55+.95*aB.z)*step(born(), run)*(1.-exp(-q*8.))/8.;
        return vec3(c, 0.);
      }
      float big() {
        float q = when(), l = .20+.42*aB.y;
        return face(headAt(born()))*step(0., q)*step(q, l)*(1.5+4.8*pow(aA.y, 5.))*smoothstep(l, l*.5, q);
      }
      vec4 kind() { return vec4(.92, .35+.65*aB.z, li*step(.4, aB.z), aA.y); }`, .022),
    puffs(s, u, 34, seed * 17 + 2, (r, i) => [[r() * TAU, r(), i % 3 ? 1 : 0, r()], [r(), r(), r(), r()]], MOVE + `
      float born() { return aB.x*(run+hold+out_*.5); }
      float qq() { return (CL-born())/(.45+.35*aB.y); }
      vec3 at() {
        float hd = headAt(born()), x = mix(aA.w*hd, hd, aA.z), e = 1.-exp(-max(qq(), 0.)*2.5);
        return vec3(mid_(x, born())+dirOf(aA.x)*w*(.2+.8*e*aB.z)-vec2(0., 26.*e), 0.);
      }
      float big() { return face(headAt(born()))*step(0., qq())*step(qq(), 1.)*w*(1.1+.9*aA.y)*(.5+.9*qq()); }
      vec4 kind() {
        return vec4(smoothstep(0., .1, qq())*(.16+.16*aB.w), mix(.22, .95, smoothstep(.05, 1., qq())), li*.6, aB.z);
      }`)];
  if (lit) parts.push(wires(s, water, u, 3, seed * 7 + 1, even, MOVE + `
    vec3 P(float s) {
      float hd = headAt(CL), tl = tailAt(CL), x = mix(tl, hd, s); vec2 d = tan_(x);
      return vec3(mid_(x, CL)+vec2(-d.y, d.x)*w*.22*sin(x*len/130.+aA.x*TAU-CL*7.), 0.);
    }
    float jag() { return w*.55; }
    float amp() {
      return face(headAt(CL)*.5)*li*step(.02, headAt(CL)-tailAt(CL))
        *smoothstep(.02, .10+.30*smoothstep(run+hold, run+hold+out_*.3, CL), gS)
        *(1.-.75*smoothstep(run+hold, run+hold+out_, CL));
    }`));
  drive(s, parts, T, 1, T + end + .45, t => { way.bake(t); return {li: L(t), len: way.len}; });
}
/**
 * 中心から床の上を外へ走る、低い波の壁。高い所、低い所、途切れがあり、頂が白く砕ける。通った床に泡が残る
 *  from 出る時の半径  r 届く半径(マス)  h 波の高さ(px)  run 走る秒  gap 波の途切れの多さ(0 でほとんど無し)
 */
function surge(s, o = {}) {
  const {T = 0, r = 4.5, from = .5, h = 74, run = .95, gap = .34, lit = 0, pal = PAL.海, seed = 1} = o;
  const C = place(o), L = val(lit), water = sea(s, pal);
  const u = {C: [0, 0], kk: 1, R1: r, R0: from, hh: h, gap, run, sd: seed * 4.71, li: 0, ...tint(pal)};
  const MOVE = `
    #define CL (t-lag-T0)
    float rad(float c) { float q = clamp(c/run, 0., 1.2); return mix(R0, R1, 1.-pow(max(1.-q*.86, 0.), 2.3)); }
    float life(float c) { float q = c/run; return smoothstep(0., .10, q)*(1.-smoothstep(.55, 1.08, q)); }
    float crest(float a, float c) {
      vec2 d = dirOf(a); float n = noise(d*2.3+sd)*.62+noise(d*6.1+sd+4.)*.38;
      return smoothstep(gap-.10, gap+.30, n)*(.55+.65*noise(d*4.+sd*2.))*life(c)
        *(1.-.35*smoothstep(.3, 1., c/run)*noise(d*11.+7.));
    }
    vec3 wall(float a, float s, float c, float k) {
      float H = crest(a, c)*k, R = rad(c)+(noise(dirOf(a)*3.1+sd)-.5)*.55*min(rad(c)*.4, 1.),
        wd = .62*(.5+.5*min(rad(c)/2., 1.));
      float ro = -1.+1.05*smoothstep(0., .75, s)+.42*smoothstep(.55, 1., s),
        z = smoothstep(0., .72, s)-.34*smoothstep(.78, 1., s);
      return vec3(C+dirOf(a)*(R+wd*ro*(.35+.65*H)), hh*H*z);
    }
    float show(float a) { return side*sin(a)<0.?0.:1.; }`;
  const nn = Math.round(TAU * r / .5), parts = [
    sheet(s, water, u, [[1, 0, 0, 1.3, .10, 1, .02, 0], [.62, .3, 0, 6.1, .30, .9, .20, 0]], MOVE + `
      vec3 S(float a, float s) { vec3 w = wall(a+aA.y*.2, s, CL-aA.y*.06, aA.x*1.); return scr(w); }
      vec4 M(float a, float s) {
        float q = CL/run, H = crest(a+aA.y*.2, CL);
        return vec4(s*1.1-CL*1.6, aB.z+.95*smoothstep(.30, 1.05, q)+.42*(1.-smoothstep(.10, .50, H))+.25*smoothstep(.8, 1., s),
          aB.y*smoothstep(.02, .12, H)*smoothstep(1., .93, s)*smoothstep(0., .18, s), aB.x+.85*smoothstep(.52, .80, s)
          +.3*exp(-q*6.));
      }
      vec3 K(float a, float s) { return vec3((.75+.55*smoothstep(.35, .8, s))*mix(.65, 1., step(0., side)), li, sin(a)); }`,
      {n: 420, m: 20, per: nn, row: 2.2}),
    threads(s, null, u, Math.round(70 * r), seed * 41 + 9, any, MOVE + `
      float c0() { return aB.x*run; }
      vec3 w3(float s) { return wall(aA.x+(aA.y-.5)*.06*s, .20+.70*s, CL, 1.02); }
      vec3 P(float s) { return scr(w3(s)); }
      float wide(float s) { return kk*show(aA.x)*(1.5+1.9*aB.w); }
      float old() { return 0.; }
      vec4 kind(float s) {
        float H = crest(aA.x, CL), f = fract(CL*3.4+aB.x);
        return vec4(smoothstep(.10, .35, H)*sin(PI*f)*(.35+.65*aB.w), aB.z, li*step(.35, aB.w), mix(.55, 1.2, step(0., side)));
      }`, 8),
    threads(s, water, u, Math.round(36 * r), seed * 67 + 9, any, MOVE + `
      float born() { return aB.x*run*.85; }
      vec3 P(float s) {
        float q = max(CL-born(), 0.)*(.55+.45*s); vec3 b = wall(aA.x, .72, born(), 1.);
        return scr(vec3(b.xy+dirOf(aA.x+(aA.y-.5)*.5)*q*(2.2+3.2*aA.z)*s,
          max(b.z+(hh*3.6*(.6+.7*aB.y)*q-hh*11.*q*q)*(.35+.65*s), 0.)));
      }
      float wide(float s) {
        float q = (CL-born())/.42;
        return kk*show(aA.x)*step(0., q)*step(q, 1.)*smoothstep(.15, .4, crest(aA.x, born()))
          *bead(s, 4.+5.*aB.z*aB.z, 1.6+2.4*aB.z);
      }
      float old() { return clamp((CL-born())/.42, 0., 1.); }
      vec4 kind(float s) { return vec4(1.2, .5+.4*s, li, 1.); }`, 12),
    drops(s, u, Math.round(420 * r), seed * 31 + 5, any, MOVE + `
      float born() { return aB.x*run; }
      float when() { return CL-born(); }
      vec3 D(float q) {
        q = max(q, 0.); vec3 b = wall(aA.x, .70+.2*aA.y, born(), 1.); float e = (1.-exp(-q*2.5))/2.5;
        return scr(vec3(b.xy+dirOf(aA.x+(aA.y-.5)*1.1)*e*(1.2+4.6*aB.y), max(b.z+hh*(2.+5.2*aB.z)*e-hh*9.*q*q, 0.)));
      }
      float big() {
        float q = when(), l = .25+.35*aB.z;
        return kk*show(aA.x)*step(.001, q)*step(q, l)*smoothstep(.10, .35, crest(aA.x, born()))*(1.5+4.4*pow(aB.w, 5.))
          *smoothstep(l, l*.6, q);
      }
      vec4 kind() { return vec4(.92, .35+.65*aB.y, li*step(.4, aB.y), aB.w); }`, .022),
    puffs(s, u, Math.round(12 * r), seed * 11 + 2, any, MOVE + `
      float born() { return aB.x*run*.9; }
      float qq() { return (CL-born())/(.55+.4*aB.y); }
      vec3 at() {
        vec3 b = wall(aA.x, .6, born(), 1.);
        return scr(vec3(b.xy+dirOf(aA.x)*.35*(1.-exp(-max(qq(), 0.)*3.)), b.z+hh*.5*max(qq(), 0.)));
      }
      float big() {
        return kk*show(aA.x)*step(0., qq())*step(qq(), 1.)*(70.+60.*aA.y)*(.5+.8*qq())*smoothstep(.1, .4, crest(aA.x, born()));
      }
      vec4 kind() {
        return vec4(smoothstep(0., .1, qq())*(.16+.16*aB.w), mix(.22, .95, smoothstep(.05, 1., qq())), li*.6, aB.z);
      }`)];
  if (lit) parts.push(wires(s, water, u, 12, seed * 7 + 1, (r, i) => [[(i + r() * .6) / 12 * TAU, r(), r(), r()], [r(), r(), r(), r()]], MOVE + `
    vec3 P(float s) { return scr(wall(aA.x+(s-.5)*(.45+.5*aB.y), .55+.2*sin(s*9.+aA.y*6.), CL, 1.)); }
    float jag() { return kk*22.; }
    float amp() { return show(aA.x)*li*smoothstep(.12, .4, crest(aA.x, CL)); }`));
  drive(s, parts, T, 1, T + run * 1.1 + .6, here(C, L));
  const S = (r + 1) * 2;
  const bed = s.decal({cell: [0, 0], size: S, u: {q: 0, R: 0, S, sd: seed * 3.1, li: 0, ...tint(pal)}, frag: WORLD + WEB + `
    vec4 fx(vec2 p) {
      vec2 g = vec2(p.x, -p.y)*S*.5;
      float d = length(g), an = atan(g.y, g.x), n = noise(dirOf(an)*3.1+sd), R2 = R+(n-.5)*.5, b = R2-d,
        k = clamp(b/(.6+1.9*min(R*.4, 1.)), 0., 1.);
      if(b<-.25 || q <= 0.) return vec4(0.); float z = smoothstep(.55, 1.7, q), pat = smoothstep(.34, .70, fbm(g*.95+sd));
      vec4 a = foamy(g*3.5+sd, (mix(.70, .10+.42*pat, smoothstep(0., .60, k))*(1.-.75*z)-.26*z*z-.10*smoothstep(.5, 1., k))
        *smoothstep(-.20, .08, b), deep, mid, core);
      vec4 w = film(g+sd, b*.8, z*.9, deep, mid, core); w *= mix(1., .55, k);
      return vec4(w.rgb*(1.-a.a)+mix(a.rgb, a.rgb*vec3(1.12, .86, .52), li*.7)+vec3(1., .58, .10)*li*w.a*.20,
        max(a.a*.94, w.a));
    }`});
  s.tick(t => {
    const q = (t - T) / run;
    bed.on = q > 0 && q < 1.7;
    if (!bed.on) return;
    const c = C(t); bed.move(c[0], c[1], S);
    bed.u.q = q; bed.u.li = L(t); bed.u.R = mix(from, r, 1 - Math.max(1 - Math.min(q, 1.2) * .86, 0) ** 2.3);
  });
}
/**
 * 床に開く渦潮。中心へ落ち込む暗い穴、らせんに巻く泡、外の縁で立ち上がる波としぶき。だんだん速く回り、中心へ締まって消える
 *  r 半径(マス)  open 開く  hold 回り続ける  close 締まる秒  rim 縁の波の高さ(px)  pop 閉じた所で跳ねる水の勢い(0 で無し)
 *  acc [始めの速さ, 終わりの速さ, 秒] 一度も緩まずに速くなり続ける(速さは rad/秒)。その秒で半分ほどに締まって、消える。hold と close は使わない。爆ぜる物は、その時刻に技の側で重ねる
 */
function vortex(s, o = {}) {
  const {T = 0, r = 2.5, open = .45, rim = 46, pop = .8, lit = 0, pal = PAL.海, seed = 1, acc} = o, {hold, close} = acc ? {hold: acc[2] - open, close: .12} : {hold: 2.0, close: .55, ...Object.fromEntries(['hold', 'close'].filter(k => o[k] !== undefined).map(k => [k, o[k]]))};
  const C = place(o), L = val(lit), water = sea(s, pal), end = open + hold + close; if (acc) water.subs = t => Math.max(BLUR, Math.min(18, 6 + 12 * Math.max(0, Math.min(1, (t - T) / acc[2] * 1.5 - .5))) * (t < T + end + .1 ? 1 : 0));
  const AK = acc ? Math.log(acc[1] / acc[0]) / acc[2] : 0, fx = v => v.toFixed(5);
  const u = {
    C: [0, 0], ry: [0, 0], kk: 1, R0: r, Hr: rim, Dp: Math.min(300, 105 * r),
    op: open, ho: hold, cl: close, sd: seed * 3.93, li: 0, ...tint(pal),
  };
  const heat = c => acc ? Math.min(1, Math.max(0, c / acc[2])) : 0, blur = c => acc ? acc[0] * Math.exp(AK * Math.min(c, acc[2])) / 60 * .7 : 0;
  const deep = c => acc ? {Dp: Math.min(300, 105 * r) * (.80 + .20 * heat(c) ** 2), Hr: rim * (.80 + .55 * heat(c) ** 2)} : {};
  const FLOW = (acc ? `
    float rad(float c) { float a = clamp(c/op, 0., 1.), b = smoothstep(${fx(acc[2] - .34)}, ${fx(acc[2])}, c); return R0*(1.-pow(1.-a, 3.)*(1.-.9*a))*(1.-.44*pow(b, 1.4))+.001; }
    float phi(float c) { return ${fx(acc[0] / AK)}*(exp(${fx(AK)}*min(c, ${fx(acc[2])}))-1.)+${fx(acc[1])}*max(c-${fx(acc[2])}, 0.); }
    float str(float c) { return smoothstep(0., op*.6, c)*(1.-smoothstep(${fx(acc[2])}, ${fx(acc[2] + .09)}, c)); }
    float fling(float c) { return .7+2.1*pow(clamp(c/${fx(acc[2])}, 0., 1.), 2.2); }
    float late(float x) { return pow(x, .58); }` : `
    float fling(float c) { return 1.; }
    float late(float x) { return x; }
    float rad(float c) {
      float a = clamp(c/op, 0., 1.), b = clamp((c-op-ho)/cl, 0., 1.);
      return R0*(1.-pow(1.-a, 3.)*(1.-.9*a))*(1.-b*b*(.4+.6*b))+.001;
    }
    float phi(float c) { float b = max(c-op-ho, 0.); return 2.6*c+.95*c*c+5.*b*b; }
    float str(float c) { return smoothstep(0., op*.6, c)*(1.-smoothstep(op+ho+cl*.75, op+ho+cl, c)); }`) + `
    float hz(vec2 g, float c) {
      float RR = rad(c), q = length(g)/RR, a = atan(g.y, g.x), l = log(q+.05), ps = a+2.1*l-phi(c), k = min(RR/1.2, 1.);
      float fun = -Dp*(1.05*exp(-pow(q/.27, 1.2))+.17*smoothstep(1., .1, q)),
        lip = Hr*exp(-pow((q-.91)/.12, 2.))*(.35+1.2*noise(dirOf(a-phi(c)*.62)*2.3+sd));
      float arm = (sin(3.*ps)*.5+.5)*(.6+.4*sin(5.*ps+2.))*13.+(noise(dirOf(ps)*7.+vec2(l*2.+phi(c)*.3, sd))-.5)*12.;
      return (fun+lip+arm*smoothstep(.05, .35, q)*smoothstep(1.06, .8, q))*k*smoothstep(1.12, 1.0, q);
    }`;
  const SEEN = `
    float seen(vec2 g) {
      float z = hz(g, CL), v = 1.; vec2 g0 = g-ry*z;
      for(int i = 1;i <= 9;i++) { float h = mix(z, Hr*1.7, float(i)/9.); v = min(v, smoothstep(9., -1., hz(g0+ry*h, CL)-h)); }
      return v;
    }`;
  const face = WORLD + WEB + RAMP + FLOW + `
    float nb(float a, float k, vec2 o) { if(bl<.03) return noise(dirOf(a)*k+o); float v = 0.; for(int j = 0;j<5;j++) v += noise(dirOf(a+bl*(float(j)*.25-.5))*k+o); return (v*.2-.5)*(1.+1.15*smoothstep(.05, .45, bl))+.5; }
    vec4 fx(vec2 p) {
      vec2 g0 = vec2(p.x, -p.y)*S*.5; float RR = rad(c), st = str(c); if(length(g0)>RR*1.15+.9) return vec4(0.);
      float z1 = Hr*1.7, za = z1, zb = z1, hit = 0.;
      for(int i = 1;i <= 46;i++) {
        float f = float(i)/46.; zb = mix(z1, -Dp*1.2, f*(.30+.70*f)); if(hz(g0+ry*zb, c)>zb) { hit = 1.; break; } za = zb;
      }
      for(int i = 0;i<6;i++) { float m = (za+zb)*.5; if(hz(g0+ry*m, c)>m)zb = m; else za = m; }
      float z = zb; vec2 g = g0+ry*z; float q = length(g)/RR, a = atan(g.y, g.x), l = log(q+.05), ph = phi(c), ps = a+2.1*l-ph;
      if(q>1.16) return vec4(0.); float e = .022*RR+.006;
      vec3 N = normalize(vec3(-(hz(g+vec2(e, 0.), c)-hz(g-vec2(e, 0.), c)), -(hz(g+vec2(0., e), c)-hz(g-vec2(0., e), c)),
        2.*e*97.));
      vec3 V = vec3(0., .74, .67), Lg = normalize(vec3(-.55, -.30, .78));
      float dif = max(dot(N, Lg), 0.), fr = pow(1.-max(dot(N, V), 0.), 3.), sp = pow(max(dot(N, normalize(Lg+V)), 0.), 70.),
        dk = smoothstep(-Dp*.62, -Dp*.03, z);
      float s1 = nb(ps, 5., vec2(l*1.6+ph*.30, sd)), s2 = nb(ps, 14., vec2(sd, l*2.8+ph*.42)),
        s3 = nb(ps, 33., vec2(l*4.+ph*.6, sd*2.)), sk = s1*.42+s2*.34+s3*.24;
      vec3 A = vec3(0.);
      for(int j = 0;j<2;j++) {
        float f = fract(ph*.16+.5*float(j));
        A += (1.-abs(2.*f-1.))*lace(rot(-(2.1*l-ph))*g*3.0*exp(f*.7)+sd+float(j)*7.,
          mix(.80, .12, smoothstep(.40, .62, sk+.16*smoothstep(.55, .95, q)))+.5*smoothstep(.40, .12, q));
      }
      A *= 1.-.70*smoothstep(.12, .45, bl);
      float ed = smoothstep(1.13, .98, q+(noise(dirOf(a-ph*.6)*9.+sd)-.5)*.14),
        line = smoothstep(.56, .74, sk+.05)*smoothstep(.06, .28, q)*(.4+.6*s2),
        crest = smoothstep(.30, 1.05, z/Hr)*smoothstep(.70, .85, q);
      float v = (.05+.52*dif*dif+.30*fr)*mix(.18, 1., dk)+.8*sp*dk; vec3 col = ramp(v);
      float fm = clamp(A.y*.95+line*.55+crest*(.35+.9*s3), 0., 1.)*mix(.15, 1., dk);
      col = mix(col, mix(mix(deep, mid, .70), mix(core, vec3(1.), .45), smoothstep(.15, .75, dif*.7+A.z*.4+crest*.3))*.97,
        fm*.88);
      col *= mix(.06, 1., smoothstep(-Dp*.98, -Dp*.30, z)); if(hit<.5)col = deep*.05;
      col += (mix(mid, core, .55)*exp(-pow(q/.30, 2.))*1.5+mix(mid, core, .35)*pow(line, 1.5)*.7)*hot*hot*hot; float gl = li*st*exp(-pow(q/.42, 2.));
      col += vec3(1., .55, .08)*(gl*(.30+.8*dif)+li*.10*fm)*dk+vec3(1., .74, .26)*li*pow(line, 2.)*.35;
      float al = mix(.90, 1., smoothstep(.9, .6, q))*ed*st;
      al *= mix(1., step(.001, A.x+line+crest), smoothstep(.55, 1., (c-op-ho)/cl)*.8);
      if(near>.5) { float k = smoothstep(4., 16., z)*step(0., g.y)*smoothstep(.70, .80, q); al *= k; }
      return vec4(col*al, al);
    }`;
  const S = (r * 1.15 + 1) * 2;
  const faces = [['floor', 0], ['front', 1]].map(([layer, near]) =>
    s.decal({cell: [0, 0], size: S, div: 40, layer, u: {...u, S, c: 0, near, bl: 0, hot: 0}, frag: face}));
  const slant = p => {
    const [x, y] = ground(...p), q = cellOf(x, y + 1);
    return [q[0] - p[0], q[1] - p[1]];
  };
  s.tick(t => {
    const c = t - T, on = c > 0 && c < end;
    for (const f of faces) {
      f.on = on;
      if (!on) continue;
      const p = C(t); f.move(p[0], p[1], S);
      f.u.c = c; f.u.ry = slant(p); f.u.li = L(t); f.u.bl = blur(c); f.u.hot = heat(c); Object.assign(f.u, deep(c));
    }
  });
  const MOVE = '#define CL (t-lag-T0)\n' + FLOW + SEEN + `float show(float a){return side*sin(a)<0.?0.:1.;}`, parts = [
    sheet(s, water, u, [[.90, 0, 1, 1.9, .20, .95, .22, 0], [.97, .7, .7, 6.3, .35, .8, .42, 0]], MOVE + `
      vec3 S(float a, float s) {
        float RR = rad(CL), b = a+phi(CL)*.62+aA.y, H = lobe(b*1.-phi(CL)*.62, aA.w+sd)*.9+.25, f = s*(1.4-.4*s*s);
        vec2 g = dirOf(b)*RR*(aA.x+.05*s+.20*s*s*H);
        return scr(vec3(C+g, max(hz(dirOf(b)*RR*aA.x, CL), 0.)*.55+Hr*1.25*aA.z*f*H*min(RR/1.2, 1.)*str(CL)));
      }
      vec4 M(float a, float s) {
        float H = lobe(a+aA.y, aA.w+sd);
        return vec4(s*.7+CL*.4, aB.z+.45*(s-.4)+.5*(1.-smoothstep(.05, .45, H))+.7*smoothstep(op+ho, op+ho+cl, CL),
          aB.y*smoothstep(1., .86, s)*smoothstep(0., .10, s)*str(CL), aB.x+.75*smoothstep(.45, .85, s));
      }
      vec3 K(float a, float s) { return vec3(mix(.80, 1.15, step(0., side)), li, sin(a+phi(CL)*.62+aA.y)); }`,
      {n: 260, m: 16, per: Math.round(9 * r + 6), row: 2.4}),
    threads(s, null, u, Math.round(60 * r), seed * 41 + 9, any, MOVE + `
      float Q(float s) { float f = fract(aB.x-phi(CL)*.055); return .10+.92*pow(f, .8)+(1.-s)*(.05+.13*aB.z); }
      vec2 gg(float s) { float q = Q(s); return dirOf(aA.x+phi(CL)-2.1*log(q+.05))*q*rad(CL); }
      vec3 P(float s) { vec2 g = gg(s); return scr(vec3(C+g, hz(g, CL)+2.)); }
      float wide(float s) {
        vec2 g = gg(1.); return kk*(side*max(g.y, -hz(g, CL)-1.)<0.?0.:1.)*step(side, .5)*(1.4+2.*aB.w)*str(CL);
      }
      float old() { return 0.; }
      vec4 kind(float s) {
        float q = Q(s), f = fract(aB.x-phi(CL)*.055);
        return vec4(seen(gg(s))*smoothstep(.03, .30, q)*smoothstep(1.12, .95, q)*smoothstep(0., .12, f)*smoothstep(1., .88, f)
          *(.35+.65*aB.w), aB.z, li*step(.4, aB.w), 1.15);
      }`, 16),
    drops(s, u, Math.round(420 * r), seed * 31 + 5, any, MOVE + `
      float born() { return late(aB.x)*(op+ho+cl*.4); }
      float when() { return CL-born(); }
      float ang() { return aA.x+phi(born())*.62; }
      vec3 D(float q) {
        q = max(q, 0.); float RR = rad(born()), e = (1.-exp(-q*2.4))/2.4, a = ang(); vec2 d = dirOf(a);
        return scr(vec3(C+d*RR*(.92+.10*aA.y)+(vec2(-d.y, d.x)*(1.1+2.2*aA.z)*fling(born())+d*(.3+2.4*aA.y*aA.y))*e*min(RR, 2.),
          max(Hr*(.5+aA.w*.9)+Hr*(2.2+5.5*aB.z)*e-Hr*10.*q*q, 0.)));
      }
      float big() {
        float q = when(), l = .24+.40*aB.z;
        return kk*show(ang())*step(.001, q)*step(q, l)*step(.25, lobe(aA.x, 1.9+sd))*(1.5+4.2*pow(aB.w, 5.))
          *smoothstep(l, l*.6, q);
      }
      vec4 kind() { return vec4(.92, .35+.65*aB.y, li*step(.4, aB.y), aB.w); }`, .022),
    puffs(s, u, Math.round(9 * r), seed * 11 + 2, any, MOVE + `
      float born() { return aB.x*(op+ho); }
      float qq() { return (CL-born())/(.7+.5*aB.y); }
      float ang() { return aA.x+phi(born())*.62+max(qq(), 0.)*.5; }
      vec3 at() { return scr(vec3(C+dirOf(ang())*rad(born())*(.95+.18*max(qq(), 0.)), Hr*(.4+1.1*max(qq(), 0.)))); }
      float big() { return kk*show(ang())*step(0., qq())*step(qq(), 1.)*(70.+60.*aA.y)*(.5+.8*qq()); }
      vec4 kind() {
        return vec4(smoothstep(0., .12, qq())*(.12+.14*aB.w), mix(.24, .95, smoothstep(.05, 1., qq())), li*.6, aB.z);
      }`)];
  if (lit) parts.push(wires(s, null, u, 8, seed * 7 + 1, (r, i) => [[(i + r() * .5) / 8 * TAU, r(), r(), r()], [r(), r(), r(), r()]], MOVE + `
    vec2 gg(float s) { float q = mix(1., .10+.2*aA.y, s); return dirOf(aA.x+phi(CL)-2.1*log(q+.05))*q*rad(CL); }
    vec3 P(float s) { vec2 g = gg(s); return scr(vec3(C+g, hz(g, CL)+2.)); }
    float jag() { return kk*30.*min(rad(CL)/1.6, 1.); }
    float amp() { return step(side, .5)*li*str(CL)*.9*seen(gg(gS)); }`));
  drive(s, parts, T, 1, T + end + .35, t => ({...here(C, L)(t), ry: slant(C(t)), ...deep(t - T)}));
  if (pop) splash(s, {cell: C, T: T + end - close * .16, size: Math.max(1, r * .55), power: pop, lit, pal, seed: seed + 5});
}
/**
 * 斜めに降る雨と、床で跳ねる小さなしぶき。from から to 秒
 *  amt 濃さ。1 で本降り。t => 数 も可  wind 横への流れ(+で左から右へ)  area 降る範囲 [マスu, マスv, 半径]  n 粒の数
 */
function rain(s, o = {}) {
  const {from = 0, to = 3, amt = 1, wind = .22, area = [9, 7, 10.5], n = 760, lit = 0, pal = PAL.海, seed = 1} = o;
  const A = val(amt), L = val(lit);
  const u = {ar: area, wind, amt: 0, li: 0, a0: from, a1: to, sd: seed * 2.3, ...tint(pal)};
  const FALL = `
    float per() { return .52+.30*aB.y; }
    float raw() { return (t-lag-a0)/per()+aB.x; }
    float cyc() { return floor(raw()); }
    float f() { return fract(raw()); }
    vec2 spot() {
      float k = cyc(); vec2 h = vec2(hash(aA.xy*91.+k*1.7), hash(aA.zw*73.+k*2.9));
      return ar.xy+dirOf(h.x*TAU)*sqrt(h.y)*ar.z*vec2(1., .92);
    }
    float on() { float b = (cyc()-aB.x)*per()+a0; return step(a0-.02, b)*step(b, a1)*step(aB.z, amt); }`;
  const parts = [
    threads(s, null, u, n, seed * 41 + 9, even, FALL + `
      vec3 P(float s) {
        vec3 b = scr(vec3(spot(), 0.)); float h = (1.-f()/.72)*1250.+(1.-s)*(100.+140.*aB.w)*(1.+step(.93, aA.x));
        h = max(h, 0.); return vec3(b.xy+vec2(-wind, -1.)*h, 0.);
      }
      float wide(float s) { return step(0., side)*on()*step(f(), .735)*(1.4+1.8*aB.w+step(.93, aA.x)*2.6); }
      float old() { return 0.; }
      vec4 kind(float s) { return vec4(.30+.60*aB.w, .45+.5*aB.z, li*step(.6, aA.y), 1.); }`, 2),
    splats(s, u, n, seed * 41 + 9, even, FALL + `
      vec2 at() { return spot(); }
      float qq() { return on()>.5?(f()-.72)/.28:-1.; }
      float big() { return 24.+34.*aB.w*aB.w; }`)];
  drive(s, parts, from, 1, to + .8, t => ({amt: A(t), li: L(t)}));
}
/**
 * 水煙。横に流れて、端からちぎれてほどける。hold 秒のあいだ湧き続ける
 *  size 広がり(マス)  n 塊の数  wind 流れる速さ(px/秒)  rise 昇る速さ  life 1つの塊の秒  dens 濃さの倍率  height 床からの高さ(px)
 */
function mist(s, o = {}) {
  const {T = 0, hold = 1.2, size = 2, n = Math.round(12 + 9 * size), wind = 70, rise = 26, life = 1.6, dens = 1, height = 34} = o;
  const {lit = 0, pal = PAL.海, seed = 1} = o, C = place(o), L = val(lit);
  const u = {C: [0, 0], kk: 1, sz: size, hold, wind, rise, life, dens, high: height, li: 0, ...tint(pal)};
  const parts = [puffs(s, u, n, seed * 19 + 3, (r, i) => [spin(r), [i / n, r(), r(), r()]], `
    float qq() { return (t-lag-T0-aB.x*hold)/(life*(.7+.6*aB.y)); }
    float ee() { return 1.-exp(-max(qq(), 0.)*1.6); }
    vec3 at() {
      vec3 b = scr(vec3(C+dirOf(aA.x)*sqrt(aA.y)*sz*.5, high*aA.z));
      return vec3(b.xy+vec2(wind*(.4+1.2*aB.w)*life*ee(), -rise*(.6+.8*aA.w)*life*ee()), 0.);
    }
    float big() { return kk*(side*sin(aA.x)<0.?0.:1.)*step(0., qq())*step(qq(), 1.)*(74.+36.*sz)*(.6+.8*aA.w)*(.60+.75*ee()); }
    vec4 kind() {
      return vec4(dens*smoothstep(0., .22, qq())*(.15+.20*aB.w), mix(.26, .96, smoothstep(.05, 1., qq())), li*.7, aB.z);
    }`, true),
  drops(s, u, Math.round(46 * size * dens), seed * 23 + 7, any, `
    float when() { return t-lag-T0-aB.x*(hold+life*.4); }
    vec3 D(float q) {
      q = max(q, 0.); vec3 b = scr(vec3(C+dirOf(aA.x)*sqrt(aA.y)*sz*.6, high*(.3+2.*aA.z)));
      return vec3(b.xy+vec2(wind*(.6+1.6*aB.w)*q+9.*sin(q*3.+aA.w*20.), -rise*1.4*q+46.*q*q), 0.);
    }
    float big() {
      float q = when(), l = .5+.8*aB.y;
      return kk*(side*sin(aA.x)<0.?0.:1.)*step(0., q)*step(q, l)*(1.5+2.6*aA.w*aA.w)*sin(PI*clamp(q/l, 0., 1.))
        *(.6+.4*sin(q*17.+aB.z*30.));
    }
    vec4 kind() { return vec4(.9, .7, li*step(.5, aB.z), aB.w); }`, .05)];
  drive(s, parts, T, 1, T + hold + life * 1.35, here(C, L));
}
/**
 * 光をたたえた一滴。T から end 秒で道を飛び、細い水の尾と雫を引く。着いた所の水は splash で足す
 *  path [[x, y], ...] か t => 列。2点以上  size 玉の幅(px)  tail 尾の長さ(px)  ease 進み方。0〜1 を 0〜1 にする関数
 */
function drop(s, o = {}) {
  const {path, T = 0, end = T + .8, size = 56, tail = 180, ease = q => q * q * (1.6 - .6 * q)} = o;
  const {lit = 1, pal = PAL.海, seed = 1} = o, way = track(path, ease), L = val(lit), water = sea(s, pal), dur = end - T;
  way.bake(T);
  const u = {way: way.tex, len: way.len, dur, sz: size, back: tail / way.len * dur * .8, li: 0, sd: seed * 3.3, ...tint(pal)}, MOVE = `
    #define CL (t-lag-T0)
    ${ROAD} float live(float w) { float q = (CL-w)/dur; return step(0., side)*step(0., q)*step(q, 1.); }
    vec3 was(float w, float off) {
      float q = (CL-w)/dur; vec2 d = tan_(clamp(q, .02, .98)); return vec3(road(q).xy+vec2(-d.y, d.x)*off, 0.);
    }`;
  const parts = [
    threads(s, water, u, 1, seed, () => [[0, 0, 0, 0], [.5, .5, .5, .5]], MOVE + `
      vec3 P(float s) { return was((1.-s)*back*.34+back*.05, 0.); }
      float wide(float s) { return live(back*.05)*sz*.36*pow(s, 1.5); }
      float old() { return .1; }
      vec4 kind(float s) { return vec4(1.5*smoothstep(0., .3, s), .2, li*.6, 1.2); }`, 20),
    threads(s, water, u, 15, seed * 13 + 1, (r, i) => [[(i + r()) / 15, r(), r(), r()], [r(), r(), r(), r()]], MOVE + `
      float w0() { return back*(.22+1.05*aA.x); }
      vec3 P(float s) { return was(w0()+(1.-s)*back*(.05+.09*aB.x), (aA.y-.5)*sz*(.18+.55*aA.x)+sin(w0()*40.+aA.z*TAU)*2.); }
      float wide(float s) { return live(w0())*bead(s, sz*.15*(1.-.6*aA.x), sz*(.065+.085*aB.y)*(1.15-.7*aA.x)); }
      float old() { return .12; }
      vec4 kind(float s) { return vec4(1.6, .15+.6*aB.z, li*.7, 1.25); }`, 16),
    threads(s, null, u, 6, seed * 17 + 1, even, MOVE + `
      vec3 P(float s) { return was((1.-s)*back*(.6+1.1*aA.x)+back*.08, (aA.y-.5)*sz*.62*(1.25-s)); }
      float wide(float s) { return live(back*.08)*(1.6+2.4*aB.w)*s; }
      float old() { return 0.; }
      vec4 kind(float s) { return vec4((.30+.5*aB.z)*s, .3, li, 1.2); }`, 24),
    drops(s, u, 150, seed * 29 + 5, any, MOVE + `
      float when() { return CL-aB.x*dur; }
      vec3 D(float q) {
        q = max(q, 0.); vec2 d = tan_(clamp(aB.x, .02, .98));
        return vec3(road(aB.x).xy+vec2(-d.y, d.x)*(aA.y-.5)*sz*.5+(dirOf(aA.x)*50.+d*150.*aA.z)*(1.-exp(-q*3.))/3.
          +vec2(0., 330.*q*q), 0.);
      }
      float big() {
        float q = when(), l = .20+.45*aB.y;
        return step(0., side)*step(.0, q)*step(q, l)*(1.5+4.*pow(aB.w, 4.))*smoothstep(l, l*.3, q);
      }
      vec4 kind() { return vec4(.92, .4+.6*aB.z, li*step(.35, aB.z), aB.w); }`, .03)];
  const halo = s.quad({size: 10, u: {k: 0, li: 0, mid: pal.mid, core: pal.core}, frag: `
    vec4 fx(vec2 p) {
      float r = length(p), a = atan(p.y, p.x); vec3 c = mix(mid, vec3(1., .58, .10), li);
      float ray = pow(max(cos(a*2.), 0.), 60.)*exp(-r*5.)+pow(max(cos(a*2.+1.5708), 0.), 90.)*exp(-r*9.)*.6;
      return vec4((c*(exp(-r*r*26.)*.36+exp(-r*6.)*.14)+mix(core, vec3(1., .90, .62), li)*ray*.8)*smoothstep(1., .6, r)*k, 0.);
    }`});
  const body = s.quad({size: 10, u: {ang: 0, k_: 1, li: 0, ...tint(pal)}, frag: RAMP + `
    vec4 fx(vec2 p) {
      vec2 q = rot(-ang)*p*1.35; q.x += .10; q.y += sin(q.x*5.+t*15.)*.030*smoothstep(.1, -1., q.x);
      float x = q.x, w = x>0.?.56*sqrt(max(1.-pow(x/.62, 2.), 0.)):.56*pow(max(1.-smoothstep(-.05, 1.28, -x), 0.), 1.12),
        y = abs(q.y)/max(w, 1e-3), a = smoothstep(1.03, .93, y)*step(-1.23, x)*step(x, .62);
      if(a <= 0.) return vec4(0.);
      vec3 N = normalize(vec3(clamp(x/.62, -.25, 1.)*.95, q.y/max(w, 1e-3), .10+sqrt(max(1.-y*y, 0.)))); N.xy = rot(ang)*N.xy;
      vec3 Lg = normalize(vec3(-.45, .72, .52));
      float fr = pow(1.-N.z, 2.), sp = pow(max(dot(N, normalize(Lg+vec3(0., 0., 1.))), 0.), 48.),
        tr = pow(max(dot(N.xy, vec2(.50, -.86)), 0.), 1.3)*smoothstep(1.02, .55, y),
        rim = smoothstep(.80, .97, y)*(.45+.55*smoothstep(-.3, .9, N.y));
      vec2 k = q-vec2(.08, 0.); float in_ = exp(-dot(k, k)*8.), sw = ridge(q*2.6+vec2(-t*2.6, sin(t*3.)*.4));
      vec3 gl = mix(mix(mid, core, .5), vec3(1., .70, .18), li), hot = mix(core, vec3(1., .95, .72), li);
      vec3 c = ramp(.21-.19*fr+.50*tr)+mix(mid, core, .6)*rim*.70+gl*(tr*.45+in_*(.24+1.15*pow(sw, 3.)))
        +hot*(pow(in_, 4.5)*1.15+sp*1.7);
      return vec4(c*a, a*mix(.72, .96, max(in_, fr)))*k_;
    }`});
  drive(s, parts, T, 1, end + .7, t => { way.bake(t); return {li: L(t)}; });
  s.tick(t => {
    const on = t > T && t < end;
    halo.on = body.on = on;
    if (!on) return;
    const e = seg(t, T, end), a = way.at(e), b = way.at(Math.max(0, e - .04)), c = way.at(Math.min(1, e + .04));
    const k = easeOut(seg(t, T, T + .12));
    halo.set(a[0], a[1], size * 6.5); halo.u.k = k;
    body.set(a[0], a[1], size * 2 * k); body.u.ang = Math.atan2(c[1] - b[1], c[0] - b[0]);
    halo.u.li = body.u.li = L(t);
  });
}
/**
 * マスに残る潮溜まり(持ち主が選んだ「寄せ」の色と模様のまま)。湧く時は splash が一緒に上がる。
 *  cells [[u, v, 湧く時刻], ...]  out 引き始める時刻  mud 泥混じり 0〜1  zap 水面を走る電気 [{cell:[u,v], T, end, r:届くマス, k:強さ}]  burst 湧く水の勢い(0 で無し)
 */
function pool(s, o = {}) {
  const {cells = [], out = 99, mud = 0, zap = [], burst = 1, lit = 0, pal = PAL.海, seed = 1} = o;
  const P = cells.map(([x, y, T = 0]) => [Math.floor(x), Math.floor(y), T]), n = P.length, L = val(lit), M = val(mud);
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y0 = Math.min(...ys), y1 = Math.max(...ys) + 1;
  const S = Math.max(x1 - x0, y1 - y0) + 1.6, c0 = [(x0 + x1) / 2, (y0 + y1) / 2], f = v => v.toFixed(3);
  const far = ([x, y]) => Math.min(1, Math.hypot(x + .5 - c0[0], y + .5 - c0[1]) / (S * .5));
  const T1 = P.map((p, i) => out + .55 * (1 - far(p)) + .05 * (i % 3));
  const zp = zap.length ? zap : [{cell: [-99, -99], T: 1e6, end: 1e6}], Z = zp.length;
  const list = (type, a) => `${type}[](${a.join(',')})`;
  const LAND = `
    const vec2 L[${n}] = ${list('vec2', P.map(q => `vec2(${q[0]}.,${q[1]}.)`))};
    const float T0[${n}] = ${list('float', P.map(q => f(q[2])))}, T1[${n}] = ${list('float', T1.map(f))}, O = ${f(out)};
    const vec4 ZP[${Z}] = ${list('vec4', zp.map(z => `vec4(${[...z.cell, z.T, z.end].map(f)})`))};
    const vec2 ZR[${Z}] = ${list('vec2', zp.map(z => `vec2(${f(z.r ?? 2.8)},${f(z.k ?? 1)})`))};`;
  const bed = s.decal({cell: c0, size: S, u: {mudk: 0, li: 0}, frag: LAND + `
    vec2 cyc(float ph) { return vec2(cos(t*1.0471976+ph), sin(t*1.0471976+ph)); }
    float occ(vec2 c, float tt) {
      for(int i = 0;i<${n};i++) if(distance(L[i], c)<.1) {
        float q = tt-T0[i];
        return q <= 0.?0.:(1.-exp(-q*24.))*(1.+.34*exp(-q*5.)*cos(q*17.))*(1.-smoothstep(T1[i], T1[i]+.95, tt));
      }
      return 0.;
    }
    float cov(float a, float s) { return smoothstep(-s, s, a); }
    float fill(vec2 g, float s, float tt) {
      vec2 b = floor(g); float f = 0.;
      for(int j = -1;j <= 1;j++) for(int i = -1;i <= 1;i++) {
        vec2 c = b+vec2(i, j); float o = occ(c, tt); if(o <= 0.) continue; vec2 d = g-c;
        f += o*(cov(d.x, s)-cov(d.x-1., s))*(cov(d.y, s)-cov(d.y-1., s));
      }
      return f;
    }
    vec2 h2(vec2 p) { return vec2(hash(p+3.1), hash(p+17.7)); }
    float web(vec2 p, float ph) {
      p += (vec2(noise(p*.8+ph), noise(p*.8+ph+5.))-.5)*1.1+vec2(sin(p.y*2.3+t*1.0471976+ph), cos(p.x*2.1-t*1.0471976+ph))*.13;
      vec2 b = floor(p); float a = 9., c = 9.;
      for(int j = -1;j <= 1;j++) for(int i = -1;i <= 1;i++) {
        vec2 e = b+vec2(i, j), z = e+.5+.36*sin(t*1.0471976+6.283*h2(e+ph))-p; float d = length(z); if(d<a) { c = a; a = d; }
        else c = min(c, d);
      }
      float w = c-a; return exp(-w*13.)+.30*exp(-w*4.5);
    }
    float net(vec2 p) {
      float a = web(p*2.1, 0.), b = web(p*3.3+4., 2.4);
      return (a*.62+b*.30+a*b*.9)*(.45+.9*smoothstep(.30, .68, noise(p*.9+3.)));
    }
    float vein(vec2 p, float k) {
      vec2 w = vec2(fbm(p*1.6+k*3.7), fbm(p*1.6+k*5.1+9.))*1.5;
      float a = abs(noise(p*1.5+w+k*7.3)-.5), b = abs(noise(p*3.4+w*1.6+k*2.9)-.5);
      return exp(-a*62.)+.55*exp(-b*48.)*smoothstep(.16, .0, a)+.10*exp(-a*12.);
    }
    vec3 spark(vec2 g, float d) {
      vec3 o = vec3(0.);
      for(int i = 0;i<${Z};i++) {
        float q = t-ZP[i].z, l = distance(g, ZP[i].xy), end = ZP[i].w; if(q<0. || t>end || l>ZR[i].x) continue;
        float k = q<.45?floor(t*20.):floor(t*11.)+50., fr = smoothstep(0., .35, q*13.-l),
          am = (exp(-q*3.6)*1.35+(.78+.40*hash(vec2(k, float(i)+3.)))*(1.-smoothstep(end-.55, end, t)))*ZR[i].y,
          pt = mix(1., smoothstep(.26, .50, noise(g*1.1+floor(t*5.5)*3.1)), smoothstep(.3, .8, q)),
          v = vein(g*1.15, k+float(i)*11.)*pt, sh = exp(-abs(d-.05)*26.)*smoothstep(.40, .62, noise(g*4.+k*3.));
        float x = (v+sh*.9)*am*fr*smoothstep(ZR[i].x, ZR[i].x*.8, l);
        o += mix(vec3(1., .66, .10), vec3(1., .96, .76), smoothstep(.45, 1.25, x))*x*1.25
          +vec3(1., .70, .18)*(exp(-q*8.)*.28+.075)*fr*ZR[i].y;
      }
      return o;
    }
    float hgt(vec2 g) { return fbm(g*1.7+cyc(0.)*.22)+.45*fbm(g*4.1+cyc(2.)*.20); }
    vec2 slope(vec2 g) {
      float e = .035; return vec2(hgt(g+vec2(e, 0.))-hgt(g-vec2(e, 0.)), hgt(g+vec2(0., e))-hgt(g-vec2(0., e)))/(2.*e);
    }
    vec4 fx(vec2 p) {
      vec2 g = vec2(${f(c0[0])}, ${f(c0[1])})+vec2(p.x, -p.y)*${f(S / 2)}; float br = .5+.5*sin(t*1.0471976);
      vec2 wb = vec2(noise(g*1.7), noise(g*1.7+9.))-.5, w2 = vec2(fbm(g*5.), fbm(g*5.+4.))-.47;
      float e = smoothstep(O, O+.9, t); vec2 sg = g+wb*.20+w2*.07;
      float f = fill(sg, .36, t), d = f-.33-.035*br-e*(.10+.55*smoothstep(.35, .65, noise(g*2.7+4.)));
      float d0 = t>O?fill(sg+w2*.25, .36, t-.55)-.45-.5*smoothstep(O+.7, O+1.75, t)*(.6+.8*noise(g*3.1)):-1.;
      if(max(d, d0)<-.12) return vec4(0.); float in_ = smoothstep(-.012, .02, d), deep = smoothstep(.02, .58, d);
      vec2 s = slope(g); vec3 c = mix(vec3(.05, .33, .37), vec3(.004, .075, .155), deep); c *= .80+.45*fbm(g*1.1+s*.1);
      float n = net(g+s*.07); float mz = mudk*smoothstep(.22, .70, fbm(g*1.25+cyc(3.)*.25+wb));
      c = mix(c, mix(vec3(.105, .075, .045), vec3(.23, .165, .09), fbm(g*3.3+s*.25)), mz*.85); n *= 1.-mz*.62;
      c += mix(vec3(.20, .74, .74), vec3(.16, .58, 1.), li)*n*mix(.62, .40, deep)*(1.+.15*li)+vec3(.0, .035, .10)*li*(1.-.5*deep);
      float sp = pow(max(dot(normalize(vec3(-s*.42, 1.)), normalize(vec3(.30, -.42, .86))), 0.), 90.);
      c += vec3(.70, .95, 1.)*sp*.12;
      float bub = fbm(g*9.+cyc(1.)*.12), l1 = exp(-pow((d-.012)*46., 2.))*smoothstep(.30, .62, bub+.10),
        l2 = exp(-pow((d-.13-.05*br-(bub-.5)*.10)*30., 2.))*smoothstep(.42, .66, noise(g*3.1+2.))*.55,
        sw = exp(-max(d, 0.)*15.)*.16*bub;
      float foam = clamp(l1+l2+sw, 0., 1.)*max(in_, smoothstep(-.03, 0., d));
      float ph = fract(dot(g, vec2(.150, .085))+(noise(g*1.3)-.5)*.10-t/6.), cr = exp(-pow((ph-.5)*26., 2.)),
        tr = smoothstep(.30, .5, ph)*step(ph, .5);
      c += vec3(.30, .80, .82)*(cr*(.25+.75*smoothstep(.35, .7, bub))*.60+tr*n*.40);
      foam = clamp(foam+cr*smoothstep(.52, .70, bub)*.45*in_, 0., 1.);
      float a = mix(.50, .88, deep)*in_, wet = max(smoothstep(-.12, .0, d),
        smoothstep(.0, .55, d0)*smoothstep(.44, .66, fbm(g*2.6+11.))*.34)*(1.-in_)*.42;
      foam *= 1.-.70*e;
      vec3 zk = spark(g, d)*in_; float zm = clamp(max(zk.r, zk.g)*1.15, 0., .86);
      return vec4((c*mix(.72, 1., deep)*in_+mix(vec3(.72, .93, .95), vec3(.80, .74, .62), mudk*.7)*foam*.80)*(1.-zm)+zk,
        max(max(a, foam*.80), wet));
    }`});
  const first = Math.min(...P.map(p => p[2]));
  s.tick(t => {
    bed.on = t > first && t < out + 1.85;
    bed.u.mudk = M(t); bed.u.li = L(t);
  });
  if (!burst) return;
  const left = [...P], touch = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) <= 1 && Math.abs(a[2] - b[2]) < .12;
  let k = 0;
  const pop = (cell, T, size) => splash(s, {cell, T, size, power: burst, wet: 0, pal, lit, seed: seed + 11 * ++k});
  while (left.length) {
    const g = [left.shift()];
    for (let i = 0; i < g.length; i++) for (let j = left.length - 1; j >= 0; j--) if (touch(left[j], g[i])) g.push(...left.splice(j, 1));
    const gx = g.map(a => a[0]), gy = g.map(a => a[1]), u0 = Math.min(...gx), v0 = Math.min(...gy);
    const w = Math.max(...gx) - u0 + 1, h = Math.max(...gy) - v0 + 1;
    const full = g.length >= w * h * .8 && Math.max(w, h) <= Math.min(w, h) * 1.5;
    if (full) pop([u0 + w / 2, v0 + h / 2], Math.min(...g.map(a => a[2])), Math.min(w, h));
    else for (const a of g) pop([a[0] + .5, a[1] + .5], a[2], 1);
  }
}

return { splash, geyser, torrent, surge, vortex, rain, mist, drop, pool };
};
