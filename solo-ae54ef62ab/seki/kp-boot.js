// 裏の頁の起動。部屋と荷物を置き、戦闘のまとめ役をつかまえてから本体を読み、進行役に渡す
import { F } from '../basho.js';
import { load, cls, obj, capture } from './mitsukeru.js';
import { ROOM, isSolo, readRecord } from './heya.js';
import { makePack, foeOf } from './nimotsu.js';

const S = (globalThis.__nepSoloKp = { stage: 'boot', error: '', over: null, door: false, log: [] });
addEventListener('securitypolicyviolation', (e) => globalThis.__soloBlocked?.push('csp ' + e.blockedURI));
try {
  const record = readRecord();
  if (!isSolo() || !foeOf(record)) throw new Error('対戦の記録が無い');
  const accounts = obj(await load('accounts'), 'ready', 'current', 'library');
  await accounts.ready();
  if (!accounts.current) await accounts.create('進行役');
  const rooms = obj(await load('rooms'), 'get', 'put', 'getParts');
  const packs = obj(await load('packStore'), 'get', 'put', 'remove');
  if (!(await packs.get(ROOM))) {
    await packs.put({ roomId: ROOM, pack: await makePack(record), applied: false, storedAt: Date.now() });
    localStorage.setItem('nepheria.scenarioRoom.' + ROOM, '1');
  }
  // 部屋の記録が無いと、本体が参加者として入り直してしまう
  if (!(await rooms.get(ROOM))) { const n = Date.now(); await rooms.put({ id: ROOM, name: '抽出戦闘', passphrase: '', createdAt: n, lastUsedAt: n, thumbnail: '' }); }
  capture(cls(await load('combat'), 'submitSkipPreCombat', 'startCombat'), (c) => (S.combat = c));
  S.stage = 'app';
  // 訓練場の時だけ、標的の頭脳と、計測や道具の裏を読む
  const kunren = foeOf(record).kind === 'kunren' ? { brain: await import('../kunren/atama.js'), ura: await import('../kunren/ura.js') } : null;
  // 演出の絵を読むだけのワーカーが、CPUの芯の数だけ作られる。裏の頁は誰も見ないので使わせない
  if (F.pixi) try { obj(await load('pixi'), 'setPreferences', 'addBundle').setPreferences({ preferWorkers: false }); } catch (e) { console.warn('[無人バトル] 絵の部品の設定', e); }
  await load('polyfills');
  const main = await load('main');
  const { shinko } = await import('./shinko.js');
  await shinko({ S, record, packs, foe: foeOf(record), kunren, Session: cls(main, 'enterAsHost', 'saveNow', 'rememberJoined') });
} catch (e) {
  S.error = String(e?.stack ?? e); S.stage = 'failed';
  console.error('[無人バトル]', e);
}
