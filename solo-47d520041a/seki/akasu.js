// 抽出戦闘の相手は、値も能力も初めから全部見せる(2026-12-28、持ち主の決定)。裏の頁で動く。
//   hiraku  値(HP・MP・術式抵抗・装甲・技能・装備)を開く。駒の「数を伏せる」印を外し、KPの「全員に公開」と同じ道を通す。戦闘の前でも後でもよい
//   akasu   能力(パッシブ・行動・武器・呪文)を、本体の「明かした能力」の台帳に全部書き、「敵の能力」の欄に並べる。戦闘が始まってから呼ぶ。何度呼んでも、足りない分だけが増える
// 荷物に「条件を満たすまで伏せる」と印の付いた能力だけは、その相手の仕掛けなので、伏せたままにする(本体が、条件を満たした時に明かす)
const JUN = ['passive', 'action', 'weapon', 'spell'];

export function hiraku(combat, c) {
  if (!c || c.hasOwner || (c.disclosureMode === 'all' && !c.hideStatus)) return false;
  c.hideStatus = false; c.disclosureMode = 'all'; c.update(); combat.alignPieceWithDisclosure(c); return true;
}

export function akasu(combat, piece) {
  const st = combat.rulesState(), dai = combat.disclosure; if (!st?.inCombat) return 0;
  for (const a of Object.values(st.actors)) if (dai.governed(st, a.id)) hiraku(combat, piece(a.id));
  const shirushi = dai.view(st), l = dai.abilitiesOf(st).filter((a) => !fuse(piece(a.actorId), a.ref) && !shirushi.disclosed(a.actorId, a.ref));
  const deta = l.sort((a, b) => JUN.indexOf(a.ref.kind) - JUN.indexOf(b.ref.kind)).map((a) => dai.disclose(st, a.actorId, a.ref)).filter(Boolean);
  if (deta.length) { combat.streamDisclosure(deta); combat.syncPublicView(); }
  return deta.length;
}

/** 荷物で伏せると決めてある能力か(rules.actorInit.disclosure の hide)。鍵の形は「種類:名前」で、武器と行動は act に揃う */
function fuse(c, ref) {
  try { return !!JSON.parse(`${c?.detailDataElement?.getFirstElementByName('規則定義')?.value || '{}'}`)?.actorInit?.disclosure?.[`${ref.kind === 'weapon' || ref.kind === 'action' ? 'act' : ref.kind}:${ref.id}`]?.hide; } catch { return false; }
}

/** 伏せた能力が1つも無い駒か。値も能力も全部見せているので、味方の頭脳は、伏せずに読んでよい */
export function zenbu(c) {
  try { return !Object.values(JSON.parse(`${c?.detailDataElement?.getFirstElementByName('規則定義')?.value || '{}'}`)?.actorInit?.disclosure ?? {}).some((x) => x?.hide); } catch { return false; }
}

/** 初めに並べた分を、読んだ事にする。表の頁(立てた人・招かれた人)で、準備の覆いを外す前に呼ぶ。
 *  初めの分は裏の頁が一度に書くので、書いた時刻が1件目に近い(遅いPCで3秒ほど開くので、10秒まで見る)。分かれて届くので、1分のあいだ見張る。頁を開いた時にもう在った分(読み込み直し)も読んだ事にする。後で増えた分には、未読の数が付く */
export async function kidoku(combat, { haba = 10000, made = 60000 } = {}) {
  const t0 = performance.now(), hajime = Date.now();
  while (performance.now() - t0 < made) {
    const tab = combat.chat?.chatTabs?.find((t) => t.identifier === 'EnemyAbilityTab');
    if (tab?.unreadLength) {
      const l = tab.chatMessages, saigo = tab.latestTimeStamp;
      if (saigo - l[0].placedAt <= haba || saigo < hajime) { tab.markForRead(); combat.objectChange.notifyChanged(tab.identifier); }
    }
    await new Promise((ok) => setTimeout(ok, 100));
  }
}
