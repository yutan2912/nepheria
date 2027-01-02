// 試す/enshutsu/utsusu.mjs が、VFX支部の「バッソ・コンティヌオ」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, foe} = yobu("舞台");
const 術 = yobu("部品_術");
const {singingSand, sandWalls} = yobu("部品_響砂");
const {PAL} = yobu("色");
const {sin, exp, max, min, hypot} = Math;
const info = {sec: 3.5, HIT: 1.18, HITS: [.26, .72, 1.18], stops: [], light: .8, bloom: .15};
function build(s) {
  for (const n of ['E', 'F']) if (s.actor[n] && Array.isArray(foe(n))) s.actor[n].cell(...foe(n));   // 3人目と4人目。アプリの舞台は、自分では置いてくれない
  const {A, B, C, D} = s.actor; A.cell(8.5, 8.5); const given = ['C', 'D', 'E', 'F'].map(foe).filter(Array.isArray); if (!given.length) { B.cell(4.5, 10.5); C.cell(13.6, 6.5); D.cell(14.5, 9.5); } else for (const n of ['C', 'D']) if (Array.isArray(foe(n))) s.actor[n].cell(...foe(n));
  const pal = {...PAL.弦, deep: [.34, .17, .10]}, N = [.26, .72, 1.18], HIT = 1.18, END = 3.5, me = [...A.cellAt], K = A.k, all = [me, ...(given.length ? given : [B.cellAt])].map(c => [[c[0], c[1]], HIT + .035 + .032 * hypot(c[0] - me[0], c[1] - me[1])]), [hx, hy] = A.at;
  const sand = singingSand(s, {cell: me, R: 6.4, T: N, call: all, pal, seed: 3}), wall = sandWalls(s, {origin: me, cells: all, pal, seed: 4}), pool = 術.pool(s, {cell: me, R: 2.6, pal, seed: 5, dark: .1}), feet = all.slice(1).map(([c], i) => 術.pool(s, {cell: c, R: 1.5, pal, seed: 6 + i, dark: 0}));
  return t => {
    let hit = 0; N.forEach((T, i) => { const q = t - T; if (q >= 0) hit = max(hit, exp(-q * 6.5) * (.7 + .15 * i)); }); const sink = smooth(seg(t, 2.72, 3.30)), off = 1 - smooth(seg(t, 2.55, END - .1)), on = smooth(seg(t, 0, .40));
    s.dim(.60 * on * off, [hx, hy], 760 * K); sand.set({t, on: 7.2 * smooth(seg(t, .0, .46)), k: off, glow: .80 + .15 * smooth(seg(t, N[1], N[2])) - .32 * smooth(seg(t, 1.5, 2.3))}); wall.set({t, sink, k: 1 - smooth(seg(t, 3.1, END - .05))});
    pool.set((.10 * on + .30 * hit) * off); feet.forEach((f, i) => { const q = t - all[i + 1][1]; f.set(q < 0 ? 0 : (.16 + .34 * exp(-q * 5)) * off); }); A.flash = .10 * hit; if (!given.length) B.flash = t > all[1][1] ? .12 * exp(-(t - all[1][1]) * 7) : 0;
  };
}

return { info, build };
};
