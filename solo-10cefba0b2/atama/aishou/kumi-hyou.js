import { yomu, heikin } from './shiki.js';
const kw = (d, t) => (d?.keywords ?? []).some((k) => String(k?.name ?? k).startsWith(t));
const suji = (v, X) => (typeof v === 'number' ? v : heikin(String(v ?? '0').replace(/X/g, String(X ?? 0))));
export const hpNo = (d, X) => { const c = d?.extraCost; if (!c) return 0; if (c.hp) return suji(c.hp, X); if (c.hpExpr) return suji(c.hpExpr, X ?? d.xRange?.max ?? 0); return 0; };
const hajime = (o) => ({ T: [], N: [], hp: 0, mp: 0, ken: 1, setsuna: false, masu: 99, kizu: 0, ...o });
const masuNo = (d) => { const r = d?.range, n = typeof r === 'number' ? r : parseInt(r, 10); if (Number.isFinite(n)) return n; return /接触/.test(String(r)) ? 1 : Number(/(?:半径|周囲)(\d+)マス/.exec(String(d?.target ?? ''))?.[1] ?? 0); };
const JU = new WeakMap(), JUX = new WeakMap();
const haraiJumon = (y, hp) => { const n = y.tayoru.find((q) => q.nani === 'hpPaid' && q.itsu === 'jumon' && q.shurui === 'tsuyosa'); return n ? Math.min(n.saidai ?? 99, hp) * (Number(n.ryou) || 1) : 0; };
export function teJu(d, X) {
  let r = X == null ? JU.get(d) : JUX.get(d)?.get(X); if (r) return r; const y = yomu(d), xm = X ?? d.xRange?.max ?? null, T = y.tsukuru.map((m) => (m.ryou === 'X' ? { ...m, ryou: xm ?? 1 } : m)), dmg = T.filter((m) => /^damage/.test(m.nani) && m.dare === 'teki').map((m) => Number(m.ryou) || 0);
  r = hajime({ t: 'cast', d, spellId: d.id, na: d.name, X, T, N: y.tayoru.filter((n) => !n.atarimae), hp: hpNo(d, X), mp: typeof d.mp === 'number' ? d.mp : 0, setsuna: kw(d, '刹那'), ken: kw(d, '刹那') ? 0 : 1, waru: kw(d, '瞬唱') || kw(d, '相殺') || !!d.reaction || !!d.interrupt && !kw(d, '刹那'), masu: masuNo(d), kizu: dmg.length ? Math.max(...dmg) + haraiJumon(y, hpNo(d, X)) : 0 });
  if (X == null) JU.set(d, r); else { let m = JUX.get(d); if (!m) JUX.set(d, m = new Map()); m.set(X, r); } return r;
}
const ATETA = new Map(), atetaT = (W, A) => { const l = [...(W.onHit?.steps ?? []), ...(W.kind === 'melee' ? W.unique?.onMeleeHit ?? [] : []), ...(A?.effects ?? []).filter((e) => !e.suspended && e.onHit && (e.onHit.kinds ?? [W.kind]).includes(W.kind) && !(e.onHit.weaponOnly && W.unarmed)).flatMap((e) => e.onHit.steps ?? [])]; if (!l.length) return []; const kg = JSON.stringify(l); let r = ATETA.get(kg); if (!r) ATETA.set(kg, r = yomu({ name: W.name, mp: 0, target: '敵対者1体', targetSide: 'hostile', effect: l }).tsukuru.filter((m) => /^status:/.test(m.nani)).map((m) => ({ ...m, ateta: true }))); return r; };
export const teBuki = (W, A) => hajime({ t: 'atk', W, weaponId: W.id, na: W.name, T: [{ nani: 'buki', dare: 'jibun', kinds: [W.kind], skill: W.skill, tsuujou: true }, ...yomu({ ...W, unique: W.unique }).tsukuru, ...atetaT(W, A)], N: [{ nani: 'fuyo', dare: 'jibun', muki: 'saki', shurui: 'tsuyosa' }], masu: typeof W.range === 'number' ? W.range : W.kind === 'melee' ? 1.5 : masuNo(W) || 8, kizu: heikin(W.damageDice) + (Number(W.damageBonus) || 0), sude: !!W.unarmed });
export const teWaza = (a, itemId, na) => { const y = yomu({ mp: a.cost?.mp ?? 0, keywords: a.cost?.action ? [] : ['刹那'], effect: a.effect ?? [], name: a.name, target: a.target?.who === 'hostile' ? '敵対者1体' : a.target?.who === 'ally' ? '味方1体' : '自身', targetSide: a.target?.who === 'hostile' ? 'hostile' : a.target?.who === 'ally' ? 'ally' : undefined }); const T = [...y.tsukuru]; if (a.attack) T.push({ nani: 'buki', dare: 'jibun', kinds: ['melee'], skill: a.attack.weaponSkill, tsuujou: false }, ...(a.attack.damageSub ?? []).map((q) => ({ nani: 'damage:' + q, dare: 'teki', ryou: 5.5, kata: 'waza', hitori: true })));
  return hajime({ t: 'act', itemId, na: a.name ?? na, T, N: y.tayoru.filter((n) => !n.atarimae), mp: a.cost?.mp ?? 0, ken: a.cost?.action || a.attack && !a.attack.noAction ? 1 : 0, setsuna: !a.cost?.action, masu: a.range ?? 0, shina: !!a.cost?.consume, kizu: Math.max(0, ...T.filter((m) => /^damage/.test(m.nani)).map((m) => Number(m.ryou) || 0)) }); };
const IDOU = hajime({ t: 'move', na: '歩く', ken: 0, setsuna: true, T: [{ nani: 'idou', dare: 'jibun', aruki: true }], masu: 0 }), GENKAI = hajime({ t: 'limit', na: '限界詠唱', ken: 0, setsuna: true, T: [{ nani: 'castLock', dare: 'jibun' }] });
export const wazaNo = (A, c) => { const e = (A.equipment ?? []).find((q) => q.item?.id === c.itemId); if (!e) return null; const f = A.effects.find((x) => x.id === e.effectIds?.[c.eff ?? 0]); return f?.activated?.[c.index ?? 0] ?? null; };
export function teNo(s, A, c) {
  if (c.t === 'cast') { const d = s.spells[c.spellId]; if (!d) return null; const r = { ...teJu(d, c.x) }; r.c = c; return r; }
  if (c.t === 'atk') { const W = A.weapons.find((w) => w.id === c.weaponId); return W ? { ...teBuki(W, A), c } : null; }
  if (c.t === 'act') { const a = wazaNo(A, c); return a ? { ...teWaza(a, c.itemId), c } : null; }
  if (c.t === 'move') return { ...IDOU, c }; if (c.t === 'limit') return { ...GENKAI, c }; return null;
}
export const motte = (s, A) => [...(A.spells ?? []).map((id) => s.spells[id]).filter(Boolean).map((d) => teJu(d)), ...A.weapons.map((w) => teBuki(w, A)), ...(A.equipment ?? []).flatMap((e) => (e.effectIds ?? []).flatMap((id, i) => (A.effects.find((x) => x.id === id)?.activated ?? []).map((a, j) => ({ ...teWaza(a, e.item.id, e.item.name), eff: i, index: j })))), IDOU, GENKAI];
export const arukiNo = (A) => (A ? Math.max(0, 2 + (A.effects ?? []).filter((e) => !e.suspended).flatMap((e) => e.modifiers ?? []).filter((m) => m.stat === 'move.distance' && (m.layer ?? 'add') === 'add').reduce((t, m) => t + (Number(m.value) || 0), 0)) : 3);
export const ashi = (d) => { const o = ashiAtsume(d?.effect, { masu: 0, tasu: [], bai: [], kawari: false, irekae: false }); return o.irekae ? { kata: 'irekae', masu: 0 } : o.masu ? { kata: o.kawari ? 'kawari' : 'hashiru', masu: o.masu } : o.tasu.length ? { kata: 'tasu', masu: Math.min(...o.tasu), mizu: Math.max(...o.tasu) } : o.bai.length ? { kata: 'bai', masu: Math.max(...o.bai) } : null; };
const ashiAtsume = (l, o) => { for (const e of Array.isArray(l) ? l : []) { if (!e || typeof e !== 'object') continue; if (e.type === 'swap') o.irekae = true; if (e.type === 'move' && e.target === 'caster') { o.masu = Math.max(o.masu, Number(e.distance) || 0); if (e.addMoveRightBonus) o.kawari = true; } if (e.type === 'effect' && e.target === 'caster') for (const m of e.modifiers ?? []) if (m.stat === 'move.distance' && m.value > 0) (m.layer === 'mul' ? o.bai : o.tasu).push(Number(m.value)); for (const k of ['then', 'else', 'steps', 'do', 'effect']) ashiAtsume(e[k], o); } return o; };
const ashiNaga = (t, x) => { const q = ashi(t?.d); if (!q) return x.aruki; return q.kata === 'kawari' ? Math.max(x.aruki, q.masu) : q.kata === 'irekae' ? x.aruki + (x.mae ?? 0) : q.kata === 'bai' ? x.aruki * q.masu : x.aruki + (q.kata === 'tasu' && x.mizu ? q.mizu : q.masu); };
const madoIru = (kyori, b, x) => kyori > b.masu + 2 * x.aruki + 0.05 && kyori <= b.masu + 9.05;
const T = (t, re, dare) => t.T.some((m) => re.test(m.nani) && (!dare || dare.includes(m.dare))), Tn = (t, re, dare) => t.T.filter((m) => re.test(m.nani) && (!dare || dare.includes(m.dare))).reduce((v, m) => Math.max(v, Number(m.ryou) || 0), 0);
const N = (t, re, f) => t.N.find((n) => re.test(n.nani) && (!f || f(n)));
const JIBUN = ['jibun', 'nakama', 'dare'], TEKI = ['teki', 'dare', 'ba'];
export const kake = (d, yomi) => { const l = JSON.stringify(d?.effect ?? []), i = l.indexOf(yomi); if (i < 0) return null; const st = /"store":"([^"]+)"/.exec(l.slice(i))?.[1], m = new RegExp(`"type":"calcVar","from":"${st}"([^}]*)`).exec(l)?.[1] ?? ''; return { mul: Number(/"mul":(\d+(?:\.\d+)?)/.exec(m)?.[1] ?? 1), max: Number(/"max":(\d+)/.exec(m)?.[1] ?? 99) }; };
const meichuu = (d) => { const j = JSON.stringify([d?.effect ?? [], d?.effects ?? []]), m = /"hit":(\d+)/.exec(j) ?? /"stat":"hit[^"]*"[^}]*?"value":(\d+)/.exec(j) ?? /命中判定に\+(\d+)%/.exec(String(d?.uniqueEffectText ?? '')); return m ? Number(m[1]) / 100 : 0; };
const kougeki = (t) => t.t === 'atk' || T(t, /^damage/, TEKI) || t.t === 'cast' && T(t, /^buki$/), kinsetsu = (t) => t.T.some((m) => m.nani === 'buki' && (m.kinds ?? ['melee']).includes('melee') && m.skill !== '弓' && m.skill !== '投擲');
export const HATARAKI = {
  harau: { na: 'HPを払う手(行動権の要らない物)', au: (t) => t.hp > 0 && !t.ken && !t.waru },
  harauKen: { na: 'HPを払う手(どれでも)', au: (t) => t.hp > 0 && !t.waru },
  harauUtsu: { na: 'HPを払う、行動権の要る攻撃', au: (t) => t.hp > 0 && t.ken === 1 && !t.waru && kougeki(t) },
  haraiKizu: { na: '払ったHPで傷が増える攻撃', au: (t) => kougeki(t) && !!N(t, /^hpPaid$/, (n) => n.itsu === 'turn' && n.shurui === 'tsuyosa') && !T(t, /^status:緋鎖$/) },
  haraiKaifuku: { na: '払ったHPで回復が増える呪文', au: (t) => !kougeki(t) && T(t, /^hp$/, JIBUN) && !!N(t, /^hpPaid$/, (n) => n.itsu === 'turn' && n.shurui === 'tsuyosa') },
  hisa: { na: '払ったHPの半分を、ターンの終わりに敵へ返す印', au: (t) => T(t, /^status:緋鎖$/) },
  kenFueru: { na: '行動権を増やす手', au: (t) => T(t, /^right$/, ['jibun']) },
  kenKizu: { na: '行動権の要る攻撃', au: (t) => t.ken === 1 && !t.waru && kougeki(t) },
  shukketsu: { na: '[出血]を付ける手(行動権の要らない物)', au: (t) => T(t, /^status:出血$/, TEKI) && !t.ken && !t.waru },
  shukketsuDasu: { na: '[出血]を付ける手(どれでも)', au: (t) => T(t, /^status:出血$/, TEKI) && !t.waru },
  shukketsuKui: { na: '敵の[出血]で傷が増える攻撃', au: (t) => !!N(t, /^status:出血$/, (n) => n.muki === 'saki') && t.t === 'cast' },
  tsugiKinsetsu: { na: 'このターンの次の近接を強くする手', au: (t) => t.t === 'cast' && !t.ken && !!N(t, /^buki$/, (n) => n.itsu === 'turn' && n.muki === 'ato' && (n.kinds ?? []).includes('melee') && Number(n.ryou) > 0) },
  mizuKinsetsu: { na: '水の上で唱えると次の近接が当たりやすくなる手', au: (t) => t.t === 'cast' && !t.ken && !!N(t, /^buki$/, (n) => n.itsu === 'turn' && n.muki === 'ato') && !!N(t, /^zone:潮溜まり$/, (n) => n.dare === 'jibun') },
  kinsetsu: { na: '近接の攻撃', au: (t) => kinsetsu(t) && kougeki(t) || t.t === 'atk' && t.W?.kind === 'melee' },
  reihou: { na: '自分に[励鋒]を付ける手', au: (t) => T(t, /^status:励鋒$/, JIBUN) },
  soubi: { na: '装備の武器での攻撃', au: (t) => t.t === 'atk' && !t.sude || t.t === 'cast' && T(t, /^buki$/) },
  taiden: { na: '[帯電]を付ける手', au: (t) => T(t, /^status:帯電$/, TEKI) },
  kanden: { na: 'その場で感電の傷を出す手(武器に付ける物は入れない)', au: (t) => T(t, /^damage:感電$/, TEKI) && !T(t, /^fuyo$/) },
  modosu: { na: '自分の術式抵抗を戻す手', au: (t) => T(t, /^resistRecover$/, JIBUN) && t.t !== 'atk' },
  mizuAshi: { na: '自分の足元に[潮溜まり]を作る手', au: (t, x) => t.t === 'move' && !!x?.shiokeri || T(t, /^zone:潮溜まり$/) && t.T.some((m) => m.nani === 'zone:潮溜まり' && /^(jibun|erabu|caster)$/.test(m.doko ?? '')) },
  mizuModosu: { na: '足元の[潮溜まり]で術式抵抗が余計に戻る手', au: (t) => T(t, /^resistRecover$/, JIBUN) && !!N(t, /^zone:潮溜まり$/, (n) => n.dare === 'jibun') },
  mizuHiroge: { na: '敵の足元に[潮溜まり]を置く手', au: (t) => t.T.some((m) => m.nani === 'zone:潮溜まり' && (m.masu ?? 1) > 1 || m.nani === 'zone:潮溜まり' && m.mawari) },
  mizuZenin: { na: '[潮溜まり]の上の敵みんなに当てる手', au: (t) => !!N(t, /^zone:潮溜まり$/, (n) => n.dare === 'teki' && n.shurui !== 'tsuika') && kougeki(t) },
  hiku: { na: '敵を引き寄せる手', au: (t) => T(t, /^hiku$/, TEKI) && !t.waru },
  hikuDare: { na: '敵を引き寄せる手(敵が動いた時に自動で出る物も)', au: (t) => T(t, /^hiku$/, TEKI) },
  chikaiKizu: { na: '近くでしか当たらない攻撃', au: (t) => kougeki(t) && t.masu <= 3 && !(t.t === 'cast' && t.T.some((m) => m.nani === 'buki' && /弓|投擲/.test(m.skill ?? ''))) },
  yoruJu: { na: '自分が動く呪文と、足が伸びる呪文(行動権の要らない物)', au: (t) => t.t === 'cast' && !t.ken && !t.waru && !T(t, /^buki$/) && !!ashi(t.d) },
  yoruKen: { na: '敵へ走り込む呪文(行動権を使う物)', au: (t) => t.t === 'cast' && t.ken === 1 && T(t, /^idou$/, ['jibun']) && !!N(t, /^distance$/, (n) => n.shurui === 'jouken') },
  mpTsukau: { na: 'MPを使う手', au: (t) => t.mp > 0 && t.t === 'cast' && !T(t, /^mp$/, JIBUN) },
  mpModosu: { na: '自分のMPを戻す手', au: (t) => T(t, /^mp$/, JIBUN) && !t.shina && !kougeki(t) && t.T.some((m) => m.nani === 'mp' && !m.toki) && !N(t, /^fumble$/) },
  teikou2: { na: '術式抵抗を2上げる刹那', au: (t) => t.t === 'cast' && t.setsuna && typeof t.d?.mp === 'number' },
  genkai: { na: '限界詠唱', au: (t) => t.t === 'limit' },
  yasuiNaoshi: { na: 'MP2以下で、自分を立て直す呪文', au: (t) => t.t === 'cast' && t.ken === 1 && t.mp <= 2 && T(t, /^(mp|hp|resistRecover)$/, JIBUN) },
  fuchouwa: { na: '敵の装甲を下げ、敵に当たりやすくする手(行動権の要らない物)', au: (t) => !t.ken && T(t, /^debuff$/, ['teki']) && !!N(t, /^(buki|damage)$/, (n) => n.muki === 'ato' && n.shurui === 'tsuyosa') },
  soukou: { na: '敵の物理装甲を下げる手', au: (t) => T(t, /^debuff$/, ['teki']) && !!N(t, /^damage$/, (n) => n.muki === 'ato' && n.shurui === 'tsuyosa' && n.ryou >= 1) },
  nandomo: { na: '1回で何度も当てる攻撃', au: (t) => t.T.some((m) => m.nani === 'buki' && (Number(m.ryou) || 1) >= 2) },
  butsuri: { na: '武器か手足の攻撃', au: (t) => t.t === 'atk' || t.t === 'cast' && T(t, /^buki$/) },
  okimono: { na: '近くに居ると、自分のターンの始めにHPとMPと術式抵抗が戻る物を置く手', au: (t) => t.t === 'cast' && !!N(t, /^near\.okimono$|^near$/) && T(t, /^(mp|hp|resistRecover)$/, JIBUN) },
  machiyoi: { na: '通った味方のHPが戻る場を置く手', au: (t) => T(t, /^field:待宵$/) },
  ugoku: { na: '歩くか、動く呪文', au: (t) => t.t === 'move' || t.t === 'cast' && !t.ken && T(t, /^idou$/, ['jibun']) },
  kare: { na: 'MPが少ないほど安く撃てる攻撃', au: (t) => kougeki(t) && !!N(t, /^mpLow$/, (n) => n.shurui === 'yasuku') },
  suteru: { na: '覚えている呪文を捨てて、そのMPの分だけ傷にする攻撃', au: (t) => kougeki(t) && !!N(t, /^shed$/, (n) => n.shurui === 'tsuyosa') },
  hankyou: { na: '同じ呪文をもう1度、行動権なしで撃てる攻撃', au: (t) => t.t === 'cast' && kw(t.d, '反響') && kougeki(t) },
  kuon: { na: '離れているほど単体の攻撃が強くなる印(行動権の要らない物)', au: (t) => T(t, /^status:久遠の狙撃$/) && !t.ken },
  tantai: { na: '敵1人を狙う攻撃の呪文', au: (t) => t.t === 'cast' && !t.waru && !/×|最大|すべて|周囲/.test(String(t.d?.target ?? '')) && t.T.some((m) => /^damage/.test(m.nani) && m.hitori && m.kata !== 'buki' && m.dare === 'teki') },
  mado: { na: '窓を開ける手', au: (t) => T(t, /^zone:窓$/) || t.t === 'act' && /窓/.test(t.na ?? '') },
  yokeru: { na: '敵の攻撃を避けた事', au: () => false },
  oroshi: { na: '避けた後に強くなる攻撃', au: (t) => kougeki(t) && !!N(t, /^dodged$/) },
  harauDokodemo: { na: 'HPを払う手(払ったHPの合計が10要る物は入れない)', au: (t) => t.hp > 0 && !N(t, /^hpPaid$/, (n) => n.itsu === 'combat') },
  goukei10: { na: '戦いで払ったHPの合計が要る攻撃', au: (t) => kougeki(t) && !!N(t, /^hpPaid$/, (n) => n.itsu === 'combat') },
  fuyo: { na: '武器に効果を付ける手', au: (t) => t.t === 'cast' && T(t, /^fuyo$|^status:(鉄の呼吸|魔化)$/) },
  mouIkkai: { na: '通常攻撃を1回増やす付与', au: (t) => T(t, /^status:ボディ・ワープ$/) },
  osu: { na: '敵を押す手', au: (t) => T(t, /^osu$/, ['teki']) && !t.waru },
  tooiKizu: { na: '離れているほど強い攻撃', au: (t) => kougeki(t) && !!N(t, /^distance$/, (n) => n.shurui !== 'jouken') },
  kusabi: { na: '[楔標]を付ける手', au: (t) => T(t, /^status:楔標$/) },
  kusabiKui: { na: '[楔標]で強くなる呪文', au: (t) => t.t === 'cast' && !!N(t, /^status:楔標$/, (n) => n.muki === 'saki' && (n.tsukau || n.shurui === 'jouken')) },
  moyasu: { na: '[燃焼]を付ける手', au: (t) => T(t, /^status:(燃焼|焼印|残燼)$/) },
  moyasuKui: { na: '[燃焼]や[焼印]が付いた敵に強い手', au: (t) => !!N(t, /^status:(燃焼|焼印|残燼)$/, (n) => n.muki === 'saki' && n.dare !== 'jibun') },
  tateru: { na: '石柱などを置く手', au: (t) => T(t, /^construct$/) },
  tateruKui: { na: '石柱などを使う攻撃', au: (t) => !!N(t, /^construct$/, (n) => n.muki === 'saki' && (n.dare === 'jibun' || !!n.doko)) && !N(t, /^construct$/, (n) => n.dare === 'teki') && kougeki(t) },
  toraeru: { na: '[拘束]を付ける手', au: (t) => T(t, /^status:拘束$/) },
  toraeruKui: { na: '[拘束]の付いた敵に強い手', au: (t) => !!N(t, /^status:拘束$/, (n) => n.muki === 'saki') },
  taiden4: { na: '[帯電]をたくさん付ける手', au: (t) => Tn(t, /^status:帯電$/, TEKI) >= 3 },
  ukeru: { na: '狙われた時にHPを払って障壁で受ける手', au: (t) => t.waru && t.hp > 0 && T(t, /^barrier$/, JIBUN) },
  waruYoke: { na: '避けるか、当たらない所へ逃げる割り込み', au: (t) => t.waru && T(t, /^(dodge|idou)$/, ['jibun']) || T(t, /^status:(無拍子|紙一重)$/) },
  hikiukeru: { na: '味方への攻撃を自分が引き受ける割り込み', au: (t) => t.waru && (!!N(t, /^enemyHit$/, (n) => n.dare === 'mikata') && /引き受け|肩代わり|代わりに受け|対象を自身/.test(String(t.d?.effectText ?? '')) || /その攻撃の対象を(自身|選んだ味方)に変/.test(String(t.d?.effectText ?? ''))) },
  kesu: { na: '敵の呪文を消す割り込み', au: (t) => T(t, /^counterSpell$/) || /その呪文を打ち消す/.test(String(t.d?.effectText ?? '')) },
  watasuMP: { na: '味方のMPか術式抵抗を戻す手', au: (t) => T(t, /^(mp|resistRecover)$/, ['mikata', 'nakama']) && !t.waru },
  watasuHP: { na: '味方のHPを戻す手', au: (t) => T(t, /^hp$/, ['mikata', 'nakama']) && !t.waru },
  watasuShouheki: { na: '味方に障壁を張る手', au: (t) => T(t, /^barrier$/, ['mikata', 'nakama']) },
  watasuReihou: { na: '味方に[励鋒]を渡す手', au: (t) => T(t, /^status:励鋒$/, ['mikata', 'nakama']) },
  watasuFuyo: { na: '味方の武器に効果を付ける手', au: (t) => t.t === 'cast' && T(t, /^fuyo$/, ['mikata', 'nakama']) },
  henrei: { na: '殴られた分を敵へ返す付与', au: (t) => t.t === 'cast' && T(t, /^effect:返礼$/) },
  jibunKaifuku: { na: '自分のHPを戻す手(払ったHPで増えない物)', au: (t) => t.t === 'cast' && !t.waru && !kougeki(t) && T(t, /^hp$/, JIBUN) && !N(t, /^hpPaid$/) },
  kakusu: { na: '敵の目を塞いで、味方をみんな隠す手', au: (t) => T(t, /^kakureru$/, ['nakama', 'mikata']) && T(t, /^status:盲目$/, TEKI) },
  nerai: { na: '敵の狙いを1人に絞る手', au: (t) => t.t === 'cast' && T(t, /^(nerai|status:誘蛾灯)$/) },
  kekkai: { na: '敵の当たりと傷を下げる場を敷く手', au: (t) => T(t, /^field:旧き印の結界$/) },
  taidenHajime: { na: '[帯電]の無い敵にも、[帯電]を付けられる手', au: (t) => T(t, /^status:帯電$/, TEKI) && !N(t, /^status:帯電$/, (n) => n.shurui === 'tsuika') },
  moyasuHajime: { na: '燃えていない敵にも、[燃焼]を付けられる手', au: (t) => T(t, /^status:(燃焼|焼印|残燼)$/) && !N(t, /^status:(燃焼|焼印|残燼)$/, (n) => n.shurui === 'jouken' && n.dare !== 'jibun') },
  fuyoJibun: { na: '自分の武器に効果を付けられる手', au: (t) => t.t === 'cast' && T(t, /^fuyo$|^status:(鉄の呼吸|魔化)$/) && !/自身を除く|自身以外/.test(String(t.d?.target ?? '')) },
  kusabiJu: { na: '[楔標]を付ける呪文', au: (t) => t.t === 'cast' && T(t, /^status:楔標$/) },
  reihouTorikae: { na: '味方の[励鋒]を、次の一撃に取り替えられる手', au: (t) => !!N(t, /^status:励鋒$/, (n) => n.dare === 'mikata' && n.shurui === 'tsuika') && !!N(t, /^buki$/, (n) => n.dare === 'mikata' && n.itsu === 'round' && Number(n.ryou) > 0) },
  reihouShouheki: { na: '味方の[励鋒]を、障壁に取り替えられる手', au: (t) => T(t, /^barrier$/, ['mikata']) && !!N(t, /^status:励鋒$/, (n) => n.dare === 'mikata' && n.tsukau) },
  sorasu: { na: '敵の通常攻撃を外させる割り込み', au: (t) => t.waru && /成功値-|不発となる/.test(String(t.d?.effectText ?? '')) },
  kikaiTomeru: { na: '敵の機会攻撃を止める手', au: (t) => t.t === 'cast' && /敵対者は機会攻撃を行えない/.test(String(t.d?.effectText ?? '')) },
  tekiHitori: { na: '敵1人だけを狙う、割り込みでない呪文', au: (t) => t.t === 'cast' && !t.waru && /^単体\(敵対者\)$/.test(String(t.d?.target ?? '')) },
  kega: { na: '失敗しやすくなる代わりに、失敗した時にMPが戻る手', au: (t) => t.t === 'cast' && !!N(t, /^fumble$/) },
  tatsu: { na: '何も唱えず、立つ所だけで働く物', au: () => false },
  hitotsu: { na: '[鈍足]か[朦朧]か[盲目]を1だけ付ける手', au: (t) => ['鈍足', '朦朧', '盲目'].some((n) => Tn(t, new RegExp(`^status:${n}$`), TEKI) === 1) },
};
const bars = (a) => (a?.barriers ?? []).reduce((t, b) => t + (Number(b.remaining) || 0), 0), ma = (a, b) => (a && b ? Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y) : 6);
const tsuita = (a) => { const o = {}; for (const e of a?.effects ?? []) if (!e.standing) { const n = String(e.name).replace(/^\[|\]$/g, ''); o[n] = (o[n] ?? 0) + (Number(e.stacks) || 1); } return o; };
const HIN = { shiokeri: /tidekick|潮蹴り/, shionari: /tidecall|潮鳴り/, kanmuri: /resonant-circlet|共振の冠/, mado: /frame-of-the-void|虚空の窓枠/ };
export const jougen = (A, k) => { const [q, z] = k.split('.'), moto = A[q]?.[z] ?? (k === 'resist.cap' ? 10 : 0); return (A.effects ?? []).filter((e) => !e.suspended).reduce((t, e) => t + (e.modifiers ?? []).filter((m) => m.stat === k && m.layer === 'add').reduce((u, m) => u + (Number(m.value) || 0) * (Number(e.stacks) || 1), 0), moto); };
const maeNo = (s, A, J) => (J ? Math.max(0, ...Object.values(s.actors).filter((a) => a.id !== A.id && a.side === A.side && !a.summoner && a.pos && a.hp?.now > 0 && ma(A, a) <= 3).map((a) => ma(A, J) - ma(a, J))) : 0);
const mizuNo = (s, A) => (s.placed ?? []).some((p) => /潮溜まり/.test(p.name ?? '') && (p.cells ?? []).some((c) => c.x === A.pos.x && c.y === A.pos.y));
export function xNo(s, A, J, o = {}) {
  if (!s) return { haraiT: 0, harai: 99, round: 99, hpaki: 10, mpaki: 10, mp: 20, hp: 20, teikou: 5, yochi: 5, kyori: 6, aruki: arukiNo(A), mae: 0, mizu: false, teki: {}, jibun: {}, hayai: false, nando: 1, hayaGen: false, kinsetsu2: false, ...o };
  const i = s.round.order.indexOf(A.id), j = J ? s.round.order.indexOf(J.id) : -1, hin = (re) => (A.equipment ?? []).some((e) => re.test(`${e.item?.id} ${e.item?.name}`)), cap = jougen(A, 'resist.cap'), ef = A.effects.filter((e) => !e.suspended);
  return { haraiT: A.hpPaidTurn ?? 0, hpaki: jougen(A, 'hp.max') - A.hp.now, mpaki: jougen(A, 'mp.max') - A.mp.now, mp: A.mp.now, hp: A.hp.now, teikou: A.resist.current, yochi: cap - A.resist.current, kyori: ma(A, J), aruki: arukiNo(A), mae: maeNo(s, A, J), mizu: mizuNo(s, A), teki: tsuita(J), jibun: tsuita(A), hayai: i >= 0 && j >= 0 && i < j, ken: A.economy?.actionRight === 'ready' ? 1 : 0, ken2: (A.economy?.actionRightsLeft ?? 1) >= 2, dodged: !!A.usage?.dodgeSucceeded, hayaGen: !((A.spellUses?.['刻印:限界詠唱1ラウンド'] ?? 0) >= 1) && ef.some((e) => (e.grantsKeywords ?? []).includes('engraving:shortLimitCast')), kinsetsu2: ef.some((e) => (e.onHit?.steps ?? []).some((q) => q.type === 'flashknotGrant')), harai: A.hpPaidCombat ?? 0, round: s.round.number, ...Object.fromEntries(Object.entries(HIN).map(([k, re]) => [k, hin(re)])), ...o };
}
export const SOTO = {
  'x.mpaki': { na: 'MPの空き(最大から今を引いた数)', miru: (x) => x.mpaki }, 'x.hpaki': { na: 'HPの空き', miru: (x) => x.hpaki }, 'x.teikou': { na: '溜まっている術式抵抗', miru: (x) => x.teikou }, 'x.kyori': { na: '打つ前の、敵までの距離', miru: (x) => x.kyori },
  'x.hayai': { na: '敵より先に動くか', miru: (x) => (x.hayai ? 1 : 0) }, 'x.dodged': { na: 'このラウンドに避けたか', miru: (x) => (x.dodged ? 1 : 0) }, 'x.hayaGen': { na: '限界詠唱が1ラウンドで明ける刻印の、最初の1回か', miru: (x) => (x.hayaGen ? 1 : 0) }, 'x.kinsetsu2': { na: '近接が当たると、2MP以下の呪文に使える行動権を得る刻印か', miru: (x) => (x.kinsetsu2 ? 1 : 0) }, 'x.shionari': { na: '術式抵抗が戻ると帯電を鳴らす耳飾りを着けているか', miru: (x) => (x.shionari ? 1 : 0) },
};
const HARU = (h, a, v) => (h === 'le' ? a <= v : h === 'ge' ? a >= v : h === 'eq' ? a === v : !!a);
export function mitasu(j, x) {
  if (SOTO[j.k]) return HARU(j.h, SOTO[j.k].miru(x), j.v); if (j.k === 'me.haraiT') return HARU(j.h, x.haraiT, j.v); if (j.k === 'me.mp') return HARU(j.h, x.mp, j.v); if (j.k === 'me.hp') return HARU(j.h, x.hp, j.v); if (j.k === 'me.yoyuu') return HARU(j.h, x.yochi, j.v); if (j.k === 'teki.kyori') return HARU(j.h, x.kyori, j.v);
  if (j.k === 'teki.tsuki') return j.h === 'nai' ? !x.teki[j.n] : (x.teki[j.n] ?? 0) >= (j.v ?? 1); if (j.k === 'me.tsuki') return j.h === 'nai' ? !x.jibun[j.n] : (x.jibun[j.n] ?? 0) >= (j.v ?? 1); return null;
}
const sum = (l, f) => l.reduce((t, q) => t + f(q), 0), hasami = (v, a, b) => Math.max(a, Math.min(b, v)), hp1 = (t) => t.hp;
const mpM = (t) => Tn(t, /^mp$/, JIBUN), reM = (t) => Tn(t, /^resistRecover$/, JIBUN), hpM = (t) => Tn(t, /^hp$/, JIBUN), ATARI = 0.85;
const harauNo = (a, b, x) => { const q = kake(b.d, 'hpPaidTurn') ?? { mul: 1, max: 8 }; const p = x.haraiT, n = p + sum(a, hp1); return Math.min(q.max, n * q.mul) - Math.min(q.max, p * q.mul); };
const MAE = '前の担当の測り';
const J = (k, h, v, n, bun) => ({ k, h, ...(v == null ? {} : { v }), ...(n == null ? {} : { n }), ...(bun ? { bun } : {}) });
export const KUMI = [
  { id: 'harau-kizu', na: '先にHPを払ってから、払った分だけ強くなる攻撃を撃つ', jiku: 'jishou', jun: ['harau', 'haraiKizu'], kasane: true, joken: [J('me.haraiT', 'le', 7)], toku: { bun: '払ったHP1につき傷1。合計8で頭打ち', ten: (a, b, x) => harauNo(a, b, x) + (a.length > 1 ? 0.01 : 0) },
    dame: [J('me.haraiT', 'ge', 8, null, 'もう8払っている')], gyaku: 'naosu'},
  { id: 'harau-kizu-ken', na: '行動権が2つある時、HPを払う攻撃を先に撃つ', jiku: 'jishou', jun: ['harauUtsu', 'haraiKizu'], joken: [J('me.haraiT', 'le', 7)], toku: { bun: '1つ目で払ったHPが、2つ目の傷に乗る', ten: (a, b, x) => harauNo(a, b, x) }, dame: [J('me.haraiT', 'ge', 8, null, 'もう8払っている')], gyaku: 'naosu'},
  { id: 'harau-kaifuku', na: '先にHPを払ってから、払った分だけ多く治す', jiku: 'jishou', jun: ['harau', 'haraiKaifuku'], kasane: true, joken: [J('me.haraiT', 'le', 5), J('x.hpaki', 'ge', 6)], toku: { bun: '払ったHP1につき回復1。合計6で頭打ち', ten: (a, b, x) => 0.5 * Math.min(Math.max(0, x.hpaki + sum(a, hp1) - hpM(b)), harauNo(a, b, x)) },
    dame: [J('me.haraiT', 'ge', 6, null, 'もう6払っている'), J('x.hpaki', 'le', 2, null, 'HPがほとんど減っていない')], gyaku: 'naosu'},
  { id: 'haratte-naosu', na: 'HPが満タンに近い時は、先にHPを払ってから治す', jiku: 'jishou', jun: ['harau', 'jibunKaifuku'], joken: [J('x.hpaki', 'le', 6)], toku: { bun: 'あふれて捨てるはずだった回復の分だけ得をする', ten: (a, b, x) => 0.5 * (Math.min(hpM(b), x.hpaki + sum(a, hp1) + b.hp) - Math.min(hpM(b), x.hpaki + b.hp)) }, dame: [J('x.hpaki', 'ge', 9, null, 'HPが十分に減っている(順番の差は出ない)')], gyaku: 'naosu'},
  { id: 'hisa', na: '印を付けたターンにHPを払って、その半分を敵へ返す', jiku: 'jishou', jun: ['harau', 'hisa'], kasane: true, joken: [], toku: { bun: 'このターンに払った合計の半分(切り捨て)が、ターンの終わりに軽減できない傷になる。順番はどちらが先でも同じ', ten: (a, b, x) => Math.floor((x.haraiT + sum(a, hp1) + b.hp) / 2) - Math.floor((x.haraiT + b.hp) / 2) },
    dame: [J('teki.kyori', 'ge', 13, null, 'ターンの終わりに6マスより離れてしまう(印が消える)')], gyaku: null},
  { id: 'hisa-ato', na: '印を付けてから、HPを払う手を足す', jiku: 'jishou', jun: ['hisa', 'harau'], joken: [], toku: { bun: '印の呪文で行動権を使った後に、《時を追い越す脈拍》で行動権を戻す形が作れる', ten: (a, b, x) => Math.floor((x.haraiT + sum(a, hp1) + b.hp) / 2) - Math.floor((x.haraiT + sum(a, hp1)) / 2) }, dame: [J('teki.kyori', 'ge', 13, null, 'ターンの終わりに6マスより離れてしまう(印が消える)')], gyaku: null},
  { id: 'kanmuri', kaname: '品:共振の冠', na: '同じターンにHPを6払って、冠のMPを受け取る', jiku: 'jishou', jun: ['harau', 'harau'], joken: [J('me.haraiT', 'le', 5)], hitsuyou: 'kanmuri', toku: { bun: '払った合計が6を越えるとMP+2(ラウンドに1回)', ten: (a, b, x) => (x.kanmuri && x.haraiT < 6 && x.haraiT + sum(a, hp1) + b.hp >= 6 && x.haraiT + sum(a, hp1) < 6 ? 1.6 : 0) },
    dame: [J('me.haraiT', 'ge', 6, null, 'もう6払っている')], gyaku: null},
  { id: 'futatsu-utsu', kaname: 'saki', na: '行動権を増やして、強い攻撃を2つ撃つ', jiku: 'jishou', jun: ['kenFueru', 'kenKizu', 'kenKizu'], joken: [J('me.yoyuu', 'ge', 4)], toku: { bun: '行動権がもう1つ増える分、2つ目の攻撃が丸ごと乗る。1つ目がHPを払う攻撃なら、2つ目の《逆巻く血潮》がその分も増える', ten: (a, b, x) => Math.min(x.saki2?.kizu ?? 7, b.kizu) + (HATARAKI.haraiKizu.au(b) ? Math.min(8, x.haraiT + sum(a, hp1) + (x.saki2?.hp ?? 0)) : 0) - 2 },
    dame: [J('me.mp', 'le', 9, null, '2つ目のMPが足りない'), J('me.yoyuu', 'le', 3, null, '2つ目の術式抵抗が足りない')], gyaku: 'naosu'},
  { id: 'shukketsu-kuu', na: '[出血]を付けてから、[出血]で強くなる攻撃を撃つ', jiku: 'shukketsu', jun: ['shukketsu', 'shukketsuKui'], joken: [], toku: { bun: '[出血]1につき傷2(8まで)。与えた傷の分だけHPも戻る(6まで)', ten: (a, b, x) => { const q = kake(b.d, 'readStatus') ?? { mul: 2, max: 8 }, n0 = x.teki.出血 ?? 0, n = n0 + sum(a, (t) => Tn(t, /^status:出血$/)), v = Math.min(q.max, n * q.mul) - Math.min(q.max, n0 * q.mul); return v + 0.5 * Math.min(x.hpaki, Math.max(0, Math.min(6, 2.5 + Math.min(q.max, n * q.mul)) - Math.min(6, 2.5 + Math.min(q.max, n0 * q.mul)))) - (x.hayai ? 4 : 0); } },
    dame: [J('teki.tsuki', 'ge', 4, '出血', 'もう[出血]が4付いている')], gyaku: 'naosu'},
  { id: 'tsugi-kinsetsu', kaname: 'saki', na: '次の近接を強くしてから、一番強い近接で殴る', jiku: 'buki', jun: ['tsugiKinsetsu', 'kinsetsu'], joken: [], toku: { bun: '近接1回の傷が+1d6+2', ten: (a, b) => ATARI * sum(a, (t) => Number(N(t, /^buki$/)?.ryou) || 0) * (b.T.some((m) => m.nani === 'buki' && m.bai === 0.5) ? 0.45 : 1) },
    dame: [], gyaku: 'naosu'},
  { id: 'reihou-soubi', na: '自分に[励鋒]を付けてから、装備の武器で攻撃する', jiku: 'buki', jun: ['reihou', 'soubi'], joken: [J('me.tsuki', 'nai', null, '励鋒')], jibun: true, toku: { bun: 'ラウンドに1回、傷が+1d6+2。素手には乗らない', ten: (a, b) => 5.5 * ATARI * (b.t === 'atk' && b.sude ? 0 : 1) + (a[0].ken ? -5 : 0) },
    dame: [J('me.tsuki', 'ge', 1, '励鋒', 'もう付いている(重ねても増えない)')], gyaku: 'naosu'},
  { id: 'mizu-kinsetsu', kaname: 'naka', na: '水の上に立ってから次の近接を当たりやすくして殴る', jiku: 'taiden', jun: ['mizuAshi', 'mizuKinsetsu', 'kinsetsu'], joken: [], toku: { bun: '水の上なら次の近接の命中+20%。乾いた所で唱えても、傷はほとんど増えない(+0.1〜0.2)', ten: (a, b) => 0.2 * b.kizu + 0.6 }, dame: [], gyaku: 'naosu'},
  { id: 'taiden-kanden', na: '[帯電]を付けてから、感電で一度に鳴らす', jiku: 'taiden', jun: ['taiden', 'kanden'], joken: [], toku: { bun: '[帯電]1につき傷1。残しておいても次に鳴らせるので、同じターンの得は1つにつき+0.3', ten: (a, b) => 0.3 * sum(a, (t) => Tn(t, /^status:帯電$/)) + (sum(a, (t) => t.ken) ? -3 : 0.2) },
    dame: [], gyaku: 'naosu'},
  { id: 'taiden-shionari', kaname: '品:潮鳴りの耳飾り', na: '[帯電]の付いた敵に6マスまで寄ってから、術式抵抗を戻して耳飾りを鳴らす', jiku: 'taiden', jun: ['ugoku', 'modosu'], joken: [J('teki.tsuki', 'ge', 1, '帯電'), J('x.shionari', 'ge', 1)], hitsuyou: 'shionari', toku: { bun: '感電1と、付いている[帯電]の分だけ傷になる(ラウンドに1回)', ten: (a, b, x) => (x.kyori > 6 && x.kyori <= 6 + x.aruki ? 1.6 + 0.3 * (x.teki.帯電 ?? 0) : 0) }, dame: [J('teki.tsuki', 'nai', null, '帯電', '[帯電]が無い')], gyaku: 'naosu'},
  { id: 'mizu-modosu', na: '足元を水にしてから、術式抵抗を戻す', jiku: 'taiden', jun: ['mizuAshi', 'mizuModosu'], joken: [J('x.teikou', 'ge', 4)], toku: { bun: '水の上なら術式抵抗がもう2戻る。水を置くのに呪文を使うと、代金の方が大きい', ten: (a, b, x) => 0.8 * Math.max(0, Math.min(x.teikou, reM(b) + 2) - Math.min(x.teikou, reM(b))) - sum(a, (t) => (t.t === 'cast' ? 1.6 + 0.8 * Math.max(0, t.mp - Math.max(0, mpM(b) - x.mpaki)) : 0)), jun: (a, b, x) => 0.8 * Math.max(0, Math.min(x.teikou, reM(b) + 2) - Math.min(x.teikou, reM(b))) },
    dame: [J('x.teikou', 'le', 3, null, '戻る術式抵抗が余る')], gyaku: 'naosu'},
  { id: 'mizu-hiroge', na: '敵の足元を水にしてから、水の上の敵みんなに当てる', jiku: 'taiden', jun: ['mizuHiroge', 'mizuZenin'], joken: [], toku: { bun: '水の上に居ないと0点の攻撃が当たるようになる', ten: (a, b, x) => 0.55 * b.kizu * (x.nando ?? 1) + 2 * (x.teki.帯電 ? 1 : 0) }, dame: [], gyaku: 'naosu'},
  { id: 'hiku-chikai', kaname: 'saki', na: '引き寄せてから、近くでしか当たらない攻撃をする', jiku: 'debafu', jun: ['hiku', 'chikaiKizu'], joken: [J('teki.kyori', 'ge', 3)], toku: { bun: '歩いても届かない攻撃が届くようになる。歩いて届く時は、歩いて寄る方が2.7〜3.2点良い', ten: (a, b, x) => { const r = Math.max(1.5, b.masu), g = x.kyori - Tn(a[0], /^hiku$/); return x.kyori - x.aruki > r + 0.05 && g - x.aruki <= r + 0.05 ? ATARI * b.kizu - 0.8 * (a[0].mp + 1) : 0; } },
    dame: [J('teki.kyori', 'le', 3, null, '歩けば届く'), J('teki.tsuki', 'ge', 1, '錨', '敵が《錨を下ろせ》を唱えたラウンドは、引いても1マスも動かない')], gyaku: 'naosu'},
  { id: 'yoru-ju', kaname: 'saki', na: '動く呪文で、歩いても届かない所へ入ってから攻撃する', jiku: null, jun: ['yoruJu', 'kenKizu'], joken: [], toku: { bun: '歩きでは届かない攻撃が届くようになる。《瞬踏》と《翻身》は歩きの代わりなので、伸びるのは1マスだけ。《リクリース》は歩きに2マス足せる', ten: (a, b, x) => { const r = Math.max(1.5, b.masu); return x.kyori - x.aruki > r + 0.05 && x.kyori - ashiNaga(a[0], x) <= r + 0.05 ? ATARI * b.kizu - 0.8 * (a[0].mp + 2) : 0; } }, dame: [], gyaku: 'naosu'},
  { id: 'tsukatte-modosu', na: 'MPが満タンに近い時は、先に使ってから戻す', jiku: null, jun: ['mpTsukau', 'mpModosu'], joken: [J('x.mpaki', 'le', 5)], toku: { bun: 'あふれて捨てるはずだったMPの分だけ得をする', ten: (a, b, x) => { const m = mpM(b), c = sum(a, (t) => t.mp); return 0.8 * (Math.min(m, x.mpaki + c + b.mp) - Math.min(m, x.mpaki + b.mp)); } },
    dame: [J('x.mpaki', 'ge', 12, null, 'MPの空きが十分にある(順番の差は出ない)')], gyaku: 'naosu'},
  { id: 'jougen-genkai', kaname: 'saki', na: '術式抵抗を上限まで上げてから、限界詠唱で0に戻す', jiku: null, jun: ['teikou2', 'genkai'], kasane: true, joken: [J('x.hayaGen', 'ge', 1), J('me.yoyuu', 'le', 4)], toku: { bun: '術式抵抗が全部戻る。呪文を唱えられなくなるのが1ラウンドで済む刻印の、最初の1回だけ得', ten: (a, b, x) => (x.hayaGen && x.yochi <= 2 * a.length ? 0.8 * (x.teikou + x.yochi) - 0.8 * sum(a, (t) => t.mp) - 1.6 : 0) },
    dame: [J('x.hayaGen', 'le', 0, null, '限界詠唱が早く明ける刻印が無いか、もう1回使った')], gyaku: 'naosu'},
  { id: 'kinsetsu-yasui', kaname: '品:刻印の閃結', na: '近接を当てて行動権をもらい、2MP以下の呪文で立て直す', jiku: 'buki', jun: ['kinsetsu', 'yasuiNaoshi'], joken: [J('x.kinsetsu2', 'ge', 1)], toku: { bun: '近接が当たると、2MP以下の呪文に使える行動権が1つ付く(ラウンドに1回)', ten: (a, b, x) => 0.6 * (0.8 * Math.min(x.mpaki, mpM(b)) + 0.8 * Math.min(x.teikou, reM(b)) + 0.5 * Math.min(x.hpaki, hpM(b)) - 0.8 * b.mp) }, dame: [J('x.mpaki', 'le', 1, null, '戻す物が無い')], gyaku: 'naosu'},
  { id: 'fuchouwa-nandomo', kaname: 'saki', na: '敵を当たりやすくしてから、何度も当たる攻撃をする', jiku: 'buki', jun: ['fuchouwa', 'nandomo'], joken: [], toku: { bun: '命中+15%と装甲-2が、当てる回数の分だけ乗る。代金は4.8点なので、自分1人の1回では元が取れない。後の味方も殴る時に唱える', ten: (a, b) => 1.4 * (Number(b.T.find((m) => m.nani === 'buki')?.ryou) || 1) }, dame: [J('teki.tsuki', 'ge', 1, '不調和', 'もう付いている')], gyaku: 'naosu'},
  { id: 'machiyoi-tooru', kaname: 'saki', na: '回復の場を置いて、その上を通る', jiku: 'hokyuu', jun: ['machiyoi', 'ugoku'], joken: [J('x.hpaki', 'ge', 4)], toku: { bun: 'HPが平均5.5戻る。置く代金は4.0点なので、通るのが自分1人だけなら1.2点の損になる', ten: (a, b, x) => 0.5 * Math.min(5.5, x.hpaki) }, dame: [J('x.hpaki', 'le', 2, null, 'HPが減っていない')], gyaku: 'naosu'},
  { id: 'mpherashi-kare', na: 'MPを5以下まで使ってから、MPの要らなくなった攻撃を撃つ', jiku: null, jun: ['mpTsukau', 'kare'], joken: [J('me.mp', 'le', 9)], toku: { bun: 'MP5以下なら0MPで撃てる(戦いに1回)', ten: (a, b, x) => (x.mp > 5 && x.mp - sum(a, (t) => t.mp) <= 5 ? 0.8 * b.mp : 0) }, dame: [J('me.mp', 'le', 5, null, 'もう5以下')], gyaku: 'naosu'},
  { id: 'hankyou-futari', na: '反響のある攻撃は、行動権の要らない2回目も撃つ', jiku: 'taiden', jun: ['hankyou', 'hankyou'], onaji: true, joken: [], toku: { bun: '2回目は行動権が要らず、MPが1多く要るだけ。[帯電]は1回目で消えるので、敵が2人いて別の1人にも[帯電]が付いているなら、2回目はそちらへ撃つ', ten: (a, b, x) => (b.kizu ? 0.35 * b.kizu + (x.nando > 1 ? 0.9 : 0) : 0) }, dame: [J('me.mp', 'le', 8, null, '2回分のMPが足りない')], gyaku: null},
  { id: 'kuon-tantai', kaname: 'saki', na: '狙撃の印を付けてから、敵1人を狙う呪文を撃つ', jiku: 'sogeki', jun: ['kuon', 'tantai'], joken: [J('me.tsuki', 'nai', null, '久遠の狙撃'), J('teki.kyori', 'ge', 6)], toku: { bun: '射程+2、傷+(距離−5)。印は戦いの間ずっと残る。唱えたそのターンだけでは、10マスで撃ってやっと代金と同じになる。得になるのは2回目の呪文から(仕込みの kuon-tsuzuku)', ten: (a, b, x) => (x.kyori > b.masu + 2 + 0.05 ? 0 : Math.max(-4, Math.round(x.kyori) - 5) - 4.8), jun: (a, b, x) => (x.kyori > b.masu + 2 + 0.05 ? 0 : Math.max(-4, Math.round(x.kyori) - 5)) },
    dame: [J('teki.kyori', 'le', 5, null, '5マスより近いと傷が減る'), J('me.tsuki', 'ge', 1, '久遠の狙撃', 'もう付いている')], gyaku: 'naosu'},
  { id: 'mado-utsu', kaname: '品:虚空の窓枠', na: '窓を開けて、窓から攻撃の呪文を撃つ', jiku: 'sogeki', jun: ['mado', 'tantai'], joken: [J('teki.kyori', 'ge', 15)], toku: { bun: '2ターン歩いても届かない敵へ撃てる。窓開けに行動権を使うので、同じターンに撃てるのは行動権が2つある時だけ', ten: (a, b, x) => (x.ken2 && madoIru(x.kyori, b, x) ? b.kizu - 3.2 : 0) }, dame: [J('teki.kyori', 'le', 14, null, '14マスまでは、2ターンかけて歩いて撃つ方が2.8〜3.3点良い'), J('teki.kyori', 'ge', 18, null, '窓からでも届かない')], gyaku: 'naosu'},
  { id: 'soukou-butsuri', kaname: 'saki', na: '敵の物理装甲を下げてから殴る', jiku: 'debafu', jun: ['soukou', 'butsuri'], joken: [], toku: { bun: '物理の傷が、当てる回数の分だけ+1', ten: (a, b, x) => (a[0].ken && b.ken && !x.ken2 ? 0 : 0.9 * (Number(b.T.find((m) => m.nani === 'buki')?.ryou) || 1)) }, dame: [], gyaku: 'naosu'},
  { id: 'yokete-utsu', na: '避けた後に、避けると強くなる攻撃を撃つ', jiku: 'kaihi', jun: ['yokeru', 'oroshi'], joken: [J('x.dodged', 'ge', 1)], toku: { bun: 'このラウンドに避けていれば、1d4が2d6になる', ten: (a, b) => b.kizu - 2.5 }, dame: [J('x.dodged', 'le', 0, null, 'まだ避けていない')], gyaku: null},
  { id: 'suteru-erabu', na: '捨てる呪文は、もう使わない中でMPの一番高い物を選ぶ', jiku: null, jun: ['suteru'], erabu: 'suteru', joken: [], toku: { bun: '傷 = 捨てた呪文のMP。《スーリマス》なら12点。5MPより安い物を捨てると損になる', ten: (a, b, x) => Math.max(0, (x.suteMP ?? 5) - 4.2) }, dame: [], gyaku: null},
];
export const SHIKOMI = [
  { id: 'goukei10', na: '戦いの始めからHPを払っておき、合計10で開く攻撃を撃つ', jiku: 'jishou', jun: ['harauDokodemo', 'goukei10'], ikkai: true, toku: { bun: '合計10になるまで唱えられない。《緋色の断頭》は6ラウンド目から', ten: (a, b) => b.kizu - 6 }},
  { id: 'kuon-tsuzuku', kaname: 'saki', na: '狙撃の印を付けておき、離れた所から毎ターン撃つ', jiku: 'sogeki', jun: ['kuon', 'tantai'], toku: { bun: '1回で戦いの間ずっと残る。2回目の呪文から、6マスで傷+1、8マスで+3、10マスで+5。代金の4.8点は、10マスなら1発、8マスなら2発で取り返す', ten: (a, b) => (b.masu >= 6 ? Math.min(5, b.masu + 2 - 5) * 0.7 : b.masu >= 4 ? 0.4 : 0) }},
  { id: 'taiden-tsugi', na: '[帯電]を付けておき、次のターンに感電でまとめて鳴らす', jiku: 'taiden', jun: ['taidenHajime', 'kanden'], toku: { bun: '[帯電]1につき傷1。時間では消えない。《一滴の宣戦》は、もう[帯電]のある敵にしか足せない。敵が水の上に居れば、付く数が1増える', ten: (a, b) => Math.min(4, sum(a, (t) => Tn(t, /^status:帯電$/))) * 0.75 * (a[0] === b ? 0.6 : 1) }},
  { id: 'fuyo-naguru', kaname: 'saki', na: '武器の付与を、殴れないターンか開戦前に付けておく', jiku: 'buki', jun: ['fuyoJibun', 'butsuri'], jibun: true, toku: { bun: '次の攻撃から乗り続ける。殴れるターンに唱えると、その1回を失うので元が取れない。《血潮の暴風域》は通常攻撃だけに乗る(《走射連弓》には乗らない)。《執拗な刃》は、前のラウンドにも同じ敵を撃っていた時だけ乗る', ten: (a, b) => (b.t === 'cast' && a[0].T.some((m) => m.nani === 'fuyo' && m.normal) ? 0 : ((Tn(a[0], /^fuyo$/) || 1.6) * ATARI + meichuu(a[0].d) * b.kizu) * (Number(b.T.find((m) => m.nani === 'buki')?.ryou) || 1) + (a[0].N.some((n) => /帯電/.test(n.nani)) ? 0.7 : 0) - 0.8 * a[0].mp / 6) }},
  { id: 'kusabi-kuu', na: '[楔標]を付けておき、それを使う呪文で傷と回復に替える', jiku: 'buki', jun: ['kusabi', 'kusabiKui'], toku: { bun: '[楔標]がある時だけ強い方が出る', ten: () => 3.5 }},
  { id: 'osu-tooi', na: '敵を押して、離れているほど強い攻撃を撃つ', jiku: 'sogeki', jun: ['osu', 'tooiKizu'], toku: { bun: '端から2マス以内の距離に入る。敵が寄ってくるなら押した意味が無くなるので、敵が動けない時か、ほかの味方へ向かう時だけ', ten: (a, b) => (a[0] === b ? 0 : 0.35 * b.kizu) }},
  { id: 'moyasu-kasane', na: '[燃焼]が消える前に重ねる', jiku: 'nenshou', jun: ['moyasuHajime', 'moyasu'], toku: { bun: '数が大きいほど長く燃える', ten: (a, b) => 0.67 * Tn(b, /^status:(燃焼|焼印|残燼)$/) }},
  { id: 'moyasu-kuu', na: '焼いておいて、焼けている敵に強い手を撃つ', jiku: 'nenshou', jun: ['moyasuHajime', 'moyasuKui'], toku: { bun: '[焼印]や[燃焼]の付いた敵にだけ、強い方が出る', ten: (a, b) => (kougeki(b) ? 4 * Math.min(2, Tn(a[0], /^status:/)) * 0.6 : 0.8 * Tn(b, /^status:/)) }},
  { id: 'tateru-kuu', na: '石柱を立てて、次のターンから石柱で攻撃する', jiku: 'kousei', jun: ['tateru', 'tateruKui'], toku: { bun: '石柱が無いと唱えられない。石柱の代金が3.2点なので、1回撃つだけなら差し引きはほとんど0', ten: (a, b) => (b.mp <= 3 ? 3.7 : 2.6) }},
  { id: 'mado-tsugi', kaname: '品:虚空の窓枠', na: '窓を開けておき、次のターンに窓から撃つ', jiku: 'sogeki', jun: ['mado', 'tantai'], toku: { bun: '15〜17マス離れた敵にだけ得。14マスまでは2ターンかけて歩いて撃つ方が良く、18マスからは届かない', ten: (a, b) => 0.05 * b.kizu }},
  { id: 'wakimizu', na: '立つ所のそばに水源を置いて、次の自分のターンまで2マス以内に居る', jiku: 'hokyuu', jun: ['okimono'], toku: { bun: '自分のターンの始めに HP+2、MP+3、術式抵抗-1。戻るのは2回だけ(3ラウンド続くが、3回目の自分のターンの前に消える)。動く予定があるなら、動いてから置く', ten: () => 2.6 }},
  { id: 'saki-shukketsu', na: '敵が動く直前に[出血]を重ねる', jiku: 'shukketsu', jun: ['shukketsuDasu'], hayai: true, toku: { bun: '敵が動くか攻撃するたびに傷。ラウンドの終わりに消えるので、敵より先に動く人だけ', ten: (a, b) => 0.9 * Tn(b, /^status:出血$/) }},
  { id: 'ukete-kaesu', na: '前に立って狙わせ、HPを払って障壁で受け、[出血]を返す', jiku: 'jishou', jun: ['ukeru'], tate: true, toku: { bun: '近接で殴られた時、受けるはずだった傷を障壁で止めて、敵へ傷3と[出血]を返す。余った障壁も残る', ten: () => 4.8 }},
  { id: 'yokeru-oroshi', na: '敵のターンに避けて、自分のターンに強くなった攻撃を撃つ', jiku: 'kaihi', jun: ['waruYoke', 'oroshi'], toku: { bun: 'このラウンドに避けていれば、1d4が2d6になる', ten: (a, b) => 0.8 * (b.kizu - 2.5) }},
  { id: 'yokeru', na: '避けられない攻撃を避けられるようにしておく', jiku: 'kaihi', jun: ['waruYoke'], toku: { bun: '受けるはずだった傷が減る。代金こみの点はほとんど0なので、傷を負うと倒れる時と、何度も狙われる時に唱える', ten: (a, b) => (/紙一重/.test(b.na) ? 0.5 : 1) }},
];
export const MIKATA = [
  { id: 'watasu-mouikkai', na: '「もう1回殴る」を、傷の大きい前の味方へ', jiku: 'buki', jun: ['mouIkkai'], toku: { bun: '3ラウンド目の終わりまで、毎ターン1回増える。敵を挟んで殴れる味方なら、もっと増える', ten: () => 5.7 }},
  { id: 'watasu-fuyo', na: '味方の武器を強くする付与を、何本も撃つ味方へ', jiku: 'buki', jun: ['watasuFuyo'], toku: { bun: '期限の無い付与は開戦前に渡す。《金色夜叉》は受けた人のHPが後で半分になる。効果文には通常攻撃と書いてあるが、定義では《走射連弓》にも乗る', ten: (a, b) => (Tn(b, /^fuyo$/) >= 3 && b.T.some((m) => m.nani === 'hpLost') ? 5.5 : 0.6) }},
  { id: 'watasu-reihou', na: '[励鋒]を、まだ動いていない武器の味方へ', jiku: 'buki', jun: ['watasuReihou'], toku: { bun: '傷+1d6+2。まだ動いていない人なら、このラウンドと次のラウンドの2回', ten: (a, b) => (b.t === 'atk' ? 4 : b.ken ? 0.9 : 4.9) }},
  { id: 'fuchouwa-zenin', na: '敵を当たりやすくして、次のラウンドの味方みんなの前に置く', jiku: 'buki', jun: ['fuchouwa'], toku: { bun: '武器で殴る味方が3人、次に動く時。1人だけなら代金の方が大きい', ten: () => 4.8 }},
  { id: 'taiden-okuru', na: '[帯電]を付けておき、感電の味方や耳飾りの味方に鳴らしてもらう', jiku: 'taiden', jun: ['taiden4'], toku: { bun: '付けた数の分だけ、味方が鳴らした時に傷。乾いた所の敵に4、水の上の敵に5付く', ten: () => 2 }},
  { id: 'shukketsu-okuru', na: '[出血]を付けて、[出血]を食べる味方に使ってもらう', jiku: 'shukketsu', jun: ['shukketsu'], toku: { bun: '同じラウンドの後の番に、[出血]で強くなる呪文の味方が居る時だけ', ten: () => 0.6 }},
  { id: 'watasu-mp', na: 'MPや術式抵抗が切れた味方に、もう1枚唱えさせる', jiku: 'hokyuu', jun: ['watasuMP'], toku: { bun: '抵抗が上限の味方が、もう1枚唱えられる。その味方が武器でも戦えるなら、得は小さい', ten: (a, b) => 0.8 * 0.5 * Tn(b, /^mp$/, ['mikata', 'nakama']) + 0.5 * Tn(b, /^resistRecover$/, ['mikata', 'nakama']) + 0.3 + (T(b, /^status:宇宙の蜜酒$/) ? 0.8 : 0) }},
  { id: 'watasu-hp', na: '減った味方のHPを戻す', jiku: 'hokyuu', jun: ['watasuHP'], toku: { bun: '味方のHP1につき0.4点。《リプリーザ》は1人につき平均5なので、代金の6.4点を取り返すには、減っている人が自分を入れて3人要る', ten: (a, b) => 0.4 * Tn(b, /^hp$/, ['mikata', 'nakama']) * 0.6 - (b.ken ? 0.3 : 0) }},
  { id: 'watasu-shouheki', na: '次に狙われる味方へ、敵が動く前に障壁を張る', jiku: 'mamori', jun: ['watasuShouheki'], toku: { bun: '障壁1につき0.4点。受けきれずに余る分は数えない。《盾壁展開》は、合わせて14の傷を止めて、やっと代金と同じになる', ten: (a, b) => 0.4 * Math.min(6, Tn(b, /^barrier$/, ['mikata', 'nakama'])) * (T(b, /^barrier$/, ['jibun']) ? 1.6 : 1) }},
  { id: 'watasu-henrei', na: '次に殴られる味方に、傷を返す付与を付ける', jiku: 'mamori', jun: ['henrei'], toku: { bun: '1回殴られて返る傷は4.9で、代金は5.6点。敵の番に2回殴られる見込みの味方か、残りHPが少ない敵にだけ付ける', ten: () => 0.5 }},
  { id: 'kabau', na: '味方が倒れる1発を、盾で引き受ける', jiku: 'mamori', jun: ['hikiukeru'], toku: { bun: '味方のHPが5.9残る代わりに、自分の次の攻撃(傷7.0)を失う。倒れない1発なら引き受けない', ten: () => 0.5 }},
  { id: 'hiku-mikata', na: '前の味方が届かない時に、敵を引き寄せる', jiku: 'debafu', jun: ['hikuDare'], toku: { bun: '届かない前の味方が2人いれば、2人とも殴れるようになる。敵が《錨を下ろせ》を唱えた後は、1マスも動かない', ten: (a, b) => (b.waru ? 1.5 : 0.7 * Tn(b, /^hiku$/)) }},
  { id: 'kesu', na: '払った後のMPが4より少ない敵の呪文を消す', jiku: 'sousai', jun: ['kesu'], toku: { bun: '《呪文貫き》は、敵がMPを4払えるなら消えない(その時は敵のMPが4減るだけ)。行動権を1つ使う', ten: (a, b) => (b.mp >= 8 ? 1.5 : 1.5) }},
  { id: 'kakusu-chiru', na: '敵の番の前に、敵の目を塞いで味方を隠し、みんなで離れて終える', jiku: 'debafu', jun: ['kakusu'], toku: { bun: '範囲の敵に[盲目]2、範囲の味方みんなが隠密になり、不利な効果も1種ずつ消える。敵のMPが10以下の時に大きく効く。数は点でなく、減った傷。点に直すと1ターン2.5で、代金の6.6より小さいので、味方が倒れそうな時に唱える', ten: () => 2.5 }, daikin: 6.6},
  { id: 'nerai-tate', na: '敵の狙いを、硬い味方1人に絞る', jiku: 'mamori', jun: ['nerai'], toku: { bun: '敵のMPが10以下なら、味方みんなの受ける傷が減る。MPが14ある時は、範囲の呪文を撃たれるので減らない。狙わせるのは、装甲と盾のある硬い人だけ。数は点でなく、減った傷。代金は《一人舞台》4.8点、《誘蛾灯》2.4点', ten: () => 1.7 }, daikin: 3.6},
  { id: 'kekkai', na: '敵の当たりを下げる場を、味方の足元に敷く', jiku: 'mamori', jun: ['kekkai'], toku: { bun: '中の味方の受ける傷が2減り、中の敵のロールが-30%。3ラウンド続く。敵のMPが多くても少なくても効く。数は点でなく、減った傷。点に直すと1ターン2.0、3ラウンドで5.9。代金は7.1点なので、味方が倒れそうな時に唱える', ten: () => 2 }, daikin: 7.1},
  { id: 'reihou-animo', na: 'もう[励鋒]のある味方が殴る前に、[励鋒]を大きな一撃に取り替える', jiku: 'buki', mitenai: true, jun: ['reihouTorikae'], toku: { bun: '[励鋒]の+1d6+2が無くなる代わりに、その味方の次の1回が+2d6+4になる。その味方がこのラウンドにまだ動いていない時だけ。次のラウンドに[励鋒]を付け直せる人(刻印や《ラ・レブエルタ》で付けられる人)が居るか、[励鋒]がこのラウンドで切れる時に得。どちらでもなければ、まだ[励鋒]の無い味方へ渡す方が良い', ten: () => 1.9 }},
  { id: 'reihou-yuusetsu', na: '殴り終わった味方の[励鋒]を、敵の番の前に障壁へ取り替える', jiku: 'hokyuu', mitenai: true, jun: ['reihouShouheki'], toku: { bun: '[励鋒]は使った後もラウンドの終わりまで残るので、使い終わった分を障壁1d6+2に替える。次のラウンドにも使うなら替えない', ten: () => 1.6 }},
  { id: 'warp-kasane', na: '「もう1回殴る」の付いた味方に、当たるたびに乗る付与を重ねる', jiku: 'buki', mitenai: true, jun: ['watasuFuyo'], toku: { bun: '殴る数が増えるので、1回ごとに乗る物の値打ちも増える。《血潮の暴風域》《嵐芯》《マルカート》は、重ねても増えない(疑った人の測り)', ten: () => 4.5 }},
  { id: 'hasamu', na: '味方と敵を挟んで、反対のマスから殴る', jiku: null, mitenai: true, jun: ['kinsetsu'], toku: { bun: '近接の通常攻撃と〈ジャイバス〉が当たりやすくなる。代金は無い。《稲走り》と鞭には乗らない', ten: () => 1 }},
  { id: 'serenite', na: '《セレニテ》の人が、ラウンドの終わりに味方の隣に立っておく', jiku: 'taiden', mitenai: true, jun: ['tatsu'], hin: ['セレニテ'], toku: { bun: '隣の味方1人の術式抵抗が1戻る。その人が潮鳴りの耳飾りを着けていて、6マス以内の敵に[帯電]があれば、耳飾りも鳴る。代金は無い', ten: () => 1.4 }},
  { id: 'ikari-hazusu', na: '敵の[錨]を外してから、引き寄せる', jiku: 'debafu', mitenai: true, jun: ['tekiHitori'], hin: ['アンラヴェル'], toku: { bun: '《アンラヴェル》を着けた人が、敵1人だけを狙う呪文を当てると、敵の良い効果を1つ外せる。[錨]を外せば、《曳航の鉤縄》で引くマスが0から3に戻る。引いて2人が届くようになる時だけ', ten: () => 1 }},
  { id: 'sorasu', na: '味方か自分への通常攻撃を、外させる', jiku: 'mamori', mitenai: true, jun: ['sorasu'], toku: { bun: 'MPは2。次の自分のターンの行動権を先に使う分は、点に入っていない。受けると倒れる時に使う', ten: () => 0.2 }},
  { id: 'kikai-tomeru', na: '敵の機会攻撃を止めてから、隣の味方が離れる', jiku: null, mitenai: true, jun: ['kikaiTomeru'], toku: { bun: '敵の機会攻撃は1ラウンドに1回だけなので、2人が離れても得は変わらない。代金とほとんど同じ', ten: () => 0.1 }},
];
export const YAMERU = [
  { id: 'kanden-tsuzuke', na: '[帯電]が無くなった敵に、感電の攻撃を続けない', jiku: 'taiden', jun: ['kanden', 'kanden'], itsu: 'turn', joken: [J('teki.tsuki', 'nai', null, '帯電')], son: [2.2, 4.2], yoi: 'ほかに撃つ物が無くて、呪文そのものの傷が要る時は撃ってよい', moto: MAE },
  { id: 'shouheki-yokeru', na: '障壁を張ったターンの敵の攻撃を、行動権を使って避けない', jiku: 'mamori', jun: ['watasuShouheki', 'yokeru'], itsu: 'teki', joken: [], son: [2.9, 2.9], yoi: '敵の傷が障壁を越える見込みの時は、重ねてよい', moto: MAE },
  { id: 'henrei-yokeru', na: '《返礼》を付けた人は、避けない・障壁を張らない', jiku: 'mamori', jun: ['henrei', 'yokeru'], itsu: 'teki', joken: [], son: [2.2, 3.1], yoi: '受けると倒れる時は避ける', moto: MAE },
  { id: 'onaji-fuyo', na: 'もう付いている物を付け直さない', jiku: null, jun: ['fuyo', 'fuyo'], onaji: true, itsu: 'next', joken: [], son: [3, 6], yoi: '残りが1ラウンドで、次のターンにも要る時', moto: MAE },
  { id: 'naguru-fuyo', na: '殴れるターンに、行動権の要る付与を唱えない', jiku: 'buki', jun: ['fuyo'], itsu: 'turn', joken: [J('teki.kyori', 'le', 3)], son: [1.2, 11.9], yoi: '《鉄の呼吸》は、《走射連弓》を3ターン続けるなら元が取れる', moto: MAE },
  { id: 'hayai-ken', na: '敵より先に動く人は、割り込みに使う行動権を自分のターンに使い切らない', jiku: null, jun: ['kenKizu', 'ukeru'], itsu: 'teki', joken: [J('x.hayai', 'ge', 1)], son: [2.5, 6.1], yoi: '自分のターンの攻撃がこの数より大きい時は、使ってよい', moto: MAE },
  { id: 'kyojitsu-saki', na: '当てると[楔標]が付く武器の人は、《虚実》を殴る前に唱えない', jiku: 'buki', jun: ['kusabiJu', 'kinsetsu'], itsu: 'turn', joken: [], son: [4.2, 4.2], yoi: '敵の隣に味方が2人居る時は、殴ってから唱えると障壁が付く(隣が1人なら、殴ってから唱えても-3.2)' },
  { id: 'shukketsu-saki-kuu', na: '敵の直前に付けた[出血]を、自分ですぐ食べない', jiku: 'shukketsu', jun: ['shukketsu', 'shukketsuKui'], itsu: 'turn', joken: [J('x.hayai', 'ge', 1)], son: [0, 4], yoi: '自分のHPが減っている時は、回復のために食べてよい', moto: MAE },
  { id: 'aruku-ju', na: '歩けば届くのに、動く呪文や引き寄せる呪文を先に唱えない', jiku: null, jun: ['yoruJu', 'kenKizu'], itsu: 'turn', joken: [], son: [2.7, 4], yoi: '歩くと機会攻撃を受けて倒れる時' },
  { id: 'tetsuki-chikai', na: '走り込む呪文で寄って、次のターンに近い攻撃をする形を選ばない', jiku: 'debafu', jun: ['yoruKen', 'chikaiKizu'], itsu: 'next', joken: [], son: [0.9, 8.9], yoi: '走り込みの障壁と回復が要る時。走り終わりが敵の3マス手前になる事があり、次のターンに歩いて盾で殴る方が良い' },
  { id: 'hiku-ikari', na: '《錨を下ろせ》を唱えた敵を引き寄せない', jiku: 'debafu', jun: ['hiku', 'chikaiKizu'], itsu: 'turn', joken: [J('teki.tsuki', 'ge', 1, '錨')], son: [3.2, 3.2], yoi: '次のラウンドになれば引ける(《曳航の鉤縄》は、錨が無ければ3マス、あれば0マス)' },
  { id: 'ato-hitotsu', na: '敵より後に動く人は、[鈍足]や[朦朧]や[盲目]を1だけ付けない', jiku: 'debafu', jun: ['hitotsu'], itsu: 'turn', joken: [J('x.hayai', 'le', 0)], son: [0, 0], yoi: '2付けるか、敵より先に動く時。1だけだと、次の敵の番が来る前に消える(《向かい風の矢》の[鈍足]1で確かめた)' },
  { id: 'todoku-toraeru', na: '敵の隣や手の届く所に味方が居るまま、[拘束]や[鈍足]や[朦朧]を付けない', jiku: 'debafu', jun: ['toraeru'], itsu: 'next', joken: [], son: [0, 2.3], yoi: '付けた後に、味方が敵の手の届かない所まで離れられる時。届く所に居るままだと、敵の次のターンの傷は減らなかった(10場面。[拘束]2で+2.3±1.3、[鈍足]2で+0.8±0.5、[朦朧]2で+1.8±1.6。[盲目]2だけは-3.9±1.1)' },
  { id: 'kega', na: '《怪我の功名》を、MPを戻すつもりで唱えない', jiku: null, jun: ['kega'], itsu: 'next', joken: [], son: [2.9, 3.2], yoi: '唱えなくても、覚えているだけで失敗(ファンブル)した時にMPが戻る。唱えると、ほかに何もしない時でも、代金の分だけ損になる' },
];
const todokanai = (t, x, hp) => t.N.some((n) => n.shurui === 'jouken' && (n.nani === 'hpPaid' && n.itsu === 'combat' && x.harai + hp < Number(n.ryou) || n.nani === 'round' && x.round < Number(n.ryou)));
const taranai = (t, s, A) => t.N.some((n) => n.shurui === 'jouken' && n.dare === 'jibun' && (n.nani === 'construct' && !(s.placed ?? []).some((p) => p.kind === 'construct' && p.ownerId === A.id) || n.nani === 'weapon' && !!n.skill && !A.weapons.some((w) => w.skill === n.skill)));
const mukuAto = (t) => ({ t: t.t, ...(t.spellId ? { spellId: t.spellId } : {}), ...(t.weaponId ? { weaponId: t.weaponId } : {}), ...(t.itemId ? { itemId: t.itemId, eff: t.eff, index: t.index } : {}), na: t.na });
export function kumiDasu(o) {
  const { s, A, J: teki } = o, x = o.x ?? xNo(s, A, teki), te = (o.te ?? []).map((c) => teNo(s, A, c)).filter(Boolean).map((t) => { const k = o.ken && t.c ? o.ken(t.c) : null; return k == null ? t : { ...t, ken: k ? 1 : 0 }; }), mo = (o.motte ?? motte(s, A)).filter((t) => !taranai(t, s, A)), out = [], kagi = (t) => t.t + (t.spellId ?? t.weaponId ?? t.itemId ?? ''), ken0 = x.ken ?? 1;
  const hitotsu = (l) => { const m = new Map(); for (const t of l) { const k = kagi(t); if (!m.has(k) || (t.hp || 0) > (m.get(k).hp || 0)) m.set(k, t); } return [...m.values()]; };
  for (const k of KUMI) {
    if (k.erabu || k.jun[0] === 'yokeru' && !x.dodged || k.hitsuyou && !x[k.hitsuyou]) continue; if (k.joken.some((j) => mitasu(j, x) === false) || k.dame.some((j) => mitasu(j, x) === true)) continue;
    const s1 = k.jun[0] === 'yokeru' ? [null] : hitotsu(te.filter((t) => HATARAKI[k.jun[0]].au(t, x) && (!k.jibun || (t.c?.targets ?? [A.id]).includes(A.id)))), a1 = hitotsu((k.jun.length > 2 || !o.imaDake ? mo : te).filter((t) => HATARAKI[k.jun.at(-1)].au(t, x)));
    const naka = k.jun.length > 2 ? hitotsu(mo.filter((t) => HATARAKI[k.jun[1]].au(t, x))) : [null];
    for (const p of s1) for (const n of naka) for (const b of a1) {
      if (p && !k.onaji && kagi(p) === kagi(b) || p && k.onaji && kagi(p) !== kagi(b) || n && (kagi(n) === kagi(b) || p && kagi(n) === kagi(p))) continue;
      if (todokanai(b, x, (p?.hp ?? 0) + (n?.hp ?? 0)) || n && todokanai(n, x, p?.hp ?? 0)) continue;
      const kenN = (p?.ken ?? 0) + (n?.ken ?? 0) + (k.onaji ? 0 : b.ken), kenM = ken0 + (p && HATARAKI.kenFueru.au(p) ? 1 : 0) + (x.ken2 ? 1 : 0) + (k.id === 'kinsetsu-yasui' ? 1 : 0); if (kenN > kenM) continue; const mp = (p?.mp ?? 0) + (n?.mp ?? 0) + b.mp - (p ? mpM(p) : 0); if (mp > x.mp) continue; if ((p?.hp ?? 0) + (n?.hp ?? 0) + b.hp >= x.hp) continue;
      const v = k.toku.ten([p, n].filter(Boolean), b, { ...x, saki2: n }); if (!(v > (o.hiku ?? 0.4))) continue; out.push({ id: k.id, jiku: k.jiku, saki: p ? [p.c ?? mukuAto(p)] : [], naka: n ? mukuAto(n) : null, ato: mukuAto(b), toku: v, kz: b.kizu, gyaku: k.gyaku });
      if (k.kasane) for (const p2 of s1) { if (!p2 || kagi(p2) === kagi(p) || kagi(p2) === kagi(b) || p.hp < p2.hp) continue; if (p.hp + p2.hp + b.hp >= x.hp || p.mp + p2.mp + b.mp - mpM(p) - mpM(p2) > x.mp) continue; const w = k.toku.ten([p, p2], b, x); if (w > v + 0.4) out.push({ id: k.id, jiku: k.jiku, saki: [p.c ?? mukuAto(p), p2.c ?? mukuAto(p2)].sort((a, c) => modoru(s, A, c) - modoru(s, A, a)), naka: null, ato: mukuAto(b), toku: w, kz: b.kizu, gyaku: k.gyaku }); }
    }
  }
  out.sort((a, b) => b.toku + 0.15 * b.kz - (a.toku + 0.15 * a.kz)); const seen = new Map(), r = []; for (const z of out) { const sk = `${z.saki.map((c) => c.key ?? c.na).join('+')}>${z.naka?.na ?? ''}`, q = `${sk}>${z.ato.na}`; if (seen.has(q)) continue; const n = seen.get(z.id) ?? 0, m = seen.get(z.id + sk) ?? 0; if (n >= (o.kakuKumi ?? 4) || m >= (o.kakuSaki ?? 2)) continue; seen.set(q, 1); seen.set(z.id, n + 1); seen.set(z.id + sk, m + 1); r.push(z); if (r.length >= (o.kagiri ?? 12)) break; } return r;
}
const modoru = (s, A, c) => { const t = c.t ? teNo(s, A, c) : null; return t ? 1.5 * mpM(t) + 1.5 * reM(t) + t.hp - t.mp : 0; };
export function gyakuNaosu(l, s, A, x = null) {
  const t = l.map((c) => teNo(s, A, c)); let r = null; for (const k of KUMI) { if (k.gyaku !== 'naosu' || k.jun.length !== 2) continue; for (let i = 0; i < l.length; i++) { if (!t[i] || !HATARAKI[k.jun[1]].au(t[i], x)) continue; for (let j = i + 1; j < l.length; j++) { if (!t[j] || t[j].ken || !HATARAKI[k.jun[0]].au(t[j], x) || HATARAKI[k.jun[0]].au(t[i], x) || t[j].t === 'move' && k.id !== 'mizu-modosu') continue; const v = (k.toku.jun ?? k.toku.ten)([t[j]], t[i], x ?? xNo(null, A)); if (v > (r?.toku ?? 0.4)) { const q = l.slice(); q.splice(j, 1); q.splice(i, 0, l[j]); r = { id: k.id, toku: v, narabi: q }; } } } } return r;
}
