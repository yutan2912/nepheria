// 公開版のファイルを読み込み、1文字の書き出し名に頼らずに、働き(メソッドの名前)から中身を見分ける
import { F } from '../basho.js';
export const url = (key) => new URL(F[key], new URL('../basho.js', import.meta.url)).href;
export const load = (key) => import(url(key));
const vals = (mod) => Object.keys(mod).map((k) => mod[k]).filter(Boolean);
const only = (a, what) => { const u = [...new Set(a)]; if (u.length !== 1) throw new Error(`無人バトル: ${what} が${u.length ? '複数見つかった' : '見つからない'}`); return u[0]; };
/** メソッドを全部持つクラス */
export const cls = (mod, ...methods) => only(vals(mod).filter((v) => typeof v === 'function' && v.prototype && methods.every((m) => m in v.prototype)), methods[0] + ' を持つクラス');
/** メソッドや値を全部持つ、出来上がった物 */
export const obj = (mod, ...names) => only(vals(mod).filter((v) => (typeof v === 'object' || typeof v === 'function') && names.every((n) => n in v)), names[0] + ' を持つ物');
/** 中身に字を全部含む関数。数を混ぜると、受け取る物の数も合わせる */
export const fn = (mod, ...words) => only(vals(mod).filter((v) => typeof v === 'function' && words.every((w) => (typeof w === 'number' ? v.length === w : Function.prototype.toString.call(v).includes(w)))), words[0] + ' を含む関数');
/** DIのサービスは、作られた時に1つだけなので、作る関数を包んでつかまえる。本体(main)を読む前に呼ぶ */
export function capture(Class, on) {
  const make = Class.ɵprov.factory;
  Class.ɵprov.factory = (...a) => { const s = make(...a); on(s); return s; };
}
