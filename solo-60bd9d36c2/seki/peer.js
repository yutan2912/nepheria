// PeerJS の Peer の代わり。同じブラウザの中だけで、BroadcastChannel を使って2つの頁をつなぐ。
// 上の層(入室の挨拶、送る物の間引き、受ける物の検査)は本物がそのまま働く。
import { isSolo, isKyaku } from './heya.js';
const BC = globalThis.__nativeBroadcastChannel ?? globalThis.BroadcastChannel;
const rid = () => Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8);
const err = (type, text) => Object.assign(new Error(text), { type });
class Emitter {
  #m = new Map();
  on(n, f) { (this.#m.get(n) ?? this.#m.set(n, new Set()).get(n)).add(f); return this; }
  once(n, f) { const g = (...a) => { this.off(n, g); f(...a); }; return this.on(n, g); }
  off(n, f) { this.#m.get(n)?.delete(f); return this; }
  emit(n, ...a) { for (const f of [...(this.#m.get(n) ?? [])]) f(...a); }
}
class LocalConn extends Emitter {
  constructor(owner, id, remote) { super(); this.owner = owner; this.connectionId = id; this.peer = remote; this.open = false; this.closed = false; this.peerConnection = null; this.dataChannel = { bufferedAmount: 0 }; }
  send(d) { if (this.open) this.owner._post({ k: 'data', to: this.peer, c: this.connectionId, d }); }
  _opened() { if (this.open || this.closed) return; this.open = true; this.emit('open'); }
  _closed() { if (this.closed) return; this.closed = true; this.open = false; this.owner._conns.delete(this.connectionId); this.emit('close'); }
  close() { if (this.closed) return; this.owner._post({ k: 'close', to: this.peer, c: this.connectionId }); this._closed(); }
}
export class LocalPeer extends Emitter {
  constructor(id) {
    super();
    this.id = id ?? 'solo-guest-' + rid(); this.open = this.destroyed = this.disconnected = false; this._conns = new Map(); this._tok = rid();
    this._bc = new BC('nepheria-solo-net'); this._bc.onmessage = (e) => this._recv(e.data);
    this._bye = () => this.destroy(); globalThis.addEventListener('pagehide', this._bye);
    // 同じIDの持ち主が居るかを聞いてから開く(PeerJS の unavailable-id と同じ振る舞い)
    this._post({ k: 'who', to: this.id, t: this._tok });
    this._openTimer = setTimeout(() => this._register(), id ? 60 : 0);
  }
  _register() {
    if (this.destroyed || this.open) return;
    // 開いた瞬間に自分の番号が変わり、本体は自分が送った物を他人の物と取り違える。部屋を組み立てている最中だと、
    // 置いたばかりの相手の駒が消える事があったので、裏の頁は組み上がるまで開かない
    if (globalThis.__nepSoloKp?.door === false) { setTimeout(() => this._register(), 30); return; }
    this.open = true; this.disconnected = false; this.emit('open', this.id);
  }
  _post(m) { this._bc?.postMessage({ ...m, from: this.id }); }
  _recv(m) {
    if (!m || m.to !== this.id || this.destroyed) return;
    if (m.k === 'who') { if (this.open && m.t !== this._tok) this._post({ k: 'taken', to: this.id, t: m.t }); return; }
    if (m.k === 'taken') { if (m.t === this._tok && !this.open) { clearTimeout(this._openTimer); this.emit('error', err('unavailable-id', 'ID is taken')); } return; }
    if (m.k === 'dial') {
      if (!this.open || this._conns.has(m.c)) return;
      const c = new LocalConn(this, m.c, m.from); this._conns.set(m.c, c); this.emit('connection', c);
      this._post({ k: 'accept', to: m.from, c: m.c }); setTimeout(() => c._opened(), 0); return;
    }
    const c = this._conns.get(m.c); if (!c) return;
    if (m.k === 'accept') { clearTimeout(c._dial); c._opened(); }
    else if (m.k === 'data') { c._opened(); const f = globalThis.__nepSoloKp?.sekisho, d = f ? f(m.d) : m.d; if (d) c.emit('data', d); }   // sekisho: 裏のKP役の関所(mamoru.js)
    else if (m.k === 'close') c._closed();
  }
  connect(to) {
    if (this.destroyed || this.disconnected) return null;
    const c = new LocalConn(this, rid(), to); this._conns.set(c.connectionId, c); this._post({ k: 'dial', to, c: c.connectionId });
    // 裏の頁がまだ起きていない時は、起きるまで呼び直す。1回だけだと本体側の3秒待ちに入ってしまう
    const ring = setInterval(() => { if (c.open || c.closed || this.destroyed) return clearInterval(ring); this._post({ k: 'dial', to, c: c.connectionId }); }, 100);
    c._dial = setTimeout(() => { clearInterval(ring); if (!c.open && !c.closed) { this._conns.delete(c.connectionId); c.closed = true; this.emit('error', err('peer-unavailable', 'Could not connect to peer ' + to)); } }, 11000);
    return c;
  }
  disconnect() { if (this.disconnected || this.destroyed) return; this.disconnected = true; this.open = false; setTimeout(() => this.emit('disconnected', this.id), 0); }
  reconnect() { if (this.destroyed) throw new Error('destroyed'); this.disconnected = false; setTimeout(() => this._register(), 0); }
  destroy() {
    if (this.destroyed) return;
    for (const c of [...this._conns.values()]) c.close();
    this.destroyed = true; this.open = false; clearTimeout(this._openTimer);
    const b = this._bc; this._bc = null; setTimeout(() => b.close(), 50);
    globalThis.removeEventListener('pagehide', this._bye); setTimeout(() => this.emit('close'), 0);
  }
}
/** 作りの番号。部屋を立てた人と招かれた人のやり取りの形を変えたら上げる。門(mon.js)は、番号の無いつなぎ(普通の頁から来た人)と、番号の違うつなぎを断る */
export const SHIRUSHI = 1;
/** この端末の印。急に切れた人が戻った時に、門が前のつなぎと同じ人だと分かるようにする(分からないと、席が埋まっていると断ってしまう) */
function dare() { const K = 'nepheria.solo.dare'; try { let d = localStorage.getItem(K); if (!d) localStorage.setItem(K, d = rid()); return d; } catch { return rid(); } }
/** 招かれた人の Peer。つなぐ時に印を付け、門が断った訳を控える */
function kyakuPeer(p) {
  const connect = p.connect.bind(p), me = dare();
  p.connect = (to, o) => {
    const c = connect(to, { ...o, metadata: { solo: SHIRUSHI, dare: me } }), S = globalThis.__nepSoloPage; if (S) S.dc = c;
    c?.on('data', (d) => { if (typeof d === 'string' && d.includes('"kotowari"')) try { const k = JSON.parse(d).kotowari; if (k && S) S.kotowari = k; } catch { /* 本体が読む物 */ } });
    return c;
  };
  return p;
}
/** ソロの部屋の時だけ手元の接続。普通の部屋は本物の PeerJS のまま */
export const pickPeer = (Real) => function Peer(id, options) {
  if (!isSolo()) return new Real(id, options);
  if (isKyaku()) return kyakuPeer(new Real(id, options));   // 招かれた人は、本物でつなぐ
  globalThis.__nepHonmono = { Real, options };              // 部屋を立てた人の門(mon.js)が、本体と同じ設定で本物を開くため
  return new LocalPeer(id);
};
