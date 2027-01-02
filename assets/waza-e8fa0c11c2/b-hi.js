// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_灯」から作った。ここは直さない
export default (yobu) => {
const {mix, smooth, seg} = yobu("舞台");
const {RAMP, palU, band} = yobu("部品_流");
const {sin, cos, min} = Math;
const LAMP = RAMP + `vec4 fx(vec2 p){float r=length(p);if(r>1.)return vec4(0.);float c=exp(-r*r*70.),m=exp(-r*r*14.),h=pow(1.-r,2.6),H=(c*1.6+m*.55+h*.16)*col.x;return vec4(ramp(H)*(.15+H)*gain*smoothstep(0.,.05,H),clamp(c*.6*gain,0.,.6));}`;
const lamps = (s, n, seed, make, {layer = 'front', pal} = {}) => s.particles(n, seed * 47 + 11, (r, i) => { const f = make(r, i); return t => { const e = f(t); return e && {stretch: 1, ...e, color: [e.hot ?? 1, 0, 0]}; }; }, {frag: LAMP, layer, u: palU(pal)});
const SPLASH = RAMP + `vec4 fx(vec2 p){p.y*=1.95;float r=length(p);if(r>1.)return vec4(0.);float m=exp(-r*r*7.5),h=pow(1.-r,2.2),H=(m*.85+h*.28)*col.x*smoothstep(1.,.7,r);return vec4(ramp(H*.9)*(.08+H)*gain,clamp(m*.35*gain,0.,.5));}`;
const splash = (s, n, seed, make, {layer = 'floor', pal} = {}) => s.particles(n, seed * 41 + 17, (r, i) => { const f = make(r, i); return t => { const e = f(t); return e && {stretch: 1, spin: 0, ...e, color: [e.hot ?? 1, 0, 0]}; }; }, {frag: SPLASH, layer, u: palU(pal)});
const BEAM = RAMP + `vec4 fx(vec2 p){float x=p.x,Y=abs(p.y)/mix(.22,1.,x*x);if(Y>1.||col.g<=0.)return vec4(0.);float c=exp(-Y*Y*20.),h=exp(-Y*Y*4.)*smoothstep(1.,.5,Y),n=.70+.55*noise(vec2(x*5.-t*3.+col.b,sd+col.b*3.)),en=smoothstep(0.,.05,x)*smoothstep(1.,.90,x);
  float H=(c*.95+h*.30)*n*en*mix(.28,1.,pow(x,1.4))*col.r;return vec4(ramp(H)*H*1.5*col.g,clamp(H*.22,0.,.45)*col.g);}`;
const beams = (s, {pal, layer = 'front', max = 1600, seed = 1}) => { const m = s.ribbon({max, frag: BEAM, layer, u: {sd: seed * 3.1, ...palU(pal)}}); return {draw: L => m.draw(L.filter(o => o.a > .004).map(o => ({p: [o.from, o.to], w: o.w, c: [o.heat ?? 1, o.a, o.x ?? 0, 0]})))}; };
const UMBRA = `vec4 fx(vec2 p){float l=length(p),n=fbm(p*2.2+vec2(sd,t*.25)),d=smoothstep(1.,.10,l+(n-.5)*.5);return vec4(tone*d*k,clamp(d*1.05,0.,.88)*k);}`;
const umbra = (s, {cell, R = 1.6, tone = [.03, .02, .05], seed = 1, layer = 'floor'}) => { const m = s.decal({cell, size: R * 2, layer, frag: UMBRA, u: {k: 0, tone, sd: seed * 2.7}}); return {set(k) { m.on = k > .003; m.u.k = k; }}; };
const slash = (s, {pal, seed = 1, layer = 'front'}) => { const m = band(s, {pal, seed, layer, er: 2.2, core: 1.6, full: .7, wpx: 40, taper: [.5, .42], thin: [.02, .02]});
  return {draw: (t, L) => m.draw(L.flatMap(({at: [x, y], a, len = 200, bow = .16, T, w = 46, life = .34, heat = 1.35}) => { const q = t - T; if (q <= 0 || q >= life) return []; const hd = min(1, .25 + q / .04), tl = smooth(seg(q, .04, life * .9)) * .62, N = 18, P = k => { const u = (k - .5) * len, v = bow * len * (.5 - 2 * (k - .5) ** 2); return [x + cos(a) * u - sin(a) * v, y + sin(a) * u + cos(a) * v]; };
    return [{p: Array.from({length: N + 1}, (_, i) => P(mix(tl, hd, i / N))), w: w * (1 - .45 * seg(q, .04, life)), age: q * .55, a: 1 - smooth(seg(q, life * .45, life)), heat: heat + .5 * Math.exp(-q * 30), x: a * 3}]; }))}; };

return { lamps, splash, beams, umbra, slash };
};
