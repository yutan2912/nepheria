// 予告された大技(次の番に落ちる場所が先に見える物)と、水を引いて歩く者、体力が半分になると燃料が満ちる者を読む所。
// どれも持っていない相手の時は、ここの関数は全部 0 か null を返し、ほかの動きは1つも変わらない。
import { avgDice, naOf } from './spec.js';
import { isUp, isHostile, dist } from './engine.js';

const key = (x, y) => `${x},${y}`, NAI = null;
const walk = (l, f) => { for (const e of Array.isArray(l) ? l : l ? [l] : []) if (e && typeof e === 'object') { f(e); for (const k of ['do', 'then', 'else', 'steps', 'effect', 'effects']) if (e[k]) walk(e[k], f); } };

// ---- 落ちる場所 ----
/** ダメージの手順から、落ちる範囲を読む。戻りは { r: 半径, zone: つながる場の名前, dice, magic } か null */
const yomi1 = new WeakMap();
export function ochiru(steps) {
  if (!steps || typeof steps !== 'object') return NAI; let v = yomi1.get(steps); if (v !== undefined) return v; v = NAI;
  walk(steps, (e) => { if (v || e.type !== 'cellsHit' || !(e.radius || e.linkedZone)) return; v = { r: Number(e.radius ?? 0), zone: e.linkedZone ?? null, dmg: avgDice(e.dice), kan: (e.sub ?? []).some?.((x) => String(x).includes('感電')) ?? false, magic: e.main === 'magic', cell: Array.isArray(e.cells) ? e.cells[0] ?? null : null }; });
  yomi1.set(steps, v); return v;
}
/** 名前の付いた場を、つながり(斜めも隣)ごとに分ける。戻りは マス → 組の番号 と、組ごとのマス */
function kumiwake(s, name) {
  const all = new Map(); for (const z of s.placed ?? []) if (z.kind === 'zone' && z.name === name) for (const c of z.cells ?? []) all.set(key(c.x, c.y), c);
  const at = new Map(), sets = [];
  for (const [k0, c0] of all) { if (at.has(k0)) continue; const n = sets.length, q = [c0], set = new Set([k0]); at.set(k0, n); for (const c of q) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = key(c.x + i, c.y + j); if (all.has(k) && !at.has(k)) { at.set(k, n); set.add(k); q.push(all.get(k)); } } sets.push(set); }
  return { at, sets };
}
const wakeMemo = new WeakMap();
export function mizu(s, name) { const p = s.placed; if (!p) return { at: new Map(), sets: [] }; let m = wakeMemo.get(p); if (!m || m.n !== p.length) wakeMemo.set(p, m = { n: p.length }); return m[name] ??= kumiwake(s, name); }
/** c に突き立てた時に、つながる場のマス全部 */
/** そのマスに、その名の水が在るか */
export const mizuNoUe = (s, name, c) => mizu(s, name).at.has(key(c.x, c.y));
export function tsunagari(s, name, c) { const { at, sets } = mizu(s, name), n = new Set(); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = at.get(key(c.x + i, c.y + j)); if (k !== undefined) n.add(k); } return [...n].map((k) => sets[k]); }
const inKui = (q, x, y) => Math.hypot(x - q.cell.x, y - q.cell.y) <= q.r + 1e-9 || q.sets.some((t) => t.has(key(x, y)));

/** 今、予告されている物の一覧。無ければ null */
const memo = new WeakMap();
export function yokoku(s) {
  const l = s.scheduled; if (!l?.length) return NAI; let v = memo.get(s); if (v !== undefined) return v; v = NAI;
  for (const q of l) { if (q.when !== 'turnStart') continue; const o = ochiru(q.effect); if (!o?.cell || !s.actors[q.ownerId]) continue; (v ??= []).push({ ...o, owner: q.ownerId, round: q.round, sets: o.zone ? tsunagari(s, o.zone, o.cell) : [] }); }
  memo.set(s, v); return v;
}
/** A に落ちる物だけ */
export function abunai(s, A) { const l = yokoku(s); if (!l) return NAI; const o = l.filter((q) => isUp(s.actors[q.owner]) && isHostile(s.actors[q.owner], A)); return o.length ? o : NAI; }
export const ataru = (l, c) => l.some((q) => inKui(q, c.x, c.y));
/** その者に、落ちるまでにもう1度番が来るか */
export function maeni(s, q, b) {
  const R = s.round, o = R.order, i = o.indexOf(b.id), w = o.indexOf(q.owner); if (i < 0) return false;
  if (R.phase !== 'turns') return true; if (R.number >= q.round) return i >= R.activeIndex && i < w; return i >= R.activeIndex && !R.done?.includes(b.id) || i < w;
}
/** 範囲に残ったまま落ちた時の損の見当(勝ち目の対数) */
export function son(l, b, c = b.pos) { let z = 0; for (const q of l) if (inKui(q, c.x, c.y)) { const d = Math.max(0.25 * q.dmg, q.dmg - 1.5), hp = Math.max(3, b.hp.now); z += 1.9 * Math.min(1.2, d / hp) + (d >= hp ? 1.2 : 0); } return z; }
/** 予告された物の、勝ち目への重み(敵から見て良い物が正)。避ける番が残っている者の分は小さく見る */
export function omosa(s, armor) {
  const l = yokoku(s); if (!l) return 0; let z = 0;
  for (const q of l) {
    const O = s.actors[q.owner]; if (!isUp(O)) continue;
    for (const b of Object.values(s.actors)) {
      if (!isUp(b) || !isHostile(O, b) || !inKui(q, b.pos.x, b.pos.y)) continue; let c = 0; for (const e of b.effects) if (naOf(e.name) === '帯電' && !e.suspended) c = e.stacks ?? 1;
      let hp = b.hp.now; for (const y of b.barriers ?? []) hp += 0.7 * (Number(y.remaining) || 0); const d = Math.max(0.25 * q.dmg, q.dmg - armor(b, q.magic)) + c;
      z += (O.side === 'foe' ? 1 : -1) * (maeni(s, q, b) ? 0.12 : 1) * (1.9 * Math.min(1.2, d / Math.max(3, hp)) + (d >= hp ? 1.2 : 0)) * (b.isPc || b.side === 'foe' ? 1 : 0.5);
    }
  }
  return z;
}

/** k の大技を c に落とす時の、落ちる範囲(ataru に渡す形) */
export const kuiHani = (s, k, c) => [{ r: k.r, zone: k.zone, cell: { x: c.x, y: c.y }, sets: k.zone ? tsunagari(s, k.zone, c) : [] }];

// ---- 突き立てる所の候補 ----
/** 起動する技が、次の番に落ちる大技か */
const yomi2 = new WeakMap();
export function kuiOf(c) { let v = yomi2.get(c); if (v !== undefined) return v; v = NAI; walk(c.effect, (e) => { if (e.type === 'schedule' && e.when === 'ownerTurnStart') v = ochiru(e.do) ?? v; }); if (v) v = { ...v, range: Number(c.range ?? 6) }; yomi2.set(c, v); return v; }
/** 人の集まる所、水がつながって遠くまで届く所、逃げにくい所。多くても max 個 */
export function kuiCells(s, A, k, hs, max = 3) {
  const B = s.board, no = new Set(B.blocked), seen = new Map(), R = Math.ceil(k.range);
  for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) {
    if (Math.hypot(dx, dy) > k.range + 1e-9) continue; const c = { x: A.pos.x + dx, y: A.pos.y + dy }; if (c.x < 0 || c.y < 0 || c.x >= B.cols || c.y >= B.rows || no.has(key(c.x, c.y))) continue;
    let near = false; for (const h of hs) if (dist(h.pos, c) <= k.r + 1e-9) { near = true; break; } const sets = k.zone ? tsunagari(s, k.zone, c) : []; if (!near && !sets.length) continue;
    const q = { cell: c, r: k.r, sets }, hit = []; let v = 0, tori = 0;
    for (const h of hs) { if (!inKui(q, h.pos.x, h.pos.y)) continue; const n = nige(s, q, h, no) / ashi(h); hit.push(h.id); if (n > 1) tori++; v += 0.35 + Math.min(1, n) + (n > 1 ? 0.8 : 0) + (h.isPc || h.side === 'foe' ? 0.1 : 0); }
    if (!hit.length) continue; const id = hit.sort().join('+'), old = seen.get(id); v -= 0.01 * dist(c, A.pos); if (!old || v > old.v) seen.set(id, { cells: [c], hit, v, tori, tag: id });
  }
  return [...seen.values()].sort((a, b) => b.v - a.v).slice(0, max);
}
/** 落ちる範囲から出るのに歩くマスの見込み。5マスまで調べる */
function nige(s, q, h, no) { let b = 5; for (let r = 1; r <= 4 && b > 4; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const x = h.pos.x + i, y = h.pos.y + j; if (x < 0 || y < 0 || x >= s.board.cols || y >= s.board.rows || no.has(key(x, y)) || inKui(q, x, y)) continue; b = Math.min(b, Math.hypot(i, j)); } return b; }
/** 1つの番に歩けるマスの見込み */
function ashi(h) { let v = Math.max(2, Math.floor((h.speed ?? 8) / 4) + 1); for (const e of h.effects) if (!e.suspended) { const na = naOf(e.name); if (na === '鈍足') v -= e.stacks ?? 1; else if (na === '拘束' || na === '麻痺' || e.noMove || e.moveLock) v = 0; } return Math.max(0.5, v); }

/** 武器や技が、今は止められているか(得物を手放している間)。w は武器、c は技 */
export function tomaru(A, w, c = null) { for (const e of A.effects) { const t = e.traits?.restrict; if (!t || e.suspended || !t.weapon && !t.techs) continue; if (w && !w.unarmed && t.weapon && String(w.name).includes(t.weapon) || c && (t.techs?.includes(c.name) || c.attack && t.weapon && A.weapons.some((x) => x.skill === c.attack.weaponSkill && String(x.name).includes(t.weapon)))) return true; } return false; }

const yomi5 = new WeakMap();
/** つながる場を伝って広がる、魔力をほとんど使い切る大呪文(《スーリマス》)か。敵が唱える時は、使い切ってよいかを先読みに確かめさせる */
export function tsutau(A, def) { if (A.side !== 'foe' || !def) return false; let v = yomi5.get(def); if (v === undefined) yomi5.set(def, v = /linkedZone:/.test(JSON.stringify(def.effect ?? ''))); return v; }

// ---- 水を引いて歩く者 ----
const yomi3 = new WeakMap();
/** 自分の番に歩くと、通ったマスに場を置く者か。戻りは場の名前 */
export function hikuMizu(A) { for (const e of A.effects) { if (!e.triggers?.length) continue; let v = yomi3.get(e.triggers); if (v === undefined) { v = NAI; for (const t of e.triggers) if (t.on === 'moved') walk(t.effect, (x) => { if (x.type === 'placeZone' && x.alongMove) v = x.name; }); yomi3.set(e.triggers, v); } if (v) return v; } return NAI; }
/** まっすぐ歩いた時に通るマス(線が触れるマス。元のマスは入れない) */
export function michi(a, b) { const n = 6 * Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)), o = new Map(), k0 = key(a.x, a.y); for (let i = 1; i <= n; i++) { const x = Math.round(a.x + (b.x - a.x) * i / n), y = Math.round(a.y + (b.y - a.y) * i / n), k = key(x, y); if (k !== k0) o.set(k, { x, y }); } return [...o.values()]; }
/** その道を歩いた後に、水がどれだけ役に立つか: 相手どうしがつながる、突き立てた槍とつながる、相手の足元のすぐ隣まで届く */
export function mizuTen(s, A, name, c, hs) {
  const way = michi(A.pos, c), joined = [], w = new Set(way.map((p) => key(p.x, p.y))); for (const p of way) for (const t of tsunagari(s, name, p)) if (!joined.includes(t)) joined.push(t);
  const has = (x, y) => w.has(key(x, y)) || joined.some((t) => t.has(key(x, y))); let on = 0, by = 0; for (const h of hs) { if (has(h.pos.x, h.pos.y)) on++; else { let b = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if ((i || j) && has(h.pos.x + i, h.pos.y + j)) b = 1; by += b; } }
  let v = (on > 1 ? on : 0.6 * on) + 0.25 * by; const l = yokoku(s); if (l) for (const q of l) if (q.owner === A.id && way.some((p) => inKui(q, p.x, p.y) || q.sets.some((t) => tsunagari(s, name, p).includes(t)))) v += 0.8 * on + 0.4 * by; return v;
}

// ---- 半分になると燃料が満ちる者 ----
const yomi4 = new WeakMap(), chika = new WeakMap();
const hanbun = (e) => { if (!e.triggers?.length) return NAI; let v = yomi4.get(e.triggers); if (v === undefined) { v = NAI; for (const t of e.triggers) { if (!/^hp-at-most-half\b/.test(t.condition ?? '') || !t.oncePerCombat) continue; let mp = 0, res = 0; walk(t.effect, (x) => { if (x.type === 'mp') mp += Number(x.delta) || 0; if (x.type === 'resist' || x.type === 'gaugeSet' && x.gauge === 'resist') res = 1; }); if (mp >= 6 && res) v = { mp }; } yomi4.set(e.triggers, v); } return v; };
/** まだ起きていない時、起きるまでの近さ(0〜1)。1 なら、もうすぐ燃料が満ちるので、残しておく値打ちが無い */
export function mitasu(A, top) {
  if (A.side !== 'foe') return NAI; let v = chika.get(A); if (v !== undefined) return v; v = NAI;
  for (const e of A.effects) { const h = hanbun(e); if (!h || e.suspended || sunda(A, e)) continue; const m = Math.max(1, top ?? A.hp.max); if (A.hp.now * 2 <= m) continue; v = { mp: h.mp, p: Math.max(0, Math.min(1, 1 - (A.hp.now - m / 2) / (0.35 * m))) }; }
  chika.set(A, v); return v;
}
const sunda = (A, e) => e.onceFired?.length > 0;
