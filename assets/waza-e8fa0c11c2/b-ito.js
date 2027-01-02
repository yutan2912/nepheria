// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_糸」から作った。ここは直さない
export default (yobu) => {
const {ground, cellPx, mix, smooth, seg, rng} = yobu("舞台");
const {RAMP, palU} = yobu("部品_流");
const {sin, cos, exp, PI, max, min, hypot, sign} = Math;
const THREAD = RAMP + `
vec4 fx(vec2 p){float y=p.y/mix(.12,1.,smoothstep(0.,.10,1.-p.x)*smoothstep(0.,.05,p.x));if(abs(y)>1.||col.g<=0.)return vec4(0.);float c=exp(-y*y*70.),h=exp(-y*y*6.)*smoothstep(1.,.55,abs(y)),tw=.78+.44*noise(vec2(col.b*2.6-t*4.,sd)),gl=exp(-pow((p.x-col.a)*7.,2.)),en=smoothstep(0.,.015,p.x)*smoothstep(1.,.985,p.x);
  float H=(c*(.78+1.3*gl)+h*(.20+.55*gl))*tw*col.r*en;return vec4(ramp(H)*H*1.6*col.g,clamp(H*dark,0.,.7)*col.g);}`;
const threads = (s, {pal, layer = 'front', max: mx = 1200, seed = 1, dark = .35} = {}) => { const m = s.ribbon({max: mx, frag: THREAD, layer, u: {sd: seed * 3.3, dark, ...palU(pal)}});
  return {u: m.u, draw: L => m.draw(L.filter(o => o.p.length > 1 && !(o.a <= .004)).map(o => { let l = 0; for (let i = 1; i < o.p.length; i++) l += hypot(o.p[i][0] - o.p[i - 1][0], o.p[i][1] - o.p[i - 1][1]); return {p: o.p, w: o.w, c: x => [typeof o.heat === 'function' ? o.heat(x) : o.heat ?? 1, typeof o.a === 'function' ? o.a(x) : o.a ?? 1, (o.x ?? 0) + x * l / 100, o.gl ?? -9]}; }))}; };
/** 空中で編まれて、上から被さる網。糸は術者の手から1本ずつ飛んで、そのまま網目になる */
function net(s, {at, from, side, bodies, pal, half = 1.28, n = 9, seed = 1}) {
  const K = cellPx(...at) / 97.4, H0 = 168 * K, m = threads(s, {pal, seed, max: 2600}), R = rng(seed * 31 + 5), W = (i, a) => (i / (n - 1) * 2 - 1) + (i && i < n - 1 ? (R() - .5) * a : 0);
  const L = [0, 1].flatMap(f => Array.from({length: n}, (_, i) => ({f, o: W(i, .07), sl: (R() - .5) * .10, dl: .55 * R(), x: R() * 9, lift: 46 + 60 * R(), sg: f ? side[1] : side[0]})));
  const rest = (x, y) => bodies.reduce((h, b) => Math.max(h, 76 * K * exp(-((x - b[0]) ** 2 + (y - b[1]) ** 2) / .15)), 0);
  const pt = (x, y, T, dr, ti) => { let X = x * half * (1 - .13 * ti), Y = y * half * (1 - .13 * ti); for (const b of bodies) { const g = .34 * ti * exp(-((X - b[0]) ** 2 + (Y - b[1]) ** 2) / .42); X += (b[0] - X) * g; Y += (b[1] - Y) * g; } const [gx, gy] = ground(at[0] + X, at[1] + Y), up = H0 + (7 * sin(T * 8 + x * 3 + y * 2) - 14 * (1 - x * x) * (1 - y * y)) * K; return [gx, gy - mix(up, rest(X, Y) + 2, dr)]; };
  const line = (o, q0, q1, T, dr, ti) => Array.from({length: 23}, (_, i) => { const q = mix(q0, q1, i / 22) * 2 - 1, a = o.sg * -q, b = o.o + o.sl * a; return o.f ? pt(b, a, T, dr, ti) : pt(a, b, T, dr, ti); });
  return {pt, lines: L, set(T, {go, weave, free = 0, drop = 0, was = drop, tight = 0, heat = 1, a = 1}) { const out = [], h = from();
    for (const o of L) { const g = smooth(seg(go * 1.5 - o.dl * .5, 0, 1)), w = seg(weave * 1.5 - o.dl * .5, 0, 1), e = line(o, 0, .02, T, drop, tight)[0], c = [(h[0] + e[0]) / 2, min(h[1], e[1]) - o.lift * K];
      if (g > 0 && free < 1) { const p = q => [(1 - q) ** 2 * h[0] + 2 * q * (1 - q) * c[0] + q * q * e[0], (1 - q) ** 2 * h[1] + 2 * q * (1 - q) * c[1] + q * q * e[1]]; if (g > free) out.push({p: Array.from({length: 15}, (_, i) => p(mix(free, g, i / 14))), w: 15 * K, a: .62 * a, heat: .95, x: o.x, gl: g < 1 ? 1 : -9}); }
      if (w > 0) { const edge = Math.abs(o.o) > .99 ? 1.25 : 1; if (was < drop) out.push({p: line(o, 0, w, T, was, tight), w: 22 * K, a: .34 * a, heat: .7, x: o.x}); out.push({p: line(o, 0, w, T, drop, tight), w: 19 * K * edge, a, heat: heat * edge, x: o.x, gl: w < 1 ? 1 : -9}); } }
    m.draw(out); }};
}

return { threads, net };
};
