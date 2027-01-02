// 味方のPCの計画。1ターンにやる事を、足・刹那の呪文・行動権の使い道までまとめて並べ、自分の次のターンの分まで続けて試し、一番良い並びの1手目を指す。
// 1手ずつの読み(search.js)は、敵の体力が大きい戦いだと手の差より読みの揺れの方が大きく、ほぼ運で選んでいた。こちらは平均の出目で進めるので、同じ場面なら必ず同じ答えになる。
// 進めるのは本物の規則で、キャラや呪文の名前では分けない。ビルドが変わっても、手の候補と結果がそのまま変わる。
// 敵の動きは読まず、立っているだけとして進める。代わりに、自分のターンの終わりごとに「次の敵のターンに受ける見込み」を引く。
// 点の単位は、敵に与える傷の1点。役職(yaku.js)は、立ち位置と、何を重く見るかを決める。
import { izumiNo, yoiMasu, ichiJi, okuTe, izumiR } from './okiba.js';
import { nextDecision, isUp, isMain, isHostile, gapOf, raises, lifter, makeRng, kenri, nokoriKen, hayaGen, modoranu } from './engine.js';
import { specOf, STATUS_WORTH, hasKw, kwNum, avgDice, nfkc, naOf, HARMFUL, WARUI } from './spec.js';
import { damageTable, rotationKit, rotationOf, spellWorth, armorOf, skillOf, capOf, sustainOf } from './kit.js';
import { abunai, ataru as hairu, mitasu, mizuNoUe } from './yokoku.js';
import { kenzou } from './kenzou.js';
import { YAKU, yakuOf, ichiOf, mamoruOf } from './yaku.js';
import { suitei, hyou, teikou, net as kizu } from './suitei.js';
import { Genri, yakuSei, TATE } from './genri.js';

/** 役職ごとの性分。ichi: 立ち位置、semeru: 与える傷の重さ、kowa: 自分が傷を負う事の重さ、mamoru: 味方が傷を負う事の重さ、yowame: 敵を弱らせる物の重さ */
export const SEI = {
  vanguard: { ichi: 'mae', semeru: 1.2, kowa: 0.4, mamoru: 0.8, yowame: 1.5 }, warden: { ichi: 'mae', semeru: 0.6, kowa: 0.3, mamoru: 1.6, yowame: 1.2 },
  juggernaut: { ichi: 'mae', semeru: 1.6, kowa: 0.35, mamoru: 0.4, yowame: 0.8 }, diver: { ichi: 'mae', semeru: 1.6, kowa: 0.45, mamoru: 0.4, yowame: 0.8 },
  skirmisher: { ichi: 'mae', semeru: 1.55, kowa: 0.6, mamoru: 0.4, yowame: 0.8 }, assassin: { ichi: 'naka', semeru: 1.65, kowa: 0.7, mamoru: 0.3, yowame: 0.7 },
  burst: { ichi: 'ushiro', semeru: 1.6, kowa: 0.7, mamoru: 0.4, yowame: 0.9 }, battlemage: { ichi: 'naka', semeru: 1.55, kowa: 0.55, mamoru: 0.4, yowame: 0.9 },
  artillery: { ichi: 'ushiro', semeru: 1.6, kowa: 0.8, mamoru: 0.4, yowame: 0.9 }, marksman: { ichi: 'ushiro', semeru: 1.65, kowa: 0.7, mamoru: 0.3, yowame: 0.8 },
  enchanter: { ichi: 'ushiro', semeru: 0.8, kowa: 0.8, mamoru: 1.3, yowame: 1.2 }, catcher: { ichi: 'naka', semeru: 1, kowa: 0.65, mamoru: 0.8, yowame: 1.8 },
};
/** その役職の性分。まだ重さを決めていない役職は、一番近い役職(yaku.js の moto)の物を借りる */
export const seiOf = (id) => SEI[id] ?? yakuSei(id) ?? SEI[YAKU.find((x) => x.id === id)?.moto] ?? SEI.battlemage;
/** 今の問いが、動いて射つのを繰り返す呪文の途中なら、その中身。違えば null */
const renshaOf = (s) => { const p = s.pendingChoice; if (!/^volley:/.test(p?.scope ?? p?.autoKey ?? '')) return null; const ji = JSON.stringify(p.resume ?? ''), id = p.resume?.spellId ?? ji.match(/"spellId":"([^"]+)"/)?.[1], e = [s.spells[id]?.effect].flat(9).find((x) => x?.type === 'volley'); return { weaponSkill: ji.match(/"weaponSkill":"([^"]+)"/)?.[1] ?? e?.attack?.weaponSkill ?? null }; };
const HYOJUN = { kumi: 1, ue: 1.5, kaku: 1,
  saki: 3,              // 自分のターンを、今の物を入れて何回分並べるか
  wari: 0.8,            // 1ターン先の点の割り引き
  haba: [14, 6, 4],     // ターンごとの、残しておく途中の並びの数
  nokori: 8,            // 続きでも試す手の数(歩きは別)
  te: [7, 5, 4],        // ターンごとの手数の上限
  owari: 14,            // 1ターン目の終わり方を、次のターンへ続けて試す数
  nenryou: 0.7,         // 残ったMPと術式抵抗で、この先8ラウンドに出せる傷を、今の傷の何倍に数えるか(敵の残りの体力を越える分は数えない)
  tank: 9,              // 残りのMPと抵抗そのものの値打ち(少ない時ほど1点が重い)
  hp: 0.2,              // 体力1点の値打ち(危なくない時も、ただでは減らさない)
  nokosu: 3, mamo: 1, yowa: 0.55, mizu: 0.4, kaesu: 0.2,            // 1ターンの並びを絞る時に、必ず残す「撃てる見込みの在る並び」の数
  te1: 0.15,            // 1手ごとの手間。効き目の無い手を足さないため
  tsumi: 0.4,           // 支える人から見た、期限の無い障壁1点の値打ち(守る重さに掛ける数)
  shinu: 36,            // 倒れる事の重さ
  hageshi: 1,           // 敵が傷を与えてくる割合に掛ける数(強い敵なら上げる)
  taore: 40,            // 次の敵のターンに倒される見込みの重さ
  shina: 1.5,           // 数に限りのある品を1つ使う損
  nagi: 12,             // 何も起きないラウンドが続いた時に、傷を入れるか詰める並びへ足す点(続くほど何倍かになる)
  tsuzuki: 3,           // 前に決めた並びの続きの手に足す点
  koui: 1.25,           // 大きい敵が、後ろで戦う相手へ与えた傷に掛ける数
  kare: 6,              // MPを戻す手の代金も残さない事(大きい敵)
  kareP: 24, kareB: 40,            // 同じ事(味方)。攻める人は、燃料の値打ちにも半分ほど入っている
  taoseba: 0.8,         // 大きい敵が、相手を1人倒す値打ち(その人がこの先に与えてくる傷と、支える分)に掛ける数
  genkai: 8,            // 呪文だけで戦う人が、抵抗を使い切って限界詠唱する損(黙る間の分は、別に燃料で数える)
  genkaiB: 5,           // 同じ事(武器でも戦える人)
  kenW: 0.9, kenH: 4, kenT: 4, kenN: 4,            // 次の自分のターンを組んで測った、行動権1つの値打ちの掛け目(そのターンに黙らされる・倒れる分を引く)
  tsukiruB: 6, tsukiruR: 2.5, // 同じ事(武器でも戦える人) / 番の始めの抵抗の余地が3を越える分1つごとの損(余地が大きいのに、要らない呪文で埋めて黙らないため)
  kane: 0.5, kaneR: 0.3, // 味方が払ったMP1と、増えた術式抵抗1の値段(支える人は mpne と tene で数えるので入れない)。燃料の値打ち(nenryou)は、MPが8を越えると1あたり0.1〜0.3点しか減らず、2点の回復や6%の命中のために2〜3MPを払っていた
  mpB: 0.8,             // 大きい敵のMP1の値打ち(残りのラウンドが短い時と、半分で燃料が満ちる直前は減る)
  oi: 5,                // 大きい敵から見て、前で戦う相手が追って来るマス(歩きの分は別)
  tsukiru: 12,          // 呪文だけで戦う人が、抵抗を上限まで埋める損。そこで止まると、守りも立て直しも出来なくなる
  tsugu: 60,            // 自分の後に動く味方が、敵の次のターンまでに倒し切れる見込みの重さ
  wakeH: 10,            // 1手目を手分けして読む時の、1人の幅
  mpne: 0.4, tene: 0.9,   // 支える人のMP1の値打ち / 術式抵抗の余地1の値打ち
  okosu: 46,            // 起こせるのに、まだ起こしていない味方がいる事
  okosanai: 14,         // 起こせるターンに、倒れた味方を起こさずに終える損(1ターン分の働きと、的が減る分)
  sonae: 34,            // 起こす呪文の代金を残しておく事(味方が倒れそうなほど重い)
  nigeB: 12, soba: 4, itami: 0.55,   // 退く時に治せる味方から離れている損 / 支える人から見た、前で戦う味方の体力(6割まで)の重さ
  hiku: 14,             // 体力の減った前衛(盾の人を除く)が、敵の隣に残る事
  yomi: 1,              // 自分のターンの後の相手の1ターンを、本物の規則で組んで読む(0 なら、ざっとの見込みだけ)
  yomiW: 0.5,           // 受ける傷を数える時の、読んだ分の割合。残りは、ざっとの見込み。本物の対戦の271ターンで、本当の傷に一番近かった混ぜ方(外れの大きさ: ざっとだけ4.31、読みを混ぜて3.97)
  yomiK: 0.8,           // 読んだ傷に掛ける数。障壁や割り込みで減る分(同じ271ターンから)
  yomiH: [6, 5],        // 敵の1ターンを組む広さ(残しておく並びの数、手数)
  yomiT: [3, 4],        // 大きい敵が、相手の1人ずつの1ターンを組む広さ
  yomiO: 24,            // 点がこれだけ低い手は、選ぶ見込みを約3分の1に数える(同じ271ターンから)
  yomiMs: 700,          // 考える時間がこれより短い時は、読まない
  hanareN: 1.2,         // 「届く距離を保つ」人が、6マスより近くで終える事(1マスごと)
  hanare: 1.5, modoruO: 0.7, kachi: 100,           // 敵がいなくなる事(戦いが終わるので、残りの燃料や体力より重い)
};
/** 開戦前の考えの広さ。sho=初めの1ターンだけ狭く、dai=その次のターンまで。bai は dai が sho の何倍かかるかの見込み */
const KAISEN = { sho: { haba: [5], te: [5], owari: 1, saki: 1, yomi: 0 }, dai: { haba: [6, 4], te: [6, 4], owari: 4, saki: 2, yomi: 0 }, bai: 5 };
/** 前で受け止めるのが仕事の役職。体力が減っても退かない */
const TANK = new Set(['vanguard', 'warden', 'draintank', 'reflect']);
const kn = new WeakMap(); // 感電の傷を与える呪文か
/** 先読みを、持ち時間の終わりで打ち切る印(kumu が受け取る) */
const TOMARE = Symbol('tomare');
/** 先の番まで読んだ手(fuka)と、このターンの分だけの手を、同じ物差しに直す。k1: このターンだけの点、kv: 先まで読んだ点。読めていない手の kv は、読めた手で先の番が足した分の平均から、分からない分を少し引いた見込み */
export const soroeru = (l, hiku = 4) => { const f = l.filter((e) => e.fuka), sa = f.length ? f.reduce((n, e) => n + e.kv - e.k1, 0) / f.length - hiku : 0; for (const e of l) if (!e.fuka && e.k1 !== undefined) e.kv = e.k1 + sa; return l; };
const MU_BA = new Set('actors placed stack triggerQueue triggerData triggerFired clock counter historySeq stackHistory lastResolvedSpell passiveOffers undefinedRules damagedBy _acts _press _mend _shot'.split(' ')), MU_HITO = new Set('hp barriers pos effects mp resist economy usage spellUses spellStates assistBonus hpPaidTurn hpPaidCombat moveLog daily inventory weaponCounters hpDamagedSinceOwnTurnEnd'.split(' ')); // 唱えれば必ず動く欄と、下で別に比べる欄
const E9 = 1e-9, T_MAE = (r) => 1.2 * Math.min(3, r) + 0.7 * Math.max(0, r - 3);
/** 平均の出目。技能の判定(d10を2つ)は44になる */
const sai = () => { let up = false; return { rng: { die: (n) => { if (n === 10) return 5; if (n === 100) return 44; if (n < 2) return 1; const lo = Math.floor((n + 1) / 2); if (n % 2) return lo; const v = up ? lo + 1 : lo; up = !up; return v; } } }; };
/** 正規分布の、x までの割合(ざっと) */
const phi = (x) => 1 / (1 + Math.exp(-1.7 * x));
/** 付いている[帯電]の数。感電の傷を受けた時に、この分だけ追加で受ける */
const taiden = (a) => { let c = 0; for (const e of a.effects) if (!e.suspended && naOf(e.name) === '帯電') c += e.stacks ?? 1; return c; };
const bars = (a) => { let t = 0; for (const y of a.barriers ?? []) t += Number(y.remaining) || 0; return t; };

/** 効き目の長さ d(付いたラウンド r0)が、敵 h の次に攻められるターンまで残るか。敵が動き終わったラウンドだけの守りや、敵がまだ攻められないラウンド(〈先に撃て〉)で切れる守りを、守りに数えないため */
function nokoru(s, h, d, r0) {
  const y = d?.type ?? d; if (!y || !h) return true; if (y === 'thisTurn') return false; const o = s.round.order ?? [], i = o.indexOf(h.id), R = s.round.number; let r = i > s.round.activeIndex ? R : R + 1;
  for (const e of h.effects) { const n = e.traits?.restrict?.noHostileHarmRounds; if (n && !e.suspended && r <= n) r = n + 1; }
  if (y === 'thisRound') return r === R; if (y === 'rounds') return (d.startRound ?? r0 ?? R) + (Number(d.rounds) || 1) - 1 >= r;
  if (y === 'untilOwnNextTurnStart') { const j = o.indexOf(d.ownerId); if (j < 0) return true; const q = j > s.round.activeIndex ? R : R + 1; return q > r || q === r && i < j; } return true;
}
/** 敵 h の次に攻められるターンに、まだ残っている障壁 */
const barsN = (s, h, a) => { let t = 0; for (const y of a.barriers ?? []) if (!y.duration || nokoru(s, h, y.duration, null)) t += Number(y.remaining) || 0; return t; };

/** 障壁 bar を、狙われた時の平均の傷 D が抜ける割合 */
const nuke = (bar, D) => { const x = bar / Math.max(0.5, D); return Math.exp(-1.4 * x - 0.15 * x * x); };

/** 使わない呪文か。正気を払う物と、シナリオに何度も使えない物は、人が決める事なので手を出さない */
const kin = new WeakMap();
export function kinshi(def) {
  let v = kin.get(def); if (v !== undefined) return v; const t = JSON.stringify([def.extraCost, def.effect, def.modes, def.costField, def.castLimit]);
  v = /"san"|SAN|正気/.test(t) || /シナリオ/.test(nfkc(def.usesText ?? '') + nfkc((def.keywords ?? []).join('')) + JSON.stringify(def.castLimit ?? '') + JSON.stringify(def.uses ?? '')) || !!def.scenarioLimit || !!def.usesPerScenario; kin.set(def, v); return v;
}

/** 味方の駒を動かす手か。立ち位置は本人が決める物なので、断りなく入れ替えたり引き寄せたりしない */
const DOU = /"type":"(swap|swapPositions|pull|push|move|teleport|forcedMove|reposition|reelIn)"/, dk = new WeakMap();
export function ugokasu(s, A, c) {
  if (c.t !== 'cast' || !c.targets?.length) return false; const d = s.spells[c.spellId]; let v = dk.get(d); if (v === undefined) dk.set(d, v = DOU.test(JSON.stringify([d.effect, d.modes]))); if (!v) return false;
  return c.targets.some((id) => { const b = s.actors[id]; return b && b.id !== A.id && b.side === A.side; });
}

/** このターンに払ったHPの分だけ傷が増える呪文の、増える上限。無ければ 0 */
const chm = new WeakMap();
/** 相手の呪文を相殺する呪文を持っているか */
const souOf = (m, s, h) => (h.spells ?? []).some((id) => { const d = s.spells[id]; return d && specOf(m, d).counter; });
function chiOf(d) { let v = chm.get(d); if (v === undefined) { const l = d.effect ?? [], r = l.find((e) => e.type === 'readCounter' && e.counter === 'hpPaidTurn'), c = r && l.find((e) => e.type === 'calcVar' && e.from === r.store); v = r && l.some((e) => e.type === 'damage') ? Number(c?.max ?? 8) : 0; chm.set(d, v); } return v; }
/** 自分が動くだけの呪文か(《瞬踏》《翻身》) */
const ido = new WeakMap();
export function idouDake(d) { let v = ido.get(d); if (v === undefined) { const l = d?.effect ?? []; ido.set(d, v = l.length > 0 && !d.modes?.length && l.every((e) => e.type === 'move' && (e.target === 'caster' || e.target === 'self') && (e.mode === 'walk' || e.mode === 'teleport'))); } return v; }
/** 付いている物で伸びている、呪文の射程 */
const nobiru = (A) => { let v = 0; for (const e of A.effects) if (!e.suspended && nfkc(e.name).includes('久遠の狙撃')) v = 2; return v; };

/** 攻撃を受けてHPを失うと、攻めてきた者へ同じ傷を返す効果か。返る傷の上限を返す(違えば0) */
const ks = new WeakMap();
function kaesuOf(e) { if (!e.triggers?.length) return 0; let v = ks.get(e.triggers); if (v === undefined) { v = 0; for (const t of e.triggers) if (t.on === 'damage-received' && /by-hostile-attack/.test(t.condition ?? '')) for (const x of t.effect ?? []) if (x.type === 'damage' && x.target === 'source') v = Number((t.effect ?? []).find((q) => q.type === 'calcVar')?.max) || Number(x.amount) || 10; ks.set(e.triggers, v); } return v; }

/** その人が、自分のターンに行動権を使わずに歩く距離を伸ばせる呪文。[{ id, d 伸び, mizu 水の上に居る時の伸び(無ければ0), mp, res }] */
const nb = new WeakMap();
function nobasu(m, s, h) {
  if (!h.spells?.length) return MU; let v = nb.get(h.spells); if (v) return v; v = []; for (const id of h.spells) {
    const d = s.spells[id]; if (!d || !specOf(m, d).flash) continue; if (idouDake(d)) { const x = d.effect.reduce((a, e) => Math.max(a, Number(e.distance) || 0), 0); if (x > 0) v.push({ id, d: x, mizu: 0, mp: Number(d.mp) || 0, res: teikou(d) }); continue; }
    const f = (l) => { let x = 0; for (const e of [l].flat()) for (const q of e?.modifiers ?? []) if (q.stat === 'move.distance' && e.target === 'caster') x = Math.max(x, Number(q.value) || 0); return x; }; let a = f(d.effect), b = 0; for (const e of [d.effect].flat()) if (e?.type === 'condition' && e.if?.metric === 'inZone') { a = Math.max(a, f(e.else)); b = f(e.then); } if (a > 0) v.push({ id, d: a, mizu: b, mp: Number(d.mp) || 0, res: teikou(d) });
  } nb.set(h.spells, v); return v;
}
const MU = [];

const HOU8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
/** 動いてから武器で殴る呪文(《稲走り》)の、動ける距離。違えば 0 */
const unM = new WeakMap();
function ugoiteNaguru(d) { let v = unM.get(d); if (v === undefined) { const l = [d?.effect ?? []].flat(), m = l.find((e) => e.type === 'move' && e.target === 'caster'); unM.set(d, v = m && l.some((e) => e.type === 'normalAttack') ? Number(m.distance) || 0 : 0); } return v; }
/** 行動権を使わずに、好きな1マスへ[潮溜まり]を置くだけの呪文か(《一滴の宣戦》) */
const mizuM = new WeakMap();
function mizuOku(m, d) { let v = mizuM.get(d); if (v === undefined) { const j = JSON.stringify(d.effect ?? ''); mizuM.set(d, v = !!specOf(m, d).flash && /"placeZone"/.test(j) && j.includes('潮溜まり') && !/"(damage|move)"/.test(j)); } return v; }

/** 開戦前の手を唱えた n が、何も唱えない n0 と比べて、MPと抵抗を払っただけか */
function muDa(n0, n, me) {
  const a = n0.actors[me], b = n.actors[me]; if (!a || !b || b.mp.now > a.mp.now || b.resist.current < a.resist.current) return false;
  const f = (s) => JSON.stringify([(s.placed ?? []).map((z) => [z.kind, z.name, z.cells]), Object.values(s.actors).map((x) => [x.id, x.hp, x.id === me ? 0 : [x.mp, x.resist], x.mp.max, x.pos, bars(x), x.weapons, x.equipment, x.effects.map((e) => [e.name, e.stacks, e.modifiers, e.duration])])]); return f(n0) === f(n);
}
/** そのラウンドの終わりで切れる守りだけの呪文か(《肉体防護》) */
const kiereru = (d) => { const l = [d?.effect ?? []].flat(); return l.length > 0 && l.every((e) => e.duration === 'thisRound' && e.halveSingleTargetDamage); };
/** 開戦前に比べる順。行動権の要る物と、次のターンの後まで続く物を先に見る(いつでも行動権なしで唱えられる物は、後でよい) */
const nagaM = new WeakMap();
function nagaTsuyo(m, d) { if (!d) return 0; let v = nagaM.get(d); if (v === undefined) { const j = JSON.stringify(d.effect ?? ''); nagaM.set(d, v = (specOf(m, d).flash || (d.keywords ?? []).some((k) => /^瞬唱/.test(nfkc(k))) ? 0 : 2) + (/"duration":("combat"|[2-9])|"rounds":[2-9]|"weaponEnhance"|"itemEnchant"/.test(j) || /"type":"barrier"/.test(j) && !/"duration"/.test(j) || /"type":"status","target":"caster"/.test(j) && !/"duration"/.test(j) ? 3 : 0)); } return v; }

/** 切れる時に、付いている人の体力を半分にする効果か */
const hb = new WeakMap();
function hanbunNi(e) { let v = hb.get(e.onRemove); if (v === undefined) hb.set(e.onRemove, v = /"setHp"[^}]*"mult":0?\.5/.test(JSON.stringify(e.onRemove))); return v; }

/** 届く手が無い時 */
const NAI = { v: 0, x: 0 };
export class Keikaku {
  constructor({ eng, moves, value, opts = {} }) { this.eng = eng; this.m = eng.m; this.moves = moves; this.value = value; this.o = { ...HYOJUN, ...opts }; this.stat = { te: 0, ms: 0 }; }

  /** i 番目の、決まった出目の列 */
  saikoro(i) { return makeRng((i * 7919 + 17) >>> 0).dice; }

  // ---- 進める ----
  /** 割り込みの無い物として、次に自分が決める所まで流す。oa には、受ける機会攻撃の見込みを足す */
  /** 大きい敵の攻撃を、狙われた人が行動権を使わずに受け止める宣言(体術防御と盾)。人もAIも必ず使うので、見込みの中でも宣言させる。これが無いと、通らない相手ばかり殴る */
  uketome(n, me) {
    const top = n.stack.items.at(-1), w = n.stack.window; if (top?.kind !== 'attack' || top.attack?.attackerId !== me || top.targets?.length !== 1) return null; const b = n.actors[top.targets[0]], m = this.m; if (!b || !isUp(b) || !w?.awaiting?.includes(b.id) || w.passed?.includes(b.id)) return null;
    try {
      if (!top.martialDefense) { const q = m.attackDodge.canDeclareMartialDefense(n, b, top); if (q.ok && q.skill >= 45) return { type: 'martialDefense', actorId: b.id, attackId: top.id }; }
      if (m.shield.shieldsOf(b).length && m.shield.shieldBlocker(n, b, top) === null && (m.shield.shieldChanceOf(n, b)?.chance ?? 0) >= 45) return { type: 'shield', actorId: b.id, attackId: top.id };
    } catch { /* 読めない時は、宣言しない物として流す */ } return null;
  }
  /** 大きい敵の近接と投擲を、狙われた人が避けられるか。避けると次の行動権を失うので、倒れる時や大きい傷の時ほど避ける(本物の記録では、829回の攻撃のうち146回で宣言して、その72%が成功)。数えるのは hitotsu */
  yokeru(n, me, r) {
    const top = n.stack.items.at(-1); if (r.yo !== undefined || top?.kind !== 'attack' || top.attack?.attackerId !== me || top.targets?.length !== 1) return; r.yo = null; const b = n.actors[top.targets[0]]; if (!b || !isUp(b)) return;
    try { const q = this.m.attackDodge.canDeclareDodge(n, b, top); if (q.ok) r.yo = { id: b.id, v: Math.max(0, Math.min(0.99, skillOf(this.m, n, b, '回避') / 100)), free: q.free === true }; } catch { /* 読めない時は、避けない物として流す */ }
  }
  nagasu(n, me, dice, r) {
    for (let i = 0; i < 40; i++) {
      const d = nextDecision(n); let it;
      switch (d.kind) {
        case 'turn': case 'over': return n;
        case 'window': if (r && this.K?.boss) this.yokeru(n, me, r); it = this.K?.boss && this.uketome(n, me) || { type: 'kpForceResolve' }; break;
        case 'stuck': it = { type: 'kpForceResolve' }; break;
        case 'opportunity': { const h = n.actors[d.actorId], b = n.actors[d.moverId]; if (r && h && b?.id === me) r.oa += this.moves.oaOf(n, h, b).v; it = { type: 'declineOpportunity', attackerId: d.actorId }; break; }
        case 'reel': it = { type: 'declineReelIn', casterId: d.actorId, spellId: d.offer?.spellId }; break;
        case 'chain': it = { type: 'declineChain', holderId: d.actorId }; break;
        case 'delayShot': it = { type: 'declineDelayShot', shooterId: d.actorId }; break;
        case 'delayWindow': it = { type: 'skipDelayWindow', actorId: d.actorId }; break;
        case 'pre': it = { type: 'endPreCombat', actorId: d.actorId }; break;
        case 'choice': it = { type: 'choice', actorId: d.actorId, choiceId: n.pendingChoice.id, auto: true }; break;
        default: return null;
      }
      const z = this.eng.apply(n, it, dice); if (!z) return null; n = z;
    }
    return null;
  }
  /** 手を1つ進める。戻りは { s, oa }。通らなければ null */
  susumu(s, c) {
    if (this.shime && this.clock() > this.shime) throw TOMARE;
    const it = this.moves.toIntents(s, c); if (!it) return null; this.stat.te++; const dice = sai(), r = { s: null, oa: 0 }; let n = this.eng.applyAll(s, it, dice); if (!n) return null; if (this.K?.boss && c.t === 'cast' && c.a === this.K.me) this.nuku(n, c, dice, r);
    n = this.nagasu(this.moves.mark(s, n, c), c.a, dice, r); if (!n) return null;
    if (r.oa > 0.3) { const b = n.actors[c.a], v = Math.round(Math.max(0, r.oa - bars(b))); if (v >= b.hp.now) return null; if (v > 0) n = { ...n, actors: { ...n.actors, [b.id]: { ...b, hp: { ...b.hp, now: b.hp.now - v } } } }; }
    r.s = this.K && !this.K.boss && this.K.mt && this.K.teki ? this.hanbun(s, n) : n; return r;
  }
  /** この手で敵の体力が半分を切り、1度きりの回復が働いた時、敵のMPと術式抵抗は、働く前の値のまま比べる。後に続く味方の分も入れて切ると見込んだ時(K.mt)は、どの並びにも同じだけ足してあるので、そのままにする */
  hanbun(s, n) {
    let m = n; for (const id of this.K.teki) { if (this.K.mt.has(id)) continue; const a = s.actors[id], b = n.actors[id]; if (!a || !b || a.side !== 'foe' || !isUp(b) || b.mp.now <= a.mp.now || a.hp.now === b.hp.now) continue; const top = this.moves.tops?.[id]; if (!mitasu(a, top) || mitasu(b, top)) continue; if (m === n) m = { ...n, actors: { ...n.actors } }; m.actors[id] = { ...b, mp: { ...b.mp, now: a.mp.now }, resist: { ...b.resist, current: a.resist.current } }; } return m;
  }
  /** 大きい敵が唱えた呪文を、相手が相殺してくる場面(持っていると見えている呪文だけ)。代金を払うか断るかは、規則と harai.js のとおりに進む。まだ見えていない時は、MPを戻す呪文を空に近いMPで唱える事だけを、少し嫌う */
  nuku(n, c, dice, r) {
    const top = n.stack.items.at(-1), w = n.stack.window, A = n.actors[c.a]; if (top?.kind !== 'spell' || top.ownerId !== c.a || !A) return;
    for (const h of this.moves.hostiles(n, A)) {
      if (!w?.awaiting?.includes(h.id) || w.passed?.includes(h.id) || !souOf(this.m, n, h)) continue; let l = []; try { l = this.moves.casts(n, h, 'window'); } catch { /* 読めない時は、相殺しない者として流す */ }
      for (const x of l) { if (!x.counter) continue; let q = this.eng.applyAll(n, this.moves.toIntents(n, x), dice); q = q && this.nagasu(q, c.a, dice, null); if (q) { r.nb = q; return; } }
    }
    if (A.mp.now < 4 && spellWorth(this.m, n.spells[c.spellId]).mp > 0) r.ns = true;
  }
  /** ターンを終えて、自分の次のターンの始めまで流す。ほかの者は何もしない */
  tsugi(s, me) {
    const dice = sai(); let n = this.eng.apply(modoranu(s), { type: 'endTurn', actorId: me }, dice);
    for (let i = 0; n && i < 40; i++) {
      n = this.nagasu(n, me, dice, null); if (!n) return null; const d = nextDecision(n); if (d.kind === 'over') return n; if (d.kind !== 'turn') return null;
      if (d.actorId === me) return this.K?.boss ? this.ugoku(n, me) : n; n = this.eng.apply(n, { type: 'endTurn', actorId: d.actorId }, dice);
    }
    return n;
  }
  /** その相手の立ち位置(前・中・後ろ)。読めない人は、前に出る者として数える */
  ichiNo(s, h, K) { let v = K.ic.get(h.id); if (v === undefined) { v = 'mae'; try { const q = this.npc?.[h.id]; v = ichiOf(q?.ichi)?.id ?? seiOf(yakuOf(q?.yaku)?.id ?? suitei(this.moves, s, h)).ichi ?? 'mae'; } catch { /* 前に出る者として数える */ } K.ic.set(h.id, v); } return v; }
  /** 大きい敵の、次のターンの始めの並び。離れて戦う相手は離れ、前に出る相手は寄って来た物として、駒を置き直す */
  ugoku(n, me) {
    const A = n.actors[me], K = this.K; if (!A) return n; let r = n;
    for (const h of this.moves.hostiles(n, A)) {
      const ic = this.ichiNo(n, h, K);
      const g = gapOf(A, h), to = ic === 'mae' ? 1.45 : ic === 'naka' ? 5.6 : 8.6; if (ic === 'mae' ? g <= 1.5 : g >= to) continue;
      r = this.oku(n, r, h, A, to);
    }
    return r;
  }
  /** 駒 h を、歩ける分だけ動かして、A との間が to マスに一番近い空いた所へ置いた場面 */
  oku(n, r, h, A, to) {
    let w = 3; try { w = this.moves.ushi.walk(n, h); } catch { /* 読めない時は3マス */ } let best = null, bv = Math.abs(gapOf(A, h) - to); const N = Math.floor(w + 1e-9), kabe = new Set(n.board.blocked ?? []);
    for (let x = h.pos.x - N; x <= h.pos.x + N; x++) for (let y = h.pos.y - N; y <= h.pos.y + N; y++) { if (x < 0 || y < 0 || x >= n.board.cols || y >= n.board.rows || kabe.has(x + ',' + y)) continue; const d = Math.hypot(x - h.pos.x, y - h.pos.y); if (d > w + 1e-6) continue; const c = { x, y }, v = Math.abs(gapOf(A, h, c) - to) + 0.05 * d; if (v < bv - 1e-9 && !Object.values(r.actors).some((b) => b !== h && b.id !== h.id && isUp(b) && b.pos?.x === x && b.pos?.y === y)) { bv = v; best = c; } }
    return best ? { ...r, actors: { ...r.actors, [h.id]: { ...r.actors[h.id], pos: best } } } : r;
  }

  // ---- 相手の次のターンを読む ----
  /** 並び z の間に、teki の誰が何点受けたか。e は当たる率を掛けた見込み、v は全部当たった時、x は一番大きい1発 */
  uketa(z, teki) {
    const o = new Map(); for (let q = z; q.mae; q = q.mae) {
      const a = q.mae.s, b = q.s, c = q.path.at(-1); for (const id of teki) {
        const x = a.actors[id], y = b.actors[id]; if (!x || !y || !isUp(x)) continue; let d = Math.max(0, x.hp.now) + bars(x) - (isUp(y) ? Math.max(0, y.hp.now) + bars(y) : 0);
        if (!(d > 0)) { if (c.t !== 'atk' || c.target !== id || q.p >= 0.44) continue; const w = this.value.table(a, a.actors[c.a]).find((k) => k.id === c.weaponId); if (!w) continue; const m = Math.max(0, armorOf(this.m, a, x, !!w.magic)); d = Math.max(0.25 * w.dmg, w.dmg - Math.max(0, m - (w.pierce ?? 0))); } // 平均の出目では外れる攻撃
        const u = o.get(id) ?? { e: 0, v: 0, x: 0 }; u.e += q.p * d; u.v += d; u.x = Math.max(u.x, d); o.set(id, u);
      }
    } return o;
  }
  /** 駒 id の1ターンを、その駒の損得で組む(その駒が見えている物で動くとして)。戻りは、起きやすい順の筋 [{ P 起きやすさ, s 終わりの場面, uchi 誰が何点受けるか, path }]。一番傷つく相手ごとに、一番良い筋を1本ずつ残す */
  yomu(s, id, haba) {
    const A = s.actors[id], K0 = this.K, o0 = this.o, uk0 = this.uk, g0 = this.G0; if (!A || !isUp(A)) return [];
    try {
      this.o = { ...o0, haba: [haba[0]], te: [haba[1]], nokori: 6, yomi: 0 }; const K = this.K = this.junbi(s, A, null, null, { kind: 'turn' }), root = { s, acc: 0, d0: this.teki(s, K), adj: 0, first: null, path: [], v: 0, y: 0 }; this.tensuu(root, 0, K);
      const l = this.hitotsu(root, 0, K, 0), top = l[0]?.v ?? 0, has = new Map(); if (!l.length) return [];
      for (const z of l) { if (z.v < top - 2.5 * o0.yomiO) break; const u = this.uketa(z, K.teki); let k = '-', m = 0; for (const [i, q] of u) if (q.e > m) { m = q.e; k = i; } if (has.has(k)) continue; has.set(k, { P: Math.exp((z.v - top) / o0.yomiO), s: z.s, uchi: u, path: z.path, v: z.v }); if (has.size >= 4) break; }
      const r = [...has.values()].filter((q) => q.P >= 0.08).slice(0, 3), t = r.reduce((q, e) => q + e.P, 0); for (const e of r) e.P /= t; r.teki = K.teki; return r;
    } finally { this.K = K0; this.o = o0; this.uk = uk0; this.G0 = g0; }
  }
  /** 筋のうち、一番ありそうな物の後の場面。体力だけは、当たる率と起きやすさを掛けた見込みの分を減らす。その筋で倒れた人も、見込みの体力で立たせておく(倒される見込みは taore で数える) */
  narasu(n, l) {
    const s = l[0].s, actors = { ...s.actors }; for (const id of l.teki) {
      const a = n.actors[id], b = s.actors[id]; if (!a || !b || !isUp(a)) continue; let e = 0; for (const q of l) e += q.P * (q.uchi.get(id)?.e ?? 0); const c = isUp(b) ? b : a, hp = Math.max(1, Math.min(a.hp.now, Math.round(Math.max(0, a.hp.now) + bars(a) - e - bars(c)))); if (c !== b || hp !== c.hp.now) actors[id] = { ...c, hp: { ...c.hp, now: hp } };
    } return { ...s, actors };
  }
  /** 自分がここでターンを終えた後、次の自分のターンの始めまで。相手は1人ずつ1ターンを組んで動き、まだ動いていない前衛の味方は歩ける分だけ敵へ寄る。
   *  戻りは { n: 次の自分のターンの始めの場面, uke: 味方(大きい敵なら自分)が受ける見込み }。組めなければ null */
  yosoku(s, me) {
    const K = this.K, A0 = s.actors[me], uke = new Map(), dice = sai(); let n = this.eng.apply(modoranu(s), { type: 'endTurn', actorId: me }, dice);
    for (let i = 0; n && i < 40; i++) {
      n = this.nagasu(n, me, dice, null); if (!n) return null; const d = nextDecision(n); if (d.kind === 'over') return { n, uke }; if (d.kind !== 'turn') return null; if (d.actorId === me) return { n, uke };
      const x = n.actors[d.actorId]; if (x && isMain(x) && isUp(x)) {
        if (isHostile(A0, x)) {
          const mt = K.boss ? null : this.michita(x); if (mt) n = { ...n, actors: { ...n.actors, [x.id]: { ...x, mp: { ...x.mp, now: x.mp.now + mt.mp }, resist: { ...x.resist, current: 0 }, effects: x.effects.map((e) => (e.triggers?.some((q) => /^hp-at-most-half\b/.test(q.condition ?? '')) ? { ...e, onceFired: [0] } : e)) } } };
          const l = this.yomu(n, x.id, K.boss ? this.o.yomiT : this.o.yomiH); if (l.length) {
            const m = new Map(); for (const q of l) for (const [id, u] of q.uchi) { const r = m.get(id) ?? { P: 0, e: 0, v: 0, x: 0 }; r.P += q.P; r.e += q.P * u.e; r.v += q.P * u.v; r.x += q.P * u.x; m.set(id, r); }
            for (const [id, r] of m) { const u = uke.get(id) ?? { P: 0, e: 0, f: 0, v: 0, x: 0 }; u.e += r.e; u.v += r.v / r.P; u.f += Math.sqrt(r.P) * r.v / r.P; u.x = Math.max(u.x, r.x / r.P); u.P = 1 - (1 - u.P) * (1 - r.P); uke.set(id, u); } n = this.narasu(n, l);
          }
        } else if (!K.boss && this.mae(n, x, K)) { let h = null; for (const q of this.moves.hostiles(n, x)) if (!h || gapOf(x, q) < gapOf(x, h)) h = q; if (h && gapOf(x, h) > 1.5) n = this.oku(n, n, x, h, 1.45); }
      }
      n = this.eng.apply(n, { type: 'endTurn', actorId: d.actorId }, dice);
    }
    return n ? { n, uke } : null;
  }

  // ---- 数える ----
  /** 敵 h が、次のターンに b へ出せる手の一覧。r は届く距離(歩きも入れる)、v は1回の傷(装甲、当たる率の修正、付いている効き目を入れる)、hz は感電の傷で爆ぜる分(1ターンに1度だけ)、n は続けて使える回数。
   *  M R room は、その時の h のMP・行動権・術式抵抗の空き。rec は、撃つ前にMPや抵抗を戻す手 */
  yasumi(s, h) { return s.round.order.indexOf(h.id) >= s.round.activeIndex && this.moves.noHarm(s, h); } // 敵 h の次のターンが、害する手を出せない約束(〈先に撃て〉)の間に来るか。h の前に動く人と、h の番の途中で考える人は、次の自分の番まで何もされない
  /** 敵 h の次のターンに、p に立つ b を守っている物。無ければ null。r: 傷1回ごとに減る点、m: h の手が外れる割合、k: いまの命中の修正にもう入っている分、l: [盲目]で外す割合、n: h が b を狙えない
   *  h は歩いてから撃つので、結界の中で撃つ見込みは、今の場所と b の場所から見積もる */
  mamo(s, h, b, p, K) {
    if (!this.o.mamo) return null; let c = K.mk.get(s);
    if (c === undefined) {
      const z = []; let so = null, kaku = false; for (const o of s.placed ?? []) { const a = o.kind === 'zone' ? o.zone?.aura : null, w = a && s.actors[o.ownerId]; if (w && (a.allyDamageReduce || a.hostileAttackMod)) z.push({ side: w.side, r: a.allyDamageReduce ?? 0, m: Math.max(0, -(a.hostileAttackMod ?? 0) / 100), c: new Set(o.cells.map((q) => q.x + ',' + q.y)), u: o.untilRound ?? 99 }); }
      for (const id in s.actors) { const a = s.actors[id]; if (a.hidden) kaku = true; for (const e of a.effects) if (e.soloPartner && !e.suspended) (so ??= []).push([id, e]); } K.mk.set(s, c = z.length || so || kaku ? { z, so } : null);
    }
    const r1 = s.round.number + (s.round.order.indexOf(h.id) > s.round.activeIndex ? 0 : 1), me = h.effects.find((e) => !e.suspended && naOf(e.name) === '盲目' && (e.stacks ?? 1) > r1 - s.round.number); if (!c && !me) return null;
    let r = 0, m = 0, k = 0, n = false; if (c) {
      const g = gapOf(b, h, p); for (const q of c.z) { const hz = q.side !== h.side && q.c.has(h.pos.x + ',' + h.pos.y); if (hz) k += q.m; if (q.side === h.side || q.u <= r1) continue; const bz = b.side === q.side && q.c.has(p.x + ',' + p.y); if (bz) r += q.r; if (q.m) m = 1 - (1 - m) * (1 - q.m * (hz ? (g <= 4.5 ? 0.8 : 0.5) : bz ? 0.5 : 0)); }
      if (c.so) for (const [id, e] of c.so) if ((id === h.id && e.soloPartner !== b.id || e.soloPartner === h.id && id !== b.id) && nokoru(s, h, e.duration, e.startedRound)) n = true; if (b.hidden) n = true;
    }
    return r || m || k || n || me ? { r, m, k, l: me ? 0.5 : 0, n } : null;
  }
  odoshi(s, h, b, K, mm = null) {
    if (b.effects.some((e) => e.halveSingleTargetDamage && !e.suspended && !nokoru(s, h, e.duration, e.startedRound))) b = { ...b, effects: b.effects.filter((e) => !e.halveSingleTargetDamage || e.suspended || nokoru(s, h, e.duration, e.startedRound)) }; // 敵の次のターンより前に切れる半減は、付いていない物として読む
    if (this.yasumi(s, h)) return K.od0 ??= { ext: [], l: [], w: 0, M: 0, R: 0, room: 0, rec: [], rs: [], memo: [] }; // 来ない攻撃は、怖さに数えない
    const tag = (a) => { let t = ''; for (const e of a.effects) if (!e.standing) t += e.name + (e.stacks ?? '') + ';'; return t; }, ato = s.round.order.indexOf(h.id) > s.round.activeIndex, M = Math.max(0, h.mp.now) + (this.michita(h) ? this.michita(h).mp : 0), k = `${h.id}|${b.id}|${tag(h)}|${tag(b)}|${Math.min(40, M)}|${h.resist.current}|${h.castLockRounds ?? 0}|${ato ? 1 : 0}${mm ? `|${mm.r}/${mm.m.toFixed(2)}/${mm.k.toFixed(2)}/${mm.l}` : ''}${nobasu(this.m, s, h).some((e) => e.mizu) && mizuNoUe(s, '潮溜まり', h.pos) ? 'w' : ''}`; let q = K.od.get(k); if (q) return q; const mt = this.michita(h);
    const ap = Math.max(0, armorOf(this.m, s, b, false)) + (mm?.r ?? 0), am = Math.max(0, armorOf(this.m, s, b, true)) + (mm?.r ?? 0), w = this.moves.ushi.walk(s, h); let aim = 0; try { aim = (this.m.stage.hitModifierOf(s, h.id, b.id, 'melee').percent || 0) / 100 + (mm?.k ?? 0) - (mm?.m ?? 0); } catch { /* 読めない時は修正なし */ }
    const half = b.effects.some((e) => e.halveSingleTargetDamage && !e.suspended) ? 0.5 : 1, c = taiden(b), haze = half * Math.max(0, c - am), l = [], T = this.value.table(s, h), r1 = s.round.number + (ato ? 0 : 1), used = h.spellUses, lock = (h.castLockRounds ?? 0) > (ato ? 0 : 1), cap = capOf(this.m, s, h);
    for (const o of h.isPc && !K.boss && this.o.yowa ? hyou(this.m, s, h, T) : T) {
      if (o.kind === 'cast') { if (lock) continue; const u = h.spellStates?.[o.id]?.unusable; if (u && (u.until === 'combat' || r1 >= u.until.fromRound && r1 <= u.until.toRound)) continue; } // 使えない呪文
      if (o.kind === 'act') { if (o.once && used?.[o.useKey] > 0 || o.needCharge && !c) continue; if (o.cd) { const x = used?.[o.cdKey]; if (x !== undefined && r1 <= x + o.cd) continue; } }
      const hit = (o.hit < 1 ? Math.max(0.05, Math.min(0.95, o.hit + aim)) : 1 - (mm?.m ?? 0)) * (1 - (mm?.l ?? 0)), v = half * hit * Math.max(0.25 * o.dmg, o.dmg - (o.n ?? 1) * Math.max(0, (o.magic ? am : ap) - o.pierce)), d = o.kind === 'cast' ? s.spells[o.id] : null, e = { r: o.range + w + 0.05, v, hz: o.shock ? hit * haze : 0, act: o.act, mp: o.mp ?? 0, res: d ? teikou(d) : 0, n: o.cd || o.once || d && kwNum(d, 'クールダウン') ? 1 : 3 }; l.push(e);
      if (o.act && o.echo) l.push({ ...e, v: 2 * v, mp: e.mp + 2, res: e.res + 1, n: 1 }); // 反響で重ねる形
    }
    const ext = []; for (const e of nobasu(this.m, s, h)) { const u = h.spellStates?.[e.id]?.unusable; if (lock || u && (u.until === 'combat' || r1 >= u.until.fromRound && r1 <= u.until.toRound)) continue; ext.push({ d: e.mizu && k.endsWith('w') ? e.mizu : e.d, mp: e.mp, res: e.res, R: 0 }); } if ((ato ? nokoriKen(h) : kenri(h)) > 1) ext.push({ d: w, mp: 0, res: 0, R: 1 }); // 刹那の移動の呪文と、行動権を1つ使う全力移動
    q = { ext, l, w, M, R: ato ? nokoriKen(h) : kenri(h), room: mt || h.limitCasting && !lock ? cap : cap - h.resist.current, rec: lock ? [] : (T.rot?.rec ?? []).filter((e) => e.M > 0 || e.R > 0), rs: [...new Set(l.map((o) => o.r))].sort((a, b) => a - b), memo: [] }; K.od.set(k, q); return q;
  }
  /** 体力が半分になると1度だけ燃料が満ちる敵で、その時がすぐ来る者なら { mp }。誰かが必ず踏むので、もう満ちた物として読む(踏むのを嫌って、みなが攻めるのをやめないため) */
  michita(h) { const u = mitasu(h, this.moves.tops?.[h.id]); return u && this.K?.mt?.has(h.id) ? u : null; }
  /** 距離 g で届く物を、MPと術式抵抗と行動権の範囲で一番痛く組む。v は1ターンの傷、x は一番大きい1発 */
  kumiawase(q, g) { let b = this.kumi(q, g, 0, null); for (let j = 0; j < q.ext.length; j++) { const e = q.ext[j]; if (e.mp > q.M || e.res > q.room || e.R >= q.R) continue; const z = this.kumi(q, g - e.d, j + 1, e); if (z.v > b.v + 0.01) b = z; } return b; }
  kumi(q, g, j0, x0) {
    let i = 0; while (i < q.rs.length && q.rs[i] < g) i++; if (i === q.rs.length) return NAI; const km = j0 * 64 + i, Q = x0 ? { R: q.R - x0.R, M: q.M - x0.mp, room: q.room - x0.res } : q; let best = q.memo[km]; if (best) return best; best = { v: 0, x: 0 }; const a = [], f = []; for (const o of q.l) if (o.r >= q.rs[i] && o.v + o.hz > 0.2) (o.act ? a : f).push(o); f.sort((x, y) => y.v + y.hz - x.v - x.hz); if (a.length > 9) { a.sort((x, y) => y.v + y.hz - x.v - x.hz); const z = a.filter((o) => !o.mp).slice(0, 2), b = a.filter((o) => o.mp).slice(0, 7); a.length = 0; a.push(...b, ...z); }
    const go = (i0, R, M, room, v, hz, x) => {
      let v1 = v, h1 = hz, m1 = M, r1 = room; for (const o of f) for (let n = 0; n < o.n && o.mp <= m1 && o.res <= r1; n++) { v1 += o.v + (h1 ? 0 : o.hz); if (o.hz) h1 = true; m1 -= o.mp; r1 -= o.res; if (!o.mp && !o.res) break; } if (v1 > best.v) { best.v = v1; best.x = x || v1; }
      if (R > 0) for (let j = i0; j < a.length; j++) { const o = a[j]; if (o.mp > M || o.res > room) continue; const y = o.v + (hz ? 0 : o.hz); go(o.n > 1 ? j : j + 1, R - 1, M - o.mp, room - o.res, v + y, hz || o.hz > 0, Math.max(x, y)); }
    };
    go(0, Q.R, Q.M, Q.room, 0, false, 0); for (const c of q.rec) if (c.mp <= Q.M && c.res <= Q.room && (!c.act || Q.R > 1)) go(0, Q.R - (c.act ? 1 : 0), Q.M + c.M, Q.room + c.R, 0, false, 0); // 先にMPや抵抗を戻してから撃つ
    return q.memo[km] = best;
  }
  /* 9マスより遠い所の割合は、《リクリース》で距離を伸ばして後ろの人を狙うジューリス(2026-12-29)の104ターンに合わせた: 8.1〜9.2マスで12%、9.2〜10.2マスで25%、10.2〜11.5マスで28%、11.5〜13マスで10%が狙われた */
  /* w の、離れた人の割合: 本物の12戦で、前に味方が居る時に後ろの人が狙われたのは、6.3マス以内で20回のうち8回、8マス以内で10回のうち7回、9.1マス以内で16回のうち0回、10.1マス以内で9回のうち1回 */
  /** 敵 h が、p に立つ b へ次のターンに出せる傷。v は一番痛い組、w は狙われやすさ(痛い相手、歩かずに届く相手、弱った相手ほど大きい) */
  todoku(s, h, b, p, K, yoru = false, oi = true) {
    if (oi && K.boss && b.id === K.me && !yoru) { const d = gapOf(b, h, p); if (d > 1.5 && this.ichiNo(s, h, K) === 'mae') { const k = Math.max(1.4, d - this.o.oi) / d; return this.todoku(s, h, b, { x: h.pos.x + (p.x - h.pos.x) * k, y: h.pos.y + (p.y - h.pos.y) * k }, K, yoru, false); } } // 前で戦う相手は追って来るので、その分だけ近い所で数える
    const g = K.ima !== undefined ? gapOf(b, h, p) + K.ima : yoru ? Math.min(1.5, gapOf(b, h, p)) : gapOf(b, h, p), mm = this.mamo(s, h, b, p, K), q = this.odoshi(s, h, b, K, mm), z = this.kumiawase(q, g), v = mm?.n ? 0.15 * z.v : z.v, x = mm?.n ? 0.15 * z.x : z.x; let ima = false; for (const o of q.l) if (g <= o.r - q.w && o.v > 2 && o.mp <= q.M) { ima = true; break; }
    return { v, x, g, w: v * (g <= 1.5 ? 1 : g <= 2.3 ? 0.55 : g <= 8.05 ? (ima ? 0.45 : 0.3) : g <= 9.15 ? 0.12 : g <= 11.55 ? 0.1 : g <= 13.05 ? 0.05 : 0.01) * (1.6 - 0.6 * Math.min(1, Math.max(0, b.hp.now) / this.moves.topOf(b))) };
  }
  /** A のほかの味方の分。場面ごとに1度だけ数える */
  hoka(s, A, hs, K) {
    let c = K.hb.get(s); if (c) return c; const f = K.tomo.map((id) => s.actors[id]).filter((b) => b && b.id !== A.id && isUp(b)); if (hs.length === 1) for (const b of f) if (b.barriers?.length) K.bz.set(b, barsN(s, hs[0], b)); c = { f, h: hs.map((h) => { const l = f.map((b) => this.todoku(s, h, b, b.pos, K, this.mae(s, b, K))); return { l, sum: l.reduce((t, q) => t + q.w, 0), g: Math.min(Infinity, ...l.map((q) => q.g)) }; }) }; K.hb.set(s, c); return c;
  }
  /** 前に出て戦う味方か(本人の書いた役職、無ければシートから) */
  mae(s, b, K) { let v = K.mh.get(b.id); if (v === undefined) { v = false; if (b.isPc && b.weapons?.length) try { const n = this.npc?.[b.id]; v = (ichiOf(n?.ichi)?.id ?? seiOf(yakuOf(n?.yaku)?.id ?? suitei(this.moves, s, b)).ichi) === 'mae'; } catch { /* 読めない人は、今居る所で数える */ } K.mh.set(b.id, v); } return v && !b.incapacitated && b.hp.now * 2 > this.moves.topOf(b); } // 弱って下がっている人は、今居る所で数える
  /** その味方の役職の id。書いていなければシートから */
  yakuIma(s, b, K) { const m = K.yk ??= new Map(); let v = m.get(b.id); if (v === undefined) { v = null; try { v = yakuOf(this.npc?.[b.id]?.yaku)?.id ?? suitei(this.moves, s, b); } catch { /* 読めない人は、役職の無い人とする */ } m.set(b.id, v); } return v; }
  /** 殴る人が待つ、盾の味方(役職の組が「タンク」)の id。傷が深くて下がる人と、この戦いでもう敵に張り付いた事のある人は入れない。hari は、味方ごとの初めて張り付いたラウンド(yomite.js が覚える) */
  matsuTate(s, A, K) { return K.matsu ??= K.tomo.filter((id) => { const b = s.actors[id]; return b && b !== A && b.isPc && isUp(b) && !b.incapacitated && b.hp.now * 3 > this.moves.topOf(b) && s.round.number <= TATE.made && !this.hari?.has(id) && yakuOf(this.yakuIma(s, b, K))?.kumi === 'タンク'; }); }
  /** 敵が1ターンのうちに誰かへ傷を与えてくる割合。本物の対戦580ターンでは、MPが2以下で3割、3〜9で5割、10以上で7割。全員が8マスより遠い時は、近づくのに使って減る */
  hageshi(s, h, g, K) { let k = K.hg.get(h.id); if (k === undefined) { let a = 0, b = 0; for (const o of this.value.table(s, h)) { const v = o.hit * o.dmg; if (o.mp > 0) a = Math.max(a, v); else b = Math.max(b, v); } K.hg.set(h.id, k = a > b); } const mt = this.michita(h); return this.o.hageshi * (k ? 0.36 + 0.044 * Math.min(10, Math.max(0, h.mp.now) + (mt ? mt.mp : 0)) : 0.8) * (g > 8.05 ? 0.65 : 1); } // 半分で燃料が満ちる敵は、踏む前も後も同じ激しさで数える(踏んだ手だけが危なく見えると、みなが攻めるのをやめる)
  /** 次の敵のターンに倒される見込みの損。前へ出る役でも、瀕死の時は引く */
  /** 敵の次のターンまで残る障壁(uketomeru が数えた物) */
  bar(b) { return this.K?.bz?.get(b) ?? bars(b); }
  taore(e, v, b, yo = false) { if (!(v > 0.5)) return 0; const hp = Math.max(0, b.hp.now) + this.bar(b); if (!yo && !this.K?.boss) { const r = Math.min(1, e / v), d = 1.2 * v / (2 - r); return this.o.taore * r * (2 - r) * phi((d - hp) / (0.35 * d + 1)); } return this.o.taore * Math.min(1, e / v) * phi((v - hp) / (0.45 * v + 1)); }
  /** 体力と障壁の損。e は受ける見込み、f は続けて狙われた時の1ターンの傷 */
  itami(e, f, v, b, yo = false) { const bar = this.bar(b); return (v > 0 ? e * (this.K?.boss ? Math.max(0, v - bar) / v : nuke(bar, yo ? v : v / (2 - Math.min(1, e / v)))) : 0) + this.o.shinu * Math.exp(-(Math.max(0, b.hp.now) + bar) / (1.5 * Math.max(1.2, f))); }
  /** A が p でターンを終えた時に、敵のターンに味方みなが受ける損。狙われるのは1人ずつなので、A が逃げれば、その分ほかの味方が狙われる */
  uketomeru(s, A, p, hs, K) {
    if (hs.length === 1 && A.barriers?.length) K.bz.set(A, barsN(s, hs[0], A)); const c = this.hoka(s, A, hs, K), n = c.f.length, e = new Float64Array(n + 1), f = new Float64Array(n + 1), v = new Float64Array(n + 1);
    const tt = K.tate ? c.f.map((b) => gapOf(A, b, p) <= K.tate.r + E9) : null; // 攻撃を引き受けられる所にいる味方
    const ko = !K.boss && K.ichi !== 'mae' && !tt; // 後ろで戦う人。味方の受ける分は、自分がどこに居ても変わらないと数える(体を張って分けて受けるのは、前で戦う人の仕事)
    for (let i = 0; i < hs.length; i++) { const me = this.todoku(s, hs[i], A, p, K), sum = c.h[i].sum + me.w; if (!(sum > 0)) continue; const H = this.hageshi(s, hs[i], Math.min(me.g, c.h[i].g), K), kb = tt && this.tateru(s, A, hs[i], K); for (let j = 0; j <= n; j++) { const q = j < n ? c.h[i].l[j] : me, r = H * q.w / (ko && j < n ? c.h[i].sum || 1 : sum), x = kb && j < n && tt[j] ? 0.85 * q.x : 0, w = q.v - x; e[j] += r * w; f[j] += Math.sqrt(r) * w; v[j] += w; if (x) e[n] += r * 0.42 * me.x; } }
    this.uk = { f: c.f, e, v }; // 行動原理が、倒される見込みを数えるのに使う
    const mz = (b, q) => (K.mizu && !K.boss && K.mizu.has(b.id) && hs.every((h) => gapOf(b, h, q) >= 6) ? this.o.mizu : 1), mA = mz(A, p);
    const son = (e, f, v, yo = false) => { let z = mA * (K.sei.kowa * this.itami(e[n], f[n], v[n], A, yo) + this.taore(e[n], v[n], A, yo)); for (let j = 0; j < n; j++) { const b = c.f[j], q = K.mamoru(b); z += mz(b, b.pos) * ((e[j] > 0.35 * v[j] && v[j] >= Math.max(0, b.hp.now) + bars(b) ? Math.max(q, 0.8) : q) * this.itami(e[j], f[j], v[j], b, yo) + (b.isPc ? 0.7 : 0.4) * this.taore(e[j], v[j], b, yo)); } return z; };
    const Y = K.yo?.get(s), z0 = son(e, f, v); if (!Y || p.x !== A.pos.x || p.y !== A.pos.y) return z0;
    // 相手の1ターンを組んで読んだ分。攻撃を引き受けられる所にいる味方の分は、ざっとの見込みと同じに移す
    const W = this.o.yomiW, e2 = new Float64Array(n + 1), f2 = new Float64Array(n + 1), v2 = new Float64Array(n + 1); for (let j = 0; j <= n; j++) { const u = Y.get(j < n ? c.f[j].id : A.id); if (u) { e2[j] += this.o.yomiK * u.e; f2[j] += this.o.yomiK * u.f; v2[j] += u.v; if (tt && j < n && tt[j] && hs.some((h) => this.tateru(s, A, h, K))) { const r = u.v > 0 ? u.e / u.v : 0, x = 0.85 * u.x; e2[j] -= r * x; v2[j] -= x; f2[j] *= u.v > 0 ? v2[j] / u.v : 1; e2[n] += r * 0.5 * x; v2[n] = Math.max(v2[n], 0.5 * x); } } }
    if (ko && e2[n] > 0) { let g = 0; for (let j = 0; j < n; j++) g += e[j]; if (g > 0) for (let j = 0; j < n; j++) { const x = e2[n] * e[j] / g; f2[j] += Math.sqrt(e[j] / g) * f2[n]; v2[j] = Math.max(v2[j], v[j] * Math.min(1, e2[n] / Math.max(1e-9, v2[n]))); e2[j] += x; } } // 自分が狙われた分は、居なければ味方が受けていた分として戻す
    const e3 = e.map((q, j) => (1 - W) * q + W * e2[j]); this.uk = { f: c.f, e: e3, v: v.map((q, j) => (e3[j] > 0 ? ((1 - W) * e[j] * q + W * e2[j] * v2[j]) / e3[j] : q)) }; return (1 - W) * z0 + W * son(e2, f2, v2, true);
  }
  /** 味方への攻撃を自分に引き受ける呪文(《ヘリオトロープ》)。無ければ null */
  tateOf(s, A) { for (const id of A.spells ?? []) { const d = s.spells[id]; if (d && [d.effect].flat().some((e) => e?.type === 'redirectToSelf')) { const sp = specOf(this.m, d); return { id, mp: Math.max(1, sp.mp), res: Math.max(1, teikou(d)), r: sp.range ?? 2 }; } } return null; }
  /** h のターンに、その呪文を唱えられるか。限界詠唱は、ラウンドの終わりに明けるなら間に合う */
  tateru(s, A, h, K) {
    const o = s.round.order, nochi = o.indexOf(h.id) > o.indexOf(A.id), lock = A.castLockRounds ?? 0; if (A.mp.now < K.tate.mp || lock > (nochi ? 0 : 1) || nochi && A.economy.actionRight !== 'ready') return false;
    return !nochi && lock === 1 || A.resist.current < capOf(this.m, s, A);
  }
  /** 攻撃を引き受けられる事の、1ラウンドあたりの値打ち */
  tateNe(s, A, hs, K) {
    const c = this.hoka(s, A, hs, K); let z = 0; hs.forEach((h, i) => { const me = this.todoku(s, h, A, A.pos, K), sum = c.h[i].sum + me.w; if (!(sum > 0)) return; const H = this.hageshi(s, h, Math.min(me.g, c.h[i].g), K); c.f.forEach((b, j) => { const q = c.h[i].l[j]; z += (gapOf(A, b) <= K.tate.r + 4 ? 1 : 0.3) * H * q.w / sum * 0.85 * Math.max(0, (this.o.hp + K.mamoru(b)) * q.x - (this.o.hp + K.sei.kowa) * 0.5 * me.x); }); }); return z;
  }
  /** 予告された大技の範囲に残った時の損。誰を狙うかに関わらず必ず落ちるので、受ける傷と、倒れる見込みをそのまま数える */
  ochiru(s, A, X, p, K) {
    let z = 0, hp = Math.max(0, A.hp.now) + bars(A); const c = taiden(A);
    for (const q of X) { if (!hairu([q], p)) continue; const a = Math.max(0, armorOf(this.m, s, A, q.magic)), d = Math.max(0.25 * q.dmg, q.dmg - a) + (q.kan ? Math.max(0, c - a) : 0); z += 6 + (K.sei.kowa + this.o.hp) * Math.min(d, hp) + this.o.taore * phi((d - hp + 0.5) / (0.3 * d + 1)); hp = Math.max(1, hp - d); }
    return z;
  }
  /** 自分が p でターンを終える損: 立ち位置のずれと、受ける見込み */
  tachi(s, A, p, hs, K) {
    let near = Infinity; for (const h of hs) near = Math.min(near, gapOf(A, h, p)); if (near === Infinity) return 0; let z = 0;
    let hn = 0, ky = false; if (K.gen?.tatsu.length) { z += K.gen.tachi(s, A, p, hs); hn = K.gen.hn; ky = K.gen.ky; } const soto = (d) => Math.max(0, hn ? Math.min(d, near - hn - 1) : d); // 行動原理で離れている間は、その距離の1マス外までは、遠すぎると数えない
    if (ky) { /* 敵との距離は、行動原理で決める */ } else if (K.hiku && this.yowai(A, K)) { z += this.o.hiku * (K.hv > 0 ? Math.max(0, Math.min(1, 3 - 4 * (Math.max(0, A.hp.now) + bars(A)) / K.hv, (K.hiku * this.moves.topOf(A) - Math.max(0, A.hp.now) - 0.5 * bars(A)) / (0.15 * this.moves.topOf(A)))) : 1) * Math.max(0, Math.min(1, (9.2 - near) / 7.7)); if (K.iyasu?.length) { let g = Infinity; for (const id of K.iyasu) { const b = s.actors[id]; if (b && isUp(b)) g = Math.min(g, gapOf(A, b, p)); } if (g < Infinity) z += this.o.soba * Math.min(1, Math.max(0, g - 5.5) / 6); } /* 退く時は、治してくれる味方の呪文が届く所へ */ } else if (K.ichi === 'mae') { z += T_MAE(soto(near - K.reach)); if (near <= 1.5 + E9 && A.side !== 'foe' && this.hasamu(s, A, p, hs)) z -= 1.2; } else { // 体力の減った前衛は離れる。挟める所は少しだけ良い
      z += 0.9 * T_MAE(soto(near - (K.boss ? this.tooi(A, K) : K.R) - (K.ichi === 'ushiro' ? 2 : 1) - this.nobi(A, K))); if (near <= 1.5 && !K.boss) z += 1.5; if (K.ichi === 'naka' && !K.boss && !hn && K.R > 5.5) z += this.o.hanareN * Math.max(0, Math.min(6, K.R - 1) - near);
      if (K.ichi === 'ushiro') { let f = Infinity; for (const id of K.tomo) { const b = s.actors[id]; if (b && b !== A && isUp(b)) for (const h of hs) f = Math.min(f, gapOf(b, h)); } if (f < Infinity && near < f) z += 1 + 0.3 * Math.min(4, f - near); if (!K.boss && !hn && !hs.every((h) => this.yasumi(s, h))) z += this.o.hanare * (Math.max(0, 8.2 - near) + 0.4 * Math.max(0, 9.2 - near)); } // 後ろで戦う人は、敵が歩いて届く所で終えない(後ろの人が倒れた時は、ほとんどがその直後だった)
    }
    const X = abunai(s, A); if (X) z += this.ochiru(s, A, X, p, K); // 予告された大技の範囲
    for (const id of K.tomo) { const b = s.actors[id]; if (b && b.id !== A.id && b.pos.x === p.x && b.pos.y === p.y && isUp(b)) z += 1.5; } // 味方と同じマスには重ならない
    return z + this.uketomeru(s, A, p, hs, K);
  }
  /** 退いて立て直す時か。前で戦う人(盾の人を除く)の体力が、次の敵のターンに危ない所まで減った時。離れた後は、6割まで戻してから戻る */
  yowai(A, K) { return Math.max(0, A.hp.now) + 0.5 * bars(A) <= K.hiku * this.moves.topOf(A); }
  /** p に立つと、味方と一緒に敵を挟めるか(規則9.5.1。近接攻撃の命中+20%) */
  hasamu(s, A, p, hs) { const f = this.m.board?.hasFlank; if (!f) return false; const z = p.x === A.pos.x && p.y === A.pos.y ? s : { ...s, actors: { ...s.actors, [A.id]: { ...A, pos: { x: p.x, y: p.y } } } }; return hs.some((h) => gapOf(A, h, p) <= 1.5 + E9 && f(z, A.id, h.id)); }
  /** 退いた後に、体力を戻す当てがあるか: 自分の治す手か品、届く味方の治す呪文 */
  naoru(s, A) {
    const iyasu = (b, hito) => (b.spells ?? []).some((id) => { const d = s.spells[id]; if (!d || raises(d) || b.spellStates?.[id]?.unusable) return false; const w = spellWorth(this.m, d), sp = w.sp; return w.heal > 0 && sp.side !== 'hostile' && sp.mp <= b.mp.now + (hito ? 2 : 0) && (hito ? sp.kind !== 'self' : true); });
    const l = Object.values(s.actors).filter((b) => b.id !== A.id && b.side === A.side && isUp(b) && isMain(b) && iyasu(b, true)).map((b) => b.id); if (this.K) this.K.iyasu = l; // 治してくれる味方
    return iyasu(A, false) || Object.entries(A.inventory ?? {}).some(([k, n]) => n > 0 && /hasta/.test(k)) || l.length > 0;
  }
  /** 倒れた味方を起こす呪文(《蘇生》)と、その代金。無ければ null */
  okiOf(s, A) { for (const id of A.spells ?? []) { const d = s.spells[id]; if (raises(d)) { const sp = specOf(this.m, d); return { id, mp: Math.max(1, sp.mp), res: Math.max(1, teikou(d)), hp: Number(d.extraCost?.hp) || 0 }; } } return null; }
  /** 起こす呪文を、あと何ラウンド唱えられないか(クールダウン) */
  mada(s, A, id) { const u = A.spellStates?.[id]?.unusable; return !u ? 0 : u.until === 'combat' ? 99 : Math.max(0, u.until.toRound - s.round.number + 1); }
  /** 何もしなくても、自分のターンが来るたびに戻るMP(品の効き目など)。本物の規則で次の自分のターンまで流して1度だけ測る。満ちている時は測れないので、減ってから測る */
  shizen(s, A) {
    const M = this.shiM ??= new Map(); let v = M.get(A.id); if (v !== undefined) return v; if (A.mp.now > A.mp.max - 6 || s.round.order[s.round.activeIndex] !== A.id || nextDecision(s).kind !== 'turn') return 0;
    v = 0; try { const B = this.tsugi(s, A.id)?.actors[A.id]; if (B) v = Math.max(0, Math.min(6, B.mp.now - A.mp.now)); } catch { /* 測れない時は、戻らない物として数える */ } M.set(A.id, v); return v;
  }
  /** 味方が倒れている損。起こせる者には、起こすまでずっと重い。もう起こし始めた(隔離されて戻る途中の)味方は軽い */
  taoreta(b, K) { return b.isolated && !b.dead ? 0.25 * this.o.shinu : 0.6 * this.o.shinu + (K.oki && b.id !== K.me && b.incapacitated && !b.dead && !b.banished ? this.o.okosu : 0); }
  /** 起こす代金(MP・術式抵抗・体力)を残している値打ち。味方が次の敵のターンに倒される見込み(uketomeru が数えた物)ほど重く、もう倒れている時は一番重い */
  sonae(s, A, K) {
    const k = K.oki, u = this.uk; if (!k || !u) return 0; let q = 1; u.f.forEach((b, j) => { const v = u.v[j]; if (v > 0.5) q *= 1 - Math.min(0.9, Math.min(1, u.e[j] / v) * phi((v - Math.max(0, b.hp.now) - bars(b)) / (0.45 * v + 1))); });
    const down = K.tomo.some((id) => { const b = s.actors[id]; return b && id !== A.id && b.incapacitated && !b.isolated && !b.dead && !b.banished; }), room = capOf(this.m, s, A) - A.resist.current;
    const m = this.mada(s, A, k.id); return (down && K.okoseru && !m ? -this.o.okosanai : 0) + this.o.sonae * 0.75 ** (s.round.order.indexOf(A.id) > s.round.activeIndex ? m : Math.max(0, m - 1)) * (down ? 1 : 0.15 + 0.85 * (1 - q)) * Math.min(1, Math.max(0, A.mp.now) / k.mp) ** 2 * (room >= k.res && !A.limitCasting ? 1 : 0.3) * (A.hp.now > k.hp ? 1 : 0.2);
  }
  /** 相手 h のふだんの力: MPと抵抗が半分ほどある時の、1ラウンドに A へ与える傷 u と、味方を支える分 aid */
  fudan(s, h, A) {
    const cap = capOf(this.m, s, h), T = this.value.table(s, h), z = { ...h, mp: { ...h.mp, now: Math.max(h.mp.now, 0.6 * h.mp.max) }, resist: { ...h.resist, current: Math.min(h.resist.current, Math.round(cap / 3)) }, castLockRounds: 0, limitCasting: false }; let u = 0, aid = 0;
    try { u = rotationOf(z, T, Math.max(0, armorOf(this.m, s, A, false)), Math.max(0, armorOf(this.m, s, A, true)), cap); aid = sustainOf(z, T, cap); } catch { /* 読めない相手は0 */ } return { u, aid };
  }
  /** 今のMPで撃てる物のうち、一番良い攻撃の届く距離(大きい敵が、撃つ魔力も無いのに離れて待たないように) */
  tooi(A, K) { const m = Math.floor(Math.max(0, A.mp.now)); let r = K.Rm.get(m); if (r === undefined) { let v = 0; r = 0; for (const o of K.Rl) if (o.mp <= m && o.v > v) { v = o.v; r = o.r; } K.Rm.set(m, r = Math.max(1.5, r || K.R)); } return r; }
  /** 付いている武器の強化が、1発ごとに足す傷 a と当たる率 h。r は残りのラウンドを8で割った割合(戦いの終わりまで続く物は1)。b は、通常攻撃でない攻撃(連射)に乗る分 */
  soe(s, A) {
    const o = { a: 0, b: 0, h: 0, n: 0 }; for (const e of A.effects) { const w = e.weaponEnhance; if (!w || e.suspended) continue; const v = avgDice(w.dice) + (Number(w.flat) || 0) + (w.onHit ? 0.8 : 0), y = e.duration?.type ?? e.duration, r = y === 'thisTurn' ? 0 : y === 'rounds' ? Math.max(0, Math.min(8, (e.duration.startRound ?? e.startedRound ?? s.round.number) + (Number(e.duration.rounds) || 2) - s.round.number)) / 8 : 1, q = r * (w.when ? 0.85 : 1); o.a += q * v; if (!w.normalOnly) o.b += q * v; o.h += q * (Number(w.hit) || 0) / 100; o.n++; } return o;
  }
  /** 味方 b が、毎ラウンド武器で殴る人か(0〜1)。強化を渡す相手を選ぶのに使う */
  uchite(s, b, K) {
    const m = K.ut ??= new Map(); let v = m.get(b.id); if (v === undefined) { v = 0; try { let w = 0, j = 0; for (const o of hyou(this.m, s, b, this.value.table(s, b))) if (o.act) { const q = kizu(o, 1.5) - 0.3 * o.mp; if (o.kind === 'atk' || o.n) w = Math.max(w, q); else j = Math.max(j, q); } v = w < 1.5 ? 0 : w >= 0.7 * j ? 1 : Math.max(0, w / j - 0.25); } catch { /* 読めない人には渡さない */ } m.set(b.id, v); } return v;
  }
  /** [励鋒](ラウンドごとに1回、武器の傷が増える)が残っている間に、b が殴れる回数の見込み。行動権を使い終えた人や、切れるのが先の人には少ない */
  furu(s, b, e, K, ore) {
    const R = s.round.number, i = s.round.order.indexOf(b.id), y = e.duration, last = (y?.type ?? y) === 'rounds' ? (y.startRound ?? e.startedRound ?? R) + (Number(y.rounds) || 2) - 1 : R + 1, k = ore ? 1 : Math.min(1, seiOf(this.yakuIma(s, b, K)).semeru / 1.5);
    return k * ((!ore && i > s.round.activeIndex && b.economy?.actionRight === 'ready' ? 0.9 : 0) + (last > R ? 0.8 : 0));
  }
  /** b の武器の技能(一番高い物。上限の95まで) */
  ude(s, b) { const l = (b.weapons ?? []).filter((w) => !w.unarmed); let v = 0; for (const w of l.length ? l : b.weapons ?? []) v = Math.max(v, skillOf(this.m, s, b, w.skill)); return Math.min(95, v); }
  /** 味方に付いている、武器の傷を増やす物の値打ち */
  soeNe(s, b, K, ore = false) {
    let z = 0, zs = 0, hg = 0; for (const e of b.effects) { if (e.suspended || e.standing) continue; if (e.onRemove && hanbunNi(e)) hg = 1; const w = e.weaponEnhance, y = e.duration?.type ?? e.duration; if (!ore && !K.boss && this.o.yowa) { const q = this.mouIkkai(s, b, e, K); if (q > 0) { zs += 0.8 * q * this.nokoriKai(s, b, e) * this.naguruKa(s, b); continue; } if (w && y !== 'thisTurn') { zs += this.soeKizu(s, b, e, K) * this.nokoriKai(s, b, e) * this.naguruKa(s, b); continue; } if (naOf(e.name) === '励鋒') { zs += this.soeKizu(s, b, e, K) * this.furu(s, b, e, K, ore) * this.naguruKa(s, b); continue; } } if (!w && naOf(e.name) !== '励鋒' || y === 'thisTurn' || ore && w) continue; const v = w ? avgDice(w.dice) + (Number(w.flat) || 0) + 0.08 * Math.min(Number(w.hit) || 0, 95 - this.ude(s, b)) : 5.5, n = naOf(e.name) === '励鋒' ? this.furu(s, b, e, K, ore) : y === 'rounds' ? Math.max(0, Math.min(4.5, (e.duration.startRound ?? e.startedRound ?? s.round.number) + (Number(e.duration.rounds) || 2) - s.round.number)) : 4.5; z += 0.7 * v * n; } if (hg) hg = 0.8 * Math.floor(Math.max(0, b.hp.now) / 2) * (this.o.hp + 0.8 * (ore ? K.sei.kowa : K.mamoru(b))); if (!z && !zs) return -hg;
    let g = Infinity; for (const id of K.teki) { const h = s.actors[id]; if (h && isUp(h)) g = Math.min(g, gapOf(b, h)); } return (zs * (g <= 9.5 || this.ichiNo(s, b, K) !== 'mae' ? 1 : 0.75) + z * this.uchite(s, b, K) * (g <= 6.5 || this.ichiNo(s, b, K) !== 'mae' ? 1 : 0.6)) - hg; // hg: 切れた時に体力が半分になる強化(《金色夜叉》など)の損
  }
  /** 攻撃を受けると傷を返す強化(《返礼》)の値打ち: 次の敵のターンにHPを失う見込み × 返る傷。uketomeru が数えた見込みを使う */
  kaeshi(s, A, K) {
    const u = this.uk; if (!u) return 0; let z = 0; for (let j = 0; j <= u.f.length; j++) { const b = j < u.f.length ? u.f[j] : A, v = u.v[j]; if (!(v > 0.5)) continue; for (const e of b.effects) { if (e.suspended) continue; const m = kaesuOf(e); if (!m) continue; let ar = 1; for (const id of K.teki) ar = Math.min(9, K.arm[id]?.[1] ?? 1); const r = Math.min(1, u.e[j] / v), D = v / (2 - r), d = Math.min(1.6 * m, D * nuke(this.bar(b), D)); z += K.sei.semeru * this.o.kaesu * r * (2 - r) * Math.max(0.2 * d, d - 1.6 * ar); /* kaesu: 本当に返った分に合わせた割合(前は0.85) */ } } return z;
  }
  /** 考え始めた時より、呪文の射程が何マス伸びたか([久遠の狙撃]など) */
  nobi(A, K) { let v = nobiru(A); return Math.max(0, v - (K.nobi0 ?? 0)); }
  /** 自分の番の始めの、術式抵抗の余地。番の途中なら、このターンに唱えた分を足して戻す(まだ1つも唱えていなければ、記録に在るのは番の前の割り込みの分なので、足さない) */
  yochi0(s, K) { const A = s.actors[K.me]; let p = 0; if (A.economy?.castThisTurn) for (const id of A.usage?.spellsCast ?? []) { const d = s.spells[id]; if (d) p += teikou(d); } return capOf(this.m, s, A) - Math.max(0, A.resist.current - p); }
  /** 次の自分のターンの始めに、近くの泉(ターンの始めに近くに居ると戻る物)から戻る分の値打ち。先まで読む時は本物の規則で戻るので、そこで読み終える場面の点にだけ足す(二重に数えない)。これが無いと、泉の外で終える並びばかりが残って、先まで読まれない */
  modoruBun(s, A, K, t) {
    const l = K.boss ? null : izumiNo(s, A); if (!l) return 0; let mp = 0, re = 0, hp = 0; for (const q of l) if (Math.hypot(A.pos.x - q.x, A.pos.y - q.y) <= q.r + E9) { mp += q.mp; re += q.re; hp += q.hp; } if (!(mp > 0 || re > 0 || hp > 0)) return 0;
    const B = { ...A, mp: { ...A.mp, now: Math.max(A.mp.now, Math.min(this.moves.mpTop(s, A), A.mp.now + mp)) }, resist: { ...A.resist, current: Math.max(0, A.resist.current - re) } }; return 0.85 * (this.nenryou(s, B, K, t) - this.nenryou(s, A, K, t) + this.o.hp * Math.max(0, Math.min(hp, this.moves.topOf(A) - A.hp.now))); // 0.85: 相手に動かされて外れる分を引く
  }
  /** 燃料の値打ち: 残ったMPと術式抵抗で、この先に出せる分 */
  nenryou(s, A, K, t0 = 0) {
    const t = K.T, cap = capOf(this.m, s, A), room = A.limitCasting ? cap : cap - A.resist.current; let ap = 0, am = 0, n = 0, hp = 0; for (const id of K.teki) { const h = s.actors[id]; if (h && isUp(h)) { ap += K.arm[id][0]; am += K.arm[id][1]; hp += Math.max(0, h.hp.now) + bars(h); n++; } } if (!n) return 0;
    let f = 0; for (const id of K.tomo) if (s.actors[id] && isUp(s.actors[id])) f++; const nagai = K.boss ? Math.max(0, Math.min(8, K.jumyou - 0.6 - t0)) : 8, so = this.soe(s, A), x = nagai * rotationOf(A, t, ap / n, am / n, cap, so.a, so.h, so.b), c = Math.max(1, hp / Math.max(1, f)), v = c * (1 - Math.exp(-x / c)); // 敵の体力の、自分の受け持ちの分まで。終わりが近い時は、出し惜しみをしない
    let mm = 0; if (K.tate && K.tn > 0) { const N = Math.min(7, hp / (7 * Math.max(1, f))), rl = (t.rot.rec ?? []).filter((e) => e.act && e.M > 0).sort((p, q) => p.mp - q.mp), q = rl.filter((e) => e.mp <= A.mp.now).sort((p, q) => q.M - p.M)[0] ?? rl[0], g = q?.M ?? 0, gr = Math.max(0, q?.R ?? 0), m = Math.min(N, (A.mp.now + g * N) / (K.tate.mp + g), (room + gr * N) / (K.tate.res + gr)) - 1; if (m > 0) mm = K.tn * 0.85 ** (1 + Math.max(0, (A.castLockRounds ?? 0) - 1)) * (1 - 0.85 ** m) / 0.15; } // この先、味方への攻撃を引き受けられる回数の分。1回目は uketomeru で数えてある
    if (!K.boss && K.sei.mamoru >= 1.1 && !TANK.has(K.yaku)) mm += Math.min(1, hp / (28 * Math.max(1, f))) * (this.o.mpne * Math.min(36, Math.max(0, A.mp.now)) + this.o.tene * (A.limitCasting || A.castLockRounds > 0 ? 0 : Math.min(9, Math.max(0, room)))); // 支える人のMPと抵抗の余地は、いつでも守りや治しに変わる。得の薄い強化に使い切らない
    if (K.boss && !this.michita(A)) mm += this.o.mpB * Math.min(1, nagai / 4) * Math.max(0, A.mp.now); /* 5MPで1回撃てる。戻す手も行動権を使うので、多く残っているほど、この先に撃てる数が増える */ const u = t.rot.use; return mm + this.o.nenryou * K.sei.semeru * v + (K.boss ? Math.min(1, nagai / 3) : 1) * this.o.tank * (0.25 + 0.75 * Math.min(1, v / Math.max(x, 1e-6))) * (0.8 * (1 - Math.exp(-Math.max(0, A.mp.now) / (2 * Math.max(4, u?.mp ?? 4)))) + 0.5 * (1 - Math.exp(-Math.max(0, room) / (3 * Math.max(1, u?.res ?? 1))))) - (t.rot.least > 0 && A.mp.now + (K.shizen ?? 0) < t.rot.least && !(K.boss && this.michita(A)) ? (0.6 + 0.4 * (t.rot.least - Math.max(0, A.mp.now)) / t.rot.least) * (K.boss ? this.o.kareB * Math.min(1, nagai / 4) : this.o.kareP * Math.min(1, hp / (20 * Math.max(1, f)))) : K.nuki && t.rot.least > 0 && A.mp.now < t.rot.least + 4 && !this.michita(A) ? 0.15 * this.o.kareB * Math.min(1, nagai / 4) : 0); // MPを戻す手の代金まで使い切ると、この先ずっと呪文が打てない。空に近いほど戻りにくい
  }
  /** 敵に付いた[出血]の値打ち。攻めるか動くたびに数の分の傷を受けて半分になり、ラウンドの終わりに消える。敵の番が済んだ後なら0 */
  chiNe(s, h, e, K) { const R = s.round, i = R.order?.indexOf(h.id) ?? -1, x = e.stacks ?? 1; if (i < R.activeIndex || i > R.activeIndex && R.done?.includes(h.id)) return 0; return K.sei.semeru * (i === R.activeIndex ? 0.6 : 0.9) * Math.min(Math.max(0, h.hp.now), x + (x >> 1)); }
  /** 味方 b が、MPが mp の時に、この先8ラウンドに出せる傷。呪文に要るMPに届かない人は、武器だけの分になる */
  dasu(s, b, mp, K) {
    const k = `${b.id}|${mp}|${b.resist.current}|${b.castLockRounds ?? 0}`, m = K.das ??= new Map(); let v = m.get(k); if (v !== undefined) return v; v = 0;
    try { let T = (K.dt ??= new Map()).get(b.id); if (!T) { T = hyou(this.m, s, b, this.value.table(s, b)).filter((o) => !o.once && !(o.kind === 'cast' && (hasKw(s.spells[o.id], '消尽') || kinshi(s.spells[o.id])))); T.rot = rotationKit(this.m, s, b, T); K.dt.set(b.id, T); } const a = K.arm[K.teki[0]] ?? [1, 1]; const so = this.soe(s, b); v = 8 * rotationOf({ ...b, mp: { ...b.mp, now: mp } }, T, a[0], a[1], capOf(this.m, s, b), so.a, so.h, so.b); } catch { /* 読めない人には渡さない */ }
    m.set(k, v); return v;
  }
  /** このターンに味方へ渡したMPの値打ち: 渡す前と後で、その人が出せる傷の差。敵が倒れる寸前なら、使う前に終わるので軽い */
  watashita(s, K) {
    let z = 0, hp = 0; for (const id of K.tomo) { const b = s.actors[id], m0 = K.mp0.get(id); if (id !== K.me && b && isUp(b) && b.mp.now > m0) z += Math.max(0, this.dasu(s, b, b.mp.now, K) - this.dasu(s, b, m0, K)); } if (!z) return 0;
    for (const id of K.teki) { const h = s.actors[id]; if (h && isUp(h)) hp += Math.max(0, h.hp.now) + bars(h); } const A = s.actors[K.me], k = K.oki, waru = k && A && this.mada(s, A, k.id) <= 2 && (A.mp.now < k.mp || capOf(this.m, s, A) - A.resist.current < k.res); /* 起こす代金を割ってまでは渡さない */ return K.sei.semeru * Math.min(1, hp / 40) * z * (waru ? 0.3 : 1);
  }
  /** 支える人から見た、期限の無い障壁の値打ち。次の敵のターンに受ける分は uketomeru が数えるので、ここは残った分が先のターンで役に立つ見込み。1人に積み過ぎると、敵が別の人を狙うので頭打ち */
  tsumi(s, K) {
    let z = 0; for (const id of K.tomo) { const b = s.actors[id]; if (!b || !isUp(b)) continue; let q = 0; for (const y of b.barriers ?? []) { const t = y.duration?.type ?? y.duration; if (!t || t === 'combat' || t === 'untilDepleted') q += Number(y.remaining) || 0; } if (q) z += this.o.tsumi * (id === K.me ? K.sei.kowa : K.mamoru(b)) * 12 * (1 - Math.exp(-q / 12)); } return z;
  }
  /** 敵 h に付いた e が、装甲を下げるか攻撃を当たりやすくする物なら、次の自分のターンまでに動くほかの味方の傷が何点増えるか。違う物なら null。自分の攻撃が増える分は、先読みの本物の規則で数えられる */
  yowameNe(s, h, e, K) {
    if (!this.o.yowa || K.boss) return null; const M = e.modifiers; if (!M?.length || !M.some((q) => q.value < 0 && /^armor\b/.test(q.stat) || q.value > 0 && /^hit\.taken/.test(q.stat))) return null;
    const c = K.yw ??= new Map(), k = `${h.id}|${naOf(e.name)}|${M.map((q) => q.stat + q.value).join()}|${JSON.stringify(e.duration)}|${e.startedRound ?? ''}|${s.round.number}|${s.round.activeIndex}|${h.effects.length}|${K.tomo.map((id) => { const b = s.actors[id]; return b && isUp(b) ? b.mp.now + ',' + b.pos.x + ',' + b.pos.y : '-'; }).join()}|${h.pos.x},${h.pos.y}`; let v = c.get(k); if (v !== undefined) return v; v = 0;
    const h0 = { ...h, effects: h.effects.filter((x) => x !== e) }, s0 = { ...s, actors: { ...s.actors, [h.id]: h0 } };
    for (const id of K.tomo) { const b = s.actors[id]; if (id === K.me || !b || !isUp(b) || b.isolated || !nokoru(s, b, e.duration, e.startedRound)) continue; try { v += Math.max(0, this.todoku(s, b, h, h.pos, K, false, false).v - this.todoku(s0, b, h0, h.pos, K, false, false).v); } catch { /* 読めない人は数えない */ } }
    c.set(k, v = Math.min(v, Math.max(0, h.hp.now))); return v;
  }
  /** 味方 b の通常攻撃を、もう1回増やす強化([ボディ・ワープ]など)が、1ターンに増やす傷。違う物なら 0 */
  mouIkkai(s, b, e, K) {
    if (!this.o.yowa) return 0; let p = null; for (const q of e.triggers ?? []) if (q.on === 'normal-attack-resolved') for (const x of q.effect ?? []) if (x.type === 'extraAttack') p = Number(x.penalty) || 0; if (p === null) return 0;
    const m = K.mi ??= new Map(); let v = m.get(b.id); if (v === undefined) { v = 0; try { const a = K.arm[K.teki[0]] ?? [1, 1]; for (const o of this.value.table(s, b)) if (o.kind === 'atk') { const h1 = Math.max(0.05, o.hit + p / 100); v = Math.max(v, h1 * Math.max(0.25 * o.dmg, o.dmg - Math.max(0, a[o.magic ? 1 : 0] - (o.pierce ?? 0)))); } } catch { /* 読めない人には渡さない */ } m.set(b.id, v); } return v;
  }
  /** 味方 b に付いた武器の強化 e が、1ターンの一番良い攻撃を何点増やすか。その武器で攻めない人なら 0 */
  soeKizu(s, b, e, K) {
    const w = e.weaponEnhance, rei = !w, m = K.sk ??= new Map(), k = `${b.id}|${naOf(e.name)}|${w?.weaponId ?? ''}|${Math.floor(b.mp.now)}`; let v = m.get(k); if (v !== undefined) return v; v = 0;
    try {
      const T = (K.ht ??= new Map()).get(b.id) ?? hyou(this.m, s, b, this.value.table(s, b)); K.ht.set(b.id, T); const a = K.arm[K.teki[0]] ?? [1, 1], d = rei ? 5.5 : avgDice(w.dice) + (Number(w.flat) || 0), h = rei ? 0 : (Number(w.hit) || 0) / 100, buki = (id) => b.weapons.find((x) => x.id === id), hoka = rei ? null : buki(w.weaponId); let v0 = 0, v1 = 0;
      for (const o of T) {
        if (!o.act || o.mp > b.mp.now || o.kind !== 'atk' && !o.n) continue; const ar = a[o.magic ? 1 : 0], n = o.n ?? 1, z0 = kizu(o, ar) - 0.3 * o.mp; v0 = Math.max(v0, z0); const x = o.kind === 'atk' ? buki(o.id) : null, noru = rei ? (o.kind === 'atk' ? x && !x.unarmed : b.weapons.some((y) => !y.unarmed)) : w.weaponId === '*' || (o.kind === 'atk' ? o.id === w.weaponId : !w.normalOnly && hoka && !hoka.unarmed);
        v1 = Math.max(v1, noru ? kizu({ ...o, dmg: o.dmg + (rei ? 1 : n) * d, hit: o.hit < 1 ? Math.min(0.95, o.hit + h) : 1 }, ar) - 0.3 * o.mp : z0);
      } v = Math.max(0, v1 - v0);
    } catch { /* 読めない人には渡さない */ } m.set(k, v); return v;
  }
  /** 味方 b が、この戦いで本当に攻撃しているか(0〜1)。守りに回って殴らない人に渡した強化は、使われずに切れる */
  naguruKa(s, b) { const m = this.uttaN?.get(b.id); return ((m?.a ?? 0) + 1.5) / ((m?.t ?? 0) + 2); } // uttaN: yomite.js が数える、2ラウンド目からの数 t と、そのうち敵を攻撃した数 a。まだ分からないうちは4回に3回と見る
  /** 強化 e が切れるまでに、味方 b が動く回数。もう動き終えた人は、次のラウンドから数える */
  nokoriKai(s, b, e) { const R = s.round.number, r = s.round.order.indexOf(b.id) > s.round.activeIndex && b.economy?.actionRight === 'ready' || s.round.activeIndex < 0 ? R : R + 1, d = e.duration; return (d?.type ?? d) === 'rounds' ? Math.max(0, Math.min(4.5, (d.startRound ?? e.startedRound ?? R) + (Number(d.rounds) || 2) - r)) : 4.5; }
  /** 付いている物の値打ち。敵の不調は得、味方の不調は損、味方の強化は少しだけ得 */
  tsuki(s, K) {
    let z = 0; for (const id of K.teki) { const h = s.actors[id]; if (h && isUp(h)) for (const e of h.effects) { if (e.standing || e.suspended) continue; if (!K.boss && naOf(e.name) === '出血') { z += this.chiNe(s, h, e, K); continue; } const yw = this.yowameNe(s, h, e, K); if (yw !== null) { z += Math.max(K.sei.yowame * 0.45, this.o.yowa * yw); continue; } let n = Math.min(6, e.stacks ?? 1); if (naOf(e.name) === '燃焼') n = Math.max(0, n - (K.arm[id]?.[1] ?? 0)); else if (!K.boss && naOf(e.name) === '帯電' && !this.kanden(s, K)) n = 0; if (e.kind === 'status') z += K.sei.yowame * 0.45 * (STATUS_WORTH[naOf(e.name)] ?? 0.8) * n; else if (e.kind === 'debuff') z += K.sei.yowame * 0.5; } }
    for (const id of K.tomo) { const b = s.actors[id]; if (b && isUp(b)) { let up = 0; for (const e of b.effects) { if (e.standing || e.suspended) continue; const k = naOf(e.name); if (e.kind === 'debuff' || e.kind === 'status' && (HARMFUL.has(k) || WARUI.has(k))) z -= 0.45 * (STATUS_WORTH[k] ?? 1.5) * Math.min(4, e.stacks ?? 1); else if (!e.kindleNext && (e.duration?.type ?? e.duration) !== 'thisTurn' && !e.weaponEnhance && k !== '励鋒' && !e.halveSingleTargetDamage && !kaesuOf(e) && (e.kind === 'status' || e.kind === 'buff' && !(e.modifiers?.length && e.modifiers.every((q) => /^(mp|hp)\.max$/.test(q.stat))))) up++; } z += 0.6 * Math.min(3, up); z += this.soeNe(s, b, K, id === K.me); } }
    return z;
  }
  /** 自分の後、敵の次のターンまでに動く味方が、敵 h を倒し切る見込み。傷は、その人の今のMPと抵抗と立ち位置で出せる分の、4分の3で数える */
  tsugite(s, h, K) {
    const hp = Math.max(0, h.hp.now) + bars(h); if (hp > K.atoMax) return 0; let d = 0, V = 1; for (const id of K.ato) { const b = s.actors[id]; if (!b || !isUp(b)) continue; const v = 0.75 * this.todoku(s, b, h, h.pos, K).v; d += v; V += (0.45 * v) ** 2; } return d > 0.5 ? phi((d - hp + 0.5) / Math.sqrt(V)) : 0;
  }
  /** ここでターンを終えた時の損得(与えた傷と燃料は別に数える) */
  owari(s, A, hs, K) {
    const kt = K.ato && hs.length === 1 ? this.tsugite(s, hs[0], K) : 0; let z = this.tsuki(s, K) - (1 - 0.85 * kt) * this.tachi(s, A, A.pos, hs, K) + this.o.tsugu * kt; if (hs.length) z += this.kaeshi(s, A, K); if (hs.length && !K.boss && K.sei.mamoru >= 1.1) z += this.tsumi(s, K); if (K.watasu) z += this.watashita(s, K);
    for (const id of K.tomo) { const b = s.actors[id]; if (!b) continue; if (!isUp(b)) z -= this.taoreta(b, K); z += this.o.hp * Math.max(0, b.hp.now); }
    if (K.itami) for (const id of K.itami) { const b = s.actors[id]; if (b && isUp(b)) z += this.o.itami * Math.min(Math.max(0, b.hp.now), 0.6 * this.moves.topOf(b)); }
    if (K.hiku) z += 0.7 * Math.min(Math.max(0, A.hp.now), 0.6 * this.moves.topOf(A)); // 前で戦う人の体力は、6割までは重く数える(減ったら治す)
    return z + this.sonae(s, A, K);
  }
  /** 敵の体力の合計。倒せば上乗せ */
  teki(s, K) { let z = 0; for (const id of K.teki) { const h = s.actors[id]; if (h && isUp(h)) z += (K.omo?.get(id) ?? 1) * (Math.max(0, h.hp.now) + 0.7 * bars(h) + (K.boss ? 0 : 10)) + (K.boss ? this.nokoriNe(h, Math.max(0, h.hp.now) + bars(h), K) : 0); } return z; }
  /** 大きい敵から見た、相手がまだ立っている事の重さ。体力が減るほど、倒し切るまでの残りが軽くなる */
  nokoriNe(h, hp, K) { return (K.taoseba?.get(h.id) ?? 14) * (0.42 + 0.58 * Math.sqrt(Math.min(1, Math.max(0, hp) / this.moves.topOf(h)))); }
  /** 平均の出目で「倒せた・倒せない」と決めた所を、倒せる率に直した分。z.kd は、相手ごとの、このターンに与えた傷の平均と散らばりと当たる率 */
  kireru(n, r, c, p, K) {
    let kd = n.kd, sa = 0; for (const id of K.teki) {
      const x = n.s.actors[id], y = r.actors[id]; if (!x || !isUp(x)) continue; const b0 = Math.max(0, x.hp.now) + bars(x), up = y && isUp(y), d0 = b0 - (up ? Math.max(0, y.hp.now) + bars(y) : 0); if (!(d0 > 0)) continue;
      const o = c.t === 'cast' ? K.T0.find((q) => q.id === c.spellId) : c.t === 'atk' ? K.T0.find((q) => q.kind === 'atk' && q.id === c.weaponId) : null, a = K.arm[id] ?? [0, 0], raw = o ? Math.max(0.25 * o.dmg, o.dmg - Math.max(0, a[o.magic ? 1 : 0] - o.pierce)) * (c.x > 1 ? c.x : 1) + (o.shock ? taiden(x) : 0) : 0, m = up ? d0 : Math.max(d0, raw), k = kd?.get(id) ?? { H: b0, D: 0, V: 0, p: 1, z: 0 };
      const q = { H: k.H, D: k.D + m, V: k.V + (0.33 * Math.max(1, m - (o?.shock ? taiden(x) : 0))) ** 2, p: k.p * p, z: 0 }, P = q.p * phi((q.D - q.H + 0.5) / Math.sqrt(q.V + 0.6)), ne = (K.omo?.get(id) ?? 1) * 2 + 0.6 * (K.taoseba?.get(id) ?? 14); q.z = (P - (up ? 0 : 1)) * ne; sa += q.z - k.z; if (kd === n.kd) kd = new Map(n.kd ?? []); kd.set(id, q);
    } return { kd, sa };
  }
  /** 大きい敵が、武器や技を当てた時だけ戻るMPと術式抵抗を、外れる率と一緒に覚えておく。平均の出目では必ず戻る事になるので、外れた時の損を hazure で引く */
  modori(s0, r, A, c, p) {
    const B = r.s.actors[A.id], l = s0._hu; if (l) r.s._hu = l; if (!B || !(p < 1) || c.t !== 'atk' && c.t !== 'act') return; const dai = c.t === 'act' ? Number(this.moves.actDef(A, c)?.cost?.mp) || 0 : 0, m = B.mp.now - A.mp.now + dai, u = A.resist.current - B.resist.current; if (m > 0 || u > 0) r.s._hu = [...(l ?? []), { q: 1 - p, m: Math.max(0, m), u: Math.max(0, u) }];
  }
  /** 当たらずに戻らなかった時に、燃料の値打ちがどれだけ落ちるかの見込み。MPを戻す手の代金を割る時は、大きく落ちる */
  hazure(s, A, K, t) { let z = 0; const f = this.nenryou(s, A, K, t); for (const e of s._hu) z += e.q * Math.max(0, f - this.nenryou(s, { ...A, mp: { ...A.mp, now: Math.max(0, A.mp.now - e.m) }, resist: { ...A.resist, current: A.resist.current + e.u } }, K, t)); return z; }
  /** 当たる率。平均の出目では必ず当たった事になるので、傷に掛けて戻す */
  ataru(s, A, c) {
    const kind = (w) => (w?.kind === 'magic' ? 'melee' : w?.kind ?? 'melee'), mod = (t, w) => { try { return this.m.stage.hitModifierOf(s, A.id, t, kind(w)).percent || 0; } catch { return 0; } }; let k = null, t = null, w = null;
    if (c.t === 'atk') { w = A.weapons.find((x) => x.id === c.weaponId); k = w?.skill; t = c.target; }
    else if (c.t === 'act') { const f = this.moves.actDef(A, c); if (f?.attack) { k = f.attack.skill ?? f.attack.weaponSkill; t = c.targets?.[0]; w = A.weapons.find((x) => x.skill === k); } }
    else if (c.t === 'cast') { const d = s.spells[c.spellId]; if (d.requiresSkill) k = d.requiresSkill; else if (c.attackTarget) { w = A.weapons.find((x) => x.id === c.attackWeapon) ?? A.weapons.reduce((a, b) => (skillOf(this.m, s, A, b.skill) > skillOf(this.m, s, A, a?.skill) ? b : a), A.weapons[0]); k = w?.skill; t = c.attackTarget; } }
    else if (c.t === 'choice') { const v = renshaOf(s); if (v) { k = v.weaponSkill; w = A.weapons.find((x) => x.skill === k); t = /^target:/.test(c.order?.[0] ?? '') ? c.order[0].slice(7) : this.moves.hostiles(s, A)[0]?.id; } } // 続けて射つ途中の問い
    if (!k) return 1; const v = (skillOf(this.m, s, A, k) + (t ? mod(t, w) : 0)) / 100, hs = t && (c.t === 'atk' || c.t === 'act') && kind(w) === 'melee' && v < 0.95 && this.m.board?.hasFlank?.(s, A.id, t); // 挟撃: 反対側に味方がいる近接攻撃は+20%
    return Math.max(0.01, hs ? Math.min(0.95, v + 0.2) : Math.min(0.99, v));
  }

  // ---- 手を並べる ----
  te(s, A, hs, K) { if (K.nz) { const z = K.nz, k = z.l[z.i++]; K.nz = null; try { return k ? this.te(s, A, hs, K).filter((c) => c.key === k) : []; } finally { K.nz = z; } } // 決めた並びをなぞる時
    if (s.pendingChoice) return s.pendingChoice.actorId === A.id ? this.moves.choice(s, A, true) : []; if (A.casting) return []; const M = this.moves, calm = M.noHarm(s, A), out = calm ? [] : M.attacks(s, A, hs); M.zen = true; M.yuki = (s1, A1, cs) => this.yuki(s1, A1, cs, hs, K);
    try { return this.te1(s, A, hs, K, M, calm, out); } finally { M.zen = false; M.yuki = null; }
  }
  /** 並び n の次に試す手。寄り方の筋の途中なら、その続きを先に試す */
  tsuzukeru(n, te, A, hs, K) {
    let l = MU; try { l = n.kimari?.length ? [this.kimeru(n.s, A, hs, n.kimari)] : n.first ? MU : this.yoseru(n.s, A, hs, K); } catch { /* 読めない時は、いつもの手だけ */ }
    if (n.tada && n.kimari?.length) return l.filter(Boolean); return l.length ? [...l.filter(Boolean), ...te] : te; // 筋のためだけに残した途中の並びは、続きの1手だけを試す
  }
  /** 筋の次の1手を、今の場面の手にする。唱えられなければ null */
  kimeru(s, A, hs, l) {
    const e = l[0], ato = l.slice(1); if (!e.id) return { key: `mv:${e.x},${e.y}`, t: 'move', a: A.id, to: { x: e.x, y: e.y }, ato };
    const M = this.moves, d = s.spells[e.id], out = [], z0 = M.zen, y0 = M.yuki; if (!d || this.m.spell.castBlocker(s, A.id, e.id, {}) !== null) return null;
    try { M.zen = true; M.yuki = (s1, A1, cs) => cs.filter((c) => c.x === e.x && c.y === e.y); M.shapes(s, A, d, specOf(this.m, d), hs, {}, out, 'turn'); } finally { M.zen = z0; M.yuki = y0; }
    const c = out.find((c) => (e.x === undefined ? !e.mizu || (c.cells ?? []).some((q) => q.x === A.pos.x && q.y === A.pos.y) : c.pos?.x === e.x && c.pos?.y === e.y)); return c ? { ...c, ato } : null;
  }
  /** 前で殴る人が、歩くだけでは隣へ届かない時の寄り方。歩幅を伸ばす呪文、歩き、動く呪文、動いて殴る呪文を組み、行動権を残したまま着く並びを、割の良い順に2つまで返す */
  yoseru(s, A, hs, K) {
    if (K.ichi !== 'mae' || A.side === 'foe' || A.economy.actionRight !== 'ready' || A.casting || A.castLockRounds > 0 || A.limitCasting || !hs.length || K.hiku && this.yowai(A, K) || this.m.effects.hasStatus(s, A.id, '朦朧')) return MU;
    const F = this.m.flow, h = hs.reduce((a, b) => (gapOf(A, b) < gapOf(A, a) ? b : a)), g0 = gapOf(A, h), m0 = F.remainingMove(s, A.id); if (g0 <= K.reach + E9 || g0 > 18) return MU;
    const B = s.board, kabe = new Set(B.blocked ?? []), iru = new Set(Object.values(s.actors).filter((b) => b.id !== A.id && isUp(b)).map((b) => b.pos.x + ',' + b.pos.y)), aki = (x, y) => x >= 0 && y >= 0 && x < B.cols && y < B.rows && !kabe.has(x + ',' + y) && !iru.has(x + ',' + y);
    const Q = []; { const n = Math.ceil(K.reach) + 2; for (let x = h.pos.x - n; x <= h.pos.x + n; x++) for (let y = h.pos.y - n; y <= h.pos.y + n; y++) if (aki(x, y) && gapOf(A, h, { x, y }) <= K.reach + E9) Q.push({ x, y }); } if (!Q.length) return MU;
    const walk = m0 >= 1 ? F.reachableCells(s, A.id, false) : []; if (walk.some((c) => gapOf(A, h, c) <= K.reach + E9)) return MU; // 歩いて届く時は、いつもの手で足りる
    const M = A.mp.now, room = capOf(this.m, s, A) - A.resist.current, yoi = (e) => e.mp <= M && e.res <= room && !A.spellStates?.[e.id]?.unusable, nb = nobasu(this.m, s, A).filter(yoi), ue = mizuNoUe(s, '潮溜まり', A.pos), kiru = K.T0.find((o) => o.kind === 'cast' && !o.act && ugoiteNaguru(s.spells[o.id]) && yoi({ id: o.id, mp: o.mp, res: teikou(s.spells[o.id]) }));
    const mizu = ue ? null : (A.spells ?? []).map((id) => ({ id, d: s.spells[id] })).filter((q) => q.d && mizuOku(this.m, q.d)).map((q) => ({ id: q.id, mizu: 1, mp: Number(q.d.mp) || 0, res: teikou(q.d) })).find(yoi);
    const hajime = [{ l: [], r: m0, mp: 0, res: 0, W: new Set([...walk, A.pos].map((c) => c.x + ',' + c.y)) }]; for (const e of nb) if (!idouDake(s.spells[e.id])) { hajime.push({ l: [{ id: e.id }], r: m0 + (ue && e.mizu ? e.mizu : e.d), b: 1, mp: e.mp, res: e.res, a: ue && e.mizu ? 1.5 : 0 }); if (mizu && e.mizu > e.d) hajime.push({ l: [{ id: mizu.id, mizu: 1 }, { id: e.id }], r: m0 + e.mizu, b: 1, mp: e.mp + mizu.mp, res: e.res + mizu.res, a: 1.5 }); } // b: 歩幅を伸ばす呪文と、移動権を使う呪文(《瞬踏》)は、同じターンに重ねられない
    const tobi = nb.filter((e) => idouDake(s.spells[e.id]) && !(s.spells[e.id].moveRightCost && A.economy.moveRight !== 'ready')), kd = kiru ? ugoiteNaguru(s.spells[kiru.id]) : 0, kr = kiru ? teikou(s.spells[kiru.id]) : 0, kv = kiru ? K.sei.semeru * kizu(kiru, K.arm[h.id]?.[0] ?? 1) : 0, out = [], tz = new Map(), ta = (c) => { const k = c.x + ',' + c.y; let v = tz.get(k); if (v === undefined) tz.set(k, v = this.tachi(s, A, c, hs, K)); return v; };
    const KR = kiru ? (() => { const o = new Map(); for (const q of Q) for (let x = q.x - kd; x <= q.x + kd; x++) for (let y = q.y - kd; y <= q.y + kd; y++) { if (!aki(x, y) || Math.hypot(x - q.x, y - q.y) > kd + E9) continue; const k = x + ',' + y, v = ta(q); if (!o.has(k) || o.get(k).v > v) o.set(k, { x, y, v, q }); } return [...o.values()]; })() : [];
    const nuru = Q.map((q) => ({ x: q.x, y: q.y, v: ta(q), q: null })), go = (S, tb, mato, mp, res, toku) => { // S: 歩幅の伸ばし方、tb: 動く呪文、mato: 着きたい所
      if (S.mp + mp > M || S.res + res > room || S.b && tb && s.spells[tb.id].moveRightCost) return; let b = null, v = Infinity; const nk = tb && s.spells[tb.id].moveRightCost, sokode = (x, y) => (nk ? x === A.pos.x && y === A.pos.y : (S.W ? S.W.has(x + ',' + y) : aki(x, y)) && Math.hypot(x - A.pos.x, y - A.pos.y) <= S.r + E9); // 移動権を使う呪文は、歩く前に唱える(歩いた後だと、行動権を払う事になる)
      for (const c of mato) { if (!tb) { const w = c.v + 0.1 * Math.hypot(c.x - A.pos.x, c.y - A.pos.y); if (w < v && sokode(c.x, c.y)) { v = w; b = { c, p: c }; } continue; }
        for (const [dx, dy] of HOU8) for (let k = 2; k * Math.hypot(dx, dy) <= tb.d + E9; k++) { const x = c.x - k * dx, y = c.y - k * dy, w = c.v + 0.1 * Math.hypot(x - A.pos.x, y - A.pos.y); if (w < v && sokode(x, y)) { v = w; b = { c, p: { x, y } }; } } }
      if (!b) return; const l = [...S.l]; if (b.p.x !== A.pos.x || b.p.y !== A.pos.y) l.push({ x: b.p.x, y: b.p.y }); if (tb) l.push({ id: tb.id, x: b.c.x, y: b.c.y }); if (b.c.q) l.push({ id: kiru.id, x: b.c.q.x, y: b.c.q.y }); out.push({ l, w: S.mp + mp + 0.6 * (S.res + res) - (S.a ?? 0) - toku + 0.3 * b.c.v, k: b.c.q ? 1 : 0 });
    };
    for (const S of hajime) for (const tb of [null, ...tobi]) { const mp = tb?.mp ?? 0, res = tb?.res ?? 0; go(S, tb, nuru, mp, res, 0); if (kiru) go(S, tb, KR, mp + kiru.mp, res + kr, kv); }
    out.sort((a, b) => a.w - b.w); const r = out.slice(0, 1), z = out.find((q) => q !== r[0] && q.k !== r[0].k) ?? out[1]; if (z) r.push(z); return r.map((q) => this.kimeru(s, A, hs, q.l)).filter(Boolean);
  }
  /** 動く呪文の行き先: 居心地の良いマスと、撃つ手の届くぎりぎりのマス */
  yuki(s, A, cs, hs, K) {
    if (!cs.length || !hs.length) return []; const l = cs.map((c) => ({ c, z: this.tachi(s, A, c, hs, K) })).sort((a, b) => a.z - b.z), out = l.slice(0, 2).map((q) => q.c);
    if (K.ichi === 'mae') { const near = (c) => { let n = Infinity; for (const h of hs) n = Math.min(n, gapOf(A, h, c)); return n; }; const b = l.filter((q) => near(q.c) <= K.reach + E9)[0]; if (b) out.push(b.c); }
    if (K.gen?.ima) { const zz = new Map(l.map((q) => [q.c, q.z])); for (const c of K.gen.yuki(s, A, cs, hs, (c) => zz.get(c))) if (!out.includes(c)) out.push(c); }
    return out;
  }
  te1(s, A, hs, K, M, calm, out) {
    out.push(...this.aruku(s, A, M.casts(s, A, 'turn', hs, calm).filter((c) => K.gen?.yurusu.has(c.spellId) || !kinshi(s.spells[c.spellId]) && !ugokasu(s, A, c)), K), ...M.activates(s, A, hs, 'turn', calm), ...M.offers(s, A));
    if (A.spells?.length && A.castLockRounds <= 0 && !A.limitCasting && (K.gen?.genkai || A.resist.current >= capOf(this.m, s, A))) out.push({ key: 'limit', t: 'limit', a: A.id }); // 上限に着いたら、そのターンのうちに宣言できる(着いたまま終えると、次のターンを丸ごと無駄にする)。呪文だけの者が、わざと使い切って宣言する回し方は、損(genkai)を付けて止める。刻印で1ラウンドで明ける最初の1回は、使い切ってすぐ宣言してよい
    if (M.karaka(s, A, !!K.gen?.atsu || K.amari > 0 && K.amari === s.round?.number)) out.push({ key: 'atsu', t: 'atsu', a: A.id }); // 魔力収集
    if (kenzou(s)) out.push(...M.kowasu(s, A, hs, calm, out));
    this.ashi(s, A, hs, K, out); if (K.gen) out = K.gen.nozoku(s, K.gen.fuyasu(s, out));
    if (this.m.effects.hasStatus(s, A.id, '朦朧')) { if (A.economy.movedThisTurn) return out.filter((c) => !M.usesAction(s, A, c)); if (A.economy.actedThisTurn) return out.filter((c) => c.t !== 'move'); return out.filter((c) => !c.sprint); }
    return out;
  }
  /** 動くだけの呪文で、歩いても行けるマスへ動く手は、普通に歩く手に替える。歩くと機会攻撃をもらう時だけ、呪文の手も残す */
  aruku(s, A, l, K) {
    let w = null; const out = [], has = new Set(); for (const c of l) {
      const p = c.t === 'cast' && c.pos && idouDake(s.spells[c.spellId]) ? c.pos : null; if (!p) { out.push(c); continue; }
      if (!w) { w = new Set(); const F = this.m.flow; if (F.remainingMove(s, A.id) >= 1) for (const q of F.reachableCells(s, A.id, false)) w.add(`${q.x},${q.y}`); }
      const k = `${p.x},${p.y}`; if (!w.has(k)) { if (Math.hypot(p.x - A.pos.x, p.y - A.pos.y) > 2.5 && !this.aruketa(s, A, p, K) || this.mijikai(s, A, p, K)) out.push(c); continue; } if (this.moves.oaLoss(s, A, p) > 0.05) out.push(c); if (!has.has(k) && !K.been?.has(k)) { has.add(k); out.push({ key: 'mv:' + k, t: 'move', a: A.id, to: { x: p.x, y: p.y } }); }
    } return out;
  }
  /** この番で使わなかった行動権が、そのまま消えるか。残して終えて戻ってきた番と、後に動く人がもう居ない番。回避にも、戻る番にも使えないので、ほかにする事が無ければ、MPが少なくなくても魔力収集をする */
  kieru(s, A) {
    const R = s.round, L = s.flow?.turnLast ?? []; if (!R?.order?.includes(A.id)) return false; if (L.some((x) => !x.waiting && x.actorId === A.id)) return true;
    return !R.order.some((id) => { const b = s.actors[id]; return id !== A.id && b && isUp(b) && !b.noTurn && (b.delayed || !R.done?.includes(id) || L.some((x) => x.waiting && x.actorId === id)); });
  }
  /** 隣の敵を殴る手が一番に選ばれた時、1手か2手の歩きで味方と挟めるなら、先に回る(当たる率が2割上がる。殴った後に回るのと、使う足は同じ)。殴った後に離れる並びは、足を残すために変えない */
  mawaru(s, A, K, l) {
    if (this.m.effects.hasStatus(s, A.id, '朦朧')) return; /* 動くか行動するかのどちらか一方だけの間は、回り込むと殴れなくなる */ const q = l[0], c = q?.c, h = c?.t === 'atk' && A.side !== 'foe' && !s.pendingChoice ? s.actors[c.target] : null, F = this.m.flow; if (!h || A.weapons?.find((x) => x.id === c.weaponId)?.kind !== 'melee' || gapOf(A, h) > 1.5 + E9 || F.remainingMove(s, A.id) < 1) return;
    const e = q.s?.actors[A.id], hs = this.moves.hostiles(s, A); if (e && gapOf(e, h) > 1.5 + E9 || this.ataru(s, A, c) >= 0.95 || this.hasamu(s, A, A.pos, [h])) return;
    const iru = (p) => Object.values(s.actors).some((b) => b.id !== A.id && isUp(b) && b.pos.x === p.x && b.pos.y === p.y), yoi = (p) => !iru(p) && !K.been?.has(`${p.x},${p.y}`), te = (p) => ({ key: `mv:${p.x},${p.y}`, t: 'move', a: A.id, to: { x: p.x, y: p.y } }), z0 = this.tachi(s, A, A.pos, hs, K), walk = F.reachableCells(s, A.id, false); let b = null, bv = Infinity;
    for (const id of K.tomo) {
      const f = s.actors[id]; if (!f || id === A.id || !isUp(f) || f.incapacitated || gapOf(f, h) > 1.5 + E9) continue; const X = { x: 2 * h.pos.x - f.pos.x, y: 2 * h.pos.y - f.pos.y }; if (!yoi(X) || !this.hasamu(s, A, X, [h])) continue;
      const d = this.tachi(s, A, X, hs, K) - z0; if (d > 1 || d >= bv) continue; let r = null;
      if (walk.some((p) => p.x === X.x && p.y === X.y)) r = [te(X)]; else for (const p of walk.filter((p) => gapOf(A, h, p) <= 1.5 + E9 && yoi(p)).sort((p, w) => Math.hypot(p.x - A.pos.x, p.y - A.pos.y) + Math.hypot(p.x - X.x, p.y - X.y) - Math.hypot(w.x - A.pos.x, w.y - A.pos.y) - Math.hypot(w.x - X.x, w.y - X.y)).slice(0, 2)) { const n = this.susumu(s, te(p)); if (n && n.oa < 0.05 && F.reachableCells(n.s, A.id, false).some((w) => w.x === X.x && w.y === X.y)) { r = [te(p), te(X)]; break; } }
      if (r && this.moves.oaLoss(s, A, r[0].to) < 0.05) { b = r; bv = d; }
    }
    if (!b) return; const path = [...b, c, ...q.path.slice(1).filter((w) => w.t !== 'move')], i = l.findIndex((w) => w.c?.key === b[0].key); if (i >= 0) l.splice(i, 1); l.unshift({ c: b[0], v: q.v + 0.5, s: q.s, path, next: path[1].key, z: null });
  }
  /** このターンに歩き始めた所から、呪文を使わずに歩いて行けたマスか(歩いただけで、まだ何もしていない時) */
  aruketa(s, A, p, K) { if (!K.been?.size) return false; const n = this.m.flow.remainingMove(s, A.id); for (const k of K.been) { const [x, y] = k.split(',').map(Number); if (Math.hypot(p.x - x, p.y - y) <= n + Math.hypot(A.pos.x - x, A.pos.y - y) + E9) return true; } return false; }
  /** 2マスまでの短い移動の呪文を唱えてよい時: 隣の敵から機会攻撃をもらわずに離れる、予告された大技の範囲から出る、もう歩けない所から殴れる所へ入る */
  mijikai(s, A, p, K) {
    const hs = this.moves.hostiles(s, A), X = abunai(s, A); if (X && hairu(X, A.pos) && !hairu(X, p)) return true; if (Math.hypot(p.x - A.pos.x, p.y - A.pos.y) < 1.6) return false; /* 1マスだけの《瞬踏》は、大技から出る時のほかは使わない(1マス離れても、敵の手はまだ届く) */ if (this.moves.oaNear(s, A, hs).some((q) => gapOf(A, q.h, p) > q.r)) return true;
    return A.economy.actionRight === 'ready' && hs.some((h) => gapOf(A, h) > K.reach + E9 && gapOf(A, h, p) <= K.reach + E9) && K.ichi === 'mae';
  }
  /** 行き先。立ち位置として一番良い所と、手が届くようになる所だけを、数を絞って出す */
  ashi(s, A, hs, K, out) {
    const M = this.moves, F = this.m.flow, left = F.remainingMove(s, A.id); if (!hs.length) return; const has = new Set(out.filter((c) => c.t === 'move').map((c) => c.key)), walk = left >= 1 ? F.reachableCells(s, A.id, false) : [];
    const put = (tag, c, more) => { if (!c) return; const k = `${tag}:${c.x},${c.y}`; if (has.has(k) || K.been?.has(`${c.x},${c.y}`)) return; has.add(k); out.push({ key: k, t: 'move', a: A.id, to: { x: c.x, y: c.y }, ...more }); };
    const near = (c) => { let n = Infinity; for (const h of hs) n = Math.min(n, gapOf(A, h, c)); return n; }, best = (l, f) => { let b = null, v = Infinity; for (const c of l) { const x = f(c); if (x < v) { v = x; b = c; } } return b; };
    const son = new Map(), z = (c) => { const k = c.x * 1000 + c.y; let v = son.get(k); if (v === undefined) son.set(k, v = this.tachi(s, A, c, hs, K) + 0.03 * Math.hypot(c.x - A.pos.x, c.y - A.pos.y)); return v; };
    if (walk.length) {
      put('mv', best(walk, z)); if (K.ichi === 'mae' || K.nagi || K.boss && A.economy.actionRight === 'ready' && !hs.some((h) => K.T0.some((o) => o.act && o.kind !== 'act' && o.mp <= A.mp.now && gapOf(A, h) <= o.range + left + E9 && kizu(o, (K.arm[h.id] ?? [0, 0])[o.magic ? 1 : 0]) >= 0.8))) put('mv', best(walk, (c) => near(c) + 0.05 * z(c)));
      if (K.ichi === 'mae' && A.side !== 'foe' && A.economy.actionRight === 'ready' && !(K.hiku && this.yowai(A, K))) for (const h of hs.length > 2 ? hs.slice(0, 2) : hs) if (K.tomo.some((id) => id !== A.id && isUp(s.actors[id]) && gapOf(s.actors[id], h) <= 1.5 + E9)) put('mv', best(walk.filter((c) => gapOf(A, h, c) <= 1.5 + E9 && this.hasamu(s, A, c, [h])), z)); // 味方と挟める所
      if (A.economy.actionRight === 'ready' || K.flash.length) for (const r of A.economy.actionRight === 'ready' ? K.kyori : K.flash) for (const h of hs.length > 2 && !K.boss ? hs.slice().sort((a, b) => gapOf(A, a) - gapOf(A, b)).slice(0, 2) : hs) if (gapOf(A, h) > r + E9) put('mv', best(walk.filter((c) => gapOf(A, h, c) <= r + E9), z)); // 届くようになる所
      if (K.ichi !== 'mae' && A.side !== 'foe' && A.economy.actionRight === 'ready') for (const r of K.kyori) if (r > 3 && near(A.pos) > r + E9) put('mv', best(walk.filter((c) => near(c) <= r + E9), (c) => Math.hypot(c.x - A.pos.x, c.y - A.pos.y) + 0.02 * z(c))); // 撃った後に下がる足が残る、一番近い所
      if (K.ichi !== 'mae' && A.economy.actionRight === 'ready') { const d0 = near(A.pos), p = this.nobi(A, K); for (const r of K.kyori) if (r > 3 && d0 < r + p - 0.4) put('mv', best(walk.filter((c) => near(c) <= r + p + E9 && near(c) > d0 + 0.4), (c) => -near(c) + 0.05 * z(c))); } // 離れてから撃つ
      if (K.aid) { let b = null, v = 0; const q = this.hoka(s, A, hs, K); q.f.forEach((f, j) => { let x = 0; for (const h of q.h) x += h.l[j].v; x = this.itami(0.5 * x, 0.7 * x, x, f); if (x > v) { v = x; b = f; } }); if (b && gapOf(A, b) > K.aid + E9) put('mv', best(walk.filter((c) => gapOf(A, b, c) <= K.aid + E9), z)); } // 危ない味方に、支える呪文の届く所
      if (K.watasu) { let b = null, v = 1; for (const id of K.tomo) { const f = s.actors[id]; if (id === A.id || !f || !isUp(f) || f.mp.now > K.mp0.get(id)) continue; const x = this.dasu(s, f, f.mp.now + 4, K) - this.dasu(s, f, f.mp.now, K); if (x > v) { v = x; b = f; } } if (b && gapOf(A, b) > K.watasu + E9) put('mv', best(walk.filter((c) => gapOf(A, b, c) <= K.watasu + E9), z)); } // MPを渡すと一番得をする味方に、手の届く所
      const down = M.fallen(s, A)[0]; if (down) for (const id of A.spells ?? []) { const d = s.spells[id]; if (raises(d)) { const r = specOf(this.m, d).range ?? 1; if (gapOf(A, down) > r) put('mv', best(walk.filter((c) => gapOf(A, down, c) <= r + E9), z)); } }
      if (!K.boss) for (const f of yoiMasu(M, s, A)) put('mv', best(walk.filter(f), z)); // 泉の近くで終える所。得かどうかは、点で決まる
      M.hanareru(s, A, hs, walk, out);
      if (K.gen?.ima) K.gen.ashi(s, A, walk, K.gen.ima.gm, put, best, z, hs);
    }
    M.yokeru(s, A, hs, left, out);
    if (A.economy.actionRight === 'ready' && !A.economy.actedThisTurn && F.sprintLimit(s, A.id) > left + 0.9) { const run = F.reachableCells(s, A.id, true).filter((c) => Math.hypot(c.x - A.pos.x, c.y - A.pos.y) > left + 1e-6); if (run.length) { put('run', best(run, z), { sprint: true }); if (K.nagi) put('run', best(run, (c) => near(c) + 0.05 * z(c)), { sprint: true }); if (K.gen?.ima) K.gen.hashi(s, A, run, K.gen.ima.gm, put, best, z, hs); } }
  }

  // ---- 組む ----
  /** 手 c で n から r へ進んだ所の点を付けて、並びの1つにする */
  hyouka(n, c, r, t, K, root, did = new Map(), ki = c.key, p0 = this.ataru(n.s, n.s.actors[K.me], c), pp = (n.pp ?? 1) * p0) {
    const o = this.o, A = n.s.actors[K.me];
    let p = p0, yz = n.yz; if (r.yo) { const b0 = n.s.actors[r.yo.id], b1 = r.s.actors[r.yo.id], h0 = Math.max(0.5, b0.hp.now + bars(b0)), d = h0 - (isUp(b1) ? b1.hp.now + bars(b1) : 0), w = (yz?.[r.yo.id] ?? 1) * (r.yo.free ? 1 : r.yo.v < 0.3 ? 0.05 : d >= h0 ? 0.85 : d >= 0.5 * h0 ? 0.5 : 0.15); p = Math.max(0.01, p * (1 - w * r.yo.v)); yz = { ...yz, [r.yo.id]: (yz?.[r.yo.id] ?? 1) - w }; }
    if (K.boss) this.modori(n.s, r, A, c, p); const dd = this.teki(n.s, K) - this.teki(r.s, K); let adj = n.adj - o.te1 - 1.3 * r.oa * (0.4 + K.sei.kowa) - (K.hiku && r.oa > 0.3 && this.yowai(A, K) ? 12 : 0) - (c.t === 'act' && this.moves.actDef(A, c)?.cost?.consume ? o.shina : 0); const tkw = K.boss || p >= 1 ? 0 : (1 - p) * Math.max(0, this.tsuki(r.s, K) - this.tsuki(n.s, K)); adj -= tkw; /* 外れたら、命中で付く物も付かない */ if (p < 1 && dd > 0) adj -= (1 - p) * dd * K.sei.semeru; else if (c.t === 'atk' && p < 0.44) adj += p * K.sei.semeru * (this.value.table(n.s, A).find((x) => x.id === c.weaponId)?.dmg ?? 0) * 0.7;
    if (c.t === 'cast' || c.t === 'act') adj -= this.daikin(n.s, r.s, K); const g = t || !K.gen ? null : K.gen.tasu(n, c, r.s, r.oa); if (g) adj += g.v; if (K.gen?.kz && c.t === 'cast') r.s._kz = { ...n.s._kz, [c.spellId]: (n.s._kz?.[c.spellId] ?? 0) + 1 };
    const ki2 = K.boss && dd > 0 ? this.kireru(n, r.s, c, p, K) : null; if (ki2) adj += ki2.sa * K.sei.semeru; if (c.t === 'limit') { if (K.boss) { if (!K.dual && !hayaGen(A)) adj -= K.buki ? o.genkaiB : o.genkai; } else if (A.resist.current >= capOf(this.m, n.s, A)) adj += 0.6; else if (!hayaGen(A)) adj -= K.buki ? o.tsukiruB + o.genkaiB : o.tsukiru + o.genkai; } /* 味方の損は、上限に着けた所で1度だけ引く。着いた後は、点が同じなら宣言する */ if (!K.boss && c.t === 'cast' && !hayaGen(A)) { const B = r.s.actors[A.id]; if (A.resist.current < capOf(this.m, n.s, A) && B.resist.current >= capOf(this.m, r.s, B)) adj -= (K.buki ? o.tsukiruB + o.genkaiB : o.tsukiru + o.genkai) + o.tsukiruR * Math.max(0, this.yochi0(root.s, K) - 3); }
    const kd = ki2?.kd ?? n.kd, k0 = n.k0 ?? n.kp ?? 0, kp = K.boss ? Math.max(n.kp ?? 0, k0 + (1 - k0) * this.kateru(n.s, kd, K)) : this.taosu(n, A, p, dd, K), z = { kd, k0, s: r.s, gm: g?.gm ?? n.gm, kp, kv: (n.kv ?? 0) + (kp - (n.kp ?? 0)) * this.omosa(t, K) * (1 - (n.kt ?? 0)), acc: n.acc, d0: n.d0, adj, first: n.first ?? c, path: [...n.path, c], v: 0, y: 0, saki: did, ki, mae: n, p, yz, dd }; this.tensuu(z, t, K);
    z.tkw = (n.tkw ?? 0) + tkw; z.pp = pp; z.kt = n.kt; z.nk = n.nk; if (r.nb) { const b = { ...z, s: r.nb, adj: n.adj - o.te1, kp: n.kp, kv: n.kv, kd: n.kd }; this.tensuu(b, t, K); const so = z.v - b.v; if (so > 0) { const nk = n.nk ?? 1, q = nk * Math.min(0.12, 0.03 + 0.003 * so); z.nk = nk - q; z.adj -= q * so / Math.max(0.2, this.omosa(t, K)); z.v -= q * so; z.y -= q * so; } } // 相手は、こちらの損が大きい呪文ほど相殺してくる
    if (r.ns) { z.adj -= 0.8; z.v -= 0.8; z.y -= 0.8; } if (c.t === 'move') z.oa = r.oa; return z;
  }
  /** 手の並びを、始めから順に進める。どれか1つでも通らなければ null */
  tadoru(n, l, t, K, root) { for (const c of l) { const r = this.susumu(n.s, c); if (!r) return null; const B = r.s.actors[K.me]; if (!B || !isUp(B)) return null; n = this.hyouka(n, c, r, t, K, root); } return n; }
  /** 噛み合う組を、ひと続きの手にして出す。いまは「HPを払う刹那 → このターンに払ったHPで強くなる呪文」。払ったHPが上限に届くまで、足りない分だけ重ねる */
  kumiTe(n, te, K, root) {
    const s = n.s, A = s.actors[K.me], M = this.moves, out = []; let hs = null; const hpHarau = (c) => { const e = s.spells[c.spellId]?.extraCost; return parseInt(e?.hp, 10) || (/X/.test(String(e?.hpExpr ?? '')) ? Number(c.x) || 0 : 0); }; // 払う数を選べる呪文は、選んだ数
    for (const id of A.spells ?? []) { const d = s.spells[id], cap = d ? chiOf(d) : 0; if (!cap || M.usesAction(s, A, { t: 'cast', spellId: id }) && A.economy.actionRight !== 'ready') continue;
      const need = cap - (A.hpPaidTurn ?? 0); if (need <= 0) continue; const seen = new Set(), moto = te.filter((c) => { if (c.t !== 'cast' || c.spellId === id) return false; const k = c.spellId + (c.x !== undefined && (c.targets ?? []).every((q) => q === A.id) ? '!' : ''); if (seen.has(k)) return false; const hp = hpHarau(c); if (!(hp > 0) || hp >= A.hp.now || M.usesAction(s, A, c)) return false; seen.add(k); return true; }).sort((a, b) => this.motoNe(s, b) + (b.x ?? 0) - this.motoNe(s, a) - (a.x ?? 0)).slice(0, 4); if (!moto.length) continue; /* 自分に向けた物(引く相手のいない《シュグタ》)と、敵に向けた物は、別の手として比べる */
      const kumi = moto.map((c) => [c]); if (moto.length > 1 && hpHarau(moto[0]) < need) for (const c of moto.slice(1)) if (c.spellId !== moto[0].spellId && hpHarau(c) + hpHarau(moto[0]) < A.hp.now) kumi.push([moto[0], c]);
      for (const l of kumi) { const z = this.tadoru(n, l, 0, K, root); if (!z) continue; const B = z.s.actors[K.me]; hs ??= M.hostiles(s, A); const nerau = M.casts(z.s, B, 'turn', M.hostiles(z.s, B)).filter((c) => c.spellId === id && (c.targets ?? []).some((q) => K.teki.includes(q))).slice(0, 2); for (const c of nerau) { const y = this.tadoru(z, [c], 0, K, root); if (y) out.push(y); } }
    } return out;
  }
  /** 組の1つ目に使う呪文の順。MPや術式抵抗が戻る物、相手に何かを付ける物を先に */
  motoNe(s, c) { const w = spellWorth(this.m, s.spells[c.spellId]); return 1.5 * (w.mp || 0) + 1.5 * (w.resist || 0) + (parseInt(s.spells[c.spellId].extraCost?.hp, 10) || 0) - (typeof s.spells[c.spellId].mp === 'number' ? s.spells[c.spellId].mp : 0); }
  /** 良い並びの中で、行動権を使わない手を、その前の攻撃より先に出した並びも試す(付与や、HPを払う呪文を、攻撃の後に使っていた時) */
  narabe(root, all, K, limit) {
    const kagi = (l) => l.map((c) => c.key).join('>'), mita = new Set(all.slice(0, 60).map((z) => kagi(z.path))), out = []; let n = 0; const moto = all.slice(0, 5);
    for (let q = 0; q < moto.length && n < 10; q++) { const z = moto[q], l = []; for (let x = z; x.mae; x = x.mae) l.unshift(x); if (l.length < 2 || l.length !== z.path.length) continue; const i = l.findIndex((x) => x.dd > 0.5); if (i < 0) continue;
      for (let j = i + 1; j < l.length && n < 10; j++) { const c = l[j].path.at(-1); if (c.t !== 'cast' && c.t !== 'act' || l[j].dd > 0.5 || this.moves.usesAction(l[j].mae.s, l[j].mae.s.actors[K.me], c)) continue;
        const p = z.path.slice(); p.splice(j, 1); p.splice(i, 0, c); const k = kagi(p); if (mita.has(k) || K.dame?.(p[0])) continue; mita.add(k); n++; const y = this.tadoru(root, p, 0, K, root); if (y && y.v > z.v + 0.05) { out.push(y); if (moto.length < 9) moto.push(y); } if (limit && this.clock() > limit) return out; } }
    return out;
  }
  /** 1ターン分の並びを探す。戻りは、途中で終えた物も入れた並びの一覧(良い順) */
  hitotsu(root, t, K, limit, wake = null) { // wake: { seat, crew, tsu }。1手目を読み手で手分けする時の、自分の受け持ち
    const o = this.o, w = wake ? Math.min(o.wakeH, o.haba[0]) : o.haba[Math.min(t, o.haba.length - 1)], toi = !!root.s.pendingChoice, all = toi ? [] : [root], seen = new Map(toi ? [] : [[this.shirushi(root.s, K), 9]]); let beam = [root]; // 問いの途中では、答えずに終える事はできない
    for (let k = 0, kk = o.te[Math.min(t, o.te.length - 1)] + 2 * (kenri(root.s.actors[K.me]) - 1); k < kk && beam.length; k++) {
      if (k) for (const q of K.suji ?? []) if (!beam.includes(q)) { q.tada = true; beam.push(q); } K.suji = null; // 寄り方の筋は、着くまで捨てない(k が0の時に残っているのは、前に組んだ並びの分)
      const next = []; for (const n of beam) {
        const A = n.s.actors[K.me]; if (!A || !isUp(A)) continue; const hs = this.moves.hostiles(n.s, A), kids = [], did = new Map();
        if (K.gen) K.gen.ima = t ? null : n; const te = this.te(n.s, A, hs, K); const teS = this.tsuzukeru(n, te, A, hs, K); if (wake && !n.first) wake.n = teS.length; for (let j = 0; j < teS.length; j++) { const c = teS[j]; if (wake && !n.first && j % wake.crew !== wake.seat && !(wake.seat >= teS.length && j === wake.seat % teS.length) && c.key !== wake.tsu) continue; // 1手目の数より読み手が多い時は、余った読み手も同じ手を受け持ち、2番目の並びから読む(kumu)
          if (!n.first && K.dame?.(c)) continue; const ki = A.usage?.limitedSpellRight && c.t === 'cast' && !specOf(this.m, n.s.spells[c.spellId]).flash ? c.key + '|権利' : c.key; // 行動権を使う呪文も、命中でもらった権利で唱える時は、別の手として試し直す
          const kz = K.boss && c.t === 'cast' ? c.targets?.length ?? 0 : 0, kz0 = n.saki?.kazu?.get(ki) ?? 0; if (c.t !== 'move' && n.saki?.has(ki) && !n.saki.get(ki) && !(kz > kz0)) { did.set(ki, false); if (kz0) (did.kazu ??= new Map()).set(ki, kz0); continue; } if (kz) (did.kazu ??= new Map()).set(ki, kz); // 当たる相手が増える所へ動いた時は、範囲の呪文を試し直す
          if (n.saki?.kara?.has(ki) && n.path.at(-1)?.t === 'move' && (c.targets?.length || c.cells || c.pos)) { did.set(ki, true); (did.kara ??= new Set()).add(ki); continue; } // 狙いの決まっている空の手は、自分が動いただけでは空のまま。攻めた後などに、もう一度試す
          const r = this.susumu(n.s, c); did.set(ki, false); if (!r) continue; if ((c.t === 'cast' || c.t === 'act') && this.karauchi(n.s, r.s, K) && !(!t && K.gen && !this.kasane(n.s, r.s, c, K) && (K.gen.tasu(n, c, r.s, r.oa)?.v ?? 0) > 0)) { /* 行動原理に当てはまる手は、空に見えても外さない */ did.set(ki, true); (did.kara ??= new Set()).add(ki); continue; } /* 今は空でも、続きの手の後なら効く事が在る(相手に[帯電]が付いた後の《一滴の宣戦》など) */ if (!n.first && c.t === 'move') c.oa = r.oa; const B = r.s.actors[K.me]; if (!B || !isUp(B)) continue; const sg = this.shirushi(r.s, K), p0 = this.ataru(n.s, A, c), pp = (n.pp ?? 1) * p0; if (pp <= (seen.get(sg) ?? -1) + 0.02) continue; seen.set(sg, pp); /* 同じ場面でも、そこまで当たる率の高い並びは残す */
          const z = this.hyouka(n, c, r, t, K, root, did, ki, p0, pp); next.push(z); kids.push(z); if (c.ato) { z.kimari = c.ato; (K.suji ??= []).push(z); }
        }
        if (!t && !toi && o.kumi && (k === 0 || k === 1 && n.first?.t === 'move' && beam.indexOf(n) < 4)) this.kumiTe(n, te, K, root).forEach((z, i) => { if (wake && !n.first && i % wake.crew !== wake.seat && z.first.key !== wake.tsu || !n.first && K.dame?.(z.first)) return; const sg = this.shirushi(z.s, K); if (seen.has(sg)) return; seen.set(sg, z.pp ?? 1); next.push(z); });
        kids.sort((a, b) => b.y - a.y); let m = 0; for (const z of kids) { const c = z.path.at(-1); if (c.t === 'move') continue; if (m++ < o.nokori || !t && c.spellId && K.gen?.renzaId?.has(c.spellId)) did.set(z.ki, true); }
        if (limit && this.clock() > limit) break;
      }
      next.sort((a, b) => b.y - a.y); all.push(...next); beam = next.slice(0, w); if (!K.boss && o.nokosu && next.length > w && t < 2) { /* 撃てる見込みの在る並びを、必ずいくつか残す */ const iku = (z) => z.mi > 0.3 || z.d0 - this.teki(z.s, K) > 0.5; let i = t ? 1 : o.nokosu; for (const z of beam) if (iku(z) && --i <= 0) break; for (let j = w; i > 0 && j < next.length; j++) if (iku(next[j])) { beam.push(next[j]); i--; } } if (limit && this.clock() > limit) break;
    }
    return this.muda((K.boss ? this.nigezon(all) : all).sort((a, b) => b.v - a.v), K);
  }
  /** 味方が手1つで払ったMPと術式抵抗の代金。戻した分は差し引き、敵の残りの体力が少ない時は軽くする。開戦前は、MPが満ちていて抵抗も戻るので数えない */
  daikin(s, z, K) {
    if (K.boss || s.round.number < 1 || K.sei.mamoru >= 1.1 && !TANK.has(K.yaku)) return 0; const a = s.actors[K.me], b = z.actors[K.me]; if (!a || !b || b.limitCasting && !a.limitCasting) return 0; const v = (this.o.kane * (a.mp.now - b.mp.now) + this.o.kaneR * (b.resist.current - a.resist.current)) * Math.min(1, K.sei.semeru / 1.55); if (!(v > 0)) return 0;
    let hp = 0, f = 0; for (const id of K.teki) { const h = z.actors[id]; if (h && isUp(h)) hp += Math.max(0, h.hp.now) + bars(h); } for (const id of K.tomo) if (z.actors[id] && isUp(z.actors[id])) f++; return v * Math.min(1, hp / (28 * Math.max(1, f)));
  }
  /** 味方に、敵の[帯電]を爆ぜさせられる人(感電の傷を与える呪文、武器への付与、技、持ち物の働きを持つ人)が居るか。1回読むごとに1度だけ調べる */
  kanden(s, K) { if (K.kd !== undefined) return K.kd; for (const id of K.tomo) { const b = s.actors[id]; if (!b || !isUp(b)) continue; if (b.effects.some((f) => !f.suspended && (f.activated || f.triggers) && /感電/.test(JSON.stringify([f.activated, f.triggers])))) return K.kd = true; for (const q of b.spells ?? []) { const d = s.spells[q]; if (!d) continue; let v = kn.get(d); if (v === undefined) kn.set(d, v = /感電/.test(JSON.stringify([d.effect, d.modes]))); if (v) return K.kd = true; } } return K.kd = false; }
  /** もう同じ呪文の効き目が誰かに付いていて、唱えた後もそのままか(かけ直し)。分かった呪文は覚えておき、行動原理の「まだ果たせる物」からも外す */
  kasane(s, z, c, K) { if (c.t !== 'cast') return false; for (const id in s.actors) { const a = s.actors[id], b = z.actors[id]; if (!a || !b) continue; for (const e of a.effects) if (e.sourceSpellId === c.spellId && !e.suspended && b.effects.some((q) => q.sourceSpellId === c.spellId && q.name === e.name)) { (K.kasanari ??= new Set()).add(c.spellId); return true; } } return false; }
  /** 代金を払ったのに、盤の上で何も変わらない手か。見るのは、全員の体力・障壁・位置・付いている物と、置いた物、自分の行動権、ほかの人の燃料。水たまりのように、そこで状態異常を重く受けるだけの物は、変わった事に数えない。知らない欄が変わった時は、変わったと見る */
  karauchi(s, z, K) {
    if (K.boss) return false; const me = K.me, a = s.actors[me], b = z.actors[me], kawaru = (x, y, mu) => { for (const k in y) if (x[k] !== y[k] && !mu.has(k) && JSON.stringify(x[k]) !== JSON.stringify(y[k])) return true; return false; }; if (!b || b.mp.now > a.mp.now + 1 || b.resist.current < a.resist.current || b.limitCasting || b.mp.max !== a.mp.max && a.mp.now >= 0.8 * a.mp.max) return false;
    const kie = (x, e) => x.id === me && e.castMod?.nextCastOnly; /* 唱えると消える自分の強化。消えても得は無いので、見比べない */
    const kazu = (x, h) => { let q = 0; for (const e of x.effects) if ((!h || naOf(e.name) !== '帯電') && !kie(x, e)) q += 1 + 100 * (e.stacks ?? 0); return q; };
    for (const id in z.actors) { const x = s.actors[id], y = z.actors[id]; if (x === y) continue; if (!x || x.hp.now !== y.hp.now && !(id === me && y.hp.now < x.hp.now) || x.pos.x !== y.pos.x || x.pos.y !== y.pos.y || bars(x) !== bars(y)) return false; if (x.effects !== y.effects) { const h = K.teki.includes(id); if (kazu(x, h) !== kazu(y, h)) return false; } } // 速い見分け。ほとんどの手はここで抜ける(下の細かい見分けと、答えは同じ)
    const oku = (q) => (q.placed ?? []).filter((x) => !(x.kind === 'zone' && x.zone?.statusReceive && !x.triggers?.length && Object.keys(x.zone).every((k) => k === 'mark' || k === 'statusReceive'))).map((x) => x.id + ':' + (x.untilRound ?? '')).join();
    if (kenri(b) > kenri(a) || b.economy.moveRight !== a.economy.moveRight || b.usage?.limitedSpellRight && JSON.stringify(a.usage) !== JSON.stringify(b.usage) || Object.keys(a.spellStates ?? {}).some((q) => a.spellStates[q]?.unusable && !b.spellStates?.[q]?.unusable) || kawaru(s, z, MU_BA) || oku(s) !== oku(z)) return false;
    const tai = this.kanden(z, K), tsu = (x, h) => { let k = ''; for (const e of x.effects) if ((tai || !h || naOf(e.name) !== '帯電') && !kie(x, e)) k += e.name + '|' + (e.stacks ?? '') + '|' + JSON.stringify(e.duration ?? 0) + (e.suspended ? 'x' : ''); return k; };
    for (const id in z.actors) { const x = s.actors[id], y = z.actors[id]; if (x === y) continue; if (!x || kawaru(x, y, MU_HITO) || x.hp.now !== y.hp.now && !(id === me && y.hp.now < x.hp.now) || bars(x) !== bars(y) || x.pos.x !== y.pos.x || x.pos.y !== y.pos.y || id !== me && (x.mp.now !== y.mp.now || x.resist.current !== y.resist.current)) return false; const h = K.teki.includes(id); if (tsu(x, h) !== tsu(y, h)) return false; } return true;
  }
  /** 残った足でまっすぐ(か斜めに)下がれば減る、立ち位置の損。隣に敵が居る時(機会攻撃をもらう)と、もう遠い時は 0 */
  sagareru(s, A, hs, K) {
    if (A.side === 'foe' || !hs.length) return 0; let h = null, g = Infinity; for (const q of hs) { const d = gapOf(A, q); if (d < g) { g = d; h = q; } } if (g <= 1.5 + E9 || g > 9.5) return 0; const n = this.m.flow.remainingMove(s, A.id); if (n < 1) return 0;
    const dx = A.pos.x - h.pos.x, dy = A.pos.y - h.pos.y, r = Math.hypot(dx, dy) || 1, z0 = this.tachi(s, A, A.pos, hs, K); let b = z0;
    for (const w of [0, 0.785, -0.785]) { const c = Math.cos(w), d = Math.sin(w), p = { x: A.pos.x + Math.round((dx * c - dy * d) / r * n), y: A.pos.y + Math.round((dx * d + dy * c) / r * n) }; let ok = false; try { ok = this.m.board.canStandAt(s, A, p).ok; } catch { /* 読めない所は、下がれないとする */ } if (ok) b = Math.min(b, this.tachi(s, A, p, hs, K)); }
    return z0 - b;
  }
  /** その並びで受ける機会攻撃の見込みの合計 */
  ukeru(z) { return z.os ??= (z.mae ? this.ukeru(z.mae) : 0) + (z.oa ?? 0); }
  /** 機会攻撃を受けて動くのに、受けずに(または、より少なく受けて)同じ手を打つ並びより良くならない物を外す */
  nigezon(all) {
    if (!all.some((z) => this.ukeru(z) > 0.3)) return all; const G = new Map(), ka = (z) => z.gk ??= z.path.filter((c) => c.t !== 'move').map((c) => c.key).sort().join('|');
    for (const z of all) { const k = ka(z), g = G.get(k); if (g) g.push(z); else G.set(k, [z]); } return all.filter((z) => !(this.ukeru(z) > 0.3) || !G.get(ka(z)).some((w) => this.ukeru(w) < this.ukeru(z) - 0.3 && w.v >= z.v - 1));
  }
  /** 先まで読む並びのうち、機会攻撃を受けて動く物は、動かずに同じ手を打つ並びを作って比べ、変わらないなら置き換える(動く方だけが、探す幅に残っていた)。
   *  何もせずに終える並びは、同じ所に居たままMPを増やして終える、もっと良い並びに置き換える(始まりが同じ並びは4本までなので、攻める並びに枠を取られて読まれていなかった) */
  nazoru(root, pick, K, all) {
    const did = new Map(); for (let i = 0; i < pick.length; i++) {
      const z = pick[i], B = z.s.actors[K.me]; if (B.economy.actionRight === 'ready' && !z.path.some((c) => c.t !== 'move')) { const w = all.find((x) => { const C = x.s.actors[K.me]; return x.v > z.v && C.mp.now > B.mp.now && Math.hypot(C.pos.x - B.pos.x, C.pos.y - B.pos.y) < 1.5 && this.ukeru(x) < this.ukeru(z) + 0.3; }); if (w) { if (pick.includes(w)) pick.splice(i--, 1); else pick[i] = w; } continue; }
      if (!(this.ukeru(z) > 0.3)) continue; const q = z.path.filter((c) => c.t !== 'move').map((c) => c.key), k = q.join('|'); if (!q.length) continue;
      if (!did.has(k)) { let w = null; K.nz = { l: q, i: 0 }; try { w = this.hitotsu(root, 0, K, 0).find((x) => x.path.length === q.length) ?? null; } catch { /* なぞれない時は、今までどおり */ } finally { K.nz = null; } did.set(k, w); }
      const w = did.get(k); if (!w || w.v < z.v - 1) continue; if (pick.includes(w)) pick.splice(i--, 1); else pick[i] = w;
    }
  }
  /** 終わりの形(立つ所、全員の体力と付いている物、置いた物、残りの行動)が同じで、MPも術式抵抗も余分に払っただけの並びを外す。先まで読んだ点は相手の手しだいで揺れるので、残しておくと空打ちが選ばれる */
  muda(all, K) {
    const m = new Map(), out = []; let n = 0; for (const z of all) {
      if (n++ > 80) { out.push(z); continue; } const A = z.s.actors[K.me], k = this.katachi(z.s, K), l = m.get(k), mp = A.mp.now, re = A.resist.current; if (l?.some((q) => q.mp >= mp && q.re <= re && (q.mp > mp || q.re < re) && q.len <= z.path.length)) continue; if (l) l.push({ mp, re, len: z.path.length }); else m.set(k, [{ mp, re, len: z.path.length }]); out.push(z);
    }
    return out;
  }
  /** 次のターンまで残る物だけで作った、場面の形。MPと術式抵抗は入れない */
  katachi(s, K) {
    const A = s.actors[K.me]; let k = `${A.limitCasting ? 'L' : ''}${A.castLockRounds ?? 0}|${A.economy.actionRight}${A.economy.actionRightsLeft ?? ''}|${(s.placed ?? []).map((p) => p.id + ':' + (p.untilRound ?? '')).join(',')}|${(s.scheduled ?? []).length}`;
    for (const id in s.actors) { const a = s.actors[id]; k += `/${a.hp.now},${bars(a)},${a.pos.x},${a.pos.y},${a.isolated ? 1 : 0}${a.incapacitated ? 1 : 0}`; for (const e of a.effects) if (!e.standing && (e.duration?.type ?? e.duration) !== 'thisTurn') k += e.name + (e.stacks ?? '') + (e.duration?.rounds ?? ''); } return k;
  }
  /** ここまでに戦いが終わっている見込み。敵が最後の1人の時に、手1つの平均の傷と、残りの体力の差から数える */
  /** 大きい敵が、このターンに勝ち切る率。自分で戻る者(K.modoru)のほかに立っている相手が1人だけの時、その人を倒せる率(すぐ起こせる者が残る間は割り引く) */
  kateru(s, kd, K) {
    if (!kd || !K.modoru) return 0; let h = null; for (const id of K.teki) { const b = s.actors[id]; if (b && isUp(b) && !K.modoru.has(id)) { if (h) return 0; h = b; } } const q = h && kd.get(h.id); if (!q) return 0;
    return q.p * phi((q.D - q.H + 0.5) / Math.sqrt(q.V + 0.6)) * (K.teki.some((id) => id !== h.id && s.actors[id] && lifter(s, s.actors[id])) ? 0.3 : 1);
  }
  taosu(n, A, p, dd, K) {
    const k0 = n.kp ?? 0; if (!(dd > 0)) return k0; let h = null; for (const id of K.teki) { const b = n.s.actors[id]; if (b && isUp(b)) { if (h) return k0; h = b; } } if (!h) return k0; if (K.gen?.omo) dd /= K.omo.get(h.id) ?? 1;
    const hp = Math.max(0, h.hp.now) + bars(h), d = Math.min(dd, dd >= hp + 9.9 ? hp : dd); return k0 + (1 - k0) * p * (dd >= hp + 9.9 ? 1 : phi((d - hp + 0.5) / (0.35 * d + 1)));
  }
  /** 並びの点。v は「ここで終えた時」、y は途中の順番付け(まだ使っていない行動権の見込みを足す) */
  tensuu(z, t, K) {
    const s = z.s, A = s.actors[K.me], hs = this.moves.hostiles(s, A), g = this.omosa(t, K); z.v = z.acc + g * (K.sei.semeru * (z.d0 - this.teki(s, K)) + z.adj + (1 - (z.kp ?? 0)) * this.owari(s, A, hs, K)) + this.nenryou(s, A, K, t) - (z.hz = K.boss && s._hu ? this.hazure(s, A, K, t) : 0) + this.o.kachi * (z.kv ?? 0); z.v += this.modoruBun(s, A, K, t); if (K.gen && !t) z.v += z.go = K.gen.owari(s, A, z.gm);
    if (K.boss && !t && K.g00 !== undefined && hs.length && z.path.length && z.d0 - this.teki(s, K) <= 0.5) { const g1 = Math.min(...hs.map((h) => gapOf(A, h))) - K.g00; if (g1 > 1.2) z.v += z.nige = -this.o.nigeB * Math.min(1, g1 / 3); } // 大きい敵は、傷を1つも入れずに離れて終えない(撃って離れる動きは残る)
    if (K.nagu && !t) { const n = z.path.filter((c) => c.t === 'atk').length; if (n) z.v += z.nagu = K.nagu * n; } // 通常攻撃を好む者(作戦書の naguru)
    if (K.nagi && !t && hs.length && (z.d0 - this.teki(s, K) > 0.5 || (K.boss || K.nagiD > K.R) && Math.min(...hs.map((h) => gapOf(A, h))) < K.nagiD - 1.4)) z.v += z.nagi = this.o.nagi * K.nagi; // 互いに待ち合って何も起きない時は、傷を入れるか、詰めて終える並びを選ばせる
    let x = 0; if (A.economy.actionRight === 'ready' && !A.casting) { const left = K.boss ? this.m.flow.remainingMove(s, A.id) : this.nobi(A, K); for (const o of K.T) if (o.act && o.mp <= A.mp.now) for (const h of hs) if (gapOf(A, h) <= o.range + 0.05 + left) { const a = K.arm[h.id] ?? [0, 0]; if (K.boss) { x = Math.max(x, this.mikomi(h, o, a[o.magic ? 1 : 0], K) - 0.4 * o.mp); continue; } x = Math.max(x, kizu(o, a[o.magic ? 1 : 0]) - 0.4 * o.mp + (o.chi ? o.hit * Math.max(0, Math.min(o.chi, A.hpPaidTurn ?? 0) - (o.chi0 ?? 0)) : 0)); } } z.mi = x; z.y = z.v + 0.8 * x * g * nokoriKen(A); if (K.gen && !t) z.y += K.gen.mada(s, A, z.gm);
    if (K.ichi !== 'mae' && z.path.length && (z.path.at(-1).t === 'move' ? x > 0 : A.economy.actionRight !== 'ready')) z.y += g * (1 - (z.kp ?? 0)) * this.sagareru(s, A, hs, K);
  }
  /** 大きい敵が、手 o を相手 h へ1回使った時の見込み(傷と、倒し切る率) */
  mikomi(h, o, arm, K) {
    const hp = Math.max(0, h.hp.now) + bars(h), e = kizu(o, arm) + (o.shock ? o.hit * taiden(h) : 0), hit = Math.max(0.05, Math.min(1, o.hit)), d = e / hit, P = hit * phi((d - hp + 0.5) / (0.33 * d + 1)), N = this.nokoriNe(h, hp, K); return (K.omo?.get(h.id) ?? 1) * Math.min(e, hp) + P * N + (hit - P) * (N - this.nokoriNe(h, Math.max(0.5, hp - d), K));
  }
  shirushi(s, K) {
    const A = s.actors[K.me]; let k = `${A.limitCasting ? 'L' : ''}${A.castLockRounds ?? 0}|${A.hpPaidTurn ?? 0}|${A.pos.x},${A.pos.y}|${A.mp.now}|${A.resist.current}|${A.economy.actionRight}${A.economy.actionRightsLeft ?? ''}${A.economy.actedThisTurn ? 1 : 0}|${JSON.stringify(s.flow?.turnMove ?? 0)}|${(s.placed ?? []).length}`;
    for (const id in s.actors) { const a = s.actors[id]; k += `/${a.hp.now},${bars(a)},${a.pos.x},${a.pos.y}`; for (const e of a.effects) if (!e.standing) k += e.name + (e.stacks ?? '') + ichiJi(e); } for (const u in A.spellUses ?? {}) k += u + A.spellUses[u]; return k;
  }
  /** 続けて戦う時の回し。次の一撃を強める呪文を足し、代金は規則のとおりに数える。限界詠唱で抵抗を戻す事は、当てにしない */
  mawashi(s, A, T, r) {
    const kind = (id) => { const w = A.weapons.find((x) => x.id === id); return w?.kind === 'magic' ? 'melee' : w?.kind; }, buki = {}, adds = [], rec = []; let top = 0; for (const o of T) { if (o.act) top = Math.max(top, o.hit * o.dmg); if (o.kind === 'atk') { const k = kind(o.id); if (k && !(buki[k]?.v >= o.hit * o.dmg)) buki[k] = { v: o.hit * o.dmg, hit: o.hit }; } }
    for (const o of T) if (!o.act && !o.once && !o.needCharge) adds.push({ dmg: o.dmg, hit: o.hit, pierce: o.pierce, magic: o.magic, weapon: false, n: 1, mp: o.mp, res: o.resist, cd: o.cd ?? 0, range: o.range });
    const musubi = A.effects.some((e) => !e.suspended && e.onHit?.steps?.some((x) => x.type === 'flashknotGrant')); // 近接の命中で、2MP以下の呪文を1つ、行動権を使わずに唱えられる
    for (const id of A.spells ?? []) {
      const d = s.spells[id]; if (!d || hasKw(d, '消尽') || kinshi(d)) continue; const w = spellWorth(this.m, d), sp = w.sp, res = teikou(d);
      if (sp.flash) for (const e of d.effect ?? []) if (e.type === 'armNextShot' && e.target === 'caster' && e.damageDice) { const b = (e.kinds ?? ['melee', 'thrown', 'shot']).map((k) => buki[k]).filter(Boolean).sort((p, q) => q.v - p.v)[0]; if (b && b.v >= 0.6 * top) adds.push({ dmg: avgDice(e.damageDice), hit: b.hit, pierce: 99, magic: false, weapon: false, n: 1, mp: sp.mp, res, cd: kwNum(d, 'クールダウン') ?? 0 }); }
      if (!(w.mp > 0 || w.resist > 0) || sp.interruptOnly || sp.reaction || sp.kind === 'single' && sp.side === 'hostile') continue; const M = w.mp - sp.mp, R = w.resist - res; if (M > 0 || R > 0) rec.push({ M, R, mp: sp.mp, res, act: !sp.flash && !(musubi && sp.mp <= 2) });
    }
    const toku = (e) => (e.hit * (e.pierce > 9 ? e.dmg : Math.max(0.25 * e.dmg, e.dmg - 1.5)) - 0.25 * e.mp - 0.2 * e.res) / (e.cd + 1); adds.sort((p, q) => toku(q) - toku(p)); const l = adds.slice(0, 3), use = { mp: 0, res: 0 }, o = r.opts.filter((q) => q.mp || q.res).sort((p, q) => q.hit * q.dmg - p.hit * p.dmg)[0]; if (o) { use.mp += o.mp; use.res += o.res; } for (const e of l) { use.mp += e.mp / (e.cd + 1); use.res += e.res / (e.cd + 1); }
    return { ...r, adds: l, rec, use, dual: false };
  }
  /** 考える人の道具をまとめる */
  junbi(s, A, npc, been, og = {}) {
    const m = this.m, T1 = this.value.table(s, A), T0 = hyou(m, s, A, T1), y = yakuOf(npc?.yaku)?.id ?? suitei(this.moves, s, A), S = seiOf(y), K = { me: A.id, yaku: y, sei: S, ichi: ichiOf(npc?.ichi)?.id ?? S.ichi, ic: new Map(), Rm: new Map(), od: new Map(), hg: new Map(), mh: new Map(), hb: new WeakMap(), bz: new WeakMap(), mk: new WeakMap(), been };
    // 回しに数えるのは、何度でも撃てる物だけ
    const T = T0.filter((o) => !o.once && !(o.kind === 'cast' && (hasKw(s.spells[o.id], '消尽') || kinshi(s.spells[o.id])))); K.T0 = T0; T.sup = T1.sup; T.rot = rotationKit(m, s, A, T); K.dual = T.rot.dual; T.rot = this.mawashi(s, A, T, T.rot); K.T = T; K.nobi0 = nobiru(A); K.buki = T.some((o) => o.kind === 'atk' && o.hit * o.dmg >= 4); // 武器だけで1ターンを戦える者(弓を持っているだけの後ろの人は入らない)
    for (const o of T) if (o.kind === 'cast') { const c = chiOf(s.spells[o.id]); if (c) { o.chi = c; o.chi0 = Math.min(c, A.hpPaidTurn ?? 0); } } // このターンに払ったHPだけ強くなる手
    if (A.side !== 'foe') { let b = 0, x = 0; for (const o of T) if (o.act) { const v = o.hit * (o.dmg + Math.min(4, o.chi ?? 0)); x = Math.max(x, v); if (o.kind === 'atk') b = Math.max(b, v); } K.buki = b >= 4 && b >= 0.45 * x; } K.tomo = Object.values(s.actors).filter((b) => b.side === A.side && isMain(b)).map((b) => b.id); { const l = K.tomo.filter((id) => (s.actors[id].equipment ?? []).some((e) => e.item?.id === 'cor-redivivum')); K.mizu = l.length ? new Set(l) : null; } /* 倒れても自分で戻る味方 */ K.teki = Object.values(s.actors).filter((b) => isHostile(A, b) && isUp(b) && !b.noTurnTarget).map((b) => b.id);
    K.arm = {}; for (const id of K.teki) K.arm[id] = [Math.max(0, armorOf(m, s, s.actors[id], false)), Math.max(0, armorOf(m, s, s.actors[id], true))]; const ar = K.teki.length ? K.arm[K.teki[0]] : [1, 1], net = (o) => kizu(o, ar[o.magic ? 1 : 0]);
    K.reach = 1.5; { let v = 0; for (const o of T) if (o.act && o.range <= 3 && net(o) - 0.3 * o.mp > v) { v = net(o) - 0.3 * o.mp; K.reach = Math.max(1.5, o.range); } } let R = 0, v = 0; for (const o of T) if (o.act) { const x = net(o) - 0.3 * o.mp + 0.08 * o.range; if (net(o) > 0.8 && x > v) { v = x; R = o.range; } } if (A.side !== 'foe' && K.ichi !== 'mae' && R <= 3) { let b = 0, r = 0; for (const o of T) if (o.act && o.range > 3 && net(o) > 0.8) { const x = net(o) - 0.3 * o.mp + 0.08 * o.range; if (x > b) { b = x; r = o.range; } } if (b >= 0.5 * v) R = r; } /* 離れて戦う人は、蹴りの方が少し良く見えても、弓や呪文の届く距離で立つ所を決める */ K.R = Math.max(1.5, R || 6); K.Rl = T.filter((o) => o.act && net(o) > 0.8).map((o) => ({ mp: o.mp, r: o.range, v: net(o) - 0.3 * o.mp + 0.08 * o.range }));
    const kyori = (act) => [...new Set(T0.filter((o) => (act || !o.act) && net(o) >= 0.8).map((o) => o.range))].sort((a, b) => a - b); K.kyori = kyori(true); K.flash = kyori(false); if (K.kyori.length > 4) K.kyori = [K.kyori[0], ...K.kyori.slice(-3)];
    if (A.side !== 'foe') for (const id of A.spells ?? []) { const w = s.spells[id] && spellWorth(m, s.spells[id]); if (w?.mp > 0 && w.sp.kind !== 'self' && w.sp.side === 'ally' && !w.sp.reaction) K.watasu = Math.max(K.watasu ?? 0, w.sp.range ?? 0); } // 味方のMPを増やす呪文の届く距離
    if (K.watasu) K.mp0 = new Map(K.tomo.map((id) => [id, s.actors[id].mp.now]));
    let aid = 0; for (const id of A.spells ?? []) { const d = s.spells[id]; if (!d || raises(d)) continue; const w = spellWorth(m, d); if ((w.heal > 0 || w.barrier > 0) && (w.sp.side === 'ally' || w.sp.side === 'any' && w.sp.helps) && w.sp.range > 1) aid = Math.max(aid, w.sp.range); } K.aid = aid;
    const mm = String(npc?.mamoru ?? '').trim(), mk = mamoruOf(mm)?.id, base = S.mamoru; K.mamoru = (b) => (mk === 'nashi' ? 0.15 : mm && !mk ? (nfkc(b.name).includes(nfkc(mm)) ? base + 0.8 : base) : mk === 'abunai' ? base + 0.3 : mk === 'ushiro' && this.moves.ushi.gara(s, b) ? base + 0.6 : base) * (b.isPc ? 1 : 0.7);
    this.K = K; if (A.side === 'foe') { const u = mitasu(A, this.moves.tops?.[A.id]); K.mt = new Set(u && u.p >= 0.6 ? [A.id] : []); K.nuki = this.moves.hostiles(s, A).some((h) => souOf(m, s, h)); this.ooteki(s, A, K); } else this.atoNo(s, A, K);
    if (A.side !== 'foe' && (K.tate = this.tateOf(s, A))) K.tn = this.tateNe(s, A, this.moves.hostiles(s, A), K);
    if (A.side !== 'foe' && S.mamoru >= 1.1 && K.aid > 0) K.itami = K.tomo.filter((id) => id !== A.id && this.ichiNo(s, s.actors[id], K) === 'mae'); // 支える人が、体力を気に掛ける相手(前で戦う味方)
    if (A.side !== 'foe') { K.oki = this.okiOf(s, A); if (K.oki) { K.shizen = this.shizen(s, A); K.okoseru = !this.mada(s, A, K.oki.id) && A.mp.now >= K.oki.mp && A.hp.now > K.oki.hp && !A.limitCasting && !(A.castLockRounds > 0) && capOf(m, s, A) - A.resist.current >= K.oki.res; } // okoseru: このターンに、起こす呪文を唱えられる
      if (K.ichi === 'mae' && !TANK.has(y) && s.round.number - (this.sagari?.get(A.id)?.r ?? s.round.number) <= 2 && this.naoru(s, A)) { /* 3ラウンド退いても治らないなら、逃げるのをやめて戦いに戻る */ let g = Infinity, v = 0; for (const h of this.moves.hostiles(s, A)) { g = Math.min(g, gapOf(A, h)); v = Math.max(v, this.todoku(s, h, A, A.pos, K, true).v); } const top = this.moves.topOf(A); K.hiku = g > 3.5 ? 0.6 : Math.max(0.35, Math.min(0.6, 0.7 * v / top)); K.hv = g > 3.5 ? 0 : v; } } // hiku: 退く線(最大HPに対する割合)
    this.G0 = null; K.gen = Genri.tsukuru(this, s, A, npc, K, og); K.G0 = this.G0; if (K.gen?.omo) { const o = K.omo; K.omo = new Map([...K.gen.omo].map(([id, v]) => [id, v * (o?.get(id) ?? 1)])); } // 行動原理(genri.js)。1本も働かない時は null で、今までと同じに動く
    return K;
  }
  /** 自分の後、敵の次のターンまでに動く味方。順番はラウンドをまたいでも同じ物として数える */
  atoNo(s, A, K) {
    K.mt = new Set(); const o = s.round.order ?? [], i = o.indexOf(A.id), l = []; if (i < 0) return; let h = null; for (let j = 1; j < o.length; j++) { const b = s.actors[o[(i + j) % o.length]]; if (!b || !isMain(b) || !isUp(b)) continue; if (isHostile(A, b)) { h = b; break; } l.push(b.id); } if (!h || K.teki.length !== 1) return;
    let d = 0; for (const id of l) d += this.todoku(s, s.actors[id], h, h.pos, K).v;
    { const u = mitasu(h, this.moves.tops?.[h.id]); if (u && 0.7 * (d + this.todoku(s, A, h, h.pos, K).v) >= h.hp.now + bars(h) - (this.moves.tops?.[h.id] ?? h.hp.max) / 2) K.mt.add(h.id); } // 次の敵のターンまでに半分を切って、燃料が満ちる見込み。並びごとに数え直すと、殴った手だけが危なく見えて、誰も殴らなくなる
    if (!l.length) return; if (d > 0.5) { K.ato = l; K.atoMax = 1.4 * d + 4; }
  }
  /** 体力の大きい敵が考える時の数え方。傷の交換は「こちらが1ラウンドに与える傷 ÷ 受ける傷」で釣り合わせ、先の事は、そこまで立っている見込みの分だけ数える */
  ooteki(s, A, K) {
    const hs = this.moves.hostiles(s, A), n = hs.length || 1, hp = Math.max(1, A.hp.now) + bars(A); let uke = 0; const futsuu = new Map(); for (const h of hs) { const q = this.todoku(s, h, A, A.pos, K, true), f = this.fudan(s, h, A); futsuu.set(h.id, f); uke += Math.max(this.hageshi(s, h, Math.min(8, q.g), K) * q.v, 0.7 * f.u); }
    // 相手が離れて戦っている間は、届かない攻撃を火力に数えない(代金の無い武器が届く前提だと、魔力の値打ちを低く見て、使い切ってしまう)
    const w = this.moves.ushi.walk(s, A) + 1, mu = hs.map((h) => ({ g: gapOf(A, h), f: this.ichiNo(s, h, K) === 'mae' })), todoki = (r) => { let v = 0; for (const h of mu) v = Math.max(v, Math.min(1, Math.max(0, 1 - (h.g - (r ?? 99) - w) / 3)) * (h.f || (r ?? 99) > 5.5 ? 1 : r > 3 ? 0.7 : 0.4)); return hs.length ? 0.1 + 0.9 * v : 1; }, R0 = K.T.rot;
    K.T.rot = { ...R0, opts: R0.opts.map((e) => ({ ...e, hit: e.hit * todoki(e.range) })), adds: R0.adds.map((e) => ({ ...e, hit: e.hit * todoki(e.range) })) };
    let ap = 0, am = 0; for (const h of hs) { ap += K.arm[h.id]?.[0] ?? 0; am += K.arm[h.id]?.[1] ?? 0; } const ataeru = Math.max(4, rotationOf(A, K.T, ap / n, am / n, capOf(this.m, s, A)));
    { const h = this.value.heikin; K.uke = Math.max(3, h == null ? 0.65 * uke : 0.4 * h + 0.35 * uke); if (K.mt.has(A.id) && hp - this.moves.topOf(A) / 2 > 0.8 * K.uke) K.mt.clear(); } /* 見込みと、前の2ラウンドに本当に減った分の平均を混ぜる(704ターンの記録に合わせた)。半分で燃料が満ちるのを当てにするのは、次のラウンドで届く時だけ */ K.jumyou = hp / K.uke; K.ataeru = ataeru; K.boss = true; if (K.ichi === 'ushiro') K.ichi = 'naka'; const jiri = (h) => (h.equipment ?? []).some((e) => e.item?.id === 'cor-redivivum'), nokori = hs.filter((h) => h.isPc && !jiri(h)); K.modoru = new Set(nokori.length ? hs.filter(jiri).map((h) => h.id) : []); /* 勝ち負けの決まり: 自分で戻る者のほかが全員倒れたら勝ち */ K.omo = new Map(hs.map((h) => [h.id, K.modoru.has(h.id) ? this.o.modoruO : this.ichiNo(s, h, K) === 'mae' ? 1 : this.o.koui])); // 傷の通りやすい後衛に届くなら、そちらから。届かない時は、届く相手だけで決まる
    K.sei = { ...K.sei, kowa: this.o.kowaT ?? Math.max(0.1, Math.min(0.6, K.sei.semeru * ataeru / K.uke)) };
    { // 1人倒す値打ち: その人がこの先に与えてくる傷(こちらの体力の重さで)と、味方を支える分。起こし直せる相手は少し軽く、自分で戻る者は戻るまでの間だけ
      const N = Math.min(7, K.jumyou), oki = hs.some((h) => this.okiOf(s, h)); K.taoseba = new Map(hs.map((h) => { const f = futsuu.get(h.id), modoru = jiri(h); if (nokori.length === 1 && h === nokori[0]) return [h.id, this.o.kachi * (oki && hs.some((b) => b !== h && lifter(s, b)) ? 0.5 : 0.8)]; return [h.id, Math.max(10, Math.min(48, this.o.taoseba * (modoru ? Math.min(3, N) : N * (oki ? 0.75 : 1)) * (K.sei.kowa * f.u + 0.5 * K.sei.semeru * Math.min(9, f.aid))))]; })); }
    if (globalThis.process?.env?.OOTEKI) console.error('   倒す値打ち', hs.map((h) => h.name.slice(0, 2) + K.taoseba.get(h.id).toFixed(0) + '(' + futsuu.get(h.id).u.toFixed(0) + ',' + futsuu.get(h.id).aid.toFixed(0) + ')').join(' '));
    if (globalThis.process?.env?.OOTEKI) console.error(`   大きい敵 受ける${K.uke.toFixed(0)} 与える${ataeru.toFixed(1)} 寿命${K.jumyou.toFixed(1)} 怖さ${K.sei.kowa.toFixed(2)} 役${K.yaku} 立ち${K.ichi} 届く${K.R}`);
    K.iki = [1]; for (let t = 1; t < 9; t++) K.iki.push(Math.min(K.iki[t - 1], phi((hp - t * K.uke) / (0.35 * t * K.uke + 1))));
  }
  /** t 回目の自分のターンの重さ。敵は、そこまで立っている見込みを掛ける */
  omosa(t, K) { return K.boss ? 0.92 ** t * K.iki[Math.min(8, t)] : this.o.wari ** t; }
  /** 1ターンを組む。戻りは { list: [{ c, v, path }](良い順。c が無い物は「ここで終える」), yaku } */
  kumu(s, d, { npc = null, ms = Infinity, seat = 0, crew = 1, been = null, dame = null, tsuzuki = null, tsuzukiO = 0, tome = null, kaisuu = null, nagi = 0, clock = () => performance.now(), hou = null, saigo = 0, moto = ms } = {}) { // moto: 遅れて始めた分を引く前の持ち時間。相手の1ターンを読むかは、これで決める(読み手どうしで、点の付け方をそろえる)。hou: 1ターン分を組み終えた時と、1本を先まで読むたびに、そこまでの答えを渡す先。saigo: 先読みを途中で打ち切る時刻(始めからの ms。0 なら、始めた1本は読み切る)
    this.clock = clock; const t0 = clock(), limit = ms === Infinity ? 0 : t0 + ms, o = this.o, A = s.actors[d.actorId]; this.value.reset(); const K = this.K = this.junbi(s, A, npc, been, { kind: 'turn', tome, kaisuu }); K.dame = dame; K.amari = A.economy.actionRight === 'ready' && this.kieru(s, A) ? s.round.number : 0; K.nagu = K.boss ? +(globalThis.process?.env?.NAGU ?? this.sak?.of?.(A)?.naguru ?? 0) : 0; if (K.boss) { const hs0 = this.moves.hostiles(s, A); if (hs0.length) K.g00 = Math.min(...hs0.map((h) => gapOf(A, h))); } if (nagi > 0) { K.nagi = nagi; K.nagiD = Math.min(...this.moves.hostiles(s, A).map((h) => gapOf(A, h))); } if (o.yomi && moto >= o.yomiMs && this.moves.hostiles(s, A).some(isMain)) K.yo = new WeakMap();
    const root = { s, acc: 0, d0: this.teki(s, K), adj: 0, first: null, path: [], v: 0, y: 0 }; K.tk0 = this.tsuki(s, K); this.tensuu(root, 0, K); const wake = crew >= 3 && !s.pendingChoice ? { seat: seat % crew, crew, tsu: seat % crew ? null : tsuzuki } : null, all = this.hitotsu(root, 0, K, limit && t0 + (K.yo ? 0.4 : 0.45) * ms, wake); if (o.kumi && !s.pendingChoice) { const l = this.narabe(root, all, K, limit && t0 + 0.55 * ms); if (l.length) { all.push(...l); all.sort((a, b) => b.v - a.v); } } const pick = this.erabu(all, o.owari, true); if (K.yo) this.chirasu(all, pick, K);
    if (tsuzuki) { const i = pick.findIndex((z) => (z.first?.key ?? 'end') === tsuzuki), z = i >= 0 ? pick.splice(i, 1)[0] : all.find((q) => (q.first?.key ?? 'end') === tsuzuki); if (z) pick.unshift(z); } // 前に決めた並びの続きは、必ず初めに読む
    if (wake?.n && wake.seat >= wake.n && pick.length > 1) pick.push(...pick.splice(0, Math.min(Math.floor(wake.seat / wake.n), pick.length - 1))); // 余った読み手は、先の人が読む並びを飛ばす
    // 次の自分のターンへ続ける。良い順に配り、時間が来たら、そこまでに試せた物で決める
    if (K.boss) this.nazoru(root, pick, K, all); const done = []; let nagai = 0; const yosa = (z) => !z.path.length && wake?.seat && !(tsuzuki === 'end' && wake.seat === 1); // 「ここで終える」は、手分けの先頭の読み手(続きが「終える」の時は、もう1人も)だけが読む
    const tasu = (z) => (tsuzuki && (z.first?.key ?? 'end') === tsuzuki ? tsuzukiO || o.tsuzuki : 0), asa = new Map(); for (const z of all) { const k = z.first?.key ?? 'end'; if (!yosa(z) && !(asa.get(k)?.v >= z.v)) asa.set(k, z); } // 1手ごとに考え直すので、同じくらいの手なら、前に決めた並びを続ける
    const matome = () => {
      let b = null; const w = new Map(); for (const z of done) { w.set(z, z.w); if (K.boss) continue; z.sumi = !this.moves.hostiles(z.s, z.s.actors[K.me]).length; if (!z.sumi && !(b?.w >= z.w)) b = z; } if (b) for (const z of done) if (z.sumi) w.set(z, Math.max(z.w, b.w + o.kachi * ((z.kp ?? 0) - (b.kp ?? 0)) - o.te1 * z.path.length)); // 今倒せる見込みは、倒さずに続ける一番良い並びに上乗せして数える。b の、このターンに倒す見込みの分は引く
      const m = new Map(), one = (z, v) => ({ c: z.first, v: v + tasu(z), v1: z.v + tasu(z), s: z.s, path: z.path, next: z.path[1]?.key ?? 'end', z }); for (const z of done) { const k = z.first?.key ?? 'end', q = one(z, w.get(z)); if (!(m.get(k)?.v >= q.v)) m.set(k, q); }
      const list = [...m.values()].sort((a, b) => b.v - a.v), asai = []; this.mawaru(s, A, K, list); for (const [k, z] of asa) if (!m.has(k)) { if (!K.boss) z.sumi = !this.moves.hostiles(z.s, z.s.actors[K.me]).length; asai.push({ ...one(z, z.v), asai: true }); } return { list, asai: asai.sort((a, b) => b.v1 - a.v1), yaku: K.yaku, kazu: all.length, K };
    };
    hou?.(matome());
    for (let i = 0; i < pick.length; i++) {
      const z = pick[i]; if (wake ? yosa(z) : i % crew !== seat % crew && !(crew > pick.length && i === seat % pick.length)) continue; const t1 = limit && clock(); if (limit && (K.yo ? done.length >= 1 && t1 + nagai > limit : done.length >= 2 && t1 > limit)) break;
      try { this.shime = limit && saigo ? t0 + saigo : 0; z.w = this.saki(z, 1, K, limit); } catch (e) { if (e !== TOMARE) throw e; this.stat.tomatta = (this.stat.tomatta ?? 0) + 1; break; } finally { this.shime = 0; }
      done.push(z); if (limit) nagai = Math.max(nagai, clock() - t1); hou?.(matome());
    } // 読んだ物だけを比べる。1本にかかった時間から、間に合わない物には手を付けない
    const kotae = matome(); if (!kotae.list.length) kotae.list = kotae.asai.splice(0); this.stat.ms += clock() - t0;
    if (globalThis.process?.env?.KEIMIRU) for (const q of kotae.list.slice(0, 6)) console.error(`     ${q.v.toFixed(1)} ${q.path.map((c) => c.key).join(' > ')} | ${this.moves.hostiles(s, A).map((h) => [h.name.slice(0, 2), h.hp.now + bars(h) - (q.s.actors[h.id]?.hp.now ?? 0) - bars(q.s.actors[h.id] ?? {})]).filter((w) => w[1]).map((w) => w.join('')).join(' ')} 次 ${(q.z?.tsu?.path ?? []).map((c) => c.key).join('>')}`);
    return kotae;
  }
  /** 先まで読む並びを n 個選ぶ。歩く所だけが違う並びは良い方の1つにまとめ、中身の違う手を読む(まとめないと、同じ手を2度読んで、違う手を読み落とす)。
   *  ima は今のターンの分。終わる所が違えば別の並びに数え、同じ1手目から始まる物は4つまで */
  erabu(l, n, ima = false) {
    const has = new Set(), kazu = new Map(), r = []; for (const z of l) {
      if (r.length >= n) break; const f = z.first?.key ?? 'end', m = kazu.get(f) ?? 0; if (ima && m >= 4) continue;
      const p = ima && z.s.actors[this.K.me]?.pos, k = z.path.filter((c) => c.t !== 'move').map((c) => c.key).sort().join('|') + (p ? `@${p.x},${p.y}|${f}` : ''); if (has.has(k)) continue;
      has.add(k); kazu.set(f, m + 1); r.push(z);
    } return r;
  }
  /** 先まで読む並びに、終わる所が大きく違う物を混ぜる。ざっとの見込みでは差の見えない立ち位置を、相手の1ターンを読んで比べるため。
   *  離れて戦う人は敵からもっと離れて終える並び、大きい敵は後ろの相手のそばで終える並び。点が離れ過ぎた物は入れない */
  chirasu(all, pick, K) {
    const top = all[0]?.v ?? 0, l = [], hs = (z) => this.moves.hostiles(z.s, z.s.actors[K.me]), near = (z) => { let n = 99; for (const h of hs(z)) n = Math.min(n, gapOf(z.s.actors[K.me], h)); return n; }; if (pick.length < 4) return;
    if (K.boss) { const u = hs(pick[0]).filter((h) => this.ichiNo(pick[0].s, h, K) !== 'mae').map((h) => h.id); for (const id of u.slice(0, 3)) { const f = (z) => { const h = z.s.actors[id]; return h && isUp(h) && gapOf(z.s.actors[K.me], h) <= 2.3; }; if (pick.some(f)) continue; const z = all.find((q) => q.v > top - 20 && f(q)); if (z && !l.includes(z)) l.push(z); } }
    else if (K.ichi !== 'mae') { const g = near(pick[0]); for (const d of [1.4, 3]) { if (pick.some((z) => near(z) >= g + d)) continue; const z = all.find((q) => q.v > top - 20 && near(q) >= g + d); if (z && !l.includes(z)) l.push(z); } }
    if (!K.boss) { const de = (z) => z.d0 - this.teki(z.s, K) > 1.5; if (!pick.slice(0, 5).some(de)) { let n = 0; for (const z of all) { if (z.v < top - 45 || n >= 2) break; if (de(z) && !pick.includes(z) && !l.includes(z)) { l.splice(n, 0, z); n++; } } } } // 見積もりの怖さだけで攻める並びが全部落ちないように、良い物を2本は必ず読む
    l.forEach((z, i) => { const k = Math.min(pick.length, 3 + 2 * i); if (pick.length >= this.o.owari) pick.pop(); pick.splice(k, 0, z); });
  }
  /** 敵の読みに渡す筋: 1ターンの並びを組んで、良い物から n 本(同じ始まりは2本まで)。強いかどうかは、渡した先の読みが相手の出方まで流して確かめる */
  suji(s, d, { been = null, ms = 250, n = 4, clock = () => performance.now() } = {}) {
    this.clock = clock; const A = s.actors[d.actorId], t0 = clock(); this.value.reset(); const K = this.K = this.junbi(s, A, null, been), root = { s, acc: 0, d0: this.teki(s, K), adj: 0, first: null, path: [], v: 0, y: 0 }; this.tensuu(root, 0, K);
    const out = [], kazu = new Map(); for (const z of this.hitotsu(root, 0, K, ms === Infinity ? 0 : t0 + ms)) { if (!z.path.length) continue; const k = z.first.key, c = kazu.get(k) ?? 0; if (c >= 2) continue; kazu.set(k, c + 1); out.push(z.path); if (out.length >= n) break; } return out;
  }
  // ---- 自分のターンの外 ----
  /** 今ターンを進めている敵が、この後の同じターンの中で、味方へ与えてくる損。割り込みで付けた守り(このラウンドだけの半減や障壁)は、残りの攻撃にも効く */
  nokoriUke(s, A, K) {
    const i = s.round.activeIndex, h = s.actors[s.round.order?.[i]]; if (K.boss || K.teki.length !== 1 || !h || h.id !== K.teki[0] || !isUp(h) || s.round.phase !== 'turns') return 0; let left = 0; try { left = Math.max(0, this.m.flow.remainingMove(s, h.id)); } catch { /* 読めない時は、もう歩かない */ }
    const z = { ...s, round: { ...s.round, activeIndex: i - 1 } }, yo = K.yo; K.ima = Math.max(0, this.moves.ushi.walk(s, h) - left); K.yo = null; try { return this.uketomeru(z, A, A.pos, [h], K); } finally { K.ima = undefined; K.yo = yo; }
  }
  /** 割り込みの後の場面の点。傷は、受けた分をそのまま数える */
  ato(s, K, had) {
    const A = s.actors[K.me]; let z = this.tsuki(s, K) - K.sei.semeru * this.teki(s, K); for (const id of K.tomo) { const b = s.actors[id]; if (!b) continue; const w = this.o.hp + (id === K.me ? K.sei.kowa : K.mamoru(b)); if (!isUp(b)) z -= this.taoreta(b, K); else z += w * (Math.max(0, b.hp.now) + 0.5 * bars(b)); }
    if (!A || !isUp(A)) return z; z += this.nenryou(s, A, K) - this.nokoriUke(s, A, K) - this.uketomeru(s, A, A.pos, this.moves.hostiles(s, A), K); z += this.sonae(s, A, K); if (JSON.stringify(A.economy) !== had) z -= K.ko; return z; // 割り込みで使った行動権は、前借りの時も次の自分のターンの分が減る
  }
  /** 行動権1つの値打ち: 次の自分のターンに、歩いて届く一番良い攻撃 */
  ken(s, A, K) {
    let x = 0, kp = 0; const w = this.moves.ushi.walk(s, A), ups = K.teki.filter((id) => s.actors[id] && isUp(s.actors[id]));
    for (const id of ups) { const h = s.actors[id], hp = Math.max(0, h.hp.now) + bars(h); for (const o of K.T) if (o.act && o.mp <= A.mp.now && gapOf(A, h) <= o.range + w + 0.05) { const d = kizu(o, K.arm[id][o.magic ? 1 : 0]), q = Math.min(1, Math.max(0.05, o.hit ?? 1)), e = d / q; x = Math.max(x, d - 0.4 * o.mp); if (e > 0) kp = Math.max(kp, q * phi((e - hp + 0.5) / (0.35 * e + 1))); } }
    let oko = 0; if (K.oki && A.mp.now + (K.shizen ?? 0) >= K.oki.mp && !this.mada(s, A, K.oki.id)) for (const id of K.tomo) { const b = s.actors[id]; if (!b || id === A.id || b.dead || b.banished || b.isolated) continue; if (b.incapacitated) oko = Math.max(oko, 0.6 * this.o.okosu); else { const e = Math.max(0, b.hp.now) + bars(b); if (e < 7) oko = Math.max(oko, 0.12 * this.o.okosu); } }
    let modo = 0; { const B0 = this.nenryou(s, A, K); for (const r of K.T.rot?.rec ?? []) if (r.act && r.mp <= A.mp.now && !(A.castLockRounds > 0)) modo = Math.max(modo, this.nenryou(s, { ...A, mp: { ...A.mp, now: A.mp.now + r.M }, resist: { ...A.resist, current: Math.max(0, A.resist.current - r.R) } }, K) - B0); } // MPを戻す呪文も行動権を使う。空に近い時に割り込みで使い切ると、この先ずっと戻せない
    return oko + Math.max(2.5, 0.9 * x * K.sei.semeru, 0.9 * modo) + (kp > 0.12 ? 0.8 * this.o.kachi * kp / Math.max(1, ups.length) : 0); // 次の番に倒せそうな相手がいる時は、その分だけ行動権が重い
  }
  /** 行動権1つの値打ちを、次の自分のターンを実際に組んで測る。割り込みを受け流して自分のターンの始めまで流し、行動権が在る時と無い時の、一番良い並びの点の差。
   *  1回の攻撃だけで見積もると、付与の乗った武器や、2回射る呪文の分が抜けて、2〜3点の傷を避けるために次の攻撃を捨ててしまう。組めない時は null */
  kenKumu(s, me) {
    const A = s.actors[me], k = [s.round.number, s.round.activeIndex, me, A.mp.now, A.resist.current, A.castLockRounds ?? 0, Math.round(A.hp.now / 4), A.effects.length].join('/'), M = this.kenM ??= new Map(); if (M.has(k)) return M.get(k); if (M.size > 400) M.clear();
    const K0 = this.K, o0 = this.o, uk0 = this.uk, g0 = this.G0; let r = null;
    try {
      const dice = sai(); let n = this.nagasu(modoranu(s), me, dice, null);
      for (let i = 0; n && i < 40; i++) { const d = nextDecision(n); if (d.kind !== 'turn') { n = null; break; } if (d.actorId === me) break; n = this.eng.apply(n, { type: 'endTurn', actorId: d.actorId }, dice); n = n && this.nagasu(n, me, dice, null); }
      const B = n?.actors[me]; if (n && B && isUp(B) && B.economy?.actionRight === 'ready' && this.moves.hostiles(n, B).length) {
        this.o = { ...o0, haba: [o0.kenH], te: [o0.kenT], nokori: o0.kenN, yomi: 0 }; const ten = (z) => { this.K = this.junbi(z, z.actors[me], null, null, { kind: 'turn' }); const root = { s: z, acc: 0, d0: this.teki(z, this.K), adj: 0, first: null, path: [], v: 0, y: 0 }; this.tensuu(root, 0, this.K); return this.hitotsu(root, 0, this.K, 0)[0]?.v; };
        const v1 = ten(n), v0 = ten({ ...n, actors: { ...n.actors, [me]: { ...B, economy: { ...B.economy, actionRight: 'used' } } } }); if (Number.isFinite(v1) && Number.isFinite(v0)) r = Math.max(0, v1 - v0);
      }
    } catch { /* 組めない時は、1回の攻撃で見積もる */ } finally { this.K = K0; this.o = o0; this.uk = uk0; this.G0 = g0; }
    M.set(k, r); return r;
  }
  /** 割り込みと機会攻撃の答え。候補ごとに、同じ出目の列で終わりまで流し、その後の点の平均で比べる。戻りは { list: [{ c, n, w, q2 }] } */
  mado(s, d, cands, { npc = null, ms = 400, seat = 0, kaisuu = null, nagi = 0, clock = () => performance.now() } = {}) {
    const t0 = clock(), A = s.actors[d.actorId]; this.value.reset(); const K = this.K = this.junbi(s, A, npc, null, this.og(d, kaisuu)); K.ko = this.ken(s, A, K); if (!K.boss && d.kind === 'window' && cands.some((c) => c.t === 'dodge' ? !c.free : c.t !== 'pass' && this.moves.usesAction(s, A, c))) { const v = this.kenKumu(s, A.id); if (v !== null) K.ko = Math.max(K.ko, this.o.kenW * v); } if (nagi > 0) K.ko *= 1 + 0.5 * nagi; /* 避けてばかりで何も起きない時は、行動権を次の攻撃に残させる */ const had = JSON.stringify(A.economy), l = cands.map((c) => ({ c, n: 0, w: 0, q2: 0, bad: 0 }));
    for (let r = 0; r < 60 && (r < 6 || clock() - t0 < ms); r++) {
      const v = []; for (const e of l) { if (e.bad) { v.push(null); continue; } const dice = makeRng((r * 7919 + seat * 104729 + 17) >>> 0).dice; let n = this.eng.applyAll(s, this.moves.toIntents(s, e.c), dice); if (n) n = this.nagasu(n, A.id, dice, null); if (!n) { e.bad = 1; v.push(null); continue; } v.push(this.ato(n, K, had)); this.stat.te++; }
      l.forEach((e, i) => { if (v[i] === null) return; const q = 0.5 - v[i] / 200; e.n++; e.w += q; e.q2 += q * q; });
      if (clock() - t0 > 1.6 * ms) break;
    }
    if (K.gen) for (const e of l) if (e.n) { const v = K.gen.madoTen(s, e.c); if (v) { const q = -v / 200; e.q2 += 2 * q * e.w + e.n * q * q; e.w += e.n * q; } } // 「なるべく」の分
    if (globalThis.process?.env?.MADO) console.error(`   窓 ${d.kind} ${A.name.slice(0, 3)} [${K.yaku}] 行動権${K.ko.toFixed(1)} MP${A.mp.now} 抵${A.resist.current} ${((t) => (t ? (s.actors[t.ownerId]?.name ?? '').slice(0, 3) + (t.spellId ? '《' + (s.spells[t.spellId]?.name ?? t.spellId) + '》' : t.kind) + '→' + (t.targets ?? []).map((i) => (s.actors[i]?.name ?? '').slice(0, 3)) : ''))(s.stack.items.at(-1))} | ` + l.map((e) => `${e.c.key} ${e.n ? (100 - 200 * e.w / e.n).toFixed(1) : '×'}`).join(' / '));
    return { list: l.filter((e) => e.n), yaku: K.yaku };
  }
  /** 割り込みの時の、行動原理に渡す物 */
  og(d, kaisuu = null) { return { kind: d.kind, kaisuu, aite: d.kind === 'opportunity' ? d.offer?.moverId ?? d.moverId : d.kind === 'choice' ? d.choice?.scope : null }; }
  /** 割り込み・機会攻撃・先に動く呪文・開戦前に働く行動原理。無ければ null */
  genri(s, d, npc, kaisuu = null) { const A = s.actors[d.actorId]; this.value.reset(); return (this.K = this.junbi(s, A, npc, null, this.og(d, kaisuu))).gen; }
  /** 相手のターンの始めに割り込んで、自分のターンを先に済ませる呪文を使うか。先に動く分だけ次の自分のターンも遠くなるので、今のままだと危ない時か、このターンに倒し切れる時だけ使う */
  /** 隣から離れようとした敵を引き戻すか(《手繰り寄せ》など)。引き戻さなければ、敵は残りの歩きと手で一番痛い相手を狙える。引き戻せば、その場から届く相手だけになる。その差と、代金を比べる */
  hikimodosu(s, d, c, o) {
    const A = s.actors[d.actorId], K = this.junbi(s, A, o.npc, null, this.og(d, o.kaisuu)), id = d.offer?.moverId ?? d.moverId, go = (x) => { const n = this.eng.applyAll(s, this.moves.toIntents(s, x), sai()); return n && this.nagasu(n, A.id, sai(), null); };
    const n0 = go({ t: 'reelNo', a: A.id, spellId: d.offer?.spellId }), n1 = go(c); if (!n0 || !n1) return false;
    const kiken = (n, aruku) => {
      const h = n.actors[id]; if (!h || !isUp(h)) return 0; const w = this.moves.ushi.walk(n, h); let m = 0;
      for (const t of K.tomo) { const b = n.actors[t]; if (!b || !isUp(b)) continue; const g = gapOf(b, h); let v = 0; for (const q of this.odoshi(n, h, b, K).l) if (q.mp <= Math.max(0, h.mp.now) && g <= q.r - w + aruku && (!q.act || h.economy?.actionRight === 'ready')) v = Math.max(v, q.v); if (v) m = Math.max(m, (t === A.id ? K.sei.kowa : K.mamoru(b)) * this.itami(v, v, v, b) + (t === A.id ? 1 : 0.7) * this.taore(v, v, b)); }
      return m;
    };
    let nokori = 0; try { nokori = Math.max(0, this.m.flow.remainingMove(n0, id)); } catch { /* 読めない時は、もう歩かない */ }
    const dai = this.nenryou(s, A, K) - this.nenryou(n1, n1.actors[A.id], K); return 0.4 * (kiken(n0, nokori) - kiken(n1, 0)) + (K.gen?.madoTen(s, c) ?? 0) > dai;
  }
  saki_ni(s, d, c, o) {
    const A = s.actors[d.actorId], K = this.junbi(s, A, o.npc, null, this.og(d, o.kaisuu)), hs = this.moves.hostiles(s, A), dice = sai(), suki = K.gen?.madoTen(s, c) ?? 0; let n = this.eng.applyAll(s, this.moves.toIntents(s, c), dice); if (n) n = this.nagasu(n, A.id, dice, null); if (!n) return false; const q = nextDecision(n); if (q.kind !== 'turn' || q.actorId !== A.id) return false;
    const dai = this.nenryou(s, A, K) - this.nenryou(n, n.actors[A.id], K), r = this.kumu(n, q, { ...o, tsuzuki: null }), b = r.list[0]; if (!b?.s) return false; const B = b.s.actors[A.id]; if (this.moves.hostiles(b.s, B).length < hs.length) return true;
    return this.uketomeru(s, A, A.pos, hs, K) - this.uketomeru(b.s, B, B.pos, this.moves.hostiles(b.s, B), K) > 3 + dai - suki;
  }
  /** 自分の初めのターンより先に動く敵が居るか。n は、開戦前からそのターンの始めまで流した場面 */
  sakiTeki(n, A) { const R = n.round; return (R.order ?? []).slice(0, R.activeIndex).some((id) => n.actors[id] && isHostile(A, n.actors[id])); }
  /** 開戦前に置く《湧き水》のような物の候補は、置く物の決まりで選んだマス(先頭。後ろで戦う人は下がる方、前で戦う人は寄る方)と、逆の方のマスの2つ。kaisen の読みでは、ほかの者は動かないまま自分のターンになるので、敵が遠くに居る物として、寄る方が良く見えてしまう。先に動く敵が居る時は、逆の方を外す */
  izumiKiri(s, A, n, cands, mine, p1 = null) { // p1: 先に動く敵が居ない時だけ渡す、計画の1ターン目の終わり。行動原理で場所を決めた手を、そこに一番近いマスだけにする(決めていない手は、wakiBa が同じ決まりで置き直す)。戻りは、残すと決めた手
    if (this.sakiTeki(n, A) === !!p1) return []; const uchi = (c) => { const r = c.pos && (!p1 || c.oki) ? izumiR(s.spells[c.spellId]) : 0; return r > 0 && Math.hypot(c.pos.x - A.pos.x, c.pos.y - A.pos.y) <= r + E9; }, ki = (c) => c.spellId + (c.oki ? '!' : ''), toi = (q) => (p1 ? Math.hypot(q.x - p1.x, q.y - p1.y) : 0), m = new Map(); // c.oki(行動原理で場所を決めた手)は、別の組で見る
    for (const c of cands) if (uchi(c)) { const q = m.get(ki(c)); if (!q || toi(c.pos) < toi(q.pos) - E9) m.set(ki(c), c); } for (let i = mine.length - 1; i >= 0; i--) { const c = mine[i], p = uchi(c) ? m.get(ki(c)).pos : null; if (p && (p.x !== c.pos.x || p.y !== c.pos.y)) mine.splice(i, 1); } return [...m.values()]; // マスで比べる。wakiBa が、2つの候補を1つにまとめて置き直している事がある
  }
  /** 開戦前に置いた《湧き水》のような物の代金が、自分の初めのターンの始めに、もう全部戻っているか。n0 は唱えずに、n は唱えてから、そのターンの始めまで流した場面。戻っていれば、置いて損になる事は無い(計画の読む幅の都合で、点だけが2点ほど下がり、読む時間の長さで唱えたり唱えなかったりしていた) */
  modotta(s, c, n0, n, A) { const a = n0.actors[A.id], b = n.actors[A.id]; return !!c.pos && izumiR(s.spells[c.spellId]) > 0 && b.mp.now >= a.mp.now && b.resist.current <= a.resist.current && b.hp.now >= a.hp.now; }
  /** 開戦前: 唱えてから自分の初めのターンまで流し、そこで組める一番良い1ターンの点で比べる。
   *  試す手は読み手ごとに分けるので、点は「何も唱えない時」との差で返す。ms の中で試せた手だけを返し、時間を越えて考え込まない */
  /** 近くでターンを始めると戻る場所を作る呪文(《湧き水》)の置き場所: 自分から敵の方へ、戻る範囲の端。R1の始めと、R1に少し前へ出た後のR2の始めの、両方で戻る。代金はR1の始めに戻るので、R2の分だけ得として足す */
  wakiBa(s, A, hs, l, suki, p1 = null) { // p1: 1ターン目を終えそうな所
    const mi = new Set(); for (let i = l.length - 1; i >= 0; i--) { const c = l[i], m = c.pos && /near-cell:\{pos\}:(\d+)/.exec(JSON.stringify(s.spells[c.spellId]?.effect ?? '')); if (!m || c.oki) continue; if (mi.has(c.spellId)) { l.splice(i, 1); continue; } mi.add(c.spellId);
      const r = +m[1], to = new Set(s.board.blocked ?? []); for (const b of Object.values(s.actors)) if (isUp(b)) to.add(b.pos.x + ',' + b.pos.y); const hz = okuTe(this.moves, s, A, c.spellId, null, 'pre').find((q) => q.pos)?.pos ?? A.pos; let b = null, v = Infinity; // hz: 置く物の決まりで選んだマス(後ろで戦う人は下がる方、前で戦う人は寄る方)
      for (let x = A.pos.x - r; x <= A.pos.x + r; x++) for (let y = A.pos.y - r; y <= A.pos.y + r; y++) { if (x < 0 || y < 0 || x >= s.board.cols || y >= s.board.rows || to.has(x + ',' + y) || Math.hypot(x - A.pos.x, y - A.pos.y) > r + E9) continue; const g = (p1 ? Math.hypot(x - p1.x, y - p1.y) : 0) + (p1 ? 0.05 : 1) * Math.hypot(x - hz.x, y - hz.y); if (g < v) { v = g; b = { x, y }; } }
      if (b) { c.pos = b; c.naosu = true; c.key = `c:${c.spellId}:@${b.x},${b.y}`; if (!p1) suki.set(c, (suki.get(c) ?? 0) + 2.5); } }
  }
  kaisen(s, d, cands, o) {
    const moto = this.o, clock = o.clock ?? (() => performance.now()), t0 = clock(), ms = o.ms ?? Infinity, out = [], A = s.actors[d.actorId], mine = cands.filter((c, i) => i && (i - 1) % o.crew === o.seat % o.crew && !(c.pos && idouDake(s.spells[c.spellId]) && Math.hypot(c.pos.x - A.pos.x, c.pos.y - A.pos.y) < 2.9)), G = this.genri(s, d, o.npc, o.kaisuu), suki = new Map(mine.map((c) => [c, G?.madoTen(s, c) ?? 0])); { const hs = this.moves.hostiles(s, A); if (hs.length && hs.every((h) => this.moves.noHarm(s, h))) for (let i = mine.length - 1; i >= 0; i--) if (kiereru(s.spells[mine[i].spellId])) mine.splice(i, 1); if (hs.length) this.wakiBa(s, A, hs, mine, suki); } mine.sort((a, b) => suki.get(b) - suki.get(a) || nagaTsuyo(this.m, s.spells[b.spellId]) - nagaTsuyo(this.m, s.spells[a.spellId]));
    const mae = (c) => { const dice = sai(), it = c.t === 'pre' ? [{ type: 'endPreCombat', actorId: A.id }] : this.moves.toIntents(s, c); let n = it && this.eng.applyAll(s, it, dice); if (n) n = this.nagasu(n, A.id, dice, null);
      for (let k = 0; n && k < 12; k++) { const q = nextDecision(n); if (q.kind !== 'turn') return null; if (q.actorId === A.id) return n; n = this.eng.apply(n, { type: 'endTurn', actorId: q.actorId }, dice); if (n) n = this.nagasu(n, A.id, dice, null); } return null; };
    let p1 = null; const ten = (n) => { const q = this.kumu(n, nextDecision(n), { npc: o.npc }).list[0]; p1 ??= q?.s?.actors[A.id]?.pos ?? null; return q?.v; }; try {
      const n0 = mae(cands[0]); if (!n0) return out; const hikae = new Set(this.izumiKiri(s, A, n0, cands, mine)); this.o = { ...moto, ...KAISEN.sho }; let b = ten(n0), t = clock() - t0; if (b === undefined) return out;
      if (t * KAISEN.bai * (mine.length + 1) < ms - t) { this.o = { ...moto, ...KAISEN.dai }; const t1 = clock(); b = ten(n0); t = clock() - t1; } // 速いPCなら、2ターン分まで広く見る
      if (p1 && !this.sakiTeki(n0, A)) { this.wakiBa(s, A, this.moves.hostiles(s, A), mine, suki, p1); for (const c of this.izumiKiri(s, A, n0, cands, mine, p1)) hikae.add(c); } /* 自分より先に動く敵が居る時は、敵が動かないとして組んだ終わりの所(p1)が当てにならないので、初めに決めたマスのまま */ out.push({ c: cands[0], v: 0 }); let mx = t; for (const c of mine) { const t1 = clock(); if (t1 - t0 + mx > ms) break; const n = mae(c), v = n && !muDa(n0, n, A.id) ? ten(n) : undefined; if (v !== undefined) out.push({ c, v: Math.max(v - b, this.modotta(s, c, n0, n, A) ? 0 : -Infinity) - 1 + suki.get(c) }); mx = Math.max(mx, clock() - t1); }
      for (const c of [...mine.filter((c) => c.naosu), ...hikae]) if (!out.some((e) => e.c.key === c.key)) { const n = mae(c); if (n) out.push({ c, v: (this.modotta(s, c, n0, n, A) ? -1 : -50) + (suki.get(c) ?? 0) }); } // 読む時間が足りずに点が付かなかった泉。代金が戻っている事だけを見て、一番低い時の点を付ける(混んだPCでも、同じ所へ置く)
    } finally { this.o = moto; } return out;
  }
  /** t 回目の自分のターンを続けて試した時の点 */
  saki(z, t, K, limit) {
    if (t >= this.o.saki && !(t === 1 && K.yo)) return z.v; const A = z.s.actors[K.me], hs = this.moves.hostiles(z.s, A), g = this.omosa(t - 1, K), Y = t === 1 && K.yo && hs.length ? this.yosoku(z.s, K.me) : null; if (Y) { K.yo.set(z.s, Y.uke); z.yo = Y; } const acc = z.acc + g * (K.sei.semeru * (z.d0 - this.teki(z.s, K)) + z.adj + (1 - (z.kp ?? 0)) * this.owari(z.s, A, hs, K)) + (z.go ?? 0) + (z.nagi ?? 0) + (z.nagu ?? 0) + (z.nige ?? 0) - (z.hz ?? 0); if (!hs.length) return z.v;
    const n = Y ? Y.n : this.tsugi(z.s, K.me); if (!n) return z.v - 5; n._hu = null; /* 外れた時の損は、そのターンの終わりに1度だけ引く */ if (!n.inCombat || !n.actors[K.me] || !isUp(n.actors[K.me])) return z.v; const tkw = z.tkw ? Math.min(z.tkw, Math.max(0, this.tsuki(n, K) - (K.tk0 ?? -99))) : 0, owaru = !this.moves.hostiles(n, n.actors[K.me]).length, kp0 = z.kp ?? 0, root = { s: n, kp: owaru ? 1 : z.kp, kv: owaru ? (z.kv ?? 0) + (1 - kp0) * this.omosa(t, K) : z.kv, acc, kt: K.ato && !K.boss && hs.length === 1 ? 1 - (1 - (z.kt ?? 0)) * (1 - this.tsugite(z.s, hs[0], K)) : z.kt, d0: this.teki(Y ? n : z.s, K), adj: -tkw, tkw, first: null, path: [], v: 0, y: 0 }; this.tensuu(root, t, K);
    const l = this.hitotsu(root, t, K, limit); let v = -Infinity; for (const q of this.erabu(l, t === 1 ? 2 : 1)) { const w = this.saki(q, t + 1, K, limit); if (w > v) { v = w; z.tsu = q; } } return v;
  }
}
