// 戦いの記録(senki.js)を、作者の受け口(記録の受け口/)へ送る。表のページだけで動く。裏のページは外へ通信できない。
//   始める画面  okuruZenbu()      まだ送っていない分。前の版で遊んだ分と、途中で閉じた対戦も入る
//   対戦の画面  tsuzukeru(部屋)   ラウンドが進んだ時と、決着の時。知らせは senki.js が出す
// 送り先は組み込む時に basho.js に書く。空なら何もしない。送れなくても対戦は止めず、次に開いた時にまた送る
import { KIROKU } from '../basho.js';
import { ids, toridasu } from './senki.js';
import { mada } from '../gamen/houshuu.js';

const HIKAE = 'nepheria.senki.okutta', OOKISA = 380 * 1024;   // 受け口が受け取るのは400KBまで
/** 1戦ごとの控え { 記録のid: [上書きの鍵, 送った時の様子] } */
const hikae = () => { try { const o = JSON.parse(localStorage.getItem(HIKAE) ?? '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };
const kakitomeru = (id, v) => { try { localStorage.setItem(HIKAE, JSON.stringify(Object.fromEntries(Object.entries({ ...hikae(), [id]: v }).slice(-300)))); } catch { /* 控えが残らなければ、次にもう1度送るだけ */ } };
/** 勝ったのに、まだ所持金に入っていないギル。入らない訳を調べるために付ける */
const kin = (id) => { try { const w = mada('gil').find((x) => x.room === id); return w ? { gil: { mada: w.gil, naze: localStorage.getItem('nepheria.solo.gil-naze') ?? '' } } : {}; } catch { return {}; } };

/** 1戦を送る。返すのは、もう送る物が無いか。false は、後で送り直す */
async function okuru(id) {
  const r = await toridasu(id); if (!r) return true; const sen = { ...r, ...kin(id) };
  const [mae, sumi] = hikae()[id] ?? [], ima = [sen.round, sen.kekka ?? '', ...['log', 'ban', 'kotowari', 'reigai'].map((k) => sen[k]?.length ?? 0), sen.gil ? 'gil:' + sen.gil.naze : ''].join('/'); if (sumi === ima) return true;
  const kagi = mae ?? [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join(''); if (!mae) kakitomeru(id, [kagi, '']);
  let body; for (;;) {   // 長すぎる時は、一番かさばる欄を、古い方から削る
    body = JSON.stringify({ v: 1, id, kagi, sen }); if (new Blob([body]).size <= OOKISA) break;
    const k = ['chat', 'log', 'ban'].filter((x) => sen[x]?.length > 20).sort((a, b) => JSON.stringify(sen[b]).length - JSON.stringify(sen[a]).length)[0]; if (!k) return true;
    sen[k] = sen[k].slice(Math.ceil(sen[k].length / 4)); sen.kitta = true;
  }
  const a = await fetch(KIROKU + '/kiroku', { method: 'POST', body, credentials: 'omit', signal: AbortSignal.timeout(20000) });
  if (!a.ok) console.warn('[抽出戦闘] 記録を受け取ってもらえない', a.status, (await a.text().catch(() => '')).slice(0, 200));
  if (!a.ok && ![400, 403, 413].includes(a.status)) return false;   // 形や鍵で断られた物は、送り直しても同じなので済みにする
  kakitomeru(id, [kagi, ima]); return true;
}
const hitori = (f) => (navigator.locks ? navigator.locks.request('nepheria-senki-okuru', f) : f());   // 2つのタブで同時に送らない
const damaru = (e) => console.warn('[抽出戦闘] 記録を、まだ送れない', String(e));
/** まだ送っていない分を、新しい物から全部送る */
export const okuruZenbu = () => (KIROKU ? hitori(async () => { for (const id of await ids()) if (!(await okuru(id))) break; }).catch(damaru) : Promise.resolve());
/** この対戦の記録を、進むたびに送る */
export function tsuzukeru(room) {
  if (!KIROKU) return; let mata = false, hashiru = false;
  addEventListener('nepheria-senki', async () => { mata = true; if (hashiru) return; hashiru = true; try { while (mata) { mata = false; await hitori(() => okuru(room)); } } catch (e) { damaru(e); } finally { hashiru = false; } });
  setTimeout(okuruZenbu, 15000);
}
/** 記録を送る版か。始める画面の断り書きを出すかに使う */
export const OKURU = !!KIROKU;
