// 報酬の計算と記録。画面には触らない。
// ここでは「いくら受け取れるか」を数えて、この端末に残す。ほかのブラウザで受け取った分は、台帳(daichou.js)から写して一緒に数える。キャラシに入れるのは uketori.js。
//   額は相手の表(aite.js)の reward に書く: { base: 1勝の額, alone: 味方を連れずに勝った時の額 }
//   決まり(2026-12-27): 週の上限は50万ギル。ジューリスは5万、カイン無しなら7万5千。難易度と相手で額を変える。ジューリスのHardの報酬の呪文は《スーリマス》
export const WEEK_CAP = 500000;
const KEY = 'nepheria.solo.houshuu', HOKA = 'nepheria.solo.houshuu-hoka', KEEP_WEEKS = 8;
const DAY = 864e5, JST = 9 * 36e5, FROM = 4; // 1970-01-01 は木曜なので、4日ずらすと月曜始まりになる

/** その時刻が入る週の始まり(日本時間の月曜0時)。端末の時計の地域が違っても同じになる */
export const weekOf = (t) => Math.floor((t + JST - FROM * DAY) / (7 * DAY)) * 7 * DAY + FROM * DAY - JST;

const read = (store) => { try { const r = JSON.parse(store.getItem(KEY) ?? 'null'); return r?.v === 1 && Array.isArray(r.wins) ? r.wins.filter((w) => w && typeof w.room === 'string' && Number.isFinite(w.at) && Number.isFinite(w.gil)) : []; } catch { return []; } };
const sum = (a) => a.reduce((n, w) => n + w.gil, 0);
/** この端末に残っている勝ち */
export const kiroku = (store = localStorage) => read(store);
/** 台帳から写した分のうち、この端末に無い勝ち */
const hoka = (store, wins) => { try { const l = JSON.parse(store.getItem(HOKA) ?? '[]'); return Array.isArray(l) ? l.filter((x) => Number.isFinite(x?.at) && Number.isFinite(x.gil) && !wins.some((w) => w.room === x.heya)).map((x) => ({ room: x.heya, foe: x.aite, level: x.nanido || undefined, gil: x.gil, at: x.at })) : []; } catch { return []; } };
/** この端末の分と、ほかのブラウザの分。古い順 */
const subete = (store, wins = read(store)) => [...wins, ...hoka(store, wins)].sort((a, b) => a.at - b.at);
/** 台帳の中身を写す。返すのは、数え方(今週の残り、勝った難易度)が変わったか */
export function utsuru(uke, store = localStorage) {
  const ima = () => week(store).left + '/' + [...new Set(subete(store).map((w) => w.foe + ':' + w.level))].sort().join(), mae = ima();
  try { store.setItem(HOKA, JSON.stringify((Array.isArray(uke) ? uke : []).slice(0, 400))); } catch { /* 写せなければ、この端末の分だけで数える */ } return ima() !== mae;
}

/** 連れていった味方の数。1人だけだった頃の記録(ally)も読む */
export const tomoKazu = (r) => (Array.isArray(r?.tomo) ? r.tomo.length : typeof r?.tomo === 'number' ? r.tomo : r?.ally ? 1 : 0);

/** 勝った時に受け取れる額(週の上限を見る前)。tomo は連れていった味方の数。何人連れても、味方と一緒の額は同じ。報酬の無い相手は 0 */
export const rateOf = (foe, tomo, level) => {
  if (!foe?.reward) return 0; const l = foe.levels?.find((x) => x.id === level) ?? foe.levels?.[0];
  return Math.round((tomo ? foe.reward.base : foe.reward.alone ?? foe.reward.base) * (l?.rate ?? 1));
};

/** その難易度の報酬の呪文 { id, name }。1人のキャラがもらえるのは1回だけ。もう受け取ったキャラと、呪文の無い難易度は null */
export function spellOf(foe, level, pcId, store = localStorage) {
  const s = (foe?.levels?.find((x) => x.id === level) ?? foe?.levels?.[0])?.spell;
  return s && !read(store).some((w) => w.pcId === pcId && w.spell?.id === s.id) ? { id: s.id, name: s.name } : null;
}

/** その難易度に挑めるか。表の kagi(先に勝つ難易度)があれば、そこに1度でも勝っている時だけ。味方の人数や、どのキャラで勝ったかは問わない */
export const hiraita = (foe, level, store = localStorage) => hiraitaIn(subete(store), foe, level);
const hiraitaIn = (wins, foe, level) => { const l = foe?.levels ?? [], k = l.find((x) => x.id === level)?.kagi, saki = k && l.find((x) => x.id === k); return !saki || wins.some((w) => w.foe === foe.id && w.level === saki.name); };

/** 今週の合計と、残り */
export function week(store = localStorage, now = Date.now()) {
  const from = weekOf(now), got = sum(subete(store).filter((w) => weekOf(w.at) === from));
  return { from, got, left: Math.max(0, WEEK_CAP - got), cap: WEEK_CAP };
}

/** 勝ちを1つ書き足す。同じ部屋の勝ちは1回だけ数える。返すのは、この勝ちで受け取れる額。shitteru は、そのキャラがもう覚えている呪文の id(ほかの端末で受け取った時など。呪文は出さない)。kimeta は、台帳が決めた額(つながらなかった時は null で、ここで数える) */
export function win(record, foe, store = localStorage, now = Date.now(), shitteru = [], kimeta = null) {
  const wins = read(store), old = wins.find((w) => w.room === record.room);
  if (old) return { gil: old.gil, rate: old.rate ?? old.gil, first: !!old.first, spell: old.spell ?? null, hiraku: old.hiraku ?? null, ...week(store, now) };
  const rate = rateOf(foe, tomoKazu(record), record.level);
  if (!rate) return null;
  const mae = subete(store, wins).filter((w) => w.room !== record.room), gil = Math.min(rate, kimeta ?? week(store, now).left), first = !mae.some((w) => w.foe === record.foe), s = spellOf(foe, record.level, record.pcId, store), spell = s && !shitteru.includes(s.id) ? s : null;
  const keep = weekOf(now) - KEEP_WEEKS * 7 * DAY, w1 = { room: record.room, foe: record.foe, pcId: record.pcId, pcName: record.pcName, tomo: tomoKazu(record), ...(foe.levels?.length > 1 ? { level: (foe.levels.find((x) => x.id === record.level) ?? foe.levels[0]).name } : {}), rate, gil, first, ...(spell ? { spell } : {}), ...(kimeta === null ? {} : { dai: 1 }), at: now };
  const hiraku = foe.levels?.find((l) => l.kagi && !hiraitaIn(mae, foe, l.id) && hiraitaIn([w1], foe, l.id))?.name ?? null; if (hiraku) w1.hiraku = hiraku; wins.push(w1);   // hiraku: この勝ちで挑めるようになった難易度の名前
  // 古い週の細かい記録は要らないが、初めての勝ちかどうかを見るため、相手ごとに1つは残す。呪文をもらった勝ちは、二度渡さないために全部残す。まだキャラシに入れていないギルがある勝ちも残す
  const seen = new Set(), kept = wins.filter((w) => { const only = !seen.has(w.foe); seen.add(w.foe); return only || w.spell || w.hiraku || w.gil > 0 && !w.gilAt || weekOf(w.at) >= keep; });
  try { store.setItem(KEY, JSON.stringify({ v: 1, wins: kept })); } catch { return null; }
  return { gil, rate, first, spell, hiraku, ...week(store, now) };
}

export const gil = (n) => n.toLocaleString('ja-JP') + 'ギル';
/** 結果の画面を見る前に閉じた勝ちを、後から数える。記録(heya.js の listRecords)と相手の表を渡す */
export function pick(records, foes, store = localStorage, now = Date.now()) { for (const r of records) if (r.state === 'win') win(r, foes.find((f) => f.id === r.foe), store, now); }

/** まだキャラシに入れていない勝ち。kind は 'gil' か 'spell'。入れるのは uketori.js */
export const mada = (kind, store = localStorage) => read(store).filter((w) => (kind === 'gil' ? w.gil > 0 && !w.gilAt : w.spell && !w.spellAt));
/** 勝ちの記録に印を付ける: gilAt・spellAt(キャラシに入った時刻)、machi(KPの承認待ち)、n(次に送る取引の番号) */
export function shirusu(room, shirushi, store = localStorage) { const wins = read(store), w = wins.find((x) => x.room === room); if (!w) return; Object.assign(w, shirushi); try { store.setItem(KEY, JSON.stringify({ v: 1, wins })); } catch { /* 印が残らなくても、同じ番号で送るので二重には入らない */ } }
