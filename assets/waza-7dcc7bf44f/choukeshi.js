// 試す/enshutsu/utsusu.mjs が、VFX支部の「帳消し」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeOut, blast, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {AURA} = yobu("部品_脈");
const {murk} = yobu("部品_術式");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 1.6, HIT: .66, light: .8, bloom: .26};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(8.5, 8.5); B.cell(4.6, 10.9); C.cell(12.9, 7.4); D.cell(13.8, 4.6);
  const [U, V] = A.cellAt, K = A.k, [X, Y] = A.at, pal = PAL.干渉, GO = .32, HIT = .66, END = 1.6, top = .92, low = -.66;
  const m = murk(s, {pal, seed: 2}), grime = 流.fog(s, {cell: [U, V], R: 1.6, pal: {core: [.6, .5, .8], mid: [.20, .12, .32], deep: [.03, .015, .06]}, light: [0, 0, 0], seed: 3}), calm = 術.pool(s, {cell: [U, V], R: 1.7, pal, seed: 4, dark: .1}), aura = s.quad({size: 10, layer: 'floor', frag: AURA, u: {k: 0, ...流.palU(pal)}}), wash = 流.rays(s, {cell: [U, V], R: 2.1, pal, seed: 5, fall: 1.4, bend: .1, hot: .85});
  const line = t => mix(top, low, smooth(seg(t, GO, HIT)) * .55 + .45 * seg(t, GO, HIT) ** 1.6);
  火.motes(s, 120, 6, r => { const x = (r() - .5) * 2, h = mix(top, low, r()), l = .16 + .26 * r(), z = 2.4 + 4.2 * r() ** 2, dr = (r() - .5) * 20, dn = 22 + 46 * r(); let t0 = null; return t => { if (t0 === null) { let a = GO, b = HIT; for (let i = 0; i < 14; i++) { const c = (a + b) / 2; if (line(c) > h) a = c; else b = c; } t0 = a; } const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const w = 74 * sqrt(max(.05, 1 - (h * .9) ** 2)); return {x: X + (x * w + dr * j) * K, y: Y - (h * 108 - dn * j * j) * K, size: z, stretch: 1.7, hot: 1.0 - .6 * j, gain: 1.8 * (1 - j)}; }; }, {pal});
  火.motes(s, 34, 7, r => { const a = r() * TAU, d = .15 + .55 * r(), t0 = HIT + .05 + .4 * r(), l = .5 + .4 * r(), h = 40 + 90 * r(), z = 2.6 + 4 * r() ** 2; return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; const [x, y] = ground(U + cos(a) * d, V + sin(a) * d); return {x, y: y - h * easeOut(j), size: z, stretch: 1.3, hot: .9 - .4 * j, gain: 1.5 * sin(j * PI)}; }; }, {pal});
  return t => {
    const z = t - HIT, c = smooth(seg(t, .0, .26)), off = 1 - smooth(seg(t, END - .6, END - .05)), wy = t < GO ? 1.4 : line(t), run = t > GO - .03 && z < .05, jt = t < GO ? 1.6 * sin(t * 97) * sin(t * 61) * c : 0;
    m.set([X + jt * K, Y - 2], K, {k: z < 0 ? 1.0 * c : 0, wy, w: run ? 1.25 * smooth(seg(t, GO - .03, GO + .04)) * (1 - smooth(seg(z, -.03, .05))) : 0});
    grime.set(.8 * c * (1 - smooth(seg(t, HIT - .10, HIT + .04))), {go: 1.5, hole: -1, flow: .3 * t, lit: 0}); wash.set(z > -.04 ? .85 * smooth(seg(z, -.04, .03)) * exp(-max(0, z) * 5) : 0, {go: .5 + 1.5 * blast(max(0, z + .04), 6), hole: -.3 + 1.5 * smooth(seg(z, .03, .6)), flow: -.9 * blast(max(0, z + .04), 4), core: 0});
    calm.set(z > -.05 ? (.95 * smooth(seg(z, -.05, .08)) * exp(-max(0, z) * 1.7) + .15) * off : 0); const au = z > -.1 ? (1.0 * smooth(seg(z, -.1, .12)) * exp(-max(0, z - .1) * 1.6) + .12) * off : 0; aura.on = au > .003; aura.set(X, Y - 4, 222 * K, 250 * K); aura.u.k = au;
    const dk = .42 * c * (1 - smooth(seg(t, GO + .05, HIT))); A.tint = [1 - dk * .9, 1 - dk, 1 - dk * .55]; A.px(jt * .8, 0); A.flash = z > -.06 ? .5 * smooth(seg(z, -.06, .02)) * exp(-max(0, z) * 4) : 0;
  };
}

return { info, build };
};
