// The picture is made in steps: the map is drawn in full light range; dust, steam, clouds and shafts of sunlight are marched
// through in a small picture; bright things glow and stretch sideways like in a wide cinema lens; and one last step puts all
// of it together with film colours. On the lightest setting the map is drawn straight to the screen and nothing else runs.
import * as THREE from '../three.js';
import { cloudTexture } from './noise.js';

export const MAX_AIR = 7;
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const LIN = 'uniform float uNear, uFar; float lin(float z){ return uNear * uFar / (uFar - z * (uFar - uNear)); }';
const DITHER = 'fract(52.9829189 * fract(dot(gl_FragCoord.xy + uFrame, vec2(0.06711056, 0.00583715))))';

// kind 0: a cloud; 1: steam that rises and widens; 2: the dust of a tornado
const AIR_FRAG = /* glsl */ `
precision highp sampler3D;
uniform sampler2D tDepth, tShadow; uniform sampler3D tCloud; uniform mat4 uInvP, uCamW, uShadowM; uniform vec3 uCam, uSun, uSunC, uSky, uHaze; uniform float uTime, uStorm, uFrame, uShafts, uSkyOn, uHazeH, uHazeD, uFlash; uniform int uCount;
uniform vec4 uA[${MAX_AIR}]; // centre of the foot, kind
uniform vec4 uB[${MAX_AIR}]; // half width, height, how thick, turn
uniform vec3 uC0[${MAX_AIR}], uC1[${MAX_AIR}]; uniform vec4 uD[${MAX_AIR}]; // colours; lean x, lean z, face clear (1 = keep the front open), seed
varying vec2 vUv; ${LIN}
const vec4 UNP = vec4(1.0, 1.0 / 256.0, 1.0 / 65536.0, 1.0 / 16777216.0) * (255.0 / 256.0);
float sunAt(vec3 p){ vec4 s = uShadowM * vec4(p, 1.0); if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0) return 1.0; return step(s.z - 0.002, dot(textureLod(tShadow, s.xy, 0.0), UNP)); }
float funnelAt(float h){ return 0.15 + 0.5 * h * h * (3.0 - 2.0 * h) + 0.3 * h; }
float dens(vec3 p, int i, out float shade){
  vec4 A = uA[i], B = uB[i], D = uD[i]; vec3 q = vec3(p.xz - A.xz, p.y - A.y).xzy / vec3(B.x, B.y, B.x); float h = q.y; shade = 1.0; // q.xz in half widths, q.y 0 foot .. 1 top
  if (h < 0.0 || h > 1.0) return 0.0;
  if (A.w > 1.5){
    q.xz -= D.xy * h * h + vec2(sin(h * 5.0 - uTime * 2.3 + D.w), cos(h * 4.1 - uTime * 2.0 + D.w)) * 0.07 * (1.0 - h);
    float r = length(q.xz), f = funnelAt(h) * 0.72; if (r > 1.0) return 0.0;
    float turn = B.w * 1.6 / (0.35 + r) + h * 5.0, c = cos(turn), s = sin(turn); vec2 k = mat2(c, -s, s, c) * q.xz;
    float n = texture(tCloud, vec3(k.x * 0.95, h * 0.9 - uTime * 0.16, k.y * 0.95) + D.w).r, n2 = texture(tCloud, vec3(k.x * 2.6, h * 2.3 - uTime * 0.4, k.y * 2.6) + 0.3).r; n = n * 0.62 + n2 * 0.38;
    float wall = smoothstep(f + 0.24, f + 0.02, r) * smoothstep(f * 0.25, f * 0.95, r) * smoothstep(1.0, 0.55, h) * 0.95; // the turning wall of the funnel
    float foot = smoothstep(0.17, 0.0, h) * smoothstep(0.3, 0.62, r) * smoothstep(1.0, 0.78, r) * 1.05; // dust thrown out along the ground, in a ring so the food inside stays visible
    float open = 1.0 - D.z * smoothstep(0.16, 0.5, h) * smoothstep(-0.25, 0.35, dot(normalize(q.xz + 1e-4), normalize((uCam - A.xyz).xz))); // never over the face
    shade = 0.5 + 0.5 * n; return clamp((n - 0.47) * 4.6, 0.0, 1.0) * max(wall * open, foot * 0.85);
  }
  if (A.w > 0.5){
    float w = 0.2 + 0.72 * h; vec2 b = vec2(sin(h * 4.0 + uTime * 0.6 + D.w * 9.0), cos(h * 3.3 + uTime * 0.45)) * 0.16 * h + D.xy * h * h; float e = (1.0 - smoothstep(0.1, 1.0, length(q.xz - b) / w)) * (1.0 - smoothstep(0.4, 1.0, h)) * smoothstep(0.0, 0.06, h);
    float n = texture(tCloud, vec3(q.x * 0.5, h * 0.8 - uTime * B.w, q.z * 0.5) + D.w).r; shade = 0.4 + 0.6 * h; return clamp((n - (1.0 - e) * 0.72) * 2.6, 0.0, 1.0) * e;
  }
  vec3 e3 = vec3(q.x, h * 2.0 - 1.0, q.z); float e = 1.0 - dot(e3, e3); if (e <= 0.0) return 0.0; e *= smoothstep(0.0, 0.3, h);
  float n = texture(tCloud, p * (0.55 / B.x) + vec3(uTime * 0.006, 0.0, D.w)).r * 0.72 + texture(tCloud, p * (1.9 / B.x) + D.w).r * 0.28; shade = h; return clamp((n - (1.0 - e) * 0.68) * 3.2, 0.0, 1.0);
}
float sky(vec3 p){ float n = texture(tCloud, p * 0.00062 + vec3(uTime * 0.0011, 0.0, 0.0)).r * 0.7 + texture(tCloud, p * 0.0023 + vec3(0.0, 0.0, uTime * 0.002)).r * 0.3; float h = (p.y - 260.0) / 260.0; return clamp((n - mix(0.565, 0.3, uStorm) - 0.2 * abs(h * 2.0 - 0.75)) * 3.4, 0.0, 1.0); }
void main(){
  float z = texture2D(tDepth, vUv).r; vec4 v = uInvP * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 dv = normalize(v.xyz / v.w), rd = mat3(uCamW) * dv;
  float far = z >= 0.999999 ? 1e6 : lin(z) / max(-dv.z, 0.05), dither = ${DITHER}, mu = dot(rd, uSun), phase = 0.5 + 1.9 * pow(max(mu * 0.5 + 0.5, 0.0), 9.0);
  vec3 sum = vec3(0.0); float T = 1.0;
  for (int i = 0; i < ${MAX_AIR}; i++){
    if (i >= uCount || T < 0.03) break;
    vec4 A = uA[i], B = uB[i]; vec3 o = (uCam - A.xyz) / vec3(B.x, B.y, B.x), d = rd / vec3(B.x, B.y, B.x); o.y -= 0.5; // a cylinder of radius 1 and height 1
    float a = dot(d.xz, d.xz), b = dot(o.xz, d.xz), c = dot(o.xz, o.xz) - 1.0, s = b * b - a * c; if (s <= 0.0) continue; s = sqrt(s);
    float y0 = (-0.5 - o.y) / d.y, y1 = (0.5 - o.y) / d.y, t0 = max(max((-b - s) / a, min(y0, y1)), 0.0), t1 = min(min((-b + s) / a, max(y0, y1)), far); if (t1 <= t0) continue;
    float st = (t1 - t0) / float(STEPS), t = t0 + st * dither, k = B.z * st / B.x; float sh, s2;
    for (int j = 0; j < STEPS; j++){
      vec3 p = uCam + rd * t; float de = dens(p, i, sh);
      if (de > 0.004){
        float block = dens(p + uSun * B.x * 0.22, i, s2) * 0.8 + de * 0.5; float sunny = exp(-block * 2.4);
        #ifdef SHAFTS
          sunny *= 0.25 + 0.75 * sunAt(p);
        #endif
        vec3 col = mix(uC0[i], uC1[i], sh), light = uSky * (0.5 + 0.35 * sh) + uSunC * sunny * phase * 0.62 + vec3(0.7, 0.8, 1.3) * uFlash;
        float aa = 1.0 - exp(-de * k); sum += T * aa * col * light; T *= 1.0 - aa; if (T < 0.03) break;
      }
      t += st;
    }
  }
  #ifdef SHAFTS
  if (uShafts > 0.0 && rd.y < 0.12){ // sunlight caught by the haze between the buildings
    float t0 = uCam.y > uHazeH ? (uHazeH - uCam.y) / min(rd.y, -0.02) : 0.0, t1 = min(far, t0 + 260.0);
    if (t1 > t0){ float st = (t1 - t0) / 9.0, t = t0 + st * dither, g = 0.0; for (int j = 0; j < 9; j++){ vec3 p = uCam + rd * t; g += sunAt(p) * exp(-max(p.y, 0.0) / (uHazeH * 0.42)) * (0.6 + 0.8 * textureLod(tCloud, p * 0.021 + vec3(uTime * 0.01, 0.0, 0.0), 0.0).r); t += st; }
      float q = g * st * uHazeD; sum += T * uHaze * uShafts * (1.0 - exp(-q)) * (0.5 + phase * 0.4); } }
  #endif
  if (uSkyOn > 0.5 && z >= 0.999999 && rd.y > 0.015 && T > 0.03){ // the clouds of the open sky
    float t0 = 260.0 / rd.y, t1 = min(520.0 / rd.y, 5200.0); if (t1 > t0){ float st = (t1 - t0) / 12.0, t = t0 + st * dither; vec3 cs = vec3(0.0); float ct = 1.0;
      for (int j = 0; j < 12; j++){ vec3 p = rd * t; float de = sky(p); if (de > 0.01){ float lit = exp(-sky(p + uSun * 62.0) * 2.6 - de * 0.5), aa = 1.0 - exp(-de * st * 0.03); cs += ct * aa * (uSky * mix(0.8, 0.4, uStorm) + uSunC * lit * (0.55 + phase) * 0.9 * (1.0 - 0.8 * uStorm)); ct *= 1.0 - aa; if (ct < 0.04) break; } t += st; }
      float fade = smoothstep(0.015, 0.11, rd.y); sum += T * cs * fade; T *= mix(1.0, ct, fade); } }
  gl_FragColor = vec4(sum, T);
}`;

// Light rays: the bright sky round the sun is smeared outward; anything solid in front of it leaves a dark shaft.
const RAY_FRAG = /* glsl */ `
uniform sampler2D tColor, tDepth, tAir; uniform vec2 uSunUv; uniform float uAspect, uFrame; varying vec2 vUv;
void main(){ vec2 st = (uSunUv - vUv) / 18.0 * 0.92, p = vUv + st * ${DITHER}; vec3 sum = vec3(0.0); float w = 1.0;
  for (int i = 0; i < 18; i++){ vec2 q = clamp(p, 0.002, 0.998), d = (q - uSunUv) * vec2(uAspect, 1.0); float open = step(0.999999, texture2D(tDepth, q).r) * texture2D(tAir, q).a; sum += min(texture2D(tColor, q).rgb, vec3(5.0)) * open * (0.1 + 2.0 * exp(-dot(d, d) * 22.0)) * w; w *= 0.955; p += st; }
  gl_FragColor = vec4(sum / 18.0, 1.0); }`;
const HALF_FRAG = 'uniform sampler2D tColor, tAir; uniform vec2 uPx; varying vec2 vUv; void main(){ vec3 c = texture2D(tColor, vUv + uPx * vec2(-1.0, -1.0)).rgb + texture2D(tColor, vUv + uPx * vec2(1.0, -1.0)).rgb + texture2D(tColor, vUv + uPx * vec2(-1.0, 1.0)).rgb + texture2D(tColor, vUv + uPx).rgb; vec4 a = texture2D(tAir, vUv); gl_FragColor = vec4(min(c * 0.25, vec3(12.0)) * a.a + a.rgb, 1.0); }';
const DOWN_FRAG = 'uniform sampler2D tColor; uniform vec2 uPx; uniform float uCut; varying vec2 vUv; void main(){ vec3 c = texture2D(tColor, vUv).rgb * 4.0; for (int i = 0; i < 4; i++) c += texture2D(tColor, vUv + uPx * (vec2(float(i - i / 2 * 2), float(i / 2)) * 2.0 - 1.0) * 1.5).rgb; c /= 8.0; if (uCut > 0.0){ float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uCut, uCut * 2.2, l); } gl_FragColor = vec4(c, 1.0); }';
const UP_FRAG = 'uniform sampler2D tColor, tMore; uniform vec2 uPx; varying vec2 vUv; void main(){ vec3 c = texture2D(tMore, vUv).rgb * 2.0; for (int i = 0; i < 4; i++) c += texture2D(tMore, vUv + uPx * (vec2(float(i - i / 2 * 2), float(i / 2)) * 2.0 - 1.0)).rgb; gl_FragColor = vec4(texture2D(tColor, vUv).rgb + c / 6.0, 1.0); }';
const STREAK_FRAG = 'uniform sampler2D tColor; uniform vec2 uPx; varying vec2 vUv; void main(){ vec3 s = texture2D(tColor, vUv).rgb * 0.16; float w = 0.16; for (int i = 1; i <= 7; i++){ float k = exp(-float(i) * 0.33) * 0.15; vec2 o = uPx * float(i); s += (texture2D(tColor, vUv + o).rgb + texture2D(tColor, vUv - o).rgb) * k; w += 2.0 * k; } gl_FragColor = vec4(min(s / w, vec3(8.0)), 1.0); }';
const LAST_FRAG = /* glsl */ `
uniform sampler2D tColor, tDepth, tAir, tRays, tSoft, tGlow, tStreak; uniform vec2 uLow, uSunUv; uniform vec3 uSunTint; uniform float uRay, uAspect, uFringe, uExposure, uMini, uFocus, uFrame, uStorm; varying vec2 vUv; ${LIN}
float oval(vec2 p, vec2 c, float r){ vec2 d = (p - c) * vec2(uAspect * 1.9, 1.0) / r; float l = length(d); return smoothstep(1.0, 0.55, l) * (0.35 + 0.65 * smoothstep(0.45, 0.95, l)); }
vec3 film(vec3 c){ c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * (c / 0.6); c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0); }
void main(){
  vec2 d = vUv - 0.5; float e = dot(d, d); vec2 o = d * e * uFringe; float z = lin(texture2D(tDepth, vUv).r);
  vec3 c = texture2D(tColor, vUv).rgb; if (uFringe > 0.0){ c.r = texture2D(tColor, vUv - o).r; c.b = texture2D(tColor, vUv + o).b; }
  vec4 s = vec4(0.0); float w = 0.0; // the small picture is blown up with the depth as a guide, so dust keeps crisp edges behind things
  for (int i = 0; i < 5; i++){ vec2 u = vUv + (i == 4 ? vec2(0.0) : vec2(float(i - i / 2 * 2), float(i / 2)) * 2.0 - 1.0) * (z > 1350.0 ? 2.6 : 1.1) / uLow; float l = lin(texture2D(tDepth, u).r), k = 1.0 / (0.03 + abs(l - z) / min(z, l)); s += texture2D(tAir, u) * k; w += k; }
  s /= w; c = c * s.a + s.rgb;
  float blur = uMini * smoothstep(0.12, 0.62, abs(z - uFocus) / uFocus) + uMini * smoothstep(0.3, 0.55, abs(d.y)) * 0.35; // a little out of focus away from the tornado, like a photo of a toy town
  if (blur > 0.01){ vec2 p = 1.3 / uLow; vec3 b = texture2D(tSoft, vUv + p * vec2(0.6, 0.25)).rgb + texture2D(tSoft, vUv + p * vec2(-0.25, 0.6)).rgb + texture2D(tSoft, vUv + p * vec2(-0.6, -0.25)).rgb + texture2D(tSoft, vUv + p * vec2(0.25, -0.6)).rgb; c = mix(c, b * 0.25, min(blur, 0.9)); }
  c += texture2D(tGlow, vUv).rgb * 0.085; vec3 k = texture2D(tStreak, vUv).rgb; c += mix(k, vec3(dot(k, vec3(0.3, 0.5, 0.2))), 0.5) * vec3(0.5, 0.78, 1.3) * 0.16;
  if (uRay > 0.0){ vec3 r = texture2D(tRays, vUv).rgb * uRay * uSunTint; c += r / (1.0 + 2.6 * max(r.r, max(r.g, r.b))); vec3 at = texture2D(tRays, clamp(uSunUv, 0.01, 0.99)).rgb; float on = uRay * smoothstep(0.1, 0.6, max(at.r, max(at.g, at.b))); vec2 ax = vec2(0.5) - uSunUv;
    c += on * (oval(vUv, uSunUv + ax * 1.35, 0.075) * vec3(0.05, 0.11, 0.2) + oval(vUv, uSunUv + ax * 1.7, 0.13) * vec3(0.1, 0.06, 0.03) + oval(vUv, uSunUv + ax * 0.6, 0.035) * vec3(0.08, 0.14, 0.1)); c += on * vec3(0.5, 0.75, 1.2) * exp(-abs(vUv.y - uSunUv.y) * 190.0) * exp(-abs(vUv.x - uSunUv.x) * 2.4) * 0.5; }
  c = film(c * uExposure * (1.0 - e * 0.42)); float l = dot(c, vec3(0.25, 0.6, 0.15));
  c = mix(vec3(l), c, 1.32 - 0.34 * uStorm); c = mix(c, c * c * (3.0 - 2.0 * c), 0.5); c += (vec3(0.004, 0.012, 0.026) * (1.0 - l) * (1.0 - l) - vec3(0.0, 0.004, 0.024) * l); // cool shadows, warm lights
  c = clamp(c, 0.0, 1.0); gl_FragColor = vec4(mix(pow(c, vec3(0.41666)) * 1.055 - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))) + (${DITHER} - 0.5) / 255.0, 1.0);
}`;

const U = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v && v.isU ? v.u : { value: v }])), share = (u) => ({ isU: true, u });
const shader = (frag, uniforms, defines = {}) => new THREE.ShaderMaterial({ uniforms: U(uniforms), defines, vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped: false });
const target = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
const arr = (T, n) => Array.from({ length: n }, () => new T());

export class View {
  constructor(renderer, surf, skyC) {
    this.r = renderer; this.on = true; this.list = []; this.sun = surf.uSun.value; this.exposure = 1; this.mini = 0; this.shafts = 1;
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.tri = new THREE.Mesh(new THREE.BufferGeometry(), null); this.tri.frustumCulled = false; this.scene.add(this.tri);
    this.tri.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3)); this.tri.geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2));
    const near = share({ value: 1 }), far = share({ value: 1000 }), depth = share({ value: null }), frame = share({ value: 0 }), sunUv = share({ value: new THREE.Vector2() }), N = MAX_AIR;
    this.near = near.u; this.far = far.u; this.depth = depth.u; this.frame = frame.u; this.sunUv = sunUv.u.value;
    this.rt = {}; for (const k of ['air', 'rays', 'soft', 'g1', 'g2', 'g3', 'u1', 'u2', 's1', 's2']) this.rt[k] = target();
    const common = { tDepth: depth, uNear: near, uFar: far, uFrame: frame, uTime: share(surf.uTime), uStorm: share(surf.uStorm) };
    this.air = shader(AIR_FRAG, { ...common, tShadow: null, tCloud: cloudTexture(), uInvP: new THREE.Matrix4(), uCamW: new THREE.Matrix4(), uShadowM: new THREE.Matrix4(), uCam: new THREE.Vector3(), uSun: share(surf.uSun), uSunC: share(surf.uSunC), uSky: skyC, uHaze: new THREE.Color(), uShafts: 1, uSkyOn: 0, uHazeH: 34, uHazeD: 0.004, uFlash: 0, uCount: 0, uA: arr(THREE.Vector4, N), uB: arr(THREE.Vector4, N), uD: arr(THREE.Vector4, N), uC0: arr(THREE.Color, N), uC1: arr(THREE.Color, N) }, { STEPS: 12, SHAFTS: 1 });
    this.rays = shader(RAY_FRAG, { ...common, tColor: null, tAir: this.rt.air.texture, uSunUv: sunUv, uAspect: 1 });
    this.half = shader(HALF_FRAG, { tColor: null, tAir: this.rt.air.texture, uPx: new THREE.Vector2() });
    this.down = shader(DOWN_FRAG, { tColor: null, uPx: new THREE.Vector2(), uCut: 0 }); this.up = shader(UP_FRAG, { tColor: null, tMore: null, uPx: new THREE.Vector2() }); this.streak = shader(STREAK_FRAG, { tColor: null, uPx: new THREE.Vector2() });
    this.last = shader(LAST_FRAG, { ...common, tColor: null, tAir: this.rt.air.texture, tRays: this.rt.rays.texture, tSoft: this.rt.soft.texture, tGlow: this.rt.u1.texture, tStreak: this.rt.s2.texture, uLow: new THREE.Vector2(1, 1), uSunUv: sunUv, uSunTint: share(surf.uSunC), uRay: 0, uAspect: 1, uFringe: 0.005, uExposure: 1, uMini: 0, uFocus: 40 });
    this.v = new THREE.Vector3();
  }
  // q: { on, samples, air (how much smaller the air picture is), steps, shafts }
  quality(q) {
    this.q = q; this.on = q.on; this.main?.dispose(); this.main = null; if (!q.on) return;
    this.main = target({ depthBuffer: true, samples: q.samples, depthTexture: new THREE.DepthTexture(4, 4) }); this.main.texture.generateMipmaps = false;
    const d = this.air.defines; d.STEPS = q.steps; if (q.shafts) d.SHAFTS = 1; else delete d.SHAFTS; this.air.needsUpdate = true;
  }
  size(w, h) {
    if (!this.on) return; w = Math.max(8, Math.round(w)); h = Math.max(8, Math.round(h)); this.w = w; this.h = h; const at = (k, d) => this.rt[k].setSize(Math.max(4, Math.round(w / d)), Math.max(4, Math.round(h / d)));
    this.main.setSize(w, h); at('air', this.q.air); at('rays', 5); at('soft', 4); at('g1', 8); at('g2', 16); at('g3', 32); at('u2', 16); at('u1', 8); this.rt.s1.setSize(Math.max(8, w >> 3), Math.max(4, h >> 2)); this.rt.s2.setSize(Math.max(8, w >> 3), Math.max(4, h >> 2));
    this.last.uniforms.uLow.value.set(this.rt.air.width, this.rt.air.height); this.last.uniforms.uAspect.value = this.rays.uniforms.uAspect.value = w / h;
  }
  // everything that hangs in the air this frame, nearest first: { x, y, z, kind, w, h, thick, turn, c0, c1, lx, lz, open, seed }
  fill(list, cam) {
    const c = cam.position, u = this.air.uniforms; for (const a of list) a.d = Math.hypot(a.x - c.x, a.y + a.h * 0.5 - c.y, a.z - c.z); list.sort((a, b) => a.d - b.d); const n = u.uCount.value = Math.min(MAX_AIR, list.length);
    for (let i = 0; i < n; i++) { const a = list[i]; u.uA.value[i].set(a.x, a.y, a.z, a.kind); u.uB.value[i].set(a.w, a.h, a.thick, a.turn || 0); u.uD.value[i].set(a.lx || 0, a.lz || 0, a.open || 0, a.seed || 0); u.uC0.value[i].copy(a.c0); u.uC1.value[i].copy(a.c1); }
  }
  pass(m, rt) { this.tri.material = m; this.r.setRenderTarget(rt); this.r.render(this.scene, this.cam); }
  render(scene, cam, light) {
    const r = this.r; if (!this.on) { r.setRenderTarget(null); r.render(scene, cam); return; }
    r.setRenderTarget(this.main); r.render(scene, cam); const shadows = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; const { rt } = this, tex = this.main.texture;
    this.calls = r.info.render.calls; this.tris = r.info.render.triangles;
    this.depth.value = this.main.depthTexture; this.near.value = cam.near; this.far.value = cam.far; this.frame.value = (this.frame.value + 5.588238) % 64;
    const a = this.air.uniforms; a.uInvP.value.copy(cam.projectionMatrixInverse); a.uCamW.value.copy(cam.matrixWorld); a.uCam.value.copy(cam.position);
    const sh = light.castShadow && light.shadow.map; a.tShadow.value = sh ? light.shadow.map.texture : null; if (sh) a.uShadowM.value.copy(light.shadow.matrix); a.uShafts.value = sh ? this.shafts : 0;
    const look = this.v; cam.getWorldDirection(look); const top = look.y + Math.sin((cam.fov * Math.PI) / 360); a.uSkyOn.value = top > -0.05 ? 1 : 0;
    this.pass(this.air, rt.air);
    const facing = look.dot(this.sun), p = this.v.copy(this.sun).multiplyScalar(1000).add(cam.position).project(cam); this.sunUv.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
    const ray = facing > 0.1 ? Math.min(1, Math.max(0, (1.8 - Math.max(Math.abs(p.x), Math.abs(p.y))) / 0.7)) * Math.min(1, (facing - 0.1) * 3) : 0; this.last.uniforms.uRay.value = ray;
    if (ray > 0) { this.rays.uniforms.tColor.value = tex; this.pass(this.rays, rt.rays); }
    const go = (m, src, out, o = {}) => { m.uniforms.tColor.value = src.isTexture ? src : src.texture; const s = src.isTexture ? this.main : src; m.uniforms.uPx.value.set(1 / s.width, 1 / s.height); if (o.more) { m.uniforms.tMore.value = o.more.texture; m.uniforms.uPx.value.set(1 / o.more.width, 1 / o.more.height); } if (o.cut !== undefined) m.uniforms.uCut.value = o.cut; if (o.px) m.uniforms.uPx.value.set(o.px / s.width, 0); this.pass(m, out); };
    go(this.half, tex, rt.soft); go(this.down, rt.soft, rt.g1, { cut: 1.35 }); go(this.down, rt.g1, rt.g2, { cut: 0 }); go(this.down, rt.g2, rt.g3, { cut: 0 }); go(this.up, rt.g2, rt.u2, { more: rt.g3 }); go(this.up, rt.g1, rt.u1, { more: rt.u2 });
    go(this.streak, rt.g1, rt.s1, { px: 1 }); go(this.streak, rt.s1, rt.s2, { px: 4.6 });
    const l = this.last.uniforms; l.tColor.value = tex; l.uExposure.value = this.exposure; l.uMini.value = this.mini; this.pass(this.last, null); r.shadowMap.autoUpdate = shadows;
  }
}
