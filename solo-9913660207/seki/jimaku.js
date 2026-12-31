// 字幕の中身。AIに任せた対戦で、誰が何をするかと、その結果を、短い字にする。裏の頁の進行役(shinko.js)が、手を動かす前に te()、演出が静まった後に kekka() を呼び、表の頁(gamen/jimaku.js)が S.jimaku を読んで出す。
//   S.jimaku = { no: 変わるたびに増える数, te: 何手目か, dare, gawa: 'pc' | 'foe', nani, aite: [{ na, gawa }], hoka: 名を出さない相手の数(「ほか2人」など), sub: [{ dare, gawa, nani }], owari: ターンが終わったか }
// 結果は、手を動かす前と静まった後の場面の差から作る。どの呪文でも同じやり方で、呪文ごとの決まりは持たない
import { na } from '../gamen/tachie.js';

const KAZU = 4, NAMAE = 2;   // 2行目に並べる数と、1行目に名を出す相手の数
const gawa = (a) => (a.side === 'foe' ? 'foe' : 'pc'), down = (a) => !!(a.dead || a.incapacitated), hanareta = (a) => !!(a.isolated || a.banished);
const shouheki = (a) => (a.barriers ?? []).reduce((n, b) => n + (Number(b.remaining) || 0), 0);
/** 付いている状態の名 → [数の合計, 1つ分の数]。装備や刻印の、ずっと働いている物は数えない。同じ名の状態が2つ並んでいる時(1つの呪文が2つに分けて付ける物)は、字に出す数は1つ分 */
const joutai = (a) => { const m = new Map(); for (const e of a.effects ?? []) if (!e.standing && !e.suspended && /^\[.+\]$/.test(e.name ?? '')) { const n = Number(e.stacks) || 1, [wa, hitotsu] = m.get(e.name) ?? [0, 0]; m.set(e.name, [wa + n, Math.max(hitotsu, n)]); } return m; };
const utsusu = (a) => ({ hp: a.hp?.now ?? 0, mp: a.mp?.now ?? 0, tei: a.resist?.current ?? 0, sho: shouheki(a), jou: joutai(a), down: down(a), hanareta: hanareta(a) });
const fugou = (n) => (n > 0 ? '+' : '') + n;

/** 手1つ分の { nani, aite: 駒のidの並び, aruku: 歩くだけか }。字にしない手(見送り、選ぶだけの答え、ターンの終わり)は null */
export function teNo(st, its, id) {
  const it = its.at(-1), A = st.actors[id];
  switch (it?.type) {
    case 'cast': return { nani: `《${st.spells?.[it.spellId]?.name ?? it.spellId}》`, aite: [...(it.targets ?? []), it.attackTarget].filter(Boolean) };
    case 'attack': { const k = it.attack, w = A?.weapons?.find((x) => x.id === k.weaponId)?.name ?? '', b = /『([^』]+)』/.exec(w)?.[1] ?? w; return { nani: (b ? b + 'で' : '') + (k.heavySwing ? '賭けの一撃' : '攻撃'), aite: [k.targetId] }; }
    case 'move': return { nani: it.sprint ? '全力移動' : its.some((x) => x.action === 'disengage') || it.disengage ? '離脱して移動' : '移動', aite: [], aruku: true };
    case 'activate': {   // 道具は「○○を飲む」、能力は名前
      const e = A?.effects?.find((x) => x.id === it.effectId), n = e?.activated?.[it.index ?? 0]?.name ?? e?.name ?? ''; if (!n) return null;
      return { nani: /^(使用|使う|食べる|飲む|投げつける)$/.test(n) ? `${e.name}を${n}` : `〈${n}〉`, aite: it.targets ?? [] };
    }
    case 'limitCast': return { nani: '限界詠唱', aite: [] };
    case 'action': return it.action === 'gatherMana' ? { nani: '魔力収集', aite: [] } : null;
    case 'endTurn': return it.last ? { nani: '最後尾に回る', aite: [], aruku: true } : null;
    case 'dodge': return { nani: '回避', aite: [] };
    case 'martialDefense': return { nani: '体術防御', aite: [] };
    case 'shield': return { nani: '盾', aite: [] };
    case 'powerContest': return { nani: '威力対抗', aite: [] };
    case 'opportunityAttack': return { nani: '機会攻撃', aite: [] };
    default: return null;
  }
}

/** 場面の差を、駒ごとの短い字にする。mae は utsusu の控え { koma: Map, log: 記録の行の数 }、id は手を打った駒、aite はその相手。
 *  yatta は、手か割り込みをした駒(払ったMPは、結果に数えない)。kaita は、もう字幕に出ている名(同じ名の状態が付いただけなら、2度書かない) */
export function sa(mae, st, id, aite = [], yatta = [id], kaita = []) {
  const l = [], gyou = (st.log ?? []).slice(mae.log).map((x) => x.text ?? '');
  for (const a of Object.values(st.actors)) {
    const b = mae.koma.get(a.id), i = utsusu(a), v = []; if (!b) continue;
    const hp = i.hp - b.hp, sho = i.sho - b.sho, mp = i.mp - b.mp;
    if (hp) v.push(fugou(hp)); if (sho) v.push('障壁 ' + fugou(sho)); if (mp > 0 || mp < 0 && !yatta.includes(a.id)) v.push('MP ' + fugou(mp));
    for (const [n, [wa, k]] of i.jou) if (wa > (b.jou.get(n)?.[0] ?? 0) && !(k === 1 && kaita.includes(`《${n.slice(1, -1)}》`))) v.push(k > 1 ? `${n}×${k}` : n);
    if (i.hanareta && !b.hanareta) v.push('戦場を離れた'); else if (i.down && !b.down) v.push('倒れた'); else if (b.hanareta && !i.hanareta) v.push('戻った');
    if (!v.length && i.tei < b.tei) v.push('術式抵抗 ' + (i.tei - b.tei));
    if (v.length) l.push({ id: a.id, dare: na(a.name), gawa: gawa(a), nani: v.join(' '), omo: aite.includes(a.id) ? 0 : hp ? 1 : a.id === id ? 3 : 2 });
  }
  l.sort((p, q) => p.omo - q.omo);
  if (!l.some((x) => x.omo === 0)) { const s = gyou.some((t) => /が相殺された/.test(t)) ? '相殺された' : gyou.some((t) => /に0点/.test(t)) ? '0点' : gyou.some((t) => /攻撃は外れた/.test(t)) ? '外れた' : ''; if (s) l.unshift({ dare: '', gawa: '', nani: s }); }
  return l.map(({ omo, id: k, ...x }) => (l.length === 1 && k === id && yatta.length === 1 ? { ...x, dare: '' } : x));   // 自分だけに起きた事には、1行目と同じ名を書かない
}

/** 相手の並びの書き方。片方の全員に向けた手は「味方全員」「敵全員」、3人を越える時は、2人の名と「ほか2人」 */
export function aiteNo(st, id, ids) {
  const a = st.actors[id], l = [...new Set(ids)].map((x) => st.actors[x]).filter((x) => x && (x !== a || ids.length > 1)), koko = (g) => Object.values(st.actors).filter((x) => gawa(x) === g && !x.summoner && !x.summonKind && !down(x) && !hanareta(x));
  if (l.length > 1) for (const g of ['pc', 'foe']) if (l.every((x) => gawa(x) === g) && koko(g).every((x) => l.includes(x))) return { aite: [{ na: g === 'pc' ? '味方全員' : '敵全員', gawa: g }], hoka: '' };
  const n = l.length > NAMAE + 1 ? NAMAE : l.length; return { aite: l.slice(0, n).map((x) => ({ na: na(x.name), gawa: gawa(x) })), hoka: l.length > n ? `ほか${l.length - n}${l.slice(n).every((x) => gawa(x) === 'pc') ? '人' : '体'}` : '' };
}

export function jimakuNo({ S, log = () => {} }) {
  let no = 0, kazu = 0, ima = null, mae = null, modosu = null, wari = [], kekka_ = null;   // ima: 出している1行目、mae: 手を動かす前の控え、modosu: 手が通らなかった時に戻す物
  const mamoru = (f) => (...a) => { try { return f(...a); } catch (e) { log('字幕', String(e?.stack ?? e).slice(0, 300)); return ''; } };   // 字幕の誤りで、対戦を止めない
  const dasu = () => { S.jimaku = ima ? { no: ++no, ...ima, sub: kekka_ ? [...wari.slice(0, Math.max(1, KAZU - kekka_.length)), ...kekka_].slice(0, KAZU) : wari.slice(-KAZU) } : { no: ++no, te: 0 }; };
  const hikaeru = (st) => { mae = { koma: new Map(Object.values(st.actors).map((a) => [a.id, utsusu(a)])), log: st.log?.length ?? 0 }; };
  return {
    /** 手を動かす前に呼ぶ。返すのは、間の置き方('te' 普通の手、'aruku' 歩くだけ、'wari' 割り込み、'' 字にしない手) */
    te: mamoru((st, d, its) => {
      const t = teNo(st, its, d.actorId), a = st.actors[d.actorId]; modosu = null;
      if (!t || !a) { if (d.kind === 'turn' && its.some((x) => x.type === 'endTurn') && ima) { ima = { ...ima, owari: true }; dasu(); } return ''; }
      const kiri = { ima, mae, wari, kekka_ }; modosu = () => { ({ ima, mae, wari, kekka_ } = kiri); dasu(); };
      if (ima && !ima.owari && d.kind !== 'turn' && d.kind !== 'pre') { const m = wari.at(-1); wari = m?.id === d.actorId ? [...wari.slice(0, -1), { ...m, nani: m.nani + ' ' + t.nani, l: [...m.l, t.nani] }] : [...wari, { id: d.actorId, dare: na(a.name), gawa: gawa(a), nani: t.nani, l: [t.nani] }]; kekka_ = null; dasu(); return 'wari'; }
      ima = { te: ++kazu, id: d.actorId, saki: t.aite, dare: na(a.name), gawa: gawa(a), nani: t.nani, ...aiteNo(st, d.actorId, t.aite), owari: false }; wari = []; kekka_ = null; hikaeru(st); dasu(); return t.aruku ? 'aruku' : 'te';
    }),
    /** 演出が静まった後に呼ぶ。1つの手に1度だけ、結果を足す */
    kekka: mamoru((st) => { if (!ima || !mae || kekka_ || !st?.actors) return; kekka_ = sa(mae, st, ima.id, ima.saki, [ima.id, ...wari.map((x) => x.id)], [ima.nani, ...wari.flatMap((x) => x.l)]); if (kekka_.length) dasu(); }),
    /** 手が通らなかった時に、出した字幕を戻す */
    torikesu: mamoru(() => { modosu?.(); modosu = null; }),
    tojiru: mamoru(() => { if (ima && !ima.owari) { ima = { ...ima, owari: true }; dasu(); } }),
  };
}
