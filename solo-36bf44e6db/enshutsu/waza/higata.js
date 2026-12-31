// 試す/enshutsu/utsusu.mjs が、VFX支部の「干潟の玉座」から作った。ここは直さない
export default (yobu) => {
const {THREE, W, H, seg, mix, clamp, smooth, easeIn, easeOut, blast, ground, groundInto, stand, rng, CELL, sub, tight, foe} = yobu("舞台");
const {PAL} = yobu("色");
const 水 = yobu("部品_水");
const 光 = yobu("部品_光");
const {sigil} = yobu("部品_陣");
const {dash} = yobu("部品_駒");
const {sin, cos, exp, max, min, abs, PI, sqrt, hypot, atan2, floor, round, sign} = Math, TAU = PI * 2;
const HIT = .90, CU = 10.5, CV = 8.5, BACK = 7.0, FALL = HIT + .60, LAND = HIT + 1.02, END = 3.3;
const info = {sec: END, stops: [[HIT + .10, .067]], HIT};
const pal = p => ({core: p.core, mid: p.mid, deep: p.deep});
const spring = x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;               // 少し行き過ぎて止まる
const SHADE = `
  vec3 ramp(float v){vec3 c=mix(deep*.55,mix(deep,mid,.34),smoothstep(0.,.30,v));c=mix(c,mid*vec3(.80,.96,1.04),smoothstep(.26,.60,v));return mix(c,core,smoothstep(.60,1.,v))+core*max(v-1.,0.)*1.1;}
  float TH(vec2 u,float l){return textureLod(map,u,l).r;}
  vec2 slope(vec2 u,float l,float e){vec2 d=e/vec2(1920.,1080.);return vec2(TH(u+vec2(d.x,0.),l)-TH(u-vec2(d.x,0.),l),TH(u+vec2(0.,d.y),l)-TH(u-vec2(0.,d.y),l))/(2.*e);}
  vec4 fx(vec2 _){
    vec2 uv=gl_FragCoord.xy/vec2(1920.,1080.);vec4 f=texture(map,uv),m=textureLod(map,uv,3.);if(m.r+m.b<.004)return vec4(0.);
    float h=f.r,aw=clamp(fwidth(h)*.9,.03,.22),th=.20,cv=smoothstep(th-aw,th+aw,h);
    vec2 g=slope(uv,0.,1.)/(h+.40),G=slope(uv,3.,7.)/(m.r+.35);
    vec3 N=normalize(vec3(-g*5.-G*6.,1.)),B=normalize(vec3(-G*30.,1.)),L=normalize(vec3(-.42,.74,.52)),HV=normalize(L+vec3(0.,0.,1.));
    float fo=clamp(f.g/max(h,.05),0.,1.4),sh=clamp(f.a/max(h,.05),0.,1.8),dep=1.-exp(-h*.55);
    float dif=dot(B,L)*.5+.5,dn=dot(N,L)*.5+.5,sp=pow(max(dot(N,HV),0.),38.),tr=pow(max(dot(N.xy,vec2(.55,-.83)),0.),1.6),up=pow(1.-N.z,2.)*smoothstep(-.1,.8,N.y);
    float v=(.03+.46*dif*dif+.26*up+.20*tr-.16*dep)*mix(.16,1.15,clamp(sh,0.,1.))+.95*sp*sp+max(sh-1.,0.)*.42;
    vec3 c=ramp(v);float lb=textureLod(map,uv,3.5).b,fk=smoothstep(.38,.92,fo+(dn-.5)*.35);
    c=mix(c,mix(mix(deep,mid,.72),mix(core,vec3(1.),.45),smoothstep(.22,.80,dn))*.97,fk*.90);
    c+=mix(mid,core,.6)*lb*(.5+.8*fk);
    float al=mix(.56,.97,smoothstep(.18,1.1,h));al=max(al,fk*.92);al=max(al,clamp(sp,0.,1.));
    float wn=0.;for(int i=0;i<2;i++){vec2 e=(vec2(uv.x*1920.,1080.-uv.y*1080.)-(i==0?eye.xy:eye.zw))/vec2(47.,58.);wn=max(wn,smoothstep(1.22,.80,length(e)));}
    return vec4(c*al*cv,al*cv)*(1.-win*wn);
  }`;
const SHUT = 1 / 90;
function waterFace(s, P) {
  const lag = {value: 0}, nm = {value: 1}, one = layer => {
    const scene = new THREE.Scene(), rt = new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter});
    const face = s.quad({at: [W / 2, H / 2], size: [W, H], layer, u: {map: rt.texture, ...pal(P), eye: [0, 0, 0, 0], win: 0}, frag: SHADE});
    if (layer === 'floor') face.mesh.renderOrder += 7000;
    return {scene, rt, face};
  };
  const o = {back: one('floor'), front: one('front'), lag, nm, subs: [], n: () => 5}, J = [[-7, -1], [-5, 5], [-3, -5], [-1, 1], [1, 7], [3, -3], [5, 3], [7, -7]].map(p => p.map(v => v / 16));
  /** 厚みの絵へ描く網を足す */
  o.wire = m => { m.uniforms.lag = lag; m.uniforms.nm = nm; return m; };
  o.add = (layer, geo, frag, u) => { const m = o.wire(s.material(frag, {...u, lag: 0, nm: 1}, 'ribbon', s.blend.ADD)), mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; o[layer].scene.add(mesh); return {mesh, u: s.bind(m)}; };
  o.ribbon = (layer, frag, u, max = 3000) => { const r = s.ribbon({max, frag, u: {...u, lag: 0, nm: 1}, blend: s.blend.ADD, into: o[layer].scene}); o.wire(r.mesh.material); return r; };
  o.bits = (layer, n, seed, make, frag) => { const p = s.particles(n, seed, make, {frag, into: o[layer].scene, blend: s.blend.ADD, u: {lag: 0, nm: 1}}); o.wire(p.mesh.material); return p; };
  s.before((t, R) => {
    const n = sub(o.n(t)), on = []; nm.value = 1 / n; for (const f of o.subs) f(t);
    for (const q of [o.back, o.front]) {
      q.face.on = q.scene.children.some(c => c.visible); if (!q.face.on) continue; on.push(q); R.setRenderTarget(q.rt); R.clear();
    }
    if (on.length) for (let i = 0; i < n; i++) { lag.value = SHUT * tight(o.n(t)) * i / n; if (i) for (const f of o.subs) f(t - lag.value);
      for (const q of on) { q.scene.position.set(J[i % 8][0], J[i % 8][1], 0); q.scene.updateMatrixWorld(); q.rt.texture.generateMipmaps = i === n - 1; R.setRenderTarget(q.rt); R.render(q.scene, s.camera); } }
    lag.value = 0;
  });
  return o;
}
const PUT = `
#define PUT(T,F,B,S) (vec4(T,(T)*(F),B,(T)*(S))*nm)
`;
const toScreen = (X, Z, F) => { const g = ground(CU + X / 97.4, BACK + F / 97.4); return [g[0], g[1] - Z]; };
/** 水の布。fill(t, put, u) で put(i, j, X, Z, F, 濃さ) を全部の点に呼ぶ。uv(i, j) は模様の座標 */
function cloth(s, face, {layer = 'back', nu, nv, frag, u, uv, live, fill}) {
  const n = (nu + 1) * (nv + 1), g = new THREE.BufferGeometry(), mk = k => { const a = new THREE.BufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; }, P = mk(3), U = mk(2), C = mk(4), ix = [], Q = new Float32Array(n * 3), w1 = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w1 + i, b = a + w1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) U.setXY(j * w1 + i, ...uv(i, j));
  g.setAttribute('position', P); g.setAttribute('aUv', U); g.setAttribute('aC', C); g.setIndex(ix); const o = face.add(layer, g, frag, u);
  const PA = P.array, CA = C.array, put = (i, j, X, Z, F, k = 1) => { const e = j * w1 + i, a = e * 3; Q[a] = X; Q[a + 1] = Z; Q[a + 2] = F; CA[e * 4 + 3] = k; groundInto(PA, a, CU + X / 97.4, BACK + F / 97.4, Z); };
  s.tick(t => { o.mesh.visible = live(t); });
  face.subs.push(t => {
    if (!o.mesh.visible) return; fill(t, put, o.u);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const l = (j * w1 + (i ? i - 1 : 0)) * 3, r = (j * w1 + (i < nu ? i + 1 : nu)) * 3, d = ((j ? j - 1 : 0) * w1 + i) * 3, e = ((j < nv ? j + 1 : nv) * w1 + i) * 3, ax = Q[r] - Q[l], ay = Q[r + 1] - Q[l + 1], az = Q[r + 2] - Q[l + 2], bx = Q[e] - Q[d], by = Q[e + 1] - Q[d + 1], bz = Q[e + 2] - Q[d + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const m = (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1) * (nz * .80 + ny * .6 < 0 ? -1 : 1), k = (j * w1 + i) * 4; CA[k] = nx / m; CA[k + 1] = ny / m; CA[k + 2] = nz / m;
    }
    P.needsUpdate = C.needsUpdate = true;
  });
  return o;
}
const SKIN = PUT + `
  float vein(vec2 q){float n=noise(q);return pow(1.-abs(2.*n-1.),10.);}
  vec4 fx(vec2 p){
    float tt=t-lag,k=p.x,s=p.y,id=floor(k+.5),d=k-id,ad=abs(d)*2.,y=s*LEN/64.,fine=smoothstep(.05,.36,s);
    vec3 N=normalize(col.xyz),L=normalize(vec3(-.45,.60,.62));
    float w1=noise(vec2(k*1.1+sd,y*.5-tt*1.2))-.5,w2=noise(vec2(k*2.7+sd*2.,y*.9+tt*1.7))-.5,w3=noise(vec2(k*6.+sd,y*1.7+tt*3.))-.5,rg=smoothstep(.80,.08,ad)*rb+(1.-rb)*smoothstep(.35,.75,noise(vec2(k*1.4+sd*3.,y*.35-tt*1.6)));
    vec2 q=vec2(k*3.0+w1*1.6+w2*.8+w3*.25+sd,y*.42+tt*4.6);
    float n1=noise(q),n2=noise(q*vec2(2.3,1.5)+7.),n3=noise(q*vec2(5.6,2.4)+3.),n4=noise(q*vec2(11.,4.1)+9.);
    float lane=smoothstep(.50,.74,n1*.45+n2*.55),fil=smoothstep(.50,.78,n3*.6+n4*.4)*fine,vn=(vein(q*vec2(1.5,.8)+40.)+.7*vein(q*vec2(3.3,1.3)+17.))*fine;
    vec2 g=vec2(k*2.4+w2*.6+w3*.2+sd,y*.40-tt*7.5);
    float u1=noise(g+31.),u2=noise(g*vec2(2.6,1.7)+13.),u3=noise(g*vec2(7.,2.9)+1.),jet=smoothstep(.30,.75,u1*.4+u2*.6),jf=smoothstep(.45,.78,u3*.7+u2*.3)*fine;
    float T=.27+mix(.62*lane+.34*fil+.50*vn,.45+.70*jet+.45*jf,rg);
    float F=.02+mix(.80*lane*smoothstep(.40,.72,n3)+.40*fil+.55*vn,.30*jet+.9*jf*jet,rg);
    float ho=noise(vec2(k*2.1+w1+sd,y*.9+tt*2.6))*.6+noise(vec2(k*5.3+sd,y*2.1+tt*3.4))*.4,hold=smoothstep(wear-.10,wear+.05,ho*.8+.20*rg+.1);T*=mix(1.,smoothstep(.26,.40,ho+.30*rg),smoothstep(.45,.95,s)*.85)*hold;
    float big=noise(vec2(k*1.7+sd,tt*1.1))*.6+noise(vec2(k*4.1+sd,tt*1.9+4.))*.4,sn=noise(vec2(k*6.1+w2*1.4+sd,5.+tt*1.2))*.58+noise(vec2(k*14.+w3*2.+sd,9.+tt*2.2))*.42,
      lim=.98+ext*(.18+1.15*smoothstep(.25,.80,big))+.03*rg,u=clamp((s-.93)/max(lim-.93,.02),0.,1.4),gap=smoothstep(.10+.50*u,.30+.46*u,sn),out_=smoothstep(.90,1.02,s);
    float bub=noise(vec2(k*17.,y*7.-tt*9.))*.6+noise(vec2(k*39.,y*15.-tt*12.))*.4,run=noise(vec2(k*9.+sd,y*1.1-tt*7.))*.6+noise(vec2(k*21.,y*2.3-tt*9.))*.4;
    float Tl=(.30+.75*smoothstep(.35,.7,run)+.35*bub)*gap*smoothstep(1.02,.80,u)*smoothstep(wear-.10,wear+.05,ho*.8+.3);
    T=mix(T,Tl,out_);F=mix(F,.18+1.15*smoothstep(.40,.72,run*.6+bub*.4),out_)+smoothstep(.13,.0,abs(s-.97))*(.25+.9*bub);
    float ae=foam*smoothstep(.40,.90,s),af=smoothstep(.40,.72,bub*.55+run*.45);F+=ae*(.06+1.05*af);T+=ae*(.05+.55*af)*step(.02,T);
    T*=smoothstep(0.,.02,s);float dif=clamp(dot(N,L),0.,1.);
    return PUT(T*col.a,F,(.75*exp(-s*6.5)+.05*rg)*col.a,.06+.95*dif*dif+.34*rg*smoothstep(1.2,.2,s)+.30*out_);
  }`;
const TH = 72 * PI / 180, SH = 385, NA = 264, NS = 72, SMAX = 1.62;
const lobe = d => sqrt(max(0, 1 - (2 * d) ** 2 * .97));               // 肋の先の丸み。d は肋からの離れ -.5〜.5
/** その時刻の形。curl 縁の巻き(ラジアン)、at 巻き始める所、wid 巻き切るまでの長さ、lean 前への傾き、ext 縁の先の長さ、wear 破れ */
const state = t => {
  const q = t - HIT, c = seg(t, FALL, LAND), a = c < 1 ? seg(c, 0, .74) ** 1.4 : 1, b = seg(c, .16, 1) ** 1.9;                        // a 縁が前へ被さる、b 壁ごと前へ倒れ込む
  const curl0 = mix(.23, 2.18, smooth(seg(q, .08, .42))), lean0 = mix(.10, -.10, smooth(seg(q, 0, .12)));
  return {q, t, c, b, curl0, lean0, curl: curl0 + .85 * a - 1.0 * b, at: mix(.84, .44, a), wid: mix(.61, .40, a), lean: lean0 + .10 * a + 1.0 * b, ext: mix(.62, .30, smooth(seg(q, .10, .40))) + .42 * a, wear: mix(-.2, .06, c) + .22 * b + .9 * smooth(seg(t, LAND - .03, LAND + .11)), size: 1 + .05 * smooth(seg(q, .15, .6)), foam: a};
};
const openOf = (q, a) => q <= 0 ? 0 : mix(.10, 1, spring(clamp((q - .020 * abs(a)) / .16))) + .05 * smooth(seg(q, .2, .7));
const growOf = (q, a) => q <= 0 ? 0 : spring(clamp((q - .015 * abs(a)) / .13));
/** 肋 a(-1〜1) の道を、蝶番から縁の先まで刻む。each(i, 横px, 高さpx, 手前px) */
function ribPath(a, S, each, n = NS, smax = SMAX) {
  const k = a * 5.5, d = k - round(k), c = cos(d * TAU), th = TH * a * openOf(S.q, a), R = SH * S.size * (1 - .36 * a * a) * (.925 + .075 * lobe(d)) * max(0, growOf(S.q, a)), ds = smax / n, sn = sin(th) * (1 + .07 * S.b), cs = mix(cos(th), .60 + .40 * cos(th), S.b), wing = 100 * abs(a) ** 2.6 * (1 - .5 * S.b), late = .10 * a * a * S.c;
  let x = 0, r = 0, f = 0;
  for (let i = 0; i <= n; i++) {
    const s = i * ds, base = -.42 + .75 * smooth(seg(s, 0, .75)), ph0 = base + S.curl0 * smooth(seg(s, .84, 1.45)) + S.lean0, ph = base + S.curl * smooth(seg(s, S.at + late, S.at + late + S.wid)) + S.lean;
    if (i) { x += R * ds * cos(ph0); r += R * ds * cos(ph); f += R * ds * sin(ph); }                                                  // 横幅は立っていた時のまま、高さと奥行きだけが倒れる
    each(i, x * sn, r * cs - 24 * S.b, f + 7 * c * smooth(seg(s, .05, .5)) + wing * min(s, 1.1) + 40 * S.b);
  }
}
const RIBLINE = `vec4 fx(vec2 p){float x=p.x,y=p.y*p.y,n=noise(vec2(x*3.4-t*7.5+col.r*37.,col.r*11.)),m=noise(vec2(x*9.-t*17.+col.r*13.,3.)),b=.35+1.7*pow(n*.7+m*.3,2.2)*1.6,e=smoothstep(0.,.05,x)*smoothstep(1.,.86,x);
  vec3 c=core*exp(-y*22.)*1.5+mid*exp(-y*4.5)*(1.-y)*.55;return vec4(c*b*e*col.a,exp(-y*16.)*.45*b*e*col.a);}`;
function shell(s, face) {
  cloth(s, face, {nu: NA, nv: NS, frag: SKIN, u: {LEN: SH, sd: 0, ext: .3, rb: 1, wear: -.2, foam: 0}, uv: (i, j) => [(i / NA * 2 - 1) * 5.5, j / NS * SMAX], live: t => t > HIT && t < LAND + .18,
    fill(t, put, u) { const S = state(t); u.ext = S.ext; u.wear = S.wear; u.foam = S.foam; for (let i = 0; i <= NA; i++) ribPath(i / NA * 2 - 1, S, (j, X, Z, F) => put(i, j, X, max(Z, -6), F, S.c > 0 || Z < 4 ? smooth(seg(Z, -4, 10)) : 1)); }});
  const line = s.ribbon({max: 2000, frag: RIBLINE, u: pal(PAL.海), layer: 'floor'}); line.mesh.renderOrder += 8000;
  s.tick(t => { const S = state(t), k = 1 - smooth(seg(t, FALL + .08, LAND - .06)); if (S.q <= 0 || k <= 0) { line.draw([]); return; } const L = [], top = min(1.02, S.at + .12); for (let i = -5; i <= 5; i++) { const p = []; ribPath(i / 5.5, S, (j, X, Z, F) => { if (j > 0 && Z > -2) p.push(toScreen(X, Z, F)); }, 40, top); L.push({p, w: x => 15 * (.35 + .65 * sin(min(1, x * 1.4) * PI / 2)), c: [i / 11 + .5, 0, 0, k * (1 + 1.2 * exp(-S.q * 9))]}); } line.draw(L); });
}
/** 貝の下。いちばん外の肋から床へ落ちる水と、床で泡立つ根元 */
function foot(s, face) {
  const NB = 60, NK = 12;
  for (const side of [-1, 1]) cloth(s, face, {nu: NB, nv: NK, frag: SKIN, u: {LEN: 70, sd: 51 + side, ext: .3, rb: 0, wear: -.2, foam: 0}, uv: (i, j) => [i / NB * 5, .86 * (1 - j / NK)], live: t => t > HIT + .04 && t < LAND,
    fill(t, put, u) { const S = state(t); u.wear = S.wear; ribPath(side * .985, S, (i, X, Z, F) => { for (let j = 0; j <= NK; j++) { const y = j / NK; put(i, j, X, max(0, Z) * (1 - y), F + 14 * y, smooth(seg(i / NB, .02, .12)) * (1 - smooth(seg(i / NB, .86, 1)))); } }, NB, 1.0); }});
  face.bits('back', 190, 44, r => { const a = r() * 2 - 1, T = HIT + .08 + r() * (LAND - HIT - .1), L = .20 + r() * .20, z = 9 + r() * 15, up = 40 + r() * 110, sx = (r() - .5) * 90, an = r() * 6, [x0, y0] = toScreen(a * 215, 0, -8 + 66 * a * a); return t => { const q = t - T, j = q / L; if (j < 0 || j > 1) return null; const g = z * (.6 + .9 * j); return {x: x0 + sx * q, y: y0 - up * q + 420 * q * q, size: g * 1.4, wide: g, color: [.95, .95, 0], cover: .75 * sin(PI * j), spin: an}; }; }, LUMP);
}
const upTo = q => q <= 0 ? 0 : spring(clamp(q / .14));
function arms(s, face) {
  const NB = 120, NK = 40, SM = 1.7;
  for (const side of [-1, 1]) cloth(s, face, {nu: NB, nv: NK, frag: SKIN, u: {LEN: 130, sd: 21 + side * 4, ext: .5, rb: 0, wear: -.2, foam: 0}, uv: (i, j) => [i / NB * 6.2, j / NK * SM], live: t => t > HIT + .03 && t < LAND,
    fill(t, put, u) {
      const q = t - HIT, c = smooth(seg(t, FALL, LAND - .06)); u.ext = mix(.85, .60, smooth(seg(q, .1, .4))); u.wear = mix(-.2, .9, c);
      for (let i = 0; i <= NB; i++) {
        const b = i / NB, g = upTo(q - .03 - .07 * b) * (1 - .6 * c), h = 118 * sin(PI * min(1, .10 + .90 * b) ** .8) ** .7 * (1 + .14 * sin(b * 9 - q * 7 + side) + .09 * sin(b * 21 - q * 11)) * g, ds = SM / NK, k = smooth(seg(b, .04, .22)) * (1 - smooth(seg(b, .80, 1))), X0 = side * 97.4 * mix(1.60, 1.42, b ** .7), F0 = 97.4 * mix(.05, 2.95, b); let x = 0, z = 0;
        for (let j = 0; j <= NK; j++) { const v = j * ds, ph = .55 + 1.7 * smooth(seg(v, .30, 1.6)); if (j) { z += h * ds * cos(ph); x += h * ds * sin(ph); } put(i, j, X0 + side * x, max(0, z), F0 + v * 16, k); }
      }
    }});
}
const burstAt = (u, v) => HIT + .03 * (abs(u - 10) + abs(v - 8));
/** T 時刻、x f 根元(玉座の座標px)、h 高さ、wide 開き(ラジアン)、skew 横の傾き、tilt 手前への傾き、turn 向き、life */
function fan(s, face, {layer, T, x: cx, f: cf, h: H0, wide, skew = 0, tilt = 0, turn = 0, life = .44, sd, r}) {
  const N = 60, NK = 34, SM = 1.7, p0 = r() * 6, p1 = r() * 6, ct = cos(turn), st = sin(turn);
  cloth(s, face, {layer, nu: N, nv: NK, frag: SKIN, u: {LEN: 130, sd, ext: .7, rb: 0, wear: -.2, foam: 0}, uv: (i, j) => [(i / N - .5) * 5, j / NK * SM], live: t => t > T && t < T + life,
    fill(t, put, o) {
      const q = t - T, g = upTo(q * 1.25), fall = seg(q, life * .27, life), op = mix(.45, 1.12, smooth(seg(q, 0, .22))), ds = SM / NK; o.wear = mix(-.2, .95, smooth(seg(q, life * .25, life * .96)));
      for (let i = 0; i <= N; i++) {
        const a = i / N * 2 - 1, th = a * wide * op + skew, h = H0 * (1 - .30 * a * a) * (.80 + .22 * sin(a * 5 + p0) + .14 * sin(a * 11 + p1)) * g, k = 1 - smooth(seg(abs(a), .80, 1)), sn = sin(th), cs = cos(th); let x = 0, z = 0, f = 0;
        for (let j = 0; j <= NK; j++) { const e = j * ds, ph = tilt + 1.1 * smooth(seg(e, .5, 1.7)) * (.4 + fall); if (j) { const d = h * ds; x += d * sn; z += d * cs * cos(ph); f += d * sin(ph); } put(i, j, cx + x * ct - f * st, max(0, z - 190 * fall * fall * e), cf + f * ct + x * st, k * smooth(seg(e, .02, .22))); }
      }
    }});
}
const LUMP = PUT + `vec4 fx(vec2 p){float n=noise(p*2.4+id*40.)*.6+noise(p*5.7+id*19.)*.4,r=length(p)+(n-.5)*.9,T=smoothstep(1.,.25,r)*cover*(.4+n);return T<.01?vec4(0.):PUT(T,col.r*(.5+n),0.,col.g);}`;
function bursts(s, face) {
  for (let v = 7; v < 10; v++) for (let u = 9; u < 12; u++) for (const w of [0, 1]) { const r = rng(u * 131 + v * 17 + w * 7), far = abs(u - 10) + abs(v - 8);
    fan(s, face, {layer: v === 7 || (v === 9 && !w) ? 'back' : 'front', T: burstAt(u, v) + w * .012, x: (u + .5 - CU) * 97.4 + (r() - .5) * 26, f: (v + .5 - BACK) * 97.4 + (w ? 14 : -14), h: (158 - 16 * far) * (.86 + .3 * r()), wide: (50 + 16 * r()) * PI / 180, skew: (r() - .5) * .5 + (u - 10) * .16, tilt: w ? .42 : -.12, turn: (r() - .5) * .9, sd: u * 7.3 + v * 3.1 + w * 1.9, r}); }
  for (const layer of ['back', 'front']) face.bits(layer, 150, layer === 'back' ? 41 : 42, r => { const u = 9 + r() * 3, v = layer === 'back' ? 7 + r() * 1.6 : 8.2 + r() * 1.9, T = burstAt(floor(u), min(9, floor(v))) + r() * .07, [x0, y0] = ground(u, v), z = 14 + r() * 26, up = 90 + r() * 330, sx = (r() - .5) * 200, L = .20 + r() * .20, a = r() * 6; return t => { const q = t - T, j = q / L; if (j < 0 || j > 1) return null; const g = z * (.5 + 1.1 * j); return {x: x0 + sx * q, y: y0 - up * q + 900 * q * q, size: g * 1.3, wide: g, color: [1, .9, 0], cover: .9 * (1 - j) * min(1, q * 30), spin: a}; }; }, LUMP);
}
/** 着水した所から前へ走る、白い波がしら */
function bore(s, face) {
  const NB = 170, NK = 36, SM = 1.7, T = LAND - .06;
  cloth(s, face, {layer: 'front', nu: NB, nv: NK, frag: SKIN, u: {LEN: 120, sd: 33, ext: .7, rb: 0, wear: -.2, foam: .8}, uv: (i, j) => [i / NB * 9, j / NK * SM], live: t => t > T && t < T + .46,
    fill(t, put, u) {
      const q = t - T, go = blast(q, 5), up = smooth(seg(q, 0, .10)) * (1 - smooth(seg(q, .12, .46)) * .9), W2 = mix(205, 300, go), F1 = mix(240, 385, go), ds = SM / NK; u.wear = mix(-.2, .95, smooth(seg(q, .16, .46)));
      for (let i = 0; i <= NB; i++) { const a = i / NB * 2 - 1, h = 138 * up * (1 - .42 * a * a) * (1 + .22 * sin(a * 11 + q * 9) + .15 * sin(a * 23 - q * 13)), k = 1 - smooth(seg(abs(a), .80, 1)), f0 = F1 - 120 * a * a * (1 - .3 * go) + 14 * sin(a * 7 + 2), dx = a * .75; let x = 0, z = 0, f = 0;
        for (let j = 0; j <= NK; j++) { const e = j * ds, ph = .10 + 2.15 * smooth(seg(e, .25, 1.55)); if (j) { const d = h * ds; z += d * cos(ph); f += d * sin(ph); x += d * sin(ph) * dx; } put(i, j, a * W2 + x, max(0, z), f0 + f, k * smooth(seg(e, 0, .20))); } }
    }});
}
/** 玉座が崩れた波の、着水。敵の足元の手前で、扇のしぶきが弧に並んで立つ */
function crash(s, face) {
  for (let i = 0; i < 15; i++) { const r = rng(i * 57 + 5), a = (i - 7) / 7, x = a * 205 + (r() - .5) * 26, f = 258 - 118 * a * a + (r() - .5) * 60;
    fan(s, face, {layer: i % 2 ? 'back' : 'front', T: LAND - .07 + .010 * abs(i - 7) + r() * .02, x, f, h: 236 * (.74 + .5 * r()) * (1 - .40 * a * a), wide: (30 + 16 * r()) * PI / 180, skew: a * .30 + (r() - .5) * .3, tilt: -.10 + .40 * r(), turn: (r() - .5) * .6, life: .54, sd: i * 5.1 + 3, r}); }
  for (const layer of ['back', 'front']) face.bits(layer, 130, layer === 'back' ? 43 : 46, r => { const a = r() * 2 - 1, f = (layer === 'back' ? 90 : 215) + r() * 130 - 80 * a * a, T = LAND - .07 + r() * .13, [x0, y0] = toScreen(a * 215, 0, f), z = 13 + r() * 25, up = 90 + r() * 330, sx = a * 120 + (r() - .5) * 240, L = .22 + r() * .28, an = r() * 6; return t => { const q = t - T, j = q / L; if (j < 0 || j > 1) return null; const g = z * (.5 + 1.1 * j); return {x: x0 + sx * q, y: y0 - up * q + 900 * q * q, size: g * 1.4, wide: g, color: [1, .9, 0], cover: .85 * (1 - j) * min(1, q * 30), spin: an}; }; }, LUMP);
}
function floorLight(s) {
  const d = s.decal({cell: [CU, CV], size: 7, u: {...pal(PAL.海), H: HIT, H2: LAND - .04, k: 1}, frag: CELL + `
    float web(vec2 p){float a=0.,c=1.;for(int i=0;i<3;i++){p=rot(.9)*p*1.35+vec2(1.7,.4);a+=pow(1.-abs(2.*noise(p+t*.8)-1.),5.)*c;c*=.7;}return a;}
    vec4 fx(vec2 p){vec2 g=cellAt()-vec2(9.,7.);float o=0.;for(int j=0;j<3;j++)for(int i=0;i<3;i++){float T=H+.03*(abs(float(i)-1.)+abs(float(j)-1.)),q=t-T;if(q<0.)continue;vec2 e=abs(g-vec2(float(i)+.5,float(j)+.5));float w=.50+.22*min(q*9.,1.),b=smoothstep(w,w-.42,max(e.x,e.y)+.12*(noise(g*5.+float(i*3+j))-.5));o+=b*(exp(-q*9.)*1.5+.55*exp(-q*2.6));}
      float q2=t-H2;if(q2>0.)o+=smoothstep(2.5,.3,length((g-vec2(1.5,2.2))*vec2(.85,1.15)))*exp(-q2*6.)*.95;
      float n=web(g*1.7),v=o*(.45+.9*n);vec3 c=mix(mid,core,smoothstep(.25,1.3,v))*v;float r=length((g-1.5)*vec2(1.,1.));c+=mid*exp(-max(r-1.2,0.)*2.2)*o*.10;return vec4(c*k,0.);}`});
  s.tick(t => { d.on = t > HIT && t < HIT + 1.9; });
  s.particles(130, 77, r => { const u = 9 + r() * 3, v = 7 + r() * 3, T = burstAt(floor(u), floor(v)) + r() * .05, [x, y] = ground(u, v), h = 130 + r() ** 1.5 * 380, w = 7 + r() * 16, life = .14 + r() * .20, k = .35 + r() * .8; return t => { const q = t - T, j = q / life; if (j < 0 || j > 1) return null; const g = h * min(1, q / .05) * (1 + .25 * j); return {x, y: y - g / 2, size: g, wide: w * (1 - .5 * j), spin: -PI / 2, gain: k * (1 - j) ** 1.3, color: [.55, .92, 1]}; }; },
    {layer: 'floor', frag: `vec4 fx(vec2 p){float x=p.x*.5+.5,y=p.y*p.y,a=smoothstep(0.,.08,x)*pow(1.-x,1.4)*exp(-y*5.)*(1.-y);return vec4((col*a+vec3(1.)*exp(-y*30.)*pow(1.-x,3.)*.6*smoothstep(0.,.05,x))*gain,0.);}`});
}
const FOAM = `
  vec2 h2_(vec2 p){return vec2(hash(p+3.1),hash(p+17.7));}
  float lace(vec2 p,float ph,float w){p+=(vec2(noise(p*.7+ph),noise(p*.7+ph+9.))-.5)*1.4;vec2 b=floor(p);float a=9.,c=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 e=b+vec2(i,j),z=e+.5+.42*sin(6.283*h2_(e)+ph*2.)-p;float d=length(z);if(d<a){c=a;a=d;}else c=min(c,d);}return smoothstep(w,w*.2,c-a);}
`;
const WASH = PUT + FOAM + `
  vec4 fx(vec2 g){
    float tt=t-lag;vec2 a=abs(g),d=g/max(length(g),.01);
    float ed=length(max(a-1.1,0.))-.40+min(max(a.x,a.y)-1.1,0.);                                    // 潮溜まりの岸からの離れ(マス)。外が正
    float n0=noise(d*1.9+sd),n1=noise(d*5.1+sd+vec2(3.+ed*.35,0.)),n2=noise(d*12.+vec2(ed*.7-fl*.3,sd)),n3=noise(d*29.+vec2(ed*1.2-fl*.6,sd+4.)),lob=1.+(n0-.5)*.80+(n1-.5)*.55+(n2-.5)*.30+(n3-.5)*.12+push*d.y;
    float e=R*lob-ed+(noise(g*2.7+tt*1.1)-.5)*.10,m=Rm*lob-ed;if(m<0.)discard;
    vec2 q=g*(3.0/(1.+.45*R))+(vec2(n2,n3)-.5)*.5;float w=mix(.50,.15,smoothstep(0.,.8,e)),L1=lace(q,tt*.5+sd,w),L2=lace(q*2.35+5.,tt*.7+sd,w),ht=noise(q*1.3+11.),in_=smoothstep(-.015,.05,e);
    float sheet=in_*.36*smoothstep(-.62,-.02,ed),rim=smoothstep(.24,.03,e)*in_*(.45+.75*n3),fm=in_*(L1*(.42+.50*L2)*smoothstep(-.75,.05,ed)+rim)*smoothstep(1.5,.2,e*(1.-.3*ht)),film=(1.-in_)*smoothstep(0.,.10,m)*.36,left=(1.-in_)*L1*(.25+.75*L2)*step(0.,m)*.30;
    float T=(sheet+.85*fm+left+film)*amt-ero*(.04+.50*ht+.10*n3);if(T<=0.)discard;
    return PUT(T,clamp((fm*.95+left*1.3)/(sheet+fm+left+film+.01),0.,1.)*1.1,.07*in_*amt,.70+.45*n1);}`;
/** Rm 岸からどこまで出るか(マス)、push 手前へ寄せる強さ、lap 引いた後も岸で寄せ返す */
function wash(s, face, T, {Rm = 1.5, sd = 0, amt = 1, push = 0, lap = 0} = {}) {
  const N = 168, M = 30, RR = 4.3, P = [], Q = [], C = [], ix = [];
  for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) { const a = j / N * TAU, r = .5 + (RR - .5) * i / M, [x, y] = ground(CU + cos(a) * r, CV + sin(a) * r); P.push(x, y, 0); Q.push(cos(a) * r, sin(a) * r); C.push(1, 1, 1, 1); }
  for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(ix);
  const o = face.add('back', g, WASH, {R: 0, Rm, amt: 0, ero: 0, fl: 0, push, sd}), end = lap ? 99 : .95;
  s.tick(t => { const q = t - T; o.mesh.visible = q > 0 && q < end; if (!o.mesh.visible) return; const b = seg(q, .26, .80) ** 1.5, go = 1 - exp(-q * 7), sh = lap * smooth(seg(q, .70, .95)) * (.055 + .045 * sin((q - .7) * 6.3)); o.u.R = mix(Rm * go, 0, b) + sh; o.u.Rm = max(.02, Rm * go) + sh; o.u.amt = min(1, q * 18) * amt; o.u.fl = 3 * go - 2.4 * b; o.u.ero = lap ? 1.1 * smooth(seg(q, .34, .92)) * (1 - smooth(seg(q, .92, 1.02))) : 1.1 * smooth(seg(q, .30, .92)); if (lap && q > .92) o.u.Rm = sh; });
}
const BLOB = PUT + `vec4 fx(vec2 p){
  float x=p.x*.5+.5,n=noise(vec2(x*4.2+id*31.,id*7.)),n2=noise(vec2(x*10.+id*13.,id*3.+5.)),lump=smoothstep(.30,.74,n*.68+n2*.32+.22*(x-.5)),wob=(noise(vec2(x*2.4+id*11.,id*5.))-.5)*.9*(1.1-x);
  float w=smoothstep(0.,.16,x)*sqrt(max(1.-pow(max(x-.86,0.)/.14,2.),0.))*(.10+.80*lump),e=abs(p.y-wob)/max(w,.02);if(e>1.||w<.04)discard;
  float y=1.-e*e;float T=cover*y*sqrt(y)*(.35+.65*lump)*4.;return PUT(T,col.r,0.,col.g);}`;
const BEAD = `vec4 fx(vec2 p){float x=p.x*.5+.5,w=pow(x,1.2)*pow(max(1.-x,0.),.42)*2.3,e=abs(p.y)/max(w,.02);if(e>1.)discard;float b=1.-e*e,c=smoothstep(.6,.0,e)*smoothstep(.2,.9,x);vec3 q=col*b*(.4+.8*x)+vec3(1.)*c*.9;return vec4(q*gain,b*min(gain,1.)*.8);}`;
function spray(s, face) {
  const G = 1500, fly = (P0, vx, vy, q) => { const e = (1 - exp(-q * 2.4)) / 2.4; return [P0.x + vx * e, P0.y + vy * e + .5 * G * q * q]; };
  const lipAt = (a, te) => { const S = state(HIT + te); let p, o; ribPath(a, S, (i, X, Z, F) => { if (i === 20) o = [X, Z, F]; if (i === 24) p = [X, Z, F]; }, 24, 1.0); const A = toScreen(...o), B = toScreen(...p), l = hypot(B[0] - A[0], B[1] - A[1]) || 1; return {x: B[0], y: B[1], dx: (B[0] - A[0]) / l, dy: (B[1] - A[1]) / l, foot: toScreen(p[0], 0, p[2])[1]}; };
  for (const [z, n, seed] of [[0, 260, 11], [1, 1500, 12]]) { const make = r => {
    const burst = r() < .62, te = burst ? .035 + r() * .11 : .15 + r() * .60, a = (r() * 2 - 1) * .98, P0 = lipAt(a, te), v = burst ? 240 + r() ** 1.6 * 980 : 40 + r() * 190, side = (r() - .5) * (burst ? 120 : 70), up = burst ? 60 + r() * 260 : 30 + r() * 90, L = (burst ? .34 : .36) + r() * .5, size = z ? 2 + r() ** 5 * 8 : 5 + r() ** 2 * 9, len = 30 + r() * 70, br = .6 + r() * .9;
    const vx = P0.dx * v - P0.dy * side, vy = P0.dy * v + P0.dx * side - up;
    return t => { const q = t - HIT - te, j = q / L; if (j < 0 || j > 1) return null; const [x, y] = fly(P0, vx, vy, q); if (y > P0.foot + 60) return null;
      return z ? {x, y, size: size * 1.4, wide: size, stretch: 1.0, color: [.55, .90, 1], gain: br * min(1, q * 24) * (1 - j * j)} : {x, y, size: len * min(1, q * 14) * (1 - j * .5), wide: size * (1 - j * .75), color: [.45, .95, 0], cover: .75 * (1 - j * .55)}; }; };
    if (z) s.particles(n, seed, make, {frag: BEAD, layer: 'floor'}); else face.bits('back', n, seed, make, BLOB); }
  s.particles(900, 13, r => { const a = r() * 2 - 1, f = 190 + r() * 110 - 80 * a * a, T = LAND - .06 + r() * .09, [x0, y0] = toScreen(a * 215, 0, f), an = -PI / 2 + a * .8 + (r() - .5) * 1.4, v = 220 + r() ** 1.5 * 760, L = .28 + r() * .42, size = 2 + r() ** 5 * 7, br = .6 + r() * .9; return t => { const q = t - T, j = q / L; if (j < 0 || j > 1) return null; const [x, y] = fly({x: x0, y: y0}, cos(an) * v * 1.1, sin(an) * v, q); return y > y0 + 70 ? null : {x, y, size: size * 1.4, wide: size, stretch: 1, color: [.55, .90, 1], gain: br * min(1, q * 24) * (1 - j * j)}; }; }, {frag: BEAD, layer: 'floor'});
}
const FLOW = PUT + `
  vec4 fx(vec2 p){
    float tt=t-lag,x=p.x*len,v=p.y,e=abs(v),w=noise(vec2(x*.012-tt*4.*dir+sd,v*1.2+col.g*9.))-.5;vec2 q=vec2(x*.013-tt*spd*dir+sd,v*1.9+w*1.4+col.g*17.);
    float n1=noise(q),n2=noise(q*vec2(2.1,2.3)+5.),n3=noise(q*vec2(3.7,5.1)+3.),lane=smoothstep(.40,.72,n1*.4+n2*.6),fil=smoothstep(.48,.76,n3*.6+n2*.4);
    float lim=1.-.50*n2*n2-.22*n3,ed=smoothstep(lim,lim-.34,e);
    float T=(.36+.80*lane+.45*fil)*ed*sqrt(max(1.-e*e,0.))*col.a*1.2,F=.03+.70*lane*fil+.40*fil+.80*smoothstep(lim-.40,lim-.05,e)+col.b;
    return PUT(T,F,.06*col.a,col.r);
  }`;
function runner(s, face, A0) {
  const P = []; for (let i = 0; i <= 40; i++) { const x = i / 40; P.push(ground(mix(A0[0] + .25, 9.15, x), A0[1] + .12 * sin(x * 5) * (1 - x) - .05 * x)); }
  const strip = face.ribbon('back', FLOW, {len: 460, sd: 4.2, dir: 1, spd: 9}, 200), at = x => { const i = min(39, floor(x * 40)), f = x * 40 - i; return [mix(P[i][0], P[i + 1][0], f), mix(P[i][1], P[i + 1][1], f)]; };
  const T0 = .05, T1 = .31, hd = t => seg(t, T0, T1) ** 1.9, tl = t => seg(t, .22, .46) ** 1.6;
  face.subs.push(t => { const a = tl(t), b = hd(t); if (b - a < .02) { strip.draw([]); return; } const p = []; for (let i = 0; i <= 30; i++) p.push(at(mix(a, b, i / 30))); strip.draw([{p, w: x => 46 * smooth(seg(x, 0, .6)) ** .8 * sqrt(max(0, 1 - max(0, (x - .90) / .10) ** 2)), c: x => [1.05, 0, .7 * smooth(seg(x, .72, 1)), 1.3], uv: [a, b]}]); });
  const glow = s.ribbon({max: 200, layer: 'floor', u: pal(PAL.海), frag: `vec4 fx(vec2 p){float x=p.x,w=smoothstep(0.,.5,x)*sqrt(max(1.-pow(max(x-.82,0.)/.18,2.),0.)),y=abs(p.y)/max(w,.02);if(y>1.)discard;y*=y;return vec4(mix(mid,core,smoothstep(.75,.95,x)*exp(-y*6.))*exp(-y*3.2)*(1.-y)*(.12+.75*x*x*x)*smoothstep(1.,.86,x)*col.a,0.);}`});
  s.tick(t => { const a = tl(t), b = hd(t); if (b - a < .02) { glow.draw([]); return; } const p = []; for (let i = 0; i <= 30; i++) p.push(at(mix(a, b, i / 30))); glow.draw([{p, w: 150, c: [1, 1, 1, .9]}]); });
  s.particles(150, 15, r => { const x = .05 + r() ** .8 * .95, T = T0 + (T1 - T0) * x ** (1 / 1.9), [x0, y0] = at(x), v = 90 + r() * 330, an = -PI / 2 + .5 + (r() - .5) * 1.7, L = .18 + r() * .26, z = 2 + r() ** 4 * 6; return t => { const q = t - T, j = q / L; return j < 0 || j > 1 ? null : {x: x0 + cos(an) * v * q + 160 * q, y: y0 + sin(an) * v * q + 700 * q * q, size: z * 1.4, wide: z, stretch: 1, color: [.55, .90, 1], gain: .95 * (1 - j * j)}; }; }, {frag: BEAD});
}
const CLOSED = CELL + `
  float web(vec2 p){float a=0.,c=1.;for(int i=0;i<3;i++){p=rot(.9)*p*1.35+vec2(1.7,.4);a+=pow(1.-abs(2.*noise(p+t*.7)-1.),5.)*c;c*=.7;}return a;}
  vec4 fx(vec2 p){
    vec2 g=cellAt()-vec2(10.5,7.02);float r=length(g*vec2(1.,1.)),th=atan(g.x,g.y),a=th/.90,k=a*5.5,id=clamp(floor(k+.5),-5.,5.),d=k-id;
    float lb=sqrt(max(0.,1.-min(4.*d*d,1.)*.97)),R=2.93*(1.-.30*a*a)*(.93+.07*lb),px=1./98.,wob=(noise(g*3.+3.)-.5)*.05,in_=step(abs(a),1.05);
    vec2 sq=abs(g-vec2(0.,1.48));float wv=(noise(g*2.6+vec2(t*1.3,0.))-.5)*.20+(noise(g*6.3-vec2(0.,t*2.1))-.5)*.09,box=max(sq.x,sq.y)-1.47+wv;                                                                         // 3×3 の枠。0 が縁
    float came=fillk*4.4-(g.x+1.5)-abs(g.y-1.5)*.45+(noise(g*3.+7.)-.5)*.5,wet=smoothstep(.03,-.10,box)*smoothstep(0.,.35,came),c_=web(g*1.35);
    float rd=abs(d)*.90*r/5.5+wob*.35*smoothstep(.2,1.4,r),show=smoothstep(rev,rev-.35,r)*in_;                                           // 肋からの離れ(マス)
    float ln=exp(-rd*rd/(.018*.018))+.32*exp(-rd/.045),flow=noise(vec2(r*2.6+suck,id*3.7))*.65+noise(vec2(r*6.5+suck*1.9,id*9.1))*.35;
    float rib=ln*(.45+1.9*pow(flow,2.4))*smoothstep(R+.02,R-.10,r)*smoothstep(.05,.30,r)*show;
    float lip=(exp(-pow((r-R)/.022,2.))+.35*exp(-abs(r-R)/.06))*show*smoothstep(1.08,.98,abs(a));
    float ar=0.;for(int i=0;i<4;i++){float q=(r/R-(.36+.17*float(i)))*R+wob*1.2+.03*cos(d*6.283);ar+=exp(-q*q/(.011*.011))*(.30+.12*float(i));}ar*=show*step(r,R);  // 砂紋
    float edge=exp(-pow(box/.026,2.))+.30*exp(-abs(box)/.09),head=exp(-pow((came-.10)/.10,2.))*step(box,.0),fr=edge*smoothstep(0.,.25,came)*(.30+.75*noise(vec2(atan(g.y-1.5,g.x)*7.,t*2.4)))+head*.9;
    float v=rib*1.25+lip*.95+ar*.8+fr*.85,un=wet*(.07+.30*c_)*(1.+.7*hot),hub=exp(-r*r/(.06+.22*hot))*show*(.35+2.2*hot*hot);
    vec3 c=(mix(mid,core,smoothstep(.35,1.4,v))*v+mix(mid,core,.25+.5*hot)*un+core*hub)*(1.+.7*hot);float al=clamp(wet*.72+v*.5,0.,.92);
    return vec4((deep*.30*wet+c)*k_,al*k_);}`;
function closed(s) {
  const d = s.decal({cell: [CU, CV], size: 4.2, u: {...pal(PAL.海), rev: 0, suck: 0, hot: 0, fillk: 0, k_: 1}, frag: CLOSED});
  s.tick(t => { d.on = t > .28 && t < HIT + .10; if (!d.on) return; const x = seg(t, .24, HIT); d.u.rev = 3.5 * seg(t, .29, .52) ** 1.5; d.u.fillk = seg(t, .29, .54) ** 1.2; d.u.suck = 1.2 * x + 9 * x ** 4; d.u.hot = seg(t, .50, HIT) ** 2.6; d.u.k_ = 1 - seg(t, HIT + .02, HIT + .10); });
  s.particles(230, 17, r => { const u = 9 + r() * 3, v = 7 + r() * 3, T = .36 + r() ** .7 * .50, [x, y] = ground(u, v), z = 2.2 + r() ** 3 * 6, br = .5 + r() * .8, up = .6 + r() * .9, sw = (r() - .5) * 22; return t => { const q = t - T; if (q < 0 || t > HIT + .03) return null; const e = seg(t, T, HIT), h = up * (26 * q / .3 + 250 * max(0, t - .5) ** 2.4 * 2.2 * e); return {x: x + sw * sin(q * 4 + br * 9) * q, y: y - 4 - h, size: z * 1.5, wide: z, stretch: 2.4, spin: -PI / 2, color: [.55, .92, 1], gain: br * min(1, q * 9) * (.7 + .7 * e)}; }; }, {frag: BEAD});
}
/** who 駒、dir 進む向き(マスの単位ベクトル)、pull(t) 引っ張られて張る強さ 0〜1 */
function grab(s, face, who, dir, {T, seed, pull}) {
  const r = rng(seed * 77 + 5), list = [-.52, .04, .56].map((o, i) => ({o, len: 1.24 + .26 * r() - .15 * abs(o), T: T + .05 * i + .02 * r(), h: 58 + 26 * r(), ph: r() * 6, w: 37 - 9 * abs(o), lap: 3.6 + 1.2 * r(), sg: i % 2 ? 1 : -1}));
  const strips = {back: face.ribbon('back', FLOW, {len: 210, sd: seed * 3.1, dir: -1, spd: 6.5}, 600), front: face.ribbon('front', FLOW, {len: 210, sd: seed * 3.1, dir: -1, spd: 6.5}, 600)};
  face.subs.push(t => {
    const B = [], Fr = []; const [u, v] = who.cellAt, [fx, fy] = who.foot, k = who.k, pu = pull(t), dx = who.sink?.[0] ?? 0;
    for (const a of list) {
      const g = seg(t, a.T, a.T + .17) ** 1.25; if (g <= 0) continue;
      const px = -dir[0], py = -dir[1], nx = -dir[1], ny = dir[0], A0 = ground(clamp(u + px * a.len + nx * a.o, 9.14, 11.86), clamp(v + py * a.len + ny * a.o, 7.12, 9.9)), N = 46, pts = [], rx = 47 * k, ry = 25 * k;
      const a0 = atan2((A0[1] - fy) / ry, (A0[0] - fx) / rx), sx = fx + dx + rx * cos(a0), sy = fy + ry * sin(a0) - 6;
      for (let i = 0; i <= N; i++) { const x = i / N, m = .55; let q; if (x < m) { const e = x / m, sag = a.h * (1 - .72 * pu) * sin(PI * min(1, e * 1.02)) ** .8, wv = 5 * sin(e * 9 - t * 13 + a.ph) * e * (1 - e) * 4 * (1 - .5 * pu); q = [mix(A0[0], sx, e), mix(A0[1], sy, e) - sag + wv, 0]; }
        else { const e = (x - m) / (1 - m), an = a0 + a.sg * e * a.lap; q = [fx + dx + (rx + 3 * sin(t * 9 + a.ph)) * cos(an), fy + ry * sin(an) - 6 - 11 * e * sin(e * PI), sin(an) > -.05 ? 1 : 0]; } pts.push(q); }
      const n = max(2, round(g * N)), wd = x => a.w * k * mix(1.10, .42, smooth(x)) * (1 - .22 * pu * sin(PI * x)) * smooth(seg(g * 1.02 - x, 0, .10)), cc = x => [1.15 + .25 * x, a.o, .16, 1.15 * smooth(seg(x, 0, .05))];
      let run = [], layer = null; const flush = () => { if (run.length > 1) { const [i0, i1] = [run[0], run[run.length - 1]]; (layer ? Fr : B).push({p: run.map(i => pts[i].slice(0, 2)), w: x => wd(mix(i0, i1, x) / N), c: x => cc(mix(i0, i1, x) / N), uv: [i0 / N, i1 / N]}); } };
      for (let i = 0; i <= n; i++) { const f = pts[i][2]; if (layer === null) layer = f; if (f !== layer) { run.push(i); flush(); run = [i]; layer = f; } else run.push(i); } flush();
    }
    strips.back.draw(B); strips.front.draw(Fr);
  });
  face.bits('back', 60, seed * 13 + 1, rr => { const a = list[floor(rr() * 3)], T1 = a.T + rr() * (END - a.T), L = .26 + rr() * .2, z = 9 + rr() * 12, ox = (rr() - .5) * 26, up = 30 + rr() * 80; return t => { const q = t - T1, j = q / L; if (j < 0 || j > 1) return null; const [u, v] = who.cellAt, g = ground(clamp(u - dir[0] * a.len - dir[1] * a.o, 9.14, 11.86), clamp(v - dir[1] * a.len + dir[0] * a.o, 7.12, 9.9)), e = z * (.6 + .9 * j); return {x: g[0] + ox * (1 + j), y: g[1] - up * q + 260 * q * q, size: e * 1.4, wide: e, color: [.9, .9, 0], cover: .7 * sin(PI * j), spin: ox}; }; }, LUMP);
}
/** 足元の水際。駒の前を低い波が回り込んで、すねを隠す */
function collar(s, face, who, sd, T, swell) {
  const N = 72, NK = 22, SM = 1.6;
  for (const [layer, a0, a1] of [['back', PI, TAU], ['front', -.12, PI + .12]]) cloth(s, face, {layer, nu: N, nv: NK, frag: SKIN, u: {LEN: 60, sd, ext: .45, rb: 0, wear: -.2, foam: 0}, uv: (i, j) => [mix(a0, a1, i / N) * 1.5, j / NK * SM], live: t => t > T,
    fill(t, put, u) {
      const q = t - T, [cu, cv] = who.cellAt, X0 = (cu - CU) * 97.4 + (who.sink?.[0] ?? 0), F0 = (cv - BACK) * 97.4, g = smooth(seg(q, 0, .08)), sw = swell(t); u.wear = -.2;
      for (let i = 0; i <= N; i++) { const a = mix(a0, a1, i / N), h = 34 * g * (1 + sw) * (.75 + .35 * sin(a * 3 + q * 6 + sd) + .22 * sin(a * 7 - q * 9)), R0 = 47 + 5 * sin(a * 2 - q * 3), k = layer === 'back' ? 1 : smooth(seg(i / N, 0, .06)) * smooth(seg(1 - i / N, 0, .06)), ds = SM / NK; let x = 0, z = -4;
        for (let j = 0; j <= NK; j++) { const e = j * ds, ph = .25 + 1.35 * smooth(seg(e, .2, 1.5)); if (j) { z += h * ds * cos(ph); x += h * ds * sin(ph); } put(i, j, X0 + (R0 + x) * cos(a), max(-6, z), F0 + (R0 + x) * sin(a) * .92, k * smooth(seg(e, 0, .35))); } }
    }});
}
const DRAG = PUT + FOAM + `vec4 fx(vec2 g){
    float tt=t-lag,n=noise(g*1.3+3.),b=max(abs(g.x-1.5),abs(g.y-1.5)),in_=smoothstep(1.50,1.16,b+(n-.5)*.18);if(in_<=0.)discard;
    vec2 q=vec2(dot(g,D),dot(g,vec2(-D.y,D.x)));q.y+=(noise(vec2(q.x*1.1-fl*.4,q.y*.9))-.5)*.5;
    float a1=noise(vec2(q.x*.8-fl,q.y*4.5)),a2=noise(vec2(q.x*1.4-fl*1.35,q.y*10.+4.)),a3=noise(vec2(q.x*2.4-fl*1.6,q.y*23.+9.)),l=smoothstep(.50,.74,a1*.45+a2*.55),f=smoothstep(.55,.80,a2*.5+a3*.5),gate=smoothstep(.36,.62,noise(vec2(q.x*.9-fl*.55,q.y*1.7+20.)));
    float T1=(.62*l+.42*f)*gate*amt*.72;
    vec2 z=vec2(q.x*1.5-fl*.9,q.y*2.3);float L1=lace(z,tt*.4,.24),L2=lace(z*2.3+4.,tt*.6,.26),pat=smoothstep(.34,.66,noise(vec2(q.x*.7-fl*.42,q.y*1.1+31.))),T2=L1*(.30+.70*L2)*pat*net;
    float T3=0.;for(int i=0;i<2;i++){vec4 k=i==0?ra:rb_;vec2 e=g-k.xy;float r=length(e*vec2(1.,1.08))+(noise(e*2.1+float(i)*7.+tt*.6)-.5)*.30,w=sin(r*15.-k.w*13.)*.5+.5,br=.35+.65*noise(vec2(atan(e.y,e.x)*2.2+float(i)*3.,r*2.-tt*2.));T3+=pow(w,3.)*exp(-r*1.35)*smoothstep(.30,.52,r)*k.z*br;}
    float T=in_*(T1+T2+.55*T3);if(T<.02)discard;return PUT(T,clamp((T1*(.02+.75*f*l)+T2*.95+T3*.12)/(T1+T2+T3+.01),0.,1.),.03,.80+.5*a1);}`;
function drag(s, face, T, foes, amp) {
  const N = 24, P = [], Q = [], C = [], ix = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N * 3, v = j / N * 3, [x, y] = ground(9 + u, 7 + v); P.push(x, y, 0); Q.push(u, v); C.push(1, 1, 1, 1); if (i < N && j < N) { const a = j * (N + 1) + i, b = a + N + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(ix);
  const o = face.add('back', g, DRAG, {amt: 0, net: 0, fl: 0, D: [.96, -.28], ra: [0, 0, 0, 0], rb_: [0, 0, 0, 0]});
  s.tick(t => { o.mesh.visible = t > T; const q = t - T; o.u.amt = .95 * smooth(seg(t, T, T + .25)); o.u.net = 1.0 * smooth(seg(t, LAND + .04, LAND + .3)) * (1 - .35 * smooth(seg(t, 2.6, END))); o.u.fl = 2.2 * q + 1.2 * (1 - exp(-max(0, t - LAND - .22) * 3)); foes.filter(e => !e.x).forEach((e, i) => { const [u, v] = e.who.cellAt; o.u[i ? 'rb_' : 'ra'] = [u - 9, v - 7, amp(t, e.lag), t]; }); });
}
function build(s) {
  const {A, B, C, D} = s.actor, other = foe('D') === null ? C : D; A.cell(4.5, 8.5); B.cell(3.0, 11.5); const A0 = A.cellAt;
  const foes = [{who: C, from: [13.6, 7.6], to: [10.9, 7.9], lag: 0, steps: 4.5}, {who: D, from: [13.2, 11.4], to: [10.2, 9.6], lag: .10, steps: 5}, ...['E', 'F'].filter(n => foe(n)).map((n, i) => ({who: s.actor[n], lag: .05 + i * .1, x: true}))].filter(o => foe(o.who.name) !== null).map(o => {
    const p = foe(o.who.name), g = p && [A0[0] - p[0], A0[1] - p[1]]; if (p) return {...o, from: p, to: p, real: true, steps: 0, dir: g.map(v => v / (hypot(...g) || 1))};
    const dx = o.to[0] - o.from[0], dy = o.to[1] - o.from[1], l = hypot(dx, dy); return {...o, dir: [dx / l, dy / l]}; });
  const run = t => { const x = seg(t, .08, HIT + .015); return .34 * x + .66 * x ** 2.7; };
  const tug = (t, lag) => { const L = LAND + .20 + lag, k = seg(t, L + .54, L + .92); return {L, x1: 1 - (1 - seg(t, L, L + .22)) ** 2.4, b1: smooth(seg(t, L + .34, L + .44)), x2: 1 - (1 - k) ** 2.2, jerk: sin(seg(t, L + .34, L + .60) * PI)}; };
  const trudge = (t, lag) => { const g = tug(t, lag); return .045 * smooth(seg(t, HIT + .42 + lag, HIT + .60 + lag)) + .155 * g.x1 - .125 * g.b1 + .125 * g.x2; };
  const strain = (t, lag) => { const g = tug(t, lag); return .60 * smooth(seg(t, HIT + .40 + lag, HIT + .58 + lag)) * (1 - smooth(seg(t, LAND - .10, LAND))) + g.x1 * (1 - g.b1) + g.x2; };
  const put = (o, t) => {
    const p = run(t), q = t - HIT, mv = (trudge(t, o.lag) + .07 * blast(q, 14)) * (o.real ? 1 - smooth(seg(t, 2.75, 3.2)) : 1), st = strain(t, o.lag), u = mix(o.from[0], o.to[0], p) + o.dir[0] * mv, v = mix(o.from[1], o.to[1], p) + o.dir[1] * mv; o.who.cell(u, v);
    const hopY = q < 0 ? -15 * abs(sin(p * o.steps * PI)) * seg(t, .08, .2) : 0, lean0 = q < 0 ? .13 * smooth(seg(t, 0, .08)) * (1 - seg(t, .08, .16)) - .15 * seg(t, .12, .5) + .05 * sin(p * o.steps * PI * 2) : 0;
    const trip = q < 0 ? 0 : -.56 * sin(min(1, q / .30) * PI) ** .8 * (q < .30) - .10 * smooth(seg(q, .1, .4)) + .07 * sin(max(0, q - .30) * 13) * exp(-max(0, q - .30) * 6) * (q > .30), hitW = t > LAND ? sin((t - LAND) * 15) * exp(-(t - LAND) * 5) : 0;
    const rot = (q < 0 ? (o.real ? 0 : lean0) : trip - .23 * st + .15 * tug(t, o.lag).jerk - .16 * hitW), sink = q < 0 ? 0 : 15 * min(1, q / .05) + 7 * sin(min(1, q / .22) * PI) + 3 * sin(q * 5 + o.lag * 20) * smooth(seg(q, .3, .5)) + 5 * hitW, tr = st * 1.3, h = 52;
    o.who.px(h * sin(rot) + tr * sin(t * 71 + o.lag * 40), hopY + sink + h * (1 - cos(rot)) + tr * .5 * sin(t * 57)); o.who.turn(1, rot);
    o.who.sink = [0, 0];
  };
  for (const o of foes) if (!o.real) dash(s, {at: t => { const p = run(t), q = stand(mix(o.from[0], o.to[0], p), mix(o.from[1], o.to[1], p)); return [q.x, q.y]; }, t0: .10, t1: HIT - .02, n: 74, seed: 3 + o.lag * 10});
  sigil(s, {cell: A0, size: 3.3, emblem: '玉座', T0: 0, HIT, T1: 2.4, pal1: PAL.海, pal2: PAL.金, seed: 5});
  const cells = []; for (let v = 7; v < 10; v++) for (let u = 9; u < 12; u++) cells.push([u, v, burstAt(u, v)]);
  水.pool(s, {cells, out: 99, burst: 0, seed: 3});
  const face = waterFace(s, PAL.海); face.n = t => { const q = t - HIT; return q > 0 && q < .13 ? 20 : q > 0 && q < .30 ? 9 : t > FALL && t < LAND + .1 ? 8 : 5; };
  closed(s); runner(s, face, A0); floorLight(s);
  wash(s, face, HIT, {Rm: 1.35}); wash(s, face, LAND - .04, {Rm: 1.15, sd: 9, push: .30, lap: 1});
  drag(s, face, HIT + .30, foes, (t, lag) => { const g = tug(t, lag), e = (T, k = 4) => t > T ? exp(-(t - T) * k) : 0; return min(1.5, .35 + 1.0 * e(HIT + .35) * (t < LAND) + 1.0 * e(g.L + .04) + 1.4 * e(g.L + .36) + .9 * e(g.L + .58, 2)) * smooth(seg(t, HIT + .3, HIT + .45)); });
  arms(s, face); shell(s, face); bursts(s, face); crash(s, face); bore(s, face); foot(s, face); spray(s, face);
  for (const o of foes) { grab(s, face, o.who, o.dir, {T: HIT + .30 + o.lag * .5, seed: 2 + o.lag * 10, pull: t => clamp(strain(t, o.lag))}); collar(s, face, o.who, 5 + o.lag * 30, HIT + .10, t => .9 * exp(-max(0, t - HIT - .1) * 6) + (t > LAND - .05 ? 1.1 * exp(-(t - LAND + .05) * 4) : 0)); }
  for (const o of foes) { const L = tug(0, o.lag).L; for (const [T0, n, pw] of [[L + .02, 26, .8], [L + .35, 44, 1.2], [L + .60, 26, .8]]) { const at = o.to.map((v, i) => v + o.dir[i] * .12), [fx, fy] = ground(...at), sd = round(T0 * 100) + o.lag * 100;
    face.bits('front', n, sd, r => { const a = r() * TAU, z = (7 + r() * 13) * pw, up = (120 + r() * 230) * pw, sx = cos(a) * 60 + (r() - .3) * 190 * pw, L2 = .20 + r() * .24, T = T0 + r() * .06, an = r() * 6; return t => { const q = t - T, j = q / L2; if (j < 0 || j > 1) return null; const g = z * (.6 + .8 * j); return {x: fx + cos(a) * 44 + sx * q, y: fy + sin(a) * 20 - up * q + 900 * q * q, size: g * 1.4, wide: g, color: [.9, .95, 0], cover: .85 * (1 - j) * min(1, q * 30), spin: an}; }; }, LUMP);
    s.particles(n * 2, sd + 1, r => { const a = r() * TAU, z = 2 + r() ** 4 * 6, up = (150 + r() * 330) * pw, sx = cos(a) * 80 + (r() - .3) * 300 * pw, L2 = .24 + r() * .30, T = T0 + r() * .06; return t => { const q = t - T, j = q / L2; return j < 0 || j > 1 ? null : {x: fx + cos(a) * 44 + sx * q, y: fy + sin(a) * 20 - up * q + 900 * q * q, size: z * 1.4, wide: z, stretch: 1, color: [.55, .90, 1], gain: 1.1 * (1 - j * j)}; }; }, {frag: BEAD}); } }
  水.mist(s, {cell: [CU, 7.5], T: HIT + .05, hold: .45, size: 3.3, n: 22, wind: 26, rise: 40, life: .8, dens: .55, height: 60, seed: 4});
  水.mist(s, {cell: [CU, 9.3], T: LAND - .02, hold: .22, size: 3.8, n: 26, wind: 34, rise: 46, life: .95, dens: .75, height: 60, seed: 7});
  const mid = ground(CU, CV), top = ground(CU, BACK);
  return t => {
    const q = t - HIT, w = t - LAND; for (const o of foes) put(o, t);
    s.dim(.50 * smooth(seg(t, .30, .86)) * (1 - seg(q, 0, .04)) + (q >= 0 ? .40 * (1 - smooth(seg(t, FALL, 2.5))) * smooth(seg(q, .02, .25)) : 0), [[mid[0], mid[1] - 90], [A.at[0], A.at[1]]], 560);
    if (q >= 0) s.shake(4 * exp(-q * 7) * sin(q * 61), 17 * exp(-q * 6.5) * cos(q * 44)); if (w >= 0) s.shake(3 * exp(-w * 8) * sin(w * 57), 9 * exp(-w * 7) * cos(w * 43));
    const d1 = smooth(seg(t, 0, .10)) * (1 - smooth(seg(t, .16, .40))), d2 = smooth(seg(t, .60, .86)) * (1 - seg(q, 0, .05)), up = q > 0 ? sin(min(1, q / .4) * PI) * exp(-q * 2) : 0; A.px(10 * d1, 5 * d1 + 5 * d2 - 12 * up); A.turn(1, .16 * d1 + .05 * d2);
    face.front.face.u.eye = [C.at[0], C.at[1] - 26, other.at[0], other.at[1] - 26]; face.front.face.u.win = !foes.length ? 0 : .92 * smooth(seg(t, HIT + .10, HIT + .24));
  };
}

return { info, build };
};
