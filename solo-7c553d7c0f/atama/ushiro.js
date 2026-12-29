// 後衛の立ち位置。武器で殴らず、呪文や飛び道具で戦う者・支える者を、札の中身(武器・呪文・装甲)から見分けて、敵の手の届かない所、味方の後ろに立たせる。
// キャラや相手の名前では分けない。使う所: 先読みの点(value.js)、手の見当(search.js)、行き先の候補(moves.js)、作戦書の動き(sakusen.js の back)。
import { damageTable } from './kit.js';
import { isUp, isMain, isHostile, gapOf, dist, guards } from './engine.js';
import { abunai, ataru } from './yokoku.js';

/** 見分けの線。near: 近接の1回の見込みがこれ以上なら前衛。wari: 近接が、ほかの手のこの割合を超えたら前衛。arm: 物理装甲がこれ以上なら前に立てる */
const SEN = { near: 3.1, wari: 0.6, arm: 4 };
/** 先読みの点に足す重さ。npc: 支えるだけの味方、pc: 自分でも攻めるPC */
const OMOSA = { npc: 0.6, pc: 0.3 };

/** 番の終わりに、これだけ良くなるなら下がる(敵の届く所から出る時の差が、だいたい 0.5) */
const SAGARU = 0.2, OCHIRU = 3; // OCHIRU: 次の番に大技が落ちると予告された範囲に居る損。敵の手が届く損より、必ず大きい

export class Ushiro {
  /** on: PCの味方の側が考えている時だけ、点と候補に入れる(敵の読みは変えない) */
  constructor(moves) { this.moves = moves; this.m = moves.m; this.on = false; this.memo = new Map(); }
  /** 武器と呪文の顔ぶれから見て、後ろで戦う者か */
  gara(s, a) {
    const k = `${a.id}:${a.weapons.length}:${a.spells?.length ?? 0}:${a.armor.physical ?? 0}`; let r = this.memo.get(k); if (r !== undefined) return r;
    const t = damageTable(this.m, s, a), aid = this.moves.aidOf(s, a); let near = 0, far = aid ? Math.max(0, ...t.sup.map((o) => o.amt)) : 0;
    for (const o of t) { const v = o.dmg * o.hit; if (o.kind !== 'cast' && o.range <= 3) near = Math.max(near, v); else far = Math.max(far, v); }
    r = (a.armor.physical ?? 0) < SEN.arm && near < SEN.near && near <= SEN.wari * far && !guards(a); this.memo.set(k, r); return r;
  }
  /** 前に立つ味方がいる時の後衛か。一人の時は、後ろに立ちようが無いので違う */
  is(s, a) { return isMain(a) && this.gara(s, a) && this.tomo(s, a).length > 0; }
  tomo(s, a) { const o = []; for (const id in s.actors) { const b = s.actors[id]; if (b !== a && b.side === a.side && isMain(b) && isUp(b)) o.push(b); } return o; }
  walk(s, a) { try { return this.m.flow.moveStatus(s, a.id)?.base ?? 3; } catch { return 3; } }
  /** 敵が次の番に、歩いて近接を当てられる距離 */
  todoku(s, h) { let r = 1.5; for (const w of h.weapons) if (w.kind === 'melee' || w.kind === 'magic') r = Math.max(r, w.range); return r + this.walk(s, h); }
  /** 使い回す数字をまとめる(行き先を何十マスも比べる時に、数え直さない) */
  miru(s, a) {
    const tomo = this.tomo(s, a), foes = []; for (const id in s.actors) { const h = s.actors[id]; if (isUp(h) && isHostile(a, h) && !h.summoner) foes.push({ h, t: this.todoku(s, h), f: Math.min(Infinity, ...tomo.map((b) => gapOf(b, h))) }); }
    const aid = this.moves.aidOf(s, a); return { X: abunai(s, a), foes, aid, walk: aid ? this.walk(s, a) : 0, pal: aid ? this.moves.pal(s, a) : null };
  }
  /** c に立つ損。敵の届く所に居る事、味方より前に居る事、支える呪文が(次の番に歩いても)相棒に届かない事 */
  son(s, a, c = a.pos, k = this.miru(s, a)) {
    let z = k.X && ataru(k.X, c) ? OCHIRU : 0; for (const { h, t, f } of k.foes) { const d = gapOf(a, h, c); z += d <= t + 0.05 ? 0.5 + 0.5 * (t + 0.05 - d) / t : 0.03 * Math.max(0, t + 2 - d); if (d < f) z += 0.25; }
    if (k.pal) { const d = dist(c, k.pal.pos) - k.aid; if (d > 0) z += 0.05 * Math.min(d, k.walk) + 0.3 * Math.max(0, d - k.walk); }
    return z;
  }
  /** 番を終える前に、残りの移動で下がる手。大きく良くなるマスが在って、離れ際に斬られない時だけ返す */
  nokori(s, a) {
    if (a.casting || !this.is(s, a) || this.m.flow.remainingMove(s, a.id) < 1) return null; const k = this.miru(s, a), now = this.son(s, a, a.pos, k); if (now < SAGARU) return null;
    const L = []; for (const c of this.m.flow.reachableCells(s, a.id, false)) { const v = now - this.son(s, a, c, k); if (v >= SAGARU) L.push({ c, v: v - 0.01 * dist(c, a.pos) }); } L.sort((p, q) => q.v - p.v);
    for (const { c } of L.slice(0, 4)) { const e = this.m.flow.evaluateMove(s, a.id, { x: c.x, y: c.y }, false); if (e.ok && !e.opportunity?.length) return { key: `mv:${c.x},${c.y}`, t: 'move', a: a.id, to: { x: c.x, y: c.y } }; }
    return null;
  }
  /** 先読みの点に足す分(敵から見て得なので正) */
  ten(s) { let z = 0; for (const id in s.actors) { const a = s.actors[id]; if (a.side === 'pc' && isUp(a) && this.is(s, a)) z += (a.isPc ? OMOSA.pc : OMOSA.npc) * Math.min(1.5, this.son(s, a)); } return z; }
}
