// 試す/enshutsu/utsusu.mjs が、VFX支部の「グリアウスミス」から作った。ここは直さない
export default (yobu) => {
const {seg, mix, smooth, easeIn, easeOut, blast, env, ground, aim, foe, charge} = yobu("舞台");
const {PAL} = yobu("色");
const 雷 = yobu("部品_雷");
const 光 = yobu("部品_光");
const {sigil, seal} = yobu("部品_陣");
const {figure} = yobu("部品_絵");
const {mark} = yobu("部品_印");
const info = {sec: 2.9, stops: [[.835, .033], [.935, .067]], HIT: .90};
function build(s) {
  const {A, B, C, D} = s.actor, HIT = .90, JUMP = 1.12, LAND = 1.44, half = Math.PI / 2;
  const lit = charge('C') !== 0, jump = lit && foe('D') !== null;
  A.cell(5.5, 8.5); C.cell(11.5, 8.5); D.cell(14.5, 5.9); B.cell(3.2, 11.6);   // Dは銛の線の上に置かない(2人とも貫いたように見えるので)
  const FIRE = .82, PULL = 128, a0 = A.at.slice(), c0 = C.at.slice(), [gx, gy] = aim(26, -58), [hx, hy] = aim(-64, -8), G0 = [a0[0] + gx, a0[1] + gy], G1 = [c0[0] + hx, c0[1] + hy], WAY = Math.hypot(G1[0] - G0[0], G1[1] - G0[1]);
  const near = WAY < 330, ang = near ? Math.atan2(c0[1] - a0[1], c0[0] - a0[0]) : Math.atan2(G1[1] - G0[1], G1[0] - G0[0]), ux = Math.cos(ang), uy = Math.sin(ang); if (near) { const d = 330; G0[0] = G1[0] - ux * d; G0[1] = G1[1] - uy * d; }
  const line = d => [G0[0] + ux * d, G0[1] + uy * d], FAR = Math.hypot(G1[0] - G0[0], G1[1] - G0[1]), muzzle = line(150);
  const arcPt = (p, q, h, x) => [mix(p[0], q[0], x), mix(p[1], q[1], x) - h * 4 * x * (1 - x)], path2 = x => arcPt([C.at[0], C.at[1] - 10], [D.at[0], D.at[1] - 8], 190, x);
  const chain = (path, n, o) => { for (let i = 0; i < n; i++) 雷.bolt(s, {hit: 0, ...o, t0: o.t0 + i / 120, from: () => path(i / n), to: () => path((i + 1) / n), seed: o.seed + i * 5}); };
  const run = t => t < FIRE ? -PULL * smooth(seg(t, .46, .74)) + (t > .60 ? Math.sin(t * 190) * 2.6 * seg(t, .60, .80) : 0) : mix(-PULL, FAR, seg(t, FIRE, HIT));
  sigil(s, {cell: () => A.cellAt, size: 3.5, emblem: '雷鳴', T0: 0, HIT: FIRE, T1: 2.3, seed: 2});
  seal(s, {at: muzzle, to: c0, away: 0, size: 290, emblem: '雷鳴', T0: .16, HIT: FIRE, T1: FIRE + .6, seed: 3});
  光.gather(s, {at: t => line(run(t) + 60), T: .76, dur: .66, r: 360, n: 360, core: .22, seed: 3});
  雷.cling(s, {t0: .1, t1: .84, actor: A, power: .8, seed: 5});
  figure(s, {name: '銛', at: t => line(run(t)), size: 460, rot: ang, T0: .10, HIT: .56, T1: HIT + 1.145, pal1: {...PAL.金, deep: PAL.海.mid}, pal2: PAL.海, how: '爆散'});
  光.flash(s, {at: muzzle, T: FIRE, size: 380, life: .05, seed: 60}); 光.nova(s, {at: muzzle, T: FIRE + .01, size: 520, life: .34, up: 0, k: .9, pal: PAL.金, pal2: PAL.海, seed: 61});
  光.spear(s, {from: muzzle, to: [c0[0], c0[1] - 6], T: HIT, over: 120, w: 130, fly: .10, life: .55, pal: PAL.金, pal2: PAL.海, bits: 130, seed: 62});
  雷.bolt(s, {t0: FIRE + .01, from: muzzle, to: C, size: 1.7, strikes: 4, rough: .055, branches: 9, hit: 0, seed: 7});
  const spray = (T, at, dir, open, n, v0, life, seed) => s.particles(n, seed, (r, i) => { const a = dir + (r() + r() - 1) * open, v = v0 * (.25 + r() ** 1.4), z = 4 + r() ** 2 * 15, l = life * (.45 + .6 * r()), c = i % 3 ? PAL.海 : PAL.金, side = (r() - .5) * 46;
    return t => { const q = t - T; if (q <= 0 || q > l) return null; const j = q / l, d = v * blast(q, 7); return {x: at[0] + Math.cos(a) * d - Math.sin(dir) * side, y: at[1] + Math.sin(a) * d + Math.cos(dir) * side + 60 * q * q, size: z * (2 - j), wide: z * (1 - .6 * j), stretch: 3.6, color: j < .25 ? c.core : c.mid, gain: 2.2 * (1 - j) ** 1.2}; }; });
  spray(FIRE, line(-190), ang + Math.PI, .55, 110, 330, .5, 63);                // 反動の噴き戻し(Aの後ろへ)
  spray(HIT + .03, [c0[0] + 30, c0[1] - 10], ang, .5, 190, 620, .6, 64);   // 突き抜けた勢い(Cの奥へ)
  [[215, 0, 1.45], [335, .022, 1.2], [455, .044, .95]].forEach(([d, dt, k], i) => { const T = FIRE + .02 + dt, m = s.quad({size: 10, frag: `vec4 fx(vec2 p){vec2 q=vec2(p.x*2.6,p.y);float r=length(q),n=noise(vec2(atan(q.y,q.x)*3.,sd))*.5+noise(vec2(atan(q.y,q.x)*9.,sd+a*4.))*.5,R=.42+.46*g,w=.16*(1.-a)+.02;
      float b=smoothstep(w,0.,abs(r-R)*(1.+n))*smoothstep(a*1.1-.25,a*1.1+.1,n),h=smoothstep(w*3.,0.,abs(r-R))*.35;return vec4((mix(c2,c1,b)*b*3.4+c2*h*1.5)*k*(1.-a*a),b*.5*(1.-a)*k);}`, u: {a: 0, g: 0, k: 1.1, sd: i * 3.7 + 1, c1: PAL.金.core, c2: PAL.海.mid}});
    s.tick(t => { const q = t - T, a = q / .42; m.on = q >= 0 && a < 1; if (!m.on) return; const e = line(d + 60 * blast(q, 6)), z = 300 * k; m.u.a = a; m.u.g = blast(q + .015, 13); m.set(e[0], e[1], z * .62, z, ang); }); });
  const o = {actor: C, pal: PAL.金, pal2: PAL.海}, B1 = HIT + .05;
  光.crater(s, {...o, T: B1, size: 5.0, life: 1.7, cool: .8, seed: 31}); 光.glow(s, {...o, T: B1, r: 4.2, life: 1.0, seed: 32}); 光.crawl(s, {...o, T: B1, r: 3.6, life: .8, seed: 33});
  光.shock(s, {...o, T: B1, r: 3.0, h: 60, life: .8, dust: [.34, .52, .78], thick: .30, warp: 10, seed: 34});
  光.nova(s, {...o, T: B1, size: 800, life: .62, k: 1.05, seed: 35}); 光.streaks(s, {...o, T: B1, n: 280, reach: 520, w: .95, life: .7, seed: 36}); 光.arcs(s, {...o, T: B1, n: 9, reach: 470, w: 46, life: .5, seed: 37});
  光.sparks(s, {...o, T: B1, n: 170, reach: 3.4, up: 560, life: 1.1, seed: 38}); 光.flash(s, {actor: C, T: HIT, size: 420, life: .05, seed: 39}); 光.flare(s, {...o, T: B1, size: 300, wide: 2.4, life: .24, seed: 40}); 光.embers(s, {...o, T: B1 + .12, n: 70, r: 1.7, h: 220, dur: .9, seed: 41});
  光.hurt(s, C, t => { const q = t - HIT; if (q < 0 || q > 1.6) return null; const w = q < .04 ? q / .04 : Math.exp(-(q - .04) * 3.6); return {flash: q < .1 ? 1 : Math.exp(-(q - .1) * 7), dx: 60 * w, dy: 7 * w - 16 * Math.sin(Math.PI * Math.min(1, q / .42)) * (q < .42)}; });
  雷.burstArcs(s, {t0: HIT + .05, at: C, n: 11, reach: 250, size: .95, seed: 10});
  const c = mark(s, {actor: C, on: [[0, 3, '始め']], burst: HIT + .035, after: [[1.72, 1, '外']], t1: 2.75, seed: 11}), d = mark(s, {actor: D, on: jump ? [[LAND, 3, C]] : [], arc: 190, fly: .36, t1: 2.75, seed: 12});
  if (jump) {
  chain(path2, 4, {t0: JUMP, size: 1.55, strikes: 6, rough: .16, branches: 5, seed: 23});
  光.gather(s, {actor: D, T: LAND + .02, dur: .34, r: 230, n: 150, swirl: .7, core: .15, warp: 8, seed: 51});
  for (let i = 0; i < 3; i++) 雷.crawl(s, {t0: LAND + i * .07, at: D, reach: 1.5 + i * .55, roots: 5 + i * 2, size: .9, life: .55, seed: 52 + i});
  光.glow(s, {actor: D, T: LAND + .12, r: 3.0, life: 1.1, seed: 55}); 光.motes(s, {actor: D, T: LAND + .15, dur: .8, r: .8, h: 230, n: 90, bands: 3, w: 1, pal: PAL.金, pal2: PAL.海, seed: 56});
  雷.cling(s, {t0: LAND + .14, t1: LAND + .62, actor: D, power: 1.3, seed: 57});
  }
  光.smoke(s, {actor: C, T: B1 + .06, n: 14, r: 1.1, size: 170, rise: 170, life: 1.6, color: [.10, .17, .30], light: PAL.海.mid, glow: 1.1, hot: .25, op: .40, seed: 58});
  if (jump) for (const [T, z, k] of [[1.86, .8, 61], [2.16, .65, 62], [2.42, .5, 63]]) 雷.bolt(s, {t0: T, from: () => C.foot, to: () => D.foot, size: z, strikes: 2, rough: .16, branches: 6, hit: 0, layer: 'floor', seed: k});
  if (lit) 雷.cling(s, {t0: 0, t1: HIT, actor: C, power: .9, seed: 14}); if (jump) 雷.cling(s, {t0: LAND, t1: 2.75, actor: D, power: 1.1, seed: 15}); 雷.cling(s, {t0: 1.76, t1: 2.7, actor: C, power: .5, seed: 16});
  return t => {
    const q = t - HIT, C0 = C.at; s.dim(.58 * smooth(seg(t, .52, .76)) * (1 - seg(q, 0, .06)) + (q >= 0 ? .34 * Math.exp(-q * 3.6) : 0), C0, 640); if (q >= 0 && q < 1) s.shake(15 * Math.exp(-q * 8) * Math.cos(q * 47), 14 * Math.exp(-q * 7.5) * Math.cos(q * 40));
    const lean = 18 * smooth(seg(t, .46, .74)), kickA = t < FIRE ? 0 : 52 * Math.min(1, (t - FIRE) / .034) * Math.exp(-Math.max(0, t - FIRE - .10) * 3.8);
    A.px(-Math.max(lean * (1 - seg(t, FIRE, 1.5)), kickA), 3 * seg(t, .5, .74) * (1 - seg(t, FIRE, 1.2))); if (t >= FIRE && t < HIT) s.shake(-7 * (1 - seg(t, FIRE, HIT)), 0); C.px(...c.kick(t)); { const k = d.kick(t); D.px(k[0] * 1.8, k[1] * 1.8); }
  };
}

return { info, build };
};
