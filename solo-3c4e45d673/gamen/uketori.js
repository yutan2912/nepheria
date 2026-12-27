// 勝った報酬を、その人のキャラシに入れる。
//   呪文: 棚のキャラの魔導書に、名前を書き足す(アプリの受領書と同じ直し方)。
//   ギル: キャラシの所持金はサーバーの口座の残高なので、口座へ入れる。遊ぶ人が自分でできる取引は限られるので、運営が置いた「抽出戦闘の報酬」の倉庫から引き出す形にする。
// 入れられなかった分は報酬の記録(houshuu.js)に残り、次に始める画面か対戦を開いた時に、また入れる。
import { load, cls, obj, fn } from '../seki/mitsukeru.js';
import * as houshuu from './houshuu.js';

const SOUKO = { id: 'chuushutsu-houshuu', title: '抽出戦闘の報酬', gil: 999999999 };   // id は公開した後は変えない
const tana = async () => { const a = obj(await load('accounts'), 'libraryCharacter', 'putLibraryCharacter'); await a.ready(); return a; };
const kagi = (na, f) => (navigator.locks ? navigator.locks.request(na, f) : f());          // 2つのタブで同時に入れない
const mijikaku = (s) => [...String(s ?? '')].slice(0, 40).join('');

// ---------------------------------------------------------------- 呪文
let dougu = null;
/** キャラシ(xml)に呪文を書き足した写しを作る関数をそろえる。返す関数の答えは、もう書いてあれば { onaji }、書き足せれば { ok, xml }、できなければ null。欄には呪文の id が「、」で並び、新しい物は最後に付く */
const kakisoeru = () => (dougu ??= (async () => {
  const [sheet, ran, jisho, kakoi] = await Promise.all(['sheet', 'ran', 'jisho', 'kakoi'].map(load));
  await obj(jisho, 'ready', 'spells', 'items').ready();
  const akeru = fn(sheet, 1, '.parseXml(', '.owner=``'), shimeru = fn(sheet, '.instance.delete(', '.children'), matomeru = fn(sheet, '.toXml(),', 'reason:'), yomu = fn(ran, 'getFirstElementByName', '.value}`:``'), tasu = fn(ran, '[0];return '), jumon = Object.values(fn(jisho, '.spells(),')()), tsutsumu = fn(kakoi, 'finally');
  return (xml, id) => tsutsumu(() => { const g = akeru(xml); if (!g) return null; try { const mae = yomu(g, '呪文').trim(); if (!tasu(g, 'spell', id, jumon)) return null; return yomu(g, '呪文').split('、').at(-1) !== id || mae.endsWith(id) ? { onaji: true } : matomeru(g); } finally { shimeru(g); } });
})().catch((e) => { dougu = null; throw e; }));
/** そのキャラが、もうその呪文を覚えているか */
export async function oboeteiru(pcId, id) { const c = (await tana()).libraryCharacter(pcId); return !!c && !!(await kakisoeru())(c.xml, id)?.onaji; }
/** 1つの勝ちの呪文を、キャラの魔導書に書く。もう覚えていれば書かない。返すのは、覚えている状態になったか */
async function kaku(w) {
  const a = await tana(), tasu = await kakisoeru();
  return kagi('nepheria-hall-receipts', async () => {
    await a.refreshFromStorage(); const c = a.libraryCharacter(w.pcId); if (!c) return false;
    const r = tasu(c.xml, w.spell.id);
    if (r?.onaji) return true; if (!r?.ok) return false;
    // appliedReceiptIds に番号が増えると、部屋に出ている駒も、次に開いた時に新しいキャラシを受け取る
    return a.putLibraryCharacter({ ...c, xml: r.xml, rev: c.rev + 1, updatedAt: Date.now(), appliedReceiptIds: [...(c.appliedReceiptIds ?? []), 'cs-' + w.room].slice(-500) });
  });
}
/** まだ入れていない呪文を全部入れる。room を渡すと、その勝ちの分がどうなったかを返す: { ok, inai: そのキャラがもう棚にいない } */
export const jumon = (room) => kagi('nepheria-solo-jumon', async () => {
  for (const w of houshuu.mada('spell')) if (await kaku(w).catch((e) => { console.warn('[抽出戦闘] 呪文を魔導書に入れられなかった', e); return false; })) houshuu.shirusu(w.room, { spellAt: Date.now() });
  const w = houshuu.mada('spell').find((w) => w.room === room); return { ok: !w, inai: !!w && !(await tana()).libraryCharacter(w.pcId) };
});

// ---------------------------------------------------------------- ギル
let kouza = null;
/** サーバーと話す部品。画面の部品としては作らずに、アプリの話し方(署名、時計の直し、送り直し)だけを借りる */
async function sekai() {
  if (kouza) return kouza; const C = cls(await load('sekai'), 'refreshBalances', 'enterPcs'), kara = (v) => Object.assign(() => v, { set() {}, update() {} });
  return (kouza = Object.assign(Object.create(C.prototype), { depsOverride: sessionStorage.getItem('nepheria.lab') ? null : { fetch: (u, o) => fetch(u, { ...o, signal: AbortSignal.timeout(10000) }) }, link: kara({ state: 'ok' }), accounts: kara([]) }));
}
const hanasu = async (op, nakami, attempts = 2) => (await sekai()).call(op, nakami, { attempts, silent: true });
/** 前のキャラシの所持金を、先に口座へ移す。口座ができた後では、サーバーが引き継ぎを断るため。移し終えていなければ false */
async function hikitsugi(a, id) {
  if (a.legacyCarryDone && !a.library.some((c) => c.legacyCarry && !c.legacyCarry.sent)) return true;
  const C = cls(await load('hikitsugi'), 'migrate', 'sendPending'); await Object.assign(Object.create(C.prototype), { world: await sekai(), migrating: null, sending: null, portsOverride: null }).migrate();
  const c = a.libraryCharacter(id); return a.legacyCarryDone && !!c && !(c.legacyCarry && !c.legacyCarry.sent);
}
/** 1つの勝ちのギルを口座へ入れる。番号は勝ちごとに決まっていて、サーバーは同じ番号を二度は扱わないので、返事が届かなかった時も同じ番号で送り直せる。はっきり断られた時だけ、番号を次へ進める */
async function ireru(a, w, zandaka) {
  const c = a.libraryCharacter(w.pcId), name = mijikaku(c.name), n = w.n ?? 1;
  if (!(await hikitsugi(a, w.pcId))) return { ok: false, naze: '前のキャラシの所持金を、まだ口座へ移せていない', tomeru: true };
  if (!zandaka.has(w.pcId)) { const r = await hanasu('enter', { ownerName: a.current?.displayName ?? '', characters: [{ charId: w.pcId, name }] }); if (!r.ok) return { ok: false, naze: r.error.message, tomeru: true }; zandaka.set(w.pcId, r.value.accounts.find((x) => x.charId === w.pcId)?.gil ?? null); }
  const r = await hanasu('tx', { tx: { type: 'withdraw', requestId: `cs-${w.room}-${n}`, characterId: w.pcId, boardId: SOUKO.id, goods: { kind: 'gil', ref: '', name: 'ギル', qty: w.gil } }, decl: { name, items: {}, spells: [], engravings: [] } }, 3);
  if (r.ok) { const machi = !!r.value.result.pending; if (!r.value.replayed && !machi) zandaka.set(w.pcId, r.value.result.gil); houshuu.shirusu(w.room, { gilAt: Date.now(), ...(machi ? { machi } : {}) }); return { ok: true, machi }; }
  if (r.error.kind === 'rejected' && r.error.message.startsWith('処理済み')) { houshuu.shirusu(w.room, { gilAt: Date.now() }); return { ok: true }; }   // 前に送った時の返事だけが届かず、答えの控えが流れるほど後になった
  if (r.error.kind === 'rejected') houshuu.shirusu(w.room, { n: n + 1 });
  return { ok: false, naze: r.error.message, tomeru: r.error.kind !== 'rejected' };
}
/** まだ入れていないギルを全部入れる。room を渡すと、その勝ちの分がどうなったかを返す: { ok, inai: そのキャラがもう棚にいない, machi: KPの承認待ち, zandaka: 入った後の所持金(分からなければ null) } */
export const gil = (room) => kagi('nepheria-solo-gil', async () => {
  const a = await tana(), kore = houshuu.mada('gil').find((w) => w.room === room), l = houshuu.mada('gil').filter((w) => a.libraryCharacter(w.pcId)).sort((x, y) => (y.room === room) - (x.room === room)), zandaka = new Map(); let kotae = { ok: !kore };
  for (const w of l) { const r = await ireru(a, w, zandaka).catch((e) => ({ ok: false, naze: String(e), tomeru: true })); if (w.room === room) kotae = r; if (!r.ok) console.warn('[抽出戦闘] 報酬のギルを、まだ口座に入れられない: ' + r.naze); if (r.tomeru) break; }
  return { ok: kotae.ok, inai: !!kore && !a.libraryCharacter(kore.pcId), machi: !!kotae.machi, zandaka: zandaka.get(kore?.pcId) ?? null };
});

/** 残っている分を全部入れる。始める画面と、対戦の頁の始めに呼ぶ */
export async function nokori() { const [g, s] = ['gil', 'spell'].map((k) => houshuu.mada(k).length); if (s) await jumon().catch(console.error); if (g) await gil().catch(console.error); return g + s > 0; }

// ---------------------------------------------------------------- 運営だけ: 倉庫を置く
const ATTA = 'nepheria.solo.souko';   // この端末で倉庫を置いた事があるか
const aruka = (places) => places.some((p) => p.boards.some((x) => x.id === SOUKO.id));
/** 倉庫があるか。運営でない人と、つながらない時は null */
export async function soukoAru() {
  const a = await tana(); if (!a.current || !fn(await load('unei'), '.setItem(', '.removeItem(', '===`me`&&')(null, a.current.publicId)) return null;   // 運営のアカウントかは、アプリがこの端末に残した印で先に見る(遊ぶ人の分まで問い合わせないため)
  const r = await hanasu('adminWorld', {}); return r.ok ? aruka(r.value.world.places) : null;
}
/** 倉庫を置く。塵芥にもショップにも出ない所にするため、今ある店の中に板を1枚足す。返すのは、置けたか */
export async function soukoOku() {
  const r = await hanasu('adminWorld', {}); if (!r.ok) return { ok: false, naze: r.error.message }; const base = r.value.world.places; if (aruka(base)) return { ok: true };
  const mise = (p) => p.boards.some((x) => ['shop', 'gacha'].includes(x.kind)), l = base.filter((p) => p.id !== 'seed-jinkai' && p.status === 'open' && p.start === null && p.end === null && p.settings.vaultPolicy === 'free' && p.settings.limitGil === null && mise(p) && !p.boards.some((x) => x.kind === 'vault')), p = l.find((x) => !x.id.startsWith('seed-')) ?? l[0]; if (!p) return { ok: false, naze: '倉庫を置ける店がありません' };
  const s = await hanasu('adminSavePlaces', { base, draft: base.map((x) => (x === p ? { ...x, boards: [...x.boards, { kind: 'vault', id: SOUKO.id, title: SOUKO.title, needsKp: false, gil: SOUKO.gil, contents: [], pending: [], withdrawn: {} }] } : x)) }, 1);
  if (s.ok) try { localStorage.setItem(ATTA, '1'); } catch { /* 印が無くても、次に押せばよい */ } return s.ok ? { ok: true } : { ok: false, naze: s.error.message };
}
/** 前に置いた倉庫が、店の入れ直しで消えていたら置き直す。返すのは soukoAru と同じ */
export async function soukoMiru() { const r = await soukoAru(); if (r !== false || !localStorage.getItem(ATTA)) return r; return (await soukoOku()).ok; }
