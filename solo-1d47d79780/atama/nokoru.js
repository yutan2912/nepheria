// 呪文・武器・装備・技能の1つが、使った後に残す物の名前。駒に付く効果(緋鎖、帯電など)と、場に残る物(水源、潮溜まりなど)。
// 頭脳と編集の画面の両方が読む。重い物は読み込まない(ほかのファイルを1つも読まない)。
//   nokoru(def) → [{ na, kata, dare, haba, jibun, kasane, warui }]   def は、辞書の生の定義でも、対戦の場面の中の定義でも、技1つ(rules.activated[] の1つ)でも、同じ答えになる
//     na     名前。対戦の場面の名前(actor.effects[].name、s.placed の name)から、[ ] を外した字
//     kata   'tsuki' 駒に付く効果 / 'oki' 場に残る物
//     dare   付く相手の並び。'me' 使った本人 / 'ally' ほかの味方 / 'foe' 敵。oki では、いつも空。だれにでも掛けられる物は、良い効果なら me と ally、悪い効果なら foe
//     haba   oki が効く広さ。その物の在るマス(cells)から数えて、何マス以内か。上だけなら 0。tsuki では、いつも 0
//     jibun  oki のうち、使った本人だけが得をする物(水源、影武者、窓)。頭脳も、自分の分だけを見る
//     kasane tsuki のうち、同じ人に2つ以上重なる物(帯電など)。「いくつ以上」を選べる
//     warui  付いた人に悪い効果か
//   JOUTAI → [{ na, warui, setsumei }]       標準の状態異常。よく出る順(標準の状態に、良い物は無い)
//   JOUTAI_HOKA → 同じ形。めったに出ない11個
// 載せない物: 装備を着けている間ずっと付く効き目(場面では standing)、障壁(名前でなく量で見る)、隠密(駒の印で、付いている効果の一覧に入らない)、
//   ほかの呪文を写す・状態を移す物(名前が、その時の相手の呪文や状態で変わる)、武器の名前が入る物(活性結晶(剣) など)。
// 辞書の全部での比べは 試す/genri/nokoru/

/** 場面の名前から [ ] などを外す */
export const naDake = (t) => String(t ?? '').replace(/[[\]『』「」]/g, '').trim();

/** 標準の状態異常。よく出る順(対戦の記録、敵の荷物、辞書の呪文と品に出る数から)。説明は、公開版の辞書の文を短くした物 */
export const JOUTAI = [
  { na: '帯電', warui: true, setsumei: '感電のダメージを受けると、付いている数だけ余分に受けて、消える' },
  { na: '出血', warui: true, setsumei: '攻撃するたび、自分から歩くたびに、付いている数だけダメージを受けて、数が半分になる' },
  { na: '拘束', warui: true, setsumei: '歩けず、回避できない。近接攻撃も、力の対抗に勝たないと出せない' },
  { na: '燃焼', warui: true, setsumei: 'ラウンドの終わりに、付いている数だけダメージを受ける。その後、数が半分になる' },
  { na: '朦朧', warui: true, setsumei: '自分のターンに、移動と行動のどちらか片方しかできない' },
  { na: '鈍足', warui: true, setsumei: '歩ける距離が、付いている数だけ減る。全力移動は減らない' },
  { na: '恐怖', warui: true, setsumei: '付けた相手に近づけない。その相手への武器の攻撃が当たりにくい' },
  { na: '盲目', warui: true, setsumei: '相手が見えない。〈聞き耳〉に成功しないと狙えず、回避もできない' },
  { na: '気絶', warui: true, setsumei: '何もできない。近接攻撃は必ず当たる' },
  { na: '沈黙', warui: true, setsumei: '呪文を唱えるたびに、POWの対抗に勝たないと唱えられない' },
  { na: '麻痺', warui: true, setsumei: '攻撃も呪文も移動もできない。近接攻撃は必ず当たる' },
  { na: '毒', warui: true, setsumei: 'ラウンドの終わりに、付いている数だけダメージを受ける。その後、数が1減る' },
];
/** ほかの状態異常(規則の「固有状態異常」)。決まった呪文や武器だけが付けるので、めったに出ない。その呪文や武器の nokoru にも出る */
export const JOUTAI_HOKA = [
  { na: '燻風', warui: true, setsumei: 'ラウンドの終わりに、2点のダメージを受ける' },
  { na: '熱波', warui: true, setsumei: 'ラウンドの終わりに、3点のダメージを受ける。受けるダメージも2点ずつ増える' },
  { na: '黒砂', warui: true, setsumei: '武器の攻撃が当たりにくい(-15%)' },
  { na: '深層黒砂', warui: true, setsumei: '武器の攻撃が当たりにくく(-25%)、歩ける距離が1マス減る' },
  { na: '渇き', warui: true, setsumei: '自分のターンの始めに、CONの判定に失敗すると1点のダメージを受ける' },
  { na: '深き渇き', warui: true, setsumei: '自分のターンの始めに、2点のダメージを受ける' },
  { na: '時の砂', warui: true, setsumei: 'ラウンドの終わりごとに数が1減り、0になった時に3d6点のダメージを受ける' },
  { na: '逆視', warui: true, setsumei: '武器の攻撃がとても当たりにくい(-50%)' },
  { na: '侵食', warui: true, setsumei: '武器の攻撃が当たりにくく(-30%)、装甲が5減る' },
  { na: '誤認', warui: true, setsumei: '次の攻撃の相手を、付けた人が決めた別の相手に変えられる' },
  { na: '錯誤', warui: true, setsumei: '攻撃の相手が、敵味方の区別なく決まる' },
];

const na1 = (t) => new Set(t.split(' '));
/** 数が重なる状態(規則の辞書で、数値を持つ物) */
const KAZU = na1('帯電 燃焼 出血 拘束 鈍足 朦朧 盲目 恐怖 沈黙 気絶 麻痺 毒 熱波 燻風 黒砂 深層黒砂 渇き 深き渇き 時の砂 逆視 侵食 錯誤 疲労 焼印 残燼 号令 預かり 重心 土置き 晶鱗 煤煙 朱入れ 清書 墨滲み 残像');
/** 悪い状態と、良い状態。どちらにも無い名前(遊ぶ人が作った荷物の状態など)は、だれに付けるかで決める */
const WARUI = na1('帯電 燃焼 出血 拘束 鈍足 朦朧 盲目 恐怖 沈黙 気絶 麻痺 毒 熱波 燻風 黒砂 深層黒砂 渇き 深き渇き 時の砂 逆視 侵食 錯誤 誤認 疲労 焼印 残燼 煤煙 朱入れ 墨滲み 鐘標 綻び 誘蛾灯 楔標 緋鎖 呪印 食い込み ヴァーシュの印 支配 衆目の檻 一人舞台 ソルヴェ 前の持ち主と取り違えられている');
const YOI = na1('颶風 鉄の呼吸 無拍子 紙一重 刃止め 磐石 錨 久遠の狙撃 励鋒 煙隠れ ボディ・ワープ 宇宙の蜜酒 魔化 玻璃の匣 号令 預かり 重心 土置き 晶鱗 清書 残像');

/** 定義に名前が書いてなく、規則が決まった名前で付ける物。手順の型 → 残る物の並び。t はだれに付くか(書いてなければ、手順の的) */
const KIMARI = {
  replenish: () => [{ na: '完備', kasane: true, moto: 'caster' }], promptRoll: () => [{ na: 'プロンプター' }], kindle: () => [{ na: '留め火', t: 'caster' }, { na: '燃焼', t: 'hostile', kasane: true, warui: true }], guardOpen: () => [{ na: '傘を開いている', t: 'caster' }],
  boostSummon: () => [{ na: '活性結晶', t: 'ally' }], ironAdvance: (e) => [{ na: e.effectName ?? '鉄騎の進軍', t: 'caster' }], armorSiphon: ({ id = 'ソルヴェ' }) => [{ na: id, t: 'hostile', warui: true }, { na: `${id}(装甲)`, t: 'ally' }],
  suspendItem: (e) => [{ na: e.name ?? '停止', warui: true }], placeWindows: () => [{ na: '窓', oki: true, jibun: true }], markHitVs: (e) => [{ na: e.name ?? '刮目', t: 'attacker' }],
  drive: ({ status = '追い込み', markerName, anchor }) => [{ na: status, t: 'hostile', warui: true }, ...(anchor === 'adjacentEmptyCell' ? [{ na: markerName ?? `${status}の目印`, oki: true }] : [])],
};
/** 手順でなく、欄として書いてある物。武器の溜めが満ちた時、障壁が傷を肩代わりした時に、相手に付く状態 */
const RAN = new Set(['hitCounter', 'onAbsorb']);
/** 場に置く手順と、効く広さ。中に入って効く物は 0、上に立てない物(柱、壁、関門)は隣から数えて 1 */
const OKU = { placeZone: 0, placeField: 0, placeVortex: 0, placeAura: 0, placeStructure: 1, placeBlock: 1, placeConstructs: 1 };
/** 同じ人に2つ並ばない効果か。重ねない書き方の物、次に使うまでに消える物、もう在る間は使えない物、相殺の呪文(行動権を使うので、次の自分のターンまで唱え直せない)の自分に付く物 */
const SUGU = /^(?:thisTurn|currentTurn|thisRound|untilOwnNextTurnStart|1R)$/, sugu = (d) => (typeof d === 'number' ? d <= 1 : typeof d === 'object' && d ? d.rounds === 1 || SUGU.test(String(d.type)) : SUGU.test(String(d)));
const hitotsu = (e, c) => !!(c.ikkai || e.unique || e.maxStacks === 1 || e.replaceSame || e.renew || e.grantOnce || e.castMod?.nextCastOnly || c.aisai && e.duration === 'untilOwnNextTurnEnd' || sugu(e.duration) && !e.fromNextRound || c.jouken?.includes(`!self-has-effect:${e.name}`));
/** 良し悪しが「その他」の効果で、付いた人が損をする中身か */
const son = (e) => /"type":"(?:hp|san|mp)","target":"(?:caster|self)","delta":"?-|"type":"damage","target":"(?:caster|self)"/.test(JSON.stringify([e.triggers, e.onRemove]));

/** 的の書き方から、だれに掛ける物か。だれにでも掛けられるなら null */
function matoOf(d, moto) {
  if (d.target && typeof d.target === 'object') return { hostile: ['foe'], ally: ['me', 'ally'], self: ['me'] }[d.target.who] ?? null;
  const t = `${d.targeting?.target ?? d.target ?? ''}`.normalize('NFKC').trim(); if (!t && !d.targetSide) return moto; if (/敵味方/.test(t)) return null;
  if (d.targetSide === 'hostile' || /敵/.test(t)) return ['foe']; if (d.targetSide === 'ally' || /味方/.test(t)) return /自身(?:を除く|以外)/.test(t) ? ['ally'] : ['me', 'ally'];
  return t === '自身' ? ['me'] : null;
}

const memo = new WeakMap(), KARA = [];
/** 使った後に残す物の並び。無ければ空。覚えている並びをそのまま返すので、受け取った方で書き換えない */
export function nokoru(def) {
  if (!def || typeof def !== 'object') return KARA; let o = memo.get(def); if (o) return o; o = []; memo.set(def, o);
  const honnin = /"type":"bodyDoubleBind"/.test(JSON.stringify(def.effect ?? '')); // 置いた物を、使った本人だけが使える(影武者)
  const bun = [def.uniqueEffectText, def.uniqueEffect, def.effectText, def.effect, def.skillText].filter((x) => typeof x === 'string').join('\n').normalize('NFKC'), vars = {};
  const tasu = (x) => {
    const na = naDake(x.na); if (!na) return; const kata = x.oki ? 'oki' : 'tsuki', y = o.find((z) => z.na === na && z.kata === kata);
    if (y) { for (const d of x.dare ?? []) if (!y.dare.includes(d)) y.dare.push(d); y.kasane ||= !!x.kasane; y.haba = Math.max(y.haba, x.haba ?? 0); return; }
    o.push({ na, kata, dare: x.oki ? [] : [...x.dare], haba: x.haba ?? 0, jibun: !!x.jibun, kasane: !!x.kasane, warui: !!x.warui });
  };
  /** 手順の的 → だれに付くか。c は今読んでいる所(mato 選んだ的、mochi その効果を持っている人) */
  const dareOf = (t, warui, c) => {
    const s = t && typeof t === 'object' ? JSON.stringify(t) : String(t ?? 'target'); if (s === 'caster') return ['me']; if (s === 'self' || s === 'holder') return c.mochi; if (/hostile|attacker|source/i.test(s)) return ['foe'];
    if (s === 'ally' || s === 'allyTargets') return ['ally']; if (s === 'allies' || s === 'friendlyTargets') return ['me', 'ally']; if (s === 'all') return ['me', 'ally', 'foe'];
    return vars[/^var:([^|]+)/.exec(s)?.[1]] ?? c.mato ?? (warui ? ['foe'] : ['me', 'ally']);
  };
  const joutai = (id, e, c) => { // 状態。数が重なるか、悪い物かは、規則の表から。表に無い名前は、定義の文と、付ける相手から
    const na = naDake(id), shiru = WARUI.has(na) || YOI.has(na), warui = shiru ? WARUI.has(na) : dareOf(e.target, true, c).every((x) => x === 'foe');
    tasu({ na, dare: dareOf(e.target, warui, c), kasane: KAZU.has(na) || !shiru && (typeof e.stacks === 'string' || e.stacks > 1 || bun.includes(`[${na}(X)]`)), warui });
  };
  const miru = (e, c) => {
    if (!e || typeof e !== 'object') return; if (Array.isArray(e)) { for (const x of e) miru(x, c); return; }
    const t = e.type; let naka = c;
    if (t === 'status' || t === 'statusUnless' || t === 'soloAct') joutai(e.id ?? e.name, e, c);
    else if (t === 'moveStatuses' && e.fallback) joutai(e.fallback.id, { stacks: e.fallback.stacks, target: e.to }, c);
    else if (t === 'effect' && e.aura?.anchor === 'cell') tasu({ na: e.name, oki: true, haba: e.aura.radius ?? Math.max(0, (e.aura.minDistance ?? 1) - 1) });
    else if (t === 'effect') { const warui = e.kind === 'debuff' || e.kind !== 'buff' && (WARUI.has(naDake(e.name)) || son(e)), dare = dareOf(e.target, warui, c); tasu({ na: e.name, dare, warui, kasane: !hitotsu(e, c) }); naka = { ...c, mochi: dare }; }
    else if (t === 'armNextShot' || t === 'weaponEnchant' || t === 'itemEnchant') { const dare = dareOf(e.target ?? (t === 'armNextShot' ? 'caster' : 'target'), false, c); tasu({ na: e.name, dare }); naka = { ...c, mochi: dare }; }
    else if (t === 'trigger') { const q = /near-cell:[^:]*:(\d+(?:\.\d+)?)/.exec(String(e.condition ?? '')); if (q) tasu({ na: e.name, oki: true, haba: Number(q[1]), jibun: true }); else if (e.name) tasu({ na: e.name, dare: dareOf(e.target ?? 'caster', false, c), kasane: true }); }
    else if (t in OKU) tasu({ na: e.name ?? def.name, oki: true, haba: OKU[t], jibun: honnin });
    else if (t === 'pickActors' && e.store) vars[e.store] = e.filter?.side === 'hostile' ? ['foe'] : e.filter?.side === 'ally' ? (e.filter.excludeSelf ? ['ally'] : ['me', 'ally']) : undefined;
    else if (t in KIMARI) for (const x of KIMARI[t](e)) tasu({ ...x, dare: dareOf(x.t ?? e.target ?? x.moto, !!x.warui, c) });
    for (const k in e) { const v = e[k]; if (!v || typeof v !== 'object' || k === 'modifiers' || k === 'filter') continue; if (RAN.has(k) && v.status) joutai(v.status, { ...v, target: 'attacker' }, c); if (k === 'unbridled') tasu({ na: v.name, dare: ['me'], kasane: (v.cap ?? 2) > 1 }); miru(v, k === 'onHit' || k === 'attack' ? { ...naka, mato: ['foe'] } : naka); }
  };
  const moto = { mato: matoOf(def, null), mochi: ['me'], ikkai: def.usageLimit?.max === 1, aisai: /相殺/.test(String(def.keywords ?? '')) }, yomu = (d, l, c) => { for (const k of l) if (d[k] && typeof d[k] === 'object') miru({ [k]: d[k] }, c); };
  yomu(def, ['effect', 'stages', 'attack', 'onHit', 'triggers', 'standing', 'weaponUnique', 'unbridled', 'snipe', 'raid', 'passive'], moto);
  for (const x of Array.isArray(def.modes) ? def.modes : []) yomu(x, ['effect'], { ...moto, mato: matoOf(x, moto.mato) });
  for (const r of [def, def.rules]) if (r && typeof r === 'object') { for (const a of [r.activated ?? []].flat()) yomu(a, ['effect', 'attack'], { ...moto, mato: matoOf(a, null), jouken: a.requires?.condition }); yomu(r, ['combatStart'], { ...moto, ikkai: true }); }
  if (def.rules) yomu(def.rules, ['standing', 'onHit', 'weaponUnique', 'use', 'ammo'], moto);
  return o;
}
