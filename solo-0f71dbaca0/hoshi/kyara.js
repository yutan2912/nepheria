// キャラクターの編集。左に本人、上にページ。欄も保存も元の部品のままで、並べ方と見せ方だけを替える。ホームの見回りから何度呼んでもよい
const PE = { 人物: ['basic'], 能力: ['ability'], 技能: ['skill-combat', 'skill-search', 'skill-action', 'skill-social', 'skill-knowledge', 'skill-special', 'points'], 装備: ['equipment', 'weapon', 'engraving', 'income'], 呪文: ['spell', 'preset'], 記録: ['memo', 'scenario', 'entity', 'npc', 'other', 'share'] };
const NA = { 'skill-combat': '戦闘', 'skill-search': '探索', 'skill-action': '行動', 'skill-social': '交渉', 'skill-knowledge': '知識', 'skill-special': '専門', points: 'ポイント', equipment: '持ち物', weapon: '武器', engraving: '刻印', income: '所持金', spell: '呪文', preset: 'プリセット', memo: 'メモ', scenario: '通過したシナリオ', entity: '遭遇した存在', npc: 'NPCとして出す時', other: 'その他', share: 'KPに見せる' };
const LAN = ['成長', '', '初期値', '職業P', '興味P', '成長分', 'その他'], GYOU = [1, 3, 4, 5, 2], ALL = Object.values(PE).flat(), T = (n) => `[data-testid="nepheria-library-${n}"]`;
const C = (k) => k === 'points' ? document.querySelector('[data-testid=nepheria-library-points-job]')?.closest('table').parentElement : k === 'share' ? document.querySelector('.hen nepheria-kp-share-bar') : document.getElementById('nepheria-library-card-' + k), mk = (t, c, h = '') => { const e = document.createElement(t); e.className = c; if (t === 'button') e.type = 'button'; e.innerHTML = h; return e; }, kae = (e, v) => { if (e && e.textContent !== v) e.textContent = v; };
const kazu = (c) => parseInt(c?.querySelector('input:not([type=checkbox])')?.value || c?.textContent || 0) || 0;
// 中身の無い札(出さない決まりの欄)は、見出しも出さない
const aru = (k) => { const c = C(k); if (!c) return false; if (k === 'share') return c.childElementCount > 0; const h = c.closest('[hidden]') || c.parentElement?.closest('[hidden]'); return !h && !(k === 'entity' && c.dataset.nashi === '1'); };
export function kyara(r) {
  const q = (s, e = r) => e?.querySelector(s), qa = (s, e = r) => [...(e?.querySelectorAll(s) ?? [])]; let J = r.__hen;
  if (!J) {
    if (!C('basic') || !C('memo')) return; const en = C('entity'); if (en && !en.getClientRects().length) en.dataset.nashi = '1';
    J = r.__hen = { pe: '人物', k: 'basic', e: mk('div', 'hen-e', '<i></i><b></b><small></small>'), p: mk('nav', 'hen-p'), s: mk('div', 'hen-s'), h: mk('div', 'hen-h', '<b></b>'), n: mk('div', 'hen-n', '<span>職業P 残り<b></b></span><span>興味P 残り<b></b></span>') };
    const g = mk('button', 'hen-g', '画像を変える'); g.onclick = () => q(T('basic-image-change'))?.click(); J.e.append(g); J.p.setAttribute('aria-label', 'ページ');
    for (const k of Object.keys(PE)) { const b = mk('button', '', k); b.dataset.testid = 'hen-' + k; b.onclick = () => iku(k); J.p.append(b); }
    const iku = (pe, k) => { J.pe = pe; J.k = k ?? PE[pe].find(aru); J.g = null; q(T('scroller')).scrollTop = 0; kyara(r); }; J.iku = iku;
    J.s.onclick = (e) => { const b = e.target.closest('button'); if (b) iku(J.pe, b.dataset.k); };
    r.addEventListener('click', (e) => { const x = e.target.closest?.('tr[data-testid=nepheria-library-skill-row]'); if (x && !e.target.closest('button')) { J.g = x.dataset.name; kyara(r); } }); r.addEventListener('focusin', (e) => { const x = e.target.closest?.('tr[data-testid=nepheria-library-skill-row]'); if (x && J.g !== x.dataset.name) { J.g = x.dataset.name; kyara(r); } }); r.addEventListener('input', () => queueMicrotask(() => kyara(r)));
    r.classList.add('hen'); r.prepend(J.e); r.append(J.p, J.s, J.h, J.n);
  }
  // 本人
  kae(q('b', J.e), q(T('editor-name'))?.value ?? ''); kae(q('small', J.e), q(T('basic-職業'))?.value ?? ''); const im = q('img', C('basic'))?.src ?? ''; if (J.im !== im) { J.im = im; J.e.classList.toggle('nashi', !im); q('i', J.e).style.backgroundImage = im ? `url("${im}")` : ''; }
  // ページ
  for (const b of J.p.children) { const v = b.textContent === J.pe; b.classList.toggle('ima', v); b.setAttribute('aria-current', v ? 'page' : 'false'); }
  const L = PE[J.pe].filter(aru), me = L.length > 1 ? L.join() : ''; if (J.me !== J.pe + me) { J.me = J.pe + me; J.s.replaceChildren(...(me ? L.map((x) => { const b = mk('button', '', NA[x]); b.dataset.k = x; b.dataset.testid = 'hen-' + x; return b; }) : [])); } for (const b of J.s.children) b.classList.toggle('ima', b.dataset.k === J.k);
  const wz = J.pe === '技能', uti = wz && J.k !== 'points'; r.classList.toggle('wz', wz); r.classList.toggle('uti', uti); for (const x of ALL) C(x)?.classList.toggle('hen-x', x !== J.k); C('skill')?.classList.toggle('hen-x', !wz); C('derived')?.classList.add('hen-x');
  const top = (me ? 206 : 172) + 'px', sita = uti ? '112px' : '0px'; if (J.ts !== top + sita) { J.ts = top + sita; r.style.setProperty('--top', top); r.style.setProperty('--sita', sita); }
  // 能力値: 8つを上、計算で決まる6つを下。今の値をいちばん大きく
  const t = q(T('ability-table')); if (t && !t.dataset.hen) { const G = qa('thead tr, tbody tr, tfoot tr', t).filter((x) => !(x.parentNode === t.tFoot && /STR/.test(x.textContent))); if (G.length === 5) { t.dataset.hen = '1'; G.forEach((x, y) => [...x.cells].forEach((c, i) => { const sita = i > 8, dai = y === 4; c.style.gridRow = GYOU[y] + (sita ? 5 : 0); c.style.gridColumn = sita ? i - 7 : i + 1; c.classList.toggle('hen-mei', i > 0 && !y); c.classList.toggle('hen-dai', i > 0 && dai); c.classList.toggle('hen-ato', sita); c.classList.toggle('hen-x', sita && y > 0 && !dai); })); } }
  // 技能: 名前と合計。選んだ1つの内訳を、下に出す
  if (!wz) return; q(T('skill-points'))?.classList.toggle('hen-x', J.k !== 'points');
  const [a, b] = qa('b', J.n); kae(a, q(T('points-job'))?.textContent.trim().split('/')[0] ?? ''); kae(b, q(T('points-hobby'))?.textContent.trim().split('/')[0] ?? '');
  if (!uti) return; const R = qa('tr[data-testid=nepheria-library-skill-row]', C(J.k)); let ake = R.find((x) => x.dataset.name === J.g); for (const x of R) { const v = kazu(x.cells[7]) > kazu(x.cells[2]); x.classList.toggle('nobi', v); if (!x.dataset.hen) { x.dataset.hen = '1'; [...x.cells].forEach((c, i) => { c.dataset.n = LAN[i] ?? ''; }); } } ake ??= R.find((x) => x.classList.contains('nobi')) ?? R[0]; for (const x of R) x.classList.toggle('ake', x === ake); kae(q('b', J.h), ake?.dataset.name ?? '');
}
