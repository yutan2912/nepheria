// 頭脳のワーカー。1人が1つの種で読み、途中の結果を少しずつ返す。止める知らせを受け取れるよう、短く区切って読む。
import { installFastClone } from './engine.js';
import { Yomite } from './yomite.js';
import { yonda } from './genri.js';

const SLICE = 45, REPORT = 90, AMARI = 150; // AMARI: 約束の時間を過ぎても、読みかけの1本を続けてよい長さ(親が待つ GRACE より短く)
globalThis.window ??= globalThis; // 規則エンジンの束が window を見る
let yomi = null, now = 0;
const say = (m) => postMessage(m);
// setTimeout は重ねると毎回4ms以上待たされるので、窓口を通して譲る
const ch = new MessageChannel(); let wake = null; ch.port1.onmessage = () => { const f = wake; wake = null; f?.(); };
const yield_ = () => new Promise((r) => { wake = r; ch.port2.postMessage(0); });

async function init({ rulesUrl, fastUrl, seed, search }) {
  const quick = fastUrl ? await import(fastUrl).then((m) => m.rulesModules ?? null).catch(() => null) : null;
  const rules = quick ?? (await import(rulesUrl)).rulesModules;
  const mask = await import('./mask.js').then((m) => (m.Kioku && m.fuseru ? m : null)).catch(() => null);
  await Promise.race([yonda, new Promise((r) => setTimeout(r, 4000))]); // 行動原理の決まり。読めなくても始める
  installFastClone();
  yomi = new Yomite(rules, { seed, search, mask });
  say({ t: 'ready', mask: !!mask, fast: !!quick });
}
async function think(j) {
  // made: 親が待つ終わりの時刻。前の問題で遅れて始めた時は、その分だけ短く読む
  const t0 = performance.now(), okure = j.made ? j.ms - (j.made - performance.timeOrigin - t0) : 0, owari = okure > 20 && okure < 4000 ? Math.max(60, j.ms - okure) : j.ms, left = () => owari - (performance.now() - t0); now = j.id;
  const report = (done, tochuu) => say({ t: 'part', id: j.id, done, ...(tochuu ? { tochuu: true } : {}), ...(j.ponder ? {} : { edges: yomi.edgesG(), sg: yomi.sg ?? 1 }), iters: yomi.iters, ms: performance.now() - t0, err: yomi.err, error: yomi.lastError });
  try {
    yomi.hou = () => report(false, true); yomi.begin(j); await yield_(); if (now !== j.id) return report(true);
    if (j.ponder) { while (now === j.id && left() > 0) { yomi.warm(Math.min(SLICE, left())); await yield_(); } return report(true); }
    // 戦闘の初めの1手だけは、手の効き目をまだ知らないので先に覚える
    if (!yomi.kei && !yomi.done && yomi.warmed < 100) yomi.warm(0.15 * left());
    { const l = left(); yomi.open(0.4 * l, Math.max(120, 0.9 * l), l + AMARI); } if (!yomi.done) report(false); let last = performance.now();
    while (!yomi.done && now === j.id && left() > 0) {
      yomi.more(Math.min(SLICE, left()));
      if (performance.now() - last > REPORT) { report(false); last = performance.now(); }
      await yield_();
    }
    report(true);
  } catch (e) { say({ t: 'part', id: j.id, done: true, edges: [], sg: 1, iters: 0, ms: performance.now() - t0, err: 1, error: String(e?.stack ?? e).slice(0, 300) }); }
}
let line = Promise.resolve();
addEventListener('message', ({ data: m }) => {
  if (m.t === 'init') line = init(m).catch((e) => say({ t: 'fail', error: String(e?.stack ?? e).slice(0, 300) }));
  else if (m.t === 'think') { now = m.id; line = line.then(() => (now === m.id && yomi ? think(m) : say({ t: 'part', id: m.id, done: true, edges: [], sg: 1, iters: 0, ms: 0, err: 0 }))); }
  else if (m.t === 'alive') { if (now === m.id) yomi?.narrow(m.tags); }
  else if (m.t === 'stop') now = 0;
});
