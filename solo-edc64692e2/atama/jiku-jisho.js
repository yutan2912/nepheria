// 軸になる呪文の決まりのうち、いまの12人が持っていない、辞書の呪文の分。jiku.js が読み込んで、12人の分の後ろにつなぐ。
// 決まりを書く道具(下の jo / tsuku / ju など)もここに置く。jiku.js も同じ道具を使う(読み込む向きを1つにして、互いに読み合わないようにする)。

// ---- 道具 ----
/** 条件1つ。形は genri-kotoba.js の tadasuJouken が出す物と同じ */
export const jo = (k, h, v, n) => ({ k, h, ...(v == null ? {} : { v }), ...(n == null ? {} : { n }) });
/** 効果が付いている・付いていない。dare は me / teki / mi */
export const tsuku = (dare, n, v = 1) => jo(dare + '.tsuki', 'ge', v, n), tsukanai = (dare, n) => jo(dare + '.tsuki', 'nai', null, n);
/** 割り込みの条件 */
export const nerawareta = (n) => jo('wa.dare', 'aru', null, n), kizu = (v) => jo('wa.kizu', 'ge', v), taoreru = jo('wa.taoreru', 'aru');
/** 呪文を唱える */
export const ju = (n, to = 'auto', jun, x) => ({ k: 'ju', n, to, ...(jun ? { jun } : {}), ...(x == null ? {} : { x }) });
/** ターンの終わりにMP・術式抵抗の余裕を残す */
export const nokosu = (v) => ({ k: 'mp', v }), yoyuu = (v) => ({ k: 'yoyuu', v });
/** 届く一番遠い所に立つ。n を省くと、一番良い攻撃 */
export const todoku = (n) => ({ k: 'todoku', ...(n ? { n } : {}) });
/** 味方のそばに立つ */
export const soba = (v, jun = 'abunai') => ({ k: 'soba', to: 'ally', jun, v });
/** 原理1つ。3=必ず、2=なるべく、0=しない */
export const g = (id, moshi, suru, tsuyo) => ({ id, on: true, moshi, suru, tsuyo });

/** 札の欄を読む。札が渡されなければ、控えの数を使う */
export const mpOf = (d, v) => (typeof d?.mp === 'number' ? d.mp : v), masuOf = (d, v) => { const n = parseInt(d?.range, 10); return Number.isFinite(n) ? n : v; };
export const kw = (d, t) => (d?.keywords ?? []).some((k) => String(k?.name ?? k).startsWith(t));
/** 札の効果の中に、その字が全部あるか */
export const naka = (d, ...t) => { const j = JSON.stringify([d?.effect ?? [], d?.snipe ?? 0]); return t.every((x) => j.includes(x)); };
/** 持っている呪文の中から、当てはまる物を1つ */
export const motsu = (M, f) => (M?.motsu ?? []).find(f) ?? null;
/** 行動権を使わずにHPを払える呪文のうち、一番多く払う物 */
export const harauSetsuna = (M) => [...(M?.motsu ?? [])].filter((d) => kw(d, '刹那') && d.extraCost?.hp > 0 && !d.castLimit).sort((a, b) => b.extraCost.hp - a.extraCost.hp)[0] ?? null;

/** 「凝集(3)」「完備(15)」などの、括弧の中の数 */
const kazuKw = (d, t, v) => { const k = (d?.keywords ?? []).map((x) => String(x?.name ?? x)).find((x) => x.startsWith(t)), n = parseInt(/[(（](\d+)/.exec(k ?? '')?.[1], 10); return Number.isFinite(n) ? n : v; };
/** 相殺する呪文か。敵がMPを払えば通る物(jiku.js の kesu)、NPCの札、止められる物がほとんど無い物(MP2以下だけ・貫通だけ・3級や4級より上だけ)、効果が札になっていない物は入れない */
const uchikesu = (d) => { const k = (d?.keywords ?? []).join(' '); return !(d?.counterUnlessPay > 0) && (kw(d, '相殺') || naka(d, '"type":"counter"')) && !!(d.noEffect || d.effect?.length) && !kw(d, '落剝') && !/が?2以下|貫通|[34]級以上/.test(k); };

// ---- 選んだ呪文と、わけ(12人が持っていない410枚から) ----
// 対抗呪文など、呪文を相殺する12枚    来る呪文を待ち、MPを残して構える戦い方になる
// 一夜城                戦いに1回の、障壁10の割り込み。倒れる1発まで取っておく
// ハルファ・ナフィル    戦いに1回、倒れる傷をHP1で止める。味方の近くにいないと届かない
// ブロケル、逸鏃        離れた味方を守る割り込み。行動権と引き換えなので、使う時を選ぶ
// ヴォワル・ド・フュメ  自分か隣の味方への攻撃を、半分外させる割り込み
// 雷撃-積など、増呪の4枚   1ラウンドおきに唱え続けないと弱い。戦いの調子が決まる
// 災禍の連鎖など、凝集の大技4枚   MP15を、使えるラウンドまで残しておく
// 侵食の手              5ラウンド敵の装甲を下げ、みんなの攻撃を通す。早いほど長く効く
// 一人舞台              敵と1人を、互いしか狙えなくする。狙いを引き受ける戦い方になる
// 衆目の檻              隣の敵が、自分以外に与える傷を減らす。敵の隣に居続ける
// ソルヴェ・コアグラ    敵の装甲を下げて、味方に移す
// 血槍                  HPを払って、MP2で大きく撃つ
// 血縫い                自分のHPを払って、それより多く味方を治す
// 焼尽、放電、漏電      敵に溜めた[焼印]や[帯電]を、まとめて傷にする
// 初雷                  2ラウンド目までしか唱えられない
// 三面六臂              HPが半分以下の時だけ唱えられ、終わりまで武器が大きく強くなる
// 金色夜叉、黄金の抱擁、金翅鳥   強化が切れると、味方のHPが半分になる。掛ける時で得と損が入れ替わる
// 玻璃の匣              自分の障壁を、殴られる味方に移せる。張っておく事が守りになる
// 影武者                前に置いた影武者から撃つ。自分の立つ所が変わる
// 離岸流                近づかれた時に、周りの敵をまとめて押し離す
// ピケット、烽火、ドゥブレ、迅鋒   [楔標]と[励鋒]を組み合わせて、味方の武器で戦う
// 守りの砂壁、晶鱗装    殴り合う間だけ得をする守り
// 時計仕掛けの恩寵      減る前に唱えておくと、次のラウンドの終わりに戻る。集まって立つ
// 大いなる完備、尽きぬ泉   MPの上限を増やす。早いほど長く使える
// 換骨奪胎              味方の呪文を写す。味方の番に動く戦い方になる
// 比翼                  敵2人を繋ぎ、片方の傷をもう片方にも通す
// ラナ=ケプタ           倒されそうな味方を、盤の外へ逃がす
// ドルミエ              限界詠唱の後の敵を、さらに黙らせる
// 破鏡再生              味方2人のHPを、半分ずつに分け直す
//
// ---- 選ばなかった呪文と、わけ ----
// 傷とMPを、頭脳が比べられる: 雷撃、水刃、瞬雷、轟雷、滅雷、断鋼、落雷、朱印、残燼、裁線、血の奔流、斧刃旋風、裂帛、耐熱+灼熱など、撃つだけの物
// 治す、障壁を張る、強くする(役職の決まりの方で書く): 活力-癒、連環活力、薬香、カル・トゥーム、蒼鎧、ブルクフリーデン、マツネ、硬化、進軍の角笛など
// MPと術式抵抗を戻すだけ: エーテル・セラー、深層活力、活力-魔など(MPの分を残す決まりは、jiku.js の modosu が同じ働きの物にも当たる)。インテルメッツォ、アース、待機区画は、頭脳が毎ターン数えている
// 続唱を持つ物           どれが出るかは無作為で、選べない。頭脳は試しに唱えてみて、その分も数えている
// 効果が札になっていない78枚(イラルの黄金の鱗、シェルバの三重蜃気楼、不滅の雷火、契約の呪文、結束+断絶、鷹の照準、命喰らいなど)   唱えても、規則エンジンが何も起こさない。KPが手で裁く物
// NPCカインの級の無い11枚(蘇生、支配、旧き印、宇宙の蜜酒など)   ほかの人が覚えられない。《蘇生》の分のMPは、頭脳がもう残している
// 敵だけが持つ: 干潟の玉座、ヴェイドロディス、グリアウスミス
// 擦り減らしの宣告       文では5ラウンド続くが、今の規則エンジンでは、敵の次のターンの終わりに消える
// 逆さまの真昼、黒き砂風   同じく、[逆視]と[黒砂]が3ラウンド続かずに消える
// 百の砂嵐、雷雨、ラ・シュミネ、語られざる者の沈黙の砂嵐   味方も巻き込む。前で戦う味方がいるかを見る言葉が無い
// 断海、天雷一閃         唱え始めてから届くまでに1〜3ラウンドかかる。その間どう守るかを書く言葉が無い
// ラ・ポスト・エガレ、打却の覚知   頭脳が、変える先や項目の選び方を知らず、規則にはねられる
// シェル・タクラル       頭脳の手の候補に、一度も出てこなかった
// 硝子の恩寵、崩璧、クヴァビ、残照   障壁を渡した分を引くと、普通の攻撃や回復と変わらない
// 座礁点、満ち潮、底引き、閉ざされし関門   敵が避けて歩ける。置く所を選ぶ言葉が無い
// 縫い止め、水鎖、一喝、ささやきの蜃気楼など   対抗ロールで外れる。役職の「敵を弱らせる呪文」で足りる
// 颪、重畳、炎上点、颶風の踵、抵抗移転、逆流する呪詛   合う時を見る言葉が無い(報告の「足りない言葉」に書いた)
// 帳尻合わせ、ゲネラルパウゼ、掃き消し、解れ、意志強奪、代償の否認   止められる物が小さいか、ほとんど来ない
// 傀儡廻し               味方のMPを使う。味方が次に何を唱えたいかを見る言葉が無い
export const JIKU_JISHO = [
  // ---- 割り込んで守る ----
  // 来た呪文のMP: 行動権の要らない物は4から、行動権を使う物は6から(行動権1つ分の傷8〜10が、MP5の呪文と釣り合う)。対抗ロールで外れる物は2上げる。
  // 残すMPは8まで。それより高い札は、残すと自分が何も唱えられなくなる
  { id: 'uchi', au: uchikesu, wake: '敵の呪文を消せる。小さな呪文には使わず、大きな呪文か、倒れる呪文が来るまで取っておく', genri: (id, d) => { const e = Number(/MPコストが?(\d+)以下/.exec((d?.keywords ?? []).join(' '))?.[1] ?? 99), n = Math.min((kw(d, '刹那') ? 4 : 6) + (d?.counterContest || naka(d, '"contest"') ? 2 : 0), e); return [
    g(`j-uchi-${id}-1`, [jo('wa.nani', 'aru', null, 'jumon'), taoreru], ju(id), 3),
    g(`j-uchi-${id}-2`, [jo('wa.nani', 'aru', null, 'jumon'), jo('wa.mp', 'ge', n)], ju(id), 2),
    ...(mpOf(d, 4) <= 8 ? [g(`j-uchi-${id}-3`, [jo('teki.mp', 'ge', n)], nokosu(mpOf(d, 4)), 2)] : []),
  ]; } },
  // 障壁10は、敵の1発(10前後)を丸ごと止める。戦いに1回だけなので、倒れる時のほかは唱えない(止めておかないと、頭脳は初めの小さな攻撃に使ってしまう)。「必ず」の行が上にあるので、倒れる時はそちらが勝つ
  { id: 'ichiya', na: ['一夜城'], ids: ['overnight-citadel'], wake: '戦いに1回だけ、殴られる直前に障壁10を張れる。倒れる1発のために取っておき、その分のMPを残す', genri: (id, d) => [
    g('j-ichiya-1', [nerawareta('dareka'), taoreru], ju(id), 3),
    g('j-ichiya-2', [jo('ju.kaisuu', 'eq', 0, id)], nokosu(mpOf(d, 5)), 2),
    g('j-ichiya-3', [], ju(id), 0),
  ] },
  // 4マス = 効果文の射程。必ず止まるので、倒れる見込みが30%から近くにいる
  { id: 'nokoru', na: ['ハルファ・ナフィル'], ids: ['halfa-s-rouse'], wake: '戦いに1回だけ、自分か味方が倒れる傷を、HP1で止められる。使うまでは、危ない味方の近くにいて、その分のMPを残す', genri: (id, d) => [
    g('j-nokoru-1', [nerawareta('dareka'), taoreru], ju(id), 3),
    g('j-nokoru-2', [jo('ju.kaisuu', 'eq', 0, id)], nokosu(mpOf(d, 2)), 2),
    g('j-nokoru-3', [jo('ju.kaisuu', 'eq', 0, id), jo('mi.abunai', 'ge', 30)], soba(masuOf(d, 4)), 2),
  ] },
  // 障壁は4〜8で、足りずに倒れる事もあるので「必ず」にはしない。行動権1つ分の傷8〜10に届かないので、倒れない傷には使わない
  { id: 'katagawari', na: ['ブロケル', '逸鏃'], ids: ['broquel', 'stray-arrowhead'], wake: '離れた味方が殴られる直前に、障壁で守れる。行動権を1つ使うので、倒れそうな味方にだけ使う', genri: (id, d) => [
    g(`j-katagawari-${id}-1`, [nerawareta('ally'), taoreru], ju(id), 2),
    g(`j-katagawari-${id}-2`, [jo('mi.hpr', 'le', 50)], nokosu(mpOf(d, 4)), 2),
  ] },
  // 成功値-50%で、85%の攻撃が35%になり、6割外れる。傷13 = 自分が1回殴る分の8を、0.6で割った数
  { id: 'fumee', na: ['ヴォワル・ド・フュメ'], ids: ['voile-de-fumee'], wake: '自分か隣の味方への武器の攻撃を、6割ほど外させる。行動権を1つ使うので、大きな傷にだけ使う', genri: (id, d) => [
    g('j-fumee-1', [nerawareta('dareka'), jo('wa.nani', 'aru', null, 'buki'), taoreru], ju(id), 3),
    g('j-fumee-2', [nerawareta('dareka'), jo('wa.nani', 'aru', null, 'buki'), kizu(13)], ju(id), 2),
    g('j-fumee-3', [jo('me.hpr', 'le', 75)], nokosu(mpOf(d, 2)), 2),
  ] },
  // 60% = 次の敵のターンに倒れる方が多い高さ。ラウンドの終わりに戻るので、敵がみな動いた後では役に立たない
  { id: 'nogasu', na: ['ラナ=ケプタ'], ids: ['keeper-s-nook'], wake: '味方1人を、ラウンドの終わりまで盤の外へ逃がす。倒されそうな味方を、敵が動く前に逃がす', genri: (id) => [
    g('j-nogasu-1', [jo('mi.abunai', 'ge', 60), jo('teki.ato', 'aru')], ju(id, 'ally', 'abunai'), 2),
  ] },

  // ---- 続けて強くなる、待って撃つ ----
  // 増呪の決まり: 前のラウンドに唱えた物は唱えられず、2ラウンド後までに唱えないと1段目に戻る。同じMP6で、1段目は平均10、2段目は19。
  // 唱えられないラウンドの間に、次の分のMPを使ってしまうと続かないので、その間だけ「必ず」残す(唱えるラウンドまで「必ず」にすると、唱える事と食い違う)。
  // 開戦前に唱えた分も1段目に数え、2ラウンド目に2段目が出る(規則エンジンで確かめた)。近くにしか届かない《水刃》の方は、開戦前に届かないので1ターン目から始める
  { id: 'zouju', au: (d) => kw(d, '増呪'), wake: '唱えるたびに強くなるが、2ラウンド後までに唱え直さないと初めに戻る。始めたら、1ラウンドおきに唱え続ける', genri: (id, d) => [
    g(`j-zouju-${id}-1`, masuOf(d, 10) >= 8 ? [jo('kaisen', 'aru')] : [jo('ju.kaisuu', 'eq', 0, id), jo('me.mp', 'ge', mpOf(d, 6) * 2)], ju(id, 'foe', 'toru'), 2),
    g(`j-zouju-${id}-2`, [jo('ju.kaisuu', 'ge', 1, id)], ju(id, 'foe', 'toru'), 3),
    g(`j-zouju-${id}-3`, [jo('ju.kaisuu', 'ge', 1, id), jo('ju.tsukaeru', 'nai', null, id), jo('me.mp', 'ge', mpOf(d, 6))], nokosu(mpOf(d, 6)), 3),
  ] },
  // 凝集(N)は、N+1ラウンド目から唱えられる。MPは自然に戻らないので、1ラウンド目から残す(直前のラウンドだけ残す決まりで試したら、それまでに使ってしまい、1〜8足りずに1度も撃てなかった)。限界詠唱は3ラウンド呪文を止めるので、N-2ラウンド目からしない
  { id: 'oowaza', au: (d) => kw(d, '凝集') && naka(d, '"damage"') && !kw(d, '消尽') && !kw(d, 'クールダウン') && !d.castLimit && !d.area && d.mp >= 14, wake: '決まったラウンドから使える、普通の攻撃の3倍ほどの大技。それまではMPを取り崩さずに戦い、使えるようになったらすぐ唱える', genri: (id, d) => { const n = kazuKw(d, '凝集', 3); return [
    g(`j-oowaza-${id}-1`, [jo('round', 'le', n), jo('ju.kaisuu', 'eq', 0, id), jo('me.mp', 'ge', mpOf(d, 15))], nokosu(mpOf(d, 15)), 3),
    g(`j-oowaza-${id}-2`, [jo('round', 'ge', n + 1)], ju(id, 'foe', 'toru'), 3),
    g(`j-oowaza-${id}-3`, [...(n > 3 ? [jo('round', 'ge', n - 2)] : []), jo('round', 'le', n + 1), jo('ju.kaisuu', 'eq', 0, id), jo('teki.taoseru', 'nai')], { k: 'gen' }, 0),
  ]; } },
  // MP3で2d6は、同じ値段の呪文(1d6+2)より大きい。開戦前は行動権が要らないので、届けばそこで撃つ
  { id: 'hatsurai', na: ['初雷'], ids: ['first-bolt'], wake: '2ラウンド目の終わりまでしか唱えられない。使えるうちに撃っておく', genri: (id) => [
    g('j-hatsurai-1', [jo('kaisen', 'aru')], ju(id, 'foe', 'toru'), 2),
    g('j-hatsurai-2', [jo('round', 'le', 2)], ju(id, 'foe', 'toru'), 2),
  ] },
  // 50% = 効果文。80% = 次の1発で半分になる高さ。戦いの終わりまで続くので、1回でよい
  { id: 'sanmen', na: ['三面六臂'], ids: ['yg-six-gilded-arms'], wake: 'HPが半分以下の時だけ唱えられ、戦いの終わりまで武器の攻撃と装甲が大きく強くなる。その分のMPを残しておき、唱えたら武器で殴る', genri: (id, d) => [
    g('j-sanmen-1', [tsukanai('me', '三面六臂'), jo('me.hpr', 'le', 50)], ju(id, 'me'), 3),
    g('j-sanmen-2', [tsukanai('me', '三面六臂'), jo('me.hpr', 'le', 80)], nokosu(mpOf(d, 8)), 2),
    g('j-sanmen-3', [tsuku('me', '三面六臂')], { k: 'bu', to: 'auto' }, 2),
  ] },
  // 2〜3ラウンドで切れて、味方のHPが半分になる。敵が最後の1人で、HPが35%以下 = 切れる前に倒し切れる高さ(戦いは7〜12ラウンドで終わる)
  { id: 'ougon', na: ['金色夜叉', '黄金の抱擁', '金翅鳥'], ids: ['yg-gilded-fury', 'yg-gilded-embrace', 'yg-gilded-pinions'], au: (d) => naka(d, '"onRemove"', '"setHp"'), wake: '味方を大きく強くするが、切れた時にその味方のHPが半分になる。切れる前に戦いが終わる時だけ掛ける', genri: (id) => [
    g(`j-ougon-${id}-1`, [jo('teki.nin', 'le', 1), jo('teki.hpr', 'le', 35), jo('mi.ushiro', 'nai')], ju(id, 'ally'), 2),
    g(`j-ougon-${id}-2`, [jo('teki.hpr', 'ge', 50)], ju(id), 0),
  ] },
  // N-MP が5以上の物だけ。開戦前は行動権が要らない。8を払って15戻る《大いなる完備》は、開戦前だけで7の得になる(規則エンジンで確かめた)
  { id: 'kanbi', au: (d) => kw(d, '完備') && kazuKw(d, '完備', 0) - mpOf(d, 99) >= 5, wake: 'MPの上限を増やし、払ったより多くMPが戻る。早く唱えるほど長く使えるので、開戦前か初めのラウンドに唱える', genri: (id) => [
    g(`j-kanbi-${id}-1`, [jo('kaisen', 'aru')], ju(id, 'me'), 2),
    g(`j-kanbi-${id}-2`, [jo('round', 'le', 2), jo('ju.kaisuu', 'eq', 0, id)], ju(id, 'me'), 2),
  ] },

  // ---- HPや、溜めた数を使う ----
  // MP2で平均8。HP3は、《ツァラヴ》のHP4でMP5の得と、ほぼ同じ割合の払い方。HP8以下で払うと5以下になり、敵の1発で倒れる
  { id: 'chiyari', na: ['血槍'], ids: ['blood-spear'], wake: 'HPを3払って、MP2で大きく撃てる。HPに余裕がある間は主な攻撃にし、低くなったら払わない', genri: (id) => [
    g('j-chiyari-1', [jo('me.hpr', 'ge', 60)], ju(id, 'foe', 'toru'), 2),
    g('j-chiyari-2', [jo('me.hp', 'le', 8), jo('teki.taoseru', 'nai')], ju(id, 'foe'), 0),
  ] },
  // 6払うと9治る。多く払うほど、行動権1つあたりの得が大きい。60% = HP20の人で12。払った後も6残る
  { id: 'chinui', na: ['血縫い'], ids: ['bloodstitch'], wake: '自分のHPを払い、それより3多く味方を治す。自分に余裕があり、味方が半分まで減っている時だけ払う', genri: (id) => [
    g('j-chinui-1', [jo('mi.hpr', 'le', 50), jo('me.hpr', 'ge', 60)], ju(id, 'ally', 'abunai', 'max'), 2),
    g('j-chinui-2', [jo('me.hp', 'le', 9)], ju(id), 0),
  ] },
  // [焼印]2で、平均2.5+8。MP4の攻撃(平均7〜8)を超える。[焼印]は毎ラウンド1ずつ減るので、溜まったらすぐ使う
  { id: 'shoujin', na: ['焼尽'], ids: ['immolate'], wake: '敵の[焼印]を全部使い、1つにつき傷が4増える。2つ溜まったらすぐ唱え、付いていない敵には唱えない', genri: (id) => [
    g('j-shoujin-1', [tsuku('teki', '焼印', 2)], ju(id, 'foe'), 2),
    g('j-shoujin-2', [tsukanai('teki', '焼印')], ju(id, 'foe'), 0),
  ] },
  // 《放電》は[帯電]4で傷8、MP4の攻撃と並ぶ。《漏電》は傷が半分になる代わりに、隣の敵にも同じだけ通るので、敵が2人以上の時
  { id: 'houden', na: ['放電', '漏電'], ids: ['discharge', 'current-leak'], wake: '敵の[帯電]を全部使って傷にする。[帯電]が4まで溜まってから唱える', genri: (id, d) => [
    g(`j-houden-${id}-1`, [tsuku('teki', '帯電', 4), ...(naka(d, 'Hostiles1') ? [jo('teki.nin', 'ge', 2)] : [])], ju(id, 'foe'), 2),
  ] },

  // ---- 立ち位置、近づかれた時 ----
  // 5マス先に置け、射程6〜8の呪文はそこから数える。8マス = 敵が次のターンに歩いて殴れない距離で、置き直す時も届く。MP10 = この呪文の5と、次に撃つ5
  { id: 'kage', na: ['影武者'], ids: ['body-double'], wake: '前に置いた影武者の所から呪文を撃てる。影武者がいる間は敵から離れて立ち、消えたら置き直す', genri: (id, d) => [
    g('j-kage-1', [tsukanai('me', '影武者'), jo('me.mp', 'ge', mpOf(d, 5) + 5)], ju(id), 2),
    g('j-kage-2', [tsuku('me', '影武者')], { k: 'hanareru', v: 8 }, 2),
  ] },
  // 4ラウンド目から使える。2マス = 効果文の範囲。3マス押して[鈍足]を付けるので、敵は次のターンに戻って来にくい
  { id: 'rigan', na: ['離岸流'], ids: ['rip-current'], wake: '4ラウンド目から使え、周りの敵をまとめて押し離す。敵が2マス以内まで来た時に唱える', genri: (id, d) => [
    g('j-rigan-1', [jo('round', 'ge', kazuKw(d, '凝集', 3) + 1), jo('teki.kyori', 'le', 2)], ju(id), 2),
  ] },

  // ---- 敵を縛る、弱らせる ----
  // 5ラウンド続き、開戦前も1つに数える。装甲2以上の敵なら、4人が4ラウンド殴る間に20〜30の傷が増える
  { id: 'suriherasu', na: ['侵食の手'], ids: ['eroding-hands'], wake: '5ラウンドの間、敵の装甲が3下がり、みんなの攻撃が通りやすくなる。装甲のある敵に、早いうちに掛ける', genri: (id) => [
    g('j-suriherasu-1', [jo('kaisen', 'aru'), jo('teki.soukou', 'ge', 2)], ju(id, 'foe'), 2),
    g('j-suriherasu-2', [tsukanai('teki', '侵食の手'), jo('teki.soukou', 'ge', 2), jo('mikata.nin', 'ge', 1)], ju(id, 'foe'), 2),
  ] },
  // 次のラウンドの終わりまで続く。40% = 2回に1回近く倒される味方がいる時
  { id: 'hitori', na: ['一人舞台'], ids: ['solo-act'], wake: '敵と選んだ1人を、次のラウンドの終わりまで、互いしか狙えなくする。倒されそうな味方がいる時に、丈夫な人を選んで掛ける', genri: (id) => [
    g('j-hitori-1', [tsukanai('teki', '一人舞台'), jo('mi.abunai', 'ge', 40)], ju(id), 2),
  ] },
  // 次のラウンドの終わりまで続く。HP50% = 敵の隣に残れる高さ
  { id: 'shuumoku', na: ['衆目の檻'], ids: ['cage-of-all-eyes'], wake: '隣の敵が、自分以外に与える傷を2減らす。味方が狙われる間、敵の隣で切れるたびに掛け直す', genri: (id) => [
    g('j-shuumoku-1', [tsukanai('teki', '衆目の檻'), jo('teki.kyori', 'le', 1), jo('mikata.nin', 'ge', 1), jo('me.hpr', 'ge', 50)], ju(id), 2),
  ] },
  // 次のラウンドの終わりまで続く。みんなの攻撃が2ずつ通り、選んだ味方の装甲が2上がる。MP8 = この呪文の4と、自分の攻撃の4
  { id: 'solve', na: ['ソルヴェ・コアグラ'], ids: ['solve-et-coagula'], wake: '敵の装甲を2下げ、その分を味方1人に移す。装甲のある敵に、切れるたびに掛け直す', genri: (id, d) => [
    g('j-solve-1', [tsukanai('teki', 'ソルヴェ'), jo('teki.soukou', 'ge', 2), jo('mikata.nin', 'ge', 1), jo('me.mp', 'ge', mpOf(d, 4) + 4)], ju(id, 'foe'), 2),
  ] },
  // 限界詠唱の後の敵にしか唱えられないので、「今唱えられる」がそのまま合図になる。同じ敵には戦いに1回
  { id: 'damaraseru', na: ['ドルミエ'], ids: ['dormier'], wake: '限界詠唱の後で呪文を唱えられない敵を、さらに2ラウンド黙らせる。唱えられる時が来たら、すぐ唱える', genri: (id) => [
    g('j-damaraseru-1', [jo('ju.tsukaeru', 'aru', null, id)], ju(id, 'foe', 'mp'), 2),
  ] },
  // 刹那なので、自分が殴る前に掛ける。もう片方へ通るのは合わせて10まで。MP9 = この呪文の5と、次に撃つ4
  { id: 'hiyoku', na: ['比翼'], ids: ['twin-wings'], wake: '敵2人を繋ぎ、片方が受けた傷の半分を、もう片方にも通す。敵が2人以上いる間は、攻撃の前に掛ける', genri: (id, d) => [
    g('j-hiyoku-1', [tsukanai('teki', '比翼'), jo('teki.nin', 'ge', 2), jo('me.mp', 'ge', mpOf(d, 5) + 4)], ju(id), 2),
  ] },

  // ---- 自分の守りを張って戦う ----
  // 超過の3を払うと障壁12。3ラウンド続き、開戦前も1つに数える。MP12 = 超過を入れた6と、次の番の6
  { id: 'hako', na: ['玻璃の匣'], ids: ['crystal-casket'], wake: '自分に張った障壁を、殴られる味方に移せる。開戦前に厚い方で張り、無くなったら張り直す', genri: (id) => [
    g('j-hako-1', [jo('kaisen', 'aru')], { ...ju(id, 'me'), chouka: true }, 2),
    g('j-hako-2', [tsukanai('me', '玻璃の匣'), jo('mikata.nin', 'ge', 1), jo('me.mp', 'ge', 12)], { ...ju(id, 'me'), chouka: true }, 2),
  ] },
  // 剛錨と同じ考え方。物理の傷を5減らすので、1ラウンドに1発受けるだけで元が取れる。開戦前に掛けると2ラウンド目の終わりまで
  { id: 'sunakabe', na: ['守りの砂壁'], ids: ['sand-wall-of-defense'], wake: '3ラウンドの間、武器の傷を5減らす。開戦前か、殴り合っている間に掛け、敵が届かない所では掛けない', genri: (id, d) => [
    g('j-sunakabe-1', [jo('kaisen', 'aru')], ju(id, 'me'), 2),
    g('j-sunakabe-2', [tsukanai('me', '守りの砂壁'), jo('teki.kyori', 'le', 2), jo('me.mp', 'ge', mpOf(d, 6) + 2)], ju(id, 'me'), 2),
    g('j-sunakabe-3', [jo('teki.kyori', 'ge', 6)], ju(id, 'me'), 0),
  ] },
  // 2ラウンド続く。物理装甲2と、殴り返しの1d4。行動権を使わないので、隣で戦う間は切らさない
  { id: 'shourin', na: ['晶鱗装'], ids: ['crystal-scale-mail'], wake: '近くで殴られるたびに、傷を減らして殴り返す。敵の隣で戦う間は、切れるたびに掛け直す', genri: (id) => [
    g('j-shourin-1', [tsukanai('me', '晶鱗'), jo('teki.kyori', 'le', 2)], ju(id, 'me'), 2),
  ] },
  // 戻るのは1人8まで。2マス = 効果文の範囲。敵がみな動いた後では、減る分がもう無い
  { id: 'tokei', na: ['時計仕掛けの恩寵'], ids: ['clockwork-grace'], wake: '今のHPを覚えておき、次のラウンドの終わりに8まで戻す。敵が動く前に、味方が近くに集まっている所で唱える', genri: (id) => [
    g('j-tokei-1', [jo('kaisen', 'aru')], ju(id), 2),
    g('j-tokei-2', [jo('teki.ato', 'aru'), jo('mi.kyori', 'le', 2)], ju(id), 2),
  ] },

  // ---- 味方の武器で戦う([励鋒]と[楔標])、味方を立て直す ----
  // [楔標]の敵を殴った味方は障壁2([励鋒]があれば3)を得て、《ピケット》はその場でも3張る。《ドゥブレ》を持つ人は、[励鋒]が無くても付ける値打ちがある
  { id: 'kusabi', na: ['ピケット', '烽火'], ids: ['piquet', 'beacon-fire'], wake: '敵に[楔標]を付けると、その敵を殴る味方が障壁を得る。[励鋒]の味方が殴る前に付けておく', genri: (id, d, M) => [
    g(`j-kusabi-${id}-1`, [tsukanai('teki', '楔標'), ...(motsu(M, (x) => x.id === 'fence-double') ? [jo('mikata.nin', 'ge', 1)] : [tsuku('mi', '励鋒')])], ju(id, 'foe'), 2),
  ] },
  // 味方の武器の1発(8前後)に1d6が足され、当たると障壁5も付く。[楔標]は2ラウンドで消えるので、付いている間はMPを残す
  { id: 'double', na: ['ドゥブレ'], ids: ['fence-double'], wake: '[楔標]の敵の隣にいる味方に、行動権なしでもう1回殴らせる。[楔標]が付いたら、すぐ唱える', genri: (id, d) => [
    g('j-double-1', [tsuku('teki', '楔標')], ju(id), 2),
    g('j-double-2', [tsuku('teki', '楔標')], nokosu(mpOf(d, 6)), 2),
  ] },
  // [励鋒]は2ラウンド続く。掛けたその番に延ばしても、伸びる長さは無い。行動権を使わずに延ばせるので、《アニモ》を掛け直す代わりになる
  { id: 'jinpou', na: ['迅鋒'], ids: ['swift-edge'], wake: '前で殴る味方の[励鋒]を、行動権を使わずに延ばす。掛けた次のターンから唱える', genri: (id, d, M) => [
    g('j-jinpou-1', [tsuku('mi', '励鋒'), jo('mi.ushiro', 'nai'), ...(motsu(M, (x) => x.id === 'animo') ? [jo('ju.kono', 'nai', null, 'animo')] : [])], ju(id, 'ally'), 2),
  ] },
  // 自分に攻める呪文がある人は、そちらを唱えた方が安い。無い人だけに付ける。写せるのはMP4まで、超過を払えば7まで
  { id: 'utsushi', na: ['換骨奪胎'], ids: ['borrowed-frame'], wake: '味方が唱えた呪文を、その場で写して唱える。攻める呪文を持たない人は、MPを残して味方の番を待つ', genri: (id, d, M) => (motsu(M, (x) => x.id !== id && naka(x, '"type":"damage"')) ? [] : [
    g('j-utsushi-1', [jo('wa.mikata', 'aru'), jo('wa.mp', 'ge', 4)], ju(id), 2),
    g('j-utsushi-2', [jo('mikata.nin', 'ge', 1)], nokosu(mpOf(d, 5)), 2),
  ]) },
  // 50% = 半分の見込みで倒される味方がいる時。組ませる相手に、もう1人立っている事が要る
  { id: 'wakeru', na: ['破鏡再生'], ids: ['mended-mirror'], wake: '味方2人のHPを、足して半分ずつに分け直す。1人だけ倒されそうな時に、丈夫な味方と組ませる', genri: (id) => [
    g('j-wakeru-1', [jo('mi.abunai', 'ge', 50), jo('mikata.nin', 'ge', 2)], ju(id), 2),
  ] },
];
