// Doors that open, and what is behind them: a room for every job, the school and the lab.
// The house fronts are solid, so a room is drawn first. A plate nobody sees then fills the doorway, and the wall, which is
// just behind the plate, cannot cover the room there.
// In every room, the door is at the origin, the street is towards +z, and the visitor looks towards -z.
import * as THREE from "three";
import { paint, rand } from "./city-kit.js";
import { BLACK, BRASS, box, CREAM, drum, glow, lathe, lying, make, mesh, paper, RED, rod, STEEL, TEAL, tube, V, WOOD } from "./city-parts.js";

const PLATE = new THREE.MeshBasicMaterial({ colorWrite: false });
// drawn with the solid things, so that the plate does not hide it
const clear = new THREE.MeshStandardMaterial({ color: "#1c2a28", roughness: 0.03, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
let spill = null;

const wall = (add, mat, w, h, colour, x, y, z, ry = 0, rx = 0) => add(mat, new THREE.PlaneGeometry(w, h), colour, x, y, z, rx, ry);
// floor, ceiling and three walls, with panelling, a rail and beams
function shell(add, { w = 5.4, h = 3.1, d = 4.2, tone, dado = "#4a2814", rail = "#2f190c", floor = ["#8a7a62", "#4b3a2c"], ceiling = "#cfc4ab", tile = 0.45 }) {
  for (let i = 0; i < Math.ceil(w / tile); i++) for (let j = 0; j < Math.ceil(d / tile); j++) wall(add, "gloss", tile, tile, floor[(i + j) % 2], -w / 2 + (i + 0.5) * tile, 0, -(j + 0.5) * tile, 0, -Math.PI / 2);
  wall(add, "matt", w, d, ceiling, 0, h, -d / 2, 0, Math.PI / 2);
  wall(add, "matt", w, h, tone, 0, h / 2, -d);
  wall(add, "matt", d, h, tone, -w / 2, h / 2, -d / 2, Math.PI / 2);
  wall(add, "matt", d, h, tone, w / 2, h / 2, -d / 2, -Math.PI / 2);
  add("gloss", box(w, 0.95, 0.04, 0), dado, 0, 0.475, -d + 0.02);
  add("gloss", box(w, 0.07, 0.09, 0.02), rail, 0, 0.97, -d + 0.04);
  for (const s of [-1, 1]) {
    add("gloss", box(0.04, 0.95, d, 0), dado, s * (w / 2 - 0.02), 0.475, -d / 2);
    add("gloss", box(0.09, 0.07, d, 0.02), rail, s * (w / 2 - 0.04), 0.97, -d / 2);
  }
  for (let i = 0; i < 3; i++) add("matt", box(w, 0.14, 0.16, 0), rail, 0, h - 0.07, -0.7 - i * 1.4);
}
const pendant = (g, add, x, y, z, c = "#1f5a49", h = 3.1) => {
  add("matt", rod(V(x, h, z), V(x, y + 0.2, z), 0.008, 5), BLACK);
  add("gloss", lathe([[0.27, 0], [0.25, 0.04], [0.1, 0.15], [0.05, 0.2], [0.03, 0.26]], 28), c, x, y, z);
  g.add(mesh(new THREE.SphereGeometry(0.075, 14, 10), glow("#ffdca0", 2.4), x, y + 0.02, z));
};
const chair = (add, x, z, c = "#3a2416") => {
  add("gloss", box(0.44, 0.05, 0.42, 0.02), c, x, 0.48, z);
  add("gloss", box(0.44, 0.42, 0.04, 0.02), c, x, 0.82, z + 0.2, 0.1);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add("metal", rod(V(x + a * 0.19, 0, z + b * 0.19), V(x + a * 0.17, 0.48, z + b * 0.17), 0.015, 6), STEEL);
};
const desk = (add, x, z, w, d = 0.8, c = WOOD) => {
  add("gloss", box(w, 0.06, d, 0.02), c, x, 0.78, z);
  for (const s of [-1, 1]) add("gloss", box(0.42, 0.72, d - 0.1, 0.015), c, x + s * (w / 2 - 0.26), 0.38, z), [0.16, 0.38, 0.6].forEach((y) => add("metal", box(0.12, 0.02, 0.03, 0.005), BRASS, x + s * (w / 2 - 0.26), y, z + d / 2 - 0.04));
};
const screenPaint = (w, h, draw) => {
  const map = paint(w, h, draw, { repeat: false });
  return { map, g: map.image.getContext("2d") };
};
// paint again a few times a second, not on every picture
const often = (fps, draw) => {
  let last = -1;
  return (t) => {
    const n = Math.floor(t * fps);
    if (n !== last) draw((last = n) / fps);
  };
};

export const ROOMS = {
  // a control room: posts come in, dashboards come out
  "3W Media"(g) {
    const { map, g: c } = screenPaint(768, 432, () => {});
    const hues = ["#ff7a5c", "#ffd166", "#5fd3c0", "#e9f2d0"];
    const wave = (i, t) => 0.5 + 0.3 * Math.sin(i * 1.7 + t * 0.7) + 0.2 * Math.sin(i * 0.6 - t * 1.1);
    const draw = [
      (t, h) => { for (let i = 0; i < 7; i++) c.fillRect(16 + i * 23, 124 - wave(i, t) * 92, 15, wave(i, t) * 92); },
      (t, h) => { c.beginPath(); for (let i = 0; i < 26; i++) c.lineTo(12 + i * 6.8, 118 - wave(i * 0.4, t) * 84); c.stroke(); },
      (t, h) => { let a = t * 0.3; [0.42, 0.26, 0.2, 0.12].forEach((p, i) => { c.fillStyle = hues[(h + i) % 4]; c.beginPath(); c.moveTo(96, 72); c.arc(96, 72, 50, a, (a += p * Math.PI * 2)); c.fill(); }); },
      (t, h) => { for (let i = 0; i < 6; i++) { c.globalAlpha = 0.35; c.fillRect(48, 18 + i * 19, 128, 9); c.globalAlpha = 1; c.fillRect(48, 18 + i * 19, 128 * wave(i, t * 0.5), 9); c.beginPath(); c.arc(28, 22 + i * 19, 7, 0, 7); c.fill(); } },
    ];
    const redraw = often(5, (t) => {
      c.fillStyle = "#07100f";
      c.fillRect(0, 0, 768, 432);
      for (let i = 0; i < 12; i++) {
        c.save();
        c.translate((i % 4) * 192, Math.floor(i / 4) * 144);
        c.beginPath();
        c.rect(6, 6, 180, 132);
        c.clip();
        c.fillStyle = "#0d2422";
        c.fillRect(0, 0, 192, 144);
        c.fillStyle = c.strokeStyle = hues[(i * 3) % 4];
        c.lineWidth = 5;
        draw[(i + (i >> 2)) % 4](t + i * 9, i);
        c.restore();
      }
      map.needsUpdate = true;
    });
    redraw(0);
    g.add(mesh(new THREE.PlaneGeometry(3.7, 1.82), new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.25, 1.25, 1.25) }), 0, 1.98, -3.94));
    g.add(
      make((add) => {
        shell(add, { tone: "#74352a", dado: "#2c1512", rail: "#160b09", floor: ["#3a4442", "#2a3230"], ceiling: "#3a2420" });
        add("gloss", box(3.9, 2.02, 0.1, 0.03), "#101415", 0, 1.98, -4.02);
        for (let i = 0; i < 5; i++) add("matt", box(0.03, 1.86, 0.05, 0.005), "#2c3230", -1.85 + i * 0.925, 1.98, -3.93);
        for (let i = 0; i < 4; i++) add("matt", box(3.73, 0.03, 0.05, 0.005), "#2c3230", 0, 1.07 + i * 0.607, -3.93);
        // the desk, its slope covered with buttons and sliders
        desk(add, 0, -2.75, 3.3, 0.9, "#3a2018");
        add("gloss", box(2.5, 0.05, 0.6, 0.02), "#1b2322", 0, 0.9, -2.8, 0.22);
        const r = rand(4);
        for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) if (r() < 0.8) add("gloss", box(0.045, 0.03, 0.045, 0.008), [RED, "#e0a93a", TEAL, CREAM, "#525c5a"][Math.floor(r() * 5)], -1.15 + i * 0.092, 0.95 - j * 0.027, -3.0 + j * 0.13, 0.22);
        for (const s of [-1, 1]) add("matt", tube([V(s * 1.42, 0.8, -2.8), V(s * 1.42, 1.15, -2.8), V(s * 1.22, 1.34, -2.75)], 0.012, 16, 6), BLACK), add("gloss", lying(0.045, 0.13, 14), "#23292a", s * 1.2, 1.35, -2.74, 0.4);
        chair(add, -0.75, -1.9, "#7c1f1a");
        chair(add, 0.7, -1.75, "#7c1f1a");
        pendant(g, add, -1.5, 2.3, -1.6, "#7c1f1a");
        pendant(g, add, 1.4, 2.3, -1.6, "#7c1f1a");
      }),
    );
    return redraw;
  },

  // shelves of film as far as the wall, and a search that stops on the right frame
  "BlackStone Eit"(g) {
    const { map, g: c } = screenPaint(640, 256, () => {});
    const scene = (i) => {
      const r = rand(i * 31 + 7);
      c.fillStyle = ["#24505a", "#7a4a2a", "#4b5a34", "#6a2f38"][i % 4];
      c.fillRect(0, 0, 144, 104);
      c.fillStyle = "rgba(255,238,200,.85)";
      if (i % 3 === 0) (c.beginPath(), c.arc(72, 42, 17, 0, 7), c.fill(), c.fillRect(44, 62, 56, 42));
      else if (i % 3 === 1) for (let k = 0; k < 6; k++) c.fillRect(6 + k * 23, 100 - r() * 70, 18, 80);
      else (c.beginPath(), c.moveTo(0, 90), c.lineTo(50, 36), c.lineTo(84, 74), c.lineTo(108, 52), c.lineTo(144, 90), c.fill(), c.beginPath(), c.arc(112, 24, 10, 0, 7), c.fill());
    };
    const redraw = often(20, (t) => {
      const k = (t % 6) / 6;
      const run = k < 0.7 ? k / 0.7 : 1;
      const from = Math.floor(t / 6) * 9 + run * run * (3 - 2 * run) * 9;
      c.fillStyle = "#0d0b0a";
      c.fillRect(0, 0, 640, 256);
      for (let i = Math.floor(from) - 1; i < from + 5; i++) {
        c.save();
        c.translate((i - from) * 156 + 240, 76);
        c.beginPath();
        c.rect(0, 0, 144, 104);
        c.clip();
        scene(((i % 40) + 40) % 40);
        c.restore();
        c.fillStyle = "#e9d9b0";
        for (let h = 0; h < 4; h++) for (const y of [46, 192]) c.fillRect((i - from) * 156 + 248 + h * 39, y, 18, 16);
      }
      if (k > 0.72) {
        c.strokeStyle = "#ffd21f";
        c.lineWidth = 9;
        c.strokeRect(236, 70, 152, 116);
      }
      map.needsUpdate = true;
    });
    redraw(0);
    g.add(mesh(new THREE.PlaneGeometry(2.5, 1), new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.3, 1.25, 1.1) }), 0, 1.85, -4.1));
    g.add(
      make((add) => {
        const r = rand(9);
        shell(add, { tone: "#8d8468", dado: "#3a3326", rail: "#241f16", floor: ["#6d6350", "#514938"], ceiling: "#77705a" });
        add("gloss", box(2.62, 1.12, 0.05, 0.02), BLACK, 0, 1.85, -4.14);
        for (const s of [-1, 1]) {
          const x = s * 1.72;
          for (let i = 0; i < 5; i++) add("metal", box(0.6, 0.03, 3.5, 0.005), "#56605c", x, 0.12 + i * 0.6, -2.15);
          for (let i = 0; i < 4; i++) for (const e of [-0.28, 0.28]) add("metal", box(0.04, 2.7, 0.04, 0.005), "#3e4744", x + e, 1.35, -0.45 - i * 1.13);
          for (let i = 0; i < 4; i++)
            for (let z = -0.62; z > -3.8; ) {
              const y = 0.135 + i * 0.6;
              if (r() < 0.55) {
                // round tins, stood on edge or stacked
                const n = 2 + Math.floor(r() * 4);
                for (let k = 0; k < n; k++) add("metal", drum(0.19, 0.055, 20), ["#a9aba3", "#8b8f88", "#b59a5a"][k % 3], x, y + 0.03 + k * 0.062, z - 0.06, 0, r() * 3), add("matt", box(0.012, 0.03, 0.14, 0), CREAM, x - s * 0.19, y + 0.03 + k * 0.062, z - 0.06);
                z -= 0.44;
              } else {
                const w = 0.24 + r() * 0.14;
                const h = 0.26 + r() * 0.18;
                add("matt", box(0.44, h, w, 0.01), ["#8a5a34", "#a3743f", "#5f6f5a", "#7a3a2c"][Math.floor(r() * 4)], x, y + h / 2, z - w / 2 + 0.12);
                add("matt", box(0.006, 0.08, w * 0.6, 0), CREAM, x - s * 0.224, y + h * 0.6, z - w / 2 + 0.12);
                z -= w + 0.05;
              }
            }
        }
        // the ladder
        for (const z of [-1.5, -1.05]) add("gloss", rod(V(0.98, 0, z), V(1.38, 2.6, z), 0.022, 8), "#9a6a3a");
        for (let i = 1; i < 9; i++) add("gloss", rod(V(0.98 + i * 0.0445, i * 0.289, -1.5), V(0.98 + i * 0.0445, i * 0.289, -1.05), 0.016, 6), "#9a6a3a");
        desk(add, -0.1, -3.35, 1.5, 0.6);
        // the globe: this work was done from the other side of the ocean
        add("metal", lathe([[0.001, 0.05], [0.12, 0.04], [0.13, 0]], 24), BRASS, -0.55, 0.81, -3.3);
        add("metal", new THREE.TorusGeometry(0.2, 0.01, 8, 36, Math.PI * 1.1), BRASS, -0.55, 1.07, -3.3, 0, 0, -2.1);
        add("metal", rod(V(-0.55, 0.84, -3.3), V(-0.55, 0.88, -3.3), 0.015), BRASS);
        pendant(g, add, 0, 2.45, -1.7, "#3a4442");
      }),
    );
    const land = paint(256, 128, (k) => {
      const r = rand(12);
      k.fillStyle = "#2b6f86";
      k.fillRect(0, 0, 256, 128);
      k.fillStyle = "#d9b86a";
      // rough continents, from left to right
      for (const [x, y, w, h] of [[48, 42, 26, 22], [68, 86, 13, 26], [134, 78, 19, 28], [134, 40, 17, 10], [184, 42, 42, 22], [214, 92, 14, 9]]) {
        k.beginPath();
        for (let i = 0; i < 14; i++) k.lineTo(x + Math.cos(i * 0.449) * w * (0.75 + r() * 0.4), y + Math.sin(i * 0.449) * h * (0.75 + r() * 0.4));
        k.fill();
      }
    });
    const globe = mesh(new THREE.SphereGeometry(0.17, 28, 18), paper(land, { roughness: 0.35 }), -0.55, 1.07, -3.3);
    globe.rotation.z = -0.4;
    g.add(globe);
    return (t) => {
      redraw(t);
      globe.rotation.y = t * 0.35;
    };
  },

  // an insurer's records: drawers that answer, papers that travel by tube, and dials that are watched
  "DXC Technology"(g) {
    const drawers = [];
    g.add(
      make((add) => {
        shell(add, { tone: "#a9b8a0", dado: "#24403c", rail: "#16302b", floor: ["#d9d2bd", "#3b4a47"], ceiling: "#d9d6c6" });
        for (const s of [-1, 1])
          for (let i = 0; i < 4; i++) {
            const z = -0.75 - i * 0.82;
            add("gloss", box(0.62, 2.1, 0.78, 0.02), "#5a6f58", s * 1.95, 1.05, z);
            for (let k = 0; k < 5; k++) {
              const x = s * 1.635;
              const y = 0.24 + k * 0.41;
              if (s < 0 && i === 2 && k === 3) continue;
              add("gloss", box(0.02, 0.37, 0.7, 0.008), "#6d8468", x, y, z);
              add("metal", box(0.03, 0.03, 0.16, 0.01), BRASS, x - s * 0.02, y - 0.06, z);
              add("matt", box(0.024, 0.07, 0.16, 0), CREAM, x - s * 0.003, y + 0.07, z);
            }
          }
        // six dials
        add("matt", box(2.3, 1.36, 0.07, 0.02), "#3a2416", 0, 1.98, -4.14);
        for (let i = 0; i < 6; i++) {
          const x = -0.72 + (i % 3) * 0.72;
          const y = 2.28 - Math.floor(i / 3) * 0.62;
          add("matt", lying(0.27, 0.05, 36), "#8a6424", x, y, -4.09);
          add("matt", lying(0.245, 0.052, 36), "#d9cfb4", x, y, -4.086);
          for (let k = 0; k <= 8; k++) {
            const a = Math.PI * (1.2 - (k / 8) * 1.4);
            add("matt", box(0.05, 0.012, 0.004, 0), k > 6 ? RED : BLACK, x + Math.cos(a) * 0.2, y + Math.sin(a) * 0.2, -4.058, 0, 0, a);
          }
          add("metal", lying(0.025, 0.03, 12), BRASS, x, y, -4.05);
        }
        desk(add, -0.1, -2.75, 1.9, 0.8, "#4a2814");
        for (let i = 0; i < 7; i++) add("matt", box(0.32, 0.022, 0.42, 0), i % 3 ? "#f3ead2" : "#dfcf9f", 0.45, 0.82 + i * 0.023, -2.8, 0, 0.1 * Math.sin(i * 3));
        add("gloss", box(0.6, 0.012, 0.42, 0.004), "#24403c", -0.22, 0.815, -2.65);
        add("matt", box(0.26, 0.006, 0.36, 0), "#fbf4e0", -0.22, 0.825, -2.65, 0, 0.12);
        // the banker's lamp
        add("metal", lathe([[0.11, 0], [0.1, 0.025], [0.015, 0.04], [0.012, 0.36]], 24), BRASS, -0.72, 0.81, -2.85);
        add("gloss", drum(0.085, 0.36, 20, 0.085).rotateZ(Math.PI / 2).scale(1, 0.75, 1), "#1c8a5c", -0.72, 1.2, -2.82);
        chair(add, -0.2, -3.35);
        // the tubes
        for (const y of [2.72, 2.88]) {
          add("glass", new THREE.CylinderGeometry(0.06, 0.06, 5.3, 16, 1, true).rotateZ(Math.PI / 2), "#fff", 0, y, -3.7);
          for (let i = 0; i < 6; i++) add("metal", new THREE.TorusGeometry(0.064, 0.012, 8, 20).rotateY(Math.PI / 2), BRASS, -2.3 + i * 0.92, y, -3.7);
        }
        add("gloss", drum(0.13, 0.55, 20, 0.15), "#2a2f2c", 1.18, 0.28, -1.1);
        for (const [a, c] of [[-0.05, RED], [0.05, "#24403c"]]) add("matt", lathe([[0.004, 0], [0.045, 0.3], [0.03, 0.62], [0.008, 0.66]], 10), c, 1.18 + a, 0.32, -1.1, 0, 0, a * 2), add("gloss", new THREE.TorusGeometry(0.05, 0.013, 7, 16, Math.PI), WOOD, 1.13 + a - a * 1.4, 1.12, -1.1);
        pendant(g, add, 0.75, 2.2, -1.7, "#24403c");
      }),
    );
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 10).rotateZ(Math.PI / 2), glow("#ffe2a0", 2.2), -0.72, 1.15, -2.8));
    const drawer = make((add) => {
      add("gloss", box(0.02, 0.37, 0.7, 0.008), "#6d8468", 0.315, 0, 0);
      add("metal", box(0.03, 0.03, 0.16, 0.01), BRASS, 0.335, -0.06, 0);
      add("matt", box(0.024, 0.07, 0.16, 0), CREAM, 0.318, 0.07, 0);
      add("gloss", box(0.58, 0.02, 0.62, 0), "#465a48", 0.02, -0.16, 0);
      for (const z of [-0.31, 0.31]) add("gloss", box(0.58, 0.26, 0.015, 0), "#465a48", 0.02, -0.04, z);
      for (let i = 0; i < 13; i++) add("matt", box(0.012, 0.27, 0.54, 0), i % 4 === 1 ? "#c98a3c" : "#f0e6ca", -0.22 + i * 0.038, 0.0 + (i % 4 === 1 ? 0.025 : 0), 0, 0, 0, 0.06);
    });
    drawer.position.set(-1.95, 0.24 + 3 * 0.41, -0.75 - 2 * 0.82);
    drawers.push(drawer);
    g.add(drawer);
    const needles = Array.from({ length: 6 }, (_, i) => {
      const n = make((add) => add("matt", box(0.17, 0.011, 0.005, 0), "#8d1f14", 0.075, 0));
      n.position.set(-0.72 + (i % 3) * 0.72, 2.28 - Math.floor(i / 3) * 0.62, -4.045);
      g.add(n);
      return n;
    });
    const mail = [2.72, 2.88].map((y) => {
      const o = make((add) => {
        add("gloss", drum(0.045, 0.2, 14).rotateZ(Math.PI / 2), "#c98a3c", 0, y, -3.7);
        for (const s of [-1, 1]) add("metal", drum(0.052, 0.03, 14).rotateZ(Math.PI / 2), BRASS, s * 0.1, y, -3.7);
      });
      g.add(o);
      return o;
    });
    return (t) => {
      drawer.position.x = -1.95 + 0.42 * Math.max(0, Math.min(1, 1.5 * Math.sin(t * 0.7)));
      needles.forEach((n, i) => (n.rotation.z = Math.PI * (0.62 - 0.32 * Math.sin(t * (0.5 + i * 0.13) + i * 2) - 0.03 * Math.sin(t * 9 + i))));
      mail[0].position.x = ((t * 1.7) % 9) - 4.5;
      mail[1].position.x = 4.5 - ((t * 1.3 + 3) % 9);
      for (const o of mail) o.visible = Math.abs(o.position.x) < 2.6;
    };
  },

  // four tin clerks, each with one job, passing the papers along
  "Exakis Nelite"(g) {
    const jobs = [RED, "#d9a92e", "#2f8d86", "#e9dcc0"];
    const X = (i) => -1.32 + i * 0.86;
    const eyes = glow("#ffcf6a", 2.4);
    g.add(
      make((add) => {
        shell(add, { tone: "#d9b98a", dado: "#7a3a22", rail: "#4a2010", floor: ["#e0d2b0", "#a3492e"], ceiling: "#efe2c4" });
        // the belt
        add("gloss", box(5.2, 0.1, 0.72, 0.03), WOOD, 0, 0.72, -2.15);
        add("matt", box(5.2, 0.02, 0.5, 0), "#23201e", 0, 0.785, -2.15);
        for (const z of [-1.87, -2.43]) add("metal", box(5.2, 0.06, 0.03, 0.008), BRASS, 0, 0.8, z);
        for (let i = 0; i < 6; i++) add("metal", lying(0.05, 0.56, 14), STEEL, -2.2 + i * 0.88, 0.72, -2.15);
        for (const x of [-2, -0.7, 0.7, 2]) add("metal", rod(V(x, 0, -2.15), V(x, 0.7, -2.15), 0.03, 10), "#4a4038");
        // the wall behind: sorted papers and a clock
        add("matt", box(3.2, 0.95, 0.24, 0.02), WOOD, -0.05, 2.1, -4.08);
        const r = rand(21);
        for (let i = 0; i < 10; i++)
          for (let j = 0; j < 3; j++) {
            add("matt", box(0.27, 0.25, 0.02, 0), "#2a150a", -1.445 + i * 0.31, 1.8 + j * 0.3, -3.955);
            for (let k = 0; k < r() * 4; k++) add("matt", box(0.2, 0.018, 0.1, 0), k === 1 ? jobs[(i + j) % 4] : "#f3ead2", -1.445 + i * 0.31, 1.69 + j * 0.3 + k * 0.03, -3.94);
          }
        pendant(g, add, -0.9, 2.42, -1.55, "#a3492e");
        pendant(g, add, 0.9, 2.42, -1.55, "#a3492e");
      }),
    );
    const clerks = jobs.map((c, i) => {
      const k = new THREE.Group();
      const head = make((add) => {
        add("metal", lathe([[0.15, 0], [0.16, 0.04], [0.155, 0.15], [0.12, 0.24], [0.05, 0.28], [0.001, 0.285]], 26), "#c8c3b4");
        add("metal", drum(0.165, 0.03, 26), c, 0, 0.02);
        add("metal", rod(V(0, 0.28), V(0, 0.38), 0.008, 6), BRASS);
        add("gloss", new THREE.SphereGeometry(0.026, 12, 8), c, 0, 0.39);
        for (const s of [-1, 1]) add("metal", lying(0.042, 0.03, 16), BRASS, s * 0.062, 0.15, 0.14), add("metal", drum(0.035, 0.03, 12).rotateZ(Math.PI / 2), BRASS, s * 0.165, 0.13);
        for (let j = 0; j < 3; j++) add("matt", box(0.09, 0.008, 0.01, 0), BLACK, 0, 0.06 + j * 0.016, 0.155);
      });
      for (const s of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(0.027, 12, 8), eyes, s * 0.062, 0.15, 0.152));
      head.position.y = 1.36;
      const arm = make((add) => {
        add("metal", new THREE.SphereGeometry(0.05, 14, 10), BRASS);
        add("metal", rod(V(0, 0, 0), V(0, -0.1, 0.24), 0.022, 10), "#a9a596");
        add("metal", new THREE.SphereGeometry(0.03, 12, 8), BRASS, 0, -0.1, 0.24);
        add("metal", rod(V(0, -0.1, 0.24), V(0, -0.24, 0.42), 0.02, 10), "#a9a596");
        add("gloss", drum(0.035, 0.09, 14, 0.025), "#4a2413", 0, -0.27, 0.43);
        add("metal", drum(0.055, 0.03, 18), c, 0, -0.33, 0.43);
      });
      arm.position.set(0.2, 1.24, 0);
      k.add(
        make((add) => {
          add("metal", lathe([[0.12, 0.62], [0.17, 0.7], [0.19, 0.95], [0.2, 1.18], [0.17, 1.28], [0.07, 1.33], [0.05, 1.37]], 30), "#bdb8a8");
          add("metal", lathe([[0.2, 1.1], [0.206, 1.12], [0.2, 1.14]], 30), c);
          add("gloss", box(0.15, 0.13, 0.02, 0.01), c, 0, 0.98, 0.185);
          for (let j = 0; j < 3; j++) add("metal", lying(0.012, 0.03, 10), BRASS, -0.045 + j * 0.045, 0.98, 0.195);
          add("metal", drum(0.05, 0.62, 14), "#7d786a", 0, 0.31);
          add("metal", new THREE.SphereGeometry(0.05, 14, 10), BRASS, -0.2, 1.24);
          add("metal", rod(V(-0.2, 1.24, 0), V(-0.26, 1.02, 0.14), 0.022, 10), "#a9a596");
          add("metal", rod(V(-0.26, 1.02, 0.14), V(-0.18, 0.88, 0.34), 0.02, 10), "#a9a596");
          // a bow tie, for the office
          for (const s of [-1, 1]) add("matt", new THREE.ConeGeometry(0.035, 0.08, 10).rotateZ(s * Math.PI / 2), RED, s * 0.04, 1.3, 0.1);
        }),
        head,
        arm,
      );
      k.position.set(X(i), 0, -2.72);
      g.add(k);
      return { head, arm };
    });
    const marks = jobs.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));
    const sheet = new THREE.BoxGeometry(0.3, 0.008, 0.38);
    const page = paper(
      paint(128, 164, (c) => {
        c.fillStyle = "#fbf4e0";
        c.fillRect(0, 0, 128, 164);
        c.fillStyle = "#6d6050";
        for (let i = 0; i < 11; i++) c.fillRect(14, 16 + i * 12, 60 + ((i * 37) % 40), 4);
      }, { repeat: false }),
    );
    const sheets = Array.from({ length: 6 }, () => {
      const o = mesh(sheet, page);
      o.stamps = marks.map((m, i) => {
        const s = mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.006, 14), m, 0.09 - (i % 2) * 0.08, 0.005, 0.12 - (i >> 1) * 0.08);
        o.add(s);
        return s;
      });
      o.userData.stamps = o.stamps;
      g.add(o);
      return o;
    });
    return (t) => {
      // the belt moves one place, then waits for the stamps
      const beat = t / 1.5;
      const n = Math.floor(beat);
      const f = beat - n;
      const go = f < 0.55 ? 0 : ((f - 0.55) / 0.45) ** 2 * (3 - 2 * ((f - 0.55) / 0.45));
      sheets.forEach((o, i) => {
        const at = (((i + n) % 6) + 6) % 6;
        o.position.set(X(at - 1) + 0.2 + go * 0.86, 0.8, -2.29);
        o.userData.stamps.forEach((s, j) => (s.visible = j < at - 1 || (j === at - 1 && f > 0.27)));
      });
      const down = f < 0.27 ? f / 0.27 : f < 0.5 ? 1 - (f - 0.27) / 0.23 : 0;
      clerks.forEach(({ head, arm }, i) => {
        arm.rotation.x = -0.75 + 0.75 * down * down;
        head.rotation.set(0.12 * down, 0.28 * Math.sin(t * 0.8 + i * 1.9) * (1 - down), 0);
        head.position.y = 1.36 - 0.012 * down;
      });
      eyes.color.set("#ffcf6a").multiplyScalar(t % 4.7 < 0.12 ? 0.1 : 2.2);
    };
  },

  // the lab: a small power grid on the table, and an agent learning to run it on the board
  lab(g) {
    const board = paint(1024, 512, (c) => {
      c.fillStyle = "#1d3a33";
      c.fillRect(0, 0, 1024, 512);
      const r = rand(6);
      for (let i = 0; i < 90; i++) {
        c.fillStyle = `rgba(230,240,230,${r() * 0.035})`;
        c.fillRect(r() * 1024, r() * 512, 60 + r() * 220, 8 + r() * 26);
      }
      c.strokeStyle = c.fillStyle = "#f2efe2";
      c.lineWidth = 5;
      c.lineCap = "round";
      c.font = "italic 600 50px Georgia, 'Times New Roman', serif";
      // the learning loop: state and reward in, action out
      c.strokeRect(90, 70, 190, 110);
      c.strokeRect(90, 330, 190, 110);
      c.beginPath();
      c.arc(185, 112, 22, 0, 7);
      c.moveTo(148, 168);
      c.quadraticCurveTo(185, 124, 222, 168);
      c.stroke();
      c.beginPath();
      c.moveTo(118, 420);
      c.lineTo(118, 385);
      c.lineTo(150, 365);
      c.lineTo(150, 385);
      c.lineTo(182, 365);
      c.lineTo(182, 385);
      c.lineTo(250, 385);
      c.lineTo(250, 420);
      c.closePath();
      c.stroke();
      const arrow = (pts, colour) => {
        c.strokeStyle = colour;
        c.beginPath();
        pts.forEach((p) => c.lineTo(...p));
        const [x, y] = pts.at(-1);
        const d = Math.sign(pts.at(-2)[0] - x) || 1;
        c.moveTo(x + d * 20, y - 14);
        c.lineTo(x, y);
        c.lineTo(x + d * 20, y + 14);
        c.stroke();
      };
      arrow([[285, 125], [390, 125], [390, 385], [285, 385]], "#ffd98a");
      arrow([[85, 385], [30, 385], [30, 125], [85, 125]], "#9fe0c8");
      c.fillStyle = "#ffd98a";
      c.fillText("aₜ", 408, 268);
      c.fillStyle = "#9fe0c8";
      c.fillText("sₜ, rₜ", 48, 268);
      c.fillStyle = "#f2efe2";
      c.font = "italic 600 40px Georgia, 'Times New Roman', serif";
      c.fillText("Q(s, a) ← r + γ max Q(s′, a′)", 480, 118);
      c.strokeStyle = "#f2efe2";
      c.beginPath();
      c.moveTo(520, 170);
      c.lineTo(520, 440);
      c.lineTo(960, 440);
      c.stroke();
      c.strokeStyle = "#ff9d7a";
      c.beginPath();
      for (let i = 0; i < 80; i++) c.lineTo(530 + i * 5.3, 425 - 215 * (1 - Math.exp(-i / 22)) - (r() - 0.5) * 34 * Math.exp(-i / 40));
      c.stroke();
    }, { repeat: false });
    g.add(mesh(new THREE.PlaneGeometry(3.3, 1.65), paper(board, { roughness: 0.9 }), -0.1, 1.95, -4.13));
    g.add(
      make((add) => {
        shell(add, { tone: "#b9c4b6", dado: "#3d5a50", rail: "#2a4038", floor: ["#c9ccc0", "#a7ada2"], ceiling: "#dfe2d6" });
        add("gloss", box(3.46, 1.81, 0.05, 0.02), WOOD, -0.1, 1.95, -4.17);
        add("gloss", box(3.3, 0.04, 0.12, 0.01), WOOD, -0.1, 1.08, -4.08);
        for (const [x, c] of [[-0.9, CREAM], [-0.6, "#ffd98a"], [0.3, "#9fe0c8"]]) add("matt", drum(0.012, 0.09, 8).rotateZ(Math.PI / 2), c, x, 1.11, -4.06);
        // the table with the land on it
        add("gloss", box(3.1, 0.07, 1.25, 0.02), WOOD, -0.05, 0.8, -2.55);
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add("gloss", box(0.08, 0.78, 0.08, 0.01), WOOD, -0.05 + a * 1.42, 0.39, -2.55 + b * 0.52);
        add("matt", box(2.9, 0.04, 1.08, 0.015), "#6f7f4a", -0.05, 0.85, -2.55);
        add("matt", box(2.9, 0.006, 0.12, 0), "#4a4a48", -0.05, 0.873, -2.2);
        // solar panels
        for (let i = 0; i < 3; i++) {
          add("gloss", box(0.24, 0.012, 0.2, 0.003), "#16345c", 0.28 + i * 0.3, 0.98, -2.86, 0.7);
          for (let k = -1; k < 2; k++) add("metal", box(0.004, 0.014, 0.2, 0), STEEL, 0.28 + i * 0.3 + k * 0.06, 0.981, -2.86, 0.7);
          add("metal", rod(V(0.28 + i * 0.3, 0.87, -2.88), V(0.28 + i * 0.3, 0.98, -2.86), 0.01), STEEL);
        }
        // the factory
        add("matt", box(0.62, 0.24, 0.36, 0), "#c98a70", 0.72, 0.99, -2.42);
        const tri = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.2, 0), new THREE.Vector2(0, 0.12)]);
        for (let i = 0; i < 3; i++) add("matt", new THREE.ExtrudeGeometry(tri, { depth: 0.36, bevelEnabled: false }), "#a3492e", 0.42 + i * 0.205, 1.11, -2.6);
        add("matt", drum(0.035, 0.42, 14, 0.028), "#8f4a36", 1.12, 1.08, -2.5);
        // a battery, homes, and the wires that join them
        for (let i = 0; i < 3; i++) add("gloss", drum(0.05, 0.2, 18), "#2f8d86", -0.06 + i * 0.13, 0.97, -2.36), add("metal", drum(0.02, 0.03, 12), BRASS, -0.06 + i * 0.13, 1.085, -2.36);
        for (const [x, z] of [[-0.62, -2.4], [-0.9, -2.52], [-1.2, -2.38]]) add("matt", box(0.18, 0.14, 0.16, 0), "#efe8d6", x, 0.94, z), add("matt", new THREE.ConeGeometry(0.15, 0.1, 4).rotateY(Math.PI / 4), "#a3492e", x, 1.06, z);
        for (const p of [[-1.05, -2.85], [-0.45, -2.85]]) add("matt", rod(V(p[0], 0.87, p[1]), V(p[0], 1.48, p[1]), 0.014, 10), CREAM), add("gloss", lying(0.024, 0.09, 12), CREAM, p[0], 1.48, p[1] + 0.03);
        add("matt", tube([V(-1.05, 0.9, -2.8), V(-0.4, 0.89, -2.68), V(0.07, 1.09, -2.36), V(0.45, 1.0, -2.5)], 0.007, 40, 5), "#e0a93a");
        add("matt", tube([V(-0.9, 1.0, -2.44), V(-0.5, 0.95, -2.5), V(-0.06, 1.09, -2.36)], 0.007, 30, 5), "#e0a93a");
        // glassware on a shelf, a stool
        add("gloss", box(0.24, 0.04, 1.6, 0.01), WOOD, -2.5, 1.5, -2.4);
        for (let i = 0; i < 4; i++) add("glass", lathe([[0.07, 0], [0.09, 0.03], [0.03, 0.16], [0.03, 0.24]], 18), "#fff", -2.48, 1.52, -1.8 - i * 0.36), add("gloss", drum(0.075, 0.06, 18, 0.055), [RED, TEAL, "#d9a92e", "#5a4a8a"][i], -2.48, 1.56, -1.8 - i * 0.36);
        add("gloss", drum(0.17, 0.05, 22), "#7c1f1a", 0.95, 0.6, -1.45);
        for (let i = 0; i < 3; i++) add("metal", rod(V(0.95 + Math.cos(i * 2.1) * 0.2, 0, -1.45 + Math.sin(i * 2.1) * 0.2), V(0.95, 0.58, -1.45), 0.013), STEEL);
        pendant(g, add, -0.05, 2.35, -2.2, "#24403c");
      }),
    );
    const rotors = [[-1.05, 1.1], [-0.45, 1.5]].map(([x, v]) => {
      const k = make((add) => {
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          add("matt", lathe([[0.004, 0.02], [0.022, 0.08], [0.012, 0.22], [0.002, 0.3]], 8).scale(1, 1, 0.3), CREAM, 0, 0, 0, 0, 0, a);
        }
        add("gloss", new THREE.SphereGeometry(0.025, 12, 8), RED);
      });
      k.position.set(x, 1.48, -2.76);
      g.add(k);
      return [k, v];
    });
    const lit = [[0.52, 0.99], [0.72, 0.99], [0.92, 0.99]].map(([x, y]) => {
      const o = mesh(new THREE.PlaneGeometry(0.12, 0.08), glow("#000"), x, y, -2.238);
      g.add(o);
      return o.material.color;
    });
    const homes = [[-0.62, -2.318], [-0.9, -2.438], [-1.2, -2.298]].map(([x, z]) => {
      const o = mesh(new THREE.PlaneGeometry(0.05, 0.05), glow("#000"), x, 0.94, z);
      g.add(o);
      return o.material.color;
    });
    return (t) => {
      for (const [k, v] of rotors) k.rotation.z = -t * v * (1.2 + 0.4 * Math.sin(t * 0.3));
      lit.forEach((c, i) => c.set("#ffd27a").multiplyScalar(Math.sin(t * 0.6 + i * 1.4) > -0.3 ? 2 : 0.15));
      homes.forEach((c, i) => c.set("#ffc463").multiplyScalar(Math.sin(t * 0.45 + i * 2.2) > -0.1 ? 2 : 0.15));
    };
  },

  // a lecture hall, seen from the back
  inpt(g) {
    const board = paint(1024, 384, (c) => {
      c.fillStyle = "#1c3630";
      c.fillRect(0, 0, 1024, 384);
      c.strokeStyle = "#efeadb";
      c.lineWidth = 6;
      // a little network
      const at = [3, 4, 4, 2].map((n, i) => Array.from({ length: n }, (_, k) => [130 + i * 130, 192 + (k - (n - 1) / 2) * 78]));
      c.globalAlpha = 0.5;
      at.slice(1).forEach((b, i) => at[i].forEach((p) => b.forEach((q) => (c.beginPath(), c.moveTo(...p), c.lineTo(...q), c.stroke()))));
      c.globalAlpha = 1;
      at.flat().forEach(([x, y], i) => (c.beginPath(), c.arc(x, y, 21, 0, 7), (c.fillStyle = i % 3 ? "#1c3630" : "#ffd98a"), c.fill(), c.stroke()));
      c.beginPath();
      c.moveTo(660, 60);
      c.lineTo(660, 320);
      c.lineTo(960, 320);
      c.stroke();
      c.strokeStyle = "#ff9d7a";
      c.beginPath();
      for (let i = 0; i < 70; i++) c.lineTo(668 + i * 4, 300 - 210 / (1 + Math.exp(-(i - 35) / 6)));
      c.stroke();
    }, { repeat: false });
    g.add(mesh(new THREE.PlaneGeometry(4.2, 1.58), paper(board, { roughness: 0.9 }), 0, 2.3, -5.9));
    g.add(
      make((add) => {
        shell(add, { w: 6.4, h: 4.4, d: 6, tone: "#cdb98e", dado: "#5a3018", floor: ["#a88a5c", "#8d6f46"], ceiling: "#e6dcc2", tile: 0.6 });
        add("gloss", box(4.36, 1.74, 0.06, 0.02), WOOD, 0, 2.3, -5.95);
        desk(add, 1.4, -4.9, 1.3, 0.6);
        for (let i = 0; i < 4; i++) {
          const z = -1.5 - i * 0.85;
          for (const s of [-1, 1]) {
            add("gloss", box(2.2, 0.05, 0.36, 0.015), WOOD, s * 1.75, 0.78, z);
            add("gloss", box(2.2, 0.42, 0.04, 0.01), "#7a4726", s * 1.75, 0.55, z - 0.17);
            add("gloss", box(2.2, 0.05, 0.28, 0.015), "#7a4726", s * 1.75, 0.45, z + 0.4);
            for (const e of [-1, 0.95]) add("metal", box(0.04, 0.76, 0.3, 0.008), "#2a3331", s * 1.75 + e, 0.38, z);
            for (let k = 0; k < 2; k++) add("matt", box(0.26, 0.03, 0.2, 0), (i + k) % 2 ? RED : "#f3ead2", s * 1.75 - 0.5 + k * 0.9, 0.82, z, 0, 0.2 * (k - 0.5));
          }
        }
        pendant(g, add, -1.2, 3, -3, "#24403c", 4.4);
        pendant(g, add, 1.2, 3, -3, "#24403c", 4.4);
      }),
    );
    return () => {};
  },
};

// Two leaves on their hinges, the clearing plate, the room, and the light that falls out on the pavement.
export function entrance(id, w, h, colour, { pavement = true } = {}) {
  const root = new THREE.Group();
  const plate = mesh(new THREE.PlaneGeometry(w, h), PLATE, 0, h / 2, 0.012);
  plate.renderOrder = -2;
  root.add(plate);
  const panel = new THREE.Color(colour).lerp(new THREE.Color("#000"), 0.32);
  const lw = w / 2 - 0.008;
  const leaves = [-1, 1].map((s) => {
    const hinge = make((add) => {
      const x = -s * (lw / 2);
      add("gloss", box(lw, h - 0.02, 0.06, 0.012), colour, x, h / 2);
      for (const f of [1, -1])
        for (const [y0, y1] of [[0.07, 0.36], [0.42, 0.93]]) {
          const ph = (y1 - y0) * h;
          const y = y0 * h + ph / 2;
          add("gloss", box(lw - 0.2, ph, 0.02, 0.008), panel, x, y, f * 0.027);
          add("gloss", box(lw - 0.3, ph - 0.1, 0.028, 0.012), colour, x, y, f * 0.032);
        }
      const hx = -s * (lw - 0.075);
      for (const f of [1, -1]) {
        add("metal", box(0.05, 0.3, 0.014, 0.006), BRASS, hx, h * 0.39, f * 0.036);
        add("metal", new THREE.SphereGeometry(0.036, 16, 12), BRASS, hx, h * 0.39 + 0.03, f * 0.085);
        add("metal", lying(0.012, 0.06, 10), BRASS, hx, h * 0.39 + 0.03, f * 0.05);
        add("metal", box(lw - 0.1, 0.17, 0.008, 0.003), BRASS, x, 0.12, f * 0.034);
      }
      if (s > 0) add("metal", box(0.26, 0.07, 0.014, 0.006), BRASS, x, h * 0.4, 0.05);
    });
    hinge.position.set((s * w) / 2, 0, -0.035);
    root.add(hinge);
    return [hinge, s];
  });
  const room = new THREE.Group();
  let step = null;
  room.visible = false;
  root.add(room);
  const first = (o) => {
    if (!o.isMesh || o === plate) return;
    o.renderOrder = -4;
    o.castShadow = false;
    if (!o.material.transparent) return;
    o.material = clear;
    o.renderOrder = -3;
  };
  root.traverse(first);
  spill ??= paint(128, 128, (c) => {
    const f = c.createLinearGradient(0, 128, 0, 0);
    f.addColorStop(0, "#fff");
    f.addColorStop(1, "#000");
    c.fillStyle = "#000";
    c.fillRect(0, 0, 128, 128);
    c.filter = "blur(7px)";
    c.fillStyle = f;
    c.beginPath();
    c.moveTo(44, 132);
    c.lineTo(84, 132);
    c.lineTo(116, 8);
    c.lineTo(12, 8);
    c.fill();
  }, { repeat: false });
  // canvas up is away from the door
  const beam = mesh(new THREE.PlaneGeometry(w * 3, 3.4).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: spill, color: "#ffc27a", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 0, -0.1, 1.95);
  root.add(beam);
  const door = {
    root,
    open: 0,
    // the room is built when there is time for it, or at the latest when the door opens
    furnish() {
      if (step) return false;
      step = ROOMS[id](room);
      room.traverse(first);
      return true;
    },
    // how far the leaves stand open, 0 to 1
    set(k, t, dim = 1) {
      this.open = k;
      if (k) this.furnish();
      for (const [hinge, s] of leaves) hinge.rotation.y = -s * k * 1.72;
      room.visible = k > 0.004;
      beam.material.opacity = Math.min(1, k * 1.6) * 0.42 * dim;
      beam.visible = pavement && room.visible;
      if (room.visible) step(t);
    },
  };
  return door;
}
