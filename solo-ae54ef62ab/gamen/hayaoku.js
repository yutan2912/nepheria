// 早送り。自分のキャラもAIに任せた対戦で、手と手の間の待ちを詰め、演出を短くする。考える時間は削らないので、AIの強さは変わらない。
// 入り切りは「音」の隣のボタン1つ。次の対戦でも覚えている。待ちを詰めるのは、裏の頁の進行役(seki/shinko.js の S.hayai)
const KAGI = 'nepheria.solo.hayaoku', NA = '早送り';
const yomu = () => { try { return localStorage.getItem(KAGI) === '1'; } catch { return false; } };
const kaku = (v) => { try { v ? localStorage.setItem(KAGI, '1') : localStorage.removeItem(KAGI); } catch { /* 次に開いた時、入れ直すだけ */ } };

/** ボタンを出す。back(): 裏の頁の __nepSoloKp、fx: 本体の演出の係。返すのは、片付ける関数 */
export function hayaoku({ back, fx }) {
  if (!document.querySelector('link[data-hayaoku]')) { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./hayaoku.css', import.meta.url).href }); l.dataset.hayaoku = ''; document.head.append(l); }
  const b = document.createElement('button'), e = document.createElement('i'), ji = document.createElement('span'); b.type = 'button'; b.className = 'hayaoku'; b.dataset.testid = 'solo-hayaoku'; e.className = 'material-icons'; e.setAttribute('aria-hidden', 'true'); e.textContent = 'fast_forward'; ji.textContent = NA; b.append(e, ji);
  let on = yomu(), moto = null;
  const awaseru = () => {
    b.setAttribute('aria-pressed', String(on)); const k = back?.(); if (k && k.hayai !== on) k.hayai = on;
    // 本体の「演出の速さ」を借りる。控えには書かないので、切れば、自分で選んだ速さに戻る
    const s = fx?.speed; if (typeof s?.set !== 'function') return; if (on) { const v = s(); if (v !== 'minimal') { moto = v; s.set('minimal'); } } else if (moto !== null) { s.set(moto); moto = null; }
    if (globalThis.__nepEnshutsu) globalThis.__nepEnshutsu.hayai = on;
  };
  b.onclick = () => { on = !on; kaku(on); awaseru(); };
  // 置き場所は「音」のボタンに付いて動く。本体が「音」を描き直したら、付け直す
  const tsukeru = () => { const o = document.querySelector('nepheria-bgm-button'); if (o && b.parentElement !== o) { o.append(b); document.body.classList.add('has-hayaoku'); } }, id = setInterval(() => { if (back?.()?.over) return kesu(); tsukeru(); awaseru(); }, 300);
  function kesu() { clearInterval(id); on = false; awaseru(); b.remove(); document.body.classList.remove('has-hayaoku'); }
  tsukeru(); awaseru(); return kesu;
}
