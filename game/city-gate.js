// The old-city gate at the end of the boulevard. Its star gains a piece for every case, its eight lanterns a light
// for every souvenir. Also the flags.
import * as THREE from "three";
import { BOX, CYL, PLANE, lettering, mat4 } from "./city-kit.js";
import { arch, lanterns } from "./city-life.js";
import { TILES, heart, outline, piece } from "./star.js";

export const GATE = -149.5;
const KERB = 0.16;
const WALL = "#cd9a66";
const PALE = "#efe2c4";
const shapeOf = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, -y)));

export function makeGate({ root, batch, pool, floorPool, block, things, neons }) {
  const D = 1.5;
  const lantern = lanterns(batch);
  const slab = (key, shape, depth, m, colour, ...uv) => batch.add(key, new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 30 }), m, colour, ...uv);
  const at = (x, y, z, w, h, d, key, colour, ...uv) => batch.add(key, BOX, mat4(x, y + h / 2, GATE + z, w, h, d), colour, ...uv);

  /* ---- the great arch, and a small one over each pavement ---- */
  const R = 5;
  const TALL = 8.2;
  const H = 11.2;
  const W = 12.3;
  slab("plaster", arch(W, H, R * 2, TALL), D, mat4(0, 0, GATE - D / 2), WALL);
  for (const s of [-1, 1]) {
    slab("plaster", arch(3.3, 7, 2.7, 3.9), D - 0.3, mat4(s * 7.5, KERB, GATE - D / 2 + 0.15), WALL);
    // the pavement goes on under it
    for (const e of [-1, 1]) {
      const z = e * (D / 2 - 0.1);
      slab("zellige", arch(3.2, 4.75, 2.86, 4), 0.05, mat4(s * 7.5, KERB, GATE + z + (e > 0 ? 0 : -0.05)), 0xffffff, "world", 0.9);
      at(s * 7.5, KERB + 4.75, z, 3.3, 0.14, 0.3, "smooth", PALE);
      at(s * 7.5, KERB + 5.05, z, 2.5, 0.95, 0.14, "smooth", PALE);
      at(s * 7.5, KERB + 5.15, z, 2.3, 0.75, 0.2, "zellige", 0xffffff, "world", 0.6);
    }
  }
  // the tower that ends it on the left; on the right it meets the lab
  at(-10.35, 0, 0, 2.5, 8.6, D + 0.5, "plaster", WALL);
  for (const e of [-1, 1]) at(-10.35, 5.4, e * (D / 2 + 0.24), 1.4, 1.9, 0.12, "zellige", 0xffffff, "world", 0.7);

  for (const e of [-1, 1]) {
    const z = GATE + (e * D) / 2;
    const face = (d) => (e > 0 ? 0 : -d);
    // tiles over the arch, a pale line round them, and voussoirs in two colours
    slab("zellige", arch(W - 1.1, 9.05, R * 2 + 0.7, TALL + 0.35), 0.05, mat4(0, 0, z + face(0.05)), 0xffffff, "world", 1.7);
    for (const s of [-1, 1]) at(s * (W / 2 - 0.3), 0.9, e * (D / 2 + 0.05), 0.34, 8.4, 0.16, "smooth", PALE);
    at(0, 9.05, e * (D / 2 + 0.05), W - 0.26, 0.24, 0.2, "smooth", PALE);
    const N = 25;
    const A = Math.PI + 1.06;
    for (let k = 0; k < N; k++) {
      const a0 = -0.53 + (k / N) * A + 0.008;
      const a1 = -0.53 + ((k + 1) / N) * A - 0.008;
      const s = new THREE.Shape();
      s.absarc(0, 0, R + 0.62, a0, a1, false);
      s.absarc(0, 0, R - 0.02, a1, a0, true);
      batch.add("smooth", new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 3 }), mat4(0, TALL - R, z + face(0.16)), k % 2 ? "#b2492c" : PALE);
    }
    // the frieze: the name of the city, on both sides of the star
    at(0, 9.36, e * (D / 2 + 0.02), W - 0.5, 1.56, 0.1, "smooth", "#123c3e");
    for (const [text, x, font, h] of [["الدار البيضاء", -3.5, "600 110px 'Reem Kufi', sans-serif", 1.5], ["CASABLANCA", 3.5, "400 120px 'League Gothic', Impact, sans-serif", 1.15]]) {
      const { map, aspect } = lettering(text, { font, colour: "#ffdf9c", halo: 0.25, space: text === "CASABLANCA" ? 9 : 0 });
      const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
      const sign = new THREE.Mesh(PLANE, mat);
      sign.scale.set(h * aspect, h, 1);
      sign.position.set(x, 10.14, z + e * 0.09);
      sign.rotation.y = e > 0 ? 0 : Math.PI;
      sign.renderOrder = 2;
      root.add(sign);
      neons.push({ mat, base: 1.5, flicker: 0, seed: 1 });
    }
    // light from below, on the tiles and on the towers
    for (const s of [-1, 1]) pool(mat4(s * 5.6, 5, z + e * 0.2, 5.4, 11, 1, 0, e > 0 ? 0 : Math.PI, 0), "#ffb866", 0.62);
    pool(mat4(0, 9.6, z + e * 0.2, 15, 5, 1, 0, e > 0 ? 0 : Math.PI, 0), "#ffcf8a", 0.4);
    floorPool(-7.4, GATE + e * 1.6, 4.6, 5, "#ffb866", 0.5);
    floorPool(7.4, GATE + e * 1.6, 4.6, 5, "#ffb866", 0.5);
  }
  // a roof of green tiles, and steps along the top of the lower walls
  at(0, 10.98, 0, W + 0.3, 0.26, D + 0.5, "smooth", PALE);
  for (const e of [-1, 1]) for (let i = 0; i < 39; i++) batch.add("glaze", CYL, mat4(-W / 2 + 0.05 + i * 0.32, 11.52, GATE + e * 0.52, 0.145, 1.24, 0.145, e * 1.06), i % 2 ? "#1f7a58" : "#17664a");
  batch.add("glaze", CYL, mat4(0, 11.84, GATE, 0.16, W + 0.5, 0.16, 0, 0, Math.PI / 2), "#1f7a58");
  const step = (x, y, k = 1) => {
    at(x, y, 0, 0.62 * k, 0.34, 0.5, "plaster", WALL);
    at(x, y + 0.34, 0, 0.36 * k, 0.28, 0.5, "plaster", WALL);
  };
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) step(s * (6.55 + i * 0.78), KERB + 7);
  for (let i = 0; i < 3; i++) step(-11.15 + i * 0.8, 8.6);

  /* ---- what can be walked into ---- */
  for (const s of [-1, 1]) {
    block(s * 4.3, s * 6.25, GATE - D / 2, GATE + D / 2);
    block(s * 8.7, s * 9.4, GATE - D / 2, GATE + D / 2);
  }
  block(-9, -11.7, GATE - 1.1, GATE + 1.1);
  things.push({ kind: "gate", at: [0, 0, GATE], size: [18.6, 12, D] });

  /* ---- the star: eight pieces on each side ---- */
  const S = 1.02;
  const parts = [...TILES.map((_, i) => piece(i, S, 0.04)), heart(S)].map((pts) => new THREE.ShapeGeometry(shapeOf(pts)));
  const pos = [];
  const col = [];
  const from = [];
  const count = { n: 0 };
  for (const g of parts) {
    const flat = g.toNonIndexed().attributes.position;
    from.push([count.n, flat.count]);
    for (let i = 0; i < flat.count; i++) {
      pos.push(flat.getX(i), flat.getY(i), 0);
      col.push(0, 0, 0);
    }
    count.n += flat.count;
  }
  const star = new THREE.BufferGeometry();
  star.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  star.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  const tint = new THREE.Color();
  const dye = (i, colour, k) => {
    tint.set(colour).multiplyScalar(k);
    const [a, n] = from[i];
    for (let v = a; v < a + n; v++) star.attributes.color.setXYZ(v, tint.r, tint.g, tint.b);
    star.attributes.color.needsUpdate = true;
  };
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (const e of [-1, 1]) {
    batch.add("metal", new THREE.ExtrudeGeometry(shapeOf(outline(S * 1.16)), { depth: 0.12, bevelEnabled: false }), mat4(0, 10.14, GATE + e * (D / 2 + 0.05) + (e > 0 ? 0 : -0.12)), "#d8a03c");
    const m = new THREE.Mesh(star, mat);
    m.position.set(0, 10.14, GATE + e * (D / 2 + 0.185));
    m.rotation.y = e > 0 ? 0 : Math.PI;
    root.add(m);
  }

  /* ---- eight lanterns in the arch, dark until something is found ---- */
  const GLASS = ["#ffb347", "#ff6a3a", "#4fd0b8", "#ffd27a", "#d9486a", "#5aa7e8", "#ffb347", "#7fd06a"];
  const panes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.56, 0.4, 0.74, 8), new THREE.MeshBasicMaterial(), 8);
  const spots = Array.from({ length: 8 }, (_, i) => {
    const x = (i - 3.5) * 1.02;
    const top = TALL - R + Math.sqrt(R * R - x * x);
    const y = top - 1.15 - (i % 2 ? 0.45 : 0);
    lantern(x, y, GATE, 0.46, null, top - y - 0.46);
    panes.setMatrixAt(i, mat4(x, y + 0.03, GATE, 0.46, 0.46, 0.46));
    return x;
  });
  panes.frustumCulled = false;
  root.add(panes);
  const glow = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  glow.rotation.x = -Math.PI / 2;
  glow.scale.set(9.4, 9, 1);
  glow.position.set(0, 0.034, GATE);
  root.add(glow);

  // laid: which of the eight cases are open; found: how many souvenirs
  const progress = (laid, found) => {
    TILES.forEach((c, i) => dye(i, laid[i] ? c : "#22383a", laid[i] ? 2.1 : 0.5));
    dye(8, "#ffe9b8", laid.every(Boolean) ? 2.6 : 0.25);
    spots.forEach((_, i) => panes.setColorAt(i, tint.set(i < found ? GLASS[i] : "#2b2620").multiplyScalar(i < found ? 2.4 : 0.6)));
    panes.instanceColor.needsUpdate = true;
    glow.visible = found > 0;
    glow.material.color.set("#ffb866").multiplyScalar(found * 0.085);
  };
  progress(Array(8).fill(false), 0);
  return { progress, glow };
}

/* ---- flags: red, with the green five-pointed star drawn in one line ---- */
export function makeFlags({ root, batch, moving, things }) {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#c1272d";
  g.fillRect(0, 0, 384, 256);
  g.strokeStyle = "#006233";
  g.lineWidth = 13;
  g.lineJoin = "miter";
  g.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i * 4 * Math.PI) / 5;
    g.lineTo(192 + Math.sin(a) * 66, 134 - Math.cos(a) * 66);
  }
  g.closePath();
  g.stroke();
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.85, side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.16 });
  const time = { value: 0 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.time = time;
    s.vertexShader = `uniform float time;\n${s.vertexShader}`
      .replace("#include <common>", `#include <common>
        vec2 wave(vec2 p, float k){ float a = p.x * 4.6 - time * 4.2 + k; return vec2(sin(a) * .13 + sin(a * 1.9 + p.y * 2.) * .04, cos(a) * .598 + cos(a * 1.9 + p.y * 2.) * .35) * smoothstep(0., .5, p.x); }`)
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n vec2 wv = wave(position.xy, instanceMatrix[3].z); objectNormal = normalize(vec3(-wv.y, 0., 1.));")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed.z += wv.x; transformed.y -= position.x * position.x * .1;");
  };
  // hoist at x = 0, 1.5 long and 1 high
  const cloth = new THREE.PlaneGeometry(1.5, 1, 18, 4).translate(0.75, -0.5, 0);
  // [foot of the pole, its tip, scale, which way the wind takes it]
  const poles = [
    [[-9, 7.4, -8.4], [-7.35, 9.3, -8.4], 0.95, 0.35],
    [[-9, 7.4, -15.2], [-7.35, 9.3, -15.2], 0.95, 0.35],
    [[9, 6.6, -90.6], [7.3, 8.5, -90.6], 0.95, Math.PI - 0.35],
    [[-10.35, 8.6, GATE], [-10.35, 13, GATE], 1.5, 0.3],
    [[8.6, 7.8, GATE], [8.6, 13, GATE], 1.5, 0.3],
  ];
  const flags = new THREE.InstancedMesh(cloth, mat, poles.length);
  poles.forEach(([a, b, s, yaw], i) => {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const d = B.clone().sub(A);
    const m = new THREE.Matrix4().compose(A.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(0.035, d.length(), 0.035));
    batch.add("metal", CYL, m, "#cfd2ca");
    batch.add("metal", new THREE.SphereGeometry(0.07, 10, 7), mat4(...b), "#d8a03c");
    flags.setMatrixAt(i, mat4(b[0], b[1] - 0.08, b[2], s, s, s, 0, yaw, 0));
    things.push({ kind: "flag", at: [b[0] + Math.cos(yaw) * s * 0.75, b[1] - 1.2 * s, b[2]], size: [1.5 * s, 1.1 * s, 0.4] });
  });
  flags.frustumCulled = false;
  root.add(flags);
  moving.push((t, s) => (time.value = s?.calm ? 0.8 : t));
}
