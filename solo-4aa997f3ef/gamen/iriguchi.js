// ホームの並び(ショップ、塵芥の隣)に「抽出戦闘」のタブを足す。開くと、下に相手の札が並ぶ。失敗しても、ホームは元のまま
import AITE from './aite.js';
// 提出しているキャラシの、戦うのに要る所だけの写しを送る。抽出戦闘の味方に出すPCを、今の構成にしておくため。失敗しても、ホームは元のまま
import('../seki/utsushi.js').then((m) => m.hajimeru()).catch((e) => console.warn('[写し]', e));
import('../seki/heya.js').then((m) => m.katazukeru()).catch(() => {});
import('../hoshi/hajime.js').catch((e) => console.warn('[星のホーム]', e)); // 新しいホームとショップ。下のタブは、前のホームを使う人のために残す
try {
  const url = (p) => new URL(p, import.meta.url).href, ID = 'nepheria-home-chuushutsu', FLAG = 'nepheria.chuushutsu.tab';
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const memo = { get: () => { try { return sessionStorage.getItem(FLAG); } catch { return null; } }, set: (v) => { try { v ? sessionStorage.setItem(FLAG, '1') : sessionStorage.removeItem(FLAG); } catch { /* 戻った時に開くタブが変わるだけ */ } } };
  let watch = null, open = null;                   // open: 開いている間だけ在る { tab, was, sec, board }

  /** 相手の札。押すと、その相手の挑む画面へ行く */
  function fuda(f) {
    const a = make('a', `chuu-fuda is-${f.id}`), na = make('span', 'chuu-na');
    a.href = url('../../solo.html') + '#aite=' + f.id;
    const e = make('span', 'chuu-e'); for (const s of f.fuda ?? []) { const i = make('img'); i.alt = ''; i.src = url(s); e.append(i); }
    if (f.futatsuna) na.append(make('small', '', `『${f.futatsuna}』`));
    na.append(make('b', '', f.name)); a.append(e, na); return a;
  }
  /** 途中の対戦がある相手の札に、そう書く */
  async function tochuu(board) {
    try { const { listRecords } = await import('../seki/heya.js'), l = listRecords().filter((r) => r.state === 'playing'); for (const f of AITE) if (l.some((r) => r.foe === f.id)) board.querySelector(`.is-${f.id} .chuu-na`)?.append(make('i', '', f.kind === 'kunren' ? '訓練の途中' : '対戦の途中')); } catch { /* 印が出ないだけ */ }
  }
  function hiraku(nav, tab) {
    const sec = nav.nextElementSibling; if (open || !sec) return;
    if (!document.querySelector('link[data-chuu]')) { const l = make('link'); l.rel = 'stylesheet'; l.href = url('./iriguchi.css'); l.dataset.chuu = ''; document.head.append(l); }
    const was = nav.querySelector('.home-tab.is-active'), board = make('div', 'chuu-board');
    board.append(...AITE.map(fuda)); tochuu(board);
    was?.classList.remove('is-active'); tab.classList.add('is-active');
    sec.classList.add('chuu-on'); sec.append(board); open = { tab, was, sec, board }; memo.set(true);
  }
  /** 閉じる。外した印は、アプリが自分のタブを切り替える前に戻す(同じタブを押し直した時は、アプリは何も描き直さない) */
  function tojiru() {
    if (!open) return; const { tab, was, sec, board } = open; open = null;
    tab.classList.remove('is-active'); was?.classList.add('is-active'); sec.classList.remove('chuu-on'); board.remove(); memo.set(false);
  }
  const add = () => {
    const hall = document.querySelector('nepheria-home nav [data-testid="nepheria-home-tab-hall"]'), nav = hall?.parentElement;
    if (!nav) return false;
    if (!nav.querySelector(`[data-testid="${ID}"]`)) {
      const b = hall.cloneNode(false);             // 同じ部品・同じ大きさにするため、隣のタブを写す(動きは写らない)
      b.classList.remove('is-active'); b.dataset.testid = ID; b.textContent = '抽出戦闘';
      b.addEventListener('click', () => hiraku(nav, b));
      hall.after(b);
    }
    if (watch?.nav !== nav) {
      watch?.o.disconnect(); open = null;
      nav.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b && b.dataset.testid !== ID) tojiru(); }, true);
      let left = 50;                               // 並びが描き直されて消えたら足し直す。取り合いになったら諦める
      const o = new MutationObserver(() => { try { if (left > 0 && !nav.querySelector(`[data-testid="${ID}"]`)) { left--; open = null; add(); } } catch { o.disconnect(); } });
      o.observe(nav, { childList: true });
      watch = { nav, o };
      // 抽出戦闘から戻った時は、このタブを開いておく。アプリが自分のタブに印を付けるのを待つ(先に開くと、2つのタブに印が付く)
      const jidou = (n) => { if (!open && memo.get() && nav.isConnected) nav.querySelector('.home-tab.is-active') || !n ? hiraku(nav, nav.querySelector(`[data-testid="${ID}"]`)) : setTimeout(jidou, 30, n - 1); };
      jidou(40);
    }
    return true;
  };
  // 入室の欄に抽出戦闘の招待リンクを貼った時は、そのまま参加の画面へ行く(アプリは、普通の部屋のリンクしか読めない)
  addEventListener('submit', (e) => {
    try { const v = e.target.querySelector?.('[data-testid="nepheria-home-join-input"]')?.value.trim(); if (!v || !v.includes('#sanka=')) return; const u = new URL(v), koko = new URL(url('../../solo.html')); if (u.origin !== koko.origin || u.pathname !== koko.pathname) return; e.preventDefault(); e.stopImmediatePropagation(); location.href = koko.href + u.hash; } catch { /* アプリの断りの文が出る */ }
  }, true);
  // ホームが出ている間だけ body に付く印を見る。戦闘中の画面の変化は一切見ない
  const wait = (n) => { try { if (document.body.dataset.nepheriaHome && !add() && n > 0) setTimeout(wait, 100, n - 1); } catch { /* 入り口が出ないだけ */ } };
  new MutationObserver(() => wait(50)).observe(document.body, { attributes: true, attributeFilter: ['data-nepheria-home'] });
  wait(50);
  // キャラシの編集画面が開いている間だけ body に付く印を見て、「NPCとして出す時」のカードを足す(npc-ran.js)
  const henshuu = () => { if (document.body.classList.contains('nepheria-library-editing')) import('./npc-ran.js').then((m) => m.hiraku()).catch((e) => console.warn('[無人バトル] NPCとして出す時の欄を読めない', e)); };
  new MutationObserver(henshuu).observe(document.body, { attributes: true, attributeFilter: ['class'] }); henshuu();
} catch { /* 入り口が出ないだけ */ }
