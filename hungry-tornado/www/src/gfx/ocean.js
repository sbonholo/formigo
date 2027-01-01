// Sea waves from a real wave spectrum: a JONSWAP spectrum (how wind spreads its energy over long and short waves) turned
// into a moving surface with a Fourier transform, as in films. A 64 x 64 patch is worked out on the processor (about a
// thousandth of a second) and sent to the graphics chip as slopes and foam; two sizes of the patch are laid over each other.
import * as THREE from '../three.js';
import { rng } from './util.js';

const G = 9.81;
export class WaveSpectrum {
  // size = metres covered by the patch; wind = metres a second; dir = where the wind blows.
  constructor({ n = 64, size = 190, wind = 13, dir = [0.8, 0.6], fetch = 120000, chop = 1.1, gain = 1, tall = 1 } = {}) {
    this.n = n; this.size = size; this.chop = chop; this.tall = tall; // tall = metres that half the blue channel stands for this.t = -1;
    const rnd = rng(1234), gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
    const N = n * n;
    this.h0 = new Float32Array(N * 4); this.w = new Float32Array(N); this.kx = new Float32Array(N); this.kz = new Float32Array(N); this.ik = new Float32Array(N);
    const wp = 22 * Math.pow((G * G) / (wind * fetch), 1 / 3), alpha = 0.076 * Math.pow((wind * wind) / (fetch * G), 0.22), dk = (2 * Math.PI) / size, dl = Math.hypot(dir[0], dir[1]);
    const amp = (kx, kz) => {
      const k = Math.hypot(kx, kz); if (k < 1e-6) return 0;
      const w = Math.sqrt(G * k), s = w <= wp ? 0.07 : 0.09, r = Math.exp(-((w - wp) ** 2) / (2 * s * s * wp * wp));
      const S = ((alpha * G * G) / w ** 5) * Math.exp(-1.25 * (wp / w) ** 4) * 3.3 ** r; // JONSWAP
      const c = (kx * dir[0] + kz * dir[1]) / (k * dl), spread = (2 / Math.PI) * c * c * (c < 0 ? 0.08 : 1);
      return Math.sqrt(S * spread * ((0.5 * G) / w / k) * dk * dk);
    };
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
      const i = z * n + x, kx = (x < n / 2 ? x : x - n) * dk, kz = (z < n / 2 ? z : z - n) * dk, k = Math.hypot(kx, kz);
      this.kx[i] = kx; this.kz[i] = kz; this.ik[i] = k ? 1 / k : 0; this.w[i] = Math.sqrt(G * k);
      const a = gain * amp(kx, kz) / Math.SQRT2;
      this.h0[i * 4] = gauss() * a; this.h0[i * 4 + 1] = gauss() * a;
    }
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) { // conjugate of h0(-k), so the surface comes out real
      const i = z * n + x, j = ((n - z) % n) * n + ((n - x) % n);
      this.h0[i * 4 + 2] = this.h0[j * 4]; this.h0[i * 4 + 3] = -this.h0[j * 4 + 1];
    }
    this.a = new Float32Array(N * 2); this.c = new Float32Array(N * 2);
    this.data = new Uint8Array(N * 4); this.foam = new Float32Array(N); this.height = new Float32Array(N);
    this.rev = new Uint16Array(n); const bits = Math.log2(n);
    for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); this.rev[i] = r; }
    this.cos = new Float32Array(n / 2); this.sin = new Float32Array(n / 2);
    for (let i = 0; i < n / 2; i++) { this.cos[i] = Math.cos((2 * Math.PI * i) / n); this.sin[i] = Math.sin((2 * Math.PI * i) / n); }
    this.tex = new THREE.DataTexture(this.data, n, n, THREE.RGBAFormat);
    this.tex.wrapS = this.tex.wrapT = THREE.RepeatWrapping; this.tex.magFilter = THREE.LinearFilter; this.tex.minFilter = THREE.LinearMipmapLinearFilter; this.tex.generateMipmaps = true; this.tex.anisotropy = 4;
    this.update(0);
  }
  line(buf, start, step) {
    const n = this.n, rev = this.rev;
    for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { const p = (start + i * step) * 2, q = (start + j * step) * 2; let t = buf[p]; buf[p] = buf[q]; buf[q] = t; t = buf[p + 1]; buf[p + 1] = buf[q + 1]; buf[q + 1] = t; } }
    for (let len = 2; len <= n; len <<= 1) {
      const half = len >> 1, inc = n / len;
      for (let i = 0; i < n; i += len) for (let j = 0, k = 0; j < half; j++, k += inc) {
        const p = (start + (i + j) * step) * 2, q = (start + (i + j + half) * step) * 2, c = this.cos[k], s = this.sin[k];
        const re = buf[q] * c - buf[q + 1] * s, im = buf[q] * s + buf[q + 1] * c;
        buf[q] = buf[p] - re; buf[q + 1] = buf[p + 1] - im; buf[p] += re; buf[p + 1] += im;
      }
    }
  }
  fft(buf) { const n = this.n; for (let y = 0; y < n; y++) this.line(buf, y * n, 1); for (let x = 0; x < n; x++) this.line(buf, x, n); }
  update(t) {
    if (Math.abs(t - this.t) < 1 / 24) return;
    const dt = this.t < 0 ? 0.1 : Math.min(0.2, Math.abs(t - this.t)); this.t = t;
    const { n, h0, w, kx, kz, ik, a, c } = this, N = n * n;
    for (let i = 0; i < N; i++) {
      const co = Math.cos(w[i] * t), si = Math.sin(w[i] * t), o = i * 4;
      const re = h0[o] * co - h0[o + 1] * si + h0[o + 2] * co + h0[o + 3] * si, im = h0[o] * si + h0[o + 1] * co - h0[o + 2] * si + h0[o + 3] * co;
      const X = kx[i], Z = kz[i], q = ik[i];
      // Two real results travel in one transform: slope x + i slope z; then height + i squeeze (how much crests bunch up).
      a[i * 2] = -im * X - re * Z; a[i * 2 + 1] = re * X - im * Z;
      const sq = q ? (X * X + Z * Z) * q : 0; // the squeeze is the divergence of the sideways motion
      c[i * 2] = re - im * sq; c[i * 2 + 1] = im + re * sq;
    }
    this.fft(a); this.fft(c);
    const out = this.data, foam = this.foam, fade = Math.exp(-dt * 0.9);
    for (let i = 0; i < N; i++) {
      this.height[i] = c[i * 2];
      const j = c[i * 2 + 1] * this.chop, f = (j - 0.34) * 2.6; // crests that fold over turn white
      foam[i] = Math.max(foam[i] * fade, f < 0 ? 0 : f > 1 ? 1 : f);
      const sx = a[i * 2] * 0.5 + 0.5, sz = a[i * 2 + 1] * 0.5 + 0.5, h = c[i * 2] * 0.5 / this.tall + 0.5;
      out[i * 4] = sx < 0 ? 0 : sx > 1 ? 255 : sx * 255; out[i * 4 + 1] = sz < 0 ? 0 : sz > 1 ? 255 : sz * 255; out[i * 4 + 2] = h < 0 ? 0 : h > 1 ? 255 : h * 255; out[i * 4 + 3] = foam[i] * 255;
    }
    this.tex.needsUpdate = true;
  }
  dispose() { this.tex.dispose(); }
}
