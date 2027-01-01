// 他PCとNPCを見る画面。抽出戦闘に出る人の、今の構成を読むだけの所。直すのは運営だけで、アプリのキャラシの編集を開く(gamen.js が渡す)
//   PC   提出の写し(seki/nakama.js)。抽出戦闘で味方に選べる人と同じ並び
//   NPC  相手の表(gamen/aite.js)の allies
import AITE from '../gamen/aite.js';
import { ichiran, saki, awaseru, tsureFuda, yominaosu } from '../seki/nakama.js';
import { load, obj, fn } from '../seki/mitsukeru.js';
import { na, tomoUrl } from '../gamen/tachie.js';
import { yakuOf } from '../atama/yaku.js';

const NORYOKU = ['STR', 'CON', 'POW', 'DEX', 'APP', 'SIZ', 'INT', 'EDU'], TAB = [['nou', '能力'], ['ju', '呪文'], ['so', '装備'], ['gi', '技能']];
/** 並び [{ kind, id, name, e, yaku, xml, a }] */
export async function narabi(kind, shin = false, matsu = true) {
  if (shin) await yominaosu(true); const saba = () => (matsu ? saki() : null);   // matsu: 記録のサーバーの答えを待つか
  if (kind === 'npc') { const l = AITE.flatMap((f) => f.allies ?? []).filter((a) => a.fuda); await saba(); return l.filter((a, i) => l.findIndex((x) => x.id === a.id) === i).map((a) => ({ kind, id: a.id, name: a.name, e: tomoUrl(a), a })); }
  return (await awaseru(await ichiran(), await saba())).map((x) => ({ kind, id: x.id, name: x.name, e: x.e, s: x.e?.replace(/\.\w+$/, '-s.webp'), npc: x.npc, xml: x.xml }));
}
let sonae = null;
/** 戦いに出す時と同じ読み方で、シートを駒の値にする部品 */
const junbi = () => (sonae ??= (async () => {
  const [sheet, kakoi, jisho, zoukan] = await Promise.all(['sheet', 'kakoi', 'jisho', 'zoukan'].map(load)), hon = obj(jisho, 'ready', 'spells', 'items'); await hon.ready();
  const akeru = fn(sheet, 1, '.parseXml(', '.owner=``'), shimeru = fn(sheet, '.instance.delete(', '.children'), tsutsumu = fn(kakoi, 'finally'), koma = fn(zoukan, 'abilities:{str:', 'learnedSpells:'), shina = fn(jisho, '.items(),')(), jumon = fn(jisho, '.spells(),')();
  return (xml) => tsutsumu(() => {
    const g = akeru(xml); if (!g) throw new Error('キャラシが読めない');
    try {
      const ran = (n) => String(g.detailDataElement?.getFirstElementByName(n)?.value ?? ''), A = structuredClone(koma(g, 50, 'pc', shina, jumon)); let koku = []; try { koku = JSON.parse(ran('刻印') || '[]').filter((x) => x?.name && x.equipped); } catch { /* 刻印が出ないだけ */ }
      const ju = (l) => [...new Set(l ?? [])].map((id) => jumon[id]).filter(Boolean), ti = ju(A.spells);
      return { A, db: ran('DB'), tei: ti, waku: !!ran('定着呪文'), kakusu: (q) => hon.isPublicSpell?.(q.id) === false, oboe: ju(A.learnedSpells).filter((d) => !ti.includes(d)), koku, so: (A.equipment ?? []).filter((x) => x.item && !x.stowed && !/^engraving:/.test(x.item.id ?? '')).map((x) => shina[x.item.id] ?? x.item) };
    } finally { shimeru(g); }
  });
})().catch((e) => { sonae = null; throw e; }));

const kesu = (v) => (v === 'なし。' || v === 'なし' ? '' : v);
/** 画面。ne: 描く所、esc naru、hen(x): 編集を開く、unei(): 運営か */
export function hiraku(ne, { esc, naru, hen, unei }) {
  let x = null, d = null, tab = 'nou', era = {}, ban = 0;
  const gyou = (t) => String(t ?? '').split('\n').filter((s) => s.trim()).map((s) => `<p>${esc(s)}</p>`).join(''), dl = (l) => { const m = l.filter(([, v]) => v !== undefined && v !== null && v !== ''); return m.length ? `<dl>${m.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : ''; };
  const setsu = (q, en, l, bun, fu) => `<div class="ku2"><h3 class="${na(q.name).length > 11 ? 'naga' : ''}">${esc(na(q.name))}</h3><div class="en">${esc(en)}</div>${dl(l)}${bun.filter(Boolean).map(gyou).join('')}${fu ? `<p class="fu">${esc(fu).replace(/\n/g, '<br>')}</p>` : ''}</div>`;
  const jumonNo = (q) => setsu(q, String(q.classification ?? '').replace(/^\?+$/, ''), [['コスト', q.costField ?? (q.mp !== undefined ? q.mp + 'MP' : '')], ['射程', q.range], ['対象', q.target]], [q.effectText, q.uniqueEffectText, q.structureText], q.flavor);
  const shinaNo = (q) => q.effect !== undefined && q.kind ? setsu(q, '刻印', [], [q.effect], q.flavor) : setsu(q, [q.category, q.part ?? q.slot].filter(Boolean).join(' '), [['AP', q.ap], ['技能', q.skill], ['ダメージ', q.damage], ['射程', q.range]], [q.effect, kesu(q.uniqueEffect), q.uniqueEffectText].filter((v) => typeof v === 'string'), q.flavor);
  const narabe = (g, kaku) => { const l = g.flatMap(([, v]) => v); if (!l.length) return '<p class="nashi">無い</p>'; const i = Math.min(era[tab] ?? 0, l.length - 1); let n = 0; return `<div class="li">${g.filter(([, v]) => v.length).map(([t, v]) => `<h2>${t}</h2>` + v.map((q) => { const k = n++; return `<button type="button" data-n="${k}" class="${k === i ? 'on' : ''}" data-testid="hoshi-hoka-hin"><span>${esc(na(q.name))}</span></button>`; }).join('')).join('')}</div>${kaku(l[i])}`; };
  const TANE = {
    nou: () => { const A = d.A, so = A.armor ?? {}; return `<div class="oki">${[['HP', A.hp?.max], ['MP', A.mp?.max], ['術式抵抗', A.resistCap]].map(([a, b]) => `<div><span>${a}</span><b>${esc(b ?? '')}</b></div>`).join('')}</div><div class="hachi">${NORYOKU.map((n) => `<div><span>${n}</span><b>${esc(A.abilities?.[n.toLowerCase()] ?? '')}</b></div>`).join('')}</div><div class="hachi go">${[['速度', A.speed ?? A.dex], ['物理装甲', so.physical], ['魔術装甲', so.magical ?? so.magic], ['体術防御値', A.martialDefense], ['DB', d.db]].filter(([, v]) => v !== undefined && v !== '').map(([a, b]) => `<div><span>${a}</span><b>${esc(b)}</b></div>`).join('')}</div>`; },
    ju: () => { const l = (v) => (unei() || x.kind === 'npc' ? v : v.filter((q) => !d.kakusu(q))); return narabe([[d.waku ? '定着' : '呪文', l(d.tei)], ['習得', l(d.oboe)]], jumonNo); },
    so: () => narabe([['装備', d.so], ['刻印', d.koku]], shinaNo),
    gi: () => { const l = Object.entries(d.A.skills ?? {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]); return `<div class="waza">${l.map(([a, b]) => `<div><span>${esc(a)}</span><b>${b}</b></div>`).join('')}</div>`; },
  };
  function kaku() {
    const y = yakuOf(x.npc?.yaku ?? '');
    ne.innerHTML = `${x.e ? `<img class="tachi" src="${esc(x.e)}" alt="">` : ''}<div class="ue"><button type="button" class="me mo1" data-a="toji" data-testid="hoshi-hoka-modoru"><svg viewBox="0 0 20 14" width="20" height="14" aria-hidden="true"><path d="M8 1 2 7l6 6M2 7h17" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>戻る</button></div>
<div class="migi"><div class="at"><h1>${esc(na(x.name))}</h1>${y ? `<span>${esc(y.na)}</span>` : ''}${unei() ? '<button type="button" class="tsu me" data-a="hen" data-testid="hoshi-hoka-hen">編集</button>' : ''}</div><div class="tabu">${TAB.map(([k, t]) => `<button type="button" data-t="${k}" class="${k === tab ? 'on' : ''}" data-testid="hoshi-hoka-${k}">${t}</button>`).join('')}</div><div class="mi2">${d ? d.naze ? `<p class="nashi">${esc(d.naze)}</p>` : TANE[tab]() : '<p class="yomu">読み込み中</p>'}</div></div>`;
  }
  async function yomu() {
    const b = ++ban; try { let xml = x.xml; if (x.kind === 'npc') { const f = await tsureFuda(x.a); xml = f.xml; x.npc = f.npc; } else if (!xml) { const r = await fetch(new URL('../nakama/' + x.id + '.xml', import.meta.url), { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(r.status); xml = await r.text(); } const v = (await junbi())(xml); if (b === ban) d = v; } catch (e) { console.warn('[星のホーム] キャラシを読めない', e); if (b === ban) d = { naze: 'キャラシを読めなかった' }; }
    if (b === ban && x) kaku();
  }
  ne.onclick = (e) => {
    const t = e.target.closest('button'); if (!t) return; if (t.dataset.a === 'toji') return api.toji(); if (t.dataset.a === 'hen') { naru('hiraku'); return hen(x); }
    if (t.dataset.t) { tab = t.dataset.t; naru('hin'); kaku(); return ne.querySelector(`[data-t=${tab}]`)?.focus({ preventScroll: true }); }
    if (t.dataset.n) { const y = ne.querySelector('.li').scrollTop; era[tab] = +t.dataset.n; naru('hin'); kaku(); ne.querySelector('.li').scrollTop = y; ne.querySelector(`[data-n="${era[tab]}"]`)?.focus({ preventScroll: true }); }
  };
  const api = {
    ima: () => x, toji: null,
    miseru(v) { x = v; d = null; tab = 'nou'; era = {}; ne.classList.add('on'); kaku(); yomu(); },
    kaeru(v) { x = v; yomu(); },                                       // 編集の後。開いている所はそのまま、中身だけ読み直す
    kesu() { x = null; ban++; ne.classList.remove('on'); ne.innerHTML = ''; },
  };
  return api;
}
