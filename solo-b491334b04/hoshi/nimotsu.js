// 塵芥の部屋の荷物。部屋ごとに1つのファイル(家具の形と絵)で、1回取ったらブラウザに置いておき、次からは通信しない
export const SO = new URL('../../assets/hoshi/jinkai-2/', import.meta.url).href, NI = { mise: 'mise-081150f5.bin', roka: 'roka-99aef700.bin' };
const HAKO = 'nepheria-jinkai', ima = {};
const hako = async () => { try { return await caches.open(HAKO); } catch { return null; } };
async function yomu(h, susumi) {
  const url = SO + NI[h], c = await hako(), a = await c?.match(url).catch(() => null); if (a) { const b = await a.blob(); susumi(1); return b; }
  const r = await fetch(url); if (!r.ok) throw new Error(`荷物が来ない(${r.status})`);
  const zen = +r.headers.get('content-length') || 0, l = [], rd = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; l.push(value); n += value.length; if (zen) susumi(Math.min(1, n / zen)); }
  const b = new Blob(l); if (zen && !r.headers.get('content-encoding') && n !== zen) throw new Error('荷物が途中で切れた');
  c?.put(url, new Response(b)).then(async () => { for (const k of await c.keys()) if (!Object.values(NI).some((x) => k.url.endsWith(x))) c.delete(k); }).catch(() => {}); return b;
}
/** 荷物を取る。同じ物を2回頼んでも、通信は1回。失敗したら、次に頼んだ時にやり直す */
export function toru(h, susumi = () => {}) { const o = ima[h] ??= { k: [], p: null }; o.k.push(susumi); return o.p ??= yomu(h, (v) => o.k.forEach((f) => f(v))).catch((e) => { delete ima[h]; throw e; }); }
/** 荷物を開いて、名前 → 読める住所(blob:) の表にする */
export async function hiraku(h, susumi) {
  const b = await (await toru(h, susumi)).arrayBuffer(), n = new DataView(b).getUint32(0, true), M = new Map();
  await Promise.all(JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))).map(async ([f, o, l, t, nara]) => {
    let x = new Uint8Array(b, 4 + n + o, l);
    if (f.endsWith('.z')) { x = new Uint8Array(await new Response(new Blob([x]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); if (nara) { const L = x.length >> 2, y = new Uint8Array(x.length); for (let e = 0; e < L; e++) { const q = e * 4; y[q] = x[e]; y[q + 1] = x[L + e]; y[q + 2] = x[2 * L + e]; y[q + 3] = x[3 * L + e]; } y.set(x.subarray(L * 4), L * 4); x = y; } }
    M.set(SO + f, URL.createObjectURL(new Blob([x], { type: t })));
  })); return M;
}
