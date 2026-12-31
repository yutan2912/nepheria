// 置く呪文と起動の見分け。場に物を置いて、置くマスを自分で選ぶ物を、定義の形だけで見分ける(名前では分けないので、同じ形の新しい呪文も同じに扱う)。
// 置くマスを選ぶ所は okiba.js、行動原理の「どこに置くか」は genri.js。編集の画面(site/gamen/genri-ran.js)も読むので、重い物を読み込まない。
import { rangeOf } from './spec.js';

const narabi = (v) => (Array.isArray(v) ? v : v ? [v] : []);
/** その手順を受けた者の、得(1)か損(-1)か。どちらでもなければ 0 */
export function yoshi(l) {
  let z = 0; for (const e of narabi(l)) {
    if (!e || typeof e !== 'object') continue; if (e.type === 'damage' || e.type === 'status' || e.type === 'effect' && e.kind === 'debuff') return -1;
    if (e.type === 'heal' || e.type === 'barrier' || e.type === 'mp' && e.delta > 0 || e.type === 'resist' && e.delta < 0 || e.type === 'effect' && e.kind === 'buff') z = 1;
    for (const k of ['then', 'steps', 'do', 'effect']) { const v = yoshi(e[k]); if (v < 0) return -1; z = Math.max(z, v); }
  } return z;
}
const memo = new WeakMap();
/** 置く物の働き。置く物でないか、置くマスを選ばない物(自分や相手の足元に出来る物)は null。
 *   toku   得をする人: 'ji' 唱えた本人 / 'mikata' 味方みな / null。 itsu いつ得をするか: 'hajime' ターンの始めに中に居る時 / 'hairu' 入った時 / 'naka' 中に居る間
 *   komaru 敵が困る時: 'naka' 中に居る間 / 'hairu' 入った時 / null。 kabe 道をふさぐ物か。どれでもない物(術者の代わりの起点になる物など)は、みな空
 *   na     置いた場所の名前(潮溜まりなど)。場所でない物は空。 r 置いたマスから効く所までの広さ(置いたマスだけなら 0)。 aki 空いたマスにだけ置くか。 hen 選んだマスを角にして置く、四角の1辺(渦)。 bara 離れたマスに分けて置く物か(窓、石柱) */
export function okuOf(d) {
  const kagi = Array.isArray(d?.effect) ? d.effect : d; if (!kagi || typeof kagi !== 'object') return null; let o = memo.get(kagi); if (o !== undefined) return o;
  o = { toku: null, itsu: null, komaru: null, kabe: false, na: '', r: 0, aki: false, hen: 1, bara: false }; let aru = false; const size = Number(d.area?.size) || 0, bun = `${d.effectText ?? ''}${d.uniqueEffectText ?? ''}`;
  const miru = (e) => {
    if (!e || typeof e !== 'object') return; if (Array.isArray(e)) { e.forEach(miru); return; }
    switch (e.type) {
      case 'placeZone': if (e.centerOnOwner || e.atActors) break; aru = true; o.na = e.name ?? ''; if (e.pick?.free) o.aki = true; if (e.hitMod?.percent < 0) { o.toku = 'mikata'; o.itsu = 'naka'; } else o.komaru = e.entry ? 'hairu' : 'naka'; break;
      case 'placeVortex': aru = o.aki = true; o.komaru = 'hairu'; o.hen = Number(e.size) || 1; break;
      case 'placeAura': aru = true; o.r = Number(e.radius) || size; if (e.allyDamageReduce > 0) { o.toku = 'mikata'; o.itsu = 'naka'; } if (e.hostileAttackMod < 0) o.komaru = 'naka'; break;
      case 'placeStructure': case 'placeBlock': aru = o.aki = o.kabe = true; break;
      case 'placeConstructs': aru = o.aki = true; o.bara = (e.max ?? 1) > 1; if (!/起点/.test(bun)) o.kabe = true; break; // 呪文の起点になる構成体(《影武者》)は、壁として使わない
      case 'placeWindows': aru = o.aki = o.bara = true; break;
      case 'placeField': aru = true; if (e.emptyCell) o.aki = true; o.r = Number(e.size ?? size) || 0; for (const t of narabi(e.triggers)) { const y = yoshi(t.effect), n = /enter/.test(String(t.on)) ? 'hairu' : 'naka'; if (y > 0 && t.who !== 'hostile') { o.toku = 'mikata'; o.itsu = n; } if (y < 0 && t.who !== 'ally') o.komaru = n; } break;
      default: for (const t of [e, ...narabi(e.triggers)]) { const q = /near-cell:\{pos\}:(\d+(?:\.\d+)?)/.exec(String(t?.condition ?? '')); if (!q) continue; aru = o.aki = true; o.r = Number(q[1]); if (yoshi(t.do ?? t.effect ?? t.steps) < 0) o.komaru = 'naka'; else { o.toku = 'ji'; o.itsu = t.on === 'turn-start' ? 'hajime' : 'naka'; } }
        if (e.aura?.anchor === 'cell') aru = o.aki = true;
    }
    for (const k of ['then', 'else', 'do', 'steps', 'effect', 'onSuccess', 'onFail']) if (e[k] && typeof e[k] === 'object') miru(e[k]);
  };
  miru(d.effect); for (const m of narabi(d.modes)) miru(m?.effect); if (!aru) o = null; memo.set(kagi, o); return o;
}
/** 置くマスを、行動原理で決められる物か。自分から伸びる線のように、向きだけを選ぶ物は入れない */
const erabu = (d) => okuOf(d) && rangeOf(d) !== null;
/** 行動原理で起点(自分・敵・味方)だけを選んで、何マス以内かを書いていない時の数。起点の人が、効く広さの中に入る所。広さが無くて人の居るマスにも置ける物(《一滴の宣戦》など)は 0、つまり起点の人の居るマス。
 *  この欄が無かった頃の「《一滴の宣戦》を自分に唱える」は、自分の足元に置いていた。潮溜まりの上に居る時だけ強くなる呪文(《シュティリス》《リクリース》)のための原理なので、隣に置くと意味が無くなる。置く物でなければ null */
export const okuMade = (d) => { if (!erabu(d)) return null; const o = okuOf(d); return Math.max(o.aki ? 1 : 0, o.r); };
/** 何マス以内かの、選べる一番小さい数と大きい数(大きい方は、その呪文の射程)。置く物でなければ null */
export const okuHaba = (d) => (erabu(d) ? [okuOf(d).aki ? 1 : 0, Math.max(1, okuMade(d), Math.min(30, rangeOf(d)))] : null);
