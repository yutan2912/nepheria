// 自分のキャラもAIに任せた対戦で、自分のキャラのターンに働いた行動原理を、盤の下の真ん中に出す。人が見て、効いた決まりと効かなかった決まりを知り、キャラシを直せるようにするための物。
// 中身は、裏の頁の進行役が1ターンずつまとめた S.genri(seki/genri-mite.js)。文は、キャラシの「行動原理」の画面と同じ。
// 出し方はクエストの一覧と同じで、自分のターンに条件のそろった決まりを1行ずつ並べ、したら印が付く。できないままターンが終わったら、×になる。条件と、どこの決まりかは、行に触れた時だけ出す
import { erabu } from '../seki/genri-mite.js';

const KAZU = 4;   // 畳んでいる時に出す数
const make = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const SHIRUSHI = { true: 'M3 10.6C5.2 11.8 6.9 13.4 8.3 15.6C10.6 10.8 13.4 7 17.2 3.6C14 8.2 11.4 13 9 18.4C7.4 15.2 5.6 12.6 3 10.6Z', false: 'M5 4.2C7.4 6 8.9 7.4 10.2 8.8C11.8 7.2 13.4 5.8 15.8 4.4C14.2 6.6 12.9 8.2 11.5 10.1C13.1 11.9 14.4 13.4 16 16C13.6 14.4 12 13 10.2 11.4C8.6 13.2 7.2 14.6 4.6 16.2C6.2 13.8 7.4 12.2 8.9 10.2C7.4 8.4 6.2 6.8 5 4.2Z', null: 'M10 4.6A5.4 5.4 0 1 0 10 15.4A5.4 5.4 0 1 0 10 4.6ZM10 6.1A3.9 3.9 0 1 1 10 13.9A3.9 3.9 0 1 1 10 6.1Z' }, NA = { true: '守った', false: '守れなかった', null: 'これから' };
const shirushi = (ok) => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 20 20" role="img" aria-label="${NA[ok]}"><path fill-rule="evenodd" d="${SHIRUSHI[ok]}"/></svg>`; return t.content.firstChild; };

/** 出し始める。back(): 裏の頁の __nepSoloKp。返すのは、片付ける関数 */
export async function genriBan({ back }) {
  if (!document.querySelector('link[data-genri-ban]')) { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./genri-ban.css', import.meta.url).href }); l.dataset.genriBan = ''; document.head.append(l); }
  const ban = make('section', 'genri-ban'), atama = make('header'), na = make('h2'), zenbu = make('button'), ul = make('ul'), wake = make('p', 'genri-wake'); ban.hidden = true; ban.dataset.testid = 'solo-genri'; zenbu.type = 'button'; atama.append(na, zenbu); ban.append(wake, atama, ul); document.body.append(ban);
  let mae = null, hiroi = false, deta = new Map();
  const narabe = () => {
    const minna = erabu(mae.l, Infinity), l = hiroi ? minna : erabu(mae.l, KAZU), kore = new Map(l.map((x) => [x.kagi, x.mamotta])); na.textContent = `${mae.na}の行動原理`; zenbu.textContent = hiroi ? '畳む' : '全部見る'; zenbu.hidden = minna.length <= KAZU; ban.classList.toggle('is-zenbu', hiroi && minna.length > KAZU); wake.classList.remove('is-deru');
    ul.replaceChildren(...l.map((x) => {
      const li = make('li', x.mamotta ? '' : x.mamotta === null ? 'is-mada' : 'is-dame'); li.append(shirushi(x.mamotta), make('span', '', x.suru)); if (!deta.has(x.kagi)) li.classList.add('is-ima'); else if (deta.get(x.kagi) !== x.mamotta) li.classList.add('is-kawari');
      li.onpointerenter = () => { wake.replaceChildren(make('b', '', x.moshi.replaceAll('、または', '、\nまたは')), make('small', '', x.wake)); wake.classList.add('is-deru'); }; li.onpointerleave = () => wake.classList.remove('is-deru'); return li;
    })); deta = kore; ban.hidden = !l.length; document.documentElement.style.setProperty('--genri-h', ban.offsetHeight + 'px');
  };
  zenbu.onclick = () => { hiroi = !hiroi; narabe(); };
  const id = setInterval(() => { const k = back?.(), x = k?.genri; if (k?.over) return kesu(); if (x && x.no !== mae?.no) { if (x.ban !== mae?.ban) deta = new Map(); mae = x; narabe(); } }, 150);
  function kesu() { clearInterval(id); ban.remove(); document.documentElement.style.removeProperty('--genri-h'); }
  return kesu;
}
