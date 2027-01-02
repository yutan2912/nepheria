// 新しいホーム。輪で行き先を選び、右に中身が出る。働きは前のホームの部品(home, badge, lib)をそのまま呼ぶ
import { kyara } from './kyara.js';
import { SO, ERABERU, yomu, kimeru, chijimeru, shoki, wariate } from './e.js';
import { rogo } from './rogo.js';
import { naru, youi, okisa, okisaNi, damaru } from './oto.js';
import { kyoku, okisa as kyokuNo, okisaNi as kyokuNi } from './bgm.js';
import { hiraku as miseHiraku } from './mise.js';
import AITE from '../gamen/aite.js';
import { narabi, hiraku as hokaHiraku } from './hoka.js';
import { kana } from '../seki/usumeru.js';
import { tayori } from './tayori.js';
export const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const Y = ['部屋', 'キャラクター', 'ショップ', '塵芥', '抽出戦闘'], DO = 12.5, X0 = -230, NAGA = 520, K = (i) => (i - 2) * DO, H = document.documentElement;
const hi = (t) => { const d = new Date(t), n = new Date(); return `${d.getFullYear() === n.getFullYear() ? '' : d.getFullYear() + '年'}${d.getMonth() + 1}月${d.getDate()}日`; };
const ten = (n) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`;
const HAGU = '<svg width="25" height="25" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M10.3 1h3.4l.5 2.9 1.9.8 2.4-1.7 2.4 2.4-1.7 2.4.8 1.9 2.9.5v3.4l-2.9.5-.8 1.9 1.7 2.4-2.4 2.4-2.4-1.7-1.9.8-.5 2.9h-3.4l-.5-2.9-1.9-.8-2.4 1.7-2.4-2.4 1.7-2.4-.8-1.9L1 13.600v-3.400l2.900-.5.8-1.900L3 5.400 5.400 3l2.400 1.700 1.900-.8zM12 8.200a3.800 3.800 0 1 0 0 7.600 3.800 3.800 0 0 0 0-7.600z"/></svg>';

export async function dasu(A) {
  const home = A.home, ne = document.createElement('div'); ne.id = 'hoshi-ne'; ne.dataset.testid = 'hoshi-home';
  ne.innerHTML = `<div id="hs-sora"></div><div id="hs-dai"><div id="hs-k1"></div><div id="hs-k2"></div><div id="hs-hai"></div><div id="hs-mn"></div><div id="hs-logo" role="img" aria-label="星を解く者" data-testid="hoshi-logo"></div><div id="hs-ma">${Y.map(() => '<div><i></i><u></u></div>').join('')}</div>
<nav id="hs-n">${Y.map((y, i) => `<button type="button" data-testid="hoshi-n${i}"><span>${y}</span></button>`).join('')}</nav>
<section id="hs-c0"></section><section id="hs-c1"></section><section id="hs-c2" class="wa"></section><section id="hs-c3" class="wa"></section><section id="hs-c4" class="wa"></section><section id="hs-sh"></section><section id="hs-ht"></section>
<button type="button" id="hs-wa" tabindex="-1" aria-hidden="true"></button><button type="button" id="hs-mo" class="me mo1" data-testid="hoshi-modoru"><svg viewBox="0 0 20 14" width="20" height="14" aria-hidden="true"><path d="M8 1 2 7l6 6M2 7h17" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>戻る</button>
<div id="hs-ha"><button type="button" class="hb" aria-label="設定と道具" aria-expanded="false" data-testid="hoshi-haguruma">${HAGU}<i hidden></i></button><div class="hako" hidden></div></div><button type="button" id="hs-zen" class="me mo1" data-testid="hoshi-zenbu-miru"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.8"/><path d="M15.6 15.6L21.5 21.5"/></svg>全部の品</button><div id="hs-fumi" hidden></div><div id="hs-yomi"><p>読み込み中</p><button type="button" class="me" data-testid="hoshi-yameru">やめる</button></div></div>`;
  document.body.append(ne);
  const $ = (q) => ne.querySelector('#hs-' + q), dai = $('dai'), B = [...$('n').children], SP = B.map((b) => b.firstChild), C = [0, 1, 2, 3, 4].map((i) => $('c' + i)), MA = [...$('ma').children], sh = $('sh'), hai = $('hai'), mn = $('mn'), fumi = $('fumi');
  const J = { ima: 0, saki: 0, nai: 0, W: 1440, VH: 900, Z: 1 };       // ima: 合わせている行き先、saki: 中を開いたか、nai: 店の中か
  // ---- 大きさ。1440×900で組んで、画面に合わせて丸ごと拡大縮小する ----
  const hakaru = () => { J.Z = Math.min(innerHeight / 900, innerWidth / 1440); J.W = innerWidth / J.Z; J.VH = innerHeight / J.Z; dai.style.zoom = J.Z; dai.style.width = J.W + 'px'; dai.style.height = J.VH + 'px'; dai.style.setProperty('--ls', Math.min(1.1, Math.max(1, (J.W - 633) / 811))); const w = J.W - 196; for (const c of C) c.style.width = w + 'px'; };
  hakaru(); addEventListener('resize', hakaru);

  // ---- 小さい窓(消す前の確認や、名前を書く所は、アプリの窓を使う) ----
  const fumiHiraku = (html, on) => { fumi.classList.remove('machi'); fumi.innerHTML = `<div class="kami">${html}</div>`; fumi.hidden = false; fumi.onclick = (e) => { if (e.target === fumi || e.target.closest('[data-yameru]')) { fumi.hidden = true; fumi.innerHTML = ''; return; } on(e); }; fumi.querySelector('input:not([type=file]),button')?.focus(); };
  /** 名前を変える、消す前の確認 */
  const kiku = (title, bun, hai, abunai) => new Promise((ok) => { fumiHiraku(`<h1>${esc(title)}</h1>${bun ? `<p class="bun">${esc(bun)}</p>` : ''}<div class="sh"><button type="button" class="me" data-t2>やめる</button><button type="button" class="${abunai ? 'aka' : ''} tsu me" data-ok data-testid="hoshi-ok">${esc(hai)}</button></div>`, (e) => { if (e.target.closest('[data-t2]')) { fumiTojiru(); naru('modoru'); ok(false); } else if (e.target.closest('[data-ok]')) { fumiTojiru(); naru('hiraku'); ok(true); } }); fumi.firstChild.classList.add('semai'); });
  const kaku1 = (title, v, hai, on) => { fumiHiraku(`<h1>${esc(title)}</h1><form><input type="text" value="${esc(v)}" aria-label="${esc(title)}" maxlength="60" autocomplete="off" data-testid="hoshi-ran"><div class="sh"><button type="button" class="me" data-yameru>やめる</button><button class="tsu me" data-testid="hoshi-ok">${esc(hai)}</button></div></form>`, () => {}); const i = fumi.querySelector('input'); i.focus(); i.select(); fumi.querySelector('form').onsubmit = (e) => { e.preventDefault(); const t = i.value.trim(); fumiTojiru(); naru('hiraku'); if (t && t !== v) on(t); }; };
  const fumiTojiru = () => { fumi.hidden = true; fumi.innerHTML = ''; };
  const osu = (id) => document.querySelector(`nepheria-home [data-testid="${id}"]`)?.click();
  const tsuguni = (f) => { naru('heya'); ne.classList.add('iku'); setTimeout(f, 420); setTimeout(() => ne.classList.remove('iku'), 15000); };   // 移れなかった時は、15秒で元に戻す
  addEventListener('pageshow', (e) => e.persisted && ne.classList.remove('iku'));   // ブラウザの戻るで、消えたままの頁に戻った時

  // ---- 部屋 ----
  let menta = '', heyaTab = 'mine';
  const E = new Map(); let wari = new Map();
  async function eOf(r) {                                             // 選んだ絵 → 部屋の背景 → おまかせ
    const k = r.id + (r.thumbnail?.length ?? 0); if (E.has(k)) return E.get(k);
    const u = (await yomu(r.id)) || (r.thumbnail && !(await shoki(r.thumbnail)) ? r.thumbnail : wari.get(r.id)); E.set(k, u); return u;
  }
  const fuda = (r, u, kind) => `<div class="hy" data-id="${esc(r.id)}" data-kind="${kind}" data-testid="hoshi-heya"><button type="button" class="hairu"><span class="e"><img src="${esc(u)}" alt=""></span><b>${esc(r.name || '名前のない部屋')}</b></button><button type="button" class="mt" aria-label="${esc(r.name)}の道具">${ten()}</button></div>`;
  async function heyaKaku() {
    const a = (heyaTab === 'mine' ? home.rooms() : home.joined()).slice().sort((x, y) => (y.lastUsedAt ?? 0) - (x.lastUsedAt ?? 0)), kind = heyaTab, G = []; wari = wariate([...home.rooms(), ...home.joined()]); const es = await Promise.all(a.map(eOf)), h0 = a[0] && hi(a[0].lastUsedAt ?? Date.now()), h1 = a[1] && hi(a[1].lastUsedAt ?? Date.now());
    a.slice(2).forEach((r, i) => { const h = hi(r.lastUsedAt ?? Date.now()), g = G.at(-1); (g?.[0] === h ? g : (G.push([h, []]), G.at(-1)))[1].push(fuda(r, es[i + 2], kind)); });
    const y = C[0].querySelector('.naka')?.scrollTop ?? 0;
    C[0].innerHTML = `<div class="at"><h1 class="tb"><button type="button" data-tab="mine" class="${kind === 'mine' ? 'on' : ''}">部屋</button>${home.joined().length ? `<button type="button" data-tab="joined" class="${kind === 'joined' ? 'on' : ''}" data-testid="hoshi-sanka">参加した部屋</button>` : ''}</h1><button type="button" class="me" data-a="shoutai" data-testid="hoshi-shoutai">招待で入る</button><button type="button" class="tsu me" data-a="tsukuru" data-testid="hoshi-tsukuru">部屋を作る</button></div>
<div class="naka">${a.length ? `<h2>${h1 && h1 !== h0 ? h1 + '〜' : ''}${h0}</h2><div class="r d">${a.slice(0, 2).map((r, i) => fuda(r, es[i], kind)).join('')}</div>` : '<p class="nashi">まだ部屋が無い</p>'}${G.map(([h, l]) => `${h === (h1 ?? h0) ? '' : `<h2>${h}</h2>`}<div class="r s">${l.join('')}</div>`).join('')}</div>`;
    C[0].querySelector('.naka').scrollTop = y;
    MA[0].firstChild.style.backgroundImage = `url("${es[0] ?? SO('o-kunren.webp')}")`;
  }
  const heyaOf = (el) => { const d = el.closest('.hy'), l = d.dataset.kind === 'mine' ? home.rooms() : home.joined(); return [l.find((r) => r.id === d.dataset.id), d.dataset.kind, d]; };
  function heyaMenyu(el) {
    const [r, kind, d] = heyaOf(el), aru = d.querySelector('.mm'); ne.querySelectorAll('.mm').forEach((x) => x.remove()); if (aru || !r) return;
    const m = document.createElement('div'); m.className = 'mm';
    m.innerHTML = (kind === 'mine' ? [['e', '絵を変える'], ['rename', '名前を変える'], ['copyLink', '招待リンクをコピー'], ['duplicate', '複製する'], ['exportRoom', '書き出す'], ['remove', '削除する']] : [['e', '絵を変える'], ['forget', '一覧から外す']]).map(([k, t]) => `<button type="button" data-m="${k}">${t}</button>`).join('');
    d.append(m); const q = m.getBoundingClientRect(); if (q.bottom > innerHeight - 8) m.classList.add('age'); if (q.left < 8) m.classList.add('hidari');
  }
  async function heyaDo(k, el, ev) {
    const [r, kind] = heyaOf(el); ne.querySelectorAll('.mm').forEach((x) => x.remove()); if (!r) return;
    if (k === 'e') return eErabu(r);
    if (k === 'forget') { home.forget(r.id, ev); if (!home.joined().length) heyaTab = 'mine'; return; }
    if (k === 'rename') return kaku1('名前を変える', r.name, '変える', async (t) => { await home.session.rename(r.id, t); await home.reload(); });
    if (k === 'remove') { if (await kiku(`「${r.name}」を削除する`, 'この端末にある部屋の中身も消える。元には戻せない。', '削除する', true)) { await home.session.remove(r.id); await kimeru(r.id, null).catch(() => {}); await home.reload(); } return; }
    await home[k](r, ev); if (k === 'copyLink' && home.linkNote()) shirase(home.linkNote());
  }
  let shT; const shirase = (t) => { mn.dataset.s = t; ne.classList.add('shirase'); clearTimeout(shT); shT = setTimeout(() => ne.classList.remove('shirase'), 4200); };
  /** 絵の一覧。on は選んだ絵(名か画像)で呼ぶ。空は、部屋の背景に戻す */
  function eNarabe(title, haikei, on, yameru) {
    fumiHiraku(`<h1>${esc(title)}</h1><div class="es">${haikei ? `<button type="button" data-e=""><img src="${esc(haikei)}" alt=""><b>部屋の背景</b></button>` : ''}${ERABERU.map((n) => `<button type="button" data-e="${n}" aria-label="絵"><img src="${SO(n.replace(/^o-(.*)\.\w+$/, 's-$1.webp'))}" alt=""></button>`).join('')}</div><div class="sh"><label class="me hajime">自分の画像を使う<input type="file" accept="image/*" hidden></label><button type="button" class="me" data-t2>${yameru ? '戻る' : '閉じる'}</button></div>`, (e) => { if (e.target.closest('[data-t2]')) { naru('modoru'); return yameru ? yameru() : fumiTojiru(); } const b = e.target.closest('[data-e]'); if (b) { naru('hin'); on(b.dataset.e || null); } });
    fumi.querySelector('input').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { on(await chijimeru(f)); } catch { shirase('その画像は読めませんでした'); } };
  }
  const eErabu = (r) => eNarabe(r.name, r.thumbnail, async (v) => { await kimeru(r.id, v); kakikae(r); });
  const kakikae = (r) => { for (const k of E.keys()) if (k.startsWith(r.id)) E.delete(k); fumiTojiru(); heyaKaku(); };
  function shoutai() {
    fumiHiraku('<h1>招待で入る</h1><form><input type="text" placeholder="招待リンクか部屋ID" aria-label="招待リンクか部屋ID" data-testid="hoshi-shoutai-ran" autocomplete="off"><p class="dame" role="alert"></p><div class="sh"><button type="button" class="me" data-yameru>やめる</button><button class="tsu me">入る</button></div></form>', () => {});
    fumi.querySelector('form').onsubmit = (e) => {
      e.preventDefault(); const v = fumi.querySelector('input').value.trim();
      try { const u = new URL(v), k = new URL('../../solo.html', import.meta.url); if (v.includes('#sanka=') && u.origin === k.origin && u.pathname === k.pathname) return tsuguni(() => { location.href = k.href + u.hash; }); } catch { /* 部屋IDかもしれない */ }
      home.joinInput.set(v); home.join(); const er = home.joinError(); if (er) { naru('dame'); fumi.querySelector('.dame').textContent = er; }
    };
  }
  // 部屋を作る。並んだ時の札そのものを大きく出して、そこに名前を書く
  function tsukuru(kari = {}) {
    const k = { na: '', ai: '', e: ERABERU[Math.floor(Math.random() * ERABERU.length)], ...kari };
    const shimau = () => { k.na = fumi.querySelector('[name=na]')?.value ?? k.na; k.ai = fumi.querySelector('[name=ai]')?.value ?? k.ai; };
    const src = () => (typeof k.e === 'string' ? SO(k.e) : (k.u ??= URL.createObjectURL(k.e)));
    const shinario = home.bundledScenarios;
    fumiHiraku(`<form class="tk"><div class="fuda"><img src="${esc(src())}" alt=""><input type="text" name="na" value="${esc(k.na)}" placeholder="部屋の名前" aria-label="部屋の名前" maxlength="60" autocomplete="off" data-testid="hoshi-tk-na"><button type="button" class="me" data-t="e" data-testid="hoshi-tk-e">絵を変える</button></div>
<label class="ai"><span>合言葉</span><input type="text" name="ai" value="${esc(k.ai)}" placeholder="無し" autocomplete="off" data-testid="hoshi-tk-ai"></label><p class="dame" role="alert"></p>
<div class="sh"><button type="button" class="me hajime" data-t="shinario" data-testid="hoshi-tk-shinario">シナリオから作る</button><button type="button" class="me" data-yameru>やめる</button><button class="tsu me" data-testid="hoshi-tk-tsukuru">作って入る</button></div></form>`, (e) => {
      const t = e.target.closest('[data-t]')?.dataset.t; if (!t) return; shimau(); naru('hin');
      if (t === 'e') return eNarabe('絵を変える', '', (v) => tsukuru({ ...k, e: v, u: undefined }), () => tsukuru(k));
      fumiHiraku(`<h1>シナリオから作る</h1><div class="sn">${shinario.map((x) => `<button type="button" data-s="${esc(x.id)}">${esc(x.label ?? x.id)}</button>`).join('')}</div><p class="dame" role="alert"></p><div class="sh"><button type="button" class="me hajime" data-s="">自分のファイルを読む</button><button type="button" class="me" data-t2>戻る</button></div>`, async (e) => {
        if (e.target.closest('[data-t2]')) { naru('modoru'); return tsukuru(k); } const b = e.target.closest('[data-s]'); if (!b || home.bundledBusy()) return;
        if (!b.dataset.s) { fumiTojiru(); return home.scenarioOpen.set(true); }
        naru('heya'); b.classList.add('on'); fumi.classList.add('machi'); await home.createBundled(b.dataset.s); if (home.bundledError()) { fumi.classList.remove('machi'); b.classList.remove('on'); fumi.querySelector('.dame').textContent = home.bundledError(); naru('dame'); }
      });
    });
    fumi.querySelector('[name=na]').focus();
    fumi.querySelector('form').onsubmit = async (e) => {
      e.preventDefault(); shimau(); if (fumi.classList.contains('machi')) return; fumi.classList.add('machi');
      try { const r = await home.session.create(k.na, k.ai); await kimeru(r.id, k.e).catch(() => {}); tsuguni(() => home.session.enterAsHost(r.id)); } catch { fumi.classList.remove('machi'); fumi.querySelector('.dame').textContent = '部屋を作れませんでした。この端末の空きを確かめてください'; naru('dame'); }
    };
  }
  C[0].onclick = (e) => {
    const t = e.target.closest('button'); if (!t || !J.saki) return;
    if (t.dataset.tab) { heyaTab = t.dataset.tab; naru('hin'); return heyaKaku(); }
    if (t.dataset.a === 'tsukuru') { naru('hiraku'); return tsukuru(); }
    if (t.dataset.a === 'shoutai') { naru('hin'); return shoutai(); }
    if (t.dataset.m) return heyaDo(t.dataset.m, t, e);
    if (t.classList.contains('mt')) { naru('hin'); return heyaMenyu(t); }
    if (t.classList.contains('hairu')) { const [r, kind] = heyaOf(t); if (r) tsuguni(() => (kind === 'mine' ? home.enter(r) : home.enterJoined(r.id))); }
  };

  // ---- キャラクター ----
  let kind = 'all';
  /** KPに提出されたキャラシ。歯車から開く。編集の画面はアプリの物が上に出るので、アプリの方もその頁にしておく */
  function teishutsu() { kind = 'sub'; A.lib = null; A.kp = null; mita.sub = null; home.tab.set('submitted'); C[1].innerHTML = ''; hiraku(1); }
  function subKaku() {
    const k = A.kp, l = k.kp.subs(), y = C[1].querySelector('.naka')?.scrollTop ?? 0;
    C[1].innerHTML = `<div class="at"><h1>提出されたキャラシ</h1>${l.length ? `<button type="button" class="me" data-a="kakidasu" ${k.exporting() ? 'disabled' : ''}>${k.exporting() ? '書き出し中' : '全員分を書き出す'}</button>` : ''}</div>
<div class="naka">${l.length ? `<div class="su">${l.map((x) => `<button type="button" data-code="${esc(x.code)}" data-testid="hoshi-sub"><b>${esc(x.pcName || '名前のないキャラクター')}</b>${x.unread ? '<i>新着</i>' : ''}<span>${esc(x.ownerName || '')}</span><span>${esc(k.ago(x.updatedAt))}${x.updatedBy === 'kp' ? ' KPが編集' : ''}</span></button>`).join('')}</div>` : '<p class="nashi">まだ提出が無い</p>'}</div>`;
    C[1].querySelector('.naka').scrollTop = y;
  }
  // ---- 他PCとNPCを見る。抽出戦闘に出る人だけ。直せるのは運営だけ ----
  let hokaL = null, hen = null; const hokaKa = () => kind === 'hoka' || kind === 'tsure';
  const hoka = hokaHiraku($('ht'), { esc, naru, unei: () => home.world.isOperator(), hen: henshuu }); hoka.toji = () => { naru('modoru'); hoka.kesu(); };
  async function hokaNi(k, shin) { kind = k; if (!shin) { hokaL = null; hokaKaku(); } const K = k === 'tsure' ? 'npc' : 'pc', dame = (e) => { console.warn('[星のホーム]', e); return []; }, q = narabi(K, shin).catch(dame);
    // 記録のサーバーの答えが遅い時は、手元の控えを先に並べて、届いた時に替える
    const osoi = !shin && !(await Promise.race([q, new Promise((r) => setTimeout(r, 1500, null))])); if (osoi) { const h = await narabi(K, false, false).catch(dame); if (kind !== k) return; hokaL = h; hokaKaku(); }
    const l = await q; if (kind !== k) return; hokaL = l; hokaKaku(); const m = hoka.ima(), n = m && l.find((x) => x.id === m.id || kana(x.name) === kana(m.name)); if ((shin || osoi) && n) hoka.kaeru(n); }
  function hokaKaku() {
    const y = C[1].querySelector('.naka')?.scrollTop ?? 0;
    C[1].innerHTML = `<div class="at"><h1>${kind === 'tsure' ? 'NPC' : '他PC'}</h1></div><div class="naka">${!hokaL ? '<p class="yomu">読み込み中</p>' : hokaL.length ? `<div class="h">${hokaL.map((x, i) => `<div class="hy" data-testid="hoshi-hoka"><button type="button" class="hairu" data-h="${i}">${x.e ? `<img src="${esc(x.s ?? x.e)}" data-e="${esc(x.e)}" onerror="this.onerror=null;this.src=this.dataset.e" alt="" loading="lazy">` : `<span class="ji">${esc(x.name.slice(0, 1))}</span>`}<b>${esc(x.name)}</b></button></div>`).join('')}</div>` : '<p class="nashi">読めなかった</p>'}</div>`; C[1].querySelector('.naka').scrollTop = y;
  }
  const matsu = async (f, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms; await new Promise((r) => setTimeout(r, 100))) { const v = f(); if (v) return v; } return null; };
  async function henshuu(x) {
    if (hen || !home.world.isOperator()) return; hen = x;
    try {
      if (x.kind === 'npc') {                                          // NPCは、マイキャラクターの同じ名前の人を直して、閉じた時に抽出戦闘へ送る
        const lib = await matsu(() => A.lib), l = [...(lib?.allCards().values() ?? [])].map((c) => c.character).filter((c) => kana(c.name) === kana(x.name)), c = l.find((q) => q.kpMeta?.kind === 'npc') ?? l[0]; if (!c) return shirase(`マイキャラクターに${x.name}が居ない`);
        lib.edit(c.id); await matsu(() => lib.editingId(), 3000); await matsu(() => !lib.editingId(), 6 * 3600e3);
        const { tsureOkuru } = await import('../seki/utsushi.js'), xml = lib.library.get(c.id)?.xml; shirase(xml && await tsureOkuru(x.id, xml).catch((e) => { console.warn('[星のホーム]', e); return false; }) ? `抽出戦闘の${x.name}に入れた` : `抽出戦闘の${x.name}に入れられなかった`);
      } else {                                                         // PCは、提出されたキャラシを直す。保存すると、写しも数秒で替わる
        A.kp = null; A.lib = null; home.tab.set('submitted'); const s = await matsu(() => A.kp?.kp.subs().find((q) => kana(q.pcName) === kana(x.name))); if (!s) return shirase(`${x.name}の提出が見つからない`);
        A.kp.open(s.code); await matsu(() => A.kp.openCode(), 3000); await matsu(() => !A.kp.openCode(), 6 * 3600e3); setTimeout(() => hokaKa() && hokaNi(kind, true), 6000);
      }
    } finally { hen = null; if (home.tab() !== 'library' && kind !== 'sub') { A.kp = null; A.lib = null; home.tab.set('library'); } if (hokaKa()) hokaNi(kind, true); }
  }
  function hitoKaku() {
    const lib = A.lib; if (!lib || kind === 'sub' || hokaKa()) return;
    const cards = [...lib.allCards().values()], kp = lib.kpUi(), l = cards.filter((c) => !kp || kind === 'all' || c.kp?.kind === kind), y = C[1].querySelector('.naka')?.scrollTop ?? 0;
    C[1].innerHTML = `<div class="at"><h1 class="tb">${kp ? lib.kindTabs.map((t) => `<button type="button" data-tab="${t.id}" class="${t.id === kind ? 'on' : ''}">${t.id === 'all' ? 'キャラクター' : esc(t.label)}</button>`).join('') : '<button type="button" class="on">キャラクター</button>'}</h1><button type="button" class="me" data-a="hoka" data-testid="hoshi-hoka-pc">他PCを見る</button><button type="button" class="me" data-a="tsure" data-testid="hoshi-hoka-npc">NPCを見る</button><button type="button" class="me" data-a="yomu">取り込む</button><button type="button" class="tsu me" data-a="tsukuru" data-testid="hoshi-hito-tsukuru">キャラクターを作る</button></div>
<div class="naka">${l.length ? `<div class="h">${l.map((c) => `<div class="hy" data-id="${esc(c.character.id)}" data-testid="hoshi-hito"><button type="button" class="hairu">${c.iconUrl ? `<img src="${esc(c.iconUrl)}" alt="" loading="lazy">` : `<span class="ji">${esc((c.character.name || '?').slice(0, 1))}</span>`}<b>${esc(c.character.name || '名前のないキャラクター')}</b></button><button type="button" class="mt" aria-label="${esc(c.character.name)}の道具">${ten()}</button></div>`).join('')}</div>` : '<p class="nashi">まだキャラクターが居ない</p>'}</div>`;
    C[1].querySelector('.naka').scrollTop = y;
    const u = cards.find((c) => c.iconUrl)?.iconUrl, i = MA[1].querySelector('img') ?? MA[1].insertBefore(new Image(), MA[1].lastChild); i.alt = ''; i.hidden = !u; if (u && i.src !== u) i.src = u;
  }
  C[1].onclick = (e) => {
    const t = e.target.closest('button'), lib = A.lib; if (!t || !J.saki) return;
    if (kind === 'sub') { if (t.dataset.a === 'kakidasu') { naru('hin'); return A.kp?.exportAll(); } if (t.dataset.code) { naru('hiraku'); A.kp?.open(t.dataset.code); } return; }
    if (hokaKa()) { if (t.dataset.h) { naru('hiraku'); hoka.miseru(hokaL[+t.dataset.h]); } return; }
    if (t.dataset.a === 'hoka' || t.dataset.a === 'tsure') { naru('hiraku'); return hokaNi(t.dataset.a); }
    if (!lib) return;
    if (t.dataset.tab) { kind = t.dataset.tab; naru('hin'); return hitoKaku(); }
    if (t.dataset.a === 'tsukuru') { naru('hiraku'); return lib.createNew(); }
    if (t.dataset.a === 'yomu') { naru('hin'); return lib.pasteOpen.set(true); }
    const d = t.closest('.hy'), c = d && lib.allCards().get(d.dataset.id)?.character; if (!c) return;
    if (t.dataset.m) { ne.querySelectorAll('.mm').forEach((x) => x.remove()); if (t.dataset.m === 'fuyasu') return lib.duplicate(c.id); return kiku(`「${c.name}」を削除する`, '部屋に出してある写しは消えない。元には戻せない。', '削除する', true).then((y) => y && lib.library.remove(c.id)); }
    if (t.classList.contains('mt')) { const aru = d.querySelector('.mm'); ne.querySelectorAll('.mm').forEach((x) => x.remove()); if (!aru) { const m = document.createElement('div'); m.className = 'mm'; m.innerHTML = '<button type="button" data-m="fuyasu">複製する</button><button type="button" data-m="kesu">削除する</button>'; d.append(m); } return naru('hin'); }
    naru('hiraku'); lib.edit(c.id);
  };

  // ---- 銀の輪(ショップの店、塵芥の行き先)。i: 選んでいる物 ----
  const WA = { 2: { l: [], i: -1, da: 4.6, zu: 0 }, 3: { l: [], i: -1, da: 8.5, zu: 0 }, 4: { l: [], i: -1, da: 8.5, zu: 0 } }, KIN = 781;
  const kado = (w, i) => (i - (w.l.length - 1) / 2) * w.da + w.zu;
  function waKaku(k) {
    const w = WA[k]; C[k].innerHTML = w.l.map((m, i) => `<button type="button" class="g ${i === w.i ? 'on' : ''}" style="rotate:${kado(w, i)}deg" data-i="${i}" data-testid="hoshi-g"><span>${esc(m.na)}</span></button>`).join('');
  }
  const haiMiseru = (m) => {                                          // 店の中の絵。はっきりした物と、ぼかした物の2枚
    if (!m?.e || hai.dataset.e === m.e) return; hai.dataset.e = m.e;
    hai.querySelectorAll('img').forEach((g) => g.classList.toggle('on', g.dataset.e === m.e));
    if (!hai.querySelector('img.on')) { for (const [c, u] of [['', m.e], ['bo', m.b]]) if (u) { const g = new Image(); g.alt = ''; g.dataset.e = m.e; g.className = c; g.onload = () => g.classList.toggle('on', hai.dataset.e === m.e); g.src = u; hai.append(g); } }
  };
  function erabu(k, i, oto = true) {
    const w = WA[k]; if (!w.l[i]) return; const m = w.l[i];
    if (i !== w.i) { w.i = i; [...C[k].children].forEach((b, n) => b.classList.toggle('on', n === i)); if (oto) naru('wa'); }
    if (J.ima === k) { haiMiseru(m); mn.innerHTML = `<small>${esc(m.area ?? '')}</small>${esc(m.na)}`; }
  }
  const chika = (k, y, e) => { const h = e?.target.closest?.('.g>span')?.parentElement; if (h) return +h.dataset.i; let n = 0, d = 1e9; [...C[k].children].forEach((b, i) => { const r = b.firstChild.getBoundingClientRect(), q = Math.abs(r.y + r.height / 2 - y); if (q < d) { d = q; n = i; } }); return n; };
  for (const k of [2, 3, 4]) {
    C[k].onpointermove = (e) => J.saki && !J.nai && e.target.closest('.wa') && e.clientX < 620 * J.Z && erabu(k, chika(k, e.clientY, e));
    C[k].addEventListener('focusin', (e) => { const g = e.target.closest('.g'); if (g && J.saki && !J.nai) erabu(k, +g.dataset.i); });
    C[k].onclick = (e) => { if (!J.saki || J.nai) return; const g = e.target.closest('.g'), i = g && !e.detail ? +g.dataset.i : e.clientX < 620 * J.Z ? chika(k, e.clientY, e) : WA[k].i; if (WA[k].l[i]) { erabu(k, i, false); WA[k].l[i].iku(); } };
    C[k].addEventListener('wheel', (e) => { const w = WA[k], haba = Math.max(0, (w.l.length * w.da - 72) / 2); if (!haba || !J.saki || J.nai) return; w.zu = Math.max(-haba, Math.min(haba, w.zu - e.deltaY * .03)); [...C[k].children].forEach((b, i) => { b.style.rotate = kado(w, i) + 'deg'; }); erabu(k, chika(k, e.clientY)); }, { passive: true });
  }
  WA[3].l = [{ na: '塵芥の店内', e: SO('o-jinkai.jpg'), b: SO('b-jinkai.webp'), iku: () => tsuguni(() => home.session.enterHallScreen('hall')) }];
  WA[4].l = [...AITE.map((f) => ({ na: f.name, area: f.kind === 'kunren' ? '' : `抽出戦闘${f.futatsuna ? ` 『${f.futatsuna}』` : ''}`, e: f.kind === 'kunren' ? SO('o-kunren.webp') : SO('o-juris.webp'), iku: () => tsuguni(() => { try { sessionStorage.setItem('nepheria.chuushutsu.tab', '1'); } catch { /* 戻った時に開く所が変わるだけ */ } location.href = new URL('../../solo.html', import.meta.url).href + '#aite=' + f.id; }) }))];
  for (const k of [3, 4]) { waKaku(k); erabu(k, 0, false); }
  const logo = $('logo'), dai2 = rogo(logo, SO);
  MA[2].firstChild.style.backgroundImage = `url("${SO('o-diapason.webp')}")`; MA[3].firstChild.style.backgroundImage = `url("${SO('o-counter.jpg')}")`; MA[4].firstChild.style.backgroundImage = `url("${SO('o-roka.webp')}")`;

  // ---- ショップ。中身は mise.js ----
  const mise = miseHiraku(A, { esc, sh, naru, SO, shirase, tenaoshi: (l) => { const w = WA[2], na = w.l[w.i]?.na; w.l = l.map((m) => ({ ...m, iku: () => miseHairu(m.id) })); w.da = Math.max(3.9, Math.min(4.6, 70 / Math.max(1, l.length))); w.i = w.l.findIndex((m) => m.na === na); if (w.i < 0) w.i = Math.floor(w.l.length / 2); waKaku(2); erabu(2, w.i, false); }, deru: () => miseDeru() });
  function miseHairu(id, oto = true) { J.nai = 1; ne.classList.add('nai'); if (oto) naru('mise'); mise.hairu(id); const m = WA[2].l.findIndex((x) => x.id === id); if (m >= 0) erabu(2, m, false); }
  function miseDeru() { J.nai = 0; ne.classList.remove('nai'); naru('deru'); C[2].children[WA[2].i]?.focus({ preventScroll: true }); }
  mise.hairu2 = miseHairu; $('zen').onclick = () => { J.nai = 1; ne.classList.add('nai'); naru('hin'); mise.zenbu(); };

  // ---- 行き先を選ぶ・開く・戻る ----
  const awase = (i) => { if (J.saki || i < 0) return; if (J.ima !== i) naru('wa'); J.ima = i; if (WA[i]) erabu(i, Math.max(0, WA[i].i), false); };
  function hiraku(i, oto = true) {
    if (i === 3) { J.ima = 3; return WA[3].l[0].iku(); }                // 塵芥は、行き先が1つなので、そのまま入る
    J.ima = i; J.saki = 1; if (oto) naru('hiraku'); if (WA[i]) erabu(i, Math.max(0, WA[i].i), false);
    if (i === 2) mise.hajimeru(); ne.dataset.ima = i; C[i].inert = false;
    try { sessionStorage.setItem('nepheria.hoshi.ima', i); } catch { /* 次に開いた時に最初から出るだけ */ }
  }
  function modoru() { if (J.nai) return miseDeru(); if (!J.saki) return; if (hoka.ima()) return hoka.toji(); if (hokaKa()) { kind = 'all'; mita.hito = null; C[1].innerHTML = ''; naru('modoru'); return; } if (kind === 'sub') { kind = 'all'; A.lib = null; mita.hito = null; home.tab.set('library'); } J.saki = 0; naru('modoru'); try { sessionStorage.removeItem('nepheria.hoshi.ima'); sessionStorage.removeItem('nepheria.chuushutsu.tab'); } catch { /* 同じ */ } B[J.ima].focus({ preventScroll: true }); }
  B.forEach((b, i) => { b.onpointerenter = () => awase(i); b.onfocus = () => awase(i); b.onclick = () => hiraku(i); });
  $('wa').onclick = $('mo').onclick = modoru;
  let machi = 0, todoita = 0; try { new PerformanceObserver(() => { todoita = Date.now(); }).observe({ type: 'resource' }); } catch { /* 待つ長さが短くなるだけ */ }   // machi: 編集の画面を待ち始めた時、todoita: 最後にファイルが届いた時
  const uwa = () => !!A.kp?.openCode() || home.creating() || home.scenarioOpen() || home.diagOpen() || !!A.badge?.open() || !!A.lib?.editingId() || !!A.lib?.pasteOpen() || [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].some((x) => x.checkVisibility({ visibilityProperty: true }));
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || uwa()) return;
    if (!fumi.hidden) return fumiTojiru(); if (!hako.hidden) return hakoTojiru(); if (ne.querySelector('.mm')) return ne.querySelectorAll('.mm').forEach((x) => x.remove()); if (J.nai && mise.esc()) return; modoru();
  });
  addEventListener('pointerdown', (e) => { youi(); if (!e.target.closest?.('.mm,.mt')) ne.querySelectorAll('.mm').forEach((x) => x.remove()); if (!hako.hidden && !e.target.closest?.('#hs-ha')) hakoTojiru(); }, true);
  addEventListener('keydown', youi, { once: true });

  // ---- 歯車 ----
  const hb = ne.querySelector('.hb'), hako = ne.querySelector('.hako'), hakoTojiru = () => { hako.hidden = true; hb.setAttribute('aria-expanded', 'false'); };
  hb.onclick = () => {
    if (!hako.hidden) return hakoTojiru(); naru('hin'); const op = home.world.isOperator(), n = op ? osuKazu() : 0;
    hako.innerHTML = [['badge', 'アカウント'], ['oto', `曲 <input type="range" name="kyoku" min="0" max="1" step=".05" value="${kyokuNo()}" aria-label="曲の大きさ">`], ['oto', `効果音 <input type="range" name="oto" min="0" max="1" step=".05" value="${okisa()}" aria-label="効果音の大きさ">`], '', ['yomu', '部屋を読み込む'], home.canFolderBackup && ['nepheria-home-backup', '全部の部屋を控える'], home.move.supported && ['nepheria-home-move-create', '引っ越しの荷物を作る'], home.move.supported && ['nepheria-home-move-open', '引っ越しの荷物を開ける'], ['shindan', '接続を診断する'], ['fx', '演出ギャラリー'], op && '', op && ['submitted', `提出されたキャラシ${n ? `<i>${n}</i>` : ''}`], op && home.labEntryShown() && ['lab', '実験室']]
      .filter((x) => x === '' || x).map((x) => x === '' ? '<hr>' : x[0] === 'oto' ? `<label>${x[1]}</label>` : `<button type="button" data-h="${x[0]}">${x[1]}</button>`).join('');
    hako.hidden = false; hb.setAttribute('aria-expanded', 'true');
  };
  const osuKazu = () => { const t = document.querySelector('nepheria-home [data-testid="nepheria-home-submitted-badge"]')?.textContent.trim(); return +t || 0; };
  hako.oninput = (e) => { (e.target.name === 'kyoku' ? kyokuNi : okisaNi)(+e.target.value); }; hako.onchange = (e) => e.target.name === 'oto' && naru('hin');
  const tojiru = () => { if (A.lib?.editingId()) A.lib.closeEditor(); if (A.kp?.openCode()) A.kp.closeEditor(); machi = 0; }; $('yomi').querySelector('button').onclick = () => { tojiru(); naru('modoru'); };
  hako.onclick = (e) => {
    const k = e.target.closest('[data-h]')?.dataset.h; if (!k) return; hakoTojiru();
    if (k === 'badge') A.badge?.openSettings(); else if (k === 'yomu') osu('nepheria-home-import'); else if (k === 'shindan') home.diagOpen.set(true); else if (k === 'fx') home.enterFx(); else if (k === 'lab') home.enterLab(); else if (k === 'submitted') teishutsu(); else osu(k);
  };
  const modoruB = document.createElement('button'); modoruB.type = 'button'; modoruB.id = 'hoshi-modoru'; modoruB.textContent = 'ホームへ戻る'; modoruB.onclick = () => { H.classList.remove('moto'); home.tab.set(J.ima === 1 ? 'library' : 'mine'); }; document.body.append(modoruB);

  // ---- アプリの値が変わったら書き直す。同じ値の時は何もしない ----
  const mita = {}; const kawatta = (k, ...v) => { const m = mita[k]; mita[k] = v; return !m || v.some((x, i) => x !== m[i]); };
  const tsugi = () => {
    kyoku(document.body.dataset.nepheriaHome && !ne.classList.contains('iku') && !ne.matches('.shin,.naoru') ? 'home' : null);
    try {
      if (kawatta('heya', home.rooms(), home.joined())) heyaKaku();
      if (J.ima === 1 && kind !== 'sub' && !hen && !A.lib && home.tab() !== 'library') home.tab.set('library');
      if (kind === 'sub' && A.kp) { if (kawatta('sub', A.kp.kp.subs(), A.kp.exporting())) subKaku(); if (kawatta('subK', A.kp.message()) && A.kp.message()) shirase(A.kp.message()); }
      if (A.lib && !hokaKa() && kawatta('hito', A.lib.allCards(), A.lib.kpUi())) hitoKaku();
      if (A.lib && !A.lib.editingId() && kawatta('kotoba', A.lib.message()) && A.lib.message()) shirase(A.lib.message());
      if (J.ima === 2 || J.saki === 0) mise.miru(); if (J.ima === 2 && !WA[2].l.length) { const x = A.shop?.gate() ? '店につながらない' : ''; if (mn.textContent !== x) mn.textContent = x; }
      const i = hb.querySelector('i'), n = home.world.isOperator() ? osuKazu() : 0; i.hidden = !n; if (n) i.textContent = n;
      // 編集の画面が本当に出てから、後ろを隠す。部品を読めずに出ない時は、閉じて知らせる
      const hira = !!A.lib?.editingId() || !!A.kp?.openCode(), hr = hira && document.querySelector('[data-testid=nepheria-library-editor]'), deta = !!hr; if (hr) kyara(hr); ne.classList.toggle('uwa', deta); ne.classList.toggle('yomi', hira && (!deta || !hr.classList.contains('hen')));
      if (!hira || deta) machi = 0; else if (!machi) machi = Date.now(); else if (Date.now() - Math.max(machi, todoita) > 12000 || Date.now() - machi > 60000) { tojiru(); shirase('キャラシを読み込めなかった。ページを開き直す'); }
    } catch (e) { console.warn('[星のホーム]', e); }
  };
  // 編集の画面は、出たその場で(描かれる前に)新しい形にする。見回りを待つと、前の形が一瞬見える
  new MutationObserver(() => { if (!A.lib?.editingId() && !A.kp?.openCode()) return; const r = document.querySelector('[data-testid=nepheria-library-editor]:not(.hen)'); if (r) { kyara(r); if (r.classList.contains('hen')) tsugi(); } }).observe(document.body, { childList: true, subtree: true });
  await heyaKaku(); tsugi(); setInterval(tsugi, 150); setTimeout(() => { if (!A.lib && kind !== 'sub' && home.tab() !== 'library' && !H.classList.contains('moto')) home.tab.set('library'); }, 1200);

  // ---- 動き ----
  let kaku = K(0), p = 0, nv = 0, S3 = null; const on = B.map(() => 0), us = C.map(() => 0), yo = (a, b, d, v) => { const x = a + (b - a) * (1 - Math.exp(-d * v)); return Math.abs(b - x) < .001 ? b : x; };
  const step = (d) => {
    const { ima, saki, W, VH } = J, U = VH / 8; p = saki > p ? Math.min(1, p + d / .22) : saki < p ? Math.max(0, p - d / .22) : p; const q = p * p * (3 - 2 * p), cx = X0 - (NAGA + 32) * q; kaku = yo(kaku, K(ima), d, 26); nv = yo(nv, J.nai, d, 18);
    B.forEach((b, i) => { on[i] = yo(on[i], ima === i ? 1 : 0, d, 28); b.style.transform = `translateX(${cx}px) rotate(${K(i)}deg)`; SP[i].style.transform = `scale(${1 + on[i] * .5})`; b.style.opacity = (.72 + on[i] * .28) * (1 - Math.min(1, q * 1.8)); b.style.visibility = q > .95 ? 'hidden' : ''; });
    C.forEach((c, i) => { us[i] = yo(us[i], saki && i === ima ? 1 : 0, d, saki ? 16 : 22); c.style.opacity = i > 1 && J.nai ? 0 : us[i]; c.style.visibility = us[i] < .01 ? 'hidden' : ''; c.style.transform = `translateX(${148 + NAGA * (1 - q)}px)`; const a = saki === 1 && i === ima && !J.nai; c.classList.toggle('ake', a); c.inert = !a; });
    MA.forEach((m, i) => { m.style.opacity = i === ima ? 1 : 0; }); $('ma').style.transform = `translateX(${cx - X0}px)`; $('k1').style.opacity = 1 - q; logo.style.opacity = Math.max(0, 1 - q * 1.8); logo.style.visibility = q > .6 ? 'hidden' : '';
    if (!saki && !J.lo && ne.dataset.dekita) { J.lo = 1; dai2.dasu(J.lo2); J.lo2 = 1; } else if (q > .6 && J.lo) { J.lo = 0; dai2.yameru(); }

    const wa = ima > 1, uw = wa ? us[ima] : 0, gx = -386 + (1 - q) * NAGA - nv * 520; $('k2').style.setProperty('--ks', wa ? '396px' : '70px'); $('k2').style.opacity = q * .9;
    hai.style.opacity = uw; hai.style.webkitMaskImage = nv > .985 ? 'none' : `radial-gradient(circle ${KIN}px at ${gx}px 50%,#0000 779px,#000 781px)`;
    ne.classList.toggle('hi', saki === 1); ne.classList.toggle('mise2', wa && saki === 1 && q > .6); $('wa').style.display = saki && !J.nai ? 'block' : 'none'; $('zen').style.display = saki && !J.nai && ima === 2 && WA[2].l.length ? 'flex' : 'none'; $('mo').style.display = saki && !J.nai ? 'flex' : 'none';
    if (!S3) return; const { ki, kin, gin, hari, ha2, GM } = S3, k = 112.5 / U; ki.position.set((cx - W / 2) / U, 0, S3.z); kin.scale.setScalar(820 / U / 3.1); hari.scale.setScalar(k); hari.position.set(-q * 150 / U, 0, .09 * 820 / U / 3.1); hari.rotation.z = -kaku * Math.PI / 180; kin.children[0].rotation.y = 3.62 - kaku * Math.PI / 180 * .5 - q * .5;
    gin.visible = ha2.visible = uw > .02 && nv < .98; gin.scale.setScalar(KIN / U / 2.55); gin.position.x = ha2.position.x = (gx - W / 2) / U; ha2.scale.setScalar(k); for (const m of GM) m.opacity = Math.min(1, uw); if (wa) ha2.rotation.z = -kado(WA[ima], Math.max(0, WA[ima].i)) * Math.PI / 180;
  };
  // 前に開いていた所から始める
  try { const v = sessionStorage.getItem('nepheria.chuushutsu.tab') ? 4 : sessionStorage.getItem('nepheria.hoshi.ima'); if (v !== null && +v >= 0 && +v < 5 && +v !== 3) { hiraku(+v, false); p = .999; } } catch { /* 最初から出るだけ */ }
  step(.001); ne.classList.add('deta'); H.classList.add('maku2');
  try {
    await document.fonts.load('84px HoshiD', '天枢璇璣権玉衡開陽揺光').catch(() => {});
    const { haikei } = await import('./haikei.js'), h = await haikei($('sora'), { menu: step, nagare: () => !J.saki, shin: (v) => { ne.classList.toggle('shin', v === 1); ne.classList.toggle('naoru', v === 2); if (!v) { ne.classList.add('shin2'); setTimeout(() => ne.classList.remove('shin2'), 2e3); } damaru(v === 1 || v === 2); if (v === 1) { kyoku(null); dai2.hodoku(); } else if (v === 2 && !J.saki) dai2.hyoi(); }, yasumu: () => H.classList.contains('moto') || (J.nai && nv > .985) || !!A.lib?.editingId() }), { T, ki } = h, U0 = 112.5;
    h.s.environmentIntensity = 1.5; const [kin, gin] = ki.children; kin.traverse((x) => x.material?.color?.set('#cfae78')); gin.traverse((x) => x.material?.color?.set('#c9cdd1')); for (const o of [kin, gin]) o.rotation.set(Math.PI / 2, 0, 0); h.s.add(gin); gin.position.set(0, 0, -8.2 - .07 * KIN / U0 / 2.55);
    const hariOf = (a, b, f, dp, bs, bt, col, ro) => { const s = new T.Shape(); s.moveTo(a / U0, -f); s.lineTo(b / U0, -.002); s.lineTo(b / U0, .002); s.lineTo(a / U0, f); s.closePath(); return new T.Mesh(new T.ExtrudeGeometry(s, { depth: dp, bevelSize: bs, bevelThickness: bt, bevelSegments: 4 }), h.mk(col, { roughness: ro })); };
    const hari = new T.Group(), a = hariOf(816, 706, .075, .05, .008, .03, '#dfe3e6', .22); a.position.z = .03; hari.add(a); ki.add(hari);
    const ha2 = new T.Group(); ha2.add(hariOf(778, 690, .05, .04, .006, .02, '#d2a85e', .25)); ha2.position.z = -8.17; h.s.add(ha2); const GM = []; for (const g of [gin, ha2]) g.traverse((x) => { if (x.material) { x.material.transparent = true; GM.push(x.material); } });
    S3 = { ki, kin, gin, hari, ha2, GM, z: -8.2 - .09 * 820 / U0 / 3.1 }; ne.classList.add('sora'); A.susumu = h.susumu; A.okose = h.okose; A.junbiShin = h.junbiShin;
  } catch (e) {                                                       // 3Dが使えないPC。輪の代わりに、線だけを描く
    console.warn('[星のホーム] 3Dの背景なし', e); ne.classList.add('hira'); let t0 = performance.now(); const f = (n) => { step(Math.min(.1, (n - t0) / 1000)); t0 = n; requestAnimationFrame(f); }; requestAnimationFrame(f);
  }
  A.J = J; A.dai = dai2; A.te = { hiraku, modoru, awase, miseHairu }; ne.dataset.dekita = '1'; if (okisa()) youi();
  // 1回だけ出す知らせは、最初の画面で、題のロゴが出終わってから出す
  A.tayori = (l) => tayori({ oki: $('dai'), unei: () => home.world.isOperator(), yoi: () => !J.saki && logo.dataset.ima === 'owari' && !!document.body.dataset.nepheriaHome && !ne.matches('.iku,.shin,.naoru,.uwa,.yomi') && !H.classList.contains('moto') && fumi.hidden && !uwa(), ...(l ? { l } : {}) }); A.tayori();
}
