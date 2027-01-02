// 頭脳の窓口。何人かのワーカーに同じ場面を別々の種で読ませ、結果を足して1手を選ぶ。
// どんな時も例外を外に出さず、必ず答えを返す(読めない → 早指し → 既定の答え)。
import { nextDecision, isMain, shirushi } from './engine.js';
import { Yomite, defaultIntent, bossOf, tag, moved } from './yomite.js';
import { yonda, kiku } from './genri.js';
import { yakuOf } from './yaku.js';
import { suitei } from './suitei.js';
import { soroeru } from './keikaku.js';
export { nextDecision, defaultIntent, moved };

const TIME = { turn: 3000, pre: 1200 }, TSUGI = { karui: 1200, omoi: 2000 }, SHORT = 600; // TSUGI: 同じターンの2手目から。歩いた後や仕込みの後は見込みどおりなので短く、出目の入る手の後は、もう少し考え直す。 // 自分のターンは、相手の次の1ターンまで組んで読むので長め。読み終わったら、時間を待たずに指す
const HAYAI = { turn: 1600, pre: 800, karui: 800, omoi: 1000, short: 400 }; // 早送りの間の持ち時間。見込みどおりに進んだ時は、考え直さずに計画の続きを指す
const PONDER = 0;        // 相手の番の間に先読みしておく長さ。0.7秒読ませても選ぶ手の良さは変わらなかったので、見えた事を覚えるだけにして端末を休ませる
const GRACE = 350;       // 約束の時間を過ぎてから、返事を待つ長さ
const HANG = 2500;       // これだけ返事が無いワーカーは作り直す
const REMAKE = 4;        // 1人のワーカーを作り直す回数の上限
const WIDTH = 16;        // 段の初めに残す手の数
const SPREAD = 0.2;      // 1回の読みの点のばらつきの目安

/** 端末に合わせたワーカーの数 */
export function workerCount() {
  const n = globalThis.navigator?.hardwareConcurrency ?? 4;
  const phone = globalThis.navigator?.userAgentData?.mobile ?? /Android|iPhone|iPad|Mobile/.test(globalThis.navigator?.userAgent ?? '');
  const touchMac = /Macintosh/.test(globalThis.navigator?.userAgent ?? '') && (globalThis.navigator?.maxTouchPoints ?? 0) > 1; // iPad はパソコンを名乗る
  return phone || touchMac ? Math.max(1, Math.min(2, n - 1)) : Math.max(1, Math.min(6, n - 2));
}
const webWorker = () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
const clock = () => performance.now();

/** 次の手のための仕込みか(歩幅を伸ばす、次の一撃を強める、など。敵を狙わず、行動権も使わない呪文)。唱えた後に気が変わると代金だけが消えるので、続きの手を重く見る */
export const junbiTe = (s, it) => { const l = Array.isArray(it) ? it : [it], c = l[0]; if (l.length !== 1 || c?.type !== 'cast') return false; const d = s.spells?.[c.spellId], A = s.actors?.[c.actorId]; return !!d && (d.keywords ?? []).some((k) => String(k).includes('刹那')) && !(c.targets ?? []).some((id) => s.actors[id] && A && s.actors[id].side !== A.side); };
/** 出目の入らない手か(歩く、仕込みの呪文) */
const karui = (s, it) => { const l = Array.isArray(it) ? it : [it]; return l.length > 0 && l.every((x) => /move|run/i.test(x?.type ?? '')) || junbiTe(s, it); };
export class Atama {
  /** rulesUrl: 規則エンジンの絶対URL。fastUrl: 先読みにだけ使う速い写し(hayai/tsukuru.mjs が作る kisoku.js)。読めなければ rulesUrl で読む。
   *  boss: 倒れたら終わりの者の id。配列なら全員(省くと、敵の側に主だった者が1人だけの時はその者)。workers: 数。省くと端末から決める。time: {turn, pre, short} で考える時間(ms)を変える。createWorker: 試しの時の差し替え */
  constructor({ rulesUrl, fastUrl, workers, boss, time = {}, search = {}, createWorker = webWorker, seed = (Math.random() * 2 ** 31) | 0 } = {}) {
    Object.assign(this, { rulesUrl, fastUrl, given: Array.isArray(boss) ? (boss.length === 1 ? boss[0] : undefined) : boss, time, search, createWorker, seed, id: 0, job: null, team: [], count: Math.max(1, workers || workerCount()) });
    this.stat = { thinks: 0, iters: 0, ms: 0, quick: 0, tochuu: 0, defaults: 0, caught: 0, remade: 0, errors: 0, lastError: '' };
  }
  fail(e) { this.stat.caught++; this.stat.lastError = String(e?.stack ?? e?.message ?? e).slice(0, 300); }

  ready() {
    return this.starting ??= (async () => {
      try { globalThis.window ??= globalThis; this.rules = (await import(this.rulesUrl)).rulesModules; await Promise.race([yonda, new Promise((r) => setTimeout(r, 2000))]); } catch (e) { this.fail(e); }
      try { while (this.team.length < this.count) this.team.push(this.hire(this.team.length, 0)); } catch (e) { this.fail(e); }
      // 1人でも動けば始められる。残りは出来た順に加わる
      if (this.team.length) await Promise.race([Promise.any(this.team.map((m) => m.up)).catch(() => {}), new Promise((r) => setTimeout(r, 8000))]);
      return this;
    })();
  }
  hire(i, remade) {
    const m = { i, remade, ok: false, dead: false, busy: 0, since: 0 };
    m.up = new Promise((yes, no) => { m.yes = yes; m.no = no; }); m.up.catch(() => {});
    try {
      m.w = this.createWorker();
      m.w.onmessage = (e) => { try { this.hear(m, e.data); } catch (x) { this.fail(x); } };
      m.w.onerror = (e) => { e?.preventDefault?.(); this.lose(m, e?.message ?? 'ワーカーが落ちた'); };
      m.w.onmessageerror = () => this.lose(m, 'ワーカーの返事が読めない');
      m.w.postMessage({ t: 'init', rulesUrl: this.rulesUrl, fastUrl: this.fastUrl, seed: (this.seed + i * 7919 + remade * 104729) >>> 0, search: this.search });
    } catch (e) { this.lose(m, e); }
    return m;
  }
  lose(m, why) {
    if (m.dead) return; m.dead = true; m.ok = false; m.no(new Error(String(why))); this.fail(why);
    try { m.w?.terminate(); } catch { /* もう止まっている */ }
    this.job?.check();
  }
  hear(m, d) {
    if (d.t === 'ready') { m.ok = true; this.mask = d.mask; this.fast = d.fast; m.yes(); return; }
    if (d.t === 'fail') return this.lose(m, d.error);
    if (d.t !== 'part') return; m.since = clock();
    if (d.err) { this.stat.errors += d.done ? d.err : 0; this.stat.lastError = d.error; }
    if (d.done && m.busy === d.id) m.busy = 0;
    const j = this.job; if (!j || j.id !== d.id || !j.parts) return;
    j.parts.set(m.i, d); j.check();
  }
  /** 落ちた者、黙り込んだ者を入れ替える */
  tend() {
    for (let i = 0; i < this.team.length; i++) {
      const m = this.team[i]; if (m.busy && clock() - m.since > HANG + m.ms) this.lose(m, 'ワーカーが黙った');
      if (m.dead && m.remade < REMAKE) { this.stat.remade++; this.team[i] = this.hire(i, m.remade + 1); }
    }
  }

  /** keys: {駒の id: 荷物の中での鍵}。キャラごとの作戦書を引くための物で、無ければ駒の名前で引く */
  /** npc: {駒の id: { yaku, ichi, mamoru, genri, off }}。味方のPCの役職、動き方、行動原理(行動原理.md)。無ければシートから決める */
  /** kaiji: 値も能力も初めから全部見せている駒の id の並び。その駒は伏せずに読む */
  /** hayai: 早送りの間か */
  async think({ state, actorId, kind, rejected = [], keys, npc, kaiji, hayai = false } = {}) {
    const t0 = clock(); let d = { kind, actorId };
    try {
      this.stop(); const id = ++this.id;
      // 準備が長引いても、待つのは少しだけにして早指しで返す
      await Promise.race([this.ready(), new Promise((r) => setTimeout(r, 3000))]);
      d = nextDecision(state);
      const bad = new Set(rejected.map((r) => tag(r.intents ?? r)));
      const back = (intents, note, genri = []) => { const ms = clock() - t0; this.stat.thinks++; this.stat.ms += ms; return { intents, ms, note, genri }; }; // genri: 条件が揃った行動原理 [{ id, tsuyo, moto: 'jibun' | 'jiku' | 'yaku', mamotta: true | false | null }]。強い順。原理を持たない人は空
      if (d.kind === 'over' || d.kind === 'stuck') return back([defaultIntent(state, d)], '既定');
      this.boss = state.actors[this.given] ? this.given : bossOf(state);
      const at = [state.round.number, state.round.activeIndex, d.actorId].join('/'), T = hayai ? HAYAI : TIME, ms = d.kind === 'turn' && this.time.turn === undefined && this.tsu?.at === at ? (hayai ? HAYAI : TSUGI)[this.tsu.karui ? 'karui' : 'omoi'] : this.time[d.kind] ?? (T[d.kind] ? this.time.turn ?? T[d.kind] : this.time.short ?? (hayai ? HAYAI.short : SHORT));
      const w = hayai && d.kind === 'turn' && !bad.size && this.tsu?.at === at ? this.tsu.l?.[0] : null; // 計画の続き
      if (w && w.ato === shirushi(state) && this.passes(state, w.it)) { const { gn, l } = this.tsu; this.tsu = { at, key: l[1]?.key ?? 'end', omo: junbiTe(state, w.it) ? 12 : 0, karui: karui(state, w.it), l: l.slice(1), gn }; this.stat.tsuzuki = (this.stat.tsuzuki ?? 0) + 1; return back(w.it, '計画の続き', gn ?? []); }
      const r = this.id === id ? await this.read({ id, state, actorId: d.actorId, kind: d.kind, rejected: [...bad], boss: this.boss, keys, npc: this.npc = npc ?? this.npc, kaiji: this.kaiji = kaiji ?? this.kaiji, tsuzuki: this.tsu?.at === at ? this.tsu.key : null, tsuzukiO: this.tsu?.at === at ? this.tsu.omo : 0, hayai }, ms, t0) : { list: [], iters: 0 };
      this.stat.iters += r.iters; this.last = r; if (r.okure && d.kind === 'turn') this.stat.tochuu++;
      for (const e of r.list.slice(0, 10)) { const k = tag(e.it); if (bad.has(k)) continue; if (this.passes(state, e.it)) { if (d.kind === 'turn') this.tsu = e.next === undefined ? null : { at, key: e.next, omo: junbiTe(state, e.it) ? 12 : 0, karui: karui(state, e.it), l: e.l, gn: e.gn }; return back(e.it, e.next === undefined ? `読み${r.iters}回${e.arm ? ' ' + e.arm : ''}` : `計画${r.iters}${r.okure ? ` 途中${r.okure}人` : ''}`, e.gn); } bad.add(k); }
      this.keys = keys ?? this.keys; const q = this.quick(state, d, bad); if (q) { this.stat.quick++; return back(q, '早指し', this.mieru(q)); }
      this.stat.defaults++; return back([defaultIntent(state, d)], '既定');
    } catch (e) {
      this.fail(e); this.stat.defaults++; let it; try { it = defaultIntent(state, d); } catch { it = { type: 'kpForceResolve' }; }
      return { intents: [it], ms: clock() - t0, note: '既定(' + String(e?.message ?? e).slice(0, 80) + ')', genri: [] };
    }
  }

  /** 全員に読ませて、足した結果を良い順に返す。時間を何段かに分け、段ごとに見込みの無い半分を全員の候補から落とす */
  read(job, ms, t0) {
    this.tend();
    const live = this.team.filter((m) => m.ok && !m.dead); if (!live.length) return Promise.resolve({ list: [], iters: 0 });
    return new Promise((done) => {
      const parts = new Map(), ask = new Set(); let timer = 0, over = false, alive = null, phases = 0, ph = 0, from = 0;
      const finish = () => { if (over) return; over = true; clearTimeout(timer); if (this.job?.id === job.id) this.job = null; for (const m of live) if (m.busy === job.id) this.post(m, { t: 'stop' }); const okure = [...ask].filter((m) => !parts.has(m.i) || parts.get(m.i).tochuu).length; done({ ...this.add(parts, alive), okure }); }; // okure: 時間までに読み終わらなかった人数
      const check = () => {
        if (over) return; const wait = live.filter((m) => ask.has(m) && !m.dead && !parts.get(m.i)?.done); if (!wait.length) return finish(); if ([...parts.values()].some((p) => p.tochuu)) return; // 計画の途中の知らせでは絞らず、全員が読み終わるか、時間が来るのを待つ
        if (live.some((m) => ask.has(m) && !m.dead && !parts.has(m.i))) return; // 見当が出そろうまでは絞らない
        const el = clock() - t0;
        if (!from) { from = el; alive = this.first(this.add(parts).list.filter((e) => e.bad < 2 * parts.size)); phases = Math.max(1, Math.ceil(Math.log2(alive.length)));
          // 比べる手が少なければ、1手あたりの回数は足りる。1番の合計が長くなり過ぎないように短く切る
          if (alive.length <= 3) ms = from + 0.6 * (ms - from);
          tell(); return; }
        const { list } = this.add(parts, alive), had = alive.length, a = list[0];
        // 大きく離された手は、段の終わりを待たずに落とす
        let keep = list.filter((e, i) => i === 0 || !(a.n >= 24 && e.n >= 8 && a.sg * (a.q - e.q) > 3 * Math.sqrt(a.sd ** 2 / a.n + e.sd ** 2 / e.n)));
        if (this.flat) keep = list; else if (el >= from + (ms - from) * (ph + 1) / phases) { ph++; keep = keep.slice(0, Math.max(1, Math.ceil(had / 2))); }
        if (keep.length < had) { alive = keep.map((e) => e.tag); if (alive.length < 2) return finish(); tell(); }
      };
      const tell = () => { for (const m of live) if (m.busy === job.id) this.post(m, { t: 'alive', id: job.id, tags: alive }); };
      this.job = { id: job.id, parts, check, finish };
      const left = Math.max(80, ms - (clock() - t0));
      timer = setTimeout(finish, left + GRACE);
      for (const m of live) if (this.post(m, { t: 'think', ...job, ms: left, made: performance.timeOrigin + clock() + left, seat: live.indexOf(m), crew: live.length })) { ask.add(m); if (!m.busy) m.since = clock(); m.busy = job.id; m.ms = left; }
      check();
    });
  }
  post(m, x) { try { m.w.postMessage(x); return true; } catch (e) { this.lose(m, e); return false; } }

  /** 初めに読む手。作戦書の筋と「何もしない」は、見当が低くても1度は読む */
  first(list) { const keep = (e) => e.arm || e.key === 'end' || e.key === 'pass'; list.sort((a, b) => b.p - a.p); return [...list.filter(keep), ...list.filter((e) => !keep(e)).slice(0, WIDTH)].map((e) => e.tag); }
  /** 全員の読みを足す。alive に残っている手を先に、良い順に並べる */
  add(parts, alive = null) {
    const all = new Map(), top = alive && new Set(alive); let iters = 0, sg = 1;
    for (const p of parts.values()) {
      iters += p.iters; sg = p.sg;
      for (const e of p.edges ?? []) { const o = all.get(e.tag); if (o && e.k1 !== undefined) { if (!o.fuka === !e.fuka ? (e.fuka ? e.kv > o.kv : e.k1 > o.k1) : e.fuka) all.set(e.tag, { ...e, k: 1 }); } /* 先まで読んだ方を取る */ else if (o && e.kv !== undefined) { if (e.kv > (o.kv ?? -1e9)) all.set(e.tag, { ...e, k: 1 }); } else if (o) { for (const k of ['n', 'w', 'q2', 'v', 'p', 'bad']) o[k] += e[k]; o.gn ??= e.gn; o.k++; } else all.set(e.tag, { ...e, k: 1 }); }
    }
    let list = [...all.values()]; if (list.some((e) => e.kv !== undefined)) { list = soroeru(list.filter((e) => e.kv !== undefined)); { let h = null; for (const e of list) if (!e.sumi && !(h?.kv >= e.kv)) h = e; if (h) for (const e of list) if (e.sumi) e.kv = Math.max(e.kv, h.kv + e.tk - (h.tk ?? 0) - 0.3); } /* 今倒し切れる手は、みなの読みの中の、倒さない一番良い手を土台に並べる(読み手ごとに土台が違う) */ list.sort((a, b) => b.kv - a.kv); for (const e of list) { e.sg = sg; e.q = 0.5; e.sd = 0; e.on = true; e.s = e.kv; } return { list, iters, sg }; } // 計画の点は足さずに、いちばん良い物を取る
    for (const e of list) {
      e.sg = sg; e.q = e.n ? e.w / e.n : 0; e.sd = Math.sqrt((Math.max(0, e.q2 - e.n * e.q * e.q) + 5 * SPREAD ** 2) / (e.n + 5)); e.on = !top || top.has(e.tag);
      // 回数の少ない手は、たまたま良い点が付いている事があるので割り引く
      e.s = e.n ? sg * e.q - e.sd / Math.sqrt(e.n) : -9 + 0.01 * e.v / e.k;
    }
    return { list: list.sort((a, b) => b.on - a.on || b.s - a.s), iters, sg };
  }

  /** 本物の場面でも通る手か。通らない手を出すと、画面で聞き直しになる */
  passes(state, its) {
    if (!this.rules) return true;
    try {
      let s = state; const dice = { rng: { die: (n) => 1 + Math.floor(Math.random() * n) } };
      for (const it of its) { const r = this.rules.engine.resolve(s, it, dice); if (!moved(s, r)) return false; s = r.newState; }
      return true;
    } catch (e) { this.fail(e); return false; }
  }
  quick(state, d, bad) {
    if (!this.rules) return null;
    try {
      const y = this.spare ??= new Yomite(this.rules, { seed: this.seed });
      y.begin({ state, actorId: d.actorId, kind: d.kind, boss: this.boss, keys: this.keys, npc: this.npc, kaiji: this.kaiji });
      for (let i = 0; i < 4; i++) { const it = y.quick(bad); if (!it) return null; if (this.passes(state, it)) return it; bad.add(tag(it)); }
    } catch (e) { this.fail(e); }
    return null;
  }

  /** 早指しで選んだ手の、行動原理の見え方 */
  mieru(it) { try { const y = this.spare, k = tag(it); return y.genriOf(y.edges().find((e) => e.tag === k)); } catch (e) { this.fail(e); return []; } }
  /** その人に効いている行動原理の全部を、強い順に返す(条件が揃っているかは見ない)。画面で、答えの genri の id から中身を引くための物。ready() の後に呼ぶ。npc は think() と同じ物(駒のid → { yaku, ichi, mamoru, genri, off })。
   *  戻り: [{ id, moto: 'jibun' | 'jiku' | 'yaku', tsuyo, na, genri }]。na は呪文か役職の名前、genri は言葉の表の bun() にそのまま渡せる物。役職を選んでいない人は、武器と呪文から決めた役職の決まりを返す */
  genri({ state, actorId, npc = this.npc } = {}) {
    try { const y = this.spare ??= new Yomite(this.rules, { seed: this.seed }), n = npc?.[actorId] ?? null; return kiku(state, actorId, n, yakuOf(n?.yaku)?.id ?? suitei(y.moves, state, state.actors[actorId])); } catch (e) { this.fail(e); return []; }
  }

  /** 相手のターンの途中で出た「行動権を使わずに唱えてよい」知らせ(state.passiveOffers の1つ)に答える。唱える手(intents の並び)か、見送るなら null。
   *  次の自分のターンには消えている知らせなので、読みはせず、払えて規則に通るなら、すぐ唱える */
  shirase(state, o) {
    const A = state.actors[o?.actorId]; if (!this.rules || !A || A.incapacitated || A.dead || !state.spells[o.spellId]) return null;
    try {
      const y = this.spare ??= new Yomite(this.rules, { seed: this.seed });
      y.value.reset(); const l = y.value.table(state, A).rot?.least ?? 0, hira = { rng: { die: (n) => Math.ceil(n / 2) } }; // l: MPを戻す呪文の、一番安い代金
      for (const c of y.moves.offers(state, A)) {
        if (c.spellId !== o.spellId) continue; const it = y.moves.toIntents(state, c); if (!it || !this.passes(state, it)) continue;
        // 払うと、MPを戻す呪文の代金も残らないなら見送る(残り1になり、そのあと何も唱えられずに終わる)
        if (l > 0 && A.mp.now >= l) { const mp = y.eng.applyAll(state, Array.isArray(it) ? it : [it], hira)?.actors[A.id]?.mp.now; if (mp < l) return null; }
        return it;
      }
    } catch (e) { this.fail(e); }
    return null;
  }

  /** 相手が考えている間に呼ぶ。見えた事を全員に覚えさせる(time.ponder を渡すと、その長さだけ先読みもする) */
  ponder({ state, keys } = {}) {
    try {
      if (this.job || !state?.inCombat || !this.team.length) return; this.tend(); const d = nextDecision(state), id = ++this.id, ms = this.time.ponder ?? PONDER; if (d.kind === 'over' || d.kind === 'stuck') return;
      // 伏せ方は手を考える側から見た物にする。相手の番でも、覚えるのは自分たちの見込みだけ
      const me = Object.values(state.actors).find((a) => a.side === 'foe' && isMain(a) && !a.dead)?.id;
      for (const m of this.team) if (m.ok && !m.dead && !m.busy && this.post(m, { t: 'think', id, ponder: true, state, eye: me, keys: keys ?? this.keys, boss: state.actors[this.given] ? this.given : bossOf(state), ms })) { m.busy = id; m.since = clock(); m.ms = ms; }
    } catch (e) { this.fail(e); }
  }
  /** 考えるのをやめる。待っている think は、そこまでの読みで答えを返す */
  stop() { try { this.job?.finish(); } catch (e) { this.fail(e); } }
  /** 片付ける。ワーカーを全部止める */
  close() { this.stop(); for (const m of this.team) { m.dead = true; try { m.w?.terminate(); } catch { /* もう止まっている */ } } }
}
