// 試す/enshutsu/utsusu.mjs が、VFX支部の「瞬踏」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, rng, ground, stand} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, atan2, abs, sqrt} = Math, TAU = PI * 2;
const info = {sec: 1.2, HIT: .2, light: .8, bloom: .26};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(5.5, 8.5); C.cell(9.5, 8.5); B.cell(3.4, 5.8); D.cell(11.6, 7.4);
  const P = A.cellAt, G = C.cellAt, L = hypot(G[0] - P[0], G[1] - P[1]) || 1, e = [(G[0] - P[0]) / L, (G[1] - P[1]) / L], n = [-e[1], e[0]], F1 = 1 / 60, KICK = 10 * F1, DU = 2 * F1, LAND = KICK + DU, PW = 1, END = 1.2;
  const way = k => 1 - (1 - k) ** PW, pass = x => KICK + DU * (1 - (1 - x) ** (1 / PW)), on = (x, y = 0) => [P[0] + e[0] * x + n[0] * y, P[1] + e[1] * x + n[1] * y], px = (x, y = 0, h = 0) => { const [u, v] = on(x, y), q = stand(u, v), g = ground(u, v); return [g[0], g[1] - h * q.k]; };
  const tone = {pal: PAL.付与}, neg = [-e[0], -e[1]];
  const suck = 流.rays(s, {cell: P, R: 2.6, ...tone, dir: neg, wid: 1.25, seed: 1, fall: .8, bend: .5, hot: 1.0}), back = 流.rays(s, {cell: P, R: 2.9, ...tone, dir: neg, wid: 1.15, seed: 2, fall: 1.5, bend: .42, hot: 1.0}), skid = 流.rays(s, {cell: G, R: 2.3, ...tone, dir: e, wid: .62, seed: 3, fall: 1.2, bend: .12, hot: 1.1});
  流.wake(s, {P, G, T0: KICK - .09, du: .09, pw: 1, from: KICK + F1 * .5, ...tone, seed: 4});        // 先が細く、元が開いた形にするために、跡だけは通った時刻に差を付ける
  const stay = 術.pool(s, {cell: G, R: 1.15, pal: PAL.付与, seed: 5, dark: .25});
  const body = 流.band(s, {...tone, seed: 6, er: 1.55, core: .25, full: .80, wpx: 110, taper: [.45, .14], thin: [.25, .2]}), foot = 流.band(s, {...tone, seed: 7, er: 2.2, core: .7, full: .8, wpx: 34, taper: [.45, .10], thin: [.25, .1]}), wind = 流.band(s, {pal: PAL.白風, seed: 8, er: 0, core: .1, full: .72, dark: .25, wpx: 46, taper: [.5, .35], thin: [.05, .25]}), windB = 流.band(s, {pal: PAL.白風, seed: 9, er: 0, core: .1, full: .72, dark: .25, wpx: 46, taper: [.5, .35], thin: [.05, .25], layer: 'floor'});
  const sand = 流.fog(s, {cell: P, R: 3.0, pal: PAL.砂, light: PAL.付与.mid, dir: neg, wid: 1.0, seed: 10}), sand2 = 流.fog(s, {cell: G, R: 2.3, pal: PAL.砂, light: PAL.付与.mid, dir: e, wid: .8, seed: 11});
  const R = rng(5), gusts = Array.from({length: 9}, (_, i) => ({y: (i % 2 ? 1 : -1) * (.16 + .10 * i), h: 8 + 78 * R(), w: 20 + 34 * R(), t0: LAND + .035 * R() + .004 * i, go: 2.5 + 1.1 * R(), len: 1.2 + .8 * R(), a: .55 + .4 * R()}));
  const grit = (T, at, dir, N, seed, far) => 火.motes(s, N, seed, r => { const a = (r() - .5) * 1.0, v = far * (.3 + r() ** 1.4), l = .22 + .34 * r(), z = 3 + 6 * r() ** 2, h = 3 + 34 * r() ** 2, w0 = .05 * r() ** 1.5; return t => { const q = t - T - w0, j = q / l; if (j <= 0 || j >= 1) return null; const x = v * blast(q, 7), [X, Y] = ground(at[0] + dir[0] * x - dir[1] * x * a, at[1] + dir[1] * x + dir[0] * x * a); return {x: X, y: Y - h * (1 - .5 * j), size: z * (1 - .5 * j), stretch: 2.4, hot: .95 - .6 * j, gain: 1.7 * (1 - j)}; }; }, {pal: PAL.付与});
  grit(KICK, P, neg, 90, 13, 2.8); grit(LAND - .01, G, e, 60, 14, 1.9);
  火.motes(s, 90, 15, r => { const a = r() * TAU, d = .7 + 1.3 * r(), t1 = .06 + .11 * r(), l = .09 + .06 * r(), z = 3 + 5 * r(); return t => { const j = (t - t1 + l) / l; if (j <= 0 || j >= 1 || t > KICK) return null; const k = d * (1 - j * j); const [X, Y] = ground(P[0] + cos(a) * k, P[1] + sin(a) * k); return {x: X, y: Y - 5, size: z, stretch: 2.2, hot: .6 + .5 * j, gain: 2.2 * min(1, j * 4)}; }; }, {pal: PAL.付与});
  火.motes(s, 80, 16, r => { const x = L * r(), y = (r() - .5) * .7, h = 10 + 84 * r(), t0 = pass(x / L) + .03 * r(), l = .35 + .5 * r(), z = 2.5 + 5 * r() ** 2, v = .3 + .7 * r(); return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const [X, Y] = px(x + v * blast(q, 4), y * (1 + .8 * blast(q, 4)), h + 14 * j); return {x: X, y: Y, size: z, stretch: 1.6, hot: 1 - .6 * j, gain: 2 * (1 - j)}; }; }, {pal: PAL.付与});
  return t => {
    const q = t - KICK, z = t - LAND, c = smooth(seg(t, 0, KICK)), x = z < -F1 * .5 ? 0 : L, run = q > F1 * .5 && z < -F1 * .5, hx0 = q > F1 * .5 ? L : 0; C.alpha = 0;
    suck.set((.3 + 1.25 * c * c) * smooth(seg(t, 0, .05)) * (q < 0 ? 1 : exp(-q * 26)), {go: mix(2.9, 1.7, c * c), flow: 5 * t + 46 * t * t, core: .8 * c * c, hole: -1});
    if (q > 0) back.set(.8 * exp(-q * 3.0) * (1 - smooth(seg(q, .4, .8))), {go: 2.9 * blast(q, 13), hole: .15 + 1.9 * blast(q, 4.2), flow: -2.4 * blast(q, 5), core: 0}); else back.set(0);
    sand.set(q > 0 ? .85 * smooth(seg(q, 0, .06)) * (1 - smooth(seg(q, .28, .95))) : 0, {go: 2.5 * blast(q, 7), hole: .12 + 1.5 * blast(q, 2.6), flow: 1.1 * blast(q, 4), lit: 1.6 * exp(-q * 6)}); sand2.set(z > 0 ? .8 * smooth(seg(z, 0, .06)) * (1 - smooth(seg(z, .22, .8))) : 0, {go: 1.75 * blast(z, 6), hole: -.3 + 1.3 * smooth(seg(z, .1, .8)), flow: .9 * blast(z, 4), lit: 1.2 * exp(-z * 6)});
    if (z > 0) skid.set(1.15 * exp(-z * 4.2) * (1 - smooth(seg(z, .35, .7))), {go: 2.1 * blast(z, 9), hole: -.4 + 1.9 * smooth(seg(z, .05, .6)), flow: -1.6 * blast(z, 5), core: .4 * exp(-z * 14)}); else skid.set(0);
    stay.set(z > 0 ? (.55 * exp(-z * 2.2) + .25) * (1 - smooth(seg(t, END - .5, END - .04))) : 0, .15 + .5 * blast(z, 6), z > 0 ? .7 * exp(-z * 6) : 0);
    const N = 30, hd = max(.02, hx0 - .10), strip = h => Array.from({length: N + 1}, (_, i) => px(hd * i / N, 0, h)), age = m => max(0, q) + .13 * (1 - m) ** 1.3;
    if (q > 0 && z < .62) { const end = 1 - smooth(seg(z, .25, .6)), tail = m => smooth(min(1, max(0, m + .06 - .72 * smooth(seg(q, .03, .40))) * 4.5));   // 尾から、駒を追うように消える(蹴った扇と離して、ほうきの形に見せない)
 body.draw([{p: strip(50), w: 108 * (1 + .25 * max(0, z)), age, a: m => end * tail(m) * (z < 0 ? 1 : 1 - .9 * smooth(seg(m, .78, 1)) * smooth(seg(z, 0, .1))), heat: 1.05}]); foot.draw([{p: strip(7), w: 32, age, a: m => end * tail(m), heat: 1.25}]); } else { body.draw([]); foot.draw([]); }
    const f = [], b = []; for (const g of gusts) { const w = t - g.t0; if (w <= 0 || w > .62) continue; const hx = mix(L * .15, L + g.go, blast(w, 5.6)), len = g.len * (.5 + .5 * blast(w, 8)) * (1 - .5 * smooth(seg(w, .25, .6))), a = g.a * smooth(seg(w, 0, .05)) * (1 - smooth(seg(w, .18, .58))); (g.y > 0 ? f : b).push({p: Array.from({length: 19}, (_, i) => { const xx = hx - len * (1 - i / 18), d = xx - L; return px(xx, g.y * (1 + .55 * smooth(seg(d, -.9, .5)) + .22 * max(0, d)), g.h); }), w: g.w, age: 0, a: m => a * smooth(min(1, m * 2.2)), heat: .85, x: g.y * 9}); }
    wind.draw(f); windB.draw(b);
    A.cell(...on(x)); const lean = .07 * c * (q < 0) * -1 + (x ? .09 * exp(-max(0, z) * 10) : 0);
    A.px(q < 0 ? -7 * c : z >= 0 ? 0 : 0, q < 0 ? 5 * c : 0); A.turn(1, lean); A.alpha = run ? 0 : 1; A.flash = x ? .95 * exp(-max(0, z) * 11) : q < 0 ? .25 * c * c : 1;
  };
}

return { info, build };
};
