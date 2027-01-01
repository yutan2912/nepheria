// ホームとショップの音。実際に録った音を、場面ごとに1つだけ使う。音を切ってある人には鳴らさない
import { SO } from './e.js';
const NA = ['wa', 'hiraku', 'modoru', 'mise', 'deru', 'hin', 'kago', 'kau', 'uru', 'dame', 'heya'], KEY = 'nepheria.hoshi.oto', B = {};
let ac, gain, mae = 0;
export const okisa = () => { try { const v = localStorage.getItem(KEY); return v === null ? .7 : Math.min(1, Math.max(0, +v || 0)); } catch { return .7; } };
export const okisaNi = (v) => { try { localStorage.setItem(KEY, String(v)); } catch { /* 次に開いた時に戻るだけ */ } if (gain) gain.gain.value = v; };
/** 音の用意。ホームが出た時と、押した時に呼ぶ。同じサイトの中で押してから移って来た時は、押さなくても鳴らせる。初めて開いた時は、ブラウザが1度押すまで止めておく */
export function youi() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new AudioContext(); gain = ac.createGain(); gain.gain.value = okisa(); gain.connect(ac.destination); const yomu = (n) => fetch(SO(`oto/${n}.mp3`)).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).then((b) => { B[n] = b; }).catch(() => {}); yomu(NA[0]).then(() => NA.slice(1).forEach(yomu)); } catch { ac = null; }
}
let damatte = false;
/** 隠し演出の間だけ、効果音を出さない */
export const damaru = (v) => { damatte = v; };
export function naru(n) { if (damatte) return;
  if (!ac || !B[n] || ac.state !== 'running' || !gain.gain.value) return;
  const t = performance.now(); if (n === 'wa') { if (t - mae < 45) return; mae = t; }
  const s = ac.createBufferSource(); s.buffer = B[n]; if (n === 'wa' || n === 'hin') s.playbackRate.value = .96 + Math.random() * .08; s.connect(gain); s.start();
}
