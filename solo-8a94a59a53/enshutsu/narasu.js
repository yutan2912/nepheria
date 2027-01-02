// 表の頁(見る人の画面)の受け口。ura.js が書き足した知らせを受けて、専用の演出を出す。
//  ・出せる時は、その技の汎用の演出と音を止め、ダメージの数字と、残りの演出を、着弾まで待たせる
//  ・出せない時(WebGLが無い、CPUで描いている、演出を切っている、まだ用意ができていない、その技だけ壊れた)は、何もしない。今までの演出がそのまま出る
// 戦闘を止めない事が第一。どこで失敗しても、駒を戻し、待たせていた数字と演出を出す
import { load } from '../seki/mitsukeru.js';
import { HYOU, atehameru } from './hyou.js';
import * as ban from './ban.js';
import mokuroku from './waza/mokuroku.js';
import { WAZA } from './waza-basho.js';
import { nokoru, SHU } from './nokoru.js';
import { omoi, karui, omoiWake, hajime as yoiHajime, egakiowari } from '../seki/omosa.js';
const now = () => performance.now(), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), hima = () => new Promise((r) => (globalThis.requestIdleCallback ? requestIdleCallback(r, { timeout: 1500 }) : setTimeout(r, 60)));
const MA = .8, HAYASA = 1.4, KIE = .22, KAGI = 'nep-enshutsu', kowai = (na, e) => console.warn('[抽出戦闘] 専用の演出 ' + na, e);

export async function enshutsu({ combat, S, foe }) {
  const jo = {}, me = globalThis.__nepEnshutsu = { jo, kaita: 0, log: [], k: 1, tsukau: true }, fx = combat.fx; let butai = null, masu = null, ac = null, ima = null; const retsu = [];
  await ban.tsukamaeru();
  const kioku = (o) => { me.log.push(o); if (me.log.length > 400) me.log.shift(); };

  // ---- 用意(戦闘が始まってから、すき間の時間に1つずつ) ----
  const kumi = new Map();
  /** 技のファイルと、使う部品と、音を読む */
  async function yomu(na) {
    if (kumi.has(na)) return kumi.get(na); const m = mokuroku[na]; if (!m) throw new Error('技が無い'); const at = (f) => new URL(WAZA + f, import.meta.url).href, l = [['技', m.f + '.js'], ['色', 'b-iro.js'], ...Object.entries(m.b)];
    const o = Object.fromEntries(await Promise.all(l.map(async ([n, f]) => [n, (await import(at(f))).default]))); kumi.set(na, o); return o;
  }
  const oto = new Map();
  async function otoYomu(na) { if (oto.has(na)) return; oto.set(na, null); try { ac ??= new AudioContext(); const r = await fetch(new URL(WAZA + mokuroku[na].f + '.mp3', import.meta.url)); oto.set(na, await ac.decodeAudioData(await r.arrayBuffer())); if (mokuroku[na].oto) await Promise.all(mokuroku[na].oto.map(async (f, i) => oto.set(na + i, await ac.decodeAudioData(await (await fetch(new URL(WAZA + f, import.meta.url))).arrayBuffer())))); } catch (e) { kowai(na + ' の音', e); } }
  async function hajimeru() {
    if (butai) return; const [{ Butai }, m] = await Promise.all([import('./butai.js'), import('./masu.js')]); masu = m; const b = new Butai(); me.gpu = b.R.name;
    if (b.osoi) { me.tsukau = false; me.wake = '画面をCPUで描いている'; throw new Error(me.wake); }
    // 用意を裏で進められないブラウザ(Firefox)では使わない。技を1つ用意するたびに画面ごと固まり、遅いPCでは何分も何も押せなくなる(12/28 雨宮のPCで起きた)
    if (!b.R.para) { me.tsukau = false; me.wake = '用意の間、画面が固まるブラウザ'; b.R.g.getExtension('WEBGL_lose_context')?.loseContext(); throw new Error(me.wake); }
    b.onshinda = () => { me.tsukau = false; me.wake = '描く道具が落ちた'; zenbuYameru('落ちた'); }; const t = document.getElementById('app-table-layer'); b.canvas.style.zIndex = '0'; t ? t.after(b.canvas) : document.body.append(b.canvas); butai = b; me.butai = b;
  }
  /** シェーダーが組み上がるのを、止まらずに待つ */
  /** MW は、盤の見えている幅。右に開いた記録の欄の下は数えない(画面いっぱいの枠を、見えている所に合わせるため) */
  const utsushi = (na, m, A) => { const Z = A.basho ? masu.okibaUtsushi(m, kumi.get(na).置き場, A.basho) : masu.utsushi({ ...m, ...A.u }); Z.MW = Z.W * (1 - (parseFloat(document.documentElement.style.getPropertyValue('--nepheria-chat-inset')) || 0) / m.w); return Z; };
  const matsu = async (B, ms = 15000) => { const R = butai.R, l = B.mats.map((m) => R.program(m)), t = now(); while (!l.every((p) => R.done(p))) { if (now() - t > ms) throw new Error('用意が長い'); await sleep(30); } };
  /** 1つの技の用意。見えない所で1枚描いてみて、だめなら、その技だけ汎用のまま */
  async function junbi(na) {
    tsunagu();
    if (jo[na]) return jo[na].p; const j = jo[na] = { dekita: false, kai: 0 }; let sumu = null;
    return (j.p = (async () => {
      try {
        await hajimeru(); const [k] = await Promise.all([yomu(na), otoYomu(na)]); await hima(); while (ima || retsu.length || !ban.aru()) await sleep(200);
        if (!me.tsukau) return; sumu = yoiHajime('waza', '技の演出の用意 ' + na);
        const t0 = now(), m = ban.muki(); if (!m) throw new Error('盤が見えない'); const A = atehameru(na, { by: 'a', to: ['c', 'd'], mizu: [[9, 8]] }, (id) => ({ a: [6.5, 9.5], c: [10.5, 8.5], d: [11.5, 11.5] })[id] ?? null), B = butai.kumitate({ kumi: k, S: utsushi(na, m, A), sprites: {}, k: .25 }), yameru = () => { B.suteru(); j.p = null; delete jo[na]; setTimeout(() => junbi(na), 3000); };
        const t1 = now(), kaku = []; await matsu(B); const t2 = now(); let gpu = 0;
        // 途中から出る物も、先に1度ずつ描いておく(初めて描く時に、画面が止まるため)。本番が始まったら、そちらに譲って後でやり直す
        for (const t of [.2, B.HIT - .12, B.HIT + .02, B.HIT + .35, B.HIT + .9, B.sec - .35]) { if (ima) return yameru(); const a = now(); try { B.draw(Math.max(.05, t)); } catch (e) { B.owaru(); throw e; } kaku.push(Math.round(now() - a)); gpu = Math.max(gpu, await egakiowari(butai.R.g)); if (t1 - t0 + kaku.reduce((a, b) => a + b, 0) > 2500 || gpu > 3000) break; if (kaku.at(-1) > 5) await sleep(30); }
        // 画面を止めた時間と、描き終わるまでの時間。どちらかが長すぎるPCでは、残りの技の用意もやめて、次からも使わない
        const tomaru = Math.round(t1 - t0 + kaku.reduce((a, b) => a + b, 0)); me.saichou = [Math.max(me.saichou?.[0] ?? 0, tomaru), Math.max(me.saichou?.[1] ?? 0, Math.round(gpu))];
        if (tomaru > 2500 || gpu > 3000) { B.owaru(); return omosugi(`${na} の用意に、止まった時間${tomaru}ms、描く時間${Math.round(gpu)}ms`); }
        if (ima) return yameru(); B.owaru(); kioku({ na, junbi: [t1 - t0, t2 - t1, ...kaku].map(Math.round) });
        j.dekita = true; j.karui = t1 - t0 + Math.max(...kaku) < 30;
      } catch (e) { j.dame = String(e?.stack ?? e).slice(0, 600); kowai(na, e); if (/用意が長い/.test(j.dame)) omosugi(na + ' の用意が15秒で終わらない'); } finally { sumu?.(); }
    })());
  }
  const omosugi = (wake) => { omoi('waza', wake); me.tsukau = false; me.wake = 'このPCには重い(用意)'; zenbuYameru('重い'); };
  /** この戦闘で使われそうな技を、順に用意する */
  async function junbiZenbu() {
    if (me.hajimeta) return; me.hajimeta = true; const mae = omoiWake('waza', fx); if (mae) { me.tsukau = false; me.wake = '前に重かった: ' + mae; return; }
    try { await hima(); await hajimeru(); } catch (e) { me.tsukau = false; me.wake ??= String(e); return kowai('の用意', e); }
    // 持つ人が居る絵だけを用意する。自分のPCの呪文、敵の技、ほかの人の呪文の順。ジューリスも持つ呪文(嵐芯など)の探索者用の絵は、ジューリスの分を数えない
    let hon = []; try { const v = combat.viewPayload?.() ?? {}; hon = Object.entries(v.spellbooks ?? {}).map(([id, l]) => ({ na: new Set((l ?? []).map((s) => String(s.name ?? ''))), teki: v.sides?.[id] === 'foe', mine: !!combat.controlledActor?.(id) })); } catch { /* 読めなければ、敵の技だけ */ }
    // 頭脳が動かす味方(カインなど)の呪文は、使うまで表の頁に出ない。部屋を立てた人の頁なら、裏の頁から分かる。招かれた人の頁では、初めて使った時だけ汎用になる
    try { const s = document.getElementById('nepheria-solo-back')?.contentWindow?.__nepSoloKp?.combat?.freshState?.(); for (const a of Object.values(s?.actors ?? {})) if (a.side !== 'foe') hon.push({ na: new Set((a.spells ?? []).map((i) => String(s.spells?.[i]?.name ?? ''))), teki: false, mine: false }); } catch { /* 分からなければ、使った時に用意する */ }
    const jun = (na) => { const t = HYOU[na], m = t.jumon ?? na; if (t.machi) return 9; if (!t.pc) return foe === 'juris' || !hon.length || hon.some((h) => h.na.has(na)) ? 1 : 9; const l = hon.filter((h) => h.na.has(m) && !(h.teki && HYOU[m]?.juris)); return l.some((h) => h.mine) ? 0 : l.length ? 2 : 9; };
    const narabi = Object.keys(HYOU).filter((n) => jun(n) < 9).sort((a, b) => jun(a) - jun(b)), sakini = (i) => { for (const n of narabi.slice(i + 1, i + 4)) { yomu(n).catch(() => {}); otoYomu(n); } };   // 読めない時は、その技の番で改めて読んで、訳を書き留める
    for (const [i, na] of narabi.entries()) if (me.tsukau) { sakini(i); await junbi(na); if (SHU[na]) nokori.yobu(SHU[na]); await sleep(jo[na]?.karui ? 16 : 120); }
    me.zenbu = true; if (me.tsukau) karui('waza');
  }
  me.junbi = junbi;
  /** そのマスの残る絵(石柱、水源、待宵)を、技の方で描くか。待っている技の分も数える */
  const kakusu = (x, y) => [ima, ...retsu].some((n) => n && !n.modotta && [...(n.x.nerai ?? []), ...(n.x.dai ? [n.x.dai] : [])].some((c) => c[0] === x && c[1] === y));
  const nokori = me.nokori = nokoru({ combat, kakusu, yoi: () => me.tsukau && ['standard', 'high'].includes(fx.setting?.() === 'auto' ? 'standard' : fx.quality()) });

  // ---- 出す ----
  /** 今、専用の演出を出せるか。出せない時は、その訳を返す。本体の「演出の細かさ」は、おまかせの時は見ない(重さは、ここで別に測っている)。自分で下げた人には出さない */
  const naze = (x) => {
    const na = x.waza, t = HYOU[na], j = jo[na]; if (!me.tsukau) return me.wake ?? '使わない'; if (me.hayai) return '早送り'; if (document.hidden) return '画面が裏'; if (S.stage === 'result') return '決着の後'; if (!['standard', 'high'].includes(fx.setting?.() === 'auto' ? 'standard' : fx.quality())) return '演出を下げている';
    if (!t) return '表に無い'; if (t.machi && !me.tameshi) return t.machi; if (t.juris && !x.juris) return 'ジューリスの持ち物'; if (!ban.aru()) return '盤が無い'; if (!j) { junbi(na); return '用意がまだ'; } return j.dame ? '壊れた' : !j.dekita ? '用意がまだ' : retsu.length >= 3 ? '混んでいる' : '';
  }, dekiru = (x) => { const n = naze(x); if (n) kioku({ na: x.waza, dasanai: n }); return !n; };
  const koko = (x) => (id) => { const p = x.moto?.[id] ?? x.doko?.[id]; return p ? [p[0] + .5, p[1] + .5] : id ? ban.doko(id) : null; };
  const modosuKoma = (l) => { for (const id of l) try { fx.pieceHide.release(id, KAGI); } catch { /* 時間が来れば、本体が戻す */ } ban.egakinaosu(); };
  function owaru(naze) { const n = ima; if (!n) return; ima = null; clearTimeout(n.hoken); cancelAnimationFrame(n.raf); butai.kakusu(); ban.yurasu(0, 0); modosuKoma(n.koma); try { n.otoTomeru?.(naze === 'おわり' ? .02 : .25); } catch { /* 音は勝手に終わる */ } n.chakudan(); try { n.B?.owaru(); } catch (e) { kowai(n.x.waza, e); } if (naze !== 'おわり') kioku({ na: n.x.waza, tomatta: naze }); n.owatta(); susumeru(); }
  /** 今の技も、待っている技もやめて、待たせていた物を全部出す */
  function zenbuYameru(naze) { const l = retsu.splice(0); owaru(naze); for (const n of l) { n.chakudan(); n.owatta(); } }
  function susumeru() {
    if (ima && retsu.length && ima.hit && now() > ima.hit + (HYOU[ima.x.waza].ma ?? MA) * 1000 && !ima.kieru) ima.kieru = now();   // 次の技が待っていたら、今の技を手早く消す
    if (ima || !retsu.length) return; const n = retsu.shift(); hajime(n).catch((e) => { jo[n.x.waza].dame = String(e?.stack ?? e).slice(0, 600); kowai(n.x.waza, e); if (ima === n) owaru('だめ'); else { n.chakudan(); n.owatta(); susumeru(); } });
  }
  async function hajime(n) {
    ima = n; const { x } = n, na = x.waza, j = jo[na], t0 = now(), m = ban.muki(), A = m && atehameru(na, x, koko(x)); if (!A) throw new Error('場所が分からない');
    const hoken = () => { n.hoken = setTimeout(() => (me.tomeru === undefined ? owaru('時間切れ') : hoken()), 9000); }; hoken();
    const Z = utsushi(na, m, A), sprites = {}, koma = Object.values(A.koma).filter(Boolean); for (const k of 'ABCDEF') if (A.koma[k]) sprites[k] = ban.utsusu(A.koma[k], Z);
    const B = n.B = butai.kumitate({ kumi: kumi.get(na), S: Z, sprites, k: (j.mieta = me.k) * (HYOU[na].k ?? 1), sei: HYOU[na] }); await matsu(B, 700); if (ima !== n) return;
    const hit = HYOU[na].HIT ?? B.HIT, haya = j.kai++ > 0 && !me.sonomama ? HAYASA : 1, nama = (s) => (s < hit / haya ? s * haya : hit + s - hit / haya); let t1 = 0, mae = 0, kazu = 0, osoi = 0, atta = false, ana = [0, 0], egaku = 0; n.nagasa = (B.sec - hit + hit / haya) * 1000;
    n.otoTomeru = narasu(na, hit - hit / haya, B.solo ? HYOU[na].otoSolo : HYOU[na].otoMade, HYOU[na].dan ? danNo(x) : ''); butai.dasu(Z);
    const e = () => {
      if (ima !== n) return; if (S.stage === 'result') return zenbuYameru('決着'); try {
        const t = now(); if (!t1) { t1 = t; n.hit = t1 + hit / haya * 1000; for (const id of koma) fx.pieceHide.hold(id, 'hide', me.tomeru === undefined ? n.nagasa + 400 : 90000, KAGI); n.koma = koma; n.hajimatta = t; }
        const s = me.tomeru ?? (t - t1) / 1000, r = me.tomeru ?? nama(s), kie = n.kieru ? 1 - (t - n.kieru) / 1000 / KIE : Math.min(1, (B.sec - r) / KIE);
        if ((r >= B.sec || kie <= 0) && me.tomeru === undefined) { kioku({ na, hayasa: haya, junbi: Math.round(t1 - t0), koma: kazu, fps: Math.round(kazu / Math.max(.001, (t - t1) / 1000)), k: +(j.mieta ?? me.k).toFixed(2), ana, egaku: Math.round(egaku) }); hakaru(j, kazu, osoi, (t - t1) / Math.max(1, kazu));
          return owaru('おわり'); }
        if (kie < 1 && !n.modotta && me.tomeru === undefined) { n.modotta = true; modosuKoma(koma); }   // 薄れていく間は、下に本物の駒を出しておく(駒が一度消えて見えないように)
        const y = B.draw(r, { fade: Math.max(0, kie) }); ban.yurasu(y.yure[0], y.yure[1]); me.kaita++; kazu++; if (mae && t - mae > 24) osoi++; if (mae && t - mae > ana[0]) ana = [Math.round(t - mae), +r.toFixed(2)]; mae = t; egaku = Math.max(egaku, now() - t); me.ima = { na, r, t: y.t };
        // 盤が回されたら、描いた絵ごと、今の盤の向きに合わせる
        if (kazu % 2 === 0) { const q = ban.muki(); if (q && q.gamen.some((v, i) => Math.abs(v - m.gamen[i]) > (i > 5 ? 1e-6 : .02))) butai.canvas.style.transform = toCss(masu.kakeawase(q.gamen, m.gamen)); else if (butai.canvas.style.transform) butai.canvas.style.transform = butai.canvas.style.boxShadow = ''; }
        if (butai.canvas.style.transform) butai.canvas.style.boxShadow = `0 0 0 2500px rgba(0,0,0,${y.kurai.toFixed(3)})`;   // 盤が動くと絵の端が見えるので、暗くしている分を、絵の外にも続ける
        if (!atta && r >= hit) { atta = true; n.chakudan(); setTimeout(() => { if (ima === n) for (const k of 'ABCDEF') if (sprites[k] && x.hit?.includes(A.koma[k])) try { const c = ban.utsusu(A.koma[k], Z); if (c) B.sprite[k].kaeru(c.canvas); } catch { /* 前の絵のまま */ } }, 260); }
        for (const d of HYOU[na].den ?? []) if (r >= d[0] && !n.den?.has(d)) { (n.den ??= new Set()).add(d); denki(x, A.koma[d[1]]); }
        if (retsu.length) susumeru(); n.raf = requestAnimationFrame(e);
      } catch (er) { jo[na].dame = String(er?.stack ?? er).slice(0, 600); kowai(na, er); owaru('だめ'); }
    }; n.raf = requestAnimationFrame(e);
  }
  /**
   * 重いPCの手当て。1度目に遅ければ、次から全部の技を粗く描く(画素を0.6倍、もう1度遅ければ0.36倍)。粗くした後でも1コマに33msを超える技は、汎用の演出に戻す。3つの技がそうなったら、専用の演出をやめる
   * あまりに遅い時(1コマ80msを超える)は、粗くする所を飛ばして、すぐ戻す
   */
  function hakaru(j, kazu, osoi, heikin) {
    if (kazu < 8) return;
    if (!(osoi / kazu > .35 || heikin > 33)) { if (me.k < 1 && !me.modoshita && heikin < 22) { me.modoshita = true; me.k = 1; } return; }   // 一度だけ重かった(頭脳が考えている間など)時は、元の細かさに1度だけ戻す
    if (heikin > 80 || (heikin > 33 && (j.mieta ?? 1) < 1)) { j.dame = '重い'; if ((me.omoi = (me.omoi ?? 0) + 1) > 2) { me.tsukau = false; me.wake = 'このPCには重い'; omoi('waza', '本番で3回続けて重かった'); } return; }
    me.k = Math.max(.36, me.k * .6);
  }
  /** その人の足元が潮溜まりなら、水に電流を走らせる(水でなければ、何も起きない) */
  const denki = (x, id) => { try { const s = x.saki?.[id], p = s ? [s[0] + .5, s[1] + .5] : koko(x)(id); if (p) globalThis.__nepUmi?.mizu?.den?.(p[0], p[1]); } catch { /* 水が走らないだけ */ } };
  /** 走る技(リクリース)の通り道のマスか。走った跡に湧く水を、着くまで待たせるため */
  const michi = (x, c) => { const a = x.moto?.[x.by], b = x.saki?.[x.by]; if (!a || !b) return false; const [p, q] = [b[0] - a[0], b[1] - a[1]], k = Math.min(1, Math.max(0, ((c[0] - a[0]) * p + (c[1] - a[1]) * q) / (p * p + q * q || 1))); return Math.hypot(a[0] + p * k - c[0], a[1] + q * k - c[1]) < 1.5; };
  /** 盤の潮溜まりを、技の中で水が湧く時(表の mizuT。無ければ着弾)まで待たせ、水の冠は技の絵に任せる。水が知らせより少し早く届く事があるので、心当たりの無い水も0.15秒だけ待たせ、知らせが来たら待たせ直す */
  const waza = (n, c) => n.x.mizu?.some(([u, v]) => c[0] === u && c[1] === v) || (n.x.kata === 'ugoki' && michi(n.x, c));
  const made = (n) => { const t = HYOU[n.x.waza], hit = t.HIT ?? n.B?.HIT ?? 1, ato = n.sunda ? 0 : n.hit ? n.hit - now() : hit / (jo[n.x.waza]?.kai > 0 && !me.sonomama ? HAYASA : 1) * 1000 + 20; return Math.max(0, ato + ((t.mizuT ?? hit + .06) - hit) * 1000); };
  const okure = (ko) => { const n = [ima, ...retsu].find((n) => n && !n.modotta && ko.some((c) => waza(n, c))); return n ? { ms: made(n), kanmuri: false } : { ms: 150 }; };
  const tsunagu = (n) => { try { const m = globalThis.__nepUmi?.mizu; if (!m) return; m.okure ??= okure; if (n) m.nobasu?.((c) => waza(n, c), made(n)); } catch { /* 水が先に湧くだけ */ } };
  const toCss = (M) => `matrix3d(${[M[0], M[3], 0, M[6], M[1], M[4], 0, M[7], 0, 0, 1, 0, M[2], M[5], 0, M[8]].map((v) => +v.toPrecision(9)).join()})`;
  function onryou() { const r = (k, d) => { try { const v = localStorage.getItem('nepheria.volume.' + k), n = v === null ? d : Number(v); return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : d; } catch { return d; } }; return r('master', 1) * r('se', .7) * .7; }
  const danNo = (x) => { const a = koko(x)(x.by), d = Math.max(0, ...x.to.map((id) => { const p = koko(x)(id); return p && a ? Math.hypot(p[0] - a[0], p[1] - a[1]) : 0; })); return Math.min(9, Math.max(0, Math.round(d) - 5)); };
  function narasu(na, kara, made, dan = '') {
    const b = oto.get(na + dan) ?? oto.get(na), v = onryou() * (HYOU[na].oto ?? 1); if (!b || !(v > 0) || !ac) return null; if (ac.state === 'suspended') { ac.resume().catch(() => {}); if (!navigator.userActivation?.hasBeenActive) return null; }
    const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + .01; s.buffer = b; s.connect(g).connect(ac.destination); g.gain.setValueAtTime(kara > 0 ? 0 : v, t); if (kara > 0) g.gain.linearRampToValueAtTime(v, t + .03); s.start(t, kara); if (made > kara) { const u = t + made - kara; g.gain.setValueAtTime(v, Math.max(t + .03, u - .12)); g.gain.linearRampToValueAtTime(0, u); } me.oto = { na, v, kara, dan };
    return (d) => { const u = ac.currentTime; g.gain.cancelScheduledValues(u); g.gain.setValueAtTime(g.gain.value, u); g.gain.linearRampToValueAtTime(0, u + d); s.stop(u + d + .02); };
  }

  // ---- 本体の演出の入口を包む ----
  const mise = fx.playAndWait, gai = fx.playExt; let uketa = null;
  /** その技の汎用の演出(呪文の見た目と、それで当たった分)を取り除く */
  function nuku(ev, xs) {
    const l = [...ev]; for (const x of xs) {
      if (x.kata === 'kasane') continue; const moto = HYOU[x.waza]?.jumon ?? x.waza;   // 通常攻撃に重ねる絵(嵐芯_命中)は、何も外さない
      const i = l.findIndex((e) => (e.kind === 'cast' && e.casterId === x.by && String(e.name ?? '').replace(/[《》〈〉]/g, '') === moto) || (x.kata === 'waza' && e.kind === 'attack' && e.fromId === x.by && x.to.includes(e.toId))); if (i >= 0) l.splice(i, 1);
      for (const [id, n] of Object.entries(x.kazu ?? {})) for (let k = 0; k < n; k++) { const h = l.findIndex((e) => (e.kind === 'hit' || e.kind === 'attack') && e.toId === id); if (h >= 0) l.splice(h, 1); }
    } return l;
  }
  function dasu(x) { let chaku, owa; const n = { x, koma: [], hajime: now(), chaku: new Promise((r) => { chaku = r; }), owari: new Promise((r) => { owa = r; }), owatta: () => owa(), chakudan: () => { if (n.sunda) return; n.sunda = true; n.hit = n.hit && n.hit < now() ? n.hit : now(); chaku(); suuji(); } }; retsu.push(n); tsunagu(n); return n; }
  fx.playAndWait = function (ev, ...r) {
    const kore = { x: null }; uketa = kore; tsunagu(); return Promise.resolve().then(async () => {
      if (uketa === kore) uketa = null; let xs = []; try { xs = (kore.x ?? []).filter(dekiru); } catch (e) { kowai('の受け口', e); } if (!xs.length) return mise.call(this, ev, ...r);
      const saki = ev.filter((e) => e.kind === 'judge' || e.kind === 'declare' || e.kind === 'speech'), ato = nuku(ev, xs).filter((e) => !saki.includes(e)), ns = xs.map(dasu); susumeru(); kioku({ nokori: ato.map((e) => e.kind + (e.name ? ':' + e.name : '')).slice(0, 12), waza: xs.map((x) => x.waza) });
      const a = saki.length ? mise.call(this, saki, ...r) : null; await Promise.race([ns.at(-1).chaku, sleep(12000)]); await Promise.all([a, ato.length ? mise.call(this, ato, ...r) : null]);
    });
  };
  fx.playExt = function (l) { const mine = [], hoka = []; for (const x of l ?? []) (x?.lib === 'nepheria-juris' ? mine : hoka).push(x); if (mine.length && uketa) uketa.x = mine; if (hoka.length) return gai.call(this, hoka); };

  // ---- 数字 ----  数字が先に届く事があるので、少しだけ待って、演出が始まるなら着弾まで待たせる
  const tamari = []; const kakaru = (id) => { const hit = (n) => !n.sunda && (n.x.to.includes(id) || n.x.by === id); return (ima && hit(ima)) || retsu.some(hit); };
  const suuji = () => { for (const f of tamari.splice(0)) if (kakaru(f.id)) tamari.push(f); else { kioku({ suuji: f.id.slice(0, 4), matta: Math.round(now() - f.t0) }); f(); } };
  const naosu = (C) => { if (C.prototype.__nepE) return; C.prototype.__nepE = true; const add = C.prototype.add; C.prototype.add = function (id, l) {
    const ok = () => { try { add.call(this, id, l); } catch (e) { kowai('の数字', e); } }; if (!me.tsukau || document.hidden) return ok(); const pid = komaId(id), f = Object.assign(ok, { id: pid, t0: now() });
    if (kakaru(pid)) { tamari.push(f); return; } setTimeout(() => (kakaru(pid) ? tamari.push(f) : ok()), 60);
  }; };
  const komaId = (id) => id;
  const C = globalThis.__nepCls?.get('pieceFloats'), on = globalThis.__nepClsOn; if (C) naosu(C); else globalThis.__nepClsOn = (na, K) => { on?.(na, K); if (na === 'pieceFloats') naosu(K); };

  // ---- 次の手までの間 ----
  const iso = () => { const n = ima; return retsu.length > 0 || (!!n && !(n.hit && n.sunda && now() > n.hit + (HYOU[n.x.waza].ma ?? MA) * 1000)); }, busy = S.busy; me.iso = iso; S.busy = () => (!document.hidden && iso()) || busy();
  document.addEventListener('visibilitychange', () => { if (document.hidden) zenbuYameru('裏に回った'); }); addEventListener('pagehide', () => zenbuYameru('閉じた'));
  me.dasu = (x) => { const n = dasu(x); susumeru(); return n; }; me.owaru = owaru; me.dekiru = dekiru; me.ban = ban; me.retsu = () => retsu.length; me.ima_ = () => ima;
  junbiZenbu(); void load; return me;
}
