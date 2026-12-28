// WebGL の使えない端末の場面。空と海を塗り、人の絵をそのまま置く。butai.js と同じ呼び方で使う
export class Heimen {
  hito = []; akari = 0; hard = 0; kurasa = 0;
  constructor(canvas, mae) { this.canvas = canvas; this.mae = mae; this.size(); addEventListener('resize', () => this.size()); }
  size() { const d = Math.min(1.5, devicePixelRatio || 1); for (const c of [this.canvas, this.mae]) { c.width = Math.round(innerWidth * d); c.height = Math.round(innerHeight * d); } this.d = d; }
  to(p) { Object.assign(this, p); return Promise.resolve(); }
  tomeru() {} hikaru() {} ochiru() {}
  render() {
    const o = this.canvas.getContext('2d'), m = this.mae.getContext('2d'), W = innerWidth, H = innerHeight, g = o.createLinearGradient(0, 0, 0, H), a = this.akari;
    for (const [p, c] of [[0, a ? '#2b3850' : '#0a0f1f'], [.5, a ? '#4a5a74' : '#1a2136'], [.605, this.hard ? '#a5402c' : '#d9b27c'], [.61, '#2a3244'], [1, '#0b0f1a']]) g.addColorStop(p, c);
    o.setTransform(this.d, 0, 0, this.d, 0, 0); o.fillStyle = g; o.fillRect(0, 0, W, H); if (this.kurasa) { o.fillStyle = `rgba(0,0,0,${this.kurasa})`; o.fillRect(0, 0, W, H); }
    m.setTransform(this.d, 0, 0, this.d, 0, 0); m.clearRect(0, 0, W, H);
    for (const h of this.hito) { const w = h.h * (h.img.naturalWidth || h.img.width) / (h.img.naturalHeight || h.img.height); m.globalAlpha = h.alpha ?? 1; m.filter = h.dark ? `brightness(${1 - h.dark * .95})` : 'none'; m.drawImage(h.toke ? tokasu(h.img, h.toke) : h.img, h.x - w / 2, h.y - h.h, w, h.h); }
    m.globalAlpha = 1; m.filter = 'none';
  }
  start() { const f = (n) => { requestAnimationFrame(f); if (document.hidden || n - (this.last ?? 0) < 30) return; this.last = n; this.maiban?.(n); this.render(); }; requestAnimationFrame(f); return this; }
}
const toketa = new WeakMap();
/** 下から割合 k までを透かして消した写し */
function tokasu(img, k) {
  if (!toketa.has(img)) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), w = c.width = img.naturalWidth || img.width, h = c.height = img.naturalHeight || img.height, g = x.createLinearGradient(0, h, 0, h * (1 - k));
    x.drawImage(img, 0, 0); g.addColorStop(0, '#000'); g.addColorStop(.5, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, w, h); toketa.set(img, c);
  }
  return toketa.get(img);
}
