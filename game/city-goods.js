// What the souk sells, each made of a few turned and bent parts: [material, shape, colour, x, y, z, rx, ry, rz].
// The stalls are filled with them, and eight of them can be taken home.
import * as THREE from "three";
import { BRASS, V, box, drum, lathe, plate, tube } from "./city-parts.js";
import { TILES, heart, outline, piece } from "./star.js";

const SILVER = "#d9dcd6";
const ball = (r, n = 14) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7));
const ring = (r, t, n = 24) => new THREE.TorusGeometry(r, t, 6, n).rotateX(Math.PI / 2);
const flat = (pts, d) => plate(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, -y))), d, 0);

// base, lid and the painted bands
export const tagine = (base = "#b4552d", lid = "#c4653a", band = "#f1e3c2", n = 26) => {
  const cone = (y) => 0.141 - 0.114 * Math.pow((y - 0.06) / 0.19, 0.72);
  const line = Array.from({ length: 8 }, (_, i) => 0.06 + i * 0.027);
  return [
    ["gloss", lathe([[0.001, 0], [0.095, 0], [0.1, 0.012], [0.148, 0.034], [0.166, 0.066], [0.158, 0.07], [0.14, 0.046], [0.001, 0.04]], n), base],
    ["gloss", lathe([...line.map((y) => [cone(y), y]), [0.024, 0.262], [0.044, 0.282], [0.046, 0.3], [0.03, 0.316], [0.001, 0.32]], n), lid],
    ...[[0.074, 0.012], [0.128, 0.02], [0.2, 0.01]].map(([y, h]) => ["gloss", lathe([[cone(y) + 0.003, y], [cone(y + h) + 0.003, y + h]], n), band]),
    ...Array.from({ length: Math.round(n / 2.6) }, (_, i, { length } = { length: Math.round(n / 2.6) }) => {
      const a = (i / length) * 6.283;
      const r = cone(0.108) + 0.002;
      return ["gloss", ball(0.0095, 6), i % 2 ? band : "#1f5c86", Math.sin(a) * r, 0.108, Math.cos(a) * r];
    }),
  ];
};

export const teapot = (n = 24) => [
  ["metal", lathe([[0.001, 0.02], [0.05, 0.02], [0.062, 0.03], [0.088, 0.07], [0.086, 0.1], [0.062, 0.135], [0.046, 0.148], [0.05, 0.156], [0.034, 0.186], [0.012, 0.212], [0.008, 0.224], [0.013, 0.234], [0.001, 0.248]], n), SILVER],
  ["metal", ring(0.089, 0.004, n), "#f2f4ee", 0, 0.084, 0],
  ["metal", ring(0.049, 0.004, n), "#f2f4ee", 0, 0.15, 0],
  ["metal", tube([V(0.074, 0.062), V(0.118, 0.08), V(0.128, 0.13), V(0.158, 0.158)], 0.0105, 14, 7), SILVER],
  ["metal", tube([V(-0.056, 0.142), V(-0.12, 0.15), V(-0.135, 0.09), V(-0.084, 0.056)], 0.0075, 16, 6), SILVER],
  ...[0, 1, 2, 3].map((k) => ["metal", ball(0.012, 7), SILVER, Math.sin(k * 1.571 + 0.78) * 0.05, 0.012, Math.cos(k * 1.571 + 0.78) * 0.05]),
];

// a tea glass with a gold rim; layers: [colour, from, to]
export const glass = (layers = [["#b5651d", 0.012, 0.07]], n = 18) => {
  const r = (y) => 0.026 + y * 0.09;
  return [
    ["glass", lathe([[0.001, 0], [r(0), 0], [r(0.095), 0.095]], n), "#fff"],
    ["glass", lathe([[r(0.004) + 0.001, 0.004], [r(0.095) + 0.001, 0.095]], n), "#fff"],
    ...layers.map(([c, a, b]) => ["gloss", lathe([[0.001, a], [r(a) - 0.003, a], [r(b) - 0.003, b], [0.001, b]], n), c]),
    ["metal", ring(r(0.092), 0.0014, n), BRASS, 0, 0.092, 0],
    ["metal", ring(r(0.05), 0.0011, n), BRASS, 0, 0.05, 0],
  ];
};
const sprig = (y) => [0, 1, 2, 3, 4].map((k) => ["matt", ball(0.016, 6).scale(1, 0.28, 0.62), k % 2 ? "#2f7d3c" : "#4c9c46", Math.sin(k * 1.9) * 0.016, y + (k % 3) * 0.007, Math.cos(k * 1.9) * 0.016, 0.3 * k, k * 1.3, 0.4]);
export const mintTea = () => [...glass([["#b8701f", 0.01, 0.07], ["#e9cf98", 0.07, 0.076]]), ...sprig(0.09)];
export const halfHalf = () => glass([["#efe3cf", 0.01, 0.036], ["#8a5a34", 0.036, 0.062], ["#4d2a15", 0.062, 0.074], ["#e7cfa6", 0.074, 0.084]]);

// one leather slipper, toe to +z, heel folded flat; lite is for the ones that hang on a wall
export const slipper = (colour = "#e2a51e", lite = false) => {
  const sole = new THREE.Shape().moveTo(0, -0.128).bezierCurveTo(0.045, -0.128, 0.034, -0.05, 0.044, 0.03).bezierCurveTo(0.05, 0.09, 0.02, 0.125, 0, 0.158).bezierCurveTo(-0.02, 0.125, -0.05, 0.09, -0.044, 0.03).bezierCurveTo(-0.034, -0.05, -0.045, -0.128, 0, -0.128);
  // the upper: arches over the foot, down to a point
  const p = [];
  const ix = [];
  const N = lite ? 5 : 9;
  const M = lite ? 5 : 9;
  for (let j = 0; j <= M; j++) {
    const f = j / M;
    const z = -0.012 + f * 0.168;
    const w = 0.047 * Math.sqrt(Math.max(0, 1 - Math.pow(f, 2.6))) + 0.001;
    const h = 0.058 * (1 - f * 0.72) + (f > 0.8 ? (f - 0.8) * 0.06 : 0);
    for (let i = 0; i <= N; i++) {
      const a = Math.PI * (i / N);
      p.push(Math.cos(a) * w, 0.008 + Math.sin(a) * h * (0.35 + 0.65 * Math.min(1, w / 0.04)), z);
    }
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i;
    ix.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2);
    ix.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
  }
  const up = new THREE.BufferGeometry();
  up.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  up.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
  up.setAttribute("normal", new THREE.Float32BufferAttribute(p.map((v, k) => (k % 3 === 0 ? v * 16 : k % 3 === 1 ? 0.4 + v * 9 : 0.25)), 3));
  up.setIndex(ix);
  if (lite) return [["matt", plate(sole, 0.012, 0, 3).rotateX(Math.PI / 2).translate(0, 0.012, 0), "#e8cf98"], ["matt", up, colour]];
  return [
    ["matt", plate(sole, 0.008, 0.001, 8).rotateX(Math.PI / 2).translate(0, 0.009, 0), "#6d4322"],
    ["matt", plate(sole, 0.002, 0, 8).scale(0.92, 0.94, 1).rotateX(Math.PI / 2).translate(0, 0.012, 0), "#f0d9a4"],
    ["matt", box(0.07, 0.007, 0.052, 0.003), colour, 0, 0.0165, -0.088],
    ["matt", up, colour],
    ["metal", ball(0.006, 6), BRASS, 0, 0.066, 0.02],
  ];
};
export const pair = (colour) => [-1, 1].flatMap((s) => slipper(colour).map(([m, g, c, x = 0, y = 0, z = 0, ...r]) => [m, g, c, x + s * 0.056, y, z + s * 0.012, ...r]));

export const spice = (colour, bowl = "#1f5f86", n = 22) => [
  ["gloss", lathe([[0.001, 0], [0.07, 0], [0.076, 0.012], [0.13, 0.06], [0.14, 0.085], [0.13, 0.086], [0.12, 0.066], [0.001, 0.05]], n), bowl],
  ["gloss", lathe([[0.131, 0.066], [0.1375, 0.0775]], n).scale(1.005, 1, 1.005), "#f3ead2"],
  ["matt", lathe([[0.128, 0.076], [0.09, 0.125], [0.04, 0.19], [0.012, 0.226], [0.001, 0.23]], n), colour],
];

// a brass drinking bowl on its chain
export const cup = (n = 24) => [
  ["metal", lathe([[0.001, 0], [0.03, 0], [0.034, 0.006], [0.058, 0.026], [0.068, 0.056], [0.066, 0.058], [0.054, 0.03], [0.001, 0.01]], n), "#d8a03c"],
  ["metal", ring(0.0675, 0.0026, n), "#f0c465", 0, 0.057, 0],
  ["metal", ring(0.049, 0.0016, n), "#8d6426", 0, 0.019, 0],
  ...Array.from({ length: 8 }, (_, k) => ["metal", new THREE.TorusGeometry(0.0085, 0.0021, 5, 10), "#c08a30", 0.077 + k * 0.0105, 0.052 - k * k * 0.0011, 0, k % 2 ? 1.571 : 0, 0, -0.1 * k]),
];

export const lamp = () => {
  const out = [
    ["metal", new THREE.ConeGeometry(0.105, 0.12, 8), BRASS, 0, 0.262, 0],
    ["metal", ball(0.016, 8), BRASS, 0, 0.328, 0],
    ["metal", new THREE.TorusGeometry(0.022, 0.003, 6, 16), BRASS, 0, 0.36, 0],
    ["gloss", new THREE.CylinderGeometry(0.088, 0.066, 0.13, 8), "#f59c2f", 0, 0.138, 0],
    ["metal", new THREE.CylinderGeometry(0.098, 0.098, 0.012, 8), BRASS, 0, 0.204, 0],
    ["metal", new THREE.CylinderGeometry(0.075, 0.075, 0.012, 8), BRASS, 0, 0.07, 0],
    ["metal", new THREE.CylinderGeometry(0.066, 0.09, 0.06, 8), "#8d6628", 0, 0.034, 0],
  ];
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) / 8) * 6.283;
    out.push(["metal", box(0.009, 0.14, 0.007, 0), "#a67a30", Math.sin(a) * 0.08, 0.138, Math.cos(a) * 0.08, 0.17 * Math.cos(a), 0, -0.17 * Math.sin(a)]);
    out.push(["metal", flat(outline(0.017), 0.003), "#f1c974", Math.sin(k * 0.7854) * 0.0755, 0.14, Math.cos(k * 0.7854) * 0.0755, 0, k * 0.7854, 0]);
  }
  return out;
};

export const tile = () => [
  ["matt", box(0.27, 0.27, 0.018, 0.004), "#efe6d2"],
  ...TILES.map((c, i) => ["gloss", flat(piece(i, 0.128, 0.045), 0.006), c, 0, 0, 0.0092]),
  ["gloss", flat(heart(0.128), 0.007), "#f6efdc", 0, 0, 0.0092],
  ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, y]) => ["gloss", drum(0.016, 0.006, 4).rotateX(1.571), "#15484b", x * 0.106, y * 0.106, 0.012]),
];
