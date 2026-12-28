// 役職が空欄のPCの役職を、シートの中身(武器、呪文、体力、装甲)から決める。キャラの名前では分けない。
import { damageTable, spellWorth, bukiOf, naguru } from './kit.js';
import { hasKw, kwNum } from './spec.js';
import { guards, raises } from './engine.js';

const BU = /^(volley|normalAttack|weaponDamage)$/, bu = new WeakMap();
const steps = (d) => { let l = bu.get(d); if (l) return l; l = []; const w = (x) => { for (const e of x ?? []) { if (!e || typeof e !== 'object') continue; if (BU.test(e.type)) l.push(e); for (const k in e) if (Array.isArray(e[k])) w(e[k]); } }; w(d.effect); for (const q of d.modes ?? []) w(q.effect); bu.set(d, l); return l; };
/** 手の表。武器で攻める呪文(連射、踏み込んでの一撃)は、必中の決まった傷でなく、本人の武器の傷と当たる率にする。n は当てる回数で、装甲はそのつど引かれる */
/** 唱えると増える術式抵抗。刹那の呪文など、紙に+1と書いてある物は、規則では元の1と合わせて2になる */
export const teikou = (d) => (typeof d?.resist === 'number' ? d.resist : typeof d?.extraCost?.resist === 'number' ? d.extraCost.resist : 1);
export function hyou(m, s, a, T) {
  return T.map((o) => {
    if (o.kind !== 'cast') return o; const d = s.spells[o.id], st = d ? steps(d) : []; if (d) o = { ...o, resist: teikou(d), cd: o.cd || kwNum(d, 'クールダウン') || 0 }; if (!st.length) return o; const sk = st[0].attack?.weaponSkill ?? d.castRequires?.weaponSkill ?? d.requiresSkill, l = bukiOf(m, s, a);
    let w = null, v = -1; for (const x of sk ? l.filter((y) => y.skill === sk) : l) { const q = naguru(m, s, a, x), z = q.hit * q.dmg; if (z > v) { v = z; w = { ...q, w: x }; } } if (!w) return null;
    let n = 0, moto = 0, bai = 0; for (const e of st) { const q = (e.damageMult ?? 1) * (e.times ?? 1); n += e.times ?? 1; bai += q; moto += 5 * q; } return { ...o, dmg: Math.max(0, o.dmg - moto) + bai * w.dmg, hit: w.hit, pierce: w.w.pierce ?? 0, magic: false, n, range: Math.max(o.range, w.w.kind === 'melee' ? 1.5 : Math.min(w.w.range, 10)) };
  }).filter(Boolean);
}
/** 装甲を引いて、当たる率を掛けた傷 */
export const net = (o, arm) => o.hit * Math.max(0.25 * o.dmg, o.dmg - (o.n ?? 1) * Math.max(0, arm - o.pierce));

/** 役職の id。数字の線は、今の12人のシートを並べて引いた */
export function suitei(moves, s, a) {
  const m = moves.m, T = hyou(m, s, a, damageTable(m, s, a)), phys = Math.max(0, (a.armor.physical ?? 0) + (a.armor.general ?? 0)), hp = a.hp.max, ten = (o) => net(o, 1.5); let near = 0, far = 0, farR = 0, buki = 0, jumon = 0, chi = 0, ashi = 0, tomeru = 0, sasae = 0;
  for (const o of T) { if (!o.act || o.kind === 'cast' && hasKw(s.spells[o.id], '消尽')) continue; const v = ten(o); if (o.range <= 3) near = Math.max(near, v); else if (v > far) { far = v; farR = o.range; } }
  for (const o of T) if (o.act && o.range > 3) { const d = o.kind === 'cast' ? s.spells[o.id] : null, w = !d || /"type":"(normalAttack|volley|weaponDamage)"/.test(JSON.stringify([d.effect, d.modes])); if (w) buki = Math.max(buki, ten(o)); else jumon = Math.max(jumon, ten(o)); }
  for (const id of a.spells ?? []) {
    const d = s.spells[id]; if (!d) continue; const w = spellWorth(m, d), t = JSON.stringify(d.effect ?? ''); if (d.extraCost?.hp || d.extraCost?.hpExpr) chi++;
    if (/"type":"(takeTurnNow)"/.test(t) || /"type":"move"/.test(t) && /caster|self/.test(t) && !w.sp.hurts) ashi++; if (/"mode":"pull"|"type":"reelIn"|鈍足|拘束|沈黙|朦朧|麻痺|緋鎖/.test(t)) tomeru++;
    if ((w.heal > 0 || w.barrier > 0) && w.sp.kind !== 'self' && !raises(d)) sasae++;
  }
  const tate = m.shield.shieldsOf(a).length > 0;
  if (guards(a) || tate && phys >= 4 && near < 6) return 'warden';
  if (near >= 3 && (near >= 0.75 * far || phys >= 4)) return phys >= 4 || hp >= 24 ? (ashi >= 2 ? 'diver' : 'juggernaut') : 'skirmisher';
  if (sasae >= 4 && far < 4) return 'enchanter'; if (buki >= 3 && buki >= jumon) return 'marksman'; if (chi >= 3) return 'battlemage'; if (tomeru >= 3 && far < 5) return 'catcher';
  return hp <= 10 ? 'artillery' : 'burst';
}
