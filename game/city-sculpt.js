// Clay: a body is described by distances to simple shapes that melt into each other, and a skin is drawn round it.
import * as THREE from "three";

export const mix = (a, b, t) => a + (b - a) * t;
export const ramp = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// two shapes, joined with a soft seam of width k
export const melt = (a, b, k) => {
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const carve = (a, b, k) => -melt(-a, b, k);
const long = (a, b, c) => Math.sqrt(a * a + b * b + c * c); // many times faster than Math.hypot
export const ball = (x, y, z, cx, cy, cz, r) => long(x - cx, y - cy, z - cz) - r;
export const egg = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  const a = (x - cx) / rx;
  const b = (y - cy) / ry;
  const c = (z - cz) / rz;
  const k = long(a, b, c);
  const g = long(a / rx, b / ry, c / rz);
  return g < 1e-6 ? -Math.min(rx, ry, rz) : (k * (k - 1)) / g;
};
// a limb that is r0 thick at a and r1 thick at b
export const limb = (x, y, z, a, b, r0, r1) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)));
  return long(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - mix(r0, r1, t);
};

// The skin: one point in every cell the surface passes through, joined to its neighbours.
export function skin(f, [x0, y0, z0], [x1, y1, z1], cell, paint) {
  const nx = Math.ceil((x1 - x0) / cell) + 1;
  const ny = Math.ceil((y1 - y0) / cell) + 1;
  const nz = Math.ceil((z1 - z0) / cell) + 1;
  const d = new Float32Array(nx * ny * nz);
  const at = (i, j, k) => (k * ny + j) * nx + i;
  // a coarse look first: far from the surface there is nothing to measure closely
  const S = 4;
  for (let k = 0; k < nz; k += S)
    for (let j = 0; j < ny; j += S)
      for (let i = 0; i < nx; i += S) {
        const v = f(x0 + (i + S / 2) * cell, y0 + (j + S / 2) * cell, z0 + (k + S / 2) * cell);
        const far = Math.abs(v) > cell * S * 1.2;
        for (let c = k; c < Math.min(nz, k + S); c++)
          for (let b = j; b < Math.min(ny, j + S); b++)
            for (let a = i; a < Math.min(nx, i + S); a++) d[at(a, b, c)] = far ? v : f(x0 + a * cell, y0 + b * cell, z0 + c * cell);
      }
  const id = new Int32Array(nx * ny * nz).fill(-1);
  const p = [];
  const corner = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => [n & 1, (n >> 1) & 1, n >> 2]);
  const edges = [];
  for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) edges.push([a, a | b]);
  const v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let inside = 0;
        for (let n = 0; n < 8; n++) if ((v[n] = d[at(i + corner[n][0], j + corner[n][1], k + corner[n][2])]) < 0) inside++;
        if (!inside || inside === 8) continue;
        let x = 0;
        let y = 0;
        let z = 0;
        let n = 0;
        for (const [a, b] of edges) {
          if (v[a] < 0 === v[b] < 0) continue;
          const t = v[a] / (v[a] - v[b]);
          x += mix(corner[a][0], corner[b][0], t);
          y += mix(corner[a][1], corner[b][1], t);
          z += mix(corner[a][2], corner[b][2], t);
          n++;
        }
        id[at(i, j, k)] = p.length / 3;
        p.push(x0 + (i + x / n) * cell, y0 + (j + y / n) * cell, z0 + (k + z / n) * cell);
      }
  const ix = [];
  const quad = (a, b, c, e, turn) => (turn ? ix.push(a, b, c, c, b, e) : ix.push(a, c, b, b, c, e));
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = d[at(i, j, k)] < 0;
        if (o !== d[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j - 1, k)], id[at(i, j, k)], o);
        if (o !== d[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k - 1)], id[at(i, j, k)], o);
        if (o !== d[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i - 1, j, k)], id[at(i, j, k)], o);
      }
  const n = new Float32Array(p.length);
  const c = new Float32Array(p.length);
  const e = cell * 0.5;
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, z] = [p[i], p[i + 1], p[i + 2]];
    const gx = f(x + e, y, z) - f(x - e, y, z);
    const gy = f(x, y + e, z) - f(x, y - e, z);
    const gz = f(x, y, z + e) - f(x, y, z - e);
    const l = long(gx, gy, gz) || 1;
    n.set([gx / l, gy / l, gz / l], i);
    c.set(paint(x, y, z), i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(n, 3));
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  g.setIndex(ix);
  return g;
}

/* ---- joints ---- */
const X = new THREE.Vector3();
const Y = new THREE.Vector3();
const Z = new THREE.Vector3();
const B = new THREE.Matrix4();
// a bone lies from one point to the next, its front turned towards `front`
export function lay(bone, from, to, front) {
  bone.position.copy(from);
  Y.subVectors(from, to).normalize();
  Z.copy(front).addScaledVector(Y, -front.dot(Y)).normalize();
  X.crossVectors(Y, Z);
  bone.quaternion.setFromRotationMatrix(B.makeBasis(X, Y, Z));
}
// where the elbow or the knee goes, when the hand or the foot must be at `to`; `to` is pulled in if it is out of reach
export function bend(from, to, a, b, pole, out) {
  Y.subVectors(to, from);
  const d = Math.max(Math.abs(a - b) + 1e-3, Math.min((a + b) * 0.9995, Y.length()));
  Y.normalize();
  to.copy(from).addScaledVector(Y, d);
  const c = (a * a + d * d - b * b) / (2 * a * d);
  Z.copy(pole).addScaledVector(Y, -pole.dot(Y)).normalize();
  return out.copy(from).addScaledVector(Y, a * c).addScaledVector(Z, a * Math.sqrt(Math.max(0, 1 - c * c)));
}
