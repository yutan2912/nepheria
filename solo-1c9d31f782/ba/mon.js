// 呪文の紋。アプリの魔導書の札に出る、点を結んだ線と同じ形を作る(同じ名前と等級なら、いつも同じ形)。
//   mon(名前, 等級)  → { w, h, sou: [点線の高さ…], ten: [[x, y]…] }   大きさは魔導書の札の絵の所(188×82)
// 式は、アプリの魔導書(spellbook の札)と同じ。アプリの式が変わったら、ここも合わせる(試す/gamen20/sho.mjs が食い違いを見つける)

/** 系統の印と色。アプリの --sb-c-系統 と同じ */
export const KEITOU = { 元素: ['元', '#ff8f6b'], 干渉: ['干', '#c9a0ff'], 付与: ['付', '#f2c76b'], 空間: ['空', '#55d6c9'], 構造: ['構', '#a6d36a'], 制御: ['制', '#74acff'], 演算: ['演', '#ff86bd'], クラインの星: ['星', '#f4f7ff'] };
/** 魔導書の色。アプリの --sb-night・plate・plate-hi・rule・ink・ink-2 と同じ */
export const IRO = { yoru: '#14192b', ita: '#1c2340', ue: '#252d52', kei: '#3a4470', ji: '#eef1ff', usui: '#b9c0e0' };

const W = 188, H = 82, HIDARI = 46, FUCHI = 10, SOU = 5;
const tane = (s) => { let t = 2166136261; for (const c of s) { t ^= c.codePointAt(0); t = Math.imul(t, 16777619); } return t >>> 0; };
const sai = (s) => { let t = s || 1; return () => ((t ^= t << 13, t >>>= 0, t ^= t >>> 17, t ^= t << 5, t >>>= 0), t / 4294967296); };

export function mon(name, grade, { w = W, h = H, hidari = HIDARI } = {}) {
  const r = sai(tane(name)), sou = Array.from({ length: SOU }, (_, i) => FUCHI + i * (h - FUCHI * 2) / (SOU - 1)), n = grade ? Math.max(3, 3 + (7 - grade)) : 10, ten = []; let mae = Math.floor(r() * SOU);
  for (let i = 0; i < n; i++) {
    let k = Math.floor(r() * SOU); if (k === mae) k = (k + 1 + Math.floor(r() * (SOU - 1))) % SOU; mae = k;
    const x = hidari + i * (w - FUCHI - hidari - 6) / (n - 1) + (r() - .5) * (w / (n * 3.2)); ten.push([Math.max(FUCHI, Math.min(w - FUCHI, x)), sou[k]]);
  }
  return { w, h, sou, ten };
}
