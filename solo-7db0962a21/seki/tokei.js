// 裏の頁の時計。頁が隠れると(別のタブを見ている、窓がほかの窓の下にある)、ブラウザは setTimeout を1秒に1回まで間引く。
// 裏のKP役が遅れると、ほかの人まで待たせる。Worker の中の時計は間引かれないので、計るのはそちらに任せる。shim.js の次に読む
(() => {
  let w; try { w = new Worker(URL.createObjectURL(new Blob(['const t={};onmessage=({data:[k,id,ms]})=>{if(k==="c"){clearTimeout(t[id]);delete t[id]}else t[id]=setTimeout(()=>{delete t[id];postMessage(id)},ms)}'], { type: 'text/javascript' }))); } catch { return; }
  const st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window), si = window.setInterval.bind(window), ci = window.clearInterval.bind(window), job = new Map(); let n = 1e9;
  w.onmessage = ({ data: id }) => { const j = job.get(id); if (!j) return; if (j.every === undefined) job.delete(id); else w.postMessage(['s', id, j.every]); j.run(); };
  window.setTimeout = (f, ms, ...a) => { if (typeof f !== 'function') return st(f, ms, ...a); const id = ++n; job.set(id, { run: () => f(...a) }); w.postMessage(['s', id, +ms || 0]); return id; };
  window.setInterval = (f, ms, ...a) => { if (typeof f !== 'function') return si(f, ms, ...a); const id = ++n, every = Math.max(4, +ms || 0); job.set(id, { run: () => f(...a), every }); w.postMessage(['s', id, every]); return id; };
  const off = (real) => (id) => { if (job.delete(id)) w.postMessage(['c', id]); else real(id); };
  window.clearTimeout = off(ct); window.clearInterval = off(ci);
  window.__tokei = () => job.size;
})();
