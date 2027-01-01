// Small modelling kit: shapes as distance functions, turned into light triangle meshes with soft contact shadows baked in.
export const V = (x, y, z) => [x, y, z];
const len = Math.hypot, max = Math.max, min = Math.min, abs = Math.abs, cl = (v, a, b) => min(b, max(a, v));
export const mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// ---- shapes: (x, y, z) -> distance, negative inside ----
export const sph = (r) => (x, y, z) => len(x, y, z) - r;
export const ell = (a, b, c) => (x, y, z) => { const k0 = len(x / a, y / b, z / c), k1 = len(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-9 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1; };
export const box = (a, b, c, r = 0.02) => (x, y, z) => { const qx = abs(x) - a + r, qy = abs(y) - b + r, qz = abs(z) - c + r; return len(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r; };
export const cyl = (rad, h, r = 0.02) => (x, y, z) => { const dx = len(x, z) - rad + r, dy = abs(y) - h + r; return min(max(dx, dy), 0) + len(max(dx, 0), max(dy, 0)) - r; };
export const cone = (r1, r2, h, r = 0.02) => (x, y, z) => { const q = len(x, z), t = cl((y + h) / (2 * h), 0, 1), R = mix(r1, r2, t), k = len(1, (r1 - r2) / (2 * h)), dx = (q - R + r) / k, dy = abs(y) - h + r; return min(max(dx, dy), 0) + len(max(dx, 0), max(dy, 0)) - r; };
export const tor = (R, r) => (x, y, z) => len(len(x, y) - R, z) - r; // faces z
export const cap = (a, b, r) => (x, y, z) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], h = cl((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return len(px - bx * h, py - by * h, pz - bz * h) - r; };
export const line = (pts, r) => uni(...pts.slice(1).map((p, i) => cap(pts[i], p, r)));
export const lathe = (f) => (x, y, z) => f(len(x, z), y); // f(radius, height)
// ---- putting together ----
export const uni = (...f) => (x, y, z) => { let d = 1e9; for (const g of f) d = min(d, g(x, y, z)); return d; };
export const sub = (a, ...f) => (x, y, z) => { let d = a(x, y, z); for (const g of f) d = max(d, -g(x, y, z)); return d; };
export const cut = (...f) => (x, y, z) => { let d = -1e9; for (const g of f) d = max(d, g(x, y, z)); return d; };
export const blend = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) { const e = f[i](x, y, z), h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * 0.25; } return d; };
export const carve = (k, a, b) => (x, y, z) => { const d = a(x, y, z), e = -b(x, y, z), h = max(k - abs(d - e), 0) / k; return max(d, e) + h * h * k * 0.25; };
export const at = (f, x0, y0, z0) => (x, y, z) => f(x - x0, y - y0, z - z0);
export const rx = (f, a) => { const c = Math.cos(a), s = Math.sin(a); return (x, y, z) => f(x, c * y + s * z, -s * y + c * z); };
export const ry = (f, a) => { const c = Math.cos(a), s = Math.sin(a); return (x, y, z) => f(c * x - s * z, y, s * x + c * z); };
export const rz = (f, a) => { const c = Math.cos(a), s = Math.sin(a); return (x, y, z) => f(c * x + s * y, -s * x + c * y, z); };
export const sc = (f, k) => (x, y, z) => f(x / k, y / k, z / k) * k;
export const mirX = (f) => (x, y, z) => f(abs(x), y, z), mirZ = (f) => (x, y, z) => f(x, y, abs(z));
export const grow = (f, r) => (x, y, z) => f(x, y, z) - r;
export const shell = (f, r) => (x, y, z) => abs(f(x, y, z)) - r;
/* flat outline (2D distance) pushed out along z with a pillow edge */
export const puff = (f2, h, soft) => (x, y, z) => { const d = f2(x, y), t = cl(-d / soft, 0, 1), H = h * Math.sqrt(1 - (1 - t) * (1 - t)); return d > 0 ? len(d, abs(z)) : (abs(z) - H) * 0.6; };
export const slab = (f2, h, r = 0.02) => (x, y, z) => { const dx = f2(x, y) + r, dy = abs(z) - h + r; return min(max(dx, dy), 0) + len(max(dx, 0), max(dy, 0)) - r; };
export const grad = (f, p, e = 0.004) => { const [x, y, z] = p, g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = len(...g) || 1; return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)]; };
// ---- mesh ----
function nets(f, lo, hi, c) { // surface nets: one point per cell the surface passes through, then pulled onto the surface
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / c) + 1), [nx, ny, nz] = n, val = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[id(i, j, k)] = f(lo[0] + i * c, lo[1] + j * c, lo[2] + k * c);
  const cell = new Int32Array(nx * ny * nz).fill(-1), pts = [], tri = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, s = [0, 0, 0], q = 0; const v = []; for (let a = 0; a < 8; a++) { const w = val[id(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))]; v.push(w); if (w < 0) m |= 1 << a; } if (!m || m === 255) continue;
    for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) { const o = a | (1 << b); if (o === a || (v[a] < 0) === (v[o] < 0)) continue; const t = v[a] / (v[a] - v[o]), e = [a & 1, (a >> 1) & 1, a >> 2]; e[b] += t; s[0] += e[0]; s[1] += e[1]; s[2] += e[2]; q++; }
    let p = [lo[0] + (i + s[0] / q) * c, lo[1] + (j + s[1] / q) * c, lo[2] + (k + s[2] / q) * c]; const p0 = p;
    for (let r = 0; r < 4; r++) { const d = f(...p), g = grad(f, p); const st = cl(d / max(g[3], 0.5), -c, c); p = [p[0] - g[0] * st, p[1] - g[1] * st, p[2] - g[2] * st]; } if (len(p[0] - p0[0], p[1] - p0[1], p[2] - p0[2]) > c * 1.2) p = p0;
    cell[id(i, j, k)] = pts.length; pts.push(p);
  }
  const quad = (a, b, d, e, flip) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; flip ? tri.push(a, d, b, a, e, d) : tri.push(a, b, d, a, d, e); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v = val[id(i, j, k)] < 0; if (v !== val[id(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], !v);
    if (v !== val[id(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], !v);
    if (v !== val[id(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], !v);
  }
  return { pts, tri };
}
/* fewer triangles where the surface is flat: edges collapse while the shape moves less than `err` and no edge gets longer than `long` */
function simplify({ pts, tri }, err, long) {
  const P = pts.map((p) => p.slice()), T = []; for (let i = 0; i < tri.length; i += 3) T.push({ v: [tri[i], tri[i + 1], tri[i + 2]], n: null, gone: false, dirty: false }); const Q = P.map(() => new Float64Array(10));
  const nor = (a, b, c) => { const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2], n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2], l = len(...n) || 1e-12; return [n[0] / l, n[1] / l, n[2] / l]; };
  for (const t of T) { const n = (t.n = nor(P[t.v[0]], P[t.v[1]], P[t.v[2]])), d = -(n[0] * P[t.v[0]][0] + n[1] * P[t.v[0]][1] + n[2] * P[t.v[0]][2]), m = [n[0] * n[0], n[0] * n[1], n[0] * n[2], n[0] * d, n[1] * n[1], n[1] * n[2], n[1] * d, n[2] * n[2], n[2] * d, d * d]; for (const v of t.v) for (let i = 0; i < 10; i++) Q[v][i] += m[i]; }
  const ev = (q, x, y, z) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9], sum = new Float64Array(10);
  const best = (a, b) => { for (let i = 0; i < 10; i++) sum[i] = Q[a][i] + Q[b][i]; const p = P[a], q = P[b], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; let e = ev(sum, ...m), o = m; for (const c of [p, q]) { const k = ev(sum, ...c); if (k < e - 1e-15) { e = k; o = c; } } return [e, o]; };
  let R; const refs = () => { R = P.map(() => []); T.forEach((t, i) => { if (!t.gone) for (const v of t.v) R[v].push(i); }); }, flips = (p, a, b) => { for (const i of R[a]) { const t = T[i]; if (t.gone || t.v.includes(b)) continue; const k = t.v.indexOf(a), q = P[t.v[(k + 1) % 3]], r = P[t.v[(k + 2) % 3]], n = nor(p, q, r); if (n[0] * t.n[0] + n[1] * t.n[1] + n[2] * t.n[2] < 0.6) return true; if (len(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > long || len(p[0] - r[0], p[1] - r[1], p[2] - r[2]) > long) return true; } return false; };
  for (let it = 0; it < 40; it++) { const thr = min(err * err, 1e-9 * Math.pow(it + 3, 5)); let done = 0; refs(); for (const t of T) t.dirty = false;
    for (const t of T) { if (t.gone || t.dirty) continue; for (let e = 0; e < 3; e++) { const a = t.v[e], b = t.v[(e + 1) % 3], [c, p] = best(a, b); if (c > thr || flips(p, a, b) || flips(p, b, a)) continue; let shared = 0; const ra = new Set(R[a].filter((i) => !T[i].gone).flatMap((i) => T[i].v)); for (const v of new Set(R[b].filter((i) => !T[i].gone).flatMap((i) => T[i].v))) if (ra.has(v)) shared++; if (shared > 4) continue;
      P[a] = p.slice(); for (let i = 0; i < 10; i++) Q[a][i] += Q[b][i]; for (const i of R[b]) { const u = T[i]; if (u.gone) continue; if (u.v.includes(a)) { u.gone = true; continue; } u.v[u.v.indexOf(b)] = a; u.n = nor(...u.v.map((v) => P[v])); u.dirty = true; R[a].push(i); } for (const i of R[a]) if (!T[i].gone) { T[i].n = nor(...T[i].v.map((v) => P[v])); T[i].dirty = true; } done++; break; } }
    if (!done && thr >= err * err) break; }
  return { pts: P, tri: T.filter((t) => !t.gone).flatMap((t) => t.v) };
}
const srgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
/* the corner points of the box a shape fits in, found with a coarse look */
function bounds(f, lo, hi, step, c) { const a = [9, 9, 9], b = [-9, -9, -9]; for (let x = lo[0]; x <= hi[0]; x += step) for (let y = lo[1]; y <= hi[1]; y += step) for (let z = lo[2]; z <= hi[2]; z += step) if (f(x, y, z) < step * 0.95) { const p = [x, y, z]; for (let i = 0; i < 3; i++) { a[i] = min(a[i], p[i]); b[i] = max(b[i], p[i]); } } return a[0] > b[0] ? null : [a.map((v) => v - step - c * 2), b.map((v) => v + step + c * 2)]; }
/* parts: [{ f, c: 0xRRGGBB | (p, n) => [r, g, b], m: [rough, metal, coat, pattern], cell }]. Returns packed vertices, 20 bytes each. */
export function build(parts, { cell = 0.036, size = 0.62, ao = 1, aoStep = 0.05, turn = null, err = 0.0022, long = 0.16, ground = false, lo = null, hi = null, scan = 0.08 } = {}) {
  const shape = uni(...parts.map((p) => p.f)), all = ground ? (x, y, z) => min(shape(x, y, z), y + 0.01) : shape, P = [], N = [], C = [], M = [], I = [];
  for (const part of parts) {
    const c = part.cell || cell, s = part.size || size, bb = part.lo ? [part.lo, part.hi] : bounds(part.f, lo || [-s, -s, -s], hi || [s, s, s], scan, c); if (!bb) throw new Error('empty part ' + parts.indexOf(part)); const g = simplify(nets(part.f, bb[0], bb[1], c), part.err || err, part.long || long), rest = uni(...parts.filter((q) => q !== part && !q.thin).map((q) => q.f));
    g.pts = g.pts.map((p) => { const d = part.f(...p), n = grad(part.f, p), st = cl(d / max(n[3], 0.5), -c * 0.5, c * 0.5); return [p[0] - n[0] * st, p[1] - n[1] * st, p[2] - n[2] * st]; }); const deep = g.pts.map((p) => parts.length > 1 && rest(...p) < -0.006), under = (...v) => [1 / 3, 0.5, 0, 0.25, 0.6, 0.15].every((u, i) => { const w = [1 / 3, 0.5, 0.5, 0.25, 0.2, 0.7][i], x = 1 - u - w; return rest(...[0, 1, 2].map((k) => g.pts[v[0]][k] * u + g.pts[v[1]][k] * w + g.pts[v[2]][k] * x)) < -0.006; }), keep = new Int32Array(g.pts.length).fill(-1), tri = [];
    for (let i = 0; i < g.tri.length; i += 3) { const a = g.tri[i], b = g.tri[i + 1], d = g.tri[i + 2]; if (!(deep[a] && deep[b] && deep[d] && under(a, b, d))) tri.push(a, b, d); }
    for (const v of tri) { if (keep[v] < 0) { keep[v] = P.length; const p = g.pts[v], n = grad(part.f, p, 0.006); let o = 0; for (let k = 1; k <= 5; k++) { const h = aoStep * k; o += (h - max(-0.02, all(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h))) / (k * 1.1); } o = cl(1 - (o / (aoStep * 5)) * 1.25 * ao, 0.16, 1);
      P.push(p); N.push(n.slice(0, 3)); const col = typeof part.c === 'function' ? part.c(p, n) : srgb(part.c); C.push([...col, o * 255]); M.push(part.m || [0.5, 0, 0, 0]); } I.push(keep[v]); }
  }
  if (turn) for (const A of [P, N]) for (let i = 0; i < A.length; i++) { const z = A === N ? turn([0, 0, 0]) : [0, 0, 0], v = turn(A[i]); A[i] = [v[0] - z[0], v[1] - z[1], v[2] - z[2]]; if (A === N) { const l = len(...A[i]) || 1; A[i] = A[i].map((x) => x / l); } }
  return { P, N, C, M, I };
}
export const tint = (a, b, t) => { const x = srgb(a), y = srgb(b); return x.map((v, i) => mix(v, y[i], cl(t, 0, 1))); };
export function pack(list, scale = 1.25) { // one block: [count, then per mesh vertex and index counts] + data
  const head = new Uint32Array(1 + list.length * 2); head[0] = list.length; const bufs = [Buffer.from(head.buffer)];
  list.forEach((m, k) => { head[1 + k * 2] = m.P.length; head[2 + k * 2] = m.I.length; if (m.P.length > 65535) throw new Error('mesh too big'); const pad = (b) => bufs.push(Buffer.from(b.buffer), Buffer.alloc((4 - (b.byteLength % 4)) % 4)), i16 = new Int16Array(m.P.length * 4), i8 = new Int8Array(m.P.length * 4), u8 = new Uint8Array(m.P.length * 4), q8 = new Uint8Array(m.P.length * 4);
    m.P.forEach((p, i) => { for (let a = 0; a < 3; a++) { i16[i * 4 + a] = Math.round(cl(p[a] / scale, -1, 1) * 32767); i8[i * 4 + a] = Math.round(m.N[i][a] * 127); } for (let a = 0; a < 4; a++) u8[i * 4 + a] = Math.round(cl(m.C[i][a], 0, 255)); for (let a = 0; a < 4; a++) q8[i * 4 + a] = Math.round(a === 3 ? m.M[i][3] : m.M[i][a] * 255); });
    pad(i16); pad(i8); pad(u8); pad(q8); pad(new Uint16Array(m.I)); });
  return Buffer.concat(bufs);
}
