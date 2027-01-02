// 試す/enshutsu/utsusu.mjs が、VFX支部の「先回り」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, rng, ground, stand} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {AURA} = yobu("部品_脈");
const {ghost} = yobu("部品_残像");
const {tempo} = yobu("部品_間");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.35, HIT: .461, HITS: [.461, 1.2], light: .8, bloom: .26};
function act(s) {
  const {A, B, C, D} = s.actor; A.cell(6.5, 8.5); C.cell(10.5, 8.5); B.cell(4.2, 5.9); D.cell(13.6, 6.2);
  const P = [...A.cellAt], G = [...C.cellAt], L = hypot(G[0] - P[0], G[1] - P[1]) || 1, e = [(G[0] - P[0]) / L, (G[1] - P[1]) / L], n = [-e[1], e[0]], far = max(.02, L - 1.02), Q = [P[0] + e[0] * far, P[1] + e[1] * far], KICK = 8 * F1, ARR = KICK + 2 * F1, GRAB = .42, HIT = .50, END = 1.5, pal = PAL.付与, neg = [-e[0], -e[1]], near = far < .5;
  const on = (x, y = 0, h = 0) => { const u = P[0] + e[0] * x + n[0] * y, v = P[1] + e[1] * x + n[1] * y, q = stand(u, v), g = ground(u, v); return [g[0], g[1] - h * q.k]; }, q0 = stand(...Q);
  const copy = ghost(s, {who: A, pal, edge: PAL.白風.mid, seed: 2, nb: 8, rim: 1}), suck = 流.rays(s, {cell: P, R: 2.0, pal, dir: neg, wid: 1.3, seed: 3, fall: .8, bend: .5, hot: 1.0}), push = 流.rays(s, {cell: Q, R: 2.0, pal, dir: e, wid: .85, seed: 4, fall: 1.2, bend: .12, hot: 1.1});
  const his = 術.pool(s, {cell: G, R: 1.35, pal, seed: 5, dark: .25}), mine = 術.pool(s, {cell: P, R: 1.6, pal, seed: 6, dark: .25}), aura = s.quad({size: 10, layer: 'floor', frag: AURA, u: {k: 0, ...流.palU(pal)}});
  if (!near) 流.wake(s, {P, G: Q, T0: KICK - .07, du: .08, pw: 1, from: KICK + F1 * .5, pal, seed: 7, k: .8});
  const body = 流.band(s, {pal, seed: 8, er: 2.6, core: .3, full: .85, wpx: 92, taper: [.45, .14], thin: [.2, .2]}), wind = 流.band(s, {pal: PAL.白風, seed: 9, er: 0, core: .1, full: .72, dark: .25, wpx: 44, taper: [.5, .35], thin: [.05, .25]}), rob = 流.band(s, {pal, seed: 10, er: 0, core: .12, full: .7, wpx: 30, taper: [.6, .1], thin: [.03, .1], layer: 'floor'}), mv = {p: [...G]}, held = 術.pool(s, {cell: () => mv.p, R: 1.35, pal, seed: 5, dark: .25}), dust = 流.fog(s, {cell: Q, R: 2.3, pal: PAL.砂, light: PAL.付与.mid, dir: e, wid: .9, seed: 11});
  const R = rng(12), gs = Array.from({length: 8}, (_, i) => ({y: (i % 2 ? 1 : -1) * (.14 + .09 * i), h: 8 + 78 * R(), w: 18 + 30 * R(), t0: ARR + .03 * R() + .004 * i, go: 1.0 + .9 * R(), len: 1.1 + .7 * R(), a: .5 + .4 * R()}));
  火.motes(s, 64, 13, r => { const a = r() * TAU, d = .6 * sqrt(r()), g = [G[0] + cos(a) * d, G[1] + sin(a) * d], t0 = GRAB - .04 + .07 * r(), t1 = HIT - .015 + .05 * r(), z = 2.6 + 4.6 * r() ** 2, h = 3 + 16 * r(); return t => { const j = (t - t0) / (t1 - t0); if (j <= 0 || j >= 1) return null; const k = j ** 1.8, [x, y] = ground(mix(g[0], P[0], k), mix(g[1], P[1], k)); return {x, y: y - h * sin(j * PI) - 4, size: z, stretch: 2.2, hot: .62 + .3 * j, gain: 1.6 * min(1, j * 5)}; }; }, {pal});
  火.motes(s, 70, 14, r => { const a = (r() - .5) * 1.5, v = .5 + 1.3 * r(), l = .2 + .3 * r(), z = 3 + 5 * r() ** 2, h = 4 + 40 * r(); return t => { const q = t - ARR, j = q / l; if (j <= 0 || j >= 1) return null; const x = far + .2 + cos(a) * v * blast(q, 7), y = sin(a) * v * blast(q, 7), [X, Y] = on(x, y); return {x: X, y: Y - h * (1 - .5 * j), size: z, stretch: 2.2, hot: 1 - .5 * j, gain: 2 * (1 - j)}; }; }, {pal});
  return t => {
    const q = t - KICK, z = t - ARR, g = t - GRAB, h = t - HIT, c = smooth(seg(t, 0, KICK)), off = 1 - smooth(seg(t, END - .5, END - .04)), there = z > -F1 * .5 && t < GRAB;
    suck.set((.3 + 1.0 * c * c) * smooth(seg(t, 0, .04)) * (q < 0 ? 1 : exp(-q * 24)), {go: mix(2.0, 1.2, c), flow: 5 * t + 46 * t * t, core: .7 * c * c});
    copy.set([q0.x, q0.y], q0.k, {k: there ? 1.0 + .5 * exp(-z * 12) : g >= 0 && g < .05 ? 1 : 0, op: 1 - smooth(seg(g, -.01, .045)), sl: .5 * exp(-max(0, z) * 30) + .8 * smooth(seg(g, 0, .045))});
    if (z > -F1 * .5) { push.set(1.2 * exp(-max(0, z) * 5), {go: 1.9 * blast(max(0, z), 11), hole: -.2 + 1.4 * smooth(seg(z, .03, .5)), flow: -1.5 * blast(max(0, z), 5), core: .4 * exp(-max(0, z) * 14)}); dust.set(.8 * smooth(seg(z, 0, .05)) * (1 - smooth(seg(z, .2, .7))), {go: 1.8 * blast(max(0, z), 6), hole: -.3 + 1.3 * smooth(seg(z, .1, .7)), flow: .9 * blast(max(0, z), 4), lit: 1.1 * exp(-max(0, z) * 6)}); } else { push.set(0); dust.set(0); }
    his.set(t < GRAB ? (z < 0 ? .95 * smooth(seg(t, 0, ARR)) : .62 + .08 * sin(t * 80)) : .6 * exp(-g * 26), -1, 0, 2.7 - 1.1 * smooth(seg(t, ARR, GRAB)));
    const N = 26, hd = far - .05; if (q > F1 * .5 && z < .42 && !near) { const tail = m => smooth(min(1, max(0, m + .06 - .9 * smooth(seg(q, .03, .34))) * 4.5)), end = 1 - smooth(seg(z, .15, .42)); body.draw([{p: Array.from({length: N + 1}, (_, i) => on(hd * i / N, 0, 48)), w: 92, age: m => q + .10 * (1 - m), a: m => end * tail(m), heat: 1}]); } else body.draw([]);
    wind.draw(near ? [] : gs.flatMap(w => { const v = t - w.t0; if (v <= 0 || v > .5) return []; const hx = mix(0, far + w.go, blast(v, 5.6)), al = w.a * smooth(seg(v, 0, .05)) * (1 - smooth(seg(v, .16, .5))); return [{p: Array.from({length: 17}, (_, i) => { const x = hx - w.len * (1 - i / 16), o = x - far; return on(x, w.y * (1 + .6 * smooth(seg(o, -.6, .5)) + .3 * max(0, o)), w.h); }), w: w.w, age: 0, a: m => al * min(1, m * 2.2), heat: .85, x: w.y * 9}]; }));
    if (g > -.03 && h < .16) { const k = seg(t, GRAB - .03, HIT) ** 1.7, hx = mix(L, 0, k), tx = min(L, hx + mix(.1, 2.6, seg(k, 0, .5)) * (1 - seg(h, 0, .10))); mv.p = [mix(G[0], P[0], k), mix(G[1], P[1], k)]; held.set(h < 0 ? 1.05 * smooth(seg(g, -.03, .02)) : 0); rob.draw([-.2, .2].map((o, i) => ({p: Array.from({length: N + 1}, (_, j) => on(mix(tx, hx, j / N), o * (.5 + .5 * (1 - j / N)), 3)), w: min(30, abs(tx - hx) * 22), age: 0, a: m => .8 * m * smooth(seg(g, -.03, .01)) * (1 - seg(h, -.01, .06)), heat: .7, x: i * 7}))); } else { rob.draw([]); held.set(0); }
    mine.set(h > 0 ? (.3 + 1.0 * exp(-h * 2.8)) * off : .5 * c * exp(-max(0, q) * 9)); const au = h > 0 ? 1.3 * smooth(seg(h, 0, .03)) * (exp(-h * 2.8) + .2) * off : 0; aura.on = au > .003; aura.set(A.at[0], A.at[1] - 4, 222 * A.k, 248 * A.k); aura.u.k = au;
    A.flash = h > 0 ? .85 * exp(-h * 7) : .3 * c * exp(-max(0, q) * 8); A.alpha = q > F1 * .5 && h < 0 ? .45 : 1; const st = z > 0 ? smooth(seg(z, 0, .03)) * (1 - smooth(seg(t, END - .7, END - .2))) : 0; C.tint = [1 - .48 * st, 1 - .46 * st, 1 - .40 * st]; C.flash = z > 0 ? .35 * exp(-z * 12) : 0;
  };
}
const build = tempo(act, [[0,0],[0.42,0.125],[0.465,0.17],[0.98,0.4],[1.2,0.5],[2.35,1.5]]);

return { info, build };
};
