// 盤に残る絵(石柱、水源、待宵)。技の絵が終わった所から、同じ絵で続く。絵は VFX支部の合格品(残る絵/)で、waza/ の n-*.webp
//  ・石柱は駒と同じ層に、足元の奥行きの順で立てる。後ろに人が立つと、柱の上の方だけが透ける絵に替える。水源と待宵は、床の上、駒の下に敷く
//  ・絵を出した物の印は、塗りと記号を消し、名札を手前の縁へ寄せる(絵と字を重ねないため)
//  ・絵が届かない時や、盤の作りが変わった時は、何もしない(今までの印だけになる)
import * as ban from './ban.js';
import { WAZA } from './waza-basho.js';
// haba は絵の中での1マスの横幅(px)、ashi はマスの真ん中が来る点。大きさは 試す/enshutsu/nokoru-utsusu.mjs と合わせる
const E = { 石: { w: 217, h: 261, ashi: [101.5, 186.2], haba: 148 }, 水: { f: 'n-mizu.webp', w: 162, h: 144, ashi: [80.65, 84], haba: 103.3, yoko: 10, koma: 60, fps: 15 }, 待: { f: 'n-machi.webp', w: 167, h: 185, ashi: [84.2, 124.9], haba: 103.4, yoko: 10, koma: 72, fps: 12 } };
export const SHU = { 地の骨格: '石', 湧き水: '水', 待宵: '待' };
const now = () => performance.now();

/** kakusu(x, y) そのマスの絵を、技の方で描いている間か   yoi() 絵を出してよいPCか */
export function nokoru({ combat, kakusu, yoi }) {
  const aru = new Map(), zai = new Map(); let dame = false, tokei = 0, kaki = 0, cell = 50, tsunaida = null; const me = { aru, zai };
  const yameru = (e) => { dame = true; for (const o of aru.values()) o.dai?.destroy?.({ children: true }); aru.clear(); clearInterval(tokei); tokei = 0; console.warn('[抽出戦闘] 盤に残る絵をやめて、今までの印に戻す', e); };
  const e1 = async (f) => { const m = new Image(); m.src = new URL(WAZA + f, import.meta.url).href; await m.decode(); return m; };
  /** 絵を読む。1度だけ */
  me.yobu = (shu) => { if (!E[shu] || zai.has(shu)) return; zai.set(shu, null); (async () => {
    const P = ban.scene()?.pixi; if (!P) { zai.delete(shu); return; } const tex = (m, f) => { const t = P.Texture.from(m); if (t.source) t.source.autoGenerateMipmaps = true; return f ? f(t) : t; };
    if (shu === '石') zai.set(shu, await Promise.all([1, 2, 3].flatMap((i) => ['', 'a', 't'].map((k) => e1(`n-ishi${i}${k}.webp`)))).then((l) => l.map((m) => tex(m))));
    else { const { f, w, h, yoko, koma } = E[shu]; zai.set(shu, tex(await e1(f), (t) => Array.from({ length: koma }, (_, i) => new P.Texture({ source: t.source, frame: new P.Rectangle((i % yoko) * w, Math.floor(i / yoko) * h, w, h) })))); }
    ban.egakinaosu();
  })().catch(yameru); };
  /** 今、盤に在る物 */
  const ima = () => { const v = combat.viewPayload?.() ?? {}, l = []; for (const p of v.placed ?? []) { const c = p.cells?.[0], shu = p.kind === 'construct' && /石柱/.test(p.name) ? '石' : p.kind === 'zone' && p.name === '待宵' ? '待' : ''; if (c && shu) l.push([p.id, shu, c.x, c.y, p.name]); } for (const a of v.anchors ?? []) if (/水源/.test(a.name)) l.push(['水' + a.id, '水', a.x, a.y, a.name]); return l; };
  const hako = (s, shu, id) => { const P = s.pixi, D = E[shu], d = new P.Container(), ita = (t) => { const q = new P.Sprite(t); q.anchor.set(D.ashi[0] / D.w, D.ashi[1] / D.h); d.addChild(q); return q; }; d.alpha = 0; d.eventMode = 'none'; const z = zai.get(shu); let n = 0; for (const c of String(id)) n = (n * 31 + c.charCodeAt(0)) >>> 0; (shu === '石' ? s.pieceLayer : s.floorObjectLayer).addChild(d); return { dai: d, ita: shu === '石' ? [0, 1, 2].map((k) => ita(z[(n % 3) * 3 + k])) : [ita(z[0])] }; };
  /** 盤が1枚描く直前に、置き場所・奥行き・濃さ・動きを合わせる */
  function soroeru(s) {
    const t = now(); kaki = t; for (const [id, o] of aru) {
      if (o.owari && (kakusu(o.x, o.y) || t - o.owari > 1100 || !o.dai)) { o.dai?.destroy({ children: true }); aru.delete(id); continue; }
      if (!o.dai) { if (!zai.get(o.shu)) continue; Object.assign(o, hako(s, o.shu, id)); }
      const c = cell, [u, v] = [(o.x + .5) * c, (o.y + .5) * c], p = s.projectPoint(u, v, 0), a = s.projectPoint(u - c / 2, v, 0), b = s.projectPoint(u + c / 2, v, 0); if (!p || !a || !b) continue;
      const kaku = kakusu(o.x, o.y); if (kaku) { o.kakureta = true; o.koi = 0; } else if (o.owari) o.koi = Math.max(0, 1 - Math.max(0, t - o.owari - 600) / 500); else if (o.kakureta) o.koi = 1; else o.koi = Math.min(1, Math.max(0, t - o.deta - 400) / 300);   // 技から受け継ぐ時は、その場ではっきり出す。技が流れない時は、ゆっくり出す
      const d = o.dai; d.visible = o.koi > 0; d.alpha = o.koi; d.position.set(p.x, p.y); d.scale.set(Math.hypot(b.x - a.x, b.y - a.y) / E[o.shu].haba); d.zIndex = p.y - .5;
      if (o.shu === '石') { const ushiro = [...s.pieces.values()].some((q) => { const f = q.layout?.foot, w = Math.hypot(b.x - a.x, b.y - a.y); return f && !q.held && Math.abs(f.x - p.x) < w * .7 && f.y < p.y - 2 && f.y > p.y - w * 1.7; }), iki = .5 - .5 * Math.cos((t / 6000 + (o.x + o.y) * .13) * Math.PI * 2); o.ita[2].visible = ushiro; o.ita[0].visible = !ushiro; o.ita[1].visible = !ushiro; o.ita[1].alpha = iki; }
      else { const D = E[o.shu], z = zai.get(o.shu); o.ita[0].texture = z[Math.floor((t - o.deta) / 1000 * D.fps) % D.koma]; }
    }
    if (aru.size && !tokei) tokei = setInterval(() => { if (!aru.size || dame) { clearInterval(tokei); tokei = 0; return; } if (!document.hidden && now() - kaki > 70) ban.scene()?.render?.(); }, 80); else if (!aru.size && tokei) { clearInterval(tokei); tokei = 0; }   // 番の人の輪が脈打っている間は、盤が自分で描き直しているので、上乗せしない
  }
  const tsunagu = (s) => { if (tsunaida === s || !s?.pieceLayer?.addChild || !s.floorObjectLayer?.addChild || !s.render) return; tsunaida = s; for (const o of aru.values()) o.dai = null; const moto = s.render; s.render = function (...a) { if (!dame && aru.size) try { soroeru(this); } catch (e) { yameru(e); } return moto.apply(this, a); }; };
  // 印の直し。元の並びを書き換えず、写しを渡す
  const mae = new WeakMap();
  function shirushi(f, s) {
    const r = f.overlay, l = [...aru.values()].filter((o) => o.dai && !o.owari); if (!r?.shapes || !l.length) return; const g = cell, q = s.projectPoint(g, g, 0), i = s.projectPoint(g * 2, g, 0), j = s.projectPoint(g, g * 2, 0); if (!q || !i || !j) return;
    const n = Math.hypot(i.y - q.y, j.y - q.y) || 1, te = [(i.y - q.y) / n, (j.y - q.y) / n].map((v) => Math.round(v * 12) / 12), key = te.join() + l.map((o) => o.id + o.x + ',' + o.y).join(), m = mae.get(r); if (m?.key === key) { f.overlay = m.o; return; }
    // 消すのは、その物の印だけ。同じマスに重なる、動ける範囲や狙いの色には触らない
    const ids = new Set(l.map((o) => o.id)), masu = new Map(l.map((o) => [o.x + ',' + o.y, o])), no = (z) => (z?.kind === 'label' && z.bg ? masu.get(Math.floor(z.at[0] / g) + ',' + Math.floor(z.at[1] / g)) : null), kore = (z) => { const o = no(z); return o && z.text.includes(o.na) ? o : null; }, o = { ...r, sig: r.sig + '残' + key, shapes: r.shapes.flatMap((z, n, L) => {
      if (z.kind === 'poly') { if (ids.has(z.hitId)) { const { fill, stroke, ...k } = z; return [k]; } return !z.hitId && /^◎ /.test(L[n + 1]?.text ?? '') && kore(L[n + 1])?.shu === '水' ? [] : [z]; }   // 水源のマスの色は、名札のすぐ前に並んでいる
      return kore(z) ? [{ ...z, at: [z.at[0] + te[0] * g * .66, z.at[1] + te[1] * g * .66, z.at[2]], text: z.text.replace(/^[◎▒] /, '') }] : [z];
    }) }; mae.set(r, { key, o }); f.overlay = o;
  }
  ban.ato.push((f) => {
    if (dame) return; try {
      const s = ban.scene(); if (!s?.pc) return; cell = f.grid?.cell || 50; tsunagu(s); const l = yoi() ? ima() : [], t = now(), ids = new Set(l.map((x) => x[0]));
      for (const [id, shu, x, y, na] of l) { const o = aru.get(id); if (o && !o.owari && o.x === x && o.y === y) continue; o?.dai?.destroy({ children: true }); me.yobu(shu); aru.set(id, { id, shu, x, y, na, deta: t, koi: 0, dai: null, ita: [] }); }
      for (const [id, o] of aru) if (!ids.has(id) && !o.owari) o.owari = t; if (aru.size) shirushi(f, s);
    } catch (e) { yameru(e); }
  }); return me;
}
