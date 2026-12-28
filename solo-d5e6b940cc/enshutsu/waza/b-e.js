// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_絵」から作った。ここは直さない
export default (yobu) => {
const {THREE, W, H, ground, cellOf, cellPx, clamp, seg, mix, easeOut, easeIn, smooth, rng} = yobu("舞台");
const {PAL} = yobu("色");
const LONG = 2048, DATA = 1024;       // 面と線の絵の長い辺、ふくらみの絵の長い辺(px)
/** 点の並びを、細かい折れ線にする。[x,y] は角、[x,y,1] は滑らかに通る点 */
function smoothLine(pts, closed = false) {
  if (pts.dense) return pts;
  const n = pts.length, out = [];
  const at = i => closed ? pts[(i % n + n) % n] : pts[clamp(i, 0, n - 1)];
  const dir = i => { const a = at(i - 1), b = at(i + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i), b = at(i + 1), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let ta = a[2] ? dir(i).map(v => v * L) : null, tb = b[2] ? dir(i + 1).map(v => v * L) : null;
    if (!ta && !tb) ta = tb = [b[0] - a[0], b[1] - a[1]];
    ta ??= [0, 1].map(k => 1.5 * (b[k] - a[k]) - tb[k] / 2);
    tb ??= [0, 1].map(k => 1.5 * (b[k] - a[k]) - ta[k] / 2);
    const m = Math.max(1, Math.ceil(L / 12));
    for (let j = 0; j < m; j++) {
      const u = j / m, u2 = u * u, u3 = u2 * u, h = [2 * u3 - 3 * u2 + 1, u3 - 2 * u2 + u, -2 * u3 + 3 * u2, u3 - u2];
      out.push([0, 1].map(k => h[0] * a[k] + h[1] * ta[k] + h[2] * b[k] + h[3] * tb[k]));
    }
  }
  if (!closed) out.push([at(n - 1)[0], at(n - 1)[1]]);
  out.dense = true;
  return out;
}
/** 折れ線の長さの表と、s(0〜1)の場所と向きを返す関数を作る */
function ruler(line) {
  const len = [0];
  for (let i = 1; i < line.length; i++) len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const total = len.at(-1) || 1;
  const at = s => {
    const d = clamp(s) * total; let i = 1;
    while (i < line.length - 1 && len[i] < d) i++;
    const a = line[i - 1], b = line[i], l = len[i] - len[i - 1] || 1, k = (d - len[i - 1]) / l;
    return [mix(a[0], b[0], k), mix(a[1], b[1], k), (b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const soft = s => {
    const [x, y] = at(s), a = at(s - .012), b = at(s + .012); let dx = a[2] + b[2], dy = a[3] + b[3]; const l = Math.hypot(dx, dy) || 1;
    return [x, y, dx / l, dy / l];
  };
  return {total, at: soft};
}
/** 道に沿った帯の形。W は半分の幅(数か s=>px)。o0〜o1 は幅の中の位置(-1〜1。+は、右へ進む時の上側)、s0〜s1 は道の範囲 */
function strip(path, W, o0 = -1, o1 = 1, s0 = 0, s1 = 1) {
  const r = ruler(smoothLine(path)), w = typeof W === 'function' ? W : () => W, n = Math.max(4, Math.ceil(r.total * (s1 - s0) / 12)), a = [], b = [];
  for (let i = 0; i <= n; i++) {
    const s = mix(s0, s1, i / n), [x, y, dx, dy] = r.at(s), h = w(s), p = typeof o0 === 'function' ? o0(s) : o0, q = typeof o1 === 'function' ? o1(s) : o1;
    a.push([x + dy * h * p, y - dx * h * p]); b.push([x + dy * h * q, y - dx * h * q]);
  }
  const out = [...a, ...b.reverse()]; out.dense = true; return out;
}
/** 道から横へ o×W だけずらした線 */
function rail(path, W, o, s0 = 0, s1 = 1) {
  const r = ruler(smoothLine(path)), w = typeof W === 'function' ? W : () => W, n = Math.max(4, Math.ceil(r.total * Math.abs(s1 - s0) / 12)), out = [];
  for (let i = 0; i <= n; i++) {
    const s = mix(s0, s1, i / n), [x, y, dx, dy] = r.at(s), h = w(s) * (typeof o === 'function' ? o(s) : o); out.push([x + dy * h, y - dx * h]);
  }
  out.dense = true; return out;
}
/** いちばん近い種の画素の番号を、全部の画素について求める。seed(i) が0でない画素が種 */
function nearest(w, h, seed) {
  const INF = 1e9, gy = new Int32Array(w * h), out = new Int32Array(w * h), v = new Int32Array(Math.max(w, h)), z = new Float32Array(Math.max(w, h) + 1);
  for (let x = 0; x < w; x++) {
    let last = -99999; for (let y = 0; y < h; y++) { const i = y * w + x; if (seed[i]) last = y; gy[i] = last; }
    last = 99999; for (let y = h - 1; y >= 0; y--) { const i = y * w + x; if (seed[i]) last = y; if (last - y < y - gy[i]) gy[i] = last; }
  }
  for (let y = 0; y < h; y++) {
    const o = y * w, f = x => { const q = Math.min(Math.abs(gy[o + x] - y), 9999); return q * q; }; let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let x = 1; x < w; x++) {
      let c; for (;;) { c = (f(x) + x * x - f(v[k]) - v[k] * v[k]) / (2 * x - 2 * v[k]); if (c > z[k] || k === 0) break; k--; }
      if (c > z[k]) { k++; z[k] = c; } v[k] = x; z[k + 1] = INF;
    }
    k = 0; for (let x = 0; x < w; x++) { while (z[k + 1] < x) k++; const g = gy[o + v[k]]; out[o + x] = g > -9999 && g < 9999 ? g * w + v[k] : -1; }
  }
  return out;
}
/** 縁の線の絵 L(0〜1)から、縁までの距離(px)を画素より細かく求める */
function distance(w, h, L, cut) {
  const seed = new Uint8Array(w * h), ox = new Float32Array(w * h), oy = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x; if (L[i] < cut) continue;
    let s = 0, a = 0, b = 0;
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const v = L[i + q * w + p]; s += v; a += v * p; b += v * q; }
    seed[i] = 1; ox[i] = a / s; oy[i] = b / s;
  }
  const near = nearest(w, h, seed);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, j = near[i]; out[i] = j < 0 ? 9999 : Math.hypot(x - j % w - ox[j], y - Math.floor(j / w) - oy[j]);
  }
  return out;
}
/** 3×3 でならす */
function blur3(a, w, h) {
  const t = new Float32Array(a.length), o = new Float32Array(a.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; t[i] = (a[x ? i - 1 : i] + 2 * a[i] + a[x < w - 1 ? i + 1 : i]) / 4; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; o[i] = (t[y ? i - w : i] + 2 * t[i] + t[y < h - 1 ? i + w : i]) / 4; }
  return o;
}
/**
 * 絵を描く板。真ん中が原点、右が+x、下が+y。次の6枚を同時に描く。
 *  pa 面(赤=明るさ、緑=金か、青=光る、濃さ=形)   li 線(赤=白い線、緑=金の線、青=落ちた影)
 *  id 面の番号   gr 彫り   or 線が走る順番   ed 面の縁
 */
class Board {
  constructor(w, h, m = 170) {
    this.w = w + m * 2; this.h = h + m * 2; const long = Math.max(this.w, this.h);
    this.k = LONG / long; this.kd = DATA / long; this.ids = [null]; this.tf = [1, 0, 0, 1, 0, 0]; this.r = rng(77);
    const make = (k, black) => {
      const c = document.createElement('canvas'); c.width = Math.round(this.w * k); c.height = Math.round(this.h * k);
      const g = c.getContext('2d', {willReadFrequently: k === this.kd});
      if (black) { g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); }
      g.setTransform(k, 0, 0, k, c.width / 2, c.height / 2); g.lineJoin = g.lineCap = 'round'; return g;
    };
    this.pa = make(this.k); this.li = make(this.k, 1); this.id = make(this.kd); this.gr = make(this.kd, 1); this.or = make(this.kd, 1);
    this.ed = make(this.kd, 1);
    this.marks = {};
  }
  /** 場所、向き(度)、倍率を変えて fn を描く */
  at([x, y], deg, k, fn) {
    const old = this.tf, [a, b, c, d, e, f] = old, r = deg * Math.PI / 180, C = Math.cos(r) * k, S = Math.sin(r) * k;
    this.tf = [a * C + c * S, b * C + d * S, -a * S + c * C, -b * S + d * C, a * x + c * y + e, b * x + d * y + f]; fn(); this.tf = old;
  }
  /** fn を、そのままと、左右を返した物の2回描く。side は 1 と -1 */
  both(fn) { const old = this.tf, [a, b, c, d, e, f] = old; fn(1); this.tf = [-a, -b, c, d, e, f]; fn(-1); this.tf = old; }
  /** 今の場所と向きで、点の並びを板の上へ写す */
  map(line) { const [a, b, c, d, e, f] = this.tf, o = line.map(([x, y]) => [a * x + c * y + e, b * x + d * y + f]); o.dense = true; return o; }
  /** 名前の付いた点を覚える(鎖を付ける環の場所など) */
  mark(name, p) { this.marks[name] = this.map([p])[0]; }
  /** 点の並びを Canvas の道にする */
  path(q, closed = true) { const p = new Path2D(); q.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); if (closed) p.closePath(); return p; }
  /** 形 q の端から端まで、dir(度)の向きに変わる色 */
  grad(g, q, dir, stops) {
    const [a, b, c, d] = this.tf, r = dir * Math.PI / 180; let vx = a * Math.cos(r) + c * Math.sin(r), vy = b * Math.cos(r) + d * Math.sin(r);
    const l = Math.hypot(vx, vy); vx /= l; vy /= l;
    let lo = 1e9, hi = -1e9; for (const [x, y] of q) { const s = x * vx + y * vy; lo = Math.min(lo, s); hi = Math.max(hi, s); }
    const o = g.createLinearGradient(vx * lo, vy * lo, vx * hi, vy * hi); stops.forEach(([s, col]) => o.addColorStop(clamp(s), col)); return o;
  }
  /**
   * 面を1つ塗る。t 明るさ(0 紺の闇〜.25 深い青〜.5 青緑〜.75 明るい海〜1 白。数、並び、[位置,明るさ]の並び)
   * dir 明るさの変わる向き(度。90で上から下)、g 1で金、e 光る量、a 濃さ、b 縁の丸みの幅、k 丸みの強さ、n 面の傾き、ao 下に落とす影の広さ
   * line ['白'か'金', 太さ]、over 1で、今ある絵の上にだけ重ねる(ふくらみは変えない)
   */
  face(pts, {t = .4, dir = 90, g = 0, e = 0, a = 1, b = 20, k = 1, n = [0, 0], ao = 0, line, over = 0, carve} = {}) {
    const q = this.map(smoothLine(pts, true)), p = this.path(q);
    const list = typeof t === 'number' ? [[0, t], [1, t]] : typeof t[0] === 'number' ? t.map((v, i) => [i / (t.length - 1), v]) : t;
    const P = this.pa; P.globalAlpha = a; P.globalCompositeOperation = over ? 'source-atop' : 'source-over';
    P.fillStyle = this.grad(P, q, dir, list.map(([s, v]) => [s, `rgb(${Math.round(clamp(v) * 255)},${Math.round(g * 255)},${Math.round(e * 255)})`]));
    P.fill(p); P.globalAlpha = 1;
    if (over && (n[0] || n[1])) {
      const id = this.ids.push({b, k, n: this.dirOf(n)}) - 1; this.id.globalCompositeOperation = 'source-atop';
      this.id.fillStyle = `rgb(${id & 255},${id >> 8},77)`; this.id.fill(p); this.id.globalCompositeOperation = 'source-over'; this.rimOf(p);
    }
    if (!over) {
      const L = this.li;
      if (ao) {
        L.save(); L.globalCompositeOperation = 'lighter'; L.shadowColor = 'rgb(0,0,255)'; L.shadowBlur = ao * this.k; L.shadowOffsetX = ao * .25 * this.k;
        L.shadowOffsetY = ao * .4 * this.k; L.fillStyle = '#000'; L.fill(p); L.restore();
      }
      L.fillStyle = '#000'; L.fill(p);
      const id = this.ids.push({b, k, n: this.dirOf(n)}) - 1; this.id.fillStyle = `rgb(${id & 255},${id >> 8},77)`; this.id.fill(p);
      this.gr.fillStyle = '#000'; this.gr.fill(p); this.rimOf(p);
    }
    if (line) this.ink(q, {c: line[0], w: line[1] ?? 7, closed: true, mapped: true, taper: 0});
    return q;
  }
  /** 面の縁を、ふくらみの計算のために細い線で残す */
  rimOf(p) { const g = this.ed; g.fillStyle = '#000'; g.fill(p); g.strokeStyle = '#fff'; g.lineWidth = 1.7 / this.kd; g.stroke(p); }
  /** 面の傾きの向きを、板の上の向きに直す */
  dirOf([x, y]) { const [a, b, c, d] = this.tf, l = Math.hypot(a, b) || 1; return [(a * x + c * y) / l, (b * x + d * y) / l]; }
  /** 線を引く。c '白' '金' '紺'、w 太さ、a 濃さ、taper 入り抜き(0で均一、1で両端が細い、2で終わりだけ細い)、carve 彫りの深さ */
  ink(pts, {c = '白', w = 7, a = 1, taper = 1, carve = 0, closed = false, mapped = false, st} = {}) {
    const q = mapped ? pts : this.map(smoothLine(pts, closed)), sc = mapped ? 1 : Math.hypot(this.tf[0], this.tf[1]); w *= sc;
    const line = closed ? [...q, q[0]] : q, r = ruler(line);
    const wide = s => taper === 0 ? w : taper === 2 ? w * (.18 + .82 * (1 - s) ** .7) : w * (.18 + .82 * Math.sqrt(Math.sin(Math.PI * clamp(s, 0, 1))));
    const n = Math.max(3, Math.ceil(r.total / 10)), L = [], R = [];
    let p;
    if (taper) {
      for (let i = 0; i <= n; i++) {
        const [x, y, dx, dy] = r.at(i / n), h = wide(i / n) / 2; L.push([x + dy * h, y - dx * h]); R.push([x - dy * h, y + dx * h]);
      }
      p = this.path([...L, ...R.reverse()]);
    }
    const draw = (g, style) => {
      g.fillStyle = g.strokeStyle = style; if (taper) g.fill(p); else { g.lineWidth = w; g.stroke(this.path(line, closed)); }
    };
    if (c === '紺') { this.pa.globalCompositeOperation = 'source-atop'; draw(this.pa, `rgba(0,0,0,${a})`); }
    else { this.li.save(); this.li.globalCompositeOperation = 'lighten'; draw(this.li, `rgba(${c === '金' ? '0,255,0' : '255,0,0'},${a})`); this.li.restore(); }
    if (carve) draw(this.gr, `rgba(${Math.round(255 * carve)},0,0,1)`);
    const g = this.or, s0 = st ?? this.r() * .4, m = Math.max(2, Math.ceil(r.total / 26)); g.lineWidth = w + 16;
    for (let i = 0; i < m; i++) {
      const A = r.at(i / m), B = r.at((i + 1) / m), v = Math.round(255 * mix(s0, 1, (i + .5) / m)); g.strokeStyle = `rgb(${v},0,0)`; g.beginPath();
      g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke();
    }
  }
  /** pts の中だけに描く */
  clip(pts, fn) {
    const p = this.path(this.map(smoothLine(pts, true))), all = [this.pa, this.li, this.id, this.gr, this.or, this.ed];
    for (const g of all) { g.save(); g.clip(p); } fn(); for (const g of all) g.restore();
  }
  /** 宝石の菱形。金の枠、紺の溝、4つに割った石 */
  gem(x, y, w, h = w * 1.6, deg = 0) {
    this.at([x, y], deg, 1, () => {
      const R = k => [[0, -h * k], [w * k, 0], [0, h * k], [-w * k, 0]];
      this.face(R(1), {t: [.95, .55, .8, .4], g: 1, b: w * .2, k: 1.3, ao: 26, line: ['白', 4]});
      this.face(R(.78), {t: .04, b: 6, k: -.8});
      const q = .62; this.face([[0, -h * q], [w * q, 0], [0, h * .1], [-w * q, 0]], {t: [.98, .72], e: .55, b: 10, k: 1.2, n: [0, -.25]});
      this.face([[0, h * q], [w * q, 0], [0, h * .1], [-w * q, 0]], {t: [.72, .5], e: .5, b: 10, k: 1.2, n: [0, .25]});
      this.face([[-w * q * .7, -h * .02], [-w * .06, -h * q * .8], [w * .1, -h * .02]], {t: 1, e: 1, over: 1});
      this.ink([[-w * q, 0], [0, h * .1], [w * q, 0]], {w: 4, taper: 0}); this.ink([[0, h * .1], [0, h * q]], {w: 3, taper: 0});
    });
  }
  /** 角柱。道に沿って、金の縁2本と、明るい面(+側)と暗い面(-側)に分ける */
  beam(path, W, {rim = .2, hi = [.5, .34], lo = [.2, .1], dir = 90, gold = [.55, .95, .4, .85, 1, .5], gdir = 60, ao = 40, line = 7, ridge = 5, mid = 0} = {}) {
    this.face(strip(path, W), {t: .05, b: 8, ao, line: ['白', line]});
    this.face(strip(path, W, 1 - rim, 1), {t: gold, dir: gdir, g: 1, b: 15, k: 1.2});
    this.face(strip(path, W, -1, rim - 1), {t: gold.map(v => v * .8), dir: gdir, g: 1, b: 15, k: 1.2});
    const in_ = 1 - rim - .05;
    this.face(strip(path, W, mid, in_), {t: hi, dir, b: 26, n: [0, 0]}); this.face(strip(path, W, -in_, mid), {t: lo, dir, b: 26, n: [0, 0]});
    if (ridge) this.ink(rail(path, W, mid), {w: ridge, a: .9});
  }
  /** 走る波(巻いて連なる波)の彫り。道に沿って並べる。n 数、h 高さ(px)、o 横の位置 */
  scroll(path, n, h, {c = '金', w = 9, off = 0, s0 = .02, s1 = .98, flip = 1, carve = .8, a = 1} = {}) {
    const r = ruler(smoothLine(path)), unit = [
      [-.36, .9, 1], [.04, .98, 1], [.32, .58, 1], [.46, -.22, 1], [.72, -.92, 1], [1.05, -.66, 1], [1.14, -.06, 1], [.93, .32, 1], [.68, .12, 1],
      [.74, -.22, 1], [.92, -.16, 1]];      // 波1つ分の形
    for (let i = 0; i < n; i++) {
      const dense = smoothLine(unit.map(([u, v]) => [u * 100, v * 100, 1])), hh = typeof h === 'function' ? h((i + .5) / n) : h;
      const q = dense.map(([u, v]) => {
        const s = mix(s0, s1, (i + u / 100) / n), [x, y, dx, dy] = r.at(s), k = off - v / 100 * hh * flip; return [x + dy * k, y - dx * k];
      });
      q.dense = true;
      this.ink(q, {c, w, taper: 2, carve, a});
    }
  }
  /** 流れる水の線。帯の中を、長さの違う細い線が道に沿って流れる。n 本数、lo〜hi 幅の中の位置 */
  flow(path, W, n, {lo = -.8, hi = .8, w = 5, c = '白', a = .8, sway = .06, long = [.18, .6], carve = 0} = {}) {
    for (let i = 0; i < n; i++) {
      const o = mix(lo, hi, (i + this.r()) / n), L = mix(long[0], long[1], this.r()), s0 = this.r() * (1 - L), f = this.r() * 6.28, m = 2 + this.r() * 2;
      this.ink(rail(path, W, s => o + Math.sin(s * m * 6.28 + f) * sway, s0, s0 + L), {c, w: w * (.5 + this.r() * .8), a: a * (.5 + this.r() * .5), carve});
    }
  }
  /** 帯の中に、長くとがった切り子の光を並べる。t 明るさ、n 数、o0〜o1 幅の中の位置 */
  shard(path, W, n, {o0 = .05, o1 = .7, t = [.95, .7], a = .9, s0 = .04, s1 = .96, turn = 1, tilt = .22, fat = .5} = {}) {
    for (let i = 0; i < n; i++) {
      const a0 = mix(s0, s1, i / n), a1 = mix(s0, s1, (i + .92) / n), m = mix(a0, a1, turn > 0 ? .28 : .72), o = mix(o0, o1, .15 + .5 * this.r()),
        f = (o1 - o0) * fat;
      const A = rail(path, W, o, a0, a1), top = rail(path, W, s => o + f * (s < m ? (s - a0) / (m - a0) : (a1 - s) / (a1 - m)), a0, a1);
      const q = [...A, ...[...top].reverse()]; q.dense = true; this.face(q, {t, dir: 0, a, over: 1, b: 9, k: .8, n: [0, tilt * (i % 2 ? 1 : -1)]});
    }
  }
  /**
   * 葉の形(ひれ、返し、刃、波がしら)。A と B は根元から先へ向かう2本の縁。A の側が金の縁になる。
   * rim 金の縁の幅(0〜1)、t 面の明るさ[根元,先]、n 切り子の数、ray 筋の数
   */
  leaf(A, B, {rim = .2, t = [.2, .5], hi = .3, n = 4, ray = 3, gold = [.5, 1, .45, .9, .6], ao = 34, line = 7, a = 1, dir, s1 = .97, flip = 1} = {}) {
    const ra = ruler(smoothLine(A)), rb = ruler(smoothLine(B)), pt = (s, u) => {
      const p = ra.at(s), q = rb.at(s); return [mix(p[0], q[0], u), mix(p[1], q[1], u)];
    };
    const wire = (u, s0, s1) => {
      const o = [...Array(25)].map((_, i) => { const s = mix(s0, s1, i / 24); return pt(s, typeof u === 'function' ? u(s) : u); }); o.dense = true; return o;
    };
    const zone = (u0, u1, s0 = 0, s1_ = 1) => { const o = [...wire(u0, s0, s1_), ...wire(u1, s0, s1_).reverse()]; o.dense = true; return o; };
    const [x0, y0] = pt(0, .5), [x1, y1] = pt(1, .5), way = dir ?? Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
    this.face([...smoothLine(A), ...smoothLine(B).slice().reverse()], {t: .05, b: 10, ao, a, line: line ? ['白', line] : undefined});
    if (rim) this.face(zone(s => .012, s => rim * (1 - s * .25), 0, s1), {t: gold, dir: way, g: 1, b: 20, k: 1.4, a});
    const u0 = rim ? rim + .05 : .05; this.face(zone(u0, .94, .02, s1 - .06), {t, dir: way, b: 26, k: 1, a});
    for (let i = 0; i < n; i++) {
      const a0 = mix(u0, .93, i / n), a1 = mix(u0, .93, (i + 1) / n), top = mix(.5, .93, this.r()), low = this.r() * .16;
      this.face(zone(s => mix(a0, a1, .5 - .5 * (s - low) / (top - low)), s => mix(a0, a1, .5 + .42 * (1 - (s - low) / (top - low))), low, top),
        {t: t.map(v => v + hi * (i % 2 ? .35 : 1)), dir: way, a: .85 * a, over: 1, b: 10, k: .7, n: [0, (i % 2 ? .22 : -.22) * flip]});
    }
    for (let i = 1; i <= ray; i++) this.ink(wire(mix(u0, .95, i / (ray + 1)), .03, .62 + .3 * this.r()), {w: 4.5, taper: 2, a: .85});
    return {pt, wire, zone};
  }
  /** 巻く波。道は根元から巻いた先へ。+側に白い泡のふち、波先に水の指が立つ */
  curl(path, W, {foam = .34, t = [.12, .62], n = 4, ray = 8, claw = 6, from = .42, ao = 40, line = 7, flip = 1, a = 1, root = 0} = {}) {
    const r = ruler(smoothLine(path)), w0 = typeof W === 'function' ? W : () => W, up = flip;
    W = root ? s => w0(s) * Math.max(.02, seg(s, 0, root)) ** .7 : w0; const w = W;
    const tipAt = (s, o) => { const [x, y, dx, dy] = r.at(s), k = o * w(s) * up; return [x + dy * k, y - dx * k]; };
    for (let i = 0; i < claw; i++) {
      const s = mix(from, .93, (i + .5 * this.r()) / claw), L = mix(.075, .13, this.r()), p = tipAt(s, .7), q = tipAt(Math.min(1, s + L * .8), .7);
      const m = tipAt(Math.min(1, s + L * .75), 1.55 + .3 * this.r()), e = tipAt(Math.min(1, s + L * 1.7), 1.62 + .5 * this.r());
      this.face([p, [m[0], m[1], 1], e, [mix(m[0], q[0], .45), mix(m[1], q[1], .45), 1], q], {t: [.8, 1], dir: 0, b: 12, k: 1.2, ao: 12, line: ['白', 4], a});
    }
    this.face(strip(path, W), {t: .05, b: 10, ao, line: line ? ['白', line] : undefined, a});
    const [ax, ay] = r.at(0), [bx, by] = r.at(.7), dir = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
    this.face(strip(path, W, -.92 * up, (1 - foam) * up, 0, .985), {t, dir, b: 24, a});
    this.shard(path, W, n, {t: [t[0] + .34, t[1] + .3], o0: up > 0 ? -.8 : -.2, o1: up > 0 ? .3 : .85, a: .8 * a, s1: .92});
    this.face(strip(path, W, s => up * (1 - foam * (.75 + .3 * Math.sin(s * 23 + 1))), .985 * up, .05, .99), {t: [.66, 1, .9], dir, b: 18, k: 1.2, a});
    this.flow(path, W, ray, {lo: -.85, hi: .85, w: 6, a: .75, long: [.2, .55], sway: .05});
    return tipAt(1, 0);
  }
  /**
   * 砕ける波。A は背(泡の側)、B は腹。どちらも根元から波先へ向かう
   * 幅の広い根から立ち上がり、泡のふちから水の指が前へ伸びる
   * t 水の明るさ[根元,先]、foam 泡の幅(0〜1)、claw 指の数、from 指が始まる所、big 指の長さ(px)
   */
  surge(A, B, {t = [.06, .56], n = 6, ray = 8, claw = 8, from = .5, foam = .3, big = 90, ao = 44, line = 8} = {}) {
    const ra = ruler(smoothLine(A)), rb = ruler(smoothLine(B)), pt = (s, u) => {
      const p = ra.at(s), q = rb.at(s); return [mix(p[0], q[0], u), mix(p[1], q[1], u)];
    };
    const wire = (u, s0, s1, m = 48) => {
      const o = [...Array(m + 1)].map((_, i) => { const s = mix(s0, s1, i / m); return pt(s, typeof u === 'function' ? u(s) : u); }); o.dense = true; return o;
    };
    const zone = (u0, u1, s0 = 0, s1 = 1, m = 48) => { const o = [...wire(u0, s0, s1, m), ...wire(u1, s0, s1, m).reverse()]; o.dense = true; return o; };
    const way = s => {
      const [x, y, dx, dy] = ra.at(s), [x1, y1] = rb.at(s), k = (x1 - x) * dy - (y1 - y) * dx > 0 ? 1 : -1; return {T: [dx, dy], N: [-dy * k, dx * k]};
    };
    const go = (p, d, a, b) => [p[0] + d.N[0] * a + d.T[0] * b, p[1] + d.N[1] * a + d.T[1] * b];
    for (let i = 0; i < claw; i++) {
      const s = mix(from, .965, (i + .3 + .5 * this.r()) / claw), d = way(s), L = big * mix(.6, 1.35, s) * (.7 + .6 * this.r()), a = pt(s - .035, .08),
        b = pt(Math.min(1, s + .035), .08);
      const m1 = go(a, d, L * .62, L * .30), tip = go(a, d, L * .26, L * 1.25), m2 = go(b, d, L * .30, L * .34);
      this.face([a, [...m1, 1], tip, [...m2, 1], b], {t: [1, .72], dir: 90, b: L * .16, k: 1.3, ao: 12, line: ['白', 4]});
    }
    this.face(zone(0, 1), {t: .05, b: 12, ao, line: line ? ['白', line] : undefined});
    const [x0, y0] = pt(0, .5), [x1, y1] = pt(.8, .5), dir = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI,
      edge = s => foam * (.30 + .85 * s) * (.66 + .42 * Math.abs(Math.sin(s * 15 + 1)));
    this.face(zone(.03, .97, 0, .99), {t, dir, b: 30, k: 1.1});
    for (let i = 0; i < n; i++) {
      const a0 = mix(.2, .95, i / n), a1 = mix(.2, .95, (i + 1) / n), low = this.r() * .3, top = mix(.6, .97, this.r()), u = s => (s - low) / (top - low);
      this.face(zone(s => mix(a0, a1, .5 - .5 * u(s)), s => mix(a0, a1, .5 + .45 * Math.sin(Math.PI * clamp(u(s)))), low, top),
        {t: [t[0] + (i % 2 ? .1 : .3), t[1] + (i % 2 ? .06 : .26)], dir, a: .85, over: 1, b: 12, k: .8, n: [0, i % 2 ? .24 : -.24]});
    }
    for (let i = 0; i < ray; i++) {
      const u = mix(.22, .96, (i + this.r()) / ray), s0 = this.r() * .35;
      this.ink(wire(s => mix(u, .35, s * s * .4), s0, mix(.6, .95, this.r())), {c: i % 4 === 1 ? '金' : '白', w: 6, a: .8, taper: 1});
    }
    this.face(zone(.015, edge, .03, .995, 90), {t: [.72, 1, .92], dir, b: 18, k: 1.3, ao: 16});
    this.ink(wire(s => edge(s) + .035, .06, .97, 90), {c: '金', w: 6, taper: 1});
    for (let i = 0; i < 9; i++) {
      const s0 = mix(.08, .8, (i + this.r()) / 9), k = .3 + .4 * this.r();
      this.ink(wire(s => edge(s) * k, s0, s0 + .08 + .1 * this.r(), 14), {c: '紺', w: 6, a: .3, taper: 1});
    }
    for (let i = 0; i < 26; i++) {
      const s = this.r() ** .7, [x, y] = pt(s, edge(s) * (1.15 + 1.5 * this.r() ** 2)), r = 3 + 8 * this.r() ** 2;
      this.face([[x - r, y, 1], [x, y - r, 1], [x + r, y, 1], [x, y + r, 1]], {t: [1, .8], b: r, k: 1.2});
    }
    return pt;
  }
  /** 返し。道の s0〜s1 の縁に根を張り、道を戻る向きへとがる。side は + か - の側、out は飛び出す長さ */
  barb(path, W, s0, s1, out, side = 1, o = {}) {
    const r = ruler(smoothLine(path)), at = (s, k, add = 0) => { const [x, y, dx, dy] = r.at(s), h = (W(s) * k + add) * side; return [x + dy * h, y - dx * h]; },
      m = (s0 + s1) / 2;
    const tip = at(s0 - (s1 - s0) * 1.1, 1, out), a = at(mix(s0, s1, .55), 1, out * .42), b = at(s0 - (s1 - s0) * .15, 1, out * .3);
    this.leaf([at(s1, .75), [a[0], a[1], 1], tip], [at(s0, .75), [b[0], b[1], 1], tip], {rim: .3, t: [.3, .85], n: 2, ray: 1, line: 6, ao: 24, flip: side, ...o});
  }
  /** しぶきの粒。点の並びの近くに、しずく形を散らす */
  drops(list) {
    for (const [x, y, r, deg = 0] of list) this.at([x, y], deg, 1, () => {
      this.face([[-r, 0, 1], [0, -r * .8, 1], [r * 1.9, 0], [0, r * .8, 1]], {t: [1, .6], dir: 90, b: r * .8, k: 1.3, line: ['白', 3]});
    });
  }
  /** ふくらみ(法線)、縁からの距離、線の順番を計算して、3枚のテクスチャにする */
  bake({dome = 90, domeK = .55} = {}) {
    const w = this.id.canvas.width, h = this.id.canvas.height, n = w * h, read = g => g.getImageData(0, 0, w, h).data;
    const I = read(this.id), G = read(this.gr), O = read(this.or), E8 = read(this.ed);
    const key = new Int32Array(n), inside = new Uint8Array(n), edge = new Float32Array(n), sil = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const v = I[i * 4 + 3] / 255; inside[i] = v > .5; sil[i] = 4 * v * (1 - v); edge[i] = E8[i * 4] / 255;
      key[i] = inside[i] ? I[i * 4] + I[i * 4 + 1] * 256 : 0; if (key[i] >= this.ids.length) key[i] = 0;
    }
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x; if (sil[i] < .3 && inside[i] && !(inside[i - 1] && inside[i + 1] && inside[i - w] && inside[i + w])) sil[i] = Math.max(sil[i], .8);
    }
    const d = blur3(distance(w, h, edge, .42), w, h), dist = blur3(distance(w, h, sil, .3), w, h);
    let gr = new Float32Array(n); for (let i = 0; i < n; i++) gr[i] = G[i * 4] / 255; gr = blur3(gr, w, h);
    let nx = new Float32Array(n), ny = new Float32Array(n); const s = 1 / this.kd;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x; if (!inside[i]) continue; const q = this.ids[key[i]] ?? {b: 20, k: 0, n: [0, 0]};
      const e = q.k * Math.max(0, 1 - d[i] * s / q.b), E = domeK * Math.max(0, 1 - dist[i] * s / dome);
      nx[i] = -(d[i + 1] - d[i - 1]) / 2 * e - (dist[i + 1] - dist[i - 1]) / 2 * E + q.n[0] + (gr[i + 1] - gr[i - 1]) * 1.6;
      ny[i] = -(d[i + w] - d[i - w]) / 2 * e - (dist[i + w] - dist[i - w]) / 2 * E + q.n[1] + (gr[i + w] - gr[i - w]) * 1.6;
    }
    nx = blur3(nx, w, h); ny = blur3(ny, w, h);
    const out = new Uint16Array(n * 4), f = THREE.DataUtils.toHalfFloat;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, o = ((h - 1 - y) * w + x) * 4; out[o] = f(nx[i]); out[o + 1] = f(-ny[i]); out[o + 2] = f((inside[i] ? dist[i] : -dist[i]) * s / 100);
      out[o + 3] = f(O[i * 4] / 255);
    }
    const nm = new THREE.DataTexture(out, w, h, THREE.RGBAFormat, THREE.HalfFloatType); nm.magFilter = nm.minFilter = THREE.LinearFilter;
    nm.needsUpdate = true;
    const tex = (g, premul) => {
      const x = new THREE.CanvasTexture(g.canvas); x.colorSpace = THREE.NoColorSpace; x.premultiplyAlpha = premul; x.generateMipmaps = true;
      x.minFilter = THREE.LinearMipmapLinearFilter; x.anisotropy = 8; return x;
    };
    const r = rng(9), rim = [], body = [];
    for (let i = 0; i < 60000 && (rim.length < 900 || body.length < 900); i++) {
      const x = Math.floor(r() * w), y = Math.floor(r() * h), j = y * w + x; if (!inside[j]) continue; const p = [(x - w / 2) * s, (y - h / 2) * s];
      if (dist[j] * s < 14 && rim.length < 900) rim.push(p); if (body.length < 900) body.push(p);
    }
    return {pa: tex(this.pa, true), li: tex(this.li, false), nm, w: this.w, h: this.h, rim, body, marks: this.marks};
  }
}
const ART = {
  /** 錨。上が環、下がとがった底。太く重い */
  錨: {w: 1760, h: 2000, long: 2000, size: 640, fill: [0, 1], front: Math.PI / 2, draw(d) {
    const circle = (x, y, r, n = 72) => {
      const o = [...Array(n + 1)].map((_, i) => { const a = i / n * 6.2832 + 1.57; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }); o.dense = true;
      return o;
    };
    const ring = circle(0, -842, 128);
    d.beam(ring, 52, {rim: .26, hi: [.72, .4], lo: [.3, .16], ao: 30});
    d.shard(ring, 52, 5, {t: [1, .8], o0: .1, o1: .6});
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * 6.2832 + .52;
      d.at([Math.cos(a) * 128, -842 + Math.sin(a) * 128], a * 57.3 + 90, 1,
        () => d.face([[-17, -58], [17, -58], [22, 0], [17, 58], [-17, 58], [-22, 0]], {t: [1, .5, .8], g: 1, b: 14, k: 1.3, ao: 14, line: ['白', 4]}));
    }
    d.mark('環', [0, -968]);
    const arm = [[0, 818], [270, 776, 1], [500, 620, 1], [650, 400, 1], [706, 150]], thick = s => mix(182, 82, s ** .8);
    d.both(() => {
      d.beam(arm, thick, {rim: .15, hi: [.56, .4], lo: [.2, .06], dir: 0, ao: 40});
      d.flow(arm, thick, 7, {lo: -.72, hi: -.08, w: 5, a: .55, long: [.2, .5]});
      d.shard(arm, thick, 3, {t: [.98, .7], o0: .06, o1: .4, a: .75});
      d.scroll(arm, 5, s => thick(s) * .27, {off: 66, s0: .18, s1: .88, w: 11});
      d.at([692, 236], -78, 1, () => fluke(d));
    });
    const sh = [[0, -690], [0, 860]], W = s => mix(98, 156, s ** 1.4);
    d.beam(sh, W, {rim: .18, hi: [.3, .1], lo: [.6, .34], dir: 90, gdir: 90, gold: [.95, .5, .9, .4, .8, 1, .5, .9, .4], ao: 60});
    d.shard(sh, W, 2, {t: [1, .72], o0: -.02, o1: -.42, a: .9, fat: .42}); d.shard(sh, W, 2, {t: [.42, .2], o0: .02, o1: .5, a: .9, turn: -1});
    d.flow(sh, W, 7, {lo: .1, hi: .74, a: .5, w: 5});
    d.scroll(rail(sh, W, -.46), 8, 34, {c: '白', w: 9, s0: .16, s1: .7}); d.scroll(rail(sh, W, .46), 8, 34, {c: '金', w: 9, s0: .16, s1: .7, flip: -1});
    d.face([[0, 1010], [170, 850], [290, 666], [140, 600], [0, 500], [-140, 600], [-290, 666], [-170, 850]], {t: .05, ao: 50, line: ['白', 8]});
    d.both(() => {
      d.face([[0, 1000], [166, 842], [280, 668], [226, 668], [124, 826], [0, 938]], {t: [.6, 1, .5, .85], dir: 20, g: 1, b: 20, k: 1.3});
      d.face([[0, 916], [116, 806], [206, 662], [120, 616], [0, 534]], {t: [.6, .16], dir: 110, b: 30});
      d.face([[0, 534], [120, 616], [206, 662], [70, 672]], {t: [1, .7], over: 1, n: [0, -.3]});
      d.face([[0, 916], [116, 806], [168, 724], [40, 800]], {t: [.4, .62], over: 1, n: [.2, .2]});
    });
    d.gem(0, 716, 104, 150);
    d.both(() => {
      const bar = [[0, -540], [620, -540]], w = s => mix(92, 58, s);
      d.beam(bar, w, {rim: .19, hi: [.7, .4], lo: [.22, .08], dir: 0, gdir: 0, ao: 44});
      d.shard(bar, w, 3, {t: [1, .74], o0: .04, o1: .5, a: .85}); d.flow(bar, w, 5, {lo: -.7, hi: -.1, a: .5});
      d.scroll(rail(bar, w, .4), 5, 22, {s0: .28, s1: .82, w: 8, c: '金'});
      for (const [x, h] of [[190, 112], [560, 84]]) d.face([
        [x - 26, -540 - h], [x + 26, -540 - h], [x + 34, -540], [x + 26, -540 + h], [x - 26, -540 + h], [x - 34, -540]
      ],
        {t: [1, .55, .3, .85, .5], g: 1, b: 20, k: 1.4, ao: 26, line: ['白', 6]});
      d.face([[596, -616], [660, -628], [820, -540], [660, -452], [596, -464]], {t: [1, .5, .8, .4], g: 1, b: 34, k: 1.4, ao: 26, line: ['白', 7]});
      d.gem(684, -540, 40, 52);
    });
    d.gem(0, -540, 104, 142);
  }},
  /** 鮫。右向き。口を開け、体を反らせる */
  鮫: {w: 2100, h: 1140, long: 2000, size: 620, fill: [1, 0], dome: 190, domeK: .9, swim: 1, sided: 1, draw(d) {
    d.leaf([[500, 130], [470, 300, 1], [360, 430]], [[330, 150], [350, 290, 1], [360, 430]], {t: [.06, .3], n: 3, ray: 2, hi: .14});
    d.leaf([[-330, 100], [-420, 200, 1], [-520, 252]], [[-450, 80], [-470, 160, 1], [-520, 252]], {t: [.12, .4], n: 2, ray: 2});
    d.leaf([[-590, 60], [-650, 128, 1], [-716, 158]], [[-668, 40], [-682, 90, 1], [-716, 158]], {t: [.12, .4], n: 2, ray: 1, line: 6});
    d.leaf([[290, -210], [170, -350, 1], [40, -468, 1], [-96, -548]], [[-120, -190], [-60, -300, 1], [-52, -420, 1], [-96, -548]],
      {rim: .17, t: [.1, .56], n: 5, ray: 4, hi: .34});
    d.leaf([[-440, -120], [-500, -186, 1], [-574, -222]], [[-560, -96], [-552, -150, 1], [-574, -222]], {t: [.1, .5], n: 2, ray: 1, line: 6});
    d.leaf([[-700, 52], [-812, 128, 1], [-916, 250, 1], [-1000, 412]], [[-800, -30], [-920, 52, 1], [-976, 190, 1], [-1000, 412]],
      {rim: .2, t: [.1, .6], n: 4, ray: 3, flip: -1});
    d.leaf([[-690, -56], [-806, -150, 1], [-926, -330, 1], [-1036, -560]], [[-800, 34], [-938, -80, 1], [-1002, -270, 1], [-1036, -560]],
      {rim: .18, t: [.1, .62], n: 5, ray: 4});
    const T = [[1000, -20], [880, -94, 1], [650, -180, 1], [380, -234, 1], [80, -230, 1], [-220, -184, 1], [-520, -108, 1], [-740, -50, 1], [-900, 0]];
    const low = [[-740, 42, 1], [-560, 74, 1], [-240, 142, 1], [80, 196, 1], [360, 216, 1], [600, 222, 1], [760, 214, 1], [858, 186]];
    const jaw = [[846, 164], [760, 164, 1], [628, 104]], lip = [[912, 34]];
    const skin = [...T, ...low, ...jaw, ...lip];
    d.face([[640, 90], [900, 26], [850, 176], [700, 190]], {t: [.02, .14], dir: 0, b: 10, line: ['白', 5]});
    for (let i = 0; i < 7; i++) {
      const s = i / 6, x = mix(700, 836, s), y = mix(140, 166, s), h = mix(22, 40, s);
      d.face([[x - 12, y + 6], [x - 2, y - h], [x + 13, y + 6]], {t: [1, .8], b: 7, k: 1.2});
    }
    d.face(skin, {t: [.14, .1], b: 16, ao: 40, line: ['白', 9]});
    d.clip(skin, () => {
      const U = [[1000, -14], [700, 6, 1], [420, 18, 1], [100, 16, 1], [-240, -2, 1], [-800, -4]];
      const back = d.leaf(T, U, {rim: 0, t: [.2, .06], n: 0, ray: 0, line: 0, ao: 0, s1: 1.06});
      const cuts = [[.05, .22, .02, .46, .62], [.08, .17, .42, .94, .46], [.34, .56, .14, .62, .26], [.48, .7, .5, .98, .2], [.74, .9, .2, .55, .3]];
      for (const [u0, u1, a, b, t] of cuts) {
        const wave = s => u0 + (u1 - u0) * Math.sin(Math.PI * seg(s, a, b)) ** .7;
        d.face(back.zone(s => mix(u0, u1, .1), wave, a, b), {t: [t + .16, t - .1], dir: 0, over: 1, b: 12, k: .8, n: [0, u0 < .3 ? -.3 : .16]});
      }
      const ru = ruler(smoothLine(U)), saw = s => {
        const k = s * 9, f = k - Math.floor(k); return -30 - 62 * (1 - f) * (.55 + .45 * Math.sin(k * 1.7)) * (s < .16 ? .25 : 1);
      };
      const jag = [...Array(181)].map((_, i) => { const s = i / 180, [x, y] = ru.at(s); return [x, y + 44 + saw(s) * (1 - s * .55)]; });
      jag.dense = true;
      const belly = [...jag, [-820, 60], [-560, 100], [-240, 170], [80, 226], [360, 250], [760, 250], [900, 200], [1020, 40]]; belly.dense = true;
      d.face(belly, {t: [.92, .62, .42], dir: 90, b: 20, k: .9}); d.ink(jag, {w: 6, taper: 0});
      const v = [[960, 40], [600, 132, 1], [200, 132, 1], [-240, 86, 1], [-800, 14]], vw = s => mix(20, 84, Math.sin(Math.PI * clamp(s * .9 + .06)));
      d.shard(v, vw, 5, {t: [1, .82], o0: -.1, o1: .9, a: .85, s0: .2, s1: .98});
      d.shard(v, vw, 4, {t: [.5, .34], o0: -.95, o1: -.2, a: .7, s0: .16, s1: .9, turn: -1});
      d.flow(v, vw, 11, {lo: -.9, hi: .9, w: 5, a: .6, long: [.12, .4]}); d.flow(U, 120, 8, {lo: .2, hi: 1.3, w: 5, a: .45, long: [.14, .4]});
    });
    const vein = [[470, 52], [230, 10], [276, 64], [-40, 10], [8, 62], [-300, 14], [-262, 50], [-660, 4]];
    const band = [[470, 52], [226, -22], [262, 34], [-60, -22], [-20, 30], [-330, -12], [-296, 22], [-660, 4]];
    d.face([...band, ...vein.slice(1, -1).reverse()], {t: [.95, .5, 1, .5, .9, .6], dir: 180, g: 1, b: 14, k: 1.3, ao: 16, line: ['白', 4]});
    for (let i = 0; i < 5; i++) {
      const x = 566 - i * 32, h = 74 - i * 5; d.face([[x, -h + 6], [x + 20, 0, 1], [x - 2, h + 22], [x + 2, 8, 1]], {t: .02, b: 8, k: -1});
      d.ink([[x + 4, -h], [x + 25, 2, 1], [x + 2, h + 26]], {w: 7, carve: .7});
    }
    d.face([[1000, -20], [880, -94, 1], [700, -164, 1], [600, -150], [700, -112], [668, -84], [800, -60], [900, -32]],
      {t: [.3, .74], dir: 0, b: 18, k: 1.2, n: [0, -.15], line: ['白', 5]});
    d.face([[980, -30], [872, -88, 1], [740, -142, 1], [800, -92, 1]], {t: [1, .9], dir: 180, over: 1, n: [0, -.4]});
    d.face([[868, -40], [800, -92, 1], [700, -118], [612, -128], [664, -84], [700, -48], [790, -22, 1]], {t: .015, b: 12, k: -1, line: ['白', 5]});
    d.face(
      [[846, -44], [790, -80], [704, -96], [712, -62], [758, -34, 1], [806, -30, 1]], {t: [.95, .62, .4], dir: 90, g: 1, e: .35, b: 14, k: 1.3, line: ['金', 6]}
    );
    d.face([[822, -46], [786, -68], [728, -80], [750, -56]], {t: 1, g: 1, e: .7, over: 1});
    d.face([[782, -78], [768, -58], [772, -32], [784, -54]], {t: 0, b: 4});
    d.ink([[880, -52], [790, -106, 1], [690, -128], [590, -136]], {c: '金', w: 9, carve: .4});
    d.ink([[960, 22], [780, 60, 1], [628, 104]], {w: 8, carve: .5}); d.ink([[930, -10], [900, 2]], {c: '紺', w: 9});
    for (let i = 0; i < 9; i++) {
      const s = i / 8, x = mix(892, 676, s), y = mix(38, 90, s), h = mix(46, 22, s) * (i % 2 ? .72 : 1);
      d.face([[x - 15, y - 2], [x + 14, y - 8], [x - 8, y + h]], {t: [.94, 1], b: 7, k: 1.2, line: ['白', 2.5]});
    }
    d.gem(330, -118, 34, 58, 82);
    d.leaf([[430, 140], [330, 320, 1], [150, 480, 1], [-60, 556]], [[160, 172], [140, 300, 1], [70, 440, 1], [-60, 556]],
      {rim: .17, t: [.16, .66], n: 5, ray: 4, hi: .34, ao: 60});
    d.gem(300, 176, 30, 40, 40);
    for (const [a, b, c] of [[[-560, -180], [-760, -230, 1], [-960, -200]], [[-880, -20], [-980, 0, 1], [-1080, -40]], [[-60, 540], [-180, 560, 1], [-320, 520]],
      [[-500, 250], [-600, 270, 1], [-720, 240]], [[-90, -540], [-200, -560, 1], [-330, -520]]]) d.ink([a, b, c], {w: 5, taper: 2});
    d.mark('鼻', [1000, -20]); d.mark('口', [800, 120]); d.mark('尾', [-880, -30]);
  }},
  /** 背びれだけ。右へ水を切って進む */
  背びれ: {w: 1560, h: 1060, long: 1400, size: 300, dome: 130, domeK: .8, fill: [1, 0], sided: 1, draw(d) {
    d.surge([[-60, 380], [250, 330, 1], [440, 190, 1], [540, 40, 1], [650, 10, 1], [716, 96]],
      [[-60, 430], [300, 420, 1], [520, 300, 1], [610, 160, 1], [648, 104, 1], [716, 96]], {claw: 8, from: .4, big: 84, foam: .42, n: 4, ray: 5, line: 7});
    d.leaf([[-120, 300], [-360, 268, 1], [-580, 300, 1], [-780, 372]], [[-120, 390], [-360, 380, 1], [-580, 384, 1], [-780, 372]],
      {rim: 0, t: [.6, .2], n: 5, ray: 4, line: 6});
    d.leaf([[500, 380], [452, 70, 1], [230, -250, 1], [-190, -480]], [[-360, 380], [-170, 270, 1], [-58, 40, 1], [-66, -230, 1], [-190, -480]],
      {rim: .15, t: [.05, .55], n: 7, ray: 6, hi: .34, line: 9});
    d.scroll([[170, 300], [150, 60, 1], [60, -170, 1], [-80, -370]], 5, 32, {c: '金', w: 9, s0: .1, s1: .7}); d.gem(250, 110, 56, 92, -10);
    d.leaf([[420, 420], [140, 318, 1], [-240, 356, 1], [-700, 470]], [[420, 450], [120, 452, 1], [-260, 450, 1], [-700, 470]],
      {rim: 0, t: [.95, .3], n: 6, ray: 5, line: 7, ao: 30});
    d.surge([[-300, 470], [60, 424, 1], [380, 372, 1], [580, 236, 1], [690, 190, 1], [770, 270]],
      [[-300, 496], [80, 512, 1], [470, 500, 1], [660, 400, 1], [712, 310, 1], [770, 270]],
      {claw: 9, from: .42, big: 88, foam: .42, n: 5, ray: 7, line: 7, ao: 30});
    d.surge([[120, 470], [-80, 430, 1], [-240, 330, 1], [-330, 316, 1], [-392, 372]], [[120, 492], [-120, 490, 1], [-260, 440, 1], [-318, 392, 1], [-392, 372]],
      {claw: 6, from: .5, big: 50, foam: .45, n: 3, ray: 4, line: 6, ao: 20});
    for (const [x, y, L] of [[-470, 420, 420], [-560, 500, 330], [-260, 512, 520], [240, 516, 420], [-690, 420, 200]]) {
      d.ink([[x + L * .5, y + 6], [x, y - 7, 1], [x - L * .5, y + 4]], {w: 10, taper: 1});
    }
    d.drops([[620, 0, 14, -40], [710, 110, 10, -20], [520, -50, 9, -70], [440, -120, 7, -80], [740, 210, 9, 10], [-330, 180, 10, 220], [-400, 250, 8, 200]]);
    d.mark('先', [-190, -480]); d.mark('根', [40, 420]);
  }},
  /** 銛。右がとがった先。柄に縄を巻く */
  銛: {w: 2000, h: 860, long: 2000, size: 720, fill: [1, 0], dome: 70, draw(d) {
    d.tf = [1, 0, 0, 1.34, 0, 0];      // 穂と柄を太らせる
    const pole = [[-880, 0], [440, 0]];
    d.beam(pole, s => mix(27, 34, s), {rim: .2, hi: [.6, .3], lo: [.2, .08], dir: 0, gdir: 0, ao: 20, line: 6, gold: [.5, 1, .4, .9, .5, 1, .45, .9]});
    const wind = (x0, x1, n, r) => {
      for (let i = 0; i < n; i++) {
        const a = mix(x0, x1, i / n), w = (x1 - x0) / n, g = i % 3 !== 1;
        d.face([[a + 12, -r], [a + 12 + w * .92, -r - 2, 1], [a - 12 + w * .92, r, 1], [a - 12, r + 2]],
          {t: g ? [.95, .5, .22] : [.9, .55, .2], g: g ? 1 : 0, b: 15, k: 1.6, ao: 8, line: ['白', 2.5]});
        d.ink([[a + 8 + w * .5, -r + 8], [a - 8 + w * .5, r - 8]], {c: g ? '金' : '白', w: 3, a: .7});
      }
    };
    wind(-520, -150, 15, 42); wind(120, 330, 9, 46);
    for (const s of [1, -1]) {
      const f = p => p.map(([x, y, c]) => [x, y * s, c]), lit = s < 0;
      d.leaf(f([[520, 40], [380, 92, 1], [250, 124, 1], [96, 186]]), f([[400, 26], [320, 56, 1], [220, 92, 1], [96, 186]]),
        {rim: .3, t: lit ? [.5, .9] : [.2, .56], n: 2, ray: 1, ao: 24, flip: s});
      d.leaf(f([[840, 40], [640, 142, 1], [430, 212, 1], [180, 312]]), f([[560, 40], [500, 110, 1], [380, 178, 1], [180, 312]]),
        {rim: .3, t: lit ? [.6, .96] : [.24, .66], n: 4, ray: 3, ao: 40, line: 8, flip: s});
      d.leaf(f([[620, 96], [470, 160, 1], [360, 184, 1], [262, 196]]), f([[540, 70], [440, 118, 1], [350, 156, 1], [262, 196]]),
        {rim: 0, t: lit ? [.96, 1] : [.6, .8], n: 1, ray: 0, ao: 16, line: 5});
    }
    const blade = [[1000, 0], [860, -56, 1], [660, -104, 1], [520, -84], [410, 0], [520, 84], [660, 104, 1], [860, 56, 1]];
    d.face(blade, {t: .05, b: 12, ao: 44, line: ['白', 8]});
    for (const s of [1, -1]) {
      const f = p => p.map(([x, y, c]) => [x, y * s, c]), lit = s < 0;
      d.face(f([[994, 0], [858, 52, 1], [660, 98, 1], [530, 80], [660, 70, 1], [840, 32, 1]]), {t: [.5, 1, .5, .95, .6], dir: 180, g: 1, b: 18, k: 1.5});
      d.face(f([[930, 3], [820, 30, 1], [660, 60, 1], [560, 62], [500, 4]]), {t: lit ? [.8, .95, .5] : [.4, .12, .3], dir: 180, b: 20, k: 1.1, line: ['白', 4]});
      d.face(f([[900, 5], [700, 18], [640, 40], [660, 5]]), {t: lit ? [1, .95] : [.62, .4], dir: 180, over: 1, n: [0, -.3 * s]});
    }
    d.ink([[990, 0], [640, 0]], {w: 7});
    d.face([[330, -52], [420, -66], [446, 0], [420, 66], [330, 52]], {t: [1, .5, .85, .3], g: 1, b: 26, k: 1.5, ao: 20, line: ['白', 5]});
    d.gem(560, 0, 62, 112, 90); d.gem(386, 0, 24, 30, 90);
    d.tf = [1, 0, 0, 1, 0, 0];
    const ring = [...Array(49)].map((_, i) => { const a = i / 48 * 6.2832; return [-926 + Math.cos(a) * 62, Math.sin(a) * 62]; }); ring.dense = true;
    d.beam(ring, 21, {rim: .34, hi: [.9, .5], lo: [.4, .2], ao: 14, line: 5, ridge: 0});
    d.face([[-884, 0], [-846, -64], [-780, -54], [-734, 0], [-780, 54], [-846, 64]], {t: [1, .5, .8, .35], g: 1, b: 26, k: 1.5, ao: 14, line: ['白', 5]});
    d.gem(-812, 0, 20, 34, 90);
    d.mark('環', [-980, 0]); d.mark('先', [1000, 0]); d.mark('石', [560, 0]);
  }},
  /** 鉤。右へ飛び、3本の爪は後ろ(左)へ反る。左の環に綱が付く */
  鉤: {w: 1640, h: 1420, long: 1600, size: 440, fill: [1, 0], draw(d) {
    const claw = (P, W, o) => {
      d.beam(P, W, {rim: .2, hi: [.62, .9], lo: [.12, .34], ao: 44, line: 8, ridge: 5, ...o}); d.shard(P, W, 3, {t: [1, .8], o0: .04, o1: .6, a: .85, s1: .9});
      d.flow(P, W, 5, {lo: -.7, hi: -.1, a: .6}); d.scroll(P, 4, s => W(s) * .34, {off: 0, s0: .1, s1: .6, w: 9});
    };
    const taper = w => s => w * (1 - s) ** .62 + 3;
    for (const s of [1, -1]) {
      const f = p => p.map(([x, y, c]) => [x, y * s, c]);
      const arm = f([[430, -20], [640, -90, 1], [724, -300, 1], [610, -530, 1], [340, -640, 1], [40, -606, 1], [-200, -460]]), W = taper(106);
      d.barb(arm, W, .70, .80, 130, s); d.barb(arm, W, .84, .90, 84, s);                    // 返し: 爪の内側に立つ、逆さのとげ
      claw(arm, W, {dir: 180, gdir: 180});
    }
    const pole = [[-600, 0], [420, 0]];
    d.beam(pole, s => mix(60, 84, s), {rim: .2, hi: [.66, .3], lo: [.24, .08], dir: 0, gdir: 0, ao: 40, gold: [.5, 1, .45, .9, .5, 1, .5]});
    d.shard(pole, 70, 3, {t: [1, .7], o0: 0, o1: .6}); d.scroll(rail(pole, 70, -.36), 7, 24, {w: 8, s0: .14, s1: .74});
    for (const x of [-520, -110, 280]) d.face([[x - 26, -92], [x + 26, -96], [x + 34, 0], [x + 26, 96], [x - 26, 92], [x - 34, 0]],
      {t: [1, .55, .3, .85, .5], g: 1, b: 20, k: 1.4, ao: 24, line: ['白', 6]});
    const near = [[470, 10], [560, 120, 1], [500, 260, 1], [320, 330, 1], [110, 300, 1], [-50, 176]]; d.barb(near, taper(92), .72, .84, 84, -1);
    claw(near, taper(92), {dir: 180, gdir: 180, ao: 60});
    const ring = [...Array(61)].map((_, i) => { const a = i / 60 * 6.2832; return [-704 + Math.cos(a) * 92, Math.sin(a) * 92]; }); ring.dense = true;
    d.beam(ring, 34, {rim: .28, hi: [.8, .4], lo: [.34, .16], ao: 24, ridge: 4}); d.mark('環', [-790, 0]);
    d.face([[640, 0], [560, -110], [440, -150], [330, -96], [290, 0], [330, 96], [440, 150], [560, 110]], {t: .05, ao: 50, line: ['白', 8]});
    d.face([[630, 0], [554, -102], [440, -140], [336, -90], [300, 0], [336, 90], [440, 140], [554, 102]], {t: [1, .5, .9, .4], dir: 60, g: 1, b: 36, k: 1.4});
    d.gem(452, 0, 92, 132, 90); d.mark('先', [640, 0]); d.mark('中', [200, 0]);
  }},
  /** 灯台。岩の岬に立ち、波が打ち寄せる */
  灯台: {w: 1480, h: 2000, long: 2000, size: 720, fill: [0, 1], dome: 70, domeK: .4, lamp: 1, draw(d) {
    const TOP = -430, BASE = 610, W = y => 142 + 112 * ((y - TOP) / (BASE - TOP)) ** 1.7, EL = .2;
    const on = (th, y, w = W(y)) => [Math.sin(th) * w, y + Math.cos(th) * w * EL];
    const arc = (y, w, a = -1.5708, b = 1.5708, n = 26) => { const o = [...Array(n + 1)].map((_, i) => on(mix(a, b, i / n), y, w)); o.dense = true; return o; };
    const belt = (y0, y1, w0, w1, a = -1.5708, b = 1.5708) => { const o = [...arc(y0, w0, a, b), ...arc(y1, w1, a, b).reverse()]; o.dense = true; return o; };
    const lit = th => .10 + .62 * Math.max(0, Math.cos(th + .72)) ** 1.3 + .16 * seg(th, 1.05, 1.5);
    const metal = [[0, .3], [.14, .75], [.3, 1], [.5, .6], [.74, .3], [.92, .22], [1, .6]];
    const rock = (p, t, o = {}) => d.face(p, {t, dir: 100, b: 20, k: 1.1, ...o});
    const swell = {
      右: [[[720, 960], [748, 800, 1], [700, 640, 1], [590, 540, 1], [480, 570]], [[380, 960], [560, 840, 1], [600, 720, 1], [560, 630, 1], [480, 570]]],
      左: [[[700, 960], [744, 760, 1], [690, 560, 1], [560, 470, 1], [440, 530]], [[340, 960], [540, 820, 1], [590, 680, 1], [540, 590, 1], [440, 530]]],
    };
    d.both(m => d.surge(...(m > 0 ? swell.右 : swell.左), {claw: 6, from: .45, big: 74, foam: .4, n: 4, ray: 5, line: 7}));
    const cape = [[-600, 960], [-540, 800], [-470, 770], [-400, 660], [-300, 640], [-230, 560], [240, 560], [330, 640], [420, 660],
      [470, 760], [570, 800], [630, 960], [420, 1000, 1], [0, 1016, 1], [-400, 1000, 1]];
    rock(cape, .04, {ao: 40, line: ['白', 8]});
    const stones = [
      [[.42, .1], [-590, 954], [-530, 806], [-440, 860], [-420, 980]],
      [[.72, .3], [-526, 802], [-466, 776], [-398, 668], [-350, 790], [-436, 852]],
      [[.6, .2], [-392, 664], [-298, 646], [-226, 570], [-160, 700], [-250, 820], [-344, 786]],
      [[.3, .08], [-436, 866], [-346, 798], [-250, 832], [-200, 1002], [-412, 984]],
      [[.4, .14], [-152, 700], [-220, 572], [40, 572], [80, 740], [-60, 800]],
      [[.52, .16], [-240, 828], [-152, 710], [-60, 810], [-30, 1008], [-190, 1002]],
      [[.26, .06], [-50, 806], [84, 750], [200, 850], [180, 1002], [-20, 1008]],
      [[.3, .1], [90, 740], [50, 572], [234, 570], [326, 648], [300, 770], [206, 838]],
      [[.36, .14], [334, 650], [414, 668], [464, 766], [400, 850], [308, 772]],
      [[.2, .05], [214, 850], [304, 782], [394, 858], [420, 988], [190, 1002]],
      [[.3, .1], [472, 768], [566, 806], [618, 954], [430, 986], [406, 854]],
    ];
    for (const [t, ...p] of stones) rock(p, t);
    d.face(belt(TOP, BASE, W(TOP), W(BASE)), {t: .03, ao: 60});
    const side = [...[...Array(30)].map((_, i) => { const y = mix(TOP, BASE, i / 29); return [-W(y), y]; }), ...arc(BASE, W(BASE)),
      ...[...Array(30)].map((_, i) => { const y = mix(BASE, TOP, i / 29); return [W(y), y]; }), ...arc(TOP, W(TOP)).reverse()];
    side.dense = true;
    d.face(side, {t: .03, b: 8, ao: 50, line: ['白', 8]});
    const rows = [BASE]; for (let i = 0; i < 13; i++) rows.push(rows.at(-1) - mix(96, 64, i / 12) * .985); const belts = {4: 1, 9: 1};
    for (let i = 0; i < 13; i++) {
      const y0 = rows[i] - 4, y1 = Math.max(TOP + 2, rows[i + 1] + 4); if (y1 > y0 - 20) continue;
      if (belts[i]) {
        d.face(belt(y1 - 4, y0 + 4, W(y1), W(y0)), {t: [.3, .5, .2, .08], dir: 0, b: 14, ao: 14});
        for (const y of [y0 - 2, y1 + 12]) d.face(belt(y - 13, y + 5, W(y) + 7, W(y) + 7), {t: metal, dir: 0, g: 1, b: 12, k: 1.4, ao: 14, line: ['白', 3]});
        const m = (y0 + y1) / 2 + 2; d.scroll(arc(m, W(m), -1.3, 1.3), 6, 21, {c: '金', w: 8, s0: 0, s1: 1}); continue;
      }
      const N = 7, step = 3.1416 / N;
      for (let j = -1; j <= N; j++) {
        const a = -1.5708 + (j + (i % 2) * .5) * step, b = a + step, g = .026, A = Math.max(-1.5708, a + g), B = Math.min(1.5708, b - g);
        if (B - A < .05) continue; const t = lit((A + B) / 2) + (d.r() - .5) * .16;
        d.face(belt(y1, y0, W(y1), W(y0), A, B), {t: [t + .12, t - .08], dir: 90, b: 13, k: 1.2});
      }
    }
    const door = (x, y, w, h, o = {}) => {
      const p = k => [[x - w * k, y], [x - w * k, y - h * .55], [x - w * .8 * k, y - h * .55 - w * k * .75, 1], [x, y - h * .55 - w * 1.25 * k],
        [x + w * .8 * k, y - h * .55 - w * k * .75, 1], [x + w * k, y - h * .55], [x + w * k, y]];
      d.face(p(1), {t: [1, .5, .85, .4], g: 1, b: 12, k: 1.4, ao: 18, line: ['白', 4]}); d.face(p(.68), {t: [.75, 1], e: .8, b: 8, ...o});
      d.ink([[x, y - 2], [x, y - h * .55 - w * .8]], {c: '紺', w: 6, taper: 0});
    };
    door(-34, -168, 30, 92); door(28, 268, 34, 104); door(-20, 664, 68, 190, {t: [.5, .9], e: .45}); d.gem(-20, 452, 26, 34);
    for (let i = 0; i < 4; i++) d.face([[-104 - i * 12, 672 + i * 26], [66 + i * 12, 676 + i * 26], [76 + i * 12, 694 + i * 26], [-112 - i * 12, 690 + i * 26]],
      {t: [.9, .5], b: 8, ao: 10, line: ['白', 3]});
    const cor = [...arc(TOP + 6, W(TOP) + 4), ...arc(TOP - 92, 244).reverse()]; cor.dense = true;
    d.face(cor, {t: [.5, .3, .08], dir: 0, b: 16, ao: 30, line: ['白', 6]});
    for (let i = 0; i <= 8; i++) {
      const th = mix(-1.35, 1.35, i / 8), a = on(th - .06, TOP + 2, W(TOP) + 6), b = on(th + .06, TOP + 2, W(TOP) + 6), c = on(th + .07, TOP - 88, 242),
        e = on(th - .07, TOP - 88, 242);
      d.face([a, b, c, e], {t: [lit(th) + .5, lit(th) + .1], g: 1, b: 10, k: 1.4});
    }
    const R = 254, FL = TOP - 74, full = [...Array(61)].map((_, i) => { const a = i / 60 * 6.2832; return [Math.sin(a) * R, FL - 24 + Math.cos(a) * R * EL]; });
    full.dense = true; d.face(belt(FL - 26, FL + 4, R, R - 4), {t: metal, dir: 0, g: 1, b: 13, k: 1.4, ao: 20, line: ['白', 4]});
    d.face(full, {t: [.1, .3], b: 10, line: ['白', 5]});
    const rail_ = (a, b, n) => {
      for (let i = 0; i <= n; i++) { const th = mix(a, b, i / n), p = on(th, FL - 24, R - 8); d.ink([p, [p[0], p[1] - 92]], {c: '金', w: 11, taper: 0}); }
      for (const h of [46, 92]) d.ink(arc(FL - 24 - h, R - 8, a, b, 40), {c: '金', w: h > 60 ? 13 : 8, taper: 0});
    };
    rail_(1.72, 4.56, 8);
    const LR = 134, Y0 = FL - 34, Y1 = Y0 - 236; const room = [...arc(Y1, LR).slice().reverse(), ...arc(Y0, LR)]; room.dense = true;
    d.face(room, {t: [.6, .8, .5], dir: 0, e: .3, b: 10, ao: 16, line: ['白', 6]});
    d.face([[0, Y1 + 14], [62, Y1 + 66, 1], [78, (Y0 + Y1) / 2 + 14, 1], [62, Y0 - 24, 1], [0, Y0 + 16], [-62, Y0 - 24, 1], [-78, (Y0 + Y1) / 2 + 14, 1],
      [-62, Y1 + 66, 1]],
      {t: 1, e: 1, b: 30, k: 1});
    for (let i = 1; i < 7; i++) { const y = mix(Y1 + 30, Y0, i / 7); d.ink([[-70, y], [0, y + 14, 1], [70, y]], {c: '金', w: 4, taper: 1}); }
    d.mark('灯', [0, (Y0 + Y1) / 2 + 14]);
    for (let i = 0; i < 6; i++) {
      const a = mix(-1.5, 1.5, i / 6), b = mix(-1.5, 1.5, (i + 1) / 6); d.ink([on(a, Y1 + 6, LR), on(b, Y0, LR)], {w: 4, a: .8, taper: 0});
      d.ink([on(b, Y1 + 6, LR), on(a, Y0, LR)], {w: 4, a: .8, taper: 0});
    }
    for (let i = 0; i <= 6; i++) {
      const th = mix(-1.5, 1.5, i / 6), p = on(th, Y1, LR), q = on(th, Y0, LR), k = 4 + 5 * Math.cos(th);
      d.face([[p[0] - k, p[1]], [p[0] + k, p[1]], [q[0] + k, q[1]], [q[0] - k, q[1]]], {t: [1, .6], g: 1, b: 6, k: 1.4});
    }
    d.face(belt(Y0 - 12, Y0 + 14, LR + 8, LR + 8), {t: metal, dir: 0, g: 1, b: 12, k: 1.4, ao: 12, line: ['白', 4]}); rail_(-1.5708, 1.5708, 9);
    const RR = 176, dome = [[-RR, Y1], [-150, Y1 - 62, 1], [-86, Y1 - 128, 1], [0, Y1 - 158, 1], [86, Y1 - 128, 1], [150, Y1 - 62, 1], [RR, Y1]];
    const roof = [...smoothLine(dome), ...arc(Y1, RR).reverse()];
    roof.dense = true; d.face(roof, {t: [.2, .05], b: 10, ao: 30, line: ['白', 7]});
    const rib = th => {
      const o = [...Array(14)].map((_, i) => {
        const s = i / 13 * 1.5; return [Math.sin(th) * RR * Math.cos(s), Y1 - Math.sin(s) * 158 + Math.cos(th) * RR * EL * Math.cos(s)];
      });
      o.dense = true; return o;
    };
    for (let i = 0; i < 6; i++) {
      const a = mix(-1.5, 1.5, i / 6) + .05, b = mix(-1.5, 1.5, (i + 1) / 6) - .05, q = [...rib(a), ...rib(b).reverse()], t = lit((a + b) / 2); q.dense = true;
      d.face(q, {t: [t + .24, t - .06], b: 20, k: 1.2});
    }
    for (let i = 0; i <= 6; i++) d.ink(rib(mix(-1.5, 1.5, i / 6)), {c: '金', w: 9, taper: 2, carve: 0});
    d.face(belt(Y1 - 14, Y1 + 16, RR + 8, RR + 8), {t: metal, dir: 0, g: 1, b: 14, k: 1.5, ao: 22, line: ['白', 4]});
    d.face([[-26, Y1 - 150], [-36, Y1 - 178, 1], [0, Y1 - 206], [36, Y1 - 178, 1], [26, Y1 - 150]], {t: [1, .5, .8], g: 1, b: 16, k: 1.5, line: ['白', 4]});
    d.face([[-9, Y1 - 200], [0, -1000], [9, Y1 - 200]], {t: [1, .6], g: 1, b: 6, line: ['白', 4]});
    d.both(m => d.surge([[30 * m, 966], [260, 958, 1], [470, 900, 1], [620, 800, 1], [720, 800, 1], [770, 880]],
      [[30 * m, 996], [300, 1012, 1], [540, 1000, 1], [680, 950, 1], [724, 910, 1], [770, 880]], {claw: 6, from: .5, big: 62, foam: .42, n: 4, ray: 5, line: 7}));
    d.drops([[-560, 510, 13, -60], [-660, 540, 9, -110], [-470, 480, 8, -40], [620, 560, 11, -80], [720, 610, 8, -50], [-706, 740, 9, 200], [560, 760, 8, -120]]);
    d.mark('足', [0, 960]);
  }},
  /** 檣(帆柱)。帆桁3本に、たたんだ帆と索具 */
  檣: {w: 1560, h: 2000, long: 2000, size: 800, fill: [0, 1], dome: 40, domeK: .4, draw(d) {
    const yards = [[-560, 330, 24], [-170, 500, 30], [300, 640, 36]], pole = [[0, 950], [0, -800]], PW = s => mix(52, 20, s);
    d.both(() => {
      const foot = [[640, 960], [560, 968], [480, 974], [400, 980], [330, 984]], head = [66, 250];
      foot.forEach((f, i) => d.ink([f, [head[0] - i * 7, head[1]]], {c: '金', w: 8, taper: 0, st: .1}));
      for (let i = 1; i < 15; i++) {
        const k = 1 - (1 - i / 15) ** 1.25, a = [mix(foot[0][0], head[0], k), mix(foot[0][1], head[1], k)],
          b = [mix(foot[4][0], head[0] - 28, k), mix(foot[4][1], head[1], k)];
        d.ink([a, [mix(a[0], b[0], .5), mix(a[1], b[1], .5) + 7, 1], b], {w: 5, taper: 0, a: .85});
      }
      const f2 = [[124, 214], [104, 222], [80, 228]]; f2.forEach((f, i) => d.ink([f, [30 - i * 5, -270]], {c: '金', w: 6, taper: 0}));
      for (let i = 1; i < 10; i++) {
        const k = i / 10; d.ink([[mix(124, 30, k), mix(214, -270, k)], [mix(80, 20, k), mix(228, -270, k)]], {w: 4, taper: 0, a: .8});
      }
      for (const [y, L] of yards) d.ink([[L - 20, y - 4], [L * .45, y - 120, 1], [16, y - 210]], {w: 5, taper: 0, a: .9});
      d.ink([[640, 300], [560, 60, 1], [500, -160]], {w: 4, taper: 0, a: .8});
      d.ink([[500, -170], [400, -380, 1], [330, -550]], {w: 4, taper: 0, a: .8});
      d.ink([[330, -560], [150, -720, 1], [8, -850]], {w: 4, taper: 0, a: .8});
    });
    d.leaf([[6, -872], [160, -920, 1], [300, -860, 1], [470, -900]], [[6, -800], [150, -846, 1], [290, -790, 1], [470, -900]],
      {rim: .18, t: [.4, .86], n: 4, ray: 3, ao: 14, line: 5});
    d.beam(pole, PW, {rim: .22, hi: [.2, .1], lo: [.6, .36], gdir: 90, ao: 40, gold: [.9, .5, 1, .45, .9, .5, 1, .5]});
    d.shard(pole, PW, 5, {t: [1, .7], o0: -.05, o1: -.6, a: .85}); d.flow(pole, PW, 6, {lo: .1, hi: .7, a: .5, w: 4, long: [.1, .3]});
    for (const y of [900, 780, 640, 470, 60, -60, -330, -440, -690]) {
      const w = PW((950 - y) / 1750) + 9;
      d.face([[-w, y - 15], [0, y - 9, 1], [w, y - 15], [w, y + 15], [0, y + 22, 1], [-w, y + 15]],
        {t: [.6, 1, .4, .3], dir: 0, g: 1, b: 13, k: 1.5, ao: 14, line: ['白', 4]});
    }
    for (const [y, L, h] of yards) {
      d.both(() => {
        const yard = [[0, y], [L, y + 6]], w = s => mix(h * .62, h * .3, s ** 1.4), n = Math.round(L / 92), lump = s => {
          const k = Math.abs(Math.sin(Math.PI * clamp(s) * n)); return h * (.72 + .62 * k ** .55) * (1 - .45 * s ** 2);
        };
        const cloth = [[0, y - h * .95], [L * .9, y - h * .62]];
        d.face(strip(cloth, lump), {t: [.96, .62, .22], dir: 90, b: 26, k: 1.3, ao: 30, line: ['白', 6]});
        for (let i = 0; i < n; i++) {
          const a = i / n + .012, b = (i + 1) / n - .012;
          d.face(strip(cloth, s => lump(s) * .92, -.05, .95, a, b), {t: [1, .72], b: 24, k: 1.2, over: 1, n: [0, -.22]});
          d.face(strip(cloth, s => lump(s) * .92, -.9, -.4, a, b), {t: [.4, .16], over: 1, b: 16, n: [0, .3]});
        }
        d.flow(cloth, h, 6, {lo: -.7, hi: .85, w: 5, a: .7, long: [.08, .24], sway: .16});
        d.beam(yard, w, {rim: .26, hi: [.6, .4], lo: [.2, .1], dir: 0, gdir: 0, ao: 24, line: 6, ridge: 0});
        for (let i = 0; i <= n; i++) {
          const x = L * .9 * i / n + (i ? 0 : 16), q = h * (1.05 - .4 * (i / n) ** 2), yy = y - h * .95 + (h * .33) * i / n;
          d.face([[x - 9, yy - q * .74], [x + 9, yy - q * .74], [x + 13, yy + q * .3, 1], [x + 9, y + h * .66], [x - 9, y + h * .66], [x - 5, yy + q * .3, 1]],
            {t: [1, .5, .9, .4], g: 1, b: 9, k: 1.5, ao: 10, line: ['白', 3]});
        }
        d.face([[L - 24, y - h * .5], [L + 10, y - h * .6], [L + 56, y + 6], [L + 10, y + h * .75], [L - 24, y + h * .6]],
          {t: [1, .5, .8, .4], g: 1, b: 16, k: 1.5, ao: 14, line: ['白', 5]});
      });
      d.gem(0, y - 4, h * 1.25, h * 1.8);
    }
    const nest = [[-96, 262], [-136, 150], [-128, 138], [0, 156, 1], [128, 138], [136, 150], [96, 262], [0, 282, 1]];
    d.face(nest, {t: [.5, .36, .1], dir: 0, b: 20, ao: 40, line: ['白', 7]});
    for (let i = 0; i < 7; i++) {
      const u = mix(-1, 1, i / 6); d.ink([[u * 128, 152 + 14 * (1 - u * u)], [u * 92, 260 + 14 * (1 - u * u)]], {c: '金', w: 7, taper: 0, carve: .6});
    }
    for (const [y, w] of [[146, 140], [256, 102]]) d.face([[-w, y - 12], [0, y + 6, 1], [w, y - 12], [w, y + 12], [0, y + 30, 1], [-w, y + 12]],
      {t: [.5, 1, .4, .3], dir: 0, g: 1, b: 13, k: 1.5, ao: 16, line: ['白', 4]});
    d.both(() => d.leaf([[6, -850], [66, -872, 1], [84, -930, 1], [62, -992]], [[6, -880], [40, -896, 1], [52, -936, 1], [62, -992]],
      {rim: .4, t: [.6, .95], n: 0, ray: 0, line: 5, ao: 12}));
    d.face([[0, -1040], [20, -960, 1], [14, -860], [-14, -860], [-20, -960, 1]], {t: [1, .6, .9], g: 1, b: 12, k: 1.5, line: ['白', 5]});
    d.gem(0, -846, 34, 50); d.mark('先', [0, -1030]);
    d.beam([[-700, 936], [0, 990, 1], [700, 936]], s => 30,
      {rim: .28, hi: [.5, .7, .5], lo: [.2, .1], dir: 0, gdir: 0, ao: 34, line: 7, gold: [.4, 1, .5, .95, .5, 1, .4]});
    d.scroll([[-640, 940], [0, 988, 1], [640, 940]], 16, 12, {c: '金', w: 7});
    d.both(m => d.surge([[20 * m, 966], [170, 950, 1], [300, 890, 1], [390, 800, 1], [470, 800, 1], [510, 870]],
      [[20 * m, 996], [200, 1008, 1], [360, 990, 1], [440, 930, 1], [470, 896, 1], [510, 870]], {claw: 6, from: .5, big: 56, foam: .42, n: 3, ray: 5, line: 6}));
    d.mark('足', [0, 970]);
  }},
  /** 冠。波が立ち上がって、玉座と冠の形になった物(正面) */
  冠: {w: 1800, h: 1900, long: 1900, size: 560, fill: [0, 1], dome: 90, draw(d) {
    d.both(() => {
      d.surge([[850, 930], [905, 640, 1], [905, 270, 1], [835, -50, 1], [700, -230, 1], [560, -226, 1], [462, -110]],
        [[300, 940], [500, 730, 1], [640, 440, 1], [700, 160, 1], [672, -10, 1], [580, -90, 1], [462, -110]],
        {claw: 9, from: .52, big: 104, foam: .36, n: 7, ray: 10});
    });
    const back = [[-350, 380], [-396, 60, 1], [-372, -300], [0, -360], [372, -300], [396, 60, 1], [350, 380]];
    d.face(back, {t: [.1, .24, .04], b: 20, ao: 60, line: ['白', 8]});
    d.clip([[-318, 380], [-360, 60, 1], [-336, -270], [0, -326], [336, -270], [360, 60, 1], [318, 380]], () => {
      for (let j = 0; j < 9; j++) for (let i = -4; i <= 4; i++) {
        const x = (i + (j % 2) * .5) * 104, y = -290 + j * 78, r = 58, o = q => {
          const k = [...Array(17)].map((_, m) => {
            const a = Math.PI + m / 16 * Math.PI; return [x + Math.cos(a) * r * q, y + 58 + Math.sin(a) * r * q * 1.05];
          });
          k.dense = true; return k;
        };
        const t = clamp(.62 - Math.hypot(x, y - 10) / 620, .08, .6); const s = [...o(1), [x, y + 104]]; s.dense = true;
        d.face(s, {t: [t + .3, t, .04], b: 16, k: 1.1}); d.ink(o(.7), {w: 6, taper: 0, a: .8, carve: .5});
        d.ink(o(.4), {c: '金', w: 5, taper: 0, a: .9, carve: .4});
      }
    });
    d.both(() => {
      const post = [[352, 400], [404, 60, 1], [376, -330]];
      d.beam(post, s => mix(46, 40, s), {rim: .24, hi: [.7, .5], lo: [.24, .12], ao: 40, gdir: 90, gold: [1, .5, .9, .4, .9, .5]});
      d.shard(post, 42, 4, {t: [1, .74], o0: -.5, o1: .5, a: .8});
    });
    d.both(() => {
      d.leaf([[452, -430], [540, -560, 1], [524, -660, 1], [628, -800]], [[300, -400], [410, -530, 1], [444, -650, 1], [628, -800]],
        {rim: .22, t: [.12, .66], n: 4, ray: 3, line: 8});
      d.leaf([[250, -390], [300, -560, 1], [280, -720, 1], [330, -880]], [[90, -400], [180, -540, 1], [210, -700, 1], [330, -880]],
        {rim: .2, t: [.16, .7], n: 4, ray: 3, line: 8});
      d.gem(196, -560, 30, 48, 8);
    });
    for (const m of [1, -1]) {
      const f = p => p.map(([x, y, c]) => [x * m, y, c]);
      d.leaf(f([[150, -390], [120, -590, 1], [74, -800, 1], [0, -1000]]), f([[0, -390], [0, -590], [0, -800], [0, -1000]]),
        {rim: .26, t: m > 0 ? [.1, .5] : [.5, .92], n: 3, ray: 2, line: 8, flip: m});
    }
    d.gem(0, -610, 62, 118);
    const ring = [[-450, -420], [0, -330, 1], [450, -420]];
    d.beam(ring, 58, {rim: .24, hi: [.6, .3], lo: [.2, .1], dir: 0, gdir: 0, ao: 40, line: 8, gold: [.4, 1, .5, .95, .45, 1, .5, .9, .3]});
    d.scroll(ring, 10, 24, {c: '金', w: 8, s0: .06, s1: .94}); d.gem(0, -350, 56, 72);
    d.both(() => { d.gem(240, -382, 32, 44, -10); d.gem(424, -418, 30, 42, -14); });
    const fall = [[-330, 420], [330, 420], [380, 800], [-380, 800]]; d.face(fall, {t: [.7, .3, .1], b: 20, ao: 40, line: ['白', 7]});
    for (let i = 0; i < 9; i++) {
      const u = mix(-.92, .92, i / 8), x0 = u * 320, x1 = u * 372;
      d.shard([[x0, 430], [x0 + (d.r() - .5) * 20, 600, 1], [x1, 800]], 40, 2, {t: [1, .6], o0: -.7, o1: .6, a: .75});
    }
    d.flow([[0, 424], [0, 800]], 340, 18, {lo: -.95, hi: .95, w: 6, a: .8, sway: .015, long: [.3, .8]});
    const seat = [[-400, 392], [-300, 340], [300, 340], [400, 392], [360, 450], [0, 474, 1], [-360, 450]];
    d.face(seat, {t: [1, .62, .4], b: 34, k: 1.3, ao: 40, line: ['白', 8]});
    d.beam([[-390, 442], [0, 476, 1], [390, 442]], 24,
      {rim: .3, hi: [.7, .4], lo: [.3, .2], dir: 0, gdir: 0, ao: 20, line: 5, ridge: 0, gold: [.4, 1, .5, .95, .45, 1, .4]});
    d.gem(0, 520, 58, 84);
    d.both(() => {
      d.curl([[352, 700], [430, 560, 1], [420, 400, 1], [520, 300, 1], [640, 350, 1], [630, 460, 1], [540, 450]], s => mix(76, 12, s ** .9),
        {flip: -1, claw: 0, n: 4, ray: 7});
      d.gem(568, 398, 30, 42);
    });
    for (const [y, w] of [[812, 470], [872, 600]]) {
      d.beam([[-w, y - 10], [0, y + 18, 1], [w, y - 10]], 32,
        {rim: .3, hi: [.7, .5], lo: [.2, .1], dir: 0, gdir: 0, ao: 26, line: 6, gold: [.4, 1, .5, .9, .45, 1, .5]});
      d.scroll([[-w * .92, y - 6], [0, y + 20, 1], [w * .92, y - 6]], 12, 12, {c: '白', w: 6});
    }
    d.both(() => {
      d.surge([[60, 962], [330, 940, 1], [560, 862, 1], [700, 742, 1], [806, 720, 1], [880, 800]],
        [[60, 985], [360, 1000, 1], [640, 985, 1], [770, 900, 1], [820, 840, 1], [880, 800]], {claw: 7, from: .5, big: 70, foam: .4, n: 4, ray: 6, line: 7});
    });
    d.both(() => d.drops([[780, -330, 14, -50], [640, -350, 10, -90], [880, -210, 11, -30], [520, -330, 8, -120], [930, 80, 9, -40], [860, 640, 10, -60]]));
    d.mark('座', [0, 380]); d.mark('先', [0, -1000]); d.mark('足', [0, 920]);
  }},
  /** 羅針。右が北(とがった先)。真ん中に八方の星と、目盛りの輪 */
  羅針: {w: 2000, h: 900, long: 2000, size: 700, fill: [0, 0], dome: 70, draw(d) {
    const circle = (r, n = 96) => {
      const o = [...Array(n + 1)].map((_, i) => [Math.cos(i / n * 6.2832) * r, Math.sin(i / n * 6.2832) * r]); o.dense = true; return o;
    };
    d.beam(circle(352), 38, {rim: .26, hi: [.24, .5, .2], lo: [.3, .14], dir: 60, ao: 30, line: 7, gdir: 50, gold: [.4, 1, .5, .9, .4, 1]});
    for (let i = 0; i < 72; i++) {
      const a = i / 72 * 6.2832, big = i % 9 === 0, r0 = big ? 326 : 338, r1 = 366;
      d.ink([[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a) * r1, Math.sin(a) * r1]], {c: big ? '金' : '白', w: big ? 12 : 6, taper: 0, carve: .5});
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 90 + 45; d.at([Math.cos(a / 57.2958) * 352, Math.sin(a / 57.2958) * 352], a + 90, 1, () => d.gem(0, 0, 30, 46));
    }
    for (let i = 0; i < 8; i++) {
      const long = i % 2 === 0, L = long ? 300 : 214, w = long ? 62 : 46;
      d.at([0, 0], i * 45, 1, () => {
        d.face([[L, 0], [w * .9, -w], [0, 0], [w * .9, w]], {t: .05, b: 10, ao: 20, line: ['白', 5]});
        d.face([[L - 12, -2], [w * .92, -w + 7], [8, -2]], {t: long ? [.9, .55] : [1, .5], g: long ? 1 : 0, dir: 0, b: 18, k: 1.3});
        d.face([[L - 12, 2], [w * .92, w - 7], [8, 2]], {t: long ? [.4, .2] : [.34, .12], g: long ? 1 : 0, dir: 0, b: 18, k: 1.3});
      });
    }
    for (const m of [1, -1]) {
      const f = p => p.map(([x, y, c]) => [x, y * m, c]);
      d.leaf(f([[-60, -92], [-320, -66, 1], [-600, -38, 1], [-860, 0]]), f([[-60, 0], [-320, 0], [-600, 0], [-860, 0]]),
        {rim: .28, t: m > 0 ? [.4, .2] : [.12, .06], n: 3, ray: 1, line: 8, flip: -m, ao: 40});
    }
    const moon = [...Array(41)].map((_, i) => { const a = .75 + i / 40 * 4.78; return [-812 + Math.cos(a) * 96, Math.sin(a) * 96]; });
    moon.dense = true; d.beam(moon, s => 6 + 30 * Math.sin(Math.PI * s) ** .8, {rim: .3, hi: [.8, .5], lo: [.4, .2], ao: 24, line: 6});
    d.gem(-930, 0, 28, 46, 90); d.gem(-812, 0, 24, 40, 90);
    for (const m of [1, -1]) {
      const f = p => p.map(([x, y, c]) => [x, y * m, c]), lit = m > 0;
      d.leaf(f([[60, -120], [300, -112, 1], [640, -62, 1], [1000, 0]]), f([[60, 0], [300, 0], [640, 0], [1000, 0]]),
        {rim: .24, t: lit ? [.6, .96] : [.16, .5], n: 4, ray: 2, line: 9, flip: -m, ao: 50});
      d.leaf(f([[668, -36], [748, -96, 1], [752, -176, 1], [668, -212, 1], [548, -176]]),
        f([[540, -56], [618, -96, 1], [640, -140, 1], [610, -164, 1], [548, -176]]), {rim: .28, t: lit ? [.4, .92] : [.2, .7], n: 2, ray: 1, line: 6, flip: -m});
      d.leaf(f([[720, -40], [790, -92, 1], [860, -110, 1], [930, -92]]), f([[800, -26], [840, -58, 1], [886, -78, 1], [930, -92]]),
        {rim: .3, t: [.5, .95], n: 1, ray: 0, line: 5});
    }
    d.ink([[996, 0], [70, 0]], {w: 8}); d.scroll(rail([[180, 0], [560, 0]], 100, .42), 5, 22, {w: 8}); d.gem(668, 0, 40, 74, 90);
    d.face(circle(136), {t: .05, b: 10, ao: 50, line: ['白', 8]}); d.face(circle(128), {t: [1, .5, .9, .4], dir: 60, g: 1, b: 40, k: 1.5});
    d.face(circle(86), {t: .05, b: 10, k: -1});
    const facet = [[.8, .6], [.6, .4], [.5, .3], [.5, .3], [.6, .4], [.8, .5], [1, .8], [1, .9]];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.2832, b = (i + 1) / 8 * 6.2832, r = 76;
      d.face([[0, 0], [Math.cos(a) * r, Math.sin(a) * r], [Math.cos(b) * r, Math.sin(b) * r]],
        {t: facet[i], e: .5, b: 14, k: 1, n: [Math.cos((a + b) / 2) * .3, Math.sin((a + b) / 2) * .3]});
    }
    d.face([[-30, -10], [-6, -46], [14, -34], [-10, -4]], {t: 1, e: 1, over: 1});
    d.mark('先', [1000, 0]); d.mark('中', [0, 0]); d.mark('尾', [-930, 0]);
  }},
};
/** 錨の爪。原点が腕の先、右がとがった先。幅の広い盾の形に、後ろ向きの返しが付く */
function fluke(d) {
  const half = (s, k) => p => p.map(([x, y, c]) => [x, y * s * k, c]), up = half(1, 1), dn = half(-1, .9);
  const edge = [[452, 0], [262, 122, 1], [70, 226, 1], [-200, 344]], back = [[-126, 206], [-14, 132], [-92, 74]];
  d.face([...up([...edge, ...back]), ...dn([...edge, ...back]).reverse()], {t: .05, b: 12, ao: 50, line: ['白', 9]});
  for (const f of [up, dn]) {
    const lit = f === dn;
    d.face(f([[446, 0], [262, 116, 1], [70, 218, 1], [-190, 336], [-132, 262], [60, 164, 1], [226, 82, 1], [352, 20]]),
      {t: [.45, 1, .5, .92, .6], dir: 10, g: 1, b: 26, k: 1.4});
    d.face(f([[334, 12], [214, 72, 1], [50, 150, 1], [-108, 220], [-6, 126], [-74, 70], [-70, 12]]),
      {t: lit ? [.5, .8] : [.12, .4], dir: 0, b: 26, k: 1.1, line: ['白', 5]});
    d.face(f([[330, 14], [90, 60], [-56, 70], [-60, 14]]), {t: lit ? [1, .8] : [.5, .26], over: 1, n: [0, .3]});
    d.face(f([[260, 42], [70, 130], [-80, 196], [60, 92]]), {t: lit ? [.95, 1] : [.62, .44], over: 1, n: [.15, -.3]});
    d.ink(f([[230, 58], [60, 146, 1], [-96, 210]]), {c: '金', w: 6});
  }
  d.ink([[440, 0], [-70, 0]], {w: 6});
  d.gem(36, 0, 46, 80, 90);
}
const baked = yobu("覚え:b-e.js");
/** 絵を1度だけ描いて、覚えておく */
function art(name) {
  if (!baked.has(name)) {
    const a = ART[name]; if (!a) throw new Error('絵が無い: ' + name + '(ある物: ' + Object.keys(ART).join('、') + ')');
    const d = new Board(a.w, a.h, a.margin); a.draw(d); baked.set(name, {...a, ...d.bake(a)});
  }
  return baked.get(name);
}
const LOOK = `
float sq(float x) { return x * x; }
vec3 sea(float x, vec3 D, vec3 M, vec3 C) {
  x = clamp(x, 0., 1.12); x = mix(x, smoothstep(0., 1., x), .55);
  float cool = smoothstep(0., .4, M.b - M.r);
  vec3 teal = mix(D, M, .55) * mix(vec3(.78), vec3(.55, 1.04, .92), cool);
  vec3 c = mix(D * mix(vec3(.16, .14, .2), vec3(.3, .18, .26), cool), D * mix(.62, .92, cool), smoothstep(0., .26, x));
  c = mix(c, teal, smoothstep(.2, .48, x));
  c = mix(c, mix(M, C, .10) * mix(vec3(1.), vec3(1., 1.06, .97), cool), smoothstep(.42, .72, x));
  c = mix(c, mix(M, C, .8), smoothstep(.72, .92, x));
  return mix(c, C * 1.06, smoothstep(.9, 1.08, x));
}
vec3 metal(float x, vec3 D, vec3 M, vec3 C) {
  x = clamp(x, 0., 1.12);
  vec3 c = mix(D * .2, mix(D, M, .35) * vec3(.52, .55, .9), smoothstep(0., .3, x));
  c = mix(c, mix(M, C, .12) * .9, smoothstep(.24, .56, x));
  c = mix(c, mix(M, C, .5), smoothstep(.5, .8, x));
  return mix(c, C * 1.08, smoothstep(.78, 1.02, x));
}
vec4 tap(sampler2D m, vec2 u) {
  vec2 a = dFdx(u) * .25, b = dFdy(u) * .25;
  return (texture(m, u + a + b * .5, -1.) + texture(m, u - a - b * .5, -1.) + texture(m, u + b - a * .5, -1.) + texture(m, u - b + a * .5, -1.)) * .25;
}
vec2 site(vec2 i) { return i + .5 + (vec2(hash(i + 1.7), hash(i + 8.3)) - .5) * .86; }
vec3 cell(vec2 g) {
  vec2 i = floor(g), b = vec2(0.); float m = 9., e = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 j = i + vec2(x, y), d = site(j) - g; float l = dot(d, d); if (l < m) { m = l; b = j; } }
  vec2 s = site(b);
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    vec2 j = i + vec2(x, y); if (abs(j.x - b.x) + abs(j.y - b.y) < .5) continue;
    vec2 o = site(j); e = min(e, dot(.5 * (s + o) - g, normalize(o - s)));
  }
  return vec3(b, e);
}
`;
const FIG = LOOK + `
float hold(vec2 q, float d) { return fbm(q / 88. + 3.) * .62 + clamp(d, 0., 1.) * .30 + .12 * clamp(.5 - dot(q, up) / (top - base), 0., 1.); }
vec4 fx(vec2 p) {
  vec2 q = p * K; q.x *= fp; vec2 q0 = q;
  if (swim > 0.) {
    float s = clamp(.5 - q.x / box.x, 0., 1.), w = s * 5.6 - t * 7.5;
    q.y -= swim * (8. + 120. * s * s) * sin(w);
    q.x += swim * 26. * s * s * sin(w + 1.2);
  }
  float melt = how > 1.5 ? smoothstep(0., .16, en) : 0.;
  if (melt > 0.) q += (vec2(noise(q / 90. + t * 2.), noise(q / 90. + vec2(7., -t * 2.))) - .5) * 70. * melt;
  vec2 uv = q / box + .5;
  vec4 P = tap(pa, uv), L = tap(li, uv), N4 = texture(nm, uv);
  float A = P.a; vec3 m = P.rgb / max(A, 1e-3);
  if (melt > 0.) {
    float gone = 1. - smoothstep(.04, .14, en);
    m.g *= 1. - melt; m.r = mix(m.r, .30 + .34 * fbm(q / 120. + t), melt * .8);
    L *= (1. - melt * .9) * gone; A *= gone;
  }
  vec2 g = q / 200., fl = g * 3. + vec2(t * .5, -t * .9);
  float n0 = noise(fl), wet = 1. - m.g;
  vec2 rip = vec2(n0 - noise(fl + vec2(.35, 0.)), n0 - noise(fl + vec2(0., .35)));
  vec3 N = normalize(vec3(N4.xy * 1.25 + rip * .6 * wet, 1.)), S = normalize(vec3(sun, .55)), H = normalize(S + vec3(0., 0., 1.));
  float lit = dot(N.xy, S.xy), sp = max(dot(N, H), 0.), edge = smoothstep(.15, .95, length(N4.xy));
  vec2 w = g * 2.1 + vec2(t * .18, -t * .42) + rip * 1.6 + vec2(noise(g * 1.7 + t * .2), noise(g * 1.7 - t * .2 + 7.)) * .9;
  float cau = pow(ridge(w), 7.), dark = 1. - smoothstep(.42, .8, m.r);
  vec2 bg = q / 34. + vec2(0., -t * 1.3), bi = floor(bg), bf = fract(bg) - .5;
  float bh = hash(bi + 3.), bub = smoothstep(.20 * bh, .0, length(bf - (vec2(hash(bi), hash(bi + 9.)) - .5) * .6)) * step(.72, bh);
  float f = fd.x + fd.y == 0. ? length(q / box) * 1.7 : dot(q / box, fd) + .5;
  f += (noise(q / 120. + vec2(t * 2., 0.)) - .5) * .11 + (noise(q / 40. - t * 3.) - .5) * .03;
  float full = smoothstep(fill + .012, fill - .012, f), front = exp(-sq((fill - f) / .022));
  float near = exp(-max(fill - f, 0.) * 9.) * full * (1. - smoothstep(1.05, 1.25, fill));
  float x = m.r + lit * mix(.36, .40, m.g) - L.b * .36 + cau * .30 * smoothstep(.02, .3, m.r) * wet + near * (.25 + .5 * cau);
  float band = .5 + .5 * sin((N.y * 2.6 + N.x * 1.4 + m.r * 2.) * 3.1), hi = clamp(x, 0., 1.);
  vec3 c = mix(sea(x, D1, M1, C1), metal(x * .88 + .08 * band, D2, M2, C2), m.g);
  c += mix(C1 * (pow(sp, 60.) * .95 + pow(sp, 9.) * .05), C2 * (pow(sp, 46.) * .95 + pow(sp, 9.) * .16), m.g);
  c += wet * M1 * (edge * .09 + (cau * .5 + bub * .75) * dark + smoothstep(.16, .0, N4.z) * (.10 + .4 * max(lit, 0.)));
  c += (M1 * .9 + C1 * .75) * m.b * (1. + .5 * cau + lamp);
  float o = N4.w, seen = smoothstep(draw, draw - .02, o), la = max(L.r, L.g) * seen, run = pow(.5 + .5 * sin(o * 17. - t * 5. + q.x * .004), 24.);
  float head = exp(-sq((draw - o) / .03)) * step(draw, 1.15) + .5 * exp(-max(draw - o, 0.) * 7.) * step(draw, 1.2);
  vec3 ln = (mix(M1, C1, .72) * L.r + mix(M2, C2, .38) * L.g) * seen * (.90 + run * .9 + head * 3.4 + .85 * (1. - full) + hot * 1.4);
  c = mix(c, ln / max(la, .2), min(la, 1.) * .92);
  float gl = dot(q / box, vec2(.86, .5)), bar = exp(-sq((gl - sheen) / .055)) + .5 * exp(-sq((gl - sheen + .16) / .02));
  c += mix(C1, C2, m.g) * bar * (.35 + 1.3 * edge + .5 * m.r) * shine;
  c = c * (1. + hot * .7) + mix(mix(M1, C1, .5), mix(M2, C2, .6), m.g) * hot * (.02 + 1.1 * hi * hi * hi * hi + .85 * edge);
  c = mix(c, mix(C1, C2, m.g * .6) * 1.8, flash * (.35 + .65 * hi));
  if (crack > 0.) {
    vec3 v = cell(q / G + 30.);
    float cr = smoothstep(.10 * crack, .0, v.z) * smoothstep(crack * 1.5, crack * 1.5 - .35, length(q / box) * 1.3 + hash(v.xy) * .2);
    c += mix(C2, C1, .4) * cr * 3.2 + mix(M2, M1, .4) * exp(-v.z * 7.) * crack * .9;
  }
  float solid = A * mix(.90, .97, max(m.g, smoothstep(.1, .5, m.r))), veil = smoothstep(.45, 1.15, draw) * .42, lk = min(la, 1.);
  vec4 r = vec4(mix((D1 * .9 + M1 * (.05 + .35 * cau)) * veil, c, full) * A, solid * mix(veil, 1., full));
  r.rgb += mix(M1, C1, .7) * front * A * 1.9 * (1. - smoothstep(1.02, 1.12, fill));
  r.rgb = mix(r.rgb, ln / max(la, .2) * lk, lk * (1. - full) * .95) + ln * (1. - A);
  r.a = max(r.a, la * .7 * (how > 1.5 && en > .14 ? 0. : 1.));
  if (how > .5 && how < 1.5 && en > 0.) {
    float e = en * 1.32 - .12, h = hold(q, N4.z), keep = smoothstep(e - .015, e + .05, h), mist = 0.;
    r.rgb += mix(M1, C1, .5) * smoothstep(.12, .0, h - e) * keep * A * 1.5; r *= keep;
    vec2 z = q, side = vec2(up.y, -up.x);
    for (int i = 1; i <= 9; i++) {
      float s = float(i);
      z -= up * (9. + 40. * en) * (1. + s * .12) + (vec2(noise(z / 95. + t * .5), noise(z / 95. + vec2(9., -t * .5))) - .5) * (22. + 30. * en);
      vec2 zu = z / box + .5; float k = hold(z, texture(nm, zu).z);
      mist += texture(pa, zu, 2.).a * (1. - smoothstep(e - .02, e + .05, k)) * smoothstep(e - .62, e - .12, k) * (1. - s * .085);
    }
    vec2 a = vec2(dot(q, side) / 46., dot(q, up) / 170. - t * 1.5);
    float curl = fbm(a + noise(q / 60. + t) * 1.6), thread = pow(ridge(a * 1.2 + curl * 1.3), 5.);
    mist *= .30 * (.25 + 1.5 * smoothstep(.3, .75, curl)) * (1. - smoothstep(.62, 1., en));
    vec3 mc = mix(mix(D1 * 1.5, M1, .5), mix(M1, C1, .6), smoothstep(.4, 1.3, mist)) + mix(M1, C1, .7) * thread * .9;
    r += vec4(mc * mist, min(mist * .6, .75)) * (1. - r.a);
  }
  float far = max(-N4.z, 0.), glow = aura * full * (1. - smoothstep(0., .16, en));
  if (far > 0. && glow > 0.) {
    vec2 h = q / 86. - up * t * 1.1;
    float n = fbm(h + vec2(noise(h * 1.4), noise(h * 1.4 + 4.)) * .9), thread = pow(ridge(q / 120. - up * t * .8 + n), 6.);
    float fr = smoothstep(.34, .0, far + (.46 - n) * .85) * (1. - A);
    r.rgb += (mix(D1 * 1.4, M1, .55) * (.22 + .9 * thread) + C1 * thread * .35) * fr * glow;
    r.a = max(r.a, smoothstep(.9, .0, far) * .26 * (1. - A) * min(glow, 1.));
  }
  if (sink > -9e4) {
    float side = dot(q0, vec2(up.y, -up.x)),
      d = dot(q0, up) - sink + 26. * cos(clamp(side / 420., -1.57, 1.57)) - 9. * sin(side / 38. + t * 5.) - 16. * (noise(vec2(side / 22., t * 3.)) - .5);
    float foam = smoothstep(60., 0., d), fizz = noise(vec2(side / 13., d / 15. + t * 4.)) * .6 + noise(vec2(side / 6., d / 7. + t * 6.)) * .4;
    r.rgb += r.a * (mix(M1, C1, .5) * smoothstep(150., 0., d) * .30 + mix(M1, C1, .85) * smoothstep(.62, .40, fizz + (1. - foam) * .5) * 1.1);
    r *= smoothstep(-3., 3., d);
  }
  vec2 lim = smoothstep(vec2(1.), vec2(.93), abs(p));
  return r * lim.x * lim.y;
}`;
const LAKE = `
vec4 lake(vec2 P, float F, float white, vec2 gr) {
  vec2 w = vec2(P.x / 62., P.y / 23.), wob = vec2(noise(P / vec2(70., 28.) + t * .5), noise(P / vec2(70., 28.) - t * .5 + 5.)) - .5;
  float st = noise(w + vec2(0., t * 1.3)) * .62 + noise(w * 2.3 - t) * .38;
  float fine = noise(P / vec2(15., 4.6) + vec2(t * .6, t * 2.1)) * .6 + noise(P / vec2(6.5, 2.2) + vec2(-t, t * 2.7)) * .4;
  float h = F * (.66 + .68 * st), a = smoothstep(.30, .345, h), slope = length(vec2(dFdx(h), dFdy(h))) + 2e-4;
  float side = dot(vec2(dFdx(h), dFdy(h)) / slope, vec2(.55, .80));      // 縁が、光の来る左上を向いているか
  float lip = smoothstep(2.4 + 5. * fine, 1., abs(h - .335) / slope) * a * mix(.25, 1.25, smoothstep(-.7, .8, side));
  vec2 u = P / vec2(66., 27.) + wob * 1.5 + gr * .3;
  float net = (pow(1. - abs(2. * noise(u + t * .5) - 1.), 7.) + .6 * pow(1. - abs(2. * noise(u * 1.9 - t * .6 + 4.) - 1.), 6.)) * a;
  float gl = smoothstep(.58, .74, st + gr.y * .35 - gr.x * .2) * a, glint = gl * smoothstep(.54, .72, fine + .10 * gl);
  float lace = smoothstep(.60, .80, ridge(P / vec2(52., 22.) + wob * 1.2 + vec2(t * .2, -t * .4)));      // 穴のあいた網
  float foam = smoothstep(.34, .62, white * (.3 + 1.1 * fbm(P / vec2(30., 17.) + vec2(0., t * 2.)))) * (.10 + .90 * lace) * a;
  vec3 c = sea(.09 + .20 * st + .18 * gr.y + .08 * gl + .10 * fine * st, D1, M1, C1);
  c += M1 * net * .52 + mix(M1, C1, .65) * lip * .85 + mix(M1, C1, .85) * (glint * 1.05 + foam * .85);
  return vec4(c, .48 + .2 * gl + .3 * glint + .32 * foam + .3 * lip) * a;
}
`;
const LIP = LOOK + LAKE + `
vec4 fx(vec2 p) {
  vec2 d = p * K; float r = length(p), n = fbm(d / vec2(70., 28.) + t * .3), wave = sin(r * 21. - t * 6.5 + n * 7.);
  float F = smoothstep(1.02, .30, r + (n - .5) * .5) * (.80 + .28 * wave);
  return lake(d, F, smoothstep(.62, .2, abs(r - .48)) * .46 * smoothstep(-.1, .6, wave), vec2(0., .4 * wave)) * k;
}`;
const WISP = `
float flow(vec2 d, float z) {
  float i = floor(z), f = fract(z); return mix(noise(d + i * 17.3), noise(d + i * 17.3 + 17.3), f * f * (3. - 2. * f));
}
float fly(vec2 d, float r, float go) {
  float w = atan(d.y, abs(d.x)) + r * .4;
  return smoothstep(.37 + .05 * go, .63 + .05 * go, noise(vec2(w * 8. + 3., r * 8. - go * 6.5)) * .56 + noise(vec2(w * 25., r * 13. - go * 11.)) * .44);
}
float wisps(vec2 z) {
  vec2 w = z + 1.3 * vec2(noise(z * .9 + t * .8), noise(z * .9 + vec2(7., -t * .8)));
  return min(pow(ridge(w), 9.) * 5., 1.6);
}
`;
const SPILL = LOOK + WISP + `
vec4 fx(vec2 p) {
  vec2 q = p * K; q.x *= fp;
  float s = 0., b = 0.; vec2 f = vec2(fbm(q / 150. + 3.), fbm(q / 150. + vec2(9., -t))) - .48, sw = vec2(-q.y, q.x) * e * .10;
  for (int i = 0; i < 30; i++) {
    float u = (float(i) + .5) / 30., k = 1. - u * .78; vec2 w = ((q + sw * u) / (1. + e * (.03 + 2.5 * u * u)) + f * e * (60. + 260. * u)) / box + .5;
    vec4 l = texture(li, w, 1.6); s += texture(pa, w, 1.2).a * k; b += max(l.r, l.g) * k;
  }
  s /= 18.; b /= 18.;
  float r = length(q) / length(box) * 2., n = fbm(q / 105. - e * 2. + f * 2.), rg = pow(ridge(q / 170. + f * 1.5 + e), 4.);
  vec2 dir = q / max(length(q), 1.); float z = log2(r + .05) * 2.4 - e * 5., far = smoothstep(.05, .34, r + (n - .5) * .24), go = smoothstep(.04, .25, e),
    st = flow(dir * 7. + 3., z * .7) * .36 + flow(dir * 19., z) * .36 + flow(dir * 46., z * 1.5) * .28,
    mud = fbm(rot(e * 1.6 - r * 2.) * q / 62. + f * 3.), silk = pow(ridge(q / 88. + f * 2.6 - e * 1.5), 6.);
  st = mix(mud * .75 + silk * .55, st, far);
  float heat = clamp((s * .95 + b * .9 + rg * .25) * mix(1., .10 + 1.75 * st, go) - e * .60 - r * .28, 0., 1.2),
    hole = (e - .42) * 1.9, comb = mix(1., .10 + 4.4 * pow(st, 2.5), go);
  float cut = smoothstep(e * .95 - .30, e * .95 + .10, n * .95 + s * .30) * smoothstep(hole - .10, hole + .16, r + (n - .5) * .75), a = clamp(s * 1.3, 0., 1.) * cut;
  vec3 warm = mix(mix(M2, M1, .12), mix(C1, C2, .55), smoothstep(.55, 1., heat)),
    c = mix(mix(D1 * 1.6, M1, smoothstep(.02, .34, heat)), warm, smoothstep(.26, .66, heat));
  if (sink > -9e4) { float dry = smoothstep(-40., 10., dot(q, up) - sink); a *= dry; b *= dry; }
  vec2 lim = smoothstep(vec2(1.), vec2(.8), abs(p));
  comb *= mix(1., mix(.35 + 1.6 * silk, 2.5 * fly(dir, r * 1.3, e * 1.6), far) + .32 * wisps(q / 128. + f * 3.), smoothstep(.34, .74, e));
  a *= comb; b *= comb;
  return vec4(c * (a * (.42 + .75 * n + .8 * rg) + b * mix(.75, 1.7, out_) * cut) * k, min(a * .85, .9) * min(k, 1.)) * lim.x * lim.y * (1. - out_ * texture(pa, q / box + .5).a);
}`;
const NOVA = WISP + `
vec4 fx(vec2 p) {
  vec2 bent = p + (vec2(noise(p * 3. + sd), noise(p * 3. + sd + 7.)) - .5) * .22 * g;
  float r = length(bent); vec2 d = bent / max(r, 1e-3);
  float s1 = noise(d * 4. + sd), s2 = noise(d * 11. + sd * 2.), s3 = noise(d * 27. + sd * 3. + r * 2.5), s4 = noise(d * 58. + sd * 5. - r * 6.);
  float len = g * (.24 + .85 * pow(s1, 1.5) * (.45 + s2) + .26 * s4 * s4), gone = len * smoothstep(.03, .42, a) * (.55 + .5 * s2);
  float ray = (smoothstep(.50, .92, s1 * .4 + s2 * .3 + s3 * .4) * .55 + pow(s3, 3.) * .9 + pow(s4, 4.) * 1.4)
    * smoothstep(len, len * .25, r) * smoothstep(gone - .10 * g, gone + .02, r) * (1. - smoothstep(.25, .60, a));
  vec2 q = rot(1.3 * g - r * 2.4) * p / (.30 + g);
  float n = fbm(q * 4.2 + sd), n2 = fbm(q * 8. + vec2(sd, -a * 3.)), f = pow(ridge(q * 3.6 + n * 1.6 - a * 1.8), 6.);
  float R = g * .46 * (.50 + n + .22 * s3), ball = smoothstep(R, R * .45, r),
    hol = smoothstep(.30 + .75 * (1. - a), .10 + .75 * (1. - a), n2 * .9 + .42 * smoothstep(R * .1, R, r));
  float z = log2(r + .04) * 2.4 - a * 8., late = smoothstep(.06, .30, a), far = smoothstep(.04, .24, r + (n - .5) * .20),
    st = flow(d * 6. + sd, z * .7) * .28 + flow(d * 17. + sd, z) * .40 + flow(d * 42. + sd, z * 1.5) * .32,
    mud = n2 * .72 + f * .55;
  st = mix(mud, st, far);
  float comb = 5.2 * pow(st, 2.7);
  comb = comb * mix(1., mix(.5 + 1.4 * f, 2.6 * fly(d, r * 2.2, a * 2.4), far), late) + late * (.14 * n2 + .32 * wisps(q * 6.5 + n * 1.4));
  float b = ball * mix(1., 1. - hol, smoothstep(.10, .36, a)) * mix(1., comb, smoothstep(.0, .10, r + a * .3));
  float cr = r / ((.07 + .17 * n) * min(1., .10 + g * 1.5)),
    core = exp(-cr * cr) * smoothstep(a * 3.4 - .25, a * 3.4 + .1, n2 * .7 + f * .5) * (.45 + 1.5 * f + comb * .3);
  float h = clamp(1.12 - a * 1.7 - r * 1.7 + (n2 - .5) * 1.1 + (st - .5) * 1.4 * smoothstep(.03, .15, a), 0., 1.), w = smoothstep(.40, .60, s2 * .35 + n2 * .7);
  vec3 mid = mix(M1, M2, w), low = mix(D1 * 1.3, mix(D2, M2, .3) * .75, w),
    c = mix(mix(low, mix(low, mid, .7), smoothstep(0., .3, h)), mix(mid, mix(C1, C2, w), smoothstep(.5, 1., h)), smoothstep(.2, .55, h));
  c = mix(low, c, smoothstep(.0, .5, b + ray));
  float cover = clamp(b * (.40 + .7 * n) + ray * .3, 0., .9) * (1. - smoothstep(.18, .55, a));
  return vec4((c * (ray * 1.3 + b * (.10 + 2.4 * f + 1.7 * n2 * n)) + mix(C1, C2, .4) * core * 2.) * k * smoothstep(1., .78, r), cover * min(k, 1.));
}`;
const EMBER = `
vec4 fx(vec2 p) {
  float r = length(p); vec2 q = rot(a * 1.3 - r * 1.6) * p * 2.4 - vec2(0., a * .8);
  float n = fbm(q + sd), n2 = fbm(q * 2.4 + n * 2.6 + vec2(sd, -a * 1.5)), n3 = fbm(q * 6. + n2 * 3.), fold = smoothstep(.40, .60, n2 * .62 + n * .20 + n3 * .18);
  float th = pow(ridge(q * 1.5 + n2 * 2.2 - a * .7), 9.) * 2.2 + pow(1. - abs(2. * noise(q * 4.6 + n2 * 5. + n3) - 1.), 14.) * (.5 + n);      // 煙の襞に沿う光の糸
  float body = smoothstep(.95, .20, r + (n - .5) * 1.3) * smoothstep(a * .90 - .10, a * .90 + .12, n2 * .60 + n * .30 + n3 * .20);
  float heat = clamp(1.05 - a * 2.8 - r * 1.2 + (n2 - .5) * 1.3, 0., 1.), w = smoothstep(.46, .62, n);
  vec3 c = mix(mix(D1 * 1.6, M1 * .8, fold * .75), mix(mix(M1, C1, .5), mix(M2, C2, .4), w), smoothstep(.12, .7, heat));
  vec3 lit = c * (.10 + .62 * fold * (n3 + .25) + .9 * heat * fold) + mix(M1, mix(C1, C2, w), .55) * th * (.75 - .4 * a);
  return vec4(lit * body * k, body * (.20 + .34 * fold) * min(k, 1.)) * smoothstep(1., .85, r);
}`;
const WHIP = `
vec4 fx(vec2 p) {
  float y = p.y + (noise(vec2(p.x * 7. + col.z, t * 2.)) - .5) * .8, n = noise(vec2(p.x * 5. - t * 5., p.y * 2. + col.z));
  float core = smoothstep(.24, .0, abs(y)), film = smoothstep(1., .35, abs(p.y) + (n - .5) * .6),
    thread = pow(ridge(vec2(p.x * 4. - t * 3., p.y * 1.3 + col.z)), 5.);
  vec3 M = mix(M1, M2, col.x), C = mix(C1, C2, col.x);
  return vec4((C * core * 1.7 + mix(M, C, .3) * film * (.35 + 1.3 * thread)) * col.y, film * .45) * col.a;
}`;
const SHARD = LOOK + `
vec4 fx(vec2 p) {
  vec2 i = col.xy, g = i + .5 + vec2(p.x * fp, p.y) * 1.35, q = (g - 30.) * G, uv = q / box + .5;
  vec4 P = texture(pa, uv), L = texture(li, uv), N4 = texture(nm, uv); vec3 v = cell(g); float A = P.a;
  if (abs(v.x - i.x) + abs(v.y - i.y) > .5 || A < .02) return vec4(0.);
  vec3 m = P.rgb / A; float x = m.r + dot(N4.xy, vec2(-.5, .7)) * .35 - L.b * .3, la = max(L.r, L.g);
  vec3 c = mix(sea(x, D1, M1, C1), metal(x * .9, D2, M2, C2), m.g); c = mix(c, mix(M1, C1, .7) * L.r + mix(M2, C2, .4) * L.g, la * .9);
  float k = v.z * 1.5 + noise(q / 26.) * .42, keep = smoothstep(cover - .02, cover + .05, k), lip = smoothstep(.16 + .2 * gain, .0, k - cover) * keep;
  c = c * (1. + gain * 1.6) + mix(M1, C1, .6) * gain * .9 + mix(mix(M2, C2, .4), C1, col.z) * lip * (1.1 + 2.2 * gain);
  return vec4(c * A * keep, A * keep * .95);
}`;
const BLOB = `vec4 fx(vec2 p) { float d = max(0., 1. - dot(p, p)); d *= d; return vec4(d * gain, d * cover, d * gain * col.x, 0.); }`;
const POUR = LOOK + LAKE + `
float vein(vec2 q, float sharp) { return pow(1. - abs(2. * noise(q) - 1.), sharp); }
vec2 slope(vec2 uv, float f) {
  vec2 a = vec2(1. / 480., 0.), b = vec2(0., 1. / 270.);
  return vec2(texture(map, uv + a).r - texture(map, uv - a).r, texture(map, uv + b).r - texture(map, uv - b).r) / (.3 + f);
}
vec4 fx(vec2 p) {
  vec2 uv = p * .5 + .5, P = p * vec2(960., 540.); vec4 F = texture(map, uv);
  vec2 fray = vec2(noise(P / vec2(15., 58.) + vec2(0., t * 7.)) - .5, noise(P / vec2(22., 34.) + vec2(9., t * 6.)) - .5) * vec2(34., 70.) / vec2(1920., 1080.);
  vec4 W = texture(map, uv + fray); if (max(F.r, W.r) < .02) return vec4(0.);
  float fa = smoothstep(.25, .75, W.b / (W.r + .02));
  vec4 floor_ = lake(P, F.r, F.g / (F.r + .05), slope(uv, F.r)); if (fa < .01) return floor_;
  vec2 gr = slope(uv + fray, W.r); float age = clamp(W.g / (W.r + .02), 0., 1.);
  vec2 q = vec2(P.x / 40. + (noise(vec2(P.x / 80., P.y / 130. + t * 4.)) - .5) * 1.8, P.y / 230. + t * 5.);
  float big = noise(q * vec2(.8, .9) + 7.), fine = noise(vec2(q.x * 6.5, q.y * 4. + t * 4.)), v1 = vein(q, 9.),
    v2 = vein(q * vec2(1.9, 2.1) + 5., 8.) * smoothstep(.25, .65, fine * .4 + big * .6),
    v3 = vein(q * vec2(3.3, 3.6) + 11., 6.) * smoothstep(.40, .75, noise(q * vec2(1.3, 2.) + 17.));
  float fizz = noise(P / vec2(7., 12.) + vec2(0., t * 14.)) * .6 + noise(P / vec2(3.2, 5.) + vec2(3., t * 18.)) * .4,
    tear = noise(vec2(P.x / 10., P.y / 44. + t * 9.)) * .55 + noise(vec2(P.x / 4.4, P.y / 16. + t * 13.)) * .45;
  float body = min(W.r, .80) * (.48 + .52 * big + .34 * v1 + .22 * v2) - smoothstep(.04, .80, age) * (1.04 - tear - .25 * v1) * .98 - smoothstep(.10, .9, -gr.y) * (1. - tear) * .34,
    af = smoothstep(.17, .21, body), thin = smoothstep(.62, .20, body);
  float front = smoothstep(.35, 1.2, gr.y), foam = smoothstep(.62, .78, fizz * .62 + thin * .40 + front * .34) * smoothstep(.02, .35, thin + front);
  vec3 N = normalize(vec3(-gr * .8 - vec2(dFdx(v1 + v2 * .5), dFdy(v1 + v2 * .5)) * 7., 1.)); float sp = pow(max(dot(N, normalize(vec3(-.35, .5, 1.))), 0.), 40.);
  vec3 cf = sea(.13 + .26 * big + .20 * thin - gr.x * .20 + .16 * fine * big, D1, M1, C1);
  cf += mix(M1, C1, .62) * (v1 * (.50 + .9 * fine) + v2 * .70 + v3 * .50) * (.62 + .70 * big) + mix(M1, C1, .85) * foam * 1.05 + C1 * sp * .5;
  float cover = .58 + .2 * big + .35 * v1 + .4 * foam;
  return mix(floor_, vec4(cf, min(cover, .97)) * af, fa);
}`;
const BEND = `
vec4 fx(vec2 p) {
  vec2 uv = p * .5 + .5, a = vec2(1. / 240., 0.), b = vec2(0., 1. / 135.); float f = texture(map, uv).r;
  vec2 g = vec2(texture(map, uv + a).r - texture(map, uv - a).r, texture(map, uv + b).r - texture(map, uv - b).r);
  return vec4(g * inversesqrt(1. + dot(g, g) * 4.) * 7. * smoothstep(.2, .5, f), 0., 0.);
}`;
const PUFF = `
vec4 fx(vec2 p) {
  vec2 q = p * 1.5 + id * 31.; float n = fbm(q + vec2(0., t * .22)), n2 = fbm(q * 2.7 + n * 1.6 - t * .18), r = length(p);
  float body = smoothstep(.98, .30, r + (n - .5) * 1.15 + (n2 - .5) * .5), fold = smoothstep(.36, .64, n2 * .65 + n * .35),
    l = clamp(.45 + p.y * .35 - p.x * .22 + (n2 - .5) * 1.5, 0., 1.);
  float d = body * mix(.42, 1., fold) * max(cover, 0.), crease = pow(1. - abs(2. * n2 - 1.), 5.);
  return vec4(col * d * (.13 + 1.05 * l * l * fold + gain * (.18 + 1.5 * crease)), d * .8);
}`;
const DROP = `
vec4 fx(vec2 p) {
  float r = length(p), d = smoothstep(1., .72, r), e = smoothstep(.35, .95, r), h = smoothstep(.34, .0, length(p - vec2(.22, .34)));
  return vec4((col * (.30 + .9 * e) + vec3(.9, 1., 1.) * h * 1.2) * gain * d, d * cover * (.45 + .5 * e));
}`;
const RING = `vec4 fx(vec2 p) { float r = length(p), w = (r - e) / .11; return vec4(p / max(r, .01) * exp(-w * w) * k * smoothstep(1., .9, r), 0., 0.); }`;
const SHADE = `
vec4 fx(vec2 p) {
  vec2 d = p * K * vec2(1., -1.) + off; float dy = d.y / tilt.y; vec2 s = vec2(d.x + tilt.x * dy, dy) + ft;
  vec2 q = vec2((s.x * turn.x + s.y * turn.y) * fp, s.x * turn.y - s.y * turn.x) / sc, uv = q / box + .5;
  float far = clamp(-dy / (box.y * sc), 0., 1.), lod = soft + 2.4 * far, A = 0.;
  for (int i = 0; i < 6; i++) { float a = float(i) * 1.047; A += textureLod(pa, uv + vec2(cos(a), sin(a)) * exp2(lod) / 2400., lod).a; }
  A = smoothstep(.04, .8, A / 6.);
  vec2 w = d / vec2(70., 27.) + vec2(noise(d / 90. + t * .4), noise(d / 90. - t * .4 + 5.)) * 1.2; float net = pow(ridge(w + t * .12), 6.);
  vec2 lim = smoothstep(vec2(1.), vec2(.85), abs(p));
  return vec4((M1 * .05 + mix(M1, C1, .25) * net * .75) * A * (1. - far * .5), A * mix(.62, .30, far)) * k * lim.x * lim.y;
}`;
const LAMP = `
float sq(float x) { return x * x; }
vec4 fx(vec2 p) {
  p.x *= asp; float r = length(p), w = t * 1.35 + ph, all = 0.;
  for (int i = 0; i < 2; i++) {
    vec2 d = vec2(cos(w), -.34 * sin(w)) * (i == 0 ? 1. : -1.) * asp;
    float l = length(d), u = dot(p, d) / (l * l), v = abs(p.x * d.y - p.y * d.x) / l, wide = .018 + .15 * max(u, 0.);
    all += smoothstep(wide, wide * .15, v) * step(0., u) * sq(clamp(1. - u, 0., 1.)) * smoothstep(0., .03, u) * (.55 + .9 * fbm(vec2(u * 7. - t * .8, v * 9. + float(i) * 5.)));
  }
  float eye = exp(-sq((abs(sin(w)) - 1.) / .12));
  float halo = exp(-r * r * 60.) * .9 + exp(-r * 7.) * .28, bar = exp(-abs(p.y) * 60.) * exp(-abs(p.x) * 4.) * .7;
  return vec4((mix(M2, C2, .45) * all * 1.1 + mix(M2, C2, .6) * halo * (1. + eye * 1.2) + C2 * bar * (.6 + eye)) * k * smoothstep(1., .7, abs(p.y)), 0.);
}`;
const TAU = Math.PI * 2;
/** 数や場所の引数を、t の関数にそろえる。駒(s.actor.C など)を渡すと、その駒の丸の中心になる */
const fn = v => typeof v === 'function' ? v : v?.foot && !Array.isArray(v) ? () => v.at : () => v;
const colors = (a, b) => ({D1: a.deep, M1: a.mid, C1: a.core, D2: b.deep, M2: b.mid, C2: b.core});
const blend3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const pick = (r, list) => list[Math.floor(r() * list.length)];
const bell = x => Math.exp(-x * x);
/** 速く出て、すぐ遅くなる 0→1 */
const rush = (q, k) => q <= 0 ? 0 : 1 - Math.exp(-q * k);
/** 消え方の番号と、消えるのに掛ける秒 */
const HOW = {爆散: 0, 霧散: 1, 流れる: 2}, LAST = {爆散: 1.25, 霧散: 1.3, 流れる: 1.35};
/** 絵の置き方。pose(t) が場所、大きさ、向き。put(pose, [x,y]) が、絵の中の点(下が+)を画面の px へ写す */
function placing(s, a, {at, size, rot, flip, lay}) {
  const ahead = rot === '進む', turn = fn(ahead ? 0 : rot), back = fn(flip), memo = new Map();
  s.tick(() => memo.clear());
  const heading = t => {
    for (const way of [-1, 1]) for (let i = 0; i < 40; i++) {
      const u = t + way * i / 30, [x0, y0] = at(u - .017), [x1, y1] = at(u + .017);
      if (Math.hypot(x1 - x0, y1 - y0) > 1.5) return Math.atan2(y1 - y0, x1 - x0);
    }
    return a.front ?? 0;
  };
  const look = t => {
    const [x, y] = at(t); let r = turn(t), f = back(t) ? -1 : 1;
    if (ahead) { const w = heading(t); if (a.sided && Math.cos(w) < 0) f = -1; r = w - (a.front ?? 0) + (f < 0 ? Math.PI : 0); }
    return {x, y, r, f, k: size(t) / a.long, c: Math.cos(r), n: Math.sin(r), cell: lay ? cellOf(x, y) : null};
  };
  const pose = t => { if (!memo.has(t)) memo.set(t, look(t)); return memo.get(t); };
  const put = (e, [px, py]) => {
    const dx = (px * e.f * e.c - py * e.n) * e.k, dy = (px * e.f * e.n + py * e.c) * e.k;
    if (!lay) return [e.x + dx, e.y + dy];
    const w = cellPx(...e.cell); return ground(e.cell[0] + dx / w, e.cell[1] + dy / w);
  };
  return {pose, put};
}
/** 形をした水が、支えを失って落ち、床で広がって引く。粒を溶かして1枚の水にする */
function pour(s, a, {TE, T1, pose, put, layer, pal, seed, lay, dive}) {
  const rt = new THREE.WebGLRenderTarget(W / 2, H / 2, {type: THREE.HalfFloatType, depthBuffer: false}), scene = new THREE.Scene();
  const D = T1 - TE, G = 3400, spot = (i, e = pose(TE)) => put(e, a.body[i % a.body.length]);
  const floorOf = e => e.low ??= dive ? dive(TE) : a.marks.足 ? put(e, a.marks.足)[1] : Math.max(...a.rim.map(p => put(e, p)[1]));
  s.particles(620, 71 + seed, (r, i) => {
    const w = r() * TAU, far = r() ** .6, late = r(), fat = .030 + .042 * r(), up = r() ** 2.4 * 780, die = D * (.66 + .34 * r());
    return t => {
      const q = t - TE; if (q < 0 || q > die) return null;
      const e = pose(TE), L = a.long * e.k, [x0, y0] = spot(i, e), low = lay ? y0 : floorOf(e) - .02 * L + Math.sin(w) * far * .05 * L,
        h = Math.max(0, low - y0);
      const strand = .5 + .32 * Math.sin(x0 / 23 + Math.sin(x0 / 57) * 3) + .18 * Math.sin(x0 / 6.7 + late * 1.5), f = q - (.01 + .05 * late + .05 * h / L + .13 * strand),
        tf = Math.sqrt(2 * h / G), z = 2 * L * fat;
      if (f < tf) {
        const d = Math.max(0, f);
        return {x: x0 + Math.sin(y0 / 60 + t * 5) * 7 * seg(q, 0, .2), y: y0 + G / 2 * d * d, size: z * (1 + 2.0 * seg(d, 0, .22)),
          wide: z * (1 - .60 * seg(d, .02, .26)), spin: Math.PI / 2,
          color: [1, 0, 0], gain: seg(q, 0, .06) * (1.05 - .3 * seg(d, .12, .5)), cover: seg(d, .05, .40)};
      }
      const g = f - tf, k = seg(q, die * .5, die), run = rush(g, 3.2) / 3.2, hop = Math.max(0, up * g - G / 2 * g * g);
      return {x: x0 + ((x0 - e.x) * 1.5 + Math.cos(w) * far * 1.25 * L) * run, y: low + Math.sin(w) * far * .62 * L * run - hop, size: z * (1.7 - .6 * k),
        wide: z * mix(.8, .62, seg(g, 0, .3)), spin: 0,
        color: [0, 0, 0], gain: .86 * (1 - k) ** .8, cover: .95 * Math.exp(-g * 3.4)};
    };
  }, {frag: BLOB, into: scene, blend: s.blend.ADD});
  s.particles(230, 75 + seed, (r, i) => {
    const wait = .04 + r() * .22, cut = .7 + .3 * r(), side = (r() - .5) * 340, z = 3 + r() ** 2 * 9;
    return t => {
      const q = t - TE - wait; if (q <= 0 || t > T1) return null;
      const e = pose(TE), [x, y] = spot(i * 5 + 3, e), h = lay ? 0 : Math.max(40, floorOf(e) - y); if (q > Math.sqrt(2 * h / G) * cut) return null;
      return {x: x + side * q, y: y + G / 2 * q * q - 60 * q, size: z, stretch: .9, color: i % 3 ? pal.M1 : pal.C1, gain: 1.3, cover: .3};
    };
  }, {layer});
  s.particles(260, 73 + seed, (r, i) => {
    const late = r() * .06, side = (r() - .5) * 420, up = 260 + r() * 640, z = 5 + r() ** 2 * 13, lf = .3 + r() * .45;
    return t => {
      if (t < TE || t > T1) return null; const e = pose(TE), [x, y] = spot(i * 7, e), low = lay ? y : floorOf(e), h = Math.max(0, low - y);
      const q = t - TE - .06 - .1 * h / (a.long * e.k) - Math.sqrt(2 * h / G) - late; if (q <= 0 || q > lf) return null;
      return {x: x + ((x - e.x) * 1.1 + side) * q, y: low - up * q + G * .32 * q * q, size: z * (1 - q / lf * .5), stretch: .7, color: pal.M1, gain: 1.5,
        cover: .75};
    };
  }, {frag: DROP, layer});
  s.particles(16, 77 + seed, r => {
    const w = r() * TAU, wait = .16 + r() * .4, lf = D * (.3 + r() * .3), z = .12 + r() * .16, c = blend3(pal.D1, pal.M1, .35 + r() * .4);
    return t => {
      const q = t - TE - wait; if (q <= 0 || q > lf || t > T1) return null;
      const e = pose(TE), L = a.long * e.k, k = q / lf;
      return {x: e.x + Math.cos(w) * L * (.12 + .5 * rush(q, 3)), y: (lay ? e.y : floorOf(e)) + Math.sin(w) * L * (lay ? .3 : .1) - L * .07 * k,
        size: L * z * (.5 + .8 * k), spin: w + q * .5, color: c, gain: .5 * (1 - k), cover: .4 * Math.sin(Math.PI * Math.min(1, k * 1.2 + .03)) ** .8};
    };
  }, {frag: PUFF, layer});
  const water = s.quad({at: [W / 2, H / 2], size: [W, H], layer, frag: POUR, u: {map: rt.texture, D1: pal.D1, M1: pal.M1, C1: pal.C1}});
  const bend = s.warp({at: [W / 2, H / 2], size: [W, H], frag: BEND, u: {map: rt.texture}});
  s.before((t, R) => {
    bend.on = water.on = t >= TE && t < T1; if (!water.on) return;
    const old = R.getRenderTarget(); R.setRenderTarget(rt); R.clear(); R.render(scene, s.camera); R.setRenderTarget(old);
  });
}
/** 絵が光と共に弾ける。中から光があふれ、破片、鞭、光の筋、水煙が飛ぶ */
function burst(s, a, {TB, T1, pose, put, layer, pal, pal1, pal2, box, G, seed, dive}) {
  const life = T1 - TB, now = () => pose(TB);
  const from = (e, p) => { const [x, y] = put(e, p); return [x, y, Math.atan2(y - e.y, x - e.x)]; };
  const hid = y => dive && y > dive(TB) + 8;
  const ember = s.quad({size: 10, layer, frag: EMBER, u: {...pal, a: 0, k: 0, sd: seed * 5.3 + 2}});
  s.tick(t => {
    const q = t - TB - .08, D = life * .92, e = now(); ember.on = q >= 0 && q < D && !hid(e.y); if (!ember.on) return;
    const k = q / D, z = Math.max(a.w, a.h) * e.k * (1.05 + .55 * rush(q, 3)); ember.set(e.x, e.y - 70 * k, z, z * .86); ember.u.a = k; ember.u.k = 1.5 * Math.min(1, q * 14) * (1 - k) ** .7;
  });
  const nova = s.quad({size: 10, layer, frag: NOVA, u: {...pal, a: 0, g: 0, k: 0, sd: seed * 3.7 + 8}});
  const ring = s.warp({size: 10, frag: RING, u: {e: 0, k: 0}});
  s.tick(t => {
    const q = t - TB, D = Math.min(.95, life * .85), e = now(), L = Math.max(a.w, a.h) * e.k;
    nova.on = q >= 0 && q < D; ring.on = q >= 0 && q < .5;
    if (nova.on) {
      nova.set(e.x, e.y, L * 2.5, L * 2.5, e.r); nova.u.a = q / D; nova.u.g = 1.05 * rush(q + .014, 9); nova.u.k = 1.2 * (1 - q / D) ** .9;
    }
    if (ring.on) { ring.set(e.x, e.y, L * 2.6, L * 2.3); ring.u.e = .9 * rush(q, 7); ring.u.k = 30 * (1 - q / .5) ** 1.5; }
  });
  const whip = s.ribbon({max: 700, frag: WHIP, layer, u: pal}), r0 = rng(57 + seed);
  const arms = Array.from({length: 15},
    (_, i) => ({a: (i + r0() * .8) / 15 * TAU, bend: (r0() - .5) * 2.8, len: .36 + r0() * .6, w: 14 + r0() * 34, gold: i % 3 === 0 ? 1 : 0, f: r0() * 9}));
  s.tick(t => {
    const q = t - TB, D = .85; if (q < 0 || q > D) { whip.draw([]); return; }
    const e = now(), L = a.long * e.k, head = rush(q + .012, 8), tail = .97 * rush(q - .06, 4.2), k = q / D;
    whip.draw(arms.map(m => ({
      p: Array.from({length: 26}, (_, i) => {
        const u = mix(tail, head, i / 25), w = m.a + m.bend * u * u + .18 * Math.sin(u * 8 + m.f);
        return [e.x + Math.cos(w) * L * m.len * u, e.y + Math.sin(w) * L * m.len * u * .92 + 240 * q * q * u];
      }),
      w: u => m.w * L / 640 * Math.sin(Math.PI * clamp(u * .94 + .03)) ** .7 * (1 - k * .5), c: [m.gold, 1.25, m.f * 7, (1 - k) ** .8], uv: [0, m.len * 2],
    })));
  });
  const near = new Map(); for (const [x, y] of a.body) { const k = [Math.floor(x / G + 30), Math.floor(-y / G + 30)]; near.set(k.join(), k); }
  const cells = [...near.values()];
  const shards = s.particles(cells.length, 31 + seed, (r, i) => {
    const [ix, iy] = cells[i], mid = [(ix + .5 - 30) * G, -(iy + .5 - 30) * G], spin = (r() - .5) * 9, tilt = 3 + r() * 9, v = .35 + r() * 1.1,
      lf = life * (.55 + r() * .45), side = (r() - .5) * .7, warm = r();
    return t => {
      const q = t - TB; if (q < 0 || q > lf) return null;
      const e = now(), [x, y, w0] = from(e, mid), L = a.long * e.k, w = w0 + side, k = q / lf, z = 2.7 * G * e.k * (1 - .35 * k); if (hid(y)) return null;
      const d = rush(q, 4.6) * L * .5 * v * (.45 + .75 * Math.min(1, Math.hypot(x - e.x, y - e.y) / L * 2.4));
      return {x: x + Math.cos(w) * d, y: y + Math.sin(w) * d + 330 * q * q - 60 * rush(q, 5), size: z,
        wide: z * Math.max(.12, Math.abs(Math.cos(tilt * rush(q, 3)))), spin: e.r + spin * rush(q, 2.6),
        color: [ix, iy, warm], gain: 1.6 * Math.exp(-q * 5.5), cover: 1.12 * k ** 1.25};
    };
  }, {frag: SHARD, layer, u: {pa: a.pa, li: a.li, nm: a.nm, box, G, ...pal, fp: 1}});
  s.tick(t => { if (t >= TB) shards.u.fp = now().f; });
  s.particles(620, 41 + seed, (r, i) => {
    const p = pick(r, a.body), side = (r() - .5) * 1.1, v = .18 + r() ** 2 * 1.2, z = 3 + r() * r() * 14, lf = life * (.3 + r() * .55), c = i % 3 ? pal2 : pal1;
    return t => {
      const q = t - TB; if (q <= 0 || q > lf) return null;
      const e = now(), [x, y, w0] = from(e, p), w = w0 + side, d = a.long * e.k * v * rush(q, 5), k = q / lf; if (hid(y)) return null;
      return {x: x + Math.cos(w) * d, y: y + Math.sin(w) * d * .9 + 240 * q * q, size: z * (1 - k * .6), stretch: 2.4, color: blend3(c.core, c.mid, k),
        gain: 2.8 * (1 - k) ** 1.2};
    };
  }, {layer});
  s.particles(150, 43 + seed, (r, i) => {
    const p = pick(r, a.body), side = Math.sin(r() * TAU) * .8, v = .1 + r() * .55, z = 3 + r() * 7, f = r() * TAU, lf = life * (.65 + r() * .35);
    return t => {
      const q = t - TB; if (q <= 0 || q > lf) return null;
      const e = now(), [x, y, w0] = from(e, p), w = w0 + side, d = a.long * e.k * v * rush(q, 3), k = q / lf; if (hid(y)) return null;
      return {x: x + Math.cos(w) * d + Math.sin(q * 4 + f) * 12, y: y + Math.sin(w) * d + 60 * q * q, size: z, color: i % 2 ? pal1.mid : pal2.mid,
        gain: 2.2 * (1 - k) * (.6 + .4 * Math.sin(t * 34 + f))};
    };
  }, {layer});
  s.particles(84, 47 + seed, (r, i) => {
    const p = pick(r, a.body), v = .04 + r() * .46, z = .12 + r() * r() * .28, side = r() - .5, lf = life * (.6 + r() * .4), gold = i % 5 === 0;
    const c = gold ? blend3(pal2.deep, pal2.mid, .35 + r() * .3) : blend3(pal1.deep, pal1.mid, .3 + r() * .6);
    return t => {
      const q = t - TB - .015; if (q <= 0 || q > lf) return null;
      const e = now(), [x, y, w0] = from(e, p), w = w0 + side, L = a.long * e.k, k = q / lf; if (hid(y)) return null;
      return {x: x + Math.cos(w) * L * v * rush(q, 5), y: y + Math.sin(w) * L * v * rush(q, 5) - 46 * q, size: L * z * (.5 + .9 * rush(q, 4)),
        spin: w + q * (i % 2 ? .6 : -.6), color: c,
        gain: 1.0 * Math.exp(-q * 6), cover: (gold ? .6 : .9) * Math.min(1, q * 26) * (1 - k) ** 1.2};
    };
  }, {frag: PUFF, layer});
}
/** 絵が縁から水煙にほどける時の、煙と粒 */
function scatter(s, a, {TE, T1, pose, put, layer, pal1, seed}) {
  const D = T1 - TE;
  s.particles(80, 51 + seed, r => {
    const p = pick(r, a.rim), wait = r() * D * .6, lf = D * (.35 + r() * .3), z = .07 + r() * .13, c = blend3(pal1.deep, pal1.mid, .3 + r() * .35),
      side = r() - .5;
    return t => {
      const q = t - TE - wait; if (q <= 0 || q > lf) return null;
      const e = pose(t), k = q / lf, L = a.long * e.k, [x, y] = put(e, p);
      return {x: x + side * L * .12 * k, y: y - L * .2 * k, size: L * z * (.5 + k), spin: side * 4 + k, color: c, gain: .5 * (1 - k),
        cover: .5 * Math.sin(Math.PI * Math.min(1, k * 1.15 + .02)) ** .8};
    };
  }, {frag: PUFF, layer});
  s.particles(260, 53 + seed, (r, i) => {
    const p = pick(r, a.rim), wait = r() * D * .62, lf = D * (.25 + r() * .35), z = 4 + r() * r() * 9, side = (r() - .5) * 2;
    return t => {
      const q = t - TE - wait; if (q <= 0 || q > lf) return null;
      const e = pose(t), k = q / lf, [x, y] = put(e, p);
      return {x: x + side * 60 * k + Math.sin(q * 5 + side * 9) * 10, y: y - a.long * e.k * .26 * k, size: z * (1 - k * .5), stretch: 1.2,
        color: i % 6 ? pal1.mid : pal1.core, gain: 1.9 * Math.sin(Math.PI * k)};
    };
  }, {layer});
}
/**
 * 大きな絵を1つ出す。線が走って描かれ、水と光が満ち、HIT で白く灼けて照りが走り、how の消え方で消える。
 *  name 絵の名前   at 場所(px)   size 長い辺の長さ(px)   flip 左右を返す
 *  rot 向き(ラジアン、時計回りが+。'進む' で at の動く向き)
 *  T0 現れ始め   HIT 当たり   T1 消え終わり   how '爆散' '霧散' '流れる'
 *  pal1 面の色   pal2 縁と飾りの色   seed 粒の並びの種
 *  dive 水面の高さ(px)。これより下は見えず、割った所に水面としぶきが出る
 *  lay 床に寝かせる   layer 'front' か 'floor'(駒の下)   foot 影の落ちる床の場所(px)
 *  shadow 影の濃さ   aura 縁のゆらめき   lamp 灯台の光の帯   swim 鮫のくねり(どれも既定が1、0で消える)
 * 返り値の point('環') は、絵の中の印の場所を返す関数。鎖や綱の端に、そのまま渡せる。TE は消え始め、TB は弾ける時
 */
function figure(s, o = {}) {
  const {name = '錨', T0 = 0, HIT = T0 + .8, T1 = HIT + 2.2, pal1 = PAL.海, pal2 = PAL.金, how = '爆散', lay = false} = o;
  const {layer = lay ? 'floor' : 'front', aura = 1, swim = 1, shadow = 1, lamp = 1, seed = 1} = o;
  if (!(how in HOW)) throw new Error('消え方が無い: ' + how + '(ある物: ' + Object.keys(HOW).join('、') + ')');
  const a = art(name), lead = HIT - T0, pal = colors(pal1, pal2), box = [a.w, a.h], G = Math.sqrt(a.w * a.h / 105);
  const {pose, put} = placing(s, a, {at: fn(o.at ?? [960, 540]), size: fn(o.size ?? a.size), rot: o.rot ?? 0, flip: o.flip ?? false, lay});
  const last = Math.min(LAST[how], T1 - HIT - .1), TE = T1 - last, TB = TE + Math.min(.13, last * .2), boom = how === '爆散';
  const dive = o.dive == null ? null : fn(o.dive);
  const depth = (e, t) => dive ? (e.y - dive(t)) / e.k : -1e5, under = (y, t) => dive && y > dive(t) + 8;
  const line1 = T0 + Math.min(.55, lead * .58), fill0 = T0 + Math.min(.26, lead * .28), fill1 = HIT - lead * .04;
  const board = (frag, u) => {
    const b = lay ? s.decal({cell: [8, 8], size: 1, frag, u: {...u, K: [1, 1], fp: 1}, layer, div: 24}) : s.quad({size: 10, frag, u: {...u, K: [1, 1], fp: 1}, layer});
    return {u: b.u, show: v => { b.on = v; return v; }, set(e, ext, dx = 0) {
      const S = Math.max(a.w, a.h) * ext, [w, h] = lay ? [S, S] : [a.w * ext, a.h * ext];
      if (lay) b.move(...e.cell, S * e.k / cellPx(...e.cell), e.r); else b.set(e.x + dx, e.y, w * e.k, h * e.k, e.r);
      b.u.K = [w / 2, h / 2]; b.u.fp = e.f;
    }};
  };
  const reach = r => {
    let lo = 1e9, hi = -1e9; for (const [x, y] of a.rim) { const v = x * Math.sin(r) - y * Math.cos(r); lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return [lo, hi];
  };
  if (shadow && !lay) shade(
    s, a, {pose, put, pal, box, dive, k: t => shadow * smooth(seg(t, fill0, HIT)) * (1 - seg(t, TE, mix(TE, T1, boom ? .2 : .7))), foot: o.foot}
  );
  const main = board(FIG, {
    pa: a.pa, li: a.li, nm: a.nm, box, G, fd: a.fill, ...pal, how: HOW[how], sun: [0, 0], up: [0, 1], base: 0, top: 1, sink: -1e5,
    draw: 0, fill: 0, hot: 0, flash: 0, sheen: -9, shine: 0, crack: 0, en: 0, swim: 0, aura: 1, lamp: 0,
  });
  s.tick(t => {
    if (!main.show(t >= T0 && t < (boom ? TB + .034 : T1))) return;
    const e = pose(t), h = t - HIT, u = main.u, [lo, hi] = reach(e.r), en = boom ? 0 : seg(t, TE, T1), swell = boom ? seg(t, TE, TB) : 0;
    main.set(e, en > 0 ? 1.5 : 1, swell ? Math.sin(t * 190) * 5 * swell : 0);
    u.sun = [(-.5 * e.c - .72 * e.n) * e.f, -.5 * e.n + .72 * e.c]; u.up = [-e.n * e.f, e.c]; u.base = lo - 10; u.top = hi; u.en = en;
    u.sink = depth(e, t);
    u.swim = a.swim ? swim * seg(t, T0, HIT) : 0;
    u.draw = 1.22 * smooth(seg(t, T0, line1)); u.fill = mix(-.12, 1.3, smooth(seg(t, fill0, fill1)));
    u.hot = h > 0 ? 1.1 * Math.exp(-h * 5.5) + 1.3 * easeIn(swell) : .55 * easeIn(seg(t, HIT - lead * .12, HIT));
    u.flash = h > 0 ? Math.exp(-h * 34) + .7 * easeIn(swell) : 0;
    const q = (h - .9) % 1.7; u.sheen = h > .9 ? mix(-.8, .95, seg(q, 0, .8)) : mix(-.75, .95, h > 0 ? easeOut(seg(h, .02, .62)) : 0);
    u.shine = h > .9 ? .55 * (1 - seg(q, .7, .85)) : h > 0 ? 1.5 * (1 - seg(h, .45, .7)) : 0;
    u.crack = boom ? easeOut(seg(t, TE - .05, TB)) : 0; u.aura = aura * seg(t, fill0, HIT); u.lamp = a.lamp ? .5 * seg(t, fill1, HIT) : 0;
  });
  if (a.lamp && lamp) {
    const light = s.quad({size: 10, layer, frag: LAMP, u: {M2: pal.M2, C2: pal.C2, k: 0, asp: 2.2, ph: seed * 1.7 - HIT * 1.35 - .5}});
    s.tick(t => {
      const k = lamp * easeOut(seg(t, fill1, HIT + .1)) * (1 - seg(t, TE, TE + .12)); light.on = k > 0; if (!light.on) return;
      const e = pose(t), [x, y] = put(e, a.marks.灯), L = a.long * e.k; light.set(x, y, L * 2.2, L); light.u.k = k;
    });
  }
  if (dive) surface(s, a, {dive, pose, put, layer, pal, T0, TE: boom ? TB : how === '霧散' ? T1 - .45 : TE, seed});
  const spill = board(SPILL, {pa: a.pa, li: a.li, box, ...pal, e: 0, k: 0, out_: 0, up: [0, 1], sink: -1e5});
  s.tick(t => {
    const h = t - HIT, q = boom ? t - TB : -1, big = q >= 0; if (!spill.show(big ? q < .55 : h >= 0 && h < .34)) return;
    const v = big ? TB : t, e = pose(v); spill.set(e, 2.7); spill.u.out_ = big ? 0 : .9; spill.u.up = [-e.n * e.f, e.c]; spill.u.sink = depth(e, v);
    spill.u.e = big ? rush(q + .012, 6) : .05 + .42 * rush(h, 9);
    spill.u.k = big ? 1.1 * (1 - seg(q, .08, .55)) ** 1.2 : 1.1 * (1 - seg(h, .03, .34)) ** 1.5;
  });
  const job = {TE, TB, T1, pose, put, layer, pal, pal1, pal2, box, G, seed, lay, dive};
  if (boom) burst(s, a, job); else if (how === '流れる') pour(s, a, job); else scatter(s, a, job);
  s.particles(150, 61 + seed, (r, i) => {
    const p = pick(r, a.rim), w = r() * TAU, d = .16 + r() * .34, s0 = mix(T0, fill1, r() * .62), lf = lead * (.22 + r() * .16), z = 3 + r() * r() * 9;
    return t => {
      const q = (t - s0) / lf; if (q <= 0 || q >= 1) return null;
      const e = pose(t), [x, y] = put(e, p); if (under(y, t)) return null;
      const k = easeIn(q) * .3 + q * q * .7, L = a.long * e.k * d * (1 - k), v = w + k * 1.4;
      return {x: x + Math.cos(v) * L, y: y + Math.sin(v) * L, size: z, stretch: 1.5, color: i % 4 ? pal1.mid : pal2.mid,
        gain: 2 * Math.sin(Math.PI * Math.min(1, q * 1.1)) ** .7};
    };
  }, {layer});
  s.particles(190, 65 + seed, r => {
    const p = pick(r, a.rim), side = (r() - .5) * 1.2, v = .06 + r() ** 2 * .46, z = 4 + r() * 9, lf = .16 + r() * .36, c = r() < .5 ? pal2 : pal1;
    return t => {
      const q = t - HIT; if (q <= 0 || q > lf) return null;
      const e = pose(HIT), [x, y] = put(e, p); if (under(y, HIT)) return null;
      const w = Math.atan2(y - e.y, x - e.x) + side, d = a.long * e.k * v * rush(q, 9), k = q / lf;
      return {x: x + Math.cos(w) * d, y: y + Math.sin(w) * d + 300 * q * q, size: z * (1 - k * .5), stretch: 2.2, color: blend3(c.core, c.mid, k),
        gain: 2.6 * (1 - k)};
    };
  }, {layer});
  s.particles(90, 67 + seed, (r, i) => {
    const per = .7 + r() * .8, f0 = r() * per, drip = i % 3 === 0, side = (r() - .5) * 2, z = drip ? 6 + r() * 6 : 3 + r() * r() * 9, j = Math.floor(r() * 900),
      c = i % 4 === 1 ? pal2 : pal1;
    return t => {
      if (t < HIT || t > TE) return null; const n = Math.floor((t - HIT + f0) / per), q = t - HIT + f0 - n * per, k = q / per;
      if (q > t - HIT) return null;
      const e = pose(t - q), [x, y] = put(e, a.rim[(j + n * 131) % a.rim.length]), L = a.long * e.k; if (under(y, t - q)) return null;
      if (drip) return k > .7 ? null : {x: x + side * 14 * q, y: y + 620 * q * q, size: z * (1 - k * .4), stretch: 1.1, color: pal1.mid, gain: 1.7 * (1 - k)};
      return {x: x + side * L * .05 * k + Math.sin(q * 4 + side * 9) * 9, y: y - L * .11 * k, size: z, color: c.mid,
        gain: 2 * Math.sin(Math.PI * k) * (.65 + .35 * Math.sin(t * 27 + j))};
    };
  }, {layer});
  return {art: a, pose, point: n => t => put(pose(t), a.marks[n] ?? [0, 0]), T0, HIT, TE, TB, T1};
}
/** 絵が水面を割る所: 広がる水面と、割った勢いで跳ねるしぶき。dive は水面の高さ(px)、TE はしぶきが止まる時 */
function surface(s, a, {dive, pose, put, layer, pal, T0, TE, seed}) {
  const pool = s.quad({size: 10, layer: 'floor', frag: LIP, u: {D1: pal.D1, M1: pal.M1, C1: pal.C1, K: [1, 1], k: 0}});
  const memo = new Map(); s.tick(() => memo.clear());
  const cut = t => {
    const n = Math.round(t * 30); if (memo.has(n)) return memo.get(n);
    const e = pose(n / 30), y0 = dive(n / 30), xs = []; for (const p of a.body) { const [x, y] = put(e, p); if (Math.abs(y - y0) < 16) xs.push(x); }
    memo.set(n, xs); return xs;
  };
  s.tick(t => {
    const u = Math.min(t, TE), xs = t >= T0 && t < TE + .5 ? cut(u) : []; pool.on = xs.length > 1; if (!pool.on) return;
    const lo = Math.min(...xs), hi = Math.max(...xs), w = (hi - lo + 70) * 1.45, h = Math.max(60, w * .40);
    pool.set((lo + hi) / 2, dive(u) + 6, w, h); pool.u.K = [w / 2, h / 2]; pool.u.k = seg(t, T0, T0 + .2) * (1 - seg(t, TE, TE + .5));
  });
  s.particles(420, 95 + seed, (r, i) => {
    const per = .30 + r() * .42, f0 = r() * per, side = (r() - .5) * 2, up = 80 + r() ** 2 * 400, z = 3 + r() ** 3 * 13, j = r();
    return t => {
      const n = Math.floor((t - T0 + f0) / per), q = t - T0 + f0 - n * per, t0 = t - q; if (t0 < T0 || t0 > TE) return null;
      const xs = cut(t0); if (!xs.length) return null; const x = xs[Math.floor((j + n * .37) % 1 * xs.length)], y0 = dive(t0);
      const e = pose(t0), b = pose(t0 - .03), v = up * (.35 + Math.min(1.8, Math.hypot(e.x - b.x, e.y - b.y) / 20)), h = 1100 * q * q - v * q;
      if (h > 0) return null;
      return {x: x + side * (50 + v * .22) * q, y: y0 + h, size: z, stretch: 1.2, color: i % 3 ? pal.M1 : pal.C1, gain: 1.6, cover: .35};
    };
  }, {layer});
}
/** 床に落ちる影。立っている絵は足元から右奥へ伸び、飛んでいる絵は真下に落ちる。foot で、床の場所(px)を決められる */
function shade(s, a, {pose, put, pal, box, k, foot, dive}) {
  const stand = a.marks.足, tilt = stand ? [.55, .30] : [0, .36], spot = foot && fn(foot);
  const b = s.quad({size: 10, layer: 'floor', frag: SHADE, u: {
    pa: a.pa, box, M1: pal.M1, C1: pal.C1, K: [1, 1], off: [0, 0], ft: [0, 0], tilt, turn: [1, 0], sc: 1, fp: 1, soft: stand ? 2.2 : 3.6, k: 0}});
  s.tick(t => {
    const v = k(t); b.on = v > 0; if (!b.on) return;
    const e = pose(t), base = stand ? dive ? [e.x, dive(t)] : put(e, stand) : [e.x, e.y], L = a.long * e.k,
      [fx, fy] = spot ? spot(t) : stand ? base : [e.x + L * .06, dive ? dive(t) : e.y + L * .30];
    const R = Math.hypot(a.w, a.h) / 2 * e.k, x0 = -R, x1 = R + tilt[0] * L, y0 = stand ? -tilt[1] * L * 1.05 : -R * tilt[1],
      y1 = stand ? .06 * L : R * tilt[1];
    b.set(fx + (x0 + x1) / 2, fy + (y0 + y1) / 2, x1 - x0, y1 - y0);
    b.u.K = [(x1 - x0) / 2, (y1 - y0) / 2]; b.u.off = [(x0 + x1) / 2, (y0 + y1) / 2]; b.u.ft = [base[0] - e.x, base[1] - e.y]; b.u.turn = [e.c, e.n];
    b.u.sc = e.k; b.u.fp = e.f; b.u.k = v * (stand ? 1 : .8);
  });
}
/** s を 0〜1 に n 等分して、点を並べる */
const trace = (n, f) => Array.from({length: n + 1}, (_, i) => f(i / n));
/** a から b へ、だらりと垂れた道。sag は真ん中が下がる量(px)。a、b、sag は t の関数でもよい */
const sagPath = (a, b, sag = 80) => t => {
  const [ax, ay] = fn(a)(t), [bx, by] = fn(b)(t), d = fn(sag)(t);
  return trace(48, s => [mix(ax, bx, s), mix(ay, by, s) + d * 4 * s * (1 - s), 0]);
};
/** a から b へ、ぴんと張った道。hit までは slack(px)だけたるみ、hit で張り詰めて amp(px)震えてから止まる */
const tautPath = (a, b, {hit = 0, amp = 26, slack = 0} = {}) => t => {
  const [ax, ay] = fn(a)(t), [bx, by] = fn(b)(t), l = Math.hypot(bx - ax, by - ay) || 1, nx = (ay - by) / l, ny = (bx - ax) / l, q = t - hit;
  const shake = q > 0 ? amp * Math.exp(-q * 7) * Math.sin(q * 62) : 0, d = slack * (1 - seg(t, hit - .08, hit));
  return trace(48, s => {
    const w = shake * (Math.sin(Math.PI * s) + .4 * Math.sin(3 * Math.PI * s));
    return [mix(ax, bx, s) + nx * w, mix(ay, by, s) + ny * w + d * 4 * s * (1 - s), 0];
  });
};
/**
 * from から来て、at の駒の胴に巻きつく道。後ろへ回った所は駒に隠れる
 * r 半径、h 巻く高さ、turns 何周(t の関数にすると巻きついていく)、drop 駒の真ん中からどれだけ下に巻くか(px)、phase 巻き始めの角
 */
const coilPath = (from, at, {r = 64, h = 46, turns = 2.5, drop = 46, phase = 0} = {}) => t => {
  const [fx, fy] = fn(from)(t), [x, y0] = fn(at)(t), y = y0 + drop, R = fn(r)(t), N = Math.max(.01, fn(turns)(t)), a0 = Math.atan2(fy - y, fx - x) + phase;
  const coil = s => { const a = a0 + s * N * TAU; return [x + Math.cos(a) * R, y - h / 2 + h * s + Math.sin(a) * R * .34, Math.sin(a)]; };
  const [qx, qy, qz] = coil(0), [vx, vy] = coil(.02), l = Math.hypot(vx - qx, vy - qy) || 1, D = Math.hypot(qx - fx, qy - fy) * .5, cx = qx - (vx - qx) / l * D,
    cy = qy - (vy - qy) / l * D;
  const lead = trace(32, s => {
    const a = (1 - s) ** 2, b = 2 * s * (1 - s), c = s * s; return [a * fx + b * cx + c * qx, a * fy + b * cy + c * qy, qz < 0 && s > .93 ? -1 : 1];
  });
  return [...lead.slice(0, -1), ...trace(Math.ceil(40 * N), coil)];
};
/** 道の長さで測って、場所と向きと奥行きを返す */
const along = pts => {
  const r = ruler(pts), len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const z = s => {
    const d = clamp(s) * len.at(-1); let i = 1; while (i < pts.length - 1 && len[i] < d) i++;
    return mix(pts[i - 1][2] ?? 0, pts[i][2] ?? 0, (d - len[i - 1]) / (len[i] - len[i - 1] || 1));
  };
  return {...r, z};
};
/** 道を、1コマに1度だけ作る */
const paved = (s, path) => {
  const get = fn(path), memo = new Map(); s.tick(() => memo.clear()); return t => { if (!memo.has(t)) memo.set(t, along(get(t))); return memo.get(t); };
};
const LINK = LOOK + `
vec4 fx(vec2 p) {
  bool side = id > .5; vec2 q = p * vec2(1., .62); float L = side ? .60 : .44, w = side ? .15 : .165;
  vec2 g = vec2(sign(q.x) * max(abs(q.x) - L, 0.), q.y); float d = length(g) - (side ? 0. : .40), e = abs(d) / w, a = smoothstep(1., .90, e);
  if (a <= 0.) return vec4(0.);
  g = length(g) > 1e-4 ? normalize(g) : vec2(0., sign(q.y)); vec2 n = g * clamp(d / w, -1., 1.), nl = vec2(n.x * col.x - n.y * col.y, n.x * col.y + n.y * col.x);
  float lit = dot(nl, vec2(-.5, .72)), rim = smoothstep(.62, .74, e), groove = smoothstep(.10, .03, abs(e - .60)),
    cut = smoothstep(.05, .0, abs(abs(q.x) - .30)) * (1. - rim);
  float sp = pow(max(dot(normalize(vec3(nl * 1.1, .75)), normalize(vec3(-.38, .55, 1.))), 0.), 26.);
  float gold = side ? 1. : cut;
  vec3 c = mix(sea(mix(.30 + lit * .40 + .22 * noise(q * 7. + id * 30. + t), .72 + lit * .3, rim), D1, M1, C1), metal(.58 + lit * .50, D2, M2, C2), gold);
  c = mix(c, mix(D1, D2, gold) * .22, groove * .85) + mix(C1, C2, gold) * sp; c = c * (1. + gain * 1.8) + mix(M1, C1, .6) * gain * .8;
  float k = noise(q * 4. + id * 50.) + .2 + step(cover, .001), keep = smoothstep(cover - .02, cover + .06, k);
  c += mix(C2, C1, .5) * smoothstep(.14, .0, k - cover) * step(.001, cover) * 1.6;
  return vec4(c, 1.) * a * keep;
}`;
/**
 * 鎖。正面の輪と横向きの輪が交互につながる。輪は道の終わりから並ぶので、終わりを錨の環にすると、道が伸びても錨に付いたまま動く。
 *  path 道(点の並びか、t => 点の並び)   link 輪1つの長さ(px)   max 輪の数の上限
 *  T0 から grow 秒で端から順に現れる   HIT 光が鎖を走り抜ける   T1 消え終わり
 *  how '爆散'(錨の側から、光が連なって弾けて駆け上がる) '霧散' '流れる'   burst 爆散の光の大きさ(0で光無し)
 *  hold 輪を留める端、弾け始める端。1 で道の終わり、0 で道の始まり(道を錨から空へ書いた時は 0)
 */
function chain(s,
  {path, link = 54, T0 = 0, HIT = T0 + .4, T1 = HIT + 1.6, grow = .3, pal1 = PAL.海, pal2 = PAL.金, how = '爆散', burst = 1, hold = 1, layer = 'front', back = 'floor',
    max = 160, seed = 1} = {}) {
  if (!(how in HOW)) throw new Error('消え方が無い: ' + how);
  const road = paved(s, path), last = Math.min(LAST[how] * .7, T1 - HIT - .05), TE = T1 - last, u = colors(pal1, pal2), pitch = link * .64;
  const way = t => road(how === '霧散' ? t : Math.min(t, TE)), boom = how === '爆散';
  const pop = x => 1 + 1.9 * (x - 1) ** 3 + .9 * (x - 1) ** 2;      // 少し大きく出て、元の大きさに戻る
  for (const behind of [true, false]) for (const edge of [0, 1]) s.particles(max >> 1, 81 + edge + seed, (r, i) => {
    const w = r() * TAU, v = 80 + r() * 380, turn = (r() - .5) * 16, die = last * (boom ? .24 + r() * .34 : .45 + r() * .55), n = i * 2 + 1 - edge;
    const id = (edge ? .5 : 0) + .02 + r() * .46;
    return t => {
      if (t < T0 || t >= T1) return null;
      const P = way(t), far0 = (n + .5) * pitch / P.total, x0 = hold ? 1 - far0 : far0; if (far0 > 1 || (P.z(x0) < 0) !== behind) return null;
      const q = t - T0 - grow * x0, e = t - TE - (boom ? climb(x0, hold) : 0), k = e > 0 ? e / die : 0; if (q < 0 || k >= 1) return null;
      const [x, y, dx, dy] = P.at(x0), out = boom && e > 0, a = Math.atan2(dy, dx) + (out ? turn * rush(e, 3) : 0), far = out ? v * rush(e, 5) : 0;
      const fall = out ? 300 * e * e - 40 * rush(e, 5) : how === '流れる' ? 1300 * Math.max(0, e - x0 * .15) ** 2 : 0;
      const run = t > HIT - .1 ? bell(((t - HIT) / .22 - x0) * 5) : 0, burn = out ? 2.2 * Math.exp(-e * 7) : boom ? 1.8 * easeIn(seg(e, -.07, 0)) : 0;
      const size = link * pop(Math.min(1, q / .12));
      return {x: x + Math.cos(w) * far, y: y + Math.sin(w) * far * .8 + fall, size: size * 1.42, wide: size * .98, spin: a, id,
        color: [Math.cos(a), -Math.sin(a), 0], gain: 1.5 * Math.exp(-q * 9) + 1.3 * run + burn, cover: out ? .52 + .75 * k ** .8 : k ** 1.3 * 1.25};
    };
  }, {frag: LINK, layer: behind ? back : layer, u});
  specks(s, {thick: link, power: burst, hold, way, TE, T1, last, how, pal1, pal2, layer, seed: 87 + seed, order: x => x * .4});
  return {TE, at: way};
}
/** 爆散が、道の端から端へ駆け抜ける遅れ(秒)。hold が 1 なら道の終わり(錨や敵の側)から、0 なら始まりから */
const climb = (x, hold) => .13 * (hold ? 1 - x : x);
const POP = `
vec4 fx(vec2 p) {
  float a = cover, r = length(p), sd = id * 41.; vec2 d = p / max(r, 1e-3);
  float s1 = noise(d * 3.1 + sd), s2 = noise(d * 9. + sd * 2.), s3 = noise(d * 27. + sd * 3. + r * 3.), s4 = noise(d * 55. + sd * 5. - r * 6.);
  float g = 1. - exp(-a * 7. - .3), len = g * (.22 + 1.15 * pow(s1, 1.6) * (.4 + s2)), gone = smoothstep(.08, .58, a) * len;
  float ray = (pow(s3, 3.) * 1.4 + pow(s4, 4.) * 2.4) * smoothstep(len, len * .2, r) * smoothstep(gone - .10, gone + .04, r);
  vec2 q = rot(a * 2. - r * 2.4) * p; float n = fbm(q * 5. + sd), fil = pow(ridge(q * 6. + n * 1.5 - a), 6.);
  float R = g * (.20 + .42 * n), gas = smoothstep(R, R * .3, r) * smoothstep(a * 1.25 - .22, a * 1.25 + .10, n + .14);
  float b = ray * 1.4 + gas * mix(1., 3.8 * pow(s3 * .5 + s4 * .5, 2.2), smoothstep(.04, .22, r)) * (.12 + 2.4 * fil + 1.3 * n * n);
  float h = clamp(1.2 - a * 2.4 - r * 1.3 + (n - .5) * 1.2, 0., 1.), w = smoothstep(.54, .66, s1 * .35 + n * .72);
  vec3 M = mix(M1, M2, w), C = mix(C1, C2, w), low = mix(D1 * 1.3, mix(D2, M2, .4) * .7, w);
  vec3 c = mix(mix(low, M, smoothstep(0., .45, h)), C, smoothstep(.45, 1., h));
  return vec4(c * b * gain + mix(C1, C2, .4) * exp(-r * r * 46.) * max(0., 1. - a * 5.) * 1.4, gas * .4 * (1. - a)) * smoothstep(1., .8, r);
}`;
/** 鎖や綱が消える時の、連なる爆発、飛び散る光の筋、水煙。thick は鎖の輪の長さか綱の太さ(px)、power は爆発の大きさ、order はほどける順番 */
function specks(s, {thick, power, hold, way, TE, T1, last, how, pal1, pal2, layer, seed, order}) {
  const boom = how === '爆散', begin = x => TE + (boom ? climb(x, hold) : last * order(x));
  if (boom && power) s.particles(30, seed + 200, (r, i) => {
    const x0 = (i + r()) / 30, z = power * thick * (3.4 + r() ** 2 * 7.5), lf = .24 + r() * .26, spin = r() * TAU, off = (r() - .5) * thick * .8;
    return t => {
      const e = t - begin(x0); if (e <= 0 || e > lf || t > T1) return null;
      const [x, y, dx, dy] = way(t).at(x0); return {x: x + dy * off, y: y - dx * off, size: z, spin, gain: 1.7 * (1 - e / lf) ** .7, cover: e / lf};
    };
  }, {frag: POP, layer, u: colors(pal1, pal2)});
  s.particles(boom ? 460 : 200, seed, (r, i) => {
    const x0 = r(), w = r() * TAU, v = boom ? 60 + r() ** 2 * 520 : 40 + r() ** 2 * 230, z = 3 + r() * r() * (boom ? 13 : 10), lf = last * (.35 + r() * .5);
    return t => {
      const e = t - begin(x0); if (e <= 0 || e > lf || t > T1) return null;
      const [x, y] = way(t).at(x0), k = e / lf, d = v * rush(e, 5), c = i % 3 ? pal1 : pal2;
      return {x: x + Math.cos(w) * d, y: y + Math.sin(w) * d + (how === '霧散' ? -70 * e : 360 * e * e), size: z * (1 - k * .5), stretch: boom ? 2.6 : 2,
        color: boom ? blend3(c.core, c.mid, k) : c.mid, gain: (boom ? 2.8 : 2.3) * (1 - k)};
    };
  }, {layer});
  if (how !== '流れる') s.particles(26, seed + 300, r => {
    const x0 = r(), w = r() * TAU, z = thick * (1.6 + r() * 2.6), lf = last * (.45 + r() * .4), c = blend3(pal1.deep, pal1.mid, .3 + r() * .45);
    return t => {
      const e = t - begin(x0) - .02; if (e <= 0 || e > lf || t > T1) return null;
      const [x, y] = way(t).at(x0), k = e / lf, d = thick * 1.6 * rush(e, 4);
      return {x: x + Math.cos(w) * d, y: y + Math.sin(w) * d - 50 * e, size: z * (.6 + .9 * k), spin: w + e, color: c, gain: .9 * Math.exp(-e * 6),
        cover: (boom ? .75 : .45) * Math.min(1, e * 24) * (1 - k) ** 1.2};
    };
  }, {frag: PUFF, layer});
}
const ROPE = LOOK + `
vec4 fx(vec2 p) {
  float x = p.x, y = p.y * 1.08, best = -9., k = 0., yy = 0., cov = 0., fw = fwidth(p.y) * 2.2;
  for (int i = 0; i < 3; i++) {
    float a = x * 6.2832 + float(i) * 2.0944, z = cos(a), d = (y - sin(a) * .56) / .50; if (z < -.45) continue;
    cov = max(cov, smoothstep(1. + fw * .3, 1. - fw, abs(d))); if (abs(d) >= 1.) continue;
    float h = z * .6 + sqrt(1. - d * d) * .62; if (h > best) { best = h; k = float(i); yy = d; }
  }
  if (cov <= 0.) return vec4(0.);
  float a = x * 6.2832 + k * 2.0944, fib = .5 + .5 * sin((yy * 3.2 + x * 9. + k) * 6.2832), gold = step(1.5, k); vec2 nl = vec2(cos(a) * .21 * yy, -yy);
  float lit = dot(nl, vec2(-.35, -.80)), sp = pow(max(1. - length(nl - vec2(-.1, -.42)), 0.), 5.), dep = smoothstep(-.35, .45, best),
    e = smoothstep(1., .72, abs(yy));
  vec3 c = mix(sea(.42 + lit * .36 + fib * .10, D1, M1, C1), metal(.58 + lit * .42 + fib * .12, D2, M2, C2), gold);
  c = c * mix(.22, 1., dep) * mix(.35, 1., e) + mix(C1, C2, gold) * (sp * .85 + col.r * (.5 + .9 * e)) + mix(M1, C1, .35) * smoothstep(.30, .0, abs(yy)) * .12;
  float u = col.b, m = noise(vec2(x * 2.6, y * 1.4 + 3.)) * .75 + noise(vec2(x * 8., y * 3.)) * .25 + step(u, .001), keep = smoothstep(u - .03, u + .05, m);
  c += mix(C2, C1, .5) * smoothstep(.13, .0, m - u) * step(.001, u) * 1.8;
  return vec4(c, 1.) * keep * cov * col.a;
}`;
const HALO = `
vec4 fx(vec2 p) {
  float n = fbm(vec2(p.x * 2.2 - t * 2., p.y * 1.6 + t)), d = smoothstep(1., .15, abs(p.y) + (n - .5) * 1.1),
    f = pow(ridge(vec2(p.x * 1.4 - t * 1.5, p.y * 1.2)), 5.);
  return vec4(col.rgb * d * (.25 + 1.6 * f) * col.a, 0.);
}`;
/**
 * 綱。撚った縄の帯。T0 から grow 秒で根元から先へ伸び、HIT に光が走る。
 *  path 道(sagPath、tautPath、coilPath が便利)   w 太さ(px)   aura まとう光
 *  how '霧散'(先からほどける) '爆散'(先から根元へ、光が連なって弾ける) '流れる'(ゆるんで落ちる)   burst 爆散の光の大きさ
 * 返り値の end は、伸びていく綱の先の場所を返す関数
 */
function rope(s,
  {path, w = 20, T0 = 0, HIT = T0 + .4, T1 = HIT + 1.6, grow = .28, pal1 = PAL.海, pal2 = PAL.金, how = '霧散', burst = 1, hold = 1, layer = 'front', back = 'floor',
    aura = 1, seed = 1} = {}) {
  const road = paved(s, path), wide = fn(w), last = Math.min(LAST[how] * .7, T1 - HIT - .05), TE = T1 - last, u = colors(pal1, pal2),
    light = blend3(pal1.mid, pal1.core, .2), sides = [back, layer];
  const halo = sides.map(l => s.ribbon({max: 1400, frag: HALO, layer: l})), body = sides.map(l => s.ribbon({max: 1400, frag: ROPE, u, layer: l}));
  const grown = t => easeOut(seg(t, T0, T0 + grow));
  const boom = how === '爆散', past = (x, t) => t - TE - (boom ? climb(x, hold) : 0);
  const stray = (x, e) => {
    if (e <= 0 || how === '霧散') return [0, 0];
    if (!boom) return [0, 1100 * Math.max(0, e - .12 * Math.abs(x - .5)) ** 2];
    const a = wave(x * 9 + seed) * TAU, d = 80 * rush(e, 7); return [Math.cos(a) * d, Math.sin(a) * d + 200 * e * e];
  };
  s.tick(t => {
    if (t < T0 || t >= T1) { for (const r of [...halo, ...body]) r.draw([]); return; }
    const P = road(t), thick = wide(t), g = grown(t), n = clamp(Math.ceil(P.total * g / 7), 2, 640), k = seg(t, TE, T1), pitch = thick * 2.1;
    const pts = trace(n, i => { const x = g * i, [px, py] = P.at(x), [dx, dy] = stray(x, past(x, t)); return {x, z: P.z(x), p: [px + dx, py + dy]}; });
    const heat = x => {
      const e = past(x, t), grow_ = g < 1 ? 1.6 * bell((g - x) * P.total / 26) : 0, run = t > HIT - .1 ? 1.1 * bell(((t - HIT) / .24 - x) * 5) : 0;
      return grow_ + run + (!boom ? 0 : e > 0 ? 2.2 * Math.exp(-e * 6) : 1.6 * easeIn(seg(e, -.07, 0)));
    };
    const gone = x => {
      if (boom) { const e = past(x, t); return e > 0 ? .34 + .8 * clamp(e / .34) : 0; }
      return k > 0 ? clamp(k * 1.7 - (how === '霧散' ? (1 - x) * .6 : .1)) * 1.12 : 0;
    };
    const runs = [[], []]; let run = [pts[0]], side = pts[0].z < 0 ? 0 : 1;
    for (const v of pts.slice(1)) { const now = v.z < 0 ? 0 : 1; run.push(v); if (now !== side) { runs[side].push(run); run = [v]; side = now; } }
    if (run.length > 1) runs[side].push(run);
    for (const j of [0, 1]) {
      body[j].draw(runs[j].map(m => ({p: m.map(v => v.p), w: thick, uv: [m[0].x * P.total / pitch, m.at(-1).x * P.total / pitch], c: (_, i) => [heat(m[i].x), 0, gone(m[i].x), 1]})));
      halo[j].draw(runs[j].map(m => ({p: m.map(v => v.p), w: thick * 2.7, uv: [m[0].x * P.total / 60, m.at(-1).x * P.total / 60], c: (_, i) => {
        const x = m[i].x, end = smooth(clamp(Math.min(x, g - x) * P.total / (thick * 2)));
        return [...light, .75 * aura * (.5 + heat(x)) * Math.max(0, 1 - gone(x)) * end];
      }})));
    }
  });
  specks(s, {thick: fn(w)(HIT) * 2.2, power: burst, hold, way: road, TE, T1, last, how, pal1, pal2, layer, seed: 91 + seed, order: x => (1 - x) * .5});
  return {TE, end: t => road(t).at(grown(t)).slice(0, 2)};
}
/** なめらかに変わる乱数(0〜1) */
const wave = x => {
  const h = i => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); }, i = Math.floor(x); return mix(h(i), h(i + 1), smooth(x - i));
};

return { figure, sagPath, tautPath, coilPath, chain, rope };
};
