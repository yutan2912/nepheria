// サブコンセプト(軸)と、軸ごとの核の、id と名前だけの表。キャラシの欄「サブコンセプト」の字(例「自傷軸《柘榴の殻》《逆巻く血潮》、出血軸《簒奪の杯》」)と、頭脳が読む形 [{ id: 軸, kaku: [核…] }] を行き来する。どちらも、先に書いた軸と核ほど優先する。
// 軸の中身(aishou/)は大きいので、写しを作る所、受け取る所、編集画面のカード、対戦の板は、この小さい表だけを見る。どれが手持ちに合うかと、決まりの中身は aishou/kaku.js が決める。
// 下の3つの表は、aishou/ の表から 試す/genri/sabukon/hyou.mjs が書く。軸や核を直したら、`node 試す/genri/sabukon/hyou.mjs --kaku` で書き直す(手で直さない)
//   JIKU_NA [軸の id, 名前] / KAKU_NA [核の id, 名前, 軸の id, 決まりの id の頭] / FUTATSU_NA [決まりの id の頭, 2つの軸]
// ここから表
export const JIKU_NA = [
  ["jishou", "自傷軸"],
  ["shukketsu", "出血軸"],
  ["taiden", "帯電軸"],
  ["nenshou", "燃焼軸"],
  ["souen", "操炎軸"],
  ["buki", "武装付与軸"],
  ["sogeki", "狙撃軸"],
  ["kousei", "構成体軸"],
  ["kaihi", "回避軸"],
  ["debafu", "デバフ軸"],
  ["sousai", "相殺軸"],
];
export const KAKU_NA = [
  ["surging-veins", "逆巻く血潮", "jishou", "sakamaku"],
  ["execution-by-blood-seal", "緋色の断頭", "jishou", "dantou"],
  ["pomegranate-shell", "柘榴の殻", "jishou", "zakuro"],
  ["chalice-of-usurpation", "簒奪の杯", "shukketsu", "sandatsu"],
  ["dripping-edge", "蝕刃の雫", "shukketsu", "sakizuke"],
  ["jr-juodas-debesis", "ユオダス・デベシス", "taiden", "yuodasu"],
  ["jr-single-glint", "一片の閃き", "taiden", "hitohira"],
  ["tidecall-earring", "潮鳴りの耳飾り", "taiden", "shionari"],
  ["jr-stilis", "シュティリス", "taiden", "mizu"],
  ["brule", "ブリュレ", "nenshou", "buryure"],
  ["wildfire-throng", "群れの焼き討ち", "souen", "yakiuchi"],
  ["running-volley", "走射連弓", "buki", "renkyuu"],
  ["am-pc-marcato", "マルカート", "buki", "marukaato"],
  ["jr-tempest-veins", "血潮の暴風域", "buki", "boufuu"],
  ["kokuin:簡易接触起動刻印:閃結", "刻印の閃結", "buki", "senketsu"],
  ["clavo", "クラボ", "buki", "kurabo"],
  ["animo", "アニモ", "buki", "animo"],
  ["body-warp-of-gorgoroth", "ゴルゴロスのボディ・ワープ", "buki", "wappu"],
  ["yg-gilded-fury", "金色夜叉", "buki", "yasha"],
  ["am-pc-scordatura", "スコルダトゥーラ", "buki", "sukoruda"],
  ["eternal-sniper", "久遠の狙撃手", "sogeki", "kuon"],
  ["marked-feather", "白羽の矢", "sogeki", "shiraha"],
  ["frame-of-the-void", "虚空の窓枠", "sogeki", "mado"],
  ["piercing-spire", "貫く尖塔", "kousei", "sekichuu"],
  ["body-double", "影武者", "kousei", "kage"],
  ["oroshi", "颪", "kaihi", "oroshi"],
  ["hair-s-breadth", "紙一重", "kaihi", "kamihitoe"],
  ["yg-flash", "不在証明", "kaihi", "fuzai"],
  ["shieldwall-deployment", "盾壁展開",null,"tateheki"],
  ["elder-sign", "旧き印",null,"kekkai"],
  ["solo-act", "一人舞台",null,"butai"],
  ["heliotrope", "ヘリオトロープ",null,"heriotoroopu"],
  ["requital", "返礼",null,"henrei"],
  ["moth-lantern", "誘蛾灯",null,"yuuga"],
  ["brew-space-mead", "宇宙の蜜酒",null,"mitsushu"],
  ["yg-coinfall", "金貨の雨",null,"kinka"],
  ["wellspring", "湧き水",null,"wakimizu"],
  ["am-pc-ripresa", "リプリーザ",null,"ripurii"],
  ["mists-of-rlyeh", "ルルイエの霧", "debafu", "kiri"],
  ["yg-grappling-tow", "曳航の鉤縄", "debafu", "hikiyose"],
  ["reel-in", "手繰り寄せ", "debafu", "taguru"],
  ["suppression-net", "制圧網", "debafu", "seiatsu"],
  ["spell-piercer", "呪文貫き", "sousai", "tsuranuki"],
  ["cloud-memory", "記憶を鈍らせる", "sousai", "nibura"],
  ["puppeteers-cue", "傀儡廻し",null,"kugutsu"],
];
export const FUTATSU_NA = [
  ["jishu", ["jishou", "shukketsu"]],
  ["jiso", ["jishou", "sogeki"]],
  ["buta", ["buki", "taiden"]],
];
// ここまで表

/** 選べる数。軸の数と、1つの軸の核の数。核の数は、ここを変えるだけで、頭脳も画面も合わせて変わる */
export const JIKU_MADE = 3, KAKU_MADE = 2;
const narasu = (s) => String(s ?? '').normalize('NFKC').trim(), MAE_NA = { 武器強化軸: 'buki' };   // MAE_NA: 前の名前で書いてあるシートを読むため
/** 呪文か装備の名前 → 核の id。表に無い呪文は「jumon:名前」。頭脳(aishou/kaku.js)が、本人の呪文から同じ名前の物を引く */
export const kakuId = (na) => { const t = narasu(na).replace(/[《》\n]/g, ''); return t ? KAKU_NA.find((k) => narasu(k[1]) === t)?.[0] ?? 'jumon:' + [...t].slice(0, 40).join('') : null; };
/** 「jumon:名前」の名前。ほかの id なら空 */
export const jumonNa = (id) => /^jumon:([^《》\n]{1,60})$/.exec(id ?? '')?.[1] ?? '';
export const jikuNa = (id) => JIKU_NA.find((j) => j[0] === id)?.[1] ?? '', kakuNa = (id) => KAKU_NA.find((k) => k[0] === id)?.[1] ?? jumonNa(id);
/** 核の欄を、いつも並びにする。核を1つしか選べなかった時の形(id が1つか、null)も読む */
export const kakuL = (v) => [...new Set((Array.isArray(v) ? v : [v]).filter((k) => k && typeof k === 'string'))];
/** 1つの名前。「自傷軸《柘榴の殻》《逆巻く血潮》」。核を決めていなければ「自傷軸」 */
export const na = ({ id, kaku }) => jikuNa(id) + kakuL(kaku).filter(kakuNa).map((k) => `《${kakuNa(k)}》`).join('');
/** 並びを、この版が知っている物だけにする。知らない軸は落とす。知らない核は、その核だけを落とす。どの軸にも、好きな呪文を核に入れられる。同じ軸が2つある時は先の方だけ。並びの順は、本人が選んだ順 */
export function tadasu(l) {
  const out = []; for (const q of Array.isArray(l) ? l : []) { if (out.length >= JIKU_MADE) break; if (!q || !jikuNa(q.id) || out.some((x) => x.id === q.id)) continue; out.push({ id: q.id, kaku: kakuL(kakuL(q.kaku).filter(kakuNa).map((k) => (jumonNa(k) ? kakuId(jumonNa(k)) : k))).slice(0, KAKU_MADE) }); } return out;
}
/** シートの字 → 並び。《 》は、すぐ前の軸の核になる。読めない所は飛ばす */
export function yomu(ji) {
  const out = []; for (const [, k, j] of String(ji ?? '').matchAll(/《([^《》]*)》|([^、,，・《》\n]+)/g)) if (k !== undefined) { const q = out.at(-1); q?.kaku.push(kakuId(k)); } else if (j.trim()) out.push({ id: JIKU_NA.find((x) => narasu(x[1]) === narasu(j))?.[0] ?? MAE_NA[narasu(j)], kaku: [] });
  return tadasu(out);
}
/** 並び → シートの字。何も無ければ空(おまかせ) */
export const kaku = (l) => tadasu(l).map(na).join('、');
/** シートの欄「刻印」の字 → 着けている刻印の、核としての id(例「kokuin:簡易接触起動刻印:閃結」) */
export const kokuinNo = (ji) => { try { return JSON.parse(ji || '[]').filter((x) => x?.equipped && x.name).map((x) => 'kokuin:' + narasu(x.name)); } catch { return []; } };
/** 核に選んだ刻印のうち、着けていない物を外す。頭脳(aishou/kaku.js)は、核に選んである刻印を、着けているかを見ずに働かせるので、頭脳へ渡す前に通す。aru: 上の答え */
export const tsukete = (l, aru) => l.map((q) => ({ ...q, kaku: kakuL(q.kaku).filter((k) => !/^kokuin:/.test(k) || aru.includes(narasu(k))) }));
/** 決まりの id が、どの軸のどの核の物か。{ kagi: 組の印, na: 「《緋色の断頭》」 }。核の決まりでなければ null。k-yori-<核の id> と k-nokosu-<核の id> は、選んだ核を唱える決まりと、そのMPを残す決まり。表に無い呪文なら na の代わりに jumon(呪文の id)を返すので、名前は読む所が引く */
export function demoto(id) {
  const kakuNo = (k) => (k ? { kagi: 'k-' + k[3], na: `《${k[1]}》` } : null), [, yori] = /^k-(?:yori|nokosu)-(.+?)(?:--\d+)?$/.exec(id ?? '') ?? []; if (yori) return kakuNo(KAKU_NA.find((x) => x[0] === yori)) ?? { kagi: 'k-yori-' + yori, na: '', jumon: yori };
  const [, t, m] = /^([kaf])-([a-z]+)-/.exec(id ?? '') ?? []; if (!t) return null; if (t === 'a') return jikuNa(m) && { kagi: t + '-' + m, na: jikuNa(m) };
  if (t === 'k') return kakuNo(KAKU_NA.find((x) => x[3] === m)); const f = FUTATSU_NA.find((x) => x[0] === m); return f && { kagi: t + '-' + m, na: f[1].map(jikuNa).join('と') };
}
/** 自分の動きのうち、前から在る決まりを書き換えた物か(編集画面の「これを元に書き換える」は、元の決まりの id の頭に k- を付けて足す)。書き換えた物は、その1本の代わりになるだけで、同じ呪文のほかの決まりを外さない */
export const kakikaeta = (id) => /^k-/.test(id ?? '');
