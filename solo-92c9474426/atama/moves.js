// 取れる手の列挙。盤を見て「試す値打ちのある手」を並べる。通るかどうかの最後の判定はエンジンがする。
// 手は {key, t, ...} の形の素の物で、toIntents で本物の intent に直す(@top は、その時スタックの一番上にある物)。
import { isUp, isHostile, isMain, dist, raises, lifter, gapOf, guards, matsuKa } from './engine.js';
import { specOf, inArea, avgDice, rangeOf, FAR } from './spec.js';
import { spellWorth, skillOf, armorOf, stepsWorth, naguru, bukiOf } from './kit.js';
import { Ushiro } from './ushiro.js';
import { yokoku, abunai, ataru, tomaru, tsutau, kuiOf, kuiCells, hikuMizu, mizuTen } from './yokoku.js';
import { kenzou, kowasuTe, mato, tooreru } from './kenzou.js';
import { masuErabi, kumiErabi, mannaka, mazeTen, kabeSaki, jibunNi } from './okiba.js';

/** 人が動かさない味方(カインのような連れ)か */
const tsure = (a) => a.side === 'pc' && !a.isPc;
/** 自分に戻るMPと、下がる術式抵抗 */
/** 自分に付ける物が1つだけの呪文で、それがもう付いていて、期限が無い(戦闘の終わりまで続く)か */
const fueNai = (A, d) => { const e = Array.isArray(d.effect) && d.effect.length === 1 ? d.effect[0] : null; if (!e || e.type !== 'status' && !(e.type === 'effect' && e.unique) || e.target !== 'caster' && e.target !== 'self') return false; const n = String(e.id ?? e.name ?? '').replace(/^\[|\]$/g, ''); return !!n && A.effects.some((x) => !x.suspended && String(x.name).replace(/^\[|\]$/g, '') === n && !['rounds', 'thisTurn', 'thisRound', 'untilOwnNextTurnStart', 'untilOwnNextTurnEnd'].includes(x.duration?.type ?? x.duration)); };
const refills = new WeakMap(), refill = (d) => { let v = refills.get(d); if (!v) { v = [0, 0]; for (const e of Array.isArray(d.effect) ? d.effect : []) if (e.target === 'self' || e.target === 'caster') { if (e.type === 'mp') v[0] += Math.max(0, +e.delta || 0); else if (e.type === 'resist') v[1] += Math.max(0, -e.delta || 0); } refills.set(d, v); } return v; };
/** 味方をこのラウンドの間だけ守る呪文(《肉体防護》のように、受けるダメージを軽くするだけの物)か */
const wards = (d) => !!d?.effect?.length && d.effect.every((e) => e.type === 'effect' && e.halveSingleTargetDamage && /^this/.test(String(e.duration)) || e.type === 'barrier' && e.target === 'target' && Number(e.duration) <= 3); // 短い障壁(《一夜城》など)も、害が届く時まで取っておく
/** 積まれた物が、自分のターンを先に行う呪文(《先回り》など)か */
const sente = (s, id) => { const x = s.stack.items.find((q) => q.id === id), d = x?.spellId ? s.spells[x.spellId] : null; return !!d && Array.isArray(d.effect) && d.effect.some((e) => e.type === 'takeTurnNow'); };
/** 出目を先に振って見せるだけの呪文か。その出目を使う手をこの頭脳は持たないので、唱えても無駄になる */
const deme = (d) => Array.isArray(d.effect) && d.effect.length > 0 && d.effect.every((e) => e.type === 'promptRoll');
const cellKey = (c) => `${c.x},${c.y}`;
const topOf = (s) => s.stack.items[s.stack.items.length - 1] ?? null;
const around = (a) => ({ x: a.pos.x, y: a.pos.y });

// 武器が近接で当たった時に付く物の値打ち(1度だけ読む)
const onHits = new WeakMap(), onHitOf = (w) => { const L = w.unique?.onMeleeHit; if (!L) return 0; let v = onHits.get(L); if (v === undefined) { const x = stepsWorth(L); onHits.set(L, v = Math.max(0, x.dmg + x.val)); } return v; };
// 殴られた時に、殴った者へやり返す働きか(1度だけ読む)
const toges = new WeakMap(), toge = (B) => B.effects.some((e) => !e.suspended && (e.triggers ?? []).some((t) => { let v = toges.get(t); if (v === undefined) toges.set(t, v = /attack|damage|hit/i.test(String(t.event ?? t.on ?? '')) && /"target":"(attacker|source|trigger_source)/.test(JSON.stringify(t))); return v; }));

/** 体の大きさ(1辺のマス数) */
export const bodyOf = (a) => ({ small: 1, medium: 1, large: 2, huge: 3, gargantuan: 4 })[a.size] ?? 1;

export class Moves {
  constructor(eng) { this.eng = eng; this.m = eng.m; this.never = new Set(); this.ushi = new Ushiro(this); }

  hostiles(s, A) { const o = []; for (const b of Object.values(s.actors)) if (b.id !== A.id && isUp(b) && isHostile(A, b) && !b.noTurnTarget) o.push(b); return o; }
  allies(s, A) { const o = []; for (const b of Object.values(s.actors)) if (isUp(b) && b.side === A.side) o.push(b); return o; }

  /** 倒れていて、起こす呪文を待っている味方 */
  fallen(s, A) { const o = []; for (const b of Object.values(s.actors)) if (b.incapacitated && b.side === A.side && b.id !== A.id && !b.dead && b.onField && !b.isolated && !b.banished && isMain(b)) o.push(b); return o; }

  /** その者は、このラウンドに敵対者を害する手を出せない約束か(〈先に撃て〉) */
  noHarm(s, A) {
    for (const e of A.effects) { const n = e.traits?.restrict?.noHostileHarmRounds; if (n && !e.suspended && s.round.number <= n) return true; }
    return false;
  }

  /** この番に使った技の数を、先読みの状態に書き添える(代金の無い技を何十回も繰り返さないため) */
  mark(s, n, c) {
    if (!n || c.t !== 'act' && c.t !== 'cast' && c.t !== 'atk' || c.a !== s.round.order[s.round.activeIndex]) return n; // 割り込みは数えない
    const tk = `${s.round.number}|${c.a}`, o = s._acts?.tk === tk ? s._acts : null, k = this.kumi(s.actors[c.a]), real = k && (o?.real || this.works(s, c)), hit = o?.hit || (k ? real || this.tends(s, c) : this.presses(s, c)), shot = k && (o?.shot || this.shots(s, c)), vain = (o?.vain ?? 0) + (k && this.vains(s, c) ? 1 : 0); if (c.t !== 'act' && !hit && !vain) return n; if (k && hit) n._mend = { ...s._mend, [c.a]: real ? -9 : s.round.number }; if (shot) n._shot = { ...s._shot, [c.a]: s.round.number };
    if (hit) n._press = { ...s._press, [c.a]: s.round.number }; const w = `${c.itemId}:${c.eff ?? 0}`; n._acts = { tk, hit, real, shot, vain, n: c.t === 'act' ? { ...o?.n, [w]: (o?.n[w] ?? 0) + 1 } : o?.n ?? {} }; return n;
  }
  actDef(A, c) { const f = A.effects.find((x) => x.id === A.equipment?.find((e) => e.item.id === c.itemId)?.effectIds?.[c.eff ?? 0]); return f?.activated?.[c.index ?? 0] ?? null; }
  /** 敵対者を攻めるか、ほかの味方を助ける手か。自分だけを強める手は数えない */
  presses(s, c) {
    if (c.t === 'atk') return true; const A = s.actors[c.a], ids = [c.target, ...(c.targets ?? []), ...Object.values(c.modeTargets ?? {}).flat()].filter((x) => x && x !== c.a && s.actors[x]);
    if (c.t === 'cast') { const sp = specOf(this.m, s.spells[c.spellId]); return sp.hurts || ids.length > 0; }
    const f = this.actDef(A, c); if (!f) return false; if (f.attack || ids.length) return true; return /"(damage|areaHit|dashThrough|cartPush|push|pull)"/.test(f._j ??= JSON.stringify(f.effect ?? ''));
  }
  /** 仲間のPCと組んで戦っているPCか(PCが2人以上いる戦い)。人の駒も、味方として出したPCも同じに見る。組んでいない時は、PCの先読みを今までどおりにする */
  kumi(A) { return !!A && !!this.pair && A.side === 'pc' && A.isPc === true && !A.summoner; }
  /** PCの、攻める手と支える手: 敵を傷つける手と、相棒に掛ける手。自分だけを強める手と、傷にならない武器は数えない */
  works(s, c) {
    const A = s.actors[c.a]; if (c.t === 'atk') { const w = A.weapons.find((x) => x.id === c.weaponId); if (!w) return false; const x = naguru(this.m, s, A, w); return x.dmg * x.hit >= 0.8; }
    const ids = [c.target, ...(c.targets ?? []), ...Object.values(c.modeTargets ?? {}).flat()].filter((x) => x && s.actors[x]); if (ids.some((x) => x !== c.a)) return true;
    if (c.t === 'cast') return !ids.length && specOf(this.m, s.spells[c.spellId]).hurts ;
    const f = this.actDef(A, c); return !!f && (!!f.attack || /"(damage|areaHit|dashThrough|cartPush|push|pull)"/.test(f._j ??= JSON.stringify(f.effect ?? '')));
  }
  /** 燃料(MPか術式抵抗)を戻す呪文か */
  mends(s, c) { if (c.t !== 'cast') return false; const w = spellWorth(this.m, s.spells[c.spellId]); return w.mp > 0 || w.resist > 0; }
  /** 燃料を戻す呪文を、要る時に唱えたか。2ラウンド続けて戻すだけの番は、数えない */
  tends(s, c) { if (!this.mends(s, c) || (s._mend?.[c.a] ?? -9) >= s.round.number - 1) return false; const A = s.actors[c.a], w = spellWorth(this.m, s.spells[c.spellId]); return w.mp > 0 && A.mp.now <= 0.6 * this.mpTop(s, A) || w.resist > 0 && A.resist.current >= 0.5 * this.stat(s, A.id, 'resist.cap', A.resist.cap); }
  /** 組んでいるPCが、役に立つ手を出さずに番を終える損の重さ。何ラウンド続いているかに、体力の余裕を掛ける(弱っている時は、引いて立て直してよい)。
   *  支えてばかりで傷を与えない番が続いた分も、shareP 倍で足す(元気なまま支えの呪文だけを並べて、隅に居続けないように) */
  slack(s, id) {
    const A = s.actors[id], r = s.round.number, o = this.o; if (!this.kumi(A) || !o || A.casting || !isUp(A) || this.noHarm(s, A) || !this.hostiles(s, A).length) return 0;
    const a = s._acts?.tk === `${r}|${id}` ? s._acts : null, wait = (h) => Math.min(4, r - (h?.[id] ?? 0)); return ((a?.hit ? 0 : wait(s._press)) + (a?.shot ? 0 : o.shareP * wait(s._shot))) * this.yoyuu(A);
  }
  /** 体力の余裕(0〜1) */
  yoyuu(A) { const o = this.o; return Math.max(0, Math.min(1, (A.hp.now / this.topOf(A) - o.hpLo) / (o.hpHi - o.hpLo))); }
  /** 傷を与える手か(works と違い、印を付けるだけの呪文や、相棒を助ける手は数えない) */
  shots(s, c) { if (c.t === 'cast') return this.works(s, c) && spellWorth(this.m, s.spells[c.spellId]).dmg > 0; if (c.t === 'act') { const f = this.actDef(s.actors[c.a], c); return !!f?.attack || this.works(s, c) && this.strikes(s, c); } return c.t === 'atk' && this.works(s, c); }
  /** 自分だけに掛けて、燃料も体力も障壁も戻さない呪文(次の一撃を強める物、足を速める物など) */
  vains(s, c) { if (c.t !== 'cast' || this.works(s, c)) return false; const w = spellWorth(this.m, s.spells[c.spellId]); return !(w.mp > 0 || w.resist > 0 || w.heal > 0 || w.barrier > 0); }
  /** 組んでいるPCが、傷を与えない番に、上の呪文を何回唱えたか。支度だけして撃たない番は、燃料と術式抵抗の無駄になる */
  vain(s, id) { const A = s.actors[id], a = s._acts; return this.kumi(A) && a?.vain && !a.shot && a.tk === `${s.round.number}|${id}` ? a.vain * this.yoyuu(A) : 0; }
  /** MPを戻す手の代金まで使い切ってはいけない者か。敵と、組んでいるPC */
  keeps(A) { return A.side === 'foe' || !!this.o?.loopP && this.kumi(A); }
  /** 同じ陣営で立っている、自分の番を持つ者の数 */
  crowd(s, id) { const A = s.actors[id]; let n = 0; for (const b of Object.values(s.actors)) if (b.side === A.side && !b.summoner && isUp(b)) n++; return Math.max(1, n); }
  /** h が A に機会攻撃を1回撃った時の傷の見込み。v は点(当たる率を掛け、装甲を引く。障壁で止まる分は半分に数え、当たった時に付く物も足す)、w は一番痛い近接の武器。機会攻撃は避けられないので、回避は見ない */
  oaOf(s, h, A) {
    let bar = 0; for (const y of A.barriers ?? []) bar += Number(y.remaining) || 0; const M = this.oaM ??= new Map(), k = `${h.id}|${A.id}|${s.round.number}|${h.effects.length}|${A.effects.length}|${bar}`; let r = M.get(k); if (r) return r;
    let aim = 0, more = 0; try { aim = this.m.stage.hitModifierOf(s, h.id, A.id, 'melee').percent || 0; } catch { /* 読めない時は修正なし */ }
    const arm = armorOf(this.m, s, A, false), ma = skillOf(this.m, s, h, 'マーシャルアーツ') / 100, half = A.effects.some((e) => e.halveSingleTargetDamage && !e.suspended) ? 0.5 : 1; r = { v: 0, w: null };
    for (const e of h.effects) { const n = e.weaponEnhance; if (n && !e.suspended && !n.when) { more += (n.dice ? avgDice(n.dice) : 0) + (Number(n.flat) || 0); aim += Number(n.hit) || 0; } }
    for (const w of h.weapons) {
      if (!w.unarmed && w.kind !== 'melee' || tomaru(h, w) || h.skills?.[w.skill] === undefined) continue;
      const ar = Math.max(0, arm - (w.pierce ?? 0)), d = avgDice(w.damageDice), p = (w.addsDamageBonus ? avgDice(h.damageBonus) : 0) + more, net = (x) => Math.max(0, 0.25 * x, x - ar), n = half * (w.unarmed ? ma * net(2 * d + p) + (1 - ma) * net(d + p) : net(d + p)); // 素手は、マーシャルアーツが通ればダイスが2倍
      const v = Math.max(1, Math.min(99, skillOf(this.m, s, h, w.skill) + aim)) / 100 * (Math.max(0, n - bar) + 0.5 * Math.min(n, bar) + onHitOf(w)); if (!r.w || v > r.v) r = { v, w };
    }
    if (M.size > 500) M.clear(); M.set(k, r); return r;
  }
  /** 規則が挙げた、機会攻撃を撃てる者みなからの傷の見込み */
  oaSum(s, A, list) { let v = 0; for (const q of list ?? []) { const h = s.actors[q?.attackerId ?? q]; if (h) v += this.oaOf(s, h, A).v; } return v; }
  /** A が to へ動くと受ける機会攻撃の、傷の見込み(点)。誰が撃てるかは規則に聞くので、残りの回数、見えるか、撃てなくする効き目、離脱、通り抜けも規則のとおりになる */
  oaLoss(s, A, to, sprint = false) { try { return this.oaSum(s, A, this.m.flow.evaluateMove(s, A.id, { x: to.x, y: to.y }, sprint).opportunity); } catch { return 0; } }
  /** 今 A の隣にいて、離れると機会攻撃を撃てる敵(v は傷の見込み、r は届く距離)。A が誘発しない間は空 */
  oaNear(s, A, hs = this.hostiles(s, A)) {
    const o = []; for (const h of hs) {
      const g = gapOf(A, h); if (g > 4 || (h.usage?.opportunityCount ?? 0) > 0) continue; let r = 1.5; try { r = Math.max(1, this.m.board.meleeReachOf(s, h.id) || 1) + 0.5; } catch { /* 読めない時は隣だけ */ } if (g > r || h.effects.some((e) => !e.suspended && (e.noOpportunityAttack || e.name === '麻痺' || e.name === '気絶'))) continue;
      const v = this.oaOf(s, h, A).v; if (v > 0.05) o.push({ h, v, r });
    }
    return o.length && (A.disengagedRound === s.round.number || A.effects.some((e) => e.nullifyNextOpportunity && !e.suspended) || this.stat(s, A.id, 'move.noOpportunity', 0) > 0) ? [] : o;
  }
  /** 機会攻撃を受ける移動の損の見当(勝ち目の対数。体力に対する傷の割合で決まる) */
  exposed(s, A, to, sprint = false) { return Math.min(0.8, (this.o?.oaG ?? 1.3) * this.oaLoss(s, A, to, sprint) / Math.max(4, A.hp.now)); }
  /** 機会攻撃を撃つか。行動権も足も使わないので、殴れるなら必ず、一番痛い武器で撃つ。殴るとやり返してくる相手の時だけ、撃たない手も並べて読む */
  utsu(s, A, d) {
    const no = { key: 'opp:no', t: 'opp', a: A.id, yes: false }, B = s.actors[d.offer?.moverId ?? d.moverId]; if (this.noHarm(s, A)) return [no];
    const w = B ? this.oaOf(s, A, B).w : null, yes = { key: 'opp:yes', t: 'opp', a: A.id, yes: true, ...(w ? { weaponId: w.id } : {}) }; return B && toge(B) ? [no, yes] : [yes];
  }
  /** HPの最大値。装備や呪文で増えた分も入れる(読み始めた時に search.js が tops に書く) */
  topOf(b) { return Math.max(1, this.tops?.[b.id] ?? b.hp.max); }
  /** MPの上限(装備で増える分も入れる) */
  mpTop(s, b) { const c = this.mps ??= new Map(); let v = c.get(b.id); if (!v || v[0] !== b.mp.max) c.set(b.id, v = [b.mp.max, this.stat(s, b.id, 'mp.max', b.mp.max)]); return Math.max(1, v[1], b.mp.now); }
  /** 敵対者がみな、次の番に殴りに来られないほど遠いか */
  farFrom(s, A, hs = this.hostiles(s, A)) { return hs.every((h) => gapOf(A, h) > 4.5); }
  /** 代金が要らず、再使用の間だけがある、自分の身を軽くするだけの技か。いつでも使えるので、要らない時に使って、囲まれた時に残っていない事になりやすい。先読みで、使うたびに点を少し引く */
  spares(s, c) { const f = this.actDef(s.actors[c.a], c); return f ? f._sp ??= f.cooldown > 1 && !f.attack && !f.cost?.action && !f.cost?.mp && !!f.effect?.length && f.effect.every((x) => x.type === 'effect' && (x.target === 'self' || x.noOpportunityAttack)) : false; }
  /** 隣の味方を庇う力を持つ者か */
  guards(A) { return guards(A); }
  /** 攻められるのに、攻めも助けもせずに番を終えようとしている時、それが何ラウンド続いているか(敵の陣営だけ見る。続いていなければ 0) */
  lazy(s, id) {
    const A = s.actors[id], r = s.round.number; if (!A || A.side !== 'foe' || A.summoner || A.casting || !isUp(A) || s._acts?.tk === `${r}|${id}` && s._acts.hit) return 0;
    return this.noHarm(s, A) || !this.hostiles(s, A).length ? 0 : Math.min(4, r - (s._press?.[id] ?? 0));
  }
  /** 本物の場面の記録から、この番に使った技の数と、最後に攻めたラウンドを拾って付ける。記録を捨てる(slim)前に呼ぶ */
  recall(s) {
    const press = {}, mends = {}, shots = {}, tk = `${s.round.number}|${s.round.order[s.round.activeIndex]}`, n = {}; let hit = false, real = false, shot = false, vain = 0;
    for (const h of s.stackHistory ?? []) {
      const A = s.actors[h.ownerId]; if (!A || h.outcome === 'declined' || h.kind === 'trigger') continue;
      const foe = (h.targets ?? []).some((t) => { const id = typeof t === 'string' ? t : t?.id; return id && id !== A.id && (s.actors[id] || /^plc/.test(id)); });
      const k = this.kumi(A); let mend = false, hurt = foe; if (!hurt && h.kind === 'spell') { const id = (A.spells ?? []).find((x) => s.spells[x]?.name === h.name); if (id) hurt = specOf(this.m, s.spells[id]).hurts && !(k && (h.targets ?? []).length); if (id && !hurt && k) { const w = spellWorth(this.m, s.spells[id]); if (w.mp > 0 || w.resist > 0) hurt = mend = true; else if (h.turnActorId === A.id && h.round === s.round.number && A.id === s.round.order[s.round.activeIndex] && !(w.heal > 0 || w.barrier > 0)) vain++; } }
      const now = h.round === s.round.number && h.turnActorId === A.id && h.turnActorId === s.round.order[s.round.activeIndex];
      if (hurt && h.turnActorId === A.id) { press[A.id] = Math.max(press[A.id] ?? 0, h.round ?? 0); if (now) { hit = true; if (!mend) real = true; } if (k && !mend) { const id = h.kind === 'spell' ? (A.spells ?? []).find((x) => s.spells[x]?.name === h.name) : null, ts = (h.targets ?? []).map((q) => s.actors[typeof q === 'string' ? q : q?.id]).filter(Boolean); if (h.kind !== 'spell' ? h.kind === 'attack' || ts.some((q) => isHostile(A, q)) : id && spellWorth(this.m, s.spells[id]).dmg > 0 && (!ts.length || ts.some((q) => isHostile(A, q)))) { shots[A.id] = Math.max(shots[A.id] ?? 0, h.round ?? 0); if (now) shot = true; } } if (k) { const m = mends[A.id] ??= { a: 0, b: 0 }; if (mend) m.a = Math.max(m.a, h.round ?? 0); else m.b = Math.max(m.b, h.round ?? 0); } }
      if (now && h.kind === 'activated') for (const e of A.equipment ?? []) (e.effectIds ?? []).forEach((q, j) => { if ((A.effects.find((x) => x.id === q)?.activated ?? []).some((f) => f.name === h.name)) { const k = `${e.item.id}:${j}`; n[k] = (n[k] ?? 0) + 1; } });
    }
    return { _press: press, _mend: Object.fromEntries(Object.entries(mends).map(([id, m]) => [id, m.a > m.b ? m.a : -9])), _shot: shots, _acts: { tk, hit, real, shot, vain, n } }; // _mend は、立て直しだけで終えた最後のラウンド
  }
  actedTimes(s, A, itemId, eff = 0) { return s._acts?.tk === `${s.round.number}|${A.id}` ? s._acts.n?.[`${itemId}:${eff}`] ?? 0 : 0; }

  // ---- 手を intent に直す ----
  toIntents(s, c) {
    const top = topOf(s);
    switch (c.t) {
      case 'pass': return [{ type: 'pass', actorId: c.a }];
      case 'force': return [{ type: 'kpForceResolve' }];
      case 'end': return [{ type: 'endTurn', actorId: c.a, ...(c.last ? { last: true } : {}) }];
      case 'dodge': return [{ type: 'dodge', actorId: c.a, attackId: top?.id, ...(c.free ? { free: true } : {}) }];
      case 'martial': return [{ type: 'martialDefense', actorId: c.a, attackId: top?.id }];
      case 'shield': return [{ type: 'shield', actorId: c.a, attackId: top?.id }];
      case 'contest': return [{ type: 'powerContest', actorId: c.a, againstId: top?.id, ...(c.weaponId ? { weaponId: c.weaponId } : {}), ...(c.spellId ? { counterSpellId: c.spellId } : {}) }];
      case 'move': return [...(c.dis ? [{ type: 'action', action: 'disengage', actorId: c.a }] : []), { type: 'move', actorId: c.a, to: c.to, ...(c.sprint ? { sprint: true } : {}), ...(c.disengage ? { disengage: true } : {}) }];
      case 'atk': {
        const A = s.actors[c.a], w = A?.weapons.find((x) => x.id === c.weaponId);
        if (!w) return null;
        return [{ type: 'attack', attack: { attackerId: c.a, targetId: c.target, kind: w.kind === 'magic' ? 'melee' : w.kind, weaponId: w.id, skill: c.skill ?? w.skill, damageDice: w.damageDice, pierce: w.pierce, ...(c.heavy ? { heavySwing: true } : {}) } }];
      }
      case 'cast': {
        const it = { type: 'cast', casterId: c.a, spellId: c.spellId, targets: c.targets ?? [] };
        for (const k of ['pos', 'cells', 'modes', 'modeTargets', 'x', 'overflow', 'weaponTarget', 'attackTarget', 'attackWeapon', 'allocation', 'shed', 'picks', 'altCost', 'reelIn', 'freeCast', 'anchorId']) if (c[k] !== undefined) it[k] = c[k];
        if (c.respond) it.respondTo = top?.id;
        if (c.counter) it.asCounterOf = top?.id;
        if (c.stack) it.stackTarget = c.stack === '@top' ? top?.id : c.stack;
        return [it];
      }
      case 'act': {
        const e = s.actors[c.a]?.equipment?.find((x) => x.item.id === c.itemId)?.effectIds?.[c.eff ?? 0];
        if (!e) return null;
        return [{ type: 'activate', actorId: c.a, effectId: e, ...(c.index ? { index: c.index } : {}), ...(c.targets?.length ? { targets: c.targets } : {}), ...(c.cells?.length ? { cells: c.cells } : {}), ...(c.pick ? { pick: c.pick } : {}) }];
      }
      case 'limit': return [{ type: 'limitCast', actorId: c.a }];
      case 'atsu': return [{ type: 'action', action: 'gatherMana', actorId: c.a }];
      case 'pre': return [{ type: 'endPreCombat', actorId: c.a }];
      case 'opp': return [c.yes ? { type: 'opportunityAttack', attackerId: c.a, ...(c.weaponId ? { weaponId: c.weaponId } : {}) } : { type: 'declineOpportunity', attackerId: c.a }];
      case 'reelNo': return [{ type: 'declineReelIn', casterId: c.a, spellId: c.spellId }];
      case 'chain': return [{ type: c.yes ? 'chainStrike' : 'declineChain', holderId: c.a }];
      case 'delayShot': return [{ type: c.yes ? 'delayShot' : 'declineDelayShot', shooterId: c.a }];
      case 'delayGo': return [c.yes ? { type: 'executeDelayed', actorId: c.a } : { type: 'skipDelayWindow', actorId: c.a }];
      case 'choice': return [{ type: 'choice', actorId: c.a, choiceId: s.pendingChoice?.id, ...(c.order ? { order: c.order } : {}), ...(c.execute !== undefined ? { execute: c.execute } : {}), ...(c.auto ? { auto: true } : {}) }];
      default: return null;
    }
  }

  // ---- 場面ごとの手 ----
  list(s, d) {
    const A = s.actors[d.actorId];
    if (!A) return [];
    switch (d.kind) {
      case 'turn': return this.turn(s, A);
      case 'window': return this.window(s, A);
      case 'opportunity': return this.utsu(s, A, d);
      case 'reel': {
        const out = [{ key: 'reel:no', t: 'reelNo', a: A.id, spellId: d.offer.spellId }];
        const def = s.spells[d.offer.spellId], hs = this.hostiles(s, A); if (this.m.spell.reelInProblem(s, A.id, d.offer.spellId, d.moverId) === null && !(this.kumi(A) && this.o?.loopP && def && (this.floods?.(s, A, def, hs) || this.drains?.(s, A, def, hs)))) out.push({ key: `reel:${d.offer.spellId}`, t: 'cast', a: A.id, spellId: d.offer.spellId, targets: [d.turnStart ? A.id : d.moverId], reelIn: true });
        return out;
      }
      case 'chain': return [{ key: 'chain:no', t: 'chain', a: A.id, yes: false }, { key: 'chain:yes', t: 'chain', a: A.id, yes: true }];
      case 'delayShot': return [{ key: 'ds:no', t: 'delayShot', a: A.id, yes: false }, { key: 'ds:yes', t: 'delayShot', a: A.id, yes: true }];
      case 'delayWindow': return [{ key: 'dw:no', t: 'delayGo', a: A.id, yes: false }, { key: 'dw:yes', t: 'delayGo', a: A.id, yes: true }];
      case 'pre': return [{ key: 'pre:no', t: 'pre', a: A.id }, ...this.casts(s, A, 'pre')];
      case 'choice': return this.choice(s, A);
      default: return [];
    }
  }

  choice(s, A, zenbu = false) {
    const p = s.pendingChoice, out = [];
    if (p.kind === 'optional' || p.kind === 'optionalTrigger') out.push({ key: 'ch:yes', t: 'choice', a: A.id, execute: true }, { key: 'ch:no', t: 'choice', a: A.id, execute: false });
    else for (const it of zenbu ? p.items ?? [] : (p.items ?? []).slice(0, 8)) out.push({ key: `ch:${it.id}`, t: 'choice', a: A.id, order: [it.id, ...p.items.filter((x) => x !== it).map((x) => x.id)] });
    if (!out.length || !zenbu && p.kind !== 'optional' && p.kind !== 'optionalTrigger') out.push({ key: 'ch:auto', t: 'choice', a: A.id, auto: true }); // 使うかを問う時は、auto が「使う」と同じ結果になる
    return out;
  }

  turn(s, A) {
    const out = [], hs = this.hostiles(s, A), calm = this.noHarm(s, A);
    if (!calm) out.push(...this.attacks(s, A, hs));
    out.push(...this.casts(s, A, 'turn', hs, calm), ...this.activates(s, A, hs, 'turn', calm).filter((c) => !this.keeps(A) || !this.drainsBy?.(s, A, c, hs)), ...this.moves(s, A, hs), ...this.offers(s, A));
    // 限界詠唱は、呪文を持つ者だけ。呪文が無い者が選ぶと、番を1つ無駄にする
    if (A.spells?.length && A.resist.current >= this.stat(s, A.id, 'resist.cap', A.resist.cap) && A.castLockRounds <= 0 && !A.limitCasting && !this.mutes?.(s, A)) out.push({ key: 'limit', t: 'limit', a: A.id });
    if (this.karaka(s, A)) out.push({ key: 'atsu', t: 'atsu', a: A.id });
    if (kenzou(s)) out.push(...this.kowasu(s, A, hs, calm, out)); // 建造物を壊す手
    const sagaru = this.ushi.on ? this.ushi.nokori(s, A) : null; // 後衛が、歩けば下がれるのに敵の届く所で番を終えない
    if (sagaru) { if (!out.some((c) => c.key === sagaru.key)) out.push(sagaru); } else out.push({ key: 'end', t: 'end', a: A.id });
    // [朦朧]の間は、動くか行動するかのどちらか一方だけ
    if (this.m.effects.hasStatus(s, A.id, '朦朧')) { if (A.economy.movedThisTurn) return out.filter((c) => !this.usesAction(s, A, c)); if (A.economy.actedThisTurn) return out.filter((c) => c.t !== 'move'); return out.filter((c) => !c.sprint); }
    return out;
  }
  /** 建造物を壊す手。壊して得になる物だけを、2つまで。相手を攻撃できる番は、その攻撃に見合う得がある時だけ出す(無駄な候補を増やすと、ほかの手を読む回数が減る)。
   *  今は届かない時は、届く所へ寄る手を1つ出す。まだ相手を攻撃できない1ラウンド目でも、武器で壊す事はできる */
  kowasu(s, A, hs, calm, others) {
    const W = this.neuchi?.(s, A, hs) ?? []; if (!W.length || A.casting) return []; let alt = 0; for (const c of others) if (c.t === 'atk' || (c.t === 'cast' || c.t === 'act') && this.strikes(s, c)) alt = Math.max(alt, this.mikomi?.(s, A, c) ?? 0);
    const out = []; for (const { z, v } of W.slice(0, 2)) {
      const l = kowasuTe(this, s, A, z, { calm }).map((o) => ({ ...o.c, kv: v * o.r, kw: v })).filter((c) => (this.mikomi?.(s, A, c) ?? c.kv) >= Math.max(0.015, 0.35 * alt)).slice(0, 2); out.push(...l);
      if (l.length || out.length || alt > 0.05 || v < 0.08 || !this.canAttackNow(A)) continue; const far = kowasuTe(this, s, A, z, { calm: true, far: true }).find((o) => o.range); if (!far) continue; const p = mato(z, A.pos), d = dist(A.pos, p.pos); let b = null, bd = d - 0.4;
      for (const c of this.m.flow.reachableCells(s, A.id, false)) { const e = Math.max(far.range, Math.min(...z.cells.map((q) => dist(q, c)))) + 0.05 * dist(c, A.pos); if (e < bd) { bd = e; b = c; } } if (b && !others.some((c) => c.key === `mv:${cellKey(b)}`)) out.push({ key: `mv:${cellKey(b)}`, t: 'move', a: A.id, to: { x: b.x, y: b.y }, kv: 0.5 * v * far.r });
    }
    return out;
  }
  /** 魔力収集(行動権1つでMPを2戻す)を候補に出す時か。行動権が在って、MPが少ない時だけ。zen: 行動原理で選んでいる時は、2以上減っていればいつでも */
  karaka(s, A, zen = false) { return !!A.spells?.length && A.economy.actionRight === 'ready' && !A.casting && this.mpTop(s, A) - A.mp.now >= (zen ? 1 : 2) && (zen || A.mp.now <= 5); }
  /** 行動権を使う手か */
  usesAction(s, A, c) { if (c.t === 'atk' || c.t === 'limit' || c.t === 'atsu') return true; if (c.t === 'cast') { const sp = specOf(this.m, s.spells[c.spellId]); return !sp.flash && !sp.echo && !c.freeCast; } return c.t === 'act' && !!this.actDef(A, c)?.cost?.action; }

  stat(s, id, name, base) { try { return this.m.effects.getStat(s, id, name, base); } catch { return base; } }

  canAttackNow(A) { return A.economy.actionRight === 'ready'; }

  attacks(s, A, hs = this.hostiles(s, A)) {
    if (!this.canAttackNow(A) || A.casting) return [];
    const out = [], ws = bukiOf(this.m, s, A);
    for (const w of ws.length ? ws : [null]) for (const h of hs) {
      if (!w || tomaru(A, w)) continue;
      let ok = false;
      try { ok = this.m.weaponReach.inWeaponReach(s, A.id, h.id, w); } catch { ok = false; }
      if (!ok || !this.m.board.canSee(s, A.id, h.id)) continue;
      out.push({ key: `atk:${w.id}:${h.id}`, t: 'atk', a: A.id, weaponId: w.id, target: h.id });
      if (w.unique?.heavySwing) out.push({ key: `atkH:${w.id}:${h.id}`, t: 'atk', a: A.id, weaponId: w.id, target: h.id, heavy: true });
    }
    return out;
  }

  /** 唱えられる呪文の、撃ち方の列挙。when: turn(自分の番) / pre(開戦前) / window(割り込み) */
  casts(s, A, when, hs = this.hostiles(s, A), calm = false) {
    const G = when === 'window' ? null : this.reserve(s, A), out = [], top = topOf(s), topHostile = when === 'window' && top ? isHostile(A, s.actors[top.ownerId] ?? A) : false;
    for (const id of A.spells ?? []) {
      const def = s.spells[id];
      if (!def || deme(def)) continue;
      const sp = specOf(this.m, def), ctx = {};
      const how = {};
      if (when === 'window') {
        if (sp.responds) { ctx.respondTo = top.id; how.respond = true; }
        else if (sp.counter) { if (!topHostile) continue; ctx.asCounterOf = top.id; how.counter = true; }
        else if (!sp.quick && !def.interruptCast) continue;
      } else if (sp.interruptOnly || sp.counter && !/術式効果/.test((def.keywords ?? []).join(''))) continue;
      if (sp.reaction || sp.allEngraving || calm && sp.harmful) continue;
      if (A.side !== 'foe' && (def.extraCost?.hp ?? 0) >= A.hp.now) continue; // HPの代金で自分が倒れる手は選ばない
      if (G && !this.leaves(A, def, sp, G)) continue;
      if (!this.zen && sp.mp > 0 && this.keeps(A) && !(when === 'window' && A.side !== 'foe' && this.deadly?.(s, A)) && !tsutau(A, def) && this.drains?.(s, A, def, hs)) continue; // PCは、倒されそうな時の割り込みだけは惜しまない
      if (!this.zen && when !== 'window' && this.kumi(A) && this.o?.loopP && this.floods?.(s, A, def, hs)) continue;
      if (sp.carries && !Object.values(s.actors).some((b) => b.carriedBy === A.id)) continue; // 誰も運んでいない時に唱えると、規則が解決できずに詰まる
      if (this.m.spell.castBlocker(s, A.id, id, ctx) !== null) continue;
      this.shapes(s, A, def, sp, hs, how, out, when);
    }
    return out;
  }

  /** 武器を選べる攻撃で、その相手に一番傷の出る武器。届く物が無ければ null(規則の1本目のまま) */
  furu(s, A, h) {
    let b = null, v = 0; for (const w of A.weapons) { if (w.kind === 'magic') continue; let ok = false; try { ok = this.m.weaponReach.inWeaponReach(s, A.id, h.id, w); } catch { ok = false; } if (!ok) continue; const q = naguru(this.m, s, A, w), a = Math.max(0, armorOf(this.m, s, h, false)), z = q.hit * Math.max(0.25 * q.dmg, q.dmg - Math.max(0, a - (w.pierce ?? 0))); if (z > v) { v = z; b = w.id; } }
    return b;
  }

  /** 味方を起こす呪文を持つ連れ(人が動かさない者)が、番の終わりまで残しておく物。起こす相手になる味方が居る間だけ。残っていないと、相棒が倒れた時にそのまま負けになる */
  reserve(s, A) {
    if (!tsure(A)) return null; let R = null; for (const id of A.spells ?? []) { const d = s.spells[id]; if (raises(d) && !((A.spellUses?.[id] ?? 0) > 0 && (d.keywords ?? []).some((k) => /消尽/.test(k)))) { R = d; break; } } if (!R) return null;
    if (!Object.values(s.actors).some((b) => b !== A && b.side === A.side && isMain(b) && !b.dead && (isUp(b) || b.isolated))) return null;
    return { mp: typeof R.mp === 'number' ? R.mp : 0, hp: R.extraCost?.hp ?? 0, cap: this.stat(s, A.id, 'resist.cap', A.resist.cap) };
  }
  /** 唱えた後も、その備えが残るか。起こす呪文はいつでもよい。MPや術式抵抗を戻す呪文は、もう備えが切れている時にもよい */
  leaves(A, def, sp, G) {
    if (raises(def)) return true; const [mp, cool] = refill(def), ok = (m, r) => m >= G.mp && r < G.cap;
    if (ok(A.mp.now - sp.mp + mp, A.resist.current + sp.resist - cool) && A.hp.now - (def.extraCost?.hp ?? 0) > G.hp) return true;
    return (mp > 0 || cool > 0) && !ok(A.mp.now, A.resist.current);
  }
  /** 1つの呪文の、狙い方の列挙 */
  shapes(s, A, def, sp, hs, how, out, when) {
    const m = this.m, id = def.id, base = { t: 'cast', a: A.id, spellId: id, ...how };
    const push = (tag, extra) => {
      if (sp.healOnly) { // 回復だけの呪文: 減っている者がいる時だけ。X は、減った分に足りる一番小さい数まで
        const lost = Math.max(...(extra.targets?.length ? extra.targets : [A.id]).map((t) => { const b = s.actors[t]; return b && b.side === A.side && !(A.side !== 'foe' && when !== 'window' && b.hp.now >= 0.75 * this.topOf(b)) ? this.topOf(b) - b.hp.now : 0; })); if (!(lost > 0)) return; /* 味方は、体力が4分の3より多く残っている人へ、回復だけの呪文を使わない */
        if (extra.x !== undefined) { const x = Math.max(sp.xRange?.min ?? 1, Math.min(extra.x, lost - sp.healAdd)); if (x !== extra.x) { tag = tag.replace(/x\d+$/, `x${x}`); extra = { ...extra, x }; } if (out.some((c) => c.key === `c:${id}${tag ? ':' + tag : ''}`)) return; }
      }
      const c = { key: `c:${id}${tag ? ':' + tag : ''}`, ...base, ...extra };
      out.push(c);
      if (sp.overflow) { const n = this.maxOverflow(s, A, def, sp); if (n > 0) out.push({ ...c, key: `${c.key}+o${n}`, overflow: n }); }
    };
    if (fueNai(A, def)) return;   // 付いている間は重ならない物を、もう一度自分に付けるだけの呪文
    const extra = {};
    if (sp.shed) { const c = m.spellKwRules.shedCandidates(s, A, id) ?? []; if (c.length < sp.shed) return; extra.shed = this.leastUsed(s, A, c, def).slice(0, sp.shed); if (extra.shed.some((q) => raises(s.spells[q]))) return; /* 味方を起こす呪文を失うくらいなら、唱えない */ }
    if (how.counter) { push('', { ...extra, targets: [] }); return; }
    if (sp.anchor) { // 自分の造形物を起点にする呪文(《貫く尖塔》)
      for (const z of s.placed ?? []) if (z.kind === 'construct' && z.ownerId === A.id && dist(A.pos, z.cells[0]) <= sp.anchor.range + 1e-9) for (const h of hs) if (dist(z.cells[0], h.pos) <= sp.anchor.targetWithin + 1e-9) push(`${z.id}>${h.id}`, { ...extra, anchorId: z.id, targets: [h.id] });
      return;
    }
    const own = s.placed?.length ? m.spellTarget.constructConditionOf?.(def) : null;
    if (own?.own) { // 自分の建造物を壊して、周りの者に当てる呪文(《ブレシュ》)。相手だけが巻き込まれる所の物を選ぶ
      const r = Number(def.splashRadius ?? 2); for (const z of kenzou(s) ?? []) { if (z.ownerId !== A.id || m.spellTarget.placedSpellTargetProblem(s, A.id, z.id, def, {}) !== null) continue; const by = Object.values(s.actors).filter((b) => isUp(b) && dist(b.pos, z.cells[0]) <= r + 1e-9); if (by.some((b) => isHostile(A, b)) && !by.some((b) => b.side === A.side)) push(z.id, { ...extra, targets: [z.id] }); }
      return;
    }
    if (sp.stackPick) { let ids = []; try { ids = m.spell.stackTargetIds(s, A.id, def); } catch { ids = []; } ids = ids.filter((x) => !sente(s, x)); /* 味方の先手を写すと、写した方は不発になり、写された方の先手まで消える */ for (const x of ids.slice(0, 2)) push('st', { ...extra, targets: [], stack: x === topOf(s)?.id ? '@top' : x }); return; }
    const xs = sp.usesX ? this.xChoices(s, A, def, sp) : [undefined];
    const allies = raises(def) ? this.fallen(s, A) : this.allies(s, A);
    const rb = this.rangeBonus(s, A, def);
    const singles = (t) => {
      const side = t.side ?? 'any', pool = [];
      if (side === 'hostile' || (side === 'any' && (sp.hurts || !sp.helps))) pool.push(...hs);
      if (side === 'ally' || (side === 'any' && !sp.kizu && (sp.helps || !sp.hurts))) pool.push(...allies); // 狙った相手に傷を与える呪文は、味方に向けない
      return pool.filter((b) => m.spellTarget.targetProblem(s, A.id, b.id, t.kind === 'single' ? t : { ...t, kind: 'single' }, def) === null);
    };
    for (const x of xs) {
      const ex = x === undefined ? extra : { ...extra, x }, xt = x === undefined ? '' : `x${x}`;
      // 得る項目と払う項目を、同じ数だけ選ぶ呪文(《粗悪な取引》)。1つずつの組を出す
      if (def.modeBalance && sp.modes.length) {
        const of = (p) => sp.modes.filter((md) => md.id.startsWith(p)), as = of(def.modeBalance.a), bs = of(def.modeBalance.b);
        for (const a of as) for (const b of bs.slice(0, 2)) push(`${a.id}&${b.id}${xt}`, { ...ex, targets: [], modes: [a.id, b.id], modeTargets: { [a.id]: [], [b.id]: [] } });
        continue;
      }
      // 項目を選ぶ呪文
      if (sp.modes.length) {
        const pick = (md) => { const t = md.spec; if (t.kind === 'self' || t.kind === 'none') return [[]]; if (t.kind === 'area') return [hs.map((h) => h.id)]; const c = singles({ ...t }); return c.length ? c.slice(0, 3).map((b) => [b.id]) : []; };
        const one = sp.modes.map((md) => ({ md, ts: pick(md) })).filter((o) => o.ts.length);
        if (sp.modeCount <= 1 || sp.modeUpTo || sp.paired) for (const o of one) for (const t of o.ts) push(`${o.md.id}${t.length ? '>' + t.join('+') : ''}${xt}`, { ...ex, targets: [], modes: [o.md.id], modeTargets: { [o.md.id]: t } });
        const need = sp.paired ? 2 : sp.modeCount;
        if (need > 1 && one.length >= need) {
          const combos = []; const rec = (i, acc) => { if (acc.length === need) { combos.push(acc); return; } for (let j = i; j < one.length && combos.length < 6; j++) rec(j + 1, [...acc, one[j]]); }; rec(0, []);
          for (const c of combos) push(`${c.map((o) => o.md.id).join('&')}${xt}`, { ...ex, targets: [], modes: c.map((o) => o.md.id), modeTargets: Object.fromEntries(c.map((o) => [o.md.id, o.ts[0]])) });
        }
        continue;
      }
      // 武器を選ぶ呪文
      if (sp.weaponTarget) {
        const pool = sp.side === 'hostile' ? hs : def.weaponOwnerSelf ? [A] : allies;
        for (const b of pool) { const w = b.weapons.find((y) => !y.unarmed); if (!w || m.spellTarget.targetProblem(s, A.id, b.id, { ...sp, kind: 'single', rangeCells: sp.range }, def) !== null && b.id !== A.id) continue; push(`${b.id}/${w.id}${xt}`, { ...ex, targets: [b.id], weaponTarget: w.id }); }
        continue;
      }
      // マスの並びを選ぶ呪文(3×3マスなど)
      if (sp.cellsPick) { for (const q of this.cellPatterns(s, A, def, sp, hs, rb)) push(`${q.tag}${xt}`, { ...ex, targets: q.targets, cells: q.cells }); continue; }
      const atk = (sp.attackTarget ? hs.filter((h) => A.weapons.some((w) => { try { return m.weaponReach.inWeaponReach(s, A.id, h.id, w); } catch { return false; } })) : [null]);
      const aruku = sp.attackTarget && sp.needsCell && (def.effect ?? []).some((e) => e.type === 'move' && e.target === 'caster'); // 動いてから振る呪文は、着いた所から届く相手を狙える
      if (sp.attackTarget && atk.length === 0 && !aruku) continue;
      const cellsTo = sp.needsCell ? this.castCells(s, A, def, sp, hs, rb) : [null];
      for (const c of cellsTo) {
        const pos = c ? { pos: { x: c.x, y: c.y } } : {}, ct = c ? `@${cellKey(c)}` : '';
        const s1 = aruku && c ? { ...s, actors: { ...s.actors, [A.id]: { ...A, pos: { x: c.x, y: c.y } } } } : s, A1 = s1.actors[A.id], mato1 = s1 === s ? atk : hs.filter((h) => A1.weapons.some((w) => { try { return m.weaponReach.inWeaponReach(s1, A.id, h.id, w); } catch { return false; } }));
        for (const at of mato1) {
          const wp = at ? this.furu(s1, A1, at) : null, more = { ...ex, ...pos, ...(at ? { attackTarget: at.id } : {}), ...(wp ? { attackWeapon: wp } : {}) }, tt = `${ct}${at ? '!' + at.id : ''}${xt}`;
          if (sp.kind === 'self' || sp.kind === 'none') push(tt, { ...more, targets: sp.kind === 'self' ? [] : [] });
          else if (sp.area && sp.kind === 'area') for (const q of this.aims(s, A, def, sp, hs, allies, rb)) push(`${q.tag}${tt}`, { ...more, targets: q.targets, ...(q.pos && !more.pos ? { pos: q.pos } : {}) });
          else if (sp.kind === 'single') {
            const pool = singles({ kind: 'single', count: sp.count, side: sp.side, excludeSelf: sp.excludeSelf, rangeCells: sp.range });
            if (!pool.length) { if (sp.targetMin === 0) push(`none${tt}`, { ...more, targets: [] }); continue; }
            if (sp.count <= 1) for (const b of pool) push(`${b.id}${tt}`, { ...more, targets: [b.id], ...(sp.allocationTotal ? { allocation: { [b.id]: sp.allocationTotal } } : {}) });
            else for (const b of pool.slice(0, 3)) {
              const rest = pool.filter((y) => y !== b).sort((p, q) => dist(p.pos, b.pos) - dist(q.pos, b.pos)).slice(0, sp.count - 1), ids = [b.id, ...rest.map((y) => y.id)]; if (ids.length < (sp.targetMin ?? sp.count)) continue;
              push(`${b.id}*${ids.length}${tt}`, { ...more, targets: ids, ...(sp.allocationTotal ? { allocation: Object.fromEntries(ids.map((y, i) => [y, i === 0 ? sp.allocationTotal : 0])) } : {}) });
            }
          }
        }
      }
    }
    void when;
  }

  /** 代わりに失う呪文を、惜しくない順に並べる。味方を起こす呪文は最後まで残し、MPや術式抵抗を戻す呪文と、よく効く守りや攻めの呪文も残す。失った呪文のMPが傷になる物(《術式放逐》)は、惜しさの割にMPの高い呪文から */
  leastUsed(s, A, ids, def) {
    const kizu = Array.isArray(def?.effect) && def.effect.some((e) => e.type === 'damageFromShedMp'), v = new Map(ids.map((id) => {
      const d = s.spells[id]; if (!d) return [id, 0]; if ((A.spellUses?.[id] ?? 0) > 0 && (d.keywords ?? []).some((k) => /消尽/.test(k))) return [id, -9]; if (raises(d)) return [id, 60];
      const w = spellWorth(this.m, d), sp = w.sp, mp = typeof d.mp === 'number' ? d.mp : 0; let z = (this.gainOf?.(id) ?? 0) + (refill(d).some((x) => x > 0) ? 14 : 0) + 0.5 * Math.min(14, w.dmg || 0) + 0.6 * Math.min(14, (w.heal || 0) + (w.barrier || 0)) + (sp.flash ? 1 : 0) + (sp.quick || sp.counter ? 4 : 0);
      if (d.interrupt || Array.isArray(d.effect) && d.effect.some((e) => e.halveSingleTargetDamage)) z += 4; if (deme(d)) z -= 6; if (kizu) z -= mp; return [id, z];
    }));
    return ids.slice().sort((a, b) => v.get(a) - v.get(b));
  }
  rangeBonus(s, A, def) { try { return this.m.spellTarget.spellRangeBonus(s, A.id, def) || 0; } catch { return 0; } }
  maxOverflow(s, A, def, sp) {
    const per = def.overflowCost?.mp ?? def.overflow?.mp ?? 0;
    if (!per) return def.overflowCost?.hp && A.hp.now > def.overflowCost.hp * 3 ? 1 : 0;
    return Math.max(0, Math.min(sp.overflow, sp.overflow >= per ? Math.floor((A.mp.now - sp.mp) / per) : 0, /** 超過(N) の N は1回ぶんの代金の事がある */ sp.overflow === per ? 1 : sp.overflow));
  }
  xChoices(s, A, def, sp) {
    const lo = sp.xRange?.min ?? 1, hi = Math.min(sp.xRange?.max ?? 99, Math.max(lo, A.mp.now)), out = new Set();
    let top = lo;
    for (let x = hi; x >= lo; x--) { let c = null; try { c = this.m.spellCost.computeCost(s, A, def, { x }, { die: (n) => Math.ceil(n / 2) }); } catch { c = null; } if (c && c.mp <= A.mp.now && c.hp < A.hp.now) { top = x; break; } }
    out.add(top); if (top - lo > 2) out.add(Math.round((lo + top) / 2)); out.add(lo);
    return [...out];
  }

  /** 範囲の置き場所の候補 */
  aims(s, A, def, sp, hs, allies, rb) {
    const ar = sp.area, inside = (aim) => [...hs, ...allies].filter((b) => inArea(ar.shape, ar.size, A.pos, aim, b.pos));
    const kz = sp.hurts && s.placed?.length && this.m.spellTarget.spellAcceptsPlaced?.(def) ? (kenzou(s) ?? []).filter((z) => isHostile(A, s.actors[z.ownerId] ?? A)) : null, mono = (aim) => (kz?.length ? kz.filter((z) => { try { return this.m.spellTarget.placedSpellTargetProblem(s, A.id, z.id, def, { areaAim: { x: aim.x, y: aim.y } }) === null; } catch { return false; } }).map((z) => z.id) : []); // 範囲に入る相手の建造物も、一緒に壊す
    const pack = (aim, tag) => { const t = inside(aim); return { tag, pos: ar.declared ? { x: aim.x, y: aim.y } : undefined, targets: [...t.map((b) => b.id), ...mono(aim)], foes: t.filter((b) => isHostile(A, b)).length, friends: t.filter((b) => !isHostile(A, b)).length }; };
    if (ar.onSelf && ar.shape !== 'line' && ar.shape !== 'cone') {
      const q = pack(A.pos, 'me');
      return !sp.hurts || q.foes > 0 || sp.helps ? [q] : [];
    }
    const pts = new Map(), put = (p) => pts.set(cellKey(p), p);
    const reach = sp.range === null ? Infinity : sp.range + rb;
    for (const h of hs) {
      put(around(h));
      if (ar.shape === 'circle' || ar.shape === 'square') {
        for (const g of hs) if (g !== h) put({ x: Math.round((h.pos.x + g.pos.x) / 2), y: Math.round((h.pos.y + g.pos.y) / 2) });
        const r = Math.max(1, Math.floor(ar.size));
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const k of [1, r]) put({ x: h.pos.x + dx * k, y: h.pos.y + dy * k });
      }
    }
    if (!sp.hurts) for (const b of allies) put(around(b));
    { const oki = mannaka(this, s, A, def, reach); if (oki) { pts.clear(); for (const p of oki) put(p); } } // 行動原理で場所を決めた時は、その中だけ
    const seen = new Map();
    for (const p of pts.values()) {
      if ((ar.shape === 'circle' || ar.shape === 'square') && dist(p, A.pos) > reach + 1e-9) continue;
      if (s.board && (p.x < 0 || p.y < 0 || p.x >= s.board.cols || p.y >= s.board.rows)) continue;
      const q = pack(p, ''), score = sp.hurts ? q.foes * 10 - (sp.tekidake ? 0 : q.friends * 12) : q.friends * 10 - q.foes * 5;
      const ten = mazeTen(def, q) ?? score; if (ten <= 0) continue;
      const k = q.targets.slice().sort().join('+'), old = seen.get(k);
      if (!old || dist(p, A.pos) < old.d) seen.set(k, { ...q, tag: `${k}`, score: ten, d: dist(p, A.pos) });
    }
    return [...seen.values()].sort((a, b) => b.score - a.score).slice(0, 4);
  }

  /** 3×3マスや1マスなど、マスの組を選ぶ呪文の候補 */
  cellPatterns(s, A, def, sp, hs, rb) {
    const cp = sp.cellsPick, out = [], n = cp.max, seen = new Set();
    const r = rangeOf(def), reach = r === null ? Infinity : r + rb;
    const okCell = (c) => c.x >= 0 && c.y >= 0 && c.x < s.board.cols && c.y < s.board.rows && !s.board.blocked.includes(cellKey(c)) && (reach <= 1 ? Math.max(Math.abs(c.x - A.pos.x), Math.abs(c.y - A.pos.y)) <= 1 : dist(c, A.pos) <= reach + 1e-9) && (cp.anyCell || this.m.placed.isFreeCell(s, c));
    const oki = kumiErabi(this, s, A, def, cp, hs, okCell); if (oki) return oki; // 味方の得になる物と、行動原理で場所を決めた物
    const add = (cells, tag) => {
      if (cells.length < cp.min || !cells.every(okCell)) return;
      const k = cells.map(cellKey).sort().join(' '); if (seen.has(k)) return; seen.add(k);
      const set = new Set(cells.map(cellKey)), t = Object.values(s.actors).filter((b) => isUp(b) && set.has(cellKey(b.pos)));
      out.push({ cells, targets: t.map((b) => b.id), tag, foes: t.filter((b) => isHostile(A, b)).length, me: t.includes(A) });
    };
    if (cp.kind === 'path') {
      for (const h of hs) for (let len = cp.min; len <= cp.max; len++) {
        const cells = []; let p = { ...A.pos };
        for (let i = 0; i < len; i++) { p = { x: p.x + Math.sign(h.pos.x - p.x), y: p.y + Math.sign(h.pos.y - p.y) }; cells.push(p); }
        const k = `${h.id}~${len}`; if (cells.some((c) => c.x === h.pos.x && c.y === h.pos.y)) continue; out.push({ cells, targets: [h.id], tag: k, foes: 1, me: false });
      }
      return out.slice(0, 6);
    }
    if (cp.shape === 'square') {
      const k = Math.round(Math.sqrt(n)), blk = (x0, y0) => { const c = []; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) c.push({ x: x0 + i, y: y0 + j }); return c; };
      for (const h of hs) for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) add(blk(h.pos.x - i, h.pos.y - j), `${h.id}#${i}${j}`);
      const mid = (k - 1) / 2;
      out.forEach((q) => { const c = { x: q.cells[0].x + mid, y: q.cells[0].y + mid }; q.score = q.foes * 10 + (q.me ? 3 : 0) - Math.min(...hs.map((h) => dist(h.pos, c))) - 0.1 * dist(c, A.pos); });
      return out.sort((a, b) => b.score - a.score).slice(0, 3);
    }
    if (cp.kind === 'dash') { // 走り抜ける技: 向きと長さの組ごとに、止まれる所だけを出す。多く巻き込み、止まった後に囲まれない物から
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const c = []; for (let i = 1; i <= n; i++) { const p = { x: A.pos.x + dx * i, y: A.pos.y + dy * i }; if (!okCell(p)) break; c.push(p); if (c.length >= cp.min && !this.m.board.occupantsAt(s, p).some((b) => b.id !== A.id)) add([...c], `${dx}${dy}x${i}`); } }
      out.forEach((q) => { const e = q.cells.at(-1); q.score = q.foes * 10 - q.cells.length * 0.1 - (q.foes ? 0 : Math.min(...hs.map((h) => dist(h.pos, e)))); });
      return out.sort((a, b) => b.score - a.score).slice(0, 4);
    }
    if (cp.shape === 'line') {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const c = []; for (let i = 1; i <= n; i++) c.push({ x: A.pos.x + dx * i, y: A.pos.y + dy * i }); add(c.filter((p) => p.x >= 0 && p.y >= 0 && p.x < s.board.cols && p.y < s.board.rows), `${dx}${dy}`); }
      return out.filter((q) => q.foes > 0 || !sp.hurts).sort((a, b) => b.foes - a.foes).slice(0, 3);
    }
    if (n === 1) {
      if (cp.anyCell) { for (const h of hs) add([around(h)], h.id); if (jibunNi(s, A, def)) add([around(A)], 'me'); }
      else for (const h of hs) { const c = this.freeNear(s, h.pos, 1, kabeSaki(this, s, A, def, h), okCell)[0]; if (c) add([c], `n${h.id}`); }
      return out.slice(0, 4);
    }
    // 隣り合うマスや、ばらばらの数マス: 敵のそば(空きマスが要る時は、敵と自分の間)に並べる
    for (const h of hs) { const c = cp.anyCell ? [around(h), ...this.ring(h.pos)] : this.freeNear(s, h.pos, n, kabeSaki(this, s, A, def, h), okCell); add((cp.shape === 'connected' ? this.connected(c.filter(okCell), n) : c.filter(okCell)).slice(0, n), h.id); }
    return out.slice(0, 3);
  }
  ring(p) { const o = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) o.push({ x: p.x + dx, y: p.y + dy }); return o; }
  freeNear(s, p, n, from, ok) { const o = []; for (let r = 1; r <= 3 && o.length < n * 2 + 2; r++) for (let x = p.x - r; x <= p.x + r; x++) for (let y = p.y - r; y <= p.y + r; y++) if (Math.max(Math.abs(x - p.x), Math.abs(y - p.y)) === r && ok({ x, y })) o.push({ x, y }); return o.sort((a, b) => dist(a, p) + 0.3 * dist(a, from) - dist(b, p) - 0.3 * dist(b, from)); }
  connected(cells, n) { for (const c of cells) { const got = [c], left = cells.filter((y) => y !== c); while (got.length < n) { const i = left.findIndex((y) => got.some((g) => Math.abs(g.x - y.x) + Math.abs(g.y - y.y) === 1)); if (i < 0) break; got.push(left.splice(i, 1)[0]); } if (got.length >= n) return got; } return []; }

  /** 転移や歩みの呪文、マスを1つ選ぶ呪文の行き先 */
  castCells(s, A, def, sp, hs, rb) {
    const steps = this.m.spellG7.stepsOf(def), mv = steps.find((e) => e.type === 'move' && (e.mode === 'teleport' || e.mode === 'walk'));
    const R = (sp.cellRange ?? sp.range ?? 6) + (mv ? 0 : rb), cs = [];
    const lim = Math.min(12, Math.ceil(R));
    for (let dx = -lim; dx <= lim; dx++) for (let dy = -lim; dy <= lim; dy++) {
      const c = { x: A.pos.x + dx, y: A.pos.y + dy };
      if ((dx || dy) && Math.hypot(dx, dy) <= R + 1e-9 && c.x >= 0 && c.y >= 0 && c.x < s.board.cols && c.y < s.board.rows && !s.board.blocked.includes(cellKey(c)) && this.m.board.occupantsAt(s, c).length === 0) cs.push(c);
    }
    if (mv) { const w0 = mv.mode === 'walk' && kenzou(s) ? cs.filter(tooreru(s, A)) : cs, w = mv.mode === 'walk' && mv.straight !== false ? w0.filter((c) => { const x = Math.abs(c.x - A.pos.x), y = Math.abs(c.y - A.pos.y); return !x || !y || x === y; }) : w0, l = this.pickCells(s, A, w, hs, 4); // 歩く呪文は、石柱などを横切れない
      if (this.yuki) { const sg = mv.straight === true || mv.straight !== false && /直線/.test(def.effectText ?? ''), ok = sg ? w.filter((c) => { const x = Math.abs(c.x - A.pos.x), y = Math.abs(c.y - A.pos.y); return !x || !y || x === y; }) : w; for (const c of this.yuki(s, A, ok, def)) if (!l.some((q) => q.x === c.x && q.y === c.y)) l.push(c); } return l; }
    const oki = masuErabi(this, s, A, def, hs, cs); if (oki) return oki; // 場に残る物は、働きごとに置く所を選ぶ(okiba.js)
    const near = (p) => cs.slice().sort((a, b) => dist(a, p) - dist(b, p))[0];
    const got = new Map(); for (const h of hs) { const c = near(h.pos); if (c) got.set(cellKey(c), c); } const c = near(A.pos); if (c) got.set(cellKey(c), c);
    return [...got.values()].slice(0, 3);
  }

  /** 「行動権を使わずに発動してよい」と提案されている呪文(自動効果、クリティカルなど) */
  offers(s, A) {
    const out = [];
    for (const o of s.passiveOffers ?? []) {
      if (o.actorId !== A.id) continue;
      const def = s.spells[o.spellId]; if (!def) continue;
      const free = o.cause;
      const got = []; this.shapes(s, A, def, specOf(this.m, def), this.hostiles(s, A), { freeCast: free }, got, 'offer'); out.push(...got.slice(0, 3).map((c) => ({ ...c, key: `f:${c.key}` })));
    }
    return out;
  }

  activates(s, A, hs = this.hostiles(s, A), when = 'turn', calm = false) {
    const out = [], m = this.m, allies = this.allies(s, A);
    for (const e of A.equipment ?? []) (e.effectIds ?? []).forEach((fid, eff) => {
      const f = A.effects.find((x) => x.id === fid);
      (f?.activated ?? []).forEach((c, index) => {
        if (!c || (when !== 'turn' && !c.interrupt) || tomaru(A, null, c)) return;
        if (when === 'turn' && this.plain(A, c)) return;
        if ((c.effect ?? []).some((x) => x?.type === 'kindle') && (A.effects.some((x) => x.kindleNext && x.kindleItem === undefined) || !(A.spells ?? []).some((id) => /"type":"damage"/.test(JSON.stringify(s.spells[id]?.effect ?? ''))))) return; // 次に撃つ魔術を燃やす支度。もう済んでいる時と、撃つ魔術を持たない者には出さない
        if (calm && (c.attack || /"type":"damage/.test(JSON.stringify(c.effect ?? '')))) return;
        const cost = c.cost ?? {};
        if (this.actedTimes(s, A, e.item.id, eff) >= (cost.action || cost.mp || cost.hp || cost.consume ? 3 : 1)) return;
        if ((cost.mp ?? 0) > A.mp.now || (cost.hp ?? 0) >= A.hp.now || cost.action && A.economy.actionRight !== 'ready') return;
        if (cost.uses && (f.activatedUses?.[`${c.name}:${cost.uses.per}`] ?? 0) >= cost.uses.max) return;
        if (c.usesPerCombat !== undefined && (A.spellUses?.[`起動:${c.name}`] ?? 0) >= c.usesPerCombat) return;
        const cd = A.spellUses?.[`起動CD:${c.name}`]; if (cd !== undefined && s.round.number <= cd + (c.cooldown ?? 0)) return;
        if (cost.consume && !(this.held(s, A, cost.consume) > 0)) return;
        const scan = (c.effect ?? []).map((x) => x?.target).find((x) => x && typeof x === 'object' && x.scan === 'hostile');
        if (scan && !hs.some((h) => (scan.within === undefined || m.board.isInRange(s, A.id, h.id, scan.within)) && (!scan.withStatus || m.effects.hasStatus(s, h.id, scan.withStatus)))) return;
        const base = { t: 'act', a: A.id, itemId: e.item.id, eff, index }, tag = `act:${e.item.id}:${index}`;
        const inR = (b) => c.range === undefined || b.id === A.id || m.board.isInRange(s, A.id, b.id, c.range);
        const kui = kuiOf(c); if (kui) { for (const q of kuiCells(s, A, kui, hs)) if (q.tori || this.noHarm(s, A)) out.push({ key: `${tag}:${q.tag}`, ...base, cells: q.cells, targets: [], kui: q.v, tori: q.tori }); return; } // 次の番に落ちる大技は、置く所を自分で選ぶ
        if (c.cellsPick) {
          const t = c.target ?? (c.attack ? { who: 'hostile' } : null), side = t && (t.who === 'ally' ? allies.filter((b) => b.id !== A.id) : t.who === 'self' ? [A] : hs).filter(inR).sort((a, b) => dist(a.pos, A.pos) - dist(b.pos, A.pos));
          for (const q of this.cellPatterns(s, A, { range: c.range, effect: c.effect }, { cellsPick: { ...c.cellsPick, kind: c.precheck === 'dash-landing' ? 'dash' : 'free', anyCell: !c.cellsPick.empty }, hurts: true }, hs, 0)) {
            let ts = []; if (t) { ts = q.targets.filter((id) => side.some((b) => b.id === id)); if (!ts.length && t.who !== 'none') { if (!side.length) continue; ts = [side[0].id]; } } // 対象を空で渡すと、エンジンが射程の外の者を選んで断る
            out.push({ key: `${tag}:${q.tag}`, ...base, cells: q.cells, targets: ts });
          }
          return;
        }
        if (c.targetPick) { for (const b of c.targetPick.side === 'hostile' ? hs : allies) if (inR(b) && !this.never.has(`${tag}:${b.id}`) && !(c.targetPick.excludeSelf && b.id === A.id) && !(c.targetPick.lacksStatus && (m.effects.hasStatus(s, b.id, c.targetPick.lacksStatus) || b.effects.some((x) => x.name === c.targetPick.lacksStatus || x.name === `[${c.targetPick.lacksStatus}]`)))) out.push({ key: `${tag}:${b.id}`, ...base, targets: [b.id] }); return; }
        const t = c.target ?? (c.attack ? { who: 'hostile' } : null);
        if (!t) { out.push({ key: tag, ...base }); return; }
        const wp = c.attack ? A.weapons.find((w) => w.skill === (c.attack.weaponSkill ?? c.attack.skill)) : null;
        const pool = (t.who === 'hostile' ? hs : t.who === 'ally' ? allies.filter((b) => b.id !== A.id) : t.who === 'self' ? [A] : [...hs, ...allies]).filter((b) => inR(b) && (!t.named || t.named.includes(b.name)) && !(t.excludeSelf && b.id === A.id) && (c.range !== undefined || !wp || m.weaponReach.inWeaponReach(s, A.id, b.id, wp)) && (b.id === A.id || !isHostile(A, b) || !c.attack || m.board.canSee(s, A.id, b.id)) && (!c.requiresTargetStatus || m.effects.hasStatus(s, b.id, c.requiresTargetStatus)) && (!t.withStatus || m.effects.hasStatus(s, b.id, t.withStatus)) && (t.within === undefined || m.board.isInRange(s, A.id, b.id, t.within)) && (t.who === 'hostile' || this.canObey(s, b, c, hs)));
        if (!pool.length) return;
        if ((t.count ?? 1) > 1) { out.push({ key: `${tag}:all`, ...base, targets: pool.slice(0, t.count).map((b) => b.id) }); return; }
        const hiku = c.attack?.noAction && (c.attack.onHit ?? []).some((x) => x.type === 'move' && x.mode === 'pull');   // 引き寄せる攻撃(引き綱など)は、もう隣にいる相手には、その傷で倒せる時だけ。本物の記録では、4回に3回が隣の相手へのおまけの1d6だった
        for (const b of pool) if (!this.never.has(`${tag}:${b.id}`) && !(hiku && gapOf(A, b) < 1.5 && b.hp.now + (b.barriers ?? []).reduce((n, q) => n + (Number(q.value ?? q.amount ?? q.now ?? 0) || 0), 0) > avgDice(c.attack.damageDice))) out.push({ key: `${tag}:${b.id}`, ...base, targets: [b.id] });
      });
    });
    return out;
  }

  /** 武器で殴るのと何も変わらない技(再使用の間も、追加の効果も無い)。並べると、同じ手に読む回数が割れる */
  plain(A, c) { return !!c.attack && Object.keys(c.attack).length === 1 && !!c.attack.weaponSkill && !c.effect?.length && !c.cooldown && c.usesPerCombat === undefined && Object.keys(c.cost ?? {}).join() === 'action' && !c.requiresTargetStatus && !c.interrupt && A.weapons.some((w) => !w.unarmed && w.skill === c.attack.weaponSkill && (c.range === undefined || w.range >= c.range)); }
  /** 傷を与える働き(攻撃、ダメージ)を持つ手か */
  strikes(s, c) {
    if (c.t === 'cast') { const d = s.spells[c.spellId]; return !d || specOf(this.m, d).hurts || /"type":"(damage|attack|weaponAttack)/.test(JSON.stringify(d.effect ?? '')); }
    const A = s.actors[c.a], e = A?.equipment?.find((x) => x.item.id === c.itemId)?.effectIds?.[c.eff ?? 0], f = A?.effects.find((x) => x.id === e)?.activated?.[c.index ?? 0]; return !f || !!f.attack || /"type":"(damage|attack|weaponAttack)/.test(JSON.stringify(f.effect ?? ''));
  }
  /** 味方に技を使わせる技: その味方の技が届く所に敵がいるか */
  canObey(s, b, c, hs) {
    const o = (c.effect ?? []).find((x) => x?.type === 'commandAlly'); if (!o?.action) return true;
    for (const e of b.effects) for (const f of e.activated ?? []) if (f.name === o.action) { const r = f.range ?? b.weapons.find((w) => w.skill === f.attack?.weaponSkill)?.range; return r === undefined || hs.some((h) => this.m.board.isInRange(s, b.id, h.id, r)); }
    return true;
  }
  /** 使うと減る品の、今持っている数。分からない時は無い物として扱う */
  held(s, A, c) { const id = String(c.key ?? '').replace(/^id:/, ''); const b = A.inventory ?? A.bag ?? s.items?.[A.id] ?? null; if (Array.isArray(b)) { const x = b.find((y) => (y.id ?? y.itemId) === id || y.name === c.name); return Number(x?.count ?? x?.n ?? (x ? 1 : 0)); } if (b && typeof b === 'object') return Number(b[c.key] ?? b[id]?.count ?? b[id] ?? 0) || 0; return 0; }

  // ---- 動き ----
  reachOf(s, B) { let r = 0; for (const w of B.weapons) if (!w.unarmed || B.weapons.length === 1) r = Math.max(r, w.kind === 'melee' || w.kind === 'magic' ? Math.max(1.5, w.range) : w.range); return r || 1.5; }

  moves(s, A, hs = this.hostiles(s, A)) {
    if (A.casting) return [];
    const out = [], left = this.m.flow.remainingMove(s, A.id);
    if (left >= 1 && !(A.economy.movedThisTurn && left < 1.4 && (s.flow?.turnMove?.moves ?? 0) > 2)) {
      const cs = this.m.flow.reachableCells(s, A.id, false);
      for (const c of this.pickCells(s, A, cs, hs, 7)) out.push({ key: `mv:${cellKey(c)}`, t: 'move', a: A.id, to: { x: c.x, y: c.y } });
      this.hanareru(s, A, hs, cs, out);
    }
    const near = hs.length ? Math.min(...hs.map((h) => gapOf(A, h))) : Infinity;
    this.yokeru(s, A, hs, left, out); this.hiku(s, A, hs, left, out);
    if (A.economy.actionRight === 'ready' && !A.economy.actedThisTurn) {
      const lim = this.m.flow.sprintLimit(s, A.id);
      if (lim > left + 0.9) {
        const mine = this.reachOf(s, A), cs = this.m.flow.reachableCells(s, A.id, true).filter((c) => dist(c, A.pos) > left + 1e-6);
        // 全力で走る: 届かない相手に詰める時と、離れる時だけ候補に入れる
        const pick = this.pickCells(s, A, cs, hs, near > mine + left ? 3 : 2);
        for (const c of pick) out.push({ key: `run:${cellKey(c)}`, t: 'move', a: A.id, to: { x: c.x, y: c.y }, sprint: true });
      }
    }
    return out;
  }

  /** 離脱行動をしてから動く手。行動権を使う代わりに、そのターンの移動は機会攻撃を誘発しない。行動権は攻めに使う方が普段は良いので、隣の敵から受ける見込みの傷が、今の体力に対して大きい時だけ並べる */
  hanareru(s, A, hs, cs, out) {
    if (A.economy.actionRight !== 'ready' || A.economy.actedThisTurn || A.economy.movedThisTurn || !cs.length) return; const oa = this.oaNear(s, A, hs); let v = 0; for (const q of oa) v += q.v; if (!oa.length || v < (this.o?.disL ?? 0.2) * A.hp.now) return;
    let b = null, bv = -Infinity; for (const c of cs) { let near = Infinity, threat = 0; for (const h of hs) { const d = gapOf(A, h, c), r = this.reachOf(s, h); near = Math.min(near, d); threat += d <= r + 0.45 ? 1.2 : d <= r + 2.5 ? 0.6 : 0; } const x = near - 0.6 * threat - 0.02 * dist(c, A.pos); if (x > bv) { bv = x; b = c; } }
    if (b) out.push({ key: `dis:${cellKey(b)}`, t: 'move', a: A.id, to: { x: b.x, y: b.y }, dis: true });
  }
  /** 予告された大技の範囲から出る行き先。範囲の外だけで、役に立つ所を選ぶ。歩いて出られない時は、走って出る */
  yokeru(s, A, hs, left, out) {
    const X = abunai(s, A); if (!X || left < 1 && A.economy.actionRight !== 'ready') return; const inn = ataru(X, A.pos), has = new Set(out.map((c) => c.key)), put = (tag, c, more) => { const k = `${tag}:${cellKey(c)}`; if (!has.has(k)) out.push({ key: k, t: 'move', a: A.id, to: { x: c.x, y: c.y }, ...more }); };
    const safe = (sprint) => this.m.flow.reachableCells(s, A.id, sprint).filter((c) => !ataru(X, c)), w = left >= 1 ? safe(false) : [];
    if (w.length) { for (const c of this.pickCells(s, A, w, hs, 3)) put('mv', c); if (inn) put('mv', w.reduce((a, b) => (dist(b, A.pos) < dist(a, A.pos) ? b : a))); }
    else if (inn && A.economy.actionRight === 'ready' && !A.economy.actedThisTurn && this.m.flow.sprintLimit(s, A.id) > left + 0.9) { const r = safe(true); if (r.length) put('run', r.reduce((a, b) => (dist(b, A.pos) < dist(a, A.pos) ? b : a)), { sprint: true }); }
  }
  /** 歩いた道に水を引く者の行き先。水がつながって役に立つ道を2つまで足す */
  hiku(s, A, hs, left, out) {
    const name = left >= 1 && hs.length ? hikuMizu(A) : null; if (!name) return; const has = new Set(out.map((c) => c.key)), L = [], mine = this.reachOf(s, A);
    for (const c of this.m.flow.reachableCells(s, A.id, false)) { const near = Math.min(...hs.map((h) => gapOf(A, h, c))), v = mizuTen(s, A, name, c, hs); if (v > 0) L.push({ c, v: v - 0.06 * Math.max(0, near - mine) - 0.01 * dist(c, A.pos) }); }
    L.sort((a, b) => b.v - a.v); let n = 0; for (const { c } of L) { const k = `mv:${cellKey(c)}`; if (has.has(k)) continue; out.push({ key: k, t: 'move', a: A.id, to: { x: c.x, y: c.y } }); if (++n >= 2) break; }
  }

  /** A が c に立った時に、T が見えるか */
  seesFrom(s, A, c, T) { const p = A.pos; A.pos = { x: c.x, y: c.y }; try { return this.m.board.canSee(s, A.id, T.id); } finally { A.pos = p; } }

  /** 行き先の候補を、役に立つ理由ごとに選ぶ(詰める、間合いを保つ、離れる、有利な場に乗る) */
  /** その者が味方に掛ける呪文の、射程の真ん中の値(倒れた者を起こす呪文は除く)。無ければ 0 */
  aidOf(s, A) {
    const M = this.aidMemo ??= new Map(), k = A.id + ':' + (A.spells?.length ?? 0); let r = M.get(k); if (r !== undefined) return r; const L = [];
    for (const id of A.spells ?? []) { const d = s.spells[id]; if (!d || raises(d) || !/味方/.test(d.target ?? '') || /敵/.test(d.target ?? '')) continue; const g = rangeOf(d); if (g !== null && g > 1 && g < FAR) L.push(g); }
    L.sort((a, b) => a - b); r = L.length ? L[L.length >> 1] : 0; M.set(k, r); return r;
  }
  /** 支える相手。人が動かす味方を先に、次に一番近い味方 */
  pal(s, A) { let b = null, v = Infinity; for (const a of this.allies(s, A)) if (a.id !== A.id && isUp(a) && !a.summoner) { const d = dist(a.pos, A.pos) + (a.isPc ? 0 : 1000); if (d < v) { v = d; b = a; } } return b; }
  pickCells(s, A, cells, hs, max) {
    if (!cells.length) return [];
    if (!hs.length) return cells.slice(0, 1);
    const mine = this.reachOf(s, A), zones = this.zoneMap(s), got = new Map();
    const sr = Math.max(0, ...(A.spells ?? []).map((id) => { const d = s.spells[id]; if (!d) return 0; const sp = specOf(this.m, d); return sp.hurts ? sp.range ?? 0 : 0; }));
    const oa = this.oaNear(s, A, hs), oq = (this.o?.oaC ?? 8) / Math.max(4, A.hp.now); // 離れると受ける機会攻撃の傷を、マス数に直して引く(体力の全部を失う傷で8マスぶん)
    const mada = this.o?.r1P && !A.casting && this.noHarm(s, A) ? hs.map((h) => [h, this.ushi.todoku(s, h) + 0.05]).filter(([h, t]) => gapOf(A, h) > t) : []; // 攻められないターンに、相手が歩いて殴れる所へ自分から入らない
    const info = cells.map((c) => {
      let abu = 0; for (const [h, t] of mada) if (gapOf(A, h, c) <= t) abu++; let near = Infinity, threat = 0, hit = 0, oh = 0; for (const q of oa) if (gapOf(A, q.h, c) > q.r) oh += q.v;
      for (const h of hs) { const d = gapOf(A, h, c), r = this.reachOf(s, h); near = Math.min(near, d); if (d <= mine + 0.45) hit++; threat += d <= r + 0.45 ? 1.2 : d <= r + 2.5 ? 0.6 : 0; }
      return { c, near, threat, hit, oh, abu, z: zones.get(cellKey(c)) ?? 0, d: dist(c, A.pos) };
    });
    const best = (f) => { let b = null, v = -Infinity; for (const i of info) { const x = f(i) - oq * i.oh - 40 * i.abu; if (x > v && x > -900 && !got.has(cellKey(i.c))) { v = x; b = i; } } if (b) got.set(cellKey(b.c), b.c); };
    const h0 = hs.slice().sort((p, q) => gapOf(A, p) - gapOf(A, q));
    const down = this.fallen(s, A)[0], lift = down ? lifter(s, A) : null;
    if (lift) { const r = specOf(this.m, lift).range ?? 1; best((i) => -10 * Math.max(0, dist(i.c, down.pos) - r - 0.05) - (this.seesFrom(s, A, i.c, down) ? 0 : 6) + 0.3 * i.near - 0.5 * i.threat - 0.02 * i.d); } // 倒れた味方を起こせる所
    const aid = this.aidOf(s, A), pal = aid ? this.pal(s, A) : null;
    if (pal && !lift) best((i) => -2 * Math.max(0, dist(i.c, pal.pos) - aid - 0.05) + 0.3 * Math.min(8, i.near) - 0.5 * i.threat - 0.02 * i.d); // 相棒に、支える呪文の届く所
    if (this.ushi.on && this.ushi.is(s, A)) { const k = this.ushi.miru(s, A); best((i) => -this.ushi.son(s, A, i.c, k) - 0.01 * i.d); } // 後衛は、敵の届かない味方の後ろ
    if (this.guards(A)) { const al = this.allies(s, A).filter((b) => b.id !== A.id && isUp(b)); if (al.length) best((i) => 2 * Math.min(2, al.filter((b) => gapOf(A, b, i.c) <= 1.5).length) - 0.3 * i.near - 0.02 * i.d); } // 庇う者は、味方の隣へ
    best((i) => -gapOf(A, h0[0], i.c) - 0.05 * i.threat + 0.1 * i.z - 0.01 * i.d);                                   // 一番近い敵に詰める
    if (oa.length) best((i) => (i.oh ? -999 : 0) + (i.hit ? 2 : 0) + 2 * i.z - 0.3 * i.threat - 0.05 * i.d);           // 機会攻撃を受けずに動ける所
    best((i) => (i.hit ? 0 : -999) + i.near - 0.4 * i.threat + 0.3 * i.z - 0.02 * i.d);                              // 武器が届く範囲で、できるだけ離れる
    if (sr > 2) best((i) => (i.near <= sr ? 0 : -(i.near - sr) * 2) - 1.5 * i.threat + 0.2 * Math.min(i.near, sr) + 0.2 * i.z); // 呪文だけ届く所
    if (h0[1]) best((i) => -gapOf(A, h0[1], i.c) - 0.05 * i.threat + 0.1 * i.z);                                      // 二番目の敵に詰める
    best((i) => (i.hit ? 0 : -999) + 2 * i.z - 0.05 * i.d - 0.2 * i.threat);                                          // 届くまま、近くで場を替える
    best((i) => i.near - 0.3 * i.threat);                                                                             // 離れる
    if (h0.length > 1) best((i) => i.hit * 3 - 0.3 * i.threat + 0.2 * i.z);                                            // 複数に届く所
    return [...got.values()].slice(0, max);
  }
  /** 置かれた場。自分に良い場なら足し、悪い場なら引く(今は[潮溜まり]などの中立の場だけを、わずかな加点にする) */
  zoneMap(s) { const o = new Map(), X = yokoku(s); for (const z of s.placed ?? []) if (z.kind === 'zone' && !(X && z.untilTurnStart)) for (const c of z.cells ?? []) o.set(cellKey(c), 1); return o; }

  // ---- 割り込み ----
  /** 積まれた物が、ids の誰かにダメージを与えうるか。狙いの分からない物(範囲など)は、与えうると見る */
  hurts(top, ids, s) {
    const t = top.targets ?? [top.attack?.targetId ?? top.targetId].filter(Boolean), hit = !t.length || !ids?.length || t.some((x) => ids.includes(x)); if (!hit) return false; if (top.kind === 'attack') return true;
    const d = top.spellId ? s.spells[top.spellId] : null; return !!d?.damage || /"type":"(damage|areaHit|cellsHit|dashThrough|cartPush|sideBlast|weaponDamage|normalAttack|volley|spireStrike)"/.test(JSON.stringify([d?.effect, d?.modes, top.effect, top.trigger?.effect, top.payload]));
  }
  window(s, A) {
    const top = topOf(s), out = [{ key: 'pass', t: 'pass', a: A.id }], m = this.m;
    if (!top) return out;
    const own = top.ownerId === A.id || !isHostile(A, s.actors[top.ownerId] ?? A);
    if (!own) {
      const dz = m.attackDodge.canDeclareDodge(s, A, top); if (dz.ok) out.push({ key: 'dodge', t: 'dodge', a: A.id, free: dz.free === true && dz.lasting !== true });
      const md = top.kind === 'attack' ? m.attackDodge.canDeclareMartialDefense(s, A, top) : null;
      if (md?.ok && !(md.skill < 10)) out.push( // 成功率が1%の者には、行動権の無駄になる
        { key: 'martial', t: 'martial', a: A.id });
      if (m.shield.shieldsOf(A).length && m.shield.shieldBlocker(s, A, top) === null) out.push({ key: 'shield', t: 'shield', a: A.id });
      if (matsuKa(s, A) && A.economy.actionRight === 'ready') {
        if (top.kind === 'attack') { if (m.attackPower.physicalContestBlocker(s, A, top) === null && m.attackPower.contestWaitBlocker(s, A, top) === null) for (const w of A.weapons.slice(0, 2)) out.push({ key: `pc:${w.id}`, t: 'contest', a: A.id, weaponId: w.id }); }
        else if (top.kind === 'spell') for (const id of A.spells ?? []) if (m.attackPower.spellContestBlocker(s, A, top, id) === null && m.attackPower.contestWaitBlocker(s, A, top) === null) out.push({ key: `pcs:${id}`, t: 'contest', a: A.id, spellId: id });
      }
    }
    // 味方をこのラウンドの間だけ守る呪文は、その味方に害が届く時に唱える。窓は害のたびに開くので、敵の移動や回復に先に唱えても、MPと次の番の行動権を失うだけになる
    for (const c of this.casts(s, A, 'window')) if (!wards(s.spells[c.spellId]) || !own && this.hurts(top, c.targets, s)) out.push(c);
    for (const c of this.activates(s, A, undefined, 'window')) out.push(c);
    return out;
  }
}
