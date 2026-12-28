// 報酬の台帳。どの対戦でいくら受け取ったかを、PCの名前ごとに記録の受け口(記録の受け口/src/daichou.js)にも置く。
// この端末の中だけで数えると、ブラウザを替えた人は、週の上限もHardの鍵も初めからになるため。つながらない時は、この端末に在る分だけで数え、次につながった時に合わせる
import { KIROKU } from '../basho.js';
import { WEEK_CAP, weekOf, kiroku, shirusu, utsuru, rateOf, tomoKazu } from './houshuu.js';
import { load, obj } from '../seki/mitsukeru.js';

/** KPが預かっているほかの人のPCは、本人の台帳に混ぜない */
async function jibunno(pcId) { const c = obj(await load('accounts'), 'libraryCharacter', 'putLibraryCharacter').libraryCharacter(pcId); return !!c && !c.kpMeta; }
/** 台帳と合わせる。na は今のPCの名前。返すのは { kimeta, kawatta: 数え方が変わったか }。つながらなければ null */
async function awase(na, kimeru, kagiri) {
  if (!KIROKU || !na || sessionStorage.getItem('nepheria.lab') && !KIROKU.includes('//127.0.0.1')) return null;   // 試しの部屋からは、本物の台帳に触らない
  const w = kiroku(), kako = w.filter((x) => !x.dai && x.pcName && x.room !== kimeru?.heya).slice(-100), pc = [...new Set([na, ...w.filter((x) => weekOf(x.at) === weekOf(Date.now())).map((x) => x.pcName)])].filter(Boolean).slice(0, 14);
  const r = await fetch(KIROKU + '/daichou', { method: 'POST', credentials: 'omit', signal: AbortSignal.timeout(kagiri), body: JSON.stringify({ v: 1, pc, jougen: WEEK_CAP, kako: kako.map((x) => ({ pc: x.pcName, heya: x.room, at: x.at, gil: x.gil, aite: x.foe, nanido: x.level ?? '' })), ...(kimeru ? { kimeru } : {}) }) });
  const o = await r.json().catch(() => null); if (!r.ok || !o?.ok) throw new Error('台帳が ' + r.status + ' ' + (o?.wake ?? ''));
  for (const x of kako) shirusu(x.room, { dai: 1 }); return { kawatta: utsuru(o.uke), kimeta: Number.isInteger(o.kimeta) ? o.kimeta : null };
}
const damaru = (e) => { console.warn('[抽出戦闘] 報酬の台帳とつながらないので、この端末の分だけで数える', String(e)); return null; };
/** 始める画面で呼ぶ。c は今のキャラ */
export const awaseru = (c, kagiri = 8000) => (c && !c.kpMeta ? awase(c.name, null, kagiri).catch(damaru) : Promise.resolve(null));
/** 勝った時に呼ぶ。この勝ちで受け取る額を、台帳に決めてもらう。もう決まっている勝ちと、つながらない時は null */
export async function kimeru(r, foe) {
  try { const gaku = rateOf(foe, tomoKazu(r), r.level); if (!gaku || kiroku().some((w) => w.room === r.room) || !(await jibunno(r.pcId))) return null; return (await awase(r.pcName, { pc: r.pcName, heya: r.room, gaku, aite: r.foe, nanido: (foe.levels?.find((x) => x.id === r.level) ?? foe.levels?.[0])?.name ?? '' }, 5000))?.kimeta ?? null; } catch (e) { return damaru(e); }
}
