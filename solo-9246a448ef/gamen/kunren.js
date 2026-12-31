// 訓練場の道具の板。裏の頁の kunren(設計_訓練場.md の4章)の state だけを見て描き、押された事を kunren.do で渡す。
// 置き場: 広い画面ではチャットの列の上、スマホでは盤の下の引き出しの上。盤にも操作の帯にも重ねない
import { make, button, radios, num } from './buhin.js';
if (!document.querySelector('link[href*="solo/gamen/solo.css"]')) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./solo.css', import.meta.url).href }));

const TAB = 'nepheria.solo.kunrenTab', TABS = [['meter', '計測'], ['target', '標的'], ['me', '自分'], ['dice', '出目']];
const DICE = [['normal', '普通'], ['avg', '平均'], ['max', '最大'], ['min', '最小']];
const NEXT = [['', '普通に振る'], ['success', '成功'], ['fail', '失敗'], ['critical', 'クリティカル'], ['fumble', 'ファンブル']];
const ACT = [['still', '何もしない'], ['dodge', '回避する'], ['punch', '殴ってくる'], ['cast', '呪文を撃ってくる']];
const n0 = (n) => (n ?? 0).toLocaleString('ja-JP', { maximumFractionDigits: 0 });
const n1 = (n) => (n ?? 0).toLocaleString('ja-JP', { maximumFractionDigits: 1 });
const icon = (name) => { const i = make('span', 'material-icons', name); i.setAttribute('aria-hidden', 'true'); return i; };
const put = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const words = (list) => list.map(([v, t]) => ({ v, body: [make('span', '', t)] }));
const group = (title, ...kids) => { const g = make('section', 'kn-g'); if (title) g.append(make('h3', '', title)); g.append(...kids); return g; };
const mean = (m) => m.avg ?? (m.turns ? m.total / m.turns : 0);

/**
 * 板を出す。
 *   kunren    裏の頁の窓口
 *   combat    表の頁の戦闘のまとめ役。盤でマスを選ぶ時に、本体の「移動先を選ぶ」部品を借りる
 *   onChange  「キャラと標的を選び直す」を押した時
 * 戻り値の close() で片付ける
 */
export function open({ kunren, combat, onChange }) {
  let tab = null, s = kunren.state, chosen = null, errTimer = 0, why = '';
  try { tab = localStorage.getItem(TAB) || null; } catch { /* 覚えられないだけ */ }
  if (!TABS.some(([k]) => k === tab)) tab = null;

  const root = make('section', 'kn panel-no-drag'), head = make('div', 'kn-head'), err = make('p', 'kn-err'), tabs = make('div', 'kn-tabs'), body = make('div', 'kn-body');
  root.setAttribute('aria-label', '訓練場');
  err.setAttribute('role', 'alert');
  body.id = 'kn-body';
  // 数を書いている間のキーを、盤の近道のキーに渡さない
  root.addEventListener('keydown', (e) => { if (/^(INPUT|SELECT)$/.test(e.target.tagName) && e.key !== 'Escape') e.stopPropagation(); });

  const act = async (name, args = {}) => {
    if (s?.busy) return false;
    let r;
    try { r = await kunren.do(name, args); } catch (e) { console.error('[訓練場]', name, e); r = { ok: false }; }
    clearTimeout(errTimer);
    why = r?.ok === false ? r.reason || 'できませんでした。' : ''; tell();
    if (why) { errTimer = setTimeout(() => { why = ''; tell(); }, 6000); body._draw?.(true); }
    return r?.ok !== false;
  };
  /** 断りの文。無ければ、裏からの知らせか、倒れた時の続け方 */
  const tell = () => put(err, why || s?.note || (s?.me.length && s.me.every((m) => m.down) ? '倒れました。「全部回復」で続けられます。' : ''));
  /** 押せない時も、キーボードの位置を失わないように disabled は使わない */
  const tool = (cls, text, run, can = () => true) => {
    const b = button(cls, undefined, () => { if (b.getAttribute('aria-disabled') !== 'true') run(); });
    b.append(...[].concat(text));
    b._draw = () => b.setAttribute('aria-disabled', String(!!s.busy || !can()));
    return b;
  };

  // ---- いつも見えている所
  const dpt = make('b', 'kn-dpt'), sums = make('dl', 'kn-sums'), sum = (t) => { const d = make('dd'); const w = make('div'); w.append(make('dt', '', t), d); sums.append(w); return d; };
  const now = sum('このターン'), total = sum('合計'), turns = sum('ターン数');
  const big = make('div', 'kn-big'); big.append(make('span', 'kn-label', '1ターンの平均(DPT)'), dpt);
  head.append(big, sums);
  const face = (i, t) => [icon(i), make('span', '', t)];
  const main = [
    tool('solo-btn', face('undo', '1手戻す'), () => act('undo'), () => s.canUndo),
    tool('solo-btn', face('restart_alt', '初めから'), () => act('restart')),
    tool('solo-btn', face('skip_next', '手番を終える'), () => act('endTurn'), () => s.myTurn),
    tool('solo-btn', face('favorite', '全部回復'), () => act('refill', { who: 'all', what: 'all' })),
  ];
  const row = make('div', 'kn-main'); row.append(...main);
  const marks = {};
  for (const [k, t] of TABS) {
    const b = button('kn-tab', undefined, () => choose(tab === k ? null : k));
    b.dataset.k = k; b.setAttribute('aria-controls', 'kn-body'); const l = make('span', 'kn-tab-l', t); l.append(icon('expand_more')); b.append(l, (marks[k] = make('em')));
    tabs.append(b);
  }
  root.append(head, row, err, tabs, body);

  // ---- 計測
  function meterView() {
    const list = make('dl', 'kn-list'), chart = make('div', 'kn-bars'), chartBox = group('ターンごとの合計', chart), rows = make('div', 'kn-rows'), rowBox = group('呪文と攻撃', rows), foot = make('div', 'kn-acts'), empty = make('p', 'kn-empty', '標的に攻撃や呪文を当てると、内訳が出ます。');
    let key = '', all = false;
    const copied = make('span', '', '結果をコピー');
    const copy = tool('solo-btn', copied, async () => { const ok = await toClipboard(asText(s)); put(copied, ok ? 'コピーしました' : 'コピーできませんでした'); setTimeout(() => put(copied, '結果をコピー'), 1800); }, () => s.meter.turns > 0);
    const wipe = tool('solo-btn', '記録を消す', () => act('clearMeter'), () => s.meter.turns > 0 || s.meter.total > 0 || s.meter.taken > 0);
    foot.append(copy, wipe);
    const draw = () => {
      copy._draw(); wipe._draw();
      const m = s.meter, k = JSON.stringify(m) + all;
      if (k === key) return;
      key = k;
      const none = !m.total && !m.taken && !m.rows.length && !m.armor && !m.barrier && !m.healed;
      empty.hidden = !none; foot.hidden = none && !m.turns;
      list.replaceChildren();
      for (const [t, v] of facts(m)) { const w = make('div'); w.append(make('dt', '', t), make('dd', '', v)); list.append(w); }
      list.hidden = !list.children.length;
      const turnsShown = m.perTurn.slice(-30), top = Math.max(1, ...turnsShown), first = m.perTurn.length - turnsShown.length + 1;
      chartBox.hidden = !m.total;
      chart.replaceChildren(...turnsShown.map((v, i) => { const c = make('div', 'kn-bar'), b = make('i'); c.title = `${first + i}ターン目 ${n0(v)}`; b.style.height = (v / top) * 100 + '%'; c.append(turnsShown.length <= 10 ? make('span', '', n0(v)) : '', b, make('small', '', turnsShown.length <= 10 || i === 0 || i === turnsShown.length - 1 ? String(first + i) : '')); return c; }));
      chart.setAttribute('role', 'img');
      chart.setAttribute('aria-label', turnsShown.map((v, i) => `${first + i}ターン目 ${n0(v)}`).join('、'));
      rowBox.hidden = !m.rows.length;
      const sorted = [...m.rows].sort((a, b) => b.total - a.total), view = all ? sorted : sorted.slice(0, 8);
      rows.replaceChildren(table(view));
      if (sorted.length > view.length) rows.append(button('solo-btn', 'もっと見る', () => { all = true; draw(); }));
    };
    const box = make('div'); box.append(empty, list, chartBox, rowBox, foot); box._draw = draw;
    return box;
  }

  // ---- 状態異常(標的と自分で同じ物)
  function statusView(of) {
    const chips = make('div', 'kn-chips'), pick = make('select', 'kn-select'), count = num('数', 1, { min: 1, max: 99 }), add = tool('solo-btn', '付ける', () => { const a = of(); if (a && pick.value) act('status', { id: a.id, name: pick.value, n: count.read() }); }), line = make('div', 'kn-line'), g = group('状態異常', chips, line);
    pick.setAttribute('aria-label', '付ける状態異常');
    line.append(pick, count, add);
    let key = '', lkey = '';
    g._draw = () => {
      const a = of(), names = s.lists?.statuses ?? [], k = JSON.stringify([a?.id, a?.statuses]), lk = names.join();
      add._draw();
      if (lk !== lkey) { lkey = lk; pick.replaceChildren(...names.map((n) => make('option', '', n))); }
      line.hidden = !names.length;
      g.hidden = !names.length && !a?.statuses?.length;
      if (k === key) return;
      key = k;
      chips.hidden = !a?.statuses?.length;
      chips.replaceChildren(...(a?.statuses ?? []).map((x) => { const b = tool('kn-chip', [make('span', '', x.name + (x.n > 1 ? ' ' + x.n : '')), icon('close')], () => act('status', { id: a.id, name: x.name, n: 0 })); b.setAttribute('aria-label', x.name + 'を消す'); return b; }));
    };
    return g;
  }

  // ---- 標的
  function targetView() {
    const box = make('div'), who = make('div', 'kn-who'), of = () => s.targets.find((t) => t.id === chosen) ?? s.targets[0];
    const set = (k) => (v) => act('target', { id: of().id, [k]: v });
    const f = { hpMax: num('HP', 1, { min: 1, on: set('hpMax') }), phys: num('物理装甲', 0, { max: 999, on: set('phys') }), magic: num('魔術装甲', 0, { max: 999, on: set('magic') }), barrier: num('障壁', 0, { max: 999, on: set('barrier') }) };
    const nums = make('div', 'kn-four'); nums.append(...Object.values(f));
    const dist = num('距離(マス)', 1, { min: 1, max: 99, on: (v) => act('move', { id: of().id, dist: v }) });
    const place = tool('solo-btn', '盤でマスを選ぶ', () => pickCell(of())), where = make('div', 'kn-line'); where.append(dist, place);
    const opt = make('div', 'kn-line'), acts = radios('kn-seg', '標的の動き', words(ACT), 'still', (v) => act('target', { id: of().id, act: v }));
    const status = statusView(of);
    const undying = toggle('HPが0になったら満タンに戻す', () => s.keep.undying, (v) => act('keep', { undying: v }));
    const heal = tool('solo-btn', '標的のHPを戻す', () => act('refill', { who: 'targets', what: 'hp' })), drop = tool('solo-btn', 'この標的を外す', () => act('removeTarget', { id: of().id }), () => s.targets.length > 1), all = make('div', 'kn-acts'); all.append(heal, drop);
    const add = tool('solo-btn', '標的を足す', () => act('addTarget'), () => s.targets.length < 4);
    box.append(who, group('', nums, where), group('動き', acts, opt), status, group('', undying, all));
    let key = '', okey = '';
    box._draw = (again) => {
      const t = of();
      add._draw(); add.hidden = s.targets.length >= 4;
      if (!t) return;
      const k = JSON.stringify([s.targets.map((x) => [x.id, x.name, x.hp, x.hpMax]), t.id]);
      if (k !== key) {
        const hold = who.contains(document.activeElement) ? document.activeElement.dataset.v ?? '+' : null;
        key = k; chosen = t.id;
        who.replaceChildren(radios('kn-targets', '数字を変える標的', s.targets.map((x) => ({ v: x.id, body: [make('span', '', x.name), make('small', '', `${x.hp}/${x.hpMax}`)] })), t.id, (v) => { chosen = v; box._draw(); }), add);
        if (hold) (hold === '+' ? add : who.querySelector(`[data-v="${CSS.escape(hold)}"]`))?.focus();
      }
      for (const i in f) { if (again) f[i].input.value = t[i] ?? 0; f[i].put(t[i] ?? 0); }
      if (again) dist.input.value = t.dist; dist.put(t.dist);
      acts.choose(t.act); place._draw(); heal._draw(); drop._draw(); drop.hidden = s.targets.length < 2; undying._draw(); status._draw();
      place.hidden = !cellPicker(combat);
      const ok = JSON.stringify([t.id, t.act, t.actOpt, s.lists?.spells?.length]);
      if (again || (ok !== okey && !opt.contains(document.activeElement))) { okey = ok; drawOpt(opt, t); }
      opt.hidden = !opt.children.length;
    };
    return box;
  }
  function drawOpt(opt, t) {
    const o = t.actOpt ?? {}, set = (k) => (v) => act('target', { id: t.id, act: t.act, actOpt: { ...o, [k]: v } }), out = [];
    if (t.act === 'cast' && s.lists?.spells?.length) {
      const p = make('select', 'kn-select'); p.setAttribute('aria-label', '撃ってくる呪文');
      p.append(...s.lists.spells.map((x) => { const e = make('option', '', x.name); e.value = x.id; return e; })); p.value = o.spellId ?? p.options[0].value; p.onchange = () => set('spellId')(p.value); out.push(p);
    }
    if (t.act === 'punch') {
      const l = make('label', 'solo-num'), i = make('input'); i.value = o.power ?? ''; i.autocomplete = 'off'; i.placeholder = '1d6'; i.onchange = () => set('power')(i.value.normalize('NFKC').trim());
      l.append(make('span', '', '威力'), i); out.push(l);
    }
    // 規則の上限(回避80%、武器95%)より上は、選ばせない
    if (t.act === 'dodge' || t.act === 'punch') out.push(num('成功値(%)', o.rate, { min: 1, max: t.act === 'dodge' ? 80 : 95, on: set('rate') }));
    opt.replaceChildren(...out);
  }
  function toggle(text, get, on) {
    const l = make('label', 'kn-toggle'), i = make('input');
    i.type = 'checkbox';
    i.onchange = async () => { const v = i.checked; if (!(await on(v))) i.checked = !!get(); };
    l.append(i, make('span', '', text));
    l._draw = () => { i.checked = !!get(); };
    return l;
  }

  // ---- 自分
  function meView() {
    const box = make('div'), who = make('div', 'kn-who'), grid = make('div', 'kn-gauges'), of = () => s.me.find((m) => m.id === chosen) ?? s.me[0], draws = [];
    for (const [k, t, now, max] of [['hp', 'HP', 'hp', 'hpMax'], ['mp', 'MP', 'mp', 'mpMax'], ['resist', '術式抵抗', 'resist', 'resistMax'], ['cd', 'クールダウンと回数'], ['action', '行動権']]) {
      const v = make('span', 'kn-now'), back = tool('solo-btn', '戻す', () => act('refill', { who: 'me', what: k }));
      back.setAttribute('aria-label', t + 'を戻す');
      const keep = k === 'action' ? make('span') : toggle('減らさない', () => s.keep[k], (x) => act('keep', { [k]: x }));
      if (keep._draw) { keep.querySelector('input').setAttribute('aria-label', t + 'を減らさない'); draws.push(keep); }
      const name = make('div', 'kn-name'); name.append(make('span', '', t), v);
      grid.append(name, keep, back);
      draws.push(back, { _draw: () => put(v, now && of()?.[now] !== undefined ? `${of()[now]}/${of()[max]}` : '') });
    }
    const status = statusView(of), place = tool('solo-btn', '盤で立つマスを選ぶ', () => pickCell(of())), change = button('solo-btn', 'キャラと標的を選び直す', () => onChange?.()), foot = make('div', 'kn-acts');
    foot.append(place, change);
    box.append(who, group('', grid), status, group('', foot));
    let key = '';
    box._draw = () => {
      if (!of()) return;
      const k = s.me.map((m) => m.id + m.name).join();
      who.hidden = s.me.length < 2;
      if (k !== key) { key = k; who.replaceChildren(radios('kn-targets', '自分のキャラ', s.me.map((m) => ({ v: m.id, body: [make('span', '', m.name)] })), of().id, (v) => { chosen = v; box._draw(); })); }
      for (const d of draws) d._draw();
      status._draw(); place._draw(); place.hidden = !cellPicker(combat); change.hidden = !onChange;
    };
    return box;
  }

  // ---- 出目
  function diceView() {
    const box = make('div'), a = radios('kn-seg is-four', 'ダメージなどのダイス', words(DICE), 'normal', (v) => act('dice', { mode: v })), b = radios('kn-seg is-three', '自分の次の判定', words(NEXT), '', (v) => act('next', { result: v || null }));
    box.append(group('ダメージなどのダイス', a), group('自分の次の判定', b));
    box._draw = () => { a.choose(s.dice); b.choose(s.next ?? ''); };
    return box;
  }

  /** 盤のマスを選ぶ。本体の「移動先のマスを選ぶ」部品(案内の帯、Escで取り消し)をそのまま使う */
  function pickCell(who) {
    const p = cellPicker(combat);
    if (!p || !who) return;
    p.applyCorrection = (cell) => { p.correcting.set(null); act('move', { id: who.id, x: cell.x, y: cell.y }); return true; };
    p.correcting.set({ identifier: who.id, name: who.name });
  }

  // ---- 組み立て
  const VIEW = { meter: meterView, target: targetView, me: meView, dice: diceView };
  let view = null;
  function choose(k) {
    tab = k;
    try { k ? localStorage.setItem(TAB, k) : localStorage.removeItem(TAB); } catch { /* 覚えられないだけ */ }
    view = k ? VIEW[k]() : null;
    body.replaceChildren(...(view ? [view] : []));
    body._draw = view?._draw; body.scrollTop = 0;
    for (const b of tabs.children) { b.setAttribute('aria-expanded', String(b.dataset.k === k)); put(b.querySelector('.material-icons'), b.dataset.k === k ? 'expand_less' : 'expand_more'); }
    draw(); place();
  }
  function draw() {
    if (!s) return;
    const m = s.meter;
    put(dpt, n1(mean(m))); put(now, n0(m.thisTurn)); put(total, n0(m.total)); put(turns, n0(m.turns));
    root.classList.toggle('is-busy', !!s.busy);
    tell();
    for (const b of main) b._draw();
    // 出目を固定したまま忘れると、数字を読み違える
    put(marks.dice, [s.dice !== 'normal' && DICE.find((d) => d[0] === s.dice)?.[1], s.next && NEXT.find((d) => d[0] === s.next)?.[1]].filter(Boolean).join('、'));
    view?._draw();
  }

  // ---- 置き場
  const html = document.documentElement;
  let where = '';
  function place() {
    const pane = document.querySelector('app-mobile-chat-pane'), c = document.body.classList;
    const next = pane ? 'sheet' : c.contains('nepheria-chat-docked') && !c.contains('nepheria-chat-collapsed') ? 'dock' : 'float';
    if (pane ? root.nextElementSibling !== pane : root.parentElement !== document.body) pane ? pane.before(root) : document.body.append(root);
    if (next !== where) { html.classList.remove('kn-' + where); html.classList.add('kn-' + next); where = next; }
    html.classList.toggle('kn-open', !!tab);
    const title = document.querySelector('[data-testid=nepheria-chat-dock-header]>span.flex-1'); if (title) put(title, '訓練場');
    html.style.setProperty('--kn-h', root.offsetHeight + 'px');
  }
  const watch = new MutationObserver(place), size = new ResizeObserver(place), timer = setInterval(place, 500);
  watch.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  size.observe(root); size.observe(html);
  html.classList.add('kn-on');
  const off = kunren.on((x) => { s = x ?? kunren.state; draw(); });
  choose(tab);
  return {
    close() {
      off?.(); watch.disconnect(); size.disconnect(); clearInterval(timer); clearTimeout(errTimer); root.remove();
      html.classList.remove('kn-on', 'kn-open', 'kn-' + where); html.style.removeProperty('--kn-h');
      const p = cellPicker(combat); if (p) { p.correcting.set(null); delete p.applyCorrection; }
    },
  };
}

/** 盤のマスを選ぶ本体の部品。見つからない版では null(板の「盤で選ぶ」が出ないだけ) */
function cellPicker(combat) {
  if (cellPicker.got !== undefined) return cellPicker.got;
  try {
    const all = [...combat.injector.records.keys()].filter((k) => typeof k === 'function' && k.prototype && 'applyCorrection' in k.prototype && 'cancelCorrection' in k.prototype), p = all.length === 1 ? combat.injector.get(all[0]) : null;
    return (cellPicker.got = p && typeof p.correcting?.set === 'function' ? p : null);
  } catch (e) { console.warn('[訓練場] 盤でマスを選ぶ部品が無い', e); return (cellPicker.got = null); }
}

/** 0の物は出さない。HPを超えた分は、数え方が分かるようにいつも出す */
function facts(m) {
  const hit = m.bestHit?.n ? (m.bestHit.by ? m.bestHit.by + ' ' : '') + n0(m.bestHit.n) : '';
  return [['最大の1ターン', m.bestTurn && n0(m.bestTurn)], ['最大の一撃', hit], ['物理', m.phys && n0(m.phys)], ['魔術', m.magic && n0(m.magic)], ['HPを失わせた分', m.lost && n0(m.lost)], ['あとから入った分', m.later && n0(m.later)], ['合計のうちHPを超えた分', m.total && n0(m.over)], ['装甲で減った分', m.armor && n0(m.armor)], ['障壁で止まった分', m.barrier && n0(m.barrier)], ['自分が受けた分', m.taken && n0(m.taken)], ['自分の回復', m.healed && n0(m.healed)], ['使ったMP', m.mp && n0(m.mp)]].filter((x) => x[1]);
}
const COLS = [['回数', (r) => (r.uses ? n0(r.uses) : '')], ['命中', (r) => n0(r.hits)], ['合計', (r) => n0(r.total)], ['平均', (r) => (r.uses || r.hits ? n1(r.total / (r.uses || r.hits)) : '')], ['最大', (r) => n0(r.best ?? r.max)], ['MP', (r) => (r.mp ? n0(r.mp) : '')], ['MPあたり', (r) => (r.mp ? n1(r.total / r.mp) : '')]];
function table(rows) {
  const t = make('table', 'kn-table'), h = make('tr'), thead = make('thead');
  for (const [name] of COLS) { const c = make('th', '', name); c.scope = 'col'; h.append(c); }
  thead.append(h); t.append(thead);
  for (const r of rows) {
    const g = make('tbody'), a = make('tr'), n = make('th', '', r.name + (r.by ? ` ${r.by}による` : '')), b = make('tr');
    if (r.later) n.append(make('small', '', `あとから ${n0(r.later)}`));
    n.colSpan = COLS.length; n.scope = 'rowgroup'; a.append(n);
    b.append(...COLS.map(([, f]) => make('td', '', f(r))));
    g.append(a, b); t.append(g);
  }
  return t;
}
function asText(s) {
  const m = s.meter;
  return [`${s.me.map((x) => x.name).join('、')} 訓練の結果`, ...s.targets.map((t) => `${t.name} HP${t.hpMax} 物理装甲${t.phys} 魔術装甲${t.magic}${t.barrier ? ` 障壁${t.barrier}` : ''}`), ...(s.dice === 'normal' ? [] : [`ダメージなどのダイス ${DICE.find((d) => d[0] === s.dice)?.[1]}`]), '',
    `1ターンの平均(DPT) ${n1(mean(m))}`, `合計 ${n0(m.total)}`, `ターン数 ${m.turns}`, ...facts(m).map((x) => x.join(' ')), `ターンごと ${m.perTurn.map(n0).join('、')}`, '',
    ...[...m.rows].sort((a, b) => b.total - a.total).map((r) => `${r.name}${r.by ? ` ${r.by}による` : ''} ${COLS.map(([t, f]) => [t, f(r)]).filter((x) => x[1] !== '').map((x) => x.join(' ')).join('、')}${r.later ? `、あとから ${n0(r.later)}` : ''}`)].join('\n');
}
async function toClipboard(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* 許されていない時は、昔からのやり方で */ }
  const a = make('textarea'), back = document.activeElement; a.value = text; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch { /* 下で false を返す */ }
  a.remove(); back?.focus(); return ok;
}
