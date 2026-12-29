// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_陣」から作った。ここは直さない
export default (yobu) => {
const {THREE, ground, rng, clamp, seg, mix, smooth, easeOut, blast} = yobu("舞台");
const {PAL} = yobu("色");
const {PI, sin, cos, abs, min, max, hypot, atan2, exp, ceil, floor} = Math, TAU = PI * 2;
const at = (r, a) => [r * cos(a), r * sin(a)];
const place = (pts, x, y, k = 1, a = 0) => pts.map(([X, Y]) => [x + k * (X * cos(a) - Y * sin(a)), y + k * (X * sin(a) + Y * cos(a))]);
const flip = pts => pts.map(([x, y]) => [-x, y]).reverse();
const both = pts => [...pts, ...flip(pts)];                                   // 右半分(上から下)を渡すと、左右そろった形になる
const circle = (x, y, r, n = 72, a0 = 0, a1 = TAU, ry = r) => Array.from({length: n + 1}, (_, i) => {
  const a = a0 + (a1 - a0) * i / n;
  return [x + r * cos(a), y + ry * sin(a)];
});
/** 'M x y L x y C x1 y1 x2 y2 x y Q x1 y1 x y' を点の並びにする */
function path(d, n = 16) {
  const k = d.match(/[MLCQ]|-?\d*\.?\d+/g), out = []; let i = 0, c = 'L', p = [0, 0]; const num = () => Number(k[i++]);
  while (i < k.length) {
    if (/[A-Z]/.test(k[i])) c = k[i++];
    if (c === 'M' || c === 'L') { p = [num(), num()]; out.push(p); continue; }
    const q = [p]; for (let j = 0; j < (c === 'C' ? 3 : 2); j++) q.push([num(), num()]);
    for (let j = 1; j <= n; j++) { let r = q; while (r.length > 1) r = r.slice(1).map((b, m) => [mix(r[m][0], b[0], j / n), mix(r[m][1], b[1], j / n)]); out.push(r[0]); }
    p = q.at(-1);
  }
  return out;
}
/** 角を残したまま、点の間を細かくする */
const dense = (pts, step, close) => {
  const out = [], n = pts.length;
  for (let i = 0; i < n - (close ? 0 : 1); i++) {
    const a = pts[i], b = pts[(i + 1) % n], m = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let j = 0; j < m; j++) out.push([mix(a[0], b[0], j / m), mix(a[1], b[1], j / m)]);
  }
  if (!close) out.push(pts[n - 1]);
  return out;
};
/** 点を通る滑らかな曲線 */
const curve = (P, n = 14) => {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      out.push([f(0), f(1)]);
    }
  }
  out.push(P.at(-1));
  return out;
};
/** 長さで進む道。at(s) は、その場所、進む向き、左の向き */
function road(pts) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const T = pts.map((_, i) => {
    const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  });
  return {len: L.at(-1), at(s) {
    let i = 1;
    while (i < L.length - 1 && L[i] < s) i++;
    const f = (s - L[i - 1]) / (L[i] - L[i - 1] || 1), m = (P, k) => mix(P[i - 1][k], P[i][k], f), t = [m(T, 0), m(T, 1)];
    return {p: [m(pts, 0), m(pts, 1)], t, n: [-t[1], t[0]]};
  }};
}
/** 中心の線に太さを付けて、閉じた形にする。w(s) は半分の太さ */
const thick = (pts, w) => {
  const r = road(pts), n = pts.length * 2, l = [], q = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, {p, n: m} = r.at(s * r.len), h = typeof w === 'function' ? w(s) : w;
    l.push([p[0] + m[0] * h, p[1] + m[1] * h]);
    q.push([p[0] - m[0] * h, p[1] - m[1] * h]);
  }
  return [...q, ...l.reverse()];
};
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0);
const css = (...c) => `rgb(${c.map(v => Math.round(clamp(v) * 255)).join(' ')})`;
const ink = ({g = 0, s = 0, h = 0}) => css(g, s, h), side = (cover, n = [0, 0]) => css(cover, n[0] * .5 + .5, n[1] * .5 + .5);
class Pen {
  /** px: この絵が画面で占める幅の目安。線の太さはそこから決める(px で渡した太さが、だいたい画面の px になる)。reach: 絵が覆う半径。N: 下絵の1辺の px */
  constructor(px, reach = 1, N = 2048) {
    this.u = 2 / px; this.reach = reach; this.N = N;
    const sheet = bg => {
      const c = document.createElement('canvas');
      c.width = c.height = N;
      const g = c.getContext('2d', {willReadFrequently: true}), k = N / 2 / reach;
      g.fillStyle = bg;
      g.fillRect(0, 0, N, N);
      g.setTransform(k, 0, 0, -k, N / 2, N / 2);
      g.lineCap = g.lineJoin = 'round';
      return g;
    };
    [this.a, this.b, this.c] = ['#000', side(0), '#000'].map(sheet);
  }
  each(fn) { for (const g of [this.a, this.b, this.c]) fn(g); }
  trace(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }
  /** 平らな面。n は面の向き(光の当たり方が変わる)、ord は描かれる順 0〜1 */
  face(pts, {cover = 1, n = [0, 0], ord, ...c} = {}) {
    this.trace(this.a, pts); this.a.fillStyle = ink(c); this.a.fill();
    this.trace(this.b, pts); this.b.fillStyle = side(cover, n); this.b.fill();
    if (ord !== undefined) { this.trace(this.c, pts); this.c.fillStyle = css(ord, ord, ord); this.c.fill(); }
  }
  /** 強弱のある線。w: 太さ(px)か s=>px。key: まわりの黒い縁(px)。ord: [始まり, 終わり] で、線が走る順 */
  line(pts, w, {key = 1.1, cover = this.keyCover ?? .8, ord, n, close, bright, ...c} = {}) {
    const p = dense(pts, .014 * this.reach, close);
    if (close) p.push(p[0]);
    const m = p.length - 1, u = this.u, W_ = typeof w === 'function' ? w : () => w, {a, b, c: o} = this;
    const go = (g, f, st) => { for (let i = 0; i < m; i++) {
      const q = p[i], r = p[i + 1];
      g.beginPath();
      g.moveTo(...q);
      g.lineTo(...r);
      g.lineWidth = f(i / m) * u;
      g.strokeStyle = st(i / m, q, r);
      g.stroke();
    } };
    if (key) {
      go(a, s => W_(s) + key * 2, () => '#000');
      go(b, s => W_(s) + key * 2, (s, q, r) => { const l = hypot(r[0] - q[0], r[1] - q[1]) || 1; return side(cover, n ?? [(r[1] - q[1]) / l, -(r[0] - q[0]) / l]); });
    }
    if (ord) go(o, s => W_(s) + key * 2 + 3, s => { const v = mix(ord[0], ord[1], s); return css(v, v, v); });
    go(a, W_, bright ? s => { const k = bright(s); return ink({g: (c.g ?? 0) * k, s: (c.s ?? 0) * k, h: (c.h ?? 0) * k}); } : () => ink(c));
  }
  /** 紋章の部品: 黒い面、ふちに沿った面取り(光を受けて青緑に光る)、金のふち。ふちは下と右が太い */
  solid(pts, {bevel = .05, edge = 2.4, ord = [0, 1], fill = {}, tone = {}, g = 1, s = 0, h = 0, cover = 1, key = 1.4} = {}) {
    let p = dense(pts, .014 * this.reach, true);
    if (area(p) < 0) p = p.reverse();
    const m = p.length, out = p.map((_, i) => {
      const a = p[(i + m - 1) % m], b = p[(i + 1) % m], l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    });
    this.face(p, {cover, ord: mix(ord[0], ord[1], .8), ...fill});
    if (bevel) for (const G of [this.a, this.b]) {
      G.save();
      this.trace(G, p);
      G.clip();
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % m, a = p[i], b = p[j], x = b[0] - a[0], y = b[1] - a[1], l = hypot(x, y) || 1, n = [y / l, -x / l];
        const e = .003 * this.reach, ex = x / l * e, ey = y / l * e;                // 隣の面とのすき間が見えないよう、わずかに伸ばす
        this.trace(G, [
          [a[0] - ex, a[1] - ey], [b[0] + ex, b[1] + ey],
          [b[0] - out[j][0] * bevel, b[1] - out[j][1] * bevel], [a[0] - out[i][0] * bevel, a[1] - out[i][1] * bevel],
        ]);
        G.fillStyle = G === this.a ? ink(tone) : side(cover, [n[0] * .95, n[1] * .95]);
        G.fill();
      }
      G.restore();
    }
    if (edge) this.line(p, t => {
      const n = out[min(m - 1, floor(t * m))];
      return edge * (.62 + .62 * clamp(.5 + .5 * (n[0] * .6 - n[1] * .8)));
    }, {g, s, h, ord, close: true, key, cover});
  }
  /** 菱形の宝石。l と w は半分の長さと幅、a は長い方の向き */
  gem(x, y, l, w, a = PI / 2, {ord = 1, warm = false} = {}) {
    const K = k => place([[l * k, 0], [0, w * k], [-l * k, 0], [0, -w * k]], x, y, 1, a), o = {ord}; this.face(K(1.5), {...o, cover: 1});
    this.line(K(1.28), 1.5, {g: 1, close: true, key: 0}); const q = K(.98), c = [x, y];
    [[0, 1, .95, .9], [1, 2, .55, .1], [2, 3, .4, 0], [3, 0, .9, .35]].forEach(([i, j, s, h]) => this.face([q[i], q[j], c], {...o, cover: 1, [warm ? 'g' : 's']: s, h, n: [0, 0]}));
  }
  /** 縄。道に沿って、よりの1本ずつを描く。hw: 半分の太さ */
  rope(pts, hw, {pitch = 1.5, slant = 1.9, g = .8, s = 0, ord, base = true} = {}) {
    const R = road(pts), n = max(4, Math.round(R.len / (hw * pitch))), d = R.len / n, P = (q, u) => {
      const {p, n: m} = R.at(clamp(q, 0, R.len));
      return [p[0] + m[0] * u * hw, p[1] + m[1] * u * hw];
    };
    if (base) this.face(thick(pts, hw * 1.12), {cover: 1});
    for (let i = -2; i <= n + 1; i++) {
      const along = (k, u) => (i + k + slant * Math.asin(clamp(u, -1, 1)) / PI) * d;
      const edge = k => [-1, -.93, -.78, -.5, 0, .5, .78, .93, 1].map(u => P(along(k, u), u));
      const cap = (u, k0, k1) => [.2, .4, .6, .8].map(q => { const k = mix(k0, k1, q); return P(along(k, u), u * (1 + .16 * sin(PI * k))); });
      const {t} = R.at(clamp((i + .5) * d, 0, R.len)), al = atan2(2 * hw, slant * d * .8);
      const dir = [t[0] * cos(al) - t[1] * sin(al), t[0] * sin(al) + t[1] * cos(al)], nn = [dir[1], -dir[0]];
      const o = Array.isArray(ord) ? mix(ord[0], ord[1], clamp(i / n)) : ord;
      for (const [k0, k1, v, f] of [[.06, .30, .50, -.9], [.30, .62, 1, -.2], [.62, .95, .34, .9]]) {
        const strand = [...edge(k0), ...cap(1, k0, k1), ...edge(k1).reverse(), ...cap(-1, k0, k1).reverse()];
        this.face(strand, {g: g * v, s: s * v, n: [nn[0] * f, nn[1] * f], ord: o});
      }
    }
  }
  /** 稲妻。p0 から p1 へ、角の立った段で折れながら細る */
  bolt(p0, p1, {n = 3, w = .16, slant = .2, turn = 1, both, ...o} = {}) { this.solid(boltShape(p0, p1, n, w, slant, turn, both), {bevel: w * .3, ...o}); }
  /** 一部だけに描く。shape の中に、dx だけずらして描く */
  within(shape, dx, fn) { this.each(g => { g.save(); this.trace(g, shape); g.clip(); g.translate(dx, 0); }); fn(); this.each(g => g.restore()); }
  /** 四つ角の光の星。r は長い角、k は短い角の割合 */
  star(x, y, r, {k = .3, a = 0, ord = [0, 1], thin = .11, edge = 1.8} = {}) {
    const P = [];
    for (let i = 0; i < 8; i++) {
      const A = PI / 2 + a + i * PI / 4, R = i % 2 ? r * k : r, B = A + PI / 8;
      P.push([x + R * cos(A), y + R * sin(A)]);
      P.push([x + r * thin * 1.25 * cos(B), y + r * thin * 1.25 * sin(B)]);
    }
    this.solid(P, {bevel: 0, edge, ord});
    for (let i = 0; i < 8; i += 2) {
      const A = PI / 2 + a + i * PI / 4, tip = [x + r * .93 * cos(A), y + r * .93 * sin(A)];
      for (const f of [-1, 1]) {
        const B = A + f * PI / 4, m = [x + r * thin * 1.15 * cos(B), y + r * thin * 1.15 * sin(B)];
        this.face([tip, m, [x, y]], {n: [cos(A + f * 1.3), sin(A + f * 1.3)], s: f > 0 ? .5 : .12, h: f > 0 ? .5 : 0, cover: 1});
      }
    }
    this.face(place([[r * .11, 0], [0, r * .11], [-r * .11, 0], [0, -r * .11]], x, y), {h: 1, s: 1});
  }
}
/** 稲妻の輪郭。both を真にすると、両端が尖って中ほどが太い */
function boltShape(p0, p1, n, w, slant, turn, both) {
  const L = hypot(p1[0] - p0[0], p1[1] - p0[1]), d = [(p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L], m = [-d[1] * turn, d[0] * turn], ov = L / n * .10, R = [], Q = [];
  const P = (x, y) => [p0[0] + d[0] * y + m[0] * x, p0[1] + d[1] * y + m[1] * x], half = j => (both ? j === 0 || j === n ? 0 : w : w * (1 - .6 * j / n)) / 2;
  for (let k = 0; k < n; k++) {
    const y0 = L * k / n, y1 = L * (k + 1) / n, h0 = half(k), h1 = half(k + 1), last = k === n - 1;
    R.push(P(slant / 2 + h0, k ? y0 - ov : y0)); R.push(last ? P(-slant / 2, y1) : P(-slant / 2 + h1, y1 - ov));
    if (k || h0) Q.push(P(slant / 2 - h0, k ? y0 + ov : y0)); if (!last) Q.push(P(-slant / 2 - h1, y1 + ov));
  }
  return [...R, ...Q.reverse()];
}
/** 巻き波1つの形。横 0〜1、高さ 0〜1 */
const CREST = path('M 0 0 C .30 .04 .40 .50 .58 .82 C .70 1.02 .94 1.04 1.04 .80 C 1.10 .62 1.02 .48 .90 .47 C .97 .56 .97 .68 .87 .72 C .74 .76 .68 .58 .71 .40 C .74 .20 .86 .05 1.02 0', 10);
const WORDS = 'VĖTRA AUDRA JŪRA ŽAIBAS GRIAUSTINIS POTVYNIS BANGOS INKARAS ŠVYTURYS'.split(' ');   // 風 嵐 海 稲妻 雷鳴 満潮 波 錨 灯台(リトアニア語)
/** 筆が heads 本、同じ角ずつ走って輪を描く順。lag はずれ */
const sweep = (P, heads, a0) => {
  const g = P.c.createConicGradient(a0, 0, 0);
  for (let i = 0; i < heads; i++) { g.addColorStop(i / heads, '#000'); g.addColorStop((i + 1) / heads - 1e-4, '#fff'); }
  P.c.fillStyle = g;
  P.c.fillRect(-P.reach, -P.reach, P.reach * 2, P.reach * 2);
};
/** 輪の線。太さは角で変わる。w(角)=>px */
function ring(P, r, w, {key = 1, cover = .8, out = 1, ...c} = {}) {
  const f = typeof w === 'function' ? w : () => w, n = 360, edge = (k, e) => Array.from({length: n + 1}, (_, i) => {
    const a = i / n * TAU;
    return at(r + k * (f(a) / 2 + e) * P.u, a);
  });
  const fill = (g, st, e) => {
    g.beginPath();
    edge(1, e).forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p));
    edge(-1, e).reverse().forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p));
    g.fillStyle = st;
    g.fill('evenodd');
  };
  const nn = P.b.createConicGradient(0, 0, 0); for (let i = 0; i <= 48; i++) nn.addColorStop(i / 48, side(cover, at(out * .95, i / 48 * TAU)));
  if (key) { fill(P.a, '#000', key); fill(P.b, nn, key); } fill(P.a, ink(c), 0);
}
/** 帯状の面 */
const band = (P, r0, r1, o) => { for (const [g, st] of [[P.a, ink(o)], [P.b, side(o.cover ?? 1, o.n)]]) {
  g.beginPath();
  g.arc(0, 0, r1, 0, TAU);
  g.arc(0, 0, r0, TAU, 0, true);
  g.fillStyle = st;
  g.fill();
} };
/** 輪に沿った文字1つ(頭が外を向く) */
function glyph(P, ch, r, a, size, font, c) {
  const g = P.a, k = 2 * P.reach / P.N;
  g.save();
  g.transform(sin(a), -cos(a), -cos(a), -sin(a), ...at(r, a));
  g.scale(k, k);
  g.font = `${size / k}px "${font}"`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = ink(c);
  g.fillText(ch, 0, 0);
  g.restore();
}
const ART = {
  舵輪: {R: 1, draw(P, d) {
    const R = .836, hw = [.027, .0215, .0205][d];
    for (let i = 0; i < 24; i++) {
      const a = (i + .5) / 24 * TAU, k = i % 3 === 1 ? 1 : .5, w = .011 * (k * .5 + .6);
      P.solid(place([[0, w], [.050 * k + .012, 0], [0, -w], [-.012, 0]], ...at(.882, a), 1, a), {bevel: w * .8, edge: 1.1});
    }
    P.rope(circle(0, 0, R, 240), hw, {pitch: [1.9, 1.6, 1.45][d]});
    ring(P, R + hw + .013, a => 1.3 + 1.6 * (.5 + .5 * cos(8 * a)) ** 2, {g: 1});
    ring(P, R - hw - .011, a => 1.1 + 1.3 * (.5 + .5 * cos(8 * a)) ** 2, {g: .95, out: -1});
    ring(P, R - hw - .040, .9, {s: .85, key: .4, out: -1});
    const beads = [48, 96, 144][d];
    for (let i = 0; i < beads; i++) {
      const a = (i + .5) / beads * TAU, c = at(R - hw - .0255, a), w = i % 2 ? 1.1 : 1.9;
      P.face(circle(...c, (w + .9) * P.u, 10), {cover: .9});
      P.face(circle(...c, w * P.u, 10), {g: i % 2 ? .6 : 1, h: i % 2 ? 0 : .2, cover: 1, n: at(.5, a)});
    }
    const GRIP = [
      [.872, 0], [.873, .023], [.884, .024], [.890, .011], [.900, .012], [.918, .020], [.938, .0235],
      [.957, .019], [.968, .010], [.975, .014], [.984, .013], [.990, .007], [.994, 0],
    ];
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8, T = pts => place(pts, 0, 0, 1, a);
      const mir = p => T([...p, ...p.slice(1, -1).reverse().map(([x, y]) => [x, -y])]);
      P.solid(mir(GRIP), {bevel: .012, edge: 1.5});
      P.line(T([[.900, 0], [.962, 0]]), q => .4 + 1.6 * sin(PI * q), {g: 1, h: .5, key: 0});
      P.solid(mir(path('M .878 0 Q .852 .034 .841 .082 Q .820 .040 .792 0', 10)), {bevel: .013, edge: 1.6});
      P.gem(...at(.836, a), .034, .019, a);
    }
    sweep(P, 3, .5);
  }},
  文字: {R: .79, draw(P, d) {
    band(P, .698, .772, {cover: .66}); const f = 'Luminari', size = .064, R = .717, g = P.a, words = d ? WORDS : WORDS.slice(0, 6);
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.font = `100px "${f}"`;
    const wide = Object.fromEntries([...new Set(words.join(''))].map(c => [c, g.measureText(c).width / 100 * size]));
    g.restore();
    const circ = TAU * R, gap = size * .95, total = [...words.join('')].reduce((a, c) => a + wide[c], 0);
    const rep = max(1, Math.round(circ / (total * 1.12 + words.length * size * .9)));      // 1周に、言葉の列を何回くり返すか
    const list = Array.from({length: rep}, () => words).flat();
    const track = (circ - total * rep - gap * list.length) / list.join('').length;         // 余りを、字の間に等しく配る
    let p = 0;
    for (const w of list) {
      for (const ch of w) {
        const k = wide[ch] + track;
        glyph(P, ch, R, 2 - (p + k / 2) / R, size, f, {s: 1, h: .28});
        p += k;
      }
      P.gem(...at(.736, 2 - (p + gap / 2) / R), .018, .010, 2 - (p + gap / 2) / R, {warm: true});
      p += gap;
    }
    ring(P, .774, a => 1 + 1.1 * (.5 + .5 * cos(3 * a)), {s: .95}); ring(P, .696, a => 1 + 1.1 * (.5 + .5 * cos(3 * a + 2)), {s: .95, out: -1});
    sweep(P, 3, 1.4);
  }},
  海図: {R: .70, draw(P, d) {
    const parts = d ? 72 : 36, nodes = Array.from({length: 16}, (_, i) => at(.570, i * TAU / 16));
    for (const k of [5, 7]) for (let i = 0; i < 16; i++) P.line([nodes[i], nodes[(i + k) % 16]], .75, {s: k === 5 ? .38 : .26, key: 0});
    ring(P, .570, 1, {s: .65, key: .3});
    for (let i = 0; i < parts; i += 2) {
      const a0 = i / parts * TAU, a1 = (i + 1) / parts * TAU;
      P.face([...circle(0, 0, .685, 4, a0, a1), ...circle(0, 0, .669, 4, a1, a0)], {g: .85, cover: .9, n: at(.7, (a0 + a1) / 2)});
    }
    ring(P, .687, 1.1, {g: .9}); ring(P, .667, 1.1, {g: .9, out: -1});
    for (let i = 0; i < 360; i += d === 2 ? 1 : d ? 2.5 : 5) {
      const a = i / 180 * PI, l = i % 30 === 0 ? .038 : i % 10 === 0 ? .026 : i % 5 === 0 ? .017 : .009;
      P.line([at(.663, a), at(.663 - l, a)], i % 10 === 0 ? 1.4 : .8, {g: i % 10 === 0 ? 1 : .7, key: .3, cover: .4});
      if (i % 30 === 0) P.face(circle(...at(.616, a), .0045, 12), {g: 1, h: .4});
    }
    ['R', 'Š', 'V', 'P'].forEach((c, i) => glyph(P, c, .580, i * PI / 2, .060, 'Luminari', {g: 1, h: .3}));
    if (d) for (let i = 1; i < 12; i++) if (i % 3) {
      [...String(i * 30).padStart(3, '0')].forEach((c, j) => glyph(P, c, .584, PI / 2 - i * PI / 6 - (j - 1) * .031, .031, 'Copperplate', {g: .85}));
    }
    const sky = [
      [[-.40, .28], [-.33, .34], [-.27, .31], [-.20, .36], [-.12, .35], [-.11, .43], [-.21, .45], [-.20, .36]],
      [[.20, -.42], [.27, -.36], [.32, -.43], [.39, -.36], [.44, -.40]],
      [[.34, .32], [.39, .25], [.45, .20]],
      [[-.44, -.28], [-.38, -.34], [-.32, -.40]],
    ];
    if (d) for (const c of sky) {
      P.line(c, .7, {g: .55, key: 0});
      c.forEach(([x, y], i) => {
        const r = i % 3 ? .008 : .013;
        P.face([0, 1, 2, 3, 4, 5, 6, 7].map(j => at(j % 2 ? r * .55 : r * 1.9, j * PI / 4)).map(q => [q[0] + x, q[1] + y]), {g: 1, h: .7});
      });
    }
    sweep(P, 2, .3);
  }},
  潮: {R: .49, draw(P, d) {
    const n = [12, 18, 24][d];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, h = .050 + .055 * (.5 + .5 * cos(2 * a)), bend = pts => pts.map(([x, y]) => at(.368 + y * h, a - (x - .5) * TAU / n * 1.12));
      P.solid(bend(CREST), {bevel: .010, edge: 1.3, g: .15, s: .95, tone: {s: .10}});
      if (d) for (const [x, y] of [[1.16, .92], [1.2, .72]]) P.face(circle(...bend([[x, y]])[0], .0035, 8), {s: .9, h: .5});
    }
    ring(P, .368, 1.5, {s: .9}); sweep(P, 2, 2.2);
  }},
  羅針: {R: .76, draw(P, d) {
    const blade = (a, r0, rs, r1, w, big) => {
      const T = pts => place(pts, 0, 0, 1, a);
      const rim = path(`M ${r0} 0 Q ${mix(r0, rs, .8)} ${w * .30} ${rs} ${w} Q ${mix(rs, r1, .30)} ${w * .30} ${r1} 0`, 12);
      const half = f => rim.map(([x, y]) => [x, y * f]);
      const o = big === 2 ? 0 : big ? .12 : .24, run = [o, o + .55];
      P.face(T([...half(1), ...half(-1).reverse()]), {});
      const grad = P.c.createLinearGradient(...at(r0, a), ...at(r1, a));
      grad.addColorStop(0, css(o, o, o));
      grad.addColorStop(1, css(o + .6, o + .6, o + .6));
      P.trace(P.c, T([...half(1.6), ...half(-1.6).reverse()]));
      P.c.fillStyle = grad;
      P.c.fill();
      for (const f of [1, -1]) P.face(T([...half(f), [rs, 0]]), {n: at(.95, a + f * 1.25), cover: 1, s: .04});
      for (const f of [1, -1]) P.face(T([[mix(r0, rs, .35), 0], [rs, w * .34 * f], [mix(rs, r1, .72), 0]]), {n: at(.95, a + f * 1.2), g: big ? .8 : .45});
      for (const f of [1, -1]) P.line(T(half(f)), 1.5 + (big > 1 ? .5 : 0), {g: big ? 1 : .1, s: big ? 0 : .9, ord: run});
      P.line(T([[mix(r0, rs, .4), 0], [r1 - .01, 0]]), s => .5 + 1.1 * (1 - s), {g: .7, h: .5, key: 0});
      if (big) P.gem(...at(rs, a), big > 1 ? .034 : .026, big > 1 ? .017 : .013, a, {ord: o + .5, warm: big === 1});
    };
    const order = P.c.createRadialGradient(0, 0, .28, 0, 0, .76);
    order.addColorStop(0, css(.12, .12, .12));
    order.addColorStop(1, css(.80, .80, .80));
    P.c.fillStyle = order;
    P.c.fillRect(-1, -1, 2, 2);
    for (let i = 0; i < 8; i++) { const a = PI / 8 + i * PI / 4; blade(a, .30, .42, .545, .026, 0); }
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4, arc = Array.from({length: 25}, (_, j) => { const s = j / 24, r = .565 - .055 * sin(PI * s); return at(r, a + .10 + (PI / 4 - .20) * s); });
      P.line(arc, taper(d ? 3.4 : 2.4), {g: 1, ord: [.5, .8], n: at(.8, a + PI / 8)});
      P.line(arc.map(([x, y]) => [x * 1.030, y * 1.030]), taper(1.5), {s: .95, key: .4, ord: [.55, .85]});
      P.gem(...at(.553, a + PI / 8), .016, .010, a + PI / 8, {ord: .85});
    }
    for (let i = 0; i < 4; i++) blade(PI / 4 + i * PI / 2, .28, .455, .650, .034, 1);
    for (let i = 0; i < 4; i++) blade(i * PI / 2, .28, .470, .752, .042, 2);
  }},
};
const O = (a, b) => [a, b], INSIDE = circle(0, 0, .892, 120);
/** 丸の集まりの外側の線(雲の形) */
const cloud = (C, cx, cy, n = 160) => Array.from({length: n}, (_, i) => {
  const a = i / n * TAU, dx = cos(a), dy = sin(a);
  let best = .05;
  for (const [x, y, r] of C) {
    const u = (x - cx) * dx + (y - cy) * dy, d2 = (x - cx) ** 2 + (y - cy) ** 2 - u * u;
    if (d2 < r * r) best = max(best, u + Math.sqrt(r * r - d2));
  }
  return [cx + dx * best, cy + dy * best];
});
/** 両端が細る波の線 */
const swell = (x0, x1, y, amp, k, ph = 0) => Array.from({length: 41}, (_, i) => { const u = i / 40; return [mix(x0, x1, u), y + amp * sin(u * k * TAU + ph)]; });
const taper = w => s => .3 + w * sin(PI * s) ** .8;
/** 輪の形の部品(指輪のような丸みを持つ) */
function hoop(P, x, y, r, w, {edge = 2, ord = O(.3, .7), g = 1, s = 0} = {}) {
  const c = (R, a0 = 0) => circle(x, y, R, 72, a0, a0 + TAU);
  for (let i = 0; i < 36; i++) {
    const a0 = i / 36 * TAU, a1 = (i + 1.15) / 36 * TAU, am = (a0 + a1) / 2;
    for (const [q0, q1, f] of [[r, r + w, 1], [r - w, r, -1]]) {
      P.face([...circle(x, y, q1, 3, a0, a1), ...circle(x, y, q0, 3, a1, a0)], {n: [cos(am) * f * .95, sin(am) * f * .95], cover: 1, ord: ord[1]});
    }
  }
  P.line(c(r + w), edge, {g, s, ord}); P.line(c(r - w), edge * .7, {g, s, ord});
}
/** 尖った先から開く、放電の火(セントエルモの火) */
function corona(P, x, y, h, ord) {
  P.face(circle(x, y + h * .06, h * .30, 24), {s: .35, cover: 1, ord: ord[0]});
  [[-1.15, .56], [-.62, .82], [0, 1.08], [.62, .82], [1.15, .56]].forEach(([a, l]) => {
    const e = [x - sin(a) * h * l * .92, y + cos(a) * h * l];
    P.line(curve([[x, y], [x - sin(a * .7) * h * l * .5, y + cos(a * .7) * h * l * .55], e], 8), q => 3.4 * (1 - q) ** .8 + .5, {s: 1, h: .75, ord, key: .9});
  });
  P.gem(x, y + h * .04, h * .24, h * .17, PI / 2, {ord: ord[1]});
}
const DROP = both(path('M 0 .5 C .05 .3 .20 .14 .20 -.02 C .20 -.14 .10 -.20 0 -.20'));   // 雫の形
/** 太さを表で決める。[[割合, 太さ], ...] の間を滑らかにつなぐ */
const table = T => q => {
  let i = 1;
  while (i < T.length - 1 && T[i][0] < q) i++;
  const [a, x] = T[i - 1], [b, y] = T[i];
  return mix(x, y, smooth(clamp((q - a) / (b - a))));
};
const EMBLEM = {
  綱(P) {
    const COIL = [
      [.17, .60], [.44, .60], [.67, .34], [.72, -.04], [.58, -.44], [.26, -.70],
      [-.14, -.74], [-.52, -.54], [-.72, -.16], [-.66, .28], [-.42, .60], [-.10, .74],
    ];
    P.rope(curve(COIL, 16), .058, {ord: O(.12, .6), pitch: 1.5});
    P.rope(curve([[.17, .60], [.40, .44], [.52, .18], [.52, -.14], [.36, -.44], [.04, -.56], [-.30, -.46], [-.50, -.18]], 16), .046, {ord: O(.2, .65), pitch: 1.5, g: .62});
    const hook = curve([[.17, .56], [.17, .20], [.16, -.06], [.06, -.27], [-.10, -.33], [-.26, -.24], [-.32, -.06], [-.32, .08]], 12);
    P.solid(thick(hook, q => .066 - .016 * q), {bevel: .034, edge: 2.6, ord: O(.4, .85)});
    P.solid([[-.32, .46], [-.21, .10], [-.10, -.02], [-.27, .06], [-.32, .03], [-.37, .06], [-.54, -.02], [-.43, .10]], {bevel: .045, edge: 2.6, ord: O(.6, 1)});
    hoop(P, .17, .63, .085, .034, {ord: O(.4, .6)});
    for (const y of [.36, .27, .18]) P.rope([[.075, y - .03], [.265, y + .03]], .036, {ord: .8, pitch: 1.4});
    P.gem(-.32, .17, .062, .026, PI / 2, {ord: 1});
  },
  玉座(P) {
    const top = x => -.30 + .10 * x * x;                                            // 冠の輪の、上の縁の高さ
    const crest = (x, w, h, f) => CREST.map(([X, Y]) => [f * (x + X * w), top(x + X * w) - .02 + Y * h]);
    const vein = (d, x, w, h, f) => path(d).map(([X, Y]) => [f * (x + X * w), top(x) - .02 + Y * h]);
    for (const f of [1, -1]) for (const [x, w, h, o] of [[.36, .40, .47, .35], [.05, .47, .74, .42]]) {
      const c = crest(x, w, h, f);
      P.solid(f > 0 ? c : c.reverse(), {bevel: .036, edge: 2.5, ord: O(o, o + .4)});
      P.line(vein('M .22 .06 C .42 .16 .50 .54 .64 .80', x, w, h, f), taper(1.7), {s: .95, key: 0, ord: O(.6, .9)});
      P.line(vein('M .44 .06 C .54 .16 .56 .32 .62 .52', x, w, h, f), taper(1.3), {s: .85, key: 0, ord: O(.65, .95)});
      for (const [X, Y, r] of [[1.16, .96, .016], [1.24, .74, .011]]) P.face(circle(f * (x + X * w), top(x) + Y * h, r, 12), {s: 1, h: .5, ord: .9});
    }
    P.solid(both(path('M 0 .46 C .03 .22 .08 .02 .15 -.28')), {bevel: .05, edge: 2.6, ord: O(.45, .85)});
    P.solid(place(DROP, 0, .63, .36), {bevel: .026, edge: 2, ord: O(.7, 1)});
    P.gem(0, -.04, .12, .044, PI / 2, {ord: .95});
    const bandTop = Array.from({length: 25}, (_, i) => { const x = -.70 + 1.40 * i / 24; return [x, top(x)]; });
    P.solid([...bandTop, ...bandTop.slice().reverse().map(([x, y]) => [x * .93, y - .17])], {bevel: .034, edge: 2.8, ord: O(.2, .6)});
    for (const x of [-.54, -.27, 0, .27, .54]) P.gem(x, top(x) - .085, x ? .044 : .06, x ? .036 : .05, PI / 2, {ord: .7, warm: !!x});
    [[.62, -.575, 2.6], [.48, -.67, 2.0], [.28, -.76, 1.6]].forEach(([x, y, w], i) => P.line(swell(-x, x, y, .018, 3 - i * .5, i), taper(w), {s: 1, h: .15, ord: O(.1, .5)}));
  },
  雫(P) {
    [[.24, .075, 3.2], [.50, .155, 2.8], [.80, .245, 2.4]].forEach(([a, b, w], i) => {
      P.line(circle(0, -.44, a, 72, PI / 2, PI / 2 + TAU, b), q => .5 + w * sin(PI * q) ** 1.5, {s: 1, h: .2, ord: O(.15 + i * .12, .55 + i * .15)});
    });
    for (const f of [1, -1]) {
      P.solid(place(both(path('M 0 .5 C .05 .3 .20 .14 .20 -.02 C .20 -.14 .10 -.20 0 -.20')), f * .40, -.12, .30, -f * .75), {bevel: .02, edge: 1.7, ord: O(.6, .9)});
      P.solid(place(both(path('M 0 .5 C .05 .3 .20 .14 .20 -.02 C .20 -.14 .10 -.20 0 -.20')), f * .60, -.24, .19, -f * 1.0), {bevel: .014, edge: 1.4, ord: O(.7, .95)});
    }
    P.solid(both(path('M 0 .84 C .07 .56 .34 .36 .34 .08 C .34 -.13 .18 -.27 0 -.27')), {bevel: .085, edge: 3, ord: O(.35, .9)});
    P.face(path('M -.20 .06 C -.21 .20 -.12 .33 -.05 .44 C -.07 .30 -.12 .18 -.115 .05 C -.11 -.05 -.05 -.12 .02 -.16 C -.10 -.17 -.19 -.08 -.20 .06'), {s: 1, h: .55, ord: .95});
    P.gem(.03, .10, .10, .052, PI / 2, {ord: 1});
  },
  渦(P, d) {
    const arm = (a0, r0, k, T, n = 60) => Array.from({length: n + 1}, (_, i) => { const f = T * i / n; return at(r0 * exp(-k * f), a0 + f); });
    for (let i = 0; i < 3; i++) for (const [o, w, r] of [[.62, 1.8, .84], [.95, 1.2, .82]]) {
      P.line(arm(i * TAU / 3 + o, r, .30, 6.2), q => .3 + w * (1 - q) * min(1, q * 9), {s: .9, key: 0, ord: O(.1, .7)});
    }
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3;
      P.solid(thick(arm(a, .86, .30, 6.6), q => .135 * min(1, (q * 5) ** .8) * (1 - q) ** 1.25 + .004), {bevel: .05, edge: 2.4, ord: O(.2, .95)});
      if (d) for (const [f, k] of [[.10, 1], [.34, .8], [.62, .6]]) P.face(circle(...at(.90 * exp(-.30 * f) , a + f - .10), .014 * k, 10), {s: 1, h: .7, ord: .5});
    }
    P.face(circle(0, 0, .13, 40), {cover: 1, ord: .9}); P.gem(0, 0, .13, .085, PI / 2, {ord: 1});
  },
  鏡(P) {
    for (const f of [0, PI]) {
      P.solid(thick(circle(0, 0, .76, 40, f - .82, f + .82), q => .045 * sin(PI * q) ** .7 + .003), {bevel: .024, edge: 2, ord: O(.1, .6)});
      P.gem(...at(.76, f), .07, .034, PI / 2, {ord: .7});
    }
    const B = boltShape([.05, .90], [0, .04], 3, .27, .28, 1, true), low = B.map(([x, y]) => [x * 1.04, -y]).reverse();
    P.solid(B, {bevel: .08, edge: 2.8, ord: O(.3, .85)});
    const BANDS = [[-.03, -.14, .0], [-.165, -.27, .022], [-.30, -.41, -.020], [-.445, -.57, .024], [-.61, -.74, -.022], [-.785, -.90, .014]];
    for (const [y0, y1, dx] of BANDS) {
      P.within([[-.6, y0], [.6, y0], [.6, y1], [-.6, y1]], dx, () => P.solid(low, {bevel: .08, edge: 2.3, g: 0, s: 1, ord: O(.4, .9)}));
    }
    const WATER = [[.60, 0, 4.4, 1], [.44, -.075, 1.7, .4], [.36, .075, 1.3, .3], [.30, -.155, 1.2, .2], [.26, -.286, 1.1, .1], [.24, -.43, 1.1, .1]];
    for (const [x, y, w, h] of WATER) P.line([[-x, y], [0, y + .004], [x, y]], taper(w), {s: 1, h, key: y ? 0 : 1, ord: O(.05, .4)});
  },
  閃(P) {
    const F = [-.40, -.44];
    [[1.72, .72, .34, .125], [1.16, .90, .44, .155], [.60, .90, .44, .155], [.04, .74, .34, .125]].forEach(([a, r, l, w], i) => {
      const T = pts => place(pts, ...F, 1, a), o = O(.35 + i * .13, .55 + i * .13);
      for (const [y, k] of [[0, 1], [w * .55, .6], [-w * .55, .6]]) {
        const from = r - l - .05;
        P.line(T([[from + abs(y) * 1.5, y], [from - .20 * k, y * .5]]), q => 2.6 * k * (1 - q) + .3, {s: 1, h: .2, key: 0, ord: O(.3 + i * .13, .5 + i * .13)});
      }
      P.solid(T([[r + l, 0], [r + l * .10, w], [r - l, 0], [r + l * .10, -w]]), {bevel: .055, edge: 2.8, ord: o});
      P.face(T([[r + l * .72, 0], [r + l * .08, w * .52], [r - l * .60, 0]]), {s: .95, h: .55, ord: o[1]});
      P.face(T([[r + l * .72, 0], [r + l * .08, -w * .52], [r - l * .60, 0]]), {s: .42, ord: o[1]});
    });
    P.star(...F, .36, {k: .55, edge: 2.4, thin: .14, ord: O(.1, .35)});
  },
  雷鳴(P) {
    const a = -PI / 4, T = pts => place(pts, 0, 0, 1, a), [tail, neck] = T([[-.86, 0], [.30, 0]]);
    for (const f of [1, -1]) [[.47, .66, 5.0], [.64, .58, 4.0], [.79, .44, 2.8]].forEach(([r, w, q], i) => {
      P.line(circle(0, 0, r, 30, a + f * PI / 2 - w, a + f * PI / 2 + w), taper(q), {s: 1, h: .15, ord: O(.4 + i * .15, .7 + i * .15)});
    });
    P.bolt(tail, neck, {n: 3, w: .25, slant: .26, both: true, bevel: .065, edge: 2.8, ord: O(.1, .5)});
    P.solid(T([[.88, 0], [.46, .15], [.06, .40], [.20, .11], [.12, 0], [.20, -.11], [.06, -.40], [.46, -.15]]), {bevel: .070, edge: 3, ord: O(.4, .85)});
    P.gem(...T([[.42, 0]])[0], .135, .062, a, {ord: .95});
  },
  黒雲(P, d) {
    const RAIN = [[-.52, -.06, .40], [-.34, -.16, .34], [.34, -.14, .36], [.54, -.04, .42], [-.18, -.30, .22], [.20, -.34, .24]];
    for (const [x, y, l] of RAIN) P.line([[x, y], [x - l * .30, y - l]], q => .5 + 2 * q, {s: .95, h: .1, ord: O(.7, 1)});
    P.solid(boltShape([.07, .22], [-.02, -.86], 3, .30, .26, 1), {bevel: .075, edge: 2.8, ord: O(.55, .95)});
    const C = [[-.56, .16, .22], [-.32, .38, .28], [.04, .50, .33], [.38, .34, .27], [.60, .14, .20], [-.20, .14, .24], [.18, .12, .24]];
    const c = cloud(C, 0, .22).map(([x, y]) => [x, max(y, .015 + .025 * cos(x * 22))]);
    P.solid(c, {bevel: .055, edge: 3, ord: O(.1, .6)});
    for (const [x, y, r, a] of [[-.30, .30, .15, 2.6], [.05, .36, .19, 2.4], [.38, .24, .14, 2.2], [-.55, .12, .10, 2.6]]) P.line(Array.from({length: 30}, (_, i) => {
      const q = i / 29;
      return [x + r * (1 - q * .72) * cos(a - q * 5.2), y + r * (1 - q * .72) * sin(a - q * 5.2)];
    }), q => 2.2 * (1 - q) + .5, {s: .9, key: 0, ord: O(.4, .7)});
  },
  嵐芯(P) {
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .62, sp = (r0, r1, a0, a1) => Array.from({length: 40}, (_, j) => at(mix(r0, r1, (j / 39) ** .8), a + mix(a0, a1, j / 39)));
      P.line(sp(.86, .70, 0, 1.8), q => .4 + 2.4 * sin(PI * q), {s: .95, ord: O(.1, .5)}); P.line(sp(.58, .30, 1.0, 3.2), taper(1.9), {s: .9, key: 0, ord: O(.4, .8)});
      P.solid(thick(sp(.80, .40, .35, 2.75), q => .092 * min(1, (q * 4) ** .7) * (1 - q) ** .7 + .003), {bevel: .044, edge: 2.4, ord: O(.2, .75)}); }
    P.bolt([.12, .02], [.66, .24], {n: 2, w: .11, slant: .13, bevel: .024, edge: 1.7, ord: O(.7, .95)});
    P.bolt([-.12, -.12], [-.66, -.30], {n: 2, w: .11, slant: .13, bevel: .024, edge: 1.7, ord: O(.7, .95)});
    P.solid(both(path('M 0 .24 L .040 .24 L .034 -.80 L 0 -.90')), {bevel: .030, edge: 2.4, ord: O(.3, .6)});
    for (const y of [-.50, -.58, -.66]) P.line([[-.036, y - .012], [.036, y + .012]], 2, {g: 1, key: .8, ord: O(.5, .6)});
    for (const f of [1, -1]) {
      const w = path('M .02 .16 C .16 .10 .30 .20 .33 .42 C .24 .32 .16 .29 .03 .30').map(([x, y]) => [x * f, y]);
      P.solid(f > 0 ? w : w.reverse(), {bevel: .030, edge: 2.2, ord: O(.5, .75)});
    }
    P.solid(both(path('M 0 .92 C .05 .76 .150 .60 .130 .42 C .118 .34 .066 .30 .052 .24 L 0 .22')), {bevel: .060, edge: 2.8, ord: O(.45, .8)});
    P.line([[0, .82], [0, .32]], taper(1.6), {s: 1, h: .4, key: 0, ord: O(.7, .9)});
    const H = r => Array.from({length: 8}, (_, i) => at(r * (i % 2 ? .80 : 1), PI / 2 + i * PI / 4)).map(([x, y]) => [x, y - .05]), o = H(.225), q = H(.125);
    P.solid(o, {bevel: 0, edge: 2.8, ord: O(.7, .95)});
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8, a = PI / 2 + (i + .5) * PI / 4;
      P.face([o[i], o[j], q[j], q[i]].map(([x, y]) => [x * .92, (y + .05) * .92 - .05]), {n: at(.95, a), s: .16 + .4 * max(0, cos(a - 2.2)), h: .25 * max(0, cos(a - 2.2)) ** 3, ord: .9});
    }
    P.face(q, {s: 1, h: .75, ord: 1});
    P.line(q, 1.2, {g: 1, close: true, key: 0});
  },
  鮫(P) {
    const R = road(curve([[.74, .42], [.42, .29], [.11, .09], [-.18, -.12], [-.47, -.23]], 12)), k = R.len / 2, B = pts => pts.map(([x, y]) => {
      const q = (1 - x) / 2, {p, t, n} = R.at(clamp(q) * R.len), e = q - clamp(q);
      return [p[0] + t[0] * e * R.len - n[0] * y * k, p[1] + t[1] * e * R.len - n[1] * y * k];
    }), fin = {bevel: .030, edge: 2.4}, part = (d, o) => P.solid(B(path(d, 14)), {...fin, ...o});
    P.within(INSIDE, 0, () => {
      for (const [x, w, h] of [[-.74, .44, .24], [-.31, .46, .28], [.13, .48, .25]]) {
        P.solid(CREST.map(([X, Y]) => [x + X * w, -.80 + Y * h]), {bevel: .024, edge: 1.7, g: .1, s: .95, ord: O(.05, .5)});
      }
    });
    P.line(swell(-.40, .40, -.80, .012, 3), taper(2.2), {s: 1, ord: O(.05, .4)});
    part('M -.42 .16 C -.50 .28 -.58 .34 -.70 .36 C -.66 .26 -.64 .18 -.62 .08', {bevel: .014, edge: 1.7, ord: O(.4, .6)});
    part('M -.28 -.17 C -.36 -.30 -.46 -.36 -.58 -.38 C -.54 -.28 -.50 -.20 -.48 -.12', {bevel: .014, edge: 1.7, ord: O(.4, .6)});
    part('M .30 .20 C .22 .52 .06 .82 -.24 1.02 C -.18 .76 -.16 .46 -.12 .20', {bevel: .050, edge: 3, ord: O(.35, .7)});
    part('M -.88 .05 C -1.02 .20 -1.14 .48 -1.36 .68 C -1.32 .40 -1.26 .18 -1.19 .02 C -1.24 -.14 -1.28 -.26 -1.36 -.42 C -1.16 -.32 -1.00 -.18 -.88 -.05', {ord: O(.5, .85)});
    part('M .93 -.05 C .78 -.08 .62 -.10 .46 -.11 L .50 -.30 L .72 -.33 L .90 -.16', {bevel: 0, edge: 0, fill: {s: .10}, ord: O(.5, .6)});
    part('M 1 .04 C .98 .13 .86 .20 .70 .245 C .50 .295 .25 .30 .05 .275 C -.25 .235 -.60 .14 -1 .05'
      + ' L -1 -.05 C -.60 -.13 -.25 -.23 .10 -.29 C .28 -.32 .42 -.37 .56 -.42 C .65 -.45 .74 -.46 .80 -.42'
      + ' L .76 -.355 C .67 -.36 .55 -.28 .46 -.11 C .62 -.10 .80 -.08 .94 -.05 C .99 -.03 1.01 0 1 .04', {bevel: .046, edge: 2.8, ord: O(.15, .7)});
    P.face(B([...path('M -.90 -.02 C -.50 -.05 -.10 -.10 .36 -.16'), ...path('M .40 -.31 C .28 -.29 .20 -.27 .10 -.25 C -.25 -.19 -.60 -.10 -.90 -.045')]), {s: .72, h: .2, ord: .8});
    const teeth = (d, n, h) => {
      const q = road(B(path(d, 10)));
      for (let i = 0; i < n; i++) {
        const a = q.at((i + .08) / n * q.len), b = q.at((i + .92) / n * q.len), m = q.at((i + .5) / n * q.len), H_ = h * (.75 + .25 * sin(PI * (i + .5) / n));
        P.face([a.p, b.p, [m.p[0] + m.n[0] * H_, m.p[1] + m.n[1] * H_]], {s: 1, h: .95, ord: .92});
      }
    };
    teeth('M .90 -.055 C .76 -.082 .64 -.096 .52 -.108', 6, .064); teeth('M .53 -.225 C .60 -.32 .68 -.365 .765 -.36', 5, .056);
    part('M .34 -.20 C .28 -.50 .10 -.78 -.18 -.94 C -.12 -.68 -.06 -.44 .04 -.22', {bevel: .036, ord: O(.55, .85)});
    for (let i = 0; i < 4; i++) P.line(B(path(`M ${.37 - i * .06} .10 Q ${.33 - i * .06} -.02 ${.37 - i * .06} -.13`, 8)), taper(1.7), {s: 1, h: .4, key: 0, ord: O(.8, 1)});
    P.face(B([[.79, .075], [.70, .125], [.665, .085], [.71, .060]]), {g: 1, h: .7, ord: 1});
    P.line(B([[.82, .125], [.72, .165], [.63, .135]]), taper(1.7), {g: 1, h: .1, key: 0, ord: O(.9, 1)});
    for (const [x, y, r, a] of [[-.62, -.50, .14, 2.2], [.64, -.40, .13, -.5], [.70, -.20, .08, -.3]]) {
      P.solid(place(DROP, x, y, r, a), {bevel: .012, edge: 1.3, g: .2, s: .9, ord: O(.7, 1)});
    }
  },
  錨(P) {
    const arms = path('M 0 -.60 C .20 -.58 .40 -.46 .49 -.24 L .37 -.26 L .66 .06 L .80 -.34 L .67 -.29 C .58 -.58 .34 -.78 0 -.84', 12), cable = {pitch: 1.5, ord: O(.5, 1)};
    P.rope(curve([[-.26, -.12], [-.20, -.24], [.0, -.32], [.20, -.28], [.38, -.12], [.54, .16], [.62, .36], [.76, .42]], 14), .038, cable);
    P.solid([...arms, ...flip(arms).slice(1)], {bevel: .055, edge: 2.8, ord: O(.35, .85)});
    P.solid(both(path('M 0 .50 L .055 .48 L .062 .10 L .085 -.52 L .050 -.70 L 0 -.80')), {bevel: .05, edge: 2.6, ord: O(.25, .7)});
    P.solid(both(path('M 0 .385 L .34 .355 C .36 .40 .45 .40 .46 .33 C .47 .25 .37 .24 .34 .285 L 0 .255', 8)), {bevel: .04, edge: 2.6, ord: O(.3, .6)});
    P.rope(curve([[.10, .70], [.30, .66], [.42, .52], [.36, .30], [.16, .13], [-.08, .04], [-.25, -.04], [-.26, -.12]], 14), .038, cable);
    hoop(P, 0, .64, .13, .042, {ord: O(.1, .4), edge: 2.4}); P.gem(0, .32, .062, .046, 0, {ord: .8}); P.gem(0, -.70, .075, .042, PI / 2, {ord: .95});
  },
  檣(P) {
    const top = [0, .60];
    const sail = (y0, l0, y1, l1, o) => {
      const ya = mix(y0, y1, .4), yb = mix(y0, y1, .8);
      const right = `C ${l0 + .01} ${ya} ${l1 - .02} ${yb} ${l1} ${y1}`, left = `C ${-l1 + .02} ${yb} ${-l0 - .01} ${ya} ${-l0} ${y0}`;
      P.solid(path(`M ${-l0} ${y0} L ${l0} ${y0} ${right} Q 0 ${y1 + .15} ${-l1} ${y1} ${left}`), {bevel: .040, edge: 1.8, g: .1, s: .95, ord: O(o, o + .4)});
      for (const f of [-.66, -.33, .33, .66]) {
        const seam = path(`M ${f * l0} ${y0 - .03} Q ${f * l1 * 1.06} ${mix(y0, y1, .5)} ${f * l1} ${y1 + .10 * (1 - f * f) + .01}`);
        P.line(seam, 1, {s: .75, key: 0, ord: O(o + .2, o + .5)});
      }
    };
    for (const f of [1, -1]) {
      P.line([top, [f * .60, -.10]], 1.1, {g: .8, key: 0, ord: O(.3, .6)});
      P.line([[f * .60, -.12], [f * .56, -.52]], 1.1, {g: .8, key: 0, ord: O(.4, .7)});
    }
    sail(.24, .40, -.06, .47, .35); sail(-.14, .55, -.43, .56, .40);
    P.solid(both(path('M 0 .64 L .026 .62 L .046 -.60 L 0 -.60')), {bevel: .034, edge: 2.4, ord: O(.1, .5)});
    for (const [y, l] of [[.26, .47], [-.12, .63]]) {
      const yard = path(`M 0 ${y + .036} L ${l * .5} ${y + .030} L ${l} ${y + .010} L ${l} ${y - .012} L ${l * .5} ${y - .030} L 0 ${y - .036}`);
      P.solid(both(yard), {bevel: .022, edge: 2.3, ord: O(.25, .6)});
    }
    const HULL = 'M -.70 -.40 C -.60 -.50 -.48 -.55 -.30 -.555 L .34 -.555 C .52 -.54 .62 -.47 .74 -.36 C .68 -.62 .48 -.80 .02 -.81 C -.40 -.81 -.62 -.64 -.70 -.40';
    P.solid(path(HULL), {bevel: .045, edge: 2.6, ord: O(.05, .4)});
    P.line(path('M -.52 -.62 C -.30 -.66 .30 -.66 .56 -.58'), taper(1.8), {s: 1, h: .1, key: 0, ord: O(.4, .7)});
    corona(P, 0, .62, .27, O(.75, 1)); for (const [x, y] of [[.48, .27], [.64, -.11]]) for (const f of [1, -1]) corona(P, f * x, y, .20, O(.8, 1));
  },
  血潮(P) {
    const list = [], tips = [];
    const twig = (x, y, a, l, w, k) => {
      const b = a + (k % 2 ? .24 : -.24), p1 = [x + cos(a) * l * .5, y + sin(a) * l * .5], p2 = [p1[0] + cos(b) * l * .5, p1[1] + sin(b) * l * .5];
      list.push({c: curve([[x, y], p1, p2], 10), w, k});
      if (k < 3) { twig(...p2, b + .50 - k * .03, l * .74, w * .66, k + 1); twig(...p2, b - .48 + k * .04, l * .72, w * .62, k + 1); } else tips.push(p2);
    };
    twig(0, -.46, PI / 2 + .10, .50, .074, 0); twig(0, -.34, PI / 2 + .98, .36, .046, 1); twig(0, -.34, PI / 2 - .98, .36, .046, 1);
    const body = (q, grow) => thick(q.c, s => q.w * (1 - .36 * s) + grow), o = q => .15 + q.k * .18, u = P.u;
    for (const q of list) P.face(body(q, 3.4 * u), {cover: 1, ord: o(q)});
    for (const q of list) P.face(body(q, 2.2 * u), {g: 1, cover: 1, n: [-.4, .6], ord: o(q)});
    for (const q of list) P.face(body(q, 0), {cover: 1, ord: o(q)});
    for (const q of list) for (const f of [1, -1]) {
      const R = road(q.c), {n} = R.at(R.len / 2), e = (a, b) => {
        const A = [], B = [];
        for (let i = 0; i <= 10; i++) {
          const s = mix(.10, .96, i / 10), {p, n: m} = R.at(s * R.len), h = q.w * (1 - .36 * s) * f;
          A.push([p[0] + m[0] * h * a, p[1] + m[1] * h * a]);
          B.push([p[0] + m[0] * h * b, p[1] + m[1] * h * b]);
        }
        return [...A, ...B.reverse()];
      };
      P.face(e(.98, .40), {n: [n[0] * f * .95, n[1] * f * .95], cover: 1, ord: o(q)});
    }
    for (const q of list) if (q.k < 3) P.line(q.c, 1.9 - q.k * .45, {s: .95, h: .25, key: 0, ord: O(.4 + q.k * .1, .7 + q.k * .1)});
    for (const [x, y] of tips) P.solid(circle(x, y, .027, 14), {bevel: 0, edge: 1.5, fill: {s: 1, h: .4}, ord: O(.9, 1)});
    for (const f of [1, -1]) {
      const c = CREST.map(([X, Y]) => [f * (X * .66 - .02), -.82 + Y * .42]);
      P.within(INSIDE, 0, () => P.solid(f > 0 ? c : c.reverse(), {bevel: .040, edge: 2.5, ord: O(.05, .5)}));
      P.line(path('M .20 .06 C .40 .14 .50 .52 .62 .80').map(([X, Y]) => [f * (X * .66 - .02), -.82 + Y * .42]), taper(1.7), {s: .95, key: 0, ord: O(.3, .6)});
    }
    P.gem(0, -.40, .115, .068, PI / 2, {ord: .5}); P.line(swell(-.46, .46, -.815, .012, 3), taper(2.2), {s: 1, ord: O(.1, .4)});
  },
  灯台(P) {
    const Y = .43; for (const f of [1, -1]) {
      const hit = a => {
        const dx = cos(a), dy = sin(a), b = dy * Y;
        return [f * dx * (-b + Math.sqrt(b * b - Y * Y + .885 ** 2)), Y + dy * (-b + Math.sqrt(b * b - Y * Y + .885 ** 2))];
      }, fan = [-.24, -.16, -.08, 0, .08, .16, .24, .32], w = [[f * .08, Y - .05], ...fan.map(hit), [f * .08, Y + .05]];
      const g = P.a.createLinearGradient(f * .08, 0, f * .84, 0);
      g.addColorStop(0, ink({s: 1, h: .7}));
      g.addColorStop(.35, ink({s: .72, h: .12}));
      g.addColorStop(1, ink({s: .22}));
      P.face(w, {cover: 1, ord: .85});
      P.trace(P.a, w);
      P.a.fillStyle = g;
      P.a.fill();
      [-.24, -.05, .12, .32].forEach((a, i) => {
        const inner = i % 3, look = inner ? {s: 1, h: .5, key: 0} : {g: 1, h: 0, key: .8};
        P.line([[f * .08, Y + a * .16], hit(a)], q => (inner ? 2.6 : 2) * (1 - q * .6), {...look, bright: q => 1 - .75 * q, ord: O(.65, 1)});
      });
    }
    for (let i = 0; i < 9; i++) {
      const a = PI * (i + 1) / 10;
      if (abs(a - PI / 2) < 1.0) P.line([at(.28, a), at(i % 2 ? .37 : .44, a)].map(([x, y]) => [x, y + Y]), taper(2), {g: 1, h: .4, key: 0, ord: O(.8, 1)});
    }
    P.solid(both(path('M 0 .26 L .125 .26 L .205 -.58 L 0 -.58')), {bevel: .05, edge: 2.8, ord: O(.15, .55)});
    for (const [y0, y1] of [[.10, -.04], [-.22, -.38]]) {
      const w = y => mix(.125, .205, (.26 - y) / .84) * .93;
      P.face([[-w(y0), y0 + .02], [w(y0), y0 - .02], [w(y1), y1 - .02], [-w(y1), y1 + .02]], {s: .62, h: .06, n: [-.5, .8], ord: .6});
      P.line([[-w(y0), y0 + .02], [w(y0), y0 - .02]], 1.2, {g: 1, key: 0});
      P.line([[-w(y1), y1 + .02], [w(y1), y1 - .02]], 1.2, {g: 1, key: 0});
    }
    P.solid(both([[0, .32], [.20, .32], [.17, .25], [0, .25]]), {bevel: .02, edge: 2.2, ord: O(.4, .6)});
    P.solid(both([[0, .54], [.10, .54], [.10, .32], [0, .32]]), {bevel: 0, edge: 2, fill: {s: 1, h: 1}, ord: O(.5, .7)});
    P.solid(both(path('M 0 .78 L .012 .70 C .10 .68 .145 .62 .15 .54 L 0 .54')), {bevel: .035, edge: 2.4, ord: O(.55, .75)});
    P.solid(path('M -.60 -.60 L -.44 -.50 L -.32 -.56 L -.20 -.47 L 0 -.54 L .18 -.46 L .30 -.55 L .46 -.49 L .60 -.60 L .40 -.70 L -.40 -.70'), {bevel: .035, edge: 2.2, ord: O(.05, .4)});
    P.line(swell(-.60, .60, -.72, .018, 4), taper(2.4), {s: 1, h: .1, ord: O(.05, .5)});
    P.line(swell(-.36, .36, -.81, .014, 3), taper(1.8), {s: .9, ord: O(.1, .5)});
  },
  凪(P) {
    P.solid(circle(0, .36, .33, 72), {bevel: .05, edge: 2.8, fill: {s: .16}, ord: O(.2, .7)});
    P.face([...circle(0, .36, .295, 40, -1.0, PI - .35).map(q => q), ...circle(-.115, .295, .255, 40, PI - .52, -.72)], {s: 1, h: .8, ord: .8});
    for (const [x, y, r] of [[-.58, .40, .085], [.56, .56, .07], [.62, .20, .05], [-.40, .70, .045]]) P.star(x, y, r, {edge: 1.2, ord: O(.8, 1), thin: .14});
    P.solid(path('M -.86 -.05 Q 0 -.015 .86 -.05 Q 0 -.085 -.86 -.05'), {bevel: 0, edge: 1.5, fill: {s: 1, h: .7}, ord: O(.02, .4)});
    const GLADE = [[.40, -.17, 5.4, 1], [.24, -.265, 4.2, .7], [.36, -.36, 4.6, .8], [.17, -.455, 3.6, .5], [.27, -.55, 3.8, .55], [.12, -.645, 2.8, .4], [.18, -.74, 2.6, .35]];
    GLADE.forEach(([w, y, h, b], i) => {
      const dx = i % 2 ? .05 : -.02;
      P.line([[dx - w, y], [i % 2 ? .02 : -.02, y + .004], [dx + w, y]], taper(h), {s: 1, h: b * .8, key: .8, ord: O(.3 + i * .08, .5 + i * .08)});
    });
    for (const [x, y, w] of [[-.60, -.18, .16], [.62, -.22, .13], [-.50, -.36, .10], [.50, -.44, .12]]) P.line([[x - w, y], [x + w, y]], taper(1.5), {g: 1, key: 0, ord: O(.4, .8)});
  },
  潮流(P) {
    const cube = (x, y, r, o) => {
      const h = Array.from({length: 6}, (_, i) => at(r, PI / 2 + i * PI / 3)).map(q => [q[0] + x, q[1] + y]), c = [x, y];
      P.solid(h, {bevel: 0, edge: 2.2, ord: O(o, o + .2)});
      const sides = [[[h[0], h[1], c, h[5]], 1, .75], [[h[1], h[2], h[3], c], .55, .1], [[c, h[3], h[4], h[5]], .22, 0]];    // 見えている3つの面と、その明るさ
      for (const [q, s_, h_] of sides) P.face(q.map(([X, Y]) => [mix(x, X, .86), mix(y, Y, .86)]), {s: s_, h: h_, ord: o + .2});
    };
    const WAVE = [[-.80, .02], [-.56, .19], [-.26, .20], [.02, .18], [.28, .34], [.50, .54], [.70, .52], [.76, .36], [.66, .25], [.55, .31]];
    const roll = (dx, dy, k) => curve(WAVE.map(([x, y]) => [x * k + dx, y * k + dy]), 10);
    const body = q => .140 * min(1, (q * 3.2) ** .8) * (1 - q) ** .75 + .010;
    const inner = (pts, k, a, b) => {
      const R = road(pts);
      return Array.from({length: 31}, (_, i) => { const q = mix(a, b, i / 30), {p, n} = R.at(q * R.len), h = body(q) * k; return [p[0] + n[0] * h, p[1] + n[1] * h]; });
    };
    for (const [w, o] of [[roll(-.08, .13, .95), .1], [roll(.02, -.64, .84), .2]]) {
      P.solid(thick(w, body), {bevel: .058, edge: 2.8, ord: O(o, o + .5)});
      for (const [k, a, b, h] of [[.25, .10, .80, 2.0], [-.28, .16, .66, 1.6]]) P.line(inner(w, k, a, b), taper(h), {s: 1, h: .2, key: 0, ord: O(o + .2, o + .7)});
    }
    P.bolt([-.86, -.16], [.88, -.02], {n: 4, w: .21, slant: .20, both: true, bevel: .058, edge: 2.8, ord: O(.3, .95)});
    cube(-.56, .56, .105, .7); cube(-.33, .72, .07, .75); cube(.10, .66, .055, .8);
  },
  軸(P) {
    for (let i = 0; i < 16; i++) {
      const a = i * TAU / 16;
      P.line([at(.30, a), at(i % 2 ? .62 : .76, a)], q => 2.4 * (1 - q) + .5, {g: i % 2 ? .7 : 1, key: .5, ord: O(.3, .8)});
    }
    hoop(P, 0, 0, .46, .035, {ord: O(.2, .6)}); P.star(0, 0, .72, {k: .62, ord: O(.4, .9), edge: 2.6, thin: .16}); P.gem(0, 0, .13, .13, PI / 2, {ord: 1});
  },
};
/** 紋の丸い地。海の光と、銅版画のような横の細い線の上に、紋が黒く抜ける */
function medal(P, d) {
  P.c.fillStyle = css(.06, .06, .06); P.c.fillRect(-1, -1, 2, 2);
  P.keyCover = 1; P.face(circle(0, 0, .985, 120), {cover: 1}); P.face(circle(0, 0, .93, 120), {cover: .80});
  if (d) {
    const st = 4.6 * P.u;
    for (let y = -.90; y < .90; y += st) {
      const x = Math.sqrt(.90 ** 2 - y * y), l = Array.from({length: 41}, (_, i) => mix(-x, x, i / 40));
      for (let i = 0; i < 40; i++) {
        P.b.beginPath();
        P.b.moveTo(l[i], y);
        P.b.lineTo(l[i + 1], y);
        P.b.lineWidth = (.35 + .85 * clamp(hypot(l[i], y) * 1.25 - .30)) * P.u;
        P.b.strokeStyle = side(.66);
        P.b.stroke();
      }
    }
  }
  const run = P.c.createConicGradient(PI / 2, 0, 0);
  run.addColorStop(0, '#000');
  run.addColorStop(1, css(.4, .4, .4));
  P.c.fillStyle = run;
  P.c.beginPath();
  P.c.arc(0, 0, 1, 0, TAU);
  P.c.arc(0, 0, .90, TAU, 0, true);
  P.c.fill();
  ring(P, .967, a => 2.0 + .9 * cos(a + .9), {g: 1});
  ring(P, .905, 1, {g: .8, key: .5, out: -1});
  const n = d ? 64 : 32;
  for (let i = 0; i < n; i++) P.face(circle(...at(.936, i / n * TAU), i % 4 ? .008 : .015, 8), {g: i % 4 ? .7 : 1, h: i % 4 ? 0 : .5, n: [0, 0]});
}
const EMBLEMS = Object.keys(EMBLEM);
const MEDAL = .365;                                                             // 陣の中で、紋の丸が占める半径
const stores = new WeakMap();
const once = (s, key, make) => { const m = yobu("覚え:b-jin.js"); if (!m.has(key)) m.set(key, make()); return m.get(key); };
/** 絵をテクスチャにする。縮んだ時に細い線がちらつかないよう、縮小版も作っておく。送り終えた絵は手放す(1枚16MBあるため) */
function texOf(g, fmt) {
  const x = new THREE.CanvasTexture(g.canvas);
  x.colorSpace = THREE.NoColorSpace; x.format = fmt ?? THREE.RGBAFormat; x.anisotropy = 8;
  x.generateMipmaps = !fmt; x.minFilter = fmt ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
  x.onUpdate = () => { x.onUpdate = null; g.canvas.width = g.canvas.height = 1; };
  return x;
}
/** 輪1枚ぶんの下絵を作る。cls は細かさ(0 小、1 中、2 大)。同じ物は1度しか描かない */
const plate = (s, name, cls) => once(s, name + cls, () => {
  const px = [360, 700, 1200][cls], N = cls ? 1024 : 512;
  if (ART[name]) { const P = new Pen(px, ART[name].R, N); ART[name].draw(P, cls); return finish(P, ART[name].R); }
  if (!EMBLEM[name]) throw new Error(`紋の名前が違う: ${name} (あるのは ${EMBLEMS.join(' ')})`);
  const P = new Pen(px * MEDAL, 1, N); medal(P, cls); EMBLEM[name](P, cls);
  return finish(P, MEDAL);
});
/** 絵を仕上げて、粒の出る点も拾っておく。dots は [x, y, 0なら1色目で1なら2色目, 描かれる順] */
function finish(P, R) {
  const m = 256, c = document.createElement('canvas'); c.width = c.height = m;
  const g = c.getContext('2d', {willReadFrequently: true});
  const read = q => { g.drawImage(q.canvas, 0, 0, m, m); return g.getImageData(0, 0, m, m).data; };
  const lines = read(P.a), order = read(P.c), dots = [];
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const o = (j * m + i) * 4; if (max(lines[o], lines[o + 1], lines[o + 2]) <= 70) continue;
    dots.push([((i + .5) / m * 2 - 1) * R, (1 - (j + .5) / m * 2) * R, lines[o] >= lines[o + 1] ? 0 : 1, order[o] / 255]);
  }
  return {A: texOf(P.a), B: texOf(P.b), C: texOf(P.c, THREE.RedFormat), R, dots};
}
/** ほどける順の地図(ゆるい雲と細かい粒を混ぜた物)。粒の生まれる時刻も、同じ地図から読む */
const FRAY = (() => {
  const m = 512, r = rng(77);
  const grid = k => {
    const G = Array.from({length: (k + 1) ** 2}, () => r()), q = (u, v) => G[v * (k + 1) + u];
    return (x, y) => {
      const X = x * k, Y = y * k, i = min(k - 1, floor(X)), j = min(k - 1, floor(Y)), a = smooth(X - i), b = smooth(Y - j);
      return mix(mix(q(i, j), q(i + 1, j), a), mix(q(i, j + 1), q(i + 1, j + 1), a), b);
    };
  };
  const n1 = grid(6), n2 = grid(20), n3 = grid(150), v = new Float32Array(m * m); let lo = 9, hi = -9;
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const x = i / (m - 1), y = j / (m - 1), k = n1(x, y) * .55 + n2(x, y) * .22 + n3(x, y) * .42;
    v[j * m + i] = k; lo = min(lo, k); hi = max(hi, k);
  }
  const d = new Uint8Array(m * m);
  for (let i = 0; i < d.length; i++) { v[i] = (v[i] - lo) / (hi - lo); d[i] = v[i] * 255; }
  const tex = new THREE.DataTexture(d, m, m, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
  const cell = x => clamp(Math.round((x * .5 + .5) * (m - 1)), 0, m - 1);
  return {tex, at: (x, y) => v[cell(y) * m + cell(x)]};
})();
/** 輪1枚を光らせる式。inked(p) の p は、陣の半径を1とした座標
 *  A B C 下絵3枚  D ほどける順の地図  sc 絵が覆う半径  ang 回った角  draw 線がどこまで走ったか  gone どこまでほどけたか
 *  th 当たりからの秒  hot 灼ける強さ  cool 冷める速さ  k 明るさ  halo 線の近くにこぼれる光  disc 1なら紋(つやが斜めの帯で通る)
 *  g0〜g2 1色目(暗い、中、芯)  s0〜s2 2色目  b0〜b2 面と地の色 */
const LAYER = `
  vec3 ramp(vec3 d,vec3 m,vec3 c,float x){return x<.35?mix(d*.40,d,x/.35):x<.7?mix(d,m,(x-.35)/.35):mix(m,c,(x-.7)/.3);}
  vec4 inked(vec2 p){
    vec2 q=rot(ang)*p,w=q/sc;
    float live=smoothstep(0.,.06,gone),e=-1.;
    if(gone>0.){vec2 jig=vec2(noise(q*47.),noise(q*47.+9.))+.5*vec2(noise(q*113.+3.),noise(q*113.+5.))-.75;e=gone*1.10-texture(D,q*.5+.5+jig*.013).r;}
    w+=(vec2(noise(q*34.+seed),noise(q*34.+seed+7.))-.5)*.05*smoothstep(-.20,.02,e)*live;
    vec2 uv_=w*.5+.5;
    vec3 a=texture(A,uv_,-.6).rgb,b=texture(B,uv_,-.4).rgb,soft=textureLod(A,uv_,4.).rgb*.55+textureLod(A,uv_,5.5).rgb*.6;
    float run=draw-texture(C,uv_).r,rr=length(w),born=smoothstep(0.,.02,run)*step(rr,1.);
    float bare=disc*(1.-born)*smoothstep(.93,.91,rr)*smoothstep(.04,.16,draw-rr*.10);                 // 紋の地は、線より先に広がる
    if(born+bare<=0.)return vec4(0.);
    float on=born*(1.-smoothstep(-.03,.01,e)*live),veil=born*(1.-smoothstep(-.36,-.05,e)*live);        // 線は粒になるまで残り、面は先に溶ける
    vec2 n=rot(-ang)*(b.gb*2.-1.);
    float r=length(p),an=atan(p.y,p.x),flat_=1.-smoothstep(.1,.5,length(n)),L=max(a.r,max(a.g,a.b));
    float lit=dot(n,vec2(-.56,.83)),up=max(lit,0.),big=fbm(p*2.3+seed*3.);
    float round_=pow(max(.5+.5*cos(an-t*1.5-seed),1e-3),30.)*.55+pow(max(.5+.5*cos(an-t*.8-seed*2.),1e-3),60.)*.35;
    float band=pow(max(.5+.5*cos(dot(p,vec2(10.,-7.))-t*2.6-seed),1e-3),26.)*.40,glint=mix(round_,band,disc);
    float x=clamp(.54+.32*lit+(big-.48)*1.35+dot(p,vec2(-.13,.17))*(1.-disc)+glint,0.,1.);
    vec3 c=ramp(g0,g1,g2,x)*a.r*1.15+ramp(s0,s1,s2,.34+.66*x)*a.g*1.05+mix(s2,vec3(1.),.6)*a.b*(.8+.6*glint);
    float tt=th-r*.06,in_t=max(tt,0.);
    float heat=smoothstep(-.02,.03,tt)*exp(-in_t*cool)*hot,flash=smoothstep(-.02,.01,tt)*exp(-in_t*19.)*min(hot,1.2);
    float head=exp(-max(run,0.)*20.),burn=smoothstep(-.12,-.01,e)*live,beam=0.;
    if(disc>.5&&heat>.004){vec2 wd=w/max(rr,1e-3);beam=pow(noise(wd*7.+seed*4.),1.6)*.75+pow(noise(wd*24.+seed*9.),2.5)*.8;}
    float crisp=L*mix(L,1.,.35)*(.28+.72*smoothstep(.25,.8,x));
    vec3 line=c*k+g2*(crisp*heat*2.1+L*head*2.2)+mix(g2,vec3(1.),.5)*pow(L,2.4)*(.45+.55*smoothstep(.30,.75,x))*flash*3.2+mix(g1,g2,.5)*L*burn*1.6;
    float teal=(1.-flat_)*(1.-smoothstep(.0,.35,a.r)),in_=disc*smoothstep(.45,.60,b.r);
    float field=in_*smoothstep(.95,.86,b.r),etched=in_*smoothstep(.78,.69,b.r),cover_=mix(b.r,1.,field);
    vec3 sea=b0*.15+b1*(.30*exp(-rr*rr*2.4)+.04);
    vec3 face=b0*mix(.36,.15,flat_)+b1*teal*(.04+.50*up*up)+b2*pow(up+1e-3,7.)*.55*teal+b1*field*(.30*exp(-rr*rr*2.4)+.04+.16*etched+band*.30);
    vec3 glow=(g1*soft.r+s1*soft.g+s2*soft.b*.5)*halo*(.55+.9*big);
    vec3 back=face*cover_*k+cover_*(1.-min(L,1.))*mix(g1,g2,.4)*(heat*.07+head*.16)+glow*(k+heat*.8+flash*.7+head);
    back+=field*heat*(b1*(.16+1.05*beam*smoothstep(1.05,.15,rr))+g2*(exp(-rr*rr*9.)*.75+beam*beam*exp(-rr*rr*2.6)*.9));
    return vec4(line*on+back*veil+sea*k*bare,max(cover_*.94*veil,min(L,1.)*.6*on)+bare*.94)*fade;
  }`;
/** 2色のうち、青い方。面と海の地に使う */
const bluer = (p, q) => p.deep[2] - p.deep[0] > q.deep[2] - q.deep[0] ? p : q;
const tones = (p1, p2, base = bluer(p1, p2)) => ({g0: p1.deep, g1: p1.mid, g2: p1.core, s0: p2.deep, s1: p2.mid, s2: p2.core, b0: base.deep, b1: base.mid, b2: base.core});
/** 紋と波の輪の色。縁に暖かい方、線と面に青い方を使う。どちらが主の色でも、形が沈まない */
const crestTones = (p1, p2, base) => { const cool = bluer(p1, p2); return tones(cool === p1 ? p2 : p1, cool, base ?? cool); };
/** 下絵 T を光らせる値の、初めの形。disc は紋なら 1。動く値は drive が毎コマ書く */
const uniformsOf = (T, tone, seed, disc = 0) => ({
  A: T.A, B: T.B, C: T.C, D: FRAY.tex, sc: T.R, seed, disc,
  ang: 0, draw: 2, gone: 0, th: -1, hot: 1, cool: 3.4, k: 1, fade: 1, halo: .42, ...tone,
});
/** 点検用。輪か紋の1枚を、画面にまっすぐ貼って見る。size は、陣の直径に当たる px */
function flatView(s, name, x, y, size, {cls = 1, pal1 = PAL.金, pal2 = PAL.海, seed = 1} = {}) {
  const crest = EMBLEM[name] || name === '潮', tone = crest ? crestTones(pal1, pal2) : tones(pal1, pal2);
  return s.quad({at: [x, y], size, u: uniformsOf(plate(s, name, cls), tone, seed, EMBLEM[name] ? 1 : 0), frag: LAYER + 'vec4 fx(vec2 p){return inked(p);}'});
}
const EASE = 1.5;
/** 筆の進み。strokeInv は逆で、描かれる順から時刻を出す */
const stroke = x => 1 - (1 - x) ** EASE, strokeInv = y => 1 - (1 - min(1, y)) ** (1 / EASE);
/** 輪1枚の時刻表。a〜b で描かれ、c〜e でほどける。off はほどけ始める時刻 */
const schedule = (o, T0, build, off, T1) => ({a: T0 + build * o.in[0], b: T0 + build * o.in[1], c: mix(off, T1, o.out[0]), e: mix(off, T1, o.out[1])});
/** 回った量(秒の代わりに使う)。溜めの終わりに速くなり、当たりの .12秒前にカチッと止まり、当たりでまた動く */
function turned(t, T0, build, HIT) {
  const lock = HIT - .12, from = T0 + build * .8, rush = lock > from ? 5.5 * (lock - from) * seg(t, from, lock) ** 2.4 : 0;
  return min(t, lock) - T0 + rush + max(0, t - HIT);
}
/** 止まらずに速くなり続ける回り方。当たりで始めの top 倍になり、その勢いのまま、ゆっくり緩む(渦や竜巻の技に使う) */
function whirled(t, T0, HIT, top) {
  const D = HIT - T0, k = Math.log(top) / D, q = max(0, t - HIT);
  return (Math.exp(k * clamp(t - T0, 0, D)) - 1) / k + top * (1 - Math.exp(-2.4 * q)) / 2.4 + .4 * q;
}
/** 時刻 t の、輪1枚の進み具合を式に渡す */
function drive(q, G, t, HIT) {
  q.ang = G.ang(t); q.th = t - HIT; q.gone = seg(t, G.c, G.e);
  q.draw = 1.1 * stroke(seg(t, G.a, G.b)) + .9 * seg(t, G.b, G.b + .18);
}
/** 色。k が 0 で白い芯、1 でその色 */
const hue = (c, k) => c.mid.map((m, j) => mix(c.core[j], m, k));
/** 名前の順に輪を配る。無い輪は飛ばす */
const dealer = (rings, names) => { const have = names.map(n => rings.find(G => G.name === n)).filter(Boolean); return i => have[i % have.length]; };
/** 輪の線の上から1点を選ぶ */
function spotOn(r, G, pals) {
  const [x, y, kind, ord] = G.P.dots[floor(r() * G.P.dots.length)];
  return {x: x * G.big, y: y * G.big, ord, c: pals[kind]};
}
const STREAK = `vec4 fx(vec2 p){
  float x=max(0.,1.-abs(p.x)),d=x*x*exp(-p.y*p.y*mix(90.,14.,x));
  return vec4(col*d*gain*1.5+vec3(1.)*pow(d,3.)*gain*.5,0.);}`;
const LEAF = `vec4 fx(vec2 p){
  float d=max(0.,1.-length(p)),k=max(0.,1.-abs(p.x)*2.6-abs(p.y)*1.5);
  return vec4(col*(d*d*d*.8+k*1.6)*gain+vec3(1.)*k*k*gain*.5,0.);}`;
const GLINT = `vec4 fx(vec2 p){
  float r=length(p),f=max(0.,1.-r);
  float s=f*f*(exp(-abs(p.x)*34.)+exp(-abs(p.y)*34.))+exp(-r*r*70.)*1.2;
  return vec4((col*s+vec3(1.)*exp(-r*r*160.))*gain,0.);}`;
const THREAD = `vec4 fx(vec2 p){
  float x=clamp(p.x,0.,1.),head=smoothstep(1.,.93,x),d=pow(x,1.7)*head,y=p.y*p.y;
  return vec4(col.rgb*d*(exp(-y*3.2)*.55+exp(-y*22.)*.9)+vec3(.55)*col.a*pow(x,5.)*head*exp(-y*30.),0.);}`;
/** 筆の先から散る火花。born(輪, 点, 時刻) が生まれた所を覚え、where(所, 時刻) が今の画面の位置を返す */
function sparks(s, n, seed, {ring, pals, born, where, size = 9, kick = 200, ...look}) {
  s.particles(floor(n), seed, (r, i) => {
    const G = ring(i), q = spotOn(r, G, pals), tb = mix(G.a, G.b, strokeInv(q.ord / 1.1)), b = born(G, q, tb);
    const life = .2 + r() * .36, vx = (r() - .5) * kick, vy = -35 - r() * kick, z = 3 + r() * r() * size;
    return t => {
      const e = t - tb, k = e / life; if (e < 0 || k > 1) return null;
      const [x, y] = where(b, t), f = blast(e, 6) / 3;
      return {x: x + vx * f, y: y + vy * f + 160 * e * e, size: z + 4, wide: z, stretch: 1.8, color: hue(q.c, k), gain: 2.4 * (1 - k)};
    };
  }, {frag: STREAK, ...look});
}
/** ほどけて舞う箔。until を過ぎたら残さない */
function flakes(s, n, seed, {ring, pals, born, where, until = 1e9, rise = 1, size = 18, long = 1, ...look}) {
  s.particles(floor(n), seed, (r, i) => {
    const G = ring(i), q = spotOn(r, G, pals), tb = mix(G.c, G.e, clamp(FRAY.at(q.x, q.y) / 1.10)), b = born(G, q, tb);
    const life = min((.5 + r() * .9) * long, until - tb), drift = (r() - .5) * 80, up = (40 + r() * 150) * rise, f0 = r() * TAU, tw = (r() - .5) * 14, z = 5 + r() ** 3 * size;
    return t => {
      const e = t - tb, k = e / life; if (e < 0 || k > 1) return null;
      const [x, y] = where(b, t), m = z * (1 - .5 * k), shine = min(1, e * 16) * (1 - k) ** 1.1 * (.7 + .3 * sin(t * 31 + f0));
      return {
        x: x + drift * e + sin(e * 5 + f0) * 10 * k, y: y - up * (e * .3 + e * e * .9),
        size: m, wide: m * (.35 + .65 * abs(cos(tw * e + f0))), spin: f0 + tw * e * .4,
        color: hue(q.c, .15 + .85 * k), gain: 1.9 * shine,
      };
    };
  }, {frag: LEAF, ...look});
}
const RINGS = [
  {name: '海図', in: [.20, .78], out: [.22, .64], w: .06, twist: .5, kick: .16},
  {name: '潮', in: [.34, .86], out: [.40, .80], w: -.34, twist: -1.0, kick: -.9},
  {name: '羅針', in: [.38, .92], out: [.32, .76], w: .10, twist: .7, kick: .26},
  {name: '紋', in: [.42, 1], out: [.46, .90], w: 0, twist: .8, kick: 0},
  {name: '文字', in: [.10, .68], out: [.11, .56], w: -.17, twist: -.6, kick: -.42},
  {name: '舵輪', in: [0, .58], out: [0, .48], w: .13, twist: .9, kick: .62},
];
const ROPE = .836;                                                              // 縄の輪の半径(宝石もこの上に並ぶ)
/** マスの座標、t => マス、駒 のどれでも、t => マス にする */
const cellFn = c => typeof c === 'function' ? c : c.cellAt ? () => c.cellAt : () => c;
/** その場所の床で、画面のまっすぐ上に当たる角 */
const uprightAt = ([u, v]) => { const a = ground(u - .5, v), b = ground(u + .5, v), c = ground(u, v - .5), d = ground(u, v + .5); return atan2(c[0] - d[0], b[0] - a[0]); };
const WASH = `vec4 fx(vec2 p){
  float r=length(p),n=fbm(p*4.+seed),body=smoothstep(1.0,.72,r+(n-.5)*.30)*smoothstep(open*1.3,open*1.3-.3,r);
  vec2 d=p/max(r,1e-3),w=vec2(fbm(p*3.+t*.22),fbm(p*3.-t*.18+5.));
  float net=pow(ridge(p*4.2+w*1.5),7.)*smoothstep(.1,.7,r),tt=th-r*.06,in_t=max(tt,0.);
  float heat=smoothstep(-.02,.04,tt)*exp(-in_t*3.6)*hot,flash=smoothstep(-.02,.01,tt)*exp(-in_t*17.)*hot;
  float ray=pow(noise(d*8.+seed*5.),2.)*1.1+pow(noise(d*21.+seed*3.),3.)*1.1;
  vec3 c=b0*(.12+.80*n*n)*body+b1*net*body*(.62+.5*smoothstep(.3,.9,r));
  c+=(g2*.30+g1*.70)*flash*(.16+1.35*ray)*smoothstep(1.02,.55,r);
  c+=(g1*(exp(-r*r*6.)*.35+ray*exp(-r*2.4)*.95)+g2*exp(-r*r*30.)*.8)*heat*smoothstep(1.,.6,r);
  return vec4(c*k,body*dark*k*(.8+.4*n));}`;
const SPILL = `vec4 fx(vec2 p){
  p*=2.2;float r=length(p),v=0.,j=hash(p*517.);
  for(int i=0;i<20;i++){float f=(float(i)+j)/20.;vec2 q=rot(ang)*p*(1.-f*reach);vec3 a=textureLod(A,q*.5+.5,3.2).rgb*step(dot(q,q),1.);v+=max(a.r,a.g)*(1.-f*.7);}
  v/=6.;vec2 d=p/max(r,1e-3);
  float len=1.25+.95*noise(d*7.+3.),fall=smoothstep(len,.75,r)*smoothstep(.0,.6,r),m=v*v*fall*k,shade=.62*smoothstep(1.90,.55,r)*min(k*1.5,1.);
  vec3 c=mix(g2,mix(g1,s1,smoothstep(1.3,2.1,r)),smoothstep(.35,1.0,r));
  return vec4(c*m*4.2+vec3(.02,.04,.11)*shade,max(min(m*1.6,.55),shade));}`;
const CURTAIN = `vec4 fx(vec2 p){
  float h=.5-p.y*.5,a=(p.x*.5+.5)*3.14159+a0;vec2 d=vec2(cos(a),sin(a));
  float f=noise(d*9.+vec2(0.,h*.5-t*.9)+seed),mid=noise(d*34.+seed*2.),fine=noise(d*95.+seed*3.),top=k*(.35+.9*f);
  float v=smoothstep(top,top*.15,h)*(pow(mid,2.)*.55+pow(fine,5.)*1.5+.10)*(1.-h*.4);
  vec3 c=mix(g2,mix(g1,s1,smoothstep(.25,.8,h)),smoothstep(.0,.35,h));
  return vec4(c*v*glow,min(v*glow*.55,.5));}`;
const RIPPLE = `vec4 fx(vec2 p){
  float r=length(p),x=(r-R)/.085;vec2 d=p/max(r,1e-3);
  float a=exp(-x*x)*x*1.6+exp(-pow((r-R*.78)/.05,2.))*.35;
  return vec4(vec2(d.x,-d.y*.68)*a*k*smoothstep(1.,.75,r),0.,0.);}`;
/** 輪の半周ぶんの、立つ光の幕。a0 から π ラジアン。set(陣の点→画面, 高さpx) で形を置く */
function curtainMesh(s, a0, layer, u) {
  const n = 64, g = new THREE.BufferGeometry(), I = [];
  const P = new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3), U = new THREE.BufferAttribute(new Float32Array((n + 1) * 4), 2);
  for (let i = 0; i <= n; i++) {
    U.setXY(i * 2, i / n, 0); U.setXY(i * 2 + 1, i / n, 1);
    if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  g.setAttribute('position', P); g.setAttribute('uv', U); g.setIndex(I);
  const m = s.material(CURTAIN, {k: 0, glow: 0, a0, ...u}), mesh = s.put(g, m, layer); mesh.visible = false;
  return {mesh, u: s.bind(m), set(spot, h) {
    for (let i = 0; i <= n; i++) { const a = a0 + PI * i / n, [x, y] = spot(ROPE * cos(a), ROPE * sin(a)); P.setXYZ(i * 2, x, y, 0); P.setXYZ(i * 2 + 1, x + cos(a) * h * .10, y - h, 0); }
    P.needsUpdate = true;
  }};
}
/**
 * 床に広がる魔法陣。筆のように線が走って輪が組み上がり、まわりから光が集まり、カチッと止まって静まり、
 * HIT で白金に灼けて床へ光がこぼれ、外の輪から順に箔になってほどける。広がった大きさのまま消える。
 * 引数は、ファイルの先頭の表を見る。返り値の point と knot で、輪の上の画面の位置が分かる
 */
function sigil(s, {cell, size = 7, emblem = '軸', T0 = 0, HIT = .9, T1 = HIT + 1.9, pal1 = PAL.金, pal2 = PAL.海, base, spin = 1, layer = 'floor',
  power = 1, amount = 1, dark = .8, crest = 1, curtain = 1, ripple = 1, gather = 1, draw = .5, hold = .26, seed = 1, whirl = 0} = {}) {
  const pos = cellFn(cell), cls = size * 97 < 430 ? 0 : size * 97 < 900 ? 1 : 2, tone = tones(pal1, pal2, base), pals = [pal1, pal2];
  const build = min(draw, (HIT - T0) * .8), off = mix(HIT, T1, hold);           // 描き終わるまでの秒、ほどけ始める時刻
  const fit = mix(.52, 1, clamp((size - 3) / 4.5)), tall = Math.sqrt(size / 7), many = amount * clamp(size / 8, .45, 2.2);   // 小さい陣は、灼けを抑えて、粒を減らす
  /** 今の直径(マス)。描く間に少し開き、当たりで一回り広がり、そのまま縮まない */
  const wide = t => size * (mix(.90, 1, easeOut(seg(t, T0, T0 + build))) + .10 * blast(t - HIT, 9));
  /** 陣の座標(半径1)を、画面の px にする */
  const onFloor = (x, y, t) => { const [u, v] = pos(t), z = wide(t) / 2; return ground(u + x * z, v - y * z); };
  const wash = s.decal({cell: pos(T0), size, layer, frag: WASH, u: {k: 0, open: 0, th: -1, dark, hot: power * fit, seed, ...tone}});
  const spill = s.decal({cell: pos(T0), size: size * 2.2, layer, frag: SPILL, u: {A: plate(s, '舵輪', cls).A, ang: 0, k: 0, reach: 0, ...tone}});
  const rings = RINGS.filter(o => cls || o.name !== '潮').map((o, i) => {       // 小さい陣では波の輪を外して、そのぶん紋を大きくする
    const disc = o.name === '紋', wavy = o.name === '潮', P = plate(s, disc ? emblem : o.name, cls);
    const big = disc ? crest * (cls ? 1 : 1.34) : wavy ? crest : 1, colors = disc || wavy ? crestTones(pal1, pal2, base) : tone;
    const m = s.material(LAYER + 'vec4 fx(vec2 p){return inked(p);}', {...uniformsOf(P, colors, seed * 1.7 + i * 2.3, disc ? 1 : 0), sc: P.R * big});
    const arrive = t => o.twist * (1 - easeOut(seg(t, T0, T0 + build * 1.5)));
    const ang = disc ? t => uprightAt(pos(t)) * .75 - spin * arrive(t)          // 紋は回さず、画面の上を向ける
      : t => spin * (seed + i + (whirl ? o.w * whirled(t, T0, HIT, whirl) - arrive(t) : o.w * turned(t, T0, build, HIT) - arrive(t) + o.kick * blast(t - HIT, 3.4)));
    return {name: o.name, P, big, ang, mesh: s.put(wash.mesh.geometry, m, layer), u: s.bind(m), ...schedule(o, T0, build, off, T1)};
  });
  const wheel = rings.find(G => G.name === '舵輪'), words = rings.find(G => G.name === '文字'), chart = rings.find(G => G.name === '海図');
  const veils = curtain ? [{weight: 1.7, ...curtainMesh(s, 0, layer, {seed, ...tone})}, {weight: .60, ...curtainMesh(s, PI, 'front', {seed, ...tone})}] : [];
  const wave = ripple ? s.decal({cell: pos(T0), size: size * 2.4, layer: 'warp', blend: s.blend.ADD, u: {R: 0, k: 0}, frag: RIPPLE}) : null;
  const threads = floor(26 * gather * clamp((HIT - T0) / .9, .5, 2.2)), rt = rng(seed * 31 + 7);
  const arcs = Array.from({length: threads}, (_, i) => {
    const end = HIT - .15 - rt() * .10, life = min(.42 + rt() * .34, max(.16, end - T0));
    return {
      life, tb: mix(T0 - .05, max(T0 - .05, end - life), (i + rt()) / threads),
      a0: rt() * TAU, w: -spin * (1.9 + rt() * 1.6), high: (70 + rt() * 230) * tall,      // 来る角、回り込む角、来る高さ
      r0: 1.02 + rt() * .42, r1: .30 + rt() * .45,                                        // 始まりと終わりの半径(陣の半径の割合)
      z: (3 + rt() ** 2 * 7) * mix(.7, 1, fit), c: pals[i % 3 ? 0 : 1],                   // 太さ、色
    };
  });
  const swirl = threads ? s.ribbon({max: threads * 20, frag: THREAD}) : null;
  const arcAt = (o, t) => {
    const k = (t - o.tb) / o.life; if (k <= 0 || k >= 1) return [];
    const p = [], tail = .34 * min(1, k * 3), g = 1.5 * sin(PI * k) ** .6;
    for (let i = 0; i <= 14; i++) {
      const q = clamp(k - tail * (1 - i / 14)) ** 1.35, R = mix(o.r0, o.r1, q), a = o.a0 + o.w * q;
      const [x, y] = onFloor(R * cos(a), R * sin(a), t);
      p.push([x, y - o.high * (1 - q) ** 1.6]);
    }
    return [{p, w: q => o.z * (.25 + 1.1 * q ** 1.4) * 1.6, c: [...hue(o.c, .75 - .5 * k).map(v => v * g), g]}];
  };
  const born = (G, q, tb) => { const a = G.ang(tb), c = cos(a), n = sin(a), z = wide(tb) / 2; return [(q.x * c - q.y * n) * z, (q.x * n + q.y * c) * z]; };
  const where = (b, t) => { const [u, v] = pos(t); return ground(u + b[0], v - b[1]); };
  const kit = names => ({ring: dealer(rings, names), pals, born, where});
  sparks(s, 180 * many, seed * 31 + 1, kit(['舵輪', '舵輪', '文字', '羅針', '舵輪', '紋']));
  flakes(s, 760 * many, seed * 31 + 3, {...kit(['舵輪', '文字', '舵輪', '羅針', '海図', '文字', '潮', '紋']), until: T1, rise: tall, size: 18 * mix(.8, 1.25, clamp(tall - .5))});
  const calm = kit(['文字', '羅針', '舵輪', '海図']);
  s.particles(floor(80 * many * clamp((HIT - T0 - build) * 2.5, 0, 2.5)), seed * 31 + 6, (r, i) => {
    const G = calm.ring(i), q = spotOn(r, G, pals), life = .5 + r() * .5, from = T0 + build * .7, tb = mix(from, max(from, HIT - .15), r()), b = born(G, q, tb);
    const up = (60 + r() * 120) * tall, z = 4 + r() ** 3 * 9, f0 = r() * TAU;
    return t => {
      const e = t - tb, k = e / life; if (e < 0 || k > 1) return null;
      const [x, y] = where(b, t);
      return {
        x: x + sin(e * 5 + f0) * 6, y: y - up * e * (.5 + e),
        size: z, wide: z * (.4 + .6 * abs(cos(e * 7 + f0))), spin: f0 + e * 3,
        color: hue(q.c, .2 + .8 * k), gain: 1.6 * sin(PI * k),
      };
    };
  }, {frag: LEAF});
  const jump = kit(['舵輪', '舵輪', '文字', '羅針']);
  s.particles(floor(260 * many * min(1, power)), seed * 31 + 2, (r, i) => {
    const G = jump.ring(i), q = spotOn(r, G, pals), b = born(G, q, HIT), tb = HIT + hypot(q.x, q.y) * .06, life = .35 + r() * .65;
    const out = .25 + r() * .8, up = (130 + r() * r() * 520) * tall, z = 3 + r() * r() * 11;
    return t => {
      const e = t - tb, k = e / life; if (e < 0 || k > 1) return null;
      const [x, y] = where(b, t), [ox, oy] = where([0, 0], t), f = blast(e, 5) / 5;
      return {
        x: x + (x - ox) * out * f * 3, y: y + (y - oy) * out * f * 3 - up * f * 2 + 230 * e * e,
        size: z * (1 - k * .5) + 6, wide: z * (1 - k * .5), stretch: 2.6,
        color: hue(q.c, k), gain: 2.6 * (1 - k),
      };
    };
  }, {frag: STREAK});
  s.particles(8, seed * 31 + 5, (r, i) => {
    const [G, n, a0, R] = i < 3 ? [wheel, 3, .5, ROPE] : i < 6 ? [words, 3, 1.4, .735] : [chart, 2, .3, .678], z = (i < 3 ? 74 : 46) * tall;
    return t => {
      if (t < G.a || t > G.b + .10) return null;
      const a = a0 + (i % 3 % n + min(1, 1.1 * stroke(seg(t, G.a, G.b)))) * TAU / n, [x, y] = where(born(G, {x: R * cos(a), y: R * sin(a)}, t), t);
      return {x, y, size: z, spin: 0, color: hue(pal1, .45), gain: 1.5 * smooth(seg(t, G.a, G.a + .04)) * (1 - smooth(seg(t, G.b - .04, G.b + .10)))};
    };
  }, {frag: GLINT});
  const knot = (i, t) => where(born(wheel, {x: ROPE * cos(i * TAU / 8), y: ROPE * sin(i * TAU / 8)}, t), t);
  s.particles(8, seed * 31 + 4, (r, i) => {
    const tb = mix(wheel.a, wheel.b, .25 + r() * .7), z = (58 + r() * 46) * tall;
    return t => {
      const e = t - tb, h = t - HIT - .04; if (e < 0 || t > wheel.c) return null;
      const g = 1.5 * exp(-e * 7) + (h > 0 ? 2.4 * power * exp(-h * 5) : 0); if (g < .02) return null;
      const [x, y] = knot(i, t); return {x, y, size: z * (.6 + .4 * min(1, g)) * (h > 0 ? 1.6 : 1), spin: 0, color: pal1.core, gain: g};
    };
  }, {frag: GLINT});
  let warm = true;                                                              // 最初の1回だけ、全部を見えない濃さで描いて、絵と式を先に送る(出る瞬間に引っかからない)
  s.tick(t => {
    const on = t >= T0 && t < T1, th = t - HIT, lit = th > 0;
    wash.on = on || warm; spill.on = on && th < .9 || warm; if (wave) wave.on = lit && th < .55 || warm;
    for (const G of rings) { const live = t >= G.a && t < G.e; G.mesh.visible = live || warm; G.u.fade = live ? 1 : 0; }
    for (const q of veils) q.mesh.visible = on && lit && th < .8 && power > 0 || warm;
    warm = false;
    if (swirl) { if (on) swirl.draw(arcs.flatMap(o => arcAt(o, t))); else swirl.mesh.visible = false; }
    if (!on) return;
    const [u, v] = pos(t), z = wide(t), hush = lit ? 1 : 1 - .40 * smooth(seg(t, HIT - .20, HIT - .03));       // 当たりの直前に、一度暗く静かにする
    wash.move(u, v, z);
    wash.u.th = th; wash.u.open = easeOut(seg(t, T0, T0 + build)); wash.u.k = hush * (1 - smooth(seg(t, off, mix(off, T1, .9))));
    if (spill.on) {
      const faint = .15 * smooth(seg(t, T0 + build * .3, T0 + build * 1.2)) * (lit ? 1 - seg(th, .4, .9) : hush);
      const burst = lit ? power * mix(.6, 1, fit) * exp(-th * 4.2) * (1 - seg(th, .6, .9)) : 0;
      spill.move(u, v, z * 2.2); spill.u.ang = wheel.ang(t); spill.u.reach = lit ? .60 * blast(th + .02, 16) : .30; spill.u.k = faint + burst;
    }
    if (lit) for (const q of veils) if (q.mesh.visible) {
      q.set((x, y) => onFloor(x, y, t), 330 * tall * curtain);
      q.u.k = blast(th + .015, 12) * (1 - smooth(seg(t, off, mix(off, T1, .9))));
      q.u.glow = q.weight * power * exp(-th * 4.6) * (1 - seg(th, .5, .8));
    }
    if (lit && wave?.on) {
      wave.move(u, v, size * 2.4);
      wave.u.R = .10 + .86 * blast(th, 5.5);
      wave.u.k = min(12, size * 1.05) * ripple * min(1, power) * (1 - seg(th, .05, .55)) ** 1.5;
    }
    for (const G of rings) { drive(G.u, G, t, HIT); G.u.hot = power * fit; G.u.k = hush * (lit ? mix(1, .86, seg(th, .2, 1)) : 1); }
  });
  return {point: (r, a, t) => onFloor(r * cos(a), r * sin(a), t), knot};
}
const LEAVES = [
  {name: '舵輪', h: 0, throw: .10, in: [0, .60], out: [.10, 1], w: .5, twist: 1.1, kick: 1.0},
  {name: '文字', h: .10, throw: .55, in: [.12, .72], out: [.05, .85], w: -.7, twist: -.9, kick: -1.2},
  {name: '羅針', h: .20, throw: 1.15, in: [.30, .90], out: [0, .70], w: .35, twist: .8, kick: 1.6},
  {name: '紋', h: .30, throw: 1.9, in: [.40, 1], out: [0, .60], w: 0, twist: .7, kick: 0, big: 1.38},
];
const REACH = 2.3, EYE = 5;                                                     // 板の広さ(陣の半径の何倍か)、見る目までの遠さ
/** 画面の点を、傾いた面の座標にする(遠近あり)。nn uu vv は面の正面、右、上。h は面の奥行き */
const TURNED = `vec2 plane(vec2 q){
  q*=${REACH.toFixed(2)};vec3 c=vec3(0.,0.,${EYE.toFixed(1)}),d=vec3(q,0.)-c;
  float k_=(h-dot(nn,c))/dot(nn,d);vec3 X=c+d*k_;
  return vec2(dot(X,uu),dot(X,vv))/grow;}`;
const AURA = TURNED + `vec4 fx(vec2 p){
  p=plane(p);float r=length(p);vec2 d=p/max(r,1e-3);
  float ray=noise(d*6.+seed+t*.2),fine=pow(noise(d*30.-t*.35+seed),2.6),hair=pow(noise(d*85.+t*.5+seed),4.),heat=step(0.,th)*exp(-max(th,0.)*6.)*hot;
  float body=smoothstep(.98,.2,r),rim=(fine*.8+hair*1.5)*pow(smoothstep(1.02+(.35+.9*heat)*ray,.80,r),1.6)*smoothstep(.6,.9,r);
  vec3 c=b0*body*.30+mix(g2,g1,smoothstep(.85,1.25,r))*rim*(.45+2.3*heat)+(g1*exp(-r*r*4.)*.35+g2*exp(-r*r*16.)*.7)*heat;
  return vec4(c*k,(body*.60+min(rim*(.25+.9*heat),.5))*k);}`;
/** 画面の点、t => 点、駒 のどれでも、t => 点 にする */
const pointFn = a => typeof a === 'function' ? a : a.foot ? () => a.at : () => a;
/**
 * 立った魔法陣。使う側の手元や、敵の頭上に浮く。4枚の輪が奥行きに離れて重なり、
 * HIT で紋から順に、向いた先へはじけ飛んで箔になる。引数は、ファイルの先頭の表を見る。
 * 返り値の front(t) は、撃つ物を出す場所(画面の px)
 */
function seal(s, {
  at: spot, to, 向き = 0, tilt = .92, away = 88, lay = false, high = 190, size = 270,
  emblem = '軸', pal1 = PAL.金, pal2 = PAL.海, base, layer = 'front',
  T0 = 0, HIT = .9, T1 = HIT + .75, draw = .45, spin = 1, power = 1, amount = 1, seed = 1,
} = {}) {
  const here = pointFn(spot), aim = to && pointFn(to), scale = spot.foot ? () => spot.k : () => 1, facing = typeof 向き === 'function' ? 向き : () => 向き;
  const cls = size < 460 ? 0 : size < 900 ? 1 : 2, tone = tones(pal1, pal2, base), pals = [pal1, pal2], build = min(draw, (HIT - T0) * .8), front = lay ? -1 : 1;   // 寝かせた陣は、下へ撃つ
  /** 時刻 t の陣の置き方。nn が正面、uu が右、vv が上(画面の右が x、上が y、手前が z)。x y R は中心と半径の px */
  const pose = t => {
    const [x, y] = here(t), k = scale(), q = aim?.(t), a = lay ? PI / 2 : q ? atan2(y - q[1], q[0] - x) : facing(t), e = lay ? .84 : tilt;
    const nn = [cos(a) * sin(e), sin(a) * sin(e), cos(e)], d = hypot(-nn[0] * nn[1], 1 - nn[1] ** 2, -nn[2] * nn[1]) || 1;
    const vv = [-nn[0] * nn[1] / d, (1 - nn[1] ** 2) / d, -nn[2] * nn[1] / d];
    const uu = [vv[1] * nn[2] - vv[2] * nn[1], vv[2] * nn[0] - vv[0] * nn[2], vv[0] * nn[1] - vv[1] * nn[0]];
    return {nn, uu, vv, x: lay ? x : x + cos(a) * away * k, y: lay ? y - high * k : y - sin(a) * away * k, R: size / 2 * k};
  };
  let lastT, last; const now = t => t === lastT ? last : (lastT = t, last = pose(t));
  /** 面の座標(半径1)と奥行きを、画面の px にする */
  const onPlane = (P, u, v, h) => { const [X, Y, Z] = [0, 1, 2].map(i => P.nn[i] * h + P.uu[i] * u + P.vv[i] * v), k = EYE / (EYE - Z) * P.R; return [P.x + X * k, P.y - Y * k]; };
  const grown = t => mix(.82, 1, easeOut(seg(t, T0, T0 + build))) + .30 * blast(t - HIT, 11);
  const P0 = pose(T0), turnedU = {h: 0, grow: 1, nn: P0.nn, uu: P0.uu, vv: P0.vv};
  const aura = s.quad({size: 10, layer, frag: AURA, u: {...turnedU, k: 0, th: -1, hot: power, seed, ...tone}});
  const leaves = LEAVES.map((o, i) => {
    const disc = o.name === '紋', P = plate(s, disc ? emblem : o.name, cls), big = o.big ?? 1, arrive = t => 1 - easeOut(seg(t, T0, T0 + build * 1.5));
    const colors = disc ? crestTones(pal1, pal2, base) : tone, u = {...uniformsOf(P, colors, seed * 1.9 + i * 2.1, disc ? 1 : 0), ...turnedU, sc: P.R * big, hot: .85 * power, cool: 5};
    const q = s.quad({size: 10, layer, frag: LAYER + TURNED + 'vec4 fx(vec2 p){return inked(plane(p));}', u});
    return {name: o.name, throw: o.throw, P, big, q, ...schedule(o, T0, build, HIT + .02, T1),
      ang: t => spin * (disc ? -o.twist * arrive(t) : seed + i * 2 + o.w * turned(t, T0, build, HIT) - o.twist * arrive(t) + o.kick * blast(t - HIT, 5)),
      depth: t => front * (o.h * (1 + .5 * arrive(t)) + o.throw * min(1, power) * blast(t - HIT, 9))};
  });
  const born = (G, q, tb) => { const a = G.ang(tb), c = cos(a), n = sin(a), g = grown(tb); return [(q.x * c - q.y * n) * g, (q.x * n + q.y * c) * g, G.depth(tb)]; };
  const where = (b, t) => onPlane(now(t), ...b), kit = names => ({ring: dealer(leaves, names), pals, born, where, layer}), small = Math.sqrt(size / 270);
  sparks(s, 80 * amount, seed * 37 + 1, {...kit(['舵輪', '文字', '羅針']), size: 7, kick: 130});
  flakes(s, 260 * amount, seed * 37 + 3, {...kit(['舵輪', '舵輪', '文字', '羅針', '舵輪', '紋', '文字']), size: 13, long: .7, rise: .5});
  s.particles(floor(170 * amount * min(1, power)), seed * 37 + 2, (r, i) => {
    const G = leaves[i % 4], q = spotOn(r, G, pals), b = born(G, q, HIT), v = (420 + r() ** 2 * 2000) * small, yaw = (r() - .5) * .9, life = .22 + r() * .42, z = 4 + r() * r() * 12;
    return t => {
      const e = t - HIT, k = e / life; if (e < 0 || k > 1) return null;
      const P = now(t), [x, y] = onPlane(P, ...b), [ox, oy] = onPlane(P, 0, 0, 0), l = front * hypot(P.nn[0], P.nn[1]) || 1, fx = P.nn[0] / l, fy = -P.nn[1] / l, f = blast(e, 5) / 5 * v;
      const dx = fx + (x - ox) / P.R * .55 + yaw * fy, dy = fy + (y - oy) / P.R * .55 - yaw * fx;
      return {x: x + dx * f, y: y + dy * f + 120 * e * e, size: z + 8, wide: z * (1 - .5 * k), stretch: 2.8, color: hue(q.c, k), gain: 2.8 * (1 - k)};
    };
  }, {layer, frag: STREAK});
  let warm = true;
  s.tick(t => {
    const on = t >= T0 && t < T1, th = t - HIT, lit = th > 0;
    aura.on = on || warm; for (const G of leaves) { const live = t >= G.a && t < G.e; G.q.on = live || warm; G.q.u.fade = live ? 1 : 0; }
    warm = false;
    if (!on) return;
    const P = now(t), g = grown(t), hush = lit ? 1 : 1 - .3 * smooth(seg(t, HIT - .16, HIT - .02));
    const put = q => { q.set(P.x, P.y, P.R * 2 * REACH); q.u.nn = P.nn; q.u.uu = P.uu; q.u.vv = P.vv; };
    put(aura); aura.u.grow = g; aura.u.th = th; aura.u.k = smooth(seg(t, T0, T0 + build * .7)) * hush * (lit ? (1 - seg(th, 0, (T1 - HIT) * .7)) ** 1.5 : 1);
    for (const G of leaves) if (G.q.on) { put(G.q); drive(G.q.u, G, t, HIT); G.q.u.h = G.depth(t); G.q.u.grow = g * (1 + .22 * G.throw * blast(th, 7)); G.q.u.k = hush; }
  });
  return {front: t => onPlane(pose(t), 0, 0, .4 * front)};
}

return { EMBLEMS, flatView, sigil, seal };
};
