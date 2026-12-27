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
export default {
  key: 'kain', name: 'カイン',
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
