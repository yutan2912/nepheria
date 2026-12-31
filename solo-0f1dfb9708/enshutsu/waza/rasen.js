// 試す/enshutsu/utsusu.mjs が、VFX支部の「螺旋瀑」から作った。ここは直さない
export default (yobu) => {
const {THREE, W, H, seg, mix, clamp, smooth, easeOut, blast, ground, cellPx, sub, tight, foe, goal, umiAru} = yobu("舞台");
const {PAL} = yobu("色");
const 水 = yobu("部品_水");
const 光 = yobu("部品_光");
const {sigil} = yobu("部品_陣");
const {log, sin, cos, PI, exp, max, min, abs, hypot, atan2, floor, sqrt} = Math, TAU = PI * 2, RAD = PI / 180;
const HIT = 1.35, CU = 8.5, CV = 8.5, DOWN = 2.00;      // DOWN はらせんの元が床を離れる時刻
const info = {sec: 3.7, stops: [], HIT};
const SHADE = `
  vec3 ramp(float v){vec3 c=mix(deep*.92+mid*.05,mix(deep,mid,.42),smoothstep(0.,.30,v));c=mix(c,mid*vec3(.80,.96,1.04),smoothstep(.26,.58,v));return mix(c,core,smoothstep(.58,.98,v))+core*max(v-.98,0.)*1.1;}
  float TH(vec2 u,float l){return textureLod(map,u,l).r*nm;}
  vec2 slope(vec2 u,float l,float e){vec2 d=e/vec2(1920.,1080.);return vec2(TH(u+vec2(d.x,0.),l)-TH(u-vec2(d.x,0.),l),TH(u+vec2(0.,d.y),l)-TH(u-vec2(0.,d.y),l))/(2.*e);}
  vec4 fx(vec2 _){
    vec2 uv=gl_FragCoord.xy/vec2(1920.,1080.);vec4 f=texture(map,uv)*nm,m=textureLod(map,uv,3.)*nm;if(m.r+m.b<.004)return vec4(0.);
    float h=f.r,aw=clamp(fwidth(h)*.9,.03,.22),th=.20,cv=smoothstep(th-aw,th+aw,h);
    vec2 g=slope(uv,0.,1.)/(h+.40),G=slope(uv,3.,7.)/(m.r+.35);
    vec3 N=normalize(vec3(-g*5.-G*6.,1.)),B=normalize(vec3(-G*30.,1.)),L=normalize(vec3(-.42,.74,.52)),HV=normalize(L+vec3(0.,0.,1.));
    float fo=clamp(f.g/max(h,.05),0.,1.4),sh=clamp(f.a/max(h,.05),0.,1.8),dep=1.-exp(-h*.55);
    float dif=dot(B,L)*.5+.5,dn=dot(N,L)*.5+.5,sp=pow(max(dot(N,HV),0.),38.),tr=pow(max(dot(N.xy,vec2(.55,-.83)),0.),1.6),up=pow(1.-N.z,2.)*smoothstep(-.1,.8,N.y);
    float v=(.04+.50*dif*dif+.26*up+.20*tr-.20*dep)*mix(.45,1.12,clamp(sh,0.,1.))+.95*sp*sp+max(sh-1.,0.)*.42;
    vec3 c=ramp(v);float lb=textureLod(map,uv,3.5).b*nm,fk=smoothstep(.38,.92,fo+(dn-.5)*.35);
    c=mix(c,mix(mix(deep,mid,.72),mix(core,vec3(1.),.45),smoothstep(.22,.80,dn))*.97,fk*.90);
    c+=mix(mid,core,.6)*lb*(.5+.8*fk);
    float al=mix(.36,.96,smoothstep(.18,1.4,h));al=max(al,fk*.92);al=max(al,clamp(sp,0.,1.));
    return vec4(c*mix(vec3(.34,.62,.80),vec3(1.),tone)*al*cv,al*cv);
  }`;
const SUBS = 8, SHUT = 1 / 90;       // 1コマを8枚に割って重ね、流れのぶれと縁のなめらかさを出す(4枚だと、速い所が点線に見える)
function waterFace(s, pal) {
  const lag = {value: 0}, one = (layer, tone) => {
    const scene = new THREE.Scene(), rt = new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter});
    const face = s.quad({at: [W / 2, H / 2], size: [W, H], layer, u: {map: rt.texture, core: pal.core, mid: pal.mid, deep: pal.deep, tone, nm: 1}, frag: SHADE});
    if (layer === 'floor') face.mesh.renderOrder += 9000;
    return {scene, rt, face};
  };
  const o = {back: one('floor', .62), front: one('front', 1), lag, subs: []}, J = [[-7, -1], [-5, 5], [-3, -5], [-1, 1], [1, 7], [3, -3], [5, 3], [7, -7]].map(p => p.map(v => v / 16));
  s.before((t, R) => {
    const n0 = SUBS * (t > HIT - .16 && t < HIT + .75 ? 2 : 1), n = sub(n0), on = [];          // 速く回る間は倍に割る。少ないと、ぶれの写しが並んで見える
    for (const q of [o.back, o.front]) {
      q.face.on = q.scene.children.some(c => c.visible); if (!q.face.on) continue; on.push(q); R.setRenderTarget(q.rt); R.clear(); q.face.u.nm = SUBS / n;
    }
    if (on.length) for (let i = 0; i < n; i++) { lag.value = SHUT * tight(n0) * i / n; for (const f of o.subs) f(t - lag.value);
      for (const q of on) { q.scene.position.set(J[i % 8][0], J[i % 8][1], 0); q.scene.updateMatrixWorld(); q.rt.texture.generateMipmaps = i === n - 1; R.setRenderTarget(q.rt); R.render(q.scene, s.camera); } }
    lag.value = 0;
  });
  return o;
}
const PUTS = `\n#define PUT(T,F,B,S) (vec4(T,(T)*(F),B,(T)*(S))/${SUBS}.)\n`;
const KEY = [[-152, 2.62, 0, 26], [-106, 2.84, 3, 62], [-72, 2.86, 8, 92], [-50, 2.62, 22, 106], [-36, 2.14, 50, 108], [-27, 1.66, 92, 106], [-26, 1.28, 142, 106], [-38, 1.03, 196, 106], [-66, .92, 248, 108], [-110, .94, 300, 114], [-168, 1.06, 360, 122], [-236, 1.23, 420, 130], [-310, 1.46, 476, 138], [-384, 1.76, 528, 138], [-452, 2.12, 572, 126], [-514, 2.5, 610, 90]];
const cat = (a, b, c, d, f) => .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3);
const ROAD = (() => {
  const n = KEY.length - 1, at = x => { const i = min(n - 1, floor(x * n)), f = x * n - i, a = KEY[max(0, i - 1)], b = KEY[i], c = KEY[i + 1], d = KEY[min(n, i + 2)]; return a.map((_, k) => cat(a[k], b[k], c[k], d[k], f)); };
  const M = 1200, P = Array.from({length: M + 1}, (_, i) => at(i / M)), L = [0], xyz = ([a, r, z]) => [cos(a * RAD) * r * 97, sin(a * RAD) * r * 97, z];
  for (let i = 1; i <= M; i++) { const p = xyz(P[i - 1]), q = xyz(P[i]); L.push(L[i - 1] + hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); }
  const N = 256, out = []; let k = 0; for (let i = 0; i < N; i++) { const d = L[M] * i / (N - 1); while (k < M - 1 && L[k + 1] < d) k++; const f = clamp((d - L[k]) / (L[k + 1] - L[k] || 1)); out.push(P[k].map((v, j) => mix(v, P[k + 1][j], f))); }
  let lift = 0; for (let i = 0; i <= M; i++) if (P[i][2] < 40) lift = L[i];
  return {P: out, len: L[M], lift};
})();
const LEN = ROAD.len;
const road = d => { const f = clamp(d / LEN) * 255, i = min(254, floor(f)), a = ROAD.P[i], b = ROAD.P[i + 1], k = f - i; return [mix(a[0], b[0], k) * RAD, mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)]; };
/** 道の上で、半径が r まで縮む所の長さ */
const reach = r => { let i = 45; while (i < 200 && ROAD.P[i][1] > r) i++; return LEN * i / 255; };
const D0 = reach(2.66), D1 = reach(1.24);                                    // 敵が立っている所、叩き付けられる所
const GO = .34, KE = 3.6, ride = t => Math.expm1(KE * clamp(t - GO, 0, HIT - GO)) / Math.expm1(KE * (HIT - GO));
/** 床の上の道で、角(度)が a の所の長さ */
const along = a => { let i = 0; while (i < 90 && ROAD.P[i][0] < a) i++; return LEN * i / 255; };
const LAST = -26, FIRST = -63.5 - 360, sweep = t => mix(FIRST, LAST, ride(t));         // 水の腕の先の角。敵の少し外を、同じ速さで追う
const scr = (a, r, z) => { const u = CU + cos(a) * r, v = CV + sin(a) * r, [x, y] = ground(u, v); return [x, y - z * cellPx(u, v) / 97.4]; };
/** 時刻 q(当たりからの秒)のらせん: hd 先頭 tl 尾 F 流れた長さ age 崩れ gone 床を離れてからの秒 twist 形ごと回った角 om その速さ */
const headAt = q => { const t = HIT + q; return q < 0 ? (sweep(t) < -152 ? -200 : mix(along(sweep(t)) + 20, D1 + 50, seg(t, HIT - .03, HIT))) : mix(D1 + 50, LEN + 300, 1 - (1 - clamp(q / .20)) ** 1.8); };
const state = q => {
  const c = max(0, q - (DOWN - HIT)), g = max(q, 0);
  return {q, hd: headAt(q), tl: mix(mix(-200, ROAD.lift - 70, smooth(seg(q, .16, .50))), LEN + 300, seg(c, 0, .40) ** 1.35), F: q < 0 ? headAt(q) - D1 - 50 : 900 * q + 1091 * (1 - exp(-2.2 * q)) + 430 * (1 - exp(-10 * q)), v: q < 0 ? 1400 : 900 + 2400 * exp(-2.2 * g) + 4300 * exp(-10 * g),
    age: .12 + .12 * seg(q, .2, .65) + .82 * smooth(seg(c, 0, .42)), gone: c, twist: 9.5 * g + 5.2 * (1 - exp(-3 * g)), om: 9.5 + 15.6 * exp(-3 * g), open: 1 + .10 * blast(q - .1, 3) + .95 * c};
};
/** 滝の中の1点。k 筋の番号、d 道の上の長さ */
const spot = (d, k, S, dr = 0, da = 0) => {
  const [a, r, z, w] = road(d), up = smooth(seg(z, 200, 420));
  return {a: a + k * PI + da * up + S.twist, r: r * mix(1, S.open, up) + dr * mix(.5, 1, up), z: z + 420 * S.gone ** 1.5 * up, z0: z, w: w * (1 + .16 * sin(d / 88 - S.q * 21 + k * 2))};
};
const VOR = `
  vec2 vor(vec2 p){vec2 b=floor(p);float a=9.,c=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 e=b+vec2(i,j);float d=length(e+.14+.72*vec2(hash(e+3.1),hash(e+17.7))-p);if(d<a){c=a;a=d;}else c=min(c,d);}return vec2(a,c-a);}
  float skin(vec2 g,float age){
    float n0=noise(g*vec2(.55,.7)),n1=noise(g*vec2(1.1,1.4)+7.),n2=noise(g*vec2(2.7,3.1)+3.);
    vec2 q=g+vec2(n1-.5,(n2-.5)*.8)*.95,A=vor(q),B=vor(q*vec2(1.9,2.2)+31.);
    float wd=.14+.42*n2*n0*1.6,big=1.-smoothstep(0.,wd,A.y),sml=1.-smoothstep(0.,.26,B.y),bd=noise(vec2(g.x*3.6+n1*4.,q.y*2.7))*.6+noise(vec2(g.x*8.,q.y*5.3))*.4;
    float film=mix(.62,-.70,smoothstep(0.,.8,age*.95-.13+(n0-.5)*.8+(n2-.5)*.3));
    return max(film,0.)*(.45+.8*n2)+min(film,0.)+big*mix(.55,1.05,age)*smoothstep(age*1.40-.72,age*1.40-.36,bd)+sml*mix(.20,.42,age)*smoothstep(age*1.7-.72,age*1.7-.36,bd);
  }`;
const BAND = VOR + PUTS + `
  vec4 fx(vec2 p){
    float show=side>0.?smoothstep(.0,.7,vC.x):smoothstep(1.,.3,vC.x);if(show<=0.)discard;
    float d=p.x,v=p.y,e=abs(v),q=(d-F+vf*lag)/250.;
    float slow=noise(vec2(q*.5+sd,sd)),back=e*e*.75+(noise(vec2(q*1.1+sd,v*.8+sd))-.5)*.5;                         // 縁ほど遅れて、後ろへなびく
    vec2 g=vec2(q+back+sd*3.1,v*vC.w/56.+sd*7.);
    float lump=noise(vec2(q*.55+sd,3.+v*.3)),n=noise(vec2((q+back)*1.9+sd*5.,v*1.3+sign(v)*9.)),n2=noise(vec2((q+back)*6.+sd,v*4.+3.)),n3=noise(vec2((q+back)*15.+sd,v*7.));
    float hx=(hd-d)/90.-(1.-e*e)*.2+(noise(vec2(v*2.3+sd,hd/170.))-.5)*1.9+e*e*1.1,tx=(d-tl)/120.+(noise(vec2(v*2.7+sd,7.))-.5)*1.8;
    float ends=smoothstep(0.,.5,hx)*smoothstep(0.,.6,tx)*mix(1.,smoothstep(10.,210.,d+(n-.5)*150.-e*60.),root);if(ends<=0.)discard;
    float ag=age+.42*smoothstep(1.2,0.,hx)+.55*smoothstep(1.6,0.,tx)+.60*smoothstep(tipd*.76,tipd,d)+.30*(.55-lump);
    float lim=1.-.95*n*n*(.5+.9*n2)-.10*n3,ed=smoothstep(lim,lim-.30,e);                    // 縁は舌のように、ちぎれて後ろへ流れる
    float T=max(skin(g,clamp(ag,0.,1.)),0.)*ed*ends*show*thick*(.35+1.45*lump)*pow(max(1.-e*e,0.),.8)*1.25/max(vC.y,.45);
    float gr=smoothstep(.34,.66,noise(vec2(q*1.3+sd*2.,v*2.1+sd)));                         // 泡が集まる所と、澄んだ所
    float st=noise(vec2(q*2.1+back,v*vC.w/15.+sd))*.55+noise(vec2(q*4.6+back*2.,v*vC.w/6.5+sd))*.45;
    float fo=foam+1.5*smoothstep(.55,.76,st)*gr+1.0*smoothstep(lim-.36,lim-.05,e)*(.4+.6*gr)+1.3*smoothstep(1.5,.2,hx)+.55*smoothstep(.62,.9,lump)+root*(.9*smoothstep(2.4,.2,tx)*(.35+n2)+1.25*smoothstep(lift+300.,lift-20.,d)*smoothstep(lift-380.,lift-110.,d)*smoothstep(.44,.66,st));
    return PUT(T,fo,0.,vC.z);
  }`;
const BLOB = PUTS + `vec4 fx(vec2 p){
  float x=p.x*.5+.5,n=noise(vec2(x*4.2+id*31.,id*7.)),n2=noise(vec2(x*10.+id*13.,id*3.+5.)),lump=smoothstep(.30,.74,n*.68+n2*.32+.22*(x-.5)),wob=(noise(vec2(x*2.4+id*11.,id*5.))-.5)*.9*(1.1-x);
  float w=smoothstep(0.,.16,x)*sqrt(max(1.-pow(max(x-.86,0.)/.14,2.),0.))*(.10+.80*lump),e=abs(p.y-wob)/max(w,.02);if(e>1.||w<.04)discard;
  float y=1.-e*e;float T=cover*y*sqrt(y)*(.35+.65*lump)*4.;return PUT(T,col.r,0.,col.g);}`;
const BEAD = `vec4 fx(vec2 p){float x=p.x*.5+.5,w=pow(x,1.2)*pow(max(1.-x,0.),.42)*2.3,e=abs(p.y)/max(w,.02);if(e>1.)discard;float b=1.-e*e,c=smoothstep(.6,.0,e)*smoothstep(.2,.9,x);vec3 q=col*b*(.4+.8*x)+vec3(1.)*c*.9;return vec4(q*gain,b*min(gain,1.)*.8);}`;
const DISC = PUTS + `
  vec2 dir(float a){return vec2(cos(a),sin(a));}
  float n3(vec3 p){float i=floor(p.z),f=fract(p.z);f=f*f*(3.-2.*f);return mix(noise(p.xy+i*17.31),noise(p.xy+i*17.31+17.31),f);}
  vec4 fx(vec2 g){
    float r=length(g),a=atan(g.y,g.x),L=log(r+.16);vec2 d=dir(a);
    float rim=ext+(noise(d*2.1+4.)-.5)*.62+(noise(d*6.3+9.)-.5)*.30+(noise(d*17.+2.)-.5)*.12,b=rim-r;if(b<=0.||amt<=0.)discard;
    float th=a+1.55*L-turn-lag*spd,n1=n3(vec3(dir(th)*1.9,L*1.0+inn)),n2=n3(vec3(dir(th+.5*n1)*4.7,L*1.7+inn*1.5+5.)),n4=n3(vec3(dir(th+.3*n1)*11.,L*3.2+inn*2.1+9.)),n5=n3(vec3(dir(th)*27.,L*7.+inn*3.+3.));
    float lane=smoothstep(.40,.74,n2*.62+n1*.38),fine=smoothstep(.40,.78,n4*.62+n5*.38),in_=smoothstep(0.,.34,b);
    vec2 w=dir(a-turn*.55)*r;float hole=smoothstep(.34,.70,noise(w*3.3+3.)*.55+noise(w*8.+7.)*.45),net=smoothstep(.13,.02,abs(noise(w*4.4+n1*1.4)-.5))*smoothstep(.38,.72,noise(w*1.7+11.))*(.55+.6*n5);lane*=mix(1.,hole*.30,wear);fine=mix(fine,max(fine*.4,net),wear);
    float T=in_*(.30*(1.-.6*wear)+.95*lane+.42*fine)*amt-ero*(.45+1.1*(1.-n2)+.7*(1.-hole));if(T<=0.)discard;
    float F=.04+1.05*lane*smoothstep(.30,.75,n4*.5+n5*.5)+1.15*smoothstep(.42,.04,b)*(.35+.9*n4)+.5*ero;
    return PUT(T,F*fo,li*exp(-r*r*.9),.84+.26*n1);
  }`;
function swirl(s, face, {T, T1}) {
  const N = 132, M = 30, R = 3.1, P = [], Q = [], C = [], ix = [];
  for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) { const a = j / N * TAU, r = .02 + (R - .02) * i / M, [x, y] = ground(CU + cos(a) * r, CV + sin(a) * r); P.push(x, y, 0); Q.push(cos(a) * r, sin(a) * r); C.push(1, 1, 1, 1); }
  for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(ix);
  const mat = s.material(DISC, {lag: 0, ext: 0, amt: 0, turn: 0, spd: 0, inn: 0, ero: 0, wear: 0, fo: 1, li: 0}, 'ribbon', s.blend.ADD); mat.uniforms.lag = face.lag;
  const mesh = new THREE.Mesh(g, mat), u = s.bind(mat); mesh.frustumCulled = false; face.back.scene.add(mesh);
  s.tick(t => {
    const q = t - T; mesh.visible = q >= 0 && t < T1; if (!mesh.visible) return;
    u.ext = 1.30 + 2.15 * blast(q, 8) - .85 * smooth(seg(q, .24, .70)); u.amt = min(1, .45 + q * 12); u.wear = smooth(seg(t, DOWN + .12, DOWN + .75)); u.turn = 9.4 * (1 - exp(-2.6 * q)) + .9 * q; u.spd = 24.4 * exp(-2.6 * q) + .9; u.inn = 1.1 * (1 - exp(-1.8 * q)) + .10 * q;
    u.ero = 1.05 * smooth(seg(t, T1 - .62, T1)); u.fo = 1 + .35 * exp(-q * 5); u.li = .55 * exp(-q * 4);
  });
}
const WAKE = `vec4 fx(vec2 p){float x=p.x,e=abs(p.y),n=noise(vec2(x*6.-t*7.+sd,p.y*1.8+sd)),n2=noise(vec2(x*17.-t*15.+sd,p.y*5.+sd*3.));
  float b=smoothstep(1.,.30,e+(n-.5)*.9)*pow(1.-x,1.15)*smoothstep(0.,.05,x),f=smoothstep(.36,.74,n*.55+n2*.45+.22*(1.-x)-.18*e);if(b<=.004)discard;
  vec3 c=mix(mid,mix(core,vec3(1.),.4),f);float a=b*(.20+.75*f)*pw*col.a;return vec4(c*a,a*.9);}`;
const ARM = `vec4 fx(vec2 p){float x=p.x,sd=col.r*37.,w=pow(x,.60)*pow(max(1.-x,0.),.26)*1.45,e=abs(p.y)/max(w,.03),n=noise(vec2(x*4.6-sd,p.y*1.5+sd)),n2=noise(vec2(x*12.-sd,p.y*4.6+sd*2.)),n3=noise(vec2(x*27.+sd,p.y*11.));
  float lim=1.04-.80*n*n-.28*n2,b=smoothstep(lim,lim-.40,e);if(b<=0.)discard;
  float st=smoothstep(.40,.70,n2*.50+n3*.50+.16*col.g);vec3 c=mix(mix(deep,mid,.30+.80*n),mix(core,vec3(1.),.5),clamp(st*.85+.40*smoothstep(.72,1.,x),0.,1.));
  float a=b*(.50+.50*st)*col.a;return vec4(c*a*1.25,a*.88);}`;
const FLARE = `vec4 fx(vec2 p){float r=length(p);if(r>1.)discard;float th=atan(p.y,p.x)-2.3*pow(r,.8)-tw;vec2 d=vec2(cos(th),sin(th));float a=noise(d*5.+3.),b=noise(d*17.+7.),c=noise(d*46.+1.),f=.05+.95*a*a*a+1.5*b*b*c+.8*pow(c,4.),w=exp(-r*r*(9.-5.*g))*(1.-smoothstep(.75,1.,r));
  vec3 o=(mix(mid,core,clamp(1.2-r*2.1,0.,1.))*w*f*1.7+core*exp(-r*r*34.)*.55)*k;return vec4(o,clamp(w*(.25+f)*k*.55,0.,.8));}`;
const DOT = `vec4 fx(vec2 p){float r=dot(p,p);if(r>1.)discard;float b=(1.-r)*(1.-r);return vec4((col*b+vec3(1.)*b*b*b*.7)*gain,0.);}`;
function cataract(s, face, {T, end}) {
  const layer = o => {
    const {n = 176, m = 8, len = LEN, at = (d, S) => spot(d, o.k, S, o.dr, o.da), ends = S => [S.hd, S.tl], from = -40, flip = o.k ? 1 : -1} = o, V = (n + 1) * (m + 1);
    const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(V * 3), 3), Q = new THREE.BufferAttribute(new Float32Array(V * 2), 2), C = new THREE.BufferAttribute(new Float32Array(V * 4), 4), ix = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    g.setAttribute('position', P); g.setAttribute('aUv', Q); g.setAttribute('aC', C); g.setIndex(ix);
    const ms = (o.inner ? [-1] : [-1, 1]).map(side => { const mat = s.material(BAND, {side, F: 0, vf: 0, lag: 0, hd: 0, tl: 0, age: 0, tipd: len, sd: o.sd, thick: o.thick, foam: o.foam, root: o.inner ? 0 : 1, lift: ROAD.lift}, 'ribbon', s.blend.ADD); mat.uniforms.lag = face.lag; const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; (side < 0 ? face.back : face.front).scene.add(mesh); return {mesh, u: s.bind(mat)}; });
    s.tick(t => {
      const q = t - T, on = q > (o.inner ? 0 : -.13) && t < end; for (const x of ms) x.mesh.visible = on; if (!on) return;
      const S = state(q), [hd, tl] = ends(S);
      for (const x of ms) { x.u.F = S.F * o.speed + o.sd * 90; x.u.vf = S.v * o.speed; x.u.hd = hd; x.u.tl = tl; x.u.age = S.age + o.age; }
    });
    face.subs.push(t => {
      if (!ms[0].mesh.visible) return; const S = state(t - T);
      for (let i = 0; i <= n; i++) {
        const d = mix(from, len, i / n), p0 = at(d, S), p1 = at(d + 8, S), h = .5 * p0.w * o.wide, rr = p0.r * 97;
        const ft = (p1.a - p0.a) * rr, fz = p1.z - p0.z, l = hypot(ft, fz) || 1, ca = -fz / l, cz = ft / l, sn = sin(p0.a), gate = o.inner ? 0 : smooth(seg(p0.z0, 222, 268)) * smooth(seg(sn, -.10, .10));
        const c0 = scr(p0.a, p0.r, p0.z), c1 = scr(p1.a, p1.r, p1.z), lx = hypot(c1[0] - c0[0], c1[1] - c0[1]) || 1, nx = flip * (c1[1] - c0[1]) / lx, ny = -flip * (c1[0] - c0[0]) / lx, cone = o.inner ? 0 : smooth(seg(p0.z0, 290, 400)), K = cellPx(CU, CV + sn * p0.r) / 97.4;
        for (let j = 0; j <= m; j++) {
          const v = j / m * 2 - 1, id = i * (m + 1) + j, bx = c0[0] + nx * v * h * .82 * K, by = c0[1] + ny * v * h * .82 * K, x = cone > 0 ? scr(p0.a + ca * v * h / rr, p0.r + (.10 * (1 - v * v) + v * cz * h * .30 / 97), p0.z + cz * v * h) : c0;
          P.setXYZ(id, cone > 0 ? mix(bx, x[0], cone) : bx, cone > 0 ? mix(by, x[1], cone) : by, 0); Q.setXY(id, d, v); C.setXYZW(id, gate, mix(1, sqrt(sn * sn * .8 + .12), cone), (o.shade ?? mix(.92, .60 + .58 * max(sn, 0), cone)) + .12 * (1 - v * v), p0.w * o.wide);
        }
      }
      P.needsUpdate = Q.needsUpdate = C.needsUpdate = true;
    });
  };
  const CORE = 640;
  [0, 1, 2].forEach(i => layer({inner: true, n: 90, m: 6, len: CORE, sd: 13.3 + i * 4.1, wide: 1, thick: 1.75, foam: .62, speed: 1.35, age: .30 + .07 * i, shade: .95 - .1 * i, flip: 1, from: 0,
    at: (d, S) => { const x = d / CORE, z = d * .93; return {a: i * 2.09 - x * 3.0 + S.twist, r: .10 + .16 * sin(x * 5 + i * 2) ** 2 + 1.1 * smooth(seg(x, .66, 1)) ** 1.5, z: z + 380 * S.gone ** 1.5, z0: z, w: mix(150, 104, seg(x, 0, .3)) + 80 * seg(x, .6, 1)}; },
    ends: S => [mix(-60, CORE + 220, 1 - (1 - clamp(S.q / .19)) ** 1.8), mix(-160, CORE + 220, seg(S.gone, 0, .32) ** 1.2)]}));
  for (const k of [0, 1]) {
    layer({k, dr: 0, da: 0, wide: 1, thick: 1.5, foam: .06, sd: 1.7 + k * 3.1, speed: 1, age: 0});
    layer({k, dr: -.09, da: .16, wide: .62, thick: 1.5, foam: .30, sd: 5.3 + k * 2.3, speed: 1.12, age: -.05});
    layer({k, dr: .13, da: -.12, wide: 1.45, thick: .9, foam: .10, sd: 9.1 + k * 4.7, speed: .9, age: .34});
  }
  const fly = (r, tip) => {
    const k = r() < .5 ? 0 : 1, tb = tip ? .05 + r() ** 1.3 * .66 : r() < .45 ? r() * .18 : r() * .95, o = r() * 2 - 1, sp = .25 + r() * .75, out = 40 + r() ** 2 * 320, lift = (r() - .3) * 120;
    return {k, tb, start() {
      const S = state(tb), lo = max(S.tl, ROAD.lift * .8), hi = min(S.hd - 40, LEN), d = tip ? min(hi, LEN - 20 - 160 * abs(o)) : mix(lo, max(lo, hi), r()), P0 = spot(d, k, S, .1, 0), P1 = spot(d + 8, k, S, .1, 0), a = scr(P0.a, P0.r, P0.z + o * P0.w * .45), b = scr(P1.a, P1.r, P1.z + o * P1.w * .45), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, V0 = S.v * .42 * sp * (tip ? 1.1 : 1);
      const wh = S.om * P0.r * 97 * .24, ox = cos(P0.a) * out - sin(P0.a) * wh, oy = (sin(P0.a) * out + cos(P0.a) * wh) * .66;
      return {x: a[0], y: a[1], vx: (b[0] - a[0]) / l * V0 + ox, vy: (b[1] - a[1]) / l * V0 + oy - lift, front: sin(P0.a) > 0 && P0.z0 > 245, z: P0.z, dead: hi < lo, foot: scr(P0.a, P0.r + .4, 0)[1]};
    }};
  };
  const G = 1150, drag = 3.2, move = (p, q) => { const e = (1 - exp(-q * drag)) / drag; return [p.x + p.vx * e, p.y + p.vy * e + G * .5 * q * q * .8]; };
  for (const front of [true, false]) {
    s.particles(front ? 170 : 130, front ? 71 : 72, r => { let f, p; for (let i = 0; i < 12; i++) { f = fly(r, r() < .3); p = f.start(); if (p.front === front && !p.dead) break; } const L = .22 + r() * .26, z = 7 + r() ** 2 * 15, len = 26 + r() * 58; if (p.front !== front || p.dead || f.tb > .60) return () => null;
      return t => { const q = t - T - f.tb, j = q / L; if (j < 0 || j > 1) return null; const [x, y] = move(p, q); return {x, y, size: len * min(1, q * 14) * (1 - j * .6), wide: z * (1 - j * .75), color: [.75, front ? 1.1 : .7, 0], cover: 1.6 * (1 - j * .55)}; }; }, {frag: BLOB, into: (front ? face.front : face.back).scene, blend: s.blend.ADD});
    s.particles(front ? 1100 : 900, front ? 73 : 74, r => { let f, p; for (let i = 0; i < 12; i++) { f = fly(r, r() < .38); p = f.start(); if (p.front === front && !p.dead) break; } const L = .30 + r() * .55, z = 2.2 + r() ** 4 * 8, br = .6 + r() * .8; if (p.front !== front || p.dead) return () => null;
      return t => { const q = t - T - f.tb, j = q / L; if (j < 0 || j > 1) return null; const [x, y] = move(p, q); if (y > p.foot + 40) return null; return {x, y, size: z * 1.4, wide: z, stretch: .9, color: [.55, .90, 1], gain: br * (front ? 1 : .7) * min(1, q * 20) * (1 - j * j)}; }; }, {frag: BEAD, layer: front ? 'front' : 'floor'});
  }
  for (const z of [0, 1]) s.particles(z ? 900 : 190, 91 + z, r => {
    const k = r() < .5 ? 0 : 1, tb = r() ** 1.25 * .64, d = ROAD.lift + (r() - .62) * 250, o = r() * 2 - 1, up = 90 + r() ** 1.6 * 420, out = r() ** 1.4 * 210, al = (r() - .25) * 420, L = .26 + r() * .34, size = z ? 2 + r() ** 4 * 7 : 9 + r() ** 2 * 15, len = 22 + r() * 40, br = .55 + r() * .8, S = state(tb), P0 = spot(d, k, S), P1 = spot(d + 10, k, S), a = scr(P0.a, P0.r + o * .32, P0.z), b = scr(P1.a, P1.r + o * .32, P1.z), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, w = exp(-tb * 1.1),
      p = {x: a[0], y: a[1], vx: ((b[0] - a[0]) / l * al + cos(P0.a) * out) * w, vy: ((b[1] - a[1]) / l * al + sin(P0.a) * out * .66 - up) * w};
    return t => { const q = t - T - tb, j = q / L; if (j < 0 || j > 1) return null; const [x, y] = move(p, q); return z ? {x, y, size: size * 1.4, wide: size, stretch: .9, color: [.55, .90, 1], gain: br * min(1, q * 20) * (1 - j * j)} : {x, y, size: len * min(1, q * 14) * (1 - j * .55), wide: size * (1 - j * .7), color: [.9, .95, 0], cover: 1.7 * (1 - j * .55)}; };
  }, z ? {frag: BEAD, layer: 'floor'} : {frag: BLOB, into: face.back.scene, blend: s.blend.ADD});
  for (const z of [0, 1]) s.particles(z ? 1700 : 330, 101 + z, r => {
    const k = r() < .5 ? 0 : 1, tb = DOWN - HIT - .16 + r() * .46, S = state(tb), lo = max(S.tl, ROAD.lift + 60), d = mix(lo, max(lo, LEN - 40), r() ** .85), P0 = spot(d, k, S), o = r() * 2 - 1, a = scr(P0.a, P0.r, P0.z + o * P0.w * .45),
      wh = S.om * P0.r * 97 * (.34 + .52 * r()), out = 90 + r() ** 1.6 * 520, vx = -sin(P0.a) * wh + cos(P0.a) * out, vy = (cos(P0.a) * wh + sin(P0.a) * out) * .66 - 50 - r() * 210, L = .24 + r() * .36, size = z ? 2 + r() ** 5 * 7 : 6 + r() ** 2.2 * 14, len = 34 + r() * 84, br = .55 + r() * .85, front = sin(P0.a) > 0;
    if (lo > LEN - 80) return () => null;
    return t => { const q = t - T - tb, j = q / L; if (j < 0 || j > 1) return null; const e = (1 - exp(-q * 3.6)) / 3.6, x = a[0] + vx * e, y = a[1] + vy * e + 210 * q * q;
      return z ? {x, y, size: size * 1.4, wide: size, stretch: 1.25, color: [.55, .90, 1], gain: br * (front ? 1 : .7) * min(1, q * 22) * (1 - j * j)} : {x, y, size: len * min(1, q * 13) * (1 - j * .45), wide: size * (1 - j * .8), color: [.72, front ? 1.1 : .75, 0], cover: 1.45 * (1 - j * .6)}; };
  }, z ? {frag: BEAD, layer: 'front'} : {frag: BLOB, into: face.front.scene, blend: s.blend.ADD});
}
function build(s) {
  const {A, B, C, D} = s.actor, OO = [CU, CV]; A.cell(CU, CV); B.cell(3.0, 5.0);
  const under = (clock = t => t, lift = 6000) => {
    const low = m => (m.renderOrder += lift, m), top = l => (l ?? 'front') === 'front', sink = f => ({value: o => { const q = f({...o, layer: top(o.layer) ? 'floor' : o.layer}); if (top(o.layer)) low(q.mesh); return q; }});
    return Object.create(s, {
      tick: {value: fn => s.tick((t, raw) => fn(clock(t), raw))},
      put: {value: (g, m, layer) => m.fragmentShader.includes('vK.y*19.') ? {renderOrder: 0, visible: false} : layer === 'front' ? low(s.put(g, m, 'floor')) : s.put(g, m, layer)},
      particles: {value: (n, k, make, o = {}) => { const e = typeof o === 'string' ? {frag: o} : o; if (e.frag?.includes('exp(-abs(p.x)*34.)')) return null; const f = !e.into && top(e.layer), q = s.particles(n, k, make, f ? {...e, layer: 'floor'} : e); if (f) low(q.mesh); return q; }},
      quad: sink(o => s.quad(o)), ribbon: sink(o => s.ribbon(o)),
      decal: {value: o => o.layer === 'front' ? (q => (low(q.mesh), q))(s.decal({...o, layer: 'floor'})) : s.decal(o)},
      warp: {value: () => ({on: false, u: {}, set() {}})}});
  };
  sigil(under(undefined, 0), {cell: OO, size: 6.2, emblem: '渦', T0: 0, HIT, T1: 2.7, pal1: PAL.海, pal2: PAL.金, spin: 1.6, whirl: 24, ripple: .35, seed: 3});
  水.vortex(under(), {cell: OO, T: 0, r: 2.5, open: .36, rim: 58, pop: 0, acc: [2.4, 38, HIT], seed: 2});
  const foes = [{who: C, k: 0, end: [9.62, 8.12]}, {who: D, k: 1, end: [7.38, 9.06]}, ...['E', 'F'].filter(n => foe(n)).map((n, i) => ({who: s.actor[n], k: i + 2}))].filter(o => foe(o.who.name) !== null).map(o => {
    const p = foe(o.who.name), du = p ? p[0] - CU : 0, dv = p ? p[1] - CV : 0, r0 = p ? hypot(du, dv) || 1 : 2.72, end = p ? goal(o.who.name) ?? [CU + du * max(1, r0 - 2) / r0, CV + dv * max(1, r0 - 2) / r0] : o.end, off = p ? 0 : o.k * PI;
    const dx = end[0] - CU, dy = end[1] - CV, rE = hypot(dx, dy), aE = p ? atan2(dy, dx) / RAD : ((atan2(dy, dx) / RAD - o.k * 180 + 540) % 360) - 180, a0 = p ? aE - 360 - ((aE - atan2(dv, du) / RAD + 540) % 360 - 180) : FIRST;      // 終わりの角と半径、始まりの角
    const at = t => {
      const q = max(0, t - HIT - .05), a = (t < HIT ? mix(a0, aE - 13, ride(t)) : aE - 13 * exp(-q * 13)) * RAD + off,           // 当たりで3コマ留まり、残った勢いで少し流れて止まる
        rr = mix(r0, rE, smooth(seg(t, .62, HIT)) ** 1.25) + .16 * smooth(seg(t, .12, .34)) * (1 - smooth(seg(t, .42, .85)));
      return [CU + cos(a) * rr, CV + sin(a) * rr, a, rr];
    };
    /** 流される速さ(px/秒)。横と縦 */
    const vel = t => { const [u, v] = at(t - .006), [p, q] = at(t + .006), a = ground(u, v), b = ground(p, q); return [(b[0] - a[0]) / .012, (b[1] - a[1]) / .012]; };
    return {...o, at, vel, a0: a0 * RAD + off};
  });
  for (const f of foes) { const c = f.at(0); f.who.cell(c[0], c[1]); }
  const face = waterFace(s, PAL.海);
  for (const f of foes) {
    const wk = under().ribbon({max: 200, frag: WAKE, u: {sd: 3 + f.k * 5, pw: 0, core: PAL.海.core, mid: PAL.海.mid}});
    s.tick(t => {
      const pw = smooth(seg(t, GO + .10, .95)) * (1 - seg(t, HIT, HIT + .08)); wk.mesh.visible = pw > 0; if (!pw) return;
      const n = 34, span = min(.30, t - GO), w = seg(t, GO, HIT), list = []; wk.u.pw = pw;
      for (const [dr, big] of [[.10, 1], [-.22, .62]]) { const p = []; for (let i = 0; i < n; i++) { const [, , a, rr] = f.at(t - span * (i / (n - 1)) ** 1.25), o = rr + dr + .20 * i / n; p.push(ground(CU + cos(a) * o, CV + sin(a) * o)); } list.push({p, w: x => (46 + 60 * w) * big * (.55 + .75 * x), c: [1, 1, 1, big]}); }
      wk.draw(list);
    });
  }
  for (const f of foes) for (const z of [0, 1]) s.particles(z ? 520 : 76, 81 + f.k * 2 + z, r => {
    const tb = GO - .14 + r() ** .55 * (HIT - GO + .12), [, , a, rr] = f.at(tb), [wx, wy] = f.vel(tb), sp = hypot(wx, wy), side = (r() - .5) * .7, [x0, y0] = ground(CU + cos(a) * (rr + side), CV + sin(a) * (rr + side)), k = .16 + .40 * r(), out = (r() - .25) * (60 + .10 * sp),
      vx = wx * k + cos(a) * out, vy = wy * k + sin(a) * out * .66, up = 60 + r() ** 1.6 * (170 + .16 * sp), L = .22 + r() * .28, size = z ? 1.8 + r() ** 4 * 7 : 6 + r() ** 2 * 11, len = 22 + r() * 46, br = .6 + r() * .7;
    return t => { const q = t - tb, j = q / L; if (j < 0 || j > 1) return null; const e = (1 - exp(-q * 3)) / 3, x = x0 + vx * e, y = y0 + vy * e - up * e + 900 * .5 * q * q;
      return z ? {x, y, size: size * 1.4, wide: size, stretch: 1.2, color: [.55, .90, 1], gain: br * min(1, q * 18) * (1 - j * j)} : {x, y, size: len * min(1, q * 12) * (1 - j * .5), wide: size * (1 - j * .7), color: [.7, 1, 0], cover: 1.4 * (1 - j * .6)}; };
  }, z ? {frag: BEAD, layer: 'floor'} : {frag: BLOB, into: face.back.scene, blend: s.blend.ADD});
  cataract(s, face, {T: HIT, end: 2.72});
  swirl(s, face, {T: HIT - .02, T1: 3.55});
  {
    const rr = s.rng ? s.rng(77) : (() => { let n = 77; return () => (n = (n * 16807) % 2147483647) / 2147483647; })();
    const arms = Array.from({length: 96}, (_, i) => ({a: (i + rr() * .9) / 96 * TAU * 5, r0: .9 + rr() * 1.1, r1: 3.9 + rr() ** 1.2 * 4.8, bend: 1.0 + rr() * .9, w: 20 + rr() ** 2 * 78, L: .24 + rr() * .24, dl: i % 5 < 3 ? rr() ** 2 * .05 : .08 + rr() * .24, sd: rr(), fo: rr() * 2 - 1, up: rr() ** 2 * 120}));
    const q0 = under().ribbon({max: 2200, frag: ARM, u: {core: PAL.海.core, mid: PAL.海.mid, deep: PAL.海.deep}});
    s.tick(t => {
      const q = t - HIT + .004; q0.mesh.visible = q > 0 && q < .86; if (!q0.mesh.visible) return; const list = [];
      for (const o of arms) {
        const j = (q - o.dl) / o.L; if (j <= 0 || j >= 1) continue; const h = 1 - (1 - j) ** 3.2, b = max(0, j - .16) ** 1.5 / .77 * .98; if (h - b < .02) continue; const n = 20, p = [], turn = 5.2 * (1 - exp(-q * 5)) / 1.0 * .55;
        for (let i = 0; i <= n; i++) { const m = mix(b, h, i / n), R = mix(o.r0, o.r1, m), A = o.a + o.bend * m + turn, [x, y] = ground(CU + cos(A) * R, CV + sin(A) * R); p.push([x, y - o.up * 4 * m * (1 - m)]); }
        list.push({p, w: o.w * (1 - .55 * j) * min(1, .4 + j * 8), c: [o.sd, o.fo, 0, 1 - j ** 3]});
      }
      q0.draw(list);
    });
  }
  for (const z of [0, 1]) s.particles(z ? 2300 : 260, 111 + z, r => {
    const a = r() * TAU, d = .7 + r() * 1.5, sp = 700 + r() ** 1.5 * 3000, wh = .55 + r() * .8, ca = cos(a), sa = sin(a), n = hypot(1, wh), vx = (ca - sa * wh) / n * sp, vy = (sa + ca * wh) / n * sp * .66, up = 40 + r() ** 1.7 * 620, L = .28 + r() * .44, dl = r() < .6 ? r() ** 2 * .06 : .05 + r() * .30, size = z ? 2 + r() ** 4 * 8 : 8 + r() ** 2 * 18, len = 40 + r() * 110, br = .7 + r() * .8, [x0, y0] = ground(CU + ca * d, CV + sa * d);
    return t => { const q = t - HIT - dl, j = q / L; if (j < 0 || j > 1) return null; const e = (1 - exp(-q * 5.2)) / 5.2, x = x0 + vx * e, y = y0 + vy * e - up * e * 1.4 + 1000 * .5 * q * q;
      return z ? {x, y, size: size * 1.4, wide: size, stretch: 1.2, color: [.55, .90, 1], gain: br * min(1, .4 + q * 30) * (1 - j * j)} : {x, y, size: len * min(1, .35 + q * 16) * (1 - j * .5), wide: size * (1 - j * .75), color: [.85, 1.1, 0], cover: 1.6 * (1 - j * .55)}; };
  }, z ? {frag: BEAD, layer: 'floor'} : {frag: BLOB, into: face.back.scene, blend: s.blend.ADD});
  {
    const fl = s.decal({cell: OO, size: 19, layer: 'floor', frag: FLARE, u: {k: 0, g: 0, tw: 0, core: PAL.青白.core, mid: PAL.海.mid}});
    s.tick(t => { const q = t - HIT + .004; fl.on = q > 0 && q < .5; if (!fl.on) return; fl.u.k = 2.7 * exp(-q * 14) + .5 * exp(-q * 5) * (1 - seg(q, .3, .5)); fl.u.g = blast(q, 14); fl.u.tw = 3.4 * (1 - exp(-q * 7)); });
  }
  const SEA = {core: PAL.青白.core, mid: [.34, .82, 1], deep: PAL.海.deep}, mid = [ground(CU, CV)[0], ground(CU, CV)[1] - 40], o = {at: mid, pal: SEA, pal2: PAL.海};
  光.gather(s, {at: mid, T: HIT + .012, dur: 1.13, r: 560, n: 380, core: .16, swirl: 3.0, pal: PAL.青白, pal2: PAL.海, warp: 0, layer: 'floor', seed: 3});
  光.glow(s, {cell: OO, T: HIT, r: 7.5, life: 1.6, k: 1.3, pal: PAL.青白, pal2: PAL.海, seed: 5});
  光.nova(s, {...o, T: HIT + .02, size: 1320, life: .44, k: 1.15, up: .8, layer: 'floor', seed: 6});
  光.streaks(s, {...o, T: HIT + .02, n: 340, reach: 820, w: 1.1, life: .48, up: .8, layer: 'floor', seed: 7});
  光.shock(under(), {cell: OO, T: HIT + .01, r: 6.0, h: 104, life: .62, pal: SEA, pal2: PAL.海, dust: [.42, .80, 1.0], thick: .24, warp: 0, seed: 8});
  水.splash(under(), {cell: OO, T: HIT, size: 2.8, power: .95, wet: .5, seed: 9});
  const RISE = DOWN + .10, cells = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.abs(i) + Math.abs(j) < 3 && umiAru(CU + i, CV + j)) cells.push([CU + i, CV + j, RISE]);
  const low = under(undefined, 0), bed = Object.create(low, {decal: {value: o => low.decal({...o, frag: o.frag.replace('g+wb*.20+w2*.07', 'g+wb.yx*.36+w2*.13').replace('noise(g*2.7+4.)', '(fbm(g*2.0+4.)*1.25-.08)').replace('float f = fill(sg, .36, t)', `vec2 rg=g-vec2(${CU.toFixed(2)},${CV.toFixed(2)});float f = fill(sg, .36, t)*smoothstep(-.42,.42,3.95*(1.-exp(-max(0.,t-${RISE.toFixed(3)})*5.2))+(noise(rg/max(length(rg),.01)*2.3+5.)-.5)*.9-length(rg))`)})}});
  水.pool(bed, {cells, out: 2.72, burst: 0, seed: 11});
  水.surge(under(), {cell: OO, T: RISE - .02, r: 2.5, h: 58, run: .46, seed: 12});
  for (const z of [0, 1]) s.particles(z ? 1900 : 110, 95 + z, r => {
    const a = r() * TAU, d = .25 + sqrt(r()) * 2.35, tb = RISE - log(1 - d / 3.95) / 5.2 + (r() - .4) * .05, up = 190 + r() ** 1.5 * 470, out = 40 + r() * 190, L = z ? up / 760 + .08 + r() * .12 : up / 1500 * 1.15 + .05, size = z ? 1.9 + r() ** 5 * 6.5 : 4 + r() ** 2.2 * 9, len = 26 + r() * 50, br = .6 + r() * .8, [x0, y0] = ground(CU + cos(a) * d, CV + sin(a) * d);
    return t => { const q = t - tb, j = q / L; if (j < 0 || j > 1) return null; const e = (1 - exp(-q * 1.6)) / 1.6, x = x0 + cos(a) * out * e, y = y0 + sin(a) * out * .66 * e - up * e + 1500 * .5 * q * q; if (y > y0 + sin(a) * out * .66 * e + 6) return null;
      return z ? {x, y, size: size * 1.4, wide: size, stretch: .9, color: [.55, .90, 1], gain: br * min(1, q * 20) * (1 - j * j * j)} : {x, y, size: len * min(1, q * 12) * (1 - j * .45), wide: size * (1 - j * .75), color: [.55, 1, 0], cover: 1.15 * (1 - j * .8)}; };
  }, z ? {frag: BEAD, layer: 'floor'} : {frag: BLOB, into: face.back.scene, blend: s.blend.ADD});
  s.particles(150, 98, r => { const a = r() * TAU, d = sqrt(r()) * 2.5, tb = 2.42 + r() * .58, L = .40 + r() * .30, [x0, y0] = ground(CU + cos(a) * d, CV + sin(a) * d), up = 26 + r() * 60, z = 3 + r() ** 3 * 6, sw = (r() - .5) * 26;
    return t => { const q = t - tb, j = q / L; if (j < 0 || j > 1) return null; return {x: x0 + sw * j * j - sin(a) * 14 * j, y: y0 - up * easeOut(j), size: z, wide: z, color: [.45, .88, 1], gain: .95 * sin(PI * j) ** 1.3}; }; }, {frag: DOT, layer: 'floor'});
  return t => {
    const q = t - HIT;
    s.dim(q < 0 ? .26 * smooth(seg(t, .10, .7)) + .46 * seg(t, .6, HIT) ** 1.7 : max(.72 * (1 - seg(q, -.005, .035)), .46 * exp(-q * 1.3) * (1 - seg(t, 2.4, 3.2))), [mid[0], mid[1] - 60], 720);
    if (q >= 0) s.shake(21 * exp(-q * 6.5) * cos(q * 45), -32 * exp(-q * 6) * (.5 + .5 * cos(q * 39)));   // 縦は上へだけ。下へ動かすと、画面の上の縁に鏡写しが出る
    else if (t > .3) { const k = .8 + 6.4 * seg(t, .3, HIT) ** 2.4; s.shake(k * sin(t * 47), -k * .5 * (1 + sin(t * 59 + 1))); }                // 揺れも、当たりまで強くなり続ける
    A.px(0, -16 * smooth(seg(t, .25, 1.2)) * (1 - seg(t, HIT - .05, HIT) ** 2) + (q >= 0 ? 7 * exp(-q * 9) : 0));
    for (const f of foes) {
      const w = f.who, [u, v, a] = f.at(t), [wx] = t < HIT ? f.vel(t) : [0], ox = Math.sign(cos(f.a0)), hold = smooth(seg(t, .12, .32)) * (1 - smooth(seg(t, GO + .10, .74)));   // 始めは外へ体を倒して踏ん張り、流され始めたら、流れの向きへ倒れる
      w.cell(u, v); const kick = q > .05 ? [Math.sign(cos(a)) * 15 * blast(q - .05, 14) * exp(-q * 5), -40 * sin(min(1, (q - .05) / .4) * PI) * exp(-q * 1.5)] : [0, 0], tr = hold + (q >= 0 && q < .05 ? 2.2 : 0);
      w.px(ox * 10 * hold + 2.2 * tr * sin(t * 83 + f.k) + kick[0], 1.4 * tr * sin(t * 71) + kick[1]);
      w.turn(1, ox * .27 * hold + clamp(wx / 2600, -.38, .38) * smooth(seg(t, GO, .9)) + (q > .05 ? Math.sign(cos(a)) * .32 * sin(min(1, (q - .05) / .45) * PI) * exp(-q * 2) : 0));
      if (q >= 0) w.flash = q < .06 ? 1 : exp(-(q - .06) * 10);
    }
  };
}

return { info, build };
};
