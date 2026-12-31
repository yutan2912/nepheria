// 「その術者がMPを N 点支払わない限り、それを相殺する」呪文(《呪文貫き》など)で狙われた時の、払う・払わない。
// 規則エンジンは、払えるだけのMPがあれば、誰にも聞かずに払う。AIが動かす敵には、払うと次のターンから何も唱えられなくなる時や、払うほどの値打ちの無い呪文の時に、断らせる。
// 規則は書き換えない。断る時は、その解決の間だけ手持ちのMPを払えない数にして規則に渡し、済んだら戻す。参加者の駒(isPc)は、今までのとおり。
const avg = (x) => { let t = 0; for (const m of String(x ?? '').matchAll(/([+-]?)\s*(\d+)d(\d+)|([+-]?)\s*(\d+)/g)) t += m[2] ? (m[1] === '-' ? -1 : 1) * +m[2] * (+m[3] + 1) / 2 : (m[4] === '-' ? -1 : 1) * +m[5]; return t; };
const list = (d) => (Array.isArray(d?.effect) ? d.effect : []);
/** 唱えると手元に戻るMP */
const modoru = (d) => { let v = 0; for (const e of list(d)) if (e.type === 'mp' && (e.target === 'caster' || e.target === 'self')) v += Number(e.delta) || 0; return v; };
const kw = (d, w) => (d?.keywords ?? []).some((k) => String(k).includes(w));
/** この呪文が通れば、狙った相手の誰かを倒せるか(平均の出目で、障壁と装甲を引いて) */
function taoseru(s, it, d) {
  let v = 0, magic = true; for (const e of list(d)) if (e.type === 'damage' && e.target !== 'caster') { v = Math.max(v, avg(e.dice ?? e.amount)); magic = e.main !== 'physical'; } if (!(v > 0)) return false;
  for (const id of it.targets ?? []) { const h = s.actors[id]; if (!h || h.incapacitated || !h.onField) continue; const a = (h.armor?.general ?? 0) + (magic ? h.armor?.magic ?? 0 : h.armor?.physical ?? 0), b = (h.barriers ?? []).reduce((t, x) => t + (x.remaining ?? 0), 0); if (v - Math.max(0, a) >= h.hp.now + b) return true; }
  return false;
}
/** 断る時は { id 術者, off 解決の間だけ伏せておくMP }。払う時と、関わりの無い場面では null */
export function kotowaru(s, intents) {
  const w = s?.stack?.items; if (!w?.length) return null; let top = w[w.length - 1]; if (top.kind !== 'spell' || top.counterOf === undefined) { const c = (intents ?? []).find((x) => x?.type === 'cast' && x.asCounterOf !== undefined); if (!c) return null; top = { spellId: c.spellId, counterOf: c.asCounterOf }; } // ほかに割り込む人が居なければ、唱えた途端に解けて終わる。その時は、これから唱える手を見る
  const n = s.spells?.[top.spellId]?.counterUnlessPay; if (typeof n !== 'number') return null;
  const it = w.find((x) => x.id === top.counterOf), b = it?.kind === 'spell' ? s.actors[it.ownerId] : null; if (!b || b.isPc || b.side !== 'foe' || b.mp.now < n) return null;
  const d = s.spells[it.spellId], cost = typeof d?.mp === 'number' ? d.mp : it.paidMp ?? 0, ato = b.mp.now - n; let least = Infinity; for (const id of b.spells ?? []) { const q = s.spells[id]; if (q && modoru(q) - (Number(q.mp) || 0) > 0) least = Math.min(least, Number(q.mp) || 0); }
  if (modoru(d) >= n || taoseru(s, it, d)) return null;            // MPが戻る呪文と、相手を倒せる呪文は、払って通す
  const naku = Number.isFinite(least) && ato < least;                // 払うと、MPを戻す呪文も唱えられなくなる
  if (naku || cost < n && (kw(d, '刹那') || d?.interrupt?.noAction)) return { id: b.id, off: b.mp.now - (n - 1) }; return null;
}
/** 断る時の場面(MPを伏せた写し)。払う時は、そのままの場面 */
export function fuseta(s, k) { const b = s.actors[k.id]; return { ...s, actors: { ...s.actors, [k.id]: { ...b, mp: { ...b.mp, now: b.mp.now - k.off } } } }; }
/** 本番の計算の口(runIntents)を包む。裏のKP役だけが使う */
export function tsutsumu(compute) {
  if (!compute || compute.__harai) return; const run = compute.runIntents; compute.__harai = true;
  compute.runIntents = function (state, intents, flags) {
    let k = null; try { k = kotowaru(state, intents); } catch { /* 読めない時は、規則のまま */ } if (!k) return run.call(this, state, intents, flags);
    const modosu = (r) => { const a = r?.newState?.actors?.[k.id]; if (a) a.mp.now += k.off; return r; }, r = run.call(this, fuseta(state, k), intents, flags); return r instanceof Promise ? r.then(modosu) : modosu(r);
  };
}
