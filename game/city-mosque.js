// The Hassan II Mosque on the water, built in metres from its real measurements: a hall of 200 by 100,
// a minaret of 210 that stands with one corner to the front, a roof that opens, a green light at the top.
// Outlines of the forecourt and the school: © OpenStreetMap contributors.
import * as THREE from "three";
import { paint, rand } from "./city-kit.js";

const SCALE = 0.4; // of its real size, so that it fits across the bay
const TURN = 1.22;
export const MINARET = new THREE.Vector3(-19, 0.7, -326); // the foot of the minaret, in the city
const FOOT = [0.3, 66.5]; // the same place on the plan
const FORECOURT = [[-60, 55], [-52, 55], [-53, 80], [-51, 80], [-51, 87], [-47, 90], [-48, 91], [-9, 115], [-8, 114], [-3, 117], [3, 114], [4, 115], [45, 94], [44, 93], [50, 90], [49, 83], [50, 83], [51, 61], [60, 62], [59, 83], [59, 87], [61, 87], [61, 92], [60, 99], [56, 102], [49, 105], [49, 103], [8, 125], [8, 126], [3, 129], [-4, 133], [-11, 129], [-15, 126], [-14, 125], [-54, 102], [-55, 104], [-62, 101], [-65, 99], [-65, 85], [-64, 80], [-62, 80]];
const PORCHES = [
  [[8, 125], [4, 115], [3, 114], [-3, 117], [-8, 114], [-9, 115], [-14, 125], [-15, 126], [-11, 129], [-4, 133], [3, 129], [8, 126]],
  [[-54, 102], [-48, 91], [-47, 90], [-51, 87], [-51, 80], [-53, 80], [-62, 80], [-64, 80], [-65, 85], [-65, 99], [-62, 101], [-55, 104]],
  [[50, 83], [59, 83], [59, 87], [61, 87], [61, 92], [60, 99], [56, 102], [49, 105], [49, 103], [47, 99], [45, 94], [44, 93], [50, 90]],
];
const SCHOOL = [[105, 55], [111, -30], [134, -29], [142, -27], [150, -22], [157, -17], [163, -9], [166, -1], [169, 7], [172, 7], [171, 26], [167, 26], [164, 34], [161, 39], [155, 45], [149, 50], [142, 54], [135, 56], [127, 57]];

/* ---- the painted faces ---- */
const STONE = "#e9dcc3";
const SHADE = "#c9b796";
const GREEN = "#2f7f63";
const PALE = "#cfe6d2";
const DARK = "#0c100d";
function horseshoe(g, x, foot, r, h) {
  // a round arch that closes in a little under its middle
  const y = foot - h;
  g.beginPath();
  g.moveTo(x - r * 0.86, foot);
  g.lineTo(x - r * 0.86, y + r * 0.5);
  g.arc(x, y, r, Math.PI - 0.53, 0.53);
  g.lineTo(x + r * 0.86, foot);
  g.closePath();
}
// the woven lozenges of Moroccan minarets: pale stone over green tile
function sebka(g, x, y, w, h, cell, ground = "#3c7562") {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = ground;
  g.fillRect(x, y, w, h);
  const net = (dx, dy, colour, line) => {
    g.strokeStyle = colour;
    g.lineWidth = line;
    const tall = cell * 1.12;
    for (let j = -1; j * tall < h + tall; j++)
      for (let i = -1; i * cell < w + cell; i++) {
        const cx = x + dx + (i + (j % 2 ? 0.5 : 0)) * cell;
        const cy = y + dy + j * tall;
        g.beginPath();
        g.moveTo(cx - cell / 2, cy + tall);
        g.bezierCurveTo(cx - cell * 0.62, cy + tall * 0.56, cx - cell * 0.24, cy + tall * 0.46, cx, cy);
        g.bezierCurveTo(cx + cell * 0.24, cy + tall * 0.46, cx + cell * 0.62, cy + tall * 0.56, cx + cell / 2, cy + tall);
        g.stroke();
      }
  };
  net(1.5, 2, "rgba(20,40,32,.7)", cell * 0.24);
  net(0, 0, "#e6d8ba", cell * 0.2);
  g.restore();
  g.strokeStyle = SHADE;
  g.lineWidth = 3;
  g.strokeRect(x, y, w, h);
}
// rays that cross into stars, the pattern of the crown
function rosettes(g, x, y, w, h, n, ground = "#1f8a86") {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = ground;
  g.fillRect(x, y, w, h);
  const step = w / n;
  for (let i = 0; i <= n * 2; i++)
    for (const row of i % 2 ? [0.5] : [0, 1]) {
      const cx = x + (i * step) / 2;
      const cy = y + h * row;
      const r = Math.min(step, h) * 0.62;
      g.lineWidth = Math.max(1.2, r * 0.026);
      g.strokeStyle = PALE;
      for (const k of [3, 5, 7]) {
        g.beginPath();
        for (let q = 0; q <= 16; q++) {
          const a = (q * k * Math.PI) / 8;
          g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        g.stroke();
      }
      g.fillStyle = i % 2 ? "#e8ddb8" : "#2f6fa0";
      g.beginPath();
      for (let q = 0; q < 16; q++) g.lineTo(cx + Math.cos((q * Math.PI) / 8) * r * (q % 2 ? 0.16 : 0.27), cy + Math.sin((q * Math.PI) / 8) * r * (q % 2 ? 0.16 : 0.27));
      g.fill();
    }
  g.restore();
}
const courses = (g, x, y, w, h, tall, seed) => {
  const r = rand(seed);
  for (let j = 0; j * tall < h; j++) {
    for (let i = -1; i < w / (tall * 2.4) + 1; i++) {
      g.fillStyle = `rgba(${r() > 0.5 ? "120,96,60" : "255,250,235"},${0.03 + r() * 0.08})`;
      const px = Math.max(x, x + (i + (j % 2) / 2) * tall * 2.4);
      g.fillRect(px, y + j * tall, Math.min(x + w, x + (i + 1 + (j % 2) / 2) * tall * 2.4) - px - 1, tall - 1);
    }
    g.fillStyle = "rgba(90,70,40,.16)";
    g.fillRect(x, y + (j + 1) * tall - 1, w, 1);
  }
};
const CELLS = { shaft: [0, 0, 448, 2048], lantern: [464, 0, 320, 380], bay: [464, 400, 480, 648], upper: [464, 1064, 480, 346], floor: [960, 0, 1088, 700] };
function faces() {
  return paint(2048, 2048, (g) => {
    const at = (name, draw) => {
      const [x, y, w, h] = CELLS[name];
      g.save();
      g.translate(x, y);
      g.beginPath();
      g.rect(0, 0, w, h);
      g.clip();
      g.fillStyle = STONE;
      g.fillRect(0, 0, w, h);
      draw(w, h);
      g.restore();
    };
    const open = (x, foot, r, h, rim = 5) => {
      horseshoe(g, x, foot, r + rim, h);
      g.fillStyle = "#f3e9d2";
      g.fill();
      horseshoe(g, x, foot, r, h);
      g.fillStyle = DARK;
      g.fill();
    };
    at("shaft", (w, h) => {
      courses(g, 0, 0, w, h, 12, 3);
      rosettes(g, 0, 8, w, h * 0.125, 2);
      g.fillStyle = "#f3e9d2";
      g.fillRect(0, 0, w, 10);
      g.fillRect(0, h * 0.125 + 6, w, 12);
      // a row of small blind arches under the crown
      for (let i = 0; i < 15; i++) {
        horseshoe(g, (i + 0.5) * (w / 15), h * 0.163, 10, 26);
        g.fillStyle = i % 2 ? "#8a7a5c" : "#3c4a3e";
        g.fill();
      }
      g.fillStyle = SHADE;
      g.fillRect(0, h * 0.166, w, 5);
      // the pointed panel, green in its corners
      const L = w * 0.13;
      const R = w * 0.87;
      const top = h * 0.176;
      g.fillStyle = GREEN;
      g.fillRect(L, top, R - L, h * 0.075);
      const peak = (k, y, colour, line) => {
        g.beginPath();
        const half = ((R - L) / 2) * k;
        const foot = h * 0.275;
        g.moveTo(w / 2 - half, foot);
        for (let i = 0; i <= 10; i++) {
          const t = i / 10;
          const px = w / 2 - half + half * t;
          const py = foot + (y - foot) * Math.pow(t, 0.72);
          g.quadraticCurveTo(px - 2, py + 9, px, py);
        }
        for (let i = 9; i >= 0; i--) {
          const t = i / 10;
          g.quadraticCurveTo(w / 2 + half - half * t - 6, foot + (y - foot) * Math.pow(t, 0.72) + 2, w / 2 + half - half * t, foot + (y - foot) * Math.pow(t, 0.72));
        }
        g.closePath();
        g.fillStyle = colour;
        g.fill();
        if (line) {
          g.strokeStyle = line;
          g.lineWidth = 4;
          g.stroke();
        }
      };
      peak(1, h * 0.183, "#efe4cb", SHADE);
      peak(0.62, h * 0.212, GREEN, "#f3e9d2");
      peak(0.42, h * 0.236, "#efe4cb", SHADE);
      sebka(g, w * 0.4, h * 0.25, w * 0.2, h * 0.026, 13);
      // three columns of lattice
      sebka(g, w * 0.29, h * 0.35, w * 0.42, h * 0.435, 25);
      for (const x of [L, w * 0.76]) {
        sebka(g, x, h * 0.32, w * 0.11, h * 0.51, 17);
        open(x + w * 0.055, h * 0.312, 13, 26);
      }
      // the five windows
      g.fillStyle = "#f3e9d2";
      g.fillRect(w * 0.29, h * 0.282, w * 0.42, h * 0.066);
      for (let i = 0; i < 5; i++) open(w * (0.336 + i * 0.082), h * 0.342, 11, 88, 4);
      // the balcony
      g.fillStyle = "#efe4cb";
      g.fillRect(w * 0.36, h * 0.415, w * 0.28, h * 0.062);
      open(w / 2, h * 0.468, 19, 52, 9);
      // the three arches at the foot, and plain stone under them
      g.fillStyle = "#efe4cb";
      g.fillRect(L, h * 0.8, R - L, h * 0.065);
      sebka(g, w * 0.34, h * 0.803, w * 0.32, h * 0.017, 14);
      open(w / 2, h * 0.862, 24, 58, 8);
      for (const x of [L + w * 0.055, R - w * 0.055]) open(x, h * 0.862, 15, 38, 6);
      rosettes(g, L, h * 0.952, R - L, h * 0.02, 12, "#3c7562");
      // the edges turn away from the light
      for (const [x, d] of [[0, 1], [w, -1]]) {
        const f = g.createLinearGradient(x, 0, x + d * 34, 0);
        f.addColorStop(0, "rgba(90,66,34,.34)");
        f.addColorStop(1, "rgba(90,66,34,0)");
        g.fillStyle = f;
        g.fillRect(Math.min(x, x + d * 34), 0, 34, h);
      }
    });
    at("lantern", (w, h) => {
      courses(g, 0, 0, w, h, 12, 5);
      rosettes(g, 0, 14, w, 42, 6);
      sebka(g, w * 0.26, 74, w * 0.48, h * 0.55, 24);
      for (const x of [0.38, 0.62]) open(w * x, h - 14, 20, 52, 6);
    });
    at("bay", (w, h) => {
      courses(g, 0, 0, w, h, 15, 7);
      g.fillStyle = "#f3e9d2";
      g.fillRect(0, 0, w, 16);
      for (let i = 0; i < 16; i++) {
        horseshoe(g, (i + 0.5) * (w / 16), 46, 8, 14);
        g.fillStyle = "#a8946c";
        g.fill();
      }
      // the great blind arch and its fretwork
      horseshoe(g, w / 2, h, 178, 372);
      g.fillStyle = "#d8c6a2";
      g.fill();
      g.save();
      g.clip();
      g.strokeStyle = "rgba(120,94,52,.55)";
      g.lineWidth = 3;
      for (let r = 20; r < 180; r += 13)
        for (let a = 0; a < 26; a++) {
          g.beginPath();
          g.arc(w / 2 + Math.cos((a * Math.PI) / 13) * r, h - 372 + Math.sin((a * Math.PI) / 13) * r, 11, 0, 7);
          g.stroke();
        }
      g.restore();
      // tall doors, carved, with a dark way in
      for (const [x, r, tall] of [[0.5, 62, 330], [0.24, 26, 236], [0.76, 26, 236]]) {
        horseshoe(g, w * x, h - 34, r + 9, tall - 20);
        g.fillStyle = "#f3e9d2";
        g.fill();
        horseshoe(g, w * x, h - 34, r, tall - 20);
        g.save();
        g.clip();
        g.fillStyle = "#7c6338";
        g.fillRect(0, 0, w, h);
        rosettes(g, w * x - r, h - tall - r, r * 2, tall + r, 1, "#7c6338");
        g.fillStyle = "rgba(124,99,56,.35)";
        g.fillRect(0, 0, w, h);
        g.restore();
      }
      open(w / 2, h - 34, 40, 96, 7);
      sebka(g, 8, h * 0.2, 34, h * 0.68, 17);
      sebka(g, w - 42, h * 0.2, 34, h * 0.68, 17);
      g.fillStyle = "#1c5f52";
      g.fillRect(0, h - 34, w, 34);
      rosettes(g, 0, h - 32, w, 28, 12, "#1c5f52");
    });
    at("upper", (w, h) => {
      courses(g, 0, 0, w, h, 15, 9);
      g.fillStyle = "#f3e9d2";
      g.fillRect(0, 0, w, 12);
      horseshoe(g, w / 2, h - 26, 124, 158);
      g.fillStyle = "#f3e9d2";
      g.fill();
      g.save();
      horseshoe(g, w / 2, h - 26, 112, 158);
      g.clip();
      g.fillStyle = "#5d8a72";
      g.fillRect(0, 0, w, h);
      rosettes(g, w / 2 - 116, h - 300, 232, 278, 2, "#4d8068");
      g.restore();
      open(w / 2, h - 34, 30, 92, 12);
      for (const x of [0.09, 0.91]) {
        horseshoe(g, w * x, h - 60, 15, 150);
        g.fillStyle = "#b8a37a";
        g.fill();
      }
    });
    // the marble under the open roof: a long carpet, stars either side
    at("floor", (w, h) => {
      g.fillStyle = "#c9a878";
      g.fillRect(0, 0, w, h);
      rosettes(g, 0, 0, w, h, 6, "#a3703c");
      g.fillStyle = "#8d2f26";
      g.fillRect(0, h * 0.34, w, h * 0.32);
      g.strokeStyle = "#e8c98c";
      g.lineWidth = 7;
      g.strokeRect(12, h * 0.36, w - 24, h * 0.28);
      for (let i = 0; i < 9; i++) {
        horseshoe(g, (i + 0.5) * (w / 9), h * 0.61, 30, 60);
        g.stroke();
      }
    });
  }, { repeat: false });
}

/* ---- a heap of walls, all in one drawing ---- */
const K = { face: 0, stone: 1, roof: 2, paving: 3, glow: 4, gold: 5, dark: 6, rock: 7, dome: 8, cloth: 9, arcade: 10, ring: 11, town: 12, cedar: 13 };
class Heap {
  p = [];
  n = [];
  u = [];
  k = [];
  m = new THREE.Matrix4();
  #a = new THREE.Vector3();
  #b = new THREE.Vector3();
  // four corners, the way round you see them, first corner at uv[0], uv[1]
  quad(a, b, c, d, kind, uv = [0, 0, 1, 1], x = 0, y = 0, z = 0) {
    const q = [a, b, c, d].map((v) => new THREE.Vector3(...v).applyMatrix4(this.m));
    const n = this.#a.subVectors(q[1], q[0]).cross(this.#b.subVectors(q[3], q[0]));
    if (n.lengthSq() < 1e-9) n.subVectors(q[2], q[0]).cross(this.#b.subVectors(q[3], q[0]));
    n.normalize();
    const t = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.p.push(q[i].x, q[i].y, q[i].z);
      this.n.push(n.x, n.y, n.z);
      this.u.push(...t[i]);
      this.k.push(kind, x, y, z);
    }
  }
  geo(g, m, kind, x = 0, y = 0, z = 0) {
    const s = g.index ? g.toNonIndexed() : g;
    const full = new THREE.Matrix4().multiplyMatrices(this.m, m);
    const flat = new THREE.Matrix3().getNormalMatrix(full);
    for (let i = 0; i < s.attributes.position.count; i++) {
      this.#a.fromBufferAttribute(s.attributes.position, i).applyMatrix4(full);
      this.p.push(this.#a.x, this.#a.y, this.#a.z);
      this.#a.fromBufferAttribute(s.attributes.normal, i).applyMatrix3(flat).normalize();
      this.n.push(this.#a.x, this.#a.y, this.#a.z);
      this.u.push(s.attributes.uv.getX(i), s.attributes.uv.getY(i));
      this.k.push(kind, x, y, z);
    }
  }
  // sides: what the four walls are; a function may paint each one
  box(x, y, z, w, h, d, kind = K.stone, { top = kind, v = [0, 0, 0] } = {}) {
    const [a, b, c, e] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
    const t = y + h;
    this.quad([a, y, e], [b, y, e], [b, t, e], [a, t, e], kind, [a, y, b, t], ...v);
    this.quad([b, y, c], [a, y, c], [a, t, c], [b, t, c], kind, [a, y, b, t], ...v);
    this.quad([b, y, e], [b, y, c], [b, t, c], [b, t, e], kind, [c, y, e, t], ...v);
    this.quad([a, y, c], [a, y, e], [a, t, e], [a, t, c], kind, [c, y, e, t], ...v);
    if (top !== null) this.quad([a, t, e], [b, t, e], [b, t, c], [a, t, c], top, [a, c, b, e], ...v);
  }
  // one wall of painted faces, side by side
  row(a, b, y, h, name, count) {
    const [x, t, w, tall] = CELLS[name];
    const uv = [(x + 1) / 2048, 1 - (t + tall - 1) / 2048, (x + w - 1) / 2048, 1 - (t + 1) / 2048];
    for (let i = 0; i < count; i++) {
      const at = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      const [p, q] = [at(i / count), at((i + 1) / count)];
      this.quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + h, q[1]], [p[0], y + h, p[1]], K.face, uv);
    }
  }
  // a building from its outline: arches all round, flat on top
  outline(points, h, wide, y = 0) {
    const ring = points.map(([x, z]) => new THREE.Vector2(x, z));
    if (THREE.ShapeUtils.area(ring) > 0) ring.reverse();
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length];
      const long = p.distanceTo(q);
      const n = Math.max(1, Math.round(long / wide));
      const kind = long < 3 ? K.stone : K.arcade;
      this.quad([p.x, y, p.y], [q.x, y, q.y], [q.x, y + h, q.y], [p.x, y + h, p.y], kind, kind === K.stone ? [0, 0, long, h] : [0, 0, n, h], h / 64, long / n / 64);
      if (long > 3) {
        // a ledge along the top
        const nx = (q.y - p.y) / -long;
        const nz = (q.x - p.x) / long;
        const o = 0.7;
        const at = (v, k) => [v.x + nx * o * k, v.y + nz * o * k];
        const [a, b] = [at(p, 1), at(q, 1)];
        this.quad([a[0], y + h - 1, a[1]], [b[0], y + h - 1, b[1]], [b[0], y + h + 0.8, b[1]], [a[0], y + h + 0.8, a[1]], K.stone, [0, 0, long, 1.8]);
        this.quad([a[0], y + h + 0.8, a[1]], [b[0], y + h + 0.8, b[1]], [q.x, y + h + 0.8, q.y], [p.x, y + h + 0.8, p.y], K.stone, [0, 0, long, 1]);
      }
    });
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(ring, [])) {
      const [p, q, r] = [ring[a], ring[b], ring[c]].map((v) => [v.x, y + h, v.y]);
      const up = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]) > 0;
      up ? this.quad(p, q, r, r, K.stone, [0, 0, 6, 6]) : this.quad(p, r, q, q, K.stone, [0, 0, 6, 6]);
    }
  }
  // four slopes that lean in; open: leave the top open
  hip(x, y, z, w, d, w2, d2, h, { open = false, ends = true } = {}) {
    const c = (a, b, t) => [x + a / 2, t, z + b / 2];
    const t = y + h;
    const s = Math.hypot(h, (d - d2) / 2);
    const e = Math.hypot(h, (w - w2) / 2);
    this.quad(c(-w, d, y), c(w, d, y), c(w2, d2, t), c(-w2, d2, t), K.roof, [0, 0, w, s]);
    this.quad(c(w, -d, y), c(-w, -d, y), c(-w2, -d2, t), c(w2, -d2, t), K.roof, [0, 0, w, s]);
    if (ends) {
      this.quad(c(w, d, y), c(w, -d, y), c(w2, -d2, t), c(w2, d2, t), K.roof, [0, 0, d, e]);
      this.quad(c(-w, -d, y), c(-w, d, y), c(-w2, d2, t), c(-w2, -d2, t), K.roof, [0, 0, d, e]);
    }
    if (!open) this.quad(c(-w2, d2, t), c(w2, d2, t), c(w2, -d2, t), c(-w2, -d2, t), K.roof, [0, 0, w2, d2]);
  }
  // the rim of a horseshoe arch, standing out from a wall that faces +z
  arch(x, y, z, r0, r1, deep, parts = 14) {
    const from = -0.5;
    const span = Math.PI + 1;
    const p = (r, i, dz) => [x + Math.cos(from + (span * i) / parts) * r, y + Math.sin(from + (span * i) / parts) * r, z + dz];
    for (let i = 0; i < parts; i++) {
      this.quad(p(r0, i, deep), p(r1, i, deep), p(r1, i + 1, deep), p(r0, i + 1, deep), K.ring, [i, 0, i, 1]);
      this.quad(p(r1, i, deep), p(r1, i, 0), p(r1, i + 1, 0), p(r1, i + 1, deep), K.stone, [0, 0, 1, 1]);
      this.quad(p(r0, i, 0), p(r0, i, deep), p(r0, i + 1, deep), p(r0, i + 1, 0), K.stone, [0, 0, 1, 1], 0.5);
    }
  }
  // the stepped teeth along the top of a wall
  teeth(x0, z0, x1, z1, y, n, w, h) {
    for (let i = 0; i < n; i++) {
      const k = n === 1 ? 0.5 : i / (n - 1);
      for (let s = 0; s < 3; s++) this.box(x0 + (x1 - x0) * k, y + (h / 3) * s, z0 + (z1 - z0) * k, w * (1 - s * 0.32), h / 3, w * (1 - s * 0.32));
    }
  }
  mesh(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute("kind", new THREE.Float32BufferAttribute(this.k, 4));
    return new THREE.Mesh(g, material);
  }
}

const place = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), typeof s === "number" ? new THREE.Vector3(s, s, s) : s);

function look(u) {
  // far things would vanish in the fog of the street, so this one carries its own haze
  return new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `attribute vec4 kind; varying vec2 vUv; varying vec3 n, w; flat varying vec4 k;
      void main(){ vUv = uv; k = kind; n = normalize(mat3(modelMatrix) * normal); vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `uniform sampler2D map; uniform float hour, flash; uniform vec3 sun, foot; varying vec2 vUv; varying vec3 n, w; flat varying vec4 k;
      float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      // a pattern is let go before it gets finer than the screen
      float keep(vec2 p, float s){ return 1. - smoothstep(.35, 1., max(length(dFdx(p)), length(dFdy(p))) * s); }
      float gap(float x, float t){ return smoothstep(t, t * .3, abs(fract(x) - .5) * -1. + .5); }
      const vec3 STONE = vec3(.80,.70,.53);
      void main(){
        int id = int(k.x + .5); vec3 t = STONE, glow = vec3(0.); vec2 u = vUv; float lamp = 1. - hour, wash = 1., inside = id == 10 ? k.w : id == 0 || id == 13 ? k.y : 0.;
        if (id == 0) { t = texture2D(map, u).rgb; float l = dot(t, vec3(.3,.6,.1)); glow = vec3(1.25,.66,.24) * smoothstep(.035, .012, l) * (lamp * .85 + .05); }
        else if (id == 1) { float f = keep(u, .7); t *= 1. - f * .16 * max(gap(u.y * .8, .07), gap(u.x * .34 + floor(u.y * .8) * .5, .03)); t *= .93 + .1 * noise(u * .5); t *= 1. - k.y * .5; }
        else if (id == 2) { float f = keep(u, 1.1); t = vec3(.055,.27,.155) * (.86 + .28 * noise(u * .35)); t *= 1. + f * (.42 * sin(u.x * 5.2) - .28 * gap(u.y * .55, .12)); wash = .55; }
        else if (id == 3) { vec2 q = u / 12.; vec2 c = fract(q) - .5; float f = keep(u, .3); float star = max(abs(c.x) + abs(c.y), max(abs(c.x), abs(c.y)) * 1.414); t = mix(vec3(.62,.53,.42), vec3(.45,.39,.33), step(.5, fract((q.x + q.y) * 2.)) * f); t = mix(t, vec3(.20,.33,.36), f * smoothstep(.02, .0, abs(star - .38))); t = mix(t, vec3(.74,.65,.50), f * step(star, .2)); t *= .86 + .22 * noise(u * .2); wash = .8; }
        else if (id == 4) { t = vec3(.9,.8,.6); glow = vec3(2.4,1.5,.65) * (lamp * .95 + .05); }
        else if (id == 5) t = vec3(.95,.63,.20);
        else if (id == 6) { t = vec3(.03); glow = vec3(.5,.26,.08) * lamp; }
        else if (id == 7) { t = vec3(.13,.115,.10) * (.6 + .8 * noise(w.xz * .8 + w.y)); wash = .5; }
        else if (id == 8) { t = vec3(.90,.83,.66) * (.86 + .14 * abs(sin(u.x * 50.))); }
        else if (id == 9) { t = k.yzw; wash = .8; }
        else if (id == 10) {
          // an arcade: open arches, a frieze over them
          float H = k.y * 64., W = k.z * 64., x = (fract(u.x) - .5) * W, r = min(W * .33, H * .3), s = H * .56; float d = length(vec2(x, u.y - s)) - r; float leg = max(abs(x) - r * .84, u.y - s + r * .3);
          float o = min(d, leg), aa = fwidth(u.y) + .02; t *= 1. - .14 * smoothstep(.9, .5, abs(o - .7)); 
          float f = keep(u * vec2(W, 1.), .8); t = mix(t, vec3(.16,.40,.31), f * step(H * .87, u.y) * step(u.y, H * .95) * step(.5, fract(u.x * 9. + floor(u.y * 1.4) * .5)));
          t = mix(t, vec3(.13,.36,.29), step(u.y, 1.5) * .8); float in_ = 1. - smoothstep(-aa, aa, o); t = mix(t, vec3(.10,.08,.055), in_); glow = vec3(1.15,.62,.24) * in_ * lamp * (.35 + .65 * smoothstep(0., s, u.y)); }
        else if (id == 11) t *= mix(.78, 1.08, step(.5, fract(u.x * .5 + .1)));
        else if (id == 12) { t = vec3(.62,.56,.48); vec2 q = u / vec2(3.4, 3.2); vec2 c = fract(q); float win = step(.3, c.x) * step(c.x, .7) * step(.3, c.y) * step(c.y, .75), h = hash(floor(q) + k.y * 91.), f = keep(u, .5); t = mix(t, vec3(.12), win * f); glow = mix(vec3(1.,.6,.26), vec3(.7,.8,.8), step(.9, h)) * mix(.10, win * step(.58, h), f) * lamp * .9; wash = .16; }
        else if (id == 13) { t = vec3(.22,.11,.05) * (1. - .5 * keep(u, .8) * step(.5, fract(u.x * .6))); wash = .7; }
        glow += t * vec3(1.9,1.2,.62) * inside * (lamp * .85 + .15);
        float y = w.y - foot.y, up = clamp(y / 84., 0., 1.), wall = length(n.xz);
        float side = .70 + .30 * dot(n, normalize(vec3(.55, .1, .82)));
        // at night the floodlights: gold from the ground, paler as they climb, green under the crown
        vec3 night = mix(vec3(1.10,.80,.42), vec3(.98,.86,.62), smoothstep(.0, .5, up)) * (.42 + .58 * exp(-max(y - 2., 0.) * .012)) * side * mix(.32, 1., wall) * wash;
        night = mix(night, night * vec3(.62,1.12,.86) * 1.15, smoothstep(.66, .74, up) * step(up, .815));
        night = night * .74 + vec3(.018,.034,.046);
        // in the morning the sun stands low behind it
        float s = max(dot(n, normalize(vec3(sun.x - .35, .22, sun.z))), 0.);
        vec3 day = vec3(.50,.36,.31) * (.62 + .38 * n.y + .22 * side) + vec3(1.65,.86,.42) * s;
        vec3 c = t * mix(night, day, hour) + glow;
        if (id == 5) c = t * mix(vec3(.55,.52,.40), vec3(1.5,1.1,.8), hour) * (.5 + .9 * pow(max(dot(reflect(normalize(w - cameraPosition), n), normalize(vec3(.3,.5,.8))), 0.), 3.));
        float far = length(cameraPosition - w), h = 1. - exp(-far / 600.);
        c = mix(c, mix(vec3(.070,.112,.142), vec3(.74,.36,.23), hour), h + (1. - h) * .25 * (1. - smoothstep(0., 14., y)) * smoothstep(60., 170., far));
        c *= 1. - flash * .5;
        gl_FragColor = vec4(c, 1.);
      }`,
  });
}

export function makeMosque(root, sky) {
  const { hour, flash, sun } = sky.u;
  const material = look({ map: { value: faces() }, hour, flash, sun, foot: { value: MINARET } });
  const g = new THREE.Group();
  g.rotation.y = TURN;
  g.scale.setScalar(SCALE);
  g.position.set(MINARET.x - (FOOT[0] * Math.cos(TURN) + FOOT[1] * Math.sin(TURN)) * SCALE, MINARET.y, MINARET.z - (FOOT[1] * Math.cos(TURN) - FOOT[0] * Math.sin(TURN)) * SCALE);
  root.add(g);
  const r = rand(1993);
  const H = new Heap();

  /* the ground it stands on */
  H.box(30, -7, 40, 300, 7, 220, K.stone, { top: K.paving });
  H.box(30, -10, 40, 312, 5, 232, K.rock);
  const boulder = new THREE.DodecahedronGeometry(1);
  for (let i = 0; i < 150; i++) {
    const long = i % 3 !== 0;
    const s = 3 + r() * 6;
    const k = r() * 2 - 1;
    const x = long ? 30 + k * 156 : 30 + (r() < 0.5 ? -1 : 1) * (156 + r() * 9);
    const z = long ? 40 + (r() < 0.5 ? -1 : 1) * (116 + r() * 9) : 40 + k * 116;
    H.geo(boulder, place(x, -7.5 + r() * 2, z, r() * 6, new THREE.Vector3(s * 1.4, s * 0.8, s)), K.rock);
  }
  for (let i = -7; i <= 9; i++) for (const z of [147]) H.box(30 + i * 17 - 17, 0, z, 1.1, 1.6, 1.1);

  /* the hall: two storeys of stone, each with its row of arches */
  const wall = (x0, x1, z0, z1, y, h, name, nx, nz) => {
    H.row([x0, z1], [x1, z1], y, h, name, nx);
    H.row([x1, z0], [x0, z0], y, h, name, nx);
    H.row([x1, z1], [x1, z0], y, h, name, nz);
    H.row([x0, z0], [x0, z1], y, h, name, nz);
  };
  const flat = (x0, x1, z0, z1, y, kind = K.stone) => H.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], kind, [x0, z0, x1, z1]);
  // a flat roof with a hole in it
  const around = (a, b, y, kind) => {
    flat(a[0], a[1], b[3], a[3], y, kind);
    flat(a[0], a[1], a[2], b[2], y, kind);
    flat(a[0], b[0], b[2], b[3], y, kind);
    flat(b[1], a[1], b[2], b[3], y, kind);
  };
  const one = [-97, 105, -48, 55];
  const two = [-86, 94, -38, 45];
  const well = [-30, 47, -22, 28]; // the part of the roof that opens
  wall(...one, 0, 27, "bay", 10, 5);
  around(one, two, 27);
  wall(...two, 27, 13, "upper", 9, 4);
  around(two, [-80, 88, -32, 39], 40);
  // buttresses between the arches, a rim round every arch, small domes along the top
  const bays = (x0, x1, z, turn, n) => {
    const step = (x1 - x0) / n;
    H.m = turn;
    for (let i = 0; i <= n; i++) {
      H.box(x0 + step * i, 0, z + 0.7, 2.6, 28.6, 1.8);
      H.box(x0 + step * i, 28.6, z + 0.7, 1.7, 1.5, 1.3);
    }
    H.box((x0 + x1) / 2, 26.2, z + 0.5, x1 - x0, 1.6, 1.2);
    for (let i = 0; i < n; i++) H.arch(x0 + step * (i + 0.5), 15.5, z, 7.3, 8.5, 1);
    H.m = new THREE.Matrix4();
  };
  const spin = (a) => new THREE.Matrix4().makeRotationY(a);
  bays(one[0], one[1], one[3], spin(0), 10);
  bays(-one[1], -one[0], -one[2], spin(Math.PI), 10);
  bays(-one[3], -one[2], one[1], spin(Math.PI / 2), 5);
  bays(one[2], one[3], -one[0], spin(-Math.PI / 2), 5);
  const bump = new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  const line = (x0, z0, x1, z1, y, n, s) => {
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const z = z0 + ((z1 - z0) * i) / n;
      H.box(x, y, z, s * 1.7, s * 1.3, s * 1.7);
      H.geo(bump, place(x, y + s * 1.3, z, 0, s * 0.85), K.dome);
    }
  };
  for (const z of [two[2] + 1, two[3] - 1]) line(two[0] + 1, z, two[1] - 1, z, 40, 27, 1.3);
  for (const x of [two[0] + 1, two[1] - 1]) line(x, two[2] + 7, x, two[3] - 7, 40, 10, 1.3);

  /* green roofs over dark cedar eaves, and the way down where they open */
  H.box(4, 40, 3.5, 170, 1.6, 73, K.cedar, { top: null });
  H.hip(4, 41.4, 3.5, 179, 80, 150, 56, 9, { open: true });
  around([-71, 79, -24.5, 31.5], well, 50.4, K.roof);
  const [a, b, c, d] = well;
  const deep = 18;
  for (const [p, q, n] of [[[b, d], [a, d], 8], [[a, c], [b, c], 8], [[a, d], [a, c], 5], [[b, c], [b, d], 5]]) {
    H.quad([p[0], deep, p[1]], [q[0], deep, q[1]], [q[0], 42, q[1]], [p[0], 42, p[1]], K.arcade, [0, 0, n, 24], 24 / 64, 9.8 / 64, 1);
    H.quad([p[0], 42, p[1]], [q[0], 42, q[1]], [q[0], 51.5, q[1]], [p[0], 51.5, p[1]], K.cedar, [0, 0, 60, 12], 1);
    const out = p[0] === q[0] ? [p[0] === a ? -1.2 : 1.2, 0] : [0, p[1] === c ? -1.2 : 1.2];
    H.quad([q[0] + out[0], 50, q[1] + out[1]], [p[0] + out[0], 50, p[1] + out[1]], [p[0] + out[0], 51.5, p[1] + out[1]], [q[0] + out[0], 51.5, q[1] + out[1]], K.stone, [0, 0, 60, 2]);
  }
  const [fx, fy, fw, fh] = CELLS.floor;
  H.quad([a, deep, d], [b, deep, d], [b, deep, c], [a, deep, c], K.face, [(fx + 2) / 2048, 1 - (fy + fh - 2) / 2048, (fx + fw - 2) / 2048, 1 - (fy + 2) / 2048], 1);
  for (const x of [-18, 0, 18, 35]) for (const z of [-10, 16]) H.geo(new THREE.ConeGeometry(1.8, 3, 8), place(x, 40, z), K.glow);

  /* the forecourt that points at the city, its three porches, and the school beside the hall */
  H.outline(FORECOURT, 13.5, 6.2);
  for (const p of PORCHES) H.outline(p, 18, 12);
  H.outline(SCHOOL, 15, 7);
  for (const [x, z, s, y] of [[114.5, 46, 17, 15], [118, 14, 19, 15], [132.5, 15, 15, 15]]) {
    H.box(x, y, z, s * 0.86, 5, s * 0.86, K.arcade, { top: K.stone, v: [5 / 64, 5 / 64, 0] });
    H.hip(x, y + 5, z, s * 1.05, s * 1.05, 0.1, 0.1, s * 0.42);
  }

  /* the minaret, one corner to the front */
  H.m = place(FOOT[0], 0, FOOT[1], Math.PI / 4);
  const four = (s, y, h, name) => [[-s, s, s, s], [s, s, s, -s], [s, -s, -s, -s], [-s, -s, -s, s]].forEach(([x0, z0, x1, z1]) => H.row([x0, z0], [x1, z1], y, h, name, 1));
  four(12.75, 0, 168, "shaft");
  H.box(0, 168, 0, 26.6, 1.2, 26.6);
  H.box(0, 143.4, 0, 26.5, 1, 26.5);
  for (const [x0, z0, x1, z1] of [[-12.1, 12.1, 7.6, 12.1], [12.1, 12.1, 12.1, -7.6], [12.1, -12.1, -7.6, -12.1], [-12.1, -12.1, -12.1, 7.6]]) H.teeth(x0, z0, x1, z1, 169.2, 6, 2.9, 6);
  four(8.2, 169, 21, "lantern");
  H.box(0, 189.6, 0, 17.4, 0.9, 17.4);
  for (const [x0, z0, x1, z1] of [[-7.8, 7.8, 5, 7.8], [7.8, 7.8, 7.8, -5], [7.8, -7.8, -5, -7.8], [-7.8, -7.8, -7.8, 5]]) H.teeth(x0, z0, x1, z1, 190.4, 5, 1.9, 3);
  H.geo(new THREE.SphereGeometry(6.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), place(0, 190, 0), K.dome);
  // three golden balls, large to small
  H.geo(new THREE.CylinderGeometry(0.35, 0.6, 14, 8), place(0, 203, 0), K.gold);
  for (const [s, y] of [[2.2, 199.4], [1.5, 203], [1, 205.6]]) H.geo(new THREE.SphereGeometry(s, 16, 12), place(0, y, 0), K.gold);
  H.geo(new THREE.ConeGeometry(0.5, 4, 8), place(0, 208, 0), K.gold);
  // a balcony on every side
  for (let i = 0; i < 4; i++) {
    H.m = place(FOOT[0], 0, FOOT[1], Math.PI / 4 + (i * Math.PI) / 2);
    H.box(0, 88.6, 13.4, 6.4, 1.1, 2.2);
    H.box(0, 87.2, 13, 4.2, 1.4, 1.2);
    H.box(0, 89.7, 14.3, 6.4, 1.4, 0.35);
    H.arch(0, 96.4, 12.75, 1.7, 2.5, 0.7, 10);
  }
  H.m = new THREE.Matrix4();

  /* lamps along the edge, and people, so that you can tell how big it is */
  for (let i = 0; i < 26; i++) {
    const [x, z] = i < 16 ? [-100 + i * 17, 143] : [176, 128 - (i - 16) * 20];
    H.box(x, 0, z, 0.5, 7, 0.5, K.cloth, { v: [0.03, 0.05, 0.05] });
    H.geo(new THREE.SphereGeometry(1, 8, 6), place(x, 7.6, z), K.glow);
  }
  const clothes = [[0.5, 0.45, 0.38], [0.12, 0.2, 0.28], [0.42, 0.14, 0.09], [0.66, 0.6, 0.5], [0.1, 0.1, 0.12], [0.16, 0.32, 0.24]];
  for (let i = 0; i < 54; i++) {
    const x = -60 + r() * 220;
    const z = 100 + r() * 42;
    if (z < 136 - Math.abs(x) * 0.32 && x < 66) continue;
    for (let q = 0; q < 1 + (r() > 0.45); q++) {
      H.box(x + q * 1.1, 0, z, 0.62, 1.42, 0.45, K.cloth, { v: clothes[Math.floor(r() * 6)] });
      H.box(x + q * 1.1, 1.42, z, 0.3, 0.32, 0.3, K.cloth, { v: [0.3, 0.17, 0.1] });
    }
  }
  g.add(H.mesh(material));

  /* the two halves of the roof, which slide apart */
  const halves = [-1, 1].map((s) => {
    const R = new Heap();
    const w = 38.5;
    const mid = 8.5 + (s * w) / 2;
    const y = 52;
    const inner = 8.5;
    const outer = 8.5 + s * (w + 1.4);
    const ridge = 8.5 + s * (w - 15);
    const q = (p) => (s > 0 ? p : [p[1], p[0], p[3], p[2]]);
    R.quad(...q([[inner, y, 29.6], [outer, y, 29.6], [ridge, y + 8, 5], [inner, y + 8, 5]]), K.roof, [0, 0, w, 26]);
    R.quad(...q([[outer, y, -23.6], [inner, y, -23.6], [inner, y + 8, 1], [ridge, y + 8, 1]]), K.roof, [0, 0, w, 26]);
    R.quad(...q([[outer, y, 29.6], [outer, y, -23.6], [ridge, y + 8, 1], [ridge, y + 8, 5]]), K.roof, [0, 0, 50, 17]);
    R.quad(...q([[inner, y + 8, 5], [ridge, y + 8, 5], [ridge, y + 8, 1], [inner, y + 8, 1]]), K.roof, [0, 0, w, 4]);
    // the cut end shows cedar
    R.quad(...q([[inner, y, -23.6], [inner, y, 29.6], [inner, y + 8, 5], [inner, y + 8, 1]]), K.cedar, [0, 0, 50, 8]);
    R.box(mid, 51.2, 3, w, 1, 51, K.cedar);
    const m = R.mesh(material);
    m.userData.s = s;
    g.add(m);
    return m;
  });

  /* the town along the coast behind it */
  const T = new Heap();
  for (let i = 0; i < 70; i++) {
    const k = i / 70;
    const x = -192 - k * 250 + r() * 8; // out of the way of the telescope
    const z = -372 - Math.sin(k * 5) * 16 - r() * 34;
    const h = 5 + r() * r() * 22 * (1 - k * 0.4);
    T.box(x, -1, z, 6 + r() * 8, h, 6 + r() * 6, K.town, { top: K.stone, v: [r(), 0, 0] });
  }
  for (let i = 0; i < 60; i++) T.geo(boulder, place(-66 - (i / 60) * 385, -2.4, -352 - Math.sin((i / 60) * 5) * 16 + r() * 5, r() * 6, new THREE.Vector3(4 + r() * 5, 1.4 + r() * 1.6, 4 + r() * 3)), K.rock);
  T.box(-255, -3, -392, 386, 2.6, 58, K.rock);
  root.add(T.mesh(material));

  /* white water where the swell meets the rocks */
  const foam = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 340).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { time: sky.u.time, hour },
      vertexShader: "varying vec2 q, w; void main(){ q = position.xz; vec4 p = modelMatrix * vec4(position,1.); w = p.xz; gl_Position = projectionMatrix * viewMatrix * p; }",
      fragmentShader: `uniform float time, hour; varying vec2 q, w;
        float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
        void main(){ vec2 e = abs(q) - vec2(158., 118.); float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.);
          float surge = sin(time * .7 + noise(w * .05) * 9.) * .5 + .5, b = noise(w * .5 + time * .12) * .6 + noise(w * 1.4 - time * .2) * .4;
          float a = smoothstep(26. , 0., d) * smoothstep(.46 - surge * .14, .72, b + smoothstep(12. + surge * 8., 0., d) * .34);
          gl_FragColor = vec4(mix(vec3(.30,.38,.40), vec3(1.,.78,.64), hour), a * .75); }`,
    }),
  );
  foam.position.set(30, -5.9, 40);
  foam.renderOrder = 1;
  g.add(foam);

  /* the green light that leaves the top of the minaret at night */
  const from = MINARET.clone().add(new THREE.Vector3(0, 195 * SCALE, 0));
  const to = new THREE.Vector3(150, 128, -60);
  const len = from.distanceTo(to);
  const power = { value: 0 };
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.16, len, 8, 1, true).translate(0, len / 2, 0).rotateX(Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { power },
      vertexShader: "varying float k; varying vec3 vN; varying vec3 vV; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); k = uv.y; vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
      fragmentShader: "uniform float power; varying float k; varying vec3 vN; varying vec3 vV; void main(){ float a = pow(abs(dot(normalize(vN), normalize(vV))), 1.6) * pow(1. - k, 1.5) * power; gl_FragColor = vec4(vec3(.42,1.,.62) * a, a); }",
    }),
  );
  beam.position.copy(from);
  beam.lookAt(to);
  beam.renderOrder = 4;
  root.add(beam);

  let open = 0;
  return {
    group: g,
    // want: is the roof to be open
    step(dt, want, calm) {
      power.value = (1 - hour.value) * 0.95;
      const to = want ? 1 : 0;
      if (open === to) return;
      open = calm ? to : THREE.MathUtils.clamp(open + Math.sign(to - open) * (dt / 6), 0, 1);
      const e = open * open * (3 - 2 * open);
      for (const m of halves) m.position.x = m.userData.s * 37 * e;
    },
    get open() {
      return open;
    },
  };
}

/* ---- the four stops of the telescope, measured from the foot of the minaret ---- */
// turn: where the eye stands, 0 is the side of the city; far and high in city metres; aim: what it looks at
export const STOPS = [
  { turn: 1.12, far: 128, high: 9, aim: [-6, 33, -2], hour: 1 },
  { turn: 0.62, far: 58, high: 58, aim: [0, 60, 0], hour: 1 },
  { turn: -0.95, far: 88, high: 72, aim: [-25, 15, -9], hour: 0, roof: true },
  { turn: -0.3, far: 122, high: 5, aim: [-2, 47, 0], hour: 0 },
];
// low down, stay clear of the walls
export const clearOf = (far, high) => Math.max(far, 96 - 44 * Math.min(1, Math.max(0, (high - 16) / 20)));
