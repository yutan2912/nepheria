// 試す/enshutsu/utsusu.mjs が、VFX支部の「檣頭電光」から作った。ここは直さない
export default (yobu) => {
const {THREE, seg, mix, clamp, smooth, easeIn, easeOut, blast, env, ground, stand, rng, NOISE, toward, aim: facing, foe} = yobu("舞台");
const {PAL} = yobu("色");
const 雷 = yobu("部品_雷");
const 光 = yobu("部品_光");
const 水 = yobu("部品_水");
const {sigil} = yobu("部品_陣");
const {figure} = yobu("部品_絵");
const {mark} = yobu("部品_印");
const {dash, slash, gleam, hop, attack, knock, shiver} = yobu("部品_駒");
const {sin, cos, exp, max, min, abs, PI, hypot, atan2, floor, sqrt} = Math, TAU = PI * 2;
const TIMES = [1.35, 1.43, 1.64, 1.75, 2.15]; let [HIT, PUSH, FIRE, LAND, HIT2] = TIMES;        // 斬られる、押し返す、撃つ、当たる、2度目に斬られる
const info = {bloom: .24, light: .60, sec: 3.75, stops: [[1.395, .10], [1.657, .033], [2.175, .05]], HIT, HITS: [HIT, HIT2], CAST: 2.0};        // CAST 唱えた時に流す「張る所」の終わり。敵が居ない(C が null)時は、stops を使わずに、0 からここまでを流す
const 白 = PAL.青白, 海 = PAL.海, 帆色 = {core: [.93, .985, 1], mid: [.22, .65, 1], deep: [.01, .115, .37]};      // 帆と帆柱は、青白を少し海の青へ寄せる(薄紫に濁らないように)
const VS = `in vec3 aN;in float aT;out vec2 vUv;out vec3 vN;out vec2 vP;out float vT;uniform vec4 gx;uniform vec2 gc;
void main(){vUv=uv;vN=aN;vT=aT;vec2 p=(position.xy-gc)*gx.zw+gc+gx.xy;vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,0.,1.);}`;
const CLOTH = `
in vec2 vUv;in vec3 vN;in vec2 vP;in float vT;out vec4 outColor;
uniform float t,k,pan,sd,len,white,lamp,clrK,reef;uniform vec2 px;uniform vec3 D,M,C;uniform vec4 ha,hb,clr;uniform vec2 heat,pulse,sweep;uniform float dens;
float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float ln(float d,float w){return smoothstep(w+.9,max(w-.7,0.),d);}
void main(){
  float a=vUv.x,b=vUv.y,m=1.-len+b*len;vec2 q=vec2(a*px.x,m*px.y);                       // q は布の上の px
  float fa=max(fwidth(a),1e-5),fb=max(fwidth(b),1e-5);
  float ea=min(a,1.-a)/fa,eb=b/fb,ec=(1.-b)/fb,e=min(ea,min(eb,ec));                        // 縁までの px
  vec3 N=normalize(vN);if(N.z<0.)N=-N;
  float pl=cos(a*pan*2.*6.2832)*exp(-m*7.);N.x+=pl*.55;
  vec2 as=vec2(px.x/px.y,1.);
  for(int i=0;i<2;i++){vec2 d=(vec2(a,m)-vec2(float(i),1.))*as;float r=length(d),g=atan(d.y,d.x);N.xy+=vec2(-d.y,-d.x)/max(r,.02)*sin(g*26.+noise(vec2(g*5.,r*4.))*4.)*exp(-r*4.2)*.55;}
  vec2 d1=(vec2(a,m)-ha.xy)*as,d2=(vec2(a,m)-hb.xy)*as;float r1=length(d1),r2=length(d2),g1=atan(d1.y,d1.x);
  N.xy+=vec2(-d1.y,-d1.x)/max(r1,.02)*sin(g1*13.+noise(vec2(g1*3.,r1*5.))*5.)*exp(-r1*3.4)*(heat.x*1.1+heat.y*.6);
  N.x+=sin(fract(a*pan)*6.2832)*.24*(.30+.70*m);
  N=normalize(N);
  vec3 V=vec3(0.,.52,.854),L=normalize(vec3(-.52,.60,.60)),H=normalize(L+V);
  float nv=abs(dot(N,V)),fr=pow(1.-nv,1.35),lam=max(dot(N,L),0.),sp=max(dot(N,H),0.);
  float f1=noise(vec2(q.x*.42,q.y*.030)+sd),f2=noise(vec2(q.x*.030,q.y*.40)+sd*2.),f3=noise(q*.020+sd),fib=f1*.62+f2*.38;
  float w=a*1.15+m*.50-t*.52+f3*.35+sd*.13,band=pow(.5+.5*sin(w*6.2832),2.6),band2=pow(.5+.5*sin(w*6.2832*2.3+1.7),5.);
  float au=noise(vec2(a*pan*1.6+f3*2.2+t*.35,m*1.5-t*1.0+sd*3.))*.62+noise(vec2(a*pan*4.3-t*.5,m*2.6-t*1.7+sd))*.38;au=smoothstep(.34,.86,au);au*=au;
  float u=a*pan,cellK=hash(vec2(floor(u),sd));
  float l2=max(dot(N,normalize(vec3(.62,.30,.72))),0.),deepK=smoothstep(.95,.35,lam)*(1.-fr);
  vec3 c=D*(.16+.60*lam)+M*(.62*pow(lam,4.)+.66*fr)*(.45+.55*band)+mix(M,C,.35)*au*(.16+.55*fr+.42*lam)*.95+mix(M,C,.5)*pow(fr,2.4)*.85+mix(M,C,.6)*pow(l2,22.)*.34;
  c*=1.-.42*deepK;
  c*=(.58+.70*fib)*(.86+.28*cellK)*mix(1.16,.80,smoothstep(.05,1.,m));
  c+=C*(pow(sp,52.)*.80*(.35+fib)+pow(sp,10.)*.13);
  c+=mix(M,C,.2)*exp(-e*.030)*.20*(.6+.8*fib);
  c+=D*.26;float al=dens+.18*fr+.06*lam;
  float s1=(.5-abs(fract(u)-.5))/max(fwidth(u),1e-5),run=pow(.5+.5*sin(m*5.2-t*4.2+floor(u+.5)*2.1),9.),st=smoothstep(.25,.6,abs(fract(q.y/9.)-.5)*2.);
  float seam=(ln(s1,.7)*.85+exp(-s1*s1*.045)*.30)*step(.5,u)*step(u,pan-.5);
  vec3 S=mix(M,C,.62);c+=S*seam*(.46+1.1*run)*(.55+.45*st);
  for(int i=0;i<3;i++){float y0=.20+.17*float(i),dy=abs(m-y0)/max(fwidth(m),1e-5),on=step(float(i),reef-.5);
    float hang=smoothstep(.10,.0,m-y0)*step(y0,m),tx=abs(fract(u*2.+.25)-.5)/max(fwidth(u*2.),1e-5);
    c+=S*on*((ln(abs(dy-3.5),.55)*.42+exp(-dy*dy*.02)*.10)+ln(tx,1.1)*hang*.75);}
  float rope=ln(abs(e-3.2),2.1),tw=.55+.45*sin((q.x+q.y)*.62+(ea<min(eb,ec)?0.:1.6));
  c+=mix(M,C,.72)*(rope*(.80+.55*tw)+exp(-e*.14)*.34);al=max(al,rope*.72);
  float sx=a+m*.34+(f3-.5)*.12-sweep.x,sw=exp(-pow(sx/.085,2.))+.42*exp(-pow((sx+.19)/.13,2.));c+=mix(M,C,.62)*sw*sweep.y*(.30+.95*fib+.55*lam+.5*rope);
  float up=exp(-length((vec2(a,m)-vec2(1.,0.))*as)*3.6)+exp(-length((vec2(a,m)-vec2(0.,0.))*as)*3.6);c+=mix(M,C,.3)*up*lamp;
  float w1=exp(-pow((r1-ha.z)/.085,2.))*ha.w,w2=exp(-pow((r2-hb.z)/.085,2.))*hb.w,wv=w1+w2;
  c+=mix(M,C,.70)*wv*(.55+.9*fib+.7*seam);
  float h1=exp(-r1*r1*22.)*heat.x+exp(-r2*r2*22.)*heat.y,th=exp(-abs(d1.y)*(9.+46.*f1))*exp(-abs(d1.x)*1.7)*(.25+1.5*f2*f2)+exp(-abs(d1.x)*(9.+46.*f2))*exp(-abs(d1.y)*1.9)*(.25+1.5*f1*f1);
  c+=mix(M,C,.85)*h1*(.9+1.3*fib)+mix(M,C,.6)*th*heat.x*1.15;
  float pu=exp(-pow((m-pulse.x)/.10,2.))+.35*exp(-max(m-pulse.x,0.)*4.)*step(pulse.x,m);pu*=pulse.y*(exp(-(1.-a)*px.x*.030)+.25*exp(-(1.-a)*px.x*.008));c+=mix(M,C,.8)*pu*(1.+1.5*rope);
  c+=(mix(M,C,.42)*(.06+.80*fr+.42*lam*lam)*(.25+1.0*fib)*(1.-.62*deepK)+C*(seam*.85+rope*.8+pow(sp,9.)*.55))*white;al=min(.94,al+(wv*.3+h1*.5+white*.30));
  vec2 z=(vP-clr.xy)/clr.z;float dz=min(box(z-vec2(0.,-119.),vec2(112.,8.)),min(length((z-vec2(0.,-16.))*vec2(1.,.80))-46.,box(z-vec2(6.,70.),vec2(74.,4.))));
  float cut=1.-clrK*smoothstep(52.,-2.,dz);c*=cut;al*=cut;
  float aa=smoothstep(0.,1.4,e);outColor=vec4(c*k,al*min(k,1.))*aa;
}`;
/** 帆1枚。shape(a, b, t) が帆柱から見た場所 [右, 上, 手前](px)、proj が画面の px を返す。a は左右、b は上から下 */
function cloth(s, {nx, ny, shape, proj, layer, u, show}) {
  const n = (nx + 1) * (ny + 1), g = new THREE.BufferGeometry(), W3 = new Float32Array(n * 3), P = new THREE.BufferAttribute(new Float32Array(n * 3), 3), N = new THREE.BufferAttribute(new Float32Array(n * 3), 3), T = new THREE.BufferAttribute(new Float32Array(n), 1), uv = new Float32Array(n * 2), I = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const o = j * (nx + 1) + i; uv[o * 2] = i / nx; uv[o * 2 + 1] = j / ny; if (i < nx && j < ny) I.push(o, o + 1, o + nx + 1, o + 1, o + nx + 2, o + nx + 1); }
  for (const a of [P, N, T]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', P); g.setAttribute('aN', N); g.setAttribute('aT', T); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(I);
  const make = (frag, un, lay) => { const uniforms = {t: {value: 0}, gx: {value: new THREE.Vector4(0, 0, 1, 1)}, gc: {value: new THREE.Vector2()}}; for (const q in un) uniforms[q] = {value: un[q]};
    const decl = `precision highp float;\n`, m = new THREE.ShaderMaterial({...s.blend.PREMUL, glslVersion: THREE.GLSL3, uniforms, vertexShader: VS, fragmentShader: decl + NOISE + frag}), mesh = s.put(g, m, lay); return {mesh, u: s.bind(m)}; };
  const main = make(CLOTH, u, layer);
  s.tick(t => { const on = show(t); main.mesh.visible = on; if (!on) return; main.u.t = t;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const o = (j * (nx + 1) + i) * 3, p = shape(i / nx, j / ny, t); W3[o] = p[0]; W3[o + 1] = p[1]; W3[o + 2] = p[2]; }
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const o = j * (nx + 1) + i, l = (i ? o - 1 : o) * 3, r = (i < nx ? o + 1 : o) * 3, a = (j ? o - nx - 1 : o) * 3, b = (j < ny ? o + nx + 1 : o) * 3;
      const ax = W3[r] - W3[l], ay = W3[r + 1] - W3[l + 1], az = W3[r + 2] - W3[l + 2], bx = W3[a] - W3[b], by = W3[a + 1] - W3[b + 1], bz = W3[a + 2] - W3[b + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const q = hypot(x, y, z) || 1;
      N.setXYZ(o, x / q, y / q, z / q); const e = proj(W3[o * 3], W3[o * 3 + 1], W3[o * 3 + 2], t); P.setXYZ(o, e[0], e[1], 0); }
    P.needsUpdate = N.needsUpdate = true; });
  return {...main, make};
}
const FLAME = `
float tongue(vec2 p,float s,float w,float h){float y=p.y/h;
  vec2 q=vec2(p.x*2.2+s*7.1,p.y*1.45-t*3.0+s*3.);float a=noise(q*1.5)-.5,b=noise(q*3.5+11.)-.5,c=noise(q*8.+5.)-.5;
  float x=p.x+(a*.66+b*.36+c*.15)*smoothstep(-.02,.8,y)*w*2.5-lean*max(y,0.)*max(y,0.)*h;
  float en=smoothstep(-.17,.10,y)*pow(clamp(1.-y,0.,1.),.60)*(1.+.16*sin(y*6.-t*11.+s*5.));
  return 1.-abs(x)/(w*en+1e-4)-max(y,0.)*(.30+1.5*(noise(vec2(p.x*4.6+s,p.y*2.9-t*4.0))-.30));}
vec4 fx(vec2 p){
  p.y+=.60;p/=max(grow,.05);float r=length(p*vec2(1.,.8)-vec2(0.,.12));if(p.y<-.45)return vec4(0.);
  float v0=tongue(p-vec2(.05,0.),sd+9.7,.44,1.18),v1=tongue(p,sd,.36,1.46),v2=tongue(p*1.02+vec2(.03,0.),sd+3.3,.25,1.12),v3=tongue(p+vec2(-.01,0.),sd+6.1,.155,.78);
  float z=smoothstep(-.02,.5,v0),o=smoothstep(-.02,.30,v1),rim=smoothstep(0.,.06,v1)*smoothstep(.30,.06,v1),i=smoothstep(.02,.50,v2),c=smoothstep(.02,.60,v3);
  vec3 col=mix(D*1.3,M,.25)*z*.42+mix(M*.42,M*.95,smoothstep(.0,.8,v1))*o+mix(M,C,.45)*rim*.60;col+=mix(M,C,.55)*i*.85+C*c*2.1;
  float g=atan(p.x,p.y+.10),hair=pow(noise(vec2(g*13.+sd*3.,floor(t*20.)*3.7+sd)),8.)*exp(-r*3.4)*step(-.02,p.y);col+=mix(M,C,.6)*hair*1.6;
  float ha=exp(-r*r*5.)*.34+exp(-r*3.)*.16;col+=mix(D*1.2,M,.6)*ha;
  float ed=smoothstep(1.,.80,max(abs(p.x*grow),abs(p.y*grow-.6)));
  return vec4(col*k*ed,clamp(o*.16+i*.22+c*.4,0.,.7)*min(k,1.)*ed);}`;
const PETAL = `vec4 fx(vec2 p){float x=p.x*.5+.5,n=noise(vec2(x*2.6-t*6.+id*19.,p.y*1.3+id*7.)),n2=noise(vec2(x*6.-t*9.+id*5.,p.y*3.+id*11.));float w=pow(max(x,0.),.42)*pow(max(1.-x,0.),.72)*1.35;
  float v=1.-abs(p.y+((n-.5)*1.1+(n2-.5)*.4)*x)/max(w,.01)-x*(n2*.5)-cover*(.35+1.5*n2);float o=smoothstep(-.02,.25,v),i=smoothstep(.15,.7,v),e=smoothstep(0.,.07,v)*smoothstep(.34,.07,v);
  vec3 c=col*o*.75+mix(col,vec3(.93,.985,1.),.5)*e*.7+vec3(.93,.985,1.)*i*1.7;return vec4(c*gain,(o*.18+i*.3)*min(gain,1.));}`;
const SHOT = `vec4 fx(vec2 p){float x=(p.x*.5+.5)*len-pad,y=p.y*hy,bk=hd-x,Lt=max(hd-tl,1.);
  float xs=x+abs(y)*1.5,n=noise(vec2(xs*.015-q*16.,y*.012+3.)),n2=noise(vec2(xs*.042-q*44.,y*.030)),n3=noise(vec2(xs*.105-q*96.,y*.07)),ed_=n*.48+n2*.33+n3*.19;
  float f=clamp(1.-bk/Lt,0.,1.),nose=sqrt(max(1.-pow(max(-bk,0.)/30.,2.),0.)),wv=((n-.5)*24.+(n2-.5)*13.)*smoothstep(0.,150.,bk);
  float w1=16.*pow(f,.62)*nose*(.60+.8*n2)+.01,w2=66.*pow(f,.50)*sqrt(nose)*(.10+1.45*ed_*ed_*1.5)+.01,on=step(tl-1.,x)*step(-30.,bk);
  float v1=(1.-abs(y+wv*.6)/w1)*on,v2=(1.-abs(y+wv*.8)/w2)*on;
  float o=pow(clamp(v2,0.,1.),1.25),i=smoothstep(-.02,.6,v1);
  vec3 c=mix(D*1.8,M*1.15,smoothstep(0.,.62,o))*o*1.35+mix(M,C,.4)*smoothstep(.35,.95,o)*(.3+1.1*n3)*.9+mix(M,C,.85)*i*2.2+C*smoothstep(.35,1.,v1)*1.7*pow(f,1.6);
  float hx=-bk,r=length(vec2(hx/(hx>0.?34.:120.),y/30.));c+=(C*exp(-r*r*2.4)*3.0+M*exp(-length(vec2(hx*.55,y))*.030)*.75)*live;
  float cn=8.+pow(max(bk,0.),.80)*.62,sh=exp(-pow((abs(y)-cn)/(2.2+bk*.010),2.))*exp(-max(bk,0.)*.0085)*step(-8.,bk)*live*(.5+.8*n2);c+=mix(M,C,.6)*sh*1.1;
  c+=M*exp(-abs(y)*.050)*.30*pow(f,1.4)*step(-30.,bk)*step(tl,x);
  float ed=pow(max(1.-p.y*p.y,0.),1.5)*smoothstep(1.,.93,abs(p.x));return vec4(c*k*ed,clamp(o*.12+i*.5,0.,.8)*ed);}`;
const LINE = `vec4 fx(vec2 p){float w=pow(max(0.,1.-abs(p.x)),.55),y=abs(p.y)/max(w,.02);float b=smoothstep(1.,.0,y);return vec4((col*b*b+vec3(.9,.97,1.)*smoothstep(.45,.0,y)*.9)*gain,0.);}`;
const WAVE = `vec4 fx(vec2 p){float s=p.x*.5+.5,y=.5-p.y*.5,e=pow(max(sin(s*3.14159),0.),.85);
  float n=noise(vec2(s*13.+sd,y*1.1-ag*1.6)),n2=noise(vec2(s*47.+sd*3.,y*1.5-ag*3.)),n3=noise(vec2(s*128.+sd*5.,y*2.1-ag*5.)),fb=n*.46+n2*.34+n3*.20;
  float yy=y-.035-(n-.5)*.05,L=(.16+1.5*fb*fb)*(1.-.35*ag),tr=pow(clamp(1.-yy/L,0.,1.),1.6)*step(0.,yy),ld=exp(-abs(yy)*mix(26.,44.,ag))*1.5+exp(-max(yy,0.)*7.)*.42*smoothstep(-.02,.0,yy);
  float so=smoothstep(ag*1.05-.55,ag*1.05+.25,fb+.25*(1.-y)),v=(ld*(.35+1.0*fb)+tr*pow(fb,1.7)*1.9)*e*so*smoothstep(1.,.70,y)*smoothstep(-.035,.0,yy+.02);
  vec3 c=mix(D*1.7,M,smoothstep(0.,.40,v));c=mix(c,C,smoothstep(.55,1.7,v));return vec4(c*v*1.5*k,min(v*.20,.45)*k);}`;
const BREEZE = `vec4 fx(vec2 p){float y=abs(p.y),n=noise(vec2(p.x*5.-t*2.,p.y*1.6+col.r*40.)),b=pow(1.-y,2.)*(.30+.55*n)+.9*smoothstep(.20,.0,y+.05*n),e=smoothstep(0.,.55,p.x)*smoothstep(1.,.80,p.x);return vec4(mix(vec3(.22,.62,1.),vec3(.9,.98,1.),smoothstep(.3,.0,y))*b*e*col.a,0.);}`;
function build(s) {
  const lone = foe('C') === null;        // 唱えただけの時。敵の刃の光、走る風、斬る跡、暗がりを出さない。斬られる時刻を先へ送って、帆は風をはらんだまま立ち続ける
  [HIT, PUSH, FIRE, LAND, HIT2] = lone ? TIMES.map(t => t + 90) : TIMES; const SET = lone ? 1.0 : HIT, WIND = lone ? 1.08 : 0;
  const {A, B, C, D} = s.actor, U = 6.5, V = 9.5, [ex, ey] = toward(), on = r => [U + ex * r, V + ey * r]; A.cell(U, V); B.cell(3.5, 12.0); C.cell(...on(5)); D.cell(13.0, 6.0);
  const a0 = A.at.slice(), foot = ground(U, V);
  const K = .217, SIZE = 2000 * K, root = ground(U - .28, V - .66), up = y => (970 - y) * K;       // 絵の中の高さ(下が+)を、足元からの px に直す
  const damp = (q, f, d) => q <= 0 ? 0 : exp(-q * d) * sin(q * f);
  const BLOW = [[2.50 - WIND, .52], [3.08 - WIND, .52]], blow = t => BLOW.reduce((v, [T]) => v + (t < T ? 0 : smooth(seg(t, T, T + .16)) * exp(-max(0, t - T - .16) * 4)), 0);      // 余韻に2度吹く風
  const rise = t => { const x = seg(t, .02, .50); return smooth(x) ** 1.05 + (t > .46 ? .050 * damp(t - .46, 20, 7) : 0); };
  const heel = t => .055 + .032 * sin(t * 1.9 + .5) * seg(t, .3, .9) + .050 * blow(t - .04) + .055 * damp(t - .97, 9, 3.2) - .13 * smooth(seg(t, HIT, HIT + .06)) * exp(-max(0, t - PUSH) * 9) + .11 * damp(t - PUSH, 15, 4.2) - .085 * damp(t - FIRE, 17, 5) + .07 * damp(t - HIT2, 16, 4.6);
  const pose = t => { const r = heel(t); return {x: root[0], y: root[1] + 470 * (1 - rise(t)), c: cos(r), n: sin(r), r}; };
  const proj = (X, Y, Z, t, m = pose(t)) => { const p = 1 + Z * .0007, x = X * p, y = -Y * p; return [m.x + x * m.c - y * m.n, m.y + x * m.n + y * m.c + Z * .60]; };
  const TIP = [0, up(-1040)], END = i => [(i ? 1 : -1) * 672 * K, up(300)];             // 火の灯る所: 帆柱の先と、下の帆桁の両端
  const back = s.quad({size: 10, layer: 'floor', u: {k: 0, g: 0, D: 帆色.deep, M: 帆色.mid, C: 帆色.core}, frag: `vec4 fx(vec2 p){float r=length(p);if(r>1.)return vec4(0.);vec2 d=p/max(r,1e-3);
    float a=noise(d*4.3+1.7),b=noise(d*13.+vec2(r*.9-g*2.,4.)),c_=noise(d*36.+vec2(4.,r*1.6-g*4.)),e=noise(d*92.+vec2(r*2.4-g*7.,9.));
    float ray=pow(b*.42+c_*.36+e*.22,2.5)*4.6,L=2.1+3.4*a,side=mix(.72,1.18,smoothstep(-.8,.8,d.x));
    float v=exp(-r*3.7)*.72+exp(-r*r*20.)*.22+ray*exp(-r*L)*(.40+1.05*smoothstep(.04,.26,r))*side;v*=smoothstep(1.,.50,r)*k;v=v/(1.+.30*v);
    vec3 c=mix(D*1.5,M*.92,smoothstep(0.,.75,v));c=mix(c,C,smoothstep(.70,1.9,v));return vec4(c*v,min(v*.12,.25));}`});
  s.tick(t => { const q = t - HIT, p = t - PUSH, q2 = t - HIT2, k = q < 0 ? (t > .98 ? .62 * smooth(seg(t, .98, 1.05)) * exp(-max(0, t - 1.05) * 7) : 0) : 3.0 * seg(q, 0, .014) * exp(-q * 11) + (p > 0 ? .72 * exp(-p * 7.5) : 0) + (q2 > 0 ? .95 * exp(-q2 * 9) : 0); back.on = k > .012; if (!back.on) return; back.u.k = k; back.u.g = q < 0 ? max(0, t - .98) * .5 : q; const z = q < 0 ? 980 : 1380 + 340 * blast(q2 > 0 ? q2 : q, 6); back.set(foot[0] + 40, foot[1] - 130, z, z * .80); });
  sigil(s, {cell: [U, V], size: 4.0, emblem: '檣', T0: 0, HIT: SET, T1: 3.3, pal1: 白, pal2: 海, gather: .7, curtain: .6, seed: 4});
  figure(s, {name: '檣', at: t => { const m = pose(t); return [m.x + 970 * K * m.n, m.y - 970 * K * m.c]; }, size: SIZE, rot: heel, dive: root[1] + 10, T0: -.70, HIT: .05, T1: 99, pal1: 帆色, pal2: 白, how: '霧散', layer: 'floor', aura: .7, shadow: 0, seed: 6});
  const shade = s.quad({size: 10, layer: 'floor', u: {k: 0, D: 帆色.deep}, frag: `vec4 fx(vec2 p){float r=length(p),a=smoothstep(1.,.30,r)*k;return vec4(D*.55*a,a);}`});
  s.tick(t => { shade.on = t > .15; shade.u.k = .84 * smooth(seg(t, .15, .5)); shade.set(A.at[0] + 6 * A.k, A.at[1] + 66 * A.k, 330 * A.k, 124 * A.k); });
  const lit = s.decal({cell: [U + .15, V + .15], size: 7.4, u: {k: 0, D: 帆色.deep, M: 帆色.mid, C: 帆色.core}, frag: `vec4 fx(vec2 p){float r=length(p);if(r>1.)return vec4(0.);vec2 w=p*3.7+vec2(noise(p*2.6+t*.8),noise(p*2.6-t*.8+7.))*1.5+vec2(-t*.45,0.),w2=p*6.6+vec2(noise(p*4.+t*1.1+3.),noise(p*4.-t*1.1))*1.4;
    float a=ridge(w),b=ridge(w2),c=pow(a,3.2)*.72+pow(a,9.)*.55+.40*pow(b,3.6),v=(c*1.05+.16)*pow(1.-r,1.15)*k;vec3 q=mix(D*1.7,M,smoothstep(0.,.55,v));q=mix(q,C,smoothstep(.55,1.5,v)*.7);return vec4(q*v*1.3,v*.10);}`});
  s.tick(t => { lit.on = t > .95; lit.u.k = .55 * smooth(seg(t, .95, 1.15)) + .35 * smooth(seg(t, 2.4, 3.0)) + .45 * blow(t - .05); });
  const fill = (t, T) => { const q = t - T; return q <= 0 ? 0 : 1 - exp(-q * 6) * cos(q * 15); };
  const gust = t => 1 + .10 * sin(t * 2.3 + 1) + .06 * sin(t * 5.1) + .42 * blow(t);
  const HA = [.92, .64], HB = [.92, .62];                                                      // 打たれる所(主の帆の上の場所)
  const dent = (t, T, P, d) => { const q = t - T; if (q <= 0) return 0; const p = P - T; return q < p ? d * easeOut(min(1, q / (p * .62))) : d * mix(1, -.62, smooth(seg(q, p, p + .05))) * exp(-max(0, q - p - .05) * 5) * (q > p + .05 ? cos((q - p - .05) * 19) : 1); };
  const SAIL = [
    {n: '上', To: .84, hy: up(-540), hl: 300 * K, fy: up(-205), fl: 455 * K, bx: 58, bz: 62, fz: 4, roach: 40, pan: 6, reef: 0, lag: .085, sd: 3, amp: 4.4, layer: 'floor', nx: 26, ny: 20},
    {n: '中', To: .88, hy: up(-145), hl: 462 * K, fy: up(262), fl: 600 * K, bx: 76, bz: 84, fz: 6, roach: 52, pan: 8, reef: 1, lag: .045, sd: 2, amp: 5.8, layer: 'floor', nx: 32, ny: 24},
    {n: '主', To: .92, hy: up(330), hl: 610 * K, fy: -16, fl: 186, bx: 118, bz: 112, fz: 92, roach: 104, pan: 10, reef: 2, lag: 0, sd: 1, amp: 9, layer: 'front', nx: 48, ny: 36, main: true},
  ];
  for (const S of SAIL) {
    const len = t => { const x = seg(t, S.To, S.To + .115); return mix(.03, 1, x * x * (1.6 - .6 * x)) + .05 * damp(t - S.To - .115, 34, 12); };
    const shape = (a, b, t) => {
      const l = min(1.06, len(t)), bb = b * l, x = a * 2 - 1, w = mix(S.hl, S.fl, bb) * (1 - .055 * sin(PI * min(1, bb))), F = fill(t, S.To + .06) * gust(t + S.sd * .2);
      let X = x * w, Y = mix(S.hy, S.fy, bb) + S.roach * (1 - x * x) * bb ** 4, Z = S.fz * bb ** 1.3;
      const ba = .40 + .60 * max(0, cos(x * PI / 2)) ** .8, bv = S.main ? sin(PI * min(1, .02 + bb * .78)) : max(0, sin(PI * min(1, bb))) ** .8, G = ba * bv * F; X += S.bx * G; Z += S.bz * G * (ba - .40) / .60 + .12 * S.bz * bv * F;
      const op = exp(-max(0, t - S.To - .05) * 7) * 2.2, am = S.amp * (1 + 1.6 * blow(t - .06)) * (.25 + .75 * bb) * (.6 + .4 * abs(x)) * (1 + op), ph = 5.4 * a + 3.2 * bb - t * 7 + S.sd * 2;
      Z += am * (sin(ph) + .5 * sin(ph * 1.9 + 1.3 - t * 2.4)); X += am * .55 * cos(ph * .9 + .4); Y += am * .22 * sin(ph * 1.3);
      for (const [T, P, h, d] of [[HIT, PUSH, HA, 100], [HIT2, HIT2 + .035, HB, 50]]) { const q = t - T - S.lag; if (q <= 0) continue; const hx = S.main ? h[0] : .82, hy = S.main ? h[1] : 1.05, dx = (a - hx) * 2 * S.fl, dy = (b - hy) * (S.hy - S.fy), r = hypot(dx, dy), k = S.main ? 1 : .34, sg = 62 + 240 * min(1, q * 1.4), pin = S.main ? 1 - .75 * smooth(seg(b, .78, 1)) : 1;
        const v = dent(t - S.lag, T, P, d) * k * pin * (exp(-r * r / (sg * sg)) - .30 * exp(-(((r - sg * 1.75) / (sg * .75)) ** 2))); X -= v * .92; Z -= v * .42; const R = q * 900, wv = 17 * k * d / 100 * exp(-(((r - R) / 60) ** 2)) * exp(-q * 3); X += wv * cos((r - R) * .05); Z += wv * .8; }
      return [X, Y, Z];
    };
    const px = [S.fl * 2, abs(S.hy - S.fy) * (S.main ? 1.12 : 1)];
    const m = cloth(s, {nx: S.nx, ny: S.ny, shape, proj, layer: S.layer, show: t => t >= S.To, u: {k: 1, pan: S.pan, sd: S.sd, len: 0, white: 0, lamp: 0, clrK: 0, reef: S.reef, px, D: 帆色.deep, M: 帆色.mid, C: 帆色.core, ha: [0, 0, 0, 0], hb: [0, 0, 0, 0], clr: [0, 0, 1, 1], heat: [0, 0], pulse: [9, 0], sweep: [-9, 0], dens: S.main ? .52 : .66}});
    S.shape = shape; S.mesh = m;
    s.tick(t => { if (t < S.To) return; const u = m.u, q = t - HIT - S.lag, q2 = t - HIT2 - S.lag, calm = smooth(seg(t, 2.4, 3.0));
      u.len = min(1, len(t)); const late = S.main ? 1 : .8; u.k = mix(1, .80, calm) * late; u.white = .42 * exp(-max(0, t - S.To - .11) * 8) * seg(t, S.To, S.To + .10) + (q > 0 ? mix(1.40, 1.10, seg(t, PUSH - .02, PUSH + .015)) * exp(-max(0, t - PUSH - .015) * 8) : 0) * seg(q, 0, .02) + (q2 > 0 ? .85 * exp(-q2 * 8) : 0);
      u.lamp = .55 + .12 * sin(t * 31) + .1 * sin(t * 47 + 2); const hx = S.main ? 0 : 1; u.ha = [S.main ? HA[0] : .82, S.main ? HA[1] : 1.05, max(0, q) * 4.2, q > 0 ? 2.2 * exp(-q * 4.5) : 0]; u.hb = [S.main ? HB[0] : .82, S.main ? HB[1] : 1.05, max(0, q2) * 4.2, q2 > 0 ? 1.7 * exp(-q2 * 5) : 0];
      u.heat = [S.main && q > 0 ? 3.0 * seg(q, 0, .02) * exp(-max(0, q - .06) * 9) : 0, S.main && q2 > 0 ? 1.7 * exp(-q2 * 8) : 0]; u.clr = [A.at[0], A.at[1], A.k, 0]; u.clrK = S.main ? .90 : 0; const g = [[.98, .34, .9], ...BLOW.map(([T, L]) => [T, L, .95])].find(([T, L]) => t >= T && t < T + L + .1); u.sweep = g ? [mix(-.25, 1.75, seg(t, g[0] + S.lag * .6, g[0] + g[1] + S.lag * .6)), g[2]] : [-9, 0]; const w = {主: [1.41, 1.475, HA[1]], 中: [1.475, 1.53, 1], 上: [1.53, 1.58, 1]}[S.n]; u.pulse = [mix(w[2], -.05, seg(t, w[0], w[1])), 2.4 * seg(t, w[0], w[0] + .012) * (1 - smooth(seg(t, w[1] - .01, w[1] + .16)))]; });
  }
  const IGN = [.54, .70, .86], seat = (i, t) => i === 0 ? proj(TIP[0], TIP[1], 0, t) : proj(END(i - 1)[0], END(i - 1)[1], 0, t);
  const aim = () => { const p = stand(...on(4.75)); return [p.x - 6, p.y - 2]; }, tip0 = seat(0, FIRE), hit0 = aim(), away = atan2(hit0[1] - tip0[1], hit0[0] - tip0[0]);
  const draw = t => lone ? 0 : smooth(seg(t, 1.46, 1.60)), muzzle = [tip0[0] - cos(away) * 62, tip0[1] - 30 - sin(away) * 40];           // 引き絞った所
  const flare = t => { const q = t - BLOW[1][0] - .02; return q < 0 ? 0 : smooth(seg(q, 0, .07)) * exp(-max(0, q - .07) * 4.5); };
  for (let i = 0; i < 3; i++) { const T = IGN[i], big = i === 0 ? 118 : 136, f = s.quad({size: 10, layer: 'front', frag: FLAME, u: {sd: i * 1.7 + .4, k: 0, grow: 1, lean: 0, D: 帆色.deep, M: 帆色.mid, C: 帆色.core}});
    s.tick(t => { const q = t - T, gone = i === 0 && t >= FIRE; f.on = q > 0 && !gone; if (!f.on) return; const [x, y] = seat(i, t), d = i === 0 ? draw(t) : 0, puff = 1 + .55 * exp(-q * 7), hot = t > HIT ? .35 * exp(-(t - HIT) * 4) + .3 * (t > HIT2 ? exp(-(t - HIT2) * 5) : 0) : 0;
      const z = big * (1 - exp(-q * 12) * cos(q * 22)) * puff * (1 + hot + .30 * blow(t - .05) + .34 * flare(t)) * (1 - .52 * d), X = mix(x, muzzle[0], d), Y = mix(y - big * .50, muzzle[1], d);
      f.u.grow = 1; f.u.k = (1 + 1.3 * exp(-q * 9)) * (1 + 2.2 * d * d + hot + .9 * flare(t)); f.u.lean = mix(.24 + .12 * sin(t * 3 + i * 2) + .5 * damp(t - PUSH, 12, 4) + .65 * blow(t - .04), -.5, d); f.set(X, Y, z * 1.25, z * 1.6, pose(t).r * .6 + d * (away + PI / 2) * .5); });
    光.flash(s, {at: t => { const p = seat(i, t); return [p[0], p[1] - 24]; }, T, size: 190 + i * 50, life: .07, pal: 白, seed: 70 + i});
    s.particles(30 + i * 14, 80 + i, r => { const a = -PI / 2 + (r() - .5) * 3.4, v = 90 + r() ** 2 * (330 + i * 90), L = .25 + r() * .5, z = 2.5 + r() ** 2 * 6; return t => { const q = t - T, x = q / L; if (x <= 0 || x > 1) return null; const p = seat(i, T), e = blast(q, 7) / 7 * 5; return {x: p[0] + cos(a) * v * e * .5, y: p[1] - 20 + sin(a) * v * e * .5 + 300 * q * q, size: z * (1 - x * .6), stretch: 2.2, color: x < .3 ? 帆色.core : 帆色.mid, gain: 2.3 * (1 - x)}; }; });
    光.glow(s, {cell: [U + [0, -1.1, 1.1][i], V - .3], T, r: 2.6 + i * .7, life: .5, k: .35 + i * .2, pal: 白, pal2: 帆色, seed: 74 + i});
    if (i) s.particles(34, 86 + i, r => { const T2 = BLOW[1][0] + .03 + r() * .10, a = -.35 + (r() - .5) * 1.5, v = 90 + r() ** 1.8 * 460, L = .30 + r() * .55, z = 3 + r() ** 2 * 7, f_ = r() * 6; return t => { const q = t - T2, x = q / L; if (x <= 0 || x > 1) return null; const p = seat(i, T2), e = blast(q, 3.4) / 3.4; return {x: p[0] + cos(a) * v * e + 40 * q, y: p[1] - 40 + sin(a) * v * e - 30 * q + 90 * q * q, size: z * (1.2 - x * .7), stretch: 1.6, color: x < .3 ? 帆色.core : 帆色.mid, gain: 2.4 * (1 - x) * (.75 + .25 * sin(t * 37 + f_ * 7))}; }; });
    s.particles(7, 90 + i, (r, j) => { const per = .55 + r() * .35, f0 = r() * per, dx = (r() - .5) * 26, z = 15 + r() * 17; return t => { if (t < T + .1 || (i === 0 && t > 1.50)) return null; const n = floor((t - T + f0) / per), q = t - T + f0 - n * per, x = q / per, p = seat(i, t - q * .6); return {x: p[0] + dx + 26 * x + sin(t * 7 + j) * 6 * x, y: p[1] - 62 - 92 * x, size: z * (1 - x * .5), wide: z * .5 * (1 - x * .6), spin: -PI / 2 + .25, color: 帆色.mid, gain: .95 * sin(PI * min(1, x * 1.05)), cover: x * .9}; }; }, {frag: PETAL}); }
  s.particles(70, 31, (r, i) => { const a = r() * TAU, d = 70 + r() * 150, L = .09 + r() * .10, end = FIRE - r() ** 2 * .10, z = 3 + r() ** 2 * 8; return t => { const x = (t - end + L) / L; if (x < 0 || x > 1) return null; const p = seat(0, t), k = draw(t), cx = mix(p[0], muzzle[0], k), cy = mix(p[1] - 56, muzzle[1], k), D = d * (1 - x ** 2.2), w = a + x * x * 1.1; return {x: cx + cos(w) * D, y: cy + sin(w) * D * .8, size: z, stretch: 2.4, color: i % 3 ? 帆色.mid : 帆色.core, gain: 2.2 * min(1, x * 4)}; }; });
  const D0 = hypot(hit0[0] - muzzle[0], hit0[1] - muzzle[1]), dir = atan2(hit0[1] - muzzle[1], hit0[0] - muzzle[0]), PAD = 160, LEN = D0 + 340, along = d => [muzzle[0] + cos(dir) * d, muzzle[1] + sin(dir) * d];
  const shot = s.quad({size: 10, frag: SHOT, u: {len: LEN, pad: PAD, hy: 130, hd: 0, tl: 0, q: -1, live: 1, k: 1, D: 帆色.deep, M: 帆色.mid, C: 帆色.core}});
  s.tick(t => { const q = t - FIRE; shot.on = q >= 0 && q < .44; if (!shot.on) return; const mid = along(LEN / 2 - PAD); shot.set(mid[0], mid[1], LEN, 260, dir); shot.u.q = q; shot.u.hd = D0 * min(1, (q + .012) / (LAND - FIRE)) ** 1.25; shot.u.tl = -40 + (D0 + 40) * smooth(seg(q, .12, .42)) ** .9; shot.u.live = q < LAND - FIRE ? 1 : max(0, 1 - (q - LAND + FIRE) * 30); shot.u.k = 1.1 * (1 - .6 * seg(q, .20, .44)); });
  光.flash(s, {at: muzzle, T: FIRE, size: 340, life: .06, pal: 白, seed: 32});
  s.particles(26, 36, (r, i) => { const a = dir + PI + (r() + r() - 1) * 1.9, L = .09 + r() * .11, l = 50 + r() ** 1.6 * 120, w = 24 + r() * 30, dt = r() * .02; return t => { const q = t - FIRE - dt, x = q / L; if (x <= 0 || x > 1) return null; const e = blast(q, 13), g = l * (.35 + .65 * e), d = 2 + 30 * blast(q, 7); return {x: muzzle[0] + cos(a) * (d + g * .5), y: muzzle[1] + sin(a) * (d + g * .5) - 40 * x * x, size: g, wide: w * (1 - x * .4), spin: a, color: 帆色.mid, gain: 1.15 * (1 - x * .5), cover: x * 1.1}; }; }, {frag: PETAL});
  s.particles(54, 34, (r, i) => { const d = r() ** .8 * D0, T = FIRE + (d / D0) ** .8 * (LAND - FIRE), sd = r() < .5 ? -1 : 1, L = .16 + r() * .24, z = 14 + r() ** 2 * 30, v = 40 + r() * 120, [x, y] = along(d); return t => { const q = t - T, x_ = q / L; if (x_ <= 0 || x_ > 1) return null; const e = blast(q, 8), b = dir + PI + sd * (.55 + .5 * x_); return {x: x + cos(b) * v * e - sin(dir) * sd * 9, y: y + sin(b) * v * e + cos(dir) * sd * 9 - 40 * x_ * x_, size: z * 1.7 * (1 - x_ * .4), wide: z * .62 * (1 - x_ * .5), spin: b, color: 帆色.mid, gain: 1.2 * (1 - x_ * .5), cover: x_}; }; }, {frag: PETAL});
  const spray = (T, from, aim, open, n, v0, life, seed, {z0 = 4, z1 = 13, drop = 200, pal = 帆色, k = 2.2, layer = 'front'} = {}) => s.particles(n, seed, (r, i) => { const a = aim + (r() + r() - 1) * open, v = v0 * (.20 + r() ** 1.5), z = z0 + r() ** 2 * z1, l = life * (.4 + .65 * r()), o = from(r(), r(), i), c = i % 4 ? pal.mid : pal.core;
    return t => { const q = t - T; if (q <= 0 || q > l) return null; const j = q / l, d = v * blast(q, 6); return {x: o[0] + cos(a) * d, y: o[1] + sin(a) * d + drop * q * q, size: z * (1.6 - j), wide: z * (1 - .6 * j), stretch: 2.0, color: j < .25 ? pal.core : c, gain: k * (1 - j) ** 1.2}; }; }, {layer});
  const main = SAIL[2], onSail = (a, b, t) => proj(...main.shape(a, b, t), t), touchAt = t => onSail(HA[0] - .02, HA[1], clamp(t, HIT, PUSH)), touch = onSail(HA[0], HA[1], HIT + .045);
  光.flash(s, {at: touchAt, T: HIT, size: 560, life: .05, pal: 白, seed: 40});
  光.glow(s, {cell: [U + .5, V], T: HIT, r: 5.2, life: .75, k: .80, pal: 白, pal2: 帆色, seed: 42});
  [[.42, .62, .56, .20, .44, 5], [HIT, 1.35, .46, .32, .56, 11], [PUSH, .82, .60, .22, .70, 4.6], [HIT2 + .02, .78, .50, .16, .74, 4.2]].forEach(([T, k, L, R0, Rv, Rk], i) => { const m = s.decal({cell: [U, V], size: 11, frag: `vec4 fx(vec2 p){float r=length(p);if(r>1.)return vec4(0.);vec2 d=p/max(r,1e-3);float n=noise(d*2.4+sd)*.6+noise(d*6.5+sd)*.4,x=r*(1.+.22*(n-.5))-R;
      float fr=exp(-pow(x/(.018+.040*R),2.)),b=smoothstep(.02,-.04,x),in_=b*exp(x*4.2);vec2 w=p*8.+vec2(noise(p*4.6+t*1.4),noise(p*4.6-t*1.4+7.))*1.5;float ca=pow(ridge(w),6.5),wv=pow(.5+.5*sin(x*70.+n*5.),3.)*exp(x*8.)*b;
      float v=(fr*(.35+1.0*n)*ln+in_*(ca*1.9+.16)+wv*.30*ln)*mix(.45,1.2,smoothstep(-.7,.9,d.x))*smoothstep(1.,.78,r)*k;vec3 c=mix(D*1.6,M,smoothstep(0.,.45,v));c=mix(c,C,smoothstep(.6,1.6,v));return vec4(c*v*1.35,min(v*.3,.4));}`, u: {R: 0, k: 0, ln: 1, sd: i * 5.1 + 2, D: 帆色.deep, M: 帆色.mid, C: 帆色.core}});
    s.tick(t => { const q = t - T, a = q / L; m.on = q >= 0 && a < 1; if (!m.on) return; m.u.R = R0 + Rv * blast(q, Rk); m.u.ln = exp(-q * 6.5); m.u.k = k * (1 - a) ** 1.4; }); });
  s.particles(46, 44, (r, i) => { const up = i % 5 < 3 ? -1 : 1, a = up * (1.35 + (r() - .5) * .9), v = 150 + r() ** 2 * 620, L = .16 + r() * .30, z = 3 + r() ** 2 * 8, dt = r() * .05; return t => { const q = t - HIT - dt, x = q / L; if (x <= 0 || x > 1) return null; const p = touchAt(HIT + dt), e = blast(q, 7) / 7; return {x: p[0] + cos(a) * v * e + 60 * q, y: p[1] + sin(a) * v * e + 620 * q * q, size: z * (1.4 - x), wide: z * (1 - .5 * x), stretch: 2.4, color: i % 3 ? 帆色.core : 帆色.mid, gain: 2.2 * (1 - x)}; }; });
  spray(PUSH, (a, b, i) => proj(...SAIL[i % 7 < 1 ? 0 : i % 7 < 3 ? 1 : 2].shape(.84 + .16 * a, .04 + .92 * b, PUSH), PUSH), .10, .34, 150, 1050, .60, 45, {z0: 2.5, z1: 8, k: 1.3});
  const WN = 40, WR = 10, wave = (T, f, seed, L) => { const n = (WN + 1) * (WR + 1), g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(n * 3), 3), uv = new Float32Array(n * 2), I = []; for (let j = 0; j <= WR; j++) for (let i = 0; i <= WN; i++) { const o = j * (WN + 1) + i; uv[o * 2] = i / WN; uv[o * 2 + 1] = j / WR; if (i < WN && j < WR) I.push(o, o + 1, o + WN + 1, o + 1, o + WN + 2, o + WN + 1); }
    P.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', P); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(I); const m = s.material(WAVE, {ag: 0, k: 0, sd: seed, D: 帆色.deep, M: 帆色.mid, C: 帆色.core}), mesh = s.put(g, m, 'front'), u = s.bind(m);
    s.tick(t => { const q = t - T, a = q / L; mesh.visible = q >= 0 && a < 1; if (!mesh.visible) return; const e = blast(q, 5.2), z = 1 + .42 * e, far = (34 + 400 * e) * f, tail = (46 + 300 * blast(q, 7)) * f, cx = root[0] + 40, cy = root[1] - 92; u.ag = a; u.k = f * min(1, .4 + q * 40) * (1 - a) ** 1.25;
      for (let i = 0; i <= WN; i++) { const x = i / WN, an = mix(-1.18, 1.02, x) , wb = 16 * sin(x * 11 + seed * 3 + q * 5) * sin(x * 5.3 + seed) * (.5 + e), bx = cx + cos(an) * (250 * z * .74 + wb) + 34, by = cy + sin(an) * 262 * z * .86, nx = cos(an * .55), ny = sin(an * .55) + .16; for (let j = 0; j <= WR; j++) { const y = j / WR; P.setXYZ(j * (WN + 1) + i, bx + nx * (far - tail * y) - 40, by + ny * (far - tail * y) * .72, 0); } } P.needsUpdate = true; }); };
  wave(PUSH - .004, 1, 1.3, .48); wave(PUSH + .058, .66, 4.1, .38); wave(HIT2 + .028, .84, 7.7, .42);
  const air = s.ribbon({max: 2600, frag: BREEZE, min: 1.6}), GUST = [[.90, 14, .42, 1, .8], [PUSH, 20, .34, 1.35, 1.2], [HIT2 + .03, 14, .34, 1.2, .9], [2.46 - WIND, 14, .55, 1, .80], [3.04 - WIND, 16, .55, 1.05, .85]].map(([T, n, L, far, k], g) => { const r = rng(700 + g); return Array.from({length: n}, () => ({T: T + r() * L * .5, L: L * (.7 + r() * .5), y: -20 - r() * 440, x: -330 - r() * 160, far: (820 + r() * 260) * far, w: 5 + r() ** 2 * 17, a: 14 + r() * 26, p: r() * 6, len: .22 + r() * .22, k: k * (.5 + r() * .6)})); }).flat();
  s.tick(t => { const list = []; for (const g of GUST) { const q = (t - g.T) / g.L; if (q <= 0 || q >= 1) continue; const h = easeOut(q) * (1 + g.len), P = []; for (let i = 0; i <= 14; i++) { const x = clamp(h - g.len * (1 - i / 14), 0, 1), X = g.x + g.far * x, w = sin(x * 5 + g.p) * g.a + 46 * exp(-(((X - 90) / 150) ** 2)); P.push([root[0] + X, root[1] + g.y + w + 60 * x]); } if (hypot(P[14][0] - P[0][0], P[14][1] - P[0][1]) < 8) continue; list.push({p: P, w: g.w, c: [g.p, 0, 0, g.k * sin(PI * min(1, q * 1.02))]}); } air.draw(list); });
  s.particles(170, 57, (r, i) => { const [T, L] = i % 5 < 1 ? [.98, .4] : BLOW[i % 2], S = SAIL[i % 7 < 1 ? 0 : i % 7 < 3 ? 1 : 2], a = .15 + .85 * r() ** .6, b = .06 + .90 * r(), t0 = T + (a + b * .34) / 1.9 * L + r() * .05, life = .45 + r() * .65, v = 130 + r() ** 2 * 420, z = 2.5 + r() ** 3 * 9, f = r() * 6, up_ = -20 - r() * 70;
    return t => { const q = t - t0, x = q / life; if (x <= 0 || x > 1 || t0 < S.To + .1) return null; const p = proj(...S.shape(a, b, t0), t0), e = blast(q, 2.6) / 2.6; return {x: p[0] + v * e, y: p[1] + up_ * q + sin(q * 7 + f) * 9 * x + 60 * q * q, size: z * (1 - x * .6), stretch: 1.6, color: i % 3 ? 帆色.mid : 帆色.core, gain: 2.3 * min(1, x * 9) * (1 - x) * (.75 + .25 * sin(t * 33 + f * 9))}; }; });
  水.splash(s, {cell: [U - 1.25, V - .35], T: .0, size: 1.1, power: .80, wet: .4, pal: 帆色, seed: 52}); 水.splash(s, {cell: [U + .95, V - .55], T: .04, size: 1.2, power: .88, wet: .4, pal: 帆色, seed: 53});
  水.splash(s, {cell: [U - 1.95, V - .75], T: .36, size: 1.0, power: .95, wet: .3, pal: 帆色, seed: 55}); 水.splash(s, {cell: [U + 1.75, V - .95], T: .42, size: 1.1, power: 1.0, wet: .3, pal: 帆色, seed: 56});      // 帆柱が立ち切った時、船の両脇で高く跳ねる(Aの札は空ける)
  水.mist(s, {cell: [U - .2, V - .3], T: .16, hold: .7, size: 1.6, pal: 帆色, seed: 54});
  s.particles(260, 55, (r, i) => { const y = [[-560, 330], [-170, 500], [300, 640]][i % 3], X = (r() * 2 - 1) * y[1] * K, t0 = .14 + r() * .46, L = .26 + r() * .30, z = 2.5 + r() ** 2 * 6, vx = (r() - .5) * 60; return t => { const q = t - t0, x = q / L; if (x <= 0 || x > 1) return null; const p = proj(X, up(y[0]), 0, t0); if (p[1] > root[1] - 20) return null; const Y = p[1] + 70 * q + 760 * q * q; if (Y > root[1] + 24) return null; return {x: p[0] + vx * q, y: Y, size: z * 1.5, wide: z * .8, stretch: 1.5, color: i % 3 ? 帆色.mid : 帆色.core, gain: 1.9 * min(1, x * 8) * (1 - x * .7)}; }; }, {layer: 'floor'});
  const N1 = U + 3.45, N2 = U + 3.40, BACK = U + 4.75, run = t => smooth(seg(t, .94, 1.20)) ** 1.1;
  const cu = t => t < HIT ? mix(11.5, N1, run(t)) : t < 1.88 ? mix(N1, BACK, blast(t - PUSH, 13)) : t < HIT2 + .03 ? mix(BACK, N2, smooth(seg(t, 1.88, 2.05))) : mix(N2, U + 6.0, blast(t - HIT2 - .03, 6));
  if (!lone) gleam(s, {at: t => { const [x, y] = facing(-34, -26); return [C.at[0] + x, C.at[1] + y]; }, t0: 0, t1: .2});
  if (!lone) dash(s, {at: t => { const p = stand(...on(cu(t) - U)); return [p.x, p.y - 20]; }, t0: .94, t1: 1.20}); if (!lone) dash(s, {at: t => { const p = stand(...on(cu(t) - U)); return [p.x, p.y - 20]; }, t0: 1.89, t1: 2.05, n: 34, seed: 3});
  const edge = {get at() { const [x, y] = facing(-97 * C.k, -32); return [C.at[0] + x, C.at[1] + y]; }, foot: [0, 0]};
  if (!lone) slash(s, {by: C, to: edge, t0: 1.10, HIT, size: .66, shards: 0}); if (!lone) slash(s, {by: C, to: edge, t0: 1.92, HIT: HIT2, size: .66, shards: 0, seed: 2});
  for (const [T, at, n, sd] of [[HIT, touchAt, 60, 48], [HIT2, () => onSail(HB[0], HB[1], HIT2 + .02), 40, 49]]) s.particles(n, sd, r => { const a = (r() - .5) * 2.5 - .25, v = 160 + r() ** 1.6 * 720, L = .16 + r() * .32, z = 2.5 + r() ** 2 * 7, dt = r() * .045; return t => { const q = t - T - dt, x = q / L; if (x <= 0 || x > 1) return null; const p = at(T + dt), e = blast(q, 7) / 7; return {x: p[0] + 10 + cos(a) * v * e, y: p[1] + sin(a) * v * e + 560 * q * q, size: z * (1.4 - x), wide: z * (1 - .5 * x), stretch: 2.6, color: [.90, .94, 1], gain: 2 * (1 - x)}; }; });
  const m = mark(s, {actor: C, on: [[LAND + .13, 2, () => [C.at[0] - 10, C.at[1]]]], arc: 26, fly: .13, seed: 19}), cAt = () => C.at;
  光.flash(s, {at: hit0, T: LAND, size: 330, life: .05, pal: 白, seed: 60}); 光.glow(s, {cell: on(4.75), T: LAND, r: 3.4, life: .9, k: .9, pal: 白, pal2: 帆色, seed: 62});
  [[-6, 250, 0, 1, .50], [-62, 190, .02, 1, .44], [54, 205, .03, 1, .46], [-30, 150, .012, 1, .40], [92, 130, .045, 1, .38], [-96, 120, .05, 1, .36], [-58, 100, .03, 0, .34], [62, 108, .04, 0, .34]].forEach(([dx, h, dt, back, L], i) => { const f = s.quad({size: 10, layer: back ? 'floor' : 'front', frag: FLAME, u: {sd: i * 2.3 + 11, k: 0, grow: 1, lean: 0, D: 帆色.deep, M: 帆色.mid, C: 帆色.core}});
    s.tick(t => { const q = t - LAND - dt, x = q / L; f.on = q > 0 && x < 1; if (!f.on) return; const z = h * (.45 + .75 * blast(q, 14)) * (1 - .35 * x * x), k = C.k; f.u.k = 1.5 * (1 - x) ** .8; f.u.lean = .5 - dx * .004; f.u.grow = 1; f.set(C.foot[0] + (dx + 30 * x) * k, C.foot[1] + 6 - z * .56 + (back ? -14 : 12) - 26 * x, z * .82, z * 1.6 * .95, dx * .0016 + .12); }); });
  s.particles(22, 63, (r, i) => { const a = i / 22 * TAU + (r() - .5) * .4, L = .22 + r() * .20, l = 70 + r() ** 1.5 * 120, w = 26 + r() * 26, dt = r() * .03; return t => { const q = t - LAND - dt, x = q / L; if (x <= 0 || x > 1) return null; const e = blast(q, 13), g = l * (.35 + .65 * e), d = 26 + 96 * blast(q, 6), [fx, fy] = ground(U + 4.75, V); return {x: fx + cos(a) * (d + g * .5), y: fy + sin(a) * (d + g * .5) * .55, size: g, wide: w * (1 - x * .4), spin: atan2(sin(a) * .55, cos(a)), color: [.13, .50, 1], gain: .95 * (1 - x * .5), cover: .10 + x * 1.1}; }; }, {frag: PETAL, layer: 'floor'});
  s.particles(80, 64, (r, i) => { const a = -PI / 2 + .35 + (r() + r() - 1) * 1.7, v = 150 + r() ** 1.7 * 560, L = .30 + r() * .55, z = 3 + r() ** 2 * 7, dt = r() * .03, f = r() * 6; return t => { const q = t - LAND - dt, x = q / L; if (x <= 0 || x > 1) return null; const e = blast(q, 4.6) / 4.6; return {x: hit0[0] + cos(a) * (18 + v * e), y: hit0[1] + 10 + sin(a) * (18 + v * e) + 430 * q * q, size: z * (1.3 - x * .7), wide: z * (1 - .5 * x), stretch: 1.7, color: x < .3 || i % 4 < 1 ? 帆色.core : 帆色.mid, gain: 2.3 * (1 - x) * (.8 + .2 * sin(t * 40 + f * 7))}; }; }); 雷.burstArcs(s, {t0: LAND + .10, at: C, n: 9, reach: 190, size: .8, flat: true, seed: 65});
  return t => {
    const q = t - HIT, p = t - PUSH, q2 = t - HIT2, l = t - LAND;
    if (!lone) s.dim(.50 * smooth(seg(t, 1.16, 1.32)) * (1 - seg(q, 0, .03)) + (q >= 0 ? .04 * exp(-q * 3) : 0), [foot[0] + 40, foot[1] - 90], 640);
    if (q >= 0) s.shake(13 * exp(-q * 9) * cos(q * 70) + (p >= 0 ? 15 * exp(-p * 7.5) * cos(p * 47) : 0) + (l >= 0 ? 7 * exp(-l * 9) * cos(l * 52) : 0) + (q2 >= 0 ? 11 * exp(-q2 * 8) * cos(q2 * 50) : 0), 9 * exp(-q * 9) * sin(q * 62) + (p >= 0 ? 8 * exp(-p * 7) * sin(p * 41) : 0));
    { const w = smooth(seg(t, .3, .9)); A.tint = [1 - .20 * w, 1 - .24 * w, 1 - .22 * w]; }
    A.px(-5 * smooth(seg(t, HIT, HIT + .04)) * (1 - smooth(seg(t, PUSH, PUSH + .2))), 5 * smooth(seg(t, 1.1, 1.3)) * (1 - smooth(seg(t, 1.6, 2.0))));
    const f = q < 0 ? null : knock(t, PUSH, {far: 40, up: 34, spin: .3}), a = attack(t, {t0: 1.12, HIT}), b = attack(t, {t0: 1.92, HIT: HIT2}), n2 = knock(t, HIT2 + .03, {far: 60, up: 96, spin: .8}), k = m.kick(t);
    C.cell(...on(cu(t) - U)); const sv = shiver(t, 2.62, 3.7, 2.4); C.px(sv[0] + (t < 1.7 ? a[0] : b[0]) + (f && t < 1.9 ? f[0] : 0) + n2[0] + k[0], hop(t, .96, 1.20) + (t < 1.7 ? a[1] : b[1]) + (f && t < 1.9 ? f[1] : 0) + n2[1] + k[1]); C.turn(1, (t < 1.7 ? a[2] : b[2]) + (f && t < 1.9 ? f[2] : 0) + n2[2]);
  };
}

return { info, build };
};
