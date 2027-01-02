// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_置き物」から作った。ここは直さない
export default (yobu) => {
const {ground, cellPx, smooth, seg, mix} = yobu("舞台");
const {RAMP, palU} = yobu("部品_流");
const {PAL} = yobu("色");
const 火 = yobu("部品_火煙");
const {sin, cos, PI, abs, max, min, round, sqrt} = Math, TAU = PI * 2;
const {STONE} = yobu("部品_石絵");
const PW = 340, PH = 520, PU = 250, PF = 110;
const PIL = `vec4 fx(vec2 p){vec2 q=vec2(p.x*fl*.5+.5,p.y*.5+.5);vec2 w=vec2(1./3.,1.);vec2 a=vec2(clamp(q.x,.003,.997),q.y)*w;vec4 c=texture(im,a),v=texture(im,a+vec2(1./3.,0.)),m=texture(im,a+vec2(2./3.,0.));if(m.r<.02)return vec4(0.);v.rgb/=m.r;
  float h=v.g*1.5,cr=min(floor(h/.205),6.),th=(cr+.75*v.b)/7.,on=smoothstep(th,th+.012,up*1.02),nw=exp(-max(up*1.02-th,0.)*9.)*hot;if(on<=0.)return vec4(0.);
  float g=clamp(v.r,0.,1.),br=.86+.14*noise(vec2(h*3.-t*.5,cr*1.7+sd)),G=g*heat*br;vec3 k0=c.rgb*(1.-.45*min(G,1.))*lt;k0+=m.r*(s3*G*1.3+s2*(pow(g,1.6)*heat*br*1.25)+s1*pow(g,4.)*heat*.9+(s2*(.35+1.3*g)+s1*.35)*nw*(.55+.45*noise(vec2(h*9.,v.b*9.)))+s2*m.g*.10*heat);
  k0=mix(k0,(s1*.9+.1)*m.r,hit*(.55+.45*m.g));float al=m.r*mix(1.,.34,thin*smoothstep(.30,.62,h));return vec4(k0*al/max(m.r,.01),al)*on*k;}`;
const SHD = `vec4 fx(vec2 p){p.y=-p.y;vec2 q=p*1.5;float a=exp(-dot(q*vec2(1.75,2.0),q*vec2(1.75,2.0))*1.5)*.62;vec2 d=normalize(vec2(.84,-.54));float x=dot(q,d),y=dot(q,vec2(-d.y,d.x));a=max(a,smoothstep(-.1,.15,x)*smoothstep(1.25,.25,x)*smoothstep(.42,.16,abs(y)+.05*x)*.40);return vec4(s2*lamp*exp(-dot(q,q)*3.6)*.34*k,a*k);}`;
const actors = s => ['A', 'B', 'C', 'D', 'E', 'F'].map(n => s.actor[n]).filter(Boolean);
const pillar = (s, {cell, seed = 1, pal = PAL.付与}) => {
  const at = [...cell], K = cellPx(...at) / 97.4, g = ground(...at), z = 97.4 * K / PU, im = s.texture(STONE[(seed - 1) % 3], {mip: true}), fl = seed > 3 ? -1 : 1;
  const sh = s.decal({cell: at, size: 3, layer: 'floor', frag: SHD, u: {k: 0, lamp: 0, ...palU(pal)}}), m = s.quad({size: 10, layer: 'token', frag: PIL, u: {im, k: 0, up: 1, heat: .5, hot: 0, hit: 0, thin: 0, lt: 1, fl, sd: seed * 2.7, ...palU(pal)}});
  m.mesh.renderOrder = round(at[1] * 100); m.on = sh.on = false;
  let st = {k: 0, heat: 0}; 火.motes(s, 9, 900 + seed, r => { const p = r(), x = (r() - .5) * 34, q = 1.9 + 1.1 * r(), z_ = 2.2 + 2.4 * r() ** 2, f = r() * TAU; return t => { const j = (t / q + p) % 1; return st.k < .05 || st.up < 1 ? null : {x: g[0] + (x + 7 * sin(j * 4 + f)) * K, y: g[1] - (118 + 62 * j) * K, size: z_, hot: .8 - .4 * j, gain: 1.5 * st.k * min(1, st.heat * 1.6) * sin(PI * j)}; }; }, {pal});
  return {cell: at, top: [g[0], g[1] - 126 * K], K, set({k = 1, up = 1, heat = .5, hot = 0, hit = 0, dx = 0, dy = 0, lt = 1} = {}) {
    st = {k, up, heat}; m.on = sh.on = k > .003 && up > .005; if (!m.on) return; let th = 0;
    for (const a of actors(s)) { if ((a.alpha ?? 1) < .2) continue; const [u, v] = a.cellAt, gx = abs(ground(u, v)[0] - g[0]) / K, b = at[1] - v; th = max(th, smooth(1 - seg(gx, 30, 76)) * smooth(seg(b, .25, .6)) * (1 - smooth(seg(b, 2.3, 2.9)))); }
    m.set(g[0] + dx, g[1] + dy - (PH / 2 - PF) * z, PW * z, PH * z); Object.assign(m.u, {k, up, heat, hot, hit, thin: th, lt}); sh.u.k = k * smooth(seg(up, 0, .5)); sh.u.lamp = heat; }};
};
const WELL = RAMP + `
float web(vec2 q,float w){float v=9.;for(int i=0;i<3;i++){float f=float(i);q+=vec2(sin(q.y*2.1+w+f*1.9),cos(q.x*2.3-w*.9+f*2.7))*.42;v=min(v,abs(sin(q.x*2.3+f)+cos(q.y*2.5-f*1.3)));}return smoothstep(.55,0.,v);}
float hgt(vec2 P){vec2 o=P-vec2(-.045,.03)-.035*vec2(sin(t*1.3),cos(t*1.7));float r=length(o*vec2(1.,1.15)),n=noise(P*4.2+vec2(sd,-t*.35));return up*(.125*exp(-r*r*34.)*(.80+.16*sin(t*4.1)+.55*noise(vec2(t*2.3,sd)+o*9.))+.016*exp(-r*2.2)*sin(r*22.-t*4.3+n*5.))+.034*n+.013*noise(P*8.5-vec2(t*.42,sd));}
float env(vec3 r){return .55*smoothstep(.50,.98,r.z)+1.5*pow(max(dot(r,normalize(vec3(-.46,-.50,.73))),0.),46.)+.50*pow(max(dot(r,normalize(vec3(.52,-.62,.58))),0.),22.);}
vec4 fx(vec2 p){p.y=-p.y;vec2 P=p*R0;float r=length(P);if(r>R0||k<=0.)return vec4(0.);vec2 d=P/max(r,.001);float n0=noise(d*1.3+sd),n1=noise(d*3.3+sd*2.),e1=fbm(P*4.+sd),ed=rad*(.345+.085*n0+.030*n1),sk=rad*(.47+.15*n0)+(e1-.5)*.24,in_=smoothstep(-.008,.010,ed-r),pad=0.,wt=smoothstep(-.10,.12,sk-r);if(wt<=0.&&in_<=0.)return vec4(0.);
  for(int i=0;i<4;i++)P=p*R0+vec2(0.,1.45*max(hgt(P)-.022,0.)*in_);r=length(P);vec2 e=vec2(.008,0.);float h=hgt(P);vec3 N=normalize(vec3(-(hgt(P+e.xy)-h)/e.x,-(hgt(P+e.yx)-h)/e.x,1.)),E=vec3(0.,.851,.525),R=2.*dot(N,E)*N-E;float F=.13+.87*pow(1.-clamp(dot(N,E),0.,1.),3.2),sky=env(R);
  vec2 v=vec2(N.x*.45,-.82+N.y*.45);float D=.60,hz=D,g0=-1.,q0=0.;for(int i=0;i<=12;i++){float q=D*float(i)/12.;vec2 w=P+v*q;float l=length(w);vec2 m=w/max(l,.001);float g1=l-rad*(.345+.085*noise(m*1.3+sd)+.030*noise(m*3.3+sd*2.))*(1.-.40*q/D);if(g1>0.){hz=i==0?0.:mix(q0,q,clamp(-g0/max(g1-g0,1e-4),0.,1.));break;}g0=g1;q0=q;}
  vec2 W=P+v*hz;float q=hz/D,ca=web(W*3.1+sd,t*.95),ca2=web(W*4.7-sd,-t*.8);vec3 tq=s2*.62+s1*.10,c=mix(tq,s3*.30,smoothstep(0.,.85,q));c*=.72+.55*noise(vec2(atan(W.y,W.x)*2.6+sd,hz*9.));c+=(s2*.50+s1*.26)*(ca*.55+ca2*.30)*(1.-.72*q);
  c+=(s2*.75+s1*.42)*glow*exp(-dot(W,W)*26.)*q*(.55+.12*sin(t*1.047));c=c*(1.-.6*F)+(s1*.75+s2*.25)*sky*F*3.4;c+=s1*up*exp(-r*r*70.)*pow(noise(P*19.-vec2(0.,t*2.1)),2.5)*1.5;
  float rim=exp(-pow((ed-r-.012)/.012,2.))*smoothstep(.25,.8,noise(d*2.4+vec2(t*.35,sd)));c+=s1*rim*.75;
  float fl=wt*(1.-in_),gs=smoothstep(.50,.78,fbm(p*R0*7.+vec2(sd,t*.16))+.12*n0);vec3 f=s3*.16+(s1*.5+s2*.5)*gs*.40;vec3 o=c*in_+f*fl;float a=in_*.98+fl*.42;return vec4(o*k,a*k);}`;
const well = (s, {cell, seed = 1, pal = PAL.海}) => {
  const at = [...cell], K = cellPx(...at) / 97.4, g = ground(...at), m = s.decal({cell: at, size: 1.6, div: 20, layer: 'floor', frag: WELL, u: {R0: .8, k: 0, rad: 1, up: 1, glow: 1, sd: seed * 3.7, ...palU(pal)}}), hz = s.decal({cell: at, size: 3, layer: 'floor', frag: RAMP + `vec4 fx(vec2 p){float r=length(p);return vec4(s2*exp(-r*r*8.)*.085*k*smoothstep(1.,.6,r),0.);}`, u: {k: 0, ...palU(pal)}}); let st = {k: 0};
  火.motes(s, 20, 910 + seed, r => { const p = r(), a = r() * TAU, d = .30 * sqrt(r()), q = 2.0 + 1.4 * r(), z = 2.6 + 3.6 * r() ** 2, f = r() * TAU, [x, y] = ground(at[0] + cos(a) * d, at[1] + sin(a) * d), h = 46 + 62 * r(); return t => { const j = (t / q + p) % 1; return st.k < .05 || !(st.up > .2) ? null : {x: x + 8 * sin(j * 4 + f) * K, y: y - h * j * K, size: z * (1 - .4 * j), stretch: 1.2, hot: .95 - .5 * j, gain: 1.9 * st.k * min(1, j * 6) * (1 - j)}; }; }, {pal: PAL.MP});
  return {cell: at, set({k = 1, rad = 1, up = 1, glow = 1} = {}) { st = {k: k * smooth(seg(rad, .5, 1)), up}; m.on = hz.on = k > .003 && rad > .02; if (!m.on) return; Object.assign(m.u, {k, rad, up, glow}); hz.u.k = k * glow * rad; }};
};
const WAIT = RAMP + `
float web(vec2 q,float w){float v=9.;for(int i=0;i<3;i++){float f=float(i);q+=vec2(sin(q.y*2.1+w+f*1.9),cos(q.x*2.3-w*.9+f*2.7))*.42;v=min(v,abs(sin(q.x*2.3+f)+cos(q.y*2.5-f*1.3)));}return pow(smoothstep(.62,0.,v),1.6);}
vec4 fx(vec2 p){p.y=-p.y;vec2 P=p*R0;float l=length(P),n=fbm(P*2.6+sd+t*.05);if(l>R0)return vec4(0.);float bt=.5+.5*sin(t*1.0472),sf=smoothstep(.60,.10,l+(n-.5)*.12);
  vec2 wv=vec2(noise(P*4.+vec2(t*.35,sd))-.5,noise(P*4.-vec2(sd,t*.31))-.5)*.10,O=P+wv+vec2(0.,.06);float r=length(O),orb=exp(-pow(r/.27,3.)),hl=exp(-r*r*7.);
  float ca=web(P*2.7+wv*2.+sd,t*.50),c2=web(P*4.1-wv*2.+4.,-t*.40);
  float H=(orb*(.34+.14*bt)+hl*.16+(ca*.50+c2*.26)*(.05+.80*hl)*sf)*lit;
  vec3 c=ramp(H*.90)*(.05+1.02*H);return vec4(c*sf*k,clamp((.30*sf+H*.30)*sf,0.,.8)*k);}`;
const BEAM = RAMP + `vec4 fx(vec2 p){float y=p.y*.5+.5,x=p.x+.10*y*sin(t*.6+sd),w=mix(.66,.94,y),e=smoothstep(w,w*.15,abs(x)),f=smoothstep(.02,.26,y+.10*(1.-x*x))*pow(1.-y,1.35),s=noise(vec2(x*4.+sd,t*.22))*.6+noise(vec2(x*10.-sd,-t*.30+y*.6))*.55,H=e*f*(.52+.52*s*s)*heat;return vec4(ramp(H*.9)*(.05+H)*k,clamp(H*.16,0.,.3)*k);}`;
const wait = (s, {cell, seed = 1, pal = PAL.命}) => {
  const at = [...cell], K = cellPx(...at) / 97.4, g = ground(...at), m = s.decal({cell: at, size: 1.7, div: 20, layer: 'floor', frag: WAIT, u: {R0: .85, k: 0, lit: 1, sd: seed * 2.9, ...palU(pal)}}), hz = s.decal({cell: at, size: 3.2, layer: 'floor', frag: RAMP + `vec4 fx(vec2 p){float r=length(p);return vec4(s2*exp(-r*r*6.5)*.15*k*smoothstep(1.,.6,r),0.);}`, u: {k: 0, ...palU(pal)}}), bm = s.quad({size: 10, layer: 'token', frag: BEAM, u: {k: 0, heat: 1, sd: seed * 1.3, ...palU(PAL.風)}}); bm.mesh.renderOrder = round(at[1] * 100) - 20; let st = {k: 0};
  火.motes(s, 16, 920 + seed, r => { const p = r(), x = (r() - .5) * 74, y0 = (r() - .5) * 30, q = 2.6 + 1.6 * r(), z = 2.4 + 3.6 * r() ** 2, f = r() * TAU, h = 60 + 90 * r(); return t => { const j = (t / q + p) % 1; return st.k < .05 ? null : {x: g[0] + (x + 9 * sin(j * 3.4 + f)) * K, y: g[1] + (y0 - h * j) * K, size: z, hot: .95 - .4 * j, gain: 1.7 * st.k * sin(PI * j)}; }; }, {pal: PAL.風});
  return {cell: at, set({k = 1, lit = 1, beam = 1} = {}) { st = {k: k * beam}; m.on = hz.on = k > .003; bm.on = k * beam > .003; if (!m.on) return; Object.assign(m.u, {k, lit}); hz.u.k = k * lit; bm.u.k = k * beam; bm.set(g[0], g[1] - 92 * K, 120 * K, 214 * K); }};
};

return { pillar, well, wait };
};
