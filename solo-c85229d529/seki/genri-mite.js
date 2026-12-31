// 自分のキャラもAIに任せる対戦で、自分のキャラのターンに働いた行動原理を、1ターンずつまとめる。裏の頁の進行役(shinko.js)が、手が通るたびに mita() を呼び、表の頁(gamen/genri-ban.js)が S.genri を読んで出す。
// 頭脳は1手ごとに、条件のそろった原理へ「守った・守れなかった・まだ決まらない」を付けて答える(atama.js の think の genri)。
import * as K from '../atama/genri-kotoba.js';
import { demoto } from '../atama/sabukon.js';
import { okuMade } from '../atama/oku.js';
import { na } from '../gamen/tachie.js';

const kumiOf = (g) => K.koudouOf(g.suru.k)?.kumi;
/** 同じターンの中の、2つの答えを1つにする。「しない」は1度でも破れば守れなかった、立つ所と残す物は一番新しい答え(ターンを終える時に決まる)、ほかは1度でもすれば守った */
export const awaseru = (mae, ima, g) => (g.tsuyo === 0 ? mae !== false && ima !== false : /^(ichi|nokosu)$/.test(kumiOf(g)) ? ima : mae === true || ima);
/** 見せる順の重さ。自分で足した物、守れなかった「必ず」、した事、これからする「必ず」、守れなかった「なるべく」、これからする「なるべく」、立つ所と残す物の順 */
export const omosa = (x) => { const tatsu = /^(ichi|nokosu)$/.test(x.kumi) || x.tsuyo === 0; return (x.moto === 'jibun' ? 100 : 0) + (x.mamotta === false ? (x.tsuyo === 2 ? 40 : 80) : x.mamotta ? (tatsu ? 10 : 75) : x.tsuyo === 3 ? 70 : tatsu ? 20 : 30); };
/** 同じ動きの行のうち、出す方が先に来る順。自分で足した物、強い方(「必ず」)、先に出てきた方 */
const ueda = (a, b) => (b.moto === 'jibun') - (a.moto === 'jibun') || b.tsuyo - a.tsuyo || a.jun - b.jun;
/** 出す物を、重い方から kazu 個選ぶ。条件や強さ(必ず、なるべく)だけが違って、する事も印も同じ物は、1つにまとめる。並びは、自分で足した物が先で、後は出てきた順。守った印が付いても、並びは動かさない */
export function erabu(l, kazu) {
  const m = new Map(); for (const x of [...l].sort(ueda)) { const k = x.suru.replace(/^(?:必ず|なるべく)/, '') + x.mamotta; if (!m.has(k)) m.set(k, x); }
  return [...m.values()].sort((a, b) => omosa(b) - omosa(a) || a.jun - b.jun).slice(0, kazu).sort((a, b) => (b.moto === 'jibun') - (a.moto === 'jibun') || a.jun - b.jun);
}

/** 原理1本の文 { suru: する事, moshi: 条件, wake: どこの決まりか }。名前は、その戦いの呪文と装備から引く */
export function bunNo({ genri: g, moto, na: donna }, st, A) {
  const ju = (n) => st.spells?.[n]?.name, waza = (n) => { const l = /^(使用|使う|食べる|飲む|投げつける)$/.test(n) ? (A?.equipment ?? []).filter((e) => JSON.stringify(e.item?.rules?.activated ?? []).includes(`"${n}"`)).map((e) => e.item.name) : []; return l.length ? l.join('か') : `〈${n}〉`; };
  const oku = (s) => okuMade(s.k === 'ju' ? st.spells?.[s.n] : (A?.equipment ?? []).flatMap((e) => e.item?.rules?.activated ?? []).find((a) => a.name === s.n));
  const C = { oku, hp: (n) => !!st.spells?.[n]?.extraCost?.hpExpr, jumon: (n) => `《${ju(n) ?? n}》`, buki: (n) => n, nouryoku: waza, waza: (n) => (ju(n) ? `《${ju(n)}》` : n) };
  return { suru: K.bunKoudou(g, C).replace(/その(敵|味方)/g, '$1'), moshi: g.moshi.length ? `もし${K.bunMoshi(g, C)}なら` : 'いつも', wake: moto === 'jibun' ? '自分で足した動き' : moto === 'jiku' ? `《${donna}》の決まり` : moto === 'kaku' ? `${((d) => d?.na || (d?.jumon && ju(d.jumon) ? `《${ju(d.jumon)}》` : 'サブコンセプト'))(demoto(g.id))}の決まり` : `${donna}の決まり` };   // 条件を並べて出さない所では、「その敵」が誰か分からないので「敵」と書く
}

/** S.genri = { no: 変わるたびに増える数, ban: どのターンか, na: キャラの名, l: [{ kagi, moto, tsuyo, kumi, mamotta: true 守った・false 守れなかった・null これから, jun, suru, moshi, wake }] } を保つ。me(): 自分の駒の id */
export function miteNo({ S, me }) {
  let ban = null, l = new Map(), no = 0, na_ = '', kai = 0, waga = false;   // kai: 自分のターンの数。waga: 自分のターンの途中か
  const dasu = () => { S.genri = { no: ++no, ban, na: na_, l: [...l.values()].map(({ genri, ...x }) => x) }; };
  /** ターンが終わっても決まらなかった物(途中で条件が外れた物)は、出さない */
  const shimeru = () => { let n = 0; for (const [k, x] of l) if (x.mamotta === null) { l.delete(k); n++; } return n > 0; };
  /** 誰かの手が通った後に呼ぶ。st は選んだ時の場面、d は誰の何の手か、r は頭脳の答え */
  function mita(st, d, r) {
    if (d.actorId !== me()) { if (d.kind === 'turn') { waga = false; if (shimeru()) dasu(); } return; } if (d.kind === 'turn' && !waga) { waga = true; kai++; } if (!r?.genri) return;
    const jibun = d.kind === 'turn' || d.kind === 'pre', koko = d.kind === 'pre' ? 'pre' : d.kind === 'turn' ? kai : null, owari = d.kind === 'turn' && r.intents?.some((x) => x.type === 'endTurn'), A = st.actors[d.actorId], okuri = r.intents?.every((x) => /^(pass|decline|skip)/.test(x.type)), atarashii = koko !== null && koko !== ban;
    if (owari) waga = false; if (atarashii && !r.genri.length) return; let hon = null, kawatta = false; const nakami = (g) => { hon ??= new Map(S.atama?.genri?.({ state: st, actorId: d.actorId, npc: S.npc ?? {} }).map((x) => [x.moto + '/' + x.id, x])); return hon.get(g.moto + '/' + g.id); }, ima = atarashii ? new Map() : l, aru = new Set();
    for (const g of r.genri) {
      const kagi = g.moto + '/' + g.id, mae = ima.get(kagi), m = g.mamotta ?? null; aru.add(kagi); if (m === null && !jibun) continue;
      // 「しない」を守っただけの物は、自分で足した物でなければ出さない。ターンの外では、見送った時の「守った」と、守れなかった「なるべく」も同じ
      if (!mae && g.moto !== 'jibun' && m === true && (g.tsuyo === 0 || !jibun && okuri) || !jibun && m === false && g.moto !== 'jibun' && g.tsuyo !== 3) continue;
      if (mae) { const x = awaseru(mae.mamotta, m, mae.genri); if (x !== mae.mamotta) { mae.mamotta = x; kawatta = true; } continue; }
      const x = nakami(g); if (!x) continue; ima.set(kagi, { kagi, moto: g.moto, tsuyo: g.tsuyo, kumi: kumiOf(x.genri), mamotta: m, jun: ima.size ? Math.max(...[...ima.values()].map((q) => q.jun)) + 1 : 0, genri: x.genri, ...bunNo(x, st, A) }); kawatta = true;
    }
    if (atarashii) { if (!kawatta) return; ban = koko; na_ = na(A?.name); l = ima; }
    if (jibun) for (const [k, x] of l) if (x.mamotta === null && !aru.has(k)) { l.delete(k); kawatta = true; }   // 条件が外れた物は下げる
    if (owari && shimeru()) kawatta = true; if (kawatta) dasu();
  }
  /** 対戦の途中で、本人がキャラシを直した後に呼ぶ。無くなった決まりと、中身の替わった決まりを下げる。新しい決まりは、次の手から並ぶ */
  function kaeta(st) {
    const id = me(); if (!st?.actors?.[id]) return; const ima = new Map((S.atama?.genri?.({ state: st, actorId: id, npc: S.npc ?? {} }) ?? []).map((x) => [x.moto + '/' + x.id, x])); let n = 0;
    for (const [k, x] of l) { const y = ima.get(k); if (!y || y.tsuyo !== x.tsuyo || JSON.stringify(y.genri) !== JSON.stringify(x.genri)) { l.delete(k); n++; } } if (n) dasu();
  }
  return { mita, kaeta };
}
