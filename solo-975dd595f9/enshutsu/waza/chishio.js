// 試す/enshutsu/utsusu.mjs が、VFX支部の「血潮の暴風域」から作った。ここは直さない
export default (yobu) => {
const {THREE, W, H, CELL, seg, mix, smooth, easeIn, easeOut, blast, clamp, rng, ground, cellPx} = yobu("舞台");
const {PAL} = yobu("色");
const {sigil} = yobu("部品_陣");
const {sin, cos, exp, log, max, min, abs, PI, hypot, floor, round, atan2, sqrt} = Math, TAU = PI * 2;
const HIT = 1.35, U = 7.5, V = 9.5; let K = 1;        // K は、Aの足元での大きさの倍率。撃つたびに決め直して、式の KK に入れる
const sized = f => f.replaceAll('KK', K.toFixed(4));
const info = {sec: 3.9, stops: [], HIT, bloom: .15, light: .55};
const W0 = 2.6, W1 = 44, KW = log(W1 / W0) / HIT, W2 = 17;
/** 回る速さ(rad/秒) */
const spin = t => t < HIT ? W0 * exp(KW * t) : W2 + (W1 - W2) * exp(-3.2 * (t - HIT));
/** 回った角 */
const turn = t => t < HIT ? (spin(t) - W0) / KW : (W1 - W0) / KW + W2 * (t - HIT) + (W1 - W2) / 3.2 * (1 - exp(-3.2 * (t - HIT)));
/** 嵐の半径(マス)。始めは外から寄って来て、当たりへ向けて、どんどん速く締まる */
const wide = t => mix(4.1, 3.35, easeOut(seg(t, 0, .30))) * (1 - .32 * seg(t, .2, 1.2) ** 1.3) * (1 - .86 * seg(t, 1.10, HIT) ** 2.4);
/** 赤く染まった所の広さ(嵐の半径を1とする) */
const dyed = t => mix(.05, 1.35, smooth(seg(t, .16, 1.18)));
/** 帯の巻きのきつさ */
const curl = t => 1.15 + 1.9 * seg(t, .1, HIT) ** 1.5;
const v3 = a => `vec3(${a.map(x => x.toFixed(3)).join()})`;
const LIB = `
const vec3 S0=${v3(PAL.海.core)},S1=${v3(PAL.海.mid)},S2=${v3(PAL.海.deep)},B0=${v3(PAL.血.core)},B1=${v3(PAL.血.mid)},B2=${v3(PAL.血.deep)};
const float TAU=6.2831853;
float pn(vec2 p,vec2 n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 x=mod(vec4(i.x,i.x+1.,i.y,i.y+1.),n.xxyy);return mix(mix(hash(x.xz),hash(x.yz),f.x),mix(hash(x.xw),hash(x.yw),f.x),f.y);}
float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
`;
const UI = `
float ui(vec2 a0){vec2 q=(vec2(gl_FragCoord.x,1080.-gl_FragCoord.y)-a0)/KK;
  return smoothstep(-1.,2.,box(q-vec2(0.,-121.5),vec2(128.,18.5),7.))*mix(.04,1.,smoothstep(-2.,5.,box(q-vec2(0.,-77.),vec2(51.,20.5),19.)))*mix(.10,1.,smoothstep(-2.,9.,box(q-vec2(0.,64.7),vec2(99.,10.),6.)))*mix(.13,1.,smoothstep(-9.,10.,length(q)-44.));}`;
const STORM = CELL + LIB + UI + `
vec4 fx(vec2 _){
  vec2 px=vec2(gl_FragCoord.x,1080.-gl_FragCoord.y),q0=cellOf(px)-CC,dq=(cellOf(px+vec2(0.,90.))-CC-q0)/90.;
  float hz=-q0.y/dq.y,lo=side>.5?max(0.,hz):0.,hi=side>.5?top:min(top,hz);if(hi<=lo||den<=0.)return vec4(0.);
  float dh=(hi-lo)/30.,jit=hash(px*1.37),T=1.;vec3 C=vec3(0.);
  for(int i=0;i<30;i++){
    float h=hi-(float(i)+jit)*dh;vec2 q=q0+dq*h;float r=length(q),rho=r/R;if(rho>1.3||r<eye*.5)continue;
    float al=atan(-q.y,q.x),l=log(rho+.02),tn=(al+shear*l-phi)/TAU;
    float w=pn(vec2(tn*3.,l*1.4+4.),vec2(3.,99.)),ar=fract(tn*3.+.55*(w-.5)),arm=smoothstep(0.,.85,ar)*smoothstep(1.,.95,ar);
    float n1=pn(vec2(tn*9.,l*2.6+inn+h/46.+40.),vec2(9.,997.)),n2=pn(vec2(tn*24.,l*5.+inn*1.6+h/24.+40.),vec2(24.,997.)),n3=pn(vec2(tn*60.,l*9.+inn*2.2+h/13.+80.),vec2(60.,997.)),n4=pn(vec2(tn*170.+w*3.,l*17.+inn*3.+h/9.+80.),vec2(170.,997.));
    float hair=n1*.36+n2*.29+n3*.19+n4*.16,wall=exp(-pow((rho-.40)/.27,2.)),low=mix(1.,.40,smoothstep(-.3,.5,q.y/r));
    float Hc=top*(.20+.80*wall)*(.40+.60*arm)*low,v=h/max(Hc,1.);
    float rim=smoothstep(1.15,.70,rho+(n1-.5)*.40-.12*arm)*smoothstep(eye*.7,eye*1.3,r+(n1-.5)*.25);
    float d=smoothstep(.0,.26,hair*1.5-.56-v*.42+.34*arm)*rim*smoothstep(1.2,.7,v);if(d<=.003)continue;
    float lit=smoothstep(.10,.95,v)*(.25+1.1*n2),crest=smoothstep(.80,.95,ar)*smoothstep(1.,.965,ar)*smoothstep(.44,.64,n2*.26+n3*.36+n4*.38)*smoothstep(.2,.8,v);
    float red=smoothstep(.13,-.13,rho-dye+(n1-.5)*.55);
    vec3 c=mix(mix(S2,S1,lit*.85),mix(B2,B1,lit*.8),red)*(.22+1.45*lit*(.25+.8*n3+.9*n4*n4*1.4))+mix(S0,B0,red)*crest*1.7;
    float a=1.-exp(-d*dh*.05*den);C+=T*a*c;T*=1.-a;if(T<.03)break;
  }
  float g=side>.5?ui(a0):1.;return vec4(C*g,(1.-T)*g);
}`;
const BLADE = LIB + UI + `
vec4 fx(vec2 p){
  float red=col.x,heat=col.y,al=col.z,sd=floor(col.w),hw=fract(col.w)*200.,x=p.x,y=p.y;if(al<=.004)discard;
  float fy=1./max(hw,.8),n1=noise(vec2(x*3.2+sd,sd)),n2=noise(vec2(x*4.6-t*1.6+sd,y*3.4+sd*2.)),n3=noise(vec2(x*7.-t*3.+sd,y*11.+sd*3.)),n4=noise(vec2(x*2.3+sd*4.,7.));n3=mix(n3,.5,smoothstep(.45,1.1,fy*11.));
  float e=1.-y-.16*n1,cut=smoothstep(0.,max(.04,1.6*fy),e),hair=n2*.55+n3*.45,ee=max(e,0.);
  float body=exp(-ee*1.5)*smoothstep(1.9,.8,e+(n2-.5)*.8)*(.18+1.35*hair*hair*1.6),line=exp(-ee*mix(24.,9.,n4)),fil=pow(1.-abs(2.*n3-1.),8.)*exp(-ee*1.2)*smoothstep(1.7,.9,e);
  float fray=smoothstep(.0,.42,x+.34*(n2-.5)-.12*ee)*smoothstep(1.,.96,x);
  vec3 dk=mix(S2,B2,red),md=mix(S1,B1,red),cr=mix(S0,B0,red);
  vec3 c=dk*body*1.3+md*(body*body*mix(1.25,.85,red)+fil*.7*heat+line*(.70+.45*heat))+cr*line*heat*(.55+.65*heat);
  float a=clamp(body*1.25+line*.6,0.,.95),m=cut*fray*al*(near>.5?ui(a0):1.);return vec4(c*m,a*m);
}`;
const FUNNEL = LIB + UI + `
vec4 fx(vec2 p){
  float fc=clamp(col.x,-1.,1.);if(near>.5?fc<0.:fc>=0.)discard;
  float s=p.y,h=col.y,tn=(p.x-phi)/TAU,fres=1.-abs(fc);
  float w1=pn(vec2(tn*2.,h/190.+sd),vec2(2.,997.))-.5,w2=pn(vec2(tn*5.,h/70.+sd*2.),vec2(5.,997.))-.5,u=tn*mm+h/pit+w1*.60+w2*.22;
  float f=fract(u),fu=fwidth(u),aw=fu>.4?.02:clamp(fu*1.3,.01,.2),cutf=smoothstep(1.,1.-aw,f),g1=1.-f;
  float s1=pn(vec2(tn*4.+sd,u*5.),vec2(4.,5.*mm)),s2=pn(vec2(tn*7.+sd,u*15.),vec2(7.,15.*mm)),s3=pn(vec2(tn*11.,u*40.),vec2(11.,40.*mm));s2=mix(s2,.5,smoothstep(.35,.95,fu*15.));s3=mix(s3,.5,smoothstep(.35,.95,fu*40.));float sr=s1*.40+s2*.34+s3*.26,st=mix(sr,smoothstep(.24,.76,sr),.85),fil=pow(1.-abs(2.*s3-1.),7.)*smoothstep(.3,.7,s2);
  float brk=smoothstep(.22,.58,pn(vec2(tn*3.+3.,h/90.+sd*3.),vec2(3.,997.))),lw=pn(vec2(tn*5.+9.,h/60.+sd),vec2(5.,997.));
  float line=exp(-g1*mix(52.,13.,lw*lw))*cutf*brk,glow_=exp(-g1*3.4)*cutf,D=(.30+.70*pow(f,.8))*(.25+1.25*st),m=smoothstep(er,er+.26,D)*mix(1.,cutf,.6);
  float tg=pn(vec2(u*3.,1.),vec2(3.*mm,9.))-.5,se=s+tg*.36+w1*.10,up=smoothstep(front+.02,front-.07,se),foot=smoothstep(tail-.02,tail+.16,s+w2*.14)*smoothstep(.0,hem,h+w2*hem*1.1+(s2-.5)*hem*.8),crown=smoothstep(1.02,.76-.20*rag,s+(w1+w2)*(.55+.35*rag)+.12*(s1-.5)+rag*.30*(tg));
  float wall=near>.5?mix(mix(.26,.80,smoothstep(150.,260.,h)),1.,pow(fres,1.3))*ui(a0):1.,g=up*foot*crown*den*wall;
  float L=glow_*(.08+2.0*st*st)*mix(1.,.58,smoothstep(120.,470.,h)*(1.-.5*min(hot,1.))),in_=near>.5?1.:.50+.95*exp(-fres*fres*5.)*hot,low=exp(-h/140.)*hot;      // 奥の壁は、芯の光を受けて真ん中だけ明るい
  float lead=smoothstep(front-.30,front-.05,se)*(1.-smoothstep(1.,1.2,front))*hot;
  vec3 c=vec3(.036,.0,.005)*m+B2*m*(.12+.95*st*smoothstep(.0,.9,f))*in_+B1*(L*m*(.52+.5*low)+line*.75)*in_+B0*line*line*(.35+1.1*hot+.8*low)*(.45+.75*fres);
  c+=(B1+B0*.25*hot)*fil*m*.42*in_;c+=(B1*(line+glow_*st*.8)+B0*(line*line*1.5+pow(st,3.)*glow_*.9))*lead*1.6;
  float a=clamp(m*.88+line*.5,0.,.95);return vec4(c*g,a*g);
}`;
const MIST = LIB + UI + `
vec4 fx(vec2 _){
  vec2 px=vec2(gl_FragCoord.x,1080.-gl_FragCoord.y);float h=(ft.y-px.y)/KK,hx=clamp(h/440.,0.,1.2),x=px.x-ft.x-hx*(13.*sin(t*2.6-hx*2.4)+7.*sin(t*5.1+hx*3.));
  float R=(.60+.52*pow(hx,.9)+.58*pow(hx,4.)+.60*exp(-hx*13.))*open*mix(1.,mix(.22,1.,smoothstep(0.,.62,(h-lo)/max(hi-lo,1.))),thin)*99.,X=x/R,e=abs(X)/wd;if(e>1.)discard;
  float tn=(asin(clamp(X/wd,-1.,1.))-phi*.5)/TAU;
  float n1=pn(vec2(tn*5.+h/230.,h/105.+3.),vec2(5.,997.)),n2=pn(vec2(tn*11.+h/120.+2.,h/52.+9.),vec2(11.,997.)),n3=pn(vec2(tn*26.+h/60.,h/22.+5.),vec2(26.,997.)),n=n1*.48+n2*.32+n3*.20;
  float d=smoothstep(.30,.74,n+.28*(1.-e*e)-.10)*smoothstep(1.,.30,e+(n1-.5)*.6)*smoothstep(-34.,26.,h+(n1-.5)*30.)*smoothstep(lo-10.,lo+100.,h+(n1-.5)*70.)*smoothstep(top,top-170.,h+(n1-.5)*170.);
  float lit=exp(-X*X*2.6);vec3 c=mix(vec3(.05,.0,.008),B2*.95,n)+B1*n*n*(.28+1.1*lit*hot)+B0*lit*lit*n*n*hot*.40;
  float g=d*k*(near>.5?ui(a0)*smoothstep(80.,230.,h):1.);return vec4(c*g,g*.80);
}`;
const CORE = LIB + `
vec4 fx(vec2 p){
  float y=p.y*.5+.5,x=p.x,yy=y*hh;if(y>front||y<tail)return vec4(0.);
  float w=.26*(.55+.45*smoothstep(0.,.5,y)),s0=0.,k=0.;x-=(pn(vec2(yy*2.2-t*5.,1.),vec2(997.))-.5)*.34*smoothstep(0.,.25,y);
  for(int i=0;i<4;i++){float fi=float(i),ph=yy*5.2-t*(17.+fi*1.7)+fi*1.7,c=sin(ph)*w*(.55+.1*fi),z=cos(ph),d=abs(x-c)/(w*(.10+.05*fi));s0+=exp(-d*d)*(.55+.45*z);k+=exp(-d*.7)*.22;}
  float n=pn(vec2(x*9.+3.,yy*2.4-t*7.),vec2(997.))*.55+pn(vec2(x*22.+9.,yy*4.6-t*12.),vec2(997.))*.45,sh=exp(-x*x/(w*w*2.2));
  float ends=smoothstep(front,front-.16,y+(n-.5)*.16)*smoothstep(tail,tail+.12,y+(n-.5)*.10)*smoothstep(1.,.5,abs(p.x));
  float E=(s0*.8+k*.45)*(.30+1.2*n)+sh*(.10+.9*n*n)*.9*hot;
  vec3 c=mix(B2,B1,smoothstep(0.,.7,E))*min(E,1.)+B0*smoothstep(.85,1.9,E*(.4+.6*hot))*1.5;
  return vec4(c*ends*k_,min(E,1.)*.5*ends*k_);}`;
const FLARE = LIB + `
vec4 fx(vec2 p){float r=length(p);if(r>1.)discard;float th=atan(p.y,p.x)+2.1*pow(r,.7)+tw;vec2 d=vec2(cos(th),sin(th));float a=noise(d*4.+3.),b=noise(d*14.+7.),c=noise(d*41.+1.),f=.02+1.0*a*a*a+1.7*b*b*c+1.0*pow(c,4.),w=exp(-r*r*(11.-6.*g))*(1.-smoothstep(.7,1.,r));
  vec3 o=(mix(B1,B0,clamp(.9-r*3.,0.,1.))*w*f*1.7+B0*exp(-r*r*60.)*.5)*k;return vec4(o,clamp(w*(.2+f)*k*.5,0.,.8));}`;
const POOL = LIB + `
vec4 fx(vec2 p){float r=length(p);if(r>1.)discard;float th=atan(p.y,p.x)+1.8*log(r+.12)+tw;vec2 d=vec2(cos(th),sin(th));float n=noise(d*2.2+r*2.)*.5+noise(d*5.+r*4.+9.)*.3+noise(d*13.+r*7.)*.2,e=smoothstep(1.,.0,r+(n-.5)*.5);
  return vec4(mix(B2,B1,e*.7)*e*e*(.35+1.1*n)*k,e*.25*min(k,1.));}`;
const DASH = `vec4 fx(vec2 p){float d=max(0.,1.-abs(p.y))*smoothstep(1.,.1,abs(p.x));d*=d;return vec4(mix(col,vec3(1.),.35*d*min(gain,1.))*d*gain*1.7,d*cover);}`;
const BEAD = `vec4 fx(vec2 p){float x=p.x*.5+.5,w=pow(x,1.2)*pow(max(1.-x,0.),.42)*2.3,e=abs(p.y)/max(w,.02);if(e>1.)discard;float b=1.-e*e,c=smoothstep(.6,.0,e)*smoothstep(.2,.9,x);vec3 q=col*b*(.4+.8*x)+vec3(1.,.90,.86)*c*.9*min(gain,1.);return vec4(q*gain,b*min(gain,1.)*.7);}`;
const CAP_V = `in vec4 iA,iB,iC;out vec2 vUv;out vec4 vB,vC,vE;
void main(){vUv=uv;vB=iB;vC=iC;vec2 a=iA.xy,b=iA.zw,d=b-a;float L=max(length(d),.001);d/=L;float h=max(iB.x,iB.y),R=h*1.5+min(h,7.)*7.+16.;
  vec2 q=vec2(mix(-R,L+R,uv.x),mix(-R,R,uv.y)),w=a+d*q.x+vec2(-d.y,d.x)*q.y;vE=vec4(q,L,R);gl_Position=projectionMatrix*viewMatrix*vec4(w,0.,1.);}`;
const CAP = `in vec4 vE;vec4 fx(vec2 _){
  float x=clamp(vE.x/vE.z,0.,1.),d=length(vec2(vE.x-clamp(vE.x,0.,vE.z),vE.y)),h=mix(vB.x,vB.y,x),I=mix(vB.z,vB.w,x),R=vE.w,w=max(h,.8);
  float core=smoothstep(w+1.,w-1.,d)*min(1.,h*1.35),u=d/w,q=max(d-h*.8,0.);
  float E=core*(1.05+1.25*exp(-u*u*2.2))+(exp(-q/(h*.7+1.6))*.62+exp(-q/(min(h,7.)*2.1+7.))*.17)*min(1.,h*1.2);
  E*=I*smoothstep(R,R*.55,d);return vec4(E*vC.x,E*(1.-vC.x),0.,E);}`;
const HEAT = LIB + UI + `
vec3 ramp(float E,vec3 d,vec3 m,vec3 c){vec3 q=mix(d,m,.25+.75*smoothstep(.02,.5,E))*min(E,1.2)*1.1,hi=mix(m,c,.55)*1.25;return mix(mix(q,hi,smoothstep(.8,1.5,E)),mix(c,vec3(1.),.5)*1.6,smoothstep(1.45,2.3,E));}
vec4 fx(vec2 _){vec2 g=gl_FragCoord.xy,E=texture(map,g/vec2(1920.,1080.)).rg;float a=max(E.x,E.y);if(a<.004)return vec4(0.);
  float w=smoothstep(-.3,.3,(E.x-E.y)/(E.x+E.y+.01)),k=near>.5?ui(a0):1.;return vec4(mix(ramp(E.y,S2,S1,S0),ramp(E.x,B2,B1,B0),w)*k,min(a*.9,.92)*k);}`;
function brush(s, layer, u) {
  const cap = 5200, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv);
  const [A, B, C] = ['iA', 'iB', 'iC'].map(n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; });
  const m = s.material(CAP, {}, 'inst', {...s.blend.PREMUL, blendEquation: THREE.MaxEquation}); m.vertexShader = CAP_V;
  const mesh = new THREE.Mesh(g, m), scene = new THREE.Scene(); mesh.frustumCulled = false; scene.add(mesh);
  const rt = new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType, depthBuffer: false}), out = s.quad({at: [W / 2, H / 2], size: [W, H], layer, frag: sized(HEAT), u: {map: rt.texture, near: layer === 'front' ? 1 : 0, ...u}});
  let n = 0; s.before((t, R) => { out.on = n > 0; if (!n) return; R.setRenderTarget(rt); R.clear(); R.render(scene, s.camera); });
  return {u: out.u, begin() { n = 0; }, end() { g.instanceCount = n; A.needsUpdate = B.needsUpdate = C.needsUpdate = true; },
    /** p 点の並び [x, y]、h 芯の半分の幅px、I 明るさ(1で白熱)、red 1なら血の色、0なら海の色。どれも点ごと */
    add(p, h, I, red) { for (let i = 1; i < p.length && n < cap; i++) { if (I[i] < .01 && I[i - 1] < .01) continue; A.setXYZW(n, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]); B.setXYZW(n, h[i - 1], h[i], I[i - 1], I[i]); C.setXYZW(n, (red[i - 1] + red[i]) / 2, 0, 0, 0); n++; } }};
}
/** (0,0) から (L,0) への折れ線。3回に1回だけ大きく折る */
function zig(r, L, rough = .14, least = 11) {
  let p = [[0, 0], [L, 0]]; const F = [.45, .95, 1.5, 1.7, 1.5, 1.1, .8];
  for (let lv = 0; lv < 7; lv++) { const q = [p[0]]; let more = false;
    for (let i = 1; i < p.length; i++) { const [x0, y0] = p[i - 1], [x1, y1] = p[i], dx = x1 - x0, dy = y1 - y0, f = .3 + r() * .4, a = rough * F[lv] * (r() < .5 ? -1 : 1) * (r() < .3 ? 1.6 : .55) * (.5 + r() * .8); if (hypot(dx, dy) > least * 1.7 && !(lv > 2 && r() < .25)) { q.push([x0 + dx * f - dy * a, y0 + dy * f + dx * a]); more = true; } q.push(p[i]); }
    p = q; if (!more) break; }
  return p;
}
function build(s) {
  K = cellPx(U, V) / 97.4;
  const ON = 2.06, LOCK = 2.64, {A, B, C, D} = s.actor; A.cell(U, V); B.cell(3.5, 11.5); C.cell(12.5, 7); D.cell(12, 12);
  const foot = A.foot, a0 = [A.at[0], A.at[1]], live = [];                         // live: 丸の中心を毎コマ渡す物
  const near = o => { live.push(o); return o; }, PX = 97.4;
  /** 床の上の点。al は上から見て左回りの角、r はマス、h は高さpx。3つ目は手前なら+ */
  const at = (al, r, h) => { const [x, y] = ground(U + r * cos(al), V - r * sin(al)); return [x, y - h * K, -sin(al)]; };
  /** 2本の縁を渡して張る帯をまとめて描く。a が明るい縁、b が反対の縁。c(i) は [赤さ, 灼け, 濃さ, 種] */
  const sheets = (layer, max) => {
    const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(max * 6), 3), Q = new THREE.BufferAttribute(new Float32Array(max * 4), 2), C4 = new THREE.BufferAttribute(new Float32Array(max * 8), 4), I = new THREE.BufferAttribute(new Uint32Array(max * 6), 1);
    for (const x of [P, Q, C4, I]) x.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', P); g.setAttribute('aUv', Q); g.setAttribute('aC', C4); g.setIndex(I);
    const m = s.material(sized(BLADE), {near: layer === 'front' ? 1 : 0, a0}, 'ribbon'), mesh = s.put(g, m, layer), o = {mesh, u: s.bind(m), draw(list) { let v = 0, k = 0;
      for (const {a, b, c, z} of list) { const n = a.length; if (v + 2 * n > max * 2) continue; for (let i = 0; i < n; i++) { const e = c(i), al = e[2] * (z ? z[i] : 1), x = i / (n - 1), sw = floor(e[3]) + min(198, hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]) / 2) / 200; P.setXYZ(v, a[i][0], a[i][1], 0); P.setXYZ(v + 1, b[i][0], b[i][1], 0); Q.setXY(v, x, 1); Q.setXY(v + 1, x, -1); C4.setXYZW(v, e[0], e[1], al, sw); C4.setXYZW(v + 1, e[0], e[1], al, sw); if (i < n - 1) { I.setX(k++, v); I.setX(k++, v + 1); I.setX(k++, v + 2); I.setX(k++, v + 1); I.setX(k++, v + 3); I.setX(k++, v + 2); } v += 2; } }
      g.setDrawRange(0, k); mesh.visible = k > 0; P.needsUpdate = Q.needsUpdate = C4.needsUpdate = I.needsUpdate = true; }};
    if (layer === 'front') near(o); return o; };
  /** 帯を、奥(駒の後ろ)と手前(駒の前)に分けて積む。dep(i) が+なら手前 */
  const lay = (F, G, q, dep = i => q.a[i][2]) => { const z = q.a.map((_, i) => clamp(dep(i) * 8 + .5)); if (z.some(v => v > 0)) F.push({...q, z}); if (z.some(v => v < 1)) G.push({...q, z: z.map(v => 1 - v)}); };
  /** 床の上の道 [[角, 半径, 高さ]…] に、幅 w(x)(マス)の帯を張る。外の縁が明るい。lean は外の縁の持ち上がり */
  const onFloor = (path, w, c, lean = .3) => { const n = path.length - 1, q = path.map(([al, r]) => [r * cos(al), r * sin(al)]), a = [], b = [];
    for (let i = 0; i <= n; i++) { const e = q[max(0, i - 1)], f = q[min(n, i + 1)], dx = f[0] - e[0], dy = f[1] - e[1], l = hypot(dx, dy) || 1, k = w(i / n) / 2, nx = dy / l * k, ny = -dx / l * k, h = path[i][2], z = -sin(path[i][0]), put = (X, Y, hh) => { const [x, y] = ground(U + X, V - Y); return [x, y - hh * K, z]; }; a.push(put(q[i][0] + nx, q[i][1] + ny, h + k * PX * lean)); b.push(put(q[i][0] - nx, q[i][1] - ny, h - k * PX * lean * .4)); }
    return {a, b, c}; };
  const shade = s.decal({cell: [U, V], size: 9, u: {k: 0, red: 0}, frag: `vec4 fx(vec2 p){float r=length(p),n=noise(p*3.+t*.3);float a=smoothstep(1.,.25,r+(n-.5)*.3)*k;return vec4(mix(vec3(.006,.030,.070),vec3(.060,.004,.010),red)*a,a);}`});
  const pool = s.decal({cell: [U, V], size: 8, frag: sized(POOL), u: {k: 0, tw: 0}});
  const calm = Object.create(s, {particles: {value: (n, k, make, o = {}) => (typeof o === 'string' ? o : o.frag)?.includes('exp(-abs(p.x)*34.)') ? null : s.particles(n, k, make, o)}});   // 陣の宝石の、星形の光は出さない
  sigil(calm, {cell: [U, V], size: 3.1, emblem: '血潮', T0: 0, HIT, T1: 2.2, pal1: PAL.血, pal2: PAL.海, base: {core: [1, .7, .66], mid: [.55, .05, .08], deep: [.10, .0, .02]}, curtain: 0, power: .5, gather: 0, amount: .4, ripple: 0, whirl: 16, seed: 4});
  const flare = s.decal({cell: [U, V], size: 11, frag: sized(FLARE), u: {k: 0, g: 0, tw: 0}});
  const cloudAt = side => { const o = s.quad({at: [foot[0], foot[1] - 40], size: [1000, 760], layer: side ? 'front' : 'floor', frag: sized(STORM), u: {CC: [U, V], R: 3, phi: 0, shear: 1, inn: 0, dye: 0, den: 0, top: 120, side, eye: .7, a0}}); return side ? near(o) : o; };
  const cloudB = cloudAt(0), windB = sheets('floor', 16000);
  const r1 = rng(31), END = turn(HIT), bands = Array.from({length: 112}, (_, i) => ({b: -1.4 + ((i + r1()) / 112) ** .82 * (END + 1.3), L: 1.7 + r1() * 1.3, a: i * 2.4 + r1() * .8, r0: .72 + .42 * r1(), r1: .28 + .30 * r1(), len: 1.0 + 1.3 * r1(), w: .34 + .90 * r1() ** 1.5, h: .25 + .75 * r1(), sd: r1() * 90, heat: .35 + .75 * r1(), g: .95 + .2 * r1()}));
  const storm = (t, F, G) => { if (t >= HIT + .02) return; const T = turn(t), R = wide(t), c = curl(t), dy = dyed(t);
    for (const o of bands) { const f = (T - o.b) / o.L; if (f <= 0 || f >= 1) continue; const hd = mix(o.r0, o.r1, f ** 1.3), len = o.len * (.30 + .70 * smooth(seg(f, 0, .35))), al = smooth(seg(f, 0, .20)) * (1 - smooth(seg(f, .62, 1))) * smooth(seg(t, -.07, .10)), p = [], rd = [], n = 40;
      for (let i = 0; i <= n; i++) { const b = (1 - i / n) * len, rho = hd * exp(b / c / 1.4); rd.push(clamp((dy - rho) / .34 + .5)); p.push([o.a + (T - o.b) * o.g - b, max(.36, rho * R), (12 + 70 * o.h * exp(-(((rho - .42) / .4) ** 2))) * min(1, R / 1.6 + .25)]); }
      lay(F, G, onFloor(p, x => o.w * min(1, .30 + R / 3.2) * sin(PI * x ** .8) ** .8, i => [rd[i], o.heat * (.75 + .75 * seg(t, .3, HIT)), al, o.sd]), i => p[i][1] < 2.3 ? -sin(p[i][0]) : -1); } };
  const r2 = rng(83), sucks = Array.from({length: 240}, (_, i) => { const x = (i + r2()) / 240, tb = .26 + 1.06 * x ** .55; return {tb, L: mix(.50, .14, seg(tb, .3, 1.3)) * (.8 + .5 * r2()), a: i * 2.4 + r2() * 1.2, r1: 4.2 + 2.9 * r2(), r0: .34 + .5 * r2(), c: .75 + .5 * r2(), len: .30 + .22 * r2(), w: .17 + .78 * r2() ** 2.2, h: 4 + 60 * r2() ** 2, sd: r2() * 90, heat: .6 + .8 * r2()}; });
  for (let i = 0; i < 130; i++) { const x = (i + r2()) / 130; sucks.push({tb: 1.00 + .29 * x ** .7, L: mix(.24, .13, x) * (.85 + .4 * r2()), a: i * 2.4 + r2() * 1.2, r1: 3.2 + 3.8 * r2(), r0: .30 + .3 * r2(), c: .9 + .5 * r2(), len: .34 + .28 * r2(), w: .24 + 1.0 * r2() ** 2, h: 6 + 80 * r2() ** 2, sd: r2() * 90, heat: 1.0 + .8 * r2()}); }
  const suction = (t, G) => { if (t > HIT + .02) return; const dr = max(dyed(t) * wide(t) * .9, 2.5 * seg(t, .80, 1.30));
    for (const o of sucks) { const f = (t - o.tb) / o.L; if (f <= 0 || f >= 1.12) continue; const h1 = min(1, f) ** 1.7, h0 = max(0, h1 - o.len * min(1, f * 2.2)), n = 22, p = [], rd = []; if (h1 - h0 < .02) continue;
      for (let i = 0; i <= n; i++) { const m = mix(h0, h1, i / n), r = o.r1 * (o.r0 / o.r1) ** m; rd.push(clamp((dr - r) / .9 + .5)); p.push([o.a + o.c * log(o.r1 / r), r, o.h * (1 - m) + 14 * m]); }
      const L = hypot(p[n][1] * cos(p[n][0]) - p[0][1] * cos(p[0][0]), p[n][1] * sin(p[n][0]) - p[0][1] * sin(p[0][0]));                // 出始めの短い間に、貝殻のような太短い形にしない
      G.push(onFloor(p, x => min(o.w * (.35 + .65 * (1 - h1)), L * .19) * sin(PI * x ** .9) ** .7, i => [rd[i], o.heat, .95 * min(1, f * 4) * (1 - seg(f, .9, 1.12)), o.sd], .1)); } };
  const TOP = 440, ex = [98.9, 11.7], ev = [-26.3, 65.8];
  const sway = (h, t) => { const x = h / TOP; return x * (13 * sin(t * 2.6 - x * 2.4) + 7 * sin(t * 5.1 + x * 3)); };
  /** 竜巻の形。q は当たりからの秒。lo, hi 下と上の高さ(px)、rad(x 0〜1, 高さの割合) 半径(マス) */
  const shape = q => { const up = 1 - (1 - clamp(q / .13)) ** 2.4, gone = seg(q, .56, 1.34), open = blast(q + .01, 15) * (1.12 + .42 * exp(-q * 4.5) * min(1, q * 20));
    return {q, gone, lo: 1100 * gone ** 2.1, hi: TOP * (1 + .06 * q) + 1250 * gone ** 1.7, front: 1.25 * up, tail: -.2 + .2 * smooth(seg(q, .42, .7)), er: .12 * seg(q, .15, .8) + .30 * smooth(seg(q, .8, 1.28)), k: min(1, q * 30), hot: 1.0 * exp(-q * 2) + .35,
      rad: (x, hx) => (.60 + .52 * clamp(hx) ** .9 + .58 * clamp(hx) ** 4 + .60 * exp(-hx * 13) * (1 - gone)) * open * mix(1, mix(.22, 1, smooth(clamp(x * 1.6))), smooth(seg(gone, 0, .5)))}; };
  /** 竜巻の面の上の点。上へ行くほど、輪を平たくして、立って見せる。3つ目は、正面の真ん中が+1、左右の端が0、奥が-1 */
  const onCone = (al, r, h, t) => { const hx = clamp(h / TOP), c = cos(al), z = sin(al), fl = mix(1, .56, smooth(clamp(hx * 1.3))), vx = -z * fl; return [foot[0] + r * (c * ex[0] + vx * ev[0] * (1 - .7 * hx)) + sway(h, t), foot[1] + r * (c * ex[1] * (1 - .8 * hx) + vx * ev[1]) - h * K, (-z + .26 * c * fl) / 1.035]; };
  const tall = t => t > HIT && t < 2.85 ? shape(t - HIT) : null;
  const funnel = ({k, sd, mm, pit, er, hot, speed, den, form = tall, hem = 60}) => {
    const n = 60, m = 112, g = new THREE.BufferGeometry(), N = (n + 1) * (m + 1), P = new THREE.BufferAttribute(new Float32Array(N * 3), 3), Q = new THREE.BufferAttribute(new Float32Array(N * 2), 2), C4 = new THREE.BufferAttribute(new Float32Array(N * 4), 4), ix = [], ms = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    g.setAttribute('position', P); g.setAttribute('aUv', Q); g.setAttribute('aC', C4); g.setIndex(ix);
    return {half(z) { const mat = s.material(sized(FUNNEL), {near: z, hem, rag: form === tall ? 0 : 1, phi: 0, sd, mm, pit, er, hot, den: 0, front: 0, tail: 0, a0}, 'ribbon'), o = {mesh: s.put(g, mat, z ? 'front' : 'floor'), u: s.bind(mat)}; ms.push(o); if (z) near(o); },
      go(t) { const S = form(t); for (const o of ms) o.mesh.visible = !!S; if (!S) return;
        for (let i = 0; i <= n; i++) { const x = i / n, h = mix(S.lo, S.hi, x), r = S.rad(x, h / TOP) * k; for (let j = 0; j <= m; j++) { const a = j / m * TAU, id = i * (m + 1) + j, e = onCone(a, r, h, t); P.setXYZ(id, e[0], e[1], 0); Q.setXY(id, a, x); C4.setXYZW(id, e[2], h - S.lo, r, 0); } }
        P.needsUpdate = Q.needsUpdate = C4.needsUpdate = true;
        for (const o of ms) { o.u.phi = (turn(t) - turn(HIT)) * speed + sd; o.u.den = den * S.k; o.u.front = S.front; o.u.tail = S.tail; o.u.er = er + S.er; o.u.hot = hot * S.hot; } }}; };
  const wallO = funnel({k: 1.0, sd: 7.7, mm: 3, pit: 86, er: .20, hot: .85, speed: 1, den: 1}), wallI = funnel({k: .62, sd: 3.1, mm: 3, pit: 68, er: .26, hot: 1.1, speed: 1.2, den: .95});
  const veil = funnel({k: 1.26, sd: 12.3, mm: 4, pit: 78, er: .50, hot: .7, speed: .8, den: .85});
  const mist = (z, wd, k) => { const o = s.quad({at: [foot[0], foot[1] - 270], size: [900, 760], layer: z ? 'front' : 'floor', frag: sized(MIST), u: {ft: [foot[0], foot[1]], open: 1, thin: 0, hi: 500, phi: 0, lo: 0, top: 500, wd, hot: 1, k: 0, near: z, a0}}); if (z) near(o);
    return {go(t) { const S = tall(t); o.on = !!S; if (!S) return; o.u.open = S.rad(1, .2) / (.60 + .52 * .2 ** .9 + .58 * .2 ** 4 + .60 * exp(-2.6) * (1 - S.gone)); o.u.phi = turn(t) - turn(HIT); o.u.lo = S.lo - 200 * (1 - seg(S.lo, 0, 60)); o.u.hi = S.hi; o.u.thin = smooth(seg(S.gone, 0, .5)); o.u.top = min(S.hi, S.front * TOP) + 60; o.u.hot = S.hot; o.u.k = k * S.k * (1 - smooth(seg(S.gone, .5, .85))); }}; };
  /** まとった姿の、低い風の筒。体のまわりに巻き付いて、上の縁がほどける */
  const worn = t => { if (t < ON) return null; const e = 1 - easeOut(seg(t, ON, LOCK)); const up = seg(t, LOCK - .06, LOCK + .04) * exp(-max(0, t - LOCK - .04) * 3.4); return {lo: 0, hi: 168 + 130 * up, front: 1.3 * easeOut(seg(t, ON, LOCK + .1)), tail: -.3, er: .16 - .10 * up, k: smooth(seg(t, ON, LOCK)), hot: .50 + .9 * up, rad: x => (.66 + .34 * x ** 1.5 + .55 * up * x ** 2 + .40 * exp(-x * 7)) * (1 + 1.3 * e)}; };
  const mistB = mist(0, 1.75, .85); veil.half(0); wallO.half(0); const mistM = mist(0, 1.02, .9); wallI.half(0);
  const auraO = funnel({k: 1.12, sd: 5.5, mm: 4, pit: 62, er: .34, hot: .9, speed: .55, den: .9, form: worn, hem: 46}), auraI = funnel({k: .80, sd: 9.1, mm: 3, pit: 54, er: .30, hot: 1.1, speed: .7, den: .85, form: worn, hem: 30}); auraO.half(0); auraI.half(0);
  const twistB = sheets('floor', 9000), core = s.quad({at: foot, size: 100, layer: 'floor', frag: sized(CORE), u: {front: 0, tail: 0, hh: 1, hot: 1, k_: 1}});
  const KIND = [ // 数, 太さpx, 長さ(ラジアン), 半径の倍率, 始まる高さ(割合), 一生で昇る割合, 命(秒), 灼け, 赤さ, 外へ開く
    {n: 11, w: [46, 92], len: [2.0, 3.4], off: [1.0, 1.10], h: [0, .85], rise: [.12, .30], life: [.30, .55], heat: [.5, 1.0], red: 1, out: 0},
    {n: 21, w: [7, 22], len: [2.4, 4.4], off: [1.02, 1.22], h: [0, .92], rise: [.15, .35], life: [.26, .48], heat: [1.0, 1.5], red: 1, out: 0},
    {n: 7, w: [40, 84], len: [1.5, 2.6], off: [1.0, 1.08], h: [.84, .97], rise: [.04, .10], life: [.30, .50], heat: [.6, 1.1], red: 1, out: .80},
    {n: 6, w: [8, 20], len: [1.6, 2.8], off: [1.18, 1.42], h: [.05, .85], rise: [.1, .3], life: [.35, .55], heat: [.8, 1.3], red: 0, out: .1}];
  const slots = KIND.flatMap((k, e) => Array.from({length: k.n}, (_, i) => { const r = rng(e * 1000 + i * 7 + 5); return {...k, id: e * 1000 + i, L: mix(...k.life, r()), ph: (i + r()) / k.n, a: i * 2.4}; }));
  const twister = (t, F, G) => { const q = t - HIT; if (q <= 0 || t > 2.9) return; const S = shape(q), hot = exp(-q * 6);
    for (const o of slots) { const c = q / o.L + o.ph, j = floor(c), f = c - j, r = rng(o.id * 97 + j * 7919 + 3), pick = ([a, b]) => mix(a, b, r()), tb0 = max(0, q - f * o.L);
      const al0 = o.a + r() * 2 + (turn(t) - turn(HIT + tb0)) * mix(.92, 1.12, r()), x0 = pick(o.h) + pick(o.rise) * f, len = pick(o.len) * (.35 + .65 * smooth(seg(f, 0, .3))), w = pick(o.w), off = pick(o.off) + o.out * f * f, heat = pick(o.heat), sd = r() * 90, kap = mix(24, 50, r());
      const al = smooth(seg(f, 0, .18)) * (1 - smooth(seg(f, .60, 1))) * (1 - smooth(seg(S.gone, .55 + .3 * r(), .75 + .3 * r()))) * clamp((S.front - x0) * 6); if (al < .02) continue;
      const n = 46, a = [], b = []; for (let i = 0; i <= n; i++) { const e = i / n, g = (1 - e) * len, x = x0 + kap * g / TOP, h = mix(S.lo, S.hi, x), hw = w * .5 * (.8 + .5 * x0) * sin(PI * e ** .85) ** .8, R = y => S.rad(clamp((y - S.lo) / (S.hi - S.lo)), y / TOP) * off; a.push(onCone(al0 - g, R(h + hw), max(2, h + hw), t)); b.push(onCone(al0 - g, R(h - hw), max(1, h - hw), t)); }
      const fold = w > 30 ? .12 : .6; lay(F, G, {a, b, c: i => [o.red, heat + .5 * hot, al * mix(fold, 1, smooth(clamp(abs(a[i][2]) * 2.6 - .1))), sd]}); } };
  const r3 = rng(77), arms = Array.from({length: 76}, (_, i) => ({a: (i + r3() * .9) / 76 * TAU * 5, r0: .5 + r3() * .7, r1: 2.2 + r3() ** 1.3 * 2.5, bend: .9 + r3() * .8, w: .16 + r3() ** 2 * .80, L: .24 + r3() * .26, dl: i % 5 < 3 ? r3() ** 2 * .05 : .06 + r3() * .20, sd: r3() * 90, up: r3() ** 2 * 90, heat: .7 + r3() * .8, sea: i % 9 === 8 ? 0 : 1}));
  const fling = (t, G) => { const q = t - HIT + .004; if (q <= 0 || q > .8) return; for (const o of arms) { const j = (q - o.dl) / o.L; if (j <= 0 || j >= 1) continue; const h = 1 - (1 - j) ** 3.2, b = max(0, j - .16) ** 1.5 / .77 * .98; if (h - b < .02) continue; const n = 20, p = [], tw = 2.9 * (1 - exp(-q * 5));
      for (let i = 0; i <= n; i++) { const m = mix(h, b, i / n); p.push([-(o.a + o.bend * m) + tw, mix(o.r0, o.r1, m), o.up * 4 * m * (1 - m)]); }
      G.push(onFloor(p, x => o.w * (1 - .55 * j) * min(1, .4 + j * 8) * sin(PI * x ** 1.4) ** .7, () => [o.sea, o.heat * (1.35 - j), 1 - j ** 3, o.sd], .1)); } };
  const r4 = rng(401), wraps = Array.from({length: 96}, (_, i) => { const x = (i + r4()) / 96; return {tb: HIT + .10 + 1.08 * x, L: mix(.62, .36, x) * (.8 + .5 * r4()), a: i * 2.4 + r4(), rho: .42 + .70 * r4(), len: .9 + 1.3 * r4(), w: .18 + .80 * r4() ** 1.8, h: r4() ** 1.5, sd: r4() * 90, heat: .55 + .8 * r4(), sea: i % 8 === 3 ? 0 : 1}; });
  const roll = q => 6.5 * q + 4.4 * q * q;
  const wrap = (t, F, G) => { const q = t - HIT, dyeing = smooth(seg(t, 1.95, 2.5)); if (q < 0 || t > 2.95) return; const R = mix(3.8, .95, smooth(seg(t, 1.60, LOCK)));
    for (const o of wraps) { const f = (t - o.tb) / o.L; if (f <= 0 || f >= 1) continue; const al = smooth(seg(f, 0, .28)) * (1 - smooth(seg(f, .55, 1))), len = o.len * (.35 + .65 * smooth(seg(f, 0, .4))), hd = o.rho * (1.15 - .38 * f), n = 32, p = [];
      for (let i = 0; i <= n; i++) { const b = (1 - i / n) * len, r = max(.52, hd * exp(b * .34) * R); p.push([o.a + roll(q) - b, r, 5 + (8 + 90 * o.h) * exp(-(((r - .7) / 1.3) ** 2))]); }
      lay(F, G, onFloor(p, x => o.w * min(1, .32 + R / 3.6) * sin(PI * x ** .8) ** .8, () => [o.sea || dyeing, o.heat, al, o.sd]), i => p[i][1] < 2 ? -sin(p[i][0]) : -1); } };
  const penB = brush(s, 'floor', {a0});
  const halo = s.quad({at: a0, size: 260, layer: 'floor', u: {k: 0}, frag: `vec4 fx(vec2 p){float r=length(p*vec2(1.,.9))*130.;return vec4(0.,0.,0.,smoothstep(98.,40.,r)*k);}`});
  const cloudF = cloudAt(1), windF = sheets('front', 16000); wallI.half(1); wallO.half(1); const mistF = mist(1, 1.2, .55); veil.half(1); auraI.half(1); auraO.half(1); const twistF = sheets('front', 9000), penF = near(brush(s, 'front', {a0}));
  /** 道に沿った稲妻。path(x) は [x, y, 手前か]、x は 0〜1。head と tail は、走る頭と尻。red(x) は血の色の割合 */
  const bolt = (path, _, {seed, h = 4, I = 1, head = 2, tail = -1, rough = .14, twigs = 4, back = false, red = () => 1, soft = .10}) => {
    const r = rng(seed), N = 48, base = Array.from({length: N + 1}, (_, i) => path(i / N)), far = [0]; for (let i = 1; i <= N; i++) far.push(far[i - 1] + hypot(base[i][0] - base[i - 1][0], base[i][1] - base[i - 1][1])); const L = max(20, far[N]), jag = rough * min(1, 460 / L);
    const put = (x, y) => { const f = clamp(x / L) * far[N]; let i = 0, j = N; while (j - i > 1) { const m = i + j >> 1; if (far[m] <= f) i = m; else j = m; } const a = base[i], b = base[i + 1], k = clamp((f - far[i]) / max(.01, far[i + 1] - far[i])), dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1; return [mix(a[0], b[0], k) - dy / l * y, mix(a[1], b[1], k) + dx / l * y, mix(a[2] ?? 1, b[2] ?? 1, k)]; };
    const draw = (p, hh, dim) => { const P = p.map(([x, y]) => put(x, y)), X = p.map(e => clamp(e[0] / L)), on = X.map(x => clamp((head - x) / soft) * clamp((x - tail) / soft) * dim), lead = X.map(x => clamp(1 - abs(head - .04 - x) / .14)), hs = X.map((x, i) => hh(i / (p.length - 1)) * (.35 + .65 * on[i]) * (1 + .5 * lead[i])), rd = X.map(red);
      const z = P.map(e => clamp(e[2] * 7 + .5)); if (z.some(v => v > 0)) penF.add(P, hs, on.map((v, i) => v * I * (1 + .6 * lead[i]) * z[i]), rd); if (z.some(v => v < 1)) penB.add(P, hs, on.map((v, i) => v * I * (1 + .6 * lead[i]) * (1 - z[i])), rd); };
    const main = zig(r, L, jag); draw(main, x => h * (.55 + .45 * min(1, x * 5) * min(1, (1.08 - x) * 5)), 1);
    for (let i = 0; i < twigs; i++) { const j = clamp(floor(main.length * (i + .3 + r() * .6) / (twigs + .3)), 1, main.length - 2), o = main[j], l = min(L, 420) * (.12 + .22 * r()), th = (r() < .5 ? -1 : 1) * (.35 + .6 * r()) + (back ? PI : 0), c = cos(th), n = sin(th), tw = zig(r, l, .18, 8).map(([x, y]) => [o[0] + x * c - y * n, o[1] + x * n + y * c]); draw(tw, x => h * .42 * (1 - x) ** .8, .8); }
  };
  const strikes = []; { const r = rng(57); let t = .16, i = 0; while (t < HIT - .03) { const bend = .7 + r() * .7; let a = i * 2.4 + r() * .9 + .8; const off = a + turn(t) * .25 - bend - 3.6, d = atan2(sin(off), cos(off)); if (abs(d) < .75) a += (d < 0 ? -.75 : .75) - d; strikes.push({t, a, seed: 900 + i * 37, bend, r: .70 + r() * .30, h: 2.0 + 1.5 * r(), hi: r()}); t += mix(.105, .022, seg(t, .15, 1.2) ** .8) * (.7 + .6 * r()); i++; } }
  const inflow = t => { for (const o of strikes) { const q = t - o.t, L = .20; if (q < 0 || q > L) continue; const R = wide(o.t), v = floor(q * 60 / 3.5), dy = dyed(t) * R, x0 = a0[0], y0 = A.at[1], e = o.a + turn(o.t) * .25;
      const path = x => { const p = at(e - o.bend * (1 - x), mix(R * o.r, .30, x ** .85), mix(26 + 40 * o.hi, 52, x)), k = smooth(seg(x, .70, 1)); return [mix(p[0], x0 + cos(e) * 42 * K, k), mix(p[1], y0 - sin(e) * 30 * K, k), p[2]]; };
      bolt(path, R * 98 * (o.r * .8 + .35), {seed: o.seed + v * 11, h: o.h, I: 1.15 * (1 - seg(q, .13, L) ** 1.5), head: 1.15 * easeOut(seg(q, 0, .085)) + .02, tail: mix(-.3, 1.05, seg(q, .07, L) ** 1.4), rough: .15, twigs: 7, back: true, red: x => clamp((dy - R * o.r * (1 - x)) / .5 + .75)}); } };
  const climbs = []; { const r = rng(91); for (let t = HIT + .02, i = 0; t < 2.35; i++) { climbs.push({t, seed: 3000 + i * 53, a: r() * TAU, k: i % 3 === 0 ? .12 : .55 + .5 * r(), w: 1.6 + 2.6 * r(), h: i % 3 === 0 ? 3.3 : 1.5 + 1.2 * r(), L: .13 + .08 * r(), body: 0}); t += .035 + .045 * r(); } }
  for (let i = 0; i < 9; i++) climbs.push({t: LOCK - .05 + i * .028, seed: 6100 + i * 31, a: i * 2.4 + .7, body: 1, w: 1.8 + (i % 3) * .5, h: 1.9 + (i % 2) * .9, L: .15});
  for (const [t, a] of [[3.06, .6], [3.10, 4.4], [3.34, 2.4], [3.38, 5.6], [3.58, 1.2], [3.62, 3.9], [3.80, 5.0], [3.83, .9]]) climbs.push({t, seed: 6500 + round(t * 100), a, body: 1, w: 1.5, h: 1.7, L: .13});
  const climb = t => { const S = shape(max(.001, t - HIT)); for (const o of climbs) { const q = t - o.t; if (q < 0 || q > o.L) continue; const v = floor(q * 60 / 3.5), sp = turn(t) - turn(o.t);
      if (o.body) { bolt(x => at(o.a + 9 * q - o.w * x, .60 + .22 * x, 10 + 285 * x), 0, {seed: o.seed + v * 7, h: o.h, I: 1.2 * (1 - seg(q, o.L * .6, o.L) ** 1.5), head: 1.2 * easeOut(seg(q, 0, .06)), tail: mix(-.3, .9, seg(q, .05, o.L) ** 1.6), rough: .13, twigs: 6}); continue; }
      const path = x => { const h = mix(S.lo + 30, S.hi * .93, x); return onCone(o.a + sp - o.w * x * (1 - .8 * S.gone), S.rad(x, h / TOP) * o.k, h, t); };
      bolt(path, (S.hi - S.lo) * .95, {seed: o.seed + v * 7, h: o.h, I: 1.2 * (1 - seg(q, o.L * .6, o.L) ** 1.5) * min(1, S.front) * (1 - seg(S.gone, .5, .75)), head: 1.2 * easeOut(seg(q, 0, .06)), tail: mix(-.3, .9, seg(q, .05, o.L) ** 1.6), rough: .13, twigs: 9}); } };
  const cloak = (t, F, G) => { const g = smooth(seg(t, ON, LOCK - .1)); if (g <= 0) return; const fr = floor(t * 60 / 4), lift = 12, far = 1.5 * (1 - easeOut(seg(t, ON, LOCK)));
    for (let i = 0; i < 4; i++) { const L = 1.12, c = (t - ON) / L + i / 4 + .1, j = floor(c), f = c - j, r = rng(i * 311 + j * 733 + 7), R = .70 + .20 * f + far, h0 = lift + 128 * f ** .9, hd = 10.5 * t + i * 1.9 + j * 1.3, span = 4.0 + 1.4 * r(), ti = (r() < .5 ? -1 : 1) * (10 + 12 * r()), ph = r() * TAU, al = smooth(seg(f, 0, .16)) * (1 - smooth(seg(f, .74, 1))) * g;
      const pt = (a, k, dh) => at(a, R * k, max(3, h0 + ti * sin(a + ph) + dh)), m = 46, a = [], b = []; for (let e = 0; e <= m; e++) { const an = hd - span * (1 - e / m), w = 11 * sin(PI * (e / m) ** 1.5) ** .7; a.push(pt(an, 1.01, w)); b.push(pt(an, .99, -w)); }
      lay(F, G, {a, b, c: () => [1, 1.5, al, i * 9 + j * 5 + 3]});
      bolt(x => pt(hd - span * (1 - x), 1, 0), R * 82 * span, {seed: 5000 + i * 400 + j * 90 + fr * 7 % 397, h: 2.3, I: 1.15 * al, head: 1.03, tail: -.45, rough: .055, twigs: 7, soft: .5}); }
    for (let i = 0; i < 12; i++) { const L = .42 + .3 * rng(i + 161)(), c = (t - ON) / L + rng(i + 183)(), j = floor(c), f = c - j, r = rng(i * 171 + j * 1277 + 9), al = smooth(seg(f, 0, .25)) * (1 - smooth(seg(f, .5, 1))) * g, a1 = r() * TAU, len = 1.6 + 1.4 * r(), w = 14 + 34 * r() ** 2, h0 = 4 + 60 * r(), up = 70 + 90 * r(), sd = r() * 90, ht = .8 + .7 * r(), R0 = .66 + .30 * r() + far * .8, a = [], b = [];
      for (let e = 0; e <= 26; e++) { const x = e / 26, g1 = (1 - x) * len, h = h0 + up * f + 15 * g1, hw = w * .5 * sin(PI * x ** .85) ** .8, al1 = a1 + 7.5 * f * L * 1.6 - g1, R = R0 * (1 + .12 * h / 100); a.push(at(al1, R, h + hw)); b.push(at(al1, R * .98, h - hw)); } lay(F, G, {a, b, c: () => [1, ht, al * .9, sd]}); }
    for (const [t0, a1, wd, up] of [[2.93, 1.0, 30, 215], [3.20, 3.3, 24, 250], [3.42, 5.4, 32, 200], [3.66, 1.9, 28, 240]]) { const q = (t - t0) / .50; if (q <= 0 || q >= 1) continue; const al = smooth(seg(q, 0, .18)) * (1 - smooth(seg(q, .58, 1))), len = 3.7 * (.3 + .7 * smooth(seg(q, 0, .4))), a = [], b = [];
      for (let e = 0; e <= 40; e++) { const x = e / 40, g1 = (1 - x) * len, h = max(3, 14 + up * q ** .85 - g1 * 20), hw = wd * sin(PI * x ** .85) ** .8, R = .76 + .46 * (h / 240) ** 1.3, an = a1 + 9.5 * q - g1; a.push(at(an, R, h + hw)); b.push(at(an, R * .97, max(1, h - hw))); } lay(F, G, {a, b, c: () => [1, 1.35, al, floor(t0 * 10)]}); }
    for (let i = 0; i < 20; i++) { const L = .34 + .22 * rng(i + 61)(), c = (t - ON) / L + rng(i + 83)(), j = floor(c), f = c - j, r = rng(i * 131 + j * 977 + 5), r0 = 1.0 + .75 * r() ** 1.4, len = .8 + 1.0 * r(), w = .18 + .46 * r() ** 1.5, h = 2 + 20 * r() ** 2, al = smooth(seg(f, 0, .3)) * (1 - smooth(seg(f, .55, 1))) * g, a1 = r() * TAU, sd = r() * 90, ht = .7 + .8 * r(), sea = r() < .16 ? mix(smooth(seg(t, 2.1, 2.6)), .8, 0) : 1, p = [];
      for (let e = 0; e <= 26; e++) { const b = (1 - e / 26) * len; p.push([a1 + f * L * 9 - b, max(.6, r0 * (1.1 - .5 * f) * exp(b * .36)), h + 10 * f]); } lay(F, G, onFloor(p, x => w * sin(PI * x ** .8) ** .8, () => [sea, ht, al, sd])); }
    for (const [t0, a0_, bend, r1] of [[2.66, .9, .7, 2.3], [2.70, 5.0, -.6, 2.0], [2.92, 5.9, .5, 1.8], [3.10, 1.9, -.7, 1.9], [3.30, 4.7, .6, 2.0], [3.46, .2, -.5, 1.9], [3.66, 5.4, .6, 1.8], [3.78, 1.4, .5, 1.9]]) { const q = t - t0, L = .17; if (q < 0 || q > L) continue; const v = floor(q * 60 / 3.5);
      bolt(x => at(a0_ + bend * x, mix(.42, r1, x), 3 + 60 * (1 - x) ** 2.2 + 10 * sin(PI * x)), 0, {seed: 7000 + round(t0 * 100) + v * 13, h: 2.0, I: 1.1 * (1 - seg(q, .09, L) ** 1.5), head: 1.15 * easeOut(seg(q, 0, .06)) + .05, tail: mix(-.3, .7, seg(q, .09, L) ** 1.5), rough: .14, twigs: 7}); } };
  for (const z of [0, 1]) s.particles(520, 911, (r, i) => { const b = -1 + r() ** .8 * (END + 1), L = 1.4 + r() * 1.8, a = r() * TAU, r0 = .5 + r() * .75, r1 = .15 + r() * .35, hi = r() ** 2 * 120, sz = 2.4 + r() ** 4 * 6, br = .6 + r() * 1.0;
      const pos = t => { const f = clamp((turn(t) - b) / L), rho = mix(r0, r1, f ** 1.5); return [...at(a + (turn(t) - b) * 1.05, max(.3, rho * wide(t)), hi * (1 - .5 * f) + 6), rho, f]; };
      return t => { if (t >= HIT) return null; const f = (turn(t) - b) / L; if (f <= 0 || f >= 1) return null; const e = pos(t), g = pos(t - 1 / 90), dx = e[0] - g[0], dy = e[1] - g[1]; if ((e[2] > 0 && e[3] * wide(t) < 2.2 ? 1 : 0) !== z) return null; const red = clamp((dyed(t) - e[3]) / .3 + .5);
        return {x: e[0], y: e[1], size: sz * 2 + min(90, 2.4 * hypot(dx, dy)), wide: sz, spin: atan2(dy, dx), color: [mix(.55, 1, red), mix(.92, .36, red), mix(1, .30, red)], gain: br * sin(PI * f) ** .6 * 1.2, cover: .3}; }; }, {frag: DASH, layer: z ? 'front' : 'floor'});
  s.particles(1000, 111, r => { const a = r() * TAU, d = .3 + r() * 1.0, sp = 500 + r() ** 1.5 * 2000, wh = .55 + r() * .8, ca = cos(a), sa = -sin(a), n = hypot(1, wh), vx = (ca + sa * wh) / n * sp, vy = (sa - ca * wh) / n * sp * .66, up = 60 + r() ** 1.5 * 900, L = .28 + r() * .55, dl = r() < .6 ? r() ** 2 * .06 : .05 + r() * .30, size = 2 + r() ** 4 * 8, br = .7 + r() * .9, [x0, y0] = ground(U + ca * d, V + sa * d), sea = r() < .12;
      return t => { const q = t - HIT - dl, j = q / L; if (j < 0 || j > 1) return null; const e = (1 - exp(-q * 5.2)) / 5.2; return {x: x0 + vx * e, y: y0 + vy * e - up * e * 1.4 + 900 * .5 * q * q, size: size * 1.4, wide: size, stretch: 1.2, color: sea ? [.4, .9, 1] : [1, .22, .15], gain: br * min(1, .4 + q * 30) * (1 - j * j)}; }; }, {frag: BEAD, layer: 'floor'});
  for (const z of [0, 1]) s.particles(320, 333, (r, i) => { const L = .35 + r() * .55, ph = r(), off = .8 + r() ** 1.5 * 1.0, x0 = r() ** 1.3 * .75, dx = .2 + .5 * r(), a = r() * TAU, sz = 2.4 + r() ** 4 * 6, br = .6 + r() * .9, sea = r() < .15;
      const pos = (q, j) => { const f = q / L + ph - j, S = shape(max(q, .001)), x = x0 + dx * f, h = mix(S.lo, S.hi, x), t0 = max(0, (j - ph) * L); return [...onCone(a + j * 2.4 + (turn(HIT + q) - turn(HIT + t0)) * 1.05, S.rad(clamp(x), h / TOP) * off, h, q + HIT), x < S.front ? 1 : 0]; };
      return t => { const q = t - HIT; if (q <= .01 || t > 2.75) return null; const c = q / L + ph, j = floor(c), f = c - j, e = pos(q, j), g = pos(q - 1 / 90, j), dx1 = e[0] - g[0], dy = e[1] - g[1]; if ((e[2] > 0 ? 1 : 0) !== z || !e[3]) return null;
        return {x: e[0], y: e[1], size: sz * 2 + min(70, 2.2 * hypot(dx1, dy)), wide: sz, spin: atan2(dy, dx1), color: sea ? [.35, .85, 1] : [1, .32, .24], gain: br * sin(PI * f) ** .6 * (1 - seg(t, 2.4, 2.75)), cover: .3}; }; }, {frag: DASH, layer: z ? 'front' : 'floor'});
  s.particles(260, 515, (r, i) => { const L = .7 + r() * .8, ph = r(), a = r() * TAU, d = .25 + .85 * r(), hh = 110 + 230 * r(), sz = 3.0 + r() ** 3 * 7, sw = r() * TAU, br = .7 + .8 * r();
      return t => { const q = t - 2.0; if (q <= 0) return null; const c = q / L + ph, j = floor(c), f = c - j; if (q - f * L < 0) return null; const e = at(a + j * 2.4 + f * 1.8 + sw, d * (1 - .3 * f), hh * f ** .85); return {x: e[0] + 5 * sin(f * 9 + sw), y: e[1], size: sz * 1.9, wide: sz, stretch: .8, color: [1, .28, .16], gain: br * 1.5 * min(1, f * 8) * (1 - f) ** .8}; }; }, {frag: BEAD, layer: 'floor'});
  s.particles(170, 616, r => { const a = r() * TAU, d = .3 + r() * .5, sp = 160 + r() ** 1.6 * 620, up = 120 + r() ** 1.4 * 640, L = .35 + r() * .55, sz = 2.4 + r() ** 4 * 6, br = .8 + .9 * r(), [x0, y0] = ground(U + cos(a) * d, V + sin(a) * d);
      return t => { const q = t - LOCK + .02, j = q / L; if (j < 0 || j > 1) return null; const e = (1 - exp(-q * 5)) / 5; return {x: x0 + cos(a) * sp * e, y: y0 - 30 + sin(a) * sp * .6 * e - up * e * 1.3 + 330 * q * q, size: sz * 1.5, wide: sz, stretch: 1.2, color: [1, .24, .16], gain: br * min(1, q * 30) * (1 - j * j)}; }; }, {frag: BEAD, layer: 'floor'});
  const bend = s.warp({at: [foot[0], foot[1] - 20], size: [1240, 860], frag: `vec4 fx(vec2 p){float r=length(p);if(r>1.)discard;vec2 d=p/max(r,.001),v=vec2(-d.y,d.x);float w=smoothstep(1.,.45,r)*smoothstep(.0,.22,r),ring=exp(-pow((r-g)/.11,2.))*smoothstep(1.,.8,r);return vec4(v*w*sw+d*w*pull+d*ring*push,0.,0.);}`, u: {sw: 0, pull: 0, push: 0, g: 0}});
  const rim = s.quad({at: a0, size: 200, u: {k: 0, low: 0}, frag: LIB + `vec4 fx(vec2 p){float r=length(p)*100./${K.toFixed(3)},an=atan(p.y,p.x);float n=noise(vec2(cos(an),sin(an))*3.+t*vec2(3.,-5.))*.6+noise(vec2(cos(an),sin(an))*9.-t*9.)*.4,d=r-43.;
    float in_=exp(d/6.5)*step(d,0.),out_=exp(-max(d,0.)/(5.+7.*n))*step(0.,d),dn=smoothstep(.9,-.9,p.y*2.);vec3 c=B1*(in_*(.55+.9*n)+out_*(.40+.9*n))+B0*exp(-abs(d)*.55)*(.20+.8*n*n);c+=B1*step(d,0.)*.28*dn*low;return vec4(c*k,(in_*.3+out_*.25)*min(k,1.)*.5);}`});
  const hp = s.quad({at: a0, size: 300, u: {map: A.u.map, sub: 0}, frag: `vec4 fx(vec2 p){float dy=-p.y*150.-20.;if(abs(dy-64.7)>12.||abs(p.x*150.)>100.)discard;vec4 c=texture(map,p*.5+.5);float gr=smoothstep(.10,.22,c.g-c.r);return vec4((c.rgb-vec3(sub,sub*.12,sub*.10)*mix(.35,1.,gr))*c.a,c.a);}`});
  s.tick(t => {
    const q = t - HIT, F = [], G = [], M = [], N = []; storm(t, F, G); suction(t, G); fling(t, G); wrap(t, F, G);
    penB.begin(); penF.begin(); inflow(t); if (q > 0) climb(t); cloak(t, M, N); penB.end(); penF.end();
    twister(t, M, N); windF.draw(F); windB.draw(G); twistF.draw(M); twistB.draw(N); for (const o of [mistB, mistM, mistF, veil, wallO, wallI, auraO, auraI]) o.go(t);
    { const on = q > 0 && t < 2.7; core.on = on; if (on) { const S = shape(q), y0 = S.lo, y1 = S.hi, w = 150 * (.8 + .9 * exp(-q * 7)) * (1 - .5 * S.gone); core.set(foot[0] + sway((y0 + y1) / 2, t) * .5, foot[1] - 14 - (y0 + y1) / 2 * K, w * 2, (y1 - y0) * K + 30); core.u.hh = (y1 - y0) / 260; core.u.front = 1.1 * clamp(S.front * 1.15); core.u.hot = .25 + 1.2 * exp(-q * 4); core.u.k_ = (1 - smooth(seg(S.gone, .55, .95))) * min(1, q * 40); } }
    for (const o of live) o.u.a0 = A.at; const [x, y] = A.at; rim.set(x, y, 200, 200); halo.set(x, y, 260, 260); hp.set(x, y - 20 * K, 300 * K, 300 * K);
    const got = strikes.reduce((v, o) => v + (t > o.t + .085 ? exp(-(t - o.t - .085) * 9) : 0), 0);
    rim.u.k = q < 0 ? .10 + .95 * seg(t, .2, HIT) ** 1.3 + .22 * min(2.2, got) * seg(t, .1, .5) : mix(1.25, .75, seg(q, .2, 1.2)) + .10 * sin(t * 31) * sin(t * 17); rim.u.low = q < 0 ? seg(t, .3, HIT) : 1; if (t > LOCK - .05) rim.u.k += .55 * exp(-max(0, t - LOCK) * 5) * seg(t, LOCK - .05, LOCK);
    halo.u.k = q < 0 ? .35 * seg(t, .3, 1) : mix(.62, .22, seg(q, .5, 1.3)); hp.u.sub = q < 0 ? .30 * seg(t, .4, 1.3) ** 1.5 : .12 + .55 * exp(-q * 2.2);
  });
  return t => {
    const q = t - HIT, R = wide(t);
    for (const o of [cloudB, cloudF]) { o.on = q < .03; o.u.R = R; o.u.phi = turn(t); o.u.shear = curl(t); o.u.inn = 1.2 * t + 3 * t * t; o.u.dye = dyed(t); o.u.den = smooth(seg(t, -.12, .16)) * (1 - seg(q, 0, .03)); o.u.top = mix(96, 130, smooth(seg(t, .2, 1))) * min(1, .4 + R / 2.4); o.u.eye = min(.72, R * .55); }
    shade.move(U, V, max(3.4, R * 2.7)); shade.u.k = .62 * smooth(seg(t, 0, .25)) * (1 - .45 * smooth(seg(t, 2.2, 2.9))); shade.u.red = smooth(seg(t, .5, 1.2));
    pool.u.k = q < 0 ? .75 * seg(t, .35, HIT) ** 1.8 : 1.7 * exp(-q * 1.6) + .34; pool.u.tw = q < 0 ? turn(t) * .4 : 8 + 2.6 * q; pool.move(U, V, q < 0 ? 2.4 + R * 1.2 : 4.2 + 4.4 * exp(-q * 1.3) * blast(q + .02, 14));
    const z = t - LOCK; flare.on = t > .95 && (q < .5 || (z > -.04 && z < .5));
    if (z > -.04) { flare.move(U, V, 5.2); flare.u.k = 1.5 * min(1, (z + .04) * 25) * exp(-max(0, z) * 9); flare.u.g = blast(z + .04, 10); flare.u.tw = -4 * (1 - exp(-(z + .04) * 5)); }
    else if (q < 0) { flare.move(U, V, 3.4 + R * 1.6); flare.u.k = 1.9 * seg(t, .95, HIT) ** 2.2; flare.u.g = 0; flare.u.tw = turn(HIT) - turn(t); }
    else { flare.move(U, V, 11); flare.u.k = 3.4 * exp(-q * 12) + .5 * exp(-q * 5) * (1 - seg(q, .3, .5)); flare.u.g = blast(q, 14); flare.u.tw = -3.6 * (1 - exp(-q * 7)); }
    bend.on = q < .55; if (q < 0) { bend.u.sw = 13 * seg(t, .15, HIT) ** 1.6; bend.u.pull = 12 * seg(t, .7, HIT) ** 2.4; bend.u.push = 0; } else { bend.u.sw = 13 * exp(-q * 5); bend.u.pull = 0; bend.u.push = -34 * exp(-q * 5) * (1 - seg(q, .3, .55)); bend.u.g = .12 + .95 * (1 - exp(-q * 4.6)); }
    s.dim(q < 0 ? .10 + .52 * seg(t, .2, HIT) ** 1.6 : .62 * exp(-q * 1.0), [foot[0], foot[1] - 60], 640);
    A.px(0, q < 0 ? -(3 + 15 * smooth(seg(t, .2, 1.25))) : -(12 + 14 * exp(-q * 2.2) * min(1, q * 12) + 6 * exp(-q * 30) + 2.5 * sin(q * 3.1)));
    if (q >= 0) s.shake(16 * exp(-q * 6.5) * cos(q * 45), -24 * exp(-q * 6) * (.5 + .5 * cos(q * 39))); else { const k = 6 * seg(t, .3, HIT) ** 2.6; s.shake(k * sin(t * 47), -k * .5 * (1 + sin(t * 59 + 1))); }
  };
}

return { info, build };
};
