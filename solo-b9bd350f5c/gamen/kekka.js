// 抽出戦闘の結果。決着(字だけ。2秒ほどで進む)→ 初めてHardに勝った時だけ、呪文 → 次に何をするか。盤の頁の上に重ねる
//   await kekka({ verdict, foe, level, jibun, mikata, rounds, wake, reward, canLook, onAgain, onChange, onHome });
//   yomikomu(同じ値);   対戦が終わった時に先に呼んでおくと、絵を読む待ちが消える。呼ばなくても動く
// onAgain と onChange は、無ければ釦を出さない(招かれた人は編成を変えられない)。どちらも無い時の塗った釦は「ホームに戻る」
// onAgain・onChange・onHome を呼んだ後も、この画面は出したままにする(次の頁が来るまで、後ろの盤を見せないため)
// 字の絵(ba/e/kekka-*.webp)は、透け方が筆の形、灰色の濃さが「いつ書かれるか」(黒が書き始め、白が書き終わり)
import { Butai, ease, image } from '../ba/butai.js';
import { Heimen } from '../ba/heimen.js';
import { SHIZUKA, ugokasu, susumeru } from '../ba/ugoki.js';
import { $, $$, tag, esc, waku, susumu, shizuka, modoru, yajirushi, u } from '../ba/sen.js';
import { hito } from '../ba/hito.js';
import { at, TACHI } from '../ba/idomu.js';
import { tateji } from '../ba/tateji.js';
import { Sho, yomu, TOKI } from '../ba/sho.js';

/** 使う見た目の表。まだ読んでいなければ足す */
const kazari = Promise.all(['../ba/ba.css', './kekka.css'].map((f) => {
  const href = new URL(f, import.meta.url).href; let l = $$('link').find((x) => x.href === href); if (l?.sheet) return 0;
  if (!l) { l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href }); document.head.append(l); }
  return new Promise((ok) => { l.addEventListener('load', ok); l.addEventListener('error', ok); });
}));
const toki = (ms) => new Promise((ok) => setTimeout(ok, ms)), kagiru = (p, ms) => Promise.race([p, toki(ms)]), app = () => $('app-root');
const cv = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
/** 始まる瞬間の1枚(gamen.js の幕)が上に残っていれば、開き始めるまで待つ。終わった対戦の頁を読み直した時に、残っている */
const makuMachi = async () => { const m = () => $('.solo-maku'); for (let i = 0; i < 80 && m() && !m().classList.contains('is-hiraku'); i++) await toki(50); if (m()) await toki(SHIZUKA ? 0 : 260); };
const gil = (n) => n.toLocaleString('ja-JP'), maze = (a, b, k) => a + (b - a) * k, K = .7776;   // K は、始まる瞬間の1枚と同じ斜めの線の傾き(縦1に対する横のずれ)

// ---------------------------------------------------------------- 置き場
const KOTOBA = { win: '勝利', lose: '敗北', draw: '決着なし' }, JI = { win: 'kekka-shouri.webp', lose: 'kekka-haiboku.webp', draw: 'kekka-ketchaku.webp' };
/** 題の字 [左右の中心, 上下の中心, 字の高さ]。左右は画面の幅、ほかは高さに対する割合 */
const JI_OKU = { win: [[.292, .285, .465], [.170, .705, .465]], lose: [[.298, .285, .465], [.176, .705, .465]] };
/** 題の字の色 [書いている間, [光の当たる右, 左]] */
const IRO = { win: [[186, 52, 28], ['#fd6e3e', '#ee4d2a']], lose: [[104, 104, 110], ['#f4eee2', '#d6cfc1']], draw: [[150, 146, 140], ['#f6f0e4', '#e4dccd']] };
/** 決着なしの4字は、斜めの線に沿って並ぶ [真ん中からの縦のずれ] */
const JI_NANAME = [-.345, -.115, .115, .345];
/** 顔を置く所 [左右, 上下, 頭の高さ, 胸までしか無い絵の顔を下げてよい限り, その絵を大きくしてよい限り]。人数ごとに、自分、続いて味方を左から順に。1つ目が決着、2つ目が次の画面 */
const HITO = {
  1: [[[.705, .43, .40, .52]], [[.735, .365, .37, .40]]],
  2: [[[.645, .505, .36, .58], [.865, .435, .325, .53]], [[.660, .400, .30, .43], [.870, .325, .275, .42]]],
  3: [[[.690, .545, .34, .60], [.505, .385, .265, .50, 1.12], [.880, .375, .265, .50, 1.12]], [[.705, .415, .285, .45], [.535, .305, .235, .42], [.885, .295, .235, .42]]],
  4: [[[.665, .590, .285, .62], [.535, .420, .205, .50, 1.12], [.797, .385, .205, .48, 1.08], [.915, .420, .205, .50, 1.12]], [[.655, .440, .260, .47], [.520, .330, .205, .48, 1.2], [.797, .305, .205, .48, 1.2], [.918, .330, .205, .48, 1.2]]],
};
const KABE = .655, KAO = { juris: [.594, .19, .21] };                       // 石の縁の高さ(kekka.css の --kabe と同じ)。相手の顔の場所(絵に対する割合)
/** 負けた時の、相手の顔。決着と、次の画面 */
const AITE = [[.665, .345, .325], [.700, .330, .300]];
/** 勝った後の夕日の画面で、負けた相手が立つ所。沖の日の左に、少し離れて立つ */
const SARU = [.150, .345, .150];
/** 決着なしの時の顔。左が自分と味方(人数ごとに、体の下の端が見える所から順)、右が相手。止め絵なので、次の画面の石の縁より上に顔を収める */
const WAKARE = { jibun: [.310, .410, .335, .455, 1.12], aite: [.735, .370, .325], tomo: { 1: [[.150, .290, .265, .42]], 2: [[.140, .345, .245, .46], [.440, .185, .205, .20, 1.3]], 3: [[.125, .395, .235, .48], [.440, .185, .205, .20, 1.3], [.215, .195, .185, .21, 1.2]] } };
/** 呪文の画面。相手の顔と、糸の出る胸(顔の中心からのずれ) */
const JUMON = { aite: [.800, .335, .270], mune: [-.035, .335] }, mune = () => [JUMON.aite[0] * innerWidth + JUMON.mune[0] * innerHeight, (JUMON.aite[1] + JUMON.mune[1]) * innerHeight], jumonNo = (v) => ({ ...v.level?.spell, ...v.reward.spell });

// ---------------------------------------------------------------- 晴れ間の光。沖の雲の切れ目、低い日、海と濡れた石の照り返しを、butai の絵の上へ重ねる
const FS = `precision highp float;
uniform vec2 uR,uLook; uniform float uT,uF,uSun,uK; uniform vec3 uCam; uniform sampler2D uNz,uFloor;
const mat2 M=mat2(.8,.6,-.6,.8);
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(uNz,(i+f+.5)/256.).r;}
float fb3(vec2 p){float a=.55,s=0.;for(int i=0;i<3;i++){s+=a*nz(p);p=M*p*2.1;a*=.5;}return s;}
const vec3 KIN=vec3(1.,.64,.26),AKA=vec3(1.,.36,.13),SHIRO=vec3(1.,.90,.66);
void main(){
  vec2 s=(gl_FragCoord.xy-.5*uR)/uR.y;vec3 d=normalize(vec3(s,uF));
  float cp=cos(uLook.y),sp=sin(uLook.y);d.yz=mat2(cp,-sp,sp,cp)*d.yz;float cy=cos(uLook.x),sy=sin(uLook.x);d.xz=mat2(cy,sy,-sy,cy)*d.xz;
  float az=d.x/max(d.z,.15),y=d.y;vec2 q=vec2(az-uSun,y-.016);float r=length(q*vec2(1.,1.2));vec3 o=vec3(0.);
  if(y>=0.){
    vec2 c=d.xz/(y+.085),w=vec2(uT*.021,uT*.007);float a=fb3(c*.42+w),b=fb3(c*.95+w*1.8+a*1.9),t=b*.72+a*.42,kumo=smoothstep(.42,.72,t);
    o+=SHIRO*smoothstep(.030,.022,r)*1.1;
    o+=SHIRO*exp(-r*22.)*.85+KIN*exp(-r*6.2)*.62;
    float shita=exp(-abs(q.x)*1.25)*exp(-max(y-.05,0.)*4.6);
    o+=mix(KIN,AKA,smoothstep(.04,.34,y))*shita*(.10+.95*kumo*b)*.85*(1.-exp(-r*5.));
    float th=atan(q.y+.05,q.x),ray=nz(vec2(th*7.+3.,uT*.045))*.62+nz(vec2(th*19.,uT*.07+7.))*.38;ray=smoothstep(.40,.86,ray);
    o+=mix(KIN,SHIRO,.3)*ray*exp(-r*2.3)*(1.-exp(-r*7.))*smoothstep(0.,.06,y)*.30;
  }else{
    float yy=-y;vec3 p=uCam+d*(uCam.y/yy);float zEnd=13.5+fb3(vec2(p.x*1.7,3.))*.10;bool ishi=p.z<zEnd&&abs(p.x)<9.6;
    if(ishi){
      float lf=dot(texture2D(uFloor,p.xz/7.2).rgb,vec3(.33));float haba=.10+yy*.55;float suji=exp(-pow((az-uSun)/haba,2.));
      float mizu=smoothstep(.42,.62,fb3(p.xz*.55+vec2(4.,1.7)));float yura=.72+.28*nz(vec2(p.x*7.,p.z*2.2+uT*.5));
      o+=KIN*suji*(.20+.95*mizu)*(.25+1.1*lf)*yura*.78*exp(-yy*1.5);
      o+=SHIRO*suji*mizu*mizu*pow(lf,1.4)*.75*exp(-yy*2.2);
      o+=KIN*smoothstep(zEnd-.45,zEnd,p.z)*exp(-pow((az-uSun)/.6,2.))*.35;
    }else{
      vec3 e=uCam;e.y+=1.6;vec3 g=e+d*(e.y/yy);float haba=.035+yy*.62;float michi=exp(-pow((az-uSun)/haba,2.)),hiro=exp(-pow((az-uSun)/(.32+yy*1.6),2.));
      float w1=fb3(vec2(g.x*.8+uT*.10,g.z*1.4+uT*.30)),w2=nz(vec2(g.x*3.1-uT*.3,g.z*5.2+uT*.9));float kira=smoothstep(.40,.66,w1*.62+w2*.42);
      o+=mix(KIN,SHIRO,kira)*michi*(.35+1.5*kira)*.85;o+=KIN*hiro*kira*.62;
      o+=SHIRO*exp(-yy*60.)*exp(-abs(q.x)*3.)*.5;
    }
  }
  o*=uK;o=1.-exp(-o*1.25);gl_FragColor=vec4(o,1.);
}`;
class Hikari {
  constructor(b) {
    const g = this.g = b.g, p = this.p = g.createProgram(); this.b = b;
    for (const [t, s] of [[g.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [g.FRAGMENT_SHADER, FS]]) { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); g.attachShader(p, o); }
    g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
    this.u = Object.fromEntries(['uR', 'uLook', 'uT', 'uF', 'uSun', 'uK', 'uCam', 'uNz', 'uFloor'].map((n) => [n, g.getUniformLocation(p, n)]));
  }
  render(now) {
    const { g, b, u } = this; if (!(b.hare > .004)) return; g.useProgram(this.p); g.bindBuffer(g.ARRAY_BUFFER, b.q1); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, b.fl); g.uniform1i(u.uFloor, 0); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, b.nz); g.uniform1i(u.uNz, 1);
    g.uniform2f(u.uR, b.canvas.width, b.canvas.height); g.uniform2fv(u.uLook, b.look); g.uniform3fv(u.uCam, b.cam); for (const [n, v] of [['uT', now / 1000], ['uF', b.fov], ['uSun', b.sora], ['uK', b.hare * (1 - b.kurasa)]]) g.uniform1f(u[n], v);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_COLOR); g.drawArrays(g.TRIANGLES, 0, 3); g.disable(g.BLEND);
  }
}
/** WebGL の無い端末の場面。晴れと闇だけを、塗りで足す */
class Hira extends Heimen {
  render() {
    super.render(); const x = this.canvas.getContext('2d'), W = innerWidth, H = innerHeight, y = H * .52, nuru = (iro, a) => { if (a < .01) return; const g = x.createLinearGradient(0, 0, 0, H); iro.forEach(([p, c]) => g.addColorStop(p, c)); x.globalAlpha = a; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = 1; };
    x.setTransform(this.d, 0, 0, this.d, 0, 0); nuru([[0, '#33405f'], [.34, '#8a5a4c'], [.515, '#f3c27a'], [.52, '#a9764f'], [.7, '#4a3a38'], [1, '#17131a']], (this.calm ?? 0) * (1 - this.kurasa));
    nuru([[0, '#05070d'], [1, '#05070d']], (this.yami ?? 0) * .55); return y;
  }
}
/** 場面を作る。b.hare は晴れ間の光の強さ、b.sora は日の在りか、b.hizashi は人に当たる日の向き(画面の左右 -1..1) */
async function bashoOku(root) {
  const awase = (b) => {
    Object.assign(b, { hare: 0, sora: .35, hizashi: .35, kurasa: 1 }); let yonda = 0;   // butai は sun を、空、人の順に読む。横を向いた時に人の縁の光がずれないように、読む順で分けて返す
    Object.defineProperty(b, 'sun', { get: () => (yonda++ ? b.hizashi : b.sora), set() {} }); let h = null; if (b.g) try { h = new Hikari(b); } catch (e) { console.warn('[結果] 晴れ間の光を出せない', e); }
    const moto = b.render.bind(b); b.kaku = (n) => { yonda = 0; moto(n); h?.render(n); }; return b;
  };
  try { return awase(await Butai.make($('.oku', root), { mae: $('.mae', root) })); }
  catch (e) { console.warn('[結果] 塗りの場面にする', e); const [a, m] = ['oku', 'mae'].map((c) => { const x = Object.assign(cv(1, 1), { className: c }); $('.' + c, root).replaceWith(x); return x; }); return awase(new Hira(a, m)); }
}

// ---------------------------------------------------------------- 筆の字
/** 1字を、書いた順に出せる canvas にする。kaku(t) で t(0..1)までを書く。sheet は、字を横に n 個並べた絵 */
function fudeji(sheet, n, i, px, iro, ph = px) {
  const c = cv(px, ph), x = c.getContext('2d', { willReadFrequently: true }), w = (sheet.naturalWidth || sheet.width) / n, N = c.width * c.height; x.imageSmoothingQuality = 'high'; x.drawImage(sheet, w * i, 0, w, sheet.naturalHeight || sheet.height, 0, 0, c.width, c.height);
  const p = x.getImageData(0, 0, c.width, c.height).data, d = x.createImageData(c.width, c.height), q = d.data, kazu = new Uint32Array(257);
  for (let j = 0; j < N; j++) if (p[j * 4 + 3]) kazu[p[j * 4] + 1]++; for (let t = 1; t < 257; t++) kazu[t] += kazu[t - 1];
  const jun = new Uint32Array(kazu[256]), tsugi = kazu.slice(); for (let j = 0; j < N; j++) if (p[j * 4 + 3]) jun[tsugi[p[j * 4]]++] = j;
  for (let j = 0; j < N; j++) [q[j * 4], q[j * 4 + 1], q[j * 4 + 2]] = iro; x.clearRect(0, 0, c.width, c.height); let kita = 0;
  return { c, kaku(t) { const to = kazu[Math.max(0, Math.min(256, Math.round(t * 256)))]; if (to <= kita) return; for (; kita < to; kita++) { const j = jun[kita] * 4 + 3; q[j] = p[j]; } x.putImageData(d, 0, 0); } };
}
/** 同じ形を、光の当たった色で塗った canvas。a が日に近い右の色、b が左の色 */
function hikaruji(c, a, b) { const o = cv(c.width, c.height), x = o.getContext('2d'), g = x.createLinearGradient(c.width, c.height * .3, 0, c.height * .7); g.addColorStop(.1, a); g.addColorStop(.75, b); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = g; x.fillRect(0, 0, o.width, o.height); return o; }

const MOJI = '0123456789,ギルラウンド', MASU = MOJI.length + 2; let suujiE = null;   // 絵の最後の2升は、縦書きの《 》
/** 筆の数字の絵と、字ごとの墨の左右の端(字の高さに対する割合) */
const suuji = () => (suujiE ??= image(at('kekka-suuji.webp')).then((img) => {
  const n = MASU, H = 100, W = Math.round(H * img.naturalWidth / img.naturalHeight), c = cv(W, H), x = c.getContext('2d', { willReadFrequently: true }), w = W / n; x.drawImage(img, 0, 0, W, H); const p = x.getImageData(0, 0, W, H).data;
  return { img, w: img.naturalWidth / n, h: img.naturalHeight, haba: Array.from({ length: n }, (_, i) => { let l = 1e9, r = 0; for (let X = Math.round(i * w); X < (i + 1) * w - 1; X++) for (let y = 0; y < H; y++) if (p[(y * W + X) * 4 + 3] > 90) { l = Math.min(l, X - i * w); r = Math.max(r, X - i * w + 1); } return [l / H * 1.32, r / H * 1.32]; }) };
}));
/** 数と単位を、筆の字で1列に書く canvas。kaku(その時の数の字) で書き直す。takasa は数字の高さ(px) */
function suujiKaku(m, moji, takasa, iro = '#f4ecdc') {
  const d = Math.min(2, devicePixelRatio || 1), px = takasa * d, narabi = []; let X = 0, mae = '';
  for (const s of moji) { const i = MOJI.indexOf(s), k = i > 10 ? .56 : 1, [l, r] = m.haba[i]; if (mae && k < 1 && MOJI.indexOf(mae) <= 10) X += px * .10; narabi.push({ s, i, k, l: X, w: (r - l) * k * px }); X += ((r - l) * k + (k < 1 ? .035 : s === ',' ? .03 : .075)) * px; mae = s; }
  const c = cv(X + px * .1, px * 1.32), x = c.getContext('2d'), e = cv(m.w * MASU * px * 1.32 / m.h, px * 1.32), y = e.getContext('2d'), w = e.width / MASU; x.imageSmoothingQuality = y.imageSmoothingQuality = 'high';
  y.drawImage(m.img, 0, 0, e.width, e.height); y.globalCompositeOperation = 'source-in'; y.fillStyle = iro; y.fillRect(0, 0, e.width, e.height); c.style.width = c.width / d + 'px'; c.style.height = c.height / d + 'px';
  const suu = narabi.filter((a) => a.k === 1), tani = narabi.filter((a) => a.k < 1), oku = (a, i) => { const [l, r] = m.haba[i], W = w * a.k, H = c.height * a.k; x.drawImage(e, w * i, 0, w, e.height, a.l + a.w / 2 - (l + r) / 2 * a.k * px, (c.height - H) - (1 - a.k) * px * .16, W, H); };
  return { c, kaku(n) { x.clearRect(0, 0, c.width, c.height); const t = [...String(n)].slice(-suu.length); suu.slice(-t.length).forEach((a, j) => oku(a, MOJI.indexOf(t[j]))); tani.forEach((a) => oku(a, a.i)); } };
}

// ---------------------------------------------------------------- 人
/** 絵の無い人の筆の名前。明るい海の上でも読めるように、字のまわりを暗く落とす */
const fuchi = new Map(), fuchidori = (e) => { if (!e?.fude) return e; if (!fuchi.has(e)) { const { img } = e, r = img.width * .16, c = cv(img.width + r * 2, img.height + r * 2), x = c.getContext('2d'); x.shadowColor = 'rgba(8,8,16,.9)'; for (const b of [r * .9, r * .5, r * .22]) { x.shadowBlur = b; x.drawImage(img, r, r); } x.shadowBlur = 0; x.drawImage(img, r, r); fuchi.set(e, { ...e, img: c, hi: c.width / c.height }); } return fuchi.get(e); };
/** 相手の表情の差分。win は PCが勝った時、lose は PCが負けた時。無い相手は、いつもの立ち絵になる。作るのは 立ち絵/juris-kao.py */
const HYOUJOU = { juris: { win: at('juris-pc-kachi.webp'), lose: at('juris-pc-make.webp') } };
const kao = (x) => hito('kekka:' + (x.e || x.name), x.e, x.name, x.kao).then(fuchidori), aiteE = (foe, kao = '') => { const e = HYOUJOU[foe.id]?.[kao] ?? TACHI[foe.id] ?? null; return hito('kekka:aite:' + (e ?? foe.id), e, foe.name, e ? KAO[foe.id] ?? null : null); };
/** 顔を場所に合わせて置く。胸までしか無い絵は、下の切れ目が soko(画面の高さに対する割合)より下へ出るまで、少し大きくして、下げる。それでも残る切れ目は、透かして消す */
function hitoOku(e, [px, py, s, shita = py, bai = 1.35], soko) {
  const W = innerWidth, H = innerHeight; if (e.fude) { const h = H * Math.min(s * Math.min(2, .80 * e.fude), soko - .09); return { h, x: px * W, y: Math.min(soko * H - H * .04, (py - s * .5) * H + h), toke: 0 }; }
  const { x: kx, y: ky, s: ks } = e.kao, h = Math.min(Math.max(s / ks, (soko - py) / (1 - ky)), bai * s / ks) * H, cy = Math.min(shita, Math.max(py, soko - (1 - ky) * h / H)) * H, y = cy + (1 - ky) * h;
  return { h, x: px * W + (.5 - kx) * h * e.hi, y, toke: y < soko * H - 1 ? Math.min(.36, Math.max(.1, 1 - ky - ks * .52)) : 0 };   // 透かすのは顎より下だけ
}

/** 石の縁で切った時に、体とつながらない物(広げた手の先など)だけが縁の上に残るなら、隠れるまで下げる量。どれも画面の高さに対する割合 */
function sageru(e, h, y) {
  const T = 160, w = Math.max(4, Math.round(T * e.hi)), c = cv(w, T), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(e.img, 0, 0, w, T); const p = x.getImageData(0, 0, w, T).data, on = (i) => p[i * 4 + 3] > 70;
  for (let d = 0; d < .055; d += .01) {
    const sue = Math.min(T, Math.floor((1 - (y + d - KABE) / h) * T)), mita = new Uint8Array(w * T), ato = [Math.round(e.kao.y * T) * w + Math.round(e.kao.x * w)]; if (sue < 2) return 0;
    while (ato.length) { const i = ato.pop(), X = i % w; if (i < 0 || i >= sue * w || mita[i] || !on(i)) continue; mita[i] = 1; if (X) ato.push(i - 1); if (X < w - 1) ato.push(i + 1); ato.push(i - w, i + w); }
    let n = 0; for (let X = 0, i = (sue - 1) * w; X < w; X++, i++) n += on(i) && !mita[i]; if (n < 2) return d && d + .01;
  }
  return 0;
}
/** 味方の並び。体が左へ広い絵ほど右に置くと、広い方が隣の人の後ろに隠れて、絵の端の切れ目が見えない */
const narabeKae = (l) => { const hiro = (e) => (e.fude ? 0 : e.kao.x * e.hi / e.kao.s); return [...l].sort((p, q) => hiro(p) - hiro(q)); };
/** 味方の足元に敷く影。首や胸までしか無い絵の下の端を、闇に沈める */
let kageE = null; const kage = () => { if (kageE) return kageE; const c = kageE = cv(320, 128), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); for (const [p, a] of [[0, 0], [.2, .22], [.45, .74], [.66, .94], [1, .98]]) g.addColorStop(p, `rgba(5,7,14,${a})`); x.fillStyle = g; x.fillRect(0, 0, 320, 128); const y = x.createLinearGradient(0, 0, 104, 0); for (const [p, a] of [[0, 1], [.2, .9], [.4, .65], [.6, .35], [.8, .1], [1, 0]]) y.addColorStop(p, `rgba(0,0,0,${a})`); x.globalCompositeOperation = 'destination-out'; x.fillStyle = y; x.fillRect(0, 0, 104, 128); return c; };

/** 先に読む物。どれも1度だけ読む */
export async function yomikomu({ verdict, foe, level, jibun, mikata = [], reward } = {}) {
  const l = [kazari, ...[JI[verdict] ?? JI.draw, 'yuka.jpg', 'sen.webp', 'ishi.webp', 'ishi_fuchi.webp'].map((f) => image(at(f))), suuji(), document.fonts.load('700 18px Yomu', 'もう一度戦う')]; if (jibun) l.push(kao(jibun)); l.push(...mikata.slice(0, 3).map(kao)); if (foe) l.push(aiteE(foe, verdict)); if (reward?.spell) l.push(yomu(jumonNo({ level, reward }))); await Promise.allSettled(l);
}

// ---------------------------------------------------------------- 画面
let ima = null;
export async function kekka(v) { ima?.sutsu(); const k = ima = new Kekka(v); try { await k.hajime(); } catch (e) { k.sutsu(); throw e; } return k; }

const TOMERU = ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'click', 'dblclick', 'wheel', 'contextmenu', 'touchstart', 'touchmove', 'touchend'];
class Kekka {
  t0 = performance.now(); ban = 0; ma = 0; mae = 0; F = { t: 0 }; P = { k: 0 }; hitobito = []; hoka = []; ji = []; deta = 0; osu = null; owari = false;
  constructor(v) {
    this.v = { mikata: [], rounds: 0, wake: '', reward: null, level: null, ...v }; if (!KOTOBA[v.verdict]) this.v.verdict = 'draw'; const { verdict } = this.v;
    const r = this.root = tag(`<div class="ba kekka is-${verdict}" role="dialog" aria-modal="true" aria-label="${KOTOBA[verdict]}" tabindex="-1"><div class="tobari"><i></i><b></b></div>${verdict === 'draw' ? '<div class="tobari migi"><i></i></div>' : ''}<canvas class="oku"></canvas><div class="fude" aria-hidden="true"></div><canvas class="mae"></canvas><div class="yami"></div><main></main></div>`);
    this.main = $('main', r); this.fude = $('.fude', r); r.style.setProperty('--u', u() + 'px');
    // 後ろの盤が、この画面での操作を拾わないようにする
    TOMERU.forEach((e) => r.addEventListener(e, (x) => x.stopPropagation(), { passive: true }));
    r.addEventListener('click', () => this.oshita()); r.addEventListener('contextmenu', (e) => e.preventDefault()); yajirushi(r);
    r.addEventListener('keydown', (e) => this.kagi(e), true); r.addEventListener('keyup', (e) => { if (e.key === ' ' && this.space !== this.deta) e.preventDefault(); }, true);
    this.soto = (e) => { if (this.sagari || r.contains(e.target)) return; e.stopImmediatePropagation(); e.preventDefault(); if (e.type === 'keydown') { r.focus({ preventScroll: true }); this.kagi(e); } }; for (const e of ['keydown', 'keyup']) addEventListener(e, this.soto, true);   // 画面の外に合っている鍵の操作も、盤へは渡さない
    this.haba = () => { r.style.setProperty('--u', u() + 'px'); clearTimeout(this.machi); this.machi = setTimeout(() => this.kakinaosu?.(), 120); }; addEventListener('resize', this.haba);
    const a = app(); if (a) a.inert = true;
  }
  /** 鍵の操作。押しっぱなしは受けない。Tab は画面の中だけを回る */
  kagi(e) {
    if (e.repeat && ['Enter', ' '].includes(e.key)) return e.preventDefault(); if (e.key === ' ') this.space = this.deta;
    if (e.key === 'Tab') { e.preventDefault(); const l = $$('button', this.main).filter((x) => x.offsetParent && !x.closest('[inert]')), i = l.indexOf(document.activeElement); if (l.length) l[(i + (e.shiftKey ? -1 : 1) + l.length * 2 + (i < 0 && e.shiftKey ? 1 : 0)) % l.length].focus(); return; }
    if (['Enter', ' '].includes(e.key) && !e.target.closest?.('button')) { e.preventDefault(); this.oshita(); }
  }
  /** 釦の無い所を押した。次へ進める画面なら進む */
  oshita() { if (performance.now() - this.t1 > 380) this.osu?.(); }

  async hajime() {
    const my = ++this.ban, { root, v } = this; this.t1 = performance.now(); const yomu = yomikomu(v); await kagiru(kazari, 700); if (my !== this.ban) return;
    document.body.append(root); root.focus({ preventScroll: true }); this.t1 = performance.now(); const oou = toki(SHIZUKA ? 0 : 250);
    const b = this.b = await bashoOku(root); await kagiru(yomu, 4000); if (my !== this.ban) return;
    const e = async (p) => { try { return await kagiru(p, 2500) ?? null; } catch { return null; } };
    if (v.verdict === 'win') { const l = await Promise.all([v.jibun, ...v.mikata.slice(0, 3)].filter(Boolean).map((x) => e(kao(x)))); const [ji, ...tomo] = l.filter(Boolean); this.hitobito = [ji, ...narabeKae(tomo)].filter(Boolean).map((e) => ({ e, img: e.img, ji: e.fude ? 2 : 0, ashi: e.fude ? 0 : .3, rim: 2.6, alpha: 0, dark: 1, dx: 0 })); }
    if (my !== this.ban) return; await oou; root.classList.add('is-oota'); this.mawasu();
    makuMachi().then(() => my === this.ban && this[v.verdict](my)).catch((e) => { console.error('[結果] 決着の画面を出せない', e); if (my === this.ban) this.tsugi(); });   // つまずいても、次の画面へは必ず進む
  }
  /** 毎コマ */
  mawasu() {
    const f = (n) => { this.id = requestAnimationFrame(f); if (document.hidden || this.sagari || this.tomatta || n - this.mae < this.ma - 4) return; this.mae = n; susumeru(n); this.narabu(); this.ji.forEach((j) => j.kaku(this.F.t)); this.maiban?.(n); this.tenki?.(n); if (!this.han) this.b.kaku(SHIZUKA ? 9000 : n); }; this.id = requestAnimationFrame(f);   // 決着なしの絵は止め絵なので、場面は描かない
  }
  narabu() {
    const n = this.hitobito.length, k = this.P.k, oku = (f, a, c, soko) => { const p = hitoOku(f.e, a, 1.03), q = hitoOku(f.e, c, soko), H = innerHeight; if (soko < 1 && !f.e.fude) q.y += (f.sage ??= sageru(f.e, q.h / H, q.y / H)) * H; for (const s of ['h', 'x', 'y', 'toke']) f[s] = maze(p[s], q[s], k); f.x += f.dx * innerWidth; if (!f.ji) f.ashi = f.toke > .05 ? .95 : .3; };
    this.hoka.forEach((f) => oku(f, ...f.basho, f.soko ?? 1.03)); if (!n) return void (this.b.hito = this.hoka.filter((f) => f.alpha > .004)); const [a, c] = HITO[n];
    this.hitobito.forEach((f, i) => oku(f, a[i], c[i], KABE + .035));
    const [ji, ...tomo] = this.hitobito, H = innerHeight; if (tomo.length) { const h = H * .54, w = h * 2.5; this.kage ??= { img: kage(), ji: 0, ashi: 0, rim: 0 }; Object.assign(this.kage, { h, x: Math.max(innerWidth - w / 2 + w * .02, innerWidth * .70), y: H * 1.02, alpha: tomo[0].alpha * (1 - k) }); }
    this.b.hito = [...tomo.reverse(), ...(tomo.length ? [this.kage] : []), ji, ...this.hoka].filter((f) => f.alpha > .004);
  }

  // ---- 題の字
  async jiOku(iro, hikari) {
    const { verdict } = this.v, img = await image(at(JI[verdict])), n = [...KOTOBA[verdict]].length, W = innerWidth, H = innerHeight, d = Math.min(2, devicePixelRatio || 1); this.fude.replaceChildren(); this.ji = [];
    for (let i = 0; i < n; i++) {
      const [cx, cy, h] = verdict === 'draw' ? [.5 - JI_NANAME[i] * K * H / W, .5 + JI_NANAME[i], .205] : JI_OKU[verdict][i], hen = h * H * 1.32, j = fudeji(img, n, i, Math.min(1100, hen * d), iro), e = tag('<div class="ji"></div>');
      Object.assign(e.style, { left: cx * W - hen / 2 + 'px', top: cy * H - hen / 2 + 'px', width: hen + 'px', height: hen + 'px' }); e.append(j.c); this.fude.append(e); this.ji.push(j);
    }
    this.hikaraseru = () => { if (this.fude.classList.contains('is-hikaru')) return; this.ji.forEach((j) => { j.kaku(1); const c = hikaruji(j.c, ...hikari); c.className = 'hikaru'; j.c.after(c); }); void this.fude.offsetWidth; this.fude.classList.add('is-hikaru'); };
  }

  /** 絵を待つ。来なければ null */
  async yobu(p) { try { return await kagiru(p, 2500) ?? null; } catch { return null; } }
  /** 相手を立たせる。basho は、決着と次の画面での顔の場所 */
  tataseru(e, basho, more) { const f = e && { e, img: e.img, ji: e.fude ? 2 : 0, ashi: e.fude ? 0 : .3, rim: 3, alpha: 0, dark: .97, dx: 0, basho, ...more }; this.hoka = f ? [f] : []; return f; }

  // ---- 勝利。嵐の闇の中に字が書かれ、最後の1画で沖の雲が切れる
  async win(my) {
    const { b, v } = this, hard = v.level?.rate > 1 ? 1 : .55; await this.jiOku(...IRO.win); if (my !== this.ban) return; this.kakinaosu = () => this.jiNaosu(...IRO.win);
    Object.assign(b, { cam: [0, .95, 0], look: [0, .035], fov: 1.16, sora: .35, hizashi: .35, calm: 0, yami: 0, hard, akari: 0, kurasa: .9, hare: 0, ina: .6 }); this.hitobito.forEach((f) => Object.assign(f, { alpha: 0, dark: .93 }));
    const susumu = () => { if (my !== this.ban) return; v.reward?.spell ? this.jumon() : this.tsugi(); }; this.t1 = performance.now(); this.osu = susumu;
    if (SHIZUKA) { Object.assign(b, { kurasa: 0, calm: .22, akari: .10, hare: 1, hard: 0 }); this.hitobito.forEach((f, i) => Object.assign(f, { alpha: 1, dark: this.kuragari(i) })); this.F.t = 1; this.ji.forEach((j) => j.kaku(1)); this.hikaraseru(); await toki(1900); return susumu(); }
    b.to({ kurasa: .12 }, 300); this.hitobito.forEach((f, i) => ugokasu(f, { alpha: 1 }, 240, ease.out, 60 * i)); this.F.t = 0; ugokasu(this.F, { t: 1 }, 640, ease.line, 40); await toki(690); if (my !== this.ban) return;
    this.hikaraseru(); this.fude.classList.add('is-utsu'); b.to({ hard: 0, kurasa: 0 }, 420); b.to({ calm: .22, akari: .10, fov: 1.10 }, 900); b.to({ hare: 1 }, 640); this.hitobito.forEach((f, i) => { f.rim = 5; ugokasu(f, { dark: this.kuragari(i) }, 420, ease.out, 40 * i); ugokasu(f, { rim: 2.6 }, 900); });
    await toki(1250); susumu();
  }

  // ---- 敗北。相手が稲妻を背負って立つ。赤い夕映えは消す
  async lose(my) {
    const { b, v } = this; await this.jiOku(...IRO.lose); const f = this.tataseru(await this.yobu(aiteE(v.foe, 'lose').then(fuchidori)), AITE, { rim: 3.4 }); if (my !== this.ban) return; this.kakinaosu = () => this.jiNaosu(...IRO.lose);
    const raku = (power, ms) => { b.ochiru(0, power, ms); b.bolt = [.42, innerWidth / innerHeight * .30, 11]; };
    Object.assign(b, { cam: [0, .42, 0], look: [0, -.13], fov: .98, sora: .55, hizashi: .5, calm: 0, yami: .88, hard: .55, akari: 0, kurasa: .9, hare: 0, ina: .9 });
    const susumu = () => { if (my === this.ban) this.tsugi(); }; this.t1 = performance.now(); this.osu = susumu;
    if (SHIZUKA) { Object.assign(b, { kurasa: 0, akari: .58 }); if (f) Object.assign(f, { alpha: 1, dark: 0, rim: 1.3 }); this.F.t = 1; this.ji.forEach((j) => j.kaku(1)); this.hikaraseru(); await toki(1900); return susumu(); }
    this.enrai = Infinity; this.tenki = (n) => { if (n > this.enrai) { this.enrai = n + 5200 + Math.random() * 4200; raku(.9, 820); } };   // 時々、同じ所へ雷を落とす
    b.to({ kurasa: .1 }, 300); if (f) ugokasu(f, { alpha: 1 }, 260); this.F.t = 0; ugokasu(this.F, { t: 1 }, 640, ease.line, 40); await toki(690); if (my !== this.ban) return;
    this.hikaraseru(); this.fude.classList.add('is-utsu'); raku(1.3, 980); b.to({ akari: .58, kurasa: 0 }, 900); if (f) { ugokasu(f, { dark: 0 }, 700); ugokasu(f, { rim: 1.3 }, 900, ease.inout, 300); } this.enrai = performance.now() + 4600;
    await toki(1250); susumu();
  }

  // ---- 決着なし。自分たちの絵と相手の絵が、斜めの線で引き離される
  async draw(my) {
    const { v, root } = this, [aite, ji, ...tomo] = await Promise.all([aiteE(v.foe).then(fuchidori), v.jibun && kao(v.jibun), ...v.mikata.slice(0, 3).map(kao)].map((p) => this.yobu(Promise.resolve(p)))); await this.jiOku(...IRO.draw); if (my !== this.ban) return;
    const h = this.han = tag('<div class="wakare"><div class="han hidari"><i></i><b></b></div><div class="han migi"><i></i><b></b></div></div>'), kaku = () => $$('i', h).forEach((x, i) => x.replaceChildren(this.wakareE(i, aite, ji, tomo.filter(Boolean)))); kaku(); this.fude.before(h); this.kakinaosu = () => { kaku(); return this.jiNaosu(...IRO.draw); };
    const susumu = () => { if (my === this.ban) this.tsugi(kaku); }; this.t1 = performance.now(); this.osu = susumu;
    if (SHIZUKA) { this.F.t = 1; this.ji.forEach((j) => j.kaku(1)); this.hikaraseru(); await toki(1900); return susumu(); }
    h.classList.add('is-iri'); this.F.t = 0; ugokasu(this.F, { t: 1 }, 640, ease.line, 200); await toki(850); if (my !== this.ban) return; this.hikaraseru(); await toki(1150); susumu();
  }
  /** 片方の絵。同じ場面を、左は左へ、右は右へ向いて描く */
  wakareE(migi, aite, ji, tomo) {
    const { b } = this, c = cv(b.mae.width, b.mae.height), x = c.getContext('2d'), hard = +(this.v.level?.rate > 1), H = innerHeight;
    const oku = (e, p, more) => e && { e, img: e.img, ji: e.fude ? 2 : 0, rim: 2.2, alpha: 1, dark: 0, ...hitoOku(e, p, e.fude ? KABE + .035 : 1.03), ashi: e.fude ? 0 : .35, ...more }, nagasa = (e) => (e.fude ? 9 : (1 - e.kao.y) / e.kao.s), l = [...tomo].sort((p, q) => nagasa(q) - nagasa(p));   // 顔から下の長さ(頭いくつ分か)の順
    const { tomo: T } = WAKARE, t = l.length === 2 && nagasa(l[1]) < 1.25 ? [T[3][0], T[3][2]] : T[l.length] ?? [], ashimoto = l.length ? { img: kage(), ji: 0, ashi: 0, rim: 0, alpha: 1, h: H * .54, x: H * .28, y: H * 1.02 } : null;   // 胸までしか無い絵を空に浮かせない。味方の足元は、勝ちの画面と同じように闇に沈める
    b.tomeru(); Object.assign(b, { cam: [0, .9, 0], look: [migi ? .10 : -.12, .02], fov: 1, sora: 0, hizashi: 0, calm: 0, yami: 0, kurasa: 0, hare: 0, akari: migi && hard ? .34 : .5, hard: migi ? hard : 0 });
    b.hito = (migi ? [oku(aite, WAKARE.aite)] : [...l.map((e, i) => oku(e, t[i], { dark: .14 + .07 * i })).reverse(), ashimoto, oku(ji, WAKARE.jibun)]).filter(Boolean); b.kaku(9000);
    x.drawImage(b.canvas, 0, 0, c.width, c.height); x.drawImage(b.mae, 0, 0, c.width, c.height); x.globalCompositeOperation = 'multiply'; x.fillStyle = migi ? hard ? '#ffd9cc' : '#fff0e2' : '#e9eefa'; x.fillRect(0, 0, c.width, c.height);
    if (!migi && b.hito.at(-1)?.toke) { const g = x.createLinearGradient(0, c.height * .60, 0, c.height * .92); g.addColorStop(0, 'rgba(5,7,14,0)'); g.addColorStop(1, 'rgba(5,7,14,.94)'); x.globalCompositeOperation = 'source-over'; x.fillStyle = g; x.fillRect(0, c.height * .6, c.width, c.height); }   // 首までしか無い絵は、下の端を闇に沈める
    return c;
  }

  // ---- 呪文。相手の胸から光の糸が引き出され、呪文の紋を結び、魔導書の板が巻物のように開く
  async jumon() {
    const my = ++this.ban, { b, v, main, root } = this; this.osu = null; this.deta++; this.t1 = performance.now(); this.fude.classList.add('is-saru');
    const [e, m] = await Promise.all([this.yobu(aiteE(v.foe, 'win').then(fuchidori)), yomu(jumonNo(v))]); if (my !== this.ban) return;
    this.hitobito.forEach((f) => ugokasu(f, { alpha: 0, dx: -.05 }, 200, ease.in)); const f = this.tataseru(e, [JUMON.aite, JUMON.aite], { rim: 2.4, dark: .9, dx: .05 }); if (f) { ugokasu(f, { alpha: 1 }, 240, ease.out, 120); ugokasu(f, { dx: 0, dark: .16 }, 460, ease.out, 120); }
    const hikari = { calm: .16, akari: .24, hare: .22, kurasa: .22 }; if (SHIZUKA) Object.assign(b, hikari); else b.to(hikari, 420);
    const maki = this.maki = new Sho(root, m, mune, main); maki.oku(); root.classList.add('is-jumon'); this.kakinaosu = () => maki.oku();
    main.className = 'is-matsu'; main.replaceChildren(tag('<p class="shirase"></p>'), tag(`<div class="migishita">${susumu('受け取る')}</div>`)); waku(main); main.inert = true; const k = $('button', main), shirase = $('.shirase', main); k.onclick = () => { if (my === this.ban) this.tsugi(); };
    Promise.resolve(v.okuru?.jumon ?? { ok: true }).then((o) => { shirase.textContent = o.ok ? `${v.jibun?.name ? v.jibun.name + 'の' : ''}魔導書に加わりました。` : o.inai ? 'マイキャラクターにいないため、魔導書に入れられません。' : 'まだ魔導書に入っていません。次に抽出戦闘を開いた時に、自動で入ります。'; });
    const t0 = performance.now(); if (f && !SHIZUKA) { ugokasu(f, { rim: 6, dark: .02 }, 90, ease.out, TOKI.hikaru); setTimeout(() => ugokasu(f, { rim: 2.4, dark: .16 }, 760, ease.inout), TOKI.hikaru + 110); }   // 最後の点が光った時、相手の縁も照らす
    const deru = () => { if (!main.inert || my !== this.ban) return; main.className = ''; main.inert = false; if ([root, document.body].includes(document.activeElement)) k.focus({ preventScroll: true }); }; let hayai = SHIZUKA ? 1e6 : 0;
    this.maiban = (n) => maki.kaku(n - t0 + hayai); this.osu = () => { hayai = 1e6; deru(); };   // 押すと、書き終わった形まで飛ばす
    await toki(SHIZUKA ? 60 : 1500); deru();
  }
  kuragari(i) { return i ? .035 + .015 * i : 0; }
  async jiNaosu(iro, hikari) { const h = this.fude.classList.contains('is-hikaru'); if (!this.ji.length) return; await this.jiOku(iro, hikari); this.ji.forEach((j) => j.kaku(this.F.t)); if (h) { this.fude.classList.remove('is-hikaru'); this.hikaraseru(); } }

  // ---- 次に何をするか
  async tsugi(egakinaosu) {
    const my = ++this.ban, { b, v, main, root } = this, kachi = v.verdict === 'win'; this.osu = null; this.maiban = null; this.deta++; this.t1 = performance.now(); const [m, aite] = await Promise.all([suuji().catch(() => null), kachi && HYOUJOU[v.foe?.id]?.win ? this.yobu(aiteE(v.foe, 'win')) : null]); if (my !== this.ban) return;
    // 前の画面の物を去らせる
    this.ji.forEach((j) => j.kaku(1)); this.fude.classList.add('is-saru'); this.maki?.saru(); this.maki = null; root.classList.remove('is-jumon'); root.classList.add('is-tsugi'); setTimeout(() => { if (my === this.ban) { this.fude.replaceChildren(); this.ji = []; } }, 420);
    const r = v.reward, gaku = kachi && r?.gil > 0 ? gil(r.gil) : '', michita = kachi && r && !(r.gil > 0), tani = gaku ? 'ギル' : 'ラウンド', kazu = gaku || (!michita && v.rounds > 0 ? String(v.rounds) : '');
    main.className = 'is-matsu is-kabe-deru'; main.replaceChildren(...(v.verdict === 'lose' ? [] : [tag('<div class="kabe"></div>')]), tag(`<div class="ue">${modoru('ホームに戻る')}</div>`), tag('<div class="kekka-na"></div>'), tag(`<div class="migishita">${v.canLook ? shizuka('記録') : ''}${v.onChange ? shizuka('編成を変える') : ''}${susumu(v.onAgain ? 'もう一度戦う' : 'ホームに戻る')}</div>`));
    const na = $('.kekka-na', main), kotae = () => { if (!m) { const c = tag('<p class="dai"></p>'); return { c, kaku(n) { c.textContent = n + tani; } }; } const s = suujiKaku(m, kazu + tani, innerHeight * (gaku ? .135 : .118)); s.c.setAttribute('role', 'img'); s.c.setAttribute('aria-label', kazu + tani); return s; }; let suu = null;
    if (kazu) { suu = kotae(); suu.kaku(gaku && !SHIZUKA ? '0' : kazu); na.append(suu.c); }
    if (gaku) {   // 口座に入った後の所持金。まだ入っていなければ、いつ入るかを書く
      const p = tag('<p class="shoji" role="status">\u00a0</p>'); na.append(p); if (r.gil < r.rate) na.append(tag(`<p>今週は、上限の${gil(r.cap)}ギルまで受け取りました</p>`));
      Promise.resolve(v.okuru?.gil ?? { ok: true }).then((g) => { p.textContent = g.machi ? '所持金に入るのは、KPが承認した後です' : g.inai ? 'マイキャラクターにいないため、所持金に入れられません' : !g.ok ? '次に抽出戦闘を開いた時に、所持金に入ります' : g.zandaka == null ? '所持金に加わりました' : `所持金 ${gil(g.zandaka)}ギル`; });
    }
    if (michita) { na.classList.add('is-michita'); const t = new Date(r.from + 7 * 864e5 + 9 * 36e5); na.append(tag(`<p class="dai">今週は、上限の${gil(r.cap)}ギルまで受け取っています</p>`), tag(`<p>次に受け取れるのは、${t.getUTCMonth() + 1}月${t.getUTCDate()}日(月)の0時から</p>`)); }   // 週の始まりは、日本時間の月曜0時
    if (kachi && r?.hiraku) na.append(tag(`<p class="hiraku">${esc(r.hiraku)}に挑めるようになりました</p>`));
    if (!kachi && v.wake) na.append(tag(`<p class="wake">${(v.wake.match(/[^、。]+[、。]*/g) ?? []).map((t) => `<span>${esc(t)}</span>`).join('')}</p>`));
    this.kakinaosu = () => { egakinaosu?.(); waku(main); if (!suu) return; const s = kotae(); s.kaku(kazu); suu.c.replaceWith(s.c); suu = s; this.maiban = null; };
    waku(main); main.inert = true; const [home, ...l] = $$('button', main), ichi = l.at(-1), kaeru = v.onChange ? l.at(-2) : null, miru = v.canLook ? l[0] : null; home.onclick = () => this.yaru(v.onHome); ichi.onclick = () => this.yaru(v.onAgain ?? v.onHome); if (kaeru) kaeru.onclick = () => this.yaru(v.onChange); if (miru) miru.onclick = () => this.kiroku();
    void main.offsetWidth; main.className = '';
    // 場面を動かす。勝ちは、横を向いて沖の日を見る
    if (kachi) {
      const to = { calm: .85, akari: 0, hare: .92, kurasa: 0, look: [-.60, .015], fov: 1.02, hizashi: -.35 }; if (this.hoka.length) { this.hoka.forEach((f) => ugokasu(f, { alpha: 0, dx: .05 }, 200, ease.in)); this.P.k = 1; }   // 呪文の画面から来た時は、もう並び終えた形で出る
      if (SHIZUKA) { b.tomeru(); Object.assign(b, to); } else b.to(to, 700, ease.inout); this.hitobito.forEach((f, i) => ugokasu(f, { alpha: 1, dx: 0, dark: this.kuragari(i) }, 320, ease.out, this.hoka.length ? 160 : 0));
      if (aite) { const f = { e: aite, img: aite.img, ji: 0, ashi: .3, rim: 3, alpha: 0, dark: .9, dx: .02, basho: [SARU, SARU], soko: KABE + .035 }; this.hoka = [...this.hoka, f]; ugokasu(f, { alpha: 1, dx: 0 }, 420, ease.out, 300); ugokasu(f, { dark: .08 }, 700, ease.out, 300); }
    }
    ugokasu(this.P, { k: 1 }, 640, ease.inout); if (gaku && !SHIZUKA) this.kazoeru(suu, r.gil, 620, 260);
    await toki(SHIZUKA ? 60 : 380); if (my !== this.ban) return; main.inert = false; if ([root, document.body].includes(document.activeElement)) ichi.focus({ preventScroll: true });
    setTimeout(() => { if (my !== this.ban) return; this.ma = 1000 / 30; this.tomatta = !!this.han; }, 2600);   // 落ち着いた後は、描く回数を減らす
  }
  /** 額を 0 から数え上げる。1000ギルずつ */
  kazoeru(s, n, ms, ato) {
    const m = { n: 0 }, tani = n >= 1e4 ? 1000 : 1; let mae = ''; ugokasu(m, { n }, ms, (t) => 1 - (1 - t) ** 2.4, ato);
    this.maiban = () => { const t = gil(m.n >= n ? n : Math.floor(m.n / tani) * tani); if (t !== mae) { s.kaku(mae = t); } if (m.n >= n) { this.maiban = null; s.c.classList.add('is-kimari'); } };
  }
  /** 釦の行き先へ進む。二度は進まない。行き先でつまずいたら、もう一度押せるようにする */
  async yaru(f) { if (this.owari || !f) return; this.owari = true; this.main.inert = true; const modosu = () => { this.owari = false; this.main.inert = false; }; try { await f(); setTimeout(modosu, 6000); } catch (e) { console.error(e); modosu(); } }

  // ---- 記録。画面を下げて、後ろの盤と記録を読めるようにする
  kiroku() {
    const { root } = this, a = app(); if (this.sagari || this.owari) return; this.sagari = true; root.classList.add('is-sagaru'); root.inert = true; if (a) a.inert = false;
    const w = this.modoruE = tag(`<div class="ba kekka-modoru">${susumu('結果に戻る')}</div>`); w.style.setProperty('--u', u() + 'px'); TOMERU.forEach((e) => w.addEventListener(e, (x) => x.stopPropagation(), { passive: true })); w.addEventListener('keydown', (e) => { if (e.repeat && ['Enter', ' '].includes(e.key)) e.preventDefault(); }); document.body.append(w); waku(w); const k = $('button', w); k.focus({ preventScroll: true });
    k.onclick = () => { w.remove(); this.modoruE = null; if (a) a.inert = true; root.inert = false; root.classList.remove('is-sagaru'); this.sagari = false; $$('.shizuka', this.main)[0]?.focus({ preventScroll: true }); };
  }
  /** 片付ける */
  sutsu() { this.ban++; cancelAnimationFrame(this.id); this.root.remove(); this.modoruE?.remove(); removeEventListener('resize', this.haba); for (const e of ['keydown', 'keyup']) removeEventListener(e, this.soto, true); const a = app(); if (a) a.inert = false; if (ima === this) ima = null; }
}
