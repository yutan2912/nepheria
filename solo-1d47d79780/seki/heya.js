// 部屋の名と、対戦の記録(設計3-1)の読み書き。表と裏の両方の頁が使う
const params = new URLSearchParams(location.hash.slice(1));
/** 開いた時の部屋。頁の中で # が変わる時は、本体が必ず読み込み直すので、始めの値だけでよい */
export const ROOM = params.get('room') ?? params.get('join') ?? '';
export const isSolo = () => /^solo[a-z0-9]{12}$/.test(ROOM);
/** 招かれた人の頁(#join=<部屋>&kyaku=1&pc=<キャラのid>&…)か。裏の頁を持たず、部屋を立てた人の門(mon.js)へつなぐ。立てた人が開いた時は、記録があるので違う */
export const isKyaku = () => isSolo() && params.has('kyaku') && !readRecord();
/** # に書いてある物(pc、foe、level) */
export const shirushi = (k) => params.get(k);
/** 招待の席の数。記録の tomo の中の { v: 'hito' }。無ければ 0 で、これまでの1人の対戦と同じ */
export const kyakuSeki = (r) => (Array.isArray(r?.tomo) ? Math.min(3, r.tomo.filter((x) => x?.v === 'hito').length) : 0);
/** 招待のリンク。開くと始める画面(gamen/hajime.js)が、連れていくキャラを選ばせる */
export const shoutai = (r) => new URL('../../solo.html', import.meta.url).href + '#sanka=' + r.room + '&foe=' + encodeURIComponent(r.foe) + (r.level ? '&level=' + encodeURIComponent(r.level) : '');
/** 招かれた人が、キャラを選んだ後に開く頁の # */
export const sankaSaki = ({ room, pcId, foe, level }) => '#join=' + room + '&kyaku=1&pc=' + encodeURIComponent(pcId) + (foe ? '&foe=' + encodeURIComponent(foe) : '') + (level ? '&level=' + encodeURIComponent(level) : '');
export const PRE = 'nepheria.solo.v1.';
// 裏の頁の localStorage は shim が分けている。記録は表の頁の側に置くので、元の方を使う
const store = () => globalThis.__nativeLocalStorage ?? localStorage;

export function readRecord(room = ROOM) {
  try {
    const r = JSON.parse(store().getItem(PRE + room) ?? 'null');
    return r?.v === 1 && r.room === room && typeof r.pcId === 'string' && typeof r.foe === 'string' ? r : null;
  } catch { return null; }
}
export function writeRecord(r) { try { store().setItem(PRE + r.room, JSON.stringify(r)); } catch {} return r; }
export function patchRecord(patch, room = ROOM) { const r = readRecord(room); return r ? writeRecord({ ...r, ...patch }) : null; }
/** 本体の「参加した部屋」の一覧から、抽出戦闘の部屋を外す。残っていると、普通の頁から押した時に、もう無い相手を探し続ける */
export function katazukeru() { const K = 'nepheria.joinedRooms'; try { const l = JSON.parse(localStorage.getItem(K) ?? '[]'), n = l.filter((x) => !/^solo[a-z0-9]{12}$/.test(x?.id)); if (n.length < l.length) localStorage.setItem(K, JSON.stringify(n)); } catch { /* 一覧に残るだけ */ } }
export function removeRecord(room) { try { store().removeItem(PRE + room); store().removeItem(KAKI + room); store().removeItem(UTSU + room); } catch {} }
// 連れていくPCの、選んだ時の写し { 札の番号: { name, at, npc, moto, xml } }。始める画面がサーバーから読んだ新しい構成を、裏の頁へ渡す(nakama.js)。部屋の記録と一緒に消える
const UTSU = 'nepheria.solo.utsushi.';
export function readUtsushi(room = ROOM) { try { const o = JSON.parse(store().getItem(UTSU + room) ?? '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } }
/** 書けなければ例外 */
export function writeUtsushi(o, room = ROOM) { store().setItem(UTSU + room, JSON.stringify(o)); }
// 1手の結果の書き留め。見せる前にここへ書き、部屋の保存が済んだら消す。間に閉じられても、見せた結果は無かった事にならない
const KAKI = 'nepheria.solo.kaki.';
export function readKaki(room = ROOM) { try { const l = JSON.parse(store().getItem(KAKI + room) ?? '[]'); return Array.isArray(l) ? l : []; } catch { return []; } }
/** 書けない時は、古い書き留めを残さない(残すと、後で古い場面に戻ってしまう) */
export function writeKaki(list, room = ROOM) { const s = store(); try { if (list.length) return s.setItem(KAKI + room, JSON.stringify(list)); } catch {} try { s.removeItem(KAKI + room); } catch {} }
// 招かれた人の端末の控え { 部屋: { pcId, foe, level, sen: 戦闘に入ったか, at } }。頁を読み直した時に、待合を出さずに盤へ戻るため
const KYAKU = 'nepheria.solo.kyaku';
const hikaeAll = () => { try { return JSON.parse(store().getItem(KYAKU) ?? '{}') ?? {}; } catch { return {}; } };
export const hikae = (room = ROOM) => hikaeAll()[room] ?? null;
export function hikaeru(v, room = ROOM) { const all = hikaeAll(); all[room] = { ...all[room], ...v, at: Date.now() }; try { store().setItem(KYAKU, JSON.stringify(Object.fromEntries(Object.entries(all).sort((a, b) => b[1].at - a[1].at).slice(0, 12)))); } catch { /* 書けなければ、読み直した時に待合が出るだけ */ } }
export function listRecords() {
  const s = store(), out = [];
  for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k?.startsWith(PRE)) { const r = readRecord(k.slice(PRE.length)); if (r) out.push(r); } }
  return out.sort((a, b) => b.createdAt - a.createdAt);
}
export function newRoom() {
  const c = 'abcdefghijklmnopqrstuvwxyz0123456789', a = crypto.getRandomValues(new Uint8Array(12));
  return 'solo' + [...a].map((n) => c[n % 36]).join('');
}
/** 自分のキャラもAIに任せる対戦か。遊ぶ人の駒は置かない。自分のキャラは、ほかの参加者のPCと同じ道(写しから作る、持ち主の無い駒)で出す。報酬は無い */
export const makase = (r) => r?.makase === true;
/** その時の、自分の写しの番号。部屋に置く写し(nakama.js)の鍵になる */
export const JIBUN = 'jibun';
/** 連れていくキャラ。今の画面は1人だけ選ぶが、記録に pcIds があれば何人でも出す。AIに任せる対戦では、誰も出さない */
export const pcIds = (r) => (makase(r) ? [] : Array.isArray(r?.pcIds) && r.pcIds.length ? r.pcIds : [r.pcId]);
export const lockName = (room) => 'nepheria-solo:' + room;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** この部屋の鍵を取る。同じ対戦を2つのタブで動かさないため。先に開いた方だけが動く */
export async function toru(name) {
  if (!navigator.locks) return true;
  const take = () => new Promise((ok) => navigator.locks.request(name, { ifAvailable: true }, (l) => { ok(!!l); return l ? new Promise(() => {}) : undefined; }).catch(() => ok(true)));
  // 読み込み直した直後は、前の頁の鍵がまだ外れていない事がある
  for (let i = 0; i < 12; i++) { if (await take()) return true; await sleep(200); }
  return false;
}
/** 真になるまで待つ。時間切れなら null */
export async function until(f, ms, every = 50) {
  for (const t = performance.now(); performance.now() - t < ms;) { let v = null; try { v = await f(); } catch {} if (v) return v; await sleep(every); }
  return null;
}
