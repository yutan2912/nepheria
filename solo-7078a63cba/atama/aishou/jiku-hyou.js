import { KUMI, SHIKOMI, MIKATA, HATARAKI, motte, xNo, mitasu, jougen } from './kumi-hyou.js';
import { SHIKI, jikuNo } from './jiku-shiki.js'; import { heikin } from './shiki.js';
export { SHIKI, jikuNo };
export const JIKU = [
  { id: 'jishou', na: '自傷軸', nani: '自分のHPを払って、払った分だけ攻撃や回復を強くする', tachi: 'naka', kaku: ['surging-veins', 'execution-by-blood-seal', 'pomegranate-shell'], mada: ['血槍', '裁線', '三面六臂'] },
  { id: 'shukketsu', na: '出血軸', nani: '敵に出血を付けて、敵が動くたびに傷を開かせる。付けた出血を、強い攻撃の元にも使う', tachi: 'naka', kaku: ['chalice-of-usurpation', 'dripping-edge'], mada: ['クローズ・シェイブ', '荊鞭'] },
  { id: 'taiden', na: '帯電軸', nani: '敵に帯電をためて、感電の攻撃でまとめて爆ぜさせる。足元に作る潮溜まりも、ここに入れる', tachi: 'naka', kaku: ['jr-juodas-debesis', 'jr-single-glint', 'tidecall-earring', 'jr-stilis'], mada: ['放電', '落雷', '初雷'] },
  { id: 'nenshou', na: '燃焼軸', nani: '敵を燃やして、消える前に重ねて焼き続ける', tachi: 'naka', kaku: ['brule'], mada: ['焼尽', '深烙', '残燼'] },
  { id: 'souen', na: '操炎軸', nani: '炎の攻撃呪文を撃つ', tachi: 'naka', kaku: ['wildfire-throng'], mada: ['溶炎の斧', '災禍の連鎖'], tada: '炎の呪文どうしを強くし合う物が、今は射程を伸ばす品1つしかない。専用の決まりはほとんど作れないので、燃焼軸と一緒に選ぶ形になる' },
  { id: 'buki', na: '武器強化軸', nani: '武器や手足の攻撃に、付与や励鋒を乗せて強くする。自分の分も、味方の分も', tachi: 'mae', kaku: ['running-volley', 'am-pc-marcato', 'jr-tempest-veins', 'kokuin:簡易接触起動刻印:閃結', 'clavo', 'animo', 'body-warp-of-gorgoroth', 'yg-gilded-fury', 'am-pc-scordatura'], mada: ['ドゥブレ', '進軍の角笛'] },
  { id: 'sogeki', na: '狙撃軸', nani: '遠くに立って、離れているほど強くなる攻撃を撃つ', tachi: 'ushiro', kaku: ['eternal-sniper', 'marked-feather', 'frame-of-the-void'], mada: [] },
  { id: 'kousei', na: '構成体軸', nani: '石柱や召喚物を置いて、それを使って戦う', tachi: 'naka', kaku: ['piercing-spire', 'body-double'], mada: ['共鳴杭'], tada: '召喚の呪文は、今のアプリでは唱えても何も出ない' },
  { id: 'kaihi', na: '回避軸', nani: '敵の攻撃を避けるか不発にして、避けた後の反撃につなげる', tachi: 'naka', kaku: ['oroshi', 'hair-s-breadth', 'yg-flash'], mada: ['裏拍', 'ラーラ=ミラ・ステップ'] },
  { id: 'mamori', na: '守り軸', nani: '結界、障壁、引き受け、敵の狙いを絞る呪文で、自分と味方の受ける傷を減らす', tachi: 'mae', kaku: ['elder-sign', 'solo-act', 'moth-lantern', 'shieldwall-deployment', 'heliotrope', 'requital'], mada: ['崩璧', '残照'] },
  { id: 'hokyuu', na: '補給軸', nani: '味方のMP、術式抵抗、HPを戻して、味方にもう1枚唱えさせる', tachi: 'ushiro', kaku: ['wellspring', 'brew-space-mead', 'yg-coinfall', 'am-pc-ripresa'], mada: ['活力共有', '集団の完備'] },
  { id: 'debafu', na: 'デバフ軸', nani: '敵の目を塞ぐ、引き寄せる、止める、鈍らせる、装甲を下げる', tachi: 'naka', kaku: ['mists-of-rlyeh', 'yg-grappling-tow', 'reel-in', 'suppression-net'], mada: ['水鎖', '奪声'] },
  { id: 'sousai', na: '相殺軸', nani: '敵の呪文を消す', tachi: 'naka', kaku: ['spell-piercer', 'cloud-memory'], mada: ['対抗呪文', 'ストリカ・スポル と 朱校一閃'] },
  { id: 'zokushou', na: '続唱軸', nani: '1枚唱えると、続けてもう1枚が安く出る形で撃つ', tachi: 'ushiro', kaku: ['puppeteers-cue'], mada: ['三重雷鳴', '雷連の極致', '終焉への連環'], tada: '続唱の呪文は、今はだれも持っていない。辞書には40枚ある' },
];
export const KAKU = [
  { id: 'surging-veins', na: '逆巻く血潮', jiku: 'jishou', tachi: 'naka', genri: 'sakamaku',
    hakobi: '先にHPを払う物を使い(《ツァラヴ》、足りなければ《裂紋》か《シュグタ》)、払った合計が4から8になってから撃つ。次のターンもMPと術式抵抗が残るように、《ツァラヴ》を必ず入れて回す。敵まで6マスから8マスに立つ。'},
  { id: 'execution-by-blood-seal', na: '緋色の断頭', jiku: 'jishou', tachi: 'naka', genri: 'dantou',
    hakobi: '1ターン目から毎ターンHPを2から4ずつ払い、5ターン目の終わりまでに合計10を払い切る。6ターン目に、5払ってすぐ撃つ。撃った後は《逆巻く血潮》へ戻る。行動権が2つあるターンは《断頭》を先に撃つと、払った5が《逆巻く血潮》にも乗る。'},
  { id: 'pomegranate-shell', na: '柘榴の殻', jiku: 'jishou', tachi: 'mae', genri: 'zakuro', tate: true,
    hakobi: '敵の隣に立って、わざと狙わせる。狙われたらHPを3払って障壁9で受け、敵に出血を3付ける。自分のターンは、行動権の要らない《ツァラヴ》と《裂紋》で立て直す。《時を追い越す脈拍》が使えるターンだけ、受けと攻めの両方をやる。'},
  { id: 'chalice-of-usurpation', na: '簒奪の杯', jiku: 'shukketsu', tachi: 'naka', genri: 'sandatsu',
    hakobi: '《裂紋》で出血を3付けて、同じターンに撃つ。HPが減っている時は《逆巻く血潮》よりこちらを選ぶ。'},
  { id: 'dripping-edge', na: '蝕刃の雫', jiku: 'shukketsu', tachi: 'naka', genri: 'sakizuke',
    hakobi: '敵がこのラウンドにまだ動いていない時に、《裂紋》と《蝕刃の雫》で出血を7まで重ねる。敵が動くか攻撃するたびに傷が開く。敵が先に動いた後のターンは、ほかの攻撃に回す。'},
  { id: 'jr-juodas-debesis', na: 'ユオダス・デベシス', jiku: 'taiden', tachi: 'naka', genri: 'yuodasu',
    hakobi: '開戦前と、MPの要らないターンに《励磁》か《一滴の宣戦》で帯電を2以上付けておき、次のターンに撃つ。撃った後は《シュヴィトゥリース》か《シュティリス》で戻す。5ラウンド目からは、MPが12あれば《スーリマス》を先に撃つ。'},
  { id: 'jr-single-glint', na: '一片の閃き', jiku: 'taiden', tachi: 'naka', genri: 'hitohira',
    hakobi: '帯電の付いた敵に撃つ。MPが9あれば、続けてもう1回を行動権なしで撃てる(2回目はMPが1多く要る)。敵が2人いる時は、2回目を帯電の付いた別の敵へ撃つ。'},
  { id: 'tidecall-earring', na: '潮鳴りの耳飾り', jiku: 'taiden', tachi: 'naka', genri: 'shionari',
    hakobi: '帯電の付いた敵から6マス以内に入ってから、術式抵抗を戻す呪文を唱える。戻すたびに感電が鳴る。'},
  { id: 'jr-stilis', na: 'シュティリス', jiku: 'taiden', tachi: 'mae', genri: 'mizu',
    hakobi: '足元が潮溜まりなら、MPを12、術式抵抗を5戻す(水が無ければ抵抗は3)。《潮蹴りの脚絆》を着けていれば、歩くだけで足元が水になる。着けていなければ、水のために呪文を使わず、そのまま唱える。'},
  { id: 'brule', na: 'ブリュレ', jiku: 'nenshou', tachi: 'naka', genri: 'buryure',
    hakobi: '1回目を撃ったら、燃焼が残っている次のターンにもう1回撃って重ねる。1回だけでは代金の方が大きいので、2ターン続けて撃てる時に始める。ほかの行動権の要る攻撃が届かないターンに使う。'},
  { id: 'wildfire-throng', na: '群れの焼き討ち', jiku: 'souen', tachi: 'naka', genri: 'yakiuchi', hakobi: '敵が2人以上、範囲に入る時に撃つ。敵が1人の時は、《打灰》か支えの呪文に回す。'},
  { id: 'running-volley', na: '走射連弓', jiku: 'buki', tachi: 'naka', genri: 'renkyuu', awanai: ['jr-tempest-veins'],
    hakobi: '開戦前に弓へ付与を1つ付ける。自分のターンは、励鋒を自分に付けてから撃つ。撃った後に歩いて離れる。MPが5を切ったら《活力回復》で戻す。'},
  { id: 'am-pc-marcato', na: 'マルカート', jiku: 'buki', tachi: 'mae', genri: 'marukaato',
    hakobi: '敵の隣に入って、唱えてからすぐ一番強い近接で殴る。'},
  { id: 'jr-tempest-veins', na: '血潮の暴風域', jiku: 'buki', tachi: 'mae', genri: 'boufuu',
    hakobi: '開戦前に唱える。3ラウンドで切れるので、次は敵に届かないターンに唱え直す。切れるまでは毎ターン殴る。'},
  { id: 'kokuin:簡易接触起動刻印:閃結', na: '刻印の閃結', jiku: 'buki', tachi: 'mae', genri: 'senketsu',
    hakobi: '近接を1回当てて行動権をもう1つもらい、その行動権で《活力回復》か《ユミドール》を唱える。殴りながらMPと術式抵抗が戻る。'},
  { id: 'clavo', na: 'クラボ', jiku: 'buki', tachi: 'mae', genri: 'kurabo',
    hakobi: '武器を当てて楔標を付け、次のターンに撃つ。近接が届くターンは殴る方を選ぶ。'},
  { id: 'animo', na: 'アニモ', jiku: 'buki', tachi: 'naka', genri: 'animo',
    hakobi: 'まだ励鋒の無い、武器で戦う味方へ8マス以内から渡す。このラウンドにまだ動いていない味方が一番良い(2ラウンド分働く)。武器の味方がみんな励鋒を持っている時は、これから殴る味方に重ねると、励鋒が大きな一撃に変わる。'},
  { id: 'body-warp-of-gorgoroth', na: 'ゴルゴロスのボディ・ワープ', jiku: 'buki', tachi: 'ushiro', genri: 'wappu',
    hakobi: '近い武器や手足で毎ターン殴る味方へ、3マス以内から渡す。3ラウンド目の終わりで切れるので、切れたら渡し直す。'},
  { id: 'yg-gilded-fury', na: '金色夜叉', jiku: 'buki', tachi: 'ushiro', genri: 'yasha', hakobi: '1ターンに何本も撃つ味方の武器へ、6マス以内から付ける。3ラウンドで切れる。'},
  { id: 'am-pc-scordatura', na: 'スコルダトゥーラ', jiku: 'buki', tachi: 'naka', genri: 'sukoruda',
    hakobi: '武器で殴る味方が3人、これから動く時に、敵へ付ける。'},
  { id: 'eternal-sniper', na: '久遠の狙撃手', jiku: 'sogeki', tachi: 'ushiro', genri: 'kuon',
    hakobi: '1ターン目に必ず唱える(行動権は要らず、戦いの間ずっと残る)。敵から8マス以上離れて、敵1人を狙う呪文を撃つ。寄られたら《瞬踏》で離れてから撃つ。'},
  { id: 'marked-feather', na: '白羽の矢', jiku: 'sogeki', tachi: 'ushiro', genri: 'shiraha', hakobi: '一番遠い所から2マス以内の距離に立って撃つ。敵が動けない時や、ほかの味方へ向かっている時は、《向かい風の矢》で敵を押してから、次のターンに撃つ。'},
  { id: 'frame-of-the-void', na: '虚空の窓枠', jiku: 'sogeki', tachi: 'ushiro', genri: 'mado', hakobi: '敵が15マスから17マス離れていて、2ターン歩いても撃てない時に窓を開け、次のターンに窓から大きい呪文を撃つ。'},
  { id: 'piercing-spire', na: '貫く尖塔', jiku: 'kousei', tachi: 'naka', genri: 'sekichuu',
    hakobi: '石柱が1つも無ければ《地の骨格》で敵の4マス以内に立て、次のターンから《貫く尖塔》を撃つ。石柱を使い切る時は《ブレシュ》。'},
  { id: 'body-double', na: '影武者', jiku: 'kousei', tachi: 'ushiro', genri: 'kage', hakobi: '敵の5マス以内に置いて、そこから呪文を撃つ。自分は後ろに居たまま、近い呪文も届くようになる。3ラウンドで消える。'},
  { id: 'oroshi', na: '颪', jiku: 'kaihi', tachi: 'naka', genri: 'oroshi', hakobi: '敵より後に動く人だけ。敵のターンに回避か《肩透かし》で避けて、同じラウンドの自分のターンに撃つ。行動権が要らないので、ほかの攻撃と同じターンに撃てる。'},
  { id: 'hair-s-breadth', na: '紙一重', jiku: 'kaihi', tachi: 'naka', genri: 'kamihitoe', hakobi: '開戦前か、敵の攻撃が届かないターンに唱える。3ラウンドの間、呪文で狙われた時も避けられるようになる。唱えるのに行動権を使うので、避けられるのは次のラウンドから。'},
  { id: 'yg-flash', na: '不在証明', jiku: 'kaihi', tachi: 'naka', genri: 'fuzai', hakobi: '近接か射撃で狙われて、受けると6点以上減る時に使い、3マス離れる。'},
  { id: 'shieldwall-deployment', na: '盾壁展開', jiku: 'mamori', tachi: 'mae', genri: 'tateheki', hakobi: '盾を着けた人だけ。障壁は使われるまで残るので、敵に届かないターンのうちに張っておく。相手は、次に殴られそうで、まだ障壁の無い3マス以内の味方にする。みんなに障壁があるターンは盾で殴る。'},
  { id: 'elder-sign', na: '旧き印', jiku: 'mamori', tachi: 'ushiro', genri: 'kekkai', hakobi: '敵が動く前に、前の味方がみんな入る所へ敷く。3ラウンド続くので、味方は敷いた所から離れずに戦う。'},
  { id: 'solo-act', na: '一人舞台', jiku: 'mamori', tachi: 'ushiro', genri: 'butai', hakobi: '敵のMPが10以下のターンに、装甲と障壁のある硬い味方を選んで唱える。敵は次のラウンドの終わりまで、その味方と自分しか狙えない。'},
  { id: 'heliotrope', na: 'ヘリオトロープ', jiku: 'mamori', tachi: 'mae', genri: 'heriotoroopu', hakobi: '味方の2マス以内に立ち、その1発で味方が倒れる時だけ、代わりに受ける。'},
  { id: 'requital', na: '返礼', jiku: 'mamori', tachi: 'naka', genri: 'henrei', hakobi: '敵の残りHPが少ない時か、同じ敵のターンに2回以上殴られそうな味方が居る時に付ける。次の自分のターンの始めまで続くので、敵のターンを必ず1回通る。'},
  { id: 'moth-lantern', na: '誘蛾灯', jiku: 'mamori', tachi: 'mae', genri: 'yuuga', hakobi: '敵のMPが10以下のターンに、敵へ付ける。付いた敵は、自分以外を狙うと当たりにくくなる(-15%)。次のラウンドの終わりまで続くので、付いている間は唱え直さない。'},
  { id: 'brew-space-mead', na: '宇宙の蜜酒', jiku: 'hokyuu', tachi: 'ushiro', genri: 'mitsushu', hakobi: '術式抵抗が上限に着いた味方か、MPが5より少ない攻めの味方へ、その人が動く前に3マス以内から渡す。渡された人は、次の1枚を術式抵抗なしで唱えられる。'},
  { id: 'yg-coinfall', na: '金貨の雨', jiku: 'hokyuu', tachi: 'naka', genri: 'kinka', hakobi: '術式抵抗が上限で、もう唱えられない呪文の味方へ渡す。居なければ、次に狙われる味方へ、障壁として渡す。'},
  { id: 'wellspring', na: '湧き水', jiku: 'hokyuu', tachi: 'naka', genri: 'wakimizu', hakobi: '動き終わってから、立っている所のそばに置く。次の自分のターンの始めまで、2マス以内から動かない。'},
  { id: 'am-pc-ripresa', na: 'リプリーザ', jiku: 'hokyuu', tachi: 'naka', genri: 'ripurii', hakobi: '自分から6マス以内に、HPの減った人が自分を入れて3人以上いるターンに唱える。'},
  { id: 'mists-of-rlyeh', na: 'ルルイエの霧', jiku: 'debafu', tachi: 'naka', genri: 'kiri', hakobi: '敵が動く前、味方がだいたい動き終わった頃に、敵と味方が自分の3マス以内に入る所で唱える。味方は隠れたまま、敵から離れて終える。'},
  { id: 'yg-grappling-tow', na: '曳航の鉤縄', jiku: 'debafu', tachi: 'naka', genri: 'hikiyose', hakobi: '前の味方が2人以上届かない時に、敵を3マス引き寄せる。その後で自分も隣へ入る。'},
  { id: 'reel-in', na: '手繰り寄せ', jiku: 'debafu', tachi: 'mae', genri: 'taguru', hakobi: '敵の3マス以内に立つ。敵が後ろの味方へ歩き出した時に、割り込んで止めて引き寄せる。行動権は要らない。'},
  { id: 'suppression-net', na: '制圧網', jiku: 'debafu', tachi: 'mae', genri: 'seiatsu', hakobi: '敵に拘束が付いておらず、味方がみんな敵の手の届かない所まで離れられる時に撃つ。拘束が付いているターンは殴る(避けられない)。'},
  { id: 'spell-piercer', na: '呪文貫き', jiku: 'sousai', tachi: 'naka', genri: 'tsuranuki', hakobi: '敵の6MP以下の呪文のうち、払った後のMPが4より少なくなる物を消す。'},
  { id: 'cloud-memory', na: '記憶を鈍らせる', jiku: 'sousai', tachi: 'ushiro', genri: 'nibura', hakobi: '味方が倒れそうな通常攻撃か、4MP以下の呪文を消す。代わりに覚えている呪文を2枚捨てるので、1つの戦いに1回か2回まで。'},
  { id: 'puppeteers-cue', na: '傀儡廻し', jiku: 'zokushou', tachi: 'ushiro', genri: 'kugutsu', hakobi: '味方の持っている4MP以下の強い呪文を、味方の代わりに自分のターンに撃つ。HPや術式抵抗の代金は自分が払い、MPは味方が払う。'},
];
export const kakuNo = (id) => KAKU.find((k) => k.id === id) ?? null;
const kwN = (d, t) => (d?.keywords ?? []).map((k) => String(k?.name ?? k)).find((k) => k.startsWith(t)), ko = (s) => Number(/\((\d+)/.exec(s ?? '')?.[1] ?? 1);
const hindo = (t) => { if (!t) return 1; if (t.t === 'act') return t.shina ? 0.12 : 1; if (t.t !== 'cast') return 1; const d = t.d; if (kwN(d, '消尽')) return 0.125; let h = 1; const c = kwN(d, 'クールダウン'); if (c) h /= 1 + ko(c); if (kwN(d, '凝集')) h *= 0.5; const l = /1戦闘に(\d+)回|戦闘ごとに(\d+)回/.exec(d.effectText ?? ''); if (l) h = Math.min(h, Number(l[1] ?? l[2]) / 8); return h; };
const mpModori = (t) => (t ? Math.max(0, ...t.T.filter((z) => z.nani === 'mp' && z.dare === 'jibun' && !z.toki).map((z) => Number(z.ryou) || 0)) : 0);
const omosa = (...l) => { const m = l.reduce((t, q) => t + (q?.mp ?? 0) - mpModori(q), 0); return m <= 6 ? 1 : 6 / m; };
const HINNA = { 共振の冠: /共振の冠/, 潮鳴りの耳飾り: /潮鳴り/, 刻印の閃結: /閃結|刻印/, 虚空の窓枠: /窓枠/ };
export function temochi(s, A, { hin = [], kokuin = [], hayai = false, tank = false } = {}) { const mikomi = (w) => heikin(w.damageDice) * Math.min(95, Number(A.skills?.[w.skill]) || 0) / 100, kin = A.weapons.filter((w) => w.kind === 'melee'), ichi = Math.max(0.1, ...kin.map(mikomi)); return { buki: Object.fromEntries(kin.map((w) => [w.name, mikomi(w) / ichi])), te: motte(s, A), mp: jougen(A, 'mp.max'), hp: jougen(A, 'hp.max'), hin, kokuin, hayai, tank, x: xNo(s, A, null) }; }
export function mitate(H) {
  const out = new Map(), L = H.te, X = H.x ?? {}, base = { ...xNo(null), aruki: X.aruki ?? 3, haraiT: 0, harai: 99, round: 99, hpaki: 6, mpaki: 8, mp: H.mp * 0.7, hp: H.hp * 0.75, teikou: 5, yochi: 5, kyori: 6, teki: {}, jibun: {}, ken: 1, hayai: !!H.hayai, hayaGen: !!X.hayaGen, kinsetsu2: !!X.kinsetsu2, kanmuri: !!X.kanmuri, shionari: !!X.shionari, shiokeri: !!X.shiokeri };
  const oku = (k, a, n, b, v) => { if (!k.jiku || !(v > 0.25)) return; const m = out.get(k.jiku) ?? new Map(), kn = k.kaname ?? 'ato', t = kn === 'saki' ? a : kn === 'naka' ? n : kn.startsWith('品:') ? { na: kn.slice(2), t: 'hin' } : b, q = t?.na ?? b.na, o = m.get(q); if (!o || o.v < v) m.set(q, { na: q, spellId: t?.spellId, itemId: t?.itemId, v, kumi: k.id, saki: a?.na, ato: b?.na }); out.set(k.jiku, m); };
  for (const k of KUMI) {
    if (!k.jiku || k.erabu || k.hitsuyou && !base[k.hitsuyou]) continue; const x = { ...base }; if (k.jiku === 'taiden') { x.teki = { 帯電: 2 }; if (k.id === 'taiden-shionari') x.kyori = 8; if (k.id === 'mizu-kinsetsu') x.teki = {}; } if (k.jun[0] === 'yokeru') x.dodged = true; if (k.id === 'hiku-chikai') x.kyori = x.aruki + 3;
    const hajime = k.jun[0] === 'yokeru' ? (L.some((t) => HATARAKI.waruYoke.au(t)) ? [null] : []) : L.filter((t) => HATARAKI[k.jun[0]].au(t, x)), ato = L.filter((t) => HATARAKI[k.jun.at(-1)].au(t, x)), naka = k.jun.length > 2 ? L.filter((t) => HATARAKI[k.jun[1]].au(t, x)) : [null];
    for (const a of hajime) for (const n of naka) for (const b of ato) {
      if (a === b && !k.onaji || a !== b && k.onaji || n && (n === b || n === a)) continue; if (k.jiku === 'sogeki') x.kyori = Math.min(9, b.masu + 1); if (k.joken.some((j) => mitasu(j, x) === false) || k.dame.some((j) => mitasu(j, x) === true)) continue;
      const ken = (a?.ken ?? 0) + (n?.ken ?? 0) + (k.onaji ? 0 : b.ken); if (ken > 1 + (a && HATARAKI.kenFueru.au(a) ? 1 : 0) + (k.id === 'kinsetsu-yasui' ? 1 : 0)) continue; const h = Math.min(hindo(a), hindo(n), hindo(b)) * (k.id === 'hiku-chikai' ? 0.15 : 1) * (k.id === 'futatsu-utsu' ? 1 / 6 : 1);
      const v = k.toku.ten([a, n].filter(Boolean), b, { ...x, saki2: n }); oku(k, a, n, b, v * omosa(a, n, b) * h); if (k.kasane) for (const c of hajime) if (c && c !== a && c !== b && a.hp >= c.hp) { const w = k.toku.ten([a, c], b, x); if (w > v + 0.4) oku(k, a, c, b, w * omosa(a, c, b) * Math.min(h, hindo(c))); }
    }
  }
  const yowaiBuki = (t) => t?.t === 'atk' && (H.buki?.[t.na] ?? 1) < 0.6;
  for (const k of SHIKOMI) { if (k.hayai && !H.hayai || k.tate && !H.tank) continue; const hajime = L.filter((t) => HATARAKI[k.jun[0]].au(t, base)), ato = k.jun.length > 1 ? L.filter((t) => HATARAKI[k.jun[1]].au(t, base)) : [null]; for (const a of hajime) for (const b of ato) { if (k.jun.length > 1 && a === b && (!/^(taiden-tsugi|moyasu-kasane)$/.test(k.id) || kwN(a.d, 'クールダウン') || kwN(a.d, '消尽')) || yowaiBuki(a) || yowaiBuki(b)) continue; const c = b ?? a, v = k.toku.ten([a], c, base); oku(k, a, null, c, v * (k.ikkai ? 0.3 : k.id === 'mado-tsugi' ? 0.3 : 0.8 * hindo(c)) * Math.min(1, 6 / Math.max(1, c.mp + 0.3 * a.mp))); } }
  for (const k of MIKATA) if (!k.mitenai) for (const a of L.filter((t) => HATARAKI[k.jun[0]].au(t, base) && !yowaiBuki(t))) oku(k, a, null, a, k.toku.ten([], a, base) * hindo(a) * Math.min(1, 5 / Math.max(1, a.mp)));
  const hin = new Map(); for (const d of [...H.hin, ...H.kokuin]) for (const j of jikuNo(d)) if (j.tayoru && !j.yowai) hin.set(j.id, [...(hin.get(j.id) ?? []), d.name]);
  return [...out].map(([id, m]) => { const kaname = [...m.values()].sort((p, q) => q.v - p.v), suisu = id === 'buki' ? (hin.get(id) ?? []).filter((n) => !/鎖|鞭$|一刀/.test(n)) : hin.get(id) ?? []; let toku = 0; kaname.forEach((q, i) => { toku += q.v * [1, 0.5, 0.25, 0.12][Math.min(3, i)]; }); toku += Math.min(3, suisu.length); const kj = JIKU.find((j) => j.id === id), kk = kj.kaku.map(kakuNo).filter((q) => kaname.some((z) => z.spellId === q.id || z.itemId === q.id || z.na === q.na || q.id === 'kokuin:簡易接触起動刻印:閃結' && z.na === '刻印の閃結') || q.tate && H.tank && H.te.some((t) => t.spellId === q.id)); const ten = (q) => (q.tate && H.tank ? 99 : kaname.find((z) => z.spellId === q.id || z.itemId === q.id || z.na === q.na || q.id === 'kokuin:簡易接触起動刻印:閃結' && z.na === '刻印の閃結')?.v ?? 0); const kq = kk.sort((p, q) => ten(q) - ten(p)), nai = new Set(kq.flatMap((q) => q.awanai ?? [])); return { id, na: kj.na, toku: Math.round(toku * 10) / 10, hin: suisu, kaname, kaku: kq.filter((q) => !nai.has(q.id)).map((q) => ({ id: q.id, na: q.na, v: Math.round(ten(q) * 10) / 10 })) }; }).sort((a, b) => b.toku - a.toku);
}
export const erabu = (l, n = 3) => l.filter((q, i) => i === 0 || q.toku >= Math.max(2, 0.4 * l[0].toku)).slice(0, n);
/** 役職のままでも、サブコンセプトでも選べる戦い方。ブラッドメイジ、バッテリー、デバッファー、サモナー、リフレクトタンクは、役職の一覧から消して、軸だけにした(yaku.js の KIETA) */
export const YAKU_KARA = [
  { yaku: 'sniper', na: 'スナイパー', moto: 'marksman', motoNa: 'マークスマン', jiku: 'sogeki', mawasu: 'ryou', wake: '弓で遠くから撃つのは役職、《久遠の狙撃手》で伸ばすのは軸。呪文の人も狙撃軸を選べるようにしたいので、軸は要る。役職の方は残してもよい' },
  { yaku: 'hypercarry', na: 'ハイパーキャリー', moto: 'marksman', motoNa: 'マークスマン', jiku: 'buki', mawasu: 'ryou', wake: '「初めに強化を重ねる」は武器強化軸と同じ。違いは、守ってもらう前提がある事だけ' },
  { yaku: 'draintank', na: 'ドレインタンク', moto: 'juggernaut', motoNa: 'ジャガーノート', jiku: null, mawasu: 'ryou', wake: '治しながら前に居る戦い方は、出血軸(《簒奪の杯》)か自傷軸(《タネム》)で書ける。ただ、自分を治す物が中心の人には合う軸が無いので、残す方がよい' },
];
export const KIGEN = [{ kaku: 'execution-by-blood-seal', jiku: 'jishou', itsu: (x) => x.round <= 5 && x.harai < 10 }, { kaku: 'surimasu', jiku: 'taiden', itsu: (x) => x.round === 4 }];
export function jun2(erandaJiku, x, tsukaeru = () => true, sen = () => 0) {
  const p = (id, i) => (KIGEN.some((k) => k.jiku === id && k.itsu(x)) ? 1000 : 0) + (tsukaeru(id) ? 100 : 0) + (x.hp <= (x.hp + x.hpaki) / 2 && (id === 'shukketsu' || id === 'mamori' || id === 'hokyuu') ? 40 : 0) + Math.min(30, sen(id)) - i; return erandaJiku.map((id, i) => [id, p(id, i)]).sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
