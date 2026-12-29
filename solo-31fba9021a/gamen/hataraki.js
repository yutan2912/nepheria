// 対戦の頁だけの、本体の働きの直し(表の頁)。pl-boot.js が totonoe.js と同じ時に1度だけ呼ぶ。
// 本体の部品は1文字の名前で書き出されるので、メソッドの名前から探す(seki/mitsukeru.js)。
// 書き出されていない部品は、naoshi.mjs の「名乗る行」がクラスを __nepCls に置く。読み込まれるのが後の物もあるので、来た時に直す
import { reachOf } from '../seki/ura-naosu.js';
import { load, obj } from '../seki/mitsukeru.js';
import jurisHard from './juris-hard.js';
import { aruiteTonaeru } from './todoku.js';

const AGAIN = '札をもう一度押す(Enter)で発動';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const safe = (what, f) => (...a) => { try { return f(...a); } catch (e) { console.error('[無人バトル] ' + what, e); } };

/** 名乗ったクラスを直す。もう来ている物はすぐ、まだの物は来た時に */
const matsu = new Map();
globalThis.__nepClsOn = (name, C) => { const l = matsu.get(name) ?? []; matsu.delete(name); for (const f of l) f(C); };
function onClass(name, fix) { const f = safe(name, fix), C = globalThis.__nepCls?.get(name); if (C) f(C); else matsu.set(name, [...(matsu.get(name) ?? []), f]); }
/** 部品が作られる時に代入される計算を、別の計算で包む。make は (部品, 元の計算) から新しい計算を作る */
const wrap = (C, key, make) => Object.defineProperty(C.prototype, key, { configurable: true, set(real) {
  const mine = make(this, real);
  Object.defineProperty(this, key, { value: () => { try { return mine(); } catch (e) { console.error('[無人バトル] ' + key, e); return real(); } }, writable: true, configurable: true, enumerable: true });
} });

/** 対戦の画面と一緒に作られて、直しが届いた時にはもう出来ている部品の計算を直す。naoshi.mjs で、その計算の名前も書いて名乗らせておく。make は (部品, 元の計算) から値を返す */
const kae = (name, key, make) => { (globalThis.__nepKae ??= {})[`${name}.${key}`] = (it, real) => { try { return make(it, real); } catch (e) { console.error('[無人バトル] ' + key, e); return real(); } }; };

export async function hataraki({ combat, back } = {}) {
  /** 裏の頁の、いまの戦闘の中身。同じ端末の中にあるので読める。画面に出してよい物だけに使う */
  const state = () => { try { return back()?.combat?.freshState?.() ?? null; } catch { return null; } };
  const steps = { hani: () => hani(combat, state), ginou: () => ginou(combat, state), kiroku: () => kiroku(combat), hazure: () => hazure(combat), nafuda: () => nafuda(combat), toi: () => toi(combat, state), setsumei: () => setsumei().catch((e) => console.error('[無人バトル] 技の説明', e)) };
  for (const [name, f] of Object.entries(steps)) safe(name, f)();
}

/** 範囲の呪文と、割り込みのコスト */
function hani(combat, state) {
  // 相手の候補。本体は手番の順番から作るが、開戦前発動の間は順番がまだ無く、味方も敵も選べず、範囲にも入らない。その間は、順番に並ぶ者(規則の並べ方と同じ条件)を自分で数える。
  // 隔離・追放で盤にいない者は入れない
  const targets = combat.attackTargets, stands = (a) => a.onField && !a.dead && !a.noTurn && (!a.summonKind || a.ownSpeed);
  combat.attackTargets = function (id) {
    this.objectChange.versionOf(id)();   // 自分の駒が動いた時も、候補と射程を計り直す。無いと、歩いた直後に構えた時、歩く前の場所で「射程外」のままになり、隣の敵を押しても選べない
    const v = this.publicPayload(), off = v.offField ?? [], mae = v.phase === 'combat' && !v.order?.length, s = mae ? state() : null;
    // 招かれた人の頁では裏の中身(state)を読めないので、みんなに配られている陣営の表と、盤の駒だけで数える
    const list = mae ? Object.keys(v.sides ?? {}).filter((k) => k !== id && (!s || s.actors[k] && stands(s.actors[k]))).map((k) => this.objectStore.get(k)).filter((c) => c && (s || c.location?.name === 'table')) : targets.call(this, id);
    return list.filter((c) => !off.includes(c.identifier));
  };

  // 割り込みで唱えると行動権を使う時の一文(回避の窓と同じ字)。使わない唱え方は、規則の払い方(5.1.1)と同じ順で除いて、空にする
  const action = (form) => {
    if (!form.responding() || form.freeCast() || form.mode() === 'recast') return '';
    const kw = form.spell().keywords ?? [], quick = kw.includes('瞬唱'), how = form.build().extra ?? {};
    if (kw.includes('刹那') && !quick || how.asContestFor) return '';
    if (how.respondTo && !(quick && state()?.spells?.[form.spell().id]?.interrupt)) return '';
    return combat.optionsFor(form.character().identifier).actionMode === 'borrowed' ? '行動権を使う(自分の番の行動権を前借り)' : '行動権を使う';
  };
  onClass('castForm', (C) => {
    aruiteTonaeru(C, { combat, state }).catch((e) => console.warn('[抽出戦闘] 歩いて唱える', e));
    // 味方だけ・敵だけに効く範囲では、効かない側に印と名前を出さない。どちらに効くかが決まっている範囲は、味方を巻き込む事が無い
    const reach = (form) => reachOf(state()?.spells?.[form.spell().id]);
    const teki = (form) => { const me = form.character(), all = form.everyone(); return reach(form)?.foe === false ? null : form.areaMembers().filter((id) => { const c = all.find((x) => x.identifier === id); return c && form.hostile(me, c); }).length; };
    // 敵だけに向ける呪文か。物や場を置く呪文と、味方にも効く呪文は、敵のいない所で唱える意味がある
    const muke = (form) => { const d = state()?.spells?.[form.spell().id], t = JSON.stringify([d?.effect, d?.modes]); return !!d && !/"type":"place|friendlyTargets|allyTargets/.test(t) && (form.spec().harmful === true || form.spec().side === 'hostile' || t.includes('hostileTargets')); };
    const masu = erabu(C, state, teki, (form) => teki(form) === 0 && muke(form));
    // 自分を中心にした円は、置く所を選ばないので、札を押した時に決まってしまう。自分に唱える呪文と同じに、2回目か「発動する」で決める。盤でマスを選んでいる間は、まだ唱えない
    wrap(C, 'flow', (form, real) => { safe('マスの選び', masu.add)(form, real); return () => { const f = real(); return f.shape === 'area' && !f.hold && form.areaFixed() ? { ...f, shape: 'self', autoFire: false } : f.autoFire && form.pick.picking() ? { ...f, autoFire: false } : f; }; });
    wrap(C, 'guide', (form, real) => () => (form.flow().shape === 'self' && form.areaFixed() ? AGAIN : masu.guide(form) ?? real()));
    wrap(C, 'areaAuto', (form, real) => () => {
      const ids = real(), to = ids.length ? reach(form) : null;
      if (!to) return ids;
      const me = form.character(), all = form.everyone();
      return ids.filter((id) => { const who = all.find((c) => c.identifier === id); return !who || (form.hostile(me, who) ? to.foe : to.friend); });
    });
    wrap(C, 'areaAllies', (form, real) => () => { const list = real(); return list.length && reach(form) ? [] : list; });
    wrap(C, 'costView', (form, real) => () => { const v = real(), label = action(form); return label ? { ...v, parts: [...v.parts, { id: 'action', label, tone: 'resist' }] } : v; });
  });
  // 置く所を選ばない円では、範囲は盤の円と印で分かる。範囲に入れるかを選び直す札は出さない(規則では選べない)
  style('[data-testid=nepheria-area-pick]:has([data-testid=nepheria-area-fixed])>:is(:has(>[data-testid=nepheria-area-fixed]),[data-testid=nepheria-area-members]){display:none!important}');
}

/** 盤でマスを選んで唱える呪文の決め方。numOf は、範囲にいる敵の数を返す(敵に効かない範囲では null)。kara は、敵に向ける呪文なのに、範囲に敵がいない時だけ真
 *  ・指では、1回目で範囲と当たる相手を見せ、同じ所をもう1度押すか「発動する」で決める(移動と同じ)。マウスは、動かしている間に範囲が見えているので、本体のまま1回で決める。範囲に敵がいない時は、押し間違いで無駄にしないように「発動する」だけで決める
 *  ・「2〜4つ」のように数を選べる呪文は、本体では上限まで選ばないと次へ進めない。足りる数になったら「ここで決める」か Enter で進める
 *  ・通る道を選ぶ呪文(《鉄騎の進軍》)は、本体ではどのマスも選べて、決めた後に規則が断る。直前のマスの隣だけを選べるようにし、断られる道では決められないようにする */
function erabu(C, state, numOf, kara) {
  const KOKO = 'nepheria-spell-cells-confirm', same = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y;
  // 移動のマス選び(needsSecondTap)と同じ見分け。まだ何も押していない時(案内の字)は、指で使う画面かで決める
  const finger = (e) => document.body.classList.contains('mobile-layout') || (e?.pointerType ? e.pointerType === 'touch' : matchMedia('(hover:none)').matches);
  const own = new Map(), live = () => [...own.keys()].reverse().find((f) => f.host.nativeElement.isConnected);
  const mine = (form) => { const s = form.pick.session(); return form.inline() && form.pick.picking() && s?.casterId === form.character().identifier && !s.sticky && !s.cells ? s : null; };
  /** 選び終わった時に唱えられる呪文の、選んでいる間 */
  const fires = (form) => (own.get(form)().autoFire && !form.areaFixed() ? mine(form) : null);
  /** 数を選べる呪文の、選んでいる間 */
  const some = (form) => { const p = form.spec().cellsPick; return p && p.min < p.max && !form.cellsAuto() && mine(form)?.multi ? p : null; };

  let rules = null; load('rules').then((m) => { rules = m.rulesModules; }, () => {});
  /** 道の検査は、規則の物をそのまま使う。from から cells を通る時に断られる訳。loose は、1マスずつ見る時(長さと、終わりの場所は見ない) */
  const michi = (form, cells, from, loose) => {
    const s = state(), me = s?.actors[form.character().identifier], to = form.targets()[0], step = me && rules?.spellG7.stepsOf(s.spells[form.spell().id]).find((e) => e.type === 'ironAdvance');
    return step && to ? rules.spellG7.ironPathProblem(s, from ? { ...me, pos: from } : me, loose ? { ...step, minLength: 1, minDistance: 0, reduceBy: -99 } : step, to, cells) : null;
  };
  /** 選んだ道が、このままでは断られる訳。まだ足りない間は言わない */
  const damena = (form) => { const p = form.spec().cellsPick; return p?.kind === 'path' && form.g7.cells().length >= p.min ? michi(form, form.g7.cells()) : null; };
  /** 道の次のマスに選べない訳(盤の本体が、暗くしたマスと、重ねた所の字で見せる)。最後に選んだマスは、もう1度押すと取り消せるので、選べる */
  const tsugi = (form, c) => {
    const l = form.pick.chosen(), from = l.at(-1) ?? form.pick.originCell();
    if (l.some((x) => same(x, c))) return same(from, c) ? null : '選択済み';
    if (!from || Math.max(Math.abs(c.x - from.x), Math.abs(c.y - from.y)) !== 1) return '隣ではありません';
    return /^移動経路/.test(michi(form, [c], from, true) ?? '') ? '埋まっています' : null;
  };
  const tadoru = (form, c) => {
    const pick = form.pick, l = pick.chosen();
    if (!same(l.at(-1), c)) return pick.choose(c);
    pick.chosen.set(l.slice(0, -1)); pick.selected.set(l.at(-2) ?? null); form.g7.cells.set([...pick.chosen()]);
  };

  const tap = (form, s, c) => {
    const pick = form.pick, many = s.multi?.max > 1, list = pick.chosen();
    if (many ? list.some((x) => same(x, c)) : same(pick.selected(), s.mode === 'area' ? pick.limit(c).aim : c)) { if (form.touched() && !form.build().problems.length && !form.moveNeededNote() && !(s.mode === 'area' && kara(form))) pick.stopPicking(); return; }
    const ok = pick.reachable(c);
    if (!many) { pick.selected.set(null); pick.chosen.set([]); form.cell.set(null); if (form.cellsAuto()) form.g7.cells.set([]); }
    else if (ok && list.length >= s.multi.max) pick.chosen.set(list.slice(0, -1));
    if (ok) pick.choose(c);
    pick.startPicking(); pick.hover.set(c);
  };

  // 本体の見出しには無いので、「やめる」の前に自分で置く
  let raf = 0;
  const koko = () => {
    const form = live(), p = form && some(form), head = p ? form.host.nativeElement.querySelector('[data-testid=nepheria-spell-inline-head]') : null;
    let b = document.querySelector(`[data-testid=${KOKO}]`);
    if (b && b.parentNode !== head) { b.remove(); b = null; }
    if (!head) return;
    if (!b) {
      b = Object.assign(document.createElement('button'), { type: 'button', textContent: 'ここで決める', onclick: () => live()?.confirmArmed(), className: 'min-h-11 shrink-0 rounded-[10px] border-0 bg-[#3b82f6] px-4 text-sm font-black whitespace-nowrap text-white disabled:cursor-not-allowed disabled:bg-[#4a4f5a] disabled:text-[#9aa3b0]' });
      b.dataset.testid = KOKO; head.insertBefore(b, head.querySelector('[data-testid=nepheria-spell-inline-cancel]'));
    }
    b.disabled = form.g7.cells().length < p.min || !!damena(form);
  };
  style(`body.mobile-layout [data-testid=nepheria-spell-inline-head]>[data-testid=${KOKO}]{grid-area:5/1/6/-1;margin-top:4px}
[data-testid=nepheria-spell-inline-head]:has(>[data-testid=${KOKO}])>nepheria-keyword-declare{display:none}`);
  const confirm = C.prototype.confirmArmed;
  C.prototype.confirmArmed = function () {
    const p = some(this); if (!p) return confirm.call(this);
    if (this.g7.cells().length < p.min || damena(this)) return false;
    this.pick.stopPicking(); return true;
  };
  // 道を選ぶ間に駒を押しても、先に選んだ相手は変えない(本体は、駒を押すたびに相手を付け外しする)。駒のいるマスは、押せない訳だけを出す
  const toggle = C.prototype.toggleInSlot;
  C.prototype.toggleInSlot = function (...a) { if (!this.pick.picking() || some(this)?.kind !== 'path') return toggle.apply(this, a); };
  wrap(C, 'build', (form, real) => () => { const b = real(), no = damena(form); return no ? { ...b, problems: [no, ...b.problems] } : b; });
  wrap(C, 'confirmInHead', (form, real) => () => { const s = !real() && fires(form); return real() || !!s && (finger() || s.multi?.max > 1); });

  const add = (form, real) => {
    for (const f of own.keys()) if (!f.host.nativeElement.isConnected) own.delete(f);
    own.set(form, real);
    const pick = form.pick; if (pick.__nepErabu) return;
    pick.__nepErabu = 1; pick.detach(); // 元の関数で付いている物は、替える前に外す
    const click = pick.onClick, move = pick.onMove, begin = pick.begin, now = () => { const f = live(); return f ? fires(f) : null; };
    const path = () => { const f = live(); return f && some(f)?.kind === 'path' ? f : null; };
    /** 盤の上を押したのか、なぞっただけなのかは、本体の見分けに任せて、押したマスだけを受け取る。any は、届かないマスも受け取る時 */
    const osu = (e, any) => {
      const at = pick.hover(); let c = null;
      pick.hover.set(null); pick.choose = (x) => { c = x; }; if (any) pick.reachable = () => true;
      try { click(e); } finally { delete pick.choose; delete pick.reachable; }
      if (!c) pick.hover.set(at);
      return c;
    };
    // 「盤面で選ぶ」と「置き直す」は、どちらもここを通る。前に選んだ道は、残さずに空から始める
    pick.begin = (s) => {
      const form = live(); if (!s?.multi || s.cells || form?.spec().cellsPick?.kind !== 'path') return begin.call(pick, s);
      form.g7.cells.set([]); begin.call(pick, { ...s, michi: true, inReach: (c) => !tsugi(form, c), whyNot: (c) => tsugi(form, c) ?? '' });
    };
    pick.onClick = (e) => {
      const f = finger(e), way = path();
      if (way) { const c = osu(e, true), ok = c && pick.reachable(c); if (ok) tadoru(way, c); if (c) pick.hover.set(f && ok ? null : c); return; } // 選べないマスを押した時は、訳の字を出すだけにする
      // 相手も選ぶ呪文(《押風》など)は、相手がまだなら、マスを選んでも唱えられない。本体のまま、相手を選ぶ所へ進む
      const form = live(), s = f ? now() : null, one = !!s && own.get(form)().shape === 'single';
      if (!s || one && !form.targets().length) return click(e);
      // 相手も選ぶ時は、駒の上(届かないマス)を取らない
      const c = osu(e, !one); if (c) tap(form, s, c);
    };
    // 盤をなぞって動かしても、見えている範囲は、選んだ所のまま
    pick.onMove = (e) => { if (!finger(e) || !now() && !path() || e.pointerType === 'mouse' && !pick.selected()) move(e); };
    // 選べるマスの暗さは、選び始めた時の物が使い回される。道は1マスごとに変わるので、始めた印を新しくして、描き直させる
    const kawaru = () => { const s = pick.session(); if (s?.michi) pick.session.set({ ...s }); };
    for (const sig of [pick.picking, pick.chosen]) for (const k of ['set', 'update']) { const f = sig[k]; sig[k] = (v) => { f(v); if (sig === pick.chosen) kawaru(); cancelAnimationFrame(raf); raf = requestAnimationFrame(safe('ここで決める', koko)); }; }
  };

  const guide = (form) => {
    const p = some(form), s = fires(form), f = finger();
    const any = form.spec().cellsPick?.anyCell || form.spec().cellAny === true, cell = any ? 'マス' : '空きマス';
    if (p?.kind === 'path') return damena(form) ?? (f ? `隣のマスを順に${p.min}〜${p.max}つ押してください` : `隣のマスを順に${p.min}〜${p.max}つクリック、Enter で決定`);
    if (p) return f ? `盤の${cell}を${p.min}〜${p.max}つ押してください` : `盤面の${cell}を${p.min}〜${p.max}つクリック、Enter で決定`;
    if (!s || !f) return null;
    if (!(s.multi || s.shape ? form.pick.chosen().length : form.pick.selected())) return s.mode === 'area' || s.shape ? '盤を押して、範囲を選んでください' : `盤の${cell}を押してください${s.multi?.max > 1 ? `(${s.multi.max}つまで)` : ''}`;
    const no = form.build().problems[0] || form.moveNeededNote(), n = s.mode === 'area' ? numOf(form) : null;
    return no || `${n === null ? '' : n ? `範囲の敵 ${n}。` : '範囲に敵がいません。'}${n === 0 && kara(form) ? '「発動する」で発動' : 'もう一度押すと発動'}`;
  };
  return { add, guide };
}

/** 自分が答える問い */
function toi(combat, state) {
  // 選ぶ問い(してもよい誘発、誘発の順番など)の間も、本体の帯は、その後に応答する者を待っていると出す。自分が応答する窓では、自分の駒の名前で「〜の割り込み待ち」と出す
  const text = combat.guideText, own = (id) => !!combat.controlledActor(id), mine = () => { const c = combat.pendingChoice(); return !!c && own(c.actorId); };
  globalThis.__nepErabu = mine;
  // 開戦の時に体力を人数に合わせて上げるので、その差が「+64」のような回復の数字になって盤に浮く。盤が開く前と、開いてすぐの間は、回復の数字を出さない
  globalThis.__nepKaisen = (l) => { const t = globalThis.__nepSoloPage?.hiraita; return l.every((x) => x.kind !== 'damage') && (!t || performance.now() - t < 2500); };
  // 敵の移動への割り込み(《手繰り寄せ》など)を聞かれている間も、本体の帯は「機会攻撃を選んでください」と出す
  const reels = () => { const o = combat.viewPayload().opportunity; return !!o?.reelIns?.some((r) => own(r.casterId)) && !o.attackerIds?.some(own); };
  combat.guideText = () => { const t = text(); return mine() && !t.includes('の番です') || /待ち$/.test(t) && combat.awaitingIds().some(own) || reels() ? 'あなたが選んでください' : t; };
  // 断りの知らせの後ろの「(5.2.4)」は、規則の条文の番号
  const no = combat.castRejections; combat.castRejections = () => no().map((r) => ({ ...r, message: String(r.message).replace(/\((?:[^()\d]{0,6})\d+(?:\.\d+)+\)$/, '') }));

  // 無償の発動の問い。対象も、払い方も、選ぶ物が何も無い呪文は、1回目の「発動する」で発動する
  const INFO = ['targetCount', 'targetMin', 'side', 'excludeSelf', 'rangeCells', 'cellRange', 'mpBase', 'harmful', 'modeCount', 'castRounds'];
  const plain = (v) => !v || v === 'none' || v === 'self' || Array.isArray(v) && !v.length;
  onClass('autoOffer', (C) => { const primary = C.prototype.primary; C.prototype.primary = function (e) {
    const d = !e.primary.disabled && ['auto', 'crit'].includes(e.kind) && !e.targetId ? this.combat.spellbookOf(e.actorId).find((x) => x.id === e.spellId) : null;
    if (!d?.input || d.standby || d.extraTarget || !Object.entries(d.input).every(([k, v]) => INFO.includes(k) || plain(v))) return primary.call(this, e);
    this.combat.submitCast(e.actorId, e.spellId, [], { freeCast: e.kind }); this.dismiss(e.key);
  }; });
  // 術式抵抗が上限の間は、唱えても断られる(規則 5.2.4。即席だけは上がらないので唱えられる)。押せないボタンにして、訳を添える。
  // ほかに選べる物が無い問いは出さずに見送る。会心と自動効果は、規則が返事を待たないので、窓を閉じるだけで足りる
  const cannot = (id, spellId) => {
    const r = combat.resistOf(id); if (!r) return null;
    if (r.lockedRounds > 0) return '限界詠唱の間は発動できません';
    return r.current >= r.cap && !state()?.spells?.[spellId]?.keywords?.some((k) => String(k).startsWith('即席')) ? '術式抵抗が上限です' : null;
  };
  const armed = (id) => { const a = state()?.actors?.[id]; return !a || a.weapons.some((w) => (w.unarmed ? w.skill === 'こぶし' && a.skills?.こぶし !== undefined : w.kind === 'melee')); };
  let sent = 0;
  kae('autoOffer', 'offer', (it, real) => {
    const o = real(); if (!o || it.casting()) return o;
    const why = o.primary.disabled || cannot(o.actorId, o.spellId); if (!why) return o;
    if (o.kind !== 'opportunity') { setTimeout(() => it.dismiss(o.key)); return null; }
    if (armed(o.attackerId)) return { ...o, primary: { ...o.primary, disabled: why } };
    if (performance.now() - sent > 3000) { sent = performance.now(); setTimeout(() => combat.submitOpportunity(o.attackerId, false)); }
    return null;
  });
  // 機会攻撃の問いは、答えが断られると(術式抵抗が上限なのに「呪文で代わりに行う」を押した時など)窓だけが消え、規則は返事を待ったままになる。押した後も同じ問いが残っていたら、窓を戻す
  onClass('autoOffer', (C) => { const dismiss = C.prototype.dismiss; C.prototype.dismiss = function (key) {
    const r = dismiss.call(this, key);
    if (String(key).startsWith('opp:')) setTimeout(() => { if (this.dismissed().has(key) && this.combat.viewPayload()?.opportunity) this.dismissed.update((t) => { const n = new Set(t); n.delete(key); return n; }); }, 1800);
    return r;
  }; });

  // 「回避」や「受ける」を押した後、規則の返事が着くまで(0.1〜0.6秒)、答え終わった窓が残って、押し直しが要るように見える。押した所で閉じる。断られた時のために、2.5秒たっても同じ攻撃を聞かれていたら戻す
  const told = new WeakMap(), tell = (it) => told.set(it, { key: it.attackKey(), at: performance.now() });
  onClass('responseBand', (C) => {
    const mean = C.prototype.useMean, accept = C.prototype.accept;
    C.prototype.useMean = function (k) { mean.call(this, k); if (k !== 'powerContest' && !String(k).startsWith('wari:')) tell(this); }; // 身代わり鈴などは、使った後も同じ攻撃にほかの応答を選べるので閉じない
    C.prototype.accept = function () { accept.call(this); tell(this); };
  });
  kae('responseBand', 'band', (it, real) => { const b = real(), t = told.get(it); return b?.attacked && t && t.key === it.attackKey() && performance.now() - t.at < 2500 ? null : b; });

  // 「渡す物」の問い(ラ・レブエルタ)には、誰に渡すかが無い。渡せる味方は、いつも1人だけなので、その名前を添える
  const choice = combat.pendingChoice;
  combat.pendingChoice = () => {
    const c = choice(); if (c?.title !== '渡す物') return c;
    const side = combat.viewPayload().sides ?? {}, mate = Object.keys(side).filter((id) => id !== c.actorId && side[id] === side[c.actorId]), name = mate.length === 1 ? combat.objectStore.get(mate[0])?.name : null;
    return name ? { ...c, title: `${name}に渡す物` } : c;
  };

  // 「戦闘の操作」のこの2つの行は、本体のどこからも読まれず、選んでも動きは変わらない(会心の無償発動は、「使わない」の時もいつも聞く)
  style('label:has(>:is([data-testid=nepheria-ops-reaction-critOffer],[data-testid=nepheria-ops-reaction-riderTarget])){display:none!important}');
}

/** 「技能」の一覧。成否を規則が見るのは、敵の隠した罠を見つける〈目星〉と、偽の音を疑う〈聞き耳〉だけ。ほかは振っても何も起きずに行動権が減る */
function ginou(combat, state) {
  let foeHides = false, seen = 0;
  const useful = (name) => {
    const s = state(), all = Object.values(s?.actors ?? {});
    if (!s?.inCombat) return false;
    if (name === '聞き耳') return all.some((a) => a.effects?.some((e) => e.marker === 'fakeSound'));
    if (name !== '目星') return false;
    // 罠が在る事を教えないように、敵が罠を置けるかで決める
    if (seen !== all.length) { seen = all.length; foeHides = all.some((a) => a.side !== 'pc' && JSON.stringify([a, (a.spells ?? []).map((id) => s.spells[id])]).includes('"placeSnare"')); }
    return foeHides;
  };
  // 技能のクリティカルで無償になる呪文(《レイヴォルト》)を持つ者には、振る意味がある。どの技能でも同じなので、一番高い物だけを、訳を添えて出す
  const crit = (id) => { const s = state(); return s?.inCombat ? s.actors[id]?.spells?.map((k) => s.spells[k]).find((x) => x?.passive?.onCrit?.freeCast) : undefined; };
  const skills = combat.skillsOf, sum = (k) => k.value + (k.bonus || 0);
  combat.skillsOf = function (c) {
    const all = skills.call(this, c), out = all.filter((k) => useful(k.name));
    const best = crit(c.identifier) ? all.filter((k) => k.name !== '正気度').sort((x, y) => sum(y) - sum(x))[0] : null;
    return best && !out.includes(best) ? [...out, best] : out;
  };
  style(`[data-nep-ginou=nashi] [data-testid=nepheria-action-skill]{display:none!important}
[data-nep-ginou=crit] [data-testid=nepheria-skill-grid]::after{content:var(--nep-crit);grid-column:1/-1;font-size:12px;color:var(--nv-text-sub)}`);
  const look = () => {
    const root = document.documentElement, r = state()?.round, free = crit(r?.order?.[r.activeIndex]);
    root.dataset.nepGinou = free ? 'crit' : ['目星', '聞き耳'].some(useful) ? 'ari' : 'nashi';
    if (free) root.style.setProperty('--nep-crit', JSON.stringify(`クリティカルで《${free.name}》を無償で発動できます`));
  };
  look(); setInterval(safe('技能', look), 1000);
}

/** 読み込み直した直後の、チャットと結果の知らせ */
function kiroku(combat) {
  // 書く欄が無いので、右の列の見出しはスマホの札と同じ「記録」にする
  style('[data-testid=nepheria-chat-dock-header]>span{font-size:0!important}[data-testid=nepheria-chat-dock-header]>span::after{content:"記録";font-size:1rem}');
  const count = () => combat.chat?.chatTabs?.[0]?.chatMessages?.length ?? 0;
  let mada = true;
  globalThis.__nepMada = () => mada;
  (async () => {
    // 前の記録は、つながった後に少しずつ届く。1秒増えなくなったら、揃ったと見る
    const t0 = performance.now(); let n = count(), at = t0;
    while (performance.now() - t0 < 8000 && performance.now() - at < 1000) { await sleep(100); if (count() !== n) { n = count(); at = performance.now(); } }
    mada = false;
  })();
  // 記録がまだ1つも描かれていない時に巻き直すと、本体の計算が途中で落ちる。描く所は決まった後なので、描き直しだけを続ける
  onClass('chatList', (C) => { const lazy = C.prototype.lazyScrollUpdate; C.prototype.lazyScrollUpdate = function (...a) {
    if (this.messageContainerRef().nativeElement.querySelector('chat-message')) return lazy.apply(this, a);
    try { lazy.apply(this, a); } catch { this.topElm = this.bottomElm = null; this.redraw(); }
  }; });
  // 内訳の「〜を3回復 → HP 11/19、MP+6、術式抵抗-1」の後ろの方を、見出しにも出す。本体の見出しは「〜を3回復」まで。HPが満タンだった時は、名前から始める
  globalThis.__nepModori = (lines) => {
    for (const t of lines) { const m = /^(.+?)(を\d+回復|は効果なし|は回復しなかった).* → HP [^、]*、((?:MP\+|術式抵抗-)\d.*)$/.exec(t); if (m) return [m[2][0] === 'を' ? m[3] : `${m[1]} ${m[3]}`]; }
    return [];
  };
  // 届いた記録の一番下から始める。遊ぶ人がチャットを触ったら、もう動かさない
  let touched = false;
  const touch = (e) => { if (e.isTrusted && e.target?.closest?.('chat-window, nepheria-chat-dock, .chat-message-container')) touched = true; };
  for (const k of ['wheel', 'pointerdown', 'keydown']) addEventListener(k, touch, { capture: true, passive: true });
  (async () => {
    for (let i = 0; i < 40 && !touched; i++) {
      const b = [...document.querySelectorAll('button')].find((x) => /新着メッセージ|最新メッセージへ/.test(x.textContent));
      b?.click();
      await sleep(400);
    }
    for (const k of ['wheel', 'pointerdown', 'keydown']) removeEventListener(k, touch, { capture: true });
  })();
}

/** 攻撃が外れた時・よけた時の字。当たった時の数字(駒の足元に残る「-4 HP 10→6」)と同じ所に残す */
function hazure(combat) {
  const fx = combat.fx, last = new Map(), rolled = new Map();
  let floats = null, results = null, base = null;
  onClass('pieceFloats', (C) => { const of = C.prototype.stateOf; C.prototype.stateOf = function (id) { floats = this; return of.call(this, id); }; });
  // 本体は、増減の「減」のほかを全部、回復と同じ緑で描く。外れと回避は、本体の演出の「外れ」と同じ色にする
  onClass('boardDraw', (C) => { const draw = C.prototype.updatePieceFx; C.prototype.updatePieceFx = function (node, frame, ...rest) {
    const busy = draw.call(this, node, frame, ...rest);
    for (const f of frame.floats) { const t = f.kind === 'miss' && node.floatTexts.get(f.key); if (t && !t.__nepIro) { t.__nepIro = 1; t.style.fill = 0xe3e8f4; } }
    return busy;
  }; });
  onClass('pieceResults', (it) => {
    results = it; base = it.tagOf;
    // 後から別の結果が付いたら、そちらだけを出す
    it.tagOf = function (id) { const now = base.call(this, id), m = last.get(id); return m && m.round === combat.viewPayload().round && m.on === now ? (now ? `${now} ${m.word}` : m.word) : now; };
  });
  const show = (id, word, float) => {
    if (results) last.set(id, { word, round: combat.viewPayload().round, on: base.call(results, id) });
    if (!floats) return;
    // 上へ流れる字。増減では無いので、駒は光らせない
    if (float) { floats.add(id, [{ label: word, kind: 'miss' }]); const s = floats.states.get(id); if (s) floats.states.set(id, { ...s, flash: null }); }
    floats.onChange();
  };
  const send = fx.dispatch;
  fx.dispatch = function (item, t0, quality, parts) {
    const e = item.event, draws = quality !== 'none' && !!parts, now = performance.now();
    if (e.kind === 'judge' && draws) rolled.set(e.actorId, now);
    if (e.kind === 'miss') {
      const dodge = e.reason === 'dodge';
      // 本体の演出が「外れ」か、よけた出目(「回避 7/75 成功」)を出している時は、流れる字は重ねない
      const told = draws && (!dodge || now - (rolled.get(e.toId) ?? -1e4) < 3000);
      setTimeout(safe('外れ', () => show(e.toId, dodge ? '回避' : '外れ', !told)), Math.max(0, t0 + item.impactMs - now));
    }
    return send.call(this, item, t0, quality, parts);
  };
}

/** 同じ名前の範囲(潮溜まりなど)が隣り合う時は、名札を1つにまとめる。マスごとの印はそのまま */
function nafuda(combat) {
  const merge = (r) => {
    const g = combat.tabletop.currentTable.gridSize, tags = r.shapes.filter((x) => x.kind === 'label' && x.bg), left = new Set(tags);
    const items = [];
    for (const p of combat.viewPayload().placed ?? []) {
      if (p.kind !== 'zone' || !p.cells?.length) continue;
      const mid = (k) => ((Math.min(...p.cells.map((c) => c[k])) + Math.max(...p.cells.map((c) => c[k])) + 1) / 2) * g, x = mid('x'), y = mid('y');
      const tag = [...left].find((t) => t.at[0] === x && t.at[1] === y && t.text.includes(p.name));
      if (tag) { left.delete(tag); items.push({ tag, cells: p.cells }); }
    }
    const seen = new Set(), drop = new Set(), move = new Map();
    const near = (a, b) => a.tag.text === b.tag.text && a.cells.some((c) => b.cells.some((d) => Math.abs(c.x - d.x) <= 1 && Math.abs(c.y - d.y) <= 1));
    const load = new Map(); // 駒の足元と周りの8マスは、駒の名前とHPに隠れるので後回しにする
    for (const c of combat.tabletop.characters) {
      const x = Math.round(c.location.x / g), y = Math.round(c.location.y / g), n = c.size || 1;
      for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) { const k = `${x + i},${y + j}`; load.set(k, Math.max(load.get(k) ?? 0, i < 0 || j < 0 || i === n || j === n ? 4 : 100)); }
    }
    for (const first of items) {
      if (seen.has(first)) continue;
      const group = [first]; seen.add(first);
      for (const a of group) for (const b of items) if (!seen.has(b) && near(a, b)) { seen.add(b); group.push(b); }
      if (group.length < 2) continue;
      const cells = group.flatMap((i) => i.cells), cx = cells.reduce((n, c) => n + c.x, 0) / cells.length, cy = cells.reduce((n, c) => n + c.y, 0) / cells.length;
      // 同じ近さなら手前(南)
      const far = (c) => (load.get(`${c.x},${c.y}`) ?? 0) + (c.x - cx) ** 2 + (c.y - cy) ** 2 - (c.y - cy) / 100, best = cells.reduce((m, c) => (far(c) < far(m) ? c : m));
      for (const i of group.slice(1)) drop.add(i.tag);
      move.set(first.tag, { ...first.tag, at: [(best.x + 0.5) * g, (best.y + 0.5) * g, 0] });
    }
    return drop.size ? { ...r, shapes: r.shapes.filter((x) => !drop.has(x)).map((x) => move.get(x) ?? x) } : r;
  };
  onClass('boardParts', (C) => {
    const build = C.prototype.build, made = new WeakMap();
    C.prototype.build = function () {
      const r = build.call(this);
      if (!made.has(r)) { let m = r; try { m = merge(r); } catch (e) { console.error('[無人バトル] 名札', e); } made.set(r, m); }
      return made.get(r);
    };
  });
}

function style(css) { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }

/** 敵の駒を調べた時、本体は状態の辞書にある名前にだけ説明を出す。敵専用の技は辞書に載せていないので、名前だけになる。Hardで足す技の文を、本体が「この人に配られた状態の説明」を読む所へ足す */
async function setsumei() {
  const jisho = obj(await load('jisho'), 'grantedStatusDefs', 'setGrantedData'), moto = jisho.grantedStatusDefs;
  const bun = [...jurisHard.items.map((x) => [x.name, x.uniqueEffect.split('\n').slice(1).join('\n')]), ...Object.entries(jurisHard.setsumei)];
  const waza = bun.map(([id, description]) => ({ id, name: id, staged: false, numeric: false, description, mech: {} }));
  jisho.grantedStatusDefs = function () { return [...moto.call(this), ...waza]; };
}
