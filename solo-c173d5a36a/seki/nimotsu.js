// 公開版の荷物から、ソロ用の写しを作る。公開版の荷物そのものは変えない。
// 相手ごとに違う事は、全部 gamen/aite.js の1件に書いてある。ここには相手の名前を書かない
import { load } from './mitsukeru.js';
import { JIBUN, makase } from './heya.js';
import AITE from '../gamen/aite.js';
import { makeKunren } from '../kunren/nimotsu.js';

/** 駒に付ける絵。{ 駒の鍵: 絵の在りか } */
export const komaE = (record) => Object.entries(foeOf(record)?.koma ?? {}).map(([k, f]) => [k, new URL('../ba/e/' + f, import.meta.url).href]);

export const foeOf = (record) => AITE.find((a) => a.id === record?.foe) ?? null;

/** その対戦の難易度(相手の表の levels の1件)。表に無ければ先頭、levels が無ければ null */
export const levelOf = (record) => { const l = foeOf(record)?.levels ?? []; return l.find((x) => x.id === record?.level) ?? l[0] ?? null; };

/** 連れていく味方の並び [{ v, name }]。v は荷物の鍵(カインなど)か 'pc:<札のid>'(ほかの参加者のPC。札は nakama.js)。1人だけだった頃の記録(ally と allyName)も読む。訓練場には連れていかない */
export const tomoOf = (record) => (foeOf(record)?.kind === 'kunren' ? [] : (Array.isArray(record?.tomo) ? record.tomo : record?.ally ? [{ v: record.ally, name: record.allyName ?? '' }] : []).filter((x) => typeof x?.v === 'string'));
/** そのうち、ほかの参加者のPCの札の id。自分のキャラもAIに任せる対戦では、自分の写しが先頭に入る */
export const tomoPcs = (record) => [...(makase(record) ? [JIBUN] : []), ...tomoOf(record).map((x) => /^pc:(.+)$/.exec(x.v)?.[1]).filter(Boolean)];
/** キャラシの写しから出すNPCの味方(相手の表の allies で、fuda のある者)の1件。ほかは null */
export const tsureOf = (record, id) => foeOf(record)?.allies?.find((a) => a.id === id && a.fuda) ?? null;
/** 写しから駒を作る者の札の id。tomoPcs に、NPCの味方を足した物(並びは選んだ順) */
export const tomoFuda = (record) => [...(makase(record) ? [JIBUN] : []), ...tomoOf(record).map((x) => (tsureOf(record, x.v) ? x.v : /^pc:(.+)$/.exec(x.v)?.[1])).filter(Boolean)];

const eUrl = (f) => new URL('../ba/e/' + f, import.meta.url).href;
/** 部屋に置く絵の在りか(駒と床と背景)。続きから開いた時は、部屋の保存に絵の元が入っていないので、これを置き直す */
export const heyaE = (record) => [...new Set([...komaE(record).map(([, u]) => u), ...['yuka', 'haikei'].map((k) => foeOf(record)?.[k]?.e).filter(Boolean).map(eUrl)])];
/** 盤の床と、盤の外の背景を敷く。床は石1枚が1マスの絵なので、目地がそのままマスの線になる。読めなければ、荷物の物のまま */
async function shiku(pack, { yuka, haikei }) {
  for (const [na, tokoro, x] of [['yuka', 'battleFloor', yuka], ['haikei', 'battleBackground', haikei]]) if (x) try {
    const b = await (await fetch(eUrl(x.e))).blob(), i = await createImageBitmap(b), dataUrl = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
    pack.images = { ...pack.images, [na]: { mime: b.type, width: i.width, height: i.height, dataUrl } }; pack.scene = { ...pack.scene, [tokoro]: na }; if (x.sen) pack.board.gridColor = x.sen;
  } catch (e) { console.warn('[無人バトル] 床か背景の絵を読めない', na, e); }
  return pack;
}

export async function makePack(record) {
  const foe = foeOf(record);
  if (!foe) throw new Error('相手の表に無い: ' + record.foe);
  if (foe.kind === 'kunren') return shiku(makeKunren(record), foe);
  // 普段は、公開版に入っている荷物を id で探す。表に url があれば、サイトの中のそのJSONを読む
  const found = foe.url ? await (await fetch(foe.url)).json() : Object.values((await load('packBundle')).BUNDLED_SCENARIO_PACK_FILES).find((p) => p.id === foe.pack);
  if (!found) throw new Error('荷物が無い: ' + foe.pack);
  const pack = await shiku(structuredClone(found), foe), comp = pack.composition ?? {}, iku = new Set(tomoOf(record).map((x) => x.v));
  const drop = (foe.allies ?? []).filter((a) => a.fuda || !iku.has(a.id)).map((a) => a.id);   // 写しから出す者も、荷物の駒は使わない
  for (const k of drop) {
    delete pack.characters[k]; delete pack.start?.foes?.[k]; delete pack.start?.sides?.[k];
    for (const n of Object.keys(comp.byPcCount ?? {})) comp.byPcCount[n] = comp.byPcCount[n].filter((x) => x !== k);
    if (Array.isArray(comp.always)) comp.always = comp.always.filter((x) => x !== k);
    for (const o of Object.values(comp.overrides ?? {})) delete o[k];
  }
  for (const [k, v] of Object.entries(levelOf(record)?.foe ?? {})) for (const q of pack.characters[k]?.data?.status ?? []) if (v[q.label] !== undefined) { q.value = v[q.label]; q.max = v[q.label]; }
  // その難易度の敵だけが持つ、固有技能・パッシブ・呪文を足す
  for (const [k, t] of Object.entries(levelOf(record)?.tasu ?? {})) { const n = pack.characters[k]?.data?.nepheria; if (n) { const items = structuredClone(t.items ?? []); n.items = [...(n.items ?? []), ...items.map((x) => x.id)]; n.rules = { ...n.rules, items: [...(n.rules?.items ?? []), ...items] }; n.spells = [...(n.spells ?? []), ...(t.spells ?? [])]; } }
  // 「PCが全員倒れたら敗北」は進行役(shinko.js)が見る。荷物の判定は、起こされて戻る途中の者も倒れたと数えるので、写しから外す
  const sc = pack.rules?.scenario?.engine?.scenarioRules;
  if (Array.isArray(sc?.checks)) { sc.checks = sc.checks.filter((c) => !(c.verdict === 'lose' && JSON.stringify(c.condition ?? '').includes('"pcsDown"'))); if (!sc.checks.length) delete sc.checks; }
  for (const [k, u] of komaE(record)) if (pack.characters[k]?.data) pack.characters[k].data.iconUrl = u;   // 荷物を開く所が、ここから絵を読んで部屋に入れる
  if (foe.reset) comp.startReset = { sides: ['pc', 'foe'], ...comp.startReset, ...foe.reset };
  for (const [k, lines] of Object.entries(foe.lines ?? {})) {
    const d = pack.characters[k]?.data;
    if (d) for (const l of lines) if (!String(d.commands ?? '').includes(l)) d.commands = [d.commands, l].filter(Boolean).join('\n');
  }
  return pack;
}
