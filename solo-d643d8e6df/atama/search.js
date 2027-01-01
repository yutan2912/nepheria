// 何手先まで読む所。手順を枝にした木を育て、出目は読むたびに振り直す(モンテカルロ木探索)。
// 相手の番では、相手も自分にとって一番良い手を選ぶ物として読む。
import { nextDecision, isUp, gapOf } from './engine.js';
import { abunai, son } from './yokoku.js';
import { kenzou, susumi } from './kenzou.js';

export class Search {
  constructor({ eng, moves, value, policy, rng, sak = null, opts = {} }) {
    this.eng = eng; this.moves = moves; this.value = value; this.policy = policy; this.rng = rng; this.sak = sak;
    this.o = { cycles: 2, cpuct: 1.1, tau: 0.35, maxDepth: 14, fpu: 0.12, probe: 3, maxSteps: 90, learn: 0.6, mix: 0, root: 'half', width: 16, crn: true, keep: 0.0, press: 0.04, pressP: 1, loopP: 1, tankP: 2, kareP: 0.6, kiP: 1, aiteP: 0, vainP: 0.015, shareP: 0.35, hpLo: 0.25, hpHi: 0.6, soloP: 0, kuiP: 0.03, kuiB: 0.012, oaP: 0.4, oaB: 2, oaM: 0.08, oaF: 0.04, oaN: 0.14, oaG: 1.3, oaC: 8, disL: 0.2, r1P: 1, nerai: 0, ...opts }; moves.o = this.o; this.idle = 0;
    this.stat = { iters: 0, bad: 0, steps: 0 }; this.soft = false;
    // 平均に寄せたサイコロ。d10 は命中の判定(d100)に使われるので、そのまま振る
    this.even = { rng: { die: (n) => (n === 10 || n === 100 || n < 3 ? 1 + Math.floor(rng.next() * n) : Math.floor((n + 1) / 2 + rng.next())) } };
  }
  side(s, id) { return s.actors[id]?.side === 'foe' ? 1 : -1; }

  /** 手を1つ進める。通らなければ null */
  step(s, c) { const it = this.moves.toIntents(s, c); if (!it) return null; this.stat.steps++; const n = this.eng.applyAll(s, it, this.soft ? this.even : this.rng.dice); if (n) { if (c.t === 'end' && this.o.press) this.idle += this.o.press * (this.nakama ? this.o.aiteP * this.moves.lazy(s, c.a) / this.moves.crowd(s, c.a) - this.o.pressP * this.moves.slack(s, c.a) - this.o.vainP / this.o.press * this.moves.vain(s, c.a) : this.moves.lazy(s, c.a) / this.moves.crowd(s, c.a)); if (c.kui !== undefined && !c.tori) this.idle += (this.moves.noHarm(s, s.actors[c.a]) ? -this.o.kuiB : this.o.kuiP) * this.side(s, c.a); /* 予告して落とす大技は、相手がみな歩いて出られる時は控える。攻められない1ラウンド目は、槍を手放しても損をしないので、同じくらいの手なら先に使う */ if (c.t === 'act' && this.moves.spares(s, c)) this.idle += (this.moves.farFrom(s, s.actors[c.a]) ? 0.03 : 0.01) * this.side(s, c.a); if (c.t === 'move' && this.o.oaP && n.flow?.pendingMove?.offers?.length) this.idle += this.kizu(s, s.actors[c.a], n.flow.pendingMove.offers, c.to) * this.side(s, c.a); if (c.kz) this.idle -= 0.27 * (c.kw ?? 0) * susumi(s, n, c.kz, this.root?.placed?.find((z) => z.id === c.kz)?.hp?.now ?? 1) * this.side(s, c.a); /* 建造物は場面の点に入っていないので、壊した分の得をここで足す(0.27 は、勝ち目の対数から点への換算) */ return this.moves.mark(s, n, c); } if (c.t === 'act' && c.targets?.length === 1 && c.targets[0] === c.a) this.moves.never.add(c.key); return null; }

  /** 機会攻撃を受ける移動から、先に引いておく点。1発の傷は、読みの出目の揺れに隠れて見えなくなる。得の無い離れ方で毎ラウンド殴られるのを、これで防ぐ。離れても次の番に歩いて追い付かれる近さなら、離れた意味が薄いので oaB 倍に数える。得が上回る時(倒し切れる、囲みから抜ける)は、読みの点が勝つので離れる。
   *  今まさに選ぶ1手(根)だけは、下限 oaF を足す。敵の体力が大きい戦い(PC4人のHardで322)では、傷の割合が小さくて損が約2点にしかならず、本番の読みの揺れ(±2〜3点)に負けていた。読みの中の移動には足さない(足すと、読みの中でPCが動くたびに敵の得として積もり、弱くなる) */
  kizu(s, A, offers, to) { let v = 0, k = 1; for (const q of offers) { const h = s.actors[q.attackerId]; if (!h) continue; v += this.moves.oaOf(s, h, A).v; if (gapOf(A, h, to) <= 4.5) k = this.o.oaB; } if (!(v > 0.05)) return 0; const p = this.o.oaP * k * v / this.moves.topOf(A); return s === this.root ? Math.min(this.o.oaN, this.o.oaF + p) : Math.min(this.o.oaM, p); }

  /** 選ぶ余地の無い場面(見送りしか無い窓など)を飛ばす。機会攻撃は、ただで撃てるので、撃たれる物として進める */
  settle(s) {
    for (let i = 0; i < 24; i++) {
      const d = nextDecision(s);
      if (d.kind === 'over' || d.kind === 'stuck') return { s, d };
      if (d.kind === 'window') {
        const c = this.moves.window(s, s.actors[d.actorId]);
        if (c.length > 1) return { s, d, cands: c };
        const n = this.step(s, c[0]); if (!n) return { s, d: { kind: 'stuck' } }; s = n; continue;
      }
      if (d.kind === 'opportunity') { const c = this.moves.list(s, d); if (c.length > 1) return { s, d, cands: c }; const n = c.length ? this.step(s, c[0]) ?? this.step(s, this.fallback(d)) : null; if (!n) return { s, d }; s = n; continue; }
      return { s, d };
    }
    return { s, d: nextDecision(s) };
  }
  /** 読む長さの終わり: 考え始めた人の番から数えて cycles 周した所 */
  done(s) { const r = s.round; if (r.number > this.r0 + this.o.cycles) return true; return r.number === this.r0 + this.o.cycles && r.phase === 'turns' && r.activeIndex >= this.i0; }

  /** 早指しで終わりまで進めて、勝ち目を返す */
  rollout(s) {
    const P = this.policy, V = this.value; let last = null, avoid = null; const plans = this.sak ? new Map() : null;
    for (let k = 0; k < this.o.maxSteps; k++) {
      const over = V.over(s); if (over !== null) { if (last) this.credit(last, s, over); return over; }
      const d = nextDecision(s);
      if (d.kind === 'over' || d.kind === 'stuck' || this.done(s)) break;
      // 前の手の効き目を覚える(割り込みが終わり、自分の番に戻った時)
      if (last && d.kind !== 'window') { this.credit(last, s, null); last = null; }
      const A = s.actors[d.actorId]; let c;
      if (d.kind === 'window') {
        const w = s.stack.window; c = null; for (const id of w.awaiting) if (!w.passed.includes(id)) { const x = P.window(s, s.actors[id]); if (x.t !== 'pass') { c = x; break; } }
        if (!c) { const n = this.step(s, { t: 'force' }); if (n) { s = n; continue; } c = { key: 'pass', t: 'pass', a: d.actorId }; }
      } else if (d.kind === 'turn') {
        const p = plans && this.planFor(plans, s, A); c = p?.line ? this.sak.next(s, p) : null; if (c && avoid?.has(c.key)) { this.sak.skip(p); c = null; } c ??= P.turn(s, A, avoid);
      } else c = P.pick(s, d);
      if (d.kind === 'turn' && !c.kz && (c.t === 'atk' || c.t === 'cast' || c.t === 'act') && this.rng.next() < this.o.learn) { const T = c.target ? s.actors[c.target] : c.targets?.length ? s.actors[c.targets[0]] : null; last = { key: c.key + P.tag(s, A, T), z: V.logit(s), sg: this.side(s, A.id), a: A.id }; }
      let n = this.step(s, c);
      if (!n) { this.stat.bad++; last = null; (avoid ??= new Set()).add(c.key); if (avoid.size > 6 || d.kind !== 'turn') { n = this.step(s, this.fallback(d)); if (!n) break; avoid = null; } else continue; }
      else if (d.kind === 'turn' && c.t === 'end') { avoid = null; const p = plans?.get(A.id); if (p?.name) { if (V.over(n) === null) P.learn(p.name, Math.max(-5, Math.min(5, (V.logit(n) - p.z) * this.side(s, A.id)))); p.name = null; } }
      s = n;
    }
    return V.v(s);
  }
  /** この番に使う筋を1つ選ぶ(今までの読みで良かった筋ほど選ばれる)。筋を使わない事もある */
  planFor(plans, s, A) {
    let p = plans.get(A.id); if (p && p.round === s.round.number) return p;
    if (!this.sak.of(A)) { p = { round: s.round.number, line: null, name: null }; plans.set(A.id, p); return p; }
    const P = this.policy, T = P.focus(s, A, P.foes(s, A)), cx = T ? P.ctx(s, T) : ''; let best = null, bv = P.g('筋:なし' + cx, 0) + 0.3 * this.gumbel();
    for (const l of this.sak.lines(s, A)) { const v = P.g('筋:' + l.name + cx, l.p ?? 0) + 0.3 * this.gumbel(); if (v > bv) { bv = v; best = l; } }
    p = this.sak.begin(s, A, best); p.name = '筋:' + (best?.name ?? 'なし') + cx; p.z = this.value.logit(s); plans.set(A.id, p); return p;
  }
  gumbel() { return -Math.log(1e-9 - Math.log(this.rng.next() + 1e-12)); }
  credit(last, s, over) { const z = over === null ? this.value.logit(s) : over > 0.6 ? last.z + 4 : over < 0.4 ? last.z - 4 : last.z; this.policy.learn(last.key, Math.max(-5, Math.min(5, (z - last.z) * last.sg))); }
  fallback(d) { const a = d.actorId; switch (d.kind) { case 'window': return { t: 'pass', a }; case 'opportunity': return { t: 'opp', a, yes: false }; case 'reel': return { t: 'reelNo', a, spellId: d.offer.spellId }; case 'chain': return { t: 'chain', a, yes: false }; case 'pre': return { t: 'pre', a }; case 'delayShot': return { t: 'delayShot', a, yes: false }; case 'delayWindow': return { t: 'delayGo', a, yes: false }; case 'choice': return { t: 'choice', a, auto: true }; default: return { t: 'end', a }; } }

  /** 戦闘の初めに、早指しを何度か最後の方まで走らせて、手ごとの効き目を覚えておく */
  warm(s, { ms = 1000, games = Infinity, cycles = 4 } = {}) {
    const t0 = performance.now(), keep = this.o.cycles, learn = this.o.learn; this.o.cycles = cycles; this.o.learn = 1; let n = 0;
    while (n < games && performance.now() - t0 < ms) { this.r0 = s.round.number; this.i0 = Math.max(0, s.round.activeIndex); this.rollout(s); n++; }
    this.o.cycles = keep; this.o.learn = learn; return n;
  }

  // ---- 木 ----
  expand(node, s, d, cands) {
    const list = cands ?? this.moves.list(s, d), A = s.actors[d.actorId], P = this.policy; node.a = d.actorId; node.kind = d.kind; node.sg = this.side(s, d.actorId);
    const es = []; let mx = -Infinity;
    for (const c of list) { const v = this.guess(s, A, c, d); mx = Math.max(mx, v); es.push({ c, v, p: 0, n: 0, w: 0, kids: null, bad: 0 }); }
    let sum = 0; for (const e of es) { e.p = Math.exp((e.v - mx) / this.o.tau); sum += e.p; }
    const floor = 0.15 / Math.max(1, es.length); for (const e of es) e.p = 0.85 * e.p / sum + floor;
    node.edges = es; void P;
  }
  /** 試す前の見当 */
  guess(s, A, c, d) {
    const P = this.policy; if (c.kz) return P.quick(s, A, null, c) + P.cliffOf(s, A, c); // 建造物を壊す手
    if (c.t === 'atk' || c.t === 'cast' || c.t === 'act') {
      const id = c.target ?? c.targets?.[0], T = id ? s.actors[id] : null, cx = P.tag(s, A, T), base = c.t === 'cast' ? `c:${c.spellId}` : c.key;
      const r = P.gain.get(c.key + cx) ?? P.gain.get(base + cx) ?? P.gain.get(base);
      return (r && r.n >= 2 ? r.t / r.n : P.quick(s, A, T, c)) + P.cliffOf(s, A, c);
    }
    if ((c.t === 'move' || c.t === 'end') && d.kind === 'turn') { const X = abunai(s, A); if (X) return c.t === 'end' ? (A.economy.actionRight === 'ready' ? -0.15 : 0) - son(X, A) : (c.sprint || c.dis ? -0.12 : 0.03) - (c.dis ? 0 : this.moves.exposed(s, A, c.to, c.sprint)) + 0.5 * (son(X, A) - son(X, A, c.to)); } // 予告された大技の範囲に残る手は、先に損と見る
    const U = (c.t === 'move' || c.t === 'end') && d.kind === 'turn' && this.moves.ushi.on && this.moves.ushi.is(s, A) ? this.moves.ushi : null; // 後衛は、敵の届かない所へ下がる手を先に試す
    if (c.t === 'move') return (c.kv ?? 0) + (c.sprint || c.dis ? -0.12 : 0.03) - (c.dis ? 0 : this.moves.exposed(s, A, c.to, c.sprint)) + (U ? 0.4 * (U.son(s, A) - U.son(s, A, c.to)) : 0);
    if (c.t === 'end') return A.economy.actionRight === 'ready' ? -0.15 : 0;
    if (d.kind === 'window') { const w = P.window(s, A); return c.key === w.key ? 0.3 : c.t === 'pass' ? 0.12 : 0; }
    if (c.t === 'opp') return c.yes ? 0.4 : 0;
    if (c.t === 'atsu') return A.mp.now <= 2 ? 0.08 : -0.08; // 魔力収集
    if (c.t === 'limit') return A.mp.now >= 3 ? (P.fuel(s, A).dual ? 0.2 : 0.05) : -0.2; // 上限に着いてしまった時の手。黙っている間も攻められる者ほど、早く宣言してよい
    return 0;
  }
  pickEdge(node) {
    const N = Math.sqrt(node.n + 1), span = Math.max(0.04, this.hi - this.lo); let best = null, bv = -Infinity;
    const mean = node.n ? node.t / node.n : 0.5, mq = node.sg > 0 ? (mean - this.lo) / span : (this.hi - mean) / span;
    for (const e of node.edges) {
      if (e.bad > 1 && e.n === 0 || e.bad > 4 + e.n) continue;
      const q = e.n ? (node.sg > 0 ? (e.w / e.n - this.lo) / span : (this.hi - e.w / e.n) / span) : mq - this.o.fpu;
      const v = q + this.o.cpuct * e.p * N / (1 + e.n); if (v > bv) { bv = v; best = e; }
    }
    return best;
  }
  sig(s, d) {
    let t = `${d.kind[0]}${d.actorId}`;
    for (const a of Object.values(s.actors)) { if (a.side === 'neutral') continue; if (!isUp(a)) { t += '|x'; continue; } const w = Math.max(3, a.hp.max * 0.13); let c = 0; for (const e of a.effects) if (e.kind === 'status' && !e.suspended) c = Math.max(c, e.stacks ?? 1); t += `|${Math.ceil(a.hp.now / w)}${c > 2 ? 'c' : c ? 'b' : ''}`; }
    const K = kenzou(s); if (K) for (const z of K) t += `|k${Math.ceil(z.hp.now / 4)}`; // 建造物が残っているかで、場面を分ける
    return t;
  }
  /** 1回読む。e0 を渡すと、最初の1手はそれに決める。筋の手を選んだ時は、この番の間、筋の続きを打つ */
  iterate(e0 = null) {
    let s = this.root, d = this.rootD, node = this.tree, cands = null, plan = null; const path = []; this.idle = 0;
    for (let depth = 0; ; depth++) {
      const over = this.value.over(s); if (over !== null) return this.back(path, node, over);
      if (d.kind === 'over' || d.kind === 'stuck' || this.done(s)) return this.back(path, node, this.value.v(s));
      let n = null, e = null;
      if (plan && d.kind === 'turn' && d.actorId === plan.a) {
        for (let k = 0; k < 6 && !n; k++) { const c = this.sak.next(s, plan); if (!c) break; n = this.step(s, c); if (n) e = node.line ??= { c, n: 0, w: 0, kids: null, bad: 0, p: 1 }; else this.sak.skip(plan); }
        if (!n) plan = null;
      }
      if (!n) {
        if (!node.edges) { this.expand(node, s, d, cands); if (depth > 0) return this.back(path, node, this.leaf(s)); }
        if (depth >= this.o.maxDepth) return this.back(path, node, this.leaf(s));
        for (let k = 0; k < 8 && !n; k++) { e = depth === 0 && e0 ? e0 : this.pickEdge(node); if (!e) break; n = this.step(s, e.c); if (!n) { e.bad++; this.stat.bad++; if (e.n === 0) e.p *= 0.05; if (depth === 0 && e0) return null; } }
        if (!n) return this.back(path, node, this.leaf(s));
        if (depth === 0 && e.plan) plan = { ...e.plan };
      }
      const o = this.value.over(n); path.push([node, e]);
      if (o !== null) return this.back(path, null, o);
      const r = this.settle(n); s = r.s; d = r.d; cands = r.cands ?? null;
      const k = this.sig(s, d); e.kids ??= new Map(); node = e.kids.get(k); if (!node) { node = { n: 0, t: 0, edges: null }; e.kids.set(k, node); }
    }
  }
  leaf(s) { const m = this.o.mix; if (m >= 1) return this.value.v(s); this.soft = this.o.smooth === true; const r = this.rollout(s); this.soft = false; return m > 0 ? m * this.value.v(s) + (1 - m) * r : r; }
  back(path, leaf, v) {
    v -= this.idle; // 攻めずに終えた番の分だけ引く(press。組んでいるPCが考える時は、PCの分を足し、敵の分は aiteP 倍にする。敵の分まで数えると、届かない所へ逃げて敵に番を無駄にさせるのを得と読む)。逃げ回って待つより、詰めて戦う方を選ばせる
    if (leaf) { leaf.n++; leaf.t += v; }
    for (const [node, e] of path) { node.n++; node.t += v; e.n++; e.w += v; e.q2 = (e.q2 ?? 0) + v * v; }
    return v;
  }
  /** 点の幅。根の手の平均の広がりに合わせる */
  span() { let lo = 1, hi = 0; for (const e of this.tree.edges) if (e.n > 2) { const q = e.w / e.n; if (q < lo) lo = q; if (q > hi) hi = q; } if (hi <= lo) return; const c = (lo + hi) / 2, h = Math.max(0.02, (hi - lo) / 2 * 1.2); this.lo = c - h; this.hi = c + h; }

  /** 考える。ms か iters の先に来た方で終わる */
  run(root, d, { ms = 1000, iters = Infinity, cands = null } = {}) { this.open(root, d, { ms, iters, cands }); this.more(Infinity); return this.result(); }
  /** 考え始める。ms(考える時間の全部)か iters で終わる。続きは more を小分けに呼ぶ */
  open(root, d, { ms = 1000, iters = Infinity, cands = null } = {}) {
    const t0 = performance.now(); this.root = root; this.rootD = d; this.moves.tops = Object.fromEntries(Object.values(root.actors).map((a) => [a.id, this.moves.stat(root, a.id, 'hp.max', a.hp.max)])); this.value.mv = this.moves; this.r0 = root.round.number; this.i0 = Math.max(0, root.round.activeIndex); this.tree = { n: 0, t: 0, edges: null };
    const v0 = this.v0 = this.value.v(root); this.lo = Math.max(0, v0 - 0.15); this.hi = Math.min(1, v0 + 0.15);
    this.expand(this.tree, root, d, cands ?? undefined); this.probe(root, d); this.addLines(root, d);
    const live = this.tree.edges.filter((e) => e.bad < 2), end = live.find((e) => e.c.t === 'end' || e.c.t === 'pass'); live.sort((a, b) => (b.plan ? 1 : 0) - (a.plan ? 1 : 0) || b.p - a.p);
    const lines = live.filter((e) => e.plan).length; let alive = live.slice(0, this.o.width + lines); if (end && !alive.includes(end)) alive[alive.length - 1] = end;
    this.h = { alive, ms, iters, n: 0, used: performance.now() - t0, ph: 0, phases: Math.max(1, Math.ceil(Math.log2(alive.length))), seed: (this.rng.next() * 4294967296) >>> 0, visit: 0 }; this.fin = live.length < 2;
  }
  /** budget ミリ秒だけ読み進める。戻りは、もう終わったか */
  more(budget) {
    const h = this.h, t0 = performance.now(), u0 = h.used; let t = t0;
    while (!this.fin && t - t0 < budget) {
      if (this.o.root === 'puct') { for (let i = 0; i < 8; i++) { this.iterate(); h.n++; } if (h.n % 32 === 0) this.span(); if (h.n >= h.iters) this.fin = true; }
      else {
        h.visit++; for (const e of h.alive) { if (this.o.crn) this.rng.set(Math.imul(h.seed ^ h.visit, 2654435761) >>> 0); this.iterate(e); h.n++; }
        h.alive = h.alive.filter((e) => !(e.bad > 1 && e.bad > e.n * 0.2));
      }
      t = performance.now(); h.used = u0 + t - t0; if (h.used >= h.ms) this.fin = true; if (this.o.root !== 'puct') this.drop();
    }
    return this.fin;
  }
  /** 見込みの無い手から半分ずつ落とす。生き残った手どうしは、同じ出目の列で比べてある */
  drop() {
    const h = this.h, sg = this.tree.sg; if (h.alive.length < 2 || h.n >= h.iters) { this.fin = true; return; }
    const part = (h.ph + 1) / h.phases; if (h.n < (h.iters === Infinity ? Infinity : h.iters * part) && h.used < h.ms * part) return;
    this.span(); const q = (e) => sg * e.w / Math.max(1, e.n) + this.o.keep * e.p; h.alive.sort((a, b) => q(b) - q(a)); h.alive = h.alive.slice(0, Math.max(1, Math.ceil(h.alive.length / 2))); h.ph++;
    if (h.alive.length < 2 || h.ph >= h.phases) this.fin = true;
  }
  result() {
    const sg = this.tree.sg, h = this.h; this.stat.iters += h.n;
    const es = this.tree.edges.map((e) => ({ c: e.c, arm: e.plan ? e.plan.line.name : '', n: e.n, w: e.w, q2: e.q2 ?? 0, p: e.p, bad: e.bad })), good = (e) => (e.n ? sg * (e.w / e.n) : -9), top = Math.max(1, ...es.map((e) => e.n));
    es.sort((a, b) => (b.n >= top * 0.45) - (a.n >= top * 0.45) || good(b) - good(a) || b.p - a.p);
    return { edges: es, sg, iters: h.n, ms: h.used, v: this.tree.n ? this.tree.t / this.tree.n : this.v0, v0: this.v0 };
  }
  /** 作戦書の筋を、根の手に足す(同じ初手でも、続きが違えば別の手として比べる) */
  addLines(s, d) {
    if (!this.sak || d.kind !== 'turn' || this.o.lines === false) return; const A = s.actors[d.actorId], seen = new Set();
    for (const l of [...(this.o.keiLines ?? []), ...this.sak.lines(s, A)]) {
      const plan = this.sak.begin(s, A, l); let c = null; for (let k = 0; k < 6; k++) { c = this.sak.next(s, plan); if (!c || this.step(s, c)) break; this.sak.skip(plan); c = null; }
      if (!c) continue; const tag = `${c.key}|${l.steps.length}|${plan.i}|${l.name}`; if (seen.has(tag)) continue; seen.add(tag);
      this.tree.edges.push({ c, v: 0, p: 0.1, n: 0, w: 0, kids: null, bad: 0, plan });
    }
  }
  /** 根の手だけは、先に1手ずつ試して見当を付ける(通らない手もここで落とす) */
  probe(s, d) {
    const V = this.value, z = V.logit(s), sg = this.side(s, d.actorId), es = this.tree.edges; let mx = -Infinity;
    if (es.length < 2) return;
    for (const e of es) {
      let t = 0, k = 0;
      for (let i = 0; i < this.o.probe; i++) {
        let n = this.step(s, e.c); if (!n) { e.bad += 2; break; }
        for (let j = 0; j < 12; j++) { const q = nextDecision(n); if (q.kind !== 'window' && q.kind !== 'opportunity') break; const m = q.kind === 'window' ? this.step(n, this.policy.window(n, n.actors[q.actorId])) ?? this.step(n, { t: 'pass', a: q.actorId }) : this.step(n, this.policy.pick(n, q)) ?? this.step(n, this.fallback(q)); if (!m) break; n = m; }
        const o = V.over(n); t += (o === null ? V.logit(n) - z : o > 0.6 ? 4 : o < 0.4 ? -4 : 0) * sg; k++;
      }
      e.v = k ? t / k : -9; mx = Math.max(mx, e.v);
    }
    let sum = 0; for (const e of es) { e.p = e.bad > 1 ? 0 : Math.exp((e.v - mx) / this.o.tau); sum += e.p; }
    const live = es.filter((e) => e.bad < 2).length || 1; for (const e of es) e.p = e.bad > 1 ? 0 : 0.7 * e.p / (sum || 1) + 0.3 / live;
  }
}
