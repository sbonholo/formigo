// What fills the air: volumetric clouds and steam, light rays from the sun and the anamorphic lens.
// Clouds and steam are ray-marched through 3D noise in a small picture, stop at whatever solid thing is in the way,
// and are then blended into the full picture with the depth as a guide, so edges stay crisp.
import * as THREE from '../three.js';
import { FullScreenQuad, Pass } from '../../vendor/addons/postprocessing/Pass.js';
import { cloudTexture } from './noise.js';

export const MAX_VOL = 6;
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const LIN = 'uniform float uNear, uFar; float lin(float z){ return uNear * uFar / (uFar - z * (uFar - uNear)); }';

const VOL_FRAG = /* glsl */ `
precision highp sampler3D;
uniform sampler2D tDepth; uniform sampler3D tCloud; uniform mat4 uInvP, uCamW; uniform vec3 uCam, uSun, uSunCol, uAmb; uniform float uTime, uFlash; uniform int uSteps;
uniform mat4 uInv[${MAX_VOL}]; uniform vec4 uCol[${MAX_VOL}]; uniform vec4 uPar[${MAX_VOL}]; uniform int uCount;
varying vec2 vUv; ${LIN}
// uCol = colour and how dense; uPar = noise scale (1 / metres), rise speed, kind (0 cloud, 1 steam column), own light
float dens(vec3 q, vec3 p, vec4 par, float soft){
  float r = dot(q, q);
  if (r >= 1.0) return 0.0;
  vec3 s = p * par.x + vec3(uTime * 0.006, 0.0, uTime * 0.004);
  float edge;
  if (par.z > 0.5) { // steam: a column that widens as it rises and breaks up at the top
    float h = q.y * 0.5 + 0.5, w = 0.16 + 0.75 * h * h + 0.1 * h;
    vec2 bend = vec2(sin(h * 5.0 + uTime * 0.7), cos(h * 4.0 + uTime * 0.5)) * 0.14 * h;
    edge = (1.0 - smoothstep(0.15, 1.0, length(q.xz - bend) / w)) * (1.0 - smoothstep(0.45, 1.0, h)) * smoothstep(0.0, 0.05, h);
    s = vec3(q.x, q.y * 0.55 - uTime * par.y, q.z) * 0.62 + par.x;
  } else edge = (1.0 - r) * smoothstep(-0.8, -0.3, q.y);
  float n = texture(tCloud, s).r;
  if (soft < 0.5) n = n * 0.7 + texture(tCloud, s * 3.3 + 0.31).r * 0.3;
  return clamp((n - (1.0 - edge * 0.9) * 0.72) * 3.0, 0.0, 1.0) * smoothstep(0.0, 0.1, edge); // the thinner the cloud, the more the noise eats into it
}
void main(){
  float z = texture2D(tDepth, vUv).r;
  vec4 v = uInvP * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
  vec3 dv = normalize(v.xyz / v.w);
  float tMax = z >= 0.99999 ? 1e6 : lin(z) / max(-dv.z, 0.05);
  vec3 rd = mat3(uCamW) * dv;
  float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float mu = dot(rd, uSun), phase = 0.55 + 1.7 * pow(max(mu * 0.5 + 0.5, 0.0), 10.0);
  vec3 sum = vec3(0.0); float T = 1.0;
  for (int i = 0; i < ${MAX_VOL}; i++){
    if (i >= uCount || T < 0.03) break;
    vec3 o = (uInv[i] * vec4(uCam, 1.0)).xyz, d = mat3(uInv[i]) * rd; // the cloud as a ball of radius 1
    float a = dot(d, d), b = dot(o, d), c = dot(o, o) - 1.0, disc = b * b - a * c;
    if (disc <= 0.0) continue;
    disc = sqrt(disc);
    float t0 = max((-b - disc) / a, 0.0), t1 = min((-b + disc) / a, tMax);
    if (t1 <= t0) continue;
    vec4 col = uCol[i], par = uPar[i];
    float st = (t1 - t0) / float(uSteps), t = t0 + st * dither, k = col.a * st;
    vec3 sl = mat3(uInv[i]) * uSun;
    for (int j = 0; j < STEPS; j++){
      if (j >= uSteps) break;
      vec3 q = o + d * t, p = uCam + rd * t;
      float de = dens(q, p, par, 0.0);
      if (de > 0.002){
        float sh = 1.0;
        #ifdef SHADE
          float s1 = 0.34 / length(sl);
          sh = exp(-(dens(q + sl * s1, p + uSun * s1, par, 1.0) + de * 0.35) * 3.4);
        #else
          sh = exp(-de * 2.2);
        #endif
        vec3 light = uAmb * (0.6 + 0.4 * q.y) + uSunCol * sh * phase + vec3(0.75, 0.85, 1.3) * uFlash * 3.0 * (0.3 + sh) + par.w;
        float aa = 1.0 - exp(-de * k);
        sum += T * aa * col.rgb * light;
        T *= 1.0 - aa;
        if (T < 0.03) break;
      }
      t += st;
    }
  }
  gl_FragColor = vec4(sum, T);
}`;

// Light rays: the bright sky around the sun is smeared outward; anything solid in front of it leaves a dark shaft.
const RAY_FRAG = /* glsl */ `
uniform sampler2D tColor, tDepth, tVol; uniform vec2 uSunUv; uniform float uAspect, uHasVol; varying vec2 vUv;
void main(){
  vec2 step = (uSunUv - vUv) / float(TAPS) * 0.92, p = vUv; vec3 sum = vec3(0.0); float w = 1.0;
  p += step * 0.7 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int i = 0; i < TAPS; i++){
    vec2 q = clamp(p, 0.002, 0.998);
    float sky = step2(texture2D(tDepth, q).r);
    vec2 sd = (q - uSunUv) * vec2(uAspect, 1.0);
    float glow = exp(-dot(sd, sd) * 26.0);
    vec3 c = min(texture2D(tColor, q).rgb, vec3(6.0)) * sky * (0.12 + glow * 2.2);
    if (uHasVol > 0.5) c *= texture2D(tVol, q).a;
    sum += c * w; w *= 0.955; p += step;
  }
  gl_FragColor = vec4(sum / float(TAPS), 1.0);
}`.replace('void main', 'float step2(float z){ return z >= 0.99999 ? 1.0 : 0.0; }\nvoid main');

const MIX_FRAG = /* glsl */ `
uniform sampler2D tDiffuse, tDepth, tVol, tRays; uniform vec2 uLow; uniform float uHasVol, uRayAmt; uniform vec3 uRayCol; varying vec2 vUv; ${LIN}
void main(){
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  if (uHasVol > 0.5){
    float d = lin(texture2D(tDepth, vUv).r);
    vec4 s = vec4(0.0); float w = 0.0;
    for (int i = 0; i < 5; i++){ // five soft taps cover 4 by 4 small pixels, which hides the grain of the ray march; those behind another object count little
      vec2 u = vUv + (i == 4 ? vec2(0.0) : vec2(float(i - i / 2 * 2) * 2.0 - 1.0, float(i / 2) * 2.0 - 1.0)) * 1.1 / uLow;
      float ld = lin(texture2D(tDepth, u).r), k = 1.0 / (0.02 + abs(ld - d) / min(d, ld));
      s += texture2D(tVol, u) * k; w += k;
    }
    s /= w; c = c * s.a + s.rgb;
  }
  if (uRayAmt > 0.0) { vec3 r = texture2D(tRays, vUv).rgb * uRayCol * uRayAmt; c += r / (1.0 + 3.8 * max(r.r, max(r.g, r.b))); } // held back so the road can always be read
  gl_FragColor = vec4(c, 1.0);
}`;

const mat = (frag, uniforms, defines = {}) => new THREE.ShaderMaterial({ uniforms, defines, vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped: false });
const target = (w, h, type = THREE.HalfFloatType) => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

// Runs right after the scene is drawn. Needs the scene's depth as a texture.
export class AirPass extends Pass {
  constructor({ steps = 12, scale = 3, shade = true, taps = 18 } = {}) {
    super();
    const N = MAX_VOL;
    this.scale = scale; this.on = { vol: true, rays: true };
    this.vols = []; this.sunDir = new THREE.Vector3(0, 1, 0); this.strength = 1;
    const near = { value: 1 }, far = { value: 1000 }, depth = { value: null };
    this.vol = mat(VOL_FRAG, {
      tDepth: depth, tCloud: { value: cloudTexture() }, uInvP: { value: new THREE.Matrix4() }, uCamW: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() },
      uSun: { value: this.sunDir }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uAmb: { value: new THREE.Color(0.2, 0.25, 0.35) }, uTime: { value: 0 }, uFlash: { value: 0 }, uSteps: { value: steps },
      uInv: { value: Array.from({ length: N }, () => new THREE.Matrix4()) }, uCol: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, uPar: { value: Array.from({ length: N }, () => new THREE.Vector4()) },
      uCount: { value: 0 }, uNear: near, uFar: far,
    }, { STEPS: steps, ...(shade ? { SHADE: 1 } : {}) });
    this.volRT = target(4, 4); this.rayRT = target(4, 4);
    this.rays = mat(RAY_FRAG, { tColor: { value: null }, tDepth: depth, tVol: { value: this.volRT.texture }, uSunUv: { value: new THREE.Vector2() }, uAspect: { value: 1 }, uHasVol: { value: 0 } }, { TAPS: taps });
    this.mix = mat(MIX_FRAG, { tDiffuse: { value: null }, tDepth: depth, tVol: { value: this.volRT.texture }, tRays: { value: this.rayRT.texture }, uLow: { value: new THREE.Vector2(1, 1) }, uHasVol: { value: 0 }, uRayAmt: { value: 0 }, uRayCol: { value: new THREE.Color(1, 1, 1) }, uNear: near, uFar: far });
    this.depth = depth; this.near = near; this.far = far; this.quad = new FullScreenQuad(); this._v = new THREE.Vector3(); this.sunUv = new THREE.Vector2(); this.sunOn = 0;
  }
  setSize(w, h) {
    const lw = Math.max(2, Math.round(w / this.scale)), lh = Math.max(2, Math.round(h / this.scale));
    this.volRT.setSize(lw, lh); this.rayRT.setSize(Math.max(2, Math.round(w / 4)), Math.max(2, Math.round(h / 4))); this.mix.uniforms.uLow.value.set(lw, lh);
  }
  // Call once a frame: which clouds and columns are close enough to matter, nearest first.
  prepare(camera, time, flash = 0) {
    const cam = camera.position, u = this.vol.uniforms, look = this._v;
    camera.getWorldDirection(look);
    const list = this.vols;
    for (const v of list) {
      const dx = v.pos.x - cam.x, dy = v.pos.y - cam.y, dz = v.pos.z - cam.z, d = Math.hypot(dx, dy, dz);
      v.key = d - v.reach > v.far || (d > v.reach && dx * look.x + dy * look.y + dz * look.z < -v.reach) ? 1e9 : d - v.reach * 0.5;
      v.fade = Math.min(1, Math.max(0, (v.far - (d - v.reach)) / (v.far * 0.35)));
    }
    list.sort((a, b) => a.key - b.key);
    let n = 0;
    while (n < MAX_VOL && n < list.length && list[n].key < 1e9) { const v = list[n]; u.uInv.value[n].copy(v.inv); u.uCol.value[n].set(v.color[0], v.color[1], v.color[2], v.density * v.fade); u.uPar.value[n].set(v.grain, v.rise, v.steam ? 1 : 0, v.glow || 0); n++; }
    u.uCount.value = n; u.uTime.value = time; u.uFlash.value = flash; 
    u.uCam.value.copy(cam); u.uCamW.value.copy(camera.matrixWorld); u.uInvP.value.copy(camera.projectionMatrixInverse);
    this.near.value = camera.near; this.far.value = camera.far;
    // Where the sun is on the screen, and how much it is in view.
    const s = look.dot(this.sunDir);
    const p = this._v.copy(this.sunDir).multiplyScalar(1000).add(cam).project(camera);
    this.sunUv.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
    const out = Math.max(Math.abs(p.x), Math.abs(p.y));
    this.sunOn = s > 0.15 ? Math.min(1, Math.max(0, (1.9 - out) / 0.7)) * Math.min(1, (s - 0.15) * 3) : 0;
    this.enabled = (this.on.vol && n > 0) || (this.on.rays && this.sunOn > 0);
  }
  draw(renderer, material, rt) { this.quad.material = material; renderer.setRenderTarget(rt); this.quad.render(renderer); }
  render(renderer, writeBuffer, readBuffer) {
    const hasVol = this.on.vol && this.vol.uniforms.uCount.value > 0, hasRays = this.on.rays && this.sunOn > 0;
    this.depth.value = readBuffer.depthTexture;
    if (hasVol) this.draw(renderer, this.vol, this.volRT);
    if (hasRays) {
      const r = this.rays.uniforms; r.tColor.value = readBuffer.texture; r.uSunUv.value.copy(this.sunUv); r.uAspect.value = readBuffer.width / readBuffer.height; r.uHasVol.value = hasVol ? 1 : 0;
      this.draw(renderer, this.rays, this.rayRT);
    }
    const m = this.mix.uniforms; m.tDiffuse.value = readBuffer.texture; m.uHasVol.value = hasVol ? 1 : 0; m.uRayAmt.value = hasRays ? this.sunOn * this.strength : 0;
    this.draw(renderer, this.mix, this.renderToScreen ? null : writeBuffer);
  }
  dispose() { this.volRT.dispose(); this.rayRT.dispose(); for (const m of [this.vol, this.rays, this.mix]) m.dispose(); this.quad.dispose(); }
}

// One cloud or steam column. size = half widths in metres; up = its own "up" (steam rises along it).
const _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _s = new THREE.Vector3();
export function volume({ pos, size, up, color = [1, 1, 1], density = 0.02, grain = 0.004, rise = 0, steam = false, far = 2500, glow = 0 }) {
  const m = new THREE.Matrix4().compose(pos, up ? _q.setFromUnitVectors(_up, up) : _q.identity(), _s.set(size[0], size[1], size[2]));
  return { pos: pos.clone(), inv: m.invert(), reach: Math.max(size[0], size[1], size[2]), color, density, grain, rise, steam, far, glow, key: 0, fade: 1 };
}

// Anamorphic lens: bright lights stretch into thin level streaks, the sun leaves a line of oval ghosts,
// and colours part a little toward the edges, like the wide lenses used for cinema.
const STREAK_FRAG = /* glsl */ `
uniform sampler2D tDiffuse; uniform vec2 uStep; varying vec2 vUv;
void main(){ vec3 s = texture2D(tDiffuse, vUv).rgb * 0.16; float w = 0.16;
  for (int i = 1; i <= 7; i++){ float k = exp(-float(i) * 0.33) * 0.15; vec2 o = uStep * float(i); s += (texture2D(tDiffuse, vUv + o).rgb + texture2D(tDiffuse, vUv - o).rgb) * k; w += 2.0 * k; }
  gl_FragColor = vec4(min(s / w, vec3(8.0)), 1.0); }`;
const FLARE_FRAG = /* glsl */ `
uniform sampler2D tDiffuse; uniform vec3 uTint; uniform float uAmt, uSunAmt, uAspect; uniform vec2 uSunUv; uniform vec3 uSunTint; varying vec2 vUv; varying float vSun;
float oval(vec2 p, vec2 c, float r){ vec2 d = (p - c) * vec2(uAspect * 1.9, 1.0) / r; float l = length(d); return smoothstep(1.0, 0.55, l) * (0.35 + 0.65 * smoothstep(0.45, 0.95, l)); }
void main(){
  vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.3, 0.5, 0.2));
  c = mix(c, vec3(l), 0.55) * uTint * uAmt;
  float sunNow = uSunAmt * vSun;
  if (sunNow > 0.0){
    vec2 ax = vec2(0.5) - uSunUv;
    c += sunNow * (oval(vUv, uSunUv + ax * 1.35, 0.075) * vec3(0.05, 0.11, 0.2) + oval(vUv, uSunUv + ax * 1.7, 0.13) * vec3(0.1, 0.06, 0.03) + oval(vUv, uSunUv + ax * 0.6, 0.035) * vec3(0.08, 0.14, 0.1) + oval(vUv, uSunUv + ax * 2.25, 0.2) * vec3(0.03, 0.05, 0.11));
    float dy = (vUv.y - uSunUv.y), dx = (vUv.x - uSunUv.x);
    c += sunNow * uSunTint * uTint * exp(-abs(dy) * 210.0) * exp(-abs(dx) * 2.6) * 0.75;
  }
  gl_FragColor = vec4(c, 1.0); }`;
export class LensPass extends Pass {
  constructor(source, amount = 1) { // source() gives the picture of the bright parts (the glow pass has one)
    super(); this.needsSwap = false; this.source = source; this.amount = amount; this.air = null;
    this.a = target(4, 4); this.b = target(4, 4);
    this.blur = mat(STREAK_FRAG, { tDiffuse: { value: null }, uStep: { value: new THREE.Vector2() } });
    this.flare = mat(FLARE_FRAG, { tDiffuse: { value: this.b.texture }, uTint: { value: new THREE.Color(0.42, 0.68, 1.25) }, uAmt: { value: 0.5 }, uSunAmt: { value: 0 }, uAspect: { value: 1 }, uSunUv: { value: new THREE.Vector2() }, uSunTint: { value: new THREE.Color(1, 1, 1) }, tRays: { value: null } });
    // The ghosts go out when something passes in front of the sun: the light-ray picture knows.
    this.flare.vertexShader = 'uniform sampler2D tRays; uniform vec2 uSunUv; varying vec2 vUv; varying float vSun; void main(){ vUv = uv; vec3 s = texture2D(tRays, clamp(uSunUv, 0.01, 0.99)).rgb; vSun = smoothstep(0.12, 0.7, max(s.r, max(s.g, s.b))); gl_Position = vec4(position.xy, 0.0, 1.0); }';
    this.flare.blending = THREE.CustomBlending; this.flare.blendSrc = THREE.OneFactor; this.flare.blendDst = THREE.OneFactor; this.flare.transparent = true;
    this.quad = new FullScreenQuad();
  }
  setSize(w, h) { const lw = Math.max(8, Math.round(w / 6)), lh = Math.max(4, Math.round(h / 4)); this.a.setSize(lw, lh); this.b.setSize(lw, lh); this.flare.uniforms.uAspect.value = w / h; }
  render(renderer, writeBuffer, readBuffer) {
    const px = 1 / this.a.width, auto = renderer.autoClear; renderer.autoClear = false;
    const go = (tex, step, rt) => { this.blur.uniforms.tDiffuse.value = tex; this.blur.uniforms.uStep.value.set(step * px, 0); this.quad.material = this.blur; renderer.setRenderTarget(rt); this.quad.render(renderer); };
    go(this.source(), 1.5, this.a); go(this.a.texture, 7, this.b);
    const f = this.flare.uniforms; f.uAmt.value = 0.42 * this.amount;
    f.uSunAmt.value = this.air && this.air.on.rays && this.air.enabled ? this.air.sunOn * this.amount : 0;
    if (this.air) { f.tRays.value = this.air.rayRT.texture; f.uSunUv.value.copy(this.air.sunUv); }
    this.quad.material = this.flare; renderer.setRenderTarget(readBuffer); this.quad.render(renderer);
    renderer.autoClear = auto;
  }
  dispose() { this.a.dispose(); this.b.dispose(); this.blur.dispose(); this.flare.dispose(); this.quad.dispose(); }
}

// Film tone, screen colours, and the lens's colour fringes at the edges. Written out in full, because three.js only adds
// tone and screen colours by itself when a material draws straight to the screen, and edge smoothing comes after this.
export function finishMaterial(fringe, exposure) {
  return new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, uFringe: { value: fringe }, uExposure: { value: exposure } }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: VERT,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uFringe, uExposure; varying vec2 vUv;
      vec3 film(vec3 c){ // ACES, the same curve three.js uses
        c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * (c * uExposure / 0.6);
        c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
        return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
      }
      void main(){ vec2 d = vUv - 0.5; float e = dot(d, d); vec2 o = d * e * uFringe;
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        if (uFringe > 0.0){ c.r = texture2D(tDiffuse, vUv - o).r; c.b = texture2D(tDiffuse, vUv + o).b; }
        c = film(c * (1.0 - e * 0.34));
        gl_FragColor = vec4(mix(pow(c, vec3(0.41666)) * 1.055 - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))), 1.0);
      }`,
  });
}
