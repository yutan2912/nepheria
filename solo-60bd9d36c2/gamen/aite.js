// 相手の表。相手ごとに違う物は、全部ここの1件に書く。始める画面・部屋作り・進行役・結果は、この表だけを見て動く。
//
// 相手を足す手順
//   1. 公開版に入っている荷物(シナリオパック)の id を pack に書く。敵がいて、start.foes に敵の駒がある荷物なら使える。
//   2. 倒せば勝ちになる駒の鍵(荷物の characters の鍵)を boss に全部並べる。
//   3. 荷物にいる味方のNPCで、連れていくかを選ばせる者を allies に書く。いなければ空にする。
//   4. 組み込む.mjs を当て直す。相手が2件以上になると、始める画面に選ぶ欄が自分で出る。
//
//   kind    'kunren' は訓練場。書かなければ普通の対戦
//   id      記録に書く名前。公開した後は変えない(途中の対戦が開けなくなる)
//   pack    荷物の id
//   url     公開版に入っていない荷物を使う時の、荷物のJSONの在りか(サイトの根からの道)。書けば pack の代わりに読む
//   name    画面に出す名前
//   face    立ち絵の在りか(サイトの根からの道)。荷物に絵が無ければ null で、名前の1文字目が出る
//   boss    倒せば勝ちになる駒の鍵。複数ある時は、全部倒れたら勝ち
//   futatsuna 二つ名(『』は付けずに書く)。無ければ書かない
//   fuda    ホームの札の絵 [普段, 乗せた時]。4:5。この表から見た場所で書く。乗せた時の絵は無くてもよい
//   allies  連れていける、NPCの味方 [{ id: 荷物の鍵, name: 画面に出す名前, e, kao, fuda, npc }]。編成で選ばなかった者は荷物の写しから外れる。
//           fuda は、荷物の駒の代わりに使うキャラシの写し(../tsure/ のファイルの名。味方の札/tsure.mjs が作る)。npc は、頭脳に渡す NPC設定(役職など)。fuda が無ければ、荷物の駒のまま出る
//   yuka    盤の床 { e: ba/e/ の絵, sen: マスの線の色 #rrggbbaa }。絵は 盤の床/石を敷く.py で、盤の列と行に合わせて石1枚=1マスで作る。書かなければ荷物の床のまま
//   haikei  盤の外に敷く戦闘背景 { umi: 真なら動く海(ba/umi.js。盤が防波堤の突端になる), e: 動く海の用意ができるまでと、使えないPCで出す ba/e/ の絵, boke: 絵をぼかす量(px), kurasa: 絵を暗くする量(0〜1) }。絵は 盤の床/背景を焼く.mjs で、動く海から作る。書かなければ荷物の背景のまま
//   dex     敵の素早さ。敵が何人か居る時は、一番遅い敵の物。編集画面が、その人が敵より先に動くかを見て、合うサブコンセプトを見立てるのに使う(jiku-mitate.js)。荷物の DEX と同じ数にする(試す/genri/sabukon/mitate.mjs が比べる)
//   lines   荷物の写しの駒に足すコマンドの行。数値はあるのに判定の行が無い技能を、荷物の数値どおりに読ませるため
//   koudou  敵の行動権の数の決め方。戦う人数をこの数で割って切り上げる(tsuyosa.js の koudou)。2なら、1〜2人で1つ、3〜4人で2つ。書かなければ荷物のまま
//   masu    戦う人数(連れていくNPCの味方も数える)が1人増えるごとに、敵のMPと術式抵抗の上限に足す数 { MP, teikou, moto: 荷物の抵抗の上限 }(tsuyosa.js の masuNo)。書かなければ人数で変わらない
//   reset   戦闘の始めに戻す値(荷物の composition.startReset に重ねる)
//   levels  難易度の表 [{ id, name, foe: { 荷物の鍵: { HP, MP } }, hp, rate }]。先頭が普段の難易度。foe は荷物の札の最大値を書き換える(装備で増える分は別に乗る)。
//           foe の HP は1人で戦う時の元の体力。戦う時の体力は tsuyosa.js の表の人数ごとの係数と、難易度(hp。数か、人数ごとの表。書かなければ1)を掛けて決まる。
//           rate は報酬の倍率(書かなければ1)。2件以上になると、始める画面に選ぶ欄が出る。書かなければ荷物のまま
//           kagi は先に勝つ難易度の id。その難易度に1度勝つまで挑めない(招かれて一緒に戦う人も、自分が勝つまで入れない)。書かなければ初めから挑める
//           spell はその難易度に初めて勝ったキャラがもらえる呪文 { id: 辞書の札のid, name: 名前, en: 英名, grade: 等級, school: 系統 }。英名から後は、もらう時のスクロールの見た目に使う。勝った時に、本人の魔導書へ自動で入る(uketori.js)
//           tasu はその難易度の敵だけが持つ物 { 荷物の鍵: { items: [固有技能やパッシブ], spells: [辞書の札のid] } }。荷物の写しにだけ足す(中身は juris-hard.js)
//   reward  勝った時に受け取れるギル { base: 味方と一緒に勝った時, alone: 一人で勝った時 }。書かなければ報酬は無い。週の上限は houshuu.js
import jurisHard from './juris-hard.js';

export default [
  {
    id: 'juris', pack: 'juris-duel', futatsuna: '嵐芯', name: 'ジューリス', face: null, fuda: ['./e/juris-fuda.webp', './e/juris-fuda2.webp'],
    boss: ['juris'],
    allies: [{ id: 'kain', name: 'カイン', e: 'kain.webp', kao: [.615, .31, .52], fuda: 'kain.xml', npc: { yaku: 'enchanter' } }],   // e は ba/e/ の絵、kao は顔の場所 [左右, 上下, 頭の高さ]。構成は、持ち主のマイキャラクターのカイン(12/29 持ち主「そっちもマイキャラのカインにして。」)
    koma: { juris: 'koma-juris.webp', kain: 'kain.webp' },   // 盤の駒に付ける絵。荷物の駒には絵が入っていない
    haikei: { umi: true, e: 'haikei-umi.webp', boke: 0, kurasa: 0 },
    yuka: { e: 'yuka-hatoba.webp', sen: '#05070c73' },       // 28×28マス。原稿の「四角い石を敷き詰めた広場」
    dex: 14,
    lines: { juris: ['CCB<={投擲} 【投擲】'] },
    koudou: 2,
    masu: { MP: 4, teikou: 3, moto: 10 },
    reset: { resist: 0 },
    reward: { base: 50000, alone: 75000 },
    // 札の値を書く。装備でHP+4、MP+9 が乗るので、元の体力は16、魔力は14。荷物のまま(体力80・魔力24)はPC数人で戦う強さ。難易度では体力だけを変え、魔力と抵抗の上限は人数で変える(masu)。Hard の2人組は、行動が1ラウンド1回で易しすぎたので、体力の係数を大きくしてある。
    // 戦う時の体力(tsuyosa.js の式。Normal・Hard の順): 一人 40・40、PC2人 59・77、PC3人 104・120、PC4人 112・129。カインも一緒の時は、一人 36・47、PC2人 56・84、PC3人 96・130。Hardは技が増えて強いので、体力の係数は人数ごとに変えてある(測りは 資料/測り_20261227/Hard/読んで.md)。
    // 頭脳どうしの模擬戦で、Normal は6割ほど、Hard は3〜4割ほど勝てて、どれも10〜20ラウンドほどで終わる数にした(カインがいる組は、何度でも起こせるので Normal ではほとんど勝つ)。
    levels: [
      { id: 'futsu', name: 'Normal', hp: 2.5, foe: { juris: { HP: 12, MP: 5 } } },
      { id: 'kounan', name: 'Hard', tasu: { juris: jurisHard }, kagi: 'futsu', hp: { pc: { 1: 2.5, 2: 5, 3: 2.875, 4: 2.875 }, tsure: { 1: 3.25, 2: 3.75, 3: 3.375 } }, rate: 2, spell: { id: 'surimasu', name: 'スーリマス', en: 'Brine Current', grade: 5, school: '元素' }, foe: { juris: { HP: 12, MP: 5 } } },
    ],
  },
  // 勝ち負けの無い練習の部屋。荷物は kunren/nimotsu.js が作る
  { id: 'kunren', kind: 'kunren', name: '訓練場', face: null, fuda: ['./e/kunren-fuda.webp'], pack: null, boss: [], allies: [], yuka: { e: 'yuka-kunren.webp', sen: '#05070c73' }, haikei: { umi: true, e: 'haikei-umi.webp', boke: 0, kurasa: 0 } },
];
