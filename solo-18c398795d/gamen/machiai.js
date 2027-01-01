// 待合。招待した人がそろうのを待つ画面。編成と同じ嵐の港に、来た人が立っていく。対戦の頁(seki/pl-boot.js と kyaku-boot.js)が、アプリの上に重ねて出す
//   const m = await machiai({ foe, level, link, seki, onYameru });
//     foe      … aite.js の1件。level … 難しさの1件か、その id
//     link     … 部屋を立てた人だけが持つ、招待のリンク。用意ができるまでは null。招かれた人は undefined(釦を出さない)
//     seki     … 立つ人の並び [{ v: 'ji' | 'hito' | 荷物の味方の鍵 | 'pc:<札のid>', name, e, kao, matsu }]。先頭が自分。matsu は、まだ来ていない招待の席
//     onYameru … 戻る矢印を押した時
//   m.seki(並び) … 人が来た・抜けた時に、今の並びを渡す(人数が変わってもよい)    m.link(リンク) … リンクの用意ができた時    m.shiraseru(文) … 1行の知らせ。空なら、いつもの文に戻る
//   await m.hajimaru() … 雷が落ち、両側からぶつかる1枚が残る。盤の用意ができたら gamen.js の loading(false) が割って開く    m.kesu() … 片付ける
import { loading, maku, makuOku } from './gamen.js';
import { taisenNa } from './tachie.js';
import { Butai, ease } from '../ba/butai.js';
import { Heimen } from '../ba/heimen.js';
import { SHIZUKA, matsu, ugokasu, susumeru } from '../ba/ugoki.js';
import { hito } from '../ba/hito.js';
import { taiji } from '../ba/junbi.js';
import { MADA, MINATO, basho, tatsuBa, okuHito, tatsu, rakurai, kageNi } from '../ba/tachi.js';
import { $, tag, esc, waku, susumu, modoru, yajirushi, u, naji, tsumeru } from '../ba/sen.js';

const SEKI = 4, ROOM = new URLSearchParams(location.hash.slice(1)).get('join') ?? '', toki = (ms) => new Promise((ok) => setTimeout(ok, ms)), app = () => $('app-root');
/** 後ろの盤が、この画面での操作を拾わないようにする */
const TOMERU = ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'click', 'dblclick', 'wheel', 'contextmenu', 'touchstart', 'touchmove', 'touchend'];
const kazari = async () => { const href = new URL('../ba/ba.css', import.meta.url).href; let l = [...document.querySelectorAll('link')].find((x) => x.href === href); if (l?.sheet) return; if (!l) { l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href }); document.head.append(l); } await new Promise((ok) => { l.addEventListener('load', ok); l.addEventListener('error', ok); }); };
/** 字を写しの置き場へ。許されていない端末では、前からあるやり方で写す */
async function utsusu(t, oya) {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* 下のやり方で */ }
  const x = Object.assign(document.createElement('textarea'), { value: t, readOnly: true }); x.style.cssText = 'position:fixed;left:0;top:0;opacity:0'; oya.append(x); x.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* 写せない */ } x.remove(); return ok;
}

class Machiai {
  async hiraku(v) {
    this.v = v = { ...v, level: v.level?.id ?? v.level }; this.tsuyoi = (v.foe?.levels?.find((x) => x.id === v.level)?.hp ?? 1) > 1; this.ninzuu = 1; this.F = tatsuBa(SEKI); this.ima = [];
    const r = this.root = tag('<div class="ba machiai" data-g="hensei" tabindex="-1"><canvas></canvas><div class="yami"></div><canvas></canvas><main></main><div class="maku"></div></div>'), [oku, mae] = r.querySelectorAll('canvas'); r.classList.toggle('is-kounan', this.tsuyoi); r.style.setProperty('--u', u() + 'px');
    TOMERU.forEach((e) => r.addEventListener(e, (x) => x.stopPropagation(), { passive: true })); await Promise.race([kazari(), toki(3000)]); document.body.append(r); const a = app(); if (a) a.inert = true;
    try { this.b = await Butai.make(oku, { mae }); } catch (e) { console.warn('[抽出戦闘] WebGL の場面を使えないので、平らな絵で出す', e); const [x, y] = [oku, mae].map((c) => { const n = c.cloneNode(); c.replaceWith(n); return n; }); this.b = new Heimen(x, y); this.b.mae = y; }
    const b = this.b; let koma = 0, wa = 0, mae1 = 0; Object.assign(b, structuredClone(MINATO), { hard: +this.tsuyoi, kurasa: 1 });
    b.maiban = (now) => { if (mae1 && b.scale > .3) { wa += Math.min(200, now - mae1); if (++koma === 45) { if (wa / koma > 26) { b.scale *= .7; b.size(); } koma = wa = 0; } } mae1 = now; susumeru(now); okuHito(b, this.F); };   // 遅い端末では、奥の場面だけを粗くする
    this.kaku(); await Promise.race([Promise.all([document.fonts.load('700 20px Yomu'), document.fonts.load('20px Fude')]), toki(2500)]).catch(() => {}); if (this.owari) return; b.start(60); tsumeru(r);
    addEventListener('resize', this.haba = () => { r.style.setProperty('--u', u() + 'px'); this.kaku(); this.F.forEach((f, i) => Object.assign(f, basho(i, this.ninzuu))); });
    const l = document.getElementById('solo-loading'); if (l && !l.classList.contains('solo-maku')) l.remove(); if (SHIZUKA) b.kurasa = 0; else b.to({ kurasa: 0 }, 520); this.seki(v.seki); if (document.activeElement === document.body) r.focus({ preventScroll: true });
  }
  /** 釦と字。人の名前は seki() が書く */
  kaku() {
    const { v, root } = this, main = $('main', root), shi = v.link !== undefined;
    main.replaceChildren(tag('<div class="kabe"></div>'), tag(`<div class="ue">${modoru(shi ? '編成に戻る' : 'ホームに戻る')}<h1>${esc(taisenNa(v.foe, v.level))}</h1></div>`), tag('<div class="tachi"></div>'), tag('<div class="hidarishita"><p class="machi" role="status"></p></div>'), ...(shi ? [tag(`<div class="migishita">${susumu('招待リンクをコピー')}</div>`)] : []));
    $('.modoru', main).onclick = () => v.onYameru?.(); const k = $('.susumu', main); if (k) { k.disabled = !v.link; k.onclick = () => this.copy(k); } this.bun(); this.fuda(); waku(main); yajirushi(root, () => main);
  }
  /** 左下の1行。知らせがあれば知らせ、無ければ、何を待っているか */
  bun() { const p = $('.machi', this.root), t = this.shirase || (this.v.link === null ? '部屋を用意しています' : '全員がそろうと始まります'); if (p && p.textContent !== t) p.textContent = t; }
  async copy(k) {
    const { v } = this, ji = $('.ji', k); if (!v.link) return;
    if (await utsusu(v.link, this.root)) { ji.textContent = 'コピーしました'; clearTimeout(this.modosu); this.modosu = setTimeout(() => { ji.textContent = '招待リンクをコピー'; }, 2200); return; }
    const p = $('.hidarishita', this.root); if ($('input', p)) return $('input', p).select(); const i = tag('<input class="link" readonly aria-label="招待のリンク">'); i.value = v.link; p.replaceChildren(i); i.focus(); i.select();   // 写せない端末では、選んで写せる欄を出す
  }
  /** 名前の枠。まだ来ていない席は「参加待ち」 */
  fuda() {
    const t = $('.tachi', this.root); if (!t) return;
    t.replaceChildren(...this.ima.map((x, i) => { const e = tag(`<div class="hito${x.matsu ? ' is-mada' : ''}"><span class="waku waku-na" data-f="1.8" data-o="8"><span class="na">${naji(x.matsu ? '参加待ち' : x.name)}</span></span></div>`); e.style.setProperty('--x', basho(i, this.ninzuu).px * innerWidth + 'px'); return e; })); waku(t); tsumeru(t);
  }
  eOf(x) { return x.matsu ? hito('hito', null, '招待') : hito(`ma:${x.v}:${x.name}:${x.e ?? ''}`, x.e, x.name, x.kao); }
  seki(l) {
    if (this.owari || this.hajimatta || !l.length) return; l = l.slice(0, SEKI); const kagi = (x) => (x ? [x.v, x.name, x.e ?? '', !!x.matsu].join('|') : ''), mae = this.ima, kawatta = l.length !== this.ninzuu; this.ima = l; this.ninzuu = l.length; this.fuda();
    this.F.forEach((f, i) => {
      const x = l[i], m = mae[i], to = basho(i, this.ninzuu); if (kagi(x) === kagi(m)) return void (x && kawatta && ugokasu(f, to, 420)); clearTimeout(f.ato);   // もう立っている人は、人数に合わせて歩く
      if (!x) { f.ban = (f.ban ?? 0) + 1; return ugokasu(f, { dx: .03, alpha: 0, dark: 1 }, 180, ease.in); }
      const go = () => { Object.assign(f, basho(i, this.ninzuu)); tatsu(f, this.eOf(x), { ato: mae.length ? 0 : 60 + 90 * i, dark: x.matsu ? MADA : 0 }); if (m?.matsu && !x.matsu && !SHIZUKA) this.b.hikaru((f.px - .5) * 2, 5, 1.5); };   // 人が来た時は、後ろの雲が光る
      if (x.v === 'hito' && !x.matsu && !x.e) f.ato = setTimeout(go, 1500); else go();   // 絵は少し遅れて届く。待っても来なければ、名前で立つ
    });
  }
  link(t) { this.v.link = t; const k = $('.susumu', this.root); if (k) k.disabled = !t; this.bun(); }
  shiraseru(t) { this.shirase = t ?? ''; this.bun(); }
  /** 始まる。立っている人が影になり、白で埋まる間に、自分たちと相手の1枚を描く */
  async hajimaru() {
    if (this.hajimatta || this.owari) return; this.hajimatta = true; const { b, v, F, root } = this, main = $('main', root); main.inert = true; main.classList.add('is-matsu'); F.forEach((f) => clearTimeout(f.ato));
    try {
      const [ji, ...hoka] = await Promise.all(this.ima.filter((x) => !x.matsu).map((x) => this.eOf(x))); await rakurai(b, kageNi(F), $('.maku', root)); b.maiban = null;
      makuOku(ROOM, await taiji(b, { jibun: ji, mikata: hoka, foe: v.foe, kounan: this.tsuyoi }), '対戦の準備をしています'); if (!maku(ROOM, !SHIZUKA)) loading(true); else if (!SHIZUKA) await matsu(640);
    } catch (e) { console.error('抽出戦闘: 始まる瞬間の絵を描けない', e); loading(true); }
    this.kesu();
  }
  kesu() { if (this.owari) return; this.owari = true; clearTimeout(this.modosu); this.F.forEach((f) => clearTimeout(f.ato)); if (this.b) { this.b.maiban = null; this.b.stop?.(); } if (this.haba) removeEventListener('resize', this.haba); this.root.remove(); const a = app(); if (a) a.inert = false; }
}
export async function machiai(v) {
  const m = new Machiai(); await m.hiraku(v);
  return { seki: (l) => m.seki(l), link: (t) => m.link(t), shiraseru: (t) => m.shiraseru(t), hajimaru: () => m.hajimaru(), kesu: () => m.kesu() };
}
