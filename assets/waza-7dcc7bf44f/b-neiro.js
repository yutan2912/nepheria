// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_音」から作った。ここは直さない
export default (yobu) => {
const {ground, cellPx} = yobu("舞台");
const {RAMP, palU} = yobu("部品_流");
const {abs, PI} = Math;
const VIB = RAMP + `
float vib(float d,float a,float w,float ph){float z=abs(d)/max(a,.0005),e=smoothstep(1.+w/max(a,.002),1.-.3*w/max(a,.002),z);return e*(.16+.62*pow(min(z,1.),5.))*smoothstep(0.,w*1.5,a)+1.05*exp(-pow((d-a*sin(ph))/w,2.))+.16*exp(-max(abs(d)-a,0.)/(w*3.2));}
`;
const STR = VIB + `
vec4 fx(vec2 p){p.y=-p.y;float l=length(p);if(l>1.)return vec4(0.);vec2 P=p*R0,g=cc+P;float d=length(P),q=t-T0-d*sp;if(q<=0.)return vec4(0.);
  float i=floor(g.y+.5),y=g.y-i,h=fract(sin(i*12.99)*4375.85),s=(g.x+mod(i,2.))*.5,en=abs(sin(3.14159*s)),fr=exp(-q*9.),fall=1./(1.+d*fa);
  float a=amp*en*(.62+.6*h)*fall*(1.-exp(-q*40.)),w=.016+.010*fr,H=vib(y,a,w,t*(52.+9.*h)+i*2.1)*(.34+.5*hum+1.1*fr)*fall;
  float n=noise(vec2(g.x*2.3-q*3.,i*3.1+sd));H*=.72+.5*n;float x=abs(fract(g.x-.5)-.5);H+=exp(-x*x*900.)*exp(-y*y*9.)*(.10*hum+.5*fr)*fall;
  H*=smoothstep(1.,.72,l+(noise(P*.9+sd)-.5)*.22);return vec4(ramp(H)*(.25+1.15*H)*smoothstep(.015,.14,H)*k,clamp(H*.42,0.,.6)*k);}`;
const strings = (s, {cell, R = 3, pal, seed = 1, T0 = 0, sp = .03, fa = .16}) => { const at = typeof cell === 'function' ? cell : () => cell, m = s.decal({cell: at(), size: R * 2, frag: STR, u: {R0: R, cc: at(), k: 0, amp: .2, hum: 1, T0: (s.real ?? (x => x))(T0), sp, fa, sd: seed * 2.7, ...palU(pal)}});
  return {u: m.u, set(k, o = {}) { m.on = k > .003; if (!m.on) return; m.move(...at(), R * 2); m.u.cc = at(); m.u.k = k; for (const n in o) m.u[n] = o[n]; }}; };
const FEN = VIB + `
vec4 fx(vec2 p){float v=(1.-p.y)*.5,x=p.x*.5+.5,jx=x+amp*.035*sin(t*(61.)+sd*3.+v*5.),n=noise(vec2(jx*4.+sd,v*1.2-t*.7)),a=noise(vec2(jx*13.-sd,v*.9-t*1.2)),b=noise(vec2(jx*31.+sd*2.,v*.7-t*1.9)),tp=up*(.74+.26*n);
  float vv=clamp(v/max(tp,.01),0.,1.),c=pow(1.-vv,1.35)*step(.002,up),st=.30+.55*smoothstep(.35,.9,a)+.60*pow(smoothstep(.40,.95,b),2.);float H=c*(.20+.55*st)*(.62+.9*hot)+exp(-v*13.)*(.55+.5*hot)*(.6+.6*n)+exp(-pow((v-up*.9)*9.,2.))*hot*.30*c;
  H*=step(.002,up);return vec4(ramp(H)*(.30+1.05*H)*smoothstep(.02,.16,H)*k,clamp(H*.36,0.,.58)*k);}`;
/** r 中心から辺まで(マス)。奥の2辺は駒の下、手前の2辺は駒の上に描く */
const fence = (s, {cell: [U, V], pal, h = 78, r = .47, seed = 1, rows = 4}) => {
  const y0 = ground(U, V)[1], sides = [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].map(([a, b, c, d], i) => { const A = [U + a * r, V + b * r], B = [U + c * r, V + d * r], front = ground((A[0] + B[0]) / 2, (A[1] + B[1]) / 2)[1] > y0 + 1;
    const m = s.material(FEN, {k: 0, up: 0, amp: .3, hot: 0, rw: rows, sd: seed * 1.7 + i, ...palU(pal)}), g = new s.THREE.PlaneGeometry(1, 1, 8, 1), mesh = s.put(g, m, front ? 'front' : 'floor'); return {A, B, g, mesh, u: s.bind(m)}; });
  return {set(k, {up = 1, amp = .3, hot = 0} = {}) { for (const {A, B, g, mesh, u} of sides) { mesh.visible = k > .003 && up > .003; if (!mesh.visible) continue; const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = uv.getX(i), x = A[0] + (B[0] - A[0]) * a, y = A[1] + (B[1] - A[1]) * a, [X, Y] = ground(x, y); p.setXY(i, X, Y - uv.getY(i) * h * cellPx(x, y) / 97.4); } p.needsUpdate = true; u.k = k; u.up = up; u.amp = amp; u.hot = hot; } }}; };
const SAND = RAMP + `
float ch(vec2 a,vec2 q){return cos(a.x*q.x)*cos(a.y*q.y)-cos(a.y*q.x)*cos(a.x*q.y);}
vec4 fx(vec2 p){p.y=-p.y;vec2 P=p*R0/max(sc,.02);float r=length(P);if(r>RR||length(p)>1.)return vec4(0.);float n=noise(P*1.7+sd);vec2 Q=P*3.14159/RR+(n-.5)*.10;
  float f=mix(ch(na,Q),ch(nb,Q),mk),w=max(fwidth(f),.0002),d=abs(f)/w,g=noise(P*34.+sd),g2=noise(P*71.-sd),gr=smoothstep(.42,.86,g)*.9+smoothstep(.52,.9,g2)*1.1;
  float wd=3.2+9.*blur,ln=exp(-d*d/(wd*wd))*(1.-.45*blur),gl=exp(-abs(f)*(3.6-1.8*blur));float H=ln*(.52+.80*gr)+gl*(.13+.34*gr*gr)+.05*gr*blur;
  H*=smoothstep(RR,RR*.70,r+(n-.5)*.34)*hot;return vec4(ramp(H)*(.25+1.15*H)*smoothstep(.03,.16,H)*k,clamp(H*.40,0.,.6)*k);}`;
const CH = ([n, m], [x, y]) => Math.cos(n * x) * Math.cos(m * y) - Math.cos(m * x) * Math.cos(n * y);
const sand = (s, {cell, R = 1.8, pal, seed = 1}) => { const at = typeof cell === 'function' ? cell : () => cell, m = s.decal({cell: at(), size: R * 2, frag: SAND, u: {R0: R, RR: R * .98, k: 0, sc: 1, na: [1, 2], nb: [1, 2], mk: 0, blur: 0, hot: 1, sd: seed * 3.3, ...palU(pal)}});
  return {u: m.u, R: R * .98, set(k, {a, b, ...o} = {}) { m.on = k > .003; if (!m.on) return; m.move(...at(), R * 2); m.u.k = k; if (a) m.u.na = a; if (b) m.u.nb = b; for (const n in o) m.u[n] = o[n]; }}; };
/** 模様の線の上の点(マス。中心から)。砂の粒を置くのに使う */
const onLine = (nm, R, r) => { for (let i = 0; i < 60; i++) { const a = r() * PI * 2, d = R * .9 * Math.sqrt(r()), x = Math.cos(a) * d, y = Math.sin(a) * d; if (abs(CH(nm, [x * PI / R, y * PI / R])) < .10) return [x, y]; } return [0, 0]; };

return { strings, fence, CH, sand, onLine };
};
