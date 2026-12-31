// 訓練場の裏。戦闘のまとめ役の口を包んで、標的・計測・減らない設定を同じ1手の中で済ませ、
// 画面が使う kunren(state / on / do)を出す。普通の対戦と普通の部屋では読み込まれない
import { load, url } from '../seki/mitsukeru.js';
import { ROOM, patchRecord, readRecord, until } from '../seki/heya.js';
import { susumu, overlay, myPcs, targets, leadOf, allDown, main, freshAction, freshLimits, freshResist, fullHp, fullMp } from './susumu.js';
import { hajimeru, kesu, miseru } from './keisoku.js';
import { findChecks } from './deme.js';
import { ugoki, isTarget, nextDecision, FUTSUU, powerOk } from './atama.js';
import { MAX, JUMON, NAGURI, nameOf, cellOf, COLS, ROWS } from './nimotsu.js';

/** 状態異常の名前の選択肢。規則に定義があり、手で付けられる物 */
const STATUSES = ['燃焼', '帯電', '毒', '出血', '鈍足', '拘束', '朦朧', '麻痺', '盲目', '沈黙', '恐怖', '気絶', '誤認', '錯誤', '渇き', '深き渇き', '熱波', '燻風', '黒砂', '深層黒砂', '時の砂', '逆視', '侵食', '呪印', '隠密'];
const LIMIT = 99999, TOOL = 'kpEdit';
const strip = (n) => String(n ?? '').replace(/[[\]]/g, '');
const clean = (v) => Math.round(Number(v));
const inRange = (v, lo, hi) => Number.isFinite(Number(v)) && clean(v) >= lo && clean(v) <= hi;

// ---- 初めの状態の置き場。直近の1部屋ぶんだけを上書きで持つ ----
const db = () => new Promise((ok, no) => { const q = indexedDB.open('nepheria-kunren', 1); q.onupgradeneeded = () => q.result.createObjectStore('start'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
async function keepStart(state) { const d = await db(); await new Promise((ok, no) => { const t = d.transaction('start', 'readwrite'); t.objectStore('start').put({ room: ROOM, state }, 'saigo'); t.oncomplete = ok; t.onerror = () => no(t.error); }); d.close(); }
async function readStart() { const d = await db(); const v = await new Promise((ok, no) => { const q = d.transaction('start').objectStore('start').get('saigo'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); d.close(); return v?.room === ROOM ? v.state : null; }

export async function tsunagu({ S, combat, piece, log }) {
  const m = (await load('rules')).rulesModules;
  const old = readRecord()?.kunren?.set ?? {};
  const set = { keep: { hp: false, mp: false, resist: false, cd: false, undying: true, ...old.keep }, dice: old.dice ?? 'normal', next: old.next ?? null, home: old.home ?? {}, barrier: old.barrier ?? {} };
  Object.assign(ugoki, old.ugoki ?? {});
  const K = { m, set, carry: {}, sites: null, onNext: () => remember() };
  const remember = () => { patchRecord({ kunren: { ...readRecord()?.kunren, set: { keep: set.keep, dice: set.dice, next: set.next, home: set.home, barrier: set.barrier, ugoki } } }); };

  // ---- まとめ役の口を包む ----
  // 計算は、この頁の中でする。別の働き手に出すと、ダイスを決める事も、続きを同じ1手に入れる事も出来ない
  combat.compute.enabled.set(false);
  combat.compute.runIntents = (state, intents) => {
    if (!K.sites) K.sites = findChecks((rng) => m.engine.resolve(state, { type: 'skillUse', actorId: leadOf(state), skill: '回避' }, { rng }));
    return susumu(K, state, intents);
  };
  // 取り消しの待ち(数秒)を置かない。間違えた時は「1手戻す」がある
  combat.declareRun = (_, intents, r) => combat.finishRun(intents, r, { note: 'skip' });
  const refresh = combat.refreshFromTable.bind(combat);
  combat.refreshFromTable = (st) => overlay(refresh(st));
  const persist = combat.persist.bind(combat);
  let parts = 0;
  combat.persist = (st, events, opt) => { if (st.inCombat) matchPieces(st); persist(st, events, opt); parts++; emit(); };

  /** 標的の駒を、状態に合わせる。外した標的は盤から下げ、1手戻して戻って来たら出す */
  function matchPieces(st) {
    for (const a of targets(st)) {
      const c = piece(a.id); if (!c) continue;
      if (c.location.name !== 'table') c.setLocation('table');
      if (Number(c.status.getValue('HP', 'max')) !== a.hp.max) c.status.setValue('HP', 'max', a.hp.max);
      if (c.name !== a.name) { c.name = a.name; c.update(); }
      known.add(a.id);
    }
    for (const id of known) if (!st.actors[id]) { const c = piece(id); if (c && c.location.name === 'table') c.setLocation('graveyard'); }
  }
  const known = new Set(Object.keys(ugoki));
  /** 標的の数字は全部見せる。盤と一覧のHPなども、普通の「全員に公開」と同じ道で開く */
  function showAll(c) { if (c && c.disclosureMode !== 'all') { c.disclosureMode = 'all'; c.update(); combat.alignPieceWithDisclosure(c); } }

  // ---- 画面に渡す形 ----
  const ears = new Set(); let doing = 0, ver = 0;
  const lists = { statuses: STATUSES, spells: JUMON.map(({ id, name }) => ({ id, name })) }, board = { cols: COLS, rows: ROWS };
  const round1 = (n) => Math.round(n * 10) / 10;
  const open = (st) => !!(st.pendingChoice || st.stack.window || st.stack.items.length || st.flow?.pendingMove);
  function view() {
    const st = combat.freshState(), base = { ver: ++ver, lists, board, keep: { ...set.keep }, dice: set.dice, next: set.next, note: K.note ?? '' };
    if (!st?.inCombat) return { ...base, round: 0, myTurn: false, busy: true, me: [], targets: [], canUndo: false, meter: miseru(hajimeru({}, '')) };
    const pcs = myPcs(st), lead = pcs[0], d = nextDecision(st), stat = (a, k, v) => m.effects.getStat(st, a.id, k, v);
    const statuses = (a) => a.effects.filter((e) => e.kind === 'status').map((e) => ({ name: strip(e.name), n: e.stacks ?? 1 }));
    const common = (a) => ({ id: a.id, name: a.name, hp: a.hp.now, hpMax: stat(a, 'hp.max', a.hp.max), resist: a.resist.current, resistMax: stat(a, 'resist.cap', a.resist.cap), statuses: statuses(a), x: a.pos.x, y: a.pos.y, down: !!(a.dead || a.incapacitated) });
    return {
      ...base, round: st.round.number, myTurn: d.kind === 'turn' && pcs.some((a) => a.id === d.actorId),
      busy: doing > 0 || (!allDown(st) && !pcs.some((a) => a.id === d.actorId)),
      me: pcs.map((a) => ({ ...common(a), mp: a.mp.now, mpMax: stat(a, 'mp.max', a.mp.max) })),
      targets: targets(st).sort((a, b) => (a.name < b.name ? -1 : 1)).map((a) => ({ ...common(a), phys: a.armor.physical, magic: a.armor.magic, barrier: a.barriers.reduce((t, b) => t + Math.max(0, b.remaining), 0), dist: lead ? round1(Math.hypot(a.pos.x - lead.pos.x, a.pos.y - lead.pos.y)) : 0, act: ugoki[a.id]?.act ?? 'still', actOpt: { ...FUTSUU[ugoki[a.id]?.act], ...ugoki[a.id]?.opt } })),
      canUndo: !!lastMine(st), meter: miseru(st.kunren ?? hajimeru(st, lead?.id)),
    };
  }
  const kunren = {
    state: null,
    on(fn) { ears.add(fn); return () => ears.delete(fn); },
    do: async (name, args = {}) => {
      const f = Object.hasOwn(tools, name) ? tools[name] : null; if (!f) return { ok: false, reason: 'その道具はありません。' };
      if (doing) return { ok: false, reason: '前の操作が終わるのを待っています。' };
      doing++; emit();
      try { const why = await f(args ?? {}); return why ? { ok: false, reason: why } : { ok: true }; }
      catch (e) { log('訓練の道具', name, String(e?.stack ?? e).slice(0, 300)); console.error('[訓練場]', e); return { ok: false, reason: 'うまくいきませんでした。もう一度押してください。' }; }
      finally { doing--; emit(); }
    },
  };
  function emit() { kunren.state = view(); for (const f of ears) try { f(kunren.state); } catch (e) { console.error(e); } }

  // ---- 道具 ----
  /** 自分のした手のうち、いちばん新しい物。標的や召喚物だけが動いた分は飛ばす */
  function lastMine(st) {
    if (!combat.history.hasBattle) combat.loadRewind();
    const me = new Set(myPcs(st).map((a) => a.id));
    return [...combat.history.list()].reverse().find((h) => h.kind === TOOL || me.has(h.actorId) || h.label === '途中参加');
  }
  /** まとめ役の列に並ぶ。列は中の失敗を飲み込むので、ここで受け取って画面に知らせる */
  async function queue(fn) { let bad = null; await combat.enqueue(async () => { try { return await fn(); } catch (e) { bad = e; } }); if (bad) throw bad; }
  /** 状態を書き換えて、1手として残す。fn が文を返したら、何もせずにその文を返す */
  async function edit(label, fn, { silent = false } = {}) {
    let why = null;
    await queue(() => {
      const cur = combat.freshState(); if (!cur?.inCombat) { why = '準備が終わるのを待っています。'; return; }
      const st = combat.refreshFromTable(structuredClone(cur)); st.kunren ??= hajimeru(st, leadOf(st));
      why = fn(st) ?? null; if (why) return;
      const r = susumu(K, st, []);
      combat.persist(r.newState, r.events, { history: silent ? { kind: 'silent', why: label } : { kind: 'record', label, entryKind: TOOL, actorId: leadOf(st) }, note: 'skip', skipWalk: true });
    });
    return why;
  }
  const who = (st, id) => { const a = st.actors[id]; return a && main(a) && (isTarget(st, id) || a.isPc) ? a : null; };
  const NONE = 'その駒が見つかりません。', OPEN = '今の行動が終わってから変えてください。';
  const taken = (st, x, y, id) => Object.values(st.actors).some((a) => a.id !== id && a.onField !== false && a.pos.x === x && a.pos.y === y) || (st.board.blocked ?? []).includes(`${x},${y}`);
  const inside = (st, x, y) => x >= 0 && y >= 0 && x < st.board.cols && y < st.board.rows;
  const barrierOf = (a, n) => (n > 0 ? [{ id: `${a.id}:barrier`, name: '障壁', remaining: n, covers: 'both', sourceId: a.id }] : []);

  const tools = {
    refill({ who: w = 'me', what = 'all' }) {
      if (!['all', 'hp', 'mp', 'resist', 'action', 'cd'].includes(what)) return '戻す物を選んでください。';
      return edit('元に戻した', (st) => {
        for (const a of [...(w === 'targets' ? [] : myPcs(st)), ...(w === 'me' ? [] : targets(st))]) {
          const on = (k) => what === 'all' || what === k;
          if (on('hp')) { fullHp(K, st, a); if (isTarget(st, a.id)) a.barriers = barrierOf(a, set.barrier[a.id] ?? 0); }
          if (on('mp')) fullMp(K, st, a); if (on('resist')) freshResist(a); if (on('action')) freshAction(a, st); if (on('cd')) freshLimits(a);
        }
      });
    },
    async keep(v) { for (const k of Object.keys(set.keep)) if (typeof v[k] === 'boolean') set.keep[k] = v[k]; remember(); return edit('減らない設定', () => null, { silent: true }); },
    async target({ id, act, actOpt, ...v }) {
      const st = combat.freshState(); if (!st || !isTarget(st, id)) return NONE;
      const num = { hpMax: [1, LIMIT, 'HP'], phys: [0, 999, '物理装甲'], magic: [0, 999, '魔術装甲'], barrier: [0, LIMIT, '障壁'] };
      for (const [k, [lo, hi, name]] of Object.entries(num)) if (v[k] !== undefined && !inRange(v[k], lo, hi)) return `${name}は${lo}から${hi}までの数にしてください。`;
      if (act !== undefined && !['still', 'dodge', 'punch', 'cast'].includes(act)) return 'その動きはありません。';
      if (actOpt?.rate !== undefined && !inRange(actOpt.rate, 1, 100)) return '成功値は1から100までの数にしてください。';
      if (actOpt?.power !== undefined && !powerOk(actOpt.power)) return '威力は 8 や 2d6+1 の形で書いてください。';
      if (actOpt?.spellId !== undefined && !JUMON.some((j) => j.id === actOpt.spellId)) return 'その呪文はありません。';
      if (act !== undefined || actOpt) {
        const u = (ugoki[id] ??= { act: 'still', opt: {} }), next = act ?? u.act; if (next !== u.act) u.opt = {}; u.act = next;
        for (const k of Object.keys(FUTSUU[next] ?? {})) if (actOpt?.[k] !== undefined) u.opt[k] = k === 'rate' ? clean(actOpt[k]) : String(actOpt[k]);
      }
      if (v.barrier !== undefined) set.barrier[id] = clean(v.barrier); remember();
      const numbers = Object.keys(num).some((k) => v[k] !== undefined);
      return edit('標的を変えた', (s) => {
        const a = s.actors[id];
        if (v.hpMax !== undefined) { a.hp.max = clean(v.hpMax); fullHp(K, s, a); }
        if (v.phys !== undefined) a.armor.physical = clean(v.phys); if (v.magic !== undefined) a.armor.magic = clean(v.magic);
        if (v.barrier !== undefined) a.barriers = barrierOf(a, clean(v.barrier));
      }, { silent: !numbers });
    },
    async addTarget() {
      const st = combat.freshState(), now = targets(st); if (!now.length) return NONE; if (now.length >= MAX) return `標的は${MAX}体までです。`; if (open(st)) return OPEN;
      const spare = [...known].find((id) => !st.actors[id] && piece(id)), c = spare ? piece(spare) : piece(now[0].id).clone();
      const used = new Set(now.map((a) => a.name)), i = [0, 1, 2, 3].find((k) => !used.has(nameOf(k, 2))) ?? now.length;
      const first = now.find((a) => a.name === nameOf(0, 1)); // 1体だけの時は番号が無い。2体目が来たら1番を付ける
      const at = freeCell(st, Array.from({ length: MAX }, (_, k) => cellOf(k)), now[0].pos), grid = combat.tabletop.currentTable.gridSize || 50;
      c.name = first ? nameOf(1, 2) : nameOf(i, 2); c.status.setValue('HP', 'max', now[0].hp.max); c.status.setValue('HP', 'now', now[0].hp.max);
      for (const [k, v] of [['物理装甲', now[0].armor.physical], ['魔術装甲', now[0].armor.magic], ['障壁', 0]]) { const e = c.detailDataElement?.getFirstElementByName(k); if (e) { e.value = v; e.update(); } }
      const r = c.detailDataElement?.getFirstElementByName('術式抵抗'); if (r) { r.currentValue = '0'; r.update(); }
      c.setLocation('table'); c.location.x = at.x * grid; c.location.y = at.y * grid; c.update(); known.add(c.identifier); delete ugoki[c.identifier]; ugoki[c.identifier] = { act: 'still', opt: {} }; set.barrier[c.identifier] = 0; set.home[c.identifier] = at; remember();
      if (first) await edit('標的の名前', (s) => { s.actors[first.id].name = nameOf(0, 2); }, { silent: true });
      const why = await combat.addReinforcement(c.identifier, true, 'foe'); if (why) c.setLocation('graveyard'); else { showAll(c); emit(); }
      return why;
    },
    async removeTarget({ id }) {
      const st = combat.freshState(); if (!st || !isTarget(st, id)) return NONE; if (targets(st).length < 2) return '標的は1体は残します。';
      return edit('標的を減らした', (s) => { if (open(s)) return OPEN; takeOut(s, id); });
    },
    move({ id, x, y, dist }) {
      return edit('駒を動かした', (st) => {
        const a = who(st, id); if (!a) return NONE; if (open(st)) return OPEN;
        let to = { x: clean(x), y: clean(y) };
        if (dist !== undefined) {
          const from = isTarget(st, id) ? st.actors[leadOf(st)] : targets(st)[0]; if (!from) return NONE; if (!inRange(dist, 1, 27)) return '距離は1から27までの数にしてください。';
          to = byDistance(st, a, from, Number(dist)); if (!to) return 'その距離に空いているマスがありません。';
        }
        if (!Number.isFinite(to.x) || !Number.isFinite(to.y) || !inside(st, to.x, to.y)) return '盤の外には動かせません。';
        if (taken(st, to.x, to.y, id)) return 'そのマスには、ほかの駒がいます。';
        a.pos = { ...a.pos, ...to }; set.home[id] = to; remember();
      });
    },
    status({ id, name, n = 1 }) {
      return edit('状態異常を変えた', (st) => {
        const a = who(st, id); if (!a) return NONE; const nm = strip(name).trim(); if (!nm) return '状態異常を選んでください。';
        const had = a.effects.some((e) => e.kind === 'status' && strip(e.name) === nm) || (nm === '隠密' && a.hidden);
        if (had) { const r = m.kpStatus.kpRemoveStatus(st, id, nm, []); if (!r.ok) return r.reason + '。'; } else if (!(clean(n) > 0)) return null;
        if (!(clean(n) > 0)) return null;
        const by = isTarget(st, id) ? leadOf(st) : targets(st)[0]?.id, r = m.kpStatus.kpGiveStatus(st, { actorId: id, name: nm, value: clean(n), rounds: null, sourceId: by ?? null }, { rng: { die: (k) => 1 + Math.floor(Math.random() * k) } }, []);
        return r.ok ? null : r.reason + '。';
      });
    },
    async dice({ mode }) { if (!['normal', 'avg', 'max', 'min'].includes(mode)) return '出目を選んでください。'; set.dice = mode; K.carry = {}; remember(); },
    async next({ result }) { if (![null, 'success', 'fail', 'critical', 'fumble'].includes(result ?? null)) return '結果を選んでください。'; if (result && !K.sites) return '判定の結果を決められない端末です。'; set.next = result ?? null; remember(); },
    async undo() { const h = lastMine(combat.freshState()); if (!h) return '戻せる手がありません。'; return combat.rewindTo(h.id); },
    async endTurn() {
      let why = null;
      await queue(async () => {
        const cur = combat.freshState(), d = nextDecision(cur); if (allDown(cur)) { why = '倒れています。HPを戻してください。'; return; }
        if (d.kind !== 'turn' || !myPcs(cur).some((a) => a.id === d.actorId)) { why = open(cur) ? OPEN : '自分の番ではありません。'; return; }
        // 進行役が、この口を後から非同期の物で包む事がある
        const it = [{ type: 'endTurn', actorId: d.actorId }], r = await combat.compute.runIntents(combat.refreshFromTable(structuredClone(cur)), it, {});
        if (r.rejections.length) { why = r.rejections[0].reason; return; }
        combat.finishRun(it, r, { note: 'skip' });
      });
      return why;
    },
    clearMeter: () => edit('記録を消した', (st) => { st.kunren = kesu(st.kunren, st, leadOf(st)); }),
    /** 初めの状態に戻す。標的の数・HP・装甲・障壁と、板で決めた立ち位置はそのまま残す */
    async restart() {
      const s0 = structuredClone(start0 ?? (await readStart())); if (!s0) return '初めの状態が見つかりません。始める画面から開き直してください。';
      let why = null;
      await queue(() => {
        const cur = combat.freshState(); if (!cur?.inCombat) { why = '準備が終わるのを待っています。'; return; }
        for (const a of targets(s0)) if (!cur.actors[a.id]) takeOut(s0, a.id);
        for (const a of targets(cur)) {
          if (!s0.actors[a.id]) { const b = (s0.actors[a.id] = structuredClone(a)); b.effects = b.effects.filter((e) => e.duration?.type === 'permanent' && e.kind !== 'status'); freshAction(b); s0.round.order.push(a.id); }
          const b = s0.actors[a.id]; b.name = a.name; b.hp = { now: a.hp.max, max: a.hp.max }; b.dead = b.incapacitated = false; b.armor = structuredClone(a.armor); b.barriers = barrierOf(b, set.barrier[a.id] ?? 0); freshResist(b);
        }
        for (const a of Object.values(s0.actors)) { const h = set.home[a.id]; if (h && !taken(s0, h.x, h.y, a.id)) a.pos = { ...a.pos, ...h }; }
        // 状態に付く連番が前の物と重なると、記録の並びが崩れるので、進んだ方に合わせる
        s0.counter = Math.max(s0.counter, cur.counter); s0.clock = Math.max(s0.clock, cur.clock); s0.log = cur.log; s0.stackHistory = cur.stackHistory; s0.historySeq = cur.historySeq;
        s0.kunren = hajimeru(s0, leadOf(s0)); K.carry = {};
        combat.repeats.clear(); combat.ledger.closeAllOpen(Date.now()); combat.history.beginBattle('b' + Date.now());
        return combat.restoreTo(s0, 0, 'skip');
      });
      return why;
    },
  };
  function takeOut(s, id) {
    const o = s.round.order, at = o.indexOf(id), now = o[s.round.activeIndex]; delete s.actors[id];
    if (at >= 0) o.splice(at, 1); s.round.done = s.round.done.filter((x) => x !== id); if (now && now !== id) s.round.activeIndex = o.indexOf(now); else s.round.activeIndex = Math.min(s.round.activeIndex, o.length - 1);
  }
  function freeCell(st, list, near) {
    for (const c of list) if (inside(st, c.x, c.y) && !taken(st, c.x, c.y)) return c;
    let best = null; for (let y = 0; y < st.board.rows; y++) for (let x = 0; x < st.board.cols; x++) { const d = Math.hypot(x - near.x, y - near.y); if (!taken(st, x, y) && (!best || d < best.d)) best = { x, y, d }; }
    return { x: best.x, y: best.y };
  }
  /** 相手から見た向きを変えずに、選んだ距離にいちばん近いマス */
  function byDistance(st, a, from, dist) {
    const dx = a.pos.x - from.pos.x, dy = a.pos.y - from.pos.y, l = Math.hypot(dx, dy) || 1, want = { x: from.pos.x + (dx / l) * dist, y: from.pos.y + (dy / l) * dist }; let best = null;
    for (let y = 0; y < st.board.rows; y++) for (let x = 0; x < st.board.cols; x++) { if (taken(st, x, y, a.id)) continue; const off = Math.abs(Math.hypot(x - from.pos.x, y - from.pos.y) - dist); if (off > 0.5) continue; const s = off * 4 + Math.hypot(x - want.x, y - want.y); if (!best || s < best.s) best = { x, y, s }; }
    return best && { x: best.x, y: best.y };
  }

  let start0 = null;
  return {
    /** 戦闘が始まった直後か、続きから開いた時に呼ぶ */
    async hajimaru() {
      await until(() => combat.freshState()?.inCombat, 10000);
      start0 = await readStart().catch(() => null);
      const st = combat.freshState();
      if (!start0) { start0 = structuredClone(st); await keepStart(start0).catch((e) => log('初めの状態を残せない', String(e))); }
      for (const a of targets(st)) { known.add(a.id); showAll(piece(a.id)); }
      emit(); S.kunren = kunren;
    },
    /** 遊ぶ人が全員倒れている間は、標的の番も進めない */
    tomaru: (st) => allDown(st),
  };
}
