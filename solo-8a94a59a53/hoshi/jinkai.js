// 塵芥(#/jinkai)。初めは、いつもカメラの動かない店内の絵(2枚)を出し、看板の在る物を押すと、アプリの窓(取引所や棚)を上に出す。
// 「店内を歩く」を押した時だけ、歩く店内(aruku.html)を読んで下に敷く。歩けない時は絵に戻る。絵が読めない時だけ、アプリの品書きをそのまま出す。物とギルの動きは、全部アプリの物
import { SO } from './e.js';
import { youi, naru } from './oto.js';
import { kyoku } from './bgm.js';
import { kain, junbi } from './kain.js';
const H = document.documentElement, $ = (s, o = document) => o.querySelector(s), T = (n) => $(`[data-testid="${n}"]`);
const css = (h) => new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL(h, import.meta.url).href; l.onload = l.onerror = ok; document.head.append(l); });
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstChild; };
// 店内の絵。物の場所は、絵の中の左・上・幅・高さ(%)
const TEI = [['t-kyaku.webp', '客席', [['counter', '依頼所', 27, 25, 13.5, 34.5], ['shelf', '共有倉庫', 48.2, 21.5, 17.8, 40], ['exchange', '取引所', 52, 62, 26.5, 37]]], ['t-counter2.webp', 'カウンター', [['spells', '呪文・AF・刻印', 8.3, 21.5, 19.4, 62], ['kain', 'カインの棚', 33, 26.8, 15.4, 48.5], ['uketori', '受け取りと贈り物', 52.6, 28.6, 17.9, 35], ['hanasu', 'カインと話す', 71.2, 20.6, 17.8, 44]]]];
const HAJIME = 1; // 塵芥に入って最初に見える所 = カウンター(2027-01-02 持ち主)
let tei, teiN = HAJIME;
let waku, ok = false, mado = false, erabi = null, hanashi = null, machi;
const menu = () => $('nepheria-cafe-menu'), modoru = () => $('.cafe-bar button');
const te = () => waku?.contentWindow?.te;
/** 今の様子を、見た目の印にする */
function shirushi() {
  const m = !!$('nepheria-cafe-hall') && (!menu() || !!$('.cafe-dialog')); if (m !== mado) { mado = m; if (!m) { naru('modoru'); if (ok) te()?.toji?.(); } }
  H.classList.toggle('jin-hanasu', !!hanashi); H.classList.toggle('jin-mado', mado || !!erabi); H.classList.toggle('jin-ar', !!waku); H.classList.toggle('jin-tei', !!tei && !waku); H.classList.toggle('jin-ok', ok); if (menu()) bu.hidden = !unei().length || !(tei || waku);
}
function tojiru() { if (hanashi) { hanashi.owari(); hanashi = null; naru('modoru'); shirushi(); te()?.toji?.(); return; } if (erabi) { erabi.remove(); erabi = null; naru('modoru'); shirushi(); te()?.toji?.(); return; } if (mado && !$('.cafe-dialog,.cafe-card')) modoru()?.click(); }
function hiraku(id) { const b = T('cafe-enter-' + id); if (!b) return te()?.toji?.(); if (erabi) { erabi.remove(); erabi = null; } naru('hiraku'); b.click(); setTimeout(shirushi); }
const MADOGUCHI = [['inbox', '受け取り箱'], ['gift', '贈り物'], ['mine', '自分の取引'], ['help', '使い方']], unei = () => [...document.querySelectorAll('nepheria-cafe-menu :is([data-testid^=cafe-tool-],[data-testid=cafe-claim-admin])')];
/** 真ん中に並べて、1つ選んでもらう。届いた物が在る時は、その数を添える */
function eraberu(L = MADOGUCHI.map(([i, n]) => [n, () => hiraku(i), T('cafe-badge-' + i)?.textContent.trim()])) {
  erabi = el(`<div id="jin-er">${L.map(() => '<button></button>').join('')}<button>戻る</button></div>`); const B = [...erabi.children]; L.forEach(([n, , k], i) => { B[i].textContent = n; if (k) { const s = document.createElement('small'); s.textContent = k; B[i].append(s); } });
  erabi.onclick = (e) => { const i = B.indexOf(e.target.closest('button')); if (i >= 0) L[i] ? L[i][1]() : tojiru(); }; document.body.append(erabi); naru('hiraku'); shirushi();
}
/** カインと話す。閉じると、押した所に戻る */
function hanasu() { if (hanashi) return; naru('hiraku'); hanashi = kain({ todoita: parseInt(T('cafe-badge-inbox')?.textContent) || 0, inbox() { hanashi.owari(); hanashi = null; shirushi(); hiraku('inbox'); }, toji: tojiru }); document.body.append(hanashi.e); hanashi.e.focus(); shirushi(); }
function sawaru(v) {
  waku?.blur(); window.focus();
  if (v === 'hanasu') return hanasu();
  if (v === 'uketori') return eraberu();
  if (v === 'deru') { naru('deru'); kyoku(null); return setTimeout(() => T('hall-screen-back')?.click(), 300); }
  if (v === 'juris' || v === 'kunren') { naru('heya'); kyoku(null); try { sessionStorage.setItem('nepheria.chuushutsu.tab', '1'); } catch { /* 戻った時に開く所が変わるだけ */ } return setTimeout(() => { location.href = new URL('../../solo.html', import.meta.url).href + '#aite=' + v; }, 300); }
  hiraku(v);
}
/** 店内の絵を用意する。最初に見せる1枚が読めてから出す */
async function teiten() {
  const e = el(`<div id="jin-t">${TEI.map(([f, , m], i) => `<div class="e" data-n="${i}" style="--e:url(${SO(f)})">${m.map(([id, na, x, y, w, h]) => `<button type="button" data-i="${id}" aria-label="${na}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%;background-size:${1e4 / w}% ${1e4 / h}%;background-position:${x / (100 - w) * 100}% ${y / (100 - h) * 100}%"></button>`).join('')}</div>`).join('')}<button type="button" class="ya"></button></div>`);
  const yomu = (f) => { const g = new Image(); g.src = SO(f); return g.decode(); };
  try { await yomu(TEI[HAJIME][0]); } catch (x) { console.warn('[塵芥]', x); return; }
  yomu(TEI[1 - HAJIME][0]).catch(() => {}); junbi(); tei = e; document.body.append(e); muku(HAJIME);
  e.onclick = (v) => { const b = v.target.closest('button'); if (!b) return; if (b.classList.contains('ya')) { naru('wa'); return muku(1 - teiN); } sawaru(b.dataset.i); };
}
function muku(n) { teiN = n; tei.querySelectorAll('.e').forEach((x, i) => { x.classList.toggle('on', i === n); }); const y = $('.ya', tei); y.textContent = n ? '←  ' + TEI[0][1] : TEI[1][1] + '  →'; y.dataset.n = n; }
function aruku() { ok = false; $('#jin-m').textContent = '読み込み中'; waku = el(`<iframe id="jin-a" title="塵芥の店内" src="${new URL('./aruku.html', import.meta.url).href}"></iframe>`); document.body.append(waku); clearTimeout(machi); machi = setTimeout(() => !ok && yameru('時間切れ'), 120000); shirushi(); }
function yameru(e) { clearTimeout(machi); if (e) console.warn('[塵芥]', e); waku?.remove(); waku = null; ok = false; shirushi(); kaku(); }
const bu = el('<button id="jin-u" class="jin-b" type="button">運営の道具</button>'), bt = el('<button id="jin-k" class="jin-b" type="button"></button>'), kaku = () => { bt.textContent = waku ? '歩くのをやめる' : '店内を歩く'; };
/** アカウントかキャラが無い人。何が足りないかを出して、作る所へ送る */
function kotowaru(k) {
  const ac = k === 'nai-a', e = el(`<div id="jin-n"><p>${ac ? '塵芥に入るには、アカウントが要ります' : '塵芥に入るには、キャラクターが要ります'}</p><button type="button" data-testid="jin-tsukuru">${ac ? 'ホームへ戻って作る' : 'キャラクターを作る'}</button><button type="button" data-testid="jin-modoru">ホームへ戻る</button></div>`);
  const [a, b] = e.querySelectorAll('button'), iku = (i) => { try { i === null ? sessionStorage.removeItem('nepheria.hoshi.ima') : sessionStorage.setItem('nepheria.hoshi.ima', i); } catch { /* 最初の画面に出るだけ */ } T('hall-screen-back')?.click(); };
  a.onclick = () => iku(ac ? null : 1); b.onclick = () => iku(null); if (ac) b.remove(); document.body.append(el(`<div id="jin-h" style="background-image:url(${SO('b-jinkai.webp')})"></div>`), e); H.classList.add('jin-nai'); H.classList.remove('maku'); a.focus();
  const m = setInterval(() => { if (T('hall-screen')) return; clearInterval(m); e.remove(); $('#jin-h')?.remove(); H.classList.remove('jin', 'jin-nai'); }, 100);
}
export async function hajimeru() {
  H.classList.add('jin'); await Promise.all([css('./jinkai.css'), css('../../assets/hoshi/ji.css')]);
  const nai = () => T('hall-screen-no-account') ? 'nai-a' : T('hall-screen-no-pc') ? 'nai-c' : '';
  for (let i = 0; !(T('hall-screen-bar') && (menu() || nai())) && i < 400; i++) await new Promise((r) => setTimeout(r, 50));
  if (!menu() && nai()) return kotowaru(nai());
  const bar = T('hall-screen-bar'); if (!bar || !menu()) { H.classList.remove('jin', 'maku'); return; }
  document.body.append(el(`<div id="jin-h" style="background-image:url(${SO('b-jinkai.webp')})"></div>`), el('<div id="jin-m">読み込み中</div>'));
  bu.onclick = () => { te()?.yasumu?.(); eraberu(unei().map((b) => [b.textContent.trim(), () => { erabi.remove(); erabi = null; naru('hiraku'); b.click(); setTimeout(shirushi); }])); };
  bar.insertBefore(bu, $('nepheria-buyer-picker', bar)); bar.insertBefore(bt, $('nepheria-buyer-picker', bar)); bt.onclick = () => { waku ? yameru() : aruku(); kaku(); };
  addEventListener('message', (e) => { if (e.origin !== location.origin || e.source !== waku?.contentWindow || !e.data?.jinkai) return; const { jinkai: n, v } = e.data; if (n === 'susumi') $('#jin-m').textContent = `読み込み中 ${Math.round(v * 95)}%`; else if (n === 'dekita') { ok = true; clearTimeout(machi); shirushi(); if (mado) te()?.yasumu?.(); else waku.contentWindow.focus(); } else if (n === 'sawaru') sawaru(v); else if (n === 'esc') tojiru(); else if (n === 'dame' && !ok) yameru(v); });
  addEventListener('pointerdown', youi, true); addEventListener('keydown', (e) => { youi(); if (e.key === 'Escape' && !e.defaultPrevented) return tojiru(); if (hanashi) return hanashi.kagi(e); if (/^Arrow(Left|Right)$/.test(e.key) && tei && !waku && !mado && !erabi) { const n = e.key === 'ArrowRight' ? 1 : 0; if (n !== teiN) { naru('wa'); muku(n); } } });
  new MutationObserver(shirushi).observe(T('hall-screen'), { childList: true, subtree: true });
  addEventListener('pageshow', (e) => e.persisted && kyoku('jinkai')); kyoku('jinkai'); await teiten(); kaku(); shirushi(); H.classList.remove('maku');
}
