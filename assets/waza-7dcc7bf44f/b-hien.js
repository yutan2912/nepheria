// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_火煙」から作った。ここは直さない
export default (yobu) => {
const {THREE, foe, ground, stand, cellPx, clamp, seg, mix, smooth, easeOut, easeIn, blast, rng, paper} = yobu("舞台");
const {PAL} = yobu("色");
const {sin, cos, PI, exp, max, min, abs, sqrt, hypot, atan2, floor} = Math, TAU = PI * 2;
const fnOf = v => typeof v === 'function' ? v : v?.foot && !Array.isArray(v) ? () => v.at : () => v;
const HEAT = `
vec3 heat(float h){h=clamp(h,0.,1.15);vec3 c=mix(f3*.35,f3*1.2,smoothstep(0.,.20,h));c=mix(c,mix(f3,f2,.62),smoothstep(.12,.34,h));c=mix(c,f2*1.05,smoothstep(.28,.52,h));c=mix(c,mix(f2,f1,.60)*1.18,smoothstep(.50,.78,h));return mix(c,f1*1.45,smoothstep(.76,1.05,h));}
`;
const heatU = (p = PAL.火) => ({f1: p.core, f2: p.mid, f3: p.deep});
const FLAME = HEAT + `
vec4 fx(vec2 p){
  float s=id*61.3,T=t*(1.05+.45*id)+s,Y=(p.y*.5+.5)/max(col.x,.03);if(Y>1.)return vec4(0.);
  float x=p.x+(noise(vec2(Y*1.3-T*1.2,s))-.5)*1.05*Y*Y+(noise(vec2(p.x*1.7+s,Y*3.2-T*2.5))-.5)*.60*Y;
  float n=fbm(vec2(x*2.6*wd+s,Y*1.7-T*1.8)),m=fbm(vec2(x*6.*wd+s*2.+n*2.6,Y*2.9-T*3.1)),r=ridge(vec2(x*2.9*wd+n*2.4+s,Y*.80-T*1.15)),
    r2=ridge(vec2(x*6.3*wd-n*1.8+s*3.,Y*1.5-T*1.9));
  float en=sqrt(max(1.-x*x*1.10,0.)),tip=en*(.50+.50*noise(vec2(x*2.7*wd+s*2.,T*.9)))*(.72+.56*n),nar=smoothstep(-.02,.16,Y)*.35+.65;
  float f=(tip-Y)*1.25/(.35+.65*en+.001)+(n-.5)*.75*Y+(m-.5)*.62*(.25+Y)-(1.-smoothstep(1.02,.30,abs(x)/nar))*.55-col.y*(.55+1.5*n);
  float b=smoothstep(.0,.17,f)*smoothstep(0.,.06+.10*n,Y-.17*x*x-.05*m)*smoothstep(1.,.82,abs(p.x));if(b<=0.)return vec4(0.);
  float th=pow(r,4.)*.75+pow(r2,5.)*.5,H=clamp(f*.50*(1.12-Y*.55)+th*.62*smoothstep(.0,.35,f)+(m-.5)*.42,0.02,1.08)*col.z,sep=smoothstep(.02,.30,f);
  vec3 c=heat(H)*(.34+.92*H+.45*th);
  return vec4(c*b*gain*(.45+.55*sep),b*cover*clamp(.34+.62*H,0.,1.));
}`;
/** 炎の舌。at は根元の点(px)。layer 'floor' は駒の下、'front' は駒の前 */
function flames(s, list, {layer = 'floor', pal = PAL.火, cover = .74, seed = 1, blend, wd = 1} = {}) {
  if (!list.length) return null;
  return s.particles(list.length, seed * 97 + 5, (r, i) => {
    const o = list[i], at = fnOf(o.at), {T0 = 0, T1 = 1, h = 120, w = h * .8, k = 1, grow = .16, fade = .42, hot = 1, pop = .35} = o, f = r() * TAU;
    return t => { if (t <= T0 || t >= T1) return null;
      const q = t - T0, up = blast(q, 3.2 / grow) * (1 + pop * exp(-q * 5) * sin(min(1, q / .3) * PI)), er = smooth(seg(t, T1 - fade, T1)), [x, y] = at(t), H = h * (typeof o.hk === 'function' ? o.hk(t) : 1) * 1.36, W = (typeof o.wk === 'function' ? o.wk(t) : 1) * w;
      return {x, y: y - H / 2 + 6, size: W, wide: H, spin: 0, color: [clamp(up / 1.36 * (.94 + .06 * sin(t * 13 + f)) * (1 - .35 * er)), er, hot], gain: k * min(1, q * 14) * (1 - er * er), cover}; };
  }, {frag: FLAME, layer, blend, u: {...heatU(pal), wd}});
}
/** [燃焼]の印。n 本の舌が駒の足元を囲む。奥の舌は駒の後ろ、手前の舌は低くして駒の前。from は、その番号より前の舌が前から在る時の始まり */
function burning(s, actor, n, {T = 0, T1 = 99, h = 104, r = .40, seed = 1, k = 1, step = .045, pal, hk, first = 0, a0 = -.5, glow = 1, fat = .66} = {}) {
  const R = rng(seed * 31 + 3), mk = i => { const a = (a0 + (i + .5) / n * 2) * PI + (R() - .5) * .3, z = .82 + .36 * R();
    return {a, front: sin(a) > .15, o: {at: () => { const [u, v] = actor.cellAt, [x, y] = ground(u + cos(a) * r, v + sin(a) * r * .92); return [x + actor.raw[0], y + actor.raw[1] * .3]; },
      T0: i < first ? -9 : T + (i - first) * step, T1: T1 - (i % 3) * .06, h: h * z * (sin(a) > .15 ? .70 : 1.12), w: h * fat * z, k, hk}}; }, all = Array.from({length: n}, (_, i) => mk(i));
  if (glow) { const g = s.decal({cell: [0, 0], size: 1, frag: `${HEAT}vec4 fx(vec2 p){float r=length(p),n=fbm(p*3.+vec2(0.,t*.6)),b=smoothstep(1.,.1,r+(n-.5)*.5);return vec4(mix(f3,f2,b*.7)*b*b*k,b*b*.20*k);}`, u: {k: 0, ...heatU(pal)}});
    s.tick(t => { const e = smooth(seg(t, first ? -9 : T, first ? -8 : T + .2)) * (1 - smooth(seg(t, T1 - .5, T1))); g.on = e > 0; if (e > 0) { g.move(...actor.cellAt, 1.9); g.u.k = glow * e * (.55 + .08 * n) * (.92 + .08 * sin(t * 17)); } }); }
  flames(s, all.filter(x => !x.front).map(x => x.o), {seed: seed + 1, pal, wd: .72}); flames(s, all.filter(x => x.front).map(x => x.o), {seed: seed + 2, layer: 'front', pal, cover: .6, wd: .72});
  return all;
}
const PUFF = `
vec4 fx(vec2 p){
  float s=id*47.,A=id*6.28+t*(id-.5)*.8;mat2 M=rot(A);vec2 q=M*p;
  float n=fbm(q*1.45+s),m=fbm(q*3.6+s+n*2.2-vec2(0.,t*.30)),k=ridge(q*2.1+s+m*.9),l=length(p),
    h=1.04-l*l*1.2+(n-.5)*1.85+(m-.5)*.80,d=smoothstep(.0,.60,h-(1.-cover)*1.35)*smoothstep(1.,.74,l);
  if(d<=0.)return vec4(0.);
  vec2 e=vec2(.10,0.),g=vec2(fbm((q+e.xy)*1.45+s)-n,fbm((q+e.yx)*1.45+s)-n)*M;
  vec3 N=normalize(vec3(p*.80-g*8.5-(m-.5)*.4,.60));float li=pow(max(dot(N,normalize(vec3(col.xy,.25))),0.),1.6),sky=.5+.5*N.y;
  vec3 c=mix(s3,s2,clamp(sky*sky*.85+(m-.5)*.75,0.,1.))*(.62+.75*m)+s1*pow(sky,5.)*.16*k+lc*li*col.z*(.22+1.6*m*m)+lc*gain*pow(m,2.6)*3.2;
  return vec4(c*d*op,d*op);
}`;
function puffs(s, n, seed, make, {pal = PAL.煙, light = PAL.火.mid, op = .72, layer = 'front', blend} = {}) {
  return s.particles(n, seed * 191 + 11, (r, i) => { const f = make(r, i); return t => { const e = f(t); if (!e) return null; const [lx, ly] = e.lit ?? [0, 0], d = hypot(lx - e.x, ly - e.y) || 1;
    return {x: e.x, y: e.y, size: e.size, wide: e.wide ?? e.size, spin: 0, color: [(lx - e.x) / d, -(ly - e.y) / d, e.shine ?? 0], gain: e.hot ?? 0, cover: clamp(e.life)}; }; }, {frag: PUFF, layer, blend, u: {s1: pal.core, s2: pal.mid, s3: pal.deep, lc: light, op}});
}
const VEIL = `
vec4 fx(vec2 p){
  float x=p.x,a=0.,b=0.;
  for(int i=0;i<5;i++){float f=float(i),ph=col.r*17.+f*2.3+sd;
    float c=(.30*sin(x*(4.2+f*1.3)-t*(1.5+.2*f)+ph)+.62*(noise(vec2(x*3.4-t*.8,ph*3.1))-.5))*smoothstep(0.,.30,x+.02),
      w=(.05+.46*pow(x,.7))*(.22+.78*abs(sin(x*(2.6+f*.7)+ph*1.7-t*.55))),z=(p.y-c)/w;
    float fw=clamp(fwidth(z)*1.6,.03,.9);if(abs(z)<1.+fw){float g=1./sqrt(max(1.-z*z,0.)+.035+fw*.55)*smoothstep(1.+fw,1.-fw*.6,abs(z)),th=.55+.75*noise(vec2(z*7.+ph,x*5.-t*1.2+ph));a+=(g*.105+.045)*th;b+=g*g*.014*th;}
  }
  float e=smoothstep(0.,.05,x)*smoothstep(1.,.45,x+(noise(vec2(x*6.,t+sd))-.5)*.2)*smoothstep(1.,.86,abs(p.y));a=min(a,1.4)*e*col.a;
  vec3 c=mix(s2,s1,clamp(a*.9+b,0.,1.));c=mix(c,tc,col.g);
  return vec4(c*(a+b*e*col.a)*k,clamp(a*.62,0.,.85)*col.b);
}`;
function veil(s, {pal = PAL.煙, tint = PAL.火.mid, layer = 'front', max: mx = 1600, k = 1, seed = 1} = {}) {
  const m = s.ribbon({max: mx, frag: VEIL, layer, u: {s1: pal.core, s2: pal.mid, tc: tint, k, sd: seed * 3.7}});
  /** list: {p 道, w 幅px(数か s=>px), a 濃さ(数か s=>), tint 色付き0〜1(数か s=>), id 0〜1, dark 後ろを隠す0〜1} */
  return {mesh: m.mesh, u: m.u, draw: list => m.draw(list.filter(o => o.p.length > 1).map(o => ({p: o.p, w: o.w, c: x => [o.id ?? .3, typeof o.tint === 'function' ? o.tint(x) : o.tint ?? 0, o.dark ?? .8, typeof o.a === 'function' ? o.a(x) : o.a]})))};
}
/** 昇る煙の道。[x,y] から h px 昇る。揺れは上ほど大きい */
const riseWay = (x, y, h, t, {lean = 0, sway = 26, ph = 0, n = 30} = {}) => Array.from({length: n + 1}, (_, i) => { const k = i / n; return [x + lean * k * k + sway * k * (sin(k * 4.6 - t * 2.1 + ph) + .5 * sin(k * 9.3 - t * 3.2 + ph * 2)), y - h * k]; });
const leaf = (g, l, w) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .28, -w, l * .66, -w * .72, l, 0); g.bezierCurveTo(l * .66, w * .72, l * .28, w, 0, 0); g.fill(); };
const curl = (g, r, w, turn = 1.55, dir = 1) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const k = i / 40, a = dir * k * turn * TAU, R = r * (1 - k * .86); g[i ? 'lineTo' : 'moveTo'](r - R * cos(a) - r + r * .0, -R * sin(a)); } g.lineWidth = w; g.stroke(); };
const EMBLEM = {
  炎(g) { for (const [a, l, w] of [[0, 1, .30], [-.55, .74, .22], [.55, .74, .22], [-1.05, .46, .15], [1.05, .46, .15]]) { g.save(); g.translate(0, 58); g.rotate(-PI / 2 + a); g.beginPath(); const L = 165 * l, W = 165 * w; g.moveTo(0, 0); g.bezierCurveTo(L * .2, -W * 1.5, L * .55, -W * .9, L, a * 14); g.bezierCurveTo(L * .62, W * .1, L * .5, W * 1.5, 0, 0); g.fill(); g.restore(); } g.beginPath(); g.arc(0, 78, 13, 0, TAU); g.fill(); },
  煙(g) { for (const m of [1, -1]) for (const [x, y, r] of [[0, 34, 70], [16, -36, 50], [8, -92, 30]]) { g.save(); g.scale(m, 1); g.translate(x + r, y); g.rotate(PI); curl(g, r, r * .21, 1.4); g.restore(); } g.save(); g.translate(0, 112); g.rotate(-PI / 2); leaf(g, 90, 14); g.restore(); },
  香(g) { g.beginPath(); g.moveTo(-86, -8); g.bezierCurveTo(-84, 82, -40, 98, 0, 98); g.bezierCurveTo(40, 98, 84, 82, 86, -8); g.fill(); g.globalCompositeOperation = 'destination-out'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.ellipse(i * 30, 36 - abs(i) * 5, 9, 26, 0, 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-over'; for (let i = -1; i <= 1; i++) { g.save(); g.translate(i * 44, -26); g.rotate(-PI / 2 + i * .22); leaf(g, 92 - abs(i) * 22, 15); g.restore(); } g.fillRect(-60, 106, 120, 9); },
  蛾(g) { for (const m of [1, -1]) { g.save(); g.scale(m, 1); g.beginPath(); g.moveTo(6, -18); g.bezierCurveTo(40, -96, 104, -104, 126, -72); g.bezierCurveTo(118, -20, 66, 6, 8, 8); g.fill(); g.beginPath(); g.moveTo(6, 14); g.bezierCurveTo(54, 18, 92, 44, 78, 88); g.bezierCurveTo(48, 96, 16, 66, 5, 28); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(80, -54, 18, 13, -.4, 0, TAU); g.fill(); g.beginPath(); g.ellipse(48, 52, 12, 15, 0, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; g.restore(); } g.beginPath(); g.ellipse(0, 8, 8, 46, 0, 0, TAU); g.fill(); },
  盾(g) { g.beginPath(); g.arc(0, 0, 92, 0, TAU); g.arc(0, 0, 74, 0, TAU, true); g.fill('evenodd'); for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * PI / 4); g.translate(24, 0); leaf(g, 44, 13); g.restore(); } g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.fill(); },
  群(g) { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const x = (i + (j & 1) * .5) * 50, y = j * 43.5; if (hypot(x, y) > 112) continue; g.beginPath(); for (let k = 0; k < 6; k++) g[k ? 'lineTo' : 'moveTo'](x + 20 * cos(k * PI / 3 + PI / 6), y + 20 * sin(k * PI / 3 + PI / 6)); g.closePath(); g.fill(); } },
};
const plates = yobu("覚え:b-hien.js");
/** 透かし彫りの絵。赤 穴(光が通る)、緑 縁の線、青 燃える順番 */
function lidArt(s, name) {
  if (plates.has(name)) return plates.get(name);
  const N = 1024, mk = () => { const c = paper(N, N), k = c.getContext('2d'); k.translate(N / 2, N / 2); k.fillStyle = k.strokeStyle = '#fff'; k.lineCap = k.lineJoin = 'round'; return [c, k]; }, [hole, h] = mk(), [rim, l] = mk(), R = N / 2 - 14;
  const ring = (k, r, w) => { k.lineWidth = w; k.beginPath(); k.arc(0, 0, r, 0, TAU); k.stroke(); }, turn = (k, a, fn) => { k.save(); k.rotate(a); fn(); k.restore(); };
  ring(l, R - 2, 9); ring(l, R - 40, 4); ring(l, R - 170, 6); ring(l, R - 182, 2.5); ring(l, R - 262, 7); ring(l, R - 276, 2.5);
  for (let i = 0; i < 72; i++) turn(h, i / 72 * TAU, () => { h.beginPath(); h.ellipse(R - 21, 0, i % 6 ? 5 : 11, i % 6 ? 5 : 8, 0, 0, TAU); h.fill(); });
  for (let i = 0; i < 16; i++) turn(h, i / 16 * TAU, () => { h.translate(R - 160, 0); for (const [a, L, w] of [[0, 112, 15], [.50, 94, 12], [-.50, 94, 12]]) turn(h, a, () => leaf(h, L, w)); });
  for (let i = 0; i < 16; i++) turn(h, (i + .5) / 16 * TAU, () => { h.translate(R - 50, 0); h.rotate(PI); for (const [a, L, w] of [[0, 78, 11], [.42, 50, 8], [-.42, 50, 8]]) turn(h, a, () => leaf(h, L, w)); h.beginPath(); h.arc(92, 0, 6, 0, TAU); h.fill(); });
  for (let i = 0; i < 16; i++) { turn(l, i / 16 * TAU, () => { l.translate(R - 160, 0); l.lineWidth = 2.2; for (const m of [1, -1]) { l.beginPath(); l.moveTo(0, 0); l.quadraticCurveTo(52, m * 46, 116, m * 70); l.stroke(); } }); }
  for (let i = 0; i < 14; i++) turn(h, i / 14 * TAU, () => { h.translate(R - 222, 0); h.rotate(PI / 2); for (const m of [1, -1]) { h.save(); h.scale(m, 1); h.translate(3, 20); h.rotate(-.35); curl(h, 34, 8.5, 1.35); h.restore(); } h.beginPath(); h.ellipse(0, -24, 4.5, 9, 0, 0, TAU); h.fill(); });
  h.save(); h.scale(1.42, 1.42); EMBLEM[name](h); h.restore();
  const [out, g] = mk(); const A = h.getImageData(0, 0, N, N), L = l.getImageData(0, 0, N, N).data, d = A.data; for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 3]; d[i + 1] = L[i + 3]; d[i + 2] = 0; d[i + 3] = 255; } g.putImageData(A, 0, 0);
  const x = s.texture(out, {mip: true}); plates.set(name, x); return x;
}
const LID = HEAT + `
vec4 fx(vec2 p){
  float r=length(p);if(r>1.)return vec4(0.);
  vec2 q=rot(an)*p,u=q/.80*.5+.5;float R=r/.80,a=atan(q.y,q.x)/6.2832+.5,n=fbm(q*4.2+sd),o=.52*r+.30*fract(a+.25)+.34*n,in_=step(max(abs(q.x),abs(q.y)),.80);
  float go=open-o,on=smoothstep(0.,.05,go),ed=exp(-go*go*900.)*step(0.001,open),ov=(1.-o*.92)-gone*1.12,off=smoothstep(0.,.06,ov+.01),oe=exp(-ov*ov*900.)*step(.001,gone);
  vec4 m=texture(map,u)*in_,b=textureLod(map,u,3.4)*in_,b2=textureLod(map,u,5.6)*in_;vec2 e=vec2(1.6/1024.,0.);
  float gx=texture(map,u+e.xy).r-texture(map,u-e.xy).r+(texture(map,u+e.xy).g-texture(map,u-e.xy).g)*-1.4,gy=texture(map,u+e.yx).r-texture(map,u-e.yx).r+(texture(map,u+e.yx).g-texture(map,u-e.yx).g)*-1.4;
  vec2 ld=rot(an)*normalize(vec2(-.45,.9));float bev=dot(vec2(gx,gy),ld)*in_,disc=smoothstep(.985,.955,R);
  float fl=.72+.56*noise(q*3.4+vec2(sd,t*1.7))+.18*(noise(vec2(t*9.,sd))-.5),core=smoothstep(.55,1.,m.r)*b.r;
  float br=noise(vec2(r*70.,a*9.))*.35+.65;vec3 pl=mix(p3*.55,p2*.42,.35*br+.30*n)*(.62+.5*b2.r*hot)+mix(p2,p1,.35)*max(bev,0.)*.85+mix(p2,p1,.2)*m.g*(.32+.35*hot)*br+heat(.30)*(b.r*.55+b2.r*.5)*hot*.55;
  vec3 li=heat(.30+.62*hot*fl*(.55+.6*core))*(.55+1.05*hot*core+.25*fl);
  vec3 c=mix(pl,li,m.r)+heat(1.)*(ed+oe)*(.22+m.r*1.6+m.g*.9);
  float g=max(0.,b2.r*.9-.12)*hot*(1.-disc);float A=max(disc*(.80*dark),m.r)*on*off;
  return vec4((c*max(disc,0.)*mix(1.,1.,m.r)*A+heat(.42)*exp(-max(R-.96,0.)*max(R-.96,0.)*120.)*(1.-disc)*.34*hot*on*off)*k,A);
}`;
/** 香炉の蓋の透かしを通った光。cell 場所、size 直径(マス)、HIT で灼け、T1 までに外から燃え落ちる */
function lid(s, {cell, size = 1.8, emblem = '炎', T0 = 0, HIT = .5, T1 = HIT + 1, open = .32, pal = PAL.火, k = 1, dark = 1, spin = .35, seed = 1, layer = 'floor', rest = .55, hold = .35}) {
  const pos = typeof cell === 'function' ? cell : cell?.foot && !Array.isArray(cell) ? () => cell.cellAt : () => cell;
  const m = s.decal({cell: pos(0), size: size / .8, layer, frag: LID, u: {map: lidArt(s, emblem), an: 0, open: 0, gone: 0, hot: 0, k, dark, sd: seed * 2.7, ...heatU(pal), p1: PAL.真鍮.core, p2: PAL.真鍮.mid, p3: PAL.真鍮.deep}});
  s.tick(t => { m.on = t > T0 && t < T1; if (!m.on) return; m.move(...pos(t), size / .8 * (1 + .05 * blast(t - HIT, 9))); const u = m.u, q = t - HIT;
    u.an = spin * (t - HIT) * .5; u.open = 1.32 * smooth(seg(t, T0, T0 + open)); u.gone = smooth(seg(t, mix(HIT, T1, hold), T1)); u.hot = q < 0 ? rest * (.8 + .5 * easeIn(seg(t, HIT - .18, HIT))) : rest + (1.25 - rest) * exp(-q * 4); });
  return m;
}
const CHAR = HEAT + `
vec4 fx(vec2 p){
  float r=length(p),n=fbm(p*3.1+sd),m=fbm(p*8.+sd*2.+n),e=r+(n-.5)*.42+(m-.5)*.12,g=go-e;if(g<0.||r>1.)return vec4(0.);
  float c1=ridge(p*4.6+sd+n),v=pow(c1,7.),b=exp(-g*g*260.),ch=smoothstep(0.,.10,g)*smoothstep(1.,.86,r),ash=smoothstep(.55,.8,m)*.5;
  float ht=b*1.0*fr+v*hot*(.6+.6*noise(p*6.+t*.8))*smoothstep(0.,.12,g);
  float wh=(1.-gone*1.3)+(n-.5)*.6;wh=smoothstep(0.,.35,wh);
  vec3 c=heat(ht*.95)*ht*1.5+vec3(.10,.095,.11)*ash*ch*.5;
  return vec4(c*wh*k,ch*(.62+.2*m)*wh*k*dk);
}`;
/** 焦げ。r マス。T から spread 秒で広がり、縁の火は cool 秒で消え、T1 で焦げも薄れる */
function char(s, {cell, r = 1, T = 0, T1 = T + 2, spread = .25, cool = .9, k = 1, dark = .8, seed = 1, pal}) {
  const pos = typeof cell === 'function' ? cell : () => cell, m = s.decal({cell: pos(0), size: r * 2.5, frag: CHAR, u: {go: 0, fr: 1, hot: 1, gone: 0, k, dk: dark, sd: seed * 5.3, ...heatU(pal)}});
  s.tick(t => { m.on = t > T && t < T1; if (!m.on) return; m.move(...pos(t), r * 2.5); const q = t - T; m.u.go = .80 * blast(q, 3 / spread); m.u.fr = exp(-max(0, q - spread) * 2.6 / cool); m.u.hot = 1.2 * exp(-q * 1.9 / cool); m.u.gone = smooth(seg(t, mix(T, T1, .45), T1)); });
  return m;
}
const FLAKE = HEAT + `
vec4 fx(vec2 p){float c=cos(col.y);vec2 q=vec2(p.x,p.y/max(abs(c),.16));float n=fbm(q*2.4+id*50.),r=length(q*vec2(1.,1.5))*1.25+(n-.5)*1.3,b=smoothstep(1.,.80,r);if(b<=0.)return vec4(0.);
  float e=smoothstep(.62,.98,r),h=clamp(col.x*(.62+e*.45)+(n-.5)*.85*col.x,0.,1.05);return vec4((heat(h)*h*2.2+vec3(.20,.20,.235)*(.45+.55*abs(c))*(1.-h))*b*cover*gain,b*cover);}`;
/** 灰。make は t=>({x,y,size,hot,turn,a}) を返す関数を返す */
const flakes = (s, n, seed, make, {layer = 'front', pal} = {}) => s.particles(n, seed * 61 + 7, (r, i) => { const f = make(r, i), a0 = r() * TAU, w = 5 + r() * 9; return t => { const e = f(t); return e && {x: e.x, y: e.y, size: e.size, spin: a0 + (e.turn ?? t * 1.4), color: [clamp(e.hot ?? 0), a0 + t * w, 0], gain: e.k ?? 1, cover: clamp(e.a ?? 1)}; }; }, {frag: FLAKE, layer, u: heatU(pal)});
/** 火の粉。昇りながら蛇行する小さい粒と、光の筋。at は湧く点 t=>[x,y](種 r を受ける) */
const MOTE = HEAT + `vec4 fx(vec2 p){float d=max(0.,1.-length(p)),c=pow(d,3.);return vec4(heat(col.x*(.55+.6*d))*(c*2.4+d*d*.35)*gain,c*.45*clamp(gain*.6,0.,1.)*smoothstep(.15,.5,col.x));}`;
const motes = (s, n, seed, make, {layer = 'front', pal} = {}) => s.particles(n, seed * 53 + 3, (r, i) => { const f = make(r, i); return t => { const e = f(t); return e && {stretch: 1.6, ...e, color: [e.hot ?? .9, 0, 0]}; }; }, {frag: MOTE, layer, u: heatU(pal)});
/** 足元から昇る火の粉をまとめて出す */
function sparksUp(s, {at, n = 60, r: rad = 60, T = 0, dur = .6, h = 220, life = .9, size = 7, seed = 1, layer = 'front', pal, lean = 0}) {
  const A = fnOf(at); return motes(s, n, seed, r => { const t0 = T + dur * r() ** 1.4, l = life * (.45 + .75 * r()), a = r() * TAU, d = rad * sqrt(r()), H = h * (.35 + .85 * r()), z = size * (.35 + r() ** 2.2), f = r() * TAU, w = 10 + 22 * r();
    return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const [x, y] = A(t0); return {x: x + cos(a) * d + lean * j + w * j * (sin(q * 5.2 + f) + .5 * sin(q * 11 + f)), y: y + sin(a) * d * .55 - H * easeOut(j), size: z * (1 - .5 * j) + 1.6, hot: 1.05 - .75 * j, gain: 1.9 * min(1, q * 14) * (1 - j) ** .8 * (.75 + .25 * sin(q * 31 + f))}; }; }, {layer, pal});
}
let wing;
function wingArt(s) { if (wing) return wing; const N = 512, c = paper(N, N), g = c.getContext('2d'); g.translate(10, N / 2); g.scale(3.6, 3.6);
  const up = () => { g.beginPath(); g.moveTo(0, -8); g.bezierCurveTo(30, -58, 92, -66, 128, -52); g.bezierCurveTo(126, -30, 100, -8, 62, 2); g.bezierCurveTo(38, 7, 14, 6, 0, 6); g.closePath(); }, low = () => { g.beginPath(); g.moveTo(0, 4); g.bezierCurveTo(40, 2, 84, 16, 86, 46); g.bezierCurveTo(72, 66, 40, 62, 22, 44); g.bezierCurveTo(8, 30, 2, 18, 0, 10); g.closePath(); };
  for (const [f, a] of [[low, .62], [up, .85]]) { f(); g.fillStyle = `rgba(${Math.round(255 * a)},0,0,1)`; g.fill(); g.strokeStyle = 'rgb(255,190,0)'; g.lineWidth = 2.2; g.stroke(); g.save(); f(); g.clip(); g.strokeStyle = 'rgba(120,0,0,.9)'; g.lineWidth = 1.1; for (let i = 0; i < 15; i++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(150 * cos(-.72 + i * .11), 150 * sin(-.72 + i * .11)); g.stroke(); }
    g.strokeStyle = 'rgb(255,120,0)'; g.lineWidth = 2.4; for (const R of f === up ? [58, 96] : [48, 70]) { g.beginPath(); for (let i = 0; i <= 60; i++) { const a_ = -1 + i / 60 * 2.2, q = R + 5 * sin(i * 1.05); g[i ? 'lineTo' : 'moveTo'](q * cos(a_), q * sin(a_)); } g.stroke(); } g.restore(); }
  for (const [x, y, q] of [[84, -36, 11], [54, 34, 8]]) { g.fillStyle = 'rgb(60,0,0)'; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); g.strokeStyle = 'rgb(255,255,0)'; g.lineWidth = 2.6; g.stroke(); g.fillStyle = 'rgb(255,230,0)'; g.beginPath(); g.arc(x + 2, y - 2, q * .36, 0, TAU); g.fill(); }
  return wing = s.texture(c, {mip: true}); }
const MOTH = `vec4 fx(vec2 p){float y=abs(p.y),f=max(col.x,.10);vec2 q=vec2(y/f,-p.x);vec4 m=q.x<1.?texture(map,vec2(q.x*.94+.02,.5+q.y*.5)):vec4(0.);
  float b=smoothstep(.055,.02,length(vec2((p.x)*.17,p.y))*1.)*step(abs(p.x),.42),sh=.62+.55*f;vec3 c=mix(w3,w2,m.r*.9)*m.a*sh+w1*m.g*m.a*1.25+w1*b*.8;float a=max(m.a*.80,b);float gl=exp(-dot(p,p)*5.)*.16;return vec4((c*1.05+w2*gl)*gain,a*cover);}`;
const moths = (s, n, seed, make, {layer = 'front', pal = PAL.蛾} = {}) => s.particles(n, seed * 71 + 9, (r, i) => { const f = make(r, i), ph = r() * TAU, w = 34 + r() * 12; return t => { const e = f(t); return e && {x: e.x, y: e.y, size: e.size, spin: e.spin ?? -PI / 2, color: [.18 + .82 * abs(sin(t * w * .5 + ph)), 0, 0], gain: e.gain ?? 1, cover: e.a ?? 1}; }; }, {frag: MOTH, layer, u: {map: wingArt(s), w1: pal.core, w2: pal.mid, w3: pal.deep}});
/** 居る敵の駒 */
const foesOf = s => ['C', 'D', 'E', 'F'].map(n => s.actor[n]).filter(a => a && foe(a.name) !== null);
/** 尾を引く光の筋。draw([{p, w, c: s => [熱さ, 濃さ, 0, 0]}])。p は尾から頭へ */
const TRAIL = HEAT + `vec4 fx(vec2 p){float n=fbm(vec2(p.x*7.-t*5.,p.y*1.4+sd)),e=1.-abs(p.y)-(n-.35)*1.1*(1.-p.x*.7),b=smoothstep(0.,.45,e)*col.g,c=pow(max(e,0.),2.5);float h=clamp(col.r*(.35+.8*c),0.,1.1);return vec4(heat(h)*(.3+1.2*h)*b,b*.55*h);}`;
const trail = (s, {layer = 'front', pal, max: mx = 600, seed = 1} = {}) => s.ribbon({max: mx, frag: TRAIL, layer, u: {sd: seed * 4.1, ...heatU(pal)}});
/** 床を走る火。go まで広がり(マス)、hole から内側は燃え尽きて、割れ目だけ赤い */
const FLOOR = HEAT + `
vec4 fx(vec2 p){
  float l=length(p),r=l*R0;if(l>1.)return vec4(0.);vec2 d=p/max(l,.001),P=p*R0;
  float n=fbm(P*1.15+sd-d*t*.55),m=fbm(P*3.1+n*2.6+sd*2.-d*t*1.5),k=ridge(P*1.55+n*1.7+sd-d*t*.75),k2=ridge(P*4.2+m*1.2-d*t*1.1);
  float g=go-(r+(n-.5)*.95+(m-.5)*.30),in_=smoothstep(0.,.10,g),fr=exp(-max(g,0.)*5.5)*in_,bo=smoothstep(-.05,.75,r+(n-.5)*1.3-hole);
  float ar=max(0.,.5+.5*cos(na*(atan(-p.y,p.x)+tw*r-sp)+(n-.5)*nk));bo*=mix(1.,.05+1.30*pow(ar,2.2),arm);float H=in_*(bo*(.16+.62*pow(k,3.)+.30*pow(k2,4.)+.34*(m-.35))+(1.-bo)*pow(k,9.)*.62*em)+fr*.62*fk;
  float ch=in_*(1.-out_)*smoothstep(1.,.8,l);H*=1.-out_*.9;H*=smoothstep(1.,.86,l);
  return vec4(heat(H)*(.10+1.35*H)*in_*k0,clamp(ch*(.52+.25*m)*mix(1.,smoothstep(.12,.80,ar*.62+(m-.35)*1.1+(k-.5)*.5),arm*.92)+H*.4,0.,.9)*k0);
}`;
const floorFire = (s, {cell, R, seed = 1, pal}) => s.decal({cell, size: R * 2, frag: FLOOR, u: {R0: R, go: 0, hole: -2, fk: 1, em: 1, out_: 0, k0: 1, arm: 0, sp: 0, na: 3, tw: 1.15, nk: 3.2, sd: seed * 3.3, ...heatU(pal)}});
/** 熱のゆがみ */
const haze = (s, {size = 200}) => s.warp({size, frag: `vec4 fx(vec2 p){float w=smoothstep(1.,.2,length(p));return vec4((noise(vec2(p.x*5.,p.y*4.-t*4.))-.5)*k*w,(noise(vec2(p.x*4.+7.,p.y*5.-t*5.))-.5)*k*w,0.,0.);}`, u: {k: 0}});
/** 奥(駒の後ろ)と手前(駒の前)に分かれて流れる火の帯。lines: {p:[[x,y,手前か]], w: k=>px, c: k=>[熱さ,濃さ]} */
function fireBands(s, {seed = 1, pal, max: mx = 1800} = {}) {
  const b = trail(s, {layer: 'floor', seed, pal, max: mx}), f = trail(s, {seed: seed + 1, pal, max: mx});
  return lines => { const B = [], F = []; for (const {p, w, c} of lines) { const n = p.length - 1; let i = 0; while (i < n) { const side = !!p[i][2]; let j = i + 1; while (j < n && !!p[j][2] === side) j++; const a = i / n, z = j / n; (side ? F : B).push({p: p.slice(i, j + 1), uv: [a, z], w: k => w(mix(a, z, k)), c: k => { const [h, o] = c(mix(a, z, k)); return [h, o, 0, 0]; }}); i = j; } } b.draw(B); f.draw(F); };
}

return { fnOf, HEAT, heatU, flames, burning, puffs, veil, riseWay, lid, char, flakes, motes, sparksUp, moths, foesOf, trail, floorFire, haze, fireBands };
};
