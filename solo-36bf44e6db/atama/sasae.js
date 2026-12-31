// 支え手の道具。味方を支える者(攻める手を持たず、人が動かさない味方)が、番ごとに「誰が一番危ないか」「何が無駄か」を見る物。
// キャラや相手の名前では分けない。札の働きと盤の数字だけで見る。使う所: 作戦書の「番の決め方」(sakusen.js の Ba)、候補の絞り込み(yomite.js)。
import { damageTable, armorOf, spellWorth } from './kit.js';
import { isUp, isMain, isHostile, gapOf, dist } from './engine.js';
import { specOf } from './spec.js';

const TXT = new WeakMap();
/** 札の働き。okosu: 倒れた者を起こす / nenryou: 味方のMPを戻す / jiryoku: 自分のMPを戻す / shizume: 自分の抵抗を下げる / hansha: このラウンドだけの守り / kabe: 障壁 / iyasu: 治す */
export function hataraki(m, d) {
  let r = TXT.get(d); if (r) return r; const t = JSON.stringify([d.effect, d.modes]), sp = specOf(m, d), has = (x) => t.includes(`"type":"${x}"`), E = Array.isArray(d.effect) ? d.effect : [];
  r = {
    okosu: has('resurrect'), nenryou: E.some((e) => e.type === 'mp' && e.target === 'target' && !(Number(e.delta) < 0)), jiryoku: E.some((e) => e.type === 'mp' && e.target === 'caster' && !(Number(e.delta) < 0)), shizume: E.some((e) => e.type === 'resist' && e.target === 'caster' && Number(e.delta) < 0),
    hansha: E.length > 0 && E.every((e) => e.type === 'effect' && e.halveSingleTargetDamage && /^this/.test(String(e.duration))), kabe: has('barrier'), iyasu: has('heal'), flash: !!sp.flash, teki: !!sp.hurts,
  };
  TXT.set(d, r); return r;
}
/** 敵の次の1ターンに、b が受ける見込み。歩いて届く手だけを数え、行動権の要る手は一番痛い1つ、要らない手も一番痛い1つを足す */
export function kiken(moves, s, b) {
  const m = moves.m, ap = Math.max(0, armorOf(m, s, b, false)), am = Math.max(0, armorOf(m, s, b, true)); // 装甲は、下げられても0で止まる(エンジンで確かめた)
  let z = 0;
  for (const id in s.actors) {
    const h = s.actors[id]; if (!isUp(h) || !isHostile(b, h) || h.castLockRounds > 0 && !h.weapons.length) continue; const g = gapOf(h, b), w = moves.ushi ? moves.ushi.walk(s, h) : 3; let x = 0, y = 0;
    for (const o of damageTable(m, s, h)) { if ((o.mp ?? 0) > h.mp.now + 2 || g > o.range + w + 0.05) continue; const v = Math.max(0.25 * o.dmg, o.dmg - (o.magic ? am : ap)) * o.hit; if (o.act) x = Math.max(x, v); else y = Math.max(y, v); }
    z += x + y;
  }
  return z;
}
/** 受けられる分(体力と障壁) */
export const uke = (b) => Math.max(1, b.hp.now + (b.barriers ?? []).reduce((t, x) => t + (Number(x.remaining) || 0), 0));
/** 立っている味方(自分は除く)を、危ない順に。r は、敵の1ターンの見込み ÷ 受けられる分 */
export function abunaiJun(moves, s, A) {
  const o = []; for (const id in s.actors) { const b = s.actors[id]; if (b !== A && b.side === A.side && isMain(b) && isUp(b)) { const d = kiken(moves, s, b); o.push({ b, d, r: d / uke(b) }); } }
  return o.sort((x, y) => (y.b.isPc ? 0.15 : 0) + y.r - (x.b.isPc ? 0.15 : 0) - x.r);
}
/** この番の後、同じラウンドのうちに動く敵がいるか */
export const ato = (s, A, who = (b) => isHostile(A, b)) => { const R = s.round, i = R.order.indexOf(A.id); return i >= 0 && R.order.slice(i + 1).some((id) => s.actors[id] && isUp(s.actors[id]) && who(s.actors[id])); };
/** 攻める手のうち、一番効く物 */
export function kiki(moves, s, a, T) { let b = null, v = 0; const ap = T ? Math.max(0, armorOf(moves.m, s, T, false)) : 0, am = T ? Math.max(0, armorOf(moves.m, s, T, true)) : 0; for (const o of damageTable(moves.m, s, a)) { if (!o.act || (o.mp ?? 0) > a.mp.now + 2) continue; const x = Math.max(0.25 * o.dmg, o.dmg - (o.magic ? am : ap)) * o.hit; if (x > v) { v = x; b = o; } } return b && { ...b, v }; }
const iru = (A, n) => A.effects.some((e) => !e.suspended && String(e.name).includes(n));

/** 支え手が出しても無駄になる手か。先読みの点では差が小さすぎて見分けられない物だけを、決まりとして外す */
export function muda(moves, s, A, c, kind) {
  if (c.t !== 'cast' || c.a !== A.id) return false; const d = s.spells[c.spellId], utsusu = kind === 'window' && d?.effect?.some((e) => e.type === 'copy') ? s.stack.items.at(-1) : null;
  if (utsusu?.kind === 'spell') { // 味方の呪文を写す: 自分のターンを先に済ませる呪文は、写すと唱えた本人の分が流れる。攻めない小さな呪文は、写す代金の方が高い
    const t = s.spells[utsusu.spellId], o = s.actors[utsusu.ownerId]; if (t && o && !isHostile(A, o)) { const w = spellWorth(moves.m, t); if (JSON.stringify(t.effect ?? '').includes('takeTurnNow') || !(w.dmg > 0) && w.heal + w.barrier < 6) return true; }
  }
  if (kind === 'pre' && d && (d.keywords ?? []).some((k) => /^(瞬唱|刹那)/.test(String(k?.name ?? k)))) return true; // 開戦前: 要る時にその場で唱えられる物は、取っておく(このラウンドだけの守りや2ラウンドの壁は、効く前に切れる)
  const h = d && hataraki(moves.m, d); if (!h || h.okosu || h.teki) return false;
  const w = spellWorth(moves.m, d), ids = (c.targets ?? []).filter((x) => s.actors[x]), top = s.stack.items.at(-1);
  if (kind === 'turn') {
    if (h.hansha && !ato(s, A)) return true; // 敵がもう動き終わったラウンドだけの守り
    if (h.jiryoku) return A.mp.now > moves.mpTop(s, A) - 8; if (h.shizume) return A.resist.current < 5;
    if (h.flash && !h.nenryou && !(w.heal > 0 || w.barrier > 0)) { const b = s.actors[ids[0]]; let n = 0; for (const e of b?.effects ?? []) if (e.kind === 'status' && !e.suspended && e.name.includes('帯電')) n += e.stacks ?? 1; return !(b && b !== A && n >= 2 && /帯電|moveStatus|takeStatus/.test(JSON.stringify(d.effect))); } // 行動権の要らない小さな補助の埋め草
  }
  if (kind === 'window' && top) {
    const foe = isHostile(A, s.actors[top.ownerId] ?? A); if (c.stack || c.counter) return false;
    if (h.kabe || h.hansha) { if (!foe) return true; return ids.length > 0 && !moves.hurts(top, ids, s); } // 味方の手や、狙われていない者に張る壁
    if (h.jiryoku || h.shizume) return A.mp.now > 6 && A.resist.current < A.resist.cap - 1;
  }
  return false;
}
export { iru, dist };
