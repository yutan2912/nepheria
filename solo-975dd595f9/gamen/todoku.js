// 射程の色と「歩いてから攻める」を、遊ぶ人の画面でも働かせる。
// 盤の中の状態(rulesState)は、アプリの元の作りではKPの画面にしか渡らない。そのため遊ぶ人の画面では、今届くマスの緑と、歩けば届くマスの黄色が出ず、
// 黄色の敵を押すと歩いてから攻める働き(アプリに元から在る)も動かなかった。抽出戦闘は相手の値を開示する決まりなので、
// この2つの部品にだけ、裏のKP役が持つ状態を渡す。ほかの部品には渡さない。
// 招かれた人の画面には裏のKP役が居ないので、今までどおり(届かない敵に重ねると「射程外」と出る)。
import { fn, load } from '../seki/mitsukeru.js';

const HEN = [[0, -1, 0, 0, 1, 0], [1, 0, 1, 0, 1, 1], [0, 1, 1, 1, 0, 1], [-1, 0, 0, 1, 0, 0]], MIDORI = 0x4ade80, KI = 0xfacc15;   // 隣のマス、辺の両端
/** 範囲のふちにだけ線を引く */
const fuchi = (out, cells, t, color, width) => { const aru = new Set(cells.map((c) => c.x + ',' + c.y)); for (const c of cells) for (const [dx, dy, x, y, x2, y2] of HEN) if (!aru.has(c.x + dx + ',' + (c.y + dy))) out.push({ kind: 'poly', closed: false, pts: [[(c.x + x) * t, (c.y + y) * t, 0], [(c.x + x2) * t, (c.y + y2) * t, 0]], stroke: { color, alpha: 0.95, width } }); };
/** ごく薄い色を敷く。横に続くマスは1枚にまとめる */
const usui = (out, cells, t, color, alpha) => { const gyou = new Map(); for (const c of cells) gyou.set(c.y, [...gyou.get(c.y) ?? [], c.x]); for (const [y, xs] of gyou) { xs.sort((a, b) => a - b); for (let i = 0, j; i < xs.length; i = j + 1) { j = i; while (xs[j + 1] === xs[j] + 1) j++; const a = xs[i] * t, b = (xs[j] + 1) * t; out.push({ kind: 'poly', closed: true, pts: [[a, y * t, 0], [b, y * t, 0], [b, (y + 1) * t, 0], [a, (y + 1) * t, 0]], fill: { color, alpha } }); } } };
/** 今届くマス(緑)と、歩けば届くマス(黄色)。元はマスを1つずつ塗りつぶすので、射程の長い呪文では盤も駒も見えなくなる。ふちの線と、ごく薄い色だけにする */
function nuru(out, ima, aruku, t) { usui(out, aruku, t, KI, 0.07); usui(out, ima, t, MIDORI, 0.1); if (aruku.length) fuchi(out, [...ima, ...aruku], t, KI, 2); fuchi(out, ima, t, MIDORI, 2.5); }

/** 歩けば届く敵を押したら、歩いてから唱える(通常攻撃の「移動してから攻撃」の、呪文の分)。C は呪文を唱える部品のクラス。
 *  敵を1体だけ選ぶ呪文に限る。行き先は攻撃と同じ決まり(機会攻撃を受けない所を先に、その中で一番近い所)で選び、受けずに行ける所が無い時は、今までどおり「移動すれば届く」と出すだけにする */
export async function aruiteTonaeru(C, { combat, state }) {
  const saki = fn(await load('hani'), '移動しても届きません'), P = C.prototype, { invalidReason, toggleInSlot } = P, naka = new WeakSet();
  if (!invalidReason || !toggleInSlot) return;
  const hitori = (form) => { const n = form.spec(); return form.slot() === 'targets' && (n.targetKind ?? 'single') === 'single' && n.targetCount === 1 && n.chainWithin === undefined && !n.modes?.length && n.rangeCells > 0 && !form.responding(); };
  // 行き先は、攻撃の部品に数えさせる。呪文と同じ射程の武器を持っている事にした写しを渡す
  const iku = (form, id) => {
    if (!form.hintOf(id).yellow || !hitori(form)) return null; const s = state(), me = form.character().identifier, a = s?.actors[me]; if (!a) return null;
    const w = { id: 'jumon', name: '', skill: '', damageDice: '0', pierce: 0, range: form.spec().rangeCells + (form.rangeBonus?.() ?? 0), kind: 'magic' }, r = saki({ ...s, actors: { ...s.actors, [me]: { ...a, weapons: [...a.weapons, w] } } }, me, w, id)?.best;
    return r && !r.opportunity.length ? r : null;
  };
  // 重ねた時の字は、呪文の名とMPだけなので、歩く時はそう書き添える
  let ima = null; const soeru = (form) => { ima = form; const aim = form.aim; if (!aim || aim.nepSoe) return; aim.nepSoe = true; const start = aim.start; aim.start = function (o) { const pv = o?.preview; return start.call(this, o?.owner === 'spell' && pv ? { ...o, preview: (id) => pv(id) + (ima?.hintOf(id)?.yellow ? ' / 移動すれば届く' : '') } : o); }; };
  P.invalidReason = function (e) { const r = invalidReason.call(this, e); try { soeru(this); return r && iku(this, e.identifier) ? '' : r; } catch (x) { console.warn('[抽出戦闘] 歩いて唱える', x); return r; } };
  P.toggleInSlot = function (slot, id) {
    let r = null; try { r = slot === 'targets' && !naka.has(this) && !this.targets().includes(id) ? iku(this, id) : null; } catch (x) { console.warn('[抽出戦闘] 歩いて唱える', x); }
    if (!r) return naka.has(this) ? undefined : toggleInSlot.call(this, slot, id);
    const form = this, me = form.character().identifier; naka.add(form); combat.submitMove(me, r.dest.x, r.dest.y); globalThis.__nepSoloPage?.aruku?.say(`${combat.objectStore.get(id)?.name ?? '敵'}へ移動して唱えます(移動 ${r.cost.toFixed(1)}マス)`);
    (async () => {
      for (const t0 = performance.now(); performance.now() - t0 < 9000;) {
        await new Promise((ok) => setTimeout(ok, 120)); const s = state(), a = s?.actors[me]; if (!a || !form.host.nativeElement.isConnected) return;
        // 歩き終わり、途中で起きた事(潮溜まり、機会攻撃など)が全部片付いてから唱える。途中で構えが解けたら、唱えない
        if (a.pos.x === r.dest.x && a.pos.y === r.dest.y && !s.flow?.pendingMove && !s.stack.items.length && !s.stack.window && !s.pendingChoice && !combat.walking.size) { const h = form.hintOf(id); if (!h.dim && !h.yellow) { toggleInSlot.call(form, slot, id); return; } }
      }
    })().catch((x) => console.warn('[抽出戦闘] 歩いて唱える', x)).finally(() => naka.delete(form));
  };
}

export function todoku({ combat, back, hani, aruku }) {
  if (!hani || !aruku) return false;
  // combat の中の物を読むと、状態が変わるたびに、呼んだ部品が自分で数え直す
  const jotai = () => { combat.publicPayload(); if (!combat.isInCombat()) return null; try { const k = back()?.combat; return k?.isInCombat() ? k.freshState() : null; } catch { return null; } };
  // 攻撃に添える選択(足を止める以外のルーン、賭けの一撃)は、歩いてから攻める時に落ちてしまうので、押した時の物を覚えて添える
  let soe = null;
  const erabi = () => { const on = [...document.querySelectorAll('[data-testid^="nepheria-weapon-rune-"],[data-testid^="nepheria-weapon-heavy-swing-toggle"]')].filter((e) => e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-checked') === 'true' || e.checked).map((e) => e.dataset.testid), r = on.filter((k) => k.startsWith('nepheria-weapon-rune-')).map((k) => k.slice(21)).filter((k) => k !== 'move'); return { rune: r.length ? r : undefined, kake: on.some((k) => k.includes('heavy-swing')) || undefined }; };
  hani.combat = { rulesState: jotai };
  // 元は裏の作業者に数えさせて、後から届く。それだと、呪文を構えた瞬間に決まる「射程外」の文が古いまま残るので、その場で数える(1回 数ms〜数十ms)
  hani.compute = { latest: (_a, _b, _c, kazoeru) => kazoeru() };
  for (const k of ['showAttack', 'showSpell']) { const moto = hani[k]; hani[k] = function (...a) { const mae = this.session(); moto.apply(this, a); const ima = this.session(); if (ima !== mae) this.recompute(ima, jotai()); }; }   // 構えが変わった時だけ。いつも数えると、数えるたびに画面が構え直して終わらない
  globalThis.__nepHani = nuru;   // 盤の色の描き方(naoshi.mjs がここを呼ぶ)
  aruku.combat = { rulesState: jotai, submitMove: (...a) => combat.submitMove(...a), submitAttack: (hito, teki, buki, waza) => combat.submitAttack(hito, teki, buki, waza, undefined, soe?.rune, soe?.kake) };
  // 送った移動が済んだかを、部品は「KPだけが持つ状態」の版の番号で見る。この画面には無いので、みんなに見える状態が変わった回数で答える
  const oc = aruku.objectChange; let mae = null, kai = 0;
  aruku.objectChange = { versionOf: (id) => (id === 'NepheriaCombatState' ? () => { const p = combat.publicPayload(); if (p !== mae) { mae = p; kai++; } return kai; } : oc.versionOf(id)) };
  const open = aruku.open; aruku.open = function (...a) { soe = erabi(); return open.apply(this, a); };
  return true;
}
