// 部屋の絵。選んだ絵は、この端末の中だけに残す
export const SO = (n) => new URL('../../assets/hoshi/' + n, import.meta.url).href;
/** 選べる絵。店の背景と同じ物 */
export const ERABERU = ['o-jinkai.jpg', 'o-counter.jpg', 'o-kunren.webp', 'o-crystal.webp', 'o-vordan.webp', 'o-lafumee.webp', 'o-diapason.webp', 'o-flagship.webp', 'o-repair.webp', 'o-pawn.webp', 'o-arbotante.webp', 'o-skill.webp', 'o-assay.webp', 'o-brokerage.webp', 'o-mint.webp', 'o-pawn4.webp', 'o-sell.webp'];
let db;
const hiraku = () => db ??= new Promise((ok, ng) => { const q = indexedDB.open('nepheria-hoshi', 1); q.onupgradeneeded = () => q.result.createObjectStore('e'); q.onsuccess = () => ok(q.result); q.onerror = () => ng(q.error); });
const suru = async (mode, f) => { const t = (await hiraku()).transaction('e', mode).objectStore('e'), q = f(t); return new Promise((ok, ng) => { q.onsuccess = () => ok(q.result); q.onerror = () => ng(q.error); }); };
const url = new Map();
/** 選んである絵のURL。無ければ空 */
export async function yomu(id) {
  if (url.has(id)) return url.get(id);
  const v = await suru('readonly', (t) => t.get(id)).catch(() => null), u = !v ? '' : typeof v === 'string' ? SO(v) : URL.createObjectURL(v);
  url.set(id, u); return u;
}
export async function kimeru(id, v) { await suru('readwrite', (t) => v ? t.put(v, id) : t.delete(id)); url.delete(id); }
/** 持ってきた画像を、並べるのに足りる大きさへ縮める */
export async function chijimeru(file) {
  const b = await createImageBitmap(file), k = Math.min(1, 1280 / b.width, 1280 / b.height), c = document.createElement('canvas');
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  return new Promise((ok, ng) => c.toBlob((x) => x ? ok(x) : ng(new Error('画像を読めませんでした')), 'image/webp', .86));
}
const tsubu = async (src) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = 16; c.height = 9; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, 16, 9); return x.getImageData(0, 0, 16, 9).data; };
let moto;
/** 部屋を作った時のままの盤面か。何も選んでいない部屋がみんな同じ絵になるので、出さない */
export async function shoki(src) {
  try { moto ??= tsubu(new URL('../../assets/images/table_forest_clearing.webp', import.meta.url).href); const [a, b] = await Promise.all([moto, tsubu(src)]); let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]); return d / a.length < 14; } catch { return false; }
}
/** 絵の無い部屋に、いつも同じ絵を当てる。隣どうしで同じ絵にならないよう、古い部屋から順に、空いている絵を取る */
export function wariate(rooms) {
  const m = new Map(), n = ERABERU.length; let aki = new Set(ERABERU.keys());
  for (const r of [...rooms].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0) || (a.id < b.id ? -1 : 1))) { if (m.has(r.id)) continue; let h = 7; for (const c of r.id) h = (h * 31 + c.charCodeAt(0)) >>> 0; h %= n; while (!aki.has(h)) h = (h + 1) % n; aki.delete(h); if (!aki.size) aki = new Set(ERABERU.keys()); m.set(r.id, SO(ERABERU[h])); }
  return m;
}
