// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_膜」から作った。ここは直さない
export default (yobu) => {
const {palU} = yobu("部品_流");
const MEM = `
float hg(vec2 p){vec2 q=(p-c0)*vec2(asp,1.);float r=length(q),x=(r-rr)*5.2;return -.42*dent*exp(-r*r*11.)-.10*dent*exp(-r*r*2.4)+rk*.085*sin(x*2.6)*exp(-x*x*.55)*smoothstep(.02,.16,r)+.20*fbm(p*1.15+vec2(sd,-t*.30));}
vec4 fx(vec2 p){float e=.014,h=hg(p);vec2 g=vec2(hg(p+vec2(e,0.))-h,hg(p+vec2(0.,e))-h)/e;vec3 n=normalize(vec3(-g.x*.95+p.x*.95,-g.y*.95+p.y*.30,1.));
  float nn=fbm(p*2.6+sd),ed=smoothstep(1.,.80,length(p*vec2(1.,.94))+(nn-.5)*.16),fr=pow(clamp(1.-n.z,0.,1.),1.15);vec3 R=vec3(2.*n.z*n.xy,2.*n.z*n.z-1.);
  float a1=pow(max(dot(R,normalize(vec3(-.62,.70,.50))),0.),20.),a2=pow(max(dot(R,normalize(vec3(.78,.10,.62))),0.),9.),a3=pow(max(dot(R,normalize(vec3(-.10,-.85,.52))),0.),12.);
  float hr=length((p-c0)*vec2(asp,1.)),lt=heat*(.95*exp(-hr*hr*22.)+.42*exp(-hr*2.6)*(.35+1.3*fr+1.5*a2));
  float sk=smoothstep(-.35,.75,n.y+.35*n.x);vec3 c=mix(s3*.5,s2*.42,sk)+s2*(.55*fr+.42*a2+.30*a3)+s1*(1.5*a1+.40*a2*a2)+mix(h2,h1,clamp(lt*.62,0.,1.))*lt;
  return vec4(c*ed*k,clamp(.34+.42*fr+.34*a1+.3*lt,0.,.80)*ed*k);}`;
const membrane = (s, {pal, hot, seed = 1, layer = 'front'}) => { const m = s.quad({size: 10, layer, frag: MEM, u: {k: 0, c0: [0, 0], asp: 1, dent: 0, rr: -1, rk: 0, heat: 0, h1: hot.core, h2: hot.mid, sd: seed * 3.3, ...palU(pal)}});
  return {set({at, w, h, k, c, dent = 0, rr = -1, rk = 0, heat = 0}) { m.on = k > .003; if (!m.on) return; m.set(at[0], at[1], w, h); Object.assign(m.u, {k, c0: [(c[0] - at[0]) / (w / 2), -(c[1] - at[1]) / (h / 2)], asp: w / h, dent, rr, rk, heat}); }}; };
const {RAMP: RAMP_, palU: palU_} = yobu("部品_流");
const DIMPLE = RAMP_ + `
vec4 fx(vec2 p){vec2 q=vec2(dot(p,dv),dot(p,vec2(-dv.y,dv.x)));q.x+=.20*q.y*q.y;vec2 e=vec2(q.x/fs,q.y);float r=length(e);if(r>1.)return vec4(0.);float a=atan(e.y,e.x),ro=r+.05*(noise(vec2(cos(a),sin(a))*1.7+sd+rr)-.5);
  float w=(ro-rr)*6.,pk=exp(-w*w),in_=smoothstep(rr+.08,rr-.22,ro)*exp(-ro*1.3)*dk,am=pk*.95+in_*.75,ph=ro*25.-t*17.,dh=-sin(ph)*am;
  vec3 m=normalize(vec3(dh*1.7*cos(a),dh*1.7*sin(a),1.));float s1_=pow(max(dot(m,normalize(vec3(-.50,.55,.62))),0.),11.),s2_=pow(max(dot(m,normalize(vec3(.72,-.25,.60))),0.),16.),lim=smoothstep(1.,.50,r);
  float H=(s1_*1.55+s2_*.85+.16*am)*am*lim,ht=exp(-r*r*10.)*heat;vec3 c=ramp(H*.95)*(.05+1.15*H)+mix(q2,q1,clamp(ht*.8,0.,1.))*ht;
  return vec4(c*k,clamp(am*lim*.42+ht*.3,0.,.75)*k);}`;
const dimple = (s, {pal, hot, seed = 1, fs = .40, layer = 'front'}) => { const m = s.quad({size: 10, layer, frag: DIMPLE, u: {k: 0, rr: 0, dk: 0, heat: 0, fs, dv: [1, 0], sd: seed * 3.3, q1: hot.core, q2: hot.mid, ...palU_(pal)}});
  return {set({at, dir, r, k, rr, dk = 1, heat = 0}) { m.on = k > .003; if (!m.on) return; m.set(at[0], at[1], r * 2, r * 2); const u = m.u; u.k = k; u.rr = rr; u.dk = dk; u.heat = heat; u.dv = [dir[0], -dir[1]]; }}; };

return { membrane, dimple };
};
