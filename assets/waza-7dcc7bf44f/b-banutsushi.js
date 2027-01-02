// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_盤写」から作った。ここは直さない
export default (yobu) => {
const {ground} = yobu("舞台");
const homo = cell => { const [a, b, c, d] = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([x, y]) => ground(cell[0] + x, cell[1] + y)), X1 = b[0] - c[0], X2 = d[0] - c[0], SX = a[0] - b[0] + c[0] - d[0], Y1 = b[1] - c[1], Y2 = d[1] - c[1], SY = a[1] - b[1] + c[1] - d[1], D = X1 * Y2 - X2 * Y1, g = (SX * Y2 - X2 * SY) / D, h = (X1 * SY - SX * Y1) / D, w = (g + h) * .5 + 1; return {h0: [b[0] - a[0] + g * b[0], d[0] - a[0] + h * d[0], a[0]].map(v => v / w), h1: [b[1] - a[1] + g * b[1], d[1] - a[1] + h * d[1], a[1]].map(v => v / w), h2: [g, h, 1].map(v => v / w)}; };
const PROJ = `uniform vec3 h0,h1,h2;uniform float K;vec3 px(vec3 p){vec3 g=vec3(p.xy/6.+.5,1.);float w=dot(h2,g);return vec3(dot(h0,g)/w,dot(h1,g)/w-p.z*75.*K/w,1./w);}`;

return { homo, PROJ };
};
