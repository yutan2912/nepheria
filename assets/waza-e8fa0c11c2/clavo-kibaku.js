// 試す/enshutsu/utsusu.mjs が、VFX支部の「クラボ_起爆」から作った。ここは直さない
export default (yobu) => {
const {seg, smooth, blast, foe} = yobu("舞台");
const 術 = yobu("部品_術");
const {aura, gather, risers} = yobu("部品_体");
const {caustic, column, stream} = yobu("部品_水光");
const {rift} = yobu("部品_居合");
const {impact, flight} = yobu("部品_当たり");
const {PAL} = yobu("色");
const {sin, cos, exp, PI, max, min, hypot, sqrt, abs, sign, atan2} = Math, TAU = PI * 2, F1 = 1 / 60;
const info = {sec: 2.5, HIT: .22, HITS: [.22, .84, 1.24], stops: [[.89, .14]], light: .95, bloom: .34};
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(5.5, 8.5); C.cell(10.5, 8.5); const got = Array.isArray(foe('D')), H = got ? D : B; if (got) { D.cell(...foe('D')); B.cell(4.2, 6.1); } else { B.cell(8.8, 10.8); D.cell(13.6, 6.2); }
  const pal = PAL.付与, heal = PAL.命金, GO = .13, HIT = .22, QT = .77, BOOM = .84, ARR = 1.24, END = 2.5, P = [...A.cellAt], Q = [...C.cellAt], M = [...H.cellAt], K = C.k, c0 = [...C.at], h0 = [...H.at], l = hypot(c0[0] - A.at[0], c0[1] - A.at[1]) || 1, d = [(c0[0] - A.at[0]) / l, (c0[1] - A.at[1]) / l], n = [-d[1], d[0]], lq = hypot(Q[0] - P[0], Q[1] - P[1]) || 1, fd = [(Q[0] - P[0]) / lq, (Q[1] - P[1]) / lq], BT = [0, .18, .32, .42, .49];
  const bolt = flight(s, {pal, seed: 1, half: 120 * K}), nail = rift(s, {pal, seed: 2, half: 90 * K}), mark = rift(s, {pal, seed: 3, half: 100 * K}), thru = rift(s, {pal, seed: 4, half: 190 * K}), hit = impact(s, {pal, cell: Q, at: c0, dir: d, fd, T: HIT, pow: .7, n: 110, spread: .42, run: 0, R: 2.2, seed: 20}), boom = impact(s, {pal, cell: Q, at: c0, dir: d, fd, T: BOOM, pow: 1.7, n: 420, spread: .50, run: 3.0, R: 4.0, seed: 21}), rip = [0, 1, 2].map(i => 術.warpGrid(s, {cell: Q, R: 3.0, pal, edge: pal.core, seed: 5 + i})), lit = 術.pool(s, {cell: Q, R: 2.8, pal, seed: 9, dark: .25}), au = aura(s, C, pal), mine = 術.pool(s, {cell: P, R: 1.3, pal, seed: 10, dark: .2});
  const give = stream(s, {pal: heal, seed: 11, n: 10}), net = caustic(s, {cell: M, R: 2.3, pal: heal, seed: 12}), col = column(s, {cell: M, pal: heal, seed: 13, hw: 72, h: 300}), ha = aura(s, H, heal);
  gather(s, A, {pal, seed: 30, n: 120, T1: GO, R: 1.3, h: 46}); risers(s, M, {pal: heal, seed: 31, n: 150, T: ARR, span: .5, R: .8, h: 190});
  return t => {
    const z = t - HIT, q = t - BOOM, e = t - ARR, off = 1 - smooth(seg(t, END - .5, END - .05)), c = smooth(seg(t, 0, GO)), quiet = smooth(seg(t, QT - .02, QT + .01)) * (q < 0 ? 1 : 0), ris = z > 0 && q < 0 ? (.30 + .70 * seg(z, 0, QT - HIT) ** 1.5) * (1 - quiet) : 0, beat = z > 0 && q < 0 ? max(...BT.map((T, i) => z > T ? exp(-(z - T) * 14) * (.55 + .11 * i) : 0)) * (1 - quiet) : 0, b = q > 0 ? exp(-q * 4) : 0, g = e > 0 ? exp(-e * 4) : 0;
    s.dim((.34 * smooth(seg(t, .02, .2)) + .18 * quiet) * (1 - smooth(seg(t, 1.25, 1.95))), [(A.at[0] + 2 * c0[0]) / 3, (A.at[1] + 2 * c0[1]) / 3], l * .42 + 240 * K); hit.set(t); boom.set(t); mine.set(.9 * c * exp(-max(0, t - GO) * 8)); A.flash = .5 * c * exp(-max(0, t - GO) * 8);
    bolt.draw(t, {a: [A.at[0] + d[0] * 20, A.at[1] + d[1] * 20 - 4], b: c0, T0: GO, T1: HIT, op: .10, hot: 1.7, tail: .5, fade: .10});
    const w = 8 * ris * sin(t * 210) * K, v = 8 * ris * sin(t * 210 + PI) * K, ma = -1.05, m = [cos(ma), sin(ma)], mn = [-m[1], m[0]];
    nail.draw(z > 0 && q < 0 ? [{p: [[c0[0] - d[0] * 104 * K + n[0] * w, c0[1] - d[1] * 104 * K + n[1] * w], [c0[0] + d[0] * 26 * K, c0[1] + d[1] * 26 * K]], op: .06 + .05 * beat, hot: .7 + .9 * ris, a: 1, x: 2}] : []);
    mark.draw(q < .05 ? [{p: [[c0[0] - m[0] * 62 * K + mn[0] * v, c0[1] - m[1] * 62 * K + mn[1] * v], [c0[0] + m[0] * 62 * K - mn[0] * v, c0[1] + m[1] * 62 * K - mn[1] * v]], op: .04 + .07 * ris, hot: .5 + 1.3 * ris + .5 * quiet, a: smooth(seg(t, 0, .06)) * (q < 0 ? 1 : 0), x: 3}] : []);
    thru.draw(q > -F1 * .5 && q < .6 ? [{p: [[c0[0] - d[0] * (90 - 60 * smooth(seg(q, .08, .4))) * K, c0[1] - d[1] * (90 - 60 * smooth(seg(q, .08, .4))) * K], [c0[0] + d[0] * (120 + 210 * blast(max(0, q) + F1, 22)) * K, c0[1] + d[1] * (120 + 210 * blast(max(0, q) + F1, 22)) * K]], op: .26 * blast(max(0, q) + F1, 50) * (1 - smooth(seg(q, .06, .36))), hot: 2.2 - 1.6 * smooth(seg(q, .06, .4)), a: 1 - smooth(seg(q, .28, .56)), x: 4}] : []);
    [0, 1, 2].forEach(i => { let T = -1; BT.forEach((x, j) => { if (j % 3 === i && z > x && q < 0) T = x; }); const u = T < 0 ? -1 : z - T; rip[i].set({k: u > 0 ? 1.3 * exp(-u * 4) * (1 - .7 * quiet) : 0, amt: u > 0 ? .12 * exp(-u * 6) : 0, tw: 0, sz: .7, in_: .0, rg: u > 0 ? .3 + 2.7 * blast(u, 4.4) : -1, rk: u > 0 ? 1.5 * exp(-u * 4) : 0}); });
    lit.set((.18 * smooth(seg(t, 0, .06)) * (q < 0 ? 1 : 0) + .6 * beat + .35 * ris + 1.2 * b) * off); au.set((.3 * ris + .7 * beat + 1.3 * b) * off, 240, 270); C.flash = q < 0 ? .5 * beat + .15 * ris : .97 * exp(-max(0, q - .03) * 8); C.px(z > 0 && q < 0 ? 7 * ris * sin(t * 190) * K : q > 0 ? d[0] * 22 * exp(-q * 7) * min(1, q / .03) * K : 0, q > 0 ? d[1] * 22 * exp(-q * 7) * min(1, q / .03) * K : 0);
    give.draw(t, t > ARR - .26 && t < ARR + .35 ? {a: c0, b: h0, go: seg(t, ARR - .26, ARR), tl: seg(t, ARR - .08, ARR + .28), w: 36 * K, k: 1, heat: 1.25} : null); net.set(e > 0 ? off : 0, {r: .3 + 1.6 * blast(max(0, e), 4), rg: 1.1 * g, hot: .5 + .9 * g, core: .6 * g, fl: .1}); col.set(smooth(seg(e, 0, .04)), {go: .45 + .55 * blast(max(0, e), 9), up: smooth(seg(e, .25, .75)), heat: .8 + 1.1 * g, w: 1 - .25 * smooth(seg(e, 0, .6))}); ha.set((e > 0 ? .4 + .9 * g : 0) * off, 232, 260); H.flash = e > 0 ? .7 * exp(-e * 7) : 0;
  };
}

return { info, build };
};
