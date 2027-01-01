// ホームと塵芥の曲。大きさは効果音とは別に持つ。0にしてある人には、曲を取りにも行かない
import { SO } from './e.js';
const KEY = 'nepheria.hoshi.bgm', HAYASA = .05;
let na = null, a = null, me = 0, T = 0;                                // na: 流したい曲、a: 鳴っている物、me: 目指す大きさ
export const okisa = () => { try { const v = localStorage.getItem(KEY); return v === null ? .5 : Math.min(1, Math.max(0, +v || 0)); } catch { return .5; } };
const oto = () => okisa() ** 1.7;
/** 少しずつ、目指す大きさに近づける。0まで下がったら止める */
function ugokasu(byou) {
  clearInterval(T); const x = a; if (!x) return; const d = Math.max(.01, Math.abs(me - x.volume)) * HAYASA / byou;
  T = setInterval(() => { const s = me - x.volume; x.volume = Math.abs(s) <= d ? me : x.volume + Math.sign(s) * d; if (x.volume !== me) return; clearInterval(T); if (!me) x.pause(); }, HAYASA * 1e3);
}
function narasu() {
  if (document.hidden) { clearInterval(T); return a?.pause(); }
  if (!na || !oto()) { me = 0; return ugokasu(.35); }
  if (a?.dataset.n !== na) { a?.pause(); clearInterval(T); a = new Audio(SO(`bgm/${na}.mp3`)); a.dataset.n = na; a.loop = true; a.volume = 0; }
  // 何か押す前は、ブラウザが曲を出させない。その時は、次に押した時にもう一度頼む
  me = oto(); const x = a; x.play().then(() => x === a && ugokasu(1.2)).catch(() => {});
}
/** 流す曲を決める。null で止める。同じ曲なら何もしない */
export function kyoku(n) { if (n === na) return; na = n; narasu(); }
export const okisaNi = (v) => { try { localStorage.setItem(KEY, String(v)); } catch { /* 次に開いた時に戻るだけ */ } if (!v || !a || a.paused) return narasu(); clearInterval(T); a.volume = me = oto(); };
const mata = () => { if (na && oto() && (!a || a.paused)) narasu(); };
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, mata, true);
document.addEventListener('visibilitychange', narasu);
