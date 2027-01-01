// 軸になる呪文の決まり。その呪文を持つ人は、役職が何でも、ここに書いた「もし〜なら、〜する」で動く(行動原理.md)。
// 言葉は genri-kotoba.js の表だけを使う。役職には頼らない。辞書の残りの呪文の分は jiku-jisho.js にあり、終わりでつなぐ。
//
// 形: { id, na?, ids?, au?, wake, genri: (id, d, M) => [原理…] }
//   na    呪文の名前。ids は辞書の id(名前は後から変わるので、両方で引く)
//   au    札の働きで見分ける。同じ働きの呪文は、これ1つで全部に当たる
//   genri id = その人が持つ呪文の id、d = その札、M = { motsu: その人が持つ札の並び, n: この決まりに当たった何枚目か }。d と M は無くても動く
// 原理の id は、後から変えない(本人が切った印に使う)。
//
// 数字の出どころ: 効果文の数、12人の体力とMP、人が動かした72戦の記録。わけは、それぞれの決まりの上に書いた。
// 規則エンジンで確かめた事: MPは自然に戻らない。術式抵抗は1ラウンドに1〜2戻る。瞬唱と相殺は行動権を使う(自分の番の前でも、残りから払う)。
//
// ---- 選んだ呪文と、わけ(12人の92個から) ----
// 久遠の狙撃手          離れて撃つほど傷が増える。立つ所が変わる
// 緋色の断頭            払ったHPが10に届かないと唱えられない、戦いに1回の大技
// 時を追い越す脈拍      同じく払ったHPが10要る。行動権が1つ増える
// 逆巻く血潮            そのターンに払ったHPだけ強くなる。唱える順が決まる
// タネム                払ったHPを取り返す。HPを払う戦い方は、これが無いと続かない
// ツァラヴ              HPをMPに替える。HPを払う戦い方の元
// 結縛                  [緋鎖]は、ターンの終わりに6マスより離れると消える。立つ所が変わる
// 簒奪の杯              敵に溜めた[出血]で強くなり、自分も治る
// 柘榴の殻              HPを払って受ける割り込み。使うHPとMPを残しておく
// 不在証明、エクストラ・ムロス   自分への攻撃を無かった事にする割り込み
// 無拍子                殴りながら避けるための備え。切らさず掛け直す(余裕6: これと、マルカートのような攻撃の足しを、両方唱えられる分。4だと、攻撃の足しの代わりに唱えて、傷が5点から7点減った)
// ヘリオトロープ        味方への攻撃を引き受ける。隣にいないと使えない
// 遅効性返報術          味方が倒れる1発を止める割り込み
// 呪文貫き              敵がMP4を払えない時だけ、必ず消せる
// 先回り                敵の前に自分のターンを済ませる。届く時と、倒し切れる時だけ得をする
// 活力回復、ユミドール、利息、シュヴィトゥリース、シュティリス   MPを戻す元。この分まで使い切ると止まる
// 白羽の矢              射程の端から撃った時だけ強い。立つ所が変わる
// トリル・エクセキューション   5ラウンド目から使える、鞭で5回殴る大技。MPを溜めて待つ
// 励磁                  開戦前の1つに一番向く。戦いの中で行動権を使うと、殴るより弱い
// 血潮の暴風域          3ラウンドだけ武器が強くなる。その間に殴り切る
// 執拗な刃、鋭刃        戦いの終わりまで武器が強い。早く掛けないと元が取れない
// 走射連弓              弓で2回撃つ。弓の人の主な攻撃
// 湧き水                置いた所から動かない人だけが得をする
// 地の骨格、貫く尖塔    石柱を立てておくと、毎ターンMP2で撃てる
// アニモ                前で殴る味方を強くする。自分で殴るより伸びる
// スコルダトゥーラ      敵の装甲を下げて、味方みんなの攻撃を通す
// 誘蛾灯                敵の狙いを自分に向ける
// 盾壁展開              自分と味方1人に障壁を張る。味方から3マス以内にいる
// 檣頭電光              HPが半分になった時に、行動権なしで勝手に張れる。その分のMP6を残す
// 剛錨                  装甲が3上がる3ラウンドの間に、殴られないと損になる
//
// ---- 選ばなかった呪文と、わけ ----
// 普通の攻撃で、頭脳が傷とMPを比べられる: 蝕刃の雫、レイヴォルト、涸井の歌、舌禍、フロッタージュ、雪霜送り、紫電、クラボ、ユオダス・デベシス、繚乱の紅、螺旋瀑、万灯、ブレシュ、ブリュレ、火に油、裂紋(払うHPは緋色の断頭と脈拍の決まりで数える)
// 一片の閃き            いまの版は1d4。[久遠の狙撃]が付いていても、同じMPなら《ユオダス・デベシス》に負ける
// スーリマス            MP12で、《ユオダス・デベシス》2回に負ける。栄は《術式放逐》で落として使う
// 術式放逐              落とす呪文で傷が決まるが、落とす物を選ぶ言葉が無い
// 抵抗やMPを少し動かすだけで、頭脳が毎ターン数えている: 帳消し、刹那の完備
// 治す、障壁を張る(役職の決まりの方で書く): 止血、金貨の雨、リプリーザ、バッソ・コンティヌオ、融雪掌、虚実、待宵、恩赦の鐘
// 歩く長さを足すだけで、頭脳がマスを選んでいる: 瞬踏、翻身、リクリース、夜行、鉄騎の進軍
// 踏み換え              味方を動かす呪文は、頭脳が候補から外している
// 手繰り寄せ、錨を下ろせ   「敵が歩いた時」「敵が寄って来た時」の言葉が無い
// 返礼                  誰が殴られるかを当てる呪文。当てる言葉が無い
// 稲走り、マルカート    行動権を使わない攻撃の足し。今の頭脳が、クールダウンが明けるたびに使えている
// 一滴の宣戦、嵐芯      ほかの呪文の足場。水の上の敵を狙う言葉が無い(嵐芯は[時化の血]が付くと勝手に唱わる)
// 鉄の呼吸              武器に付いたかどうかを見る言葉が無い。MPを3戻すのに行動権を1つ使う
// 抵抗移転              敵の術式抵抗を見る言葉が無い。自分のためだけなら《帳消し》に負ける
// 紙一重、その刃は届かない、鉄皮、蹉跌、曳航の鉤縄、天秤の指、怪我の功名、制圧網、消光   戦い方は変わらない小さな備え
// ハープトワーフ        投擲武器を持つ人がいない
import { JIKU_JISHO, jo, tsuku, tsukanai, nerawareta, kizu, taoreru, ju, nokosu, yoyuu, todoku, soba, g, mpOf, masuOf, kw, naka, motsu, harauSetsuna } from './jiku-jisho.js';

/** 唱えたその場で、払った分より多く自分のMPが戻る呪文(MP5まで)。HPを払う物(《ツァラヴ》)、戦いに1回の物、置いて待つ物(《湧き水》)は入れない */
const mpModoru = (d) => (d?.effect ?? []).some((e) => e?.type === 'mp' && /^(caster|self)$/.test(e.target) && parseInt(e.delta, 10) > d.mp), modosu = (d) => d?.mp > 0 && d.mp <= 5 && !d.extraCost?.hp && !kw(d, '消尽') && !kw(d, '凝集') && mpModoru(d);

const JUNI = [
  // ---- 離れて撃つ ----
  // MP9 = この呪文の4と、次に撃つ攻撃呪文の5。人は15回とも、1ラウンド目に掛けた。刹那なので、開戦前の1つは行動権の要る準備に回す。
  // 5マス = 傷が増えない距離。8マス = 射程6の呪文が[久遠の狙撃]で届く端(射程8の呪文は10マス)
  { id: 'kuon', na: ['久遠の狙撃手'], ids: ['eternal-sniper'], wake: '単体の攻撃呪文は、敵との距離が5マスを超えた分だけ傷が増える。早く掛けて、届く一番遠い所から撃つ', genri: (id, d) => [
    g('j-kuon-1', [tsukanai('me', '久遠の狙撃'), jo('me.mp', 'ge', mpOf(d, 4) + 5)], ju(id, 'me'), 3),
    g('j-kuon-2', [tsuku('me', '久遠の狙撃')], todoku(), 2),
    g('j-kuon-3', [tsuku('me', '久遠の狙撃')], { k: 'hanareru', v: 8 }, 3), // 撃った後に、弱い呪文のために前へ詰めない。次に撃つ時の「距離-5」と、槍の届かない所に居る事の方が大きい
    g('j-kuon-4', [jo('kaisen', 'aru')], ju(id, 'me'), 0),
  ] },
  // 「最大射程から2マス以内」に入る一番近い所が、射程-2。撃つ前だけ下がる(撃った後は、ほかの決まりに任せる)
  { id: 'hashi', na: ['白羽の矢'], ids: ['marked-feather'], au: (d) => !!d?.snipe && masuOf(d, 0) >= 8, wake: '射程の端から撃った時だけ傷が大きくなる。撃つ前に、端まで下がる', genri: (id, d) => { const r = masuOf(d, 10); return [
    g(`j-hashi-${id}`, [jo('ju.tsukaeru', 'aru', null, id), jo('teki.kyori', 'le', r - 3)], { k: 'hanareru', v: r - 2 }, 2),
  ]; } },

  // ---- HPを払う ----
  // 10 と 5ラウンド目まで = 効果文(払ったHPが10以上、6ラウンド目から)。人は2〜3ラウンド目の終わりに10〜24を払い、6〜7ラウンド目に唱えた。
  // HP50% = 12人のうちの持ち主はHP20〜22で、《ツァラヴ》を1回払っても6残る。限界詠唱は3ラウンド呪文を止めるので、3ラウンド目からしない
  { id: 'hiiro', na: ['緋色の断頭'], ids: ['execution-by-blood-seal'], wake: '払ったHPの合計が10に届くまで唱えられず、6ラウンド目から使える。それまでに払い終え、使えるようになったらすぐ唱える', genri: (id) => [
    g('j-hiiro-1', [jo('me.hpr', 'ge', 50), jo('me.harai', 'le', 9)], { k: 'harau', v: 10, by: 5 }, 3),
    g('j-hiiro-2', [jo('round', 'ge', 6), jo('me.harai', 'ge', 10), jo('ju.kaisuu', 'eq', 0, id)], ju(id, 'foe', 'toru'), 3),
    g('j-hiiro-3', [jo('round', 'ge', 3), jo('round', 'le', 6), jo('ju.kaisuu', 'eq', 0, id), jo('teki.taoseru', 'nai')], { k: 'gen' }, 0),
    g('j-hiiro-4', [jo('round', 'eq', 5), jo('ju.kaisuu', 'eq', 0, id)], yoyuu(2), 2),
  ] },
  // 3ラウンド目まで = 4ラウンド目から使える。人の58回のうち29回が4ラウンド目。HP9とMP6 = 払う4と2に、増えた行動権で唱える呪文の分。余裕4 = この呪文の2と、次の1と、残り1。
  // 12マス = 歩いて4、射程8
  { id: 'myaku', na: ['時を追い越す脈拍'], ids: ['pulse-outruns-time'], wake: 'ほかの呪文で払ったHPが10に届くまで唱えられず、4ラウンド目から使える。行動権が1つ増えるので、使えるようになったらすぐ唱え、また使えるようになったら唱え直す', genri: (id) => [
    g('j-myaku-1', [jo('me.hpr', 'ge', 60), jo('me.harai', 'le', 9)], { k: 'harau', v: 10, by: 3 }, 2),
    g('j-myaku-2', [jo('me.hp', 'ge', 9), jo('me.mp', 'ge', 6), jo('me.yoyuu', 'ge', 4), jo('teki.kyori', 'le', 12)], ju(id, 'me'), 3),
  ] },
  // 払う4で、傷の平均が7から11になる。先に払う呪文は、持っている刹那のうち一番多く払う物。HP12 = 払っても8残り、敵の1発で倒れにくい高さ
  { id: 'sakamaku', na: ['逆巻く血潮'], ids: ['surging-veins'], au: (d) => naka(d, 'hpPaidTurn', '"damage"'), wake: 'そのターンに払ったHPだけ傷が増える。先にHPを払ってから撃つ', genri: (id, d, M) => { const p = harauSetsuna(M); return [
    g(`j-sakamaku-${id}-1`, [jo('me.haraiT', 'ge', 4)], ju(id, 'foe', 'toru'), 2),
    ...(p ? [g(`j-sakamaku-${id}-2`, [jo('me.haraiT', 'le', 3), jo('ju.tsukaeru', 'aru', null, id), jo('me.hp', 'ge', p.extraCost.hp + 8), jo('me.yoyuu', 'ge', 3)], ju(p.id), 2)] : []),
  ]; } },
  // 平均7.5に、払った分が足される。40% = HP22の人で8。敵の1発(10前後)で倒れる高さ。人は51回、HPが15〜70%の時に唱えた
  { id: 'tanem', na: ['タネム'], ids: ['tanem'], au: (d) => naka(d, 'hpPaidTurn', '"heal"'), wake: 'そのターンに払ったHPだけ、多く治る。HPを払う戦い方は、これで取り返しながら続ける', genri: (id) => [
    g(`j-tanem-${id}-1`, [jo('me.abunai', 'ge', 50), jo('me.hpr', 'le', 60)], ju(id, 'me'), 3),
    g(`j-tanem-${id}-2`, [jo('me.hpr', 'le', 40)], ju(id, 'me'), 2),
  ] },
  // 払う方は、今の頭脳が毎ターン出来ている。決まりは止める方だけ。HP8以下で払うと4以下になる(記録のAIは7から3にした)。払った分を治す呪文が唱えられる時だけは、低くても払ってよい
  { id: 'tsarav', na: ['ツァラヴ'], ids: ['tsarav'], wake: 'HPを4払って、MPを6戻す。払った後に1発で倒れる高さなら、もう払わない', genri: (id, d, M) => { const t = motsu(M, (x) => naka(x, 'hpPaidTurn', '"heal"')); return [
    g('j-tsarav-1', [jo('me.hp', 'le', (d?.extraCost?.hp ?? 4) * 2), ...(t ? [jo('ju.tsukaeru', 'nai', null, t.id)] : [])], ju(id, 'me'), 0),
  ]; } },
  // 6マス = 効果文。[緋鎖]は、払ったHPの半分を毎ターンの終わりに与える。早く繋ぐほど長く効く(人の14回のうち5回が1ラウンド目)
  { id: 'musubi', na: ['結縛'], ids: ['knot-of-pain'], wake: '[緋鎖]を付けた敵は、こちらがHPを払うたびに傷を受ける。ターンの終わりに6マスより離れると消えるので、中に留まる', genri: (id) => [
    g('j-musubi-1', [tsukanai('teki', '緋鎖'), jo('me.hpr', 'ge', 60)], ju(id, 'foe'), 2),
    g('j-musubi-2', [tsuku('teki', '緋鎖')], { k: 'yoru', v: 6 }, 2),
  ] },
  // [出血]4で、傷の足し算が上限の8に届く。治る上限は6なので、HPが75%を超えると溢れる
  { id: 'sandatsu', na: ['簒奪の杯'], ids: ['chalice-of-usurpation'], wake: '敵の[出血]を使って傷を増やし、与えた分だけ自分も治る。[出血]が溜まり、自分のHPが減った時に唱える', genri: (id) => [
    g('j-sandatsu-1', [tsuku('teki', '出血', 4), jo('me.hpr', 'le', 75)], ju(id, 'foe'), 2),
  ] },
  // 人は26回とも、払う数を一番多い3にした。障壁9から払う3を引くと6得をするので、傷6以上で使う。瞬唱は次の行動権を使うので、小さな傷には使わない
  { id: 'zakuro', na: ['柘榴の殻'], ids: ['pomegranate-shell'], wake: '殴られる直前に、HPを払って障壁を張り、殴った敵に[出血]を付ける。使う分のMPを残しておく', genri: (id, d) => [
    g('j-zakuro-1', [nerawareta('me'), taoreru], ju(id, 'me', null, 'max'), 3),
    g('j-zakuro-2', [nerawareta('me'), kizu(6), jo('me.hp', 'ge', 6)], ju(id, 'me', null, 'max'), 2),
    g('j-zakuro-3', [jo('me.hp', 'ge', 6)], nokosu(mpOf(d, 2)), 2),
  ] },

  // MPは自然に戻らないので、戻す呪文の分まで使うと、そこから先は何も唱えられない。今の頭脳は、12人のうち雨宮(3ラウンド目から0)、姫島(3ラウンド目から1)、天音(3ラウンド目に1)で、これが起きた。
  // 持っている中で一番安い1枚の分だけを残す(決まりは1人に1つ)。HPを払って戻せる呪文も持つ人は、HPがある間はそちらの1で足りるので、高い方の分を残すのはHPが低い時だけにする
  { id: 'modosu', na: ['活力回復', 'ユミドール', '利息', 'シュヴィトゥリース', 'シュティリス'], ids: ['restoration', 'humidor', 'yg-accrued-interest', 'jr-lighthouse-ember', 'jr-stilis'], au: modosu, wake: 'MPは自然に戻らない。MPを戻す呪文を唱える分まで使い切ると、その後は何も唱えられなくなる', genri: (id, d, M) => { const y = [...(M?.motsu ?? (d ? [d] : []))].filter(modosu).sort((a, b) => a.mp - b.mp)[0], c = mpOf(d, 2), t = motsu(M, (x) => x.extraCost?.hp > 0 && x.mp <= c - 3 && mpModoru(x)); return y && y.id !== id ? [] : t ? [
    g('j-modosu-1', [jo('me.hp', 'ge', t.extraCost.hp * 2 + 1)], nokosu(t.mp), 2),
    g('j-modosu-2', [jo('me.hp', 'le', t.extraCost.hp * 2)], nokosu(c), 2),
  ] : [
    g('j-modosu-1', [], nokosu(c), 2),
  ]; } },

  // ---- 割り込んで守る ----
  // 傷8 = 自分が1回殴る分(8〜10)。瞬唱は次の行動権を使うので、それより小さい傷は受けた方が得になる。75% = 1発では倒れない高さの間は、MPを残さず攻めに使う
  { id: 'kawasu', na: ['エクストラ・ムロス'], ids: ['extra-muros'], au: (d) => d?.interrupt?.victim === 'self' && (naka(d, '"attackFizzle"') || !!d.dodgeSpell), wake: '自分に来た攻撃を、丸ごと無かった事にする。大きな傷に使うために、その分のMPを残しておく', genri: (id, d) => [
    g(`j-kawasu-${id}-1`, [nerawareta('me'), taoreru], ju(id), 3),
    g(`j-kawasu-${id}-2`, [nerawareta('me'), kizu(8)], ju(id), 2),
    g(`j-kawasu-${id}-3`, [jo('me.hpr', 'le', 75)], nokosu(mpOf(d, 3)), 2),
  ] },
  // パッチ1.2から、先に掛けておき、狙われた時に2マスまで転移する呪文。移動権を払うので、歩かずに済む時に掛ける。7マス = 敵が歩いて撃てる距離
  { id: 'fuzai', na: ['不在証明'], ids: ['yg-flash'], wake: '先に掛けておくと、近接か射撃で狙われた時に2マスまで転移して、射程の外なら攻撃を無かった事にできる。敵が来る前に、切らさず掛ける', genri: (id, d) => [
    g('j-fuzai-1', [tsukanai('me', '不在証明'), jo('teki.kyori', 'le', 7), jo('me.mp', 'ge', mpOf(d, 2) + 3)], ju(id, 'me'), 2),
  ] },
  // 人は79回、前に出る時と、使い切った後に掛け直した。4マス = 敵が歩いて殴れる距離。MP8と余裕4 = この呪文の3と2に、攻撃の分
  { id: 'muhyoushi', na: ['無拍子'], ids: ['beatless'], wake: '次の回避に行動権を使わずに済む。敵の近くで戦う間は切らさず掛け、来た攻撃は避ける', genri: (id) => [
    g('j-muhyoushi-1', [nerawareta('me'), jo('wa.nani', 'aru', null, 'buki'), tsuku('me', '無拍子')], { k: 'kaihi' }, 3),
    g('j-muhyoushi-2', [tsukanai('me', '無拍子'), jo('teki.kyori', 'le', 4), jo('me.mp', 'ge', 8), jo('me.yoyuu', 'ge', 6)], ju(id, 'me'), 2),
  ] },
  // 2マス = 効果文の射程。HP40%と50% = 引き受けて倒れると、味方を守る人がいなくなる。辞書の《身代わり立ち》も、同じ働き(こちらは近接攻撃だけ、3マス)
  { id: 'kabau', na: ['ヘリオトロープ'], ids: ['heliotrope'], au: (d) => naka(d, '"redirectToSelf"') || naka(d, '"type":"attackRetarget","to":"self"'), wake: '近くの味方への攻撃を、自分が代わりに受ける。危ない味方のそばにいて、使う分のMPを残しておく', genri: (id, d) => [
    g(`j-kabau-${id}-1`, [jo('mi.abunai', 'ge', 20), jo('me.hpr', 'ge', 40)], soba(masuOf(d, 2)), 2),
    g(`j-kabau-${id}-2`, [nerawareta('ally'), taoreru, jo('me.hpr', 'ge', 30)], ju(id), 3),
    g(`j-kabau-${id}-3`, [nerawareta('ally'), kizu(8), jo('me.hpr', 'ge', 50)], ju(id), 2),
    g(`j-kabau-${id}-4`, [jo('me.hpr', 'ge', 40)], nokosu(mpOf(d, 2)), 2),
  ] },
  // 「一番倒されそうな味方」は、頭脳(genri.js)が、狙われた味方の中から選ぶ。
  // 傷を半分にして遅らせるだけなので、倒れる1発に使う。MPを残すのは、1発で倒れそうな味方がいる間だけ
  { id: 'okurasu', na: ['遅効性返報術'], ids: ['yg-deferred-reckoning'], au: (d) => naka(d, '"attackDefer"'), wake: '味方が受ける傷を半分にして、次のターンの終わりまで遅らせる。倒れる1発を止めるために、その分のMPを残しておく', genri: (id, d) => [
    g(`j-okurasu-${id}-1`, [nerawareta('ally'), taoreru], ju(id, 'ally', 'abunai'), 3),
    g(`j-okurasu-${id}-2`, [jo('mi.hpr', 'le', 50)], nokosu(mpOf(d, 4)), 2),
  ] },
  // 記録の7回のうち6回は、敵がMPを払って通した。消せた1回(《シュティリス》)は、唱えた後の敵のMPが足りない時だった。払える敵に使うと、行動権を1つ使って敵のMPを減らすだけになる(今の頭脳は、これで自分の攻撃を1回休む事がある)。
  // 来た呪文がMP3以上 = 行動権と引き換えにする値打ちがある物。刹那の札は行動権を使わないので、止めない。
  // 自分が倒れる呪文の時だけは、敵が払えても唱える(倒れたらMPも行動権も残らない。払わせれば、敵のMPが4減る)。総本部の頭脳で試したら、止めていたせいで天咲が何もせずに倒れた
  { id: 'kesu', na: ['呪文貫き'], ids: ['spell-piercer'], au: (d) => d?.counterUnlessPay > 0, wake: '敵が決まったMPを払うと、呪文を消せない。払えない所まで敵のMPが減った時か、自分が倒れる呪文が来た時に使う', genri: (id, d) => { const n = d?.counterUnlessPay ?? 4; return [
    g(`j-kesu-${id}-1`, [jo('wa.nani', 'aru', null, 'jumon'), jo('teki.mp', 'le', n - 1), jo('wa.mp', 'ge', 3)], ju(id), 3),
    ...(kw(d, '刹那') ? [] : [g(`j-kesu-${id}-2`, [jo('wa.nani', 'aru', null, 'jumon'), jo('teki.mp', 'ge', n), jo('wa.taoreru', 'nai')], ju(id), 0)]),
    g(`j-kesu-${id}-3`, [nerawareta('me'), jo('wa.nani', 'aru', null, 'jumon'), taoreru], ju(id), 3),
  ]; } },
  // 人が使ったのは、10回が敵まで1〜2マス、1回が5マス。AIは1〜3ラウンド目に24回使い、届かないまま前へ出て殴られた。倒されそうな時は、先に治したり逃げたり出来るので、止めない
  { id: 'sakimawari', na: ['先回り'], ids: ['head-start'], au: (d) => d?.reaction?.on === 'enemyTurnStart' && naka(d, '"takeTurnNow"'), wake: '敵が動く前に、自分のターンを済ませる。倒し切れる時に使い、敵が遠くて届かない時は使わない', genri: (id) => [
    g(`j-sakimawari-${id}-1`, [jo('teki.taoseru', 'aru')], ju(id), 3),
    g(`j-sakimawari-${id}-2`, [jo('teki.kyori', 'ge', 6), jo('me.abunai', 'le', 40)], ju(id), 0),
  ] },

  // ---- 溜めて撃つ、強い間に攻める ----
  // 10 = 効果文のMP。MPは自然に戻らないので、4ラウンド目の終わりに全部要る。鞭で5回殴る(85%で当たる)ので、ほかのどの手よりも大きい。限界詠唱をすると、3ラウンド使えなくなる
  { id: 'toriru', na: ['トリル・エクセキューション'], ids: ['trill-execution'], wake: '5ラウンド目から使える、鞭で5回殴る大技。4ラウンド目にMPを溜め、使えるようになったら鞭の届く所まで寄って唱える', genri: (id, d) => [
    g('j-toriru-1', [jo('round', 'eq', 4), jo('ju.kaisuu', 'eq', 0, id)], nokosu(mpOf(d, 10)), 3),
    g('j-toriru-2', [jo('round', 'ge', 5), jo('ju.kaisuu', 'eq', 0, id)], ju(id, 'foe', 'toru'), 3),
    g('j-toriru-3', [jo('round', 'ge', 5), jo('ju.kaisuu', 'eq', 0, id)], todoku(id), 2),
    g('j-toriru-4', [jo('round', 'ge', 2), jo('round', 'le', 5), jo('ju.kaisuu', 'eq', 0, id), jo('teki.taoseru', 'nai')], { k: 'gen' }, 0),
  ] },
  // 人は9回とも開戦前に唱えた。[帯電]4は傷4の分なので、行動権を1つ使うなら殴った方が大きい
  { id: 'reiji', na: ['励磁'], ids: ['excitation'], wake: '[帯電]を4付ける。行動権の要らない開戦前に唱えておき、次の感電の攻撃で弾けさせる', genri: (id) => [
    g('j-reiji-1', [jo('kaisen', 'aru')], ju(id, 'foe', 'toru'), 2),
    g('j-reiji-2', [tsuku('teki', '帯電')], ju(id, 'foe'), 0),
  ] },
  // 人の8回のうち7回が開戦前。開戦前も1ラウンドに数えるので、その時は2ラウンド目の終わりに消える(規則エンジンで確かめた)。付いている間は武器で殴る
  { id: 'chishio', na: ['血潮の暴風域'], ids: ['jr-tempest-veins'], wake: '3ラウンドの間、武器の攻撃が当たりやすく、重くなる。開戦前に掛け、消える前に殴り切る', genri: (id) => [
    g('j-chishio-1', [jo('kaisen', 'aru')], ju(id, 'me'), 2),
    g('j-chishio-2', [tsuku('me', '時化の血')], { k: 'bu', to: 'auto' }, 2),
  ] },
  // 1回殴るごとに2〜3.5増えるだけなので、行動権1つ分(8〜10)を取り返すのに3〜5ターンかかる。2ラウンド目までに掛けないと元が取れない。人は開戦前と1ラウンド目に掛けた
  { id: 'yaiba', na: ['執拗な刃', '鋭刃'], ids: ['relentless-edge', 'keen-edge'], au: (d) => /"type":"(weaponEnchant|itemEnchant)"[^{}]*"duration":"combat"/.test(JSON.stringify(d?.effect ?? [])) && !naka(d, 'targetHpFull'), wake: '戦いの終わりまで武器が強くなる。開戦前か初めのラウンドに掛けて、長く使う', genri: (id) => [
    g(`j-yaiba-${id}-1`, [jo('kaisen', 'aru')], ju(id), 2),
    g(`j-yaiba-${id}-2`, [jo('round', 'le', 2), jo('ju.kaisuu', 'eq', 0, id)], ju(id), 2),
    ...(id === 'relentless-edge' ? [g(`j-yaiba-${id}-3`, [jo('ju.kaisuu', 'ge', 1, id), jo('teki.zenkai', 'aru')], { k: 'nerau', to: 'foe' }, 2)] : []),
  ] },
  // MP5で、普通の攻撃より1回多く撃てる。人の姫島は、準備の後の3ラウンド目から毎ターン唱えて勝った。MP8 = 唱えた後に3残り、離れる呪文か備えの分になる
  { id: 'rensha', na: ['走射連弓'], ids: ['running-volley'], au: (d) => naka(d, '"volley"'), wake: '動きながら武器で2回撃つ。MPがある間は、普通に撃つ代わりにこれを唱える', genri: (id) => [
    g(`j-rensha-${id}-1`, [jo('me.mp', 'ge', 8), jo('me.yoyuu', 'ge', 2)], ju(id), 2),
  ] },

  // ---- 置いた物で戦う ----
  // 人の56回のうち28回が開戦前。3ラウンド続き、開戦前も1つに数えるので、開戦前に置いた物は2ラウンド目の終わりに消える。3ラウンド目から置き直す。7マス = 敵が歩いて殴れない距離で、そこに留まれる。70% = 戻る9が溢れない高さ
  { id: 'wakimizu', na: ['湧き水'], ids: ['wellspring'], au: (d) => /"type":"trigger"[^[]*"on":"turn-start","condition":"near-cell/.test(JSON.stringify(d?.effect ?? [])), wake: '水源の2マス以内でターンを始めると、HPとMPが戻る。敵が来ない所に置き、そこから戦う', genri: (id) => [
    g(`j-wakimizu-${id}-1`, [jo('kaisen', 'aru')], ju(id), 2),
    g(`j-wakimizu-${id}-2`, [tsukanai('me', '水源'), jo('teki.kyori', 'ge', 7), jo('me.mpr', 'le', 70)], ju(id), 2),
  ] },
  // 石柱が要る呪文を持つ人だけに付ける。MP5 = 石柱の3と、次に撃つ尖塔の2。石柱は壊されるまで残る。
  // 規則エンジンは、石柱が1つも無くても《貫く尖塔》を「唱えられる」と答えるので、まだ立てていない事は、唱えた回数で見る(石柱が残っているかを見る言葉は無い)
  { id: 'sekichuu', na: ['地の骨格'], ids: ['earth-s-framework'], wake: '石柱を敵の近くに立てておくと、そこから毎ターン安く撃てる。開戦前か、まだ立てていないうちに立てる', genri: (id, d, M) => { const p = motsu(M, (x) => x.anchor && (x.prerequisite ?? []).includes('地の骨格') || x.id === 'piercing-spire'); return p ? [
    g('j-sekichuu-1', [jo('kaisen', 'aru')], ju(id), 2),
    g('j-sekichuu-2', [jo('ju.kaisuu', 'eq', 0, id), jo('me.mp', 'ge', mpOf(d, 3) + mpOf(p, 2))], ju(id), 2),
  ] : []; } },
  // 2d4+2(平均7)がMP2。12人の攻撃呪文の中で、MPあたりの傷が一番大きい
  { id: 'sentou', na: ['貫く尖塔'], ids: ['piercing-spire'], wake: '石柱から4マス以内の敵を、少ないMPで撃てる。石柱が届く間は、これを主な攻撃にする', genri: (id) => [
    g('j-sentou-1', [], ju(id, 'foe', 'toru'), 2),
  ] },

  // ---- 味方を強くする、守る ----
  // [励鋒]は2ラウンド続き、1回の攻撃に平均5.5足す。武器で戦わない味方には働かないので、前で戦う人に掛ける
  { id: 'animo', na: ['アニモ'], ids: ['animo'], wake: '味方の武器の攻撃を2ラウンド強くする。前で殴る味方に、切れるたびに掛け直す', genri: (id) => [
    g('j-animo-1', [jo('mi.ushiro', 'nai'), tsukanai('mi', '励鋒')], ju(id, 'ally'), 2),
    g('j-animo-2', [jo('kaisen', 'aru'), jo('mi.ushiro', 'nai')], ju(id, 'ally'), 2),
  ] },
  // 装甲-2と命中+15%は、次の自分のターンまで、味方みんなの攻撃に効く。1人では元が取れない。MP8 = この呪文の4と、自分の攻撃の4
  { id: 'choushi', na: ['スコルダトゥーラ'], ids: ['am-pc-scordatura'], wake: '敵の装甲を下げ、みんなの攻撃を当たりやすくする。行動権を使わないので、味方がいる間は切らさず掛ける', genri: (id) => [
    g('j-choushi-1', [tsukanai('teki', '不調和'), jo('mikata.nin', 'ge', 1), jo('me.mp', 'ge', 8)], ju(id, 'foe'), 2),
  ] },
  // 自分への攻撃は10%当たりやすくなるので、HPが半分より多い時だけ。2ラウンド続くので、切れるたびに掛け直す
  { id: 'yuuga', na: ['誘蛾灯'], ids: ['moth-lantern'], wake: '敵に付けると、自分以外を狙う攻撃が外れやすくなる。味方が狙われそうで、自分に余裕がある間、敵に付けておく', genri: (id) => [
    g('j-yuuga-1', [jo('mi.abunai', 'ge', 10), tsukanai('teki', '誘蛾灯'), jo('me.hpr', 'ge', 50), jo('mikata.nin', 'ge', 1)], ju(id, 'foe'), 2),
  ] },
  // 自分と味方に障壁8ずつで16。3マス = 効果文の射程
  { id: 'tateheki', na: ['盾壁展開'], ids: ['shieldwall-deployment'], wake: '自分と近くの味方1人に、まとめて障壁を張る。味方が1人も届かない所で唱えると半分になる', genri: (id, d) => [
    g('j-tateheki-1', [jo('mi.abunai', 'ge', 20), jo('mi.shouheki', 'le', 0), jo('mi.kyori', 'le', masuOf(d, 3))], ju(id, 'ally', 'abunai'), 2),
    g('j-tateheki-2', [jo('mi.abunai', 'ge', 20), jo('me.mp', 'ge', mpOf(d, 6))], soba(masuOf(d, 3)), 2),
  ] },
  // 自動で張れるのは、HPが半分以下になる傷を受けた時に1回だけ。人の4回は、みなこの張り方だった。80% = 次の1発で半分になる高さ。
  // 障壁は次の自分のターンの始めに消えるので、開戦前に張るとMP6が無駄になる
  { id: 'shoutou', na: ['檣頭電光'], ids: ['jr-masthead-glow'], wake: 'HPが半分になった時に、行動権を使わずに障壁12が張れる。その時に払うMPを残しておく', genri: (id, d) => [
    g('j-shoutou-1', [jo('ju.kaisuu', 'eq', 0, id), jo('me.hpr', 'le', 80)], nokosu(mpOf(d, 6)), 2),
    g('j-shoutou-2', [jo('kaisen', 'aru')], ju(id, 'me'), 0),
  ] },
  // 2マス = 殴り合っている距離。装甲3は、1ラウンドに2発受ける人なら3ラウンドで18の傷を減らす。6マス = 敵が次のターンに歩いて殴れない距離(記録のAIは28回唱え、うち9回は開戦前だった。開戦前に掛けると、効くのは2ラウンド目まで)
  { id: 'gouikari', na: ['剛錨'], ids: ['hard-anchor'], wake: '3ラウンドの間、装甲が3上がる。殴り合っている間に掛け、敵が届かない所では掛けない', genri: (id, d) => [
    g('j-gouikari-1', [tsukanai('me', '錨'), jo('teki.kyori', 'le', 2), jo('me.mp', 'ge', mpOf(d, 4) + 2)], ju(id, 'me'), 2),
    g('j-gouikari-2', [jo('teki.kyori', 'ge', 6)], ju(id, 'me'), 0),
  ] },
];

/** 全部の決まり。12人の分の後ろに、辞書の残りの分をつなぐ */
export const JIKU = [...JUNI, ...JIKU_JISHO];

const nani = (v) => String(v ?? '').normalize('NFKC').replace(/[《》\s]/g, '');
/** その決まりが、その札に当たるか */
export const ataru = (q, d) => !!(d && (q.ids?.includes(d.id) || q.na?.some((x) => nani(x) === nani(d.name)) || q.au?.(d)));
/** その人が持つ呪文の札の並びから、軸になる呪文の決まりを出す: [{ jumon: 呪文の id, na: 呪文の名前, wake, genri: [原理…] }]。同じ原理は1回だけ */
export function jikuNoGenri(defs) {
  const all = [...new Map((defs ?? []).filter((d) => d && (d.id || d.name)).map((d) => [d.id ?? d.name, d])).values()], out = [], mita = new Set();
  for (const q of JIKU) { let n = 0; for (const d of all) { if (!ataru(q, d)) continue; const l = q.genri(d.id ?? d.name, d, { motsu: all, n: n++ }).filter((x) => !mita.has(x.id) && mita.add(x.id)); if (l.length) out.push({ jiku: q.id, jumon: d.id ?? d.name, na: d.name ?? d.id, wake: q.wake, genri: l }); } }
  return out;
}
