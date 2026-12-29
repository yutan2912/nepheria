// 始める画面。挑む → 編成 → 選ぶ。1枚で決める事は1つ(挑む: この相手とこの難しさ / 編成: 何人で、誰と行くか / 選ぶ: その席に誰が立つか)。
// 招待のリンク(#sanka=<部屋>&foe=…&level=…)で開いた人には、選ぶ画面だけを出す。選ぶと、その部屋の頁へ替わる
// アプリの本体は起動せず、アカウントの部品だけを読む。選んだ中身は erabu.js、場面と部品は ../ba/
import { loading, maku, makuOku } from './gamen.js';
import AITE from './aite.js';
import * as houshuu from './houshuu.js';
import { awaseru } from './daichou.js';
import { Kumi, HITO, NIN_MAX, tsuzuki } from './erabu.js';
import { listRecords, readRecord, hikae, sankaSaki, makase } from '../seki/heya.js';
import { utsusu } from '../seki/senki.js';
import { okuruZenbu, OKURU } from '../seki/okuru.js';
import { hoka, saki, yominaosu } from '../seki/nakama.js';
import { YAKU } from '../atama/yaku.js';
import { jibunE, na, taisenNa } from './tachie.js';
import { tomoOf } from '../seki/nimotsu.js';
import { Butai, ease } from '../ba/butai.js';
import { Heimen } from '../ba/heimen.js';
import { SHIZUKA, matsu, ugokasu, susumeru } from '../ba/ugoki.js';
import { Idomu } from '../ba/idomu.js';
import { hito, kaoKaku } from '../ba/hito.js';
import { taiji } from '../ba/junbi.js';
import { KABE, MADA, MINATO, basho, tatsuBa, okuHito, tatsu, rakurai, kageNi } from '../ba/tachi.js';
import { $, $$, tag, esc, waku, susumu, shizuka, nando, nandoErabu, modoru, sagasu, yajirushi, u, KAERU, naji, tsumeru } from '../ba/sen.js';

const home = new URL('../../index.html', import.meta.url).href, goHome = () => { location.href = home; };
const goLibrary = () => { try { sessionStorage.setItem('nepheria.homeTab', 'library'); } catch { /* 開くタブが変わるだけなので、書けなくても進む */ } goHome(); };
addEventListener('hashchange', () => location.reload());                                    // 前の頁に戻る操作で # だけが変わった時は、読み込み直して正しい画面にする
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });               // 戻るで古い画面がそのまま出ると、釦が押せないまま残る
const open = (room, kunren) => { loading(true, kunren ? '訓練の準備をしています' : undefined); location.hash = 'join=' + room; };   // hashchange が読み込み直す

const root = tag('<div class="ba"><canvas></canvas><div class="yami"></div><canvas></canvas><main></main><div class="maku"></div></div>'), [okuE, maeE] = $$('canvas', root), gamen = $('main', root);
let b = null, idomuBa = null, k = null, account = null, go = null, ima = '', ban = 0, akeru = null, sanka = null;   // sanka は、招待された部屋の名

// ---------------------------------------------------------------- 人の絵
/** 札の1件 { v, name, e } の絵。d は席(0 が自分、1 からが味方)。自分のキャラは端末の置き場から(シートに絵が無ければ、同じ名前の札の絵)、味方は札の絵から */
async function eOf(d, x) {
  if (!x) return null; if (x.hito) return hito(x.v, null, '招待'); if (d) return hito('mi:' + x.v, x.e, x.name, x.kao);
  const { e, kao } = await jibunE(x.c); return hito('ji:' + x.v, e, x.name, kao);
}
/** その席に選べる人の並び */
const narabi = (d) => (d === 0 ? k.chars.map((c) => ({ v: c.id, name: na(c.name), c })) : k.mikatachi().map((x) => ({ ...x, name: na(x.name) })));
const ima1 = (d) => narabi(d).find((x) => x.v === (d === 0 ? k.ji : k.seki[d - 1])) ?? null;

// ---------------------------------------------------------------- 立っている人。0番が自分、1番からが味方。石の縁の後ろに並ぶ
const OOKII = { px: .255, k: .60 }, F = tatsuBa(NIN_MAX), nin = () => k.seki.length + 1;   // OOKII は、選ぶ画面で大きく立つ所
// ---------------------------------------------------------------- 1枚目 挑む
/** 記録を送る事の断り書き。初めの画面と、招待された人が初めに見る画面の、戻る矢印の横に出す */
const kotowari = () => (OKURU ? '<p class="okuru-bun">対戦の記録と、PCやブラウザの種類が作者に届きます</p>' : '');
const kounan = () => !k.isKunren && (k.nanido?.rate ?? 1) > 1;
function idomu(iri = true) {
  const kun = k.isKunren, ls = k.foe.levels ?? [], mae = go?.foe === k.foe.id, tojita = ls.find((l) => !k.hiraita(l.id));   // mae は、この相手との途中の対戦。tojita は、まだ挑めない難しさ
  gamen.replaceChildren(tag(`<div class="ue">${modoru('ホームに戻る')}${kun ? '' : kotowari()}</div>`),
    tag(`<div class="erande">${kun ? nando('標的の数', [1, 2, 3, 4].map((n) => [n, n + '体'])) : ls.length > 1 ? nando('難しさ', ls.map((l) => [l.id, l.name, !k.hiraita(l.id)])) : ''}${k.foe.reward ? shizuka('報酬') : ''}${tojita ? `<p class="kagi-bun" id="kagi-bun">${esc(ls.find((x) => x.id === tojita.kagi).name)}で勝つと挑めます</p>` : ''}</div>`),
    tag(`<div class="migishita">${mae ? shizuka(kun ? '新しく始める' : '新しく挑む') : ''}${susumu(mae ? (go.state === 'new' ? '部屋に戻る' : '続きから') : kun ? 'キャラを選ぶ' : '挑む')}</div>`), ...(k.foe.reward ? [mado()] : []));
  const n = $('.nando', gamen); n?.classList.toggle('is-kazu', kun);
  const kaku = () => { if (n) nandoErabu(n, kun ? k.kunren.n : k.level); root.classList.toggle('is-kounan', kounan()); };
  if (n) $$('button', n).forEach((x) => { if (x.classList.contains('is-kagi')) return x.setAttribute('aria-describedby', 'kagi-bun'); x.onclick = () => { if (kun) k.kunren.n = +x.dataset.v; else if (k.level !== x.dataset.v) { k.level = x.dataset.v; idomuBa.nanido(kounan()); } kaku(); }; });
  $('.erande .shizuka', gamen)?.addEventListener('click', () => akeru(true));
  const tsugi = () => iku(kun ? 'erabu' : 'hensei', kun ? 0 : undefined);
  $('.susumu', gamen).onclick = mae ? () => { gamen.inert = true; const l = k.mikatachi(); makuake(go.room, narabi(0).find((x) => x.v === go.pcId), tomoOf(go).map((t) => l.find((x) => x.v === t.v)).filter((x) => x && !x.hito), (k.foe.levels ?? []).find((x) => x.id === go.level)?.rate > 1); } : tsugi; if (mae) $('.migishita .shizuka', gamen).onclick = tsugi;
  $('.modoru', gamen).onclick = goHome; kaku(); idomuBa.aite(k.foe, kounan(), iri);
  return iri ? 1100 : 120;
}
/** 報酬の窓の、キャラシにまだ入っていない分の行と、運営だけに出る「倉庫を用意する」を、今の様子に合わせる */
let souko = null;   // 報酬のギルを渡す倉庫があるか。運営でない人は null のまま
function madaKaku(m = $('.mado:not(.is-obi)', gamen)) {   // 報酬の窓だけ。始める時の知らせ(is-obi)には、この行が無い
  if (!m) return; const n = houshuu.mada('gil').filter((w) => account?.libraryCharacter(w.pcId)).reduce((s, w) => s + w.gil, 0), l = $('.mada', m); l.hidden = !n; l.textContent = n ? `まだ所持金に入っていない${houshuu.gil(n)}は、つながった時に自動で入ります` : '';
  if (souko === false && !$('.souko', m)) { const x = tag(shizuka('報酬の倉庫を用意する')); x.classList.add('souko'); x.onclick = () => soukoOku(x); $('.retsu-b', m).append(x); if (ima) waku(m); }
}
async function soukoOku(x) {
  const ji = $('span:last-of-type', x), uke = await import('./uketori.js'); x.disabled = true; ji.textContent = '用意しています'; const r = await uke.soukoOku().catch((e) => ({ ok: false, naze: String(e) }));
  souko = r.ok; x.disabled = r.ok; ji.textContent = r.ok ? '倉庫を用意しました' : r.naze; if (r.ok) uke.nokori().then(() => madaKaku()).catch(console.error);
}
/** 窓 m の開け閉め。開いている間は、後ろの物を押せない。naka は開いた時、soto() は閉じた時に、焦点を置く物 */
const madoNo = (m, naka, soto) => (a) => { if (a === m.classList.contains('is-ake')) return; m.classList.toggle('is-ake', a); gamen.classList.toggle('is-mado', a && !m.classList.contains('is-obi')); [...gamen.children].forEach((x) => { if (x !== m) x.inert = a; }); (a ? naka : soto())?.focus({ preventScroll: true }); };
/** 報酬の窓。押した時だけ出す */
function mado() {
  const w = houshuu.week(), h = k.hyou(), tsuyoi = h.find((x) => x.spell), up = Math.max(...h.map((x) => k.tairyoku({ level: x.level }).aite));
  const m = tag(`<div class="mado" role="dialog" aria-modal="true" aria-label="報酬"><div class="naka"><table><thead><tr><th></th>${h.map((x) => `<th>${esc(x.name)}</th>`).join('')}</tr></thead><tbody>
    ${[['一人', 'alone'], ['味方と', 'base']].map(([n, p]) => `<tr><th>${n}</th>${h.map((x) => `<td>${houshuu.gil(x[p])}</td>`).join('')}</tr>`).join('')}${tsuyoi ? `<tr><th>初めての勝利</th>${h.map((x) => `<td>${x.spell ? '呪文1つ' : ''}</td>`).join('')}</tr>` : ''}</tbody></table>
    <ul><li>${w.left ? `今週受け取れるのは、あと${houshuu.gil(w.left)}` : `今週は、上限の${houshuu.gil(w.cap)}まで受け取っています`}</li>${tsuyoi ? '<li>初めての勝利は、1キャラにつき1回</li>' : ''}${up > 1 ? `<li>${esc(h.at(-1).name)}では、相手のHPが${up}倍</li>` : ''}<li class="mada" hidden></li></ul>
    <div class="retsu-b">${shizuka('閉じる')}</div></div></div>`), tojiru = $('button', m); madaKaku(m);
  akeru = madoNo(m, tojiru, () => $('.erande .shizuka', gamen));
  tojiru.onclick = () => akeru(false); m.onclick = (e) => { if (e.target === m) akeru(false); };
  return m;
}

// ---------------------------------------------------------------- 2枚目 編成
const SHIKAKU = '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="fuchi" d="M1 1H19V19H1Z"/><path class="in" d="M2.4 9.4C5 10.8 7 12.6 8.6 15.2C11.2 9.6 14.6 5 19.4 .8C15.6 6.4 12.4 12 9.4 19C7.4 15 5.4 12 2.4 9.4Z"/></svg>';
/** 自分のキャラもAIに任せるかの、入り切りのボタン。下の1行は、触れている間だけ出す */
const makaseBotan = () => `<div class="nando is-ai"><span class="erabi waku" data-kumi="1" data-f="3.2" data-o="0"></span><button type="button" class="waku" role="checkbox" aria-checked="false" data-testid="solo-npcka" aria-describedby="ai-bun" data-f="1.4" data-o="0" data-ho="shita"><span>${SHIKAKU}自分のキャラもAIに任せる</span></button><p class="ai-bun" id="ai-bun">キャラシの役職と行動原理のとおりに動きます。報酬は出ません</p></div>`;
/** 小さい入り切りの四角と字。押した時に aria-checked を替えるのは、使う所 */
const hako = (ji, id) => `<button type="button" class="hako" role="checkbox" aria-checked="false" data-testid="${id}">${SHIKAKU}${esc(ji)}</button>`;
/** 自分のキャラもAIに任せて始める時の知らせ。「今後この警告を表示しない」を選んだ端末では出さない */
const TOMETA = 'nepheria.solo.npcka-keikoku', keikokuSuru = () => { try { return !localStorage.getItem(TOMETA); } catch { return true; } };
function keikoku() {
  const m = tag(`<div class="mado is-obi" role="alertdialog" aria-modal="true" aria-labelledby="npc-bun"><div class="naka"><div class="sen" data-f="3" data-at=".24"></div><p id="npc-bun">AIに任せた対戦では、報酬が出ません</p><div class="retsu-b">${shizuka('戻る')}${susumu('報酬なしで始める')}</div>${hako('今後この警告を表示しない', 'solo-npcka-tomeru')}<div class="sen is-shita" data-f="3" data-at=".76"></div></div></div>`), x = $('.hako', m), hai = $('.susumu', m);
  let itsu = 0; const deru = madoNo(m, hai, () => $('.migishita .susumu', gamen)); akeru = (a) => { if (a) itsu = performance.now(); deru(a); };
  x.onclick = () => { const v = x.getAttribute('aria-checked') !== 'true'; x.setAttribute('aria-checked', v); try { if (v) localStorage.setItem(TOMETA, '1'); else localStorage.removeItem(TOMETA); } catch { /* 次も知らせるだけ */ } };
  $('.shizuka', m).onclick = () => akeru(false); m.onclick = (e) => { if (e.target === m) akeru(false); };
  hai.onclick = () => { if (performance.now() - itsu < 350) return; akeru(false); hajimeru(); };   // 「戦闘開始」を2度続けて押した人が、読まずに通り過ぎない
  return m;
}
function hensei(iri, kara) {
  const max = k.ninMax;
  gamen.replaceChildren(tag('<div class="kabe"></div>'), tag(`<div class="ue">${modoru('挑む画面に戻る')}<h1>編成</h1></div>`), tag('<div class="tachi"></div>'),
    tag(`<div class="hidarishita">${max > 1 ? nando('人数', Array.from({ length: max }, (_, i) => [i + 1, i + 1 + '人'])) : ''}${makaseBotan()}<p class="bairitsu"></p></div>`), tag(`<div class="migishita">${k.foe.reward ? '<p class="gaku"><small>報酬</small><span></span></p>' : ''}${susumu('戦闘開始')}</div>`), keikoku());
  const tachi = $('.tachi', gamen), ai = $('.is-ai>button', gamen), n = $('.nando:not(.is-ai)', gamen), gaku = $('.gaku span', gamen); n?.classList.add('is-kazu');
  /** 名前の枠と数を、今の人数と顔ぶれに合わせる */
  const kaku = () => {
    try { k.oboeru(); } catch { /* 覚えられなくても、選んで始める所までは進める */ }
    const t = k.tairyoku(), h = k.houshuu(); if (n) nandoErabu(n, nin()); ai.setAttribute('aria-checked', k.makase); $('.susumu .ji', gamen).textContent = k.shoutai ? '招待する' : '戦闘開始';
    F.forEach((f, i) => {
      let e = $(`[data-d="${i}"]`, tachi); const x = i < nin() ? ima1(i) : null; if (!x) return void e?.remove();
      if (!e) {
        e = tag(`<button type="button" class="hito" data-d="${i}"><span class="waku waku-na" data-f="1.8" data-o="8"><span class="na"></span>${KAERU}</span></button>`); tachi.append(e);
        e.onclick = () => iku('erabu', i); e.onpointerenter = () => ugokasu(f, { rim: 3 }, 180); e.onpointerleave = () => ugokasu(f, { rim: 1.4 }, 260); if (iri && !SHIZUKA) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
      }
      e.style.setProperty('--x', basho(i, nin()).px * innerWidth + 'px'); $('.na', e).innerHTML = naji(x.name); e.setAttribute('aria-label', `${i ? '味方' : '自分'} ${x.name}。押すと替えられます`);
    });
    tsumeru(tachi); $('.bairitsu', gamen).textContent = [t.mina === 1 && !t.saitei ? '' : `HP${t.mina}倍${t.saitei ? `(最低${t.saitei})` : ''}`, t.kou > 1 ? `相手の行動権は${t.kou}` : ''].filter(Boolean).join('、'); const g = k.makase ? 'なし' : h ? houshuu.gil(h.gil) : ''; if (gaku && gaku.textContent !== g) { const kawari = gaku.textContent; gaku.textContent = g; if (kawari && !SHIZUKA) gaku.animate([{ opacity: 0, transform: 'translateX(18px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
  };
  /** 立つ人を並べ直す。もう立っている人は歩いて動き、増えた人は光の中へ出て、減った人は闇へ下がる */
  const narabu = (ugoku) => F.forEach((f, i) => {
    const x = i < nin() ? ima1(i) : null, to = basho(i, nin());
    if (!x) { f.ban = (f.ban ?? 0) + 1; f.v = null; return void (ugoku && f.alpha > .01 ? ugokasu(f, { dx: .03, alpha: 0, dark: 1 }, 180, ease.in) : Object.assign(f, { alpha: 0, dark: 1 })); }
    const dark = x.hito ? MADA : 0; if (f.v === x.v && f.e && f.alpha > .5) return void (ugoku ? ugokasu(f, { ...to, dx: 0, alpha: 1, dark }, 420) : Object.assign(f, { ...to, dx: 0, alpha: 1, dark }));
    f.v = x.v; f.ban = (f.ban ?? 0) + 1; Object.assign(f, { e: null, alpha: 0, ...to }); tatsu(f, eOf(i, x), { ugoku, ato: 60 + 90 * i, dark });
  });
  if (n) $$('button', n).forEach((x) => { x.onclick = () => { if (+x.dataset.v === nin()) return; k.ninzuu(+x.dataset.v); kaku(); waku(tachi); narabu(!SHIZUKA); }; });
  ai.onclick = () => { k.makaseru(!k.makase); if (k.makase) jibunUtsushi().catch(() => {}); kaku(); waku(tachi); narabu(!SHIZUKA); };
  $('.modoru', gamen).onclick = () => agaru(); $('.migishita .susumu', gamen).onclick = () => (k.makase && keikokuSuru() ? akeru(true) : hajimeru()); root.classList.toggle('is-kounan', kounan());
  if (kara !== 'erabu') ba(MINATO, iri); kaku(); narabu(iri && !SHIZUKA);
  return kara === 'erabu' ? 160 : 240;
}
/** 場面の向きと光を替える */
function ba(to, iri) { const p = { ...to, hard: +kounan() }; if (!iri || SHIZUKA) { b.tomeru(); return void Object.assign(b, structuredClone(p), { kurasa: 0 }); } b.tomeru(); Object.assign(b, structuredClone(p), { kurasa: 1, look: [.5, to.look[1]] }); b.to({ look: to.look, kurasa: 0 }, 520); }

// ---------------------------------------------------------------- 3枚目 選ぶ
const itsu = (t) => { const d = new Date(t), y = d.getFullYear(); return `${y === new Date().getFullYear() ? '' : y + '年'}${d.getMonth() + 1}月${d.getDate()}日 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}更新`; };
/** 選んだ味方の、名前の下に出す事。キャラシに書いてある役職と、出すビルド。構成がいつの物か。無い物は出さない。x は nakama.js の札 */
const kuwashiku = (x) => { if (!x) return ''; const y = YAKU.find((r) => r.id === x.npc?.yaku), b = x.npc?.build?.name; return `<p class="yaku">${y ? `<b title="${esc(y.toki)}">${esc(y.na)}</b>` : ''}${b ? `<span class="build"><i>ビルド</i>${esc(b)}</span>` : ''}${x.at ? `<span class="itsu">${itsu(x.at)}</span>` : ''}</p>`; };
/** 選ぶ画面が出ている間だけ在る。味方の構成や設定が新しくなった時に、見えている文を書き直す */
let kakinaosu = null;
function erabu(iri, kara, d) {
  d = Number.isInteger(d) && d >= 0 && d < nin() ? d : 0; const kun = k.isKunren, l = narabi(d), iru = d ? k.seki.filter((v, i) => i !== d - 1 && v !== HITO) : [], n = l.length, retsu = n <= 3 ? Math.max(2, n) : n <= 8 ? 4 : 5, dan = Math.min(3, Math.ceil(n / retsu)); let kari = ima1(d) ?? l[0], word = '';
  if (!kari) return iku('hensei');
  const H = innerHeight, s1 = u(), kw = Math.floor(Math.min(((KABE - .09) * H - (24 + 12 * dan) * s1) / dan / 1.3, (innerWidth * .47 - 12 * s1 * (retsu - 1)) / retsu));
  gamen.replaceChildren(tag('<div class="kabe"></div>'), tag(`<div class="ue">${modoru(sanka ? 'ホームに戻る' : kun ? '訓練場の画面に戻る' : '編成に戻る')}<h1>${sanka ? esc(taisenNa(k.foe, k.level)) + 'への招待' : d ? '味方' : '自分のキャラ'}</h1>${sanka ? kotowari() : ''}</div>`), ...(n > 15 ? [tag(sagasu())] : []),
    tag(`<div class="koma-e${n > retsu * 3 ? ' is-okuru' : ''}" style="--retsu:${retsu};--kw:${kw}px"><div class="koma-naka" role="radiogroup" aria-label="${d ? '味方' : '自分のキャラ'}">${l.map((x) => `<button type="button" class="koma${iru.includes(x.v) ? ' is-iru' : ''}" role="radio" data-v="${esc(x.v)}" title="${esc(x.name)}"><canvas></canvas>${iru.includes(x.v) ? '<span class="iru">編成中</span>' : ''}<span class="na">${naji(x.name)}</span></button>`).join('')}<span class="erabi waku" data-kumi="1" data-f="5" data-o="5"></span></div></div>`),
    tag('<div class="ookii"><div class="sen" data-f="3" data-at=".12"></div><h2></h2><div class="kuwashiku"></div></div>'),
    tag(`<div class="migishita">${susumu(sanka ? '参加する' : d ? '連れていく' : kun ? '訓練を始める' : 'このキャラにする')}</div>`));
  const e = $('.koma-naka', gamen), waku1 = $('.erabi', e), mei = $('.ookii h2', gamen), kuwa = $('.ookii .kuwashiku', gamen), my = ban;
  const kaku = (ugoku) => {
    let on = null; $$('.koma', e).forEach((x) => { const o = x.dataset.v === kari.v; x.setAttribute('aria-checked', o); x.tabIndex = o ? 0 : -1; if (o) on = x; });
    waku1.style.opacity = on && !on.hidden ? 1 : 0; if (on && !on.hidden) { waku1.style.setProperty('--ex', on.offsetLeft + 'px'); waku1.style.setProperty('--ey', on.offsetTop - waku1.offsetTop + 'px'); on.scrollIntoView({ block: 'nearest', behavior: ugoku && !SHIZUKA ? 'smooth' : 'auto' }); }
    mei.textContent = kari.name; kuwa.innerHTML = kuwashiku(kari.fuda); if (d) $('.susumu .ji', gamen).textContent = kari.hito ? '招待の席にする' : '連れていく'; if (ugoku && !SHIZUKA) for (const x of [mei, kuwa]) x.animate([{ transform: 'translateX(18px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.16,.84,.28,1)' });
  };
  kakinaosu = () => { if (my !== ban) return; for (const x of new Set([...l, kari])) { const y = narabi(d).find((z) => z.v === x.v); if (y) x.fuda = y.fuda; } kuwa.innerHTML = kuwashiku(kari.fuda); tsumeru(gamen); };
  const kimeru = () => { if (sanka) return kakureru(sankaSaki({ room: sanka, pcId: kari.v, foe: k.foe.id, level: k.level })); if (d) k.mikata(d - 1, kari.v); else { const kawaru = k.ji !== kari.v; k.jibun(kari.v); if (kawaru && !kun) awaseru(k.pc(k.ji)).then((r) => { if (r?.kawatta && ima === 'hensei' && !gamen.inert) { k.soroeru(); miseru(ima, history.state?.d, { iri: false }); } }); } if (kun) return hajimeru(); agaru(); };
  $$('.koma', e).forEach((x) => { x.onclick = () => { if (x.dataset.v === kari.v) return; kari = l.find((y) => y.v === x.dataset.v); F[d].v = kari.v; kaku(true); tatsu(F[d], eOf(d, kari)); }; x.ondblclick = kimeru; });
  $('.susumu', gamen).onclick = kimeru; $('.modoru', gamen).onclick = () => agaru();
  const s = $('.sagasu', gamen); if (s) { const i = $('input', s), norm = (t) => t.normalize('NFKC').toLowerCase().replace(/\s/g, ''); $('button', s).onclick = () => { i.hidden = !i.hidden; if (i.hidden) { i.value = ''; i.oninput(); } else i.focus(); }; i.oninput = () => { e.parentElement.style.minHeight ||= e.parentElement.offsetHeight + 'px'; word = norm(i.value); $$('.koma', e).forEach((x, j) => { x.hidden = !!word && !norm(l[j].name).includes(word); }); kaku(false); }; }
  root.classList.toggle('is-kounan', kounan()); if (kara !== 'hensei') ba(MINATO, iri);
  const f = F[d]; for (const g of F) if (g !== f) ugokasu(g, { alpha: 0, dark: 1 }, 180, ease.in);
  if (kara === 'hensei' && f.v === kari.v && f.alpha > .5) ugokasu(f, { ...OOKII, dark: 0 }, 420); else { f.v = kari.v; f.ban = (f.ban ?? 0) + 1; Object.assign(f, { e: null, alpha: 0, ...OOKII }); tatsu(f, eOf(d, kari), { ugoku: iri, ato: 80 }); }
  requestAnimationFrame(() => kaku(false));
  // 顔は、見えている物から順に描く。人が多い時に、開くのを待たせない
  (async () => { for (const [i, x] of $$('.koma', e).entries()) { const h = await eOf(d, l[i]); if (my !== ban || !x.isConnected) return; kaoKaku($('canvas', x), h, 28 * s1); if (i % 5 === 4) await new Promise(requestAnimationFrame); } })();
  return 180;
}

// ---------------------------------------------------------------- 画面の行き来
const MISERU = { idomu, hensei, erabu };
async function miseru(g, d, { iri = true } = {}) {
  const my = ++ban, kara = ima, aite = !iri && !!$('.mado.is-ake', gamen); akeru = null; gamen.inert = true;   // aite は、窓の大きさが変わって描き直す時に、窓が開いていたか
  if (kara && iri) { gamen.classList.add('is-matsu'); if (kara === 'idomu') { b.to({ look: [-.5, b.look[1]], kurasa: 1 }, 340, ease.in); await idomuBa.saru(); } else if (g === 'idomu') { gamen.classList.add('is-kabe-deru'); for (const f of F) ugokasu(f, { alpha: 0, dark: 1, dx: .05 }, 240, ease.in); b.to({ look: [.5, b.look[1]], kurasa: 1 }, 260, ease.in); await matsu(270); } else await matsu(150); }
  if (my !== ban) return; ima = g; root.dataset.g = g; gamen.classList.remove('is-mado'); const deru = !kara || kara === 'idomu' || g === 'idomu'; gamen.classList.add('is-matsu'); gamen.classList.toggle('is-kabe-deru', deru && g !== 'idomu');
  const ato = MISERU[g](iri, kara, d); waku(gamen); tsumeru(gamen); if (my !== ban) return; gamen.inert = false; if (aite) akeru?.(true);
  if (kagi && !root.contains(document.activeElement)) ($('.koma[aria-checked=true]', gamen) ?? $('.koma', gamen) ?? $('.susumu', gamen))?.focus({ preventScroll: true });   // 押した釦は消えているので、キーで続けられる所へ焦点を置く
  requestAnimationFrame(() => requestAnimationFrame(() => { gamen.classList.remove('is-kabe-deru'); setTimeout(() => my === ban && gamen.classList.remove('is-matsu'), iri && !SHIZUKA ? ato : 0); }));
}
const iku = (g, d) => { if (gamen.inert) return; history.pushState({ g, d, kara: ima }, ''); return miseru(g, d); };
/** 1つ前の画面へ。結果の画面から編成へ直に来た時のように、前の画面が頁の記録に無ければ、その場で替える */
const agaru = () => { if (sanka) return goHome(); if (history.state?.kara) return history.back(); const g = ima === 'erabu' && !k.isKunren ? 'hensei' : 'idomu'; history.replaceState({ g }, ''); miseru(g); };
/** 頁の記録(戻る・進む・読み直し)に書いてある画面。人数を減らした後で、もう無い席を指していたら、編成にする */
const kiroku = (st) => { if (sanka) return ['erabu', 0]; const g = MISERU[st?.g] ? st.g : 'idomu'; return g === 'erabu' && !(st.d < nin()) || g === 'hensei' && k.isKunren ? [k.isKunren ? 'idomu' : 'hensei'] : [g, st?.d]; };
addEventListener('popstate', (e) => { if (k) miseru(...kiroku(e.state)); });

/** 始まる瞬間。雷が落ちて立っている人が影になり、白で埋まる間に、自分たちと相手の1枚を描く。両側からぶつかって1枚になったら、頁を替える */
async function makuake(room, ji, tomo, tsuyoi) {
  const text = k.isKunren ? '訓練の準備をしています' : '対戦の準備をしています'; gamen.inert = true; gamen.classList.add('is-matsu');
  try {
    const [e1, ...e2] = await Promise.all([eOf(0, ji), ...tomo.map((x) => eOf(1, x))]);
    await rakurai(b, ima === 'idomu' ? () => { idomuBa.subete(); idomuBa.ban++; for (const m of Object.values(idomuBa.mono)) ugokasu(m, { dark: .94 }, 240); } : kageNi(F), $('.maku', root));
    b.maiban = null; ima = ''; makuOku(room, await taiji(b, { jibun: e1, mikata: e2.filter(Boolean), foe: k.foe, kounan: tsuyoi }), text);
    if (maku(room, !SHIZUKA) && !SHIZUKA) await matsu(640);
  } catch (e) { console.error('無人バトル: 始まる瞬間の絵を描けない', e); }
  open(room, k.isKunren);
}
/** 立っている人が闇へ下がり、暗くなってから、次の頁(# の中身)へ替わる */
async function kakureru(saki) { gamen.inert = true; gamen.classList.add('is-matsu'); for (const f of F) ugokasu(f, { alpha: 0, dark: 1 }, 240, ease.in); b.to({ kurasa: 1 }, 260, ease.in); await matsu(280); location.hash = saki; }
/** AIに任せる時の、自分の写し。今のキャラシから作る。初めの1度は部品を読むので、選んだ時に呼んでおく */
const jibunUtsushi = async () => (await import('../seki/utsushi.js')).jibunNo(account.libraryCharacter(k.ji).xml);
const damedatta = (bun) => { gamen.inert = false; $('.shirase', gamen)?.remove(); gamen.append(tag(`<p class="shirase" role="alert">${bun}</p>`)); };
/** 始める。招待の席があれば、対戦の頁の待合(machiai.js)へ */
async function hajimeru() {
  if (!account.libraryCharacter(k.ji)) return location.reload();         // 別のタブで消されていた
  gamen.inert = true; let room = null, ji = null;
  if (k.makase) try { ji = await jibunUtsushi(); } catch (e) { console.error('[抽出戦闘] 自分の写しを作れない', e); return damedatta('キャラシを読めないため、AIに任せられませんでした。ホームでキャラシを開けるか確かめてください。'); }
  try { room = k.hajimeru(ji); } catch { return damedatta('この端末に保存できないため、始められませんでした。空き容量を確かめてください。'); }
  if (!room) return location.reload(); if (k.shoutai) return kakureru('join=' + room);
  makuake(room, ima1(0), k.seki.map((_, i) => ima1(i + 1)), kounan());
}

// ---------------------------------------------------------------- 始まり
/** 選べる物が無い時の1枚 */
function tsutae(text, act, on) { ima = ''; root.dataset.g = 'tsutae'; gamen.replaceChildren(tag(`<div class="ue">${modoru('ホームに戻る')}</div>`), tag(`<div class="tsutae"><p>${esc(text)}</p>${susumu(act)}</div>`)); $('.modoru', gamen).onclick = goHome; $('.susumu', gamen).onclick = on; waku(gamen); if (b) Object.assign(b, { akari: .2, kurasa: .35 }); }

/** 招待のリンクで開いた人。鍵の掛かった難しさには入れない。もう戦闘に入っていた人は、選び直さずに戻る */
async function shoutaiSareta(q, chars) {
  const foe = AITE.find((f) => f.id === q.get('foe') && f.kind !== 'kunren'), l = foe?.levels?.find((x) => x.id === q.get('level')), mae = hikae(sanka); if (!foe || foe.levels && !l || !/^solo[a-z0-9]{12}$/.test(sanka)) return tsutae('この招待のリンクは開けません。リンクをもう一度送ってもらってください。', 'ホームに戻る', goHome);
  k = new Kumi(chars, [], foe.id); k.nin = 1; k.soroeru(); if (l && !k.hiraita(l.id)) await Promise.race([daichouP, matsu(6000)]).catch(() => {});   // ほかのブラウザで勝っているかもしれない
  if (l && !k.hiraita(l.id)) return tsutae(`${l.name}は、${foe.levels.find((x) => x.id === l.kagi).name}で勝つと挑めます。`, 'ホームに戻る', goHome); k.level = l?.id; if (mae) k.jibun(mae.pcId);
  if (mae?.sen && k.ji === mae.pcId) return void (location.hash = sankaSaki({ room: sanka, pcId: k.ji, foe: foe.id, level: k.level })); await miseru('erabu', 0);
}

/** 報酬の数え方を、台帳(ほかのブラウザで受け取った分も載っている)と合わせる。遅い時は待たずに画面を出し、届いてから描き直す。今のキャラは、前に選んだ人か、1人目 */
let daichouP = null;
async function daichou(chars) {
  const kore = () => { const id = k?.ji ?? Kumi.maeno() ?? chars[0]?.id; return chars.find((c) => c.id === id) ?? chars[0]; }, kaku = (r) => { if (r?.kawatta && k && ima && !gamen.inert) { k.soroeru(); miseru(ima, history.state?.d, { iri: false }); } };
  const p = daichouP = awaseru(kore()); await Promise.race([p, matsu(1500)]).catch(() => {});
  try { houshuu.pick(listRecords().filter((r) => !makase(r)), AITE); } catch (e) { console.error(e); }   // 結果の画面を見る前に閉じた勝ちも数える。AIに任せた対戦に報酬は無い
  p.then(async (r) => { kaku(r); if (houshuu.kiroku().some((w) => !w.dai)) kaku(await awaseru(kore())); }).catch(console.error);
}
async function hajimari() {
  document.title = '抽出戦闘'; document.querySelector('app-root')?.remove(); if (!/[#&]sanka=/.test(location.hash)) saki();   // 味方の新しい構成を、先に読み始める
  if (!document.querySelector('link[data-ba]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../ba/ba.css', import.meta.url).href; l.dataset.ba = ''; document.head.append(l); await new Promise((ok) => { l.onload = l.onerror = ok; }); }
  hakaru(); document.body.append(root);
  utsusu().then(() => setTimeout(okuruZenbu, 3000));                                         // 前の版で遊んだ分を初めの1度だけ写して、まだ送っていない記録を送る
  const yomu = Promise.race([Promise.all([document.fonts.load('700 20px Yomu'), document.fonts.load('20px Fude')]), matsu(2500)]).catch(() => {});
  try { b = await Butai.make(okuE, { mae: maeE }); } catch (e) { console.warn('[無人バトル] WebGL の場面を使えないので、平らな絵で出す', e); const [x, y] = [okuE, maeE].map((c) => { const n = c.cloneNode(); c.replaceWith(n); return n; }); b = new Heimen(x, y); b.mae = y; }
  idomuBa = new Idomu(b, b.canvas, b.mae); let koma = 0, wa = 0, mae = 0;
  b.maiban = (now) => {
    // 遅い端末では、奥の場面だけを粗くする
    if (mae && b.scale > .3) { wa += Math.min(200, now - mae); if (++koma === 45) { if (wa / koma > 26) { b.scale *= .7; b.size(); } koma = wa = 0; } } mae = now;
    susumeru(now); if (ima === 'idomu') idomuBa.maiban(now); else if (ima === 'hensei' || ima === 'erabu') okuHito(b, F);
  };
  b.kurasa = 1; b.start(60);
  const q = new URLSearchParams(location.hash.slice(1)); sanka = q.get('sanka');
  if (sanka && readRecord(sanka)) return void (location.hash = 'join=' + sanka);             // 部屋を立てた人が、自分の招待のリンクを開いた
  let chars = null;
  try {
    const { load, obj } = await import('../seki/mitsukeru.js');
    account = obj(await load('accounts'), 'libraryCharacter', 'putLibraryCharacter');
    await Promise.race([account.ensureTestAccount ? account.ensureTestAccount() : account.ready(), new Promise((_, no) => setTimeout(no, 10000, new Error('アカウントの保管庫が10秒応えない')))]);
    chars = account.current ? account.library.filter((c) => !['npc', 'enemy'].includes(c.kpMeta?.kind)) : null;   // KPが敵やNPCとして分けて置いた物は、自分のキャラの並びに混ぜない
  } catch (e) { console.error('無人バトル: 始める画面を用意できない', e); return tsutae('キャラクターを読み込めませんでした。', '読み込み直す', () => location.reload()); }
  await yomu;
  if (!chars) return tsutae(sanka ? 'アカウントがまだありません。ホームで作ってキャラクターを用意してから、もう一度リンクを開いてください。' : 'アカウントがまだありません。ホームで作ると、対戦に出すキャラクターを用意できます。', 'アカウントを作る', goHome);
  if (sanka && !chars.length) return tsutae('対戦に出すキャラクターがまだいません。マイキャラクターで作ってから、もう一度リンクを開いてください。', 'マイキャラクターを開く', goLibrary);
  await daichou(chars); if (sanka) return shoutaiSareta(q, chars);
  if (!chars.length) import('./uketori.js').then((u) => u.soukoMiru()).then((r) => { if (r === false) tsutae('報酬のギルを渡す倉庫が、まだありません。', '倉庫を用意する', async () => { const s = await (await import('./uketori.js')).soukoOku(); tsutae(s.ok ? '倉庫を用意しました。' : s.naze, 'ホームに戻る', goHome); }); }).catch(console.error);   // 運営のアカウントに、対戦に出すキャラクターがいない時
  if (!chars.length) return tsutae('対戦に出すキャラクターがまだいません。マイキャラクターで作れます。', 'マイキャラクターを開く', goLibrary);
  const jibunNa = chars.filter((c) => !c.kpMeta).map((c) => c.name); k = new Kumi(chars, await hoka(jibunNa), q.get('aite')); saki().then((j) => j && hoka(jibunNa).then((l) => k.okure(l))).catch(console.error);   // 後ろの半分は、サーバーの答えが遅れた時
  mitsumeru(jibunNa);
  go = tsuzuki(new Set(account.library.map((c) => c.id)), k.foe.id);
  if (!history.state?.g) history.replaceState({ g: 'idomu' }, ''); const [g, d] = kiroku(history.state); await miseru(g, d, { iri: true });
  import('./uketori.js').then(async (u) => { souko = await u.soukoMiru().catch(() => null); await u.nokori(); madaKaku(); }).catch(console.error);   // 前の対戦で入れられなかった報酬を、裏で入れる
}
/** 画面を出している間に、ほかの参加者が構成や設定を変えたら、その場で取り込む。5秒ごとと、この画面に戻った時に見る */
function mitsumeru(jibunNa) {
  let mae = performance.now(); const miru = async () => { if (document.hidden || !ima || performance.now() - mae < 4000) return; mae = performance.now(); try { if (await yominaosu()) { k.okure(await hoka(jibunNa)); kakinaosu?.(); } } catch (e) { console.warn('[無人バトル] 味方の新しい構成を取り込めない', e); } };
  setInterval(miru, 5000); addEventListener('focus', miru); document.addEventListener('visibilitychange', miru);
}
yajirushi(root, () => $('.mado.is-ake', root) ?? gamen, window);
let kagi = false; addEventListener('keydown', () => { kagi = true; }, true); addEventListener('pointerdown', () => { kagi = false; }, true);   // 最後に使ったのがキーか。マウスの人には、焦点の印を出さない
addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !k || gamen.inert) return; if ($('.mado.is-ake', root)) akeru?.(false); else if (ima === 'hensei' || ima === 'erabu') agaru(); });
const hakaru = () => root.style.setProperty('--u', u() + 'px');
let matte = 0; addEventListener('resize', () => { hakaru(); clearTimeout(matte); matte = setTimeout(() => ima && miseru(ima, history.state?.d, { iri: false }), 160); });
hajimari();
