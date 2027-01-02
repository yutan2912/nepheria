// 店の中。アプリのショップの部品を、画面を出さずに動かして、その値と働きだけを使う。買う・売る・かごの決まりは、全部アプリの物
import { load } from '../seki/mitsukeru.js';
const HAI = [['旗艦店', 'flagship'], ['修理店', 'repair'], ['質屋', 'pawn'], ['結晶屋', 'crystal'], ['フュメ', 'lafumee'], ['売店', 'jinkai'], ['ディアパゾン', 'diapason'], ['カルミール', 'vordan'], ['技能点', 'skill'], ['アルボタンテ', 'arbotante'], ['仲買人', 'brokerage'], ['流質', 'pawn4'], ['試金', 'assay'], ['鋳造', 'mint'], ['買取', 'sell']];
const LUP = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.8"/><path d="M15.6 15.6L21.5 21.5"/></svg>';
export function hiraku(A, { esc, sh, naru, SO, shirase, tenaoshi, deru }) {
  let shop = null, sell = null, yonda = 0, mode = 'hin', eranda = '', uTab = 'sell', pcAki = false, wakara = false, shu = '', kotoba = '', mae = [], mieru = '';
  const world = A.home.world, M = {};
  const na = (n) => String(n ?? '').replace(/^スクロール:/, '');
  const gyou = (t) => String(t ?? '').split('\n').filter((x) => x.trim()).map((x) => `<p>${esc(x)}</p>`).join('');
  async function hajimeru() {
    if (yonda) return; yonda = 1;
    try {
      const m = await load('shop'), tsukuru = (C) => A.run(A.inj, () => C.ɵfac());
      shop = tsukuru(m.ShopWindowComponent); sell = tsukuru(m.HoshiSell);
      // 店の切り替えは、住所(#/shop/…)を変えずに行う。変えると、アプリが読み込み直しになる
      shop.openStore = (id) => shop.hash.set('#/shop/' + encodeURIComponent(id)); shop.backToList = () => shop.hash.set('#/shop');
      sell.name = () => shop.selling()?.name ?? ''; sell.boardId = () => shop.selling()?.sell.boardId ?? ''; sell.rule = () => shop.selling()?.sell.rule ?? { percent: 0, base: {} }; sell.keyword = () => (shop.selling() ? shop.keyword() : '');
      shop.hall.start(A.home.destroyRef); A.shop = shop; A.sell = sell;
    } catch (e) { yonda = 0; console.warn('[星のショップ]', e); shirase('ショップを開けませんでした'); setTimeout(() => A.home.session.enterHallScreen('shop'), 900); }
  }
  const nagame = () => { const l = shop.stores().map((s) => { const e = HAI.find(([k]) => s.name.includes(k))?.[1] ?? 'brokerage'; return { id: s.id, na: s.name, area: [s.whereName, s.area].filter(Boolean).join(' '), e: SO(e === 'jinkai' ? 'o-jinkai.jpg' : `o-${e}.webp`), b: SO(`b-${e}.webp`) }; }); tenaoshi(l); };
  const row = () => shop.allRows().find((r) => r.key === eranda) ?? null;
  const store = () => shop.currentStore();
  const uru = () => !!shop.selling() && mode === 'hin';
  function erabuHin(k, oto = true) { eranda = k; const r = row(); if (r && !uru()) shop.select(r, false); if (oto) naru('hin'); }
  /** 全部の店の品。輪から直に開いた時は、戻ると輪へ戻る */
  function zenbu() { wakara = true; mode = 'sagasu'; kotoba = ''; shu = ''; pcAki = false; eranda = ''; kaku(true); }
  const SHU = [['', 'すべて'], ['ju', '呪文'], ['af', 'AF'], ['bu', '武器'], ['ko', '刻印'], ['ta', 'その他']], BUKI = /刀|剣|格闘|槍|斧|鞭|弓|銃|杖|槌|武具/;
  const shuOf = (r) => { const { cat = '', goods: g } = r.item; return g.kind === 'spell' || /^スクロール/.test(cat) ? 'ju' : /刻印/.test(cat) || /刻印/.test(g.name) ? 'ko' : /^アーティファクト/.test(cat) ? 'af' : BUKI.test(cat) ? 'bu' : 'ta'; };
  function hairu(id) { wakara = false; shop.openStore(id); mode = 'hin'; kotoba = ''; shop.keyword.set(''); pcAki = false; const s = shop.stores().find((x) => x.id === id); eranda = s?.rows[0]?.key ?? ''; mieru = id; kaku(true); }
  const kane = (n) => esc(shop.buyer.money(n));
  /** 売る物の説明は、アプリが小さい窓に出す時に作る物を、窓を出さずに受け取る */
  const uruSetsumei = new Map();
  function setsumei(r) {
    if (uruSetsumei.has(r.key)) return uruSetsumei.get(r.key);
    const st = window.setTimeout; let v = null;
    try { window.setTimeout = (f) => { f(); return 0; }; sell.showTip({ currentTarget: { isConnected: true, getBoundingClientRect: () => ({ left: 0, right: 0, top: 0, bottom: 0 }) } }, r); v = sell.tip()?.view ?? null; } catch { /* 説明が出ないだけ */ } finally { window.setTimeout = st; }
    sell.tip.set(null); uruSetsumei.set(r.key, v); return v;
  }
  const naka = (v, name, cat) => {
    const s1 = v?.stats?.length === 1 ? ` ${v.stats[0].label} ${v.stats[0].text}` : '', s = v?.stats?.length > 1 ? `<dl>${v.stats.map((x) => `<div><dt>${esc(x.label)}</dt><dd>${esc(x.text)}</dd></div>`).join('')}</dl>` : '';
    return `<h3 class="${na(name).length > 10 ? 'naga' : ''}">${esc(na(name))}</h3><div class="en">${esc([...new Set(v?.tags ?? [cat])].filter(Boolean).join(' ') + s1)}</div>${s}${(v?.sections ?? []).map((x) => (x.title && x.title !== '効果' ? `<p class="mi">${esc(x.title)}</p>` : '') + gyou(x.text)).join('')}${(v?.conds ?? []).map((x) => gyou(x.text)).join('')}${v?.flavor ? `<p class="fu">${esc(v.flavor).replace(/\n/g, '<br>')}</p>` : ''}`;
  };
  const kazu = (n, max, k) => max > 1 ? `<span class="kz"><button type="button" data-k="${k}-" aria-label="減らす" ${n <= (k === 'u' ? 0 : 1) ? 'disabled' : ''}>−</button><b>${n}</b><button type="button" data-k="${k}+" aria-label="増やす" ${n >= max ? 'disabled' : ''}>＋</button></span>` : '';
  function kattaBar() {
    const c = shop.confirm(); if (c) return `<div class="ka tashika"><strong>${c.kind === 'cart' ? kane(shop.cartTotal()) : kane(c.row.item.price * c.qty)}</strong><button type="button" class="me" data-a="yameru">やめる</button><button type="button" class="tsu me" data-a="hai" data-testid="hoshi-hai">買う</button><p>${c.reasons.map(esc).join('<br>')}</p></div>`;
    return '';
  }
  function hinKaku() {
    const r = row(); if (!r) return ''; const v = shop.detailView(r), i = r.item, why = shop.sellable(r) && shop.rctx().buyer ? shop.detailReason() : null, uranai = !shop.sellable(r), q = shop.qty(), b = shop.bought();
    const shita = shop.confirm()?.kind === 'one' ? kattaBar() : `<div class="ka"><strong>${uranai ? '' : esc(shop.priceText({ ...r, item: { ...i, price: i.price * q } })).replace(/ \/ .+$/, '<small>$&</small>')}</strong>${uranai ? '' : `${kazu(q, shop.maxQtyOf(r), 'q')}<button type="button" class="me" data-a="kago" data-testid="hoshi-kago">かごに入れる</button><button type="button" class="tsu me" data-a="kau" data-testid="hoshi-kau" ${why || shop.working() ? 'disabled' : ''}>${shop.working() ? '…' : '買う'}</button>`}${why ? `<p class="dame">${esc(why.full)}</p>` : uranai ? `<p>${esc(i.notForSale || shop.reasonText(r))}</p>` : b?.key === r.key ? `<p class="yoshi">${esc(b.text)}</p>` : ''}</div>`;
    const motsu = shop.buyer.character() && shop.owned(r) ? `<p class="mo">持っている数 ${shop.owned(r)}${i.stock !== null ? `　在庫 ${i.stock}` : ''}</p>` : i.stock !== null ? `<p class="mo">在庫 ${i.stock}</p>` : '';
    return `<div class="ku2" data-testid="hoshi-ku">${naka(v, i.goods.name, i.cat)}${motsu}${shita}</div>`;
  }
  const gyouHin = (r, o = '') => { const w = shop.sellable(r) ? shop.rctx().buyer && shop.reasonText(r) : 'x'; return `<button type="button" data-r="${esc(r.key)}" data-testid="hoshi-hin" class="${r.key === eranda ? 'on' : ''} ${w ? 'taka' : ''}"><span>${esc(na(r.item.goods.name))}${o}</span><span>${r.item.notForSale || !r.item.price ? '' : r.item.price.toLocaleString('ja-JP')}</span></button>`; };
  function misePane() {
    const s = store(); if (!s) return '<div class="li"><p>この店は、いま開いていない</p></div>';
    const g = []; for (const r of s.rows) { const k = r.boardId; (g.at(-1)?.[0] === k ? g.at(-1) : (g.push([k, r.boardTitle, []]), g.at(-1)))[2].push(r); }
    return `<div class="li">${g.map(([, t, l]) => (g.length > 1 ? `<h2>${esc(t)}</h2>` : '') + l.map((r) => gyouHin(r)).join('')).join('') || '<p>いま並んでいる品は無い</p>'}</div>${hinKaku()}`;
  }
  function uruPane() {
    if (!shop.buyer.character()) return '<div class="li"><p>売る人を、右上で選ぶ</p></div>';
    const n = sell.notes(), l = sell.shown(), r = l.find((x) => x.key === eranda) ?? l[0] ?? null, done = sell.done(), tabs = n.length ? `<div class="ut"><button type="button" data-u="sell" class="${uTab === 'sell' ? 'on' : ''}">持ち物</button><button type="button" data-u="back" class="${uTab === 'back' ? 'on' : ''}">売った物</button></div>` : '';
    if (r && eranda !== r.key) eranda = r.key;
    if (uTab === 'back' && n.length) return `<div class="li">${tabs}${n.map((x) => `<button type="button" data-n="${esc(x.id)}" class="${eranda === x.id ? 'on' : ''}"><span>${esc(sell.noteText(x))}</span><span>${x.gil.toLocaleString('ja-JP')}</span></button>`).join('')}</div>${(() => { const x = n.find((y) => y.id === eranda) ?? n[0], w = sell.backReason(x); return `<div class="ku2"><h3 class="naga">${esc(sell.noteText(x))}</h3><div class="en">${esc(sell.left(x))}</div><div class="ka"><strong>${kane(x.gil)}</strong><button type="button" class="tsu me" data-a="modosu" data-n2="${esc(x.id)}" ${w || sell.busy() ? 'disabled' : ''}>買い戻す</button>${w ? `<p class="dame">${esc(w)}</p>` : done ? `<p class="yoshi">${esc(done.text)}</p>` : ''}</div></div>`; })()}`;
    const kagi = r && sell.kept().has(r.key), c = r ? sell.count(r) : 0, goukei = sell.total(), kari = r && !goukei && !kagi;
    const list = l.map((x) => `<button type="button" data-r="${esc(x.key)}" data-testid="hoshi-uru-hin" class="${x === r ? 'on' : ''} ${sell.kept().has(x.key) ? 'taka' : ''}"><span>${sell.count(x) ? '<i class="ma">✓</i>' : ''}${esc(na(x.goods.name))}${x.owned > 1 ? `<small>${sell.count(x) ? sell.count(x) + '/' : ''}${x.owned}</small>` : ''}</span><span>${x.unit.toLocaleString('ja-JP')}</span></button>`).join(''), dame = sell.blockedRows();
    return `<div class="li">${tabs}${list || '<p>売れる持ち物が無い</p>'}${dame.length ? `<h2>売れない物</h2>${dame.map((x) => `<div class="gy"><span>${esc(na(x.goods.name))}</span><small>${esc(sell.blockText(x))}</small></div>`).join('')}` : ''}</div>
${r ? `<div class="ku2" data-testid="hoshi-ku">${naka(setsumei(r), r.goods.name, r.cat)}<div class="ka"><strong>${kane(kari ? r.unit : goukei || 0)}</strong>${kagi ? '' : kari ? '' : `${kazu(c, r.owned, 'u')}`}<button type="button" class="me" data-a="kagi">${kagi ? '売れるようにする' : '売らない物にする'}</button>${!kagi && !c ? `<button type="button" class="me" data-a="tasu" data-testid="hoshi-tasu">選ぶ</button>` : !kagi && r.owned === 1 && c ? '<button type="button" class="me" data-a="hazusu">外す</button>' : ''}<button type="button" class="tsu me" data-a="uru" data-testid="hoshi-uru" ${sell.busy() || kagi && !goukei ? 'disabled' : ''}>${sell.busy() ? '…' : sell.lines().length > 1 ? `${sell.lines().length}品を売る` : '売る'}</button>${done ? `<p class="yoshi">${esc(done.text)}</p>` : ''}</div></div>` : ''}`;
  }
  function kagoPane() {
    const l = shop.cartLines(), dame = shop.cartBlocked();
    return `<div class="li hiro">${l.map((x) => `<div class="gy" data-testid="hoshi-kago-gyou"><span>${esc(na(x.row?.item.goods.name ?? 'いまは売っていない品'))}${x.line.qty > 1 ? `<small>${x.line.qty}</small>` : ''}${x.why ? `<small class="dame">${esc(x.why.short)}</small>` : ''}</span><span>${x.row ? (x.row.item.price * x.line.qty).toLocaleString('ja-JP') : ''}</span><button type="button" class="me" data-x="${esc(x.line.key)}">外す</button></div>`).join('') || '<p>かごは空</p>'}</div>
<div class="ku2">${shop.confirm()?.kind === 'cart' ? kattaBar() : l.length ? `<h3 class="naga">${l.length}品</h3><div class="ka"><strong>${kane(shop.cartTotal())}</strong><button type="button" class="me" data-a="kara">空にする</button><button type="button" class="tsu me" data-a="zenbu" data-testid="hoshi-zenbu" ${dame || shop.working() ? 'disabled' : ''}>${shop.working() ? '…' : 'まとめて買う'}</button>${dame ? `<p class="dame">${esc(dame)}</p>` : ''}</div>` : ''}${shop.history().slice(0, 4).map((x) => `<p class="mo">${esc(x)}</p>`).join('')}</div>`;
  }
  function sagasuPane() {
    const nara = (t) => String(t ?? '').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96)), q = nara(kotoba).trim(), own = new Map(); for (const s of shop.stores()) for (const r of s.rows) own.set(r.key, s);
    const byKey = new Map(shop.allRows().map((r) => [r.key, r])), l = [...own.keys()].map((k) => byKey.get(k)).filter((r) => r && (!shu || shuOf(r) === shu) && (!q || nara([r.item.goods.name, r.item.alias, r.item.cat, r.item.slot, r.item.note].join(' ')).includes(q)));
    if (l.length && !l.some((r) => r.key === eranda)) { eranda = l[0].key; shop.select(l[0], false); }
    let mise = null; return `<div class="ut su6">${SHU.map(([k, n]) => `<button type="button" data-s="${k}" data-testid="hoshi-shu" class="${k === shu ? 'on' : ''}">${n}</button>`).join('')}</div><div class="li sage">${l.map((r) => { const s = own.get(r.key), h = s !== mise ? `<h2>${esc(s.name)}</h2>` : ''; mise = s; return h + gyouHin(r); }).join('') || '<p>どの店にも無い</p>'}</div>${l.length ? hinKaku() : ''}`;
  }
  function kaku(hajime = false) {
    if (!shop || !sh.closest('.nai')) return; const s = store(), b = shop.buyer, ch = b.choices(), c = b.character(), g = b.gil(), li = sh.querySelector('.li'), y = hajime ? 0 : li?.scrollTop ?? 0, ky = hajime ? 0 : sh.querySelector('.ku2')?.scrollTop ?? 0, f = document.activeElement, fk = f && sh.contains(f) ? f.dataset.r ? `[data-r="${CSS.escape(f.dataset.r)}"]` : f.dataset.a ? `[data-a="${f.dataset.a}"]` : f.dataset.k ? `[data-k="${f.dataset.k}"]` : f.tagName === 'INPUT' ? 'input' : '' : '', n = shop.cartLines().length, icon = c && A.lib ? [...A.lib.allCards().values()].find((x) => x.character.id === c.identifier)?.iconUrl : '';
    const pane = mode === 'kago' ? kagoPane() : mode === 'sagasu' ? sagasuPane() : uru() ? uruPane() : misePane(), title = mode === 'kago' ? 'かご' : mode === 'sagasu' ? '' : s?.name ?? '';
    sh.innerHTML = `<div class="ue"><button type="button" class="me mo1" data-a="deru" data-testid="hoshi-deru"><svg viewBox="0 0 20 14" width="20" height="14" aria-hidden="true"><path d="M8 1 2 7l6 6M2 7h17" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>戻る</button>${mode === 'sagasu' ? `<h1 class="z">全部の品</h1><label class="sg">${LUP}<input type="search" value="${esc(kotoba)}" placeholder="名前で探す" aria-label="品を探す" data-testid="hoshi-sagasu"></label>` : `<h1>${esc(title)}</h1><button type="button" class="me lu" data-a="sagasu" data-testid="hoshi-zenbu-miru2">${LUP}全部の品</button>`}${`<button type="button" class="me" data-a="kagoMiru" data-testid="hoshi-kago-miru" aria-pressed="${mode === 'kago'}">かご${n ? `<i>${n}</i>` : ''}</button>`}<span class="pcw"><button type="button" class="pc" data-a="pc" data-testid="hoshi-pc" aria-expanded="${pcAki}">${icon ? `<img src="${esc(icon)}" alt="">` : ''}${c ? `<span>${esc(c.name)}</span><span>${g === null ? '' : kane(g)}</span>` : ch.length ? '買う人を選ぶ' : 'キャラクターが居ない'}</button>${pcAki ? `<span class="pl">${b.choices().map((x) => { const ac = world.accounts().find((q) => q.charId === x.id); return `<button type="button" data-p="${esc(x.id)}" class="${x.id === c?.identifier ? 'on' : ''}"><span>${esc(x.name)}</span><span>${ac ? kane(ac.gil) : ''}</span></button>`; }).join('')}</span>` : ''}</span></div>${pane}`;
    sh.closest('#hoshi-ne').classList.toggle('kara', !sh.querySelector('.ku2')); if (sh.querySelector('.li')) sh.querySelector('.li').scrollTop = y; if (sh.querySelector('.ku2')) sh.querySelector('.ku2').scrollTop = ky;
    if (fk) { const e = sh.querySelector(fk); e?.focus({ preventScroll: true }); if (fk === 'input' && e) e.setSelectionRange(e.value.length, e.value.length); }
  }
  let kawaru = false;                                                 // 日本語を打っている途中は書き直さない
  sh.addEventListener('compositionstart', () => { kawaru = true; }); sh.addEventListener('compositionend', (e) => { kawaru = false; kotoba = e.target.value; kaku(); });
  sh.addEventListener('input', (e) => { if (e.target.type === 'search' && !kawaru) { kotoba = e.target.value; kaku(); } });
  async function kaimasu(f) { const n = shop.history().length; await f(); const t = setInterval(() => { if (shop.working()) return; clearInterval(t); kaku(); if (shop.history().length > n) naru('kau'); else if (!shop.confirm()) naru('dame'); }, 60); }
  sh.onclick = async (e) => {
    const t = e.target.closest('button'); if (!t) { if (pcAki) { pcAki = false; kaku(); } return; } const d = t.dataset;
    if (d.r) { erabuHin(d.r); return kaku(); }
    if (d.s !== undefined) { shu = d.s; eranda = ''; naru('hin'); return kaku(true); }
    if (d.n) { eranda = d.n; naru('hin'); return kaku(); }
    if (d.u) { uTab = d.u; eranda = ''; naru('hin'); return kaku(true); }
    if (d.p) { shop.buyer.select(d.p); pcAki = false; naru('hin'); return kaku(); }
    if (d.x) { shop.removeLine(d.x); naru('hin'); return kaku(); }
    if (d.k) { const s = d.k.endsWith('+') ? 1 : -1; if (d.k[0] === 'q') shop.addQty(s); else { const r = sell.shown().find((x) => x.key === eranda); if (r) sell.setCount(r, sell.count(r) + s); } naru('hin'); return kaku(); }
    const r = row(), u = uru() ? sell.shown().find((x) => x.key === eranda) : null;
    switch (d.a) {
      case 'deru': if (wakara && mode === 'kago') { mode = 'sagasu'; shop.cartOpen.set(false); naru('modoru'); return kaku(true); } if (mode !== 'hin' && !wakara) { mode = 'hin'; shop.cartOpen.set(false); eranda = store()?.rows.find((x) => x.key === eranda)?.key ?? store()?.rows[0]?.key ?? ''; if (row()) shop.select(row(), false); naru('modoru'); return kaku(true); } shop.cancelConfirm(); return deru();
      case 'sagasu': mode = 'sagasu'; kotoba = ''; shu = ''; naru('hin'); return kaku(true);
      case 'kagoMiru': mode = mode === 'kago' ? (wakara ? 'sagasu' : 'hin') : 'kago'; naru('hin'); return kaku(true);
      case 'pc': pcAki = !pcAki; naru('hin'); return kaku();
      case 'kago': if (r) { shop.addToCart(r); shop.setQty('1'); naru('kago'); } return kaku();
      case 'kau': if (r && !shop.rctx().buyer) { pcAki = true; naru('hiraku'); return kaku(); } if (r) { await kaimasu(() => shop.buyNow(r)); if (shop.confirm()) naru('hin'); } return kaku();
      case 'hai': await kaimasu(() => shop.acceptConfirm()); return kaku();
      case 'yameru': shop.cancelConfirm(); naru('modoru'); return kaku();
      case 'zenbu': if (!shop.rctx().buyer) { pcAki = true; naru('hiraku'); return kaku(); } shop.requestBuyAll(); naru('hin'); return kaku();
      case 'kara': shop.clearCart(); naru('hin'); return kaku();
      case 'tasu': if (u) sell.setCount(u, u.owned > 1 ? 1 : u.owned); naru('hin'); return kaku();
      case 'hazusu': if (u) sell.setCount(u, 0); naru('hin'); return kaku();
      case 'kagi': if (u) sell.toggleKeep(u); naru('hin'); return kaku();
      case 'uru': { if (u && !sell.total()) sell.setCount(u, 1); const b = sell.done(); kaku(); await sell.sellNow(); naru(sell.done() && sell.done() !== b ? 'uru' : 'dame'); return kaku(); }
      case 'modosu': { const x = sell.notes().find((q) => q.id === d.n2); if (x) { await sell.buyback(x); naru('kau'); } return kaku(); }
    }
  };
  let maeStores = null;
  /** 値が変わっていたら書き直す(サーバーから品や所持金が届いた時) */
  function miru() {
    if (!shop) return; const s = shop.stores(); if (s !== maeStores) { maeStores = s; if (s.length) nagame(); }
    if (eranda && !uru() && mode !== 'kago' && shop.selectedKey() !== eranda) { const r = row(); if (r) shop.select(r, false); } // 店を替えた直後に、アプリが選んだ品を忘れるので、選び直す
    const v = [s, shop.selectedKey(), shop.currentStore(), shop.buyer.gil(), shop.buyer.choices(), shop.buyer.assets(), shop.cartLines(), shop.confirm(), shop.bought(), shop.working(), shop.gate(), sell.busy(), sell.notes(), sell.done(), world.accounts()];
    if (v.some((x, i) => x !== mae[i])) { mae = v; if (!kawaru) kaku(); }
  }
  M.hajimeru = hajimeru; M.hairu = hairu; M.zenbu = zenbu; M.miru = miru;
  M.esc = () => { if (pcAki) { pcAki = false; kaku(); return true; } if (shop?.confirm()) { shop.cancelConfirm(); kaku(); return true; } if (mode !== 'hin') { sh.querySelector('[data-a=deru]').click(); return true; } return false; };
  return M; // 店のサーバーへは、「ショップ」に合わせた時に初めて聞きに行く(gamen.js)
}
