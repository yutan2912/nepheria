// ソロの部屋の時だけ中継の場所を空にする(空だと本体は中継を探さず、すぐ手元の接続へ進む)
import { isSolo } from './heya.js';
export const relayBaseUrl = (real) => () => (isSolo() ? '' : real());
