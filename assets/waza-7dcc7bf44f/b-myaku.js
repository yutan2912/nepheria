// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_脈」から作った。ここは直さない
export default (yobu) => {
const {ground, rng, cellPx, mix} = yobu("舞台");
const {RAMP, palU} = yobu("部品_流");
const {sin, cos, PI, hypot, min, max, abs, ceil} = Math, TAU = PI * 2;
/** 枝分かれした道。[{p: [[du, dv]…], S: [中心からの道のり…]}] */
function growVeins(seed, {n = 7, reach = 2.1, r0 = .30, wander = 1.5, step = .075} = {}) {
  const r = rng(seed * 733 + 5), out = [];
  const grow = (u, v, a, L, S0, lv) => { const p = [[u, v]], S = [S0], f = r() * TAU, w = 2.2 + 2 * r(), m = ceil(L / step), kids = []; let h = a;
    for (let i = 1; i <= m; i++) { const q = i / m; h += (sin(q * w * TAU * .55 + f) * wander + (r() - .5) * 2.6) * step; const k = lv ? .2 : .55; h += sin(a - h) * k * step * 2; u += cos(h) * step; v += sin(h) * step; p.push([u, v]); S.push(S0 + i * step);
      if (lv < 2 && i > 3 && i < m - 3 && r() < (lv ? .09 : .17)) kids.push([u, v, h + (r() < .5 ? -1 : 1) * (.55 + .45 * r()), L * (1 - q) * (.55 + .5 * r()) + .12, S0 + i * step]); }
    out.push({p, S, lv, z: r()}); for (const [a_, b_, c_, d_, e_] of kids) grow(a_, b_, c_, d_, e_, lv + 1); };
  for (let i = 0; i < n; i++) { const a = (i + .5 + (r() - .5) * .5) / n * TAU; grow(cos(a) * r0, sin(a) * r0, a, reach * (.66 + .42 * r()), r0, 0); }
  return out;
}
const VEIN = RAMP.replace('vec3 ramp', 'vec3 rampA') + `vec3 rampB(float h){h=clamp(h,0.,1.2);return mix(mix(b3*.6,b2*1.05,smoothstep(0.,.45,h)),b1*1.25,smoothstep(.55,1.1,h));}
float beat(float X,float s){return s<0.?0.:exp(-max(X-s,0.)*7.5)*exp(-max(s-X,0.)*20.);}
vec4 fx(vec2 p){float X=col.r,y=p.y;if(X>gr)return vec4(0.);
  float n=noise(vec2(X*6.-t*.8,col.b*31.)),on=smoothstep(gr,gr-.22,X)*smoothstep(ct,ct-.35,X)*smoothstep(hole-.35,hole+.25,X+(n-.5)*.5)*col.g,tip=exp(-abs(gr-X)*9.)*edge;
  float b=min(beat(X,pa.x)+beat(X,pa.y)+beat(X,pa.z)+beat(X,pb.x)+beat(X,pb.y)+beat(X,pb.z),1.3),o=out_.y*exp(-max(out_.x-X,0.)*3.2)*exp(-max(X-out_.x,0.)*12.);
  if(halo>.5){float g=exp(-y*y*3.6)*smoothstep(1.,.55,abs(y))*(.45+1.1*noise(vec2(X*3.+col.b*9.,y*1.6+col.b*17.)));return vec4((s2*(.10*base+.34*o)+s3*.20*base+b2*b*.34)*g*on*k,g*on*k*.05);}
  float w=exp(-y*y*26.)*(.5+.8*n),g=exp(-y*y*4.5)*smoothstep(1.,.75,abs(y)),h=(w*.62+g*.20)*base+tip*w*.8+o*(w*1.5+g*.7),hb=b*(w*1.5+g*.7);
  return vec4((rampA(h)*h*1.5+rampB(hb)*hb*2.)*on*k,clamp((h*.35+hb*.3),0.,.6)*on*min(k,1.));}`;
/** 脈。S0 は、床の脈が始まる所の道のり。body を渡すと、0〜S0 の分が駒の体を昇って胸で合わさる */
function veins(s, {cell, body = null, pal, pulse, seed = 1, n = 7, reach = 2.1, r0 = .30, wide = 1, layer = 'floor', wander = 1.5, base = 1, halo = 1, climb = 7}) {
  const at = typeof cell === 'function' ? cell : () => cell, all = growVeins(seed, {n, reach, r0, wander}), S0 = body ? .62 : 0; for (const v of all) v.S = v.S.map(x => x - r0 + S0);
  const far = max(...all.map(v => v.S.at(-1))), u = () => ({k: 0, hole: -1, gr: 0, ct: 9, edge: 1, base, halo: 0, out_: [-9, 0], pa: [-1, -1, -1], pb: [-1, -1, -1], ...palU(pal), b1: pulse.core, b2: pulse.mid, b3: pulse.deep}), mk = (layer, h = 0, mx = 9000) => { const m = s.ribbon({max: mx, frag: VEIN, layer, u: u()}); m.u.halo = h; return m; };
  const H = halo ? mk(layer, 1) : null, m = mk(layer), b = body ? mk('front', 0, 600) : null, ms = [H, m, b].filter(Boolean), R = rng(seed * 91 + 7), arms = Array.from({length: climb}, (_, i) => { const a = PI * (.06 + .88 * (i + .5) / climb) + (R() - .5) * .2; return {a, f: R() * TAU, z: R(), h: .8 + .4 * R()}; }); let key = '';
  return {far, all, S0, set(k, {grow = far, cut = far + .5, edge = 1, out = [-9, 0], hole = -1} = {}, pos = []) { const on = k > .003; for (const x of ms) x.mesh.visible = on; if (!on) return;
    const [U, V] = at(), K = U + ',' + V; if (K !== key) { key = K; const z = cellPx(U, V) / 97.4, L = all.map(v => ({v, p: v.p.map(([a, b]) => ground(U + a, V + b))})), c = v => q => [mix(v.S[0], v.S.at(-1), q), min(1, (1 - q) * 6 + .15) * (v.lv ? .85 : 1), v.z, 1];
      m.draw(L.map(({v, p}) => ({p, w: q => max(5.5, (20 - 5 * v.lv) * wide * (1 - .62 * mix(v.S[0], v.S.at(-1), q) / far)) * z, c: c(v)}))); H?.draw(L.map(({v, p}) => ({p: p.filter((_, i) => i % 3 === 0 || i === p.length - 1), w: q => (v.lv ? 58 : 84) * halo * z * (1 - .45 * q), c: c(v)}))); }
    if (b) { const [x, y] = body(), N = 16; b.draw(arms.map(o => ({p: Array.from({length: N + 1}, (_, i) => { const q = i / N, e = q * q * (3 - 2 * q); return [x + cos(o.a) * 46 * (1 - e * .96) + 7 * sin(q * 5 + o.f) * (1 - q) * q * 2, y + 51 + sin(o.a) * 15 * (1 - e) - 51 * (q ** .85)]; }), w: q => 15 * (1 - .45 * q), c: q => [S0 * (1 - q), .9, o.z, 1]}))); }
    for (const x of ms) { x.mesh.visible = true; const P = [0, 1, 2, 3, 4, 5].map(i => pos[i] ?? -1); x.u.k = k; x.u.gr = grow; x.u.ct = cut; x.u.edge = edge; x.u.out_ = out; x.u.hole = hole; x.u.pa = P.slice(0, 3); x.u.pb = P.slice(3); } if (b) b.u.base = base * .35; }};
}
const RISE = RAMP + `
vec4 fx(vec2 p){float x=p.x,Y=p.y*.5+.5;if(abs(x)>=1.)return vec4(0.);float z=sqrt(1.-x*x),a=asin(x)*1.27;
  float n=noise(vec2(a*3.+sd,Y*1.1-t*1.9)),m=noise(vec2(a*8.5+sd*2.+(n-.5)*1.2,Y*1.5-t*3.1)),l=noise(vec2(a*21.+sd*3.+(n-.5)*2.,Y*2.-t*4.4));
  float f=smoothstep(.30,.95,n)*.42+pow(smoothstep(.40,.96,m),2.)*.95+pow(smoothstep(.46,1.,l),3.)*1.15;
  float tp=go*(.55+.62*n),o=smoothstep(tp,tp-.34,Y)*smoothstep(hole-.05,hole+.22,Y+(m-.5)*.25),foot=exp(-Y*Y*40.)*.5;
  float H=(f*(.55+.75*(1.-z))+foot*n)*o*smoothstep(1.,.90,abs(x))*smoothstep(1.,.86,Y);
  return vec4(ramp(H*1.1)*H*1.55*k,clamp(H*.35*k,0.,.6));}`;
/** at は足元(px)を返す関数。w 幅の半分px、h 高さpx */
function rise(s, {at, w = 74, h = 210, pal, seed = 1, front = .75}) {
  const mk = (layer, i) => s.quad({size: 10, layer, frag: RISE, u: {k: 0, go: 0, hole: -1, sd: seed * 3.1 + i * 5.7, ...palU(pal)}}), B = mk('floor', 0), F = mk('front', 1);
  return {set(k, go = 1, hole = -1) { for (const [o, q, dy] of [[B, 1, -14], [F, front, 10]]) { o.on = k > .003; if (!o.on) continue; const [x, y] = at(); o.set(x, y + dy - h / 2, w * 2, h); o.u.k = k * q; o.u.go = go; o.u.hole = hole; } }};
}
/** 体を包む光。輪郭の無い、ゆっくり昇るむら。quad に使う(s1 芯、s2 内、s3 外) */
const AURA = `vec4 fx(vec2 p){float l=length(p*vec2(1.15,1.));if(l>1.)return vec4(0.);float n=fbm(vec2(p.x*2.2,p.y*1.6-t*.9)),m=fbm(vec2(p.x*5.+n*2.,p.y*3.4-t*1.7));float b=smoothstep(1.,.15,l+(n-.5)*.55);b*=b*(.45+.9*m);return vec4((mix(s3,s2,smoothstep(.15,.7,b))*b*1.1+s1*smoothstep(.55,1.1,b)*.5)*k,b*.10*k);}`;

return { growVeins, veins, rise, AURA };
};
