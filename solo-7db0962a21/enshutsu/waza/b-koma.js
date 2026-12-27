// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_駒」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, rng, clamp} = yobu("舞台");
const {sin, cos, exp, abs, max, min, PI, atan2, hypot} = Math;
const spot = a => typeof a === 'function' ? a : a.foot ? () => a.at : () => a;
const hop = (t, t0, t1, h = 26) => -h * sin(clamp((t - t0) / (t1 - t0)) * PI);
const attack = (t, {t0, HIT, dir = -1, back = 24, reach = 22}) => { const sw = seg(t, HIT - .055, HIT) ** 1.4, q = t - HIT, w = smooth(seg(t, t0, t0 + (HIT - t0) * .55)) * (1 - sw), k = q > 0 ? exp(-q * 9) : 1; return [-dir * back * w + dir * reach * sw * k, -20 * w, -dir * (.22 * w) + dir * .26 * sw * (q > 0 ? exp(-q * 14) : 1)]; };
const knock = (t, HIT, {dir = 1, far = 100, up = 52, spin = .5} = {}) => { const q = t - HIT; if (q <= 0) return [0, 0, 0]; return [dir * far * blast(q, 12) * exp(-q * 3.4), -up * sin(min(1, q / .36) * PI) * exp(-q * 1.2), dir * spin * sin(min(1, q / .42) * PI) * exp(-q * 2)]; };
const shiver = (t, t0, t1, a = 4) => { const k = smooth(seg(t, t0, t0 + .06)) * (1 - smooth(seg(t, t1 - .06, t1))); return [a * k * sin(t * 173), a * .5 * k * sin(t * 131 + 1)]; };
const LINE = `vec4 fx(vec2 p){float w=pow(max(0.,1.-abs(p.x)),.6),b=smoothstep(w,0.,abs(p.y));return vec4(col*b*gain,b*gain*.35);}`;
const DUST = `vec4 fx(vec2 p){float n=noise(p*2.6+id*30.),r=length(p),d=smoothstep(1.,.2,r+n*.55);return vec4(col*d*gain,d*cover);}`;
function dash(s, {at, t0, t1, color = [.80, .86, 1], n = 54, dust = 1, size = 1, seed = 1, layer = 'front'}) {
  const P = spot(at), dir = T => { const a = P(max(t0, T - .02)), b = P(min(t1, T + .02)); return atan2(b[1] - a[1], b[0] - a[0]); };
  s.particles(n, seed * 91 + 41, r => { const T = mix(t0, t1, .02 + r() * .96), o = (r() - .5) * 1.0, L = .10 + r() * .12, len = (90 + r() * 210) * size, th = 2.5 + r() * 3; return t => { const x = (t - T) / L; if (x < 0 || x > 1) return null; const [cx, cy] = P(T), a = dir(T), d = 54 + 60 * x + len * .25; return {x: cx - cos(a) * d - sin(a) * o * 112 * size, y: cy - sin(a) * d + cos(a) * o * 112 * size, size: len * (1 - x * .5), wide: th * 1.6 * (1 - x) + 1.5, spin: a, gain: 1.15 * (1 - x) ** 1.3, color}; }; }, {frag: LINE, layer});
  if (dust) s.particles(20, seed * 91 + 42, r => { const T = mix(t0, t1, r()), a = r() * 6.28, z = (46 + r() * 60) * size, L = .35 + r() * .3; return t => { const q = t - T, x = q / L; if (x < 0 || x > 1) return null; const [cx, cy] = P(T), d = dir(T); return {x: cx - cos(d) * (24 + 30 * x) + cos(a) * 26 * x, y: cy + 60 * size - 26 * x + sin(a) * 10, size: z * (.5 + x), gain: .55 * (1 - x) * dust, cover: .34 * (1 - x) * dust, color: [.62, .66, .74], spin: a}; }; }, {frag: DUST, layer});
}
function gleam(s, {at, t0, t1, size = 230, seed = 1}) {
  const P = spot(at), o = s.quad({size: 10, u: {k: 0}, frag: `vec4 fx(vec2 p){float r=length(p),f=max(0.,1.-r);float s=f*f*(exp(-abs(p.x*p.y)*90.))+exp(-r*r*60.);return vec4(vec3(.9,.95,1.)*s*k*1.8,s*k*.4);}`});
  s.tick(t => { const m = mix(t0, t1, .42), k = t < t0 || t > t1 ? 0 : t < m ? smooth(seg(t, t0, m)) : 1 - smooth(seg(t, m, t1)); o.on = k > 0; if (k > 0) { const [x, y] = P(t); o.set(x, y, size * k, size * k, .3); o.u.k = k; } });
}
const BLADE = `vec4 fx(vec2 p){p.x*=fl;float r=length(p),a=atan(p.y,p.x);if(a<0.)a+=6.2832;vec2 d=vec2(cos(a1),sin(a1));float al=dot(p,d),pe=abs(dot(p,vec2(-d.y,d.x)));float w=.040*smoothstep(1.,.55,al)*smoothstep(.10,.2,al)+.0001;
  float b=smoothstep(w,w*.35,pe)*step(.10,al)*step(al,1.),g=exp(-pe*26.)*smoothstep(1.02,.7,al)*smoothstep(.05,.25,al)*.55;vec3 c=vec3(1.)*b*1.9+vec3(.62,.72,.95)*g;
  float q=a1-a,s_=step(0.,q)*step(a0,a)*exp(-q*.75)*tr;float u=clamp((a-a0)/max(a1-a0,.01),0.,1.),th=.40*pow(max(u,0.),.8)*smoothstep(1.,.93,u)+.015,e=smoothstep(.99,.955,r)*smoothstep(.985-th,.985-th*.25,r),n=noise(vec2(a*2.6,r*30.))*.75+.45;
  c+=mix(vec3(.50,.58,.78),vec3(1.),smoothstep(.985-th*.6,.97,r))*s_*e*n*2.5;return vec4(c*k,clamp(b+g*.4+s_*e*.6,0.,1.)*min(k,1.));}`;
function slash(s, {by, to, t0, HIT, size = 1, shards = 60, seed = 1}) {
  const sw = t => seg(t, HIT - .055, HIT) ** 1.4, o = s.quad({size: 10, u: {a0: .8, a1: 1.2, k: 0, tr: 0, fl: 1}, frag: BLADE}), side = () => to.at[0] < by.at[0] ? 1 : -1;
  const angle = t => mix(mix(1.25, .80, smooth(seg(t, t0 + (HIT - t0) * .12, t0 + (HIT - t0) * .64))), 3.32, sw(t)); let hold = null;
  s.tick(t => { const q = t - HIT, show = seg(t, t0, t0 + .10); o.on = show > 0 && q < .19; if (!o.on) return; const f = side(), z = 372 * size * by.k * (1 + .42 * smooth(sw(t)) + (q > 0 ? .25 * easeOut(seg(q, 0, .19)) : 0));
    const gap = 97 * by.k, x = q > 0 ? to.at[0] + f * gap : by.at[0]; o.set(x - f * 16, (q > 0 ? to.at[1] : by.at[1]) - 10, z, z); o.u.fl = f; o.u.a1 = angle(t); o.u.k = show * (1 - seg(q, .03, .19)) * (1 + .5 * sw(t)); o.u.tr = seg(t, HIT - .054, HIT - .04); });
  gleam(s, {at: t => { const a = angle(t), f = side(); return [by.at[0] - f * 16 + f * cos(a) * 150 * size, by.at[1] - 10 - sin(a) * 150 * size]; }, t0: t0 + (HIT - t0) * .38, t1: t0 + (HIT - t0) * .76, size: 230 * size});
  s.particles(shards, seed * 71 + 31, r => { const a = -PI / 2 + (r() - .35) * 2.6, v = 260 + r() ** 2 * 900, L = .16 + r() * .34, z = 5 + r() ** 2 * 17; return t => { const q = t - HIT, x = q / L; if (x < 0 || x > 1) return null; const f = side(), e = blast(q, 7) / 7; return {x: to.at[0] + f * (46 + cos(a) * (14 + v * e)), y: to.at[1] - 8 + sin(a) * (14 + v * e) + 520 * q * q, size: z * (1 - x) + 1, gain: 2 * (1 - x) * min(1, .25 + q * 24), color: [.88, .92, 1], stretch: 2.6}; }; });
  return {swing: sw};
}

return { hop, attack, knock, shiver, dash, gleam, slash };
};
