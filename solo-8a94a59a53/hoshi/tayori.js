// ホームに1回だけ出す知らせ。TAYORI に足した物が、見せる相手のブラウザで1回だけ出る。押すか、しばらくすると消える
//   id: 変えない名   bun: 出す文   made: これを過ぎたら出さない   hito: 見せるキャラの番号を sha256 にした頭12字(無ければ全員)。運営の画面にも1回出す
import { naru } from './oto.js';
import { load, obj } from '../seki/mitsukeru.js';

export const TAYORI = [
  { id: 'otoshidama-2027', bun: 'なぜKPは元日にお年玉を配らなかったのか', made: Date.parse('2027-02-01T00:00:00+09:00'), hito: ['9a7ac9adb7b8', '526fefb9739c', '6923f5c6fb73', '288841d519af', '04e6a6b5f8f4', 'f9de0600fe41', 'b790895b9be5', '4b2c66581873', '92839294ef04', 'fd5e1d037a62', 'f40aaa00cd88', 'f9717b6b9848', '7c54967e24ec'] },
];
const KEY = 'nepheria.hoshi.tayori', NAGASA = 14000;
const mita = () => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const oboeru = (id) => { try { localStorage.setItem(KEY, JSON.stringify([...new Set([...mita(), id])])); } catch { /* 次に開いた時に、もう1度出るだけ */ } };
const bangou = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 6).map((b) => b.toString(16).padStart(2, '0')).join('');
/** このブラウザの棚に在るキャラの番号 */
async function jibun() { const a = obj(await load('accounts'), 'libraryCharacter', 'putLibraryCharacter'); await a.ready(); return new Set(await Promise.all(a.library.map((c) => bangou(c.id)))); }

function dasu(oki, t) {
  const d = document.createElement('div'), b = document.createElement('button'); d.id = 'hs-ta'; d.setAttribute('role', 'status'); d.dataset.testid = 'hoshi-tayori'; b.type = 'button'; b.textContent = t.bun; d.append(b); oki.append(d); naru('uru');
  // 見えている間だけ数える。別のタブを見ている間に消えない
  let mieta = 0, mae = performance.now(), oboeta = false; const kesu = () => { clearInterval(T); d.remove(); }, oboe = () => { if (!oboeta) { oboeta = true; oboeru(t.id); } };
  const T = setInterval(() => { const n = performance.now(); if (!document.hidden) mieta += n - mae; mae = n; if (mieta > 800) oboe(); if (!d.isConnected || mieta > (t.nagasa ?? NAGASA)) kesu(); }, 200);
  b.onclick = () => { oboe(); kesu(); };
}
/** まだ見ていない知らせが在れば、出してよい時を待って、1つ出す。 oki: 置く所   yoi(): 今出してよいか   unei(): 運営か */
export async function tayori({ oki, yoi, unei, l = TAYORI }) {
  const m = mita(), nokori = l.filter((t) => !m.includes(t.id) && Date.now() < (t.made ?? Infinity)); if (!nokori.length) return;
  const ban = await jibun().catch(() => new Set()), akirame = Date.now() + 60000; let matta = 0;
  const T = setInterval(async () => {
    const t = nokori.find((t) => unei() || !t.hito || t.hito.some((h) => ban.has(h))); if (!oki.isConnected || (!t && Date.now() > akirame)) return clearInterval(T);
    if (!t || document.hidden || !yoi()) { matta = 0; return; } if (++matta < 3) return;   // ロゴが出終わってから、一拍おく
    clearInterval(T); await document.fonts.load('30px HoshiD', t.bun).catch(() => {}); if (oki.isConnected) dasu(oki, t);
  }, 250);
}
