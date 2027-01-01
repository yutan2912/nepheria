// 対戦の体力の式。どの相手にも同じ式を使う。数を変える時は、ここの表と、aite.js の levels の hp だけを直す。
//   敵の体力   = 元の体力 × 人数の係数 × 難易度の係数
//   味方の体力 = 元の体力 × 人数の倍率(下限より低ければ、下限の値)
// 「元の体力」は、駒のシートの値に、装備で増える分を足した値(敵は aite.js の表か、荷物の人数の表に、装備の分を足した値)。訓練場では使わない。

/** PCの人数(自分と、ほかの参加者のPC)ごとの [味方の倍率, 敵の係数]。人数が少ないほどすぐに終わってしまうので、味方も敵も長く保つ数にしてある。書いていない人数は、一番多い所と同じ */
const PC = { 1: [2.5, 2.5], 2: [1.75, 3.68], 3: [1.3, 6.5], 4: [1, 7] };
/** 同じ物の、NPCの味方(カインなど)も連れていく時。何度でも起こせる味方がいると長引くので、どちらも小さい */
const TSURE = { 1: [1.25, 2.25], 2: [1.1, 3.5], 3: [1, 6] };
/** 下限: こちらの人数(連れていく味方も数える)ごとの、味方の体力の一番低い値。一人だと、体力の低いキャラは倍率を掛けても数ラウンドで倒れるので、底上げする。書いていない人数は下限なし */
const KAGEN = { 1: 40 };

const hiku = (hyou, n) => hyou[Math.min(n, Math.max(...Object.keys(hyou)))], suu = ({ pcs = 1, all = pcs } = {}) => hiku(all > pcs ? TSURE : PC, pcs), maru = (v) => Math.max(1, Math.round(v));
/** 難易度の係数。level の hp は、数か、人数ごとの表 { pc: {1:…,2:…}, tsure: {1:…} }(tsure は、NPCの味方も連れていく時)。書いていない人数は、一番多い所と同じ */
export const keisu = (hp, { pcs = 1, all = pcs } = {}) => (hp && typeof hp === 'object' ? hiku(all > pcs ? hp.tsure ?? hp.pc : hp.pc, pcs) : hp ?? 1);
export const kagen = (all) => KAGEN[all] ?? 0;
/** 敵が1ターンに持つ行動権の数: 戦う人数(連れていくNPCの味方も数える) ÷ nin の切り上げ。nin は aite.js の koudou で、2なら 1〜2人で1つ、3〜4人で2つ。書いていない相手は荷物のまま */
export const koudou = (all, nin) => (nin > 0 ? Math.max(1, Math.ceil(all / nin)) : 1);
/** 敵のMPと術式抵抗の上限に足す数。戦う人数が1人増えるごとに masu(aite.js の { MP, teikou })ずつ増える。書いていない相手は増えない */
export const masuNo = (all, masu) => ({ MP: (masu?.MP ?? 0) * Math.max(0, all - 1), teikou: (masu?.teikou ?? 0) * Math.max(0, all - 1) });
/** 味方の倍率。pcs: PCの人数、all: こちらの人数(NPCの味方も数える) */
export const bairitsu = (n) => suu(n)[0];
/** 味方の体力 */
export const mikata = (moto, { pcs = 1, all = pcs } = {}) => Math.max(kagen(all), maru(moto * bairitsu({ pcs, all })));
/** 敵の体力。level: 難易度の1件、hyou: moto が荷物の人数の表の値か(PCの人数の分は、もう入っているので割っておく) */
export const teki = (moto, { pcs = 1, all = pcs, level = null, hyou = false } = {}) => maru(moto * suu({ pcs, all })[1] / (hyou ? hiku(PC, pcs)[1] / hiku(PC, pcs)[0] : 1) * keisu(level?.hp, { pcs, all }));
