// 組み込む.mjs が作る。ソロの部屋の時だけ、中継は無い事にする
export * from '../../relay-config-WTHHmyNP.js?orig';
import { getRelayBaseUrl as real } from '../../relay-config-WTHHmyNP.js?orig';
import { relayBaseUrl } from '../seki/relay.js';
export const getRelayBaseUrl = relayBaseUrl(real);
