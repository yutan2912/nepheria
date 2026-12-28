// 仮の頭脳。アプリ側(進行役と画面)を先に作るための物で、強さは無い。
// 約束の形(Atama / nextDecision / defaultIntent)は本物と同じ。本物が出来たら atama.js が差し替わる。
import { nextDecision as next, isUp, isHostile } from './engine.js';
export const nextDecision = next;
/** 断られ続けた時・時間切れの時の、必ず通る答え */
export function defaultIntent(state, d) {
  const id = d.actorId;
  switch (d.kind) {
    case 'choice': {
      const q = d.choice ?? state.pendingChoice;
      if (q.kind === 'triggerOrder') {
        const base = (x) => x.id.split('|')[0].replace(/#[0-9]+$/, '');
        return { type: 'triggerOrder', actorId: q.actorId, order: [...new Set([...(state.actors[q.actorId]?.triggerOrder ?? []), ...q.items.map(base)])] };
      }
      return { type: 'choice', actorId: q.actorId, choiceId: q.id, auto: true };
    }
    case 'window': return { type: 'pass', actorId: id };
    case 'opportunity': return { type: 'declineOpportunity', attackerId: id };
    case 'reel': return { type: 'declineReelIn', casterId: id, spellId: d.offer?.spellId };
    case 'chain': return { type: 'declineChain', holderId: id };
    case 'delayShot': return { type: 'declineDelayShot', actorId: id };
    case 'pre': return { type: 'endPreCombat', actorId: id };
    case 'delayWindow': return { type: 'skipDelayWindow', actorId: id };
    case 'turn': return { type: 'endTurn', actorId: id };
    default: return { type: 'kpForceResolve' };
  }
}
export class Atama {
  constructor({ rulesUrl } = {}) { this.rulesUrl = rulesUrl; this.rnd = Math.random; }
  async ready() { this.m ??= (await import(this.rulesUrl)).rulesModules; return this; }
  async think({ state, actorId, kind, rejected = [] }) {
    await this.ready();
    const t0 = performance.now(), d = next(state), me = state.actors[actorId], no = new Set(rejected.map((r) => JSON.stringify(r.intents)));
    const out = (it, note) => ({ intents: [it], ms: performance.now() - t0, note });
    const tries = [];
    if (kind === 'window') {
      const top = state.stack.items.find((i) => i.id === state.stack.window?.topId);
      if (top?.kind === 'attack' && top.attack.targetId === actorId && this.rnd() < 0.5 && this.m.attackDodge.canDeclareDodge(state, me, top).ok) tries.push([{ type: 'dodge', actorId, attackId: top.id }, '回避']);
    }
    if (kind === 'turn') {
      const foes = Object.values(state.actors).filter((a) => isUp(a) && isHostile(me, a));
      const D = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y);
      foes.sort((a, b) => D(me, a) - D(me, b));
      const t = foes[0];
      if (t && state.round.number > 1 && me.economy.actionRight === 'ready') for (const w of me.weapons) if (!w.unarmed && this.m.weaponReach.inWeaponReach(state, me, t, w)) tries.push([{ type: 'attack', attack: { attackerId: actorId, targetId: t.id, kind: w.kind === 'magic' ? 'melee' : w.kind, weaponId: w.id, skill: w.skill, damageDice: w.damageDice, pierce: w.pierce } }, '攻撃']);
      if (t && me.economy.actionRight === 'ready') for (const sp of me.spells) if (/single-glint|thunderpeal|juodas/.test(sp) && this.rnd() < 0.4 && !this.m.spell.castBlocker(state, actorId, sp, {})) tries.push([{ type: 'cast', casterId: actorId, spellId: sp, targets: [t.id] }, '呪文']);
      if (t && D(me, t) > 1.6 && !me.economy.movedThisTurn) {
        const cells = this.m.flow.reachableCells(state, actorId, false).sort((a, b) => Math.hypot(a.x - t.pos.x, a.y - t.pos.y) - Math.hypot(b.x - t.pos.x, b.y - t.pos.y));
        for (const c of cells.slice(0, 3)) if (c.x !== me.pos.x || c.y !== me.pos.y) tries.push([{ type: 'move', actorId, to: { x: c.x, y: c.y } }, '移動']);
      }
    }
    for (const [it, note] of tries) if (!no.has(JSON.stringify([it]))) return out(it, note);
    return out(defaultIntent(state, d), '既定');
  }
  ponder() {}
  stop() {}
}
