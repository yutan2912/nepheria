// 試す/enshutsu/utsusu.mjs が、VFX支部の「リクリース」から作った。ここは直さない
export default (yobu) => {
const {THREE, W, H, NOISE, seg, mix, clamp, smooth, easeIn, easeOut, blast, rng, ground, cellPx, REAL, BOARD, poolAt, onBoard, foe} = yobu("舞台");
const {PAL} = yobu("色");
const 水 = yobu("部品_水");
const 光 = yobu("部品_光");
const {sigil} = yobu("部品_陣");
const {sin, cos, exp, log, max, min, abs, hypot, atan2, floor, sqrt, PI} = Math, TAU = PI * 2;
const KICK = .72, HIT = .90;
const info = {sec: 2.7, stops: [], HIT};
const SHADE = `
  vec3 ramp(float v){vec3 c=mix(deep*.80+mid*.04,mix(deep,mid,.42),smoothstep(0.,.30,v));c=mix(c,mid*vec3(.80,.96,1.04),smoothstep(.26,.58,v));return mix(c,core,smoothstep(.58,.98,v))+core*max(v-.98,0.)*1.1;}
  float TH(vec2 u,float l){return textureLod(map,u,l).r;}
  vec2 slope(vec2 u,float l,float e){vec2 d=e/vec2(1920.,1080.);return vec2(TH(u+vec2(d.x,0.),l)-TH(u-vec2(d.x,0.),l),TH(u+vec2(0.,d.y),l)-TH(u-vec2(0.,d.y),l))/(2.*e);}
  vec4 fx(vec2 _){
    vec2 uv=gl_FragCoord.xy/vec2(1920.,1080.);vec4 f=texture(map,uv),m=textureLod(map,uv,3.);if(m.r+m.b<.004)return vec4(0.);
    float h=f.r,aw=clamp(fwidth(h)*.9,.03,.22),th=.20,cv=smoothstep(th-aw,th+aw,h);
    vec2 g=slope(uv,0.,1.)/(h+.40),G=slope(uv,3.,7.)/(m.r+.35);
    vec3 N=normalize(vec3(-g*5.-G*6.,1.)),B=normalize(vec3(-G*30.,1.)),L=normalize(vec3(-.42,.74,.52)),HV=normalize(L+vec3(0.,0.,1.));
    float fo=clamp(f.g/max(h,.05),0.,1.4),sh=clamp(f.a/max(h,.05),0.,1.8),dep=1.-exp(-h*.55);
    float dif=dot(B,L)*.5+.5,dn=dot(N,L)*.5+.5,sp=pow(max(dot(N,HV),0.),38.),tr=pow(max(dot(N.xy,vec2(.55,-.83)),0.),1.6),up=pow(1.-N.z,2.)*smoothstep(-.1,.8,N.y);
    float v=(.04+.46*dif*dif+.26*up+.20*tr-.16*dep)*mix(.42,1.12,clamp(sh,0.,1.))+.95*sp*sp+max(sh-1.,0.)*.42;
    vec3 c=ramp(v);float lb=textureLod(map,uv,3.).b,fk=smoothstep(.38,.92,fo+(dn-.5)*.35);
    c=mix(c,mix(mix(deep,mid,.72),mix(core,vec3(1.),.45),smoothstep(.22,.80,dn))*.97,fk*.90);
    c+=mix(mid,core,clamp(lb*.8,0.,.8))*lb*(.55+.8*fk);
    float al=mix(.34,.96,smoothstep(.18,1.3,h));al=max(al,fk*.92);al=max(al,clamp(sp,0.,1.));
    return vec4(c*tone*al*cv,al*cv);
  }`;
const SUBS = 8, SHUT = 1 / 100;
const VERT = NOISE + REAL + `
  vec3 gp(vec2 g,float z){vec4 b=boardOf(g);return vec3(b.x,b.y-z*b.z,b.z);}
`;
function waterFace(s, pal) {
  const lag = {value: 0}, time = {value: 0}, one = (layer, tone) => {
    const scene = new THREE.Scene(), rt = new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter});
    const face = s.quad({at: [W / 2, H / 2], size: [W, H], layer, u: {map: rt.texture, core: pal.core, mid: pal.mid, deep: pal.deep, tone}, frag: SHADE});
    if (layer === 'floor') face.mesh.renderOrder += 9000;
    return {scene, rt, face};
  };
  const o = {back: one('floor', 1), front: one('front', 1), lag, time}, J = [[-7, -1], [-5, 5], [-3, -5], [-1, 1], [1, 7], [3, -3], [5, 3], [7, -7]].map(p => p.map(v => v / 16));
  s.before((t, R) => {
    time.value = t;
    for (const q of [o.back, o.front]) {
      const on = q.scene.children.some(c => c.visible); q.face.on = on; if (!on) continue; R.setRenderTarget(q.rt); R.clear();
      for (let i = 0; i < SUBS; i++) { lag.value = SHUT * i / SUBS; q.scene.position.set(J[i][0], J[i][1], 0); q.scene.updateMatrixWorld(); q.rt.texture.generateMipmaps = i === SUBS - 1; R.render(q.scene, s.camera); }
    }
    lag.value = 0;
  });
  return o;
}
const PUT = `\n#define PUT(T,F,B,S) (vec4(T,(T)*(F),B,(T)*(S))/${SUBS}.)\n`;
const SKIN = `
  vec2 vor(vec2 p){vec2 b=floor(p);float a=9.,c=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 e=b+vec2(i,j);float d=length(e+.14+.72*vec2(hash(e+3.1),hash(e+17.7))-p);if(d<a){c=a;a=d;}else c=min(c,d);}return vec2(a,c-a);}
  float skin(vec2 g,float age){
    float n0=noise(g*vec2(.55,.7)),n1=noise(g*vec2(1.1,1.4)+7.),n2=noise(g*vec2(2.7,3.1)+3.);
    vec2 q=g+vec2(n1-.5,(n2-.5)*.8)*.95,A=vor(q),B=vor(q*vec2(1.9,2.2)+31.);
    float wd=.14+.42*n2*n0*1.6,big=1.-smoothstep(0.,wd,A.y),sml=1.-smoothstep(0.,.26,B.y),bd=noise(vec2(g.x*3.6+n1*4.,q.y*2.7))*.6+noise(vec2(g.x*8.,q.y*5.3))*.4;
    float film=mix(.62,-.70,smoothstep(0.,.8,age*.95-.13+(n0-.5)*.8+(n2-.5)*.3));
    return max(film,0.)*(.45+.8*n2)+min(film,0.)+big*mix(.55,1.05,age)*smoothstep(age*1.40-.72,age*1.40-.36,bd)+sml*mix(.20,.42,age)*smoothstep(age*1.7-.72,age*1.7-.36,bd);
  }`;
const CURT_V = VERT + `
  in vec2 aS;in vec4 aP,aQ,aF,aG;out vec4 vA,vB;uniform float t,lag,sd,hs,ls,wv,fs;uniform vec2 ed,sh;
  void main(){
    float T=t-lag,q=T-aQ.x,x0=max(q,0.)/aQ.w,x=x0>1.?1.+(x0-1.)*fs:x0,E=(1.-exp(-1.2*x))/1.2,b=aS.y,h=max(T-${HIT.toFixed(3)},0.);
    float n=noise(vec2(aS.x*.62+sd,sd*3.)),n2=noise(vec2(aS.x*2.3+sd*5.,7.+sd)),f=mix(.08,1.,b),cu=b*b*b;
    float hh=aQ.y*hs*mix(.55+.70*n+.30*n2,.80+.26*n+.12*n2,wv),zb=hh*(2.486*f*E-1.071*(x-E)),zw=hh*(2.486*E-1.071*(x-E))*pow(b,1.25);
    float root=aF.z+aG.x*(1.-exp(-max(q,0.)*aG.y));
    float lat=root+aQ.z*ls*mix(1.20*E*f+.30*cu*smoothstep(.35,1.7,x),b*(.30+.95*E)+.46*cu*smoothstep(.45,1.8,x),wv),z=mix(zb,zw,wv);
    z-=hh*mix(.26,.30,wv)*cu*smoothstep(.55,1.9,x);
    float sw=mix(-1.05*smoothstep(0.,.07,q),1.6*(1.-exp(-h*8.)),smoothstep(0.,.07,h));
    vec2 g=aP.xy+aP.zw*lat+aF.xy*E*(.35+.65*f)+ed*(sw*aF.w*pow(b,1.4)+sh.x*(1.-exp(-h*sh.y))*aG.z);
    vA=vec4(aS.x,b,q,hh);vB=vec4(z/max(hh,1.),x,aG.w,h);
    vec3 p=gp(g,max(z,0.));gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p.xy,0.,1.);
  }`;
const CURT_F = PUT + `
  vec4 fx(){
    float s=vA.x,b=vA.y,q=vA.z,x=vB.y;if(q<=0.||x>3.4)discard;
    float od=smoothstep(.7,2.1,x),yb=b*vA.w/97.;vec2 u=mix(vec2(yb*1.15-q*2.2,s),vec2(-s+.30*yb+q*5.,yb+.30*s),wv);u+=sd*vec2(3.1,1.7);
    u.y+=(noise(u*vec2(.5,.9)+3.)-.5)*.42;
    float n0=noise(u*mix(vec2(.8,1.5),vec2(.52,2.0),wv)),n1=noise(u*mix(vec2(1.5,3.6),vec2(1.15,4.6),wv)+5.),n2=noise(u*mix(vec2(2.6,8.5),vec2(2.3,10.5),wv)+11.),n3=noise(u*mix(vec2(5.,19.),vec2(4.6,24.),wv)+17.);
    float ev=1.25-2.35*smoothstep(mix(.10,.22,wv),1.02,b)-(.25+.75*b)*1.25*smoothstep(1.,2.7,x)-ag0;
    float F=ev+(1.25*(n0-.5)+.62*(n1-.5))*(1.+.9*od)+.26*(n2-.5)-.55*od*smoothstep(.40,.72,noise(u*vec2(1.5,3.1)+23.));if(F<=0.)discard;
    float en=mix(1.,smoothstep(.0,.13,b),wv)*smoothstep(-.05,.04,vB.x)*smoothstep(3.3,2.6,x)*smoothstep(0.,.02,q)*smoothstep(1.,.93,b)*vB.z;
    float T=min(F,1.15)*(.30+.62*n2+.42*n1+.34*(n3-.4))*thick*en;
    float tip=smoothstep(.75,.10,F),ln=smoothstep(.55,.72,n3*.60+n2*.40);
    float fo=foam+.85*ln*(.25+.75*smoothstep(.08,.55,b))+.55*tip*smoothstep(.42,.66,n3)*smoothstep(.2,.5,b)+.7*od*n3;
    float li=lit*(exp(-b*b*26.)*(.15+.85*n1*n1)*.8+.22*tip*n2)*smoothstep(.0,.5,F)*smoothstep(2.6,1.,x)*smoothstep(.02,.45,x)*vB.z;
    return PUT(T,fo,li,mix(mix(.66,.34,smoothstep(0.,.35,b)),1.10,smoothstep(.35,.80,b)*(.45+.75*n2))*shd);
  }`;
function curtain(s, scene, st, {m = 14, layers, face, seed = 1, wave = 0, ed = [0, 0], sh = [0, 1], fs = 1}) {
  const n = st.length - 1, V = (n + 1) * (m + 1), at = {aS: [2, a => 0], aP: [4], aQ: [4], aF: [4], aG: [4]}, buf = {}, ix = []; for (const k in at) buf[k] = new Float32Array(V * at[k][0]);
  st.forEach((a, i) => { for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; buf.aS.set([a.s, j / m], k * 2); buf.aP.set([...a.p, ...a.n], k * 4); buf.aQ.set([a.th, a.H, a.sp, a.tau], k * 4); buf.aF.set([...(a.f ?? [0, 0]), a.o ?? 0, a.w ?? 0], k * 4); buf.aG.set([a.R ?? 0, a.kr ?? 5, a.g ?? 0, a.a ?? 1], k * 4); if (i < n && j < m) { const b = k + m + 1; ix.push(k, k + 1, b, k + 1, b + 1, b); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); for (const k in at) g.setAttribute(k, new THREE.BufferAttribute(buf[k], at[k][0])); g.setIndex(ix);
  const T0 = min(...st.map(a => a.th)), T1 = max(...st.map(a => a.th + a.tau * (1 + 2.4 / fs))), lit = {value: 0};
  for (const [i, L] of layers.entries()) {
    const u = {...BOARD, t: face.time, lag: face.lag, lit, ed: {value: new THREE.Vector2(...ed)}, sh: {value: new THREE.Vector2(...sh)}, wv: {value: wave}, fs: {value: fs}, sd: {value: seed + i * 3.7}, hs: {value: L.h ?? 1}, ls: {value: L.l ?? 1}, thick: {value: L.k ?? 1}, foam: {value: L.f ?? .1}, ag0: {value: L.a ?? 0}, shd: {value: L.s ?? 1}};
    const mat = new THREE.ShaderMaterial({...s.blend.ADD, glslVersion: THREE.GLSL3, uniforms: u, vertexShader: CURT_V, fragmentShader: `precision highp float;in vec4 vA,vB;out vec4 outColor;uniform float t,sd,thick,foam,ag0,shd,lit,wv;\n${NOISE}\n${CURT_F}\nvoid main(){outColor=fx();}`});
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; scene.add(mesh); s.tick(t => { mesh.visible = t > T0 && t < T1; });
  }
  return {lit};
}
const SHARK = `
  float body(vec2 p){float x=p.x,y=abs(p.y),w=.108*pow(clamp(x/.30,0.,1.),.62)*(1.-smoothstep(.30,.86,x))+.016*smoothstep(.2,.7,x)*step(x,.965);return min(w-y,x+.004);}
  float leaf(vec2 p,float y0,float y1,float a0,float a1,float ea,float b0,float eb){float k=(abs(p.y)-y0)/(y1-y0);if(k>1.)return -1.;k=max(k,0.);float l=mix(a0,a1,pow(k,ea)),r=mix(b0,a1,pow(k,eb));return min(p.x-l,r-p.x);}
  float shape(vec2 p){float d=body(p);
    d=max(d,min(leaf(p,.045,.285,.265,.545,1.12,.43,2.4),1.));                     // 胸びれ
    d=max(d,leaf(p,.01,.070,.635,.735,1.1,.69,2.));                                 // 腹びれ
    d=max(d,leaf(p,.0,.215,.875,1.045,.80,.945,1.7));return d;}                      // 三日月の尾
  vec4 fx(vec2 p){
    float m=0.,rim=0.,so=.008+.02*bl;for(int i=0;i<6;i++){float o=(float(i)-2.5)/2.5*bl;vec2 q=vec2(p.x+o,p.y);float d=shape(q);m+=smoothstep(-so,so*1.2,d);rim+=smoothstep(-.013,-.001,d)*smoothstep(.013,.001,d)+.35*smoothstep(-.05,.0,d)*smoothstep(.004,-.004,d);}m/=6.;rim/=6.;
    if(m+rim<.004)return vec4(0.);
    float ca=pow(1.-abs(noise(vC.xy*2.2+vec2(t*.9,0.)+noise(vC.xy*4.6+t)*.9)*2.-1.),6.),rid=exp(-abs(p.y)*70.)*smoothstep(.06,.2,p.x)*smoothstep(.95,.6,p.x),dp=shape(p),bk=smoothstep(.0,.085,dp);
    vec3 c=mix(vec3(.004,.045,.105),vec3(.0,.012,.042),bk)+mid*vec3(.55,.8,1.)*(ca*.22*bk+rid*.16)+mid*.16*lit;
    vec3 r=mix(mid,core,.30)*rim*(.75+1.1*lit);
    return vec4(c*m*k+r*k,(m*.94)*k);
  }`;
const FIN = `
  vec4 fx(vec2 p){
    float c=p.x,h=p.y,e=min(c,1.-c),aa=fwidth(c)*1.2;float a=smoothstep(0.,aa,c)*smoothstep(1.,1.-aa,c)*smoothstep(1.,.985,h);
    float tr=noise(vec2(h*9.-t*9.,sd*3.))*.6+noise(vec2(h*23.-t*17.,sd))*.4;a*=smoothstep(1.02-.30*tr*(1.-h*.6),.93-.34*tr*(1.-h*.6),c);if(a<=.003)return vec4(0.);
    float q=c*6.+.25*sin(h*3.),i=floor(q),fr=fract(q),fa=hash(vec2(i,3.))*.5+.5*hash(vec2(i,floor(h*4.+i*.37))),ln=smoothstep(.10,.0,abs(fr-.02)*(1.-.5*h));
    float fl=noise(vec2(c*13.+sd,h*2.6+t*3.2))*.6+noise(vec2(c*29.,h*5.+t*6.))*.4;
    float v=.12+.34*fa*(1.-c)+.42*smoothstep(.62,.1,c)*(.4+.6*h)+.30*smoothstep(.60,.80,fl)*(1.-.4*h);
    vec3 col=mix(deep*.55,mid*.92,smoothstep(.08,.70,v));col=mix(col,core,smoothstep(.62,.98,v));col+=mix(mid,core,.5)*ln*.42;
    float g=smoothstep(.155,.125,c)*smoothstep(.0,.02,c);vec3 go=mix(gd,gm,smoothstep(.15,.06,c)*.9+.1*fa);go=mix(go,gc,smoothstep(.045,.02,abs(c-.045)));col=mix(col,go,g*smoothstep(.06,.22,h));
    col+=core*smoothstep(.93,1.,c)*.5+core*smoothstep(.16,.0,h)*.9;
    a*=smoothstep(.0,.10,h+.25*(noise(vec2(c*7.+sd,t*8.))-.3));
    return vec4(col*a*k,a*min(k,1.)*.97);
  }`;
const SEA = `
  vec2 dr(float a){return vec2(cos(a),sin(a));}
  float cell2(vec2 p,float ph){vec2 b=floor(p);float a=9.,c=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 e=b+vec2(i,j);float d=length(e+.5+.38*sin(t*1.7+ph+6.283*vec2(hash(e+3.1),hash(e+17.7)))-p);if(d<a){c=a;a=d;}else c=min(c,d);}return c-a;}
  vec4 fx(vec2 p){
    float r=length(p)*R0,a=atan(p.y,p.x);if(r>R0)discard;vec2 d=dr(a);
    float rim=ext+(noise(d*2.3+4.)-.5)*.34+(noise(d*6.+t*.6)-.5)*.14,b=rim-r;if(b<=0.)return vec4(0.);
    float th=a-1.25*log(r+.22)-turn;vec2 w=dr(th)*r,u=w+(vec2(noise(w*1.9+3.),noise(w*1.9+9.))-.5)*.6;
    float n1=cell2(u*1.5,0.),n2=cell2(u*2.9+4.,2.),net=exp(-n1*9.)*.6+exp(-n2*11.)*.30,big=noise(w*1.3+7.);
    float l=log(r+.2),ln=noise(vec2(l*4.+3.,0.)+dr(th)*2.6)*.55+noise(vec2(l*9.,4.)+dr(th)*7.5)*.45,sk=smoothstep(.47,.78,ln);
    float in_=smoothstep(0.,.26,b),li=exp(-r*r*hz);
    float sh=smoothstep(.10,.85,b),ray=noise(d*4.+vec2(t*.3,0.))*.6+noise(d*11.-vec2(0.,t*.4))*.4;
    vec3 c=mix(deep*.45,mix(deep*1.15,mid*vec3(.50,.50,.56),li*(.35+.85*big)),sh)+mid*vec3(.6,.9,1.)*exp(-r*r*.9)*(.06+.42*ray*ray);
    c+=mix(mid,core,.35)*net*net*(.75+1.0*li)*sh*(1.-.55*spd)+mix(mid,core,.45)*sk*spd*(.25+.70*li)*sh;
    float fo=smoothstep(.12,.02,abs(b-.05))*(.30+.7*noise(d*21.+t));c+=mix(mid,core,.7)*fo*.6;
    return vec4(c*in_*k,in_*min(1.,k*1.3));
  }`;
const WAKE = `
  vec4 fx(vec2 p){
    float s=p.x,y=p.y,q=vC.x,w=vC.y,cl=vC.z;if(q<0.||vC.w<=0.||w<=.001)return vec4(0.);float ay=abs(y),sg=sign(y);
    float w1=noise(vec2(s*1.5+sg*7.,3.))-.5,w2=noise(vec2(s*4.6+sg*3.,9.))-.5,w3=noise(vec2(s*12.+sg,1.))-.5;
    float ed=w+(w1*.30+w2*.16+w3*.06)*smoothstep(.0,.8,w),b=ed-ay,op=smoothstep(0.,.05,q)*vC.w,yn=y/max(ed,.05);if(b<-.7)return vec4(0.);
    float f1=noise(vec2(s*.8+t*3.,yn*6.+3.))*.6+noise(vec2(s*2.1+t*6.,yn*17.))*.4,f2=noise(vec2(s*1.7+t*4.,yn*31.))*.6+noise(vec2(s*5.+t*8.,yn*53.))*.4,in_=smoothstep(-.02,.12,b),mid_=exp(-yn*yn*3.2),fr=exp(-q*3.2);
    vec3 c=mix(deep*.30,deep*1.15,smoothstep(.25,.75,f1));c+=mid*(smoothstep(.55,.85,f1)*(.18+.75*fr)*(.35+.65*mid_)+mid_*.30*fr)+mix(mid,core,.6)*smoothstep(.66,.84,f2)*(.12+.75*fr);
    float wq=(noise(p*1.3+5.)-.5)*2.6+(noise(p*3.7+vec2(t*.6,1.))-.5)*.9,cp=s*1.9+ay*1.5-t*2.4+wq,cr=pow(.5+.5*sin(cp*6.2832),9.),lc=cr*smoothstep(.46,.78,noise(vec2(s*2.1-t*1.4,y*5.2+3.)))*smoothstep(.12,.6,q)*smoothstep(1.0,.6,abs(yn));
    float jy=y+(noise(vec2(s*2.6-t*2.,3.))-.5)*(.05+.5*q)+(noise(vec2(s*8.-t*5.,9.))-.5)*(.02+.16*q),cut=exp(-jy*jy/((.0016+.012*q)*(.35+1.3*noise(vec2(s*3.7-t*7.,1.)))))*exp(-q*7.)*(.55+.75*noise(vec2(s*9.-t*12.,5.))),gl=exp(-ay*3.)*exp(-q*4.5);c+=core*cut*3.4+mid*gl*1.3*lk;
    vec2 fp=vec2(s*4.2+t*.3,y*5.6);fp+=(vec2(noise(fp*.55+3.),noise(fp*.55+17.))-.5)*2.2;float bub=(1.-smoothstep(.05,.62,vor(fp*1.25).x))*.62+(1.-smoothstep(.05,.6,vor(fp*2.9+4.).x))*.38;
    float n=noise(vec2(s*6.,y*8.))*.55+noise(vec2(s*15.-t*.8,y*19.))*.45,wd=.10+.12*smoothstep(0.,.3,q)+.05*w1+.08*cl,fo=smoothstep(.62,1.05,exp(-pow(abs(b-.02)/wd,2.))*(.85+.25*exp(-q*2.)+.12*cl)+bub*.62-.22+(n-.5)*.5);
    float ft=s*1.9+(ay-ed)*2.6-t*.35+w1*1.2,fe=pow(abs(sin(ft*3.1416)),14.)*smoothstep(-.02,.05,-b)*smoothstep(.62,.05,-b)*smoothstep(.10,.5,q)*(.3+.7*noise(vec2(s*3.,y*5.)))*(1.-cl);
    float fd=mix(.40,.88,fr);
    vec3 o=c*in_*fd+mix(mid,mix(core,vec3(1.),.4),clamp(fo*1.2,0.,1.))*(fo*.95)+mix(mid,core,.60)*lc*in_*.60+mix(mid,core,.5)*fe*.45;
    float a=in_*fd*mix(.70,.94,smoothstep(0.,.4,b))+fo*.75+lc*in_*.3+fe*.3;
    return vec4(o*op,clamp(a,0.,.95)*op);
  }`;
const BLOB = PUT + `vec4 fx(vec2 p){
  float x=p.x*.5+.5,n=noise(vec2(x*4.2+id*31.,id*7.)),n2=noise(vec2(x*10.+id*13.,id*3.+5.)),lump=smoothstep(.30,.74,n*.68+n2*.32+.22*(x-.5)),wob=(noise(vec2(x*2.4+id*11.,id*5.))-.5)*.9*(1.1-x);
  float w=smoothstep(0.,.16,x)*sqrt(max(1.-pow(max(x-.86,0.)/.14,2.),0.))*(.10+.80*lump),e=abs(p.y-wob)/max(w,.02);if(e>1.||w<.04)discard;
  float y=1.-e*e;float T=cover*y*sqrt(y)*(.35+.65*lump)*4.;return PUT(T,col.r,0.,col.g);}`;
const BEAD = `vec4 fx(vec2 p){float x=p.x*.5+.5,w=pow(x,1.2)*pow(max(1.-x,0.),.42)*2.3,e=abs(p.y)/max(w,.02);if(e>1.)discard;float b=1.-e*e,c=smoothstep(.6,.0,e)*smoothstep(.2,.9,x);vec3 q=col*b*(.4+.8*x)+vec3(1.)*c*.9;return vec4(q*gain,b*min(gain,1.)*.8);}`;
function build(s) {
  const {A, B, C, D} = s.actor; A.cell(3.5, 9.5); C.cell(11.5, 8.5); D.cell(15.9, 3.4); B.cell(1.7, 5.3);
  const A0 = A.cellAt, C0 = C.cellAt, FARC = hypot(C0[0] - A0[0], C0[1] - A0[1]), NEARC = max(.12, FARC - 1.2) / FARC,
    END = foe('C') === null ? C0 : FARC > 2.4 ? [C0[0] - 1.2, C0[1]] : [mix(A0[0], C0[0], NEARC), mix(A0[1], C0[1], NEARC)], L = hypot(END[0] - A0[0], END[1] - A0[1]), e = [(END[0] - A0[0]) / L, (END[1] - A0[1]) / L], nn = [-e[1], e[0]];
  const LA = .80;                                                    // 鼻先から、術者の乗る所までの長さ(マス)
  const RUN = HIT - KICK, V1 = min(41, .97 * (L + LA) / RUN), V0 = min(7, V1 * .5), K = log(V1 / V0) / KICK, S1 = (V1 - V0) / K, ACC = (L + LA - V1 * RUN) / (.5 * RUN * RUN);
  const swim = t => t < KICK ? V0 * (exp(K * t) - 1) / K : t < HIT ? S1 + V1 * (t - KICK) + .5 * ACC * (t - KICK) ** 2 : S1 + L + LA + 1.6 * blast(t - HIT, 16);
  /** 道の s を、鼻先が通る時刻 */
  const when = d => { let a = -.2, b = HIT + 2; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if ((m < 0 ? V0 * m : swim(m)) < d) a = m; else b = m; } return a; };
  const DS = .02, back = (() => {
    const n = Math.ceil((S1 + 6) / DS), P = [[...A0]]; let phi = atan2(e[1], e[0]), x = A0[0], y = A0[1]; const cen = [];
    for (let i = 1; i <= n; i++) { const z = i * DS, R = mix(.62, 1.72, smooth(seg(z, .5, 5.5))), kp = smooth(seg(z, 0, .9)) / R; phi -= kp * DS; x -= cos(phi) * DS; y -= sin(phi) * DS; P.push([x, y]); cen.push([x - sin(phi) * R, y + cos(phi) * R]); }
    return P.map(([a, b], i) => { if (!i) return [a, b]; const w = smooth(seg(i * DS, .9, 5.0)), c = cen[i - 1]; return [a + (A0[0] + .04 - c[0]) * w, b + (A0[1] + .12 - c[1]) * w]; });
  })();
  const at = d => { const z = S1 - d; if (z <= 0) return [A0[0] - e[0] * z, A0[1] - e[1] * z]; const i = min(back.length - 2, floor(z / DS)), f = clamp(z / DS - i); return [mix(back[i][0], back[i + 1][0], f), mix(back[i][1], back[i + 1][1], f)]; };
  const head = d => { const a = at(d - .03), b = at(d + .03), l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const up = (g, z) => { const [x, y] = ground(...g); return [x, y - z * cellPx(...g) / 97.4]; };
  const pond = poolAt(...A0);        // 本当の潮溜まりの一覧をもらった時は、術者の足元からつながる水だけを描く(水の上でなければ描かない)
  if (!pond) 水.pool(s, {cells: [[-1, 0], [0, 0], [1, 0], [0, -1], [1, -1], [-1, 1], [0, 1]].map(([i, j]) => [A0[0] + i, A0[1] + j, -2]), burst: 0, seed: 3}); else if (pond.length) onBoard(() => 水.pool(s, {cells: pond.map(([u, v]) => [u, v, -2]), burst: 0, seed: 3}));
  const sea = s.decal({cell: A0, size: 6.0, layer: 'floor', frag: SEA, u: {k: 0, ext: 2, turn: 0, spd: 0, R0: 3.0, hz: .36, core: PAL.海.core, mid: PAL.海.mid, deep: PAL.海.deep}});
  s.tick(t => { const g = .25 + .75 * smooth(seg(t, -.02, .22)), q = t - KICK; sea.on = g > 0 && q < .42; if (!sea.on) return; const v = seg(t, .05, KICK); sea.u.k = g * (.80 + .50 * v ** 2.4) * (q > 0 ? exp(-q * 9) : 1); sea.u.ext = 2.05 + .55 * g + (q > 0 ? .3 * blast(q, 12) : 0); sea.u.turn = .62 * min(swim(t), S1 + 3); sea.u.spd = v ** 1.5; });
  const sharkMesh = () => {
    const n = 100, m = 14, V = (n + 1) * (m + 1), g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(V * 3), 3), U = new THREE.BufferAttribute(new Float32Array(V * 2), 2), Q = new THREE.BufferAttribute(new Float32Array(V * 4), 4), ix = [], HW = .31;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; U.setXY(k, i / n * 1.12 - .06, (j / m * 2 - 1) * HW); if (i < n && j < m) { const b = k + m + 1; ix.push(k, k + 1, b, k + 1, b + 1, b); } }
    g.setAttribute('position', P); g.setAttribute('aUv', U); g.setAttribute('aC', Q); g.setIndex(ix);
    const mat = s.material(SHARK, {k: 0, bl: 0, lit: 0, mid: PAL.海.mid, core: PAL.海.core}, 'ribbon'), mesh = s.put(g, mat, 'floor');
    /** road 道, S 鼻先の長さ, len 体の長さ(マス), beat 尾の振り */
    return {mesh, u: s.bind(mat), set(road, S, len, beat) {
      const mid = [], dir = d => { const a = road(d - .03), b = road(d + .03), l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
      for (let i = -1; i <= n + 1; i++) { const x = i / n * 1.12 - .06, c = road(S - x * len), h = dir(S - x * len), w = .070 * len * max(0, x) ** 1.4 * sin(TAU * (x * .95 - beat)); mid.push([c[0] - h[1] * w, c[1] + h[0] * w]); }
      for (let i = 0; i <= n; i++) { const a = mid[i], c = mid[i + 1], b = mid[i + 2], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1; for (let j = 0; j <= m; j++) { const k2 = i * (m + 1) + j, y = (j / m * 2 - 1) * HW * len, gu = c[0] + dy / l * y, gv = c[1] - dx / l * y, p = ground(gu, gv); P.setXYZ(k2, p[0], p[1], 0); Q.setXYZW(k2, gu, gv, 0, 0); } }
      P.needsUpdate = Q.needsUpdate = true;
    }};
  };
  const shark = sharkMesh();
  s.tick(t => {
    const k = smooth(seg(t, -.06, .10)) * (1 - seg(t, HIT - .03, HIT + .05)); shark.mesh.visible = k > 0; if (!k) return;
    const S = swim(t), len = mix(3.9, 3.7, smooth(seg(t, KICK - .06, KICK + .06))), v = swim(t) - swim(t - 1 / 60);
    shark.u.k = k; shark.u.lit = smooth(seg(t, KICK - .04, KICK + .05)); shark.u.bl = min(.12, v / len * .26); shark.set(at, S, len, S / len * 1.5);
  });
  const hoop = (() => { let k = 0; return Object.create(s, {put: {value: (g, m, l) => k++ < 4 ? {visible: false} : s.put(g, m, l)}}); })();
  sigil(hoop, {cell: A0, size: 6.3, emblem: '鮫', T0: -.12, HIT: KICK, T1: 1.16, pal1: PAL.海, pal2: PAL.金, whirl: 24, dark: 0, curtain: .6, ripple: .3, gather: .8, power: .8, seed: 5});
  const finMesh = (layer, lift = 0) => {
    const n = 16, m = 22, V = (n + 1) * (m + 1), g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(V * 3), 3), U = new THREE.BufferAttribute(new Float32Array(V * 2), 2), Q = new THREE.BufferAttribute(new Float32Array(V * 4), 4), ix = [];
    for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const k = i * (n + 1) + j; U.setXY(k, j / n, i / m); if (i < m && j < n) { const b = k + n + 1; ix.push(k, k + 1, b, k + 1, b + 1, b); } }
    g.setAttribute('position', P); g.setAttribute('aUv', U); g.setAttribute('aC', Q); g.setIndex(ix);
    const mat = s.material(FIN, {k: 0, sd: 1, mid: PAL.海.mid, core: PAL.海.core, deep: PAL.海.deep, gc: PAL.金.core, gm: PAL.金.mid, gd: PAL.金.deep}, 'ribbon'), mesh = s.put(g, mat, layer), u = s.bind(mat); mesh.renderOrder += lift;
    /** road 道の関数, d 根の真ん中, z 高さ(px), sink 沈み 0〜1, lean 外への傾き(マス) */
    return {mesh, u, set(road, d, z, sink = 0, lean = 0) {
      const hc = z / 97, dir = (() => { const a = road(d - .05), b = road(d + .05), l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; })();
      for (let i = 0; i <= m; i++) { const h = i / m, lead = .56 - 1.04 * h ** 1.38, trail = mix(-.52, -.48, h) + .36 * sin(PI * h) * (1 - .2 * h); for (let j = 0; j <= n; j++) { const c = j / n, a = mix(lead, trail, c) * hc, q = road(d + a * .999), y = lean * h * h, zz = (h - sink) * z, p = up([q[0] + dir[1] * y, q[1] - dir[0] * y], max(0, zz)); P.setXYZ(i * (n + 1) + j, p[0], p[1], 0); } }
      P.needsUpdate = true;
    }};
  };
  const fins = [0, 1, 2, 3].map(i => finMesh('floor', 9600 - i)).reverse();
  s.tick(t => {
    fins.forEach((f, r) => {
      const i = fins.length - 1 - r, T = t - i * .006, k = smooth(seg(T, .06, .20)) * (1 - seg(t, HIT + .10, HIT + .24)), v = seg(t, .3, KICK); f.mesh.visible = k > 0 && (i === 0 || v > .2 && t < HIT + .02); if (!f.mesh.visible) return;
      const S = swim(min(T, HIT)), len = mix(3.9, 3.7, smooth(seg(T, KICK - .06, KICK + .06))), z = mix(92, 118, v) + 95 * smooth(seg(T, KICK - .03, KICK + .05));
      f.u.k = k * (i ? .42 - .10 * i : 1); f.u.sd = 1; f.set(at, S - mix(.40 * len, LA + 1.28, smooth(seg(T, KICK - .05, KICK + .05))), z, 1 - smooth(seg(T, .06, .26)) + smooth(seg(t, HIT + .04, HIT + .24)), T < KICK ? .10 : 0);
    });
  });
  const face = waterFace(s, PAL.海), LD = .42, E1 = S1 + L + LA - LD, pass = d => when(d + LD);
  const LAY = [{h: 1, l: 1, k: 1.15, f: .02}, {h: .80, l: .74, k: .9, f: .10, a: .10, s: 1.08}, {h: .52, l: 1.30, k: .85, f: .16, a: .20}];
  const spiral = side => { const st = []; for (let d = .3; d <= S1 - .1; d += .05) { const p = at(d), h = head(d), v = seg(d, 0, S1), out = side > 0 ? 1 : .5; st.push({s: d, p, n: [h[1] * side, -h[0] * side], th: pass(d), H: mix(24, 150, v ** 1.9) * out, sp: mix(.20, .54, v ** 1.4) * out, tau: mix(.13, .18, v), f: [h[0] * mix(.2, .6, v), h[1] * mix(.2, .6, v)], o: .04, R: mix(.10, .42, v) * out, kr: 6, a: smooth(seg(d, 1.2, 3.6)) * (1 - smooth(seg(d, S1 - 1.1, S1 - .1)))}); } return st; };
  const RUNX = E1 - S1, WALL = {kr: 6.4, sh: [1.5, 6], tau: .21}, open = x => .14 + 2.75 * (1 - clamp(x / (RUNX + .6))) ** .85;       // open は、溝が開き切った時の半分の幅(マス)。先頭ほど狭いVの字
  const dashWall = side => {
    const st = [], hx = [atan2(e[1], e[0]), side];
    for (let i = -6; i < 44; i++) { const f = i / 44, w = PI - f * PI / 2, d = [e[0] * cos(w) + nn[0] * side * sin(w), e[1] * cos(w) + nn[1] * side * sin(w)], g = smooth(clamp(f)); st.push({arc: 1, s: S1 - .1 - (1 - f) * 3.6, p: [...A0], n: d, th: KICK + .010 + .030 * (1 - g), H: mix(150, 225, g) * (side < 0 ? 1 : .66), sp: mix(1.25, 1.05, g), tau: WALL.tau, o: .14, w: mix(.25, 1, g), R: mix(1.55, open(0) - .14, g), kr: WALL.kr, g: .25 * g, a: smooth(seg(f, -.14, .06)), f: [0, 0]}); }
    for (let d = S1 - .1; d <= E1 + .001; d += .05) { const x = (d - S1) / RUNX; st.push({s: d, p: at(d), n: [nn[0] * side, nn[1] * side], th: pass(d), H: mix(225, 225, x) * (side < 0 ? 1 : .66), sp: mix(1.05, .95, x), tau: WALL.tau, o: .14, w: 1, R: open(d - S1) - .14, kr: WALL.kr, g: mix(.25, 1, smooth(clamp(x))), a: 1, f: [0, 0]}); }
    return st;
  };
  const HORN = 5.2, FS = .42, hornAt = (w, side) => { const x = L - .75 + HORN * w, y = side * (.42 + .86 * smooth(seg(w, .02, .36)) + .75 * w ** 1.3), p = at(S1 + x); return [p[0] + nn[0] * y, p[1] + nn[1] * y]; }, hornT = w => HIT - .030 - log(1 - w * .955) / 10;
  const horn = side => { const st = []; for (let i = 0; i <= 100; i++) { const w = i / 100, a = hornAt(max(0, w - .01), side), b = hornAt(w + .01, side), l = hypot(b[0] - a[0], b[1] - a[1]), h = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; st.push({s: 30 + w * HORN, p: hornAt(w, side), n: [-h[1] * side, h[0] * side], th: hornT(w), H: mix(225, 310, smooth(seg(w, 0, .40))) * (1 - .25 * seg(w, .7, 1)) * (side < 0 ? 1 : .64), sp: mix(1.0, 1.25, smooth(seg(w, 0, .4))), tau: mix(.075, .15, w), fs: FS, o: 0, R: .55, kr: 7, f: [h[0] * 1.6, h[1] * 1.6], a: smooth(seg(w, 0, .16)) * (1 - smooth(seg(w, .86, 1)))}); } return st; };
  curtain(s, face.back.scene, spiral(1), {layers: LAY, face, seed: 2.1, wave: 1}); curtain(s, face.back.scene, spiral(-1), {layers: LAY.slice(0, 2), face, seed: 5.3, wave: 1});
  const far = curtain(s, face.back.scene, dashWall(-1), {layers: LAY, face, seed: 9.2, wave: 1, m: 22, ed: e, sh: WALL.sh}), near = curtain(s, face.front.scene, dashWall(1), {layers: LAY, face, seed: 14.7, wave: 1, m: 22, ed: e, sh: WALL.sh});
  const hf = curtain(s, face.back.scene, horn(-1), {layers: LAY, face, seed: 31.3, wave: 1, m: 24, fs: FS}), hn = curtain(s, face.front.scene, horn(1), {layers: LAY, face, seed: 37.9, wave: 1, m: 24, fs: FS});
  s.tick(t => { const q = t - HIT, w = q < 0 ? .24 * seg(t, KICK, HIT) : .24 * exp(-q * 3) + .60 * exp(-q * 9); for (const o of [far, near, hf, hn]) o.lit.value = w; });
  const shut = x => x < 0 ? 1.10 + .10 * x : 1.10 + 1.04 * clamp(x / L) ** .9;                 // x の所が閉じ始める時刻
  {
    const n = 220, m = 30, YY = 3.6, V = (n + 1) * (m + 1), g = new THREE.BufferGeometry(), P = new Float32Array(V * 3), U = new Float32Array(V * 2), Q = new THREE.BufferAttribute(new Float32Array(V * 4), 4), ix = [], from = -2.1, to = L + .9, xs = [];
    for (let i = 0; i <= n; i++) { const x = mix(from, to, i / n); xs.push({x, th: x < 0 ? KICK + .010 - .016 * x : pass(S1 + x), w: 1 - smooth(seg(x, L - .9, L + .75))}); for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j, y = (j / m * 2 - 1) * YY, p = at(S1 + x), q = ground(p[0] + nn[0] * y, p[1] + nn[1] * y); P.set([q[0], q[1], 0], k * 3); U.set([x, y], k * 2); if (i < n && j < m) { const b = k + m + 1; ix.push(k, k + 1, b, k + 1, b + 1, b); } } }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aUv', new THREE.BufferAttribute(U, 2)); g.setAttribute('aC', Q); g.setIndex(ix);
    const mat = s.material(SKIN + WAKE, {lk: 1, mid: PAL.海.mid, core: PAL.海.core, deep: PAL.海.deep}, 'ribbon'), mesh = s.put(g, mat, 'floor');
    const lat = (x, t) => { const o = max(0, x), g = 1 - exp(-max(0, t - (x < 0 ? KICK + .010 - .016 * x : pass(S1 + x))) * WALL.kr), bk = x < 0 ? sqrt(max(0, 1 - (x / (.14 + 1.75 * g)) ** 2)) : 1; return (.14 + (open(o) - .14) * g) * bk; };
    s.tick(t => {
      mesh.visible = t > KICK && t < 2.62; if (!mesh.visible) return;
      xs.forEach((o, i) => { const w = t > o.th ? lat(o.x, t) : 0;
        const c = shut(o.x), cl = seg(t, c - .22, c + .50); for (let j = 0; j <= m; j++) Q.setXYZW(i * (m + 1) + j, t - o.th, w * (1 - smooth(cl)) ** 1.1, cl, o.w * (1 - smooth(seg(t, c + .34, c + .52)))); });
      Q.needsUpdate = true;
    });
  }
  const crest = (a, b, T) => {
    const q = max(0, T - a.th), x0 = q / a.tau, x = x0 > 1 ? 1 + (x0 - 1) * (a.fs ?? 1) : x0, E = (1 - exp(-1.2 * x)) / 1.2, h = max(0, T - HIT), cu = b ** 3, f = mix(.08, 1, b), c = (p, r, v) => smooth(seg(v, p, r));
    const y = a.o + a.R * (1 - exp(-q * a.kr)) + a.sp * (b * (.30 + .95 * E) + .46 * cu * c(.45, 1.8, x)), z = a.H * .97 * ((2.486 * E - 1.071 * (x - E)) * b ** 1.25 - .30 * cu * c(.55, 1.9, x)), sw = mix(-1.05 * c(0, .07, q), 1.6 * (1 - exp(-h * 8)), c(0, .07, h)), fw = E * (.35 + .65 * f), sh = (a.w ?? 0) * sw * b ** 1.4 + WALL.sh[0] * (1 - exp(-h * WALL.sh[1])) * (a.g ?? 0);
    return up([a.p[0] + a.n[0] * y + a.f[0] * fw + e[0] * sh, a.p[1] + a.n[1] * y + a.f[1] * fw + e[1] * sh], max(0, z));
  };
  const fl = [dashWall(-1), horn(-1)], nr = [dashWall(1), horn(1)], still = o => ({...o, f: o.f ?? [0, 0]});
  const spray = (set, near_, n, big, seed, when_, dir = [0, 0], K_ = 1) => {
    const NC = Math.ceil(n / (big ? 3 : 15)), R = rng(seed * 7 + 1), knot = Array.from({length: NC}, () => ({a: still(set[floor(R() * set.length)]), d: when_(R), b: .66 + .30 * sqrt(R()), k: .35 + .6 * R(), f: .3 + R() ** 1.6, sx: (R() - .5) * 150, up: 50 + R() ** 2 * 380, w: .6 + .8 * R()}));
    return s.particles(n, seed, (r, i) => {
      const c = knot[i % NC], j0 = r(), te = c.a.th + c.d + .035 * j0 + .012 * r(), b = c.b, p0 = crest(c.a, b, te), p1 = crest(c.a, b, te + .008), k = c.k * (1.25 - .75 * j0) + .12 * (r() - .5), vx = (p1[0] - p0[0]) / .008 * k * .5 + dir[0] * c.f * (1.2 - .6 * j0) + c.sx + (r() - .5) * 90, vy = (p1[1] - p0[1]) / .008 * k * .5 + dir[1] * c.f - (c.up * (1.2 - .7 * j0) + r() * 60) * K_, L_ = (big ? .20 : .22) + r() * (big ? .22 : .34), z = big ? 7 + r() ** 2 * 14 : (1.5 + (.25 + .75 * j0) * r() ** 2.2 * 9) * c.w, len = 22 + r() * 44, br = (.35 + r() * .75) * (z > 4 ? 1 : .75), floor_ = ground(...c.a.p)[1] + 90, ox = (r() - .5) * 26, oy = (r() - .5) * 20;
      return t => { const q = t - te, j = q / L_; if (j < 0 || j > 1) return null; const w = (1 - exp(-q * 2.6)) / 2.6, x = p0[0] + ox + vx * w, y = p0[1] + oy + vy * w + 980 * .5 * q * q; if (y > floor_) return null;
        return big ? {x, y, size: len * min(1, q * 16) * (1 - j * .55), wide: z * (1 - j * .72), color: [.55, 1.0, 0], cover: 1.5 * (1 - j * .55)} : {x, y, size: z * 1.25, wide: z, stretch: .62, color: [.42, .80, 1], gain: br * min(1, q * 24) * (1 - j * j)}; };
    }, big ? {frag: BLOB, into: (near_ ? face.front : face.back).scene, blend: s.blend.ADD} : {frag: BEAD, layer: near_ ? 'front' : 'floor'});
  };
  const FW = [e[0] * 420, e[1] * 420];
  spray(fl[0], false, 560, false, 201, r => .03 + r() ** 1.3 * .30); spray(nr[0], true, 340, false, 202, r => .03 + r() ** 1.3 * .26); spray(fl[0], false, 180, true, 203, r => .05 + r() * .22); spray(nr[0], true, 110, true, 204, r => .05 + r() * .20);
  spray(fl[1], false, 700, false, 205, r => .02 + r() ** 1.4 * .26, FW, 1.5); spray(nr[1], true, 480, false, 206, r => .02 + r() ** 1.4 * .24, FW, 1.4); spray(fl[1], false, 230, true, 207, r => .03 + r() * .20, FW, 1.4); spray(nr[1], true, 170, true, 208, r => .03 + r() * .18, FW, 1.3);
  { const ba = [-1, 1].map(k => dashWall(k).filter(a => a.arc)), BK = [-e[0] * 330, -e[1] * 330]; spray(ba[0], false, 300, false, 211, r => .03 + r() ** 1.4 * .16, BK, 1.2); spray(ba[1], true, 220, false, 212, r => .03 + r() ** 1.4 * .16, BK, 1.0); spray(ba[0], false, 90, true, 213, r => .03 + r() * .12, BK, 1.1); spray(ba[1], true, 60, true, 214, r => .03 + r() * .12, BK, .9); }
  s.particles(620, 215, r => { const te = .10 + r() ** .55 * (KICK - .10), v = seg(te, .1, KICK), d = swim(te) - 1.5 - r() * .5, p = at(d), h = head(d), sd = r() < .7 ? 1 : -1, [x0, y0] = ground(p[0] + h[1] * sd * .12, p[1] - h[0] * sd * .12), out = (60 + r() * 220) * (.5 + v), al = (r() - .2) * 260 * (.4 + v), vx = h[1] * sd * out + h[0] * al, vy = (-h[0] * sd * out + h[1] * al) * .66 - (70 + r() ** 1.5 * 330) * (.45 + .75 * v), L_ = .22 + r() * .34, w_ = 1.8 + r() ** 4 * 6.5, br = .5 + r() * .7;
    return t => { const q = t - te, j = q / L_; if (j < 0 || j > 1) return null; const y = y0 + vy * q + 1050 * .5 * q * q; if (y > y0 + 70) return null; return {x: x0 + vx * q, y, size: w_ * 1.4, wide: w_, stretch: .9, color: [.55, .90, 1], gain: br * min(1, q * 24) * (1 - j * j)}; }; }, {frag: BEAD, layer: 'floor'});
  const PUFF = `vec4 fx(vec2 p){float r=length(p),n=fbm(p*1.7+vec2(id*19.,id*7.-t*.25)),d=smoothstep(1.,.05,r+(n-.5)*1.15);d*=d;return vec4(col*(.62+.5*smoothstep(.7,-.6,p.y))*d*cover,d*cover*.72);}`;
  s.particles(64, 221, (r, i) => { const S_ = i % 5 < 2 ? fl[0] : i % 5 < 4 ? fl[1] : nr[1], a = still(S_[floor(r() * S_.length)]), te = a.th + .05 + r() * .12, c = crest(a, .8, te + .05), L_ = .55 + r() * .55, z = 120 + r() * 130, dx = 60 + r() * 190, dy = 20 + r() * 50, k = .10 + .13 * r(), f0 = r() * TAU;
    return t => { const q = t - te, j = q / L_; if (j < 0 || j > 1) return null; const w = blast(q, 3.4); return {x: c[0] + dx * w, y: c[1] + 26 - dy * w, size: z * (.55 + .75 * w), wide: z * (.42 + .55 * w), spin: .12 * sin(f0 + q * 2), color: [.50, .80, 1], cover: k * min(1, q * 14) * (1 - j) ** 1.3}; }; }, {frag: PUFF, layer: 'floor'});
  s.particles(54, 225, r => { const x = r() * (L + .4), te = pass(S1 + x) + .01, y = (r() - .5) * 2.4 * (.25 + open(x) * .4), z = 8 + r() * 120, c = up([A0[0] + e[0] * x + nn[0] * y, A0[1] + e[1] * x + nn[1] * y], z), len = 150 + r() * 330, w_ = 2 + r() * 3.4, L_ = .09 + r() * .11, ang = atan2(ground(...END)[1] - ground(...A0)[1], ground(...END)[0] - ground(...A0)[0]);
    return t => { const q = t - te, j = q / L_; if (j < 0 || j > 1) return null; return {x: c[0] - len * .42 + 60 * j, y: c[1], size: len * (1 - j * .4), wide: w_ * (1 - j * .7) + 1.2, spin: ang, color: [.62, .92, 1], gain: 1.1 * (1 - j) ** 1.2}; }; }, {frag: `vec4 fx(vec2 p){float w=pow(max(0.,1.-abs(p.x)),.7),b=smoothstep(w,0.,abs(p.y));return vec4(col*b*gain,b*gain*.3);}`, layer: 'floor'});
  { const seam = side => Array.from({length: 131}, (_, i) => { const x = mix(.4, L - .5, i / 130); return {s: 90 + x + side * 7, p: at(S1 + x), n: [nn[0] * side, nn[1] * side], th: shut(x) + .27, H: mix(50, 34, i / 130), sp: .34, tau: .13, o: .0, R: .16, kr: 7, f: [e[0] * .5, e[1] * .5], a: smooth(seg(i, 0, 12)) * (1 - smooth(seg(i, 118, 130)))}; });
    curtain(s, face.back.scene, seam(-1), {layers: [{h: 1, k: 1.1, f: .3}, {h: .6, l: 1.3, k: .9, f: .4, a: .15}], face, seed: 51, wave: 1}); curtain(s, face.back.scene, seam(1), {layers: [{h: .8, k: 1.1, f: .3}, {h: .5, l: 1.3, k: .9, f: .4, a: .15}], face, seed: 57, wave: 1});
    s.particles(360, 231, r => { const x = r() ** .9 * (L - .6) + .2, te = shut(x) + .25 + r() * .08, [x0, y0] = ground(...at(S1 + x)), vx = 60 + (r() - .4) * 260, vy = -(90 + r() ** 1.6 * 300), L_ = .22 + r() * .26, w_ = 1.8 + r() ** 4 * 5, br = .5 + r() * .7; return t => { const q = t - te, j = q / L_; if (j < 0 || j > 1) return null; const y = y0 + vy * q + 1100 * .5 * q * q; if (y > y0 + 14) return null; return {x: x0 + vx * q, y, size: w_ * 1.4, wide: w_, stretch: .9, color: [.55, .90, 1], gain: br * min(1, q * 24) * (1 - j * j)}; }; }, {frag: BEAD, layer: 'floor'}); }
  { const T2 = HIT + .10, RR = .86, OM = 11.5, a1 = 2.6, mid_ = [END[0] - e[0] * .10, END[1] - e[1] * .10 + .06], ring = d => { const a = a1 + d / RR; return [mid_[0] + cos(a) * RR, mid_[1] + sin(a) * RR]; }, go = t => OM * RR * (t - T2), end = info.sec + .1, LAND = 2.30;
    const low = s.decal({cell: mid_, size: 3.4, layer: 'floor', frag: SEA, u: {k: 0, ext: 1, turn: 0, spd: .35, R0: 1.7, hz: .5, core: PAL.海.core, mid: PAL.海.mid, deep: PAL.海.deep}}); low.mesh.renderOrder += 5;
    s.tick(t => { const g = smooth(seg(t, T2, T2 + .22)), p = exp(-max(0, t - LAND) * 5) * (t > LAND ? 1 : 0); low.on = g > 0; if (!low.on) return; low.u.k = (.92 + .5 * p) * g; low.u.ext = .35 + .98 * easeOut(seg(t, T2, T2 + .34)) + .10 * p; low.u.turn = OM * .55 * (t - T2); });
    const pup = sharkMesh(); pup.mesh.renderOrder += 6; s.tick(t => { const g = smooth(seg(t, T2 + .08, T2 + .30)); pup.mesh.visible = g > 0; if (!g) return; pup.u.k = g; pup.u.lit = .25; pup.u.bl = .015; pup.set(ring, go(t) + .62, 1.75, go(t) / 1.75 * 1.4); });
    const small = finMesh('floor', 9700); s.tick(t => { const g = smooth(seg(t, T2 + .06, T2 + .26)); small.mesh.visible = g > 0; if (!g) return; small.u.k = 1.15 * g; small.u.sd = 3; small.set(ring, go(t), 66, 1 - g, .10); });
    const st = side => { const o = []; for (let d = .2; d < go(end); d += .045) { const p = ring(d), a = a1 + d / RR; o.push({s: 110 + d + side * 5, p, n: [cos(a) * side, sin(a) * side], th: T2 + (d - .22) / (OM * RR), H: 27 * (side > 0 ? 1 : .6), sp: .26, tau: .13, o: .03, R: .26 * (side > 0 ? 1 : .5), kr: 7, a: smooth(seg(d, .2, 1.4)), f: [-sin(a) * .3, cos(a) * .3]}); } return o; };
    curtain(s, face.back.scene, st(1), {layers: [{h: 1, k: 1.3, f: .25}, {h: .6, l: 1.3, k: 1, f: .35, a: .15}], face, seed: 61, wave: 1}); curtain(s, face.back.scene, st(-1), {layers: [{h: 1, k: 1.1, f: .3}], face, seed: 67, wave: 1});
    curtain(s, face.back.scene, Array.from({length: 91}, (_, i) => { const a = PI + i / 45 * PI, w = abs(i / 45 - 1); return {s: 140 + i / 45 * 3, p: [mid_[0] + cos(a) * .62, mid_[1] + sin(a) * .62], n: [cos(a), sin(a)], th: LAND + .07 * (1 - w), H: 44, sp: .36, tau: .14, o: .1, R: .50, kr: 7}; }), {layers: [{h: 1, k: 1.3, f: .2}, {h: .6, l: 1.3, k: 1, f: .3, a: .15}], face, seed: 71, wave: 1});
    s.particles(380, 241, r => { const te = T2 + .12 + r() * (end - T2 - .2), d = go(te) - .1, a = a1 + d / RR, [x0, y0] = ground(...ring(d)), out = 50 + r() * 150, vx = cos(a) * out - sin(a) * 110 * r(), vy = (sin(a) * out + cos(a) * 110 * r()) * .66 - (60 + r() ** 1.6 * 230), L_ = .18 + r() * .24, w_ = 1.8 + r() ** 4 * 5, br = .55 + r() * .7; return t => { const q = t - te, j = q / L_; if (j < 0 || j > 1) return null; const y = y0 + vy * q + 1000 * .5 * q * q; if (y > y0 + 26) return null; return {x: x0 + vx * q, y, size: w_ * 1.4, wide: w_, stretch: .8, color: [.55, .90, 1], gain: br * min(1, q * 26) * (1 - j * j)}; }; }, {frag: BEAD, layer: 'floor'}); }
  const slide = t => { if (t < HIT) return max(0, swim(t) - S1 - LA); const q = t - HIT; return L + (q < .034 ? .24 * sin(q / .034 * PI / 2) : mix(mix(.24, -.05, smooth(seg(q, .06, .19))), 0, smooth(seg(q, .20, .34)))); };
  const ghosts = Array.from({length: 8}, (_, i) => s.quad({size: 10, layer: 'floor', u: {map: A.u.map, a: 0, c1: PAL.海.mid}, frag: `vec4 fx(vec2 p){vec2 q=vec2(p.x*.5+.5,.5-p.y*.5);vec4 c=texture(map,vec2(q.x,1.-q.y));float d=smoothstep(.36,.27,length(p-vec2(0.,-.133)));vec3 k=mix(c.rgb,c1*(.4+dot(c.rgb,vec3(.4))),.45);float b=c.a*d*a;return vec4(k*b*1.2,b);}`}));
  ghosts.forEach((g, i) => { g.mesh.renderOrder += 9300 - i; });
  s.tick(t => { ghosts.forEach((g, i) => { const T = t - (i + 1) * .0125, k = (1 - seg(t, HIT - .01, HIT + .10)) * (t > KICK ? 1 : 0), x = slide(min(T, HIT)); g.on = k > 0 && x > .02 && slide(t) - x > .05; if (!g.on) return; const u = A0[0] + e[0] * x, v = A0[1] + e[1] * x, [px, py] = ground(u, v), z = cellPx(u, v) / 97.4; g.u.a = .62 * k * (1 - (i + .5) / 8.5) ** 1.3; g.set(px, py - 51 * z - 20 * z - 6, 300 * z, 300 * z, .22); }); });
  return t => {
    const q = t - HIT, x = slide(t), v = seg(t, .1, KICK), dash = t > KICK && t < HIT;
    A.cell(A0[0] + e[0] * x, A0[1] + e[1] * x);
    const lean = q < 0 ? -.13 * smooth(seg(t, .25, KICK)) * (1 - seg(t, KICK, KICK + .03)) + .27 * seg(t, KICK, KICK + .035) : .27 * exp(-q * 16) - .20 * sin(min(1, q / .30) * PI) * (q < .30);
    A.px(-8 * smooth(seg(t, .3, KICK)) * (1 - seg(t, KICK, KICK + .02)), 7 * smooth(seg(t, .25, KICK)) * (1 - seg(t, KICK, KICK + .02)) - 9 * (dash ? smooth(seg(t, KICK, KICK + .05)) : 0) + (q >= 0 ? 6 * exp(-q * 10) : 0)); A.turn(1, lean);
    const r = q - .035, hit = r > 0 ? smooth(seg(r, 0, .07)) * (1 - smooth(seg(r, .16, .60))) : 0; C.px(20 * hit + (r > 0 ? 2.5 * exp(-r * 9) * sin(r * 90) : 0), 0); C.turn(1, .17 * hit); { const k = q < 0 ? 0 : .34 * exp(-q * 2.6); C.tint = [1 - k, 1 - k, 1 - k]; }
    const a = A.at; s.dim(q < 0 ? .16 * smooth(seg(t, 0, .2)) + .30 * v ** 1.6 : .46 * exp(-q * 2.2), [a, [mix(a[0], C.at[0], .5), a[1]]], 620);
    if (t > .35 && q < 0) { const j = 4 * seg(t, .35, KICK) ** 2 + 5 * (t > KICK ? exp(-(t - KICK) * 14) : 0); s.shake(j * sin(t * 97), j * .6 * sin(t * 121 + 1)); } if (q >= 0) s.shake(-15 * exp(-q * 9) * cos(q * 38), 7 * exp(-q * 9) * sin(q * 52));
  };
}

return { info, build };
};
