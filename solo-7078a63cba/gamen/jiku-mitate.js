// 編集中のキャラシに合うサブコンセプト(軸と核)の見立てと、その決まり。「NPCとして出す時」のカード(npc-ran.js)と、行動原理の画面(genri-ran.js)が使う。
// キャラシから戦いの始めの場面を1人分だけ組んで、対戦の頭脳と同じ関数(atama/aishou/kaku.js)に渡す。付け替える、駒にする、戦いを始めるのはどれもアプリの関数なので、対戦で頭脳が出す答えと同じになる。
// ここに相手は居ない。軸のうち「敵より先に動く人」だけの物があるので、そこは相手の表(aite.js)の素早さと比べる
// 軸と規則の表は大きい。編集画面を開いた時にだけ、後から読む(genri-ran.js の mitateNo)
import { sonaeru as tsukekae } from '../seki/kirikae.js';
import { erabuJiku, kakuNo, tateKa } from '../atama/aishou/kaku.js';
import { mitate, temochi, erabu, JIKU, KAKU } from '../atama/aishou/jiku-hyou.js';
import { FUTATSU } from '../atama/aishou/kaku-genri.js';
import { FUTATSU_NA, KAKU_MADE, kokuinNo, tsukete } from '../atama/sabukon.js';
import { suitei } from '../atama/suitei.js';
import aite from './aite.js';

const TEKI = Math.min(...aite.map((x) => x.dex).filter(Number.isFinite), 99);   // TEKI: 一番遅い敵の素早さ。頭脳は、敵の誰か1人より先に動けば「先に動く人」と数える
/** 文の初めの1つだけを、短く取り出す。括弧の中は、例や数字の細かい所なので外す。短すぎる時は、次の文まで */
const mijikaku = (t) => { const l = String(t ?? '').replace(/[(（][^()（）]*[)）]/g, '').split('。').map((x) => x.trim()).filter(Boolean); if (!l.length) return ''; const s = l[0] + '。', f = s + (l[1] ?? '') + '。'; return s.length < 20 && l[1] && f.length <= 50 ? f : s; };
/** 軸の1行の説明 */
export const nani = (id) => mijikaku(JIKU.find((j) => j.id === id)?.nani);
/** 核の1行の一言(どう動くか) */
export const hitokoto = (id) => { const k = KAKU.find((x) => x.id === id); return k?.hitokoto ?? mijikaku(k?.hakobi); };
/** 決まりの組(sabukon.js の demoto の kagi)の、使い方の全文。k- は核、a- は軸だけ、f- は2つの軸を一緒に使う時 */
export function tsukaikata(kagi) {
  const t = kagi[0], m = kagi.slice(2), l = FUTATSU_NA.find((x) => x[0] === m)?.[1] ?? [], s = String((t === 'k' ? KAKU.find((k) => k.genri === m)?.hakobi : t === 'a' ? JIKU.find((j) => j.id === m)?.nani : FUTATSU.find((f) => f.jiku.length === l.length && f.jiku.every((j) => l.includes(j)))?.wake) ?? '').trim();
  return s && !/[。)）]$/.test(s) ? s + '。' : s;
}

/** 用意する。見分け方は seki/mitsukeru.js の物を渡す(ブラウザと Node の両方で動く)。答え: (キャラシ, 出すビルドの id, 選んだ役職の id) → 見立て
 *  見立て = { yaku: 役職の id(選んでいなければ、頭脳と同じ見立て),
 *            l: 選べる軸の全部 [{ id, toku, kaku: [選べる核の id…], hajime: [軸を入れた時に、初めから入る核] }]。手持ちで成り立つ軸が得の大きい順に並び、後ろに、核だけは持っている軸(toku 0)が付く。
 *               核も得の大きい順で、後ろに、見立てが薦めない残りの手持ちが付く。だから、kaku に無い核は、定着も装備もしていない物だけ。
 *               hajime は、おまかせがその軸で選ぶのと同じ物(見立てが薦める核の、上から KAKU_MADE 個)。見立てが1つも薦めない軸では空,
 *            jidou: おまかせの時に頭脳が使う軸 [{ id, kaku: [核の id…] }],
 *            bun(文): 持っていない呪文の名を落とした文,
 *            kimari(選んだ並び [{ id, kaku }]。空ならおまかせ): { l: 決まり, off: 核の決まりと重なるので切れる、呪文の決まりの id } } */
export async function sonaeru({ load, cls, obj, fn }) {
  const [sheet, kakoi, jisho, zoukan, yomi, kara, kata] = await Promise.all(['sheet', 'kakoi', 'jisho', 'zoukan', 'kisokuYomi', 'karaBa', 'jumonKata'].map(load)), [R] = await Promise.all([fn(yomi, 0, 'Promise.all')(), obj(jisho, 'ready', 'spells', 'items').ready()]);
  const akeru = fn(sheet, 1, '.parseXml(', '.owner=``'), shimeru = fn(sheet, '.instance.delete(', '.children'), tsutsumu = fn(kakoi, 'finally'), koma = fn(zoukan, 'abilities:{str:', 'learnedSpells:'), shina = fn(jisho, '.items(),'), jumon = fn(jisho, '.spells(),'), hirou = fn(jisho, 3, '.matchAll(', 'JSON.stringify('), ba = fn(kara, 0, 'triggerQueue:[]'), engineNo = fn(kata, 1, 'castMinutes', '.extraCost=');
  const kae = await tsukekae({ load, cls, obj, fn }).catch((e) => { console.warn('[無人バトル] 付け替えの用意ができない', e); return null; }); let ban = 0;
  /** 呪文の名前 → 辞書の定義。隠してある呪文も引ける */
  const hon = obj(jisho, 'ready', 'spells', 'items'), naOf = new Map(Object.values(hon.bundledSpells?.() ?? jumon()).map((d) => [d.name, d]));
  /** 文の中の《呪文》のうち、本人が持っていない物(aru が偽)を落とす。どれでもよい並び(《A》や《B》、《A》か《B》)なら、持っている方だけを残す。1つも持っていない時も、隠してある呪文の名は書かない。略した名や装備の名は、辞書の呪文に無いので触らない */
  const otosu = (t, aru) => String(t ?? '').replace(/《[^《》]+》(?:[やか]《[^《》]+》)*/g, (m) => {
    const l = [...m.matchAll(/([やか]?)《([^《》]+)》/g)].map(([, tsunagi, na]) => ({ tsunagi, na, d: naOf.get(na) })), motsu = l.filter((x) => !x.d || aru(x.d)), nokoru = motsu.length ? motsu : l.filter((x) => hon.isPublicSpell?.(x.d.id) !== false);
    return nokoru.length === l.length ? m : nokoru.map((x, i) => (i ? x.tsunagi : '') + `《${x.na}》`).join('') || '呪文';
  }).replace(/\[([^[\]]+)\]/g, (m, na) => { const d = naOf.get(na); return d && !aru(d) && hon.isPublicSpell?.(d.id) === false ? '特定の呪文の効果' : m; });   // [名] は、付いている効果。呪文と同じ名の物がある
  /** キャラシ → 戦いの始めの { s, A, kokuin: 着けている刻印 } */
  function bamen(xml) {
    let kokuin = []; const it = shina(), sp = jumon(), a = tsutsumu(() => { const g = akeru(xml); if (!g) return null; try { kokuin = kokuinNo(g.detailDataElement?.getFirstElementByName('刻印')?.value); return structuredClone(koma(g, 50, 'pc', it, sp)); } finally { shimeru(g); } }); if (!a) throw new Error('キャラシを駒にできない');
    Object.assign(a, { id: 'mitate' + ++ban, side: 'pc', isPc: true, hp: { now: a.hp.max, max: a.hp.max }, mp: { now: a.mp.max, max: a.mp.max } });
    const s0 = ba(), spells = [...hirou(a.spells ?? [], (a.equipment ?? []).map((e) => it[e.item?.id]).filter(Boolean), sp)].map((id) => engineNo(sp[id])), s = R.engine.resolve(s0, { type: 'combatStart', board: s0.board, participants: [a], surprisingSide: null, openingCastSides: [], spells }, { rng: { die: () => 1 } }).newState, A = s.actors[a.id];
    if (!s.inCombat || !A) throw new Error('戦いの始めの場面を作れない'); return { s, A, kokuin };
  }
  return (xml, build = '', yakuId = null) => {
    let x = xml; if (build) try { x = kae?.(xml, build)?.xml ?? xml; } catch (e) { console.warn('[無人バトル] ビルドに付け替えられない。今の装備で見立てる', e); }   // 付け替えられない時は、対戦でも今の装備のまま出る
    const { s, A, kokuin } = bamen(x), yaku = yakuId ?? suitei({ m: R }, s, A), hayai = (A.speed ?? A.dex) >= TEKI, teki = 'teki', S = { ...s, actors: { ...s.actors, [teki]: { id: teki, side: 'foe', summoner: null } }, round: { ...s.round, order: hayai ? [A.id, teki] : [teki, A.id] } };
    const e = erabuJiku(S, A, null, yaku), motsu = (A.equipment ?? []).filter((q) => q.item && !q.stowed).map((q) => q.item), koku = (d) => /^engraving:/.test(d.id ?? ''), l = mitate(temochi(S, A, { hin: motsu.filter((d) => !koku(d)), kokuin: motsu.filter(koku), hayai, tank: tateKa(yaku) }));
    if (erabu(l).map((q) => q.id + q.toku).join() !== e.mieru.map((q) => q.id + q.toku).join()) console.warn('[無人バトル] 軸の並びが、頭脳の見立てと違う', erabu(l).map((q) => q.id), e.jiku);   // kaku.js の数え方が変わった時に気付くため
    // 見立ては、得の小さい核、役職に合わない核、ほかの核と食い違う核を並べない。それでも、持っている核なら決まりは働くので、後ろに足して選べるようにする
    const susume = (id) => l.find((q) => q.id === id)?.kaku.map((k) => k.id) ?? [], te = new Set([...(A.spells ?? []), ...motsu.map((d) => d.id), ...kokuin]), oboe = new Set([...te, ...(A.learnedSpells ?? [])]), kakuL = (id) => { const mae = susume(id); return [...mae, ...KAKU.filter((k) => k.jiku === id && te.has(k.id) && !mae.includes(k.id)).map((k) => k.id)]; };
    const zenbu = [...l, ...JIKU.filter((j) => !l.some((q) => q.id === j.id) && kakuL(j.id).length).map((j) => ({ id: j.id, toku: 0 }))].map((q) => ({ id: q.id, toku: q.toku, kaku: kakuL(q.id), hajime: susume(q.id).slice(0, KAKU_MADE) }));
    return { yaku, hayai, l: zenbu, jidou: e.mieru.map((q) => ({ id: q.id, kaku: q.kaku.map((k) => k.id) })), bun: (t) => otosu(t, (d) => oboe.has(d.id)), kimari(jiku) { const v = kakuNo(S, A, jiku?.length ? { jiku: tsukete(jiku, kokuin) } : null, yaku); return { l: v.l, off: v.off }; } };
  };
}
