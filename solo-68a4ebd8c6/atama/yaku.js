// 味方に出したPCの「役職」。キャラシの欄(NPC設定)と、頭脳の計画(keikaku.js)が、どちらもこの一覧を見る。
// 名前は LoL のクラス分けに合わせた。na はキャラシに書く名前(シートにはこの名前のまま入る)、toki は欄の下に出す説明。
export const YAKU = [
  { id: 'vanguard', na: 'ヴァンガード', kumi: 'タンク', toki: '先頭に立って敵に張りつき、動きを止める' },
  { id: 'warden', na: 'ウォーデン', kumi: 'タンク', toki: '味方と敵の間に立ち、味方を守る' },
  { id: 'juggernaut', na: 'ジャガーノート', kumi: 'ファイター', toki: '敵に張りついて殴り続ける。ほとんど下がらない' },
  { id: 'diver', na: 'ダイバー', kumi: 'ファイター', toki: '後ろにいる敵や弱った敵へ飛び込んで殴る' },
  { id: 'skirmisher', na: 'スカーミッシャー', kumi: 'スレイヤー', toki: '殴っては離れ、受ける傷を減らして戦い続ける' },
  { id: 'assassin', na: 'アサシン', kumi: 'スレイヤー', toki: '強い手を溜めておき、一気に倒し切る' },
  { id: 'burst', na: 'バーストメイジ', kumi: 'メイジ', toki: '呪文を重ねて、短い間に大きく削る' },
  { id: 'battlemage', na: 'バトルメイジ', kumi: 'メイジ', toki: '呪文の届く距離を保ち、長く撃ち続ける' },
  { id: 'artillery', na: 'アーティラリー', kumi: 'メイジ', toki: '一番遠くから撃ち、敵を近づけない' },
  { id: 'marksman', na: 'マークスマン', kumi: 'マークスマン', toki: '飛び道具で毎ターン撃ち、敵から離れる' },
  { id: 'enchanter', na: 'エンチャンター', kumi: 'サポート', toki: '後ろから味方を治し、障壁や強化を配る' },
  { id: 'catcher', na: 'キャッチャー', kumi: 'サポート', toki: '敵の足を止め、手を封じる' },
];
/** 立ち位置。書かなければ役職のとおり */
export const ICHI = [{ id: 'mae', na: '敵に張りつく' }, { id: 'naka', na: '届く距離を保つ' }, { id: 'ushiro', na: '味方の後ろにいる' }];
/** 守る相手。書かなければ役職のとおり。ここに無い字は、守るPCの名前と読む */
export const MAMORU = [{ id: 'abunai', na: '一番危ない味方' }, { id: 'ushiro', na: '後ろにいる味方' }, { id: 'nashi', na: '守らない' }];
const sagasu = (l, v) => { const t = String(v ?? '').normalize('NFKC').trim(); return t ? l.find((x) => x.id === t || x.na.normalize('NFKC') === t) ?? null : null; };
export const yakuOf = (v) => sagasu(YAKU, v), ichiOf = (v) => sagasu(ICHI, v), mamoruOf = (v) => sagasu(MAMORU, v);
