// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_印」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeIn, easeOut, blast, rng, foe, charge} = yobu("舞台");
const {cling} = yobu("部品_雷");
const {PAL} = yobu("色");
const 黄 = {...PAL.金, core: [1, 1, .90], mid: [1, .88, .30], deep: [.90, .70, .08]}, 淡黄 = {...PAL.金, core: [1, 1, .96], mid: [1, .95, .58], deep: [.92, .80, .24]};
const {sin, cos, atan2, hypot, PI, max, min, floor, exp} = Math, TAU = PI * 2;
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineJoin = 'miter'; g.miterLimit = 7; draw(g, w, h); return c; };
const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
const jag = (r, a, b, n, amp) => Array.from({length: n + 1}, (_, i) => { const u = i / n, k = sin(PI * u) ** .4, dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, o = (r() - .5) * 2 * amp * k; return [a[0] + dx * u - dy / l * o, a[1] + dy * u + dx / l * o]; });
let ART;
/** 稲妻のしるし。金の結晶の稲妻を、細い金の線で縁取る。横に寝かせた絵で、左が下の切っ先。使う時に立てる */
const BODY = 430 / 768, boltArt = () => ART ??= canvas(768, 460, (g, w, h) => {
  g.translate((w - 430) / 2, h / 2); const L = 430, P = p => p.map(([x, y]) => [(1 - y) * L, (x - .5) * L]), top = [.690, 0], lm = [.215, .560], li = [.462, .522], tip = [.310, 1], rm = [.795, .400], ri = [.552, .440], c1 = [.512, .30], c2 = [.556, .64], all = P([top, lm, li, tip, rm, ri]);
  const st = (lw, c) => { poly(g, all); g.lineWidth = lw; g.strokeStyle = c; g.stroke(); }, tri = (p, c) => { poly(g, P(p)); g.fillStyle = c; g.fill(); };
  g.shadowColor = '#ff9a10'; g.shadowBlur = 26; st(46, '#ffb52e'); g.shadowBlur = 0; g.globalCompositeOperation = 'destination-out'; st(30, '#000'); g.fill(); g.globalCompositeOperation = 'source-over'; st(32, 'rgba(58,22,0,.62)');
  g.shadowColor = '#ffb020'; g.shadowBlur = 18; st(6, '#ffb52e'); g.shadowBlur = 0;
  tri([top, lm, li, tip, rm, ri], '#ffc940'); tri([top, lm, c1], '#fff0bc'); tri([c1, lm, li, ri], '#ffcf58'); tri([top, c1, ri], '#d97f08'); tri([li, tip, c2], '#fff4d0'); tri([tip, rm, c2], '#cf7404'); tri([li, c2, rm, ri], '#ffdb74');
  st(5, '#fffdf0'); g.beginPath(); P([top, c1, c2, tip]).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineWidth = 7; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke();
});
const F_BOLT = `vec4 fx(vec2 p){vec4 c=texture(map,p*.5+.5);float l=max(c.r,max(c.g,c.b)),g=clamp(gain,0.,1.);
  float n=noise(p*vec2(7.,5.)+id*31.)*.7+noise(p*19.+id*7.)*.3,k=smoothstep(cover*1.35-.3,cover*1.35-.06,n+.0001);
  float sw=fract(t*.55+id)*3.4-1.7,gl=exp(-pow(abs(p.x+p.y*.5-sw)/.13,2.))*smoothstep(.55,.9,l);
  vec3 e=c.rgb*(.95+l*l*.9);e+=vec3(1.,.95,.75)*gl*1.6*c.a;e*=1.+g*1.5;e+=vec3(1.,.70,.26)*g*.5*c.a;e+=vec3(1.,.62,.18)*(1.-k)*smoothstep(.0,.2,k)*3.*c.a;return vec4(e*k*c.a,c.a*k);}`;
const F_RAY = `vec4 fx(vec2 p){float x=p.x*.5+.5,w=pow(1.-x,.75)*smoothstep(0.,.08,x),y=abs(p.y)/max(w,.02);float a=smoothstep(1.,.15,y),c=smoothstep(.42,.0,y);return vec4((col*a*1.5+vec3(1.,.96,.84)*c*2.)*gain,a*cover);}`;
const F_SPK = `vec4 fx(vec2 p){float d=max(0.,1.-length(p*vec2(1.,1.)));return vec4(mix(col,vec3(1.,.97,.86),d*d)*d*d*gain*2.2,0.);}`;
const F_ARC = `vec4 fx(vec2 p){float y=abs(p.y),c=smoothstep(.40,.10,y),g=pow(1.-y,2.);return vec4((vec3(1.,.98,.90)*c*2.+vec3(1.,.60,.12)*g*1.2)*col.a,max(c*.6,g*.4)*col.a);}`;
function mark(s, {actor, on = [], burst, after = [], t1 = 99, arc = 150, fly = .30, size = 1, power = 1, seed = 1, set, icon = true}) {
  const had = charge(actor.name); if (had !== undefined) { on = [...(had > 0 ? [[0, had, '始め']] : []), ...on.filter(e => e[2] !== '始め')]; if (!on.some(e => e[0] < (burst ?? 99))) burst = undefined; }
  if (foe(actor.name) === null || !(on.length + after.length)) return {hits: [], count: () => 0, kick: () => [0, 0]};
  const map = s.texture(boltArt()), R0 = 84 * size, LEN = 58 * size, r = rng(seed * 977 + 13), TH = set?.[0] ?? -.66, tips = [], hits = [], runs = [];
  const plan = (list, end) => { if (!list.length) return; const g = list.map(([t, , from], i) => ({T: from === '始め' ? -9 : t, from, end, i, sg: r() < .5 ? -1 : 1, j: r()})).sort((a, b) => a.T - b.T); g[0].stay = true; tips.push(...g); runs.push({t0: g[0].T, end, adds: g.filter(p => p.T >= 0).map(p => p.T)}); hits.push(...runs.at(-1).adds); };
  plan(on, burst ?? t1); plan(after, t1);
  const scale = () => actor.k, runAt = t => runs.find(e => t >= e.t0 && t < e.end), slot = () => { const [cx, cy] = actor.at, S = scale(); return [cx + cos(TH) * R0 * S, cy + sin(TH) * R0 * S]; };
  runs.forEach((e, k) => { cling(s, {t0: max(-1, e.t0), t1: e.end, actor, power: .88 * power, pal: 黄, sub: 淡黄, seed: seed + k * 7}); e.adds.forEach((T, i) => cling(s, {t0: T, t1: T + .26, actor, power: 1.6 * power, pal: 黄, sub: 淡黄, seed: seed + 40 + i * 3 + k * 11})); });
  const F_LIT = `vec4 fx(vec2 p){float r=length(p),g=max(exp(-r*r*3.6)-exp(-3.6),0.),n=noise(p*3.2+vec2(t*.9,-t*.7))*.6+noise(p*8.5-t*1.7)*.4;return vec4(vec3(1.,.82,.24)*g*(.15+.20*n)*k,g*.06*k);}`;
  const lit = s.decal({cell: [0, 0], size: 3, layer: 'floor', frag: F_LIT, u: {k: 0}}); s.tick(t => { const e = runs.find(q => t >= q.t0 && t < q.end + .2); lit.on = !!e; if (!e) return; const T = max(-9, ...e.adds.filter(q => q <= t)), f = rng(floor(t * 24) * 31 + seed)(); lit.move(...actor.cellAt, 2.7 * (1 + .25 * exp(-(t - T) * 9))); lit.u.k = seg(t, e.t0, e.t0 + .08) * (1 - seg(t, e.end, e.end + .2)) * (.78 + .22 * f + 1.6 * exp(-(t - T) * 9)); });
  const where = (p, t) => {      // しるし(と、飛んで来る稲妻)の今の場所。返り値 {x, y, a 向き, fl 光り, gone 消え具合, k 大きさ}
    const [cx, cy] = actor.at, S = scale(), [sx, sy] = slot();
    if (t < p.T) { const x = seg(t, p.T - fly, p.T); if (x <= 0 || p.from === '始め') return null;
      const src = p.from === '水' ? [actor.foot[0] + (p.i % 2 ? 54 : -58) * S, actor.foot[1] + 14 * S] : p.from === '外' ? [cx + cos(TH) * 280 * S, cy + sin(TH) * 280 * S] : typeof p.from === 'function' ? p.from(t) : Array.isArray(p.from) ? p.from : p.from.at;
      const e = p.from === '外' ? x ** 2.6 : p.from === '水' ? easeOut(x) * .72 + easeIn(x) * .28 : x < .5 ? .5 * (1 - (1 - 2 * x) ** 2.1) : .5 + .5 * (2 * x - 1) ** 2.3, H = p.from === '外' ? 0 : p.from === '水' ? 96 * S : arc;
      const at = q => [mix(src[0], sx, q), mix(src[1], sy, q) - H * 4 * q * (1 - q)], P = at(e), Q = at(max(0, e - .03));
      return {x: P[0], y: P[1], a: atan2(P[1] - Q[1], P[0] - Q[0]) + PI, fl: .75, gone: 0, k: mix(.7, 1.15, smooth(min(1, x * 3))), air: x}; }
    if (!p.stay) return null;
    const adds = tips.filter(q => q.end === p.end && q.T >= 0 && q.T <= t).map(q => q.T), q = t - max(-9, ...adds), end = p.end;
    if (t < end) { const pr = burst === end ? seg(t, end - .13, end - .02) : 0; return {x: sx, y: sy, fl: exp(-q * 8) * 1.3 + pr * .8, gone: 0, k: 1 + .42 * exp(-q * 14) + .12 * pr, rest: 1}; }
    const w = t - end; if (end !== burst) return w > .6 ? null : {x: sx, y: sy - 14 * blast(w, 3) * S, fl: 0, gone: w / .6, k: 1, rest: 1};
    if (w > 2 / 60) return null; const d = w * 30; return {x: mix(sx, cx, d), y: mix(sy, cy, d), fl: 1.6, gone: 0, k: 1.1 - .3 * d, rest: 1}; };
  const pose = (p, t) => { const q = where(p, t); if (!q || (!icon && q.rest)) return null; const S = scale(), up = -PI / 2 + .26; let spin = q.a ?? up;
    if (q.air !== undefined) { const e = smooth(seg(q.air, .6, 1)); let d = up - q.a; while (d > PI) d -= TAU; while (d < -PI) d += TAU; spin = q.a + d * e; }
    return {x: q.x, y: q.y + (q.rest ? sin(t * 2.4 + seed) * 3 * S : 0), size: LEN / BODY * S * q.k, wide: LEN / BODY * S * q.k * 460 / 768, spin, gain: q.fl, cover: q.gone}; };
  s.particles(tips.length, seed + 1, (_, i) => t => pose(tips[i], t), {frag: F_BOLT, u: {map}});
  const rb = s.ribbon({max: 1200, frag: F_ARC, layer: 'front'}); s.tick(t => { const e = runAt(t), list = []; if (e && icon) { const S = scale(), [cx, cy] = actor.at, [sx, sy] = slot(), f = floor(t * 15 + 1e-4), z = rng(seed * 57 + f * 29); if (z() < .72) { const a = TH + (z() - .5) * 1.7, p0 = [mix(sx, cx, .20), mix(sy, cy, .20) + 16 * S], p1 = [cx + cos(a) * 43 * S, cy + sin(a) * 43 * S], b = a + (z() < .5 ? -1 : 1) * (.5 + z() * .7), p2 = [cx + cos(b) * 50 * S, cy + sin(b) * 50 * S];
        list.push({p: [...jag(z, p0, p1, 4, 9 * S), ...jag(z, p1, p2, 4, 7 * S).slice(1)], w: u => (11 - 7 * u) * S, c: u => [1, 1, 1, (1 - u ** 3) * (.7 + .3 * z())]}); } } rb.draw(list); });
  const moving = tips.filter(p => p.from !== '始め'); if (moving.length) {
    s.particles(moving.length, seed + 6, (_, i) => { const p = moving[i]; return t => { const w = t < p.T ? where(p, t) : null; if (!w || w.air === undefined) return null; const S = scale(), v = where(p, t - 1 / 60) ?? w, sp = hypot(w.x - v.x, w.y - v.y), l = min(p.from === '水' ? 130 : 240, 40 + sp * 5) * S * smooth(min(1, w.air * 5)), a = atan2(v.y - w.y, v.x - w.x); return {x: w.x + cos(a) * l / 2, y: w.y + sin(a) * l / 2, size: l, wide: 46 * S, spin: a, gain: 1.1, cover: 0, color: [1, .72, .22]}; }; }, {frag: F_RAY});
    s.particles(moving.length * 40, seed + 2, (q, i) => { const p = moving[i % moving.length], u = q(), dx = q() - .5, dy = q() - .5, L = .18 + q() * .26, sz = 5 + q() ** 3 * 15; return t => { const T = p.T - fly * (1 - u), x = (t - T) / L; if (x < 0 || x > 1) return null; const w = where(p, T); if (!w || w.air === undefined) return null; const e = blast(x, 3); return {x: w.x + dx * 74 * e, y: w.y + dy * 60 * e + 26 * x * x, size: sz * (1 - x) + 1.5, gain: 1.7 * (1 - x) ** 1.4, color: [1, .66, .2], stretch: 1.4}; }; }, {frag: F_SPK});
    s.particles(moving.length * 34, seed + 3, (q, i) => { const p = moving[i % moving.length], a = q() * TAU, v = 60 + q() ** 2 * 230, L = .16 + q() * .32, sz = 4 + q() ** 2 * 11; return t => { const w = t - p.T, x = w / L; if (x < 0 || x > 1) return null; const [sx, sy] = slot(), e = blast(w, 7); return {x: sx + cos(a) * v * e, y: sy + sin(a) * v * e + 240 * w * w, size: sz * (1 - x) + 1, gain: 2.1 * (1 - x), color: [1, .74, .3], stretch: 2.2}; }; }, {frag: F_SPK}); }
  if (burst !== undefined && runs.some(e => e.end === burst)) { const DIR = [-.62, 1.47, 3.57];
    s.particles(24, seed + 4, (q, i) => { const main = i < 3, a0 = DIR[i % 3] + (main ? (q() - .5) * .3 : (q() - .5) * 2), len = main ? 420 : 120 + q() * 230, wd = main ? 74 : 18 + q() * 34, L = main ? .30 : .16 + q() * .2; return t => { const w = t - burst - 2 / 60, x = w / L; if (x < 0 || x > 1) return null; const [cx, cy] = actor.at, S = scale(), e = blast(w, 16), l = len * e * S * (1 - .25 * x), d = 16 + 90 * x * x; return {x: cx + cos(a0) * (d + l / 2) * S, y: cy + sin(a0) * (d + l / 2) * S, size: l, wide: wd * (1 - x) ** .8 * S + 1, spin: a0, gain: (1 - x) ** 1.2 * 1.5, cover: 0, color: i % 5 === 4 ? [1, .92, .6] : [1, .74, .24]}; }; }, {frag: F_RAY});
    s.particles(78, seed + 5, q => { const a = q() * TAU, v = 90 + q() ** 1.6 * 330, L = .25 + q() * .6, sz = 4 + q() ** 3 * 15, blue = q() < .25; return t => { const w = t - burst - 2 / 60, x = w / L; if (x < 0 || x > 1) return null; const [cx, cy] = actor.at, S = scale(), e = blast(w, 5); return {x: cx + cos(a) * (20 + v * e) * S, y: cy + sin(a) * (20 + v * e) * .86 * S + 260 * w * w, size: sz * (1 - x * .8), gain: 2.2 * (1 - x) ** 1.3, color: blue ? [1, .92, .6] : [1, .68, .22], stretch: 2.6}; }; }, {frag: F_SPK}); }
  return {hits: hits.sort((a, b) => a - b), count: t => runAt(t) ? 1 : 0, kick: t => { let x = 0, y = 0; for (const T of hits) { const q = t - T; if (q > 0 && q < .22) { const e = exp(-q * 18) * 3.4; x += e * cos(q * 95); y += e * sin(q * 71); } } return [x, y]; }};
}

return { mark };
};
