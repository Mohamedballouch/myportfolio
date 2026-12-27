// Shapes, materials and joining, for everything that is made of real parts: the objects in the windows,
// the doors and the rooms behind them.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
export const BRASS = "#c9973a";
export const STEEL = "#b4b6b0";
export const BLACK = "#17171a";
export const CREAM = "#efe3c6";
export const RED = "#b9301f";
export const TEAL = "#1a6f6c";
export const WOOD = "#6a3b1f";

/* ---- shapes ---- */
export const box = (w, h, d, r = 0.02) => (r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d));
// the outline may run up or down; the outside always faces out
export const lathe = (pts, n = 28) => new THREE.LatheGeometry((pts[0][1] > pts.at(-1)[1] ? [...pts].reverse() : pts).map(([x, y]) => new THREE.Vector2(x, y)), n);
export const drum = (r, h, n = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);
export const lying = (r, h, n = 24, r2 = r) => drum(r, h, n, r2).rotateX(Math.PI / 2); // round side to the street
export const tube = (pts, r, n = 24, sides = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, sides);
export const plate = (shape, d, bevel = 0.008, n = 24) => new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: n });
export const rod = (a, b, r, n = 6) => {
  const d = b.clone().sub(a);
  return drum(r, d.length(), n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1), d.clone().normalize())).translate(...a.clone().add(b).multiplyScalar(0.5));
};
// a soft body through a stack of rounded slices: [height, half width, half depth, shift back]
export const loft = (slices, n = 44, e = 4) => {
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
export const paper = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.8, side: THREE.DoubleSide, ...o });
export const glow = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });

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
export const make = (fill) => {
  const p = new Parts();
  fill((...a) => p.add(...a));
  return p.into(new THREE.Group());
};
export const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  return o;
};

export const magnifier = (R) =>
  make((add) => {
    add("metal", new THREE.TorusGeometry(R, R * 0.1, 10, 44), BRASS);
    add("metal", new THREE.TorusGeometry(R * 0.93, R * 0.05, 8, 44), "#8a6424");
    add("glass", new THREE.SphereGeometry(R * 2.4, 28, 6, 0, Math.PI * 2, 0, Math.asin(0.93 / 2.4)).rotateX(Math.PI / 2).translate(0, 0, -R * 2.21), "#fff");
    const s = Math.SQRT1_2;
    add("metal", lathe([[0.001, 0], [0.12, 0], [0.13, 0.05], [0.1, 0.1], [0.1, 0.34], [0.14, 0.38], [0.001, 0.4]].map(([a, b]) => [a * R, b * R]), 16), BRASS, s * R * 1.4, -s * R * 1.4, 0, 0, 0, Math.PI / 4);
    add("gloss", lathe([[0.001, 0], [0.11, 0.02], [0.16, 0.2], [0.13, 0.55], [0.15, 1], [0.12, 1.25], [0.1, 1.3]].map(([a, b]) => [a * R, b * R]), 18), "#4a2413", s * R * 2.65, -s * R * 2.65, 0, 0, 0, Math.PI / 4);
  });
