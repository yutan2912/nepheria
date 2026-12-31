// 裏の頁(solo-kp.html)の一番初めに読む普通の script。
// 同じ origin の iframe なので、何もしないと保存先も通知も表の頁とぶつかる。ここで全部分ける。
(() => {
  const PRE = 'solo-kp:', w = window;
  w.__nativeLocalStorage = w.localStorage;
  w.__nativeBroadcastChannel = w.BroadcastChannel;
  const wrap = (real) => {
    const keys = () => Object.keys(real).filter((x) => x.startsWith(PRE));
    const api = {
      getItem: (n) => real.getItem(PRE + n), setItem: (n, v) => real.setItem(PRE + n, v), removeItem: (n) => real.removeItem(PRE + n),
      clear: () => keys().forEach((x) => real.removeItem(x)), key: (i) => keys()[i]?.slice(PRE.length) ?? null,
    };
    return new Proxy({}, {
      get: (_, k) => (typeof k !== 'string' ? undefined : k === 'length' ? keys().length : api[k] ?? real.getItem(PRE + k) ?? undefined),
      set: (_, k, v) => { real.setItem(PRE + k, v); return true; },
      deleteProperty: (_, k) => { real.removeItem(PRE + k); return true; },
      has: (_, k) => real.getItem(PRE + String(k)) !== null,
      ownKeys: () => keys().map((x) => x.slice(PRE.length)),
      getOwnPropertyDescriptor: (_, k) => { const v = real.getItem(PRE + String(k)); return v === null ? undefined : { value: v, writable: true, enumerable: true, configurable: true }; },
    });
  };
  const ls = wrap(w.localStorage), ss = wrap(w.sessionStorage);
  Object.defineProperty(w, 'localStorage', { configurable: true, get: () => ls });
  Object.defineProperty(w, 'sessionStorage', { configurable: true, get: () => ss });
  const P = IDBFactory.prototype, open = P.open, del = P.deleteDatabase;
  P.open = function (n, ...a) { return open.call(this, PRE + n, ...a); };
  P.deleteDatabase = function (n) { return del.call(this, PRE + n); };
  w.BroadcastChannel = class extends w.__nativeBroadcastChannel { constructor(n) { super(PRE + n); } };
  if (w.LockManager) { const R = LockManager.prototype.request; LockManager.prototype.request = function (n, ...a) { return R.call(this, PRE + n, ...a); }; }

  // 外への通信は、出そうとした物を数えて全部断る。CSP(solo-kp.html の meta)と二重にしてある
  const blocked = (w.__soloBlocked = []);
  const outside = (u) => { try { const x = new URL(String(u?.url ?? u), location.href); return x.origin !== location.origin && !/^(blob|data):$/.test(x.protocol); } catch { return true; } };
  const refuse = (kind, u) => { blocked.push(kind + ' ' + String(u?.url ?? u).slice(0, 200)); return new TypeError('無人バトルの裏の頁は、外へ通信しない'); };
  const f0 = w.fetch;
  w.fetch = function (i, o) { return outside(i) ? Promise.reject(refuse('fetch', i)) : f0.call(w, i, o); };
  const xo = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u, ...a) { if (outside(u)) throw refuse('xhr', u); return xo.call(this, m, u, ...a); };
  Navigator.prototype.sendBeacon = function (u) { refuse('beacon', u); return false; };
  w.WebSocket = class { constructor(u) { throw refuse('ws', u); } };
  w.EventSource = class { constructor(u) { throw refuse('es', u); } };
  if (w.RTCPeerConnection) w.RTCPeerConnection = class { constructor() { throw refuse('rtc', ''); } };
  w.open = function (u) { refuse('open', u); return null; };

  // 通知と音は、表の頁と二重に出さない
  try { delete w.Notification; w.Notification = undefined; } catch {}
  HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
  if (w.AudioContext) {
    const sinks = new WeakMap();
    Object.defineProperty(w.AudioContext.prototype, 'destination', { configurable: true, get() { let g = sinks.get(this); if (!g) { g = this.createGain(); g.gain.value = 0; sinks.set(this, g); } return g; } });
  }
  // 「離れますか」の窓を裏の頁から出さない。閉じる時の保存はこの出来事で動くので、偽の出来事を渡して働きだけ残す
  const ael = w.addEventListener, rel = w.removeEventListener, wrapped = new Map();
  w.addEventListener = function (n, f, ...a) {
    if (n !== 'beforeunload') return ael.call(w, n, f, ...a);
    const g = () => { try { (f.handleEvent ?? f).call(f, new Event('beforeunload', { cancelable: true })); } catch {} };
    wrapped.set(f, g); return ael.call(w, n, g);
  };
  w.removeEventListener = function (n, f, ...a) { return rel.call(w, n, n === 'beforeunload' ? wrapped.get(f) ?? f : f, ...a); };
  Object.defineProperty(w, 'onbeforeunload', { configurable: true, get: () => null, set() {} });
  // 裏に回った頁の扱いにする。盤の描画、カットイン、音の見張りが自分から休む
  Object.defineProperty(Document.prototype, 'hidden', { configurable: true, get: () => true });
  Object.defineProperty(Document.prototype, 'visibilityState', { configurable: true, get: () => 'hidden' });
})();
