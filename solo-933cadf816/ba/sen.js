// 線の枠と釦。上下の線は、入りが太く先が尖る。角には明朝の「うろこ」。大きさが変わると引き直す
//   <button class="waku" data-f="線の太さ" data-o="はみ出し"><span>字</span></button> を置いて waku(親) を呼ぶ
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const tag = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const n1 = (v) => +v.toFixed(2);
/** 画面の大きさに合わせた、部品の伸び縮み。幅1440・高さ860で1 */
export const u = () => Math.max(.86, Math.min(innerWidth / 1440, innerHeight / 860));
/** 横の線。x0 から x1 へ。太い所は at(0..1)、太さ f。両端は尖る */
const ha = (x0, x1, y, f, at) => { const m = x0 + (x1 - x0) * at, a = n1(m - x0), b = n1(x1 - m); return `M${x0} ${y}C${n1(x0 + a * .5)} ${n1(y - f * .3)} ${n1(m - a * .3)} ${n1(y - f / 2)} ${n1(m)} ${n1(y - f / 2)}S${n1(m + b * .5)} ${n1(y - f * .3)} ${x1} ${y}C${n1(m + b * .5)} ${n1(y + f * .3)} ${n1(m + b * .3)} ${n1(y + f / 2)} ${n1(m)} ${n1(y + f / 2)}S${n1(x0 + a * .5)} ${n1(y + f * .3)} ${x0} ${y}Z`; };
/** 釦の枠。上は左寄り、下は右寄りが太い。縦は細く、2つの角にうろこ */
const wakuSen = (w, h, f, o) => ha(-o, w + o, 0, f, .2) + ha(-o, w + o, h, f, .8) + `M0 0H1V${h}H0ZM${w - 1} 0H${w}V${h}H${w - 1}Z` + `M0 0H${f * 3.4}L0 ${f * 2.6}ZM${w} ${h}H${w - f * 3.4}L${w} ${h - f * 2.6}Z`;
const HO = 'M0 0C3 -3.4 6 -5 9 -5.4C15 -4 21 -1.6 27 0C21 1.6 15 4 9 5.4C6 5 3 3.4 0 0Z';   // 穂先。キーで選んでいる印
const kansoku = new ResizeObserver((es) => es.forEach((e) => hiku(e.target)));
/** 部品の大きさに合わせて線を引き直す。kumi は上下の線だけ、ho="shita" は穂先を下に出す */
export function hiku(b) {
  const w = b.offsetWidth, h = b.offsetHeight; if (!w) return;
  const k = u(), f = n1(+(b.dataset.f ?? 2) * Math.sqrt(k)), o = n1(+(b.dataset.o ?? 9) * k), sen = b.classList.contains('sen'), d = sen ? ha(0, w, 1.5, f, +(b.dataset.at ?? .16)) : b.dataset.kumi ? ha(-o, w + o, 0, f, .2) + ha(-o, w + o, h, f, .8) : wakuSen(w, h, f, o);
  $$(':scope>svg', b).forEach((s) => s.remove());
  const svg = (cls, d, more = '') => tag(`<svg class="${cls}" width="${w}" height="${Math.max(h, 3)}" aria-hidden="true"><path d="${d}" ${more}/></svg>`);
  const a = [svg('moto', d), svg('hikari', d)]; if (!b.dataset.kumi && !sen) a.push(svg('ho', HO, b.dataset.ho === 'shita' ? `transform="translate(${w / 2} ${h + 34}) rotate(-90)"` : `transform="translate(${-o - 32} ${h / 2})"`));
  const span = $(':scope>span:not(.nuri)', b); a.forEach((s) => (span ? b.insertBefore(s, span) : b.append(s)));
}
export const waku = (r) => $$('.waku,.sen', r).concat(r.matches?.('.waku,.sen') ? [r] : []).forEach((b) => { hiku(b); kansoku.observe(b); });
/** 進む釦。中が色で満ちる。塗る釦は1画面に1つ */
export const susumu = (ji) => `<button type="button" class="waku susumu" data-f="3.4" data-o="14"><span class="nuri"></span><span class="ji">${esc(ji)}</span></button>`;
/** 枠だけの釦 */
export const shizuka = (ji, more = '') => `<button type="button" class="waku shizuka" data-f="1.8" ${more}><span>${esc(ji)}</span></button>`;
/** 鍵の印 */
const JOU = '<svg class="jou" viewBox="0 0 16 20" aria-hidden="true"><path fill-rule="evenodd" d="M3 9V6A5 5 0 0 1 13 6V9H15V20H1V9ZM5.2 9H10.8V6A2.8 2.8 0 0 0 5.2 6ZM7 13V16.6H9V13Z"/></svg>';
/** 横に並べて1つ選ぶ所。太い線の組が、選んだ方へ滑る。items は [値, 字, 鍵が掛かっているか] の並び。鍵の掛かった物は、押せるが選ばれない(訳を出すのは、置いた画面) */
export const nando = (label, items) => `<div class="nando" role="radiogroup" aria-label="${esc(label)}"><span class="erabi waku" data-kumi="1" data-f="3.2" data-o="0"></span>${items.map(([v, n, k]) => `<button type="button" class="waku${k ? ' is-kagi' : ''}" role="radio"${k ? ' aria-disabled="true"' : ''} data-v="${esc(v)}" data-f="1.4" data-o="0" data-ho="shita"><span>${k ? JOU : ''}${esc(n)}</span></button>`).join('')}</div>`;
export function nandoErabu(e, v) { $$(':scope>button', e).forEach((x, i) => { const on = x.dataset.v === String(v); x.setAttribute('aria-checked', on); x.tabIndex = on ? 0 : -1; if (on) e.style.setProperty('--i', i); }); }
const YA = `<svg viewBox="0 0 52 44" aria-hidden="true"><path d="M4 22C10 17.6 15 14.4 21 12.4C19.6 15.6 18.6 18.4 18 20.7C28 20.9 39 21.3 49 22C39 22.7 28 23.1 18 23.3C18.6 25.6 19.6 28.4 21 31.6C15 29.6 10 26.4 4 22Z"/><path class="shita" d="${ha(4, 49, 40, 2.6, .3)}"/></svg>`;
export const modoru = (label) => `<button type="button" class="modoru" aria-label="${esc(label)}">${YA}</button>`;
/** 押すと替えられる印。枠の右の端に置く(枠の線の svg と混ざらないよう、span で包む) */
export const KAERU = '<span class="kaeru"><svg viewBox="0 0 20 14" aria-hidden="true"><path d="M1 2.2C4.6 4.4 7.6 7.2 10 10.2C12.2 7 15.2 4 19 1.4C16.6 5.8 13.6 9.8 10 13.4C6.6 10 3.6 6.4 1 2.2Z"/></svg></span>';
/** 名前の字。枠に入らない長さの時は、横に詰めて全部入れる(「…」で切らない)。枠を置いた後に tsumeru(親) を呼ぶ */
export const naji = (s) => `<b>${esc(s)}</b>`;
export const tsumeru = (r) => $$('.na>b', r).forEach((b) => { b.style.transform = ''; const s = getComputedStyle(b.parentElement), w = b.parentElement.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), k = w / b.offsetWidth; if (k > 0 && k < 1) b.style.transform = `scaleX(${k})`; b.style.transformOrigin = '0 50%'; });
/** 名前で探す所 */
export const sagasu = () => '<div class="sagasu" role="search"><input type="search" aria-label="名前で探す" hidden><button type="button" aria-label="名前で探す"><svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="M17 17L25 25" stroke-width="3.4"/></svg></button></div>';

/** 矢印キー。押した向きの、一番近い部品へ移る */
export function yajirushi(root, kotei = () => root, kiku = root) {   // kiku は、キーを聞く所。頁を丸ごと使う画面では window を渡す
  kiku.addEventListener('keydown', (ev) => {
    const v = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[ev.key]; if (!v || ev.target.matches?.('input,textarea')) return; ev.preventDefault();
    const a = $$('button', kotei()).filter((x) => !x.disabled && x.offsetParent && !x.closest('[inert]')), ima = document.activeElement, mid = (x) => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    if (!a.includes(ima)) return a.at(-1)?.focus(); const [x, y] = mid(ima); let yoi = null, ten = 1e9;
    for (const q of a) { if (q === ima) continue; const [p, o] = mid(q), s = (p - x) * v[0] + (o - y) * v[1], t = Math.abs((p - x) * v[1]) + Math.abs((o - y) * v[0]); if (s < 8 || v[0] && t > s * 1.6 && t > 60) continue; const w = s + t * (v[0] ? 2.4 : 1.1); if (w < ten) { ten = w; yoi = q; } }
    if (!yoi) return; yoi.focus(); if (yoi.getAttribute('role') === 'radio' && yoi.closest('[role=radiogroup]') === ima.closest('[role=radiogroup]')) yoi.click();   // 選ぶ所の中では、動かしただけで選ばれる
  });
}
