// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_術」から作った。ここは直さない
export default (yobu) => {
const {foe, away, ground, cellPx, clamp, seg, mix, smooth, easeOut, blast} = yobu("舞台");
const {PAL} = yobu("色");
const 火 = yobu("部品_火煙");
const {sin, cos, PI, exp, max, min, abs, sqrt, hypot} = Math, TAU = PI * 2;
/** 味方を狙う技の相手。アプリでは C に入って来る。見本の盤では味方B */
const ally = s => foe('C') === undefined ? s.actor.B : s.actor.C;
/** 地点を狙う技の、敵の置き場。渡されていれば本当のマス、いなければ見本のマス */
const crowd = (s, def) => { away(); for (const n of ['C', 'D']) s.actor[n].cell(...(foe(n) ?? def[n])); };
const palU = p => ({s1: p.core, s2: p.mid, s3: p.deep});
function stream(s, {P, Q, T0, T1, n = 50, size = 50, life = .5, op = .5, light, hot = 2, shine = 2.6, seed = 1, arc = 0, wide = 26, rise = 30, layer = 'front', pal}) {
  const dx = Q[0] - P[0], dy = Q[1] - P[1], L = hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  return 火.puffs(s, n, seed, (r, i) => { const k = (i + r()) / n, t0 = mix(T0, T1, k), l = life * (.7 + .7 * r()), z = size * (.7 + .7 * r()), o = (r() - .5) * wide, up = arc * 4 * k * (1 - k); return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const x = P[0] + dx * k, y = P[1] + dy * k - up;
    return {x: x + ux * 28 * easeOut(j) - uy * o, y: y + ux * o - rise * j * j, size: z * (.5 + 1.0 * easeOut(j)), life: (1 - j) ** .8, lit: [x + ux * 70, y], shine: shine * exp(-q * 7), hot: hot * exp(-q * 9)}; }; }, {op, light, layer, pal});
}
const around = (s, n, seed, make, opt = {}) => ['floor', 'front'].map((layer, k) => 火.puffs(s, n, seed, (r, i) => { const f = make(r, i); return t => { const e = f(t); return e && +!!e.front === k ? e : null; }; }, {...opt, layer}));
const POOL = `
vec4 fx(vec2 p){float r=length(p);if(r>1.)return vec4(0.);float n=fbm(p*2.6+vec2(sd,t*.5)),m=fbm(p*6.+n*2.+vec2(0.,-t*.7)),e=r+(n-.5)*.45,b=smoothstep(.95,.05,e),c=pow(ridge(p*3.1+n*1.6+vec2(sd,-t*.25)),5.);
  float g=(r+(n-.5)*.16-rg),w=exp(-g*g*90.)*rk*(.5+m);b*=smoothstep(1.,.8,r);float h=clamp(b*b*.7+c*b*.7+w,0.,1.2);
  return vec4((mix(s3,s2,smoothstep(0.,.55,h))*(.35+h)+s1*smoothstep(.62,1.15,h)*.8)*(b*(.55+.7*m)+w)*k,clamp(b*b*dark+w*.3,0.,.7)*min(k,1.));}`;
/** cell は [u,v] か、それを返す関数。R 半径(マス) */
const pool = (s, {cell, R = 1, pal = PAL.火, dark = .3, seed = 1}) => { const at = typeof cell === 'function' ? cell : () => cell, m = s.decal({cell: at(), size: R * 2, frag: POOL, u: {k: 0, rg: -1, rk: 0, dark, sd: seed * 3.1, ...palU(pal)}});
  return {u: m.u, set(k, rg = -1, rk = 0, size = R * 2) { m.on = k > .002 || rk > .002; if (m.on) { m.move(...at(), size); m.u.k = max(k, rk > .002 ? .15 : 0); m.u.rg = rg; m.u.rk = rk; } }}; };
const LIQ = `
vec3 wet(float z,float h,float f,vec2 j){vec3 N=normalize(vec3(j.x,z+j.y,h+.12));float d=max(dot(N,normalize(vec3(-.25,.62,.62))),0.),sp=pow(max(dot(N,normalize(vec3(-.10,.55,.83))),0.),70.)*smoothstep(.42,.62,f),r=pow(1.-h,2.4);return mix(s3,s2,clamp(-.10+1.0*d*d*d+(f-.35)*.9,0.,1.))*(.45+.8*d)+s2*r*.18+s1*sp*1.1;}
`;
const liquid = (s, {pal = PAL.血, layer = 'front', max: mx = 900, seed = 1, flow = 5, blend} = {}) => s.ribbon({max: mx, layer, blend, u: {...palU(pal), sd: seed * 4.7, flow}, frag: LIQ + `
vec4 fx(vec2 p){float x=p.x*col.b,n=noise(vec2(x*7.-t*flow,sd*3.)),m=noise(vec2(x*19.-t*flow*2.2,sd)),e0=fbm(vec2(x*26.-t*flow*1.8,p.y*2.6+sd*2.)),R=.40+.46*n+.16*m,z=p.y/R+(e0-.5)*.55;if(abs(z)>=1.)return vec4(0.);
  float h=sqrt(1.-z*z),f=fbm(vec2(x*9.-t*flow*1.5,p.y*1.4+sd)),a=smoothstep(0.,.22,h)*col.g;return vec4(wet(z,h,f,vec2((m-n)*.7,(f-.5)*1.1))*(.75+col.r)*a,a*.94);}`});
const drops = (s, n, seed, make, {pal = PAL.血, layer = 'front'} = {}) => s.particles(n, seed * 43 + 1, (r, i) => { const f = make(r, i); return t => { const e = f(t); return e && {stretch: 1.4, ...e, color: [e.lit ?? .2, 0, 0], gain: 1, cover: e.a ?? 1}; }; }, {layer, u: palU(pal), frag: LIQ + `
vec4 fx(vec2 p){float n=noise(p*1.6+id*40.+t*2.),r=length(p)*(1.02+.34*(n-.5));if(r>=1.)return vec4(0.);float h=sqrt(1.-r*r),a=smoothstep(0.,.3,h)*cover;return vec4(wet(p.y,h,n*.6,vec2(p.x,(n-.5)*.5))*(.8+col.x)*a,a*.95);}`});
const GRID = `
float ln(vec2 g,float w){vec2 f=abs(fract(g-.5)-.5),e=fwidth(g)*1.2+w;vec2 l=smoothstep(e,e*.25,f);return max(l.x,l.y);}
float gl(vec2 g){vec2 f=abs(fract(g-.5)-.5);return exp(-min(f.x,f.y)*13.);}
vec2 bend(vec2 P,float k){float d=length(P);return rot(tw*exp(-d*d*1.1)*k)*P*(1.+amt*k*exp(-d*d*1.15));}
vec4 fx(vec2 p){float l=length(p);if(l>1.)return vec4(0.);vec2 P=p*R0;float n=fbm(P*1.4+vec2(sd,t*.4)),m=fbm(P*3.4+n*2.4-vec2(t*.5,0.)),d=length(P);P+=(vec2(n,m)-.5)*.10*min(abs(amt)+.2,1.);
  vec2 a=bend(P,1.),b=bend(P,.90),c=bend(P,1.10),q=vec2(cc.x,-cc.y);float e=smoothstep(1.,.35,l+(n-.5)*.3),A=ln(q+a,.014),B=ln(q+b,.010),C=ln(q+c,.010),G=gl(q+a);
  float core=exp(-d*d*2.2/(sz*sz)),w=d-rg,wv=exp(-w*w*16.)*rk;float st=pow(ridge(P*2.4+n*2.+sd),8.);
  vec3 o=s1*A*1.15+s2*(B*.8+G*.36)+b1*C*.85+mix(s3,s2,m)*core*(.55+1.1*m)*in_+s1*st*core*in_*.9+(s2*.9+s1*A*1.6+b1*C)*wv*(.5+m);
  float f=e*k;return vec4(o*f,clamp((core*.55*in_+.18*e+A*.4)*k,0.,.8)*e);}`;
const warpGrid = (s, {cell, R = 2, pal = PAL.藍, edge = PAL.真鍮.mid, seed = 1}) => { const at = typeof cell === 'function' ? cell : () => cell, m = s.decal({cell: at(), size: R * 2, div: 32, frag: GRID, u: {R0: R, cc: at(), k: 0, amt: 0, tw: 0, sz: 1, in_: 1, rg: -1, rk: 0, sd: seed * 2.9, b1: edge, ...palU(pal)}});
  return {u: m.u, set(k, o = {}) { m.on = k > .002; if (m.on) { m.move(...at(), R * 2); m.u.cc = at(); m.u.k = k; for (const n in o) m.u[n] = o[n]; } }}; };
const WALL = `
vec4 fx(vec2 p){vec2 q=p*hf+vec2(0.,oy);float X=q.x/ra*(1.02+.10*(noise(vec2(q.y/ht*2.6-t*.9,sg*3.+sd))-.3)*clamp(q.y/ht,0.,1.));if(abs(X)>=1.)return vec4(0.);float c=sqrt(1.-X*X),yb=sg*rb*c,v=(q.y-yb)/ht;if(v<-.02||v>1.3)return vec4(0.);
  float an=asin(X)/6.2832,s=fract(sg<0.?an+.25+sp:.75-an+sp),I=floor(s*nn),f=fract(s*nn),o=clamp(go*(nn*.5+2.)-min(I,nn-1.-I),0.,2.)*.5;if(o<=0.)return vec4(0.);
  float A=s*6.2832,n=fbm(vec2(A*2.2+sd,v*1.3-t*.55)),st=ridge(vec2(A*4.6+n*1.1,v*.55-t*.35+sd)),fi=noise(vec2(A*26.,v*2.-t*1.5)),top=o*(.80+.30*n)*(1.-.10*pow(abs(f*2.-1.),3.));
  float g=top-v;if(g<0.)return vec4(0.);float e=exp(-g*g*170.)*(1.2-.75*full),b=smoothstep(0.,.05,g)*pow(clamp(1.-v/max(top,.01),0.,1.),.55),ba=exp(-max(v,0.)*9.),se=exp(-pow(min(f,1.-f)*13.,2.))*(1.-.72*full),th=.26/(c+.13);
  float y=v-pu*1.35,pp=exp(-y*y*55.)*pk,H=b*(.035+.95*pow(st,5.)+.30*fi*pow(st,2.))*(.45+th)+e*.95+ba*(.25+.55*st)+se*b*.42+pp*b*(.55+st)+b*pow(abs(X),9.)*.40*(.3+st);H*=smoothstep(1.,.90,abs(X));
  float wh=smoothstep(0.,.3,(1.-gone*1.35)+(n-.5)*.6);
  vec3 c0=mix(s3*1.2,mix(vec3(1.,.42,.08),s2,clamp(v*1.6,0.,1.)),smoothstep(.0,.55,H))*(.12+1.05*H)+s1*smoothstep(.70,1.35,H)*.9;return vec4(c0*b*k*wh,clamp(H*.50*b+.05*b,0.,.66)*k*wh);}`;
/** cell 立つマス、r 半径(マス)、h 高さpx、n 幕の数。set({go, k, full, pu, pk, gone, r, h, sp}) */
function wall(s, {cell, r = .72, h = 190, n = 8, pal = PAL.真鍮, seed = 1, k = 1}) {
  const at = typeof cell === 'function' ? cell : () => cell, mk = (sg, layer) => s.quad({size: 10, layer, frag: WALL, u: {hf: [1, 1], oy: 0, ra: 1, rb: 1, ht: 1, sg, nn: n, go: 0, k: 0, full: 0, pu: -1, pk: 0, gone: 0, sp: 0, sd: seed * 6.1, ...palU(pal)}}), B = mk(1, 'floor'), F = mk(-1, 'front');
  return {set(o) { const on = (o.go ?? 0) > 0 && (o.gone ?? 0) < 1; B.on = F.on = on; if (!on) return; const [u, v] = at(), R = o.r ?? r, H = o.h ?? h, [x, y] = ground(u, v), a = cellPx(u, v) * R, b = abs(ground(u, v + .5)[1] - ground(u, v - .5)[1]) * R, top = H * 1.35 + b, lo = -b - 6, hh = (top - lo) / 2, cy = (top + lo) / 2;
    for (const m of [B, F]) { m.set(x, y - cy, a * 2.04, hh * 2); const U = m.u; U.hf = [a * 1.02, hh]; U.oy = cy; U.ra = a; U.rb = b; U.ht = H; U.go = o.go; U.k = (o.k ?? k) * (m === F ? .80 : 1); U.full = o.full ?? 0; U.pu = o.pu ?? -1; U.pk = o.pk ?? 0; U.gone = o.gone ?? 0; U.sp = o.sp ?? -.25; } }};
}

return { ally, crowd, palU, stream, around, pool, liquid, drops, warpGrid, wall };
};
