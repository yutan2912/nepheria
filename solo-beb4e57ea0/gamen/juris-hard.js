// ジューリスのHardだけが持つ物。aite.js の levels の tasu が読み、荷物の写しのジューリスにだけ足す(makePack)。辞書には載せないので、店・魔導書・一覧には出ない。
// 文は変えない。働きの言葉(alongMove、radius、linkedZone、sub、whileOwnerStands、restrict)は、公開版の直し/ジューリスHard/規則 が足す
const waza = (id, name, uniqueEffect, rules) => ({ id, name, category: '固有技能', uniqueEffect, rawText: uniqueEffect, rules });
const shio = { type: 'placeZone', name: '潮溜まり', mark: '潮', noOverlap: true, statusReceive: [{ status: '帯電', add: 1 }], rounds: 2 };
const ho = [
  { type: 'announce', text: '{name}の《帆を畳むな》: MPを12回復し、術式抵抗をすべて回復する。' },
  { type: 'mp', target: 'self', delta: 12 },
  { type: 'gaugeSet', gauge: 'resist', target: 'self', set: 0, note: '{name}の《帆を畳むな》: 術式抵抗 {before} → {after}' },
];
const toki = { scope: 'self', condition: 'hp-at-most-half && hp-at-least:1', orderFree: true, oncePerCombat: true, effect: ho };
const ataru = '2マス以内のマスか、そのマスとつながる[潮溜まり]のマスにいるすべての敵対者に、それぞれ4d6点の感電ダメージを与える。';
export default {
  items: [
    waza('jr-hd-miobiki', '澪曳き', '《澪曳き》\n自分のターン中に自身が移動した時、通ったマスと移動を終えたマスに、それぞれ[潮溜まり]を置く(2ラウンド持続)。',
      { standing: [{ name: '澪曳き', triggers: [{ on: 'moved', scope: 'self', condition: 'own-turn', orderFree: true, effect: [{ ...shio, alongMove: true }] }] }] }),
    waza('jr-hd-ho', '帆を畳むな', '《帆を畳むな》\n自身のHPが最大HPの半分以下になった時、MPを12回復し、術式抵抗をすべて回復する。(戦闘ごとに1回)',
      { standing: [{ name: '帆を畳むな', triggers: [{ on: 'damage-received', ...toki }, { on: 'hp-cost-paid', shareLimitWith: 0, ...toki }] }] }),
    waza('jr-hd-kuolas', 'クオラス', '《クオラス/Kuolas》\nCD:4\n自身から6マス以内のマス1つに『ジェベルクラス』を突き立て、そのマスに[潮溜まり]を置く(2ラウンド持続)。突き立てたマスは、すべての敵対者に明かす。\n次の自身のターンの開始時、そのマスから2マス以内のマスか、そのマスとつながる[潮溜まり]のマスにいるすべての敵対者に、それぞれ4d6点の感電ダメージを与える。その前に自身が戦闘不能になった場合、このダメージは発生しない。\nその時まで、自身は『ジェベルクラス』による攻撃と固有技能を行えない。',
      { activated: [{ name: 'クオラス', cost: { action: true }, cooldown: 4, range: 6, cellsPick: { min: 1, max: 1 }, effect: [
        { type: 'announce', text: `{name}の《クオラス》: 『ジェベルクラス』を突き立てた。次の自身のターンの開始時、そのマスから${ataru}` },
        shio,
        { type: 'placeZone', name: 'クオラスの範囲', mark: '雷', aroundPicked: true, radius: 2, untilOwnerTurn: true, whileOwnerStands: true },
        { type: 'effect', name: 'クオラス:突き立て中', kind: 'other', target: 'self', duration: 'untilOwnNextTurnStart', restrict: { weapon: '『ジェベルクラス』', techs: ['ジャイバス', 'グリアウスティニス'], why: '《クオラス》で突き立てているので、次の自身のターンの開始時まで『ジェベルクラス』による攻撃と固有技能を行えません' } },
        { type: 'schedule', when: 'ownerTurnStart', target: 'self', whileOwnerStands: true, do: [{ type: 'announce', text: `{name}の《クオラス》: 『ジェベルクラス』を突き立てたマスから${ataru}` }, { type: 'cellsHit', cells: 'picked', radius: 2, linkedZone: '潮溜まり', dice: '4d6', main: 'magic', sub: ['感電'], requireStanding: true }] },
      ] }] }),
  ],
  // 駒を調べた時の、突き立てている間の効果の説明(技の全文の最後の行と同じ中身)
  setsumei: { 'クオラス:突き立て中': '次の自身のターンの開始時まで、自身は『ジェベルクラス』による攻撃と固有技能を行えない。' },
  spells: ['surimasu'],
};
