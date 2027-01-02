// 試す/enshutsu/utsusu.mjs が、VFX支部の「踏み換え」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, ground, stand} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {ghost, tile} = yobu("部品_残像");
const {tempo} = yobu("部品_間");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs} = Math, TAU = PI * 2, F1 = 1 / 60;
const {PAL: スゥ} = yobu("部品_スゥ色");
const info = {sec: 1.65, HIT: .44, light: .8, bloom: .26};
function act(s) {
  const {A, B, C, D} = s.actor, T = 術.ally(s); A.cell(5.5, 8.5); T.cell(9.5, 8.5); if (T !== C) C.cell(13.2, 6.4); D.cell(13.8, 10.4);
  const P = [...A.cellAt], Q = [...T.cellAt], gap = [Q[0] - 9.5, Q[1] - 8.5],          // 渡された味方のマスへのずれ。T.cell() が自分で足すので、入れ替えた後は引いて渡す
     pal = スゥ.藍, edge = スゥ.真鍮.mid, CUT = 10 * F1, LAND = CUT + 2 * F1, END = 1.2, L = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, e = [(Q[0] - P[0]) / L, (Q[1] - P[1]) / L], run = (m, o = 0) => ground(mix(P[0], Q[0], m) - e[1] * o, mix(P[1], Q[1], m) + e[0] * o);
  const ends = [[P, T, A, 2], [Q, A, T, 3]].map(([c, comes, goes, i]) => ({c, q: stand(...c), g: 術.warpGrid(s, {cell: c, R: 1.9, seed: i}), f: tile(s, {cell: c, pal, edge, seed: i + 2}), out: ghost(s, {who: goes, pal, edge, seed: i + 4, nb: 8}), in_: ghost(s, {who: comes, pal, edge, seed: i + 6, nb: 8}), dbl: ghost(s, {who: comes, pal, edge, seed: i + 8, nb: 8, layer: 'floor'})}));
  const tr = 火.trail(s, {pal: スゥ.藍, layer: 'floor', seed: 5, max: 900}), tb = 火.trail(s, {pal: スゥ.真鍮, layer: 'floor', seed: 6, max: 900});
  火.motes(s, 150, 7, (r, i) => { const o = ends[i % 2], late = i % 3 === 0, sd = r() < .5 ? -1 : 1, v = 26 + 92 * r(), h = (r() - .5) * 62, t0 = (late ? LAND : CUT - .02) + .03 * r(), l = .16 + .28 * r(), z = 2.5 + 5 * r() ** 2; return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; return {x: o.q.x + sd * (16 + v * blast(t - t0, 9)), y: o.q.y + h, size: z, stretch: 2.4, hot: 1 - .6 * j, gain: 2.1 * (1 - j)}; }; }, {pal: スゥ.藍});
  火.motes(s, 120, 8, r => { const m = .08 + .84 * r(), t0 = CUT + F1 + .05 * r(), l = .22 + .4 * r(), z = 2.6 + 5.5 * r() ** 2, o = (r() - .5) * .5, up = 14 + 70 * r(), dr = (r() - .5) * .9 / L; return t => { const q = t - t0, j = q / l; if (j <= 0 || j >= 1) return null; const [x, y] = run(m + dr * blast(q, 5), o); return {x, y: y - up * easeOut(j), size: z, stretch: 2, hot: 1.05 - .6 * j, gain: 2.1 * (1 - j)}; }; }, {pal: スゥ.藍});
  return t => {
    const q = t - CUT, z = t - LAND, c = smooth(seg(t, 0, CUT)), off = 1 - smooth(seg(t, END - .6, END - .06)), land = z > -F1 * .5, gone = q > F1 * .5 && !land, back = smooth(seg(z, 0, .085));
    for (const o of ends) { o.g.set(smooth(seg(t, 0, .07)) * (1 - smooth(seg(t, LAND + .12, LAND + .62))), {amt: z < 0 ? 1.1 * c ** 1.6 : -.55 * exp(-z * 5) * cos(z * 11), tw: 0, sz: z < 0 ? .7 - .3 * c : .5, in_: z < 0 ? .3 + .5 * c : .75 * exp(-z * 3.4), rg: z > 0 ? 1.9 * blast(z, 5) : -1, rk: z > 0 ? .45 * exp(-z * 5) : 0});
      o.f.set(z < 0 ? .85 * c : (1.15 * exp(-z * 2.2) + .1) * off, 1.2); const cut = smooth(seg(t, CUT - .05, CUT + F1)); o.out.set([o.q.x, o.q.y], o.q.k, {k: !land && t > CUT - .05 ? .5 + .6 * cut : 0, op: gone ? .55 : 1, sl: .85 * cut}); o.in_.set([o.q.x, o.q.y], o.q.k, {k: land ? 1.15 * exp(-max(0, z - .06) * 6) * off : 0, op: 1, sl: .8 * (1 - back)}); const dk = z > .05 ? (.12 + .45 * exp(-(z - .05) * 3.4)) * off : 0; o.dbl.set([o.q.x + 8 * sin(t * 6) * o.q.k, o.q.y], o.q.k, {k: dk, op: 1, sl: .06}); }
    const a = q > F1 * .5 ? 1 - smooth(seg(t, LAND + .02, LAND + .30)) : 0, mk = (o, w, h) => ({p: Array.from({length: 27}, (_, i) => { const m = mix(.06, .94, i / 26); return run(m, o * sin(m * PI) + .04 * sin(m * 15 - t * 40)); }), w: x => w * max(.05, sin(x * PI)) ** .6, c: [h, a, 0, 0]}); tr.draw(a > .01 ? [mk(0, 92, .95), mk(.24, 36, .8), mk(-.24, 36, .8)] : []); tb.draw(a > .01 ? [mk(.38, 18, .9), mk(-.38, 18, .9)] : []);
    A.cell(...(land ? Q : P)); T.cell(...(land ? [P[0] - gap[0], P[1] - gap[1]] : [9.5, 8.5])); for (const x of [A, T]) { x.alpha = gone ? 0 : land ? mix(.25, 1, back) : 1 - .55 * smooth(seg(t, CUT - .04, CUT)); x.flash = land ? .6 * exp(-max(0, z) * 8) : .3 * c; }
  };
}
const build = tempo(act, [[0,0],[0.32,0.155],[0.345,0.172],[0.43,0.195],[0.49,0.24],[1.65,1.2]]);

return { info, build };
};
