// 提出されたキャラシから、戦うのに要る所だけの写しを作る。ブラウザと Node と、記録のサーバー(Cloudflare Worker)の、どこでも同じに動く。
// 写しに残すのは、リソース・能力・魔術・武器・装備・召喚契約・技能・絵の置き方だけ。持ち主の名、メモ、基本情報、収入と財産、通過したシナリオ、編成プリセット、自由に書いた定型文は落とす。個人倉庫にしまった物も、持ち物から除く(kirikae.js の shimaiNuki)。
// 味方の札/作る.py と同じ中身を、同じ書き方で出す(試す/utsushi/kurabe.mjs が1字ずつ比べる)

/** 作り方の番号。残す所を変えたら増やす。送る所は、これが変わった時にも送り直す。2: NPC設定に行動原理が付き、動きのメモが無くなった。3: 行動原理に「または」の組(mata)が付き、100本まで通す。前の受け口は、組を黙って落として1つ目の組だけを残し、41本目からも落とす。番号を上げておくと、その時に「まだ反映できていません」と出て、送り直しになる。4: NPC設定にサブコンセプトが付いた */
export const KATA = 4;
export const OOKISA = 64 * 1024;                 // 写し1つの上限(字の数)。今の12人は1万4千から1万8千
export const GENRI_JI = 40000;                   // 1人の行動原理の上限(JSON の字の数)
const GENRI_HON = 100, OFF_SU = 200, JIKU_SU = 3, KAKU_SU = 6; // 行動原理の本数と、切った決まりの数と、サブコンセプトの数と、1つのサブコンセプトの核の数。核は、今選べる数(atama/sabukon.js の KAKU_MADE)より多く通し、いくつまで使うかはページの方が決める。数を変えても、記録のサーバーを置き直さなくて済む
const KUMI_HON = 8, JOUKEN_HON = 12;             // 1本の原理の、「または」で並べた組の数と、1つの組の条件の数。どちらも、言葉の表(atama/genri-kotoba.js)の数より少し多く通す

const NOKOSU = new Set(['リソース', '能力', 'パラメータ', '魔術', '武器', '装備', '召喚契約', '技能', '立ち絵位置', 'コマ画像']);   // detail の下で残す節
const OTOSU = new Set(['編成プリセット', '個人倉庫']);                                                                              // 残す節の中でも落とす欄
const HANTEI = /^(CCB|CC|1d100|1D100)<=\{?[^}\s]*\}? ?【[^】]*】$/;                                                                  // 技能の判定の行。数字だけなので残す
const KAWARI = /^(isDropShadow|nonTalkFlag|hide[A-Z]\w*|overView[A-Z]\w*|specifyKomaImageFlag|komaImageHeignt|chatColorCode\.\d|chatBubble(Light|Dark)\.\d|isAltitudeIndicate|pieceSize)$/;   // 駒の見た目の設定。ほか(持ち主の番号、入れ物の名など)は落とす
const TAGU = new Set(['character', 'data', 'chat-palette', 'buff-palette']);

// ---------------------------------------------------------------- XML。節は { t: 名, a: [[名, 値]], x: 字, c: 子, z: 後ろの字 }
const JI = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const modosu = (s) => s.replace(/&(?:#x([0-9a-fA-F]+)|#(\d+)|(\w+));?/g, (m, h, d, n) => { if (n) { if (n in JI) return JI[n]; throw new Error('知らない字: ' + m); } return String.fromCodePoint(h ? parseInt(h, 16) : +d); });
const DAME = /[\0-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g;   // XML に書けない字
// 特別な書き方(& で始まる)が無い字は、そのまま使う。ほとんどの欄がこれで済む(受け口の Worker は、1つの頼みに使える時間が短い)
const nakaJi = (s) => (s.includes('&') ? modosu(s).replace(/\r\n?/g, '\n').replace(DAME, '') : s);   // 節の中の字。&#13; で入った改行も、ふつうの改行にそろえる(そろえないと、書いて読み直した時に別の字になる)
const zokuJi = (s) => { const t = s.replace(/[\t\n]/g, ' '); return t.includes('&') ? modosu(t).replace(DAME, '') : t; };
export function yomu(s) {
  s = String(s).replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').replace(DAME, '');
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<\/([^\s<>/]+)\s*>|<([^\s<>/!?]+)((?:\s+[^\s=<>/]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>|([^<]+)/y;
  let ne = null, n = 0; const oya = []; const ji = (t) => { const e = oya.at(-1); if (!e) { if (t.trim()) throw new Error('XMLの外に字がある'); return; } if (e.c.length) e.c.at(-1).z += t; else e.x += t; };
  while (re.lastIndex < s.length) {
    const m = re.exec(s); if (!m) throw new Error('XMLの形が違う');
    if (m[1] !== undefined) ji(m[1]);
    else if (m[2]) { if (oya.pop()?.t !== m[2]) throw new Error('XMLの閉じが合わない'); }
    else if (m[3]) {
      const e = { t: m[3], a: [], x: '', c: [], z: '' }; for (const a of m[4].matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) e.a.push([a[1], zokuJi(a[2] ?? a[3])]);
      if (++n > 5000 || oya.length > 20) throw new Error('XMLが大きすぎる'); if (oya.length) oya.at(-1).c.push(e); else if (ne) throw new Error('XMLの根が2つある'); else ne = e; if (!m[5]) oya.push(e);
    } else if (m[6] !== undefined) ji(nakaJi(m[6]));
  }
  if (oya.length || !ne) throw new Error('XMLが閉じていない'); return ne;
}
const ji = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const zokusei = (s) => ji(s).replace(/"/g, '&quot;').replace(/\r/g, '&#13;').replace(/\n/g, '&#10;').replace(/\t/g, '&#09;');
export const kaku = (e) => `<${e.t}${e.a.map(([k, v]) => ` ${k}="${zokusei(v)}"`).join('')}${e.x || e.c.length ? `>${ji(e.x)}${e.c.map(kaku).join('')}</${e.t}>` : ' />'}${ji(e.z)}`;

// ---------------------------------------------------------------- キャラシの中を引く
const na = (e) => e.a.find((a) => a[0] === 'name')?.[1] ?? '';
const ko = (e, n) => e?.c.find((x) => x.t === 'data' && na(x) === n) ?? null;
/** e と、その下の全部 */
function* shita(e) { yield e; for (const c of e.c) yield* shita(c); }
const sagasu = (e, n) => { if (e) for (const x of shita(e)) if (x !== e && x.t === 'data' && na(x) === n) return x; return null; };
const karada = (ne) => ko(ne, 'character'), kuwashiku = (ne) => ko(karada(ne), 'detail');
/** キャラシの中の、その名の欄の字。無ければ空 */
export const ran = (ne, n) => sagasu(kuwashiku(ne), n)?.x ?? '';
export const namae = (ne) => ko(ko(karada(ne), 'common'), 'name')?.x.trim() ?? '';
const ekaki = (ne) => ko(ko(karada(ne), 'image'), 'imageIdentifier');

// ---------------------------------------------------------------- 名前
const norm = (s) => String(s ?? '').normalize('NFKC').replace(/\s/g, '');
/** 読み仮名の括弧と空白を外した名前。同じ人かを見るのに使う。名前の全部が括弧の中の時は、外さない(名前が空になるため) */
export const kana = (s) => norm(s).replace(/(?!^)\([^)]*\)$/, '');
/** 画面に出す名前(読み仮名の括弧を外す) */
export const hyouji = (s) => String(s ?? '').trim().replace(/(?!^)\s*[(\uff08][^)\uff09]*[)\uff09]$/, '').trim();
export const hex = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', typeof s === 'string' ? new TextEncoder().encode(s) : s))].map((x) => x.toString(16).padStart(2, '0')).join('');
/** 札の番号。名前から決まる */
export const bangou = async (n) => 'n' + (await hex(norm(n))).slice(0, 10);
/** 出さない人の印。公開する物に名前を書かないで済むように、名前から一方向に作る */
/** NPCの味方(カインなど)の写しの鍵。頭の0が16個の鍵は、運営だけが書ける(サーバーが見張る)。提出の写しの鍵とは重ならない */
export const TSURE = '0'.repeat(16);
export const tsureKagi = async (id) => TSURE + (await hex('nepheria-tsure/' + id)).slice(16);
export const shirushi = async (n) => (await hex('dasanai/' + kana(n))).slice(0, 16);

// ---------------------------------------------------------------- 薄める
/** 戦うのに要らない所を落とす。ne は書き換わる */
export function usumeru(ne) {
  if (ne.t !== 'character' || !kuwashiku(ne)) throw new Error('キャラシの形が違う');
  ne.a = ne.a.filter(([k]) => KAWARI.test(k)); ne.c = ne.c.filter((e) => (e.t === 'data' ? na(e) === 'character' : e.t !== 'character' && TAGU.has(e.t)));
  const k = karada(ne), d = kuwashiku(ne); k.c = k.c.filter((e) => ['image', 'common', 'detail', 'buff'].includes(na(e)));
  d.c = d.c.filter((e) => NOKOSU.has(na(e)));
  for (const e of shita(k)) e.c = e.c.filter((x) => x.t === 'data' && !OTOSU.has(na(x)));
  for (const e of ne.c) if (e.t !== 'data') { e.c = []; e.x = e.t === 'chat-palette' ? e.x.split(/[\n\v\f\x1c-\x1e\x85\u2028\u2029]/).map((l) => l.trim()).filter((l) => HANTEI.test(l)).join('\n') : ''; }
  return ne;
}
/** 公開の辞書に無い呪文と品の名を落とす。まだ配っていない物の名だけが、先に読めてしまうのを防ぐ。所持数と刻印の欄は見ない(作る.py と同じ)。aru: { jumon, shina } = 名か番号を受け取り、公開の辞書にあれば true を返す関数。答え: 落とした名 */
function nakiMono(ne, aru) {
  const d = kuwashiku(ne), ochita = new Set(), nokosu = (n, f) => { const e = sagasu(d, n); if (e?.x) e.x = e.x.split('、').filter((s) => { const m = s.slice(s.indexOf('=') + 1).trim(), ok = !s.trim() || f(m); if (!ok) ochita.add(m); return ok; }).join('、'); };
  for (const n of ['呪文', '定着呪文']) nokosu(n, aru.jumon); if (aru.shina) for (const n of ['装備名', '装備中', '手持ち', '装着']) nokosu(n, aru.shina); return ochita;
}

// ---------------------------------------------------------------- NPC設定(役職とNPC設定.md)
/** 編成プリセットの並び。[{ id, name, held, worn, engravings, fixed }]。読み方はアプリと同じにする(12個まで、名前は24字まで、番号の無い物は順番、重なった番号は後ろに _、形の崩れた物は捨てる)。違うと、持ち主が選んだビルドを見つけられない */
export function presets(ne) {
  let l; try { l = JSON.parse(ran(ne, '編成プリセット')); } catch { return []; }
  const mono = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object' && !Array.isArray(x)) : []), aru = (v) => typeof v === 'string' && !!v.trim(), out = [];
  for (const x of mono(l)) {
    const name = aru(x.name) ? [...x.name.replace(/\s+/g, ' ').trim()].slice(0, 24).join('').trim() : ''; if (!name || out.length >= 12) continue; let id = aru(x.id) ? x.id.trim() : `ps-${out.length + 1}`; while (out.some((y) => y.id === id)) id += '_';
    out.push({ id, name, held: mono(x.held).filter((y) => aru(y.token)), worn: mono(x.worn).filter((y) => aru(y.token)), engravings: mono(x.engravings).filter((y) => aru(y.name)), fixed: Array.isArray(x.fixed) ? x.fixed.filter(aru) : [] });
  }
  return out;
}
/** キャラシの NPC設定。何も選んでいなければ全部 null。役職は、一覧から消した物なら消した時の id のまま残す(どの軸に当たるかは、頭脳と画面が yaku.js の kietaOf で引く)。欄は節のすぐ下にある。前の版のアプリで開いたシートでは「基本」の下へ移っているので、そちらも読む。yaku: 役職の一覧(atama/yaku.js)、genri: 行動原理の言葉の表(atama/genri-kotoba.js)、jiku: サブコンセプトの名前の表(atama/sabukon.js。渡さなければ読まない) */
export function npcYomu(ne, { yakuId, ichiOf, mamoruOf }, genri, jiku = null) {
  const s = ko(kuwashiku(ne), 'NPC設定'), f = (n) => (ko(s, n) ?? sagasu(s, n))?.x.trim() ?? '', m = f('守る相手'), b = f('出すビルド'), p = b && presets(ne).find((x) => x.id === b);
  return { yaku: yakuId(f('役職')), ichi: ichiOf(f('立ち位置'))?.id ?? null, mamoru: mamoruOf(m)?.id ?? (m ? m.slice(0, 40) : null), build: p ? { id: p.id, name: p.name } : null, ...(jiku ? jikuKensa(jiku.yomu(f('サブコンセプト'))) : {}), ...genriKensa(genri.yomu(f('行動原理'))) };
}
/** 公開の辞書に無い呪文や、写しから落とした物(ochita)を使う原理を外す。原理の方から名が読めてしまうのを防ぐ。その呪文や品だけが残す物の名(himitsu)も同じ。xml: 出来た写し(武器は、ここに名が在る)。himitsu: 名の Set(kirikae.js の kokai が渡す aru.himitsu の答え。無くてもよい) */
function genriKoukai(npc, xml, aru, ochita, himitsu, { joukenOf, koudouOf }) {
  const yoi = ([n, shu]) => !n || (/^jumon/.test(shu) ? aru.jumon(n) : shu === 'waza' ? aru.jumon(n) || xml.includes(ji(n)) : !ochita.has(n) && !himitsu?.has(n)), kumi = (q) => q.every((j) => yoi([j.n, joukenOf(j.k)?.kata]));
  const l = npc.genri?.filter((g) => [g.moshi, ...(g.mata ?? [])].every(kumi) && yoi([g.suru.n, koudouOf(g.suru.k)?.n]));   // 「または」の組の1つにでも在れば、原理ごと外す。組だけ外すと、違う意味の原理が残る
  if (l?.length) npc.genri = l; else delete npc.genri;
}

/** 個人倉庫にしまった物が在るキャラシか */
export const shimatta = (xml) => /\bname="個人倉庫"[^>]*>\s*[^<\s]/.test(xml);
/** キャラシから写しを作る。答え: { name, hyouji, id, xml, moto: 元の絵の印(無ければ null), npc, tsukazu: ビルドが選んであるのに、付け替えられなかったか }
 *  aru: 公開の辞書で引けるか(上)。nuku(xml): 個人倉庫にしまった物を除く働き(kirikae.js の shimaiNuki)。しまった物が在るのに渡されなければ例外。プリセットに付け替える前に除くので、しまった物を求めるプリセットでも持って来ない。kirikae(xml, プリセットの番号): アプリの付け替え(kirikae.js)。無い時と、付け替えられない時は、今の装備のまま(npc.build は null)。yaku と genri と jiku は npcYomu に渡す */
export async function tsukuru(xml, { aru, nuku = null, kirikae = null, yaku, genri, jiku = null }) {
  if (shimatta(xml)) { if (!nuku) throw new Error('個人倉庫にしまった物を除く働きが無い'); xml = nuku(xml); }
  let ne = yomu(xml), tsukazu = false; const npc = npcYomu(ne, yaku, genri, jiku), name = namae(ne); if (!name) throw new Error('名前が無い');
  if (npc.build) { let r = null; try { r = kirikae?.(xml, npc.build.id) ?? null; } catch (e) { console.warn('[写し] ビルドに付け替えられない', e); } if (r) ne = yomu(r.xml); else { npc.build = null; tsukazu = true; } }
  usumeru(ne); const ochita = nakiMono(ne, aru), e = ekaki(ne)?.x ?? '', u = kaku(ne); genriKoukai(npc, u, aru, ochita, npc.genri ? await aru.himitsu?.() : null, genri);
  return { name, hyouji: hyouji(name), id: await bangou(name), xml: u, moto: /^[0-9a-f]{64}$/.test(e) ? e.slice(0, 16) : null, npc, tsukazu };
}
/** 写しの絵の印を入れ替える */
export function eWo(xml, shirushi) { const ne = yomu(xml), e = ekaki(ne); if (e) e.x = shirushi ?? ''; return kaku(ne); }
export const eNo = (xml) => ekaki(yomu(xml))?.x ?? '';

// ---------------------------------------------------------------- 受け取る所の検査
const sen = (v, n) => (typeof v === 'string' ? [...v.replace(/[\0-\x1f\x7f]/g, ' ').trim()].slice(0, n).join('') : '');
/** 届いた写しが、薄めた後の形そのままかを見る。違えば投げる。答え: { name } */
export function kensa(xml) {
  if (typeof xml !== 'string' || xml.length > OOKISA) throw new Error('写しが大きすぎる'); const ne = yomu(xml), name = namae(ne);
  for (const e of shita(ne)) { if (!TAGU.has(e.t)) throw new Error('知らない節'); for (const [k] of e.a) if (!/^[\w.-]{1,40}$/.test(k)) throw new Error('知らない属性'); }
  const e = ekaki(ne)?.x ?? ''; if (e && !/^[0-9a-f]{64}$/.test(e)) throw new Error('絵の印の形が違う');
  if (!name || name.length > 80) throw new Error('名前が無い'); if (kaku(usumeru(ne)) !== xml) throw new Error('要らない所が残っている'); return { name };
}
const mono = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** 平らな物にする。{ 欄: 数か、はい・いいえか、短い字 } のほかは落とす */
const taira = (o) => Object.fromEntries(Object.entries(o).filter(([k, v]) => /^[a-z]\w{0,11}$/i.test(k) && (typeof v === 'string' || typeof v === 'boolean' || Number.isFinite(v))).slice(0, 12).map(([k, v]) => [k, typeof v === 'string' ? sen(v, 80) : v]));
/** 行動原理 { l, off } を、決めた形と大きさに収める。上に在る原理ほど強いので、入りきらない分は下から落とす。何も無い欄は付けない。
 *  条件の残らない組は捨てて、残った組を前へ送る(1つ目の組が空のままだと、読む時に「いつも」の意味になる)。
 *  どの条件や行動が在るかは見ない。言葉の表は増えていくので、それを見るのはページの方(npcKensa に genri を渡す)にして、記録のサーバーを置き直さなくて済むようにしている */
function genriKensa({ l, off }) {
  const out = []; let nagasa = 1; for (const g of Array.isArray(l) ? l.slice(0, GENRI_HON) : []) { if (!mono(g) || !mono(g.suru) || typeof g.suru.k !== 'string') continue; const [moshi = [], ...mata] = [g.moshi, ...(Array.isArray(g.mata) ? g.mata : [])].map((q) => (Array.isArray(q) ? q.slice(0, JOUKEN_HON) : []).filter(mono).map(taira)).filter((q) => q.length).slice(0, KUMI_HON), x = { ...taira({ ...g, moshi: 0, mata: 0, suru: 0 }), moshi, suru: taira(g.suru) }; if (mata.length) x.mata = mata; else delete x.mata; if ((nagasa += JSON.stringify(x).length + 1) > GENRI_JI) break; out.push(x); }
  const k = (Array.isArray(off) ? off.slice(0, OFF_SU) : []).map((x) => sen(x, 60)).filter(Boolean); return { ...(out.length ? { genri: out } : {}), ...(k.length ? { off: k } : {}) };
}
/** サブコンセプト [{ id: 軸, kaku: [核…] }] を、決めた形と数に収める。選んだ順のまま。核は、1つだけの字や null で届いても、並びにそろえる。何も無ければ、欄ごと付けない。どの軸や核が在るかを見るのは、行動原理と同じくページの方 */
function jikuKensa(l) {
  const out = []; for (const q of Array.isArray(l) ? l : []) { if (out.length >= JIKU_SU) break; if (!mono(q) || typeof q.id !== 'string' || !/^[a-z]{2,20}$/.test(q.id) || out.some((x) => x.id === q.id)) continue; out.push({ id: q.id, kaku: [...new Set((Array.isArray(q.kaku) ? q.kaku : [q.kaku]).map((k) => sen(k, 60)).filter(Boolean))].slice(0, KAKU_SU) }); }
  return out.length ? { jiku: out } : {};
}
/** 届いた NPC設定 から、決めた形の物だけを取り出す。知らない欄(前の版が付けていた動きのメモなど)は落とす。genri: 言葉の表(atama/genri-kotoba.js)を渡すと、知らない条件や行動の原理も落とす。jiku: 名前の表(atama/sabukon.js)を渡すと、知らない軸や核も落とす */
export function npcKensa(v, genri = null, jiku = null) {
  const o = mono(v) ? v : {}, id = (x) => (typeof x === 'string' && /^[a-z]{2,20}$/.test(x) ? x : null), b = o.build, g = { l: o.genri, off: o.off };
  return { yaku: id(o.yaku), ichi: id(o.ichi), mamoru: sen(o.mamoru, 40) || null, build: mono(b) && typeof b.id === 'string' && /^[\w-]{1,60}$/.test(b.id) && sen(b.name, 24) ? { id: b.id, name: sen(b.name, 24) } : null, ...jikuKensa(jiku ? jiku.tadasu(o.jiku) : o.jiku), ...genriKensa(genri ? genri.yomu(g) : g) };
}
