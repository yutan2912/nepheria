// 提出しているキャラシの写しを、記録のサーバー(記録の受け口/)へ送る。抽出戦闘で味方に出すPCを、今の構成にしておくため。ホームに読まれ(gamen/iriguchi.js)、そこから開いた部屋でも動き続ける。
//   持ち主のブラウザ: アプリが提出を口座のサーバーへ送り終えた後に、同じ中身から写しを作って送る。共有をやめたら引っ込める
//   運営のブラウザ: アプリが提出の一覧を読んだ後に、今の一覧を知らせる(載っている提出だけが写しを置ける)。写しが無い人や古い人の分は、代わりに送る
// 写しは戦うのに要る所だけ(usumeru.js)。送るたびに、アプリの身分証の鍵で署名を付ける。鍵はアプリの外へ出ない。アプリの動きは変えない。ここが失敗しても、アプリは元のまま
import { KIROKU } from '../basho.js';
import { load, cls, obj, fn } from './mitsukeru.js';
import { tsukuru, yomu, namae, hex, shirushi, shimatta, KATA, tsureKagi } from './usumeru.js';
import { sonaeru, shimaiNuki, kokai } from './kirikae.js';
import * as yaku from '../atama/yaku.js';
import * as genri from '../atama/genri-kotoba.js';
import * as jiku from '../atama/sabukon.js';

const HIKAE = 'nepheria.utsushi.v1:', APURI = 'nepheria.kpsub.v1:';     // 自分の控えと、アプリの共有の控え(どちらも後ろに公開の番号の頭10字)
const FUN = 60e3, OSO = 3000, SOKU = 250, saki = KIROKU ? new URL(KIROKU).host : '';
/** 送った様子が変わった時に、頁へ流れる出来事 */
export const KAWATTA = 'nepheria-utsushi';
export const kagiOf = (code) => hex('nepheria-utsushi/' + code);
/** 練習の画面(模擬の口座)で動いているか。練習は、ホームを開いた後からも始まるので、送る前に毎回見る。手元の試しだけは、模擬の口座のまま送る */
const renshu = () => { try { return !!sessionStorage.getItem('nepheria.lab') && !/^http:\/\/127\.0\.0\.1:/.test(KIROKU); } catch { return false; } };
let ichido = (f) => { let p = null; return () => (p ??= f().catch((e) => { p = null; throw e; })); };
const tana = ichido(async () => { const a = obj(await load('accounts'), 'libraryCharacter', 'putLibraryCharacter'); await a.ready(); return a; });
const kokaiNo = ichido(() => kokai({ load, obj, fn })), kirikaeNo = ichido(() => sonaeru({ load, cls, obj, fn })), nukuNo = ichido(() => shimaiNuki({ load, obj, fn }));
/** 出さない人の印。名前は公開する物に書かないので、一方向に作った印で持つ。読めない時は例外にする(空として進むと、出さない人の写しと名前がサーバーへ届く) */
const dasanai = ichido(async () => { const r = await fetch(new URL('../nakama/ichiran.json', import.meta.url)), l = r.ok ? (await r.json()).dasanai : null; if (!Array.isArray(l)) throw new Error('出さない人の一覧が読めない ' + r.status); return new Set(l); });

// ---------------------------------------------------------------- 控え { okutta: { k: { ver, kata, tsukuri, t: 届いた時刻, dame: 届いていない訳 } か { machi } か、その両方 }, yameta: { k: やめた時刻 }, naze }。machi: この時刻まで、もう1度送らない
// tsukuri: 送った写しの作り方の番号(KATA)。kata は、公開の前から開いたままの古いタブが見る欄で、いつも 1 にしておく。違う数にすると、古いタブが送り直し、それを見たこちらも送り直す、がずっと続く
const mono = (v) => (v && typeof v === 'object' ? v : {});
const hikae = (id) => { let o = null; try { o = JSON.parse(localStorage.getItem(HIKAE + id.slice(0, 10))); } catch { /* 壊れていたら、初めから */ } return { ...mono(o), okutta: mono(o?.okutta), yameta: mono(o?.yameta) }; };
const kaku = (id, f) => { try { const o = hikae(id); f(o); const l = Object.entries(o.okutta); if (l.length > 120) o.okutta = Object.fromEntries(l.slice(-120)); localStorage.setItem(HIKAE + id.slice(0, 10), JSON.stringify(o)); } catch { /* 次に開いた時に、もう1度送るだけ */ } };
const shirusu = (id, k, v, naze = '') => { kaku(id, (o) => { if (v) o.okutta[k] = v; else delete o.okutta[k]; o.naze = naze && `${new Date().toISOString()} ${naze}`; }); dispatchEvent(new Event(KAWATTA)); };

// ---------------------------------------------------------------- 送る
async function tanomu(op, k, nakami) {
  const m = (await tana()).current; if (!m) return { naze: 'mibun' }; const n = JSON.stringify(nakami), ts = Date.now();
  const sig = await m.signShareMessage(`nepheria-share/utsushi-v1\n${saki}\n${op}\n${k}\n${m.publicId}\n${ts}\n${await hex(n)}`);
  // keepalive: 保存してすぐに頁を閉じても、最後まで送る(ブラウザの決まりで、64KBまでの時だけ使える)
  const body = JSON.stringify({ v: 1, op, k, who: m.publicId, jwk: m.publicJwk, ts, nakami: n, sig });
  try { const r = await fetch(KIROKU + '/utsushi', { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000), keepalive: new Blob([body]).size < 60e3, body }); return await r.json(); } catch (e) { return { naze: 'tsunagaranai', wake: String(e) }; }
}
/** 写しを作るのに要る物。読めない時は例外(シートのせいではないので、後でもう1度作る)。付け替えの部品だけは、無くても作れる */
const sonae = async (xml) => ({ dame: await dasanai(), aru: await kokaiNo(), yaku, genri, jiku, nuku: shimatta(xml) ? await nukuNo() : null, kirikae: /出すビルド/.test(xml) ? await kirikaeNo().catch((e) => { console.warn('[写し] 付け替えの用意ができない', e); return null; }) : null });
/** 自分のキャラの写しを、手元で使うために作る(どこへも送らない)。抽出戦闘でAIに任せる時に、ほかの参加者が連れていった時と同じ構成、同じ役職と行動原理にするため。作れなければ例外 */
export const jibunNo = async (xml) => tsukuru(xml, await sonae(xml));
/** NPCの味方(カインなど)の今の構成を送る。運営だけ。届いたら true */
export async function tsureOkuru(id, xml) {
  if (!KIROKU || renshu()) return false;
  const u = await tsukuru(xml, await sonae(xml)), r = await tanomu('oku', await tsureKagi(id), { ver: Math.floor(Date.now() / 1000), kata: KATA, at: Date.now(), xml: u.xml, npc: u.npc, moto: u.moto }); if (!r.ok) console.warn('[写し] NPCを送れなかった', r.naze, r.wake ?? ''); return !!r.ok;
}
/** 1つの提出の写しを送る。もう送ってあれば何もしない。x: { code, ver, at, xml }。答えが false の時は、後でもう1度送る */
async function okuru(x) {
  const id = (await tana()).current?.publicId; if (!id || !x.xml || !(x.ver > 0)) return true; const k = await kagiOf(x.code), h = hikae(id).okutta[k], matsu = h?.machi > Date.now();
  if (matsu && !(h.ver < x.ver)) return false; if (h && !h.machi && h.ver >= x.ver && h.tsukuri >= KATA) return true;
  const sumi = { ver: x.ver, kata: 1, tsukuri: KATA, t: Date.now() }, mata = (fun) => ({ machi: Date.now() + fun * FUN }); let r, u = null, d; try { d = await sonae(x.xml); } catch (e) { r = { naze: 'youi', wake: String(e) }; }
  if (d) try { if (d.dame.has(await shirushi(namae(yomu(x.xml))))) { shirusu(id, k, sumi, '出さない人'); return true; } u = await tsukuru(x.xml, d); } catch (e) { r = { naze: 'tsukurenai', wake: String(e) }; }
  if (u) r = await tanomu('oku', k, { ver: x.ver, kata: KATA, at: Math.min(x.at || Date.now(), Date.now()), xml: u.xml, npc: u.npc, moto: u.moto });
  // 送り直しても同じ答えになる物は、次に変わるまで送らない。ほかは、少し待ってからもう1度送る(まだ一覧に載っていない物は、運営がアプリを開くと載る)
  const owari = r.ok || ['owari', 'hito', 'nakami', 'katachi', 'ookii', 'tsukurenai'].includes(r.naze);
  // nokori: 写しは置けたが、足りない所がある時の訳。1時間後か、次に変わった時に、もう1度作る
  // furui: 前の版の受け口は、知らない欄を落とす。行動原理は3から(2は「または」の組と41本目からが落ちる)、サブコンセプトは4から残る
  const furui = r.ok && !(r.kata >= (u.npc.jiku ? 4 : u.npc.genri || u.npc.off ? 3 : 0)), nokori = !r.ok ? '' : u.tsukazu ? '選んだビルドに付け替えられない' : furui ? `記録のサーバーが前の版なので、${u.npc.jiku ? 'サブコンセプト' : '行動原理'}が残らない` : '';
  shirusu(id, k, nokori ? { ...sumi, ...(furui ? { dame: 'mae' } : {}), ...mata(60) } : owari ? (r.ok ? sumi : { ...sumi, dame: r.naze }) : mata(r.naze === 'tokei' ? 60 : 10), r.ok ? nokori : `${r.naze} ${r.wake ?? ''}`.trim()); if (!r.ok && r.naze !== 'mada') console.warn('[写し] 送れなかった', r.naze, r.wake ?? ''); return !!owari;
}
/** 共有をやめた提出を控える。引っ込める頼みが届くまで残るので、すぐに頁を閉じても、つながらなくても、後で必ず引っ込む */
async function yameta(code) { const id = (await tana()).current?.publicId; if (!id) return; const k = await kagiOf(code); kaku(id, (o) => { delete o.okutta[k]; o.yameta[k] = Date.now(); }); await narabu(hikkomeru); }
/** やめた提出の写しを引っ込める。まだ置いていない、もう引っ込めてある、自分の物でない、のどれかなら、する事は無い */
async function hikkomeru() {
  const id = (await tana()).current?.publicId; if (!id) return; let nokori = false;
  for (const [k, t] of Object.entries(hikae(id).yameta)) { const r = await tanomu('hiku', k, {}); if (r.ok || ['mada', 'owari', 'hito'].includes(r.naze) || Date.now() - t > 30 * 24 * 60 * FUN) kaku(id, (o) => { delete o.yameta[k]; }); else { nokori = true; console.warn('[写し] 引っ込められなかった。後でもう1度送る', r.naze); } }
  if (nokori) mouHiku();
}

// ---------------------------------------------------------------- 順番に1つずつ。別のタブとも重ならない
let retsu = Promise.resolve();
const narabu = (f) => (retsu = retsu.then(() => (renshu() ? null : navigator.locks ? navigator.locks.request('nepheria-utsushi', f) : f())).catch((e) => console.warn('[写し]', e)));
/** 初めに呼ばれてから ms 後に1度だけ動かす。待つ間に何度呼ばれても延びない(続けて呼ばれると、いつまでも送れなくなるため) */
const atode = (f, ms) => { let t = 0; return () => { t ||= setTimeout(() => { t = 0; narabu(f); }, ms); }; };
const mouHiku = atode(hikkomeru, FUN);

// ---------------------------------------------------------------- 持ち主
/** そのキャラの共有の控え。どの身分証の物でもよい(キャラの番号は重ならない) */
const kyouyuuOf = (charId) => { try { for (const k of Object.keys(localStorage)) if (k.startsWith(APURI)) { const s = JSON.parse(localStorage.getItem(k))?.[charId]; if (typeof s?.code === 'string') return s; } } catch { /* 無い */ } return null; };
const kyouyuu = (a) => { try { const o = JSON.parse(localStorage.getItem(APURI + (a.current?.publicId ?? '').slice(0, 10)) ?? '{}'); return Object.entries(o && typeof o === 'object' ? o : {}).filter(([, s]) => typeof s?.code === 'string' && typeof s.base === 'string'); } catch { return []; } };
/** アプリの共有の控えを見て、変わった分を送る。控えの base は、口座のサーバーに今ある中身 */
async function jibun() { const a = await tana(); for (const [charId, s] of kyouyuu(a)) { const c = a.libraryCharacter(charId); await okuru({ code: s.code, ver: s.ver, at: Math.max(s.updatedAt || 0, c?.xml === s.base ? c.updatedAt || 0 : 0), xml: s.base }); } }
const jibunAto = atode(jibun, SOKU);   // 編集画面の「保存」は、アプリがその場で口座のサーバーへ送る。その答えのすぐ後に、写しも送る
/** そのキャラの今の中身が、ほかの参加者の抽出戦闘に届いているか。dan: 'nai' 共有していない / 'okuru' 送る途中 / 'sumi' 届いた(t は時刻) / 'dame' 届いていない。送り先が無い時は null */
export async function yousu(charId) {
  if (!KIROKU || renshu()) return null; const a = await tana(), s = kyouyuu(a).find(([id]) => id === charId)?.[1]; if (!s) return { dan: 'nai' };
  const h = hikae(a.current.publicId).okutta[await kagiOf(s.code)]; if (!h || h.ver < s.ver || a.libraryCharacter(charId)?.xml !== s.base) return { dan: h?.machi > Date.now() && !h.ver ? 'dame' : 'okuru' };
  return h.dame || !(h.tsukuri >= KATA) ? { dan: 'dame' } : { dan: 'sumi', t: h.t ?? 0 };
}

// ---------------------------------------------------------------- 運営
let ichi = null, shiraseta = '', mouichido = 0, yonda = new Map();   // 最後に見た一覧、最後に知らせた一覧、送れなかった物がある時に一覧から知らせ直す時刻、アプリが読んだ中身(番号 → { ver, at, xml })
/** 今の一覧を知らせて、足りない写しを送る。まだ読んでいない提出は、ここから読むと「未読」の印が消えるので、運営が開くまで待つ */
async function unei() {
  const a = await tana(); if (!a.current) return; if (!ichi) { const r = await hanasu('subList', {}); if (!r?.ok || !Array.isArray(r.value.subs)) return; ichi = r.value.subs; }
  const no = await dasanai(), l = []; for (const x of ichi) if (!no.has(await shirushi(x.pcName))) l.push({ ...x, k: await kagiOf(x.code) });
  const kata = JSON.stringify(l.map((x) => [x.k, x.ver])); let aru = null, nokori = false;
  if (kata !== shiraseta || (mouichido && Date.now() > mouichido)) { const r = await tanomu('meibo', '-', { l: l.map((x) => ({ k: x.k, ver: x.ver, name: x.pcName })) }); if (!r.ok) { mouichido = Date.now() + 10 * FUN; return console.warn('[写し] 一覧を知らせられなかった', r.naze, r.wake ?? ''); } shiraseta = kata; mouichido = 0; aru = r.aru; }
  for (const x of l) {
    const y = yonda.get(x.code); if (y && y.ver >= x.ver) { if ((!aru || !tariru(aru[x.k], y.ver)) && !await okuru({ code: x.code, ...y })) nokori = true; yonda.delete(x.code); continue; }
    if (!aru || tariru(aru[x.k], x.ver) || x.unread) continue; if (hikae(a.current.publicId).okutta[x.k]?.machi > Date.now()) { nokori = true; continue; }
    const r = await hanasu('subKpGet', { code: x.code }); if (r?.ok && typeof r.value.body === 'string') { shirusu(a.current.publicId, x.k, null); if (!await okuru({ code: x.code, ver: r.value.ver, at: r.value.updatedAt, xml: r.value.body })) nokori = true; } else nokori = true;
  }
  for (const [code, y] of yonda) { yonda.delete(code); if (ichi.some((x) => x.code === code) && !await okuru({ code, ...y })) nokori = true; }
  if (nokori) mouichido ||= Date.now() + 10 * FUN;   // 一覧が変わらなくても、10分後の一覧読みで足りない分をもう1度確かめる
}
/** 置いてある写しが、その版で、今の作り方の物か */
const tariru = (v, ver) => Array.isArray(v) && v[0] >= ver && v[1] >= KATA;
const uneiAto = atode(unei, OSO);

// ---------------------------------------------------------------- アプリの話を聞く
let hon = null, moto = null;                             // 話す部品の本体と、元の働き
const hanasu = (op, nakami) => (hon ? moto.call(hon, op, nakami, { attempts: 1, silent: true }) : null);
function kiita(op, n, v) {
  if (op === 'subList') { if (Array.isArray(v.subs)) ichi = v.subs; if (Array.isArray(v.subs) || !shiraseta || (mouichido && Date.now() > mouichido)) uneiAto(); return; }   // 変わっていない時は、subs が付かない
  if (op === 'subKpGet' || op === 'subKpPut') { const xml = op === 'subKpGet' ? v.body : v.conflict ? null : n.body; if (typeof xml === 'string') { yonda.set(n.code, { ver: v.ver, at: v.updatedAt ?? Date.now(), xml }); uneiAto(); } return; }
  // 共有が終わった。アプリは、この答えを受け取るとすぐに控えから消す。番号は、待たずに今ここで読む
  if (op === 'subRevoke' || (op === 'subOwnerGet' && v.shared === false)) { const s = kyouyuuOf(n.charId); if (s) yameta(s.code).catch((e) => console.warn('[写し]', e)); return; }
  jibunAto();
}
const KIKU = new Set(['subShare', 'subOwnerPut', 'subOwnerGet', 'subRevoke', 'subList', 'subKpGet', 'subKpPut']);
/** 始める。送り先が無い時と、練習の画面では何もしない */
export async function hajimeru() {
  if (!KIROKU || renshu()) return false;
  const P = cls(await load('sekai'), 'refreshBalances', 'enterPcs').prototype; if (P.call.utsushi) return true; moto = P.call;
  P.call = function (op, n, o) { const r = moto.call(this, op, n, o); if (KIKU.has(op) && !renshu()) { hon = this; r.then((v) => { if (v?.ok) kiita(op, n ?? {}, v.value ?? {}); }).catch(() => {}); } return r; }; P.call.utsushi = true;
  setTimeout(() => { narabu(hikkomeru); narabu(jibun); }, 15000); return true;   // 前に送りそびれた分
}
