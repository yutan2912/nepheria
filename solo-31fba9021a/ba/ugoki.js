// 値を時間で動かす。場面を描く前に、毎コマ susumeru を呼ぶ
import { ease } from './butai.js';
/** 端末の「動きを減らす」設定。動かさず、終わりの形をすぐ出す */
export const SHIZUKA = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const matsu = (ms) => new Promise((ok) => setTimeout(ok, SHIZUKA ? 0 : ms));
let ugoki = [];
/** m の値を to まで動かす。同じ値の前の動きは、今の値から引き継ぐ */
export function ugokasu(m, to, ms, e = ease.out, ato = 0) {
  if (!m) return; if (SHIZUKA) return void Object.assign(m, to);
  ugoki = ugoki.filter((u) => u.m !== m || !Object.keys(to).some((k) => k in u.to));
  ugoki.push({ m, to, ms, e, t0: performance.now() + ato, kara: null });
}
export function susumeru(now = performance.now()) {
  for (const u of ugoki) {
    if (now < u.t0) continue; u.kara ??= Object.fromEntries(Object.keys(u.to).map((k) => [k, u.m[k] ?? 0]));
    const k = u.e(Math.min(1, (now - u.t0) / u.ms)); for (const p in u.to) u.m[p] = u.kara[p] + (u.to[p] - u.kara[p]) * k;
  }
  ugoki = ugoki.filter((u) => now < u.t0 + u.ms);
}
export const tomeru = () => { ugoki = []; };
