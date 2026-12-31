// 呪文と技の「使い方」を、定義から読み取る(何を選ばせるか、どれくらいの値打ちか)。
// アプリの画面が使っている読み取り方(chunk-DuOR8SE8 の Xe)に合わせてある。

const nfkc = (t) => String(t ?? '').normalize('NFKC').replace(/\s+/g, '');
export const kwList = (def) => (def.keywords ?? []).map((k) => nfkc(k));
export const hasKw = (def, name) => kwList(def).some((k) => k === name || k.startsWith(name + '(') || k.startsWith(name + '-'));
export const kwNum = (def, name) => { for (const k of kwList(def)) if (k.startsWith(name + '(')) { const m = /\((\d+)/.exec(k); if (m) return Number(m[1]); } return null; };

/** 「無制限」の射程を数で持つ時の値。どの盤よりも大きい */
export const FAR = 99;
/** 呪文の射程。規則エンジンと同じ読み方で、数字があればその数、「接触」「近接」「隣接」は1。「無制限」は FAR、ほかの距離を見ない書き方(「自身」「契約が有効な範囲」など)は null */
export function rangeOf(def) {
  const r = def?.targeting && 'range' in def.targeting ? def.targeting.range : def?.range; if (typeof r === 'number') return r;
  const t = nfkc(r); if (/無制限/.test(t)) return FAR; if (t === '自身') return null; if (/接触|近接|隣接/.test(t)) return 1;
  const n = /(\d+)/.exec(t); return n ? Number(n[1]) : null;
}

/** ダイスの式の平均。読めない物は 0 */
export function avgDice(expr) {
  if (typeof expr === 'number') return expr;
  if (!expr) return 0;
  const t = nfkc(expr).toLowerCase().replace(/−/g, '-');
  let sum = 0, ok = false;
  for (const m of t.matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/g)) {
    const sg = m[1] === '-' ? -1 : 1;
    if (m[3]) { sum += sg * (m[2] ? Number(m[2]) : 1) * (Number(m[3]) + 1) / 2; ok = true; }
    else if (m[4]) { sum += sg * Number(m[4]); ok = true; }
  }
  return ok ? sum : 0;
}

export function shapeOf(name) {
  const n = nfkc(name);
  return /square|正方|矩形/i.test(n) ? 'square' : /circle|円/i.test(n) ? 'circle' : /line|直線/i.test(n) ? 'line' : /cone|扇/i.test(n) ? 'cone' : null;
}
const E9 = 1e-9;
/** そのマスが範囲に入るか(エンジンの範囲の式と同じ) */
export function inArea(shape, size, from, aim, c) {
  if (shape === 'square') {
    const n = Math.max(1, Math.round(size)), t = n % 2 === 1 ? (n - 1) / 2 : 0, x0 = aim.x - t, y0 = aim.y - t;
    return c.x >= x0 - E9 && c.x < x0 + n - E9 && c.y >= y0 - E9 && c.y < y0 + n - E9;
  }
  if (shape === 'circle') return Math.hypot(c.x - aim.x, c.y - aim.y) <= size + E9;
  const ax = aim.x - from.x, ay = aim.y - from.y, u = Math.hypot(ax, ay);
  if (u < E9) return false;
  const d = ax / u, f = ay / u, m = c.x - from.x, g = c.y - from.y, b = m * d + g * f;
  if (b < -E9) return false;
  if (shape === 'line') return b <= size + E9 && Math.abs(m * -f + g * d) <= 0.5 + E9;
  const R = Math.hypot(m, g);
  return R < E9 ? false : R <= size + E9 && b / R >= Math.cos(Math.PI / 4) - E9;
}

const cache = new WeakMap();
/** 範囲に味方が居ても、当たるのは敵対者だけの呪文か(《万灯》など)。相手を選ばない傷や悪い効き目が1つでも在れば偽 */
function tekiDake(steps) {
  let n = 0, hoka = 0; walk(steps, (e) => { if (!['damage', 'status', 'effect', 'move', 'resist', 'mp'].includes(e.type) || e.target === undefined && e.type !== 'damage') return; const t = String(e.target ?? 'target'); if (/caster|self/.test(t)) return; if (/^hostileTargets/.test(t)) n++; else if (!/^var:/.test(t)) hoka++; });
  return n > 0 && hoka === 0;
}
const walk = (steps, fn) => { for (const e of steps ?? []) { if (!e || typeof e !== 'object') continue; fn(e); for (const k of ['then', 'else', 'do', 'steps', 'onSuccess', 'onFailure']) if (Array.isArray(e[k])) walk(e[k], fn); } };

/** 呪文1つの使い方。定義の物は書き換わらないので、1度だけ読む */
export function specOf(m, def) {
  let sp = cache.get(def);
  if (sp) return sp;
  const t = m.spellTarget.targetSpecOf(def), steps = m.spellG7.stepsOf(def), cellsPick = m.spellG7.cellsPickOf(def);
  const needsCell = m.spell.needsCell(def.area ? { ...def, effect: def.effect?.filter((e) => e.type !== 'placeField') } : def);
  const reach = t.rangeCells ?? (rangeOf(def) === FAR ? FAR : null); // 規則は「無制限」を距離なしと読む。頭脳は大きい数で持ち、「分からない」と区別する
  let area = null;
  const rangeText = def.targeting && 'range' in def.targeting ? def.targeting.range : def.range;
  const onSelf = typeof rangeText === 'string' && nfkc(rangeText) === '自身';
  if (def.area) area = { shape: shapeOf(def.area.shape) ?? 'circle', size: Number(def.area.size ?? 1), onSelf, declared: true };
  else if (!cellsPick) {
    const text = nfkc(`${def.targeting?.target ?? ''} ${def.target ?? ''}`), r = /自身(?:を中心に|の周囲)半?径?(\d+)マス/.exec(text);
    if (r) area = { shape: 'circle', size: Number(r[1]), onSelf: true };
    else if (/射程内/.test(text) && t.rangeCells !== null) area = { shape: 'circle', size: t.rangeCells, onSelf: true, byRange: true };
  }
  const plain = (def.modes ?? []).length === 0 && ((def.effect ?? []).some((e) => e.target === 'target' || e.target === 'each_target') || (def.effect ?? []).length === 0 && !def.script);
  const kind = t.kind === 'none' && plain ? 'single' : t.kind;
  let harmful = false; try { harmful = !!m.spellMLight.dealsDamage(def); } catch { /* 読めない物は害なしとして扱う */ }
  let hurts = harmful, helps = false, jibun = false;
  walk(steps, (e) => {
    const me = /caster|self/.test(String(e.target ?? '')), d = parseInt(e.delta, 10) || 0;
    if (e.type === 'status') { const own = /caster|self/.test(String(e.target ?? '')); const na = nfkc(e.id ?? e.name); if (!own) { if (!HARMFUL.has(na) && warui(def, na)) WARUI.add(na); hurts = hurts || HARMFUL.has(na) || WARUI.has(na); } }
    if (e.type === 'heal' || e.type === 'barrier') { if (me) jibun = true; else helps = true; } // 撃った本人が治るだけの物(《簒奪の杯》)は、狙った相手を助けていない
    if (!me && (e.type === 'resist' && d > 0 || e.type === 'mp' && d < 0 || e.type === 'castLockExtend')) hurts = true; // 相手の術式抵抗を増やす、MPを削る、黙りを延ばす
    if (e.type === 'effect' && e.kind === 'debuff') hurts = true;
    if (e.type === 'effect' && e.kind === 'buff' && !/caster|self/.test(String(e.target ?? ''))) helps = true;
  });
  if (jibun && !hurts) helps = true;
  const kizu = harmful && !(def.modes ?? []).length && steps.some((e) => e.type === 'damage' && (e.target === undefined || e.target === 'target'));
  const tele = steps.find((e) => e.type === 'move' && (e.mode === 'teleport' || e.mode === 'walk' && e.target === 'caster') && typeof e.distance === 'number');
  sp = {
    tekidake: tekiDake(steps), kind, count: t.kind === 'none' && plain ? 1 : Math.max(1, t.count || 1), side: t.side, excludeSelf: t.excludeSelf, range: reach,
    area, cellsPick, needsCell, cellRange: needsCell ? (tele ? tele.distance : reach) : null, harmful, hurts, helps, kizu,
    modes: (def.modes ?? []).map((x) => ({ id: x.id, effect: x.effect ?? [], spec: m.spellTarget.parseTargetSpec(x.target ?? def.target, x.range ?? def.range, false) })),
    modeCount: def.modeCount ?? 1, modeUpTo: def.modeUpTo === true, paired: hasKw(def, '対唱'),
    flash: hasKw(def, '刹那'), quick: hasKw(def, '瞬唱'), counter: hasKw(def, '相殺'), contest: hasKw(def, '対抗可能'), echo: hasKw(def, '反響'),
    overflow: kwNum(def, '超過'), usesX: !!m.spellCost.usesX(def), xRange: def.xRange ?? null, allocationTotal: def.allocationTotal ?? null,
    carries: steps.some((e) => e.type === 'carryHandOver'), weaponTarget: !!m.spellTarget.hasWeaponEnchant(def), attackTarget: steps.some((e) => e.type === 'normalAttack' && e.target === undefined),
    stackPick: !!m.spell.needsStackPick(def), healOnly: (def.effect ?? []).length > 0 && !(def.modes ?? []).length && def.effect.every((e) => e.type === 'heal'), healAdd: Number(/^X\+(\d+)$/.exec(String(def.effect?.[0]?.dice ?? ''))?.[1] ?? 0),
    anchor: m.spellG7.usesAnchor?.(def) ? def.anchor ?? { range: 6, targetWithin: 4 } : null, responds: !!def.respondsTo || !!def.interrupt, interruptOnly: !!def.interrupt || !!def.respondsTo || !!def.reaction,
    reaction: !!def.reaction, shed: def.extraCost?.shed && !def.extraCost.shed.random ? def.extraCost.shed.n : 0,
    allEngraving: def.allEngraving === true || hasKw(def, '全印活性'), path: cellsPick?.kind === 'path', mp: typeof def.mp === 'number' ? def.mp : 0,
    resist: typeof def.resist === 'number' ? def.resist : 1, castRounds: def.castRounds ?? 0, targetMin: def.castWithoutTargetIfNone ? 0 : def.targetMin ?? null,
  };
  cache.set(def, sp);
  return sp;
}

/** 敵に付ける物だと、固有効果の文から分かった状態の名前 */
export const WARUI = new Set();
/** その状態の文が、付けられた者の損を書いているか */
function warui(def, na) {
  const t = nfkc(def.uniqueEffectText ?? ''), i = t.indexOf(`[${na}]`); if (i < 0) return false; const j = t.slice(i + 1).search(/\n\s*\[[^\]]+\]\s*\n/), x = j < 0 ? t.slice(i) : t.slice(i, i + 1 + j);
  return /装甲-\d|技能ロールに-\d|を対象とする攻撃[^。]*\+\d+%|宣言できず|術者が決める|ダメージを受ける|命中した時、その攻撃を行った者は/.test(x);
}
export const HARMFUL = new Set(['火傷', '麻痺', '気絶', '拘束', '朦朧', '盲目', '恐怖', '炎上', '疲労', '燃焼', '帯電', '沈黙', '鈍足', '出血', '毒', '熱波', '燻風', '黒砂', '深層黒砂', '渇き', '深き渇き', '逆視', '侵食', '誤認', '錯誤', '時の砂', '綻び', '誘蛾灯', '楔標', '緋鎖', '呪印', '食い込み']);
/** 状態異常1つぶんの、ざっくりした値打ち(HPの点に直した物) */
export const STATUS_WORTH = { 帯電: 0.8, 燃焼: 1.6, 出血: 1.2, 毒: 1.6, 鈍足: 0.5, 朦朧: 3.5, 麻痺: 9, 気絶: 9, 拘束: 3.5, 盲目: 3, 恐怖: 2.5, 沈黙: 3, 侵食: 1.5, 熱波: 1.2, 燻風: 1, 黒砂: 1, 火傷: 1, 疲労: 1, 渇き: 1 };
/** 付いている物の名前。盤の上では [帯電] のように括弧つきで入っているので、括弧を外してから比べる */
export const naOf = (t) => nfkc(t).replace(/[[\]]/g, '');
export { walk, nfkc };
