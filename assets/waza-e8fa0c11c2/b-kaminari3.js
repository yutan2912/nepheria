// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_雷」から作った。ここは直さない
export default (yobu) => {
const {THREE, clamp, seg, mix, easeOut, easeIn, smooth, blast, rng, ground, cellOf, cellPx} = yobu("舞台");
const {PAL} = yobu("部品_ジュ色");
const {sin, cos, atan2, hypot, floor, round, abs, max, min, exp, log, sign, sqrt, PI} = Math, TAU = PI * 2;
/** [x,y]、t=>[x,y]、駒 のどれでも受けて t=>[x,y] にする。key は駒の時に読む所('at' は丸の中心、'foot' は足元) */
const spot = (p, key = 'at') => typeof p === 'function' ? p : Array.isArray(p) ? () => p : () => p[key];
/** 整数から 0〜1 の乱数。同じ整数なら同じ値 */
const hash1 = n => {
  let x = Math.imul((n | 0) ^ 0x9E3779B9, 0x85EBCA6B);
  x ^= x >>> 13; x = Math.imul(x, 0xC2B2AE35); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
};
/** なめらかに変わる 0〜1 の乱数。z は種(整数) */
const wave = (x, z = 0) => {
  const i = floor(x), f = x - i, a = hash1(i + z * 1013), b = hash1(i + 1 + z * 1013);
  return a + (b - a) * f * f * (3 - 2 * f);
};
/** 時計が止まっている間も、3〜4コマごとに形を変えるための番号 */
const stir = (t, raw) => floor((raw - t) * 60 / 3.5 + 1e-3);
/** 盤の中なら1、端の手前 .5 マスから細って、外では0 */
const edge = (u, v) => clamp(min(u - .08, 19.92 - u, v - .08, 14.92 - v) / .5);
/** 形を番号ごとに1度だけ作って覚えておく */
const memo = make => {
  const m = new Map();
  return (...k) => {
    const id = k.join('|');
    if (!m.has(id)) { if (m.size > 60) m.clear(); m.set(id, make(...k)); }
    return m.get(id);
  };
};
/** 板に渡す色。c 芯、m 色、d 深い色。0 が主の色、1 が従の色 */
const paint = (pal, sub) => ({c0: pal.core, m0: pal.mid, d0: pal.deep, ...(sub && {c1: sub.core, m1: sub.mid, d1: sub.deep})});
const CORE = `
vec4 fx(vec2 p){
  float I=col.x,w=col.z,z=col.w,h=max((w-2.2)/1.7,0.),y=abs(p.y)*w,side=p.y<0.?0.:7.,thick=smoothstep(2.,7.,h);
  float rag=noise(vec2(p.x*6.+z*31.,side+z*9.))*.42+noise(vec2(p.x*19.+z*13.,side+z*5.))*.34-.42;
  float e=h*(1.+thick*rag),b=max(e,.95),c=smoothstep(b+1.,b-1.,y)*min(1.,h*1.45);      // 1pxより細い線は、幅の代わりに明るさを落とす
  float st=noise(vec2(p.x*2.6-t*11.,p.y*2.7+z*13.))*.65+noise(vec2(p.x*7.-t*19.,p.y*5.5+z*5.))*.35;
  float dark=smoothstep(.45,.72,st)*.95+smoothstep(.6,1.,y/max(e,.1))*.6;
  float u=y/max(e,.95),pr=mix(1.45+.75*min(1.,h*.5),.78+2.25*exp(-u*u*3.4),smoothstep(1.6,4.5,h));           // 太い幹は山なり、細い枝は色のついた細い線
  float E=c*(min(I,1.)*(pr-thick*dark*.62)+max(I-1.,0.)*(.35+.75*exp(-u*u*2.5)));
  return col.y<.5?vec4(E,0.,0.,E):vec4(0.,E,0.,E);
}`;
const HALO = `
in vec4 vE;
vec4 fx(vec2 _){
  float x=clamp(vE.x/vE.z,0.,1.),d=length(vec2(vE.x-clamp(vE.x,0.,vE.z),vE.y)),h=mix(vB.x,vB.y,x),I=mix(vB.z,vB.w,x),R=vE.w;
  float q=max(sqrt(d*d+.9)-.5-h*.9,0.),g1=exp(-q/(h*.62+1.5)),g2=exp(-q/(min(h,6.)*1.9+8.));
  float f=smoothstep(R,R*.5,d),thin=min(1.,h*1.3),E=(g1*mix(.34,.86,smoothstep(.8,4.,h))+g2*(.13+.035*min(h,5.))*glow)*f*thin*I;
  return vC.x<.5?vec4(E,0.,0.,E):vec4(0.,E,0.,E);
}`;
const HALO_V = `
in vec4 iA,iB,iC;uniform float sq;out vec2 vUv;out vec4 vB,vC,vE;
void main(){
  vUv=uv;vB=iB;vC=iC;
  vec2 a=vec2(iA.x,iA.y/sq),b=vec2(iA.z,iA.w/sq),d=b-a;float L=max(length(d),.001);d/=L;
  float h=max(iB.x,iB.y),R=h+(min(h,6.)*1.9+8.)*3.0;
  vec2 q=vec2(mix(-R,L+R,uv.x),mix(-R,R,uv.y)),w=a+d*q.x+vec2(-d.y,d.x)*q.y;w.y*=sq;
  vE=vec4(q,L,R);gl_Position=projectionMatrix*viewMatrix*vec4(w,0.,1.);
}`;
const RAMP = `
vec3 ramp(float E,vec3 d,vec3 m,vec3 c){
  m=max(mix(vec3(dot(m,vec3(.3,.59,.11))),m,1.24),0.);
  vec3 q=mix(d,m,.32+.68*smoothstep(.02,.45,E))*min(E,1.2);
  vec3 hi=mix(m,c,.62)*1.22;                                                        // 色と白の間の、明るい中間
  return mix(mix(q*1.12,hi,smoothstep(.85,1.55,E)),mix(c,vec3(1.),.45)*1.55,smoothstep(1.5,2.35,E));
}
vec3 duo(vec3 a,vec3 b,float w){vec3 m=mix(a,b,w);float g=max(m.g-max(m.r,m.b),0.);return m+vec3(g,0.,g);}`;
const HEAT = RAMP + `
vec4 fx(vec2 _){
  vec2 g=gl_FragCoord.xy,E=texture(map,(g+zu)/vec2(1920.,1080.)).rg;
  float n=noise(g*.03+vec2(t*5.,-t*3.))*.55+ridge(g*.05-t*2.)*.45;
  E*=mix(vec2(.12+1.15*n*n+.35*n),vec2(1.),smoothstep(.35,1.15,E));
  float w=smoothstep(-.22,.22,(E.y-E.x)/(E.x+E.y+.02)),a=max(E.x,E.y);
  return vec4(duo(ramp(E.x,d0,m0,c0),ramp(E.y,d1,m1,c1),w),min(a*.95,.95));
}`;
const fields = new WeakMap();
/**
 * 熱さの絵。舞台に1枚だけ持ち、部品を並べる前に、全部の筆をここへまとめて描いておく(稲妻のある所の四角だけを、重ならないように詰める)。
 * 筆ごとに描く先を切り替えると、小さい稲妻1本でも、そのたびに画面1枚ぶんの手間がかかるため。1枚に入り切らない筆だけは、自分の番の直前に、もう1枚の絵(ex)へ描く
 */
const fieldOf = s => {
  const had = fields.get(s.camera); if (had) return had;
  const make = () => new THREE.WebGLRenderTarget(s.W, s.H, {type: THREE.HalfFloatType, depthBuffer: false}), f = {rt: make(), pens: [], spare: null, get ex() { return f.spare ??= make(); }}; fields.set(s.camera, f);
  s.before((t, R) => {
    const PW = f.rt.pw ?? f.rt.width, PH = f.rt.ph ?? f.rt.height, kx = PW / s.W, ky = PH / s.H, l = [];
    for (const pen of f.pens) { const b = pen.box(); if (!b) continue; const x0 = max(0, floor(b[0] * kx) - 2), y0 = max(0, floor(b[1] * ky) - 2); l.push({pen, x0, y0, w: min(PW, Math.ceil(b[2] * kx) + 2) - x0, h: min(PH, Math.ceil(b[3] * ky) + 2) - y0}); }
    if (!l.length) return; l.sort((a, b) => b.h - a.h); let x = 0, y = 0, row = 0; const old = R.getRenderTarget(); R.setRenderTarget(f.rt); R.clear();
    for (const {pen, x0, y0, w, h} of l) { if (x + w > PW) { x = 0; y += row; row = 0; } if (y + h > PH) { pen.put(null); continue; } row = max(row, h); pen.put(R, (x - x0) / kx, (y - y0) / ky); x += w; }
    R.setRenderTarget(old);
  });
  return f;
};
/**
 * 稲妻を描く筆。毎コマ begin → add を何度か → end。出さない時は hide。
 * add({p: 点の並び, h: 点ごとの芯の半分の幅px, I: 点ごとの明るさ(1が白熱), k: 0主の色/1従の色, z: 種})
 */
function makePen(s, {pal = PAL.金, sub = PAL.海, layer = 'front', max: cap = 3200, squash = 1, glow = 1} = {}) {
  const hot = {...s.blend.PREMUL, blendEquation: THREE.MaxEquation}, scene = new THREE.Scene(), field = fieldOf(s);
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1);
  g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv);
  const [A, B, C] = ['iA', 'iB', 'iC'].map(name => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a;
  });
  const m = s.material(HALO, {sq: squash, glow}, 'inst', hot); m.vertexShader = HALO_V;
  const halo = new THREE.Mesh(g, m); halo.frustumCulled = false;
  const core = s.ribbon({max: cap, frag: CORE, layer, blend: hot});
  scene.add(halo, core.mesh);
  const out = s.quad({at: [s.W / 2, s.H / 2], size: [s.W, s.H], layer, frag: HEAT, u: {map: field.rt.texture, zu: [0, 0], ...paint(pal, sub)}});
  let alone = false; out.mesh.onBeforeRender = R => {
    if (!alone) return; const old = R.getRenderTarget();
    R.setRenderTarget(field.ex); R.clear(); R.render(scene, s.camera); R.setRenderTarget(old);
  };
  let list = [], n = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;        // x0〜y1 稲妻と光の届く四角。塗る板をここまで縮める(小さい稲妻1本ごとに画面全体を塗らない)
  const pen = {
    begin() { list = []; n = 0; x0 = y0 = 1e9; x1 = y1 = -1e9; return pen; },
    add({p, h, I, k = 0, z = 0}) {
      const N = p.length; if (N < 2) return pen;
      let L = 0, live = false;
      for (let i = 0; i < N; i++) {
        if (I[i] > .004) live = true;
        if (!i) continue;
        L += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
        if (n >= cap || (I[i] <= .004 && I[i - 1] <= .004)) continue;
        A.setXYZW(n, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]);
        B.setXYZW(n, h[i - 1], h[i], I[i - 1], I[i]);
        C.setXYZW(n, k, z, 0, 0); n++;
        const w = max(h[i - 1], h[i]), r = max(w + (min(w, 6) * 1.9 + 8) * 3, w * 3.8 + 5) + 3, [ax, ay] = p[i - 1], [bx, by] = p[i];        // HALO_V の R と、芯の帯の折れ目の張り出し
        x0 = min(x0, ax - r, bx - r); y0 = min(y0, ay - r, by - r); x1 = max(x1, ax + r, bx + r); y1 = max(y1, ay + r, by + r);
      }
      if (live) list.push({p, uv: [0, L / 100], w: (_, i) => (h[i] * 1.7 + 2.2) * 2, c: (_, i) => [I[i], k, h[i] * 1.7 + 2.2, z % 1]});
      return pen;
    },
    end() {
      g.instanceCount = n; halo.visible = n > 0; A.needsUpdate = B.needsUpdate = C.needsUpdate = true;
      core.draw(list); x0 = max(x0, 0); y0 = max(y0, 0); x1 = min(x1, s.W); y1 = min(y1, s.H);
      out.on = n > 0 && x1 > x0 && y1 > y0; if (out.on) out.set((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0);
    },
    hide() { out.on = false; },
    /** 今の稲妻の四角 [左,上,右,下](px)。出ていなければ null */
    box: () => out.on ? [x0, y0, x1, y1] : null,
    /** まとめの絵へ、dx,dy px ずらして描く。R が null なら、入り切らなかったので、自分の番に1人で描く */
    put(R, dx = 0, dy = 0) { alone = !R; out.u.map = alone ? field.ex.texture : field.rt.texture; out.u.zu = [dx, -dy]; if (R) R.render(scene, new THREE.OrthographicCamera(-dx, s.W - dx, -dy, s.H - dy, -10, 10)); },
  };
  field.pens.push(pen); pen.hide(); return pen;
}
const FOLD = [.34, .72, 1.25, 1.3, 1.1, .9, .72, .6];
/** a から b への折れ線。曲がりの大きさと間隔をそろえない(3回に1回だけ大きく折る)。A は大きい曲がり、B は小さい折れの乱数 */
function zig(A, B, a, b, rough = .14, least = 10) {
  let p = [a, b];
  for (let lv = 0; lv < 8; lv++) {
    const r = lv < 2 ? A : B, q = [p[0]]; let more = false;
    for (let i = 1; i < p.length; i++) {
      const [x0, y0] = p[i - 1], [x1, y1] = p[i], dx = x1 - x0, dy = y1 - y0;
      const f = .3 + r() * .4, side = r() < .5 ? -1 : 1, amp = rough * FOLD[lv] * side * (r() < .3 ? 1.7 : .55) * (.55 + r() * .8);
      const skip = lv > 2 && r() < .28;
      if (hypot(dx, dy) > least * 1.7 && !skip) { q.push([x0 + dx * f - dy * amp, y0 + dy * f + dx * amp]); more = true; }
      q.push(p[i]);
    }
    p = q; if (!more) break;
  }
  return p;
}
/** 折れ線に、道のり(len)と、幹の長さで割った順番(S。頭がここを過ぎると点く)と、太さを付ける */
function strand(p, {L, s0 = 0, h, k = 0, z, taper, fade = 0}) {
  const len = [0];
  for (let i = 1; i < p.length; i++) len.push(len[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const all = len[len.length - 1] || 1;
  const uneven = x => h > 5 ? .78 + .44 * wave(x / 80 + 3, z) : .62 + .76 * wave(x / 46 + 3, z);
  return {p, len, k, z, S: len.map(x => s0 + x / L), h: len.map(x => h * taper(x / all) * uneven(x)), dim: len.map(x => 1 - fade * x / all)};
}
/**
 * 1本の稲妻の形を作る。(0,0) から (L,0) へ向かう座標。
 *  h 幹の芯の半分の幅   branches 枝の数   reach 枝の長さ   free 先が細って消える(何にも当たらない)   thin 両端が細る
 *  cords 幹にきつく巻く太めの筋   braid 幹から離れて戻る筋   sea 従の色の筋   veins 細い筋   k 0主の色/1従の色
 */
function growBolt(seed, turn, L, opt = {}) {
  const {h = 6, rough = .13, branches = 6, reach = 150, free = false, thin = false, cords = 0, braid = 2, sea = 2, veins = 2, k = 0} = opt;
  const A = rng(seed * 7919 + 13), B = rng(seed * 7919 + turn * 104729 + 29), out = [];
  let z = seed * 37 + turn * 5;
  const add = (p, o) => { const x = strand(p, {L, z: z++, ...o}); out.push(x); return x; };
  const trunk = zig(A, B, [0, 0], [L, 0], rough, max(10, h * 2.2)), N = trunk.length;
  const taper = thin ? x => min(1, .06 + x * 4.5, .06 + (1 - x) * 4.5)
    : free ? x => (1 - x) ** .75 * min(1, .5 + x * 8)
    : x => min(1, .55 + x * 7) * (1.08 - .22 * x);
  const T = add(trunk, {h, k, taper});
  const branch = (st, i, w, far, gen) => {
    const p = st.p, a = p[max(0, i - 2)], b = p[min(p.length - 1, i + 2)];
    const th = atan2(b[1] - a[1], b[0] - a[0]) + (B() < .5 ? -1 : 1) * (.28 + B() * .72), l = far * (.28 + B() ** 2.6 * 1.3);
    const q = add(zig(B, B, p[i], [p[i][0] + cos(th) * l, p[i][1] + sin(th) * l], .17, 8),
      {s0: st.S[i], h: w * (.7 + .5 * min(1, l / far)), k: st.k, fade: .5, taper: x => (1 - x) ** .8});
    if (gen >= 2) return;
    for (let j = 0, m = gen ? 1 : 2; j < m; j++) {
      if (B() < .8 && q.p.length > 4) branch(q, floor(q.p.length * (.25 + B() * .5)), w * .55, far * .5, gen + 1);
    }
  };
  for (let j = 0; j < branches; j++) {
    const i = clamp(floor(N * (j + .2 + B() * .7) / (branches + .35)), 1, N - 2);
    branch(T, i, max(.9, T.h[i] * (.26 + B() * .2)), reach, 0);
  }
  for (let j = 0; j < braid; j++) {
    const i = floor(N * B() * .7), e = min(N - 1, i + floor(N * (.14 + B() * .2)));
    if (e - i > 1) add(zig(B, B, trunk[i], trunk[e], .34, 9), {s0: T.S[i], h: .8 + h * .14, k, taper: x => .4 + .6 * sin(x * PI)});
  }
  const normal = i => {
    const a = trunk[max(0, i - 2)], b = trunk[min(N - 1, i + 2)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  };
  const wind = (n, {gap, amp, w, kk = k, part = false}) => {
    for (let j = 0; j < n; j++) {
      const i0 = part ? floor(N * B() * .5) : 0, i1 = part ? min(N - 1, i0 + floor(N * (.3 + B() * .4))) : N - 1;
      const knots = [trunk[i0]];
      let side = B() < .5 ? -1 : 1, at = T.len[i0] + gap * (.4 + B());
      for (let i = i0 + 1; i < i1; i++) {
        if (T.len[i] < at) continue;
        const [nx, ny] = normal(i), d = side * amp * (.35 + B() * .9);
        knots.push([trunk[i][0] + nx * d, trunk[i][1] + ny * d]);
        side = -side; at = T.len[i] + gap * (.6 + B() * .9);
      }
      knots.push(trunk[i1]);
      const p = [knots[0]];
      for (let i = 1; i < knots.length; i++) p.push(...zig(B, B, knots[i - 1], knots[i], .15, 8).slice(1));
      const st = add(p, {s0: T.S[i0], h: w, k: kk, taper: free ? x => (1 - x) ** .6 : part ? x => .35 + .65 * sin(x * PI) : () => 1});
      if (kk && !part) for (let q = 0; q < 2; q++) branch(st, floor(p.length * (.2 + B() * .6)), w * .7, reach * .6, 1);
    }
  };
  wind(cords, {gap: 64, amp: 6 + h * 1.7, w: .7 + h * .26});
  wind(sea, {gap: 92, amp: 12 + h * 2.2, w: .9 + h * .11, kk: 1 - k});
  wind(veins, {gap: 70, amp: 22 + h * 3.4, w: .55 + h * .03, part: true});
  return out;
}
/** 床の根の形。中心からのマスの座標で作る。alt が 0 か 1 の細い枝は、2つの形を行き来させるための物 */
function growRoots(seed, {reach, roots, h}) {
  const r = rng(seed * 6151 + 17), out = []; let z = seed * 53;
  const walk = (x, y, dir, far, w, gen, s0, alt) => {
    const p = [[x, y]], len = [0]; let a = dir, went = 0;
    for (let i = 0; i < 60 && went < far; i++) {
      const st = .08 + r() ** 1.6 * .32;                                                     // 1歩の長さと曲がりをそろえない
      a = dir + (a - dir) * .5 + (r() - .5) * (r() < .3 ? 2.5 : .9);
      const nx = x + cos(a) * st, ny = y + sin(a) * st, split = r(), side = r() < .5 ? -1 : 1, turn = .45 + r() * .85, share = .3 + r() * .5;
      const mid = [(x + nx) / 2 - (ny - y) * (r() - .5) * .75, (y + ny) / 2 + (nx - x) * (r() - .5) * .75];
      if (st > .13) { p.push(mid); len.push(went + st / 2); }
      x = nx; y = ny; went += st; p.push([x, y]); len.push(went);
      if (gen < 3 && i > 0 && split < (gen ? .2 : .34)) {
        for (const v of gen === 0 ? [undefined] : [0, 1]) walk(x, y, a + side * turn * (v ? -1 : 1), (far - went) * share, w * .56, gen + 1, s0 + went, alt ?? v);
      }
    }
    if (p.length < 2) return;
    const id = z++, blue = gen ? id % 5 === 0 : id % 3 === 1;
    out.push({p, len: len.map(v => v * 97), k: blue ? 1 : 0, z: id, alt, S: len.map(v => s0 + v),
      h: len.map(v => w * (1 - v / went) ** .7 * (.6 + .8 * wave(v * 2.2 + 5, id)))});
  };
  for (let i = 0; i < roots; i++) walk(0, 0, (i + r() * .8) / roots * TAU, reach * (.7 + r() * .62), h * (.7 + r() * .6), 0, 0);
  return out;
}
/** 細かい震え。a は大きさpx */
const shiver = (x, y, t, a) => [
  x + a * (sin(x * .021 + y * .013 + t * 37) + .6 * sin(y * .051 - t * 61)),
  y + a * (sin(y * .023 - x * .017 + t * 41) + .6 * sin(x * .047 + t * 53))];
/**
 * 形を画面に置いて筆に渡す。
 *  to 座標の変え方 [x,y]=>[x,y](3つ目に奥行き -1〜1 を返すと、奥は暗くなる。4つ目に 0〜1 を返すと、そこから先を消せる)
 *  head, tail 頭と尻の位置(幹の長さが1)   gain 明るさ   thick 太さ   cut 0〜1 でちぎれる   live 震えの大きさpx   only 描く筋を選ぶ
 *  put [中心, 倍率] を渡すと、to の結果をその倍率で中心に置く
 *  face 1 で手前だけ、-1 で奥だけを描く(駒の後ろに回る筋を、駒の下の層に分けるため)
 */
function ink(pen, shape, to, {head = 9, tail = -9, gain = 1, thick = 1, cut = 0, live = 2.5, t = 0, soft = .05, face = 0, only, put} = {}) {
  for (const st of shape) {
    if (only && !only(st)) continue;
    const n = st.p.length, p = Array(n), h = Array(n), I = Array(n); let inside = 1;
    for (let i = 0; i < n; i++) {
      const s = st.S[i], [x, y, dep, rim = 1] = to(st.p[i]);
      inside = min(inside, rim);
      p[i] = put ? [put[0][0] + x * put[1], put[0][1] + y * put[1]] : live ? shiver(x, y, t, live) : [x, y];
      let on = inside * clamp((head - s) / soft) * clamp((s - tail) / (soft * 2));
      const lead = clamp(1 - (head - s) / .16) * on;                                         // 走る先は明るい
      if (dep !== undefined) on *= face > 0 ? clamp(dep * 6 + .5) : face < 0 ? clamp(.5 - dep * 6) * .8 : mix(.3, 1, seg(dep, -.6, .4));
      if (cut > 0) on *= smooth(seg(wave(st.len[i] / 30 + 7, st.z + 77) * .92 + .08 * hash1(st.z), cut * 1.12 - .1, cut * 1.12 + .12));
      h[i] = st.h[i] * thick * on;
      I[i] = gain * on * st.dim[i] * (1 + .5 * lead);
    }
    if (I.some(v => v > .004)) pen.add({p, h, I, k: st.k, z: st.z * .137});
  }
}
/** a から b へ合わせる座標の変え方。L は形を作った時の長さ */
const along = (a, b, L) => {
  const c = (b[0] - a[0]) / L, d = (b[1] - a[1]) / L;
  return ([x, y]) => [a[0] + x * c - y * d, a[1] + x * d + y * c];
};
/** 玉の表面を這う座標の変え方。r は乱数、R は半径px、o は中心、spin は回り具合 */
function onSphere(r, R, o, spin) {
  const cross = (m, n) => [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]];
  const unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); };
  const a = r() * TAU, z = r() * 2 - 1, q = sqrt(1 - z * z), b = r() * TAU;
  const A = [q * cos(a), z, q * sin(a)], B = unit(cross(A, [cos(b), sin(b) * .8, sin(b * 1.7)])), C = cross(A, B), cs = cos(spin), sn = sin(spin);
  return ([x, y]) => {
    const u = x / R, w = y / R, cu = cos(u) * cos(w), su = sin(u) * cos(w), sw = sin(w);
    const [X, Y, Z] = [0, 1, 2].map(i => A[i] * cu + B[i] * su + C[i] * sw);
    return [o[0] + (X * cs + Z * sn) * R, o[1] + Y * R, Z * cs - X * sn];
  };
}
const STREAK = `
vec4 fx(vec2 p){
  float x=p.x*.5+.5,w=pow(max(sin(3.1416*pow(x,1.7)),0.),1.3),d=abs(p.y)/max(w,.03),c=smoothstep(1.,.05,d)*smoothstep(0.,.55,x);
  return vec4(mix(col,vec3(1.,.97,.86),smoothstep(.5,.0,d)*x*min(1.,gain*gain*.3))*c*gain*1.9,min(c*cover*1.6,.9));
}`;
/** 火花1つの見た目。z 大きさ、k 0→1 で金から橙へ冷えて消える、cold なら従の色 */
const ember = (x, y, z, k, cold, pal, sub) => ({
  x, y, size: z * 2.4, wide: z * .46 * (1 - k * .45), stretch: 2.6,
  color: cold ? sub.mid : [pal.mid[0], pal.mid[1] * (1.08 - .42 * k * k), pal.mid[2] * (1.2 - .9 * k)],
  gain: 2 * (1 - k * k), cover: .5 * (1 - k)});
/**
 * sparks: 火花。at から飛び散り、重さで落ち、床で1度跳ねて消える。
 *  at 場所(t, u => [x, y] で受けると、u に火花ごとの 0〜1 が来る。線の上から出す時に使う)   n 数
 *  speed 飛び出す速さpx/秒   up 上へ跳ねる強さ   dir 飛ぶ向き(ラジアン。無しは四方)   spread 向きの広がり
 *  drop 床までの深さpx   wide 出る所の広がりpx   life 寿命   every この秒の間に、ばらけて出る
 */
function sparks(s, {t0, at, n = 60, speed = 620, up = 260, dir = null, spread = .9, drop = 40, wide = 8, life = .55, size = 1, every = .02, pal = PAL.金, sub = PAL.海, seed = 1, layer = 'front'}) {
  const A = spot(at);
  s.particles(n, seed * 31 + 7, (r, i) => {
    const a = dir === null ? r() * TAU : dir + (r() + r() - 1) * spread, v = speed * (.25 + r() ** 1.7), rise = up * (.2 + r());
    const z = (4.5 + r() ** 2.4 * 11) * size, L = life * (.45 + r() * .9), s0 = t0 + r() * every;
    const w = r() * TAU, d = r() * wide, cold = r() < .24, u = r(), bed = drop * (.4 + r() * .9);
    return t => {
      const q = t - s0; if (q <= 0 || q > L) return null;
      const o = A(t, u), k = q / L, e = (1 - exp(-q * 4.5)) / 4.5, lim = bed + sin(a) * v * e * .3;
      let y = sin(a) * v * e * .72 - rise * q + 1100 * q * q;
      if (y > lim) y = lim - abs(sin((y - lim) * .03)) * 16 * (1 - k);
      const one = ember(o[0] + cos(w) * d + cos(a) * v * e, o[1] + sin(w) * d + y, z, k, cold, pal, sub);
      one.gain *= .7 + .5 * hash1(floor(t * 38) * 7 + i);                                    // 細かくまたたく
      return one;
    };
  }, {frag: STREAK, layer});
  return {end: t0 + every + life * 1.35};
}
const PINS = `
float pins(vec2 d,float r,float f,float s,float th,float far){
  float n=noise(d*f+s),m=noise(rot(.02)*d*f+s),ang=abs(n-.5)*.02/max(abs(m-n),.0025),L=far*(.25+1.1*pow(noise(d*2.3+s*1.7),1.5)),u=r/max(L,.01);
  float w=th*(1.-u)*(1.-exp(-r*30.)*.4),px=fwidth(r)*1.2,e=1.-ang*r/max(w,px);
  return u<1.?clamp(e,0.,1.)*min(1.,w/px)*(2.5-1.7*u):0.;
}`;
const FLARE = RAMP + PINS + `
vec4 fx(vec2 p){
  float r=length(p);vec2 d=p/max(r,1e-3);float n=fbm(rot(a*2.-r*2.)*p*5./(.3+g)+sd);
  float E=max(max(pins(d,r,3.3,sd,.015,g*1.15),pins(d,r,8.1,sd*2.9,.010,g*.72)),pins(d,r,14.,sd*4.1,.007,g*.46))*1.25;
  E*=smoothstep(a*.95-.12,a*.95+.10,r/g+(n-.5)*.2)*(.6+.8*n);                                // 中から抜けて、針だけが外へ飛ぶ
  float R=g*.30*(.5+n),ball=smoothstep(R,R*.3,r)*smoothstep(.42,.02,a+n*.25),fil=pow(ridge(p*8./(.4+g)+n*1.8+sd),7.);
  float core=exp(-r*r*mix(90.,500.,a))*pow(1.-a,3.);
  E=(E+ball*2.6*fil+core*2.8)*k*smoothstep(1.,.8,r);E*=smoothstep(.0,.30,E);
  return vec4(ramp(E,d0,m0,c0),min(E*.6,.92));
}`;
/** flare: 着いた所の、長さのそろわない針の光条と灼けた芯。size 差し渡しpx   life 秒   squash 縦のつぶし */
function flare(s, {t0, at, size = 420, life = .3, gain = 1, squash = 1, pal = PAL.金, seed = 1, layer = 'front'}) {
  const A = spot(at), q = s.quad({size, layer, frag: FLARE, u: {a: 0, g: 0, k: 0, sd: seed * 3.71, ...paint(pal)}});
  s.tick(t => {
    const x = (t - t0) / life; q.on = x >= 0 && x < 1; if (!q.on) return;
    q.set(...A(t), size, size * squash);
    q.u.a = x; q.u.g = .45 + .5 * blast(x, 6); q.u.k = gain * 1.25 * (1 - x) ** .9;
  });
  return {end: t0 + life};
}
const NOVA = RAMP + `
vec4 fx(vec2 p){
  float r=length(p);vec2 d=p/max(r,1e-3);
  float s1=noise(d*2.9+sd),s2=noise(d*7.3+sd*2.),R=g*(.36+.50*s1*s1+.26*s1*s2),u=r/max(R,.01);   // 縁の長さをそろえない
  vec2 q=rot(1.5*g-r*1.9)*p/(.20+g);float n=fbm(q*3.1+sd),m=fbm(q*6.3-sd+a*2.);
  float f=pow(ridge(q*3.3+n*1.8-a*1.3),6.),f2=pow(ridge(q*7.6+m*2.4+a),8.);
  float body=smoothstep(1.,.45,u+(n-.5)*.75)*mix(1.,smoothstep(.0,.9,u+(m-.5)*.9),smoothstep(.06,.55,a))*smoothstep(a*1.15-.35,a*1.15,n*.75+m*.5);
  float E=body*(.015+2.9*f+2.1*f2+.5*n*n*n)*(1.5-1.0*a-.35*u)*k*smoothstep(1.,.85,r),cool=smoothstep(.52,.76,u+(m-.5)*.45+a*.22);
  return vec4(duo(ramp(E,d0,m0,c0),ramp(E*.85,d1,m1,c1),cool),min(E*.6+body*.30*k,.9));
}`;
/** nova: 光の塊。中に稲妻の筋が渦巻き、内は金、外は海の青。広がりながらねじれ、中から抜けて消える。size 差し渡しpx   life 秒   squash 縦のつぶし */
function nova(s, {t0, at, size = 460, life = .42, gain = 1, squash = .82, pal = PAL.金, sub = PAL.海, seed = 1, layer = 'front'}) {
  const A = spot(at), q = s.quad({size, layer, frag: NOVA, u: {a: 0, g: 0, k: 0, sd: seed * 5.13, ...paint(pal, sub)}});
  s.tick(t => {
    const x = (t - t0) / life; q.on = x >= 0 && x < 1; if (!q.on) return;
    q.set(...A(t), size, size * squash);
    q.u.a = x; q.u.g = 1.02 * blast(x + .06, 5.5); q.u.k = 1.35 * gain * (1 - x * x);
  });
  return {end: t0 + life};
}
const POOL = RAMP + PINS + `
vec4 fx(vec2 p){
  float r=length(p);vec2 d=p/max(r,1e-3);float n=fbm(p*4.2+sd),go=mix(.7,1.,smoothstep(0.,.12,a));
  float ray=max(pins(d,r,5.3,sd,.014,go*.95),pins(d,r,12.,sd*2.3,.008,go*.62))*smoothstep(a*1.4-.1,a*1.4+.1,r+(n-.5)*.3)*pow(1.-a,1.2);
  float v=ridge(p*6.+n*2.2+sd*2.),web=smoothstep(.82,.98,v)*smoothstep(.95,.15,r+(n-.5)*.6)*smoothstep(a*1.25,a*1.25-.35,n*1.15+.02);
  float gap=ridge(p*9.+n*3.-sd),body=exp(-r*r*mix(12.,22.,a))*(.02+1.5*n*n*gap)*pow(1.-a,1.7),core=exp(-r*r*90.)*pow(1.-a,5.);
  float E=max(ray*.9,web*mix(1.5,.55,a))+body*.42+core*2.4;
  float far=.74*smoothstep(-.02,.16,a),burn=smoothstep(far,far*.3,r+(n-.5)*.7*far)*smoothstep(1.05,.55,a+(noise(p*9.+sd)-.5)*.5)*.62;   // 焦げ。光のあとから広がる
  return vec4(ramp(E,d0,m0,c0)*k,max(min(E*.8,.9),burn)*min(k,1.))*smoothstep(1.,.75,r);
}`;
/** pool: 床の光だまり。灼けた芯から放射の筋とひびの網が走り、冷えながら焦げを残して、端からちぎれて引く。size マスの数   life 秒 */
function pool(s, {t0, at, size = 5, gain = 1, life = 1.15, pal = PAL.金, seed = 1}) {
  const A = spot(at, 'foot'), d = s.decal({cell: [5, 5], size, frag: POOL, u: {k: 0, a: 0, sd: seed * 2.3, ...paint(pal)}});
  s.tick(t => {
    const x = (t - t0) / life; d.on = x >= 0 && x < 1; if (!d.on) return;
    d.move(...cellOf(...A(t)), size);
    d.u.a = x; d.u.k = gain * min(1, .5 + x * 30);
  });
  return {end: t0 + life};
}
/**
 * bolt: 2点を結ぶ太い稲妻。2コマで届き、4コマごとに形を変えて光り直し、ちぎれて火花を残す。
 *  size 太さと枝の大きさ(1が普通、2が大技)   strikes 光る回数   rough 曲がりの大きさ   branches 枝の数
 *  hit 着いた所のはじけ方の大きさ(0で無し。つなぐだけの線にする時は 0)
 *  返り値 {hit: 届く時刻, end}
 */
function bolt(s, {t0, from, to, size = 1, strikes = 3, rough = .13, branches = 9, hit = 1, pal = PAL.金, sub = PAL.海, seed = 1, layer = 'front', shape: more = {}}) {
  const F = spot(from), T = spot(to), pen = makePen(s, {pal, sub, layer});
  const GAP = 4.2, LAST = 2 + strikes * GAP, END = LAST + 10, land = t0 + 2 / 60;           // コマの数。光り直す間、ちぎれ始め、終わり
  const form = {h: 7.4 * size ** .62, rough, branches, reach: 90 + 80 * size, cords: round(size), ...more};
  const shape = memo((k, v, L) => growBolt(seed + 11, k * 17 + v, L, form));
  s.tick((t, raw) => {
    const f = (t - t0) * 60; if (f < 0 || f > END) return pen.hide();
    const a = F(t), b = T(t), L = max(60, round(hypot(b[0] - a[0], b[1] - a[1]) / 40) * 40), map = along(a, b, L), v = stir(t, raw);
    const k = clamp(floor((f - 2) / GAP), 0, strikes - 1), q = f - 2 - k * GAP;               // 何回目の光か、その中で何コマ目か
    const cut = seg(f, LAST - 2, END) ** .85;
    pen.begin();
    if (f < 2) {                                                                              // 走って届くまで
      ink(pen, shape(k, v, L), map, {t, head: .08 + (f / 2) ** .8, gain: 1.1, thick: .6, live: 2});
    } else {
      if (k > 0 && q < 3.5) {                                                                 // 前の形が、冷えながら残る
        ink(pen, shape(k - 1, v, L), map, {t, gain: .55 * exp(-q * .45), thick: .2, cut: .38 + q * .12, live: 5, only: x => x.h[1] > 1.2});
      }
      const gain = cut > 0 ? mix(.95, .4, cut) : (1.4 - k * .1) * (.7 + .3 * exp(-max(0, q - 1.4) * .7));
      const thick = mix((1.22 - k * .12) * (.82 + .3 * exp(-q * .6)), .42, cut);
      ink(pen, shape(k, v, L), map, {t, head: 1.08 + (f - 2) * .5, gain, thick, cut, live: 2 + cut * 9});
    }
    pen.end();
  });
  if (hit) {
    const on = {at: T, pal, sub, layer}, line = (t, u) => { const a = F(t), b = T(t); return [mix(a[0], b[0], u), mix(a[1], b[1], u)]; };
    nova(s, {...on, t0: land, size: 270 * size ** .7 * hit, life: .3, squash: .9, seed: seed + 6});
    flare(s, {...on, t0: land, size: 330 * size ** .8 * hit, life: .2, seed: seed + 7});
    burstArcs(s, {...on, t0: land, n: 8, reach: 125 * size * hit, size: .62 * size ** .7, seed: seed + 5, sparks: 0});
    sparks(s, {...on, t0: land, n: round(84 * hit), speed: 980 * size ** .5, up: 330, life: .6, size: 1 + .2 * size, seed: seed + 3});
    sparks(s, {...on, t0: t0 + (LAST - 3) / 60, at: line, n: round(34 * hit), speed: 300, up: 90, wide: 26, life: .42, every: .1, seed: seed + 4});   // ちぎれた所から
  }
  return {hit: land, end: t0 + END / 60};
}
/**
 * burstArcs: 1点から四方へ伸びる、長さのそろわない稲妻の束。3コマで伸び切り、2度形を変え、根元から離れて外へちぎれる。
 *  n 本数   reach 長さpx(いちばん長い物でこの1.3倍ほど)   size 太さ   sparks 火花の量(0で無し)
 *  flat 床に寝かせる(盤の遠近に合わせ、盤の外へ出ない。駒の下に描く)
 */
function burstArcs(s, {t0, at, n = 18, reach = 330, size = 1, flat = false, pal = PAL.金, sub = PAL.海, seed = 1, layer = flat ? 'floor' : 'front', sparks: sp = 1}) {
  const A = spot(at, flat ? 'foot' : 'at'), pen = makePen(s, {pal, sub, layer, squash: flat ? .66 : 1}), r = rng(seed * 131 + 3), TURN = [0, 4, 8], END = 20;
  let boss = 0;
  const arms = Array.from({length: n}, (_, i) => {
    const x = r(), c = i === 0 || x < .24 && boss < n * .3 ? 0 : x < .62 ? 1 : 2; if (!c) boss++;       // 0 主役の太い腕、1 中くらい、2 細くて短い。並びはそろえない
    return {a: (i + r() * 1.5) / n * TAU, l: reach * [.72 + r() * .6, .42 + r() * .42, .22 + r() * .26][c],
      h: size * [8.4, 4.6, 2.8][c] * (.75 + r() * .5), k: c && r() < .34 ? 1 : 0, lag: r() * 1.2};
  });
  const shape = memo((i, k, v) => {
    const m = arms[i];
    return growBolt(seed * 41 + i * 3, k * 17 + v, m.l, {h: m.h * (m.k ? .6 : 1), rough: .15, branches: 3 + round(m.l / 150), reach: m.l * .34, free: true, braid: 1, sea: m.k ? 0 : i % 2, veins: 1, k: m.k});
  });
  s.tick((t, raw) => {
    const f = (t - t0) * 60; if (f < 0 || f > END) return pen.hide();
    const o = A(t), v = stir(t, raw), k = f < TURN[1] ? 0 : f < TURN[2] ? 1 : 2, q = f - TURN[k], c = flat ? cellOf(...o) : null;
    const cut = seg(f, 9, END) ** .9, gain = (1.35 - k * .16) * (.55 + .45 * exp(-q * .5)) * mix(1, .5, cut), thick = mix(1.1 - k * .12, .5, cut);
    const tail = f < 8 ? -9 : mix(-.1, .95, seg(f, 8, END) ** 1.2);
    pen.begin();
    arms.forEach((m, i) => {
      const g = f - m.lag; if (g < 0) return;
      const th = m.a + (k ? (hash1(i * 7 + k) - .5) * .22 : 0), C = cos(th), S = sin(th);
      const stand = ([x, y]) => [o[0] + x * C - y * S, o[1] + (x * S + y * C) * .92];
      const lie = ([x, y]) => { const u = c[0] + (x * C - y * S) / 97, w = c[1] + (x * S + y * C) / 97; return [...ground(u, w), undefined, edge(u, w)]; };
      ink(pen, shape(i, k, v), flat ? lie : stand, {t, head: 1.5 * blast(g / 60, 20) + .04, tail, gain, thick, cut: cut * .85, live: 2 + cut * 8});
    });
    pen.end();
  });
  if (sp) sparks(s, {t0, at: A, n: round(90 * sp), speed: 1150 * size, up: flat ? 420 : 240, size, pal, sub, seed: seed + 9});
  return {end: t0 + END / 60};
}
/**
 * skyBolt: 画面の上の外から足元へ落ちる大きな雷。着いた所で光の塊が爆ぜ、床が光って焦げ、床を這う雷と火花が広がる。
 *  to 駒(足元に落ちる)か場所   size 1で駒1つ分、2で大技(脇にも細い雷が落ちる)   lean 上の端を横へずらすpx   strikes 光る回数
 *  floor 床の光と這う雷の量(0で無し)
 *  返り値 {hit: 着く時刻, end}
 */
function skyBolt(s, {t0, to, size = 1, lean = 0, strikes = 4, floor: fl = 1, pal = PAL.金, sub = PAL.海, seed = 1}) {
  const T = spot(to, 'foot'), hit = t0 + 2 / 60, on = {pal, sub}, wide = size ** .8;
  const top = t => { const b = T(t); return [b[0] + lean + (hash1(seed * 7) - .5) * 150, -90]; };
  const low = t => { const b = T(t); return [b[0], b[1] - 14 * size]; };
  if (fl) {
    pool(s, {t0: hit, at: T, size: 5.4 * size ** .8, gain: fl, pal, seed});
    crawl(s, {...on, t0: hit + 1.5 / 60, at: T, reach: 2.7 * size ** .75, size: .85 + .25 * size, roots: 7 + round(1.5 * size), seed: seed + 2});
  }
  const main = bolt(s, {...on, t0, from: top, to: T, size: 1.25 * size, strikes, branches: 9 + round(2 * size), rough: .105, hit: 0, seed, shape: {braid: 1, sea: 2, veins: 2, reach: 130 + 90 * size}});
  if (size > 1.4) [[-1.35, .5, 3], [1.2, -.35, 6]].forEach(([dx, dy, late], i) => {              // 脇の雷。3コマずつ遅れて落ちる
    const side = t => { const c = cellOf(...T(t)); return ground(c[0] + dx, c[1] + dy); };
    bolt(s, {...on, t0: t0 + late / 60, from: t => [top(t)[0] + dx * 130, -90], to: side, size: .55, strikes: 2, branches: 6, hit: .8, seed: seed + 20 + i});
  });
  burstArcs(s, {...on, t0: hit, at: T, n: 9, reach: 250 * wide, size: 1.05 * size ** .5, flat: true, seed: seed + 4, sparks: 0});   // 床へ伸びる太い腕
  nova(s, {...on, t0: hit, at: low, size: 470 * wide, life: .36 + .08 * size, seed: seed + 1});
  burstArcs(s, {...on, t0: hit + 1 / 60, at: low, n: 7, reach: 150 * wide, size: .6 * size ** .5, seed: seed + 8, sparks: 0});
  flare(s, {t0: hit, at: low, size: 520 * size, life: .3, squash: .8, pal, seed: seed + 1});
  sparks(s, {...on, t0: hit, at: T, n: round(150 * size), speed: 1250 * size ** .5, up: 760 * size ** .4, life: .8, size: .95 + .25 * size, drop: 30 * size, seed: seed + 6});
  return {hit, end: main.end};
}
/**
 * crawl: 床を根のように這って広がる雷。先頭が走り、通った所は細かく明滅し、ちぎれて消える。盤の外へは出ない。
 *  at 駒(足元)か場所。駒が動く間に出すなら、その時の足元の [x, y] を渡すと根が床に残る
 *  reach 広がりの半径(マス)   roots 太い根の数   size 太さ   run 走る速さ(大きいほど速い)   life 通った所が残る秒
 */
function crawl(s, {t0, at, reach = 3.2, roots = 9, size = 1, run = 8, life = .62, pal = PAL.金, sub = PAL.海, seed = 1, layer = 'floor'}) {
  const A = spot(at, 'foot'), pen = makePen(s, {pal, sub, layer, squash: .66, glow: .7, max: 5200}), all = growRoots(seed, {reach, roots, h: 5.2 * size});
  const full = reach * 1.5, END = -log(1 - 1.32 / 1.5) / run + life + .05;
  const since = (t, S) => t - t0 + log(1 - min(.999, S / full)) / run;                      // 先頭が S マスの所を通ってからの秒
  s.tick((t, raw) => {
    if (t < t0 || t - t0 > END) return pen.hide();
    const [cu, cv] = cellOf(...A(t)), f = raw * 60, near = cellPx(cu, cv) / 97;
    pen.begin();
    for (const st of all) {
      if (st.alt !== undefined && st.alt !== (floor(f / 4.5 + st.z * .37) & 1)) continue;     // 細い枝は、2つの形を行き来する
      const slot = floor(f / 2.6 + st.z * .61), fl = hash1(slot * 31 + st.z) < .26 ? .22 : .65 + .6 * hash1(slot * 17 + st.z * 3), p = [], h = [], I = [];
      let rim = 1;
      for (let i = 0; i < st.p.length; i++) {
        const S = st.S[i], a = since(t, S), u = cu + st.p[i][0], v = cv + st.p[i][1], [x, y] = ground(u, v), cut = seg(a, life * .28, life);
        rim = min(rim, edge(u, v));                                                           // 盤の端で消える。1度出たら戻らない
        let on = a <= 0 ? 0 : rim * clamp(a * 40);
        if (cut > 0) on *= smooth(seg(wave(st.len[i] / 26 + 5, st.z + 9), cut * 1.1 - .12, cut * 1.1 + .14));
        p.push([x + 1.6 * sin(t * 43 + S * 5 + st.z), y + 1.2 * sin(t * 37 + S * 7 + st.z)]);
        h.push(st.h[i] * near * on * (.64 + .42 * exp(-a * 14)));
        I.push(on * (1.5 * exp(-a * 15) + .95 * exp(-a * 1.7) * mix(1, fl, clamp(a * 12))));
      }
      pen.add({p, h, I, k: st.k, z: st.z * .137});
    }
    pen.end();
  });
  s.particles(round(9 * roots * reach / 3), seed * 67 + 11, r => {
    const st = all[floor(r() * all.length)], j = floor(r() * st.p.length), L = .22 + r() * .34, up = 70 + r() * 190, dx = (r() - .5) * 240;
    const z = 3.5 + r() ** 2 * 7, cold = r() < .3;
    return t => {
      const q = since(t, st.S[j]); if (t < t0 || q <= 0 || q > L) return null;
      const [cu, cv] = cellOf(...A(t)), u = cu + st.p[j][0], v = cv + st.p[j][1]; if (edge(u, v) < .5) return null;
      const [x, y] = ground(u, v);
      return ember(x + dx * q, y - up * q + 620 * q * q, z, q / L, cold, pal, sub);
    };
  }, {frag: STREAK});
  return {end: t0 + END};
}
/**
 * cling: 駒にまとわりつく帯電。足元から這い上がって巻き付き(後ろへ回った所は駒の裏に隠れる)、外へはぜる。
 *  t0〜t1 続く間   power .5 弱い / 1 普通 / 1.6 強い
 */
function cling(s, {t0, t1, actor, power = 1, pal = PAL.金, sub = PAL.海, seed = 1}) {
  const front = makePen(s, {pal, sub}), back = makePen(s, {pal, sub, layer: 'floor'}), OUT = .22, H = 98;       // H は巻き付く高さpx
  const n = round(2.6 + 4.6 * power), whips = round(2.6 * power + .2);
  const per = i => 6 + 4 * hash1(i * 13 + seed), slotOf = (i, f) => { const x = f / per(i) + hash1(i * 5 + seed); return [floor(x), x - floor(x)]; };
  const plan = (i, j) => {
    const h = q => hash1(seed * 977 + i * 101 + j * 1009 + q * 7919);
    return {a: h(1) * TAU, da: (1.3 + h(2) * 2.2) * (h(3) < .5 ? -1 : 1), y0: h(4) * .3, y1: .32 + h(5) * .72, k: h(6) < .3 ? 1 : 0, w: .8 + h(7) * .6, r: .98 + h(8) * .2};
  };
  const wrapShape = memo((i, j, v) => {
    const m = plan(i, j), L = 54 * abs(m.da);
    return {L, st: growBolt(seed * 7 + i, j * 13 + v, L, {h: (1.05 + .55 * power) * m.w, rough: .17, branches: 2 + round(power * 1.4), reach: 26 + 18 * power, braid: 0, sea: 0, veins: power > .8 ? 1 : 0, k: m.k, thin: true})};
  });
  const whipShape = memo((i, j) => {
    const L = (28 + 56 * hash1(i * 3 + j * 7 + seed)) * (.55 + .55 * power);
    return growBolt(seed * 11 + i + 50, j, L, {h: 1.1 + .65 * power, rough: .17, branches: 4, reach: L * .5, free: true, braid: 0, sea: 0, veins: 0, k: hash1(j * 5 + i) < .35 ? 1 : 0});
  });
  s.tick((t, raw) => {
    if (t < t0 || t > t1 + OUT) { front.hide(); back.hide(); return; }
    const x0 = actor.at[0], K = actor.k, base = actor.at[1] + 51 * K, f = raw * 60;            // base は足元の高さ
    const rise = easeOut(seg(t, t0, t0 + .32)), bye = seg(t, t1, t1 + OUT), all = min(1, (t - t0) * 20);
    const wrap = (a0, da, y0, y1, L, r) => ([x, y]) => {                                      // 駒を巻く筒に貼る
      const u = x / L, a = a0 + da * u, h = mix(y0, y1, u) * H * rise - y * .9, R = 53 * r * (1 - .10 * clamp(h / H)), z = sin(a);
      return [x0 + cos(a) * R * K + y * .25, base + (z * R * .40 - h) * K, z];
    };
    front.begin(); back.begin();
    for (let i = 0; i < n; i++) {
      const [j, q] = slotOf(i, f), m = plan(i, j), {L, st} = wrapShape(i, j, floor(q * per(i) / 3.4)), to = wrap(m.a + t * 1.6, m.da, m.y0, m.y1, L, m.r);
      const o = {t, head: 1.3 * easeOut(seg(q, 0, .34)), tail: mix(-.3, 1.1, seg(q, .55, 1) ** 1.3), gain: all * (1.25 - .55 * q), thick: K * (1.1 - .3 * q), cut: max(seg(q, .5, 1.25), bye), live: 1.5 + bye * 10};
      ink(front, st, to, {...o, face: 1}); ink(back, st, to, {...o, face: -1});
    }
    for (let i = 0; i < whips; i++) {                                                         // 外へはぜる短い稲妻
      const [j, q] = slotOf(i + 40, f), e = q * 1.9; if (e > 1 || bye > .6) continue;
      const h = x => hash1(seed * 31 + i * 71 + j * 211 + x), a = h(1) * TAU, y = (.15 + h(2) * .8) * rise;
      const bx = x0 + cos(a) * 46 * K, by = base + (sin(a) * 18 - y * H) * K, th = atan2(sin(a) * .5 - .35, cos(a)) + (h(3) - .5) * .9, C = cos(th) * K, S = sin(th) * K;
      ink(front, whipShape(i, j), ([x, v]) => [bx + x * C - v * S, by + x * S + v * C],
        {t, head: 1.6 * easeOut(seg(e, 0, .4)), tail: mix(-.3, 1.2, seg(e, .5, 1)), gain: all * 1.3, thick: K * (1.15 - .5 * e), cut: seg(e, .5, 1.2)});
    }
    front.end(); back.end();
  });
  s.particles(round(26 * power + 6), seed * 71 + 5, (r, i) => {
    const T = .34 + r() * .5, ph = r();
    return t => {
      if (t < t0 || t > t1 + .25) return null;
      const x = (t - t0) / T + ph, j = floor(x), q = (x - j) * T; if (q > .30 || t - q < t0 || t - q > t1) return null;
      const h = v => hash1(seed * 17 + i * 131 + j * 733 + v), a = h(1) * TAU, K = actor.k, v = (90 + 250 * h(3) ** 2) * (.7 + .4 * power);
      return ember(actor.at[0] + cos(a) * (48 + v * q) * K, actor.foot[1] + (-h(2) * H * .95 + sin(a) * 18 - 130 * h(5) * q + 760 * q * q) * K, (4 + 6 * h(6)) * K, q / .30, h(4) < .3, pal, sub);
    };
  }, {frag: STREAK});
  return {end: t1 + OUT};
}
const NUCLEUS = RAMP + `
float pin(vec2 q,float l,float w){return smoothstep(1.,.15,abs(q.x)/l+abs(q.y)/w);}
vec4 fx(vec2 p){
  float r=length(p);vec2 q=rot(a)*p;float n=noise(vec2(atan(p.y,p.x)*1.6+t*9.,t*13.+sd)),j=.75+.5*noise(vec2(t*21.,sd));
  float core=smoothstep(.150,.112,r+(n-.5)*.05),skin=exp(-max(r-.13,0.)*21.),pins=max(pin(q,.92*j,.052),pin(q.yx,.62*j,.044))*1.9;
  float E=max(max(core*2.6,skin*.95),pins)*k*smoothstep(1.,.8,r);
  return vec4(ramp(E,d0,m0,c0),min(E*.62,.95));
}`;
const ORB = 172;                                                                              // 核の板の差し渡しpx(光の筋の先まで)
/**
 * charge: 駒の周りを回る、ためた電荷の玉 n 個。灼けた核、短い尾、駒とのあいだの細い稲妻。駒の丸を避けて外を回るので、いつも数えられる。
 *  t0〜t1 居る間   gap 1つずつ現れる間   turn 回る速さ(ラジアン/秒)
 *  leave [0番が離れる時刻, 1番が, ...]。chargeFly に渡す時に使う。無い玉は t1 でほどける
 *  返り値 {n, pos(i, t): i番の玉の今の位置, end}
 */
function charge(s, {t0, t1, actor, n = 3, gap = .09, turn = 2.4, leave = [], size = 1, pal = PAL.金, sub = PAL.海, seed = 1}) {
  const pen = makePen(s, {pal, sub}), orbs = Array.from({length: n}, (_, i) => s.quad({size: ORB, frag: NUCLEUS, u: {a: 0, k: 0, sd: i * 3.1, ...paint(pal)}}));
  const born = i => t0 + i * gap, gone = i => leave[i] ?? t1;
  const place = (i, t) => {                                                                   // [x, y, 手前なら+/奥なら-]
    const g = easeOut(seg(t, born(i), born(i) + .34)), a = -PI / 2 + i / n * TAU + turn * (t - t0) - (1 - g) * 2.2, R = actor.k * mix(.35, 1, g);
    return [actor.at[0] + cos(a) * 94 * R, actor.at[1] + 3 * actor.k + sin(a) * 60 * R, sin(a)];
  };
  const slim = {braid: 0, sea: 0, veins: 0};
  const curl = memo((i, j) => growBolt(seed * 3 + i, j, 46, {...slim, h: .8, rough: .2, branches: 1, reach: 16, k: j % 3 === 0 ? 1 : 0}));
  const link = memo((i, j) => growBolt(seed * 5 + i + 30, j, 60, {...slim, h: 1.0, rough: .22, branches: 2, reach: 24, k: hash1(i * 7 + j) < .5 ? 1 : 0}));
  s.tick((t, raw) => {
    const f = raw * 60; pen.begin();
    orbs.forEach((o, i) => {
      const b = t - born(i), e = t - gone(i), out = leave[i] === undefined ? .22 : .001;
      o.on = b >= 0 && e < out; if (!o.on) return;
      const [x, y, z] = place(i, t), end = seg(e, 0, out), k = actor.k * size * mix(.86, 1.1, z * .5 + .5) * (1 - end);
      o.set(x, y, ORB * k * (1 + .9 * exp(-b * 13)));
      o.u.a = t * 2.1 + i; o.u.k = min(1, b * 25) * (1 + .22 * sin(f * 1.9 + i * 2)) * (1 - end * .6);
      const p = [], h = [], I = [];
      for (let j = 0; j < 13; j++) {
        const tt = t - j * .016, u = j / 12; if (tt < born(i)) break;
        const q = place(i, tt);
        p.push([q[0] + sin(j * 2.1 + f * .5) * 1.6 * u, q[1] + cos(j * 1.7 + f * .4) * 1.6 * u]);
        h.push(7 * k * (1 - u) ** 1.3); I.push((1 - u) ** 1.1 * (1 - end));
      }
      pen.add({p, h, I, z: i * .3});
      for (let c = 0; c < 4; c++) {
        const j = floor(f / 3 + c * .25 + i * .7) * 4 + c;
        ink(pen, curl(i, j), onSphere(rng(seed * 101 + i * 7 + j * 13), 25 * k, [x, y], 0), {t, gain: 1.05 * (1 - end), thick: k, live: 0});
      }
      const slot = f / 5 + i * .43, j = floor(slot), q = slot - j;
      if (hash1(j * 19 + i * 5 + seed) < .5 && b > .15 && e < 0) {
        const c = actor.at, l = hypot(x - c[0], y - c[1]) || 1, rim = [0, 1].map(m => c[m] + ([x, y][m] - c[m]) / l * 41 * actor.k);
        ink(pen, link(i, j), along([x, y], rim, 60), {t, head: q * 5, gain: 1.05, cut: seg(q, .5, 1), live: 1});
      }
      if (end > 0) ink(pen, link(i, 900), along([x, y], [x + 26 * end, y - 30 * end], 60), {t, gain: 1 - end, cut: end});   // ほどける
    });
    pen.end();
  });
  for (let i = 0; i < n; i++) sparks(s, {t0: born(i), at: t => place(i, t), n: 9, speed: 330, up: 130, life: .32, size: .8, pal, sub, seed: seed * 9 + i});
  return {n, pos: (i, t) => place(i, t).slice(0, 2), end: t1 + .22};
}
/**
 * chargeFly: 電荷の玉が弧を描いて飛び移る。出だしは速く、頂でゆるみ、着く直前にもう一度速くなる。着いてはじける。
 *  from, to 場所(charge の t => c.pos(i, t) も渡せる)   dur 飛ぶ秒   lift 弧の高さ(距離に対する比)
 *  n 数   gap 1つずつ出る間   boom 着いた時のはじけ方の大きさ(0で無し)
 *  返り値 {hit: 最初の1つが着く時刻, hits: [全部の着く時刻], end}
 */
function chargeFly(s, {t0, from, to, dur = .46, lift = .26, n = 1, gap = .08, size = 1, boom = 1, pal = PAL.金, sub = PAL.海, seed = 1}) {
  const F = spot(from), T = spot(to), pen = makePen(s, {pal, sub}), BIG = ORB + 4, on = {at: T, pal, sub};
  const orbs = Array.from({length: n}, (_, i) => s.quad({size: BIG, frag: NUCLEUS, u: {a: 0, k: 0, sd: i * 2.3 + 9, ...paint(pal)}}));
  const hits = orbs.map((_, i) => t0 + i * gap + dur);
  const ease = q => { const x = 2 * q - 1; return .5 + .5 * sign(x) * abs(x) ** 2.1 * .84 + (q - .5) * .16; };
  const curl = memo((i, j) => growBolt(seed * 3 + i + 70, j, 40, {h: 1.3, rough: .24, branches: 1, reach: 18, braid: 0, sea: 0, veins: 0, k: j % 2}));
  const at = (i, q, t) => {                                                                   // i番の、飛び具合 q(0〜1)での場所
    const a = F(t0 + i * gap), b = T(t), e = ease(clamp(q)), w = 1 - e, dx = b[0] - a[0], dy = b[1] - a[1], d = hypot(dx, dy);
    const side = (hash1(i * 11 + seed) - .5) * d * .24 * (n > 1 ? 1 : .3), up = d * lift + 46;
    const m = [(a[0] + b[0]) / 2 - dy / (d || 1) * side, (a[1] + b[1]) / 2 - up * 1.5 + side * .3];
    return [0, 1].map(j => w * w * a[j] + 2 * w * e * m[j] + e * e * b[j]);
  };
  const TAILS = [[2.5, 6.4, 0, 3, .15], [11, 1.5, 1, 5, .19], [15, 1.1, 0, 8, .17]];
  s.tick((t, raw) => {
    const f = raw * 60; pen.begin();
    orbs.forEach((o, i) => {
      const q = (t - t0 - i * gap) / dur; o.on = q >= 0 && q < 1; if (q < 0 || q > 1 + .16 / dur) return;
      const c = at(i, q, t), late = max(0, q - 1) * dur / .16;                                // late は着いた後、尾がちぎれる具合
      if (o.on) {
        const was = at(i, q - .02, t);
        o.set(...c, BIG * size * (1 + .35 * exp(-q * 14)));
        o.u.a = atan2(c[1] - was[1], c[0] - was[0]); o.u.k = 1.15 + .2 * sin(f * 2.1);
        for (let j = 0; j < 3; j++) {
          const m = floor(f / 2.6 + j * .33) * 3 + j;
          ink(pen, curl(i, m), onSphere(rng(seed * 77 + m * 13), 24 * size, c, 0), {t, gain: 1.1, thick: size, live: 0});
        }
      }
      for (const [amp, w, k, sd, span] of TAILS) {
        const p = [], h = [], I = [];
        for (let j = 0; j < 26; j++) {
          const u = j / 25, past = q - u * span / dur; if (past < 0) break;
          const a = at(i, min(1, past), t), b = at(i, min(1, past) - .012, t), l = hypot(a[0] - b[0], a[1] - b[1]) || 1;
          const off = (wave(j * .8 + floor(f / 2.5) * 7, sd + i) - .5) * 2 * amp * size * min(1, u * 5);
          const cut = late > 0 ? smooth(seg(wave(j * .5, sd + i * 3), late * 1.1 - .1, late * 1.1 + .15)) : 1;
          p.push([a[0] - (a[1] - b[1]) / l * off, a[1] + (a[0] - b[0]) / l * off]);
          h.push(w * size * (1 - u) ** (k ? .5 : 1.1) * cut); I.push(1.15 * (1 - u) ** .8 * cut);
        }
        pen.add({p, h, I, k, z: i * .3 + sd});
      }
    });
    pen.end();
  });
  if (boom) hits.forEach((h, i) => {
    nova(s, {...on, t0: h, size: 250 * size * boom, life: .3, squash: .9, seed: seed + i});
    flare(s, {...on, t0: h, size: 360 * size * boom, life: .24, seed: seed + i});
    burstArcs(s, {...on, t0: h, n: 9, reach: 135 * size * boom, size: .6 * size, seed: seed + i * 5, sparks: .6});
  });
  sparks(s, {t0, at: () => F(t0), n: 14, speed: 380, up: 120, life: .3, pal, sub, seed: seed + 40});
  return {hit: hits[0], hits, end: hits[n - 1] + .35};
}
const HEART = `
vec4 fx(vec2 p){
  p*=1.86;float r=length(p);vec2 w=vec2(fbm(p*2.2+t*3.1+sd),fbm(p*2.2-t*2.7+sd+7.))-.5,q=rot(t*4.+r*2.2)*p+w*.9;
  float n=fbm(q*2.4+sd),v=pow(ridge(q*2.3+n*1.5+t*1.3),7.),v2=pow(ridge(q*4.9-n*2.-t*1.9),9.);
  float in_=smoothstep(1.,.80,r+(noise(p*3.4+vec2(t*5.,-t*4.)+sd)-.5)*.18),limb=smoothstep(.30,.95,r),core=exp(-dot(p-w*.3,p-w*.3)*mix(26.,3.4,a*a*a));
  vec3 c=d1*(.35+1.3*n)+m1*limb*(.10+.75*n*n)+mix(m0,c0*1.2,v)*v*(1.3+a)+mix(m1,c1,v2)*v2*.9;
  c+=mix(m0,c0*1.3,smoothstep(.25,.8,core))*core*(1.1+1.4*a);
  return vec4(c*in_*k,in_*.90*min(k,1.));
}`;
/**
 * ball: 溜め。稲妻が丸く押し固められていく玉。中で光が暴れ、外から細い稲妻と光の粒が吸い込まれる。
 *  玉は縮み続け、一度も膨らまない。t1 で点につぶれて消える(そこへ次の技をつなぐ)
 *  r0, r1 始めと終わりの半径px   arcs 玉を編む稲妻の数   pull 吸い込まれる稲妻の数   inside 玉の中の色(pal と sub を入れ替えても、中は海のまま)
 *  返り値 {hit: 点につぶれる時刻(次の技の t0 に使う), end}
 */
function ball(s, {t0, t1, at, r0 = 118, r1 = 44, arcs = 17, pull = 9, pal = PAL.金, sub = PAL.海, inside = PAL.海, seed = 1, layer = 'front'}) {
  const A = spot(at), D = t1 - t0, radius = t => mix(r0, r1, easeOut(seg(t, t0, t1)) * .6 + easeIn(seg(t, t0, t1)) * .4);
  const heart = s.quad({size: 100, layer, frag: HEART, u: {k: 0, a: 0, sd: seed * 1.7, ...paint(pal, inside)}}), pen = makePen(s, {pal, sub, layer, max: 4200});
  const web = memo((i, j) => growBolt(seed * 13 + i, j, 90 + 150 * hash1(i * 7 + j * 3 + seed),
    {h: 1.3 + 1.7 * hash1(i * 5 + j) ** 2, rough: .15, branches: 3, reach: 46, braid: 0, sea: 0, veins: 0, k: (i + j) % 4 === 1 ? 1 : 0}));
  const chord = memo((i, j) => growBolt(seed * 17 + i, j, 150, {h: 2.4, rough: .2, branches: 4, reach: 44, braid: 1, sea: 0, veins: 0, k: i === 2 ? 1 : 0}));
  const drawn = memo((i, j) => growBolt(seed * 19 + i, j, 240, {h: 2.2, rough: .15, branches: 5, reach: 60, braid: 0, sea: i % 2, veins: 0, k: i % 3 === 1 ? 1 : 0}));
  s.tick((t, raw) => {
    const close = seg(t, t1, t1 + 4 / 60); if (t < t0 || close >= 1) { heart.on = false; return pen.hide(); }
    const o = A(t), f = raw * 60, x = seg(t, t0, t1), r = radius(t) * (1 - close ** .6), sc = r / 80;
    const come = smooth(seg(t, t0 + .05, t0 + .05 + min(.3, D * .4))), glow = come * smooth(seg(t, t0 + D * .12, t0 + D * .4));
    const polar = (a, d, flat = 1) => [o[0] + cos(a) * d, o[1] + sin(a) * d * flat];
    heart.on = glow > 0; heart.set(o[0], o[1], r * 3.4); heart.u.k = glow * (1 + close * 1.2); heart.u.a = x;
    pen.begin();
    for (let i = 0; i < arcs; i++) {                                                          // 玉の表面を編む。1本ずつ増える
      const c = f / 4.2 + i * .37, j = floor(c), q = c - j, from = t0 + D * .34 * i / arcs, on = seg(t, from, from + .05); if (on <= 0) continue;
      ink(pen, web(i, j), onSphere(rng(seed * 211 + i * 17 + j * 37), 80, [0, 0], t * 3 + i), {t, head: 1.5 * seg(q, 0, .3), cut: seg(q, .55, 1.2), gain: on * mix(1, 1.2, x), live: 0, put: [o, sc]});
    }
    if (come > .4) for (let i = 0; i < 3; i++) {                                              // 中を横切って暴れる
      const j = floor(f / 3.3 + i * .33), h = v => hash1(seed + i * 41 + j * 83 + v), a = h(1) * TAU, b = a + PI + (h(2) - .5) * 1.5;
      ink(pen, chord(i, j), along(polar(a, r * .9), polar(b, r * .9), 150), {t, gain: 1.15 * come, thick: .5 + .6 * sc, live: 1});
    }
    for (let i = 0; i < pull; i++) {                                                          // 外から吸い込まれる。だんだん速い
      const per = mix(18, 11, x) + 5 * hash1(i * 3 + seed), c = f / per + i * .41, j = floor(c), q = c - j;
      if (t1 - t < (1 - q) * per / 60 * .4 || t - t0 < q * per / 60) continue;
      const h = v => hash1(seed * 3 + i * 53 + j * 97 + v), a = h(1) * TAU, far = r + 90 + 170 * h(2), a2 = a + .7 * (h(3) - .2);
      ink(pen, drawn(i, j), along(polar(a, far, .86), polar(a2, r * .85), 240), {t, head: 1.4 * q ** 1.25 + .04, tail: 1.75 * q ** 3.2 - .35, soft: .1, thick: .75 + .35 * x, live: 2});
    }
    pen.end();
  });
  s.particles(190, seed * 91 + 3, (r, i) => {
    const a = r() * TAU, far = 130 + r() * 260, s0 = t0 + r() * D * .92, L = .22 + r() * .26, z = 4 + r() * r() * 11, cold = i % 3 === 0;
    return t => {
      const q = (t - s0) / L; if (q < 0 || q > 1 || t > t1) return null;
      const o = A(t), e = q ** 2.4, w = a + e * 1.3, d = mix(far + radius(t), radius(t) * .3, e);
      return {x: o[0] + cos(w) * d, y: o[1] + sin(w) * d * .86, size: z * 1.8, wide: z * .48, stretch: 2.4, color: cold ? sub.mid : pal.mid, gain: 1.6 * sin(min(1, q * 1.3) * PI * .5) * (1 - q ** 6), cover: .35};
    };
  }, {frag: STREAK, layer});
  flare(s, {t0: t1, at: A, size: r0 * 3.6, life: .16, pal, seed: seed + 3, layer});
  return {hit: t1 + 3 / 60, end: t1 + .16};
}

return { sparks, flare, nova, pool, bolt, burstArcs, skyBolt, crawl, cling, charge, chargeFly, ball };
};
