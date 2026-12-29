// 「NPCとして出す時」のカードの一番下の1行。今の設定が、ほかの参加者の抽出戦闘に届いているかを出す
import { yousu, KAWATTA } from '../seki/utsushi.js';

const BUN = {
  nai: 'KPに共有しているキャラだけが、ほかの参加者の抽出戦闘に出ます。',
  hozon: '保存すると、全員の抽出戦闘に反映されます。',
  okuru: '全員の抽出戦闘に反映しています。',
  sumi: '全員の抽出戦闘に反映済みです。',
  dame: 'まだ反映できていません。つながり次第、自動で送り直します。',
};
const jikoku = (t) => { if (!t) return ''; const d = new Date(t), h = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; return d.toDateString() === new Date().toDateString() ? h : `${d.getMonth() + 1}月${d.getDate()}日 ${h}`; };

/** 節の字を、アプリが保存する時の書き方にそろえる。空の欄の閉じ方と、引用符の書き方が違う(行動原理の欄は引用符だらけなので、そろえないと、いつまでも「まだ保存していない」になる) */
const soroeru = (x) => new XMLSerializer().serializeToString(new DOMParser().parseFromString(x, 'text/xml').documentElement);

/** 1行を作る。答え: { e: 置く要素, egaku: 今の様子に合わせる }。editor はアプリの編集画面の部品、setsu は今のキャラシの節「NPC設定」を返す関数 */
export function hanei(editor, setsu) {
  const e = document.createElement('p'); e.className = 'm-0 text-sm text-(--iac-nav)'; e.style.minHeight = '1.5em'; e.dataset.testid = 'npc-hanei'; e.setAttribute('role', 'status');
  let ban = 0, hozonchuu = false;
  /** 今の設定が、もう保存してあるか */
  const sumi = () => { const s = editor.savedXml ?? '', x = setsu()?.toXml?.(); return x ? s.includes(soroeru(x)) : !s.includes('name="NPC設定"'); };
  async function egaku() {
    const my = ++ban; let bun = '';
    try { if (!editor.kpCode?.()) { const y = await yousu(editor.boundId), dan = !y ? '' : y.dan === 'nai' ? 'nai' : hozonchuu ? 'okuru' : !sumi() ? 'hozon' : y.dan; bun = dan ? BUN[dan] + (dan === 'sumi' && y.t ? `(${jikoku(y.t)})` : '') : ''; } } catch (x) { console.warn('[写し] 様子が分からない', x); }
    if (my === ban && e.textContent !== bun) e.textContent = bun;
  }
  // 「保存」を押した時と、送り終えた時に合わせる
  const save = editor.save; editor.save = async function (...a) { hozonchuu = true; egaku(); try { return await save.apply(this, a); } finally { hozonchuu = false; egaku(); } };
  const kiku = () => { if (e.isConnected) egaku(); else removeEventListener(KAWATTA, kiku); }; addEventListener(KAWATTA, kiku);
  return { e, egaku };
}
