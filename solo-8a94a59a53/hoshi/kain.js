// カインと話す画面。カウンターのカインを押すと、一言もらい、話題を選んで聞く。台詞は kain-serifu.js。ここは、今の様子を読む・選ぶ・見せる
import { SO } from './e.js';
import { naru } from './oto.js';
import { load, obj } from '../seki/mitsukeru.js';

const KEY = 'nepheria.hoshi.kain', NARABU = 3, E = SO('k-hanasu.webp'), JI = '400 28px HoshiD', serifu = () => import('./kain-serifu.js');
/** この端末の覚え { mae: 前に話した時刻, kai: 話した回数, kyou: [日付, その日の回数], todo: その時に届いていた数, aisatsu: もう出迎えた戦い, itta: { 一言の番号: 言った時刻 }, kiita: { 話題の番号: 聞いた時刻 } } */
const oboe = () => { try { const o = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };
const oboeru = (x) => { try { localStorage.setItem(KEY, JSON.stringify({ ...oboe(), ...x })); } catch { /* 同じ一言が続くだけ */ } };
const hizuke = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }, hi0 = (t) => new Date(t).setHours(0, 0, 0, 0);
/** 文字から決まる 0〜1 の数。同じ日の間は、話題の並びが変わらないように */
const kuji = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ h >>> 13, 0x5bd1e995); return ((h ^ h >>> 15) >>> 0) / 4294967296; };

// ---- 今の様子 ----
/** 1戦の記録から、出迎えに要る事を読み出す。mae はその前の戦い(新しい順)。文の形は seki/senki.js が書く物 */
export function yomu(g, mae = []) {
  const { pc = '', aite, kekka } = g; let kega = 0, ren = 0;
  for (const [shu, bun] of g.log ?? []) if (shu === 'damage' && String(bun).startsWith(pc + 'に')) kega += +(/HPへ(\d+)/.exec(bun)?.[1] ?? 0);
  for (const x of [g, ...mae]) { if (x.pc !== pc || x.aite !== aite) continue; if (x.kekka !== kekka) break; ren++; }
  return { id: g.id, aite, kekka, nanido: g.nanido, round: g.round ?? 0, kain: (g.tomo ?? []).includes('カイン'), kega, ren };
}
/** この端末に残っている、終わった抽出戦闘。新しい方から8戦まで */
async function senreki() { const { ids, toridasu } = await import('../seki/senki.js'), l = []; for (const id of (await ids()).slice(0, 8)) { const g = await toridasu(id); if (g?.kekka && g.owari) l.push(g); } return l; }
/** 選んでいるPCのキャラシから { kei: 系統ごとの、セットしている呪文の数, te: 手に持っている武器の種類, ma: 〈マーシャルアーツ〉 } */
async function shiito(na) {
  const a = obj(await load('accounts'), 'libraryCharacter', 'putLibraryCharacter'), hon = obj(await load('jisho'), 'ready', 'spells', 'items'); await Promise.all([a.ready(), hon.ready()]);
  const xml = a.libraryCharacter(a.library.find((c) => c.name === na)?.id)?.xml; if (!xml) return null;
  const D = [...new DOMParser().parseFromString(xml, 'text/xml').querySelectorAll('data')], ran = (n) => D.find((x) => x.getAttribute('name') === n)?.textContent ?? '', hyou = (s) => new Map((Array.isArray(s) ? s : Object.values(s)).map((d) => [d.id, d])), B = hyou(hon.spells()), I = hyou(hon.items()), kei = {};
  for (const x of ran('定着呪文').split(/[、,\s]+/)) { const k = B.get(x)?.classes?.[1]; if (k) kei[k] = (kei[k] ?? 0) + 1; }
  return { kei, te: ran('手持ち').split(/[、,\s]+/).map((x) => I.get(x.split('=')[1])).filter((d) => d?.damage || d?.skill).flatMap((d) => [d.category, ...(/投擲可能/.test(d.uniqueEffect ?? '') ? ['投擲'] : [])]), ma: parseInt(ran('マーシャルアーツ')) || 0 };
}
const nakereba = (p, v) => p.catch((x) => { console.warn('[カイン]', x); return v; });
async function yousu(todoita) {
  const o = oboe(), ima = Date.now(), d = new Date(ima), itta = o.itta && !Array.isArray(o.itta) ? o.itta : {}, na = document.querySelector('[data-testid=buyer-picker] span')?.textContent.trim() ?? '', kami = na ? nakereba(shiito(na), null) : null, l = await nakereba(senreki(), []), g = l[0], sen = g && ima - g.owari < 432e5 && g.id !== o.aisatsu ? yomu(g, l.slice(1)) : null;
  return { ima, itta, ji: d.getHours(), tsuki: d.getMonth() + 1, nichi: d.getDate(), youbi: d.getDay(), hizuke: hizuke(ima), hatsu: !o.mae, aida: o.mae ? Math.round((hi0(ima) - hi0(o.mae)) / 864e5) : 0, kai: (o.kai ?? 0) + 1, kyou: o.kyou?.[0] === hizuke(ima) ? o.kyou[1] + 1 : 1, tatta: (n) => (itta[n] ? (ima - itta[n]) / 36e5 : Infinity), na, todoita, fueta: todoita > (o.todo ?? 0), kami, kei: {}, te: [], ma: 0, sen };
}

// ---- 選ぶ ----
function hitokoto(j, { HITOKOTO, nakami }) {
  const l = HITOKOTO.filter((x) => x.ka(j)), jun = Math.max(...l.map((x) => x.jun)), k = l.filter((x) => x.jun === jun), mada = k.filter((x) => !j.itta[x.n]), e = mada.length ? mada[Math.random() * mada.length | 0] : k.sort((a, b) => j.itta[a.n] - j.itta[b.n])[0];
  oboeru({ mae: j.ima, kai: j.kai, kyou: [j.hizuke, j.kyou], todo: j.todoita, itta: { ...j.itta, [e.n]: j.ima }, ...(j.sen && jun >= 94 && jun <= 98 ? { aisatsu: j.sen.id } : {}) }); return nakami(e.n);
}
/** 聞ける話題を、出す順に。今聞いた話の続き → まだ聞いていない話(その人だけの話、カインが聞いてくる話、ほかの話を1つずつ) → 聞いた話(古い順)。okutta(「ほかの話」で送った物)は、一巡するまで後ろ */
function wadai(j, tsugi, okutta, { WADAI, SAKI, nakami }) {
  const k = oboe().kiita ?? {}, l = WADAI.filter((w) => w.ka(j)), jun = (w) => (SAKI.includes(w.n) ? SAKI.indexOf(w.n) : 99 + kuji(j.hizuke + '/' + w.n)), mada = l.filter((w) => !k[w.n]), out = tsugi.map((n) => mada.find((w) => w.n === n)).filter(Boolean).slice(0, 1);
  const H = [1, 2, 3].map((h) => mada.filter((w) => w.hako === h && !out.includes(w)).sort((a, b) => jun(a) - jun(b))); for (let i = 0; H.some((h) => h.length); i++) { const h = H[i % 3].length ? H[i % 3] : H[2].length ? H[2] : H.find((h) => h.length); out.push(h.shift()); }
  out.push(...l.filter((w) => k[w.n]).sort((a, b) => k[a.n] - k[b.n])); const r = out.map((w) => ({ ...nakami(w.n), id: String(w.n), kiita: !!k[w.n] })); if (j.todoita) r.unshift({ id: 'inbox', na: '受け取り箱を開ける' });
  const a = r.filter((w) => !okutta.includes(w.id)); if (!a.length) okutta.length = 0; return [...a, ...r.filter((w) => !a.includes(w)).sort((p, q) => okutta.indexOf(p.id) - okutta.indexOf(q.id))];
}

// ---- 見せる ----
/** 先に取っておく。押した時に、絵と台詞と、記録を読む部品を待たない */
export const junbi = () => { const g = new Image(); g.src = E; return Promise.all([g.decode(), serifu(), import('../seki/senki.js')]).catch(() => {}); };
const ji = (t) => document.fonts.load(JI, t).catch(() => {}), matsu = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]), moji = (w) => [w.na, ...(w.s ?? []), ...(w.e ?? []).flat(2)].join('');
/** 話す画面を作る。todoita = 届いている物の数。inbox() は受け取り箱を開く、toji() はこの画面を閉じる。kagi(キーの知らせ) と owari() を返す */
export function kain({ todoita, inbox, toji }) {
  const e = document.createElement('div'); e.id = 'jin-ka'; e.tabIndex = -1; e.style.setProperty('--e', `url(${E})`); e.innerHTML = '<div class="e"></div><button type="button" class="mo">← 戻る</button><div class="se"></div><div class="fu" aria-live="polite"><b>カイン</b><p><span></span><i aria-hidden="true"></i></p></div>';
  const [mi, kage, fu, se] = ['p span', 'p i', '.fu', '.se'].map((q) => e.querySelector(q)), sugu = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let oku = null, B = [], owatta = false;
  /** 1つの文を出す。押すと残りが一度に出て、もう1度押すと次へ。saigo は、出し終わったらそのまま話題へ進む */
  const iu = (t, saigo) => new Promise((ok) => {
    const J = [...t]; let n = sugu ? J.length : 0, T = 0; fu.classList.remove('ma');
    const kaku = () => { mi.textContent = J.slice(0, n).join(''); kage.textContent = J.slice(n).join(''); }, sumu = () => { clearTimeout(T); oku = null; ok(); };
    const zenbu = () => { clearTimeout(T); n = J.length; kaku(); if (saigo) return sumu(); fu.classList.add('ma'); oku = sumu; };
    const susumu = () => { if (owatta) return sumu(); kaku(); if (n >= J.length) return zenbu(); const a = J[n - 1], b = J[n]; n++; T = setTimeout(susumu, /[。？！]/.test(a) && !/[。？！」』]/.test(b) ? 170 : a === '、' ? 80 : a === '…' ? 60 : 22); };
    oku = zenbu; susumu();
  });
  const hanasu = async (l) => { for (let i = 0; i < l.length && !owatta; i++) { await matsu(ji(l[i]), 400); if (!owatta) await iu(l[i], i === l.length - 1); } };
  const naraberu = (l) => { B = l; se.replaceChildren(...l); };
  /** ボタンを並べて、1つ選んでもらう。hoka が在れば「ほかの話」も置く */
  const erabu = (l, hoka) => new Promise((ok) => naraberu([...l, ...(hoka ? [{ id: 'hoka', na: 'ほかの話' }] : [])].map((w) => { const b = document.createElement('button'); b.type = 'button'; b.className = w.id === 'hoka' ? 'ho' : w.kiita ? 'ki' : ''; b.dataset.w = w.id; b.textContent = w.na; b.onclick = () => { naru(w.id === 'hoka' ? 'wa' : 'hiraku'); naraberu([]); ok(w); }; return b; })));
  /** 1つの話。聞かれて選ぶ物なら、選んだ答えまで */
  const katari = async (w) => { await hanasu(w.s); if (owatta || !w.e) return; const r = await erabu(w.e.map(([na, s], i) => ({ id: 'e' + i, na, s }))); await hanasu(r.s); };
  e.onclick = (v) => { if (v.target.closest('.mo')) toji(); else if (!v.target.closest('.se')) oku?.(); };
  (async () => {
    const [j, D] = await Promise.all([yousu(todoita), serifu()]), okutta = []; let tsugi = [], w = hitokoto(j, D);
    for (;;) {
      ji(moji(w)); await katari(w); if (owatta) return; if (j.kami) { Object.assign(j, await j.kami); j.kami = null; }
      do { const l = wadai(j, tsugi, okutta, D), k = l.slice(0, NARABU); ji('ほかの話' + k.map(moji).join('')).then(() => ji(l.slice(NARABU, 2 * NARABU).map(moji).join(''))); w = await erabu(k, l.length > NARABU); if (w.id === 'hoka') okutta.push(...k.map((x) => x.id)); } while (w.id === 'hoka' && !owatta); // 見えている話題の字を先に、次の3つの字はその後で取る
      if (owatta) return; if (w.id === 'inbox') return inbox();
      oboeru({ kiita: { ...oboe().kiita, [w.n]: Date.now() } }); tsugi = D.TSUGI[w.n] ?? [];
    }
  })().catch((x) => { console.warn('[カイン]', x); if (!owatta) toji(); });
  return { e, owari() { owatta = true; e.remove(); }, kagi(v) {
    if (/^(Enter| )$/.test(v.key) && oku && !B.includes(v.target)) { v.preventDefault(); return oku(); }
    const d = { ArrowDown: 1, ArrowUp: -1 }[v.key], i = B.indexOf(document.activeElement); if (d && B.length) { v.preventDefault(); B[i < 0 ? (d > 0 ? 0 : B.length - 1) : (i + d + B.length) % B.length].focus(); } else if (/^[1-4]$/.test(v.key)) B[v.key - 1]?.click();
  } };
}
