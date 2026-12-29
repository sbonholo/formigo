// Pictures made of noise that the advanced graphics share: a 3D cloud texture and tiling normal maps. Made once, in code.
import * as THREE from '../three.js';
import { rng, clamp } from '../core/util.js';

// Tiling 3D noise in one byte per cell: puffy cells (Worley) shaped by smooth noise. This is what clouds and steam are cut from.
let cloud = null;
export function cloudTexture(size = 32) {
  if (cloud) return cloud;
  const n = size, data = new Uint8Array(n * n * n), rnd = rng(812);
  const lattice = (cells) => { const a = new Float32Array(cells ** 3); for (let i = 0; i < a.length; i++) a[i] = rnd(); return a; };
  const value = (lat, c, x, y, z) => { // smooth value noise that wraps
    const fx = (x / n) * c, fy = (y / n) * c, fz = (z / n) * c, xi = Math.floor(fx), yi = Math.floor(fy), zi = Math.floor(fz);
    let u = fx - xi, v = fy - yi, w = fz - zi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
    const at = (a, b, d) => lat[((a % c) * c + (b % c)) * c + (d % c)];
    const x0 = at(xi, yi, zi) * (1 - w) + at(xi, yi, zi + 1) * w, x1 = at(xi, yi + 1, zi) * (1 - w) + at(xi, yi + 1, zi + 1) * w;
    const y0 = at(xi + 1, yi, zi) * (1 - w) + at(xi + 1, yi, zi + 1) * w, y1 = at(xi + 1, yi + 1, zi) * (1 - w) + at(xi + 1, yi + 1, zi + 1) * w;
    return (x0 * (1 - v) + x1 * v) * (1 - u) + (y0 * (1 - v) + y1 * v) * u;
  };
  const points = (c) => { const p = new Float32Array(c ** 3 * 3); for (let i = 0; i < p.length; i++) p[i] = rnd(); return p; };
  const worley = (pts, c, x, y, z) => { // distance to the nearest scattered point, wrapping
    const fx = (x / n) * c, fy = (y / n) * c, fz = (z / n) * c, xi = Math.floor(fx), yi = Math.floor(fy), zi = Math.floor(fz);
    let best = 9;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) {
      const o = ((((xi + a + c) % c) * c + ((yi + b + c) % c)) * c + ((zi + d + c) % c)) * 3;
      const dx = xi + a + pts[o] - fx, dy = yi + b + pts[o + 1] - fy, dz = zi + d + pts[o + 2] - fz, q = dx * dx + dy * dy + dz * dz;
      if (q < best) best = q;
    }
    return 1 - Math.min(1, Math.sqrt(best));
  };
  const l4 = lattice(4), l8 = lattice(8), w4 = points(4), w8 = points(8);
  let i = 0;
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const s = value(l4, 4, x, y, z) * 0.62 + value(l8, 8, x, y, z) * 0.38, w = worley(w4, 4, x, y, z) * 0.65 + worley(w8, 8, x, y, z) * 0.35;
    data[i++] = clamp((s * 0.55 + w * 0.75 - 0.22) * 1.25, 0, 1) * 255;
  }
  cloud = new THREE.Data3DTexture(data, n, n, n);
  cloud.format = THREE.RedFormat; cloud.type = THREE.UnsignedByteType;
  cloud.minFilter = cloud.magFilter = THREE.LinearFilter;
  cloud.wrapS = cloud.wrapT = cloud.wrapR = THREE.RepeatWrapping;
  cloud.unpackAlignment = 1; cloud.needsUpdate = true;
  return cloud;
}

// A tiling height picture turned into a normal map, with the height kept in alpha (used as cavity and roughness).
const maps = new Map();
export function detailMap(kind, size = 256) {
  if (maps.has(kind)) return maps.get(kind);
  const n = size, h = new Float32Array(n * n), rnd = rng(kind.length * 977 + 5);
  const octave = (cells, amp, shape) => {
    const l = new Float32Array(cells * cells); for (let i = 0; i < l.length; i++) l[i] = rnd();
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const fx = (x / n) * cells, fy = (y / n) * cells, xi = Math.floor(fx), yi = Math.floor(fy);
      let u = fx - xi, v = fy - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const x1 = (xi + 1) % cells, y1 = (yi + 1) % cells;
      const q = (l[yi * cells + xi] * (1 - u) + l[yi * cells + x1] * u) * (1 - v) + (l[y1 * cells + xi] * (1 - u) + l[y1 * cells + x1] * u) * v;
      h[y * n + x] += amp * shape(q);
    }
  };
  const ridge = (q) => 1 - Math.abs(2 * q - 1);
  if (kind === 'rock') { octave(6, 0.5, ridge); octave(13, 0.27, ridge); octave(27, 0.15, ridge); octave(61, 0.09, (q) => q); octave(127, 0.05, (q) => q); }
  else { octave(9, 0.4, (q) => q); octave(31, 0.2, (q) => q); octave(97, 0.2, (q) => q); }
  const strength = kind === 'rock' ? 9 : 3, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)]) * strength, dy = (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * strength;
    const l = 1 / Math.hypot(dx, dy, 1), o = (y * n + x) * 4;
    data[o] = (-dx * l * 0.5 + 0.5) * 255; data[o + 1] = (-dy * l * 0.5 + 0.5) * 255; data[o + 2] = (l * 0.5 + 0.5) * 255; data[o + 3] = clamp(h[y * n + x], 0, 1) * 255;
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 1; t.needsUpdate = true;
  maps.set(kind, t);
  return t;
}

// Adds fine surface relief to a standard (PBR) material that has no texture coordinates, by projecting a detail map from
// three sides. Works on single and instanced meshes; the size of the grain is in metres.
// "Scale from the mesh": big rocks and small rocks get the same grain.
export function reliefMaterial(mat, { map = detailMap('rock'), size = 14, far = 420, bump = 1, fine = true, onShader } = {}) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.tRelief = { value: map };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRPos; varying vec3 vRNor; flat varying mat3 vRRot;')
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        { mat4 rm = modelMatrix;
          #ifdef USE_INSTANCING
            rm = modelMatrix * instanceMatrix;
          #endif
          vec3 rs = vec3(length(rm[0].xyz), length(rm[1].xyz), length(rm[2].xyz));
          vRPos = position * rs; vRNor = normal; vRRot = mat3(viewMatrix) * mat3(rm[0].xyz / rs.x, rm[1].xyz / rs.y, rm[2].xyz / rs.z); }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D tRelief; varying vec3 vRPos; varying vec3 vRNor; flat varying mat3 vRRot;
        // One look at each side gives both the slope (xyz) and the height (w). Sides that hardly face the camera are skipped.
        vec4 reliefAt(vec3 p, vec3 w){
          vec4 r = vec4(0.0), t; vec3 dx = dFdx(p), dy = dFdy(p);
          if (w.x > 0.06){ t = textureGrad(tRelief, p.zy, dx.zy, dy.zy); r += vec4(0.0, t.y - 0.5, t.x - 0.5, t.a) * w.x; }
          if (w.y > 0.06){ t = textureGrad(tRelief, p.xz, dx.xz, dy.xz); r += vec4(t.x - 0.5, 0.0, t.y - 0.5, t.a) * w.y; }
          if (w.z > 0.06){ t = textureGrad(tRelief, p.xy, dx.xy, dy.xy); r += vec4(t.x - 0.5, t.y - 0.5, 0.0, t.a) * w.z; }
          return r; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float rFade = 1.0 - smoothstep(${(far * 0.35).toFixed(1)}, ${far.toFixed(1)}, length(vViewPosition));
        vec3 rw = abs(normalize(vRNor)); rw *= rw; rw *= rw * rw; rw /= rw.x + rw.y + rw.z;
        vec4 rB = reliefAt(vRPos / ${(size * 5.3).toFixed(2)}, rw), rA = vec4(0.0, 0.0, 0.0, 0.4); ${fine ? '' : '// '}if (rFade > 0.0) rA = reliefAt(vRPos / ${size.toFixed(2)}, rw);
        normal = normalize(normal + vRRot * (rB.xyz * 1.1 + rA.xyz * rFade) * ${(1.7 * bump).toFixed(2)});
        float rCav = mix(1.0, smoothstep(0.12, 0.62, rA.a), 0.55 * rFade) * mix(0.55, 1.15, rB.a);
        diffuseColor.rgb *= rCav;
        roughnessFactor = clamp(roughnessFactor * mix(1.12, 0.62, rA.a * rFade), 0.05, 1.0);`);
    if (onShader) onShader(sh);
  };
  mat.customProgramCacheKey = () => 'relief' + size + far + bump + fine + (onShader ? onShader.key || 'x' : '');
  return mat;
}
