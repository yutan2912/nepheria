// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_残像」から作った。ここは直さない
export default (yobu) => {
const {palU} = yobu("部品_流");
const GHOST = `
float h1(float x){return fract(sin(x*91.7+sd*7.3)*4375.85);}float lo(float v){return pow(clamp((v-.34)/.66,0.,1.),1.25);}
vec2 pic(vec2 q){float m=smoothstep(.45,.425,length(q));if(m<=0.)return vec2(0.);vec4 c=texture(map,vec2(.5+q.x*.2533,.4333+q.y*.2533));float l=dot(c.rgb/max(c.a,.02),vec3(.34,.50,.16));return vec2(m,l*m);}
vec4 fx(vec2 p){float Y=(p.y*.5+.5)*nb+h1(3.)*1.7,I=floor(Y),F=fract(Y),h=h1(I),g=h1(I+40.),on=smoothstep(g-.10,g+.02,op*1.12);if(on<=0.)return vec4(0.);
  float dx=(h-.5)*2.*sl,de=.035+.16*sl*(.4+h);vec2 q=vec2(p.x-dx,p.y),A=pic(q-vec2(de,0.)),B=pic(q+vec2(de,0.));float n=noise(vec2(p.x*3.+sd,p.y*3.-t*1.2));
  float sm=exp(-pow(p.y/.42,4.))*smoothstep(1.,.25,abs(p.x))*(1.-max(A.x,B.x))*min(sl*1.3,1.)*(.15+.5*h*h);
  float rm=smoothstep(.30,.43,length(q))*max(A.x,B.x);vec3 c=s2*(mix(.20+1.25*A.y,.05+1.35*lo(A.y),rim)+.85*rm*rim)*A.x+b1*mix(.10+.85*B.y,.02+.7*lo(B.y),rim)*B.x*.62+s1*rm*rm*.55*rim+s1*pow(min(A.y,B.y)*1.15,2.)*.75+(s2*.6+b1*.25)*sm;c*=.82+.3*n;
  float al=clamp(max(A.x*(.30+.5*A.y),B.x*.35)*(1.-.45*rim)+sm*.25,0.,.8);return vec4(c,al)*k*on;}`;
/** who 写す駒(s.actor.A など) */
const ghost = (s, {who, pal, edge, seed = 1, layer = 'front', nb = 7, rim = 0}) => { const m = s.quad({size: 10, layer, frag: GHOST, u: {k: 0, op: 0, sl: 0, rim, nb, map: who.u.map, sd: seed * 1.37, b1: edge, ...palU(pal)}});
  return {u: m.u, set([x, y], K, {k = 1, op = 1, sl = 0} = {}) { m.on = k > .003 && op > .003; if (!m.on) return; m.set(x, y, 152 * K, 152 * K); Object.assign(m.u, {k, op, sl}); }}; };
const TILE = `
vec4 fx(vec2 p){vec2 q=abs(p)*S;float b=max(q.x,q.y),n=noise(p*3.+sd),m=noise(p*9.-vec2(0.,t*1.5)+sd),e=exp(-abs(b-.47)*34.),o=exp(-max(b-.47,0.)*9.),f=smoothstep(.49,.44,b);
  float w=smoothstep(go*1.25,go*1.25-.35,(p.x*.5+.5)*.6+n*.4);float H=(f*(.10+.34*pow(b/.47,3.)+.05*n*m)+e*.62+o*(1.-f)*.13)*w*smoothstep(1.,.8,max(abs(p.x),abs(p.y)));return vec4((mix(s3*1.3,s2,smoothstep(.05,.5,H))*H*1.5+b1*e*w*.55+s1*pow(H,3.)*.6)*k,clamp(H*.5,0.,.5)*k);}`;
const tile = (s, {cell, pal, edge, seed = 1}) => { const S = .86, m = s.decal({cell, size: S * 2, div: 8, frag: TILE, u: {S, k: 0, go: 1, sd: seed * 2.9, b1: edge, ...palU(pal)}}); return {u: m.u, set(k, go = 1) { m.on = k > .003; if (m.on) { m.u.k = k; m.u.go = go; } }}; };

return { ghost, tile };
};
