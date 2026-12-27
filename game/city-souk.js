// The souk before the gate and the traders along the boulevard: rugs, tea, slippers, tagines, spices, lanterns,
// and the water seller with his bell.
import * as THREE from "three";
import { BOX, CYL, PLANE, mat4, paint, rand } from "./city-kit.js";
import { BUSH, lanterns } from "./city-life.js";
import { cloth, part } from "./city-people.js";
import { cup, glass, halfHalf, lamp, mintTea, pair, slipper, spice, tagine, teapot, tile } from "./city-goods.js";

const KERB = 0.16;
const pick = (r, a) => a[Math.floor(r() * a.length)];
const lathe = (pts, n = 20) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);

/* ---- rugs: four kinds, all with a fringe ---- */
const rug = (kind) =>
  paint(256, 448, (g, w, h) => {
    const r = rand(kind * 31 + 5);
    const F = 16;
    const lozenge = (x, y, a, b) => {
      g.beginPath();
      g.moveTo(x, y - b);
      g.lineTo(x + a, y);
      g.lineTo(x, y + b);
      g.lineTo(x - a, y);
      g.closePath();
    };
    // the letter yaz, the free man, as weavers draw it
    const yaz = (x, y, s) => {
      g.beginPath();
      g.moveTo(x, y - s);
      g.lineTo(x, y + s);
      for (const e of [-1, 1]) {
        g.moveTo(x - s * 0.62, y + e * s);
        g.quadraticCurveTo(x, y + e * s * 0.1, x + s * 0.62, y + e * s);
      }
      g.stroke();
    };
    const [ground, a, b, c] = [["#eadfc8", "#2a2320", "#2a2320", "#7a5a3c"], ["#8f2a20", "#e9c98c", "#1d2f45", "#d9702c"], ["#1f4a78", "#efe0bd", "#c94a2c", "#e3a63a"], ["#c9702a", "#f3e2bb", "#6a1f2a", "#1f5a56"]][kind % 4];
    g.fillStyle = ground;
    g.fillRect(0, F, w, h - F * 2);
    if (kind % 4 === 0) {
      // from the Middle Atlas: ivory wool and loose dark diamonds
      g.strokeStyle = a;
      g.lineWidth = 5;
      for (let y = -1; y < 6; y++) for (let x = -1; x < 4; x++) {
        lozenge(42 + x * 86 + (r() - 0.5) * 8, 56 + y * 86 + (r() - 0.5) * 8, 43, 43);
        g.stroke();
      }
      g.lineWidth = 4;
      for (let y = 0; y < 5; y++) yaz(128 + (y % 2 ? 43 : -43), 56 + y * 86, 13);
    } else {
      for (let y = F + 10; y < h - F - 12; ) {
        const t = 12 + Math.floor(r() * 26);
        if (y > h * 0.36 && y < h * 0.4) {
          // the big middle field
          g.fillStyle = b;
          g.fillRect(12, y, w - 24, 92);
          g.fillStyle = a;
          lozenge(128, y + 46, 108, 42);
          g.fill();
          g.fillStyle = c;
          lozenge(128, y + 46, 82, 31);
          g.fill();
          g.strokeStyle = a;
          g.lineWidth = 7;
          yaz(128, y + 46, 20);
          y += 98;
          continue;
        }
        g.fillStyle = pick(r, [a, b, c]);
        g.fillRect(12, y, w - 24, t);
        g.fillStyle = pick(r, [ground, a, b]);
        const n = 5 + Math.floor(r() * 6);
        for (let i = 0; i < n; i++) {
          const x = 12 + ((i + 0.5) * (w - 24)) / n;
          if (t > 24 && i % 2) {
            g.fillRect(x - 3, y + 3, 6, t - 6);
            g.fillRect(x - 9, y + t / 2 - 3, 18, 6);
          } else {
            lozenge(x, y + t / 2, t * 0.4, t * 0.44);
            g.fill();
          }
        }
        y += t + 4;
      }
    }
    // the weave
    for (let y = F; y < h - F; y += 3) {
      g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.09})`;
      g.fillRect(0, y, w, 1.4);
    }
    g.clearRect(0, 0, w, F);
    g.clearRect(0, h - F, w, F);
    g.fillStyle = "#e6d9bd";
    for (let x = 1; x < w; x += 7) for (const y of [0, h - F]) g.fillRect(x, y, 4, F);
  }, { repeat: false });

/* ---- the one who pours the tea ---- */
function host() {
  const mat = cloth();
  const silver = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.9 });
  const root = new THREE.Group();
  const [robe, band, skin] = ["#b9a67e", "#5a2f1a", "#8f5c3c"];
  const S = new THREE.SphereGeometry(1, 22, 16);
  const cap = (a, l) => new THREE.CapsuleGeometry(a, l, 4, 10);
  root.add(part(mat, [
    // sitting low, robe over the knees
    [lathe([[0, 0], [0.34, 0], [0.37, 0.09], [0.3, 0.2], [0.21, 0.3], [0.205, 0.56], [0.18, 0.7], [0.08, 0.79], [0, 0.8]], 26), robe, 0, 0.3, 0, 1.05, 1, 0.82],
    [S, robe, -0.17, 0.46, 0.22, 0.15, 0.13, 0.24],
    [S, robe, 0.17, 0.46, 0.22, 0.15, 0.13, 0.24],
    ...[-1, 1].map((s) => [S, "#e2a51e", s * 0.13, 0.05, 0.42, 0.045, 0.035, 0.12]),
    [BOX, robe, 0, 0.2, 0.3, 0.46, 0.34, 0.16],
    [BOX, band, 0, 0.82, 0.165, 0.02, 0.44, 0.012, -0.05],
    [cap(0.055, 0.2), robe, -0.24, 0.86, 0.07, 1, 1, 1, -0.6, 0, -0.12],
    [cap(0.046, 0.18), robe, -0.2, 0.72, 0.23, 1, 1, 1, -1.35, 0, 0.35],
    [S, skin, -0.13, 0.71, 0.36, 0.033, 0.028, 0.045],
    [S, skin, 0, 1.22, 0.03, 0.086, 0.112, 0.095],
    [S, "#d9d5cb", 0, 1.165, 0.062, 0.066, 0.062, 0.066],
    [new THREE.ConeGeometry(0.016, 0.045, 8), skin, 0, 1.215, 0.125, 1, 1, 1, -0.35],
    [cap(0.05, 0.08), skin, 0, 1.11, 0.015],
    ...[-1, 1].flatMap((s) => [[S, "#1a100b", s * 0.032, 1.238, 0.112, 0.011, 0.008, 0.006], [BOX, "#8d8578", s * 0.034, 1.238 + 0.024, 0.112 + 0.002, 0.034, 0.008, 0.01, 0, 0, s * -0.12], [S, skin, s * 0.088, 1.238 - 0.012, 0.01, 0.014, 0.024, 0.016]]),
    [S, "#d9d5cb", 0, 1.19, 0.118, 0.04, 0.012, 0.014],
    // the red hat
    [new THREE.CylinderGeometry(0.078, 0.094, 0.1, 20), "#9c241c", 0, 1.335, 0.012],
    [CYL, "#17100d", 0.02, 1.392, 0, 0.005, 0.03, 0.005],
    [CYL, "#17100d", 0.07, 1.35, -0.045, 0.008, 0.1, 0.008],
  ]));
  // shoulder, forearm and pot turn together; the pot keeps level
  const arm = new THREE.Group();
  arm.position.set(0.23, 0.98, 0.05);
  arm.rotation.y = 0.42;
  arm.add(part(mat, [[cap(0.055, 0.2), robe, 0.02, -0.02, 0.12, 1, 1, 1, 1.5], [cap(0.045, 0.2), robe, 0, 0.02, 0.33, 1, 1, 1, 1.35], [S, skin, -0.01, 0.05, 0.47, 0.034, 0.036, 0.042]]));
  const pot = new THREE.Group();
  pot.position.set(-0.01, 0.05, 0.47);
  const p = part(silver, teapot(18).map(([, g, c, ...m]) => [g, c, m[0] ?? 0, m[1] ?? 0, m[2] ?? 0, 1, 1, 1, ...m.slice(3)]));
  p.position.set(-0.13 * 0, -0.13, 0.13);
  p.rotation.y = -Math.PI / 2;
  pot.add(p);
  arm.add(pot);
  root.add(arm);
  return { root, arm, pot };
}

/* ---- the water seller ---- */
function guerrab() {
  const mat = cloth();
  const brass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 0.9 });
  const root = new THREE.Group();
  const [red, skin, gold] = ["#b3201c", "#80502f", "#d8a03c"];
  const S = new THREE.SphereGeometry(1, 22, 16);
  const cap = (a, l) => new THREE.CapsuleGeometry(a, l, 4, 10);
  const TUFT = ["#e3b23c", "#2f8a55", "#e9e0cc", "#2f6fb5", "#d9486a"];
  root.add(part(mat, [
    ...[-1, 1].flatMap((s) => [[cap(0.052, 0.3), skin, s * 0.09, 0.28, 0], [cap(0.075, 0.28), "#e9e0cc", s * 0.09, 0.56, 0], [S, "#5b3419", s * 0.09, 0.05, 0.04, 0.05, 0.05, 0.11]]),
    [lathe([[0, 0], [0.27, 0], [0.24, 0.16], [0.185, 0.42], [0.21, 0.62], [0.185, 0.78], [0.07, 0.87], [0, 0.88]], 26), red, 0, 0.6, 0, 1.05, 1, 0.8],
    [lathe([[0.272, 0], [0.266, 0.035]], 26), "#e3b23c", 0, 0.61, 0, 1.06, 1, 0.82],
    [lathe([[0.193, 0], [0.19, 0.07]], 26), "#4a2816", 0, 1.0, 0, 1.08, 1, 0.84],
    // the goatskin and its straps
    [S, "#2a1a12", 0.29, 0.9, -0.02, 0.13, 0.25, 0.15, 0, 0, 0.12],
    [cap(0.03, 0.1), "#2a1a12", 0.31, 0.66, 0.1, 1, 1, 1, 0.7],
    [BOX, "#5b3419", 0.02, 1.22, 0.168, 0.05, 0.56, 0.016, -0.06, 0, -0.72],
    [BOX, "#5b3419", 0.0, 1.24, -0.155, 0.05, 0.56, 0.016, 0.05, 0, 0.72],
    [cap(0.055, 0.2), red, 0.24, 1.26, 0.03, 1, 1, 1, -0.3, 0, 0.2],
    [cap(0.045, 0.18), red, 0.25, 1.09, 0.15, 1, 1, 1, -1.1, 0, -0.1],
    [S, skin, 0.24, 1.05, 0.28, 0.032, 0.03, 0.045],
    [cap(0.05, 0.08), skin, 0, 1.49, 0.01],
    [S, skin, 0, 1.6, 0.02, 0.086, 0.114, 0.095],
    [S, "#cfcabf", 0, 1.545, 0.055, 0.062, 0.05, 0.06],
    [new THREE.ConeGeometry(0.017, 0.046, 8), skin, 0, 1.595, 0.118, 1, 1, 1, -0.35],
    ...[-1, 1].flatMap((s) => [[S, "#1a100b", s * 0.032, 1.618, 0.102, 0.011, 0.008, 0.006], [BOX, "#8d8578", s * 0.034, 1.618 + 0.024, 0.102 + 0.002, 0.034, 0.008, 0.01, 0, 0, s * -0.12], [S, skin, s * 0.088, 1.618 - 0.012, 0.01, 0.014, 0.024, 0.016]]),
    [S, "#cfcabf", 0, 1.568, 0.108, 0.042, 0.013, 0.014],
    // the wide hat with its tufts of wool
    [lathe([[0.31, 0], [0.3, 0.012], [0.14, 0.055], [0.1, 0.1], [0.07, 0.2], [0.02, 0.27], [0, 0.275]], 26), "#c8a45a", 0, 1.665, 0],
    [lathe([[0.31, 0], [0.12, 0.03], [0, 0.03]], 26), "#7a5a2a", 0, 1.664, 0],
    ...Array.from({ length: 18 }, (_, k) => [S, TUFT[k % 5], Math.sin((k / 18) * 6.283) * 0.3, 1.66, Math.cos((k / 18) * 6.283) * 0.3, 0.026, 0.034, 0.026]),
    ...Array.from({ length: 9 }, (_, k) => [S, TUFT[(k + 2) % 5], Math.sin((k / 9) * 6.283) * 0.13, 1.735, Math.cos((k / 9) * 6.283) * 0.13, 0.022, 0.022, 0.022]),
    [S, TUFT[4], 0, 1.95, 0, 0.034, 0.034, 0.034],
  ]));
  // brass bowls and coins on the chest
  const bowl = lathe([[0, 0], [0.03, 0.003], [0.062, 0.03], [0.072, 0.06], [0.066, 0.06], [0.05, 0.028], [0, 0.012]], 18);
  root.add(part(brass, [
    ...[[-0.11, 1.12, 0.185], [0.0, 1.06, 0.195], [0.1, 1.12, 0.185]].map(([x, y, z]) => [bowl, gold, x, y, z + 0.01, 1, 1, 1, Math.PI / 2 + 0.1]),
    ...Array.from({ length: 7 }, (_, k) => [CYL, "#f0c465", -0.13 + k * 0.045, 1.37 - k * 0.045, 0.165 + Math.sin(k * 0.5) * 0.012, 0.017, 0.006, 0.017, Math.PI / 2 - 0.15]),
    [new THREE.TorusGeometry(0.03, 0.007, 6, 16), gold, 0.31, 0.6, 0.15],
  ]));
  const arm = new THREE.Group();
  arm.position.set(-0.23, 1.38, 0.02);
  arm.add(part(mat, [[cap(0.055, 0.2), red, -0.03, -0.07, 0.1, 1, 1, 1, 0.95], [cap(0.045, 0.18), red, -0.03, -0.02, 0.29, 1, 1, 1, 2.2], [S, skin, -0.03, 0.09, 0.39, 0.034, 0.04, 0.036]]));
  const bell = part(brass, [[lathe([[0.052, 0], [0.047, 0.012], [0.034, 0.04], [0.028, 0.066], [0.01, 0.078], [0, 0.079]], 18), gold, 0, -0.09, 0], [CYL, "#3a2416", 0, 0.03, 0, 0.011, 0.1, 0.011], [S, "#6b5a3a", 0, -0.092, 0, 0.012, 0.012, 0.012]]);
  bell.position.set(-0.03, 0.1, 0.39);
  arm.add(bell);
  root.add(arm);
  return { root, arm, bell };
}

export function makeSouk({ root, batch, pool, floorPool, block, moving, things, starry }) {
  const r = rand(88);
  const lantern = lanterns(batch);
  const M4 = (x, y, z, s = 1, ry = 0, rx = 0, rz = 0) => mat4(x, y, z, s, s, s, rx, ry, rz);
  const KEY = { matt: "wood", gloss: "glaze", metal: "metal" };
  const put = (goods, m) => {
    for (const [mat, g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of goods) if (KEY[mat]) batch.add(KEY[mat], g, mat4(x, y, z, 1, 1, 1, rx, ry, rz).premultiply(m), c, null);
  };
  const plank = (x, y, z, w, h, d, c = "#6a3f22", ...rot) => batch.add("wood", BOX, mat4(x, y, z, w, h, d, ...rot), c);

  /* ---- rugs in front of the closed shop ---- */
  const wool = [0, 1, 2, 3].map((k) => new THREE.MeshStandardMaterial({ map: rug(k), roughness: 1, side: THREE.DoubleSide, alphaTest: 0.5 }));
  const lay = (k, m) => {
    const o = new THREE.Mesh(PLANE, wool[k]);
    o.matrixAutoUpdate = false;
    o.matrix.copy(m);
    o.receiveShadow = true;
    root.add(o);
  };
  {
    const z = -132.2;
    batch.add("metal", CYL, mat4(-8.62, 3.0, z, 0.022, 5.1, 0.022, Math.PI / 2), "#2a2118");
    [1, 0, 2].forEach((k, i) => lay(k, mat4(-8.6 + (i % 2) * 0.05, 1.72, z + (1 - i) * 1.66, 1.5, 2.55, 1, 0, Math.PI / 2, 0)));
    const heap = (zz, n, tones) => {
      for (let k = 0; k < n; k++) batch.add("wood", new THREE.CapsuleGeometry(0.055, 0.5, 3, 8), mat4(-8.46 + (r() - 0.5) * 0.05, KERB + 0.06 + k * 0.105, zz + (r() - 0.5) * 0.06, 4.4, 1, 1, Math.PI / 2, 0, 0), tones[k % tones.length]);
    };
    heap(-130.1, 6, ["#8f2a20", "#e6d8bb", "#1f4a78", "#c9702a", "#6a1f2a"]);
    heap(-134.35, 4, ["#1f5a56", "#c9702a", "#e6d8bb", "#8f2a20"]);
    // two of them rolled up and stood on end
    for (const [zz, c, l] of [[-134.95, "#8f2a20", 1.6], [-135.25, "#d9c79c", 1.35]]) {
      batch.add("wood", CYL, mat4(-8.6, KERB + l / 2, zz, 0.13, l, 0.13, 0.03, 0, 0.1), c);
      for (const q of [0.1, 0.065, 0.03]) batch.add("wood", new THREE.TorusGeometry(q, 0.009, 5, 18), mat4(-8.6 - l * 0.05, KERB + l + 0.004, zz + 0.02, 1, 1, 1, Math.PI / 2), "#e9dcc0");
    }
    pool(mat4(-8.5, 1.9, z, 7, 4.6, 1, 0, Math.PI / 2, 0), "#ffb866", 0.3);
    floorPool(-7.4, z, 4.4, 6, "#ffb866", 0.55);
    lantern(-7.75, 2.75, z + 1.3, 0.24, "#ffb347", 0.35);
    lantern(-7.75, 2.65, z - 1.3, 0.24, "#ff6a3a", 0.45);
    block(-9.3, -8.15, -135.45, -129.5);
    things.push({ kind: "stall", at: [-8.6, KERB, z], size: [0.9, 3, 5.4] });
  }

  /* ---- tea on a rug by the kerb ---- */
  const tea = [-6.05, KERB, -138.1];
  {
    const [x, , z] = tea;
    lay(3, mat4(x, KERB + 0.03, z - 0.1, 1.5, 3.7, 1, -Math.PI / 2));
    const leg = lathe([[0, 0], [0.028, 0], [0.02, 0.1], [0.034, 0.18], [0.02, 0.28], [0.03, 0.42]], 10);
    for (let k = 0; k < 6; k++) batch.add("wood", leg, mat4(x + Math.sin(k * 1.047) * 0.27, KERB, z + Math.cos(k * 1.047) * 0.27), "#5a3018");
    batch.add("metal", lathe([[0, 0], [0.4, 0], [0.425, 0.022], [0.415, 0.022], [0.395, 0.008], [0, 0.008]], 34), mat4(x, KERB + 0.42, z), "#c9973a");
    for (const [a, q] of [[0.7, 0.3], [2.9, 0.29], [5.6, 0.24], [4.2, 0.28]]) put(glass([["#b8701f", 0.01, 0.07]], 12), M4(x + Math.sin(a) * q, KERB + 0.43, z + Math.cos(a) * q));
    // a cone of sugar in blue paper, and a bunch of mint
    batch.add("wood", new THREE.ConeGeometry(0.055, 0.24, 14), mat4(x - 0.1, KERB + 0.55, z + 0.02), "#f3efe4");
    batch.add("wood", lathe([[0.062, 0], [0.042, 0.09]], 14), mat4(x - 0.1, KERB + 0.43, z + 0.02), "#2f4f9a");
    for (let k = 0; k < 4; k++) batch.add("leaf", BUSH, mat4(x + 0.1 + (r() - 0.5) * 0.08, KERB + 0.48, z - 0.13 + (r() - 0.5) * 0.08, 0.07, 0.06, 0.07, r() * 6, r() * 6), pick(r, ["#3d8a3f", "#57a34b"]));
    // leather poufs
    const pouf = lathe([[0, 0], [0.22, 0.01], [0.3, 0.09], [0.31, 0.17], [0.25, 0.27], [0.05, 0.3], [0, 0.3]], 24);
    for (const [zz, c] of [[z - 1.0, "#8a3f1e"], [z + 1.0, "#b3271e"]]) {
      batch.add("wood", pouf, mat4(x, KERB + 0.02, zz), c);
      for (let k = 0; k < 8; k++) batch.add("wood", BOX, mat4(x + Math.sin(k * 0.785) * 0.15, KERB + 0.318, zz + Math.cos(k * 0.785) * 0.15, 0.012, 0.006, 0.18, 0.18, k * 0.785), "#e9c98c");
    }
    const h = host();
    h.root.position.set(x, KERB, z - 1.0);
    root.add(h.root);
    // the thread of tea, from the spout down to the glass
    const pour = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.003, 1, 6).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: "#c98a34", emissive: "#a3641c", emissiveIntensity: 0.6, roughness: 0.15 }));
    root.add(pour);
    const mouth = new THREE.Vector3();
    put(glass([["#b8701f", 0.01, 0.055], ["#e9cf98", 0.055, 0.064]], 14), M4(x + 0.3, KERB + 0.43, z - 0.12));
    moving.push((t, s) => {
      const on = Math.abs(s.z - z) < 45;
      h.root.visible = pour.visible = on;
      if (!on) return;
      const lift = s.calm ? 0.6 : 0.5 - Math.cos(t * 0.9) * 0.5;
      h.arm.rotation.x = 0.12 - lift * 0.5;
      h.pot.rotation.x = -0.12 + lift * 0.5 + 0.42; // level, then tipped
      h.root.updateMatrixWorld(true);
      mouth.set(0, 0.028, 0.288).applyMatrix4(h.pot.matrixWorld);
      pour.position.copy(mouth);
      pour.scale.set(1, mouth.y - (KERB + 0.49), 1);
      // the thread leans to the glass however the hand moves
      const dx = x + 0.3 - mouth.x;
      const dz = z - 0.12 - mouth.z;
      const dy = mouth.y - (KERB + 0.49);
      pour.rotation.set(-Math.atan2(dz, dy), 0, Math.atan2(dx, dy));
    });
    floorPool(x, z, 4.6, 5.6, "#ffc27a", 0.8);
    lantern(x - 0.45, KERB + 0.3, z + 1.62, 0.3, "#ffb347", 0.01);
    starry(mat4(x - 0.45, KERB + 0.05, z + 1.62, 2.6, 2.6, 1, -Math.PI / 2), "#ffb347", 0.5);
    block(x - 0.6, x + 0.6, z - 1.35, z + 1.35);
    things.push({ kind: "person", at: [x, KERB, z - 1.0], size: [0.8, 1.45, 0.8] }, { kind: "tea", at: [x, KERB, z], size: [0.9, 0.75, 0.9] });
  }

  /* ---- a wall of slippers ---- */
  {
    const z = -142.45;
    plank(-8.86, 1.35, z, 0.06, 2.1, 1.44, "#4a2816", 0, 0, 0.06);
    const tones = ["#e2a51e", "#b3271e", "#f0e6d0", "#2f6fb5", "#e2a51e", "#23895d", "#d9702c", "#8f1c58"];
    const lite = tones.map((c) => slipper(c, true));
    const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0));
    for (let j = 0; j < 5; j++) {
      plank(-8.79 - j * 0.0, 0.52 + j * 0.4, z, 0.05, 0.02, 1.4, "#7a4a26");
      for (let i = 0; i < 6; i++) for (const e of [-1, 1]) {
        const m = basis.clone().setPosition(-8.815 - (0.55 + j * 0.4 - 1.35) * 0.06, 0.66 + j * 0.4, z - 0.58 + i * 0.232 + e * 0.05);
        put(lite[(i * 3 + j * 2) % tones.length], m);
      }
    }
    pool(mat4(-8.93, 1.6, z, 3.4, 4, 1, 0, Math.PI / 2, 0), "#ffcf8a", 0.42);
    lantern(-8.35, 2.75, z, 0.2, "#ffd27a", 0.2);
    plank(-8.62, KERB + 0.2, z, 0.5, 0.4, 1.3, "#7a4a26");
    put(pair("#b3271e"), M4(-8.5, KERB + 0.4, z - 0.34, 1, 1.4));
    block(-9.3, -8.3, z - 0.75, z + 0.75);
    things.push({ kind: "stall", at: [-8.7, KERB, z], size: [0.6, 2.4, 1.5] });
  }

  /* ---- pots and plates, next to the gate ---- */
  {
    const z = -146.75;
    for (const [k, y] of [[0, 0.42], [1, 0.86], [2, 1.3]]) {
      plank(-8.32 - k * 0.24, KERB + y, z, 0.36, 0.04, 2.1, "#7a4a26");
      for (const e of [-0.98, 0.98]) plank(-8.32 - k * 0.24, KERB + y / 2, z + e, 0.3, y, 0.05, "#5a3018");
    }
    const clay = [["#b4552d", "#c4653a", "#f1e3c2"], ["#1f5f86", "#2a73a0", "#f1e3c2"], ["#1f6f4f", "#2a855f", "#f3d98c"], ["#c98a2c", "#dba23c", "#6a2f1a"], ["#e9dfc8", "#efe6d2", "#2f5fa8"]].map((a) => tagine(...a, 16));
    for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) {
      if (k === 0 && i === 2) continue; // the one that can be taken home
      put(clay[(i * 2 + k) % 5], M4(-8.32 - k * 0.24, KERB + 0.44 + k * 0.44, z - 0.82 + i * 0.41, 0.9 + ((i + k) % 3) * 0.12, r() * 6));
    }
    // plates from Fes, blue on white
    const dishes = [[0.05, "#1c4c9c"], [0.075, "#e4dcc8"], [0.125, "#1c4c9c"], [0.165, "#e4dcc8"], [0.19, "#143a80"]];
    for (let i = 0; i < 5; i++) for (const y of i % 2 ? [2.32] : [2.05, 2.62]) {
      const m = mat4(-8.92, KERB + y, z - 0.88 + i * 0.44, 1, 1, 1, 0, 0, -Math.PI / 2);
      dishes.forEach(([q, c], n) => batch.add("glaze", lathe([[n ? dishes[n - 1][0] : 0, 0.012 + n * n * 0.0016], [q, 0.012 + (n + 1) * (n + 1) * 0.0016]].reverse(), 20), m, c, null));
      for (let p = 0; p < 8; p++) batch.add("glaze", new THREE.SphereGeometry(0.013, 6, 4), mat4(-8.895, KERB + y + Math.cos(p * 0.785) * 0.142, z - 0.88 + i * 0.44 + Math.sin(p * 0.785) * 0.142, 0.5, 1, 1), p % 2 ? "#e8a52c" : "#2f5fa8", null);
    }
    pool(mat4(-8.94, 1.9, z, 4, 4.6, 1, 0, Math.PI / 2, 0), "#ffb866", 0.4);
    floorPool(-7.6, z, 3.4, 3.4, "#ffb866", 0.45);
    block(-9.3, -8.1, z - 1.1, z + 1.1);
    things.push({ kind: "stall", at: [-8.55, KERB, z], size: [0.95, 2.9, 2.2] });
  }

  /* ---- spices outside the grocer's ---- */
  {
    const z = -71.4;
    const tones = ["#e3a018", "#b5301a", "#8f6f35", "#d9b56a", "#7a3e1c", "#5f7f36", "#7a1430", "#c9641c", "#2c419c", "#e8d9ae"];
    for (const [k, x, y] of [[0, 8.36, 0.5], [1, 8.72, 0.78]]) {
      plank(x, KERB + y, z, 0.38, 0.05, 3.7, "#7a4a26");
      plank(x - 0.17, KERB + y - 0.14, z, 0.03, 0.26, 3.7, k ? "#1f5f86" : "#23694b");
      for (const e of [-1.8, 0, 1.8]) plank(x + 0.1, KERB + y / 2, z + e, 0.05, y, 0.05, "#4a2816");
      for (let i = 0; i < 9; i++) if (k || i !== 6) put(spice(tones[(i * 3 + k * 4) % 10], pick(r, ["#1f5f86", "#a3532e", "#1f6f4f"]), 18), M4(x, KERB + y + 0.025, z - 1.64 + i * 0.41, 1.16 + r() * 0.12));
    }
    pool(mat4(8.95, 1.3, z, 5.5, 4, 1, 0, -Math.PI / 2, 0), "#ffcf8a", 0.4);
    floorPool(7.6, z, 3.6, 5, "#ffcf8a", 0.4);
    block(8.1, 9.3, z - 1.95, z + 1.95);
    things.push({ kind: "stall", at: [8.5, KERB, z], size: [0.9, 1.4, 3.8] });
  }

  /* ---- lanterns and trays, across from the slippers ---- */
  {
    const z = -139.6;
    for (const e of [-1.6, 1.6]) for (const x of [8.2, 8.85]) plank(x, KERB + 1.35, z + e, 0.06, 2.7, 0.06, "#4a2816");
    for (const x of [8.2, 8.85]) plank(x, KERB + 2.7, z, 0.07, 0.07, 3.3, "#4a2816");
    const tints = ["#ffb347", "#ff6a3a", "#4fd0b8", "#d9486a", "#5aa7e8", "#ffd27a", "#7fd06a"];
    for (let i = 0; i < 9; i++) {
      const y = 2.2 - ((i * 5) % 4) * 0.2;
      const x = i % 2 ? 8.25 : 8.62;
      const s = 0.17 + ((i * 3) % 4) * 0.035;
      lantern(x, KERB + y, z - 1.4 + i * 0.35, s, tints[(i * 3) % 7], 2.62 - y - s);
      if (i % 3 === 1) starry(mat4(8.93, KERB + y - 0.3, z - 1.4 + i * 0.35, 2.6, 2.6, 1, 0, -Math.PI / 2, 0), tints[(i * 3) % 7], 0.4);
    }
    starry(mat4(7.4, KERB + 0.035, z, 4.4, 4.4, 1, -Math.PI / 2), "#ffb347", 0.4);
    // engraved trays, leaning on the bench
    plank(8.55, KERB + 0.22, z, 0.62, 0.44, 3.1, "#5a3018");
    for (const [zz, q, c] of [[-1.0, 0.3, "#c9973a"], [-0.2, 0.36, "#d6d9d2"], [0.7, 0.32, "#b5702c"]]) {
      const m = mat4(8.55, KERB + 0.44 + q, z + zz, 1, 1, 1, 0, 0, Math.PI / 2 - 0.22);
      batch.add("metal", lathe([[0, 0], [q * 0.9, 0], [q, 0.02], [q * 0.98, 0.026], [q * 0.88, 0.01], [0, 0.01]], 30), m, c);
      for (const f of [0.3, 0.55, 0.75]) batch.add("metal", new THREE.TorusGeometry(q * f, 0.006, 5, 28).rotateX(Math.PI / 2), mat4(0, 0.012, 0).premultiply(m), "#7a5a22");
    }
    put(teapot(16), M4(8.42, KERB + 0.44, z + 1.25, 1.2, 2));
    block(8.1, 9.3, z - 1.7, z + 1.7);
    things.push({ kind: "stall", at: [8.55, KERB, z], size: [0.9, 2.8, 3.4] });
  }

  /* ---- the water seller ---- */
  const seller = guerrab();
  {
    const [x, z] = [5.85, -78.4];
    seller.root.position.set(x, KERB, z);
    seller.root.rotation.y = 0.75;
    root.add(seller.root);
    block(x - 0.3, x + 0.3, z - 0.3, z + 0.3);
    things.push({ kind: "person", at: [x, KERB, z], size: [0.8, 2, 0.8] });
    let next = 0;
    moving.push((t, s) => {
      const d = Math.sqrt((s.x - x) ** 2 + (s.z - z) ** 2);
      seller.root.visible = d < 60;
      if (d > 14) return;
      // he turns to whoever comes by, and rings
      const want = d < 7 ? Math.atan2(s.x - x, s.z - z) : 0.75;
      const by = Math.atan2(Math.sin(want - seller.root.rotation.y), Math.cos(want - seller.root.rotation.y));
      seller.root.rotation.y += by * (s.calm ? 1 : 0.05);
      const beat = t % 7;
      const ring = d < 9 && !s.calm && beat < 1.3;
      seller.arm.rotation.x = ring ? Math.sin(t * 21) * 0.13 : Math.sin(t * 0.9) * 0.02;
      seller.bell.rotation.x = ring ? Math.sin(t * 21 + 1) * 0.5 : 0;
      if (ring && t > next) {
        next = t + 5;
        s.hear?.("brass");
      }
    });
  }

  /* ---- lanterns on the lines across the road ---- */
  for (const [z, n] of [[-22, 3], [-52, 3], [-66, 3], [-92, 3], [-114, 3]])
    for (let i = 1; i <= n; i++) {
      const f = i / (n + 1);
      lantern(-8.8 + f * 17.6, 7.4 - Math.sin(f * Math.PI) * 1.5 - 0.95, z + Math.sin(f * 3) * 0.6, 0.42, ["#ffb347", "#4fd0b8", "#ff6a3a"][(i + Math.round(-z)) % 3], 0.5);
    }
  for (const z of [-133, -141.6]) {
    const pts = Array.from({ length: 13 }, (_, i) => new THREE.Vector3(-8.8 + (i / 12) * 17.6, 6.6 - Math.sin((i / 12) * Math.PI) * 1.1, z));
    batch.add("metal", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.018, 4), mat4(0, 0, 0), "#0d1413");
    for (let i = 1; i < 8; i++) {
      const f = i / 8;
      lantern(-8.8 + f * 17.6, 6.6 - Math.sin(f * Math.PI) * 1.1 - 0.7 - (i % 2) * 0.3, z, 0.34, ["#ffb347", "#d9486a", "#4fd0b8", "#ffd27a", "#5aa7e8"][(i + (z < -140 ? 2 : 0)) % 5], 0.36 + (i % 2) * 0.3);
    }
    floorPool(0, z, 16, 6, "#ffb866", 0.2, 0.034);
  }

  // eight that can be taken home: where each one waits, where to stand, how much larger it is shown
  return [
    { id: "coffee", goods: halfHalf(), at: [-6.52, KERB + 0.735, -40.02], stand: [-7.6, -40.2], show: 3.1 },
    { id: "spices", goods: spice("#a8551f", "#1f5f86", 26), at: [8.36, KERB + 0.525, -70.58], stand: [7.5, -70.6], show: 1.35, scale: 1.2 },
    { id: "cup", goods: cup(), at: [5.62, KERB + 1.1, -78.02], stand: [6.7, -77.6], show: 2.2, held: true },
    { id: "lantern", goods: lamp(), at: [-15.5, KERB + 0.42, -81.25], stand: [-14.6, -80.4], show: 1.05 },
    { id: "tea", goods: mintTea(), at: [tea[0] - 0.28, KERB + 0.43, tea[2] + 0.12], stand: [-7.4, -138.1], show: 3 },
    { id: "slippers", goods: pair("#e2a51e"), at: [-8.5, KERB + 0.4, -142.2], stand: [-7.55, -142.3], yaw: 1.4, show: 1.45 },
    { id: "tagine", goods: tagine(), at: [-8.32, KERB + 0.44, -146.75], stand: [-7.45, -146.6], show: 1.1, scale: 1.1 },
    { id: "tile", goods: tile(), at: [-5.98, KERB + 0.63, -174.2], stand: [-5.1, -173.6], yaw: 0.9, lean: -0.24, show: 1.35 },
  ];
}
