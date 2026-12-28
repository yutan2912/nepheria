// 味方に出したPCの「役職」。キャラシの欄(NPC設定)と、頭脳の計画(keikaku.js)と、役職の決まり(yaku-genri-*.js)が、どれもこの一覧を見る。
// 名前は LoL のクラス分けと、遊ぶ人の呼び名に合わせた。バッテリー・デバッファー・ブラッドメイジ・リフレクトタンクは、ネフェリアの戦い方に合わせて足した。
// na はキャラシに書く名前(シートにはこの名前のまま入るので、後から変えない)、toki は欄の下に出す説明。moto は、まだ決まりを書いていない所が借りる、一番近い役職。
export const YAKU = [
  { id: 'vanguard', na: 'ヴァンガード', kumi: 'タンク', toki: '真っ先に突っ込み、敵の動きを止める' },
  { id: 'warden', na: 'ウォーデン', kumi: 'タンク', toki: '後ろの味方の前に立ち、寄ってくる敵を止める' },
  { id: 'draintank', na: 'ドレインタンク', kumi: 'タンク', moto: 'juggernaut', toki: '傷を受けながら治し続けて、倒れずに前に残る' },
  { id: 'reflect', na: 'リフレクトタンク', kumi: 'タンク', moto: 'warden', toki: '攻撃をわざと引き受けて、反撃で削る' },
  { id: 'juggernaut', na: 'ジャガーノート', kumi: 'ファイター', toki: '敵に張りついて殴り続ける。ほとんど下がらない' },
  { id: 'bruiser', na: 'ブルーザー', kumi: 'ファイター', moto: 'juggernaut', toki: '殴り合いながら、傷が増えたら治して立て直す' },
  { id: 'diver', na: 'ダイバー', kumi: 'ファイター', toki: '後ろにいる敵や弱った敵へ飛び込んで殴る' },
  { id: 'duelist', na: 'デュエリスト', kumi: 'ファイター', moto: 'diver', toki: '1人の敵に決めて、倒すまで離れない' },
  { id: 'hybrid', na: 'ハイブリッド', kumi: 'ファイター', moto: 'skirmisher', toki: '近くでは殴り、離れたら呪文や弓で撃つ' },
  { id: 'skirmisher', na: 'スカーミッシャー', kumi: 'スレイヤー', toki: '殴っては離れ、受ける傷を減らして戦い続ける' },
  { id: 'assassin', na: 'アサシン', kumi: 'スレイヤー', toki: '強い手を溜めておき、一気に倒し切る' },
  { id: 'executioner', na: 'エグゼキューター', kumi: 'スレイヤー', moto: 'assassin', toki: '弱った敵を選び、とどめを刺して回る' },
  { id: 'burst', na: 'バーストメイジ', kumi: 'メイジ', toki: '呪文を重ねて、短い間に大きく削る' },
  { id: 'battlemage', na: 'バトルメイジ', kumi: 'メイジ', toki: '呪文の届く距離を保ち、長く撃ち続ける' },
  { id: 'bloodmage', na: 'ブラッドメイジ', kumi: 'メイジ', moto: 'battlemage', toki: 'HPを払って強い呪文を撃ち、減った分を取り返す' },
  { id: 'control', na: 'コントロールメイジ', kumi: 'メイジ', moto: 'battlemage', toki: '範囲の呪文や置いた物で、敵の動ける所を狭める' },
  { id: 'poke', na: 'ポークメイジ', kumi: 'メイジ', moto: 'artillery', toki: '安い呪文を遠くから当て続けて、じわじわ削る' },
  { id: 'artillery', na: 'アーティラリー', kumi: 'メイジ', toki: '一番遠くから大きく撃ち、敵を近づけない' },
  { id: 'summoner', na: 'サモナー', kumi: 'メイジ', moto: 'artillery', toki: '呼び出した物に戦わせ、自分は離れている' },
  { id: 'marksman', na: 'マークスマン', kumi: 'マークスマン', toki: '飛び道具で毎ターン撃ち、敵から離れる' },
  { id: 'hypercarry', na: 'ハイパーキャリー', kumi: 'マークスマン', moto: 'marksman', toki: '初めは強化を重ね、後のラウンドで一気に稼ぐ' },
  { id: 'sniper', na: 'スナイパー', kumi: 'マークスマン', moto: 'marksman', toki: '一番遠くから、重い1発を撃つ' },
  { id: 'kiter', na: 'カイター', kumi: 'マークスマン', moto: 'marksman', toki: '撃っては走り、敵を寄せつけない' },
  { id: 'enchanter', na: 'エンチャンター', kumi: 'サポート', toki: '味方を治し、障壁で守り、強化を配る' },
  { id: 'battery', na: 'バッテリー', kumi: 'サポート', moto: 'enchanter', toki: '味方のMPと術式抵抗を戻し、呪文を撃たせ続ける' },
  { id: 'catcher', na: 'キャッチャー', kumi: 'サポート', toki: '敵を引き寄せ、足を止める' },
  { id: 'peeler', na: 'ピーラー', kumi: 'サポート', moto: 'catcher', toki: '味方に寄ってきた敵を引きはがす' },
  { id: 'debuffer', na: 'デバッファー', kumi: 'サポート', moto: 'catcher', toki: '敵を弱らせて、味方の傷を通りやすくする' },
];
/** 立ち位置。書かなければ役職のとおり */
export const ICHI = [{ id: 'mae', na: '敵に張りつく' }, { id: 'naka', na: '届く距離を保つ' }, { id: 'ushiro', na: '味方の後ろにいる' }];
/** 守る相手。書かなければ役職のとおり。ここに無い字は、守るPCの名前と読む */
export const MAMORU = [{ id: 'abunai', na: '一番危ない味方' }, { id: 'ushiro', na: '後ろにいる味方' }, { id: 'nashi', na: '守らない' }];
const sagasu = (l, v) => { const t = String(v ?? '').normalize('NFKC').trim(); return t ? l.find((x) => x.id === t || x.na.normalize('NFKC') === t) ?? null : null; };
export const yakuOf = (v) => sagasu(YAKU, v), ichiOf = (v) => sagasu(ICHI, v), mamoruOf = (v) => sagasu(MAMORU, v);
