// 見本のマスの表。技のファイルに書いてあるマスを、対戦の誰のマス、どこのマスに合わせるか。位置がずれて見えたら、ここだけを直す(技のファイルは直さない)。
//  A, C      見本の撃つ人と、相手(道の先)のマス。C を書かない技は、撃つ人のまわりだけで完結する
//  saki      C を合わせる先。'aite' 相手の居るマス / 'mizu' 水の湧いたマスの真ん中 / 'mizu0' 水の湧いた初めのマス / 'by' 撃つ人のマス(自分にかける技で、見本では相手へ走る物)
//  hito      技の駒 A〜D に、誰の絵を使うか。'by' 撃つ人 / 'aite' 1人目の相手 / 'aite2' 2人目の相手 / null 描かない(書かない駒も描かない)
//  pins      留め。[{ p0 見本のマス, to 合わせる先('by' 'aite' 'aite2' 'mizu' 'saki' か、撃つ人から見たマスの数 [横,縦]), r 半径, masu: false で線に合わせて回す }]。to の人が居なければ、そのまわりは描かない
//            C には、書かなくても r 1.6 の留めが付く(cr で半径、cr: 0 で無し)。相手も水も無い時は、道の形にせず、撃つ人のまわりへそのまま移す
//  rA, rC    道の形で、大きさをそのまま残す長さ(マス)。初めは 1.5
//  juris     槍など、ジューリスの持ち物の絵が出る技。ほかの人が使った時は、今までの汎用の演出のまま
//  HIT       数字を出す時刻(秒)。書かなければ、技のファイルの HIT
//  mizuT     盤の潮溜まりを湧かせる秒(無ければ着弾)
//  otoMade   音をこの秒までで消す(絵を途中までしか流さない技)   otoSolo 奥につながる敵が居ない時だけ、この秒で消す   den  [[秒, 'C'], …] その秒に、その人の足元が潮溜まりなら、水に電流を走らせる
//  oto       音の大きさ(1 がそのまま)   ma 着弾の後、次の手まで待つ秒(初めは .8)
//  kesu      相手が1人も居ない時に、見本の敵のまわりの粒と印を消す所。[[横, 縦, 半径], …]
//  k         描く細かさ(1 がそのまま)。雲のように、広くて重い技だけ下げる
//  B0, D0    見本で B と D が立っているマス。hito に書いた人が居ない時だけ、そのまわりの粒を消す(関わりの無い見物の人は、消さなくてよい)
//  okiba     ここに字がある技は、支部の新しい元(置き場 place のある物)で動く。どこへでも本当のマスで描くので、A C saki cr pins kesu B0 D0 は要らない。字は、出来事から C と D に何を渡すか
//            'jibun' 撃つ人のマスだけ / 'teki' C と D(3人目から E F)に敵のマス / 'masu' C に狙ったマス、そこに居る敵を foes に / 'hazu' 着くマス(駒が動いた時に出す) / 'mikata' C に対象の人。自分だけが対象なら、C も撃つ人のマス
//            変えたら、node 試す/enshutsu/utsusu.mjs で写し直す(新しい元のファイルと、合格の元のファイルが入れ替わる)
//  machi     ここに訳を書いた技は、実戦では今の汎用の演出のまま(総本部の決め、12/28。進み.md)。消せば専用の絵が出る。試しの miru.mjs では、書いてあっても出る
export const HYOU = {
  一滴の宣戦: { A: [5.5, 8.5], C: [9.5, 8.5], saki: 'mizu', cr: 2.6, hito: { A: 'by', C: 'aite' }, B0: [3.5, 11], D0: [13, 6] },
  引き綱: { okiba: 'teki', nin: 1, den: [[1.33, 'C']] },
  干潟の玉座: { okiba: 'masu' },
  ヴェイドロディス: { okiba: 'teki' },
  'ユオダス・デベシス': { okiba: 'teki', k: .62 },   // C 対象、D E F 超過で一緒に当たった敵。水は[帯電]が爆ぜた敵の所だけに出る。誰も帯電していなければ短く終わる(技の info.DRY)
  嵐芯: { okiba: 'jibun', juris: true },
  リクリース: { okiba: 'hazu' },   // 駒が動いた時に流す(ura.js の 'ugoki')
  檣頭電光: { okiba: 'jibun', HIT: 1, otoMade: 1.32 },
  血潮の暴風域: { okiba: 'jibun' },
  シュヴィトゥリース: { okiba: 'teki', nin: 2 },
  シュティリス: { okiba: 'jibun' },
  スーリマス: { okiba: 'teki', otoSolo: 2.6 },   // C 対象、D E F 水を伝って受けた敵。奥に誰も居なければ、対象を撃つ所で終わる(技の info.SOLO)
  螺旋瀑: { mizuT: 2.1, okiba: 'teki' },
  一片の閃き: { okiba: 'teki', nin: 1, HIT: 1, den: [[1, 'C']] },
  グリアウスミス: { okiba: 'teki', nin: 2, juris: true, den: [[.94, 'C'], [1.54, 'D']] },
  錨を下ろせ: { okiba: 'teki', nin: 1, juris: true },
  // 探索者の呪文。pc は、その呪文を持つ人がこの戦闘に居る時だけ用意する(誰も使わない物で、始まりを重くしない)
  ユミドール: { okiba: 'jibun', pc: true },
  盾壁展開: { okiba: 'mikata', nin: 1, pc: true },
  フロッタージュ: { okiba: 'teki', nin: 1, pc: true },
  ブリュレ: { okiba: 'teki', nin: 1, pc: true },
  誘蛾灯: { okiba: 'teki', nin: 1, pc: true },
  火に油: { okiba: 'mikata', nin: 1, pc: true },
  久遠の狙撃手: { okiba: 'teki', dan: true, pc: true },   // 敵を全部渡すと、いちばん遠い人を狙う。dan は、そこまでの直線のマス数で音を変える(距離-5 の0〜9)
  // 探索者の呪文の作り直し(VFX支部、2027-01-03)。jumon は元の呪文の名(絵が2通りに分かれる物と、後から起きる物)、deru は出す時(無ければ、片付いた時)
  活力回復: { okiba: 'jibun', pc: true },
  刹那の完備: { okiba: 'jibun', pc: true },
  ツァラヴ: { okiba: 'jibun', pc: true },
  不在証明: { okiba: 'jibun', pc: true },
  マルカート: { okiba: 'jibun', pc: true },
  無拍子: { okiba: 'jibun', pc: true },
  剛錨: { okiba: 'jibun', pc: true },
  帳消し: { okiba: 'jibun', pc: true },
  紙一重: { okiba: 'jibun', pc: true },
  その刃は届かない: { okiba: 'jibun', pc: true },
  鉄皮: { okiba: 'jibun', pc: true },
  利息: { okiba: 'jibun', pc: true },
  タネム: { okiba: 'jibun', pc: true },
  時を追い越す脈拍: { okiba: 'jibun', pc: true },
  止血: { okiba: 'mikata', nin: 1, pc: true },
  金貨の雨: { okiba: 'mikata', nin: 1, pc: true },
  融雪掌: { okiba: 'mikata', nin: 1, pc: true },
  返礼: { okiba: 'mikata', nin: 1, pc: true },
  恩赦の鐘: { okiba: 'mikata', nin: 1, pc: true },
  遅効性返報術: { okiba: 'mikata', nin: 1, pc: true },
  嵐芯_探索者: { okiba: 'mikata', nin: 1, jumon: '嵐芯', pc: true },
  蹉跌: { okiba: 'teki', nin: 1, pc: true },
  レイヴォルト: { okiba: 'teki', nin: 1, pc: true },
  励磁: { okiba: 'teki', nin: 1, pc: true },
  消光: { okiba: 'teki', nin: 1, pc: true },
  スコルダトゥーラ: { okiba: 'teki', nin: 1, pc: true },
  白羽の矢: { okiba: 'teki', nin: 1, pc: true },
  裂紋: { okiba: 'teki', nin: 1, pc: true },
  蝕刃の雫: { okiba: 'teki', nin: 1, pc: true },
  逆巻く血潮: { okiba: 'teki', nin: 1, pc: true },
  簒奪の杯: { okiba: 'teki', nin: 1, pc: true },
  結縛: { okiba: 'teki', nin: 1, pc: true },
  ハープトワーフ: { okiba: 'teki', nin: 1, pc: true },
  'トリル・エクセキューション': { okiba: 'teki', nin: 1, pc: true },
  先回り: { okiba: 'teki', nin: 1, pc: true },
  繚乱の紅: { okiba: 'teki', pc: true },
  舌禍: { okiba: 'teki', nin: 1, ugoku: true, pc: true },
  手繰り寄せ: { okiba: 'teki', nin: 1, ugoku: true, pc: true },
  曳航の鉤縄: { okiba: 'teki', nin: 1, ugoku: true, pc: true },
  向かい風の矢: { okiba: 'teki', nin: 1, ugoku: true, pc: true },
  踏み換え: { okiba: 'mikata', nin: 1, pc: true },
  執拗な刃: { okiba: 'mochinushi', nin: 1, pc: true },
  鋭刃: { okiba: 'mochinushi', nin: 1, pc: true },
  'バッソ・コンティヌオ': { okiba: 'minna', nin: 4, pc: true },
  リプリーザ: { okiba: 'minna', nin: 4, pc: true },
  湧き水: { okiba: 'masu1', pc: true },
  待宵: { okiba: 'masu1', pc: true },
  地の骨格: { okiba: 'masu2', pc: true },
  万灯: { okiba: 'masu1', hiro: 3, pc: true },
  制圧網: { okiba: 'masu1', hiro: 2, pc: true },
  ブレシュ: { okiba: 'masu1', pc: true },
  貫く尖塔: { okiba: 'teki', nin: 1, dai: true, pc: true },
  呪文貫き: { okiba: 'teki', nin: 1, uchikeshi: true, pc: true },
  瞬踏: { okiba: 'hazu', deru: 'ugoki', pc: true },
  稲走り: { okiba: 'hazu', deru: 'ugoki', pc: true },
  翻身: { okiba: 'hazu', deru: 'ugoki', pc: true },
  'エクストラ・ムロス': { okiba: 'hazu', deru: 'ugoki', pc: true },
  鉄騎の進軍: { okiba: 'hazu', deru: 'ugoki', pc: true },
  夜行: { okiba: 'hazu', deru: 'ugoki', hito: true, pc: true },
  夜行_戻り: { okiba: 'hazu', deru: 'ugoki', jumon: '夜行', pc: true },
  走射連弓: { okiba: 'hashiru', deru: 'attack.declared', pc: true },
  アニモ: { okiba: 'mikata', nin: 1, pc: true },
  アニモ_解放: { okiba: 'mikata', nin: 1, jumon: 'アニモ', pc: true },
  クラボ: { okiba: 'teki', nin: 1, pc: true },
  クラボ_起爆: { okiba: 'teki', nin: 2, jumon: 'クラボ', pc: true },
  虚実: { okiba: 'teki', nin: 1, pc: true },
  虚実_反発: { okiba: 'teki', nin: 3, jumon: '虚実', pc: true },
  嵐芯_命中: { okiba: 'teki', nin: 1, jumon: '嵐芯', deru: 'attack.hit', pc: true },
  返礼_報復: { okiba: 'teki', nin: 1, jumon: '返礼', deru: 'houfuku', pc: true },
  遅効性返報術_着: { okiba: 'jibun', jumon: '遅効性返報術', deru: 'okure', pc: true },
  待宵_発動: { okiba: 'jibun', jumon: '待宵', deru: 'fumu', pc: true },
  ハープトワーフ_帰還: { okiba: 'masu1', hitori: true, nin: 3, jumon: 'ハープトワーフ', deru: 'ban-owari', pc: true },
  石柱_壊れる: { okiba: 'masu1', jumon: '地の骨格', deru: 'kowareru', pc: true },
  柘榴の殻: { okiba: 'teki', nin: 1, pc: true },
  ヘリオトロープ: { okiba: 'mikata', nin: 2, pc: true },
  錨を下ろせ_探索者: { okiba: 'teki', nin: 1, jumon: '錨を下ろせ', pc: true },
};
/** 新しい元の技の、place() に渡す物を作る。居ない敵は必ず null(渡さないと、見本の敵を描く)。マスは本当の盤のマスで、真ん中は .5 */
/** 狙った3×3の真ん中。もう水の在ったマスは「湧いた」に入らないので、湧いたマスを全部含む3×3のうち、残りも水か、当たった人の居るマスで埋まる物を選ぶ */
function sannosan(x, hito) {
  const l = x.mizu ?? []; if (!l.length) return null; const us = l.map((p) => p[0]), vs = l.map((p) => p[1]), mae = new Set((x.mizuba ?? []).map(String)), aru = new Set([...mae, ...l.map(String)]); let iti = null, ten = -1e9;
  for (let u = Math.max(...us) - 1; u <= Math.min(...us) + 1; u++) for (let v = Math.max(...vs) - 1; v <= Math.min(...vs) + 1; v++) { let n = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (aru.has(`${u + i},${v + j}`)) n++; for (const p of hito) if (Math.abs(p[0] - .5 - u) < 1.1 && Math.abs(p[1] - .5 - v) < 1.1) n += .5; if (n > ten) { ten = n; iti = [u + .5, v + .5]; } }
  return iti;
}
function okibaBasho(na, t, x, koko, by) {
  if (TASHI.has(t.okiba) || t.ugoku || t.dai || t.hito) return tashi(na, t, x, koko, by);
  const naka = (p) => [p[0] + .5, p[1] + .5], mizu = (x.mizu ?? []).map(naka), heikin = (l) => (l.length ? [0, 1].map((i) => l.reduce((a, p) => a + p[i], 0) / l.length) : null), hito = (x.to ?? []).filter((id) => id !== x.by && koko(id)).slice(0, t.nin ?? 4), koma = { A: x.by, B: null }, saki = {}, tai = {}, iru = {};
  if (t.okiba !== 'jibun' && t.okiba !== 'hazu') hito.forEach((id, i) => { const n = 'CDEF'[i]; koma[n] = id; iru[n] = koko(id); const s = x.saki?.[id] ?? (x.moto?.[id] ? x.doko?.[id] : null); if (s) saki[n] = naka(s); });
  for (const n of 'CDEF') tai[n] = koma[n] ? x.tai?.[koma[n]] ?? 0 : 0;   // 渡さないと、見本の数(帯電している)で描く技がある
  const nerai = t.okiba === 'masu' ? sannosan(x, hito.map(koko)) ?? heikin(mizu) ?? iru.C ?? by : t.okiba === 'hazu' ? (x.saki?.[x.by] ? naka(x.saki[x.by]) : by) : t.okiba === 'mikata' ? iru.C ?? by : iru.C ?? null, water = x.mizuba?.map(naka) ?? [], umi = x.mizu?.length > 1 ? new Set([...x.mizu, ...(x.mizuba ?? [])].map(String)) : undefined;
  return { t, koma, naka: heikin(mizu), mizu, basho: (O) => { const h = O.HOME[na]; if (!h) throw new Error('置き場に無い: ' + na); return { ...h, A0: h.A, C0: h.C, A: by, C: nerai, D: h.spot ? null : iru.D ?? null, E: iru.E, F: iru.F, ...(h.spot ? { foes: [iru.C, iru.D].filter(Boolean) } : {}), charge: tai, to: saki, water, umi }; } };
}
// 置き場に足した言葉(VFX支部の見本)。'mochinushi' A に対象の人(武器の持ち主) / 'minna' 味方全員 / 'masu1' 狙った場所の真ん中(hiro 2・3 は広さ) / 'masu2' 狙った2つのマス / 'hashiru' 走って、to.C で止まる(相手は居ない)。hitori: 中の人を foes でなく D E F に渡す。ugoku: 動かなかった時も、着いたマスに今のマスを渡す。hito: 着くマスの技で、通り抜けた敵も渡す。dai: D に伸びる柱のマス
//   x.nerai 狙ったマスの並び、x.dai 柱のマス
const naka = (p) => [p[0] + .5, p[1] + .5], hei = (l) => [0, 1].map((i) => l.reduce((a, q) => a + q[i], 0) / l.length);
/** 狙った場所の真ん中。2×2 はマスの角(整数)、3×3 は真ん中のマス(.5)になる */
const mannaka = (cells, p, hiro) => (cells.length ? hei(cells) : !p.length ? null : [0, 1].map((i) => { const v = p.map((q) => q[i]), lo = Math.min(...v), hi = Math.max(...v); return hiro === 2 ? (hi > lo ? (hi + lo) / 2 : hi + .5) : hiro === 3 ? Math.min(lo + 1, Math.max(hi - 1, Math.round(hei(p)[i] - .5) + .5)) : hei(p)[i]; }));
/** 動いた道の上に居る人。夜行で、通り抜けた敵を選ぶ時に使う。hito は [[id, マス], …] */
export const michi = (a, c, hito) => { const d = [c[0] - a[0], c[1] - a[1]], l = Math.hypot(...d) || 1, e = d.map((v) => v / l); return hito.map(([id, p]) => [id, (p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1], Math.abs((p[0] - a[0]) * e[1] - (p[1] - a[1]) * e[0])]).filter(([, s, w]) => s > .4 && s < l - .4 && w < .6).sort((p, q) => p[1] - q[1]).map(([id]) => id); };
const TASHI = new Set(['mochinushi', 'minna', 'masu1', 'masu2', 'hashiru']);
export function tashi(na, t, x, koko, by) {
  const hito = (x.to ?? []).filter((id) => id !== x.by && koko(id)).slice(0, t.nin ?? 4), p = hito.map(koko), cells = (x.nerai ?? x.mizu ?? []).map(naka), water = x.mizuba?.map(naka) ?? [], koma = { A: x.by, B: null }, tai = {}, to = {};
  let A = by, C = null, D = null, E = null, F = null, foes;
  if (t.okiba === 'hashiru') { const s = x.saki?.[x.by]; if (s) to.C = naka(s); }   // 走る所だけ(走射連弓)。to.C は、射つマス
  else if (t.okiba === 'mochinushi') { koma.A = hito[0] ?? x.by; A = p[0] ?? by; }
  else {
    hito.forEach((id, i) => { const n = 'CDEF'[i], s = x.saki?.[id] ?? (x.moto?.[id] ? x.doko?.[id] : null); koma[n] = id; if (s) to[n] = naka(s); else if (t.ugoku) to[n] = koko(id); });
    if (t.okiba === 'teki' || t.okiba === 'mikata') [C, D, E, F] = [p[0] ?? null, p[1] ?? null, p[2], p[3]];
    else { foes = p.slice(0, 2); E = p[2]; F = p[3]; C = t.okiba === 'hazu' ? (x.saki?.[x.by] ? naka(x.saki[x.by]) : by) : t.okiba === 'masu2' ? cells[0] ?? by : t.okiba === 'masu1' ? mannaka(cells, p, t.hiro) ?? by : null; if (t.okiba === 'masu2') foes = cells.slice(1, 2); if (t.hitori) { foes = undefined; [D, E, F] = p; D ??= null; for (const [i, n] of ['D', 'E', 'F'].entries()) koma[n] = hito[i]; koma.C = null; } }
    if (t.dai && x.dai) D = naka(x.dai);
  }
  for (const n of 'CDEF') tai[n] = koma[n] ? x.tai?.[koma[n]] ?? 0 : 0;
  return { t, koma, naka: cells.length ? hei(cells) : null, mizu: cells, basho: (O) => { const h = O.HOME[na]; if (!h) throw new Error('置き場に無い: ' + na); return { ...h, A0: h.A, C0: h.C, A, C, D, E, F, ...(foes ? { foes } : {}), charge: tai, to, water }; } };
}
/** 表と、起きた事(x)から、写し方の材料を作る。koko は駒の id → マス */
export function atehameru(na, x, koko) {
  const t = HYOU[na]; if (!t) return null; const by = koko(x.by); if (!by) return null;
  if (t.okiba) return okibaBasho(na, t, x, koko, by);
  const hito = (x.to ?? []).filter((id) => id !== x.by && koko(id)), mizu = (x.mizu ?? []).map(([u, v]) => [u + .5, v + .5]), naka = mizu.length ? [mizu.reduce((a, p) => a + p[0], 0) / mizu.length, mizu.reduce((a, p) => a + p[1], 0) / mizu.length] : null, dare = (w) => (w === 'by' ? x.by : w === 'aite' ? hito[0] ?? null : w === 'aite2' ? hito[1] ?? null : w === 'aite3' ? hito[2] ?? null : null);
  const saki = t.C ? (t.saki === 'mizu' ? naka ?? koko(hito[0]) : t.saki === 'mizu0' ? mizu[0] ?? koko(hito[0]) : t.saki === 'by' ? by : koko(hito[0]) ?? naka) ?? (/^mizu/.test(t.saki) && x.to?.includes(x.by) ? by : null) : null;
  const doko = (w) => (Array.isArray(w) ? [by[0] + w[0], by[1] + w[1]] : w === 'mizu' ? naka : w === 'saki' ? saki : dare(w) ? koko(dare(w)) : null);
  const h = t.hito ?? { A: 'by' }, koma = {}; for (const n of 'ABCD') koma[n] = h[n] ? dare(h[n]) : null;
  const pins = (t.pins ?? []).map((p) => ({ p0: p.p0, p1: doko(p.to), r: p.r ?? 1.5, masu: p.masu, nobi: p.nobi }));
  if (!hito.length) for (const [u, v, r] of t.kesu ?? []) pins.push({ p0: [u, v], p1: null, r: r ?? 1.3, nobi: .5 });
  if (t.C && saki && t.cr !== 0) pins.push({ p0: t.C, p1: saki, r: t.cr ?? 1.6 });
  for (const n of 'BD') if (t[n + '0'] && h[n] && !koma[n]) pins.push({ p0: t[n + '0'], p1: null, r: 1, nobi: .3 });
  return { t, koma, u: { A: t.A, C: t.C ?? null, a: by, c: saki, pins, rA: t.rA, rC: t.rC }, naka, mizu };
}
