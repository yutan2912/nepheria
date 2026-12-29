// キャラシを、持ち主が保存した編成プリセットに付け替える。付け替えは、アプリの「付け替える」のボタンが呼ぶ働きを、そのまま借りる(自分で書くと、アプリが変わった時にずれる)。
// アプリは付け替えた後で、装備と刻印の増えた分を最大HPや最大MPに映す。それも、アプリの同じ関数にさせる。ブラウザと Node(味方の札/app.mjs)の両方で動く
import { yomu, presets } from './usumeru.js';

const narabi = (v) => (Array.isArray(v) ? v : []);
/** そろえる。見分け方は seki/mitsukeru.js の物を渡す。答え: (キャラシ, プリセットの番号) → { xml, nuke: 付かなかった物 }。付け替えられなければ null */
export async function sonaeru({ load, cls, obj, fn }) {
  const [sheet, kakoi, jisho, preset, zoukan, waku] = await Promise.all(['sheet', 'kakoi', 'jisho', 'preset', 'zoukan', 'waku'].map(load)); await obj(jisho, 'ready', 'spells', 'items').ready();
  const akeru = fn(sheet, 1, '.parseXml(', '.owner=``'), shimeru = fn(sheet, '.instance.delete(', '.children'), matomeru = fn(sheet, '.toXml(),', 'reason:'), tsutsumu = fn(kakoi, 'finally');
  const Kumi = cls(preset, 'apply', 'overwrite', 'snapshot'), shina = fn(jisho, '.items(),'), jumon = fn(jisho, '.spells(),'), onaji = fn(jisho, 1, 'kind===`found`'), fuyasu = fn(zoukan, 2, 'nepheriaApplied', 'inCombat'), wakuWo = fn(waku, 1, 'engravingSlots', '===0&&');
  return (xml, id) => {
    const p = presets(yomu(xml)).find((x) => x.id === id); if (!p) return null;
    return tsutsumu(() => {
      const g = akeru(xml); if (!g) return null;
      try {
        let r = null, naze = ''; const s = shina();
        Kumi.prototype.apply.call({
          base: { guard: () => g, isKp: () => true, say: (t) => { naze = t; }, afterWrite() {} }, selected: () => p,
          parts: () => ({ af: true, engravings: true, spells: true }), defs: () => Object.values(s), spellCanon: () => onaji(jumon()), spellNameOf: () => (n) => n, result: { set: (v) => { r = v; } },
        });
        if (!r) throw new Error(naze || '付け替えの答えが無い'); wakuWo(g); fuyasu(g, s, { inCombat: false });
        const k = matomeru(g); if (!k?.ok) throw new Error('まとめられない: ' + k?.reason); return { xml: k.xml, nuke: narabi(r.skipped) };
      } finally { shimeru(g); }
    });
  };
}
/** 個人倉庫にしまった物を、持ち物から除く働きをそろえる。どれがしまってあるかの決まりは、アプリの物(箱 こまかい直し/規則/souko.mjs の kkNuku)をそのまま使う。答え: (キャラシ) → 除いたキャラシ */
export async function shimaiNuki({ load, obj, fn }) {
  const [sheet, kakoi, jisho, souko] = await Promise.all(['sheet', 'kakoi', 'jisho', 'souko'].map(load)); await obj(jisho, 'ready', 'spells', 'items').ready();
  const akeru = fn(sheet, 1, '.parseXml(', '.owner=``'), shimeru = fn(sheet, '.instance.delete(', '.children'), matomeru = fn(sheet, '.toXml(),', 'reason:'), tsutsumu = fn(kakoi, 'finally'), shina = fn(jisho, '.items(),'), nuku = souko.kkNuku; if (typeof nuku !== 'function') throw new Error('個人倉庫の働きが見つからない');
  return (xml) => tsutsumu(() => {
    const g = akeru(xml); if (!g) throw new Error('キャラシを開けない');
    try { nuku(g, Object.values(shina())); const k = matomeru(g); if (!k?.ok) throw new Error('まとめられない: ' + k?.reason); return k.xml; } finally { shimeru(g); }
  });
}
/** 公開の辞書(サイトに同梱の物だけ。この端末に足したデータは見ない)で引けるか。答え: { jumon, shina } */
export async function kokai({ load, obj, fn }) {
  const jisho = await load('jisho'), hon = obj(jisho, 'ready', 'bundledSpells', 'bundledItems'), onaji = fn(jisho, 1, 'kind===`found`'); await hon.ready();
  const hiku = (d) => { const f = onaji(Object.fromEntries((Array.isArray(d) ? d : Object.values(d)).map((x) => [x.id, x]))); return (s) => f(s).startsWith('id:'); };
  return { jumon: hiku(hon.bundledSpells()), shina: hiku(hon.bundledItems()) };
}
