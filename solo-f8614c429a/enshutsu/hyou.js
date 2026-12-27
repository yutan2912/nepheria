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
//  otoMade   音をこの秒までで消す(絵を途中までしか流さない技)   den  [[秒, 'C'], …] その秒に、その人の足元が潮溜まりなら、水に電流を走らせる
//  oto       音の大きさ(1 がそのまま)   ma 着弾の後、次の手まで待つ秒(初めは .8)
//  kesu      相手が1人も居ない時に、見本の敵のまわりの粒と印を消す所。[[横, 縦, 半径], …]
//  k         描く細かさ(1 がそのまま)。雲のように、広くて重い技だけ下げる
//  B0, D0    見本で B と D が立っているマス。hito に書いた人が居ない時だけ、そのまわりの粒を消す(関わりの無い見物の人は、消さなくてよい)
//  okiba     ここに字がある技は、支部の新しい元(置き場 place のある物)で動く。どこへでも本当のマスで描くので、A C saki cr pins kesu B0 D0 は要らない。字は、出来事から C と D に何を渡すか
//            'jibun' 撃つ人のマスだけ / 'teki' C と D(3人目から E F)に敵のマス / 'masu' C に狙ったマス、そこに居る敵を foes に / 'hazu' 着くマス(駒が動いた時に出す)
//            変えたら、node 試す/enshutsu/utsusu.mjs で写し直す(新しい元のファイルと、合格の元のファイルが入れ替わる)
//  machi     ここに訳を書いた技は、実戦では今の汎用の演出のまま(総本部の決め、12/28。進み.md)。消せば専用の絵が出る。試しの miru.mjs では、書いてあっても出る
export const HYOU = {
  一滴の宣戦: { A: [5.5, 8.5], C: [9.5, 8.5], saki: 'mizu', cr: 2.6, hito: { A: 'by', C: 'aite' }, B0: [3.5, 11], D0: [13, 6] },
  引き綱: { okiba: 'teki', nin: 1, den: [[1.33, 'C']] },
  干潟の玉座: { okiba: 'masu' },
  ヴェイドロディス: { machi: '水と敵のマスの直し待ち', A: [5.5, 9.5], C: [11.5, 8.5], saki: 'aite', hito: { A: 'by', C: 'aite', D: 'aite2' }, B0: [3.5, 12.5] },
  'ユオダス・デベシス': { machi: '軽い画質の返事待ち', A: [4.5, 9.5], C: [11.5, 11], saki: 'mizu', cr: 3.4, k: .62, hito: { A: 'by', C: 'aite', D: 'aite2' }, D0: [12.5, 11.5] },
  嵐芯: { okiba: 'jibun', juris: true },
  リクリース: { okiba: 'hazu' },   // 駒が動いた時に流す(ura.js の 'ugoki')
  檣頭電光: { okiba: 'jibun', HIT: 1, otoMade: 1.32 },
  血潮の暴風域: { okiba: 'jibun' },
  シュヴィトゥリース: { okiba: 'teki', nin: 2 },
  シュティリス: { okiba: 'jibun' },
  スーリマス: { machi: '報酬で渡すまで明かさない', A: [2.4, 8.5], C: [9.5, 8.5], saki: 'aite', hito: { A: 'by', C: 'aite', D: 'aite2' }, B0: [3.4, 13.3] },
  螺旋瀑: { mizuT: 2.1, okiba: 'teki' },
  一片の閃き: { okiba: 'teki', nin: 1, HIT: 1, den: [[1, 'C']] },
  グリアウスミス: { okiba: 'teki', nin: 2, juris: true, den: [[.94, 'C'], [1.54, 'D']] },
  錨を下ろせ: { okiba: 'teki', nin: 1, juris: true },
};
/** 新しい元の技の、place() に渡す物を作る。居ない敵は必ず null(渡さないと、見本の敵を描く)。マスは本当の盤のマスで、真ん中は .5 */
/** 狙った3×3の真ん中。もう水の在ったマスは「湧いた」に入らないので、湧いたマスを全部含む3×3のうち、残りも水か、当たった人の居るマスで埋まる物を選ぶ */
function sannosan(x, hito) {
  const l = x.mizu ?? []; if (!l.length) return null; const us = l.map((p) => p[0]), vs = l.map((p) => p[1]), mae = new Set((x.mizuba ?? []).map(String)), aru = new Set([...mae, ...l.map(String)]); let iti = null, ten = -1e9;
  for (let u = Math.max(...us) - 1; u <= Math.min(...us) + 1; u++) for (let v = Math.max(...vs) - 1; v <= Math.min(...vs) + 1; v++) { let n = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (aru.has(`${u + i},${v + j}`)) n++; for (const p of hito) if (Math.abs(p[0] - .5 - u) < 1.1 && Math.abs(p[1] - .5 - v) < 1.1) n += .5; if (n > ten) { ten = n; iti = [u + .5, v + .5]; } }
  return iti;
}
function okibaBasho(na, t, x, koko, by) {
  const naka = (p) => [p[0] + .5, p[1] + .5], mizu = (x.mizu ?? []).map(naka), heikin = (l) => (l.length ? [0, 1].map((i) => l.reduce((a, p) => a + p[i], 0) / l.length) : null), hito = (x.to ?? []).filter((id) => id !== x.by && koko(id)).slice(0, t.nin ?? 4), koma = { A: x.by, B: null }, saki = {}, tai = {}, iru = {};
  if (t.okiba !== 'jibun' && t.okiba !== 'hazu') hito.forEach((id, i) => { const n = 'CDEF'[i]; koma[n] = id; iru[n] = koko(id); const s = x.saki?.[id] ?? (x.moto?.[id] ? x.doko?.[id] : null); if (s) saki[n] = naka(s); });
  for (const n of 'CD') tai[n] = koma[n] ? x.tai?.[koma[n]] ?? 0 : 0;
  const nerai = t.okiba === 'masu' ? sannosan(x, hito.map(koko)) ?? heikin(mizu) ?? iru.C ?? by : t.okiba === 'hazu' ? (x.saki?.[x.by] ? naka(x.saki[x.by]) : by) : iru.C ?? null, water = x.mizuba?.map(naka) ?? [], umi = x.mizu?.length > 1 ? new Set([...x.mizu, ...(x.mizuba ?? [])].map(String)) : undefined;
  return { t, koma, naka: heikin(mizu), mizu, basho: (O) => { const h = O.HOME[na]; if (!h) throw new Error('置き場に無い: ' + na); return { ...h, A0: h.A, C0: h.C, A: by, C: nerai, D: h.spot ? null : iru.D ?? null, E: iru.E, F: iru.F, ...(h.spot ? { foes: [iru.C, iru.D].filter(Boolean) } : {}), charge: tai, to: saki, water, umi }; } };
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
