// 対戦の頁に重ねる3つの画面
if (!document.querySelector('link[href$="/gamen/solo.css"]')) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./solo.css', import.meta.url).href }));

const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const app = () => document.querySelector('app-root');
const clear = (id) => document.getElementById(id)?.remove();

// 始まる瞬間の1枚(ba/junbi.js が描く)。頁を読み直しても続けて出すので、絵を sessionStorage に置く。次の頁では ba/saisho.js が最初に出す
const MAKU = 'nepheria.solo.maku';
export function makuOku(room, e, text) { try { sessionStorage.setItem(MAKU, JSON.stringify({ room, e, text })); } catch { /* 入らなければ、いつもの読み込みの画面になる */ } }
/** 同じ組でもう一度始める時に、前の絵を新しい部屋の物にする */
export function makuUtsusu(room) { try { const d = JSON.parse(sessionStorage.getItem(MAKU) ?? 'null'); if (d) makuOku(room, d.e, d.text); } catch { /* 同じ */ } }
/** その部屋の絵を出す。iri なら、両側からぶつかる動きを付ける。絵が無ければ null */
export function maku(room, iri = false) {
  let d = null; try { d = JSON.parse(sessionStorage.getItem(MAKU) ?? 'null'); } catch { /* 同じ */ } if (!d || d.room !== room) return null; clear('solo-loading');
  const e = make('div', 'solo-maku' + (iri ? ' is-iri' : '')); e.id = 'solo-loading'; e.setAttribute('role', 'status'); e.setAttribute('aria-label', d.text); e.style.setProperty('--e', `url("${d.e}")`);
  e.innerHTML = '<div class="han hidari"><i></i></div><div class="han migi"><i></i></div><b></b>'; document.body.append(e); return e;
}

/** onModoru を渡すと、少し待っても開かない時に、ホームに戻るボタンを出す */
export function loading(on, text = '対戦の準備をしています', onModoru) {
  if (!on) {
    const e = document.getElementById('solo-loading'); if (!e?.classList.contains('solo-maku')) return e?.remove();
    e.id = ''; e.setAttribute('aria-hidden', 'true'); e.classList.remove('is-iri'); e.classList.add('is-hiraku'); setTimeout(() => e.remove(), 760); return;   // 割れて開く
  }
  if (document.getElementById('solo-loading')) return;
  const c = make('div', 'solo-cover is-loading');
  c.id = 'solo-loading';
  c.setAttribute('role', 'status');
  c.append(make('span', 'solo-ring'), make('span', '', text));
  document.body.append(c);
  if (onModoru) setTimeout(() => { if (!c.isConnected) return; const b = make('button', 'solo-btn', 'ホームに戻る'); b.type = 'button'; b.onclick = () => { b.disabled = true; onModoru(); }; c.append(b); }, 5000);
}

function win(cls, label, fill, acts) {
  loading(false);
  clear('solo-window');
  const c = make('div', 'solo-cover is-window'), w = make('div', 'solo-window ' + cls), row = make('div', 'solo-acts'), t0 = performance.now();
  c.id = 'solo-window';
  w.tabIndex = -1;
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-modal', 'true');
  w.setAttribute('aria-label', label);
  w.append(...fill, row);
  let done = false;
  for (const [i, [text, run, peek]] of acts.filter((a) => a[1]).entries()) {
    const b = make('button', 'solo-btn' + (i ? '' : ' is-main'), text);
    b.type = 'button';
    // 戦闘の操作の続きの押し間違いと、二度押しを受けない
    b.onclick = () => { if (done || performance.now() - t0 < 400) return; if (peek) return run(c, a); done = true; close(); run(); };
    row.append(b);
  }
  // 後ろの盤が、この窓での操作を拾わないようにする
  for (const e of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'wheel', 'contextmenu', 'touchstart', 'touchend']) c.addEventListener(e, (x) => x.stopPropagation());
  c.append(w);
  const a = app();
  if (a) a.inert = true;
  const close = () => { c.remove(); if (a) a.inert = false; };
  document.body.append(c);
  w.focus({ preventScroll: true });        // ボタンには合わせない。Enter の押しっぱなしで次へ進まない
}

export function problem({ text, onRetry, onHome } = {}) {
  win('is-problem', '対戦を続けられません', [make('p', '', text || '対戦を続けられませんでした。')], [['もう一度試す', onRetry], ['ホームに戻る', onHome]]);
}

/** 結果の窓をしまって、後ろの記録を読めるようにする。下のボタンで窓に戻る */
function look(cover, a) {
  cover.style.display = 'none'; if (a) a.inert = false;
  const b = make('button', 'solo-btn is-main', '結果に戻る');
  b.type = 'button'; b.id = 'solo-modoru'; b.style.cssText = 'position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147482000';
  b.onclick = () => { b.remove(); if (a) a.inert = true; cover.style.display = ''; cover.firstChild.focus({ preventScroll: true }); };
  document.body.append(b); b.focus({ preventScroll: true });
}

/** 盤の上に出す1行の知らせ(倒れても対戦が続いている訳、味方がいつ戻るか、保存できない時)。空なら消す */
export function waiting(text) {
  const old = document.getElementById('solo-waiting');
  if (!text) return old?.remove();
  if (old) { if (old.textContent !== text) old.textContent = text; return; }
  const e = make('p', 'solo-waiting', text); e.id = 'solo-waiting'; e.setAttribute('role', 'status'); document.body.append(e);
}

/** 狭い画面で単語の途中から折れないように、文を「、」「。」と、\u200b を置いた所で区切る。区切りが幅より長い時だけ、その中で折れる */
const bun = (cls, text) => { const p = make('p', cls); for (const t of text.match(/[^、。\u200b]+[、。]?/g) ?? []) p.append(make('span', 'solo-ku', t)); return p; };
const yen = (n) => n.toLocaleString('ja-JP') + 'ギル';
/** 報酬の行。reward は houshuu.js の win() が返す物 */
function rewardLines(r) {
  if (!r) return [];
  const s = []; if (r.spell) { const p = make('p', 'solo-reward', '呪文 '); p.append(make('b', '', `《${r.spell.name}》`)); s.push(p, bun('solo-sub', '魔導書に、\u200b自動で入ります。')); }
  if (!r.gil) return [...s, bun('', `今週の報酬は、上限の${yen(r.cap)}に達しています。`)];
  const b = make('p', 'solo-reward', '報酬 '); b.append(make('b', '', yen(r.gil)));
  return [...s, b, bun('solo-sub', `所持金に、\u200b自動で入ります。今週の合計は${yen(r.got)}です。上限は${yen(r.cap)}です。`)];
}
/** allyName は、自分の別のキャラを味方に連れていった時だけ渡る */
export function result({ verdict, foeName, allyName, rounds, wake, reward, canLook, onAgain, onChange, onHome } = {}) {
  const word = { win: '勝利', lose: '敗北' }[verdict] ?? '決着なし', h = make('h1', '', word);
  h.dataset.verdict = verdict;
  win('is-result', word, [h, ...(rounds > 0 ? [bun('', allyName ? `${allyName}と一緒に、${foeName}と${rounds}ラウンド戦いました。` : `${foeName}との対戦は\u200b${rounds}ラウンドで終わりました。`)] : []), ...(wake ? [bun('solo-sub', wake)] : []), ...rewardLines(reward)], [['もう一度戦う', onAgain], ['キャラを選び直す', onChange], ['記録を見る', canLook ? look : null, true], ['ホームに戻る', onHome]]);
}

// スマホのメニューの項目には見分けの名前が無いので、絵の名前で見分けて隠す(接続、テーブル設定、画像、ジュークボックス、カットイン、駒を作る、キャラ取り込み、自動保存、ZIP読込、保存)
const NONEED = new Set(['people', 'layers', 'photo_library', 'queue_music', 'slideshow', 'add_circle', 'person_add', 'history', 'open_in_browser', 'sd_storage']);
const tidy = () => { for (const i of document.querySelectorAll('app-mobile-shell .material-icons')) if (NONEED.has(i.textContent.trim())) { let b = i.closest('button,label'); if (!b) continue; if (b.parentElement.childElementCount === 1) b = b.parentElement; b.style.display = 'none'; } };
document.addEventListener('click', () => { tidy(); requestAnimationFrame(tidy); });
