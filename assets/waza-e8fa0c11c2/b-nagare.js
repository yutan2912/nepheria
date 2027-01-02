// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_流」から作った。ここは直さない
export default (yobu) => {
const {REAL} = yobu("舞台");
const {hypot, max} = Math;
const RAMP = `vec3 ramp(float h){h=clamp(h,0.,1.2);vec3 c=mix(s3*.45,s3*1.2,smoothstep(0.,.20,h));c=mix(c,s2*1.02,smoothstep(.14,.52,h));return mix(c,s1*1.22,smoothstep(.62,1.08,h));}
`;
const palU = p => ({s1: p.core, s2: p.mid, s3: p.deep});
const spotOf = c => typeof c === 'function' ? c : () => c;
const RAYS = RAMP + `
float str(vec2 d,float q,float K){return noise(d*(K+q)+sd+K);}
vec4 fx(vec2 p){float r=length(p);if(r>1.)return vec4(0.);vec2 d=p/max(r,.001);d.y=-d.y;float R=r*R0;
  float an=dot(d,dir)+(noise(d*5.+sd)-.5)*.22,win=wid>3.?1.:smoothstep(cos(wid),mix(cos(wid),1.,.60),an);if(win<=0.)return vec4(0.);
  vec2 e=rot((noise(p*R0*1.2+sd)-.5)*bend)*d;
  float a=str(e,R*1.0+flow,8.*kf),b=str(e,R*1.6+flow*1.7,20.*kf),c=str(e,R*2.3+flow*2.6,46.*kf);
  float f=smoothstep(.40,.95,a)*.50+pow(smoothstep(.42,.96,b),2.)*1.05+pow(smoothstep(.48,1.,c),3.)*1.25;
  float o=smoothstep(go,go-(.12+.9*a*go*.5),R),i=smoothstep(hole-.20,hole+.45,R+(a-.5)*.7);
  float H=f*o*i*win*fall/(fall+R)+core*exp(-R*R*7.)*(.55+.9*b);H*=smoothstep(1.,.80,r);
  return vec4(ramp(H*hot)*H*1.55*k,clamp(H*dark*k,0.,.75));}`;
/** set({k 明るさ, go 先頭の半径(マス), hole 中の空いた半径, flow 流れの位置, core 中心の灼け, cell}) */
const rays = (s, {cell, R = 2, pal, dir = [1, 0], wid = 9, seed = 1, bend = .34, fall = .9, dark = .4, hot = 1, kf = 1, layer = 'floor'}) => {
  const at = spotOf(cell), m = s.decal({cell: at(), size: R * 2, layer, frag: RAYS, u: {kf, R0: R, k: 0, go: R, hole: -1, flow: 0, core: 0, dir, wid, bend, fall, dark, hot, sd: seed * 3.7, ...palU(pal)}});
  return {u: m.u, set(k, o = {}) { m.on = k > .003; if (!m.on) return; m.move(...at(), R * 2); m.u.k = k; for (const n in o) m.u[n] = o[n]; }};
};
const BAND = RAMP + `
vec4 fx(vec2 p){float X=col.a,y=p.y/max(.02,mix(thin.x,1.,smoothstep(0.,taper.x,p.x))*mix(thin.y,1.,smoothstep(0.,taper.y,1.-p.x))),A=max(col.r,0.);if(col.g<=0.||abs(y)>1.)return vec4(0.);
  float w=noise(vec2(X*.50-t*4.,y*1.4+sd)),yy=y*(1.+A*spread)+(w-.5)*.34;
  float a=noise(vec2(X*.34-t*2.6,yy*min(3.2,wpx*.036)+sd)),b=noise(vec2(X*.50-t*5.,yy*min(8.5,wpx*.075)+sd*2.)),c=noise(vec2(X*.62-t*8.,yy*min(20.,wpx*.15)+sd*3.));
  float env=pow(max(1.-y*y,0.),.9),f=smoothstep(.28,.92,a)*.52+pow(smoothstep(.36,.95,b),2.)*.95+pow(smoothstep(.44,1.,c),3.)*1.2;
  float h=f*env*full*(.35+.65*exp(-A*2.2))+exp(-yy*yy*30.)*core*exp(-A*13.)-A*er*(.35+1.1*(1.-f));float aa=fwidth(h);h=max(h,0.);float g=smoothstep(0.,.15+aa*1.4,h)*col.g/(1.+aa*.6);
  return vec4(ramp(h*col.b)*(.20+1.30*h)*g,clamp(h*dark,0.,.75)*g);}`;
const band = (s, {pal, layer = 'front', max: mx = 900, seed = 1, er = 1.5, core = .5, spread = .6, dark = .5, wpx = 100, full = .95, taper = [.45, .001], thin = [.25, 1]} = {}) => {
  const m = s.ribbon({max: mx, frag: BAND, layer, u: {sd: seed * 5.3, taper, thin, er, core, spread, dark, wpx, full, ...palU(pal)}});
  return {u: m.u, draw: list => m.draw(list.filter(o => o.p.length > 1).map(o => { const {p} = o; let L = 0; for (let i = 1; i < p.length; i++) L += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const X = o.x ?? 0;
    return {p, w: o.w, c: x => [typeof o.age === 'function' ? o.age(x) : o.age ?? 0, typeof o.a === 'function' ? o.a(x) : o.a ?? 1, typeof o.heat === 'function' ? o.heat(x) : o.heat ?? 1, X + x * L / 100]}; }))};
};
const WAKE = REAL + RAMP + `
vec4 fx(vec2 p){p.y=-p.y;vec2 P=p*R0;float x=dot(P,e)+len*.5,y=dot(P,vec2(-e.y,e.x)),sx=clamp(x/len,0.,1.),q=t-(T0+du*(1.-pow(1.-sx,1./pw)));if(q<=0.||length(p)>1.)return vec4(0.);
  float ends=smoothstep(-.45,.10,x)*smoothstep(len+.30,len-.15,x),sg=sign(y)*7.,ay=abs(y);
  float xs=x+ay*(.55+1.5*noise(vec2(x*.9+sg,sd))),n=noise(vec2(xs*2.1,ay*.9-q*1.5+sd+sg)),m=noise(vec2(xs*6.5,ay*1.3-q*2.5+sd*2.+sg)),l=noise(vec2(xs*15.,ay*1.8-q*3.5+sd*3.+sg)),g=ay-(.08+wd*(1.-exp(-q*6.5)))*(.72+.56*n);
  float wv=exp(-max(g,0.)*16.)*(exp(-max(-g,0.)*8.)*.9+exp(-max(-g,0.)*2.2)*(.14+.45*pow(m,2.)+.75*pow(l,3.)))*exp(-q*3.4)*(.35+.9*n),mid=exp(-y*y*34.)*exp(-q*8.)*(.4+.7*m);
  vec2 c=mc+P,r=vec2(bdT[0]*c.x+bdT[1]*c.y+bdT[2],bdT[3]*c.x+bdT[4]*c.y+bdT[5]),f=.5-abs(fract(r)-.5);float d=min(f.x,f.y),ln=(exp(-d*d*2600.)+exp(-d*16.)*.22)*exp(-max(ay-.25,0.)*2.6)*exp(-q*4.2)*(.55+.6*n);
  float H=(wv*1.25*mix(smoothstep(.015,.085,q),1.,md)+mid*.9*md+ln*.95*mix(.45,1.,md))*ends;return vec4(ramp(H)*H*1.5*k,clamp(H*.30*k,0.,.6));}`;
/** P から G まで(マス)。T0 走り出し、du 走る秒、pw 速さの形(1-(1-k)^pw)、wd 左右へ開くマス */
const wake = (s, {P, G, T0, du, pw = 1.7, wd = .85, pal, seed = 1, k = 1, from = T0, md = 1}) => {
  const len = hypot(G[0] - P[0], G[1] - P[1]) || .01, mc = [(P[0] + G[0]) / 2, (P[1] + G[1]) / 2], R = len / 2 + wd + .6;
  const m = s.decal({cell: mc, size: R * 2, frag: WAKE, u: {R0: R, e: [(G[0] - P[0]) / len, (G[1] - P[1]) / len], mc, len, T0: (s.real ?? (x => x))(T0), du: s.real ? s.real(T0 + du) - s.real(T0) : du, pw, wd, k, md, sd: seed * 2.3, ...palU(pal)}});
  s.tick(t => { m.on = t > from && t < T0 + du + 1.1; }); return m;
};
const FOG = `
vec4 fx(vec2 p){float r=length(p);if(r>1.)return vec4(0.);vec2 d=p/max(r,.001);d.y=-d.y;float R=r*R0,n0=noise(d*3.+sd);
  float an=dot(d,dir)+(n0-.5)*.45,win=wid>3.?1.:smoothstep(cos(wid),mix(cos(wid),1.,.75),an);if(win<=0.)return vec4(0.);
  vec2 P=vec2(p.x,-p.y)*R0/max(1.+flow,.25);float n=fbm(P*1.9+sd),m=fbm(P*4.6+n*2.2+sd*2.-vec2(0.,t*.35)),F=R-go*(.70+.55*n0);
  float b=smoothstep(.15,-.55,F)*smoothstep(hole-.3,hole+.9,R+(n-.5)*.8)*win*smoothstep(1.,.8,r);b*=smoothstep(.24,.84,n*.60+m*.62);
  vec3 c=mix(s3,s2,smoothstep(.25,.85,m))*(.55+.6*n)+lc*pow(m,2.)*lit*exp(-R*1.1)*2.2;return vec4(c*b*k,b*k*op);}`;
/** 床を低く這う砂煙。set({k 濃さ, go 先頭(マス), hole 中の空き, flow 流れ, lit 光の照り}) */
const fog = (s, {cell, R = 2, pal, light = [1, .7, .24], dir = [1, 0], wid = 9, seed = 1, op = .8, layer = 'floor'}) => {
  const at = spotOf(cell), m = s.decal({cell: at(), size: R * 2, layer, frag: FOG, u: {R0: R, k: 0, go: R, hole: -1, flow: 0, lit: 0, dir, wid, op, lc: light, sd: seed * 2.9, ...palU(pal)}});
  return {u: m.u, set(k, o = {}) { m.on = k > .003; if (!m.on) return; m.move(...at(), R * 2); m.u.k = k; for (const n in o) m.u[n] = o[n]; }};
};

return { RAMP, palU, rays, band, wake, fog };
};
