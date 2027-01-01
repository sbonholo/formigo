// A box with rounded edges (one step of rounding), the same shape as three.js's RoundedBoxGeometry.
import { BoxGeometry, Vector3 } from './three.js';
export class RoundedBoxGeometry extends BoxGeometry {
  constructor(w = 1, h = 1, d = 1, steps = 1, r = 0.1) {
    const n = steps * 2 + 1; super(1, 1, 1, n, n, n); this.type = 'RoundedBoxGeometry';
    r = Math.min(w / 2, h / 2, d / 2, r); const P = this.attributes.position, N = this.attributes.normal, v = new Vector3(), c = [w / 2 - r, h / 2 - r, d / 2 - r], half = 0.5 / n;
    for (let i = 0; i < P.count; i++) {
      const p = [P.getX(i), P.getY(i), P.getZ(i)]; v.set(...p.map((q) => q - Math.sign(q) * half)).normalize();
      P.setXYZ(i, c[0] * Math.sign(p[0]) + v.x * r, c[1] * Math.sign(p[1]) + v.y * r, c[2] * Math.sign(p[2]) + v.z * r); N.setXYZ(i, v.x, v.y, v.z);
    }
  }
}
