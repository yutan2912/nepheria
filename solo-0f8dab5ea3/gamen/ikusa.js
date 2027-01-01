// 戦闘の画面の見た目。本体の部品は動かさず、上から色と並びを替える(ikusa.css)。ここでは、CSS だけでは分からない事に印を付ける
//   行動のボタンの置き場所、今の番の人と敵、順番の列の立ち絵、自分の立ち絵と太い棒、手札に描く呪文の星座
import { load } from '../seki/mitsukeru.js';
import { mon, KEITOU } from '../ba/mon.js';
import { ichiran } from '../seki/nakama.js';
import { na } from './tachie.js';

const H = document.documentElement, T = (k) => `[data-testid=nepheria-${k}]`, A = (k) => `[data-testid^=nepheria-${k}]`;
const q = (s, r = document) => r.querySelector(s), qa = (s, r = document) => [...r.querySelectorAll(s)];
const OMO = ['attack', 'spell', 'move', 'sprint'], HABA = { attack: 1.32, spell: 1.05, move: 1.12, sprint: 1.32 };
const set = (e, k, v) => { if (e.style.getPropertyValue(k) !== v) e.style.setProperty(k, v); };
const kazu = (t) => { const m = (t || '').match(/(-?\d+)\s*\/\s*(\d+)/); return m ? [+m[1], +m[2]] : null; };
const css = () => new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./ikusa.css', import.meta.url).href; l.onload = l.onerror = ok; document.head.append(l); });

let jisho = {}, fuda = [];
const okisa = new Map();
/** 絵の縦と横。まだ読めていなければ null(読めたら描き直す) */
const nagasa = (u) => { if (!okisa.has(u)) { okisa.set(u, null); const i = new Image(); i.onload = () => { okisa.set(u, [i.naturalWidth, i.naturalHeight]); hiku(); }; i.src = u; } return okisa.get(u); };
/** 顔が w×h の枠のまん中に来る大きさと場所。顔の場所が分からない絵は、上から見せる */
const waku = (x, w, h, dai) => { const n = x?.kao && nagasa(x.e); if (!n) return ['cover', '50% 0']; const th = h * dai / x.kao.s, tw = th * n[0] / n[1]; return [`${tw.toFixed(0)}px ${th.toFixed(0)}px`, `${(w / 2 - x.kao.x * tw).toFixed(0)}px ${Math.min(0, h * .52 - x.kao.y * th).toFixed(0)}px`]; };

function koudou() {
  const ab = q('.nepheria-ab'); if (!ab) return;
  const l = qa(A('action-'), ab).filter((b) => b.tagName === 'BUTTON' && !b.closest('[data-surface=menu]') && getComputedStyle(b).display !== 'none'), na1 = (b) => b.dataset.testid.slice(16);
  const o = OMO.map((k) => l.find((b) => na1(b) === k)).filter(Boolean), owari = l.find((b) => na1(b) === 'turn-end'), s = l.filter((b) => !o.includes(b) && b !== owari), n = Math.ceil(s.length / 2);
  set(ab, '--gt', [...o.map((b) => `minmax(0,${HABA[na1(b)]}fr)`), ...Array.from({ length: n }, (_, i) => `minmax(0,${s.slice(i * 2, i * 2 + 2).some((b) => (q('.nab-label', b)?.textContent.trim().length ?? 0) > 5) ? 1.36 : 1}fr)`), 'minmax(0,1.3fr)'].join(' '));
  const oku = (b, c, r) => { b.classList.add('ik-g'); set(b, '--gc', String(c)); set(b, '--gr', r); };
  o.forEach((b, i) => { oku(b, i + 1, '1/3'); b.classList.add('ik-o'); b.classList.toggle('ik-e', i === o.length - 1); });
  s.forEach((b, i) => { oku(b, o.length + 1 + (i >> 1), String(i % 2 + 1)); b.classList.add('ik-s'); });
  if (owari) { oku(owari, o.length + n + 1, '1/3'); owari.classList.toggle('nagai', (q('.nab-label', owari)?.textContent.trim().length ?? 0) > 8); }
}

function hito() {
  const m = new Map(); let ima = null;
  for (const r of qa(A('session-participant-') + '.border-2')) {
    const id = r.dataset.testid.slice(-36), i = !!q(A('roster-turn'), r), name = na(q('span.truncate', r)?.textContent.trim()), src = q('img', r)?.src, f = fuda.find((x) => na(x.name) === name), k = f?.kao, teki = /敵/.test(q(A('roster-side'), r)?.textContent ?? '');
    const e = src || f?.e, x = { e: e ? new URL(e, location.href).href : null, kao: src || !k ? null : Array.isArray(k) ? { x: k[0], y: k[1], s: k[2] } : k, teki }; m.set(id, x); r.classList.toggle('teki', teki); r.classList.toggle('ima', i); if (i) ima = x;
    m.set('na:' + name, x);
  }
  const sl = qa(A('turn-order-slot')); H.classList.toggle('ik-ooi', innerWidth <= 1330 || sl.length > 4 || document.body.classList.contains('has-hayaoku'));
  for (const s of sl) {
    const x = m.get(s.dataset.testid.slice(-36)), b = q('button', s), i = /現在/.test(q(A('turn-order-distance'), s)?.textContent ?? ''); if (!b) continue;
    s.classList.toggle('ima', i); s.classList.toggle('teki', !!x?.teki); b.classList.toggle('aru', !!x?.e); set(b, '--ka', x?.e ? `url("${x.e}")` : 'none');
    if (x?.e) { const o = H.classList.contains('ik-ooi'), [k, p] = waku(x, o ? (i ? 92 : 72) : i ? 104 : 84, o ? 50 : 72, .8); set(b, '--ks', k); set(b, '--kp', p); }
  }
  return m;
}

function jibun(m) {
  const c = q(T('control-card')); if (!c) return; let d = q('.ik-me', c);
  if (!d) { d = document.createElement('div'); d.className = 'ik-me'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = '<div class="e"></div><div class="na"></div><div class="v hp" style="--c:#ef7b62"><small>HP</small><b></b><span></span></div><div class="v mp" style="--c:#7fc0f7"><small>MP</small><b></b><span></span></div>'; c.append(d); }
  const l = qa(':scope>.min-w-0>div', c).map((x) => x.textContent.trim()), x = m.get('na:' + na(l[0])), e = q('.e', d); c.closest('.nepheria-ab')?.classList.toggle('ik-nashi', !x?.e);
  if (x?.e) { const [k, p] = waku(x, e.clientWidth || 180, e.clientHeight || 220, .46), v = `url("${x.e}")`; if (e.dataset.v !== v + k) { e.dataset.v = v + k; e.style.backgroundImage = v; e.style.backgroundSize = k; e.style.backgroundPosition = p; } }
  const k = l.join('|'); if (d.dataset.k === k) return; d.dataset.k = k; q('.na', d).textContent = na(l[0]);
  for (const [n, re] of [['hp', /HP[^・M]*/], ['mp', /MP.*/]]) { const v = kazu(l[1]?.match(re)?.[0]), r = q('.' + n, d); q('b', r).textContent = v?.[0] ?? ''; q('span', r).textContent = v ? '/ ' + v[1] : ''; r.style.setProperty('--p', v ? Math.max(0, Math.min(1, v[0] / (v[1] || 1))) : 0); }
}

function tefuda() {
  const kh = q('.kh'), te = !!kh && kh.offsetHeight > 60; H.classList.toggle('ik-te', te); if (!te) return;
  const t = qa(`${T('control-card')} .min-w-0>div`).map((x) => x.textContent).join(' ').match(/MP\s*(\d+\s*\/\s*\d+)/)?.[1], mae = q('.kh-head nepheria-resist-gauge', kh); let g = q('.ik-mp', kh);
  if (!g && t && mae) { g = document.createElement('span'); g.className = 'ik-mp'; mae.before(g); } if (g && g.dataset.t !== t) { g.dataset.t = t; g.innerHTML = '<small>MP</small>' + t; }
  for (const c of qa('.kt-card')) {
    const id = c.dataset.testid?.replace('nepheria-spell-card-', ''); if (!id || c.dataset.ik === id) continue; c.dataset.ik = id; q('.ik-m', c)?.remove();
    const x = jisho[id], name = x?.name ?? q('.kt-name', c)?.textContent.trim() ?? '', n = name.length; c.classList.toggle('naga', n > 5); c.classList.toggle('nagai', n > 8); c.style.setProperty('--c', KEITOU[x?.school]?.[1] ?? '#f4f7ff'); if (!x || n > 5) continue;
    const s = mon(name, x.grade, { w: 176, h: 50, hidari: 14 }), z = s.ten.length - 1;
    c.insertAdjacentHTML('afterbegin', `<svg class="ik-m" aria-hidden="true" viewBox="0 0 176 50"><path d="${s.sen ?? s.ten.map((p, i) => (i ? 'L' : 'M') + p.join(' ')).join('')}"/>${s.ten.map(([a, b], i) => `<circle class="${i === 0 && z ? 'a' : 't'}" cx="${a}" cy="${b}" r="${i === z ? 5 : i ? 3 : 3.6}"/>`).join('')}</svg>`);
  }
}

/** 敵の能力の欄: 同じ名前と絵が全部の行に付くので、文だけにする */
function kiroku() { for (const m of qa('chat-message')) { const v = q('.msg-name', m)?.textContent.trim() === 'システムメッセージ'; if (m.classList.contains('ik-sys') !== v) m.classList.toggle('ik-sys', v); } }

function houi() {
  const h = q(T('board-compass')), el = h && q('ellipse', h); if (!el) return; const a = h.getBoundingClientRect(), b = el.getBoundingClientRect(); if (!b.width) return;
  set(h, '--cw', b.width + 10 + 'px'); set(h, '--ch', b.height + 10 + 'px'); const p = `${(b.x - a.x - 5).toFixed(1)}px ${(b.y - a.y - 5).toFixed(1)}px`; if (h.style.backgroundPosition !== p) h.style.backgroundPosition = p;
}

let machi = 0;
const miru = () => { for (const f of [koudou, () => jibun(hito()), tefuda, kiroku, houi]) try { f(); } catch (e) { console.warn('[戦闘の見た目]', e); } };
const hiku = () => { if (!machi) { machi = 1; requestAnimationFrame(() => { machi = 0; miru(); }); } };
let hi;
/** 見た目を付ける。幕が開く前に1度呼ぶ。CSS が届くまで待つ */
export const ikusa = () => (hi ??= (async () => {
  if (document.body.classList.contains('mobile-layout')) return;
  await css(); H.classList.add('ikusa'); miru();
  new MutationObserver(hiku).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-testid', 'src', 'disabled'] }); addEventListener('resize', hiku);
  ichiran().then((l) => { fuda = l; hiku(); }).catch(() => {});
  try { const { dataLibrary: d } = await load('dictionary'); await d.ready(); const l = d.spells(); jisho = Array.isArray(l) ? Object.fromEntries(l.map((x) => [x.id, x])) : l; for (const c of qa('.kt-card')) delete c.dataset.ik; hiku(); } catch (e) { console.warn('[戦闘の見た目] 辞書', e); }
})());
