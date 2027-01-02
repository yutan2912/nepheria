// 行動原理の言葉の表。「もし〜なら、〜する」の1行(原理)を組む、条件と行動の一覧。
// キャラシの編集の画面(site/gamen/genri-ran.js)、頭脳(genri.js)、役職の決まり(yaku-genri.js)、軸になる呪文の決まり(jiku.js)が、どれもこの表だけを見る。言葉を足す時は、ここと genri.js の JOUKEN_MIRU / 行動の読み方に同じ id を足す。
//
// 原理1つの形: { id, on, moshi: [{ k, h, v, n }], mata: [[{ k, h, v, n }]], suru: { k, n, to, jun, v, by, x, chouka, masu }, tsuyo }
//   id     その人の中で重ならない短い字
//   on     false なら働かない
//   moshi  条件の、1つ目の組。組の中は「かつ」で、全部そろった時にその組がそろう。空で、mata も無ければ「いつも」。JOUKEN_MADE 個まで
//   mata   2つ目からの組の並び。組と組は「または」で、どれか1つの組がそろえば働く。無い時は欄ごと付けない(前の版が書いた原理と、1字も変わらない)。moshi も入れて KUMI_MADE 組、条件は全部で JOUKEN_ZENBU 個まで。組を全部見る時は kumiNo(g)。空の組は捨てて、残った組を前へ送る。入りきらない組は、途中で切らずに組ごと捨てる(切ると、残った条件だけで働く、ゆるい組になる)
//            k 条件の id / h 比べ方(le 以下・ge 以上・eq ちょうど・aru はい・nai いいえ) / v 数 / n 効果の名前・呪文の id・PCの名前・選んだ物の id
//            「敵」と「味方」の条件は、当てはまる相手を選ぶ条件でもある。suru.to が foe / ally の時は、条件に当てはまった相手だけが対象になる。組が2つ以上の時は、そろった組の相手を合わせる
//   suru   する事。k 行動の id / n 呪文・武器・能力の id か、種類の id / to 相手(auto me foe ally) / jun 相手が何人もいる時の選び方 / v 数 / by 期限のラウンド / x 払う数(数か 'max' 'min') / chouka 超過を払うか / masu 場に置く物を、to の人から何マス以内に置くか(置く呪文と能力だけ。無ければ、その物の広さから決める)
//   tsuyo  3=必ず、2=なるべく、0=しない
// シートには { v: 1, l: [原理…], off: [切った決まりの id…] } を JSON の字で入れる(欄の名前は「行動原理」)。off は、役職と呪文の決まりのうち、本人が切った物

/** 呪文の決まり(jiku.js)と役職の決まり(yaku-genri-*.js)を、自動で働かせるか。false の間は、本人が書いた決まりだけが働き、編集の画面にも並べない */
export const JIDOU = { jiku: ['kuon'], yaku: [], tate: false, kaku: true, kakuOmakase: false }; // tate: 盾の味方と殴る人の、入る順の決まり(役職の組で決まる。genri.js の TATE)
/** 上の切り替えを読む。true は全部、false は無し、並びは、そこに id が在る物だけ(空の並びは false と同じ)。k は jiku か yaku、id は jiku.js の決まりの id か、役職の id。id を渡さない時は、1つでも働く物があるか */
export const jidou = (k, id) => { const v = JIDOU[k]; return Array.isArray(v) ? (id === undefined ? v.length > 0 : v.includes(id)) : !!v; };
export const TSUYOSA = [{ id: 3, na: '必ず' }, { id: 2, na: 'なるべく' }, { id: 0, na: 'しない' }];
export const GENRI_MADE = 100, JOUKEN_MADE = 8, KUMI_MADE = 6, JOUKEN_ZENBU = 24;
const KURABE = { le: '以下', ge: '以上', eq: 'ちょうど' };
/** 条件の組。画面の左に並べる順 */
export const KUMI_J = [{ id: 'jibun', na: '自分' }, { id: 'teki', na: '敵' }, { id: 'mikata', na: '味方' }, { id: 'koka', na: '効果と場' }, { id: 'jumon', na: '呪文' }, { id: 'nagare', na: '戦いの流れ' }, { id: 'warikomi', na: '割り込み' }];
/** 行動の組 */
export const KUMI_K = [{ id: 'waza', na: '呪文と攻撃' }, { id: 'ichi', na: '立ち位置' }, { id: 'nerai', na: '狙う相手' }, { id: 'nokosu', na: '残す・進める' }, { id: 'warikomi', na: '割り込み' }];

const kazu = (na, tani = '') => (h, v) => (h === 'le' && v === 0 ? `${na}が0${tani}` : h === 'eq' ? `${na}がちょうど${v}${tani}` : `${na}が${v}${tani}${KURABE[h]}`);
const umu = (aru, nai) => (h) => (h === 'nai' ? nai : aru);
/** 付いている物の名前にこう書いた時は、その名の物でなく、状態異常のどれか1つでも付いているかを見る。数は、何種類付いているか(genri.js の ijou) */
export const IJOU = '状態異常';
const tsuki = (na) => (h, v, n) => { const ij = n === IJOU, k = na + (ij ? n : `[${n}]`); return h === 'nai' ? `${k}が付いていない` : v > 1 ? `${k}が${v}${ij ? 'つ' : ''}以上付いている` : `${k}が付いている`; };
/** 場に残る物のうち、置いた本人だけが使う物。頭脳も、自分が置いた分だけを見る(ba-mono.js)。tsuku: 本人に付いている効果としても見えるか(窓は、場にだけ在る)、soba: 近くに居る事に意味が在るか。辞書の全部と合っているかは、試す/genri/nokoru/katachi.mjs で見る */
export const JIBUN_NO = new Map([['水源', { tsuku: true, soba: true }], ['影武者', { tsuku: true, soba: true }], ['窓', { tsuku: false, soba: false }]]);
const K = (id, kumi, na, tani, min, max, v, h = ['le', 'ge'], bun = kazu(`${na}`, tani), o = {}) => ({ id, kumi, na, kata: 'kazu', tani, min, max, v, h, bun, ...o });
const W = (id, kumi, na, v, h, bun, o = {}) => ({ id, kumi, na, kata: 'wari', tani: '%', min: 0, max: 100, v, h, bun: bun ?? kazu(na, '%'), ...o });
const U = (id, kumi, na, aru, nai, o = {}) => ({ id, kumi, na, kata: 'umu', h: nai ? ['aru', 'nai'] : ['aru'], bun: umu(aru, nai), aru, nai, ...o });
const T = (id, kumi, na, atama, o = {}) => ({ id, kumi, na, kata: 'tsuki', min: 1, max: 20, v: 1, h: ['ge', 'nai'], bun: tsuki(atama), ...o });
const E = (id, kumi, na, erabi, o = {}) => ({ id, kumi, na, kata: 'erabi', h: ['aru'], erabi, bun: (h, v, n) => erabi.find((x) => x.id === n)?.na ?? erabi[0].na, ...o });
/** 場に在る物(水源、潮溜まりなど)の近くに居るか。v: 何マス以内か。0 は、その上 */
const chikaku = (dare) => (h, v, n) => (v < 1 ? `${dare}が[${n}]の上に${h === 'nai' ? 'いない' : 'いる'}` : `${dare}が[${n}]から${v}マス以内に${h === 'nai' ? 'いない' : 'いる'}`);
const O = (id, na, dare, o = {}) => ({ id, kumi: 'koka', na, kata: 'oki', tani: 'マス以内', min: 0, max: 15, v: 0, h: ['aru', 'nai'], bun: chikaku(dare), ...o });
const foe = { to: 'foe' }, ally = { to: 'ally' };

/** 条件の一覧。kata: kazu 数 / wari 割合 / umu はい・いいえ / tsuki 付いている効果 / okiaru 場に在る物の名前 / oki 場に在る物の名前と、何マス以内か / erabi 選ぶ物 / jumon 呪文の はい・いいえ / jumonkazu 呪文と数 / na PCの名前。to: 当てはまる相手を選ぶ条件 */
export const JOUKEN = [
  // 自分
  W('me.hpr', 'jibun', 'HPの割合', 50, ['le', 'ge'], kazu('自分のHP', '%')),
  K('me.hp', 'jibun', 'HP', '', 0, 200, 8, ['le', 'ge', 'eq'], kazu('自分のHP')),
  K('me.mp', 'jibun', 'MP', '', 0, 99, 6, ['le', 'ge', 'eq'], kazu('自分のMP')),
  W('me.mpr', 'jibun', 'MPの割合', 30, ['le', 'ge'], kazu('自分のMP', '%')),
  K('me.yoyuu', 'jibun', '術式抵抗の余裕', '', 0, 40, 2, ['le', 'ge', 'eq'], kazu('自分の術式抵抗の余裕')),
  K('me.shouheki', 'jibun', '障壁', '', 0, 99, 0, ['le', 'ge'], kazu('自分の障壁')),
  T('me.tsuki', 'jibun', '付いている効果', '自分に'),
  K('me.harai', 'jibun', 'この戦いで払ったHP', '', 0, 99, 10, ['le', 'ge'], kazu('この戦いで払ったHPの合計')),
  K('me.haraiT', 'jibun', 'このターンに払ったHP', '', 0, 60, 4, ['le', 'ge'], kazu('このターンに払ったHP')),
  U('me.ken', 'jibun', '行動権', '行動権が残っている', '行動権を使った後'),
  U('me.aruita', 'jibun', '歩いたか', 'このターンに歩いた後', 'このターンにまだ歩いていない'),
  U('me.damaru', 'jibun', '限界詠唱の後', '限界詠唱の後で呪文を唱えられない', '呪文を唱えられる'),
  W('me.abunai', 'jibun', '倒される見込み', 50, ['ge', 'le'], kazu('次の敵のターンに倒される見込み', '%')),
  U('me.yokoku', 'jibun', '予告された大技の範囲', '予告された大技の範囲にいる', '予告された大技の範囲にいない'),
  // 敵(当てはまる敵を選ぶ)
  K('teki.kyori', 'teki', '距離', 'マス', 0, 30, 3, ['le', 'ge'], kazu('敵までの距離', 'マス'), foe),
  W('teki.hpr', 'teki', 'HPの割合', 30, ['le', 'ge'], kazu('敵のHP', '%'), foe),
  K('teki.hp', 'teki', 'HP', '', 0, 999, 20, ['le', 'ge'], kazu('敵のHP'), foe),
  K('teki.mp', 'teki', 'MP', '', 0, 99, 4, ['le', 'ge'], kazu('敵のMP'), foe),
  K('teki.shouheki', 'teki', '障壁', '', 0, 99, 1, ['le', 'ge'], kazu('敵の障壁'), foe),
  T('teki.tsuki', 'teki', '付いている効果', '敵に', foe),
  K('teki.soukou', 'teki', '物理装甲', '', 0, 20, 2, ['le', 'ge'], kazu('敵の物理装甲'), foe),
  K('teki.masou', 'teki', '魔術装甲', '', 0, 20, 2, ['le', 'ge'], kazu('敵の魔術装甲'), foe),
  U('teki.ushiro', 'teki', '戦う場所', '敵が後ろで戦う相手', '敵が前で戦う相手', foe),
  U('teki.ken', 'teki', '行動権', '敵の行動権が残っている', '敵が行動権を使い切っている', foe),
  U('teki.taoseru', 'teki', '倒せそうか', '敵をこのターンに倒せそう', '敵をこのターンには倒せそうにない', foe),
  U('teki.zenkai', 'teki', '前のターンに攻撃したか', '敵が前のターンに自分が攻撃した相手', '敵が前のターンに自分が攻撃していない相手', foe),
  // 味方(当てはまる味方を選ぶ。自分は入れない)
  W('mi.hpr', 'mikata', 'HPの割合', 50, ['le', 'ge'], kazu('味方のHP', '%'), ally),
  K('mi.hp', 'mikata', 'HP', '', 0, 200, 10, ['le', 'ge'], kazu('味方のHP'), ally),
  K('mi.mp', 'mikata', 'MP', '', 0, 99, 5, ['le', 'ge'], kazu('味方のMP'), ally),
  W('mi.mpr', 'mikata', 'MPの割合', 30, ['le', 'ge'], kazu('味方のMP', '%'), ally),
  K('mi.yoyuu', 'mikata', '術式抵抗の余裕', '', 0, 40, 2, ['le', 'ge'], kazu('味方の術式抵抗の余裕'), ally),
  K('mi.shouheki', 'mikata', '障壁', '', 0, 99, 0, ['le', 'ge'], kazu('味方の障壁'), ally),
  T('mi.tsuki', 'mikata', '付いている効果', '味方に', ally),
  K('mi.kyori', 'mikata', '距離', 'マス', 0, 30, 6, ['le', 'ge'], kazu('味方までの距離', 'マス'), ally),
  W('mi.abunai', 'mikata', '倒される見込み', 50, ['ge', 'le'], kazu('味方が次の敵のターンに倒される見込み', '%'), ally),
  U('mi.ushiro', 'mikata', '戦う場所', '味方が後ろで戦う人', '味方が前で戦う人', ally),
  U('mi.taore', 'mikata', '倒れているか', '味方が倒れている', '', ally),
  { id: 'mi.na', kumi: 'mikata', na: '名前', kata: 'na', h: ['aru', 'nai'], bun: (h, v, n) => (h === 'nai' ? `味方が${n}以外` : `味方が${n}`), ...ally },
  // 効果と場。n は、場に残る物の名前(水源、潮溜まりなど)。自分だけが得をする物(《湧き水》の水源など)は、自分が置いた分だけを見る
  { id: 'oki.aru', kumi: 'koka', na: '場にあるか', kata: 'okiaru', h: ['aru', 'nai'], bun: (h, v, n) => `${JIBUN_NO.has(n) ? '自分の' : ''}[${n}]が場に${h === 'nai' ? 'ない' : 'ある'}` },
  O('oki.me', '自分がその近くにいるか', '自分'), O('oki.teki', '敵がその近くにいるか', '敵', foe), O('oki.mi', '味方がその近くにいるか', '味方', ally),
  { id: 'ju.nokoru', kumi: 'koka', na: '唱えた効果が残っているか', kata: 'jumon', h: ['aru', 'nai'], bun: (h, v, n, c) => `自分の唱えた${c.jumon(n)}の効果が${h === 'nai' ? '残っていない' : '残っている'}` },
  // 呪文
  { id: 'ju.tsukaeru', kumi: 'jumon', na: '今唱えられるか', kata: 'jumon', h: ['aru', 'nai'], bun: (h, v, n, c) => `${c.jumon(n)}を今${h === 'nai' ? '唱えられない' : '唱えられる'}` },
  { id: 'ju.kono', kumi: 'jumon', na: 'このターンに唱えたか', kata: 'jumon', h: ['aru', 'nai'], bun: (h, v, n, c) => `このターンに${c.jumon(n)}を${h === 'nai' ? '唱えていない' : '唱えた後'}` },
  { id: 'ju.kaisuu', kumi: 'jumon', na: '唱えた回数', kata: 'jumonkazu', tani: '回', min: 0, max: 30, v: 1, h: ['le', 'ge', 'eq'], bun: (h, v, n, c) => kazu(`${c.jumon(n)}を唱えた回数`, '回')(h, v) },
  { id: 'ju.nokori', kumi: 'jumon', na: 'クールダウンの残り', kata: 'jumonkazu', tani: 'ラウンド', min: 0, max: 20, v: 1, h: ['le', 'ge'], bun: (h, v, n, c) => kazu(`${c.jumon(n)}のクールダウンの残り`, 'ラウンド')(h, v) },
  // 戦いの流れ
  K('round', 'nagare', 'ラウンド', '', 1, 60, 3, ['ge', 'le', 'eq'], (h, v) => (h === 'ge' ? `${v}ラウンド目以降` : h === 'le' ? `${v}ラウンド目まで` : `${v}ラウンド目`)),
  K('roundgoto', 'nagare', 'ラウンドの間隔', '', 2, 12, 3, ['eq'], (h, v) => `${v}ラウンドごと`),
  U('kaisen', 'nagare', '開戦前', '戦いが始まる前', ''),
  K('teki.nin', 'nagare', '立っている敵の人数', '人', 0, 12, 2, ['ge', 'le', 'eq'], kazu('立っている敵', '人')),
  K('mikata.nin', 'nagare', '立っている味方の人数', '人', 0, 8, 1, ['le', 'ge', 'eq'], kazu('自分のほかに立っている味方', '人')),
  K('mikata.taore', 'nagare', '倒れている味方の人数', '人', 0, 8, 1, ['ge', 'le', 'eq'], kazu('倒れている味方', '人')),
  U('teki.ato', 'nagare', '敵の順番', 'このラウンドにまだ動いていない敵がいる', '敵がみな動き終わっている'),
  // 割り込み(敵や味方の手の途中に、割り込める時だけの条件)
  E('wa.dare', 'warikomi', '狙われた人', [{ id: 'me', na: '自分が狙われた' }, { id: 'ally', na: '味方が狙われた' }, { id: 'dareka', na: '自分か味方が狙われた' }]),
  E('wa.nani', 'warikomi', '来た物', [{ id: 'buki', na: '来たのが武器の攻撃' }, { id: 'jumon', na: '来たのが呪文' }]),
  K('wa.kizu', 'warikomi', '受ける見込みの傷', '', 0, 99, 6, ['ge', 'le'], kazu('受ける見込みの傷')),
  U('wa.taoreru', 'warikomi', 'その攻撃で倒れるか', 'その攻撃で倒れる見込みがある', 'その攻撃では倒れない'),
  K('wa.mp', 'warikomi', '来た呪文のMP', '', 0, 30, 5, ['ge', 'le'], kazu('来た呪文のMP')),
  U('wa.mikata', 'warikomi', '味方の呪文', '味方が呪文を唱えた', ''),
];

/** 相手が何人もいる時の選び方 */
export const JUN = {
  foe: [{ id: 'hp', na: 'HPが一番少ない敵' }, { id: 'toru', na: '傷が一番通る敵' }, { id: 'chikai', na: '一番近い敵' }, { id: 'tooi', na: '一番遠い敵' }, { id: 'mp', na: 'MPが一番多い敵' }],
  ally: [{ id: 'abunai', na: '一番倒されそうな味方' }, { id: 'hp', na: 'HPが一番少ない味方' }, { id: 'mp', na: 'MPが一番少ない味方' }, { id: 'chikai', na: '一番近い味方' }],
};
/** 種類で選ぶ時の種類 */
export const SHURUI = [{ id: 'kougeki', na: '攻める呪文' }, { id: 'chiyu', na: 'HPを治す呪文' }, { id: 'shouheki', na: '障壁を張る呪文' }, { id: 'kyouka', na: '強化の呪文' }, { id: 'jakutai', na: '敵を弱らせる呪文' }, { id: 'mp', na: 'MPを戻す呪文' }, { id: 'teikou', na: '術式抵抗を下げる呪文' }, { id: 'tomeru', na: '敵の足を止める・引き寄せる呪文' }, { id: 'kabau', na: '味方をかばう呪文' }];
const aite = (s) => (s.to === 'me' ? '自分' : s.jun && JUN[s.to] ? JUN[s.to].find((x) => x.id === s.jun)?.na ?? '' : s.to === 'foe' ? 'その敵' : s.to === 'ally' ? 'その味方' : '');
const ni = (s) => { const a = aite(s); return a && a + 'に'; }, wo = (s, moto) => { const a = aite(s); return (a || moto) + 'を'; };
const shu = (s) => SHURUI.find((x) => x.id === s.n)?.na ?? '呪文';
/** 呪文の前に付ける、払う数(x)と超過(chouka)の文。c.hp(呪文) が真なら、払う数はHP */
const harai = (s, c) => { const d = (x) => (c.hp?.(s.n) ? `HPを${x}払って` : `数を${x}${typeof s.x === 'number' ? 'に' : ''}して`); return [s.x === 'max' ? d('できるだけ多く') : s.x === 'min' ? d('できるだけ少なく') : typeof s.x === 'number' ? d(s.x) : '', s.chouka === true ? '超過を払って' : s.chouka === false ? '超過を払わずに' : ''].filter(Boolean).join('、'); };

/** 置く呪文と能力の「どこに置くか」の文(例「自分から2マス以内に」)。起点を選んでいない時と、置く物でない時は空。masu(何マス以内)の欄が無い古い原理は、c.oku(する事) が返す数で読む。c.oku は、置く物でなければ null */
const doko = (s, c) => { const n0 = s.to && s.to !== 'auto' ? c.oku?.(s) : null; if (n0 === null) return ''; const n = s.masu ?? n0; if (!Number.isFinite(n)) return ''; const a = s.to === 'me' ? '自分' : JUN[s.to]?.find((x) => x.id === s.jun)?.na ?? (s.to === 'foe' ? 'その敵' : 'その味方'); return n < 1 ? `${a}の居るマスに` : `${a}から${n}マス以内に`; };
/** 行動の一覧。n: 選ぶ物の種類(jumon 自分の呪文 / buki 武器 / nouryoku 技能と装備の能力 / shurui 種類 / waza 呪文か武器 / okimono 敵が置いた物の名前 / nokorimono 場に残る物の名前)、to: 選べる相手、v: 数の欄、by: 期限の欄、tsuyo: 選べる強さ。bun はする時の文、nai はしない時の文 */
export const KOUDOU = [
  { id: 'ju', kumi: 'waza', na: '呪文を唱える', n: 'jumon', to: ['auto', 'me', 'foe', 'ally'], tsuyo: [3, 2, 0], bun: (s, c) => { const d = doko(s, c); return `${harai(s, c)}${c.jumon(s.n)}を${d ? '、' + d + '置く' : ni(s) + '唱える'}`; }, nai: (s, c) => { const d = doko(s, c); return `${harai(s, c)}${c.jumon(s.n)}を${d ? '、' + d + '置かない' : ni(s) + '唱えない'}`; } },
  { id: 'shu', kumi: 'waza', na: '種類で選んで唱える', n: 'shurui', to: ['auto', 'me', 'foe', 'ally'], tsuyo: [3, 2, 0], bun: (s) => `${shu(s)}を${ni(s)}唱える`, nai: (s) => `${shu(s)}を${ni(s)}唱えない` },
  { id: 'bu', kumi: 'waza', na: '武器で攻撃する', n: 'buki', to: ['auto', 'foe'], tsuyo: [3, 2, 0], bun: (s, c) => `${wo(s, '敵')}${s.n ? c.buki(s.n) + 'で' : '武器で'}攻撃する`, nai: (s, c) => `${wo(s, '敵')}${s.n ? c.buki(s.n) + 'で' : '武器で'}攻撃しない` },
  { id: 'kou', kumi: 'waza', na: '武器か攻める呪文で攻撃する', to: ['auto', 'foe'], tsuyo: [3, 2, 0], bun: (s) => `${wo(s, '敵')}武器か攻める呪文で攻撃する`, nai: (s) => `${wo(s, '敵')}攻撃しない` },
  { id: 'no', kumi: 'waza', na: '技能や装備の能力を使う', n: 'nouryoku', to: ['auto', 'me', 'foe', 'ally'], tsuyo: [3, 2, 0], bun: (s, c) => { const d = doko(s, c); return `${c.nouryoku(s.n)}を${d ? '使って、' + d + '置く' : ni(s) + '使う'}`; }, nai: (s, c) => { const d = doko(s, c); return `${c.nouryoku(s.n)}を${d ? '使って、' + d + '置かない' : ni(s) + '使わない'}`; } },
  { id: 'gen', kumi: 'waza', na: '限界詠唱をする', tsuyo: [3, 2, 0], bun: () => '限界詠唱をする', nai: () => '限界詠唱をしない' },
  { id: 'atsu', kumi: 'waza', na: '魔力収集をする', tsuyo: [3, 2, 0], bun: () => '魔力収集をする', nai: () => '魔力収集をしない' },
  { id: 'hanareru', kumi: 'ichi', na: '敵から離れる', v: { tani: 'マス以上', min: 2, max: 20, v: 8 }, tsuyo: [3, 2], bun: (s) => `敵から${s.v}マス以上離れる` },
  { id: 'yoru', kumi: 'ichi', na: '敵に寄る', v: { tani: 'マス以内', min: 1, max: 15, v: 1 }, tsuyo: [3, 2], bun: (s) => (s.v <= 1 ? '敵の隣に立つ' : `敵から${s.v}マス以内に立つ`) },
  { id: 'todoku', kumi: 'ichi', na: '届く一番遠い所に立つ', n: 'waza', tsuyo: [3, 2], bun: (s, c) => `${s.n ? c.waza(s.n) : '一番良い攻撃'}が届く、一番遠い所に立つ` },
  { id: 'ushiro', kumi: 'ichi', na: '味方の後ろに立つ', tsuyo: [3, 2], bun: () => '味方の後ろに立つ' },
  { id: 'soba', kumi: 'ichi', na: '味方のそばにいる', to: ['ally'], v: { tani: 'マス以内', min: 1, max: 12, v: 4 }, tsuyo: [3, 2], bun: (s) => `${aite(s) || 'その味方'}から${s.v}マス以内に立つ` },
  { id: 'aida', kumi: 'ichi', na: '敵と味方の間に立つ', to: ['ally'], tsuyo: [3, 2], bun: (s) => `敵と${aite(s) || 'その味方'}の間に立つ` },
  { id: 'chirasu', kumi: 'ichi', na: '味方から離れて立つ', v: { tani: 'マス以上', min: 1, max: 8, v: 3 }, tsuyo: [3, 2], bun: (s) => `味方から${s.v}マス以上離れて立つ` },
  { id: 'yokeru', kumi: 'ichi', na: '敵が置いた物を避ける', n: 'okimono', tsuyo: [3, 2], bun: (s) => `${s.n ? `[${s.n}]` : '敵が置いた物'}の上に立たない` },
  { id: 'noru', kumi: 'ichi', na: '場にある物のそばに立つ', n: 'nokorimono', v: { tani: 'マス以内', min: 0, max: 10, v: 0 }, tsuyo: [3, 2], bun: (s) => (s.v < 1 ? `[${s.n}]の上に立つ` : `[${s.n}]から${s.v}マス以内に立つ`) },
  { id: 'hashiru', kumi: 'ichi', na: '行動権を使って走る', tsuyo: [3, 2, 0], bun: () => '行動権を使って走って離れる', nai: () => '走るために行動権を使わない' },
  { id: 'hashiyoru', kumi: 'ichi', na: '行動権を使って走って寄る', tsuyo: [3, 2], bun: () => '行動権を使って走って敵に寄る' },
  { id: 'nerau', kumi: 'nerai', na: 'その敵を狙う', to: ['foe'], tsuyo: [3, 2, 0], bun: (s) => `${aite(s) || 'その敵'}を狙う`, nai: (s) => `${aite(s) || 'その敵'}を狙わない` },
  { id: 'mp', kumi: 'nokosu', na: 'MPを残す', v: { tani: '', min: 1, max: 60, v: 5 }, tsuyo: [3, 2], bun: (s) => `MPを${s.v}残してターンを終える` },
  { id: 'yoyuu', kumi: 'nokosu', na: '術式抵抗の余裕を残す', v: { tani: '', min: 1, max: 30, v: 2 }, tsuyo: [3, 2], bun: (s) => `術式抵抗の余裕を${s.v}残してターンを終える` },
  { id: 'harau', kumi: 'nokosu', na: 'HPを払って進める', v: { tani: '', min: 1, max: 60, v: 10 }, by: { tani: 'ラウンド目まで', min: 1, max: 30, v: 5 }, tsuyo: [3, 2], bun: (s) => `${s.by}ラウンド目までに、払ったHPの合計を${s.v}にする` },
  { id: 'kaihi', kumi: 'warikomi', na: '回避する', tsuyo: [3, 2, 0], bun: () => '回避する', nai: () => '回避に行動権を使わない' },
  { id: 'tate', kumi: 'warikomi', na: '盾や武器で受ける', tsuyo: [3, 2, 0], bun: () => '盾や武器で受ける', nai: () => '盾や武器で受けない' },
  { id: 'kikai', kumi: 'warikomi', na: '機会攻撃をする', tsuyo: [3, 2, 0], bun: () => '機会攻撃をする', nai: () => '機会攻撃をしない' },
  { id: 'surinuke', kumi: 'warikomi', na: '機会攻撃を受けずに動く', tsuyo: [3, 2], bun: () => '機会攻撃を受ける歩き方をしない' },
];

/** 頭脳が自分で使う条件と行動。編集の画面の一覧には並べない */
const UCHI_J = [U('mi.tate', 'mikata', '盾の味方', '盾の味方がまだ敵に張り付いていない', '盾の味方が敵に張り付いている'), U('me.saki', 'jibun', '前へ出る順', 'まだ敵に張り付いていない', '敵に張り付いている')];
const UCHI_K = [{ id: 'tatemachi', kumi: 'ichi', na: '盾の味方より前に出ない', tsuyo: [3, 2], bun: () => '盾の味方より前に出ない' }, { id: 'tatesaki', kumi: 'ichi', na: '殴る味方より先に前へ出る', tsuyo: [3, 2], bun: () => '殴る味方より先に前へ出る' }];
const J = new Map([...JOUKEN, ...UCHI_J].map((x) => [x.id, x])), S = new Map([...KOUDOU, ...UCHI_K].map((x) => [x.id, x]));
export const joukenOf = (id) => J.get(id) ?? null, koudouOf = (id) => S.get(id) ?? null;
/** 名前の引き方。渡されなければ、id をそのまま名前にする。hp(呪文) は、数の分だけHPを払う呪文か(無ければ「数」と書く) */
const HIKU = { jumon: (n) => `《${n}》`, buki: (n) => n, nouryoku: (n) => `〈${n}〉`, waza: (n) => n };

/** 条件1つの文(例「自分のHPが50%以下」) */
export const bunJouken = (j, c = HIKU) => J.get(j.k)?.bun(j.h, j.v, j.n, c) ?? '';
/** 行動の文(例「必ず《タネム》を自分に唱える」) */
export function bunKoudou(g, c = HIKU) { const d = S.get(g.suru.k); if (!d) return ''; const shinai = g.tsuyo === 0 && d.nai, b = shinai ? d.nai(g.suru, c) : (TSUYOSA.find((x) => x.id === g.tsuyo)?.na ?? '') + d.bun(g.suru, c); return !g.moshi || sono(g, g.suru.to) ? b : (shinai ? b.replace(/その(敵|味方)に/g, 'どの$1にも') : b).replace(/その(敵|味方)/g, '$1'); }
/** 条件の中に、その相手(敵か味方)を指す物が在るか。在れば「条件に当てはまる味方」の意味になる */
export const sono = (g, to) => joukenNo(g).some((j) => j && (joukenOf(j.k)?.to === to || /^wa\./.test(j.k)));
/** 同じ条件・同じ事の「しない」が、相手の選び方の全部にそろっていたら、相手の全員にしない、の1つにまとめる(「一番近い味方に唱えない」などを全部足した人は、どの味方にも唱えてほしくない) */
export function minnaShinai(l) {
  const M = new Map(); for (const r of l) { if (!r.jun || !JUN[r.to]) continue; const { jun, ...s } = r.g.suru, k = JSON.stringify([r.src, s, r.g.moshi, r.g.mata ?? []]); M.set(k, [...(M.get(k) ?? []), r]); }
  const nuku = new Set(), tasu = []; for (const q of M.values()) if (JUN[q[0].to].every((x) => q.some((r) => r.jun === x.id))) { for (const r of q) nuku.add(r); tasu.push({ ...q[0], jun: undefined }); } return tasu.length ? [...l.filter((r) => !nuku.has(r)), ...tasu] : l;
}
/** 条件の組の全部(1つ目の moshi と、「または」で足した mata)。条件を見る所は、どこもこれを通す */
export const kumiNo = (g) => [g.moshi, ...(g.mata ?? [])];
/** 条件の全部を、組を分けずに並べた物 */
export const joukenNo = (g) => kumiNo(g).flat();
/** 条件の文。組が1つなら「A、B」、2つからは「A、かつB、またはC」。条件が無ければ空 */
export const bunMoshi = (g, c = HIKU) => (g.mata?.length ? kumiNo(g).map((l) => l.map((j) => bunJouken(j, c)).join('、かつ')).join('、または') : g.moshi.map((j) => bunJouken(j, c)).join('、'));
/** 1行の文(例「もし自分のHPが50%以下なら、必ず《タネム》を自分に唱える」) */
export const bun = (g, c = HIKU) => (g.moshi.length ? `もし${bunMoshi(g, c)}なら、` : 'いつも、') + bunKoudou(g, c);

const seisuu = (v, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(d.min ?? 0, Math.min(d.max ?? 999, n)) : d.v ?? 0; };
const ji = (v, n = 60) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, n);
/** 条件1つを、表のとおりの形に直す。使えない物は null */
export function tadasuJouken(j) {
  const d = J.get(j?.k); if (!d) return null; const o = { k: d.id, h: d.h.includes(j.h) ? j.h : d.h[0] };
  if (/^(kazu|wari|jumonkazu|oki)$/.test(d.kata) || d.kata === 'tsuki' && o.h !== 'nai') o.v = seisuu(j.v ?? d.v, d);
  if (/^(tsuki|jumon|jumonkazu|na|oki|okiaru)$/.test(d.kata)) { o.n = ji(j.n); if (!o.n) return null; } if (d.kata === 'erabi') o.n = d.erabi.some((x) => x.id === j.n) ? j.n : d.erabi[0].id; return o;
}
/** 条件の組を、表のとおりの形に直す。{ moshi, mata? }。使えない条件は外し、条件の残らない組は捨てて、残った組を前へ送る。全部で JOUKEN_ZENBU 個に入りきらない組は、組ごと捨てる。組が1つも残らなければ「いつも」 */
function tadasuKumi(g) {
  let n = 0; const l = [g.moshi, ...(Array.isArray(g.mata) ? g.mata : [])].map((q) => (Array.isArray(q) ? q : []).slice(0, JOUKEN_MADE).map(tadasuJouken).filter(Boolean)).filter((q) => q.length);
  const o = l.slice(0, KUMI_MADE).filter((q) => n + q.length <= JOUKEN_ZENBU && (n += q.length)); return { moshi: o[0] ?? [], ...(o.length > 1 ? { mata: o.slice(1) } : {}) };
}
/** 原理1つを、表のとおりの形に直す。使えない物は null */
export function tadasu(g, i = 0) {
  const d = S.get(g?.suru?.k); if (!d) return null; const q = g.suru, s = { k: d.id };
  if (d.n) { s.n = ji(q.n, 80); if (d.n === 'shurui' && !SHURUI.some((x) => x.id === s.n)) return null; if (/^(jumon|nouryoku|nokorimono)$/.test(d.n) && !s.n) return null; if (!s.n) delete s.n; }
  if (d.to) { s.to = d.to.includes(q.to) ? q.to : d.to[0]; if (JUN[s.to]?.some((x) => x.id === q.jun)) s.jun = q.jun; } if (d.v) s.v = seisuu(q.v ?? d.v.v, d.v); if (d.by) s.by = seisuu(q.by ?? d.by.v, d.by);
  if (d.id === 'ju') { if (q.x === 'max' || q.x === 'min') s.x = q.x; else if (Number.isFinite(q.x)) s.x = Math.max(0, Math.min(60, Math.round(q.x))); if (typeof q.chouka === 'boolean') s.chouka = q.chouka; }
  if (/^(ju|no)$/.test(d.id) && s.to !== 'auto' && Number.isFinite(q.masu)) s.masu = Math.max(0, Math.min(30, Math.round(q.masu))); // 置く物の、起点から何マス以内か
  const t = Number(g.tsuyo); return { id: ji(g.id, 40) || 'g' + (i + 1), on: g.on !== false, ...tadasuKumi(g), suru: s, tsuyo: d.tsuyo.includes(t) ? t : d.tsuyo.includes(2) ? 2 : d.tsuyo[0] };
}
/** シートの字(か、もう開いた物)を読む。いつも { l: [原理…], off: [id…] } を返し、読めない所は飛ばす */
export function yomu(v) {
  let o = v; if (typeof v === 'string') { if (!v.trim() || v.length > 200000) return { l: [], off: [] }; try { o = JSON.parse(v); } catch { return { l: [], off: [] }; } } if (!o || typeof o !== 'object') return { l: [], off: [] };
  const l = [], ids = new Set(); for (const g of (Array.isArray(o.l) ? o.l : []).slice(0, GENRI_MADE)) { const x = tadasu(g, l.length); if (!x) continue; while (ids.has(x.id)) x.id += '_'; ids.add(x.id); l.push(x); }
  return { l, off: [...new Set((Array.isArray(o.off) ? o.off : []).map((x) => ji(x, 60)).filter(Boolean))].slice(0, 200) };
}
/** シートに書く字。何も無ければ空 */
export const kaku = (o) => { const x = yomu(o); return x.l.length || x.off.length ? JSON.stringify({ v: 1, l: x.l, off: x.off }) : ''; };
