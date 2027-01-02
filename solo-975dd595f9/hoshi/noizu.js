// 画面全体の乱れ。絵が横に裂けて色がずれる → 升目ごとに正しい絵へ直っていく。t は始まってからの秒
export const NOMU = .8, OWARI = 1.95;
const STEP = .045, YOKO = 20, TATE = 18, r = Math.random;
export function noizu(oya, sora, yure) {
  const g = document.createElement('canvas'); g.id = 'hs-noizu'; g.setAttribute('aria-hidden', 'true'); g.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:60;pointer-events:none;image-rendering:pixelated';
  const W = g.width = Math.ceil(innerWidth / 2), H = g.height = Math.ceil(innerHeight / 2), c = g.getContext('2d'), kami = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return [k, k.getContext('2d')]; }, [aka, ca] = kami(W, H), [ao, cb] = kami(W, H); oya.append(g);
  // 砂: 横に少し流れた粒。まばらに赤と青が混じる
  const suna = Array.from({ length: 5 }, () => { const [k, x] = kami(256, 256), I = x.createImageData(256, 256), d = I.data; for (let y = 0; y < 256; y++) { const usu = .55 + .6 * r(); for (let X = 0; X < 256;) { const v = 165 * r() ** 2.3 * usu, n = 1 + (r() * r() * 5 | 0), iro = r(), R = iro < .05 ? 1.7 : iro < .1 ? .4 : .93, B = iro < .05 ? .4 : 1.12; for (let j = 0; j < n && X < 256; j++, X++) { const i = (y * 256 + X) * 4; d[i] = v * R; d[i + 1] = v * (iro < .05 ? .4 : 1); d[i + 2] = v * B; d[i + 3] = 255; } } } x.putImageData(I, 0, 0); return k; });
  let mae = -1, masu = null, atta = false;
  const wakeru = () => { for (const [x, k, iro] of [[ca, aka, '#f00'], [cb, ao, '#0ff']]) { x.globalCompositeOperation = 'copy'; x.drawImage(sora, 0, 0, W, H); x.globalCompositeOperation = 'multiply'; x.fillStyle = iro; x.fillRect(0, 0, W, H); } };
  /** 横の帯を1本、ずれた場所に、色をずらして描く */
  const obi = (x, y, w, h, dx, e) => { c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(x, y, w, h); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.globalCompositeOperation = 'lighter'; c.drawImage(aka, dx - e, 0); c.drawImage(ao, dx + e, 0); c.restore(); };
  const maku = (x, y, w, h, a = 1) => { const k = suna[r() * suna.length | 0], sx = r() * 256 | 0, sy = r() * 256 | 0; c.globalCompositeOperation = 'source-over'; c.globalAlpha = a; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); for (let Y = y - sy; Y < y + h; Y += 256) for (let X = x - sx; X < x + w; X += 256) if (Y > y - 256 && X > x - 256) c.drawImage(k, X, Y); c.restore(); c.globalAlpha = 1; };
  const sakeru = (n, haba, e) => { for (let i = 0; i < n; i++) { const h = 3 + r() * r() * H * .16 | 0; obi(0, r() * (H - h) | 0, W, h, (r() - .5) * haba, e * (.4 + r())); } };
  const zure = (v) => { for (const e of yure) e.style.translate = v ? `${((r() - .5) * v).toFixed(1)}px 0` : ''; };
  const kesu = () => { g.remove(); zure(0); };
  const kaku = (t) => {
    if (t < 0) return; if (t >= OWARI) return kesu(); const k = Math.floor(t / STEP); if (k === mae) return; mae = k;
    const nani = t < .09 ? 1 : t < .33 ? 0 : t < .45 ? 2 : t < .56 ? 0 : t < NOMU ? 3 : t < 1.62 ? 4 : t > 1.74 && t < 1.82 ? 5 : 0;
    if (t < NOMU || nani === 5) wakeru(); if (!nani) { if (atta) { c.clearRect(0, 0, W, H); zure(0); atta = false; } return; } atta = true; c.clearRect(0, 0, W, H);
    const suji = (n, h) => { for (let i = 0; i < n; i++) maku(0, r() * H | 0, W, 1 + r() * h | 0, .7); };
    if (nani === 1) sakeru(4, W * .2, 4);
    else if (nani === 2) { obi(0, 0, W, H, (r() - .5) * 8, 4); sakeru(8, W * .35, 7); suji(2, 5); }
    else if (nani === 3) { obi(0, 0, W, H, (r() - .5) * 16, 6); sakeru(13, W * .6, 10); suji(3, 11); }
    else if (nani === 4) {   // 直す。前の絵が升目に割れ、横に連なった升目ごとに、正しい絵へはまっていく
      masu ??= Array.from({ length: TATE }, (_, y) => { let n = 0, v = 0, u = 0, z = 0; return Array.from({ length: YOKO }, () => { if (n-- <= 0) { n = r() * 7 | 0; v = NOMU + .02 + .66 * (.45 * y / TATE + .55 * r()); u = (r() - .5) * W * .3; z = r() < .22; } return [v, u, z]; }); });
      const w = Math.ceil(W / YOKO), h = Math.ceil(H / TATE); masu.forEach((l, y) => { const yoko = r() < .2 ? (r() - .5) * W * .2 : (r() - .5) * 8; l.forEach(([v, u, z], x) => { const a = t - v, X = x * w, Y = y * h; if (a < 0) obi(X, Y, w, h, yoko, 6); else if (a < .09) { if (z) maku(X, Y, w, h, .8); else { c.globalCompositeOperation = 'source-over'; c.save(); c.beginPath(); c.rect(X, Y, w, h); c.clip(); c.fillStyle = '#000'; c.fillRect(X, Y, w, h); c.drawImage(sora, u, 0, W, H); c.restore(); } } }); }); zure(t < 1.4 ? 50 * (1.45 - t) : 0);
    } else sakeru(2, W * .08, 4);
  };
  return { kaku, kesu };
}
