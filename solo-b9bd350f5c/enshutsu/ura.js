// 裏の頁(進行役)の受け口。出来事から、専用の演出のある技を拾い、表の頁へ渡す知らせに書き足す。知らせは本体の「外製の演出」と同じ道(feed の ext)に乗るので、招いた人の画面にも届く。
// 汎用の演出の知らせは消さない。専用の演出を出せない画面では、今までの演出がそのまま出る(止めるのは narasu.js)
import { HYOU } from './hyou.js';
// 〈引き綱〉は、宣言した時ではなく、投擲が当たった時に出す。宣言の時に攻撃の番号を控えておく
const tsuna = new Map();
// 探索者の呪文(HYOU の pc)のための控え。出来事に入らない物や、後から起きる物を覚えておく
const te = new Map(), utatta = new Map(), semeta = new Map(), yakou = new Map(), nage = new Map(), sakiokuri = new Set(), oku = (m, k, v) => { m.set(k, v); if (m.size > 60) m.delete(m.keys().next().value); };
/** 唱えた手から、狙ったマス、打ち消す相手、応えた攻撃を控える。鍵は 使い手/呪文の id */
export function oboeru(l) { for (const t of l ?? []) if (t?.type === 'cast') oku(te, t.casterId + '/' + t.spellId, { masu: (t.cells?.length ? t.cells : t.pos ? [t.pos] : []).map(tate), kesu: t.asCounterOf, uke: t.respondTo }); }
const ji = (x) => (typeof x === 'string' ? x : ''), na = (x) => ji(x).replace(/^[《〈『]|[》〉』]$/g, ''), nashi = (x) => (Array.isArray(x) ? x.filter((y) => typeof y === 'string' && y) : []);
let n = 0;
const IKE = '潮溜まり', DEN = /帯電/, tate = (p) => [p.x, p.y];
/** 技が始まる時の場面。前の場面 mae に、同じ並びの中で、技より先に起きた事 ev を足す。tai 駒の id →[帯電]の数、mizuba 潮溜まりのマス */
function hajime(mae, state, ev) {
  const tai = {}, ike = new Map(), kazu = (id) => { for (const a of Object.values(state.actors)) for (const e of a.effects ?? []) if (e.id === id) return e.stacks ?? 1; return 1; };
  for (const a of Object.values(mae?.actors ?? {})) for (const e of a.effects ?? []) if (DEN.test(ji(e.name)) && e.stacks !== 0) tai[a.id] = (tai[a.id] ?? 0) + (e.stacks ?? 1);
  for (const z of mae?.placed ?? []) if (z.name === IKE) for (const c of z.cells ?? []) ike.set(c.x + ',' + c.y, tate(c));
  const nushi = new Map(); for (const s of [mae, state]) for (const a of Object.values(s?.actors ?? {})) for (const e of a.effects ?? []) nushi.set(e.id, a.id);
  for (const e of ev) { if (e.type === 'effect.added' && DEN.test(ji(e.name))) tai[e.attachedTo] = kazu(e.effectId); if (e.type === 'effect.valueAdded' && DEN.test(ji(e.name)) && nushi.has(e.effectId)) tai[nushi.get(e.effectId)] = e.value; if (e.type === 'effect.removed' && DEN.test(ji(e.name))) delete tai[e.attachedTo]; if (e.type === 'zone.placed' && e.name === IKE) for (const c of e.cells ?? []) ike.set(c.x + ',' + c.y, tate(c)); }
  return { tai, mizuba: [...ike.values()] };
}
/** 技の間(l)に動いた人の、動く前と後のマス。後で動いた人(ato)は、その動く前のマスに居たとみなす */
function ugoki(l, ato) {
  const moto = {}, saki = {}, ima = {}; for (const x of l) if (x.type === 'move.forced' && x.from && x.to) { moto[x.target] ??= tate(x.from); saki[x.target] = tate(x.to); }
  for (const x of ato) { const id = x.type === 'move.forced' ? x.target : x.type === 'actor.moved' ? x.actorId : null; if (id && x.from && !ima[id]) ima[id] = tate(x.from); } return { moto, saki, ima };
}
/** 表の頁へ渡す形。doko は、技が終わった時に居るマス。moto は、技に動かされる前のマス、saki は動かされた先。tai は、技の前に受けていた[帯電]の数。mizuba は、技の前からある潮溜まりのマス */
function tsutae(state, x) { const now = Date.now(), ids = [x.by, ...x.to].filter((id) => state.actors[id]?.pos); return { lib: 'nepheria-juris', id: `juris/${now}/${n++}`, ...x, juris: /ジューリス/.test(state.actors[x.by]?.name ?? ''), doko: Object.fromEntries(ids.map((id) => [id, x.ima?.[id] ?? [state.actors[id].pos.x, state.actors[id].pos.y]])), ima: undefined, startAtMs: now }; }
const keri = new Set();   // もう流したリクリースの効果
const teki = (s, a, b) => s.actors[a] && s.actors[b] && s.actors[a].side !== s.actors[b].side, mochi = (s, id, re) => s?.actors?.[id]?.effects?.find((e) => re.test(ji(e.name)));
/**
 * 探索者の呪文の、絵の名と、渡す人とマス。null なら、今までの汎用のまま
 * l は、その呪文を片付けた間の出来事。ato は、その後の出来事。T は、唱えた手の控え
 */
function tansaku(w, e, { l, ato, state, by, T, hit }) {
  const mato = nashi(e.targets), aru = (f) => l.find(f), kieta = (na) => aru((x) => x.type === 'effect.removed' && x.reason === 'removed' && ji(x.name).includes(na)), hoka = mato.filter((id) => id !== by);
  switch (w) {
    case '走射連弓': return null;   // 走る所は、射つと宣言した時に出す(atokara)
    case '嵐芯': return { waza: '嵐芯_探索者', to: mato };
    case '錨を下ろせ': { const a = semeta.get(T.uke); return a && a.to === by && e.branches?.includes('then') ? { waza: '錨を下ろせ_探索者', to: [a.by] } : null; }   // 近接で殴られた時だけ
    case 'アニモ': return kieta('励鋒') ? { waza: 'アニモ_解放', to: mato } : { to: mato };
    case 'クラボ': return kieta('楔標') ? { waza: 'クラボ_起爆', to: [...mato, ...l.filter((x) => x.type === 'heal.apply' && x.target !== by).map((x) => x.target)] } : { to: mato };
    case '虚実': return e.branches?.includes('then') ? { waza: '虚実_反発', to: [...mato, ...l.filter((x) => x.type === 'barrier.add').map((x) => x.target)] } : { to: mato };
    case 'ヘリオトロープ': { const r = aru((x) => x.type === 'attack.retargeted'), a = r && semeta.get(r.attackId); return a && r.from !== by ? { to: [r.from, a.by] } : null; }
    case '柘榴の殻': { const a = semeta.get(T.uke)?.by ?? aru((x) => x.type === 'status.apply' && x.target !== by)?.target; return a ? { to: [a] } : null; }
    case '呪文貫き': { const k = aru((x) => x.type === 'spell.countered'), a = k && utatta.get(k.itemId); return a ? { to: [a] } : null; }   // 払われて打ち消せなかった時は、出さない
    case '貫く尖塔': { const s = aru((x) => x.type === 'spire.struck'), c = s && state.placed?.find((z) => z.id === s.objectId)?.cells?.[0]; return c ? { to: [s.targetId], dai: tate(c) } : null; }
    case 'ブレシュ': { const c = aru((x) => x.type === 'placed.removed' && x.objectId === e.placedTargets?.[0])?.cells?.[0]; return c ? { to: [...hit], nerai: [tate(c)] } : null; }
    case 'ハープトワーフ': { if (aru((x) => x.type === 'skill.roll' && x.success === false)) return null; const p = state.actors[hoka[0]]?.pos; if (p) oku(nage, by, { masu: tate(p), at: Date.now() }); return { to: hoka }; }
    case '踏み換え': { const s = aru((x) => x.type === 'move.swapped'); return s ? { to: [s.a === by ? s.b : s.a], moto: { [s.a]: tate(s.bTo), [s.b]: tate(s.aTo) } } : null; }
    case '湧き水': case '待宵': case '地の骨格': case '万灯': { const c = T.masu?.length ? T.masu : l.filter((x) => x.type === 'field.placed').flatMap((x) => x.cells ?? []).map(tate); return { nerai: c.length ? c : undefined, to: hoka.length ? hoka : [...hit] }; }
    case '瞬踏': case '稲走り': case '翻身': case 'エクストラ・ムロス': case '鉄騎の進軍': case '夜行': {   // 駒が動く呪文。動かなかった時は出さない
      const wa = (x) => (x.type === 'move.forced' ? x.target : x.actorId) === by && x.from && x.to, m = aru((x) => /^(move\.forced|actor\.(teleported|moved))$/.test(x.type) && wa(x)) ?? (aru((x) => x.type === 'move' && x.actorId === by) ? ato.find((x) => x.type === 'actor.moved' && wa(x)) : null);
      if (!m) return null; const f = tate(m.from), g = tate(m.to), d = [g[0] - f[0], g[1] - f[1]], n = Math.hypot(...d); if (n < .9) return null; let to = [];
      if (w === '夜行') { oku(yakou, by, f); to = Object.values(state.actors).filter((p) => { if (!p.pos || p.side === state.actors[by].side) return false; const q = [p.pos.x - f[0], p.pos.y - f[1]], s = (q[0] * d[0] + q[1] * d[1]) / n; return s > .4 && s < n - .4 && Math.abs(q[0] * d[1] - q[1] * d[0]) / n < .6; }).map((p) => p.id); }
      return { to, moto: { [by]: f }, saki: { [by]: g } };
    }
    default: return {};
  }
}
/** 唱えた後で起きる物。返す人とマスは、上と同じ。null なら、何も拾わない */
function atokara(e, ev, i, state, before) {
  const tsugi = (f) => ev.slice(i + 1).find(f), kore = (waza, by, to, x = {}) => (state.actors[by]?.pos ? { waza, kata: 'waza', by, to, hit: to, kazu: Object.fromEntries(to.map((id) => [id, 1])), ...x } : null);
  if (e.type === 'attack.hit') {   // [嵐籠め]の乗った武器が当たった。通常攻撃の絵に重ねる
    const by = ji(e.attackerId); return !e.placed && state.actors[e.targetId] && !/ジューリス/.test(state.actors[by]?.name ?? '') && (mochi(before, by, /嵐籠め/) ?? mochi(state, by, /嵐籠め/)) ? kore('嵐芯_命中', by, [e.targetId], { kata: 'kasane', kazu: {} }) : null;
  }
  if (e.type === 'attack.declared') { const v = e.volley; return v?.from && v.to && Math.hypot(v.to.x - v.from.x, v.to.y - v.from.y) > .9 ? kore('走射連弓', e.attackerId, [], { kata: 'ugoki', moto: { [e.attackerId]: tate(v.from) }, saki: { [e.attackerId]: tate(v.to) } }) : null; }   // 走る所だけ。矢は武器の絵に任せる
  if (e.type === 'damage.deferred') { sakiokuri.add(e.targetId); return null; }
  if (e.type === 'placed.removed') {
    const c = e.cells?.[0]; if (!c || !ji(e.name).includes('石柱') || ev.some((x) => x.type === 'spell.resolved' && x.placedTargets?.includes(e.objectId))) return null;
    const by = before?.placed?.find((z) => z.id === e.objectId)?.ownerId ?? state.actorOrder?.[0]; return kore('石柱_壊れる', state.actors[by]?.pos ? by : Object.values(state.actors).find((p) => p.pos)?.id, [], { nerai: [tate(c)] });
  }
  if (e.type !== 'trigger.fired') return null; const by = ji(e.holderId);
  if (e.on === 'damage-received') { const f = [before, state].flatMap((s) => s?.actors?.[by]?.effects ?? []).find((x) => x.id === e.effectId), d = f && ji(f.name).includes('返礼') ? tsugi((x) => x.type === 'damage') : null; return d && teki(state, by, d.targetId) ? kore('返礼_報復', by, [d.targetId]) : null; }
  if (e.on === 'field-entered') return tsugi((x) => x.type === 'placed.removed' && x.objectId === e.objectId && x.name === '待宵') ? kore('待宵_発動', e.targets?.[0], [], { kazu: {} }) : null;
  if (e.on !== 'scheduled') return null;
  const u = e.targets?.[0]; if (u && sakiokuri.has(u) && tsugi((x) => x.type === 'damage' && x.targetId === u)) { sakiokuri.delete(u); return kore('遅効性返報術_着', u, [], { kazu: { [u]: 1 } }); }
  const m = yakou.get(by), k = m && tsugi((x) => x.type === 'move.forced' && x.target === by && x.from && x.to?.x === m[0] && x.to.y === m[1]); if (k) { yakou.delete(by); return kore('夜行_戻り', by, [], { moto: { [by]: tate(k.from) }, saki: { [by]: m } }); }
  const t = nage.get(by); if (t) { nage.delete(by); const l = []; for (const x of ev.slice(i + 1)) { if (/^(trigger|turn|round|scheduled)\./.test(x.type)) break; if (x.type === 'damage' && teki(state, by, x.targetId)) l.push(x.targetId); } return kore('ハープトワーフ_帰還', by, l, { nerai: [t.masu] }); }
  return null;
}
/** 出来事の並びから、専用の演出を出す物を拾う。state は起きた後の場面 */
export function hirou(state, ev, before = null) {
  const out = []; let mae = 0;
  ev.forEach((e, i) => {
    if (e.type === 'spell.cast') oku(utatta, e.itemId, e.casterId); if (e.type === 'attack.declared') oku(semeta, e.attackId, { by: e.attackerId, to: e.targetId });
    const ato1 = atokara(e, ev, i, state, before); if (ato1 && HYOU[ato1.waza]) out.push(tsutae(state, { mizu: [], taiden: [], hajike: [], ...hajime(before, state, ev.slice(0, i)), ...ato1 }));
    if (e.type === 'activated' && na(e.name) === '引き綱') { const a = ev.slice(i).find((x) => x.type === 'attack.declared' && x.attackerId === e.actorId); if (a) tsuna.set(a.attackId, 1); if (tsuna.size > 30) tsuna.delete(tsuna.keys().next().value); return; }
    if (e.type === 'attack.hit' && tsuna.delete(e.attackId)) {
      const to = ji(e.targetId), by = ji(e.attackerId), m = ev.slice(i).find((x) => x.type === 'move.forced' && x.target === to), H = hajime(before, state, ev.slice(0, i)), p = m?.to ?? state.actors[to]?.pos; let kazu = 0; for (const x of ev.slice(i + 1)) { if (x.type === 'damage' && x.targetId === to) { kazu++; break; } }
      out.push(tsutae(state, { waza: '引き綱', kata: 'waza', by, to: [to], hit: [to], mizu: [], kazu: { [to]: kazu }, taiden: [], hajike: [], ...H, moto: m?.from ? { [to]: tate(m.from) } : undefined, saki: p ? { [to]: tate(p) } : undefined, iku: m?.to ? tate(m.to) : undefined })); return;
    }
    // リクリースは、唱えた時は汎用のまま。その後で初めて2マス以上動いた時に、元のマスから着いたマスまでを流す
    // 曲がり角を通った1回の移動は、曲がり角ごとに出来事が分かれる(tochuu=続きが在る、tsuzuki=続き)。最後の1つで、始めのマスから見る
    if (e.type === 'actor.moved') {
      const onaji = (x) => x.type === 'actor.moved' && x.actorId === e.actorId; if (e.tochuu && ev.slice(i + 1).some((x) => onaji(x) && x.tsuzuki)) return; if (e.tsuzuki) { const l = ev.slice(0, i).filter(onaji), k = l.findLastIndex((x) => !x.tsuzuki); if (k >= 0) e = { ...e, from: l[k].from }; }
      const by = ji(e.actorId), f = state.actors[by]?.effects?.find((x) => ji(x.name).includes('リクリース')); if (!f || keri.has(f.id) || !e.from || !e.to || Math.hypot(e.to.x - e.from.x, e.to.y - e.from.y) < 1.9) return; keri.add(f.id); if (keri.size > 30) keri.delete(keri.values().next().value);
      out.push(tsutae(state, { waza: 'リクリース', kata: 'ugoki', by, to: [], hit: [], mizu: [], kazu: {}, taiden: [], hajike: [], ...hajime(before, state, ev.slice(0, i)), moto: { [by]: tate(e.from) }, saki: { [by]: tate(e.to) } })); return;
    }
    const w = na(e.name), kata = e.type === 'spell.resolved' ? 'jumon' : null; if (!kata || !HYOU[w] || w === 'リクリース' || e.secret === true || e.contest === true) return;
    const by = ji(e.ownerId ?? e.actorId ?? e.casterId); if (!by || !state.actors?.[by]) return;
    // 1つの技の間に起きた事だけを見る(片付け始めた所から、片付け終わった所まで)
    let a = i; while (a > mae && !(ev[a].type === 'stack.resolve' && ev[a].id === e.itemId)) a--; mae = i;
    const kazu = {}, l = ev.slice(a, i + 1), to = new Set(nashi(e.targets)), mizu = new Map(), hit = new Set(), taiden = new Set(), hajike = new Set();
    for (const x of l) {
      if (x.type === 'damage') kazu[ji(x.targetId)] = (kazu[ji(x.targetId)] ?? 0) + 1; if (x.type === 'damage' && ji(x.sourceId) === by) { hit.add(ji(x.targetId)); to.add(ji(x.targetId)); }
      if (x.type === 'move.forced') { const id = ji(x.target); if (id && id !== by) to.add(id); }
      if ((x.type === 'zone.placed' || x.type === 'field.placed') && Array.isArray(x.cells)) for (const c of x.cells) if (typeof c?.x === 'number') mizu.set(c.x + ',' + c.y, [c.x, c.y]);
      if (x.type === 'effect.added' && DEN.test(ji(x.name))) taiden.add(ji(x.attachedTo)); if (x.type === 'status.apply' && x.applied !== false && DEN.test(ji(x.id))) taiden.add(ji(x.target)); if (x.type === 'effect.removed' && /帯電/.test(ji(x.name)) && x.reason === 'consumed') hajike.add(ji(x.attachedTo));
    }
    for (const id of [...taiden, ...hajike]) if (id) to.add(id); to.delete('');
    const H = hajime(before, state, ev.slice(0, a)), U = ugoki(l, ev.slice(i + 1));
    // 当たった人と別の人にも絵が出る技は、誰に出すかを決める(1人目が C、2人目が D)
    if (w === 'グリアウスミス') { const c = nashi(e.targets)[0], d = [...taiden].find((id) => id && id !== c && id !== by); to.clear(); for (const id of [c, d]) if (id) to.add(id); }
    if (w === 'スーリマス' || w === 'ユオダス・デベシス') { const c = nashi(e.targets)[0]; to.clear(); for (const id of [c, ...hit]) if (id && id !== by) to.add(id); }   // 1人目が対象、残りが、水を伝って受けた敵か、超過で一緒に受けた敵
    if (w === 'ヴェイドロディス') { to.clear(); for (const id of [...hit, ...taiden, ...hajike]) if (id && id !== by) to.add(id); }   // 射程内の水のマスに居て、当たった敵だけ。対象の並びには、水に居ない人も入っている
    if (w === 'シュヴィトゥリース') {   // 6マス以内の、[帯電]を受けている敵。何人分のMPが戻ったかは、出来事に残っている
      const mp = l.filter((x) => x.type === 'mp.apply' && x.target === by), nin = Math.min(2, Math.round(mp.slice(1).reduce((s, x) => s + (x.amount ?? 0), 0) / 2)), o = state.actors[by].pos, tooi = (p) => Math.hypot(p.x - o.x, p.y - o.y);
      to.clear(); for (const p of Object.values(state.actors).filter((p) => p.pos && p.side !== state.actors[by].side && H.tai[p.id] > 0).sort((p, q) => tooi(p.pos) - tooi(q.pos)).slice(0, nin)) to.add(p.id);
    }
    const X = HYOU[w].pc || (HYOU[w].juris && !/ジューリス/.test(state.actors[by].name ?? '')) ? tansaku(w, e, { l, ato: ev.slice(i + 1), state, by, hit, T: te.get(by + '/' + e.spellId) ?? {} }) : {}; if (!X) return; if (X.to) { to.clear(); for (const id of X.to) if (id && id !== by) to.add(id); }
    if (w === '盾壁展開' && !l.some((x) => x.type === 'barrier.add')) return;   // 〈盾〉ロールに失敗した時は、盾を出さない
    if (w === '久遠の狙撃手') { const o = state.actors[by].pos, l2 = Object.values(state.actors).filter((p) => p.pos && p.side !== state.actors[by].side).sort((p, q) => Math.hypot(p.pos.x - o.x, p.pos.y - o.y) - Math.hypot(q.pos.x - o.x, q.pos.y - o.y)); to.clear(); for (const p of l2.length > 4 ? [...l2.slice(0, 3), l2.at(-1)] : l2) to.add(p.id); }   // 4人までしか渡せない。いちばん遠い人は必ず入れる
    // 水に落とす呪文は、対象に自分やマスが入る。水のマスに立っている人を、相手とみなす
    if (w !== 'ユオダス・デベシス' && !X.to) for (const [x, y] of mizu.values()) for (const p of Object.values(state.actors)) if (p.pos?.x === x && p.pos?.y === y && p.id !== by) to.add(p.id);   // この技の水は、当たった敵の足元に後から湧く
    out.push(tsutae(state, { waza: w, kata, by, to: [...to].filter((id) => state.actors[id]), hit: [...hit], mizu: [...mizu.values()], kazu, taiden: [...taiden], hajike: [...hajike], ...H, moto: U.moto, saki: U.saki, ima: U.ima, ...X, to: [...to].filter((id) => state.actors[id]) }));
  });
  return out;
}
export function tsukeru(combat, log = () => {}) {
  // 手は、人の物は combat を、AIの物は combat.compute を通る。どちらでも控える
  for (const o of [combat, combat.compute]) { const run = o?.runIntents; if (run) o.runIntents = function (s, l, ...r) { try { oboeru(l); } catch { /* 狙ったマスが分からないだけ */ } return run.call(this, s, l, ...r); }; }
  const play = combat.playFx, pub = combat.fx.publishAndPlay, per = combat.persist; let tamari = [], mae = null;
  // 技の前の場面。書き込む前に控えておく(技の前からあった[帯電]と水が要る)
  combat.persist = function (e, t, ...r) { mae = null; try { if (t?.some?.((x) => /^(spell\.resolved|attack\.hit|actor\.moved|trigger\.fired|placed\.removed)$/.test(x.type))) mae = this.freshState?.() ?? null; } catch { /* 無ければ、[帯電]も水も無かった事にする */ } return per.call(this, e, t, ...r); };
  combat.playFx = function (state, ev, ...r) { tamari = []; try { if (ev?.length) { const v = new Set(this.disclosure?.veiledNames?.(state) ?? []); tamari = hirou(state, ev, mae).filter((x) => !v.has(HYOU[x.waza]?.jumon ?? x.waza)); } } catch (e) { log('専用の演出を拾えない', String(e)); } try { return play.call(this, state, ev, ...r); } finally { tamari = []; } };
  combat.fx.publishAndPlay = function (a, b, s = { all: [], public: [] }) { if (tamari.length) { s = { all: [...s.all, ...tamari], public: [...s.public, ...tamari] }; tamari = []; } return pub.call(this, a, b, s); };
  const gai = combat.fx.playExt; combat.fx.playExt = function (l) { return gai.call(this, (l ?? []).filter((x) => x?.lib !== 'nepheria-juris')); };   // 進行役の頁は、画面が無いので出さない
}
