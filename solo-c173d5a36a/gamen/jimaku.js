// 字幕。AIに任せた対戦で、誰が何をするかと、その結果を、盤の下に出す。中身は、裏の頁の seki/jimaku.js が作る S.jimaku。早送り(hayaoku.js)の間は出さない。
const NOKORU = 1200;   // ターンが終わった後も、これだけは残す(ms)。ふつうの速さでは、結果が出てすぐ次の人のターンになるため
const make = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const hito = (n, g) => make('b', g ? 'is-' + g : '', n);
/** 幅に入らない時は、字を1pxずつ小さくする。それでも入らなければ、後ろの物から外す */
const osameru = (e, saidai, saishou) => { let s = saidai; e.style.fontSize = ''; while (e.scrollWidth > e.clientWidth && s > saishou) e.style.fontSize = --s + 'px'; while (e.scrollWidth > e.clientWidth && e.children.length > 1 && e.lastChild.matches('.ko')) e.lastChild.remove(); };

/** 出し始める。back(): 裏の頁の __nepSoloKp。返すのは、片付ける関数 */
export function jimaku({ back }) {
  if (!document.querySelector('link[data-jimaku]')) { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./jimaku.css', import.meta.url).href }); l.dataset.jimaku = ''; document.head.append(l); }
  const hako = make('div', 'jimaku'), ita = make('div'), te = make('p', 'te'), sub = make('p', 'sub'); hako.dataset.testid = 'solo-jimaku'; ita.append(te, sub); hako.append(ita); document.body.append(hako);
  let mae = null, at = 0;
  const kaku = (x) => {
    if (x.te !== mae?.te) { te.replaceChildren(hito(x.dare, x.gawa), make('span', '', x.nani), ...(x.aite.length ? [make('i', 'saki', '→'), ...x.aite.map((a) => hito(a.na, a.gawa)), ...(x.hoka ? [make('span', '', x.hoka)] : [])] : [])); osameru(te, 18, 13); te.classList.remove('is-ima'); void te.offsetWidth; te.classList.add('is-ima'); }
    const deta = x.te === mae?.te ? mae.sub.map((y) => y.dare + y.nani) : [];
    sub.replaceChildren(...x.sub.map((y) => { const e = make('span', deta.includes(y.dare + y.nani) ? 'ko' : 'ko is-ima'); if (y.dare) e.append(hito(y.dare, y.gawa)); e.append(y.nani); return e; })); osameru(sub, 14, 12);
  };
  const id = setInterval(() => {
    const k = back?.(); if (k?.over) return kesu(); const x = k?.jimaku, dasu = !!k && !k.hayai; document.body.classList.toggle('has-jimaku', dasu);
    if (x && x.no !== mae?.no) { if (x.te) kaku(x); if (!x.owari || x.sub.length !== mae?.sub?.length) at = performance.now(); mae = x; }
    hako.classList.toggle('is-deru', dasu && !!mae?.te && !(mae.owari && performance.now() - at > NOKORU));
  }, 100);
  function kesu() { clearInterval(id); hako.remove(); document.body.classList.remove('has-jimaku'); }
  return kesu;
}
