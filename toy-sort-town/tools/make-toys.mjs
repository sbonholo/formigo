// Models the nine toys and the present and writes www/toys.js (about 20 seconds). Every toy is original and made here from plain shapes.
//   m: [roughness, metal, varnish, pattern]   patterns: 0 plain, 1 wood, 2 plush, 3 tin, 4 sparkle, 5 glowing, 6 paper, 7 ball panels, 8 car windows
import fs from 'fs'; import { Worker, isMainThread, parentPort, workerData } from 'worker_threads'; import os from 'os';
import { sph, ell, box, cyl, cone, tor, cap, line, lathe, uni, sub, cut, blend, carve, at, rx, ry, rz, mirX, mirZ, grow, puff, slab, build, pack, tint, smooth } from './sdf.mjs';
const PI = Math.PI, H = Math.hypot, INK = 0x2a1c2e, CREAM = 0xfff1d6, EYE = [0.08, 0, 1, 0], WHITE = 0xffffff;
const VINYL = [0.28, 0, 1, 0], RUBBER = [0.42, 0, 0.55, 0], PAINT = [0.5, 0, 0.45, 1], WOOD = [0.62, 0, 0.25, 1], PLUSH = [0.95, 0, 0, 2], SHORT = [0.4, 0, 0, 2], TIN = [0.3, 0.25, 1, 3], CHROME = [0.16, 1, 0.4, 0], GLOW = [0.3, 0, 1, 5], SUGAR = [0.25, 0, 1, 0];
/* an eye: dark bead with a white glint on the upper left */
const eye = (x, y, z, r) => [{ f: at(sph(r), x, y, z), c: INK, m: EYE, cell: r / 3.2 }, { f: at(sph(r * 0.36), x - r * 0.34, y + r * 0.42, z + r * 0.78), c: WHITE, m: [0.3, 0, 0, 5], cell: r / 7, thin: 1 }];
const star2 = (R, r, n = 5) => (x, y) => { const a = PI / n; let t = Math.atan2(x, y); t = Math.abs(((t % (2 * a)) + 3 * a) % (2 * a) - a); const q = H(x, y), px = q * Math.sin(t), py = q * Math.cos(t), ax = 0, ay = R, bx = r * Math.sin(a), by = r * Math.cos(a), ex = bx - ax, ey = by - ay, h = Math.min(1, Math.max(0, ((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey))), dx = px - ax - ex * h, dy = py - ay - ey * h; return H(dx, dy) * (ex * (py - ay) - ey * (px - ax) > 0 ? 1 : -1); };
const TOYS = {
  ball() { // rubber play ball: eight panels with soft seams and a cap at each pole
const R = 0.43, f = [{ f: sph(R), c: 0xe8352f, m: [0.4, 0, 0.6, 7], cell: 0.045 }]; for (const s of [1, -1]) f.push({ f: at(ell(0.14, 0.045, 0.14), 0, s * (R - 0.008), 0), c: 0xe8352f, m: RUBBER, cell: 0.03 }); return [f, { turn: (p) => tilt(p, 0.42, -0.34) }];
  },
  block() { // painted wooden letter block
    const s = 0.355, A = (k) => { const g = line([[-0.13, -0.15, 0], [0, 0.16, 0], [0.13, -0.15, 0]], 0.036), b = cap([-0.075, -0.045, 0], [0.075, -0.045, 0], 0.032), h = at(uni(g, b), 0, 0, 0.335); return k ? ry(h, (k * PI) / 2) : h; };
    const pit = [0, 1, 2, 3].map((k) => ry(at(box(0.255, 0.255, 0.03, 0.03), 0, 0, 0.36), (k * PI) / 2)); pit.push(rx(at(box(0.255, 0.255, 0.03, 0.03), 0, 0, 0.36), -PI / 2));
    return [[{ f: sub(box(s, s, s, 0.07), ...pit), c: 0x1f6df0, m: PAINT, cell: 0.038 }, { f: box(0.338, 0.338, 0.338, 0.06), c: 0xfff0cf, m: PAINT, cell: 0.05 }, { f: uni(A(0), A(1), A(2), A(3)), c: 0x1f6df0, m: PAINT, cell: 0.02 }, { f: at(rx(tor(0.12, 0.034), PI / 2), 0, 0.335, 0), c: 0x1f6df0, m: PAINT, cell: 0.022 }], { turn: (p) => tilt(p, 0.2, -0.42) }];
  },
  duck() {
    const body = blend(0.12, at(ell(0.37, 0.25, 0.28), -0.03, -0.17, 0), at(rz(ell(0.17, 0.1, 0.13), 0.75), -0.35, -0.02, 0), at(ell(0.17, 0.16, 0.17), 0.13, -0.02, 0)), head = at(sph(0.235), 0.13, 0.195, 0), tuft = at(rz(ell(0.045, 0.085, 0.04), 0.5), 0.08, 0.43, 0);
    const wing = mirZ(at(rz(ell(0.19, 0.115, 0.06), -0.28), -0.09, -0.12, 0.262)), Y = 0xffcf1a; return [[{ f: blend(0.07, body, head, tuft), c: (p) => tint(Y, 0xf59e0b, smooth(-0.15, -0.42, p[1]) * 0.55), m: VINYL }, { f: wing, c: 0xffbf0f, m: VINYL, cell: 0.026 },
      { f: blend(0.03, at(rz(ell(0.15, 0.04, 0.115), 0.12), 0.38, 0.19, 0), at(rz(ell(0.11, 0.03, 0.09), -0.2), 0.36, 0.135, 0)), c: 0xf9701a, m: VINYL, cell: 0.022 }, ...eye(0.275, 0.265, 0.155, 0.046), ...eye(0.275, 0.265, -0.155, 0.046), { f: mirZ(at(ell(0.03, 0.032, 0.02), 0.255, 0.155, 0.192)), c: 0xff9a4d, m: VINYL, cell: 0.018 }], { turn: (p) => tilt(p, 0.06, -0.62) }];
  },
  bear() { // plush: real fur is grown on these in the game
    const B = 0xbd7a45, L = 0xf8dfb6, head = blend(0.06, at(ell(0.355, 0.32, 0.3), 0, -0.02, 0), mirX(at(ell(0.15, 0.13, 0.15), 0.16, -0.16, 0.1)));
    return [[{ f: head, c: B, m: PLUSH }, { f: mirX(at(carve(0.05, ell(0.135, 0.135, 0.085), at(sph(0.1), 0, 0, 0.12)), 0.27, 0.27, -0.02)), c: B, m: PLUSH, cell: 0.028 }, { f: mirX(at(ell(0.085, 0.085, 0.04), 0.27, 0.268, 0.03)), c: L, m: SHORT, cell: 0.024 }, { f: at(ell(0.17, 0.125, 0.12), 0, -0.115, 0.262), c: L, m: SHORT, cell: 0.026 },
      { f: at(blend(0.03, ell(0.08, 0.052, 0.045), at(ell(0.035, 0.045, 0.035), 0, -0.025, 0)), 0, -0.04, 0.395), c: INK, m: [0.25, 0, 1, 0], cell: 0.014 }, ...(process.env.ICON ? [ // on the icon the bear laughs
        { f: cut(at(ell(0.1, 0.092, 0.06), 0, -0.118, 0.352), (x, y) => y + 0.118), c: 0x6b1a24, m: [0.5, 0, 0.3, 0], cell: 0.012 }, { f: at(ell(0.058, 0.036, 0.03), 0, -0.186, 0.392), c: 0xff7d86, m: [0.5, 0, 0.6, 0], cell: 0.012 }, ...[-1, 1].flatMap((k) => [...eye(k * 0.145, 0.075, 0.292, 0.074), { f: at(sph(0.013), k * 0.145 + 0.024, 0.05, 0.362), c: WHITE, m: [0.3, 0, 0, 5], cell: 0.008, thin: 1 }])] : [{ f: uni(line([[0, -0.08, 0.41], [0, -0.135, 0.408]], 0.013), mirX(line([[0, -0.135, 0.408], [0.04, -0.165, 0.398], [0.08, -0.15, 0.384]], 0.013))), c: INK, m: [0.8, 0, 0, 0], cell: 0.0125 }, ...eye(-0.14, 0.065, 0.298, 0.055), ...eye(0.14, 0.065, 0.298, 0.055)]),
      { f: uni(mirX(at(rz(ell(0.115, 0.062, 0.05), -0.32), 0.11, -0.345, 0.25)), at(ell(0.042, 0.05, 0.05), 0, -0.335, 0.28)), c: 0xe8453c, m: [0.7, 0, 0.1, 0], cell: 0.022 }], { turn: (p) => tilt(p, -0.04, -0.14) }];
  },
  star() { // pearly cushion star with a sleepy smile
    const s2 = star2(0.455, 0.255), o = (x, y) => s2(x, y) - 0.02;
    return [[{ f: puff(o, 0.2, 0.2), c: (p) => tint(0xff3f95, 0xff8cc6, smooth(-0.35, 0.42, p[1])), m: [0.3, 0, 1, 4], cell: 0.027 }, ...eye(-0.1, 0.04, 0.18, 0.045), ...eye(0.1, 0.04, 0.18, 0.045), { f: line([[-0.055, -0.05, 0.205], [-0.025, -0.08, 0.205], [0.025, -0.08, 0.205], [0.055, -0.05, 0.205]], 0.015), c: INK, m: [0.6, 0, 0.3, 0], cell: 0.014 }], { turn: (p) => tilt(p, -0.05, -0.2) }];
  },
  donut() { // squishy toy ring: dough, dripping grape icing and sugar strands
    const R = 0.265, r = 0.165, wave = (x, y) => { const a = Math.atan2(y, x); return 0.03 * Math.sin(a * 5 + 0.7) + 0.022 * Math.sin(a * 9 + 2) - 0.015; }, ice = (x, y, z) => { const d = H(H(x, y) - R, z) - r - 0.03, e = -(z + wave(x, y)) * 0.8, k = 0.05, h = Math.max(k - Math.abs(d - e), 0) / k; return Math.max(d, e) + h * h * k * 0.25; }, bits = [], COL = [0xffffff, 0xffd23f, 0x4fe0ff, 0xff7ab0, 0x9dff8a];
    for (let i = 0; i < 24; i++) { const a = i * 2.399, t = -0.62 + ((i * 0.618) % 1) * 1.35, q = R + Math.sin(t) * (r + 0.034), z = Math.cos(t) * (r + 0.034), x = Math.cos(a) * q, y = Math.sin(a) * q, d = i * 1.9, ux = -Math.sin(a) * Math.cos(d), uy = Math.cos(a) * Math.cos(d), w = Math.sin(d) * 0.85; const ex = (ux + Math.cos(a) * Math.cos(t) * w) * 0.028, ey = (uy + Math.sin(a) * Math.cos(t) * w) * 0.028, ez = -Math.sin(t) * w * 0.028; bits.push({ f: cap([x - ex, y - ey, z - ez], [x + ex, y + ey, z + ez], 0.0145), c: COL[i % 5], m: SUGAR, cell: 0.0135, thin: 1, lo: [x - 0.06, y - 0.06, z - 0.06], hi: [x + 0.06, y + 0.06, z + 0.06] }); }
    return [[{ f: tor(R, r), c: (p) => tint(0xe9ab5c, 0xf8dca8, smooth(0.05, 0, Math.abs(p[2] + 0.035))), m: [0.75, 0, 0.1, 0], cell: 0.036 }, { f: ice, c: 0x8d3ff2, m: SUGAR, cell: 0.025 }, ...bits], { turn: (p) => tilt(p, -0.22, -0.34) }];
  },
  robot() { // tin wind-up robot head
    const T = 0x13aba4; return [[{ f: box(0.335, 0.27, 0.27, 0.09), c: T, m: TIN, cell: 0.032 }, { f: at(box(0.255, 0.175, 0.05, 0.045), 0, 0.005, 0.255), c: 0xd9fbf4, m: TIN, cell: 0.026 }, { f: mirX(at(rx(cyl(0.098, 0.03, 0.014), PI / 2), 0.118, 0.055, 0.3)), c: 0xe3e8ee, m: CHROME, cell: 0.019 }, { f: mirX(at(sph(0.072), 0.118, 0.055, 0.302)), c: INK, m: EYE, cell: 0.02 }, { f: mirX(at(sph(0.027), 0.118 - 0, 0.08, 0.365)), c: 0x9bfff0, m: GLOW, cell: 0.012, thin: 1 },
      { f: at(box(0.13, 0.042, 0.03, 0.02), 0, -0.1, 0.297), c: 0x0b6f72, m: TIN, cell: 0.018 }, { f: uni(...[-0.075, -0.025, 0.025, 0.075].map((x) => at(box(0.0105, 0.034, 0.03, 0.008), x, -0.1, 0.308))), c: 0xe3e8ee, m: CHROME, cell: 0.0105 }, { f: mirX(at(rz(cyl(0.105, 0.05, 0.02), PI / 2), 0.37, 0.0, 0)), c: 0xff8a2b, m: TIN, cell: 0.026 }, { f: mirX(at(rz(cyl(0.05, 0.03, 0.014), PI / 2), 0.43, 0, 0)), c: 0xe3e8ee, m: CHROME, cell: 0.02 },
      { f: uni(at(cyl(0.022, 0.07, 0.01), 0, 0.32, 0), at(cyl(0.07, 0.022, 0.012), 0, 0.278, 0)), c: 0xe3e8ee, m: CHROME, cell: 0.017 }, { f: at(sph(0.066), 0, 0.415, 0), c: 0xff3b3b, m: GLOW, cell: 0.022 }, { f: at(cyl(0.2, 0.05, 0.02), 0, -0.29, 0), c: 0x0b7f80, m: TIN, cell: 0.032 }], { turn: (p) => tilt(p, 0.05, -0.3) }];
  },
  car() { // chubby die-cast car
    const G = 0x23a84f, arch = mirX(mirZ(at(rx(cyl(0.137, 0.12, 0.02), PI / 2), 0.23, -0.175, 0.23))), low = blend(0.08, at(box(0.425, 0.115, 0.235, 0.1), 0, -0.09, 0), at(ell(0.2, 0.12, 0.2), 0.24, -0.04, 0)), roof = at(ell(0.27, 0.235, 0.215), -0.05, 0.03, 0);
    return [[{ f: sub(blend(0.06, low, roof), arch), c: G, m: [0.25, 0.05, 1, 8], cell: 0.03 },
      { f: mirX(mirZ(at(rx(cyl(0.122, 0.055, 0.04), PI / 2), 0.23, -0.185, 0.205))), c: 0x2b2433, m: [0.8, 0, 0.1, 0], cell: 0.026 }, { f: mirX(mirZ(at(rx(cyl(0.07, 0.02, 0.014), PI / 2), 0.23, -0.185, 0.258))), c: CREAM, m: [0.3, 0.2, 1, 0], cell: 0.019 }, { f: mirZ(at(sph(0.052), 0.4, -0.055, 0.14)), c: 0xfff3b0, m: GLOW, cell: 0.02 }, { f: uni(at(box(0.03, 0.03, 0.22, 0.024), 0.43, -0.155, 0), at(box(0.03, 0.03, 0.22, 0.024), -0.43, -0.155, 0)), c: 0xe9edf2, m: CHROME, cell: 0.021 }, { f: mirZ(at(sph(0.034), -0.415, -0.06, 0.15)), c: 0xff4a3d, m: GLOW, cell: 0.015 }], { turn: (p) => [...[tilt(p, 0.16, -0.62)].map(([x, y, z]) => [x, y + 0.02, z])][0] }];
  },
  rocket() { // enamel moon rocket
    const O = 0xff6a13, W = 0xfff6e6, prof = (y) => 0.215 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(y + 0.05) / 0.52, 2.3))), bod = lathe((q, y) => Math.max((q - prof(y)) * 0.72, Math.abs(y + 0.05) - 0.51)), hull = cut(bod, (x, y) => -0.33 - y), fin = (k) => ry(at(slab((x, y) => { const d = H(Math.max(0, Math.abs(x - 0.02) - 0.07), Math.max(0, Math.abs(y + 0.02 + x * 0.9) - 0.1)) - 0.045; return d; }, 0.034, 0.026), 0.2, -0.27, 0), k);
    return [[{ f: cut(hull, (x, y) => y - 0.19), c: W, m: [0.22, 0, 1, 0], cell: 0.03 }, { f: cut(grow(hull, 0.004), (x, y) => 0.19 - y), c: O, m: [0.22, 0, 1, 0], cell: 0.028 }, { f: cut(grow(bod, 0.022), (x, y) => Math.abs(y - 0.19) - 0.02), c: 0xe9edf2, m: CHROME, cell: 0.018 }, { f: uni(fin(-0.5), fin(-0.5 + 2.094), fin(-0.5 + 4.189), fin(-0.5 + 2.094 * 0)), c: O, m: [0.22, 0, 1, 0], cell: 0.025 }, { f: cut(grow(bod, 0.018), (x, y) => Math.abs(y + 0.215) - 0.032), c: O, m: [0.22, 0, 1, 0], cell: 0.022 },
      { f: at(tor(0.092, 0.026), 0, 0.03, 0.2), c: 0xe9edf2, m: CHROME, cell: 0.018 }, { f: at(ell(0.085, 0.085, 0.035), 0, 0.03, 0.2), c: (p) => tint(0x1d6fd1, 0x8fe3ff, smooth(-0.04, 0.09, p[1] - 0.03 - p[0] * 0.5)), m: EYE, cell: 0.02 }, { f: at(cone(0.13, 0.12, 0.05, 0.014), 0, -0.365, 0), c: 0x8d93a3, m: CHROME, cell: 0.022 }, { f: at(sph(0.03), 0, 0.475, 0), c: 0xe9edf2, m: CHROME, cell: 0.013 }], { turn: (p) => tiltZ(tilt(p, 0.05, 0), -0.14).map((v) => v * 0.9) }];
  },
  gift() { // wrapped toy
    const s = 0.33, V = 0x5a3fd6, Y = 0xffcb2e, loop = (k) => at(rz((x, y, z) => { const q = H(x / 1.5, y) - 0.072; return H(Math.max(0, Math.abs(q) - 0.008), Math.max(0, Math.abs(z) - 0.03)) - 0.014; }, k * 0.42), k * 0.135, 0.37, 0);
    return [[{ f: at(box(s, s - 0.05, s, 0.045), 0, -0.07, 0), c: V, m: [0.45, 0, 0.5, 6], cell: 0.04 }, { f: at(box(s + 0.022, 0.07, s + 0.022, 0.03), 0, 0.2, 0), c: 0x6d51ee, m: [0.45, 0, 0.5, 6], cell: 0.036 }, { f: uni(at(box(0.068, s - 0.04, s + 0.03, 0.02), 0, -0.065, 0), at(box(s + 0.03, s - 0.04, 0.068, 0.02), 0, -0.065, 0), at(box(0.072, 0.07, s + 0.036, 0.018), 0, 0.207, 0), at(box(s + 0.036, 0.07, 0.072, 0.018), 0, 0.207, 0)), c: Y, m: [0.3, 0, 0.9, 0], cell: 0.03 }, { f: uni(loop(1), loop(-1)), c: Y, m: [0.3, 0, 0.9, 0], cell: 0.018 }, { f: at(ell(0.05, 0.045, 0.05), 0, 0.325, 0), c: 0xffb300, m: [0.3, 0, 0.9, 0], cell: 0.02 }], { turn: (p) => tilt(p, 0.14, -0.38) }];
  },
};
function tintN(a, b, t) { const c = tint(a, b, t); return (Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2]); }
function tilt([x, y, z], a, b) { const x2 = x * Math.cos(b) + z * Math.sin(b), z2 = -x * Math.sin(b) + z * Math.cos(b); return [x2, y * Math.cos(a) - z2 * Math.sin(a), y * Math.sin(a) + z2 * Math.cos(a)]; } // turn round, then nod
function tiltZ([x, y, z], a) { return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z]; }
const names = Object.keys(TOYS);
const fine = +process.env.DETAIL || 1; // DETAIL=0.45 with OUT=<file> makes finer toys for the icon
const make = (n) => { const [parts, o = {}] = TOYS[n](); return build(parts.map((p) => ({ ...p, cell: (p.cell || o.cell || 0.036) * fine })), { ...o, err: (o.err || 0.0022) * fine * fine }); };
if (!isMainThread) parentPort.postMessage(make(workerData));
else {
  const out = {}, jobs = [...names]; await Promise.all(Array.from({ length: os.cpus().length }, async () => { while (jobs.length) { const n = jobs.shift(); out[n] = await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: n }); w.on('message', ok); w.on('error', no); }); } }));
  for (const n of names) console.log(n.padEnd(8), out[n].P.length, 'points', out[n].I.length / 3, 'triangles'); const b = pack(names.map((n) => out[n])); fs.writeFileSync(process.env.OUT || new URL('../www/toys.js', import.meta.url), `/* Made by tools/make-toys.mjs: ${names.join(', ')}. */\nwindow.TOY_MESH='${b.toString('base64')}';\n`); console.log((b.length / 1024) | 0, 'KB');
}
