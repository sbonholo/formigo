/* The toymaker's shelf: wall, boards, jars, lids and presents, and how they catch the light. */
(function () {
'use strict';
const { THREE, Look, TOY_MESH } = window;
const THEMES = {
  morning: { a: 0xe9cfae, b: 0xc99f78, light: 0xfff3d2, lit: 1, wood: 0xd3a06a, sun: 0xfff0d8, sunPower: 2.9, env: { floor: 0x9a6a44, wall: 0xd9c9c0, top: 0xfff6ec, sun: 0xfff8ec, fill: 0xcfe4ff, power: 9 }, envPower: 0.88, shade: 0x6b3518, shadeK: 0.36, lit2: 0xffffff, warm: 0xffb873, bulbs: 0 },
  sunset: { a: 0xe3a58f, b: 0x9a5f86, light: 0xffe0b4, lit: 1.1, wood: 0xc07a48, sun: 0xffd9a8, sunPower: 3.0, env: { floor: 0x6a3550, wall: 0xc08a98, top: 0xffd0b8, sun: 0xffe2b8, fill: 0xd6b0ff, power: 9 }, envPower: 0.85, shade: 0x3a1030, shadeK: 0.42, lit2: 0xfff0dc, warm: 0xffa060, bulbs: 0 },
  evening: { a: 0x35478a, b: 0x1d2552, light: 0x9fb6ff, lit: 0.8, wood: 0x9a6340, sun: 0xffe6c4, sunPower: 2.7, env: { floor: 0x2a2038, wall: 0x565c92, top: 0x5f74c0, sun: 0xfff0d2, fill: 0x9ab8ff, power: 8 }, envPower: 0.95, shade: 0x05060f, shadeK: 0.5, lit2: 0xfff6e2, warm: 0xffb060, bulbs: 1 },
};
const meshes = Look.unpack(TOY_MESH), GIFT = 9, BEAR = 3;
class Shelf {
  constructor(renderer, scene) {
    this.scene = scene; this.r = renderer; this.boards = new THREE.Group(); scene.add(this.boards); const t0 = THEMES.morning;
    const d = this.sun = new THREE.DirectionalLight(0xffffff, 3); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); d.shadow.radius = 4; d.shadow.bias = -0.0006; d.shadow.normalBias = 0.025; d.shadow.camera.near = 1; d.shadow.camera.far = 50; scene.add(d, d.target);
    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), Look.wallMaterial(t0)); this.wall.position.z = -1.32; scene.add(this.wall);
    const sh = this.shade = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ opacity: 0.35 })); sh.position.z = -1.3; sh.receiveShadow = true; scene.add(sh);
    this.toyMat = Look.toyMaterial(); this.furMat = Look.toyMaterial({ fur: true }); this.fur = Look.furGeometry(meshes[BEAR], 8);
    this.woodMat = Look.woodMaterial({ scale: 0.8, rough: 0.5 }); this.front = Look.glassMaterial(THREE.FrontSide); this.back = Look.glassMaterial(THREE.BackSide); this.back.uniforms.uEdge.value = 0.5;
    this.under = new THREE.MeshBasicMaterial({ map: Look.softDot(1.6), transparent: true, opacity: 0.55, depthWrite: false }); this.glow = Look.softDot(2);
    const P = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));
    this.jarGeo = new THREE.LatheGeometry(P([[0.0, 0.02], [0.5, 0.02], [0.575, 0.05], [0.61, 0.13], [0.615, 0.3], [0.615, 3.2], [0.605, 3.36], [0.575, 3.46], [0.57, 3.54]]), 40);
    this.lipGeo = new THREE.TorusGeometry(0.585, 0.055, 12, 40).rotateX(Math.PI / 2); this.baseGeo = new THREE.LatheGeometry(P([[0, 0.14], [0.3, 0.115], [0.5, 0.15], [0.585, 0.24]]), 36);
    this.lidGeo = new THREE.LatheGeometry(P([[0, 0.36], [0.07, 0.355], [0.125, 0.31], [0.13, 0.265], [0.09, 0.225], [0.085, 0.2], [0.3, 0.195], [0.6, 0.165], [0.66, 0.13], [0.675, 0.07], [0.66, 0.0], [0.56, -0.02], [0.53, -0.16], [0, -0.16]]), 44); this.bandGeo = new THREE.TorusGeometry(0.672, 0.022, 8, 44).rotateX(Math.PI / 2);
    this.cream = new THREE.MeshPhysicalMaterial({ color: 0xfff1d6, roughness: 0.4, clearcoat: 0.6 });
  }
  /* morning, sunset or evening */
  setDay(name) {
    if (this.day !== name) { this.day = name; const t = this.t = THEMES[name], u = this.wall.material.uniforms; if (this.scene.environment) this.scene.environment.dispose(); this.scene.environment = Look.studio(this.r, t.env); this.scene.environmentIntensity = t.envPower; this.sun.color.set(t.sun); this.sun.intensity = t.sunPower; u.uA.value.set(t.a); u.uB.value.set(t.b); u.uL.value.set(t.light); u.uK.value = t.lit; this.shade.material.color.set(t.shade); this.shade.material.opacity = t.shadeK; this.under.color.set(t.shade); this.woodMat.color.set(t.wood); this.front.uniforms.uLit.value.set(t.lit2); this.back.uniforms.uLit.value.set(t.lit2); }
    Look.warm.value.set(this.t.warm); Look.night.value = this.t.bulbs ? 0.5 : 0;
  }
  toy(t, hid) { const m = new THREE.Mesh(meshes[hid ? GIFT : t], this.toyMat); m.castShadow = m.receiveShadow = true; m.userData = { t, hid: !!hid, fly: false }; if (t === BEAR && !hid) this.hair(m); return m; }
  hair(m) { const f = new THREE.Mesh(this.fur, this.furMat); f.receiveShadow = true; m.add(f); }
  show(m) { m.geometry = meshes[m.userData.t]; if (m.userData.t === BEAR) this.hair(m); }
  jar() { // { g, lid(), glow }
    const g = new THREE.Group(), b = new THREE.Mesh(this.jarGeo, this.back), f = new THREE.Mesh(this.jarGeo, this.front), base = new THREE.Mesh(this.baseGeo, this.front), lip = new THREE.Mesh(this.lipGeo, new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, roughness: 0.04, clearcoat: 1, depthWrite: false, emissive: 0xffffff, emissiveIntensity: 0.12 })); b.renderOrder = 1; base.renderOrder = 2; f.renderOrder = 3; lip.renderOrder = 4; lip.position.y = 3.58;
    const u = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.5), this.under); u.rotation.x = -Math.PI / 2; u.position.set(0.05, 0.012, 0.02); const cast = new THREE.Mesh(this.ringGeo ||= new THREE.CylinderGeometry(0.6, 0.6, 0.16, 20, 1, true), this.ghost ||= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); cast.position.y = 0.1; cast.castShadow = true;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: 0xffd98a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.set(3.4, 6, 1); glow.position.set(0, 1.9, -0.75); g.add(glow, u, cast, b, base, f, lip); return { g, rim: lip, glow };
  }
  lid(color) { const g = new THREE.Group(), m = new THREE.Mesh(this.lidGeo, new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.15 })), b = new THREE.Mesh(this.bandGeo, this.cream); b.position.y = 0.07; m.castShadow = b.castShadow = true; g.add(m, b); g.userData.mat = m.material; return g; }
  board(w, y) { const g = this.boardGeo?.w === w ? this.boardGeo.g : (this.boardGeo = { w, g: new THREE.RoundedBoxGeometry(w, 0.34, 2.3, 4, 0.1) }).g, m = new THREE.Mesh(g, this.woodMat); m.position.set(0, y - 0.17, -0.17); m.castShadow = m.receiveShadow = true; this.boards.add(m);
    for (const s of [-1, 1]) { const b = new THREE.Mesh(this.brGeo ||= new THREE.RoundedBoxGeometry(0.2, 0.75, 0.16, 3, 0.05), this.brass ||= new THREE.MeshStandardMaterial({ color: 0xe0b25a, metalness: 1, roughness: 0.3 })); b.position.set(s * (w / 2 - 0.75), y - 0.7, -1.2); b.castShadow = true; this.boards.add(b); } if (this.t.bulbs) this.string(w, y); }
  /* little warm bulbs on a string along the shelf, lit in the evening */
  string(w, y) {
    const n = Math.max(5, Math.round(w / 0.62)), pts = [], bulb = this.bulbGeo ||= new THREE.LatheGeometry([[0, -0.1], [0.045, -0.085], [0.068, -0.035], [0.055, 0.02], [0.028, 0.05], [0.028, 0.085], [0, 0.085]].map(([a, b]) => new THREE.Vector2(a, b)), 12), bm = this.bulbMat ||= new THREE.MeshBasicMaterial({ color: 0xffe2a0, toneMapped: false }), hm = this.haloMat ||= new THREE.SpriteMaterial({ map: this.glow, color: 0xffb04a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i <= n; i++) { const x = -w / 2 + 0.15 + ((w - 0.3) * i) / n, hang = y - 0.3 - 0.17 * Math.sin(((i % 4) / 4) * Math.PI), p = new THREE.Vector3(x, hang, 1.02); pts.push(p); const b = new THREE.Mesh(bulb, bm); b.position.copy(p).y -= 0.1; const h = new THREE.Sprite(hm); h.scale.setScalar(0.62); h.position.copy(b.position).z += 0.05; this.boards.add(b, h); }
    const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 4, 0.014, 5), this.wireMat ||= new THREE.MeshStandardMaterial({ color: 0x2b3a2e, roughness: 0.8 })); this.boards.add(wire); this.wires = (this.wires || []).concat(wire);
  }
  clear() { (this.wires || []).forEach((m) => m.geometry.dispose()); this.wires = []; if (this.boardGeo) this.boardGeo.g.dispose(); this.boardGeo = null; this.boards.clear(); }
  /* called after the layout: the light and its shadow cover just what is on screen */
  aim(c, w, h) { const k = Math.max(w, h) / 2 + 1.5, s = this.sun; s.position.set(c.x - 6.5, c.y + 11, 13); s.target.position.set(c.x, c.y, 0); const q = s.shadow.camera; q.left = -k; q.right = k; q.top = k; q.bottom = -k; q.updateProjectionMatrix(); this.wall.material.uniforms.uC.value.set(c.x, c.y); this.wall.material.uniforms.uS.value.set(Math.max(w, h * 0.5), h); }
  tick(t) { this.wall.material.uniforms.uT.value = t; }
}
/* the lid of a finished jar takes the toy's color */
const TCOL = [0xe8352f, 0x1f6df0, 0xffc51a, 0xa4683a, 0xff4f9f, 0x8d3ff2, 0x13aba4, 0x23a84f, 0xff6a13];
window.ToyShelf = { Shelf, THEMES, meshes, TCOL };
})();
