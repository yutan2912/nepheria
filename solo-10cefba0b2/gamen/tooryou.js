// 投了。左下の「用語集」「戦闘の操作」と並ぶボタン。押すと1回だけ確かめ、決めたら、裏の頁の進行役(seki/shinko.js の S.tooryou)が、負けで終わらせる。招かれた人の頁と、訓練場には出さない
import { load, cls } from '../seki/mitsukeru.js';
const DAI = '投了しますか?', BUN = 'この対戦は負けになります。', YARU = '投了する', MODORU = '戦いを続ける';

/** ボタンを出す。back(): 裏の頁の __nepSoloKp。返すのは、片付ける関数 */
export async function tooryou({ back }) {
  let Mado = null; try { Mado = cls(await load('kakunin'), 'ask'); } catch (e) { console.warn('[抽出戦闘] 本体の確認の窓が無い', e); }
  const kiku = () => (Mado?.current ? Mado.current.ask({ title: DAI, message: BUN, okLabel: YARU, cancelLabel: MODORU, danger: true }) : Promise.resolve(confirm(`${DAI}\n${BUN}`)));
  // 形は、並びのほかのボタンと同じ
  const b = document.createElement('button'), e = document.createElement('span'), ji = document.createElement('span'); b.type = 'button'; b.dataset.testid = 'solo-tooryou'; b.dataset.dockPill = ''; b.title = '投了: この対戦を、負けで終わらせる'; b.className = 'nepheria-panel bg-ui-panel shadow-ui-md hover:bg-ui-hover pointer-events-auto flex h-10 items-center justify-center gap-1 rounded-full border border-(--ui-panel-border) px-3 text-xs font-bold'; e.className = 'material-icons text-[20px]!'; e.setAttribute('aria-hidden', 'true'); e.textContent = 'flag'; ji.dataset.dockLabel = ''; ji.textContent = '投了'; b.append(e, ji);
  let aiteru = false;
  b.onclick = async (hajime) => {
    if (aiteru) return; aiteru = true;
    // ボタンを2度押しすると、2回目が、開いた窓の外を押した事になって、窓が閉じてしまう。続けて同じ所を押した分は捨てる
    const r = b.getBoundingClientRect(), OSU = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'], suteru = (x) => { if (x.timeStamp - hajime.timeStamp < 700 && x.clientX >= r.left && x.clientX <= r.right && x.clientY >= r.top && x.clientY <= r.bottom) { x.stopImmediatePropagation(); x.preventDefault(); } };
    for (const k of OSU) addEventListener(k, suteru, true);
    try { if ((await kiku()) === true && back?.()?.tooryou?.()) b.disabled = true; } finally { aiteru = false; for (const k of OSU) removeEventListener(k, suteru, true); }
  };
  const tsukeru = () => { const d = document.querySelector('[data-testid=nepheria-left-dock]'); if (d && b.parentElement !== d) d.append(b); }, id = setInterval(() => { if (back?.()?.over) return kesu(); tsukeru(); }, 300);
  /** 確かめている間に決着が付いたら、窓も閉じる */
  function kesu() { clearInterval(id); b.remove(); if (aiteru) [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === MODORU)?.click(); }
  tsukeru(); return kesu;
}
