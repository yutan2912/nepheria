// 表の頁の起動。記録を読み、裏の頁を作り、普通の参加者として部屋に入る
import { load, cls, obj, capture } from './mitsukeru.js';
import { foeOf, levelOf, tomoOf, tomoPcs } from './nimotsu.js';
import { hokaNoHito, matsuBun, yomuKoro, erabiBun } from './shirase.js';
import { aruka, ima, karui, npcNo } from './nakama.js';
import { KP } from '../basho.js';
import { uketoru, gamenNo } from './owari.js';
import { ROOM, JIBUN, isSolo, makase, pcIds, kyakuSeki, shoutai, readRecord, writeRecord, patchRecord, removeRecord, newRoom, lockName, toru, sleep, until, readUtsushi, writeUtsushi, katazukeru } from './heya.js';

const START = './solo.html', HOME = './';
const S = (globalThis.__nepSoloPage = { stage: 'boot', combat: null, busy: () => false, error: '' });
let gamen = {};
const record = isSolo() ? readRecord() : null;
/** 訓練場。勝ち負けが無く、道具の板が出る */
const KUNREN = foeOf(record)?.kind === 'kunren';
/** 味方に連れていく、ほかの参加者のPCの札(駒は裏の頁が置く) */
const TOMO = tomoPcs(record);
/** そのうちの、ほかの参加者のPC。自分のキャラもAIに任せる時は、TOMO の先頭に自分の写し(JIBUN)が入る */
const HITO = TOMO.filter((id) => id !== JIBUN);
/** 招待の席の数。0 なら、これまでの1人の対戦 */
const MANEKI = kyakuSeki(record);
/** 待合の画面(gamen/machiai.js)。招待の席がある、まだ始まっていない部屋の時だけ */
let machi = null;
try { gamen = await import('../gamen/gamen.js'); } catch (e) { console.warn('[無人バトル] 画面の部品が無い', e); }
const loading = (on) => { try { gamen.loading?.(on, KUNREN ? '訓練の準備をしています' : undefined); } catch (e) { console.error(e); } };
let Net = null;
/** 頁を離れる。本体の「離れますか」は、対戦が端末に残るので出さない */
function go(where) { try { Net?.prepareToLeave(); } catch {} if (where === location.href) location.reload(); else location.href = where; }
const reload = () => { try { Net?.prepareToLeave(); } catch {} location.reload(); };
function problem(text, retry = reload) {
  if (KUNREN) text = text.replaceAll('対戦', '訓練');
  S.stage = 'problem'; S.error ||= text; machi?.kesu();
  try { gamen.problem?.({ text, onRetry: retry ?? undefined, onHome: () => go(HOME) }); } catch (e) { console.error(e); }
}
/** 同じ設定で、新しい部屋の対戦を始める。前の戦闘の残りを混ぜないため、部屋は使い回さない */
async function again(r) {
  const room = newRoom(), hito = kyakuSeki(r) > 0; if (hito) loading(true); else { gamen.makuUtsusu?.(room); if (!gamen.maku?.(room, true)) loading(true); }
  writeRecord({ v: 1, room, foe: r.foe, pcId: r.pcId, pcName: r.pcName, ...(r.pcIds ? { pcIds: r.pcIds } : {}), tomo: tomoOf(r).map((x) => (x.v === 'hito' ? { v: 'hito', name: '' } : x)), ...(r.level ? { level: r.level } : {}), ...(makase(r) ? { makase: true } : {}), createdAt: Date.now(), state: 'new', round: 0 });
  try { const u = readUtsushi(r.room); if (Object.keys(u).length) writeUtsushi(u, room); } catch (e) { console.warn('[抽出戦闘] 味方の写しを次の部屋へ移せない', e); }   // つながらない時は、同じ味方が同じ構成のまま出る。つながれば、次の頁が今の物に替える(main の shin)
  if (makase(r)) try { await jibunNaosu(r, room); } catch (e) { console.warn('[抽出戦闘] 自分の写しを作り直せない。前の対戦と同じ構成で始める', e); }
  if (hito) await tsutaete((k) => k.tsugi(room), room);
  try { Net?.prepareToLeave(); } catch {}
  setTimeout(() => { history.replaceState(null, '', START + '#join=' + room); location.reload(); }, document.querySelector('.solo-maku') ? 420 : 0);
}
/** AIに任せる対戦をもう一度する時、自分の写しを今のキャラシから作り直す。対戦を見て行動原理や装備を直した人が、そのまま試せるように */
async function jibunNaosu(r, room) {
  const a = obj(await load('accounts'), 'libraryCharacter', 'putLibraryCharacter'); await a.refreshFromStorage?.(); const c = a.libraryCharacter(r.pcId); if (!c) return;
  const [{ jibunNo }, { okuJibun }] = await Promise.all([import('./utsushi.js'), import('./nakama.js')]); okuJibun(room, await jibunNo(c.xml));
}
/** 招いた人に大事な事(次の部屋、部屋を閉じる事)を送り、全員から「受け取った」が返るまで待つ。長くても0.6秒 */
async function tsutaete(f, ji) { try { const k = S.back?.(); if (!k?.tsugi || !S.mon?.lines.size) return; f(k); await until(() => S.mon.uketa(ji), 600, 30); } catch (e) { console.warn('[抽出戦闘] 招いた人に知らせられない', e); } }
/** 結果の画面に要る物をそろえて、絵と書体を読み始める。決着の帯が消えるのを待つ間に呼んでおくと、遅い回線でも待たせない */
async function soroeru(over) {
  const r = readRecord() ?? record, foe = foeOf(r), tomo = tomoOf(r), osu = { onAgain: () => again(r), onChange: () => hensei(foe), onHome: () => go(HOME) };
  let h = { reward: null, okuru: null }; if (over.verdict === 'win' && !makase(r)) try { h = await uketoru(r, foe); } catch (e) { console.error(e); }
  const v = { verdict: over.verdict, rounds: over.rounds, wake: over.wake, ...h, ...osu };
  return { v, foe, tomo, gamen: gamenNo({ v, r, foe, hito: S.hito, canLook: () => !!S.combat }) };
}
async function showResult(over, junbi = soroeru(over)) {
  const { v, foe, tomo, gamen: no } = await junbi; S.stage = 'result'; S.over = over;
  try { const dasu = await no; await dasu(); loading(false); } catch (e) {
    // 新しい画面を出せない時も、次へ進める釦は必ず出す
    console.error('[無人バトル] 結果の画面', e); loading(false);
    gamen.result?.({ ...v, canLook: !!S.combat, foeName: foe?.name ?? '', allyName: tomo.filter((x) => x.v.startsWith('pc:')).map((x) => x.name).join('と') });
  }
}
/** 編成の画面へ。どの画面から始めるかは、頁の記録に書いておく(読むのは gamen/hajime.js) */
function hensei(foe) { try { Net?.prepareToLeave(); } catch {} history.replaceState({ g: 'hensei' }, '', START + '#aite=' + foe.id); location.reload(); }
// 戻るボタンで、つながりの切れた頁がそのまま出てくる事がある
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
// # だけが変わる移動(戻るボタンなど)では頁が読み直されず、前の対戦が残ってしまう
addEventListener('hashchange', reload);

if (!foeOf(record)) location.replace(START);
else main().catch((e) => { S.error = String(e?.stack ?? e); console.error('[無人バトル]', e); problem('対戦の準備ができませんでした。'); });

/** この頁を開いた時の、自分のキャラシ */
let hajimeXml = null;
/** 連れていくPCの札が全部あるか */
const OSOI = {};
/** 用意が終わらず、待つのをやめた時。どの段だったかを、対戦の記録に残す */
function osokatta(na, ms) { const e = new Error(`盤を開く用意「${na}」が${ms / 1000}秒で終わらない`); console.error('[抽出戦闘]', e); try { S.back?.()?.reigai?.(e); } catch { /* 記録できなくても進める */ } }
const soroi = async () => (await Promise.all(TOMO.map(aruka))).every(Boolean);

async function main() {
  loading(true);
  if (['win', 'lose', 'draw'].includes(record.state)) return showResult({ verdict: record.state, rounds: record.round, wake: record.wake });
  if (!(await toru(lockName(ROOM)))) return problem('この対戦は、別のタブで開いています。');

  const accounts = obj(await load('accounts'), 'ready', 'current', 'library');
  await accounts.ready();
  // 味方は、戦闘が始まれば部屋に残るので、後で札が無くなっても続けられる
  if (!accounts.current || !pcIds(record).every((id) => accounts.library.some((c) => c.id === id)) || record.state === 'new' && !(await soroi())) { location.replace(START); return; }

  hajimeXml = accounts.libraryCharacter(record.pcId)?.xml ?? null;
  if (makase(record)) S.jibunE = async () => { const c = accounts.library.find((x) => x.id === record.pcId), u = c && (await (await import('../gamen/tachie.js')).jibunE(c)).e; return u ? (await fetch(u)).blob() : null; };   // 裏の頁が、AIに任せた自分の駒に付ける絵
  // 味方の構成と動きの設定を、始める今の物にする(選んだ後や、前の対戦の後に本人が変えていたら、新しい方で戦う)。ほかの用意と並べて読み、裏の頁が駒を置く前に済ませる
  const shin = record.state === 'new' && HITO.length ? ima(ROOM, HITO).catch((e) => console.warn('[抽出戦闘] 味方の新しい構成を読めない', e)) : null;
  const machiNo = MANEKI && record.state === 'new' ? matsuGamen(accounts).catch((e) => console.error('[抽出戦闘] 待合の画面', e)) : null;   // 裏の頁の用意と並べて進める
  capture(cls(await load('combat'), 'submitSkipPreCombat', 'startCombat'), (c) => (S.combat = c));
  // 射程の色と「歩いてから攻める」の部品(gamen/todoku.js)
  try { capture(cls(await load('hani'), 'showAttack', 'showSpell'), (x) => (S.hani = x)); capture(cls(await load('aruku'), 'repick', 'chooseDestination'), (x) => (S.aruku = x)); } catch (e) { console.warn('[抽出戦闘] 射程の部品が無い', e); }
  if (!KUNREN) import('./okuru.js').then((m) => m.tsuzukeru(ROOM)).catch((e) => console.warn('[抽出戦闘] 記録を送る部分が無い', e));
  const Library = cls(await load('library'), 'loadImages', 'importCcfoliaText');
  // 戦闘で変わった持ち物や編成を、元のキャラへ書き戻さない
  Library.prototype.applyWriteback = async () => ({ ok: false, reason: '抽出戦闘では、元のキャラクターを書き換えません。' });
  await shin; const frame = openBack();
  const back = () => { try { return frame.contentWindow.__nepSoloKp; } catch { return null; } };
  S.back = back;
  Net = (await load('network')).Network;
  await load('polyfills');
  const Session = cls(await load('main'), 'enterAsHost', 'saveNow', 'rememberJoined');
  // 「参加した部屋」の一覧に残すと、普通の頁から押した時に、つながらない相手を探し続けてしまう
  Session.prototype.rememberJoined = () => {}; katazukeru();
  const navigate = Session.prototype.navigate;
  Session.prototype.navigate = function (to) { if (to === '') { this.leaving = true; go(HOME); } else navigate.call(this, to); };

  import('./omosa.js').then((m) => { S.kikai = () => m.kikai(S); m.tomattaKazoeru(S); }).catch((e) => console.warn('[抽出戦闘] 端末の様子を測れない', e));
  const combat = await until(() => S.combat, 20000);
  if (!combat) throw new Error('本体が起動しない');
  const cut = '[data-testid=nepheria-turn-cutscene],[data-testid=nepheria-attack-cutscene],[data-testid=nepheria-spell-cutin]';
  // 頁が裏に回っている間は演出が進まない事があるので、待たせない
  S.busy = () => !document.hidden && (combat.fx.inFlight > 0 || combat.walking.size > 0 || !!document.querySelector(cut));

  watchBack(back);
  if (!(await until(() => back()?.stage === 'room' || back()?.stage === 'fighting' || back()?.stage === 'over', 60000))) { if (S.stage !== 'problem') problem('対戦の準備ができませんでした。'); return; }
  // 招待の席がある時だけ、外に開く。裏の部屋が出来てから開くので、早く来た人を待たせて落とす事がない
  if (MANEKI) { S.mon = (await import('./mon.js')).hirakuMon({ seki: MANEKI }); machiNo?.then(kubaru); }
  if (!back().combat.isInCombat() && back().stage === 'room') await putPiece(combat, back);
  if (!(await until(() => combat.isInCombat() || back()?.stage === 'over', MANEKI ? 6 * 3600e3 : 30000))) { if (S.stage !== 'problem') problem('対戦を始められませんでした。'); return; }
  try { Net.prepareToLeave(); } catch {}
  // 戦闘はもう始まっている。ここから盤を開くまでの用意は、どれかが終わらなくても盤を開く(終わらない用意が1つあるだけで、読み込みの画面のまま進めなくなるため)
  S.dan = '待合'; const made = async (na, f, ms = 6000) => { S.dan = na; let t; try { const r = await Promise.race([Promise.resolve().then(f), new Promise((ok) => { t = setTimeout(() => ok(OSOI), ms); })]); if (r === OSOI) osokatta(na, ms); return r === OSOI ? undefined : r; } finally { clearTimeout(t); } };
  const hiraku = async () => { if (S.stage !== 'boot') return; S.dan = '盤'; S.stage = 'fighting'; S.hiraita = performance.now(); await sleep(150); loading(false); };
  if (!KUNREN) setTimeout(() => { if (S.stage === 'boot') { osokatta(S.dan, 15000); hiraku(); } }, 15000);
  if (S.mon) S.mon.sen = true; await made('待合', () => machiNo); const maku = machi?.hajimaru(); if (MANEKI) nanori(combat).catch(console.error);
  if (KUNREN && S.stage !== 'problem') {
    const kunren = await until(() => back()?.kunren, 15000);
    if (!kunren) return problem('対戦の準備ができませんでした。');
    S.ita = (await import('../gamen/kunren.js')).open({ kunren, combat, onChange: () => { loading(true); go(START); } });
  }
  import('./akasu.js').then((m) => m.kidoku(combat)).catch((e) => console.error('[抽出戦闘] 敵の能力の既読', e));   // 初めに並ぶ分に、未読の数を付けない
  if (foeOf(record)?.haikei?.umi) try { await made('海', async () => (await import('../gamen/umi-oku.js')).umiOku({ hard: (levelOf(record)?.rate ?? 1) > 1, fx: combat.fx })); } catch (e) { console.error('[抽出戦闘] 動く海', e); }
  try { await (await import('../gamen/ikusa.js')).ikusa(); } catch (e) { console.error('[抽出戦闘] 戦闘の見た目', e); }
  try { await made('整え', async () => (await import('../gamen/totonoe.js')).totonoe({ combat, back })); } catch (e) { console.error('[無人バトル] 画面の整え', e); }
  try { await made('射程', async () => (await import('../gamen/todoku.js')).todoku({ combat, back, hani: S.hani, aruku: S.aruku })); } catch (e) { console.error('[抽出戦闘] 射程の色', e); }
  try { await made('働き', async () => (await import('../gamen/hataraki.js')).hataraki({ combat, back })); } catch (e) { console.error('[無人バトル] 働きの直し', e); }
  try { await made('演出', async () => (await import('../enshutsu/narasu.js')).enshutsu({ combat, S, foe: record?.foe })); } catch (e) { console.error('[抽出戦闘] 専用の演出', e); }
  await made('幕', () => maku); await hiraku();
  if (makase(record)) import('../gamen/genri-ban.js').then((m) => m.genriBan({ back })).catch((e) => console.error('[抽出戦闘] 行動原理の板', e));   // 自分のキャラのターンに働いた行動原理
  if (makase(record)) import('../gamen/hayaoku.js').then((m) => m.hayaoku({ back, fx: combat.fx })).catch((e) => console.error('[抽出戦闘] 速さ', e));
  if (makase(record)) import('../gamen/jimaku.js').then((m) => m.jimaku({ back })).catch((e) => console.error('[抽出戦闘] 字幕', e));
  if (!KUNREN) import('../gamen/tooryou.js').then((m) => m.tooryou({ back })).catch((e) => console.error('[抽出戦闘] 投了', e));   // この頁を開くのは立てた人だけなので、招かれた人には出ない
  import('../gamen/uketori.js').then((u) => u.nokori()).catch(console.error);   // 前の対戦で入れられなかった報酬があれば、入れる
  if (TOMO.length) settei(back, accounts).catch(console.error);
  const over = await until(() => back()?.over, Infinity, 150);
  if (MANEKI) { S.hito = await hokaNoHito(combat, back()?.hito()).catch(() => []); gamen.waiting?.(''); }
  const junbi = soroeru(over);
  await until(() => !combat.isInCombat(), 4000);
  await sleep(1200); // 「戦闘終了」の帯が消えるまで
  await showResult(over, junbi);
}

/** 対戦の間に、連れてきた味方の本人が「NPCとして出す時」の設定を変えたら、裏の頁の頭脳に渡す。次の手から新しい設定で動く。装備と呪文は、始めた時の物のまま */
async function settei(back, accounts) {
  const jibun = makase(record) ? await jibunMiru(back, accounts).catch((e) => console.warn('[抽出戦闘] キャラシの直しを見張れない', e)) : null;
  for (;; await sleep(15000)) {
    if (S.stage !== 'fighting') return; await jibun?.(); if (document.hidden || !HITO.length) continue;
    for (const x of await karui() ?? []) if (HITO.includes(x.id) && x.npc) back()?.kaeru?.(x.id, x.npc);
  }
}
/** 自分のキャラもAIに任せた時の、自分の分。別のタブでキャラシを直して保存すると、アプリがこのタブの控えも新しくして onChange で知らせるので、すぐ渡す。返すのは、保存先を読み直して確かめる関数(知らせが来なかった時のために、settei が15秒ごとに呼ぶ) */
async function jibunMiru(back, accounts) {
  const { jibunNo } = await import('./utsushi.js'), imaXml = () => accounts.libraryCharacter(record.pcId)?.xml; let mae = record.state === 'new' ? hajimeXml : null, retsu = Promise.resolve();   // 続きから開いた時は、閉じている間に直したかもしれないので、初めに1度比べる
  const miru = () => (retsu = retsu.then(async () => { const x = imaXml(); if (!x || x === mae || S.stage !== 'fighting') return; const { npc } = await jibunNo(x); back()?.kaeru?.(JIBUN, npcNo(npc)); mae = x; }).catch((e) => console.warn('[抽出戦闘] 直したキャラシを頭脳に渡せない', e)));
  accounts.onChange?.(miru); return async () => { await accounts.refreshFromStorage?.(); await miru(); };
}
function openBack() {
  const f = document.createElement('iframe');
  f.id = 'nepheria-solo-back'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.inert = true;
  // display:none だと寸法が0になって崩れるブラウザがあるので、画面の外に普通の大きさで置く
  f.style.cssText = 'position:fixed;left:-20000px;top:0;width:1280px;height:800px;border:0;pointer-events:none';
  f.src = KP + '#room=' + ROOM;
  document.body.append(f);
  return f;
}
async function watchBack(back) {
  for (;;) {
    await sleep(500);
    const k = S.stage === 'fighting' ? back() : null, w = k?.matsu, n = k?.shirase, age = n ? performance.now() - n.at : 0;
    // MANEKI の時の文は、招かれた人と同じ物を、裏のKP役が作る
    gamen.waiting?.(k?.hozon === false ? 'この端末に保存できません。閉じると、続きから遊べません。' : MANEKI ? k?.bun?.() || erabiBun(k?.erabi?.(), S.combat) : w ? matsuBun(w) : n && yomuKoro(age) ? n.text : '');
    if (S.stage === 'result' || S.stage === 'problem') return;
    if (back()?.stage === 'failed') { S.error = back().error; return problem(S.stage === 'fighting' ? '対戦が途中で止まりました。もう一度開くと、続きから始まります。' : '対戦の準備ができませんでした。'); }
  }
}
/** 待合の画面を出し、来た人を並べ続ける */
async function matsuGamen(accounts) {
  const [{ machiai }, { jibunE, mikataE }] = await Promise.all([import('../gamen/machiai.js'), import('../gamen/tachie.js')]), foe = foeOf(record), tomo = tomoOf(record), c = accounts.library.find((x) => x.id === record.pcId);
  const [ji, npc] = await Promise.all([jibunE(c), mikataE(foe, tomo)]), narabi = (hito) => { const l = [...hito]; return [{ v: 'ji', ...ji }, ...tomo.map((x, i) => (x.v !== 'hito' ? { v: x.v, ...npc[i] } : l.length ? { v: 'hito', ...l.shift() } : { v: 'hito', name: '', e: null, kao: null, matsu: true }))]; };
  // 戻ると、部屋は無くなる。招いた人には、閉じた事を知らせる
  const onYameru = async () => { await tsutaete((k) => k.tojiru(), 'tojita'); removeRecord(ROOM); hensei(foe); };
  machi = await machiai({ foe, level: levelOf(record)?.id, link: null, seki: narabi([]), onYameru }); S.machi = machi; if (S.stage === 'problem') return machi.kesu(); loading(false);
  (async () => { let mae = JSON.stringify(narabi([])); while (S.stage === 'boot' && !S.combat?.isInCombat()) { await sleep(300); try { const ids = S.back?.()?.hito?.(); if (!ids) continue; const l = narabi(await hokaNoHito(S.combat, ids)), ima = JSON.stringify(l); if (ima !== mae && S.stage === 'boot') { mae = ima; machi.seki(l); } } catch (e) { console.warn('[抽出戦闘] 来た人を並べられない', e); } } })();
}
/** 門が開いたら、招待のリンクを待合に渡す */
async function kubaru() {
  if (!machi) return; const link = shoutai(record), t0 = performance.now(); let itta = false;
  while (!S.mon.open && S.stage === 'boot') { if (!itta && performance.now() - t0 > 12000) { itta = true; machi.shiraseru('部屋をまだ開けていません。インターネットのつながりを確かめてください。'); } await sleep(100); }
  if (S.mon.open && S.stage === 'boot') { if (itta) machi.shiraseru(''); machi.link(link); }
}
/** 一緒に戦う人の名を、記録の招待の席に書く。結果の画面で頁を読み直した時に出すため */
async function nanori(combat) { const l = (await hokaNoHito(combat, await until(() => S.back()?.hito?.(), 5000))).map((x) => x.name), r = readRecord(); if (r) patchRecord({ tomo: tomoOf(r).map((x) => (x.v === 'hito' ? { ...x, name: l.shift() ?? '' } : x)) }); }
/** 選ばれたキャラを、普通の「卓に出す」で出す。同じ駒が既にあれば本体が断るので、増えない */
async function putPiece(combat, back) {
  const deploy = combat.injector.get(cls(await load('libraryDeploy'), 'deployFromLibrary', 'createFromRequest'));
  const joined = () => back()?.combat && Net.instance.peers?.length > 0;
  await until(joined, 15000);
  // 足りない駒だけを頼む。もう出ている物を頼むと、本体がキャラ一覧の窓を開く
  const want = pcIds(record), left = () => want.filter((id) => !back()?.onTable?.(id));
  for (let i = 0; i < want.length * 4 && left().length; i++) {
    const id = left()[0];
    await deploy.deployFromLibrary(id);
    await until(() => !left().includes(id), 5000);
  }
  if (left().length) throw new Error('キャラを卓に出せなかった: ' + (deploy.notice()?.text ?? ''));
}
