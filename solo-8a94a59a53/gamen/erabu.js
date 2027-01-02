// 挑む画面と編成の、中身だけ。見た目は持たない(どの見た目にしても、ここを使う)。
// 自分のキャラはマイキャラクターから、味方は「ほかの参加者が提出したPC」と荷物のNPCから選ぶ。別々の並びで、選ぶ所も別(jibun / mikata)
import { tomoUrl } from './tachie.js';
import AITE from './aite.js';
import * as houshuu from './houshuu.js';
import { bairitsu, kagen, keisu, koudou } from './tsuyosa.js';
import { listRecords, newRoom, writeRecord, readRecord, removeRecord } from '../seki/heya.js';
import { oku, okuJibun } from '../seki/nakama.js';

/** こちらの人数の上限(自分も数える) */
export const NIN_MAX = 4;
/** 招待の席。誰が来るかは、対戦の頁(待合)で決まる。同じ印のまま、部屋の記録に残る */
export const HITO = 'hito';
const LAST = 'nepheria.solo.erabi', PC = 'pc:', MAKASE = 'nepheria.solo.makase';
const read = () => { try { return JSON.parse(localStorage.getItem(LAST) ?? 'null') ?? {}; } catch { return {}; } };
/** 名前を比べる時の形。読み仮名の括弧と空白は無い物として見る */
const hira = (s) => String(s ?? '').normalize('NFKC').replace(/\([^)]*\)\s*$/, '').replace(/\s/g, '');

/** その相手との途中の対戦(一番新しい1つ)。foe を省くと、どの相手でもよい。ids はマイキャラクターに在る id の Set。自分のキャラや相手が無くなった対戦は、開いても始められないので出さない */
/** 途中の対戦か。人を招いて、来るのを待っている部屋(まだ始まっていない)も数える。1日より古い部屋は、もう誰も来ないので数えない */
const tochuu = (r) => r.state === 'playing' || (r.state === 'new' && (r.tomo ?? []).some((t) => t.v === 'hito') && Date.now() - r.createdAt < 864e5);
export const tsuzuki = (ids, foe) => listRecords().find((r) => tochuu(r) && AITE.some((f) => f.id === r.foe && (!foe || f.id === foe)) && [r.pcId, ...(r.pcIds ?? [])].filter(Boolean).every((id) => ids.has(id))) ?? null;

/** 相手、難しさ、自分、人数、味方の1組。人数を選ぶと、その数だけ味方の席(seki)ができ、空いた席は自動で埋まる */
export class Kumi {
  /** 前に選んだ自分のキャラの id */
  static maeno() { return read().pcId ?? null; }
  /** chars: 遊ぶ人のキャラ [{ id, name }]。nakama: ほかの参加者のPC(seki/nakama.js の hoka)。foe: 相手の id(ホームの札から来た時)。無ければ、前に選んだ相手 */
  constructor(chars, nakama = [], foe = null) {
    this.chars = chars; this.nakama = nakama; this.last = read(); this.kunren = { n: 1, hp: 50, phys: 0, magic: 0, ...this.last.kunren };
    this.foe = AITE.find((f) => f.id === (foe ?? this.last.foe)) ?? AITE[0];
    this.ji = this.pc(this.last.pcId)?.id ?? chars[0]?.id ?? null; this.level = this.last.level;
    const l = this.last; this.nin = Number.isInteger(l.nin) ? l.nin : l.ally === null ? 1 : 2;   // 味方が1人だけだった頃の覚え(ally。null は一人)も読む
    this.nozomi = Array.isArray(l.tomo) ? l.tomo : l.ally ? [l.ally] : [];                      // 席ごとの、最後に連れていった味方。人数や相手や自分を替えて戻った時に、ここから戻す
    this.ai = false; try { this.ai = !!sessionStorage.getItem(MAKASE); } catch { /* 覚えていないだけ */ }
    this.soroeru();
  }
  pc(id) { return this.chars.find((c) => c.id === id) ?? null; }
  get isKunren() { return this.foe.kind === 'kunren'; }
  /** 自分のキャラもAIに任せるか。報酬は無く、人を招けない。訓練場には無い */
  get makase() { return this.ai && !this.isKunren; }
  /** 自分で動かすか、AIに任せるかを替える。開いているタブの間だけ覚える(次に開いた時に、知らずに報酬の無い対戦を始めないように) */
  makaseru(v) { this.ai = !!v; try { if (v) sessionStorage.setItem(MAKASE, '1'); else sessionStorage.removeItem(MAKASE); } catch { /* 次の画面で選び直すだけ */ } this.soroeru(); }
  /** 選べる味方。fuda は、ほかの参加者のPCの札(いつの構成か at、NPC設定 npc)。招待の席、相手が連れているNPC、ほかの参加者のPCの順。自分に選んだキャラと同じ人は並べない。訓練場には誰も連れていかない。v を mikata() に渡す */
  mikatachi() {
    if (this.isKunren) return []; const me = hira(this.pc(this.ji)?.name);
    return [...(this.makase ? [] : [{ v: HITO, name: '参加者を招待', hito: true, npc: false, e: null }]), ...(this.foe.allies ?? []).filter((a) => hira(a.name) !== me).map((a) => ({ v: a.id, name: a.name, npc: true, e: tomoUrl(a), kao: a.kao })), ...this.nakama.filter((n) => hira(n.name) !== me).map((n) => ({ v: PC + n.id, name: n.name, npc: false, e: n.e, kao: n.kao, fuda: n }))];
  }
  /** 選べる一番多い人数 */
  get ninMax() { return this.isKunren ? 1 : NIN_MAX; }
  /** 招待の席があるか */
  get shoutai() { return this.seki.includes(HITO); }
  /** その難しさに挑めるか(aite.js の kagi) */
  hiraita(level) { return houshuu.hiraita(this.foe, level); }
  /** 席を埋める。望みの人を先に座らせ、残りの席は並びの先頭から。招待の席は何人分でも置けるが、選んだ時と、ほかに誰もいない時だけ */
  soroeru() {
    const l = this.foe.levels ?? [], m = this.mikatachi().map((x) => x.v), n = Math.max(1, Math.min(this.nin, this.ninMax)) - 1; this.level = (l.find((x) => x.id === this.level && this.hiraita(x.id)) ?? l[0])?.id;
    const nozomi = this.nozomi.slice(0, n).map((v, i, a) => (m.includes(v) && (v === HITO || a.indexOf(v) === i) ? v : null)), nokori = m.filter((v) => v !== HITO && !nozomi.includes(v));
    this.seki = Array.from({ length: n }, (_, i) => nozomi[i] ?? nokori.shift() ?? (this.makase ? null : HITO)).filter(Boolean);
  }
  /** 相手を替える */
  aite(id) { this.foe = AITE.find((f) => f.id === id) ?? this.foe; this.soroeru(); }
  /** 自分のキャラを選ぶ */
  jibun(id) { if (this.pc(id)) { this.ji = id; this.soroeru(); } }
  /** 何人で行くか(自分も数える) */
  ninzuu(n) { if (this.isKunren || !Number.isInteger(n)) return; this.nin = Math.max(1, Math.min(n, this.ninMax)); this.soroeru(); }
  /** i 番目の席(0から)に座る人を選ぶ。ほかの席に居る人を選んだら、席を取り替える */
  mikata(i, v) {
    if (!(i in this.seki) || !this.mikatachi().some((x) => x.v === v)) return; const s = [...this.seki], j = v === HITO ? -1 : s.indexOf(v);
    if (j >= 0) s[j] = s[i]; s[i] = v; this.nozomi = [...s, ...this.nozomi.slice(s.length)]; this.soroeru();
  }
  get yoshi() { return !!this.pc(this.ji); }
  /** 遅れて届いた、味方の新しい並びに替える。もう席に居る人は、並びから消えていても残す(画面に立っている人が、黙って居なくならないように) */
  okure(l) { this.nakama = [...l, ...this.nakama.filter((x) => this.seki.includes(PC + x.id) && !l.some((y) => y.id === x.id))]; }
  /** 今の味方の並び。一人なら空 */
  get tomo() { const m = this.mikatachi(); return this.seki.map((v) => m.find((x) => x.v === v)); }
  get nanido() { const l = this.foe.levels ?? []; return l.find((x) => x.id === this.level) ?? l[0] ?? null; }

  /** 勝った時に受け取れる額と、初めての勝利でもらえる呪文。報酬の無い相手と、AIに任せる対戦は null。left は今週あと受け取れる額 */
  houshuu() {
    if (this.makase) return null;
    const rate = houshuu.rateOf(this.foe, this.seki.length, this.level); if (!rate) return null; const w = houshuu.week();
    return { gil: Math.min(rate, w.left), rate, left: w.left, got: w.got, cap: w.cap, spell: this.ji ? houshuu.spellOf(this.foe, this.level, this.ji) : null };
  }
  /** 報酬の表。[{ level, name, alone, base }]。alone は一人、base は味方と一緒の額 */
  hyou() { return this.foe.reward ? (this.foe.levels ?? [{ id: undefined, name: '' }]).map((l) => ({ level: l.id, name: l.name, alone: houshuu.rateOf(this.foe, 0, l.id), base: houshuu.rateOf(this.foe, 1, l.id), spell: l.spell?.name ?? '' })) : []; }
  /** 体力に掛かる数。mina: 自分と味方の倍率、saitei: 自分の体力の下限(0 は無し)、aite: 相手の倍率(先頭の難しさと比べた数)、kou: 相手の行動権の数 */
  tairyoku({ seki = this.seki, level = this.level } = {}) {
    if (this.isKunren) return null; const all = 1 + seki.length, l = this.foe.levels ?? [];
    const n = { pcs: 1 + seki.filter((v) => v === HITO || v.startsWith(PC)).length, all }; return { mina: bairitsu(n), saitei: kagen(all), aite: keisu(l.find((x) => x.id === level)?.hp, n) / keisu(l[0]?.hp, n), kou: koudou(all, this.foe.koudou) };
  }

  /** 今の選びを覚える。編成の画面に出ている間に読み込み直しても、同じ組から続けられる。書けない時は例外 */
  oboeru() {
    localStorage.setItem(LAST, JSON.stringify({ foe: this.foe.id, pcId: this.pc(this.ji)?.id, nin: this.nin, tomo: [...this.seki, ...this.nozomi.slice(this.seki.length)], level: this.level ?? this.last.level, kunren: this.kunren }));
  }

  /** 始める。返すのは部屋の名。自分がいなければ null、この端末に保存できなければ例外。jibun: AIに任せる時の、自分の写し(seki/utsushi.js の jibunNo) */
  hajimeru(jibun = null) {
    const me = this.pc(this.ji); if (!me) return null; const room = newRoom(); this.nozomi = [...this.seki, ...this.nozomi.slice(this.seki.length)];
    this.oboeru();
    writeRecord({ v: 1, room, foe: this.foe.id, pcId: me.id, pcName: me.name, tomo: this.tomo.map(({ v, name, hito, fuda }) => ({ v, name: hito ? '' : name, ...(fuda?.xml && fuda.moto ? { moto: fuda.moto } : {}) })), ...(this.level ? { level: this.level } : {}), ...(this.isKunren ? { kunren: { ...this.kunren } } : {}), ...(this.makase ? { makase: true } : {}), createdAt: Date.now(), state: 'new', round: 0 });
    try { if (!readRecord(room)) throw new Error('記録を保存できない'); oku(room, this.tomo.map((x) => x?.fuda)); if (this.makase) okuJibun(room, jibun); } catch (e) { removeRecord(room); throw e; } // writeRecord は、書けなくても黙って戻る
    return room;
  }
}
