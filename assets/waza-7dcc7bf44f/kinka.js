// 試す/enshutsu/utsusu.mjs が、VFX支部の「金貨の雨」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const 術 = yobu("部品_術");
const {leafRain, leafFloor, leafGather, gild} = yobu("部品_金箔");
const {sin, cos, exp, PI} = Math, TAU = PI * 2;
const info = {sec: 2.55, HIT: 1.36, HITS: [1.36], stops: [[1.375, .06]], light: .8, bloom: .17};
function build(s) {
  const {A, B, C, D} = s.actor, T = 術.ally(s); A.cell(5.5, 8.5); T.cell(10.5, 8.5); if (T !== C) C.cell(13.6, 6.4); D.cell(14.2, 10.6);
  const self = T === A || Math.hypot(T.cellAt[0] - A.cellAt[0], T.cellAt[1] - A.cellAt[1]) < .5, U = [...T.cellAt], K = T.k, pal = {core: [1, .98, .88], mid: [1, .80, .40], deep: [.34, .21, .07]}, HIT = 1.36, GO = 1.02;
  const rain = leafRain(s, {cell: U, a: .06, b: 1.0, pal, seed: 3}), floor = leafFloor(s, {cell: U, R: 2.4, pal, seed: 5}), come = leafGather(s, {cell: U, n: 6800, a: GO, hit: HIT, R: 2.15, pal, seed: 7}), echo = leafFloor(s, {cell: U, R: 2.7, pal, seed: 5}), coat = gild(s, {who: T, pal, seed: 4}), pool = 術.pool(s, {cell: U, R: 2.3, pal, seed: 2, dark: .15}), hand = 術.pool(s, {cell: () => A.cellAt, R: 1.0, pal, seed: 3, dark: .2});
  if (!self) 火.motes(s, 60, 4, r => { const a = r() * TAU, d = .4 + .7 * r(), t1 = .05 + .11 * r(), l = .12 + .05 * r(), z = 3 + 5 * r() ** 2, h = 70 * r(); return t => { const j = (t - t1 + l) / l; if (j <= 0 || j >= 1) return null; const k = d * (1 - j * j), [x, y] = ground(A.cellAt[0] + cos(a) * k, A.cellAt[1] + sin(a) * k); return {x, y: y - (h + (46 - h) * j), size: z, stretch: 1.8, hot: .6 + .4 * j, gain: 2 * sin(j * PI)}; }; }, {pal});
  return t => {
    const z = t - HIT, on = smooth(seg(t, .14, .55)), off = 1 - smooth(seg(t, 1.7, 2.5)), h = z < 0 ? 0 : exp(-z * 8);
    const al = z < 0 ? smooth(seg(t, HIT - .03, HIT)) : exp(-Math.max(0, z - .03) * 11);
    rain.set(t); floor.set({g: smooth(seg(t, .20, .84)), sw: -1.5 + 2.9 * smooth(seg(t, .48, 1.14)), up: seg(t, GO + .01, GO + .24) ** 1.3}); come.set(t); echo.set(z < 0 ? {g: 0} : {g: .97, al: .88, sw: .9, inn: 1, wv: .10 + 1.36 * (1 - (1 - seg(z, 0, .62)) ** 1.9), k: 1 - smooth(seg(z, .62, 1.10))}); coat.set({on: seg(t, HIT - .11, HIT - .005) ** 1.6, off: smooth(seg(t, 1.70, 2.26)), sw: -1.6 + 3.2 * smooth(seg(t, HIT + .05, HIT + .42)), al: .72 * al, ak: 1 - .21 * smooth(seg(z, .015, .05)) + .42 * smooth(seg(z, .08, .35)) - .20 * smooth(seg(z, .48, .80))});
    hand.set(.7 * smooth(seg(t, .02, .14)) * (1 - smooth(seg(t, .2, .46)))); pool.set((.16 * on + .55 * h) * off); s.dim(.42 * on * off, [T.at[0], T.at[1]], 430 * K); T.flash = 0; if (!self) A.flash = .2 * smooth(seg(t, .05, .14)) * (1 - smooth(seg(t, .18, .36)));
  };
}

return { info, build };
};
