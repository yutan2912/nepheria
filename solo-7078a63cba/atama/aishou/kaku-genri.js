const jo = (k, h, v, n) => ({ k, h, ...(v == null ? {} : { v }), ...(n == null ? {} : { n }) }), tsuku = (dare, n, v = 1) => jo(dare + '.tsuki', 'ge', v, n), tsukanai = (dare, n) => jo(dare + '.tsuki', 'nai', null, n);
const nerawareta = (n) => jo('wa.dare', 'aru', null, n), kizu = (v) => jo('wa.kizu', 'ge', v), taoreru = jo('wa.taoreru', 'aru'), kaisen = jo('kaisen', 'aru'), ken = jo('me.ken', 'aru'), mada = jo('teki.ato', 'aru');
const ju = (n, to = 'auto', jun, x) => ({ k: 'ju', n, to, ...(jun ? { jun } : {}), ...(x == null ? {} : { x }) }), shu = (n, to = 'auto', jun) => ({ k: 'shu', n, to, ...(jun ? { jun } : {}) }), no = (n, to = 'auto') => ({ k: 'no', n, to }), bu = { k: 'bu', to: 'auto' };
const nokosu = (v) => ({ k: 'mp', v }), yoyuu = (v) => ({ k: 'yoyuu', v }), todoku = (n) => ({ k: 'todoku', ...(n ? { n } : {}) }), yoru = (v) => ({ k: 'yoru', v }), hanareru = (v) => ({ k: 'hanareru', v }), soba = (v, jun = 'abunai') => ({ k: 'soba', to: 'ally', jun, v });
const g = (id, moshi, suru, tsuyo) => ({ id, on: true, moshi, suru, tsuyo });
const kw = (d, t) => (d?.keywords ?? []).some((k) => String(k?.name ?? k).startsWith(t)), naka = (d, ...t) => { const j = JSON.stringify([d?.effect ?? [], d?.snipe ?? 0]); return t.every((x) => j.includes(x)); };
const mpOf = (d, v) => (typeof d?.mp === 'number' ? d.mp : v), masuOf = (d, v) => { const n = parseInt(d?.range, 10); return Number.isFinite(n) ? n : v; };
const mpKuru = (d) => Math.max(0, ...(d?.effect ?? []).filter((e) => e?.type === 'mp' && /^(caster|self)$/.test(e.target)).map((e) => parseInt(e.delta, 10) || 0));
const mada1 = (p) => [...(mpKuru(p) > p.mp ? [jo('ju.kono', 'nai', null, p.id), jo('me.haraiT', 'le', 7)] : [jo('me.haraiT', 'le', harauHp(p) - 1)]), jo('ju.tsukaeru', 'aru', null, p.id), jo('me.hp', 'ge', harauHp(p) + 8)];
const suguni = (d) => kw(d, '刹那') && !d.castLimit && !kw(d, 'クールダウン');
const xMin = (d) => (d?.extraCost?.hpExpr === 'X' ? d.x?.min ?? 1 : 0), harauHp = (d) => (d?.extraCost?.hp ?? 0) + xMin(d);
const E = {
  harau: (M) => M.motsu.filter((d) => suguni(d) && harauHp(d) > 0 && !naka(d, '宇宙の蜜酒')).sort((a, b) => (mpKuru(b) > b.mp) - (mpKuru(a) > a.mp) || harauHp(b) - harauHp(a)),
  haraiKizu: (M) => M.motsu.filter((d) => naka(d, 'hpPaidTurn', '"damage"')),
  suguTsukeru: (M, n) => M.motsu.find((d) => suguni(d) && naka(d, n) && !naka(d, '"damage"')) ?? null,
  shukketsuKuu: (M) => M.motsu.filter((d) => naka(d, '出血', '"damage"') && !suguni(d) && /\[出血\]の(数|値)|\[出血\](1|を)[^。]*(につき|消|取り除)|対象の\[出血\]/.test(d.effectText ?? '')),
  id: (M, ...ids) => M.motsu.find((d) => ids.includes(d.id)) ?? null,
  shina: (M, r) => (M.shina ?? []).some((n) => r.test(n)),
};
export const KAKU_GENRI = [
  { kaku: 'surging-veins', kawari: ['sakamaku'], au: (d) => naka(d, 'hpPaidTurn', '"damage"'), wake: '先にHPを払う物を使い切ってから撃つ。払える間は、払う前に撃たない。次のターンにも払えるよう、HPと術式抵抗を残して終える', genri: (id, d, M) => { const [p, q] = E.harau(M); return [
    ...(p ? [g('k-sakamaku-1', mada1(p), ju(id), 0), g('k-sakamaku-2', [jo('me.haraiT', 'le', 3), jo('ju.tsukaeru', 'aru', null, id), jo('me.hp', 'ge', harauHp(p) + 8), jo('me.yoyuu', 'ge', 3)], ju(p.id), 2)] : []),
    g('k-sakamaku-3', [jo('me.haraiT', 'ge', 4)], ju(id, 'foe', 'toru'), 2),
    ...(q ? [g('k-sakamaku-4', [jo('me.haraiT', 'ge', 1), jo('me.haraiT', 'le', 5), jo('me.hp', 'ge', harauHp(q) + 8), jo('me.yoyuu', 'ge', 4)], ju(q.id), 2)] : []),
    g('k-sakamaku-5', [], todoku(id), 2),
    g('k-sakamaku-6', [jo('me.hp', 'ge', 8)], yoyuu(3), 2),
  ]; } },
  { kaku: 'execution-by-blood-seal', kawari: ['hiiro'], wake: '5ターン目の終わりまでに、払ったHPの合計を10にする。6ターン目に、HPを5払ってすぐ撃つ。その間は限界詠唱をせず、5ターン目の終わりに撃つ分のMPと術式抵抗を残して、届く所に立つ', genri: (id, d, M) => { const t = E.harau(M).find((x) => mpKuru(x) >= mpOf(d, 6)), n = t ? t.mp : mpOf(d, 6), ikkai = jo('ju.kaisuu', 'eq', 0, id); return [
    g('k-dantou-1', [jo('me.harai', 'le', 9), jo('me.hpr', 'ge', 50), jo('round', 'le', 5)], { k: 'harau', v: 10, by: 5 }, 3),
    g('k-dantou-2', [jo('round', 'ge', 6), jo('me.harai', 'ge', 10), ikkai, jo('me.hp', 'ge', 12)], ju(id, 'foe', 'toru', 'max'), 3),
    g('k-dantou-3', [jo('round', 'ge', 6), jo('me.harai', 'ge', 10), ikkai], ju(id, 'foe', 'toru'), 3),
    g('k-dantou-4', [jo('round', 'ge', 3), jo('round', 'le', 6), ikkai, jo('teki.taoseru', 'nai')], { k: 'gen' }, 0),
    g('k-dantou-5', [jo('round', 'eq', 5), ikkai], nokosu(n), 3),
    g('k-dantou-6', [jo('round', 'eq', 5), ikkai], yoyuu(t ? 4 : 2), 2),
    g('k-dantou-7', [jo('round', 'eq', 5), ikkai], yoru(masuOf(d, 8) + M.aruki), 2),
    g('k-dantou-8', [jo('round', 'ge', 6), jo('me.harai', 'le', 9), ikkai, jo('me.hpr', 'ge', 50)], { k: 'harau', v: 10, by: 8 }, 2),
  ]; } },
  { kaku: 'pomegranate-shell', kawari: ['zakuro'], wake: '敵の隣に立って狙わせ、HPを3払って受ける。敵より先に動く人は、敵が動くまで行動権を取っておく。HPが6より少ない時は払わない', genri: (id, d, M) => { const p = E.suguTsukeru(M, '出血'), oo = M.motsu.find((x) => kw(x, '消尽') && naka(x, '"damage"')); return [
    g('k-zakuro-1', [nerawareta('me'), taoreru], ju(id, 'me', null, 'max'), 3),
    g('k-zakuro-2', [nerawareta('me'), kizu(4), jo('me.hp', 'ge', 6)], ju(id, 'me', null, 'max'), 3),
    ...(p ? [g('k-zakuro-7', [mada, tsukanai('teki', '出血'), jo('me.hp', 'ge', harauHp(p) + 8)], ju(p.id, 'foe', 'toru'), 2)] : []),
    g('k-zakuro-3', [mada, jo('teki.kyori', 'le', 3), jo('me.hp', 'ge', 6), jo('teki.taoseru', 'nai'), ...(oo ? [jo('ju.tsukaeru', 'nai', null, oo.id)] : [])], { k: 'kou', to: 'auto' }, 0),
    g('k-zakuro-4', [jo('me.hpr', 'ge', 40)], yoru(1), 3),
    g('k-zakuro-5', [jo('teki.kyori', 'le', 5), jo('me.hp', 'ge', 6)], nokosu(mpOf(d, 2)), 3),
    g('k-zakuro-6', [jo('me.hp', 'le', 5), nerawareta('me'), jo('wa.taoreru', 'nai')], ju(id, 'me'), 0),
  ]; } },
  { kaku: 'chalice-of-usurpation', kawari: ['sandatsu'], wake: '出血を先に付けて、同じターンに撃つ。HPが減っている時ほど、この呪文を選ぶ。出血の無い敵には撃たない', genri: (id, d, M) => { const p = E.suguTsukeru(M, '出血'); return [
    g('k-sandatsu-1', [tsukanai('teki', '出血')], ju(id), 0),
    ...(p ? [g('k-sandatsu-2', [tsukanai('teki', '出血'), jo('ju.tsukaeru', 'aru', null, id), jo('me.mp', 'ge', p.mp + mpOf(d, 4)), jo('me.yoyuu', 'ge', 3)], ju(p.id, 'foe', 'toru'), 2)] : []),
    g('k-sandatsu-3', [tsuku('teki', '出血', 3), jo('me.hpr', 'le', 60)], ju(id, 'foe', 'toru'), 3),
    g('k-sandatsu-4', [tsuku('teki', '出血', 3)], ju(id, 'foe', 'toru'), 2),
    ...(p ? [g('k-sandatsu-5', [jo('me.hp', 'le', 8)], nokosu(p.mp + mpOf(d, 4)), 2)] : []),
  ]; } },
  { kaku: 'dripping-edge', kawari: [], wake: '敵がこのラウンドにまだ動いていない時に、出血を重ねておく。敵が動くたびに傷が開く。敵が動いた後は、出血のために撃たない', genri: (id, d, M) => { const p = E.suguTsukeru(M, '出血'); return [
    ...(p ? [g('k-sakizuke-1', [mada, tsukanai('teki', '出血'), jo('me.hp', 'ge', harauHp(p) + 8)], ju(p.id, 'foe', 'toru'), 2)] : []),
    g('k-sakizuke-2', [mada, jo('me.hpr', 'ge', 50)], ju(id, 'foe', 'toru', 'max'), 2),
    g('k-sakizuke-3', [kaisen], ju(id), 0),
  ]; } },
  { kaku: 'jr-juodas-debesis', kawari: [], wake: '帯電を2以上付けてから撃つ。5ターン目からはMPが12あれば《スーリマス》を先に撃つので、4ターン目の終わりに12残す', genri: (id, d, M) => { const p = E.suguTsukeru(M, '帯電'), S = M.motsu.find((x) => x.mp >= 10 && kw(x, '凝集') && naka(x, '帯電')), R = S ? (parseInt(/凝集[(（](\d+)/.exec((S.keywords ?? []).map((k) => k?.name ?? k).join(','))?.[1], 10) || 4) : 0; return [
    ...(S ? [g('k-yuodasu-1', [jo('round', 'ge', R + 1), jo('me.mp', 'ge', S.mp)], ju(S.id, 'foe', 'toru'), 2), g('k-yuodasu-2', [jo('round', 'eq', R), jo('ju.kaisuu', 'eq', 0, S.id), jo('teki.taoseru', 'nai')], nokosu(S.mp), 2)] : []),
    g('k-yuodasu-3', [tsuku('teki', '帯電', 2)], ju(id, 'foe', 'toru'), 2),
    ...(p ? [g('k-yuodasu-4', [tsuku('teki', '帯電', 1), jo('ju.tsukaeru', 'aru', null, id), jo('me.mp', 'ge', p.mp + mpOf(d, 5)), jo('teki.kyori', 'le', masuOf(p, 4))], ju(p.id), 2)] : []),
    g('k-yuodasu-5', [], todoku(id), 2),
  ]; } },
  { kaku: 'jr-single-glint', kawari: [], wake: '帯電が2以上付いた敵へ撃つ。MPが9あれば、続けてもう1回撃てる', genri: (id) => [
    g('k-hitohira-1', [tsuku('teki', '帯電', 2)], ju(id, 'foe', 'toru'), 2),
    g('k-hitohira-2', [], todoku(id), 2),
  ] },
  { kaku: 'tidecall-earring', shina: /潮鳴りの耳飾り/, kawari: [], wake: '帯電の付いた敵の6マス以内に入ってから、術式抵抗を戻す。殴れる距離なら、行動権の要る回復より殴る方を先にする', genri: (id, d, M) => [
    ...M.motsu.filter((x) => suguni(x) && /術式抵抗を\d+回復/.test(x.effectText ?? '') && !/味方/.test(x.target ?? '')).slice(0, 2).map((x, i) => g(`k-shionari-1${'ab'[i]}`, [tsuku('teki', '帯電', 2), jo('teki.kyori', 'le', 6), jo('me.yoyuu', 'le', 8)], ju(x.id, 'me'), 2)),
    g('k-shionari-4', [tsuku('teki', '帯電', 2), jo('teki.kyori', 'le', 6), jo('teki.kyori', 'ge', 3), jo('me.mpr', 'le', 70)], shu('teikou', 'me'), 2),
    g('k-shionari-2', [tsuku('teki', '帯電', 2), jo('teki.kyori', 'ge', 7), jo('me.aruita', 'nai'), jo('me.mp', 'ge', 5)], shu('teikou', 'me'), 0),
    g('k-shionari-3', [tsuku('teki', '帯電', 2)], yoru(6), 2),
  ] },
  { kaku: 'jr-stilis', kawari: [], wake: 'MPが半分より減って、敵を殴れない距離の時に唱える。唱える分のMP5は、離れて戦っている間だけ残して終える', genri: (id, d) => [
    g('k-mizu-1', [jo('me.mpr', 'le', 50), jo('teki.kyori', 'ge', 3)], ju(id, 'me'), 2),
    g('k-mizu-2', [jo('me.mpr', 'ge', 70)], ju(id, 'me'), 0),
    g('k-mizu-3', [jo('teki.kyori', 'ge', 3)], nokosu(mpOf(d, 5)), 2),
  ] },
  { kaku: 'brule', kawari: [], wake: '2ターン続けて撃てる時に始め、燃焼が残っているうちに重ねる。行動権の要らない《火に油》は、MPも術式抵抗も余っているターンにだけ足す', genri: (id, d, M) => { const p = E.suguTsukeru(M, '燃焼'); return [
    ...(p ? [g('k-buryure-1', [tsuku('teki', '燃焼', 1), jo('me.mpr', 'ge', 80), jo('me.yoyuu', 'ge', 5)], ju(p.id, 'foe'), 2), g('k-buryure-5', [jo('me.mpr', 'le', 79)], ju(p.id, 'foe'), 0)] : []),
    g('k-buryure-4', [tsuku('teki', '燃焼', 1), jo('me.mp', 'ge', mpOf(d, 2))], ju(id, 'foe', 'toru'), 2),
    g('k-buryure-2', [tsukanai('teki', '燃焼'), jo('me.mp', 'ge', 2 * mpOf(d, 2)), jo('me.yoyuu', 'ge', 2)], ju(id, 'foe', 'toru'), 2),
    g('k-buryure-3', [kaisen], ju(id), 0),
  ]; } },
  { kaku: 'wildfire-throng', kawari: [], au: (d) => naka(d, '炎上') && /範囲内/.test(d.effectText ?? '') && d.mp >= 4, wake: '敵が2人以上、範囲に入る時に撃つ。1人には撃たない', genri: (id) => [
    g(`k-yakiuchi-${id}-1`, [jo('teki.nin', 'ge', 2)], ju(id), 2),
    g(`k-yakiuchi-${id}-2`, [jo('teki.nin', 'le', 1)], ju(id), 0),
  ] },
  { kaku: 'running-volley', kawari: ['rensha'], au: (d) => naka(d, '"volley"'), wake: '励鋒を自分に付けてから撃ち、撃った後は離れて終える。撃てる間は、行動権の要る付与を唱えない。MPが足りなくなったら、すぐ戻す', genri: (id, d, M) => { const f = M.motsu.filter((x) => !suguni(x) && naka(x, 'Enchant') && x.id !== id).slice(0, 2); return [
    ...(E.shina(M, /強化刻印|シュトラール/) ? [g('k-renkyuu-1', [tsukanai('me', '励鋒'), jo('ju.tsukaeru', 'aru', null, id)], no('励鋒の付与', 'me'), 2)] : []),
    g('k-renkyuu-2', [jo('me.mp', 'ge', mpOf(d, 5)), jo('me.yoyuu', 'ge', 2)], ju(id), 2),
    ...f.map((x, i) => g(`k-renkyuu-3${'ab'[i]}`, [jo('round', 'ge', 2), jo('ju.tsukaeru', 'aru', null, id), ken], ju(x.id), 0)),
    g('k-renkyuu-4', [jo('me.mp', 'le', mpOf(d, 5) - 1)], shu('mp', 'me'), 2),
    g('k-renkyuu-5', [], hanareru(8), 2),
  ]; } },
  { kaku: 'am-pc-marcato', kawari: [], wake: '敵の隣で、行動権が残っている時に唱え、すぐ近接で殴る。殴れないターンには唱えない', genri: (id, d, M) => { const i = E.id(M, 'lightning-stride'); return [
    g('k-marukaato-1', [tsuku('me', 'マルカート')], bu, 3),
    g('k-marukaato-2', [jo('teki.kyori', 'le', 2), ken, jo('me.yoyuu', 'ge', 2)], ju(id, 'me'), 2),
    g('k-marukaato-3', [jo('me.ken', 'nai')], ju(id, 'me'), 0),
    g('k-marukaato-4', [jo('teki.kyori', 'ge', 4)], ju(id, 'me'), 0),
    ...(i ? [g('k-marukaato-5', [tsuku('me', 'マルカート'), ken], ju(i.id), 0)] : []),
  ]; } },
  { kaku: 'jr-tempest-veins', kawari: ['chishio'], wake: '開戦前に唱え、切れるまで毎ターン殴る。切れたら、敵に届かないターンにだけ唱え直す', genri: (id, d) => [
    g('k-boufuu-1', [kaisen], ju(id, 'me'), 3),
    g('k-boufuu-2', [tsuku('me', '時化の血')], bu, 2),
    g('k-boufuu-3', [tsukanai('me', '時化の血'), jo('teki.kyori', 'ge', 7), jo('me.mp', 'ge', mpOf(d, 6) + 2)], ju(id, 'me'), 2),
    g('k-boufuu-4', [jo('teki.kyori', 'le', 6), ken], ju(id, 'me'), 0),
  ] },
  { kaku: 'kokuin:簡易接触起動刻印:閃結', shina: /閃結/, kawari: [], wake: '先に近接を当て、もらった行動権で2MPの回復を唱える。殴る前に、回復で行動権を使わない', genri: (id, d, M) => { const l = M.motsu.filter((x) => x.mp <= 2 && !suguni(x) && !kw(x, '瞬唱') && mpKuru(x) > x.mp).slice(0, 2); return [
    g('k-senketsu-1', [jo('teki.kyori', 'le', 2), ken], bu, 2),
    ...l.map((x, i) => g(`k-senketsu-2${'ab'[i]}`, [jo('teki.kyori', 'le', 5), ken, jo('me.mp', 'ge', 2)], ju(x.id, 'me'), 0)),
    ...(l.length ? [g('k-senketsu-3', [], nokosu(2), 2)] : []),
    g('k-senketsu-4', [jo('me.hpr', 'ge', 40)], yoru(1), 2),
  ]; } },
  { kaku: 'clavo', kawari: [], wake: '楔標の付いた敵へ、殴れないターンに撃つ。楔標が無い敵には撃たない', genri: (id) => [
    g('k-kurabo-1', [tsukanai('teki', '楔標')], ju(id), 0),
    g('k-kurabo-2', [tsuku('teki', '楔標'), jo('teki.kyori', 'ge', 3)], ju(id, 'foe'), 2),
  ] },
  { kaku: 'animo', kawari: ['animo'], wake: '励鋒の無い、前で殴る味方へ渡す。武器の味方がみんな励鋒を持っている時は、これから殴る味方に重ねてよい(計算で得な時だけ)。開戦前には重ねない', genri: (id, d, M) => [
    g('k-animo-1', [kaisen, tsuku('mi', '励鋒')], ju(id, 'ally'), 0),
    g('k-animo-2', [jo('mi.ushiro', 'nai'), tsukanai('mi', '励鋒'), jo('mi.kyori', 'le', masuOf(d, 8) + M.aruki)], ju(id, 'ally', 'chikai'), 2),
    g('k-animo-3', [kaisen, jo('mi.ushiro', 'nai'), tsukanai('mi', '励鋒')], ju(id, 'ally'), 2),
    g('k-animo-4', [jo('mi.ushiro', 'nai')], soba(masuOf(d, 8), 'chikai'), 2),
  ] },
  { kaku: 'body-warp-of-gorgoroth', kawari: [], wake: '前で殴る味方の3マス以内に入って渡す。切れたら渡し直す。もう付いている味方へは渡さない', genri: (id, d, M) => [
    g('k-wappu-1', [tsuku('mi', 'ボディ・ワープ')], ju(id, 'ally'), 0),
    g('k-wappu-2', [kaisen, jo('mi.ushiro', 'nai')], ju(id, 'ally'), 3),
    g('k-wappu-3', [jo('mi.ushiro', 'nai'), tsukanai('mi', 'ボディ・ワープ'), jo('me.hp', 'ge', 8), jo('mi.kyori', 'le', masuOf(d, 3) + M.aruki)], ju(id, 'ally', 'chikai'), 2),
    g('k-wappu-4', [jo('mi.ushiro', 'nai'), tsukanai('mi', 'ボディ・ワープ'), jo('me.mp', 'ge', mpOf(d, 5))], soba(masuOf(d, 3), 'chikai'), 2),
  ] },
  { kaku: 'yg-gilded-fury', kawari: [], wake: '何本も撃つ味方の武器へ付ける。HPの減った味方と、もう付いている味方へは付けない', genri: (id) => [
    g('k-yasha-1', [tsuku('mi', '金色夜叉')], ju(id, 'ally'), 0),
    g('k-yasha-2', [jo('mi.hpr', 'le', 50), jo('teki.hpr', 'ge', 30)], ju(id, 'ally'), 0),
    g('k-yasha-3', [jo('mi.ushiro', 'aru'), tsukanai('mi', '金色夜叉'), jo('mi.hpr', 'ge', 51)], ju(id, 'ally'), 2),
  ] },
  { kaku: 'am-pc-scordatura', kawari: ['choushi'], wake: '武器で殴る味方が2人以上いる間、切らさず付ける。自分が撃つためだけには唱えない', genri: (id, d, M) => [
    g('k-sukoruda-1', [tsukanai('teki', '不調和'), jo('mikata.nin', 'ge', 2), jo('teki.kyori', 'le', masuOf(d, 6) + M.aruki), jo('me.yoyuu', 'ge', 3)], ju(id, 'foe', 'chikai'), 2),
    g('k-sukoruda-2', [tsuku('teki', '不調和')], ju(id, 'foe'), 0),
    g('k-sukoruda-3', [jo('mikata.nin', 'le', 1)], ju(id), 0),
  ] },
  { kaku: 'eternal-sniper', kawari: [], wake: '歩いて離れてから撃つ。5マスより近い所からは、歩く前に撃たない', genri: () => [
    g('k-kuon-1', [tsuku('me', '久遠の狙撃'), jo('teki.kyori', 'le', 5), jo('me.aruita', 'nai'), jo('teki.taoseru', 'nai')], shu('kougeki'), 0),
    g('k-kuon-2', [tsuku('me', '久遠の狙撃'), jo('teki.kyori', 'le', 6)], { k: 'surinuke' }, 2),
  ] },
  { kaku: 'marked-feather', kawari: ['hashi'], au: (d) => !!d?.snipe && masuOf(d, 0) >= 8, wake: '射程の端まで下がってから撃つ。近い所からは撃たない', genri: (id, d) => { const r = masuOf(d, 10); return [
    g(`k-shiraha-${id}-1`, [jo('teki.kyori', 'le', r - 3)], ju(id), 0),
    g(`k-shiraha-${id}-2`, [jo('teki.kyori', 'ge', r - 2)], ju(id, 'foe', 'toru'), 2),
    g(`k-shiraha-${id}-3`, [], hanareru(r - 2), 2),
  ]; } },
  { kaku: 'frame-of-the-void', shina: /虚空の窓枠/, kawari: [], wake: '窓から撃つ手が頭脳の候補に入るまで、窓は開けない', genri: () => [g('k-mado-1', [], no('窓開け'), 0)], ato: () => [g('k-mado-2', [jo('teki.kyori', 'ge', 15), jo('teki.kyori', 'le', 17), jo('me.mp', 'ge', 10)], no('窓開け'), 2), g('k-mado-3', [jo('teki.kyori', 'le', 14)], no('窓開け'), 0), g('k-mado-4', [jo('teki.kyori', 'ge', 18)], no('窓開け'), 0)] },
  { kaku: 'piercing-spire', kawari: ['sekichuu', 'sentou'], wake: '開戦前に石柱を敵の近くへ立て、次のターンから2MPで撃つ。石柱があるうちは立て直さない', genri: (id, d, M) => { const p = E.id(M, 'earth-s-framework'), b = E.id(M, 'br-che'); return [
    ...(p ? [g('k-sekichuu-1', [kaisen], ju(p.id), 2), g('k-sekichuu-2', [jo('ju.kaisuu', 'eq', 0, p.id), jo('me.mp', 'ge', mpOf(p, 3) + mpOf(d, 2))], ju(p.id), 2), g('k-sekichuu-3', [jo('ju.kaisuu', 'ge', 1, p.id), ...(b ? [jo('ju.kaisuu', 'eq', 0, b.id)] : [])], ju(p.id), 0), g('k-sekichuu-4', [jo('ju.kaisuu', 'eq', 0, p.id)], ju(id), 0)] : []),
    g('k-sekichuu-5', [], ju(id, 'foe', 'toru'), 2),
    g('k-sekichuu-6', [], todoku(id), 2),
  ]; } },
  { kaku: 'body-double', kawari: [], wake: '敵が遠く、寄ると危ない時に敵の近くへ置き、後ろから近い呪文を撃つ。術式抵抗の余地が少ない時は置かない(読み)', genri: (id) => [
    g('k-kage-1', [jo('me.yoyuu', 'le', 4)], ju(id), 0),
    g('k-kage-2', [jo('teki.kyori', 'ge', 9), jo('me.mp', 'ge', 9), jo('me.yoyuu', 'ge', 5)], ju(id), 2),
  ] },
  { kaku: 'oroshi', kawari: [], wake: '敵に狙われたら《肩透かし》か回避で避け、同じラウンドの自分のターンに撃つ。避けるためのMPと行動権を残す', genri: (id, d, M) => { const k = E.id(M, 'shoulder-slip') ?? M.motsu.find((x) => kw(x, '瞬唱') && /射撃攻撃1つ[\s\S]*『回避』の技能ロール/.test(x.effectText ?? '')), w = jo('wa.nani', 'aru', null, 'buki'); return [
    ...(k ? [g('k-oroshi-1', [nerawareta('me'), w, kizu(3)], ju(k.id), 2), g('k-oroshi-2', [nerawareta('me'), w, kizu(3), jo('ju.tsukaeru', 'nai', null, k.id)], { k: 'kaihi' }, 2), g('k-oroshi-3', [], nokosu(mpOf(k, 2)), 2)] : [g('k-oroshi-2', [nerawareta('me'), w, kizu(3)], { k: 'kaihi' }, 2)]),
  ]; } },
  { kaku: 'hair-s-breadth', kawari: [], wake: '開戦前に唱え、呪文で狙われたら回避する。切れたら唱え直す', genri: (id, d) => [
    g('k-kamihitoe-1', [kaisen], ju(id, 'me'), 2),
    g('k-kamihitoe-2', [nerawareta('me'), jo('wa.nani', 'aru', null, 'jumon'), tsuku('me', '紙一重'), kizu(4)], { k: 'kaihi' }, 2),
    g('k-kamihitoe-3', [tsuku('me', '紙一重')], ju(id, 'me'), 0),
    g('k-kamihitoe-4', [tsukanai('me', '紙一重'), jo('teki.kyori', 'ge', 7), jo('me.mp', 'ge', mpOf(d, 4) + 4)], ju(id, 'me'), 2),
  ] },
  { kaku: 'yg-flash', kawari: ['kawasu'], wake: '6点以上の傷を受けそうな時に使う。その分のMPは、いつも残して終える', genri: (id, d) => [
    g('k-fuzai-1', [nerawareta('me'), taoreru], ju(id), 3),
    g('k-fuzai-2', [nerawareta('me'), kizu(6)], ju(id), 2),
    g('k-fuzai-3', [nerawareta('me'), jo('wa.kizu', 'le', 5), jo('wa.taoreru', 'nai')], ju(id), 0),
    g('k-fuzai-4', [], nokosu(mpOf(d, 2)), 2),
  ] },
  { kaku: 'shieldwall-deployment', kawari: ['tateheki'], wake: '障壁の無い味方の3マス以内に入り、敵に届かないターンのうちに張る。敵に届くターンは、味方が危ない時だけ張る', genri: (id, d, M) => [
    g('k-tateheki-1', [jo('mi.kyori', 'le', masuOf(d, 3) + M.aruki), jo('mi.shouheki', 'le', 0), jo('mi.abunai', 'ge', 30)], ju(id, 'ally', 'abunai'), 2),
    g('k-tateheki-2', [jo('mi.kyori', 'le', masuOf(d, 3) + M.aruki), jo('mi.shouheki', 'le', 0), jo('teki.kyori', 'ge', 7)], ju(id, 'ally', 'abunai'), 2),
    g('k-tateheki-3', [jo('mi.shouheki', 'ge', 6), jo('me.shouheki', 'ge', 6)], ju(id), 0),
    g('k-tateheki-4', [jo('mi.ushiro', 'nai'), jo('me.mp', 'ge', mpOf(d, 6))], soba(masuOf(d, 3)), 2),
  ] },
  { kaku: 'elder-sign', kawari: [], au: (d) => naka(d, '旧き印の結界'), wake: '開戦前か、味方が危ない時に、前の味方の足元へ敷く。1つの戦いに2回まで', genri: (id, d, M) => [
    g('k-kekkai-1', [kaisen], ju(id), 2),
    g('k-kekkai-2', [jo('mi.abunai', 'ge', 30), jo('me.hp', 'ge', (d?.extraCost?.hp ?? 3) + 4), jo('mi.kyori', 'le', masuOf(d, 4) + M.aruki), jo('ju.kaisuu', 'le', 1, id)], ju(id, 'ally', 'abunai'), 2),
    g('k-kekkai-3', [jo('ju.kaisuu', 'ge', 2, id)], ju(id), 0),
  ] },
  { kaku: 'solo-act', kawari: [], au: (d) => naka(d, '一人舞台'), wake: '敵のMPが10以下のターンに、硬い前の味方を選んで唱える。敵のMPが多い時は唱えない', genri: (id, d) => [
    g('k-butai-1', [jo('teki.mp', 'ge', 11)], ju(id), 0),
    g('k-butai-2', [tsuku('teki', '一人舞台')], ju(id), 0),
    g('k-butai-3', [jo('teki.mp', 'le', 10), jo('mi.ushiro', 'nai'), jo('mi.hpr', 'ge', 60), jo('me.yoyuu', 'ge', 3)], ju(id, 'foe'), 2),
  ] },
  { kaku: 'heliotrope', kawari: ['kabau'], au: (d) => naka(d, '"redirectToSelf"'), wake: '味方の2マス以内に立ち続け、その味方が倒れる1発だけを代わりに受ける。その分のMPを毎ターン残す', genri: (id, d) => [
    g(`k-heriotoroopu-${id}-1`, [nerawareta('ally'), taoreru, jo('me.hpr', 'ge', 30)], ju(id), 3),
    g(`k-heriotoroopu-${id}-2`, [nerawareta('ally'), jo('wa.taoreru', 'nai')], ju(id), 0),
    g(`k-heriotoroopu-${id}-3`, [nerawareta('ally'), jo('me.hpr', 'le', 29)], ju(id), 0),
    g(`k-heriotoroopu-${id}-4`, [jo('me.hpr', 'ge', 40)], soba(masuOf(d, 2)), 2),
    g(`k-heriotoroopu-${id}-5`, [jo('me.hpr', 'ge', 40)], nokosu(mpOf(d, 2)), 3),
  ] },
  { kaku: 'requital', kawari: [], wake: '《一人舞台》で狙いを絞った味方か、敵に集中して狙われそうな味方へ付ける。狙われそうにない味方と、障壁のある味方へは付けない', genri: (id) => [
    g('k-henrei-1', [jo('mi.shouheki', 'ge', 1)], ju(id, 'ally'), 0),
    g('k-henrei-3', [jo('mi.hp', 'le', 6)], ju(id, 'ally'), 0),
    g('k-henrei-2', [tsuku('teki', '一人舞台'), jo('mi.ushiro', 'nai'), jo('mi.hp', 'ge', 10), tsukanai('mi', '返礼')], ju(id, 'ally', 'abunai'), 2),
    g('k-henrei-4', [jo('mi.abunai', 'ge', 50), jo('mi.hp', 'ge', 10), tsukanai('mi', '返礼')], ju(id, 'ally', 'abunai'), 2),
    g('k-henrei-5', [jo('mi.abunai', 'le', 29), tsukanai('teki', '一人舞台')], ju(id, 'ally'), 0),
  ] },
  { kaku: 'moth-lantern', kawari: ['yuuga'], wake: '敵のMPが10以下で、自分のHPが半分以上あり、味方が危ない時に、敵へ付ける。付いている間は唱え直さない', genri: (id) => [
    g('k-yuuga-1', [tsukanai('teki', '誘蛾灯'), jo('me.hpr', 'ge', 50), jo('teki.mp', 'le', 10), jo('mi.abunai', 'ge', 10)], ju(id, 'foe', 'chikai'), 2),
    g('k-yuuga-2', [tsuku('teki', '誘蛾灯')], ju(id, 'foe'), 0),
    g('k-yuuga-3', [jo('me.hpr', 'le', 49)], ju(id, 'foe'), 0),
  ] },
  { kaku: 'brew-space-mead', kawari: [], wake: '術式抵抗が上限に着いてMPの残る味方へ渡す。居なければ、MPの減った味方へ渡す。どちらも余っている味方へは渡さない', genri: (id, d) => [
    g('k-mitsushu-1', [jo('mi.yoyuu', 'le', 0), jo('mi.mp', 'ge', 4), jo('me.hp', 'ge', 6)], ju(id, 'ally'), 3),
    g('k-mitsushu-2', [jo('mi.yoyuu', 'ge', 3), jo('mi.mp', 'ge', 6)], ju(id, 'ally'), 0),
    g('k-mitsushu-3', [jo('mi.mp', 'le', 4), jo('me.hp', 'ge', 6), jo('me.yoyuu', 'ge', 3)], ju(id, 'ally', 'mp'), 2),
    g('k-mitsushu-4', [jo('mi.yoyuu', 'le', 1), jo('mi.mp', 'ge', 4), jo('me.mp', 'ge', mpOf(d, 3))], soba(masuOf(d, 3), 'chikai'), 2),
  ] },
  { kaku: 'yg-coinfall', kawari: [], wake: '術式抵抗が上限に近い味方へ渡す。居なければ、危ない味方へ障壁として渡す', genri: (id) => [
    g('k-kinka-1', [jo('mi.yoyuu', 'le', 0), jo('mi.mp', 'ge', 4)], ju(id, 'ally'), 3),
    g('k-kinka-2', [jo('mi.abunai', 'ge', 30), jo('mi.shouheki', 'le', 2)], ju(id, 'ally', 'abunai'), 2),
    g('k-kinka-3', [jo('mi.shouheki', 'ge', 6), jo('mi.yoyuu', 'ge', 3)], ju(id, 'ally'), 0),
  ] },
  { kaku: 'wellspring', kawari: ['wakimizu'], wake: '開戦前に、立つ所のそばへ置く。残っている間は置き直さず、消えたら敵が来ない所で置き直す', genri: (id, d) => [
    g('k-wakimizu-1', [kaisen], ju(id), 2),
    g('k-wakimizu-2', [tsuku('me', '水源')], ju(id), 0),
    g('k-wakimizu-3', [tsukanai('me', '水源'), jo('teki.kyori', 'ge', 6), jo('me.mpr', 'le', 80), jo('me.mp', 'ge', mpOf(d, 3))], ju(id), 2),
  ] },
  { kaku: 'am-pc-ripresa', kawari: [], wake: '自分も味方も減っていて、味方が2人以上立っている時に唱える。味方が1人の時は唱えない', genri: (id, d) => [
    g('k-ripurii-1', [jo('mikata.nin', 'le', 1)], ju(id), 0),
    g('k-ripurii-2', [jo('mikata.nin', 'ge', 2), jo('mi.hpr', 'le', 60), jo('me.hpr', 'le', 75), jo('me.mp', 'ge', mpOf(d, 7))], ju(id), 2),
    g('k-ripurii-3', [jo('me.hpr', 'ge', 95), jo('mi.abunai', 'le', 29)], ju(id), 0),
  ] },
  { kaku: 'mists-of-rlyeh', kawari: [], au: (d) => naka(d, '盲目') && /隠密/.test(d.effectText ?? ''), wake: '敵がまだ動いていないターンに、味方が危なければ唱え、離れて終える。敵が動いた後には唱えない', genri: (id, d) => [
    g('k-kiri-1', [jo('teki.ato', 'nai')], ju(id), 0),
    g('k-kiri-2', [mada, jo('mi.abunai', 'ge', 30), jo('me.hp', 'ge', harauHp(d) + 3), jo('teki.mp', 'le', 10)], ju(id), 3),
    g('k-kiri-3', [mada, jo('mi.abunai', 'ge', 50), jo('me.hp', 'ge', harauHp(d) + 3)], ju(id), 2),
    g('k-kiri-4', [tsuku('teki', '盲目')], hanareru(6), 2),
  ] },
  { kaku: 'yg-grappling-tow', kawari: [], au: (d) => !suguni(d) && /自身に向かう直線上に最大\d+マス強制移動/.test(d.effectText ?? '') && !d.reaction, wake: '敵が遠くて、前の味方が2人以上届かない時に引き寄せる。もう隣に居る敵と、錨の付いた敵には使わない', genri: (id, d) => [
    g(`k-hikiyose-${id}-3`, [tsuku('teki', '錨')], ju(id), 0),
    g(`k-hikiyose-${id}-1`, [jo('teki.kyori', 'le', 3)], ju(id), 0),
    g(`k-hikiyose-${id}-4`, [jo('mikata.nin', 'le', 0)], ju(id), 0),
    g(`k-hikiyose-${id}-2`, [jo('teki.kyori', 'ge', 6), jo('mikata.nin', 'ge', 2), ken], ju(id, 'foe', 'chikai'), 2),
  ] },
  { kaku: 'reel-in', kawari: [], au: (d) => /move/i.test(d?.reaction?.on ?? '') && /強制移動/.test(d.effectText ?? ''), wake: '敵の3マス以内でターンを終え、使う分のMPと術式抵抗を残す', genri: (id, d) => [
    g('k-taguru-1', [jo('me.hpr', 'ge', 40)], yoru(masuOf(d, 3)), 2),
    g('k-taguru-2', [], nokosu(mpOf(d, 3)), 2),
    g('k-taguru-3', [], yoyuu(3), 2),
  ] },
  { kaku: 'suppression-net', kawari: [], wake: '敵から離れていて、拘束の無い敵へ撃つ。隣に居る時は撃たず、拘束が付いている間は殴る', genri: (id) => [
    g('k-seiatsu-1', [tsuku('teki', '拘束'), jo('teki.kyori', 'le', 2), ken], bu, 2),
    g('k-seiatsu-3', [jo('teki.kyori', 'le', 2)], ju(id, 'foe'), 0),
    g('k-seiatsu-2', [tsukanai('teki', '拘束'), jo('teki.kyori', 'ge', 4), jo('mi.abunai', 'le', 49)], ju(id, 'foe'), 2),
  ] },
  { kaku: 'spell-piercer', kawari: ['kesu'], au: (d) => d?.counterUnlessPay > 0, wake: '敵のMPが少なくなってから構える。払えない敵の呪文だけを消す', genri: (id, d) => { const n = d?.counterUnlessPay ?? 4, j = jo('wa.nani', 'aru', null, 'jumon'); return [
    g(`k-tsuranuki-${id}-1`, [j, jo('teki.mp', 'le', n - 1), jo('wa.mp', 'ge', 3)], ju(id), 3),
    g(`k-tsuranuki-${id}-2`, [nerawareta('me'), j, taoreru], ju(id), 3),
    ...(kw(d, '刹那') ? [] : [g(`k-tsuranuki-${id}-3`, [j, jo('teki.mp', 'ge', n), jo('wa.taoreru', 'nai')], ju(id), 0)]),
    g(`k-tsuranuki-${id}-4`, [jo('teki.mp', 'le', 9), jo('teki.mp', 'ge', 2)], nokosu(mpOf(d, 3)), 2),
  ]; } },
  { kaku: 'cloud-memory', kawari: [], wake: '味方が倒れる1発だけを消す。小さい攻撃には使わない(読み)', genri: (id, d) => [
    g('k-nibura-1', [nerawareta('dareka'), taoreru], ju(id), 3),
    g('k-nibura-2', [nerawareta('dareka'), jo('wa.taoreru', 'nai')], ju(id), 0),
    g('k-nibura-3', [jo('mi.abunai', 'ge', 30)], nokosu(mpOf(d, 3)), 2),
  ] },
  { kaku: 'puppeteers-cue', kawari: [], wake: 'MPの残る味方を選んで撃たせる。MPの足りない味方は選ばない(読み)', genri: (id) => [
    g('k-kugutsu-1', [jo('mi.mp', 'le', 5)], ju(id, 'ally'), 0),
    g('k-kugutsu-2', [jo('mi.mp', 'ge', 8)], ju(id, 'ally'), 2),
  ] },
];
export const JIKU_GENRI = {
  jishou: (M) => { const [p] = E.harau(M), o = []; if (p) E.haraiKizu(M).slice(0, 2).forEach((d, i) => o.push(g(`a-jishou-1${'ab'[i]}`, mada1(p), ju(d.id), 0))); o.push(g('a-jishou-2', [jo('me.hp', 'ge', 8)], yoyuu(3), 2)); return o; },
  shukketsu: (M) => { const p = E.suguTsukeru(M, '出血'); return [...E.shukketsuKuu(M).slice(0, 2).map((d, i) => g(`a-shukketsu-1${'ab'[i]}`, [tsukanai('teki', '出血')], ju(d.id), 0)), ...(p ? [g('a-shukketsu-2', [mada, tsukanai('teki', '出血'), jo('me.hp', 'ge', harauHp(p) + 8)], ju(p.id, 'foe', 'toru'), 2)] : [])]; },
  taiden: (M) => { const l = M.motsu.filter((d) => d.mp >= 3 && d.mp <= 8 && !suguni(d) && /感電ダメージ/.test(d.effectText ?? '') && naka(d, '"damage"')).sort((a, b) => b.mp - a.mp), r = M.motsu.find((d) => !suguni(d) && /対象[^。]*に\[帯電\]を\d+与える/.test(d.effectText ?? '') && !naka(d, '"damage"')); return [...(r ? [g('a-taiden-1', [kaisen], ju(r.id, 'foe', 'toru'), 2), g('a-taiden-2', [tsuku('teki', '帯電', 1)], ju(r.id, 'foe'), 0)] : []), ...(l[0] ? [g('a-taiden-3', [tsuku('teki', '帯電', 2)], ju(l[0].id, 'foe', 'toru'), 2)] : [])]; },
  nenshou: (M) => { const p = E.suguTsukeru(M, '燃焼'), q = M.motsu.filter((d) => !suguni(d) && naka(d, '燃焼') && !naka(d, '"damage"')).sort((a, b) => a.mp - b.mp)[0]; return [...(q ? [g('a-nenshou-2', [tsuku('teki', '燃焼', 1), jo('me.mp', 'ge', q.mp)], ju(q.id, 'foe', 'toru'), 2)] : []), ...(p ? [g('a-nenshou-1', [tsuku('teki', '燃焼', 1), jo('me.mpr', 'ge', 80), jo('me.yoyuu', 'ge', 5)], ju(p.id, 'foe'), 2)] : [])]; },
  souen: (M) => { const d = M.motsu.find((x) => naka(x, '炎上') && /範囲内/.test(x.effectText ?? '')); return d ? [g('a-souen-1', [jo('teki.nin', 'ge', 2)], ju(d.id), 2), g('a-souen-2', [jo('teki.nin', 'le', 1)], ju(d.id), 0)] : []; },
  buki: (M) => { const f = M.motsu.filter((d) => !suguni(d) && d.mp <= 6 && !/以外の味方/.test(d.effectText ?? '') && (naka(d, 'Enchant') || /通常攻撃の命中判定|武器のダメージに/.test(d.uniqueEffectText ?? ''))).slice(0, 2); return [...f.map((d, i) => g(`a-buki-1${'ab'[i]}`, [jo('teki.kyori', 'le', 3), ken], ju(d.id), 0)), g('a-buki-2', [tsuku('me', '励鋒'), ken], bu, 2)]; },
  sogeki: () => [g('a-sogeki-1', [tsuku('me', '久遠の狙撃')], hanareru(8), 2)],
  kousei: () => [],
  kaihi: (M) => { const h = M.motsu.find((d) => /自身を範囲に含む攻撃/.test(d.target ?? '')), hl = h ? [g('a-kaihi-2', [nerawareta('me'), kizu(7)], ju(h.id), 2), g('a-kaihi-3', [nerawareta('me'), jo('wa.kizu', 'le', 6), jo('wa.taoreru', 'nai')], ju(h.id), 0)] : []; const l = M.motsu.filter((d) => kw(d, '瞬唱') && d.mp <= 4 && (d.interrupt?.victim === 'self' || !!d.dodgeSpell)).sort((a, b) => a.mp - b.mp); return [...(l[0] ? [g('a-kaihi-1', [jo('me.hpr', 'le', 75)], nokosu(l[0].mp), 2)] : []), ...hl]; },
  mamori: () => [g('a-mamori-1', [jo('mi.abunai', 'ge', 50), jo('mi.shouheki', 'le', 2)], shu('shouheki', 'ally', 'abunai'), 2)],
  hokyuu: () => [g('a-hokyuu-1', [jo('mi.yoyuu', 'le', 0), jo('mi.mp', 'ge', 4)], shu('teikou', 'ally'), 2), g('a-hokyuu-2', [jo('mi.mp', 'le', 3), jo('mi.yoyuu', 'ge', 2)], shu('mp', 'ally', 'mp'), 2)],
  debafu: (M) => { const b = M.motsu.filter((d) => !kw(d, '瞬唱') && naka(d, '盲目')).sort((a, c) => a.mp - c.mp)[0]; return [...(b ? [g('a-debafu-1', [mada, jo('mi.abunai', 'ge', 30), tsukanai('teki', '盲目')], ju(b.id), 2)] : []), g('a-debafu-3', [tsuku('teki', '錨')], shu('tomeru', 'foe'), 0)]; },
  sousai: () => [],
  zokushou: (M) => { const d = M.motsu.filter((x) => kw(x, '続唱')).sort((a, b) => b.mp - a.mp)[0]; return d ? [g('a-zokushou-1', [jo('me.mp', 'ge', d.mp), jo('me.yoyuu', 'ge', 2)], ju(d.id), 2)] : []; },
};
/** 2つの軸を一緒に選んだ時の決まり。どちらの核よりも上に置く。shita の在る物だけは、その核のすぐ下に置く(その核が「必ず」唱えると言う時は、そちらが勝つ) */
export const FUTATSU = [
  { jiku: ['jishou', 'shukketsu'], wake: 'HPが半分より多ければ《逆巻く血潮》を先に、半分以下なら《簒奪の杯》で治す方を先に撃つ。行動権が2つあれば、両方撃つ', genri: (M) => { const a = E.id(M, 'surging-veins'), b = E.id(M, 'chalice-of-usurpation'); return a && b ? [
    g('f-jishu-1', [jo('me.hpr', 'le', 50), tsuku('teki', '出血', 3), jo('ju.tsukaeru', 'aru', null, b.id), jo('ju.kono', 'nai', null, b.id)], ju(a.id), 0),
    g('f-jishu-2', [jo('me.hpr', 'ge', 51), jo('me.haraiT', 'ge', 4), jo('ju.tsukaeru', 'aru', null, a.id), jo('ju.kono', 'nai', null, a.id)], ju(b.id), 0),
  ] : []; } },
  { jiku: ['jishou', 'sogeki'], shita: 'execution-by-blood-seal', wake: '1ターン目に《久遠の狙撃手》、2ターン目からHPを払い始める。撃つ時は8マス以上離れる', genri: (M) => { const a = E.id(M, 'eternal-sniper'), d = E.id(M, 'execution-by-blood-seal'); return a && d ? [g('f-jiso-1', [jo('round', 'ge', 6), jo('teki.kyori', 'le', 6), jo('me.aruita', 'nai'), jo('teki.taoseru', 'nai')], ju(d.id), 0)] : []; } },
  { jiku: ['buki', 'taiden'], wake: '開戦前の1枚は、先に選んだ軸の物にする(武器強化軸なら《血潮の暴風域》、帯電軸なら《励磁》)。隣に居る間は殴って帯電をため、離れている間に感電の呪文を撃つ', genri: (M, jiku) => { const b = E.id(M, 'jr-tempest-veins'), r = E.id(M, 'excitation'); return b && r ? [g('f-buta-1', [kaisen], ju((jiku.indexOf('buki') < jiku.indexOf('taiden') ? r : b).id), 0)] : []; } },
  { jiku: ['mamori', 'buki'], wake: '敵に届くターンは殴る。届かないターンと、味方が倒れそうなターンだけ守る', genri: () => [g('f-mabu-1', [jo('teki.kyori', 'le', 2), ken, jo('mi.abunai', 'le', 29)], shu('shouheki', 'ally'), 0)] },
];
export const YUUSEN = [
  'このターンに敵を倒せるなら、軸を考えずに傷の一番大きい手を選ぶ',
  '開戦前の仕込みと、行動権の要らない仕込みは、どの軸の物でも先に済ませる(両方できるので、選ばなくてよい)',
  '期限のある核を先に進める。《緋色の断頭》は5ターン目の終わりまでに合計10を払う、《スーリマス》は4ターン目の終わりにMP12',
  '行動権を使う締めが重なったら、傷の大きい方。ただし自分のHPが半分以下なら、HPの戻る方',
  '守りと補給は、敵に届かないターンか、味方が倒れそうなターン、味方の術式抵抗が上限に着いたターンに割り込ませる',
  'ここまでで決まらなければ、本人が先に選んだ軸',
];
export const TARI = [
  ['行動権を1つ残して終える(割り込みで使うため。敵より先に動く人に要る)', ['pomegranate-shell', 'spell-piercer', 'cloud-memory', 'heliotrope', 'yg-flash', 'hair-s-breadth']],
  ['避けるのに成功した後か', ['oroshi']], ['足元が潮溜まりか', ['jr-stilis']], ['自分の石柱が立っているか', ['piercing-spire']], ['歩いて届かない前の味方の人数', ['yg-grappling-tow']], ['敵が次に狙いそうな味方', ['requital', 'shieldwall-deployment', 'yg-coinfall']],
  ['味方が、このラウンドにまだ動いていないか', ['animo', 'am-pc-scordatura', 'body-warp-of-gorgoroth', 'brew-space-mead']], ['武器で殴る味方か(手足と呪文だけの人を除く)', ['animo', 'yg-gilded-fury', 'body-warp-of-gorgoroth']], ['たまっている術式抵抗(0だと戻す物が鳴らない)', ['tidecall-earring']], ['置いた物のそばに留まる', ['wellspring']], ['窓や影武者から撃つ', ['frame-of-the-void', 'body-double']], ['敵を挟んで、味方の反対に立つ', ['body-warp-of-gorgoroth']],
  ['敵の手の届く所に、味方が何人居るか', ['suppression-net', 'mists-of-rlyeh', 'elder-sign']], ['次の敵の番に、その味方が何回狙われそうか', ['requital', 'hair-s-breadth']], ['HPの減っている味方の人数', ['am-pc-ripresa']], ['置いた結界が残っているか', ['elder-sign']], ['渡す味方の3マス以内に、別の味方が居るか', ['yg-coinfall']], ['次のラウンドに、励鋒を付け直せる人が居るか', ['animo']], ['隣の味方が、術式抵抗が戻った時に鳴る品を着けているか', ['tidecall-earring']],
];
/** 核と軸の決まりの本数の上限 */
export const GENRI_MADE = 40;
const JIKU_DAKE = 9, KG = new Set(['execution-by-blood-seal']);   // JIKU_DAKE: 軸だけの決まりの番。同じ軸のどの核よりも後。KG: 期限のある核。並びの頭に置く
/** 立ち位置の決まりが、敵との距離を何マスから何マスまでにするか。敵との距離でなければ null。「届く距離」の上は、品で伸びるので決めない */
const haba = (x, M) => { const q = x.suru; if (q.k === 'hanareru') return [q.v, Infinity]; if (q.k === 'yoru') return [0, Math.max(1.5, q.v)]; const d = q.k === 'todoku' && M.motsu.find((y) => y.id === q.n); return d && parseInt(d.range, 10) ? [parseInt(d.range, 10) - 0.6, Infinity] : null; };
/** 条件 a が、条件 b のそろう時に、いつもそろうか */
const fukumu = (a, b) => a.every((j) => b.some((i) => i.k === j.k && i.n === j.n && i.h === j.h && (j.h === 'le' ? i.v <= j.v : j.h === 'ge' ? i.v >= j.v : i.v === j.v)));
/** 後ろの核の立ち位置のうち、先の核の立ち位置と両方は守れず、先の核の方がいつも一緒に働く物。働く時が無いので、並べない */
const makeru = (l, M) => l.filter((b) => { const q = haba(b, M); return q && b.tsuyo && !b.moshi.some((j) => j.k.startsWith('teki.')) && l.some((a) => { if (!a.kaku || !b.kaku || !(a.kj < b.kj) || !a.tsuyo) return false; const p = haba(a, M); return p && Math.max(p[0], q[0]) > Math.min(p[1], q[1]) + 0.01 && fukumu(a.moshi, b.moshi); }); });
/** 選んだ軸と核(kumi: [{ id: 軸, kaku: [核…] }]。先に在る物ほど優先)から、決まりを組む。
 *  決まりには、kaku(どの核の物か。軸だけの物には無い)と kj(優先の番。小さい方が先)を付ける。核の分は 軸の番×10+核の番、軸だけの分は 軸の番×10+9、2つの軸の分は -1。
 *  並びの順は重さ(genri.js の row)に、kj は食い違った時にどちらを通すか(同 ueda と tatsuIma など)に使う */
export function senGenri({ kumi = [], defs = [], shina = [], jikuNoGenri = null, aruki = 3 } = {}) {
  const M = { motsu: defs.filter(Boolean), shina, aruki }, jiku = kumi.map((q) => q.id), kaku = kumi.flatMap((q, i) => q.kaku.map((id, n) => ({ id, kj: 10 * i + n }))), l = [], mita = new Set(), wake = [], kawari = new Set(); let off = [];
  const ireru = (q, kj, id) => { let n = 0; for (const x of q) { const j = JSON.stringify([x.moshi, x.suru, x.tsuyo]); if (mita.has(x.id) || mita.has(j)) continue; mita.add(x.id).add(j); l.push({ ...x, kj, ...(id ? { kaku: id } : {}) }); n++; } return n; };
  const oku = ({ id, kj }) => { const q = KAKU_GENRI.find((x) => x.kaku === id) ?? KAKU_GENRI.find((x) => x.au && M.motsu.some((d) => d.id === id && x.au(d))), d = M.motsu.find((x) => x.id === id) ?? null; if (!q || (q.shina ? !shina.some((n) => q.shina.test(n)) : !d)) return; if (ireru(q.genri(id, d, M), kj, id)) wake.push({ kaku: id, wake: q.wake }); for (const k of q.kawari) kawari.add(k); };
  for (const q of kaku) if (KG.has(q.id)) oku(q);
  for (const f of FUTATSU) if (f.jiku.every((j) => jiku.includes(j)) && ireru(f.genri(M, jiku), (kaku.find((q) => q.id === f.shita)?.kj ?? -1.5) + 0.5)) wake.push({ jiku: f.jiku, wake: f.wake });
  for (const q of kaku) if (!KG.has(q.id)) oku(q); jiku.forEach((j, i) => ireru(JIKU_GENRI[j]?.(M) ?? [], 10 * i + JIKU_DAKE));
  const mh = jiku.findIndex((j) => j === 'mamori' || j === 'hokyuu'); if (mh >= 0 && shina.some((n) => /セレニテ/.test(n))) ireru([g('h-serenite-1', [tsuku('teki', '帯電', 2), jo('mi.yoyuu', 'le', 7)], soba(1), 2)], 10 * mh + JIKU_DAKE);
  if (jikuNoGenri) off = jikuNoGenri(M.motsu).filter((q) => kawari.has(q.jiku)).flatMap((q) => q.genri.map((x) => x.id));
  const nuku = new Set(makeru(l, M)); if (!off.includes('j-kuon-3') && M.motsu.some((d) => d.id === 'eternal-sniper')) for (const x of l) if (x.id === 'a-sogeki-1') nuku.add(x);
  return { l: l.filter((x) => !nuku.has(x)), off, wake };
}
/** 上限まで減らす。後ろの軸の、後ろの核の決まりから、1本ずつ落とす。同じ核の中では下の行から(「なるべく唱える」は最後まで残す)、軸だけの決まりは、その軸の核より後 */
export function herasu(l, made = GENRI_MADE) {
  if (l.length <= made) return l; const jun = (x) => [Math.floor(x.kj / 10), x.kaku ? 1 + (x.kj % 10) : 0, /^k-yori-/.test(x.id) ? 0 : 1, l.indexOf(x)], otosu = new Set(l.map((x) => [x, jun(x)]).sort(([, a], [, b]) => { for (let i = 0; i < 4; i++) if (a[i] !== b[i]) return b[i] - a[i]; return 0; }).slice(0, l.length - made).map(([x]) => x)); return l.filter((x) => !otosu.has(x));
}
