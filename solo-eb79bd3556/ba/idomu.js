// 挑む画面の場面。奥から VS、本人、名前、二つ名を並べる
//   const i = new Idomu(b, 奥の canvas, 手前の canvas);  await i.aite(相手, Hardか);  i.nanido(Hardか);  await i.saru()
import { image, ease } from './butai.js';
import { SHIZUKA, matsu, ugokasu, tomeru } from './ugoki.js';
import { tateji } from './tateji.js';

export const at = (f) => new URL('./e/' + f, import.meta.url).href, koma = () => new Promise(requestAnimationFrame);
const hi = (img) => (img.naturalWidth || img.width) / (img.naturalHeight || img.height);   // 縦1に対する横の長さ
/** 題字の絵がある相手。ここに無い相手は、名前を縦の筆の字にする */
export const DAIJI = { juris: { na: at('juris_na.webp'), futatsuna: at('juris_futatsuna.webp') } };
export const TACHI = { juris: at('juris.webp'), kunren: at('mato.svg') };
/** [左右の中心, 下の端, 高さ]。左右は画面の幅、上下は画面の高さに対する割合。二つ名の左右は、名前の中心からのずれ(高さに対する割合) */
const NARABI = { vs: [.40, .80, .86], futatsuna: [-.205, .475, .40], na: [.205, .985, .94], hon: [.60, 1.22, 1.28], mato: [.70, .93, .66] };
const VS_NASHI = [.60, .80, .86];      // 立ち絵の無い相手の時は、空いた右へ寄せる
const FUDE_HABA = .235;                // 絵の無い名前の、いちばん広い幅
const RAI = [-.2, -.30, 11];          // 雷の落ちる所と形
const FUDAN = { cam: [0, 1.55, 0], look: [0, .10], fov: 1.15, sun: -.35, calm: 0, kurasa: 0 };
const AKARI = [.74, .40];              // 普段の明るさ。右はHard
const KUNREN = { cam: [0, 2.3, 1.2], look: [0, -.27], fov: 1.15, sun: -.35, calm: .42, hard: 0, akari: 0, kurasa: 0 };
const SOKU = 'cubic-bezier(.16,.8,.24,1)', L = 4000;

export class Idomu {
  mono = {}; hashiri = []; ban = 0; enrai = 0; kounan = false; kunren = false;
  constructor(b, oku, mae) { this.b = b; this.mae = mae; }

  /** 並べる物を、今の画面の大きさに合わせて置く */
  oku() {
    const W = innerWidth, H = innerHeight, nx = Math.max(NARABI.na[0] * W, .325 * H);   // 横の狭い画面でも、二つ名が左へはみ出さない
    for (const m of Object.values(this.mono)) {
      const [x, y, h] = m.toko === 'vs' && !this.mono.hon ? VS_NASHI : NARABI[m.toko === 'hon' && this.kunren ? 'mato' : m.toko];
      Object.assign(m, { x: (m.toko === 'na' ? nx : m.toko === 'futatsuna' ? nx + x * H : x * W) + (m.dx ?? 0) * W, y: (y + (m.dy ?? 0)) * H, h: h * H });
      if (m.fude) { const s = Math.min(1, H * FUDE_HABA / (m.h * hi(m.img))); m.y -= m.h * (1 - s) / 2; m.h *= s; }   // 短い名前は幅で決まる
    }
  }
  narabu() { this.b.hito = ['vs', 'futatsuna', 'na', 'hon'].map((k) => this.mono[k]).filter((m) => m?.deta); }
  subete() { this.keshi(); Object.values(this.mono).forEach((m) => { m.deta = true; }); this.narabu(); }
  keshi() { this.hashiri.forEach((c) => c.remove()); this.hashiri = []; }
  /** 毎コマ。時々、同じ所へ雷を落とす */
  maiban(now) { this.oku(); if (!this.mono.vs?.deta) return; if (now > this.enrai) { this.enrai = now + 5200 + Math.random() * 4200; this.raku(.85); } }
  raku(power = 1, ms = 760) { this.b.ochiru(0, power, ms); this.b.bolt = [...RAI]; }

  // ---- 題字を走らせる。1枚だけ描いて写し取り、clip-path で開く。走り終えたら、光の当たる本物に替える
  /** wake は、VS の片方だけを残す時の 'V' か 'S' */
  utsusu(m, wake) {
    const { b, mae } = this, k0 = b.kurasa; b.kurasa = 0; b.hito = [m]; b.render(); b.kurasa = k0;
    const c = document.createElement('canvas'), x = c.getContext('2d'), k = mae.width / innerWidth; c.className = 'hashiri'; c.width = mae.width; c.height = mae.height;
    if (wake) {
      const w = m.h * hi(m.img), l = m.x - w / 2, t = m.y - m.h, s = wake === 'V' ? -L : L, kiru = (y) => l + w * (.659 - .230 * (y - t) / m.h);
      x.setTransform(k, 0, 0, k, 0, 0); x.beginPath(); x.moveTo(kiru(-L), -L); x.lineTo(kiru(L), L); x.lineTo(kiru(L) + s, L); x.lineTo(kiru(-L) + s, -L); x.clip(); x.setTransform(1, 0, 0, 1, 0, 0);
    }
    x.drawImage(mae, 0, 0); if (wake) mae.before(c); else mae.after(c);   // VS は本人の後ろ、名前は手前
    this.hashiri.push(c); return c;
  }
  /** 写しを [dx, dy] の向きへ開く */
  hashirase(c, m, [dx, dy], ms, ato, oshi = 46) {
    const w = m.h * hi(m.img), kado = [m.x - w / 2, m.x + w / 2].flatMap((x) => [m.y - m.h, m.y].map((y) => x * dx + y * dy));
    const han = (t) => `polygon(${[[-dy, dx, 0], [dy, -dx, 0], [dy, -dx, 1], [-dy, dx, 1]].map(([p, q, z]) => `${(dx * (t - L * z) + p * L).toFixed(1)}px ${(dy * (t - L * z) + q * L).toFixed(1)}px`).join(',')})`;
    return c.animate([{ clipPath: han(Math.min(...kado) - 4), transform: `translate(${-dx * oshi}px,${-dy * oshi}px)` }, { clipPath: han(Math.max(...kado) + 4), transform: 'none' }], { duration: ms, delay: ato, easing: SOKU, fill: 'both' }).finished.catch(() => {});
  }
  /** 入り。本人が闇から浮かび、VS が2画で斬り込み、二つ名と名前が縦に走り、雷が落ちて明るくなる */
  toujou(my) {
    const { b, mono: { vs, futatsuna, na, hon } } = this, akari = this.kunren ? 0 : AKARI[+this.kounan]; this.oku(); b.akari = akari;   // 写しは、明るい時の色で取る
    const sumi = async (m, cs) => { if (my !== this.ban) return; m.deta = true; this.narabu(); await koma(); await koma(); cs.forEach((c) => c.remove()); };
    const v = vs && this.utsusu(vs, 'V'), s = vs && this.utsusu(vs, 'S'), d = na && this.utsusu(na), f = futatsuna && this.utsusu(futatsuna);
    if (hon) { Object.assign(hon, { deta: true, alpha: 0, dark: 1, dx: .035 }); ugokasu(hon, { alpha: 1 }, 260); ugokasu(hon, { dx: 0 }, 900); ugokasu(hon, { dark: 0 }, 460, ease.inout, 400); }
    this.narabu(); Object.assign(b, { akari: 0, kurasa: 1 }); b.to({ kurasa: 0 }, 420); b.to({ akari }, 620, ease.out, 640); this.enrai = performance.now() + 5600;
    if (vs) { setTimeout(() => my === this.ban && this.raku(1.1, 900), 900); Promise.all([this.hashirase(v, vs, [.80, .60], 210, 240), this.hashirase(s, vs, [-.614, .789], 210, 400)]).then(() => sumi(vs, [v, s])); }
    if (f) this.hashirase(f, futatsuna, [0, 1], 330, 520, 40).then(() => sumi(futatsuna, [f]));
    if (d) this.hashirase(d, na, [0, 1], 440, 660, 60).then(() => sumi(na, [d]));
  }
  /** 相手を出す。iri が偽なら、動かさずにすぐ並べる(前の画面から戻った時) */
  async aite(foe, kounan, iri = true) {
    const my = ++this.ban, { b } = this; this.kunren = foe.kind === 'kunren'; this.kounan = !!kounan; const e = DAIJI[foe.id];
    const [na, futatsuna, hon, vs] = await Promise.all([e ? image(e.na) : tateji(foe.name), e && image(e.futatsuna), TACHI[foe.id] && image(TACHI[foe.id]), !this.kunren && image(at('vs.webp'))]);
    if (my !== this.ban) return; tomeru(); this.keshi(); this.mono = {};
    const ireru = (toko, img, more) => { if (img) this.mono[toko] = { toko, img, alpha: 1, dark: 0, ...more }; };   // ji は字(1 は場面の光に合う色、2 は元の色)
    ireru('vs', vs, { ji: 2, ashi: 0 }); ireru('futatsuna', futatsuna, { ji: 1, ashi: 0 }); ireru('na', na, { ji: this.kunren ? 2 : 1, ashi: 0, fude: !e }); ireru('hon', hon);
    b.tomeru(); Object.assign(b, structuredClone(this.kunren ? KUNREN : { ...FUDAN, hard: +this.kounan, akari: AKARI[+this.kounan] })); this.oku(); this.enrai = performance.now() + 4200;
    if (SHIZUKA || !iri) this.subete(); else this.toujou(my);
  }
  /** 難しさを替える。Hardは、雷が落ちて、雨と赤い夕映えになる */
  nanido(kounan) { this.kounan = kounan; const { b } = this; b.to({ hard: +kounan, akari: AKARI[+kounan] }, kounan ? 700 : 900, ease.inout); if (kounan) { this.raku(1.2, 900); this.enrai = performance.now() + 5200; } }
  /** 去る。字が先に切れ、本人が闇へ下がる */
  async saru() {
    this.ban++; this.subete(); const { vs, futatsuna, na, hon } = this.mono;
    for (const [m, ato] of [[futatsuna, 0], [na, 30], [vs, 70]]) ugokasu(m, { alpha: 0, dy: -.03 }, 200, ease.in, ato);
    ugokasu(hon, { dark: 1, alpha: 0, dx: .06 }, 300, ease.in, 60); await matsu(360); if (this.b.hito.some((m) => m === na)) this.b.hito = [];
  }
}
