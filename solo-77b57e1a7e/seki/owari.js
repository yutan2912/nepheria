// 勝った報酬の受け取りと、結果の画面の用意。部屋を立てた人(pl-boot.js)と招かれた人(kyaku-boot.js)の両方が使う
import { load, obj } from './mitsukeru.js';
import { levelOf, tomoOf } from './nimotsu.js';

/** 勝ちをこの端末に書き、その人のキャラシに入れ始める。r は対戦の記録の形。キャラシに入れるのは、画面を待たせずに裏で進める */
export async function uketoru(r, foe) {
  const [{ win }, uke, dai] = await Promise.all([import('../gamen/houshuu.js'), import('../gamen/uketori.js'), import('../gamen/daichou.js')]), s = levelOf(r)?.spell, [shitteru, kimeta] = await Promise.all([!!s && uke.oboeteiru(r.pcId, s.id).catch((e) => { console.error(e); return false; }), dai.kimeru(r, foe)]);
  const reward = win(r, foe, undefined, undefined, shitteru ? [s.id] : [], kimeta), dame = (e) => { console.error(e); return { ok: false }; };
  return { reward, okuru: reward ? { jumon: reward.spell && uke.jumon(r.room).catch(dame), gil: reward.gil > 0 && uke.gil(r.room).catch(dame) } : null };
}
/** 結果の画面の絵と書体を読み始める。返す約束は、画面を出す関数になる。決着の帯が消えるのを待つ間に呼んでおくと、遅い回線でも待たせない。
 *  hito は一緒に戦った人の絵(shirase.js の hokaNoHito)で、記録の tomo の中の { v: 'hito' } の席に順に入れる */
export function gamenNo({ v, r, foe, hito = [], canLook }) {
  const p = (async () => {
    const [{ kekka, yomikomu }, { jibunE, mikataE, na }] = await Promise.all([import('../gamen/kekka.js'), import('../gamen/tachie.js')]), accounts = obj(await load('accounts'), 'ready', 'current', 'library'), tomo = tomoOf(r), nokori = [...hito]; await accounts.ready();
    const c = accounts.library.find((x) => x.id === r.pcId), [jibun, mikata] = await Promise.all([c ? jibunE(c) : { name: na(r.pcName), e: null, kao: null }, mikataE(foe, tomo)]);
    for (const [i, x] of tomo.entries()) if (x.v === 'hito') mikata[i] = nokori.shift() ?? mikata[i];
    const mono = { ...v, foe, level: levelOf(r), jibun, mikata: mikata.filter((m, i) => tomo[i].v !== 'hito' || m.name) };
    yomikomu(mono).catch(() => {}); return () => kekka({ ...mono, canLook: canLook() });
  })(); p.catch(() => {}); return p;
}
