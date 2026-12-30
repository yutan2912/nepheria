// 本物の卓で相手から見えない物を伏せる層。考える側に敵対する駒を「見えた物」と「ありそうな物」だけで組み直す。
// 使い方: junbi(rulesModules) を1度。考える前に毎回 kioku.note(state)。先読みには fuseru(state, {side, kioku, rng}) の戻りを渡す。
// 相手の見えない中身を読んで決める所を作らない。作ると、伏せた後の形から元の中身が逆算できてしまう。
import { WARIAI, JISHO } from './mask-jisho.js';
import { isHostile, raises } from './engine.js';

/** 相場。考える側から見て、まだ何も分からない相手をどう見積もるか */
export const SOUBA = {
  // [平均%, その平均を何回ぶんの見聞きとして扱うか]。PCは回避を高く取る者が多く、武器の技能はばらつく
  pc: { 武器: [62, 4], 回避: [80, 10], 盾: [70, 4], 近接: 0.6, 近接武器: '1d8', 射撃武器: '1d8', 射程: 8, 加算: ['0', '+1d4', '+1d4'] },
  foe: { 武器: [72, 5], 回避: [55, 5], 盾: [60, 4], 近接: 0.6, 近接武器: '1d8', 射撃武器: '1d8', 射程: 8, 加算: ['+1d4'] },
  札: 15, 札の下限: 4,
};
// 誰でも同じに置く技能(6版の初期値)。武器と回避は別に見積もる
const GINOU = { こぶし: 50, キック: 25, 組み付き: 25, 頭突き: 10, マーシャルアーツ: 1, 投擲: 25, 盾: 25, 応急手当: 30, 隠れる: 10, 聞き耳: 40, 忍び歩き: 10, 目星: 40, 登攀: 40, 跳躍: 25, 水泳: 25 };
// 相手の駒から、丸ごと消す項目。見えない物か、見えない物の名前が混ざる物
const KESU = ['learnedSpells', 'inventory', 'held', 'speechLines', 'skills', 'abilities', 'san', 'daily', 'scenarioUsed', 'senses', 'engravings', 'weaponCounters', 'spellStates', 'resistCap', 'resistCurrent', 'lastSkillRoll', 'assistBonus'];
const MIERU = [['hp', 'max', 'hp.max'], ['mp', 'max', 'mp.max'], ['resist', 'cap', 'resist.cap'], ['armor', 'general', 'armor.general'], ['armor', 'physical', 'armor.physical'], ['armor', 'magic', 'armor.magic']];

let M = null, TAKARA = JISHO, OMOMI = null;
/** 規則エンジンを渡す。jisho は {使い方と級: [呪文の定義]}(省くと同梱の物) */
export function junbi(rulesModules, jisho) { M = rulesModules; if (jisho) TAKARA = jisho; OMOMI = null; }
const kuji = () => { if (OMOMI) return OMOMI; const list = [], w = [], ko = []; for (const k in TAKARA) if (TAKARA[k].length && (WARIAI[k] ?? 0) > 0) { list.push(TAKARA[k]); w.push(WARIAI[k]); ko.push(k.includes('攻')); } return OMOMI = { list, w, ko }; };

// ---- 見た事の覚え ----
const atarashii = () => ({ sp: {}, act: {}, eff: {}, wp: {}, it: {}, te: {}, dm: {}, sh: 0, pos: null });
export class Kioku {
  constructor(json) { const j = typeof json === 'string' ? JSON.parse(json) : json; this.a = {}; this.seq = 0; this.round = 0; this.lt = -1; if (j?.a) { this.a = structuredClone(j.a); this.seq = j.seq ?? 0; this.round = j.round ?? 0; this.lt = j.lt ?? -1; } }
  toJSON() { return { a: this.a, seq: this.seq, round: this.round, lt: this.lt }; }
  of(id) { return this.a[id] ??= atarashii(); }

  /** 状態に残る跡から、誰が何を使ったかを拾う。何度呼んでも数え直しにならない */
  note(s) {
    const hs = s.historySeq ?? 0, r = s.round?.number ?? 0;
    if (hs < this.seq || r < this.round) { this.a = {}; this.seq = 0; this.lt = -1; }   // 別の戦闘か、巻き戻し。覚えを捨てて状態から拾い直す
    this.round = r;
    const himitsu = new Set();   // 秘匿したまま解決していない呪文。別の記録(usage など)から漏らさない
    for (const h of s.stackHistory ?? []) if (h.secret && h.outcome !== 'resolved') himitsu.add(`${h.ownerId}|${this.idOf(s, h.ownerId, h.name)}`);
    for (const i of s.stack?.items ?? []) if (i.secret) himitsu.add(`${i.ownerId}|${i.spellId}`);
    const spell = (who, id) => { if (who && id && s.spells[id] && s.actors[who] && !himitsu.has(`${who}|${id}`)) this.of(who).sp[id] = 1; };
    for (const h of s.stackHistory ?? []) {
      if (h.seq <= this.seq || !s.actors[h.ownerId]) continue;
      const o = this.of(h.ownerId);
      if (h.kind === 'spell') spell(h.ownerId, this.idOf(s, h.ownerId, h.name));
      else if (h.kind === 'attack') { const m = /攻撃\((.*)\)$/.exec(h.name); if (m) o.wp[m[1]] = 1; }
      else if (h.kind === 'activated') o.act[h.source?.name ?? h.name] = 1;
      else if (h.kind === 'trigger' && h.outcome !== 'declined' && h.outcome !== 'conditionFailed') o.eff[h.source?.name ?? String(h.name).split(': ')[0]] = 1;
    }
    this.seq = Math.max(this.seq, hs);
    for (const i of s.stack?.items ?? []) {
      if (!s.actors[i.ownerId]) continue;
      const o = this.of(i.ownerId);
      if (i.kind === 'spell') { if (!i.secret) spell(i.ownerId, i.spellId); }
      else if (i.kind === 'attack') { const w = s.actors[i.attack.attackerId]?.weapons.find((x) => x.id === i.attack.weaponId); if (w) this.of(i.attack.attackerId).wp[w.name] = 1; }
      else if (i.kind === 'activated') o.act[i.sourceName] = 1;
      else if (i.kind === 'trigger' && i.effectName) o.eff[i.effectName] = 1;
    }
    for (const p of s.placed ?? []) if (p.spellId && !p.hiddenFromHostile && !p.unseenByUnwitnessed) spell(p.ownerId, p.spellId);
    for (const id in s.items?.shieldUsedRound ?? {}) if (s.actors[id]) this.of(id).sh = 1;
    for (const x of s.items?.shields ?? []) if (s.actors[x.actorId]) this.of(x.actorId).sh = 1;
    for (const a of Object.values(s.actors)) {
      const o = this.of(a.id);
      for (const e of a.effects) if (!e.standing && e.sourceSpellId) spell(e.sourceId, e.sourceSpellId);
      for (const id of a.usage?.spellsCast ?? []) spell(a.id, id);
      for (const id in a.spellStates ?? {}) if (a.spellStates[id]?.unusable) spell(a.id, id);
      if (a.casting?.spellId && !a.casting.intent?.secret) spell(a.id, a.casting.spellId);
      for (const id in a.weaponHits ?? {}) { const w = a.weapons.find((x) => x.id === id); if (w) o.wp[w.name] = 1; }
      const uses = [...Object.keys(a.spellUses ?? {}), ...Object.keys(a.usage?.limits ?? {})];
      for (const k of uses) {
        const m = /^起動(?:CD)?:(.*)$/.exec(k); if (m) { o.act[m[1]] = 1; continue; }
        if (s.spells[k]) { spell(a.id, k); continue; }
        for (const q of a.equipment ?? []) if (k.includes(q.item.id)) o.it[q.item.id] = 1;
      }
      if (!a.hidden && a.onField) o.pos = { x: a.pos.x, y: a.pos.y, r };
    }
    this.deme(s);
    return this;
  }
  miru(s) { return this.note(s); }
  idOf(s, who, name) {
    const n = String(name).replace(/\(続唱\)$/, ''), own = s.actors[who]?.spells ?? [];
    for (const id of own) if (s.spells[id]?.name === n) return id;
    for (const id in s.spells) if (s.spells[id].name === n) return id;
    return null;
  }
  /** 卓に出た近接や射撃のダメージの内訳から、武器ごとの足し算とDBを覚える(「奈川のダメージ: 晩鐘 1d8=4、DB +1D4=3、装備などの加算+7 → 合計14」)。付いて見えている強化の分は、別に数えられるので除く */
  itami(s, text) {
    const i = text.indexOf('のダメージ: '); if (i < 0) return; const a = Object.values(s.actors).filter((x) => text.startsWith(x.name + 'のダメージ: ')).sort((x, y) => y.name.length - x.name.length)[0]; if (!a) return;
    const t = text.slice(a.name.length + 7), w = a.weapons.find((x) => t.startsWith(x.name + ' ')); if (!w) return; const o = this.of(a.id), r = (o.dm ??= {})[w.name] ??= { n: 0, x: 0, k: null }, db = /、DB [+\-−]?(\d*[dD]?\d+)=\d+(?:\(最大\))?(\(→[\-−]\d)?/.exec(t), k = Number(/、装備などの加算([+\-−]\d+)/.exec(t)?.[1].replace('−', '-') ?? 0);
    r.n++; if (/^[^、→]*×2/.test(t)) r.x++; if (w.addsDamageBonus) o.db = db ? (db[2] ? '-' : '+') + db[1] : '0';
    let ue = 0, furu = false; for (const e of a.effects) { const q = e.weaponEnhance; if (!q || e.standing || e.suspended) continue; if (q.dice) furu = true; ue += Number(q.flat) || 0; } if (!furu || r.k === null) r.k = furu ? 0 : Math.max(0, k - ue);
  }
  /** 卓に出た判定の成否だけを数える(目標の%は読まない) */
  deme(s) {
    const log = s.log ?? []; if (!log.length) return;
    if (log[log.length - 1].t < this.lt) this.lt = -1;
    let i = log.length; while (i > 0 && log[i - 1].t > this.lt) i--;
    if (i >= log.length) return;
    const who = Object.values(s.actors).map((a) => [`${a.name}の`, a.id]).sort((x, y) => y[0].length - x[0].length);
    for (; i < log.length; i++) {
      const l = log[i]; if (l.private) continue; if (l.kind === 'rule') { this.itami(s, l.text ?? ''); continue; } if (l.kind !== 'roll') continue;
      const m = /^(.*?): (?:出目)?\d+\/(?:目標)?-?\d+ ?(?:→ )?(成功|失敗|クリティカル|ファンブル)/.exec(l.text); if (!m) continue;
      const w = who.find((x) => m[1].startsWith(x[0])); if (!w) continue;
      const name = m[1].slice(w[0].length).replace(/[〈〉]/g, '').replace(/[((].*$/, ''), t = this.of(w[1]).te[name] ??= [0, 0]; t[0]++; if (m[2] === '成功' || m[2] === 'クリティカル') t[1]++;
    }
    this.lt = log[log.length - 1].t;
  }
}

// ---- 見積もり ----
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** 相場と見えた成否を合わせた%。引く度に少し揺らす */
function wariai(prior, seen, rng) { const [p, n] = prior, [k, ok] = seen ?? [0, 0], m = (p * n + 100 * ok) / (n + k), sd = 32 / Math.sqrt(n + k + 1); return Math.round(clamp(m + sd * (rng.next() + rng.next() - 1), 5, 95)); }
const kougeki = (d) => { try { return !!d && !!M.spellMLight.dealsDamage(d); } catch { return false; } };
const stat = (s, id, name, base) => { try { return M.effects.getStat(s, id, name, base); } catch { return base; } };

/** まだ見ていない呪文の代わりを引く。枚数は、見えた数だけで決まる。ko は、攻撃の呪文の引きやすさ */
function hiku(rng, n, sude, ko) {
  const q = kuji(), out = []; let t = 0; for (let j = 0; j < q.w.length; j++) t += q.w[j] * (q.ko[j] ? ko : 1); if (!t) return out;
  for (let i = 0; i < n * 4 && out.length < n; i++) {
    let x = rng.next() * t, j = 0; for (; j < q.w.length - 1; j++) { x -= q.w[j] * (q.ko[j] ? ko : 1); if (x < 0) break; }
    const d = q.list[j][Math.floor(rng.next() * q.list[j].length)]; if (sude.has(d.id)) continue; sude.add(d.id); out.push(d);
  }
  return out;
}

/** 参照している呪文のidを、定義ごとに1度だけ調べる */
const refCache = new WeakMap();
function aruku(o, spells, out) {
  if (typeof o === 'string') { if (spells[o] !== undefined) out.add(o); return; }
  if (o === null || typeof o !== 'object') return;
  if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) { const x = o[i]; if (typeof x === 'string' || typeof x === 'object') aruku(x, spells, out); } return; }
  for (const k in o) { if (spells[k] !== undefined) out.add(k); const x = o[k]; if (typeof x === 'string' || typeof x === 'object') aruku(x, spells, out); }
}
const refsOf = (d, spells) => { let r = refCache.get(d); if (!r) { r = new Set(); for (const k in d) if (k !== 'id' && k !== 'name') aruku(d[k], spells, r); r.delete(d.id); refCache.set(d, r); } return r; };

// ---- 伏せる ----
/** 考える側 side から見た状態を作る。元の状態は書き換えない(見える所は元の物を共有する)。
 *  yomite.js の呼び方 fuseru(state, kioku, rng, actorId) も受ける */
export function fuseru(state, opt = {}, rng0, actorId) {
  let { side, kioku, rng, m, kaiji } = opt instanceof Kioku ? { kioku: opt, rng: rng0, side: state.actors[actorId]?.side ?? 'foe' } : opt;
  if (m) M = m;
  if (!M) throw new Error('mask.js: 先に junbi(rulesModules) を呼ぶ');
  rng ??= { next: Math.random };
  const mem = (kioku ?? new Kioku()).note(state), viewer = { id: '', side }, teki = (a) => !!a && isHostile(viewer, a);
  const s = { ...state, interactive: false, log: [], undefinedRules: [], stackHistory: [], sbaLog: [], actors: {}, stack: { ...state.stack } };
  delete s.presets;
  if (s.pendingChoice && teki(state.actors[s.pendingChoice.actorId])) delete s.pendingChoice;   // 選んでいる途中の物は見えない
  const foes = [], mashi = new Map();   // mashi: 引いた呪文
  for (const id in state.actors) { const a = state.actors[id]; if (teki(a) && !a.summoner && !a.summonKind && !kaiji?.includes(id)) foes.push(a); } // kaiji: 値も能力も初めから全部見せている駒。伏せずに、そのまま読む
  const hayasa = jun(state, foes, rng);
  for (const id in state.actors) {
    const a = state.actors[id];
    s.actors[id] = foes.includes(a) ? kumu(state, a, mem.of(id), rng, SOUBA[a.side] ?? SOUBA.pc, mashi) : teki(a) && a.hidden ? { ...a, ...kakure(state, a, mem.of(id), rng) } : a;
  }
  // 数で見えている物は、装備の効き目を抜いた後でも同じ数になるように、素の値で合わせる
  for (const a of foes) {
    const b = s.actors[a.id];
    for (const [k, f, name] of MIERU) for (let i = 0; i < 2; i++) { const d = stat(state, a.id, name, a[k][f]) - stat(s, a.id, name, b[k][f]); if (!d) break; b[k][f] += d; }
  }
  s.flow = nagare(state, s, foes, hayasa, teki, mem);
  if (state.stack.items.some((i) => i.secret && teki(state.actors[i.ownerId]))) himeru(state, s, side, teki, rng, mashi);
  if (state.placed?.length) s.placed = state.placed.filter((p) => mieruOkimono(state, p, side, teki));
  if (state.passiveOffers?.length) { s.passiveOffers = state.passiveOffers.filter((o) => !teki(state.actors[o.actorId])); if (!s.passiveOffers.length) delete s.passiveOffers; }
  // 予約された効果や積まれた物は、持ち主の写し(技能も呪文も入る)を抱えている。組み直した姿の写しに替える
  const naoseru = (x) => (x?.lastKnown && Object.keys(x.lastKnown).some((id) => foes.some((f) => f.id === id)) ? { ...x, lastKnown: Object.fromEntries(Object.entries(x.lastKnown).map(([id, v]) => [id, foes.some((f) => f.id === id) ? sugata(s.actors[id], v) : v])) } : x);
  if (state.scheduled?.length) s.scheduled = state.scheduled.map(naoseru);
  s.stack.items = s.stack.items.map(naoseru);
  if (s.lastResolvedSpell && teki(state.actors[s.lastResolvedSpell.ownerId]) && !mem.of(s.lastResolvedSpell.ownerId).sp[s.lastResolvedSpell.spellId]) delete s.lastResolvedSpell;
  if (state.triggerData) { const t = {}; for (const k in state.triggerData) { const [who, eff] = k.split('|'); if (!teki(state.actors[who]) || s.actors[who]?.effects.some((e) => eff?.startsWith(e.id + '#'))) t[k] = state.triggerData[k]; } s.triggerData = t; }
  if (state.triggerQueue?.length) s.triggerQueue = state.triggerQueue.filter((t) => { const w = t.ownerId ?? t.holderId; return !teki(state.actors[w]) || !t.effectId || s.actors[w].effects.some((e) => String(t.effectId).startsWith(e.id)); });
  // 呪文の定義は、見えている物と引いた物から辿れる分だけを残す
  const nokosu = new Set(), sp = {};
  for (const k in s) if (!NOZOKU.has(k)) aruku(s[k], state.spells, nokosu);
  for (const id of nokosu) for (const x of refsOf(state.spells[id], state.spells)) nokosu.add(x);
  for (const id in state.spells) if (nokosu.has(id) && !mashi.has(id)) sp[id] = state.spells[id];
  const jibun = new Set(); for (const id in state.actors) { const a = state.actors[id]; if (!teki(a)) for (const x of a.spells ?? []) jibun.add(x); }
  for (const [id, d] of mashi) sp[id] = jibun.has(id) && state.spells[id] ? state.spells[id] : d;
  s.spells = sp;
  return s;
}
const NOZOKU = new Set(['spells', 'board', 'statusDefs', 'scenarioRules', 'items', 'round']);

/** 効き目に付く「もう使った」の印。これを落とすと、戦闘ごとに1回の効果が、考えの中で何度でも起きる(攻撃するたびに敵のMPが12戻ると見て、誰も攻撃しなくなった) */
const TSUKATTA = ['onceFired', 'roundFired', 'perRoundUses', 'combatUses', 'castUses'], tsukatta = (e) => { const o = {}; for (const k of TSUKATTA) if (e[k] !== undefined) o[k] = e[k]; return o; };
/** 敵対する駒1つを組み直す */
function kumu(state, a, o, rng, S, mashi) {
  const b = { ...a, hp: { ...a.hp }, mp: { ...a.mp }, resist: { ...a.resist }, armor: { ...a.armor } };
  for (const k of KESU) delete b[k];
  if (a.hidden) Object.assign(b, kakure(state, a, o, rng));
  // 武器: 使った物はそのまま。1つも見ていなければ、近接か射撃かも分からない並の武器
  // 見た攻撃は、見えた通りに持たせる。ダイスには、内訳に出た足し算を足す。キックのような素手の技も、使った所を見た物は武器と同じに数え、マーシャルアーツで2倍になっていた物は、2倍のダイスで置く
  const kari = `${a.id}:得物`, sude = `${a.id}:素手:こぶし`, te = new Set(), mieta = a.weapons.filter((w) => o.wp[w.name]).map((w) => { const q = o.dm?.[w.name]; let d = w.damageDice; if (w.unarmed && q && q.x * 2 >= q.n) d = String(d).replace(/^(\d*)(?=[dD])/, (x) => 2 * (Number(x) || 1)); if (q?.k > 0) d = `${d}+${q.k}`; if (w.unarmed) te.add(w.id); return w.unarmed || d !== w.damageDice ? { ...w, damageDice: d, unarmed: false } : w; });
  b.weapons = mieta.length ? [...mieta] : [rng.next() < S.近接 ? { id: kari, name: '得物', skill: '得物', damageDice: S.近接武器, pierce: 0, range: 1, kind: 'melee', unarmed: false, addsDamageBonus: true } : { id: kari, name: '得物', skill: '得物', damageDice: S.射撃武器, pierce: 0, range: S.射程, kind: 'shot', unarmed: false, addsDamageBonus: false }];
  if (!te.has(sude)) b.weapons.push({ id: sude, name: 'こぶし', skill: 'こぶし', damageDice: '1d3', pierce: 0, range: 1, kind: 'melee', unarmed: true, addsDamageBonus: true });
  b.held = b.weapons.filter((w) => !w.unarmed && !te.has(w.id)).slice(0, 2).map((w, i) => ({ name: w.name, slot: i ? '左手' : '右手', hands: 1 }));
  const kuji = S.加算[Math.floor(rng.next() * S.加算.length)]; b.damageBonus = o.db ?? kuji; // 一度見たDBは、そのまま覚えておく
  b.martialDefense = 4;
  b.skills = { ...GINOU, 回避: wariai(S.回避, o.te.回避, rng) };
  // 何ラウンドも武器を振らない者は、武器が得手ではない
  const buki = mieta.length ? S.武器 : [Math.max(25, S.武器[0] - 7 * Math.max(0, state.round.number - 2)), S.武器[1]];
  for (const w of b.weapons) if (!w.unarmed && b.skills[w.skill] === undefined || mieta.includes(w)) b.skills[w.skill] = wariai(buki, o.te[w.skill], rng);
  if (o.sh) b.skills.盾 = wariai(S.盾, o.te.盾, rng);
  // 能力値: 体力と魔力の最大値が見えるので、そこから並の値を置く
  const hm = stat(state, a.id, 'hp.max', a.hp.max), mm = stat(state, a.id, 'mp.max', a.mp.max), con = Math.round(clamp(hm * 0.75, 7, 18));
  b.abilities = { str: 11, con, pow: Math.round(clamp(mm * 0.7, 7, 18)), dex: 11, app: 11, siz: con, int: 13, edu: 13 };
  b.san = { now: 60, max: 99 }; b.daily = {}; b.scenarioUsed = {}; b.senses = []; b.inventory = {}; b.engravings = 1;
  // 効き目: 付いた物は見える。装備の常時の効き目は、働いた所を見た物だけ残す
  b.effects = []; b.equipment = [];
  let n = 0;
  for (const e of a.effects) {
    if (!e.standing) { b.effects.push(naosu(a, e, b.weapons[0].id, mieta)); continue; }
    const act = (e.activated ?? []).filter((c) => o.act[c.name]), hatsu = o.eff[e.name] && e.triggers?.length;
    if (!act.length && !hatsu) continue;
    const name = hatsu ? e.name : act[0].name;
    b.effects.push({ id: e.id, name, kind: e.kind, sourceId: e.sourceId, attachedTo: e.attachedTo, duration: e.duration, standing: true, timestamp: e.timestamp, suspended: e.suspended, stacks: e.stacks, startedRound: e.startedRound, modifiers: [], replacements: [], triggers: hatsu ? e.triggers : [], ...tsukatta(e), ...(act.length ? { activated: act } : {}), ...(e.activatedUses ? { activatedUses: e.activatedUses } : {}) });
    b.equipment.push({ instanceId: `${a.id}:見えた品${++n}`, applied: true, effectIds: [e.id], item: { id: `mieta-${a.id}-${n}`, name } });
  }
  for (const q of a.equipment ?? []) {
    const tate = o.sh && q.item.shield, buki = mieta.some((w) => w.itemId === q.item.id); if (!tate && !buki && !o.it[q.item.id] && q.item.id !== 'cor-redivivum') continue; // 倒れても自分で戻る事は、勝ち負けの決まりに関わるので、初めから知っている
    const i = { id: q.item.id, name: q.item.name }; for (const k of ['category', 'part', 'hands']) if (q.item[k] !== undefined) i[k] = q.item[k]; if (tate) i.shield = q.item.shield;
    b.equipment.push({ instanceId: q.instanceId, applied: true, effectIds: [], item: i });
  }
  if (a.barriers.some((x) => x.itemInstanceId)) b.barriers = a.barriers.map((x) => { if (!x.itemInstanceId) return x; const y = { ...x }; delete y.itemInstanceId; return y; });   // 品の名前が入る。品ごと消すと障壁も消えるので、繋がりだけ外す
  if (a.weaponHits) { b.weaponHits = {}; for (const w of mieta) if (a.weaponHits[w.id]) b.weaponHits[w.id] = a.weaponHits[w.id]; }
  // 回数の記録は、見えた物の分だけ
  if (a.spellUses) { b.spellUses = {}; for (const k in a.spellUses) if (!state.spells[k] || o.sp[k]) b.spellUses[k] = a.spellUses[k]; }
  b.usage = { ...a.usage, spellsCast: a.usage.spellsCast.filter((id) => o.sp[id]) }; delete b.usage.castModUsed;
  if (b.usage.onHitUsed) b.usage.onHitUsed = b.usage.onHitUsed.filter((id) => mieta.some((w) => w.id === id));
  if (a.casting?.intent?.secret) b.casting = null;
  // 呪文: 見えた物と、ありそうな物
  // 補助ばかり使っている者は、攻撃の呪文を隠している見込みが薄い
  // 味方が倒れたのに戦いが続いているなら、起こす手がある事は見れば分かる
  const taore = Object.values(state.actors).some((x) => x.side === a.side && x !== a && x.incapacitated && !x.dead), shitta = (a.spells ?? []).filter((id) => o.sp[id] || taore && raises(state.spells[id])), nuki = new Set(shitta), ko = mieta.length || shitta.some((id) => kougeki(state.spells[id])) ? 1 : 1 / (1 + 0.3 * shitta.length + 0.6 * Math.max(0, state.round.number - 1)), hiki = hiku(rng, Math.max(SOUBA.札の下限, SOUBA.札 - shitta.length), nuki, ko);
  b.spells = [...shitta, ...hiki.map((d) => d.id)]; for (const d of hiki) if (!mashi.has(d.id)) mashi.set(d.id, d);
  const st = {}; for (const id of shitta) if (a.spellStates?.[id]) st[id] = a.spellStates[id]; b.spellStates = st;
  return b;
}

/** 規則が抱える持ち主の写しと同じ形を、組み直した姿から作る */
function sugata(b, v) { const o = { name: b.name, abilities: b.abilities, skills: b.skills, weapons: b.weapons, armor: b.armor, damageBonus: b.damageBonus, hpMax: b.hp.max, size: b.size, spells: b.spells }, r = {}; for (const k in v) if (o[k] !== undefined) r[k] = o[k]; return r; }

/** 付いた効き目に残る、見えない武器や品のidと名前を落とす */
function naosu(a, e, kari, mieta) {
  const w = e.weaponEnhance?.weaponId, v = e.via?.weaponId, q = e.enchantedItem?.instanceId, shiru = (id) => !id || id === '*' || mieta.some((x) => x.id === id) || id === `${a.id}:素手:こぶし`;
  if (e.note === undefined && shiru(w) && (shiru(v) || e.sourceId !== a.id) && !q) return e;
  const c = { ...e }; delete c.note;
  if (!shiru(w)) c.weaponEnhance = { ...e.weaponEnhance, weaponId: kari };
  if (!shiru(v) && e.sourceId === a.id) c.via = { ...e.via, weaponId: kari, skill: '得物' };
  if (q) { const it = a.equipment?.find((x) => x.instanceId === q); if (!it || !mieta.some((x) => x.itemId === it.item.id)) c.enchantedItem = { ...e.enchantedItem, instanceId: `${a.id}:見えない品`, ...(e.enchantedItem.name ? { name: '見えない品' } : {}) }; }
  return c;
}

/** 隠れている者の位置。最後に見た所の近くの、空いたマスに置く */
function kakure(state, a, o, rng) {
  const p = o.pos ?? { x: Math.floor(state.board.cols / 2), y: Math.floor(state.board.rows / 2) }, no = new Set(state.board.blocked), c = [];
  for (const id in state.actors) { const x = state.actors[id]; if (x !== a && x.onField && !x.hidden) no.add(`${x.pos.x},${x.pos.y}`); }
  for (let r = 0; r <= 4; r++) for (let x = p.x - r; x <= p.x + r; x++) for (let y = p.y - r; y <= p.y + r; y++) if (Math.max(Math.abs(x - p.x), Math.abs(y - p.y)) === r && x >= 0 && y >= 0 && x < state.board.cols && y < state.board.rows && !no.has(`${x},${y}`)) c.push({ x, y });
  const q = c.length ? c[Math.floor(rng.next() ** 2 * c.length)] : { x: p.x, y: p.y };
  return { pos: q, hiddenAt: { ...q }, moveLog: [] };
}

/** 行動順は見えるが、速さの数は見えない。味方の数の間に収まる並の速さを置く */
function jun(state, foes, rng) {
  const out = new Map(); if (!foes.length) return out;
  const all = Object.values(state.actors).sort((x, y) => (M.flow?.compareTurnOrder ? M.flow.compareTurnOrder(state, x, y) : y.speed - x.speed));
  const known = all.map((a) => (foes.includes(a) ? null : a.speed)); let ue = null;
  for (let i = 0; i < all.length; i++) {
    if (known[i] !== null) { ue = known[i]; continue; }
    const shita = known.slice(i + 1).find((x) => x !== null) ?? 0, u = ue ?? Math.max(30, shita + 10), haba = u - shita;
    // 間の端は空ける。同じ数にすると、同点の決まりで順が入れ替わる
    ue = haba <= 0 ? u : clamp(Math.round(11 + 5 * (rng.next() + rng.next() - 1)), shita + haba * 0.05, u - haba * 0.05); out.set(all[i].id, ue);
  }
  return out;
}

/** 進行の記録に残る、速さの素の値と、応じられる手の一覧を直す */
function nagare(state, s, foes, hayasa, teki, mem) {
  if (!state.flow) return state.flow;
  const f = { ...state.flow, baseSpeed: { ...state.flow.baseSpeed } };
  for (const a of foes) {
    const b = s.actors[a.id], v = hayasa.get(a.id), d = stat(s, a.id, 'speed', 0);   // 付いている効き目の分を引いて、素の値にする
    b.speed = v; b.dex = v - d; b.abilities.dex = Math.round(clamp(v - d, 3, 18)); if (f.baseSpeed[a.id] !== undefined) f.baseSpeed[a.id] = v - d;
  }
  const pm = f.pendingMove;
  if (pm) {
    const ok = (id, sp) => !teki(state.actors[id]) || !sp || !!mem.of(id).sp[sp];
    f.pendingMove = { ...pm, ...(pm.reelOffers ? { reelOffers: pm.reelOffers.filter((r) => ok(r.casterId, r.spellId)) } : {}), ...(pm.offers ? { offers: pm.offers.map((r) => (r.spells && teki(state.actors[r.attackerId]) ? { ...r, spells: r.spells.filter((x) => ok(r.attackerId, x.spellId ?? x)) } : r)) } : {}) };
  }
  return f;
}

/** 秘匿された呪文。払ったMPは見えるので、それに近い攻撃の呪文に置き換え、考える側の1人が狙われている物として読む */
function himeru(state, s, side, teki, rng, mashi) {
  const waga = Object.values(state.actors).filter((a) => a.side === side && a.onField && !a.incapacitated);
  s.stack.items = state.stack.items.map((i) => {
    if (!i.secret || !teki(state.actors[i.ownerId])) return i;
    const pool = [...(TAKARA.行攻6 ?? []), ...(TAKARA.行攻5 ?? [])].filter((d) => !d.area && !d.modes && !d.xRange && d.target === '単体').sort((x, y) => Math.abs((x.mp || 0) - (i.paidMp ?? 3)) - Math.abs((y.mp || 0) - (i.paidMp ?? 3))).slice(0, 6), d = pool[Math.floor(rng.next() * pool.length)], t = waga[Math.floor(rng.next() * waga.length)];
    if (!d || !t) return i;
    mashi.set(d.id, d);
    return { id: i.id, seq: i.seq, kind: 'spell', ownerId: i.ownerId, targets: [t.id], spellId: d.id, part: i.part ?? 'body', timing: i.timing ?? 'normal', targetGenerations: { [t.id]: t.generation }, paidMp: i.paidMp, paidResist: i.paidResist, secret: true };
  });
}

/** 置かれた物が、考える側に見えるか(規則の見え方と同じ) */
function mieruOkimono(state, p, side, teki) {
  if (!teki(state.actors[p.ownerId])) return true;
  const waga = (l) => (l ?? []).some((id) => state.actors[id]?.side === side);
  if (p.hiddenFromHostile && !waga(p.revealedTo)) return false;
  return !(p.unseenByUnwitnessed && p.revealed !== true && !waga(p.witnesses));
}
