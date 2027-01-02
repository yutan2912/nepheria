// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_光幕」から作った。ここは直さない
export default (yobu) => {
const {ground, cellPx} = yobu("舞台");
const FOOT = `precision highp float;in vec2 vUv;out vec4 o;uniform float R1,tt,base,cold,er,con,kS,kB,bs,T;uniform vec4 wr,wk;uniform vec3 red,sub,hi,ice;
const float TU=6.28318530718;
float h1(float n){return fract(sin(n*127.13+4.7)*43758.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec3 fold(vec2 g,float n,float q){float a=atan(g.y,g.x)/TU*n+q,i=floor(a+.5),f=(a-i)/n*TU,r=length(g);return vec3(sin(f)*r,cos(f)*r,mod(i,n));}
float ves(vec2 q,float h,float w){float R_=(w*w+h*h)/(2.*w);q=abs(q);return length(vec2(q.x+R_-w,q.y))-R_;}
float ln_(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
float moji(vec2 u,float id){float a=h1(id*7.3),b=h1(id*5.1+2.),c=h1(id*3.7+5.),e=h1(id*9.1+8.),d=9.,sx=a<.5?.32:.68;if(b<.78)d=min(d,ln_(u,vec2(sx,.08),vec2(sx,.92)));vec2 q=vec2(mix(.68,.32,step(.5,a)),c<.5?.66:.36);float ar=abs(length(u-q)-.23);if(e<.72)ar=(u.x-q.x)*(a<.5?1.:-1.)>-.06?ar:9.;if(c<.82)d=min(d,ar);if(b>.45)d=min(d,ln_(u,vec2(.14,.30+.4*e),vec2(.86,.30+.4*e+.12*(a-.5))));if(e>.60)d=min(d,ln_(u,vec2(.2,.1),vec2(.8,.9)));if(b<.35)d=min(d,length(u-vec2(1.-sx,c<.5?.16:.86))-.03);return smoothstep(.12,.05,d);}
float aa;vec3 E;float lS,lW,lB;
float lit_(float rc){float l=base;for(int i=0;i<4;i++){float d=rc-wr[i];l+=wk[i]*(d>0.?exp(-d*d*9.):exp(d*2.6));}return l;}
vec3 pal(vec3 tn,float x){float c=cold*(1.-smoothstep(.25,.9,x));return mix(tn,ice,c)*x+mix(hi,vec3(.80,.90,1.),c)*pow(max(0.,x-.85),1.35)*.75;}
void mado(vec2 G,float r0,float r1,float n,float off,float hl,float hw,vec3 A_,vec3 B_,float fl,float id){float r=length(G);if(r<r0||r>r1)return;float rc=(r0+r1)*.5;vec3 f=fold(G,n,off);vec2 h=vec2(f.x,f.y-rc);float d=ves(h,hl,hw),k=.026,er_=min(r-r0,r1-r),li=lit_(rc)+fl,a=h1(f.z+id),v=er<=0.?1.:smoothstep(er*1.5-.35,er*1.5,n2(G*4.+id));
  float gl=.62+.76*n2(h*vec2(13.,5.)+f.z*3.7+id),y=smoothstep(-hl,hl,h.y),a1=smoothstep(-k+aa,-k-aa,d),x1=li*((.10+.52*y*y)*(.45+.75*a)*gl+exp((d+k)*30.)*.22)*a1*v;
  float side_=h.y>0.?.3:.7,b=h1(f.z+id+side_*9.+step(0.,f.x)*17.),a2=smoothstep(k-aa,k+aa,d)*smoothstep(.012,.012+aa*2.,er_)*smoothstep(.010,.010+aa*2.,abs(f.x)+max(0.,d-.02)*.0+step(h.y*h.y,hl*hl*.2)),x2=li*(.10+.30*b*b)*gl*a2*v;
  E+=(pal(A_,x1)+pal(B_,x2))*kS;lS+=(x1+x2*.5)*kS;}
void hari(vec2 G,float rc,float n,float L0,float L1,float w,vec3 tn,float fl,float id){vec3 f=fold(G,n,0.);float b=mod(f.z,5.)<.5?1.:0.,l=mix(L0,L1,b);vec2 h=vec2(f.x,f.y-rc-l);float d=ves(h,l,min(w*(1.+b),l*.9)),x=(lit_(rc+l)+fl)*smoothstep(aa,-aa,d)*(.35+.65*b)*(er<=0.?1.:smoothstep(er*1.5-.35,er*1.5,h1(f.z+id)));E+=pal(tn,x)*kS;lS+=x*kS;}
float rise(float q){return q<=0.?0.:.80+.20*(1.-pow(1.-min(1.,q/.20),3.));}
void band(vec2 g0,float r0,float r1,float n,float q,vec3 tn,float sd){if(q<=0.)return;vec2 g=g0/rise(q);float r=length(g);if(r<r0-.05||r>r1+.05)return;float rc=(r0+r1)*.5,li=lit_(rc)+1.3*exp(-q*6.),w=(r1-r0)*.5,e=exp(-pow(abs(abs(r-rc)-w+.03)/.022,2.));vec3 f=fold(g,n,0.);vec2 u=vec2(f.x/(TU*rc/n)*1.2+.5,(f.y-r0)/(r1-r0)*1.5-.25);float m=(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)?moji(u,f.z+sd*50.):0.,v=er<=0.?1.:smoothstep(er*1.5-.35,er*1.5,h1(f.z+sd));float x=li*(e*.60+m*1.55+.07*smoothstep(w,w*.8,abs(r-rc)))*v;E+=pal(tn,x)*kS;lS+=x*.6*kS;}
void main(){vec2 g0=(vUv*2.-1.)*R1;float sc=1.-con;if(sc<.01){o=vec4(0.);return;}vec2 g=g0/sc;float r=length(g);aa=R1*2./1024./sc*.9;E=vec3(0.);lS=lW=lB=0.;if(length(g0)>R1*.995){o=vec4(0.);return;}vec2 dir=g/max(r,1e-3);
  if(kS>.002){float q;vec3 f;vec2 h;
#define RING(i,a,b) if((q=tt-BT[i])>0.&&r>a-.3&&r<b+.1)
#define FL (1.6*exp(-q*6.))
    RING(0,0.,1.0){vec2 G=g/rise(q);mado(G,.0,.96,12.,0.,.46,.095,red,sub,FL,1.);}
    band(g,1.00,1.34,26.,tt-BT[1],red,.31);
    RING(2,1.32,2.12){vec2 G=g/rise(q);mado(G,1.38,2.13,30.,.5,.36,.115,red,sub,FL,60.);}
    RING(3,2.14,2.36){vec2 G=g/rise(q);hari(G,2.17,60.,.045,.085,.026,red,FL,120.);}
    RING(4,2.36,3.10){vec2 G=g/rise(q);mado(G,2.37,3.02,48.,0.,.31,.100,red,sub,FL,180.);}
    band(g,3.07,3.52,50.,tt-BT[5],red,.77);
    RING(6,3.48,4.50){vec2 G=g/rise(q);mado(G,3.57,4.48,60.,.5,.44,.130,red,sub,FL,280.);}
    RING(7,4.48,5.20){vec2 G=g/rise(q);hari(G,4.53,80.,.07,.27,.034,red,FL,360.);}
  }
  float th=atan(g.y,g.x);for(int i=0;i<4;i++){if(wk[i]<.02)continue;float fi=float(i),rp=.17*sin(th*3.+fi*2.1+tt*1.3)+.11*sin(th*7.+fi*4.-tt*1.1)+.06*sin(th*16.+fi),d=r-wr[i]+rp*min(1.,wr[i]*.6),w=.055+.028*wr[i],bd=exp(-d*d/(w*w))+.16*exp(-max(-d,0.)*1.8)*step(d,0.),ry=.16+1.7*pow(n2(dir*15.+fi*7.),2.5)+.50*pow(n2(dir*43.+fi*3.),2.);float x=wk[i]*bd*ry*.95;E+=pal(mix(red,sub,.10),x);lW+=x;}
  if(kB>.002){vec2 b=g/max(bs,.02);b+=.34*(vec2(n2(b*1.15+3.1),n2(b*1.15+9.7))-.5)*min(1.,length(b));b+=.10*(vec2(n2(b*3.3+1.1),n2(b*3.3+5.7))-.5);for(int L=0;L<3;L++){float fl=float(L),n=L==0?6.:L==1?9.:14.,rc=L==0?.95:L==1?1.95:3.15,hl=L==0?.78:L==1?.98:1.18,hw=L==0?.46:L==1?.60:.64;vec3 f=fold(b,n,fl*.5+.17*fl);float id=f.z+fl*31.,vr=h1(id+.3);vec2 h=vec2(f.x*(1.+.25*(vr-.5)),f.y-rc-.22*(vr-.5));float d=ves(h,hl,hw);vec2 u=h/vec2(hw,hl);float ry=.22+1.5*pow(n2(vec2(u.y*9.+id*5.3,sign(u.x)*3.+id)),2.)+.45*n2(vec2(u.y*31.+id*3.,sign(u.x)*5.)),ed=exp(-pow(abs(d)/(.050+.02*fl),1.5)),in_=smoothstep(0.,-.08,d),fi=.10*in_*(.4+.6*n2(vec2(u.x*3.+id,u.y*1.1))),v=er<=0.?1.:smoothstep(er*1.5-.35,er*1.5,n2(b*3.+id*3.1));
      float li=lit_(length(h+vec2(0.,rc))*bs)*1.0,x=(ed*ry*1.15+fi)*li*v*(1.-.12*fl);E+=pal(mix(red,sub,L==1?.42:.06*fl),x)*kB;lB+=x*kB;}}
  float l=lS+lW+lB+1e-4;E*=smoothstep(R1*.99,R1*.90,length(g0));o=vec4(E,(lS*.16+lW*.85+lB*1.20)/l);}`;
const QUAD = `out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`, TONE = `vec3 tn3(vec3 c){float m=max(c.r,max(c.g,c.b));return c/(.80+m)*1.02+vec3(.05,.50,.46)*pow(smoothstep(2.6,13.,m),1.3);}`;
const AUR = `precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D foot;uniform vec2 c0,hs,heart,px;uniform vec3 i0,i1,i2,sora;uniform float R1,KK,HM,H0,lean,gain,lod,hole,sz;` + TONE + `
void main(){float fr=step(.5,vUv.x);vec2 p=vec2((vUv.x*2.-fr)*2.-1.,vUv.y*2.-1.),S=c0+vec2(p.x,-p.y)*hs;vec3 sum=vec3(0.),n=i1-.5*i2;float j=fract(52.9829189*fract(dot(floor(vUv*px),vec2(.06711056,.00583715)))),hf=-dot(n,vec3(S,1.))/(n.y*75.*KK),a=fr>.5?clamp(hf,0.,HM):0.,b=fr>.5?HM:clamp(hf,0.,HM),dh=(b-a)/30.;o=vec4(0.);if(b-a<.001)return;
  for(int i=0;i<30;i++){float h=a+(float(i)+j)*dh;vec3 v=vec3(S.x,S.y+h*75.*KK,1.);vec2 c=(vec2(dot(i0,v),dot(i1,v))/dot(i2,v)-.5)*6.;float l=1.+lean*h;if(l<.05)break;c/=l*sz;vec2 uv=c/(2.*R1)+.5;if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)continue;
    vec4 f=textureLod(foot,uv,lod);float H=H0*(.25+.75*min(1.2,f.a)),x=h/H,m=max(f.r,max(f.g,f.b));sum+=min(1.2,f.a)*mix(f.rgb,sora*m,smoothstep(.9,3.2,x)*.60)*exp(-x)*smoothstep(0.,.05,h+.02);}
  sum*=dh*gain*smoothstep(1.,.70,abs(p.x))*smoothstep(1.,.80,abs(p.y));vec2 q=(S-heart)/(97.4*KK);if(fr>.5)sum*=1.-hole*exp(-dot(q*vec2(1.5,1.25),q*vec2(1.5,1.25)));vec3 c=tn3(sum);o=vec4(c,min(.40,max(c.r,c.b)*.40));}`, SHOW = `vec4 fx(vec2 p){vec2 u=vec2((p.x*.5+.5)*.5,p.y*.5+.5);vec4 a=texture(map,u),b=texture(map,u+vec2(.5,0.));if(side>0.)return b;float m=max(a.r,a.b)+max(b.r,b.b);return vec4(a.rgb,1.-exp(-m*2.1));}`;
const FLOOR = TONE + `vec4 fx(vec2 p){vec2 uv=vec2(p.x,-p.y)*.5+.5;vec4 f=textureLod(foot,uv,0.);vec3 h=textureLod(foot,uv,4.5).rgb;vec3 c=tn3((f.rgb*(1.-.80*min(1.,f.a))+h*.42)*flo);return vec4(c,1.-exp(-max(c.r,c.b)*2.2));}`;
function lightVeil(s, {cell, bt, R1 = 5.6, sz = .82, pal = {}, span = [7.4, 7.8, 4.9]}) {
  const THREE = s.THREE, K = cellPx(...cell) / 97.4, U = 97.4 * K, fv = v => Number.isInteger(v) ? v + '.' : String(v);
  const P = {red: [1, .035, .055], sub: [.34, .08, .95], hi: [1, .66, .60], ice: [.30, .44, 1], ...pal};
  const un = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, {value: v}]));
  const rt = new THREE.WebGLRenderTarget(1024, 1024, {type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter});
  const m = new THREE.ShaderMaterial({glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: un({R1, tt: 0, base: .1, cold: 0, er: 0, con: 0, kS: 0, kB: 0, bs: 1, T: 0, wr: [0, 0, 0, 0], wk: [0, 0, 0, 0], ...P}), vertexShader: QUAD, fragmentShader: FOOT.replace('const float TU', `const float BT[9]=float[9](${bt.slice(0, 9).map(fv).join(',')});\nconst float TU`)});
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m), sc = new THREE.Scene(); mesh.frustumCulled = false; sc.add(mesh);
  const [a, b, c, d] = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([x, y]) => ground(cell[0] + x, cell[1] + y)), X1 = b[0] - c[0], X2 = d[0] - c[0], SX = a[0] - b[0] + c[0] - d[0], Y1 = b[1] - c[1], Y2 = d[1] - c[1], SY = a[1] - b[1] + c[1] - d[1], De = X1 * Y2 - X2 * Y1, g = (SX * Y2 - X2 * SY) / De, h = (X1 * SY - SX * Y1) / De;
  const M = [b[0] - a[0] + g * b[0], d[0] - a[0] + h * d[0], a[0], b[1] - a[1] + g * b[1], d[1] - a[1] + h * d[1], a[1], g, h, 1], [A, B, C, D, E, F, G, H, I] = M, inv = [[E * I - F * H, C * H - B * I, B * F - C * E], [F * G - D * I, A * I - C * G, C * D - A * F], [D * H - E * G, B * G - A * H, A * E - B * D]];
  const foot = ground(...cell), heart = [foot[0], foot[1] - .62 * 75 * K], [sw, su, sd] = span, c0 = [foot[0], foot[1] + (sd - su) / 2 * U], hs = [sw * U, (su + sd) / 2 * U];
  const pw = Math.ceil(hs[0]), ph = Math.ceil(hs[1]), art = new THREE.WebGLRenderTarget(pw * 2, ph, {type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter});
  const am = new THREE.ShaderMaterial({glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: un({foot: rt.texture, c0, hs, heart, px: [pw * 2, ph], i0: inv[0], i1: inv[1], i2: inv[2], sora: [.26, .07, .95], R1, KK: K, HM: 2, H0: 1, lean: 0, gain: 1, lod: 1.6, hole: 0, sz}), vertexShader: QUAD, fragmentShader: AUR}), amesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), am), asc = new THREE.Scene(); amesh.frustumCulled = false; asc.add(amesh);
  const box = {at: c0, size: [hs[0] * 2, hs[1] * 2]}, fl = s.decal({cell, size: R1 * 2 * sz, div: 36, frag: FLOOR, u: {foot: rt.texture, flo: 1}}), back = s.quad({...box, layer: 'floor', frag: SHOW, u: {map: art.texture, side: 0}}), front = s.quad({...box, layer: 'front', frag: SHOW, u: {map: art.texture, side: .5}});
  let on = false; s.before((t, R) => { if (!on) return; const old = R.getRenderTarget(); R.setRenderTarget(rt); R.clear(); R.render(sc, s.camera); if (back.on) { R.setRenderTarget(art); R.clear(); R.render(asc, s.camera); } R.setRenderTarget(old); });
  return {heart, K, U, rt, set({tt = 0, kS = 1, base = .1, cold = 0, er = 0, con = 0, waves = [], kB = 0, bs = 1, lean = 0, H = 1, gain = 1, flo = 1, hole = 0, lod = 1.6} = {}) {
    on = (kS > .002 || kB > .002 || waves.some(w => w[1] > .02)) && con < .99 && er < 1; fl.on = on && flo > .01; back.on = front.on = on && gain > .01 && H > .02; if (!on) return; const w = [...waves, ...Array(4).fill([-9, 0])].slice(0, 4);
    for (const [k, v] of Object.entries({tt, base, cold, er, con, kS, kB, bs, wr: w.map(x => x[0]), wk: w.map(x => x[1])})) m.uniforms[k].value = v;
    fl.u.flo = flo; for (const [k, v] of Object.entries({HM: Math.min(H * 3.4, lean < 0 ? -.96 / lean : 9), H0: H, lean, gain, lod, hole})) am.uniforms[k].value = v; am.uniforms.sora.value = [[.34, .22], [.015, .09], [.15, 1]].map(([a, b]) => a + (b - a) * cold); }};
}
const CORE = `vec4 fx(vec2 p){float r=length(p),a=atan(p.y,p.x);vec2 q=abs(p);float c=exp(-r*r*120.),g=exp(-r*7.5)*.55,h=exp(-q.y*70.)*pow(max(0.,1.-q.x),2.5)+.55*exp(-q.x*80.)*pow(max(0.,1.-q.y*1.5),3.),s=pow(.5+.5*noise(vec2(a*5.+31.,7.)),6.)*exp(-r*4.5)*1.6;float e=smoothstep(1.,.75,r);return vec4((vec3(1.,.95,.93)*(c*1.6+h*h*.9)+col_*(g+h*.7+s))*k*e,0.);}`;
const core = (s, {at, size, col = [1, .10, .14]}) => { const q = s.quad({at, size, frag: CORE, u: {k: 0, col_: col}}); return k => { q.on = k > .01; q.u.k = k; }; };
const DUST = 'vec4 fx(vec2 p){float r=dot(p,p);return vec4((col*exp(-r*4.5)*.8+vec3(1.,.93,.90)*exp(-r*34.)*1.1)*gain*smoothstep(1.,.6,r),0.);}';
const dust = (s, n, seed, fn, layer = 'front') => s.particles(n, seed, (r, i) => { const g = fn(r, i); return t => { const o = g(t); return o && o.k > .01 ? {x: o.x, y: o.y, size: o.z, wide: o.z, stretch: o.st ?? .6, gain: o.k, cover: 0, color: o.col} : null; }; }, {frag: DUST, layer});

return { lightVeil, core, dust };
};
