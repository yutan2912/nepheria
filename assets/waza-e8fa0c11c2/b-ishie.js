// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_石絵」から作った。ここは直さない
const yomu = async (i) => { const m = new Image(); m.src = new URL('./b-ishi' + i + '.webp', import.meta.url).href; await m.decode(); return m; };
const STONE = await Promise.all([1, 2, 3].map(yomu)), ROCK = await yomu(4);
export default () => ({ STONE, ROCK });
