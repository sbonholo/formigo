// The living planet under the Planetary Ring track: fractal mountains and coasts, a sea moved by a wave spectrum,
// forests grown by rules and a city by the start line. Everything is worked out from the track, so the road always has room.
import * as THREE from '../three.js';
import { mergeGeometries } from '../../vendor/addons/utils/BufferGeometryUtils.js';
import { rng, noise3, clamp, smooth, lerp } from '../core/util.js';
import { reliefMaterial, detailMap } from './noise.js';
import { WaveSpectrum } from './ocean.js';
import { buildCity, cityMaterial, TINTS } from './city.js';

const SIZE = 8800, PLANET = 40000;
export const SEA = -138;
const drop = (x, z, c) => ((x - c.x) ** 2 + (z - c.z) ** 2) / (2 * PLANET);

export function buildLand(renderer, td, q, theme, sunDir, skyCube) {
  const group = new THREE.Group(), centre = new THREE.Vector3();
  for (const p of td.pos) centre.add(p); centre.multiplyScalar(1 / td.n);

  // ---------- distance to the road, on a coarse grid (used by everything below) ----------
  const GN = 221, cell = SIZE / (GN - 1), dist = new Float32Array(GN * GN), roadY = new Float32Array(GN * GN), roadS = new Float32Array(GN * GN);
  const x0 = centre.x - SIZE / 2, z0 = centre.z - SIZE / 2, samples = [];
  for (let i = 0; i < td.n; i += 5) samples.push(td.pos[i].x, td.pos[i].y, td.pos[i].z, i / td.n);
  for (let gz = 0; gz < GN; gz++) for (let gx = 0; gx < GN; gx++) {
    const x = x0 + gx * cell, z = z0 + gz * cell; let b = 1e12, y = 0, s = 0;
    for (let k = 0; k < samples.length; k += 4) { const dx = samples[k] - x, dz = samples[k + 2] - z, d = dx * dx + dz * dz; if (d < b) { b = d; y = samples[k + 1]; s = samples[k + 3]; } }
    // Loops, steep drops and crossings: the lowest road close by decides how high the ground may come.
    const reach = (Math.sqrt(b) + 48) ** 2;
    for (let k = 0; k < samples.length; k += 4) { const dx = samples[k] - x, dz = samples[k + 2] - z; if (samples[k + 1] < y && dx * dx + dz * dz < reach) y = samples[k + 1]; }
    const o = gz * GN + gx; dist[o] = Math.sqrt(b); roadY[o] = y; roadS[o] = s;
  }
  const grid = (a, x, z) => {
    const fx = clamp((x - x0) / cell, 0, GN - 1.001), fz = clamp((z - z0) / cell, 0, GN - 1.001), xi = Math.floor(fx), zi = Math.floor(fz), u = fx - xi, v = fz - zi, o = zi * GN + xi;
    return (a[o] * (1 - u) + a[o + 1] * u) * (1 - v) + (a[o + GN] * (1 - u) + a[o + GN + 1] * u) * v;
  };
  const near = (a, x, z) => a[Math.round(clamp((z - z0) / cell, 0, GN - 1)) * GN + Math.round(clamp((x - x0) / cell, 0, GN - 1))];
  const cityAt = (x, z) => { // 1 in the city: around the start line
    const s = near(roadS, x, z), a = s > 0.5 ? s - 1 : s, d = grid(dist, x, z);
    return smooth(-0.085, -0.05, a) * (1 - smooth(0.075, 0.11, a)) * (1 - smooth(330, 520, d));
  };

  // ---------- fractal height ----------
  const ridged = (x, z, oct) => { let a = 0.5, s = 0, f = 1, prev = 1; for (let i = 0; i < oct; i++) { let n = 1 - Math.abs(noise3(x * f + 3.7 * i, 11.3 + i, z * f)); n *= n; s += n * a * prev; prev = n; f *= 2.07; a *= 0.5; } return s; };
  const soft = (x, z, oct) => { let a = 0.5, s = 0, f = 1; for (let i = 0; i < oct; i++) { s += a * noise3(x * f, 40.5 + i, z * f); f *= 2.03; a *= 0.5; } return s; };
  // The ground stays well clear where the road rolls over, and comes closer everywhere else.
  const below = (s) => { for (const t of td.feat.twists) if (s * td.L > t.s0 - 90 && s * td.L < t.s1 + 90) return 29; return 16; };
  const height = (x, z) => {
    const wx = x + soft(x / 700, z / 700 + 9, 2) * 260, wz = z + soft(x / 700 + 31, z / 700, 2) * 260; // bent coordinates: ridges curl like real ranges
    const land = soft(wx / 1900 + 5, wz / 1900, 4) + 0.16, mount = smooth(0.02, 0.42, land);
    let h = SEA + land * 170 + mount * Math.pow(ridged(wx / 1150, wz / 1150, 6), 1.7) * 1150 + soft(x / 90, z / 90, 3) * 10 * mount;
    const edge = Math.hypot(x - centre.x, z - centre.z); h = lerp(h, SEA - 60, smooth(SIZE * 0.4, SIZE * 0.49, edge));
    const c = cityAt(x, z); if (c > 0) h = lerp(h, SEA + 9 + soft(x / 160, z / 160, 2) * 4, c);
    const d = grid(dist, x, z), y = near(roadY, x, z), far = Math.max(0, d - 34), room = y - below(near(roadS, x, z)) + far * (0.34 + 0.3 * noise3(x / 260, 3, z / 260)) + Math.min(1, far / 160) * 95 * ridged(x / 330 + 4, z / 330, 4);
    if (h > room) h = room - Math.min(6, (h - room) * 0.03);
    return h;
  };

  // ---------- land mesh: squares that are finer beside the road ----------
  const CH = 11, cs = SIZE / CH, fine = q.land || 40, cache = new Float32Array(CH * CH);
  const hmN = 256, hm = new Float32Array(hmN * hmN);
  for (let j = 0; j < hmN; j++) for (let i = 0; i < hmN; i++) hm[j * hmN + i] = height(x0 + (i + 0.5) * (SIZE / hmN), z0 + (j + 0.5) * (SIZE / hmN));
  const quick = (x, z) => { const fx = clamp(((x - x0) / SIZE) * hmN - 0.5, 0, hmN - 1.01), fz = clamp(((z - z0) / SIZE) * hmN - 0.5, 0, hmN - 1.01), a = Math.floor(fx), b = Math.floor(fz), u = fx - a, v = fz - b, o = b * hmN + a; return (hm[o] * (1 - u) + hm[o + 1] * u) * (1 - v) + (hm[o + hmN] * (1 - u) + hm[o + hmN + 1] * u) * v; };
  const sunLen = Math.hypot(sunDir.x, sunDir.z) || 1;
  const shade = (x, y, z) => { let l = 1; for (let k = 1; k <= 7; k++) { const t = 26 * k * (1 + k * 0.35), hh = quick(x + (sunDir.x / sunLen) * t, z + (sunDir.z / sunLen) * t), ray = y + (sunDir.y / sunLen) * t; l = Math.min(l, clamp(1 - (hh - ray) / (8 + t * 0.12), 0, 1)); } return l; };
  const landMat = reliefMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.5 }), { size: 19, far: 900, fine: !q.lite, bump: 0.9, onShader: Object.assign((sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `
      { vec3 nn = normalize(vRNor); vec4 big = texture2D(tRelief, vRPos.xz / 610.0), mid_ = texture2D(tRelief, vRPos.xz / 83.0);
        float hh = vRPos.y - (${SEA.toFixed(1)}) + (big.a - 0.4) * 34.0 + (mid_.a - 0.4) * 12.0, sl = nn.y + (mid_.a - 0.45) * 0.16;
        vec3 sand = vec3(0.52, 0.42, 0.27), grass = mix(vec3(0.045, 0.105, 0.03), vec3(0.13, 0.17, 0.05), smoothstep(0.25, 0.7, big.a)), rock = mix(vec3(0.13, 0.115, 0.105), vec3(0.24, 0.205, 0.18), mid_.a), snow = vec3(0.78, 0.86, 0.96);
        vec3 c = mix(sand, grass, smoothstep(2.0, 8.0, hh));
        c = mix(c, rock, max(smoothstep(0.86, 0.7, sl), smoothstep(150.0, 235.0, hh) * 0.8));
        c = mix(c, snow, smoothstep(215.0, 285.0, hh) * smoothstep(0.55, 0.78, sl));
        c *= mix(0.45, 1.0, smoothstep(-2.5, 1.5, vRPos.y - (${SEA.toFixed(1)}) + 0.0));
        diffuseColor.rgb = c * (0.42 + 0.58 * vColor.r); }`);
  }, { key: 'land' }) });
  const chunks = [];
  for (let cz = 0; cz < CH; cz++) for (let cx = 0; cx < CH; cx++) {
    const bx = x0 + cx * cs, bz = z0 + cz * cs, dMid = grid(dist, bx + cs / 2, bz + cs / 2);
    const n = dMid < 620 ? fine : dMid < 1400 ? Math.max(8, fine >> 1) : Math.max(6, fine >> 2), st = cs / n, w = n + 3;
    let top = -1e9; const H = new Float32Array(w * w);
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const h = height(bx + (i - 1) * st, bz + (j - 1) * st); H[j * w + i] = h; if (h > top) top = h; }
    if (top < SEA - 12) continue;
    const vc = (n + 1) ** 2 + (n + 1) * 4, pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), col = new Float32Array(vc * 3), idx = [];
    let o = 0;
    const put = (i, j, down) => {
      const a = (j + 1) * w + i + 1, x = bx + i * st, z = bz + j * st, h = H[a], nx = H[a - 1] - H[a + 1], nz = H[a - w] - H[a + w], ny = 2 * st, l = 1 / Math.hypot(nx, ny, nz);
      pos[o * 3] = x; pos[o * 3 + 1] = h - drop(x, z, centre) - down; pos[o * 3 + 2] = z; nor[o * 3] = nx * l; nor[o * 3 + 1] = ny * l; nor[o * 3 + 2] = nz * l;
      const s = down ? 0.5 : shade(x, h + 2, z) * clamp(0.72 + (H[a] * 4 - H[a - 1] - H[a + 1] - H[a - w] - H[a + w]) * 0.02, 0.45, 1); col[o * 3] = col[o * 3 + 1] = col[o * 3 + 2] = s;
      return o++;
    };
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) put(i, j, 0);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
    // Skirts hide the hairline gaps between a fine square and a coarse one.
    const skirt = (get, flip) => { const base = []; for (let k = 0; k <= n; k++) { const [i, j] = get(k); base.push([j * (n + 1) + i, put(i, j, st * 0.8)]); } for (let k = 0; k < n; k++) { const [a, b] = base[k], [c, d] = base[k + 1]; if (flip) idx.push(a, c, b, c, d, b); else idx.push(a, b, c, c, b, d); } };
    skirt((k) => [k, 0], true); skirt((k) => [k, n], false); skirt((k) => [0, k], false); skirt((k) => [n, k], true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
    const mesh = new THREE.Mesh(g, landMat); mesh.matrixAutoUpdate = false; group.add(mesh); chunks.push(mesh);
  }

  // ---------- sea ----------
  const waves = new WaveSpectrum({ size: 210, wind: 12, dir: [0.8, 0.45] });
  const floor = new Uint8Array(hmN * hmN); for (let i = 0; i < hm.length; i++) floor[i] = clamp((hm[i] - SEA + 40) / 50, 0, 1) * 255;
  const floorTex = new THREE.DataTexture(floor, hmN, hmN, THREE.RedFormat); floorTex.magFilter = floorTex.minFilter = THREE.LinearFilter; floorTex.needsUpdate = true;
  const rings = 70, spokes = 120, sp = new Float32Array((rings + 1) * (spokes + 1) * 3), si = [];
  for (let r = 0, o = 0; r <= rings; r++) for (let a = 0; a <= spokes; a++, o++) { const d = 9800 * Math.pow(r / rings, 1.25), t = (a / spokes) * Math.PI * 2, x = Math.cos(t) * d, z = Math.sin(t) * d; sp[o * 3] = centre.x + x; sp[o * 3 + 1] = SEA - (d * d) / (2 * PLANET); sp[o * 3 + 2] = centre.z + z; if (r < rings && a < spokes) si.push(o, o + 1, o + spokes + 1, o + 1, o + spokes + 2, o + spokes + 1); }
  const seaGeo = new THREE.BufferGeometry(); seaGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3)); seaGeo.setIndex(si);
  const haze = new THREE.Color(theme.fog), uTime = { value: 0 };
  const seaMat = new THREE.ShaderMaterial({
    defines: q.lite ? { LITE: 1 } : {},
    uniforms: { tWave: { value: waves.tex }, tFloor: { value: floorTex }, tSky: { value: skyCube }, tFine: { value: detailMap('metal') }, uSun: { value: sunDir }, uSunCol: { value: new THREE.Color(theme.sunColor).multiplyScalar(2.6) }, uHaze: { value: haze }, uFog: { value: theme.fogDensity }, uBox: { value: new THREE.Vector3(x0, z0, SIZE) }, uTime, uPatch: { value: waves.size } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D tWave, tFloor, tFine; uniform samplerCube tSky; uniform vec3 uSun, uSunCol, uHaze, uBox; uniform float uFog, uTime, uPatch; varying vec3 vP;
      void main(){
        vec3 v = vP - cameraPosition; float d = length(v); v /= d;
        vec2 p = vP.xz, p2 = mat2(0.8, -0.6, 0.6, 0.8) * p;
        vec4 a = texture2D(tWave, p / uPatch), b = texture2D(tWave, p2 / (uPatch * 3.7) + 0.37), c = vec4(0.5);
        #ifndef LITE
          if (d < 900.0) c = texture2D(tWave, p2.yx / (uPatch * 0.31));
        #endif
        float nearK = 1.0 - smoothstep(150.0, 900.0, d);
        vec2 s = (a.xy - 0.5) * 2.0 + (b.xy - 0.5) * 1.5 + (c.xy - 0.5) * 0.9 * nearK;
        s *= mix(0.42, 1.0, nearK);
        vec3 n = normalize(vec3(-s.x, 1.0, -s.y));
        float rough = mix(0.34, 0.16, nearK);
        float nv = max(dot(n, -v), 0.02), F = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
        vec3 r = reflect(v, n); r.y = abs(r.y);
        vec3 sky = textureCube(tSky, r).rgb * 1.25 + uHaze * exp(-r.y * 5.0) * 1.3;
        float fl = texture2D(tFloor, (p - uBox.xy) / uBox.z).r * 50.0 - 40.0; // metres: the sea bed under this point
        if (abs(p.x - uBox.x - uBox.z * 0.5) > uBox.z * 0.5 || abs(p.y - uBox.y - uBox.z * 0.5) > uBox.z * 0.5) fl = -40.0;
        float shallow = smoothstep(-26.0, -1.0, fl);
        vec3 body = mix(vec3(0.004, 0.03, 0.05), vec3(0.03, 0.26, 0.27), shallow) + vec3(0.02, 0.13, 0.12) * max(0.0, a.z - 0.5) * 1.6;
        vec3 h = normalize(uSun - v); float nh = max(dot(n, h), 0.0), al = rough * rough, dn = nh * nh * (al * al - 1.0) + 1.0;
        float spec = al * al / (3.1416 * dn * dn) * 0.25 / max(0.12, nv);
        vec3 col = body * (0.35 + 0.65 * max(uSun.y, 0.0)) * (1.0 - F) + sky * F + uSunCol * min(spec, 14.0) * F * 1.6;
        float fine = texture2D(tFine, p / 17.0 + uTime * 0.01).a, grain = texture2D(tFine, p / 5.0).a;
        float wash = smoothstep(-3.0, -0.3, fl + sin(uTime * 0.7 + p.x * 0.03) * 0.8) * 0.8, foam = clamp(a.a * 0.9 + b.a * 0.35, 0.0, 1.0) * smoothstep(0.25, 0.6, fine) + wash * smoothstep(0.2, 0.55, grain);
        col = mix(col, vec3(0.62, 0.72, 0.76), clamp(foam, 0.0, 0.9) * mix(0.5, 1.0, nearK));
        col = mix(col, uHaze, 1.0 - exp(-uFog * uFog * d * d));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sea = new THREE.Mesh(seaGeo, seaMat); sea.frustumCulled = false; sea.matrixAutoUpdate = false; group.add(sea);

  // ---------- plants ----------
  const rnd = rng(77), forest = [];
  if (q.trees) {
    const kinds = plantShapes(), sway = plantMaterial(uTime), at = new THREE.Matrix4(), qt = new THREE.Quaternion(), ax = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), P = new THREE.Vector3(), c = new THREE.Color();
    const buckets = new Map(); let n = 0, tries = 0;
    while (n < q.trees && tries++ < q.trees * 14) {
      const i = Math.floor(rnd() * td.n), side = rnd() < 0.5 ? -1 : 1, off = td.hw[i] + 17 + Math.pow(rnd(), 2.6) * 380;
      const x = td.pos[i].x + td.R[i].x * side * off, z = td.pos[i].z + td.R[i].z * side * off, h = height(x, z);
      if (h < SEA + 3.5 || h > SEA + 215 || cityAt(x, z) > 0.25) continue;
      if (Math.hypot(height(x + 6, z) - h, height(x, z + 6) - h) > 5.2) continue;
      if (noise3(x / 120, 8, z / 120) + 0.35 * noise3(x / 37, 2, z / 37) < -0.12) continue; // clearings
      const y = near(roadY, x, z), tall = 13 + rnd() * 15; if (grid(dist, x, z) < 33 && h + tall > y - 10) continue;
      const kind = h > SEA + 95 ? 0 : h < SEA + 9 ? 2 : rnd() < 0.72 ? 1 : 0;
      qt.setFromAxisAngle(ax, rnd() * 6.28); at.compose(P.set(x, h - 0.5 - drop(x, z, centre), z), qt, sc.set(tall * (0.85 + rnd() * 0.4), tall, tall * (0.85 + rnd() * 0.4)));
      const key = kind + ':' + Math.floor((Math.atan2(z - centre.z, x - centre.x) / 6.2832 + 0.5) * 14);
      if (!buckets.has(key)) buckets.set(key, []);
      const v = 0.72 + rnd() * 0.5; buckets.get(key).push([at.clone(), [v * (0.9 + rnd() * 0.35), v, v * (0.75 + rnd() * 0.3)]]); n++;
    }
    for (const [key, list] of buckets) {
      const im = new THREE.InstancedMesh(kinds[+key[0]], sway, list.length);
      list.forEach(([m, t], i) => { im.setMatrixAt(i, m); im.setColorAt(i, c.setRGB(t[0], t[1], t[2])); });
      im.computeBoundingSphere(); im.matrixAutoUpdate = false; group.add(im); forest.push(im);
    }
  }

  // ---------- city by the start line ----------
  const cityMat = cityMaterial({ lit: 0.5, glow: 1.25, warm: [1.0, 0.7, 0.38], cool: [0.3, 0.85, 1.0] });
  const lots = [], seen = new Set(), m = new THREE.Matrix4(), qa = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  const base = td.T[0], ang = Math.atan2(base.x, base.z), ca = Math.cos(ang), sa = Math.sin(ang), pitch = 36, all = [];
  for (let gx = -40; gx <= 40; gx++) for (let gz = -40; gz <= 40; gz++) {
    if (gx % 5 === 0 || gz % 4 === 0) continue; // streets
    const lx = gx * pitch, lz = gz * pitch, x = td.pos[0].x + lx * ca + lz * sa, z = td.pos[0].z - lx * sa + lz * ca;
    if (Math.abs(x - centre.x) > SIZE / 2 - 50 || Math.abs(z - centre.z) > SIZE / 2 - 50) continue;
    const c = cityAt(x, z), d = grid(dist, x, z); if (c < 0.6 || d < 44) continue;
    all.push([x, z, c, d]);
  }
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  all.sort((a, b) => Math.floor(a[3] / 130) - Math.floor(b[3] / 130)); // nearest blocks first, so a phone drops the far ones
  for (const [x, z, , d] of all.slice(0, q.towers)) {
    const h = height(x, z); if (h > SEA + 24) continue;
    const w = 15 + rnd() * 13, core = Math.exp(-(((d - 110) / 120) ** 2)), tall = 34 + rnd() * 60 + core * Math.pow(rnd(), 1.3) * 300;
    qa.setFromAxisAngle(Y, ang + (rnd() < 0.5 ? Math.PI / 2 : 0));
    m.compose(new THREE.Vector3(x, h - 5 - drop(x, z, centre), z), qa, new THREE.Vector3(w, tall, w * (0.8 + rnd() * 0.5)));
    lots.push({ m: m.clone(), shape: Math.floor(rnd() * 3), tint: TINTS[Math.floor(rnd() * TINTS.length)] });
  }
  group.add(buildCity(lots, cityMat));

  // ---------- air: a glowing horizon and the planet's ring across the sky ----------
  const dome = new THREE.Mesh(new THREE.SphereGeometry(14000, 48, 24), new THREE.ShaderMaterial({
    uniforms: { uHaze: { value: haze }, uSun: { value: sunDir }, uSunCol: { value: new THREE.Color(theme.sunColor) } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 uHaze, uSun, uSunCol; varying vec3 vD;
      float h1(float x){ return fract(sin(x * 91.17) * 43758.5); }
      float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
      void main(){
        vec3 d = normalize(vD); float up = d.y + 0.035, s = max(dot(d, uSun), 0.0);
        float air = exp(-max(up, 0.0) * 6.5); vec3 c = uHaze * (air * 1.15 + 0.12) + uSunCol * uHaze * 2.4 * pow(s, 9.0) * (0.25 + air) ;
        vec3 nr = normalize(vec3(0.42, 0.5, -0.76)), o = vec3(0.0, 1.0, 0.0); float t = -dot(o, nr) / dot(d, nr);
        float cover = air;
        if (t > 0.0 && up > 0.0){ float r = length(o + d * t), k = (r - 1.42) / 1.5;
          if (k > 0.0 && k < 1.0){ float b = (0.35 + 0.65 * n1(k * 46.0)) * (0.55 + 0.45 * n1(k * 160.0)) * smoothstep(0.0, 0.05, k) * smoothstep(1.0, 0.8, k) * (1.0 - 0.9 * smoothstep(0.02, 0.0, abs(k - 0.58) - 0.015));
            float a = b * 0.75 * smoothstep(0.0, 0.16, up); c += mix(vec3(0.62, 0.5, 0.36), vec3(0.5, 0.62, 0.7), k) * a * 0.55; cover = max(cover, a * 0.8); } }
        gl_FragColor = vec4(c, clamp(cover, 0.0, 1.0)); }`,
    side: THREE.BackSide, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false,
  }));
  dome.frustumCulled = false; dome.renderOrder = -9; group.add(dome);

  return {
    group, height, centre, sea: SEA, cityAt, distance: (x, z) => grid(dist, x, z),
    tick(time) { waves.update(time); uTime.value = time; cityMat.userData.time.value = time; },
    dispose() { waves.dispose(); floorTex.dispose(); },
    stats: { chunks: chunks.length, towers: lots.length, trees: forest.reduce((s, f) => s + f.count, 0) },
  };
}

// ---------- plants made by growth rules (one unit tall) ----------
let plants = null;
function plantShapes() {
  if (plants) return plants;
  const paint = (g, c0, c1) => { const p = g.attributes.position, n = p.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const t = clamp(p.getY(i), 0, 1); for (let k = 0; k < 3; k++) a[i * 3 + k] = lerp(c0[k], c1[k], t); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
  const bark0 = [0.05, 0.035, 0.025], bark1 = [0.09, 0.065, 0.045], rnd = rng(15);
  const trunk = (h, r0, r1, x = 0, z = 0, lean = 0) => { const g = new THREE.CylinderGeometry(r1, r0, h, 5, 1, true); g.translate(0, h / 2, 0); if (lean) g.rotateZ(lean); g.translate(x, 0, z); return paint(g, bark0, bark1); };
  // Conifer: whorls of drooping branches, each ring smaller than the last.
  const fir = [trunk(0.3, 0.035, 0.028)];
  for (let i = 0; i < 5; i++) { const t = i / 5, r = 0.25 * (1 - t * 0.82), g = new THREE.ConeGeometry(r, 0.3 * (1 - t * 0.35), 9, 1, true), p = g.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) { const w = k % 2 ? 1.12 : 0.74; p.setXYZ(k, p.getX(k) * w, p.getY(k) - (k % 2 ? 0.035 : 0), p.getZ(k) * w); } g.computeVertexNormals(); g.rotateY(i * 1.3); g.translate(0, 0.27 + i * 0.145, 0); fir.push(paint(g, [0.012, 0.045, 0.022], [0.05, 0.12, 0.05])); }
  // Broad tree: a trunk forks by rule and each fork ends in a clump of leaves.
  const oak = [trunk(0.42, 0.04, 0.025)];
  const grow = (x, y, z, dir, len, depth) => {
    const ex = x + dir[0] * len, ey = y + dir[1] * len, ez = z + dir[2] * len;
    if (depth === 0) { const r = 0.13 + rnd() * 0.055, g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const s = 1 + 0.3 * noise3(p.getX(k) * 17 + ex * 9, p.getY(k) * 17, p.getZ(k) * 17); p.setXYZ(k, p.getX(k) * s * 1.15, p.getY(k) * s * 0.82, p.getZ(k) * s * 1.15); } g.computeVertexNormals(); g.translate(ex, ey, ez); oak.push(paint(g, [0.012, 0.035, 0.01], [0.085, 0.17, 0.045])); return; }
    const n = 2 + (rnd() < 0.5 ? 1 : 0), a0 = rnd() * 6.28;
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.28 + rnd() * 0.5, sp = 0.65 + rnd() * 0.35, d = [dir[0] * 0.6 + Math.cos(a) * sp, dir[1] * 0.75 + 0.35, dir[2] * 0.6 + Math.sin(a) * sp], l = Math.hypot(...d); grow(ex, ey, ez, d.map((v) => v / l), len * 0.72, depth - 1); }
  };
  grow(0, 0.3, 0, [0, 1, 0], 0.16, 2);
  // Palm: a leaning trunk and a crown of folded leaves.
  const palm = [trunk(0.8, 0.026, 0.017, 0, 0, -0.1)];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28 + rnd() * 0.3, g = new THREE.PlaneGeometry(0.4, 0.085, 4, 1).rotateX(-Math.PI / 2), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = (p.getX(k) + 0.2) / 0.4; p.setXYZ(k, p.getX(k) + 0.2, 0.09 * Math.sin(t * 2.4) - 0.2 * t * t - Math.abs(p.getZ(k)) * 0.5, p.getZ(k) * (1 - t * 0.75)); } g.computeVertexNormals(); g.rotateY(a); g.translate(0.08, 0.79, 0); palm.push(paint(g, [0.04, 0.1, 0.02], [0.11, 0.2, 0.05])); }
  plants = [fir, oak, palm].map((l) => mergeGeometries(l));
  return plants;
}
function plantMaterial(uTime) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.6 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying float vHi;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float ph = instanceMatrix[3].x * 0.05 + instanceMatrix[3].z * 0.037, g = sin(uTime * 1.3 + ph) * 0.6 + sin(uTime * 2.9 + ph * 2.3 + position.x * 6.0) * 0.25; vHi = position.y; transformed.x += g * 0.035 * position.y * position.y; transformed.z += g * 0.02 * position.y * position.y; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHi;')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= 0.35 + 0.65 * smoothstep(0.2, 0.95, vHi);\nreflectedLight.directDiffuse += diffuseColor.rgb * 0.05 * smoothstep(0.4, 1.0, vHi);');
  };
  m.customProgramCacheKey = () => 'plants';
  return m;
}
