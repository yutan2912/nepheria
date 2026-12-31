// 試す/enshutsu/utsusu.mjs が、VFX支部の「錨を下ろせ」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeIn, easeOut, blast, env, ground, stand, toward, aim, foe} = yobu("舞台");
const {PAL} = yobu("色");
const 雷 = yobu("部品_雷");
const 光 = yobu("部品_光");
const 水 = yobu("部品_水");
const {sigil} = yobu("部品_陣");
const {figure, chain} = yobu("部品_絵");
const {mark} = yobu("部品_印");
const {dash, slash, gleam, hop, attack, knock} = yobu("部品_駒");
const {sin, cos, exp, max, min, abs, PI} = Math;
const info = {sec: 3.2, stops: [[.917, .067]], HIT: .90};
function build(s) {
  const {A, B, C, D} = s.actor, HIT = .90, U = 7.5, V = 10.5, [ex, ey] = toward(), on = r => [U + ex * r, V + ey * r];
  const who = foe('C'), near = who ? Math.hypot(who[0] - U, who[1] - V) : 0, FAR = who ? near : 5, REACH = who ? .30 : .12;
  A.cell(U, V); C.cell(...on(FAR)); D.cell(U + 6, V - 4); B.cell(U - 3, V + 2.5);
  const base = stand(U, V), foot = ground(U, V), WET = who || [U + Math.round(ex * 1.2), V + Math.round(ey * 1.2)], RN = who ? near + REACH : 1.12 * Math.hypot(WET[0] - U, WET[1] - V);        // 殴りに来た敵のマスと、そこまでの遠さ
  const run = t => smooth(seg(t, .13, .42)) ** 1.15, swing = t => seg(t, .845, HIT) ** 1.4;
  sigil(s, {cell: [U, V], size: 3.5, emblem: '錨', T0: .14, HIT, T1: 2.4, pal1: PAL.海, pal2: PAL.金, seed: 4});
  光.crater(s, {cell: [U, V], T: HIT, size: 7.4, pal: PAL.海, pal2: PAL.青白, heat: .8, life: 2.0, cool: 1.0, seed: 2});
  光.glow(s, {cell: [U, V], T: HIT, r: 5, pal: PAL.海, pal2: PAL.青白, life: 1.3, seed: 3});
  水.pool(s, {cells: [[U, V, HIT + .06], ...(who === null ? [] : [[...WET, HIT + .13]])], out: 2.85, zap: who === null ? [] : [{cell: WET, T: 1.26, end: 2.8, r: 1.4, k: 1.2}], burst: .7, seed: 5});
  const shade = s.decal({cell: [U, V], size: 1, layer: 'floor', u: {k: 0, w: .3}, frag: `vec4 fx(vec2 p){float r=length(p)+noise(p*3.)*.10,d=smoothstep(1.,1.-w,r);return vec4(vec3(0.,.010,.045)*d*k,d*k);}`});
  const SIZE = 350, landY = foot[1] - SIZE * .40 - 4, hang = 372, ax = foot[0] - 10, pull = t => smooth(seg(t, .72, .84)) * 30;
  const ay = t => t < HIT ? landY - (hang + pull(t)) * (1 - seg(t, .846, HIT) ** 1.7) : landY + 8 * exp(-(t - HIT) * 9) * cos((t - HIT) * 46);
  const fall = s.quad({size: 10, layer: 'floor', u: {k: 0}, frag: `vec4 fx(vec2 p){float y=p.y*.5+.5,w=.62+.2*y,x=abs(p.x)/w,l=noise(vec2(p.x*17.,y*1.3+t*2.))*.6+noise(vec2(p.x*46.,y*2.2))*.5;float b=smoothstep(1.,.35,x)*smoothstep(1.,.55,y)*smoothstep(0.,.08,y)*smoothstep(.34,.82,l+.12*y);
    return vec4(mix(vec3(.05,.45,1.),vec3(.85,.98,1.),smoothstep(.6,1.,l))*b*k*1.7,b*k*.45);}`});
  figure(s, {name: '錨', at: t => [ax, ay(t)], size: SIZE, rot: t => t < HIT ? .045 * sin(t * 5.2) * (1 - swing(t)) - .03 * swing(t) : -.03, T0: .16, HIT, T1: 3.1, pal1: PAL.海, pal2: PAL.金, how: '霧散', layer: 'floor', seed: 6});
  chain(s, {path: t => { const y = ay(t) - SIZE * .47, sw = 34 * exp(-max(0, t - HIT) * 3) * sin(max(0, t - HIT) * 21); return [[ax, y], [ax + sw, mix(y, -120, .33)], [ax - sw * .6, mix(y, -120, .66)], [ax + 6, -120]]; }, link: 52, T0: .2, HIT, T1: 2.3, how: '爆散', layer: 'floor', pal1: PAL.海, pal2: PAL.金, seed: 7});
  if (who === undefined) dash(s, {at: t => { const p = stand(...on(mix(5, RN, run(t)))); return [p.x, p.y - 20]; }, t0: .13, t1: .42}); if (who !== null) gleam(s, {at: t => { const [x, y] = aim(-34, -26); return [C.at[0] + x, C.at[1] + y]; }, t0: 0, t1: .14});
  if (who !== null) slash(s, {by: C, to: A, t0: .40, HIT});
  光.shock(s, {cell: [U, V], T: HIT, r: 4.4, h: 80, life: 1.0, pal: PAL.海, pal2: PAL.青白, dust: [.70, .88, .96], thick: .28, warp: 9, seed: 8});
  光.nova(s, {at: [foot[0], foot[1] - 20], T: HIT, size: 800, life: .5, pal: PAL.青白, pal2: PAL.海, k: .6, up: .7, layer: 'floor', seed: 9});
  光.streaks(s, {at: [foot[0], foot[1] - 20], T: HIT, n: 250, reach: 640, w: .95, life: .6, pal: PAL.青白, pal2: PAL.海, up: .75, layer: 'floor', seed: 10});
  水.geyser(s, {cell: [U - 1.2, V - .35], T: HIT + .07, h: 350, w: .8, hold: .16, seed: 13}); 水.geyser(s, {cell: [U + 1.35, V - .75], T: HIT + .11, h: 320, w: .8, hold: .14, seed: 14});
  水.splash(s, {cell: [U - .9, V + .25], T: HIT + .05, size: 1.3, power: .7, seed: 15});
  if (who !== null) 水.splash(s, {cell: [WET[0] + .1, WET[1] + .1], T: HIT + .13, size: 1.8, power: 1.05, lit: t => .8 * seg(t, 1.2, 1.3), seed: 16});
  水.surge(s, {cell: [U, V], T: HIT + .04, r: 2.1, h: 60, seed: 17}); 水.mist(s, {cell: [U + .2, V + .1], T: HIT + .15, seed: 18});
  const m = mark(s, {actor: C, on: [[1.27, 2, '水']], fly: .27, set: [-.72, .86], spin: .08, seed: 19});
  if (who !== null) 雷.burstArcs(s, {t0: 1.30, at: C, n: 10, reach: 210, size: .8, flat: true, seed: 21}); if (who !== null) 雷.cling(s, {t0: 1.28, t1: 3.0, actor: C, power: .85, seed: 20});
  光.motes(s, {cell: [U + .3, V], T: 1.55, dur: .9, r: 1.5, h: 260, n: 110, bands: 0, pal: PAL.海, pal2: PAL.青白, seed: 22});
  const jolt = t => { const q = t - HIT; return q < 0 ? [0, 0] : [9 * exp(-q * 8) * sin(q * 68), 26 * exp(-q * 7) * cos(q * 41)]; };
  return t => {
    const q = t - HIT, sh = jolt(t); s.shake(...sh); s.dim(.55 * smooth(seg(t, .62, .84)) * (1 - seg(q, 0, .05)) + .42 * (q >= 0 ? exp(-q * 3.4) : 0), [foot[0], foot[1] - 60], 660);
    A.px(-sh[0], -sh[1] + 6 * smooth(seg(t, .55, .8)));
    const lean = smooth(seg(t, 0, .11)) * (1 - seg(t, .13, .2)), a = attack(t, {t0: .42, HIT}), n = knock(t, HIT), k = m.kick(t), up = hop(t, .12, .42);
    C.cell(...on(mix(FAR, RN, run(t)) - REACH * swing(t))); C.px(22 * lean + a[0] + n[0] + k[0], up + a[1] + n[1] + k[1]); C.turn(1, .16 * lean + .14 * up / 26 + a[2] + n[2]);
    const g = smooth(seg(t, .16, .74)); shade.on = q < .03; shade.move(U, V + .2, mix(5.4, 3.4, g) * (1 - .12 * swing(t))); shade.u.k = mix(.05, .74, g ** 1.5) * (1 - seg(q, 0, .02)); shade.u.w = mix(.95, .28, g);
    const f = seg(t, .846, .865) * (1 - smooth(seg(q, .02, .26))); fall.on = f > 0; if (f > 0) { const top = landY - hang - 60; fall.set(ax, (top + landY + 60) / 2, 300, landY + 60 - top); fall.u.k = f; }
  };
}

return { info, build };
};
