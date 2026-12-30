// Ray-traced reflections on the road. For every point of the polished deck, a ray is bounced off it and tested, in the
// shader, against the things that stand on the track: the glowing side rails, the light arches overhead and the nearest
// ships (hull, wings, engines and flames). Whatever it misses shows the sky. No extra pictures of the scene are needed,
// so it also works where a phone cannot afford them.
import * as THREE from '../three.js';

export const RT_SHIPS = 4;
export const rtUniforms = {
  uShipInv: { value: Array.from({ length: RT_SHIPS }, () => new THREE.Matrix4()) },
  uShipPaint: { value: Array.from({ length: RT_SHIPS }, () => new THREE.Vector3()) },
  uShipFire: { value: Array.from({ length: RT_SHIPS }, () => new THREE.Vector4()) }, // engine colour, flame length
  uShipDim: { value: Array.from({ length: RT_SHIPS }, () => new THREE.Vector2()) }, // engine offset, wing span
  uShipN: { value: 0 }, uArch: { value: new THREE.Vector4(90, 180, 0, 0) }, uRtSun: { value: new THREE.Vector3(0, 1, 0) }, uRtAmt: { value: 1 },
};

const PARS = /* glsl */ `
varying vec3 vWP; varying vec4 vTrk; varying vec4 vR; varying vec3 vN0;
uniform mat4 uShipInv[${RT_SHIPS}]; uniform vec3 uShipPaint[${RT_SHIPS}]; uniform vec4 uShipFire[${RT_SHIPS}]; uniform vec2 uShipDim[${RT_SHIPS}];
uniform int uShipN; uniform vec4 uArch; uniform vec3 uRtSun; uniform float uRtAmt;
float band(float x, float c, float half_, float soft){ return smoothstep(half_ + soft, half_, abs(x - c)); }
// Nearest approach of the ray to a segment along z: used for the soft light of a flame.
float flameGlow(vec3 o, vec3 d, vec3 a, float len, float r){
  float best = 0.0;
  for (int k = 0; k < 3; k++){ vec3 c = a + vec3(0.0, 0.0, len * float(k) * 0.4) - o; float t = max(dot(c, d), 0.0); vec3 e = c - d * t; best += exp(-dot(e, e) / (r * r)) * (1.0 - float(k) * 0.28); }
  return best;
}
vec4 traceShip(int i, vec3 wo, vec3 wd, float rough, inout float best){
  mat4 M = i == 0 ? uShipInv[0] : i == 1 ? uShipInv[1] : i == 2 ? uShipInv[2] : uShipInv[3];
  vec3 paint = i == 0 ? uShipPaint[0] : i == 1 ? uShipPaint[1] : i == 2 ? uShipPaint[2] : uShipPaint[3];
  vec4 fire = i == 0 ? uShipFire[0] : i == 1 ? uShipFire[1] : i == 2 ? uShipFire[2] : uShipFire[3];
  vec2 dim = i == 0 ? uShipDim[0] : i == 1 ? uShipDim[1] : i == 2 ? uShipDim[2] : uShipDim[3];
  vec3 o = (M * vec4(wo, 1.0)).xyz, d = mat3(M) * wd;
  vec3 c0 = vec3(0.0, 0.0, 2.0) - o; float tc = dot(c0, d), miss = dot(c0, c0) - tc * tc;
  if (tc < 0.0 || miss > 60.0) return vec4(0.0);
  vec4 res = vec4(0.0); vec3 sun = mat3(M) * uRtSun;
  // Hull: a long flattened ball.
  vec3 r = vec3(0.92, 0.36, 2.6), oo = o / r, dd = d / r; float a = dot(dd, dd), b = dot(oo, dd), c = dot(oo, oo) - 1.0, h = b * b - a * c;
  if (h > 0.0){
    float t = (-b - sqrt(h)) / a;
    if (t > 0.0 && t < best){ best = t; vec3 n = normalize((oo + dd * t) / r); float edge = smoothstep(0.0, 0.12 + rough, h / (b * b + 1e-4) * 6.0);
      res = vec4(paint * (0.12 + 0.75 * max(dot(n, sun), 0.0) + 0.25 * max(-n.y, 0.0)) + 0.35 * pow(1.0 - abs(dot(n, d)), 3.0), edge); }
  }
  // Wings and engine pods: a thin plate and two rods.
  float tp = (0.0 - o.y) / d.y;
  if (tp > 0.0 && tp < best){ vec3 p = o + d * tp; float ax = abs(p.x), lead = -1.3 + (ax - 0.45) * 1.1;
    float w = smoothstep(dim.y + 0.1 + rough, dim.y, ax) * smoothstep(lead - 0.1, lead + 0.12 + rough, p.z) * smoothstep(1.75 + rough, 1.5, p.z);
    if (w > 0.02){ best = mix(best, tp, w); res = mix(res, vec4(paint * 0.22 + fire.rgb * band(p.z, 1.52, 0.1, 0.2) * 1.4, 1.0), w); } }
  for (int s = 0; s < 2; s++){
    float x = s == 0 ? dim.x : -dim.x;
    vec2 q = vec2(o.x - x, o.y - 0.04), e = d.xy; float A = dot(e, e), B = dot(q, e), H = B * B - A * (dot(q, q) - 0.2);
    if (H > 0.0){ float t = (-B - sqrt(H)) / A, z = o.z + d.z * t; if (t > 0.0 && t < best && z > -0.4 && z < 2.3){ best = t; res = vec4(vec3(0.03, 0.035, 0.05) + paint * 0.12 * band(z, 0.9, 0.25, 0.1) + fire.rgb * 1.6 * smoothstep(2.0, 2.25, z), 1.0); } }
    res.rgb += fire.rgb * flameGlow(o, d, vec3(x, 0.04, 2.3), fire.w, 0.34 + rough * 0.8) * 1.5;
  }
  res.a = max(res.a, clamp(dot(res.rgb, vec3(0.3)), 0.0, 1.0));
  return res;
}
vec4 traceTrack(vec3 rd, float rough){
  vec3 R = normalize(vR.xyz), N = normalize(vN0), T = cross(N, R); // T points forward along the lap
  float rx = dot(rd, R), ry = max(dot(rd, N), 0.004), rz = dot(rd, T), d = vTrk.x, hw = vTrk.y, s = vTrk.z, k = vTrk.w;
  vec4 col = vec4(0.0); float best = 1e5;
  for (int i = 0; i < ${RT_SHIPS}; i++){ if (i >= uShipN) break; vec4 h = traceShip(i, vWP, rd, rough, best); col = mix(col, vec4(h.rgb, 1.0), h.a); }
  // Side rail: a wall 1.1 m tall with a light strip on top. The road bends, so the ray is bent the other way.
  float side = rx > 0.0 ? 1.0 : -1.0, t = (hw - side * d) / max(abs(rx), 1e-4); t = max(t * 0.3, (hw - side * d + side * k * min(t * t, 3600.0) * 0.5 * rz * rz) / max(abs(rx), 1e-4));
  float px = length(vViewPosition) * 0.004, y = t * ry, soft = 0.03 + px + rough * min(t, 40.0) * 0.25;
  if (t < best && y < 1.3 + soft && t < 160.0){
    vec3 glow = side > 0.0 ? vec3(0.2, 0.8, 3.2) : vec3(3.2, 0.24, 0.28);
    float wall = smoothstep(1.15 + soft, 1.1 - soft, y), fade = 1.0 - smoothstep(70.0, 160.0, t);
    vec3 c = vec3(0.016, 0.02, 0.032) + glow * band(y, 1.12, 0.07, soft) * 0.9 + glow * 0.05 * (1.0 - y);
    float a = max(wall, band(y, 1.12, 0.07, soft)) * fade; col = mix(col, vec4(c, 1.0), a * (1.0 - col.a)); best = mix(best, t, a);
  }
  // Light arches: the next one the ray will pass under.
  if (abs(rz) > 0.02 && uArch.y > 0.0){
    float u = (s - uArch.x) / uArch.y, m = rz > 0.0 ? ceil(u + 0.004) : floor(u - 0.004);
    float ta = (m * uArch.y + uArch.x - s) / rz;
    if (ta > 0.0 && ta < best && ta < 260.0 && m >= 0.0 && m < uArch.z){
      float x = d + rx * ta - k * ta * ta * 0.5, h = ry * ta - vR.w * ta * ta * 0.5, sf = 0.06 + px * 2.0 + rough * min(ta, 60.0) * 0.12, w = hw + 0.4;
      float beam = band(h, 9.05, 0.1, sf) * smoothstep(w, w - 1.5, abs(x)), post = band(abs(x), w, 0.12, sf) * smoothstep(9.4, 8.6, h);
      vec3 g = vec3(2.1, 2.4, 2.9) * beam + (x > 0.0 ? vec3(0.2, 0.8, 3.6) : vec3(3.4, 0.2, 0.26)) * post;
      float solid = max(band(h, 9.5, 0.4, sf) * smoothstep(w + 0.4, w, abs(x)), band(abs(x), w + 0.4, 0.37, sf) * smoothstep(9.9, 9.5, h));
      float fade = 1.0 - smoothstep(150.0, 260.0, ta), a = clamp(max(solid * 0.9, max(beam, post)), 0.0, 1.0) * fade;
      col = mix(col, vec4(vec3(0.02, 0.026, 0.04) + g, 1.0), a * (1.0 - col.a));
    }
  }
  return col;
}`;

// Turns the deck's standard (PBR) material into polished, slightly worn metal that reflects by ray tracing.
export function polishedDeck(mat, detail) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, rtUniforms, { tWear: { value: detail } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aTrk; attribute vec4 aSide; varying vec3 vWP; varying vec4 vTrk; varying vec4 vR; varying vec3 vN0;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = position; vTrk = aTrk; vR = aSide; vN0 = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tWear;\n' + PARS)
      .replace('#include <roughnessmap_fragment>', `
        vec2 wuv = vec2(vTrk.x, vTrk.z);
        vec4 wear = texture2D(tWear, wuv / 23.0), fine = texture2D(tWear, wuv / 3.1);
        float seam = dot(diffuseColor.rgb, vec3(0.333)), polish = smoothstep(0.28, 0.62, wear.a);
        float roughnessFactor = mix(0.44, 0.09, polish) + (fine.a - 0.5) * 0.16;
        roughnessFactor = clamp(mix(0.75, roughnessFactor, smoothstep(0.004, 0.03, seam)), 0.05, 0.9);
        diffuseColor.rgb *= mix(1.0, 0.62, polish);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float nf = 1.0 - smoothstep(20.0, 120.0, length(vViewPosition)); vec3 sv = normalize((viewMatrix * vec4(vR.xyz, 0.0)).xyz);
          sv = normalize(sv); normal = normalize(normal + (sv * (fine.x - 0.5) + cross(normal, sv) * (fine.y - 0.5)) * 0.16 * nf * (1.0 - polish * 0.7) + (sv * (wear.x - 0.5) + cross(normal, sv) * (wear.y - 0.5)) * 0.05); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 wn = inverseTransformDirection(normal, viewMatrix), wv = normalize(vWP - cameraPosition);
          float nv = max(dot(wn, -wv), 0.0);
          vec3 rd = reflect(wv, wn), fr = material.specularColor + (1.0 - material.specularColor) * pow(1.0 - nv, 5.0);
          if (uRtAmt > 0.0){
            vec4 rt = traceTrack(rd, material.roughness);
            float keep = pow(1.0 - material.roughness, 1.4);
            reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, rt.rgb * fr * keep * 1.3, rt.a * uRtAmt);
          } }`);
  };
  mat.customProgramCacheKey = () => 'polishedDeck';
  return mat;
}
