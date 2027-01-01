// Pictures made of noise made once, in code: the 3D texture that clouds, steam and the dust of the tornado are cut from.
import * as THREE from '../three.js';
import { rng, clamp } from './util.js';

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
