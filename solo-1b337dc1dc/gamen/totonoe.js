// 対戦の頁だけの、画面の整え(本体の部品の重なりや、1人で戦うのに要らない物)。見た目だけで済む物は solo.css に書く。
// pl-boot.js が、戦闘が始まって準備の覆いを外す直前に1度だけ呼ぶ。combat は表の頁の戦闘のまとめ役、back() は裏の頁の __nepSoloKp
import { load, cls, fn } from '../seki/mitsukeru.js';

const Q = (s, r = document) => r.querySelector(s), T = (id) => `[data-testid=${id}]`;
const html = document.documentElement;
const put = (k, v) => { if (html.style.getPropertyValue(k) !== v) html.style.setProperty(k, v); };
const mobile = () => document.body.classList.contains('mobile-layout');
const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden' ? r : null; };

export function totonoe({ combat, back } = {}) {
  const off = [], jobs = [];
  /** 裏の頁の、いまの戦闘の中身。同じ端末の中にあるので読める。画面に出してよい物だけに使う */
  const state = () => { try { return back?.()?.combat?.freshState?.() ?? null; } catch { return null; } };
  let mata = 0;
  // 戻った時に画面のどこも変わらない事があるので、出している間だけ、1秒ごとに見直す
  jobs.push(oku, kaisenmae, koyuu(), kakusu, () => { if (modori(state())) mata ||= setTimeout(() => { mata = 0; later(); }, 1000); });
  off.push(() => clearTimeout(mata));
  jobs.push(() => tekiSheet(combat));
  soko(jobs, off);
  fuda(jobs, off);
  okuru(jobs, off);
  tonaeta(jobs, off, combat);
  // 画面のどこかが変わった次の絵で、1度だけ見直す
  let wait = 0;
  const run = () => { wait = 0; for (const f of jobs) try { f(size); } catch (e) { console.error('[無人バトル] 画面の整え', e); } };
  const later = () => { wait ||= requestAnimationFrame(run); };
  const size = new ResizeObserver(later), kids = new MutationObserver(later), looks = new MutationObserver(later);
  kids.observe(document.body, { childList: true, subtree: true });
  for (const e of [html, document.body]) looks.observe(e, { attributes: true, attributeFilter: ['style', 'class'] });
  addEventListener('resize', later);
  off.push(() => { size.disconnect(); kids.disconnect(); looks.disconnect(); removeEventListener('resize', later); cancelAnimationFrame(wait); });
  shouten(off);
  for (const f of [hikidashi, tefuda, utsushi]) f(combat, jobs, off, state).catch((e) => console.error('[無人バトル] 画面の整え', e)).then(later);
  later();
  return { close: () => off.splice(0).forEach((f) => f()) };
}

/** 見えない裏の頁の窓も、開くと焦点を取る。取られている間は、キーの操作とホイールの拡大が表に届かないので、取らせない */
function shouten(off) {
  const ura = () => document.getElementById('nepheria-solo-back'), back = () => setTimeout(() => { const e = document.activeElement; if (e && e === ura()) { e.blur(); focus(); } });
  try { ura().contentWindow.HTMLElement.prototype.focus = () => {}; } catch { /* 取り返すだけにする */ }
  addEventListener('blur', back); off.push(() => removeEventListener('blur', back)); back();
}

// ---- 盤の上に出る1行の置き場所

/** 下の端に並ぶ物。手札、武器の列、移動の帯、固有技の列、それと開戦前や割り込みを聞く窓 */
const DOCK = [...['nepheria-spell-tray', 'nepheria-attack-arm', 'nepheria-move-bar', 'nepheria-tech-tray', 'nepheria-tech-tray-folded'].map(T), '.pw-column .pw-box', 'nepheria-choice-strip>div'].join();
/** スマホでは、応答の問いとスタックも下に並ぶ */
const DOCK_SP = [DOCK, '[data-hud=stack]', T('nepheria-response-band')].join();
/** 下に並ぶ物の、いちばん上の高さ。何も出ていない時は Infinity */
const takasa = () => Math.min(...[...document.querySelectorAll(mobile() ? DOCK_SP : DOCK)].map(seen).filter((r) => r && r.bottom > innerHeight / 3).map((r) => r.top));
/** 「1手戻す」、構えている物の1行、対戦が続いている訳の1行を、下に並んだ物のいちばん上に、下から順に乗せる */
function oku(size) {
  const lines = [T('nepheria-undo-bar-root'), T('nepheria-arm-hint-root'), '#solo-waiting'].map((s) => Q(s)), offer = Q(T('nepheria-auto-offer-strip')), pile = Q('[data-hud=stack]');
  const H = innerHeight, ratio = parseFloat(document.body.style.getPropertyValue('--nepheria-table-ratio'));
  // 引き出しの高さが決まると行動の帯も動く。本体は html の style が変わった時に部品の場所を測り直すので、それを起こす
  if (ratio) put('--solo-r', ratio + ' ' + H);
  if (offer) { put('--solo-ao', Math.round(offer.getBoundingClientRect().bottom) + 'px'); size.observe(offer); }
  if (pile) { put('--solo-sh', (pile.offsetHeight > 1 ? pile.offsetHeight + 4 : 0) + 'px'); size.observe(pile); }
  if (!lines.some(Boolean)) return;
  const ab = parseFloat(html.style.getPropertyValue('--nv-hud-actionbar-top'));
  let top = Number.isFinite(ab) ? ab : H - 96;
  if (ratio) top = Math.min(top, H * ratio - 4);
  for (const e of document.querySelectorAll(mobile() ? DOCK_SP : DOCK)) { size.observe(e); const r = seen(e); if (r && r.bottom > H / 3) top = Math.min(top, r.top); }
  for (const [i, e] of lines.entries()) {
    if (!e) continue;
    size.observe(e);
    put('--solo-y' + (i + 1), Math.round(H - top + 6) + 'px');
    top -= e.offsetHeight + 6;
  }
}

/** 開戦前に開いた手札を、開戦前が終わったら畳む。残ると、自分の番の手札と武器の列の上に乗り続ける */
function kaisenmae() {
  const pop = Q('nepheria-pre-combat-popup');
  if (pop && !Q('nepheria-popup-window', pop)) Q(T('nepheria-spell-tray-close'), pop)?.click();
}

/** 選ぶ物がある呪文: 盤でマスを選び終えて窓が元の大きさに戻ったら、その下にある、次に選ぶ物まで送る */
function okuru(jobs, off) {
  let w = null;
  const look = new MutationObserver(() => { if (w.dataset.compact !== 'true') w.scrollTop = w.scrollHeight; });
  jobs.push(() => { const now = Q(T('nepheria-spell-armed')); if (now === w) return; look.disconnect(); if (w = now) look.observe(w, { attributes: true, attributeFilter: ['data-compact'] }); });
  off.push(() => look.disconnect());
}

/** 開戦前の呪文を唱えた後は、解決が終わるまで、手札と開戦前の窓を出さない(消すのは solo.css)。盤で起きる事が隠れるため */
function tonaeta(jobs, off, combat) {
  let armed = false, until = 0, yameta = -1e9;
  const set = (on) => document.body.toggleAttribute('data-solo-tonaeta', on);
  const yameru = (e) => { if (e.key === 'Escape' || e.target.closest?.(T('nepheria-spell-inline-cancel'))) yameta = performance.now(); };
  const miru = () => {
    const now = !!Q('nepheria-pre-combat-popup ' + T('nepheria-spell-armed')), t = performance.now();
    // 唱えてから、裏の頁の返事で解決待ちに並ぶまでの間も、手札を出さない。断られた時は、1.2秒で手札に戻る
    if (armed && !now && t - yameta > 600) { until = t + 1200; setTimeout(miru, 1250); }
    armed = now;
    set(!now && !!Q('nepheria-pre-combat-popup') && (t < until || combat.spellStack().some((e) => e.kind === 'spell' && !!combat.controlledActor(e.ownerId))));
  };
  jobs.push(miru);
  for (const k of ['click', 'keydown']) { addEventListener(k, yameru, true); off.push(() => removeEventListener(k, yameru, true)); }
  off.push(() => set(false));
}

/** 固有技: 相手を選んで使った後は、札の窓を閉じる。本体は、相手を選ばない技の後だけ閉じる。やめた時は札が選ばれたまま残るので、使った時と見分けられる */
function koyuu() {
  let was = false;
  return () => {
    const t = Q(T('nepheria-tech-tray')), folded = t?.dataset.folded === 'true';
    if (was && t && !folded && !Q('[aria-pressed=true]', t)) Q(T('nepheria-tech-tray-close'), t)?.click();
    was = folded && !!Q(T('nepheria-arm-hint'));
  };
}

/** 駒の下に出る「射程外」の札は、下に並ぶ物に重なる時は、駒の名札の上に出す */
function fuda(jobs, off) {
  let e = null;
  const naosu = () => { const want = parseFloat(e.style.top) + 28 > takasa() ? '0 -118px' : ''; if (e.style.translate !== want) e.style.translate = want; }, look = new MutationObserver(naosu);
  jobs.push(() => { const now = Q(T('nepheria-aim-reason')); if (now === e) return; look.disconnect(); if (e = now) { look.observe(e, { attributes: true, attributeFilter: ['style'] }); naosu(); } });
  off.push(() => look.disconnect());
}

/** 倒れた味方が戻るラウンドを、戻るまでの間、順番の帯の下の段に出す(solo.css)。盤の上の1行が同じ事を言っている間は出さない */
function modori(st) {
  const said = Q('#solo-waiting')?.textContent ?? '', now = st?.inCombat ? st.round.number : Infinity;
  const text = Object.values(st?.actors ?? {}).filter((a) => a.side === 'pc' && !a.summoner && !a.summonKind && (a.isolated || a.banished) && a.banishReturn?.returnRound > now && !said.startsWith(a.name)).map((a) => `${a.name} ${a.banishReturn.returnRound}ラウンドに戻る`).join('\n');
  if (text) put('--solo-modori', JSON.stringify(text).replaceAll('\\n', '\\a '));
  if (html.hasAttribute('data-solo-modori') !== !!text) html.toggleAttribute('data-solo-modori', !!text);
  return !!text;
}

/** 記録の一番下を見ている人は、列の高さが変わっても、一番下のままにする。ずれると、本体は新しい行を追わなくなる */
function soko(jobs, off) {
  let l = null, at = true;
  const look = () => { at = l.scrollHeight - l.scrollTop - l.clientHeight < 40; }, size = new ResizeObserver(() => { if (l && at) l.scrollTop = l.scrollHeight; });
  const drop = () => { if (l) { size.unobserve(l); l.removeEventListener('scroll', look); } l = null; };
  jobs.push(() => { const now = Q('chat-window ' + T('chat-log-scroll')); if (now === l) return; drop(); if (l = now) { look(); l.addEventListener('scroll', look, { passive: true }); size.observe(l); } });
  off.push(drop);
}

/** スマホの下のメニューから、発言の道具と、HPを手で変えられる持ちキャラの一覧を除く。印が無いので、絵の名前で見分ける */
/** 敵のシートの「(装備込み 43)」を隠す。本体が能力値から計算し直した数で、荷物に書いた敵の本当の値(すぐ左の数)と食い違う */
function tekiSheet(combat) {
  const l = document.querySelectorAll(T('nepheria-sheet-effective')); if (!l.length) return;
  const teki = new Set(combat.tabletop.characters.filter((c) => c.location.name === 'table' && !c.hasOwner).map((c) => c.name));   // 持ち主のいない駒
  for (const u of l) if (teki.has(Q(T('status-name'), u.closest(T('character-status')) ?? u)?.textContent.trim())) for (const v of u.querySelectorAll(T('nepheria-effective-value'))) v.parentElement.style.display = 'none';
}

function kakusu() {
  for (const i of document.querySelectorAll('app-mobile-shell :is(nav,li) i')) if (/^(groups|chat)$/.test(i.textContent.trim())) (i.closest('li') ?? i.closest('button')).style.display = 'none';
  // スマホの「自動化の設定」は、PCの「戦闘の操作」と同じ窓を開く(防御と反応の聞き方、演出の見せ方)。名前を揃える
  for (const s of document.querySelectorAll('app-mobile-shell li button>span')) if (s.textContent === '自動化の設定') s.firstChild.data = '戦闘の操作';
  // チャット設定の窓から、会話のためのタブと、部屋の全員で分け合う設定を除く
  for (const e of document.querySelectorAll('chat-message-setting :is(section,label)')) if (e.localName === 'label' ? /^(情報|雑談)$/.test(e.textContent.trim()) : e.textContent.includes('部屋の全員に共有されます')) e.style.display = 'none';
  // 機会攻撃の武器の札は、武器と技能の名前が同じ時に「こぶし こぶし 50%」と重なる
  for (const b of document.querySelectorAll('[data-testid^=nepheria-opportunity-weapon-]')) { const n = b.firstChild, t = n?.data?.replace(/^(\s*)(.+) \2 /, '$1$2 '); if (t && t !== n.data) n.data = t; }
  // 敵の能力は初めから全部並ぶので、「使われた物から順に」の案内は合わない
  for (const e of document.querySelectorAll(`${T('nepheria-enemy-panel')} section>div`)) if (!e.children.length && e.textContent.trim() === '使われた物から順に、ここに載ります') e.style.display = 'none';
  if (!mobile()) return;
  // 「光った駒を押す(Tab で選んで Enter・Esc で解除)」などの、かっこの中のキーの案内は、キーの無いスマホでは出さない
  for (const g of document.querySelectorAll(T('nepheria-arm-hint-text') + ',' + T('nepheria-spell-inline-guide') + ',' + T('nepheria-tech-tray-folded') + '>span')) for (const n of g.childNodes) if (/\([^)]*(Tab|Enter|Esc)[^)]*で(解除|やめる)\)/.test(n.data)) n.data = n.data.replace(/\([^)]*(Tab|Enter|Esc)[^)]*で(解除|やめる)\)/, '');
  // 「札をもう一度押す(Enter)で発動」「宣言できます(Enter)」も、スマホでは出来ない。すぐ下のボタンで足りる
  for (const g of document.querySelectorAll(T('nepheria-spell-inline-guide') + ',' + T('nepheria-interrupt-hint'))) g.hidden = g.textContent.includes('(Enter)');
}

/** スマホの手札: 選ぶ間だけ出す。発動した後と「手札を畳む」の後は、見出しの1行も残さずにしまい、盤と結果を見せる。「呪文」でまた開く */
async function tefuda(combat, jobs) {
  const layers = combat.injector.get(cls(await load('main'), 'request', 'release', 'ownActionStarted'));
  let picking = false;
  jobs.push(() => {
    const bar = mobile() && Q(T('nepheria-action-bar')), hand = bar && Q('nepheria-action-bar .kh'), away = bar && bar.dataset.away === 'true';
    if (hand && !away && layers.openId() === (hand.hasAttribute('data-folded') ? null : 'hand') && (picking || layers.isFolded('hand'))) layers.release('hand');
    picking = !!hand && away;
  });
}

// ---- 盤の映し方

/** 自分の番の始めに、立っている駒のどれかが画面の外か帯の裏にいる時だけ、全員が入る所へ1度だけ映し直す。スマホは始めにも合わせる(引き出しを畳んで、盤が縦に伸びるため)。
 *  呪文や武器を構えた時に、選べる相手や射程の外の相手が窓や帯の裏にいる時と、答えを聞く窓(攻撃を受ける窓、機会攻撃、問いの帯)が駒を隠す時も、1度だけ映し直す。
 *  それと、盤が画面から出切る所へは動かせないようにする */
async function utsushi(combat, jobs, off, state) {
  const { CanvasBoardComponent: { prototype: board } } = await load('canvasBoard'), C = await load('combat'), frame = board.buildFrame;
  const aim = combat.injector.get(cls(await load('main'), 'dropAt', 'pickFromFan')); // 構えている物と、選べる相手
  const cam = fn(C, 'orthoScale:'), toView = fn(C, 'depth:', 'boardW'), toBoard = fn(C, '1e-9'), fit = fn(C, 'x1:', 'boardW'); // 本体の、盤と画面の位置の計算
  const ban = await new Promise((ok) => { board.buildFrame = function () { board.buildFrame = frame; ok(this); return frame.call(this); }; });
  const g = ban.gesture, move = g.setTransform;
  shirushi(ban, off);
  const camera = () => { const r = ban.rootEl(), t = ban.tabletop.currentTable, G = t.gridSize; return cam({ viewW: r.clientWidth, viewH: r.clientHeight, boardW: t.width * G, boardH: t.height * G, panX: g.viewPositionX, panY: g.viewPositionY, panZ: g.viewPositionZ, rotX: g.viewRotateX, rotY: g.viewRotateY, rotZ: g.viewRotateZ, ortho: g.orthographicProjection }); };
  /** 盤の見える所: 順番の帯(その下に出る問いの帯と、広い画面の攻撃を受ける窓も)の下から、下に並ぶ物の上まで。広い画面では、左の一覧と右の記録の間で、構えた時に出る帯(約110px)の上まで */
  const mado = () => {
    const r = ban.rootEl().getBoundingClientRect(), heads = ['nepheria-turn-order-bar', 'nepheria-auto-offer-strip', ...mobile() ? [] : ['nepheria-response-band']].map((k) => Q(T(k))).map((e) => (e && seen(e))?.bottom).filter((y) => y < innerHeight / 2), list = mobile() ? null : Q(T('nepheria-session-roster') + '[data-battle=true]');
    const bar = parseFloat(html.style.getPropertyValue('--nv-hud-actionbar-home')), side = mobile() ? 0 : parseFloat(getComputedStyle(html).getPropertyValue('--nepheria-chat-inset')) || 0;
    const top = Math.max(...heads.length ? heads : [66]) - r.top, bottom = Math.min(r.height, (bar > innerHeight / 2 ? bar : r.bottom - (mobile() ? 140 : 100)) - r.top - (mobile() ? 0 : 110), takasa() - r.top - 8);
    return { left: Math.max(0, (list && seen(list)?.right || 0) - r.left), right: r.width - side, top, bottom: Math.max(bottom, top + 80) };
  };
  /** 盤に立っていて、遊ぶ人に見えている駒の、マスの真ん中(盤の座標)と、丸の真ん中の高さ(画面の座標。マスより20px ほど上) */
  const koma = () => { const st = state(), G = ban.tabletop.currentTable.gridSize; return ban.tabletop.characters.filter((c) => { const a = st?.actors[c.identifier]; return a && a.onField && !a.dead && !a.incapacitated && !a.banished && !a.isolated && ban.scene?.pieceCenter(c.identifier); }).map((c) => ({ id: c.identifier, x: c.location.x + (c.size || 1) * G / 2, y: c.location.y + (c.size || 1) * G / 2, maru: ban.scene.pieceCenter(c.identifier).y })); };
  let glide = 0;
  const stop = () => { cancelAnimationFrame(glide); glide = 0; };
  const awaseru = (ms) => {
    const list = koma(), c = camera(), G = 2 * ban.tabletop.currentTable.gridSize, xs = list.map((k) => k.x), ys = list.map((k) => k.y);
    if (!list.length || c.viewW < 2 || c.viewH < 2) return;
    const to = fit(c, 0.02, { x0: Math.max(0, Math.min(...xs) - G), y0: Math.max(0, Math.min(...ys) - G), x1: Math.min(c.boardW, Math.max(...xs) + G), y1: Math.min(c.boardH, Math.max(...ys) + G) }, mado());
    const t0 = performance.now(), { panX, panY, panZ } = c; if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 0;
    const step = () => { const k = ms ? Math.min(1, (performance.now() - t0) / ms) : 1, e = 1 - (1 - k) ** 3; move.call(g, panX + (to.panX - panX) * e - g.viewPositionX, panY + (to.panY - panY) * e - g.viewPositionY, panZ + (to.panZ - panZ) * e - g.viewPositionZ, 0, 0, 0); glide = k < 1 ? requestAnimationFrame(step) : 0; };
    stop(); step();
  };
  const hidden = () => { const c = camera(), m = mado(); return koma().some((k) => { const p = toView(c, k.x, k.y); return p.x < m.left + 8 || p.x > m.right - 8 || k.maru < m.top + 12 || p.y > m.bottom - 8; }); };

  // 見える所の真ん中に、いつも盤のどこかが在るようにする
  g.setTransform = function (...a) {
    move.apply(this, a);
    const c = camera(), m = mado(), x = (m.left + m.right) / 2, y = (m.top + m.bottom) / 2, p = c.viewW < 2 ? null : toBoard(c, x, y);
    if (!p) return;
    const q = toView(c, Math.min(c.boardW, Math.max(0, p.x)), Math.min(c.boardH, Math.max(0, p.y))), dx = (x - q.x) / q.scale, dy = (y - q.y) / q.scale;
    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) move.call(this, dx, dy, 0, 0, 0, 0);
  };
  let turn = '', touch = false;
  const down = () => { touch = true; stop(); }, up = () => { touch = false; };
  for (const [k, f] of [['pointerdown', down], ['pointerup', up], ['pointercancel', up], ['wheel', stop]]) addEventListener(k, f, { capture: true, passive: true });
  off.push(() => { delete g.setTransform; stop(); for (const [k, f] of [['pointerdown', down], ['pointerup', up], ['pointercancel', up], ['wheel', stop]]) removeEventListener(k, f, { capture: true }); });
  const mine = () => { const me = combat.myActingCharacter(); return me ? combat.viewPayload().round + '/' + me.identifier : ''; };
  /** 前の者の動きと演出が済んでから見る。もう何かを選び始めていたら、狙いがずれるので動かさない */
  const miru = async (key) => { for (let i = 0; i < 30; i++) { await new Promise((r) => setTimeout(r, 100)); if (mine() !== key || touch) return; if (!combat.walking.size && !combat.fx.inFlight) break; } if (![...document.querySelectorAll(DOCK)].some(seen) && hidden()) awaseru(240); };
  jobs.push(() => { const now = mine(); if (now === turn) return; turn = now; if (now) miru(now); });
  /** その駒の丸の真ん中か足もと(26)に、窓や帯が乗っている。答えを聞く窓は上から掛かるので、丸の上の端(-18)も見る */
  const ura = (id, up = 0) => { const p = ban.scene?.pieceCenter(id), o = ban.origin(); return !!p && [up, 0, 26].some((d) => !ban.rootEl().contains(document.elementFromPoint(o.left + p.x * o.s, o.top + p.y * o.s + d))); };
  let kamae = '';
  const kamaeta = (key) => setTimeout(() => {
    if (key !== kamae || touch) return;
    if (glide) return kamaeta(key);
    const a = aim.state(), ids = a ? [...a.candidateIds, ...Object.keys(a.invalid ?? {}).filter((id) => a.owner === 'arm' || a.invalid[id].startsWith('射程'))].filter((id) => id !== a.sourceId) : koma().map((k) => k.id); // 射程の外の相手にも訳の札が出るので数える
    if (ids.some((id) => ura(id, a ? 0 : -18))) awaseru(240);
  }, 80);
  const KIKU = ['[data-testid^=nepheria-opportunity-attack-]', T('nepheria-response-band'), T('nepheria-auto-offer-strip')]; // 答えを聞く窓
  jobs.push(() => { const a = aim.state(), now = a ? a.sourceId + ' ' + (a.announce?.label ?? a.owner) : KIKU.filter((s) => Q(s)).join(); if (now === kamae) return; kamae = now; if (now) kamaeta(now); });
  // 窓の大きさを変えたせいで、駒が画面の外か帯の裏に入った時も、1度だけ映し直す
  let haba = 0; const kawatta = () => { clearTimeout(haba); haba = setTimeout(() => { if (!touch && !glide && hidden()) awaseru(240); }, 300); };
  addEventListener('resize', kawatta); off.push(() => { clearTimeout(haba); removeEventListener('resize', kawatta); });
  if (mobile()) setTimeout(() => awaseru(0), 100);
}

/** 潮溜まりなどの名札は、頭にマスの印を含む(「潮 潮溜まり」)。名札の在るマスと、名札が届く左右のマスには、同じ印を重ねて出さない。実物の方に被せるので、名札をまとめる働き(hataraki.js)の後に効く */
function shirushi(ban, off) {
  const C = globalThis.__nepCls?.get('boardParts'), parts = C && Object.values(ban).find((v) => v instanceof C), made = new WeakMap();
  if (!parts) return;
  parts.build = function () {
    const r = C.prototype.build.call(this);
    if (made.has(r)) return made.get(r);
    const G = ban.tabletop.currentTable.gridSize, at = (s, mark, i = 0) => [Math.floor(s.at[0] / G) + i, Math.floor(s.at[1] / G), mark].join();
    const names = new Set(r.shapes.filter((s) => s.kind === 'label' && s.bg).flatMap((s) => [-1, 0, 1].map((i) => at(s, s.text.split(' ')[0], i))));
    // sig が前と同じだと、もう描いた絵のまま描き直されない
    const out = names.size ? { ...r, sig: r.sig + '印', shapes: r.shapes.filter((s) => s.kind !== 'label' || s.bg || !names.has(at(s, s.text))) } : r;
    made.set(r, out);
    return out;
  };
  off.push(() => { delete parts.build; });
}

// ---- スマホの、盤の下の引き出し

/** 取っ手とメニューだけを残して畳んでおき、盤を広く見せる。取っ手を押すと開け閉めする。訓練場では、道具の板も残す */
async function hikidashi(combat, jobs, off) {
  const layout = combat.injector.get(cls(await load('main'), 'setTableRatio', 'useDesktopLayout'));
  const KEY = 'ui-mobile-layout', OPEN = 0.45, before = layout.tableRatio(), HANDLE = 'app-mobile-shell>div>.cursor-row-resize';
  const sheet = () => (mobile() ? Q('app-mobile-shell>div') : null);
  let folded = true, raised = false, miru = false, from = null;
  const low = (s) => { let h = 0; for (const e of s.children) if (e.matches('.cursor-row-resize,nav,.kn')) h += e.offsetHeight; return 1 - h / innerHeight; };
  const set = (r) => { if (Math.abs(layout.tableRatio() - r) > 0.0005) layout.tableRatio.set(r); };
  const open = () => { folded = false; set(OPEN); requestAnimationFrame(() => { const l = Q('chat-window ' + T('chat-log-scroll')); if (l) l.scrollTop = l.scrollHeight; }); };
  const keep = (size) => {
    const s = sheet(), ita = html.classList.contains('kn-open');
    if (!s) return;
    const h = Q(HANDLE); if (h && !h.hasAttribute('role')) { h.setAttribute('role', 'button'); h.setAttribute('aria-label', '記録'); }
    // 訓練場の道具を開いた時は、中身が見える高さまで上げ、閉じたら戻す
    if (ita && folded) { folded = false; raised = true; set(OPEN); }
    if (!ita && raised) { raised = false; folded = true; }
    // 結果の窓の「記録を見る」では、記録を開いておく
    if (!!Q('#solo-modoru') !== miru) { miru = !miru; miru ? open() : (folded = true); }
    if (folded) set(low(s));
    const k = Q('.kn', s); if (k) size.observe(k);
  };
  jobs.push(keep);
  const down = (e) => { from = e.target.closest?.(HANDLE) ? { y: e.clientY, t: performance.now() } : null; };
  // 本体が取っ手の動きを受け終わってから決める
  const up = (e) => { const f = from; from = null; if (f) setTimeout(() => { const s = sheet(); if (!s) return; raised = false; if (Math.abs(e.clientY - f.y) < 6 && performance.now() - f.t < 600) folded ? open() : (folded = true); else folded = e.clientY / innerHeight > low(s) - 0.06; if (folded) set(low(s)); }); };
  // 引き出しの高さは、ふだんの卓と同じ所に覚えられる。対戦の頁の高さを、ふだんの卓に持ち込まない
  const back = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (v) localStorage.setItem(KEY, JSON.stringify({ ...v, tableRatio: before })); } catch { /* 覚えられないだけ */ } };
  addEventListener('pointerdown', down, true); addEventListener('pointerup', up, true); addEventListener('pagehide', back);
  off.push(() => { removeEventListener('pointerdown', down, true); removeEventListener('pointerup', up, true); removeEventListener('pagehide', back); });
}
