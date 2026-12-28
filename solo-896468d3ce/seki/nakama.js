// 味方に出せる、ほかの参加者のPC。提出されたキャラシから、戦うのに要る所だけを抜いた写しで、味方の札/作る.py が作る。
// 置いてない時(公開の許可がまだの時など)は空になり、味方は荷物のNPCだけになる
const HERE = new URL('../nakama/', import.meta.url), at = (f) => (f ? new URL(f, HERE).href : null);
let list = null;
/** [{ id, name, e: 絵の在りか(無ければ null), kao: 顔の場所, moto: 元の絵の印 }] */
export async function ichiran() {
  if (list) return list;
  try { const r = await fetch(at('ichiran.json')); if (r.status === 404) return (list = []); if (!r.ok) throw new Error(r.status); const j = await r.json(); return (list = (j?.v === 1 && Array.isArray(j.list) ? j.list : []).map((x) => ({ ...x, e: at(x.e) }))); } catch (e) { console.warn('[無人バトル] 味方の札を読めない', e); return []; } // 読めなかった時は、次に呼ばれた時にもう一度読む
}
const hira = (s) => String(s ?? '').normalize('NFKC').replace(/\([^)]*\)\s*$/, '').replace(/\s/g, '');
/** 自分が提出したPCを除いた並び。味方に出せるのは、ほかの参加者のPCだけ。自分のキャラと同じ名前の札を外す */
export async function hoka(jibun = []) { const na = new Set(jibun.map(hira)); return (await ichiran()).filter((x) => !na.has(hira(x.name))); }
/** 同じ名前のPCの札。自分のシートに絵が無い時に、立ち絵だけ借りる。無ければ null */
export const onaji = async (name) => (await ichiran()).find((x) => x.e && hira(x.name) === hira(name)) ?? null;
/** その絵の、目で測った顔の場所 [左右, 上下, 頭の高さ]。hash は絵の中身の印。知らない絵なら null */
export const kaoOf = async (hash) => (hash ? (await ichiran()).find((x) => x.moto && hash.startsWith(x.moto))?.kao ?? null : null);
/** 1人分のシートと絵。無ければ null */
export async function fuda(id) {
  const x = (await ichiran()).find((y) => y.id === id); if (!x) return null; const r = await fetch(at(id + '.xml')); if (!r.ok) throw new Error('味方の札が無い: ' + id);
  let blob = null; if (x.e) try { const q = await fetch(x.e); if (q.ok) blob = await q.blob(); } catch { /* 絵が無くても戦える */ }
  return { ...x, xml: await r.text(), blob };
}
