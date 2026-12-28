// 味方のPCの計画。1ターンにやる事を、足・刹那の呪文・行動権の使い道までまとめて並べ、自分の次のターンの分まで続けて試し、一番良い並びの1手目を指す。
// 1手ずつの読み(search.js)は、敵の体力が大きい戦いだと手の差より読みの揺れの方が大きく、ほぼ運で選んでいた。こちらは平均の出目で進めるので、同じ場面なら必ず同じ答えになる。
// 進めるのは本物の規則で、キャラや呪文の名前では分けない。ビルドが変わっても、手の候補と結果がそのまま変わる。
// 敵の動きは読まず、立っているだけとして進める。代わりに、自分のターンの終わりごとに「次の敵のターンに受ける見込み」を引く。
// 点の単位は、敵に与える傷の1点。役職(yaku.js)は、立ち位置と、何を重く見るかを決める。
import { nextDecision, isUp, isMain, isHostile, gapOf, raises, makeRng, kenri, nokoriKen, hayaGen } from './engine.js';
import { specOf, STATUS_WORTH, hasKw, kwNum, avgDice, nfkc, naOf, HARMFUL, WARUI } from './spec.js';
import { damageTable, rotationKit, rotationOf, spellWorth, armorOf, skillOf, capOf } from './kit.js';
import { abunai, ataru as hairu } from './yokoku.js';
import { kenzou } from './kenzou.js';
import { YAKU, yakuOf, ichiOf, mamoruOf } from './yaku.js';
import { suitei, hyou, teikou, net as kizu } from './suitei.js';
import { Genri, yakuSei } from './genri.js';

/** 役職ごとの性分。ichi: 立ち位置、semeru: 与える傷の重さ、kowa: 自分が傷を負う事の重さ、mamoru: 味方が傷を負う事の重さ、yowame: 敵を弱らせる物の重さ */
export const SEI = {
  vanguard: { ichi: 'mae', semeru: 1.2, kowa: 0.4, mamoru: 0.8, yowame: 1.5 }, warden: { ichi: 'mae', semeru: 0.6, kowa: 0.3, mamoru: 1.6, yowame: 1.2 },
  juggernaut: { ichi: 'mae', semeru: 1.6, kowa: 0.35, mamoru: 0.4, yowame: 0.8 }, diver: { ichi: 'mae', semeru: 1.6, kowa: 0.45, mamoru: 0.4, yowame: 0.8 },
  skirmisher: { ichi: 'mae', semeru: 1.55, kowa: 0.6, mamoru: 0.4, yowame: 0.8 }, assassin: { ichi: 'naka', semeru: 1.65, kowa: 0.7, mamoru: 0.3, yowame: 0.7 },
  burst: { ichi: 'ushiro', semeru: 1.6, kowa: 0.7, mamoru: 0.4, yowame: 0.9 }, battlemage: { ichi: 'naka', semeru: 1.55, kowa: 0.55, mamoru: 0.4, yowame: 0.9 },
  artillery: { ichi: 'ushiro', semeru: 1.6, kowa: 0.8, mamoru: 0.4, yowame: 0.9 }, marksman: { ichi: 'ushiro', semeru: 1.65, kowa: 0.7, mamoru: 0.3, yowame: 0.8 },
  enchanter: { ichi: 'ushiro', semeru: 0.8, kowa: 0.8, mamoru: 1.3, yowame: 1.2 }, catcher: { ichi: 'naka', semeru: 1, kowa: 0.65, mamoru: 0.8, yowame: 1.8 },
};
/** その役職の性分。まだ重さを決めていない役職は、一番近い役職(yaku.js の moto)の物を借りる */
export const seiOf = (id) => SEI[id] ?? yakuSei(id) ?? SEI[YAKU.find((x) => x.id === id)?.moto] ?? SEI.battlemage;
/** 今の問いが、動いて射つのを繰り返す呪文の途中なら、その中身。違えば null */
const renshaOf = (s) => { const p = s.pendingChoice; if (!/^volley:/.test(p?.scope ?? p?.autoKey ?? '')) return null; const ji = JSON.stringify(p.resume ?? ''), id = p.resume?.spellId ?? ji.match(/"spellId":"([^"]+)"/)?.[1], e = [s.spells[id]?.effect].flat(9).find((x) => x?.type === 'volley'); return { weaponSkill: ji.match(/"weaponSkill":"([^"]+)"/)?.[1] ?? e?.attack?.weaponSkill ?? null }; };
const HYOJUN = {
  saki: 3,              // 自分のターンを、今の物を入れて何回分並べるか
  wari: 0.8,            // 1ターン先の点の割り引き
  haba: [14, 6, 4],     // ターンごとの、残しておく途中の並びの数
  nokori: 8,            // 続きでも試す手の数(歩きは別)
  te: [7, 5, 4],        // ターンごとの手数の上限
  owari: 14,            // 1ターン目の終わり方を、次のターンへ続けて試す数
  nenryou: 0.7,         // 残ったMPと術式抵抗で、この先8ラウンドに出せる傷を、今の傷の何倍に数えるか(敵の残りの体力を越える分は数えない)
  tank: 9,              // 残りのMPと抵抗そのものの値打ち(少ない時ほど1点が重い)
  hp: 0.2,              // 体力1点の値打ち(危なくない時も、ただでは減らさない)
  te1: 0.15,            // 1手ごとの手間。効き目の無い手を足さないため
  shinu: 36,            // 倒れる事の重さ
  hageshi: 1,           // 敵が傷を与えてくる割合に掛ける数(強い敵なら上げる)
  taore: 40,            // 次の敵のターンに倒される見込みの重さ
  shina: 1.5,           // 数に限りのある品を1つ使う損
  tsuzuki: 3,           // 前に決めた並びの続きの手に足す点
  koui: 1.25,           // 大きい敵が、後ろで戦う相手へ与えた傷に掛ける数
  kare: 6,              // 大きい敵が、MPを戻す手の代金も残さない事
  okosu: 46,            // 起こせるのに、まだ起こしていない味方がいる事
  sonae: 34,            // 起こす呪文の代金を残しておく事(味方が倒れそうなほど重い)
  hiku: 14,             // 体力の減った前衛(盾の人を除く)が、敵の隣に残る事
  kachi: 100,           // 敵がいなくなる事(戦いが終わるので、残りの燃料や体力より重い)
};
/** 開戦前の考えの広さ。sho=初めの1ターンだけ狭く、dai=その次のターンまで。bai は dai が sho の何倍かかるかの見込み */
const KAISEN = { sho: { haba: [5], te: [5], owari: 1, saki: 1 }, dai: { haba: [6, 4], te: [6, 4], owari: 4, saki: 2 }, bai: 5 };
/** 前で受け止めるのが仕事の役職。体力が減っても退かない */
const TANK = new Set(['vanguard', 'warden', 'draintank', 'reflect']);
const E9 = 1e-9, T_MAE = (r) => 1.2 * Math.min(3, r) + 0.7 * Math.max(0, r - 3);
/** 平均の出目。技能の判定(d10を2つ)は44になる */
const sai = () => { let up = false; return { rng: { die: (n) => { if (n === 10) return 5; if (n === 100) return 44; if (n < 2) return 1; const lo = Math.floor((n + 1) / 2); if (n % 2) return lo; const v = up ? lo + 1 : lo; up = !up; return v; } } }; };
/** 正規分布の、x までの割合(ざっと) */
const phi = (x) => 1 / (1 + Math.exp(-1.7 * x));
/** 付いている[帯電]の数。感電の傷を受けた時に、この分だけ追加で受ける */
const taiden = (a) => { let c = 0; for (const e of a.effects) if (!e.suspended && naOf(e.name) === '帯電') c += e.stacks ?? 1; return c; };
const bars = (a) => { let t = 0; for (const y of a.barriers ?? []) t += Number(y.remaining) || 0; return t; };

/** 使わない呪文か。正気を払う物と、シナリオに何度も使えない物は、人が決める事なので手を出さない */
const kin = new WeakMap();
export function kinshi(def) {
  let v = kin.get(def); if (v !== undefined) return v; const t = JSON.stringify([def.extraCost, def.effect, def.modes, def.costField, def.castLimit]);
  v = /"san"|SAN|正気/.test(t) || /シナリオ/.test(nfkc(def.usesText ?? '') + nfkc((def.keywords ?? []).join('')) + JSON.stringify(def.castLimit ?? '') + JSON.stringify(def.uses ?? '')) || !!def.scenarioLimit || !!def.usesPerScenario; kin.set(def, v); return v;
}

/** 味方の駒を動かす手か。立ち位置は本人が決める物なので、断りなく入れ替えたり引き寄せたりしない */
const DOU = /"type":"(swap|swapPositions|pull|push|move|teleport|forcedMove|reposition|reelIn)"/, dk = new WeakMap();
export function ugokasu(s, A, c) {
  if (c.t !== 'cast' || !c.targets?.length) return false; const d = s.spells[c.spellId]; let v = dk.get(d); if (v === undefined) dk.set(d, v = DOU.test(JSON.stringify([d.effect, d.modes]))); if (!v) return false;
  return c.targets.some((id) => { const b = s.actors[id]; return b && b.id !== A.id && b.side === A.side; });
}

/** このターンに払ったHPの分だけ傷が増える呪文の、増える上限。無ければ 0 */
const chm = new WeakMap();
function chiOf(d) { let v = chm.get(d); if (v === undefined) { const l = d.effect ?? [], r = l.find((e) => e.type === 'readCounter' && e.counter === 'hpPaidTurn'), c = r && l.find((e) => e.type === 'calcVar' && e.from === r.store); v = r && l.some((e) => e.type === 'damage') ? Number(c?.max ?? 8) : 0; chm.set(d, v); } return v; }
/** 自分が動くだけの呪文か(《瞬踏》《翻身》) */
const ido = new WeakMap();
export function idouDake(d) { let v = ido.get(d); if (v === undefined) { const l = d?.effect ?? []; ido.set(d, v = l.length > 0 && !d.modes?.length && l.every((e) => e.type === 'move' && (e.target === 'caster' || e.target === 'self') && (e.mode === 'walk' || e.mode === 'teleport'))); } return v; }
/** 付いている物で伸びている、呪文の射程 */
const nobiru = (A) => { let v = 0; for (const e of A.effects) if (!e.suspended && nfkc(e.name).includes('久遠の狙撃')) v = 2; return v; };

export class Keikaku {
  constructor({ eng, moves, value, opts = {} }) { this.eng = eng; this.m = eng.m; this.moves = moves; this.value = value; this.o = { ...HYOJUN, ...opts }; this.stat = { te: 0, ms: 0 }; }

  /** i 番目の、決まった出目の列 */
  saikoro(i) { return makeRng((i * 7919 + 17) >>> 0).dice; }

  // ---- 進める ----
  /** 割り込みの無い物として、次に自分が決める所まで流す。oa には、受ける機会攻撃の見込みを足す */
  nagasu(n, me, dice, r) {
    for (let i = 0; i < 40; i++) {
      const d = nextDecision(n); let it;
      switch (d.kind) {
        case 'turn': case 'over': return n;
        case 'window': case 'stuck': it = { type: 'kpForceResolve' }; break;
        case 'opportunity': { const h = n.actors[d.actorId], b = n.actors[d.moverId]; if (r && h && b?.id === me) r.oa += this.moves.oaOf(n, h, b).v; it = { type: 'declineOpportunity', attackerId: d.actorId }; break; }
        case 'reel': it = { type: 'declineReelIn', casterId: d.actorId, spellId: d.offer?.spellId }; break;
        case 'chain': it = { type: 'declineChain', holderId: d.actorId }; break;
        case 'delayShot': it = { type: 'declineDelayShot', shooterId: d.actorId }; break;
        case 'delayWindow': it = { type: 'skipDelayWindow', actorId: d.actorId }; break;
        case 'pre': it = { type: 'endPreCombat', actorId: d.actorId }; break;
        case 'choice': it = { type: 'choice', actorId: d.actorId, choiceId: n.pendingChoice.id, auto: true }; break;
        default: return null;
      }
      const z = this.eng.apply(n, it, dice); if (!z) return null; n = z;
    }
    return null;
  }
  /** 手を1つ進める。戻りは { s, oa }。通らなければ null */
  susumu(s, c) {
    const it = this.moves.toIntents(s, c); if (!it) return null; this.stat.te++; const dice = sai(), r = { s: null, oa: 0 }; let n = this.eng.applyAll(s, it, dice); if (!n) return null;
    n = this.nagasu(this.moves.mark(s, n, c), c.a, dice, r); if (!n) return null;
    if (r.oa > 0.3) { const b = n.actors[c.a], v = Math.round(Math.max(0, r.oa - bars(b))); if (v >= b.hp.now) return null; if (v > 0) n = { ...n, actors: { ...n.actors, [b.id]: { ...b, hp: { ...b.hp, now: b.hp.now - v } } } }; }
    r.s = n; return r;
  }
  /** ターンを終えて、自分の次のターンの始めまで流す。ほかの者は何もしない */
  tsugi(s, me) {
    const dice = sai(); let n = this.eng.apply(s, { type: 'endTurn', actorId: me }, dice);
    for (let i = 0; n && i < 40; i++) {
      n = this.nagasu(n, me, dice, null); if (!n) return null; const d = nextDecision(n); if (d.kind === 'over') return n; if (d.kind !== 'turn') return null;
      if (d.actorId === me) return this.K?.boss ? this.ugoku(n, me) : n; n = this.eng.apply(n, { type: 'endTurn', actorId: d.actorId }, dice);
    }
    return n;
  }
  /** その相手の立ち位置(前・中・後ろ)。読めない人は、前に出る者として数える */
  ichiNo(s, h, K) { let v = K.ic.get(h.id); if (v === undefined) { v = 'mae'; try { const q = this.npc?.[h.id]; v = ichiOf(q?.ichi)?.id ?? seiOf(yakuOf(q?.yaku)?.id ?? suitei(this.moves, s, h)).ichi ?? 'mae'; } catch { /* 前に出る者として数える */ } K.ic.set(h.id, v); } return v; }
  /** 大きい敵の、次のターンの始めの並び。離れて戦う相手は離れ、前に出る相手は寄って来た物として、駒を置き直す */
  ugoku(n, me) {
    const A = n.actors[me], K = this.K; if (!A) return n; let r = n;
    for (const h of this.moves.hostiles(n, A)) {
      const ic = this.ichiNo(n, h, K);
      const g = gapOf(A, h), to = ic === 'mae' ? 1.45 : ic === 'naka' ? 5.6 : 8.6; if (ic === 'mae' ? g <= 1.5 : g >= to) continue;
      let w = 3; try { w = this.moves.ushi.walk(n, h); } catch { /* 読めない時は3マス */ } let best = null, bv = Math.abs(g - to); const N = Math.floor(w + 1e-9);
      for (let x = h.pos.x - N; x <= h.pos.x + N; x++) for (let y = h.pos.y - N; y <= h.pos.y + N; y++) { if (x < 0 || y < 0 || x >= n.board.cols || y >= n.board.rows) continue; const d = Math.hypot(x - h.pos.x, y - h.pos.y); if (d > w + 1e-6) continue; const c = { x, y }, v = Math.abs(gapOf(A, h, c) - to) + 0.05 * d; if (v < bv - 1e-9 && !Object.values(r.actors).some((b) => b !== h && b.id !== h.id && isUp(b) && b.pos?.x === x && b.pos?.y === y)) { bv = v; best = c; } }
      if (best) r = { ...r, actors: { ...r.actors, [h.id]: { ...r.actors[h.id], pos: best } } };
    }
    return r;
  }

  // ---- 数える ----
  /** 敵 h が、次のターンに b へ出せる傷の一覧。r は届く距離(歩きも入れる)。装甲、当たる率の修正、付いている効き目を入れる */
  odoshi(s, h, b, K) {
    const tag = (a) => { let t = ''; for (const e of a.effects) if (!e.standing) t += e.name + (e.stacks ?? '') + ';'; return t; }, k = `${h.id}|${b.id}|${tag(h)}|${tag(b)}|${h.mp.now >> 2}`; let l = K.od.get(k); if (l) return l;
    const ap = Math.max(0, armorOf(this.m, s, b, false)), am = Math.max(0, armorOf(this.m, s, b, true)), w = this.moves.ushi.walk(s, h); let aim = 0; try { aim = (this.m.stage.hitModifierOf(s, h.id, b.id, 'melee').percent || 0) / 100; } catch { /* 読めない時は修正なし */ }
    const half = b.effects.some((e) => e.halveSingleTargetDamage && !e.suspended) ? 0.5 : 1, haze = Math.max(0, taiden(b) - am); l = []; // haze: 感電の傷で爆ぜる分
    for (const o of this.value.table(s, h)) { if ((o.mp ?? 0) > h.mp.now + 2) continue; const hit = o.hit < 1 ? Math.max(0.05, Math.min(0.95, o.hit + aim)) : 1; l.push({ r: o.range + w + 0.05, v: half * hit * (Math.max(0.25 * o.dmg, o.dmg - Math.max(0, (o.magic ? am : ap) - o.pierce)) + (o.shock ? haze : 0)), act: o.act, near: o.range <= 3 }); }
    K.od.set(k, l); return l;
  }
  /** 敵 h が、p に立つ b へ次のターンに出せる傷。v は一番痛い組、w は狙われやすさ(痛い相手、歩かずに届く相手、弱った相手ほど大きい) */
  todoku(s, h, b, p, K, yoru = false) {
    const g = yoru ? Math.min(1.5, gapOf(b, h, p)) : gapOf(b, h, p), w = this.moves.ushi.walk(s, h); let x = 0, y = 0, ima = false; for (const o of this.odoshi(s, h, b, K)) if (g <= o.r) { if (o.act) { if (o.v > x) x = o.v; } else if (o.v > y) y = o.v; if (g <= o.r - w && o.v > 2) ima = true; }
    const v = x * kenri(h) + y; return { v, x, g, w: v * (g <= 1.5 ? 1 : g <= 2.3 ? 0.55 : g <= 5.05 ? (ima ? 0.42 : 0.2) : g <= 8.05 ? 0.054 : 0.01) * (1.6 - 0.6 * Math.min(1, Math.max(0, b.hp.now) / this.moves.topOf(b))) };
  }
  /** A のほかの味方の分。場面ごとに1度だけ数える */
  hoka(s, A, hs, K) {
    let c = K.hb.get(s); if (c) return c; const f = K.tomo.map((id) => s.actors[id]).filter((b) => b && b.id !== A.id && isUp(b)); c = { f, h: hs.map((h) => { const l = f.map((b) => this.todoku(s, h, b, b.pos, K, this.mae(s, b, K))); return { l, sum: l.reduce((t, q) => t + q.w, 0), g: Math.min(Infinity, ...l.map((q) => q.g)) }; }) }; K.hb.set(s, c); return c;
  }
  /** 前に出て戦う味方か(本人の書いた役職、無ければシートから) */
  mae(s, b, K) { let v = K.mh.get(b.id); if (v === undefined) { v = false; if (b.isPc && b.weapons?.length) try { const n = this.npc?.[b.id]; v = (ichiOf(n?.ichi)?.id ?? seiOf(yakuOf(n?.yaku)?.id ?? suitei(this.moves, s, b)).ichi) === 'mae'; } catch { /* 読めない人は、今居る所で数える */ } K.mh.set(b.id, v); } return v && !b.incapacitated && b.hp.now * 2 > this.moves.topOf(b); } // 弱って下がっている人は、今居る所で数える
  /** 敵が1ターンのうちに誰かへ傷を与えてくる割合。本物の対戦580ターンでは、MPが2以下で3割、3〜9で5割、10以上で7割。全員が8マスより遠い時は、近づくのに使って減る */
  hageshi(s, h, g, K) { let k = K.hg.get(h.id); if (k === undefined) { let a = 0, b = 0; for (const o of this.value.table(s, h)) { const v = o.hit * o.dmg; if (o.mp > 0) a = Math.max(a, v); else b = Math.max(b, v); } K.hg.set(h.id, k = a > b); } return this.o.hageshi * (k ? 0.36 + 0.044 * Math.min(10, Math.max(0, h.mp.now)) : 0.8) * (g > 8.05 ? 0.65 : 1); }
  /** 次の敵のターンに倒される見込みの損。前へ出る役でも、瀕死の時は引く */
  taore(e, v, b) { if (!(v > 0.5)) return 0; const hp = Math.max(0, b.hp.now) + bars(b); return this.o.taore * Math.min(1, e / v) * phi((v - hp) / (0.45 * v + 1)); }
  /** 体力と障壁の損。e は受ける見込み、f は続けて狙われた時の1ターンの傷 */
  itami(e, f, v, b) { const bar = bars(b); return (v > 0 ? e * Math.max(0, v - bar) / v : 0) + this.o.shinu * Math.exp(-(Math.max(0, b.hp.now) + bar) / (1.5 * Math.max(1.2, f))); }
  /** A が p でターンを終えた時に、敵のターンに味方みなが受ける損。狙われるのは1人ずつなので、A が逃げれば、その分ほかの味方が狙われる */
  uketomeru(s, A, p, hs, K) {
    const c = this.hoka(s, A, hs, K), n = c.f.length, e = new Float64Array(n + 1), f = new Float64Array(n + 1), v = new Float64Array(n + 1);
    const tt = K.tate ? c.f.map((b) => gapOf(A, b, p) <= K.tate.r + E9) : null; // 攻撃を引き受けられる所にいる味方
    for (let i = 0; i < hs.length; i++) { const me = this.todoku(s, hs[i], A, p, K), sum = c.h[i].sum + me.w; if (!(sum > 0)) continue; const H = this.hageshi(s, hs[i], Math.min(me.g, c.h[i].g), K), kb = tt && this.tateru(s, A, hs[i], K); for (let j = 0; j <= n; j++) { const q = j < n ? c.h[i].l[j] : me, r = H * q.w / sum, x = kb && j < n && tt[j] ? 0.85 * q.x : 0, w = q.v - x; e[j] += r * w; f[j] += Math.sqrt(r) * w; v[j] += w; if (x) e[n] += r * 0.42 * me.x; } }
    this.uk = { f: c.f, e, v }; // 行動原理が、倒される見込みを数えるのに使う
    let z = K.sei.kowa * this.itami(e[n], f[n], v[n], A) + this.taore(e[n], v[n], A); for (let j = 0; j < n; j++) { const b = c.f[j], q = K.mamoru(b); z += (e[j] > 0.35 * v[j] && v[j] >= Math.max(0, b.hp.now) + bars(b) ? Math.max(q, 0.8) : q) * this.itami(e[j], f[j], v[j], b) + (b.isPc ? 0.7 : 0.4) * this.taore(e[j], v[j], b); } return z;
  }
  /** 味方への攻撃を自分に引き受ける呪文(《ヘリオトロープ》)。無ければ null */
  tateOf(s, A) { for (const id of A.spells ?? []) { const d = s.spells[id]; if (d && [d.effect].flat().some((e) => e?.type === 'redirectToSelf')) { const sp = specOf(this.m, d); return { id, mp: Math.max(1, sp.mp), res: Math.max(1, teikou(d)), r: sp.range ?? 2 }; } } return null; }
  /** h のターンに、その呪文を唱えられるか。限界詠唱は、ラウンドの終わりに明けるなら間に合う */
  tateru(s, A, h, K) {
    const o = s.round.order, nochi = o.indexOf(h.id) > o.indexOf(A.id), lock = A.castLockRounds ?? 0; if (A.mp.now < K.tate.mp || lock > (nochi ? 0 : 1) || nochi && A.economy.actionRight !== 'ready') return false;
    return !nochi && lock === 1 || A.resist.current < capOf(this.m, s, A);
  }
  /** 攻撃を引き受けられる事の、1ラウンドあたりの値打ち */
  tateNe(s, A, hs, K) {
    const c = this.hoka(s, A, hs, K); let z = 0; hs.forEach((h, i) => { const me = this.todoku(s, h, A, A.pos, K), sum = c.h[i].sum + me.w; if (!(sum > 0)) return; const H = this.hageshi(s, h, Math.min(me.g, c.h[i].g), K); c.f.forEach((b, j) => { const q = c.h[i].l[j]; z += (gapOf(A, b) <= K.tate.r + 4 ? 1 : 0.3) * H * q.w / sum * 0.85 * Math.max(0, (this.o.hp + K.mamoru(b)) * q.x - (this.o.hp + K.sei.kowa) * 0.5 * me.x); }); }); return z;
  }
  /** 予告された大技の範囲に残った時の損。誰を狙うかに関わらず必ず落ちるので、受ける傷と、倒れる見込みをそのまま数える */
  ochiru(s, A, X, p, K) {
    let z = 0, hp = Math.max(0, A.hp.now) + bars(A); const c = taiden(A);
    for (const q of X) { if (!hairu([q], p)) continue; const a = Math.max(0, armorOf(this.m, s, A, q.magic)), d = Math.max(0.25 * q.dmg, q.dmg - a) + (q.kan ? Math.max(0, c - a) : 0); z += 6 + (K.sei.kowa + this.o.hp) * Math.min(d, hp) + this.o.taore * phi((d - hp + 0.5) / (0.3 * d + 1)); hp = Math.max(1, hp - d); }
    return z;
  }
  /** 自分が p でターンを終える損: 立ち位置のずれと、受ける見込み */
  tachi(s, A, p, hs, K) {
    let near = Infinity; for (const h of hs) near = Math.min(near, gapOf(A, h, p)); if (near === Infinity) return 0; let z = 0;
    let hn = 0, ky = false; if (K.gen?.tatsu.length) { z += K.gen.tachi(s, A, p, hs); hn = K.gen.hn; ky = K.gen.ky; } const soto = (d) => Math.max(0, hn ? Math.min(d, near - hn - 1) : d); // 行動原理で離れている間は、その距離の1マス外までは、遠すぎると数えない
    if (ky) { /* 敵との距離は、行動原理で決める */ } else if (K.hiku && this.yowai(A, K)) z += this.o.hiku * Math.max(0, Math.min(1, (9.2 - near) / 7.7)); else if (K.ichi === 'mae') { z += T_MAE(soto(near - K.reach)); if (near <= 1.5 + E9 && A.side !== 'foe' && this.hasamu(s, A, p, hs)) z -= 1.2; } else { // 体力の減った前衛は離れる。挟める所は少しだけ良い
      z += 0.9 * T_MAE(soto(near - (K.boss ? this.tooi(A, K) : K.R) - (K.ichi === 'ushiro' ? 2 : 1) - this.nobi(A, K))); if (near <= 1.5 && !K.boss) z += 1.5;
      if (K.ichi === 'ushiro') { let f = Infinity; for (const id of K.tomo) { const b = s.actors[id]; if (b && b !== A && isUp(b)) for (const h of hs) f = Math.min(f, gapOf(b, h)); } if (f < Infinity && near < f) z += 1 + 0.3 * Math.min(4, f - near); }
    }
    const X = abunai(s, A); if (X) z += this.ochiru(s, A, X, p, K); // 予告された大技の範囲
    for (const id of K.tomo) { const b = s.actors[id]; if (b && b.id !== A.id && b.pos.x === p.x && b.pos.y === p.y && isUp(b)) z += 1.5; } // 味方と同じマスには重ならない
    return z + this.uketomeru(s, A, p, hs, K);
  }
  /** 退いて立て直す時か。前で戦う人(盾の人を除く)の体力が、次の敵のターンに危ない所まで減った時。離れた後は、6割まで戻してから戻る */
  yowai(A, K) { return Math.max(0, A.hp.now) + 0.5 * bars(A) <= K.hiku * this.moves.topOf(A); }
  /** p に立つと、味方と一緒に敵を挟めるか(規則9.5.1。近接攻撃の命中+20%) */
  hasamu(s, A, p, hs) { const f = this.m.board?.hasFlank; if (!f) return false; const z = p.x === A.pos.x && p.y === A.pos.y ? s : { ...s, actors: { ...s.actors, [A.id]: { ...A, pos: { x: p.x, y: p.y } } } }; return hs.some((h) => gapOf(A, h, p) <= 1.5 + E9 && f(z, A.id, h.id)); }
  /** 退いた後に、体力を戻す当てがあるか: 自分の治す手か品、届く味方の治す呪文 */
  naoru(s, A) {
    const iyasu = (b, hito) => (b.spells ?? []).some((id) => { const d = s.spells[id]; if (!d || raises(d) || b.spellStates?.[id]?.unusable) return false; const w = spellWorth(this.m, d), sp = w.sp; return w.heal > 0 && sp.side !== 'hostile' && sp.mp <= b.mp.now + 2 && (hito ? sp.kind !== 'self' : true); });
    if (iyasu(A, false) || Object.entries(A.inventory ?? {}).some(([k, n]) => n > 0 && /hasta/.test(k))) return true; return Object.values(s.actors).some((b) => b.id !== A.id && b.side === A.side && isUp(b) && isMain(b) && iyasu(b, true));
  }
  /** 倒れた味方を起こす呪文(《蘇生》)と、その代金。無ければ null */
  okiOf(s, A) { for (const id of A.spells ?? []) { const d = s.spells[id]; if (raises(d)) { const sp = specOf(this.m, d); return { id, mp: Math.max(1, sp.mp), res: Math.max(1, teikou(d)), hp: Number(d.extraCost?.hp) || 0 }; } } return null; }
  /** 起こす呪文を、あと何ラウンド唱えられないか(クールダウン) */
  mada(s, A, id) { const u = A.spellStates?.[id]?.unusable; return !u ? 0 : u.until === 'combat' ? 99 : Math.max(0, u.until.toRound - s.round.number + 1); }
  /** 味方が倒れている損。起こせる者には、起こすまでずっと重い。もう起こし始めた(隔離されて戻る途中の)味方は軽い */
  taoreta(b, K) { return b.isolated && !b.dead ? 0.25 * this.o.shinu : 0.6 * this.o.shinu + (K.oki && b.id !== K.me && b.incapacitated && !b.dead && !b.banished ? this.o.okosu : 0); }
  /** 起こす代金(MP・術式抵抗・体力)を残している値打ち。味方が次の敵のターンに倒される見込み(uketomeru が数えた物)ほど重く、もう倒れている時は一番重い */
  sonae(s, A, K) {
    const k = K.oki, u = this.uk; if (!k || !u) return 0; let q = 1; u.f.forEach((b, j) => { const v = u.v[j]; if (v > 0.5) q *= 1 - Math.min(0.9, Math.min(1, u.e[j] / v) * phi((v - Math.max(0, b.hp.now) - bars(b)) / (0.45 * v + 1))); });
    const down = K.tomo.some((id) => { const b = s.actors[id]; return b && id !== A.id && b.incapacitated && !b.isolated && !b.dead && !b.banished; }), room = capOf(this.m, s, A) - A.resist.current;
    return this.o.sonae * 0.75 ** this.mada(s, A, k.id) * (down ? 1 : 0.15 + 0.85 * (1 - q)) * Math.min(1, Math.max(0, A.mp.now) / k.mp) ** 2 * (room >= k.res && !A.limitCasting ? 1 : 0.3) * (A.hp.now > k.hp ? 1 : 0.2);
  }
  /** 今のMPで撃てる物のうち、一番良い攻撃の届く距離(大きい敵が、撃つ魔力も無いのに離れて待たないように) */
  tooi(A, K) { const m = Math.floor(Math.max(0, A.mp.now)); let r = K.Rm.get(m); if (r === undefined) { let v = 0; r = 0; for (const o of K.Rl) if (o.mp <= m && o.v > v) { v = o.v; r = o.r; } K.Rm.set(m, r = Math.max(1.5, r || K.R)); } return r; }
  /** 考え始めた時より、呪文の射程が何マス伸びたか([久遠の狙撃]など) */
  nobi(A, K) { let v = nobiru(A); return Math.max(0, v - (K.nobi0 ?? 0)); }
  /** 燃料の値打ち: 残ったMPと術式抵抗で、この先に出せる分 */
  nenryou(s, A, K, t0 = 0) {
    const t = K.T, cap = capOf(this.m, s, A), room = A.limitCasting ? cap : cap - A.resist.current; let ap = 0, am = 0, n = 0, hp = 0; for (const id of K.teki) { const h = s.actors[id]; if (h && isUp(h)) { ap += K.arm[id][0]; am += K.arm[id][1]; hp += Math.max(0, h.hp.now) + bars(h); n++; } } if (!n) return 0;
    let f = 0; for (const id of K.tomo) if (s.actors[id] && isUp(s.actors[id])) f++; const nagai = K.boss ? Math.max(0, Math.min(8, K.jumyou - 0.6 - t0)) : 8, x = nagai * rotationOf(A, t, ap / n, am / n, cap), c = Math.max(1, hp / Math.max(1, f)), v = c * (1 - Math.exp(-x / c)); // 敵の体力の、自分の受け持ちの分まで。終わりが近い時は、出し惜しみをしない
    let mm = 0; if (K.tate && K.tn > 0) { const m = Math.min(A.mp.now / K.tate.mp, room / K.tate.res, 7, hp / (7 * Math.max(1, f))) - 1; if (m > 0) mm = K.tn * 0.85 ** (1 + Math.max(0, (A.castLockRounds ?? 0) - 1)) * (1 - 0.85 ** m) / 0.15; } // この先、味方への攻撃を引き受けられる回数の分。1回目は uketomeru で数えてある
    const u = t.rot.use; return mm + this.o.nenryou * K.sei.semeru * v + (K.boss ? Math.min(1, nagai / 3) : 1) * this.o.tank * (0.25 + 0.75 * Math.min(1, v / Math.max(x, 1e-6))) * (0.8 * (1 - Math.exp(-Math.max(0, A.mp.now) / (2 * Math.max(4, u?.mp ?? 4)))) + 0.5 * (1 - Math.exp(-Math.max(0, room) / (3 * Math.max(1, u?.res ?? 1))))) - (K.boss && t.rot.least > 0 && A.mp.now < t.rot.least ? this.o.kare * Math.min(1, nagai / 3) : 0);
  }
  /** 付いている物の値打ち。敵の不調は得、味方の不調は損、味方の強化は少しだけ得 */
  tsuki(s, K) {
    let z = 0; for (const id of K.teki) { const h = s.actors[id]; if (h && isUp(h)) for (const e of h.effects) { if (e.standing || e.suspended) continue; const n = Math.min(6, e.stacks ?? 1); if (e.kind === 'status') z += K.sei.yowame * 0.45 * (STATUS_WORTH[naOf(e.name)] ?? 0.8) * n; else if (e.kind === 'debuff') z += K.sei.yowame * 0.5; } }
    for (const id of K.tomo) { const b = s.actors[id]; if (b && isUp(b)) { let up = 0; for (const e of b.effects) { if (e.standing || e.suspended) continue; const k = naOf(e.name); if (e.kind === 'debuff' || e.kind === 'status' && (HARMFUL.has(k) || WARUI.has(k))) z -= 0.45 * (STATUS_WORTH[k] ?? 1.5) * Math.min(4, e.stacks ?? 1); else if ((e.duration?.type ?? e.duration) !== 'thisTurn' && (e.kind === 'status' || e.kind === 'buff' && !(e.modifiers?.length && e.modifiers.every((q) => /^(mp|hp)\.max$/.test(q.stat))))) up++; } z += 0.6 * Math.min(3, up); } }
    return z;
  }
  /** ここでターンを終えた時の損得(与えた傷と燃料は別に数える) */
  owari(s, A, hs, K) {
    let z = this.tsuki(s, K) - this.tachi(s, A, A.pos, hs, K);
    for (const id of K.tomo) { const b = s.actors[id]; if (!b) continue; if (!isUp(b)) z -= this.taoreta(b, K); z += this.o.hp * Math.max(0, b.hp.now); }
    if (K.hiku) z += 0.7 * Math.min(Math.max(0, A.hp.now), 0.6 * this.moves.topOf(A)); // 前で戦う人の体力は、6割までは重く数える(減ったら治す)
    return z + this.sonae(s, A, K);
  }
  /** 敵の体力の合計。倒せば上乗せ */
  teki(s, K) { let z = 0; for (const id of K.teki) { const h = s.actors[id]; if (h && isUp(h)) z += (K.omo?.get(id) ?? 1) * (Math.max(0, h.hp.now) + 0.7 * bars(h) + (K.boss ? 6 + 8 * Math.sqrt(Math.min(1, (Math.max(0, h.hp.now) + bars(h)) / this.moves.topOf(h))) : 10)); } return z; }
  /** 当たる率。平均の出目では必ず当たった事になるので、傷に掛けて戻す */
  ataru(s, A, c) {
    const kind = (w) => (w?.kind === 'magic' ? 'melee' : w?.kind ?? 'melee'), mod = (t, w) => { try { return this.m.stage.hitModifierOf(s, A.id, t, kind(w)).percent || 0; } catch { return 0; } }; let k = null, t = null, w = null;
    if (c.t === 'atk') { w = A.weapons.find((x) => x.id === c.weaponId); k = w?.skill; t = c.target; }
    else if (c.t === 'act') { const f = this.moves.actDef(A, c); if (f?.attack) { k = f.attack.skill ?? f.attack.weaponSkill; t = c.targets?.[0]; w = A.weapons.find((x) => x.skill === k); } }
    else if (c.t === 'cast') { const d = s.spells[c.spellId]; if (d.requiresSkill) k = d.requiresSkill; else if (c.attackTarget) { w = A.weapons.find((x) => x.id === c.attackWeapon) ?? A.weapons.reduce((a, b) => (skillOf(this.m, s, A, b.skill) > skillOf(this.m, s, A, a?.skill) ? b : a), A.weapons[0]); k = w?.skill; t = c.attackTarget; } }
    else if (c.t === 'choice') { const v = renshaOf(s); if (v) { k = v.weaponSkill; w = A.weapons.find((x) => x.skill === k); t = /^target:/.test(c.order?.[0] ?? '') ? c.order[0].slice(7) : this.moves.hostiles(s, A)[0]?.id; } } // 続けて射つ途中の問い
    if (!k) return 1; const v = (skillOf(this.m, s, A, k) + (t ? mod(t, w) : 0)) / 100, hs = t && (c.t === 'atk' || c.t === 'act') && kind(w) === 'melee' && v < 0.95 && this.m.board?.hasFlank?.(s, A.id, t); // 挟撃: 反対側に味方がいる近接攻撃は+20%
    return Math.max(0.01, hs ? Math.min(0.95, v + 0.2) : Math.min(0.99, v));
  }

  // ---- 手を並べる ----
  te(s, A, hs, K) {
    if (s.pendingChoice) return s.pendingChoice.actorId === A.id ? this.moves.choice(s, A, true) : []; if (A.casting) return []; const M = this.moves, calm = M.noHarm(s, A), out = calm ? [] : M.attacks(s, A, hs); M.zen = true; M.yuki = (s1, A1, cs) => this.yuki(s1, A1, cs, hs, K);
    try { return this.te1(s, A, hs, K, M, calm, out); } finally { M.zen = false; M.yuki = null; }
  }
  /** 動く呪文の行き先: 居心地の良いマスと、撃つ手の届くぎりぎりのマス */
  yuki(s, A, cs, hs, K) {
    if (!cs.length || !hs.length) return []; const l = cs.map((c) => ({ c, z: this.tachi(s, A, c, hs, K) })).sort((a, b) => a.z - b.z), out = l.slice(0, 2).map((q) => q.c);
    if (K.ichi === 'mae') { const near = (c) => { let n = Infinity; for (const h of hs) n = Math.min(n, gapOf(A, h, c)); return n; }; const b = l.filter((q) => near(q.c) <= K.reach + E9)[0]; if (b) out.push(b.c); }
    if (K.gen?.ima) { const zz = new Map(l.map((q) => [q.c, q.z])); for (const c of K.gen.yuki(s, A, cs, hs, (c) => zz.get(c))) if (!out.includes(c)) out.push(c); }
    return out;
  }
  te1(s, A, hs, K, M, calm, out) {
    out.push(...this.aruku(s, A, M.casts(s, A, 'turn', hs, calm).filter((c) => K.gen?.yurusu.has(c.spellId) || !kinshi(s.spells[c.spellId]) && !ugokasu(s, A, c)), K), ...M.activates(s, A, hs, 'turn', calm), ...M.offers(s, A));
    if (A.spells?.length && A.castLockRounds <= 0 && !A.limitCasting && (K.gen?.genkai || A.resist.current >= capOf(this.m, s, A) && (K.dual || K.buki || hayaGen(A) || !A.usage?.spellsCast?.length))) out.push({ key: 'limit', t: 'limit', a: A.id }); // 上限に着いた時だけ。武器で戦える者は、殴りながら戻す。呪文だけの者は、このターンに何も唱えられなかった時の最後の手段(使い切ってすぐ宣言する回し方はしない)。刻印で1ラウンドで明ける最初の1回は、使い切ってすぐ宣言してよい
    if (kenzou(s)) out.push(...M.kowasu(s, A, hs, calm, out));
    this.ashi(s, A, hs, K, out); if (K.gen) out = K.gen.nozoku(s, K.gen.fuyasu(s, out));
    if (this.m.effects.hasStatus(s, A.id, '朦朧')) { if (A.economy.movedThisTurn) return out.filter((c) => !M.usesAction(s, A, c)); if (A.economy.actedThisTurn) return out.filter((c) => c.t !== 'move'); return out.filter((c) => !c.sprint); }
    return out;
  }
  /** 動くだけの呪文で、歩いても行けるマスへ動く手は、普通に歩く手に替える。歩くと機会攻撃をもらう時だけ、呪文の手も残す */
  aruku(s, A, l, K) {
    let w = null; const out = [], has = new Set(); for (const c of l) {
      const p = c.t === 'cast' && c.pos && idouDake(s.spells[c.spellId]) ? c.pos : null; if (!p) { out.push(c); continue; }
      if (!w) { w = new Set(); const F = this.m.flow; if (F.remainingMove(s, A.id) >= 1) for (const q of F.reachableCells(s, A.id, false)) w.add(`${q.x},${q.y}`); }
      const k = `${p.x},${p.y}`; if (!w.has(k)) { if (Math.hypot(p.x - A.pos.x, p.y - A.pos.y) > 2.5 || this.mijikai(s, A, p, K)) out.push(c); continue; } if (this.moves.oaLoss(s, A, p) > 0.05) out.push(c); if (!has.has(k) && !K.been?.has(k)) { has.add(k); out.push({ key: 'mv:' + k, t: 'move', a: A.id, to: { x: p.x, y: p.y } }); }
    } return out;
  }
  /** 2マスまでの短い移動の呪文を唱えてよい時: 隣の敵から機会攻撃をもらわずに離れる、予告された大技の範囲から出る、もう歩けない所から殴れる所へ入る */
  mijikai(s, A, p, K) {
    const hs = this.moves.hostiles(s, A), X = abunai(s, A); if (X && hairu(X, A.pos) && !hairu(X, p)) return true; if (this.moves.oaNear(s, A, hs).some((q) => gapOf(A, q.h, p) > q.r)) return true;
    return A.economy.actionRight === 'ready' && hs.some((h) => gapOf(A, h) > K.reach + E9 && gapOf(A, h, p) <= K.reach + E9) && K.ichi === 'mae';
  }
  /** 行き先。立ち位置として一番良い所と、手が届くようになる所だけを、数を絞って出す */
  ashi(s, A, hs, K, out) {
    const M = this.moves, F = this.m.flow, left = F.remainingMove(s, A.id); if (!hs.length) return; const has = new Set(out.filter((c) => c.t === 'move').map((c) => c.key)), walk = left >= 1 ? F.reachableCells(s, A.id, false) : [];
    const put = (tag, c, more) => { if (!c) return; const k = `${tag}:${c.x},${c.y}`; if (has.has(k) || K.been?.has(`${c.x},${c.y}`)) return; has.add(k); out.push({ key: k, t: 'move', a: A.id, to: { x: c.x, y: c.y }, ...more }); };
    const near = (c) => { let n = Infinity; for (const h of hs) n = Math.min(n, gapOf(A, h, c)); return n; }, best = (l, f) => { let b = null, v = Infinity; for (const c of l) { const x = f(c); if (x < v) { v = x; b = c; } } return b; };
    const son = new Map(), z = (c) => { const k = c.x * 1000 + c.y; let v = son.get(k); if (v === undefined) son.set(k, v = this.tachi(s, A, c, hs, K) + 0.03 * Math.hypot(c.x - A.pos.x, c.y - A.pos.y)); return v; };
    if (walk.length) {
      put('mv', best(walk, z)); if (K.ichi === 'mae') put('mv', best(walk, (c) => near(c) + 0.05 * z(c)));
      if (K.ichi === 'mae' && A.side !== 'foe' && A.economy.actionRight === 'ready' && !(K.hiku && this.yowai(A, K))) for (const h of hs.length > 2 ? hs.slice(0, 2) : hs) if (K.tomo.some((id) => id !== A.id && isUp(s.actors[id]) && gapOf(s.actors[id], h) <= 1.5 + E9)) put('mv', best(walk.filter((c) => gapOf(A, h, c) <= 1.5 + E9 && this.hasamu(s, A, c, [h])), z)); // 味方と挟める所
      if (A.economy.actionRight === 'ready' || K.flash.length) for (const r of A.economy.actionRight === 'ready' ? K.kyori : K.flash) for (const h of hs.length > 2 ? hs.slice().sort((a, b) => gapOf(A, a) - gapOf(A, b)).slice(0, 2) : hs) if (gapOf(A, h) > r + E9) put('mv', best(walk.filter((c) => gapOf(A, h, c) <= r + E9), z)); // 届くようになる所
      if (K.ichi !== 'mae' && A.economy.actionRight === 'ready') { const d0 = near(A.pos), p = this.nobi(A, K); for (const r of K.kyori) if (r > 3 && d0 < r + p - 0.4) put('mv', best(walk.filter((c) => near(c) <= r + p + E9 && near(c) > d0 + 0.4), (c) => -near(c) + 0.05 * z(c))); } // 離れてから撃つ
      if (K.aid) { let b = null, v = 0; const q = this.hoka(s, A, hs, K); q.f.forEach((f, j) => { let x = 0; for (const h of q.h) x += h.l[j].v; x = this.itami(0.5 * x, 0.7 * x, x, f); if (x > v) { v = x; b = f; } }); if (b && gapOf(A, b) > K.aid + E9) put('mv', best(walk.filter((c) => gapOf(A, b, c) <= K.aid + E9), z)); } // 危ない味方に、支える呪文の届く所
      const down = M.fallen(s, A)[0]; if (down) for (const id of A.spells ?? []) { const d = s.spells[id]; if (raises(d)) { const r = specOf(this.m, d).range ?? 1; if (gapOf(A, down) > r) put('mv', best(walk.filter((c) => gapOf(A, down, c) <= r + E9), z)); } }
      M.hanareru(s, A, hs, walk, out);
      if (K.gen?.ima) K.gen.ashi(s, A, walk, K.gen.ima.gm, put, best, z, hs);
    }
    M.yokeru(s, A, hs, left, out);
    if (A.economy.actionRight === 'ready' && !A.economy.actedThisTurn && F.sprintLimit(s, A.id) > left + 0.9) { const run = F.reachableCells(s, A.id, true).filter((c) => Math.hypot(c.x - A.pos.x, c.y - A.pos.y) > left + 1e-6); if (run.length) { put('run', best(run, z), { sprint: true }); if (K.gen?.ima) K.gen.hashi(s, A, run, K.gen.ima.gm, put, best, z, hs); } }
  }

  // ---- 組む ----
  /** 1ターン分の並びを探す。戻りは、途中で終えた物も入れた並びの一覧(良い順) */
  hitotsu(root, t, K, limit) {
    const o = this.o, w = o.haba[Math.min(t, o.haba.length - 1)], toi = !!root.s.pendingChoice, all = toi ? [] : [root], seen = new Set(toi ? [] : [this.shirushi(root.s, K)]); let beam = [root]; // 問いの途中では、答えずに終える事はできない
    for (let k = 0, kk = o.te[Math.min(t, o.te.length - 1)] + 2 * (kenri(root.s.actors[K.me]) - 1); k < kk && beam.length; k++) {
      const next = []; for (const n of beam) {
        const A = n.s.actors[K.me]; if (!A || !isUp(A)) continue; const hs = this.moves.hostiles(n.s, A), kids = [], did = new Map();
        if (K.gen) K.gen.ima = t ? null : n; for (const c of this.te(n.s, A, hs, K)) {
          if (!n.first && K.dame?.(c)) continue; const ki = A.usage?.limitedSpellRight && c.t === 'cast' && !specOf(this.m, n.s.spells[c.spellId]).flash ? c.key + '|権利' : c.key; // 行動権を使う呪文も、命中でもらった権利で唱える時は、別の手として試し直す
          if (c.t !== 'move' && n.saki?.has(ki) && !n.saki.get(ki)) { did.set(ki, false); continue; }
          const r = this.susumu(n.s, c); did.set(ki, false); if (!r) continue; if (!n.first && c.t === 'move') c.oa = r.oa; const B = r.s.actors[K.me]; if (!B || !isUp(B)) continue; const sg = this.shirushi(r.s, K); if (seen.has(sg)) continue; seen.add(sg);
          const p = this.ataru(n.s, A, c), dd = this.teki(n.s, K) - this.teki(r.s, K); let adj = n.adj - o.te1 - 1.3 * r.oa * (0.4 + K.sei.kowa) - (K.hiku && r.oa > 0.3 && this.yowai(A, K) ? 12 : 0) - (c.t === 'act' && this.moves.actDef(A, c)?.cost?.consume ? o.shina : 0); if (p < 1 && dd > 0) adj -= (1 - p) * dd * K.sei.semeru; else if (c.t === 'atk' && p < 0.44) adj += p * K.sei.semeru * (this.value.table(n.s, A).find((x) => x.id === c.weaponId)?.dmg ?? 0) * 0.7;
          const g = t || !K.gen ? null : K.gen.tasu(n, c, r.s, r.oa); if (g) adj += g.v; if (K.gen?.kz && c.t === 'cast') r.s._kz = { ...n.s._kz, [c.spellId]: (n.s._kz?.[c.spellId] ?? 0) + 1 };
          const kp = this.taosu(n, A, p, dd, K), z = { s: r.s, gm: g?.gm ?? n.gm, kp, kv: (n.kv ?? 0) + (kp - (n.kp ?? 0)) * this.omosa(t, K), acc: n.acc, d0: n.d0, adj, first: n.first ?? c, path: [...n.path, c], v: 0, y: 0, saki: did, ki }; this.tensuu(z, t, K); next.push(z); kids.push(z);
        }
        kids.sort((a, b) => b.y - a.y); let m = 0; for (const z of kids) { const c = z.path.at(-1); if (c.t === 'move') continue; if (m++ < o.nokori) did.set(z.ki, true); }
        if (limit && this.clock() > limit) break;
      }
      next.sort((a, b) => b.y - a.y); all.push(...next); beam = next.slice(0, w); if (limit && this.clock() > limit) break;
    }
    return all.sort((a, b) => b.v - a.v);
  }
  /** ここまでに戦いが終わっている見込み。敵が最後の1人の時に、手1つの平均の傷と、残りの体力の差から数える */
  taosu(n, A, p, dd, K) {
    const k0 = n.kp ?? 0; if (!(dd > 0)) return k0; let h = null; for (const id of K.teki) { const b = n.s.actors[id]; if (b && isUp(b)) { if (h) return k0; h = b; } } if (!h) return k0; if (K.gen?.omo) dd /= K.omo.get(h.id) ?? 1;
    const hp = Math.max(0, h.hp.now) + bars(h), d = Math.min(dd, dd >= hp + 9.9 ? hp : dd); return k0 + (1 - k0) * p * (dd >= hp + 9.9 ? 1 : phi((d - hp + 0.5) / (0.35 * d + 1)));
  }
  /** 並びの点。v は「ここで終えた時」、y は途中の順番付け(まだ使っていない行動権の見込みを足す) */
  tensuu(z, t, K) {
    const s = z.s, A = s.actors[K.me], hs = this.moves.hostiles(s, A), g = this.omosa(t, K); z.v = z.acc + g * (K.sei.semeru * (z.d0 - this.teki(s, K)) + z.adj + (1 - (z.kp ?? 0)) * this.owari(s, A, hs, K)) + this.nenryou(s, A, K, t) + this.o.kachi * (z.kv ?? 0); if (K.gen && !t) z.v += z.go = K.gen.owari(s, A, z.gm);
    let x = 0; if (A.economy.actionRight === 'ready' && !A.casting) for (const o of K.T) if (o.act && o.mp <= A.mp.now) for (const h of hs) if (gapOf(A, h) <= o.range + 0.05) { const a = K.arm[h.id] ?? [0, 0]; x = Math.max(x, kizu(o, a[o.magic ? 1 : 0]) - 0.4 * o.mp + (o.chi ? o.hit * Math.max(0, Math.min(o.chi, A.hpPaidTurn ?? 0) - (o.chi0 ?? 0)) : 0)); } z.y = z.v + 0.8 * x * g * nokoriKen(A); if (K.gen && !t) z.y += K.gen.mada(s, A, z.gm);
  }
  shirushi(s, K) {
    const A = s.actors[K.me]; let k = `${A.limitCasting ? 'L' : ''}${A.castLockRounds ?? 0}|${A.hpPaidTurn ?? 0}|${A.pos.x},${A.pos.y}|${A.mp.now}|${A.resist.current}|${A.economy.actionRight}${A.economy.actionRightsLeft ?? ''}${A.economy.actedThisTurn ? 1 : 0}|${JSON.stringify(s.flow?.turnMove ?? 0)}|${(s.placed ?? []).length}`;
    for (const id in s.actors) { const a = s.actors[id]; k += `/${a.hp.now},${bars(a)},${a.pos.x},${a.pos.y}`; for (const e of a.effects) if (!e.standing) k += e.name + (e.stacks ?? ''); } for (const u in A.spellUses ?? {}) k += u + A.spellUses[u]; return k;
  }
  /** 続けて戦う時の回し。次の一撃を強める呪文を足し、代金は規則のとおりに数える。限界詠唱で抵抗を戻す事は、当てにしない */
  mawashi(s, A, T, r) {
    const kind = (id) => { const w = A.weapons.find((x) => x.id === id); return w?.kind === 'magic' ? 'melee' : w?.kind; }, buki = {}, adds = [], rec = []; let top = 0; for (const o of T) { if (o.act) top = Math.max(top, o.hit * o.dmg); if (o.kind === 'atk') { const k = kind(o.id); if (k && !(buki[k]?.v >= o.hit * o.dmg)) buki[k] = { v: o.hit * o.dmg, hit: o.hit }; } }
    for (const o of T) if (!o.act && !o.once && !o.needCharge) adds.push({ dmg: o.dmg, hit: o.hit, pierce: o.pierce, magic: o.magic, weapon: false, n: 1, mp: o.mp, res: o.resist, cd: o.cd ?? 0, range: o.range });
    const musubi = A.effects.some((e) => !e.suspended && e.onHit?.steps?.some((x) => x.type === 'flashknotGrant')); // 近接の命中で、2MP以下の呪文を1つ、行動権を使わずに唱えられる
    for (const id of A.spells ?? []) {
      const d = s.spells[id]; if (!d || hasKw(d, '消尽') || kinshi(d)) continue; const w = spellWorth(this.m, d), sp = w.sp, res = teikou(d);
      if (sp.flash) for (const e of d.effect ?? []) if (e.type === 'armNextShot' && e.target === 'caster' && e.damageDice) { const b = (e.kinds ?? ['melee', 'thrown', 'shot']).map((k) => buki[k]).filter(Boolean).sort((p, q) => q.v - p.v)[0]; if (b && b.v >= 0.6 * top) adds.push({ dmg: avgDice(e.damageDice), hit: b.hit, pierce: 99, magic: false, weapon: false, n: 1, mp: sp.mp, res, cd: kwNum(d, 'クールダウン') ?? 0 }); }
      if (!(w.mp > 0 || w.resist > 0) || sp.interruptOnly || sp.reaction || sp.kind === 'single' && sp.side === 'hostile') continue; const M = w.mp - sp.mp, R = w.resist - res; if (M > 0 || R > 0) rec.push({ M, R, mp: sp.mp, res, act: !sp.flash && !(musubi && sp.mp <= 2) });
    }
    const toku = (e) => (e.hit * (e.pierce > 9 ? e.dmg : Math.max(0.25 * e.dmg, e.dmg - 1.5)) - 0.25 * e.mp - 0.2 * e.res) / (e.cd + 1); adds.sort((p, q) => toku(q) - toku(p)); const l = adds.slice(0, 3), use = { mp: 0, res: 0 }, o = r.opts.filter((q) => q.mp || q.res).sort((p, q) => q.hit * q.dmg - p.hit * p.dmg)[0]; if (o) { use.mp += o.mp; use.res += o.res; } for (const e of l) { use.mp += e.mp / (e.cd + 1); use.res += e.res / (e.cd + 1); }
    return { ...r, adds: l, rec, use, dual: false };
  }
  /** 考える人の道具をまとめる */
  junbi(s, A, npc, been, og = {}) {
    const m = this.m, T1 = this.value.table(s, A), T0 = hyou(m, s, A, T1), y = yakuOf(npc?.yaku)?.id ?? suitei(this.moves, s, A), S = seiOf(y), K = { me: A.id, yaku: y, sei: S, ichi: ichiOf(npc?.ichi)?.id ?? S.ichi, ic: new Map(), Rm: new Map(), od: new Map(), hg: new Map(), mh: new Map(), hb: new WeakMap(), been };
    // 回しに数えるのは、何度でも撃てる物だけ
    const T = T0.filter((o) => !o.once && !(o.kind === 'cast' && (hasKw(s.spells[o.id], '消尽') || kinshi(s.spells[o.id])))); K.T0 = T0; T.sup = T1.sup; T.rot = rotationKit(m, s, A, T); K.dual = T.rot.dual; T.rot = this.mawashi(s, A, T, T.rot); K.T = T; K.nobi0 = nobiru(A); K.buki = T.some((o) => o.kind === 'atk' && o.hit * o.dmg >= 4); // 武器だけで1ターンを戦える者(弓を持っているだけの後ろの人は入らない)
    for (const o of T) if (o.kind === 'cast') { const c = chiOf(s.spells[o.id]); if (c) { o.chi = c; o.chi0 = Math.min(c, A.hpPaidTurn ?? 0); } } // このターンに払ったHPだけ強くなる手
    K.tomo = Object.values(s.actors).filter((b) => b.side === A.side && isMain(b)).map((b) => b.id); K.teki = Object.values(s.actors).filter((b) => isHostile(A, b) && isUp(b) && !b.noTurnTarget).map((b) => b.id);
    K.arm = {}; for (const id of K.teki) K.arm[id] = [Math.max(0, armorOf(m, s, s.actors[id], false)), Math.max(0, armorOf(m, s, s.actors[id], true))]; const ar = K.teki.length ? K.arm[K.teki[0]] : [1, 1], net = (o) => kizu(o, ar[o.magic ? 1 : 0]);
    K.reach = 1.5; { let v = 0; for (const o of T) if (o.act && o.range <= 3 && net(o) - 0.3 * o.mp > v) { v = net(o) - 0.3 * o.mp; K.reach = Math.max(1.5, o.range); } } let R = 0, v = 0; for (const o of T) if (o.act) { const x = net(o) - 0.3 * o.mp + 0.08 * o.range; if (net(o) > 0.8 && x > v) { v = x; R = o.range; } } K.R = Math.max(1.5, R || 6); K.Rl = T.filter((o) => o.act && net(o) > 0.8).map((o) => ({ mp: o.mp, r: o.range, v: net(o) - 0.3 * o.mp + 0.08 * o.range }));
    const kyori = (act) => [...new Set(T0.filter((o) => (act || !o.act) && net(o) >= 0.8).map((o) => o.range))].sort((a, b) => a - b); K.kyori = kyori(true); K.flash = kyori(false); if (K.kyori.length > 4) K.kyori = [K.kyori[0], ...K.kyori.slice(-3)];
    let aid = 0; for (const id of A.spells ?? []) { const d = s.spells[id]; if (!d || raises(d)) continue; const w = spellWorth(m, d); if ((w.heal > 0 || w.barrier > 0) && (w.sp.side === 'ally' || w.sp.side === 'any' && w.sp.helps) && w.sp.range > 1) aid = Math.max(aid, w.sp.range); } K.aid = aid;
    const mm = String(npc?.mamoru ?? '').trim(), mk = mamoruOf(mm)?.id, base = S.mamoru; K.mamoru = (b) => (mk === 'nashi' ? 0.15 : mm && !mk ? (nfkc(b.name).includes(nfkc(mm)) ? base + 0.8 : base) : mk === 'abunai' ? base + 0.3 : mk === 'ushiro' && this.moves.ushi.gara(s, b) ? base + 0.6 : base) * (b.isPc ? 1 : 0.7);
    if (A.side === 'foe') this.ooteki(s, A, K);
    if (A.side !== 'foe' && (K.tate = this.tateOf(s, A))) K.tn = this.tateNe(s, A, this.moves.hostiles(s, A), K);
    if (A.side !== 'foe') { K.oki = this.okiOf(s, A); if (K.ichi === 'mae' && !TANK.has(y) && this.naoru(s, A)) { let g = Infinity, v = 0; for (const h of this.moves.hostiles(s, A)) { g = Math.min(g, gapOf(A, h)); v = Math.max(v, this.todoku(s, h, A, A.pos, K, true).v); } const top = this.moves.topOf(A); K.hiku = g > 3.5 ? 0.6 : Math.max(0.35, Math.min(0.5, 0.6 * v / top)); } } // hiku: 退く線(最大HPに対する割合)
    this.G0 = null; K.gen = Genri.tsukuru(this, s, A, npc, K, og); K.G0 = this.G0; if (K.gen?.omo) { const o = K.omo; K.omo = new Map([...K.gen.omo].map(([id, v]) => [id, v * (o?.get(id) ?? 1)])); } // 行動原理(genri.js)。1本も働かない時は null で、今までと同じに動く
    return K;
  }
  /** 体力の大きい敵が考える時の数え方。傷の交換は「こちらが1ラウンドに与える傷 ÷ 受ける傷」で釣り合わせ、先の事は、そこまで立っている見込みの分だけ数える */
  ooteki(s, A, K) {
    const hs = this.moves.hostiles(s, A), n = hs.length || 1, hp = Math.max(1, A.hp.now) + bars(A); let uke = 0; for (const h of hs) { const q = this.todoku(s, h, A, A.pos, K, true); uke += this.hageshi(s, h, Math.min(8, q.g), K) * q.v; }
    // 相手が離れて戦っている間は、届かない攻撃を火力に数えない(代金の無い武器が届く前提だと、魔力の値打ちを低く見て、使い切ってしまう)
    const w = this.moves.ushi.walk(s, A) + 1, mu = hs.map((h) => ({ g: gapOf(A, h), f: this.ichiNo(s, h, K) === 'mae' })), todoki = (r) => { let v = 0; for (const h of mu) v = Math.max(v, Math.min(1, Math.max(0, 1 - (h.g - (r ?? 99) - w) / 3)) * (h.f || (r ?? 99) > 5.5 ? 1 : r > 3 ? 0.7 : 0.4)); return hs.length ? 0.1 + 0.9 * v : 1; }, R0 = K.T.rot;
    K.T.rot = { ...R0, opts: R0.opts.map((e) => ({ ...e, hit: e.hit * todoki(e.range) })), adds: R0.adds.map((e) => ({ ...e, hit: e.hit * todoki(e.range) })) };
    let ap = 0, am = 0; for (const h of hs) { ap += K.arm[h.id]?.[0] ?? 0; am += K.arm[h.id]?.[1] ?? 0; } const ataeru = Math.max(4, rotationOf(A, K.T, ap / n, am / n, capOf(this.m, s, A)));
    K.uke = Math.max(this.value.kezuri || 0, uke, 3); K.jumyou = hp / K.uke; K.ataeru = ataeru; K.boss = true; if (K.ichi === 'ushiro') K.ichi = 'naka'; K.omo = new Map(hs.map((h) => [h.id, this.ichiNo(s, h, K) === 'mae' ? 1 : this.o.koui])); // 傷の通りやすい後衛に届くなら、そちらから。届かない時は、届く相手だけで決まる
    K.sei = { ...K.sei, kowa: this.o.kowaT ?? Math.max(0.1, Math.min(0.6, K.sei.semeru * ataeru / K.uke)) };
    if (globalThis.process?.env?.OOTEKI) console.error(`   大きい敵 受ける${K.uke.toFixed(0)} 与える${ataeru.toFixed(1)} 寿命${K.jumyou.toFixed(1)} 怖さ${K.sei.kowa.toFixed(2)} 役${K.yaku} 立ち${K.ichi} 届く${K.R}`);
    K.iki = [1]; for (let t = 1; t < 9; t++) K.iki.push(Math.min(K.iki[t - 1], phi((hp - t * K.uke) / (0.35 * t * K.uke + 1))));
  }
  /** t 回目の自分のターンの重さ。敵は、そこまで立っている見込みを掛ける */
  omosa(t, K) { return K.boss ? 0.92 ** t * K.iki[Math.min(8, t)] : this.o.wari ** t; }
  /** 1ターンを組む。戻りは { list: [{ c, v, path }](良い順。c が無い物は「ここで終える」), yaku } */
  kumu(s, d, { npc = null, ms = Infinity, seat = 0, crew = 1, been = null, dame = null, tsuzuki = null, tome = null, kaisuu = null, clock = () => performance.now() } = {}) {
    this.clock = clock; const t0 = clock(), limit = ms === Infinity ? 0 : t0 + ms, o = this.o, A = s.actors[d.actorId]; this.value.reset(); const K = this.K = this.junbi(s, A, npc, been, { kind: 'turn', tome, kaisuu }); K.dame = dame;
    const root = { s, acc: 0, d0: this.teki(s, K), adj: 0, first: null, path: [], v: 0, y: 0 }; this.tensuu(root, 0, K); const all = this.hitotsu(root, 0, K, limit && t0 + 0.45 * ms), kazu = new Map(), pick = [];
    for (const z of all) { const k = z.first?.key ?? 'end', n = kazu.get(k) ?? 0; if (n >= 4) continue; kazu.set(k, n + 1); pick.push(z); if (pick.length >= o.owari) break; }
    // 次の自分のターンへ続ける。良い順に配り、時間が来たら、そこまでに試せた物で決める
    const done = []; pick.forEach((z, i) => { if (i % crew !== seat % crew && !(crew > pick.length && i === seat % pick.length)) return; if (limit && done.length >= 2 && clock() > limit) return; z.w = this.saki(z, 1, K, limit); done.push(z); });
    const list = new Map(); for (const z of done) { const k = z.first?.key ?? 'end', q = list.get(k); if (tsuzuki && k === tsuzuki) z.w += o.tsuzuki; // 1手ごとに考え直すので、同じくらいの手なら、前に決めた並びを続ける
      if (!q || z.w > q.v) list.set(k, { c: z.first, v: z.w, s: z.s, path: z.path, next: z.path[1]?.key ?? 'end', z }); }
    if (globalThis.process?.env?.KEIMIRU) for (const q of [...list.values()].sort((a, b) => b.v - a.v).slice(0, 6)) console.error(`     ${q.v.toFixed(1)} ${q.path.map((c) => c.key).join(' > ')} | ${this.moves.hostiles(s, A).map((h) => [h.name.slice(0, 2), h.hp.now + bars(h) - (q.s.actors[h.id]?.hp.now ?? 0) - bars(q.s.actors[h.id] ?? {})]).filter((w) => w[1]).map((w) => w.join('')).join(' ')} 次 ${(q.z?.tsu?.path ?? []).map((c) => c.key).join('>')}`);
    this.stat.ms += clock() - t0; return { list: [...list.values()].sort((a, b) => b.v - a.v), yaku: K.yaku, kazu: all.length, K };
  }
  /** 敵の読みに渡す筋: 1ターンの並びを組んで、良い物から n 本(同じ始まりは2本まで)。強いかどうかは、渡した先の読みが相手の出方まで流して確かめる */
  suji(s, d, { been = null, ms = 250, n = 4, clock = () => performance.now() } = {}) {
    this.clock = clock; const A = s.actors[d.actorId], t0 = clock(); this.value.reset(); const K = this.K = this.junbi(s, A, null, been), root = { s, acc: 0, d0: this.teki(s, K), adj: 0, first: null, path: [], v: 0, y: 0 }; this.tensuu(root, 0, K);
    const out = [], kazu = new Map(); for (const z of this.hitotsu(root, 0, K, ms === Infinity ? 0 : t0 + ms)) { if (!z.path.length) continue; const k = z.first.key, c = kazu.get(k) ?? 0; if (c >= 2) continue; kazu.set(k, c + 1); out.push(z.path); if (out.length >= n) break; } return out;
  }
  // ---- 自分のターンの外 ----
  /** 割り込みの後の場面の点。傷は、受けた分をそのまま数える */
  ato(s, K, had) {
    const A = s.actors[K.me]; let z = this.tsuki(s, K) - K.sei.semeru * this.teki(s, K); for (const id of K.tomo) { const b = s.actors[id]; if (!b) continue; const w = this.o.hp + (id === K.me ? K.sei.kowa : K.mamoru(b)); if (!isUp(b)) z -= this.taoreta(b, K); else z += w * (Math.max(0, b.hp.now) + 0.5 * bars(b)); }
    if (!A || !isUp(A)) return z; z += this.nenryou(s, A, K) - this.uketomeru(s, A, A.pos, this.moves.hostiles(s, A), K); z += this.sonae(s, A, K); if (JSON.stringify(A.economy) !== had) z -= K.ko; return z; // 割り込みで使った行動権は、前借りの時も次の自分のターンの分が減る
  }
  /** 行動権1つの値打ち: 次の自分のターンに、歩いて届く一番良い攻撃 */
  ken(s, A, K) {
    let x = 0, kp = 0; const w = this.moves.ushi.walk(s, A), ups = K.teki.filter((id) => s.actors[id] && isUp(s.actors[id]));
    for (const id of ups) { const h = s.actors[id], hp = Math.max(0, h.hp.now) + bars(h); for (const o of K.T) if (o.act && o.mp <= A.mp.now && gapOf(A, h) <= o.range + w + 0.05) { const d = kizu(o, K.arm[id][o.magic ? 1 : 0]), q = Math.min(1, Math.max(0.05, o.hit ?? 1)), e = d / q; x = Math.max(x, d - 0.4 * o.mp); if (e > 0) kp = Math.max(kp, q * phi((e - hp + 0.5) / (0.35 * e + 1))); } }
    return Math.max(2.5, 0.9 * x * K.sei.semeru) + (kp > 0.12 ? 0.8 * this.o.kachi * kp / Math.max(1, ups.length) : 0); // 次の番に倒せそうな相手がいる時は、その分だけ行動権が重い
  }
  /** 割り込みと機会攻撃の答え。候補ごとに、同じ出目の列で終わりまで流し、その後の点の平均で比べる。戻りは { list: [{ c, n, w, q2 }] } */
  mado(s, d, cands, { npc = null, ms = 400, seat = 0, kaisuu = null, clock = () => performance.now() } = {}) {
    const t0 = clock(), A = s.actors[d.actorId]; this.value.reset(); const K = this.K = this.junbi(s, A, npc, null, this.og(d, kaisuu)); K.ko = this.ken(s, A, K); const had = JSON.stringify(A.economy), l = cands.map((c) => ({ c, n: 0, w: 0, q2: 0, bad: 0 }));
    for (let r = 0; r < 60 && (r < 6 || clock() - t0 < ms); r++) {
      const v = []; for (const e of l) { if (e.bad) { v.push(null); continue; } const dice = makeRng((r * 7919 + seat * 104729 + 17) >>> 0).dice; let n = this.eng.applyAll(s, this.moves.toIntents(s, e.c), dice); if (n) n = this.nagasu(n, A.id, dice, null); if (!n) { e.bad = 1; v.push(null); continue; } v.push(this.ato(n, K, had)); this.stat.te++; }
      l.forEach((e, i) => { if (v[i] === null) return; const q = 0.5 - v[i] / 200; e.n++; e.w += q; e.q2 += q * q; });
      if (clock() - t0 > 1.6 * ms) break;
    }
    if (K.gen) for (const e of l) if (e.n) { const v = K.gen.madoTen(s, e.c); if (v) { const q = -v / 200; e.q2 += 2 * q * e.w + e.n * q * q; e.w += e.n * q; } } // 「なるべく」の分
    if (globalThis.process?.env?.MADO) console.error(`   窓 ${d.kind} ${A.name.slice(0, 3)} [${K.yaku}] 行動権${K.ko.toFixed(1)} MP${A.mp.now} 抵${A.resist.current} ${((t) => (t ? (s.actors[t.ownerId]?.name ?? '').slice(0, 3) + (t.spellId ? '《' + (s.spells[t.spellId]?.name ?? t.spellId) + '》' : t.kind) + '→' + (t.targets ?? []).map((i) => (s.actors[i]?.name ?? '').slice(0, 3)) : ''))(s.stack.items.at(-1))} | ` + l.map((e) => `${e.c.key} ${e.n ? (100 - 200 * e.w / e.n).toFixed(1) : '×'}`).join(' / '));
    return { list: l.filter((e) => e.n), yaku: K.yaku };
  }
  /** 割り込みの時の、行動原理に渡す物 */
  og(d, kaisuu = null) { return { kind: d.kind, kaisuu, aite: d.kind === 'opportunity' ? d.offer?.moverId ?? d.moverId : d.kind === 'choice' ? d.choice?.scope : null }; }
  /** 割り込み・機会攻撃・先に動く呪文・開戦前に働く行動原理。無ければ null */
  genri(s, d, npc, kaisuu = null) { const A = s.actors[d.actorId]; this.value.reset(); return (this.K = this.junbi(s, A, npc, null, this.og(d, kaisuu))).gen; }
  /** 相手のターンの始めに割り込んで、自分のターンを先に済ませる呪文を使うか。先に動く分だけ次の自分のターンも遠くなるので、今のままだと危ない時か、このターンに倒し切れる時だけ使う */
  saki_ni(s, d, c, o) {
    const A = s.actors[d.actorId], K = this.junbi(s, A, o.npc, null, this.og(d, o.kaisuu)), hs = this.moves.hostiles(s, A), dice = sai(), suki = K.gen?.madoTen(s, c) ?? 0; let n = this.eng.applyAll(s, this.moves.toIntents(s, c), dice); if (n) n = this.nagasu(n, A.id, dice, null); if (!n) return false; const q = nextDecision(n); if (q.kind !== 'turn' || q.actorId !== A.id) return false;
    const dai = this.nenryou(s, A, K) - this.nenryou(n, n.actors[A.id], K), r = this.kumu(n, q, { ...o, tsuzuki: null }), b = r.list[0]; if (!b?.s) return false; const B = b.s.actors[A.id]; if (this.moves.hostiles(b.s, B).length < hs.length) return true;
    return this.uketomeru(s, A, A.pos, hs, K) - this.uketomeru(b.s, B, B.pos, this.moves.hostiles(b.s, B), K) > 3 + dai - suki;
  }
  /** 開戦前: 唱えてから自分の初めのターンまで流し、そこで組める一番良い1ターンの点で比べる。
   *  試す手は読み手ごとに分けるので、点は「何も唱えない時」との差で返す。ms の中で試せた手だけを返し、時間を越えて考え込まない */
  kaisen(s, d, cands, o) {
    const moto = this.o, clock = o.clock ?? (() => performance.now()), t0 = clock(), ms = o.ms ?? Infinity, out = [], A = s.actors[d.actorId], mine = cands.filter((c, i) => i && (i - 1) % o.crew === o.seat % o.crew && !(c.pos && idouDake(s.spells[c.spellId]) && Math.hypot(c.pos.x - A.pos.x, c.pos.y - A.pos.y) < 2.9)), G = this.genri(s, d, o.npc, o.kaisuu), suki = new Map(mine.map((c) => [c, G?.madoTen(s, c) ?? 0])); if (G) mine.sort((a, b) => suki.get(b) - suki.get(a));
    const mae = (c) => { const dice = sai(), it = c.t === 'pre' ? [{ type: 'endPreCombat', actorId: A.id }] : this.moves.toIntents(s, c); let n = it && this.eng.applyAll(s, it, dice); if (n) n = this.nagasu(n, A.id, dice, null);
      for (let k = 0; n && k < 12; k++) { const q = nextDecision(n); if (q.kind !== 'turn') return null; if (q.actorId === A.id) return n; n = this.eng.apply(n, { type: 'endTurn', actorId: q.actorId }, dice); if (n) n = this.nagasu(n, A.id, dice, null); } return null; };
    const ten = (n) => this.kumu(n, nextDecision(n), { npc: o.npc }).list[0]?.v; try {
      const n0 = mae(cands[0]); if (!n0) return out; this.o = { ...moto, ...KAISEN.sho }; let b = ten(n0), t = clock() - t0; if (b === undefined) return out;
      if (t * KAISEN.bai * (mine.length + 1) < ms - t) { this.o = { ...moto, ...KAISEN.dai }; const t1 = clock(); b = ten(n0); t = clock() - t1; } // 速いPCなら、2ターン分まで広く見る
      out.push({ c: cands[0], v: 0 }); let mx = t; for (const c of mine) { const t1 = clock(); if (t1 - t0 + mx > ms) break; const n = mae(c), v = n ? ten(n) : undefined; if (v !== undefined) out.push({ c, v: v - b - 1 + suki.get(c) }); mx = Math.max(mx, clock() - t1); }
    } finally { this.o = moto; } return out;
  }
  /** t 回目の自分のターンを続けて試した時の点 */
  saki(z, t, K, limit) {
    if (t >= this.o.saki) return z.v; const A = z.s.actors[K.me], hs = this.moves.hostiles(z.s, A), g = this.omosa(t - 1, K), acc = z.acc + g * (K.sei.semeru * (z.d0 - this.teki(z.s, K)) + z.adj + (1 - (z.kp ?? 0)) * this.owari(z.s, A, hs, K)) + (z.go ?? 0); if (!hs.length) return z.v;
    const n = this.tsugi(z.s, K.me); if (!n) return z.v - 5; if (!n.inCombat || !n.actors[K.me] || !isUp(n.actors[K.me])) return z.v; const owaru = !this.moves.hostiles(n, n.actors[K.me]).length, kp0 = z.kp ?? 0, root = { s: n, kp: owaru ? 1 : z.kp, kv: owaru ? (z.kv ?? 0) + (1 - kp0) * this.omosa(t, K) : z.kv, acc, d0: this.teki(z.s, K), adj: 0, first: null, path: [], v: 0, y: 0 }; this.tensuu(root, t, K);
    const l = this.hitotsu(root, t, K, limit); let v = -Infinity; for (const q of l.slice(0, t === 1 ? 2 : 1)) { const w = this.saki(q, t + 1, K, limit); if (w > v) { v = w; z.tsu = q; } } return v;
  }
}
