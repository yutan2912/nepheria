// three.js のうち、技のファイルが使う所だけを持つ小さい描画の部品。名前と働きは three に合わせてある(技のファイルを中身を変えずに動かすため)。
// 違う所は3つ。
//  1 組み立てたシェーダーを、技が終わっても取っておく(2回目から待たない)
//  2 画面の大きさ(1920×1080 の決め打ち)を、実際の画面の大きさに読み替える。画面と同じ形の下書きは、軽くするために細かさ(k)を下げられる
//  3 技が作った絵や下書きを、終わった時にまとめて片付ける
const C = { NoBlending: 0, NormalBlending: 1, CustomBlending: 5, AddEquation: 100, MaxEquation: 104, ZeroFactor: 200, OneFactor: 201, SrcAlphaFactor: 204, OneMinusSrcAlphaFactor: 205, FrontSide: 0, BackSide: 1, DoubleSide: 2,
  RepeatWrapping: 1000, ClampToEdgeWrapping: 1001, NearestFilter: 1003, LinearFilter: 1006, LinearMipmapLinearFilter: 1008, UnsignedByteType: 1009, FloatType: 1015, HalfFloatType: 1016, RGBAFormat: 1023, RedFormat: 1028,
  GLSL3: '300 es', DynamicDrawUsage: 35048, StaticDrawUsage: 35044, NoColorSpace: '', LinearSRGBColorSpace: 'srgb-linear' };
let nid = 0;

class Vector2 { constructor(x = 0, y = 0) { this.x = x; this.y = y; } set(x, y) { this.x = x; this.y = y; return this; } copy(v) { return this.set(v.x, v.y); } clone() { return new Vector2(this.x, this.y); } }
class Vector3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z = this.z) { this.x = x; this.y = y; this.z = z; return this; } copy(v) { return this.set(v.x, v.y, v.z); } clone() { return new Vector3(this.x, this.y, this.z); } }
class Vector4 { constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; } set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; } copy(v) { return this.set(v.x, v.y, v.z, v.w); } clone() { return new Vector4(this.x, this.y, this.z, this.w); } }

class Node {
  constructor() { this.id = ++nid; this.children = []; this.parent = null; this.visible = true; this.position = new Vector3(); this.scale = new Vector3(1, 1, 1); this.rotation = { x: 0, y: 0, z: 0 }; this.renderOrder = 0; }
  add(...l) { for (const c of l) { c.parent?.remove(c); c.parent = this; this.children.push(c); } return this; }
  remove(...l) { for (const c of l) { const i = this.children.indexOf(c); if (i >= 0) { this.children.splice(i, 1); c.parent = null; } } return this; }
  updateMatrixWorld() {}
  /** 4×4(列が先)。回すのは z だけ */
  local(out) { const c = Math.cos(this.rotation.z), n = Math.sin(this.rotation.z), { x: sx, y: sy, z: sz } = this.scale, p = this.position; out[0] = c * sx; out[1] = n * sx; out[2] = 0; out[3] = 0; out[4] = -n * sy; out[5] = c * sy; out[6] = 0; out[7] = 0; out[8] = 0; out[9] = 0; out[10] = sz; out[11] = 0; out[12] = p.x; out[13] = p.y; out[14] = p.z; out[15] = 1; return out; }
}
class Scene extends Node {}
class Mesh extends Node { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; this.isMesh = true; this.frustumCulled = true; } onBeforeRender() {} }
const EYE = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
class Camera extends Node { constructor() { super(); this.projection = EYE(); } }
class OrthographicCamera extends Camera { constructor(l, r, t, b, n = .1, f = 2000) { super(); const p = this.projection; p[0] = 2 / (r - l); p[5] = 2 / (t - b); p[10] = -2 / (f - n); p[12] = -(r + l) / (r - l); p[13] = -(t + b) / (t - b); p[14] = -(f + n) / (f - n); } }

class BufferAttribute {
  constructor(array, itemSize, normalized = false) { this.array = array; this.itemSize = itemSize; this.normalized = normalized; this.count = array.length / itemSize; this.version = 0; this.usage = C.StaticDrawUsage; }
  setUsage(u) { this.usage = u; return this; }
  set needsUpdate(v) { if (v) this.version++; }
  getX(i) { return this.array[i * this.itemSize]; } getY(i) { return this.array[i * this.itemSize + 1]; } getZ(i) { return this.array[i * this.itemSize + 2]; } getW(i) { return this.array[i * this.itemSize + 3]; }
  setX(i, x) { this.array[i * this.itemSize] = x; return this; } setY(i, y) { this.array[i * this.itemSize + 1] = y; return this; } setZ(i, z) { this.array[i * this.itemSize + 2] = z; return this; }
  setXY(i, x, y) { i *= this.itemSize; this.array[i] = x; this.array[i + 1] = y; return this; }
  setXYZ(i, x, y, z) { i *= this.itemSize; const a = this.array; a[i] = x; a[i + 1] = y; a[i + 2] = z; return this; }
  setXYZW(i, x, y, z, w) { i *= this.itemSize; const a = this.array; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = w; return this; }
}
class Float32BufferAttribute extends BufferAttribute { constructor(a, n, z) { super(new Float32Array(a), n, z); } }
class InstancedBufferAttribute extends BufferAttribute { constructor(a, n, z, per = 1) { super(a, n, z); this.isInstancedBufferAttribute = true; this.meshPerAttribute = per; } }
class BufferGeometry {
  constructor() { this.attributes = {}; this.index = null; this.drawRange = { start: 0, count: Infinity }; this.ver = 0; }
  setAttribute(n, a) { this.attributes[n] = a; this.ver++; return this; } getAttribute(n) { return this.attributes[n]; }
  setIndex(i) { this.index = Array.isArray(i) ? new BufferAttribute(i.some((x) => x > 65534) ? new Uint32Array(i) : new Uint16Array(i), 1) : i; this.ver++; return this; }
  setDrawRange(start, count) { this.drawRange.start = start; this.drawRange.count = count; } dispose() {}
}
class InstancedBufferGeometry extends BufferGeometry { constructor() { super(); this.isInstancedBufferGeometry = true; this.instanceCount = Infinity; } }
class PlaneGeometry extends BufferGeometry {
  constructor(w = 1, h = 1, sx = 1, sy = 1) {
    super(); const gx = sx + 1, gy = sy + 1, P = new Float32Array(gx * gy * 3), N = new Float32Array(gx * gy * 3), U = new Float32Array(gx * gy * 2), I = gx * gy > 65534 ? new Uint32Array(sx * sy * 6) : new Uint16Array(sx * sy * 6); let k = 0;
    for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++, k++) { P[k * 3] = x * w / sx - w / 2; P[k * 3 + 1] = -(y * h / sy - h / 2); N[k * 3 + 2] = 1; U[k * 2] = x / sx; U[k * 2 + 1] = 1 - y / sy; }
    k = 0; for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) { const a = x + gx * y, b = x + gx * (y + 1), c = b + 1, d = a + 1; I[k++] = a; I[k++] = b; I[k++] = d; I[k++] = b; I[k++] = c; I[k++] = d; }
    this.setIndex(new BufferAttribute(I, 1)); this.setAttribute('position', new BufferAttribute(P, 3)); this.setAttribute('normal', new BufferAttribute(N, 3)); this.setAttribute('uv', new BufferAttribute(U, 2));
  }
}

class Texture {
  constructor(image = null) { this.id = ++nid; this.isTexture = true; this.image = image; this.version = 0; this.flipY = true; this.premultiplyAlpha = false; this.generateMipmaps = true; this.minFilter = C.LinearMipmapLinearFilter; this.magFilter = C.LinearFilter; this.wrapS = this.wrapT = this.wrapR = C.ClampToEdgeWrapping; this.format = C.RGBAFormat; this.type = C.UnsignedByteType; this.anisotropy = 1; this.unpackAlignment = 4; this.colorSpace = ''; }
  set needsUpdate(v) { if (v) this.version++; } dispose() {}
}
class CanvasTexture extends Texture { constructor(c) { super(c); this.version = 1; } }
class DataTexture extends Texture { constructor(data, width, height, format = C.RGBAFormat, type = C.UnsignedByteType) { super({ data, width, height }); this.format = format; this.type = type; this.isData = true; this.flipY = false; this.generateMipmaps = false; this.unpackAlignment = 1; this.minFilter = this.magFilter = C.NearestFilter; } }
class Data3DTexture extends DataTexture { constructor(data, width, height, depth) { super(data, width, height); this.image.depth = depth; this.is3D = true; } }

const NOW = { W: 1920, H: 1080, k: 1, live: null };   // 今の画面。live には、この技が作った物を控える
class WebGLRenderTarget {
  constructor(w, h, o = {}) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); this.width = w; this.height = h;
    // 画面と同じ形の下書きだけ、細かさを変える。乱れや厚みの表のような物は、決められた大きさのまま
    const gamen = w > NOW.W / 80 && (Math.abs(w / h - NOW.W / NOW.H) < .03 + 2 / h || (w > NOW.W * .5 && h > NOW.H * .2 && o.type === C.HalfFloatType)), k = gamen ? NOW.k : 1; this.pw = Math.max(1, Math.round(w * k)); this.ph = Math.max(1, Math.round(h * k));
    const t = this.texture = new Texture({ width: this.pw, height: this.ph }); t.target = this; t.flipY = false; t.type = o.type ?? C.UnsignedByteType; t.generateMipmaps = o.generateMipmaps ?? false; t.minFilter = o.minFilter ?? C.LinearFilter; t.magFilter = o.magFilter ?? C.LinearFilter;
    this.depthBuffer = o.depthBuffer ?? true; this.samples = o.samples ?? 0; NOW.live?.add(this);
  }
  dispose() {}
}
class WebGL3DRenderTarget extends WebGLRenderTarget { constructor(w, h, d, o) { super(w, h, o); this.pw = this.width; this.ph = this.height; this.depth = d; const t = this.texture; t.is3D = true; t.image = { width: w, height: h, depth: d }; } }

class ShaderMaterial {
  constructor(o = {}) { this.id = ++nid; this.uniforms = {}; this.vertexShader = ''; this.fragmentShader = ''; this.transparent = false; this.depthTest = true; this.depthWrite = true; this.side = C.FrontSide; this.blending = C.NormalBlending; this.blendEquation = C.AddEquation; this.blendSrc = C.SrcAlphaFactor; this.blendDst = C.OneMinusSrcAlphaFactor; this.blendEquationAlpha = this.blendSrcAlpha = this.blendDstAlpha = null; Object.assign(this, o); NOW.mats?.push(this); }
  dispose() {}
}
class MeshBasicMaterial extends ShaderMaterial { constructor(o) { super({ vertexShader: 'void main(){gl_Position=vec4(position,1.);}', fragmentShader: 'out vec4 o;void main(){o=vec4(1.);}', ...o }); } }

const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
/** 32ビットの小数を、16ビットの小数の形にする */
export const toHalfFloat = (v) => { f32[0] = Math.min(65504, Math.max(-65504, v)); const x = u32[0], s = (x >>> 16) & 0x8000, e = ((x >>> 23) & 255) - 112, m = x & 0x7fffff; if (e >= 31) return s | 0x7bff; if (e <= 0) { if (e < -10) return s; const n = (m | 0x800000) >> (1 - e); return s | ((n + 0x1000) >> 13); } return s + (e << 10) + ((m + 0x1000) >> 13); };

const VHEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler3D;
uniform mat4 modelMatrix,modelViewMatrix,projectionMatrix,viewMatrix;uniform vec2 RES_;in vec3 position;in vec3 normal;in vec2 uv;
`, FHEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler3D;
uniform vec2 RES_,PXK_;uniform float LODK_;
#define FC_ vec4(gl_FragCoord.xy*PXK_,gl_FragCoord.zw)
#define textureLod(a,b,c) textureLod(a,b,max(0.,float(c)+LODK_))
`;
// 画面の大きさの決め打ちを、今の画面の大きさに読み替える
const yomikae = (s) => s.replace(/\bgl_FragCoord\b/g, 'FC_').replace(/\b1920\.0?(?!\d)/g, 'RES_.x').replace(/\b1080\.0?(?!\d)/g, 'RES_.y').replace(/\b960\.0?(?!\d)/g, '(RES_.x*.5)').replace(/\b540\.0?(?!\d)/g, '(RES_.y*.5)');

export class Renderer {
  constructor(canvas) {
    const g = this.g = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', desynchronized: false });
    if (!g) throw new Error('WebGL2 が無い');
    if (!g.getExtension('EXT_color_buffer_float')) throw new Error('小数の下書きが使えない');
    this.canvas = canvas; this.aniso = g.getExtension('EXT_texture_filter_anisotropic'); this.para = g.getExtension('KHR_parallel_shader_compile'); g.getExtension('OES_texture_float_linear');
    const x = g.getExtension('WEBGL_debug_renderer_info'); this.name = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '';
    this.programs = new Map(); this.buffers = new Map(); this.textures = new Map(); this.vaos = new Map(); this.pool = []; this.poolBytes = 0; this.target = null; this.layer = 0; this.calls = 0; this.common = {}; this.fbs = new Map();
    g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.disable(g.DITHER); g.clearColor(0, 0, 0, 0);
    this.none = this.whiteTex(g.TEXTURE_2D); this.none3 = this.whiteTex(g.TEXTURE_3D);
  }
  whiteTex(T) { const g = this.g, t = g.createTexture(), z = new Uint8Array(4); g.bindTexture(T, t); T === g.TEXTURE_2D ? g.texImage2D(T, 0, g.RGBA8, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, z) : g.texImage3D(T, 0, g.RGBA8, 1, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, z); g.texParameteri(T, g.TEXTURE_MIN_FILTER, g.NEAREST); return t; }

  // ---- シェーダー ----
  /** 組み立てを始める(終わりは待たない) */
  program(m) {
    const key = m.vertexShader + '\u0001' + m.fragmentShader; if (m.key_ === key) return m.prog_; let p = this.programs.get(key);
    if (!p) {
      const g = this.g, mk = (T, s) => { const h = g.createShader(T); g.shaderSource(h, s); g.compileShader(h); return h; }, v = mk(g.VERTEX_SHADER, VHEAD + yomikae(m.vertexShader)), f = mk(g.FRAGMENT_SHADER, FHEAD + yomikae(m.fragmentShader)), q = g.createProgram();
      g.attachShader(q, v); g.attachShader(q, f); g.bindAttribLocation(q, 0, 'position'); g.linkProgram(q); p = { q, v, f, ok: false }; this.programs.set(key, p);
    }
    m.key_ = key; m.prog_ = p; return p;
  }
  /** もう組み上がったか。待たない */
  done(p) { return p.ok || !this.para || this.g.getProgramParameter(p.q, this.para.COMPLETION_STATUS_KHR); }
  use(p) {
    const g = this.g; if (p.ok) return p;
    if (!g.getProgramParameter(p.q, g.LINK_STATUS)) throw new Error('シェーダーを組めない: ' + (g.getShaderInfoLog(p.f) || g.getShaderInfoLog(p.v) || g.getProgramInfoLog(p.q)).slice(0, 400));
    p.ok = true; p.un = []; p.at = []; let unit = 0;
    for (let i = 0, n = g.getProgramParameter(p.q, g.ACTIVE_UNIFORMS); i < n; i++) { const a = g.getActiveUniform(p.q, i), na = a.name.replace(/\[0\]$/, ''), sam = a.type === g.SAMPLER_2D || a.type === g.SAMPLER_3D; p.un.push({ na, type: a.type, size: a.size, loc: g.getUniformLocation(p.q, a.name), unit: sam ? unit++ : -1, arr: null }); }
    for (let i = 0, n = g.getProgramParameter(p.q, g.ACTIVE_ATTRIBUTES); i < n; i++) { const a = g.getActiveAttrib(p.q, i), loc = g.getAttribLocation(p.q, a.name); if (loc >= 0) p.at.push([a.name, loc]); }
    g.useProgram(p.q); for (const u of p.un) if (u.unit >= 0) g.uniform1i(u.loc, u.unit); this.cur = p; return p;
  }
  setUniform(u, v) {
    const g = this.g, T = u.type;
    if (u.unit >= 0) { g.activeTexture(g.TEXTURE0 + u.unit); if (T === g.SAMPLER_3D) g.bindTexture(g.TEXTURE_3D, v ? this.texture(v) : this.none3); else g.bindTexture(g.TEXTURE_2D, v ? this.texture(v) : this.none); return; }
    if (v === undefined || v === null) return;
    if (T === g.FLOAT) return u.size > 1 ? g.uniform1fv(u.loc, v) : g.uniform1f(u.loc, v);
    if (T === g.INT || T === g.BOOL) return u.size > 1 ? g.uniform1iv(u.loc, v) : g.uniform1i(u.loc, v);
    if (T === g.FLOAT_MAT4) return g.uniformMatrix4fv(u.loc, false, v); if (T === g.FLOAT_MAT3) return g.uniformMatrix3fv(u.loc, false, v);
    const n = T === g.FLOAT_VEC2 ? 2 : T === g.FLOAT_VEC3 ? 3 : 4; let a = v;
    if (u.size > 1 || !(Array.isArray(v) || ArrayBuffer.isView(v))) {
      a = u.arr ??= new Float32Array(n * u.size); const put = (i, e) => { if (Array.isArray(e) || ArrayBuffer.isView(e)) for (let k = 0; k < n; k++) a[i + k] = e[k]; else { a[i] = e.x; a[i + 1] = e.y; if (n > 2) a[i + 2] = e.z; if (n > 3) a[i + 3] = e.w; } };
      if (u.size === 1) put(0, v); else if (typeof v[0] === 'number') a.set(v.length > a.length ? v.slice(0, a.length) : v); else for (let i = 0; i < u.size && i < v.length; i++) put(i * n, v[i]);
    }
    n === 2 ? g.uniform2fv(u.loc, a) : n === 3 ? g.uniform3fv(u.loc, a) : g.uniform4fv(u.loc, a);
  }

  // ---- 絵 ----
  texture(t) {
    if (t.target) return this.targetOf(t.target).tex;
    const g = this.g; let e = this.textures.get(t); if (e && e.version === t.version) return e.tex; if (!e) this.textures.set(t, (e = { tex: g.createTexture(), version: -1 })); if (t.version === 0) return t.is3D ? this.none3 : this.none;
    const T = t.is3D ? g.TEXTURE_3D : g.TEXTURE_2D, im = t.image, [inn, fmt, typ] = this.form(t); g.bindTexture(T, e.tex); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, t.flipY && !t.is3D); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, t.premultiplyAlpha); g.pixelStorei(g.UNPACK_ALIGNMENT, t.unpackAlignment);
    if (t.is3D) g.texImage3D(T, 0, inn, im.width, im.height, im.depth, 0, fmt, typ, im.data); else if (t.isData) g.texImage2D(T, 0, inn, im.width, im.height, 0, fmt, typ, im.data); else g.texImage2D(T, 0, inn, fmt, typ, im);
    this.params(T, t); if (t.generateMipmaps && t.minFilter === C.LinearMipmapLinearFilter) g.generateMipmap(T); e.version = t.version; e.bytes = (im.width * im.height * (im.depth ?? 1)) * (t.format === C.RedFormat ? 1 : 4) * (t.type === C.HalfFloatType ? 2 : t.type === C.FloatType ? 4 : 1) * (t.generateMipmaps ? 1.34 : 1); t.onUpdate?.(t); return e.tex;
  }
  form(t) { const g = this.g; if (t.format === C.RedFormat) return t.type === C.FloatType ? [g.R32F, g.RED, g.FLOAT] : t.type === C.HalfFloatType ? [g.R16F, g.RED, g.HALF_FLOAT] : [g.R8, g.RED, g.UNSIGNED_BYTE]; return t.type === C.FloatType ? [g.RGBA32F, g.RGBA, g.FLOAT] : t.type === C.HalfFloatType ? [g.RGBA16F, g.RGBA, g.HALF_FLOAT] : [g.RGBA8, g.RGBA, g.UNSIGNED_BYTE]; }
  params(T, t) {
    const g = this.g, w = (x) => (x === C.RepeatWrapping ? g.REPEAT : g.CLAMP_TO_EDGE), f = (x) => (x === C.NearestFilter ? g.NEAREST : x === C.LinearMipmapLinearFilter ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR);
    g.texParameteri(T, g.TEXTURE_WRAP_S, w(t.wrapS)); g.texParameteri(T, g.TEXTURE_WRAP_T, w(t.wrapT)); if (T === g.TEXTURE_3D) g.texParameteri(T, g.TEXTURE_WRAP_R, w(t.wrapR)); g.texParameteri(T, g.TEXTURE_MIN_FILTER, f(t.minFilter)); g.texParameteri(T, g.TEXTURE_MAG_FILTER, t.magFilter === C.NearestFilter ? g.NEAREST : g.LINEAR);
    if (this.aniso && t.anisotropy > 1) g.texParameterf(T, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, t.anisotropy);
  }
  // 下書き。同じ形の物は、前の技が使い終わった物を使い回す
  targetOf(r) {
    if (r.got_) return r.got_; const g = this.g, t = r.texture, mip = t.minFilter === C.LinearMipmapLinearFilter, key = [r.pw, r.ph, r.depth ?? 0, t.type, mip, r.depthBuffer, r.samples, t.minFilter, t.magFilter].join(), i = this.pool.findIndex((x) => x.key === key);
    if (i >= 0) { const o = this.pool.splice(i, 1)[0]; this.poolBytes -= o.bytes; r.got_ = o; this.clearTarget(r); return o; }
    const T = r.depth ? g.TEXTURE_3D : g.TEXTURE_2D, [inn] = this.form(t), tex = g.createTexture(), lv = mip ? Math.floor(Math.log2(Math.max(r.pw, r.ph))) + 1 : 1, o = { key, tex, T, fb: g.createFramebuffer(), bytes: r.pw * r.ph * (r.depth ?? 1) * (t.type === C.HalfFloatType ? 8 : t.type === C.FloatType ? 16 : 4) * (mip ? 1.34 : 1) * (1 + r.samples) };
    g.activeTexture(g.TEXTURE0); g.bindTexture(T, tex); r.depth ? g.texStorage3D(T, 1, inn, r.pw, r.ph, r.depth) : g.texStorage2D(T, lv, inn, r.pw, r.ph); this.params(T, t);
    g.bindFramebuffer(g.FRAMEBUFFER, o.fb); r.depth ? g.framebufferTextureLayer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, tex, 0, 0) : g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, T, tex, 0);
    const dep = (fb, n) => { const d = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, d); n ? g.renderbufferStorageMultisample(g.RENDERBUFFER, n, g.DEPTH_COMPONENT24, r.pw, r.ph) : g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT24, r.pw, r.ph); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, d); return d; };
    if (r.samples && !r.depth) { const n = Math.min(r.samples, g.getParameter(g.MAX_SAMPLES)); o.ms = g.createFramebuffer(); o.color = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, o.color); g.renderbufferStorageMultisample(g.RENDERBUFFER, n, inn, r.pw, r.ph); g.bindFramebuffer(g.FRAMEBUFFER, o.ms); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, o.color); if (r.depthBuffer) o.dep = dep(o.ms, n); }
    else if (r.depthBuffer) o.dep = dep(o.fb, 0);
    r.got_ = o; this.clearTarget(r); return o;
  }
  clearTarget(r) { const g = this.g, o = r.got_; if (r.depth) return; for (const f of [o.fb, o.ms]) if (f) { g.bindFramebuffer(g.FRAMEBUFFER, f); g.clear(g.COLOR_BUFFER_BIT); } this.bound = null; }
  freeTarget(r) { const o = r.got_; if (!o) return; r.got_ = null; this.pool.push(o); this.poolBytes += o.bytes; while (this.poolBytes > 420e6 && this.pool.length) { const x = this.pool.shift(), g = this.g; this.poolBytes -= x.bytes; g.deleteTexture(x.tex); g.deleteFramebuffer(x.fb); if (x.ms) g.deleteFramebuffer(x.ms); if (x.color) g.deleteRenderbuffer(x.color); if (x.dep) g.deleteRenderbuffer(x.dep); } }

  // ---- 形 ----
  upload(a, T, n) {
    const g = this.g; let b = this.buffers.get(a); if (!b) this.buffers.set(a, (b = { b: g.createBuffer(), version: -1 })); if (b.version === a.version) return b.b; g.bindBuffer(T, b.b);
    if (b.version < 0) g.bufferData(T, a.array, a.usage === C.DynamicDrawUsage || a.version > 0 ? g.DYNAMIC_DRAW : g.STATIC_DRAW); else if (n !== undefined && n * a.itemSize < a.array.length) { if (n > 0) g.bufferSubData(T, 0, a.array, 0, n * a.itemSize); } else g.bufferSubData(T, 0, a.array);
    b.version = a.version; return b.b;
  }
  geometry(q, p) {
    const g = this.g, inst = q.isInstancedBufferGeometry; let m = this.vaos.get(q); if (!m) this.vaos.set(q, (m = new Map())); let v = m.get(p);
    g.bindVertexArray(null); for (const [na] of p.at) { const a = q.attributes[na]; if (a) this.upload(a, g.ARRAY_BUFFER, a.isInstancedBufferAttribute && Number.isFinite(q.instanceCount) ? q.instanceCount : undefined); }
    if (q.index) { const i = this.upload(q.index, g.ELEMENT_ARRAY_BUFFER); void i; }
    if (!v || v.ver !== q.ver) { if (!v) m.set(p, (v = { o: g.createVertexArray() })); v.ver = q.ver; g.bindVertexArray(v.o); for (const [na, loc] of p.at) { const a = q.attributes[na]; if (!a) { g.disableVertexAttribArray(loc); g.vertexAttrib4f(loc, 0, 0, 0, 1); continue; } g.bindBuffer(g.ARRAY_BUFFER, this.buffers.get(a).b); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, a.itemSize, a.array instanceof Uint8Array ? g.UNSIGNED_BYTE : g.FLOAT, a.normalized, 0, 0); g.vertexAttribDivisor(loc, a.isInstancedBufferAttribute ? a.meshPerAttribute : 0); } if (q.index) g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.buffers.get(q.index).b); }
    else g.bindVertexArray(v.o);
    return inst;
  }

  // ---- 描く ----
  setRenderTarget(r, layer = 0) { this.target = r ?? null; this.layer = layer; this.bound = undefined; }
  getRenderTarget() { return this.target; }
  bind() {
    const r = this.target, g = this.g; if (this.bound === r && r !== undefined) return; this.bound = r;
    if (!r) { g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, g.drawingBufferWidth, g.drawingBufferHeight); return; }
    const o = this.targetOf(r); this.bound = r; g.bindFramebuffer(g.FRAMEBUFFER, o.ms ?? o.fb); if (r.depth) g.framebufferTextureLayer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, o.tex, 0, this.layer); g.viewport(0, 0, r.pw, r.ph);
  }
  clear() { const g = this.g; this.bind(); g.depthMask(true); g.colorMask(true, true, true, true); g.clear(g.COLOR_BUFFER_BIT | (this.target?.depthBuffer ? g.DEPTH_BUFFER_BIT : 0)); this.st = null; }
  blend(m) {
    const g = this.g, b = m.blending === C.NormalBlending && !m.transparent ? C.NoBlending : m.blending, E = (x) => (x === C.MaxEquation ? g.MAX : g.FUNC_ADD), F = (x) => (x === C.OneFactor ? g.ONE : x === C.ZeroFactor ? g.ZERO : x === C.SrcAlphaFactor ? g.SRC_ALPHA : g.ONE_MINUS_SRC_ALPHA);
    if (b === C.NoBlending) g.disable(g.BLEND); else { g.enable(g.BLEND); if (b === C.CustomBlending) { g.blendEquationSeparate(E(m.blendEquation), E(m.blendEquationAlpha ?? m.blendEquation)); g.blendFuncSeparate(F(m.blendSrc), F(m.blendDst), F(m.blendSrcAlpha ?? m.blendSrc), F(m.blendDstAlpha ?? m.blendDst)); } else { g.blendEquation(g.FUNC_ADD); g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE_MINUS_SRC_ALPHA); } }
    if (m.depthTest && this.target?.depthBuffer) { g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); } else g.disable(g.DEPTH_TEST); g.depthMask(!!m.depthWrite);
  }
  render(scene, cam) {
    const g = this.g, l = []; for (const c of scene.children) if (c.isMesh && c.visible) l.push(c); if (!l.length) { this.after(); return; }
    l.sort((a, b) => (a.material.transparent ? 1 : 0) - (b.material.transparent ? 1 : 0) || a.renderOrder - b.renderOrder || a.id - b.id);
    const S = scene.local(new Float32Array(16)), L = new Float32Array(16), M = new Float32Array(16), r = this.target;
    for (const m of l) {
      const q = m.geometry, mat = m.material; if (q.isInstancedBufferGeometry && !(q.instanceCount > 0)) continue; if (q.drawRange.count <= 0) continue;
      m.onBeforeRender(this, scene, cam, q, mat); if (this.target !== r) this.setRenderTarget(r);
      const p = this.use(this.program(mat)); if (this.cur !== p) { g.useProgram(p.q); this.cur = p; }
      const inst = this.geometry(q, p); m.local(L); for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) M[c * 4 + i] = S[i] * L[c * 4] + S[4 + i] * L[c * 4 + 1] + S[8 + i] * L[c * 4 + 2] + S[12 + i] * L[c * 4 + 3];
      this.bind(); const pw = r ? r.pw : g.drawingBufferWidth, w = r ? r.width : NOW.W, kx = w / pw, ky = r ? r.height / r.ph : NOW.H / g.drawingBufferHeight;
      for (const u of p.un) { const na = u.na; let v; if (na === 'modelMatrix' || na === 'modelViewMatrix') v = M; else if (na === 'projectionMatrix') v = cam.projection; else if (na === 'viewMatrix') v = IDEN; else if (na === 'RES_') v = [NOW.W, NOW.H]; else if (na === 'PXK_') v = [kx, ky]; else if (na === 'LODK_') v = NOW.k < 1 ? Math.log2(NOW.k) : 0; else { const x = mat.uniforms[na] ?? this.common[na]; v = x?.value; } this.setUniform(u, v); }
      this.blend(mat); if (mat.side === C.DoubleSide) g.disable(g.CULL_FACE); else { g.enable(g.CULL_FACE); g.cullFace(mat.side === C.FrontSide ? g.BACK : g.FRONT); g.frontFace(M[0] * M[5] - M[1] * M[4] < 0 ? g.CW : g.CCW); }
      const idx = q.index, all = idx ? idx.count : q.attributes.position.count, st = q.drawRange.start, n = Math.min(all - st, q.drawRange.count); if (n <= 0) continue; this.calls++;
      if (inst) { let k = q.instanceCount; if (!Number.isFinite(k)) k = Math.min(...Object.values(q.attributes).filter((a) => a.isInstancedBufferAttribute).map((a) => a.count)); idx ? g.drawElementsInstanced(g.TRIANGLES, n, idx.array instanceof Uint32Array ? g.UNSIGNED_INT : g.UNSIGNED_SHORT, st * idx.array.BYTES_PER_ELEMENT, k) : g.drawArraysInstanced(g.TRIANGLES, st, n, k); }
      else idx ? g.drawElements(g.TRIANGLES, n, idx.array instanceof Uint32Array ? g.UNSIGNED_INT : g.UNSIGNED_SHORT, st * idx.array.BYTES_PER_ELEMENT) : g.drawArrays(g.TRIANGLES, st, n);
    }
    g.bindVertexArray(null); this.after();
  }
  /** 1つの場面を描き終えた時。なめらかにする下書きを写し、小さい絵の段を作る */
  after() {
    const r = this.target, g = this.g; if (!r) return; const o = this.targetOf(r);
    if (o.ms) { g.bindFramebuffer(g.READ_FRAMEBUFFER, o.ms); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, o.fb); g.blitFramebuffer(0, 0, r.pw, r.ph, 0, 0, r.pw, r.ph, g.COLOR_BUFFER_BIT, g.NEAREST); this.bound = undefined; }
    if (r.texture.generateMipmaps && r.texture.minFilter === C.LinearMipmapLinearFilter) { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, o.tex); g.generateMipmap(g.TEXTURE_2D); }
  }
  /** 取っておく絵(nokosu)の重さ */
  omosa(t) { return this.textures.get(t)?.bytes ?? 0; }
  suteru(t) { const e = this.textures.get(t); if (e) { this.g.deleteTexture(e.tex); this.textures.delete(t); } }
  /** 技が作った物を片付ける。シェーダーは残す */
  sweep(live) {
    const g = this.g; g.bindVertexArray(null); for (const r of live) this.freeTarget(r); for (const [t, e] of this.textures) if (!t.nokosu) { g.deleteTexture(e.tex); this.textures.delete(t); } for (const b of this.buffers.values()) g.deleteBuffer(b.b); this.buffers.clear(); for (const m of this.vaos.values()) for (const v of m.values()) g.deleteVertexArray(v.o); this.vaos.clear(); this.bound = undefined; this.target = null;
  }
}
const IDEN = EYE();
/** 画面の大きさ(技から見た px)と、描く細かさ */
export const gamen = NOW;
export const THREE = { ...C, Vector2, Vector3, Vector4, Scene, Mesh, Camera, OrthographicCamera, BufferAttribute, Float32BufferAttribute, InstancedBufferAttribute, BufferGeometry, InstancedBufferGeometry, PlaneGeometry, Texture, CanvasTexture, DataTexture, Data3DTexture, WebGLRenderTarget, WebGL3DRenderTarget, ShaderMaterial, MeshBasicMaterial, DataUtils: { toHalfFloat }, ColorManagement: {} };
