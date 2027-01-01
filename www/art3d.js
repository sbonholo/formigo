/* Formigo 2: shapes, colours and small helpers shared by the 3D quests (quests.js) and the 3D nest (nest3d.js). No picture files: everything is made here. */
import * as T from './three.module.min.js';

const { sin, cos, PI, hypot, min, max, abs, atan2, floor, sqrt } = Math, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), angd = (a, b) => ((a - b + PI) % TAU + TAU) % TAU - PI;
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = Math.random, rr = (a, b) => a + R() * (b - a);
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
const U = { time: { value: 0 }, hero: { value: V() }, wind: { value: 1 } };

/* ===== Shapes: several simple solids joined into one, each with its own colour. leg = [step phase, how far down the leg] makes legs walk in the shader ===== */
const C = new T.Color();
function merge(parts) {
  let n = 0, m = 0; for (const p of parts) { n += p.g.attributes.position.count; m += p.g.index.count; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), leg = new Float32Array(n * 2), idx = n > 65535 ? new Uint32Array(m) : new Uint16Array(m);
  let o = 0, q = 0; const v = V(), nm = new T.Matrix3();
  for (const p of parts) {
    const g = p.g, P = g.attributes.position, N = g.attributes.normal, M = p.m; if (M) nm.getNormalMatrix(M);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const c = typeof p.c === 'function' ? p.c(v.x, v.y, v.z) : p.c; C.set(c); if (p.k) C.multiplyScalar(p.k(v));
      if (M) v.applyMatrix4(M); v.toArray(pos, (o + i) * 3); C.toArray(col, (o + i) * 3);
      if (p.leg) { leg[(o + i) * 2] = p.leg[0]; leg[(o + i) * 2 + 1] = p.leg[1] + (p.leg[2] - p.leg[1]) * clamp(P.getY(i) / p.len + .5, 0, 1); }
      v.fromBufferAttribute(N, i); if (M) v.applyMatrix3(nm).normalize(); v.toArray(nor, (o + i) * 3);
    }
    const I = g.index; for (let i = 0; i < I.count; i++) idx[q++] = I.getX(i) + o; o += P.count;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('leg', new T.BufferAttribute(leg, 2)); g.setIndex(new T.BufferAttribute(idx, 1)); return g;
}
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz));
const ball = (x, y, z, a, b, c, col, o = {}) => ({ g: new T.SphereGeometry(1, o.w || 14, o.h || 10), m: M4(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, a, b, c), c: col, k: o.k });
function tube(a, b, r0, r1, col, o = {}) { // a cylinder from a to b, thickness r0 at a and r1 at b
  const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(), g = new T.CylinderGeometry(r1, r0, L, o.s || 6, o.hs || 1, !o.cap);
  const m = new T.Matrix4().compose(A.add(B).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(UP, d.normalize()), V(1, 1, 1)); return { g, m, c: col, leg: o.leg, len: L };
}
const dark = (hex, k) => '#' + C.set(hex).multiplyScalar(k).getHexString(), mixc = (a, b, t) => '#' + C.set(a).lerp(new T.Color(b), t).getHexString();

/* One material for nearly everything: soft light, a bright edge, an optional shiny spot, walking legs and wind */
function paint(o = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: o.double ? T.DoubleSide : T.FrontSide, transparent: !!o.transparent, opacity: o.opacity == null ? 1 : o.opacity });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.time; s.uniforms.uHero = U.hero; s.uniforms.uW = U.wind;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uT,uW;uniform vec3 uHero;${o.legs ? 'attribute vec2 leg;attribute vec4 anim;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
${o.legs ? `float ph=anim.x+leg.x,lw=leg.y;transformed.z+=sin(ph)*.34*lw*anim.y;transformed.y+=max(0.,cos(ph))*.26*lw*anim.y;
if(lw<.01){transformed.y+=sin(anim.x*2.)*.035*anim.y;if(position.z>.3)transformed.y+=anim.z*(position.z-.3)*.55;if(position.z<-.3)transformed.x+=sin(anim.x+uT*2.)*.05*(-position.z-.3);}` : ''}
${o.wind ? `{vec4 wp=instanceMatrix*vec4(0.,0.,0.,1.);float h=position.y;float near=smoothstep(11.,4.,abs(wp.x-uHero.x))*smoothstep(${(o.cut || 1).toFixed(1)},${((o.cut || 1) + 2.5).toFixed(1)},wp.z-uHero.z);transformed.y*=1.-near*.82;
float sw=sin(uT*1.3+wp.x*.35+wp.z*.27)*.12+sin(uT*2.9+wp.x*.9)*.04;transformed.x+=sw*h*h*uW;vec2 aw=wp.xz-uHero.xz;float dd=length(aw);transformed.xz+=normalize(aw+.001)*smoothstep(2.2,.6,dd)*h*.5;}` : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{vec3 nv=normalize(normal),vv=normalize(vViewPosition);float rim=pow(1.-clamp(dot(nv,vv),0.,1.),3.);outgoingLight+=rim*${(o.rim == null ? .16 : o.rim).toFixed(2)}*vec3(1.,.95,.72);
${o.gloss ? `float sp=dot(nv,normalize(vec3(.35,.85,.45)+vv*.55));outgoingLight+=smoothstep(.955,.985,sp)*${o.gloss.toFixed(2)};` : ''}}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => JSON.stringify(o); return m;
}

/* ===== Ants ===== */
/* Hats for the scout and the queen (Dress up). y = top of the head, z = its middle, k = size */
const HATS = ['crown', 'flower', 'acorn', 'party', 'straw', 'toadstool'];
function hatParts(id, y, z, k = 1) {
  const p = [], B = (X, Y, Z, a, b, c, col, o) => p.push(ball(X * k, y + Y * k, z + Z * k, a * k, b * k, c * k, col, o)), C0 = (Y, r1, r0, h, col, s = 14) => p.push({ g: new T.CylinderGeometry(r1 * k, r0 * k, h * k, s, 1), m: M4(0, y + Y * k, z), c: col });
  if (id === 'crown') { C0(.1, .3, .27, .22, '#ffc83a'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; p.push(tube([cos(a) * .27 * k, y + .18 * k, z + sin(a) * .27 * k], [cos(a) * .34 * k, y + .48 * k, z + sin(a) * .34 * k], .09 * k, .015, '#ffd95e', { s: 5 })); B(cos(a) * .34, .5, sin(a) * .34, .05, .05, .05, i % 2 ? '#ff5a7a' : '#5ad0ff', { w: 6, h: 5 }); } }
  if (id === 'flower') { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; B(cos(a) * .3, .12, sin(a) * .3, .22, .05, .14, '#ff8fc0', { ry: -a, w: 8, h: 5 }); } B(0, .15, 0, .15, .1, .15, '#ffd95e', { w: 8, h: 6 }); }
  if (id === 'acorn') { B(0, .02, 0, .42, .26, .42, (x, y, z) => sin(atan2(z, x) * 9 + y * 14) * sin(atan2(z, x) * 9 - y * 14) > 0 ? '#7a4f2a' : '#a8763f', { w: 18, h: 10 }); p.push(tube([0, y + .22 * k, z], [.06 * k, y + .46 * k, z - .04 * k], .05 * k, .04 * k, '#6a4422', { s: 6 })); }
  if (id === 'party') { p.push({ g: new T.CylinderGeometry(.015 * k, .29 * k, .66 * k, 16, 6), m: M4(0, y + .34 * k, z, -.1), c: (x, Y) => ((Y / k * 7 + 20) % 2) < 1 ? '#ff5a7a' : '#5ad0ff' }); B(0, .7, -.07, .1, .1, .1, '#fff3a0', { w: 8, h: 6 }); }
  if (id === 'straw') { C0(.04, .6, .62, .04, '#e9c46a', 20); B(0, .1, 0, .34, .26, .34, '#f0d080', { w: 16, h: 8 }); C0(.1, .345, .35, .08, '#e5484d', 18); }
  if (id === 'toadstool') { p.push({ g: new T.SphereGeometry(.5 * k, 18, 8, 0, TAU, 0, PI / 2), m: M4(0, y + .02 * k, z, 0, 0, 0, 1, .82, 1), c: '#e0402c' }); for (const [a, e] of [[0, 1.3], [1.2, .5], [2.5, .7], [3.8, .45], [5, .75]]) B(cos(a) * cos(e) * .48, .03 + sin(e) * .4, sin(a) * cos(e) * .48, .09, .06, .09, '#fff6e0', { w: 7, h: 5 }); }
  return p;
}
function antGeo(sp, leaf, hat) {
  const b = sp.body, d = sp.dark, g = sp.gaster || sp.body, p = [], lg = mixc(d, b, .25);
  p.push(ball(0, .62, -.98, .46, .42, .62, (x, y, z) => mixc(g, d, .5 + .5 * sin(z * 9 + 1) > .78 ? .55 : .05), { w: 16, h: 14 }), ball(0, .58, -.34, .13, .17, .15, d, { w: 8, h: 6 }), ball(0, .6, .1, .27, .27, .42, b), ball(0, .74, .8, .4, .36, .4, b, { w: 16, h: 12 }));
  for (const s of [-1, 1]) {
    p.push(ball(s * .3, .84, .98, .13, .15, .12, '#1b1210', { w: 10, h: 8 }), ball(s * .335, .9, 1.075, .045, .05, .03, '#ffffff', { w: 6, h: 5 }));
    p.push(tube([s * .14, 1.02, .98], [s * .3, 1.42, 1.18], .045, .035, d), tube([s * .3, 1.42, 1.18], [s * .44, 1.3, 1.66], .035, .03, d), ball(s * .44, 1.3, 1.68, .055, .055, .07, d, { w: 6, h: 5 }));
    p.push(tube([s * .16, .6, 1.1], [s * .2, .54, 1.4], .07, .055, d), tube([s * .2, .54, 1.4], [s * .05, .52, 1.52], .055, .012, d));
    [[.34, .78, .9, 0], [.08, .98, .05, PI], [-.14, .86, -.85, 0]].forEach(([z, kx, fz, ph], i) => {
      const f = ph + (s > 0 ? PI : 0), hip = [s * .2, .56, z], knee = [s * kx * .72, .98, z + (fz - z) * .45], foot = [s * kx * 1.16, .02, z + (fz - z) * 1.05 + (i === 1 ? 0 : 0)];
      p.push(tube(hip, knee, .075, .055, lg, { leg: [f, 0.02, .45] }), tube(knee, foot, .055, .03, d, { leg: [f, .45, 1] }));
    });
  }
  if (leaf) { // the scout wears a leaf, like the Formigo on the app's icon
    p.push(tube([0, .86, -.05], [0, 1.25, -.5], .05, .04, '#3f7a2e'));
    for (let i = 0; i < 1; i++) { const gl = new T.SphereGeometry(1, 12, 8); p.push({ g: gl, m: M4(0, 1.5, -.72, -.85, 0, 0, .46, .06, .72), c: (x, y, z) => abs(x) < .1 ? '#d8f29a' : abs(((z * 3 + abs(x) * 2) % 1 + 1) % 1) < .18 ? '#b5df62' : '#7cc43a' }); }
  }
  if (hat) p.push(...hatParts(hat, 1.06, .8, 1.06));
  return merge(p);
}
const _m = new T.Matrix4(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _v = V(), _w = V(), _s = V();
class Swarm { // many ants in one draw call
  constructor(scene, geo, cap, mat) { this.cap = cap; this.g = geo; this.m = new T.InstancedMesh(geo, mat || paint({ legs: 1, gloss: .45 }), cap); this.anim = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); geo.setAttribute('anim', this.anim); this.m.castShadow = true; this.m.receiveShadow = true; this.m.frustumCulled = false; this.m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.anim.setUsage(T.DynamicDrawUsage); this.n = 0; scene.add(this.m); }
  begin() { this.n = 0; }
  put(p, q, s, ph, amp, lift) { if (this.n >= this.cap) return; _m.compose(p, q, _s.set(s, s, s)); this.m.setMatrixAt(this.n, _m); this.anim.setXYZW(this.n, ph, amp, lift || 0, 0); this.n++; }
  end() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = true; this.anim.needsUpdate = true; }
}

/* ===== The garden ===== */
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function skyPicture() { // the Formigo jungle: a soft sky, sun, and layers of leafy hills
  const W = 2048, H = 1024, [c, x] = canvas(W, H), r = rng(7), g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#58b6c6'); g.addColorStop(.45, '#a9dcc9'); g.addColorStop(.72, '#e3f0cf'); g.addColorStop(1, '#a9cf9a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const sx = W * .25, sy = H * .36, s = x.createRadialGradient(sx, sy, 10, sx, sy, 420); s.addColorStop(0, 'rgba(255,250,215,1)'); s.addColorStop(.12, 'rgba(255,240,180,.85)'); s.addColorStop(1, 'rgba(255,240,180,0)'); x.fillStyle = s; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 9; i++) { const cx = r() * W, cy = H * (.12 + r() * .3), w = 50 + r() * 60; for (let k = 0; k < 6; k++) { x.beginPath(); x.ellipse(cx + (k - 2.5) * w * .38, cy - (k % 2) * w * .16, w * .34, w * .22, 0, 0, TAU); x.fill(); } }
  const mist = (y0, y1, col, a) => { const q = x.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, col); x.globalAlpha = a; x.fillStyle = q; x.fillRect(0, y0, W, y1 - y0); x.globalAlpha = 1; };
  [['#b4dcc2', .6, 54, 26, 15], ['#8cc4a4', .67, 70, 20, 24], ['#63a583', .75, 92, 15, 38], ['#3f8060', .85, 118, 10, 58]].forEach(([col, y, s, n, w], k) => { x.fillStyle = col; // rows of trunks with leaves above and bushes below, paler the farther they are
    for (let i = 0; i < n; i++) { const X = (i + r() * .8) / n * W, ww = w * (.6 + r() * .7), b = H * y + 50; for (const q of [0, W, -W]) { x.beginPath(); x.moveTo(X + q - ww * 1.3, b); x.quadraticCurveTo(X + q - ww * .5, b - 130, X + q - ww * .42, 0); x.lineTo(X + q + ww * .42, 0); x.quadraticCurveTo(X + q + ww * .5, b - 130, X + q + ww * 1.3, b); x.fill(); } for (let j = 0; j < 9; j++) { const cx = X + (r() - .5) * ww * 9, cy = r() * H * .2 - 20, e = ww * (.9 + r() * 1.3); for (const q of [0, W, -W]) { x.beginPath(); for (let a = 0; a < 7; a++) x.ellipse(cx + q + cos(a / 7 * TAU) * e * .6, cy + sin(a / 7 * TAU) * e * .4, e * .5, e * .28, a / 7 * TAU, 0, TAU); x.fill(); } } }
    for (let X = -s; X < W + s; X += s * .5) { const hh = s * (.5 + .7 * r() + .35 * sin(X / W * TAU * (2 + k) + k)); for (const q of [0, W, -W]) { x.beginPath(); x.ellipse(X + q, H * y + 22, s * .55, hh, 0, 0, TAU); x.fill(); } } x.fillRect(0, H * y + 20, W, H); mist(H * (y - .12), H * (y + .12), '#d9f0d6', .34); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; return t;
}
function dirtPicture() { const [c, x] = canvas(512, 512), r = rng(3); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512); const put = (X, Y, f) => { for (const a of [0, 512, -512]) for (const b of [0, 512, -512]) f(X + a, Y + b); };
  for (let i = 0; i < 500; i++) { const X = r() * 512, Y = r() * 512, s = 6 + r() * 26, k = r() < .5; put(X, Y, (X, Y) => { x.fillStyle = k ? 'rgba(255,255,230,.10)' : 'rgba(40,60,20,.06)'; x.beginPath(); x.arc(X, Y, s, 0, TAU); x.fill(); }); }
  x.lineCap = 'round'; for (let i = 0; i < 900; i++) { const X = r() * 512, Y = r() * 512, l = 5 + r() * 10, a = -PI / 2 + (r() - .5) * 1.1, k = r(); put(X, Y, (X, Y) => { x.strokeStyle = k < .5 ? 'rgba(30,60,20,.16)' : 'rgba(255,255,210,.3)'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + cos(a) * l, Y + sin(a) * l); x.stroke(); }); }
  for (let i = 0; i < 260; i++) { const X = r() * 512, Y = r() * 512, s = 1.5 + r() * 3; put(X, Y, (X, Y) => { x.fillStyle = 'rgba(60,40,20,.22)'; x.beginPath(); x.arc(X, Y + 1, s, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,240,215,.55)'; x.beginPath(); x.arc(X, Y, s * .8, 0, TAU); x.fill(); }); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; }
const hills = (x, z) => sin(x * .11 + 1) * cos(z * .09) * .5 + sin(x * .23 + z * .17) * .25;

class Garden {
  /* open(x,z) -> how far a point is inside the play area (below 0 = outside). road(x,z) -> 0..1 bare earth */
  constructor(scene, o) {
    this.o = o; const S = o.size || 130, SX = this.SX = o.sx || S, SZ = this.SZ = o.sz || S, seg = o.low ? 70 : 120, g = new T.PlaneGeometry(SX, SZ, Math.round(seg * sqrt(SX / SZ)), Math.round(seg * sqrt(SZ / SX))).rotateX(-PI / 2).translate(o.cx || 0, 0, o.cz || 0), P = g.attributes.position, col = new Float32Array(P.count * 3), a = new T.Color(), b = new T.Color();
    this.h = (x, z) => hills(x, z) * (1 - .75 * o.road(x, z)) + 2.2 * sm(0, -14, o.open(x, z)) + (o.bed ? o.bed(x, z) : 0);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, this.h(x, z)); const n = .5 + .5 * sin(x * .31 + sin(z * .2) * 2) * cos(z * .27 + x * .1), rd = o.road(x, z); a.set('#5f8f34').lerp(b.set('#9cc455'), n); a.lerp(b.set('#5a4a2c'), sm(.55, .95, .5 + .5 * sin(x * .17 + 2) * cos(z * .13 + x * .05)) * .45); a.lerp(b.set('#b9855230'.slice(0, 7)), rd * .95); a.lerp(b.set('#3c6a2c'), sm(-1, -10, o.open(x, z)) * .8); if (o.tint) o.tint(a, x, z, b); a.toArray(col, i * 3); }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals(); const F = this.F = flora(), tx = F.flT.clone(); tx.needsUpdate = true; tx.repeat.set(SX / 9, SZ / 9); tx.anisotropy = 4;
    const ground = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, map: tx })); ground.receiveShadow = true; scene.add(ground);
    const sky = new T.Mesh(new T.CylinderGeometry(150, 150, 190, 40, 1, true), new T.MeshBasicMaterial({ map: skyPicture(), side: T.BackSide, fog: false, depthWrite: false })); sky.position.set(o.cx || 0, 30, o.cz || 0); sky.renderOrder = -1; scene.add(sky); this.sky = sky; scene.background = new T.Color('#58b6c6');
    this.grass(scene); this.trees(scene); this.bits(scene);
  }
  slices(list, f) { if (this.SZ <= 200) { f(list, false); return; } const m = new Map(); for (const q of list) { const k = floor(q[1] / 48); if (!m.has(k)) m.set(k, []); m.get(k).push(q); } for (const l of m.values()) f(l, true); }
  place(n, seed, f, tries = 30) { const r = rng(seed), o = this.o, Sx = this.SX * .94, Sz = this.SZ * .94, out = []; n = Math.round(n * (o.more || 1)); for (let i = 0; i < n; i++) for (let k = 0; k < tries; k++) { const x = (r() - .5) * Sx + (o.cx || 0), z = (r() - .5) * Sz + (o.cz || 0), d = o.open(x, z); if (!f(d, r, x, z)) continue; out.push([x, z, d, r()]); break; } return out; }
  grass(scene) {
    const k = this.o.low ? .5 : 1, O = this.o, { tuft, fern, broad } = this.F, low = (x, z) => O.front && O.front(x, z); const put = (geo, all, mat, f) => this.slices(all, (list, cull) => { if (!list.length) return; const im = new T.InstancedMesh(geo, mat, list.length), r = rng(list.length + 5); list.forEach(([x, z, d, q], i) => { const [w, h, c] = f(d, q, r, low(x, z)); im.setMatrixAt(i, M4(x, this.h(x, z) - .08, z, 0, r() * TAU, (r() - .5) * .2, w, h, w)); im.setColorAt(i, C.set(c)); }); im.receiveShadow = true; if (cull) { im.computeBoundingSphere(); im.boundingSphere.radius += 3; } else im.frustumCulled = false; scene.add(im); });
    const G = ['#ffffff', '#e2f2bc', '#cfe6a4', '#fff6bc'], sp = this.place(620 * k | 0, 21, (d, r) => d < -.2 && r() < sm(-36, -1, d) + .05).concat(this.place(210 * k | 0, 22, (d, r, x, z) => d > .4 && O.road(x, z) < .15 && r() < .55));
    put(tuft, sp, paint({ double: 1, wind: 1, rim: 0, cut: 1 }), (d, q, r, f) => { const t = d > 0 ? .8 + q * 1 : f ? .9 + q * .9 : 2.2 + q * 3.2 + min(2.4, -d * .1); return [d > 0 ? 1.5 + q : 2.6 + q * 2.4, t, G[q * 4 | 0]]; });
    put(fern, this.place(64 * k | 0, 23, (d, r, x, z) => d < -1.2 && d > -30 && !low(x, z)), paint({ double: 1, wind: 1, rim: 0, cut: 1 }), (d, q) => [3.4 + q * 2.6 + min(3, -d * .12), 3 + q * 2.4 + min(3, -d * .12), ['#ffffff', '#d6efc4', '#eaffcf'][q * 3 | 0]]);
    put(broad, this.place(34 * k | 0, 24, (d, r, x, z) => d < -2 && d > -24 && !low(x, z)), paint({ double: 1, wind: 1, rim: 0, cut: 1 }), (d, q) => [4 + q * 3, 4 + q * 3.4, ['#ffffff', '#d4f0c8', '#fff6c0'][q * 3 | 0]]);
  }
  trees(scene) { // to an ant, a tree is a tower
    const r = rng(11), o = this.o, { trunk, bark, crown, cap } = this.F, L = [], M = bark.clone(), at = [], long = this.SZ > this.SX * 1.6; M.map.repeat.set(1, 1); if (long) for (let z = -this.SZ * .47; z < this.SZ * .47; z += 21) for (const s of [-1, 1]) at.push([(o.cx || 0) + s * (19 + r() * 14), (o.cz || 0) + z + r() * 12]); else for (let i = 0, n = 17; i < n; i++) { const a = i / n * TAU + r() * .3, d = (o.size || 130) * (.34 + r() * .18); at.push([(o.cx || 0) + cos(a) * d, (o.cz || 0) + sin(a) * d]); }
    const gs = [trunk(3.4, 74, 1), trunk(4.4, 74, 2.3), trunk(2.6, 74, 4)], by = [[], [], []]; at.forEach(([x, z], i) => { if (o.open(x, z) > -8 || o.front && o.front(x, z)) return; by[i % 3].push(M4(x, this.h(x, z) - 1, z, 0, r() * TAU, 0, .8 + r() * .6, 1, .8 + r() * .6)); for (let k = 0; k < 6; k++) L.push([x + (r() - .5) * 30, 40 + r() * 20, z + (r() - .5) * 30, 9 + r() * 7]); });
    by.forEach((l, i) => { if (!l.length) return; const m = new T.InstancedMesh(gs[i], M, l.length); l.forEach((q, k) => m.setMatrixAt(k, q)); m.frustumCulled = false; scene.add(m); });
    if (L.length) { const m = new T.InstancedMesh(crown, paint({ double: 1, rim: 0 }), L.length); L.forEach(([x, y, z, s], k) => { m.setMatrixAt(k, M4(x, y, z, 0, r() * TAU, 0, s, s * .8, s)); m.setColorAt(k, C.set(['#ffffff', '#cfe8bc', '#b0d8a8'][k % 3])); }); m.frustumCulled = false; scene.add(m); }
  }
  bits(scene) {
    const add = (parts, all, scl, o = {}) => { if (this.o.front) all = all.filter(([x, z]) => !this.o.front(x, z)); const geo = merge(parts), mat = paint(o.mat || {}); this.slices(all, list => { if (!list.length) return; const im = new T.InstancedMesh(geo, mat, list.length), r = rng(list.length + 9); list.forEach(([x, z, d, q], i) => { const s = scl(d, q); im.setMatrixAt(i, M4(x, this.h(x, z) + (o.y || 0) * s, z, o.tilt ? (r() - .5) * o.tilt : 0, r() * TAU, o.tilt ? (r() - .5) * o.tilt : 0, s)); }); im.castShadow = !o.flat; im.receiveShadow = true; scene.add(im); }); };
    const k = this.o.low ? .6 : 1, N = n => n * k | 0, out = d => d < -1, O = this.o;
    const shroom = (c1, c2) => [tube([0, -.2, 0], [0, 1.5, 0], .34, .26, '#f6e7cb', { s: 10 }), { g: new T.SphereGeometry(1, 18, 8, 0, TAU, 0, PI / 2), m: M4(0, 1.35, 0, 0, 0, 0, 1.15, .95, 1.15), c: c1 }, { g: new T.CircleGeometry(1.12, 18).rotateX(PI / 2), m: M4(0, 1.37, 0), c: '#f1dcb4' }, ...[[0, 1, 0], [.62, .74, .2], [-.3, .74, .62], [-.6, .7, -.35], [.25, .74, -.66], [.1, .8, .55]].map(([a, b, c]) => ball(a * 1.05, 1.35 + b * .93, c * 1.05, .17, .09, .17, c2, { w: 8, h: 5 }))];
    add(shroom('#e0492f', '#fff4dc'), this.place(N(26), 31, (d, r) => d < -.5 && d > -12), (d, q) => 1 + q * 2.2, { tilt: .2 });
    add(shroom('#f2a83b', '#fff4dc'), this.place(N(18), 32, (d, r) => d < -.3 && d > -9), (d, q) => .6 + q * 1.1, { tilt: .3 });
    add([ball(0, .25, 0, .8, .55, .65, (x, y) => mixc('#8f8a80', '#d8d2c2', .5 + .5 * y), { w: 10, h: 7 })], this.place(N(110), 33, (d, r, x, z) => d < .6 && d > -5 && r() < .8), (d, q) => .35 + q * 1.5, { tilt: .6 });
    add([0, 1, 2].map(i => ball(cos(i * TAU / 3) * .62, 1.1, sin(i * TAU / 3) * .62, .58, .07, .58, (x, y, z) => hypot(x, z) < .45 ? '#8ad06a' : '#3f9a48', { w: 10, h: 3 })).concat([tube([0, -.1, 0], [0, 1.1, 0], .06, .05, '#4f9a45')]), this.place(N(190), 34, (d, r) => d < 1.2 && d > -14), (d, q) => d > 0 ? .5 + q * .4 : .9 + q * 1.3, { tilt: .25 });
    const daisy = (c, mid, h) => [tube([0, -.2, 0], [0, h, 0], .07, .05, '#4f9a45'), ball(0, h + .06, 0, .28, .17, .28, mid, { w: 10, h: 6 }), ...Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU; return ball(cos(a) * .55, h, sin(a) * .55, .34, .05, .17, c, { ry: -a, w: 6, h: 3 }); }), ball(.4, h * .4, 0, .42, .05, .16, '#5cae4a', { rz: .4, w: 8, h: 5 })];
    add(daisy('#ffffff', '#f7c53a', 3), this.place(N(46), 35, d => d < -.6 && d > -14), (d, q) => .9 + q * 1.1, { tilt: .25 });
    add(daisy('#ff8fb8', '#ffe27a', 2.4), this.place(N(40), 36, d => d < -.4 && d > -12), (d, q) => .8 + q, { tilt: .3 });
    add(daisy('#8fb4ff', '#fff0a8', 1.8), this.place(N(40), 37, d => d < 0 && d > -10), (d, q) => .7 + q * .8, { tilt: .3 });
    const fern = null; for (let j = 0; j < 0; j++) { const a = j / 7 * TAU; for (let i = 0; i < 9; i++) { const t = i / 9, d = t * 3.6, y = 2.6 * sin(t * 2.3) + .2, s = .75 * (1 - t) + .12; fern.push(ball(cos(a) * d, y, sin(a) * d, .24, .05, s, i % 2 ? '#3f8f45' : '#57a84d', { ry: -a, w: 5, h: 3 })); } }
    add([ball(0, .1, 0, 1.3, .06, .7, (x, y, z) => abs(z) < .06 ? '#f0c987' : mixc('#c77f35', '#e0a24a', .5 + .5 * sin(x * 9)), { w: 14, h: 5 })], this.place(N(46), 39, (d, r, x, z) => d > .3 && O.road(x, z) < .9 && r() < .6), (d, q) => .5 + q * .6, { tilt: .25, flat: 1, y: .1 });
  }
}

/* ===== Sparks, dust, rings and words in the air ===== */
class Puffs {
  constructor(scene, cap = 260) { this.cap = cap; const g = new T.BufferGeometry(); this.p = new Float32Array(cap * 3); this.c = new Float32Array(cap * 4); this.s = new Float32Array(cap); g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('col', new T.BufferAttribute(this.c, 4)); g.setAttribute('size', new T.BufferAttribute(this.s, 1));
    this.m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 1 } }, vertexShader: 'attribute vec4 col;attribute float size;varying vec4 vC;uniform float px;void main(){vC=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=size*px/-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.75,d)*vC.a;if(a<.02)discard;gl_FragColor=vec4(mix(vC.rgb,vec3(1.),smoothstep(.55,0.,length(gl_PointCoord-vec2(.38,.34)))*.55),a);\n#include <colorspace_fragment>\n}' })); this.m.frustumCulled = false; scene.add(this.m); this.a = []; }
  add(x, y, z, vx, vy, vz, life, size, col, g = 0) { if (this.a.length >= this.cap) this.a.shift(); this.a.push({ x, y, z, vx, vy, vz, t: 0, life, size, c: new T.Color(col), g }); }
  burst(p, n, cols, v = 4, up = 4, size = .5) { for (let i = 0; i < n; i++) { const a = R() * TAU, q = rr(.3, 1) * v; this.add(p.x, p.y, p.z, cos(a) * q, rr(.3, 1) * up, sin(a) * q, rr(.45, .95), size * rr(.6, 1.3), cols[i % cols.length], 9); } }
  dust(p, n = 4, s = .8) { for (let i = 0; i < n; i++) this.add(p.x + rr(-.3, .3), p.y + .2, p.z + rr(-.3, .3), rr(-1, 1), rr(.4, 1.2), rr(-1, 1), rr(.4, .7), s * rr(.6, 1.2), '#e6c79a', 0); }
  tick(dt) { let i = 0; for (const q of this.a) { q.t += dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; } this.a = this.a.filter(q => q.t < q.life); for (const q of this.a) { const k = q.t / q.life; this.p.set([q.x, q.y, q.z], i * 3); this.c.set([q.c.r, q.c.g, q.c.b, k < .6 ? 1 : (1 - k) / .4], i * 4); this.s[i] = q.size * (1 - k * .45); i++; } const g = this.m.geometry; g.setDrawRange(0, i); for (const n of ['position', 'col', 'size']) g.attributes[n].needsUpdate = true; }
}
function ringMesh(col, r0 = .82, op = .9) { const m = new T.Mesh(new T.RingGeometry(r0, 1, 40).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); m.renderOrder = 2; return m; }
class Sign { // a round label over a thing: how many ants it needs
  constructor(scene) { const [c, x] = canvas(256, 128); this.c = c; this.x = x; this.t = new T.CanvasTexture(c); this.t.colorSpace = T.SRGBColorSpace; this.m = new T.Sprite(new T.SpriteMaterial({ map: this.t, transparent: true, depthTest: false })); this.m.scale.set(3, 1.5, 1); this.m.renderOrder = 9; scene.add(this.m); this.k = ''; }
  set(txt, col, fill) { const k = txt + col + (fill == null ? '' : fill.toFixed(2)); if (k === this.k) return; this.k = k; const x = this.x; x.clearRect(0, 0, 256, 128); const rb = (a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); }; x.fillStyle = 'rgba(16,42,28,.92)'; rb(28, 22, 200, 84, 42); x.fill(); if (fill != null) { x.save(); rb(28, 22, 200, 84, 42); x.clip(); x.fillStyle = col; x.fillRect(28, 22, 200 * clamp(fill, 0, 1), 84); x.restore(); } x.lineWidth = 7; x.strokeStyle = fill != null ? '#fff3dc' : col; rb(28, 22, 200, 84, 42); x.stroke(); x.font = '800 58px "Baloo 2",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff8e6'; x.fillText(txt, 128, 69); this.t.needsUpdate = true; }
}

/* ===== Things in the garden ===== */
const FOOD = {
  seed: { need: 2, r: .8, grow: 2, worth: 6, h: 1.7, make: () => [ball(0, .8, 0, .62, .82, .36, (x, y, z) => abs(((x * 4.2) % 1 + 1) % 1 - .5) < .2 ? '#fff6e0' : '#4a4038', { w: 18, h: 12 })] },
  berry: { need: 3, r: 1, grow: 3, worth: 8, h: 2.1, make: () => [ball(0, .95, 0, 1, .95, 1, (x, y, z) => mixc('#3c4fb8', '#7d92f0', .5 + .5 * y), { w: 18, h: 12 }), ...[0, 1, 2, 3, 4].map(i => ball(cos(i * TAU / 5) * .3, 1.86, sin(i * TAU / 5) * .3, .2, .08, .1, '#2b3680', { ry: -i * TAU / 5, w: 6, h: 4 }))] },
  cookie: { need: 5, r: 1.5, grow: 4, worth: 14, h: 2, make: () => { const r = rng(4), p = [{ g: new T.SphereGeometry(1, 20, 12), m: M4(0, .75, 0, 0, 0, 0, 1.6, .75, 1.35), c: (x, y, z) => mixc('#b9782f', '#eab767', .45 + .35 * y + .25 * sin(x * 13 + z * 17) * sin(z * 11 + y * 9)) }]; for (let i = 0; i < 11; i++) { const a = r() * TAU, d = sqrt(r()) * .95; p.push(ball(cos(a) * d * 1.45, .75 + .72 * sqrt(max(0, 1 - d * d)), sin(a) * d * 1.2, .2, .13, .17, '#4a2412', { w: 8, h: 6 })); } return p; } },
  strawberry: { need: 14, r: 2.5, grow: 0, worth: 48, h: 5.2, make: () => { const g = new T.SphereGeometry(1, 30, 22), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = y > 0 ? 1 : 1 - .5 * (-y) ** 1.7; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } g.computeVertexNormals();
    const p = [{ g, m: M4(0, 2.35, 0, -1.25, 0, .15, 2.25, 2.7, 2.25), c: (x, y, z) => mixc('#d3202e', '#ff5b45', .5 + .5 * y) }], q = new T.Quaternion().setFromEuler(new T.Euler(-1.25, 0, .15)); for (let i = 0; i < 90; i++) { const y = 1 - (i + .5) / 45, a = i * 2.39996, r = sqrt(max(0, 1 - y * y)) * (y > 0 ? 1 : 1 - .5 * (-y) ** 1.7), v = V(cos(a) * r * 2.26, y * 2.72, sin(a) * r * 2.26).applyQuaternion(q); if (y > .9) continue; p.push(ball(v.x, v.y + 2.35, v.z, .1, .1, .1, '#ffe08a', { w: 6, h: 4 })); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, v = V(cos(a) * .95, 2.62, sin(a) * .95).applyQuaternion(q), e = new T.Euler().setFromQuaternion(q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0, -a, -.25)))); p.push(ball(v.x, v.y + 2.35, v.z, 1, .1, .38, '#58ad3f', { rx: e.x, ry: e.y, rz: e.z, w: 8, h: 5 })); } const s = V(0, 3.5, 0).applyQuaternion(q), s0 = V(0, 2.5, 0).applyQuaternion(q); p.push(tube([s0.x, s0.y + 2.35, s0.z], [s.x + .2, s.y + 2.35, s.z], .16, .12, '#6fbf4a')); return p; } }
};
function beetleGeo() { // the Giant Rhino Beetle, nose towards +z
  const p = [], a = '#5a2f22', b = '#8e4a2c', k = '#2a1512';
  p.push({ g: new T.SphereGeometry(1, 30, 18), m: M4(0, .95, -.62, 0, 0, 0, 1.18, .95, 1.45), c: (x, y, z) => abs(x) < .025 && y > 0 ? k : y < -.15 ? k : mixc(a, b, clamp(.2 + .8 * y + .15 * sin(abs(x) * 26), 0, 1)) }, ball(0, .98, .72, .95, .78, .66, (x, y) => mixc(k, '#70382a', .5 + .5 * y), { w: 20, h: 12 }), ball(0, .78, 1.36, .5, .42, .42, k, { w: 14, h: 10 }));
  let q = [0, .95, 1.6], r = .24; for (const n of [[0, 1.05, 2.05], [0, 1.4, 2.4], [0, 1.9, 2.5], [0, 2.35, 2.3]]) { p.push(tube(q, n, r, r * .8, '#3a1d16', { s: 9 }), ball(n[0], n[1], n[2], r * .8, r * .8, r * .8, '#3a1d16', { w: 8, h: 6 })); q = n; r *= .8; } for (const s of [-1, 1]) p.push(tube(q, [s * .28, 2.68, 2.34], r, .03, '#3a1d16', { s: 7 }));
  p.push(tube([0, 1.6, .95], [0, 2.1, 1.35], .17, .03, k, { s: 8 }));
  for (const s of [-1, 1]) { p.push(ball(s * .4, 1, 1.52, .15, .17, .12, '#fff6dc', { w: 10, h: 8 }), ball(s * .43, 1.02, 1.62, .075, .1, .05, '#1a0d0a', { w: 8, h: 6 }), tube([s * .22, 1.22, 1.68], [s * .56, 1.28, 1.56], .05, .05, k)); [[.85, .5, 1.5], [-.1, 0, -.2], [-.95, -.5, -1.75]].forEach(([z, q2, fz], i) => { const f = (i % 2 ? PI : 0) + (s > 0 ? PI : 0); p.push(tube([s * .6, .6, z], [s * 1.5, 1.02, (z + fz) / 2], .2, .15, k, { s: 8, leg: [f, .02, .45] }), tube([s * 1.5, 1.02, (z + fz) / 2], [s * 1.95, .04, fz], .14, .05, k, { s: 8, leg: [f, .45, 1] })); }); }
  return merge(p);
}
function spiderGeo() { const p = [], k = '#3c2a55', l = '#6b4b93'; p.push(ball(0, 1.15, -.85, .95, .85, 1.05, (x, y, z) => y > .35 && abs(x) < .32 && abs(((z * 2.3) % 1 + 1) % 1 - .5) < .24 ? '#ffb84a' : mixc(k, l, .5 + .5 * y), { w: 20, h: 14 }), ball(0, .95, .35, .6, .5, .6, l, { w: 14, h: 10 })); for (const s of [-1, 1]) { p.push(ball(s * .24, 1.16, .84, .19, .2, .14, '#ffffff', { w: 10, h: 8 }), ball(s * .25, 1.16, .96, .09, .11, .06, '#1a1024', { w: 8, h: 6 }), ball(s * .5, 1.2, .66, .1, .1, .08, '#ffffff', { w: 8, h: 6 }), tube([s * .16, .74, .84], [s * .12, .42, 1.02], .09, .03, '#ffe9c9')); for (let i = 0; i < 4; i++) { const a = (.75 - i * .5), f = i * PI / 2 + (s > 0 ? PI : 0), kx = s * 1.45 * cos(a), kz = .3 + 1.5 * sin(a); p.push(tube([s * .4, .9, .3 + a * .3], [kx, 2, kz], .11, .08, k, { leg: [f, .02, .45] }), tube([kx, 2, kz], [s * 2.5 * cos(a), .02, .3 + 2.6 * sin(a)], .08, .03, l, { leg: [f, .45, 1] })); } } return merge(p); }
function ladybugGeo() { const p = [{ g: new T.SphereGeometry(1, 20, 14), m: M4(0, .5, 0, 0, 0, 0, .9, .75, 1), c: (x, y, z) => y < -.1 ? '#2a1512' : abs(x) < .05 ? '#2a1512' : [[.5, .1], [.45, -.5], [.35, .62]].some(([a, b]) => hypot(abs(x) - a, z - b) < .19) ? '#2a1512' : '#ef4130' }, ball(0, .45, .95, .48, .42, .35, '#2a1512')]; for (const s of [-1, 1]) { p.push(ball(s * .25, .62, 1.18, .13, .14, .08, '#fff', { w: 8, h: 6 }), ball(s * .26, .63, 1.25, .06, .07, .04, '#1a0d0a', { w: 6, h: 5 })); for (let i = 0; i < 3; i++) p.push(tube([s * .6, .3, .5 - i * .5], [s * 1.15, .02, .6 - i * .6], .08, .05, '#2a1512', { leg: [i * PI + (s > 0 ? PI : 0), .1, 1] })); } return merge(p); }
const nestGeo = h => { const r = rng(8), p = [{ g: new T.CylinderGeometry(1.25, 4.7, 2.1, 26, 4, true), m: M4(0, 1, 0), c: (x, y, z) => mixc('#9a6a3e', '#c89461', clamp(.5 + y * .3 + .2 * sin(x * 7 + z * 9), 0, 1)) }, { g: new T.CircleGeometry(1.3, 22).rotateX(-PI / 2), m: M4(0, 1.86, 0), c: (x, y, z) => hypot(x, z) > 1.1 ? '#4a2e18' : '#170d07' }]; for (let i = 0; i < 170; i++) { const a = r() * TAU, d = .3 + r() * .75, s = .14 + r() * .2; p.push(ball(cos(a) * d * 4.7, 2.05 * min(1, (1 - d) / .72) + .04, sin(a) * d * 4.7, s, s, s, r() < .5 ? '#b98352' : '#dcae78', { w: 6, h: 4 })); } return merge(p); };

/* ===== The forest kit: real leaves, ferns, bark and moss, used by the nest and by the quests ===== */
const tex = (c, o = {}) => { const t = new T.CanvasTexture(c); t.colorSpace = o.data ? T.NoColorSpace : T.SRGBColorSpace; if (!o.once) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = o.an || 1; return t; };
const leafBlade = (n, w, col, bend) => { const pos = [], c = [], ix = []; for (let i = 0; i <= n; i++) { const t = i / n, wd = w * (1 - t) ** .8 * (t < .12 ? .5 + t * 4 : 1), y = t * (1 - .25 * bend * t), z = bend * t * t; C.set(col(t)); for (const s of [-1, 1]) { pos.push(s * wd, y, z); c.push(C.r, C.g, C.b); } if (i < n) { const o = i * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const join = parts => { let n = 0, m = 0; for (const [g] of parts) { n += g.attributes.position.count; m += g.index.count; } const P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 3), I = new Uint16Array(m), v = V(), nm = new T.Matrix3(); let o = 0, q = 0; for (const [g, M, tint] of parts) { nm.getNormalMatrix(M); const a = g.attributes, cc = tint ? new T.Color(tint) : null; for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(M).toArray(P, (o + i) * 3); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize().toArray(N, (o + i) * 3); C.fromBufferAttribute(a.color, i); if (cc) C.multiply(cc); C.toArray(K, (o + i) * 3); } for (let i = 0; i < g.index.count; i++) I[q++] = g.index.getX(i) + o; o += a.position.count; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(K, 3)); g.setIndex(new T.BufferAttribute(I, 1)); return g; };
const sway = (o = {}) => { const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uT = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);float k=${(o.k || .012).toFixed(4)},h=${o.hang ? '-position.y' : 'position.y'};transformed.x+=(sin(uT*1.1+o.x*.03)+.4*sin(uT*2.7+o.x*.11+position.y))*k*h*h;}`); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*vec3(.5,.62,.2)*${(o.thru == null ? .32 : o.thru).toFixed(2)}*max(0.,directionalLights[0].color.g*.3);\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'sway' + JSON.stringify(o); return m; };
let FLORA = null;
function flora() { // made once, then shared
  if (FLORA) return FLORA; const r = rng(77);
  const fl = canvas(512, 512); { const [c, x] = fl, q = rng(5), put = (X, Y, f) => { for (const a of [0, 512, -512]) for (const b of [0, 512, -512]) f(X + a, Y + b); }; x.fillStyle = '#e4decd'; x.fillRect(0, 0, 512, 512); x.lineCap = 'round'; for (let i = 0; i < 420; i++) { const s = 10 + q() * 44, k = q(); put(q() * 512, q() * 512, (X, Y) => { const g = x.createRadialGradient(X, Y, 0, X, Y, s); g.addColorStop(0, k < .5 ? 'rgba(60,52,34,.3)' : 'rgba(214,214,170,.22)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X - s, Y - s, s * 2, s * 2); }); } for (let i = 0; i < 3600; i++) { const l = 5 + q() * 20, a = q() * TAU, k = q(), w = .8 + q() * 1.5; put(q() * 512, q() * 512, (X, Y) => { if (X < -30 || X > 542 || Y < -30 || Y > 542) return; x.strokeStyle = k < .42 ? 'rgba(40,32,18,.34)' : k < .8 ? 'rgba(226,220,176,.26)' : 'rgba(170,196,96,.3)'; x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + cos(a) * l * .5 + 3, Y + sin(a) * l * .5, X + cos(a) * l, Y + sin(a) * l); x.stroke(); }); } }
  const flT = tex(fl[0], { an: 4 });
  const gl0 = leafBlade(4, .055, t => mixc('#2c5a22', '#b6dc62', t), .45), tuft = join(Array.from({ length: 9 }, (_, i) => [gl0, M4((r() - .5) * .5, 0, (r() - .5) * .5, (r() - .5) * .5, r() * TAU, (r() - .5) * .7, 1, .55 + r() * .6, 1)]));
  const fern = (() => { const lf = leafBlade(3, .13, t => mixc('#2f7a34', '#8fce58', t), .2), parts = []; for (let f = 0; f < 9; f++) { const a = f / 9 * TAU + r() * .4, L = .85 + r() * .35, up = 1.05 + r() * .35; for (let i = 1; i < 15; i++) { const t = i / 15, d = L * sin(t * 1.5) , y = up * sin(t * 2.25) * .9, s = .34 * sin(min(1, t * 1.25 + .16) * PI) * (1 - t * .45) + .05; for (const k of [-1, 1]) parts.push([lf, M4(cos(a) * d, y, sin(a) * d, 0, 0, 0).multiply(M4(0, 0, 0, 0, -a + k * 1.12 + PI / 2, 0)).multiply(M4(0, 0, 0, 1.25, 0, 0, .55, s, .55)), t > .7 ? '#f2ffb8' : '#ffffff']); } } return join(parts); })();
  const bl = leafBlade(6, .2, t => mixc('#1f5d2f', '#64b653', .25 + .75 * t), .75), broad = join(Array.from({ length: 7 }, (_, i) => [bl, M4(0, 0, 0, .25 + r() * .55, i / 7 * TAU + r() * .5, 0, 1, .8 + r() * .5, 1)]));
  const cap = (a, b, sp) => [tube([0, -.2, 0], [0, 1.4, 0], .3, .2, '#f3e6cd', { s: 8 }), { g: new T.SphereGeometry(1, 16, 7, 0, TAU, 0, PI / 2), m: M4(0, 1.2, 0, 0, 0, 0, 1.15, .86, 1.15), c: (x, y) => mixc(a, b, y) }, { g: new T.CircleGeometry(1.1, 16).rotateX(PI / 2), m: M4(0, 1.22, 0), c: '#d9c199' }, ...(sp ? [[0, 1, 0], [.62, .74, .2], [-.3, .74, .62], [-.6, .7, -.35], [.25, .74, -.66]].map(([x, y, z]) => ball(x * 1.12, 1.2 + y * .86, z * 1.12, .19, .09, .19, '#fff7e4', { w: 7, h: 4 })) : [])];
  const bloom = (a, b, n, h) => [tube([0, -.1, 0], [0, h, 0], .05, .04, '#4b8a3a', { s: 5 }), ball(0, h + .05, 0, .2, .14, .2, b, { w: 7, h: 5 }), ...Array.from({ length: n }, (_, i) => { const q = i / n * TAU; return ball(cos(q) * .44, h, sin(q) * .44, .34, .07, .2, (x) => mixc(b, a, clamp(.3 + abs(x) * 1.2, 0, 1)), { ry: -q, rz: .35, w: 6, h: 4 }); })];
  const bk = canvas(256, 512); { const [c, x] = bk, q = rng(8); x.fillStyle = '#7c6248'; x.fillRect(0, 0, 256, 512); for (let i = 0; i < 620; i++) { const X = q() * 256, Y = q() * 512, l = 30 + q() * 110, k = q(); for (const o of [0, 256, -256]) for (const e of [0, 512, -512]) { x.strokeStyle = k < .5 ? 'rgba(36,24,14,.34)' : 'rgba(196,168,124,.2)'; x.lineWidth = 1 + q() * 3.5; x.beginPath(); x.moveTo(X + o, Y + e); x.bezierCurveTo(X + o + 7 * sin(i), Y + e + l * .3, X + o - 7 * sin(i), Y + e + l * .6, X + o + 3, Y + e + l); x.stroke(); } } for (let i = 0; i < 60; i++) { const X = q() * 256, Y = q() * 512, s = 8 + q() * 26, g = x.createRadialGradient(X, Y, 0, X, Y, s); g.addColorStop(0, 'rgba(120,150,60,.5)'); g.addColorStop(1, 'rgba(120,150,60,0)'); x.fillStyle = g; x.fillRect(X - s, Y - s, s * 2, s * 2); } }
  const bkT = tex(bk[0], { an: 2 }), bark = new T.MeshLambertMaterial({ map: bkT, color: '#e8dcc8' });
  const trunk = (w, h, s0) => { const g = new T.CylinderGeometry(w * .62, w, h, 16, 14, true).translate(0, h / 2, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), a = atan2(P.getZ(i), P.getX(i)), f = 1 + 1.15 * Math.exp(-y / (w * .8)) * (1 + .55 * sin(a * 5 + s0)) + .05 * sin(a * 7 + y * .02); P.setX(i, P.getX(i) * f + sin(y * .006 + s0) * w * .25); P.setZ(i, P.getZ(i) * f); } const u = g.attributes.uv; for (let i = 0; i < u.count; i++) { u.setX(i, u.getX(i) * 2); u.setY(i, u.getY(i) * h / 220); } g.computeVertexNormals(); return g; };
  const lf = leafBlade(3, .24, t => mixc('#3f8a3a', '#a6dc62', t), .3), crown = join(Array.from({ length: 74 }, (_, i) => { const y = 1 - 2 * (i + .5) / 74, a = i * 2.39996, q = sqrt(1 - y * y), d = .62 + r() * .38, m = new T.Matrix4().lookAt(V(), V(cos(a) * q, y * .6 - .45, sin(a) * q), V(0, 1, 0)); return [lf, M4(cos(a) * q * d, y * d * .72, sin(a) * q * d).multiply(m).multiply(M4(0, 0, 0, -1.2 + r() * .5, r() * .6, 0, .52)), y > .2 ? '#ffffff' : y > -.35 ? '#a9c9a0' : '#5f8a68']; }));
  const palm = (() => { const fr = leafBlade(8, .1, t => mixc('#2f7436', '#a4cf58', t), .9), pinna = leafBlade(2, .05, t => mixc('#2f7a38', '#b2dc62', t), .25), parts = []; for (let f = 0; f < 10; f++) { const a = f / 10 * TAU + r() * .2, dr = .55 + r() * .5; for (let i = 1; i < 17; i++) { const t = i / 17, d = t * 1.02, y = .34 * sin(t * 2) - dr * t * t, s = .4 * sin(min(1, t + .2) * PI * .92) + .06; for (const k of [-1, 1]) parts.push([pinna, M4(cos(a) * d, y, sin(a) * d, 0, -a + k * .95 + PI / 2, 0).multiply(M4(0, 0, 0, 1.75, 0, 0, .9, s, .9))]); } } return join(parts); })();
  const vine = (() => { const vl = leafBlade(2, .25, t => mixc('#3c7e36', '#a9d860', t), .3), parts = []; for (let i = 0; i < 26; i++) { const y = -i / 26; parts.push([vl, M4(sin(i * 1.3) * .012, y, cos(i * 1.9) * .012, 1.9 + r() * .5, i * 2.1, 0, .055 + r() * .02)]); } return join(parts); })();
  return FLORA = { tuft, fern, broad, palm, crown, vine, cap, bloom, trunk, flT, bark, sway };
}

export { sin, cos, PI, hypot, min, max, abs, atan2, floor, sqrt, TAU, clamp, lerp, sm, damp, angd, rng, R, rr, V, UP, U, C, merge, M4, ball, tube, dark, mixc, paint, antGeo, Swarm, canvas, skyPicture, dirtPicture, hills, Garden, Puffs, ringMesh, Sign, FOOD, beetleGeo, spiderGeo, ladybugGeo, nestGeo, HATS, hatParts, tex, leafBlade, join, sway, flora };
