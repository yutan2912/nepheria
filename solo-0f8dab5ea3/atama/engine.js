// 規則エンジン(公開版の rules-modules)を、先読みに使うための薄い包み。
// 規則はここに書かない。正しいかどうかは、いつもエンジンに試させて決める。

// ---- 速い写し ----
// エンジンは手を1つ試すたびに状態を丸ごと写す。呪文の定義と状態異常の定義は書き換わらないので、
// 入れ物だけ写して中身は共有する(実測で約20倍速い)。頭脳のワーカーの中だけで使う。
import { rangeOf, FAR } from './spec.js';
import { kotowaru, fuseta } from './harai.js';
const SHARE = new Set(['spells', 'statusDefs']);
const nativeClone = globalThis.structuredClone?.bind(globalThis);
export function fastClone(v) {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) {
    const n = v.length, o = new Array(n);
    for (let i = 0; i < n; i++) { const x = v[i]; o[i] = x !== null && typeof x === 'object' ? fastClone(x) : x; }
    return o;
  }
  const p = Object.getPrototypeOf(v);
  if (p !== Object.prototype && p !== null) return nativeClone(v);
  const o = {};
  for (const k in v) {
    const x = v[k];
    o[k] = x !== null && typeof x === 'object' ? (SHARE.has(k) && !Array.isArray(x) ? { ...x } : fastClone(x)) : x;
  }
  return o;
}
export function installFastClone() { globalThis.structuredClone = (v) => fastClone(v); Error.stackTraceLimit = 0; }

// ---- 乱数(種から同じ列が出る) ----
export function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, set: (x) => { a = x >>> 0; }, int: (n) => Math.floor(next() * n), dice: { rng: { die: (n) => 1 + Math.floor(next() * n) } } };
}

// ---- 手を1つ試す ----
export class Engine {
  constructor(rulesModules) { this.m = rulesModules; this.calls = 0; this.rejects = 0; this.lastReason = ''; }
  /** 通れば新しい状態、断られたら null(理由は lastReason) */
  apply(state, intent, dice) {
    this.calls++; const top = state.stack.items.at(-1), k = top && (top.counterOf !== undefined || intent.asCounterOf !== undefined) ? kotowaru(state, [intent]) : null; if (k) state = fuseta(state, k); // 敵が代金を断る時(harai.js)
    const r = this.m.engine.resolve(state, intent, dice);
    const ev = r.events;
    let fell = null;
    for (let i = 0; i < ev.length; i++) { const t = ev[i].type; if (t === 'rejected') { this.rejects++; this.lastReason = String(ev[i].reason ?? ''); return null; } if (t === 'incapacitated') (fell ??= []).push(ev[i].actorId ?? ev[i].payload?.actorId); }
    const s = r.newState; if (k && s.actors[k.id]) s.actors[k.id].mp.now += k.off;
    if (fell) { s._down = { ...s._down }; for (const id of fell) s._down[id] = s.round.number; } // 倒れたラウンド。起こせる間は決着にしない(hope)
    if (s.log?.length) s.log.length = 0;
    return s;
  }
  /** 続けて試す。1つでも断られたら null */
  applyAll(state, intents, dice) {
    let s = state;
    for (const it of intents) { s = this.apply(s, it, dice); if (!s) return null; }
    return s;
  }
}

/** 先読みに要らない物を落とした写しを作る。選ぶ場面は自動で決まる形にする */
export function slim(state) {
  const s = fastClone(state);
  s.interactive = false;
  s.log = [];
  s.undefinedRules = [];
  if (s.stackHistory) s.stackHistory = [];
  delete s.presets;
  return s;
}

// ---- 参加者の見分け ----
export const isUp = (a) => !!a && a.onField && !a.dead && !a.incapacitated && !a.banished && !a.isolated;
export const isHostile = (a, b) => a.side !== b.side && a.side !== 'neutral' && b.side !== 'neutral';
/** 倒れてはいるが、あとで戦場に戻る者(隔離・追放からの帰還) */
export const willReturn = (a) => !!a && !a.dead && !a.incapacitated && (a.isolated || a.banished);
/** 倒れた味方を起こす呪文か(《蘇生》のように、resurrect の手順がある物) */
const RAISE = new WeakMap();
export const raises = (def) => { if (!def) return false; let r = RAISE.get(def); if (r === undefined) { r = Array.isArray(def.effect) && def.effect.some((e) => e.type === 'resurrect'); RAISE.set(def, r); } return r; };
/** その者が今の力で唱えられる「起こす呪文」。無ければ null。行動権を使い切った後は、このラウンドのうちには起こせない(later: 次のラウンドの話をしている時は、行動権を見ない) */
/** 起こす呪文が、この番のうちに倒れた者へ届く見込み(1=届く、遠いほど0へ)。b は助ける者、a は倒れている(倒れそうな)者 */
export function inReach(b, a, def) {
  const r = rangeOf(def) ?? 1; if (r >= FAR) return 1;
  const legs = Math.max(2, Math.floor((b.speed ?? 8) / 4)), over = Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y) - r - legs;
  return over <= 0.01 ? 1 : Math.max(0, 1 - over / 4);
}
/** 今は呪文を唱えられない者か(限界詠唱の間か、術式抵抗が上限に着いている) */
export const shut = (b) => (b.castLockRounds ?? 0) > 0 || !!b.limitCasting || b.resist && b.resist.current >= b.resist.cap;
/** 刻印のおかげで、次の限界詠唱が1ラウンドで明ける者か(その戦いで最初の1回だけ)。自分の番の終わりに宣言すれば、次の自分の番には抵抗が0に戻っている */
export const hayaGen = (b) => !((b.spellUses?.['刻印:限界詠唱1ラウンド'] ?? 0) >= 1) && (b.effects ?? []).some((e) => !e.suspended && (e.grantsKeywords ?? []).includes('engraving:shortLimitCast'));
/** 1ターンに持つ行動権の数と、今残っている数 */
export const kenri = (a) => (a.actionRights >= 1 ? Math.floor(a.actionRights) : 1) + (a.actionRightsBonus > 0 ? Math.floor(a.actionRightsBonus) : 0);
export const nokoriKen = (a) => { const n = kenri(a), l = a.economy?.actionRightsLeft; return a.economy?.actionRight !== 'ready' ? 0 : n > 1 && typeof l === 'number' ? Math.max(0, l) : n; };
/** このラウンドのうちに、行動権を払う手を打てるか */
export const canPay = (s, b) => b.economy?.actionRight === 'ready';
/** 行動権を残して終え、ほかの全員の後に来る番を待っている者か(ディレイと同じ扱い) */
export const matsuKa = (s, a) => !!a.delayed || !!s.flow?.turnLast?.some((x) => x.waiting && x.actorId === a.id);
/** 先を読む時に使う、行動権が残っていても番が戻らない形。戻ると、同じラウンドの自分の番で読みが止まり、相手の攻撃も2回分に数えてしまう。もう待っている者はそのまま */
export const modoranu = (s) => (s?.flow && s.round ? { ...s, flow: { ...s.flow, turnLast: [...(s.flow.turnLast ?? []), ...s.round.order.map((actorId) => ({ actorId, waiting: false, move: null }))] } } : s);
/** 番の始めに自分へ入る回復(装備や状態の誘発)。このラウンドの番がまだ来ていない者の分だけ */
const NONE = { hp: 0, mp: 0 };
function dawn(s, b) {
  const R = s.round; if (R.order.indexOf(b.id) <= R.activeIndex || R.done?.includes(b.id)) return NONE; let hp = 0, mp = 0;
  for (const e of b.effects) if (e.triggers && !e.suspended) for (const t of e.triggers) if (t.on === 'turn-start') for (const k of t.effect ?? []) if (k.target === 'self') { if (k.type === 'heal') hp += +k.amount || 0; else if (k.type === 'mp') mp += +k.delta || 0; }
  return hp || mp ? { hp, mp } : NONE;
}
/** 装備の働きで、番の始めに自分の術式抵抗が下がる者か(灯の杖のような誘発。一時の強化は数えない)。上限に着いても、次の番には1枚唱えられる */
export const cools = (b) => { for (const e of b.effects ?? []) if (e.standing && e.triggers && !e.suspended) for (const t of e.triggers) if (t.on === 'turn-start') for (const k of t.effect ?? []) if (k.type === 'resist' && k.target === 'self' && +k.delta < 0) return true; return false; };
/** その呪文を、今のラウンドに唱えられないか(クールダウンや落剝など) */
export const tomatteru = (s, b, id) => { const u = b.spellStates?.[id]?.unusable; return !!u && (u.until === 'combat' || u.until.fromRound <= s.round.number && s.round.number <= u.until.toRound); };
// 術式抵抗は、上限に着く前なら、足して上限を越える呪文も唱えられる(規則エンジンに聞いて確かめた)。だから shut だけを見る
export function lifter(s, b, later = false) {
  if (!isUp(b) || shut(b) || !later && !canPay(s, b)) return null; let g = null;
  for (const id of b.spells ?? []) {
    const d = s.spells[id]; if (!raises(d) || (b.spellUses?.[id] ?? 0) > 0 && (d.keywords ?? []).some((k) => /消尽/.test(k)) || !later && tomatteru(s, b, id)) continue;
    g ??= later ? NONE : dawn(s, b); if (b.mp.now + g.mp >= (typeof d.mp === 'number' ? d.mp : 0) && b.hp.now + g.hp > (d.extraCost?.hp ?? 0)) return d;
  }
  return null;
}
/** 倒れた者に、まだ立ち上がる見込みがあるか。起こす呪文を受けて戻る途中か、倒れたそのラウンドのうちに起こせる味方がいる時。downAt は倒れたラウンド */
export function hope(s, a, downAt = s._down?.[a.id] ?? s.round.number) {
  if (!a || a.dead || !a.incapacitated || a.banished) return false; const back = a.banishReturn;
  for (const b of Object.values(s.actors)) {
    if (b === a || b.side !== a.side || !isMain(b)) continue;
    if (a.isolated ? back?.reviveOnReturn && (isUp(b) || willReturn(b) && (b.banishReturn?.returnRound ?? Infinity) <= (back.returnRound ?? 0)) : a.onField && downAt === s.round.number && lifter(s, b)) return true;
  }
  return false;
}
/** 頭数に数える参加者(呼び出された物や構成体は数えない) */
export const isMain = (a) => !a.summoner && !a.summonKind && a.side !== 'neutral';
export const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
/** 体が占めるマスの一辺 */
export const sizeOf = (a) => ({ small: 1, medium: 1, large: 2, huge: 3, gargantuan: 4 })[a?.size] ?? 1;
/** 体の一番近いマスどうしの距離。大きい体は左上のマスが pos なので、pos どうしで測ると右や下の相手を遠く見てしまう。p は A が立つマス(省くと今のマス) */
/** 盤の様子を1行にした印。計画の見込みどおりに進んだかを見比べるのに使う(出目や割り込みで何か1つでも変われば、違う字になる) */
export const shirushi = (s) => Object.values(s.actors).filter((a) => a.onField && !a.dead).map((a) => [a.id, a.hp.now, a.mp.now, a.resist.current, (a.barriers ?? []).reduce((t, b) => t + (Number(b.remaining) || 0), 0), a.pos.x, a.pos.y, a.incapacitated ? 1 : 0, a.effects?.length ?? 0].join()).sort().join('|');
export const gapOf = (A, B, p = A.pos) => { const m = sizeOf(A), n = sizeOf(B), q = B.pos; return m === 1 && n === 1 ? Math.hypot(p.x - q.x, p.y - q.y) : Math.hypot(Math.max(0, q.x - p.x - m + 1, p.x - q.x - n + 1), Math.max(0, q.y - p.y - m + 1, p.y - q.y - n + 1)); };

// ---- 次に決める人 ----
/** 今、誰が何を決める場面か。戦闘中でなければ over */
export function nextDecision(s) {
  if (!s.inCombat) return { kind: 'over' };
  if (s.pendingChoice) return { kind: 'choice', actorId: s.pendingChoice.actorId, choice: s.pendingChoice };
  const w = s.stack.window;
  if (w) {
    let who = null, sp = -Infinity;
    for (const id of w.awaiting) if (!w.passed.includes(id)) { const v = s.actors[id]?.speed ?? 0; if (v > sp) { sp = v; who = id; } }
    if (who) return { kind: 'window', actorId: who, topId: w.topId };
  }
  const f = s.flow;
  const shot = s.delayShotOffers?.[0];
  if (shot) return { kind: 'delayShot', actorId: shot.shooterId ?? shot.actorId, offer: shot };
  const pm = f?.pendingMove;
  if (pm) {
    const reel = pm.reelOffers?.[0]; if (reel) return { kind: 'reel', actorId: reel.casterId, offer: reel, moverId: pm.bodyId ?? pm.actorId, turnStart: pm.turnStart === true };   // turnStart: 相手のターンが始まる前に聞かれる呪文(《先回り》)。同じ窓で来る
    const ch = pm.chainOffers?.[0]; if (ch) return { kind: 'chain', actorId: ch.holderId, offer: ch };
    const op = pm.offers?.[0]; if (op) return { kind: 'opportunity', actorId: op.attackerId, offer: op, moverId: pm.bodyId ?? pm.actorId };
  }
  if (f?.preCombat?.queue?.length) return { kind: 'pre', actorId: f.preCombat.queue[0], queue: f.preCombat.queue };
  if (f?.delayWindow) {
    for (const a of Object.values(s.actors)) if (a.delayed && isUp(a) && !f.delayPassed?.includes(a.id)) return { kind: 'delayWindow', actorId: a.id };
  }
  if (s.round.phase === 'turns' && s.round.step === 'acting') {
    const id = s.round.order[s.round.activeIndex];
    if (id) return { kind: 'turn', actorId: id };
  }
  return { kind: 'stuck' };
}

/** 決着。'pc' か 'foe' が残った方、'draw' は同時、null はまだ続く。rule.boss の敵が倒れたら pc の勝ち。倒れたPCにまだ立ち上がる見込みがある間は続く */
export function winner(s, rule = {}) {
  let pc = 0, foe = 0, boss = null;
  for (const a of Object.values(s.actors)) {
    if (!isMain(a)) continue;
    const alive = !a.dead && !a.incapacitated && (a.onField || a.isolated || a.banished);
    if (a.side === 'pc') { if (a.isPc || !rule.pcOnly) pc += alive || hope(s, a) ? 1 : 0; }
    else { foe += alive ? 1 : 0; if (rule.boss && a.id === rule.boss) boss = alive; }
  }
  const foeDown = rule.boss && boss !== null ? !boss : foe === 0;
  if (foeDown && pc === 0) return 'draw';
  if (foeDown) return 'pc';
  if (pc === 0) return 'foe';
  return null;
}
/** 隣の味方が狙われた時に、代わりに受ける力を常に持つ者か */
const gd = new WeakMap();
export function guards(A) { for (const e of A.effects) { if (e.suspended || !e.triggers?.length) continue; let g = gd.get(e.triggers); if (g === undefined) gd.set(e.triggers, g = /"redirectToSelf"/.test(JSON.stringify(e.triggers))); if (g) return true; } return false; }
/** 《一人舞台》のように、2人だけで向き合わせる効き目がある時、A が狙える敵対者の id。無ければ null */
export function onlyFoe(s, A) {
  for (const id in s.actors) for (const e of s.actors[id].effects) {
    if (!e.soloPartner || e.suspended) continue; const p = s.actors[e.soloPartner]; if (!p || !isUp(p)) continue;
    if (id === A.id) return p.id; if (p.id === A.id) return id;
  }
  return null;
}
