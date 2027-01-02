// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_潮冠」から作った。ここは直さない
export default (yobu) => {
const {clamp, seg, mix, smooth, ground, cellPx} = yobu("舞台");
const {sin, cos, exp, PI, max, min, hypot, atan2, pow} = Math, TAU = PI * 2;
const FRAG = `
float ha(float a){return (.5+.5*cos(a*NT+1.3*sin(2.*a+sd)+.9*sin(5.*a+sd*2.3)))*(.22+.78*(.5+.5*sin(2.*a+sd*1.7)*cos(3.*a+sd)));}   // 指ごとに長さを変える。そろうと、冠の絵に見える
vec4 fx(vec2 p){
  float a=p.x,q=p.y,s=col.x,z=col.y; if(s<=0.)return vec4(0.);
  float te=(1.-q)*min(tt,Te),old=s/life,gq=max(length(vec2(dFdx(q),dFdy(q))),1e-4),dr=(1.-q)/gq,hb=ws>0.?.15+.75*noise(vec2(a*7.,sd)):ha(a);
  te+=run*tt; vec2 m=vec2(a*4.6,te*13.);                                       // 水と一緒に動く座標
  float big=fbm(m*vec2(.60,.75)+sd)-.48,mid=fbm(m*vec2(1.7,1.5)+big*1.7+sd*2.)-.48;
  float fib=ridge(vec2(m.x*fq+mid*1.2,m.y*.40+big*1.2)),fin=noise(vec2(a*52.+mid*4.,te*150.))-.5;
  float gap=(1.-hb)*smoothstep(.30,1.,q);
  float film=.88+.95*big+.62*mid+.46*(fib-.48)+.12*fin-1.85*smoothstep(.25,.98,old)-gap*gp*(.30+1.25*smoothstep(.10,.62,old));
  float rag=.55*noise(vec2(a*17.,sd))+.45*noise(vec2(a*43.,sd*3.+te*40.)); film-=(1.-step(.001,ws))*smoothstep(.55,.95,q)*smoothstep(.40,.72,old)*1.1; film=min(film,(1.-(.05+.40*rag)*(1.-.70*hb)*(.5+.9*old)*mix(.55,1.,gp)-q)*4.5);
  if(ws>0.){film=min(film,(1.-abs(a)/ws-.06-.22*rag)*5.);film+=.55*(1.-smoothstep(.05,.55,q))*(1.-smoothstep(.25,.6,old)); film-=smoothstep(cb-.02,1.,q)*(.25+1.5*noise(vec2(a*58.,te*150.+mid*3.))*noise(vec2(a*23.+3.,te*60.)))*(.55+1.6*old);}
  float aa=clamp(fwidth(film),.004,.5),cut=smoothstep(0.,max(aa*1.3,.015),film),dl=film/aa;
  float lw=.5+1.1*noise(vec2(a*19.,te*60.+sd)),lip=max(1.-smoothstep((1.+2.4*hb)*lw,(2.6+3.6*hb)*lw,dl),(1.-smoothstep(.03,.15+.18*fin+.10*mid,film))*.95)*smoothstep(.10,.30,q+.4*old);
  float rim=(1.-smoothstep((.6+4.2*hb)*(.3+1.1*noise(vec2(a*21.,sd))),(1.8+6.*hb),dr))*smoothstep(.30,.55,noise(vec2(a*12.+4.,te*30.+sd)));
  float hg=big*1.15+mid*.95+.55*(fib-.48); vec2 g=vec2(dFdx(hg),dFdy(hg)); g*=min(1.,.085/max(length(g),1e-4));
  vec3 n=vec3(col.zw,sqrt(max(0.,1.-dot(col.zw,col.zw)))); n=normalize(vec3(n.xy-g*10.,n.z+.12));
  vec3 L=normalize(vec3(-.40,.76,.50)); float fr=pow(1.-clamp(n.z,0.,1.),2.4),li=max(dot(n,L),0.),sp=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),44.);
  float path=max((1.55-1.27*q)*(1.+1.25*big+.6*mid)-.35*(fib-.48),.06)/max(.45,n.z);
  vec3 c=exp(-ab*path)*(.50+.62*q+.42*li)*(1.+.9*hot); c+=vec3(.012,.085,.145)*(1.-.6*q); c+=sky*fr*.50; c+=core*sp*(1.3+hot);
  float st=smoothstep(.80,.95,fib)*smoothstep(.12,.55,q)*smoothstep(-.1,.15,mid+.1); c=mix(c,core*.95,st*.62);
  float foot=(1.-smoothstep(.02,.24+.5*mid,z))*smoothstep(-.08,.10,mid+.55*big+.25*fin+.04);
  float ch=ws>0.?smoothstep(.02,.16,q-cb+.55*big+.50*mid+.10*fin)*smoothstep(-.34,-.06,mid+.5*fin+.25*q):0.; float foam=clamp(max(max(lip,rim),max(foot*.9,ch)),0.,1.); float fb=.50*noise(vec2(a*30.,te*95.+mid*3.))+.50*noise(vec2(a*74.,te*230.)); vec3 fo=mix(vec3(.16,.42,.58),core,smoothstep(.20,.74,fb+.34*li+.30*max(lip,rim)-.10))*(1.+.35*hot);
  float al=clamp(mix(.96,.66,smoothstep(.1,.95,q))+.25*fr+.3*st,0.,1.); c=mix(c,fo,foam); al=mix(al,1.,foam);
  al*=cut*smoothstep(0.,1.3,dr)*keep*smoothstep(-.10,-.02,z); return vec4(c*al,al);
}`;
function 目(cu, cv) {
  const [x0, y0] = ground(cu, cv), e = .25, gx = [(ground(cu + e, cv)[0] - x0) / e, (ground(cu, cv + e)[0] - x0) / e], gy = [(ground(cu + e, cv)[1] - y0) / e, (ground(cu, cv + e)[1] - y0) / e];
  const nl = hypot(...gy), nr = [gy[0] / nl, gy[1] / nl], rt = [nr[1], -nr[0]], g = gx[0] * rt[0] + gx[1] * rt[1] > 0 ? 1 : -1, se = clamp(nl / hypot(...gx), .3, .95); return {nr, rt: [rt[0] * g, rt[1] * g], se, ce: Math.sqrt(1 - se * se)};
}
const shot = ([u, v, z]) => { const [X, Y] = ground(u, v); return [X, Y - z * cellPx(u, v)]; };
function 網(s, {as, NQ, pos, age, see, u, layer, order, foe}) {
  const {THREE} = s, NA = as.length - 1, n = (NA + 1) * (NQ + 1), A = k => { const a = new THREE.BufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; }, P = A(3), U = A(2), C = A(4), W = new Float32Array(n * 3), Z = new Float32Array(n), id = (i, j) => i * (NQ + 1) + j, {nr, rt, se, ce} = see;
  const m = s.material(FRAG, u, 'ribbon'), cells = [...Array(NA * NQ).keys()].map(k => [Math.floor(k / NQ), k % NQ]), geo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setAttribute('aUv', U); g.setAttribute('aC', C); const I = new THREE.BufferAttribute(new Uint32Array(NA * NQ * 6), 1); I.setUsage(THREE.DynamicDrawUsage); g.setIndex(I); return g; };
  const parts = (foe ? ['floor', 'front'] : [layer]).map(l => { const g = geo(); return {g, mesh: s.put(g, m, l)}; }), fill = (p, list) => { const I = p.g.index; let k = 0; for (const [i, j] of list) { const a = id(i, j), b = id(i + 1, j); I.array[k++] = a; I.array[k++] = a + 1; I.array[k++] = b; I.array[k++] = a + 1; I.array[k++] = b + 1; I.array[k++] = b; } I.needsUpdate = true; p.g.setDrawRange(0, k); };
  if (!foe) fill(parts[0], cells.sort(order));
  return {u: s.bind(m), show(v) { for (const p of parts) p.mesh.visible = v; }, draw(t) {
    for (let i = 0; i <= NA; i++) for (let j = 0; j <= NQ; j++) { const k = id(i, j), p = pos(as[i], j / NQ, t), b = shot(p); W[k * 3] = p[0]; W[k * 3 + 1] = p[1]; W[k * 3 + 2] = p[2]; Z[k] = p[3] ?? p[2]; P.setXYZ(k, b[0], b[1], 0); U.setXY(k, as[i], j / NQ); }
    for (let i = 0; i <= NA; i++) for (let j = 0; j <= NQ; j++) { const k = id(i, j), i0 = id(max(i - 1, 0), j) * 3, i1 = id(min(i + 1, NA), j) * 3, j0 = id(i, max(j - 1, 0)) * 3, j1 = id(i, min(j + 1, NQ)) * 3, ax = W[i1] - W[i0], ay = W[i1 + 1] - W[i0 + 1], az = W[i1 + 2] - W[i0 + 2], bx = W[j1] - W[j0], by = W[j1 + 1] - W[j0 + 1], bz = W[j1 + 2] - W[j0 + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const h = nx * nr[0] + ny * nr[1], w = h * ce + nz * se, f = w < 0 ? -1 : 1; C.setXYZW(k, age(as[i], j / NQ, t), Z[k], f * (nx * rt[0] + ny * rt[1]), f * (nz * ce - h * se)); }
    P.needsUpdate = U.needsUpdate = C.needsUpdate = true;
    if (foe) { const dep = ([i, j]) => { const k = id(i, j) * 3, o = id(i + 1, j + 1) * 3; return ((W[k] + W[o]) / 2 - foe[0]) * nr[0] + ((W[k + 1] + W[o + 1]) / 2 - foe[1]) * nr[1]; }, L = cells.map(c => [c, dep(c)]).sort((a, b) => a[1] - b[1]); fill(parts[0], L.filter(x => x[1] <= 0).map(x => x[0])); fill(parts[1], L.filter(x => x[1] > 0).map(x => x[0])); }
  }};
}
const 指 = (nt, seed) => { const ph = a => a * nt + 1.3 * sin(2 * a + seed) + .9 * sin(5 * a + seed * 2.3); return {tooth: a => (.5 + .5 * cos(ph(a))) * (.22 + .78 * (.5 + .5 * sin(2 * a + seed * 1.7) * cos(3 * a + seed))), slope: a => -sin(ph(a))}; };
/**
 * 潮冠: 沈んだ所のまわりに、水の壁が輪の形にせり上がって、外へ倒れて落ちる
 * cell 沈んだ所(マス)、lean 高くする向き(長さ1)、T 噴き出す時刻、high いちばん高い所(マス)、R0〜R1 足元の輪の半径、out と far 外へ飛ぶ速さ(ふつうの側と lean の側)
 * 奥の半分は駒の下、手前の半分は駒の手前。手前は低くして、駒を隠さない。pos(a, q, t) は盤の位置、at は画面の位置
 */
function 潮冠(s, {pal, cell: [cu, cv], lean: [fx, fy], T, high = 1.40, dip = .50, R0 = .48, R1 = 1.02, out = 2.05, far = 1.70, Te = .30, G = 24, life = .80, fingers = 11, seed = 1, absorb = [2.7, .80, .54], sky = [.30, .62, .80]}) {
  const see = 目(cu, cv), {nr, rt} = see, NA = 78, NQ = 18, ac = atan2(fy, fx), V0 = Math.sqrt(2 * G * high), {tooth, slope} = 指(fingers, seed), END = T + life * 1.25;
  const aL = atan2(-rt[1], -rt[0]), turn = cos(aL + .5) * nr[0] + sin(aL + .5) * nr[1] < 0 ? 1 : -1;      // 画面の左の端から、奥を回って右、手前を回って左へ
  const pos = (a, q, t) => {
    const tt = t - T, em = min(max(tt, 0), Te), te = (1 - q) * em, S = tt - te, d = te / Te, c = cos(a - ac), nn = cos(a) * nr[0] + sin(a) * nr[1], cc = smooth(clamp((c + .10) / 1.0, 0, 1)), hb = tooth(a), q3 = q * q * q;
    const up = (1 - dip * smooth(clamp((c - .05) / .75, 0, 1))) * (1 - .30 * max(nn, 0) + .22 * max(-nn, 0)) * (1 + (.30 * hb - .09) * q3), vz = V0 * up * pow(1 - d, .8), vr = (out + (far - out) * cc) * (.72 + .40 * q * q) * (1 + .18 * (hb - .5) * q3);
    const raw = vz * S - .5 * G * S * S, r = R0 + (R1 - R0) * pow(d, .7) + vr * (1 - exp(-1.1 * S)) / 1.1, a2 = a + slope(a) * .16 * q3 * min(S / .35, 1.3) / (fingers / 11); return [cu + r * cos(a2), cv + r * sin(a2), max(raw, 0), raw];
  };
  const half = (from, layer, near) => 網(s, {as: Array.from({length: NA + 1}, (_, i) => aL + turn * (from + i / NA) * PI), NQ, pos, see, layer, age: (a, q, t) => t - T - (1 - q) * min(t - T, Te), order: ([i, j], [k, l]) => near * (Math.abs(k - NA / 2) - Math.abs(i - NA / 2)) || near * (j - l), u: {core: pal.core, ab: absorb, sky, sd: seed, NT: fingers, tt: 0, Te, life, hot: 0, keep: 1, ws: 0, run: 0, fq: 2.1, gp: 1, cb: 2}});
  const H = [half(0, 'floor', -1), half(1, 'front', 1)];
  return {pos, ac, tooth, at: (a, q, t) => shot(pos(a, q, t)), pick: r => r() * TAU, END, set(t, hot = 0) { const on = t > T + .004 && t < END; for (const h of H) { h.show(on); if (!on) continue; h.u.tt = t - T; h.u.hot = hot; h.u.keep = 1 - smooth(seg(t, END - .16, END)); h.draw(t); } }};
}
/**
 * 巻き波: 足元から1つの大波が立って、相手の上へ巻いて落ちる。真ん中が先に巻き、両肩は遅れる。落ちた後は潰れて前へ流れ、裂けて消える
 * cell 根元の駒、lean 進む向き(長さ1)、foe 相手のマス(奥と手前の塗り分け)、T 立ち始め、wide 横の半分(マス)、rho 巻きの半径(マス)、tall 縦の伸び、r0 相手から根元までの距離。根元は駒の側と奥の側の間に立つ。相手が駒より奥にいる時は、相手の後ろに立って手前へかぶさる(どの向きでも波の内側が見えるように)。縁が床に着くのは T + fold[1]
 */
function 巻き波(s, {pal, cell: [cu, cv], lean: [fx, fy], foe, T, wide = 1.48, rho = .88, tall = 1.68, r0 = .74, fold = [.13, .50], fall = .21, onward = .34, life = .90, ws = .74, seed = 1, absorb = [2.7, .80, .54], sky = [.30, .62, .80]}) {
  const see = 目(...foe), wrap = (x) => atan2(sin(x), cos(x)), back = atan2(-fy, -fx), d0 = wrap(atan2(-see.nr[1], -see.nr[0]) - back), turnK = smooth(seg(Math.abs(d0), 1.7, 2.5)), side = clamp(d0, -1.15, 1.15) * .62, de = side * (1 - turnK), b0 = back + mix(side, d0, turnK), ix = -cos(b0), iy = -sin(b0), NA = 64, NQ = 30, tooth = () => .5, HIT = T + fold[1], END = HIT + fall + .18;
  const time = (a, t) => t - T - .06 * pow(Math.abs(a / ws), 1.5);
  const pos = (a, q, t) => {
    const w = a / ws, tl = max(time(a, t), 0), g = 1 - exp(-tl * 14), fo = smooth(seg(tl, ...fold)), cr = max(tl - fold[1], 0), col = clamp(1 - (cr / fall) ** 2, 0, 1), lp = .5 + .5 * sin(a * 9 + seed) * cos(a * 21 + seed * 3), q4 = q ** 4;
    const R = rho * (1 - .20 * turnK) * (.10 + .90 * pow(max(1 - w * w, 0), .62)) * (.93 + .14 * lp) * g, th = mix(-.30, .80 + 2.42 * fo + .24 * (lp - .5) * fo, q);
    const y = w * wide * (1 - .46 * clamp(-w * Math.sign(de) * 3, 0, 1) * min(Math.abs(de) / .5, 1)) + de * .52, x = R * (.955 - cos(th)) + .16 * fo * q4 * (.35 + lp) + onward * (1 - exp(-cr * 4)) * (.35 + .65 * q) + (1 - col) * .22 * sin(q * PI), z = max(tall * R * (sin(th) + .2955) * col + .05 * sin(w * 9 + q * 7 + t * 8) * g * q * col, 0);
    const b = r0 - .22 * y * y - x, yy = y * (1 - .10 * q * fo); return [foe[0] - ix * b + iy * yy, foe[1] - iy * b - ix * yy, z];
  };
  const M = 網(s, {as: Array.from({length: NA + 1}, (_, i) => mix(-ws, ws, i / NA)), NQ, pos, see, foe, age: (a, q, t) => { const tl = max(time(a, t), 0), cr = max(tl - fold[1], 0); return .05 + .20 * smooth(seg(tl, ...fold)) * q + 3.3 * cr * (1.25 - .40 * q); }, u: {core: pal.core, ab: absorb, sky, sd: seed, NT: 1, tt: 0, Te: .36, life, hot: 0, keep: 1, ws, run: .28, fq: 1.25, gp: .26, cb: 1}});
  return {pos, tooth, HIT, END, at: (a, q, t) => shot(pos(a, q, t)), pick: r => (r() * 2 - 1) * ws * .9, set(t, hot = 0) { const on = t > T + .004 && t < END; M.show(on); if (!on) return; M.u.tt = t - T; M.u.hot = hot; M.u.cb = .90 - .24 * smooth(seg(t - T, ...fold)) - .25 * smooth(seg(t, HIT, HIT + .2)); M.u.keep = 1 - smooth(seg(t, END - .14, END)); M.draw(t); }};
}
/** 縁からちぎれて飛ぶ水の粒。冠の縁の勢いを受け取って、重さで落ちる */
function 飛沫(s, k, {n = 700, T, t0 = .07, t1 = .50, G = 26, pal, mid = [.34, .82, .96], size = 1, seed = 5, layer = 'front', up = 0}) {
  return s.particles(n, seed, (r, i) => {
    let a = k.pick(r); for (let c = 0; c < 4 && r() > .25 + .75 * k.tooth(a) ** 2; c++) a = k.pick(r);
    const tb = T + t0 + (t1 - t0) * r(), q = 1 - .30 * r() * r(), p0 = k.pos(a, q, tb), p1 = k.pos(a, q, tb + .012), v = [0, 1, 2].map(j => (p1[j] - p0[j]) / .012), sp = .7 + .8 * r() * r(), vx = v[0] * sp + (r() - .5) * 1.7, vy = v[1] * sp + (r() - .5) * 1.7, vz = v[2] * (.85 + .4 * r()) + (r() - .30) * 2.6 + up * r(), big = r(), sz = (big > .93 ? 4.6 + 3.2 * r() : 1.5 + 2.4 * r() * r()) * size, br = r(), li = .30 + .42 * r();
    return t => { const S = t - tb; if (S < 0 || S > li) return null; const w = (1 - exp(-1.4 * S)) / 1.4, z = p0[2] + vz * S - .5 * G * S * S; if (z < 0) return null; const u = p0[0] + vx * w, y = p0[1] + vy * w, [X, Y] = ground(u, y), c = cellPx(u, y) / 97.4; return {x: X, y: Y - z * 97.4 * c, size: sz * c * (1 - .45 * S / li), color: br > .5 ? pal.core : mid, gain: (br > .5 ? 1.15 : .85) * (1 - seg(S, li * .6, li)), cover: .8, stretch: .9}; };
  }, {layer});
}
const WASH = `
float ring(vec2 d,float a,float R,float k,out float back){                     // 前の線までの距離(マス)。正なら水の中
  float n=fbm(d*1.35+k)-.48,m=fbm(d*3.6+n*2.2+k*2.)-.48; back=.5*n+.35*m; return R*(1.-exp(-5.4*a))-length(d)+.95*n+.34*m;
}
vec4 wave(vec2 d,float a,float R,float k){
  if(a<=0.)return vec4(0.); float b,x=ring(d,a,R,k,b),r=length(d); vec2 o=d/max(r,.05);
  float n=fbm(d*5.2-o*a*1.1+k)-.48,f=noise(d*26.+k)-.5,wear=smoothstep(.10,1.05,a);
  float in_=smoothstep(0.,.03,x),front=in_*(1.-smoothstep(.03,.20+.5*n+.12*f,x))*smoothstep(-.16,.06,b+.9*n+.22-.55*wear);          // 前の線の泡。所々で途切れる
  float cell=abs(fbm(d*3.1-o*a*.7+k*3.)-.47-.10*n),lace=(1.-smoothstep(.006,.030+.03*f,cell))*in_*smoothstep(.04,.22,x)*(1.-smoothstep(.45+.5*n,1.15,x+.5*wear));   // 泡の網
  float mass=in_*(1.-smoothstep(.12+.5*n,.95,x+.75*wear)),foam=clamp(max(front,lace*(1.-.55*wear)),0.,1.);
  float rp=x*15.+n*7.+b*5.-a*13.,rw=pow(.5+.5*sin(rp),5.)*smoothstep(-.10,.14,n+.6*b)*(1.-.6*wear),gl=smoothstep(.10,.34,b+.5*n); vec3 c=mix(deep,mid_,clamp(.42+1.5*n+.6*b+.55*rw,0.,1.))*(.86+.25*gl)+core*rw*.34; float al=mass*.80; c=mix(c,core*(.80+.5*f),foam); al=mix(al,1.,foam*.95); return vec4(c*al,al)*(1.-smoothstep(.75,1.15,a+.35*n));
}
vec4 fx(vec2 p){p.y=-p.y;vec2 q=p*hw;vec4 a=wave(q-pa.xy,t-pa.z,pa.w,sd),b=wave(q-pb.xy,t-pb.z,pb.w,sd+4.7);return a*(1.-b.a)+b;}`;
/** 床へ広がる水。前の線は泡で、所々途切れる。後ろに泡の網が残って、すり切れて消える。from, to = [u, v, 時刻, 広がり(マス)] */
function 寄せ波(s, {pal, mid = pal.mid, deep = pal.deep, from, to, seed = 1, layer = 'floor'}) {
  const c = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], hw = Math.max(from[3], to[3]) + 1.3 + Math.hypot(to[0] - from[0], to[1] - from[1]) / 2, o = s.decal({cell: c, size: hw * 2, layer, frag: WASH, u: {core: pal.core, mid_: mid, deep, hw, sd: seed, pa: [from[0] - c[0], from[1] - c[1], from[2], from[3]], pb: [to[0] - c[0], to[1] - c[1], to[2], to[3]]}});
  s.tick(t => { o.on = t > from[2] && t < to[2] + 1.3; }); return o;
}
/** 巻き波の縁が床に着いた所から、前と上へ跳ねる水。k は 巻き波() の返り値 */
function 砕け(s, k, {n = 260, G = 24, pal, mid = [.34, .82, .96], speed = 1, seed = 8}) {
  return s.particles(n, seed, (r, i) => { const a = k.pick(r), T = k.HIT - .05 + .16 * r() * r(), p0 = k.pos(a, .90 + .10 * r(), T), p1 = k.pos(a, .55, T), dx = p0[0] - p1[0], dy = p0[1] - p1[1], l = hypot(dx, dy) || 1, sp = (.5 + 3.4 * r() * r()) * speed, sd = (r() - .5) * 3.2 * speed, vx = dx / l * sp - dy / l * sd, vy = dy / l * sp + dx / l * sd, vz = (2.0 + 5.6 * r() * r()) * speed, big = r(), sz = big > .90 ? 4.8 + 4 * r() : 1.6 + 2.8 * r() * r(), br = r(), li = .24 + .44 * r();
    return t => { const S = t - T; if (S < 0 || S > li) return null; const w = (1 - exp(-2.2 * S)) / 2.2, z = .05 + vz * S - .5 * G * S * S; if (z < 0) return null; const u = p0[0] + vx * w, v = p0[1] + vy * w, [X, Y] = ground(u, v), c = cellPx(u, v) / 97.4; return {x: X, y: Y - z * 97.4 * c, size: sz * c * (1 - .4 * S / li), color: br > .4 ? pal.core : mid, gain: (br > .4 ? 1.15 : .85) * (1 - seg(S, li * .6, li)), cover: .8, stretch: .9}; }; });
}
/** しぶきの霧。縁から離れて、風に乗って広がりながら薄くなる。k は 潮冠() か 巻き波() の返り値 */
function 霧(s, k, {n = 46, T, t0 = .06, t1 = .46, mid = [.46, .80, .94], size = 1, seed = 9, thick = .34, layer = 'front'}) {
  return s.particles(n, seed, (r, i) => { const a = k.pick(r), tb = T + t0 + (t1 - t0) * r(), q = .62 + .38 * r(), p0 = k.pos(a, q, tb), p1 = k.pos(a, q, tb + .02), v = [0, 1, 2].map(j => (p1[j] - p0[j]) / .02 * (.30 + .25 * r())), li = .34 + .34 * r(), sz = (34 + 40 * r()) * size, sp = r() * TAU;
    return t => { const S = t - tb; if (S < 0 || S > li) return null; const w = (1 - exp(-3.2 * S)) / 3.2, x = S / li, u = p0[0] + v[0] * w, y = p0[1] + v[1] * w, z = max(p0[2] + v[2] * w - 1.1 * S * S, .05), [X, Y] = ground(u, y), c = cellPx(u, y) / 97.4; return {x: X, y: Y - z * 97.4 * c, size: sz * c * (.55 + 1.0 * x), color: mid, gain: 1, cover: thick * smooth(seg(x, 0, .18)) * (1 - smooth(seg(x, .35, 1))), stretch: 0, spin: sp}; }; },
  {layer, frag: `vec4 fx(vec2 p){float r=length(p);if(r>1.)return vec4(0.);float n=fbm(p*2.1+id*37.+vec2(0.,t*.35)),a=(1.-smoothstep(.15,1.,r))*smoothstep(.30,.72,n)*cover;return vec4(col*(.75+.5*n)*a,a);}`});
}

return { 潮冠, 巻き波, 飛沫, 寄せ波, 砕け, 霧 };
};
