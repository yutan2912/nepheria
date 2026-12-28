// 石の縁の後ろに並んで立つ人たち。編成(gamen/hajime.js)と待合(gamen/machiai.js)が使う。0番が自分、1番からが味方
import { ease } from './butai.js';
import { SHIZUKA, matsu, ugokasu } from './ugoki.js';
import { u } from './sen.js';

/** 石の縁の高さ(画面の高さに対する割合) */
export const KABE = .70;
/** まだ来ていない招待の席の、字の暗さ */
export const MADA = .5;
/** 編成と待合の、嵐の港の見え方 */
export const MINATO = { cam: [0, .8, 0], look: [0, -.03], fov: 1.15, sun: 0, calm: 0, akari: .5 };
/** HABA: 人数ごとの、隣との間(部品の大きさ u の何倍か)。SE: 人数ごとの、頭から腰までの高さ(画面の高さに対する割合) */
const HABA = { 1: 0, 2: 400, 3: 350, 4: 320 }, SE = { 1: .60, 2: .57, 3: .53, 4: .50 };
/** nin 人で並ぶ時の、i 番目の立つ所 */
export const basho = (i, nin) => ({ px: .5 + (i - (nin - 1) / 2) * HABA[nin] * u() / innerWidth, k: SE[nin] });
/** 立つ所を n 人分作る */
export const tatsuBa = (n) => Array.from({ length: n }, () => ({ e: null, v: null, px: .5, k: .55, dx: 0, alpha: 0, dark: 1, rim: 1.4, ashi: 0 }));
/** 今の立ち方を、場面の人の並びにする。1こまごとに呼ぶ */
export function okuHito(b, F) {
  const W = innerWidth, H = innerHeight;
  b.hito = [...F].reverse().filter((f) => f.e && f.alpha > .004).map((f) => {
    const { e } = f, x = (f.px + f.dx) * W; if (e.fude) { const h = H * f.k * Math.min(.94, .39 * e.fude); return Object.assign(f, { h, x, y: (KABE - .035) * H, img: e.img, ji: 1, ashi: 0 }); }   // 絵の無い人は、縦の名前が縁の上に立つ
    const T = H * f.k, h = (e.kiri ? T * 1.05 : T * 1.78) / (e.b - e.t); return Object.assign(f, { h, y: KABE * H - T + (1 - e.t) * h, x: x + (.5 - e.cx) * h * e.hi, img: e.img, ji: 0 });
  });
}
/** 席の人を替える。前の人が闇へ下がり、次の人が光の中へ出る。e は hito.js の返す物。dark は、落ち着いた時の暗さ */
export async function tatsu(f, e, { ugoku = true, ato = 0, dark = 0 } = {}) {
  const my = f.ban = (f.ban ?? 0) + 1; e = await e; if (my !== f.ban) return;
  if (!ugoku || SHIZUKA) return void Object.assign(f, { e, dx: 0, alpha: e ? 1 : 0, dark, rim: 1.4 });
  if (f.e && f.alpha > .05) { ugokasu(f, { dx: -.03, alpha: 0, dark: 1 }, 120, ease.in); await matsu(125); if (my !== f.ban) return; }
  f.e = e; if (!e) return; Object.assign(f, { dx: .045, alpha: 0, dark: 1, rim: 4.5 }); ugokasu(f, { dx: 0, alpha: 1 }, 260, ease.out, ato); ugokasu(f, { dark }, 300, ease.out, ato + 40); ugokasu(f, { rim: 1.4 }, 620, ease.out, ato + 60);
}
/** 始まる瞬間の雷。立っている人が影になり、画面が白で埋まる。shiro は白い板 */
export async function rakurai(b, kage, shiro) {
  if (SHIZUKA) return; b.ochiru(.1, 1.35, 900); kage(); await matsu(300);
  await shiro.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 130, easing: 'ease-in', fill: 'forwards' }).finished;
}
/** 立っている人を影にする(rakurai の kage に渡す) */
export const kageNi = (F) => () => { for (const f of F) ugokasu(f, { dark: .96, rim: 3.4, k: f.k * 1.05 }, 260); };
