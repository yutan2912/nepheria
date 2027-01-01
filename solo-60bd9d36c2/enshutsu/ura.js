// 裏の頁(進行役)の受け口。出来事から、専用の演出のある技を拾い、表の頁へ渡す知らせに書き足す。知らせは本体の「外製の演出」と同じ道(feed の ext)に乗るので、招いた人の画面にも届く。
// 汎用の演出の知らせは消さない。専用の演出を出せない画面では、今までの演出がそのまま出る(止めるのは narasu.js)
import { HYOU } from './hyou.js';
// 〈引き綱〉は、宣言した時ではなく、投擲が当たった時に出す。宣言の時に攻撃の番号を控えておく
const tsuna = new Map();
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
/** 出来事の並びから、専用の演出を出す物を拾う。state は起きた後の場面 */
export function hirou(state, ev, before = null) {
  const out = []; let mae = 0;
  ev.forEach((e, i) => {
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
    // 水に落とす呪文は、対象に自分やマスが入る。水のマスに立っている人を、相手とみなす
    if (w !== 'ユオダス・デベシス') for (const [x, y] of mizu.values()) for (const p of Object.values(state.actors)) if (p.pos?.x === x && p.pos?.y === y && p.id !== by) to.add(p.id);   // この技の水は、当たった敵の足元に後から湧く
    out.push(tsutae(state, { waza: w, kata, by, to: [...to].filter((id) => state.actors[id]), hit: [...hit], mizu: [...mizu.values()], kazu, taiden: [...taiden], hajike: [...hajike], ...H, moto: U.moto, saki: U.saki, ima: U.ima }));
  });
  return out;
}
export function tsukeru(combat, log = () => {}) {
  const play = combat.playFx, pub = combat.fx.publishAndPlay, per = combat.persist; let tamari = [], mae = null;
  // 技の前の場面。書き込む前に控えておく(技の前からあった[帯電]と水が要る)
  combat.persist = function (e, t, ...r) { mae = null; try { if (t?.some?.((x) => x.type === 'spell.resolved' || x.type === 'attack.hit' || x.type === 'actor.moved')) mae = this.freshState?.() ?? null; } catch { /* 無ければ、[帯電]も水も無かった事にする */ } return per.call(this, e, t, ...r); };
  combat.playFx = function (state, ev, ...r) { tamari = []; try { if (ev?.length) { const v = new Set(this.disclosure?.veiledNames?.(state) ?? []); tamari = hirou(state, ev, mae).filter((x) => !v.has(x.waza)); } } catch (e) { log('専用の演出を拾えない', String(e)); } try { return play.call(this, state, ev, ...r); } finally { tamari = []; } };
  combat.fx.publishAndPlay = function (a, b, s = { all: [], public: [] }) { if (tamari.length) { s = { all: [...s.all, ...tamari], public: [...s.public, ...tamari] }; tamari = []; } return pub.call(this, a, b, s); };
  const gai = combat.fx.playExt; combat.fx.playExt = function (l) { return gai.call(this, (l ?? []).filter((x) => x?.lib !== 'nepheria-juris')); };   // 進行役の頁は、画面が無いので出さない
}
