// 本人が選んだサブコンセプト(npc.jiku)か、手持ちの見立てから、軸と核を決めて、その決まりを組む。対戦の頭脳(genri.js)と、編集画面の見立て(site/gamen/jiku-mitate.js)が使う
import { mitate, temochi, erabu } from './jiku-hyou.js';
import { senGenri, herasu } from './kaku-genri.js';
import { jikuNoGenri } from '../jiku.js';
import { JIDOU } from '../genri-kotoba.js';
import { tadasu, kakuNa, demoto, KAKU_MADE } from '../sabukon.js';
import { kietaOf } from '../yaku.js';
const oboe = new Map(), KOKU = { 'kokuin:簡易接触起動刻印:閃結': /flashknotGrant/ };
/** 前で受け止める役職か(見立てが、受ける物を核に数える人) */
export const tateKa = (yaku) => /^(vanguard|warden|draintank)$/.test(yaku ?? '');
const koku = (d) => /^engraving:/.test(d.id ?? ''), motsu = (A) => (A.equipment ?? []).filter((e) => e.item && !e.stowed).map((e) => e.item), hinNo = (A) => motsu(A).filter((d) => !koku(d)), kokuinNo = (A) => motsu(A).filter(koku);
/** 軸と核を決める。yaku は今の役職(消した役職は、代わりの役職に直した物)。
 *  戻り: { kumi: [{ id: 軸, kaku: [核…] }] 先に在る物ほど優先, jiku と kaku: それを平らにした物, jidou: おまかせか, mieru: おまかせの時の、見立ての中身 }
 *  本人が選んだ物が先。空でも、消した役職(ブラッドメイジなど。yaku.js の KIETA)を選んだままの人は、それに当たる軸を、見立てが薦める核と一緒に選んだ物とする */
export function erabuJiku(s, A, npc, yaku) {
  const dasu = (kumi, jidou, mieru = []) => ({ kumi, jiku: kumi.map((q) => q.id), kaku: [...new Set(kumi.flatMap((q) => q.kaku))], jidou, mieru }), l = tadasu(npc?.jiku); if (l.length) return dasu(l, false);
  const o = s.round?.order ?? [], hayai = o.length > 0 && Object.values(s.actors).some((b) => b.side !== A.side && !b.summoner && o.indexOf(b.id) >= 0 && o.indexOf(A.id) >= 0 && o.indexOf(A.id) < o.indexOf(b.id));
  const zenbu = mitate(temochi(s, A, { hin: hinNo(A), kokuin: kokuinNo(A), hayai, tank: tateKa(yaku) })), kakuNo = (q) => (q?.kaku ?? []).slice(0, KAKU_MADE).map((k) => ({ id: k.id, na: k.na }));
  const kieta = kietaOf(npc?.yaku)?.jiku; if (kieta) return dasu([{ id: kieta, kaku: kakuNo(zenbu.find((q) => q.id === kieta)).map((k) => k.id) }], false);
  const m = erabu(zenbu).map((q) => ({ id: q.id, na: q.na, toku: q.toku, kaku: kakuNo(q) })); return dasu(m.map((q) => ({ id: q.id, kaku: q.kaku.map((k) => k.id) })), true, m);
}
const SEME = /"type":"(damage|volley|normalAttack|weaponDamage)"/, kwNa = (d) => (Array.isArray(d.keywords) ? d.keywords.map((k) => k?.name ?? k) : [d.keywords ?? '']).join(' ');
/** 本人が選んだ核の分を足す。攻める呪文の核は、なるべく唱える。kumi: 軸と核の並び、aru(核の id): その呪文を持っているか */
const omoNi = (l, kumi, s, aru) => {
  l = l.filter((g) => !(/^k-yakiuchi-.*-2$/.test(g.id))).map((g) => (g.id === 'k-kurabo-2' ? { ...g, moshi: g.moshi.filter((j) => j.k !== 'teki.kyori') } : g));
  kumi.forEach((q, i) => q.kaku.forEach((id, n) => { const d = aru(id) && s.spells[id]; if (!d || !SEME.test(JSON.stringify([d.effect, d.modes])) || /消尽|凝集|瞬唱/.test(kwNa(d))) return; l.push({ id: 'k-yori-' + id, on: true, tsuyo: 2, moshi: [], suru: { k: 'ju', n: id, to: 'foe' }, kj: 10 * i + n, kaku: id }); }));
  return l;
};
/** 核の決まり。戻り: { l: 決まり(kj と kaku は kaku-genri.js の senGenri), off: 重なるので切る、呪文の決まりの id, na: 決まりの id → 画面に出す名, e: erabuJiku の答え } */
export function kakuNo(s, A, npc, yaku) {
  const o = s.round?.order ?? [], k = `${A.id}|${(A.spells ?? []).join()}|${(A.equipment ?? []).map((e) => e.item?.id).join()}|${yaku}|${npc?.yaku ?? ''}|${JSON.stringify(npc?.jiku ?? 0)}|${o.join()}`; let v = oboe.get(k); if (v) return v;
  v = { l: [], off: [], na: new Map(), e: null }; try {
    const e = v.e = erabuJiku(s, A, npc, yaku); if (!e.jidou || JIDOU.kakuOmakase) {
      const defs = (A.spells ?? []).map((id) => s.spells[id]).filter(Boolean), kt = JSON.stringify(kokuinNo(A).map((d) => [d.standing, d.activated])), shina = [...hinNo(A).map((d) => d.name), ...e.kaku.filter((k) => /^kokuin:/.test(k) && (KOKU[k] ?? /(?!)/).test(kt))], r = senGenri({ kumi: e.kumi, defs, shina, jikuNoGenri });
      const l = herasu(e.jidou ? r.l : omoNi(r.l, e.kumi, s, (id) => (A.spells ?? []).includes(id))); v = { l, off: r.off, na: new Map(l.map((g) => [g.id, s.spells[g.suru?.n]?.name ?? (g.kaku ? kakuNa(g.kaku) : demoto(g.id)?.na) ?? ''])), e };
    }
  } catch (x) { globalThis.console?.warn?.('核の決まりを読めない', x?.message); } if (oboe.size > 60) oboe.clear(); oboe.set(k, v); return v;
}
