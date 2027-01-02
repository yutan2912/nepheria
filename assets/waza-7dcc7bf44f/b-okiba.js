// 試す/enshutsu/utsusu.mjs が、VFX支部の「置き場」から作った。ここは直さない
export default (yobu) => {
const {W, H} = yobu("画面");
const M0 = [84.991431, -32.45757, 404.222325, 8.909343, 50.46369, 15.471379, -0.002118, -0.011282], NONE = [0, 0];
const still = {M: M0, T: null, tr: [1, 0, 0, 0, 1, 0], flip: false, spin: 0, head: [1, 0], slip: {A: NONE, C: NONE, D: NONE}, bySelf: false, water: null, foes: {}, ends: {}, charge: {}, own: q => q};        // 元の置き場
let here, M, T, flip, spin, head, slip, MR = M0;        // MR 本当の盤の式。board() で替える。何もしなければ見本の盤
/** シェーダーに渡す盤の数字。CELL か REAL を使う時に要る。舞台の material() は自動で足す。自分で ShaderMaterial を作る時は uniforms に ...BOARD と書く
 *  数字を式の文字列に焼き込まない訳: アプリではカメラが回り、同じ技が何度も別の場所で出る。読み込みは1回だけなので、焼き込むと2回目も前の場所に出る */
const BOARD = {bdM: {value: M0}, bdB: {value: M0}, bdT: {value: still.tr}, bdF: {value: 0}, bdN: {value: [0, 1]}};
const use = p => { here = p; ({M, T, flip, spin, head, slip} = p); BOARD.bdM.value = M; BOARD.bdT.value = p.tr; BOARD.bdF.value = flip ? 1 : 0; };
use({...still});
const by = (m, u, v) => { const w = m[6] * u + m[7] * v + 1; return [(m[0] * u + m[1] * v + m[2]) / w, (m[3] * u + m[4] * v + m[5]) / w]; }, at0 = (u, v) => by(M0, u, v), atR = (u, v) => by(MR, u, v);        // at0 見本の盤、atR 本当の盤
/** マスの座標を画面の px にする(盤の遠近どおり)。1マスの真ん中は x.5 */
const ground = (u, v) => { const w = M[6] * u + M[7] * v + 1; return [(M[0] * u + M[1] * v + M[2]) / w, (M[3] * u + M[4] * v + M[5]) / w]; };
/** 画面の px をマスの座標にする */
const cellOf = (x, y) => { const a = M[0] - M[6] * x, b = M[1] - M[7] * x, c = M[3] - M[6] * y, d = M[4] - M[7] * y, e = x - M[2], f = y - M[5], D = a * d - b * c; return [(e * d - b * f) / D, (a * f - e * c) / D]; };
/** シェーダーに足す文字列。`${CELL}` を frag の先頭に入れると、cellAt() で今の画素のマス、cellOf(px)、groundOf(マス) が使える(px は左上が原点) */
const CELL = `
uniform float bdM[8];
vec2 cellOf(vec2 q){float a=bdM[0]-bdM[6]*q.x,b=bdM[1]-bdM[7]*q.x,c=bdM[3]-bdM[6]*q.y,d=bdM[4]-bdM[7]*q.y,e=q.x-bdM[2],f=q.y-bdM[5],D=a*d-b*c;return vec2(e*d-b*f,a*f-e*c)/D;}
vec2 groundOf(vec2 g){float w=bdM[6]*g.x+bdM[7]*g.y+1.;return vec2(bdM[0]*g.x+bdM[1]*g.y+bdM[2],bdM[3]*g.x+bdM[4]*g.y+bdM[5])/w;}
vec2 cellAt(){return cellOf(vec2(gl_FragCoord.x,1080.-gl_FragCoord.y));}
`;
/** 高さのある物を頂点から組むシェーダーに足す。boardOf(技の中のマス) → 画面の px(x,y)、そこでの大きさの倍率(z)、奥から手前への順(w。見本の盤では行の数) */
const REAL = `
uniform float bdB[8],bdT[6],bdF;uniform vec2 bdN;
vec4 boardOf(vec2 g){vec2 r=vec2(bdT[0]*g.x+bdT[1]*g.y+bdT[2],bdT[3]*g.x+bdT[4]*g.y+bdT[5]);float d=1.+bdB[6]*r.x+bdB[7]*r.y;vec2 q=vec2(bdB[0]*r.x+bdB[1]*r.y+bdB[2],bdB[3]*r.x+bdB[4]*r.y+bdB[5])/d;return vec4(bdF>.5?1920.-q.x:q.x,q.y,length((vec2(bdB[0],bdB[3])-q*bdB[6])/d)/97.4,dot(r,bdN));}
`;
/** そのマスでの、1マスの横の長さ(px) */
const cellPx = (u, v) => {        // 1コマに何万回も呼ばれるので、配列を作らずに計算する
  if (T) [u, v] = T(u, v); const a = u + .5, b = u - .5, p = MR[6] * a + MR[7] * v + 1, q = MR[6] * b + MR[7] * v + 1, x = (MR[0] * a + MR[1] * v + MR[2]) / p - (MR[0] * b + MR[1] * v + MR[2]) / q, y = (MR[3] * a + MR[4] * v + MR[5]) / p - (MR[3] * b + MR[4] * v + MR[5]) / q; return Math.sqrt(x * x + y * y);
};
/** 床から z px 浮いた点の画面の px を、頂点の配列 A の k 番目から [x, y] と書く。網を毎コマ動かす時に、ground() の代わりに使う(速い) */
const groundInto = (A, k, u, v, z = 0) => { const w = M[6] * u + M[7] * v + 1; A[k] = (M[0] * u + M[1] * v + M[2]) / w; A[k + 1] = (M[3] * u + M[4] * v + M[5]) / w - z; };
/** 画質。'合格' は合格の見た目(1コマを何枚にも割って重ね、速い物のぶれを滑らかにする)。何も呼ばなければこれ。'軽い' は、アプリでその場で動かす時(重ねる枚数を2〜4枚にし、重い雲、海、王冠は粗めに描いて引き伸ばす)。
 *  頁では ?画質=軽い。技を読み込む前に決める(途中で変えたら読み込み直す)。前の呼び名の '動画'(=合格)と '高'(=軽い)も通じる */
let level = '合格';
const quality = v => { level = v; };
const live = () => level === '軽い' || level === '高';
/** 技が「1コマを n 枚に割る」と決めた数を、画質に合わせて減らす */
const sub = n => live() ? Math.max(2, Math.min(4, Math.round(n / 3))) : n;
/** 重ねる枚数を減らした時に、ぶれの幅に掛ける数。枚数だけ減らすと、速い物の写しが離れて並び、ノコギリの歯に見える */
const tight = n => live() ? Math.min(1, 2.2 * sub(n) / n) : 1;
const RAW = {A: {at: [668, 503], cell: [5.5, 8.5]}, B: {at: [562, 300], cell: [3.5, 5.5]}, C: {at: [1256, 571], cell: [11.5, 8.5]}, D: {at: [1412, 395], cell: [12.5, 5.5]}};
/** マスに立つ駒の、丸の中心(px)と大きさの倍率 */
const stand = (u, v) => { const [x, y] = ground(u, v), k = cellPx(u, v) / 97.4; return {x, y: y - 51 * k, k}; };
/** 本当の盤を渡す(アプリのカメラ)。m は、マス(列,行) → 画面の px の式。8つの数で、x = (m0 u + m1 v + m2) / (m6 u + m7 v + 1)、y = (m3 u + m4 v + m5) / (m6 u + m7 v + 1)
 *  カメラが動いた時は、place() の前に呼ぶ。演出の途中では替えない。太さや高さは1マスが約97pxのつもりで決めてあるので、寄せ引きした式は view() でそろえてから渡す */
function board(m = M0) {
  MR = m; BOARD.bdB.value = m; if (m === M0) { BOARD.bdN.value = [0, 1]; return; }
  const down = k => { const D = k[6] * 8 + k[7] * 8 + 1, [x, y] = by(k, 8, 8), a = (k[0] - k[6] * x) / D, b = (k[1] - k[7] * x) / D, c = (k[3] - k[6] * y) / D, d = (k[4] - k[7] * y) / D, n = Math.sign(a * d - b * c); return Math.atan2(a * n, -b * n); }, r = down(m) - down(M0) + Math.PI / 2;
  BOARD.bdN.value = [Math.cos(r), Math.sin(r)];
}
/** 寄せ引きのある盤の式 m を、マス(u,v) の辺りで1マスが約97pxになる式にそろえる。{m: board() に渡す式, k, x, y}。1920×1080 の canvas は、画面の (x, y) から 1/k の大きさで重ねる */
const view = (m, u, v) => { const [x, y] = by(m, u, v), p = by(m, u + .5, v), q = by(m, u - .5, v), k = 97.4 / Math.hypot(p[0] - q[0], p[1] - q[1]), X = 960 - x * k, Y = 600 - y * k, g = i => m[6 + i] ?? 1; return {m: [m[0] * k + X * g(0), m[1] * k + X * g(1), m[2] * k + X, m[3] * k + Y * g(0), m[4] * k + Y * g(1), m[5] * k + Y, m[6], m[7]], k, x: x - 960 / k, y: y - 600 / k}; };
/** 駒の置き場を変える。技の中のマス(A0 術者、C0 相手)を、本当のマス(A、C)へ写す。相手の居ない技は A0 と A だけ。元の置き場と付け方は 置き場.js
 *  技を出すたびに、stage() の前に呼ぶ。何も渡さないと元の置き場に戻る。技の側は、置き場の計算を build(s) の中でする(読み込み時にすると、2回目も前の場所に出る)
 *  ・相手が画面の左に居る時は、左右を返した「鏡の世界」で描いて、仕上げで返す。技はいつも、相手が右に居るつもりで書いてよい。駒の字は裏返らない
 *  ・turn: true  飛ばす技、走る技。相手の向きへ、床ごと回す
 *  ・base: 'C'   落とす技、生える技。相手(場所)を元にして床を動かし、術者の駒の方をずらす。付けない時は術者を元にする
 *  ・water: [[列,行],…]  本当の潮溜まりのマス(真ん中は .5)。渡すと、始めから水がある技(引き綱、リクリース、ヴェイドロディス、スーリマス)が、その場所と形に合わせる。渡さなければ見本の水を描く
 *  ・C, D: [列,行]  敵の本当のマス。居ない時は null(その敵に関わる絵を出さない)。渡さなければ見本の敵を描く(D は C に付いて動く)
 *  ・foes: [[列,行],…]  マスを狙う技(置き場.js の spot。干潟の玉座、一滴の宣戦、リクリース)で、そこに居る敵のマス。2体まで描く。居なければ []。この3本の C は、敵でなく狙ったマス(リクリースは着くマス)
 *  ・E, F: [列,行]  3体目と4体目の敵。居なければ渡さない
 *  ・charge: {C: 数, D: 数, E: 数, F: 数}  技の前に受けていた[帯電]。印と、[帯電]で起きる事を、これに合わせる。渡さなければ見本のまま
 *  ・to: [列,行] か {C: [列,行], D: [列,行]}  敵が動いた先のマス(引き綱、螺旋瀑)。渡さなければ2マス引く
 *  ・遠さの違いは、駒だけを動かす。駒の at、cellAt、foot を読んでいる物は付いて来る。技が自分で置く時は away() か toward() を呼ぶ */
function place(o) {
  if (!o) return use({...still});
  const {A0, C0, D0, A, C, D, turn, base, spot, foes, water = null, to, charge} = o, two = !!(C0 && C), {atan2, cos, sin, hypot} = Math, flip = two && atR(...C)[0] < atR(...A)[0] - 1, f = flip ? -1 : 1, P1 = base === 'C' && two ? C : A;
  const side = MR === M0 || (turn && two) ? 0 : [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2, p = atR(...P1), q = atR(P1[0] - sin(a) * .5, P1[1] + cos(a) * .5); return [(q[1] - p[1]) / hypot(q[0] - p[0], q[1] - p[1]), a]; }).sort((a, b) => b[0] - a[0])[0][1];
  const r = turn && two ? atan2(C[1] - A[1], C[0] - A[0]) - atan2(C0[1] - A0[1], (C0[0] - A0[0]) * f) : side, c = cos(r), n = sin(r), [P0, P] = base === 'C' && two ? [C0, C] : [A0, A];
  const a = c * f, b = -n, g = n * f, h = c, x = P[0] - a * P0[0] - b * P0[1], y = P[1] - g * P0[0] - h * P0[1];        // 本当のマス = [a u + b v + x, g u + h v + y]
  const row = (p, q, k) => [p * a + q * g, p * b + q * h, p * x + q * y + k], w = row(MR[6], MR[7], 1), X = row(MR[0], MR[1], MR[2]).map((v, i) => flip ? W * w[i] - v : v), Y = row(MR[3], MR[4], MR[5]);
  const next = {...still, flip, tr: [a, b, x, g, h, y], T: (u, v) => [a * u + b * v + x, g * u + h * v + y], M: [X[0], X[1], X[2], Y[0], Y[1], Y[2], w[0], w[1]].map(v => v / w[2]), water, charge: charge ?? {}}; use(next);
  const back = q => { const p = q[0] - P[0], o = q[1] - P[1]; return [P0[0] + f * (c * p + n * o), P0[1] + c * o - n * p]; }, own = q => q && back(q), end = Array.isArray(to) ? {C: to} : to ?? {};
  next.foes = foes ? {C: own(foes[0] ?? null), D: own(foes[1] ?? null)} : {C: spot ? undefined : own(C), D: own(D)}; next.ends = {C: own(end.C), D: own(end.D)}; for (const n of ['E', 'F']) if (o[n]) { next.foes[n] = own(o[n]); next.ends[n] = own(end[n]); } next.umi = o.umi; next.own = back; for (const n of ['E', 'F']) if (o[n]) next.foes[n] = own(o[n]);
  if (!two) return;
  const vA = back(A), vC = back(C), d = hypot(vC[0] - vA[0], vC[1] - vA[1]) || 1;
  const far = [vC[0] - C0[0], vC[1] - C0[1]]; next.slip = {A: [vA[0] - A0[0], vA[1] - A0[1]], C: far, D: D && D0 ? [next.foes.D[0] - D0[0], next.foes.D[1] - D0[1]] : far}; next.head = [(vC[0] - vA[0]) / d, (vC[1] - vA[1]) / d];
  const s0 = [at0(...A0), at0(...C0)], s1 = [ground(...vA), ground(...vC)], ang = ([p, q]) => atan2(q[1] - p[1], q[0] - p[0]); next.spin = ang(s1) - ang(s0); use(next);
}
/** 技の中のマス → 本当の盤のマス */
const real = (u, v) => T ? T(u, v) : [u, v];
/** 本当の盤のマス → 技の中のマス(real の逆) */
const inner = (u, v) => here.own([u, v]);
/** 敵('C' か 'D')が本当に居るマス(技の中のマス)。居ないと渡された時は null、渡されていない時は undefined(見本のまま)。build(s) の中で読む */
const foe = n => here.foes[n];
/** 技の中のマス(u,v) に、本当に水が湧くか。並びを渡されていない時は、どこでも湧く */
const umiAru = (u, v) => !here.umi || here.umi.has(real(u, v).map(Math.floor).join());
/** その敵が動いた先(技の中のマス)。渡されていない時は undefined */
const goal = (n = 'C') => here.ends[n];
/** その敵が、技の前に受けていた[帯電]の数。居ない敵は 0、渡されていない時は undefined(見本のまま) */
const charge = n => foe(n) === null ? 0 : here.charge[n];
/** 技の中のマス(u,v) に本当にある潮溜まりの、つながっているマス(本当の盤のマス。近い順に most まで)。corner: true で、斜めも隣として数える。水が無ければ []。place() に water を渡していない時は null */
const poolAt = (u, v, corner = false, most = 30) => {
  if (!here.water) return null;
  const key = p => Math.floor(p[0]) + ',' + Math.floor(p[1]), left = new Map(here.water.map(p => [key(p), p])), todo = [real(u, v)], got = [];
  while (todo.length && got.length < most) { const p = todo.shift(), c = left.get(key(p)); if (!c) continue; left.delete(key(p)); got.push(c); todo.push([p[0] + 1, p[1]], [p[0] - 1, p[1]], [p[0], p[1] + 1], [p[0], p[1] - 1]); if (corner) todo.push([p[0] + 1, p[1] + 1], [p[0] - 1, p[1] + 1], [p[0] + 1, p[1] - 1], [p[0] - 1, p[1] - 1]); }
  return got;
};
/** 本当にある潮溜まりを、つながっている塊ごとに、技の中のマス(真ん中は .5)で返す。床を回す技(turn)では使わない。place() に water を渡していない時は null */
const waters = () => {
  if (!here.water) return null;
  const left = new Map(here.water.map(p => { const q = here.own(p).map(v => Math.floor(v) + .5); return [q.join(), q]; })), out = [];
  while (left.size) { const todo = [left.values().next().value], got = []; while (todo.length) { const p = todo.pop(), k = p.join(); if (!left.has(k)) continue; left.delete(k); got.push(p); todo.push([p[0] + 1, p[1]], [p[0] - 1, p[1]], [p[0], p[1] + 1], [p[0], p[1] - 1]); } out.push(got); }
  return out;
};
/** fn の中で作る物を、本当の盤のマスで置く。斜めに撃つ技は床ごと回すので、潮溜まりだけは盤のマス目に沿わせる。fn の中のマスは、技の中のマスの代わりに本当の盤のマスで書く */
function onBoard(fn) {
  const own = here, m = flip ? [W * MR[6] - MR[0], W * MR[7] - MR[1], W - MR[2], ...MR.slice(3)] : MR;
  use({...still, M: m, T: (u, v) => [u, v], flip, water: own.water, board: {...BOARD, bdM: {value: m}, bdT: {value: still.tr}}}); try { return fn(); } finally { use(own); }
}
const self = () => { here.bySelf = true; here.sync?.(); };
/** 相手が、技の中の元の置き場から動いた分(マス)。build(s) の初めに呼ぶ。呼んだ技は、敵C と D を自分で置く(自動では動かなくなる) */
const away = () => { self(); return slip.C; };
/** 術者から相手への向き(技の中のマスで、長さ1)。元の置き場では [1, 0]。呼んだ技は、敵C と D を自分で置く */
const toward = () => { self(); return head; };
/** 「横は相手の方が+、縦は画面の上下」で書いた px のずれを、今の向きに合わせる。元の置き場では何も変えない */
const aim = (dx, dy = 0) => spin ? [dx * Math.cos(spin), dx * Math.sin(spin) + dy] : [dx, dy];
/** マス(u,v) に合わせて画面に決め打ちした px の点 [x,y] か箱 [x,y,幅,高さ] を、今の置き場に合わせる */
const fit = (u, v, b) => { if (!T) return b; const p = at0(u, v), q = ground(u, v), z = cellPx(u, v) / Math.hypot(...at0(u + .5, v).map((k, i) => k - at0(u - .5, v)[i])); return [q[0] + (b[0] - p[0]) * z, q[1] + (b[1] - p[1]) * z, b[2] * z, b[3] * z].slice(0, b.length); };
/** 誰がどこに居ても絵が変わらない塊(時刻だけで決まる物)を囲む印。囲んだ塊は、合格の画質で先に焼いて1本の動画にできる(tools/yaki.mjs)。焼いた絵が在る所では fn を呼ばずに動画を貼り、無い所では fn(s) をそのまま動かす
 *  na 塊の名(技の中で1つずつ) / o.at [列,行] 塊の足元のマス。床の絵は盤の傾きに、立つ絵は1マスの大きさに合わせて貼る / o.px [x,y] マスでなく画面の点で置く塊(空の雲など)。o.z で大きさ
 *  fn の中では、渡された s だけに部品を足す。駒、揺れ(shake)、暗さ(dim)、敵の数で変わる物は入れない。間に別の物を挟む時は [後ろを置く関数, 前を置く関数] を返す */
const yaku = (s, na, o, fn) => s.yaku ? s.yaku(na, o, fn) : fn(s);
/** 絵を描く白い紙(canvas)。技のファイルは document を直に触らず、これを使う */
const paper = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const lines = () => { const c = paper(W, H), g = c.getContext('2d'); g.fillStyle = '#0a0b16'; g.fillRect(0, 0, W, H); const path = p => { g.beginPath(); p.forEach(([u, v], i) => g[i ? 'lineTo' : 'moveTo'](...atR(u, v))); }; path([[0, 0], [16, 0], [16, 16], [0, 16]]); g.closePath(); g.fillStyle = '#2b2a33'; g.fill(); g.strokeStyle = '#17171d'; g.lineWidth = 2; for (let i = 0; i <= 16; i++) { path([[i, 0], [i, 16]]); g.stroke(); path([[0, i], [16, i]]); g.stroke(); } return c; };
const mean = c => { const s = document.createElement('canvas'); s.width = 16; s.height = 9; const g = s.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, 16, 9); const d = g.getImageData(0, 0, 16, 9).data; return [0, 1, 2].map(k => { let v = 0; for (let i = k; i < d.length; i += 4) v += d[i]; return v / (d.length / 4) / 255; }); };
/** 見本の盤の絵を読む間だけ、元の式に戻す */
const onRaw = fn => { const m = M, k = T, r = MR; M = MR = M0; T = null; try { return fn(); } finally { M = m; T = k; MR = r; } };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));        // a秒からb秒で 0→1
const mix = (a, b, x) => a + (b - a) * x;
const easeOut = x => 1 - (1 - x) ** 3, easeIn = x => x ** 3, smooth = x => x * x * (3 - 2 * x), back = x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
/** 0→1→0。a で出始め、b で満ち、c から消え始め、d で消える */
const env = (t, a, b, c, d) => smooth(seg(t, a, b)) * (1 - smooth(seg(t, c, d)));
/** 行き過ぎずに 0→1 へ近づく(k が大きいほど速い) */
const blast = (q, k = 6) => q <= 0 ? 0 : 1 - Math.exp(-q * k);
/** 種が同じなら同じ並びになる乱数。Math.random は使わない */
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const NOISE = `
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float ridge(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*(1.-abs(2.*noise(p)-1.));p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s/.9375;}
`;
const HOME = {
  引き綱: {A: [5.5, 8.5], C: [10.5, 8.5], turn: true},
  干潟の玉座: {A: [4.5, 8.5], C: [10.5, 8.5], base: 'C', spot: true},            // C は玉座の生える所
  一滴の宣戦: {A: [5.5, 8.5], C: [9.5, 8.5], base: 'C', spot: true},
  リクリース: {A: [3.5, 9.5], C: [11.5, 8.5], turn: true, spot: true},
  シュヴィトゥリース: {A: [5.5, 9.5], C: [9.8, 7.4]},
  錨を下ろせ: {A: [7.5, 10.5], C: [8.62, 10.5]},          // C は殴りに来て、当たる時に居る所(始まりは5マス先)
  グリアウスミス: {A: [5.5, 8.5], C: [11.5, 8.5], D0: [14.5, 5.9], turn: true},
  一片の閃き: {A: [5.5, 8.5], C: [11.5, 8.5], turn: true},
  'ユオダス・デベシス': {A: [4.5, 9.5], C: [10.5, 10.5], D0: [12.5, 11.5], base: 'C'},
  檣頭電光: {A: [6.5, 9.5], C: [11.5, 9.5]},
  スーリマス: {A: [2.4, 8.5], C: [9.5, 8.5], D0: [13.5, 4.5], turn: true},
  ヴェイドロディス: {A: [5.5, 9.5]},
  嵐芯: {A: [7.5, 9.5]},
  血潮の暴風域: {A: [7.5, 9.5]},
  シュティリス: {A: [7.5, 9.5]},
  螺旋瀑: {A: [8.5, 8.5]},
};
Object.assign(HOME, {
  ブリュレ: {A: [5.5, 8.5], C: [10.5, 8.5], base: 'C'},
  ユミドール: {A: [8.5, 8.5]},
  フロッタージュ: {A: [5.5, 8.5], C: [10.5, 8.5], base: 'C'},
  火に油: {A: [4.5, 8.5], C: [10.5, 8.5], base: 'C'},
  誘蛾灯: {A: [6.5, 8.5], C: [11.5, 8.5]},
  盾壁展開: {A: [8.5, 8.5], C: [10.5, 9.5]},
});
Object.assign(HOME, {
  久遠の狙撃手: {A: [3.5, 10.5], C: [6.5, 11.5], E: [9.5, 5.5], D: [14.5, 5.5]},
});
Object.assign(HOME, {
  瞬踏: {A: [5.5, 8.5], C: [9.5, 8.5], turn: true, spot: true},
  稲走り: {A: [6.5, 8.5], C: [8.5, 8.5], turn: true, spot: true},
  活力回復: {A: [8.5, 8.5]},
  刹那の完備: {A: [8.5, 8.5]},
  止血: {A: [5.5, 8.5], C: [9.5, 8.5]},
  湧き水: {A: [5.5, 8.5], C: [10.5, 8.5], base: 'C', spot: true},
  ツァラヴ: {A: [8.5, 8.5]},
  不在証明: {A: [8.5, 8.5]},
  金貨の雨: {A: [5.5, 8.5], C: [10.5, 8.5], base: 'C'},
  バッソ・コンティヌオ: {A: [8.5, 8.5]},
  マルカート: {A: [8.5, 8.5]},
  無拍子: {A: [8.5, 8.5]},
  走射連弓: {A: [5.5, 11.5], C: [10.5, 8.5]},
  リプリーザ: {A: [8.5, 8.5]},
  先回り: {A: [6.5, 8.5], C: [10.5, 8.5], turn: true},
  踏み換え: {A: [5.5, 8.5], C: [9.5, 8.5]},
  翻身: {A: [6.5, 8.5], C: [9.5, 8.5], turn: true, spot: true},
  手繰り寄せ: {A: [6.5, 8.5], C: [9.5, 8.5], turn: true},
  剛錨: {A: [8.5, 8.5]},
  制圧網: {A: [5.5, 8.5], C: [11, 8], base: 'C', spot: true},
  蹉跌: {A: [5.5, 8.5], C: [10.5, 8.5], base: 'C'},
  レイヴォルト: {A: [5.5, 8.5], C: [10.5, 8.5], base: 'C'},
  舌禍: {A: [6.5, 8.5], C: [9.5, 8.5], turn: true},
  帳消し: {A: [8.5, 8.5]},
  万灯: {A: [5.5, 8.5], C: [11.5, 8.5], base: 'C', spot: true},
  夜行: {A: [5.5, 8.5], C: [9.5, 8.5], turn: true, spot: true},
  夜行_戻り: {A: [9.5, 8.5], C: [5.5, 8.5], turn: true, spot: true},
  向かい風の矢: {A: [5.5, 8.5], C: [10.5, 8.5], turn: true},
  励磁: {A: [5.5, 8.5], C: [10.5, 8.5], base: 'C'},
  消光: {A: [5.5, 8.5], C: [10.5, 8.5], base: 'C'},
  虚実: {A: [5.5, 8.5], C: [10.5, 8.5], base: 'C'},
  虚実_反発: {A: [5.5, 8.5], C: [10.5, 8.5], base: 'C'},
  融雪掌: {A: [5.5, 8.5], C: [9.5, 8.5]},
  待宵: {A: [5.5, 8.5], C: [9.5, 8.5], base: 'C', spot: true},
  待宵_発動: {A: [8.5, 8.5]},
  返礼: {A: [5.5, 8.5], C: [9.5, 8.5]},
  返礼_報復: {A: [5.5, 8.5], C: [9.5, 8.5]},
  紙一重: {A: [8.5, 8.5]},
  その刃は届かない: {A: [8.5, 8.5]},
  エクストラ・ムロス: {A: [6.5, 8.5], C: [8.5, 8.5], turn: true, spot: true},
  アニモ: {A: [5.5, 8.5], C: [9.5, 8.5]},
  アニモ_解放: {A: [5.5, 8.5], C: [9.5, 8.5]},
  執拗な刃: {A: [8.5, 8.5]},
  鋭刃: {A: [8.5, 8.5]},
  鉄皮: {A: [8.5, 8.5]},
  利息: {A: [8.5, 8.5]},
  遅効性返報術: {A: [5.5, 8.5], C: [9.5, 8.5]},
  遅効性返報術_着: {A: [8.5, 8.5]},
  曳航の鉤縄: {A: [5.5, 8.5], C: [11.5, 8.5], turn: true},
  恩赦の鐘: {A: [5.5, 8.5], C: [9.5, 8.5]},
  クラボ: {A: [5.5, 8.5], C: [10.5, 8.5], base: 'C'},
  クラボ_起爆: {A: [5.5, 8.5], C: [10.5, 8.5], base: 'C'},
  スコルダトゥーラ: {A: [5.5, 8.5], C: [9.5, 8.5], turn: true},
  白羽の矢: {A: [4.5, 8.5], C: [13.0, 8.5], turn: true},
  ヘリオトロープ: {A: [9.2, 9.8], C: [7.4, 8.6]},
  鉄騎の進軍: {A: [5.5, 8.5], C: [8.5, 8.5], turn: true, spot: true},
  ブレシュ: {A: [5.0, 8.5], C: [10.5, 8.5], base: 'C', spot: true},
  裂紋: {A: [5.5, 8.5], C: [10.0, 8.5], turn: true},
  蝕刃の雫: {A: [5.5, 8.5], C: [11.0, 8.5], turn: true},
  逆巻く血潮: {A: [5.5, 8.5], C: [11.0, 8.5], turn: true},
  繚乱の紅: {A: [8.5, 8.5], C: [10.8, 7.6]},
  タネム: {A: [6.5, 8.5]},
  時を追い越す脈拍: {A: [6.5, 8.5]},
  結縛: {A: [5.5, 8.5], C: [10.5, 8.5], turn: true},
  柘榴の殻: {A: [6.5, 8.5], C: [11.0, 7.9], turn: true},
  簒奪の杯: {A: [5.5, 8.5], C: [11.0, 8.5], turn: true},
  嵐芯_探索者: {A: [5.5, 8.5], C: [9.5, 8.5]},
  嵐芯_命中: {A: [8.5, 8.5], C: [9.5, 8.5]},
  錨を下ろせ_探索者: {A: [8.5, 8.5], C: [9.5, 8.5]},
  ハープトワーフ: {A: [5.5, 8.5], C: [10.5, 8.5], turn: true},
  ハープトワーフ_帰還: {A: [5.5, 8.5], C: [11.5, 8.5], turn: true},
  地の骨格: {A: [5.5, 8.5], C: [9.5, 7.5], base: 'C', spot: true},
  貫く尖塔: {A: [5.5, 9.8], C: [10.5, 8.5], base: 'C'},
  石柱_壊れる: {C: [9.5, 8.5], A: [5.5, 8.5], base: 'C', spot: true},
  トリル・エクセキューション: {A: [7.5, 8.5], C: [10.0, 8.5], turn: true},
  呪文貫き: {A: [5.5, 8.5], C: [10.5, 8.5], base: 'C'},
});
const uchi = {use, get here() { return here; }, get flip() { return flip; }, get spin() { return spin; }, atR, BOARD};

return { BOARD, ground, cellOf, CELL, REAL, cellPx, groundInto, quality, live, sub, tight, stand, board, view, place, real, inner, foe, umiAru, goal, charge, poolAt, waters, onBoard, away, toward, aim, fit, yaku, paper, clamp, seg, mix, env, blast, rng, NOISE, HOME, uchi, easeOut, easeIn, smooth, back };
};
