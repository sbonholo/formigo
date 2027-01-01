// Small things in the wind: leaves, paper, dust and spray. Each one is pushed every frame by the air speed of a whirlwind:
// round fastest at the edge of the funnel and slower further out (the Burgers-Rott vortex), inward near the ground, up inside.
import * as THREE from '../three.js';
import { U } from '../materials.js';

const MAX = 700, KINDS = { city: [['#7d9a3c', 0], ['#c98a35', 0], ['#a8442e', 0], ['#f3efe2', 1], ['#d9c7a0', 2], ['#cdbfa6', 2]], beach: [['#f0d9a8', 2], ['#e6c98e', 2], ['#f6e6c2', 2], ['#6f9a3c', 0], ['#f3efe2', 1]], ocean: [['#eefaff', 2], ['#cfeaf2', 2], ['#ffffff', 2], ['#9fd6e6', 2]] };
export class Swirl {
  constructor(scene) {
    const g = new THREE.PlaneGeometry(1, 1); g.setAttribute('kind', new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1));
    this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uSunC: U.uSunC, uSkyC: U.uSkyC, uSun: U.uSun },
      vertexShader: `attribute float kind; varying vec2 q; varying vec3 c; varying float k, l; uniform vec3 uSun; void main(){ q=uv*2.-1.; k=kind; c=vec3(1.);
        #ifdef USE_INSTANCING_COLOR
        c=instanceColor;
        #endif
        vec4 w; if(kind>1.5){ w=instanceMatrix*vec4(0.,0.,0.,1.); w=viewMatrix*w; w.xy+=position.xy*length(instanceMatrix[0].xyz); l=.7; } else { vec3 n=normalize(mat3(instanceMatrix)*vec3(0.,0.,1.)); l=abs(dot(n,uSun)); w=viewMatrix*instanceMatrix*vec4(position,1.); } gl_Position=projectionMatrix*w; }`,
      fragmentShader: `varying vec2 q; varying vec3 c; varying float k, l; uniform vec3 uSunC,uSkyC; void main(){ float a; if(k>1.5) a=smoothstep(1.,.1,length(q))*.75; else if(k>.5) a=1.; else { float w=(1.-q.y*q.y)*.62; if(abs(q.x)>w) discard; a=1.; } gl_FragColor=vec4(c*(uSkyC*.6+uSunC*(.25+.75*l)),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` }), MAX);
    this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.count = 0; scene.add(this.m); const w = new THREE.Color('#fff'); for (let i = 0; i < MAX; i++) this.m.setColorAt(i, w);
    this.p = []; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.S = new THREE.Vector3(); this.V = new THREE.Vector3();
  }
  load(key) { this.kinds = KINDS[key]; this.p.length = 0; }
  // list: tornadoes [{x, z, show}], the first one gets most of the bits
  step(dt, list, want, base) {
    let pullAll = 0; const P = this.p; while (P.length < want) P.push({ e: null, t: 9 }); P.length = Math.min(P.length, want); const k = this.m.geometry.attributes.kind; let n = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; p.t += dt; let e = p.e;
      if (!e || e.dead || p.t > p.d || p.y > e.show * 1.5) { e = p.e = list[i % 5 < 3 ? 0 : i % Math.max(1, list.length)]; if (!e) continue; const a = Math.random() * 6.283, r = e.show * (0.9 + Math.random() * 1.5), q = this.kinds[i % this.kinds.length]; p.x = e.x + Math.cos(a) * r; p.z = e.z + Math.sin(a) * r; p.y = Math.random() * 0.2 * e.show; p.vx = p.vz = p.vy = 0; p.t = 0; p.d = 1.6 + Math.random() * 2.6; p.q = q; p.s = (q[1] === 2 ? 0.035 : 0.05 + Math.random() * 0.045) * Math.max(0.5, e.show ** 0.8 * 0.6); p.r = Math.random() * 9; p.lift = 0.5 + Math.random(); }
      const R = e.show, dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 0.01, core = R * (0.45 + 0.35 * p.y / R), q = d / core, turn = R * 9 * (1 - Math.exp(-1.26 * q * q)) / q * 0.72, pull = -R * 1.9 * Math.min(1, q - 0.55) * Math.exp(-p.y / R), up = R * 2.1 * p.lift * Math.exp(-q * q * 0.55);
      const back = -R * 3.2 * Math.max(0, Math.min(1, (q - 1.7) * 0.8)); pullAll = pull + back;
      const tx = -dz / d * turn + dx / d * pullAll + (e.vx || 0) * 0.9, tz = dx / d * turn + dz / d * pullAll + (e.vz || 0) * 0.9, f = 1 - Math.exp(-dt * 5); p.vx += (tx - p.vx) * f; p.vz += (tz - p.vz) * f; p.vy += (up - 0.5 - p.vy) * f; p.x += p.vx * dt; p.z += p.vz * dt; p.y = Math.max(0.05, p.y + p.vy * dt);
      const s = p.s * Math.min(1, p.t * 4, (p.d - p.t) * 3); if (s <= 0) continue; this.Q.setFromEuler(this.E.set(p.r + p.t * 7, p.r * 2 + p.t * 5, p.t * 3)); this.M.compose(this.V.set(p.x, base(p.x, p.z) + p.y, p.z), this.Q, this.S.setScalar(s * 2)); this.m.setMatrixAt(n, this.M); this.m.setColorAt(n, (this.c ||= new THREE.Color()).set(p.q[0])); k.array[n++] = p.q[1];
    }
    this.m.count = n; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; k.needsUpdate = true;
  }
}
