/* Tree Topper: the advanced picture. A separate layer over the game: it reads the game, never changes play.
   The tree now stands on a terrace on a snowy hill at night. What is in here, in order:
     1. World     fractal mountains, frozen lake, villages grown by street rules, pines grown by whorl rules, sky with moon and stars
     2. Trace     ray tracing written into the materials: ornaments and floor reflect the elf, the neighbours, the gifts, the lit tree and the world
     3. Materials needles with snow and light from the real lamps, glass / metal / glitter ornaments, polished floor
     4. Snow      flakes simulated on the graphics chip (wind, swirl round the tree, the elf's wake)
     5. Air       ray-marched clouds, aurora and chimney steam in a small picture; light rays from the star and the moon
     6. Lens      glow, level (anamorphic) streaks, film tone
     7. Quality   four steps that adapt by themselves; step 0 is the game's own "Fast"
   If anything here fails the game draws exactly as before. */
window.TreeTopperGfx = function (T, G) {
  'use strict';
  const R = G.renderer, gl = R.getContext();
  if (!(window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext) || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const K = window.GfxKit(T), { C, clamp, lerp, smooth, rng, soft, ridged, noise3 } = K, V3 = T.Vector3;
  let live = 0; // the quality step now drawn
  const { scene, tree, level } = G, TOP = tree.top, R0 = tree.r, LN = tree.base, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frost = tree.info.frost || 0, storm = tree.info.storm || (frost ? 1 : 0), icy = frost > 0.1 || level === 16;
  const auroraOf = { 14: 1, 3: 0.45, 8: 0.5, 16: 0.7, 18: 0.55, 20: 0.8, 21: 0.4, 24: 0.75 }[level] || 0;
  const sky = new T.Color(tree.info.sky || 725024), warmSky = sky.r > sky.b * 0.8;
  const V = (x, y, z) => new V3(x, y, z), U = (value) => ({ value });
  const time = U(0), moon = V(-0.55, 0.52, -0.66).normalize(), skyCol = U(V(sky.r, sky.g, sky.b));
  // Night colours of this tree's world, taken from the game's own sky colour.
  const haze = U(V(sky.r * 1.6 + 0.012, sky.g * 1.7 + 0.018, sky.b * 1.6 + 0.03));
  const moonCol = U(warmSky ? V(0.95, 0.85, 0.95) : V(0.72, 0.86, 1.15));
  const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
  const world = new T.Group(); world.matrixAutoUpdate = false;
  const still3 = (m) => { m.updateMatrix(); m.matrixAutoUpdate = false; world.add(m); return m; };
  const mapSnow = K.detailMap('soft'), mapRock = K.detailMap('rock');

  /* ---------- 1. World ---------- */
  const FLOOR = 42, VALLEY = -44, LAKE = VALLEY + 1.2, lakeAt = [Math.sin(1.9) * 235, Math.cos(1.9) * 235];
  const towns = [[-0.35, 178, 62], [2.75, 190, 74], [4.35, 215, 58], [1.0, 205, 44]].map(([a, r, s]) => ({ x: Math.sin(a) * r, z: Math.cos(a) * r, s }));
  const height = (x, z) => {
    const r = Math.hypot(x, z); if (r < FLOOR + 1) return -1.1;
    const wx = x + soft(x / 210, z / 210 + 9, 2) * 70, wz = z + soft(x / 210 + 31, z / 210, 2) * 70; // bent coordinates: ridges curl like real ranges
    const fall = smooth(FLOOR - 4, 150, r), hill = lerp(-1.1, VALLEY, Math.pow(fall, 0.72)) + soft(x / 26, z / 26, 4) * 9 * smooth(FLOOR + 1, 72, r) * (1 - smooth(110, 190, r));
    const rise = smooth(265, 620, r), far = Math.pow(ridged(wx / 430, wz / 430, 4, level * 1.7), 1.45) * 520 * rise + soft(wx / 150, wz / 150, 4) * 26 * smooth(150, 330, r);
    let h = hill + far;
    const l = Math.hypot(x - lakeAt[0], z - lakeAt[1]) + soft(x / 40, z / 40, 3) * 34; h = lerp(LAKE - 1.5, h, smooth(74, 112, l));
    for (const t of towns) { const d = Math.hypot(x - t.x, z - t.z); if (d < t.s * 1.6) h = lerp(VALLEY + 2.4 + soft(x / 40, z / 40, 2) * 3, h, smooth(t.s * 0.95, t.s * 1.6, d)); }
    return h;
  };
  const lamps = []; // village lights: warm the snow around them
  {
    const RI = 92, SP = 200, n = (RI + 1) * (SP + 1) /* under 65536 corners */, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = [], H = new Float32Array(n), rad = [];
    for (let i = 0; i <= RI; i++) rad.push(FLOOR - 1 + 1450 * Math.pow(i / RI, 2.3) + i * 0.7);
    for (let i = 0, o = 0; i <= RI; i++) for (let j = 0; j <= SP; j++, o++) { const a = (j / SP) * 6.2831853, x = Math.sin(a) * rad[i], z = Math.cos(a) * rad[i]; pos[o * 3] = x; pos[o * 3 + 2] = z; pos[o * 3 + 1] = H[o] = Math.max(height(x, z), LAKE); if (i < RI && j < SP) idx.push(o, o + SP + 1, o + 1, o + 1, o + SP + 1, o + SP + 2); }
    const hAt = (x, z) => { const r = Math.hypot(x, z); if (r > rad[RI - 1] || r < rad[1]) return -99; let lo = 0, hi = RI; while (hi - lo > 1) { const m = (lo + hi) >> 1; rad[m] > r ? (hi = m) : (lo = m); } const j = Math.round(((Math.atan2(x, z) / 6.2831853 + 1) % 1) * SP); return H[lo * (SP + 1) + j]; };
    for (let i = 0, o = 0; i <= RI; i++) for (let j = 0; j <= SP; j++, o++) {
      const x = pos[o * 3], z = pos[o * 3 + 2], e = 1.2 + rad[i] * 0.012, f = (a, b) => Math.max(height(a, b), LAKE), nx = f(x - e, z) - f(x + e, z), nz = f(x, z - e) - f(x, z + e), l = 1 / Math.hypot(nx, 2 * e, nz);
      nor[o * 3] = nx * l; nor[o * 3 + 1] = 2 * e * l; nor[o * 3 + 2] = nz * l;
      let s = 1; for (let k = 1; k <= 8; k++) { const t = 12 * k * (1 + k * 0.35), h = hAt(x + moon.x * t, z + moon.z * t); s = Math.min(s, clamp(1 - (h - H[o] - 1 - moon.y * t) / (5 + t * 0.12), 0, 1)); } // moon shadow of the mountains
      let w = 0; for (const t of towns) { const d = Math.hypot(x - t.x, z - t.z) / t.s; w += Math.exp(-d * d * 1.5); } // the towns glow on the snow
      col[o * 3] = s; col[o * 3 + 1] = Math.min(1, w); col[o * 3 + 2] = smooth(LAKE + 0.9, LAKE + 0.05, height(x, z) + 0.05);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('aInfo', new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(idx), 1));
    const m = new T.ShaderMaterial({
      uniforms: { tSnow: U(mapSnow), tRock: U(mapRock), uMoon: U(moon), uMoonC: moonCol, uSky: skyCol, uHaze: haze, uTime: time },
      vertexShader: 'attribute vec3 aInfo; varying vec3 vP, vN, vI; void main(){ vP = position; vN = normal; vI = aInfo; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tSnow, tRock; uniform vec3 uMoon, uMoonC, uSky, uHaze; uniform float uTime; varying vec3 vP, vN, vI;
        void main(){
          vec3 v = vP - cameraPosition; float d = length(v); v /= d;
          vec4 a = texture2D(tSnow, vP.xz / 37.0), b = texture2D(tRock, vP.xz / 190.0), c = texture2D(tSnow, vP.xz / 7.0);
          float nearK = 1.0 - smoothstep(60.0, 260.0, d);
          vec3 n = normalize(vN + vec3((a.x - 0.5) * 0.7 + (c.x - 0.5) * 0.5 * nearK + (b.x - 0.5) * 0.9, 0.0, (a.y - 0.5) * 0.7 + (c.y - 0.5) * 0.5 * nearK + (b.y - 0.5) * 0.9));
          float rock = smoothstep(0.74, 0.56, vN.y + (b.a - 0.45) * 0.34 + (a.a - 0.4) * 0.12) * smoothstep(-20.0, 20.0, vP.y), ice = smoothstep(0.45, 0.6, vI.z);
          vec3 base = mix(vec3(0.72, 0.8, 0.93), vec3(0.12, 0.115, 0.14) * (0.5 + b.a), rock);
          float l = max(dot(n, uMoon), 0.0) * vI.x;
          vec3 light = uMoonC * l * 0.52 + (uSky * 3.4 + vec3(0.014, 0.026, 0.055)) * (0.55 + 0.45 * n.y);
          vec3 col = base * light + base * vec3(1.0, 0.5, 0.2) * vI.y * 0.32;
          float tw = texture2D(tSnow, vP.xz * 0.9).a * texture2D(tRock, vP.zx * 0.63).a; col += uMoonC * smoothstep(0.46, 0.6, tw) * nearK * (1.0 - rock) * 0.5 * vI.x; // snow crystals catch the moon
          if (ice > 0.0){ // frozen lake: dark ice with cracks, mirrors the moon and the sky, snow blown over it
            vec3 q = normalize(vec3((a.x - 0.5) * 0.1, 1.0, (a.y - 0.5) * 0.1)), r = reflect(v, q); float f = 0.05 + 0.95 * pow(1.0 - max(dot(q, -v), 0.0), 5.0);
            float crack = smoothstep(0.56, 0.64, texture2D(tRock, vP.xz / 95.0).a) * 0.35;
            vec3 g = vec3(0.02, 0.05, 0.085) + vec3(0.12, 0.18, 0.24) * crack + mix(uHaze * 1.6, uSky * 1.5, smoothstep(0.0, 0.5, r.y)) * f * 3.0 + uMoonC * pow(max(dot(r, uMoon), 0.0), 900.0) * 1.6 + uMoonC * pow(max(dot(r, uMoon), 0.0), 40.0) * 0.12 + vec3(0.9, 0.42, 0.14) * vI.y * 0.16;
            col = mix(col, mix(g, col, smoothstep(0.42, 0.72, texture2D(tSnow, vec2(vP.x + vP.z * 0.5, vP.z * 0.35) / 150.0).a * 0.8 + a.a * 0.25) * 0.7), ice); }
          float h = 1.0 - exp(-d * 0.00115); col = mix(col, uHaze * 1.15, h * 0.86);
          gl_FragColor = vec4(col, 1.0);${OUT}}`,
    });
    const ground = still3(new T.Mesh(g, m)); ground.frustumCulled = false;
  }
  // Sky: colour, stars and moon worked out for each point; the far mountains stand in front of it.
  {
    const m = new T.ShaderMaterial({
      side: C.Back, depthWrite: false, uniforms: { uSky: skyCol, uHaze: haze, uMoon: U(moon), uMoonC: moonCol, uTime: time },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `uniform vec3 uSky, uHaze, uMoon, uMoonC; uniform float uTime; varying vec3 vD;
        vec3 h3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yzz) * p.zyx); }
        void main(){
          vec3 d = normalize(vD); float up = max(d.y, 0.0);
          vec3 c = mix(uHaze * 1.25, uSky * 0.85, 1.0 - exp(-up * 5.5));
          vec3 g = d * 46.0, id = floor(g), r = h3(id); vec3 f = fract(g) - 0.5 - (r - 0.5) * 0.7; float s = smoothstep(0.13, 0.0, length(f)) * step(0.80, r.x);
          c += vec3(0.8 + r.y * 0.4, 0.9, 1.25 - r.y * 0.4) * s * (0.35 + 1.6 * r.z * r.z) * (0.7 + 0.3 * sin(uTime * (1.0 + r.y * 3.0) + r.z * 40.0)) * smoothstep(0.02, 0.3, d.y);
          float m = dot(d, uMoon); vec3 e = d - uMoon * m; float disc = smoothstep(0.99925, 0.99945, m);
          c += uMoonC * (disc * (1.7 - 0.5 * fract(sin(dot(floor(e.xy * 180.0), vec2(12.98, 78.2))) * 437.5) * 0.4) + pow(max(m, 0.0), 420.0) * 0.32 + pow(max(m, 0.0), 24.0) * 0.045);
          gl_FragColor = vec4(c, 1.0);${OUT}}`,
    });
    const s = still3(new T.Mesh(new T.SphereGeometry(1, 24, 16), m)); s.frustumCulled = false; s.renderOrder = -5;
  }
  // Instanced things of the world share one light model: moon, sky, warm town light, haze.
  const thing = (extraFrag, uniforms = {}, vert = '') => new T.ShaderMaterial({
    uniforms: Object.assign({ uMoon: U(moon), uMoonC: moonCol, uSky: skyCol, uHaze: haze, uTime: time }, uniforms),
    vertexShader: `attribute vec3 color; varying vec3 vP, vN, vC, vL, vT; varying float vSeed; uniform float uTime;
      void main(){ vec3 p = position; mat4 m = instanceMatrix; vec3 s = vec3(length(m[0].xyz), length(m[1].xyz), length(m[2].xyz)); vL = position * s; vC = color; vT = instanceColor; vSeed = fract(dot(m[3].xyz, vec3(0.137, 0.071, 0.193))); vN = normalize(mat3(m) * (normal / (s * s))); ${vert} vP = (m * vec4(p, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: `uniform vec3 uMoon, uMoonC, uSky, uHaze; uniform float uTime; varying vec3 vP, vN, vC, vL, vT; varying float vSeed;
      float ch(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)) + vSeed * 91.7) * 43758.5453); }
      void main(){ float d = length(vP - cameraPosition); vec3 n = normalize(vN), base = vC, glow = vec3(0.0); ${extraFrag}
        vec3 col = base * (uMoonC * max(dot(n, uMoon), 0.0) * 0.5 + (uSky * 4.4 + vec3(0.03, 0.045, 0.085)) * (0.6 + 0.4 * n.y)) + glow;
        col = mix(col, uHaze * 1.15, (1.0 - exp(-d * 0.00115)) * 0.86); gl_FragColor = vec4(col, 1.0);${OUT}}`,
  });
  const inst = (geo, mat, list) => {
    const m = new T.InstancedMesh(geo, mat, Math.max(1, list.length)), M = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0), c = new T.Color();
    list.forEach((l, i) => { M.compose(l.p, q.setFromAxisAngle(up, l.a || 0), l.s); m.setMatrixAt(i, M); m.setColorAt(i, l.c ? c.setRGB(l.c[0], l.c[1], l.c[2]) : c.setRGB(1, 1, 1)); });
    m.count = list.length; m.frustumCulled = false; return still3(m);
  };
  // Villages grown by rules: rings and lanes of streets, houses set along them facing the road, taller toward the church square.
  {
    const rnd = rng(40 + level), wall = [0.5, 0.36, 0.26], snowC = [0.74, 0.82, 0.95], wood = [0.2, 0.12, 0.08];
    const gable = (w, h, d, y, over = 1.16) => { const g = new T.CylinderGeometry(0.0001, w * 0.72 * over, h, 4, 1, true); g.rotateY(Math.PI / 4); g.scale(1, 1, (d * over) / (w * over)); g.translate(0, y + h / 2, 0); return g; };
    const box = (w, h, d, x, y, z) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
    const saddle = (w, h, d, y) => { // a proper pitched roof with an overhang
      const a = w / 2, b = d / 2, q = [[-a, 0, b], [a, 0, b], [0, h, b], [a, 0, -b], [-a, 0, -b], [0, h, -b]], f = [0, 1, 2, 3, 4, 5, 1, 3, 5, 1, 5, 2, 4, 0, 2, 4, 2, 5], p = new Float32Array(f.length * 3);
      f.forEach((k, i) => p.set(q[k], i * 3)); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.computeVertexNormals(); g.translate(0, y, 0); return g;
    };
    const house = K.merge([[box(1, 0.62, 1, 0, 0, 0), wall], [saddle(1.24, 0.55, 1.2, 0.58), snowC], [box(0.13, 0.42, 0.13, 0.28, 0.72, 0.2), wood], [box(0.17, 0.05, 0.17, 0.28, 1.14, 0.2), snowC]]);
    const hall = K.merge([[box(1, 0.86, 1, 0, 0, 0), wall], [gable(1, 0.42, 1, 0.84), snowC], [box(0.4, 0.2, 0.05, 0, 0.0, 0.52), wood]]);
    const church = K.merge([[box(0.8, 0.5, 1.5, 0, 0, -0.35), wall], [saddle(0.98, 0.42, 1.66, 0.48).translate(0, 0, -0.35), snowC], [box(0.42, 1.15, 0.42, 0, 0, 0.55), wall], [gable(0.42, 0.75, 0.42, 1.13), snowC]]);
    const winds = `if (vC.r > 0.4 && vC.b < 0.4 && abs(vN.y) < 0.5) { base *= vT; float side = abs(dot(normalize(cross(dFdx(vL), dFdy(vL))), vec3(1.0, 0.0, 0.0))) > 0.6 ? vL.z : vL.x;
        vec2 g = vec2(side / 1.7 + 0.5, vL.y / 2.1 - 0.12), id = floor(g), f = fract(g), w = fwidth(g); float far_ = clamp(max(w.x, w.y) * 1.5 - 0.3, 0.0, 1.0);
        float win = smoothstep(0.2, 0.2 + w.x, f.x) * smoothstep(0.8, 0.8 - w.x, f.x) * smoothstep(0.2, 0.2 + w.y, f.y) * smoothstep(0.82, 0.82 - w.y, f.y) * step(0.0, id.y);
        float bars = 1.0 - (1.0 - smoothstep(0.03, 0.03 + w.x, abs(f.x - 0.5))) * 0.8 * (1.0 - far_), on = step(0.3, ch(id));
        glow = mix(vec3(1.0, 0.5, 0.16), vec3(1.0, 0.72, 0.36), ch(id + 3.0)) * mix(win * on * bars * (0.7 + ch(id + 9.0)), 0.3, far_) * 2.1; base = mix(base, vec3(0.03), win * (1.0 - far_)); glow += base * vec3(1.0, 0.5, 0.2) * 0.35 * exp(-vL.y * 0.5); }`;
    const lots = [[], [], []], tints = [[1, 0.9, 0.8], [0.9, 0.55, 0.45], [1.15, 1.05, 0.85], [0.75, 0.85, 0.7], [0.8, 0.78, 0.9]];
    for (const t of towns) {
      const taken = [], put = (x, z, a, w, h, d, k) => { if (taken.some((q) => Math.hypot(q[0] - x, q[1] - z) < (q[2] + w) * 0.62)) return; const y = height(x, z); if (y < LAKE + 0.6) return; taken.push([x, z, w]); lots[k].push({ p: V(x, y - 0.4, z), a, s: V(w, h, d), c: tints[(rnd() * 5) | 0] }); lamps.push([x + Math.sin(a) * w, y + 1.6, z + Math.cos(a) * w]); };
      put(t.x, t.z, Math.atan2(-t.x, -t.z), 8, 15, 8, 2);
      for (let ring = 1, r = 15; r < t.s; ring++, r += 11 + rnd() * 2) {
        const n = Math.floor((6.283 * r) / 8.2);
        for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + ring, lane = Math.abs(((a * 3) / 3.1416 + 9) % 1 - 0.5) * r < 1.4; if (lane || rnd() < 0.12 + 0.35 * (r / t.s)) continue; // lanes stay open, the edge thins out
          const core = 1 - r / t.s, w = 4 + rnd() * 1.6, jr = r + (rnd() - 0.5) * 2; put(t.x + Math.sin(a) * jr, t.z + Math.cos(a) * jr, a + Math.PI * (ring & 1), w, 5 + rnd() * 2 + core * 5, 4.4 + rnd() * 2.4, rnd() < 0.2 + core * 0.4 ? 1 : 0); }
      }
    }
    for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, r = 95 + rnd() * 210, x = Math.sin(a) * r, z = Math.cos(a) * r, y = height(x, z); if (y < LAKE + 1 || Math.hypot(height(x + 4, z) - y, height(x, z + 4) - y) > 2) continue; lots[0].push({ p: V(x, y - 0.8, z), a: rnd() * 6, s: V(5, 6, 5.5), c: tints[(rnd() * 5) | 0] }); }
    const mat = thing(winds); inst(house, mat, lots[0]); inst(hall, mat, lots[1]); inst(church, mat, lots[2]);
  }
  // Pines by growth rules: whorls of drooping branches, each ring smaller, snow lying on top; thick in the hollows, thin on the heights.
  {
    const rnd = rng(7 + level), parts = [[(() => { const g = new T.CylinderGeometry(0.028, 0.04, 0.3, 5, 1, true); g.translate(0, 0.15, 0); return g; })(), [0.09, 0.06, 0.045]]];
    for (let i = 0; i < 5; i++) {
      const t = i / 5, r = 0.27 * (1 - t * 0.82), g = new T.ConeGeometry(r, 0.3 * (1 - t * 0.35), 10, 1, true), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) { const w = k % 2 ? 1.15 : 0.72; p.setXYZ(k, p.getX(k) * w, p.getY(k) - (k % 2 ? 0.04 : 0), p.getZ(k) * w); }
      g.computeVertexNormals(); g.rotateY(i * 1.3); g.translate(0, 0.27 + i * 0.145, 0); const top = 0.27 + i * 0.145; parts.push([g, (x, y) => { const s = smooth(-0.13, 0.1, y - top); return [lerp(0.035, 0.6, s), lerp(0.075, 0.68, s), lerp(0.06, 0.8, s)]; }]);
    }
    const list = []; let tries = 0;
    while (list.length < 1150 && tries++ < 9000) {
      const a = rnd() * 6.283, r = 54 + Math.pow(rnd(), 1.35) * 420, x = Math.sin(a) * r, z = Math.cos(a) * r, y = height(x, z);
      if (y < LAKE + 1.2 || y > 95 || Math.hypot(height(x + 3, z) - y, height(x, z + 3) - y) > 3.6) continue;
      if (noise3(x / 46, 8, z / 46) + 0.4 * noise3(x / 15, 2, z / 15) < -0.05 || towns.some((t) => Math.hypot(t.x - x, t.z - z) < t.s * 0.96)) continue;
      const s = 7 + rnd() * 8 - 3 * smooth(90, 50, r); list.push({ p: V(x, y - 0.5, z), a: rnd() * 6, s: V(s * (0.85 + rnd() * 0.4), s, s * (0.85 + rnd() * 0.4)) });
    }
    inst(K.merge(parts), thing('base *= 0.8 + 0.4 * vSeed; base *= 0.5 + 0.5 * smoothstep(0.0, 5.0, vL.y);'), list);
  }
  // Street lamps: one glowing dot each.
  {
    const p = new Float32Array(lamps.length * 3); lamps.forEach((l, i) => p.set(l, i * 3)); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: C.Add, uniforms: { uPx: U(800), uTime: time }, vertexShader: 'uniform float uPx, uTime; varying float vA; void main(){ vec4 q = viewMatrix * vec4(position, 1.0); float d = -q.z, s = 1.5 * uPx / d; vA = min(1.0, s / 3.0) * exp(-d * 0.0012) * (0.85 + 0.15 * sin(uTime * 2.0 + position.x)); gl_PointSize = clamp(s, 3.0, 26.0); gl_Position = projectionMatrix * q; }',
      fragmentShader: `varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = max(0.0, 1.0 - r); gl_FragColor = vec4(vec3(1.0, 0.56, 0.2) * (a * a * 0.5 + smoothstep(0.35, 0.0, r) * 1.6) * vA, 1.0);${OUT}}` });
    const pts = still3(new T.Points(g, m)); pts.frustumCulled = false; pts.renderOrder = 2; world.userData.px = m.uniforms.uPx;
  }
  // The edge of the terrace: stone posts with snow caps and lanterns, joined by a rail, over a stone wall.
  {
    const post = K.merge([[new T.BoxGeometry(0.8, 1.5, 0.8).translate(0, 0.75, 0), [0.3, 0.3, 0.36]], [new T.BoxGeometry(1.05, 0.26, 1.05).translate(0, 1.62, 0), [0.74, 0.82, 0.95]], [new T.CylinderGeometry(0.2, 0.26, 0.6, 8).translate(0, 2.05, 0), [9, 0, 0]], [new T.ConeGeometry(0.42, 0.34, 8).translate(0, 2.5, 0), [0.7, 0.78, 0.9]]]), N = 40, list = [];
    for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832; list.push({ p: V(Math.sin(a) * 40.6, 0, Math.cos(a) * 40.6), a, s: V(1, 1, 1) }); }
    inst(post, thing('if (vC.r > 5.0) { base = vec3(0.0); glow = vec3(3.4, 1.7, 0.6) * (0.9 + 0.1 * sin(uTime * 3.0 + vSeed * 30.0)); } else glow = base * vec3(0.6, 0.3, 0.12) * 0.5;'), list);
    const one = [{ p: V(0, 0, 0), s: V(1, 1, 1) }], ring = (r, t, y, sy, c) => { const g = new T.TorusGeometry(r, t, 6, 120); g.rotateX(Math.PI / 2); g.scale(1, sy, 1); g.translate(0, y, 0); return [g, c]; };
    inst(K.merge([ring(40.6, 0.16, 1.12, 1, [0.62, 0.7, 0.84]), ring(40.6, 0.1, 0.62, 1, [0.22, 0.2, 0.22]), ring(41.4, 1.5, -0.35, 0.42, [0.72, 0.8, 0.93]), [new T.CylinderGeometry(42.2, 43, 5, 72, 1, true).translate(0, -2.7, 0), [0.24, 0.24, 0.29]]]), thing('glow = base * vec3(0.5, 0.26, 0.1) * 0.35;'), one);
  }

  /* The old room (walls and painted windows) gives way to the open night. Found by their shapes, so the game's code stays as it is. */
  const room = [], floor = [], foliage = [], shiny = new Set(), dust = [];
  scene.traverse((o) => {
    if (!o.isMesh && !o.isPoints) return; const g = o.geometry, p = g.parameters || {}, m = o.material;
    if (g.type === 'CylinderGeometry' && p.radiusTop === 40 && p.openEnded) room.push(o);
    else if (g.type === 'PlaneGeometry' && p.width === 8 && p.height === 12) room.push(o);
    else if (g.type === 'CircleGeometry' && p.radius === 42) floor.push(o);
    else if (o.isInstancedMesh && m.isMeshLambertMaterial && m.alphaTest) foliage.push(o);
    else if (g.type === 'ConeGeometry' && p.height > 40) o.renderOrder = -4; // the solid heart of the tree first: it hides the twigs behind it
    else if (o.isPoints && m.size === 0.35) dust.push(o);
    else if (m.isMeshPhysicalMaterial || (m.isMeshStandardMaterial && m.metalness > 0.7 && !m.map)) shiny.add(m);
  });
  if (!room.length || !floor.length || !foliage.length) throw new Error('scene not recognised');

  /* ---------- 2. Trace ----------
     The lamps of the string lights are splatted once into a picture laid round the tree (angle across, height up).
     Sharp for the lamps themselves, blurred (its smaller copies) for the light they throw on needles. */
  const LW = 512, glowMap = (() => {
    const f = new Float32Array(LW * LW * 3), P = G.lamps.pos, L = G.lamps.col, sy = LW / (TOP - LN);
    for (let i = 0; i < L.length; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], r = Math.max(0.4, Math.hypot(x, z)), u = (Math.atan2(x, z) / 6.2831853 + 1) * LW, v = (y - LN) * sy, rx = Math.min(LW * 0.24, (0.42 * LW) / (6.2832 * r)), ry = 0.42 * sy;
      for (let b = Math.floor(v - ry * 2); b <= v + ry * 2; b++) { if (b < 0 || b >= LW) continue; for (let a = Math.floor(u - rx * 2); a <= u + rx * 2; a++) { const dx = (a + 0.5 - u) / rx, dy = (b + 0.5 - v) / ry, k = Math.exp(-(dx * dx + dy * dy) * 2.2), o = (b * LW + (((a % LW) + LW) % LW)) * 3; f[o] += L[i][0] * k; f[o + 1] += L[i][1] * k; f[o + 2] += L[i][2] * k; } }
    }
    const d = new Uint8Array(LW * LW * 4); for (let i = 0; i < LW * LW; i++) { for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.min(255, Math.sqrt(f[i * 3 + k]) * 200); d[i * 4 + 3] = 255; }
    const t = K.dataTexture(d, LW, LW, true); t.wrapT = C.Clamp; return t;
  })();
  const NB = 8, gifts = G.boxes().slice(0, 16), NG = gifts.length;
  const cube = new T.WebGLCubeRenderTarget(256, { type: C.Half, generateMipmaps: true, minFilter: C.LinMip });
  const rt = {
    uRt: U(0), uTime: time, tGlow: U(glowMap), tWorld: U(cube.texture), uTree: U(new T.Vector4(R0, LN, TOP, TOP - LN + 1.2)), uStarP: U(V(0, TOP + 3, 0)), uFloorC: U(icy ? V(0.1, 0.17, 0.25) : V(0.36, 0.19, 0.09)),
    uBall: U(Array.from({ length: NB }, () => new T.Vector4(0, -99, 0, 0.1))), uBallC: U(Array.from({ length: NB }, () => new T.Vector4())), uBallN: U(0),
    uElf: U(new T.Matrix4()), uElfC: U([0, 1, 2, 3].map(() => V(1, 1, 1))), uElfP: U(V(0, 0, 0)),
    uBoxP: U(gifts.map((b) => new T.Vector4(b.x, b.y, b.z, Math.cos(b.rot)))), uBoxH: U(gifts.map((b) => new T.Vector4(b.hw, b.hh, b.hd, Math.sin(b.rot)))), uBoxC: U(gifts.map((b) => new T.Vector4(...[[0.45, 0.012, 0.03], [0.02, 0.13, 0.05], [0.02, 0.06, 0.28], [0.8, 0.72, 0.6]][b.k % 4], b.k % 3))),
  };
  const TRACE = /* glsl */ `
    uniform sampler2D tGlow; uniform samplerCube tWorld; uniform vec4 uTree; uniform vec3 uStarP, uFloorC, uElfP; uniform vec4 uBall[${NB}], uBallC[${NB}]; uniform int uBallN; uniform mat4 uElf; uniform vec3 uElfC[4]; uniform float uRt, uTime;
    float ttAi(float y){ return max(0.35, uTree.x * (1.0 - (y - uTree.y) / uTree.w)); }
    vec3 ttLamps(vec3 p, float lod){ vec3 g = textureLod(tGlow, vec2(atan(p.x, p.z) / 6.2831853, (p.y - uTree.y) / (uTree.z - uTree.y)), lod).rgb; return g * g * 1.6; }
    // A ball or egg: how far along the ray, or -1. h tells how squarely it was hit (for soft edges).
    float ttEgg(vec3 o, vec3 d, vec3 c, vec3 r, out float h){ vec3 q = (o - c) / r, e = d / r; float a = dot(e, e), b = dot(q, e), k = dot(q, q) - 1.0; h = b * b - a * k; if (h < 0.0) return -1.0; float t = (-b - sqrt(h)) / a; h = clamp(h / (b * b + 1e-4) * 5.0, 0.0, 1.0); return k < 0.0 ? -1.0 : t; }
    vec3 ttTree(vec3 p, float lod){ // what a point on the lit tree looks like from afar
      float n = fract(sin(dot(floor(p * 3.1), vec3(12.98, 78.23, 37.7))) * 43758.5); vec3 lamp = ttLamps(p, lod), wide = ttLamps(p, 4.6);
      return vec3(0.012, 0.04, 0.016) * (0.5 + n) + wide * vec3(0.10, 0.16, 0.09) + lamp * 1.5; }
    vec3 ttTrace(vec3 o, vec3 d, float rough){
      float best = 1e4, h, t; vec3 col = textureLod(tWorld, d, 0.6 + rough * 7.0).rgb * 1.6;
      if (d.y < -0.01){ t = -o.y / d.y; vec3 p = o + d * t; float r = length(p.xz); if (t > 0.0 && r < 41.0){ best = t; float w = exp(-dot(p.xz - vec2(0.0, -31.0), p.xz - vec2(0.0, -31.0)) * 0.006); col = uFloorC * (0.35 + 1.6 * w * vec3(1.0, 0.6, 0.3)) * (0.75 + 0.25 * step(0.12, fract(p.x * 0.66))); if (r < 8.2) col = r > 7.7 ? vec3(0.6) : vec3(0.27, 0.012, 0.025); } }
      { // the tree: a cone of needles with the string lights on it
        float k = uTree.x / uTree.w, A = uTree.y + uTree.w; vec3 q = o - vec3(0.0, A, 0.0); float a = d.x * d.x + d.z * d.z - k * k * d.y * d.y, b = q.x * d.x + q.z * d.z - k * k * q.y * d.y, c = q.x * q.x + q.z * q.z - k * k * q.y * q.y, disc = b * b - a * c;
        if (c < 0.0 && q.y < 0.0) t = 0.12; else { t = -1.0; if (disc > 0.0){ disc = sqrt(disc); float t0 = (-b - disc) / a, t1 = (-b + disc) / a; t = min(t0, t1); if (t < 0.0 || q.y + d.y * t > 0.0) t = max(t0, t1); if (t < 0.0 || q.y + d.y * t > 0.0) t = -1.0; } }
        if (t > 0.0 && t < best){ vec3 p = o + d * t; if (p.y > uTree.y){ best = t; col = ttTree(p, clamp(rough * 5.0 + t * 0.03, 0.0, 4.0)); } } }
      for (int i = 0; i < ${NB}; i++){ if (i >= uBallN) break; vec4 b = uBall[i]; if (distance(o, b.xyz) < b.w * 1.06) continue; // never its own ball
        t = ttEgg(o, d, b.xyz, vec3(b.w), h); if (t > 0.0 && t < best){ best = mix(best, t, step(0.4, h)); vec3 p = o + d * t, n = (p - b.xyz) / b.w; vec4 c = uBallC[i]; vec3 r = reflect(d, n);
          vec3 s = c.rgb * (0.1 + 0.5 * max(n.y, 0.0) + textureLod(tWorld, r, 3.0).rgb * 2.0) + (c.rgb * 0.7 + 0.2) * pow(max(dot(r, normalize(vec3(10.0, 24.0, 14.0))), 0.0), 30.0) * 1.6 + 0.12 * pow(1.0 - abs(dot(n, d)), 3.0) + c.rgb * ttLamps(p, 3.0) * 0.8;
          col = mix(col, s, smoothstep(0.0, 0.1 + rough, h)); } }
      { vec3 e = uElfP + vec3(0.0, 0.8, 0.0) - o; float al = dot(e, d); if (al > 0.0 && dot(e, e) - al * al < 1.7){ // the elf: boots, coat, belt, head, beard rim, hat, bobble
          vec3 eo = (uElf * vec4(o, 1.0)).xyz, ed = mat3(uElf) * d, L = mat3(uElf) * normalize(vec3(10.0, 24.0, 14.0));
          #define EGG(cx, rx, cc) t = ttEgg(eo, ed, cx, rx, h); if (t > 0.0 && t < best){ best = t; vec3 n = normalize((eo + ed * t - (cx)) / ((rx) * (rx))); col = mix(col, (cc) * (0.22 + 0.85 * max(dot(n, L), 0.0) + 0.25 * max(-dot(n, ed), 0.0)), smoothstep(0.0, 0.08 + rough * 0.6, h)); }
          EGG(vec3(0.0, 0.62, 0.0), vec3(0.3, 0.42, 0.29), uElfC[0]) EGG(vec3(0.0, 1.13, 0.0), vec3(0.28, 0.27, 0.27), uElfC[2]) EGG(vec3(0.0, 1.27, -0.02), vec3(0.32, 0.09, 0.32), uElfC[3]) EGG(vec3(0.0, 1.5, -0.1), vec3(0.2, 0.36, 0.2), uElfC[1]) EGG(vec3(0.0, 1.86, -0.24), vec3(0.09), uElfC[3])
          EGG(vec3(0.13, 0.16, 0.04), vec3(0.1, 0.24, 0.15), uElfC[1] * 0.7) EGG(vec3(-0.13, 0.16, 0.04), vec3(0.1, 0.24, 0.15), uElfC[1] * 0.7) } }
      { vec3 e = uStarP - o; float al = dot(e, d), m = dot(e, e) - al * al; if (al > 0.0 && al < best + 3.0) col += vec3(3.4, 2.1, 0.7) * exp(-m * (0.9 - rough * 0.6)); }
      return min(col, vec3(7.0)); }`;
  const GIFTS = /* glsl */ `
    uniform vec4 uBoxP[${NG}], uBoxH[${NG}], uBoxC[${NG}];
    vec4 ttGifts(vec3 o, vec3 d, float rough){ float best = 1e4; vec4 res = vec4(0.0);
      for (int i = 0; i < ${NG}; i++){ vec4 b = uBoxP[i], s = uBoxH[i]; vec3 q = o - b.xyz; float cy = b.w, sy = s.w;
        vec3 lo = vec3(q.x * cy - q.z * sy, q.y, q.x * sy + q.z * cy), ld = vec3(d.x * cy - d.z * sy, d.y, d.x * sy + d.z * cy), m = 1.0 / ld, k = abs(m) * s.xyz, a = -m * lo - k, c = -m * lo + k; float t = max(max(a.x, a.y), a.z), f = min(min(c.x, c.y), c.z);
        if (t < f && f > 0.0 && t < best && t > 0.0){ best = t; vec3 p = lo + ld * t; vec4 c4 = uBoxC[i]; float rib = max(step(abs(p.x), 0.09), step(abs(p.z), 0.09)); vec3 rc = c4.w < 0.5 ? vec3(0.62, 0.42, 0.12) : c4.w < 1.5 ? vec3(0.75) : vec3(0.5, 0.02, 0.04);
          res = vec4(mix(c4.rgb * 1.8 + 0.02, rc, rib) * (a.x > a.y && a.x > a.z ? 0.55 : a.z > a.y ? 0.85 : 0.4), exp(-max(p.y + s.y, 0.0) * rough * 0.9)); } }
      return res; }`;

  /* ---------- 3. Materials ---------- */
  const worldPos = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTW; varying vec3 vTO; varying vec2 vTU;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          w = instanceMatrix * w;
        #endif
        vTW = (modelMatrix * w).xyz; vTO = position; vTU = uv; }`); };
  // Ornaments: the reflection on the lacquer is ray traced near the elf; glitter flakes and brushed grain are worked out per point.
  let kinds = 0;
  for (const m of shiny) {
    const glitter = m.map || kinds++ % 4 === 1 ? 1 : 0, lit = m.emissiveIntensity > 0.8 && m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, rt); worldPos(sh); sh.uniforms.uFlake = U(glitter); sh.uniforms.uLit = U(lit ? 1 : 0);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vTW; varying vec3 vTO; varying vec2 vTU; uniform float uFlake, uLit;${live > 1 ? '' : ' uniform float uRt;'}\n${live > 1 ? TRACE : ''}`)
        .replace('#include <lights_fragment_maps>', live < 2 ? '#include <lights_fragment_maps>' : `#include <lights_fragment_maps>
          { vec3 tv = normalize(vTW - cameraPosition), tn = inverseTransformDirection(normal, viewMatrix); float nearE = uRt * (1.0 - smoothstep(9.0, 15.0, distance(vTW, uElfP)));
            if (nearE > 0.01){ vec3 hit = ttTrace(vTW + tn * 0.004, reflect(tv, tn), material.roughness);
              radiance = mix(radiance, hit * 1.25, nearE * 0.92);
              #ifdef USE_CLEARCOAT
                clearcoatRadiance = mix(clearcoatRadiance, hit * 1.25, nearE * 0.92);
              #endif
            } }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if (uLit > 0.5) { float face = abs(dot(normal, normalize(vViewPosition))); totalEmissiveRadiance *= mix(vec3(0.32, 0.2, 0.12), vec3(0.95, 0.85, 0.7), face * face); } // glowing gold keeps its shape
          if (uFlake > 0.5 && uRt > 0.0){ float dist = length(vViewPosition); vec3 c = floor(vTO * 74.0), r = fract(sin(vec3(dot(c, vec3(12.98, 78.23, 37.7)), dot(c, vec3(39.3, 11.1, 83.1)), dot(c, vec3(73.1, 52.2, 9.1)))) * 43758.5) - 0.5;
            vec3 fn = normalize(normalize(vTO) + r * 1.3); vec3 tv = normalize(vTW - cameraPosition); float s = pow(max(dot(reflect(tv, fn), normalize(vec3(0.4, 0.75, 0.5))), 0.0), 24.0) + pow(max(dot(reflect(tv, fn.zxy), normalize(vec3(-0.5, 0.2, 0.6))), 0.0), 24.0);
            totalEmissiveRadiance += (diffuseColor.rgb * 1.5 + 0.35) * s * 0.9 * (1.0 - smoothstep(7.0, 16.0, dist)) * uRt; }`);
    };
    m.customProgramCacheKey = () => 'tt-shiny' + (live > 1); m.needsUpdate = true;
  }
  // Needles: dark and soft inside, lit at the tips by the lamps that really hang there, snow lying where it can.
  // Thousands of twigs overlap, so their depth is drawn first with the simplest possible shader: after that the full light is
  // worked out only for the needles that are really seen. Twigs on the far side of the tree are skipped.
  const CULL = `{ vec3 tip = (instanceMatrix * vec4(1.0, 0.0, 0.0, 1.0)).xyz, out_ = vec3(normalize(tip.xz + 1e-4), ${(R0 / (TOP - LN)).toFixed(4)}); if (dot(normalize(out_.xzy), cameraPosition - tip) < -5.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`, pre = [];
  for (const f of foliage) {
    const cut = f.material.alphaTest, q = new T.InstancedMesh(f.geometry, new T.ShaderMaterial({ side: C.Double, colorWrite: false, uniforms: { tMap: U(f.material.map), uCut: U(cut) },
      vertexShader: `invariant gl_Position; varying vec2 vUv; void main(){ vUv = uv; vec4 mvPosition = vec4(position, 1.0); mvPosition = instanceMatrix * mvPosition; mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition; ${CULL} }`,
      fragmentShader: 'uniform sampler2D tMap; uniform float uCut; varying vec2 vUv; void main(){ if (texture2D(tMap, vUv).a < uCut) discard; gl_FragColor = vec4(1.0); }' }), 1);
    q.instanceMatrix = f.instanceMatrix; q.count = f.count; q.renderOrder = -3; q.frustumCulled = false; q.matrixAutoUpdate = false; f.parent.add(q); pre.push([f, q, cut]);
    // The lit pass then draws only where the depth is exactly the same (so it needs no holes punched, which is what lets the chip skip hidden needles early).
    const m = f.material; m.alphaTest = 0; m.depthFunc = 4; m.depthWrite = false; m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, rt, { tSnow: U(mapSnow), uFrost: U(0.2 + frost * 0.7) }); worldPos(sh);
      sh.vertexShader = sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n' + CULL); sh.vertexShader = 'invariant gl_Position;\n' + sh.vertexShader;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTW; varying vec3 vTO; varying vec2 vTU; uniform sampler2D tGlow, tSnow; uniform vec4 uTree; uniform vec3 uElfP; uniform float uFrost, uTime; float ttIn;')
        .replace('#include <emissivemap_fragment>', `
          { float r = length(vTW.xz), rs = max(0.35, uTree.x * (1.0 - (vTW.y - uTree.y) / uTree.w)), inside = clamp((rs + 0.45 - r) / 2.4, 0.0, 1.0);
            ttIn = inside; vec2 gu = vec2(atan(vTW.x, vTW.z) / 6.2831853, (vTW.y - uTree.y) / (uTree.z - uTree.y));
            vec3 g1 = textureLod(tGlow, gu, 2.6).rgb, g2 = textureLod(tGlow, gu, 4.4).rgb; vec3 lamp = g1 * g1 * 0.55 + g2 * g2 * 1.1;
            float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(vec3(l), diffuseColor.rgb, 0.72) * mix(vec3(1.0, 1.06, 1.02), vec3(0.14, 0.24, 0.27), inside * inside * (3.0 - 2.0 * inside));
            float s1 = texture2D(tSnow, vTW.xz * 0.23 + vTW.y * 0.11).a, s2 = texture2D(tSnow, vec2(vTU.x * 1.7, vTU.y * 1.1) + vTW.y * 0.37).a;
            float snow = smoothstep(0.68, 0.98, s1 * 0.74 + s2 * 0.34 + uFrost * 0.56) * (1.0 - inside) * smoothstep(0.35, 0.75, vTU.x + (s2 - 0.5) * 0.5);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.93, 1.02), snow);
            totalEmissiveRadiance += (diffuseColor.rgb * 1.5 + 0.012) * lamp * (1.0 - inside * 0.8); }`)
        // The lights, made light: moon with one look at the shadow map, sky, a warm heart, the elf's own glow. (The game's seven point lights with soft shadows, for every hidden needle too, were most of the cost of a picture.)
        .replace('#include <lights_fragment_begin>', `
          float ttSh = 1.0;
          #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
            { vec3 q = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w; if (receiveShadow && all(greaterThan(q.xy, vec2(0.0))) && all(lessThan(q.xy, vec2(1.0))) && q.z < 1.0) ttSh = texture2DCompare(directionalShadowMap[0], q.xy, q.z - 0.0012); }
          #endif
          float ttL = 0.35 + 0.65 * abs(dot(normal, directionalLights[0].direction)); vec3 ttE = vTW - uElfP - vec3(0.0, 1.4, 0.0);
          reflectedLight.directDiffuse += BRDF_Lambert(diffuseColor.rgb) * (directionalLights[0].color * ttL * ttSh * 0.95 + vec3(1.0, 0.86, 0.66) * (1.5 * exp(-dot(ttE, ttE) * 0.18) + 0.4 * exp(-(vTW.y - uTree.y) * 0.05)));
          vec3 geometryPosition = -vViewPosition, geometryNormal = normal, geometryViewDir = normalize(vViewPosition), geometryClearcoatNormal = vec3(0.0); vec3 iblIrradiance = vec3(0.0); vec3 irradiance = ambientLightColor + getHemisphereLightIrradiance(hemisphereLights[0], normal) + vec3(1.0, 0.72, 0.42) * 0.12 * (1.0 - ttIn);`)
        .replace('#include <lights_fragment_maps>', '');
    };
    m.customProgramCacheKey = () => 'tt-needles'; m.needsUpdate = true;
  }
  // The way three.js draws them by itself, for a chip on which "exactly the same depth" does not hold (checked once below, while the menu is up).
  const slowNeedles = (f, cut) => { const m = f.material; m.alphaTest = cut; m.depthFunc = 3; m.depthWrite = true; m.needsUpdate = true; };
  {
    const [f] = pre[0], b = f.onBeforeRender, a = f.onAfterRender; let look = null, tries = 0, wait = 0;
    const end = () => { f.onBeforeRender = b; f.onAfterRender = a; }, ready = () => { const p = G.camera.position; return !look && Math.hypot(p.x, p.z) > R0 + 6 && ++wait > 20; };
    let open_ = false; f.onBeforeRender = () => { if (ready()) { look = gl.createQuery(); gl.beginQuery(gl.ANY_SAMPLES_PASSED, look); open_ = true; } };
    f.onAfterRender = () => { if (open_) { gl.endQuery(gl.ANY_SAMPLES_PASSED); open_ = false; return; } if (!look || !gl.getQueryParameter(look, gl.QUERY_RESULT_AVAILABLE)) return;
      const seen = gl.getQueryParameter(look, gl.QUERY_RESULT); gl.deleteQuery(look); look = null; wait = 0; if (seen) return end(); if (++tries < 3) return;
      for (const [g, p, c] of pre) { p.visible = false; slowNeedles(g, c); } console.warn('gfx: needles drawn the slow way'); end(); };
  }
  // Floor: polished planks (or clear ice on the frosty trees) that mirror the lit tree, the gifts, the elf and the sky.
  const floorMat = floor[0].material; floorMat.envMapIntensity = 0.3;
  floorMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, rt, { tSnow: U(mapSnow), tRock: U(mapRock) }); worldPos(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vTW; varying vec3 vTO; varying vec2 vTU; uniform sampler2D tSnow, tRock;\n${live > 1 ? TRACE + GIFTS : 'uniform sampler2D tGlow; uniform vec4 uTree; vec3 ttLamps(vec3 p, float lod){ vec3 g = textureLod(tGlow, vec2(atan(p.x, p.z) / 6.2831853, (p.y - uTree.y) / (uTree.z - uTree.y)), lod).rgb; return g * g * 1.6; }'}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec4 fA = texture2D(tSnow, vTW.xz / 9.0), fB = texture2D(tRock, vTW.xz / 21.0), fC = texture2D(tSnow, vTW.zx / 2.3); float rim = length(vTW.xz), rimSnow = smoothstep(34.0, 41.0, rim + (fA.a - 0.5) * 11.0 + (fC.a - 0.5) * 3.0);
        ${icy ? `float deep = texture2D(tRock, vTW.xz / 21.0 + normalize(vTW - cameraPosition).xz * 0.035).a, crack = smoothstep(0.5, 0.6, fB.a), under = smoothstep(0.5, 0.62, deep);
          diffuseColor.rgb = mix(vec3(0.02, 0.07, 0.13), vec3(0.07, 0.17, 0.26), fA.a) + vec3(0.28, 0.4, 0.5) * crack * 0.5 + vec3(0.1, 0.2, 0.28) * under * 0.6; roughnessFactor = 0.05 + crack * 0.3;`
        : `diffuseColor.rgb *= mix(0.62, 0.95, fA.a) * vec3(0.86, 0.8, 0.8); roughnessFactor = 0.13 + 0.22 * smoothstep(0.35, 0.7, fA.a);`}
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.71, 0.86) * (0.7 + 0.4 * fC.a), rimSnow); roughnessFactor = mix(roughnessFactor, 0.95, rimSnow);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 lp = ttLamps(vec3(vTW.x, uTree.y + 2.0, vTW.z), 5.0) * exp(-max(rim - uTree.x, 0.0) * 0.28) * 0.35; reflectedLight.indirectDiffuse += diffuseColor.rgb * lp; reflectedLight.directSpecular *= 0.22; // the lowest lamps light the boards
          ${live < 2 ? '' : `if (uRt > 0.01 && rimSnow < 0.98){ vec3 tv = normalize(vTW - cameraPosition), tn = normalize(vec3((fA.x - 0.5) * 0.05 + (fC.x - 0.5) * 0.025, 1.0, (fA.y - 0.5) * 0.05 + (fC.y - 0.5) * 0.025)), rd = reflect(tv, tn);
            float fr = ${icy ? '0.09' : '0.06'} + 0.94 * pow(1.0 - max(dot(tn, -tv), 0.0), 5.0); vec3 hit = ttTrace(vTW, rd, roughnessFactor); vec4 gf = ttGifts(vTW + vec3(0.0, 0.01, 0.0), rd, roughnessFactor * 2.0); hit = mix(hit, gf.rgb, gf.a);
            reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, hit * fr * ${icy ? '1.5' : '1.35'}, uRt * (1.0 - rimSnow)); }`} }`);
  };
  floorMat.customProgramCacheKey = () => 'tt-floor' + icy + (live > 1); floorMat.needsUpdate = true;

  // Disco beams: soft shafts of coloured light instead of hard white cones.
  const beams = []; for (const p of G.plats) if (p.type === 'disco') for (const b of p.parts.beams.children) {
    beams.push([b, b.material]); b.material = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: C.Double, blending: C.Add, uniforms: { uC: U(b.material.color) }, vertexShader: 'varying vec3 vN, vV; varying float vY; void main(){ vec4 q = modelViewMatrix * vec4(position, 1.0); vY = uv.y; vN = normalMatrix * normal; vV = -q.xyz; gl_Position = projectionMatrix * q; }',
      fragmentShader: `uniform vec3 uC; varying vec3 vN, vV; varying float vY; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uC * f * f * smoothstep(0.0, 0.9, vY) * 0.13, 1.0);${OUT}}` }); }

  /* ---------- 4. Snow ----------
     Every flake has its own place and speed, kept in a small picture and moved on the graphics chip: it falls, is carried by
     turning currents and by the wind round the tree, is swept aside by the elf, and settles when it meets needles or floor. */
  const SIDE = 64, BOX = 30, snow = (() => {
    const mk = () => new T.WebGLRenderTarget(SIDE, SIDE, { count: 2, type: C.Half, depthBuffer: false, minFilter: C.Nearest, magFilter: C.Nearest }); let a = mk(), b = mk(), first = 1; const last = V(0, 0, 0), mid = V(0, 0, 0);
    const u = { tPos: U(null), tVel: U(null), uShift: U(V(0, 0, 0)), uMid: U(mid), uElfAt: U(V(0, 0, 0)), uElfV: U(V(0, 0, 0)), uDt: U(0), uTime: time, uFirst: U(1), uStorm: U(still ? 0.3 : 0.55 + storm * 0.45), uTree: rt.uTree };
    const sim = new T.RawShaderMaterial({ glslVersion: '300 es', uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'in vec3 position; void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `precision highp float; precision highp sampler2D; layout(location = 0) out vec4 oPos; layout(location = 1) out vec4 oVel;
        uniform sampler2D tPos, tVel; uniform vec3 uShift, uMid, uElfAt, uElfV; uniform float uDt, uTime, uFirst, uStorm; uniform vec4 uTree;
        vec3 h(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
        vec3 curl(vec3 p){ return vec3(cos(p.y * 1.3 + uTime * 0.4) - sin(p.z * 1.1), 0.4 * (cos(p.z * 1.2 - uTime * 0.3) - sin(p.x * 1.4)), cos(p.x * 1.1 + uTime * 0.2) - sin(p.y * 1.5)); }
        void main(){ ivec2 c = ivec2(gl_FragCoord.xy); vec4 p = texelFetch(tPos, c, 0), v = texelFetch(tVel, c, 0); vec3 r = h(vec2(c) + fract(uTime) * 61.0);
          if (uFirst > 0.5) { p = vec4((r - 0.5) * ${BOX}.0, 1.0); v = vec4(0.0); }
          p.xyz -= uShift; p.w = min(1.0, p.w + uDt * 1.5);
          vec3 w = p.xyz + uMid; float rad = length(w.xz) + 0.01, rs = max(0.35, uTree.x * (1.0 - (w.y - uTree.y) / uTree.w)), round_ = exp(-abs(rad - rs - 1.6) * 0.35);
          vec3 want = vec3(0.0, -0.9 - 0.5 * r.x - uStorm * 0.4, 0.0) + curl(w * 0.16) * (0.5 + uStorm * 0.5) + vec3(-w.z, 0.12, w.x) / rad * (0.5 + 1.7 * round_) * uStorm;
          vec3 d = p.xyz - uElfAt; float q = length(d) + 0.05, near = exp(-q * q / 1.6); want += (uElfV * 0.75 + d / q * length(uElfV) * 0.45 + cross(vec3(0.0, 1.0, 0.0), d / q) * length(uElfV) * 0.5) * near;
          v.xyz += (want - v.xyz) * min(1.0, uDt * (1.6 + near * 10.0)); p.xyz += v.xyz * uDt; w = p.xyz + uMid;
          vec3 e = abs(p.xyz); bool gone = w.y < 0.02 || (w.y > uTree.y && w.y < uTree.y + uTree.w && rad < rs - 0.5);
          if (max(e.x, max(e.y, e.z)) > ${BOX / 2}.0) { p.xyz = mod(p.xyz + ${BOX / 2}.0, ${BOX}.0) - ${BOX / 2}.0; p.w = 0.0; }
          if (gone) { p = vec4((r - 0.5) * ${BOX}.0, 0.0); p.y = abs(p.y); v = vec4(0.0); }
          oPos = p; oVel = v; }` });
    const n = SIDE * SIDE, id = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = (i * 2371) % n; id[i * 3] = k % SIDE; id[i * 3 + 1] = (k / SIDE) | 0; id[i * 3 + 2] = (i * 0.618) % 1; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(id, 3));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tPos: U(null), uMid: U(mid), uPx: world.userData.px, uClear: U(6), tGlow: rt.tGlow, uTree: rt.uTree, uMoonC: moonCol },
      vertexShader: `uniform highp sampler2D tPos; uniform vec3 uMid, uMoonC; uniform float uPx, uClear; uniform sampler2D tGlow; uniform vec4 uTree; varying vec4 vC; varying float vSoft;
        void main(){ vec4 p = texelFetch(tPos, ivec2(position.xy), 0); vec3 w = p.xyz + uMid; vec4 q = viewMatrix * vec4(w, 1.0); float d = max(-q.z, 0.1), s = (0.036 + 0.06 * position.z * position.z) * ${(1.1 + storm * 0.12).toFixed(2)} * uPx / d;
          vec3 g = textureLod(tGlow, vec2(atan(w.x, w.z) / 6.2831853, (w.y - uTree.y) / (uTree.z - uTree.y)), 3.6).rgb; float rs = max(0.35, uTree.x * (1.0 - (w.y - uTree.y) / uTree.w));
          vec3 c = uMoonC * 0.55 + vec3(0.12) + g * g * 1.6 * exp(-abs(length(w.xz) - rs) * 0.35);
          float a = p.w * smoothstep(1.2, 3.5, d) * mix(0.35, 1.0, smoothstep(uClear * 0.55, uClear, d)) * smoothstep(${BOX / 2}.0, ${BOX / 2 - 5}.0, length(p.xyz)); // flakes between the camera and the elf stay faint
          vC = vec4(c, a * min(1.0, s * s * 0.5)); vSoft = clamp(s / 14.0, 0.0, 1.0); gl_PointSize = clamp(s, 1.6, 15.0); gl_Position = projectionMatrix * q; }`,
      fragmentShader: `varying vec4 vC; varying float vSoft; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC.rgb, vC.a * smoothstep(1.0, 0.25, r));${OUT}}` });
    const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 3; pts.matrixAutoUpdate = false; pts.visible = false; world.add(pts);
    return { pts, sim, m, reset() { first = 1; }, count(k) { pts.visible = k > 0; g.setDrawRange(0, k); }, u,
      step(dt, elf, vel) {
        const jump = last.distanceToSquared(elf) > 100; mid.set(elf.x, elf.y + 2.5, elf.z); u.uShift.value.subVectors(mid, last); last.copy(mid); u.uFirst.value = first || jump ? 1 : 0; first = 0;
        u.uElfAt.value.set(0, -1.8, 0); u.uElfV.value.copy(vel); u.uDt.value = Math.min(dt, 0.04); u.tPos.value = a.textures[0]; u.tVel.value = a.textures[1]; K.draw(R, sim, b); R.setRenderTarget(null); const t = a; a = b; b = t; m.uniforms.tPos.value = a.textures[0];
      } };
  })();

  /* ---------- 5. Air ----------
     A layer of cloud half way up the tree, steam from the fireplace chimney and the northern lights, marched ray by ray in a
     small picture. Nothing here is ever drawn between the camera and the elf or the next hop (uClear). */
  const near = U(0.1), far = U(2600), depth = U(null), low = { vol: null, raw: null, rays: null };
  const LIN = 'uniform float uNear, uFar; float lin(float z){ return uNear * uFar / (uFar - z * (uFar - uNear)); }', DITH = 'fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))';
  const cloudY = TOP * 0.56, volU = {
    tDepth: depth, tCloud: U(K.cloudTexture()), tSoft: U(mapSnow), tGlow: rt.tGlow, uTree: rt.uTree, uInvP: U(new T.Matrix4()), uCamW: U(new T.Matrix4()), uCam: U(V(0, 0, 0)), uSun: U(moon), uMoonC: moonCol, uSky: skyCol, uHaze: haze,
    uTime: time, uSlab: U(new T.Vector4(cloudY - 6, cloudY + 5, 0.52 - storm * 0.02, 1)), uClear: U(12), uAur: U(auroraOf), uNear: near, uFar: far, uChim: U(V(0, 8.2, -38.2)) };
  const volFrag = `precision highp sampler3D; uniform sampler2D tDepth, tSoft, tGlow; uniform sampler3D tCloud; uniform mat4 uInvP, uCamW; uniform vec3 uCam, uSun, uMoonC, uSky, uHaze, uChim; uniform vec4 uSlab, uTree; uniform float uTime, uClear, uAur; varying vec2 vUv; ${LIN}
    float cloud(vec3 p, float fine){ float h = (p.y - uSlab.x) / (uSlab.y - uSlab.x), r = length(p.xz); vec3 q = p * vec3(0.0095, 0.03, 0.0095) + vec3(uTime * 0.0021, 0.0, uTime * 0.0013); float n = texture(tCloud, q).r;
      if (fine > 0.5) n = n * 0.68 + texture(tCloud, q * vec3(4.1, 2.6, 4.1) + 0.31).r * 0.32;
      float shape = smoothstep(0.0, 0.22, h) * smoothstep(1.0, 0.35, h); float thin = smoothstep(7.0, 26.0, r) * smoothstep(330.0, 130.0, r);
      return clamp((n * (0.55 + 0.45 * shape) - uSlab.z + 0.10 * thin - 0.06) * 4.2, 0.0, 1.0) * shape * (0.25 + 0.75 * thin); }
    void main(){
      float z = texture2D(tDepth, vUv).r; vec4 v = uInvP * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 dv = normalize(v.xyz / v.w), rd = mat3(uCamW) * dv; float tMax = z >= 0.99999 ? 1e5 : lin(z) / max(-dv.z, 0.05), dith = ${DITH};
      vec3 sum = vec3(0.0); float Tr = 1.0;
      // Clouds
      float ia = (uSlab.x - uCam.y) / rd.y, ib = (uSlab.y - uCam.y) / rd.y, t0 = max(min(ia, ib), uClear), t1 = min(min(max(ia, ib), tMax), 430.0);
      if (t1 > t0 && uSlab.w > 0.0){
        t1 = min(t1, t0 + 210.0); float st = (t1 - t0) / float(STEPS), t = t0 + st * dith, mu = dot(rd, uSun), ph = 0.5 + 1.5 * pow(max(mu * 0.5 + 0.5, 0.0), 8.0);
        for (int i = 0; i < STEPS; i++){ vec3 p = uCam + rd * t; float de = cloud(p, 1.0);
          if (de > 0.003){ float hh = (p.y - uSlab.x) / (uSlab.y - uSlab.x);
            #ifdef SHADE
              float sh = exp(-(cloud(p + uSun * 5.0, 0.0) + de * 0.5) * 2.4);
            #else
              float sh = exp(-de * 1.6) * (0.35 + 0.65 * hh);
            #endif
            float r = length(p.xz); vec3 lit = uMoonC * sh * ph * 0.72 + (uSky * 2.4 + uHaze * 0.5) * (0.5 + 0.5 * hh) + vec3(1.0, 0.5, 0.25) * 0.045 * (1.0 - hh) + textureLod(tGlow, vec2(atan(p.x, p.z) / 6.2831853, (p.y - uTree.y) / (uTree.z - uTree.y)), 6.0).rgb * 1.5 * exp(-max(r - uTree.x * 0.6, 0.0) * 0.11);
            float a = (1.0 - exp(-de * st * 0.16)) * smoothstep(uClear, uClear + 22.0, t) * exp(-t * 0.0022) * uSlab.w; sum += Tr * a * lit; Tr *= 1.0 - a; if (Tr < 0.04) break; }
          t += st; } }
      // Steam and smoke from the chimney: a column that widens and breaks up as it rises
      { vec3 c = uChim + vec3(0.0, 13.0, 0.0), rr = vec3(5.0, 13.5, 5.0), o = (uCam - c) / rr, d = rd / rr; float a = dot(d, d), b = dot(o, d), k = dot(o, o) - 1.0, h = b * b - a * k;
        if (h > 0.0){ h = sqrt(h); float s0 = max((-b - h) / a, 0.0), s1 = min((-b + h) / a, tMax); if (s1 > s0){ float st = (s1 - s0) / 7.0, t = s0 + st * dith;
          for (int i = 0; i < 7; i++){ vec3 q = o + d * t; float y = q.y * 0.5 + 0.5, w = 0.1 + 0.7 * y * y; vec2 bend = vec2(sin(y * 5.0 + uTime * 0.5), cos(y * 4.0 + uTime * 0.4)) * 0.16 * y;
            float e = (1.0 - smoothstep(0.1, 1.0, length(q.xz - bend) / w)) * (1.0 - smoothstep(0.4, 1.0, y)) * smoothstep(0.0, 0.04, y), n = texture(tCloud, vec3(q.x, q.y * 0.6 - uTime * 0.09, q.z) * 0.6).r, de = clamp((n - (1.0 - e * 0.9) * 0.7) * 3.0, 0.0, 1.0) * smoothstep(0.0, 0.1, e);
            float al = 1.0 - exp(-de * st * 0.5); sum += Tr * al * (uMoonC * 0.35 + uSky * 1.5 + vec3(1.0, 0.45, 0.15) * 1.1 * exp(-y * 7.0)); Tr *= 1.0 - al; t += st; } } } }
      // Northern lights: curtains hung from a bent line, followed upwards along the ray
      if (uAur > 0.0 && z >= 0.99999 && rd.y > 0.02){ vec3 au = vec3(0.0); for (int i = 0; i < AUR; i++){ float hh = (float(i) + dith) / float(AUR), t = (0.55 + hh * 0.75) / (rd.y + 0.16); vec2 p = rd.xz * t;
          float n = texture2D(tSoft, p * 0.16 + vec2(uTime * 0.003, 0.0)).a, line = abs(n - 0.5 + 0.10 * sin(p.x * 2.1 + p.y + uTime * 0.08)), ray = 0.25 + 1.5 * smoothstep(0.3, 0.75, texture2D(tSoft, p * 2.3 + uTime * 0.006).a);
          float e = smoothstep(0.055, 0.0, line) * ray * exp(-hh * 2.6) * smoothstep(0.0, 0.08, hh); au += e * mix(vec3(0.10, 1.0, 0.45), vec3(0.55, 0.2, 1.0), smoothstep(0.15, 0.9, hh)); }
        sum += Tr * au / float(AUR) * uAur * 3.4 * smoothstep(0.02, 0.22, rd.y); }
      gl_FragColor = vec4(sum, Tr); }`;
  const vol = { 2: K.pass(volFrag, volU, { STEPS: 7, AUR: 6 }), 3: K.pass(volFrag, volU, { STEPS: 13, AUR: 10, SHADE: 1 }) };
  // The marching starts at a scattered depth; averaging three by three turns that scatter into smooth cloud.
  const calm = K.pass(`uniform sampler2D tB, tDepth; uniform vec2 uPx; varying vec2 vUv; ${LIN}
    void main(){ float d = lin(texture2D(tDepth, vUv).r), w = 0.0; vec4 s = vec4(0.0); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++){ vec2 u = vUv + vec2(float(x), float(y)) * uPx; float l = lin(texture2D(tDepth, u).r), q = 1.0 / (0.05 + abs(l - d) / min(d, l)); s += texture2D(tB, u) * q; w += q; } gl_FragColor = s / w; }`, { tB: U(null), tDepth: depth, uPx: U(new T.Vector2()), uNear: near, uFar: far });
  // Light rays: what shines around the star (or the moon) is smeared outward; needles in front leave dark shafts.
  const rays = K.pass(`uniform sampler2D tB, tDepth; uniform vec2 uAt; uniform float uAspect, uSize, uMoonK; varying vec2 vUv;
    void main(){ vec2 st = (uAt - vUv) / 14.0 * 0.95, p = vUv + st * ${DITH}; vec3 s = vec3(0.0); float w = 1.0;
      for (int i = 0; i < 14; i++){ vec2 q = clamp(p, 0.003, 0.997), e = (q - uAt) * vec2(uAspect, 1.0); float g = exp(-dot(e, e) * uSize); vec3 c = min(texture2D(tB, q).rgb, vec3(4.0)) * g; if (uMoonK > 0.5) c = vec3(g) * step(0.99999, texture2D(tDepth, q).r); s += c * w; w *= 0.93; p += st; }
      gl_FragColor = vec4(s / 14.0, 1.0); }`, { tB: U(null), tDepth: depth, uAt: U(new T.Vector2()), uAspect: U(1), uSize: U(20), uMoonK: U(0) });

  /* ---------- 6. Lens ---------- */
  const bright = K.pass(`uniform sampler2D tB; uniform vec2 uPx; uniform float uT; varying vec2 vUv;
    vec3 g(vec2 o){ vec3 c = min(texture2D(tB, vUv + o * uPx).rgb, vec3(9.0)); float l = max(c.r, max(c.g, c.b)), k = clamp(l - uT + 0.25, 0.0, 0.5); k = k * k * 2.0 * step(l, uT + 0.25) + step(uT + 0.25, l) * (l - uT); return c * k / max(l, 1e-3) / (1.0 + l * 0.35); }
    void main(){ gl_FragColor = vec4((g(vec2(-1.0, -1.0)) + g(vec2(1.0, -1.0)) + g(vec2(-1.0, 1.0)) + g(vec2(1.0, 1.0))) * 0.25, 1.0); }`, { tB: U(null), uPx: U(new T.Vector2()), uT: U(0.92) });
  const down = K.pass('uniform sampler2D tB; uniform vec2 uPx; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tB, vUv).rgb * 0.5 + (texture2D(tB, vUv + uPx).rgb + texture2D(tB, vUv - uPx).rgb + texture2D(tB, vUv + vec2(uPx.x, -uPx.y)).rgb + texture2D(tB, vUv + vec2(-uPx.x, uPx.y)).rgb) * 0.125, 1.0); }', { tB: U(null), uPx: U(new T.Vector2()) });
  const upF = K.pass(`uniform sampler2D tB, tC; uniform vec2 uPx; uniform float uK; varying vec2 vUv; void main(){ vec3 s = texture2D(tB, vUv).rgb * 0.25; s += (texture2D(tB, vUv + vec2(uPx.x, 0.0)).rgb + texture2D(tB, vUv - vec2(uPx.x, 0.0)).rgb + texture2D(tB, vUv + vec2(0.0, uPx.y)).rgb + texture2D(tB, vUv - vec2(0.0, uPx.y)).rgb) * 0.125;
      s += (texture2D(tB, vUv + uPx).rgb + texture2D(tB, vUv - uPx).rgb + texture2D(tB, vUv + vec2(uPx.x, -uPx.y)).rgb + texture2D(tB, vUv + vec2(-uPx.x, uPx.y)).rgb) * 0.0625; gl_FragColor = vec4(texture2D(tC, vUv).rgb + s * uK, 1.0); }`, { tB: U(null), tC: U(null), uPx: U(new T.Vector2()), uK: U(0.85) });
  const streak = K.pass('uniform sampler2D tB; uniform float uS; varying vec2 vUv; void main(){ vec3 s = max(texture2D(tB, vUv).rgb - 0.12, 0.0) * 0.16; float w = 0.16; for (int i = 1; i <= 6; i++){ float k = exp(-float(i) * 0.36) * 0.15, o = uS * float(i); s += (max(texture2D(tB, vUv + vec2(o, 0.0)).rgb - 0.12, 0.0) + max(texture2D(tB, vUv - vec2(o, 0.0)).rgb - 0.12, 0.0)) * k; w += 2.0 * k; } gl_FragColor = vec4(s / w, 1.0); }', { tB: U(null), uS: U(0) });
  const finU = { tScene: U(null), tDepth: depth, tVol: U(null), tRays: U(null), tGlow2: U(null), tStreak: U(null), uLow: U(new T.Vector2(1, 1)), uVol: U(0), uRay: U(V(0, 0, 0)), uBloom: U(0.3), uStr: U(0), uAspect: U(1), uNear: near, uFar: far };
  const fin = K.pass(`uniform sampler2D tScene, tDepth, tVol, tRays, tGlow2, tStreak; uniform vec2 uLow; uniform float uVol, uBloom, uStr; uniform vec3 uRay; varying vec2 vUv; ${LIN}
    void main(){ vec2 e = vUv - 0.5; float k = dot(e, e); vec3 c = texture2D(tScene, vUv).rgb;
      if (uVol > 0.5){ // the small picture of the air, laid back with the depth as a guide so edges stay crisp
        float d = lin(texture2D(tDepth, vUv).r); vec2 g = vUv * uLow - 0.5, b = floor(g), f = g - b; vec4 s = vec4(0.0); float w = 0.0;
        for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++){ vec2 o = vec2(float(x), float(y)), u = (b + o + 0.5) / uLow; float l = lin(texture2D(tDepth, u).r), q = mix(1.0 - f.x, f.x, o.x) * mix(1.0 - f.y, f.y, o.y); q = (q + 0.002) / (0.03 + abs(l - d) / min(d, l)); s += texture2D(tVol, u) * q; w += q; }
        s /= w; c = c * s.a + s.rgb; }
      if (uRay.x > 0.0) c += texture2D(tRays, vUv).rgb * uRay;
      c += texture2D(tGlow2, vUv).rgb * uBloom; if (uStr > 0.0){ vec3 t = texture2D(tStreak, vUv).rgb; c += mix(vec3(dot(t, vec3(0.33))), t, 0.55) * vec3(0.62, 0.82, 1.25) * uStr; }
      c *= 1.0 - k * 0.42; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(l), c, 1.06), 0.0);
      gl_FragColor = vec4(c, 1.0);${OUT}}`, finU, {}, { toneMapped: true });

  /* ---------- 7. Quality ---------- */
  let W = 0, H = 0, sceneRT = null, pyr = [], ups = [], sA = null, sB = null, dead = false;
  const cams = [G.camera, G.camera2]; for (const c of cams) { c.far = 2600; c.updateProjectionMatrix(); }
  const free = () => { for (const t of [sceneRT, sA, sB, low.vol, low.raw, low.rays, ...pyr, ...ups]) if (t) { t.depthTexture && t.depthTexture.dispose(); t.dispose(); } sceneRT = sA = sB = low.vol = low.raw = low.rays = null; pyr = []; ups = []; };
  const build = (w, h) => {
    free(); W = w; H = h; const l = gov.level, dt = new T.DepthTexture(w, h, C.UInt);
    sceneRT = K.target(w, h, { depthBuffer: true, depthTexture: dt, samples: l > 2 ? 4 : 0 }); depth.value = dt; finU.tScene.value = sceneRT.texture; finU.uAspect.value = rays.uniforms.uAspect.value = w / h;
    let a = w >> 1, b = h >> 1; for (let i = 0; i < 6 && Math.min(a, b) > 6; i++, a >>= 1, b >>= 1) { pyr.push(K.target(a, b)); if (i) ups.push(0); }
    ups = pyr.slice(0, -1).map((t) => K.target(t.width, t.height)); finU.tGlow2.value = ups[0].texture;
    if (l > 1) { const k = l > 2 ? 3 : 4; low.vol = K.target(w / k, h / k); low.raw = K.target(w / k, h / k); low.rays = K.target(w / 4, h / 4); finU.tVol.value = low.vol.texture; finU.tRays.value = low.rays.texture; finU.uLow.value.set(low.vol.width, low.vol.height); sA = K.target(w / 8, h / 6); sB = K.target(w / 8, h / 6); finU.tStreak.value = sB.texture; }
  };
  const gov = new K.Governor({ key: 'tt-gfx-level', start: 2, apply() { W = 0; } });
  window.__gfxLevel = () => gov.level; // the first-minutes check for slow phones waits until the light step has been tried

  /* What the reflections need to know: where the elf is, which ornaments are nearest, how the moving ones moved. */
  const inkOf = new Map(), pal = { bounce: [0.85, 0.42, 0.42], ice: [0.55, 0.75, 0.95], gift: [0.35, 0.12, 0.6], disco: [0.8, 0.8, 0.85], rocket: [0.75, 0.05, 0.05], lift: [0.95, 0.8, 0.85], holly: [0.03, 0.2, 0.08], glass: [0.5, 0.65, 0.75], bell: [0.8, 0.55, 0.12], cp: [0.9, 0.6, 0.1], top: [0.9, 0.6, 0.1], secret: [1, 0.7, 0.1], blink: [0.4, 0.1, 0.8] };
  const ink = (p) => { let c = inkOf.get(p); if (c) return c; c = pal[p.type]; if (!c) { const m = p.mat; c = [m.color.r, m.color.g, m.color.b]; if (m.map) { const q = document.createElement('canvas'); q.width = q.height = 1; const x = q.getContext('2d'); x.drawImage(m.map.image, 2, 2, 1, 1, 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; c = [0, 1, 2].map((i) => Math.pow(d[i] / 255, 2.2)); } } inkOf.set(p, c); return c; };
  const listed = [], prev = V(0, 0, 0), vel = V(0, 0, 0), tmp = V(0, 0, 0);
  const watch = (dt) => {
    const elf = G.elf(), P = elf.position; elf.updateMatrixWorld(); rt.uElf.value.copy(elf.matrixWorld).invert(); rt.uElfP.value.copy(P); const m = G.elfInk; rt.uElfC.value[0].setFromColor(m.green.color); rt.uElfC.value[1].setFromColor(m.red.color); rt.uElfC.value[2].setFromColor(m.skin.color); rt.uElfC.value[3].setFromColor(m.white.color);
    vel.subVectors(P, prev).multiplyScalar(1 / Math.max(dt, 0.004)); if (vel.lengthSq() > 900) vel.set(0, 0, 0); prev.copy(P);
    listed.length = 0; for (const p of G.plats) { if (p.type === 'box' || p.type === 'cloud' || p.type === 'stage' || Math.abs(p.c.y - P.y) > 7 || !p.mesh.visible) continue; p._d = p.c.distanceToSquared(P); if (p._d < 90) listed.push(p); }
    listed.sort((a, b) => a._d - b._d); const n = Math.min(NB, listed.length); rt.uBallN.value = n;
    for (let i = 0; i < n; i++) { const p = listed[i], c = ink(p); rt.uBall.value[i].set(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, p.r); rt.uBallC.value[i].set(c[0], c[1], c[2], 0); }
    rt.uStarP.value.copy(G.star.position);
  };
  const setLook = (l, was) => { if ((l > 1) !== (was > 1)) for (const m of [...shiny, floorMat]) m.needsUpdate = true; // the light steps leave the ray tracing out of the shaders altogether
     rt.uRt.value = l > 1 ? 1 : 0; snow.count(l > 2 ? 4096 : l > 1 ? 2200 : 0); for (const d of dust) d.visible = l < 2; };
  const bake = () => { // the world as the ornaments see it, once
    const c = new T.CubeCamera(1, 3000, cube); c.position.set(0, TOP * 0.45, 0); const s = new T.Scene(); s.background = new T.Color(0); s.add(world); c.update(R, s); scene.add(world);
  };
  const isFar = (p) => { tmp.copy(p).project(G.camera); return tmp; };
  const composeAir = (l) => {
    const cam = G.camera, u = volU; near.value = cam.near; far.value = cam.far; u.uInvP.value.copy(cam.projectionMatrixInverse); u.uCamW.value.copy(cam.matrixWorld); u.uCam.value.copy(cam.position);
    u.uClear.value = G.playing() || !G.menu() ? cam.position.distanceTo(rt.uElfP.value) + 4.5 : 26; K.draw(R, vol[l], low.raw); calm.uniforms.tB.value = low.raw.texture; calm.uniforms.uPx.value.set(1 / low.raw.width, 1 / low.raw.height); K.draw(R, calm, low.vol); finU.uVol.value = 1;
    // Rays: the star when it is near, else the moon.
    const s = rt.uStarP.value, ds = cam.position.distanceTo(s), k = smooth(30, 9, ds); let p = isFar(s), use = p.z < 1 && k > 0 && Math.max(Math.abs(p.x), Math.abs(p.y)) < 1.7, amt = k * 1.5, moonK = 0;
    if (!use) { tmp.copy(moon).multiplyScalar(900).add(cam.position); p = isFar(tmp.clone()); const o = Math.max(Math.abs(p.x), Math.abs(p.y)); use = p.z < 1 && o < 1.5; amt = 0.3 * smooth(1.5, 0.9, o); moonK = 1; }
    if (use) { const r = rays.uniforms; r.uAt.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5); r.tB.value = pyr[1].texture; r.uMoonK.value = moonK; r.uSize.value = moonK ? 60 : clamp(ds * ds * 0.09, 5, 60); }
    if (moonK) finU.uRay.value.copy(moonCol.value).multiplyScalar(use ? amt : 0); else finU.uRay.value.set(1.0, 0.72, 0.35).multiplyScalar(amt);
    return use;
  };
  const picture = (l) => {
    R.setRenderTarget(sceneRT); R.clear(); R.render(scene, G.camera);
    const b = bright.uniforms; b.tB.value = sceneRT.texture; b.uPx.value.set(1 / W, 1 / H); b.uT.value = G.bloom.threshold; K.draw(R, bright, pyr[0]);
    for (let i = 1; i < pyr.length; i++) { down.uniforms.tB.value = pyr[i - 1].texture; down.uniforms.uPx.value.set(1 / pyr[i - 1].width, 1 / pyr[i - 1].height); K.draw(R, down, pyr[i]); }
    for (let i = ups.length - 1; i >= 0; i--) { const s = i === ups.length - 1 ? pyr[i + 1] : ups[i + 1], u = upF.uniforms; u.tB.value = s.texture; u.tC.value = pyr[i].texture; u.uPx.value.set(1 / s.width, 1 / s.height); u.uK.value = 0.92; K.draw(R, upF, ups[i]); }
    finU.uVol.value = 0; finU.uRay.value.set(0, 0, 0); finU.uStr.value = 0; finU.uBloom.value = 0.2;
    if (l > 1) {
      if (composeAir(l)) K.draw(R, rays, low.rays);
      const s = streak.uniforms; s.tB.value = pyr[2].texture; s.uS.value = 0.9 / sA.width; K.draw(R, streak, sA); s.tB.value = sA.texture; s.uS.value = 5.5 / sA.width; K.draw(R, streak, sB); finU.uStr.value = 0.55;
    }
    K.draw(R, fin, null);
  };
  const plain = () => { // back to the game's own look, for good
    dead = true; scene.remove(world); for (const [b, m] of beams) b.material = m; for (const [f, q, cut] of pre) { q.removeFromParent(); slowNeedles(f, cut); } for (const o of room) o.visible = true; for (const d of dust) d.visible = true; window.__gfxLevel = null;
    for (const m of [...shiny, floorMat, ...foliage.map((f) => f.material)]) { m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => 'plain'; m.needsUpdate = true; } free();
    for (const c of cams) { c.far = 300; c.updateProjectionMatrix(); }
  };
  const sound = () => { for (const p of R.info.programs) if (!gl.getProgramParameter(p.program, gl.LINK_STATUS)) { console.warn('gfx: ' + (gl.getProgramInfoLog(p.program) || '').slice(0, 300) + ' ' + [...gl.getAttachedShaders(p.program) || []].map((s) => gl.getShaderInfoLog(s)).join(' ').slice(0, 900)); return false; } return true; };

  for (const o of room) o.visible = false;
  scene.add(world);
  // Chimney on top of the outdoor fireplace, and a snowy cap.
  inst(K.merge([[new T.BoxGeometry(3.4, 1.6, 2.6).translate(0, 8.2, -37.9), [0.26, 0.13, 0.1]], [new T.BoxGeometry(15, 0.35, 4).translate(0, 7.62, -37.4), [0.74, 0.82, 0.95]], [new T.BoxGeometry(13, 7.4, 0.5).translate(0, 3.7, -39.3), [0.24, 0.12, 0.09]]]), thing('glow = base * vec3(0.7, 0.32, 0.12) * 0.5;'), [{ p: V(0, 0, 0), s: V(1, 1, 1) }]);
  const before = scene.onBeforeRender; scene.onBeforeRender = function (r, s, c) { if (c === G.camera2) rt.uRt.value = 0; before.apply(this, arguments); };
  let baked = false, shown = 0;
  return {
    get level() { return gov.level; }, gov, rt, camera: G.camera, vol: volU, fin: finU, world, snow,
    /* dt = seconds since the last picture, t = the game's clock. Answers false when the game should draw by itself. */
    render(dt, t) {
      if (dead) return false; time.value = still ? t * 0.35 : t;
      try {
        world.userData.px.value = R.domElement.height * 1.05;
        if (!baked) { baked = true; bake(); }
        if (G.fast()) { if (live !== 0) { const was = live; live = 0; setLook(0, was); free(); W = 0; } if (shown++ === 1 && !sound()) { plain(); } return false; }
        gov.tick(dt * 1000, G.playing()); const c = R.domElement; if (W !== c.width || H !== c.height) build(c.width, c.height);
        if (live !== gov.level) { const was = live; live = gov.level; setLook(live, was); }
        if (live > 1) { watch(dt); snow.step(dt, rt.uElfP.value, vel); snow.m.uniforms.uClear.value = G.camera.position.distanceTo(rt.uElfP.value); }
        picture(live);
        if (shown < 3 && ++shown === 2) { // every shader of every step is built while the menu is up, so nothing stutters in play
          const q = K.target(4, 4); low.vol || (finU.tVol.value = null); for (const m of [vol[2], vol[3], calm, rays, streak]) K.draw(R, m, q); q.dispose(); R.setRenderTarget(null); if (!sound()) { plain(); return false; }
        }
        return true;
      } catch (e) { console.warn('gfx', e); plain(); return false; }
    },
  };
};
