// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_波頭」から作った。ここは直さない
export default (yobu) => {
const {ground, cellPx} = yobu("舞台");
const {RAMP, palU} = yobu("部品_流");
const BW = .42, BOW = RAMP + `
vec4 fx(vec2 p){vec2 w=vec2(p.x,-p.y)*R0;if(length(w)>R0)return vec4(0.);vec2 q=w-ctr;float x=dot(q,dr),y=dot(q,vec2(-dr.y,dr.x)),c=x+${BW.toFixed(2)}*y*y,n=fbm(vec2(y*2.1+sd,x*1.1+t*4.)),m=noise(vec2(y*9.+sd,x*1.6+t*9.)),sd_=smoothstep(1.50,.55,abs(y)+.10*n);
  float fr=exp(-pow(c/.060,2.))*1.35+exp(-abs(c)/.20)*.42,bk=smoothstep(.02,-.07,c)*exp(c/max(tail,.05))*(.06+.95*pow(n,2.)+.75*pow(m,3.)),H=(fr*(.6+.7*m)+bk)*sd_*hot*smoothstep(R0,R0*.86,length(w));return vec4(ramp(H*.86)*(.05+1.05*H)*k,clamp(H*.36,0.,.7)*k);}`;
const bow = (s, {cell, R = 3.4, pal, seed = 1}) => { const m = s.decal({cell, size: R * 2, layer: 'floor', frag: BOW, u: {R0: R, k: 0, ctr: [0, 0], dr: [1, 0], hot: 1, tail: .6, sd: seed * 2.3, ...palU(pal)}}); return {set(k, {at, e, hot = 1, tail = .6} = {}) { m.on = k > .003; if (m.on) Object.assign(m.u, {k, ctr: [at[0] - cell[0], at[1] - cell[1]], dr: e, hot, tail}); }}; };
const SHT = RAMP + `vec4 fx(vec2 p){float y=p.x,e=cos(clamp(p.y,-1.,1.)*1.5708);e*=e;float n=noise(vec2(col.a*2.3+p.y*.5,y*1.5-t*2.2)),m=noise(vec2(col.a*7.+p.y*1.6,y*3.4-t*4.6)),H=smoothstep(0.,.10,y)*(exp(-y*3.4)*.95+smoothstep(1.,.15,y)*(.10+.75*n*n+.60*pow(m,2.6)))*col.r*e;return vec4(ramp(H*.88)*(.05+1.05*H)*col.g,clamp(H*.34,0.,.62)*col.g);}`;
const sheet = (s, {pal, seed = 1, layer = 'front', n = 15}) => { const m = s.ribbon({max: n * 8, frag: SHT, layer, u: palU(pal)}); return {draw(o) { if (!o || o.a < .004) return m.draw([]); const {at, e, h, wd = 1.15, a, heat = 1} = o, K = cellPx(...at) / 97.4, L = []; for (let i = 0; i < n; i++) { const y = ((i + .5) / n * 2 - 1) * wd, c = -BW * y * y, f = ground(at[0] + e[0] * c - e[1] * y, at[1] + e[1] * c + e[0] * y), g = ground(at[0] + e[0] * c - e[1] * (y + .1), at[1] + e[1] * c + e[0] * (y + .1)), sp = Math.max(7, Math.abs(g[0] - f[0]) / .1 * wd * 2 / n), H = h * K * (1 - .55 * (y / wd) ** 2); L.push({p: [0, .33, .66, 1].map(k => [f[0], f[1] - H * k]), w: sp * 2.6 + 10 * K, c: [heat * (1 - .45 * (y / wd) ** 2), a, 0, i * .31 + seed]}); } m.draw(L); }}; };

return { bow, sheet };
};
