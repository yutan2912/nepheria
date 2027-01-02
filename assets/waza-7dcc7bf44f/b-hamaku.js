// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_刃膜」から作った。ここは直さない
export default (yobu) => {
const {clamp, seg, mix, smooth, ground, cellPx} = yobu("舞台");
const {sin, cos, exp, PI, max, min, atan2, pow} = Math;
const FRAG = `
float h1(float n){return fract(sin(n*127.1+sd*3.7)*43758.5453);}
vec4 fx(vec2 p){
  float age=col.x, al=col.z, L=col.w, q=p.y, gq=max(length(vec2(dFdx(q),dFdy(q))),1e-4), d=q/gq/sc, Wp=1./gq/sc; if(al<=0.||age<0.)return vec4(0.);   // d: 外の縁からの px、Wp: 膜の幅 px(どちらも、幅 .95マスの時の大きさに直した数)
  float x=p.x*L/sc, open=1.-exp(-age*15.), ln=smoothstep(0.,.13,p.x)*(1.-smoothstep(.94,1.,p.x)), old=age/life;
  vec2 f=vec2(x/120.-age*.8+sd*3.1, d/34.+sd);
  float big=fbm(f*vec2(.9,.55))-.48, mid=fbm(f*vec2(2.2,1.5)+big*2.)-.48, fib=ridge(vec2(f.x*.9+mid*.9, f.y*2.6+big*3.4)), fin=noise(vec2(x/9.+mid*6., d/2.6))-.5;
  float e=(1.5+4.6*smoothstep(-.22,.26,big+.6*mid))*mix(1.,.42,smoothstep(.08,.7,old))*ln, keep=smoothstep(-.10,.06,.34+mid+.5*big+.25*fin-.95*smoothstep(.25,1.,old));
  float blade=(1.-smoothstep(e,e+1.3,abs(d-e)))*keep*ln;
  float g0=2.*e+.4, g=(3.5+10.*smoothstep(-.2,.3,mid+.4*big))*ln*open, groove=smoothstep(g0-1.2,g0+.5,d)*(1.-smoothstep(g0+g,g0+g+1.5+7.*fib,d))*smoothstep(-.2,.05,.5+mid-old)*(1.-smoothstep(.34,.66,old))*smoothstep(.15,.75,ln);
  float str=ridge(vec2(x/210.-age*.5+sd, d/8.5+big*4.5+mid*1.5))-.48;      // 流れに沿った細い帯。歳を取ると、ここから裂けて筋になる
  float fld=.80-.80*q+1.15*big+.75*mid+.30*(fib-.48)+.10*fin+str*mix(.25,1.5,smoothstep(.15,.8,old))-(-.16+1.55*smoothstep(.12,1.,old))-.3*(1.-ln);
  float hz=1e3, cx=x/58.; for(int k=-1;k<=1;k++){ float i=floor(cx)+float(k), a=h1(i), b=h1(i+17.), c=h1(i+41.), R=max(age-(.06+.26*a)*life/.62,0.)*(80.+120.*b); if(R<=0.)continue; vec2 v=vec2(x-(i+.15+.7*b)*58., d-(.28+.55*c)*Wp); v.x*=.42; hz=min(hz, length(v)+(noise(vec2(x/8.,d/5.)+i)-.5)*9.-R); }
  float film=smoothstep(0.,.035,fld)*smoothstep(-.8,.8,hz)*smoothstep(g0,g0+3.,d)*(1.-smoothstep(.95,1.,q))*smoothstep(.12,.55,ln);
  float foam=clamp(max((1.-smoothstep(.03,.13+.10*fin,fld))*smoothstep(-.005,.02,fld), (1.-smoothstep(1.2,6.+5.*fin,hz))*step(-.8,hz)),0.,1.)*smoothstep(g0+4.,g0+12.,d)*mix(.75,1.,noise(vec2(x/5.,d/3.)));
  float ys=(d-g0-g)/Wp, l1=abs(ys-.16-.16*big-.05*sin(x/37.))*Wp, l2=abs(ys-.40-.30*mid-.10*big)*Wp, l3=abs(ys-.60-.34*big+.1*mid)*Wp, sl=max((1.-smoothstep(.7,2.1,l1))*smoothstep(-.06,.16,mid+.3*fin), max((1.-smoothstep(.5,1.7,l2))*smoothstep(-.02,.18,big+.4*fin), (1.-smoothstep(.4,1.5,l3))*smoothstep(0.,.2,mid-.3*big)))*open;
  float crest=.70+.42*sin(q*3.3+.25), tone=clamp((.46+1.0*big+.7*mid+.55*(fib-.48))*crest*1.22,0.,1.), hl=pow(fib*1.12,8.)*smoothstep(.30,.62,tone);
  float ba=clamp(.26+.66*tone+.16*(1.-q)-.16*smoothstep(.5,1.,q),.14,.90);
  vec3 rgb=mix(deep,mid_,tone*tone*1.15+.04)*ba+core*(hl*1.2+.30*pow(tone,4.)); float a=ba; rgb=mix(rgb,core*1.5,sl*.85); a=mix(a,1.,sl*.85);
  rgb=mix(rgb,core*mix(1.25,.85,old),foam*.92); a=mix(a,1.,foam*.92); rgb*=film; a*=film;
  float gk=groove*.90; rgb=rgb*(1.-gk)+deep*.10*gk; a=mix(a,1.,gk);
  rgb=mix(rgb,core*mix(2.6,1.15,smoothstep(.05,.45,old)),blade); a=max(a,blade);
  if(ele>0.){ float tk=floor(t*30.), y=g0+5.+(.16*Wp+5.)*(noise(vec2(x/26.,tk*3.1+sd))*.7+noise(vec2(x/8.,tk*5.3))*.5), w=1.1+1.5*noise(vec2(x/40.,tk)); float on=step(.34,noise(vec2(x/70.,tk*1.7+9.)))*ln*ele, li=(1.-smoothstep(w,w+1.2,abs(d-y)))*on; rgb=mix(rgb,zc*2.6,li); a=max(a,li); rgb+=zm*exp(-abs(d-y)/6.)*.40*on*open*(1.-smoothstep(.3,.6,old)); }
  return vec4(rgb,a)*al;
}`;
/**
 * cell 振りの中心(マス)、dir 当てる向き(盤の上)、R 刃の半径(マス)、span 振る角、width 膜の幅(マス)、h 高さpx、tilt 片側を持ち上げる量px、turn 1=右回り -1=左回り
 * T0〜T1 刃が端から端まで走る時刻、life 膜の寿命(秒)。set(t, 雷の強さ)。at(s, t) は弧の s の所の画面の位置(粒を出す所に使う)
 */
function 刃膜(s, {pal, mid = pal.mid, deep = pal.deep, zap = pal, cell: [cu, cv], dir: [fx, fy], R = 1.1, span = 2.5, width = .55, h = 46, tilt = 16, turn = 1, T0, T1, life = .62, seed = 1, layer = 'front'}) {
  const N = 84, M = 7, n = (N + 1) * (M + 1), {THREE} = s, g = new THREE.BufferGeometry(), A = (k) => { const a = new THREE.BufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; }, P = A(3), U = A(2), C = A(4), I = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { U.setXY(i * (M + 1) + j, i / N, j / M); if (i < N && j < M) { const o = i * (M + 1) + j; I.push(o, o + 1, o + M + 1, o + 1, o + M + 2, o + M + 1); } }
  g.setAttribute('position', P); g.setAttribute('aUv', U); g.setAttribute('aC', C); g.setIndex(I);
  const m = s.material(FRAG, {core: pal.core, mid_: mid, deep, zc: zap.core, zm: zap.mid, sd: seed, sc: width * cellPx(cu, cv) / 92.5, life, ele: 0}, 'ribbon'), mesh = s.put(g, m, layer), u = s.bind(m), th = atan2(fy, fx), L = R * span * 97.4 * cellPx(cu, cv) / 97.4, born = (x) => mix(T0, T1, pow(x, .8));
  const at = (x, q, t) => {                                         // 弧の x(0〜1)、幅の q(0 外の縁〜1)
    const a = max(t - born(x), 0), op = 1 - exp(-a * 15), ends = smooth(seg(x, 0, .34)) * (1 - smooth(seg(x, .80, 1))), w = width * (.10 + .74 * op + .30 * seg(a, 0, life)) * (.06 + .94 * ends), r = R * (1 + .09 * (1 - exp(-a * 4))) - w * q, f = th + turn * ((x - .5) * span + .16 * (1 - exp(-a * 4.5)));
    const H = max(h + turn * tilt * sin((x - .5) * span) - 150 * a * a + op * (15 * sin(q * PI) - 9 * q), 2), cx = cu + r * cos(f), cy = cv + r * sin(f), [X, Y] = ground(cx, cy); return [X, Y - H * cellPx(cx, cy) / 97.4];
  };
  return {u, mesh, at, born, set(t, ele = 0) {
    const on = t >= T0 && t < T1 + life * 1.2; mesh.visible = on; if (!on) return; u.ele = ele;
    const hd = clamp(pow(clamp((t - T0) / (T1 - T0), 0, 1), 1 / .8), 0, 1);
    for (let i = 0; i <= N; i++) { const x0 = i / N, x = min(x0, hd), a = t - born(x), al = x0 > hd + 1 / N ? 0 : 1 - smooth(seg(a, life * .82, life * 1.16)); for (let j = 0; j <= M; j++) { const k = i * (M + 1) + j, p = at(x, j / M, t); P.setXYZ(k, p[0], p[1], 0); U.setXY(k, x, j / M); C.setXYZW(k, max(a, 0), 0, al, L); } }
    P.needsUpdate = U.needsUpdate = C.needsUpdate = true;
  }};
}

return { 刃膜 };
};
