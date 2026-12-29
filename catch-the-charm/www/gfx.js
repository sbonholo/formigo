/* Catch the Charm: the advanced picture. A separate layer over the game: it reads the game, never changes play.
   Rule of this file: it must be exactly as hard to find a charm as before. Nothing here looks at where the charms are,
   steam, sunbeams and dust stay outside the bowl while playing, and milk ripples come only from things everybody can see.
     1. Kitchen   a window behind the table: fractal hills, a little town, trees and marched clouds, painted once per world
     2. Trace     ray tracing written into the materials: milk, glaze, spoon and glass reflect the hero, bowl, table and window
     3. Materials milk with waves from a spectrum and simulated ripples, toasted and sugared cereal, glazed ceramic, woven cloth
     4. Bits      milk drops, crumbs and sugar that fly, fall and float
     5. Air       steam, sunbeams and floating dust, marched in a small picture; level (anamorphic) glints on polished metal
     6. Quality   three steps that adapt by themselves
   If anything here fails the game draws exactly as before. */
window.CharmGfx = function (T, G) {
  'use strict';
  const R = G.renderer, gl = R.getContext(); if (!(window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext)) return null;
  const K = window.GfxKit(T), { C, clamp, lerp, rng, soft } = K, V = (x, y, z) => new T.Vector3(x, y, z), U = (value) => ({ value }), scene = G.scene;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, time = U(0), sun = U(V(-8, 18, 7).normalize()), OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
  let level = 2;
  const relief = K.detailMap('soft'), rough = K.detailMap('rock'), rgb = (c) => { const q = new T.Color(c); return V(q.r, q.g, q.b); };

  /* ---------- 1. Kitchen ---------- */
  const paint = K.pass(`precision highp sampler3D; uniform sampler3D tCloud; uniform vec3 uSky, uHill, uSun; uniform float uNight, uSeed; varying vec2 vUv;
    float h1(float n){ return fract(sin(n * 127.1 + uSeed) * 43758.5453); } float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
    float fbm(float x){ float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++){ s += a * n1(x); x = x * 2.03 + 7.1; a *= 0.5; } return s; }
    float ridge(float x){ float s = 0.0, a = 0.55; for (int i = 0; i < 6; i++){ float n = 1.0 - abs(2.0 * n1(x) - 1.0); s += a * n * n; x = x * 2.07 + 3.7; a *= 0.5; } return s; }
    float box(vec2 p, vec2 b){ vec2 d = abs(p) - b; return max(d.x, d.y); }
    void main(){ vec2 p = vec2((vUv.x - 0.5) * 3.6, vUv.y); vec3 day = mix(vec3(1.0, 0.96, 0.86), uSky, 0.45); vec3 c = mix(mix(vec3(1.0, 0.95, 0.84), day, 0.4), mix(vec3(0.42, 0.70, 0.95), uSky, 0.35), smoothstep(0.25, 1.0, p.y)), dark = mix(vec3(0.10, 0.13, 0.32), vec3(0.03, 0.04, 0.14), p.y); c = mix(c, dark, uNight);
      vec2 s = vec2(-0.62, 0.86); float ds = distance(p, s); c += mix(vec3(1.0, 0.86, 0.5) * (exp(-ds * 3.2) * 0.55 + smoothstep(0.085, 0.07, ds)), vec3(0.7, 0.8, 1.0) * (exp(-ds * 5.0) * 0.25 + smoothstep(0.055, 0.045, ds)), uNight);
      if (uNight > 0.5){ vec2 g = p * 26.0, id = floor(g); float r = h1(id.x * 7.0 + id.y * 131.0); c += vec3(0.9, 0.95, 1.0) * smoothstep(0.12, 0.0, length(fract(g) - 0.5)) * step(0.86, r) * smoothstep(0.35, 0.6, p.y); }
      { vec3 rd = normalize(vec3(p.x, (p.y - 0.28) * 1.25, 1.15)); float Tr = 1.0; vec3 a = vec3(0.0); if (rd.y > 0.02) for (int i = 0; i < 26; i++){ float y = 1.0 + float(i) / 26.0 * 0.6, t = y / rd.y; vec3 q = rd * t; float hh = float(i) / 26.0; // clouds, marched
          float d = texture(tCloud, vec3(q.x * 0.10 + uSeed, y * 0.35, q.z * 0.10)).r * 0.7 + texture(tCloud, vec3(q.x * 0.37, y * 1.1, q.z * 0.37 + uSeed)).r * 0.3; d = clamp((d * (0.7 + 0.3 * sin(hh * 3.14)) - 0.44) * 5.0, 0.0, 1.0) * smoothstep(12.0, 5.0, t);
          float l = clamp(1.25 - texture(tCloud, vec3((q.x - 0.5) * 0.10 + uSeed, y * 0.35 + 0.08, q.z * 0.10)).r * 1.1, 0.0, 1.0), al = 1.0 - exp(-d * 0.42); a += Tr * al * mix(mix(vec3(0.74, 0.76, 0.88), vec3(1.05, 1.0, 0.94), l), vec3(0.10, 0.12, 0.26) + l * 0.13, uNight); Tr *= 1.0 - al; } c = c * Tr + a; }
      vec3 air = mix(vec3(0.86, 0.90, 0.95) * mix(vec3(1.0), uSky, 0.3), vec3(0.09, 0.11, 0.27), uNight); float lit = mix(1.0, 0.16, uNight);
      { float m = 0.34 + ridge(p.x * 0.9 + 3.0) * 0.34; float e = m - p.y; if (e > 0.0){ float sn = smoothstep(0.17, 0.02, e + (fbm(p.x * 40.0 + p.y * 30.0) - 0.5) * 0.12), sl = ridge(p.x * 0.9 + 3.0 + 0.012) - ridge(p.x * 0.9 + 3.0); c = mix(mix(vec3(0.46, 0.55, 0.70), vec3(0.95, 0.97, 1.0), sn) * (0.9 + clamp(sl * 9.0, -0.25, 0.2)) * lit, air, 0.42); } } // snowy mountains
      for (int k = 0; k < 3; k++){ float fk = float(k), base = 0.36 - fk * 0.115, w = 0.13 - fk * 0.02, x = p.x * (0.75 + fk * 0.45) + fk * 9.7, H = base + (fbm(x * 1.4) - 0.5) * w * 2.0; vec3 green = mix(mix(vec3(0.42, 0.62, 0.36), vec3(0.30, 0.54, 0.18), fk * 0.5), uHill, 0.18);
        if (k == 1){ for (int j = -1; j < 2; j++){ float id = floor(p.x * 13.0) + float(j), cx = (id + 0.5 + (h1(id) - 0.5) * 0.5) / 13.0; if (h1(id * 3.1) < 0.24) continue; // the town: a house in most places, a few towers
              float hx = 0.36 - 0.115 + (fbm((cx * 1.2 + 9.7) * 1.4) - 0.5) * 0.22, tall = h1(id * 5.7) > 0.9 ? 0.105 : 0.032 + 0.034 * h1(id * 2.3), wd = tall > 0.1 ? 0.013 : 0.028 + 0.010 * h1(id * 9.1); vec2 q = p - vec2(cx, hx - 0.012); vec3 wall = mix(vec3(1.0, 0.93, 0.80), mix(vec3(0.98, 0.72, 0.56), vec3(0.72, 0.84, 0.92), step(0.5, h1(id * 4.4))), step(0.4, h1(id * 7.7)));
              float roof = q.y - tall - (1.0 - abs(q.x) / (wd * 1.25)) * (tall > 0.1 ? 0.055 : 0.026); if (q.y > tall && roof < 0.0 && abs(q.x) < wd * 1.25) c = mix(vec3(0.80, 0.33, 0.24), vec3(0.50, 0.30, 0.34), h1(id)) * lit * (0.85 + 0.25 * step(q.x, 0.0));
              if (box(q - vec2(0.0, tall * 0.5), vec2(wd, tall * 0.5 + 0.012)) < 0.0){ c = wall * lit * (q.x > wd * 0.35 ? 0.82 : 1.0); vec2 g = vec2(q.x / wd * 1.5 + 0.5, q.y / 0.024), f = fract(g) - 0.5; if (abs(f.x) < 0.24 && abs(f.y) < 0.3 && q.y > 0.012) c = mix(vec3(0.42, 0.55, 0.68), vec3(1.0, 0.80, 0.40) * step(0.35, h1(id * 17.0 + floor(g.x) * 3.0 + floor(g.y) * 7.0)) + 0.05, uNight); } } }
        { float dens = 24.0 - fk * 6.0; for (int j = -1; j < 2; j++){ float id = floor(p.x * dens) + float(j), r = h1(id * 1.7 + fk * 31.0); if (r < (k == 1 ? 0.62 : 0.4)) continue; float cx = (id + 0.5 + (h1(id * 2.9) - 0.5) * 0.7) / dens, sz = (0.016 + 0.022 * h1(id * 6.1)) * (1.0 + fk * 0.55), hx = base + (fbm((cx * (0.75 + fk * 0.45) + fk * 9.7) * 1.4) - 0.5) * w * 2.0; vec2 q = (p - vec2(cx, hx + sz * 0.9)) / sz; // trees: round crowns made of clumps, or slim cypresses
            float cy = step(0.8, r), leaf = (fbm(q.x * 5.0 + id) + fbm(q.y * 5.0 + id * 2.0) - 1.0) * 0.5, d = cy > 0.5 ? length(q * vec2(2.6, 0.62) - vec2(0.0, 0.3)) - 0.85 : min(length(q) - 0.8, min(length(q - vec2(0.55, -0.15)) - 0.55, length(q + vec2(0.55, 0.2)) - 0.55)); if (abs(q.x) < 0.09 && q.y < 0.0 && q.y > -1.6) c = vec3(0.36, 0.24, 0.16) * lit;
            if (d + leaf * 0.35 < 0.0) c = mix(green * vec3(0.55, 0.78, 0.55), green * vec3(1.05, 1.18, 0.7), clamp(0.5 - q.x * 0.35 + q.y * 0.45 + leaf, 0.0, 1.0)) * lit; } }
        float e = H - p.y; if (e > 0.0){ float field = step(0.5, fract((p.x + e * (1.5 - fk)) * (7.0 - fk * 2.0) + fbm(e * 9.0))); c = green * (0.92 + 0.12 * field + (fbm(p.x * 60.0 + e * 90.0) - 0.5) * 0.18 - smoothstep(0.0, 0.12, e) * 0.10) * lit; c = mix(c, air, 0.34 - fk * 0.16); } }
      gl_FragColor = vec4(max(c, 0.0), 1.0); }`, { tCloud: U(K.cloudTexture()), uSky: U(V(1, 1, 1)), uHill: U(V(1, 1, 1)), uSun: sun, uNight: U(0), uSeed: U(1) });
  const blur = K.pass('uniform sampler2D tB; uniform vec2 uPx; varying vec2 vUv; void main(){ vec3 s = vec3(0.0); float w = 0.0; for (int y = -3; y < 4; y++) for (int x = -3; x < 4; x++){ vec2 o = vec2(float(x), float(y)); float k = exp(-dot(o, o) * 0.16); s += texture2D(tB, vUv + o * uPx).rgb * k; w += k; } gl_FragColor = vec4(s / w, 1.0); }', { tB: U(null), uPx: U(new T.Vector2()) });
  const viewA = K.target(1152, 320, { type: C.Byte }), viewB = K.target(768, 214, { type: C.Byte });
  const kitchen = new T.Group(); kitchen.visible = false;
  const glass = new T.ShaderMaterial({ uniforms: { tV: U(viewB.texture), uK: U(1), uT: time }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D tV; uniform float uK; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tV, vUv).rgb * uK, 1.0); }' });
  const woodC = new T.MeshStandardMaterial({ color: 0xfff6e8, roughness: 0.45 }), wallC = new T.MeshStandardMaterial({ color: 0xffe3b0, roughness: 0.95 }), leafC = new T.MeshStandardMaterial({ color: 0x4f9a3c, roughness: 0.6, side: C.Double }), potC = new T.MeshStandardMaterial({ color: 0xe06a45, roughness: 0.55 }), clothC = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: C.Double });
  {
    const Z = -47, add = (g, m, x, y, z) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); kitchen.add(o); return o; }, W = 64, Y0 = -1.4, H = 17.8;
    add(new T.PlaneGeometry(W, H), glass, 0, Y0 + H / 2, Z - 0.6);
    for (const x of [-32, -19.5, -7.5, 7.5, 19.5, 32]) add(new T.BoxGeometry(Math.abs(x) > 30 ? 1.6 : 0.75, H, 0.9), woodC, x, Y0 + H / 2, Z);
    for (const y of [Y0, Y0 + 11.6]) add(new T.BoxGeometry(W, y > 0 ? 0.6 : 0.9, 0.9), woodC, 0, y, Z);
    add(new T.BoxGeometry(W + 8, 0.7, 4), woodC, 0, Y0 - 0.6, Z + 1.4); add(new T.BoxGeometry(400, 12, 1), wallC, 0, Y0 - 6.9, Z); for (const s of [-1, 1]) add(new T.BoxGeometry(200, 60, 1), wallC, s * 133, 20, Z);
    for (const s of [-1, 1]) { // curtains with folds
      const g = new T.PlaneGeometry(9, 22, 60, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getX(i); p.setZ(i, Math.sin(t * 4.4) * 0.5 + Math.sin(t * 1.9 + 1) * 0.35); } g.computeVertexNormals(); add(g, clothC, s * 29, Y0 + 9.6, Z + 1.8); }
    // Herbs on the sill, grown by a small rule: every stem forks into thinner ones that end in leaves.
    const rnd = rng(9);
    for (const [px, tall] of [[-13.4, 1.25], [12.6, 1], [15.8, 0.8], [-3.9, 0.7]]) {
      const leaves = [], grow = (x, y, z, a, tilt, len, d) => { const ex = x + Math.cos(a) * Math.sin(tilt) * len, ey = y + Math.cos(tilt) * len, ez = z + Math.sin(a) * Math.sin(tilt) * len; const n = d ? 3 : 2; for (let i = 0; i < n; i++) { if (d) grow(ex, ey, ez, a + (i - 1) * 2.1 + rnd(), Math.min(1.2, tilt * 0.6 + 0.25 + rnd() * 0.45), len * 0.72, d - 1); const s = 0.42 + rnd() * 0.3, g = new T.SphereGeometry(s, 6, 4); g.scale(1, 0.16, 0.55); g.rotateZ(rnd() - 0.3); g.rotateY(rnd() * 6.3); g.translate(ex, ey, ez); leaves.push([g, [1, 1, 1]]); } };
      for (let i = 0; i < 4; i++) grow(0, 0, 0, i * 1.6 + rnd(), 0.35, 1.25 * tall, 2);
      const g = K.merge(leaves); g.deleteAttribute('color'); add(g, leafC, px, Y0 + 1.6, Z + 2); add(new T.CylinderGeometry(1.05, 0.75, 1.7, 20), potC, px, Y0 + 0.6, Z + 2); add(new T.CylinderGeometry(1.2, 1.2, 0.35, 20), potC, px, Y0 + 1.4, Z + 2);
    }
    kitchen.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; }); scene.add(kitchen);
  }

  /* ---------- 2. Trace ---------- */
  const N = 96, dead0 = () => new Uint8Array(N * N * 4).fill(128), ripD = dead0(), ripT = K.dataTexture(ripD, N, N, false, C.Byte, C.Clamp), waves = new K.Waves({ n: 32, size: 5.5, wind: 3, fetch: 1100 });
  const rt = { uRt: U(0), uTime: time, uR: U(11), uMilk: U(V(1, 1, 1)), uCer: U([0, 1, 2, 3].map(() => V(1, 1, 1))), uA: U(V(1, 1, 1)), uB: U(V(1, 1, 1)), uBowl: U(V(0, 0, 1)), uRimC: U(V(1, 1, 0)), uKSky: U(V(1, 1, 1)), uNight: U(0), uHero: U(V(0, 0, 0)), uHeroA: U(0), uHeroC: U([0, 1, 2, 3].map(() => V(1, 1, 1))), uSpoon: U(new T.Vector4(0, 99, 0, 0)), uSunD: sun, tWave: U(waves.tex), tRip: U(ripT), tSoft: U(relief), tRock: U(rough) };
  const TRACE = `
    uniform float uRt, uR, uNight, uTime; uniform vec3 uMilk, uCer[4], uA, uB, uBowl, uRimC, uKSky, uHero, uHeroC[4], uSunD; uniform vec4 uSpoon; uniform sampler2D tSoft, tRock;
    float ccEgg(vec3 o, vec3 d, vec3 c, vec3 r, out float h){ vec3 q = (o - c) / r, e = d / r; float a = dot(e, e), b = dot(q, e), k = dot(q, q) - 1.0; h = b * b - a * k; if (h < 0.0 || k < 0.0) return -1.0; float t = (-b - sqrt(h)) / a; h = clamp(h / (b * b + 1e-4) * 5.0, 0.0, 1.0); return t; }
    // The kitchen above: warm ceiling, the bright window with its bars, a softer one on the far side.
    vec3 ccRoom(vec3 d, float ro){ float k = 0.02 + ro * 0.35; vec3 c = mix(vec3(0.80, 0.62, 0.42), vec3(0.98, 0.90, 0.76), smoothstep(-0.1, 0.9, d.y)) * mix(vec3(1.0), uKSky, 0.35) * 0.62;
      vec3 w = normalize(vec3(-0.5, 0.72, 0.48)), a = normalize(cross(vec3(0.0, 1.0, 0.0), w)), b = cross(w, a); float f = dot(d, w); if (f > 0.05){ vec2 p = vec2(dot(d, a), dot(d, b)) / f, e = abs(p) - vec2(0.62, 0.5); float in_ = smoothstep(k, -k, max(e.x, e.y)), bar = smoothstep(0.0, 0.03 + k, min(abs(p.x), abs(p.y + 0.06)) - 0.022); c += vec3(3.4, 3.1, 2.6) * in_ * mix(1.0, bar, 0.85); }
      float back = smoothstep(0.75, 0.95, -d.z) * smoothstep(-0.05, 0.1, d.y) * smoothstep(0.45, 0.3, d.y); c += uKSky * back * 0.9; return mix(c, c * vec3(0.10, 0.12, 0.24), uNight); }
    vec3 ccTrace(vec3 o, vec3 d, float ro){ float best = 1e4, h, t; vec3 col = ccRoom(d, ro);
      if (d.y < -0.01){ t = (0.3 - o.y) / d.y; vec3 p = o + d * t; float r = length(p.xz); // the bowl full of cereal, then the cloth
        if (t > 0.0 && r < uR){ best = t; vec2 g = p.xz * 1.15; vec2 id = floor(g), f = fract(g) - 0.5; float n = fract(sin(dot(id, vec2(12.98, 78.2))) * 43758.5); col = mix(uMilk, n < 0.25 ? uCer[0] : n < 0.5 ? uCer[1] : n < 0.75 ? uCer[2] : uCer[3], smoothstep(0.55, 0.3, length(f)) * 0.9) * (1.0 - 0.35 * dot(f, f)); }
        else { t = (-5.0 - o.y) / d.y; p = o + d * t; if (t > 0.0){ best = t; vec2 q = step(0.5, fract(p.xz / 8.0)); col = mix(uB, uA, (q.x + q.y) * 0.4) * 0.8; if (length(p.xz) < uR + 3.0) col = uBowl * 0.5; } }
        col = mix(col, col * vec3(0.16, 0.19, 0.4), uNight); }
      { vec3 e = uHero + vec3(0.0, 1.5, 0.0) - o; float al = dot(e, d); if (al > 0.0 && dot(e, e) - al * al < 3.2){ // the hero: coat, beard, face, hat and brim
          #define CEGG(cx, rx, cc) t = ccEgg(o, d, uHero + (cx), rx, h); if (t > 0.0 && t < best){ best = t; vec3 n = normalize((o + d * t - uHero - (cx)) / ((rx) * (rx))); col = mix(col, (cc) * (0.45 + 0.7 * max(dot(n, uSunD), 0.0)) * mix(1.0, 0.5, uNight), smoothstep(0.0, 0.05 + ro, h)); }
          CEGG(vec3(0.0, 1.05, 0.0), vec3(0.62, 0.62, 0.6), uHeroC[0]) CEGG(vec3(0.0, 1.98, 0.0), vec3(0.47, 0.46, 0.45), uHeroC[1]) CEGG(vec3(0.0, 1.62, 0.1), vec3(0.42, 0.36, 0.42), uHeroC[2]) CEGG(vec3(0.0, 2.33, 0.0), vec3(0.76, 0.09, 0.76), uHeroC[3]) CEGG(vec3(0.0, 2.85, 0.0), vec3(0.47, 0.6, 0.47), uHeroC[3]) } }
      if (uSpoon.w > 0.5){ t = ccEgg(o, d, uSpoon.xyz, vec3(2.2, 0.8, 2.9), h); if (t > 0.0 && t < best){ vec3 n = normalize((o + d * t - uSpoon.xyz) / vec3(4.8, 0.64, 8.4)); col = mix(col, ccRoom(reflect(d, n), 0.2) * 0.8, smoothstep(0.0, 0.1 + ro, h)); } }
      return col; }`;

  /* ---------- 3. Materials ---------- */
  const place = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vO; varying float vRnd;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w = vec4(transformed, 1.0); vRnd = 0.0;
        #ifdef USE_INSTANCING
          w = instanceMatrix * w; vRnd = fract(float(gl_InstanceID) * 0.618);
        #endif
        vW = (modelMatrix * w).xyz; vO = position; }`); };
  // On the lightest step the materials are the game's own, untouched, so it costs what it always did.
  const dressed = new Set(), wear = (m) => { const on = level > 1, d = m.userData.cc; m.onBeforeCompile = on ? d.make : () => {}; m.customProgramCacheKey = () => (on ? 'cc-' + d.key : 'plain'); m.needsUpdate = true; };
  const patch = (m, key, head, map, end = '') => {
    m.userData.cc = { key, make: (sh) => { Object.assign(sh.uniforms, rt); place(sh);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vO; varying float vRnd;\n' + TRACE + head).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + map).replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + end); } };
    dressed.add(m); m.addEventListener('dispose', () => dressed.delete(m)); wear(m); return m;
  };
  const WN = 'vec3 cN = inverseTransformDirection(normal, viewMatrix), cV = normalize(vW - cameraPosition);';
  // Polished things: what the ray meets takes the place of the blurry room picture.
  const SHINE = (k) => `if (uRt > 0.0) { ${WN} vec3 hit = ccTrace(vW + cN * 0.02, reflect(cV, cN), material.roughness); radiance = mix(radiance, hit * ${k}, uRt); }`;
  const milk = patch(new T.MeshStandardMaterial({ roughness: 0.2 }), 'milk', 'uniform sampler2D tWave, tRip;', `if (uRt > 0.0) {
      vec4 m1 = texture2D(tWave, vW.xz / 5.5), m2 = texture2D(tWave, vec2(vW.x * 0.8 - vW.z * 0.6, vW.x * 0.6 + vW.z * 0.8) / 2.3); vec2 ruv = vW.xz / (uR * 2.0 + 2.0) + 0.5; vec4 rp = texture2D(tRip, ruv);
      vec2 sl = ((m1.xy - 0.502) * 0.42 + (m2.xy - 0.502) * 0.26 + (rp.xy - 0.502) * 2.0) * uRt; normal = normalize(mat3(viewMatrix) * vec3(-sl.x, 1.0, -sl.y));
      float crest = clamp((rp.z - 0.502) * 1.1 + (m1.x - 0.502) * 0.12, -0.3, 0.16) * uRt, wall = smoothstep(uR - 1.1, uR + 0.1, length(vW.xz)); vec2 fb = fract(vW.xz * 2.6 + texture2D(tSoft, vW.xz * 0.2).xy * 2.0) - 0.5; float foam = smoothstep(0.42, 0.36, length(fb)) * wall * smoothstep(0.45, 0.6, texture2D(tSoft, vW.xz * 0.37).a) * uRt;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), foam * 0.35 + max(crest, 0.0)) * (1.0 + min(crest, 0.0) * 0.5) * mix(vec3(1.0), vec3(0.90, 0.87, 0.90), wall * 0.7);
      { vec2 hq = vW.xz - uHero.xz; diffuseColor.rgb *= 1.0 - 0.22 * exp(-dot(hq, hq) * 1.1) * uRt; } } // a soft shade where the hero stands`,
    `if (uRt > 0.0) { ${WN} float fr = 0.05 + 0.95 * pow(1.0 - max(dot(cN, -cV), 0.0), 5.0); vec3 hit = ccTrace(vW + vec3(0.0, 0.02, 0.0), reflect(cV, cN), 0.06); radiance = mix(radiance, vec3(0.0), uRt); float mir = clamp(fr * 1.6 + 0.10, 0.0, 0.8) * uRt, lean = dot(cN, normalize(vec3(-0.75, 0.25, 0.5))) - 0.25; reflectedLight.directDiffuse *= (1.0 - mir) * (1.0 - 0.20 * uRt) * (1.0 + clamp(lean * 1.5, -0.4, 0.4) * uRt); reflectedLight.indirectSpecular += hit * mir * 0.9; reflectedLight.directSpecular *= 1.0 + 0.8 * uRt; }`);
  // Cereal: toasted crumb, a thin sugar glaze and a few crystals. The mean colour stays what it was.
  patch(G.cereal, 'cereal', '', `
      if (uRt > 0.0) { vec3 q = vO * 1.0 + vRnd * 7.0, w = abs(normalize(vO + 1e-3)); w *= w; w /= w.x + w.y + w.z; vec4 a = texture2D(tRock, q.zy * 0.9) * w.x + texture2D(tRock, q.xz * 0.9) * w.y + texture2D(tRock, q.xy * 0.9) * w.z, b = texture2D(tSoft, q.xz * 2.1 + q.y) ;
        normal = normalize(normal + vec3(a.xy - 0.5, 0.0) * 0.75 + vec3(b.xy - 0.5, 0.0) * 0.5); float pit = smoothstep(0.2, 0.62, a.a); diffuseColor.rgb *= mix(vec3(0.80, 0.72, 0.62), vec3(1.10, 1.10, 1.06), pit) * mix(0.78, 1.0, smoothstep(-0.15, 0.4, vW.y));
        roughnessFactor = mix(0.85, 0.42, pit); vec3 g = floor(vO * 34.0), r = fract(sin(vec3(dot(g, vec3(12.9, 78.2, 37.7)), dot(g, vec3(39.3, 11.1, 83.1)), dot(g, vec3(73.1, 52.2, 9.1))) + vRnd * 50.0) * 43758.5); float cr = step(0.93, r.x) * step(0.4, vRnd); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.98, 0.95, 0.9), cr * 0.45); }`);
  const CERAMIC = `if (uRt > 0.0) { vec4 a = texture2D(tSoft, vec2(atan(vO.x, vO.z) * 1.6, vO.y * 0.16)); normal = normalize(normal + vec3(a.xy - 0.5, 0.0) * 0.05); diffuseColor.rgb *= 0.93 + 0.14 * a.a; }`;
  const CLOTH = `if (uRt > 0.0) { vec2 q = vW.xz * 7.0; float th = 1.0 - smoothstep(18.0, 46.0, length(vViewPosition)); vec2 s = sin(q * 3.1416), f = step(0.0, s.xx * s.yy); float wv = (abs(s.x) * f.x + abs(s.y) * (1.0 - f.x)); vec4 a = texture2D(tSoft, vW.xz / 13.0); normal = normalize(normal + mat3(viewMatrix) * vec3((a.x - 0.5) * 0.35, 0.0, (a.y - 0.5) * 0.35)); diffuseColor.rgb *= mix(1.0, 0.80 + 0.26 * wv, th * 0.8) * (0.94 + 0.12 * a.a);
      float r = length(vW.xz); diffuseColor.rgb *= mix(1.0, 0.45, smoothstep(uR + 3.4, uR * 0.45, r)); // the bowl's own shade
      vec2 sq = vec2(dot(vW.xz, vec2(0.8, 0.6)), dot(vW.xz, vec2(-0.6, 0.8))) / 9.0; vec2 bar = smoothstep(0.04, 0.12, abs(fract(sq) - 0.5) * 2.0); float pane = smoothstep(2.6, 2.3, abs(sq.x + 0.4)) * smoothstep(1.6, 1.4, abs(sq.y - 0.9)); diffuseColor.rgb *= 1.0 + (bar.x * bar.y * pane * 0.30 - 0.06) * (1.0 - uNight); } // sun through the window bars`;
  const dress = (group) => { // the world is rebuilt for every level: give its parts their new surface
    let circles = 0; group.traverse((o) => { if (!o.isMesh) return; const m = o.material, t = o.geometry.type;
      if (t === 'CircleGeometry') { if (circles++) { milk.color.copy(m.color); m.dispose(); o.material = milk; } else patch(m, 'cloth', '', CLOTH); return; }
      if (m.transparent) { m.roughness = 0.04; patch(m, 'glass', '', '', SHINE('1.0')); return; }
      if (m.roughness < 0.3) patch(m, 'glaze', '', CERAMIC, SHINE('1.15'));
      else patch(m, 'baked', '', `if (uRt > 0.0) { vec4 a = texture2D(tRock, vec2(atan(vO.x, vO.z) * 0.9, vO.y * 0.5) + vO.xz * 0.12); normal = normalize(normal + vec3(a.xy - 0.5, 0.0) * 0.35); diffuseColor.rgb *= 0.82 + 0.34 * a.a; }`); });
  };
  G.spoon.traverse((o) => { if (o.isMesh) { o.material.roughness = 0.13; patch(o.material, 'metal', '', '{ vec4 a = texture2D(tSoft, vO.xz * vec2(0.9, 0.12)); normal = normalize(normal + vec3(a.xy - 0.5, 0.0) * 0.06); roughnessFactor *= 0.8 + a.a * 0.6; }', SHINE('1.0')); } });

  /* Ripples: a small sheet of water, stepped on the processor (a ten-thousandth of a second), pushed only by the hero, the spoon and falling fruit. */
  let hA = new Float32Array(N * N), hB = new Float32Array(N * N), acc = 0, calm = 0;
  const cell = (v) => ((v / (rt.uR.value * 2 + 2) + 0.5) * N) | 0;
  const push = (x, z, r, k) => { const cx = cell(x), cz = cell(z), n = Math.max(1, Math.round((r / (rt.uR.value * 2 + 2)) * N)); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const a = cx + i, b = cz + j, d = (i * i + j * j) / (n * n); if (d < 1 && a > 1 && b > 1 && a < N - 2 && b < N - 2) hA[b * N + a] += k * (1 - d) * (1 - d); } calm = 0; };
  const ripple = (dt) => {
    acc = Math.min(acc + dt, 0.07); if (acc < 0.033) return; acc -= 0.033; if ((calm += 0.033) > 5) return;
    for (let y = 1; y < N - 1; y++) for (let x = 1, i = y * N + 1; x < N - 1; x++, i++) hB[i] = ((hA[i - 1] + hA[i + 1] + hA[i - N] + hA[i + N]) * 0.5 - hB[i]) * 0.965;
    const t = hA; hA = hB; hB = t;
    for (let y = 1; y < N - 1; y++) for (let x = 1, i = y * N + 1; x < N - 1; x++, i++) { const o = i * 4; ripD[o] = clamp((hA[i + 1] - hA[i - 1]) * 60 + 128, 0, 255); ripD[o + 1] = clamp((hA[i + N] - hA[i - N]) * 60 + 128, 0, 255); ripD[o + 2] = clamp(hA[i] * 60 + 128, 0, 255); }
    ripT.needsUpdate = true;
  };

  /* ---------- 4. Bits ---------- */
  const MAXB = 150, bits = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), S = V(1, 1, 1), E = V(0, 0, 0), axis = V(0, 1, 0), ink = new T.Color(); let nextBit = 0;
  const dropM = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12 }), MAXB), crumbM = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true }), MAXB);
  for (const m of [dropM, crumbM]) { m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.count = 0; for (let i = 0; i < MAXB; i++) m.setColorAt(i, ink); scene.add(m); }
  // its own dice, so the game's are never touched
  const rand = rng(77), toss = (x, z, y, sp, up, size, drop, color, life) => { const a = rand() * 6.283, v = sp * (0.35 + 0.65 * rand()); bits[nextBit = (nextBit + 1) % MAXB] = { x: x + Math.cos(a) * 0.35, y, z: z + Math.sin(a) * 0.35, vx: Math.cos(a) * v, vy: up * (0.5 + rand() * 0.6), vz: Math.sin(a) * v, s: size * (0.6 + rand() * 0.7), drop, c: color, l: life, L: life, r: rand() * 6, w: 4 + rand() * 9 }; };
  const splash = (x, z, r) => { // called by the game's own ring effect: steps, stomp, spoon, fruit
    if (gov.level < 2) return; const big = r > 2.4; push(x, z, big ? 0.9 : 0.55, big ? Math.min(1.8, r * 0.3) : 0.5);
    const n = still ? 0 : big ? Math.round(r * (gov.level > 2 ? 4.4 : 2.6)) : 2; for (let i = 0; i < n; i++) toss(x, z, 0.3, big ? 1.4 + r * 0.55 : 1.2, big ? 4 + r * 0.75 : 2.2, big ? 0.13 : 0.07, true, rt.uMilk.value, 1.3);
    for (let i = 0; i < (big ? n * 0.6 : 1); i++) toss(x, z, 0.5, big ? 1.5 + r * 0.5 : 1.3, big ? 4.5 + r * 0.5 : 2.6, 0.085, false, rt.uCer.value[(rand() * 4) | 0], 1.2);
  };
  const moveBits = (dt) => {
    let d = 0, k = 0; for (const b of bits) { if (!b || b.l <= 0) continue; b.l -= dt; b.vy -= 17 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.vy < 0 && b.y < 0.42 && Math.hypot(b.x, b.z) < rt.uR.value) { if (b.drop) { b.l = 0; if (rand() < 0.35) push(b.x, b.z, 0.3, 0.25); continue; } b.vy *= -0.32; b.vx *= 0.5; b.vz *= 0.5; b.y = 0.42; }
      const f = Math.min(1, b.l * 4), st = b.drop ? 1 + Math.min(0.9, Math.hypot(b.vx, b.vy, b.vz) * 0.07) : 1; E.set(b.vx, b.vy, b.vz).normalize(); if (b.drop) Q.setFromUnitVectors(axis, E); else Q.setFromAxisAngle(E.set(0.6, 0.64, 0.48), b.r + b.l * b.w); S.set((b.s * f) / Math.sqrt(st), b.s * f * st, (b.s * f) / Math.sqrt(st)); M4.compose(E.set(b.x, b.y, b.z), Q, S);
      const m = b.drop ? dropM : crumbM, i = b.drop ? d++ : k++; m.setMatrixAt(i, M4); m.setColorAt(i, ink.setRGB(b.c.x, b.c.y, b.c.z)); }
    dropM.count = d; crumbM.count = k; for (const m of [dropM, crumbM]) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  };

  /* ---------- 5. Air ---------- */
  const airU = { tCloud: U(K.cloudTexture()), uInvP: U(new T.Matrix4()), uCamW: U(new T.Matrix4()), uCam: U(V(0, 0, 0)), uTime: time, uR: rt.uR, uSunD: sun, uHero: rt.uHero, uPlay: U(0), uCakes: U(V(0, 0, -20)), uNight: rt.uNight, uMug: U(V(0, 0, 0)), uTint: rt.uKSky };
  const airF = `precision highp sampler3D; uniform sampler3D tCloud; uniform mat4 uInvP, uCamW; uniform vec3 uCam, uSunD, uHero, uCakes, uTint; uniform float uTime, uR, uPlay, uNight; varying vec2 vUv;
    void main(){ vec4 v = uInvP * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 rd = normalize(mat3(uCamW) * (v.xyz / v.w)); float dith = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      // How far this ray can see: cloth and cereal. No depth picture is needed for things this simple.
      float tMax = 70.0, away = 1.0; if (rd.y < 0.0){ tMax = min(tMax, (-5.0 - uCam.y) / rd.y); float t = (0.5 - uCam.y) / rd.y; vec2 q = (uCam + rd * t).xz; float r = length(q); if (r < uR + 0.6) tMax = min(tMax, t); away = smoothstep(uR + 0.4, uR + 3.4, r); }
      float ok = mix(1.0, away, uPlay); vec4 sum = vec4(0.0); if (ok > 0.0){ float t0 = 3.0, st = (min(tMax, 46.0) - t0) / float(STEPS), t = t0 + st * dith;
        vec3 sx = normalize(cross(uSunD, vec3(0.0, 0.0, 1.0))), sy = cross(uSunD, sx);
        for (int i = 0; i < STEPS && t < tMax; i++, t += st){ vec3 p = uCam + rd * t; float r = length(p.xz), de = 0.0;
          { float h = (p.y - 0.5) / 7.5, k = smoothstep(uR, uR * 0.55, r) * (1.0 - uPlay) * smoothstep(0.0, 0.12, h) * smoothstep(1.0, 0.15, h); if (k > 0.0){ vec3 q = vec3(p.x * 0.085 + sin(p.y * 0.35 + uTime * 0.25) * 0.05, p.y * 0.045 - uTime * 0.055, p.z * 0.085); float n = texture(tCloud, q).r * 0.72 + texture(tCloud, q * 2.7 + 0.3).r * 0.28; de += clamp((n - 0.60 + k * 0.10) * 4.0, 0.0, 1.0) * k * 0.30; } }
          { vec3 c = p - uCakes; float h = c.y / 11.0, rr = length(c.xz + vec2(sin(c.y * 0.5 + uTime * 0.5), cos(c.y * 0.4 + uTime * 0.4)) * 0.9 * h) / (1.6 + 3.2 * h), k = smoothstep(1.0, 0.2, rr) * smoothstep(0.0, 0.08, h) * smoothstep(1.0, 0.25, h); if (k > 0.0){ float n = texture(tCloud, vec3(c.x * 0.12, c.y * 0.06 - uTime * 0.1, c.z * 0.12)).r; de += clamp((n - 0.72 + k * 0.42) * 2.6, 0.0, 1.0) * 0.42; } }
          vec2 w = vec2(dot(p, sx), dot(p, sy)) / 3.4; vec2 f = abs(fract(w) - 0.5); float gate = smoothstep(0.02, 0.16, f.x) * smoothstep(0.02, 0.16, f.y) * smoothstep(4.6, 3.0, abs(w.x - 1.0)) * (0.35 + 0.65 * step(0.45, fract(sin(floor(w.x) * 91.7) * 437.5))), mote = 0.55 + 0.9 * texture(tCloud, p * 0.06 + uTime * 0.004).r;
          float beam = gate * mote * smoothstep(-5.0, 4.0, p.y) * smoothstep(20.0, 6.0, p.y) * 0.0085; vec3 bc = mix(vec3(1.0, 0.90, 0.62), vec3(0.45, 0.55, 1.0), uNight);
          float al = 1.0 - exp(-(de * 0.55) * st); vec3 sc = mix(vec3(1.0, 0.985, 0.96), vec3(0.42, 0.46, 0.72), uNight) * (0.93 + 0.4 * gate * 0.3); sum.rgb += (1.0 - sum.a) * (sc * al + bc * beam * st); sum.a += (1.0 - sum.a) * al * 0.92; } }
      gl_FragColor = sum * ok; }`;
  const air = { 2: K.pass(airF, airU, { STEPS: 9 }), 3: K.pass(airF, airU, { STEPS: 16 }) };
  const lay = K.pass(`uniform sampler2D tB; uniform vec2 uPx; varying vec2 vUv; void main(){ vec4 s = vec4(0.0); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) s += texture2D(tB, vUv + vec2(float(x), float(y)) * uPx); gl_FragColor = s / 9.0; }`, { tB: U(null), uPx: U(new T.Vector2()) }, {}, { transparent: true, blending: C.Custom, blendSrc: C.One, blendDst: C.InvSrcA });
  let airT = null, aW = 0, aH = 0;
  // Dust in the sunbeams (menus only: in play a floating speck could be taken for a charm's sparkle) and level glints on metal and glaze.
  const flat = new T.PlaneGeometry(1, 1), motes = new T.InstancedMesh(flat, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: C.Add, uniforms: { uTime: time, uNight: rt.uNight },
    vertexShader: 'varying vec2 vUv; varying float vA; uniform float uTime; void main(){ vUv = uv; vec3 s = instanceMatrix[3].xyz; vec3 p = s + vec3(sin(uTime * 0.23 + s.y * 3.0), sin(uTime * 0.31 + s.x * 2.0) * 0.8, cos(uTime * 0.19 + s.z * 2.0)) * 0.9; vA = 0.35 + 0.65 * abs(sin(uTime * 0.6 + s.x * 9.0)); vec4 q = viewMatrix * vec4(p, 1.0); q.xy += position.xy * (0.045 + 0.05 * fract(s.x * 7.3)); gl_Position = projectionMatrix * q; }',
    fragmentShader: 'varying vec2 vUv; varying float vA; uniform float uNight; void main(){ float r = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(mix(vec3(1.0, 0.93, 0.7), vec3(0.6, 0.7, 1.0), uNight) * smoothstep(1.0, 0.1, r) * vA * 0.55, 1.0); }' }), 90);
  { const rnd = rng(3); for (let i = 0; i < 90; i++) motes.setMatrixAt(i, M4.compose(E.set((rnd() - 0.5) * 16, 0.8 + rnd() * 7.5, 1 - rnd() * 13 + 5), Q.identity(), S.set(1, 1, 1))); motes.frustumCulled = false; motes.visible = false; scene.add(motes); }
  const glints = [0, 1, 2].map(() => { const m = new T.Mesh(flat, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: C.Add, uniforms: { uS: U(new T.Vector2(1, 1)), uA: U(0) }, vertexShader: 'varying vec2 vUv; uniform vec2 uS; void main(){ vUv = uv; vec4 q = viewMatrix * vec4(modelMatrix[3].xyz, 1.0); q.xyz -= normalize(q.xyz) * 0.35; q.xy += position.xy * uS; gl_Position = projectionMatrix * q; }',
    fragmentShader: 'varying vec2 vUv; uniform float uA; void main(){ vec2 p = (vUv - 0.5) * 2.0; float s = exp(-abs(p.y) * 26.0) * pow(max(0.0, 1.0 - abs(p.x)), 2.2), c = exp(-dot(p * vec2(9.0, 3.0), p * vec2(9.0, 3.0))); gl_FragColor = vec4((vec3(0.62, 0.80, 1.0) * s * 0.75 + vec3(1.0, 0.97, 0.9) * c) * uA, 1.0); }' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 2; scene.add(m); return m; });
  const half = V(0, 0, 0), glint = (g, c, r, tilt, w, a) => { // the point of a round rim that throws the sun at the camera
    half.copy(G.camera.position).sub(c).normalize().add(sun.value).normalize(); const f = Math.atan2(half.z, half.x); g.position.set(c.x + Math.cos(f) * r, c.y + tilt, c.z + Math.sin(f) * r); g.material.uniforms.uS.value.set(w, w * 0.16); g.material.uniforms.uA.value = a; g.visible = a > 0.01; };

  /* ---------- 6. Quality ---------- */
  const gov = new K.Governor({ key: 'cc-gfx-level', start: 2, apply(l) { const flip = (l > 1) !== (level > 1); level = l; rt.uRt.value = l > 1 ? 1 : 0; aW = 0; if (flip) dressed.forEach(wear); } }); window.__gfxLevel = () => gov.level;
  // A new light for everything glossy: this kitchen instead of the plain studio box.
  const room = new T.Scene(); {
    const m = (r, g, b) => { const q = new T.MeshBasicMaterial({ side: C.Double }); q.color.setRGB(r, g, b); return q; }, add = (g, q, x, y, z) => { const o = new T.Mesh(g, q); o.position.set(x, y, z); o.lookAt(0, 0, 0); room.add(o); };
    const box = new T.Mesh(new T.BoxGeometry(40, 26, 40), new T.MeshBasicMaterial({ side: C.Back })); box.material.color.setRGB(0.40, 0.30, 0.20); box.position.y = 6; room.add(box);
    add(new T.PlaneGeometry(6, 6), m(15, 14, 11.5), -9.4, 13, 8.2); add(new T.PlaneGeometry(6, 6), m(15, 14, 11.5), -4, 13.4, 11.4); add(new T.PlaneGeometry(24, 8), m(1.5, 1.9, 2.4), 0, 5, -18); add(new T.PlaneGeometry(14, 14), m(1.3, 1.05, 0.75), 6, 17, -2); const fl = new T.Mesh(new T.PlaneGeometry(40, 40), m(0.30, 0.23, 0.15)); fl.rotation.x = -Math.PI / 2; fl.position.y = -5; room.add(fl);
  }
  const oldEnv = scene.environment, env = G.pmrem.fromScene(room, 0.02).texture; scene.environment = env;
  const back = V(0, 0, 0); let dead = false, frames = 0, hero = null, world = null;
  const plain = () => { dead = true; scene.environment = oldEnv; window.__gfxLevel = null; for (const o of [kitchen, dropM, crumbM, motes, ...glints]) scene.remove(o); const un = (m) => { m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => 'plain'; m.needsUpdate = true; }; dressed.clear(); for (const g of [scene, G.spoon]) g.traverse((o) => { if (o.material && !Array.isArray(o.material) && o.material.isMeshStandardMaterial) un(o.material); }); un(G.cereal); };
  const sound = () => { for (const p of R.info.programs) if (!gl.getProgramParameter(p.program, gl.LINK_STATUS)) { console.warn('gfx: ' + (gl.getProgramInfoLog(p.program) || '').slice(0, 300) + ' ' + (gl.getAttachedShaders(p.program) || []).map((s) => gl.getShaderInfoLog(s)).join(' ').slice(0, 900)); return false; } return true; };
  const guard = (f) => (...a) => { if (dead) return; try { return f(...a); } catch (e) { console.warn('gfx', e); try { plain(); } catch (x) {} } };
  return {
    gov, rt, airU, splash: guard((x, z, r) => splash(x, z, r)),
    /* a new bowl: L = the level's numbers, group = its things */
    world: guard((L, group) => {
      const w = L.w; world = L; rt.uR.value = L.R; rt.uNight.value = L.night ? 1 : 0; rt.uMilk.value.copy(rgb(w.milk)); w.cer.forEach((c, i) => rt.uCer.value[i].copy(rgb(c))); rt.uA.value.copy(rgb(w.a)); rt.uB.value.copy(rgb(w.b)); rt.uBowl.value.copy(rgb(w.bowl)); rt.uRimC.value.copy(rgb(w.rim)); rt.uKSky.value.copy(rgb(w.sky)).lerp(back.set(1, 1, 1), 0.4);
      dress(group); hA.fill(0); hB.fill(0); ripD.fill(128); ripT.needsUpdate = true; bits.length = 0; const l = L.R + 7; airU.uCakes.value.set(l * 0.12, 0.4, -l * 1.12);
      paint.uniforms.uSky.value.set(...['r', 'g', 'b'].map((k) => new T.Color(w.sky).convertLinearToSRGB()[k])); paint.uniforms.uHill.value.copy(rt.uA.value); paint.uniforms.uNight.value = rt.uNight.value; paint.uniforms.uSeed.value = 1 + (w.n.length % 7) * 1.7;
      K.draw(R, paint, viewA); blur.uniforms.tB.value = viewA.texture; blur.uniforms.uPx.value.set(1 / 768, 1 / 214); K.draw(R, blur, viewB); R.setRenderTarget(null);
      clothC.color.set(w.a).lerp(ink.setRGB(1, 1, 1), 0.35); wallC.color.set(w.sky).lerp(ink.setRGB(1, 0.95, 0.85), 0.5); glass.uniforms.uK.value = L.night ? 0.8 : 1; if (L.night) { wallC.color.multiplyScalar(0.5); }
    }),
    /* before the scene is drawn */
    before: guard((dt, t, h) => {
      time.value = still ? t * 0.3 : t; const play = h.mode === 'play', l = gov.level; gov.tick(dt * 1000, play && !h.paused); kitchen.visible = !play;
      const H = h.hero; rt.uHero.value.copy(H.position); if (hero !== H) { hero = H; const e = H.userData, col = (o, i) => { let c = null; o && o.traverse((q) => { if (!c && q.isMesh && !q.material.map) c = q.material.color; }); if (c) rt.uHeroC.value[i].set(c.r, c.g, c.b); }; col(e.body, 0); rt.uHeroC.value[1].set(0.9, 0.46, 0.25); col(e.beard, 2); col(e.hat, 3); }
      const s = G.spoon; rt.uSpoon.value.set(s.position.x, s.position.y - 0.4, s.position.z, s.visible ? 1 : 0);
      if (l > 1) { waves.update(time.value * 0.6); if (play && !h.paused && H.position.y < -0.2 && Math.hypot(h.vx, h.vz) > 0.8) push(H.position.x, H.position.z, 0.75, dt * 5.5); ripple(dt); moveBits(dt); } else { dropM.visible = crumbM.visible = false; }
      motes.visible = l > 1 && !play;
      const nk = rt.uNight.value ? 0.35 : 1, on = l > 2 ? 1 : 0; glint(glints[0], back.set(0, 1.18, 0), rt.uR.value + 0.72, 0.3, play ? 3.2 : 4.5, on * 0.5 * nk);
      if (s.visible && s.position.y < 14) glint(glints[1], s.position, 2.1, 0.1, 5.5, on * 0.8 * nk); else glints[1].visible = false;
      const q = rt.uR.value + 7; glint(glints[2], back.set(-q * 0.72, 6.05, -q * 0.62), 2.7, 0.15, 3, on * 0.45 * nk);
    }),
    /* after the scene is drawn: the air is laid over it */
    after: guard((mode) => {
      const l = gov.level; if (l > 1) {
        const c = R.domElement, k = l > 2 ? 3 : 4; if (aW !== c.width || aH !== c.height || !airT) { aW = c.width; aH = c.height; airT && airT.dispose(); airT = K.target(aW / k, aH / k, { type: C.Byte }); }
        const cam = G.camera; airU.uInvP.value.copy(cam.projectionMatrixInverse); airU.uCamW.value.copy(cam.matrixWorld); airU.uCam.value.copy(cam.position); airU.uPlay.value += ((mode === 'play' ? 1 : 0) - airU.uPlay.value) * (mode === 'play' ? 1 : 0.06);
        K.draw(R, air[l], airT); lay.uniforms.tB.value = airT.texture; lay.uniforms.uPx.value.set(1 / airT.width, 1 / airT.height); K.draw(R, lay, null);
      }
      if (frames < 3 && ++frames === 2) { const q = K.target(4, 4, { type: C.Byte }); for (const m of [air[2], air[3], lay]) K.draw(R, m, q); q.dispose(); R.setRenderTarget(null); if (!sound()) plain(); }
    }),
  };
};
