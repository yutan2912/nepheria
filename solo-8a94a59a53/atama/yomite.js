// 読み手1人ぶん。場面を1つ受け取り、少しずつ読んで、根の手ごとの回数と点を出す。
// ワーカーの中でも、頁の中の控え(早指し)でも、手元の試しでも、同じ物を使う。
import { hajime } from './kenzou.js';
import { Engine, slim, makeRng, nextDecision, fastClone, isMain, isUp, isHostile, gapOf, shirushi } from './engine.js';
import { Moves } from './moves.js';
import { Value, nenryou } from './value.js';
import { Policy } from './policy.js';
import { Search } from './search.js';
import { Sakusen } from './sakusen.js';
import { Keikaku, ugokasu, kinshi, soroeru } from './keikaku.js';
import { skillOf } from './kit.js';
import { kuiOf, kuiHani, ataru as hairu } from './yokoku.js';
import { kazoeru, TATE } from './genri.js';

/** 誘発の id から、覚えさせる名前だけを取る('eff_14#1|resrec_38' → 'eff_14') */
const baseId = (id) => String(id).split('|')[0].replace(/#[0-9]+$/, '');
/** 積む順の答え。choice で返すと、同じ解決に2組ある時に永久に聞かれ続けるので、駒に覚えさせる形で返す。
 *  picked は先に起こしたい順。覚えさせる並びは後ろの物ほど先に起きるので、逆にして渡す */
export function orderIntent(state, q, picked) {
  const all = q.items.map((x) => x.id), first = (picked ?? []).filter((x) => all.includes(x));
  const now = [...new Set([...first, ...all.filter((x) => !first.includes(x))].map(baseId))].reverse();
  const old = (state.actors[q.actorId]?.triggerOrder ?? []).filter((x) => !now.includes(x));
  return { type: 'triggerOrder', actorId: q.actorId, order: [...old, ...now] };
}
/** 断られ続けた時・時間切れの時の、必ず通る答え */
export function defaultIntent(state, d) {
  const id = d?.actorId;
  switch (d?.kind) {
    case 'choice': { const q = d.choice ?? state.pendingChoice; return q.kind === 'triggerOrder' ? orderIntent(state, q) : { type: 'choice', actorId: q.actorId, choiceId: q.id, auto: true }; }
    case 'window': return { type: 'pass', actorId: id };
    case 'opportunity': return { type: 'declineOpportunity', attackerId: id };
    case 'reel': return { type: 'declineReelIn', casterId: id, spellId: d.offer?.spellId };
    case 'chain': return { type: 'declineChain', holderId: id };
    case 'delayShot': return { type: 'declineDelayShot', shooterId: id };
    case 'pre': return { type: 'endPreCombat', actorId: id };
    case 'delayWindow': return { type: 'skipDelayWindow', actorId: id };
    case 'turn': return { type: 'endTurn', actorId: id };
    default: return { type: 'kpForceResolve' };
  }
}
/** 倒れたら終わりの1人。敵の側に主だった者が1人だけなら、その者。何人もいる時は全員を倒すまで続くと見る */
export function bossOf(state) { const f = Object.values(state.actors).filter((a) => a.side === 'foe' && isMain(a)); return f.length === 1 ? f[0].id : undefined; }
/** 断られた手と見比べるための札。項目の並びに左右されない形にする */
export const tag = (its) => JSON.stringify(its, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter((e) => e[1] !== undefined).sort((a, b) => (a[0] < b[0] ? -1 : 1))) : v));

/** 手が効いたか。戦闘前を終える・ディレイを見送るなどは、出来事が1つも出ないまま場面だけが進む */
export function moved(before, r) {
  if (r.events.some((e) => e.type === 'rejected')) return false; if (r.events.length) return true;
  const f = (s) => JSON.stringify([s.flow, s.stack, s.round, s.pendingChoice?.id, s.delayShotOffers]); return f(before) !== f(r.newState);
}

// 代金として動く物と、数え直しの控え。ここが変わっただけなら、何も起きていない
const PAID = new Set(['mp', 'resist', 'resistCurrent', 'economy', 'usage', 'spellUses', 'castLockRounds', 'delayed', 'inventory', 'daily', 'scenarioUsed', 'equipment', 'held', 'hpPaidTurn', 'hpPaidCombat', 'spellStates']);
const BOOK = new Set(['actors', 'log', 'clock', 'counter', 'stack', 'stackHistory', 'historySeq', 'triggerQueue', 'triggerData', 'undefinedRules', 'spells', 'items', 'statusDefs', 'scenarioRules', 'flow', 'round', 'interactive', 'pendingChoice', 'presets', 'lastResolvedSpell']);
const plainEffects = (l) => JSON.stringify(l.filter((e) => !tomaru1(e)).map((e) => [e.name, e.stacks, e.value, e.duration, e.suspended]));
/** 強制移動を受けないだけの物。動かされる攻撃なら、動いたかどうかの方で違いが出る */
const tomaru1 = (e) => e.grantsKeywords?.length && e.grantsKeywords.every((k) => /^免除:強制移動/.test(k)) && !e.modifiers?.length && !e.triggers?.length && !e.replacements?.length;
/** 置かれた物の控え。同じ場が在るマスへ置き直しただけ(続くラウンドが延びただけ)なら、同じと見る */
const oki = (l) => JSON.stringify([[...new Set((l ?? []).filter((z) => z.kind === 'zone').flatMap((z) => (z.cells ?? []).map((c) => z.name + c.x + ',' + c.y)))].sort(), (l ?? []).filter((z) => z.kind !== 'zone')]);
/** 代金のほかに、場面が何か変わったか */
export function changed(a, b, me) {
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!BOOK.has(k) && k[0] !== '_' && JSON.stringify(a[k]) !== JSON.stringify(b[k]) && !(k === 'placed' && oki(a[k]) === oki(b[k]))) return true;
  for (const id of new Set([...Object.keys(a.actors), ...Object.keys(b.actors)])) {
    const x = a.actors[id], y = b.actors[id], own = id === me; if (!x || !y) return true;
    if (own ? y.mp.now > x.mp.now || y.hp.now > x.hp.now || (y.resist?.current ?? 0) < (x.resist?.current ?? 0) : y.mp.now !== x.mp.now || y.resist?.current !== x.resist?.current) return true;
    for (const k of Object.keys(y)) if (!PAID.has(k) && !(own && k === 'hp') && (k === 'effects' ? plainEffects(x.effects) !== plainEffects(y.effects) : JSON.stringify(x[k]) !== JSON.stringify(y[k]))) return true;
  }
  return false;
}

class TsumuMoves extends Moves {
  toIntents(s, c) {
    if (c.t === 'choice' && s.pendingChoice?.kind === 'triggerOrder') return [orderIntent(s, s.pendingChoice, c.order)];
    return super.toIntents(s, c);
  }
}

/** 根の手を全部試すと約束の時間を食いつぶす端末では、見込みの良い順に試せる所までで切り上げる */
class IsogiSearch extends Search {
  probe(s, d) {
    const all = this.tree.edges, o = this.o, t0 = performance.now(), many = o.probe; if (all.length < 3 || !(this.limit < Infinity)) return super.probe(s, d);
    // 読む人ごとに試す順をずらすと、全員の分を足した時に、多くの手が1度は試されている
    const k = this.crew || 1, sorted = [...all].sort((a, b) => b.v - a.v), order = [], sum = new Map(); for (let j = 0; j < k; j++) order.push(...sorted.filter((_, x) => x % k === (j + (this.seat || 0)) % k));
    o.probe = 1;
    try {
      for (let r = 0; r < many; r++) for (let i = 0; i < order.length; i += 2) {
        if ((r || i) && performance.now() - t0 > this.limit) { r = many; break; }
        const two = this.tree.edges = order.slice(i, i + 2).filter((e) => e.bad < 2); if (!two.length) continue; if (two.length < 2) two.push({ ...order[0], v: 0, bad: 0 });
        super.probe(s, d); for (const e of two) if (e.bad < 2) { const x = sum.get(e) ?? sum.set(e, { t: 0, n: 0 }).get(e); x.t += e.v; x.n++; }
      }
    } finally { this.tree.edges = all; o.probe = many; }
    for (const [e, x] of sum) e.v = x.t / x.n;
    const ok = all.filter((e) => e.bad < 2), mx = Math.max(...ok.map((e) => e.v)); let tot = 0;
    for (const e of all) { e.p = e.bad > 1 ? 0 : Math.exp((e.v - mx) / o.tau) * (sum.has(e) ? 1 : 0.5); tot += e.p; }
    for (const e of all) if (e.bad < 2) e.p = 0.7 * e.p / (tot || 1) + 0.3 / (ok.length || 1);
  }
}

const HEIKIN = { rng: { die: (n) => Math.ceil((n + 1) / 2) } }; // 通るかどうかだけを見る時の、真ん中の出目
export class Yomite {
  /** mask: 見えない物を伏せる道具(mask.js の中身)。無ければ伏せずに読む */
  constructor(rules, { seed = 1, search = {}, mask = null } = {}) {
    this.rng = makeRng(seed); this.eng = new Engine(rules); this.moves = new TsumuMoves(this.eng); this.value = new Value(this.eng, { rule: { pcOnly: true } });
    this.policy = new Policy(this.eng, this.moves, this.value, this.rng); 
    this.sak = this.policy.sak = new Sakusen({ moves: this.moves, policy: this.policy, m: rules }); this.search = new IsogiSearch({ eng: this.eng, moves: this.moves, value: this.value, policy: this.policy, rng: this.rng, sak: this.sak, opts: search });
    this.mask = mask; try { mask?.junbi?.(rules); } catch (e) { this.mask = null; this.lastError = String(e); } this.kioku = null; this.battle = ''; this.s = null; this.err = 0; this.lastError = '';
  }
  /** 見えた事を覚える。戦闘が変わったら、前の戦闘で覚えた事は捨てる */
  watch(state) {
    const who = Object.values(state.actors).filter((a) => isMain(a)).map((a) => a.id).sort().join();
    if (who !== this.battle || state.round.number < this.round) { this.battle = who; this.policy.reset(); this.kioku = null; this.warmed = 0; this.hari = new Map(); this.sagari = new Map(); this.uttaN = new Map(); this.uttaR = 0; }
    { const R = state.round.number; if (R > this.uttaR) { if (R >= 3) for (const b of Object.values(state.actors)) if (b.side === 'pc' && b.isPc && isUp(b)) { const m = this.uttaN.get(b.id) ?? { t: 0, a: 0 }; m.t++; if ((b.usage?.attackedLastRound ?? []).some((id) => state.actors[id]?.side === 'foe')) m.a++; this.uttaN.set(b.id, m); } this.uttaR = R; } } // 味方ごとの、2ラウンド目からの数と、そのうち敵を攻撃した数
    { const l = Object.values(state.actors), F = l.filter((b) => b.side === 'foe' && isUp(b)); for (const b of l) if (b.side === 'pc' && b.isPc && isUp(b) && !this.hari.has(b.id) && F.some((h) => gapOf(b, h) <= TATE.hari)) this.hari.set(b.id, state.round.number); } // 味方ごとの、初めて敵へ張り付いたラウンド。盾の味方を待つのをやめる時を決める
    for (const b of Object.values(state.actors)) if (b.side === 'pc' && isMain(b)) { const n = Math.max(0, b.hp.now), q = this.sagari.get(b.id); if (n > 0.6 * b.hp.max || !isUp(b)) this.sagari.delete(b.id); else if (!q || n >= q.hp + 3) this.sagari.set(b.id, { r: state.round.number, hp: n }); else q.hp = Math.min(q.hp, n); } // 体力が6割を割ったまま、治っていないラウンドの始まり。治る見込みの無いまま逃げ続けるのをやめる時を決める
    this.round = state.round.number; this.nagu(state, who); try { this.toita = kazoeru(this.toita, state, who); } catch (e) { this.note(e); }
    if (this.mask) { try { this.kioku ??= new this.mask.Kioku(); this.kioku.note(state); } catch (e) { this.note(e); } }
  }
  /** 最後に誰かが傷ついたラウンドを覚える。味方の支え役が自分で払うHPは数えない */
  nagu(state, who) {
    const R = state.round.number, h = new Map(), hp = (a) => a.hp.now + (a.hpPaidCombat ?? 0), q = this.nagi?.who === who && R >= this.nagi.r ? this.nagi : null; let hurt = !q; // 自分で払ったHPは、傷に数えない
    for (const a of Object.values(state.actors)) if (isMain(a) && (a.side === 'foe' || a.isPc)) { h.set(a.id, hp(a)); const was = q?.h.get(a.id); if (was !== undefined && hp(a) < was - (a.side === 'foe' ? 0 : 1)) hurt = true; }
    this.nagi = { who, h, r: hurt ? R : q.r, n: (q?.n ?? 0) + (hurt && q && R - q.r >= 3 ? 1 : 0) }; // n: 3つ以上続けて固まった回数
  }
  /** 計画の頭に渡す、詰める気持ちの強さ。敵は3つ、味方は5つ続けて何も起きなければ1になり、1ラウンドごとに1ずつ増える。前に固まった回数だけ、早く始まる */
  shizuka() {
    const e = globalThis.process?.env?.NAGI; if (e) return +e; const q = this.nagi, r = this.s.round.number - (q?.r ?? this.s.round.number), n = q?.n ?? 0; return Math.max(0, r - (this.sg > 0 ? Math.max(0, 2 - n) : Math.max(1, 4 - n)));
  }
  /** 何も起きないラウンドが3つ続いたら、敵から詰めて1度は攻める。互いに相手の射程の外で待つと、どちらも動かないまま終わらなくなる。燃料が足りない間は、6つまで待って戻す */
  semaru(state, s, A, cands) {
    const quiet = state.round.number - (this.nagi?.r ?? state.round.number); if (quiet < 3 || quiet < 6 && A.mp.now < 0.6 * this.moves.mpTop(s, A) || A.economy.actedThisTurn || A.economy.actionRight !== 'ready') return cands;
    const hs = this.moves.hostiles(s, A); if (!hs.length) return cands; const near = (p) => Math.min(...hs.map((h) => gapOf(A, h, p))), D = near(A.pos), go = cands.filter((c) => (c.to ? near(c.to) < D - 0.5 : this.moves.strikes(s, c)));
    return go.length ? go : cands;
  }
  note(e) { this.err++; this.lastError = String(e?.stack ?? e).slice(0, 300); }
  /** 先読みに使う場面。相手の見えない物は、種ごとに違う見込みで埋める */
  scene(state, actorId, kind) {
    let s = state; const A = state.actors[actorId], side = A?.side ?? 'foe';
    // 計画で決めるターンは、読み手みなが同じ見込みで読む(違う見込みで付けた点は比べられない)。1人の相手と戦う時の読みは、今までどおり1人ずつ違う見込みで読んで足す
    const onaji = kind === 'turn' && (side !== 'foe' || Object.values(state.actors).filter((b) => b.side === 'pc' && isMain(b)).length >= (this.search.o.keiN ?? 2)), rng = onaji ? makeRng(Math.imul(state.round.number * 64 + state.round.activeIndex + 1, 2654435761) >>> 0) : this.rng;
    if (this.mask && this.kioku) { try { s = this.mask.fuseru(state, { side, kioku: this.kioku, rng, kaiji: this.job?.kaiji }) ?? state; } catch (e) { this.note(e); } }
    const presets = state.pendingChoice ? state.presets : null; s = slim(s); Object.assign(s, this.moves.recall(state)); // この番に使った技と、最後に攻めたラウンドは、捨てる前の記録から拾う
   
    // 1つの解決で2つ目を選ぶ場面では、1つ目の答えを残さないと違う場面を読んでしまう。覚えてある出目(memo)は読みに使わない
    if (presets) { s.presets = fastClone(presets); delete s.presets.memo; }
    return s;
  }
  /** この番に通ったマス。動いただけで何もしていないうちは、前に居たマスへ戻る手を出さない(戻っても足を使うだけで、迷って見える)。
   *  魔力・抵抗・行動権のどれかが動いていれば、そこから数え直す(打って離れる動きは残る) */
  trail(state, d) {
    const a = state.actors[d.actorId]; if (d.kind !== 'turn' || !a) return null;
    const turn = [state.round.number, state.round.activeIndex, a.id, a.mp.now, a.resist?.current, a.economy?.actionRight, a.economy?.actionRightsLeft].join('/'); if (this.walk?.turn !== turn) this.walk = { turn, cells: new Set() };
    const here = a.pos.x + ',' + a.pos.y, been = new Set(this.walk.cells); this.walk.cells.add(here); been.delete(here); return been;
  }
  /** 行動原理の、このターンの間の覚え(歩いて条件から外れても、立ち位置の決め方を途中で変えないため) */
  oboe(state, id) { const t = [state.round.number, state.round.activeIndex, id].join('/'); if (this.tome?.t !== t) this.tome = { t, m: new Map() }; return this.tome.m; }
  /** 計画の頭脳 */
  kk() { const k = this.keikaku ??= new Keikaku({ eng: this.eng, moves: this.moves, value: this.value, opts: this.search.o.keiO ?? {} }); k.npc = this.job?.npc ?? null; k.sak = this.search.sak ?? null; k.hari = this.hari; k.sagari = this.sagari; k.uttaN = this.uttaN; return k; } // npc は全員の分。味方が前で戦う人か後ろで戦う人かを、本人の選んだ役職で見るため
  /** 行動原理で、自分のターンの外の候補を絞る。何も残らなければ、見送る */
  shiboru(G, s, d, l) {
    const a = d.actorId, no = { window: { key: 'pass', t: 'pass' }, opportunity: { key: 'opp:no', t: 'opp', yes: false }, reel: { key: 'reel:no', t: 'reelNo', spellId: d.offer?.spellId }, pre: { key: 'pre:no', t: 'pre' } }[d.kind];
    const o = G.shibori(s, l), miokuru = () => { const m = l.find((c) => c.key === no.key); if (m) return m; const c = { ...no, a }, it = this.moves.toIntents(s, c); this.info.set(c, { it, k: tag(it) }); return c; };
    if (!o.length) return { l: [miokuru()] }; return d.kind === 'pre' && o.length > 1 && o[0].t !== 'pre' ? { l: [miokuru(), ...o], hissu: new Set(o) } : { l: o }; // 開戦前は「何も唱えない」と比べて点を付けるので、必ず唱える時も、比べる相手として残しておく
  }
  /** 場面を受け取る。戻りは手の数 */
  begin({ state, actorId, kind, rejected = [], boss, eye, keys, npc, kaiji, tsuzuki, tsuzukiO = 0, seat = 0, crew = 1, kei = true, hayai = false }) {
    this.kei = this.kr = this.Gt = this.Gl = this.G0 = null;
    this.job = { state, actorId, kind, rejected, boss, eye, keys, npc, kaiji, tsuzuki, tsuzukiO, seat, crew, hayai };
    this.search.seat = seat; this.search.crew = crew;
    this.done = false; this.iters = 0; this.err = 0; this.lastError = ''; this.search.tree = null; this.value.reset(); this.moves.oaM?.clear(); hajime(state);
    this.value.rule = { pcOnly: true, boss: boss ?? bossOf(state) };
    this.moves.pair = !!this.search.o.soloP || Object.values(state.actors).filter((a) => a.side === 'pc' && a.isPc === true && isMain(a)).length > 1; // PCが2人以上いる戦いか
    { const g = state.actors[actorId]?.side === 'foe' ? 1 : -1; this.value.ki = g * (this.search.o.ki ?? 0); this.value.oi = g * (this.search.o.oi ?? 0); const w = state.actors[actorId]; this.value.soe = !!this.value.rule.pcOnly && w?.side === 'pc' && !w.isPc; this.value.nen = nenryou(g, this.value.soe); this.search.nakama = this.value.nakama = this.moves.kumi(w); if (this.search.nakama) { this.value.nen = [0, this.search.o.tankP, 0, this.search.o.kareP]; this.value.ki = -this.search.o.kiP; } }
    { const u = this.moves.ushi; u.on = state.actors[actorId]?.side === 'pc'; u.memo.clear(); this.value.ushi = u.on ? u : null; } // 後衛の立ち位置は、PCの味方の側が考える時だけ点に入れる
    this.sak.keys = keys ?? null; this.sak.memo.clear();
    this.watch(state);
    const s = this.s = this.scene(state, eye ?? actorId ?? nextDecision(state).actorId, kind), no = new Set(rejected); let d = nextDecision(s);
    // 伏せた場面では相手の速さが見込みなので、同じ窓を待つ者の順が入れ替わる事がある。聞かれた者の番として読む
    if (actorId && d.kind === kind && d.actorId !== actorId && (kind === 'window' ? s.stack.window.awaiting.includes(actorId) && !s.stack.window.passed.includes(actorId) : kind === 'pre' && d.queue.includes(actorId))) d = { ...d, actorId };
    this.d = d;
    if (d.kind === 'over' || d.kind === 'stuck' || actorId && d.actorId !== actorId || kind && d.kind !== kind) { this.cands = []; this.done = true; return 0; }
    this.sg = s.actors[d.actorId]?.side === 'foe' ? 1 : -1; this.value.saigo = this.sg > 0 && this.search.o.saigo !== false; this.value.heikin = null; this.value.kezuri = this.sg > 0 ? this.kezuri(state, s.actors[d.actorId], d.kind) : 0;
    this.info = new Map();
    // 味方のPCの自分のターンは、1手ずつ読まずに、1ターン分の並びを組んで決める(keikaku.js)。2人以上を相手にする敵の、自分のターンも同じ
    { const A = s.actors[d.actorId], tk = A?.side === 'foe' && isMain(A) ? +(this.search.o.keiT ?? globalThis.process?.env?.KEIT ?? (Object.values(s.actors).filter((b) => b.side === 'pc' && isMain(b)).length >= (this.search.o.keiN ?? 2) ? 1 : 0)) : 0; const jibun = d.kind === 'turn' || d.kind === 'choice' && this.search.o.toi !== false && s.round.step === 'acting' && s.round.order[s.round.activeIndex] === d.actorId; if (kei && jibun && (A?.side === 'pc' && A.isPc === true || tk) && !A.summoner && this.search.o.kei !== false) { this.kei = { npc: npc?.[A.id] ?? null, been: this.trail(state, d), no, tsuzuki, tsuzukiO, seat, crew, tome: this.oboe(state, A.id), kaisuu: this.toita?.m.get(A.id) ?? new Map() }; this.cands = []; return 2; }
      if (kei && (A?.side === 'pc' && A.isPc === true || tk > 1 || tk && d.kind === 'window') && !A.summoner && this.search.o.kei !== false && /^(window|opportunity|reel|pre)$/.test(d.kind)) { // 大きい敵の割り込みも、使った行動権とMPの分を引いて比べる。瞬唱も回避も、次の自分のターンの行動を1つ減らす
        const kaisuu = this.toita?.m.get(A.id) ?? new Map(); let G = null, hissu = null; try { G = this.kk().genri(s, d, npc?.[A.id] ?? null, kaisuu); this.G0 = this.kk().K.G0; } catch (e) { this.note(e); }
        const top = d.kind === 'window' ? s.stack.items.at(-1) : null; let l = (top && !G?.mikata && !isHostile(A, s.actors[top.ownerId] ?? A) ? [{ key: 'pass', t: 'pass', a: A.id }] : G ? G.fuyasu(s, this.moves.list(s, d)) : this.moves.list(s, d)).filter((c) => { if (c.t === 'cast' && (kinshi(s.spells[c.spellId]) || A.side === 'pc' && ugokasu(s, A, c)) && !G?.yurusu.has(c.spellId)) return false; /* 味方の駒は、開戦前も割り込みも、断りなく動かさない */ const it = this.moves.toIntents(s, c); if (!it) return false; const k = tag(it); if (no.has(k) || this.info.has(k)) return false; this.info.set(k, 1); this.info.set(c, { it, k }); return true; });
        const dz = l.find((c) => c.t === 'dodge' && !c.free); if (dz) { const c = { ...dz, key: 'dodge:free', free: true }, it = this.moves.toIntents(s, c), z = it && !no.has(tag(it)) ? this.eng.applyAll(s, it, HEIKIN) : null; if (z && JSON.stringify(z.actors[A.id].economy) === JSON.stringify(A.economy)) { this.info.set(c, { it, k: tag(it) }); l[l.indexOf(dz)] = c; } } // 行動権を使わずに避けられる備えがあるなら、そちらを使う
        this.Gl = l.slice(); if (G && l.length) try { ({ l, hissu } = this.shiboru(G, s, d, l)); } catch (e) { this.note(e); }
        const sakini = d.kind === 'reel' && l.length > 1 && JSON.stringify(s.spells[d.offer.spellId]?.effect ?? '').includes('takeTurnNow'); if (d.kind !== 'reel' || sakini || l.length < 2 || !d.turnStart) { this.cands = l; if (l.length < 2) { this.done = true; return l.length; } this.kei = { mado: d.kind, sakini, npc: npc?.[A.id] ?? null, no, seat, crew, kaisuu, hissu }; return l.length; } } }
    const seen = new Set(), been = this.trail(state, d);
    this.cands = this.moves.list(s, d).filter((c) => { if (c.to && been?.has(c.to.x + ',' + c.to.y) && /^(mv|run):/.test(c.key)) return false; const it = this.moves.toIntents(s, c); if (!it) return false; const k = tag(it); if (no.has(k) || seen.has(k)) return false; seen.add(k); this.info.set(c, { it, k }); return true; });
    if (d.kind === 'turn' || d.kind === 'pre') this.cands = this.cands.filter((c) => !this.idle(s, c));
    if (this.sg > 0 && this.search.o.muda !== false && this.cands.length > 1) { const A = s.actors[d.actorId], l = this.cands.filter((c) => !this.muda(s, A, c, d)); if (l.length) this.cands = l; }
    { // 支え手: 無駄な手を外し、作戦書の決め方で1手に決まる時は、そのまま指す
      const A = s.actors[d.actorId], all = this.cands; if (A && all.length > 1 && this.sak.of(A)?.ban && this.search.o.ban !== false && (d.kind === 'turn' || d.kind === 'window' || d.kind === 'pre')) {
        const rest = all.filter((c) => !this.sak.muda(s, A, c, d.kind)); if (rest.length) this.cands = rest;
        if (d.kind === 'window' && this.cands.length > 1 && this.search.o.sasaeMado !== false) this.cands = this.erabu(s, d, this.cands);
        const ok = (c) => { const it = this.moves.toIntents(s, c); if (!it) return false; const k = tag(it); if (no.has(k) || c.t === 'move' && been?.has(c.to.x + ',' + c.to.y) || !this.search.step(s, c)) return false; this.info.set(c, { it, k }); return true; };
        const w = d.kind === 'turn' ? this.sak.ban(s, A, ok)?.c : d.kind === 'window' ? this.sak.mado(s, A, this.cands) : null; if (w && this.info.has(w)) this.cands = [w];
      } }
    { const all = this.cands; if (d.kind === 'turn' && this.sg > 0) this.cands = this.semaru(state, s, s.actors[d.actorId], all); this.suji ??= { lines: this.search.o.lines }; this.search.o.lines = this.cands === all ? this.suji.lines : false; } // 詰める時は、作戦書の「引いて戻す」筋も出さない
    // 敵の自分のターン: 1ターンの並びを組んだ物を、読みの筋に足す
    { const A = s.actors[d.actorId], n = this.search.o.keiL ?? 0; this.search.o.keiLines = null; if (n > 0 && kei && d.kind === 'turn' && this.sg > 0 && isMain(A) && !A.summoner && this.search.o.lines !== false && !this.moves.noHarm(s, A)) try { this.keiF ??= new Keikaku({ eng: this.eng, moves: this.moves, value: this.value }); this.search.o.keiLines = this.keiF.suji(s, d, { been, n, ms: this.search.o.keiMs ?? 250 }).map((p, i) => ({ name: '計画' + (i + 1), p: 0.4, steps: p.map((c) => () => c) })); } catch (e) { this.note(e); } }
    // 自動の答えは、1つ目を選ぶのと同じ結果になる
    if (d.kind === 'choice' && this.cands.length > 2) this.cands = this.cands.filter((c) => !c.auto);
    { const A = s.actors[d.actorId], q = d.choice; if (kei && d.kind === 'choice' && q?.kind === 'reaction' && A?.side === 'pc' && A.isPc === true && !A.summoner) try { this.Gl = q.items.slice(1).map((x) => ({ t: 'cast', key: 'ch:' + x.id, spellId: x.id, targets: [q.scope] })); const v = this.kk().genri(s, d, npc?.[A.id] ?? null, this.toita?.m.get(A.id) ?? new Map())?.kotaeru(s, q.items.slice(1).map((x) => x.id)), l = (this.G0 = this.kk().K.G0, typeof v === 'string') ? this.cands.filter((c) => c.order?.[0] === (v || q.items[0].id)) : []; if (l.length) this.cands = l; } catch (e) { this.note(e); } } // 倒れる傷を止める呪文を使うか。行動原理があれば、それで決める
    if (this.cands.length < 2) this.done = true;
    return this.cands.length;
  }
  /** 前の自分のターンの始めから今のターンの始めまでに、1ラウンドあたり減った体力。戦いが変わったら(ラウンドが戻ったら)忘れる */
  kezuri(state, A, kind) {
    if (!A) return 0; const r = state.round.number, M = this.heri ??= new Map(); let l = M.get(A.id); if (!l || l.at(-1)?.r > r) M.set(A.id, l = []);
    if (kind === 'turn' && l.at(-1)?.r !== r) { l.push({ r, hp: state.actors[A.id].hp.now }); if (l.length > 3) l.shift(); } if (l.length > 1) this.value.heikin = Math.max(0, l[0].hp - l.at(-1).hp) / Math.max(1, l.at(-1).r - l[0].r); let x = 0; for (let i = 1; i < l.length; i++) x = Math.max(x, (l[i - 1].hp - l[i].hp) / Math.max(1, l[i].r - l[i - 1].r)); return x;
  }
  /** 支え手の割り込み: 候補ごとに終わりまで流して点を比べ、何もしない時より良くならない手を外す(味方の移動の呪文や、届かない呪文を写す、など) */
  erabu(s, d, l) {
    try {
      this.keiF ??= new Keikaku({ eng: this.eng, moves: this.moves, value: this.value }); const r = this.keiF.mado(s, d, l, { ms: this.search.o.sasaeMs ?? 160 }), ten = (e) => 100 - 200 * e.w / e.n, m = r.list.find((e) => e.c.t === 'pass'); if (!m) return l;
      const T = new Map(r.list.map((e) => [e.c, ten(e)])), x = l.filter((c) => c.t === 'pass' || !T.has(c) || T.get(c) > ten(m) + (this.search.o.sasaeSa ?? 0.5)), yasui = x.filter((c) => !(c.overflow && x.some((q) => q !== c && !q.overflow && q.spellId === c.spellId && c.key.startsWith(q.key) && T.get(q) >= T.get(c) - 0.3))); return yasui.length ? yasui : l; // 超過を払っても同じ結果なら、払わない方だけ残す
    } catch (e) { this.note(e); return l; }
  }
  /** 敵の、見て分かる無駄な手か。割り込んでも何も変わらない呪文、まず当たらないのに行動権を使う回避、誰にでも避けられる予告の大技 */
  muda(s, A, c, d) {
    try {
      if (d.kind === 'window') {
        if (c.t === 'dodge' && !c.free) return skillOf(this.eng.m, s, A, '回避') < 15;
        if (c.t !== 'cast' || c.counter || c.stack || c.respond) return false;
        const dice = () => ({ rng: { die: (n) => (n === 100 ? 1 : n) } }), go = (its) => { const r = dice(); let z = this.eng.applyAll(s, its, r); for (let k = 0; z && k < 24 && (z.stack.items.length || z.stack.window || z.pendingChoice); k++) { const q = nextDecision(z); if (q.kind === 'over' || q.kind === 'turn' || q.kind === 'stuck') break; z = this.eng.apply(z, defaultIntent(z, q), r); } return z; };
        const p = this.sute?.s === s && this.sute.a === A.id ? this.sute.z : go([{ type: 'pass', actorId: A.id }]); this.sute = { s, a: A.id, z: p }; const z = go(this.moves.toIntents(s, c)); return !!p && !!z && !changed(p, z, A.id);
      }
      if (d.kind === 'turn' && c.t === 'act') { // 次の自分のターンに落ちる大技: 避けられない相手が1人も居ない所には置かない
        const f = this.moves.actDef(A, c), k = f && kuiOf(f); if (!k) return false; const to = c.pos ?? c.cell ?? c.cells?.[0]; if (!to) return false; const L = kuiHani(s, k, to), B = s.board, no = new Set(B.blocked);
        for (const b of this.moves.hostiles(s, A)) { if (!hairu(L, b.pos)) continue; const w = this.moves.ushi.walk(s, b), R = Math.floor(w); let out = false; for (let x = -R; x <= R && !out; x++) for (let y = -R; y <= R; y++) { const q = { x: b.pos.x + x, y: b.pos.y + y }; if (Math.hypot(x, y) > w + 1e-9 || q.x < 0 || q.y < 0 || q.x >= B.cols || q.y >= B.rows || no.has(q.x + ',' + q.y) || hairu(L, q)) continue; out = true; break; } if (!out) return false; }
        return true;
      }
    } catch (e) { this.note(e); }
    return false;
  }
  /** 使っても代金が減るだけの手か(自分との入れ替え、移す物の無い肩代わり、満タンへの回復など)。割り込みが無かった時の結果で見る。
   *  相手を狙う手は、出目で外れる事もあるので見ない */
  idle(s, c) {
    if (c.t !== 'cast' && c.t !== 'act' || c.counter || c.stack || c.respond || this.moves.strikes(s, c)) return false;
    const A = s.actors[c.a]; for (const id of [c.target, ...(c.targets ?? [])]) if (id && s.actors[id] && isHostile(A, s.actors[id])) return false;
    try {
      const dice = { rng: { die: (n) => (n === 100 ? 1 : n) } }; let z = this.eng.applyAll(s, this.moves.toIntents(s, c), dice); if (!z) return false;
      for (let k = 0; k < 16 && (z.stack.items.length || z.stack.window || z.pendingChoice); k++) { const q = nextDecision(z); if (q.kind === 'over' || q.kind === 'turn' || q.kind === 'stuck') break; if (!(z = this.eng.apply(z, defaultIntent(z, q), dice))) return false; }
      return !changed(s, z, A.id);
    } catch (e) { this.note(e); return false; }
  }
  /** 早指しで何度か先まで進め、手の効き目を覚えておく。覚えは同じ戦闘の間ずっと使う */
  warm(ms) { if (ms > 0 && this.s?.inCombat) { try { this.search.warm(this.s, { ms }); this.warmed += ms; } catch (e) { this.note(e); } } }
  /** 根の手を1つずつ試して見当を付ける */
  open(limit = Infinity, all = limit, saigo = 0) {
    if (this.kei) { if (this.kumu(all, saigo)) return; if (this.begin({ ...this.job, kei: false }) < 2) return; }
    if (this.done) return;
    const S = this.search; S.limit = limit; S.open(this.s, this.d, { ms: Infinity, iters: Infinity, cands: this.cands });
    const live = S.tree.edges.filter((e) => e.bad < 2), name = (e) => { let x = this.info.get(e.c); if (!x) { const it = this.moves.toIntents(this.s, e.c); this.info.set(e.c, x = { it, k: tag(it) }); } return x; };
    // 同じ初手でも、作戦書の筋で続きを決めてある物は別の手として数える
    for (const e of S.tree.edges) e.tag = name(e).k + (e.plan ? '|' + e.plan.line.name : '');
    this.alive = S.h?.alive ?? live; if (live.length < 2) this.done = true;
    this.at = 0; this.visit = 0; this.crn = (this.rng.next() * 4294967296) >>> 0;
  }
  /** 計画で決める。組めなければ false を返し、今までの読みに戻す */
  kumu(ms, saigo = 0) {
    const k = this.kei; this.kei = null; try {
      const kk = this.kk(), dame = k.no.size && !k.mado ? (c) => { const it = this.moves.toIntents(this.s, c); return !it || k.no.has(tag(it)); } : null;
      if (k.mado) {
        const o = { npc: k.npc, ms, seat: k.seat, crew: k.crew, kaisuu: k.kaisuu, nagi: this.shizuka() }, one = (c, x) => { let q = this.info.get(c); if (c.naosu) { const it = this.moves.toIntents(this.s, c); if (it && !k.no.has(tag(it))) q = { it, k: tag(it) }; } /* 置き場所を直した手は、出す手も作り直す */ return { key: c.key, it: q.it, tag: q.k, n: 0, w: 0, q2: 0, v: 0, p: 0, bad: 0, ...x }; };
        if (k.mado === 'reel') { const yes = k.sakini ? kk.saki_ni(this.s, this.d, this.cands[1], o) : kk.hikimodosu(this.s, this.d, this.cands[1], o); this.kr = this.cands.map((c, i) => one(c, { kv: (i === 1) === yes ? 1 : 0 })); }
        else if (k.mado === 'pre') { const l = kk.kaisen(this.s, this.d, this.cands, o); this.kr = (k.hissu ? l.filter((e) => k.hissu.has(e.c)) : l).map((e) => one(e.c, { kv: e.v })); if (k.hissu && !this.kr.length) this.kr = [one([...k.hissu][0], { kv: -99 })]; } else { const r = kk.mado(this.s, this.d, this.cands, o); this.kr = r.list.map((e) => one(e.c, this.sg > 0 ? { n: e.n, w: e.n - e.w, q2: e.n - 2 * e.w + e.q2 } : { n: e.n, w: e.w, q2: e.q2 })); /* mado の q は「小さいほど、その駒に良い」。敵の手は大きい順に選ぶので、向きをそろえる */ this.iters = r.list.reduce((t, e) => t + e.n, 0); }
        this.done = true; if (!this.kr.length) { this.kr = null; return false; } return true;
      }
      const A = this.d.actorId, kaku = (r) => { const out = []; for (const q of [...r.list, ...r.asai.slice(0, 8)]) { const it = q.c ? this.moves.toIntents(this.s, q.c) : [{ type: 'endTurn', actorId: A }]; if (it) out.push({ key: q.c?.key ?? 'end', it, tag: tag(it), kv: q.v, k1: q.v1, ...(q.asai ? {} : { fuka: 1 }), ...(q.z?.kp > 0 ? { tk: kk.o.kachi * q.z.kp, sumi: q.z.sumi } : {}), next: q.next, ...(this.job.hayai && out.length < 2 ? { l: this.tsugiNo(q, A) } : {}), n: 100, w: 0, q2: 0, v: 0, p: 0, bad: 0 }); } this.G0 = r.K.G0; this.Gt = new Map([...r.list, ...r.asai].map((q) => [q.c?.key ?? 'end', q.c ?? null])); this.kr = soroeru(out).sort((a, b) => b.kv - a.kv); this.iters = r.kazu; this.yaku = r.yaku; return out.length; };
      const r = kk.kumu(this.s, this.d, { npc: k.npc, ms, seat: k.seat, crew: k.crew, been: k.been, dame, tsuzuki: k.tsuzuki, tsuzukiO: k.tsuzukiO, tome: k.tome, kaisuu: k.kaisuu, nagi: this.shizuka(), saigo, moto: Math.max(ms, 0.9 * (this.job?.ms ?? 0)), hou: this.hou ? (m) => { if (kaku(m)) this.hou(); } : null });
      if (!kaku(r) && !(k.crew >= 3 && k.seat % k.crew)) { this.kr = null; return false; } this.done = true; return true; // 手分けで、受け持つ手が無かった読み手は、空の答えを返す
    } catch (e) { this.note(e); return false; }
  }
  /** 全員の読みを足した結果で残った手だけに絞る */
  narrow(tags) { const t = new Set(tags), a = this.search.tree?.edges.filter((e) => t.has(e.tag)); if (a?.length) { this.alive = a; this.at = 0; } }
  /** ms のあいだ読み進める。残っている手を1回ずつ、同じ出目の列で比べる */
  more(ms) {
    const t0 = performance.now(), S = this.search;
    while (!this.done && performance.now() - t0 < ms) {
      if (this.at >= this.alive.length) { this.at = 0; this.visit++; this.alive = this.alive.filter((e) => !(e.bad > 1 && e.bad > e.n * 0.2)); S.span?.(); if (!this.alive.length) { this.done = true; break; } }
      if (S.o.crn) this.rng.set?.(Math.imul(this.crn ^ this.visit, 2654435761) >>> 0);
      try { S.iterate(this.alive[this.at++]); this.iters++; } catch (e) { this.note(e); if (this.err > 30) this.done = true; }
    }
  }
  /** 時間でなく回数で読み進める(手元の試し用) */
  moreN(n) {
    for (let i = 0; i < n && !this.done; i++) {
      if (this.at >= this.alive.length) { this.at = 0; this.visit++; this.alive = this.alive.filter((e) => !(e.bad > 1 && e.bad > e.n * 0.2)); this.search.span?.(); if (!this.alive.length) { this.done = true; break; } }
      if (this.search.o.crn) this.rng.set?.(Math.imul(this.crn ^ this.visit, 2654435761) >>> 0);
      try { this.search.iterate(this.alive[this.at++]); this.iters++; } catch (e) { this.note(e); if (this.err > 30) this.done = true; }
    }
  }
  edges() {
    if (this.kr) return this.kr;
    const es = this.search.tree?.edges, one = (c, e) => { const x = this.info.get(c); return { key: c.key, arm: e?.plan?.line.name, it: x.it, tag: e?.tag ?? x.k, n: e?.n ?? 0, w: e?.w ?? 0, q2: e?.q2 ?? 0, v: e?.v ?? 0, p: e?.p ?? 0, bad: e?.bad ?? 0 }; };
    return es ? es.map((e) => one(e.c, e)) : (this.cands ?? []).map((c) => one(c));
  }
  /** その手を選んだ時に、条件が揃っている行動原理と、守ったと言えるか(genri.js の mita)。原理を持たない人は空 */
  genriOf(e) {
    const G = this.G0, d = this.d; if (!e || !G || d.kind === 'turn' && !this.Gt) return []; try { return G.mita(d.kind === 'turn' ? this.Gt.get(e.key) ?? null : this.Gl?.find((q) => q.key === e.key) ?? null, this.Gl); } catch (x) { this.note(x); return []; }
  }
  /** 答えの並びに、行動原理の見え方(gn)を付けた物 */
  /** 計画の2手目から終わりまで。{ key, it: 手, ato: その手の前に、こうなっているはずという印 } の並び */
  tsugiNo(q, A) {
    const ns = [], l = []; for (let z = q.z; z?.mae; z = z.mae) ns.unshift(z); if (!ns.length || ns.length !== q.path.length) return null;
    for (let i = 1; i <= ns.length; i++) { const c = q.path[i], b = ns[i - 1].s, it = c ? this.moves.toIntents(b, c) : [{ type: 'endTurn', actorId: A }]; if (!it) break; l.push({ key: c?.key ?? 'end', it, ato: shirushi(b) }); } return l;
  }
  edgesG() { const l = this.edges(); return this.G0 ? l.map((e) => ({ ...e, gn: this.genriOf(e) })) : l; }
  /** 考えずに指す1手(intents)。avoid は通らなかった手の札 */
  quick(avoid = new Set()) {
    if (this.kei?.mado === 'pre') { const c = this.kei.hissu ? [...this.kei.hissu][0] : this.cands[0], it = (c?.t === 'pre' || this.kei.hissu) && this.moves.toIntents(this.s, c); if (it && !avoid.has(tag(it))) return it; } // 画面を描く方で考え込まないように、間に合わなかった開戦前は何も唱えずに進む
    if (this.kei && this.kumu(250, 400)) { const e = this.kr.find((x) => !avoid.has(x.tag)); if (e) return e.it; }
    const keys = new Set();
    for (let i = 0; i < 6; i++) {
      const A = this.s.actors[this.d.actorId], c = this.d.kind === 'turn' ? this.policy.turn(this.s, A, keys) : this.policy.pick(this.s, this.d);
      const it = c && this.moves.toIntents(this.s, c); if (!it) return null;
      if (!avoid.has(tag(it))) return it;
      keys.add(c.key); if (this.d.kind !== 'turn') return null;
    }
    return null;
  }
}
