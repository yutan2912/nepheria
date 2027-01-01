import { KUMI, SHIKOMI, MIKATA, HATARAKI, motte, xNo, mitasu, jougen } from './kumi-hyou.js';
import { SHIKI, jikuNo } from './jiku-shiki.js'; import { heikin } from './shiki.js';
export { SHIKI, jikuNo };
/** 軸は、ある物をシナジーにする呪文や装備で組む構築(人形ネメシスのような)。守りと補給は、それをシナジーにする物で組む構築が無いので、軸にしない(2026-12-30)。続唱は、呪文がまだ配られていないので外してある。配られたら戻す(枚数は、辞書の全部でなく、参加者が持っている物で数える)。jiku が null の核は、どの軸にも候補として並ばず、検索から入れた時にだけ使う */
export const JIKU = [
  { id: 'jishou', na: '自傷軸', tachi: 'naka', kaku: ['surging-veins', 'execution-by-blood-seal', 'pomegranate-shell'], mada: ['血槍', '裁線', '三面六臂'] },
  { id: 'shukketsu', na: '出血軸', tachi: 'naka', kaku: ['chalice-of-usurpation', 'dripping-edge'], mada: ['クローズ・シェイブ', '荊鞭'] },
  { id: 'taiden', na: '帯電軸', tachi: 'naka', kaku: ['jr-juodas-debesis', 'jr-single-glint', 'tidecall-earring', 'jr-stilis'], mada: ['放電', '落雷', '初雷'] },
  { id: 'nenshou', na: '燃焼軸', tachi: 'naka', kaku: ['brule'], mada: ['焼尽', '深烙', '残燼'] },
  { id: 'souen', na: '操炎軸', tachi: 'naka', kaku: ['wildfire-throng'], mada: ['溶炎の斧', '災禍の連鎖'], tada: '炎の呪文どうしを強くし合う物が、今は射程を伸ばす品1つしかない。専用の決まりはほとんど作れないので、燃焼軸と一緒に選ぶ形になる' },
  { id: 'buki', na: '武装付与軸', tachi: 'mae', kaku: ['running-volley', 'am-pc-marcato', 'jr-tempest-veins', 'kokuin:簡易接触起動刻印:閃結', 'clavo', 'animo', 'body-warp-of-gorgoroth', 'yg-gilded-fury', 'am-pc-scordatura'], mada: ['ドゥブレ', '進軍の角笛'] },
  { id: 'sogeki', na: '狙撃軸', tachi: 'ushiro', kaku: ['eternal-sniper', 'marked-feather', 'frame-of-the-void'], mada: [] },
  { id: 'kousei', na: '構成体軸', tachi: 'naka', kaku: ['piercing-spire', 'body-double'], mada: ['共鳴杭'], tada: '召喚の呪文は、今のアプリでは唱えても何も出ない' },
  { id: 'kaihi', na: '回避軸', tachi: 'naka', kaku: ['oroshi', 'hair-s-breadth', 'yg-flash'], mada: ['裏拍', 'ラーラ=ミラ・ステップ'] },
  { id: 'debafu', na: 'デバフ軸', tachi: 'naka', kaku: ['mists-of-rlyeh', 'yg-grappling-tow', 'reel-in', 'suppression-net'], mada: ['水鎖', '奪声'] },
  { id: 'sousai', na: '相殺軸', tachi: 'naka', kaku: ['spell-piercer', 'cloud-memory'], mada: ['対抗呪文', 'ストリカ・スポル と 朱校一閃'] },
];
export const KAKU = [
  { id: 'surging-veins', na: '逆巻く血潮', jiku: 'jishou', tachi: 'naka', genri: 'sakamaku' },
  { id: 'execution-by-blood-seal', na: '緋色の断頭', jiku: 'jishou', tachi: 'naka', genri: 'dantou' },
  { id: 'pomegranate-shell', na: '柘榴の殻', jiku: 'jishou', tachi: 'mae', genri: 'zakuro', tate: true },
  { id: 'chalice-of-usurpation', na: '簒奪の杯', jiku: 'shukketsu', tachi: 'naka', genri: 'sandatsu' },
  { id: 'dripping-edge', na: '蝕刃の雫', jiku: 'shukketsu', tachi: 'naka', genri: 'sakizuke' },
  { id: 'jr-juodas-debesis', na: 'ユオダス・デベシス', jiku: 'taiden', tachi: 'naka', genri: 'yuodasu' },
  { id: 'jr-single-glint', na: '一片の閃き', jiku: 'taiden', tachi: 'naka', genri: 'hitohira' },
  { id: 'tidecall-earring', na: '潮鳴りの耳飾り', jiku: 'taiden', tachi: 'naka', genri: 'shionari' },
  { id: 'jr-stilis', na: 'シュティリス', jiku: 'taiden', tachi: 'mae', genri: 'mizu' },
  { id: 'brule', na: 'ブリュレ', jiku: 'nenshou', tachi: 'naka', genri: 'buryure' },
  { id: 'wildfire-throng', na: '群れの焼き討ち', jiku: 'souen', tachi: 'naka', genri: 'yakiuchi' },
  { id: 'running-volley', na: '走射連弓', jiku: 'buki', tachi: 'naka', genri: 'renkyuu', awanai: ['jr-tempest-veins'] },
  { id: 'am-pc-marcato', na: 'マルカート', jiku: 'buki', tachi: 'mae', genri: 'marukaato' },
  { id: 'jr-tempest-veins', na: '血潮の暴風域', jiku: 'buki', tachi: 'mae', genri: 'boufuu' },
  { id: 'kokuin:簡易接触起動刻印:閃結', na: '刻印の閃結', jiku: 'buki', tachi: 'mae', genri: 'senketsu' },
  { id: 'clavo', na: 'クラボ', jiku: 'buki', tachi: 'mae', genri: 'kurabo' },
  { id: 'animo', na: 'アニモ', jiku: 'buki', tachi: 'naka', genri: 'animo' },
  { id: 'body-warp-of-gorgoroth', na: 'ゴルゴロスのボディ・ワープ', jiku: 'buki', tachi: 'ushiro', genri: 'wappu' },
  { id: 'yg-gilded-fury', na: '金色夜叉', jiku: 'buki', tachi: 'ushiro', genri: 'yasha' },
  { id: 'am-pc-scordatura', na: 'スコルダトゥーラ', jiku: 'buki', tachi: 'naka', genri: 'sukoruda' },
  { id: 'eternal-sniper', na: '久遠の狙撃手', jiku: 'sogeki', tachi: 'ushiro', genri: 'kuon' },
  { id: 'marked-feather', na: '白羽の矢', jiku: 'sogeki', tachi: 'ushiro', genri: 'shiraha' },
  { id: 'frame-of-the-void', na: '虚空の窓枠', jiku: 'sogeki', tachi: 'ushiro', genri: 'mado' },
  { id: 'piercing-spire', na: '貫く尖塔', jiku: 'kousei', tachi: 'naka', genri: 'sekichuu' },
  { id: 'body-double', na: '影武者', jiku: 'kousei', tachi: 'ushiro', genri: 'kage' },
  { id: 'oroshi', na: '颪', jiku: 'kaihi', tachi: 'naka', genri: 'oroshi' },
  { id: 'hair-s-breadth', na: '紙一重', jiku: 'kaihi', tachi: 'naka', genri: 'kamihitoe' },
  { id: 'yg-flash', na: '不在証明', jiku: 'kaihi', tachi: 'naka', genri: 'fuzai' },
  { id: 'shieldwall-deployment', na: '盾壁展開', jiku: null, tachi: 'mae', genri: 'tateheki' },
  { id: 'elder-sign', na: '旧き印', jiku: null, tachi: 'ushiro', genri: 'kekkai' },
  { id: 'solo-act', na: '一人舞台', jiku: null, tachi: 'ushiro', genri: 'butai' },
  { id: 'heliotrope', na: 'ヘリオトロープ', jiku: null, tachi: 'mae', genri: 'heriotoroopu' },
  { id: 'requital', na: '返礼', jiku: null, tachi: 'naka', genri: 'henrei' },
  { id: 'moth-lantern', na: '誘蛾灯', jiku: null, tachi: 'mae', genri: 'yuuga' },
  { id: 'brew-space-mead', na: '宇宙の蜜酒', jiku: null, tachi: 'ushiro', genri: 'mitsushu' },
  { id: 'yg-coinfall', na: '金貨の雨', jiku: null, tachi: 'naka', genri: 'kinka' },
  { id: 'wellspring', na: '湧き水', jiku: null, tachi: 'naka', genri: 'wakimizu' },
  { id: 'am-pc-ripresa', na: 'リプリーザ', jiku: null, tachi: 'naka', genri: 'ripurii' },
  { id: 'mists-of-rlyeh', na: 'ルルイエの霧', jiku: 'debafu', tachi: 'naka', genri: 'kiri' },
  { id: 'yg-grappling-tow', na: '曳航の鉤縄', jiku: 'debafu', tachi: 'naka', genri: 'hikiyose' },
  { id: 'reel-in', na: '手繰り寄せ', jiku: 'debafu', tachi: 'mae', genri: 'taguru' },
  { id: 'suppression-net', na: '制圧網', jiku: 'debafu', tachi: 'mae', genri: 'seiatsu' },
  { id: 'spell-piercer', na: '呪文貫き', jiku: 'sousai', tachi: 'naka', genri: 'tsuranuki' },
  { id: 'cloud-memory', na: '記憶を鈍らせる', jiku: 'sousai', tachi: 'ushiro', genri: 'nibura' },
  { id: 'puppeteers-cue', na: '傀儡廻し', jiku: null, tachi: 'ushiro', genri: 'kugutsu' },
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
  const oku = (k, a, n, b, v) => { if (!JIKU.some((j) => j.id === k.jiku) || !(v > 0.25)) return; const m = out.get(k.jiku) ?? new Map(), kn = k.kaname ?? 'ato', t = kn === 'saki' ? a : kn === 'naka' ? n : kn.startsWith('品:') ? { na: kn.slice(2), t: 'hin' } : b, q = t?.na ?? b.na, o = m.get(q); if (!o || o.v < v) m.set(q, { na: q, spellId: t?.spellId, itemId: t?.itemId, v, kumi: k.id, saki: a?.na, ato: b?.na }); out.set(k.jiku, m); };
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
  { yaku: 'hypercarry', na: 'ハイパーキャリー', moto: 'marksman', motoNa: 'マークスマン', jiku: 'buki', mawasu: 'ryou', wake: '「初めに強化を重ねる」は武装付与軸と同じ。違いは、守ってもらう前提がある事だけ' },
  { yaku: 'draintank', na: 'ドレインタンク', moto: 'juggernaut', motoNa: 'ジャガーノート', jiku: null, mawasu: 'ryou', wake: '治しながら前に居る戦い方は、出血軸(《簒奪の杯》)か自傷軸(《タネム》)で書ける。ただ、自分を治す物が中心の人には合う軸が無いので、残す方がよい' },
];
export const KIGEN = [{ kaku: 'execution-by-blood-seal', jiku: 'jishou', itsu: (x) => x.round <= 5 && x.harai < 10 }, { kaku: 'surimasu', jiku: 'taiden', itsu: (x) => x.round === 4 }];
export function jun2(erandaJiku, x, tsukaeru = () => true, sen = () => 0) {
  const p = (id, i) => (KIGEN.some((k) => k.jiku === id && k.itsu(x)) ? 1000 : 0) + (tsukaeru(id) ? 100 : 0) + (x.hp <= (x.hp + x.hpaki) / 2 && id === 'shukketsu' ? 40 : 0) + Math.min(30, sen(id)) - i; return erandaJiku.map((id, i) => [id, p(id, i)]).sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
