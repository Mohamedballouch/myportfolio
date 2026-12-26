// What stands in each project's window: eight objects, one per case, each about what the project does.
// They are made of real parts, front and back, because the visitor can pick them up and turn them over.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { paint, rand } from "./city-kit.js";

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const BRASS = "#c9973a";
const STEEL = "#b4b6b0";
const BLACK = "#17171a";
const CREAM = "#efe3c6";
const RED = "#b9301f";
const TEAL = "#1a6f6c";
const WOOD = "#6a3b1f";

/* ---- shapes ---- */
const box = (w, h, d, r = 0.02) => (r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d));
// the outline may run up or down; the outside always faces out
const lathe = (pts, n = 28) => new THREE.LatheGeometry((pts[0][1] > pts.at(-1)[1] ? [...pts].reverse() : pts).map(([x, y]) => new THREE.Vector2(x, y)), n);
const drum = (r, h, n = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);
const lying = (r, h, n = 24, r2 = r) => drum(r, h, n, r2).rotateX(Math.PI / 2); // round side to the street
const tube = (pts, r, n = 24, sides = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, sides);
const plate = (shape, d, bevel = 0.008, n = 24) => new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: n });
const rod = (a, b, r, n = 6) => {
  const d = b.clone().sub(a);
  return drum(r, d.length(), n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1), d.clone().normalize())).translate(...a.clone().add(b).multiplyScalar(0.5));
};
// a soft body through a stack of rounded slices: [height, half width, half depth, shift back]
const loft = (slices, n = 44, e = 4) => {
  const p = [];
  const ix = [];
  for (const [y, w, d, z = 0] of slices)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const k = (Math.abs(c) ** e + Math.abs(s) ** e) ** (-1 / e);
      p.push(c * k * w, y, s * k * d + z);
    }
  for (let j = 0; j < slices.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i;
      const b = j * n + ((i + 1) % n);
      ix.push(a, a + n, b, b, a + n, b + n);
    }
  const top = p.length / 3;
  const [y, , , z = 0] = slices.at(-1);
  p.push(0, y, z);
  for (let i = 0; i < n; i++) ix.push(top - n + i, top, top - n + ((i + 1) % n));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
};

/* ---- materials: few of them, so that everything of one kind is drawn at once ---- */
let mats = null;
const materials = () =>
  (mats ??= {
    matt: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }),
    gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.17 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.9 }),
    glass: new THREE.MeshStandardMaterial({ color: "#e4f4ee", roughness: 0.03, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }),
  });
const paper = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.8, side: THREE.DoubleSide, ...o });
const glow = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });

// Parts are collected by material and joined into one mesh each.
class Parts {
  constructor() {
    this.by = {};
  }
  add(mat, geo, colour, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
    g.clearGroups();
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
    const c = new THREE.Color(colour);
    const a = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i);
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    (this.by[mat] ??= []).push(g);
    return this;
  }
  into(group) {
    for (const [mat, list] of Object.entries(this.by)) {
      const o = new THREE.Mesh(mergeGeometries(list), materials()[mat]);
      o.castShadow = mat !== "glass";
      o.receiveShadow = true;
      group.add(o);
    }
    return group;
  }
}
const make = (fill) => {
  const p = new Parts();
  fill((...a) => p.add(...a));
  return p.into(new THREE.Group());
};
const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  return o;
};

const magnifier = (R) =>
  make((add) => {
    add("metal", new THREE.TorusGeometry(R, R * 0.1, 10, 44), BRASS);
    add("metal", new THREE.TorusGeometry(R * 0.93, R * 0.05, 8, 44), "#8a6424");
    add("glass", new THREE.SphereGeometry(R * 2.4, 28, 6, 0, Math.PI * 2, 0, Math.asin(0.93 / 2.4)).rotateX(Math.PI / 2).translate(0, 0, -R * 2.21), "#fff");
    const s = Math.SQRT1_2;
    add("metal", lathe([[0.001, 0], [0.12, 0], [0.13, 0.05], [0.1, 0.1], [0.1, 0.34], [0.14, 0.38], [0.001, 0.4]].map(([a, b]) => [a * R, b * R]), 16), BRASS, s * R * 1.4, -s * R * 1.4, 0, 0, 0, Math.PI / 4);
    add("gloss", lathe([[0.001, 0], [0.11, 0.02], [0.16, 0.2], [0.13, 0.55], [0.15, 1], [0.12, 1.25], [0.1, 1.3]].map(([a, b]) => [a * R, b * R]), 18), "#4a2413", s * R * 2.65, -s * R * 2.65, 0, 0, 0, Math.PI / 4);
  });

/* ---- the label on the back ---- */
export function label(w = 1.1, h = 0.5) {
  const map = paint(660, Math.round((660 * h) / w), () => {}, { repeat: false });
  const o = mesh(new THREE.PlaneGeometry(w, h), paper(map, { side: THREE.FrontSide }));
  o.rotation.y = Math.PI;
  const write = ({ made, tools }) => {
    const c = map.image;
    const g = c.getContext("2d");
    const { width: W, height: H } = c;
    g.fillStyle = "#e7cf9a";
    g.fillRect(0, 0, W, H);
    const r = rand(5);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(110,70,20,${r() * 0.09})`;
      g.fillRect(r() * W, r() * H, 1 + r() * 26, 1);
    }
    g.strokeStyle = "#a33a22";
    g.lineWidth = 5;
    g.strokeRect(15, 15, W - 30, H - 30);
    g.fillStyle = "#a33a22";
    g.textBaseline = "alphabetic";
    g.font = "400 44px 'League Gothic', Impact, sans-serif";
    g.fillText(made, 38, 66);
    g.fillStyle = "#2a1c10";
    // as large as fits: the tools, broken over lines
    for (let size = 74; size > 26; size -= 4) {
      g.font = `400 ${size}px 'League Gothic', Impact, sans-serif`;
      const lines = [""];
      tools.forEach((t, i) => {
        const word = t + (i < tools.length - 1 ? "," : "");
        const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
        if (g.measureText(next).width < W - 76) lines[lines.length - 1] = next;
        else lines.push(word);
      });
      if (lines.length * size * 1.08 > H - 104 || lines.some((l) => g.measureText(l).width > W - 76)) continue;
      lines.forEach((l, i) => g.fillText(l, 38, 72 + size * (0.98 + i * 1.08)));
      break;
    }
    map.needsUpdate = true;
  };
  return { mesh: o, write };
}

/* ---- the eight objects. Each gives its parts, where its label goes, and how it moves ---- */
export const THINGS = {
  // a film projector: hours of video that can be searched
  archive(g) {
    g.add(
      make((add) => {
        add("matt", box(1.5, 0.09, 0.52, 0.03), BLACK, 0.06, 0.075);
        for (const x of [-0.6, 0.72]) for (const z of [-0.2, 0.2]) add("matt", drum(0.045, 0.05, 12), "#0c0c0d", x, 0.025, z);
        add("gloss", box(1.3, 0.66, 0.38, 0.07), "#28504b", 0.1, 0.45);
        add("gloss", box(0.44, 0.46, 0.34, 0.06), "#28504b", 0.48, 0.9);
        add("metal", box(0.5, 0.05, 0.4, 0.02), STEEL, 0.48, 1.15);
        add("metal", box(1.32, 0.025, 0.392, 0.01), STEEL, 0.1, 0.7);
        for (let i = 0; i < 6; i++) add("matt", box(0.28, 0.022, 0.02, 0), "#0b1413", 0.48, 0.79 + i * 0.05, 0.165);
        // the lens
        add("metal", drum(0.13, 0.18).rotateZ(Math.PI / 2), STEEL, -0.62, 0.52, 0.04);
        add("gloss", drum(0.17, 0.2).rotateZ(Math.PI / 2), BLACK, -0.78, 0.52, 0.04);
        add("metal", drum(0.178, 0.03).rotateZ(Math.PI / 2), BRASS, -0.86, 0.52, 0.04);
        add("gloss", drum(0.15, 0.12).rotateZ(Math.PI / 2), BLACK, -0.92, 0.52, 0.04);
        // arms, rollers, knobs
        add("metal", rod(V(-0.28, 0.72, -0.02), V(-0.5, 1.5, -0.02), 0.035, 10), STEEL);
        add("metal", rod(V(0.6, 1.1, -0.04), V(0.82, 1.42, -0.04), 0.035, 10), STEEL);
        for (const [x, y, r] of [[-0.4, 0.62, 0.06], [-0.4, 0.38, 0.06], [-0.12, 0.6, 0.045], [0.2, 0.42, 0.045]]) add("metal", lying(r, 0.12, 18), BRASS, x, y, 0.24), add("matt", lying(r * 0.55, 0.14, 12), BLACK, x, y, 0.24);
        for (const [x, y, r] of [[0.08, 0.27, 0.075], [0.62, 0.35, 0.1]]) add("gloss", lying(r, 0.07, 14), BLACK, x, y, 0.22), add("metal", lying(r * 0.5, 0.085, 14), BRASS, x, y, 0.22);
        // the film
        const way = [[-0.93, 1.42], [-0.46, 0.63], [-0.46, 0.38], [-0.4, 0.32], [-0.1, 0.56], [0.2, 0.37], [0.68, 0.72], [1.12, 1.22]];
        for (let i = 1; i < way.length; i++) {
          const [a, b] = [way[i - 1], way[i]];
          add("gloss", new THREE.BoxGeometry(Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.01, 0.006, 0.075), "#3a2016", (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.25, 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]));
        }
      }),
    );
    const reel = (R, x, y, wound) => {
      const s = new THREE.Shape().absarc(0, 0, R, 0, Math.PI * 2);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const h = new THREE.Path();
        h.absarc(Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.6, R * 0.235, 0, Math.PI * 2);
        s.holes.push(h);
      }
      const k = make((add) => {
        const side = plate(s, 0.012, 0.007, 20);
        add("metal", side, STEEL, 0, 0, 0.06);
        add("metal", side, "#8f918a", 0, 0, -0.075);
        for (let i = 0; i < 7; i++) add("gloss", lying(R * wound * (1 - i * 0.004), 0.013, 40), i % 2 ? "#3d2218" : "#2a1610", 0, 0, -0.05 + i * 0.015);
        add("metal", lying(R * 0.16, 0.18, 20), BRASS);
        add("matt", box(R * 0.12, R * 0.12, 0.2, 0), BLACK);
        add("matt", box(R * 0.42, R * 0.15, 0.004, 0), CREAM, 0, -R * 0.27, 0.083);
      });
      k.position.set(x, y, 0.2);
      g.add(k);
      return k;
    };
    const a = reel(0.47, -0.5, 1.5, 0.86);
    const b = reel(0.4, 0.82, 1.42, 0.5);
    // the light thins out as it leaves the lens
    const cone = new THREE.CylinderGeometry(0.11, 0.24, 0.5, 28, 1, true).rotateZ(-Math.PI / 2);
    cone.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: cone.attributes.position.count * 3 }, (_, i) => (cone.attributes.position.getX(Math.floor(i / 3)) > 0 ? 1 : 0)), 3));
    const beam = mesh(cone, new THREE.MeshBasicMaterial({ color: "#ffe2a0", vertexColors: true, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), -1.235, 0.52, 0.04);
    const lamp = mesh(new THREE.CircleGeometry(0.115, 24).rotateY(-Math.PI / 2), glow("#ffe7b0", 2), -0.985, 0.52, 0.04);
    g.add(beam, lamp);
    return {
      back: [0.1, 0.44, -0.2, 1.1, 0.48],
      step(t) {
        a.rotation.z = t * 1.3;
        b.rotation.z = t * 1.6;
        beam.material.opacity = 0.24 + 0.05 * Math.sin(t * 23) * Math.sin(t * 7.1);
      },
    };
  },

  // a chart on a stand, a glass that reads it, and the words that come out below
  chart(g) {
    const hs = [0.34, 0.6, 0.46, 0.84, 0.7, 1.1];
    const at = (i) => -0.84 + i * 0.33;
    g.add(
      make((add) => {
        add("gloss", box(2.4, 0.16, 0.52, 0.03), WOOD, 0, 0.08);
        add("metal", box(2.42, 0.02, 0.54, 0.008), BRASS, 0, 0.165);
        add("gloss", box(2.2, 1.62, 0.07, 0.02), WOOD, 0, 1.02, -0.14);
        add("matt", box(2.04, 1.46, 0.02, 0), "#f3e9cf", 0, 1.02, -0.1);
        for (let i = 0; i < 6; i++) add("matt", new THREE.BoxGeometry(1.92, 0.008, 0.004), "#b9a883", 0, 0.42 + i * 0.24, -0.088);
        for (let i = 0; i < 7; i++) add("matt", new THREE.BoxGeometry(0.006, 1.3, 0.004), "#d3c5a2", at(i) - 0.165, 1.03, -0.088);
        const line = hs.map((h, i) => V(at(i), 0.3 + h + 0.18, 0.02));
        add("metal", tube(line, 0.014, 60, 8), BRASS);
        for (const p of line) add("metal", new THREE.SphereGeometry(0.036, 14, 10), BRASS, ...p);
        for (const s of [-1, 1]) add("gloss", rod(V(s * 0.7, 0.14, -0.24), V(s * 0.7, 1.5, -0.18), 0.03, 8), WOOD);
        add("metal", box(0.62, 0.09, 0.12, 0.02), STEEL, -0.62, 0.21, 0.2);
      }),
    );
    const bars = hs.map((h, i) => {
      const b = make((add) => add("gloss", box(0.22, 1, 0.13, 0.02), i === 5 ? RED : TEAL, 0, 0.5));
      b.position.set(at(i), 0.18, -0.01);
      g.add(b);
      return b;
    });
    const words = paint(128, 512, (c) => {
      c.fillStyle = "#f6eeda";
      c.fillRect(0, 0, 128, 512);
      const r = rand(8);
      c.fillStyle = "#3a332b";
      for (let y = 14; y < 505; y += 23) for (let x = 14; x < 104; ) {
        const w = 8 + r() * 22;
        c.fillRect(x, y, Math.min(w, 114 - x), 7);
        x += w + 7;
      }
    });
    const strip = new THREE.PlaneGeometry(0.5, 0.62, 1, 14).rotateX(-Math.PI / 2);
    for (let i = 0, p = strip.attributes.position; i < p.count; i++) {
      const k = (p.getZ(i) + 0.31) / 0.62; // out of the slot, over the edge, and curling up
      p.setXYZ(i, p.getX(i), 0.27 + 0.05 * Math.sin(k * 3) - 0.24 * k * k, 0.2 + 0.33 * Math.sin(k * 1.9));
    }
    strip.computeVertexNormals();
    const tape = paper(words);
    words.repeat.set(1, 0.42);
    g.add(mesh(strip, tape, -0.62));
    const l = magnifier(0.3);
    g.add(l);
    return {
      back: [0, 1.05, -0.24, 1.3, 0.62],
      step(t) {
        bars.forEach((b, i) => (b.scale.y = hs[i] * (0.94 + 0.06 * Math.sin(t * 1.6 + i))));
        const k = (Math.sin(t * 0.5) + 1) / 2;
        const i = Math.min(4, Math.floor(k * 5));
        const f = k * 5 - i;
        l.position.set(at(0) + k * 5 * 0.33, 0.48 + hs[i] + (hs[i + 1] - hs[i]) * f, 0.2);
        l.rotation.z = Math.sin(t * 0.8) * 0.08;
        words.offset.y = t * 0.02;
      },
    };
  },

  // a telephone nobody is holding, and its plug pulled out: a customer about to leave
  churn(g) {
    const DIAL = [0, 0.335, 0.275, -0.72];
    g.add(
      make((add) => {
        add("gloss", loft([[0.03, 0.62, 0.48], [0.06, 0.65, 0.51], [0.11, 0.65, 0.51], [0.15, 0.61, 0.47], [0.24, 0.55, 0.42, -0.02], [0.36, 0.47, 0.33, -0.07], [0.48, 0.42, 0.25, -0.12], [0.58, 0.4, 0.2, -0.14], [0.66, 0.41, 0.17, -0.14], [0.69, 0.39, 0.15, -0.14]]), BLACK);
        add("metal", loft([[0.105, 0.656, 0.516], [0.13, 0.65, 0.51]]), BRASS);
        for (const x of [-0.45, 0.45]) for (const z of [-0.32, 0.32]) add("matt", drum(0.05, 0.05, 12), "#0a0a0b", x, 0.02, z);
        for (const s of [-1, 1]) {
          add("metal", box(0.09, 0.06, 0.3, 0.02), STEEL, s * 0.3, 0.71, -0.14);
          for (const z of [-0.27, -0.01]) add("metal", rod(V(s * 0.3, 0.71, z), V(s * 0.36, 0.86, z * 1.15), 0.022, 10), STEEL);
        }
        // the cord to the wall, and the plug beside it
        add("matt", tube([V(0.3, 0.08, -0.44), V(0.7, 0.03, -0.3), V(0.86, 0.025, 0.02), V(1.12, 0.025, -0.1), V(1.16, 0.03, 0.16), V(0.94, 0.05, 0.25)], 0.02, 50, 8), "#3a2016");
        add("gloss", box(0.17, 0.09, 0.13, 0.03), CREAM, 0.86, 0.06, 0.28, 0, 0.35);
        for (const s of [-1, 1]) add("metal", drum(0.012, 0.11, 8).rotateZ(Math.PI / 2), BRASS, 0.74 + s * 0.012, 0.06, 0.32 + s * 0.034, 0, 0.35);
      }),
    );
    const face = paint(256, 256, (c) => {
      c.fillStyle = CREAM;
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = "#1a1a1a";
      c.font = "700 27px 'Archivo', sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      for (let i = 0; i < 10; i++) {
        const a = -0.85 - i * 0.485;
        c.fillText(String((i + 1) % 10), 128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86);
      }
    }, { repeat: false });
    const dial = new THREE.Group();
    dial.position.set(DIAL[0], DIAL[1], DIAL[2]);
    dial.rotation.x = DIAL[3];
    const wheelShape = new THREE.Shape().absarc(0, 0, 0.27, 0, Math.PI * 2);
    for (let i = 0; i < 10; i++) {
      const a = 0.85 + i * 0.485;
      const h = new THREE.Path();
      h.absarc(Math.cos(a) * 0.182, Math.sin(a) * 0.182, 0.039, 0, Math.PI * 2);
      wheelShape.holes.push(h);
    }
    const wheel = make((add) => {
      add("metal", plate(wheelShape, 0.008, 0.005, 14), STEEL, 0, 0, 0.055);
      add("metal", lying(0.09, 0.03, 24), BRASS, 0, 0, 0.07);
      add("matt", lying(0.07, 0.032, 24), CREAM, 0, 0, 0.071);
    });
    dial.add(
      make((add) => {
        add("gloss", lying(0.33, 0.12, 36, 0.29), BLACK, 0, 0, -0.03);
        add("metal", new THREE.TorusGeometry(0.283, 0.012, 8, 40), STEEL, 0, 0, 0.035);
        add("metal", box(0.02, 0.1, 0.05, 0.006), STEEL, 0.255, -0.11, 0.075, 0, 0, 0.9);
      }),
      mesh(new THREE.CircleGeometry(0.27, 36), paper(face), 0, 0, 0.034),
      wheel,
    );
    const hand = make((add) => {
      const n = 26;
      const curve = Array.from({ length: n }, (_, i) => {
        const k = (i / (n - 1)) * 2 - 1;
        return V(k * 0.56, 0.11 * (1 - k * k), 0);
      });
      add("gloss", tube(curve, 0.07, 30, 14), BLACK);
      for (const s of [-1, 1]) {
        add("gloss", lathe([[0.001, 0.14], [0.08, 0.13], [0.12, 0.06], [0.17, -0.04], [0.175, -0.09], [0.15, -0.11], [0.001, -0.115]], 28), BLACK, s * 0.56, -0.01, 0, 0, 0, s * 0.16);
        add("metal", lathe([[0.176, -0.052], [0.182, -0.062], [0.176, -0.072]], 28), BRASS, s * 0.56, -0.01, 0, 0, 0, s * 0.16);
      }
      // the curly cord
      const path = new THREE.CatmullRomCurve3([V(-0.6, -0.1, 0), V(-0.86, -0.42, 0.06), V(-1.02, -0.78, 0.1), V(-0.82, -0.84, 0.12), V(-0.6, -0.76, 0.04)]);
      const turns = [];
      for (let i = 0; i <= 300; i++) {
        const p = path.getPoint(i / 300);
        const a = (i / 300) * Math.PI * 2 * 30;
        turns.push(V(p.x + Math.cos(a) * 0.045, p.y + Math.cos(a) * 0.012, p.z + Math.sin(a) * 0.045));
      }
      add("gloss", tube(turns, 0.013, 300, 5), "#241510");
    });
    g.add(dial, hand);
    return {
      back: [0, 0.33, -0.445, 0.8, 0.36, 0.36],
      step(t) {
        const r = t % 3.4 < 1.1 ? 1 : 0;
        hand.position.set(0, 0.93 + r * (0.02 + Math.abs(Math.sin(t * 30)) * 0.03), -0.14);
        hand.rotation.z = r * Math.sin(t * 44) * 0.03;
        const d = t % 7;
        wheel.rotation.z = d > 4 && d < 6.4 ? -2.6 * Math.sin(((d - 4) / 2.4) * Math.PI) : 0;
      },
    };
  },

  // an instant camera and the posts it has collected, hung up to dry
  "social-data"(g) {
    g.add(
      make((add) => {
        add("gloss", box(2.5, 0.08, 0.54, 0.02), WOOD, 0, 0.04);
        for (const s of [-1, 1]) {
          add("metal", rod(V(s * 1.18, 0.06, -0.1), V(s * 1.18, 2.02, -0.1), 0.02, 10), BRASS);
          add("metal", new THREE.SphereGeometry(0.04, 14, 10), BRASS, s * 1.18, 2.04, -0.1);
        }
        add("matt", tube([V(-1.18, 1.98, -0.1), V(-0.5, 1.9, -0.1), V(0, 1.88, -0.1), V(0.5, 1.9, -0.1), V(1.18, 1.98, -0.1)], 0.007, 30, 5), "#cfc3a4");
        // the camera
        add("gloss", loft([[0.1, 0.6, 0.24], [0.12, 0.62, 0.26], [0.4, 0.62, 0.26], [0.44, 0.62, 0.25, -0.01], [0.5, 0.6, 0.22, -0.04], [0.98, 0.56, 0.17, -0.08], [1.02, 0.53, 0.14, -0.08]], 48, 8), "#e9dcc0");
        add("gloss", box(1.26, 0.05, 0.54, 0.02), BLACK, 0, 0.42, -0.005);
        add("matt", box(0.86, 0.035, 0.02, 0), "#070707", 0, 0.25, 0.258);
        add("metal", box(0.92, 0.016, 0.05, 0.005), STEEL, 0, 0.222, 0.265);
        add("gloss", lying(0.24, 0.1, 36), BLACK, 0, 0.74, 0.12);
        add("metal", lying(0.245, 0.02, 36), STEEL, 0, 0.74, 0.16);
        add("gloss", lying(0.2, 0.12, 36, 0.16), BLACK, 0, 0.74, 0.2);
        add("matt", lying(0.115, 0.015, 28), "#0a1520", 0, 0.74, 0.258);
        add("glass", new THREE.SphereGeometry(0.16, 22, 8, 0, Math.PI * 2, 0, 0.85).rotateX(Math.PI / 2), "#fff", 0, 0.74, 0.145);
        add("metal", box(0.22, 0.15, 0.05, 0.02), STEEL, -0.38, 0.86, 0.075);
        for (let i = 0; i < 5; i++) add("gloss", box(0.18, 0.016, 0.02, 0.005), "#fffbe9", -0.38, 0.81 + i * 0.025, 0.1);
        add("gloss", box(0.15, 0.12, 0.05, 0.015), "#0b1518", 0.38, 0.87, 0.075);
        add("gloss", lying(0.05, 0.06, 20), RED, 0.42, 0.62, 0.13);
        add("gloss", drum(0.05, 0.04, 18), RED, 0.4, 1.02, -0.08);
      }),
    );
    // little pictures of what a post carries: a like, a comment, a film, a photo
    const draw = [
      (c) => (c.beginPath(), c.moveTo(64, 98), c.bezierCurveTo(4, 56, 28, 22, 64, 48), c.bezierCurveTo(100, 22, 124, 56, 64, 98), c.fill()),
      (c) => (c.beginPath(), c.roundRect(22, 28, 84, 54, 14), c.moveTo(40, 80), c.lineTo(38, 104), c.lineTo(64, 80), c.fill()),
      (c) => (c.beginPath(), c.moveTo(44, 28), c.lineTo(100, 64), c.lineTo(44, 100), c.fill()),
      (c) => (c.beginPath(), c.arc(88, 38, 13, 0, 7), c.moveTo(8, 104), c.lineTo(46, 50), c.lineTo(72, 84), c.lineTo(88, 66), c.lineTo(120, 104), c.fill()),
    ];
    const look = [[RED, CREAM], [TEAL, CREAM], ["#231c18", "#e7b23c"], ["#d99a2b", "#7c2417"]];
    const prints = look.map(([ground, ink], i) =>
      paper(
        paint(160, 190, (c) => {
          c.fillStyle = "#fbf7ea";
          c.fillRect(0, 0, 160, 190);
          c.fillStyle = ground;
          c.fillRect(12, 12, 136, 136);
          c.translate(16, 14);
          c.fillStyle = ink;
          draw[i](c);
        }, { repeat: false }),
      ),
    );
    const card = new THREE.PlaneGeometry(0.4, 0.475);
    const hung = [-0.84, -0.3, 0.27, 0.82].map((x, i) => {
      const k = new THREE.Group();
      k.position.set(x, 1.9 + x * x * 0.08, -0.1);
      k.add(mesh(card, prints[i], 0, -0.24, 0.012), make((add) => add("matt", box(0.03, 0.1, 0.035, 0.008), "#c99a5c", 0, -0.01, 0.01)));
      g.add(k);
      return k;
    });
    const fresh = mesh(new THREE.PlaneGeometry(0.8, 0.8).rotateX(-Math.PI / 2 + 0.1), prints[0], 0, 0.2, 0.3);
    fresh.scale.set(0.9, 1, 0.5);
    g.add(fresh);
    return {
      back: [0, 0.68, -0.29, 0.98, 0.46, 0.09],
      step(t) {
        hung.forEach((k, i) => (k.rotation.z = Math.sin(t * 1.1 + i * 1.7) * 0.05));
        const n = Math.floor(t / 5);
        const k = Math.min(1, (t % 5) / 1.6);
        fresh.material = prints[n % 4];
        fresh.position.z = 0.08 + 0.22 * k;
        fresh.position.y = 0.232 - 0.02 * k;
      },
    };
  },

  // a post office sorter: thousands of texts falling into their themes
  bertopic(g) {
    const cs = ["#c9b27c", RED, TEAL, CREAM];
    const X = (c) => -0.87 + c * 0.58;
    const Y = (r) => 0.13 + r * 0.6;
    const which = [1, 1, 2, 2, 1, 3, 3, 2, 3, 0, 0, 0];
    const letter = (add, c, x, y, z, rz, ry = 0) => {
      add("matt", box(0.42, 0.29, 0.016, 0), c, x, y, z, 0, ry, rz);
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, ry, rz)).setPosition(x, y, z);
      const on = (w, h, px, py, colour) => {
        const p = V(px, py, 0.0095).applyMatrix4(m);
        add("matt", new THREE.PlaneGeometry(w, h), colour, p.x, p.y, p.z, 0, ry, rz);
      };
      on(0.06, 0.075, 0.155, 0.085, c === RED ? CREAM : "#a33a22");
      for (let i = 0; i < 3; i++) on(0.17 - i * 0.03, 0.012, 0.0, -0.01 - i * 0.035, c === CREAM || c === "#c9b27c" ? "#5b4a36" : "#f0e4c8");
    };
    g.add(
      make((add) => {
        const r = rand(14);
        for (const s of [-1, 1]) add("gloss", box(0.07, 2, 0.5, 0.015), WOOD, s * 1.2, 1.02);
        add("gloss", box(2.56, 0.09, 0.56, 0.02), WOOD, 0, 2.02);
        add("gloss", box(2.52, 0.09, 0.54, 0.02), WOOD, 0, 0.05);
        add("matt", box(2.4, 1.95, 0.04, 0), "#4a2814", 0, 1.02, -0.22);
        for (let i = 1; i < 3; i++) add("gloss", box(2.34, 0.045, 0.46, 0.01), "#7a4726", 0, Y(i) - 0.025);
        for (let i = 1; i < 4; i++) add("gloss", box(0.04, 1.86, 0.46, 0.01), "#7a4726", -1.16 + i * 0.58, 1.02);
        for (let q = 0; q < 3; q++)
          for (let c = 0; c < 4; c++) {
            add("metal", box(0.24, 0.075, 0.012, 0.004), BRASS, X(c), Y(q) - 0.025, 0.235);
            add("matt", new THREE.PlaneGeometry(0.19, 0.045), CREAM, X(c), Y(q) - 0.025, 0.2425);
            const n = 3 + Math.floor(r() * 3);
            for (let k = 0; k < n; k++) letter(add, cs[which[q * 4 + c]], X(c) + (r() - 0.5) * 0.05, Y(q) + 0.16 + r() * 0.03, 0.12 - k * 0.055, (r() - 0.5) * 0.18);
          }
      }),
    );
    const flying = cs.map((c) => {
      const o = make((add) => letter(add, c, 0, 0, 0, 0));
      g.add(o);
      return o;
    });
    return {
      back: [0, 1.05, -0.25, 1.3, 0.62],
      step(t) {
        const n = Math.floor(t / 2.6);
        const slot = (n * 7 + 3) % 12;
        const k = Math.min(1, (t % 2.6) / 2);
        const e = k * k * (3 - 2 * k);
        flying.forEach((o, i) => (o.visible = i === which[slot] && k < 1));
        const o = flying[which[slot]];
        o.position.set(X(slot % 4) * e, 0.2 + (Y(Math.floor(slot / 4)) + 0.17 - 0.2) * e, 0.42 - 0.26 * e * e);
        o.rotation.set(0.5 * (1 - e), 0.9 * (1 - e), 0.5 * Math.sin(k * 6) * (1 - e));
      },
    };
  },

  // a great bulb, its line across the country, and the houses that switch on one after another
  electricity(g) {
    const GLASS = [[0.13, 0], [0.14, 0.08], [0.17, 0.18], [0.27, 0.34], [0.38, 0.52], [0.425, 0.7], [0.4, 0.88], [0.3, 1.03], [0.15, 1.12], [0.001, 1.145]];
    const HOUSES = [-0.98, -0.74, -0.46, 0.44, 0.7, 0.97];
    g.add(
      make((add) => {
        add("gloss", box(2.44, 0.42, 0.5, 0.03), WOOD, 0, 0.21);
        add("metal", box(2.46, 0.025, 0.52, 0.01), BRASS, 0, 0.41);
        add("gloss", lathe([[0.001, 0.3], [0.3, 0.3], [0.32, 0.27], [0.27, 0.12], [0.3, 0]], 32), BLACK, 0, 0.42);
        const screw = [[0.001, 0.26], [0.13, 0.26]];
        for (let i = 0; i < 6; i++) screw.push([0.165, 0.235 - i * 0.04], [0.145, 0.215 - i * 0.04]);
        add("metal", lathe(screw, 30), BRASS, 0, 0.7);
        add("glass", lathe(GLASS, 40), "#fff", 0, 0.95);
        add("glass", lathe([[0.1, 0], [0.05, 0.14], [0.03, 0.4], [0.001, 0.42]], 16), "#fff", 0, 0.95);
        for (const s of [-1, 1]) add("metal", tube([V(s * 0.03, 1.0), V(s * 0.05, 1.3), V(s * 0.2, 1.62)], 0.007, 14, 5), STEEL);
        // two pylons and the line between them
        const S = "#8d948f";
        const legs = (x) => {
          const Y = [0.42, 0.78, 1.1, 1.36, 1.58, 1.95];
          const R = [0.17, 0.12, 0.085, 0.06, 0.045, 0.012];
          const p = (i, a) => V(x + (a % 3 ? 1 : -1) * R[i], Y[i], -0.1 + (a > 1 ? 1 : -1) * R[i] * 0.9);
          for (let i = 0; i < 5; i++)
            for (let a = 0; a < 4; a++) {
              add("metal", rod(p(i, a), p(i + 1, a), 0.009, 5), S);
              add("metal", rod(p(i, a), p(i + 1, (a + 1) % 4), 0.005, 4), S);
              add("metal", rod(p(i, a), p(i, (a + 1) % 4), 0.005, 4), S);
            }
          for (const [y, w] of [[1.36, 0.25], [1.58, 0.19]])
            for (const s of [-1, 1]) {
              add("metal", rod(V(x, y, -0.1), V(x + s * w, y, -0.1), 0.01, 5), S);
              add("metal", rod(V(x, y + 0.12, -0.1), V(x + s * w, y, -0.1), 0.006, 4), S);
              for (let i = 0; i < 3; i++) add("gloss", lathe([[0.001, 0.012], [0.024, 0], [0.001, -0.004]], 10), TEAL, x + s * w, y - 0.03 - i * 0.022, -0.1);
            }
        };
        legs(-0.86);
        legs(0.86);
        for (const [y, w] of [[1.27, 0.25], [1.49, 0.19]])
          for (const s of [-1, 1]) add("matt", tube([V(-0.86 + s * w, y, -0.1), V(-0.4 + s * w * 0.4, y - 0.11, -0.16), V(0.4 + s * w * 0.4, y - 0.11, -0.16), V(0.86 + s * w, y, -0.1)], 0.005, 26, 4), "#1b1d1d");
        HOUSES.forEach((x, i) => {
          const h = 0.14 + ((i * 5) % 3) * 0.05;
          add("matt", box(0.18, h, 0.16, 0), i % 2 ? "#e9e2d0" : "#d9cfb8", x, 0.42 + h / 2, 0.13);
          add("matt", box(0.2, 0.018, 0.18, 0), "#f4eedd", x, 0.425 + h, 0.13);
          add("matt", box(0.05, 0.05, 0.05, 0), "#c9bea4", x + 0.04, 0.45 + h, 0.1);
        });
        add("gloss", lying(0.09, 0.04, 24), BLACK, 0, 0.21, 0.26);
        add("metal", box(0.03, 0.1, 0.05, 0.01), BRASS, 0, 0.225, 0.29, -0.4);
      }),
    );
    const hot = glow("#ffb347", 5);
    const coil = [];
    for (let i = 0; i <= 160; i++) {
      const k = i / 160;
      const a = k * Math.PI * 2 * 20;
      coil.push(V(-0.2 + k * 0.4, 1.62 + 0.05 * Math.sin(k * Math.PI) + Math.cos(a) * 0.02, Math.sin(a) * 0.02));
    }
    g.add(mesh(tube(coil, 0.007, 200, 4), hot));
    const halo = paint(128, 128, (c) => {
      const f = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      f.addColorStop(0, "#fff");
      f.addColorStop(0.35, "#6a6a6a");
      f.addColorStop(1, "#000");
      c.fillStyle = f;
      c.fillRect(0, 0, 128, 128);
    }, { repeat: false });
    const air = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: "#ff9a3a", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    air.position.set(0, 1.63, 0);
    air.scale.setScalar(1.15);
    g.add(air);
    const lit = HOUSES.map((x, i) => {
      const h = 0.14 + ((i * 5) % 3) * 0.05;
      const k = new THREE.Mesh(mergeGeometries([-0.045, 0.045].map((dx) => new THREE.PlaneGeometry(0.035, 0.05).translate(dx, 0, 0))), glow("#000"));
      k.position.set(x, 0.42 + h * 0.62, 0.2115);
      g.add(k);
      return k.material.color;
    });
    return {
      back: [0, 0.21, -0.255, 1.5, 0.36],
      step(t) {
        // evening comes round every twelve seconds, and the bulb works harder for every house
        const need = 0.5 - 0.5 * Math.cos((t / 12) * Math.PI * 2);
        lit.forEach((c, i) => c.set(need > (((i * 5) % 6) + 0.6) / 7 ? "#ffc463" : "#1c2226").multiplyScalar(need > (((i * 5) % 6) + 0.6) / 7 ? 2.2 : 1));
        const p = 0.45 + 0.55 * need;
        hot.color.set("#ffa63c").multiplyScalar(1.5 + p * 4.5);
        air.material.opacity = 0.25 + p * 0.55;
      },
    };
  },

  // contracts, and one line in them found, marked and tied back to its page
  "insurance-rag"(g) {
    const books = [[0.23, "#6b1f1a", 0.02], [0.17, "#1c4a47", -0.05], [0.25, "#3a2416", 0.03], [0.15, "#7a5a1e", -0.03], [0.2, "#23303f", 0.06]];
    const tabs = [];
    g.add(
      make((add) => {
        add("gloss", box(2.5, 0.07, 0.56, 0.02), WOOD, 0, 0.035);
        let y = 0.07;
        books.forEach(([h, c, turn], i) => {
          const x = -0.62 + (i % 2) * 0.03;
          const put = (mat, geo, colour, dx, dy, dz) => {
            const p = V(dx, 0, dz).applyAxisAngle(V(0, 1), turn);
            add(mat, geo, colour, x + p.x, y + dy, p.z, 0, turn);
          };
          put("matt", box(0.98, h - 0.045, 0.42, 0), "#e6d8b4", 0, h / 2, -0.015);
          for (const k of [0.012, h - 0.012]) put("matt", box(1.04, 0.024, 0.48, 0.008), c, 0, k, 0);
          // the spine, with its raised bands and gilt
          put("matt", new THREE.CylinderGeometry(h / 2, h / 2, 1.04, 14, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).scale(1, 1, 0.45), c, 0, h / 2, 0.235);
          for (const bx of [-0.4, -0.2, 0.2, 0.4]) put("metal", new THREE.CylinderGeometry(h / 2 + 0.004, h / 2 + 0.004, 0.018, 14, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).scale(1, 1, 0.47), BRASS, bx, h / 2, 0.236);
          put("matt", box(0.26, h * 0.5, 0.012, 0), "#e9dcb8", 0, h / 2, 0.236 + h * 0.225);
          if (i % 2 === 0) {
            const col = [RED, "#d9a92e", TEAL][i / 2];
            put("matt", box(0.12, 0.006, 0.07, 0), col, 0.54, h * 0.55, 0.05);
            tabs.push([V(x + 0.6, y + h * 0.55, 0.05), col]);
          }
          y += h;
        });
        add("gloss", lathe([[0.001, 0.34], [0.05, 0.33], [0.07, 0.27], [0.035, 0.18], [0.04, 0.09], [0.11, 0.07], [0.11, 0]], 24), "#4a2413", -0.72, y, 0);
        add("metal", drum(0.115, 0.035, 24), BRASS, -0.72, y + 0.018);
        // the stand
        add("gloss", box(1.0, 1.38, 0.05, 0.015), WOOD, 0.66, 0.82, -0.1, -0.1);
        add("gloss", box(1.0, 0.06, 0.16, 0.015), WOOD, 0.66, 0.15, 0.02);
        add("gloss", rod(V(0.66, 0.06, -0.26), V(0.66, 0.56, -0.13), 0.03, 8), WOOD);
        for (const s of [-1, 1]) add("metal", box(0.05, 0.12, 0.05, 0.01), BRASS, 0.66 + s * 0.3, 1.46, -0.13, -0.1);
        // from the marked line back to the pages it came from
        for (const [p, c] of tabs) add("matt", tube([p, V(0.08, p.y + 0.02, 0.16), V(0.26, 1.0, 0.0)], 0.007, 24, 5), c), add("metal", new THREE.SphereGeometry(0.018, 10, 8), BRASS, ...p);
        add("metal", new THREE.SphereGeometry(0.026, 12, 10), RED, 0.27, 1.01, -0.04);
      }),
    );
    const page = paint(360, 512, (c) => {
      c.fillStyle = "#fbf4e0";
      c.fillRect(0, 0, 360, 512);
      const r = rand(3);
      c.fillStyle = "#3b3128";
      c.fillRect(34, 34, 190, 17);
      for (let i = 0; i < 17; i++) {
        const gap = i % 6 === 5;
        for (let x = 34; x < (gap ? 190 : 322); ) {
          const w = Math.min(12 + r() * 40, 326 - x);
          c.fillRect(x, 80 + i * 21, w, 7);
          x += w + 8;
        }
      }
      c.fillStyle = "#a3271a";
      c.beginPath();
      for (let i = 0; i < 40; i++) c.lineTo(286 + Math.cos(i * 0.157) * (27 + (i % 2) * 4), 462 + Math.sin(i * 0.157) * (27 + (i % 2) * 4));
      c.fill();
      c.strokeStyle = "#6e1710";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(286, 462, 17, 0, 7);
      c.stroke();
    }, { repeat: false });
    const sheet = new THREE.Group();
    sheet.position.set(0.66, 0.84, -0.066);
    sheet.rotation.x = -0.1;
    const mark = mesh(new THREE.PlaneGeometry(0.76, 0.052), new THREE.MeshBasicMaterial({ color: "#ffce1f", transparent: true, opacity: 0.55, depthWrite: false }), 0, 0.157, 0.006);
    sheet.add(mesh(new THREE.PlaneGeometry(0.86, 1.22), paper(page)), mark);
    g.add(sheet);
    const l = magnifier(0.24);
    g.add(l);
    return {
      back: [0.66, 0.92, -0.15, 0.92, 0.6, -0.1],
      step(t) {
        const k = (t % 9) / 9;
        // read down the page, stop at the line that matters
        const y = k < 0.55 ? 1.25 - (k / 0.55) * 0.24 : 1.01;
        l.position.set(k < 0.55 ? 0.66 + Math.sin(k * 40) * 0.2 : 0.66 + Math.min(1, (k - 0.55) / 0.3) * 0.24 - 0.0, y, 0.16);
        const m = Math.max(0.001, Math.min(1, (k - 0.55) / 0.3));
        mark.scale.x = m;
        mark.position.x = -0.38 + 0.38 * m;
      },
    };
  },

  // a switchboard: every call goes to the one who can answer it
  agents(g) {
    const N = 8;
    const X = (i) => -0.84 + i * 0.24;
    const Y = [0.98, 1.16, 1.34];
    const lines = [[0, 2, 1, RED], [2, 5, 0, "#d9a92e"], [4, 3, 2, "#2f8d86"], [6, 7, 1, CREAM]]; // plug, column, row
    g.add(
      make((add) => {
        add("gloss", box(2.3, 1.62, 0.26, 0.03), WOOD, 0, 0.83, -0.13);
        add("gloss", box(2.4, 0.07, 0.36, 0.02), "#7a4726", 0, 1.66, -0.1);
        add("gloss", box(2.36, 0.1, 0.62, 0.02), "#7a4726", 0, 0.62, 0.03);
        add("gloss", box(2.3, 0.58, 0.4, 0.02), WOOD, 0, 0.29, -0.06);
        for (const s of [-1, 1]) add("matt", box(0.94, 0.38, 0.02, 0.008), "#4a2814", s * 0.54, 0.3, 0.145);
        add("gloss", box(2.08, 0.8, 0.02, 0.008), "#131416", 0, 1.21, 0.005);
        for (const s of [-1, 1]) for (const y of [0.86, 1.56]) add("metal", lying(0.016, 0.012, 8), BRASS, s * 0.99, y, 0.018);
        for (let i = 0; i < N; i++) {
          for (const y of Y) add("metal", new THREE.TorusGeometry(0.036, 0.011, 7, 18), BRASS, X(i), y, 0.018), add("matt", new THREE.CircleGeometry(0.03, 14), "#000", X(i), y, 0.0165);
          add("metal", new THREE.TorusGeometry(0.034, 0.009, 7, 18), STEEL, X(i), 1.5, 0.02);
          add("matt", new THREE.PlaneGeometry(0.17, 0.045), CREAM, X(i), 0.885, 0.0165);
          add("metal", drum(0.03, 0.03, 14), BRASS, X(i), 0.68, 0.12);
        }
        const plug = (x, y, z, c, rx) => {
          add("metal", drum(0.012, 0.09, 8), BRASS, x, y, z, rx);
        };
        for (const [p, c, r, colour] of lines) {
          const a = V(X(p), 0.7, 0.12);
          const b = V(X(c), Y[r], 0.03);
          plug(b.x, b.y, 0.04, colour, Math.PI / 2);
          add("gloss", lying(0.026, 0.11, 12), colour, b.x, b.y, 0.12);
          add("matt", tube([a, V(a.x, 0.86, 0.17), V((a.x + b.x) / 2, 0.92 + r * 0.05, 0.3), V(b.x, b.y - 0.03, 0.24), V(b.x, b.y, 0.17)], 0.014, 40, 7), colour);
        }
        for (let i = 0; i < N; i++) if (!lines.some(([p]) => p === i)) add("gloss", drum(0.026, 0.1, 12), "#2a2a2c", X(i), 0.74, 0.12), add("metal", drum(0.011, 0.08, 8), BRASS, X(i), 0.83, 0.12);
        // the bells
        for (const s of [-1, 1]) add("metal", rod(V(s * 1.02, 1.68, -0.1), V(s * 1.02, 2.16, -0.1), 0.02, 10), BRASS);
        add("metal", rod(V(-1.08, 2.14, -0.1), V(1.08, 2.14, -0.1), 0.022, 10), BRASS);
      }),
    );
    const bells = [-0.72, -0.24, 0.24, 0.72].map((x) => {
      const k = make((add) => {
        add("metal", lathe([[0.012, 0], [0.012, -0.06], [0.05, -0.07], [0.085, -0.12], [0.1, -0.22], [0.12, -0.28], [0.155, -0.32], [0.15, -0.33], [0.11, -0.29], [0.08, -0.14], [0.001, -0.1]], 28), "#d8a23a");
        add("metal", new THREE.SphereGeometry(0.03, 12, 8), "#5a4020", 0, -0.32);
        add("metal", rod(V(0, -0.12), V(0, -0.32), 0.006, 6), "#5a4020");
      });
      k.position.set(x, 2.13, -0.1);
      g.add(k);
      return k;
    });
    const bead = new THREE.SphereGeometry(0.026, 12, 8);
    const lamps = Array.from({ length: N }, (_, i) => {
      const o = mesh(bead, glow("#000"), X(i), 1.5, 0.022);
      g.add(o);
      return o.material.color;
    });
    return {
      back: [0, 1.0, -0.27, 1.4, 0.7],
      step(t) {
        const n = Math.floor(t / 1.6);
        const now = lines[n % 4];
        lamps.forEach((c, i) => (i === now[1] ? c.set("#ffb03a").multiplyScalar(t % 0.4 < 0.26 ? 2 : 0.8) : lines.some((l) => l[1] === i) ? c.set("#6fd8a6").multiplyScalar(1.3) : c.set("#3a2a1c")));
        bells.forEach((b, i) => (b.rotation.z = i === n % 4 ? Math.sin(t * 24) * 0.24 * Math.max(0, 1 - (t % 1.6)) : 0));
      },
    };
  },
};
