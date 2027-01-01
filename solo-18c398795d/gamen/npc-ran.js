// キャラシの編集画面(マイキャラクターの「編集」)に、「NPCとして出す時」のカードを足す。抽出戦闘で、ほかの参加者がその人を味方に選んだ時の役職とビルドを、持ち主が決める所。
// 書く形は 無人バトル/役職とNPC設定.md。ここは編集中のキャラシに書くだけで、保存はアプリの「保存」に任せる。どこで失敗しても、カードが出ないだけで、元の画面とデータは動く
import { load } from '../seki/mitsukeru.js';
import { hoka } from '../seki/nakama.js';
import { hanei } from './hanei.js';
import { ICHI, MAMORU, yakuOf, ichiOf, mamoruOf } from '../atama/yaku.js';
import { genriNo } from './genri-ran.js';

const CARD = 'nepheria-library-card-', HIRAKI = 'nepheria-library-editing';
const $ = (id) => document.getElementById(id), nemuru = (ms) => new Promise((r) => setTimeout(r, ms));
const make = (tag, cls = '', o = {}, ...ko) => { const e = document.createElement(tag); e.className = cls; Object.assign(e, o); e.append(...ko); return e; };

// ---------------------------------------------------------------- データ。欄を作る、足す、書く、知らせるは、どれもアプリが自分の欄に使っている働き
const SETSU = 'NPC設定', RAN = ['役職', '出すビルド', '立ち位置', '守る相手', '行動原理'], SABU = 'サブコンセプト', ATO = [SABU, '動きのメモ'];   // ATO: 字がある時だけ在る欄。サブコンセプトは、おまかせの間は欄ごと無い。動きのメモは前の版の欄で、画面には出さないが、書いてある字は残す
const setsuOf = (c) => c.detailDataElement?.children.find((x) => x.name === SETSU) ?? null;
/** 節の中の欄。取り決めは節のすぐ下。前の版のアプリで開かれたシートは「基本」の下に移っているので、そちらも読む */
const ranOf = (c, na) => { const l = setsuOf(c)?.getElementsByName(na).filter((x) => !x.children.length) ?? []; return l.find((x) => x.parent?.name === SETSU) ?? l[0] ?? null; };
const yomu = (c, na) => String(ranOf(c, na)?.value ?? '');
// キャラシに書けない字(貼った文に混ざる制御の字や、字数で切って半分になった絵文字)。1つでも入ると、アプリはそのキャラを保存できない
const DAME = /[^\t\n\r -\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;
let kazu = 0;
/** 欄に書く。aru: しまってあるシートに、もう節があるか */
function kaku(session, na, v, aru) {
  v = v.replace(DAME, ''); const c = session.character(), detail = c?.detailDataElement; if (!detail || yomu(c, na) === v) return;
  // 節も欄も、部屋では持ち主とKPにだけ届く印を付ける(編成プリセットの欄と同じ)
  const tsukuru = (n, o) => detail.constructor.create(n, '', { ...o, nepheriaVisibility: 'owner' }, `${SETSU}${n}_${c.identifier}_${Date.now().toString(36)}${(kazu++).toString(36)}`);
  let s = setsuOf(c); if (!s) detail.appendChild(s = tsukuru(SETSU, { role: 'section' }));
  for (const n of [...RAN, ...ATO]) { const f = ranOf(c, n); if (f?.parent !== s && (f || RAN.includes(n) || n === na)) s.appendChild(f ?? tsukuru(n, { role: 'field', fieldType: 'text' })); }
  for (const g of [...s.children]) if (g.name === '基本' && !g.children.length) g.destroy();
  const f = ranOf(c, na); if (!v && ATO.includes(na)) f.destroy(); else { f.value = v; f.update(); }
  if (!aru && [...RAN, ...ATO].every((n) => !yomu(c, n))) s.destroy();   // 役職を見比べて「おまかせ」に戻しただけの時。節を残すと、閉じる時に「保存していない変更があります」と聞かれる
  session.handleChange();
}
/** 編成プリセットの [{ id, name, moto: シートに在るままの形 }]。読み方はアプリと同じ(名前の無い物は飛ばし、id が無ければ順番で付ける) */
function preset(c) {
  let l; try { l = JSON.parse(String(c.detailDataElement.getFirstElementByName('編成プリセット')?.value || '[]')); } catch { return []; }
  const out = [], ji = (x) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim() : '');
  for (const x of Array.isArray(l) ? l : []) { const name = ji(x?.name); if (!name || out.length >= 12) continue; let id = ji(x.id) || `ps-${out.length + 1}`; while (out.some((y) => y.id === id)) id += '_'; out.push({ id, name, moto: x }); }
  return out;
}

// ---------------------------------------------------------------- 画面。見た目の印は、この編集画面がほかの欄に使っている物
const HAKO = 'w-full rounded-md border border-solid border-(--iac-cell-edge) bg-(--iac-cell) px-3 text-base text-white outline-none focus-visible:ring-2 focus-visible:ring-(--iac-blue) disabled:opacity-50';
const NARABI = 'grid grid-cols-2 gap-4', DAI = 'text-(--iac-nav)', OMAKASE = 'おまかせ', NAMAE = '*';
const ran = (na, e, id, ...ato) => { e.dataset.testid = 'npc-' + id; return make('div', 'flex min-w-0 flex-col gap-1 text-sm', {}, make('label', 'flex min-w-0 flex-col gap-1', {}, make('span', DAI, { textContent: na }), e), ...ato); };
const erabu = (...l) => make('select', 'h-11 ' + HAKO, {}, ...l), sen = (v, na = v) => new Option(na, v), mure = (label, l) => { const g = make('optgroup', '', { label }); g.append(...l); return g; };
const okeru = (e, v) => { if (e.value !== v) e.value = v; };

/** カードを作る。{ sec, egaku }。egaku() は、今のキャラシの中身を欄に写す。waku: 編集画面のスクロールする所 */
function tsukuru(editor, moto, waku) {
  const { session } = editor, kinshi = () => !!(editor.kpCode?.() || session.kp?.() || moto.querySelector('[data-testid="nepheria-preset-locked"]'));   // ほかの人のキャラシ(KPとして開いた時)と、編集を止められている時
  const kaeru = (na, v) => { try { if (!kinshi()) kaku(session, na, v, editor.savedXml?.includes(`name="${SETSU}"`) ?? true); } catch (e) { console.warn('[無人バトル] NPC設定を書けない', e); } egaku(); };
  // 外側は、隣の「プリセット」のカードから印を写す
  const [h, body] = moto.children, b = h.querySelector('button'), kara = (e, ...ko) => make(e.tagName, e.className, {}, ...ko);
  const ya = kara(b.querySelector('i'), 'expand_more'), naka = kara(body), atama = kara(b, make('span', '', { textContent: 'NPCとして出す時' }), ya), sec = kara(moto, kara(h, atama), naka);
  sec.id = sec.dataset.testid = CARD + 'npc'; naka.id = CARD + 'body-npc'; atama.type = 'button'; atama.dataset.testid = CARD + 'toggle-npc'; ya.ariaHidden = 'true'; atama.setAttribute('aria-controls', naka.id);
  const aki = (on) => { naka.classList.toggle('hidden', !on); ya.classList.toggle('rotate-180', on); atama.ariaExpanded = String(on); }; aki(true); atama.onclick = () => aki(naka.classList.contains('hidden'));

  const kotowari = make('p', 'm-0 text-sm ' + DAI), setsumei = () => make('p', 'm-0 text-sm', { style: 'min-height:1.5em' }), toki = setsumei(), bikou = setsumei();
  // 役職とサブコンセプトは数が多いので、別の画面で、説明を見ながら選ぶ。行動原理もそこで組む(genri-ran.js)
  const yakuNa = make('span'), yaku = make('button', 'flex h-11 cursor-pointer items-center justify-between text-left ' + HAKO, { type: 'button' }, yakuNa, make('i', 'material-icons ' + DAI, { textContent: 'chevron_right', ariaHidden: 'true' })), build = erabu();
  const sabuNa = make('span', 'min-w-0 truncate'), sabu = make('button', 'flex h-11 cursor-pointer items-center justify-between gap-2 text-left ' + HAKO, { type: 'button' }, sabuNa, make('i', 'material-icons ' + DAI, { textContent: 'chevron_right', ariaHidden: 'true' })), sabuBikou = make('div', 'text-sm'), sabuRan = ran(SABU, sabu, 'sabukon', sabuBikou);
  const kumu = make('button', 'iac-btn-gray min-h-11 px-4 text-base disabled:opacity-50', { type: 'button', style: 'margin:0' }, '行動原理を組む'), kumuKazu = make('span', DAI); kumu.dataset.testid = 'npc-genri'; kumuKazu.dataset.testid = 'npc-genri-kazu';
  const ichi = erabu(sen('', OMAKASE), ...ICHI.map((x) => sen(x.na))), nafuda = mure('名前で選ぶ', []), mamoru = erabu(sen('', OMAKASE), ...MAMORU.map((x) => sen(x.na)), sen(NAMAE, '名前を書く'));
  const na = make('input', 'h-11 ' + HAKO, { type: 'text', maxLength: 40, autocomplete: 'off', placeholder: 'PCの名前', ariaLabel: '守る相手の名前' });
  na.dataset.testid = 'npc-mamoru-na';
  // 細かく決める。閉じている間は、決めてある事だけを横に出す
  const ya2 = make('i', 'material-icons transition-transform', { textContent: 'expand_more', ariaHidden: 'true' }), ima = make('span', 'text-sm'), motto = make('button', `flex cursor-pointer items-center gap-2 -mx-2 self-start border-none bg-transparent p-0 px-2 text-left text-base ${DAI} outline-none hover:text-white focus-visible:underline`, { type: 'button', ariaExpanded: 'false' }, '細かく決める', ya2, ima);
  const komaka = make('div', NARABI + ' hidden', {}, ran('立ち位置', ichi, 'ichi'), ran('守る相手', mamoru, 'mamoru', na)); motto.dataset.testid = 'npc-motto';
  motto.onclick = () => { const on = !komaka.classList.toggle('hidden'); ya2.classList.toggle('rotate-180', on); motto.ariaExpanded = String(on); if (on) nafudaYomu(); egaku(); };
  const han = hanei(editor, () => setsuOf(session.character()));
  naka.append(make('div', 'flex flex-col gap-4', {}, kotowari, make('div', NARABI, {}, ran('役職', yaku, 'yaku', toki), ran('出すビルド', build, 'build', bikou)), sabuRan, motto, komaka, make('div', 'flex items-center gap-3 text-sm', {}, kumu, kumuKazu), han.e));

  let kaite = false, narabi = '';     // kaite: 「名前を書く」を選んだ所
  async function nafudaYomu() { if (nafuda.children.length) return; const l = await hoka([session.character()?.name ?? '']); if (!l.length || nafuda.children.length) return; nafuda.append(...l.map((x) => sen(x.name))); mamoru.lastElementChild.before(nafuda); egaku(); }   // 自分は並べない
  const erande = (e, name) => { e.onchange = () => kaeru(name, e.value); }; erande(build, '出すビルド'); erande(ichi, '立ち位置');
  mamoru.onchange = () => { kaite = mamoru.value === NAMAE; kaeru('守る相手', kaite ? '' : mamoru.value); if (kaite) na.focus(); };
  na.onchange = () => { kaite = false; kaeru('守る相手', na.value.trim()); };
  const genri = genriNo({ waku, chara: () => session.character(), yomu: (n) => yomu(session.character(), n), kaku(n, v) { kaeru(n, v); waku.dispatchEvent(new Event('input')); }, preset, kinshi, nafuda: async () => (await hoka([session.character()?.name ?? ''])).map((x) => x.name), tojita(doko) { egaku(); if (doko) ({ yaku, sabu }[doko] ?? kumu).focus({ preventScroll: true }); } });
  yaku.onclick = genri.yaku; sabu.onclick = genri.sabu; kumu.onclick = genri.genri;

  function egaku() {
    const c = session.character?.(); if (!c) return;
    const dame = kinshi(), y = yakuOf(yomu(c, '役職')), i = ichiOf(yomu(c, '立ち位置')), v = yomu(c, '守る相手').trim(), m = mamoruOf(v)?.na ?? v, bi = yomu(c, '出すビルド'), l = preset(c), nai = !!bi && !l.some((x) => x.id === bi);
    const kazu = genri.kazu(); for (const e of [build, ichi, mamoru, na]) e.disabled = dame; yaku.disabled = dame || kazu === null; kumu.disabled = kazu === null; kumu.textContent = dame ? '行動原理を見る' : '行動原理を組む';   // 決まりと辞書を読み終わるまでは開けない
    kotowari.textContent = dame ? '持ち主だけが変えられます。' : '抽出戦闘で味方に選ばれた時の動き方です。';
    yakuNa.textContent = y?.na ?? OMAKASE; kumuKazu.textContent = kazu === null || genri.sabukon() === undefined ? '' : `使っている動き ${kazu}個`; toki.textContent = y?.toki ?? '装備や呪文を見て、合う役職を自動で決める';
    const n = JSON.stringify([l, nai && bi]); if (n !== narabi) { narabi = n; build.replaceChildren(sen('', '今の装備のまま'), ...l.map((x) => sen(x.id, x.name)), ...(nai ? [sen(bi, '消えたプリセット')] : [])); }
    okeru(build, bi); bikou.textContent = nai ? '選んだプリセットは消えています。今の装備のまま出ます' : l.length || dame ? '' : '上の「プリセット」に編成を保存すると、ここで選べます';
    okeru(ichi, i?.na ?? ''); const aru = !m || !!mamoruOf(m) || [...nafuda.children].some((x) => x.value === m), kakiya = kaite || !aru;
    okeru(mamoru, kakiya ? NAMAE : m); na.classList.toggle('hidden', !kakiya); if (!kaite) okeru(na, aru ? '' : m);
    ima.textContent = komaka.classList.contains('hidden') ? [i?.na, m && (m === '守らない' ? m : m + 'を守る')].filter(Boolean).join('、') : '';
    sabuEgaku(genri.sabukon(), dame); genri.egaku(); han.egaku();
  }
  /** サブコンセプトの欄。選んであればその名前、おまかせなら今の見立てを薄い字で添える。q: genri.sabukon() の答え */
  function sabuEgaku(q, dame) {
    sabuRan.classList.toggle('hidden', q === null); if (!q) { sabu.disabled = true; if (!sabuNa.hasChildNodes()) sabuNa.textContent = '\u00a0'; return; }   // 頭脳が使わない版では欄を出さない。読み終わるまでは、空のまま待つ
    sabu.disabled = dame || !q.l; const usui = q.erabi ? '' : q.jidou; sabuNa.replaceChildren(q.erabi || OMAKASE, ...(usui ? [make('span', 'text-sm ' + DAI, { textContent: usui, style: 'margin-left:14px' })] : [])); sabu.title = sabuNa.scrollWidth > sabuNa.clientWidth ? q.erabi || usui : '';
    sabuBikou.textContent = q.bikou; sabuBikou.classList.toggle('hidden', !q.bikou);
  }
  const v = yomu(session.character(), '守る相手'); if (v && !mamoruOf(v)) nafudaYomu();   // 名前が決めてある時は、開く前に並びを読んでおく(開いてから欄が動かないように)
  return { sec, egaku };
}

/** 開いている編集画面の部品をつかまえる。「欄が変わった」の知らせを1回鳴らし、受け取った本人を取る */
function tsukamaeru(P, waku) {
  const moto = P.afterEdit; let hit = null;
  P.afterEdit = function (...a) { hit ??= this; return moto.apply(this, a); };
  try { waku.dispatchEvent(new Event('input')); } finally { P.afterEdit = moto; }
  if (!hit?.session?.character) throw new Error('編集画面の部品がつかまらない'); return hit;
}
/** カードを足す。待っている間に画面が閉じられていたら false(次の画面が出るのを待ち直す) */
async function tasu(moto, waku) {
  const P = (await load('libraryEditor')).LibraryEditorComponent.prototype; if (!moto.isConnected) return false; if ($(CARD + 'npc')) return true;
  const editor = tsukamaeru(P, waku), { session } = editor;
  const { sec, egaku } = tsukuru(editor, moto, waku); egaku(); (moto.closest('nepheria-library-card') ?? moto).after(sec);
  // キャラシの中身が変わるたびに(プリセットの付け外し、保存で別の窓の変更と合わさった時も)、欄を写し直す
  const bump = session.bump; let matsu = 0;
  session.bump = function (...a) { const r = bump.apply(this, a); matsu ||= requestAnimationFrame(() => { matsu = 0; try { egaku(); } catch { /* 前の表示が残るだけ */ } }); return r; };
  // 左の目次にも足す。押した時の動きと今いる所の印は、アプリがカードの名前から付ける
  const i = editor.chapters?.findIndex((x) => x.id === 'preset') ?? -1; if (i < 0) return true;
  editor.chapters = [...editor.chapters.slice(0, i + 1), { id: 'npc', label: 'NPCとして出す時' }, ...editor.chapters.slice(i + 1)]; waku.dispatchEvent(new Event('input')); return true;
}
let ugoku = false;
/** 編集画面が開いた時に呼ぶ(iriguchi.js)。キャラシが読み込まれて「プリセット」のカードが出るのを待って、その下に足す */
export async function hiraku() {
  if (ugoku) return; ugoku = true;
  try {
    for (; document.body.classList.contains(HIRAKI); await nemuru(100)) { const moto = $(CARD + 'preset'), waku = moto?.closest('[data-testid="nepheria-library-scroller"]'); if (waku && await tasu(moto, waku)) break; }
  } catch (e) { $(CARD + 'npc')?.remove(); console.warn('[無人バトル] NPCとして出す時の欄を出せない', e); } finally { ugoku = false; }
}
