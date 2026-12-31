// 対戦の間は、HP・MP・術式抵抗・障壁は、戦闘の記録が正しい。表の頁で駒の数字を手で変えても、記録の値に戻す。
// 本体は、KPが手で直せるように、手を解く前に毎回、駒のシートから値を読み直す。ここには直すKPがいないので、
// 数字の欄に触っただけで戦闘の値まで変わってしまう。訓練場では使わない(道具で変えられる)
import { load } from './mitsukeru.js';

/** 記録と違う数字を、駒のシートの側で戻す。戻した数を返す */
export function putBack(state, piece, raise) {
  let n = 0;
  for (const a of Object.values(state.actors)) {
    const c = piece(a.id); if (!c?.status) continue; const had = n;
    for (const [name, v, up] of [['HP', a.hp, raise.hpMaxRaiseOf(state, a.id)], ['MP', a.mp, raise.mpMaxRaiseOf(state, a.id)]]) {
      if (c.status.getValue(name, 'now') !== v.now) { c.status.setValue(name, 'now', v.now); n++; }
      const top = c.status.getValue(name, 'max'); if (top !== v.max && top !== v.max + up) { c.status.setValue(name, 'max', v.max + up); n++; }
    }
    const sheet = c.detailDataElement, wall = sheet?.getFirstElementByName('障壁'), resist = sheet?.getFirstElementByName('術式抵抗');
    const left = (a.barriers ?? []).reduce((t, b) => t + Math.max(0, b.remaining), 0);
    if (wall && (Number(wall.value) || 0) !== left) { wall.value = left; wall.update(); n++; }
    if (resist && (Number(resist.currentValue) || 0) !== a.resist.current) { resist.currentValue = `${a.resist.current}`; resist.update(); n++; }
    if (resist && a.side === 'foe' && Number(resist.value) > 0 && Number(resist.value) !== a.resist.cap) { resist.value = a.resist.cap; resist.update(); n++; }
    if (n > had) c.update();
  }
  return n;
}

export async function mamoru({ combat, piece, log }) {
  const raise = (await load('rules')).rulesModules.spellKwRules, refresh = combat.refreshFromTable;
  const back = (state) => { try { const n = putBack(state, piece, raise); if (n) log('駒の数字を戻した', n); } catch (e) { log('駒の数字', String(e)); } };
  combat.refreshFromTable = function (state) { if (state.inCombat) back(state); return refresh.call(this, state); };
  // 手を待っている間に変えられた数字も、すぐに戻す
  setInterval(() => { const state = combat.peekCombatState(); if (state?.inCombat) back(state); }, 800);
}

/** 関所。戦闘の間に参加者の頁から届いた、駒とシートの書き換え(技能、装甲、武器、呪文、上限など)を、本体に渡す前に落とす。
 *  本体は、自分の駒のシートなら持ち主が書き換えてよい事にしていて、手を解く前に毎回シートを読み直すので、落とさないと規則の計算に入る。
 *  手の送り口(nepheria-action-request)や発言は、ここを素通りする。落とした物は、正しい写しを送り返す */
export async function tateru({ S, combat, log }) {
  const { ObjectStore } = await load('store'), SHEET = new Set(['data', 'character']), WRITE = /"(UPDATE|DELETE)_GAME_OBJECT"/;
  const has = (id) => ObjectStore.instance.get(id);
  const bad = (e) => (e?.eventName === 'UPDATE_GAME_OBJECT' || e?.eventName === 'DELETE_GAME_OBJECT') && SHEET.has(e.data?.aliasName || has(e.data?.identifier)?.aliasName);
  S.otoshita = 0;
  S.sekisho = (text) => {
    if (typeof text !== 'string' || !WRITE.test(text)) return text;
    let l; try { l = JSON.parse(text); } catch { return text; }
    if (!Array.isArray(l)) return text;
    if (!combat.isInCombat()) return text;
    const drop = l.filter(bad); if (!drop.length) return text;
    S.otoshita += drop.length; log('関所で落とした', drop.map((e) => (has(e.data?.identifier)?.name || e.data?.aliasName) + '').slice(0, 6).join());
    for (const e of drop) setTimeout(() => { const o = has(e.data?.identifier), v = e.data?.majorVersion; if (o?.context && v !== undefined && o.context.majorVersion <= v) o.context.majorVersion = v; o?.update?.(); });
    return drop.length === l.length ? '' : JSON.stringify(l.filter((e) => !bad(e)));
  };
}
