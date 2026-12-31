// 裏のKP役から、招かれた人の頁への知らせ。その頁は裏の頁を直に読めない(別のPCに居る)ので、本体の出来事の道に乗せて送る。
// 送るのは、遊ぶ人に見せてよい物だけ(段、結果、知らせの文、そろった人)。敵の値や頭脳の記録は入れない
import { load } from './mitsukeru.js';
import { onaji, kaoOf } from './nakama.js';
import { na } from '../gamen/tachie.js';
export const NA = 'NEPH_SOLO_SHIRASE';
const vals = (m) => Object.values(m);
/** 本体の出来事の道。送る関数と、聞く物 */
export async function michi() {
  const m = await load('bus');
  const send = vals(m).find((f) => typeof f === 'function' && f.length === 3 && /sendFrom/.test(f) && /\.send\(/.test(f) && !/UPDATE_GAME_OBJECT/.test(f)), on = vals(m).find((x) => typeof x?.subscribe === 'function' && typeof x?.emit === 'function');
  if (!send || !on) throw new Error('出来事の道が見つからない');
  return { send, on };
}
/** 盤に居る、ほかの人の駒の絵 [{ name, e, kao }]。待合と結果の画面に並べる。表の頁で呼ぶ。ids は裏のKP役が数えた駒の並び(立てた人が先頭)で、自分の駒は抜く。絵は後から届くので、届くまで e は null */
export async function hokaNoHito(combat, ids) {
  const l = combat.tabletop.characters, koma = (ids ?? []).map((id) => l.find((c) => c.identifier === id)).filter((c) => c && !c.isMine);
  return Promise.all(koma.map(async (c) => {
    const url = c.imageFile?.url, f = url ? null : await onaji(c.name).catch(() => null);   // シートに絵が無ければ、同じ名前の札の絵を借りる
    return { name: na(c.name), e: url || f?.e || null, kao: url ? await kaoOf(c.imageFile.identifier).catch(() => null) : f?.kao ?? null };
  }));
}
/** 遊ぶ人の駒が全員倒れても対戦が続いている訳の1行。w は shinko.js の S.matsu */
export const matsuBun = (w) => (w.back ? `${w.who}は${w.back}ラウンドの始めに立ち上がります。それまで${w.helper}が倒れなければ、対戦は続きます。` : `${w.who}が倒れました。このラウンドのうちに${w.helper}が${w.spell}を唱えれば、対戦は続きます。`);
/** 倒れた知らせは、倒れた演出が済む頃に出し、読み終わる頃に消す。age は知らせてからの時間(ms) */
export const yomuKoro = (age) => age > 1500 && age < 9500;
/** 開戦前に使う物を、まだ選んでいる人の1行。machi: [{ id, name }]。自分が残っている間は出さない */
export const erabiBun = (machi, combat) => (!machi?.length || !combat || combat.tabletop.characters.some((c) => c.isMine && machi.some((x) => x.id === c.identifier)) ? '' : `${machi.map((x) => x.name).join('と')}が、開戦前に使う呪文を選んでいます。`);
export const modottaBun = (name) => `${name}が戻りました。`;
export const KIRETA = '部屋を立てた人とのつながりが切れました。戻るのを待っています。';
/** 裏の頁で呼ぶ。中身が変わった時と、人が入って来た時に送る */
export async function tsutaeru(make, every = 400) {
  const { send, on } = await michi(); let last = '';
  const say = (to) => { const d = make(); send(NA, d, to); return JSON.stringify(d); };
  const ima = () => { const now = JSON.stringify(make()); if (now !== last) last = say(); };
  setInterval(ima, every);
  on.subscribe((e) => { if (e.eventName === 'CONNECT_PEER') setTimeout(() => say(e.data.peerId), 300); });
  /** kotowaru: 1人だけに、断る訳を送る。ima: 次の時を待たずに、今の中身を送る */
  return { kotowaru: (to, kotowari) => send(NA, { ...make(), kotowari }, to), ima };
}
