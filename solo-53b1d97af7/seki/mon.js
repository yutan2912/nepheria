// 門。部屋を立てた人の表の頁で開き、招いた人からのつなぎを1本ずつ、裏のKP役へ写す。
// 裏の頁は、外へ通信できないまま(shim.js と CSP)でよい。本体の字は開けず、変えない。
// 入室の挨拶、本人の確かめ、人ごとに送る物の間引き、受ける物の検査は、どれも裏のKP役の中の本体がする。
import { ROOM } from './heya.js';
import { SHIRUSHI } from './peer.js';
const HOST = 'nepheria-' + ROOM, RING = 100, AGAIN = 3000, WAIT_MAX = 200;
const HAKU = 1000, SHINGOU = 5000;
/** 間引かれない拍子。立てた人は、リンクを送った後、別の窓を見ている事が多い。5分隠れた頁の時計を、ブラウザは1分に1回まで減らすので、
 *  そのままだと公開サーバーが「居なくなった」と見て切り、その間は誰も入れない。Worker の中の時計は減らされない */
function hyoushi(f, ms) {
  try { const w = new Worker(URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: 'text/javascript' }))); w.onmessage = f; return () => w.terminate(); } catch { const i = setInterval(f, ms); return () => clearInterval(i); }
}
const rid = () => Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8);

/** seki: 一度につなげる人の数の上限 */
export function hirakuMon({ seki = 3 } = {}) {
  const { Real, options } = globalThis.__nepHonmono ?? {};
  if (!Real) throw new Error('本物の Peer を控えていない');
  const bc = new BroadcastChannel('nepheria-solo-net'), lines = new Map();
  /** uketa(字) … つながっている全員から、その字の「受け取った」が返ったか */
  const S = { open: false, sen: false /* 戦闘が始まったか */, tries: 0, error: '', inBytes: 0, outBytes: 0, kotowatta: [], lines, close, uketa: (ji) => [...lines.values()].every((l) => l.uketa.has(ji)) };
  let peer = null, ato = null, shingou = 0, dead = false;
  const later = (f) => { ato = { f, t: performance.now() + AGAIN }; };
  const tomeru = hyoushi(() => {
    const now = performance.now(); if (ato && now >= ato.t) { const { f } = ato; ato = null; f(); }
    if (S.open && now - shingou >= SHINGOU) { shingou = now; try { peer.socket.send({ type: 'HEARTBEAT' }); } catch { /* 切れていれば、つなぎ直す方で直る */ } }
  }, HAKU);

  function make() {
    if (dead) return; S.tries++;
    const p = (peer = new Real(HOST, options));
    p.on('open', () => { S.open = true; S.error = ''; });
    p.on('connection', uke);
    // 呼び出しのサーバーと切れても、つながっている人はそのまま。新しい人のために、つなぎ直す
    p.on('disconnected', () => { S.open = false; if (!dead && !p.destroyed) later(() => { if (!dead && !p.destroyed && p.disconnected) try { p.reconnect(); } catch { make(); } }); });
    p.on('close', () => { S.open = false; if (!dead && p === peer) later(make); });
    p.on('error', (e) => { S.error = String(e?.type ?? e); if (p.destroyed && !dead) later(make); });
  }
  function uke(dc) {
    const c = 'soto-' + rid(), l = { dc, from: 'soto-' + rid(), up: false, wait: [], ring: 0, uketa: new Set(), dare: dc.metadata?.dare };
    if (l.dare) for (const x of [...lines.values()]) if (x.dare === l.dare) { x.bye(); x.dc.close(); }   // 急に切れた人が、前のつなぎの切れたのが分かる前に戻って来た
    // 断る訳: kubetsu は抽出戦闘の頁から来ていない人、han は作りの番号が違う人、manseki は席が埋まっている時、hajimatta は戦っている人で埋まっている時。
    // denied は本体の言葉で、これを受けた人は、つなぎ直しを繰り返さない
    const n = dc.metadata?.solo, why = n === undefined ? 'kubetsu' : n !== SHIRUSHI ? 'han' : lines.size >= seki ? (S.sen ? 'hajimatta' : 'manseki') : '';
    if (why) { S.kotowatta.push(why); dc.on('open', () => { dc.send(JSON.stringify({ denied: 'solo', kotowari: why })); setTimeout(() => dc.close(), 200); }); return; }
    lines.set(c, l);
    const post = (m) => bc.postMessage({ ...m, to: HOST, from: l.from, c });
    l.post = post;
    // 裏のKP役が受けるまで呼ぶ。その間に届いた物は、順に取っておく
    dc.on('open', () => { post({ k: 'dial' }); l.ring = setInterval(() => (l.up || !lines.has(c) ? clearInterval(l.ring) : post({ k: 'dial' })), RING); });
    dc.on('data', (d) => {
      if (typeof d === 'string' && d.startsWith('{"solo":"uketa"')) { try { l.uketa.add(JSON.parse(d).ji); } catch { /* 読めなければ、待つ時間が延びるだけ */ } return; }   // 「受け取った」の返事(kyaku-boot.js)。裏のKP役へは渡さない
      S.inBytes += d.length ?? 0; if (l.up) post({ k: 'data', d }); else if (l.wait.length < WAIT_MAX) l.wait.push(d);
    });
    const bye = (l.bye = () => { if (!lines.delete(c)) return; clearInterval(l.ring); post({ k: 'close' }); });
    dc.on('close', bye); dc.on('error', bye);
  }
  bc.onmessage = ({ data: m }) => {
    const l = lines.get(m?.c); if (!l || m.from !== HOST || m.to !== l.from) return;
    if (m.k === 'accept') { if (l.up) return; l.up = true; clearInterval(l.ring); for (const d of l.wait.splice(0)) l.post({ k: 'data', d }); }
    else if (m.k === 'data') { S.outBytes += m.d?.length ?? 0; if (l.dc.open) l.dc.send(m.d); }
    else if (m.k === 'close') { lines.delete(m.c); clearInterval(l.ring); l.dc.close(); }
  };
  function close() { if (dead) return; dead = true; tomeru(); for (const l of lines.values()) { l.post({ k: 'close' }); l.dc.close(); } lines.clear(); try { peer?.destroy(); } catch { /* もう閉じている */ } setTimeout(() => bc.close(), 50); }
  addEventListener('pagehide', close);
  make();
  return S;
}
