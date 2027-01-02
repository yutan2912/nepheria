// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_金」から作った。ここは直さない
export default (yobu) => {
const {palU} = yobu("部品_流");
const COIN = `
vec4 fx(vec2 p){float c=max(abs(col.x),.13);vec2 q=vec2(p.x,p.y/c);float r=length(q);if(r>1.)return vec4(0.);float a=smoothstep(1.,.84,r),ri=smoothstep(.58,.80,r)*a,ed=smoothstep(.30,.13,c),sh=clamp(.5+.5*dot(normalize(vec2(-.5,-.8)),q)*sign(col.x+.001),0.,1.);
  float g=smoothstep(.80,1.,abs(col.x)),bd=exp(-pow((q.x*.7+q.y*.7-col.x*1.1+.55)*3.2,2.));vec3 o=mix(s3*.9,s2*.95,.15+.75*sh*(.4+.6*abs(col.x)))*(.55+.55*col.y)+s2*ri*.35*col.y+((s2*1.35+s1*.42)*g+s1*(bd*.60*(1.-g)+ed*.8))*col.y;return vec4(o*a*gain,a*.92*min(gain,1.)*cover);}`;
const coins = (s, n, seed, make, {layer = 'front', pal} = {}) => s.particles(n, seed * 59 + 5, (r, i) => { const f = make(r, i); return t => { const e = f(t); return e && {x: e.x, y: e.y, size: e.size, wide: e.size, stretch: 0, spin: e.tilt ?? 0, color: [e.c, e.hot ?? 1, 0], gain: e.a ?? 1, cover: e.cover ?? 1}; }; }, {frag: COIN, layer, u: palU(pal)});
const DOME = `
vec4 fx(vec2 p){vec2 q=p*1.12;float l=dot(q,q);if(l>=1.)return vec4(0.);float z=sqrt(1.-l);vec3 n=vec3(q,z);float az=atan(n.x,n.z+.12),el=n.y,H=0.;
  for(int i=0;i<HN;i++){vec4 h=texelFetch(hm,ivec2(i,0),0);float u=t-h.w;if(u<0.||u>.42)continue;float d=sqrt(max(0.,2.-2.*dot(n,h.xyz)));H+=exp(-d*d*95.)*exp(-u*15.)*1.25+exp(-pow((d-u*1.15)*11.,2.))*exp(-u*10.)*.34;}
  float w=noise(vec2(az*2.2+sd,el*1.6+t*.9)),a=pow(ridge(vec2(az*2.6+w*.9+sd,el*.50+t*1.0)),5.),b=pow(ridge(vec2(az*6.5+w*1.3-sd,el*.8+t*1.7)),7.),co=smoothstep(lv-.05,lv+.45,el+(w-.5)*.5),fr=pow(1.-z,2.);
  H+=film*co*((.95*a+.75*b)*(.45+.75*fr)+.07+.34*fr*w)+hot*exp(-pow((el-wv+(w-.5)*.25)*3.4,2.))*(.30+.9*a+.7*b+.5*fr);H*=smoothstep(1.,.86,l)*smoothstep(-.98,-.55,el);
  return vec4((mix(s3*1.2,s2,smoothstep(.02,.50,H))*H*1.35+s1*smoothstep(.5,1.25,H)*.9)*k,clamp(H*.36,0.,.55)*k);}`;
const dome = (s, {pal, hits, seed = 1, layer = 'front'}) => { const N = hits.length, d = new Float32Array(N * 4); hits.forEach((h, i) => d.set(h, i * 4)); const hm = new s.THREE.DataTexture(d, N, 1, s.THREE.RGBAFormat, s.THREE.FloatType); hm.needsUpdate = true;
  const m = s.quad({size: 10, layer, frag: DOME.replace('HN', String(N)), u: {k: 0, film: 0, lv: 1, wv: 2, hot: 0, hm, sd: seed * 2.3, ...palU(pal)}});
  return {u: m.u, set(x, y, rx, ry, o) { m.on = o.k > .003; if (!m.on) return; m.set(x, y, rx * 2.24, ry * 2.24); Object.assign(m.u, o); }}; };

return { coins, dome };
};
