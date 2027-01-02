// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_嵐窓」から作った。ここは直さない
export default (yobu) => {
const {palU} = yobu("部品_流");
const EYE = `
float f3(vec2 p){return .52*noise(p)+.30*noise(p*2.13+3.7)+.18*noise(p*4.5+8.1);}
mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec4 fx(vec2 p){vec2 c=vec2(p.x,-p.y)*RM;float r0=length(c);if(r<.02||r0>r+.75)return vec4(0.);
  float en=f3(rt(1.5*log(r0+.05)-sp*.55)*c*1.15+sd),ed=r*(.97)+(en-.5)*.62*min(1.,r),m=smoothstep(ed+.07,ed-.22,r0);                      // 窓の縁。雲がちぎれて掛かる
  float j=.14*hash(floor(p*RM*140.))+.3,T=1.;vec3 L=vec3(0.);float S=r/RM*2.3+.05;
  for(int i=0;i<22;i++){float d=(float(i)+j)/22.;vec2 q=c-vec2(0.,1.15*D*d*(1.-lift*.6));float R=length(q)+.02,l=log(R/S+.02),eye=mix(.66,.07,pow(d,.55))*S;
    vec2 u=rt(2.15*l-sp*(.55+.85*d))*q/pow(R,.42)*2.6/sqrt(S)+vec2(d*5.3+sd,d*2.9);float n1=.62*noise(u)+.38*noise(u*2.1+3.7),nb=.62*noise(u+vec2(.20,-.17))+.38*noise(u*2.1+vec2(4.12,3.35)),n=n1*.80+.20*noise(u*5.3+8.1)+.06*noise(u*11.+1.7)-.03;
    float w=smoothstep(eye,eye+.34*S,R)*smoothstep(1.6*S,1.0*S,R),den=w*smoothstep(.36+.06*d,.66,n),sh=clamp(.42+(n1-nb)*3.1,0.,1.);                  // 光の来る側だけ明るい
    float cg=core*exp(-R*R/(S*S)*2.2)*(.35+1.5*d),fg=f1.z*exp(-dot(q-f1.xy,q-f1.xy)*1.7)+f2.z*exp(-dot(q-f2.xy,q-f2.xy)*1.7)+f3_.z*exp(-dot(q-f3_.xy,q-f3_.xy)*1.7);fg/=1.+.45*fg;
    vec3 a=s3*(.30+1.75*sh*sh)*(1.-.62*d)+(s2*1.1+s1*.40*cg)*cg*(.25+1.1*sh)+(k2*1.1+k1*.9*fg)*fg*(.18+1.25*sh);float al=1.-exp(-den*1.05);L+=T*al*a;T*=1.-al;if(T<.03)break;}
  vec2 b=c-vec2(0.,1.15*D*(1.-lift*.6));float R=length(b)/S;L+=T*(s2*.9+s1*1.3*core)*core*exp(-R*R*11.)*1.5+T*s3*.16;
  float rim=exp(-pow((r0-ed+.10)/.13,2.))*(.20+.9*(f1.z+f2.z+f3_.z)*.3+.4*core)*smoothstep(.38,.72,en);L+=s2*rim*.42;
  return vec4(L,.985)*m*k;}`;
function stormEye(s, {cell, R = 2.5, D = 2.1, seed = 1, pal, zap}) {
  const at = typeof cell === 'function' ? cell : () => cell, RM = R + .7, m = s.decal({cell: at(), size: RM * 2, div: 32, frag: EYE, u: {RM, D, sd: seed * 3.17 % 17, r: 0, sp: 0, core: 0, lift: 0, k: 1, f1: [0, 0, 0], f2: [0, 0, 0], f3_: [0, 0, 0], k1: zap.core, k2: zap.mid, ...palU(pal)}});
  return {u: m.u, set({r = 0, sp = 0, core = 0, fl = [], k = 1, lift = 0}) { m.on = r > .03 && k > .003; if (!m.on) return; Object.assign(m.u, {r, sp, core, k, lift, f1: fl[0] ?? [0, 0, 0], f2: fl[1] ?? [0, 0, 0], f3_: fl[2] ?? [0, 0, 0]}); }};
}

return { stormEye };
};
