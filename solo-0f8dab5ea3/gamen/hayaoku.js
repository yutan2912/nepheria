// 速さ。自分のキャラもAIに任せた対戦で、手と手の間を選ぶ。考える時間はどれも同じなので、AIの強さは変わらない。
//   ゆっくり  1手ごとに、結果を読む間と、次の手の字幕(jimaku.js)を読む間を置く
//   ふつう
//   早送り    待ちを詰めて、演出を短くする。字幕は出さない
// 「音」の隣の、3つ並んだボタン。選んだ物は、次の対戦でも覚えている。間を決めるのは、裏の頁の進行役(seki/shinko.js の S.osoi と S.hayai)
const KAGI = 'nepheria.solo.hayaoku', FUTSUU = '', ERABI = [['osoi', 'ゆっくり', 'solo-yukkuri'], [FUTSUU, 'ふつう', 'solo-futsuu'], ['1', '早送り', 'solo-hayaoku']];
const yomu = () => { try { const v = localStorage.getItem(KAGI); return ERABI.some((x) => x[0] === v) ? v : FUTSUU; } catch { return FUTSUU; } };
const kaku = (v) => { try { v ? localStorage.setItem(KAGI, v) : localStorage.removeItem(KAGI); } catch { /* 次に開いた時、選び直すだけ */ } };

/** ボタンを出す。back(): 裏の頁の __nepSoloKp、fx: 本体の演出の係。返すのは、片付ける関数 */
export function hayaoku({ back, fx }) {
  // 本体の「表示」は、ページの style が変わった時に、右の並びとの重なりを見て、自分で左へよける。「音」を寄せたら、これで知らせる
  const yokeru = () => document.documentElement.style.setProperty('--hayaoku', String(Math.round(performance.now())));
  if (!document.querySelector('link[data-hayaoku]')) { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./hayaoku.css', import.meta.url).href, onload: yokeru }); l.dataset.hayaoku = ''; document.head.append(l); }
  let ima = yomu(), moto = null;
  const g = document.createElement('div'); g.className = 'hayaoku'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', '速さ');
  // 選んでいる物をもう一度押すと「ふつう」に戻る
  const l = ERABI.map(([v, na, id]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.testid = id; b.textContent = na; b.onclick = () => { ima = ima === v ? FUTSUU : v; kaku(ima); awaseru(); }; return [v, b]; }); g.append(...l.map((x) => x[1]));
  const awaseru = () => {
    for (const [v, b] of l) b.setAttribute('aria-pressed', String(v === ima)); const k = back?.(), on = ima === '1', osoi = ima === 'osoi'; if (k && k.hayai !== on) k.hayai = on; if (k && k.osoi !== osoi) k.osoi = osoi;
    // 早送りの間だけ、本体の「演出の速さ」を借りる。控えには書かないので、ほかを選べば、自分で選んだ速さに戻る
    const s = fx?.speed; if (typeof s?.set !== 'function') return; if (on) { const v = s(); if (v !== 'minimal') { moto = v; s.set('minimal'); } } else if (moto !== null) { s.set(moto); moto = null; }
    if (globalThis.__nepEnshutsu) globalThis.__nepEnshutsu.hayai = on;
  };
  // 置き場所は「音」のボタンに付いて動く。本体が「音」を描き直したら、付け直す
  const tsukeru = () => { const o = document.querySelector('nepheria-bgm-button'); if (o && g.parentElement !== o) { o.append(g); document.body.classList.add('has-hayaoku'); yokeru(); } }, id = setInterval(() => { if (back?.()?.over) return kesu(); tsukeru(); awaseru(); }, 300);
  function kesu() { clearInterval(id); ima = FUTSUU; awaseru(); g.remove(); document.body.classList.remove('has-hayaoku'); }
  tsukeru(); awaseru(); return kesu;
}
