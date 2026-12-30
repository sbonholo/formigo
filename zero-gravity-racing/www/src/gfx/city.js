// A city grown by rules: towers of three shapes on a street grid, taller toward the middle, with windows drawn by the
// shader (lit rooms, floors and roof lights), so a thousand buildings cost three draw calls and no pictures.
import * as THREE from '../three.js';
import { mergeGeometries } from '../../vendor/addons/utils/BufferGeometryUtils.js';
import { rng } from '../core/util.js';

const box = (w, h, d, y, x = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
let shapes = null;
function towerShapes() { // every shape stands on y = 0 and is 1 tall and about 1 wide
  if (shapes) return shapes;
  const hex = (r0, r1, h, y) => { const g = new THREE.CylinderGeometry(r0, r1, h, 6, 1).toNonIndexed(); g.computeVertexNormals(); g.translate(0, y + h / 2, 0); return g; };
  const ni = (l) => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)));
  shapes = [
    ni([box(1, 0.62, 1, 0), box(0.76, 0.24, 0.76, 0.62), box(0.46, 0.1, 0.46, 0.86), box(0.05, 0.13, 0.05, 0.96)]),
    ni([box(0.62, 0.92, 1, 0, -0.2), box(0.5, 0.7, 0.8, 0, 0.3), box(0.62, 0.03, 0.3, 0.92, -0.2), box(0.04, 0.12, 0.04, 0.95, -0.2, 0.1)]),
    ni([hex(0.5, 0.56, 0.72, 0), hex(0.36, 0.5, 0.2, 0.72), hex(0.02, 0.05, 0.14, 0.92)]),
  ];
  return shapes;
}

export function cityMaterial({ warm = [1.0, 0.66, 0.32], cool = [0.35, 0.8, 1.0], lit = 0.42, glow = 1.5 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.55, roughness: 0.32, envMapIntensity: 1.1 });
  const uTime = { value: 0 };
  m.userData.time = uTime;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime; sh.uniforms.uWarm = { value: new THREE.Vector3(...warm) }; sh.uniforms.uCool = { value: new THREE.Vector3(...cool) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec3 vCn; varying vec3 vCs; varying float vSeed;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vCs = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vC = position * vCs; vCn = normal; vSeed = fract(dot(instanceMatrix[3].xyz, vec3(0.0137, 0.0071, 0.0193)));`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uTime; uniform vec3 uWarm, uCool; varying vec3 vC; varying vec3 vCn; varying vec3 vCs; varying float vSeed;
        float ch(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)) + vSeed * 91.7) * 43758.5453); }`)
      .replace('#include <emissivemap_fragment>', `
        { float wall = 1.0 - step(0.5, abs(vCn.y)), across = abs(vCn.x) > 0.6 ? vC.z : (abs(vCn.z) > 0.6 ? vC.x : vC.x + vC.z);
          vec2 g = vec2(across / 3.4, vC.y / 3.8), id = floor(g), f = fract(g), w = fwidth(g);
          float far_ = clamp(max(w.x, w.y) * 1.6 - 0.35, 0.0, 1.0); // far away the windows melt into an even glow instead of flickering
          vec2 e = min(w * 1.2, vec2(0.45));
          float win = smoothstep(0.14, 0.14 + e.x, f.x) * smoothstep(0.86, 0.86 - e.x, f.x) * smoothstep(0.2, 0.2 + e.y, f.y) * smoothstep(0.86, 0.86 - e.y, f.y);
          float r = ch(id), on = step(1.0 - ${lit.toFixed(2)} * (0.55 + 0.9 * ch(vec2(id.y * 0.13, 7.0))), r), band_ = step(0.86, ch(vec2(3.0, floor(id.y / 9.0)))) * step(0.72, fract(g.y / 9.0));
          vec3 tone = mix(uWarm, uCool, step(0.72, ch(vec2(vSeed * 7.0, floor(id.y / 6.0)))));
          vec3 light = tone * mix(win * on * (0.5 + 0.9 * ch(id + 9.0)), ${(lit * 0.36).toFixed(3)}, far_) * wall;
          light += uCool * band_ * wall * 1.6 * (1.0 - far_ * 0.6);
          float top = vC.y / vCs.y;
          light += vec3(1.0, 0.12, 0.08) * step(0.985, top) * (0.4 + 2.2 * step(0.55, fract(uTime * 0.55 + vSeed)));
          totalEmissiveRadiance += light * ${glow.toFixed(2)};
          float glass = win * wall * (1.0 - far_);
          diffuseColor.rgb *= mix(1.0, 0.35, glass); roughnessFactor = mix(roughnessFactor + 0.12 * ch(id * 0.37), 0.06, glass); metalnessFactor = mix(metalnessFactor, 0.9, glass);
          diffuseColor.rgb *= 0.72 + 0.28 * smoothstep(0.0, 26.0, vC.y); }`);
  };
  m.customProgramCacheKey = () => 'city' + lit + glow + warm + cool;
  return m;
}

// lots = [{ m: Matrix4 (scale = width, height, depth), shape, tint }]
export function buildCity(lots, material) {
  const group = new THREE.Group(), geos = towerShapes(), c = new THREE.Color();
  geos.forEach((geo, k) => {
    const list = lots.filter((l) => l.shape % 3 === k);
    if (!list.length) return;
    // Sorted into blocks so the ones behind the camera are skipped.
    const blocks = new Map();
    for (const l of list) { const e = l.m.elements, key = Math.round(e[12] / 420) + ',' + Math.round(e[14] / 420); if (!blocks.has(key)) blocks.set(key, []); blocks.get(key).push(l); }
    for (const b of blocks.values()) {
      const im = new THREE.InstancedMesh(geo, material, b.length);
      b.forEach((l, i) => { im.setMatrixAt(i, l.m); im.setColorAt(i, c.setHex(l.tint)); });
      im.computeBoundingSphere(); im.matrixAutoUpdate = false; group.add(im);
    }
  });
  return group;
}
export const TINTS = [0x3c4658, 0x4a4f5c, 0x2c3444, 0x59606e, 0x39424a, 0x51483f];

// Orbital city: round decks beside the road with towers growing both up and down, since nothing is "down" in space.
export function orbitalCity(td, { decks = 9, towers = 26, seed = 5, keep, from = 0.02, to = 0.97, only }) {
  const rnd = rng(seed), lots = [], bases = [], m = new THREE.Matrix4(), P = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), B = new THREE.Matrix4(), up = new THREE.Vector3(), X = new THREE.Vector3(), Z = new THREE.Vector3();
  let tries = 0;
  while (bases.length < decks && tries++ < 260) {
    const f = only ? only[bases.length % only.length] + (rnd() - 0.5) * 0.02 : from + (to - from) * ((bases.length + rnd() * 0.8) / decks), i = Math.floor(((f % 1) + 1) % 1 * td.n), r = 34 + rnd() * 34, side = rnd() < 0.5 ? -1 : 1;
    P.copy(td.pos[i]).addScaledVector(td.R[i], side * (td.hw[i] + r + 26 + rnd() * 70)).addScaledVector(td.N[i], -16 - rnd() * 26);
    if (keep && !keep(P, r + 22)) continue;
    if (bases.some((b) => b.p.distanceTo(P) < b.r + r + 20)) continue;
    up.copy(td.N[i]); X.copy(td.T[i]); Z.crossVectors(X, up).normalize(); X.crossVectors(up, Z);
    B.makeBasis(X, up, Z).setPosition(P);
    bases.push({ p: P.clone(), r, m: B.clone(), up: up.clone() });
    for (let k = 0; k < towers; k++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r * 0.86, down = rnd() < 0.36, core = 1 - d / r, w = 7 + rnd() * 9, h = (16 + rnd() * 34 + core * core * 78) * (down ? 0.75 : 1);
      const gx = Math.round((Math.cos(a) * d) / 13) * 13, gz = Math.round((Math.sin(a) * d) / 13) * 13;
      if (Math.hypot(gx, gz) > r - w * 0.7) continue;
      q.setFromAxisAngle(s.set(1, 0, 0), down ? Math.PI : 0);
      m.compose(new THREE.Vector3(gx, down ? -2 : 2, gz), q, s.set(w, h, w * (0.8 + rnd() * 0.5)));
      lots.push({ m: new THREE.Matrix4().multiplyMatrices(B, m), shape: Math.floor(rnd() * 3), tint: TINTS[Math.floor(rnd() * TINTS.length)] });
    }
  }
  // The decks: a rim-lit plate.
  const plates = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 0.86, 1, 28, 1), new THREE.MeshStandardMaterial({ color: 0x2b3240, metalness: 0.85, roughness: 0.38 }), Math.max(1, bases.length));
  const rims = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.011, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.4, 1.7, 2.5) }), Math.max(1, bases.length));
  bases.forEach((b, i) => { m.copy(b.m).scale(s.set(b.r, 4, b.r)); plates.setMatrixAt(i, m); m.copy(b.m).scale(s.set(b.r, b.r, b.r)); rims.setMatrixAt(i, m); });
  plates.count = rims.count = bases.length; plates.computeBoundingSphere(); rims.computeBoundingSphere();
  return { lots, bases, extra: [plates, rims] };
}
