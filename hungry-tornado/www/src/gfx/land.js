// What grows and what rises: fractal mountains round the map, far islands, and grass that leans to the tornado.
import * as THREE from '../three.js';
import { rng, noise3, smooth, clamp } from './util.js';
import { U, WIND } from '../materials.js';

/* Mountains: ridges of fractal noise (each layer twice as fine and half as tall, strongest on the ridges of the last one). */
const ridged = (x, z, seed) => { let a = 0.5, s = 0, f = 1, prev = 1; for (let i = 0; i < 7; i++) { let n = 1 - Math.abs(noise3(x * f + 3.7 * i, seed + i * 5.3, z * f)); n *= n; s += n * a * prev; prev = n; f *= 2.07; a *= 0.5; } return s; };
const COVER = { city: { grass: [0.2, 0.3, 0.1], rock: [0.27, 0.25, 0.26], snow: 135 }, beach: { grass: [0.16, 0.3, 0.1], rock: [0.33, 0.29, 0.24], snow: 999 }, ocean: { grass: [0.14, 0.27, 0.1], rock: [0.3, 0.27, 0.25], snow: 999 } };
export function mountains(key) {
  const c = COVER[key], R0 = key === 'city' ? 430 : 520, R1 = 1350, NA = 300, NR = 74, pos = [], col = [], idx = [], H = [];
  const open = (a) => { if (key === 'city') return 1; if (key === 'beach') { const z = Math.sin(a); return smooth(0.12, -0.25, z) + (Math.abs(Math.cos(a)) > 0.93 ? smooth(0.35, 0.05, z) * 0.45 : 0); } return Math.max(0, noise3(Math.cos(a) * 1.9, 4.2, Math.sin(a) * 1.9) * 2.1 - 0.35); }; // where land may rise: all round, behind the beach, or a few islands
  for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) {
    const q = i % NA, jit = (s) => { const v = Math.sin(q * 127.1 + j * 311.7 + s) * 43758.5; return v - Math.floor(v) - 0.5; }, a = (q + jit(1) * 0.95 + (j & 1) * 0.5) / NA * Math.PI * 2, t = Math.max(0, Math.min(1, (j + jit(7) * 0.8) / NR)), r = R0 + (R1 - R0) * t ** 1.25, x = Math.cos(a) * r, z = Math.sin(a) * r, up = Math.min(1, open(a)) * smooth(0, 0.6, t) * (key === 'ocean' ? smooth(0.95, 0.55, t) : 1);
    const wx = x + noise3(x / 260, 9, z / 260) * 70, wz = z + noise3(x / 260, 31, z / 260) * 70, h = -6 + up * (18 + Math.pow(ridged(wx / 330, wz / 330, key.length * 7.7), 1.5) * (key === 'ocean' ? 190 : 330)); pos.push(x, h, z); H.push(h);
  }
  const w = NA + 1; for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const k = j * w + i; idx.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal;
  for (let i = 0; i < H.length; i++) { const slope = N.getY(i), wood = noise3(pos[i * 3] / 13, 7, pos[i * 3 + 2] / 13), n = clamp(noise3(pos[i * 3] / 60, 3, pos[i * 3 + 2] / 60) * 0.5 + 0.5 - Math.max(0, wood) * 0.9, 0, 1), k = clamp(smooth(0.78, 0.5, slope + (n - 0.5) * 0.2) + smooth(110, 190, H[i]) * 0.5, 0, 1), s = smooth(c.snow, c.snow + 50, H[i] + n * 40) * smooth(0.45, 0.7, slope); for (let q = 0; q < 3; q++) { const v = (c.grass[q] * (0.7 + n * 0.6)) * (1 - k) + c.rock[q] * (0.75 + n * 0.5) * k; col.push(v * (1 - s) + 0.86 * s); } }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, flatShading: true })); m.frustumCulled = false; return m;
}

/* Grass: one patch of blades, drawn again and again around the tornado on the lawns only. */
const P = 5.85;
function patch() {
  const r = rng(5), pos = [], root = [], col = [], idx = []; for (let i = 0; i < 300; i++) { const x = (r() - 0.5) * P, z = (r() - 0.5) * P, a = r() * 6.28, h = 0.16 + r() * 0.2, w = 0.035 + r() * 0.02, l = (r() - 0.5) * 0.16, k = pos.length / 3, t = r(); for (const [u, v] of [[-1, 0], [1, 0], [0.5, 0.55], [-0.5, 0.55], [0, 1]]) { pos.push(Math.cos(a) * u * w + Math.sin(a) * l * v * v, v * h, Math.sin(a) * u * w + Math.cos(a) * l * v * v); root.push(x, z); const s = 0.35 + 0.8 * v; col.push((0.2 + t * 0.12) * s, (0.38 + t * 0.1) * s, 0.09 * s); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 3, k + 2, k + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('root', new THREE.Float32BufferAttribute(root, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
export class Grass {
  constructor(scene) {
    this.uBald = { value: new THREE.Vector4() }; const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexColors: true, uniforms: { uTime: U.uTime, uGusts: U.uGusts, uSun: U.uSun, uSunC: U.uSunC, uSkyC: U.uSkyC, uFar: { value: 30 }, uEye: { value: new THREE.Vector3() }, uDark: { value: 1 }, uShadeM: { value: new THREE.Matrix4() }, uShade: { value: null } },
      vertexShader: `attribute vec2 root; varying vec3 vC; varying float vL; varying vec4 vS; uniform float uFar; uniform vec3 uEye; uniform mat4 uShadeM;\n${WIND}
        void main(){ vec3 s=vec3(length(instanceMatrix[0].xyz),1.,length(instanceMatrix[2].xyz)); vec3 o=vec3(root.x*s.x,0.,root.y*s.z)+instanceMatrix[3].xyz; float d=length(o.xz-uEye.xz), k=smoothstep(uFar,uFar*.62,d); vec3 p=position*vec3(1.,k*(.75+.5*fract(root.x*7.3+root.y*3.1)),1.); p+=blow(o,p.y*1.5)*.9; vC=color; vL=position.y*3.; vec4 w=vec4(o+p,1.); vS=uShadeM*w; gl_Position=projectionMatrix*viewMatrix*w; if(k<=0.) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: `varying vec3 vC; varying float vL; varying vec4 vS; uniform vec3 uSunC,uSkyC; uniform sampler2D uShade; uniform float uDark;
        void main(){ float l=1.; if(uDark>.5 && vS.x>0. && vS.x<1. && vS.y>0. && vS.y<1.) l=step(vS.z-.003,dot(texture2D(uShade,vS.xy),vec4(1.,1./256.,1./65536.,1./16777216.)*(255./256.))); gl_FragColor=vec4(vC*(uSkyC*.75+uSunC*l*(.95+.5*vL)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` });
    this.m = new THREE.InstancedMesh(patch(), m, 260); this.m.frustumCulled = false; this.m.count = 0; scene.add(this.m); this.at = new THREE.Matrix4(); this.list = [];
  }
  load(list) { this.list = list; } // [x, z, half width, half depth, ground height, tile]
  step(eye, far, sun) {
    const u = this.m.material.uniforms; u.uFar.value = far; u.uEye.value.copy(eye); const s = sun.castShadow && sun.shadow.map; u.uDark.value = s ? 1 : 0; if (s) { u.uShade.value = sun.shadow.map.texture; u.uShadeM.value.copy(sun.shadow.matrix); }
    let n = 0; if (far > 0) for (const p of this.list) { if (p[5]?.state) continue; if (Math.hypot(p[0] - eye.x, p[1] - eye.z) > far + 4 || n >= 260) continue; this.m.setMatrixAt(n++, this.at.makeScale(p[2] * 2 / P, 1, p[3] * 2 / P).setPosition(p[0], p[4], p[1])); } this.m.count = n; this.m.visible = n > 0; this.m.instanceMatrix.needsUpdate = true;
  }
}
