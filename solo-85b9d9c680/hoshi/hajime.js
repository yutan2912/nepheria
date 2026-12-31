// 新しいホームの入り口。前のホームは裏で動かしたまま隠し、上に重ねる。失敗した時は、前のホームがそのまま出る
const KEY = 'nepheria.hoshi.mae', H = document.documentElement;
export const mae = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export const maeNi = (v) => { try { v ? localStorage.setItem(KEY, '1') : localStorage.removeItem(KEY); } catch { /* 次に開いた時に戻るだけ */ } };
const css = (h) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL(h, import.meta.url).href; document.head.append(l); return new Promise((ok) => { l.onload = l.onerror = ok; }); };
let hi;
async function hajimeru() {
  const st = document.createElement('style');
  st.textContent = 'html.hoshi:not(.moto) nepheria-home{background:none!important;overflow:hidden!important;pointer-events:none}html.hoshi:not(.moto) nepheria-home>*{pointer-events:auto}html.hoshi:not(.moto) nepheria-home>.home-bg{visibility:hidden;pointer-events:none}html.hoshi:not(.moto) nepheria-home [data-testid=nepheria-home-create]{display:none}html.hoshi:not(.moto) nepheria-home :is([data-testid=nepheria-library-editor],[data-testid=nepheria-library-import-dialog],[appsheetlayer],[role=dialog],[data-surface=dialog]){visibility:visible;pointer-events:auto}html.hoshi body{background:#04060a}';
  document.head.append(st); H.classList.add('hoshi');
  try {
    const [g] = await Promise.all([import('./gamen.js'), css('./hoshi.css'), css('../../assets/hoshi/ji.css')]);
    for (let i = 0; !globalThis.nepheriaHoshi?.home && i < 300; i++) await new Promise((r) => setTimeout(r, 50));
    if (!globalThis.nepheriaHoshi?.home) throw new Error('ホームが来ない');
    await g.dasu(globalThis.nepheriaHoshi);
    // 塵芥の荷物を、手の空いた時に先に取っておく(一覧で使う人と、通信を惜しむ設定の人は取らない)
    setTimeout(() => { let i; try { i = localStorage.getItem('nepheria.jinkai.ichiran') === '1'; } catch { /* 取るだけ */ } if (!i && !navigator.connection?.saveData) import('./nimotsu.js').then((n) => n.toru('mise')).catch(() => {}); }, 2500);
  } catch (e) { H.classList.remove('hoshi', 'maku'); document.getElementById('hoshi-ne')?.remove(); console.warn('[星のホーム]', e); }
}
const miru = () => { if (!hi && document.body.dataset.nepheriaHome && !mae()) { hi = 1; hajimeru(); } };
new MutationObserver(miru).observe(document.body, { attributes: true, attributeFilter: ['data-nepheria-home'] });
miru();
if (/^#\/jinkai/.test(location.hash) && !mae()) import('./jinkai.js').then((j) => j.hajimeru()).catch((e) => { H.classList.remove('jin', 'maku'); console.warn('[塵芥]', e); });
