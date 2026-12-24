import{c as L$1,n as F$1,t as E$1}from"./chunk-SkGxJy5J.js";import{c as b}from"./chunk-CNowioUu.js";import{n as k$1}from"./chunk-BFs9phKZ.js";var N=1.18;var H=1.35;var O=1.9;function j(r,t,o){let e=t/Math.max(1,o);return!r&&e>.8&&e<1.25?4:2}function pt(r,t,o){let e=r?b(r):null;return!e||e.width<=0||e.height<=0?{x:t.x,y:t.y,w:o,h:o,shape:2}:{x:e.x+e.width/2,y:e.y+e.height/2,w:e.width,h:e.height,shape:j(e.round,e.width,e.height)}}function ct(r,t,o,e,s,a,l=1){let i=o.hit!==void 0?O:H,n=N*i*(o.scale??1),p=2*i/Math.max(1,Math.min(t.w,t.h)*n);return r(`rimshell`,t.x,t.y,t.w*n,t.h*n,F$1(E$1({},e),{t:s,u:o.hit??o.deploy??0,seed:a,alpha:l,blend:`normal`,p:[o.steady,o.deploy??-1,o.from??99,o.hit??-1],r:[i,p,t.shape]}))===!0}function dt(r){let t=Math.min(1,Math.max(0,r/.5));return 1+.36*Math.pow(1-t,2.2)}var U=`
const float PI2 = 6.2831853;
float angd(float a){ return abs(atan(sin(a), cos(a))); }
// \u6BBB\u306E\u5F62\u306B\u6CBF\u3063\u305F\u4E2D\u5FC3\u304B\u3089\u306E\u9060\u3055(\u7E01\u3067 1)
float rn(vec2 p){
  p = abs(p) + 0.00001;
  return uR.z > 2.01 ? pow(pow(p.x, uR.z) + pow(p.y, uR.z), 1.0 / uR.z) : length(p);
}
float gs(float x, float w){ float q = x / w; return exp(-q * q); }
// \u516D\u89D2\u306E\u67A1: xy=\u67A1\u306E\u756A\u53F7\u30FBz=\u7E01\u307E\u3067\u306E\u8DDD\u96E2(0\u301C0.5)
vec3 hexc(vec2 p){
  vec2 s = vec2(1.0, 1.7320508);
  vec2 a = mod(p, s) - s * 0.5;
  vec2 b = mod(p - s * 0.5, s) - s * 0.5;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;
  vec2 q = abs(g);
  return vec3(floor((p - g) * 2.0 + 0.5), 0.5 - max(q.x, q.x * 0.5 + q.y * 0.8660254));
}
void main(){
  vec2 p = (vUV - 0.5) * 2.0 * uR.x;
  float r = rn(p);
  float a = atan(p.y, p.x);
  float px = max(uR.y, 0.002);
  float t = uT / 6.0;
  float inside = 1.0 - smoothstep(0.985, 1.005 + px, r);
  float k = r > 0.0001 ? asin(min(r, 1.0)) / r : 1.0;
  vec3 c = hexc(p * k * 3.1 + vec2(0.5 + 0.1 * sin(t * PI2), 0.5) + 60.0);
  float rnd = h21(c.xy + uSeed);
  float ew = max(0.045, px * 3.1 * k * 0.75);
  float edge = gs(c.z, ew);
  float plate = smoothstep(0.0, 0.28, c.z);
  float open = smoothstep(0.6, 0.9, r);
  float lightSide = 0.5 + 0.5 * cos(a + 2.2);
  float grain = 0.65 + 0.7 * fbm(p * 3.0 + vec2(9.0, t * 12.0));
  float fres = pow(clamp((r - 0.7) / 0.3, 0.0, 1.0), 2.6) * inside;
  float tile = 0.5 + 0.5 * sin(PI2 * (t * 2.0 + rnd));
  // \u7E01\u3092\u5DE1\u308B2\u3064\u306E\u7167\u308A
  float gl = gs(angd(a - PI2 * t), 0.38) + 0.6 * gs(angd(a - PI2 * t - 2.7), 0.22);
  float rimw = max(0.016 + 0.02 * (0.5 + 0.5 * sin(a * 2.0 + 1.1 + t * PI2)) + 0.018 * gl, px * 0.8);
  float rim = gs(r - 0.965, rimw);
  float spec = gs(r - 0.83, max(0.035, px)) * gs(angd(a + 2.25), 0.42);
  float halo = r > 0.98 ? exp(-(r - 0.98) / 0.055) : 0.0;

  vec3 body = vec3(0.0);
  vec3 L = uB.rgb * (fres * (0.5 + 0.5 * lightSide) * grain * 1.25
         + edge * open * inside * (0.2 + 0.45 * tile + 0.9 * gl) * 0.75
         + plate * open * inside * (0.03 + 0.14 * tile * tile * tile + 0.35 * gl)
         + halo * (0.4 + 0.35 * gl))
       + uA.rgb * (rim * (0.6 + 0.45 * lightSide + 0.85 * gl) + spec * 0.6);
  float al = fres * 0.42 + open * inside * 0.1;
  float w = uP.x;
  if (uP.y >= 0.0) {
    // \u5F35\u308B: \u4E0B\u304B\u3089\u67A1\u304C1\u679A\u305A\u3064\u57CB\u307E\u308A\u3001\u57CB\u307E\u308B\u77AC\u9593\u306B\u67A1\u304C\u5149\u308B
    float f = uP.y * 1.5 - (0.5 - p.y * 0.5) * 0.75 - rnd * 0.22;
    w *= smoothstep(0.0, 0.42, f);
    float fl = gs(f - 0.14, 0.13);
    L = L * w + inside * fl * ((uB.rgb * 1.15 + uA.rgb * 0.25) * plate * smoothstep(0.1, 0.65, r) + uA.rgb * edge * 1.1);
  } else L *= w;
  al *= w;

  if (uP.w >= 0.0) {
    float hk = uP.w;
    float left = 1.0 - hk;
    bool dirOn = uP.z < 10.0;
    float near = dirOn ? gs(angd(a - uP.z), 0.95) : 0.62;
    vec2 hd = vec2(cos(uP.z), sin(uP.z));
    vec2 hp = hd * 0.93 / rn(hd);
    float d = dirOn ? length(p - hp) : 1.0 - r;
    float fr = 0.1 + 1.25 * (1.0 - pow(left, 2.2));
    float wave = gs(d - fr, 0.1 + 0.1 * hk) * left;
    float lit = smoothstep(0.05, 0.6, 1.0 - abs(d - fr) / 0.45) * pow(left, 0.8);
    L += uB.rgb * plate * inside * near * lit * (0.35 + 0.9 * rnd) * smoothstep(0.35, 0.75, r + 0.25 * near) * 1.3;
    L += uA.rgb * edge * inside * (wave * 1.2 + near * lit * 0.7) * smoothstep(0.35, 0.75, r + 0.3 * near);
    L += uA.rgb * rim * near * left * 1.6;
    if (dirOn) {
      L += uA.rgb * gs(d, 0.16 + 0.12 * hk) * left * left * 1.5;
      L += uB.rgb * gs(d, 0.36) * pow(left, 1.5) * 0.9;
    }
    // \u7E01\u306E\u5916\u3078\u98DB\u3076\u5149\u306E\u6B20\u7247(\u5411\u304D\u30FB\u9577\u3055\u30FB\u592A\u3055\u30FB\u901F\u3055\u30921\u3064\u305A\u3064\u5909\u3048\u308B\u3002\u5148\u304C\u7D30\u308B)
    for (int i = 0; i < 14; i++) {
      float n = float(i);
      float sp = h11(n + uSeed * 1.7 + 3.0);
      float an = (dirOn ? uP.z : 0.0) + ((n + 0.5) / 14.0 - 0.5) * (dirOn ? 2.5 : PI2) + (h11(n + uSeed + 1.0) - 0.5) * 0.16;
      float ln = 0.09 + 0.24 * h11(n + uSeed + 2.0) * (1.0 - hk * 0.5);
      float st = 1.0 + (0.16 + 0.5 * sp) * (1.0 - pow(left, 2.4));
      vec2 ax = vec2(cos(an), sin(an));
      vec2 o = p - ax * (st - 1.0 + 1.0 / rn(ax));
      float lg = dot(o, ax);
      if (lg > 0.0 || lg < -ln) continue;
      float q = (lg + ln) / ln;
      float ac = o.y * ax.x - o.x * ax.y;
      L += (uA.rgb * 0.7 + uB.rgb * 0.5) * gs(ac, max((0.003 + 0.011 * h11(n + uSeed + 4.0)) * pow(q, 0.7) + 0.002, px * 0.6))
         * pow(q, 1.5) * pow(left, 0.7) * (0.6 + 0.8 * h11(n + uSeed + 5.0));
    }
  }
  // \u56DB\u89D2\u306E\u7AEF\u3067\u5207\u308C\u306A\u3044\u3088\u3046\u306B\u6D88\u3059
  vec2 b2 = abs(vUV - 0.5) * 2.0;
  float m = 1.0 - smoothstep(0.86, 1.0, max(b2.x, b2.y));
  vec3 lc = (1.0 - exp(-max(L, 0.0) * m * 1.15));
  float la = dot(lc, vec3(0.3, 0.4, 0.3));
  al = clamp(al * m, 0.0, 1.0);
  body = uC.rgb * al * (1.0 - la);
  finalColor = vec4(body + lc, 1.0 - (1.0 - al) * (1.0 - la)) * uA.a;
}`;var z=`
in vec2 aPosition;
in vec2 aUV;
out vec2 vUV;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main(){
  mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
  gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  vUV = aUV;
}`;var C=`
precision highp float;
in vec2 vUV;
out vec4 finalColor;
uniform float uT;
uniform float uU;
uniform float uSeed;
uniform float uQ;
uniform float uAsp;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
uniform vec4 uP;
uniform vec4 uR;
uniform sampler2D uLut;
uniform vec4 uK;

float h11(float p){ return fract(sin(p * 127.1 + 311.7) * 43758.5453); }
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 h22(vec2 p){
  return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}
float vn(vec2 p){
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = h21(i);
  float b = h21(i + vec2(1.0, 0.0));
  float c = h21(i + vec2(0.0, 1.0));
  float d = h21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p){
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    if (float(i) >= 2.0 + uQ * 3.0) break;
    s += a * vn(p);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return s;
}
vec3 ramp(float e){
  e = clamp(e, 0.0, 1.5);
  // uK.x>=0 \u306A\u3089 LUT \u306E\u884C(\u8272\u9055\u3044\u304C\u7121\u6599\u3002uK.x=\u884C\u306E v\u30FBuK.y=\u767A\u5149\u500D\u7387)\u30021 \u8D85\u306F\u6838\u306E\u8272\u3092\u8D85\u3048\u3066\u660E\u308B\u304F
  if (uK.x >= 0.0) return texture(uLut, vec2(min(e, 1.0), uK.x)).rgb * uK.y * (1.0 + max(e - 1.0, 0.0));
  return e < 0.5 ? mix(uC.rgb, uB.rgb, e * 2.0)
       : e < 1.0 ? mix(uB.rgb, uA.rgb, (e - 0.5) * 2.0)
       : uA.rgb * (1.0 + (e - 1.0));
}
vec4 outAdd(vec3 col, float a){
  col = max(col, 0.0);
  float m = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);
  return vec4(col * uA.a, m * uA.a);
}
vec4 outNormal(vec3 col, float a){
  a = clamp(a, 0.0, 1.0) * uA.a;
  return vec4(col * a, a);
}
`;var V={ribbon:`
void main(){
  float tau = mix(uP.y, uP.x, vUV.x);
  float yy = abs(vUV.y - 0.5) * 2.0;
  float k = max(1.0 - tau, 0.0);
  float hw = max(pow(k, uR.x), 0.03);
  float ay = yy / hw;
  float fade = pow(k, uR.y);
  float pat = vn(vec2(tau * 7.0 - uT * uP.z, vUV.y * 2.0 + uSeed)) * 0.6 + vn(vec2(tau * 17.0 - uT * uP.z * 1.7, vUV.y * 4.0 + uSeed * 2.0)) * 0.4;
  float outer = (1.0 - smoothstep(0.35, 1.0, ay)) * (0.35 + 0.65 * pat);
  float body = (1.0 - smoothstep(0.12, 0.55, ay)) * (0.7 + 0.3 * pat);
  float core = (1.0 - smoothstep(0.0, 0.2, ay)) * step(1.5, uR.z);
  float lead = smoothstep(0.0, 0.06, 1.0 - tau);
  vec3 col = uC.rgb * outer * 0.9 + uB.rgb * body * 1.15 + uA.rgb * core * 1.4;
  float I = max(outer * 0.55, max(body, core)) * fade * lead;
  col *= fade * lead * uP.w;
  finalColor = outAdd(col, I * uP.w);
}`,gale:`
void main(){
  float x = vUV.x;
  float y = (vUV.y - 0.5) * 2.0;
  float head = uP.x;
  float tail = uP.y;
  float curl = uP.z;
  float darkMode = uP.w < 0.0 ? 1.0 : 0.0;
  float gain = abs(uP.w);
  float body = 0.0;
  float core = 0.0;
  float edge = 0.0;
  float halo = 0.0;
  float dk = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float hs = h11(fi * 3.17 + uSeed);
    float sp = (0.6 + 0.8 * h11(fi * 5.3 + uSeed)) * uR.z;
    float off = (h11(fi * 1.9 + uSeed * 1.3) - 0.5) * 1.5 * uR.y;
    float warp = (fbm(vec2(x * 2.2 - uT * sp * 0.5, fi * 4.1 + uSeed)) - 0.5) * curl * (0.25 + x);
    float bend = uR.w * (x - 0.5) * (x - 0.5) * 2.0 - uR.w * 0.25;
    float ya = y - off * (0.55 + 0.45 * x) - warp - bend * (0.6 + 0.4 * hs);
    float tau = (x - tail) / max(head - tail, 0.02);
    float inside = step(0.0, tau) * step(tau, 1.0);
    float t = clamp(tau, 0.0, 1.0);
    // \u592A\u3055\u306F\u4E2D\u307B\u3069\u304C\u592A\u304F\u3001\u982D\u306F\u92ED\u304F\u5C16\u308A\u3001\u5C3E\u306F\u306A\u3060\u3089\u304B\u306B\u7D30\u308B
    float prof = pow(sin(3.14159 * pow(t, 0.8)), uR.x);
    float hw = (0.22 + 0.34 * hs) * prof;
    float d = abs(ya) / max(hw, 0.004);
    float fil = smoothstep(0.34, 0.78, vn(vec2(x * 15.0 - uT * sp * 2.2, ya * 24.0 + fi * 9.0 + uSeed)));
    float lum = (0.35 + 0.65 * t) * inside;
    float b = (1.0 - smoothstep(0.15, 1.0, d)) * lum;
    body += b * (0.25 + 0.75 * fil);
    core += (1.0 - smoothstep(0.0, 0.4, d)) * (0.18 + 0.82 * fil * fil) * lum * smoothstep(0.1, 0.5, t);
    edge += smoothstep(0.58, 0.88, d) * (1.0 - smoothstep(0.88, 1.1, d)) * lum * (0.45 + 0.55 * vn(vec2(x * 9.0 - uT * sp * 2.0, fi * 3.7)));
    halo += exp(-d * d * 0.55) * 0.5 * lum * step(0.001, hw);
    dk += (1.0 - smoothstep(0.1, 1.2, d)) * inside * (0.35 + 0.9 * (1.0 - fil));
  }
  float mist = fbm(vec2(x * 3.0 - uT * 0.7 * uR.z, y * 1.6 + uSeed)) * exp(-y * y * 1.1) * smoothstep(tail, tail + 0.2, x) * (1.0 - smoothstep(head - 0.05, head, x)) * 0.5;
  if (darkMode > 0.5) {
    float a = clamp(dk * 0.42, 0.0, 0.8) * gain;
    finalColor = outNormal(uC.rgb, a);
  } else {
    vec3 col = uC.rgb * (halo * 0.55 + mist * 0.5) + uB.rgb * (body * 0.85 + edge * 1.0) + uA.rgb * (core * 1.25 + edge * 0.45);
    col *= gain;
    finalColor = outAdd(col, (body + core + edge * 0.5) * gain);
  }
}`,bolt:`
float disp(float x, float s){
  return (vn(vec2(x * 5.0 + s, s * 3.1)) - 0.5) * 2.0
       + (vn(vec2(x * 15.0 + s * 2.0, s)) - 0.5) * 0.55
       + (vn(vec2(x * 38.0 + s * 3.0, s * 0.7)) - 0.5) * 0.22;
}
float envl(float x){ return pow(max(sin(3.14159 * clamp(x, 0.0, 1.0)), 0.0), 0.55); }
float seg(float x, float s, float y, float th, float amp){
  float path = disp(x, s) * amp * envl(x);
  float d = abs(y - path);
  float core = exp(-d * d / (th * th));
  float glow = exp(-d / (th * 4.5));
  return core * 1.2 + glow * 0.26;
}
void main(){
  float x = vUV.x;
  float y = (vUV.y - 0.5) * 2.0;
  float fl = floor(uT * (24.0 + uR.y * 20.0));
  float s = uSeed + fl * 1.371;
  float th = uP.w;
  float amp = uP.z;
  float v = seg(x, s, y, th, amp);
  if (uR.z > 0.5) {
    // \u96F6\u4EA4\u5DEE\u306E\u7DDA(R10): \u9006\u5411\u304D\u306B\u6D41\u308C\u308B 2 \u7CFB\u7D71\u306E\u30CE\u30A4\u30BA\u306E\u5DEE\u304C 0 \u3092\u6A2A\u5207\u308B\u6240\u304C\u7DDA\u306B\u306A\u308B\u3002\u539A\u307F\u30FB\u82AF\u30FB\u7E01\u304C\u81EA\u7136\u306B\u51FA\u308B
    float ph = floor(uT * (18.0 + uR.y * 14.0)) * 0.7;
    float n1 = vn(vec2(x * 7.0 + ph * 3.0, s)) + 0.5 * vn(vec2(x * 19.0 - ph, s * 1.3)) + 0.22 * vn(vec2(x * 43.0 + ph, s * 0.6));
    float n2 = vn(vec2(x * 7.0 - ph * 3.0, s + 9.1)) + 0.5 * vn(vec2(x * 19.0 + ph, s * 1.7 + 4.0)) + 0.22 * vn(vec2(x * 43.0 - ph, s * 0.9 + 2.0));
    float zc = abs(y + (n1 - n2) * 0.95 * amp * envl(x));
    float tw = max(th, 0.02) * (0.55 + 0.9 * envl(x));
    float ln = 1.0 - smoothstep(0.0, tw, zc);
    v = ln * ln * 0.9 + ln * 0.55 + exp(-zc / (tw * 5.0)) * 0.32;
  }
  // \u679D: \u672C\u7DDA\u306E\u9014\u4E2D\u304B\u3089\u659C\u3081\u306B\u4F38\u3073\u308B\u7D30\u3044\u7A32\u59BB
  for (int k = 0; k < 3; k++) {
    if (uR.z > 0.5) break;
    float fk = float(k);
    float bx = 0.18 + 0.24 * fk + (h11(fk * 3.7 + s) - 0.5) * 0.12;
    float side = mod(fk + floor(h11(s + fk) * 2.0), 2.0) < 1.0 ? 1.0 : -1.0;
    float len = 0.22 + 0.16 * h11(fk + s * 1.7);
    float t = (x - bx) / len;
    if (t > 0.0 && t < 1.0) {
      float p0 = disp(bx, s) * amp * envl(bx);
      float bp = p0 + side * (0.55 * t - 0.12 * t * t) * (0.6 + 0.4 * h11(fk + s))
               + (vn(vec2(t * 9.0 + s + fk, fk)) - 0.5) * 0.28 * t;
      float d = abs(y - bp);
      float w = th * 0.55 * (1.0 - t * 0.7);
      v += uR.x * (exp(-d * d / (w * w)) * 1.1 + exp(-d / (w * 6.0)) * 0.3) * (1.0 - t);
    }
  }
  float head = uP.x;
  float tail = uP.y;
  float m = (1.0 - smoothstep(head - 0.05, head, x)) * smoothstep(tail - 0.04, tail + 0.04, x);
  float hf = exp(-pow((x - head) / 0.04, 2.0)) * exp(-y * y * 16.0) * step(0.001, head) * 1.3;
  float endFade = smoothstep(0.0, 0.03, x) * (1.0 - smoothstep(0.97, 1.0, x)) * (1.0 - smoothstep(0.55, 1.0, abs(y)));
  float I = (v * m + hf * m) * endFade;
  vec3 col = uB.rgb * I * 0.9 + uA.rgb * pow(clamp(I, 0.0, 2.0), 1.6) * 0.9;
  finalColor = outAdd(col, I);
}`,orb:`
void main(){
  vec2 p = (vUV - 0.5) * 2.0;
  float r = length(p);
  if (r > 1.0) { finalColor = vec4(0.0); return; }
  float t = uT * uP.y;
  if (uP.w < 0.5) {
    vec2 q = vec2(fbm(p * 2.0 + t * 0.6 + uSeed), fbm(p * 2.0 + 5.2 - t * 0.5));
    float f = fbm(p * 3.0 + (1.5 + uR.x) * q + t * 0.3);
    float core = pow(max(1.0 - r, 0.0), 2.2);
    float rim = pow(r, 4.0) * (1.0 - smoothstep(0.8, 1.0, r)) * uP.z;
    float e = (core * 1.3 + f * (1.0 - r) * 1.0 + rim * 0.8) * uP.x;
    float a = 1.0 - smoothstep(0.78, 1.0, r);
    finalColor = outAdd(ramp(e) * e * a * 1.3, a);
  } else {
    // \u6C34: \u7403\u306E\u7ACB\u4F53\u611F(\u5F71\u30FB\u5C48\u6298\u306E\u660E\u6697\u30FB\u7E01\u306E\u5149\u30FB\u30CF\u30A4\u30E9\u30A4\u30C8)+\u3086\u3089\u3050\u6A21\u69D8
    float z = sqrt(max(1.0 - r * r, 0.0));
    vec3 n = vec3(p, z);
    vec3 L = normalize(vec3(-0.5, -0.6, 0.7));
    float diff = clamp(dot(n, L), 0.0, 1.0);
    float spec = pow(clamp(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 22.0);
    float fres = pow(1.0 - z, 2.2);
    float ca = fbm(p * 3.0 + vec2(t, -t * 0.7));
    float caustic = pow(ca, 3.0) * 2.4 * z;
    vec3 body = mix(uC.rgb, uB.rgb, diff * 0.8 + 0.2);
    vec3 col = body + uA.rgb * (caustic * 0.55 + fres * 0.7 + spec * 1.6);
    float a = (0.62 + 0.38 * fres + spec) * (1.0 - smoothstep(0.93, 1.0, r));
    finalColor = outNormal(col, a);
  }
}`,wind:`
void main(){
  vec2 uv = vUV;
  float mode = uP.z;
  float N = uP.x;
  float spd = uP.y;
  float I = 0.0;
  float mist = 0.0;
  if (mode < 0.5) {
    float x = uv.x;
    float y = uv.y;
    float wob = sin(x * 5.0 + uT * 2.0 + uSeed) * 0.035 * uR.x;
    float yy = (y - 0.5 + wob) * 2.0;
    float band = (yy * 0.5 + 0.5) * N;
    float id = floor(band);
    float fy = fract(band) - 0.5;
    float sp = 0.6 + 0.8 * h11(id + uSeed);
    float n = vn(vec2(x * 3.2 - uT * spd * sp + h11(id * 1.7) * 9.0, id * 7.31));
    float streak = smoothstep(0.52, 0.86, n);
    float prof = exp(-fy * fy * 70.0);
    float tw = 0.35 + 0.65 * h11(id * 2.3 + uSeed);
    float ex = smoothstep(0.0, 0.18, x) * (1.0 - smoothstep(0.72, 1.0, x));
    float ey = 1.0 - pow(abs(yy), 2.2);
    I = streak * prof * tw * ex * ey;
    mist = fbm(vec2(x * 3.0 - uT * spd * 0.5, y * 4.0 + uSeed)) * ex * ey * 0.35;
    float hd = uR.y;
    float tl = uR.z;
    float vis = step(x, hd) * smoothstep(tl - 0.05, tl + 0.05, x);
    I *= vis;
    mist *= vis;
  } else if (mode < 1.5) {
    vec2 p = (uv - 0.5) * 2.0;
    float r = length(p);
    float a = atan(p.y, p.x);
    float sa = a / 6.28318 * N + r * 2.6 * (1.0 + uR.x) - uT * spd;
    float id = mod(floor(sa), N);
    float fa = fract(sa) - 0.5;
    float n = vn(vec2(r * 5.0 - uT * spd * 0.8 + h11(id + uSeed) * 6.0, id * 3.7));
    float streak = smoothstep(0.5, 0.85, n) * exp(-fa * fa * 55.0);
    float ring = smoothstep(0.06, 0.28, r) * (1.0 - smoothstep(0.78, 1.0, r));
    I = streak * ring * (0.4 + 0.6 * h11(id * 1.3));
    mist = fbm(vec2(a * 1.2 + uT * spd * 0.2, r * 3.0 - uT * 0.5)) * ring * 0.4;
  } else {
    vec2 p = (uv - 0.5) * 2.0;
    float r = length(p);
    float a = atan(p.y, p.x);
    float band = a / 6.28318 * N;
    float id = mod(floor(band), N);
    float fa = fract(band) - 0.5;
    float n = vn(vec2(r * 4.0 - uT * spd * (0.6 + 0.8 * h11(id + uSeed)), id * 5.3));
    float streak = smoothstep(0.5, 0.85, n) * exp(-fa * fa * 60.0);
    float ring = smoothstep(0.08, 0.3, r) * (1.0 - smoothstep(0.75, 1.0, r));
    I = streak * ring;
    mist = fbm(vec2(a * 1.5 + uSeed, r * 3.0 - uT * spd * 0.4)) * ring * 0.45;
  }
  float v = (I * 1.3 + mist) * uP.w;
  vec3 col = uB.rgb * (I * 0.5 + mist) * uP.w + uA.rgb * I * 0.9 * uP.w;
  finalColor = outAdd(col, v);
}`,ring:`
vec3 vor(vec2 p){
  vec2 ip = floor(p);
  vec2 fp = fract(p);
  float d1 = 9.0;
  float d2 = 9.0;
  float id = 0.0;
  for (int j = -1; j <= 1; j++)
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = h22(ip + g + uSeed);
      float d = length(g + o - fp);
      if (d < d1) { d2 = d1; d1 = d; id = h21(ip + g + uSeed * 1.7); } else if (d < d2) d2 = d;
    }
  return vec3(d1, d2, id);
}
void main(){
  vec2 p = (vUV - 0.5) * 2.0;
  float r = length(p);
  float a = atan(p.y, p.x);
  float R = uP.x;
  float w = uP.y;
  float mode = uP.z;
  vec3 col = vec3(0.0);
  float al = 0.0;
  if (mode < 0.5) {
    float n = fbm(vec2(a * 3.0 + uSeed, r * 5.0 - uT * 0.8));
    float d = r - R;
    float edge = exp(-d * d / (w * w)) * (0.55 + 0.9 * n);
    float back = exp(-max(-d, 0.0) / (w * 3.5)) * step(d, 0.0) * 0.55 * n;
    float fill = (1.0 - smoothstep(0.0, R, r)) * 0.2 * (1.0 - R);
    float I = (edge * 1.5 + back + fill) * (1.0 - smoothstep(0.9, 1.0, r));
    col = ramp(I * 0.85) * I;
    al = I;
    // \u6697\u3044\u5185\u5E2F(P10): \u660E\u7E01\u306E\u3059\u3050\u5185\u5074\u306B\u6697\u3044\u5E2F\u3092\u7F6E\u304D\u3001\u7E01\u304C\u6D6E\u304F\u3002\u52A0\u7B97\u3067\u306F\u5F15\u3051\u306A\u3044\u306E\u3067\u3001\u660E\u308B\u3055\u3092\u843D\u3068\u3059(uR.x=\u6FC3\u3055)
    float inner = smoothstep(R - w * 3.2, R - w * 0.9, r) * (1.0 - smoothstep(R - w * 0.9, R - w * 0.2, r));
    col *= 1.0 - inner * uR.x * 0.6;
  } else if (mode < 1.5) {
    vec3 v = vor(p * 4.0);
    float edgeL = 1.0 - smoothstep(0.0, 0.1, v.y - v.x);
    float inside = 1.0 - smoothstep(R - 0.05, R, r);
    float front = exp(-(r - R) * (r - R) / (w * w)) * 1.3;
    float facet = (0.1 + 0.3 * v.z) * inside;
    float I = (edgeL * inside * 1.1 + facet + front) * (1.0 - smoothstep(0.88, 1.0, r));
    float sp = pow(h21(floor(p * 18.0) + floor(uT * 6.0)), 14.0) * inside * 2.0;
    col = ramp(I * 0.9) * I + uA.rgb * sp;
    al = I + sp;
  } else {
    float I = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float Ri = R - fi * 0.13;
      if (Ri < 0.02) continue;
      float d = r - Ri;
      float wr = w * (1.0 + fi * 0.5);
      I += exp(-d * d / (wr * wr)) * (1.0 - fi * 0.28) * (0.8 + 0.4 * sin(a * 7.0 + uSeed + uT * 3.0 + fi));
    }
    I *= (1.0 - smoothstep(0.88, 1.0, r));
    col = ramp(I * 0.9) * I;
    al = I;
  }
  finalColor = outAdd(col * uP.w, al);
}`,flame:`
void main(){
  vec2 uv = vUV;
  float t = uT * uP.y;
  float yy = 1.0 - uv.y;
  float h = max(uR.x, 0.05);
  float yn = clamp(yy / h, 0.0, 1.2);
  vec2 p = vec2((uv.x - 0.5) * uAsp * 2.4, uv.y * 2.6);
  vec2 q = vec2(fbm(p * 1.6 + vec2(0.0, -t * 1.2)), fbm(p * 1.6 + vec2(5.2, -t * 1.6)));
  float f = fbm(p * 1.8 + (1.8 + uP.w) * q + vec2(0.0, -t * 1.9));
  float ax = abs(uv.x - 0.5) * 2.0 / max(uP.z, 0.05);
  float body = (1.0 - ax) * (1.0 - yn) * 1.5;
  float e = body + (f - 0.45) * 1.7 * (1.0 - yn * 0.6);
  float I = smoothstep(0.05, 0.9, e) * smoothstep(1.02, 0.55, yn);
  I *= smoothstep(0.0, 0.07, yy);
  float heat = clamp(e * 0.85 + (1.0 - yn) * 0.25, 0.0, 1.4);
  vec3 col = ramp(heat * 0.95 + 0.05) * I * uP.x * 1.35;
  finalColor = outAdd(col, I * uP.x);
}`,thread:`
void main(){
  float x = vUV.x;
  float y = (vUV.y - 0.5) * 2.0;
  float I = 0.0;
  float pk = 0.0;
  float th = uP.w;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    if (fi >= uR.y) break;
    float sag = uP.y * 4.0 * x * (1.0 - x);
    float wav = sin(x * (12.0 + fi * 3.0) - uT * (3.5 + fi) + fi * 2.1 + uSeed) * 0.11 * sin(3.14159 * x) * (1.0 + uR.x);
    float c = sag + wav * (0.6 + 0.4 * fi);
    float d = abs(y - c);
    float line = exp(-d * d / (th * th)) * 1.2 + exp(-d / (th * 5.0)) * 0.3;
    float ph = fract(x * 1.6 - uT * uP.z + fi * 0.37);
    float packet = pow(max(sin(3.14159 * ph), 0.0), 18.0);
    I += line * (0.55 + 0.7 * packet);
    pk += exp(-d / (th * 3.0)) * packet;
  }
  float m = step(x, uP.x) * smoothstep(0.0, 0.04, x) * (1.0 - smoothstep(0.96, 1.0, x));
  float hf = exp(-pow((x - uP.x) / 0.035, 2.0)) * exp(-y * y * 3.0) * 1.2 * step(0.001, uP.x);
  float v = (I + hf) * m;
  vec3 col = (uB.rgb * v * 0.6 + uA.rgb * (pow(clamp(v, 0.0, 2.0), 1.4) * 0.5 + pk * 0.5 * m)) * (1.0 - smoothstep(0.6, 1.0, abs(y)));
  finalColor = outAdd(col, v);
}`,glyph:`
float band(float r, float c, float w){ return exp(-(r - c) * (r - c) / (w * w)); }
void main(){
  vec2 p = (vUV - 0.5) * 2.0;
  float r0 = length(p);
  float open = uP.w;
  if (r0 > open + 0.02) { finalColor = vec4(0.0); return; }
  float cs = cos(uP.y);
  float sn = sin(uP.y);
  vec2 q = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);
  float r = length(q);
  float a = atan(q.y, q.x);
  float I = 0.0;
  // \u5916\u5468\u306E\u4E8C\u91CD\u306E\u8F2A
  I += band(r, 0.96, 0.012) * 1.1 + band(r, 0.9, 0.007) * 0.8 + band(r, 0.52, 0.01) * 0.7;
  // \u76EE\u76DB\u308A
  float nt = 48.0;
  float tick = smoothstep(0.82, 1.0, abs(fract(a / 6.28318 * nt) * 2.0 - 1.0));
  I += tick * band(r, 0.93, 0.022) * 0.9;
  // \u30EB\u30FC\u30F3\u306E\u5E2F(1\u30DE\u30B9\u3092 3x3 \u306E\u304B\u305F\u307E\u308A\u3067\u69CB\u6210)
  float cells = 24.0;
  float cu = a / 6.28318 * cells;
  float id = floor(cu);
  vec2 g = vec2(fract(cu), (r - 0.58) / 0.28);
  if (g.y > 0.0 && g.y < 1.0) {
    vec2 gp = vec2(g.x * 3.0, g.y * 3.0);
    vec2 cell = floor(gp);
    vec2 fp = fract(gp);
    float bit = step(0.5, h21(cell + id * 7.13 + uSeed));
    float blk = bit * smoothstep(0.0, 0.2, fp.x) * smoothstep(0.0, 0.2, 1.0 - fp.x)
                    * smoothstep(0.0, 0.2, fp.y) * smoothstep(0.0, 0.2, 1.0 - fp.y);
    float gate = step(0.28, h21(vec2(id, uSeed + 3.0)));
    I += blk * gate * 0.8 * smoothstep(0.55, 0.62, r) * (1.0 - smoothstep(0.84, 0.87, r));
  }
  // \u5185\u5074\u306E\u591A\u89D2\u5F62\u3068\u661F\u306F\u5916\u5468\u3068\u9006\u5411\u304D\u306B\u56DE\u3059(\u5C64\u3054\u3068\u306B\u56DE\u8EE2\u304C\u9055\u3046\u3068\u300C\u63CF\u304D\u8FBC\u307E\u308C\u305F\u9663\u300D\u306B\u898B\u3048\u308B)
  float ci = cos(-uP.y * 1.7);
  float si = sin(-uP.y * 1.7);
  vec2 qi = vec2(p.x * ci - p.y * si, p.x * si + p.y * ci);
  float ai = atan(qi.y, qi.x);
  float n = max(uP.x, 3.0);
  float seg = 6.28318 / n;
  float aa = mod(ai + seg * 0.5, seg) - seg * 0.5;
  float poly = r * cos(aa) / cos(seg * 0.5);
  I += band(poly, 0.46, 0.011) * 0.9;
  // \u5185\u5074\u306E\u661F(\u8FBA\u3092\u98DB\u3070\u3057\u3066\u7D50\u3076)
  float seg2 = seg * 2.0;
  float a2 = mod(ai + seg2 * 0.5, seg2) - seg2 * 0.5;
  I += band(r * cos(a2) / cos(seg2 * 0.5), 0.34, 0.009) * 0.6;
  // \u91DD(\u6642\u8A08\u306E\u30E2\u30FC\u30C9): \u9006\u56DE\u3057\u306E\u91DD\u3068\u523B\u307F
  if (uP.z > 0.5) {
    float ha = -uT * 2.4;
    vec2 hd = vec2(cos(ha), sin(ha));
    float along = dot(p, hd);
    float perp = abs(dot(p, vec2(-hd.y, hd.x)));
    I += step(0.0, along) * step(along, 0.42) * exp(-perp * perp / 0.0007) * 1.4;
    float ha2 = ha * 0.2;
    vec2 hd2 = vec2(cos(ha2), sin(ha2));
    float al2 = dot(p, hd2);
    float pp2 = abs(dot(p, vec2(-hd2.y, hd2.x)));
    I += step(0.0, al2) * step(al2, 0.28) * exp(-pp2 * pp2 / 0.0014) * 1.1;
    I += band(r0, 0.045, 0.02) * 1.2;
  }
  I *= smoothstep(open + 0.02, open - 0.06, r0);
  // \u63CF\u304D\u9032\u307F(uR.y \u304C 0 \u8D85\u301C1 \u672A\u6E80\u306E\u9593): \u771F\u4E0A\u304B\u3089\u6642\u8A08\u56DE\u308A\u306B\u63CF\u304B\u308C\u3066\u3044\u304F\u3002\u524D\u7DDA\u306B\u660E\u308B\u3044\u70B9
  float gh = 0.0;
  if (uR.y > 0.001 && uR.y < 0.999) {
    float ag = fract(atan(p.x, -p.y) / 6.28318);
    I *= 1.0 - smoothstep(uR.y - 0.012, uR.y + 0.012, ag);
    gh = exp(-pow((ag - uR.y) / 0.02, 2.0)) * band(r0, 0.92, 0.1) * 1.6;
  }
  I += gh;
  float glow = exp(-pow(r0 / 0.95, 2.0)) * 0.1;
  float v = (I + glow) * uR.x;
  vec3 col = uB.rgb * v * 0.9 + uA.rgb * pow(clamp(I, 0.0, 2.0), 1.5) * 0.7 * uR.x;
  finalColor = outAdd(col, v);
}`,die:`
float sdRound(vec2 p, vec2 b, float r){
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
void main(){
  vec2 p = (vUV - 0.5) * 2.0;
  float d = sdRound(p, vec2(0.74), 0.2);
  if (d > 0.04) { finalColor = vec4(0.0); return; }
  float body = 1.0 - smoothstep(-0.02, 0.01, d);
  float v = floor(uP.x + 0.5);
  float pips = 0.0;
  vec2 pp = p / 0.38;
  float pr = 0.24;
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    vec2 c = vec2(mod(fi, 3.0) - 1.0, floor(fi / 3.0) - 1.0);
    bool on = false;
    if (i == 4) on = (v == 1.0 || v == 3.0 || v == 5.0);
    else if (i == 0 || i == 8) on = (v >= 2.0);
    else if (i == 2 || i == 6) on = (v >= 4.0);
    else if (i == 3 || i == 5) on = (v == 6.0);
    if (on) pips += 1.0 - smoothstep(pr * 0.7, pr, length(pp - c * 0.78));
  }
  float shade = 0.55 + 0.45 * clamp(dot(normalize(p + vec2(0.001)), vec2(-0.6, -0.8)) * -0.5 + 0.55, 0.0, 1.0);
  vec3 base = mix(uC.rgb * 1.6, uB.rgb, shade) * 0.85 + uA.rgb * 0.12;
  float rim = exp(-pow((d + 0.04) / 0.06, 2.0));
  vec3 col = base * (1.0 - pips * 0.92) + uA.rgb * rim * uP.y + uB.rgb * pips * 0.1;
  float glow = exp(-max(d, 0.0) / 0.12) * 0.5 * uP.y;
  float a = body + glow * (1.0 - body);
  col = col * body + uB.rgb * glow * (1.0 - body);
  finalColor = outNormal(col, a);
}`,hourglass:`
void main(){
  vec2 p = (vUV - 0.5) * 2.0;
  float y = -p.y;
  float ay = abs(y);
  float wall = 0.08 + 0.62 * pow(clamp(ay, 0.0, 1.0), 1.3);
  float inGlass = step(abs(p.x), wall) * step(ay, 0.88);
  float dEdge = abs(abs(p.x) - wall);
  float rim = exp(-dEdge * dEdge / 0.0016) * step(ay, 0.9) * 0.9;
  float cap = step(0.88, ay) * step(ay, 0.97) * step(abs(p.x), 0.74);
  float lvl = uP.x;
  float topLine = 0.08 + lvl * 0.78;
  float topSand = inGlass * step(0.04, y) * step(y, topLine) * step(0.0, y);
  float botTop = -0.88 + (1.0 - lvl) * 0.78;
  float mound = botTop + 0.08 * (1.0 - smoothstep(0.0, 0.45, abs(p.x)));
  float botSand = inGlass * step(y, -0.02) * step(-0.88, y) * step(y, mound);
  float stream = step(abs(p.x), 0.018) * step(mound, y) * step(y, 0.06) * step(0.001, lvl) * step(lvl, 0.999);
  float grain = 0.75 + 0.25 * h21(floor(p * 38.0) + floor(uT * 9.0));
  float sand = clamp(topSand + botSand, 0.0, 1.0) * grain;
  vec3 col = uC.rgb * inGlass * 0.4;
  col += uB.rgb * sand * 0.9;
  col += uA.rgb * (stream * 1.1 + rim * (0.7 + uP.y * 0.8) + cap * 0.9);
  float glow = exp(-pow(length(p * vec2(0.8, 0.5)) / 0.9, 2.0)) * 0.22 * uP.y;
  col += uB.rgb * glow;
  float a = clamp(inGlass * 0.28 + sand + stream + rim + cap + glow, 0.0, 1.0);
  finalColor = outNormal(col, a);
}`,shell:`
vec2 vor2(vec2 p){
  vec2 ip = floor(p);
  vec2 fp = fract(p);
  float d1 = 9.0;
  float d2 = 9.0;
  float id = 0.0;
  for (int j = -1; j <= 1; j++)
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = h22(ip + g + uSeed);
      float d = length(g + o - fp);
      if (d < d1) { d2 = d1; d1 = d; id = h21(ip + g + uSeed); } else if (d < d2) d2 = d;
    }
  return vec2(d2 - d1, id);
}
void main(){
  vec2 p = (vUV - 0.5) * 2.0;
  float r = length(p);
  if (r > 1.0) { finalColor = vec4(0.0); return; }
  float cs = cos(uP.z);
  float sn = sin(uP.z);
  vec2 q = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);
  float z = sqrt(max(1.0 - r * r, 0.0));
  vec2 sp = q / (0.55 + z * 0.9);
  vec2 v = vor2(sp * 3.2);
  float edge = 1.0 - smoothstep(0.0, 0.07 + 0.05 * uP.y, v.x);
  float facet = 0.12 + 0.28 * v.y;
  float fres = pow(r, 2.6);
  float sweep = pow(max(0.0, sin((q.x + q.y) * 5.0 - uT * 3.0 + v.y * 2.0)), 14.0) * 0.8;
  float gl = pow(h21(floor(sp * 3.2) + 5.0 + floor(uT * 4.0)), 10.0) * 1.2;
  float I = (edge * 0.8 + facet * 0.55 + fres * 0.9 + sweep * 0.5 + gl * 0.4) * (0.82 + 0.18 * uP.x);
  I *= 1.0 - smoothstep(0.92, 1.0, r);
  vec3 col = uB.rgb * I * 0.9 + uA.rgb * (edge * 0.6 + fres * 0.5 + sweep + gl) * 0.55;
  finalColor = outAdd(col * uR.x, I);
}`,vein:`
vec2 vor3(vec2 p){
  vec2 ip = floor(p);
  vec2 fp = fract(p);
  float d1 = 9.0;
  float d2 = 9.0;
  for (int j = -1; j <= 1; j++)
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = h22(ip + g + uSeed);
      float d = length(g + o - fp);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
  return vec2(d1, d2);
}
void main(){
  vec2 p = (vUV - 0.5) * 2.0;
  float r = length(p);
  float n1 = (vn(p * 3.0 + uSeed) - 0.5) * 0.25;
  vec2 v = vor3((p + n1) * uP.w);
  float e = v.y - v.x;
  float thin = uP.y < 0.5 ? 0.06 : 0.035;
  float line = 1.0 - smoothstep(0.0, thin, e);
  float reach = uP.x * 1.15;
  float front = smoothstep(reach, reach - 0.3, r + (vn(p * 4.0) - 0.5) * 0.3);
  float pulse = 0.65 + 0.35 * sin(uT * uP.z - r * 8.0);
  float I = line * front * pulse;
  float glow = (1.0 - smoothstep(0.0, thin * 4.0, e)) * front * 0.3;
  float hot = exp(-pow((r - reach * 0.86) / 0.07, 2.0)) * line * 0.9;
  float m = 1.0 - smoothstep(0.88, 1.0, r);
  float v2 = (I * 1.3 + glow + hot) * m;
  vec3 col = uB.rgb * v2 * 0.9 + uA.rgb * (I * 0.7 + hot) * m;
  finalColor = outAdd(col, v2);
}`,feather:`
void main(){
  float x = vUV.x;
  float y = (vUV.y - 0.5) * 2.0;
  float c = uP.y * sin(3.14159 * x) * 0.5;
  float yy = y - c;
  float w = 0.8 * pow(sin(3.14159 * pow(clamp(x, 0.0, 1.0), 0.75)), 0.8) * (1.0 - 0.25 * x);
  float inV = 1.0 - smoothstep(w - 0.04, w, abs(yy));
  float sh = sign(yy);
  float barb = abs(fract(x * uP.z - abs(yy) * 1.7 * sh * 0.0 + abs(yy) * 5.0 - 0.0) - 0.5);
  float stripe = 0.55 + 0.45 * smoothstep(0.1, 0.4, barb);
  float rachis = exp(-yy * yy / 0.0012) * step(0.02, x) * step(x, 0.985);
  float edge = exp(-pow((abs(yy) - w) / 0.05, 2.0)) * 0.6;
  float tip = exp(-pow((x - 0.97) / 0.05, 2.0)) * exp(-y * y * 20.0);
  float I = (inV * stripe * 0.95 + rachis * 0.9 + edge * 0.6 + tip) * smoothstep(0.0, 0.05, x);
  vec3 col = uB.rgb * I * 0.8 + uA.rgb * (rachis * 0.9 + edge * 0.5 + tip) * 0.9;
  finalColor = outAdd(col * uP.x, I);
}`,crescent:`
void main(){
  vec2 p = (vUV - 0.5) * 2.0;
  float d = length(p);
  float a = atan(p.y, p.x);
  float s = (a + 2.55) / 3.3;
  float head = max(uP.x, 0.001);
  float rs = clamp(s / head, 0.0, 1.0);
  float span = smoothstep(0.0, 0.02, s) * (1.0 - smoothstep(head - 0.02, head, s)) * step(0.0, s);
  float w = max(uP.z * (1.0 - pow(rs, 1.15) * 0.93), 0.004);
  float rel = (d - (uP.y - w * 0.5)) / w;
  float n = fbm(vec2(a * 2.0 + uSeed, d * 5.0));
  float band = smoothstep(0.0, 0.05, rel) * (1.0 - smoothstep(0.3, 1.0, rel + (n - 0.5) * 0.3));
  float m = band * span;
  float rays = pow(abs(sin(a * uP.w * 0.5 + uSeed)), 24.0) * smoothstep(0.35, 1.0, d)
             * (1.0 - smoothstep(0.85, 1.0, d)) * span * (1.0 - rs * 0.6) * step(0.5, uP.w);
  float nn = fbm(p * 3.5 + uSeed);
  float thr = mix(-0.1, 1.05, uR.y);
  float keep = smoothstep(thr - 0.02, thr + 0.02, nn);
  float rim = (1.0 - smoothstep(thr, thr + 0.12, nn)) * keep;
  float I = (m + rays * 0.7) * keep;
  float hot = pow(1.0 - clamp(rel, 0.0, 1.0), 2.0) * m * keep;
  vec3 col = (uB.rgb * I * 0.85 + uA.rgb * (hot * 1.3 + rim * m * 1.6)) * uR.x;
  finalColor = outAdd(col, I);
}`,oroshi:`
void oroDisc(out float body, out float core, out float dk){
  vec2 q = (vUV - 0.5) * 2.0;
  float r = length(q);
  float th = atan(q.y, q.x);
  float sw = th + uR.x * (1.0 - r) * 3.2 - uT * uR.z * 4.0;
  float side = 0.35 + 0.65 * smoothstep(-0.7, 0.9, cos(th - uR.y));
  float n1 = vn(vec2(sw * 2.4 + uSeed, r * 8.0 - uT * 1.4));
  float n2 = vn(vec2(sw * 5.3 + uSeed * 1.7, r * 15.0 + uT * 0.8));
  float strand = smoothstep(0.52, 0.86, n1) * (0.55 + 0.6 * n2);
  float tear = smoothstep(0.32, 0.62, fbm(vec2(sw * 1.2 + 4.0, r * 3.0 + uSeed)));
  float mask = smoothstep(uP.y, uP.y + 0.18, r) * (1.0 - smoothstep(uP.x * 0.75, uP.x, r));
  body = strand * tear * mask * side;
  core = smoothstep(0.78, 0.95, n1) * tear * mask * side * smoothstep(0.3, 0.9, r / max(uP.x, 0.01));
  dk = (0.35 + 0.65 * tear) * mask * (0.55 + 0.45 * side) * (1.0 - smoothstep(0.2, 1.0, r));
}
void oroColumn(out float body, out float core, out float dk){
  float s = 1.0 - vUV.y;
  float y = (vUV.x - 0.5) * 2.0;
  float hw = 0.32 + 0.6 * s;
  float span = step(uP.y, s) * (1.0 - smoothstep(uP.x - 0.08, uP.x, s));
  body = 0.0;
  core = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float ph = s * (2.2 + uR.x) * 6.2832 - uT * uR.z * 7.0 + fi * 1.047 + uSeed;
    float cen = sin(ph) * hw;
    float dep = cos(ph);
    float thk = (0.05 + 0.05 * h11(fi + uSeed)) * (0.7 + 0.5 * s);
    float d = abs(y - cen) / thk;
    float torn = smoothstep(0.3, 0.62, vn(vec2(s * 7.0 - uT * 3.0 + fi * 5.1, fi * 2.3 + uSeed)));
    float line = (1.0 - smoothstep(0.35, 1.0, d)) * torn;
    float front = 0.3 + 0.7 * max(dep, 0.0);
    body += line * front;
    core += (1.0 - smoothstep(0.0, 0.35, d)) * torn * max(dep, 0.0) * smoothstep(0.55, 0.95, s / max(uP.x, 0.01));
  }
  body *= span;
  core *= span;
  dk = span * (1.0 - smoothstep(hw * 0.7, hw * 1.05, abs(y))) * 0.8;
}
void oroWake(out float body, out float core, out float dk){
  float x = vUV.x;
  float y = (vUV.y - 0.5) * 2.0;
  float depth = uP.z;
  body = 0.0;
  core = 0.0;
  dk = 0.0;
  int N = int(10.0 + 14.0 * uQ);
  for (int i = 0; i < 24; i++) {
    if (i >= N) break;
    float fi = float(i);
    float a = h11(fi * 3.7 + uSeed);
    float b = h11(fi * 5.9 + uSeed * 1.3);
    float c = h11(fi * 7.1 + uSeed * 2.1);
    float yi = (a - 0.5) * 1.7 * uR.y;
    float hd = uP.x - c * 0.22 * uR.x;
    float tl = max(uP.y, hd - (0.35 + 0.5 * b));
    float tau = (x - tl) / max(hd - tl, 0.02);
    if (tau < 0.0 || tau > 1.0) continue;
    float wav = (vn(vec2(x * 3.0 - uT * uR.z * 2.0, fi * 4.3)) - 0.5) * 0.12;
    float w = mix(0.012 + 0.03 * b, 0.05 + 0.06 * b, depth) * pow(1.0 - tau, 0.15) * smoothstep(0.0, 0.35, tau);
    w *= 1.0 - smoothstep(0.82, 1.0, tau) * 0.85;
    float d = abs(y - yi - wav) / max(w, 0.003);
    float ln = (1.0 - smoothstep(0.3, 1.0, d)) * (0.25 + 0.75 * tau);
    body += ln;
    core += (1.0 - smoothstep(0.0, 0.5, d)) * smoothstep(0.82, 0.98, tau);
    dk += (1.0 - smoothstep(0.2, 2.2, d)) * (0.4 + 0.6 * tau);
  }
  body = min(body, 1.4);
  core = min(core, 1.0);
}
void oroOut(out float body, out float core, out float dk){
  vec2 q = vec2((vUV.x - 0.28) / 0.72, (vUV.y - 0.5) * 2.0);
  float r = length(q);
  float th = atan(q.y, q.x);
  float fw = smoothstep(-0.25, 0.75, cos(th));
  float R = uP.x;
  float n1 = vn(vec2(th * 8.0 + uSeed, r * 3.5 - uT * uR.z * 5.0));
  float n2 = vn(vec2(th * 19.0 + uSeed * 2.0, r * 7.0 - uT * uR.z * 8.0));
  float streak = smoothstep(0.45, 0.85, n1) * (0.5 + 0.7 * n2);
  float inner = smoothstep(uP.y, uP.y + 0.15, r) * (1.0 - smoothstep(R - 0.02, R + 0.04, r));
  float lead = smoothstep(R - 0.16, R - 0.02, r) * (1.0 - smoothstep(R - 0.02, R + 0.05, r));
  float tear = smoothstep(0.3, 0.6, fbm(vec2(th * 2.5 + 7.0, r * 2.0 - uT)));
  body = (streak * inner * (0.35 + 0.65 * smoothstep(R - 0.55, R, r)) + lead * 0.8) * fw * tear;
  core = lead * fw * tear * smoothstep(0.55, 0.9, n2);
  dk = inner * fw * (0.4 + 0.6 * tear);
}
void main(){
  float body = 0.0;
  float core = 0.0;
  float dk = 0.0;
  if (uR.w < 0.5) {
    if (uP.z < 0.5) oroDisc(body, core, dk);
    else oroColumn(body, core, dk);
  } else if (uR.w < 1.5) oroWake(body, core, dk);
  else oroOut(body, core, dk);
  float gain = abs(uP.w);
  if (uP.w < 0.0) {
    finalColor = outNormal(uC.rgb, clamp(dk * 0.5, 0.0, 0.8) * gain);
  } else {
    float mist = fbm(vUV * 3.0 + uSeed) * dk * 0.25;
    vec3 col = uC.rgb * mist + uB.rgb * body * 0.8 + uA.rgb * core * 0.9;
    col *= gain;
    finalColor = outAdd(col, (body + core) * gain);
  }
}`,rimshell:U};var it=`
in vec2 aPosition;
in vec2 aUV;
out vec2 vUV;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main(){
  mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
  gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  vUV = aUV;
}`;var ut=`
precision highp float;
in vec2 vUV;
out vec4 finalColor;
uniform sampler2D uTex;
uniform sampler2D uLut;
uniform sampler2D uNoise;
uniform sampler2D uFlow;
uniform vec4 uCell;
uniform vec4 uTint;
uniform vec4 uL0;
uniform vec4 uL1;
uniform vec4 uL2;
uniform vec4 uL3;

vec2 cellUv(vec2 uv){
  vec2 h = uL3.zw;
  return uCell.xy + clamp(uv, h, 1.0 - h) * uCell.zw;
}
vec3 lutAt(float e){ return texture(uLut, vec2(clamp(e, 0.0, 1.0), uL0.x)).rgb; }
void main(){
  vec2 uv = vUV;
  vec4 s;
  if (uL2.y > 0.0) {
    float tt = uL3.x * uL2.z;
    float pA = fract(tt);
    float pB = fract(tt + 0.5);
    float w = abs(1.0 - 2.0 * pA);
    vec2 v = (texture(uFlow, uv * 0.75 + uL3.y).rg * 2.0 - 1.0) * uL2.y;
    vec4 sA = texture(uTex, cellUv(uv - v * pA));
    vec4 sB = texture(uTex, cellUv(uv - v * pB + 0.013));
    s = mix(sB, sA, w);
  } else {
    s = texture(uTex, cellUv(uv));
  }
  float a = s.a;
  vec3 col;
  if (uL0.x >= 0.0) {
    float g = a > 0.002 ? dot(s.rgb, vec3(0.299, 0.587, 0.114)) / a : 0.0;
    g = clamp(g - uL0.w * uL2.w, 0.0, 1.0);
    if (uL0.z > 0.5) g = floor(g * uL0.z + 0.5) / uL0.z;
    col = lutAt(g) * uL0.y * a;
  } else {
    col = s.rgb * uTint.rgb * uL0.y;
  }
  float alpha = a;
  if (uL1.x > 0.001) {
    float edge = uL1.y;
    float n = texture(uNoise, uv * 1.7 + vec2(uL3.y, uL3.y * 0.37)).r;
    n = mix(n, 1.0 - uv.y, uL1.w);
    float thr = mix(-edge - 0.03, 1.02, uL1.x);
    float body = smoothstep(thr - 0.012, thr + 0.012, n);
    float rim = (1.0 - smoothstep(thr, thr + edge, n)) * body;
    float charB = (1.0 - smoothstep(thr + edge, thr + edge * 2.6, n)) * body * (1.0 - rim);
    vec3 hot = uL0.x >= 0.0 ? lutAt(0.62 + 0.38 * (1.0 - rim)) : mix(uTint.rgb, vec3(1.0), 0.6);
    col = mix(col, hot * uL1.z * a, rim);
    col *= 1.0 - uL2.x * charB;
    alpha *= body;
    col *= body;
  }
  float k = uTint.a;
  finalColor = vec4(col * k, alpha * k);
}`;var F=`assets/fx/vfx/`;var d=null;var A=null;var k=0;function bt(r){return k=performance.now(),d?Promise.resolve(d):(A??=L$1(null,null,function*(){try{let t=(a,l)=>L$1(null,null,function*(){let i=yield r.pixi.Assets.load({src:`${F}${k$1[a].file}`,data:{alphaMode:`no-premultiply-alpha`}});return l&&(i.source.style.addressMode=`repeat`),i}),[o,e,s]=yield Promise.all([t(`tex-lut`,!1),t(`tex-noise`,!0),t(`tex-flow`,!0)]);return d={lut:o,noise:e,flow:s},d}catch(t){return null}finally{A=null}}),A)}function R(){return d&&(k=performance.now()),d}function wt(r,t=9e4){if(!d||performance.now()-k<t)return!1;if(r)for(let o of[`tex-lut`,`tex-noise`,`tex-flow`])r.pixi.Assets.unload(`${F}${k$1[o].file}`).catch(()=>{});return d=null,!0}var E=class{constructor(t,o,e,s){this.t=t,this.addLayer=o,this.normalLayer=e,this.cap=s,this.pools=new Map,this.program=null,this.geometry=null,this.broken=!1,this.used=0}begin(){for(let t of this.pools.values())t.used=0;this.used=0}end(){for(let t of this.pools.values())for(let o=t.used;o<t.list.length;o++)t.list[o].mesh.visible=!1}make(t,o){let e=this.t.pixi;try{this.program??=e.GlProgram.from({vertex:it,fragment:ut,name:`fxb-sheet`}),this.geometry??=new e.MeshGeometry({positions:new Float32Array([-.5,-.5,.5,-.5,.5,.5,-.5,.5]),uvs:new Float32Array([0,0,1,0,1,1,0,1]),indices:new Uint32Array([0,1,2,0,2,3])});let s=()=>({value:new Float32Array(4),type:`vec4<f32>`}),a=new e.Shader({glProgram:this.program,resources:{uTex:t.source,uLut:o.lut.source,uNoise:o.noise.source,uFlow:o.flow.source,fxU:{uCell:s(),uTint:s(),uL0:s(),uL1:s(),uL2:s(),uL3:s()}}}),l=new e.Mesh({geometry:this.geometry,shader:a});l.visible=!1;return{mesh:l,u:a.resources.fxU.uniforms}}catch(s){return this.broken=!0,null}}draw(t,o,e,s,a){let l=R();if(this.broken||!l)return!1;if(a.alpha<=.008||s<=.5||a.look.thr>=.995)return!0;if(this.used>=this.cap)return!1;let i=t.source.uid,n=this.pools.get(i);n||(n={list:[],used:0},this.pools.set(i,n));let p=n.list[n.used];if(!p){let b=this.make(t,l);if(!b)return!1;p=b,(a.blend===`normal`?this.normalLayer:this.addLayer).addChild(p.mesh),n.list.push(p)}n.used++,this.used++;let u=p.mesh,v=a.blend===`normal`?this.normalLayer:this.addLayer;u.parent!==v&&v.addChild(u),u.blendMode=a.blend===`normal`?`normal`:`add`,u.visible=!0,u.position.set(o,e);let x=s/Math.max(t.width,t.height,1);u.scale.set(t.width*x*(a.sx??1),t.height*x*(a.sy??1)),u.rotation=a.rot??0;let y=t.source.width,g=t.source.height,c=t.frame,f=a.look,h=(b,B,G,_,D)=>{let w=p.u[b];w[0]=B,w[1]=G,w[2]=_,w[3]=D};h(`uCell`,c.x/y,c.y/g,c.width/y,c.height/g),h(`uTint`,(a.tint>>16&255)/255,(a.tint>>8&255)/255,(a.tint&255)/255,Math.min(1,a.alpha)*f.alphaMul);let q=k$1[`tex-lut`].h;return h(`uL0`,f.row>=0?(f.row+.5)/q:-1,f.gain,f.poster,f.cool),h(`uL1`,f.thr,f.edge,f.edgeGain,f.dir),h(`uL2`,f.burn,f.flowStr,f.flowSpeed,a.u),h(`uL3`,a.t,a.seed%1,.5/Math.max(1,c.width),.5/Math.max(1,c.height)),!0}destroy(){for(let t of this.pools.values())for(let o of t.list)o.mesh.destroyed||o.mesh.destroy();this.pools.clear()}};var L=(r,t,o)=>{t[0]=(r>>16&255)/255,t[1]=(r>>8&255)/255,t[2]=(r&255)/255,t[3]=o};var M=class{constructor(t,o,e,s,a){this.t=t,this.addLayer=o,this.normalLayer=e,this.cap=s,this.quality=a,this.pools=new Map,this.programs=new Map,this.geometry=null,this.broken=!1,this.used=0}begin(){for(let t of this.pools.values())t.used=0;this.used=0}end(){for(let t of this.pools.values())for(let o=t.used;o<t.list.length;o++)t.list[o].mesh.visible=!1}make(t){let o=this.t.pixi;try{let e=this.programs.get(t);e||(e=o.GlProgram.from({vertex:z,fragment:C+V[t],name:`fxb-${t}`}),this.programs.set(t,e)),this.geometry??=new o.MeshGeometry({positions:new Float32Array([-.5,-.5,.5,-.5,.5,.5,-.5,.5]),uvs:new Float32Array([0,0,1,0,1,1,0,1]),indices:new Uint32Array([0,1,2,0,2,3])});let s=new o.Shader({glProgram:e,resources:{uLut:(R()?.lut??o.Texture.WHITE).source,fxU:{uK:{value:new Float32Array([-1,1,0,0]),type:`vec4<f32>`},uT:{value:0,type:`f32`},uU:{value:0,type:`f32`},uSeed:{value:0,type:`f32`},uQ:{value:1,type:`f32`},uAsp:{value:1,type:`f32`},uA:{value:new Float32Array(4),type:`vec4<f32>`},uB:{value:new Float32Array(4),type:`vec4<f32>`},uC:{value:new Float32Array(4),type:`vec4<f32>`},uP:{value:new Float32Array(4),type:`vec4<f32>`},uR:{value:new Float32Array(4),type:`vec4<f32>`}}}}),a=new o.Mesh({geometry:this.geometry,shader:s});a.visible=!1;return{mesh:a,shader:s,uniforms:s.resources.fxU.uniforms}}catch(e){return this.broken=!0,null}}ready(t){if(this.broken)return!1;let o=this.pools.get(t);if(o&&o.list.length>0)return!0;let e=this.make(t);return e?(o||(o={list:[],used:0},this.pools.set(t,o)),this.normalLayer.addChild(e.mesh),o.list.push(e),!0):!1}draw(t,o,e,s,a,l){if(this.broken)return!1;if(l.alpha<=.008||s<1||a<1||this.used>=this.cap)return!0;let i=this.pools.get(t);i||(i={list:[],used:0},this.pools.set(t,i));let n=i.list[i.used];if(!n){let f=this.make(t);if(!f)return!1;n=f,(l.blend===`normal`?this.normalLayer:this.addLayer).addChild(n.mesh),i.list.push(n)}i.used++,this.used++;let p=n.mesh,u=n.uniforms,v=l.blend===`normal`?this.normalLayer:this.addLayer;p.parent!==v&&v.addChild(p),p.blendMode=l.blend===`normal`?`normal`:`add`,p.visible=!0,p.position.set(o,e),p.scale.set(s,a),p.rotation=l.rot??0,u.uT=l.t,u.uU=l.u,u.uSeed=l.seed,u.uQ=this.quality,u.uAsp=s/a,L(l.a,u.uA,l.alpha),L(l.b,u.uB,1),L(l.c,u.uC,1);let x=u.uK;x[0]=l.lut!==void 0&&l.lut>=0&&R()!==null?(l.lut+.5)/k$1[`tex-lut`].h:-1,x[1]=l.lutGain??1;let g=u.uP,c=u.uR;for(let f=0;f<4;f++)g[f]=l.p?.[f]??0,c[f]=l.r?.[f]??0;return!0}destroy(){for(let t of this.pools.values())for(let o of t.list)o.mesh.destroyed||o.mesh.destroy();this.pools.clear()}};export{bt as a,pt as c,V as i,wt as l,M as n,ct as o,N as r,dt as s,E as t};