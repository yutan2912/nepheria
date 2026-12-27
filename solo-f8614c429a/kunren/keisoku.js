// 訓練場の計測。規則の出来事だけから数える。画面にも本体にも触らないので、Node でも同じに動く。
//
// 数え方
//   ダメージ  装甲と障壁を引いた後の、HPへ入ったはずの点。標的のHPが0でも数える(超えた分は over にも足す)。
//   1ターン   自分の手番の始まりから、次の自分の手番の始まりまで。割り込みや相手の番、ラウンドの終わりに入った分も入る。
//             まだ何もしていない今のターンは、ターン数と平均に入れない。
//   行        使った呪文・武器・技に付ける。呪文や技が起こした攻撃と、分かれて解決する発も、元の呪文や技に付ける。
//             状態異常([帯電][燃焼]など)、付いた効果の誘発、置いた物、予約された効果、召喚物が入れた分は「あとから」(after)の行にする。
//             元の呪文が分かる物は、その呪文の行の later にも足す(total には入れない)。
const TICK = { 燃焼: '炎上', 毒: '侵蝕', 熱波: null, 燻風: null };  // ラウンドの終わりに入る状態異常と、ダメージの属性
const strip = (n) => String(n ?? '').replace(/[[\]]/g, '').replace(/[(（]\d+[)）]$/, '').trim();
const isSummon = (a) => !!(a?.summoner || a?.summonerId || a?.summonKind || a?.placedBy);

export const atarashii = () => ({ open: 0, used: false, pre: false, total: 0, perTurn: [], best: null, phys: 0, magic: 0, later: 0, over: 0, armor: 0, barrier: 0, taken: 0, healed: 0, mp: 0, rows: [], items: {}, made: {}, frame: null });

/** 自分の番の途中から数え始める時。今のターンを1つ目にする */
export function hajimeru(state, lead) { const m = atarashii(); if (state.round?.phase === 'turns' && state.round.order[state.round.activeIndex] === lead) openTurn(m); return m; }
/** 記録を消す。解決の途中の物の結び付きだけは残す */
export function kesu(m, state, lead) { return { ...hajimeru(state, lead), items: m?.items ?? {}, made: m?.made ?? {} }; }
function openTurn(m) { m.open++; m.perTurn.push(0); m.used = false; m.pre = false; }
function touch(m) { if (!m.open) { openTurn(m); m.pre = true; } m.used = true; }

function row(m, key, name, kind, by) {
  let r = m.rows.find((x) => x.key === key);
  if (!r) m.rows.push((r = { key, name, kind, uses: 0, hits: 0, total: 0, max: 0, best: 0, mp: 0, later: 0, now: 0, ...(by ? { by } : {}) }));
  return r;
}
const spellRow = (m, s, id) => { const n = s.spells?.[id]?.name; return row(m, 'spell:' + id, n ? `《${n.replace(/[《》]/g, '')}》` : '呪文', 'spell'); };

/** m を書き換えて返す。before → events → after は、規則を1回進めた分。lead は手番を数える駒 */
export function kazoeru(m, before, events, after, lead) {
  const act = (id) => after.actors[id] ?? before.actors[id];
  const mine = (id) => act(id)?.side === 'pc', foe = (id) => act(id)?.side === 'foe';
  // 積まれてすぐ解決した物は、前の状態にも後の状態にも居ない。出来事に書いてある事から組み立てる
  const hint = {}, dues = []; let started = null;
  const item = (id) => after.stack.items.find((x) => x.id === id) ?? before.stack.items.find((x) => x.id === id) ?? hint[id];
  const effect = (id) => { const k = String(id).replace(/#\d+$/, ''); for (const s of [before, after]) for (const a of Object.values(s.actors)) { const e = a.effects.find((x) => x.id === k); if (e) return e; } return null; };
  const placed = (id) => [...(before.placed ?? []), ...(after.placed ?? [])].find((x) => x.id === id);
  const spellName = (id) => after.spells?.[id]?.name ?? before.spells?.[id]?.name;
  const ticks = {};   // 同じ区切りで続けて入る状態異常の分
  let burst = null, casting = null, cost = null;

  /** 積まれた物が、どの行の物か。{ key, from } from は元の呪文や技の行 */
  const trace = (id) => {
    if (m.items[id]) return m.items[id];
    const it = item(id); if (!it) return null;
    const from = m.frame && m.items[m.frame]?.root ? m.items[m.frame] : null; let o = null;
    const owner = act(it.ownerId);
    if (isSummon(owner)) { const made = m.made[it.ownerId]; const r = row(m, 'after:召喚:' + owner.name, owner.name, 'after', made?.name); o = { key: r.key, from: made?.key ?? null, root: false, child: false }; }
    else if (it.kind === 'spell') { const r = spellRow(m, after.spells?.[it.spellId] ? after : before, it.spellId); o = { key: r.key, from: null, root: true, child: false }; }
    else if (it.kind === 'attack') {
      if (from && it.attack.notNormal) o = { ...from, child: true };
      else { const n = owner?.weapons.find((x) => x.id === it.attack.weaponId)?.name ?? it.attack.name ?? it.attack.skill ?? '武器'; const r = row(m, 'weapon:' + n, n, 'weapon'); o = { key: r.key, from: null, root: true, child: false }; }
    } else if (it.kind === 'activated') {
      if (from) o = { ...from, child: true };
      else if (it.reaction) return null;
      else { const n = String(it.sourceName ?? '技'); const r = row(m, 'act:' + n, n, 'act'); o = { key: r.key, from: null, root: true, child: false }; }
    } else {
      // 誘発と予約。持ち主に付いている効果か、置いた物から名前を取る
      const field = String(it.effectId ?? '').startsWith('field:') ? placed(String(it.effectId).slice(6).replace(/#\d+$/, '')) : null, e = field ? null : effect(it.effectId ?? ''), due = field || e ? null : [...(before.scheduled ?? []), ...(after.scheduled ?? [])].find((x) => x.id === String(it.effectId).replace(/#\d+$/, ''));
      const n = strip(field?.name ?? it.effectName ?? e?.name ?? due?.sourceName ?? it.sourceName ?? 'あとからの効果').replace(/[《》]/g, '');
      const sid = field?.spellId ?? e?.sourceSpellId ?? it.spellId ?? due?.spellId ?? Object.values(after.spells ?? {}).find((x) => x.name === n)?.id, by = sid ? spellName(sid) : null;
      const r = row(m, 'after:' + n, n, 'after', by ? `《${by}》` : undefined);
      o = { key: r.key, from: sid ? 'spell:' + sid : from?.key ?? null, root: false, child: false };
    }
    return (m.items[id] = o);
  };
  const find = (k) => m.rows.find((r) => r.key === k);

  function damage(e, i) {
    const n = e.over !== undefined ? e.toHp : e.hp > 0 ? e.toHp : Math.max(e.toHp, e.afterReduction - e.toBarrier);
    if (!foe(e.targetId)) { if (mine(e.targetId) && !isSummon(act(e.targetId))) m.taken += n; return; }
    if (foe(e.sourceId) && e.sourceId !== e.targetId) return;
    // どの行か
    let r = null, from = null, later = false;
    const st = /^status:(.+)$/.exec(String(e.cause ?? ''))?.[1];
    if (burst === e.targetId && e.sub?.includes('感電')) { r = row(m, 'after:帯電', '帯電', 'after'); later = true; }
    else if (st) { r = row(m, 'after:' + st, st, 'after'); later = true; }
    else if (m.frame && m.items[m.frame]) { const o = m.items[m.frame]; r = find(o.key); from = o.from; later = r?.kind === 'after'; if (r?.kind === 'spell' || r?.kind === 'act') { if (!o.child || !events.slice(0, i).some((x) => x.type === 'attack.hit' && x.attackId === m.frame)) r.hits++; } else if (later) r.hits++; }
    if (!r) {
      const list = (ticks[e.targetId] ??= (before.actors[e.targetId]?.effects ?? []).filter((x) => x.dotDamage || strip(x.name) in TICK).map((x) => ({ name: strip(x.name), sub: x.dotDamage ? x.dotDamage.sub ?? [] : [TICK[strip(x.name)]].filter(Boolean), spell: x.sourceSpellId })));
      const k = list.findIndex((x) => x.sub.every((q) => e.sub?.includes(q)) && (x.sub.length > 0 || !(e.sub?.length > 0))), t = k < 0 ? null : list.splice(k, 1)[0];
      r = row(m, 'after:' + (t?.name ?? 'そのほか'), t?.name ?? 'そのほか', 'after'); from = t?.spell ? 'spell:' + t.spell : null; later = true;
    }
    if (later && !(m.frame && m.items[m.frame] && find(m.items[m.frame].key) === r)) r.hits++;
    touch(m);
    m.total += n; m.perTurn[m.open - 1] += n; if (e.main === 'physical') m.phys += n; else m.magic += n;
    m.armor += Math.max(0, e.amount - e.afterReduction); m.barrier += e.toBarrier; m.over += e.over ?? Math.max(0, n - e.toHp);
    r.total += n; r.max = Math.max(r.max, n); r.now = r.kind === 'after' ? n : r.now + n; r.best = Math.max(r.best, r.now);
    if (later) { m.later += n; const f = from && find(from); if (f && f !== r) f.later += n; }
    if (!m.best || n > m.best.n) m.best = { n, by: r.name };
  }
  /** ダメージではなく、HPを直接失わせる効果(《比翼》など)。装甲も属性も無いので、物理と魔術には入れない */
  function lose(e) {
    const n = -e.amount, o = m.frame && m.items[m.frame], r = (o && find(o.key)) || row(m, 'after:そのほか', 'そのほか', 'after'), later = r.kind === 'after', f = later && o?.from && find(o.from);
    touch(m); m.total += n; m.perTurn[m.open - 1] += n; m.lost = (m.lost ?? 0) + n; m.over += e.over ?? Math.max(0, n + (e.changed ?? -n));
    r.hits++; r.total += n; r.max = Math.max(r.max, n); r.now = later ? n : r.now + n; r.best = Math.max(r.best, r.now);
    if (later) { m.later += n; if (f && f !== r) f.later += n; }
    if (!m.best || n > m.best.n) m.best = { n, by: r.name };
  }
  const use = (o, mp = 0, again = false) => { const r = o && find(o.key); touch(m); if (!r) return; if (!again) r.uses++; r.now = 0; r.mp += mp; m.mp += mp; };

  events.forEach((e, i) => {
    if (e.type !== 'damage' && e.type !== 'barrier.broken') { if (e.type === 'effect.removed' && strip(e.name) === '帯電' && e.reason === 'consumed') { burst = e.attachedTo; return; } }
    switch (e.type) {
      case 'turn.start': if (e.actorId === lead) { if (m.pre) { m.pre = false; m.used = true; } else openTurn(m); } m.frame = null; break;
      case 'turn.end': case 'round.start': case 'round.end': m.frame = null; break;
      case 'stack.push': {
        if (!item(e.id)) {
          if (e.kind === 'spell') { const sid = before.actors[e.ownerId]?.casting?.spellId; if (sid) hint[e.id] = { kind: 'spell', ownerId: e.ownerId, spellId: sid }; }
          else if (e.kind === 'activated' && started?.by === e.ownerId) hint[e.id] = { kind: 'activated', ownerId: e.ownerId, sourceName: started.name };
          else if (e.kind === 'scheduled') hint[e.id] = { kind: 'scheduled', ownerId: e.ownerId, sourceName: dues.shift()?.sourceName };
        }
        if (e.kind === 'activated') started = null;
        trace(e.id); break;
      }
      case 'stack.resolve': trace(e.id); m.frame = e.id; break;
      case 'trigger.fired': if (m.frame && !m.items[m.frame]) { const id = m.frame; hint[id] ??= { kind: 'trigger', ownerId: e.holderId, effectId: e.effectId }; m.frame = null; trace(id); m.frame = id; } break;
      case 'scheduled.due': { const x = (before.scheduled ?? []).find((q) => q.id === e.id); if (x) dues.push(x); break; }
      // MPは、唱えた出来事の前か後に出る。先に出た時は取っておく
      case 'spell.cost': if (mine(e.casterId)) { if (casting && casting.by === e.casterId) { const r = find(casting.key); if (r) { r.mp += e.mp; m.mp += e.mp; } casting = null; } else cost = { by: e.casterId, mp: e.mp, done: e.completion === true }; } break;
      case 'spell.cast': case 'cast.begin': {
        if (e.itemId && e.spellId) hint[e.itemId] = { kind: 'spell', ownerId: e.casterId, spellId: e.spellId };
        if (!mine(e.casterId)) break; const o = e.itemId ? trace(e.itemId) ?? (e.spellId ? { key: spellRow(m, after, e.spellId).key } : null) : e.spellId ? { key: spellRow(m, after, e.spellId).key } : null;
        const paid = cost?.by === e.casterId ? cost.mp : null, done = paid !== null && cost.done; cost = null; use(o, paid ?? 0, done); // 唱え始めた時に数えた物は、唱え終えた時にもう数えない
        casting = paid === null && o ? { by: e.casterId, key: o.key } : null; break;
      }
      case 'attack.declared': hint[e.attackId] = { kind: 'attack', ownerId: e.attackerId, attack: { name: e.weaponName, notNormal: !!(m.frame && m.items[m.frame]?.root) } }; if (mine(e.attackerId)) { const o = trace(e.attackId); if (!o?.child) use(o); } break;
      case 'attack.hit': if (mine(e.attackerId) && foe(e.targetId)) { const r = find(trace(e.attackId)?.key); if (r && r.kind !== 'after') r.hits++; } break;
      case 'activated': started = { by: e.actorId, name: e.name }; if (mine(e.actorId)) { const r = row(m, 'act:' + e.name, String(e.name), 'act'), mp = Math.max(0, (before.actors[e.actorId]?.mp.now ?? 0) - (after.actors[e.actorId]?.mp.now ?? 0)); use({ key: r.key }, mp); } break;
      case 'summon.placed': if (mine(e.summonerId)) { const o = m.items[m.frame], r = o && find(o.key); if (r) m.made[e.actorId] = { key: r.key, name: r.name }; } break;
      case 'actors.placed': if (mine(e.ownerId)) { const o = m.items[m.frame], r = o && find(o.key); if (r) for (const p of e.pieces ?? []) m.made[p.id] = { key: r.key, name: r.name }; } break;
      case 'heal.apply': if (mine(e.target)) m.healed += Math.max(0, e.amount); break;
      case 'hp.apply': if (e.amount < 0 && foe(e.target)) lose(e); else if (e.amount > 0 && mine(e.target)) m.healed += e.amount; break;
      case 'damage': damage(e, i); burst = null; break;
    }
  });
  // もう積まれていない物の覚えは捨てる(今解決している物だけは、続きの出来事のために残す)
  // 積まれた物も選択も残っていなければ、その手は終わり。残しておくと、次の攻撃を前の攻撃の続きと数えてしまう
  if (!after.stack.items.length && !after.pendingChoice) m.frame = null;
  const live = new Set(after.stack.items.map((x) => x.id)); for (const id of Object.keys(m.items)) if (!live.has(id) && id !== m.frame) delete m.items[id];
  return m;
}

/** 画面に渡す形 */
export function miseru(m) {
  const turns = Math.max(0, m.open - (m.used ? 0 : 1)), per = m.perTurn.slice(0, turns);
  return {
    turns, total: m.total, avg: turns ? m.total / turns : 0, thisTurn: m.perTurn[m.open - 1] ?? 0, bestTurn: Math.max(0, ...per), bestHit: m.best ? { ...m.best } : { n: 0, by: '' }, perTurn: per,
    phys: m.phys, magic: m.magic, lost: m.lost ?? 0, later: m.later, over: m.over, armor: m.armor, barrier: m.barrier, taken: m.taken, healed: m.healed, mp: m.mp,
    rows: m.rows.filter((r) => r.uses || r.hits || r.total).map(({ now, ...r }) => ({ ...r })).sort((a, b) => b.total - a.total),
  };
}
