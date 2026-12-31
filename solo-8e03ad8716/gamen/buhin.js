// 始める画面と訓練場の道具の板が、いっしょに使う小さな部品
export const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export const button = (cls, text, on) => { const b = make('button', cls, text); b.type = 'button'; b.onclick = on; return b; };

/** 1つだけ選ぶ並び。矢印キーでも動く。items: [{ v, body: [要素…] }]。choose(v) で、外から選び直せる */
export function radios(cls, label, items, value, on) {
  const box = make('div', cls);
  box.setAttribute('role', 'radiogroup');
  box.setAttribute('aria-label', label);
  const set = (v) => { let any = false; for (const b of box.children) { const c = b.dataset.v === String(v); any ||= c; b.setAttribute('aria-checked', c); b.tabIndex = c ? 0 : -1; } if (!any && box.firstChild) box.firstChild.tabIndex = 0; };
  for (const it of items) {
    const b = button('solo-pick', undefined, () => { set(it.v); on(it.v); });
    b.dataset.v = it.v; b.setAttribute('role', 'radio'); b.append(...it.body);
    box.append(b);
  }
  box.onkeydown = (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], a = [...box.children], i = a.indexOf(document.activeElement);
    if (!d || i < 0) return;
    e.preventDefault(); e.stopPropagation(); const b = a[(i + d + a.length) % a.length]; b.focus(); b.click();
  };
  set(value);
  box.choose = set;
  return box;
}

/** 数の欄。書き終えた時(Enter か、欄を離れた時)に on を呼ぶ。範囲の外は、近い端に直す */
export function num(label, value, { min = 0, max = 9999, on } = {}) {
  const l = make('label', 'solo-num'), i = make('input');
  i.type = 'number'; i.inputMode = 'numeric'; i.min = min; i.max = max; i.step = 1; i.value = value ?? '';
  l.append(make('span', '', label), i);
  let last = i.value;
  const read = () => { const n = i.value === '' ? NaN : Math.round(+i.value); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null; };
  i.onfocus = () => i.select();
  i.onchange = () => { const n = read(); if (n === null) { i.value = last; return; } i.value = n; if (String(n) !== last) { last = String(n); on?.(n); } };
  l.input = i;
  l.read = () => read() ?? +last;
  /** 書いている途中の欄は、上から書き換えない */
  l.put = (v) => { if (String(v ?? '') === last || document.activeElement === i) return; last = i.value = String(v ?? ''); };
  return l;
}
