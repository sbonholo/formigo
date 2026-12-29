/* Shared graphics kit (same file in Tree Topper and Catch the Charm). Plain script, no downloads.
   The game's own bundle hands over the few three.js classes it already contains; everything else is made here in code.
   GfxKit(T) gives: noise pictures (3D cloud noise, tiling relief maps), a full-screen painter, off-screen pictures,
   a wave spectrum (JONSWAP + Fourier transform) and the watcher that steps the quality up and down by itself. */
window.GfxKit = function (T) {
  'use strict';
  const C = { // three.js r170 numbers (constants are inlined in the bundle)
    Red: 1028, RGBA: 1023, Byte: 1009, Half: 1016, Float: 1015, UInt: 1014, Linear: 1006, Nearest: 1003, LinMip: 1008, Repeat: 1000, Clamp: 1001,
    Add: 2, Custom: 5, One: 201, Zero: 200, SrcA: 204, InvSrcA: 205, Back: 1, Double: 2 };
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1640531527); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1; };
  const noise3 = (x, y, z) => { // smooth value noise, -1..1
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
    const a = (i, j) => lerp(hash(X + i, Y + j, Z), hash(X + i, Y + j, Z + 1), w);
    return lerp(lerp(a(0, 0), a(1, 0), u), lerp(a(0, 1), a(1, 1), u), v);
  };
  // Fractal height: octaves of noise folded into ridges, each finer one sitting on the ridges of the last.
  const ridged = (x, z, oct, seed = 0) => { let a = 0.5, s = 0, f = 1, prev = 1; for (let i = 0; i < oct; i++) { let n = 1 - Math.abs(noise3(x * f + 3.7 * i, 11.3 + i + seed, z * f)); n *= n; s += n * a * prev; prev = n; f *= 2.07; a *= 0.5; } return s; };
  const soft = (x, z, oct, seed = 0) => { let a = 0.5, s = 0, f = 1; for (let i = 0; i < oct; i++) { s += a * noise3(x * f, 40.5 + i + seed, z * f); f *= 2.03; a *= 0.5; } return s; };

  // Several shapes in one, with a colour per corner.
  function merge(list) {
    let n = 0; const flat = list.map(([g, c]) => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return [q, c]; });
    const p = new Float32Array(n * 3), m = new Float32Array(n * 3), k = new Float32Array(n * 3); let o = 0;
    for (const [g, c] of flat) {
      const P = g.attributes.position, N = g.attributes.normal;
      p.set(P.array, o * 3); m.set(N.array, o * 3);
      for (let i = 0; i < P.count; i++) { const v = typeof c === 'function' ? c(P.getX(i), P.getY(i), P.getZ(i)) : c; k[(o + i) * 3] = v[0]; k[(o + i) * 3 + 1] = v[1]; k[(o + i) * 3 + 2] = v[2]; }
      o += P.count; g.dispose();
    }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(p, 3)); G.setAttribute('normal', new T.BufferAttribute(m, 3)); G.setAttribute('color', new T.BufferAttribute(k, 3));
    return G;
  }

  let cloud = null;
  function cloudTexture() { // tiling 3D noise, one byte a cell: puffy cells shaped by smooth noise; clouds and steam are cut from it
    if (cloud) return cloud;
    const n = 32, data = new Uint8Array(n * n * n), rnd = rng(812);
    const lattice = (c) => { const a = new Float32Array(c ** 3); for (let i = 0; i < a.length; i++) a[i] = rnd(); return a; };
    const value = (lat, c, x, y, z) => {
      const fx = (x / n) * c, fy = (y / n) * c, fz = (z / n) * c, xi = fx | 0, yi = fy | 0, zi = fz | 0; let u = fx - xi, v = fy - yi, w = fz - zi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
      const at = (a, b, d) => lat[((a % c) * c + (b % c)) * c + (d % c)], q = (a, b) => at(a, b, zi) * (1 - w) + at(a, b, zi + 1) * w;
      return (q(xi, yi) * (1 - v) + q(xi, yi + 1) * v) * (1 - u) + (q(xi + 1, yi) * (1 - v) + q(xi + 1, yi + 1) * v) * u;
    };
    const points = (c) => { const p = new Float32Array(c ** 3 * 3); for (let i = 0; i < p.length; i++) p[i] = rnd(); return p; };
    const worley = (pts, c, x, y, z) => {
      const fx = (x / n) * c, fy = (y / n) * c, fz = (z / n) * c, xi = fx | 0, yi = fy | 0, zi = fz | 0; let best = 9;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) {
        const o = ((((xi + a + c) % c) * c + ((yi + b + c) % c)) * c + ((zi + d + c) % c)) * 3, dx = xi + a + pts[o] - fx, dy = yi + b + pts[o + 1] - fy, dz = zi + d + pts[o + 2] - fz, q = dx * dx + dy * dy + dz * dz;
        if (q < best) best = q;
      }
      return 1 - Math.min(1, Math.sqrt(best));
    };
    const l4 = lattice(4), l8 = lattice(8), w4 = points(4), w8 = points(8); let i = 0;
    for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const s = value(l4, 4, x, y, z) * 0.62 + value(l8, 8, x, y, z) * 0.38, w = worley(w4, 4, x, y, z) * 0.65 + worley(w8, 8, x, y, z) * 0.35;
      data[i++] = clamp((s * 0.55 + w * 0.75 - 0.22) * 1.25, 0, 1) * 255;
    }
    cloud = new T.Data3DTexture(data, n, n, n);
    cloud.format = C.Red; cloud.type = C.Byte; cloud.minFilter = cloud.magFilter = C.Linear; cloud.wrapS = cloud.wrapT = cloud.wrapR = C.Repeat; cloud.unpackAlignment = 1; cloud.needsUpdate = true;
    return cloud;
  }

  const maps = {};
  function detailMap(kind, n = 256) { // tiling relief: slopes in red and green, height in alpha
    if (maps[kind]) return maps[kind];
    const h = new Float32Array(n * n), rnd = rng(kind.length * 977 + 5);
    const octave = (cells, amp, shape) => {
      const l = new Float32Array(cells * cells); for (let i = 0; i < l.length; i++) l[i] = rnd();
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const fx = (x / n) * cells, fy = (y / n) * cells, xi = fx | 0, yi = fy | 0; let u = fx - xi, v = fy - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
        const x1 = (xi + 1) % cells, y1 = (yi + 1) % cells, q = (l[yi * cells + xi] * (1 - u) + l[yi * cells + x1] * u) * (1 - v) + (l[y1 * cells + xi] * (1 - u) + l[y1 * cells + x1] * u) * v;
        h[y * n + x] += amp * shape(q);
      }
    };
    const ridge = (q) => 1 - Math.abs(2 * q - 1), id = (q) => q;
    if (kind === 'rock') { octave(6, 0.5, ridge); octave(13, 0.27, ridge); octave(27, 0.15, ridge); octave(61, 0.09, id); octave(127, 0.05, id); }
    else { octave(5, 0.4, id); octave(11, 0.26, id); octave(29, 0.18, id); octave(67, 0.12, id); }
    const k = kind === 'rock' ? 9 : 6, data = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = (h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)]) * k, dy = (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * k, l = 1 / Math.hypot(dx, dy, 1), o = (y * n + x) * 4;
      data[o] = (-dx * l * 0.5 + 0.5) * 255; data[o + 1] = (-dy * l * 0.5 + 0.5) * 255; data[o + 2] = (l * 0.5 + 0.5) * 255; data[o + 3] = clamp(h[y * n + x], 0, 1) * 255;
    }
    return (maps[kind] = dataTexture(data, n, n, true));
  }
  function dataTexture(data, w, h, mips, type = C.Byte, wrap = C.Repeat) {
    const t = new T.DataTexture(data, w, h, C.RGBA, type); t.wrapS = t.wrapT = wrap; t.magFilter = mips === null ? C.Nearest : C.Linear; t.minFilter = mips === null ? C.Nearest : mips ? C.LinMip : C.Linear; t.generateMipmaps = !!mips; t.needsUpdate = true; return t;
  }

  // One big triangle over the whole picture.
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new T.BufferGeometry();
  tri.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 3, 0, -1, -1, 0, 3, -1, 0]), 3)); tri.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 2, 0, 0, 2, 0]), 2));
  const quad = new T.Mesh(tri, null); quad.frustumCulled = false;
  const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const pass = (frag, uniforms, defines = {}, extra = {}) => new T.ShaderMaterial(Object.assign({ uniforms, defines, vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped: false }, extra));
  const draw = (r, material, target) => { const a = r.autoClear, s = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; quad.material = material; r.setRenderTarget(target); r.render(quad, cam); r.autoClear = a; r.shadowMap.autoUpdate = s; };
  const target = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), Object.assign({ type: C.Half, depthBuffer: false, minFilter: C.Linear, magFilter: C.Linear }, o));

  // Waves from a real spectrum (JONSWAP: how wind spreads its energy over long and short waves), turned into slopes with a Fourier transform.
  class Waves {
    constructor({ n = 32, size = 9, wind = 2.4, dir = [0.8, 0.6], fetch = 30, g = 9.81, gain = 1 } = {}) {
      this.n = n; this.size = size; this.gain = gain; this.t = -1; const rnd = rng(1234), gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2832 * rnd()), N = n * n;
      this.h0 = new Float32Array(N * 4); this.w = new Float32Array(N); this.kx = new Float32Array(N); this.kz = new Float32Array(N);
      const wp = 22 * Math.pow((g * g) / (wind * fetch), 1 / 3), al = 0.076 * Math.pow((wind * wind) / (fetch * g), 0.22), dk = 6.2832 / size, dl = Math.hypot(dir[0], dir[1]);
      for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
        const i = z * n + x, kx = (x < n / 2 ? x : x - n) * dk, kz = (z < n / 2 ? z : z - n) * dk, k = Math.hypot(kx, kz); this.kx[i] = kx; this.kz[i] = kz; this.w[i] = Math.sqrt(g * k);
        if (k < 1e-6) continue;
        const w = this.w[i], s = w <= wp ? 0.07 : 0.09, r = Math.exp(-((w - wp) ** 2) / (2 * s * s * wp * wp)), S = ((al * g * g) / w ** 5) * Math.exp(-1.25 * (wp / w) ** 4) * 3.3 ** r, c = (kx * dir[0] + kz * dir[1]) / (k * dl);
        const a = Math.sqrt(S * (2 / Math.PI) * c * c * (c < 0 ? 0.3 : 1) * ((0.5 * g) / w / k) * dk * dk) / Math.SQRT2; this.h0[i * 4] = gauss() * a; this.h0[i * 4 + 1] = gauss() * a;
      }
      for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) { const i = z * n + x, j = ((n - z) % n) * n + ((n - x) % n); this.h0[i * 4 + 2] = this.h0[j * 4]; this.h0[i * 4 + 3] = -this.h0[j * 4 + 1]; }
      this.a = new Float32Array(N * 2); this.data = new Uint8Array(N * 4).fill(128);
      this.rev = new Uint16Array(n); const bits = Math.log2(n); for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); this.rev[i] = r; }
      this.cos = new Float32Array(n / 2); this.sin = new Float32Array(n / 2); for (let i = 0; i < n / 2; i++) { this.cos[i] = Math.cos((6.2831853 * i) / n); this.sin[i] = Math.sin((6.2831853 * i) / n); }
      this.tex = dataTexture(this.data, n, n, false);
      this.gain = 1; this.update(0); let q = 0; for (let i = 0; i < N; i++) q += this.a[i * 2] ** 2; this.gain = (0.28 / Math.sqrt(q / N)) * gain; this.t = -1; // slopes filling the byte well, whatever the wind
    }
    line(b, s, st) {
      const n = this.n, rev = this.rev;
      for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { const p = (s + i * st) * 2, q = (s + j * st) * 2; let t = b[p]; b[p] = b[q]; b[q] = t; t = b[p + 1]; b[p + 1] = b[q + 1]; b[q + 1] = t; } }
      for (let len = 2; len <= n; len <<= 1) { const half = len >> 1, inc = n / len;
        for (let i = 0; i < n; i += len) for (let j = 0, k = 0; j < half; j++, k += inc) { const p = (s + (i + j) * st) * 2, q = (s + (i + j + half) * st) * 2, c = this.cos[k], d = this.sin[k], re = b[q] * c - b[q + 1] * d, im = b[q] * d + b[q + 1] * c; b[q] = b[p] - re; b[q + 1] = b[p + 1] - im; b[p] += re; b[p + 1] += im; } }
    }
    update(t) { // about 20 times a second is enough for slow milk
      if (Math.abs(t - this.t) < 0.045) return; this.t = t;
      const { n, h0, w, kx, kz, a, data } = this, N = n * n;
      for (let i = 0; i < N; i++) { const co = Math.cos(w[i] * t), si = Math.sin(w[i] * t), o = i * 4, re = h0[o] * co - h0[o + 1] * si + h0[o + 2] * co + h0[o + 3] * si, im = h0[o] * si + h0[o + 1] * co - h0[o + 2] * si + h0[o + 3] * co; a[i * 2] = -im * kx[i] - re * kz[i]; a[i * 2 + 1] = re * kx[i] - im * kz[i]; }
      for (let y = 0; y < n; y++) this.line(a, y * n, 1); for (let x = 0; x < n; x++) this.line(a, x, n);
      const k = this.gain * 127; for (let i = 0; i < N; i++) { data[i * 4] = clamp(a[i * 2] * k + 128, 0, 255); data[i * 4 + 1] = clamp(a[i * 2 + 1] * k + 128, 0, 255); }
      this.tex.needsUpdate = true;
    }
  }

  /* Watches the time between pictures while playing and steps the quality down before the game stutters, and back up when
     there is room. A step up that did not hold is not tried again for a while (twice as long each time). */
  class Governor {
    constructor({ key, max = 3, start = 2, min = 1, apply }) {
      Object.assign(this, { key, max, min, apply, slow: 0, fine: 0, hold: 0, wait: 6, sinceUp: 99, skip: 1 });
      let l = NaN; try { l = parseInt(localStorage.getItem(key), 10); } catch (e) {}
      this.level = l >= min && l <= max ? l : start; apply(this.level);
    }
    set(l, save = true) { l = clamp(l, this.min, this.max); if (l === this.level) return; this.level = l; this.slow = this.fine = 0; this.skip = 0.8; this.apply(l); if (save) try { localStorage.setItem(this.key, l); } catch (e) {} }
    tick(ms, playing) {
      if (this.locked || !playing || ms > 400 || ms <= 0) return;
      const s = ms / 1000; if ((this.skip -= s) > 0) return;
      this.sinceUp += s; this.hold -= s;
      this.slow = Math.max(0, this.slow + (ms > 22 ? s * Math.min(3, ms / 22) : -s * 0.6)); this.fine = ms > 20 ? Math.max(0, this.fine - s * 2) : this.fine + s;
      if (this.slow > 1.4 && this.level > this.min) { if (this.sinceUp < 12) { this.wait = Math.min(240, this.wait * 2); this.hold = this.wait * 8; } this.set(this.level - 1); }
      else if (this.fine > this.wait && this.hold <= 0 && this.level < this.max) { this.sinceUp = 0; this.set(this.level + 1); }
    }
  }
  return { C, clamp, lerp, smooth, rng, noise3, ridged, soft, merge, cloudTexture, detailMap, dataTexture, pass, draw, target, Waves, Governor, VERT };
};
