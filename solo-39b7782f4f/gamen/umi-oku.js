// 盤の外に、動く海を敷く(ba/umi.js)。盤が画を作る所(buildFrame)へ割り込み、盤と同じカメラで、盤と同じコマに描く。
// 用意ができるまでと、WebGL の速い描き方が使えないPCでは、荷物に入れた背景の絵(aite.js の haikei)がそのまま出る。totonoe.js より先に呼ぶ(あちらも buildFrame を包むため)
import { load, fn } from '../seki/mitsukeru.js';
import { Umi } from '../ba/umi.js';

export async function umiOku({ hard = false } = {}) {
  const { CanvasBoardComponent: { prototype: board } } = await load('canvasBoard'), cam = fn(await load('combat'), 'orthoScale:'), moto = board.buildFrame;
  let u = null, dame = false; const mata = (ban) => { try { ban.markDirty?.(true); } catch { /* 次に盤が動いた時に描き直る */ } };
  board.buildFrame = function (...a) {
    const f = moto.apply(this, a); if (!f || dame) return f;
    try {
      if (!u) { u = Umi.make(this.host.nativeElement, { hard }); if (!u) { dame = true; return f; } u.ondekita = () => mata(this); u.onshinda = () => { dame = true; mata(this); }; u.ugoku(); globalThis.__nepUmi = u; }
      if (!u.canvas.isConnected && !u.shinda) this.host.nativeElement.prepend(u.canvas);   // 盤の部品が作り直された時
      u.kamera(cam(f.camera), f.grid?.cell || 50); if (u.dekita) f.backdrop = { image: null, blur: 0, dim: 0, fallback: 'umi' };   // 盤の canvas は、背景を描かなければ透けている
    } catch (e) { dame = true; u?.tomaru(); u?.canvas.remove(); console.warn('[抽出戦闘] 動く海を敷けない', e); }
    return f;
  };
}
