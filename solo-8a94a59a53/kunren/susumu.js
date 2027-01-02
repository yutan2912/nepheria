// 規則を1手ぶん進める。標的の答えと手番も同じ1手の中で済ませるので、画面には済んだ後の形だけが出る。
// 状態に kunren(計測)を持たせる。戻す・読み込み直す時に、計測も同じ所へ戻るため
import { makeDice, TAMESU, fits } from './deme.js';
import { kazoeru, hajimeru } from './keisoku.js';
import { kimeru, isTarget, nextDecision, defaultIntent, moved, ugoki, FUTSUU } from './atama.js';
import { NAGURI } from './nimotsu.js';

const BUF = 100000;      // 倒れない者のHPに足しておく分
const STEPS = 120;       // 1手の中で標的に代わって答える回数の上限
export const main = (a) => !a.summoner && !a.summonerId && !a.summonKind && !a.placedBy;
export const myPcs = (s) => Object.values(s.actors).filter((a) => a.side === 'pc' && a.isPc && main(a));
export const targets = (s) => Object.values(s.actors).filter((a) => isTarget(s, a.id));
const down = (a) => a.dead || a.incapacitated || a.hp.now <= 0;
export const leadOf = (s) => myPcs(s)[0]?.id;
export const allDown = (s) => { const p = myPcs(s); return p.length > 0 && p.every(down); };
const rights = (a) => (a.actionRights >= 1 ? Math.floor(a.actionRights) : 1) + (a.actionRightsBonus > 0 ? Math.floor(a.actionRightsBonus) : 0);

/** 行動権と移動権を、手番の初めの形に戻す */
export function freshAction(a, s) {
  Object.assign(a.economy, { actionRight: 'ready', moveRight: 'ready', movedThisTurn: false, actedThisTurn: false, actionBorrowedThisRound: false });
  if (rights(a) > 1) a.economy.actionRightsLeft = rights(a); else delete a.economy.actionRightsLeft;
  Object.assign(a.usage, { dodged: false, martialDefenseUsed: false, opportunityAttackUsed: false, powerContests: 0 }); delete a.usage.dodgeMode; delete a.usage.opportunityCount;
  if (s?.flow?.turnMove?.actorId === a.id) s.flow.turnMove = null;
}
/** クールダウン、回数制限、使用不可を解く。唱えた回数だけは残す(何回目かで強くなる物のため) */
export function freshLimits(a, spells = null) {
  // spells を渡した時は、反響の途中の呪文をそのままにする。消すと、行動権を使わない2回目以降が撃てなくなる
  const cast = a.usage.spellsCast ?? [], half = (id) => { const w = spells?.[id]?.keywords?.find((k) => /^反響/.test(k)); return !!w && cast.filter((x) => x === id).length <= Number(w.match(/\/(\d+)/)?.[1] ?? Infinity); };
  a.spellUses = {}; for (const st of Object.values(a.spellStates ?? {})) delete st.unusable;
  if (a.daily) a.daily = {}; if (a.scenarioUsed) a.scenarioUsed = {};
  a.usage.spellsCast = cast.map((x) => (x.startsWith('済:') || half(x) ? x : '済:' + x));
  for (const k of ['limits', 'castModUsed', 'onHitUsed', 'onTargetedUsed', 'redirectsUsed', 'unravelUsed']) delete a.usage[k];
  for (const e of a.effects) { for (const k of ['activatedUses', 'onceFired', 'perRoundUses', 'roundFired', 'combatUses']) delete e[k]; for (const v of Object.values(e)) if (v && typeof v === 'object' && 'usedRound' in v) delete v.usedRound; }
}
export function fullHp(K, s, a, events = []) {
  const max = K.m.effects.getStat(s, a.id, 'hp.max', a.hp.max), was = down(a);
  a.hp.now = Math.max(1, max); if (!was) return; a.dead = false; a.incapacitated = false;
  try { K.m.recoverByHand(s, a.id, events); } catch { /* 起こす処理が無くても、HPは戻っている */ }
}
export const fullMp = (K, s, a) => { a.mp.now = K.m.effects.getStat(s, a.id, 'mp.max', a.mp.max); };
export function freshResist(a) { a.resist.current = 0; if (a.castLockRounds) a.castLockRounds = 0; delete a.limitCasting; }

/** シートから読み直すたびに、標的の技能を選ばれた値にする。〈こぶし〉があると、動くたびに機会攻撃をされるので外す */
export function overlay(s) {
  for (const a of targets(s)) { const u = ugoki[a.id], o = { ...FUTSUU[u?.act], ...u?.opt }; delete a.skills['こぶし']; if (u?.act === 'dodge') a.skills['回避'] = o.rate; if (u?.act === 'punch') a.skills[NAGURI] = o.rate; }
  return s;
}

/** K = { m: 規則, set: { keep, dice, next }, carry, sites }。戻りは本体の runIntents と同じ形 */
export function susumu(K, state, intents) {
  overlay(state);
  const set = K.set, want = set.next; let best = null;
  if (want && state.presets?.memo?.sai) { const { sai, ...memo } = state.presets.memo; state = { ...state, presets: { ...state.presets, memo } }; } // 次の判定を決めている間は、選択の前に振った目を使わず、決めた目で振り直す
  const base = { mode: set.dice, sites: K.sites };
  const go = (force, skip = 0) => {
    const a = once(K, state, intents, { ...base, force, skip, carry: K.carry }, false); if (!a.fell) return { ...a, carry: a.dice.carry, used: a.dice.used };
    // 解き直しでは、同じ目を先に出す。判定を決めた印と平均の端数は、1回目の続きから数える
    const b = once(K, state, intents, { ...base, force: a.dice.used ? null : force, skip: skip - a.dice.count, carry: a.dice.carry, replay: a.dice.draws }, true);
    return { ...b, carry: b.dice.carry, used: a.dice.used || b.dice.used };
  };
  // 決めるのは、遊ぶ人の駒の判定だけ。標的の判定が先にある時は、それを飛ばして次を決める。
  // 判定の途中で選択が挟まると、規則は選んだ後に振り直す。判定の出来事が出た時だけ「使った」と数える
  const mine = (id) => state.actors[id]?.side === 'pc'; let hit = null;
  if (!want || !K.sites) best = go(null);
  else for (let k = 0; k < 6 && hit === null; k++) {
    for (const roll of TAMESU[want]) { best = go(roll, k); hit = best.used ? fits(best.events, want, roll, mine) : null; if (hit !== false) break; }
    if (!best.used || best.s.pendingChoice) break; // 選択が挟まった時は、答えた後の振り直しで使う
  }
  if (want && best.used && hit === null && !best.s.pendingChoice) best = go(null);
  K.carry = best.carry; K.note = hit === false ? `成功値の都合で、${{ success: '成功', fail: '失敗', critical: 'クリティカル', fumble: 'ファンブル' }[want]}になりませんでした。` : ''; if (hit !== null) { set.next = null; K.onNext?.(); }
  return { newState: best.s, events: best.events, rejections: best.rejections, rngDraws: best.dice.draws.length, autoResponded: 0 };
}

function once(K, state, intents, dice0, buffer) {
  const { set } = K, keep = set.keep, dice = makeDice(dice0), env = { rng: dice.rng }, events = [], rejections = []; let s = buffer || intents.length ? state : structuredClone(state), fell = false;
  const lead = leadOf(state), meter = structuredClone(state.kunren ?? hajimeru(state, lead));
  const guarded = (a) => (keep.undying && isTarget(s, a.id)) || (keep.hp && a.side === 'pc' && a.isPc && main(a));
  if (buffer) { s = structuredClone(state); for (const a of Object.values(s.actors)) if (guarded(a) && !down(a)) { a.hp.now += BUF; a.hp.max += BUF; } }
  const step = (it) => {
    const r = K.m.engine.resolve(s, it, env), no = r.events.filter((e) => e.type === 'rejected'); if (no.length) return { no };
    // 足しておいた分を、出来事の数字から引く
    if (buffer) for (const e of r.events) if (e.type === 'damage' && e.hp > BUF / 2) { const was = e.hp + e.toHp - BUF; e.over = e.toHp - Math.max(0, Math.min(e.toHp, was)); e.hp = Math.max(0, e.hp - BUF); }
    if (buffer) for (const e of r.events) if (e.type === 'hp.apply' && e.amount < 0) { const h = r.newState.actors[e.target]?.hp; if (h && h.max > BUF / 2) e.over = Math.max(0, Math.min(-e.amount, BUF - h.now)); }
    const ok = moved(s, r); kazoeru(meter, s, r.events, r.newState, lead); s = r.newState; events.push(...r.events);
    if (!buffer) for (const a of Object.values(s.actors)) if (guarded(a) && down(a)) fell = true;
    return { ok };
  };
  intents.forEach((it, i) => { const r = step(it); for (const e of r.no ?? []) rejections.push({ intentIndex: i, reason: String(e.reason) }); });
  for (let i = 0; i < STEPS && s.inCombat && !rejections.length; i++) {
    const d = nextDecision(s); if (!d.actorId || !isTarget(s, d.actorId)) break;
    if (allDown(s)) break; // 相手をする者がいない間は、時間を進めない
    if (d.kind === 'window') freshAction(s.actors[d.actorId]);
    s.actors[d.actorId].mp.now = s.actors[d.actorId].mp.max; freshResist(s.actors[d.actorId]);
    if (!kimeru(s, d).every((it) => { const r = step(it); return r.ok && !r.no; })) { const r = step(defaultIntent(s, d)); if (!r.ok) break; }
  }
  // 倒れない者と、減らない物を戻す
  if (buffer) for (const a of Object.values(s.actors)) if (a.hp.max > BUF / 2) { a.hp.max -= BUF; a.hp.now -= BUF; if (a.hp.now <= 0 || a.incapacitated || a.dead) fullHp(K, s, a, events); }
  if (s.inCombat) for (const a of Object.values(s.actors)) {
    if (guarded(a) && down(a)) fullHp(K, s, a, events);
    if (a.side !== 'pc' || !a.isPc || !main(a)) continue;
    if (keep.hp && !down(a)) fullHp(K, s, a, events); if (keep.mp) fullMp(K, s, a); if (keep.resist) freshResist(a); if (keep.cd) freshLimits(a, s.spells);
  }
  s.kunren = meter;
  return { s, events, rejections, dice, fell };
}
