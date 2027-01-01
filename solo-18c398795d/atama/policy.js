// 早指し。先読みの後半で、敵も味方もこの考え方で素早く動かす。
// 手ごとの「打った直後に勝ち目がどれだけ動いたか」を覚え(gain)、試すほど見当が正しくなる。
import { specOf, avgDice, hasKw, naOf } from './spec.js';
import { spellWorth, stepsWorth, armorOf, skillOf, capOf, damageTable, tankOf, naguru, bukiOf } from './kit.js';
import { isUp, isHostile, dist, lifter, gapOf, onlyFoe, cools } from './engine.js';
import { abunai, ataru, tomaru, mitasu } from './yokoku.js';
import { kenzou, neuchi, kowasuTe, mato, ukai } from './kenzou.js';
const BA = new WeakMap();

const key2 = (c) => `${c.x},${c.y}`;
export class Policy {
  constructor(eng, moves, value, rng) { this.eng = eng; this.m = eng.m; this.moves = moves; this.value = value; this.rng = rng; moves.mutes = (s, A) => this.mutes(s, A); moves.drains = (s, A, def, hs) => this.drains(s, A, def, hs); moves.drainsBy = (s, A, c, hs) => this.drainsBy(s, A, c, hs); moves.deadly = (s, A) => this.deadly(s, A); moves.floods = (s, A, def, hs) => this.floods(s, A, def, hs); moves.neuchi = (s, A, hs) => neuchi(this.m, s, A, hs, (a) => this.table(s, a)); moves.mikomi = (s, A, c) => this.quick(s, A, s.actors[c.target ?? c.targets?.[0]] ?? null, c); this.gain = new Map(); this.temp = 0.12; moves.gainOf = (id) => { const r = this.gain.get(`c:${id}`); return r?.n ? r.t / r.n : 0; }; }
  reset() { this.gain.clear(); }

  // ---- 手の値打ちの見当(勝ち目の対数で数える。打つ人から見て良いほど大きい) ----
  g(key, prior) { const r = this.gain.get(key); return r ? (prior * 1.5 + r.t) / (1.5 + r.n) : prior; }
  learn(key, v) { const r = this.gain.get(key); if (r) { r.n++; r.t += v; if (r.n > 400) { r.n *= 0.5; r.t *= 0.5; } } else this.gain.set(key, { n: 1, t: v }); }
  /** 相手の体力と、溜まっている状態異常で分けた札。同じ手でも、倒し切れる時と溜まっている時は値打ちが違う */
  ctx(s, T) { if (!T) return ''; let c = 0; for (const e of T.effects) if (e.kind === 'status' && !e.suspended) c = Math.max(c, e.stacks ?? 1); const h = T.hp.now; return `|${h <= 5 ? 0 : h <= 10 ? 1 : h <= 18 ? 2 : h <= 35 ? 3 : h <= 60 ? 4 : 5}${c === 0 ? 0 : c < 3 ? 1 : 2}`; }

  /** 自分か味方に使う手の札。傷ついている味方がいる時と、いない時で値打ちが違う */
  own(s, A) { const f = this.fuel(s, A); let h = 1; for (const b of Object.values(s.actors)) if (b.side === A.side && isUp(b)) h = Math.min(h, b.hp.now / this.moves.topOf(b)); return (h < 0.7 ? '|傷' : '|満') + (f.low ? '枯' : ''); }
  /** その手の札に付ける、場面の印。相手に向けた手は相手の、ほかは味方の様子 */
  tag(s, A, T) { return T && T.side !== A.side ? this.ctx(s, T) : this.own(s, A); }

  /** 燃料の残り。MPと術式抵抗が、あと何ラウンドぶん撃てるかで数える。dual: 抵抗を使わない攻撃だけでも戦える者(限界詠唱を回しに使える) */
  fuel(s, A) {
    if (this.fA === A && this.fM === A.mp.now && this.fR === A.resist.current) return this.fF; const K = this.table(s, A).rot, u = K?.use ?? { mp: 0, res: 0 }, cap = capOf(this.m, s, A), f = { K, mp: Math.max(2, u.mp), res: Math.max(1, u.res), cap, top: this.moves.mpTop(s, A), least: K?.least ?? 0, dual: K?.dual ?? true };
    f.u = tankOf(K, A.mp.now, cap - A.resist.current); f.low = A.mp.now < 1.5 * f.mp || cap - A.resist.current <= 2 * f.res; this.fA = A; this.fM = A.mp.now; this.fR = A.resist.current; this.fF = f; return f;
  }
  /** 回せなくなる事の損。MPを戻す手の代金を割った時と、メイジが術式抵抗の上限に着いた時。どちらも、その戦いの間は取り返せない */
  cliff(s, A, mp, resist, w = null) {
    if (!(mp > 0) && !(resist > 0)) return 0; if (this.michiru(A)) return 0; const f = this.fuel(s, A), room = f.cap - A.resist.current, out = (m, r) => (f.least > 0 && m < f.least ? 1 : 0) + (!f.dual && r <= 0 ? 1 : 0);
    return -(f.dual ? 0.35 : 0.5) * Math.max(0, out(A.mp.now - mp + Math.max(0, w?.mp ?? 0), room - resist + Math.max(0, w?.resist ?? 0)) - out(A.mp.now, room));
  }
  /** 唱えると、MPを戻す手の代金も残らない呪文か。倒し切れる見込みがある時は別(当たった時の見込みが、相手の体力と障壁にほぼ届く) */
  drains(s, A, def, hs) {
    const w = spellWorth(this.m, def); return this.spent(s, A, w.sp.mp - Math.max(0, w.mp ?? 0), w.dmg, true, hs);
  }
  /** 装備の技の、同じ見分け */
  drainsBy(s, A, c, hs) {
    if (c.t !== 'act') return false; const f = this.actDef(s, A, c), mp = f?.cost?.mp ?? 0; if (!(mp > 0)) return false;
    const w = this.actWorth(f), wp = f.attack ? A.weapons.find((y) => y.skill === f.attack.weaponSkill) : null; return this.spent(s, A, mp - Math.max(0, w?.mp ?? 0), (f.attack ? avgDice(f.attack.damageDice ?? wp?.damageDice) || 0 : 0) + (w?.dmg ?? 0), !f.attack, hs);
  }
  /** 組んでいるPCが唱えると、術式抵抗が上限に着く呪文か。着くと何も唱えられず、限界詠唱で黙るしか無くなる。抵抗を下げる呪文を持つ者が、それを唱える分の空きを残すための物。
   *  遠近両対応の者と、下げる呪文を持たない者には掛けない。刹那は、抵抗をもう1つ余分に使う */
  floods(s, A, def, hs) {
    const f = this.fuel(s, A), w = spellWorth(this.m, def); if (f.dual || !(w.sp.resist > 0) || !f.K?.rec.some((q) => q.R > 0) || A.resist.current + w.sp.resist + (w.sp.flash ? 1 : 0) - Math.max(0, w.resist ?? 0) < f.cap) return false;
    if (w.dmg > 0) for (const h of hs) { const hp = h.hp.now + (h.barriers ?? []).reduce((t, b) => t + (Number(b.remaining) || 0), 0); if (1.15 * Math.max(0, w.dmg - armorOf(this.m, s, h, true)) >= hp) return false; }
    return true;
  }
  /** 一番上にある物で倒されそうか */
  deadly(s, A) { const top = s.stack.items[s.stack.items.length - 1], th = top ? this.threat(s, A, top) : null; if (!th) return false; let hp = A.hp.now; for (const b of A.barriers ?? []) hp += 0.7 * (Number(b.remaining) || 0); return th.dmg * 1.25 >= hp; }
  spent(s, A, mp, dmg, magic, hs) {
    if (this.michiru(A)) return false; const f = this.fuel(s, A); if (!(f.least > 0) || A.mp.now < f.least || A.mp.now - mp >= f.least) return false;
    if (dmg > 0) for (const h of hs) { const hp = h.hp.now + (h.barriers ?? []).reduce((t, b) => t + (Number(b.remaining) || 0), 0); if (1.15 * Math.max(0, dmg - armorOf(this.m, s, h, magic)) >= hp) return false; }
    return true;
  }
  /** もうすぐ体力が半分になって、燃料が満ちる者か。使い切ってよい */
  michiru(A) { return (mitasu(A, this.moves.tops?.[A.id])?.p ?? 0) > 0.3; }
  /** 手1つの、上の損 */
  cliffOf(s, A, c) { if (c.t === 'cast') { const def = s.spells[c.spellId]; if (!def || c.freeCast) return 0; const w = spellWorth(this.m, def); return this.cliff(s, A, w.sp.mp, w.sp.resist, w); } if (c.t === 'act') { const f = this.actDef(s, A, c); return f?.cost?.mp ? this.cliff(s, A, f.cost.mp, 0, this.actWorth(f)) : 0; } return 0; }
  priorOf(s, A, T, w, hit, mp, resist, act) {
    // 与える分は相手の残り体力との割合、使う分は小さく引く
    let v = 0;
    if (T && isHostile(A, T)) { const ar = Math.max(0, armorOf(this.m, s, T, w.magic) - (w.pierce ?? 0)); let d = Math.max(0.25 * w.dmg, w.dmg - ar) * hit; let c = 0; for (const e of T.effects) if (naOf(e.name) === '帯電') c = e.stacks ?? 1; if (w.shock) d += Math.min(6, c) * 0.8; v += 1.9 * Math.min(1.6, d / Math.max(3, T.hp.now)); if (d >= T.hp.now) v += 1.2; }
    v += 0.05 * w.val + 0.04 * w.barrier;
    if (w.heal) v += 0.05 * Math.min(w.heal, Math.max(0, this.moves.topOf(T ?? A) - (T ?? A).hp.now));
    if (mp || resist || w.mp || w.resist) {
      const f = this.fuel(s, A), other = T && T !== A && !isHostile(A, T), m1 = A.mp.now - mp, r1 = f.cap - A.resist.current - resist; // 味方に渡す分は、渡した先で数える
      const after = other ? tankOf(f.K, m1, r1) + (w.mp > 0 || w.resist > 0 ? this.gift(s, T, w) : 0) : tankOf(f.K, Math.min(f.top, m1 + Math.max(0, w.mp)), Math.min(f.cap, r1 + Math.max(0, w.resist)));
      const mt = mitasu(A, this.moves.tops?.[A.id]); v += Math.max(-0.4, after - f.u) * (mt && after < f.u ? 1 - 0.8 * mt.p : 1);
    }
    return v - (act ? 0.02 : 0);
  }

  /** 味方のMPと抵抗を戻す手の、受け取る者にとっての値打ち */
  gift(s, T, w) { const K = this.table(s, T).rot, cap = capOf(this.m, s, T), room = cap - T.resist.current, top = this.moves.mpTop(s, T); return tankOf(K, Math.min(top, T.mp.now + Math.max(0, w.mp)), Math.min(cap, room + Math.max(0, w.resist))) - tankOf(K, T.mp.now, room); }

  /** まだ試していない手の見当 */
  quick(s, A, T, c) {
    const m = this.m; if (c.kz) return this.kowasuTen(s, A, c); // 建造物を壊す手
    if (c.t === 'atk') { const w = A.weapons.find((x) => x.id === c.weaponId); if (!w || !T) return 0; const x = naguru(m, s, A, w); return this.priorOf(s, A, T, { dmg: x.dmg, val: 0, barrier: 0, mp: 0, resist: 0, heal: 0, magic: false }, x.hit, 0, 0, true); }
    if (c.t === 'cast') { const def = s.spells[c.spellId], w = spellWorth(m, def), k = Math.max(1, (c.targets ?? []).filter((id) => s.actors[id] && isHostile(A, s.actors[id])).length); return this.priorOf(s, A, T ?? null, w.sp.hurts && w.dmg ? { ...w, dmg: w.dmg * (0.6 + 0.4 * k) } : w, 1, w.sp.mp, w.sp.resist, !w.sp.flash); }
    const f = this.actDef(s, A, c); if (!f) return 0;
    if (f.attack) { const w = A.weapons.find((y) => y.skill === f.attack.weaponSkill); return this.priorOf(s, A, T, { dmg: avgDice(f.attack.damageDice ?? w?.damageDice) + this.hitWorth(f).dmg, val: this.hitWorth(f).val * skillOf(m, s, A, f.attack.skill ?? f.attack.weaponSkill) / 100, barrier: 0, mp: 0, resist: 0, heal: 0, magic: false, shock: true }, skillOf(m, s, A, f.attack.skill ?? f.attack.weaponSkill) / 100, f.cost?.mp ?? 0, 0, !!f.cost?.action); }
    return this.priorOf(s, A, T, this.actWorth(f), 1, f.cost?.mp ?? 0, 0, !!f.cost?.action);
  }

  /** 建造物を壊す手の見当: 壊した時の得のうち、この1回で進む分から、払う燃料を引く */
  kowasuTen(s, A, c) { const sp = c.t === 'cast' ? specOf(this.m, s.spells[c.spellId]) : null; return (c.kv ?? 0) + this.priorOf(s, A, null, { dmg: 0, val: 0, barrier: 0, mp: 0, resist: 0, heal: 0 }, 1, sp?.mp ?? 0, sp?.resist ?? 0, !sp?.flash); }

  foes(s, A) { const o = []; for (const b of Object.values(s.actors)) if (b.id !== A.id && isUp(b) && isHostile(A, b)) o.push(b); if (o.length > 1) { const k = onlyFoe(s, A); if (k) return o.filter((b) => b.id === k); } return o; }
  /** 狙う相手: 倒し切れそうな者、近い者、人が動かす駒を先に見る */
  focus(s, A, hs) {
    // 遠くまで届く者は、射程から出ている分だけを遠さの損に数える(近いだけの助っ人を狙い続けないため)
    let best = null, bv = -Infinity, R = 2; if (hs.length > 1) for (const y of this.table(s, A)) if (y.range > R && y.mp <= A.mp.now) R = y.range;
    const oa = hs.length > 1 ? this.moves.oaNear(s, A, hs) : [], hn = Math.max(4, A.hp.now); // 隣の敵に機会攻撃を撃たせてまで、遠い相手へ向かう損
    for (const h of hs) { const d = gapOf(A, h); let k = 0; if (oa.length && d > R + 0.05) for (const q of oa) if (q.h !== h) k += q.v; const v = -2.5 * k / hn - this.katasa(s, A, h, hs) - Math.max(0, d - Math.min(12, R)) * 0.35 - Math.max(0, d - 2) * 0.05 + (h.isPc || h.side === 'foe' ? 0.6 : 0) + (h.summoner ? -1 : 0); if (v > bv) { bv = v; best = h; } }
    return best;
  }

  /** 狙いを決める時の、倒しにくさの損。体力だけでなく、障壁と、装甲を引いた後の傷で、何発かかるかを見る。よく効く手を持つ相手は、その分だけ先に狙う */
  katasa(s, A, h, hs) {
    if (!this.moves.o?.nerai || hs.length < 2) return h.hp.now * 0.08;
    const m = this.m, net = (T, B) => { const p = armorOf(m, s, T, false), g = armorOf(m, s, T, true); let v = 1; for (const o of this.table(s, B)) if (o.act && o.mp <= Math.max(B.mp.now, 6)) { const n = o.hit * Math.max(0.25 * o.dmg, o.dmg - Math.max(0, (o.magic ? g : p) - (o.pierce ?? 0))) * (1 + 0.5 * (o.echo ?? 0)); if (n > v) v = n; } return v; };
    let bar = 0; for (const b of h.barriers ?? []) bar += Number(b.remaining) || 0; return 0.5 * Math.min(9, (h.hp.now + bar) / net(h, A)) - 0.08 * Math.min(15, net(A, h));
  }

  table(s, A) { return this.value.table(s, A); }

  /** 早指しの1手 */
  pick(s, d) {
    const A = s.actors[d.actorId];
    switch (d.kind) {
      case 'turn': return this.turn(s, A);
      case 'window': return this.window(s, A);
      case 'opportunity': { const L = this.moves.utsu(s, A, d); return L[L.length - 1]; }
      case 'chain': return { key: 'chain:yes', t: 'chain', a: A.id, yes: true };
      case 'reel': return { key: 'reel:no', t: 'reelNo', a: A.id, spellId: d.offer.spellId };
      case 'delayShot': return { key: 'ds:yes', t: 'delayShot', a: A.id, yes: true };
      case 'delayWindow': return { key: 'dw:no', t: 'delayGo', a: A.id, yes: false };
      case 'pre': return { key: 'pre:no', t: 'pre', a: A.id };
      case 'choice': return { key: 'ch:auto', t: 'choice', a: A.id, auto: true };
      default: return null;
    }
  }

  turn(s, A, avoid = null) {
    const end = { key: 'end', t: 'end', a: A.id }, hs = this.foes(s, A);
    if (!hs.length) return end;
    const m = this.m, T = this.focus(s, A, hs), noHarm = this.moves.noHarm(s, A), D = gapOf(A, T), cx = this.ctx(s, T), ox = this.own(s, A), opts = [];
    const down = this.moves.fallen(s, A)[0], lift = down && !A.casting ? lifter(s, A) : null; // 倒れた味方は、何よりも先に起こす
    if (lift && !avoid?.has(`c:${lift.id}`)) {
      if (m.spell.castBlocker(s, A.id, lift.id, {}) === null) { const c = this.aim(s, A, lift, specOf(m, lift), hs, T, true); if (c?.targets?.length) return c; }
      const R = specOf(m, lift).range ?? 1, left = A.economy.movedThisTurn ? 0 : m.flow.remainingMove(s, A.id); if (left >= 1) { const c = gapOf(A, down) <= R + 0.05 ? this.toSee(s, A, down, left) : this.approach(s, A, down, R, left); if (c) return c; }
    }
    const seen = m.board.canSee(s, A.id, T.id), dazed = A.effects.some((e) => naOf(e.name) === '朦朧' && !e.suspended); // [朦朧]の間は、動くか行動するかのどちらか一方だけ
    const canMove = !A.casting && (A.economy.movedThisTurn || dazed && A.economy.actedThisTurn ? 0 : m.flow.remainingMove(s, A.id)), act = A.economy.actionRight === 'ready' && !(dazed && A.economy.movedThisTurn);
    const jit = () => -Math.log(1e-9 - Math.log(this.rng.next() + 1e-12)) * this.temp;
    // 武器
    if (act && seen && !A.casting && !noHarm) for (const w of bukiOf(m, s, A)) {
      if (tomaru(A, w)) continue;
      const r = w.kind === 'melee' || w.kind === 'magic' ? Math.max(1.5, w.range) : w.range, x = naguru(m, s, A, w);
      const key = `atk:${w.id}:${T.id}`; opts.push({ v: this.g(key + cx, this.priorOf(s, A, T, { dmg: x.dmg, val: 0, barrier: 0, mp: 0, resist: 0, heal: 0, magic: false }, x.hit, 0, 0, true)) + jit(), r, key, make: () => ({ key, t: 'atk', a: A.id, weaponId: w.id, target: T.id }) });
    }
    // 技
    if (!A.casting) for (const c of this.moves.activates(s, A, hs)) {
      if (avoid?.has(c.key) || this.moves.keeps(A) && this.drainsBy(s, A, c, hs) || this.moves.spares(s, c) && this.moves.farFrom(s, A, hs) || dazed && A.economy.movedThisTurn && this.moves.usesAction(s, A, c)) continue;
      const f = this.actDef(s, A, c); if (!f || noHarm && (f.attack || /"damage"/.test(f._j ??= JSON.stringify(f.effect ?? '')))) continue;
      const tg = c.targets?.length ? s.actors[c.targets[0]] : null, w = f.attack ? { dmg: avgDice(f.attack.damageDice ?? A.weapons.find((y) => y.skill === f.attack.weaponSkill)?.damageDice) + this.hitWorth(f).dmg, val: this.hitWorth(f).val * skillOf(m, s, A, f.attack.skill ?? f.attack.weaponSkill) / 100, barrier: 0, mp: 0, resist: 0, heal: 0, magic: false, shock: /感電/.test(JSON.stringify(f.attack.damageSub ?? '')) } : this.actWorth(f);
      opts.push({ v: this.g(c.key + this.tag(s, A, tg), this.priorOf(s, A, tg ?? T, w, f.attack ? skillOf(m, s, A, f.attack.skill ?? f.attack.weaponSkill) / 100 : 1, f.cost?.mp ?? 0, 0, !!f.cost?.action)) + this.cliff(s, A, f.cost?.mp ?? 0, 0, this.actWorth(f)) + jit(), r: Infinity, key: c.key, make: () => c });
    }
    // 呪文
    const room = capOf(m, s, A) - A.resist.current, G = this.moves.reserve(s, A);
    if (A.castLockRounds <= 0 && !A.casting) for (const id of A.spells ?? []) {
      const def = s.spells[id]; if (!def) continue;
      const w = spellWorth(m, def), sp = w.sp; if (room <= 0 && sp.resist > 0) continue; if (G && !this.moves.leaves(A, def, sp, G) || sp.mp > 0 && this.moves.keeps(A) && this.drains(s, A, def, hs) || this.moves.kumi(A) && this.moves.o?.loopP && this.floods(s, A, def, hs)) continue;
      if (sp.interruptOnly || sp.reaction || sp.counter || sp.allEngraving || sp.carries || sp.mp > A.mp.now || !act && !sp.flash && !sp.echo || noHarm && sp.harmful) continue;
      const foe = sp.side === 'hostile' || sp.side !== 'ally' && (w.dmg > 0 || sp.hurts); if (foe && !seen && sp.kind === 'single') continue; const own = !foe, tg = foe ? T : null, key = `c:${id}`;
      const r = !foe ? Infinity : sp.area ? (sp.range ?? 0) + (sp.area.onSelf && !sp.area.byRange ? sp.area.size : 0) + (sp.area.onSelf ? 0 : 0.5) : sp.range ?? 6;
      opts.push({ v: this.g(key + (tg ? cx : ox), this.priorOf(s, A, tg, w, 1, sp.mp, sp.resist, !sp.flash)) + this.cliff(s, A, sp.mp, sp.resist, w) + jit(), r, key, id, make: () => this.aim(s, A, def, sp, hs, T, own) });
    }
    // 建造物を壊す手。相手を攻撃する手と同じ物差しで比べる
    if (kenzou(s)) { const W = this.moves.neuchi(s, A, hs)[0]; if (W) for (const o of kowasuTe(this.moves, s, A, W.z, { calm: noHarm, far: canMove >= 1 }).slice(0, 2)) { const c = { ...o.c, kv: W.v * o.r, kw: W.v }; opts.push({ v: this.kowasuTen(s, A, c) + jit(), r: Infinity, key: c.key, kz: o.range ? { T: mato(W.z, A.pos), r: o.range } : null, make: () => c }); } }
    // 術式抵抗が詰まっている時の限界詠唱は、ほかに撃てる物が無い時だけ
    opts.sort((a, b) => b.v - a.v);
    let far = null;
    for (const o of opts) {
      if (o.v < 0.004) break;
      if (o.id && m.spell.castBlocker(s, A.id, o.id, {}) !== null) continue; // 唱えられるかの検査は重いので、点の高い順に、要る分だけ調べる
      if (o.r !== Infinity && D > o.r + 0.05) { if (!far && canMove >= 1 && D > 1.5) { far = o; const c = this.approach(s, A, T, o.r, canMove); if (c && !(c.hurt && this.son(s, A, o, c.hurt, opts, D, avoid))) return c; } continue; }
      if (avoid?.has(o.key)) continue;
      if (o.kz) { const c = this.approach(s, A, o.kz.T, o.kz.r, canMove); if (c) return c; continue; } // 建造物に届く所へ寄る
      const c = o.make(); if (c && !avoid?.has(c.key)) return c;
    }
    // 打つ手が無い: 詰めるか、離れるか、終える
    if (canMove >= 1) {
      const t = this.table(s, A); let r = 1.5, bv = 0; for (const y of t) { const v = y.dmg * y.hit; if (v > bv) { bv = v; r = y.range; } }
      if (D > r + 0.05) { const c = this.approach(s, A, T, r, canMove); if (c && !c.hurt) return c; }
      else if (r >= 4 && this.rng.next() < 0.6) { const c = this.retreat(s, A, T, r, canMove); if (c) return c; }
    }
    return this.nigeru(s, A, T, avoid) ?? this.limit(s, A) ?? end;
  }
  /** 機会攻撃を受けてまで寄るより、ここで打てる手の方が良いか */
  son(s, A, o, hurt, opts, D, avoid) { const v = o.v - (this.moves.o?.oaG ?? 1.3) * hurt / Math.max(4, A.hp.now); return v < 0.004 || opts.some((x) => x !== o && x.v > v && (x.r === Infinity || D <= x.r + 0.05) && !avoid?.has(x.key)); }
  /** 番を終える前に、予告された大技の範囲から出る。出られない時は、そのまま */
  nigeru(s, A, T, avoid) {
    const X = abunai(s, A); if (!X || A.casting || !ataru(X, A.pos)) return null; const left = this.m.flow.remainingMove(s, A.id); if (left < 1) return null; const cs = [], lim = Math.ceil(left), D = gapOf(A, T);
    for (let dx = -lim; dx <= lim; dx++) for (let dy = -lim; dy <= lim; dy++) { const l = Math.hypot(dx, dy); if (l === 0 || l > left + 1e-9) continue; const c = { x: A.pos.x + dx, y: A.pos.y + dy }; if (!ataru(X, c) && !avoid?.has(`mv:${key2(c)}`)) cs.push({ x: c.x, y: c.y, q: l + 0.3 * Math.abs(gapOf(A, T, c) - D) + 0.05 * this.rng.next() }); }
    cs.sort((a, b) => a.q - b.q); return this.goTo(s, A, cs.slice(0, 8).map((c) => ({ x: c.x, y: c.y })));
  }
  /** 術式抵抗が上限に達していて、魔力が残っている時は、番の終わりに限界詠唱を宣言する(行動権は要らない) */
  /** 限界詠唱をしてはいけない者か。黙っている間は何もできず、待てば自分で抵抗が下がる者(呪文だけで戦い、灯の杖のような物を持つ者) */
  mutes(s, A) { if (!cools(A)) return false; const K = this.table(s, A).rot; return !(K?.opts.length && K.dual); }
  limit(s, A) { return A.spells?.length && !this.mutes(s, A) && A.mp.now >= 3 && !(A.castLockRounds > 0) && !A.limitCasting && !A.casting && A.resist.current >= capOf(this.m, s, A) ? { key: 'limit', t: 'limit', a: A.id } : null; }
  actDef(s, A, c) { const f = A.effects.find((x) => x.id === A.equipment?.find((e) => e.item.id === c.itemId)?.effectIds?.[c.eff ?? 0]); return f?.activated?.[c.index ?? 0] ?? null; }
  /** 攻撃の技が当たった時に付く物の値打ち */
  hitWorth(f) { return f._h ??= stepsWorth(f.attack.onHit); }
  actWorth(f) { return f._w ??= stepsWorth(f.effect); }

  /** 呪文を1つの狙い方に決める。own: 味方か自分に使う物 */
  aim(s, A, def, sp, hs, T, own = false) {
    const base = { key: `c:${def.id}`, t: 'cast', a: A.id, spellId: def.id }, plain = !sp.modes.length && !sp.cellsPick && !sp.needsCell && !sp.weaponTarget && !sp.attackTarget && !sp.stackPick && !sp.shed && !sp.usesX && !sp.allocationTotal && sp.count <= 1;
    if (plain && (sp.kind === 'self' || sp.kind === 'none')) return { ...base, targets: [] };
    // 「[燃焼]を持つ者だけ」のように、対象に条件のある呪文がある。狙う相手が合わなければ、合う相手を探す
    if (plain && sp.kind === 'single' && !own && this.m.spellTarget.targetProblem(s, A.id, T.id, { kind: 'single', count: sp.count, side: sp.side, excludeSelf: sp.excludeSelf, rangeCells: sp.range }, def) === null) return { ...base, targets: [T.id] };
    const out = []; this.moves.shapes(s, A, def, sp, hs, {}, out, 'turn');
    if (!out.length) return null;
    if (own) { // 味方に使う物は、一番減っている者へ(人が動かす駒を少し先に)
      let best = null, bv = -Infinity;
      for (const c of out) { const b = s.actors[c.targets?.[0] ?? c.modeTargets?.[c.modes?.[0]]?.[0]] ?? null; if (b && isHostile(A, b)) continue; const v = b ? (this.moves.topOf(b) - b.hp.now) / this.moves.topOf(b) + (b.isPc || b.side === 'foe' ? 0.1 : 0) + 0.15 * this.rng.next() : 0.05 * this.rng.next(); if (v > bv) { bv = v; best = c; } }
      return best && { ...best, key: base.key };
    }
    return { ...(out.find((c) => (c.targets ?? []).includes(T.id)) ?? out[0]), key: base.key };
  }

  // ---- 動き ----
  free(s, c, self = null) { return c.x >= 0 && c.y >= 0 && c.x < s.board.cols && c.y < s.board.rows && this.m.board.occupantsAt(s, c).every((o) => (o.id ?? o) === self); }
  goTo(s, A, cells) {
    let w = null; // 良い順に見て、機会攻撃を受けない所があればそこ。無ければ、傷の見込みが一番小さい所
    for (const c of cells) { if (!this.free(s, c, A.id)) continue; const e = this.m.flow.evaluateMove(s, A.id, c, false); if (!e.ok) continue; const opp = e.opportunity?.length ?? 0, hurt = opp ? this.moves.oaSum(s, A, e.opportunity) : 0; if (!w || hurt < w.hurt - 0.01) w = { key: `mv:${key2(c)}`, t: 'move', a: A.id, to: c, opp, hurt }; if (!opp) break; }
    return w;
  }
  /** 道が塞がれている時の寄り方。まっすぐの遠さの代わりに、歩いて回る道の遠さで選ぶ。1つも道が無い時は null */
  mawaru(s, A, T, r, left, G) {
    const W = s.board.cols, X = abunai(s, A), g0 = G[A.pos.y * W + A.pos.x], oa = this.moves.oaNear(s, A), oq = (this.moves.o?.oaC ?? 8) / Math.max(4, A.hp.now); let b = null, bh = 0, bv = Math.min(g0, 1e6) - 0.4; if (g0 === Infinity) return null;
    for (const c of this.m.flow.reachableCells(s, A.id, false)) { if (Math.hypot(c.x - A.pos.x, c.y - A.pos.y) > left + 1e-9 || X && ataru(X, c)) continue; const d = gapOf(A, T, c); if (d < 0.9) continue; let oh = 0; for (const q of oa) if (gapOf(A, q.h, c) > q.r) oh += q.v; const v = oq * oh + (d <= r + 0.05 ? -9 + 0.25 * (r - d) + 0.02 * dist(c, A.pos) : G[c.y * W + c.x] + 0.02 * dist(c, A.pos) + 0.03 * this.rng.next()); if (v < bv) { bv = v; b = c; bh = oh; } }
    return b && { key: `mv:${key2(b)}`, t: 'move', a: A.id, to: { x: b.x, y: b.y }, opp: bh > 0 ? 1 : 0, hurt: bh };
  }
  approach(s, A, T, r, left) {
    const G = s.placed?.length && kenzou(s) ? ukai(s, A, T) : null; if (G && (r <= 2.5 || G[A.pos.y * s.board.cols + A.pos.x] !== Infinity)) return this.mawaru(s, A, T, r, left, G); // 道が1つも無くても、離れて打てる手なら、壁ごしに届く所まで寄る
    const X = abunai(s, A), D = gapOf(A, T), D0 = Math.max(0.1, dist(A.pos, T.pos)), need = Math.max(0, D - r), L = Math.min(left, need + 0.2 < left ? need + 0.6 : left), ux = (T.pos.x - A.pos.x) / D0, uy = (T.pos.y - A.pos.y) / D0, cs = [], seen = new Set();
    const lim = Math.ceil(left);
    for (let dx = -lim; dx <= lim; dx++) for (let dy = -lim; dy <= lim; dy++) {
      const l = Math.hypot(dx, dy); if (l === 0 || l > left + 1e-9) continue; const along = dx * ux + dy * uy; if (along <= 0.3) continue;
      const c = { x: A.pos.x + dx, y: A.pos.y + dy }, d = gapOf(A, T, c), k = key2(c); if (d < 0.9 || seen.has(k)) continue; seen.add(k); if (X && ataru(X, c)) continue; // 予告された範囲へは寄らない
      cs.push({ x: c.x, y: c.y, q: (d <= r + 0.05 ? 0 : 5 + d - r) + (d <= r + 0.05 ? 0.25 * (r - d) : 0) + 0.02 * l + 0.03 * this.rng.next() });
    }
    void L; cs.sort((a, b) => a.q - b.q); const top = cs.slice(0, 5), todoku = top.filter((c) => c.q < 5), best = this.goTo(s, A, (todoku.length ? todoku : top).map((c) => ({ x: c.x, y: c.y }))); // 届く所があれば、その中だけで選ぶ
    if (!best) return null; const nd = gapOf(A, T, best.to); return nd < D - 0.4 || D > r + 0.05 && nd <= r + 0.05 ? best : null; // 少ししか近づかなくても、届くようになるなら寄る
  }
  /** 届く距離なのに物陰で見えない時、一番近い見える所へ動く */
  toSee(s, A, T, left) {
    if (this.moves.seesFrom(s, A, A.pos, T)) return null; const cs = [], lim = Math.ceil(left);
    for (let dx = -lim; dx <= lim; dx++) for (let dy = -lim; dy <= lim; dy++) { const l = Math.hypot(dx, dy); if (l === 0 || l > left + 1e-9) continue; const c = { x: A.pos.x + dx, y: A.pos.y + dy }; if (this.free(s, c, A.id) && this.moves.seesFrom(s, A, c, T)) cs.push({ x: c.x, y: c.y, q: l + 0.03 * this.rng.next() }); }
    cs.sort((a, b) => a.q - b.q); return this.goTo(s, A, cs.slice(0, 6).map((c) => ({ x: c.x, y: c.y })));
  }
  retreat(s, A, T, r, left) {
    const tr = this.moves.reachOf(s, T), D = gapOf(A, T); if (D > tr + 3.5) return null; const cs = [], lim = Math.ceil(left);
    for (let dx = -lim; dx <= lim; dx++) for (let dy = -lim; dy <= lim; dy++) { const l = Math.hypot(dx, dy); if (l === 0 || l > left + 1e-9) continue; const c = { x: A.pos.x + dx, y: A.pos.y + dy }, d = gapOf(A, T, c); if (d > D + 0.5 && d <= r + 0.05) cs.push({ x: c.x, y: c.y, q: -d + 0.05 * this.rng.next() }); }
    cs.sort((a, b) => a.q - b.q); const c = this.goTo(s, A, cs.slice(0, 4).map((c) => ({ x: c.x, y: c.y }))); return c && !c.opp ? c : null;
  }

  // ---- 割り込み ----
  /** 今、一番上にある物から受ける見込み */
  threat(s, A, top) {
    const m = this.m, O = s.actors[top.ownerId]; if (!O || !isHostile(A, O)) return null;
    let chg = 0; for (const e of A.effects) if (naOf(e.name) === '帯電' && !e.suspended) chg = e.stacks ?? 1;
    if (top.kind === 'attack') {
      if (top.attack.targetId !== A.id) return null;
      const w = O.weapons.find((x) => x.id === top.attack.weaponId), dmg = avgDice(top.attack.damageDice) + (w?.addsDamageBonus ? avgDice(O.damageBonus) : 0) + 1, hit = skillOf(m, s, O, top.attack.skill) / 100;
      return { dmg: Math.max(1, dmg - armorOf(m, s, A, false) + (top.attack.pierce ?? 0)) + chg * 0.4, hit, attack: true };
    }
    if (top.kind === 'spell' && top.spellId && !top.secret) {
      if (!(top.targets ?? []).includes(A.id)) return null;
      const w = spellWorth(m, s.spells[top.spellId]); return { dmg: Math.max(w.dmg ? 1 : 0, w.dmg - armorOf(m, s, A, true)) + (w.shock ? chg : 0) + 0.5 * Math.max(0, w.val), hit: 1, attack: false };
    }
    return { dmg: 2, hit: 0.7, attack: false };
  }
  window(s, A) {
    const pass = { key: 'pass', t: 'pass', a: A.id }, m = this.m, top = s.stack.items[s.stack.items.length - 1];
    if (!top) return pass;
    const th = this.threat(s, A, top); if (!th || th.dmg <= 0) return this.deny(s, A, top) ?? pass;
    if (m.shield.shieldsOf(A).length && m.shield.shieldBlocker(s, A, top) === null) return { key: 'shield', t: 'shield', a: A.id };
    if (top.kind === 'attack' && m.attackDodge.canDeclareMartialDefense(s, A, top).ok && !top.martialDefense) return { key: 'martial', t: 'martial', a: A.id };
    const hp = Math.max(1, A.hp.now + 0.7 * (A.barriers ?? []).reduce((t, b) => t + (Number(b.remaining) || 0), 0)), loss = th.hit * th.dmg, lethal = th.dmg * 1.25 >= hp, lossV = lethal ? th.hit * 1.3 : loss / hp;
    const dz = m.attackDodge.canDeclareDodge(s, A, top);
    if (dz.ok) {
      const O = s.actors[top.ownerId], p = Math.min(0.8, (m.hitMod.dodgeChanceOf?.(s, A.id, { attackerId: O.id, skill: top.attack?.skill, kind: top.attack?.kind }) ?? skillOf(m, s, A, '回避')) / 100);
      const cost = dz.free ? 0 : this.actionWorth(s, A, O);
      if (p * lossV > cost * (0.8 + 0.4 * this.rng.next())) return { key: 'dodge', t: 'dodge', a: A.id, free: dz.free === true && dz.lasting !== true };
    }
    // 瞬唱: 倒されそうな時か、ときどき
    if (A.castLockRounds <= 0 && A.mp.now > 0 && (lethal || this.rng.next() < 0.3)) for (const id of A.spells ?? []) {
      const def = s.spells[id]; if (!def) continue; const w = spellWorth(m, def), sp = w.sp; if (!(sp.quick || sp.responds || sp.counter) || sp.mp > A.mp.now || sp.reaction) continue; const ka = this.kara(s, A, def, top); if (ka && (ka > 1 || this.rng.next() < 0.7)) continue;
      const out = []; const x = sp.responds ? { respondTo: top.id } : sp.counter ? { asCounterOf: top.id } : {}; if (m.spell.castBlocker(s, A.id, id, x) !== null) continue;
      this.moves.shapes(s, A, def, sp, this.foes(s, A), sp.responds ? { respond: true } : sp.counter ? { counter: true } : {}, out, 'window'); const c = out.find((y) => (y.targets ?? []).includes(A.id)) ?? out[0]; if (c) return c;
    }
    return pass;
  }
  /** 足元に場を置くだけの割り込み(《錨を下ろせ》)の空振り。2=もうその場に立っていて、近くから殴られたのでもない(何も起きない) 1=遠くから狙われただけ 0=空振りでない */
  kara(s, A, def, top) {
    let z = BA.get(def); if (z === undefined) { const l = def.effect ?? [], own = l.find((e) => e.type === 'placeZone' && e.atActors === 'caster'); z = own && l.every((e) => e === own || e.type === 'condition' || e.type === 'effect' && !e.modifiers && (e.keywords ?? []).length && e.keywords.every((k) => /^免除:強制移動/.test(k))) ? own.name : null; BA.set(def, z); }
    if (!z || top.kind === 'attack' && (top.attack?.kind ?? 'melee') === 'melee') return 0; return (s.placed ?? []).some((q) => q.name === z && q.cells?.some((c) => c.x === A.pos.x && c.y === A.pos.y)) ? 2 : 1;
  }
  /** 自分を狙っていない敵の呪文(味方への攻撃、強化、回復)を相殺する手。止める値打ちが代金より大きい時だけ */
  deny(s, A, top) {
    const m = this.m, O = s.actors[top.ownerId], def = top.kind === 'spell' && !top.secret ? s.spells[top.spellId] : null; if (!def || !O || !isHostile(A, O) || A.castLockRounds > 0) return null;
    let w = null; for (const id of A.spells ?? []) {
      const c = s.spells[id]; if (!c) continue; const sp = specOf(m, c); if (!sp.counter || sp.mp > A.mp.now) continue;
      if (!w) { w = spellWorth(m, def); const T = (top.targets ?? []).map((x) => s.actors[x]).find((b) => b && isHostile(O, b)) ?? null; w = { gain: this.priorOf(s, O, T ?? O, w, 1, 0, 0, false) }; }
      if (w.gain < 0.05 + 0.012 * sp.mp + 0.015 * sp.resist || this.rng.next() < 0.35) return null;
      if (m.spell.castBlocker(s, A.id, id, { asCounterOf: top.id }) !== null) continue;
      const out = []; this.moves.shapes(s, A, c, sp, this.foes(s, A), { counter: true }, out, 'window'); if (out[0]) return out[0];
    }
    return null;
  }
  /** 自分の次の行動1回の値打ち(相手の体力に対する割合) */
  actionWorth(s, A, O) { let b = 0; const ar = armorOf(this.m, s, O, false), am = armorOf(this.m, s, O, true); for (const y of this.table(s, A)) if (y.act && y.mp <= A.mp.now) b = Math.max(b, Math.max(0.25 * y.dmg, y.dmg - (y.magic ? am : ar)) * y.hit); return b / Math.max(4, O.hp.now); }
}
export { specOf, hasKw, damageTable };
