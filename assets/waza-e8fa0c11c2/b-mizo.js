// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_溝」から作った。ここは直さない
export default (yobu) => {
const {RAMP, palU} = yobu("部品_流");
const {cos, sin} = Math;
const GRV = RAMP + `
float wr(float a){return mod(a+3.14159,6.28318)-3.14159;}
vec4 fx(vec2 p){vec2 q=vec2(p.x,-p.y)*R0;float l=length(q);if(l>R0)return vec4(0.);float s=wr(atan(q.y,q.x)-phi)*sgn/(2.*spn)+.5;if(s<-.06||s>1.06)return vec4(0.);
  float tp=smoothstep(-.01,.16,s)*smoothstep(1.01,.80,s),wb=(noise(vec2(s*15.+sd,2.))-.5)*.075+(noise(vec2(s*44.+sd,7.))-.5)*.03,dr=l-rad-wb,ad=abs(dr),cr=pow(ridge(q*2.9+sd),7.),H=0.,hot=0.;
  for(int i=0;i<3;i++){float fi=float(i),ag=(i==0?tt.x:i==1?tt.y:tt.z)-du*s;if(ag<0.)continue;float am=i==0?.72:i==1?1.0:1.75,ka=i==0?2.5:i==1?2.0:1.05,w=(i==0?.036:i==1?.052:.088)*(.30+.70*tp),on=smoothstep(0.,.010,ag),hh=am*exp(-ag*ka)*on;
    H+=hh*(exp(-pow(dr/w,2.))*1.25+exp(-ad/(w*3.4))*.36);hot+=hh;
    H+=on*exp(-ag*13.)*(.55+.35*fi)*smoothstep(.30,rad,l)*smoothstep(rad+.05,rad-.01,l)*pow(l/rad,2.6)*(.10+1.15*pow(noise(vec2(l*15.+fi*5.,s*2.4)),1.7));
    H+=exp(-pow((ag-.008)/.013,2.))*exp(-pow(dr/(.10+.05*fi),2.))*2.2;}
  H+=cr*exp(-ad/.17)*hot*.62;H*=mix(.25,1.,tp)*(.80+.35*noise(q*6.+vec2(0.,t*1.6)));return vec4(ramp(H*.84)*(.04+1.05*H)*k,clamp(H*.42,0.,.75)*k);}`;
const groove = (s, {cell, R = 2.7, rad = 1.55, phi = 0, sp = 1.15, du = .10, sg = 1, pal, seed = 1}) => { const m = s.decal({cell, size: R * 2, layer: 'floor', frag: GRV, u: {R0: R, rad, phi, spn: sp, sgn: sg, du, k: 0, tt: [-1, -1, -1], sd: seed * 2.1, ...palU(pal)}}), ang = x => phi + sg * (x - .5) * 2 * sp; return {at: (x, r = rad) => [cell[0] + cos(ang(x)) * r, cell[1] + sin(ang(x)) * r], tan: x => [-sin(ang(x)) * sg, cos(ang(x)) * sg], out: x => [cos(ang(x)), sin(ang(x))], set(k, T) { m.on = k > .003 && T.some(x => x > 0); if (m.on) { m.u.k = k; m.u.tt = T; } }}; };

return { groove };
};
