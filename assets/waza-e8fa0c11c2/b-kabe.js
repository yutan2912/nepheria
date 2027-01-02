// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_壁」から作った。ここは直さない
export default (yobu) => {
const {ground, cellPx} = yobu("舞台");
const {palU} = yobu("部品_術");
const {abs, sin, min} = Math;
const 琥珀 = {core: [1, .98, .92], mid: [1, .77, .40], deep: [.10, .15, .28]};
const 形 = `
vec4 wl(vec2 q,float a,float b){float s=clamp(q.x/a,-1.,1.),c=sqrt(1.-s*s);return vec4((asin(s)-ph)/TH,(q.y+b*c)/ht,c,smoothstep(0.,1.5,a-abs(q.x)));}
float dE(float m,float y,float a){float u=abs(m),z=1.-min(1.,max(y,0.)/.66),w=1.-tp*z*z,T=.90+.10*(1.-min(1.,u/.70))-.17*max(0.,(u-.70)/.30);return min((w-u)*TH*a*.82,(T-y)*ht*.86);}
float gs(float x){return exp(-x*x);}`;
const A = 形 + `
vec4 fx(vec2 p){vec2 q=p*hf+vec2(0.,oy);vec4 F=wl(q,a,b),I=wl(q-vec2(0.,tk),a,b);
  float sg=F.x<0.?-1.:1.,m=F.x-sg*of,si=I.x<0.?-1.:1.,mi=I.x-si*of,ds=dE(m,F.y,a),dm=sg*m*TH*a,di=min(dE(mi,I.y,a),si*mi*TH*a+2.);
  float fo=smoothstep(0.,1.3,min(ds,dm+1.3))*step(0.,F.y)*F.w,bk=smoothstep(0.,1.3,di)*step(0.,I.y)*I.w*(1.-fo);
  float th=F.x*TH+ph,fr=pow(1.-F.z*.80,2.2),e=th*1.1+(F.y-.5)*.46+sg*.10,n=fbm(vec2(e*4.+sd,F.y*3.));
  float rf=.62*gs((e+.52)*7.5)+.34*gs((e+.24)*24.)+.46*gs((e-.58)*5.5)+.26*gs((e-.92)*19.);rf*=.50+.8*n;
  float ln=smoothstep(3.4,1.2,ds),bv=smoothstep(15.,2.,ds),be=smoothstep(12.,16.,ds)*smoothstep(20.,16.,ds),se=gs(dm/1.7)*(of<.01?.42:.9),he=hot*(exp(-dm/(2.5+8.*hot))+.03*exp(-dm/80.)),fl=exp(-F.y*5.5);
  vec3 c=s3*(.42+.5*fl)+vec3(.36,.50,.82)*(rf*.80+fr*.35+be*.12)+s2*(bv*.22+fr*.24+fl*.13*(.4+cool)+rf*.18)+s1*(ln*.85+se*.7+rf*rf*.42)+(s2*1.3+s1*.7)*he;
  float al=clamp(.30+.30*fr+.20*rf+.45*ln+.4*he,0.,.86);
  float rm=.45+.55*fbm(vec2(I.x*9.+sd,I.y*5.));vec3 ci=s1*rm*.80+s2*(.30+hot*.6);
  float ps=atan((F.x*TH)*1.25,F.y+.20)+(n-.5)*.16,t1=pow(ridge(vec2(ps*12.+sd,F.y*1.4-t*.35)),7.),t2=pow(ridge(vec2(ps*27.+sd*2.,F.y*2.4-t*.6)),9.),rr=length(vec2(F.x*TH*1.5,(F.y-.40)*1.2)),wv=gs((rr-pu)*6.);
  float fi=(t1+.8*t2)*fil*(.22+1.7*wv+.40*hot);c+=mix(s2,s1,clamp(fi,0.,1.))*fi+(s2*.5+s1*.25)*wv*fil*.10;al=clamp(al+fi*.25,0.,.88);
  float z1=1.-min(1.,max(F.y,0.)/.66),ou=(abs(m)-(1.-tp*z1*z1))*TH*a,tr=smr*step(0.,ou)*step(.5,sg*m+.5)*exp(-ou/64.)*(.10+1.3*pow(ridge(vec2(F.y*19.+sd,ou*.003)),3.))*smoothstep(0.,.05,F.y)*smoothstep(.90,.70,F.y)*F.w;
  float yb=F.y*ht,gr=(yb<0.?exp(yb/7.):0.)*smoothstep(0.,16.,min(ds,dm+16.))*F.w*(.30+.55*cool);
  return vec4(c*fo+ci*bk*.85+s2*gr+(s2*.8+s1*.35+vec3(.10,.16,.34))*tr,al*fo+.72*bk+tr*.18)*k;}`;
const B = 形 + `
vec4 fx(vec2 p){vec2 q=p*hf+vec2(0.,oy);vec4 F=wl(q,a,b);float ds=dE(F.x,F.y,a),y=F.y,x=F.x*TH;if(ds<-26.||F.w<=0.)return vec4(0.);
  float n=fbm(vec2(x*2.6+sd,y*2.2-t*.25)),r=length(vec2(x*.95,(y-.42)*1.75)),ps=atan(x*1.25,y+.22)+(n-.5)*.20,rag=ds+(n-.5)*20.,i=smoothstep(-3.,9.,rag)*smoothstep(-.02,.02,y);
  float a1=pow(ridge(vec2(ps*13.+sd,y*1.5-t*.45)),7.),a2=pow(ridge(vec2(ps*29.+sd*2.,y*2.6-t*.8)),9.),ed=exp(-max(rag,0.)/15.),fr=pow(1.-F.z*.80,2.4),wv=gs((r-pu)*7.)*cool;
  float H=i*(ed*(.30+1.05*a1+.9*a2)+(.10+.34*fr)*(.35+a1+.7*a2)+.07+.30*a1*(.4+y)+wv*(.22+1.0*a1+.7*a2)+.26*exp(-y*7.)*(.5+a1)+hot*(.10+.42*a1));
  vec3 c=vec3(.30,.44,.80)*i*(.12+.30*fr+.22*a2)+mix(s3,s2,smoothstep(.06,.55,H))*H*1.05+s1*smoothstep(.52,1.25,H)*.95;
  return vec4(c,clamp(i*(.16+.10*fr)+H*.34,0.,.72))*k*F.w;}`;
const C = 形 + `
vec4 fx(vec2 p){vec2 q=p*hf+vec2(0.,oy);vec4 F=wl(q,a,b);float ds=dE(F.x,F.y,a),y=F.y,x=F.x*TH,yb=y*ht;if(F.w<=0.||ds<-20.)return vec4(0.);
  float n=fbm(vec2(x*5.+sd,y*1.6-ft*1.1)),s=pow(ridge(vec2(x*6.5+(n-.5)*.7+sd,y*.55-ft)),4.),f=pow(ridge(vec2(x*17.+n*.6+sd*3.,y*.8-ft*1.7)),6.),top=g*(1.02+(1.-g)*(.55*(s+f)-.35)),up=smoothstep(0.,.035+.10*(1.-cool),top-y)*step(.001,g);
  float i=smoothstep(0.,2.,ds)*step(0.,y)*up,ln=smoothstep(4.,1.2,ds)*smoothstep(.05,.5,y),hd=gs((y-top)*9.)*step(.001,g)*(1.-cool*.0)*hot,fl=exp(-y*3.6),fr=pow(1.-F.z*.80,2.2);
  float H=i*(fl*(.50+.9*s+.6*f)*(.55+.45*hot)+(.09+.5*s+.42*f)*(.50+.5*fr+.55*hot)+ln*.80+.22*exp(-max(ds,0.)/16.)+hd*.8);
  float c1=smoothstep(0.,.10,cut-abs(F.x)*.98),cu=(gs(yb/2.6)*1.25+.40*exp(-abs(yb)/11.))*c1*smoothstep(-8.,6.,ds+8.)*(.55+.45*hot+.3*(1.-g));
  vec3 c=vec3(.30,.44,.80)*i*(.16+.30*fr)+mix(s3,s2,smoothstep(.05,.5,H))*H*1.05+s1*smoothstep(.55,1.3,H)*.95+(s2*.9+s1*.8)*cu;
  return vec4(c,clamp(i*(.18+.10*fr)+H*.32+cu*.4,0.,.76))*k*F.w;}`;
const FR = {A, B, C};
function wall(s, {cell, style = 'A', R = 2.05, h = 238, TH = .50, ph = .07, pal = 琥珀, seed = 1}) {
  const m = s.quad({size: 10, layer: 'front', frag: FR[style], u: {hf: [1, 1], oy: 0, a: 1, b: 1, ht: 1, ph, TH, tk: 9, tp: {A: .56, B: .30, C: .20}[style], k: 0, fil: 0, smr: 0, of: 0, hot: 0, pu: -1, cut: 0, g: 1, ft: 0, cool: 1, sd: seed * 3.7, ...palU(pal)}});
  return {R, TH, ph, set({k = 1, far = .95, wz = 1, hz = 1, of = 0, fil = 0, smr = 0, hot = 0, pu = -1, cut = 1, g = 1, ft = 0, cool = 1}) { m.on = k > .004; if (!m.on) return;
    const [u, v] = cell, K = cellPx(u, v), [x, y] = ground(u, v), A = K * R, D = abs(ground(u, v + .5)[1] - ground(u, v - .5)[1]), B = D * R, H = h * K / 97.4 * hz, hi = H * 1.05 - B * .80, lo = -B - 26, hh = (hi - lo) / 2, cy = (hi + lo) / 2;
    const hw = A * Math.min(1, sin(min(1.57, TH * (1.1 + of) + abs(ph)))) + 12 + (smr > 0 ? A * .5 : 0); m.set(x, y - D * (R - far) - cy, hw * 2, hh * 2); Object.assign(m.u, {hf: [hw, hh], TH: TH * wz, tk: 9 * K / 97.4, oy: cy, a: A, b: B, ht: H, k, of, fil, smr, hot, pu, cut, g, ft, cool}); }};
}
const YUKA = `
float gs(float x){return exp(-x*x);}
vec4 fx(vec2 p){vec2 q=vec2(p.x*hf.x,-p.y*hf.y+oy)/vec2(kk,kk*sq);float r=length(q),th=atan(q.x,q.y)-ph,d=r-R,an=abs(th)/TH;if(d<-.4||q.y<0.)return vec4(0.);
  float n=fbm(vec2(th*5.+sd,d*1.3)),s=pow(ridge(vec2(th*15.+n*.8+sd,d*.30)),3.5),f=pow(ridge(vec2(th*38.+n*1.2+sd*3.,d*.5)),5.),se=smoothstep(1.75,.55,an),on=smoothstep(-.02,.05,d);
  float lv=fbm(vec2(th*9.+sd*2.,3.)),ry=ray*on*(s*.8+f*1.3+.02)*se*exp(-d*(1.7-1.3*lv))*(.25+1.3*lv)*smoothstep(-.02,.35,d)*smoothstep(rg,rg-.7,d),w=d-wf*(.25+1.25*lv),wa=wv*on*exp(-max(-w,0.)*2.0)*smoothstep(.45,-.35,w)*smoothstep(.0,.30,d)*(.04+.8*s+1.1*f)*(.3+1.2*lv)*smoothstep(1.9,.8,an)*(.45+.9*n);
  float rl=rail*smoothstep(tip-.02,tip+.10,an)*smoothstep(2.5,1.1,an)*(gs(d/.030)*(.35+1.2*n)+.34*exp(-abs(d)*8.)*(.4+n)),ca=pow(ridge(vec2(th*7.+n*1.4+t*.06,d*1.7-n)),6.)*cs*on*se*exp(-d*1.2);
  float H=ry+wa+rl+ca;vec3 c=mix(s3*1.4,s2,smoothstep(.04,.40,H))*H+s1*smoothstep(.45,1.2,H)*.9;return vec4(c,clamp(H*.22,0.,.4));}`;
function floorLight(s, {cell, w, pal = 琥珀, seed = 1, reach = 3.1}) {
  const m = s.quad({size: 10, layer: 'floor', frag: YUKA, u: {hf: [1, 1], oy: 0, kk: 97, sq: .64, R: w.R, TH: w.TH, ph: w.ph, ray: 0, rg: 0, wv: 0, wf: 0, rail: 0, tip: 0, cs: 0, sd: seed * 2.3, ...palU(pal)}});
  return {set({ray = 0, rg = 0, wv = 0, wf = 0, rail = 0, tip = 0, cs = 0}) { m.on = ray + wv + rail + cs > .004; if (!m.on) return; const [u, v] = cell, K = cellPx(u, v), [x, y] = ground(u, v), D = abs(ground(u, v + .5)[1] - ground(u, v - .5)[1]), y0 = y - D * (w.R - .95), top = D * (w.R * .42), bot = D * (w.R + reach), hw = K * (reach + 1.4), hh = (bot - top) / 2, oy = (bot + top) / 2;
    m.set(x, y0 + oy, hw * 2, hh * 2); Object.assign(m.u, {hf: [hw, hh], oy, kk: K, sq: D / K, ray, rg, wv, wf, rail, tip, cs}); }};
}
const TSUGI = `
float gs(float x){return exp(-x*x);}
vec4 fx(vec2 p){vec2 q=vec2(p.x*hf.x,(p.y*.5+.5)*hf.y*2.);float y=q.y/ht,n=fbm(vec2(q.x*.02+sd,y*2.-t*1.4)),x=q.x-ox*y*ht;
  float bw=2.2+7.*hot,be=(gs(x/bw)+.13*exp(-abs(x)/(9.+16.*hot)))*smoothstep(0.,.06,y)*(y<1.?1.:exp(-(y-1.)/(.10+.62*up)))*smoothstep(1.+1.15*up,.7+.8*up,y)*(.65+.7*n);
  vec2 o=vec2(q.x,q.y-ht*.12);float r=length(o)/ht,a=atan(o.x,max(o.y,.001)),s=pow(ridge(vec2(a*9.+sd+n*.3,r*.35-t*.25)),4.),f=pow(ridge(vec2(a*23.+sd*2.,r*.6-t*.5)),6.);
  float fa=(s+.8*f)*smoothstep(1.15,.25,abs(a))*(.10*smoothstep(.10,.5,r)+.90*smoothstep(.66,.98,r))*exp(-max(r-.8,0.)*(3.2-2.1*up))*smoothstep(2.1,1.2,r)*step(0.,o.y);
  float H=be*hot*1.25+fa*fan;vec3 c=mix(s3,s2,smoothstep(.03,.40,H))*H*1.1+s1*smoothstep(.40,1.15,H)*.9;return vec4(c,clamp(H*.26,0.,.5));}`;
function seam(s, {cell, w, h, pal = 琥珀, seed = 1}) {
  const m = s.quad({size: 10, layer: 'front', frag: TSUGI, u: {hf: [1, 1], ht: 1, ox: 0, hot: 0, up: 0, fan: 0, sd: seed * 4.1, ...palU(pal)}});
  return {set({hot = 0, up = 0, fan = 0}) { m.on = hot + fan > .004; if (!m.on) return; const [u, v] = cell, K = cellPx(u, v), [x, y] = ground(u, v), D = abs(ground(u, v + .5)[1] - ground(u, v - .5)[1]), H = h * K / 97.4, bx = x + sin(w.ph) * K * w.R, by = y + D * .95, hw = H * 1.35, hh = H * 1.15; m.set(bx, by - hh, hw * 2, hh * 2); Object.assign(m.u, {hf: [hw, hh], ht: H, hot, up, fan}); }};
}

return { 琥珀, wall, floorLight, seam };
};
