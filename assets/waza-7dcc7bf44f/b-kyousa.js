// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_響砂」から作った。ここは直さない
export default (yobu) => {
const {cellPx, rng, live} = yobu("舞台");
const {homo, PROJ} = yobu("部品_盤写");
const {PI, sqrt, ceil} = Math, TAU = PI * 2;
const WAVE = `const float PI2=6.28318530718;
vec3 nami(vec2 p,float n,float k,float ph){vec3 o=vec3(0.);for(int i=0;i<12;i++){if(float(i)>=n)break;float a=(float(i)+.5)/n*PI2*.5;vec2 d=vec2(cos(a),sin(a))*k;float x=dot(p,d)+ph;o+=vec3(cos(x),-sin(x)*d);}return o/sqrt(n);}
vec3 oto(int m,vec2 p){return m==0?nami(p,4.,1.75,0.):m==1?nami(p,6.,2.75,0.):nami(p,8.,4.0,0.);}
vec2 yose(int m,vec2 p){for(int i=0;i<5;i++){vec3 w=oto(m,p);p-=clamp(w.x*w.yz/(dot(w.yz,w.yz)+.55),-.16,.16);}return p;}`;
const DOT = `precision highp float;in vec2 q_;in vec4 v_;out vec4 o;void main(){float r=dot(q_,q_);if(r>1.)discard;float a=exp(-r*3.)-.05;o=vec4(v_.rgb*a,v_.a*min(1.,a*1.6));}`;
const FL = `in vec4 iD;out vec2 q_;out vec4 v_;uniform vec3 T3,s1,s2,s3;uniform vec4 P0,P1,P2,P3,P4;uniform float t,on,k_,R0,glow;${WAVE}${PROJ}
void yobu(vec4 P,inout vec2 p,inout float hop,inout float heat){if(P.w<.5)return;vec2 d=p-P.xy;float r=length(d),q=t-P.z-r*.05;if(r>1.95||q<=0.)return;float g=smoothstep(1.95,1.15,r);p=mix(p,P.xy+d/max(r,1e-3)*(.58+.13*iD.z),(1.-exp(-q*8.))*g);hop+=.55*g*exp(-q*4.)*abs(sin(q*19.+iD.w*6.28));heat=max(heat,g*(.55*exp(-q*3.)+.08));}
void main(){vec2 p=iD.xy;float r0=length(p),lag=r0*.030,hop=0.,heat=0.;
  for(int m=0;m<3;m++){float q=t-T3[m]-lag-iD.w*.04;if(q<=0.)break;vec2 b0=iD.xy+(iD.zw-.5)*.10*float(m),b=yose(m,b0);b=mix(b0,b,iD.z>.90?.12:(m==2?.52:.70)+(m==2?.46:.29)*sqrt(fract(iD.w*17.3+iD.z*5.1)))+(fract(iD.zw*vec2(37.1,53.7))-.5)*(m==2?.17:.10);float a=abs(oto(m,p).x),e=1.-exp(-q*(7.5-3.*iD.z));e=clamp(e*1.02,0.,1.);p=mix(p,b,e);hop=(.10+.42*a)*abs(sin(q*(17.+9.*iD.z)+iD.w*6.28))*exp(-q*(5.+2.5*iD.w));heat=exp(-q*4.2)*(.55+.75*a)*mix(.45,1.,smoothstep(.4,2.2,r0));}
  yobu(P0,p,hop,heat);yobu(P1,p,hop,heat);yobu(P2,p,hop,heat);yobu(P3,p,hop,heat);yobu(P4,p,hop,heat);
  float ap=smoothstep(on,on-.5,r0+iD.z*.4),tw=pow(.5+.5*sin(t*(3.+5.*iD.z)+iD.w*40.),14.);vec3 c=px(vec3(p,hop));float big=step(.985,iD.z),S=max(1.25,(1.25+1.1*iD.w*iD.w+big*1.5+heat*.8)*K);
  float H=min(1.12,(.30+.62*heat+.55*tw*iD.w+big*.5)*glow);vec3 col=mix(s3*1.3,s2,smoothstep(.1,.75,H))*(.35+H*.85)+s1*pow(H,2.4)*.38;v_=vec4(col*.95,.62)*ap*k_*smoothstep(R0,R0*.90,r0);q_=position.xy*2.;gl_Position=v_.a<.01?vec4(9.,9.,9.,1.):projectionMatrix*viewMatrix*vec4(c.xy+q_*S*vec2(1.,.92),0.,1.);}`;
const WL = `in vec4 iD,iE;out vec2 q_;out vec4 v_;uniform vec3 s1,s2,s3;uniform float t,k_,Hh,sink,side;${PROJ}
void main(){float q=t-iD.z-iE.y*.04;if(q<=0.){gl_Position=vec4(9.,9.,9.,1.);return;}float a=iD.w*6.28318,e=1.-exp(-q*7.5),z0=fract(iE.x+q*(.10+.16*iE.z)),z=pow(z0,1.25),am=.35+.65*exp(-q*1.5),w=cos(a*8.)*sin(z*7.+.8),sh=sin(t*23.);
  float ra=.64+.16*z*z+.060*w*sh*am+(iE.y-.5)*.022*(1.+2.*z);vec2 b=vec2(cos(a),sin(a))*ra;if(b.y*side<0.){gl_Position=vec4(9.,9.,9.,1.);return;}
  vec3 c=px(vec3(iD.xy+b,z*Hh*(1.+.10*w*sh)*e*(1.-sink)));float fold=.5+.5*w*sh,hot=exp(-q*4.),H=.20+.46*fold*am+.42*hot*(1.-.5*z)+.25*step(.975,iE.z);
  vec3 col=mix(s3*1.2,s2,smoothstep(.1,.7,H))*(.20+H)+s1*pow(H,2.2)*.40;float al=smoothstep(1.,.66,z0)*(.55+.45*pow(1.-z0,1.5))*smoothstep(0.,.04,z0)*(1.-smoothstep(.45,1.,sink+iE.z*.3)),hz=step(iE.y,.10);float yo=mix(.16,1.,pow(fold,1.6)),te=side>0.?.62:1.;v_=mix(vec4(col*.95,.36)*yo,vec4(s2*.030*(.3+1.2*fold+.5*hot),.014),hz)*k_*al*te;q_=position.xy*2.;float S=max(1.25,mix(1.45+1.3*iE.z*iE.z+.7*hot,15.,hz)*K);gl_Position=projectionMatrix*viewMatrix*vec4(c.xy+q_*S*vec2(1.,1.25),0.,1.);}`;
const un = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, {value: v}]));
const grains = (THREE, N, attrs) => { const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); for (const [k, v] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(v, 4)); g.instanceCount = N; return g; };
const mate = (s, v, U) => new s.THREE.ShaderMaterial({...s.blend.PREMUL, glslVersion: s.THREE.GLSL3, uniforms: un(U), vertexShader: v, fragmentShader: DOT});
const SKIN = `${WAVE}
vec4 fx(vec2 p){p.y=-p.y;vec2 P=p*R0;float r=length(P);if(r>R0||amp<.004)return vec4(0.);vec3 w=m_<.5?oto(0,P):m_<1.5?oto(1,P):oto(2,P);float v=dot(w.yz,vec2(-.5,-.86))*.22*osc,e=smoothstep(R0,R0*.72,r)*smoothstep(ft,ft-1.2,r);vec3 c=(s2*max(0.,v)*.15+s1*pow(max(0.,v),3.)*.08)*amp*e;return vec4(c,clamp(-v,0.,1.)*.40*amp*e);}`;
function singingSand(s, {cell, R = 6, n = 72000, T, pal, seed = 1, call = []}) {
  const THREE = s.THREE, N = live() ? n >> 1 : n, r = rng(seed * 91 + 5), d = new Float32Array(N * 4), G = .6180339887; for (let i = 0; i < N; i++) { const q = sqrt((i + .5) / N) * R, a = (i * G % 1) * TAU + (r() - .5) * .02; d[i * 4] = Math.cos(a) * q + (r() - .5) * .08; d[i * 4 + 1] = Math.sin(a) * q + (r() - .5) * .08; d[i * 4 + 2] = r(); d[i * 4 + 3] = r(); }
  const K = cellPx(...cell) / 97.4, m = mate(s, FL, {...homo(cell), K, ...Object.fromEntries([0, 1, 2, 3, 4].map(i => ['P' + i, call[i] ? [call[i][0][0] - cell[0], call[i][0][1] - cell[1], call[i][1], 1] : [0, 0, 0, 0]])), T3: T, t: 0, on: 0, k_: 0, R0: R, glow: 1, s1: pal.core, s2: pal.mid, s3: pal.deep}), mesh = s.put(grains(THREE, N, {iD: d}), m, 'floor'), skin = s.decal({cell, size: R * 2, div: 32, frag: SKIN, u: {R0: R, amp: 0, osc: 0, m_: 0, ft: 0, s1: pal.core, s2: pal.mid, s3: pal.deep}});
  return {set({t, on, k = 1, glow = 1}) { mesh.visible = k > .003 && on > .02; for (const [q, v] of Object.entries({t, on, k_: k, glow})) m.uniforms[q].value = v; let i = -1; T.forEach((x, j) => { if (t >= x) i = j; }); const q = i < 0 ? 0 : t - T[i], a = i < 0 ? 0 : Math.exp(-q * 2.3) * k; skin.on = a > .01; Object.assign(skin.u, {amp: a, osc: Math.sin(q * 46), m_: Math.max(0, i), ft: q * 22}); }};
}
function sandWalls(s, {origin, cells, n = 12000, H = 1.15, pal, seed = 2}) {
  const THREE = s.THREE, M = live() ? n >> 1 : n, N = M * cells.length, r = rng(seed * 77 + 3), d = new Float32Array(N * 4), e = new Float32Array(N * 4); let k = 0; for (const [c, T] of cells) for (let i = 0; i < M; i++, k++) { d.set([c[0] - origin[0], c[1] - origin[1], T, (i + r()) / M], k * 4); e.set([r(), r(), r(), 0], k * 4); }
  const K = cellPx(...origin) / 97.4, g = grains(THREE, N, {iD: d, iE: e}), U = side => ({...homo(origin), K, t: 0, k_: 0, Hh: H, sink: 0, side, s1: pal.core, s2: pal.mid, s3: pal.deep}), mb = mate(s, WL, U(-1)), mf = mate(s, WL, U(1)), a = s.put(g, mb, 'floor'), b = s.put(g, mf, 'front');
  return {set({t, sink = 0, k = 1}) { a.visible = b.visible = k > .003 && sink < 1; for (const m of [mb, mf]) { m.uniforms.t.value = t; m.uniforms.k_.value = k; m.uniforms.sink.value = sink; } }};
}

return { singingSand, sandWalls };
};
