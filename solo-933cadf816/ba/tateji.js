// 題字の絵が無い相手の名前を、縦の筆の字の絵にする
//   const cv = await tateji('相手の名前');   かすれのある縦の字を、1枚の canvas で返す。筆の字に無い字は、アプリの見出しの字になる
const MIDASHI = '"Shippori Mincho", "Hiragino Mincho ProN", serif';
const NEKASU = /^[ー〜~…‥（）()「」『』［］\[\]〔〕―－-]$/;   // 縦書きで寝かせる字
const KUTEN = /^[、。，．]$/, KOGAKI = /^[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ]$/;   // 右上へ寄せる字

export async function tateji(moji, { fude = true, px = 160, iro = '#f7e8c8', kasure = fude ? .72 : .58 } = {}) {
  const ji = moji.match(/\d{2}(?!\d)|./gsu) ?? [], okuri = px * 1.03;   // 2桁の数字は、1字分に横へ並べる
  await Promise.all([`700 ${px}px "Shippori Mincho"`, ...(fude ? [`${px}px Fude`] : [])]
    .map((f) => document.fonts.load(f, moji).catch(() => 0)));

  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  const nagasa = ji.reduce((n, s) => n + (/\s/.test(s) ? .45 : 1), 0);   // 空白は半分ほどに詰める
  c.width = Math.ceil(px * 1.24); c.height = Math.ceil(okuri * nagasa + px * .16);
  Object.assign(x, {
    font: `700 ${px}px ${fude ? 'Fude, ' : ''}${MIDASHI}`, textAlign: 'center', textBaseline: 'middle',
    fillStyle: iro, strokeStyle: iro, lineJoin: 'round', lineWidth: px * (fude ? .03 : .008),
  });
  let y = px * .08 + okuri / 2;
  for (const s of ji) {
    if (/\s/.test(s)) { y += okuri * .45; continue; }
    x.save(); x.translate(c.width / 2, y);
    if (NEKASU.test(s)) x.rotate(Math.PI / 2);
    if (KUTEN.test(s)) x.translate(px * .58, -px * .58);
    if (KOGAKI.test(s)) x.translate(px * .09, -px * .07);
    if (s.length > 1) x.scale(.62, 1);
    x.strokeText(s, 0, 0); x.fillText(s, 0, 0); x.restore(); y += okuri;
  }
  kasureru(x, c.width, c.height, px, kasure * Math.min(1, 9 / Math.max(6, ji.length)));   // 長い名前は小さく出るので、弱める
  return c;
}

/** 縦と横のぼかし。r は、ぼかす幅 */
function boka(a, w, h, r) {
  const t = new Float32Array(a.length), o = new Float32Array(a.length), n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    for (let x = -r, s = 0; x < w; x++) {
      if (x + r < w) s += a[y * w + x + r];
      if (x > r) s -= a[y * w + x - r - 1];
      if (x >= 0) t[y * w + x] = s / n;
    }
  }
  for (let x = 0; x < w; x++) {
    for (let y = -r, s = 0; y < h; y++) {
      if (y + r < h) s += t[(y + r) * w + x];
      if (y > r) s -= t[(y - r - 1) * w + x];
      if (y >= 0) o[y * w + x] = s / n;
    }
  }
  return o;
}

/** 字の形から線の走る向きを出し、その向きに沿った筋で、所々を抜く(題字を作った kasure.py と同じやり方) */
function kasureru(x, w, h, px, tsuyosa) {
  const d = x.getImageData(0, 0, w, h), N = w * h, masu = px * .3;
  let r = 7; const ran = () => (r = r * 16807 % 2147483647) / 2147483647;   // 同じ名前なら、いつも同じ形になる
  const kosa = new Float32Array(N), suna = new Float32Array(N);
  for (let i = 0; i < N; i++) { kosa[i] = d.data[i * 4 + 3] / 255; suna[i] = ran() + ran() + ran() - 1.5; }

  // 線の走る向き。濃さの傾きを、まわりと均して決める
  const r1 = Math.max(1, Math.round(px * .012)), r2 = Math.max(2, Math.round(px * .026));
  const s = boka(boka(kosa, w, h, r1), w, h, r1), [xx, yy, xy] = [0, 0, 0].map(() => new Float32Array(N));
  for (let i = w; i < N - w; i++) {
    const gx = s[i + 1] - s[i - 1], gy = s[i + w] - s[i - w];
    xx[i] = gx * gx; yy[i] = gy * gy; xy[i] = gx * gy;
  }
  const [X, Y, Z] = [xx, yy, xy].map((v) => boka(boka(v, w, h, r2), w, h, r2));
  const muki = (i) => .5 * Math.atan2(2 * Z[i], X[i] - Y[i]) + Math.PI / 2;

  // 乾いた所と濡れた所の、大きなむら
  const M = Math.ceil(w / masu) + 2, ara = Float32Array.from({ length: M * (Math.ceil(h / masu) + 2) }, ran);
  const mura = (i, j) => {
    const u = i / masu, v = j / masu, f = u % 1, g = v % 1, k = (v | 0) * M + (u | 0);
    return (ara[k] * (1 - f) + ara[k + 1] * f) * (1 - g) + (ara[k + M] * (1 - f) + ara[k + M + 1] * f) * g;
  };

  // 砂を線の向きに引き延ばして筋にし、乾いた所ほど多く抜く
  const hosoi = boka(suna, w, h, Math.round(px / 260)), naga = Math.round(px * .13);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const k = j * w + i, kawaki = Math.min(1, Math.max(0, (mura(i, j) - .36) * 2)) * tsuyosa;
      if (kosa[k] < .02 || kawaki <= 0) continue;
      let sum = hosoi[k], n = 1; const t0 = muki(k);
      for (const sg of [1, -1]) {
        let u = i, v = j, lx = Math.cos(t0) * sg, ly = Math.sin(t0) * sg;
        for (let q = 0; q < naga; q++) {
          u += lx; v += ly; const I = Math.round(u), J = Math.round(v);
          if (I < 0 || J < 0 || I >= w || J >= h) break;
          const t = muki(J * w + I); let nx = Math.cos(t), ny = Math.sin(t);
          if (nx * lx + ny * ly < 0) { nx = -nx; ny = -ny; }
          lx = nx; ly = ny; sum += hosoi[J * w + I]; n++;
        }
      }
      const suji = sum / Math.sqrt(n) / .52, m = 1.15 - kawaki * Math.min(2.2, Math.max(0, suji * 1.1 + .75)) * 1.8;
      d.data[k * 4 + 3] *= Math.min(1, Math.max(0, (Math.min(1, Math.max(0, m)) - .28) * 3.2));
    }
  }
  x.putImageData(d, 0, 0);
}
