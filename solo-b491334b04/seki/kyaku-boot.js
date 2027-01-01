// 招かれた人の頁の起動。裏の頁は作らず、部屋を立てた人の門(mon.js)へ、本体の普通の入り方でつなぐ。
// 盤、手番、割り込みの窓、駒を出す道は、普通の部屋の参加者と同じ物が働く。連れていくキャラは、始める画面で選び終えている(# の pc)
import { load, cls, obj, capture } from './mitsukeru.js';
import { ROOM, shirushi, sankaSaki, hikae, hikaeru, lockName, toru, sleep, until, katazukeru } from './heya.js';
import { NA, KIRETA, modottaBun, michi, hokaNoHito, erabiBun } from './shirase.js';
import { na } from '../gamen/tachie.js';
import { foeOf, levelOf } from './nimotsu.js';
import { uketoru, gamenNo } from './owari.js';

const START = './solo.html', HOME = './';
const S = (globalThis.__nepSoloPage = { stage: 'boot', kyaku: true, room: ROOM, combat: null, busy: () => false, error: '', shirase: null, over: null });
let gamen = {}, Net = null, machi = null, machiNo = null, tsunagatta = false, kireta = 0;
try { gamen = await import('../gamen/gamen.js'); } catch (e) { console.warn('[抽出戦闘] 画面の部品が無い', e); }
const loading = (on, text, onModoru) => { try { gamen.loading?.(on, text, onModoru); } catch (e) { console.error(e); } };
const go = (where) => { try { Net?.prepareToLeave(); } catch { /* まだつないでいない */ } location.href = where; };
const reload = () => { try { Net?.prepareToLeave(); } catch { /* 同じ */ } location.reload(); };
/** # だけを替えて、頁を読み直す */
const iku = (hash) => { try { Net?.prepareToLeave(); } catch { /* 同じ */ } history.replaceState(null, '', START + hash); location.reload(); };
const tojiru = () => { try { Net?.instance.close?.(); } catch { /* もう閉じている */ } };
function problem(text, retry = reload) { if (S.stage === 'problem') return; S.stage = 'problem'; S.error ||= text; gamen.waiting?.(''); machi?.kesu(); try { gamen.problem?.({ text, onRetry: retry ?? undefined, onHome: () => go(HOME) }); } catch (e) { console.error(e); } }
const TOJITA = '部屋が閉じられました。';
const KOTOWARI = { manseki: 'この部屋は満席です。', han: 'アプリの版が違うため入れません。部屋を立てた人と一緒に、ページを読み込み直してください。', hajimatta: 'この対戦はもう始まっています。', owatta: 'この対戦はもう終わっています。', kubetsu: 'この部屋には入れません。' };
/** その難しさにまだ挑めない時の文。挑めるなら空 */
async function kagi(foeId, level) {
  const foe = foeOf({ foe: foeId }), l = levelOf({ foe: foeId, level }); if (!foe || !l) return '';
  const { hiraita } = await import('../gamen/houshuu.js'); if (!hiraita || hiraita(foe, l.id)) return '';
  return `${l.name}は、${foe.levels.find((x) => x.id === l.kagi)?.name ?? foe.levels[0].name}で勝つと挑めます。`;
}
const tsunagari = () => !!Net?.instance.peers?.length;
/** 立てた人とのつながりが、続けて切れている時間(ms)。1度もつながっていなければ 0 */
const kireteiru = () => { if (tsunagari()) { tsunagatta = true; kireta = 0; } else if (tsunagatta) kireta ||= performance.now(); return kireta ? performance.now() - kireta : 0; };

addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
addEventListener('hashchange', reload);
main().catch((e) => { if (S.stage === 'problem') return; S.error = String(e?.stack ?? e); console.error('[抽出戦闘]', e); problem('対戦に入れませんでした。'); });

async function main() {
  const mae = hikae(), sen = !!mae?.sen;   // sen: この部屋で、もう戦っていた。頁を読み直した時は、待合を出さずに盤へ戻る
  loading(true, sen ? undefined : '部屋につないでいます', () => go(HOME));
  if (!(await toru(lockName(ROOM)))) return problem('この対戦は、別のタブで開いています。');
  const accounts = obj(await load('accounts'), 'ready', 'current', 'library');
  await accounts.ready();
  const pc = accounts.library.find((c) => c.id === (sen ? mae.pcId : shirushi('pc')));
  if (!accounts.current || !pc) return iku('#sanka=' + ROOM + ['foe', 'level'].map((k) => (shirushi(k) ? `&${k}=${encodeURIComponent(shirushi(k))}` : '')).join(''));   // キャラを選ぶ画面へ
  S.pcId = pc.id; S.pcName = pc.name;
  if (!sen) { const dame = await kagi(shirushi('foe'), shirushi('level')); if (dame) return problem(dame, null); }

  capture(cls(await load('combat'), 'submitSkipPreCombat', 'startCombat'), (c) => (S.combat = c));
  const Library = cls(await load('library'), 'loadImages', 'importCcfoliaText');
  // 戦闘で変わった持ち物や編成を、元のキャラへ書き戻さない
  Library.prototype.applyWriteback = async () => ({ ok: false, reason: '抽出戦闘では、元のキャラクターを書き換えません。' });
  Net = (await load('network')).Network;
  await load('polyfills');
  const Session = cls(await load('main'), 'enterAsHost', 'saveNow', 'rememberJoined');
  Session.prototype.rememberJoined = () => {}; katazukeru();
  const navigate = Session.prototype.navigate;
  Session.prototype.navigate = function (to) { if (to === '') { this.leaving = true; go(HOME); } else navigate.call(this, to); };
  const combat = await until(() => S.combat, 20000);
  if (!combat) throw new Error('本体が起動しない');
  const cut = '[data-testid=nepheria-turn-cutscene],[data-testid=nepheria-attack-cutscene],[data-testid=nepheria-spell-cutin]';
  S.busy = () => !document.hidden && (combat.fx.inFlight > 0 || combat.walking.size > 0 || !!document.querySelector(cut));
  const { on } = await michi();
  on.subscribe((e) => { if (e.eventName !== NA || e.isSendFromSelf) return; S.shirase = e.data; S.kotowari ??= e.data.kotowari; for (const ji of [e.data.tsugi, e.data.tojita && 'tojita']) if (ji) try { S.dc?.send(JSON.stringify({ solo: 'uketa', ji })); } catch { /* 返事が無くても、相手は0.6秒で進む */ } });

  S.stage = 'tsunagu';
  // 断られたら、訳を出して止まる。待っている間も、対戦の途中でも効く
  (async () => { const k = await until(() => S.kotowari ?? (S.stage !== 'result' && S.shirase?.tojita ? 'tojita' : null), Infinity, 200); if (S.stage === 'result') return; S.kotowari = k; const saki = ['manseki', 'han', 'hajimatta'].includes(k) ? reload : null; tojiru(); problem(k === 'tojita' ? TOJITA : KOTOWARI[k] ?? KOTOWARI.kubetsu, saki); })();
  if (!(await until(() => S.stage === 'problem' || tsunagari() && S.shirase, 40000))) { tojiru(); return problem('部屋につながりませんでした。部屋を立てた人が、対戦の画面を開いているか確かめてください。'); }
  if (S.stage === 'problem' || S.kotowari) return;
  if (S.shirase.over) { if (sen) return owari(); tojiru(); return problem(KOTOWARI.owatta, null); }   // 戦っていない人に、結果と報酬を出さない
  if (!sen) { const dame = await kagi(S.shirase.aite, S.shirase.level); if (dame) { tojiru(); return problem(dame, null); } }   // リンクの字を書き換えて来た時のため、部屋の方の難しさでも見る
  if (!S.shirase.sen && !combat.isInCombat()) { machiNo = matsuGamen(pc).catch((e) => console.error('[抽出戦闘] 待合の画面', e)); await putPiece(combat); }
  S.stage = 'taiki';   // 全員そろうまで
  await until(() => combat.isInCombat() || S.shirase?.over || S.stage === 'problem', Infinity, 100);
  if (S.stage === 'problem') return;
  if (!combat.isInCombat()) return owari();
  // 選び直して来た時も、盤に出ている方のキャラで数える
  const deta = await until(() => mina(combat).find((c) => c.isMine && c.getAttribute('libraryId')), 5000); if (deta) { const id = deta.getAttribute('libraryId'), c = accounts.library.find((x) => x.id === id); if (c) { S.pcId = c.id; S.pcName = c.name; } }
  hikaeru({ pcId: S.pcId, sen: true });
  await machiNo; const maku = machi?.hajimaru();
  try { Net.prepareToLeave(); } catch { /* 離れる時の問いが出るだけ */ }
  const back = () => null;   // 裏の頁は無い
  import('./akasu.js').then((m) => m.kidoku(combat)).catch((e) => console.error('[抽出戦闘] 敵の能力の既読', e));   // 初めに並ぶ分に、未読の数を付けない
  { const r = { foe: S.shirase?.aite, level: S.shirase?.level }; if (foeOf(r)?.haikei?.umi) try { await (await import('../gamen/umi-oku.js')).umiOku({ hard: (levelOf(r)?.rate ?? 1) > 1, fx: combat.fx }); } catch (e) { console.error('[抽出戦闘] 動く海', e); } }
  try { await (await import('../gamen/ikusa.js')).ikusa(); } catch (e) { console.error('[抽出戦闘] 戦闘の見た目', e); }
  try { (await import('../gamen/totonoe.js')).totonoe({ combat, back }); } catch (e) { console.error('[抽出戦闘] 画面の整え', e); }
  try { await (await import('../gamen/hataraki.js')).hataraki({ combat, back }); } catch (e) { console.error('[抽出戦闘] 働きの直し', e); }
  try { await (await import('../enshutsu/narasu.js')).enshutsu({ combat, S, foe: S.shirase?.aite }); } catch (e) { console.error('[抽出戦闘] 専用の演出', e); }
  await maku; if (S.stage === 'problem') return; S.stage = 'fighting'; S.hiraita = performance.now(); await sleep(150); loading(false);
  import('../gamen/uketori.js').then((u) => u.nokori()).catch(console.error);   // 前の対戦で入れられなかった報酬があれば、入れる
  const kaku = setInterval(() => { if (S.stage === 'fighting') gamen.waiting?.(kireteiru() > 1000 ? KIRETA : (S.shirase?.bun === jibun ? '' : S.shirase?.bun) || erabiBun(S.shirase?.erabi, S.combat)); }, 400), jibun = modottaBun(na(S.pcName));   // 自分が戻った知らせは、自分には要らない
  await until(() => S.shirase?.over || S.stage === 'problem', Infinity, 150); clearInterval(kaku); gamen.waiting?.('');
  if (S.stage === 'problem') return;
  const junbi = soroeru();
  await until(() => !combat.isInCombat(), 4000);
  await sleep(1200);   // 「戦闘終了」の帯が消えるまで
  await owari(junbi);
}

const mina = (combat) => combat.tabletop.characters.filter((c) => c.location.name === 'table');
/** 自分のキャラを、普通の「卓に出す」で出す。置くのは裏のKP役で、持ち主は送った人になる */
async function putPiece(combat) {
  const deploy = combat.injector.get(cls(await load('libraryDeploy'), 'deployFromLibrary', 'createFromRequest')), mine = () => S.shirase?.sen || S.stage === 'problem' || mina(combat).some((c) => c.isMine && c.getAttribute('libraryId') === S.pcId);
  for (let i = 0; i < 4 && !mine(); i++) { await deploy.deployFromLibrary(S.pcId); await until(mine, 5000); }
  if (!mine()) throw new Error('キャラを卓に出せなかった: ' + (deploy.notice()?.text ?? ''));
}

/** 待合の画面。自分、立てた人、ほかの人、空いた席、頭脳の味方の順に並べる。席の数は部屋から届くので、つながってから出す */
async function matsuGamen(pc) {
  const [{ machiai }, { jibunE, mikataE }] = await Promise.all([import('../gamen/machiai.js'), import('../gamen/tachie.js')]), ji = { v: 'ji', ...(await jibunE(pc)) }, matteru = () => (S.stage === 'tsunagu' || S.stage === 'taiki') && !S.combat.isInCombat();
  const narabi = async () => {
    const s = S.shirase, foe = foeOf({ foe: s.aite }), tomo = s.tomo ?? [], hito = await hokaNoHito(S.combat, s.hito), npc = await mikataE(foe, tomo);
    return [ji, ...hito.map((x) => ({ v: 'hito', ...x })), ...Array.from({ length: Math.max(0, s.seki - 1 - hito.length) }, () => ({ v: 'hito', name: '', e: null, kao: null, matsu: true })), ...tomo.map((x, i) => ({ v: x.v, ...npc[i] }))];
  };
  const l0 = await narabi(); machi = await machiai({ foe: foeOf({ foe: S.shirase.aite }), level: S.shirase.level, seki: l0, onYameru: () => go(HOME) }); S.machi = machi; if (S.stage === 'problem') return machi.kesu(); loading(false);
  (async () => {
    let mae = JSON.stringify(l0), bun = '';
    while (matteru()) {
      const b = kireteiru() > 1500 ? KIRETA : ''; if (b !== bun) machi.shiraseru(bun = b);
      try { const l = await narabi(), ima = JSON.stringify(l); if (ima !== mae && matteru()) { mae = ima; machi.seki(l); } } catch (e) { console.warn('[抽出戦闘] 来た人を並べられない', e); }
      await sleep(300);
    }
  })();
}

/** 結果の画面に要る物をそろえる。報酬は、この端末に、自分の分だけを書く(同じ部屋の勝ちは1回だけ。週の上限も、この端末の合計で見る) */
async function soroeru() {
  const s = S.shirase, over = (S.over = s.over), foe = foeOf({ foe: s.aite }), r = { room: ROOM, foe: s.aite, ...(s.level ? { level: s.level } : {}), pcId: S.pcId, pcName: S.pcName, tomo: [...Array.from({ length: Math.max(1, s.seki - 1) }, () => ({ v: 'hito', name: '' })), ...(s.tomo ?? [])] };
  const hito = (S.hito = S.combat ? await hokaNoHito(S.combat, s.hito).catch(() => []) : []);
  let h = { reward: null, okuru: null }; if (over.verdict === 'win') try { h = await uketoru(r, foe); } catch (e) { console.error(e); }
  // 編成を変えられるのは立てた人だけなので、onChange は渡さない(釦が出ない)
  const v = { verdict: over.verdict, rounds: over.rounds, wake: over.wake, ...h, onAgain: tsuiteiku, onHome: () => go(HOME) };
  return { v, foe, hito, gamen: gamenNo({ v, r, foe, hito, canLook: () => !!S.combat?.tabletop }) };
}
async function owari(junbi = soroeru()) {
  const { v, foe, hito, gamen: no } = await junbi; S.stage = 'result'; S.reward = v.reward;
  try { const dasu = await no; await dasu(); loading(false); } catch (e) { console.error('[抽出戦闘] 結果の画面', e); loading(false); gamen.result?.({ ...v, canLook: !!S.combat, foeName: foe?.name ?? '', allyName: hito.map((x) => x.name).join('と') }); }
}
/** もう一度戦う。立てた人が次の部屋を開いていれば、同じキャラで付いて行く。まだなら、開くまで待つ */
async function tsuiteiku() {
  const saki = () => S.shirase?.tsugi, iku2 = () => iku(sankaSaki({ room: saki(), pcId: S.pcId, foe: S.shirase.aite, level: S.shirase.level })); if (saki()) return iku2();
  loading(true, `${S.shirase?.nushi || '部屋を立てた人'}を待っています`); const c = document.getElementById('solo-loading'), b = Object.assign(document.createElement('button'), { type: 'button', className: 'solo-btn', textContent: 'ホームに戻る', onclick: () => go(HOME) }); c?.append(b);
  await until(() => saki() || S.shirase?.tojita || kireteiru() > 2500 || !tsunagatta && !tsunagari(), Infinity, 100);
  if (saki()) return iku2(); tojiru(); loading(false); problem(TOJITA, null);
}
