// 駒ごとの「手の表」。武器・呪文・技の1回ぶんの見込み(ダメージと、そのほかの値打ち)を定義から読む。
// ここの数字は最初の見当で、先読みの中で実際に試した結果(policy.js の gain)が集まると、そちらが使われる。
import { specOf, avgDice, STATUS_WORTH, walk, nfkc, hasKw } from './spec.js';
import { kenri, isUp, isHostile } from './engine.js';

const MOD_WORTH = { 'hit': 0.06, 'attack.hit': 0.06, 'move.distance': 0.6, 'armor.physical': 1.4, 'armor.magic': 1.2, 'armor.general': 2, 'damage': 1.2, 'attack.damage': 1.2, 'hp.max': 0.5, 'resist.cap': 0.6, 'speed': 0.2 };
const modWorth = (m) => { const v = Number(m?.value) || 0, k = String(m?.stat ?? ''); if (k in MOD_WORTH) return MOD_WORTH[k] * v; if (k.startsWith('skill:')) return 0.05 * v; return v > 0 ? 0.4 : v < 0 ? -0.4 : 0; };

/** 手順の並びの見込み。dmg は敵1体へのダメージ(装甲を引く前)、val はそのほかの値打ち(HPの点に直した物。自分に良い物が正) */
export function stepsWorth(steps, ally = false) {
  const r = { dmg: 0, n: 0, val: 0, heal: 0, barrier: 0, mp: 0, resist: 0, charge: 0, shock: false, magic: true, pull: 0, pierce: 0 };
  const vars = {}; // 前の手順が覚えた数($名前)の見当
  const dice = (x) => (typeof x === 'string' && x[0] === '$' ? vars[x.slice(1)] ?? 4 : avgDice(x));
  const go = (list, f) => {
    for (const e of list ?? []) {
      if (!e || typeof e !== 'object') continue;
      const tg = typeof e.target === 'string' ? e.target : e.target?.scan ? 'hostileTargets' : '';
      const own = /caster|self/.test(tg), foe = /hostile/i.test(tg), mine = own || !tg || ally && !foe; // mine: MPと術式抵抗が、味方の物として動く
      switch (e.type) {
        case 'damage': {
          let d = dice(e.dice ?? e.amount) * (e.half ? 0.5 : 1); for (const b of e.bonus ?? []) d += 0.5 * avgDice(b.dice ?? b.amount ?? 0);
          const kata = /\|(?:not-)?turnDone\b/.test(tg) ? 0.5 : 1; /* 敵1体には、番を終えたかどうかでどちらか片方だけ当たる */
          if (own) r.val -= f * d; else { r.dmg += f * kata * d; r.n += f * kata; if (e.pierce) r.pierce = Math.max(r.pierce, e.pierce === 'all' ? 99 : Number(e.pierce) || 0); }
          if (nfkc(e.element ?? '').includes('感電') || (e.sub ?? []).some((x) => nfkc(x).includes('感電'))) r.shock = true;
          if (e.main === 'physical') r.magic = false; break;
        }
        // 場所に落とす物、走り抜ける物、押し出す物。避けられる事があるので8掛け
        case 'areaHit': case 'cellsHit': case 'dashThrough': case 'cartPush': case 'sideBlast': {
          const d = 0.8 * f * dice(e.dice ?? e.damage); if (d > 0) { r.dmg += d; r.n += f; r.reach = Math.max(r.reach ?? 0, Number(e.within ?? e.length) || 0); if (e.main === 'physical') r.magic = false; }
          for (const x of [e.status, ...(e.statuses ?? [])]) if (x) { const id = nfkc(x.id ?? x.name ?? x), n = Number(x.stacks ?? e.stacks ?? 1) || 1; r.val += 0.8 * f * (STATUS_WORTH[id] ?? 1.2) * n; if (id === '帯電') r.charge += f * n; }
          if ((e.sub ?? []).some?.((x) => nfkc(x).includes('感電'))) r.shock = true; break;
        }
        case 'setHp': if (!own && e.mult < 1) { r.dmg += f * 16 * (1 - e.mult); r.n += f; } break;
        case 'roll': vars[e.store] = avgDice(e.expr); break;
        case 'calcVar': vars[e.store] = Number(e.max) ? 0.5 * Number(e.max) : vars[e.from] ?? 4; break;
        case 'readStatus': case 'readCounter': vars[e.store] = 3; break;
        case 'announce': break;
        case 'commandAlly': case 'puppetCast': case 'copy': r.val += f * 5; break;
        case 'gainActionRight': case 'soloAct': r.val += f * 6; break;
        case 'resurrect': r.val += f * 9; break;
        case 'attackFizzle': r.val += f * 5; break;
        case 'attackReduce': r.val += f * (Number(e.amount) || 3); break;
        case 'attackDefer': case 'dodgeSpell': case 'redirectToSelf': r.val += f * 3; break;
        case 'replenish': r.mp += f * (Number(e.n) || 3); break;
        case 'damageFromShedMp': r.dmg += f * 5; r.n += f; break;
        case 'spireStrike': case 'damageObstacle': case 'placeVortex': r.val += f * 0.6 * avgDice(e.dice ?? e.damage); break;
        case 'weaponDamage': case 'normalAttack': case 'volley': r.dmg += f * (5 * (e.damageMult ?? 1) * (e.times ?? 1) + avgDice(e.add ?? 0)); r.n += f; r.magic = false; break;
        case 'status': case 'statusUnless': {
          const id = nfkc(e.id ?? e.name), n = Number(e.stacks ?? 1) || 1, w = STATUS_WORTH[id];
          if (w === undefined) { r.val += f * 1.2; break; }
          if (own) r.val -= f * w * n; else { r.val += f * w * n; if (id === '帯電') r.charge += f * n; } break;
        }
        case 'heal': r.heal += f * dice(e.dice ?? e.amount); break;
        case 'barrier': r.barrier += f * dice(e.amount ?? e.dice); break;
        case 'mp': r.mp += f * (mine ? 1 : -0.7) * (Number(e.delta) || avgDice(e.delta)); break;
        case 'resist': r.resist += f * (mine ? -1 : 1) * (Number(e.delta) || 0); break;
        case 'effect': { let v = 0; for (const m of e.modifiers ?? []) v += modWorth(m); const len = Math.min(3, typeof e.duration === 'number' ? e.duration : e.duration === 'thisTurn' ? 0.7 : 2); r.val += f * (own || !tg ? 0.5 : 1) * (Math.abs(v) || 1.2) * len * 0.6; break; }
        case 'weaponEnchant': case 'itemEnchant': { const len = Math.min(3, typeof e.duration === 'number' ? e.duration : 3); r.val += f * len * 0.6 * (avgDice(e.dice) + (Number(e.flat) || 0) + (e.onHit ? 1.5 : 0)); break; }
        case 'armNextShot': r.val += f * ((Number(e.hit) || 0) * 0.05 + 0.7 * avgDice(e.damageDice ?? 0)); break;
        case 'placeZone': case 'placeField': case 'placeAura': r.val += f * 0.7; break;
        case 'move': case 'reelIn': case 'swap': if (e.mode === 'pull') r.pull = Math.max(r.pull, Number(e.distance) || 0); r.val += f * 0.6; break;
        case 'abilityContest': case 'skillRoll': case 'abilityCheck': go(e.onSuccess, f * 0.55); go(e.onFailure ?? e.onFail, f * 0.45); break;
        case 'condition': go(e.then, f * 0.55); go(e.else, f * 0.45); break;
        case 'schedule': case 'optionalGroup': case 'trigger': case 'lineReturn': go(e.do ?? e.steps, f * 0.7); break;
        case 'log': case 'san': case 'pickHostile': case 'countHostiles': break;
        default: r.val += f * 0.5;
      }
    }
  };
  go(steps, 1);
  return r;
}

const spellCache = new WeakMap();
/** 呪文1つの見込み(定義から1度だけ) */
export function spellWorth(m, def) {
  let w = spellCache.get(def); if (w) return w;
  const sp = specOf(m, def);
  w = stepsWorth(m.spellG7.stepsOf(def), sp.side === 'ally');
  for (const md of sp.modes) { const x = stepsWorth(md.effect, sp.side === 'ally'); if (x.dmg > w.dmg) { w.dmg = x.dmg; w.n = x.n; } w.val = Math.max(w.val, x.val); w.heal = Math.max(w.heal, x.heal); w.barrier = Math.max(w.barrier, x.barrier); }
  w.sp = sp; spellCache.set(def, w); return w;
}

const stat = (m, s, id, name, base) => { try { return m.effects.getStat(s, id, name, base); } catch { return base; } };
export const armorOf = (m, s, a, magic) => stat(m, s, a.id, 'armor.general', a.armor.general) + (magic ? stat(m, s, a.id, 'armor.magic', a.armor.magic) : stat(m, s, a.id, 'armor.physical', a.armor.physical));
export const skillOf = (m, s, a, name) => Math.max(0, Math.min(95, stat(m, s, a.id, 'skill:' + name, a.skills?.[name] ?? 0)));
export const capOf = (m, s, a) => stat(m, s, a.id, 'resist.cap', a.resist.cap);

/** 武器1つの、当たる率と1発の傷(装甲を引く前)。素手は、マーシャルアーツが通るとダイスが2倍になる */
export function naguru(m, s, a, w, soeru = true) {
  let db = w.addsDamageBonus ? avgDice(a.damageBonus) : 0; if (soeru) for (const e of a.effects) { const t = e.weaponTweak; if (t && !e.suspended && !(t.kinds && !t.kinds.includes(w.kind)) && !(t.skill && t.skill !== w.skill)) db += t.bonus ?? 0; } // 刻印や装備の「武器の傷+」も足す
  const d = avgDice(w.damageDice);
  return { hit: skillOf(m, s, a, w.skill) / 100, dmg: w.unarmed ? d * (1 + skillOf(m, s, a, 'マーシャルアーツ') / 100) + db : d + db };
}
/** 殴る時に考える武器。武器を持つ者でも、素手(キックなど)の方が痛ければ、一番痛い素手を1つ足す。素手だけの者は、一番痛い1つ。比べる時は、よくある装甲2を引く */
const BUKI = new WeakMap();
export function bukiOf(m, s, a) {
  const c = BUKI.get(a.weapons); if (c && c.e === a.effects && c.n === a.effects.length) return c.l;
  const real = [], su = []; for (const w of a.weapons) (w.unarmed ? su : real).push(w); let l = real.length ? real : a.weapons;
  if (su.length) {
    const ten = (w) => { const x = naguru(m, s, a, w); return x.hit * Math.max(0.25 * x.dmg, x.dmg - 2); }; let b = null, v = real.length ? Math.max(...real.map(ten)) : -1;
    for (const w of su) { const t = ten(w); if (t > v) { v = t; b = w; } } if (b) l = real.length ? [...real, b] : [b];
  }
  BUKI.set(a.weapons, { e: a.effects, n: a.effects.length, l }); return l;
}

/** 駒の火力の表。装甲を引く前の平均と、命中、代金。1つの思考の間は使い回す */
export function damageTable(m, s, a, soeru = true) { // soeru=false は、刻印と装備の加算を足さない前の数え方(役職の見立ては、こちらで決めた境目を使う)
  const out = [];
  for (const w of bukiOf(m, s, a)) {
    const { hit, dmg } = naguru(m, s, a, w, soeru);
    out.push({ kind: 'atk', id: w.id, dmg, pierce: w.pierce ?? 0, hit, mp: 0, resist: 0, act: true, cd: 0, magic: false, range: w.kind === 'melee' || w.kind === 'magic' ? Math.max(1.5, w.range) : w.range, shock: false });
  }
  for (const id of a.spells ?? []) {
    const def = s.spells[id]; if (!def) continue;
    const w = spellWorth(m, def), sp = w.sp; if (w.dmg <= 0 || sp.interruptOnly || sp.reaction) continue;
    const range = sp.area ? (sp.range ?? 0) + (sp.area.onSelf && !sp.area.byRange ? sp.area.size : 0) : sp.range ?? 6;
    const e = /反響\(?1?\/?(\d)?/.exec(nfkc((def.keywords ?? []).join(' ')));
    let ue = 0; if (soeru) for (const e of a.effects) { const t = e.spellDamageBonus; if (t && !e.suspended && (!t.class || (def.classes ?? []).includes(t.class))) ue += t.amount ?? 0; } // 装備の「この系統の呪文の傷+」
    let nb = 0; if (soeru && !sp.area) try { nb = m.spellTarget.spellRangeBonus(s, a.id, def) || 0; } catch { /* 伸びない物として数える */ } if (nb > 0) ue += 3.5; // [久遠の狙撃]のように射程の伸びる物は、離れて撃つほど傷も増える(9マスほどで撃つと見る)
    let wd = w.dmg; /* katawari: 番を終えた敵とまだの敵で傷の違う呪文は、動く順から割合を出す(stepsWorth は半分ずつ足しているので2倍する) */
    if (Array.isArray(def.effect) && def.effect.some((e) => /\|(?:not-)?turnDone\b/.test(String(e.target)))) {
      const od = s.round?.order ?? [], ia = od.indexOf(a.id), H = od.filter((x) => s.actors[x] && isUp(s.actors[x]) && isHostile(a, s.actors[x]));
      if (ia >= 0 && H.length) { const q = H.filter((x) => od.indexOf(x) < ia).length / H.length, kai = (r) => 2 * stepsWorth(def.effect.filter((e) => r.test(String(e.target)))).dmg; wd = q * kai(/\|turnDone\b/) + (1 - q) * kai(/\|not-turnDone\b/) + stepsWorth(def.effect.filter((e) => !/\|(?:not-)?turnDone\b/.test(String(e.target)))).dmg; }
    }
    out.push({ kind: 'cast', id, dmg: wd + ue, pierce: w.pierce ?? 0, hit: 1, mp: sp.mp, resist: sp.resist, act: !sp.flash, cd: 0, magic: w.magic, range: Math.max(1.5, range + nb), shock: w.shock, echo: e ? Number(e[1] ?? 1) : 0 });
  }
  for (const f of a.effects) for (const c of f.activated ?? []) {
    if (!c || c.interrupt) continue;
    const w = c.attack ? a.weapons.find((x) => x.skill === c.attack.weaponSkill) : null;
    let dmg = 0, hit = 1, magic = false, reach = 0, pierce = c.attack?.pierce ?? 0;
    if (c.attack) { dmg = avgDice(c.attack.damageDice ?? w?.damageDice) + (w?.addsDamageBonus ? avgDice(a.damageBonus) : 0); hit = skillOf(m, s, a, c.attack.skill ?? c.attack.weaponSkill) / 100; }
    else { const x = stepsWorth(c.effect); dmg = x.dmg; magic = x.magic; reach = x.reach ?? 0; pierce = x.pierce; }
    if (dmg <= 0) continue;
    out.push({ kind: 'act', id: c.name, dmg, pierce, hit, mp: c.cost?.mp ?? 0, resist: 0, act: !!c.cost?.action, cd: c.cooldown ?? 0, magic, range: c.range ?? (reach || (w ? Math.max(1.5, w.range) : 10)), shock: /感電/.test(JSON.stringify(c)), once: !!c.usesPerCombat, needCharge: /withStatus/.test(JSON.stringify(c.effect ?? '')) });
  }
  // 立て直しの手(回復と障壁)。1回の量と代金だけを並べる
  const sup = []; for (const id of a.spells ?? []) { const def = s.spells[id]; if (!def) continue; const w = spellWorth(m, def), sp = w.sp, amt = w.heal + 0.7 * w.barrier; if (amt > 0 && !sp.interruptOnly && !sp.reaction) sup.push({ amt, mp: sp.mp, resist: Math.max(1, sp.resist), act: !sp.flash }); }
  out.sup = sup; out.rot = rotationKit(m, s, a, out);
  for (const o of out) { o.useKey = `起動:${o.id}`; o.cdKey = `起動CD:${o.id}`; }
  return out;
}

/** 表から、この先3ラウンドの平均の火力を見積もる(MPと術式抵抗の残り、再使用待ちを見る)。burst は次の1回の番の分。more と aim は武器攻撃に乗る上乗せ(ダメージと命中) */
export const est = { out: 0, burst: 0, sus: 0 };
/** 立て直しの力: 今のMPと抵抗で、この先3ラウンドに戻せる量(1ラウンドぶん) */
export function sustainOf(a, table, cap) {
  if (!table.sup?.length || a.castLockRounds > 0) return 0; const res = cap - a.resist.current; let b = 0;
  for (const o of table.sup) { const n = Math.min(3, o.mp > 0 ? Math.floor(a.mp.now / o.mp) : 3, Math.ceil(res / o.resist)); if (n > 0) b = Math.max(b, o.amt * n / 3 * (o.act ? 0.6 : 1)); }
  return b;
}
/** 長く回す時の組。opts: 行動権を使う攻撃(反響は重ねた形も)、adds: 行動権の要らない攻撃(割の良い2つ)、rec: MPと術式抵抗を戻す手(M と R は代金を引いた後の戻り) */
export function rotationKit(m, s, a, table) {
  const opts = [], adds = [], rec = [], worth = (o) => Math.max(0.25 * o.dmg, o.dmg - 1.5) * o.hit * o.n;
  for (const o of table) {
    if (o.once || o.needCharge) continue; const e = { dmg: o.n ? o.dmg / o.n : o.dmg, hit: o.hit, pierce: o.pierce, magic: o.magic, weapon: o.kind === 'atk' ? 1 : o.n ? 2 : 0, n: o.n ?? 1, mp: o.mp, res: o.resist, cd: o.cd ?? 0, range: o.range };
    (o.act ? opts : adds).push(e);
    if (o.act && o.echo) for (let n = 1, mp = o.mp, res = o.resist; n <= o.echo; n++) { mp += n + 1; res += n; opts.push({ ...e, n: e.n * (n + 1), mp, res }); }
  }
  for (const id of a.spells ?? []) {
    const def = s.spells[id]; if (!def) continue; const w = spellWorth(m, def), sp = w.sp; if (!(w.mp > 0 || w.resist > 0) || sp.interruptOnly || sp.reaction || sp.kind === 'single' && sp.side === 'hostile' || hasKw(def, '消尽')) continue;
    const M = w.mp - sp.mp, R = w.resist - sp.resist; if (M > 0 || R > 0) rec.push({ M, R, mp: sp.mp, res: sp.resist, act: !sp.flash });
  }
  // 与える量も代金も負けている物は外す
  const keep = opts.filter((o, i) => !opts.some((p, j) => j !== i && worth(p) >= worth(o) && p.mp <= o.mp && p.res <= o.res && p.cd <= o.cd && (worth(p) > worth(o) || p.mp < o.mp || p.res < o.res || p.cd < o.cd || j < i)));
  keep.sort((p, q) => worth(q) - worth(p)); adds.sort((p, q) => worth(q) - 0.25 * q.mp - 0.2 * q.res - (worth(p) - 0.25 * p.mp - 0.2 * p.res)); const L = keep.slice(0, 7), gain = (o) => worth(o) - 0.25 * o.mp - 0.2 * o.res, top = L.filter((o) => o.mp || o.res).sort((p, q) => gain(q) - gain(p))[0], K = { opts: L, adds: adds.slice(0, 2), rec };
  // 1ラウンドに使う量のめやす(燃料があと何ラウンドぶんかを数える)
  K.use = { mp: top?.mp ?? 0, res: top?.res ?? 0 }; for (const e of K.adds) { const f = 1 / (e.cd + 1); K.use.mp += f * e.mp; K.use.res += f * e.res; }
  // least: MPを戻す手の、一番安い代金。これを割ると、その戦いの間はもう回せない。dual: 抵抗を使わない攻撃だけでも戦える者(限界詠唱を回しに使える)
  K.least = Math.min(...rec.filter((q) => q.M > 0).map((q) => q.mp)); if (K.least === Infinity) K.least = 0; let quiet = 0, best = 0, more = 0, slow = 0; for (const o of L) { best = Math.max(best, worth(o)); if (!o.res) quiet = Math.max(quiet, worth(o)); } for (const e of K.adds) { const v = worth(e) / (e.cd + 1); more += v; if (!e.res) slow += v; } K.dual = best + more > 0 && quiet + slow >= 0.5 * (best + more); return K;
}
/** 残りの燃料の値打ち(0〜1.3)。MPと術式抵抗の空きが、あと何ラウンドぶんかで数える。少ない時ほど、1点の重みが大きい */
export const tankOf = (K, mp, room) => 0.8 * (1 - Math.exp(-Math.max(0, mp) / Math.max(2, K?.use?.mp ?? 2) / 2)) + 0.5 * (1 - Math.exp(-Math.max(0, room) / Math.max(1, K?.use?.res ?? 1) / 3));
const TURNS = 8, NONE = [];
/** 1つの組み合わせ(与える量 d、代金 m と r)を、戻す手を挟みながら T ラウンド続けた時の、与える量の合計 */
function sustain(d, m, r, free, mp, rs, rec, T, most) {
  const at = (y, M, R, act) => { let x = act ? T - y : T; if (x > most) x = most; if (m > 0) x = Math.min(x, (mp + M * y) / m); if (r > 0) x = Math.min(x, (rs + R * y) / r); if (x < 0) x = 0; return x * d + Math.max(0, (act ? T - y : T) - x) * free; };
  let best = at(0, 0, 0, false); if (d <= free) return best;
  for (const q of rec) {
    if (q.mp > mp || q.res > rs) continue; // 戻す手の代金も払えない所まで使い切ると、もう回せない
    const L = q.act ? [m + q.M > 0 ? (m * T - mp) / (m + q.M) : -1, r + q.R > 0 ? (r * T - rs) / (r + q.R) : -1] : [T], k = q.M * r - q.R * m; if (k) L.push((rs * m - mp * r) / k);
    for (const y of L) if (y > 0 && y <= T && mp + q.M * y >= -1e-9 && rs + q.R * y >= -1e-9) best = Math.max(best, at(y, q.M, q.R, q.act));
  }
  return best;
}
/** 長い回しの火力: MPと術式抵抗を戻しながら撃ち続けた時の、1ラウンドぶん。体力の多い対戦では、目先の火力(outputOf)よりこちらが勝ち目を決める */
export function rotationOf(a, table, armP, armM, cap, more = 0, aim = 0, more2 = more) { // more2: 連射の呪文に乗る上乗せ
  const K = table.rot; if (!K?.opts.length) return 0.4; const ken = a.actionRights >= 1 ? Math.floor(a.actionRights) : 1, lock = Math.min(TURNS, a.castLockRounds > 0 ? a.castLockRounds : 0), T = (TURNS - lock) * ken, rs = Math.max(0, a.limitCasting ? cap : cap - a.resist.current), mp = Math.max(0, a.mp.now), G = 2, rec = K.least > 0 && mp < K.least ? K.rec.filter((e) => !(e.M > 0) && e.mp <= mp) : K.rec; // MPを戻す手の代金も無い時は、もう戻せない
  const net = (o) => { const dm = o.weapon ? o.dmg + (o.weapon === 2 ? more2 : more) : o.dmg, ar = Math.max(0, (o.magic ? armM : armP) - o.pierce); return Math.max(0.25 * dm, dm - ar) * o.n * (o.weapon && aim ? Math.max(0.05, Math.min(0.95, o.hit + aim)) : o.hit); };
  let free = 0, best = 0, quiet = 0, slow = 0; for (const o of K.opts) if (!o.mp && !o.res && !o.cd) free = Math.max(free, net(o)); best = free * T; quiet = free * ken;
  // 術式抵抗を使わない攻撃だけの火力(限界詠唱で黙っている間に出せる分)
  for (const o of K.opts) if (!o.res) quiet = Math.max(quiet, sustain(net(o), o.mp, 0, free, mp, 0, NONE, TURNS * ken, o.cd ? Math.ceil(TURNS / (o.cd + 1)) : TURNS * ken) / TURNS); for (const e of K.adds) if (!e.res) slow += net(e) / (e.cd + 1) * Math.min(1, mp / Math.max(1, e.mp * TURNS / (e.cd + 1))); quiet += slow;
  for (const o of K.opts) {
    let d = net(o), m = o.mp, r = o.res; const most = o.cd ? Math.ceil((TURNS - lock) / (o.cd + 1)) : T; best = Math.max(best, sustain(d, m, r, free, mp, rs, rec, T, most));
    for (const e of K.adds) { const f = (e.cd ? 1 / (e.cd + 1) : 1) / ken; d += f * net(e); m += f * e.mp; r += f * e.res; best = Math.max(best, sustain(d, m, r, free, mp, rs, rec, T, most)); }
    // 黙っている間も攻められる者(遠近両対応)は、限界詠唱で抵抗を0に戻すのも回し方の1つ。黙ると何も残らない者は、数に入れない
    if (r > 0 && !lock && K.dual) best = Math.max(best, sustain(d, m, r, free, mp, rs + cap, rec, T - G * ken, most) + quiet * G);
  }
  return 0.4 + (best + quiet * lock) / TURNS;
}
export function outputOf(m, s, a, table, armP, armM, charge, cap = capOf(m, s, a), more = 0, aim = 0) {
  est.out = 0.4; est.burst = 0.4; if (!table.length) return 0.4;
  let mp = a.mp.now, res = cap - a.resist.current, total = 0; const lock = a.castLockRounds > 0 ? a.castLockRounds : 0, r0 = s.round.number, used = a.spellUses;
  for (let k = 0; k < 3; k++) {
    if (a.limitCasting && k === lock) res = cap; // 限界詠唱が明けると、抵抗は0に戻る
    for (let z = kenri(a); z > 0; z--) {
    let best = 0, bv = 0, bm = 0, br = 0;
    for (const o of table) {
      if (!o.act || o.mp > mp) continue;
      if (o.kind === 'cast' && (lock > k || res <= 0)) continue;
      if (used && o.kind === 'act') { if (o.once && used[o.useKey] > 0) continue; if (o.cd) { const cd = used[o.cdKey]; if (cd !== undefined && r0 + k <= cd + o.cd) continue; } }
      const w = o.kind === 'atk', dm = w ? o.dmg + more : o.dmg, ar = Math.max(0, (o.magic ? armM : armP) - o.pierce), net = Math.max(0.25 * dm, dm - ar); let one = net * (w && aim ? Math.max(0.05, Math.min(0.95, o.hit + aim)) : o.hit) + (o.shock && k === 0 ? Math.min(6, charge) : 0), cm = o.mp, cr = o.resist;
      if (o.needCharge && charge <= 0) one *= 0.3;
      if (o.echo && k < 2) { let n = 1; const hold = mp * (k ? 0.6 : 0.5) + o.mp; while (n < o.echo + 1 && cm + n + 1 <= hold && cr + n < res) { cm += n + 1; cr += n; n++; one += net; } }
      const v = one - 0.25 * cm - 0.2 * cr; if (v > bv) { bv = v; best = one; bm = cm; br = cr; }
    }
    if (bv > 0) { total += best; mp -= bm; res -= br; } else break;
    }
    for (const o of table) {
      if (o.act || o.mp > mp || o.kind === 'cast' && (lock > k || res <= 0)) continue;
      if (used && o.once && used[o.useKey] > 0) continue;
      if (o.cd) { const cd = used?.[o.cdKey]; if (cd !== undefined && r0 + k <= cd + o.cd || k > 0 && k % (o.cd + 1) !== 0) continue; }
      total += Math.max(0.25 * o.dmg, o.dmg - Math.max(0, (o.magic ? armM : armP) - o.pierce)) * o.hit; mp -= o.mp; res -= o.resist;
    }
    if (k === 0) est.burst = total + 0.3;
  }
  return est.out = total / 3 + 0.3;
}
export { walk };
