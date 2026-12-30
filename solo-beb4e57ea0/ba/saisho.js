// 対戦の頁を開いた最初の1枚。前の頁が残した「始まる瞬間」の絵(gamen.js の maku)を、ほかの部品を読み込む前に出す。だから module にしない
(() => {
  try {
    const d = JSON.parse(sessionStorage.getItem('nepheria.solo.maku') ?? 'null'), room = new URLSearchParams(location.hash.slice(1)).get('join'); if (!room || d?.room !== room) return;
    const e = document.createElement('div'); e.id = 'solo-loading'; e.className = 'solo-maku'; e.setAttribute('role', 'status'); e.setAttribute('aria-label', d.text); e.style.setProperty('--e', `url("${d.e}")`);
    e.innerHTML = '<div class="han hidari"><i></i></div><div class="han migi"><i></i></div><b></b>'; document.body.append(e);
  } catch { /* 絵が無ければ、いつもの読み込みの画面になる */ }
})();
