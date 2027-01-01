// ホームの題「星を解く者」。字が近くから集まり、その間に北斗七星の線が走る(字と同じ緩急) → 一拍おく → 線と星・菱形・裂け目が、いっぺんに光る。最後は完成の1枚だけが残り、時々、光が北斗をたどる
// 字の切り分け [左, 右] と、どこから来るか [横, 縦]。傾けない。読む順に、1字ずつ止まる
const JI = [[0, 232, -58, 46], [232, 342, 10, -74], [342, 549, -20, -58], [549, 622, 26, 72], [622, 880, 70, -24]];
// 「解」と「く」は縁が触れ合うので、まっすぐ切らずに字の隙間をたどる
const SUKI = [[558, 0], [558, 330], [555, 345], [553, 360], [553.7, 369.5], [549.5, 377], [547, 386], [545, 400], [545, 620]], ten = (L) => `polygon(${L.map(([x, y]) => `${x}px ${y}px`).join(',')})`;
const KIRU = JI.map(([a, b], i) => i === 2 ? ten([[a, 620], [a, 0], ...SUKI]) : i === 3 ? ten([...SUKI, [b, 620], [b, 0]]) : `inset(0 ${880 - b}px 0 ${a}px)`);
const YORU = 2100, ZURE = 170, TOMARU = YORU + ZURE * 4, HIKARU = TOMARU + 480, KANKYU = [.6, 0, .12, 1];   // 寄る → 止まる → 一拍おく → 光る
const Q = [[42.4, 443.6], [221, 318.3], [360, 324.7], [531.2, 318.3], [622.5, 428.5], [853.6, 324.8], [815.4, 156.4]];   // 北斗の星(880×620 の中の場所)
const na = Q.slice(1).map(([x, y], i) => Math.hypot(x - Q[i][0], y - Q[i][1])), zen = na.reduce((a, b) => a + b);
/** 線の先が、それぞれの星に着く時刻(0〜1)。字と同じ緩急の曲線を逆にたどる */
const TSUKU = Q.map((_, i) => { const v = na.slice(0, i).reduce((a, b) => a + b, 0) / zen, [a, b, c, d] = KANKYU, B = (t, p, q) => 3 * (1 - t) ** 2 * t * p + 3 * (1 - t) * t * t * q + t ** 3; let l = 0, h = 1; for (let k = 0; k < 30; k++) { const m = (l + h) / 2; if (B(m, b, d) < v) l = m; else h = m; } return B(l, a, c); });

const MAWARU = 1500, MA = [20000, 45000], TAMA = 260, O = na.reduce((l, v) => [...l, Math.min(1, l.at(-1) + v / zen)], [0]);   // 待っている間に北斗をたどる光: 速さ、間(最初と2回目から)、光の大きさ

export function rogo(el, SO) {
  el.innerHTML = `<img class="ka" alt=""><div>${KIRU.map((k) => `<span><img class="ji" alt="" style="clip-path:${k};"></span>`).join('')}</div>
<svg viewBox="0 0 880 620" aria-hidden="true"><defs><filter id="hs-lb" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter><mask id="hs-lm" maskUnits="userSpaceOnUse" x="0" y="0" width="880" height="620"><g filter="url(#hs-lb)"><path d="M${Q.map((p) => p.join(' ')).join('L')}" fill="none" stroke="#fff" stroke-width="34" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 2"/>${Q.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="58" fill="#fff"/>`).join('')}</g></mask></defs><image width="880" height="620" mask="url(#hs-lm)"/></svg>
<img class="fin" alt=""><img class="hi sen" alt=""><img class="hi moto" alt=""><img class="hi oku" alt=""><i class="tama"><img alt=""></i><img class="hi yo" alt="">`;
  const $ = (q) => el.querySelector(q), $$ = (q) => [...el.querySelectorAll(q)], ka = $('.ka'), fin = $('.fin'), hi = $('.moto'), oku = $('.oku'), sen = $('.sen'), hashi = $('svg'), im = $('image'), ji = $('div'), spans = $$('span'), tama = $('.tama'), tg = tama.firstChild, yo = $('.yo');
  let A = [], bangou = 0, T = 0;
  const yomu = (g, n) => { g.src = SO(n); return g.decode(); };
  const fuda = yomu(fin, 'logo2.webp').then(() => el.classList.add('deta')), hoka = Promise.all([yomu(ka, 'logo-kasumi.webp'), yomu(hi, 'logo2-hi.webp'), yomu(yo, 'logo2-hi.webp'), yomu(tg, 'logo-sen.webp'), yomu(oku, 'logo2-hi.webp'), ...$$('.ji').map((g) => yomu(g, 'logo2-ji.webp')), yomu(sen, 'logo-sen.webp').then(() => im.setAttribute('href', SO('logo-sen.webp')))]).then(() => true, () => false);
  const u = (e, k, duration, delay = 0, easing = 'ease-out') => { const a = e.animate(k, { duration, delay, easing, fill: 'both' }); A.push(a); return a; };
  const kese = () => { clearTimeout(T); for (const a of A) a.cancel(); A = []; }, kasane = (v) => { for (const e of [ka, ji, hashi, sen, hi, oku]) e.style.display = v ? '' : 'none'; for (const e of [tama, yo]) e.style.display = 'none'; };
  const shizuka = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** 待っている間: 光が北斗をたどり、柄の先に着くと、菱形と裂け目が静かに光る。終わったら間をおいて繰り返す */
  const tadoru = (b, ma) => { clearTimeout(T); T = setTimeout(() => {
    if (b !== bangou) return; if (document.hidden) return tadoru(b, MA[1]); for (const e of [tama, yo]) e.style.display = '';
    const r = TAMA / 2, mi = (f) => Q.map(([x, y], i) => ({ transform: `translate(${f * (x - r)}px,${f * (y - r)}px)`, offset: O[i] }));
    u(tama, mi(1), MAWARU, 0, 'linear'); u(tg, mi(-1), MAWARU, 0, 'linear'); u(tama, [{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .82 }, { opacity: 0 }], MAWARU + 260, 0, 'linear');
    u(yo, [{ opacity: 0, easing: 'cubic-bezier(.4,0,.6,1)' }, { opacity: .6, offset: .26, easing: 'cubic-bezier(.3,.1,.3,1)' }, { opacity: 0 }], 1700, MAWARU - 60, 'linear').onfinish = () => { if (b !== bangou) return; kese(); for (const e of [tama, yo]) e.style.display = 'none'; tadoru(b, MA[1]); };
  }, ma); };
  /** 出す。mijikai は、中から戻った時。完成の1枚をふわっと出すだけ */
  async function dasu(mijikai) {
    const b = ++bangou; kese(); el.dataset.ima = 'matsu'; fin.style.opacity = 0; kasane(0); await fuda; const ok = !mijikai && !shizuka() && await hoka; if (b !== bangou) return;
    const owari = () => { if (b !== bangou) return; kese(); kasane(0); fin.style.opacity = 1; el.dataset.ima = 'owari'; if (!shizuka()) hoka.then((k) => k && b === bangou && tadoru(b, MA[0])); };
    if (!ok) { el.dataset.ima = 'fuwa'; u(fin, [{ opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0)' }], 900).onfinish = owari; return; }
    kasane(1); el.dataset.ima = 'atsumaru';
    const KAN = `cubic-bezier(${KANKYU})`;
    u(ka, [{ opacity: 0 }, { opacity: 1 }], TOMARU, 0, 'ease-in');
    // ためてから、すっと入って、ぴたりと止まる。止まった時に1度だけ明るくなる
    JI.forEach(([, , x, y], i) => { const g = spans[i].firstChild, d = ZURE * i; u(g, [{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], YORU, d, KAN);
      u(spans[i], [{ opacity: 0, filter: 'blur(12px) brightness(1)' }, { opacity: .6, filter: 'blur(7px) brightness(1)', offset: .42 }, { opacity: 1, filter: 'blur(0) brightness(1.5)', offset: .8 }, { opacity: 1, filter: 'blur(0) brightness(1)' }], YORU, d, 'linear'); });
    // 線は、字が集まり始めてから止まるまで、同じ緩急で走る。着いた星から灯る
    u($('path'), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], TOMARU, 0, KAN); $$('circle').forEach((m, i) => u(m, [{ opacity: 0 }, { opacity: 1 }], 160, TOMARU * TSUKU[i]));
    u(ji, [{ opacity: 1 }, { opacity: 1 }], HIKARU).onfinish = () => { if (b === bangou) el.dataset.ima = 'hikaru'; };
    // 一拍おいて、力をこめて光る。0.2秒で満ち、しばらく保ち、ゆっくり引く。完成の絵には、光が満ちた時に入れ替える
    const MICHI = 200, HI = 2100, o = (t) => t / HI, hiku = 'cubic-bezier(.3,.1,.3,1)';
    u(hi, [{ opacity: 0, filter: 'brightness(1) saturate(1)', easing: 'cubic-bezier(.6,0,.9,.6)' }, { opacity: 1, filter: 'brightness(1.3) saturate(1.35)', offset: o(MICHI) }, { opacity: 1, filter: 'brightness(1.2) saturate(1.3)', offset: o(520), easing: hiku }, { opacity: 0, filter: 'brightness(1) saturate(1)' }], HI, HIKARU, 'linear').onfinish = owari;
    u(sen, [{ opacity: 0, easing: 'cubic-bezier(.6,0,.9,.6)' }, { opacity: 1, offset: o(MICHI) }, { opacity: 1, offset: o(520), easing: hiku }, { opacity: 0 }], HI, HIKARU, 'linear');
    u(oku, [{ opacity: 0, easing: 'cubic-bezier(.6,0,.9,.6)' }, { opacity: 1, offset: o(MICHI) }, { opacity: .95, offset: o(560), easing: hiku }, { opacity: 0 }], HI, HIKARU, 'linear');
    u(fin, [{ opacity: 0 }, { opacity: 1 }], MICHI, HIKARU, 'ease-in'); for (const e of [ka, ji, hashi]) u(e, [{ visibility: 'visible' }, { visibility: 'hidden' }], 1, HIKARU + MICHI, 'step-end');
    u(fin, [{ filter: 'brightness(1)', easing: 'ease-in' }, { filter: 'brightness(1.3)', offset: o(MICHI) }, { filter: 'brightness(1.24)', offset: o(480), easing: hiku }, { filter: 'brightness(1)' }], HI, HIKARU, 'linear');
  }
  /** 動きを付けずに、いきなり完成の1枚を出す */
  const hyoi = () => { const b = ++bangou; kese(); kasane(0); fin.style.opacity = 1; el.dataset.ima = 'owari'; if (!shizuka()) hoka.then((k) => k && b === bangou && tadoru(b, MA[0])); };
  const yameru = () => { bangou++; kese(); kasane(0); fin.style.opacity = 0; el.dataset.ima = ''; };
  /** ほどく: 北斗の線が先の星から1つずつ切れ、字が消え、何も無くなる。戻す時は dasu() */
  async function hodoku() {
    const b = ++bangou; kese(); if (shizuka() || !await hoka || b !== bangou) return; kasane(1); el.dataset.ima = 'hodoku'; for (const e of [hi, sen, oku]) e.style.display = 'none';
    const KARA = 1100, AIDA = 720, ZEN = 7000, w = (t) => t / ZEN, L = [{ strokeDashoffset: 0, offset: 0 }], M = $$('circle');
    for (let i = 6; i > 0; i--) { const t = KARA + AIDA * (6 - i); L.push({ strokeDashoffset: 1 - O[i], offset: w(t), easing: 'cubic-bezier(.7,0,1,.6)' }, { strokeDashoffset: 1 - O[i - 1], offset: w(t + 190) }); u(M[i], [{ opacity: 1 }, { opacity: 0 }], 60, t); }
    L.push({ strokeDashoffset: 1, offset: 1 }); u($('path'), L, ZEN, 0, 'linear'); u(M[0], [{ opacity: 1 }, { opacity: 0 }], 60, KARA + AIDA * 6);
    u(fin, [{ opacity: 1 }, { opacity: 0 }], 500); u(ka, [{ opacity: 1 }, { opacity: 0 }], 2600, 4300);
    [6000, 6560, 6280, 6720, 6860].forEach((t, i) => u(spans[i], [{ opacity: 1 }, { opacity: 1, offset: .05 }, { opacity: .15, offset: .1 }, { opacity: .9, offset: .4 }, { opacity: 0, offset: .5 }, { opacity: 0 }], 160, t, 'linear'));
    u(ji, [{ visibility: 'visible' }, { visibility: 'hidden' }], 1, ZEN + 40, 'step-end');
  }
  yameru(); return { dasu, hyoi, hodoku, yameru, tadoru: () => tadoru(bangou, 0) };
}
