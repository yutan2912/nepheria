// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_晶」から作った。ここは直さない
export default (yobu) => {
const {RAMP, palU} = yobu("部品_流");
const FACET = RAMP + `
vec2 h2(vec2 p){return vec2(hash(p+3.7),hash(p*1.7+11.3));}
vec4 fx(vec2 p){p.y=-p.y;vec2 P=p*R0;float ro=length(P);if(ro>R0)return vec4(0.);
  P*=1.+fold*fold*2.6;                                                    // 畳む時は、面の並びごと中心へ縮む
  vec2 x=P*den+sd,n=floor(x),f=fract(x),mr=vec2(0.),mg=vec2(0.);float md=9.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+h2(n+g)*.86+.07-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
  float e=9.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(i,j),r=g+h2(n+g)*.86+.07-f;if(dot(mr-r,mr-r)>1e-5)e=min(e,dot(.5*(mr+r),normalize(r-mr)));}
  vec2 id_=n+mg,site=(id_+h2(id_)*.86+.07-sd)/den;float R=length(site),a=hash(id_+5.1),b=hash(id_+9.7),st=R+(a-.5)*.22;
  float k_=-1.;int s_=st<rr.x?0:st<rr.y?1:st<rr.z?2:3;if(s_>2)return vec4(0.);k_=s_==0?on.x:s_==1?on.y:on.z;float q=k_-a*.05;if(q<=0.)return vec4(0.);
  vec2 dr=normalize(h2(id_+2.3)-.5+1e-4),lc=(f-(mg+h2(id_)*.86+.07));float gr=clamp(.5+dot(lc,dr)*1.3,0.,1.),gl=pow(.5+.5*sin(b*40.+t*9.+dot(lc,dr)*5.),6.);
  float fl=exp(-q*9.),face=(.10+.50*b*b)*(.30+1.0*gr)+gl*.35*b,aa=fwidth(e)*1.2,ln=smoothstep(.035+aa,.012,e)*.75+exp(-e*26.)*.22;
  float H=(face*(.55+1.5*fl)+ln*(.45+1.2*fl))*smoothstep(0.,.02,q);H*=mix(1.,smoothstep(.0,.75,1.6-ro*fold*2.2),step(.001,fold));H*=1.+fold*.9;H*=smoothstep(R0,R0*.86,ro);
  return vec4(ramp(H)*H*1.5*k,clamp(H*.42,0.,.72)*min(k,1.));}`;
const facets = (s, {cell, R = 1.9, pal, seed = 1, den = 2.5, rr = [.62, 1.10, 1.55], layer = 'floor'}) => { const at = typeof cell === 'function' ? cell : () => cell, m = s.decal({cell: at(), size: R * 2, layer, div: 32, frag: FACET, u: {R0: R, k: 0, on: [-1, -1, -1], fold: 0, den, rr, sd: seed * 7.3, ...palU(pal)}});
  return {u: m.u, set(k, on, fold = 0) { m.on = k > .003; if (!m.on) return; m.move(...at(), R * 2); m.u.k = k; m.u.on = on; m.u.fold = fold; }}; };

return { facets };
};
