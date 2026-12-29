import { ataru } from '../yokoku.js';
// カインの作戦書。味方を守り、敵の手を鈍らせる。元は、敵の手に効いた順の実測(資料/報告/juris-kain.md 8章)。
const lost = (q) => (q.mate ? q.mate.hp.max - q.mate.hp.now : 0);
const at = (id) => (q) => q.cast(id, { to: q.mate });
const seal = (q) => q.cast('elder-sign', { pick: (l, b) => l.find((c) => c.targets?.includes(b.mate?.id) && c.targets?.includes(b.A.id)) ?? l.find((c) => c.targets?.includes(b.mate?.id)) });
const keep = (q) => q.end();
const under = (q) => !!q.mate && q.mate.effects.some((e) => !e.suspended && e.kind === 'buff' && /旧き印/.test(e.name));
// 立ち方: 唱える前は、その呪文が届く所まで(届いていれば動かない)。唱えた後は、残りの移動で敵の届かない味方の後ろへ下がる
const R = (q, id) => { const r = q.reach(id); return r > 1 ? Math.min(r, 20) : 3; };
const yoru = (id, who = 'mate') => (q) => q.yoru(q[who], R(q, id));
const step = (q) => q.back();
// 倒れた味方が見えて《蘇生》の届くマスのうち、敵から遠い所
const beside = (q) => { const D = q.down; if (!D || !q.T) return null; const r = q.reach('resurrection'); return q.go((c, l) => { const d = Math.hypot(c.x - D.pos.x, c.y - D.pos.y), t = Math.hypot(c.x - q.T.pos.x, c.y - q.T.pos.y); return -Math.max(0, d - r) * 4 - (q.sees(c, D) ? 0 : 6) + 0.5 * Math.min(9, t) - 0.05 * l; }); };
const close = (q) => { const D = q.down, A = q.A; return D && Math.hypot(A.pos.x - D.pos.x, A.pos.y - D.pos.y) <= q.reach('resurrection') + 0.05 && q.sees(A.pos, D) ? null : beside(q); }; // もう唱えられる所に居る時は、先に唱えてから離れる
// 相棒の燃料が残り少ないか、術式抵抗が上限に着いている時。蜜は行動権を使わず、次の呪文1つの抵抗も受け持つ
const dry = (q) => { const M = q.pal; return !!M && !M.effects.some((e) => !e.suspended && /宇宙の蜜酒/.test(e.name)) && (M.mp.now <= Math.min(8, 0.4 * M.mp.max) || M.resist.current >= M.resist.cap - 1); };
const reachPal = (q, r) => (c, l) => { const M = q.pal, d = Math.hypot(c.x - M.pos.x, c.y - M.pos.y), t = Math.hypot(c.x - q.T.pos.x, c.y - q.T.pos.y); return -Math.max(0, d - r) * 2 + 0.3 * Math.min(8, t) - 0.05 * l; };
const gapPal = (q) => Math.hypot(q.A.pos.x - q.pal.pos.x, q.A.pos.y - q.pal.pos.y);
const toPal = yoru('brew-space-mead', 'pal');
// ---- 番の決め方 ----
// 上から順に見て、最初に出せた手を打つ。1手打つたびに、また上から見直す。
const best = (q) => q.jun[0] ?? null; // 一番危ない味方 { b, d, r }
const away = (q) => !q.pal && q.sak.moves.reserve(q.s, q.A) !== null; // 相棒が隔離から戻るのを待っている
const act = (f) => (q) => (q.ready && q.pal ? f(q) : null);
/** 味方 b へ唱える。届かなければ、寄ってから唱える。soto: 寄るのに使ってよい移動の割合 */
const he = (q, id, b, opt = {}, soto = 0.5) => { const c = q.cast(id, { to: b, ...opt }); if (c) return (c.targets ?? []).includes(b.id) || opt.pick ? c : null; if (!q.has(id) || q.s.spells[id].mp > q.mp || q.room < 1) return null; const d = Math.hypot(q.A.pos.x - b.pos.x, q.A.pos.y - b.pos.y) - R(q, id); return d > 0 && d <= soto * q.legs ? q.yoru(b, R(q, id)) : null; };
/** 相棒の燃料が尽きている。この時だけは、戻れなくなっても蜜を届けに寄る */
const tsukita = (q) => !!q.pal && q.pal.mp.now <= Math.min(4, 0.25 * q.mpTop(q.pal));
/** 蜜を渡せる状態か */
const wataseru = (q) => { const M = q.pal; return !!M && !q.iru(M, '宇宙の蜜酒') && q.mp >= 13 && q.hp >= 6 && q.room >= 3 && !!M.spells?.length; };
/** 敵へ唱える */
const teki = (q, id, soto = 0.5) => { const c = q.cast(id); if (c) return c; if (!q.T || !q.has(id) || q.s.spells[id].mp > q.mp || q.room < 1) return null; const d = q.far - R(q, id); return d > 0 && d <= soto * q.legs ? q.near(R(q, id)) : null; };
/** 結界は、相棒を入れたまま、殴りに行く相棒なら敵の方へ寄せて置く */
const kekkai = (q, b) => he(q, 'elder-sign', b, { pick: (l) => { const c = l.find((x) => x.targets?.includes(b.id)); if (!c?.pos || !q.T || !q.later(b) || (q.kiki(b)?.range ?? 9) > 3) return c; const d = Math.hypot(q.T.pos.x - b.pos.x, q.T.pos.y - b.pos.y), k = Math.min(2, d - 1) / d; if (!(k > 0)) return c;
  const p = { x: Math.round(b.pos.x + (q.T.pos.x - b.pos.x) * k), y: Math.round(b.pos.y + (q.T.pos.y - b.pos.y) * k) }; return Math.hypot(p.x - b.pos.x, p.y - b.pos.y) <= 2 && Math.hypot(p.x - q.A.pos.x, p.y - q.A.pos.y) <= 4 ? { ...c, pos: p, targets: c.targets.filter((t) => { const a = q.s.actors[t]; return a && Math.hypot(a.pos.x - p.x, a.pos.y - p.y) <= 2; }) } : c; } });
const mamori = (b) => b.effects.some((e) => !e.suspended && /旧き印/.test(e.name));
const kizu = (q, b) => q.top(b) - b.hp.now;
/** 治すのに寄る移動の割合。急ぐ時は全部、そうでなければ戻れる分だけ */
const isogu = (q, b) => (b.hp.now < 0.4 * q.top(b) ? 1 : 0.5);
const buki = (q, b) => { const k = q.kiki(b); return !!k && k.kind !== 'cast' && k.v >= 2 && Math.hypot(q.T.pos.x - b.pos.x, q.T.pos.y - b.pos.y) <= k.range + q.walk(b) + 0.05; };
const nui = (q, b) => { const h = kizu(q, b), n = Math.min(3, q.hp - 7, h - 3); return n >= 1 ? he(q, 'bloodstitch', b, { pick: (l) => l.filter((c) => c.targets?.includes(b.id) && (c.x ?? 1) <= n).sort((x, y) => (y.x ?? 0) - (x.x ?? 0))[0] }) : null; };
/** 倒されそうで、歩いて下がるだけでは足りない時は、行動権を使って走って離れる */
const nigeru = (q) => { const U = q.sak.moves.ushi, k = U.miru(q.s, q.A), now = U.son(q.s, q.A, q.A.pos, k), w = q.back(), aruku = w ? U.son(q.s, q.A, w.to, k) : now; return aruku < 0.45 ? null : q.dash((c, l) => { const v = U.son(q.s, q.A, c, k); return v < 0.45 && v < aruku - 0.2 ? -v - 0.01 * l : -999; }); };
/** 次の番に大技が落ちる範囲に居て、歩いては出られない時だけ、走って出る */
const hashiru = (q) => { const U = q.sak.moves.ushi, k = U.miru(q.s, q.A); if (!k.X || !ataru(k.X, q.A.pos)) return null; const w = q.back(); if (w && !ataru(k.X, w.to)) return null; return q.dash((c, l) => (ataru(k.X, c) ? -999 : -U.son(q.s, q.A, c, k) - 0.01 * l)); };
const ban = [
  ['起こす', (q) => (q.down && q.mp >= 10 && q.hp > 4 ? close(q) ?? q.cast('resurrection', { to: q.down }) : null)],
  ['予告の範囲から走って出る', (q) => (q.ready ? hashiru(q) : null)],
  ['起こす備え', (q) => (q.down && q.ready ? (q.mp < 10 ? q.cast('ether-cellar') : q.room < 1 ? q.cast('intermezzo') : null) : null)],
  ['隠れて待つ', (q) => (away(q) && q.ready && q.jibun > 0.3 ? q.cast('overnight-citadel', { to: q.A }) ?? q.cast('mists-of-rlyeh') : null)],
  ['霧で目を塞ぐ', act((q) => (q.far <= 3.05 && q.stacks(q.T, '盲目') < 1 && q.hp >= 4 && (best(q)?.r ?? 0) < 1.2 ? q.cast('mists-of-rlyeh') : null))], // 近くの敵の手を外れやすくする。逃げ切れない時の、一番の守り
  ['走って逃げる', (q) => (q.ready && q.jibun >= 0.8 ? nigeru(q) : null)],
  ['蜜を分ける', (q) => { const M = q.pal; if (!M || q.iru(M, '宇宙の蜜酒') || q.mp < 13 || q.hp < 6 || q.room < 3) return null; const lo = M.mp.now <= (q.mp >= 20 && q.hp >= 9 ? 0.75 : 0.5) * q.mpTop(M), hi = M.resist.current >= M.resist.cap - 2; return (lo || hi) && M.spells?.length ? he(q, 'brew-space-mead', M, {}, tsukita(q) ? 1 : 0.5) : null; }],
  ['蜜を持って駆け寄る', act((q) => (tsukita(q) && wataseru(q) && q.jibun < 0.8 ? q.dash((c, l) => { const M = q.pal; return Math.hypot(c.x - M.pos.x, c.y - M.pos.y) <= 3 ? reachPal(q, 3)(c, l) : -999; }) : null))],
  ['MPを戻す', act((q) => (q.mp < 14 ? q.cast('ether-cellar') : null))],
  ['抵抗を戻す', act((q) => (q.room <= 3 ? q.cast('intermezzo') : null))],
  ['壁を張る', act((q) => { const w = best(q); return w && w.r >= 0.9 ? he(q, 'overnight-citadel', w.b) : null; })],
  ['危ない味方に結界', act((q) => { const w = best(q); return w && (w.r >= 0.45 && !mamori(w.b) || q.jibun >= 0.5 && !mamori(q.A)) ? kekkai(q, w.b) : null; })],
  ['治す', act((q) => { const w = q.jun.find((x) => kizu(q, x.b) >= 5 && x.b.hp.now < 0.65 * q.top(x.b)); return w ? (buki(q, w.b) && !q.iru(w.b, 'ボディ・ワープ') && q.hp >= 8 ? he(q, 'body-warp-of-gorgoroth', w.b, {}, isogu(q, w.b)) : null) ?? nui(q, w.b) ?? he(q, 'reprise', w.b, {}, isogu(q, w.b)) ?? (w.b.hp.now < 0.5 * q.top(w.b) && q.jibun < 0.5 ? q.dash(reachPal(q, 3)) : null) : null; })],
  ['自分に壁', act((q) => (q.hp <= 0.5 * q.top(q.A) && q.jibun >= 0.5 ? he(q, 'overnight-citadel', q.A) : null))],
  ['自分を治す', act((q) => (q.hp <= 0.5 * q.top(q.A) && kizu(q, q.A) >= 4 ? he(q, 'reprise', q.A) : null))],
  ['装甲を奪う', act((q) => { const k = q.kiki(q.pal); return q.T && k && !k.magic && q.armor(q.T, false) >= 2 && !q.iru(q.T, 'ソルヴェ') ? teki(q, 'solve-et-coagula', 0.3) : null; })],
  ['写しに備える', act((q) => { const M = q.pal, k = q.kiki(M); return q.later(M) && k?.kind === 'cast' && k.mp <= 4 && k.v >= 5 && M.mp.now >= k.mp && q.mp >= 15 && q.room >= 3 ? q.back(2) ?? q.end() : null; })],
  ['印を付ける', act((q) => { const k = q.kiki(q.pal); return q.T && k?.magic && q.armor(q.T, true) >= 2 && !q.iru(q.T, 'ヴァーシュ') && q.hp >= 5 ? teki(q, 'voorish-sign') : null; })],
  ['二の太刀', act((q) => (buki(q, q.pal) && !q.iru(q.pal, 'ボディ・ワープ') && q.hp >= 7 ? he(q, 'body-warp-of-gorgoroth', q.pal) : null))],
  ['結界', act((q) => { const w = best(q); return w && (w.d >= 3 || q.mp >= 20 && w.d >= 1) && !mamori(w.b) ? kekkai(q, w.b) : null; })],
  ['印', act((q) => (q.T && !q.iru(q.T, 'ヴァーシュ') && q.hp >= 5 ? teki(q, 'voorish-sign', 0.5) : null))],
  ['魔化', act((q) => (buki(q, q.pal) && !q.iru(q.pal, '魔化') && q.hp >= 5 ? he(q, 'enchant-item', q.pal, {}, 0.3) : null))],
  ['巻き戻しの備え', act((q) => { const w = best(q); return w && w.d >= 3 && q.mp >= 18 && w.b.hp.now >= 0.7 * q.top(w.b) && Math.hypot(w.b.pos.x - q.A.pos.x, w.b.pos.y - q.A.pos.y) <= 2 && (w.b.isPc ? !buki(q, w.b) : true) ? q.cast('clockwork-grace', { to: w.b }) : null; })],
  ['少し治す', act((q) => { const w = q.jun.find((x) => kizu(q, x.b) >= 3); return w ? he(q, 'reprise', w.b) : null; })],
  ['MPを足す', act((q) => (q.mp <= q.mpTop(q.A) - 12 ? q.cast('ether-cellar') : null))],
  ['抵抗を減らす', act((q) => (q.room <= 5 ? q.cast('intermezzo') : null))],
  ['下がる', (q) => q.back(2)],
  ['終える', (q) => q.end()],
];
/** 割り込みの決め打ち: 相棒が痛い攻めの呪文を唱えた時は、写してもう1度撃つ。決めない時は、先読みに任せる */
const mado = (q, l, top) => {
  if (!top || top.kind !== 'spell' || top.secret || !q.T) return null; const o = q.s.actors[top.ownerId]; if (!o || o.side !== q.A.side || o.id === q.A.id || q.mp < 15 || q.room < 3) return null;
  const w = q.waza(o, top.spellId); return w && w.v >= 5 && (q.jun[0]?.r ?? 0) < 0.9 ? l.find((c) => c.spellId === 'borrowed-frame' && !c.overflow) ?? null : null;
};
export default {
  key: 'kain', name: 'カイン', ban, mado,
  lines: [
    { name: '起こす', p: 0.95, when: (q) => !!q.down && q.mp >= 10 && q.hp > 4, steps: [close, (q) => q.cast('resurrection', { to: q.down }), step] },
    { name: '蜜を分ける', p: 0.5, when: (q) => dry(q) && q.mp >= 3 && q.hp > 3 && q.room >= 3 && gapPal(q) <= 3.05 + q.legs, steps: [toPal, (q) => q.cast('brew-space-mead', { to: q.pal }), step, keep] },
    { name: '駆け寄る', p: 0.3, when: (q) => q.ready && !!q.pal && gapPal(q) > 5 && (dry(q) || lost(q) >= 6), steps: [(q) => q.dash(reachPal(q, 3)), (q) => dry(q) && q.cast('brew-space-mead', { to: q.pal }), step] },
    { name: '旧き印', p: 0.5, when: (q) => q.ready && q.mate && q.mp >= 5 && q.hp > 3 && !under(q), steps: [yoru('elder-sign'), seal, step] },
    { name: '守りを構える', p: 0.4, when: (q) => q.ready && q.mate && q.mp >= 3, steps: [step, keep] },
    { name: '繋ぎ止める', p: 0.4, when: (q) => q.ready && lost(q) >= 4, steps: [yoru('reprise'), at('reprise'), at('reprise'), step] },
    { name: '血縫い', p: 0.3, when: (q) => q.ready && lost(q) >= 5 && q.hp >= 5, steps: [yoru('bloodstitch'), at('bloodstitch'), step] },
    { name: 'ヴァーシュの印', p: 0.4, when: (q) => q.ready && q.mate && q.mp >= 4 && q.hp > 2, steps: [yoru('voorish-sign'), (q) => q.cast('voorish-sign'), step] },
    { name: '帯電を引き取る', p: 0.2, when: (q) => q.mate && q.mp >= 2 && q.stacks(q.mate, '帯電') >= 2, steps: [yoru('vicarious-pain'), at('vicarious-pain'), seal, step] },
    { name: '貯蔵庫を開ける', p: 0.2, when: (q) => q.ready && q.mp <= 14 && q.mp >= 4, steps: [(q) => q.cast('ether-cellar'), step] },
    { name: '幕間', p: 0.2, when: (q) => q.ready && q.room <= 5 && q.mp >= 4, steps: [(q) => q.cast('intermezzo'), step] },
    { name: '支配', p: 0.3, when: (q) => q.ready && q.T && q.T.hp.now * 2 <= q.T.hp.max && q.mp >= 6 && q.hp > 4, steps: [(q) => q.near(R(q, 'dominate')), (q) => q.cast('dominate'), step] },
    { name: '影武者', p: 0.1, when: (q) => q.ready && q.mate && q.mp >= 5, steps: [yoru('body-double'), (q) => q.cast('body-double'), step] },
  ],
};
