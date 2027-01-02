// 試す/enshutsu/utsusu.mjs が、VFX支部の「バッソ・コンティヌオ」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, easeOut, foe, ground} = yobu("舞台");
const 火 = yobu("部品_火煙");
const {strings, fence} = yobu("部品_音");
const {tempo} = yobu("部品_間");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot} = Math, TAU = PI * 2;
const info = {sec: 3.2, HIT: .56, light: .8, bloom: .26};
function act(s) {
  for (const n of ['E', 'F']) if (s.actor[n] && Array.isArray(foe(n))) s.actor[n].cell(...foe(n));   // 3人目と4人目。アプリの舞台は、自分では置いてくれない
  const {A, B, C, D} = s.actor; A.cell(8.5, 8.5); const given = ['C', 'D', 'E', 'F'].map(foe).filter(Array.isArray); if (!given.length) { B.cell(4.5, 10.5); C.cell(13.6, 6.5); D.cell(14.5, 9.5); } else for (const n of ['C', 'D']) if (Array.isArray(foe(n))) s.actor[n].cell(...foe(n));
  const pal = PAL.弦, GO = .14, END = 2.3, SP = .030, me = [...A.cellAt], all = [me, ...(given.length ? given : [B.cellAt])].map(c => ({c: [c[0], c[1]], t: GO + .05 + SP * hypot(c[0] - me[0], c[1] - me[1]) * 1.25}));
  const wide = strings(s, {cell: me, R: 6.6, pal, seed: 2, T0: GO, sp: SP, fa: .52}), near = all.map((o, i) => ({o, d: strings(s, {cell: o.c, R: i ? 1.9 : 2.3, pal, seed: 3 + i, T0: o.t - .04, sp: .03, fa: .35}), f: fence(s, {cell: o.c, pal, seed: 1 + i, h: 106})}));
  for (const [i, o] of all.entries()) 火.motes(s, 46, 20 + i, r => { const e = Math.floor(r() * 4), m = r() - .5, [x0, y0] = ground(o.c[0] + (e % 2 ? (e > 1 ? .47 : -.47) : m * .94), o.c[1] + (e % 2 ? m * .94 : e ? .47 : -.47)), t0 = o.t + .05 + 1.0 * r(), l = .25 + .35 * r(), z = 2.5 + 4 * r() ** 2, h = 20 + 62 * r(); return t => { const j = (t - t0) / l; if (j <= 0 || j >= 1) return null; return {x: x0 + 5 * sin(t * 60 + x0) * (1 - j), y: y0 - h * (.4 + .6 * easeOut(j)), size: z, stretch: 1, hot: .95 - .5 * j, gain: 1.7 * (1 - j)}; }; }, {pal});
  return t => {
    const c = smooth(seg(t, 0, GO)), q = t - GO, hold = 1 - smooth(seg(t, END - .75, END - .1));
    wide.set(q > 0 ? .85 * hold * (1 - .65 * smooth(seg(q, .2, .9))) : 0, {amp: .30 * exp(-max(0, q) * .9) + .05, hum: .85 * exp(-max(0, q) * .8)});
    for (const {o, d, f} of near) { const z = t - o.t; d.set(z > -.04 ? 1.15 * hold : 0, {amp: .34 * exp(-max(0, z) * .8), hum: 1.1}); const up = easeOut(seg(z, 0, .16)) * (1 - smooth(seg(t, END - .62, END - .12))); f.set(z > 0 ? 1 : 0, {up, amp: .46 * exp(-z * .9) + .08, hot: 1.0 * exp(-z * 5) + .26}); }
    A.flash = q < 0 ? .25 * c : .6 * exp(-q * 7); if (!given.length) B.flash = t > all[1].t ? .5 * exp(-(t - all[1].t) * 7) : 0;
  };
}
const build = tempo(act, [[0,0],[0.28,0.14],[0.56,0.34],[3.2,2.3]]);

return { info, build };
};
