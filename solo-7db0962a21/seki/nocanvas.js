// 盤を描く部品の、何も描かない代わり。裏の頁は誰も見ないので、GPUを2枚ぶん使わせない
import { fn } from './mitsukeru.js';
export function emptyBoard(ng) {
  const defineComponent = fn(ng, 'ngContentSelectors:', 'directiveDefs:', 'onPush');
  return class CanvasBoardComponent {
    static ɵfac = (t) => new (t || this)();
    static ɵcmp = defineComponent({ type: this, selectors: [['nepheria-canvas-board']], inputs: { rootEl: 'rootEl' }, decls: 0, vars: 0, template: () => {}, encapsulation: 2 });
  };
}
