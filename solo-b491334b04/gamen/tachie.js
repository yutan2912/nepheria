// 人の立ち絵の取り方。始める画面(hajime.js)と、結果の画面を出す所(seki/pl-boot.js)が使う。絵にして置くのは ../ba/hito.js
//   自分のキャラ: 端末の絵の置き場。シートに絵が無ければ、同じ名前の札の絵を借りる
//   味方: ほかの参加者のPCは札の絵(seki/nakama.js)、荷物の味方は aite.js に書いた絵(ba/e/)
import { ichiran, kaoOf, onaji, onajiE } from '../seki/nakama.js';

/** 画面に出す名前。後ろの読み仮名の括弧は外す */
export const na = (n) => String(n ?? '').replace(/\s*[((][^))]*[))]\s*$/, '').trim() || String(n ?? '');

/** 相手と難しさを1行で。例: 『嵐芯』ジューリス Normal */
export const taisenNa = (foe, level) => { const l = foe?.levels?.find((x) => x.id === level); return (foe?.futatsuna ? `『${foe.futatsuna}』` : '') + (foe?.name ?? '') + (l ? ' ' + l.name : ''); };

/** 絵の置き場。まだ無い時に作ってしまうと、アプリの置き場の形が壊れるので、作りかけは取り消す */
let okiba = null;
const hiraku = () => (okiba ??= new Promise((ok) => {
  try {
    const q = indexedDB.open('nepheria-image-blobs');
    q.onupgradeneeded = () => q.transaction.abort(); q.onsuccess = () => ok(q.result.objectStoreNames.contains('blobs') ? q.result : (q.result.close(), null)); q.onerror = q.onblocked = (e) => { e.preventDefault?.(); ok(null); };
  } catch { ok(null); }
}));
const blob = async (id) => { const db = id && await hiraku(); return db ? new Promise((ok) => { try { const q = db.transaction('blobs').objectStore('blobs').get(id); q.onsuccess = () => ok(q.result?.blob ?? null); q.onerror = () => ok(null); } catch { ok(null); } }) : null; };
const url = new Map();
/** 自分のキャラ(アカウントの1件)の絵 { name, e, kao }。絵が無ければ e は null */
export async function jibunE(c) {
  if (!url.has(c.id)) { const x = await blob(c.images?.[0]); url.set(c.id, x ? URL.createObjectURL(x) : null); }
  const e = url.get(c.id), f = e ? null : await onaji(c.name); return { name: na(c.name), e: e ?? f?.e ?? null, kao: e ? await kaoOf(c.images?.[0]) : f?.kao ?? null };
}
/** 荷物の味方(aite.js の allies の1件)の絵の在りか */
export const tomoUrl = (a) => (a.e ? new URL('../ba/e/' + a.e, import.meta.url).href : null);
/** 記録に書いた味方の並び [{ v, name, moto }] の絵 [{ name, e, kao }]。札が無くなっていれば、名前だけになる */
export async function mikataE(foe, tomo) {
  const l = tomo.some((x) => x.v.startsWith('pc:')) ? await ichiran() : [];
  return tomo.map((x) => { const a = foe?.allies?.find((y) => y.id === x.v), n = l.find((y) => 'pc:' + y.id === x.v) ?? onajiE(l, x.moto); return { name: na(a?.name ?? (x.name || n?.name || '')), e: a ? tomoUrl(a) : n?.e ?? null, kao: a?.kao ?? n?.kao ?? null }; });
}
