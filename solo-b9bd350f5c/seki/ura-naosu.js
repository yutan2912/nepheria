// 対戦の頁だけの、本体の働きの直し(裏の頁)。進行役が、部屋が出来た後、戦闘を始める前に1度だけ呼ぶ。
// 遊ぶ人から届いた手を直す、規則の記録の要らない行を落とす、など
import { load } from './mitsukeru.js';

/** 盤にいない者(隔離・追放・消滅)。規則の「対象が戦場にいません」と同じ見方 */
const away = (a) => !a.onField || a.dead || a.banished || a.isolated;
const FRIEND = ['friendlyTargets', 'allyTargets'], FOE = ['hostileTargets'], NONE = ['caster', 'self'];
// 対象の欄が無くても、範囲にいる者には触れない効果
const PLACE = ['placeZone', 'placeAura', 'placeField', 'placeBlock'];
/** 効果の中に、ダイスを振るダメージが在る(振る字の見分けは、規則の振り直しと同じ) */
const DAMAGE = ['damage', 'areaHit', 'rollThrough'], furu = (e) => !!e && typeof e === 'object' && (DAMAGE.includes(e.type) && /"(dice|amount)":"[^"]*\d*d\d/i.test(JSON.stringify(e)) || Object.values(e).some(furu));

/** 範囲の呪文が、味方と敵のどちらに効くか { friend, foe }。効果の書き方から言い切れない時は null */
export function reachOf(spell) {
  const to = { friend: false, foe: false };
  const read = (e) => {
    if (!e || typeof e !== 'object' || typeof e.type !== 'string') return false;
    // 中に別の効果を持つ物は、宛先を読み切れない
    if (Object.values(e).some((v) => Array.isArray(v) && v.some((x) => x && typeof x === 'object' && typeof x.type === 'string'))) return false;
    if (e.target === undefined) return PLACE.includes(e.type);
    if (typeof e.target !== 'string') return false;
    const name = e.target.split('|')[0];
    if (FRIEND.includes(name)) to.friend = true; else if (FOE.includes(name)) to.foe = true; else return NONE.includes(name) || name.startsWith('var:');
    return true;
  };
  const all = [...(spell?.effect ?? []), ...(spell?.modes ?? []).flatMap((m) => m.effect ?? [])];
  return all.length && all.every(read) && (to.friend || to.foe) ? to : null;
}

export async function uraNaosu({ combat } = {}) {
  const { spellTarget, stackTargetRule: onStack, shield, spell: magic } = (await load('rules')).rulesModules;
  const isArea = (spell) => !!spell && spellTarget.targetSpecOf(spell).kind === 'area';

  // 範囲の呪文は、範囲にいる者を全員並べて送ってくる。盤にいない者が1人でも混ざると、規則が呪文ごと断るので外す。
  // 手を受け取った時(refit)は、効果の届かない側の者も外す。残すと「ジューリスへ発動」のように、効かない相手の名前が出る
  const refit = (state, it, side) => {
    const spell = it?.type === 'cast' ? state?.spells?.[it.spellId] : null, me = state?.actors?.[it?.casterId];
    if (!spell || !me) return it;
    const reach = (side && reachOf(spell)) || { friend: true, foe: true };
    const keep = (id) => { const a = state.actors[id]; return !a || !away(a) && (a.side === me.side ? reach.friend : reach.foe); }; // a が無いのは構造物など
    const out = { ...it };
    if (isArea(spell) && it.targets?.length) out.targets = it.targets.filter(keep);
    for (const m of it.modeTargets ? spell.modes ?? [] : []) {
      const ids = it.modeTargets[m.id];
      if (ids?.length && isArea({ target: m.target ?? spell.target, range: m.range ?? spell.range, effect: [] })) out.modeTargets = { ...out.modeTargets, [m.id]: ids.filter((id) => !(state.actors[id] && away(state.actors[id]))) };
    }
    return out;
  };
  const apply = combat.applyRequest;
  combat.applyRequest = function (state, req) { return apply.call(this, state, refit(this.freshState() ?? state, req, true)); };
  const run = combat.compute.runIntents;
  combat.compute.runIntents = async function (state, intents, flags) {
    let r = await run.call(this, state, intents.map((it) => refit(state, it, false)), flags);
    for (let i = 0; i < 12 && r?.newState && !r.rejections?.length; i++) {
      const id = kikanai(r.newState); if (!id) break;
      const q = await run.call(this, r.newState, [{ type: 'pass', actorId: id }], flags); if (q.rejections?.length) break;
      r = { ...r, newState: q.newState, events: [...r.events, ...q.events], rngDraws: (r.rngDraws ?? 0) + (q.rngDraws ?? 0) };
    }
    try { if (r?.newState) modori(r, state.log.length); } catch (e) { console.error('[無人バトル] 戻りの記録', e); }
    return r;
  };

  // 規則は、呪文で戻ったMPと術式抵抗を、記録の字に残さない。同じ呪文の「〜を3回復 → HP 11/19」の行の後ろに足す(行を増やすと、記録の番号がずれる)。敵の分は、残りが分かってしまうので足さない
  const HEAL = /^(.+?)(?:を\d+回復|は効果なし\(HPは満タン\)|は回復しなかった\(回復量0\)) → HP /;
  const modori = ({ newState: { log, actors }, events }, from) => {
    let at = from, line = {}, gain = {};
    const write = () => { for (const [id, g] of Object.entries(gain)) if (line[id] !== undefined) log[line[id]] = { ...log[line[id]], text: log[line[id]].text + (g.mp ? `、MP+${g.mp}` : '') + (g.resist ? `、術式抵抗-${g.resist}` : '') }; line = {}; gain = {}; };
    for (const e of events) {
      if (e.type === 'stack.resolve') write();
      const a = actors[e.target]; if (a?.side !== 'pc') continue;
      if (e.type === 'heal.apply') { const i = log.findIndex((x, k) => k >= at && HEAL.exec(x.text ?? '')?.[1] === a.name); if (i >= 0) { at = i + 1; line[a.id] ??= i; } }
      const k = e.type === 'mp.apply' && e.changed > 0 ? 'mp' : e.type === 'resist.apply' && e.changed < 0 ? 'resist' : null;
      if (k) (gain[a.id] ??= {})[k] = (gain[a.id][k] ?? 0) + Math.abs(e.changed);
    }
    write();
  };

  // 応答の窓のうち、遊ぶ人に聞くまでもない物。順番を待たずにパスするので、窓は出ない。誰かが応えれば、それを一番上にした窓が開き、その時に聞かれる。
  //  ・一番上が自分の呪文: 規則では自分の呪文にも応えられるが、続けて唱えるのと変わらない。その呪文を対象に取れて、効き目もある瞬唱を持つ時だけ聞く
  //  ・一番上が味方のNPCの物: 進行役(skipAllies)と同じ決まりに加えて、応えても何も変わらない札しか無い時も聞かない。あちらは、敵が先に返事をする間は待つので、その間だけ窓が出ていた
  //  ・一番上が敵の呪文か誘発効果: 応えられる物が、今は唱えても何も変わらない札だけの時は聞かない
  // 「戦闘の操作」で自動のパスを切った時と、「全部止める」を選んだ時は、どちらも聞く
  const asks = () => { try { const l = parent.localStorage; return l.getItem('nepheria.stackAuto.autoPass') === '0' || l.getItem('nepheria.stackAuto.holdAll') === '1'; } catch { return false; } };
  const players = (s, id) => combat.objectStore.get(id)?.hasOwner ?? !!s.actors[id]?.isPc;
  const kikanai = (s) => {
    const w = s.stack?.window, top = w && s.stack.items.find((x) => x.id === w.topId), own = s.actors[top?.ownerId];
    if (!own || s.pendingChoice || asks()) return null;
    const has = (a, f) => (a.spells ?? []).some((k) => { const d = s.spells?.[k]; return d && a.mp.now >= (typeof d.mp === 'number' ? d.mp : 0) && f(d); });
    // 《天秤の指》はダメージの出目を振り直す物なので、ダメージの無い呪文と、《潮鳴り》の1点のように決まった数のダメージには効き目が無い。攻撃には、いつも効く。《順延》は積まれた順番を変える物なので、1枚だけの時は何も変わらない
    const hits = (x) => {
      const d = s.spells?.[x.spellId], own = x.kind === 'trigger' ? x.trigger?.on !== 'scheduled' && x.trigger?.effect : x.effect;
      if (x.kind === 'spell') return !!d?.damage || JSON.stringify([d?.effect, d?.modes]).includes('"type":"damage"');
      return x.kind === 'attack' || !own || furu(own);
    };
    const only = (d, type) => !!d?.effect?.length && d.effect.every((e) => e.type === type);
    const idle = (a, d) => only(d, 'markReroll') && !magic.stackTargetIds(s, a.id, d).some((k) => hits(s.stack.items.find((x) => x.id === k))) || only(d, 'stackMoveBottom') && s.stack.items.length < 2;
    const aims = (a) => has(a, (d) => { const p = onStack.stackTargetPredOf(d); return p && onStack.stackTargetPredMatches(p, top) && onStack.stackTargetProblem(s, a.id, top, d.stackTargetRule) === null && !idle(a, d); });
    // 何も変わらない札を除いても応えられるかを、規則の見分け(窓を開く時と同じ物)で見る
    const left = (a) => {
      try {
        const b = { ...a, spells: (a.spells ?? []).filter((k) => !idle(a, s.spells?.[k])) }; if (b.spells.length === (a.spells ?? []).length) return true;
        const t = { ...s, actors: { ...s.actors, [a.id]: b } }; return shield.canRespondExcludingShield(t, b, top) || shield.shieldBlocker(t, b, top) === null;
      } catch (e) { console.error('[無人バトル] 応答', e); return true; }
    };
    const joins = (a) => has(a, (d) => /味方が発動した|味方の(呪文|攻撃)/.test(String(d.target ?? '')) && !idle(a, d));
    return w.awaiting.find((id) => {
      const a = s.actors[id];
      if (!a || w.passed.includes(id) || s.holdPriority?.includes(id) || !players(s, id)) return false;
      if (id === own.id) return top.kind === 'spell' && !aims(a);
      return a.side === own.side ? !players(s, own.id) && !joins(a) : top.kind !== 'attack' && !left(a);
    }) ?? null;
  };

  // 「1手戻す」が閉じた訳。本体は、ほかの者が何かした時はいつも「相手が応答したため」と出す。通しただけの時と、応答ではなく次の手に移った時は、字を分ける
  const book = combat.ledger, note = book.note, view = book.publicOf, finish = combat.finishRun, words = new WeakMap();
  const SAID = '相手が応答したため取り消せません', PASSED = '応答が終わったため取り消せません', NEXT = 'この後に別の操作があったため取り消せません'; // NEXT は本体に在る字
  let word = null;
  combat.finishRun = function (its, ...rest) {
    word = its.length && its.every((x) => x.type === 'pass') ? PASSED : this.freshState()?.stack?.window ? null : NEXT;
    try { return finish.call(this, its, ...rest); } finally { word = null; }
  };
  book.note = function (n, ...rest) { if (n.responders?.length && word) for (const row of this.rows) if (row.closed === null) words.set(row, word); return note.call(this, n, ...rest); };
  book.publicOf = function (row, ...rest) {
    const v = view.call(this, row, ...rest), t = row.closed === 'responded' && words.get(row);
    if (t) for (const k of ['denyText', 'notice']) if (v[k] === SAID) v[k] = t;
    return v;
  };

  // 規則に定めの無い所の覚え書きは、KPが読んで裁くための物。ここには裁く人がいないので、チャットの札に載せない(記録の番号は変えない)。
  // 「潮溜まりを置くマスが指定されていない」は、《ユオダス・デベシス》で[帯電]の消えた相手がいなかった時にも出る行で、効果の取りこぼしではない
  const bridge = combat.bridgeLogToChat;
  combat.bridgeLogToChat = function (next, from, ...rest) {
    const memo = (x, i) => i >= from && /^(【未定義の規則】|潮溜まりを置くマスが指定されていない)/.test(x.text ?? '');
    return bridge.call(this, next.log.some(memo) ? { ...next, log: next.log.map((x, i) => (memo(x, i) ? { ...x, text: '' } : x)) } : next, from, ...rest);
  };
  // 本体は、まだ明かしていない敵の能力と同じ名前を、記録と知らせで「正体不明の能力」に替える。こちらが持つ物の名前は伏せない決まりだが、装備で使える技の名前だけは数えていない
  const hide = combat.disclosure, terms = hide.openTerms;
  hide.openTerms = function (s) {
    const open = terms.call(this, s), mine = Object.values(s.actors).filter((a) => !this.governed(s, a.id)).flatMap((a) => a.effects.filter((e) => !this.governed(s, e.sourceId ?? a.id)).flatMap((e) => (e.activated ?? []).map((x) => x.name)));
    return [...new Set([...open, ...mine.filter(Boolean)])];
  };
  // 戦闘の始まる前の駒の下には、シートで印の付いた数だけが出る。味方のNPCは正気度にしか付いていないので、遊ぶ人の駒と同じにHPとMPを出す。
  // 数を伏せている駒(敵)に付けると、帯の長さで残りが分かってしまうので触らない
  const GAUGE = 'cs-piece-gauge', WANT = { HP: 'true', MP: 'true', SAN: 'false' };
  const marks = (e) => { for (const x of e?.children ?? []) if (x.children.length) marks(x); else if (x.isNumberResource && WANT[x.name] && (x.getAttribute(GAUGE) === 'true') !== (WANT[x.name] === 'true')) x.setAttribute(GAUGE, WANT[x.name]); };
  for (const c of combat.tabletop.characters) if (!c.hasOwner && !c.hideStatus) marks(c.detailDataElement);
}
