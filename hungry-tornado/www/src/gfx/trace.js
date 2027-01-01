// A small picture of the whole map seen from above: how tall things are and what colour they are, one dot per 78 cm.
// Wet roads, windows and water send a ray through it to find what they mirror (ray tracing that a phone can afford, because
// it needs no second drawing of the map), and every surface uses its blurred copies for soft shade in corners and for
// light that bounces off the house next door. When something is eaten, its patch of the picture is painted again.
import * as THREE from '../three.js';

export const SPAN = 400, RES = 512, TALL = 63.75; // metres covered, dots per side, height that fits in one byte
const CELL = SPAN / RES;
const stamps = new Map();

// One kind of thing from above, worked out once from its triangles.
function stamp(geo) {
  if (stamps.has(geo)) return stamps.get(geo);
  const P = geo.attributes.position, C = geo.attributes.color, M = geo.attributes.aM, I = geo.index, b = geo.boundingBox, c = 0.4;
  const w = Math.ceil((b.max.x - b.min.x) / c) + 1, d = Math.ceil((b.max.z - b.min.z) / c) + 1, top = new Float32Array(w * d), own = [0, 0, 0], tint = [0, 0, 0];
  let sum = 0, tinted = 0;
  for (let i = 0; i < I.count; i += 3) {
    const q = [0, 1, 2].map((k) => I.getX(i + k)), x = q.map((v) => (P.getX(v) - b.min.x) / c), y = q.map((v) => P.getY(v)), z = q.map((v) => (P.getZ(v) - b.min.z) / c);
    const ax = (x[1] - x[0]) * c, ay = y[1] - y[0], az = (z[1] - z[0]) * c, bx = (x[2] - x[0]) * c, by = y[2] - y[0], bz = (z[2] - z[0]) * c;
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, area = Math.hypot(nx, nz) + Math.abs(ny) * 0.25; // walls count most: that is what a mirror on the ground sees
    const paint = M.getY(q[0]) % 2 > 0.5; sum += area; if (paint) tinted += area;
    for (const [k, get] of [[0, 'getX'], [1, 'getY'], [2, 'getZ']]) (paint ? tint : own)[k] += C[get](q[0]) * area;
    const det = (x[1] - x[0]) * (z[2] - z[0]) - (x[2] - x[0]) * (z[1] - z[0]); if (Math.abs(det) < 1e-6) continue;
    for (let j = Math.max(0, Math.floor(Math.min(...z))); j <= Math.min(d - 1, Math.ceil(Math.max(...z))); j++) for (let n = Math.max(0, Math.floor(Math.min(...x))); n <= Math.min(w - 1, Math.ceil(Math.max(...x))); n++) {
      const u = ((n - x[0]) * (z[2] - z[0]) - (x[2] - x[0]) * (j - z[0])) / det, v = ((x[1] - x[0]) * (j - z[0]) - (n - x[0]) * (z[1] - z[0])) / det;
      if (u < -0.02 || v < -0.02 || u + v > 1.02) continue;
      const h = y[0] + u * (y[1] - y[0]) + v * (y[2] - y[0]), o = j * w + n; if (h > top[o]) top[o] = h;
    }
  }
  const s = { w, d, c, x0: b.min.x, z0: b.min.z, top, own: own.map((v) => v / sum), tint: tint.map((v) => v / sum), rad: Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.z, b.max.z)) };
  stamps.set(geo, s); return s;
}

export class TraceMap {
  constructor() {
    this.data = new Uint8Array(RES * RES * 4); this.list = []; this.boxes = []; this.dirty = null; this.wait = 0;
    const t = this.tex = new THREE.DataTexture(this.data, RES, RES, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  }
  // items: the things on the map; boxes: the town around it [x, z, width, height, depth, colour]
  fill(items, types, colours, boxes, ground) {
    this.types = types; this.colours = colours; this.ground = ground; this.boxes = boxes;
    this.list = items.filter((i) => !i.mv && i.tier >= 3 && types[i.type].h > 0.8);
    this.paint(0, 0, RES - 1, RES - 1); this.tex.needsUpdate = true; this.dirty = null;
  }
  gone(x, z, r) { const a = (v) => Math.floor((v / SPAN + 0.5) * RES), d = this.dirty ||= [1e9, 1e9, -1e9, -1e9]; d[0] = Math.min(d[0], a(x - r)); d[1] = Math.min(d[1], a(z - r)); d[2] = Math.max(d[2], a(x + r) + 1); d[3] = Math.max(d[3], a(z + r) + 1); }
  step(dt) { this.wait -= dt; if (!this.dirty || this.wait > 0) return; this.wait = 0.3; const d = this.dirty; this.dirty = null; this.paint(Math.max(0, d[0]), Math.max(0, d[1]), Math.min(RES - 1, d[2]), Math.min(RES - 1, d[3])); this.tex.needsUpdate = true; }
  paint(a0, b0, a1, b1) {
    const D = this.data, pos = (i) => (i + 0.5) * CELL - SPAN / 2, px = (v) => (v + SPAN / 2) / CELL - 0.5;
    for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const o = (j * RES + i) * 4, g = this.ground(pos(i), pos(j)); D[o] = g[0]; D[o + 1] = g[1]; D[o + 2] = g[2]; D[o + 3] = 0; }
    const put = (o, h, c) => { const v = Math.min(255, Math.round(h * 4)); if (v <= D[o + 3]) return; D[o + 3] = v; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; };
    const code = (v) => Math.round(Math.sqrt(Math.min(1, Math.max(0, v))) * 255);
    for (const [x, z, w, h, d, c] of this.boxes) { const i0 = Math.max(a0, Math.ceil(px(x - w / 2))), i1 = Math.min(a1, Math.floor(px(x + w / 2))), j0 = Math.max(b0, Math.ceil(px(z - d / 2))), j1 = Math.min(b1, Math.floor(px(z + d / 2))); if (i0 > i1 || j0 > j1) continue; const q = c.map(code); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) put((j * RES + i) * 4, h, q); }
    for (const it of this.list) {
      if (it.state) continue;
      const s = stamp(it.geo || this.types[it.type].geo), r = s.rad * it.s, i0 = Math.max(a0, Math.ceil(px(it.x - r))), i1 = Math.min(a1, Math.floor(px(it.x + r))), j0 = Math.max(b0, Math.ceil(px(it.z - r))), j1 = Math.min(b1, Math.floor(px(it.z + r)));
      if (i0 > i1 || j0 > j1) continue;
      const t = this.colours, q = [0, 1, 2].map((k) => code(s.own[k] + s.tint[k] * t[it.id * 3 + k])), co = Math.cos(it.ry) / it.s, si = Math.sin(it.ry) / it.s;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = pos(i) - it.x, dz = pos(j) - it.z, lx = Math.round((dx * co - dz * si - s.x0) / s.c), lz = Math.round((dx * si + dz * co - s.z0) / s.c); if (lx < 0 || lz < 0 || lx >= s.w || lz >= s.d) continue; const h = s.top[lz * s.w + lx]; if (h > 0.3) put((j * RES + i) * 4, h * it.s + it.y, q); }
    }
  }
  height(x, z) { const i = Math.round((x / SPAN + 0.5) * RES), j = Math.round((z / SPAN + 0.5) * RES); return i < 0 || j < 0 || i >= RES || j >= RES ? 0 : this.data[(j * RES + i) * 4 + 3] / 4; }
}

// The ray itself. Gives colour and, in the last place, 1 for a hit and 0 for open sky. STEPS is set by the quality level.
export const TRACE = /* glsl */ `
uniform sampler2D uMap; uniform vec4 uTorP[4]; uniform vec3 uTorA[4], uTorB[4]; uniform vec3 uSkyC, uSkyT, uSkyH; uniform sampler2D uN; uniform float uTime, uStorm;
vec2 mapUv(vec2 p){ return p / ${SPAN.toFixed(1)} + .5; }
vec4 mapAt(vec2 p, float lod){ vec4 m = textureLod(uMap, mapUv(p), lod); return vec4(m.rgb * m.rgb, m.a * ${TALL}); }
vec3 skyAt(vec3 d, vec3 sun, vec3 sunC){ // the sky a ray sees when nothing is in its way, with drifting clouds
  float y = max(d.y, .03); vec3 c = mix(uSkyH, mix(uSkyT, uSkyC, .45), smoothstep(0., .8, y)); vec2 q = d.xz / (y + .25); float m = texture2D(uN, q * .09 + uTime * .0016).r * .62 + texture2D(uN, q * .27 + uTime * .002).g * .38;
  float s = max(dot(d, sun), 0.); c = mix(c, uSkyC * .62 + sunC * (.34 + .5 * s * s), smoothstep(.46 - .25 * uStorm, .66, m) * .9 * (1. - .55 * uStorm)); return c + sunC * (pow(s, 24.) * .5 + smoothstep(.9975, .9993, s) * 9.) * (1. - uStorm); }
vec4 trace(vec3 o, vec3 d, vec3 sun, vec3 sunC){
  vec4 best = vec4(0.); float far = 1e6;
  for (int i = 0; i < 4; i++){ // the tornadoes: a round top standing on a stalk
    vec4 T = uTorP[i]; if (T.w <= 0.) continue;
    vec3 k = vec3(.66, .58, .66) * T.w, q = (o - vec3(T.x, T.y + 1.12 * T.w, T.z)) / k, e = d / k; float a = dot(e, e), b = dot(q, e), c = dot(q, q) - 1., s = b * b - a * c;
    if (s > 0.){ float t = (-b - sqrt(s)) / a; if (t > 0. && t < far){ vec3 n = normalize((q + e * t) / k); far = t; best = vec4(mix(uTorB[i], uTorA[i], .5 + .5 * n.y) * (uSkyC * .55 + sunC * .28 * max(dot(n, sun), 0.) + .12), 1.); } }
  }
  float t = .5, last = 0.;
  for (int i = 0; i < STEPS; i++){
    vec3 q = o + d * t; if (q.y > 62. || t > far) break;
    float h = mapAt(q.xz, 0.).a;
    if (q.y < h){
      float lo = last, hi = t; for (int k = 0; k < 3; k++){ float m = (lo + hi) * .5; vec3 p = o + d * m; if (p.y < mapAt(p.xz, 0.).a) hi = m; else lo = m; }
      q = o + d * hi; vec4 m = mapAt(q.xz, 0.);
      vec2 e = vec2(1.1, 0.); vec3 n = normalize(vec3(mapAt(q.xz - e.xy, 0.).a - mapAt(q.xz + e.xy, 0.).a, .6, mapAt(q.xz - e.yx, 0.).a - mapAt(q.xz + e.yx, 0.).a));
      vec3 c = m.rgb * (uSkyC * .5 + sunC * .3 * max(dot(n, sun), 0.));
      if (m.a > 5.){ vec2 w = vec2(abs(n.x) > abs(n.z) ? q.z : q.x, q.y) / vec2(2.3, 3.); vec2 f = fract(w); float on = step(.25, f.x) * step(f.x, .78) * step(.25, f.y) * step(f.y, .8), r = fract(sin(dot(floor(w), vec2(12.9, 78.2))) * 43758.5); c = mix(c, r > .72 ? vec3(1.5, .95, .45) : uSkyC * .25, on); }
      return vec4(c, 1.);
    }
    last = t; t = t * 1.34 + .25;
  }
  return best.a > 0. ? best : vec4(skyAt(d, sun, sunC), 1.);
}`;
