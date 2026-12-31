// 呪文の紋。級ごとに星の形が決まる(設定の、術者の等級の呼び名と同じ形)。同じ名前と級なら、いつも同じ形
//   7 点星: 1つの点 / 6 散星: つながらない点の散らばり / 5 導星: 点から点へ向きのある折れ線 / 4 巡星: 閉じた輪 / 3 彗星: 一直線に走る光と尾 / 2 冠星: 横に広がる円環 / 1 天蓋: 天蓋の弧
//   mon(名前, 級)  → { w, h, sou: [点線の高さ…], ten: [[x, y]…], sen }   大きさは魔導書のカードの絵の所(188×82)
// アプリの魔導書も、この katachi をそのまま使う(公開版の直し/こまかい直し/規則/mahou.mjs が、この関数の字を写して入れる)

/** 系統の印と色。アプリの --sb-c-系統 と同じ */
export const KEITOU = { 元素: ['元', '#ff8f6b'], 干渉: ['干', '#c9a0ff'], 付与: ['付', '#f2c76b'], 空間: ['空', '#55d6c9'], 構造: ['構', '#a6d36a'], 制御: ['制', '#74acff'], 演算: ['演', '#ff86bd'], クラインの星: ['星', '#f4f7ff'] };
/** 魔導書の色。アプリの --sb-night・plate・plate-hi・rule・ink・ink-2 と同じ */
export const IRO = { yoru: '#14192b', ita: '#1c2340', ue: '#252d52', kei: '#3a4470', ji: '#eef1ff', usui: '#b9c0e0' };

const W = 188, H = 82, HIDARI = 46;
const tane = (s) => { let t = 2166136261; for (const c of s) { t ^= c.codePointAt(0); t = Math.imul(t, 16777619); } return t >>> 0; };
const sai = (s) => { let t = s || 1; return () => ((t ^= t << 13, t >>>= 0, t ^= t >>> 17, t ^= t << 5, t >>>= 0), t / 4294967296); };

/** 紋の形。d(幅の倍率) は、線の字(無ければ、点を順に結ぶ。空の字なら、線は無い) */
export function katachi(name, grade, w, h, left = 16, right = w - 16) {
  const r = sai(tane(name)), F = 10, L = Array.from({ length: 5 }, (_, i) => F + i * (h - F * 2) / 4), W = right - left, u = (x) => Math.round(x * 10) / 10, k = (n, m) => { let v = Math.floor(r() * n); if (v === m) v = (v + 1 + Math.floor(r() * (n - 1))) % n; return v; };
  let P = [], d = null; const jun = (n, x) => { let m = -1; for (let i = 0; i < n; i++) { m = k(5, m); P.push([x(i), L[m]]); } };
  if (grade === 7) { P = [[left + W * (.34 + .4 * r()), L[1 + Math.floor(r() * 3)]]]; d = () => ''; }
  else if (grade === 6) { const n = 4 + Math.floor(r() * 2); jun(n, (i) => left + 6 + (W - 14) * (i + .5) / n + (r() - .5) * W * .07); d = () => ''; }
  else if (grade === 4) { const n = 6 + Math.floor(r() * 2), cx = left + W * (.46 + .1 * r()), cy = h / 2, ry = h * .34, rx = Math.min(W * .4, h * .72), a0 = Math.PI * (.75 + .5 * r()); for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2 + (r() - .5) * .34, q = .84 + .2 * r(); P.push([cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q]); } d = (s) => 'M' + P.map(([x, y]) => u(x * s) + ' ' + u(y)).join('L') + 'Z'; }
  else if (grade === 3) { const A = [left + W * .06, h - F - 2], B = [left + W * (.7 + .16 * r()), L[0] + (L[1] - L[0]) * (.5 + .7 * r())], n = 4; for (let i = 0; i < n; i++) { const t = 1 - (1 - i / (n - 1)) ** 1.7; P.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); } const nx = -(B[1] - A[1]), ny = B[0] - A[0], l = Math.hypot(nx, ny), o = (q, m) => [A[0] + (B[0] - A[0]) * q + nx / l * m, A[1] + (B[1] - A[1]) * q + ny / l * m], T = [o(.2, h * .1), o(.36, h * -.1)]; d = (s) => { const z = ([x, y]) => u(x * s) + ' ' + u(y); return `M${z(A)}L${z(B)}M${z(T[0])}L${z(B)}M${z(T[1])}L${z(B)}`; }; }
  else if (grade === 2) { const cx = left + W * .5, cy = L[1] + h * .06, rx = W * .43, ry = h * .25, n = 9, a0 = Math.PI * (.56 + .12 * r()); for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2; P.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } d = (s) => `M${u((cx - rx) * s)} ${u(cy)}a${u(rx * s)} ${u(ry)} 0 1 0 ${u(2 * rx * s)} 0a${u(rx * s)} ${u(ry)} 0 1 0 ${u(-2 * rx * s)} 0`; }
  else if (grade === 1) { P = [[left + W * .5, h * .5]]; d = (s) => [.86, .62].map((q) => `M${u((left + W * (.5 - .5 * q)) * s)} ${u(h - 4)}A${u(W * .5 * q * s)} ${u(h * .86 * q)} 0 0 1 ${u((left + W * (.5 + .5 * q)) * s)} ${u(h - 4)}`).join(''); }
  else if (grade === 5) { const n = 5; jun(n, (i) => Math.max(F, Math.min(right + 6, left + i * W / (n - 1) + (i && i < n - 1 ? (r() - .5) * w / (n * 3.2) : 0)))); }
  else { const n = 10; let m = Math.floor(r() * 5); for (let i = 0; i < n; i++) { m = k(5, m); P.push([Math.max(F, Math.min(w - F, left + i * W / (n - 1) + (r() - .5) * w / (n * 3.2))), L[m]]); } }   // 級の無い物(武器、アーティファクト、級の無い呪文)は、前からの形のまま
  return { w, h, layers: L, points: P.map(([x, y]) => [u(x), u(y)]), d };
}

export function mon(name, grade, { w = W, h = H, hidari = HIDARI } = {}) { const k = katachi(name, grade, w, h, hidari); return { w, h, sou: k.layers, ten: k.points, sen: k.d?.(1) ?? null }; }
