// 人の絵。背景を抜き、人が占める所と顔の場所を測る。絵の無い人は、題字と同じ筆で縦に書いた名前になる
import { image } from './butai.js';
import { tateji } from './tateji.js';
const cv = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), nw = (i) => i.naturalWidth || i.width, nh = (i) => i.naturalHeight || i.height;

/** 背景が1色の絵は、縁からつながる背景を抜く。1色でなければ、人の形に縁を溶かす。初めから透けている絵は、そのまま */
function nuku(img) {
  const W = nw(img), H = nh(img), c = cv(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, W, H), p = d.data, iro = (i) => [p[i * 4], p[i * 4 + 1], p[i * 4 + 2]], kado = [0, W - 1, W * (H >> 1), W * (H >> 1) + W - 1];
  if (kado.filter((i) => p[i * 4 + 3] < 40).length >= 2) return img;
  const m = iro(kado[0]), sa = (q) => Math.abs(q[0] - m[0]) + Math.abs(q[1] - m[1]) + Math.abs(q[2] - m[2]);
  if (kado.every((i) => sa(iro(i)) < 30)) {
    const mita = new Uint8Array(W * H), ato = []; for (let i = 0; i < W; i++) ato.push(i); for (let j = 0; j < H; j++) ato.push(j * W, j * W + W - 1);
    while (ato.length) { const i = ato.pop(); if (mita[i] || sa(iro(i)) > 62) continue; mita[i] = 1; const X = i % W; if (X) ato.push(i - 1); if (X < W - 1) ato.push(i + 1); if (i >= W) ato.push(i - W); if (i < W * (H - 1)) ato.push(i + W); }
    for (let i = 0; i < W * H; i++) if (mita[i]) p[i * 4 + 3] = 0; else { const X = i % W; let n = 0; for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < W * H && Math.abs(j % W - X) < 2) n += mita[j]; if (n) p[i * 4 + 3] = 255 * (1 - n * .28); }
    x.putImageData(d, 0, 0); return c;
  }
  x.globalCompositeOperation = 'destination-in'; x.filter = `blur(${W * .035}px)`; x.beginPath(); x.ellipse(W * .5, H * .30, W * .17, H * .25, 0, 0, 7); x.moveTo(W * .14, H * 1.2); x.bezierCurveTo(W * .16, H * .5, W * .3, H * .42, W * .5, H * .42); x.bezierCurveTo(W * .7, H * .42, W * .84, H * .5, W * .86, H * 1.2); x.fill(); return c;
}
/** 絵の左右の端で体が切れている時は、端を溶かす。縦のまっすぐな切れ目が見えないようにする */
function hashiTokasu(img) {
  const W = nw(img), H = nh(img), c = cv(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); let kita = false;
  for (const migi of [0, 1]) {
    const p = x.getImageData(migi ? W - 2 : 1, 0, 1, H).data; let n = 0; for (let j = 0; j < H; j++) n += p[j * 4 + 3] > 110; if (n < H * .04) continue; kita = true;
    const w = W * .11, g = x.createLinearGradient(migi ? W : 0, 0, migi ? W - w : w, 0); for (const [t, a] of [[0, 1], [.25, .84], [.5, .5], [.75, .16], [1, 0]]) g.addColorStop(t, `rgba(0,0,0,${a})`);
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(migi ? W - w : 0, 0, w, H); x.globalCompositeOperation = 'source-over';
  }
  return kita ? c : img;
}
/** t: 頭の上、b: 下の端、cx: 頭の左右の中心、kiri: 下が切れた絵か(偽なら足まで描いてある)、hi: 縦横の比、kao: 顔の四角 { x, y, s }(絵の高さに対する割合。x だけは幅に対する割合) */
function hakaru(img) {
  const W = 160, H = Math.max(1, Math.round(W * nh(img) / nw(img))), c = cv(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H); const p = x.getImageData(0, 0, W, H).data, on = (i, j) => p[(j * W + i) * 4 + 3] > 110;
  let t = H, b = 0, l = W, r = 0, s = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (on(i, j)) { t = Math.min(t, j); b = Math.max(b, j); l = Math.min(l, i); r = Math.max(r, i); }
  if (r <= l) return { t: 0, b: 1, cx: .5, kiri: true, hi: W / H, kao: { x: .5, y: .3, s: .5 } };
  for (let i = 0; i < W; i++) s += on(i, H - 2);
  const kiri = s / (r - l) > .3, tate = (b - t) / (r - l), atama = (b - t) * (tate > 2 && !kiri ? .15 : tate > 1.25 ? .38 : .52);   // 頭の高さの見当。全身、腰から上、胸から上
  const mean = (lim) => { let n = 0, a = 0; for (let j = t; j < t + lim; j++) for (let i = 0; i < W; i++) if (on(i, j)) { a += i; n++; } return n ? a / n : W / 2; };
  return { t: t / H, b: b / H, cx: mean((b - t) * .3) / W, kiri, hi: W / H, kao: { x: mean(atama) / W, y: (t + atama * .52) / H, s: atama / H } };
}
const soroe = new Map();
/** 1人の絵を用意する。key は人ごとの鍵、src は絵の在りか、na は名前(絵が無い時に、姓を筆で書く)、kao は目で測った顔の場所 [左右, 上下, 頭の高さ](在れば) */
export function hito(key, src, na, kao = null) {
  if (!soroe.has(key)) soroe.set(key, (async () => {
    if (src) try { const img = hashiTokasu(nuku(await image(src))), m = hakaru(img); return { img, ...m, ...(kao ? { cx: kao[0], kao: { x: kao[0], y: kao[1], s: kao[2] } } : {}) }; } catch { /* 読めない絵は、無いのと同じ */ }
    const sei = String(na).trim().split(/[\s・=＝]+/)[0], img = await tateji(sei, { px: 260 }); return { img, fude: [...sei].length, t: 0, b: 1, cx: .5, kiri: true, hi: nw(img) / nh(img) };
  })());
  return soroe.get(key);
}
/** 顔の札に描く。obi は、下の名前の帯の高さ(px)。頭が、帯の上の空きに収まる大きさにする */
export function kaoKaku(c, h, obi) {
  const d = Math.min(2, devicePixelRatio || 1), W = c.width = Math.round(c.offsetWidth * d), H = c.height = Math.round(c.offsetHeight * d), x = c.getContext('2d'), iw = nw(h.img), ih = nh(h.img); if (!W || !H) return;
  const aki = H - obi * d, bai = h.fude ? Math.min(aki * .9 / ih, W * .58 / iw) : aki * .9 / (h.kao.s * ih), dw = iw * bai, dh = ih * bai; x.imageSmoothingQuality = 'high';
  if (h.fude) return x.drawImage(h.img, (W - dw) / 2, (aki - dh) / 2, dw, dh);
  x.drawImage(h.img, W / 2 - h.kao.x * dw, aki * .54 - h.kao.y * dh, dw, dh);
}
