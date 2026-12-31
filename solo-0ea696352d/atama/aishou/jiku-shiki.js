import { yomu } from './shiki.js';
const R = (l) => new RegExp(`^(${l})$`), TEKI = ['teki', 'dare', 'ba'], MIKATA = ['mikata', 'nakama', 'dare'], JIBUN = ['jibun', 'nakama', 'dare'];
const tk = (y, re, dare, f) => y.tsukuru.some((m) => re.test(m.nani) && (!dare || dare.includes(m.dare)) && (!f || f(m))), ty = (y, re, dare, f) => y.tayoru.some((n) => !n.atarimae && re.test(n.nani) && (!dare || dare.includes(n.dare)) && (!f || f(n)));
const bun = (d) => String(d?.effectText ?? (typeof d?.effect === 'string' ? d.effect : '') ?? ''), zen = (d) => bun(d) + '\n' + String(d?.uniqueEffectText ?? ''), kei = (d, re) => (d?.classes ?? []).some((c) => re.test(c)), jumon = (d) => d?.mp !== undefined && d?.keywords !== undefined && !d?.slot;
const kara = (d) => jumon(d) && !(Array.isArray(d.effect) && d.effect.length), kw = (d, t) => (d?.keywords ?? []).some((k) => String(k?.name ?? k).startsWith(t));
const FUDA = '帯電|出血|燃焼|焼印|残燼|楔標|緋鎖|励鋒|誘蛾灯|呪印|号令';
const harauJumon = (d) => { const c = d?.extraCost; if (!c) return false; if (c.hpExpr) return true; const h = Number(c.hp) || 0; return h > 0 && (h >= Number(d.mp) || h >= 3 && kei(d, /^血脈術$/)); };
const kawaru = (y, d) => /その攻撃の対象を(自身|選んだ味方)に変/.test(bun(d));
const nigeru = (y, d) => !kawaru(y, d) && (ty(y, R('enemyAttack'), ['teki'], (n) => n.shurui === 'jouken') && (tk(y, R('idou'), ['jibun']) || /その攻撃は不発|成功値[-−]\d|技能ロールに適用/.test(bun(d))) || ty(y, R('enemyMove'), ['teki'], (n) => n.shurui === 'jouken') && tk(y, R('idou'), ['jibun']));
const herasu = (y, d) => ty(y, R('enemyAttack|enemyHit|lethal'), null, (n) => n.neraware === 'ally' || n.dare === 'mikata' || n.nani === 'lethal') && /ダメージを[^。]*(減らす|軽減)/.test(bun(d));
const yokeBun = (d) => /回避\+\d+%|『?回避』?の技能判定に\+|(射撃攻撃|投擲攻撃)[^。]*命中判定が[-−]\d+%|攻撃の対象決定時、敵は\d+体|その攻撃の技能判定に[-−]\d+%|命中ロールに[-−]\d+%の不利/.test(zen(d));
const yomuDake = (y) => !tk(y, R('buki|fuyo|status:(励鋒|楔標|鉄の呼吸|魔化|ボディ・ワープ|号令|呪印)|effect:時化の血')) && !ty(y, R('fuyo|attackedLastRound|attackCount|ataeru|(status|ataeru):呪印')) && !ty(y, R('buki'), null, (n) => !n.skill || n.skill !== '*') && !ty(y, R('status:楔標'), null, (n) => n.tsukau && n.shurui !== 'yobu');
const BUN = {
  taiden: [null, /座礁点/], buki: [/(対象の武器に|武器に、)[^。]*付与/, null], kousei: [/契約を締結|契約済みの|構成体【/, /造形物1つのHP/],
  kaihi: [/攻撃の対象決定時、敵は\d+体|その攻撃の技能判定に[-−]\d+%|命中ロールに[-−]\d+%の不利/, null],
  mamori: [/障壁を得る|受ける[^。]*ダメージを[^。]*(軽減|減少)|ダメージを毎ターン\d+点軽減|装甲\+\d|近接武器攻撃でダメージを受けた時、攻撃者に/, null],
  hokyuu: [/自身以外の生物1体のHPを/, null],
  debafu: [/移動不能|移動力を半減|行動不能|DEX(に|を)?[-−]\d|不利を(負う|与える)|\[恐怖\]|強制移動させる|発動できなくなる|呪文の発動ができない|完全に固定|機会攻撃を行えず|速度を[-−]\d|移動距離を追加で|複数のデバフ|区別がつかなく/, null],
  sousai: [/相殺する/, null],
};
const bunNi = (id, i) => (y, d) => kara(d) && !!BUN[id]?.[i]?.test(zen(d));
const MOTO = {
  jishou: { tsukuru: (y, d) => jumon(d) ? harauJumon(d) : tk(y, R('hpPaid'), ['jibun']), tayoru: (y) => ty(y, R('hpPaid'), null, (n) => !(n.itsu === 'jumon' && n.shurui === 'tsuyosa')) || tk(y, R('status:緋鎖')) || ty(y, R('hpNow'), ['jibun']) || ty(y, R('hpLow'), ['jibun'], (n) => n.shurui === 'jouken') },
  shukketsu: { tsukuru: (y) => tk(y, R('(status|ataeru):出血')), tayoru: (y) => ty(y, R('(status|ataeru):出血')) },
  taiden: { tsukuru: (y) => tk(y, R('status:帯電|zone:(潮溜まり|座礁点|渦)|damage:感電|counter:.*')), tayoru: (y) => ty(y, R('(status|ataeru):帯電|damage:感電|zone:(潮溜まり|渦)|counter:.*')), yowai: (y) => !tk(y, R('status:帯電|damage:感電|counter:.*')) && !ty(y, R('(status|ataeru):帯電|damage:感電|counter:.*')) },
  nenshou: { tsukuru: (y) => tk(y, R('status:(燃焼|焼印|残燼)|zone:熾火'), TEKI), tayoru: (y) => ty(y, R('(status|ataeru):(燃焼|焼印|残燼)'), ['teki', 'dare', 'ba']) },
  souen: { tsukuru: (y, d) => tk(y, R('damage:炎上')) || kei(d, /^(操炎|爆炎|燻焔)$/), tayoru: (y) => ty(y, R('jumon'), null, (n) => /操炎/.test(n.bunrui ?? '')) },
  buki: { tsukuru: (y) => tk(y, R('fuyo|status:(励鋒|楔標|鉄の呼吸|魔化|ボディ・ワープ|号令|呪印)|effect:時化の血')), tayoru: (y, d) => tk(y, R('buki')) || ty(y, R('fuyo|attackedLastRound|attackCount|(status|ataeru):(励鋒|楔標|呪印)')) || ty(y, R('ataeru'), ['jibun'], (n) => !!n.skill) || ty(y, R('buki'), ['jibun', 'mikata'], (n) => n.muki !== 'mochi' && !(n.skill === '*' && tk(y, R('counterSpell')))) || ty(y, R('buki'), ['nakama'], (n) => n.shurui === 'tsuyosa'), yowai: (y, d) => !kara(d) && yomuDake(y) },
  sogeki: { tsukuru: (y) => tk(y, R('status:久遠の狙撃|zone:窓')), tayoru: (y) => ty(y, R('distance'), null, (n) => n.shurui !== 'jouken') },
  kousei: { tsukuru: (y, d) => tk(y, R('construct|summon')) || /召喚する|使役体|構成体を(生成|設置|作)/.test(bun(d)), tayoru: (y) => ty(y, R('construct|summon'), ['jibun', 'nakama']) || ty(y, R('construct'), ['ba'], (n) => !!n.doko) && !ty(y, R('construct'), ['teki']) },
  kaihi: { tsukuru: (y, d) => tk(y, R('dodge|kakureru|status:(無拍子|紙一重|残像|煙隠れ|隠密)')) || nigeru(y, d) || !jumon(d) && yokeBun(d) || tk(y, R('status:(黒砂|深層黒砂|逆視|誤認|墨滲み|盲目)'), TEKI), tayoru: (y) => ty(y, R('dodged|dodge|ataeru:残像')), yowai: (y, d) => !kara(d) && !(!jumon(d) && yokeBun(d)) && !tk(y, R('dodge|kakureru|status:(無拍子|紙一重|残像|煙隠れ|隠密)')) && !nigeru(y, d) && !ty(y, R('dodged|dodge|ataeru:残像')) },
  mamori: { tsukuru: (y, d) => tk(y, R('barrier|ataeru:障壁|status:(錨|刃止め|誘蛾灯|玻璃の匣|磐石|土置き|晶鱗|重心)|field:旧き印の結界|effect:(錨|守りの砂壁|肉体防護|硬化|根下ろし|小さき盾|返礼|鉄皮)')) || jumon(d) && tk(y, R('mamori')) || herasu(y, d) || kawaru(y, d) || /その呪文の対象を、[^。]*別の1体に変更/.test(bun(d)), tayoru: (y, d) => ty(y, R('barrier|ataeru:障壁|enemyHit|shield|skill:盾'), null, (n) => n.dare !== 'teki' || n.nani === 'enemyHit') || jumon(d) && ty(y, R('resistFull'), ['jibun']) },
  hokyuu: { tsukuru: (y, d) => tk(y, R('mp|resistRecover|hp|heal|up|status:宇宙の蜜酒'), MIKATA) || ty(y, R('hpLost'), ['mikata', 'nakama']) || ty(y, R('debuff'), ['mikata', 'nakama'], (n) => n.shurui === 'shouhi') || jumon(d) && ty(y, R('status:(拘束|燃焼|鈍足|帯電|出血|毒|朦朧|恐怖|沈黙|盲目)'), ['mikata', 'nakama'], (n) => n.shurui === 'shouhi') || jumon(d) && /(射程内の味方|その者|対象の味方)[^。]*HPを[^。]*回復/.test(bun(d)) || ty(y, R('near'), ['okimono']) && tk(y, R('mp|resistRecover'), JIBUN), tayoru: (y) => ty(y, R('heal|down'), MIKATA) },
  debafu: { tsukuru: (y, d) => tk(y, R('debuff|hiku|osu|noMove|idou|resistUp|mpDrain|castLock'), TEKI) || y.tsukuru.some((m) => m.dare === 'teki' && /^(status|effect):/.test(m.nani) && !new RegExp(`:(${FUDA})$`).test(m.nani)) || tk(y, R('status:一人舞台')) || jumon(d) && /その移動を中止する|対象の足元に落ちる/.test(bun(d)), tayoru: (y) => ty(y, R('(status|ataeru):(拘束|鈍足)|debuff|resistFull|castLock'), ['teki']) },
  sousai: { tsukuru: (y, d) => tk(y, R('counterSpell|status:(朱入れ|清書)')) || /その呪文を打ち消す/.test(bun(d)), tayoru: (y) => ty(y, R('status:(朱入れ|清書)')) || ty(y, R('contest'), ['nakama']) },
  zokushou: { tsukuru: (y) => ty(y, R('allySpell')), tayoru: (y, d) => jumon(d) ? ty(y, R('cascade|castSame|castCount')) || kw(d, '増呪') : ty(y, R('cascade|castSame|castCount')), yowai: (y, d) => jumon(d) && !kw(d, '続唱') && !kw(d, '反響') && !ty(y, R('allySpell')) },
};
export const SHIKI = Object.fromEntries(Object.entries(MOTO).map(([id, f]) => [id, { ...f, tsukuru: (y, d) => f.tsukuru(y, d) || bunNi(id, 0)(y, d), tayoru: (y, d) => f.tayoru(y, d) || bunNi(id, 1)(y, d) }]));
const OBOE = new WeakMap();
export function jikuNo(d) { let r = OBOE.get(d); if (r) return r; const y = yomu(d); r = []; for (const [id, f] of Object.entries(SHIKI)) { const a = f.tsukuru(y, d), b = f.tayoru(y, d); if (a || b) r.push({ id, tsukuru: a, tayoru: b, yowai: !!f.yowai?.(y, d) }); } if (d && typeof d === 'object') OBOE.set(d, r); return r; }
