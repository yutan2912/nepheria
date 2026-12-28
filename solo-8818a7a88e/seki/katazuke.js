// 古いソロの部屋と記録の片付け。今の部屋と、相手ごとの途中の対戦を1つずつ残す。途中の対戦が無ければ、一番新しい1つを残す。別のタブで開いている部屋には触らない
import { ROOM, listRecords, removeRecord, lockName } from './heya.js';
export async function kosoji(session, log) {
  const held = new Set(((await navigator.locks?.query?.())?.held ?? []).map((l) => l.name));
  const others = listRecords().filter((r) => r.room !== ROOM);
  // 相手ごとに残すのは、訓練を始めただけで、途中の対戦が消えないようにするため
  const foes = new Set(), spare = others.filter((r) => r.state === 'playing' && !foes.has(r.foe) && foes.add(r.foe)); if (!spare.length && others[0]) spare.push(others[0]);
  const keep = (id) => id === ROOM || spare.some((r) => r.room === id) || held.has(lockName(id));
  for (const r of others) if (!keep(r.room)) removeRecord(r.room);
  for (const r of await session.list()) if (/^solo[a-z0-9]{12}$/.test(r.id) && !keep(r.id)) { await session.remove(r.id); log('部屋を片付けた', r.id); }
}
