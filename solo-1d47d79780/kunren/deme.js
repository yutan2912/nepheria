// 訓練場のダイス。ダメージなどの目を平均・最大・最小にしたり、次の判定の結果を決めたりする。
// 規則は「1〜nのどれか」としか聞いてこないので、呼んだ場所で、百面ダイスの判定と、それ以外を見分ける
const LINE = /:\d+:\d+/, TSUTSUMI = /\bsaDie\b/; // saDie = 規則が振った目を控えるための包み(公開版の直し/こまかい直し/規則/sai.mjs)。呼んだ場所を読む時は飛ばす
function here(up) {
  const old = Error.stackTraceLimit; Error.stackTraceLimit = 7;
  const s = String(new Error().stack ?? ''); Error.stackTraceLimit = old;
  return s.split('\n').filter((x) => LINE.test(x) && !TSUTSUMI.test(x))[up]?.match(/[^/\\]+:\d+:\d+/)?.[0] ?? '';
}
/** 判定のダイスを振る場所を覚える。roll(rng) は、判定を1回だけ起こす物。十の位と一の位の順に呼ばれる */
export function findChecks(roll) {
  const at = [];
  try { roll({ die: (n) => { if (n === 10) at.push(here(2)); return 6; } }); } catch { /* 分からなければ、決める道具だけが効かない */ }
  return at.length >= 2 && at[0] && at[0] !== at.at(-1) ? { ten: at[0], one: at.at(-1) } : null;
}

/** mode: normal/avg/max/min。force: 次の判定の目(1〜100)か null。skip: 決めずに通す判定の数(標的の判定を飛ばすため)。carry: 平均の端数。replay: 先に出す目(同じ手をやり直す時) */
export function makeDice({ mode = 'normal', force = null, skip = 0, carry = {}, sites = null, replay = [] } = {}) {
  const left = { ...carry }, draws = []; let i = 0, count = 0, seen = false, locked = false;
  const free = (n) => {
    if (mode === 'max') return n;
    if (mode === 'min') return 1;
    if (mode === 'avg') { const want = (n + 1) / 2 + (left[n] ?? 0), v = Math.min(n, Math.max(1, Math.floor(want + 1e-9))); left[n] = want - v; return v; }
    return 1 + Math.floor(Math.random() * n);
  };
  const rand = (n) => 1 + Math.floor(Math.random() * n);
  const pick = (n) => {
    if (mode === 'normal' && force === null) return rand(n);
    if (n === 100) { if (force !== null && !seen && count === skip) { seen = true; return force; } count++; return rand(100); }
    if (n !== 10 || !sites) return free(n);
    const at = here(3);
    if (at === sites.ten) { if (force !== null && !seen && count === skip) { locked = true; return Math.floor((force % 100) / 10) + 1; } return rand(10); }
    if (at === sites.one) { if (locked && !seen) { seen = true; return (force % 10) + 1; } count++; return rand(10); }
    return free(n);
  };
  const die = (n) => { const v = i < replay.length ? Math.min(n, replay[i]) : pick(n); i++; draws.push(v); return v; };
  return { rng: { die }, draws, carry: left, get used() { return seen; }, get count() { return count; } };
}

/** 決めたい結果ごとの、試す目の順 */
export const TAMESU = { success: [30, 20, 45, 60, 15, 12, 10, 8, 7, 6], fail: [95, 90, 80, 99], critical: [1], fumble: [100] };
// 重傷やラウンドの終わりに勝手に起きる判定では、決めた結果を使わない
const HITORIDE = ['severeWound.roll', 'status.releaseCheck'];
const MONO = (x) => !HITORIDE.includes(x.type) && typeof x.roll === 'number' && (typeof x.success === 'boolean' || typeof x.hit === 'boolean');
/** その判定をした者。体術防御の出来事には名前が無いので、直前の攻撃を受けた者にする */
const who = (events, x) => x.by ?? x.actorId ?? x.casterId ?? (x.type === 'martialDefense.roll' ? events.slice(0, events.indexOf(x)).findLast((y) => y.type === 'attack.roll')?.against : x.targetId);
/** 目を決めた判定が、決めたい結果になっているか。mine に当たらない者の判定か、判定が見つからなければ null */
export function fits(events, want, force, mine) {
  const e = events.find((x) => MONO(x) && x.roll === force && mine(who(events, x)));
  if (!e) return null;
  const ok = e.success ?? e.hit;
  if (want === 'success') return ok && !e.critical;
  if (want === 'fail') return !ok && (!e.fumble || force === 99); // 成功値が高いと、外れる目が全部ファンブルになる。その時は外れる方を取る
  return want === 'critical' ? e.critical === true || (ok && e.roll === 1) : e.fumble === true || (!ok && e.roll === 100);
}
