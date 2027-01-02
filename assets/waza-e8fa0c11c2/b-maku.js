// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_幕」から作った。ここは直さない
export default (yobu) => {
const {ground, cellPx} = yobu("舞台");
const {RAMP, palU} = yobu("部品_流");
const CURT = RAMP + `
vec4 fx(vec2 p){float v=(1.-p.y)*.5,a=((p.x*.5+.5)+hf)*3.14159265;vec2 d=vec2(cos(a),sin(a)),q=d*(1.6+rr*.80)+sd;
  float n=noise(q*1.25+vec2(0.,t*.55)),m=noise(q*3.6+vec2(t*.6,v*1.3-t*1.5)),l=noise(q*9.5+vec2(-t*.4,v*.9-t*2.6)),tp=up*(.38+.62*n);
  float vv=clamp(v/max(tp,.01),0.,1.),c=pow(1.-vv,1.30),st=.14+.62*smoothstep(.36,.90,m)+1.10*pow(smoothstep(.42,.95,l),2.);
  float ft=smoothstep(-.01,.10+.10*m,v);float H=(c*(.14+.80*st)*(.35+.65*ft)+exp(-v*5.)*(.10+.34*m)*ft)*hot*step(.003,up)*mix(1.,smoothstep(.02,.80,sin(a-hf*3.14159265)),sil)*(hw>3.2?1.:smoothstep(hw,hw*.55,abs(mod(a-c0+3.14159265,6.2831853)-3.14159265)));return vec4(ramp(H)*(.26+1.12*H)*smoothstep(.02,.18,H)*k,clamp(H*.30,0.,.5)*k);}`;
const PANEL = RAMP + `
vec4 fx(vec2 p){float v=(1.-p.y)*.5,a=((p.x*.5+.5)+hf)*3.14159265,dd=mod(a-c0+3.14159265,6.2831853)-3.14159265,da=abs(dd)/hw;if(da>1.||v>up*1.05)return vec4(0.);vec2 q=vec2(dd*1.5,v*1.4)+sd;
  float n=noise(q*2.0+vec2(t*.35,-t*.6)),m=fbm(q*3.4+n*1.6-vec2(0.,t*.8)),sd_=smoothstep(1.,.38,da+(n-.5)*.22),e0=.80*up+(n-.5)*.05,tf=smoothstep(e0+.13*up,e0,v),ft=exp(-v*9.),bd=exp(-abs(v-e0)*34.)+.45*exp(-abs(v-e0)*9.),sw=exp(-pow((v/max(up,.01)-fract(t*.42+.1)*1.3)*5.,2.));
  float H=((.17+.30*m*m+.16*sw)*(hf<.5?.55:1.1)+.34*ft+bd*(.16+.62*smoothstep(.25,.85,noise(vec2(dd*2.6+sd,t*.9)))))*hot*mix(sd_,1.,.12)*smoothstep(1.,.86,da)*tf;return vec4(ramp(H*.90)*(.14+1.05*H)*smoothstep(0.,.12,H)*k,clamp(H*.55,0.,.62)*k);}`;
const ring = (s, {cell, pal, seed = 1, n = 80, sil = 0, c0 = 0, hw = 9, frag = CURT}) => { const at = typeof cell === 'function' ? cell : () => cell, M = [0, 1].map(hf => { const m = s.material(frag, {k: 0, up: 0, hot: 1, rr: 1, hf, sil, c0, hw, sd: seed * 2.7, ...palU(pal)}), g = new s.THREE.PlaneGeometry(1, 1, n, 1), mesh = s.put(g, m, hf ? 'floor' : 'front'); return {hf, g, mesh, u: s.bind(m)}; });
  return {set(r0, h, {k = 1, up = 1, hot = 1, T = 0} = {}) { const [U, V] = at(); for (const {hf, g, mesh, u} of M) { mesh.visible = k > .003 && r0 > .02; if (!mesh.visible) continue; const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = (uv.getX(i) + hf) * Math.PI, r = r0 * (1 + .022 * Math.sin(a * 5 + T * 2.1) + .016 * Math.sin(a * 11 - T * 3.3) + .010 * Math.sin(a * 23 + T * 4)), x = U + Math.cos(a) * r, y = V + Math.sin(a) * r, [X, Y] = ground(x, y); p.setXY(i, X, Y - uv.getY(i) * h * cellPx(x, y) / 97.4); } p.needsUpdate = true; u.k = k; u.up = up; u.hot = hot; u.rr = r0; } }}; };
const SHEEN = RAMP + `
vec4 fx(vec2 p){p.y=-p.y;vec2 c=p*R0;float r=length(c);if(r>R0)return vec4(0.);float w0=(noise(c*.55+sd)-.5)*.50,x=r-rr,f=abs(x)/max(x>0.?wo:wi,.02);vec2 d=rot(w0*min(f,1.5))*(c/max(r,1e-3)),q=d*(1.6+rr*.80)+sd;
  float n=noise(q*1.25+vec2(0.,t*.55)),m=noise(q*3.6+vec2(t*.6,-t*1.5)),l=noise(q*9.5+vec2(-t*.4,-t*2.6)),s_=noise(c*1.7+sd-d*t*.8);
  float s2_=noise(c*.75-sd+d*t*.5),band=.50+.52*smoothstep(.28,.90,m)*exp(-f*.35)+.45*pow(smoothstep(.40,.95,l),2.)*exp(-f*3.2),H=exp(-f*1.35)*mix(band,.80+.25*l,even)*mix(.52+.60*n,.84,even)*(.30+.60*s_+.62*s2_)*smoothstep(lim+.9,lim-.5,r)*hot;
  return vec4(ramp(H*.80)*(.10+.92*H)*smoothstep(.0,.22,H)*k,clamp(H*.14,0.,.2)*k);}`;
const sheen = (s, {cell, R = 3, pal, seed = 1, lim = R * .9, even = 0}) => { const m = s.decal({cell, size: R * 2, layer: 'floor', frag: SHEEN, u: {R0: R, lim, even, k: 0, rr: 1, wi: 1, wo: 1, hot: 1, sd: seed * 2.7, ...palU(pal)}}); return {set(k, {r = 1, wi = 1, wo = 1, hot = 1} = {}) { m.on = k > .003; if (!m.on) return; const u = m.u; u.k = k; u.rr = r; u.wi = wi; u.wo = wo; u.hot = hot; }}; };
/** 障壁の面。ring と同じ使い方。c0 向き、hw 半分の幅(ラジアン)。up は立ち上がった高さの割合 */
const panel = (s, o) => ring(s, {...o, frag: PANEL});

return { ring, sheen, panel };
};
