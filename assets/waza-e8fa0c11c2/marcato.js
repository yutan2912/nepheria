// 試す/enshutsu/utsusu.mjs が、VFX支部の「マルカート」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, blast, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const 流 = yobu("部品_流");
const {sand, onLine} = yobu("部品_音");
const {AURA} = yobu("部品_脈");
const {tempo} = yobu("部品_間");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot} = Math, TAU = PI * 2;
const info = {sec: 1.85, HIT: .86, light: .8, bloom: .27};
function act(s) {
  const {A, B, C, D} = s.actor; A.cell(8.5, 8.5); B.cell(4.6, 10.9); C.cell(12.9, 7.4); D.cell(13.8, 4.6);
  const [U, V] = A.cellAt, K = A.k, pal = PAL.付与, BEAT = [.04, .28, .48], HIT = .72, GO = .655, END = 1.6, NM = [[2, 5], [3, 7], [5, 8]];        // 板が震えて出来る模様。細かい物ほど高い音
  const sd = sand(s, {cell: [U, V], R: 1.95, pal, seed: 2}), suck = 流.rays(s, {cell: [U, V], R: 2.3, pal, seed: 3, fall: .9, bend: .25, hot: 1.05}), pool = 術.pool(s, {cell: [U, V], R: 1.5, pal, seed: 4, dark: .25});
  const aura = s.quad({size: 10, layer: 'floor', frag: AURA, u: {k: 0, ...流.palU(pal)}}), hum = s.quad({size: 10, layer: 'front', frag: AURA, u: {k: 0, ...流.palU(pal)}});
  火.motes(s, 330, 5, r => { const q = NM.map(nm => onLine(nm, sd.R, r)), p = [[q[0][0] * .82, q[0][1] * .82], ...q], dt = .025 * r(), z = 3 + 5.5 * r() ** 2, tw = 20 + 30 * r(), ph = r() * TAU, e = .03 * r(); return t => { if (t < BEAT[0] || t > HIT + .005) return null; let x = p[1][0], y = p[1][1], mv = 0; for (let i = 0; i < 3; i++) { const k = blast(t - BEAT[i] - dt, 17); if (t > BEAT[i] + dt) { x = mix(p[i][0], p[i + 1][0], k); y = mix(p[i][1], p[i + 1][1], k); mv = 1 - k; } } const j = seg(t, GO - e, HIT) ** 2.2, [X, Y] = ground(U + x * (1 - j), V + y * (1 - j)); return {x: X, y: Y - 44 * K * j * j, size: z, stretch: t < GO ? .55 : 1.7, hot: .62 + .4 * mv + .3 * sin(t * tw + ph) * (1 - j) + .4 * j, gain: 1.9 * smooth(seg(t, BEAT[0], BEAT[0] + .05)) * (.6 + .4 * sin(t * tw + ph))}; }; }, {pal, layer: 'floor'});
  return t => {
    const z = t - HIT, off = 1 - smooth(seg(t, END - .45, END - .04)); let b = -1; for (let i = 0; i < 3; i++) if (t >= BEAT[i]) b = i; const q = b < 0 ? 0 : t - BEAT[b], w = [.72, .9, 1.15][max(0, b)], col = seg(t, GO, HIT) ** 1.6;
    sd.set(b < 0 || z > .02 ? 0 : w * (.72 + .75 * exp(-q * 9)) * (b ? 1 : smooth(seg(q, 0, .05))), {a: NM[max(0, b - 1)], b: NM[max(0, b)], mk: b < 1 ? 1 : smooth(seg(q, 0, .075)), blur: exp(-q * 20), sc: 1 - .93 * col, hot: 1 + .5 * col});
    suck.set(z < 0 ? 1.2 * seg(t, GO - .03, HIT) : 1.2 * exp(-z * 14), {go: mix(2.2, .9, col), flow: 30 * max(0, t - GO + .05) ** 1.5, core: z < 0 ? col : exp(-z * 9)});
    pool.set(z < 0 ? (b < 0 ? 0 : .55 * w * exp(-q * 6) + .12 * b) : (.32 + .9 * exp(-z * 3)) * off);
    const tr = .62 + .38 * (sin(t * 95) > 0), au = z > 0 ? 1.4 * smooth(seg(z, 0, .03)) * (exp(-z * 3.2) + .30 * tr) * off : 0; aura.on = au > .003; aura.set(A.at[0], A.at[1] - 4, 218 * K, 244 * K); aura.u.k = au; hum.on = z > 0; hum.set(A.at[0], A.at[1], 128 * K, 128 * K); hum.u.k = z > 0 ? .30 * tr * off * (1 - exp(-z * 12)) : 0;
    A.flash = z > 0 ? .95 * exp(-z * 7) + .10 * tr * off : b < 0 ? 0 : .34 * w * exp(-q * 11); A.px(z > 0 ? 1.1 * sin(t * 190) * off * exp(-z * .8) : 0, 0);
  };
}
const build = tempo(act, [[0,0],[0.05,0.04],[0.33,0.28],[0.58,0.48],[0.86,0.72],[1.85,1.6]]);

return { info, build };
};
