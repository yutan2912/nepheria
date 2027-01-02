// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_陽」から作った。ここは直さない
export default (yobu) => {
const {rng} = yobu("舞台");
const {RAMP, palU} = yobu("部品_流");
const {sin, PI, min, max, exp} = Math;
const SUN = RAMP + `
vec4 fx(vec2 p){float l=length(p);if(l>1.)return vec4(0.);vec2 d=p/max(l,.001);float u=max((l-rb)/rb,0.),ot=smoothstep(rb*.88,rb*1.02,l),ed=smoothstep(1.,.70,l),up_=1.+.38*d.y,f=noise(d*5.+vec2(sd,-t*1.5));
  float ln=(.30+1.5*pow(noise(d*3.3+vec2(sd,-t*.8)),1.8)+2.3*pow(noise(d*9.5+vec2(t*1.2,sd)),2.4))*rc*up_,tg=pow(max(1.-u/max(ln,.05),0.),1.7),fi=.16+1.5*pow(noise(d*21.+vec2(u*1.3-t*1.9,sd*2.)+.8*noise(d*5.+u*1.6-t)),1.9),hz=exp(-u*1.15/max(rc,.2))*.20;
  float C=cor*ot*(tg*fi*1.25+hz),rm=exp(-pow((l-rb*1.03)/(rb*.085),2.))*(.60+.7*f)*rim;
  vec2 q=p-vec2(cos(da),sin(da))*rb*1.03;float dl=length(q),D=dia*(exp(-dl*dl*620./(ps*ps))*2.6+exp(-dl*13./ps)*.85+exp(-abs(q.y)*(130.+60.*abs(q.x))/ps)*exp(-abs(q.x)*2.5/ps)*1.25);
  float H=((C+rm)*hot+D)*ed;return vec4(ramp(H*.86)*(.05+1.05*H)*k,clamp(clamp(H*.30,0.,.6)*k+dark*smoothstep(rb*1.05,rb*.94,l),0.,1.));}`;
const sun = (s, {who, pal, seed = 1, half = 270}) => { const m = s.quad({size: 10, layer: 'front', frag: SUN, u: {k: 0, rb: 36 / half, ps: 205 / half, cor: 0, rc: 1, hot: 1, rim: 0, dark: 0, dia: 0, da: .7, sd: seed * 1.73, ...palU(pal)}}); return {set(k, o = {}) { m.on = k > .003; if (!m.on) return; m.set(who.at[0], who.at[1], half * 2 * who.k, half * 2 * who.k); Object.assign(m.u, {cor: 0, rc: 1, hot: 1, rim: 0, dark: 0, dia: 0, ...o, k}); }}; };
const ARC = RAMP + `vec4 fx(vec2 p){float x=p.x,c=exp(-p.y*p.y*30.)*1.25+exp(-p.y*p.y*4.5)*.32*smoothstep(1.,.6,abs(p.y)),e=smoothstep(0.,.05,x)*smoothstep(1.,.97,x)*(.45+.65*x*x),n=.30+1.3*pow(noise(vec2(x*6.-t*8.+col.a*31.,col.a*17.)),1.5),H=c*e*n*col.r;return vec4(ramp(H*.9)*(.05+1.05*H)*col.g,clamp(H*.35,0.,.6)*col.g);}`;
const arch = (s, {pal, seed = 1, n = 7, layer = 'front'}) => { const m = s.ribbon({max: n * 40, frag: ARC, layer, u: palU(pal)}), R = rng(seed * 17), q = Array.from({length: n}, (_, i) => ({h: .56 + .50 * (i + .5) / n + .06 * R(), o: (R() - .5) * 2, f: R() * 6.28, w: 14 + 44 * R() ** 1.8, d: R() * .20, c: .7 + .7 * R(), g: .8 + .5 * R()}));
  return {draw(t, o) { if (!o || o.k < .004) return m.draw([]); const {a, b, h = 150, go, tl = 0, k = 1, heat = 1, pulse = []} = o; m.draw(q.map(z => { const H = min(1, max(0, go * 1.20 - z.d)), T = min(H, max(0, tl * 1.20 - z.d)); if (H - T < .012) return null; const J = i => T + (H - T) * i / 30; return {p: Array.from({length: 31}, (_, i) => { const j = J(i), e = sin(PI * j), y = 4 * j * (1 - j) * h * z.h + 7 * e * sin(j * 7 * z.c + z.f - t * 6); return [a[0] + (b[0] - a[0]) * j + z.o * 9 * e, a[1] + (b[1] - a[1]) * j - y]; }), w: z.w, c: x => { const j = T + (H - T) * x; return [heat * z.g * (1 + 1.9 * pulse.reduce((s_, v) => s_ + exp(-(((j - v) / .07) ** 2)), 0)), k, 0, z.f]; }}; }).filter(Boolean)); }}; };

return { sun, arch };
};
