// Particle simulation on the graphics chip: thousands of grains of dust and embers, each with its own position and speed
// kept in a texture. They drift in swirling currents, get blown aside and dragged along by passing ships, and light up
// in the glow of the engines. Positions are kept relative to the camera, so phones without full precision stay exact.
import * as THREE from '../three.js';
import { FullScreenQuad } from '../../vendor/addons/postprocessing/Pass.js';

const SHIPS = 5, BOX = 150, f1 = (x) => (x * BOX).toFixed(1); // a number as the shader language wants it
export class Dust {
  constructor(renderer, side = 64) {
    this.side = side; this.renderer = renderer; this.first = true;
    const n = side * side, rt = () => new THREE.WebGLRenderTarget(side, side, { count: 2, type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.a = rt(); this.b = rt();
    const U = this.u = {
      tPos: { value: null }, tVel: { value: null }, uShift: { value: new THREE.Vector3() }, uDt: { value: 0 }, uTime: { value: 0 }, uFirst: { value: 1 }, uAhead: { value: new THREE.Vector3() },
      uShip: { value: Array.from({ length: SHIPS }, () => new THREE.Vector4()) }, uShipV: { value: Array.from({ length: SHIPS }, () => new THREE.Vector4()) }, uN: { value: 0 },
    };
    this.sim = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms: U, depthTest: false, depthWrite: false,
      vertexShader: 'in vec3 position; void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `precision highp float; precision highp sampler2D;
        layout(location = 0) out vec4 oPos; layout(location = 1) out vec4 oVel;
        uniform sampler2D tPos, tVel; uniform vec3 uShift, uAhead; uniform float uDt, uTime, uFirst; uniform vec4 uShip[${SHIPS}], uShipV[${SHIPS}]; uniform int uN;
        vec3 h(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
        vec3 curl(vec3 p){ return vec3(cos(p.y * 1.3 + uTime * 0.4) - sin(p.z * 1.1), cos(p.z * 1.2 - uTime * 0.3) - sin(p.x * 1.4), cos(p.x * 1.1 + uTime * 0.2) - sin(p.y * 1.5)); }
        void main(){
          ivec2 c = ivec2(gl_FragCoord.xy); vec4 p = texelFetch(tPos, c, 0), v = texelFetch(tVel, c, 0); vec3 r = h(vec2(c) + fract(uTime) * 61.0);
          if (uFirst > 0.5) { p = vec4((r - 0.5) * ${f1(1)}, 1.0); v = vec4(0.0); }
          p.xyz -= uShift; p.w -= uDt * 0.12;
          vec3 f = curl(p.xyz * 0.05) * 2.4 + curl(p.zxy * 0.17) * 1.6 - v.xyz * 1.5; float heat = v.w * exp(-uDt * 1.8);
          for (int i = 0; i < ${SHIPS}; i++){ if (i >= uN) break;
            vec3 d = p.xyz - uShip[i].xyz, dir = uShipV[i].xyz; float along = dot(d, dir), sp = uShipV[i].w;
            vec3 off = d - dir * along; float q = length(off) + 0.01, behind = smoothstep(4.0, -2.0, along) * smoothstep(-46.0, -6.0, along);
            float near = exp(-q * q / 30.0) * behind * sp;
            f += (off / q * 26.0 + cross(dir, off / q) * 34.0 + dir * 30.0) * near; heat = max(heat, near * uShip[i].w); }
          v.xyz += f * uDt; p.xyz += v.xyz * uDt;
          vec3 e = abs(p.xyz - uAhead * ${f1(0.3)});
          if (p.w <= 0.0 || max(e.x, max(e.y, e.z)) > ${f1(0.5)}) { p = vec4((r - 0.5) * ${f1(1)} + uAhead * ${f1(0.3)}, 0.6 + 0.4 * r.x); v = vec4(0.0); heat = 0.0; }
          oPos = p; oVel = vec4(v.xyz, heat); }`,
    });
    this.quad = new FullScreenQuad(this.sim);
    const g = new THREE.BufferGeometry(), id = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { id[i * 3] = i % side; id[i * 3 + 1] = Math.floor(i / side); id[i * 3 + 2] = (i * 0.618) % 1; }
    g.setAttribute('position', new THREE.BufferAttribute(id, 3));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tPos: { value: null }, tVel: { value: null }, uCam: { value: new THREE.Vector3() }, uScale: { value: 600 }, uTint: { value: new THREE.Color(1, 1, 1) }, uGlow: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: `uniform highp sampler2D tPos, tVel; uniform vec3 uCam, uTint, uGlow; uniform float uScale; varying vec3 vC;
        void main(){ ivec2 c = ivec2(position.xy); vec4 p = texelFetch(tPos, c, 0), v = texelFetch(tVel, c, 0); vec4 mv = viewMatrix * vec4(p.xyz + uCam, 1.0); float d = max(-mv.z, 0.2);
          float a = smoothstep(${f1(0.62)}, 12.0, d) * smoothstep(0.6, 3.0, d) * min(p.w * 6.0, 1.0);
          vC = (uTint * (0.25 + position.z * 0.75) + uGlow * v.w * 5.0) * a; gl_Position = projectionMatrix * mv;
          float s = (0.035 + 0.06 * position.z * position.z + 0.07 * v.w) * uScale / d; vC *= min(1.0, s * s); gl_PointSize = clamp(s, 1.0, 22.0); }`,
      fragmentShader: 'varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vC * (1.0 - smoothstep(0.08, 0.5, r)), 1.0); }',
      blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false,
    });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 3;
    this.last = new THREE.Vector3();
  }
  // ships = [{ pos, dir, speed (0..1), power }], nearest first.
  update(dt, time, camera, viewScale, ships) {
    const u = this.u, cam = camera.position, r = this.renderer, jump = this.last.distanceToSquared(cam) > 60 * 60;
    u.uShift.value.subVectors(cam, this.last); this.last.copy(cam); u.uFirst.value = this.first || jump ? 1 : 0; this.first = false;
    u.uDt.value = Math.min(dt, 0.05); u.uTime.value = time; camera.getWorldDirection(u.uAhead.value);
    const n = Math.min(SHIPS, ships.length); u.uN.value = n;
    for (let i = 0; i < n; i++) { const s = ships[i]; u.uShip.value[i].set(s.pos.x - cam.x, s.pos.y - cam.y, s.pos.z - cam.z, s.power); u.uShipV.value[i].set(s.dir.x, s.dir.y, s.dir.z, s.speed); }
    u.tPos.value = this.a.textures[0]; u.tVel.value = this.a.textures[1];
    const old = r.getRenderTarget(); r.setRenderTarget(this.b); this.quad.render(r); r.setRenderTarget(old);
    const t = this.a; this.a = this.b; this.b = t;
    const m = this.mat.uniforms; m.tPos.value = this.a.textures[0]; m.tVel.value = this.a.textures[1]; m.uCam.value.copy(cam); m.uScale.value = viewScale;
  }
  dispose() { this.a.dispose(); this.b.dispose(); this.sim.dispose(); this.mat.dispose(); this.points.geometry.dispose(); this.quad.dispose(); }
}
