// 盤の外に、動く海を敷く(ba/umi.js)。盤が画を作る所(buildFrame)へ割り込み、盤と同じカメラで、盤と同じコマに描く。
// 用意ができるまでと、WebGL の速い描き方が使えないPCでは、荷物に入れた背景の絵(aite.js の haikei)がそのまま出る。totonoe.js より先に呼ぶ(あちらも buildFrame を包むため)
// 盤の床の絵と潮溜まりの水(ba/yukamizu.js)も同じ canvas に描く。その間、盤には床の絵を描かせず、水のマスの点線と「潮」の字を隠す。名札「潮溜まり」は残す
import { load, fn } from '../seki/mitsukeru.js';
import { Umi } from '../ba/umi.js';
import { katamari } from '../ba/yukamizu.js';
import * as omosa from '../seki/omosa.js';
const MIZU = '潮溜まり', DEN = '帯電', HANI = 'クオラスの範囲';

export async function umiOku({ hard = false, fx = null } = {}) {
  if (omosa.omoiWake('umi', fx)) return;   // 前に重かった端末
  const { CanvasBoardComponent: { prototype: board } } = await load('canvasBoard'), cam = fn(await load('combat'), 'orthoScale:'), moto = board.buildFrame;
  let u = null, dame = false; const mata = (ban) => { try { ban.markDirty?.(true); } catch { /* 次に盤が動いた時に描き直る */ } };
  board.buildFrame = function (...a) {
    const f = moto.apply(this, a); if (!f || dame) return f;
    try {
      if (!u) { u = Umi.make(this.host.nativeElement, { hard, omosa }); if (!u) { dame = true; return f; } u.ondekita = () => mata(this); u.onshinda = () => { dame = true; mata(this); }; u.ugoku(); globalThis.__nepUmi = u; }
      if (!u.canvas.isConnected && !u.shinda) this.host.nativeElement.prepend(u.canvas);   // 盤の部品が作り直された時
      const c = cam(f.camera), cell = f.grid?.cell || 50; if (u.dekita) f.backdrop = { image: null, blur: 0, dim: 0, fallback: 'umi' };   // 盤の canvas は、背景を描かなければ透けている
      if (u.mizu) try { yuka(this, u.mizu, f, c); mizu(this, u.mizu, f, c); } catch (e) { console.warn('[抽出戦闘] 床の水をやめて、今までの印に戻す', e); u.mizu.owari(); u.mizu = null; }
      u.kamera({ ...c, dpr: f.view?.dpr }, cell); u.mizuKawatta();
    } catch (e) { dame = true; u?.tomaru(); u?.mizu?.owari(); u?.canvas.remove(); console.warn('[抽出戦闘] 動く海を敷けない', e); }
    return f;
  };
}

/** 床の絵は、盤が使うのと同じ荷物(盤の大きさに合わせて縮めた絵)を、盤の道具から貰って描く。まだ届いていない間は、盤がそのまま描く */
function yuka(ban, m, f, c) {
  const te = ban.scene?.textures; if (!f.surfaceImage || !te?.get) return m.yukaNashi();
  // 盤の4つの角の、画面での長さ。どの大きさの絵を使うかは、盤と同じにこれで決まる
  const kado = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const x = i * c.boardW / 2, y = j * c.boardH / 2, q = [0, 1, 2].map((k) => c.m[k * 3] * x + c.m[k * 3 + 1] * y + [c.panX, c.panY, c.panZ][k]), s = c.ortho ? c.orthoScale ?? 1 : c.d / (c.d - q[2]); return [q[0] * s, q[1] * s]; });
  const nagasa = Math.max(...kado.map(([x, y], i) => { const [X, Y] = kado[(i + 1) % 4]; return Math.hypot(X - x, Y - y); })), e = te.get(f.surfaceImage, nagasa, f.view.dpr).texture?.source?.resource;
  if (e?.width ? m.yuka(e) : m.yuka(null)) { f.surfaceImage = null; f.surfaceVeil = false; }
}

/** 水のマスと、水の上で帯電している人を渡し、水のマスの印を隠す */
const kakushita = new WeakMap();
function mizu(ban, m, f, cam) {
  const v = ban.combatService.viewPayload(), ike = (v.placed ?? []).filter((p) => p.kind === 'zone' && p.name === MIZU), masu = ike.flatMap((p) => p.cells.map((c) => [c.x, c.y])); m.masu(masu);
  kiku(ban.combatService, m); m.yurui = !!ban.combatService.fx?.reduceFlash?.();
  const g = ban.tabletop.currentTable.gridSize, tai = [], koma = new Map(), ima = new Set(), hazure = v.offField ?? [];
  for (const k of ban.tabletop.characters) { if (k.location?.name !== 'table' || hazure.includes(k.identifier)) continue; const n = (k.size || 1) / 2, x = k.location.x / g + n, y = k.location.y / g + n; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = [Math.floor(x) + i, Math.floor(y) + j].join(); koma.set(c, Math.max(koma.get(c) ?? 0, !i && j === -1 ? 90 : [100, 6, 3][Math.abs(i) + Math.abs(j)])); } if ((v.statuses?.[k.identifier] ?? []).some((s) => (s.name ?? s).includes?.(DEN))) { tai.push([k.identifier, x, y]); ima.add(k.identifier); } else if (m.maeTai?.has(k.identifier)) m.den(x, y); }   // 帯電が爆ぜて消えた時は、そこから水に電流が走る
  m.maeTai = ima; m.tai(tai);
  // 《クオラス》の範囲が弾けた時は、突き立てたマス(範囲の真ん中)から走る。置いた人が倒れて消えた時は走らない
  const han = (v.placed ?? []).filter((p) => p.name === HANI && p.cells?.length); for (const [id, p] of m.maeHani ?? []) if (!han.some((q) => q.id === id) && v.phase === 'combat' && v.order?.includes(p.ownerId)) m.den(...['x', 'y'].map((k) => p.cells.reduce((n, c) => n + c[k], 0) / p.cells.length + .5)); m.maeHani = new Map(han.map((p) => [p.id, p]));
  if (!masu.length || !f.overlay?.shapes) return;
  // 名札は、水のマスの手前の縁に置く(マスの真ん中に置くと、1マスの水が名札で隠れる)。手前がどちらかは、盤の回し方で変わる
  const L = Math.hypot(cam.m[3], cam.m[4]) || 1, temae = [cam.m[3] / L, cam.m[4] / L].map((v) => Math.round(v * 12) / 12), yoru = (at) => [at[0] + temae[0] * g * .62, at[1] + temae[1] * g * .62, at[2]];
  const key = temae.join() + ike.map((p) => p.id).join() + masu.join(';') + [...koma].filter(([c]) => masu.some((q) => q.join() === c)).join(';'), mae = kakushita.get(f.overlay); if (mae?.key === key) { f.overlay = mae.o; return; }
  const ids = new Set(ike.map((p) => p.id)), aru = new Set(masu.map((c) => c.join())), ji = new Set(ike.map((p) => p.mark ?? '▒')), r = f.overlay;
  // 名札が駒に隠れる時(駒のマスと、その1つ奥)は、同じ水の、駒に隠れないマスへ寄せる。空きが無ければそのまま
  const aki = (at) => { const x = at[0] / g - .5, y = at[1] / g - .5, k = [Math.round(x), Math.round(y)].join(); if ((koma.get(k) ?? 0) < 90) return at; const omo = (c) => (koma.get(c.join()) ?? 0) + (c[0] - x) ** 2 + (c[1] - y) ** 2, c = (katamari(masu).find((l) => l.some((c) => c.join() === k)) ?? []).reduce((a, b) => (!a || omo(b) < omo(a) ? b : a), null); return c && omo(c) < 90 ? [(c[0] + .5) * g, (c[1] + .5) * g, at[2]] : at; };
  const shapes = r.shapes.flatMap((s) => {
    if (s.kind === 'poly' && ids.has(s.hitId)) { const { fill, stroke, ...n } = s; return [n]; }   // 形だけ残す(押して調べる所に使う)。塗りと点線は描かない
    if (s.kind !== 'label') return [s]; if (!s.bg) return ji.has(s.text) && aru.has([Math.floor(s.at[0] / g), Math.floor(s.at[1] / g)].join()) ? [] : [s];
    const i = s.text.indexOf(' '); return i > 0 && ji.has(s.text.slice(0, i)) && s.text.slice(i + 1).startsWith(MIZU) ? [{ ...s, at: yoru(aki(s.at)), text: s.text.slice(i + 1) }] : [s];
  }), o = { ...r, sig: r.sig + '水' + key, shapes };
  kakushita.set(r, { key, o }); f.overlay = o;
}

/** 操雷術の呪文が、水の上の人に当たった時に、水にも電流を走らせる。技の専用の演出は、自分で __nepUmi.mizu.den(x,y) を呼んでもよい(0.3秒以内の重なりは1つになる) */
function kiku(combat, m) {
  const fx = combat.fx; if (!fx?.dispatch || fx.__mizu) { if (fx) fx.__mizu = m; return; } fx.__mizu = m; const send = fx.dispatch; let denki = 0;
  fx.dispatch = function (item, t0, ...r) {
    try {
      const e = item.event, ima = performance.now(); if (e.kind === 'cast' && !e.secret) denki = DENKI.test([e.name, e.classes, e.school].join()) ? ima : 0;
      if (e.kind === 'hit' && e.toId && ima - denki < 6000) { const g = combat.tabletop.currentTable.gridSize, k = combat.objectStore.get(e.toId), n = (k?.size || 1) / 2; if (k?.location?.name === 'table') setTimeout(() => fx.__mizu?.den(k.location.x / g + n, k.location.y / g + n), Math.max(0, t0 + (item.impactMs ?? 0) - ima)); }
    } catch { /* 水の光が出ないだけ */ }
    return send.call(this, item, t0, ...r);
  };
}
const DENKI = /雷/;   // 系統の名(操雷術)で見分ける
