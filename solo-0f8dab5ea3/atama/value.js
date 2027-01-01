// 場面の勝ち目を測る。敵(NPC)の勝つ見込みを 0〜1 で返す。
// 芯は「(自分の体力×火力)÷(相手の体力×火力)」の対数。そこへ細かい項を足し、小さな網(1層)で組み合わせの効き目を拾う。
// 相手や呪文の名前では分けない。値は全部、駒の数字と技の定義(kit.js)から読む。重みは自己対戦の結果から合わせる(omomi.js)。
import { damageTable, outputOf, sustainOf, rotationOf, tankOf, est } from './kit.js';
import { isUp, isMain, isHostile, dist, hope, lifter, inReach, gapOf, guards, shut, canPay, kenri, nokoriKen } from './engine.js';
import { STATUS_WORTH, nfkc, avgDice } from './spec.js';
import { WEIGHTS } from './omomi.js';
import { armorOf } from './kit.js';
import { omosa, mitasu } from './yokoku.js';

export const FEATURES = ['base', 'lnHp', 'lnOut', 'hpF', 'hpP', 'mpF', 'mpP', 'resF', 'resP', 'lockF', 'lockP', 'chgP', 'chgF', 'badP', 'badF', 'buffF', 'buffP', 'gapF', 'gapP', 'tempoF', 'tempoP', 'helper', 'helperMp', 'moreP', 'barF', 'barP',
  'moreF', 'downP', 'downF', 'killF', 'killP', 'calmF', 'armF', 'armP', 'fast', 'lowP', 'lowF', 'thingF', 'thingP', 'ttkF', 'ttkP', 'susF', 'susP',
  'rot', 'ttrF', 'ttrP', 'dryF', 'dryP', 'tankF', 'tankP']; // tank は、MPと術式抵抗があと何ラウンドぶん残っているか(少ない時ほど1点が重い)。 dry は、もう回せない者(MPを戻す手の代金を割った者と、術式抵抗の上限に着いたメイジ)の割合。 rot と ttr は、MPと術式抵抗を戻しながら長く回した時の火力(kit.js の rotationOf)
export const NF = FEATURES.length;
/** 特徴の向き。+ は大きいほど敵(NPC)に良い物、- は悪い物。重みを合わせる時に、この向きを保つ(自己対戦の場面だけから学ぶと、「MPを戻すと損」のような逆向きの癖が混ざる)。書いていない物は向きを決めない */
export const MUKI = Object.fromEntries('lnHp+ lnOut+ hpF+ hpP- mpF+ mpP- resF- resP+ lockF- lockP+ chgP+ chgF- badP+ badF- buffF+ buffP- gapF- gapP+ tempoF+ tempoP- helper- helperMp- moreP- barF+ barP- moreF+ downP+ downF- killF+ killP- armF+ armP- fast+ lowP- lowF+ thingF+ thingP- ttkF+ ttkP- susF+ susP- rot+ ttrF+ ttrP- dryF- dryP+ tankF+ tankP-'.split(' ').map((t) => [t.slice(0, -1), t.endsWith('+') ? 1 : -1]));
const STAT = { 'armor.general': 0, armor: 0, 'armor.physical': 1, 'armor.magic': 2, 'resist.cap': 3, 'hp.max': 4 }, STATS = ['armor.general', 'armor.physical', 'armor.magic', 'resist.cap', 'hp.max'];
const HIT = new Set(['hit', 'hit.mod', 'hit.mod:melee', 'hit.mod:ranged', 'hit.mod:magic', 'attack.hit']), dices = new Map(), dice = (x) => { let v = dices.get(x); if (v === undefined) dices.set(x, v = avgDice(x)); return v; };
const kinds = new Map();
/** 状態異常の名前ごとの重さ(名前の整形は1度だけ) */
const kindOf = (name) => { let k = kinds.get(name); if (k === undefined) { const id = nfkc(name).replace(/[[\]]/g, ''); k = id === '帯電' ? -1 : STATUS_WORTH[id] ?? 0; kinds.set(name, k); } return k; };

/** 燃料の重さの足し分。自己対戦の場面は早指しで集めるので、MPを上手に使えない分だけ、MPの値打ちが小さく出る。そこで、先読みどうしを、始めのMPだけを変えて戦わせた時の
 *  勝ちの差(試す/atama/kachime.mjs の mpn と pmpn)に合わせて足す。jibun と aite は、考えている者と相手の、燃料の残り(tankOf)と枯れ(戻す手の代金も払えないか、上限で唱えられない)。
 *  自分の残りは重くしない(惜しんで手を出さなくなる)。枯れる事と、相手の燃料を削る事を重く見る。
 *  足すのは敵が考える時だけ。PCの味方の側にも同じように足すと、惜しんで弱くなった(一人・同じ相手に、勝ち31%→19%。約50戦ずつ) */
const NENRYOU = { jibun: { tank: 0, kare: 1 }, aite: { tank: 1, kare: 0.7 } };
/** 考える者の側(敵なら 1、PCの味方なら -1)に合わせた並び [敵の残り, PCの残り, 敵の枯れ, PCの枯れ] */
export const nenryou = (g, soe = false) => (g > 0 ? [NENRYOU.jibun.tank, NENRYOU.aite.tank, NENRYOU.jibun.kare, NENRYOU.aite.kare] : soe ? SOE : [0, 0, 0, 0]);
/** 支える者(人が動かさない味方)が考える時は、相棒の燃料を満たす事を重く見る。払うのは自分のMPなので、惜しむ癖は付かない。無いと、相棒のMPが0でも蜜を分けなかった */
const SOE = [0, 1, 0, 1.2];
/** 支える者自身の、術式抵抗の空きとMPの残りの値打ち。要らない補助を続けて撃って上限まで上げたり、使い切ったりしないようにする */
const YUTORI = { resist: 0.5, mp: 0.4 };
export class Value {
  /** rule.pcOnly: 数えるのは人が動かす駒だけ(連れのNPCが残っても負け)。rule.boss: これが倒れたら敵の負け */
  constructor(eng, { weights = WEIGHTS, rule = {} } = {}) { this.m = eng.m; this.w = Array.isArray(weights) ? { lin: weights.slice() } : structuredClone(weights); this.tadasu(); this.rule = rule; this.saigo = false; /** 前の自分のターンから今までに、実際に減った体力(敵だけ) */ this.kezuri = 0; this.ki = 0; this.oi = 0; this.soe = false; /** 後衛の立ち位置を数える物(ushiro.js)。PCの味方の側が考える時だけ入る */ this.ushi = null; /** 仲間のPCと組んでいるPCが考えているか。黙っている間に攻められない者の限界詠唱を、燃料が満ちたと数えない */ this.nakama = false; this.nen = [0, 0, 0, 0]; this.tables = new Map(); this.x = new Float64Array(NF); this.h = new Float64Array(this.w.hid?.length ?? 0); }
  /** 重みはジューリスの対戦だけで合わせてあり、「敵の手が届かないほど遠い」を得と覚えている(離れて休む相手だから)。近接しか無い敵が隅へ逃げてしまうので、届かない遠さは必ず損にする */
  tadasu() { const W = this.w, g = FEATURES.indexOf('gapF'); if (W.lin.length > g) W.lin[g] = Math.min(W.lin[g], -0.6); for (const u of W.hid ?? []) u.w[g] = 0; }
  setWeights(w) { this.w = Array.isArray(w) ? { lin: w.slice() } : structuredClone(w); this.tadasu(); }
  reset() { this.tables.clear(); }
  table(s, a) {
    // 武器や呪文の顔ぶれが変わった時だけ作り直す(伏せた札は、引く度に中身だけが変わる)
    const t = this.tables.get(a.id), p = a.spells, n = a.weapons.length * 1000; let same = t !== undefined && t.n === n && t.ids.length === p.length; if (same) for (let i = 0; i < p.length; i++) if (t.ids[i] !== p[i]) { same = false; break; }
    if (same) return t.list;
    const list = damageTable(this.m, s, a); this.tables.set(a.id, { n, ids: p.slice(), list }); return list;
  }
  /** 駒1つの数字を1回の走査で集める。条件つきの修正とオーラがある時だけ、エンジンに聞く */
  read(s, a, aura) {
    const v = [a.armor.general ?? 0, a.armor.physical ?? 0, a.armor.magic ?? 0, a.resist.cap ?? 0, a.hp.max]; let ask = aura ? 15 : 0, bad = 0, chg = 0, buff = 0, wh = 0, calm = 0, more = 0, aim = 0, open = 0, tough = 1;
    for (const e of a.effects) {
      if (e.suspended) continue;
      const M = e.modifiers; if (M) for (let i = 0; i < M.length; i++) { const u = M[i], k = STAT[u.stat]; if (k === undefined) { if (!e.standing) { if (u.stat === 'hit.taken') open += (Number(u.value) || 0) / 100; else if (HIT.has(u.stat)) aim += (Number(u.value) || 0) / 100; } continue; } if (u.when || u.layer !== 'add' || u.perStack) wh |= 1 << k; else v[k] += Number(u.value) || 0; }
      const en = e.weaponEnhance; if (en) { more += ((en.dice ? dice(en.dice) : 0) + (Number(en.flat) || 0)) * (en.when ? 0.5 : 1); aim += (Number(en.hit) || 0) / 100; }
      if (e.nextShot?.damageDice) more += 0.4 * dice(e.nextShot.damageDice); if (e.halveSingleTargetDamage) tough *= 1.3;
      const nh = e.traits?.restrict?.noHostileHarmRounds; if (nh && s.round.number <= nh) calm = 1;
      if (e.kind === 'status') { const w = kindOf(e.name), n = e.stacks ?? 1; if (w < 0) chg = Math.max(chg, n); else if (w) bad += w * Math.min(4, n); }
      else if (e.kind === 'debuff') bad += 1; else if (e.kind === 'buff' && !e.standing) buff += 1;
    }
    ask |= wh; if (ask) for (let k = 0; k < 5; k++) if (ask & (1 << k)) { try { v[k] = this.m.effects.getStat(s, a.id, STATS[k], k === 0 ? a.armor.general : k === 1 ? a.armor.physical : k === 2 ? a.armor.magic : k === 3 ? a.resist.cap : a.hp.max); } catch { /* 読めない時は足し算の分だけで見る */ } }
    let bar = 0; if (a.barriers) for (const y of a.barriers) bar += (Number(y.remaining) || 0) * (/Turn|round/i.test(y.duration?.type ?? '') ? 0.7 : 1); // じきに消える障壁は軽く数える
    return { a, phys: v[0] + v[1], mag: v[0] + v[2], cap: v[3], max: Math.max(1, v[4]), calm, more, aim, open, tough, bad, chg, buff, bar, table: this.table(s, a), out: 0, burst: 0, ehp: 0 };
  }
  side(s, L, foes, ap, am, chgE, o) {
    let hp = 0, hpFrac = 0, mp = 0, res = 0, lock = 0, out = 0, bad = 0, chg = 0, buff = 0, gap = 0, bar = 0, tempo = 0, burst = 0, sus = 0, rot = 0, dry = 0, tank = 0, low = 9, weak = 1e9, arm = 0; let open = 0; for (const g of foes) open += g.open / foes.length; const R = s.round, turns = R.phase === 'turns';
    for (const q of L) {
      const a = q.a, t = q.table, ar = 0.5 * (q.phys + q.mag); q.ehp = Math.max(0.5, a.hp.now + 0.7 * q.bar) * 7 / Math.max(2, 7 - 0.8 * ar) * q.tough; const f = Math.min(1, Math.max(0, a.hp.now) / q.max);
      hp += q.ehp; hpFrac += f; low = Math.min(low, f); weak = Math.min(weak, q.ehp); arm += ar; bar += q.bar; mp += Math.min(1.2, a.mp.now / 15); const rf = a.limitCasting ? 0 : Math.min(1, a.resist.current / Math.max(1, q.cap)); res += rf * rf;
      // 限界詠唱の間は、残りのラウンドの分だけ封じられていると見る。上限に達して宣言していない者は、このままでは唱えられないので、丸ごと封じられていると見る
      if (a.castLockRounds > 0) lock += a.limitCasting ? Math.min(3, a.castLockRounds) / 3 : 1; else if (rf >= 1 && a.spells?.length && a.mp.now >= 2) lock++; bad += q.bad; chg += q.chg; buff += q.buff;
      let y = outputOf(this.m, s, a, t, ap, am, chgE, q.cap, q.more, q.aim + open), b = est.burst, reach = 1.5, sr = 1.5, sv = 0;
      for (const w of t) { if (w.dmg >= 3 && w.range > reach) reach = w.range; const v = w.dmg * w.hit; if (v > sv) { sv = v; sr = w.range; } }
      let near = Infinity; for (const g of foes) if (isUp(g.a)) near = Math.min(near, gapOf(a, g.a));
      if (near !== Infinity && !(this.ushi && sv < 1 && this.ushi.moves.aidOf(s, a))) { /* 攻撃を持たず支えるだけの者は、敵からの遠さを損と数えない */ const y = 0.117 * Math.max(0, near - Math.max(1.5, sr)) + 0.217 * Math.max(0, near - reach); gap += y > 2 ? 2 + 0.25 * (y - 2) : y; } // 遠い所でも傾きを残す(平らだと、離れすぎた時に、近づく訳が無くなって歩き回る)
      if (turns && a.economy.actionRight === 'ready' && R.order.indexOf(a.id) >= R.activeIndex) tempo += y / 10 * (a.actionRights > 1 ? nokoriKen(a) / kenri(a) : 1);
      if (a.isolated || a.banished) { y *= 0.3; b = 0; } out += y; burst += b; sus += sustainOf(a, t, q.cap); rot += rotationOf(a, t, ap, am, q.cap, q.more, q.aim + open) * (a.isolated || a.banished ? 0.3 : 1); const K = t.rot; if (K) tank += tankOf(K, a.mp.now, a.limitCasting ? (this.nakama && a.side === 'pc' && !K.dual ? 0 : q.cap) : q.cap - a.resist.current); if (K) dry += (K.least > 0 && a.mp.now < K.least ? 1 : 0) + (!K.dual && !a.limitCasting && a.resist.current >= q.cap ? 1 : 0);
    }
    const n = L.length; o.hp = hp; o.hpFrac = hpFrac / n; o.mp = mp / n; o.res = res / n; o.lock = lock / n; o.out = out; o.bad = bad; o.chg = chg; o.buff = buff; o.gap = gap / n; o.bar = bar; o.tempo = tempo; o.n = n; o.burst = burst; o.sus = sus; o.rot = rot; o.dry = dry / n; o.tank = tank / n; o.low = low; o.weak = weak; o.arm = arm / n; return o;
  }
  features(s) {
    const x = this.x; x.fill(0); x[0] = 1;
    const F = [], P = [], H = [], W = []; let nF = 0, nP = 0, tF = 0, tP = 0, aura = false; const all = Object.values(s.actors);
    for (const a of all) for (const e of a.effects) if (e.aura && !e.suspended) { aura = true; break; }
    for (const a of all) {
      const f = a.side === 'foe', up = !a.dead && !a.incapacitated; if (!f && a.side !== 'pc') continue;
      if (!isMain(a)) { if (up && a.onField) { if (f) tF++; else tP++; } continue; }
      if (!f && !a.isPc && this.rule.pcOnly) { if (up) H.push(a); continue; }
      if (f) nF++; else nP++; if (up) (f ? F : P).push(this.read(s, f ? this.michita(s, a) : a, aura)); else if (!f && hope(s, a)) W.push(a);
    }
    // 倒れていて、立ち上がる見込みのあるPC。戻る途中なら、もう居る者として(隔離中の重みで)数える。全員が倒れている間は、助ける者が持ちこたえる見込みを logit で掛ける
    this.wait = null; if (W.length) { const none = !P.length; if (none && F.length) this.wait = this.holdOut(s, W[0], F, all); for (const a of W) if (none || a.isolated) P.push(this.read(s, { ...a, hp: { ...a.hp, now: a.hp.max }, effects: a.effects.filter((e) => e.kind !== 'status'), incapacitated: false, isolated: true }, aura)); }
    // 起こす呪文を残した味方が、相棒に届く所に居る値打ち。相棒が弱っているほど大きい
    this.ins = 0; if (P.length && !this.wait) for (const h of H) { const d = lifter(s, h, true); if (!d) continue; let b = P[0]; for (const q of P) if (q.a.hp.now / q.max < b.a.hp.now / b.max) b = q; this.ins = Math.max(this.ins, inReach(h, b.a, d) * (canPay(s, h) ? 1 : 0.35) * (0.3 + 0.5 * (1 - Math.min(1, Math.max(0, b.a.hp.now) / b.max)))); }
    if (this.soe) for (const h of H) { const r = Math.min(1, h.resist.current / Math.max(1, h.resist.cap)); this.ins += YUTORI.resist * (1 - r * r) + YUTORI.mp * Math.min(1, h.mp.now / 25); }
    if (!F.length || !P.length) return null;
    let fp = 0, fm = 0, pp = 0, pm = 0, cf = 0, cp = 0; for (const q of F) { fp += q.phys; fm += q.mag; cf = Math.max(cf, q.chg); } for (const q of P) { pp += q.phys; pm += q.mag; cp = Math.max(cp, q.chg); }
    const f = this.side(s, F, P, pp / P.length, pm / P.length, cp, this.sf ??= {}), p = this.side(s, P, F, fp / F.length, fm / F.length, cf, this.sp ??= {});
    x[1] = Math.log(f.hp / p.hp); x[2] = Math.log(f.out / p.out); x[3] = f.hpFrac; x[4] = p.hpFrac; x[5] = f.mp; x[6] = p.mp; x[7] = f.res; x[8] = p.res; x[9] = f.lock; x[10] = p.lock;
    x[11] = Math.min(8, p.chg) / 4; x[12] = Math.min(8, f.chg) / 4; x[13] = Math.min(12, p.bad) / 4; x[14] = Math.min(12, f.bad) / 4; x[15] = Math.min(4, f.buff) / 2; x[16] = Math.min(6, p.buff) / 3;
    x[17] = f.gap; x[18] = p.gap; x[19] = Math.min(3, f.tempo); x[20] = Math.min(3, p.tempo);
    if (H.length) { let mp = 0; for (const h of H) mp += Math.min(1.5, h.mp.now / 20) * (shut(h) ? 0.3 : 1); x[21] = H.length; x[22] = mp; }
    x[23] = p.n - 1; x[24] = Math.min(20, f.bar) / 10; x[25] = Math.min(20, p.bar) / 10;
    x[26] = f.n - 1; x[27] = 1 - p.n / nP; x[28] = 1 - f.n / nF; x[29] = Math.min(1.5, f.burst / p.weak); x[30] = Math.min(1.5, p.burst / f.weak); for (const q of F) x[31] += q.calm / F.length; // 手を出さない約束の間
    x[32] = Math.min(10, f.arm) / 5; x[33] = Math.min(10, p.arm) / 5; let q = 0; for (const a of F) for (const b of P) q += a.a.speed > b.a.speed ? 1 : a.a.speed === b.a.speed ? 0.5 : 0; x[34] = q / (F.length * P.length);
    x[35] = p.low; x[36] = f.low; x[37] = Math.min(3, tF) / 2; x[38] = Math.min(3, tP) / 2; x[39] = Math.max(-1, Math.min(4, Math.log(f.hp / p.out))); x[40] = Math.max(-1, Math.min(4, Math.log(p.hp / f.out))); x[41] = Math.min(3, f.sus / 6); x[42] = Math.min(3, p.sus / 6);
    x[43] = Math.log(f.rot / p.rot); x[44] = Math.max(-1, Math.min(4, Math.log(f.hp / p.rot))); x[45] = Math.max(-1, Math.min(4, Math.log(p.hp / f.rot))); x[46] = f.dry; x[47] = p.dry; x[48] = f.tank; x[49] = p.tank;
    // 敵が次の自分のターンまで持ちそうにない時は、残した燃料も、次に出せる傷も、もう使う時が無い。その分だけ、今の傷だけを見る
    if (this.saigo) { const h = Math.min(1, Math.max(0, (f.hp / Math.max(p.out, this.kezuri || 0) - 0.8) / 1.7)), g = 1 - h; if (g > 0) { x[2] = h * x[2] + g * Math.log(10 / p.out); x[5] = h * x[5] + g * 0.5; x[7] = h * x[7] + g * 0.3; x[9] *= h; x[29] = h * x[29] + g * Math.min(1.5, 10 / p.weak); x[40] = h * x[40] + g * Math.max(-1, Math.min(4, Math.log(p.hp / 10))); x[46] *= h; x[48] = h * x[48] + g * 1.2; } }
    return x;
  }
  /** 決着が付いていれば点、まだなら null。勝ちは 0.93〜1(残りの体力が多く、早いほど高い)、負けは 0〜0.07。途中の点(0.07〜0.93)とは重ならない */
  over(s) {
    let pc = 0, foe = 0, boss = false, pf = 0, pn = 0, ff = 0, fn = 0; const A = s.actors;
    for (const id in A) {
      const a = A[id]; if (!isMain(a)) continue;
      const up = !a.dead && !a.incapacitated, alive = up || a.side === 'pc' && hope(s, a), h = up ? Math.min(1, Math.max(0, a.hp.now) / Math.max(1, a.hp.max)) : 0;
      if (a.side === 'pc') { if (a.isPc || !this.rule.pcOnly) { pn++; pf += h; if (alive) pc++; } } else { fn++; ff += h; if (alive) { foe++; if (id === this.rule.boss) boss = true; } }
    }
    const lose = this.rule.boss ? !boss : foe === 0; if (!lose && pc > 0) return null; const t = Math.min(0.02, 0.002 * s.round.number);
    if (lose && pc === 0) return 0.5; if (lose) return 0.05 - 0.05 * pf / Math.max(1, pn) + t; return 0.95 + 0.05 * ff / Math.max(1, fn) - t;
  }
  /** 倒れたPCが戻るまでに敵が動ける回数と、助ける者の受けられる分 */
  holdOut(s, a, F, all) {
    const R = s.round, i = R.order.indexOf(F[0].a.id), acted = i >= 0 && (i < R.activeIndex || R.done?.includes(F[0].a.id)) ? 1 : 0; let guard = 0, near = 0;
    for (const b of all) if (b !== a && b.side === a.side && isMain(b)) { if (isUp(b)) { guard += b.hp.now; for (const y of b.barriers ?? []) guard += 0.7 * (Number(y.remaining) || 0); } else if (!b.incapacitated && !b.dead && b.isolated) guard += 20; if (!a.isolated && isUp(b)) { const d = lifter(s, b); if (d) near = Math.max(near, inReach(b, a, d)); } }
    return { k: Math.max(0.4, (a.isolated ? (a.banishReturn?.returnRound ?? R.number + 1) - R.number : 2) - acted), guard: Math.max(1, guard), cast: !!a.isolated, near: a.isolated ? 1 : near };
  }
  /** 体力が半分になると燃料が満ちる者は、その近くにいるほど、今の燃料を満ちた物として数える(残しておく値打ちが無い) */
  michita(s, a) { const h = mitasu(a, this.mv?.tops?.[a.id]); if (!h || !(h.p > 0)) return a; const p = 0.8 * h.p; return { ...a, mp: { ...a.mp, now: Math.min(Math.max(a.mp.now, this.mv ? this.mv.mpTop(s, a) : a.mp.max), a.mp.now + h.mp * p) }, resist: { ...a.resist, current: a.resist.current * (1 - p) } }; }
  logit(s) {
    const x = this.features(s); if (!x) return 0; const W0 = this.wait, n = this.nen, z = omosa(s, (b, magic) => armorOf(this.m, s, b, magic)) + this.raw(x) + this.cover(s) + (this.ushi ? this.ushi.ten(s) : 0) + this.semeki(x) + n[0] * (x[48] - 1.2) - n[1] * (x[49] - 1.2) - n[2] * x[46] + n[3] * x[47]; if (!W0) return z - this.ins;
    // 全員が倒れている間: 戻って来られる見込みの分だけ今の点を、残りは負けの点を混ぜる
    const p = (W0.cast ? 1 : 0.85 * Math.max(0.05, W0.near)) / (1 + (0.7 * W0.k * (this.sf.out ?? 8) / W0.guard) ** 1.5), v = p * (0.5 + 0.43 * z / (1.6 + Math.abs(z))) + (1 - p) * 0.92, u = (v - 0.5) / 0.43; return 1.6 * u / Math.max(0.02, 1 - Math.abs(u));
  }
  /** 攻め気(ki)。考えている者が、相手の体力を減らす事を、自分の体力を守る事より重く見る分。体力の多い対戦では、待っていても損をしないので、足さないと互いに手を出さなくなる。ki は敵が考える時は正、PCの味方が考える時は負。
   *  oi は、燃料(MPと抵抗の空き)が残っているのに相手から離れている事の損。満ちたら詰めて撃ち、尽きたら離れて戻す、という動きになる。符号は ki と同じ */
  semeki(x) { let z = 0; const k = this.ki, o = this.oi; if (k) z += k > 0 ? k * (1 - x[4]) : k * (1 - x[3]); if (o) z -= o > 0 ? o * Math.min(1, x[48]) * x[17] : o * Math.min(1, x[49]) * x[18]; return z; }
  /** 庇う者は、隣に味方がいてこそ役に立つ。重みには入っていない事なので、少しだけ足す */
  cover(s) {
    let z = 0; for (const id in s.actors) { const a = s.actors[id]; if (!isUp(a) || !guards(a)) continue; for (const k in s.actors) { const b = s.actors[k]; if (b !== a && b.side === a.side && isUp(b) && !b.summoner && gapOf(a, b) <= 1.5) { z += a.side === 'foe' ? 0.12 : -0.12; break; } } }
    return z;
  }
  raw(x) {
    const W = this.w, L = W.lin; let z = 0; for (let i = 0; i < L.length; i++) z += L[i] * x[i];
    if (W.hid) for (const u of W.hid) { let t = 0; const w = u.w; for (let i = 0; i < w.length; i++) t += w[i] * x[i]; z += u.o * Math.tanh(t); }
    return z;
  }
  /** 敵(NPC)から見た点(0〜1)。振り切れた所でも手の差が見えるように、裾をゆるくしてある */
  v(s) { const o = this.over(s); if (o !== null) return o; const z = this.logit(s); return 0.5 + 0.43 * z / (1.6 + Math.abs(z)); }
}
export { isHostile };
