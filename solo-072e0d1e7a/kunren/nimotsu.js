// 訓練場の荷物を一から作る。平らで広い盤と、数字を選べる標的だけ。設定の人物や地名は入れない
export const HYOTEKI = 'hyoteki';          // 標的の駒の鍵。hyoteki1〜hyoteki4
export const MAX = 4;
export const COLS = 28, ROWS = 20;
export const NAGURI = '打撃';              // 標的が殴る時の技能の名前
/** 標的が撃つ呪文。威力だけが違う */
export const JUMON = ['1d6', '2d6', '3d6', '4d6', '6d6'].map((dice) => ({ id: 'kunren-' + dice, name: `標的の呪文(${dice})`, dice }));
export const nameOf = (i, n) => (n > 1 ? '標的' + (i + 1) : '標的');
/** 標的の初めのマス。遊ぶ人の正面3マスから、縦に2マスおき */
export const cellOf = (i) => ({ x: 13, y: 10 + [0, -2, 2, -4][i] });

const num = (v, lo, hi, or) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : or; };
/** 始める画面で選んだ標的。無い物や変な値は、決まった値に直す */
export function hyotekiOf(record) {
  const k = record?.kunren ?? {};
  return { n: num(k.n, 1, MAX, 1), hp: num(k.hp, 1, 9999, 100), phys: num(k.phys, 0, 99, 0), magic: num(k.magic, 0, 99, 0) };
}

function piece(name, { hp, phys, magic }) {
  const st = (label, value, max = value) => ({ label, value, max }), pa = (label, value) => ({ label, value: String(value) });
  return { kind: 'character', data: {
    name, memo: '訓練用の標的', initiative: 1, externalUrl: '', iconUrl: null, faces: [], x: 0, y: 0, angle: 0, width: 4, height: 4,
    active: true, secret: false, invisible: false, hideStatus: false, color: '#8a6d4a',
    status: [st('HP', hp), st('MP', 99), st('術式抵抗', 0, 10), st('障壁', 0, 0), st('行動権', 1)],
    // 能力値は全部10。DEXだけは1にして、いつも遊ぶ人の後に動く
    params: [pa('STR', 10), pa('CON', 10), pa('POW', 10), pa('DEX', 1), pa('APP', 10), pa('SIZ', 10), pa('INT', 10), pa('EDU', 10), pa('DB', '0'), pa('装甲', 0), pa('物理装甲', phys), pa('魔術装甲', magic), pa('体術防御値', 0), pa('サイズ', '中型'), pa(NAGURI, 60), pa('回避', 50)],
    commands: '', owner: null,
    nepheria: { note: '', npc: true, spells: JUMON.map((j) => j.id), weapons: [], items: [], traits: [], rules: { items: [], actorInit: { actionRights: 1, resistCap: 10 } }, kpMemo: '' },
  } };
}

export function makeKunren(record) {
  const t = hyotekiOf(record), keys = Array.from({ length: t.n }, (_, i) => HYOTEKI + (i + 1));
  const spell = (j) => ({ id: j.id, name: j.name, nameEn: '', grade: 7, classes: ['元素'], school: '元素', classification: '7級-元素', keywords: [], mp: 0, range: '40マス', target: '単体', effect: [{ type: 'damage', target: 'target', dice: j.dice, main: 'magic' }], effectText: `対象1体に${j.dice}点の魔術ダメージを与える。`, costField: '0MP', flavor: '', source: '訓練場' });
  const cells = []; for (const x of [10, 9, 8, 7]) for (const dy of [0, 1, -1, 2, -2, 3, -3]) cells.push({ x, y: 10 + dy });
  return {
    format: 'nepheria-scenario-pack', version: 1, id: 'kunren', title: '訓練場', createdAt: '2026-12-27T00:00:00.000Z',
    spells: JUMON.map(spell), items: [], characters: Object.fromEntries(keys.map((k, i) => [k, piece(nameOf(i, t.n), t)])),
    board: { cols: COLS, rows: ROWS, cellMeters: 2, blocked: [], layoutAtCombatStart: true, fieldScale: 1, displayScale: 1 },
    start: { pcCells: cells, foes: Object.fromEntries(keys.map((k, i) => [k, cellOf(i)])), sides: Object.fromEntries(keys.map((k) => [k, 'foe'])) },
    composition: { byPcCount: Object.fromEntries([1, 2, 3, 4].map((n) => [n, keys])), overrides: {}, autoStart: true, startReset: { sides: ['pc', 'foe'], mpFull: true, hpFull: true, resist: 0 }, openingCast: [] },
    rules: { version: 1, spellRules: Object.fromEntries(JUMON.map((j) => [j.id, { fields: { keywords: [], mp: 0, resist: 0, range: '40マス', target: '単体', effect: [{ type: 'damage', target: 'target', dice: j.dice, main: 'magic', sub: [] }] }, readings: [] }])), itemRules: {}, scenario: {}, readings: [] },
    scene: {}, images: {}, notes: [], room: { deployNeedsApproval: false, autoNpc: false, autoOpportunity: false, lockAuto: true },
  };
}
