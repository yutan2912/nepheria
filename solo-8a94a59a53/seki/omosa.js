// 重い絵(動く海、技の専用の演出)を、この端末で使ってよいか。用意や描画に時間がかかりすぎた端末を覚えておき、次からは止まった背景と、前からの演出で遊べるようにする。
// 画面ごと固まると、時間切れの仕掛けも一緒に止まる。だから用意の間は「今ここをやっている」と書き続け、済んだら消す。次に開いた時に残っていたら、前はそこで固まって閉じられたという事
const KAGI = 'nepheria.solo.omosa', JI = 3600e3, now = () => performance.now();
/** 用意のしかたの番号。軽く作り直したら1つ上げる。前の作り方の時に付いた「重い」の印は、もう当てにならないので、1度だけ測り直す。waza 2: シェーダーを裏で組む形(2027-01-03) */
const TSUKURI = { umi: 1, waza: 2 }, onaji = (na, x) => (x?.tsukuri ?? 1) === (TSUKURI[na] ?? 1);
const yomu = () => { try { const o = JSON.parse(localStorage.getItem(KAGI) ?? '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
const kaku = (o) => { try { localStorage.setItem(KAGI, JSON.stringify(o)); } catch { /* 覚えられなければ、次もまた測るだけ */ } };

/** この端末では重い、と覚える。na は 'umi'(動く海)か 'waza'(専用の演出)。1度目は、たまたま混んでいただけかもしれないので12時間だけ。もう1度重かったら30日 */
export function omoi(na, wake) { const o = yomu(), x = o.omoi?.[na], kai = (onaji(na, x) ? x?.kai ?? 0 : 0) + 1; o.omoi = { ...o.omoi, [na]: { wake: String(wake).slice(0, 120), t: Date.now(), kai, tsukuri: TSUKURI[na] ?? 1 } }; delete o.ima; kaku(o); console.warn('[抽出戦闘] この端末では重いので使わない:', na, wake); }
/** 重くなかった。数えていた分を忘れる */
export const karui = (na) => { const o = yomu(); if (!o.omoi?.[na]) return; delete o.omoi[na]; kaku(o); };

// 前に開いた時の書き残し。固まったまま閉じられた物は、重い物として覚える。書かれたばかりの物は、別のタブが今まさに用意している所なので見ない
{ const { ima } = yomu(); if (ima && ['umi', 'waza'].includes(ima.na) && Date.now() - ima.t > 6000) omoi(ima.na, `前に「${ima.nani}」の途中で固まって閉じられた`); }

/** 絵を描く部品(GPU)の名。1度だけ調べる */
let gpuMemo; const gpuNa = () => (gpuMemo ??= (() => { try { const g = document.createElement('canvas').getContext('webgl'); if (!g) return 'なし'; const x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } })());
/** GPUを使わず、計算だけで描いているか(ブラウザの設定で切れている時など)。重い絵は必ず遅いので、試さずに止める */
const keisan = () => /^なし$|SwiftShader|Basic Render|llvmpipe|Software/i.test(gpuNa());

/** 重いと覚えているなら、その訳。使ってよければ空。演出の細かさを自分で「標準」や「高い」に決めた人には、重くても出す */
export const omoiWake = (na, fx) => { if (['standard', 'high'].includes(fx?.setting?.())) return ''; if (keisan()) return 'GPUを使わずに描いている'; const x = yomu().omoi?.[na]; return x && onaji(na, x) && Date.now() - x.t < (x.kai > 1 ? 720 : 12) * JI ? x.wake : ''; };

const yatteiru = new Set(); let tick = 0, tokei = 0, n = 0;
const kaki = (kesu = false) => { const o = yomu(), x = kesu || document.hidden ? null : [...yatteiru].at(-1); if (x) o.ima = { ...x, t: Date.now() }; else if (o.ima) delete o.ima; else return; kaku(o); };
/** 重い用意を始める。返す関数は、済んだ時に呼ぶ */
export function hajime(na, nani) {
  const x = { na, nani }; yatteiru.add(x); tick = now(); kaki(); tokei ||= setInterval(() => { tick = now(); if (++n % 8 === 0) kaki(); }, 250);
  return () => { if (!yatteiru.delete(x)) return; if (!yatteiru.size) { clearInterval(tokei); tokei = 0; } kaki(); };
}
// ふつうに閉じたり読み込み直したり、ほかのタブへ移ったりした時は、固まったのではないので消す。直前まで3秒より長く画面が止まっていた時だけ残す
globalThis.addEventListener?.('pagehide', () => { if (yatteiru.size && now() - tick < 3000) kaki(true); });
globalThis.document?.addEventListener('visibilitychange', () => { if (yatteiru.size && now() - tick < 3000) kaki(); });

/** 頼んだ絵を、画面を描く部品が描き終わるまでの時間(ms)。測れない時は -1。待つ間、画面は止まらない */
export const egakiowari = (g, kagiri = 20000) => new Promise((ok) => {
  if (!g?.fenceSync || g.isContextLost()) return ok(-1); const t0 = now(), f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush();
  const mi = () => { if (g.isContextLost()) return ok(-1); if (g.getSyncParameter(f, g.SYNC_STATUS) === g.SIGNALED || now() - t0 > kagiri) { g.deleteSync(f); return ok(now() - t0); } setTimeout(mi, 8); }; setTimeout(mi, 4);
});

/** 記録に付ける、端末の様子。固まる訳を後から調べるため。名前や場所など、人が分かる物は入れない */
export const kikai = (S) => {
  const u = navigator.userAgent, br = (/(Firefox|Edg|OPR|Chrome|Version)\/(\d+)/.exec(u.replace(/Chrome\/(\d+).*(Edg|OPR)\/(\d+)/, '$2/$3')) ?? []).slice(1).join(' ').replace('Version', 'Safari').replace('Edg ', 'Edge ').replace('OPR', 'Opera'), os = /Windows|Mac OS X|Linux|Android|iPhone|iPad/.exec(u)?.[0] ?? '';
  const m = globalThis.__nepUmi, e = globalThis.__nepEnshutsu, o = yomu().omoi;
  return { br, os, kaku: navigator.hardwareConcurrency ?? 0, gamen: [innerWidth, innerHeight, +(devicePixelRatio || 1).toFixed(2)], gpu: String(e?.gpu || gpuNa()).slice(0, 120), hiraita: S?.hiraita ? Math.round(S.hiraita) : null, tomatta: S?.tomatta ?? null,
    umi: m ? { yoi: m.yoiMs ?? null, hatsu: m.hatsuMs ?? null, mitsumori: m.mitsumori ?? null, shinda: !!m.shinda } : null, waza: e ? { tsukau: !!e.tsukau, wake: e.wake ?? '', kazu: Object.values(e.jo).filter((x) => x.dekita).length, saichou: e.saichou ?? null } : null, ...(o ? { omoi: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.wake])) } : {}) };
};

/** 画面が止まった間のうち、いちばん長い物(ms)を数え続ける。始めの1分半だけ */
export function tomattaKazoeru(S) {
  S.tomatta = 0; let m = now(); const t0 = m, id = setInterval(() => { const n = now(); if (!document.hidden && n - m - 250 > S.tomatta) S.tomatta = Math.round(n - m - 250); m = n; if (n - t0 > 90000) clearInterval(id); }, 250);
}
