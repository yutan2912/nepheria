// 組み込む.mjs が作る。ソロの部屋の時だけ、PeerJS の Peer を手元の物に替える
export * from '../../chunk-DHaDoPaV.js?orig';
import { s as Real } from '../../chunk-DHaDoPaV.js?orig';
import { pickPeer } from '../seki/peer.js';
const Pick = pickPeer(Real);
export { Pick as s };
