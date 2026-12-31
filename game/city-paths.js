// Finds the way along the boulevard: a half-metre grid, the pavement preferred, the crossings used.
// colliders is a live list of [minX, maxX, minZ, maxZ]; the grid is surveyed the first time a route is asked for.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function makePaths(colliders) {
  const blocked = (x, z, r = 0.34) => {
    for (const c of colliders) if (x > c[0] - r && x < c[1] + r && z > c[2] - r && z < c[3] + r) return true;
    return false;
  };
  const CELL = 0.5;
  const X0 = -33.5;
  const Z0 = -177;
  const NX = 134;
  const NZ = 450;
  let cost = null;
  function survey() {
    cost = new Float32Array(NX * NZ);
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const x = X0 + (i + 0.5) * CELL;
        const z = Z0 + (j + 0.5) * CELL;
        const road = Math.abs(x) < 5.1 && z > -153;
        const zebra = [-32.5, -80, -126.5, -152].some((c) => Math.abs(c - z) < 1.6);
        cost[j * NX + i] = blocked(x, z, 0.44) ? 0 : (road && !zebra ? 1.9 : 1) + (blocked(x, z, 0.8) ? 0.5 : 0);
      }
  }
  const cellOf = (x, z) => [clamp(Math.floor((x - X0) / CELL), 0, NX - 1), clamp(Math.floor((z - Z0) / CELL), 0, NZ - 1)];
  const nearestFree = (x, z) => {
    const [a, b] = cellOf(x, z);
    let best = -1;
    let bd = 1e9;
    for (let j = Math.max(0, b - 5); j <= Math.min(NZ - 1, b + 5); j++)
      for (let i = Math.max(0, a - 5); i <= Math.min(NX - 1, a + 5); i++) {
        const d = (i - a) ** 2 + (j - b) ** 2;
        if (cost[j * NX + i] && d < bd) {
          bd = d;
          best = j * NX + i;
        }
      }
    return best;
  };
  function pathTo(from, p) {
    if (!cost) survey();
    const first = nearestFree(from.x, from.z);
    const to = nearestFree(p.x, p.z);
    if (first < 0 || to < 0) return [[p.x, p.z]];
    const dist = new Float64Array(NX * NZ).fill(1e9); // rounded distances would be "improved" for ever
    const done = new Uint8Array(NX * NZ);
    const prev = new Int32Array(NX * NZ).fill(-1);
    const tx = to % NX;
    const tz = Math.floor(to / NX);
    const heap = [[0, first]];
    const push = (n) => {
      heap.push(n);
      for (let k = heap.length - 1; k > 0; ) {
        const q = (k - 1) >> 1;
        if (heap[q][0] <= heap[k][0]) break;
        [heap[q], heap[k]] = [heap[k], heap[q]];
        k = q;
      }
    };
    const pop = () => {
      const top = heap[0];
      const end = heap.pop();
      if (heap.length) {
        heap[0] = end;
        for (let k = 0; ; ) {
          let s = k;
          for (const c of [2 * k + 1, 2 * k + 2]) if (c < heap.length && heap[c][0] < heap[s][0]) s = c;
          if (s === k) break;
          [heap[s], heap[k]] = [heap[k], heap[s]];
          k = s;
        }
      }
      return top;
    };
    dist[first] = 0;
    while (heap.length) {
      const n = pop()[1];
      if (n === to) break;
      if (done[n]) continue;
      done[n] = 1;
      const i = n % NX;
      const j = Math.floor(n / NX);
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          const x = i + a;
          const z = j + b;
          if ((!a && !b) || x < 0 || z < 0 || x >= NX || z >= NZ) continue;
          const m = z * NX + x;
          if (!cost[m] || !cost[j * NX + x] || !cost[z * NX + i]) continue;
          const d = dist[n] + cost[m] * (a && b ? 1.414 : 1);
          if (d < dist[m]) {
            dist[m] = d;
            prev[m] = n;
            push([d + Math.hypot(x - tx, z - tz), m]);
          }
        }
    }
    const cells = [];
    for (let n = to; n >= 0; n = prev[n]) cells.unshift([X0 + ((n % NX) + 0.5) * CELL, Z0 + (Math.floor(n / NX) + 0.5) * CELL]);
    // pull the string tight, as long as it stays as easy to walk
    const easy = (a, b) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l > 14) return false;
      for (let s = 0; s <= l; s += 0.2) {
        const [i, j] = cellOf(a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l);
        const c = cost[j * NX + i];
        if (!c || c > 1.6) return false;
      }
      return true;
    };
    const out = [];
    let at = cells[0];
    for (let k = 1; k < cells.length; k++)
      if (k === cells.length - 1 || !easy(at, cells[k + 1])) {
        out.push(cells[k]);
        at = cells[k];
      }
    out.push([p.x, p.z]);
    return out;
  }

  // something heavy has moved, so survey again before the next route
  return { blocked, pathTo, changed: () => (cost = null) };
}
