// 試す/enshutsu/utsusu.mjs が、VFX支部の「鉄皮」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth} = yobu("舞台");
const 術 = yobu("部品_術");
const {ghost} = yobu("部品_残像");
const {aura, gather} = yobu("部品_体");
const {rift} = yobu("部品_居合");
const {impact} = yobu("部品_当たり");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const edge = (who, len = 330, ang = -.62) => { const K = who.k, c = [who.at[0] + 6 * K, who.at[1] + 2 * K], u = [cos(ang), sin(ang)]; return {c, u, ang, p: m => [c[0] + u[0] * (m - .5) * len * K, c[1] + u[1] * (m - .5) * len * K]}; };
const info = {sec: 1.0, HIT: .15, stops: [[.20, .05]], light: .9, bloom: .32};
function build(s) {
  const {A, B} = s.actor, pal = PAL.鉄; A.cell(8.5, 8.5); 術.crowd(s, {C: [13.0, 6.6], D: [13.2, 10.8]}); B.cell(5.2, 5.8);
  const P = [...A.cellAt], K = A.k, HIT = .15, END = 1.0, [x0, y0] = A.at, rim = ghost(s, {who: A, pal, edge: pal.core, rim: 1, seed: 1, nb: 1}), gl = rift(s, {pal, seed: 2, half: 90 * K}), au = aura(s, A, pal), lit = 術.pool(s, {cell: P, R: 1.8, pal, seed: 3, dark: .25}), boom = impact(s, {pal, cell: P, at: [x0, y0], dir: [0, -1], T: HIT, pow: .6, n: 70, spread: 2.1, run: 0, R: 2.0, seed: 20});
  gather(s, A, {pal, seed: 10, n: 110, T1: HIT, R: 1.2, h: 46});
  return t => {
    const c = smooth(seg(t, 0, HIT - .01)), z = t - HIT, b = z > 0 ? exp(-z * 5) : 0, off = 1 - smooth(seg(t, END - .45, END - .04)), k = smooth(seg(z, .01, .24)), x = mix(-64, 64, k);
    s.dim(.20 * c * (1 - smooth(seg(t, .40, .85))), A.at, 230 * K); boom.set(t);
    gl.draw(z > 0 && z < .30 ? [{p: [[x0 + (x - 34) * K, y0 + 82 * K], [x0 + (x + 34) * K, y0 - 82 * K]], op: .13 * sin(PI * k), hot: 1.5, a: sin(PI * min(1, k * 1.02)) ** .6, x: 1}] : []);
    rim.set(A.at, K, {k: (.6 * c * (z < 0 ? 1 : 0) + (z > 0 ? .8 + 1.0 * b : 0)) * off, op: 1, sl: 0}); au.set((.5 * c * (z < 0 ? 1 : 0) + (z > 0 ? .35 + 1.0 * b : 0)) * off, 226, 254); lit.set((.3 * c * (z < 0 ? 1 : 0) + (z > 0 ? .2 + .7 * b : 0)) * off); A.flash = z > 0 ? .8 * exp(-z * 9) : .15 * c;
  };
}

return { info, build };
};
