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
    let w = null, v = -1; for (const x of sk ? l.filter((y) => y.skill === sk) : l) { const q = naguru(m, s, a, x, false), z = q.hit * q.dmg; if (z > v) { v = z; w = { ...q, w: x }; } } if (!w) return null;
    let n = 0, moto = 0, bai = 0; for (const e of st) { const q = (e.damageMult ?? 1) * (e.times ?? 1); n += e.times ?? 1; bai += q; moto += 5 * q; } return { ...o, dmg: Math.max(0, o.dmg - moto) + bai * w.dmg, hit: w.hit, pierce: w.w.pierce ?? 0, magic: false, n, range: Math.max(o.range, w.w.kind === 'melee' ? 1.5 : Math.min(w.w.range, 10)) };
  }).filter(Boolean);
}
/** 装甲を引いて、当たる率を掛けた傷 */
export const net = (o, arm) => o.hit * Math.max(0.25 * o.dmg, o.dmg - (o.n ?? 1) * Math.max(0, arm - o.pierce));

/** 役職の id(yaku.js)。数字の線は、今の12人のシートを並べて引いた。シートだけでは見分けられない役職(デュエリスト、エグゼキューター)は返さないので、本人が選ぶ */
export function suitei(moves, s, a) {
  const m = moves.m, T = hyou(m, s, a, damageTable(m, s, a, false)), phys = Math.max(0, (a.armor.physical ?? 0) + (a.armor.general ?? 0)), hp = a.hp.max, ten = (o) => net(o, 1.5); let near = 0, far = 0, farR = 0, buki = 0, jumon = 0, tooku = 0, tame = 0;
  const N = { okosu: 0, chi: 0, ashi: 0, tomeru: 0, sasae: 0, nige: 0, iyasu: 0, modosu: 0, kubaru: 0, yobu: 0, oku: 0, yowaru: 0, kaesu: 0, soeru: 0 };
  for (const o of T) { const shou = o.kind === 'cast' && hasKw(s.spells[o.id], '消尽'); if (shou) { if (o.act && ten(o) >= 8) tame++; continue; } if (o.range >= 3 && ten(o) >= 2.5) tooku++; if (!o.act) continue; const v = ten(o); if (o.range <= 3) near = Math.max(near, v); else if (v > far) { far = v; farR = o.range; } } // tooku 離れて攻める手の数、tame 1度きりの重い手の数
  for (const o of T) if (o.act && o.range > 3) { const d = o.kind === 'cast' ? s.spells[o.id] : null, w = !d || /"type":"(normalAttack|volley|weaponDamage)"/.test(JSON.stringify([d.effect, d.modes])); if (w) buki = Math.max(buki, ten(o)); else jumon = Math.max(jumon, ten(o)); }
  for (const id of a.spells ?? []) {
    const d = s.spells[id]; if (!d) continue; if (raises(d)) N.okosu++; const w = spellWorth(m, d), t = JSON.stringify(d.effect ?? ''), z = JSON.stringify([d.effect, d.modes]), sp = w.sp, jibun = sp.kind === 'self' || sp.kind === 'none'; if (d.extraCost?.hp || d.extraCost?.hpExpr) N.chi++; // HPを払う
    if (/"type":"(takeTurnNow)"/.test(t) || /"type":"move"/.test(t) && /caster|self/.test(t) && !sp.hurts) N.ashi++; if (/"mode":"pull"|"type":"reelIn"|鈍足|拘束|沈黙|朦朧|麻痺|緋鎖/.test(t)) N.tomeru++; // 自分が動く、敵を止める
    if ((w.heal > 0 || w.barrier > 0) && sp.kind !== 'self' && !raises(d)) N.sasae++; if (w.heal > 0 && !raises(d) && sp.side !== 'hostile') N.iyasu++; if (/"type":"volley"[^}]*"move":[1-9]|"type":"move"[^}]*"(caster|self)".*"type":"normalAttack"/.test(z)) N.nige++; // 味方を支える、治す、撃ちながら動く
    if (w.mp > 0 && jibun) N.modosu++; if ((w.mp > 0 || w.resist > 0) && !jibun && !sp.hurts) N.kubaru++; if (/"type":"(summon|puppetCast)"/.test(z)) N.yobu++; if (/"type":"place(Zone|Field|Aura|Constructs)"/.test(z) || sp.area && sp.hurts) N.oku++; // MPを戻す、味方へ配る、呼び出す、置く・範囲
    if (sp.hurts && !(w.dmg > 0)) N.yowaru++; if (/"target":"(attacker|source)"/.test(z)) N.kaesu++; if (/"type":"(armNextShot|weaponEnchant|itemEnchant)"/.test(z)) N.soeru++; // 弱らせる、攻めてきた者へ返す、武器を強める
  }
  const tate = m.shield.shieldsOf(a).length > 0, katai = phys >= 4 || hp >= 24;
  if (a.side === 'foe') return guards(a) || tate && phys >= 4 && near < 6 ? 'warden' : near >= 3 && (near >= 0.75 * far || phys >= 4) ? (!katai ? 'skirmisher' : N.ashi >= 2 ? 'diver' : 'juggernaut') : N.sasae >= 4 && far < 4 ? 'enchanter' : buki >= 3 && buki >= jumon ? 'marksman' : N.chi >= 3 ? 'battlemage' : N.tomeru >= 3 && far < 5 ? 'catcher' : hp <= 10 ? 'artillery' : 'burst'; // 敵は、強さが変わらないように、前の10個の分け方のまま
  if (guards(a) || tate && phys >= 4 && near < 6) return N.kaesu >= 3 ? 'reflect' : 'warden';
  if (near >= 3 && (near >= 0.75 * far || phys >= 4)) { // 殴る人。離れて攻める手が3つあれば、近くでも遠くでも戦う
    if (tooku >= 3 && (katai || buki < 3)) return 'hybrid'; if (!katai) return tame ? 'assassin' : 'skirmisher';
    return N.ashi >= 2 ? 'diver' : N.tomeru >= 3 ? 'vanguard' : N.kaesu >= 2 ? 'reflect' : N.iyasu >= 3 ? 'draintank' : N.iyasu >= 2 ? 'bruiser' : 'juggernaut';
  }
  if (N.sasae >= 4 && (far < 4 || N.okosu && N.sasae >= 6)) return N.kubaru >= 3 ? 'battery' : 'enchanter'; // 倒れた味方を起こせて、支える呪文も多い人は、攻める呪文が強くても支え手
  if (buki >= 3 && buki >= jumon) return N.nige + N.ashi >= 2 ? 'kiter' : N.soeru >= 3 ? 'hypercarry' : farR >= 12 ? 'sniper' : 'marksman';
  if (N.chi >= 3) return 'bloodmage'; if (N.yobu >= 2) return 'summoner'; if (far < 5) { if (N.tomeru >= 3) return N.sasae >= 2 ? 'peeler' : 'catcher'; if (N.kubaru >= 3) return 'battery'; if (N.yowaru >= 4) return 'debuffer'; }
  return hp <= 10 ? 'artillery' : N.oku >= 4 ? 'control' : N.modosu >= 3 ? (hp >= 16 ? 'battlemage' : 'poke') : 'burst'; // 体力の少ない、大きく撃つ人 / 置いて狭める人 / MPを戻しながら撃ち続ける人 / 一気に撃つ人
}
