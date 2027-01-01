// ジューリスの作戦書。元はKPメモの動かし方と、エンジンで測った回し方の強さ(資料/報告/juris-kain.md 3〜4章)。
// 筋は「この順で続けて打つ」候補。強いかどうかは、毎回その場面で先読みが確かめる。
const C = '帯電', W = '潮溜まり';
// 《一片の閃き》は、PCと同じ札(6級、4MP、2d4+1。続けて撃つと1発ごとに1MPずつ重くなる)
const glint = (n) => ({ do: (q) => q.cast('jr-single-glint'), times: n, while: (q) => q.room >= 2 });
const jaibas = (q) => q.tech('jr-sk-jaibas'), rope = (q) => (q.far > 2.05 ? q.tech('lynas') : null), close = (q) => q.near(2), spear = (q) => q.hit('槍'), drop = (q) => q.cast('jr-war-in-a-drop');
const juodas = (q) => q.cast('jr-juodas-debesis'), core = (q) => q.offered('jr-storm-core'), glow = (q) => q.offered('jr-masthead-glow');
const wet = (r) => (q) => (q.on(q.A, W) ? null : q.shift(r));   // 1マスでも動けば、足元に潮溜まりができる
const reach = (q) => q.far <= 2.05 + q.legs || q.far <= 5.05 && q.mp >= 6;
const burst = (q) => !q.calm && q.ready && q.mp >= 5 && q.cool('ジャイバス', 2) && reach(q);
const kui = (q) => q.strike(), tide = (q) => !q.calm && q.ready && q.has('surimasu') && q.mp >= 12 && q.room >= 1 && q.far <= 8 + q.legs;
export default {
  key: 'juris', name: 'ジューリス',
  naguru: 10,   // 行動権で通常攻撃をする事を好む点(2027-01-01 持ち主「もっとジューリスは通常攻撃するべき」)。本物の記録では、半分のラウンドで槍を1度も使わず、呪文と燃料の回復に使っていた
  lines: [
    // 1ラウンド目(手を出さない約束の間)
    { name: '潮を張る', p: 0.3, when: (q) => q.calm && q.ready, steps: [(q) => q.shift(5), (q) => q.cast('jr-tideflat-throne'), (q) => q.shift(5)] },
    { name: '血を温める', p: 0.2, when: (q) => q.calm && q.ready && q.mp >= 6, steps: [(q) => q.shift(5), (q) => q.cast('jr-tempest-veins'), core] },
    { name: '錨を構える', p: 0.2, when: (q) => q.calm && q.ready, steps: [(q) => q.shift(4), (q) => (q.far <= 4 && q.room >= 6 ? drop(q) : null), (q) => q.end()] },
    { name: '離れて張る', p: 0.1, when: (q) => q.calm && q.ready, steps: [(q) => q.cast('jr-tideflat-throne'), (q) => q.shift(9)] },
    // 攻める
    { name: '一気', p: 0.6, when: burst, steps: [close, rope, close, jaibas, glint(4), glow, wet(2)] },
    { name: '槍とジャイバス', p: 0.5, when: burst, steps: [close, rope, close, spear, core, jaibas, glow, wet(2)] },
    { name: 'ジャイバスとユオダス', p: 0.5, when: (q) => burst(q) && q.mp >= 9, steps: [close, rope, close, jaibas, juodas, glow, wet(2)] },
    { name: '帯電を乗せて撃つ', p: 0.2, when: (q) => burst(q) && q.mp >= 8 && q.room >= 5, steps: [drop, close, jaibas, glint(3), wet(2)] },
    { name: '槍', p: 0.3, when: (q) => !q.calm && q.ready && reach(q), steps: [close, rope, close, spear, core, glow, wet(2)] },
    { name: '閃き', p: 0.3, when: (q) => !q.calm && q.ready && q.mp >= 4 && q.room >= 2 && q.far <= 6 + q.legs, steps: [(q) => q.near(6), glint(4), glow, wet(5)] },
    { name: 'ユオダス', p: 0.3, when: (q) => !q.calm && q.ready && q.mp >= 5 && q.far <= 8 + q.legs, steps: [(q) => q.near(8), juodas, glow, wet(6)] },
    { name: 'グリアウスティニス', p: 0.4, when: (q) => !q.calm && q.ready && q.mp >= 4 && q.hs.some((h) => q.stacks(h, C) > 0), steps: [(q) => q.tech('jr-sk-griaustinis'), jaibas, glow, wet(4)] },
    { name: '踏み込む', p: 0.2, when: (q) => !q.calm && q.ready && q.mp >= 7 && q.room >= 2 && q.far > 4, steps: [wet(3), (q) => q.cast('jr-ryklys'), close, spear, core, jaibas] },
    // 遠近両対応なので、術式抵抗を使い切ったら限界詠唱を宣言し、黙っている間は槍と技だけで攻める
    { name: '黙って突く', p: 0.4, when: (q) => !q.calm && q.ready && q.full && reach(q), steps: [(q) => q.hush(), close, rope, close, spear, jaibas, wet(2)] },
    // Hardだけが持つ技。持っていない時は、条件が通らないので出てこない
    { name: '突き立てて離れる', p: 0.3, when: (q) => q.yari && !q.calm && q.ready && !!q.strike(), steps: [close, jaibas, kui, glint(2), glow, wet(6)] },
    { name: '遠くから突き立てる', p: 0.2, when: (q) => q.yari && !q.calm && q.ready && !!q.strike(), steps: [kui, wet(7)] },
    { name: '濡らして突き立てる', p: 0.2, when: (q) => q.yari && !q.calm && q.ready && q.mp >= 2 && q.room >= 3 && !!q.strike(), steps: [(q) => q.near(4), drop, kui, glint(2), wet(5)] },
    { name: 'スーリマス', p: 0.4, when: (q) => tide(q), steps: [(q) => q.near(4), (q) => (q.mp >= 14 ? drop(q) : null), (q) => q.near(8), (q) => q.cast('surimasu'), glow, wet(5)] },
    { name: '歩いて濡らす', p: 0.1, when: (q) => q.yari && tide(q), steps: [wet(3), (q) => q.cast('surimasu'), glow, wet(6)] },
    // 立て直す
    { name: '凪ぐ', p: 0.3, when: (q) => q.ready && q.mp >= 5 && (q.mp <= 12 || q.room <= 5), steps: [jaibasIfDead, wet(5), (q) => q.cast('jr-stilis'), glow] },
    { name: '腹ごしらえ', p: 0.2, when: (q) => q.ready && q.mp >= 3 && q.mp <= 11, steps: [(q) => q.cast('jr-lighthouse-ember'), glow, wet(5)] },
    { name: '帆柱に雷を呼ぶ', p: 0.1, when: (q) => q.ready && q.mp >= 6 && q.life <= 0.6 && !q.before(q.T), steps: [close, jaibas, (q) => q.cast('jr-masthead-glow'), wet(3)] },
    { name: '受けに回る', p: 0.1, when: (q) => !q.calm && q.ready && q.mp >= 2 && q.before(q.T), steps: [glow, wet(3), (q) => q.end()] },
  ],
};
/** 倒し切れる時だけ、行動権の要らないジャイバスを先に挟む */
function jaibasIfDead(q) { return !q.calm && q.T && q.far <= 2.05 && q.T.hp.now <= 5 + q.stacks(q.T, C) && q.mp >= 9 ? jaibas(q) : null; }
