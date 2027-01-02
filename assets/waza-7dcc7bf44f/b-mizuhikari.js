// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_水光」から作った。ここは直さない
export default (yobu) => {
const {ground, rng, cellPx} = yobu("舞台");
const {RAMP, palU} = yobu("部品_流");
const {hypot, sin, PI, min, max} = Math;
const CAU = RAMP + `
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float web(vec2 p,float q){vec2 i=floor(p),f=p-i;float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),r=g+.5+.40*sin(q+6.2831*h2(i+g))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else b=min(b,d);}return sqrt(b)-sqrt(a);}
vec4 fx(vec2 p){vec2 q=p*R0;float l=length(q);if(l>R0)return vec4(0.);float a=atan(q.y,q.x);
  vec2 wq=q/(1.+.20*rr)+.30*vec2(noise(q*1.6+sd),noise(q*1.6+9.+sd))-.15;
  float c1=exp(-web(wq*1.7+sd,t*1.5)*8.5),c2=exp(-web(wq*3.1+sd*2.+3.,1.-t*1.9)*7.),net=c1*.50+c2*.22+1.45*c1*c2;
  float e=rr*(.90+.20*noise(vec2(cos(a),sin(a))*1.6+sd)),ins=smoothstep(e,e*.30,l),fr=exp(-pow((l-e)/(.09+.09*rr),2.))*rg;
  float H=(net*ins*1.15+ins*ins*fl+fr*(.22+1.2*net)+exp(-l*l*3.4)*core)*hot*smoothstep(R0,R0*.84,l);
  return vec4(ramp(H*.9)*(.05+1.05*H)*k,clamp(H*dark,0.,.6)*k);}`;
const caustic = (s, {cell, R = 3, pal, seed = 1, layer = 'floor', dark = .30}) => { const m = s.decal({cell, size: R * 2, layer, frag: CAU, u: {R0: R, k: 0, rr: 1, rg: 0, hot: 1, core: 0, fl: .16, dark, sd: seed * 2.3, ...palU(pal)}}); return {set(k, {r = 1, rg = 0, hot = 1, core = 0, fl = .16} = {}) { m.on = k > .003; if (!m.on) return; const u = m.u; u.k = k; u.rr = r; u.rg = rg; u.hot = hot; u.core = core; u.fl = fl; }}; };
const COL = RAMP + `
vec4 fx(vec2 p){float x=p.x/.94;if(abs(x)>=1.)return vec4(0.);float cx=sqrt(1.-x*x),g=asin(x),ft=-1.+ry+bk*cx*ry,Y=(p.y-ft)/(1.-ft);if(Y<0.)return vec4(0.);
  float r1=noise(vec2(g*2.4+sd,t*.8)),r2=noise(vec2(g*6.5+sd*2.+t*.35,Y*.7-t*.7)),r3=noise(vec2(g*17.-t*.5+sd*3.,Y*1.5-t*1.9)),r4=noise(vec2(g*39.+sd,Y*2.-t*2.9));
  float ry_=.07+.62*r1*r1+1.25*pow(r2,2.8)+1.0*pow(r3,3.4)+.7*pow(r4,4.),tp=go*(.70+.46*r2);
  float v=smoothstep(tp,tp*.18,Y)*(.24+.76*exp(-Y*2.4))*smoothstep(0.,.10,Y)*smoothstep(1.,.66,Y)*smoothstep(up*1.3-.3,up*1.3,Y),e=smoothstep(1.,.45,abs(x)),H=(ry_*1.45+exp(-Y*7.)*.22)*v*e*heat;
  return vec4(ramp(H*.85)*(.05+1.05*H)*k,clamp(H*dark,0.,.6)*k);}`;
const column = (s, {cell, pal, seed = 1, hw = 80, h = 420, dark = .22, front = .32}) => { const c = ground(...cell), ax = ground(cell[0] + .5, cell[1]), ay = ground(cell[0], cell[1] + .5), K = cellPx(...cell) / 97.4, sq = hypot(ax[1] - c[1], ay[1] - c[1]) / hypot(ax[0] - c[0], ay[0] - c[0]), L = [['floor', 1, 1], ['front', -1, front]].map(([layer, bk, a], i) => ({a, m: s.quad({size: 10, layer, frag: COL, u: {k: 0, bk, ry: .1, go: 0, up: 0, heat: 1, dark, sd: seed * 2.9 + i * 5, ...palU(pal)}})}));
  return {set(k, {go = 1, up = 0, heat = 1, w = 1} = {}) { const W = hw * w * K, Ry = W * sq, T = h * K + 2 * Ry; L.forEach(({a, m}) => { m.on = k > .003 && go > .01 && up < .995; if (!m.on) return; m.set(c[0], c[1] + Ry - T / 2, W * 2 / .94, T); const u = m.u; u.k = k * a; u.go = go; u.up = up; u.heat = heat; u.ry = Ry * 2 / T; }); }}; };
const STR = RAMP + `vec4 fx(vec2 p){float x=p.x,c=exp(-p.y*p.y*22.)*.95+exp(-p.y*p.y*4.2)*.42*smoothstep(1.,.6,abs(p.y)),e=pow(x,1.5)*smoothstep(1.,.80,x),n=.62+.65*noise(vec2(x*9.-t*16.+col.a*31.,col.a*17.)),H=c*e*n*col.r;return vec4(ramp(H*.9)*(.05+1.05*H)*col.g,clamp(H*.35,0.,.6)*col.g);}`;
const stream = (s, {pal, seed = 1, n = 9, layer = 'front'}) => { const m = s.ribbon({max: n * 44, frag: STR, layer, u: palU(pal)}), R = rng(seed * 13), q = Array.from({length: n}, (_, i) => ({o: n > 1 ? (i / (n - 1) - .5) * 2 * (.6 + .4 * R()) : 0, f: R() * 6.28, w: 16 + 54 * R() ** 1.7, d: R() * .34, c: .6 + .9 * R(), h: .8 + .5 * R()}));
  return {draw(t, o) { if (!o || o.k < .004) return m.draw([]); const {a, b, go, tl = 0, w = 40, k = 1, heat = 1} = o, l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; m.draw(q.map(z => { const H = min(1, max(0, go * 1.34 - z.d)), T = min(H, max(0, tl * 1.34 - z.d)); if (H - T < .012) return null; return {p: Array.from({length: 19}, (_, i) => { const j = T + (H - T) * i / 18, e = sin(PI * min(1, j * .94 + .03)) ** .8 * (1 - .3 * j), y = (z.o + .12 * sin(j * 5 * z.c + z.f - t * 8)) * w * e; return [a[0] + (b[0] - a[0]) * j + nx * y, a[1] + (b[1] - a[1]) * j + ny * y]; }), w: z.w, c: [heat * z.h, k, 0, z.f]}; }).filter(Boolean)); }}; };

return { caustic, column, stream };
};
