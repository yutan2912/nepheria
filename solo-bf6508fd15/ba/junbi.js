// 始まる瞬間の1枚。左に自分たち、右に相手。斜めの線で分かれ、真ん中に VS。
//   const e = await taiji(b, { jibun, mikata: [味方の並び], foe, kounan });   場面の canvas で描いて、1枚の絵(data URL)にする。人は hito.js の返す物
// 出すのは gamen.js の maku()(両側からぶつかって1枚になる)。頁を読み直した後は saisho.js が同じ絵を出し、盤の用意ができたら gamen.js の loading(false) が割って開く
import { image } from './butai.js';
import { DAIJI, TACHI, at } from './idomu.js';

const K = .7776;                                              // 斜めの線の傾き。縦1に対する横のずれ
/** 相手の顔の場所 [左右, 上下, 頭の高さ](絵に対する割合) */
const KAO = { juris: [.594, .19, .21] };
/** 顔を置く所 [左右, 上下, 頭の高さ](画面に対する割合。高さはどれも画面の高さに対する割合) */
const OKU = { jibun: [.250, .40, .35], aite: [.735, .37, .335] };
/** 味方の顔を置く所。人数ごとに、近い人から順。4つ目は、胸までしか無い絵の顔を下げてよい限り。VS と自分の顔に隠れない所を選んである */
const USHIRO = { 1: [[.085, .27, .30, .40]], 2: [[.066, .36, .27, .44], [.398, .155, .205, .155]], 3: [[.060, .42, .26, .46], [.398, .155, .205, .155], [.128, .125, .195, .125]] };
const hi = (i) => (i.naturalWidth || i.width) / (i.naturalHeight || i.height);

/** 顔の場所に合わせて置く。頭の大きさは、どの絵でもほぼ揃える(大きくするのは 1.25 倍まで)。胸までしか無い絵は、下の切れ目が画面の外へ出るまで、shita を限りに下げる。それでも切れ目が残る時は、下を透かして消す */
function kaoOku(img, [kx, ky, ks], [x, y, s, shita = .62], more) {
  const W = innerWidth, H = innerHeight, h = Math.min(Math.max(s / ks, (1.02 - y) / (1 - ky)), 1.25 * s / ks) * H, cy = Math.min(shita, Math.max(y, 1.02 - (1 - ky) * h / H)) * H, soko = cy + (1 - ky) * h;
  return { img, h, x: x * W + (.5 - kx) * h * hi(img), y: soko, ashi: .35, rim: 2.2, toke: soko < H ? .4 : 0, ...more };
}
function fudeOku(e, [x, y], more) { const H = innerHeight, h = H * Math.min(.62, .21 * e.fude); return { img: e.img, h, x: x * innerWidth, y: (y + .06) * H + h / 2, ji: 1, ashi: 0, ...more }; }
const oku = (e, basho, more) => (e.fude ? fudeOku(e, basho, more) : kaoOku(e.img, [e.kao.x, e.kao.y, e.kao.s], basho, more));

export async function taiji(b, { jibun, mikata = [], foe, kounan }) {
  const W = innerWidth, H = innerHeight, e = DAIJI[foe.id], [hon, vs, sen, na, futatsuna] = await Promise.all([TACHI[foe.id] && image(TACHI[foe.id]), image(at('vs.webp')), image(at('sen.webp')), e && image(e.na), e && image(e.futatsuna)]);
  const k = Math.min(1, 2200 / b.mae.width) * b.mae.width / W, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(W * k); c.height = Math.round(H * k);
  const moto = { ...b }, naname = (y) => W / 2 + (H / 2 - y) * K;
  const han = (s) => { x.beginPath(); x.moveTo(naname(0), 0); x.lineTo(naname(H), H); x.lineTo(naname(H) + s * W * 3, H); x.lineTo(naname(0) + s * W * 3, 0); x.closePath(); x.clip(); };
  const utsusu = (hito, more) => { Object.assign(b, { kurasa: 0, yami: 0, hito, ...more }); b.render(); x.drawImage(b.canvas, 0, 0, W, H); x.drawImage(b.mae, 0, 0, W, H); };
  b.tomeru(); x.setTransform(k, 0, 0, k, 0, 0);
  // 左は海の藍へ、右は夕映えの色へ寄せる
  x.save(); han(-1); utsusu([...mikata.slice(0, 3).map((e, i, a) => oku(e, USHIRO[a.length][i], { dark: .38 + .07 * i })).reverse(), jibun && oku(jibun, OKU.jibun)].filter(Boolean), { cam: [0, .9, 0], look: [-.12, .02], fov: 1.0, akari: .62, hard: 0, calm: 0, sun: 0 });
  x.globalCompositeOperation = 'multiply'; x.fillStyle = '#e9eefa'; x.fillRect(0, 0, W, H); x.restore();
  x.save(); han(1); utsusu([hon && kaoOku(hon, KAO[foe.id] ?? [.5, .2, .24], OKU.aite)].filter(Boolean), { cam: [0, .9, 0], look: [.10, .02], fov: 1.0, akari: kounan ? .34 : .62, hard: +!!kounan, calm: 0, sun: 0 });
  x.globalCompositeOperation = 'multiply'; x.fillStyle = kounan ? '#ffd9cc' : '#fff0e2'; x.fillRect(0, 0, W, H); x.restore();
  // 相手の題字。字の後ろだけ、右の端から少し沈める
  const g = x.createLinearGradient(W, 0, W * .80, 0); g.addColorStop(0, 'rgba(6,9,20,.62)'); g.addColorStop(1, 'rgba(6,9,20,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const ji = (img, cx, y, h) => { b.hito = [{ img, x: cx, y, h, ji: 1, ashi: 0 }]; Object.assign(b, { akari: .5 }); b.render(); x.drawImage(b.mae, 0, 0, W, H); };
  if (na) { ji(futatsuna, W * .885, H * .40, H * .29); ji(na, W * .945, H * .965, H * .60); }
  // 線と VS
  const s = document.createElement('canvas'), sx = s.getContext('2d'); s.width = sen.naturalWidth; s.height = sen.naturalHeight; sx.drawImage(sen, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#f1ebde'; sx.fillRect(0, 0, s.width, s.height);
  x.save(); x.translate(W / 2, H / 2); x.rotate(-Math.atan2(1, K)); const L = Math.hypot(W, H) * 1.3, f = H * .034; x.drawImage(s, -L / 2, -f / 2, L, f); x.restore();
  const vh = H * .52; x.filter = 'brightness(1.32) saturate(1.06)'; x.drawImage(vs, W * .508 - vh * hi(vs) * .5, H / 2 - vh * .47, vh * hi(vs), vh); x.filter = 'none';   // 挑む画面の、光の当たった朱に合わせる
  Object.assign(b, { hito: moto.hito, cam: moto.cam, look: moto.look, fov: moto.fov, akari: moto.akari, hard: moto.hard, calm: moto.calm, sun: moto.sun, kurasa: moto.kurasa, yami: moto.yami }); b.render();
  return c.toDataURL('image/jpeg', .84);
}
