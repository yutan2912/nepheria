// 標的の動き。本物の頭脳と同じ口を出すので、進行役はどちらかを知らなくてよい。
// 標的の番は考えずにすぐ決まる。遊ぶ人の召喚物だけは、本物の頭脳に短い時間で考えさせる
import { Atama as Honmono, nextDecision, defaultIntent, moved } from '../atama/atama.js';
import { NAGURI } from './nimotsu.js';
export { nextDecision, defaultIntent, moved };

/** 標的ごとの動き。{ 駒のid: { act, opt } }。ura.js が書き込む */
export const ugoki = {};
export const isTarget = (s, id) => { const a = s.actors[id]; return !!a && a.side === 'foe' && !a.summoner && !a.summonerId; };
const up = (a) => a && !a.dead && !a.incapacitated && a.onField !== false;
const POWER = /^\s*\d*d?\d+(\s*[+-]\s*\d*d?\d+)*\s*$/i;
export const FUTSUU = { dodge: { rate: 50 }, punch: { power: '1d6', rate: 60 }, cast: { spellId: 'kunren-2d6' } };
export const powerOk = (v) => POWER.test(String(v));

/** 標的の答え。何もしない時は、見送るか手番を終える */
export function kimeru(s, d) {
  const id = d.actorId, me = s.actors[id], u = ugoki[id] ?? { act: 'still' }, opt = { ...FUTSUU[u.act], ...u.opt };
  if (d.kind === 'window' && u.act === 'dodge') {
    const it = s.stack.items.find((x) => x.id === d.topId) ?? s.stack.items.at(-1);
    if (it?.kind === 'attack' && it.targets.includes(id) && it.attack.kind !== 'shot' && !it.attack.opportunity && !it.dodge) return [{ type: 'dodge', actorId: id, attackId: it.id }];
  }
  if (d.kind === 'turn' && (u.act === 'punch' || u.act === 'cast') && me.economy.actionRight === 'ready') {
    const far = (a) => Math.hypot(a.pos.x - me.pos.x, a.pos.y - me.pos.y);
    const to = Object.values(s.actors).filter((a) => a.side === 'pc' && a.isPc && up(a)).sort((a, b) => far(a) - far(b))[0];
    if (to && u.act === 'punch') return [{ type: 'attack', attack: { attackerId: id, targetId: to.id, kind: 'melee', weaponId: `${id}:素手:こぶし`, skill: NAGURI, damageDice: String(opt.power), pierce: 0, ignoreRange: true } }];
    if (to && s.spells[opt.spellId]) return [{ type: 'cast', casterId: id, spellId: opt.spellId, targets: [to.id] }];
  }
  return [defaultIntent(s, d)];
}

export class Atama {
  constructor(opt) { this.opt = opt; }
  /** 本物は、召喚物が動く時に初めて作る。訓練で使わない人の端末を重くしない */
  get real() { return this.honmono ??= new Honmono({ ...this.opt, workers: 2, time: { turn: 350, pre: 350, short: 150 } }); }
  async ready() { return this; }
  async think(q) {
    if (!isTarget(q.state, q.actorId)) return this.real.think(q);
    return { intents: q.rejected?.length ? [defaultIntent(q.state, { ...nextDecision(q.state) })] : kimeru(q.state, nextDecision(q.state)), ms: 0, note: '標的' };
  }
  ponder() {}
  stop() { this.honmono?.stop(); }
  close() { this.honmono?.close(); }
}
