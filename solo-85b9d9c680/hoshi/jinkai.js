// 塵芥(#/jinkai)。歩く店内(aruku.html)を下に敷き、触った物に合わせて、アプリの窓(取引所や棚)を上に出す。
// 歩けない時や「一覧から選ぶ」にした時は、アプリの品書きをそのまま出す。物とギルの動きは、全部アプリの物
import { SO } from './e.js';
import { youi, naru } from './oto.js';
const H = document.documentElement, KEY = 'nepheria.jinkai.ichiran', $ = (s, o = document) => o.querySelector(s), T = (n) => $(`[data-testid="${n}"]`);
const css = (h) => new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL(h, import.meta.url).href; l.onload = l.onerror = ok; document.head.append(l); });
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstChild; };
const ichiran = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
let waku, ok = false, mado = false, erabi = null, machi;
const menu = () => $('nepheria-cafe-menu'), modoru = () => $('.cafe-bar button');
const te = () => waku?.contentWindow?.te;
/** 今の様子を、見た目の印にする */
function shirushi() {
  const m = !!$('nepheria-cafe-hall') && !menu(); if (m !== mado) { mado = m; if (!m) { naru('modoru'); if (ok) te()?.toji(); } }
  H.classList.toggle('jin-mado', mado || !!erabi); H.classList.toggle('jin-ar', !!waku); H.classList.toggle('jin-ok', ok);
}
function tojiru() { if (erabi) { erabi.remove(); erabi = null; naru('modoru'); shirushi(); te()?.toji(); return; } if (mado && !$('.cafe-dialog,.cafe-card')) modoru()?.click(); }
function hiraku(id) { const b = T('cafe-enter-' + id); if (!b) return te()?.toji(); if (erabi) { erabi.remove(); erabi = null; } naru('hiraku'); b.click(); setTimeout(shirushi); }
function eraberu() {
  erabi = el(`<div id="jin-er">${[['inbox', '受け取り箱'], ['gift', '贈り物'], ['mine', '自分の取引'], ['help', '使い方']].map(([i, n]) => `<button data-i="${i}">${n}</button>`).join('')}<button data-i="">店内に戻る</button></div>`);
  erabi.onclick = (e) => { const b = e.target.closest('button'); if (b) b.dataset.i ? hiraku(b.dataset.i) : tojiru(); }; document.body.append(erabi); naru('hiraku'); shirushi();
}
function sawaru(v) {
  waku?.blur(); window.focus();
  if (v === 'uketori') return eraberu();
  if (v === 'deru') { naru('deru'); return T('hall-screen-back')?.click(); }
  if (v === 'juris' || v === 'kunren') { naru('heya'); try { sessionStorage.setItem('nepheria.chuushutsu.tab', '1'); } catch { /* 戻った時に開く所が変わるだけ */ } location.href = new URL('../../solo.html', import.meta.url).href + '#aite=' + v; return; }
  hiraku(v);
}
function aruku() { ok = false; waku = el(`<iframe id="jin-a" title="塵芥の店内" src="${new URL('./aruku.html', import.meta.url).href}"></iframe>`); document.body.append(waku); clearTimeout(machi); machi = setTimeout(() => !ok && yameru('時間切れ'), 120000); shirushi(); }
function yameru(e) { clearTimeout(machi); if (e) console.warn('[塵芥]', e); waku?.remove(); waku = null; ok = false; shirushi(); kaku(); }
const bt = el('<button id="jin-k" class="jin-b" type="button"></button>'), kaku = () => { bt.textContent = waku ? '一覧から選ぶ' : '店内を歩く'; };
export async function hajimeru() {
  H.classList.add('jin'); await Promise.all([css('./jinkai.css'), css('../../assets/hoshi/ji.css')]);
  for (let i = 0; !(T('hall-screen-bar') && menu()) && i < 400; i++) await new Promise((r) => setTimeout(r, 50));
  const bar = T('hall-screen-bar'); if (!bar || !menu()) { H.classList.remove('jin', 'maku'); return; }
  document.body.append(el(`<div id="jin-h" style="background-image:url(${SO('b-jinkai.webp')})"></div>`), el('<div id="jin-m">読み込み中</div>'));
  bar.insertBefore(bt, $('nepheria-buyer-picker', bar)); bt.onclick = () => { const v = !!waku; try { v ? localStorage.setItem(KEY, '1') : localStorage.removeItem(KEY); } catch { /* 次に来た時に戻るだけ */ } v ? yameru() : aruku(); kaku(); };
  addEventListener('message', (e) => { if (e.origin !== location.origin || e.source !== waku?.contentWindow || !e.data?.jinkai) return; const { jinkai: n, v } = e.data; if (n === 'susumi') $('#jin-m').textContent = `読み込み中 ${Math.round(v * 95)}%`; else if (n === 'dekita') { ok = true; clearTimeout(machi); shirushi(); if (mado) te()?.yasumu(); else waku.contentWindow.focus(); } else if (n === 'sawaru') sawaru(v); else if (n === 'esc') tojiru(); else if (n === 'dame' && !ok) yameru(v); });
  addEventListener('pointerdown', youi, true); addEventListener('keydown', (e) => { youi(); if (e.key === 'Escape' && !e.defaultPrevented) tojiru(); });
  new MutationObserver(shirushi).observe(T('hall-screen'), { childList: true, subtree: true });
  if (!ichiran()) aruku(); kaku(); shirushi(); H.classList.remove('maku');
}
