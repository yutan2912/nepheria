// 行動原理(「もし〜なら、〜する」の1行。形と言葉は genri-kotoba.js)を、計画の頭脳(keikaku.js)の点に直す。
// 出どころは3つ。本人がシートに書いた物 → 軸になる呪文の決まり(jiku.js) → 役職の決まり(yaku-genri-*.js) の順に強い。キャラや呪文の名前では分けない。
// 条件は、手を選ぶ時の本物の場面で見る(先の手の分は、その手を打つ直前の場面でも、もう1度見る)。条件を満たすために、わざと傷を負う手を選ばないようにするため。
//   必ず・なるべく  手: 当たる手に点を足す(1ターンに1度だけ)。立ち位置: 外れたマス数だけ引く。狙う相手: 与えた傷の重さを変える。残す・進める: ターンの終わりの数で足し引きする
//   しない          当たる手を候補から外す(先のターンの分も)
// 条件の組が2つ以上ある時(「または」)は、組ごとに見て、どれか1つがそろえば働く。組は r.kumi に入れ、r は原理1本につき1つ(働く時が違う組が在れば、時ごとに1つ)だけ作るので、2つの組がそろっても、点は1本分になる。
// 点の単位は、敵に与える傷の1点。働く物が1本も無い時は null を返し、頭脳は今までと同じに動く。
import { yomu, tadasu, koudouOf, joukenOf, kumiNo, IJOU, minnaShinai } from './genri-kotoba.js';
import { isUp, isMain, isHostile, gapOf, raises } from './engine.js';
import { specOf, nfkc, walk, HARMFUL, WARUI } from './spec.js';
import { spellWorth, armorOf, capOf } from './kit.js';
import { abunai, ataru as hairu } from './yokoku.js';
import { na, baMono, hazure as hanare, nokoruKa, yoiJoutai } from './ba-mono.js';
import { YAKU, yakuOf } from './yaku.js';
import { net as kizu, teikou as tsumu } from './suitei.js';
import { okuOf, okuMade } from './oku.js';
import { okuMasu, okuTe, okuKidou, izumiNo } from './okiba.js';

/** 決まりの出どころ。jiku: 持っている呪文の札の並び → [{ genri }]、yaku: 役職の id → { genri, sei }(試しでは差し替える) */
export const MOTO = { jiku: null, yaku: {} };
import { kakuNo } from './aishou/kaku.js'; import { kakikaeta } from './sabukon.js'; import { JIDOU, jidou } from './genri-kotoba.js'; export { JIDOU }; // 呪文と役職の決まりを自動で働かせるか
// 決まりのファイルは、無くても、壊れていても、頭脳は動く。読み終わりを await で待つと、ワーカーが初めの知らせを受け取り損ねるので、待つ所(worker.js の init、窓口の ready)で待つ
const yobu = (f) => f().catch(() => ({}));
export const yonda = Promise.all([yobu(() => import('./jiku.js')), yobu(() => import('./yaku-genri-mae.js')), yobu(() => import('./yaku-genri-ushiro.js'))]).then(([j, m, u]) => { MOTO.jiku ??= typeof j.jikuNoGenri === 'function' ? j.jikuNoGenri : null; MOTO.yaku = { ...m.YAKU_MAE, ...u.YAKU_USHIRO, ...MOTO.yaku }; });
/** この戦いで唱えた回数の覚え(駒の id → 呪文の名前 → 回数)。規則の記録は100件で古い物から消えるので、見るたびに続きから数える。who は戦っている者の札 */
export function kazoeru(q, state, who) {
  if (!q || q.who !== who) q = { who, seq: -1, r: 0, m: new Map() }; const l = (state.stackHistory ?? []).filter((e) => e.seq > q.seq).sort((a, b) => a.seq - b.seq);
  for (const e of l) { const r = e.round ?? 0; if (r < q.r) q.m.clear(); q.seq = e.seq; q.r = r; if (e.kind !== 'spell') continue; let b = q.m.get(e.ownerId); if (!b) q.m.set(e.ownerId, b = new Map()); const k = na(e.name); b.set(k, (b.get(k) ?? 0) + 1); } // ラウンドが戻った所からが、今の戦い
  if ((state.round?.number ?? 0) < q.r) { q.m.clear(); q.r = 0; } return q;
}

const HONNIN = 0, KAKU = 1, JUMON = 2, YAKUSHOKU = 3;
/** 出どころごとの重さ。なるべく(掛ける数) と、必ず(掛ける数、最低の点) */
const OMOMI = [{ n: 1, k: 8, min: 60 }, { n: 0.5, k: 5, min: 38 }, { n: 0.6, k: 6.5, min: 48 }, { n: 0.45, k: 5, min: 38 }]; /* 2つ目が核。本人がサブコンセプトを選んだ時だけ働くので、役職の決まりより少し強い */ // 呪文と役職の「なるべく」は、本人が書いた物の半分くらい。0.9 と 0.75 の時は、攻撃をやめて強化や準備を選ぶターンが増え、続けて戦わせると敵のHPの減りが遅れた
const NORU = 4, TACHI = { base: 20, masu: 4, n: 1.25 }; // 立ち位置: 必ず は外れた時に base と1マス masu、なるべく は1マス 1.5(4マス目からは 0.9)
const YUTORI = { mp: [2, 1.5, 20, 5], harau: [2.2, 6] };

const T_MAE = (r) => 1.2 * Math.min(3, r) + 0.7 * Math.max(0, r - 3), phi = (x) => 1 / (1 + Math.exp(-1.7 * x)), hasami = (x, a, b) => Math.max(a, Math.min(b, x));
const bars = (a) => { let t = 0; for (const y of a.barriers ?? []) t += Number(y.remaining) || 0; return t; };
const kura = (h, v, a) => (h === 'le' ? a <= v + 1e-6 : h === 'eq' ? Math.round(a) === v : a >= v - 1e-6);
const aru = (j, b) => !!b === (j.h !== 'nai');
/** 付いている効果の数(重なりも数える) */
const tsuku = (b, n) => { const k = na(n); let z = 0; for (const e of b.effects ?? []) if (!e.suspended && !e.standing && na(e.name) === k) z += e.stacks ?? 1; return z; };
/** 付いている状態異常が何種類か(名前の欄に「状態異常」と書いた時)。規則と同じで、状態のうち、良い物でない物を数える。敵だけが付ける、並びに無い名前の状態も入る。状態でない効果は、状態異常の名前の物だけ */
const ijou = (s, b) => { const o = new Set(); for (const e of b.effects ?? []) { if (e.suspended || e.standing || (e.stacks ?? 1) < 1) continue; const k = na(e.name); if (e.kind === 'status' ? !yoiJoutai(s, k) : HARMFUL.has(k)) o.add(k); } return o.size; };
const tsuki = (x, j, b) => { const v = j.n === IJOU ? ijou(x.s, b) : tsuku(b, j.n); return j.h === 'nai' ? v === 0 : v >= (j.v ?? 1); };
/** 距離の比べ。1マスは、斜めの隣も入れる */
const kyori = (j, g) => (j.h === 'le' ? g <= Math.max(1.5, j.v) + 0.05 : g >= j.v - 0.05);
/** 受ける見込み u(keikaku.js の uketomeru が残す物)の i 番目の人 b が、次の敵のターンに倒される割合 */
const shinu = (u, i, b) => { const v = u?.v[i] ?? 0; return v > 0.5 ? Math.min(1, u.e[i] / v) * phi((v - Math.max(0, b.hp.now) - bars(b)) / (0.45 * v + 1)) : 0; };
/** 術式抵抗の余裕(あといくつ積めるか) */
const yoyuu = (x, b) => { const c = capOf(x.m, x.s, b); return b.limitCasting ? c : Math.max(0, c - b.resist.current); };

/** 条件の見方。x は場面(Ba)、j は条件、b は比べる相手(敵か味方の条件だけ) */
const MIRU = {
  'me.hpr': (x, j) => kura(j.h, j.v, 100 * x.A.hp.now / x.M.topOf(x.A)), 'me.hp': (x, j) => kura(j.h, j.v, x.A.hp.now), 'me.mp': (x, j) => kura(j.h, j.v, x.A.mp.now), 'me.mpr': (x, j) => kura(j.h, j.v, 100 * x.A.mp.now / x.M.mpTop(x.s, x.A)),
  'me.yoyuu': (x, j) => kura(j.h, j.v, yoyuu(x, x.A)), 'me.shouheki': (x, j) => kura(j.h, j.v, bars(x.A)), 'me.tsuki': (x, j) => tsuki(x, j, x.A), 'me.harai': (x, j) => kura(j.h, j.v, x.A.hpPaidCombat ?? 0), 'me.haraiT': (x, j) => kura(j.h, j.v, x.A.hpPaidTurn ?? 0),
  'me.ken': (x, j) => aru(j, x.A.economy.actionRight === 'ready'), 'me.aruita': (x, j) => aru(j, x.A.economy.movedThisTurn), 'me.damaru': (x, j) => aru(j, x.A.castLockRounds > 0), 'me.abunai': (x, j) => kura(j.h, j.v, x.kiken(x.A)), 'me.yokoku': (x, j) => { const X = abunai(x.s, x.A); return aru(j, X && hairu(X, x.A.pos)); },
  'teki.kyori': (x, j, b) => kyori(j, gapOf(x.A, b)), 'teki.hpr': (x, j, b) => kura(j.h, j.v, 100 * b.hp.now / x.M.topOf(b)), 'teki.hp': (x, j, b) => kura(j.h, j.v, b.hp.now), 'teki.mp': (x, j, b) => kura(j.h, j.v, b.mp.now), 'teki.shouheki': (x, j, b) => kura(j.h, j.v, bars(b)), 'teki.tsuki': (x, j, b) => tsuki(x, j, b),
  'teki.soukou': (x, j, b) => kura(j.h, j.v, Math.max(0, armorOf(x.m, x.s, b, false))), 'teki.masou': (x, j, b) => kura(j.h, j.v, Math.max(0, armorOf(x.m, x.s, b, true))), 'teki.ushiro': (x, j, b) => aru(j, x.ushiro(b)), 'teki.ken': (x, j, b) => aru(j, b.economy?.actionRight === 'ready'), 'teki.taoseru': (x, j, b) => aru(j, x.taoseru(b)), 'teki.zenkai': (x, j, b) => aru(j, x.zenkai.has(b.id)),
  'mi.hpr': (x, j, b) => kura(j.h, j.v, 100 * b.hp.now / x.M.topOf(b)), 'mi.hp': (x, j, b) => kura(j.h, j.v, b.hp.now), 'mi.mp': (x, j, b) => kura(j.h, j.v, b.mp.now), 'mi.mpr': (x, j, b) => kura(j.h, j.v, 100 * b.mp.now / x.M.mpTop(x.s, b)), 'mi.yoyuu': (x, j, b) => kura(j.h, j.v, yoyuu(x, b)), 'mi.shouheki': (x, j, b) => kura(j.h, j.v, bars(b)),
  'mi.tate': (x, j) => aru(j, x.G.tateG(x.s) !== null), 'me.saki': (x, j) => aru(j, x.G.sakiG(x.s) > 0),
  'mi.tsuki': (x, j, b) => tsuki(x, j, b), 'mi.kyori': (x, j, b) => kyori(j, gapOf(x.A, b)), 'mi.abunai': (x, j, b) => kura(j.h, j.v, x.kiken(b)), 'mi.ushiro': (x, j, b) => aru(j, x.ushiro(b)), 'mi.taore': (x, j, b) => !!b.incapacitated, 'mi.na': (x, j, b) => aru(j, na(b.name).includes(na(j.n))),
  // 効果と場。場に無い物は、「ある」「いる」が偽、「ない」「いない」が真
  'oki.aru': (x, j) => aru(j, x.oki(j.n)), 'oki.me': (x, j) => aru(j, x.soba(j, x.A)), 'oki.teki': (x, j, b) => aru(j, x.soba(j, b)), 'oki.mi': (x, j, b) => aru(j, x.soba(j, b)),
  'ju.nokoru': (x, j) => aru(j, nokoruKa(x.s, x.A.id, j.ids, (id) => x.kaisuu(id) > 0 || !!x.A.usage?.spellsCast?.includes(id))),
  'ju.tsukaeru': (x, j) => aru(j, j.ids.some((id) => x.tsukaeru(id))), 'ju.kono': (x, j) => aru(j, j.ids.some((id) => x.A.usage?.spellsCast?.includes(id))),
  'ju.kaisuu': (x, j) => kura(j.h, j.v, j.ids.reduce((t, id) => t + x.kaisuu(id), 0)), 'ju.nokori': (x, j) => kura(j.h, j.v, Math.max(...j.ids.map((id) => x.nokori(id)))),
  round: (x, j) => kura(j.h, j.v, x.s.round.number), roundgoto: (x, j) => x.s.round.number > 0 && x.s.round.number % j.v === 0, kaisen: (x) => x.G.kind === 'pre',
  'teki.nin': (x, j) => kura(j.h, j.v, x.hs.length), 'mikata.nin': (x, j) => kura(j.h, j.v, x.al.length), 'mikata.taore': (x, j) => kura(j.h, j.v, x.ta.length), 'teki.ato': (x, j) => aru(j, x.s.round.order.slice(x.s.round.activeIndex + 1).some((id) => { const b = x.s.actors[id]; return b && isUp(b) && isHostile(x.A, b); })),
  'wa.dare': (x, j) => { const t = x.nerawareta; return !!t && (j.n === 'me' ? t.has(x.A.id) : [...t].some((id) => id !== x.A.id && x.s.actors[id]?.side === x.A.side) || j.n === 'dareka' && t.has(x.A.id)); },
  'wa.nani': (x, j) => !!x.teki1 && (j.n === 'jumon') === (x.top.kind === 'spell'), 'wa.kizu': (x, j) => !!x.teki1 && kura(j.h, j.v, x.uke.kizu), 'wa.taoreru': (x, j) => !!x.teki1 && aru(j, x.uke.taore >= 0.3),
  'wa.mp': (x, j) => { const d = x.teki1 && x.top.spellId && x.s.spells[x.top.spellId]; return !!d && kura(j.h, j.v, typeof d.mp === 'number' ? d.mp : 0); }, 'wa.mikata': (x) => !!x.top && x.top.kind === 'spell' && x.top.ownerId !== x.A.id && x.s.actors[x.top.ownerId]?.side === x.A.side,
};

/** 1つの場面で見る物。要る時に1度だけ数える */
class Ba {
  constructor(G, s) { this.G = G; this.s = s; this.kk = G.kk; this.m = G.kk.m; this.M = G.kk.moves; this.K = G.K; this.A = s.actors[G.me]; this.memo = new Map(); this.kv = new Map(); }
  once(k, f) { if (!this.kv.has(k)) this.kv.set(k, f()); return this.kv.get(k); }
  /** 場に在る、その名前の物({ ue, kabe }。ba-mono.js)。無ければ null */
  oki(n) { return this.once('oki', () => baMono(this.s, this.A)).get(na(n)) ?? null; }
  /** b が、条件 j の物から v マス以内(0 は、その上)に居るか */
  soba(j, b) { return hanare(this.oki(j.n), b, b.pos, j.v) === 0; }
  /** その呪文を、この場面で唱えられるか */
  tsukaeru(id) { return this.once('tk' + id, () => { try { return this.m.spell.castBlocker(this.s, this.A.id, id, {}) === null; } catch { return false; } }); }
  get hs() { return this.once('hs', () => this.M.hostiles(this.s, this.A)); }
  /** 立っている、ほかの味方 */
  get al() { return this.once('al', () => this.M.allies(this.s, this.A).filter((b) => b.id !== this.A.id && isMain(b))); }
  /** 倒れている味方 */
  get ta() { return this.once('ta', () => this.M.fallen(this.s, this.A)); }
  /** 割り込みの相手になる、積まれた物。自分のターンや開戦前は無い */
  get top() { return this.G.kind === 'window' ? this.s.stack?.items?.at(-1) ?? null : this.G.toi; }
  /** 敵のした事か */
  get teki1() { const t = this.top; return !!t && isHostile(this.A, this.s.actors[t.ownerId] ?? this.A); }
  /** その手に狙われた者。敵のした事でなければ null */
  get nerawareta() { return this.once('nw', () => { const t = this.top; if (!this.teki1) return null; const l = t.targets?.length ? t.targets : [t.attack?.targetId ?? t.targetId].filter(Boolean); return new Set(l.map((x) => (typeof x === 'string' ? x : x?.id))); }); }
  /** 次の敵のターンに倒される見込み(%) */
  kiken(b) {
    const u = this.once('uk', () => { this.kk.uketomeru(this.s, this.A, this.A.pos, this.hs, this.K); const u = this.kk.uk, o = new Map(); if (u) { u.f.forEach((q, i) => o.set(q.id, 100 * shinu(u, i, q))); o.set(this.A.id, 100 * shinu(u, u.f.length, this.A)); } return o; });
    return u.get(b.id) ?? 0;
  }
  /** 後ろで戦う者か */
  ushiro(b) { return this.once('us' + b.id, () => this.kk.ichiNo(this.s, b, this.K) !== 'mae'); }
  /** このターンのうちに、歩いて届く手で倒せそうか */
  taoseru(h) {
    return this.once('to' + h.id, () => {
      const A = this.A, saki = this.G.kind === 'reel', hp = Math.max(0, h.hp.now) + bars(h), ar = [false, true].map((q) => Math.max(0, armorOf(this.m, this.s, h, q))); let w = 0, b = 0; const y = []; try { w = saki ? this.M.ushi.walk(this.s, A) : this.m.flow.remainingMove(this.s, A.id); } catch { /* 読めない時は歩かない */ }
      for (const o of this.K.T0 ?? this.K.T) { if ((o.mp ?? 0) > A.mp.now || gapOf(A, h) - w > o.range + 0.05 || o.hit < 0.3) continue; const v = kizu(o, ar[o.magic ? 1 : 0]) / Math.max(0.05, Math.min(1, o.hit)); if (!o.act) y.push(v); else if (saki || A.economy.actionRight === 'ready') b = Math.max(b, v); }
      y.sort((p, q) => q - p); return b + (y[0] ?? 0) + (y[1] ?? 0) >= 0.9 * hp;
    });
  }
  /** 前のターンに自分が攻撃した者(武器の攻撃と、攻める呪文) */
  get zenkai() {
    return this.once('zk', () => { const o = new Set(this.A.usage?.attackedLastRound ?? []), r = this.s.round.number - 1; for (const e of this.s.stackHistory ?? []) if (e.kind === 'spell' && e.ownerId === this.A.id && e.round === r) { const d = (this.A.spells ?? []).map((id) => this.s.spells[id]).find((q) => q && na(q.name) === na(e.name)); if (d && shuOf(this.m, d).has('kougeki')) for (const t of e.targets ?? []) o.add(typeof t === 'string' ? t : t?.id); } return o; });
  }
  /** この戦いで唱えた回数。本物の記録と、いま試している並びの分 */
  kaisuu(id) { const k = this.G.kaisuu; return (k ? k.get(na(this.s.spells[id]?.name)) ?? 0 : (this.A.usage?.spellsCast ?? []).filter((x) => x === id).length) + (this.s._kz?.[id] ?? 0); }
  /** クールダウンの残りのラウンド。戦いの終わりまで使えない物は99 */
  nokori(id) { const u = this.A.spellStates?.[id]?.unusable, r = this.s.round.number; return !u ? 0 : u.until === 'combat' ? 99 : u.until.fromRound <= r && r <= u.until.toRound ? Math.max(1, u.until.toRound - r + 1) : 0; }
  /** 割り込まずに通した時に、狙われた者が受ける傷(当たった時の平均。外れた分は入れない)と、倒れる割合。自分が狙われていれば自分、違えば一番痛い味方 */
  get uke() {
    return this.once('uke', () => {
      if (this.G.toi) { const b = this.s.actors[this.G.aite]; return { kizu: b ? Math.max(1, b.hp.now + bars(b)) : 0, taore: 1 }; } // 「倒れる傷を止めますか」と聞かれている時
      const t = [...(this.nerawareta ?? [])], l = t.includes(this.A.id) ? [this.A.id] : t.filter((id) => this.s.actors[id]?.side === this.A.side), o = new Map(l.map((id) => [id, { k: 0, t: 0, a: 0 }])); let n = 0;
      for (let i = 0; i < 10; i++) { const d = this.kk.saikoro(i), z0 = this.kk.eng.applyAll(this.s, [{ type: 'pass', actorId: this.A.id }], d), z = z0 && this.kk.nagasu(z0, this.A.id, d, null); if (!z) continue; n++; for (const [id, q] of o) { const a = this.s.actors[id], b = z.actors[id]; const v = Math.max(0, a.hp.now + bars(a) - (b ? Math.max(0, b.hp.now) + bars(b) : 0)); q.k += v; if (v > 0) q.a++; if (!b || !isUp(b)) q.t++; } }
      let r = { kizu: 0, taore: 0 }; if (n) for (const q of o.values()) { const v = q.a ? q.k / q.a : 0; if (v >= r.kizu) r = { kizu: v, taore: q.t / n }; } return r;
    });
  }
}

const SHU = new WeakMap(), ASHI = new Set(['拘束', '鈍足', '恐怖', '麻痺', '気絶', '朦朧']); // 足が止まるか、寄って来られなくなる状態
/** 呪文の種類(genri-kotoba.js の SHURUI)。1枚が何種類かを兼ねる事もある */
export function shuOf(m, d) {
  let r = SHU.get(d); if (r) return r; const w = spellWorth(m, d), sp = w.sp, f = new Set(); let up = false, down = false;
  walk([...(Array.isArray(d.effect) ? d.effect : []), ...(d.modes ?? []).flatMap((x) => x.effect ?? [])], (e) => {
    const n = nfkc(e.id ?? e.name), own = /caster|self/.test(String(e.target ?? ''));
    if (e.type === 'status') { if (HARMFUL.has(n) || WARUI.has(n)) { if (!own && !/attacker/.test(String(e.target))) down = true; } else up = true; }
    if (e.type === 'effect') { if (e.kind === 'debuff') { if (!own) down = true; } else if (e.kind === 'buff' && !e.halveSingleTargetDamage) up = true; }
    if (e.type === 'redirectToSelf') f.add('kabau'); if (!own && !/attacker/.test(String(e.target ?? '')) && (e.type === 'status' && ASHI.has(n) || e.type === 'move' && e.mode === 'pull' || e.type === 'reelIn' || e.type === 'cancelMove' || e.type === 'effect' && (e.noMove === true || (e.modifiers ?? []).some((q) => q?.stat === 'move.distance' && q.value < 0)))) f.add('tomeru');
    if (/^(armNextShot|weaponEnchant|itemEnchant|gainActionRight)$/.test(e.type)) up = true; if (/^(suspendItem|resist)$/.test(e.type) && e.target === 'target' && sp.side === 'hostile') down = true;
  });
  if (sp.hurts && w.dmg > 0 || /"type":"(normalAttack|volley|repeatAttack|spireStrike|weaponDamage|damageFromShedMp|ironAdvance)"/.test(JSON.stringify([d.effect, d.modes]))) f.add('kougeki');
  if (w.heal > 0 && !(w.dmg > 0)) f.add('chiyu'); if (w.barrier > 0) f.add('shouheki'); if (w.mp > 0) f.add('mp'); if (w.resist > 0) f.add('teikou'); if (up && !f.has('kougeki')) f.add('kyouka'); if (down) f.add('jakutai');
  SHU.set(d, r = f); return r;
}

/** その役職の、決まりの中の重さ(keikaku.js の SEI の形)。無いか、形がおかしければ null */
export function yakuSei(id) {
  const q = MOTO.yaku?.[id]?.sei; if (!q || typeof q !== 'object' || !/^(mae|naka|ushiro)$/.test(q.ichi)) return null; const o = { ichi: q.ichi };
  for (const k of ['semeru', 'kowa', 'mamoru', 'yowame']) { const v = Number(q[k]); if (!Number.isFinite(v)) return null; o[k] = hasami(v, 0.1, 2.5); } return o;
}
/** 決まりの原理を、表のとおりの形に直す(1度だけ) */
const naoshita = new WeakMap(), narabi = (l) => { if (!Array.isArray(l)) return []; let v = naoshita.get(l); if (!v) { v = []; l.forEach((g, i) => { try { const x = tadasu(g, i); if (x) v.push(x); } catch { /* 崩れた物は飛ばす */ } }); naoshita.set(l, v); } return v; };
const yakuNoId = (v) => yakuOf(v)?.id ?? null;
/** 盾の味方と殴る人の、入る順の決まり。役職の組で決まり、どの役職にも同じ物を使う。hari: 盾の味方が敵からこのマス数までに居れば、もう張り付いたと数える / made: 何ラウンド目まで待つか。盾の味方が1度でも張り付いたら、その後はもう待たない(戦いの途中でも待つと、足の遅い人が殴れず、盾の人も味方のそばで止まって、待ち合いになった) / koko: ターンの始めに、敵が味方の誰かからこのマス数までに居れば、もう戦いが始まっているので待たない / chika: 敵からこのマス数より遠い所なら、盾の味方より前でもよい(足の遅い人が置いて行かれないため) */
export const TATE = { hari: 3.05, made: 2, koko: 3.05, chika: 6.05, saki: true };
const MACHI = [{ id: 'tate-1', on: true, moshi: [{ k: 'mi.tate', h: 'aru' }], suru: { k: 'tatemachi' }, tsuyo: 3 }], SAKI = [{ id: 'tate-2', on: true, moshi: [{ k: 'me.saki', h: 'aru' }], suru: { k: 'tatesaki' }, tsuyo: 3 }];
const kumiOf = (id) => YAKU.find((x) => x.id === id)?.kumi ?? '', tateNo = (id) => (!JIDOU.tate ? [] : kumiOf(id) === 'タンク' ? (TATE.saki ? narabi(SAKI) : []) : NAGURU.test(kumiOf(id)) ? narabi(MACHI) : []);
/** 近くで殴る役職の組 */
export const NAGURU = /^(ファイター|スレイヤー)$/;
const yakuNo = (id) => { const t = tateNo(id); if (!jidou('yaku', id)) return t; const Y = MOTO.yaku ?? {}, q = Y[id] ?? Y[YAKU.find((x) => x.id === id)?.moto]; return [...t, ...narabi(q?.genri)]; };
const NA = new WeakMap(); // 原理 → 出どころの呪文の名前
const jm = new Map(), jumonNo = (defs) => { if (!jidou('jiku')) return []; const k = defs.map((d) => d.id).join() + '|' + JIDOU.jiku; let v = jm.get(k); if (v && v.f === MOTO.jiku) return v.l; const l = []; try { for (const q of MOTO.jiku?.(defs) ?? []) { if (!jidou('jiku', q?.jiku)) continue; const v = narabi(q?.genri); for (const g of v) NA.set(g, q.na); l.push(...v); } } catch { /* 決まりが壊れていても、頭脳は動く */ } if (jm.size > 40) jm.clear(); jm.set(k, { f: MOTO.jiku, l }); return l; };

const ICHI = new Set(['hanareru', 'yoru', 'todoku', 'ushiro', 'soba', 'aida', 'chirasu', 'yokeru', 'noru', 'tatemachi', 'tatesaki']), NOKOSU = new Set(['mp', 'yoyuu', 'harau']), WAZA = new Set(['ju', 'shu', 'bu', 'kou', 'no', 'gen', 'atsu', 'hashiru', 'hashiyoru']), HASHIRU = new Set(['hashiru', 'hashiyoru']);
/** 自分がこのターンにした事(行動権を使った、唱えた、払った、歩いた、置いた)の条件か。立ち位置と残す物では、ターンの終わりの場面で見る。「行動権を使った後なら離れる」「水源があるなら、その上に立つ」を、撃つ前や置く前から計画に入れるため */
const OWARI = (j) => /^(me\.ken|ju\.kono|me\.haraiT|oki\.aru|ju\.nokoru)$/.test(j.k) || j.k === 'me.aruita' && j.h === 'aru';
/** 「この呪文を、このターンに唱えた」の条件が在る組か */
const KONO = (q) => q.jp.some((j) => j.k === 'ju.kono' && j.h !== 'nai');
/** 相手を選ばない条件の組か */
const DARE = (q) => !q.jt.length && !q.jm.length;
/** 同じ組の物は、強い出どころが1本でも働いていれば、弱い出どころの物を使わない */
const KUMI = { hanareru: 'kyori', yoru: 'kyori', todoku: 'kyori' };
const maeE = (r) => r.k === 'yoru' && r.v <= 3 || r.k === 'aida', ushiroE = (r) => r.k === 'hanareru' && r.v >= 4 || r.k === 'ushiro' || r.k === 'tatemachi' || r.k === 'todoku' && r.R > 3.5;
/** 両方は守れない立ち位置か */
const kenka = (a, b) => maeE(a) && ushiroE(b) || ushiroE(a) && maeE(b) || a.k === 'hanareru' && b.k === 'yoru' && a.v > b.v + 0.5 || a.k === 'yoru' && b.k === 'hanareru' && b.v > a.v + 0.5;

/** q は r より強いか(出どころ、核の決まりどうしなら先に書いた核、残りは上の行) */
const ueda = (q, r) => q.src < r.src || q.src === r.src && (q.kj < r.kj || q.kj === r.kj && q.jun1 < r.jun1);
/** q は、r とは別の核の決まりで、先に書いてある方か。同じ軸の、核と軸だけの決まりは、一緒に使うように書いてあるので、別とは見ない(kj は aishou/kaku-genri.js の senGenri) */
const saki = (q, r) => q.src === KAKU && r.src === KAKU && q.kj < r.kj && (Math.floor(q.kj / 10) !== Math.floor(r.kj / 10) || !!(q.g.kaku && r.g.kaku));
/** 割り込みでだけ唱えられる呪文か */
const waru = (sp) => !!(sp.interruptOnly || sp.counter && !sp.flash);
/** 同じ組の物は、一番強い出どころの分だけにする */
const tsuyoiKumi = (l) => { if (l.length < 2) return l; const o = new Map(); for (const r of l) { const k = KUMI[r.k] ?? r.k; o.set(k, Math.min(o.get(k) ?? 9, r.src)); } return l.filter((r) => r.src === o.get(KUMI[r.k] ?? r.k)); };

/** 本人が「立ち位置」を選んでいる時は敵との距離と味方のそばの決まり、「守る相手」を選んでいる時は味方のそばの決まりを、役職の分から外す */
const kiruNo = (npc) => new Set([...(npc?.ichi ? ['hanareru', 'yoru', 'todoku', 'ushiro', 'aida', 'soba'] : []), ...(String(npc?.mamoru ?? '').trim() ? ['aida', 'soba'] : [])]);
const honninNo = (npc) => yomu(Array.isArray(npc?.genri) || npc?.off ? { l: Array.isArray(npc?.genri) ? npc.genri : yomu(npc?.genri).l, off: npc?.off } : npc?.genri);
const MOTONA = ['jibun', 'kaku', 'jiku', 'yaku'];
/** その人に効いている行動原理の全部を、強い順に返す(条件が揃っているかは見ない)。画面で、id から中身を引くための物。先に yonda を待つ。
 *  yaku: npc.yaku が無い時に使う役職の id。戻り: [{ id, moto: 'jibun' | 'kaku' | 'jiku' | 'yaku', tsuyo, na, genri }]。na は核の呪文か、呪文か、役職の名前、genri は言葉の表の bun() にそのまま渡せる物 */
export function kiku(state, actorId, npc = null, yaku = null) {
  const A = state?.actors?.[actorId]; if (!A) return []; let y = { l: [], off: [] }; try { y = honninNo(npc); } catch { /* 読めない字は、書いていない物とする */ }
  const off = new Set(y.off), kiru = kiruNo(npc), Y = yakuNoId(npc?.yaku) ?? yaku, o = y.l.filter((g) => g.on !== false).map((g) => ({ id: g.id, moto: MOTONA[HONNIN], tsuyo: g.tsuyo, na: '', genri: g })); if (A.isPc !== true) return o;
  const kn = jidou('kaku') ? kakuNo(state, A, npc, Y) : null; for (const x of kn?.off ?? []) off.add(x); for (const g of kn?.l ?? []) if (g.on !== false && !off.has(g.id) && !(kiru.has(g.suru.k))) o.push({ id: g.id, moto: MOTONA[KAKU], tsuyo: g.tsuyo, na: kn.na.get(g.id) ?? '', genri: g });
  for (const g of jumonNo((A.spells ?? []).map((id) => state.spells[id]).filter(Boolean))) if (g.on !== false && !off.has(g.id)) o.push({ id: g.id, moto: MOTONA[JUMON], tsuyo: g.tsuyo, na: NA.get(g) ?? '', genri: g });
  for (const g of yakuNo(Y)) if (g.on !== false && !off.has(g.id) && !kiru.has(g.suru.k)) o.push({ id: g.id, moto: MOTONA[YAKUSHOKU], tsuyo: g.tsuyo, na: YAKU.find((x) => x.id === Y)?.na ?? '', genri: g }); return o;
}

export class Genri {
  /** 1人分を組む。働く物が1本も無ければ null。kind: turn window opportunity reel pre / tome: このターンの間、続ける立ち位置と残す物の覚え(Map) / kaisuu: この戦いで唱えた回数(名前 → 回数) / aite: 機会攻撃の相手、「倒れる傷を止めますか」の問い(choice)では倒れそうな者 */
  static tsukuru(kk, s, A, npc, K, { kind = 'turn', tome = null, kaisuu = null, aite = null } = {}) {
    if (kk.o.genri === false || !npc?.genri && !(A.side === 'pc' && A.isPc === true && !A.summoner)) return null;
    const G = kk.G0 = new Genri(kk, s, A, npc, K, { kind, tome, kaisuu, aite }); return G.karappo ? null : G; // G0 は、画面に見せる分(mita)のために残す
  }
  constructor(kk, s, A, npc, K, { kind, tome, kaisuu, aite }) {
    Object.assign(this, { kk, K, me: A.id, kind, tome, kaisuu, aite, s0: s, ba: new WeakMap(), A0: A, toi: null }); { const k = tome?.get('koko') ?? K.teki.some((id) => K.tomo.some((q) => isUp(s.actors[q]) && gapOf(s.actors[q], s.actors[id]) <= TATE.koko)); tome?.set('koko', k); this.koko = k; const h = tome?.get('mada1') ?? !kk.hari?.has(A.id); tome?.set('mada1', h); this.mada1 = h; } /* koko: ターンの始めに、もう敵が誰かの目の前に居たか。居たなら、盾の味方を待たない。mada1: ターンの始めに、自分がまだ1度も敵に張り付いていないか */ if (kind === 'choice') { const t = s.stack?.items?.at(-1), f = t && isHostile(A, s.actors[t.ownerId] ?? A) ? t : null; this.toi = { kind: f?.kind ?? 'attack', ownerId: f?.ownerId ?? K.teki[0], spellId: f?.spellId, targets: [aite] }; } const m = kk.m, off = new Set(), moto = [[], [], [], []];
    try { const y = honninNo(npc); moto[HONNIN] = y.l; for (const x of y.off) off.add(x); } catch { /* 読めない字は、書いていない物とする */ }
    if (A.isPc === true && kk.o.genri !== 'honnin' && kk.o.kaku && jidou('kaku')) { const v = kakuNo(s, A, npc, K.yaku), nani = (g) => (g?.suru?.n ? g.suru.k + '|' + g.suru.n : null), kaita = new Set(moto[HONNIN].filter((g) => g.on !== false && !kakikaeta(g.id)).map(nani).filter(Boolean)); moto[KAKU] = v.l.filter((g) => /^k-yori-/.test(g.id) || !kaita.has(nani(g))); /* 本人が一から書いた呪文や能力には、重ねない。前から在る決まりを書き換えた物は、その1本(off に入っている)だけが替わる */ for (const x of v.off) off.add(x); }
    if (A.isPc === true && kk.o.genri !== 'honnin') { moto[JUMON] = jumonNo((A.spells ?? []).map((id) => s.spells[id]).filter(Boolean)); moto[YAKUSHOKU] = yakuNo(K.yaku); }
    const ar = K.teki.length ? K.arm[K.teki[0]] : [1, 1]; let yoi = 0; for (const o of K.T) if (o.act) yoi = Math.max(yoi, kizu(o, ar[o.magic ? 1 : 0])); this.U = Math.max(6, 0.6 * yoi * K.sei.semeru);
    const l = this.l = []; moto.forEach((q, src) => q.forEach((g, i) => { if (g.on === false || src && off.has(g.id)) return; for (const r of this.wakeru(this.kumi(g, src, m, s, A), m, s)) { r.jun1 = i; r.row = 1 + 0.12 * (q.length > 1 ? 1 - i / (q.length - 1) : 1); r.no_ = l.length; l.push(r); } }));
    // いまの場面で働く物
    const toki = kind === 'turn' ? 'turn' : kind === 'pre' ? 'pre' : 'mado', ima = []; for (const r of l) { if (!r.tsuyo || r.toki !== toki) continue; const R = this.hajime(r, s); if (R) { r.R0 = R; ima.push(r); } }
    { const kiru = kiruNo(npc); for (let i = ima.length - 1; i >= 0; i--) if ((ima[i].src === YAKUSHOKU || ima[i].src === KAKU) && kiru.has(ima[i].k)) ima.splice(i, 1); } this.sorotta = ima;
    const dochira = (r) => ICHI.has(r.k) && r.k !== 'hashiru' || NOKOSU.has(r.k), nokoru = [...ima.filter((r) => WAZA.has(r.k) || dochira(r)), ...tsuyoiKumi(ima.filter((r) => !WAZA.has(r.k) && !dochira(r)))];
    for (const r of nokoru) { const o = OMOMI[r.src]; r.w = r.row * (r.tsuyo === 3 ? Math.max(o.min, o.k * this.U) : (/^k-yori-/.test(r.id) ? OMOMI[HONNIN].n : o.n) * this.U); } /* 自分で選んだ核は、本人が「なるべく唱える」と書いた時と同じ重さ */
    this.dame = minnaShinai(l.filter((r) => !r.tsuyo && (r.toki === toki || r.toki === 'zenbu' && !r.hoka.has(toki)))); this.te = nokoru.filter((r) => WAZA.has(r.k) && !this.sunda(r, s) && this.fusagu(r, s)); this.nokosu = nokoru.filter((r) => NOKOSU.has(r.k)); this.mado = nokoru.filter((r) => !WAZA.has(r.k) && !NOKOSU.has(r.k) && !ICHI.has(r.k) && r.k !== 'nerau'); this.suri = nokoru.find((r) => r.k === 'surinuke') ?? null;
    { const nani = (r) => r.k + (r.g.suru.n ?? ''), q = this.te.filter((r) => r.tsuyo === 3).sort((a, b) => a.src - b.src || a.kj - b.kj || a.jun1 - b.jun1), ks = [...new Set(q.map(nani))], d = ks.length > 1 ? Math.min(10, 30 / (ks.length - 1)) : 0; for (const r of q) r.w += d * (ks.length - 1 - ks.indexOf(nani(r))); for (const r of q) { r.mae = q.filter((x) => saki(x, r) && nani(x) !== nani(r)); if (r.mae.length) r.w = Math.min(r.w, 0.9 * Math.min(...r.mae.map((x) => x.w))); } } // 「必ず」どうしで、片方しか出来ない時は、上の行が勝つように差を付ける。別の核の「必ず」どうし(mae)なら、先に書いた核が必ず勝つ
    this.tatsu = []; const jun = (r) => [r.src, r.kj, -r.tsuyo, r.src && r.kumi.every((q) => !q.jp.length && DARE(q)) ? 1 : 0, r.jun1]; for (const r of nokoru.filter((r) => ICHI.has(r.k)).map((r) => { if (r.k === 'todoku') r.R = this.hanni(r, s, A); return r; }).sort((a, b) => { const p = jun(a), q = jun(b); for (let i = 0; i < 5; i++) if (p[i] !== q[i]) return p[i] - q[i]; return 0; })) this.tatsu.push(r); // 強い順。核の決まりは、強さより先に、書いた順で比べる。どれが働くかは、場面ごとに tatsuIma で選ぶ
    this.hn = 0; this.ky = false; this.ken0 = A.economy.actionRight === 'ready' || !!tome?.has('ken'); if (this.ken0) tome?.set('ken', true); // このターンに、まだ行動権がある場面が1度でもあったか
    this.kanarazu = [...this.te, ...this.tatsu, ...this.nokosu].some((r) => r.tsuyo === 3);
    // 「この呪文を唱えたら、これも」の決まりで、まだ1つ目を唱えていない物。1つ目だけを唱えて終える並びを、組む時に避ける
    this.renza = kind !== 'turn' ? [] : l.filter((r) => r.tsuyo && r.toki === 'turn' && WAZA.has(r.k) && !ima.includes(r) && r.kumi.some(KONO) && this.fusagu(r, s)).map((r) => { const o = OMOMI[r.src]; return { r, w: r.row * (r.tsuyo === 3 ? Math.max(o.min, o.k * this.U) : o.n * this.U) }; });
    this.genkai = this.te.some((r) => r.k === 'gen'); this.atsu = this.te.some((r) => r.k === 'atsu'); this.yurusu = new Set(l.filter((r) => r.src === HONNIN && r.tsuyo && r.k === 'ju').flatMap((r) => [...r.ids])); this.kz = l.some((r) => r.kumi.some((q) => [...q.jp, ...q.ato].some((j) => j.k === 'ju.kaisuu' || j.k === 'ju.nokoru')));
    { const mi = (r) => this.soro(r, r.R0).some((q) => q.jp.some((j) => j.k === 'wa.mikata')); this.mikata = this.te.some(mi); if (this.mikata) this.te = this.te.filter(mi); } this.omo = kind === 'turn' ? this.neraiOmo(nokoru.filter((r) => r.k === 'nerau'), s) : null;
    this.renzaId = new Set(this.renza.flatMap(({ r }) => [...(r.ids ?? r.sem ?? [])]));
    this.karappo = !this.renza.length && !this.te.length && !this.tatsu.length && !this.nokosu.length && !this.dame.length && !this.mado.length && !this.omo;
    if (globalThis.process?.env?.GENRI && !this.karappo) console.error(`   原理 ${A.name.slice(0, 3)} [${K.yaku}] ${kind} R${s.round.number} U${this.U.toFixed(1)} ` + [...nokoru.map((r) => `${r.id}${r.tsuyo === 3 ? '!' : ''}${r.w ? '=' + r.w.toFixed(0) : ''}`), ...this.dame.map((r) => '×' + r.id)].join(' '));
  }
  /** 戻り R の時に、そろっている組 */
  soro(r, R) { return R.k ? R.k.map((i) => r.kumi[i]) : r.kumi; }

  // ---- 読む ----
  /** 名前か id から、その人が持っている呪文の id */
  jumon(n, s, A) { const l = A.spells ?? []; if (l.includes(n)) return [n]; const k = na(n); return l.filter((id) => s.spells[id] && (na(s.spells[id].name) === k || String(s.spells[id].id) === n)); }
  /** 原理1本を、働く時ごとに分ける。組の片方だけが開戦前や割り込みの条件の時は、同じ時の組を集めた物が、時ごとに1つ出来る。種類で選ぶ原理は、自分のターンに唱える呪文の分と、割り込みでだけ唱える呪文(手繰り寄せなど)の分に分ける。
   *  「しない」のいつでも見る組は、開戦前と割り込みの分にも入れる(hoka: ほかに分けた時。その時は、そちらだけを使う)。ids と sem は、組ごとに違う時だけ、組にも残す(wake) */
  wakeru(r, m, s) {
    if (!r) return []; const o = new Map(), put = (t, q) => { const l = o.get(t); if (l) l.push(q); else o.set(t, [q]); }, w = r.k === 'shu' && r.kumi.some((q) => q.toki === 'turn') ? [...r.ids].filter((id) => waru(specOf(m, s.spells[id]))) : [];
    for (const q of r.kumi) if (q.toki === 'turn' && w.length) { put('turn', { ...q, ids: new Set([...r.ids].filter((id) => !w.includes(id))) }); put('mado', { ...q, toki: 'mado', ids: new Set(w) }); } else put(q.toki, q);
    const zen = o.get('zenbu'), hoka = new Set([...o.keys()].filter((t) => t !== 'zenbu')); return [...o].map(([toki, l]) => {
      const kumi = zen && toki !== 'zenbu' ? [...zen, ...l] : l, z = { ...r, toki, kumi, hoka, wake: [] }; for (const n of ['ids', 'sem']) if (kumi.some((q) => q[n])) { z[n] = new Set(kumi.flatMap((q) => [...(q[n] ?? r[n])])); if (kumi.some((q) => (q[n] ?? r[n]).size < z[n].size)) z.wake.push(n); }
      for (const n of ['jp', 'jt', 'jm', 'ato']) z[n] = kumi.length > 1 ? kumi.flatMap((q) => q[n]) : kumi[0][n]; return z; // 組を分けずに並べた物。前の台本(k73-renza など)が見るために残す。条件は、必ず kumi を見る
    });
  }
  /** 原理1つを、すぐ見られる形にする。その人が持っていない物を使う原理は、働かないので null */
  kumi(g, src, m, s, A) {
    const q = g.suru, d = koudouOf(q.k); if (!d) return null; const r = { g, id: g.id, src, kj: g.kj ?? 0, k: d.id, tsuyo: g.tsuyo, to: q.to, jun: q.jun, v: q.v, by: q.by, kumi: [] };
    kumiNo(g).forEach((l, ban) => { // 持っていない呪文を見る組と、読めない条件の在る組は、その組だけを捨てる
      const w = { ban, jp: [], jt: [], jm: [], ato: [] }; for (const j of l) { const c = joukenOf(j.k); if (!c || !MIRU[j.k]) return; let x = j; if (j.k.startsWith('ju.')) { const ids = this.jumon(j.n, s, A); if (!ids.length) return; x = { ...j, ids }; } (c.to === 'foe' ? w.jt : c.to === 'ally' ? w.jm : w.jp).push(x); } r.kumi.push(w);
    }); if (!r.kumi.length) return null;
    if (d.id === 'ju') r.ids = new Set(this.jumon(q.n, s, A)); else if (d.id === 'shu') r.ids = new Set((A.spells ?? []).filter((id) => s.spells[id] && shuOf(m, s.spells[id]).has(q.n)));
    else if (d.id === 'kou') { const l = (A.spells ?? []).filter((id) => s.spells[id] && shuOf(m, s.spells[id]).has('kougeki')); r.sem = new Set(l); for (const w of r.kumi) w.sem = r.tsuyo && w.jp.some((j) => j.k === 'me.ken' && j.h === 'aru') ? new Set(l.filter((id) => { const sp = specOf(m, s.spells[id]); return !sp.flash && !sp.echo; })) : r.sem; } // 「行動権が残っているなら」と書いてある時は、行動権を使う攻撃だけを数える
    else if (d.id === 'bu' && q.n) r.buki = new Set(A.weapons.filter((w) => na(w.name) === na(q.n)).map((w) => w.id)); else if (d.id === 'no') r.nou = na(q.n);
    else if (d.id === 'todoku' && q.n) { r.ids = new Set(this.jumon(q.n, s, A)); if (!r.ids.size) { r.ids = null; r.buki = new Set(A.weapons.filter((w) => na(w.name) === na(q.n)).map((w) => w.id)); } }
    if (r.ids && WAZA.has(d.id) && (q.to === 'ally' || q.to === 'foe')) r.ids = new Set([...r.ids].filter((id) => { const sp = specOf(m, s.spells[id]); return sp.interruptOnly || sp.kind !== 'self' && !(q.to === 'ally' && sp.kind === 'none') || okuMade(s.spells[id]) !== null; }));
    if (r.ids && !r.ids.size || r.buki && !r.buki.size) return null; if (r.nou !== undefined && !nouOf(A).some((q) => q.n.includes(r.nou))) return null;
    const dake = r.ids && d.kumi === 'waza' && [...r.ids].every((id) => waru(specOf(m, s.spells[id])));
    for (const w of r.kumi) {
      const wa = w.jp.some((j) => j.k.startsWith('wa.')); w.toki = w.jp.some((j) => j.k === 'kaisen') ? 'pre' : wa || d.kumi === 'warikomi' && d.id !== 'surinuke' ? 'mado' : !g.tsuyo ? 'zenbu' : dake ? 'mado' : 'turn';
      if (ICHI.has(d.id) || NOKOSU.has(d.id)) { w.ato = w.jp.filter(OWARI); w.jp = w.jp.filter((j) => !w.ato.includes(j)); }
    }
    return r;
  }
  /** その場面の、見る物の置き場 */
  miruBa(s) { let b = this.ba.get(s); if (!b) this.ba.set(s, b = new Ba(this, s)); return b; }
  /** 条件が揃っているか。どれか1つの組が揃っていれば { F: 当てはまる敵の id, L: 当てはまる味方の id }(選び方の順。そろった組の分を合わせ、同じ人は2度入れない)、1つも揃っていなければ null。
   *  ほかに jt: 敵を条件で絞ったか。組が2つ以上の時は k: そろった組の番号、g: 組ごとの { F, L }、ids と sem: そろった組が使ってよい呪文 も持つ */
  miru(r, s) { const x = this.miruBa(s); let v = x.memo.get(r); if (v === undefined) { try { v = this.miru1(r, x); } catch { v = null; } x.memo.set(r, v); } return v; }
  miru1(r, x) {
    if (!x.A) return null; if (r.kumi.length < 2) { const v = this.miruK(r, r.kumi[0], x); return v && this.narabe(r, x, v.F, v.L, r.kumi[0].jt.length > 0); }
    return this.awase(r, x, r.kumi.map((q) => { try { const v = this.miruK(r, q, x); return v && { F: v.F.map((b) => b.id), L: v.L.map((b) => b.id) }; } catch { return null; } }));
  }
  /** 組1つを見る。そろっていれば { F: 当てはまる敵, L: 当てはまる味方 }、そろっていなければ null */
  miruK(r, q, x) {
    for (const j of q.jp) if (!MIRU[j.k](x, j)) return null; const s = x.s, w = !!x.top, t = x.nerawareta;
    let F = w ? (x.teki1 && s.actors[x.top.ownerId] ? [s.actors[x.top.ownerId]] : []) : this.kind === 'opportunity' && this.aite ? [s.actors[this.aite]].filter(Boolean) : x.hs; if (q.jt.length) { F = F.filter((b) => q.jt.every((j) => MIRU[j.k](x, j, b))); if (!F.length) return null; }
    let L = q.jm.some((j) => j.k === 'mi.taore') || !q.jm.length && r.ids && [...r.ids].every((id) => raises(s.spells[id])) ? x.ta : x.al; if (w && t && q.jp.some((j) => j.k === 'wa.dare' && j.n !== 'me')) L = L.filter((b) => t.has(b.id)); if (q.jm.length) { L = L.filter((b) => q.jm.every((j) => MIRU[j.k](x, j, b))); if (!L.length) return null; }
    return { F, L };
  }
  /** 組ごとの相手 g(そろっていない組は null)を、1つに合わせる */
  awase(r, x, g) {
    const k = [], F = new Set(), L = new Set(); g.forEach((q, i) => { if (!q) return; k.push(i); for (const id of q.F) F.add(id); for (const id of q.L) L.add(id); }); if (!k.length) return null;
    const jun = (S, l) => { const o = l.filter((b) => S.delete(b.id)); for (const id of S) if (x.s.actors[id]) o.push(x.s.actors[id]); return o; }, R = this.narabe(r, x, jun(F, x.hs), jun(L, [...x.al, ...x.ta]), k.every((i) => r.kumi[i].jt.length > 0)); // どの組が先でも、同じ並びになるように、場面の並びの順へ戻す
    R.k = k; R.g = g; for (const n of r.wake) R[n] = new Set(k.flatMap((i) => [...(r.kumi[i][n] ?? r[n])])); return R;
  }
  /** 当てはまった相手を、選び方の順に並べる */
  narabe(r, x, F, L, jt) {
    const f = r.jun && { hp: (b) => Math.max(0, b.hp.now) + (r.to === 'foe' ? bars(b) : 0), chikai: (b) => gapOf(x.A, b), tooi: (b) => -gapOf(x.A, b), mp: (b) => (r.to === 'foe' ? -b.mp.now : b.mp.now), abunai: (b) => -x.kiken(b), toru: (b) => -this.toru(x, b) }[r.jun]; if (f) { const l = r.to === 'ally' ? L : F, v = new Map(l.map((b) => [b, f(b)])); l === L ? (L = l.slice().sort((a, b) => v.get(a) - v.get(b))) : (F = l.slice().sort((a, b) => v.get(a) - v.get(b))); }
    return { F: F.map((b) => b.id), L: L.map((b) => b.id), jt };
  }
  /** その敵に、一番良い攻撃で通る傷 */
  toru(x, b) { return x.once('tr' + b.id, () => { const a = [false, true].map((q) => Math.max(0, armorOf(x.m, x.s, b, q))); let v = 0; for (const o of this.K.T) if (o.act) v = Math.max(v, kizu(o, a[o.magic ? 1 : 0])); return v; }); }
  /** いまの場面で働くか。立ち位置と残す物は、このターンに1度でも当てはまれば、ターンの終わりまで続ける(歩いて条件から外れても、途中でやめない) */
  hajime(r, s) {
    const R = this.miru(r, s); if (!this.tome || !(ICHI.has(r.k) || NOKOSU.has(r.k))) return R; const k = r.src + r.id; if (r.kumi.length < 2) { if (R) { this.tome.set(k, R); return R; } const o = this.tome.get(k); return o ?? null; }
    const o = this.tome.get(k), ji = r.kumi.map((q) => q.ban).join(), n = (q) => k + '\n' + q.ban; if (!R && o?.ji === ji) return o.R; // みな外れた時は、前に合わせた物のまま続ける
    r.kumi.forEach((q, i) => { if (R?.g[i]) this.tome.set(n(q), R.g[i]); }); const v = this.awase(r, this.miruBa(s), r.kumi.map((q) => this.tome.get(n(q)) ?? null)); if (v) this.tome.set(k, { R: v, ji }); return v; // 組が2つ以上の時は、組ごとに覚える
  }
  /** このターンに、もう果たしたか */
  sunda(r, s) {
    const A = s.actors[this.me], u = A.usage?.spellsCast ?? []; if (this.kind === 'pre' || this.kind === 'reel' || this.toi) return false;
    if (this.kind === 'window') { if (!r.ids) return false; const M = this.kk.madoMem ??= new Map(), id = s.stack?.items?.at(-1)?.id ?? ''; let q = M.get(id); if (!q) { if (M.size > 60) M.clear(); M.set(id, q = u.slice()); } return u.filter((x) => r.ids.has(x)).length > q.filter((x) => r.ids.has(x)).length; } // 同じ手への割り込みは、1つの原理につき1度だけ
    if (r.k === 'ju' || r.k === 'shu') return u.some((id) => r.ids.has(id)); if (r.k === 'gen') return !!A.limitCasting;
    if (HASHIRU.has(r.k)) { const g = (c) => Math.min(...this.miruBa(s).hs.map((h) => gapOf(A, h, c))); return (A.moveLog ?? []).some((m) => m.mode === 'sprint' && m.round === s.round.number && m.turn === A.id && (r.k === 'hashiru' ? 1 : -1) * (g(m.toCell) - g(m.fromCell)) > 0.5); }
    if (r.k === 'bu' || r.k === 'kou') return r.k === 'kou' && u.some((id) => (r.R0?.sem ?? r.sem).has(id)) || A.economy.actionRight !== 'ready' && (A.usage?.attackedTargets ?? []).length > 0;
    if (r.k === 'no') return nouOf(A).some((q) => q.n.includes(r.nou) && this.kk.moves.actedTimes(s, A, q.itemId, q.eff) > 0); return false;
  }

  /** 強い「しない」が、その原理のする事をまるごと塞いでいないか。塞がれた物を残すと、出来ない手のために近づいたり、行動権を残したりする */
  fusagu(r, s) {
    for (const d of this.dame) { if (!ueda(d, r) || d.g.suru.to && d.g.suru.to !== 'auto' || !d.kumi.some(DARE)) continue; { const R = this.miru(d, s); if (!R || !this.soro(d, R).some(DARE)) continue; } if (d.k === r.k && (r.k === 'gen' || r.k === 'atsu' || r.k === 'hashiru' || r.k === 'no' && d.nou === r.nou || r.k === 'kou' || r.k === 'bu' && (!d.buki || r.buki && [...r.buki].every((x) => d.buki.has(x))))) return false; if (d.k === 'kou' && r.k === 'bu') return false; if (r.ids && d.sem) { r.ids = new Set([...r.ids].filter((x) => !d.sem.has(x))); if (!r.ids.size) return false; } if (r.ids && d.ids) { r.ids = new Set([...r.ids].filter((x) => !d.ids.has(x))); if (!r.ids.size) return false; } }
    return true;
  }

  // ---- 手 ----
  /** 手が狙う者。狙いを書かない手は空 */
  nerai(s, c) {
    const l = c.stack ? [] : [c.target, c.attackTarget, ...(c.targets ?? []), ...Object.values(c.modeTargets ?? {}).flat()].filter((x) => x && s.actors[x]); if (l.length || !c.stack && !(this.kind === 'window' && c.t === 'cast')) return l;
    const t = s.stack?.items?.find((x) => x.id === c.stack) ?? s.stack?.items?.at(-1); return (t?.targets ?? []).map((x) => (typeof x === 'string' ? x : x?.id)); // 割り込みの呪文は、割り込む手に狙われた者を相手と見る
  }
  /** 組ごとに使ってよい呪文が違う時(wake)、手 c を許す組の相手だけに絞った R。分けないと、片方の組だけが許す呪文を、もう片方の組の相手へ唱えても、守った事になる */
  yurusuR(r, c, R) {
    if (c.t !== 'cast' || !(R?.k?.length > 1)) return R; const n = r.k === 'kou' ? 'sem' : 'ids'; if (!r.wake.includes(n)) return R;
    const k = R.k.filter((i) => (r.kumi[i][n] ?? r[n]).has(c.spellId)); return !k.length || k.length === R.k.length ? R : this.shiboruR(r, R, k);
  }
  /** そろった組のうち、k の組の分だけにした R。相手の順は、合わせた時のまま */
  shiboruR(r, R, k) { const F = new Set(k.flatMap((i) => R.g[i].F)), L = new Set(k.flatMap((i) => R.g[i].L)); return { ...R, F: R.F.filter((id) => F.has(id)), L: R.L.filter((id) => L.has(id)), jt: k.every((i) => r.kumi[i].jt.length > 0), k }; }
  /** 狙いが合っているか(0〜1)。選び方のある物は、2番目より後の相手だと少し下がる。z は進めた後の場面 */
  mato(r, s, c, z, R) {
    if (!r.to || r.to === 'auto') return 1; const ids = this.nerai(s, c); if (r.to === 'me') return ids.includes(this.me) || !ids.length && this.jibun(s, c) ? 1 : 0; const L = r.to === 'foe' ? R.F : R.L; let b = Infinity;
    if (ids.length) { for (const id of ids) { const i = L.indexOf(id); if (i >= 0 && i < b) b = i; } } else if (z) L.forEach((id, i) => { if (i < b && kawatta(s.actors[id], z.actors[id])) b = i; });
    if (b === Infinity) return 0; if (!r.tsuyo) return r.jun ? +(b === 0) : r.to === 'ally' || !ids.some((id) => !L.includes(id) && s.actors[id].side !== s.actors[this.me].side) ? 1 : 0; return r.jun ? 1 - 0.2 * Math.min(3, b) : 1;
  }
  /** 置く物 d の、起点(自分・敵・味方)から何マス以内か。書いていなければ、その物の広さから決める。置く物でない時と、おまかせの時は null */
  masu(r, d) { const n = d && r.g?.suru && r.k !== 'shu' && r.to && r.to !== 'auto' ? okuMade(d) : null; return n === null ? null : r.g.suru.masu ?? n; }
  /** 置く物 d を置いてよいマスか(マスの並び → はい・いいえ)。離れたマスに分けて置く物は全部のマス、つながった物はどれか1マスで見る */
  okiba(r, s, R, d) {
    const n = this.masu(r, d); if (n === null) return null; const A = s.actors[this.me], hani = n < 1 ? 0.5 : Math.max(1.5, n) + 0.05, l = (r.to === 'me' ? [A.id] : (r.to === 'foe' ? R?.F : R?.L) ?? []).map((id) => s.actors[id]).filter(Boolean), t = r.jun ? l.slice(0, 1) : l, chikai = (c) => t.some((b) => gapOf(A, b, c) <= hani);
    return (cells) => cells.length > 0 && (okuOf(d).bara ? cells.every(chikai) : cells.some(chikai));
  }
  /** 中の敵が困るだけの物(潮溜まりなど)を、敵の居ない所へ置く手か。おまかせの原理が、自分の足元に置くだけで果たした事になって、敵の所まで行かずに済ませるのを防ぐ */
  karaoki(s, d, c) { const o = okuOf(d); if (o?.komaru !== 'naka' || o.toku) return false; const x = this.miruBa(s), l = okuMasu(d, c); return l.length > 0 && !x.hs.some((h) => l.some((q) => gapOf(x.A, h, q) <= Math.max(0.5, o.r + 1e-9))); }
  /** 置く物を使えと言っている原理の、置く手。元の候補には、頭脳が良いと見た2〜3マスしか無いので、決めた場所の中から選び直して足す。おまかせの時も、得をする人が居ないと見て候補に出していない物(減った人が居ない時の《待宵》など)は足す。計画は、置くマスだけが違う手のうち先に並ぶ1つしか読まないので、列の頭に入れる */
  okiTasu(s, l) {
    if (this.kind === 'turn' && !this.ima) return; const A = s.actors[this.me], M = this.kk.moves, mae = new Map(), put = (q, kimeta = true) => { for (const c of q) if (!mae.has(c.key)) { c.oki = kimeta; mae.set(c.key, c); } }; // oki: 行動原理で場所を決めた手。後から場所を動かさない印
    for (const r of this.te) {
      if (this.kind === 'turn' && this.ima.gm?.includes(r.no_)) continue; const oku = r.k === 'ju' ? [...r.ids].filter((id) => okuOf(s.spells[id])) : r.k === 'no' && r.to !== 'auto' ? nouOf(A).filter((q) => q.n.includes(r.nou) && okuOf(q.f)) : []; if (!oku.length) continue; const R = this.miru(r, s); if (!R) continue;
      for (const q of oku) { if (r.k === 'no') { const ok = this.okiba(r, s, R, q.f); if (ok) put(okuKidou(M, s, A, q.itemId, ok)); } else { const ok = this.okiba(r, s, R, s.spells[q]); if (ok || okuOf(s.spells[q]).toku && !l.some((c) => c.t === 'cast' && c.spellId === q)) put(okuTe(M, s, A, q, ok ?? (() => true), this.kind), !!ok); } }
    }
    if (mae.size) l.splice(0, l.length, ...mae.values(), ...l.filter((c) => !mae.has(c.key)));
  }
  jibun(s, c) { if (c.t === 'act') return true; const d = s.spells[c.spellId], sp = d && specOf(this.kk.m, d); return !!sp && (sp.kind === 'self' || sp.kind === 'none' || !!sp.area?.onSelf); }
  /** その手が、原理の「する事」に当たるか(0〜1) */
  au(r, s, c, z, R) {
    const q = r.g.suru; let f = 1; R = this.yurusuR(r, c, R); switch (r.k) {
      case 'ju': case 'shu': {
        if (c.t !== 'cast' || !r.ids.has(c.spellId) || R?.ids && !R.ids.has(c.spellId)) return 0; if (q.x !== undefined && c.x !== undefined) { const [lo, hi] = this.xHaba(s, c.spellId), x = q.x === 'max' ? hi : q.x === 'min' ? lo : hasami(q.x, lo, hi); f *= 1 - 0.15 * Math.min(4, Math.abs(c.x - x)); }
        if (q.chouka === true && !c.overflow) f *= 0.6; if (q.chouka === false && c.overflow) f *= 0.3; const d = s.spells[c.spellId], ok = this.okiba(r, s, R, d); if (ok) return ok(okuMasu(d, c)) ? f : 0; if (this.karaoki(s, d, c)) f *= 0.3; break; }
      case 'bu': if (c.t !== 'atk' || r.buki && !r.buki.has(c.weaponId)) return 0; break;
      case 'kou': if (c.t !== 'atk' && !(c.t === 'cast' && r.sem.has(c.spellId) && !(R?.sem && !R.sem.has(c.spellId)))) return 0; break;
      case 'no': if (c.t !== 'act' || !nouOf(s.actors[this.me]).some((q) => q.itemId === c.itemId && q.eff === (c.eff ?? 0) && q.index === (c.index ?? 0) && q.n.includes(r.nou))) return 0; { const ok = this.okiba(r, s, R, this.kk.moves.actDef(s.actors[this.me], c)); if (ok) return ok(c.cells ?? []) ? f : 0; } break;
      case 'gen': return c.t === 'limit' ? 1 : 0; case 'atsu': return c.t === 'atsu' ? 1 : 0; case 'hashiru': return c.t === 'move' && c.sprint && (!r.tsuyo || this.kawari(s, c) > 0.5) ? 1 : 0; case 'hashiyoru': return c.t === 'move' && c.sprint && this.kawari(s, c) < -0.5 ? 1 : 0;
      case 'kaihi': return c.t === 'dodge' && (r.tsuyo || !c.free) ? 1 : 0; case 'tate': return c.t === 'shield' || c.t === 'martial' || c.t === 'contest' && c.weaponId ? 1 : 0; case 'kikai': return c.t === 'opp' && c.yes ? 1 : 0;
      case 'nerau': { const l = this.nerai(s, c), A = s.actors[this.me], t = l.filter((id) => isHostile(A, s.actors[id])); return t.length && t.every((id) => (r.jun ? R.F[0] === id : R.F.includes(id))) ? 1 : 0; }
      default: return 0;
    }
    return f * this.mato(r, s, c, z, R);
  }
  /** その歩きで、一番近い敵までの距離が何マス変わるか */
  kawari(s, c) { const x = this.miruBa(s); let a = Infinity, b = Infinity; for (const h of x.hs) { a = Math.min(a, gapOf(x.A, h)); b = Math.min(b, gapOf(x.A, h, c.to)); } return a === Infinity ? 0 : b - a; }
  /** Xの、いま払える一番小さい数と大きい数 */
  xHaba(s, id) { const x = this.miruBa(s); return x.once('x' + id, () => { const d = s.spells[id]; try { const l = x.M.xChoices(s, x.A, d, specOf(x.m, d)); return [Math.min(...l), Math.max(...l)]; } catch { return [0, 99]; } }); }
  /** 「しない」に当たる手を外す。自分より強い原理が「する」と言っている手は残す */
  nozoku(s, l) {
    if (!this.dame.length) return l; const D = []; for (const r of this.dame) { if (r.toki === 'pre' && this.kind !== 'pre') continue; const R = this.miru(r, s); if (R) D.push([r, R]); } if (!D.length) return l;
    return l.filter((c) => { if (c.t === 'pass' || c.t === 'end' || c.t === 'pre' || c.t === 'reelNo' || c.t === 'opp' && !c.yes) return true; const n = D.filter(([r, R]) => this.au(r, s, c, null, R) > 0).map(([r]) => r); if (!n.length) return true; return [...this.te, ...this.mado].some((q) => n.every((r) => ueda(q, r)) && this.au(q, s, c, null, q.R0) > 0); });
  }
  /** 数を決めて払う呪文で、その数の手が候補に無い時に足す */
  fuyasu(s, l) {
    this.okiTasu(s, l);
    for (const r of this.te) { const x = r.g.suru.x; if (typeof x !== 'number' || !r.ids) continue; for (const c of l.filter((c) => c.t === 'cast' && r.ids.has(c.spellId) && c.x !== undefined && !c.overflow)) { const [lo, hi] = this.xHaba(s, c.spellId), v = hasami(x, lo, hi), key = c.key.replace(/x-?\d+$/, 'x' + v); if (v !== c.x && key !== c.key && !l.some((q) => q.key === key)) l.push({ ...c, x: v, key }); } } return l;
  }
  /** 手を1つ進めた時に足す点。戻りは { v, gm }(gm は、この並びで果たした原理の番号)。当たる物が無ければ null */
  tasu(n, c, z, oa) {
    let v = 0, gm = n.gm ?? []; for (const r of this.te) { if (gm.includes(r.no_)) continue; if (!this.nita(r, c)) continue; const R = this.miru(r, n.s); if (!R) continue; let f = this.au(r, n.s, c, z, R); if (f > 0 && (r.k === 'shu' || r.k === 'kou' && c.t === 'cast')) f *= this.kiita(r, n.s, c, z, R); if (!(f > 0.02)) continue; if (!this.yuzuru(r, n.s, z, gm)) v += r.w * f; if (this.kk.o.ue) v -= this.ue(r, n.s, gm); gm = [...gm, r.no_]; }
    if (this.suri && oa > 0.3) v -= this.suri.tsuyo === 3 ? 60 : 3 + 2 * oa; return v || gm !== n.gm ? { v, gm } : null;
  }
  /** 後の核の「必ず」r を、先の核の「必ず」がまだ出来る時に、行動権を使ってしたか。その時は、した事に数えるだけで、点は足さない */
  yuzuru(r, s, z, gm) { if (!r.mae?.length) return false; const A = s.actors[this.me]; return A.economy.actionRight === 'ready' && z?.actors[this.me]?.economy.actionRight !== 'ready' && r.mae.some((q) => !gm.includes(q.no_) && this.dekiru(q, s, A) === 1); }
  /** 種類で選んだ呪文が、実際に効いた割合(0〜1)。満タンの人を治した、MPがあふれた、もう付いている強化を重ねた、などは果たした事に数えない */
  kiita(r, s, c, z, R) {
    const m = this.kk.m, d = s.spells[c.spellId], w = spellWorth(m, d), me = this.me, X = this.miruBa(s), P = r.to === 'me' ? [me] : r.to === 'ally' ? R.L : r.to === 'foe' ? R.F : [me, ...X.al.map((b) => b.id), ...X.hs.map((b) => b.id)];
    const de = (f, l = P) => l.reduce((t, id) => { const a = s.actors[id], b = z.actors[id]; return a && b ? t + Math.max(0, f(b) - f(a)) : t; }, 0), wa = (v, moto) => (v > 0 ? Math.min(1, v / Math.max(1, 0.5 * moto)) : 0), atarashii = () => P.some((id) => { const a = s.actors[id], b = z.actors[id]; return a && b && b.effects.some((e) => !a.effects.some((q) => q.name === e.name && (q.stacks ?? 1) >= (e.stacks ?? 1))); }), jibun = P.includes(me);
    switch (r.k === 'kou' ? 'kougeki' : r.g.suru.n) {
      case 'chiyu': return wa(de((a) => a.hp.now + (a.id === me ? a.hpPaidTurn ?? 0 : 0)), w.heal) || +(atarashii() && w.sp.kind === 'none');
      case 'shouheki': return wa(de(bars), w.barrier); case 'mp': return wa(de((a) => a.mp.now), w.mp - (jibun ? w.sp.mp ?? 0 : 0)) || +(atarashii() && w.sp.kind === 'none');
      case 'teikou': return wa(de((a) => -(a.resist?.current ?? 0)), w.resist - (jibun ? tsumu(d) : 0)) || +(atarashii() && w.sp.kind === 'none'); case 'kougeki': return +(de((a) => -(Math.max(0, a.hp.now) + bars(a)), r.to === 'foe' ? R.F : X.hs.map((b) => b.id)) > 0 || /"type":"(abilityContest|skillRoll|placeZone|schedule)"/.test(JSON.stringify([d.effect, d.modes])));
      case 'kyouka': case 'jakutai': case 'tomeru': return +(P.some((id) => { const a = s.actors[id], b = z.actors[id]; return a && b && (a.pos.x !== b.pos.x || a.pos.y !== b.pos.y) && id !== me; }) || atarashii() || de((a) => -(a.mp.now), P.filter((id) => id !== me)) > 0 || /"type":"(abilityContest|skillRoll|weaponEnchant|itemEnchant|armNextShot|gainActionRight)"/.test(JSON.stringify([d.effect, d.modes]))); default: return 1;
    }
  }
  /** 種類だけの、早い見分け */
  nita(r, c) { return r.ids ? c.t === 'cast' && r.ids.has(c.spellId) : r.k === 'bu' ? c.t === 'atk' : r.k === 'kou' ? c.t === 'atk' || c.t === 'cast' && r.sem.has(c.spellId) : r.k === 'no' ? c.t === 'act' : r.k === 'gen' ? c.t === 'limit' : r.k === 'atsu' ? c.t === 'atsu' : HASHIRU.has(r.k) ? c.t === 'move' && !!c.sprint : false; }
  /** 相手になる者の id(狙いの無い物は null) */
  aiteOf(r, s, R) { if (r.to === 'me' || r.k === 'gen' || r.k === 'atsu' || HASHIRU.has(r.k)) return null; if (r.to === 'foe') return R.F; if (r.to === 'ally') return R.L; const A = s.actors[this.me]; if (r.k === 'bu' || r.k === 'kou') return R.F; if (r.ids) { const d = s.spells[[...r.ids][0]], sp = specOf(this.kk.m, d); return sp.kind === 'self' || sp.kind === 'none' || sp.area?.onSelf ? null : sp.side === 'ally' || !sp.hurts && sp.helps ? [...R.L, A.id] : R.F; } return null; }
  /** その原理の手が届く距離。距離を見ない物は null */
  hanni(r, s, A) {
    const m = this.kk.m, M = this.kk.moves; if (r.k === 'kou') { let v = this.hanni({ k: 'bu' }, s, A); for (const id of r.sem) { const d = s.spells[id], sp = specOf(m, d); if (sp.range !== null && sp.kind !== 'self' && sp.mp <= A.mp.now) v = Math.max(v, sp.range + M.rangeBonus(s, A, d)); } return v; }
    if (r.ids) { let v = null; for (const id of r.ids) { const d = s.spells[id], sp = specOf(m, d); if (sp.range === null || sp.kind === 'self') continue; v = Math.max(v ?? 0, sp.range + (this.masu(r, d) ?? 0) + M.rangeBonus(s, A, d)); } if (v !== null || r.k !== 'todoku') return v; }
    if (r.k === 'bu' || r.buki) { let v = 0; for (const w of A.weapons) if (!r.buki ? !w.unarmed || A.weapons.length === 1 : r.buki.has(w.id)) v = Math.max(v, w.kind === 'melee' || w.kind === 'magic' ? Math.max(1.5, w.range) : w.range); return v || 1.5; }
    if (r.k === 'todoku') return this.K.R + this.kk.nobi(A, this.K); if (r.k === 'no') { const f = nouOf(A).find((q) => q.n.includes(r.nou))?.f; return !f ? null : typeof f.range === 'number' ? f.range : f.attack ? M.reachOf(s, A) : null; } return null;
  }
  /** 一覧で上にある、同じか強い原理が、まだ出来るのに後回しになっている分。本人は、上から順に使われると思って並べている */
  ue(r, s, gm) { if (r.src !== HONNIN) return 0; let n = 0; const A = s.actors[this.me]; for (const q of this.te) { if (q.no_ >= r.no_) break; if (q.src !== r.src || gm.includes(q.no_) || q.w < r.w - 0.01) continue; if (this.dekiru(q, s, A) && ++n >= 2) break; } return n * this.kk.o.ue; }
  /** まだ果たしていない原理のうち、いま出来る物の見込み(途中の順番付けにだけ使う) */
  mada(s, A, gm) {
    let a = 0, f = 0; for (const r of this.te) { if (gm?.includes(r.no_)) continue; const q = this.dekiru(r, s, A); if (q === 1) a = Math.max(a, 0.9 * r.w); else if (q === 2) f += 0.9 * r.w; } if (this.renza.length) for (const { r, w } of this.renzaIma(s, A)) { const q = this.dekiru(r, s, A); if (q === 1) a = Math.max(a, w); else if (q === 2) f += w; } /* owari で引いた分。2つ目がまだ唱えられる間は、順番付けでは戻す */ return a + f + this.noruMada(s, A); // 0.5 だと、先に攻撃した並びだけが残り、攻撃を強める物を後から使う事があった
  }
  /** 「この呪文を唱えたら、これも」の決まりのうち、1つ目を唱えて条件が揃ったのに、まだしていない物。限界詠唱で抵抗が空いた後も、2つ目をしなかった事に変わりは無い */
  renzaIma(s, A, x = this.miruBa(s)) { return this.renza.filter(({ r }) => !this.sunda(r, s) && this.konoSoro(r, s, A, x)); }
  /** 1つ目を唱えて、条件がそろった組が在るか。限界詠唱で抵抗が空いた後も、そろったままと見る */
  konoSoro(r, s, A, x) { return r.kumi.some((q, i) => { if (!KONO(q) || !q.jp.every((j) => A.limitCasting && j.k === 'me.yoyuu' && j.h === 'le' || MIRU[j.k](x, j))) return false; if (DARE(q)) return true; const R = this.miru(r, s); return !!R && (!R.k || R.k.includes(i)); }); }
  /** 0 出来ない、1 行動権を使って出来る、2 行動権なしで出来る */
  dekiru(r, s, A) {
    const ken = A.economy.actionRight === 'ready' && !A.casting; if (HASHIRU.has(r.k)) return +ken; if (r.k === 'atsu') return +(ken && this.kk.moves.karaka(s, A, true)); if (r.k === 'gen') return +(ken && !A.limitCasting && A.castLockRounds <= 0 && A.resist.current >= capOf(this.kk.m, s, A)); if (!ken && r.k === 'bu') return 0; const R = this.miru(r, s); if (!R) return 0; const to = this.aiteOf(r, s, R), todoku = (R1) => !to || R1 === null || to.some((id) => { const b = s.actors[id]; return b && gapOf(A, b) <= R1 + 0.05; });
    if (r.k === 'bu') return +todoku(this.hanni(r, s, A)); if (r.k === 'kou' && ken && todoku(this.hanni({ k: 'bu' }, s, A))) return 1; if (r.k === 'no') return todoku(this.hanni(r, s, A)) ? 2 : 0; let v = 0; for (const id of r.ids ?? r.sem) { if (this.kk.K?.kasanari?.has(id)) continue; /* もう付いていて、かけ直しても変わらない物 */ const d = s.spells[id], sp = specOf(this.kk.m, d), nashi = sp.flash || sp.echo; if (!nashi && !ken || sp.mp > A.mp.now || !todoku(sp.range === null ? null : sp.range + (this.masu(r, d) ?? 0) + this.kk.moves.rangeBonus(s, A, d))) continue; if (this.miruBa(s).tsukaeru(id)) v = Math.max(v, nashi ? 2 : 1); } return v;
  }
  /** 立ち位置の原理を、一番よく守るマス(全部を合わせて一番良い所と、一番強い1本だけで見て一番良い所)。居心地で選んだ1マスだけだと、原理どおりに立つ道が、候補に出ない時がある */
  mamoru(s, A, hs) { const l = this.tatsu.length ? this.tatsuIma(s) : []; if (!l.length) return []; const o = [(c) => this.tachi(s, A, c, hs)]; if (l.length > 1) o.push((c) => 10 * this.hazure(l[0], s, A, c, hs)); return o; }
  /** 行き先に足す所: まだ果たしていない原理の手が、届くようになるマス。届かなければ、一番近づくマス */
  ashi(s, A, walk1, gm, put, best, z, hs) {
    for (const h of this.mamoru(s, A, hs)) put('mv', best(walk1, (c) => 10 * h(c) + z(c)));
    for (const r of this.te) { if (gm?.includes(r.no_)) continue; const R = this.miru(r, s), to = R && this.aiteOf(r, s, R); if (!to?.length) continue; const h = this.hanni(r, s, A); if (h === null) continue; const l = to.map((id) => s.actors[id]).filter((b) => b && b.id !== A.id), g = (c) => { let v = Infinity; for (const b of l) v = Math.min(v, gapOf(A, b, c)); return v; }; if (!l.length || g(A.pos) <= h + 0.05) continue; const w = walk1.filter((c) => g(c) <= h + 1e-9); put('mv', w.length ? best(w, z) : best(walk1, (c) => 2 * g(c) + 0.2 * z(c))); }
  }

  /** 走る行き先 */
  hashi(s, A, run, gm, put, best, z, hs) {
    const near = (c) => { let v = Infinity; for (const h of hs) v = Math.min(v, gapOf(A, h, c)); return v; }, aru1 = (k) => this.te.some((r) => r.k === k && !gm?.includes(r.no_)), S = { sprint: true };
    for (const h of this.mamoru(s, A, hs)) put('run', best(run, (c) => 10 * h(c) + z(c)), S); if (aru1('hashiru')) put('run', best(run, (c) => 0.2 * z(c) - 2 * near(c)), S); if (aru1('hashiyoru')) put('run', best(run, (c) => 0.2 * z(c) + 2 * near(c)), S);
  }
  /** 動く呪文の行き先 */
  yuki(s, A, cs, hs, z) { return this.mamoru(s, A, hs).map((h) => { let b = null, v = Infinity; for (const c of cs) { const x = 10 * h(c) + z(c); if (x < v) { v = x; b = c; } } return b; }).filter(Boolean); }

  // ---- 立ち位置 ----
  /** 立ち位置の原理1本の、d マス外れた時の損。場の物は、範囲の外に居ると意味が無いので、入っていないだけで大きく引く(必ず は base をもう1つ、なるべく は NORU を足す)。ほかの立ち位置の損は9マスで頭打ちだが、場の物は、もっと遠くに在る事も多いので、その先も同じ傾きで足して、何ターンかけても歩いて行かせる */
  son1(r, d) { const z = r.row * (r.tsuyo === 3 ? (TACHI.base * Math.min(1, 2 * d) + TACHI.masu * Math.min(9, d)) * (r.src === YAKUSHOKU ? 0.8 : r.src === KAKU ? 0.8 : 1) : OMOMI[r.src].n * TACHI.n * T_MAE(Math.min(9, d))); if (r.k !== 'noru') return z; const o = Math.max(0, d - 9); return z + r.row * (r.tsuyo === 3 ? TACHI.base * Math.min(1, 2 * d) + TACHI.masu * o : OMOMI[r.src].n * (NORU + TACHI.n * (T_MAE(9 + o) - T_MAE(9)))); }
  /** 場の物のそばに立つ原理で、p に居ると、あと何マス足りないか。入っているか、物がまだ場に無ければ 0 */
  noruSa(r, s, A, p) { return hanare(this.miruBa(s).oki(r.g.suru.n), A, p, r.v) || 0; }
  /** 場の物のそばに立つ原理で、いまの所に居ると引かれる分のうち、まだ歩いて取り戻せる分。先に撃ってから乗る並びが、途中で落ちないように、順番付けの時だけ戻す */
  noruMada(s, A) { if (!this.tatsu.some((r) => r.k === 'noru')) return 0; let z = 0, left = -1; for (const r of this.tatsuIma(s)) { const d = r.k === 'noru' ? this.noruSa(r, s, A, A.pos) : 0; if (!(d > 0)) continue; if (left < 0) left = this.kk.m.flow.remainingMove(s, A.id); if (left >= 1 && d <= left + 0.1) z += 0.9 * this.son1(r, d); } return z; }
  /** p でターンを終えた時の、立ち位置の原理からの外れの損。hn に離れる距離、ky に「敵との距離をここで決め切ったか」を残す(役職のもとの立ち位置と、食い違わないように) */
  tachi(s, A, p, hs) {
    let z = 0; this.hn = 0; this.ky = false; for (const r of this.tatsuIma(s)) { if (r.k === 'hanareru') this.hn = Math.max(this.hn, r.v); else if (KUMI[r.k]) this.ky = true; const d = this.hazure(r, s, A, p, hs); if (!(d > 0.02)) continue; z += this.son1(r, d); } return z;
  }
  /** 立ち位置と残す物が、場面 x で働いているか。始めにそろった組のうち、ターンの終わりに見る条件(ato)もそろう組が1つでも在れば、その組の分だけを合わせた { F, L, jt } を返す。無ければ null。乗る物がまだ場に無い時(noru)も、働いていないと見る。yuru: 「行動権が残っているなら」は見ない */
  owaru(r, x, yuru = false) {
    if (r.k === 'noru' && !x.oki(r.g.suru.n)) return null; const mi = (q) => q.ato.every((j) => yuru && j.k === 'me.ken' && j.h === 'aru' || MIRU[j.k](x, j)), l = r.kumi; if (l.length < 2) return mi(l[0]) ? r.R0 : null;
    return x.once((yuru ? 'oy' : 'ow') + r.no_, () => { // 相手の順は、始めに選んだまま(組が1つの時と同じ)
      const R = r.R0, k = R.k.filter((i) => mi(l[i])); return k.length === R.k.length ? R : k.length ? this.shiboruR(r, R, k) : null;
    });
  }
  /** 立ち位置の原理の、その場面での相手 */
  ugoku(r, s) { if (r.kumi.length < 2) return r.R0; const x = this.miruBa(s); return this.owaru(r, x) ?? this.owaru(r, x, true) ?? r.R0; }
  /** その場面で働く立ち位置の原理。強い出どころと同じ組の物、強い物と両方は守れない物を外す */
  tatsuIma(s) { const x = this.miruBa(s); return x.once('tatsu', () => {
    const o = [], ima = (r) => !!this.owaru(r, x), onaji = (q, r) => (KUMI[q.k] ?? q.k) === (KUMI[r.k] ?? r.k);
    for (const r of tsuyoiKumi(this.tatsu.filter(ima))) if (!o.some((q) => kenka(q, r) || saki(q, r) && !this.ryoute(q, r, s))) o.push(r);
    if (this.ken0) for (const r of this.tatsu) if (!ima(r) && this.owaru(r, x, true) && !o.some((q) => onaji(q, r) || kenka(q, r) || saki(q, r) && !this.ryoute(q, r, s))) o.push(r); return o; // 「行動権が残っているなら」の立ち位置は、使った後も、ほかに決まりが無ければ続ける
  }); }
  /** 立ち位置の決まり q と r を、両方守れる所が在りそうか。決まりを「どれか1人の v マス以内」(naka)と「みなから v マス以上」(soto)に直し、1つずつ突き合わせる */
  ryoute(q, r, s) {
    const wa = (x) => { const R = this.ugoku(x, s), tatte = (l) => l.map((id) => s.actors[id]).filter((b) => b && isUp(b)), F = R.jt ? tatte(R.F) : this.miruBa(s).hs, v = Math.max(1.5, x.v);
      return x.k === 'hanareru' ? [{ soto: x.v, l: F }] : x.k === 'yoru' ? [{ naka: v, l: F }] : x.k === 'todoku' ? [{ naka: x.R + 2.05, l: F }, { soto: x.R - 0.6, l: F }] : x.k === 'soba' ? [{ naka: v, l: tatte(x.jun ? R.L.slice(0, 1) : R.L) }] : []; };
    const au = (a, b) => { if (!a.l.length || !b.l.length || a.soto !== undefined && b.soto !== undefined) return true; if (a.naka === undefined) [a, b] = [b, a]; const g = (f, h) => (f === h ? 0 : gapOf(f, h)); return a.l.some((f) => (b.naka !== undefined ? b.l.some((h) => g(f, h) <= a.naka + b.naka + 0.01) : b.l.every((h) => g(f, h) + a.naka >= b.soto - 0.01))); };
    const B = wa(r); return wa(q).every((a) => B.every((b) => au(a, b)));
  }
  /** 外れているマスの数。予告された大技の範囲に入るマスは、どこも守れていない物とする */
  /** 殴る人が、敵から何マス以上離れてターンを終えるか。まだ敵に張り付いていない盾の味方のうち、一番前の人から敵までの距離(chika まで)。盾の味方がいない、もう誰かが張り付いた、待つラウンドを過ぎた、次のターンより先を読んでいる時は null */
  tateG(s) { return this.miruBa(s).once('tate', () => { if (s.round.number !== this.s0.round.number || this.koko) return null; let v = Infinity; const hs = this.miruBa(s).hs; if (!hs.length) return null; for (const id of this.kk.matsuTate(this.s0, this.A0, this.K)) { const b = s.actors[id]; if (b && isUp(b)) for (const h of hs) v = Math.min(v, gapOf(b, h)); } return v < Infinity && v > TATE.hari ? Math.min(v, TATE.chika) : null; }); }
  /** 盾の人が、p に立つと、敵に張り付くまで何マス足りないか。殴る味方が立っていない時、もう張り付いた事がある時、待つラウンドを過ぎた時、次のターンより先は null */
  sakiG(s, p = this.A0.pos) { const x = this.miruBa(s); if (s.round.number !== this.s0.round.number || s.round.number > TATE.made || !x.hs.length || !this.mada1 || !x.once('nag', () => x.al.some((b) => NAGURU.test(kumiOf(this.kk.yakuIma(s, b, this.K)))))) return null; let v = Infinity; for (const h of x.hs) v = Math.min(v, gapOf(this.A0, h, p)); return Math.max(0, v - TATE.hari); }
  hazure(r, s, A, p, hs) { const X = this.miruBa(s).once('yk', () => abunai(s, A)); return X && r.k !== 'yokeru' && hairu(X, p) ? 9 + (r.k === 'noru' ? this.noruSa(r, s, A, p) : 0) : this.hazure1(r, s, A, p, hs); }
  /** そばに立つ相手。立っている味方のほかに、ターンの始めから倒れている味方も入れる(「味方が倒れているなら」で選んだ人)。先読みの途中で倒れた人は入れない */
  sobaNo(s, id, iru) { const ta = (x) => this.miruBa(x).ta.some((b) => b.id === id); return iru(id) ?? (ta(this.s0) && ta(s) ? s.actors[id] : null); }
  hazure1(r, s, A, p, hs) {
    const R0 = this.ugoku(r, s), F = R0.jt ? R0.F.map((id) => s.actors[id]).filter((b) => b && isUp(b)) : hs, near = (l, q = p) => { let v = Infinity; for (const b of l) v = Math.min(v, gapOf(A, b, q)); return v; }, iru = (id) => { const b = s.actors[id]; return b && b.id !== A.id && isUp(b) ? b : null; };
    switch (r.k) {
      case 'hanareru': return F.length ? Math.max(0, r.v - near(F)) : 0;
      case 'yoru': return F.length ? Math.max(0, near(F) - Math.max(1.5, r.v)) : 0;
      case 'todoku': { if (!F.length) return 0; const g = near(F), R = this.miruBa(s).once('h' + r.no_, () => this.hanni(r, s, A) ?? this.K.R); return g > R + 2.05 ? g - R - 2 : Math.max(0, 0.9 * (R - 0.6 - g)); } // 射程より2マス遠くまでは、次のターンに歩いて届くので外れにしない(元の計画の、後ろに立つ人と同じ幅)。0にすると、撃った後に射程の外へ下がれず、敵の呪文が届く所に残った
      case 'ushiro': { if (!hs.length) return 0; let f = Infinity, m = Infinity; for (const id of this.K.tomo) { const b = iru(id); if (!b) continue; let g = Infinity; for (const h of hs) g = Math.min(g, gapOf(b, h)); f = Math.min(f, g); if (this.kk.mae(s, b, this.K)) m = Math.min(m, g); } if (m < Infinity) f = m; return f === Infinity ? 0 : Math.max(0, Math.min(f + 1.5, Math.max(f, this.K.R)) - near(hs)); }
      case 'soba': { const l = R0.L.map((id) => this.sobaNo(s, id, iru)).filter(Boolean); return l.length ? Math.max(0, near(r.jun ? l.slice(0, 1) : l) - Math.max(1.5, r.v)) : 0; }
      case 'aida': { const b = R0.L.map((id) => this.sobaNo(s, id, iru)).find(Boolean); if (!b || !F.length) return 0; const h = F.reduce((x, y) => (gapOf(b, y) < gapOf(b, x) ? y : x)), dx = h.pos.x - b.pos.x, dy = h.pos.y - b.pos.y, g = Math.max(0.1, Math.hypot(dx, dy)), k = hasami(((p.x - b.pos.x) * dx + (p.y - b.pos.y) * dy) / (g * g), Math.min(0.5, 1 / g), Math.max(0.5, 1 - 1 / g)); return Math.max(0, Math.hypot(p.x - b.pos.x - k * dx, p.y - b.pos.y - k * dy) - 1); } // 敵と味方を結ぶ線の、どちらの隣でもよい
      case 'tatemachi': { const t = this.tateG(s); return t === null ? 0 : Math.max(0, t - near(hs)); }
      case 'tatesaki': { const t = this.sakiG(s, p); return t === null ? 0 : t; }
      case 'chirasu': { const l = this.K.tomo.map(iru).filter(Boolean); return l.length ? Math.max(0, r.v - near(l)) : 0; }
      case 'noru': { const d = this.noruSa(r, s, A, p); return d && d + 0.05; } // まだ場に無い時は、外れにしない。1マスの違いでも守れていないので、外れは1より大きくする
      case 'yokeru': return this.miruBa(s).once('z' + r.no_, () => { const o = new Set(), n = r.g.suru.n && na(r.g.suru.n); for (const q of s.placed ?? []) if (q.kind === 'zone' && (n ? na(q.name) === n : isHostile(A, s.actors[q.ownerId] ?? A))) for (const c of q.cells ?? []) o.add(c.x + ',' + c.y); return o; }).has(p.x + ',' + p.y) ? 2 : 0;
      default: return 0;
    }
  }

  // ---- 狙う相手 ----
  /** 敵ごとの、与えた傷の重さ。みな同じになる時は null */
  neraiOmo(l, s) {
    const D = this.dame.filter((r) => r.k === 'nerau').map((r) => [r, this.miru(r, s)]).filter((q) => q[1]); if (!l.length && !D.length) return null; const w = new Map(this.K.teki.map((id) => [id, 1])); if (w.size < 2) return null;
    for (const r of l) { const F = new Set(r.jun ? r.R0.F.slice(0, 1) : r.R0.F); if (!F.size) continue; for (const [id, v] of w) w.set(id, v * (F.has(id) ? (r.tsuyo === 3 ? 2.2 : 1 + 0.45 * OMOMI[r.src].n * r.row) : r.tsuyo === 3 ? 0.35 : 1)); }
    for (const [r, R] of D) for (const id of r.jun ? R.F.slice(0, 1) : R.F) if (w.has(id)) w.set(id, 0.15 * w.get(id)); return new Set([...w.values()].map((v) => v.toFixed(3))).size > 1 ? w : null;
  }

  // ---- 残す・進める ----
  /** この並びで果たした「必ず」の重さ。倒されそうな終わり方では、足した分と同じだけを引く。果たせなかった分は引かない */
  hatashita(s, A, gm) {
    let v = 0; for (const r of this.te) if (r.tsuyo === 3 && gm?.includes(r.no_)) v += r.w; const x = this.miruBa(s); if (this.tatsu.length) v += Math.max(0, ...this.tatsuIma(s).filter((r) => r.tsuyo === 3 && this.hazure(r, s, A, A.pos, x.hs) <= 1).map((r) => (r.k === 'noru' ? 56 : 36)));
    if (this.nokosu.some((r) => r.tsuyo === 3 && r.k !== 'harau' && (r.k === 'mp' ? A.mp.now : yoyuu(x, A)) >= r.v)) v += 36; return v;
  }
  /** ターンの終わりに足す点。kk.uk には、いまの立ち位置で受ける見込みが入っている */
  owari(s, A, gm) {
    let z = 0; const A0 = this.A0, x = this.miruBa(s); if (this.kanarazu) { const k = hasami((shinu(this.kk.uk, this.kk.uk?.f.length, A) - 0.5) / 0.4, 0, 1); if (k > 0) z -= k * this.hatashita(s, A, gm); } // 「必ず」でも、倒されると分かっている終わり方は選ばない
    const hiku = { mp: new Map(), yoyuu: new Map() }, yaburu = new Set(); // hiku: 残せなかった分の点(どの核の決まりか → 点)
    for (const r of tsuyoiKumi(this.nokosu.filter((r) => this.owaru(r, x)))) {
      const h = r.row * OMOMI[r.src].n * (r.src === YAKUSHOKU && r.tsuyo !== 3 && r.k !== 'harau' ? 0.5 : 1); // 残りのMPと抵抗の値打ちは元の計画も数えているので、役職の「残す」は、さらに半分(MPを戻す呪文の代金を残す決まりは、呪文の方に在るので弱めない)。1倍の時は、殴らずに限界詠唱で抵抗を戻すターンや、行動権の要らない強化を省くターンが出来た
      if (r.k === 'harau') { z += h * this.harau(r, A, s); continue; }
      const now = r.k === 'mp' ? A.mp.now : yoyuu(x, A), was = r.k === 'mp' ? A0.mp.now : yoyuu(this.miruBa(this.s0), A0), d = Math.min(r.v, Math.max(0, was - this.tsukatta(r, s, A))) - now; if (!(d > 0)) continue; const [a, b, c, e] = YUTORI.mp, k = r.g.kaku ?? ''; hiku[r.k].set(k, (hiku[r.k].get(k) ?? 0) + h * (r.tsuyo === 3 ? c + e * d : a + b * d)); // もう下回っている時は、これ以上は減らさない
      for (const q of this.te) if (gm?.includes(q.no_) && saki(r, q) && q.tsuyo <= r.tsuyo && this.herasu(q, r.k, s, A)) yaburu.add(q); // 先の核が残す分を、後の核の呪文に使った。その呪文を唱えた分の点は、無かった事にする(後の核だけが「必ず」の時は、そのまま)
    }
    for (const m of Object.values(hiku)) { let mx = 0; for (const [k, v] of m) if (k) mx = Math.max(mx, v); else z -= v; z -= mx; } // 2つの核が同じ物を残す時は、多い方を残せば両方守れる。足し合わせずに、重い方の分だけを引く
    for (const q of yaburu) z -= q.w;
    for (const { w } of this.renzaIma(s, A, x)) z -= w;
    for (const r of this.te) { if (gm?.includes(r.no_)) continue; const R = r.R0, to = this.aiteOf(r, s, R), h = to?.length ? this.hanni(r, s, A) : null; if (h === null || this.tatsuIma(s).some((q) => q.k === 'hanareru' && q.v > h + 0.05 && saki(q, r))) continue; let g = Infinity; for (const id of to) { const b = s.actors[id]; if (b && isUp(b)) g = Math.min(g, gapOf(A, b)); } if (g < Infinity && g > h) z -= (r.tsuyo === 3 ? 1.6 : 0.5) * Math.min(8, g - h); } // 今は届かない時は、次のターンに届く方へ
    for (const r of this.te) if (gm?.includes(r.no_) && this.izumiHazure(r, s, A)) z -= Math.min(6, 0.6 * r.w);
    return z;
  }
  /** 決まり q で唱える呪文のうち、このターンに唱えた物が、k(mp か yoyuu)をいくつ減らしたか */
  herasu(q, k, s, A) { let v = 0; if (q.ids && (q.k === 'ju' || q.k === 'shu')) for (const id of new Set(A.usage?.spellsCast ?? [])) if (q.ids.has(id)) { const d = s.spells[id]; v += k === 'mp' ? specOf(this.kk.m, d).mp ?? 0 : tsumu(d); } return v; }
  /** 残す決まり r より先の核が「する」と言う呪文に、このターンに使った分。後の核の「残す」は、その分だけ少なくてよい */
  tsukatta(r, s, A) { if (!r.g.kaku) return 0; const ids = new Set(); let v = 0; for (const q of this.l) if (q.tsuyo && q.ids && (q.k === 'ju' || q.k === 'shu') && saki(q, r)) for (const id of q.ids) ids.add(id); for (const id of new Set(A.usage?.spellsCast ?? [])) if (ids.has(id)) { const d = s.spells[id]; v += r.k === 'mp' ? specOf(this.kk.m, d).mp ?? 0 : tsumu(d); } return v; }
  /** 本人がターンの始めに近くに居ると得をする物(《湧き水》)を原理で置いたのに、置いた所から離れてターンを終えるか。先に離れてから置けば済むので、少しだけ引く。敵や味方の近くと決めた物は、本人の得のためではないので見ない */
  izumiHazure(r, s, A) { r.iz ??= r.k === 'ju' && r.to !== 'foe' && r.to !== 'ally' && [...r.ids].some((id) => okuOf(s.spells[id])?.toku === 'ji'); return r.iz && !(izumiNo(s, A) ?? []).some((q) => Math.hypot(A.pos.x - q.x, A.pos.y - q.y) <= q.r + 1e-9); }
  /** 払ったHPの合計を、期限のラウンドまでに v にする。1ラウンド早く着く予定を立て、遅れている分を払った時だけ足す。倒されそうな時と、体力が少ない時は足さない */
  harau(r, A, s) {
    const p0 = Math.min(r.v, this.A0.hpPaidCombat ?? 0), p = Math.min(r.v, A.hpPaidCombat ?? 0), n = s.round.number, oku = r.v * Math.min(1, n / Math.max(1, r.by - 1)) - p0; if (!(oku > 0) || p <= p0) return 0; if (A.hp.now < Math.max(3, 0.25 * this.kk.moves.topOf(A))) return 0;
    const k = shinu(this.kk.uk, this.kk.uk?.f.length, A); return YUTORI.harau[r.tsuyo === 3 ? 1 : 0] * Math.min(p - p0, oku + 1) * hasami(1 - (k - 0.15) / 0.3, 0, 1) * (n >= r.by ? 1.3 : 1);
  }

  // ---- 画面に見せる分 ----
  /** 条件が揃っている原理を強い順に並べ、手 c(null は、ここで終える・見送る)を選んだ時に、守ったと言えるかを付ける。l: 自分のターンの外で、選べた手の全部。
   *  戻り: [{ id, tsuyo, moto, mamotta }]。mamotta は true / false / null(ターンの途中でまだ決まらない、その場面では出来ない) */
  mita(c, l = null) {
    const s = this.s0, A = this.A0, x = this.miruBa(s), jibun = this.kind === 'turn', te = c && !/^(end|pre|pass|reelNo)$/.test(c.t) ? c : null, owari = !te, o = new Map(); let z = null;
    const ataru = (r, q, R) => { if (!q) return false; if (this.au(r, s, q, null, R) > 0) return true; if (!r.ids?.has(q.spellId) || !r.to || r.to === 'auto' || this.nerai(s, q).length) return false; z ??= this.kk.eng.applyAll(s, this.kk.moves.toIntents(s, q), this.kk.saikoro(0)) ?? s; return this.au(r, s, q, z, R) > 0; }; // 狙いを書かない範囲の呪文は、動かしてみて届いた者で見る
    const ato = (r) => !!this.owaru(r, x), kekka = (r) => {
      if (ICHI.has(r.k)) return owari ? this.hazure(r, s, A, A.pos, x.hs) <= 0.75 : null;
      if (r.k === 'harau') return (A.hpPaidCombat ?? 0) >= r.v ? true : owari && s.round.number >= r.by ? false : null; if (NOKOSU.has(r.k)) return owari ? (r.k === 'mp' ? A.mp.now : yoyuu(x, A)) + this.tsukatta(r, s, A) >= r.v : null;
      if (r.k === 'surinuke') return te?.t === 'move' && te.oa !== undefined ? te.oa <= 0.3 : null; if (r.k === 'nerau') return te && this.nerai(s, te).some((id) => isHostile(A, s.actors[id])) ? ataru(r, te, r.R0) : null;
      if (ataru(r, te, r.R0) || WAZA.has(r.k) && this.sunda(r, s)) return true; return jibun ? (owari ? false : null) : l?.some((q) => ataru(r, q, r.R0)) ? false : null;
    };
    const put = (r, m) => { const k = r.src + '/' + r.id, q = o.get(k); if (!q) o.set(k, { r, m }); else if (q.m === null || m === true) q.m = m; };
    for (const r of this.sorotta) { if (r.src === KAKU && ICHI.has(r.k) && !this.tatsuIma(s).includes(r) && this.tatsuIma(s).some((q) => saki(q, r))) continue; if (ato(r) || ICHI.has(r.k) && owari && this.tatsuIma(s).includes(r)) put(r, kekka(r)); } // 先の核と食い違って、譲った立ち位置は出さない
    for (const r of this.dame) { const R = this.miru(r, s); if (R && (jibun || l?.some((q) => ataru(r, q, R)))) put(r, !ataru(r, te, R)); }
    return [...o.values()].sort((a, b) => a.r.src - b.r.src || a.r.jun1 - b.r.jun1).map(({ r, m }) => ({ id: r.id, tsuyo: r.tsuyo, moto: MOTONA[r.src], mamotta: m }));
  }

  // ---- 自分のターンの外 ----
  /** 割り込み・機会攻撃・先に動く呪文・開戦前の候補を絞る。「しない」を外し、「必ず」に当たる手があれば、それだけを残す */
  shibori(s, l) {
    let o = this.nozoku(s, l); if (this.mikata) o = o.filter((c) => c.t === 'pass' || this.te.some((r) => this.au(r, s, c, null, r.R0) > 0)); const k = [...this.te, ...this.mado].filter((r) => r.tsuyo === 3); if (!k.length) return o;
    const v = o.map((c) => k.reduce((t, r) => t + r.w * this.au(r, s, c, null, r.R0), 0)), mx = Math.max(0, ...v); return mx > 0 ? o.filter((c, i) => v[i] >= 0.95 * mx) : o;
  }
  /** 倒れる傷を止める呪文などを使うかの問い。l: 使える呪文の id。戻り: 使う呪文の id、使わないなら ''、どの原理も当たらなければ null */
  kotaeru(s, l) {
    const o = this.nozoku(s, l.map((id) => ({ t: 'cast', key: 'ch:' + id, spellId: id, targets: [this.aite] }))); let b = null, v = 0; for (const c of o) { const w = [...this.te, ...this.mado].reduce((t, r) => t + r.w * this.au(r, s, c, null, r.R0), 0); if (w > v) { v = w; b = c.spellId; } } return b ?? (o.length ? null : '');
  }
  /** 割り込みの候補に足す点(なるべく の分) */
  madoTen(s, c) { let v = 0; for (const r of [...this.te, ...this.mado]) if (r.tsuyo === 2) v += r.w * this.au(r, s, c, null, r.R0); return v; }
}
/** その人の技能と装備の能力の一覧。n は呼び名(能力の名前、品の名前。「使用」のように同じ名前の物は、品の名前で選ぶ) */
const nou = new WeakMap();
function nouOf(A) {
  let l = nou.get(A.equipment ?? A); if (l && l.e === A.effects.length) return l.l; const o = []; for (const e of A.equipment ?? []) (e.effectIds ?? []).forEach((q, eff) => (A.effects.find((x) => x.id === q)?.activated ?? []).forEach((f, index) => { if (f) o.push({ n: [na(f.name), na(e.item.name), na(`${e.item.name}:${f.name}`)].filter(Boolean), itemId: e.item.id, eff, index, f }); }));
  nou.set(A.equipment ?? A, { e: A.effects.length, l: o }); return o;
}
/** 手を進めた前と後で、その者の何かが変わったか */
function kawatta(a, b) { if (!a || !b) return !!a !== !!b; return a.hp.now !== b.hp.now || bars(a) !== bars(b) || a.mp.now !== b.mp.now || a.resist?.current !== b.resist?.current || a.pos.x !== b.pos.x || a.pos.y !== b.pos.y || a.effects.length !== b.effects.length || a.effects.some((e, i) => e.name !== b.effects[i]?.name || e.stacks !== b.effects[i]?.stacks); }
