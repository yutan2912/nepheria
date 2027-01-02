// 本物の盤とのつなぎ。盤の向き(マス→画面)、駒の居る場所、駒の絵を、盤を描く部品から貰う。盤には何も書き込まない(駒を隠すのは、本体の「駒を隠す」働きに頼む)
import { load } from '../seki/mitsukeru.js';
import { shiki, nagasa } from './masu.js';
let ban = null, frame = null;
/** 盤が1枚分の材料を作った後に呼ぶ物(nokoru.js) */
export const ato = [];
/** 盤を描く部品をつかまえる。画面が出来る前に1度だけ呼ぶ */
export async function tsukamaeru() {
  const { CanvasBoardComponent: { prototype: p } } = await load('canvasBoard'), moto = p.buildFrame;
  p.buildFrame = function (...a) { const f = moto.apply(this, a); if (f) { ban = this; frame = f; for (const k of ato) k(f); } return f; };
}
const e = () => ban?.scene;
/** 盤が見えていて、描けるか */
export const aru = () => !!(e()?.pc && frame && e().canvas?.isConnected);
export const canvas = () => e()?.canvas ?? null;
let yure = [0, 0];
/** 今の、マス→画面(css px)の式と、画面の大きさ。演出が盤を揺らしている分は、除いて測る(除かないと、演出の絵だけが2倍揺れる) */
export function muki() {
  const s = e(), c = frame.grid?.cell || 50, r = s.canvas.getBoundingClientRect(), n = Math.max(6, Math.floor((frame.camera?.boardW ?? 1000) / c)), m = Math.max(6, Math.floor((frame.camera?.boardH ?? 1000) / c));
  const k = r.width / (s.canvas.clientWidth || r.width) || 1, pts = [[1, 1], [n - 1, 1], [n - 1, m - 1], [1, m - 1]].map(([u, v]) => { const q = s.projectPoint(u * c, v * c, 0); return q && Number.isFinite(q.x) ? [[u, v], [q.x * k + r.left - yure[0], q.y * k + r.top - yure[1]]] : null; });
  if (pts.some((x) => !x)) return null; const g = shiki(pts); return g && { gamen: g, w: innerWidth, h: innerHeight, cell: c };
}
/** 駒の居るマス(真ん中)。居なければ null */
export function doko(id) { const v = e()?.pieces.get(id), f = v?.frame, c = frame?.grid?.cell || 50; return f && v.layout ? [f.centerX / c, f.centerY / c] : null; }
/** そのマスに立っている駒 */
export function dareka([u, v], nozoku = []) { for (const [id] of e()?.pieces ?? []) { if (nozoku.includes(id)) continue; const p = doko(id); if (p && Math.abs(p[0] - u) < .6 && Math.abs(p[1] - v) < .6) return id; } return null; }
/**
 * 駒の、今の見た目(名札、体力の棒、足元の輪も)を、1枚の絵に写す。gyaku なら左右を逆に(後で画面ごと左右逆にするので、元に戻る)
 * 返す x,y は、駒の足元(マスの真ん中)から見た、絵の左上(css px)
 */
export function utsusu(id, S) {
  const s = e(), v = s?.pieces.get(id); if (!v?.layout || !(v.rect.w > 0)) return null;
  const u = v.rect, g = S.gamen, p = doko(id), ashi = [v.layout.foot.x, v.layout.foot.y], mw = Math.max(u.w * 1.5, 130), x0 = Math.floor(ashi[0] - mw / 2), y0 = Math.floor(u.y - 64), w = Math.ceil(mw), h = Math.ceil(ashi[1] + 62 - y0), P = s.pixi, k = Math.min(3, Math.max(2, (devicePixelRatio || 1) * 1.5));
  // 隠している間に写す時は、写す間だけ出す
  const bu = [v.shadow, v.image, v.circle, v.initial, v.outline, v.labels, v.gauges], mae = bu.map((x) => x?.visible), m = s.markers.get(id), al = [v.container.visible, v.flashSprite?.visible, v.whiteSprite?.visible];
  try {
    if (v.held) { const e = v.frame; v.shadow.visible = true; v.image.visible = v.hasTexture; v.circle.visible = !v.hasTexture; v.initial.visible = !v.hasTexture && !e.image; v.outline.visible = v.labels.visible = v.gauges.visible = true; }
    v.container.visible = true; if (v.flashSprite) v.flashSprite.visible = false; if (v.whiteSprite) v.whiteSprite.visible = false; const uki = [...v.floatTexts.values()]; for (const f of uki) f.visible = false;
    const cv = Object.assign(document.createElement('canvas'), { width: Math.round(w * k), height: Math.round(h * k) }), c = cv.getContext('2d'), toru = (t) => { const z = s.app.renderer.extract.canvas({ target: t, frame: new P.Rectangle(x0, y0, w, h), resolution: k, clearColor: [0, 0, 0, 0], antialias: true }); c.drawImage(z, 0, 0, cv.width, cv.height); };
    if (S.gyaku) { c.translate(cv.width, 0); c.scale(-1, 1); } if (m?.container?.visible) toru(m.container); toru(v.container); for (const f of uki) f.visible = true;
    const r = s.canvas.getBoundingClientRect(), [fx, fy] = [ashi[0] + r.left, ashi[1] + r.top], ji = [(p[0] * g[0] + p[1] * g[1] + g[2]) / (p[0] * g[6] + p[1] * g[7] + 1), (p[0] * g[3] + p[1] * g[4] + g[5]) / (p[0] * g[6] + p[1] * g[7] + 1)];
    return { id, canvas: cv, x: x0 + r.left - fx + (fx - ji[0]), y: y0 + r.top - fy + (fy - ji[1]), w, h, k: (S.nobi ? S.nobi(...p) : nagasa(g, ...p) * S.K0) / 97.4, bd: [((u.x + u.w / 2) - (x0 + w / 2)) / (w / 2), -((u.y + u.h / 2) - (y0 + h / 2)) / (h / 2), u.w / w, u.h / h] };
  } finally { bu.forEach((x, i) => { if (x && mae[i] !== undefined) x.visible = mae[i]; }); v.container.visible = al[0]; if (v.flashSprite) v.flashSprite.visible = al[1]; if (v.whiteSprite) v.whiteSprite.visible = al[2]; }
}
/** 盤を描き直してもらう */
export const egakinaosu = () => { try { ban?.markDirty?.(true); } catch { /* 次に盤が動いた時に描き直る */ } };
/** 盤を小さく揺らす。x,y は px。0,0 で戻る */
export const yurasu = (x, y) => { const c = canvas(); yure = c ? [+x.toFixed(1), +y.toFixed(1)] : [0, 0]; if (c) c.style.transform = x || y ? `translate(${yure[0]}px,${yure[1]}px)` : ''; };
/** 盤を描く部品(試しの道具が、駒が隠れたままかを見る) */
export const scene = () => e();
