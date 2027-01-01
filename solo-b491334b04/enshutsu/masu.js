// マスの写し方。技のファイルは、見本の盤(1920×1080)のマスの数で場所を書いている。それを、今の対戦の、実際の人のマスと、今の盤の向きに合わせて読み替える。
// 言葉: 見本 = 技のファイルに書いてあるマス。実際 = 対戦の盤のマス。1マスの真ん中は x.5
//  道の形  撃つ人→相手の線に沿って測る。撃つ人と相手のそばは大きさをそのまま、間だけを伸び縮みさせる
//  マスの形 回さず(90度ずつと裏返しだけ)、実際のマスへそのまま移す。留め(pin)のまわりで使う
const { hypot, abs, max, min, sqrt } = Math;
/** 見本の盤の、マス→画面 */
export const M0 = [84.991431, -32.45757, 404.222325, 8.909343, 50.46369, 15.471379, -0.002118, -0.011282];
export const kakeru = (M, u, v) => { const w = M[6] * u + M[7] * v + 1; return [(M[0] * u + M[1] * v + M[2]) / w, (M[3] * u + M[4] * v + M[5]) / w]; };
export const modosu = (M, x, y) => { const a = M[0] - M[6] * x, b = M[1] - M[7] * x, c = M[3] - M[6] * y, d = M[4] - M[7] * y, e = x - M[2], f = y - M[5], D = a * d - b * c; return [(e * d - b * f) / D, (a * f - e * c) / D]; };
/** その場所での、1マスの向き。[横1マスで動く px, 縦1マスで動く px] */
export const katamuki = (M, u, v) => { const w = M[6] * u + M[7] * v + 1, [x, y] = kakeru(M, u, v); return [[(M[0] - x * M[6]) / w, (M[3] - y * M[6]) / w], [(M[1] - x * M[7]) / w, (M[4] - y * M[7]) / w]]; };
/** 1マスの長さ(px)。盤が傾いていても縮まない向きで測る */
export const nagasa = (M, u, v) => { const [[a, b], [c, d]] = katamuki(M, u, v), s = a * a + b * b + c * c + d * d, D = a * d - b * c; return sqrt((s + sqrt(max(0, s * s - 4 * D * D))) / 2); };
const K0 = (() => { const a = kakeru(M0, 6, 8.5), b = kakeru(M0, 5, 8.5); return hypot(a[0] - b[0], a[1] - b[1]) / nagasa(M0, 5.5, 8.5); })();
/** 4組の「マスと画面の点」から、マス→画面の式を作る */
export function shiki(pts) {
  const A = []; for (const [[u, v], [x, y]] of pts) A.push([u, v, 1, 0, 0, 0, -u * x, -v * x, x], [0, 0, 0, u, v, 1, -u * y, -v * y, y]);
  for (let i = 0; i < 8; i++) { let p = i; for (let r = i + 1; r < 8; r++) if (abs(A[r][i]) > abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; if (abs(A[i][i]) < 1e-12) return null; for (let r = 0; r < 8; r++) if (r !== i) { const m = A[r][i] / A[i][i]; for (let c = i; c < 9; c++) A[r][c] -= m * A[i][c]; } }
  const h = A.map((r, i) => r[8] / r[i]); return h.every(Number.isFinite) ? h : null;
}
const inv3 = (M) => { const [a, b, c, d, e, f, g, h] = M, A = e - f * h, B = f * g - d, C = d * h - e * g, D = a * A + b * B + c * C; return [A, B, C, c * h - b, a - c * g, b * g - a * h, b * f - c * e, c * d - a * f, a * e - b * d].map((x) => x / D); };   // 列が先
/** 前の盤の式で描いた絵を、今の盤に合わせる式(9つの数)。ima ∘ mae の逆 */
export const kakeawase = (ima, mae) => { const I = inv3(mae), J = [I[0], I[3], I[6], I[1], I[4], I[7], I[2], I[5], I[8]], A = [...ima, 1], o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(A[r * 3] * J[c] + A[r * 3 + 1] * J[3 + c] + A[r * 3 + 2] * J[6 + c]); return o.map((x) => x / o[8]); };
const HACHI = []; for (const sx of [1, -1]) for (const sy of [1, -1]) HACHI.push([sx, 0, 0, sy], [0, sy, sx, 0]);   // 90度ずつの向きと裏返し。[m00,m01,m10,m11]
const utsu = (m, x, y) => [m[0] * x + m[1] * y, m[2] * x + m[3] * y];
const ap = (g) => (g ? 0 : 1);

/**
 * 写し方を1つ作る。
 *  gamen  マス→今の画面(css px)の式(8つの数)   w,h 画面の大きさ
 *  A,C    見本の [撃つ人, 相手] のマス           a,c  実際のマス(c が無い技は、A だけで決める)
 *  pins   [{ p0 見本のマス, p1 実際のマス(無い人は null), r 半径(マス), masu true なら回さずに移す, nobi ぼかす幅 }]
 */
export function utsushi({ gamen, w, h, A, C = null, a, c = null, pins = [], rA = 1.5, rC = 1.5, muki = null }) {
  const saki = C && c && hypot(c[0] - a[0], c[1] - a[1]) > .01 ? c : null;
  // 相手が画面の左に居る時は、全体を左右逆にして描く。右向きに書いてある動き(のけぞる、飛ぶ、振り抜く)が、そのまま合う
  const pa = kakeru(gamen, ...a), pc = saki ? kakeru(gamen, ...saki) : pa, m0 = C ? Math.sign(kakeru(M0, ...C)[0] - kakeru(M0, ...A)[0]) || 1 : 1, gyaku = muki ?? (saki ? (pc[0] - pa[0]) * m0 < -4 : false);
  const s = ((nagasa(gamen, ...a) + nagasa(gamen, ...(saki ?? a))) / 2 * K0) / 97.4, W = Math.round(w / s), H = Math.round(h / s), g = gamen, sg = gyaku ? -1 : 1, x0 = gyaku ? w : 0;
  const M = [(sg * g[0] + x0 * g[6]) / s, (sg * g[1] + x0 * g[7]) / s, (sg * g[2] + x0) / s, g[3] / s, g[4] / s, g[5] / s, g[6], g[7]];
  const muku = (p0, p1) => { const [a0, b0] = katamuki(M0, ...p0), [a1, b1] = katamuki(M, ...p1), n = (v) => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l]; }, dot = (p, q) => p[0] * q[0] + p[1] * q[1]; let best = null, bs = -9; for (const m of HACHI) { const x = n([a1[0] * m[0] + b1[0] * m[2], a1[1] * m[0] + b1[1] * m[2]]), y = n([a1[0] * m[1] + b1[0] * m[3], a1[1] * m[1] + b1[1] * m[3]]), k = dot(x, n(a0)) + dot(y, n(b0)); if (k > bs) { bs = k; best = m; } } return best; };
  let B = null;
  if (saki) {
    const L0 = hypot(C[0] - A[0], C[1] - A[1]), L1 = hypot(saki[0] - a[0], saki[1] - a[1]), e = [(C[0] - A[0]) / L0, (C[1] - A[1]) / L0], e1 = [(saki[0] - a[0]) / L1, (saki[1] - a[1]) / L1];
    // 線に垂直な向きは、画面の下へ向く方を合わせる
    const [ux, uy] = katamuki(M, ...a), yoko = (n) => { const E = [ux[0] * e1[0] + uy[0] * e1[1], ux[1] * e1[0] + uy[1] * e1[1]], N = [ux[0] * n[0] + uy[0] * n[1], ux[1] * n[0] + uy[1] * n[1]]; return E[0] * N[1] - E[1] * N[0]; }, sn = yoko([-e1[1], e1[0]]) > 0 ? 1 : -1, z = min(1, .86 * L1 / (rA + rC), .86 * L0 / (rA + rC));
    B = { A, a, e, e1, n: [-e[1], e[0]], n1: [-e1[1] * sn, e1[0] * sn], sn, L0, L1, rA: rA * z, rC: rC * z };
  }
  const mawari = B ? [B.e1[0] * B.e[0] + B.n1[0] * B.n[0], B.e1[0] * B.e[1] + B.n1[0] * B.n[1], B.e1[1] * B.e[0] + B.n1[1] * B.n[0], B.e1[1] * B.e[1] + B.n1[1] * B.n[1]] : null;
  const P = pins.slice(0, 6).map((p) => ({ p0: p.p0, p1: p.p1 ?? [0, 0], nai: !p.p1, r: p.r ?? 1.5, nobi: p.nobi ?? .8, m: !p.p1 ? [1, 0, 0, 1] : p.masu === false && mawari ? mawari : p.masu === false ? muku(p.p0, p.p1) : muku(p.p0, p.p1) }));
  const moto = { p0: A, p1: a, m: muku(A, a) };   // 相手の居ない技は、撃つ人のまわりを、そのまま移す
  const nobi = (s0) => { const { L0, L1, rA: x, rC: y } = B; return s0 < x ? s0 : s0 > L0 - y ? s0 + L1 - L0 : x + (s0 - x) * (L1 - x - y) / (L0 - x - y); }, chijimi = (s1) => { const { L0, L1, rA: x, rC: y } = B; return s1 < x ? s1 : s1 > L1 - y ? s1 + L0 - L1 : x + (s1 - x) * (L0 - x - y) / (L1 - x - y); };
  const dodai = (u, v) => { if (!B) { const [x, y] = utsu(moto.m, u - A[0], v - A[1]); return [a[0] + x, a[1] + y]; } const x = u - B.A[0], y = v - B.A[1], s1 = nobi(x * B.e[0] + y * B.e[1]), t = x * B.n[0] + y * B.n[1]; return [B.a[0] + B.e1[0] * s1 + B.n1[0] * t, B.a[1] + B.e1[1] * s1 + B.n1[1] * t]; };
  const sm = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
  const chikai = (u, v) => { let k = 0, q = null; for (const p of P) { const d = hypot(u - p.p0[0], v - p.p0[1]), x = 1 - sm((d - p.r) / p.nobi); if (x > k) { k = x; q = p; } } return [k, q]; };
  /** 見本のマス → 実際のマス。居ない人のまわりは null */
  const masu = (u, v) => { const [k, p] = chikai(u, v); if (!p) return dodai(u, v); if (p.nai) return k > .5 ? null : dodai(u, v); const [x, y] = utsu(p.m, u - p.p0[0], v - p.p0[1]), q = [p.p1[0] + x, p.p1[1] + y]; if (k >= 1) return q; const b = dodai(u, v); return [b[0] + (q[0] - b[0]) * k, b[1] + (q[1] - b[1]) * k]; };
  /** 実際のマス → 見本のマス */
  const gyakuMasu = (u, v) => {
    let b; if (!B) { const x = u - a[0], y = v - a[1], m = moto.m; b = [A[0] + m[0] * x + m[2] * y, A[1] + m[1] * x + m[3] * y]; } else { const x = u - B.a[0], y = v - B.a[1], s0 = chijimi(x * B.e1[0] + y * B.e1[1]), t = x * B.n1[0] + y * B.n1[1]; b = [B.A[0] + B.e[0] * s0 + B.n[0] * t, B.A[1] + B.e[1] * s0 + B.n[1] * t]; }
    let k = 0, q = null; for (const p of P) { if (p.nai) continue; const d = hypot(u - p.p1[0], v - p.p1[1]), x = (1 - sm((d - p.r) / p.nobi)) * (B ? sm((hypot(u - B.a[0], v - B.a[1]) - d + .3) / .6) : 1); if (x > k) { k = x; q = p; } } if (!q) return b; const x = u - q.p1[0], y = v - q.p1[1], m = q.m, z = [q.p0[0] + m[0] * x + m[2] * y, q.p0[1] + m[1] * x + m[3] * y]; return [b[0] + (z[0] - b[0]) * k, b[1] + (z[1] - b[1]) * k];
  };
  const TOOI = -6000, soto = (u, v) => [TOOI + (u % 20) * 97, TOOI + (v % 20) * 70];
  // 1コマに何千回も呼ばれるので、途中の入れ物を作らずに計算する。することは masu と同じ
  const [M0_, M1_, M2_, M3_, M4_, M5_, M6_, M7_] = M, nP = P.length, px0 = P.map((p) => p.p0[0]), py0 = P.map((p) => p.p0[1]), px1 = P.map((p) => p.p1[0]), py1 = P.map((p) => p.p1[1]), soto2 = P.map((p) => (p.r + p.nobi) ** 2), bx = B ? [B.A[0], B.A[1], B.a[0], B.a[1], B.e[0], B.e[1], B.n[0], B.n[1], B.e1[0], B.e1[1], B.n1[0], B.n1[1]] : null, mm = moto.m; let X = 0, Y = 0;
  const hayai = (u, v) => {
    if (bx) { const x = u - bx[0], y = v - bx[1], s1 = nobi(x * bx[4] + y * bx[5]), t = x * bx[6] + y * bx[7]; X = bx[2] + bx[8] * s1 + bx[10] * t; Y = bx[3] + bx[9] * s1 + bx[11] * t; } else { const x = u - A[0], y = v - A[1]; X = a[0] + mm[0] * x + mm[1] * y; Y = a[1] + mm[2] * x + mm[3] * y; }
    let k = 0, b = -1; for (let i = 0; i < nP; i++) { const x = u - px0[i], y = v - py0[i], d2 = x * x + y * y; if (d2 >= soto2[i]) continue; const z = 1 - sm((sqrt(d2) - P[i].r) / P[i].nobi); if (z > k) { k = z; b = i; } }
    if (b < 0) return true; const p = P[b]; if (p.nai) return k <= .5; const x = u - px0[b], y = v - py0[b], m = p.m, qx = px1[b] + m[0] * x + m[1] * y, qy = py1[b] + m[2] * x + m[3] * y; X += (qx - X) * k; Y += (qy - Y) * k; return true;
  };
  const ground = (u, v) => { if (!hayai(u, v)) return soto(u, v); const w = M6_ * X + M7_ * Y + 1; return [(M0_ * X + M1_ * Y + M2_) / w, (M3_ * X + M4_ * Y + M5_) / w]; };
  const cellOf = (x, y) => gyakuMasu(...modosu(M, x, y));
  const cellPx = (u, v) => { if (!hayai(u, v)) return 97.4; const w = M6_ * X + M7_ * Y + 1, x = (M0_ * X + M1_ * Y + M2_) / w, y = (M3_ * X + M4_ * Y + M5_) / w, p = (M0_ - x * M6_) / w, q = (M3_ - y * M6_) / w, r = (M1_ - x * M7_) / w, s_ = (M4_ - y * M7_) / w, S2 = p * p + q * q + r * r + s_ * s_, D = p * s_ - q * r; return sqrt((S2 + sqrt(max(0, S2 * S2 - 4 * D * D))) / 2) * K0; };
  /** 床に貼る板。真ん中だけを写し、形は歪ませない */
  const ita = (cu, cv) => { const [k, p] = chikai(cu, cv), q = masu(cu, cv), m = p && k > .5 ? p.m : mawari ?? moto.m; return q ? (x, y) => { const [i, j] = utsu(m, x, y); return kakeru(M, q[0] + i, q[1] + j); } : (x, y) => soto(cu + x, cv + y); };
  /** 見本の画面の px で書いてある場所を、そのマスのまわりの同じ所へ */
  const mihon = (u, v, [x, y, ...r]) => { const g1 = ground(u, v), g0 = kakeru(M0, u, v); return [x + g1[0] - g0[0], y + g1[1] - g0[1], ...r]; };
  // シェーダーへ渡す数
  const v4 = (f) => { const l = P.map(f); while (l.length < 6) l.push([0, 0, 0, 0]); return l.map(([x, y, z, w_]) => ({ x, y, z, w: w_ })); }, uni = {
    Mv_: [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], 1], Mi_: inv3(M), Ba_: B ? [...B.A, ...B.a] : [...A, ...a], Be_: B ? [...B.e, ...B.e1] : [...moto.m], Bs_: B ? [B.L0, B.L1, B.rA, B.rC] : [0, 0, 0, 0], Bo_: [B ? B.sn : 0, B ? 1 : 0, P.length, 0],
    Pp_: v4((p) => [...p.p0, ...p.p1]), Pm_: v4((p) => p.m), Pr_: v4((p) => [p.r, p.nobi, ap(p.nai), 0]) };
  return { M, W, H, s, gyaku, masu, gyakuMasu, ground, cellOf, cellPx, ita, mihon, uni, gamen, w, h, K0 };
}
/**
 * 支部の新しい元の技(置き場 place のある物)の写し方。計算は支部の物をそのまま使い、ここでは、今の盤の式を渡して、舞台が使う形に包むだけ
 *  okiba  b-okiba.js の中身を開く関数   tsukuru  place() に渡す物(HOME の行と、本当のマス)を作る関数
 */
export function okibaUtsushi({ gamen, w, h }, okiba, tsukuru) {
  const basho = tsukuru(okiba(() => ({ W: 1920, H: 1080 })));
  const nobi = (u, v) => { const a = kakeru(gamen, u + .5, v), b = kakeru(gamen, u - .5, v); return hypot(a[0] - b[0], a[1] - b[1]); }, { A, C, C0 } = basho, P = C && C0 ? [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2] : A, s = nobi(...P) / 97.4, W = Math.round(w / s), H = Math.round(h / s);
  const O = okiba((n) => ({ W, H })), g = gamen; O.quality('軽い'); O.board([...g.slice(0, 6).map((x) => x / s), g[6], g[7]]); O.place(basho);
  return { W, H, s, gyaku: O.uchi.flip, ground: O.ground, cellOf: O.cellOf, cellPx: O.cellPx, ita: (cu, cv) => (x, y) => O.ground(cu + x, cv + y), uni: {}, gamen, w, h, K0: 1, nobi, O, basho };
}
/** GP は、点のシェーダーでも使える、マス→px の働き。cellK はその場所の大きさ(見本の盤の真ん中が1)。CELL は、技のシェーダーに入る CELL。見本の舞台.js の CELL と同じ3つの関数を、今の写し方で出す */
export const GP = `
#ifndef MASU_
#define MASU_
uniform mat3 Mv_,Mi_;uniform vec4 Ba_,Be_,Bs_,Bo_,Pp_[6],Pm_[6],Pr_[6];
float nb_(float s,float a,float b){float x=Bs_.z,y=Bs_.w;return s<x?s:s>a-y?s+b-a:x+(s-x)*(b-x-y)/(a-x-y);}
vec2 masu_(vec2 g){vec2 d=g-Ba_.xy,o;if(Bo_.y>.5){float s=nb_(dot(d,Be_.xy),Bs_.x,Bs_.y),h=dot(d,vec2(-Be_.y,Be_.x));o=Ba_.zw+Be_.zw*s+vec2(-Be_.w,Be_.z)*Bo_.x*h;}else o=Ba_.zw+vec2(dot(Be_.xy,d),dot(Be_.zw,d));
  float k=0.;vec2 q=o;for(int i=0;i<6;i++){if(float(i)>=Bo_.z)break;if(Pr_[i].z<.5)continue;vec2 e=g-Pp_[i].xy;float x=1.-smoothstep(Pr_[i].x,Pr_[i].x+Pr_[i].y,length(e));if(x>k){k=x;q=Pp_[i].zw+vec2(dot(Pm_[i].xy,e),dot(Pm_[i].zw,e));}}return mix(o,q,k);}
vec2 usam_(vec2 g){vec2 d=g-Ba_.zw,o;if(Bo_.y>.5){float s=nb_(dot(d,Be_.zw),Bs_.y,Bs_.x),h=dot(d,vec2(-Be_.w,Be_.z)*Bo_.x);o=Ba_.xy+Be_.xy*s+vec2(-Be_.y,Be_.x)*h;}else o=Ba_.xy+Be_.xy*d.x+Be_.zw*d.y;
  float k=0.;vec2 q=o;for(int i=0;i<6;i++){if(float(i)>=Bo_.z)break;if(Pr_[i].z<.5)continue;vec2 e=g-Pp_[i].zw;float x=1.-smoothstep(Pr_[i].x,Pr_[i].x+Pr_[i].y,length(e));if(Bo_.y>.5)x*=smoothstep(-.3,.3,length(g-Ba_.zw)-length(e));if(x>k){k=x;q=Pp_[i].xy+Pm_[i].xy*e.x+Pm_[i].zw*e.y;}}return mix(o,q,k);}
vec2 cellOf(vec2 q){vec3 z=Mi_*vec3(q,1.);return usam_(z.xy/z.z);}
vec2 groundOf(vec2 g){vec3 z=Mv_*vec3(masu_(g),1.);return z.xy/z.z;}
float cellK(vec2 g){vec3 z=Mv_*vec3(masu_(g),1.);vec2 x=z.xy/z.z,a=(Mv_[0].xy-x*Mv_[0].z)/z.z,b=(Mv_[1].xy-x*Mv_[1].z)/z.z;float s=dot(a,a)+dot(b,b),D=a.x*b.y-a.y*b.x;return sqrt((s+sqrt(max(0.,s*s-4.*D*D)))*.5)*${(K0 / 97.4).toFixed(8)};}
#endif
`;
export const CELL = GP + `
vec2 cellAt(){return cellOf(vec2(gl_FragCoord.x,1080.-gl_FragCoord.y));}
`;
