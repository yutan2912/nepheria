// 呪文のスクロール。胸から引き出した光の糸が、その呪文の紋の点を順に結び、最後の点が光った所から、魔導書の板が巻物のように上下へ開く。
// 見た目はアプリの魔導書の窓に合わせる(夜色の板、右上からの同心円、点線の目盛り、系統の色と印、明朝の名、大きな級)。紙・木の軸・筆の字は使わない。
//   const m = await yomu({ name, en, grade, school });          名のほかは、無くても出る
//   const s = new Sho(root, m, () => [胸のx, 胸のy], 前に置く物);  s.oku();  毎コマ s.kaku(始まりからのms);  s.saru();
// 時刻はすべて kaku に渡した値だけで決まる。大きな値を渡せば、書き終わった形になる
import { SHIZUKA } from './ugoki.js';
import { tag, esc } from './sen.js';
import { mon, KEITOU, IRO } from './mon.js';

/** 板の場所。x は画面の幅、ほかは高さに対する割合。ue は、紋の所が板の高さの何割か */
const BASHO = { x: .335, y: .425, haba: .86, taka: .64, ue: .47 };
/** 始まりからの時刻(ms)。糸が最初の点に着く、最後の点が光る、板が開き終わる、名が出る、落ち着く */
export const TOKI = { tsuku: 540, hikaru: 1080, hiraita: 1600, na: 1420, sunda: 2700 };

const hyou = (() => { const href = new URL('./sho.css', import.meta.url).href; let l = [...document.querySelectorAll('link')].find((x) => x.href === href); if (l?.sheet) return 0; if (!l) document.head.append(l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href })); return new Promise((ok) => { l.addEventListener('load', ok); l.addEventListener('error', ok); }); })();
const kagiru = (x) => Math.min(1, Math.max(0, x)), yuru = (t, a, ms, e) => { const k = kagiru((t - a) / ms); return e ? e(k) : k; };
const dete = (k) => 1 - (1 - k) ** 3, hayai = (k) => (k >= 1 ? 1 : 1 - 2 ** (-9 * k)), iki = (k) => (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2);
const ransuu = (s) => () => (s = s * 16807 % 2147483647) / 2147483647, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',');

export async function yomu(s) {
  const [mark, iro] = KEITOU[s.school] ?? ['呪', IRO.usui]; await Promise.race([Promise.all([hyou, document.fonts.load('700 40px "Shippori Mincho"', s.name + mark + '1234567級').catch(() => 0)]), new Promise((ok) => setTimeout(ok, 1500))]);   // 書体が来なくても、別の明朝で出す
  return { ...s, mark, iro, mon: mon(s.name, s.grade) };
}

export class Sho {
  constructor(root, m, mune, mae = null) {
    const { mon: k } = this.m = m, r = ransuu(7); this.mune = mune; this.c = rgb(m.iro);
    this.e = tag(`<div class="sho" style="--c:${m.iro}"><div class="s-ita" role="img" aria-label="呪文《${esc(m.name)}》${m.grade ? ` ${m.grade}級` : ''}${m.school ? ` ${m.school}` : ''}"><div class="s-kami"><i class="s-hamon"></i><svg class="s-mon" viewBox="0 0 ${k.w} ${k.h}" preserveAspectRatio="none">${k.sou.map((y) => `<line x1="0" x2="${k.w}" y1="${y}" y2="${y}"/>`).join('')}</svg><b class="s-in">${m.mark}</b><p class="s-na" data-na="${esc(m.name)}">${esc(m.name)}</p>${m.en ? `<p class="s-en">${esc(m.en)}</p>` : ''}${m.grade ? `<p class="s-kyuu">${m.grade}<small>級</small></p>` : ''}<i class="s-teri"></i></div><div class="s-maki s-a"><i></i></div><div class="s-maki s-b"><i></i></div></div><canvas></canvas></div>`);
    root.insertBefore(this.e, mae); const q = (s) => this.e.querySelector(s); this.ita = q('.s-ita'); this.kami = q('.s-kami'); this.maki = [q('.s-a'), q('.s-b')]; this.cv = q('canvas');
    this.ito = Array.from({ length: 30 }, (_, i) => ({ a: 20 + r() * 210, ms: 300 + r() * 60, p: [r(), r(), r(), r()], k: .35 + r() * .65, futo: i % 7 ? 1.1 : 2 }));
    this.kona = Array.from({ length: 46 }, () => ({ h: r() * Math.PI * 2, v: .25 + r(), i: 420 + r() * 620, s: .5 + r(), n: r() }));   // 点が光った時に散る粉
  }
  /** 今の画面の大きさに合わせる */
  oku() {
    const W = innerWidth, H = innerHeight, d = this.d = Math.min(2, devicePixelRatio || 1), w = BASHO.haba * H, h = BASHO.taka * H, l = BASHO.x * W - w / 2, t = BASHO.y * H - h / 2, uh = h * BASHO.ue, { mon: k } = this.m; Object.assign(this.cv, { width: W * d, height: H * d });
    Object.assign(this.ita.style, { left: l + 'px', top: t + 'px', width: w + 'px', height: h + 'px' }); this.ita.style.setProperty('--n', [...this.m.name].length); const [mx, my] = this.mune(), hoshi = k.ten.map(([x, y]) => ({ x: l + x / k.w * w, y: t + y / k.h * uh }));
    // 糸の道。点から点へ、1本ずつ間を置いて走る
    const nag = hoshi.slice(1).map((p, i) => Math.hypot(p.x - hoshi[i].x, p.y - hoshi[i].y)), wa = nag.reduce((a, b) => a + b, 0), michi = []; let ta = TOKI.tsuku; hoshi[0].t = ta;
    nag.forEach((n, i) => { const p = hoshi[i], q = hoshi[i + 1], ms = (TOKI.hikaru - TOKI.tsuku) * (.4 / nag.length + .6 * n / wa), N = Math.max(6, Math.ceil(n / 7)); for (let j = 0; j < N; j++) { const u = j / N, e = iki(u); michi.push({ x: p.x + (q.x - p.x) * e, y: p.y + (q.y - p.y) * e, t: ta + ms * u }); } q.t = ta += ms; }); michi.push({ ...hoshi.at(-1) });
    this.g = { W, H, w, h, l, t, uh, my, mx, ym: hoshi.at(-1).y - t, hoshi, michi, s: H / 720 }; this.shizuka = false;
  }
  /** t は、始まりからの時間(ms) */
  kaku(t) {
    if (this.shimatta) return; const { g, d, cv, c } = this, { H, s } = g, x = cv.getContext('2d'); this.ima = t;
    this.itaKaku(t); x.setTransform(d, 0, 0, d, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, g.W, H); x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round';
    this.mizu(x, t); this.itoKaku(x, t); this.monKaku(x, t); this.sunda = t > TOKI.sunda;
  }
  /** 板。最後の点を通る光の線から、上下に開く。巻いてある所は、開くほど細くなり、開き切ると線と点だけが残る */
  itaKaku(t) {
    const { g, kami, maki, ita } = this, hi = yuru(t, TOKI.hikaru + 110, TOKI.hiraita - TOKI.hikaru - 110, hayai); if (this.shizuka) return; this.shizuka = t > TOKI.sunda;
    const ue = g.ym * (1 - hi), shita = (g.h - g.ym) * (1 - hi), futo = yuru(1 - hi, 0, .5, dete); ita.style.visibility = t < TOKI.hikaru + 110 ? 'hidden' : 'visible';
    kami.style.clipPath = hi >= 1 ? 'none' : `inset(${ue}px -4px ${shita}px -4px)`; maki.forEach((m, i) => { m.style.transform = `translateY(${i ? -shita : ue}px)`; m.style.setProperty('--futo', futo.toFixed(3)); });
    const oku = (k, v) => ita.style.setProperty(k, v.toFixed(3)); oku('--hamon', yuru(t, TOKI.hikaru + 60, 900, dete)); oku('--in', yuru(t, TOKI.na - 150, 170, dete)); oku('--na', yuru(t, TOKI.na, 420, iki)); oku('--netsu', 1 - yuru(t, TOKI.na + 260, 620)); oku('--en', yuru(t, TOKI.na + 260, 260)); oku('--kyuu', yuru(t, TOKI.na + 180, 260, dete)); oku('--teri', yuru(t, TOKI.na + 520, 620, iki));
  }
  /** 濡れた石と海への照り返し */
  mizu(x, t) {
    const { g, c } = this, k = yuru(t, TOKI.hikaru, 380, dete) * (1 - .45 * yuru(t, TOKI.hiraita, 900)); if (k < .01) return; const cx = g.l + g.w / 2, y = g.H * .905, rx = g.w * .62; x.save(); x.translate(cx, y); x.scale(1, .16); const r = x.createRadialGradient(0, 0, 0, 0, 0, rx); r.addColorStop(0, `rgba(${c},${.30 * k})`); r.addColorStop(.45, `rgba(${c},${.12 * k})`); r.addColorStop(1, `rgba(${c},0)`); x.fillStyle = r; x.fillRect(-rx, -rx, rx * 2, rx * 2); x.restore();
  }
  hikari(x, px, py, r, iro, a) { if (a < .004 || r < .5) return; const k = x.createRadialGradient(px, py, 0, px, py, r); k.addColorStop(0, `rgba(${iro},${a})`); k.addColorStop(.18, `rgba(${iro},${a * .45})`); k.addColorStop(.5, `rgba(${iro},${a * .1})`); k.addColorStop(1, `rgba(${iro},0)`); x.fillStyle = k; x.fillRect(px - r, py - r, r * 2, r * 2); }
  /** 胸の光と、そこから最初の点まで飛ぶ糸 */
  itoKaku(x, t) {
    const { g, ito, c } = this, { H, mx, my } = g, p0 = g.hoshi[0], mu = yuru(t, 0, 160, dete) * (1 - yuru(t, 520, 420)); if (t > TOKI.tsuku + 520) return;
    this.hikari(x, mx, my, H * .20, '176,212,255', .95 * mu); this.hikari(x, mx, my, H * .05, '255,255,255', mu);
    for (const i of ito) {
      const h = yuru(t, i.a, i.ms, iki), q = yuru(t, i.a + 110, i.ms + 60, iki); if (h <= .001 || q >= .999) continue; const X = [mx, mx - H * (.10 + .26 * i.p[0]), p0.x + H * (.16 + .50 * i.p[1]), p0.x], Y = [my, my + H * (i.p[2] - .72) * .95, p0.y + H * (i.p[3] - .5) * .74, p0.y], N = 22, iti = (s) => { const z = 1 - s, a = z * z * z, b = 3 * z * z * s, e = 3 * z * s * s, f = s * s * s, y = Math.sin(s * 8 + t * .006 + i.p[0] * 9) * H * .012 * s * z * 4; return [a * X[0] + b * X[1] + e * X[2] + f * X[3], a * Y[0] + b * Y[1] + e * Y[2] + f * Y[3] + y]; };
      const ushi = iti(q), saki = iti(h), k = x.createLinearGradient(...ushi, ...saki); x.beginPath(); for (let n = 0; n <= N; n++) x.lineTo(...iti(q + (h - q) * n / N));
      const so = (iro, a, w) => { const k = x.createLinearGradient(...ushi, ...saki); k.addColorStop(0, `rgba(${iro},0)`); k.addColorStop(.7, `rgba(${iro},${a * .7})`); k.addColorStop(1, `rgba(${iro},${a})`); x.strokeStyle = k; x.lineWidth = w * g.s; x.stroke(); }; so('120,170,255', .16 * i.k, 9 * i.futo); so('224,238,255', .95 * i.k, 1.5 * i.futo); this.hikari(x, ...saki, 13 * g.s * i.futo, '224,238,255', .75 * i.k);
    }
    const atsumari = yuru(t, 330, TOKI.tsuku - 330) * (1 - yuru(t, TOKI.tsuku, 300)); this.hikari(x, p0.x, p0.y, H * .10 * atsumari, '224,238,255', .8 * atsumari); this.hikari(x, p0.x, p0.y, H * .17 * atsumari, c, .5 * atsumari);
  }
  /** 紋。糸の束が点を順に結び、線に締まる */
  monKaku(x, t) {
    if (t < TOKI.tsuku) return; const { g, c } = this, { hoshi, michi, H, s } = g, S = s * 2.35, haba = 1.5 * S, sh = '255,246,238', deta = michi.filter((p) => p.t <= t), i = deta.length, tsugi = michi[i]; if (tsugi && i) { const m = deta[i - 1], u = (t - m.t) / (tsugi.t - m.t || 1); deta.push({ x: m.x + (tsugi.x - m.x) * u, y: m.y + (tsugi.y - m.y) * u, t }); }
    const last = hoshi.at(-1), ato = t - last.t, shizu = Math.exp(-Math.max(0, ato) / 650), michiru = (l = deta) => { x.beginPath(); for (const p of l) x.lineTo(p.x, p.y); };
    if (deta.length > 1) {
      for (const [w, a] of [[13, .022], [10, .028], [7.6, .036], [5.4, .05], [3.8, .07], [2.4, .12]]) { michiru(); x.strokeStyle = `rgba(${c},${a * (.42 + .58 * shizu)})`; x.lineWidth = haba * w; x.stroke(); }
      x.globalCompositeOperation = 'source-over'; michiru(); x.strokeStyle = `rgb(${c})`; x.lineWidth = haba; x.stroke(); x.globalCompositeOperation = 'lighter';
      // 走ったばかりの所は、まだ束がほどけていて白い
      const atarashii = deta.filter((p) => t - p.t < 420); if (atarashii.length > 1) { for (const k of [-2, -1, 1, 2]) { x.beginPath(); for (const p of atarashii) { const o = (t - p.t), f = H * .013 * k * Math.exp(-o / 120) * Math.sin(p.t * .045 + k * 1.9); x.lineTo(p.x + f * .5, p.y + f); } x.strokeStyle = `rgba(${sh},.34)`; x.lineWidth = 1.2 * s; x.stroke(); } for (let n = 1; n < atarashii.length; n++) { const p = atarashii[n - 1], q = atarashii[n], a = Math.exp(-(t - q.t) / 130); if (a < .03) continue; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.strokeStyle = `rgba(${sh},${a})`; x.lineWidth = haba * 1.25; x.stroke(); } }
      if (tsugi) { const p = deta.at(-1); this.hikari(x, p.x, p.y, H * .075, c, .85); this.hikari(x, p.x, p.y, H * .026, sh, 1); }
      // 落ち着いた後は、時々、光が線を伝う
      if (!SHIZUKA && ato > 2600) { const T = 4600, u = (ato - 2600) % T / 900; if (u < 1) { const p = michi[Math.min(michi.length - 1, Math.floor(iki(u) * michi.length))], a = Math.sin(u * Math.PI); this.hikari(x, p.x, p.y, H * .05, c, .6 * a); this.hikari(x, p.x, p.y, H * .016, sh, .9 * a); } }
    }
    hoshi.forEach((p, i) => {
      const o = t - p.t; if (o < 0) return; const saigo = i === hoshi.length - 1, hajime = !i, de = 1 + 1.5 * (1 - dete(kagiru(o / 260))), r = (hajime ? 3.4 : saigo ? 4.4 : 2.5) * S * de, hi = Math.exp(-o / 200), wa = dete(kagiru(o / 520));
      this.hikari(x, p.x, p.y, H * (saigo ? .30 : .085) * (.5 + .5 * hi), c, .8 * hi); if (saigo) this.hikari(x, p.x, p.y, H * .85, c, .34 * Math.exp(-o / 150)); this.hikari(x, p.x, p.y, H * (saigo ? .13 : .035), sh, hi);
      for (const n of saigo ? [0, 1, 2] : [0]) { const u = kagiru((o - n * 90) / (saigo ? 760 : 420)); if (u <= 0 || u >= 1) continue; x.beginPath(); x.arc(p.x, p.y, r + H * (saigo ? .36 : .06) * dete(u), 0, 7); x.strokeStyle = `rgba(${c},${(saigo ? .7 : .8) * (1 - u) ** 2})`; x.lineWidth = (saigo ? 2 : 1.6) * s; x.stroke(); }
      if (o < 900) this.kona.slice(saigo ? 0 : (i * 7) % 30, saigo ? 46 : (i * 7) % 30 + 8).forEach((k) => { const u = o / k.i; if (u >= 1) return; const l = H * (saigo ? .19 : .07) * k.v * dete(u), a = (1 - u) ** 1.6; x.fillStyle = `rgba(${k.n < .4 ? sh : c},${a})`; x.beginPath(); x.arc(p.x + Math.cos(k.h) * l, p.y + Math.sin(k.h) * l + H * .03 * u * u, 1.5 * s * k.s, 0, 7); x.fill(); });
      if (hajime) { x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; x.fillStyle = IRO.yoru; x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.fill(); x.strokeStyle = `rgb(${c})`; x.lineWidth = haba; x.stroke(); }
      else { x.globalCompositeOperation = 'source-over'; x.fillStyle = `rgb(${c})`; x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.fill(); }
      x.globalCompositeOperation = 'lighter'; if (saigo) { const iki = SHIZUKA ? 0 : Math.sin(Math.max(0, o - 1500) / 620) * .5 * kagiru((o - 1500) / 900); x.beginPath(); x.arc(p.x, p.y, 8 * S * de + iki * 1.6 * S, 0, 7); x.strokeStyle = `rgba(${c},${.42 + .16 * iki})`; x.lineWidth = S; x.stroke(); this.hikari(x, p.x, p.y, H * .07, c, .30 + .10 * iki); }
      if (hi > .06) { x.fillStyle = `rgba(${sh},${hi})`; x.beginPath(); x.arc(p.x, p.y, r * .8, 0, 7); x.fill(); }
      if (o < 240 && !saigo) { const a = (1 - o / 240), l = H * .06 * a; for (const [dx, dy] of [[1, 0], [0, 1]]) { x.strokeStyle = `rgba(${sh},${a * .8})`; x.lineWidth = 1.4 * s; x.beginPath(); x.moveTo(p.x - dx * l, p.y - dy * l); x.lineTo(p.x + dx * l, p.y + dy * l); x.stroke(); } }
    });
    // 最後の点から左右へ走る光の線。これが割れて、板が開く
    if (ato > 0 && ato < 900) {
      const nobi = hayai(kagiru(ato / 170)), hi = yuru(t, TOKI.hikaru + 110, TOKI.hiraita - TOKI.hikaru - 110, hayai), a = 1 - yuru(ato, 230, 520), y0 = g.t + g.ym, L = last.x + (g.l - g.w * .03 - last.x) * nobi, R = last.x + (g.l + g.w * 1.03 - last.x) * nobi;
      for (const y of hi > 0 ? [y0 - g.ym * hi, y0 + (g.h - g.ym) * hi] : [y0]) { const sen = (w, iro, a) => { const k = x.createLinearGradient(L, 0, R, 0); k.addColorStop(0, `rgba(${iro},0)`); k.addColorStop(.08, `rgba(${iro},${a})`); k.addColorStop(.92, `rgba(${iro},${a})`); k.addColorStop(1, `rgba(${iro},0)`); x.fillStyle = k; x.fillRect(L, y - w / 2, R - L, w); }; sen(26 * s, c, .16 * a); sen(9 * s, c, .34 * a); sen(2.4 * s, sh, a); }
    }
  }
  /** 閉じる。板が光の線に戻り、消える */
  saru() {
    this.shimatta = true; const { g, e, kami, maki, ita, cv, c } = this, t0 = performance.now(), MS = SHIZUKA ? 1 : 260, x = cv.getContext('2d'), utsusu = Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height }); utsusu.getContext('2d').drawImage(cv, 0, 0); ita.style.visibility = 'visible';
    const f = () => {
      const k = kagiru((performance.now() - t0) / MS), h = k ** 2.4, a = g.ym * h, b = (g.h - g.ym) * h; kami.style.clipPath = `inset(${a}px -4px ${b}px -4px)`; maki.forEach((m, i) => { m.style.transform = `translateY(${i ? -b : a}px)`; m.style.setProperty('--futo', Math.min(1, h * 3).toFixed(3)); }); ita.style.opacity = 1 - yuru(k, .82, .18);
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, cv.width, cv.height); x.globalAlpha = 1 - yuru(k, .35, .5); x.drawImage(utsusu, 0, 0); x.globalAlpha = 1; x.setTransform(this.d, 0, 0, this.d, 0, 0); x.globalCompositeOperation = 'lighter'; const q = yuru(k, .55, .35) * (1 - yuru(k, .9, .1)); if (q > .01) for (const [w, i, n] of [[22, c, .22], [2.4, '255,246,238', 1]]) { x.fillStyle = `rgba(${i},${n * q})`; x.fillRect(g.l, g.t + g.ym - w * g.s / 2, g.w, w * g.s); }
      if (k < 1 && e.isConnected) requestAnimationFrame(f); else e.remove();
    }; f();
  }
}
