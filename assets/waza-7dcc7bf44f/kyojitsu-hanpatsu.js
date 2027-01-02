// 試す/enshutsu/utsusu.mjs が、VFX支部の「虚実_反発」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, ground, foe} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {AURA} = yobu("部品_脈");
const {sheen} = yobu("部品_幕");
const {wall, floorLight, seam} = yobu("部品_壁");
const {impact} = yobu("部品_当たり");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const {wedge} = yobu("部品_楔");
const info = {sec: 2.2, HIT: .52, HITS: [.30, .52, .68], stops: [[.325, .08], [.70, .10]], light: .9, bloom: .32};
function build(s) {
  for (const n of ['E', 'F']) if (s.actor[n] && Array.isArray(foe(n))) s.actor[n].cell(...foe(n));   // 3人目と4人目。アプリの舞台は、自分では置いてくれない
  const {A, B, C, D} = s.actor, E = s.actor.E; A.cell(5.5, 8.5); C.cell(10.5, 8.5); const given = [foe('D'), foe('E')].filter(Array.isArray); if (given.length) { D.cell(...(foe('D') ?? given[0])); B.cell(4.2, 6.1); } else { B.cell(9.5, 9.5); D.cell(13.4, 6.4); }
  const pal = PAL.付与, POP = .52, SHUT = .68, END = 2.2, HS = 196, Q = [...C.cellAt], pals = (given.length ? given : [B.cellAt]).map(c => [c[0], c[1]]), w = wedge(s, {A, C, pal, seed: 2, deep: [.40, .46]}), cast = sheen(s, {cell: Q, R: 3.4, pal, seed: 12, lim: 2.9, even: .7}), aura = s.quad({size: 10, layer: 'floor', frag: AURA, u: {k: 0, ...流.palU(pal)}}), old = 流.band(s, {pal, seed: 13, er: 0, core: 1.6, full: .7, wpx: 26, taper: [.4, .4], thin: [.02, .02]}), dust = 流.fog(s, {cell: Q, R: 2.8, pal: PAL.砂, light: pal.mid, seed: 14});
  const W = pals.map((c, i) => { const gw = wall(s, {cell: c, style: 'A', seed: 3 + i, R: 1.62, TH: .56, h: HS}); return {c, gw, lit: 術.pool(s, {cell: c, R: 2.0, pal, seed: 28 + i, dark: .25}), fl: floorLight(s, {cell: c, w: gw, seed: 3 + i}), sm: seam(s, {cell: c, w: gw, h: HS, seed: 3 + i})}; });
  const pop_ = impact(s, {pal, cell: Q, at: [C.at[0], C.at[1]], dir: [0, 1], T: POP, pow: 1.25, n: 0, run: 0, R: 3.6, seed: 70}), mid = [(A.at[0] + 2 * C.at[0]) / 3, C.at[1]], SP = hypot(C.at[0] - A.at[0], C.at[1] - A.at[1]);
  火.motes(s, 300, 15, r => { const a = r() * TAU, v = .6 + 2.6 * r() ** 1.2, l = .25 + .45 * r(), z = 2.8 + 5.5 * r() ** 2, h = 4 + 50 * r() ** 2; return t => { const q = t - POP, j = q / l; if (j <= 0 || j >= 1) return null; const k = .3 + v * blast(q, 6), [x, y] = ground(Q[0] + cos(a) * k, Q[1] + sin(a) * k); return {x, y: y - h * (1 - .5 * j), size: z, stretch: 2.3, hot: 1.05 - .55 * j, gain: 2 * (1 - j)}; }; }, {pal, layer: 'floor'});
  return t => {
    s.dim(.32 * smooth(seg(t, .02, .2)) * (1 - smooth(seg(t, SHUT + .45, SHUT + 1.15))), mid, SP * .42 + 230 * C.k); pop_.set(t); const y = t - POP, hum = seg(t, .30, POP), off = 1 - smooth(seg(t, END - .6, END - .04)), {jolt} = w.draw(t, {scarK: y > 0 ? exp(-y * 5) : 1}), pop = y > 0 ? exp(-y * 6) : 0, K = C.k, b = C.at, H = 42 * K, pre = smooth(seg(t, .02, .2)) * (y > 0 ? exp(-y * 5) : 1), gap = (3 + 9 * hum * (y < 0 ? 1 : 0) + 34 * (y > 0 ? blast(y, 10) : 0)) * K;
    old.draw(pre > .01 ? [{p: Array.from({length: 11}, (_, i) => [b[0] + gap + 2 * sin(i * 1.7) * K, b[1] + mix(-H, H, i / 10)]), w: 24 * K, age: 0, a: pre, heat: .9 + .7 * hum + .8 * pop}] : []); C.px((C.dx ?? 0) + (y < 0 ? 3.2 * hum * sin(t * 190) : w.d[0] * 9 * pop), 0); C.flash = max(.85 * jolt, .95 * pop, .3 * pre * (y < 0 ? 1 : 0));
    cast.set(y > 0 ? (1.45 * exp(-y * 3.2)) : .35 * pre + .8 * hum ** 2 * (t > .3 ? 1 : 0), {r: y > 0 ? .3 + 1.5 * blast(y, 6) : .3, wi: y > 0 ? .5 + .6 * blast(y, 6) : .4, wo: y > 0 ? .55 : .5, hot: .9 + .7 * pop}); const au = .7 * pre + .9 * hum * (y < 0 ? 1 : 0) + 1.3 * pop; aura.on = au > .003; aura.set(b[0], b[1], 232 * K, 256 * K); aura.u.k = au; dust.set(y > 0 ? .55 * smooth(seg(y, 0, .04)) * (1 - smooth(seg(y, .15, .6))) : 0, {go: 2.5 * blast(max(0, y), 6), hole: .1 + 1.6 * smooth(seg(y, .05, .55)), flow: blast(max(0, y), 4), lit: .9 * exp(-max(0, y) * 5)});
    const q = t - SHUT, on = q >= 0, go = seg(t, POP + .06, SHUT); for (const o of W) { o.gw.set({k: smooth(seg(t, POP + .01, POP + .07)) * off, far: .78, of: on ? 0 : mix(1.25, .80, smooth(seg(t, POP, POP + .08))) * (1 - go ** 2.3), smr: on ? .8 * exp(-q * 16) : .3 + .6 * go, hot: on ? 1.25 * exp(-q * 3.4) : 0, cool: on ? 1 : .35, fil: on ? 1.1 * exp(-q * 1.1) : .2, pu: on ? 1.5 * easeOut(seg(q, 0, .42)) : -1}); o.fl.set({rail: on ? .8 * exp(-q * 18) : .9 * smooth(seg(t, POP, POP + .05)), tip: on ? 0 : mix(2.2, .5, go), ray: on ? 1.3 * exp(-q * 2.6) : 0, rg: on ? 2.2 * blast(q, 7) : 0, wv: on ? .9 * exp(-q * 3.2) : 0, wf: on ? 1.7 * blast(q, 4) : 0, cs: on ? .5 * smooth(seg(q, .05, .3)) * off : 0}); o.sm.set({hot: on ? 1.1 * exp(-q * 6) : 0, up: on ? blast(q, 8) : 0, fan: on ? 1.5 * exp(-q * 3.6) : 0}); o.lit.set((.2 * smooth(seg(t, POP, SHUT)) + (on ? .45 * exp(-q * 2.4) + .12 : 0)) * off); }
    const f = q => q > 0 ? .5 * exp(-q * 6) : 0; if (given.length) { if (Array.isArray(foe('D'))) D.flash = f(q); if (E && Array.isArray(foe('E'))) E.flash = f(q); } else B.flash = f(q);
  };
}

return { info, build };
};
