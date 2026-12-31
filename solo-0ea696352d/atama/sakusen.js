// 作戦書の読み手。キャラごとの「筋」(続けて打つ順)を、先読みと早指しへ渡す。
// 先読みは筋を先に試し、ほかの手より損なら捨てる。作戦書が無い者は、土台の頭脳だけで動く。
//
// 足す手順: 1) sakusen/<荷物の characters の鍵>.js を書く(見本は juris.js)  2) 下の BOOKS に1行足す
import juris from './sakusen/juris.js';
import kain from './sakusen/kain.js';
import { specOf, rangeOf } from './spec.js';
import { capOf, armorOf, skillOf, spellWorth } from './kit.js';
import { gapOf, isUp } from './engine.js';
import { abunaiJun, kiken, uke, ato, iru, kiki, muda } from './sasae.js';
import { kuiOf, tsutau } from './yokoku.js';

export const BOOKS = [juris, kain];

/** 作戦書の条件と手順が見る「場」。書く人が使う言葉はここに全部ある */
export class Ba {
  constructor(sak, s, A) { this.sak = sak; this.s = s; this.A = A; this.m = sak.m; this.hs = sak.policy.foes(s, A); this.T = this.hs.length ? sak.policy.focus(s, A, this.hs) : null; }
  // ---- 見る物 ----
  /** ラウンド */ get round() { return this.s.round.number; }
  get hp() { return this.A.hp.now; }
  /** 残り体力の割合 */ get life() { return this.A.hp.now / Math.max(1, this.A.hp.max); }
  get mp() { return this.A.mp.now; }
  /** 術式抵抗の空き。0 で唱えられない */ get room() { return this.A.castLockRounds > 0 ? 0 : capOf(this.m, this.s, this.A) - this.A.resist.current; }
  /** 術式抵抗が上限に達していて、まだ限界詠唱を宣言していないか */ get full() { return !(this.A.castLockRounds > 0) && !this.A.limitCasting && !this.A.casting && this.A.resist.current >= capOf(this.m, this.s, this.A); }
  /** 行動権が残っているか */ get ready() { return this.A.economy.actionRight === 'ready'; }
  /** この番に、まだ動ける距離 */ get legs() { return this.A.casting ? 0 : this.m.flow.remainingMove(this.s, this.A.id); }
  /** 狙う相手までの距離 */ get far() { return this.T ? gapOf(this.A, this.T) : Infinity; }
  /** 敵対者を害せない約束の間か */ get calm() { return this.sak.moves.noHarm(this.s, this.A); }
  /** 一番傷ついている味方(自分は除く) */
  get mate() { let b = null; for (const a of Object.values(this.s.actors)) if (a.id !== this.A.id && a.side === this.A.side && isUp(a) && !a.summoner && (!b || (a.isPc ? 1 : 0) - a.hp.now / a.hp.max > (b.isPc ? 1 : 0) - b.hp.now / b.hp.max)) b = a; return b; }
  /** 支える相手(人が動かす味方を先に見る) */ get pal() { return this.sak.moves.pal(this.s, this.A); }
  /** 倒れていて、起こす呪文を待っている味方 */ get down() { return this.sak.moves.fallen(this.s, this.A)[0] ?? null; }
  /** 立っている味方を危ない順に({ b, d: 敵の1ターンの見込み, r: それ ÷ 受けられる分 }) */ get jun() { return this._jun ??= abunaiJun(this.sak.moves, this.s, this.A); }
  /** 自分が、敵の次の1ターンに倒されそうな割合 */ get jibun() { return kiken(this.sak.moves, this.s, this.A) / uke(this.A); }
  /** その者が、この番の後の同じラウンドに動くか */ later(who) { return !!who && ato(this.s, this.A, (b) => b.id === who.id); }
  iru(who, name) { return !!who && iru(who, name); }
  /** その者の、狙う相手に一番効く手({ kind, dmg, magic, range, mp, v }) */ kiki(who) { return who ? kiki(this.sak.moves, this.s, who, this.T) : null; }
  /** その者の呪文1つの、狙う相手への見込み */ waza(who, id) { const d = this.s.spells[id]; if (!d || !this.T) return null; const w = spellWorth(this.m, d), v = w.dmg > 0 ? Math.max(0.25 * w.dmg, w.dmg - Math.max(0, armorOf(this.m, this.s, this.T, w.magic))) : 0; return { v, magic: w.magic, mp: w.sp.mp }; }
  walk(who) { return this.sak.moves.ushi.walk(this.s, who); }
  top(who) { return this.sak.moves.topOf(who); }
  mpTop(who) { return this.sak.moves.mpTop(this.s, who); }
  stacks(who, name) { let n = 0; for (const e of who?.effects ?? []) if (!e.suspended && (e.name === name || e.name === `[${name}]`)) n += e.stacks ?? 1; return n; }
  armor(who, magic) { return armorOf(this.m, this.s, who, magic); }
  skill(name) { return skillOf(this.m, this.s, this.A, name); }
  /** 名前の付いた場(潮溜まりなど)の上にいるか */
  on(who, name) { for (const z of this.s.placed ?? []) if (z.kind === 'zone' && String(z.name).includes(name)) for (const c of z.cells ?? []) if (c.x === who.pos.x && c.y === who.pos.y) return true; return false; }
  /** 自分より先に、次の番が来るか */
  before(who) { return (this.A.speed ?? 0) > (who?.speed ?? 0); }
  has(id) { return (this.A.spells ?? []).includes(id); }
  /** 呪文の射程。距離を見ない物は大きい数、持っていない物は 0 */ reach(id) { const d = this.has(id) && this.s.spells[id]; return d ? rangeOf(d) ?? 1 : 0; }
  /** c に立った時に、相手が見えるか */ sees(c, who) { return this.sak.moves.seesFrom(this.s, this.A, c, who); }
  /** 技が今、再使用待ちでないか */
  cool(name, cd) { const t = this.A.spellUses?.[`起動CD:${name}`]; return t === undefined || this.round > t + cd; }

  // ---- 手を作る物。作れない時は null ----
  /** 呪文を唱える。to: 狙う者(省くと狙う相手) */
  cast(id, { to = this.T, pick = null } = {}) {
    const { s, A, m } = this, def = s.spells[id]; if (!def || !this.has(id) || A.casting) return null;
    const sp = specOf(m, def); if (sp.mp > A.mp.now || this.calm && sp.harmful) return null;
    const V = this.sak.moves, G = V.reserve(s, A); if (G && !V.leaves(A, def, sp, G) || A.side === 'foe' && sp.mp > 0 && !tsutau(A, def) && V.drains?.(s, A, def, this.hs)) return null; // 燃料を切らす手は、筋でも出さない
    if (m.spell.castBlocker(s, A.id, id, {}) !== null) return null;
    const out = []; this.sak.moves.shapes(s, A, def, sp, this.hs, {}, out, 'turn'); if (!out.length) return null;
    if (pick) return pick(out, this) ?? null;
    return out.find((c) => !c.overflow && ((c.targets ?? []).includes(to?.id) || c.weaponTarget && c.targets?.includes(to?.id))) ?? (sp.kind === 'single' && sp.count <= 1 ? null : out[0]);
  }
  /** 「行動権なしで唱えてよい」と出ている呪文を唱える */
  offered(id) { return this.sak.moves.offers(this.s, this.A).find((c) => c.spellId === id) ?? null; }
  /** 装備の技を使う。key: 品の id */
  tech(key, index = 0, to = this.T) { const l = this.sak.moves.activates(this.s, this.A, this.hs, 'turn', this.calm).filter((c) => c.itemId === key && c.index === index && (this.A.side !== 'foe' || !this.sak.moves.drainsBy?.(this.s, this.A, c, this.hs))); return l.find((c) => (c.targets ?? []).includes(to?.id)) ?? l.find((c) => !c.targets?.length) ?? null; }
  /** 次の番に落ちる大技(場所を予告する物)を持っているか */
  get yari() { return this._yari ??= this.A.effects.some((e) => e.activated?.some((c) => kuiOf(c))); }
  /** その大技を、一番良い所に置く。min: 置く所の点の下限 */
  strike(min = 0) { if (!this.yari || this.calm) return null; const l = this.sak.moves.activates(this.s, this.A, this.hs, 'turn', this.calm).filter((c) => c.kui !== undefined && c.kui >= min); return l[0] ?? null; }
  /** 武器で攻撃する。skill: 武器の技能 */
  hit(skill = null) { if (this.calm || !this.T) return null; const l = this.sak.moves.attacks(this.s, this.A, [this.T]); return l.find((c) => !skill || this.A.weapons.find((w) => w.id === c.weaponId)?.skill === skill) ?? null; }
  /** 限界詠唱を宣言する(行動権は要らない。1〜3ラウンド呪文が唱えられなくなり、明けると抵抗が0に戻る) */
  hush() { return this.full ? { key: 'limit', t: 'limit', a: this.A.id } : null; }
  /** 狙う相手から r マス以内へ寄る。もう届いている時は null */
  near(r) { return this.T && this.far > r + 0.05 && this.legs >= 1 ? this.sak.policy.approach(this.s, this.A, this.T, r, this.legs) : null; }
  /** 点の高いマスへ動く。score(マス, 今より前か) */
  go(score) {
    const { s, A } = this, left = this.legs; if (left < 1) return null; const cs = [], lim = Math.ceil(left);
    for (let dx = -lim; dx <= lim; dx++) for (let dy = -lim; dy <= lim; dy++) { const l = Math.hypot(dx, dy); if (!l || l > left + 1e-9) continue; const c = { x: A.pos.x + dx, y: A.pos.y + dy }; const v = score(c, l); if (v > -900) cs.push({ x: c.x, y: c.y, v }); }
    cs.sort((a, b) => b.v - a.v); return this.sak.policy.goTo(s, A, cs.slice(0, 6).map((c) => ({ x: c.x, y: c.y })));
  }
  /** 味方 who に r マスで届く所へ寄る。届く所のうち、敵の手が一番届きにくいマスを選ぶ。もう届いて見えている時は null(動かずに唱えて、残りの移動で下がる) */
  yoru(who, r) {
    if (!who) return null; const { s, A } = this, U = this.sak.moves.ushi, D = (c) => Math.hypot(c.x - who.pos.x, c.y - who.pos.y); if (D(A.pos) <= r + 0.05 && this.sees(A.pos, who)) return null;
    const k = U.miru(s, A); return this.go((c, l) => -Math.max(0, D(c) - r) * 3 - U.son(s, A, c, k) - 0.05 * l);
  }
  /** 敵の手の届かない、味方の後ろへ下がる。今より良くならない時は null */
  back(yoyuu = 0) {
    const { s, A } = this, U = this.sak.moves.ushi, k = U.miru(s, A), son = (c) => { let z = U.son(s, A, c, k); if (yoyuu) for (const { h, t } of k.foes) z += 0.05 * Math.max(0, t + yoyuu - gapOf(A, h, c)); return z; }, now = son(A.pos); // yoyuu: 敵の手の届く所から、さらに何マス余分に離れるか
    return this.go((c, l) => { const v = now - son(c) - 0.01 * l; return v > 0.02 ? v : -999; });
  }
  /** 走って(この番の行動権を使って)点の高いマスへ動く。歩いて足りる時は使わない */
  dash(score) {
    const { s, A } = this; if (!this.ready || A.casting || A.economy.actedThisTurn) return null; const lim = this.m.flow.sprintLimit(s, A.id); if (lim <= this.legs + 0.9) return null; let b = null, v = -Infinity;
    for (const c of this.m.flow.reachableCells(s, A.id, true)) { const l = Math.hypot(c.x - A.pos.x, c.y - A.pos.y), x = score(c, l); if (x > v && x > -900) { v = x; b = c; } }
    return b && Math.hypot(b.x - A.pos.x, b.y - A.pos.y) > this.legs + 0.05 ? { key: `run:${b.x},${b.y}`, t: 'move', a: A.id, to: { x: b.x, y: b.y }, sprint: true } : null;
  }
  /** 間合いを r に近づけて動く。必ず1マスは動く */
  shift(r) { const T = this.T; return T ? this.go((c, l) => { const d = gapOf(this.A, T, c); return d < 0.9 ? -999 : -Math.abs(d - r) - 0.08 * l; }) : null; }
  end() { return { key: 'end', t: 'end', a: this.A.id }; }
}

export class Sakusen {
  constructor({ moves, policy, m, keys = null, books = BOOKS }) { Object.assign(this, { moves, policy, m, keys, books }); this.memo = new Map(); }
  /** その者の作戦書。人が動かす駒には使わない */
  of(A) {
    if (A.isPc) return null; let b = this.memo.get(A.id); if (b !== undefined) return b;
    const k = this.keys?.[A.id]; b = this.books.find((x) => (k ? x.key === k : x.key === A.id || x.name === A.name)) ?? null; this.memo.set(A.id, b); return b;
  }
  /** 今の場面で考える筋 */
  lines(s, A) { const b = this.of(A); if (!b) return []; const q = new Ba(this, s, A); if (!q.T) return []; return b.lines.filter((l) => { try { return l.when(q); } catch { return false; } }); }
  /** 支え手の番の決め方(作戦書の ban)。上から順に見て、最初に出せた手を返す。ok(手) は、もう断られていないか・通るかを見る。作戦書に ban が無ければ null */
  ban(s, A, ok) {
    const b = this.of(A); if (!b?.ban || A.casting) return null; const q = new Ba(this, s, A);
    for (const [name, f] of b.ban) { let c = null; try { c = f(q); } catch { c = null; } if (c && ok(c)) return { name, c }; } return null;
  }
  /** 割り込みの決め方(作戦書の mado)。候補の中から選ぶ。決めない時は null */
  mado(s, A, cands) { const b = this.of(A); if (!b?.mado) return null; try { return b.mado(new Ba(this, s, A), cands, s.stack.items.at(-1)) ?? null; } catch { return null; } }
  /** 作戦書に「無駄を省く」と書いた者の、無駄な手 */
  muda(s, A, c, kind) { return !!this.of(A)?.ban && muda(this.moves, s, A, c, kind); }
  begin(s, A, line) { return { a: A.id, round: s.round.number, line, i: 0, k: 0 }; }
  /** 筋の次の手。通らない段は飛ばす。もう無ければ null */
  next(s, p) {
    const A = s.actors[p.a]; if (!A || !p.line || p.round !== s.round.number) return null; const st = p.line.steps, q = new Ba(this, s, A); if (!q.T) return null;
    while (p.i < st.length) {
      const x = st[p.i], many = typeof x === 'object', f = many ? x.do : x, most = many ? x.times ?? 1 : 1;
      if (p.k < most) { let c = null; try { if (!many || !x.while || x.while(q, p.k)) c = f(q); } catch { c = null; } if (c) { p.k++; return c; } }
      p.i++; p.k = 0;
    }
    p.line = null; return null;
  }
  /** 今の段がエンジンに断られた時に、次の段へ進める */
  skip(p) { p.i++; p.k = 0; }
}
