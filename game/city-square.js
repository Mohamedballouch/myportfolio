// Place des Nations Unies, where the walk begins: Zevaco's globe in its sunken garden, the wall of the old medina,
// and the clock tower, which shows the real time in Casablanca.
import * as THREE from "three";
import { BOX, CYL, PLANE, mat4, rand } from "./city-kit.js";
import { BUSH, arch, lanterns } from "./city-life.js";

const KERB = 0.16;
const LIME = "#e9e1cc";
export const EDGE = 6.2; // where the last house on the left ends
export const GLOBE = { x: -20.6, z: 33, well: 8.6, deep: 2.9 };
export const TOWER = { x: -14.2, z: 60 };
export const SOUTH = 48; // as far as you can walk
export const SQUARE_PALMS = [[-12.6, 15.5], [-29.5, 15.5], [-33.5, 25], [-33.5, 42], [-11.6, 47.5], [-25, 51]];

// the hands of a clock in Casablanca, in turns, and what a visitor would read there
export function clockAt(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Casablanca", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const [h, m] = ["hour", "minute"].map((k) => Number(parts.find((p) => p.type === k).value));
  return { hour: ((h % 12) + m / 60) / 12, minute: m / 60, text: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}` };
}

// the ground of the square, with the opening for the sunken garden
export const holed = (x0, x1, z0, z1, cx = 0, cz = 0) => {
  const s = new THREE.Shape().moveTo(x0, -z1).lineTo(x1, -z1).lineTo(x1, -z0).lineTo(x0, -z0).lineTo(x0, -z1);
  s.holes.push(new THREE.Path().absarc(GLOBE.x - cx, -(GLOBE.z - cz), GLOBE.well, 0, Math.PI * 2, true));
  return new THREE.ShapeGeometry(s, 72).rotateX(-Math.PI / 2);
};
export const FLOOR = [-62, -9.38, EDGE, 66];

function face() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const hand = (turn, long, wide) => {
    g.save();
    g.rotate(turn * Math.PI * 2);
    g.beginPath();
    g.moveTo(-wide, 34);
    g.lineTo(-wide * 0.8, -long * 0.8);
    g.lineTo(0, -long);
    g.lineTo(wide * 0.8, -long * 0.8);
    g.lineTo(wide, 34);
    g.fill();
    g.restore();
  };
  const draw = ({ hour, minute }) => {
    g.setTransform(1, 0, 0, 1, 256, 256);
    const f = g.createRadialGradient(0, 0, 20, 0, 0, 250);
    f.addColorStop(0, "#fff3d2");
    f.addColorStop(1, "#f0cf8e");
    g.fillStyle = f;
    g.beginPath();
    g.arc(0, 0, 254, 0, 7);
    g.fill();
    g.strokeStyle = "#1d2a2c";
    g.lineWidth = 14;
    g.beginPath();
    g.arc(0, 0, 246, 0, 7);
    g.stroke();
    g.fillStyle = "#1d2a2c";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "700 58px Georgia, 'Times New Roman', serif";
    ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((n, i) => {
      g.save();
      g.rotate((i / 12) * Math.PI * 2);
      g.fillText(n, 0, -188);
      g.restore();
    });
    for (let i = 0; i < 60; i++) {
      g.save();
      g.rotate((i / 60) * Math.PI * 2);
      g.fillRect(-2, -236, i % 5 ? 3 : 7, 14);
      g.restore();
    }
    hand(hour, 122, 12);
    hand(minute, 178, 8);
    g.beginPath();
    g.arc(0, 0, 16, 0, 7);
    g.fill();
    map.needsUpdate = true;
  };
  return { map, draw };
}

// pigeons: they pick at the stones until you walk in among them, then the whole flock goes up and comes down elsewhere
function pigeons(root, spots) {
  const n = 22;
  const r = rand(31);
  const grey = new THREE.MeshStandardMaterial({ color: "#8a939b", roughness: 0.75 });
  const wing = new THREE.BufferGeometry();
  wing.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.09, 0, 0, -0.09, 0.2, 0.02, 0.1, 0.2, 0.02, -0.08, 0.38, 0, -0.06], 3));
  wing.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  wing.computeVertexNormals();
  const parts = [
    new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7).scale(0.075, 0.08, 0.15), grey, n),
    new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshStandardMaterial({ color: "#3d5a5c", roughness: 0.35, metalness: 0.3 }), n),
    new THREE.InstancedMesh(wing, new THREE.MeshStandardMaterial({ color: "#aab2b8", roughness: 0.8, side: THREE.DoubleSide }), n * 2),
  ];
  for (const m of parts) {
    m.frustumCulled = false;
    root.add(m);
  }
  const land = (k) => {
    const a = r() * 6.283;
    const d = Math.sqrt(r()) * 1.7;
    return new THREE.Vector3(spots[k][0] + Math.cos(a) * d, KERB + 0.12, spots[k][1] + Math.sin(a) * d);
  };
  const all = Array.from({ length: n }, (_, i) => {
    const p = land(i % 2);
    return { flock: i % 2, p, from: p, to: p, up: 1, wait: 0, yaw: r() * 6.28, s: r() * 9 };
  });
  const base = new THREE.Matrix4();
  const m = new THREE.Matrix4();
  const e = new THREE.Euler(0, 0, 0, "YXZ");
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const flocks = [0, 1];
  let last = 0;
  const step = (t, s) => {
    const dt = Math.min(0.1, Math.max(0, t - last));
    last = t;
    const near = s.z > -30;
    for (const o of parts) o.visible = near;
    if (!near) return;
    if (!s.calm)
      flocks.forEach((at, f) => {
        const mine = all.filter((b) => b.flock === f);
        if (Math.hypot(spots[at][0] - s.x, spots[at][1] - s.z) > 3.6 || mine.some((b) => b.up < 1)) return;
        // to the free place farthest from you
        const next = spots.map((p, k) => [k, Math.hypot(p[0] - s.x, p[1] - s.z)]).filter(([k]) => !flocks.includes(k)).sort((a, b) => b[1] - a[1])[0][0];
        flocks[f] = next;
        s.flutter?.();
        for (const b of mine) Object.assign(b, { from: b.p.clone(), to: land(next), up: 0, wait: r() * 0.45 });
      });
    all.forEach((b, i) => {
      let tilt = 0;
      let flap = 0;
      if (b.up < 1) {
        if ((b.wait -= dt) < 0) b.up = Math.min(1, b.up + dt / 2.9);
        const k = b.up;
        const c = k * k * (3 - 2 * k);
        b.p.lerpVectors(b.from, b.to, c);
        b.p.y += Math.sin(Math.PI * k ** 0.75) * (5.2 + (b.s % 2));
        const side = Math.sin(Math.PI * k) * (b.s - 4.5) * 0.45;
        b.p.x += side;
        const go = Math.atan2(b.to.x - b.from.x, b.to.z - b.from.z);
        if (k > 0) b.yaw = go;
        tilt = k > 0 && k < 1 ? -0.35 + k * 0.6 : 0;
        flap = k > 0 && k < 1 ? 1 : 0;
      }
      const peck = flap || s.calm ? 0 : Math.max(0, Math.sin(t * 1.7 + b.s * 3)) ** 6;
      base.compose(b.p, q.setFromEuler(e.set(tilt + peck * 0.5, b.yaw + (flap ? 0 : Math.sin(t * 0.4 + b.s) * 0.5), 0)), one);
      parts[0].setMatrixAt(i, base);
      parts[1].setMatrixAt(i, m.makeTranslation(0, 0.1 - peck * 0.09, 0.13 + peck * 0.03).premultiply(base));
      for (const w of [0, 1]) {
        const a = flap ? Math.sin(t * 34 + b.s) * 0.95 : -1.25;
        m.makeRotationZ(a).setPosition(0.05, 0.03, 0);
        if (w) m.premultiply(MIRROR);
        parts[2].setMatrixAt(i * 2 + w, m.premultiply(base));
      }
    });
    for (const o of parts) o.instanceMatrix.needsUpdate = true;
  };
  return { step, all };
}
const MIRROR = new THREE.Matrix4().makeScale(-1, 1, 1);

export function makeSquare({ root, batch, pool, floorPool, block, things, moving }) {
  const r = rand(2024);
  const { x: X, z: Z, well: W, deep: D } = GLOBE;

  /* ---- the ground: stone, with rings and rays round the garden ---- */
  batch.add("paving", holed(...FLOOR), mat4(0, KERB, 0), "#cfcabb", "world", 3);
  const flat = (geo, x, z, colour, y = 0.006) => batch.add("smooth", geo, mat4(x, KERB + y, z, 1, 1, 1, -Math.PI / 2), colour);
  for (const [a, b, c] of [[W + 0.55, W + 1.1, "#8d4a32"], [W + 2.5, W + 2.7, "#7f8a86"]]) flat(new THREE.RingGeometry(a, b, 72), X, Z, c);
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) / 24) * Math.PI * 2;
    const far = W + 1.8;
    if (X + Math.cos(a) * (far + 0.7) > -9.6) continue;
    batch.add("smooth", BOX, mat4(X + Math.cos(a) * far, KERB + 0.004, Z + Math.sin(a) * far, 1.4, 0.008, 0.16, 0, -a, 0), i % 2 ? "#8d4a32" : "#7f8a86");
  }

  /* ---- the sunken garden: a tiled wall, three steps of plants, a lit floor ---- */
  const inward = (rad, y0, y1, key, colour, uv, scale) => {
    // seen from the middle: the faces of an open tube turned round
    const g = new THREE.CylinderGeometry(rad, rad, y1 - y0, 72, 1, true);
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), 0, -n.getZ(i));
    const ix = g.index;
    for (let i = 0; i < ix.count; i += 3) {
      const t = ix.getX(i);
      ix.setX(i, ix.getX(i + 2));
      ix.setX(i + 2, t);
    }
    batch.add(key, g, mat4(X, (y0 + y1) / 2, Z), colour, uv, scale);
  };
  inward(W, KERB - D, KERB, "zellige", 0xffffff, [0, 0, 30, 1.6]);
  flat(new THREE.CircleGeometry(W, 64), X, Z, "#b9ac92", -D);
  for (let j = 0; j < 2; j++) {
    const rad = W - 0.05 - j * 0.85;
    const top = KERB - 0.75 - j * 0.85;
    inward(rad - 0.85, KERB - D, top, "smooth", LIME);
    batch.add("smooth", new THREE.RingGeometry(rad - 0.85, rad, 72), mat4(X, top, Z, 1, 1, 1, -Math.PI / 2), "#3a2c20");
    const n = 30 - j * 4;
    for (let i = 0; i < n; i++) {
      const a = ((i + r() * 0.6) / n) * Math.PI * 2;
      const s = 0.36 + r() * 0.2;
      batch.add("leaf", BUSH, mat4(X + Math.cos(a) * (rad - 0.43), top + s * 0.7, Z + Math.sin(a) * (rad - 0.43), s, s * 1.1, s, 0, r() * 6, 0), ["#2f6b3c", "#3d7d44", "#2a5a42", "#5a8a3a"][i % 4], null);
    }
  }
  // a line of light under the edge, and a rail to lean on
  batch.add("glow", new THREE.TorusGeometry(W - 0.03, 0.035, 5, 90), mat4(X, KERB - 0.16, Z, 1, 1, 1, Math.PI / 2), "#c98a3c");
  for (const y of [1.02, 0.55]) batch.add("metal", new THREE.TorusGeometry(W + 0.22, y > 1 ? 0.045 : 0.022, 7, 90), mat4(X, KERB + y, Z, 1, 1, 1, Math.PI / 2), "#23423d");
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    batch.add("metal", CYL, mat4(X + Math.cos(a) * (W + 0.22), KERB + 0.51, Z + Math.sin(a) * (W + 0.22), 0.036, 1.02, 0.036), "#23423d");
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    pool(mat4(X + Math.cos(a) * 4.6, KERB - D + 0.03, Z + Math.sin(a) * 4.6, 4.6, 4.6, 1, -Math.PI / 2), "#ffb45e", 0.6);
  }
  floorPool(X, Z, 26, 26, "#ffb866", 0.2, KERB + 0.03);
  // round things are walked round: strips of a circle
  for (let i = -5; i <= 5; i++) {
    const z0 = (i / 5.5) * (W + 0.3);
    const half = Math.sqrt(Math.max(0, (W + 0.3) ** 2 - (Math.max(0, Math.abs(z0) - (W + 0.3) / 11)) ** 2));
    block(X - half, X + half, Z + z0 - (W + 0.3) / 11, Z + z0 + (W + 0.3) / 11);
  }

  /* ---- the globe: a net of ribs, lit from below, with a lantern on top ---- */
  const A = 6.1;
  const B = 5.3;
  const CY = KERB + 2.5;
  const LOW = KERB - D;
  const net = new THREE.IcosahedronGeometry(1, 4);
  const pts = net.attributes.position;
  const seen = new Set();
  const ribs = [];
  const knots = new Map();
  const key = (p) => `${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}`;
  const corner = (i) => {
    const p = new THREE.Vector3().fromBufferAttribute(pts, i).normalize();
    return new THREE.Vector3(p.x * A, p.y * B + CY, p.z * A);
  };
  for (let i = 0; i < pts.count; i += 3) {
    const t = [corner(i), corner(i + 1), corner(i + 2)];
    for (let k = 0; k < 3; k++) {
      const [a, b] = [t[k], t[(k + 1) % 3]];
      const id = [key(a), key(b)].sort().join("|");
      if (seen.has(id) || Math.max(a.y, b.y) < LOW + 0.05) continue;
      seen.add(id);
      ribs.push([a, b]);
      knots.set(key(a), a);
      knots.set(key(b), b);
    }
  }
  const tint = new THREE.Color();
  const [warm, cool] = [new THREE.Color("#ffc27a"), new THREE.Color("#5f8f92")];
  const lit = (y) => {
    const k = THREE.MathUtils.clamp((y - LOW) / (CY + B - LOW), 0, 1);
    return tint.copy(warm).lerp(cool, k ** 0.8).multiplyScalar(1.25 - k * 0.8);
  };
  const steel = new THREE.MeshBasicMaterial();
  const up = new THREE.Vector3(0, 1, 0);
  const place = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const beams = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), steel, ribs.length);
  ribs.forEach(([a, b], i) => {
    const d = b.clone().sub(a);
    const long = d.length();
    q.setFromUnitVectors(up, d.normalize());
    beams.setMatrixAt(i, place.compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(0.052, long, 0.052)));
    beams.setColorAt(i, lit((a.y + b.y) / 2));
  });
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.095, 8, 6), steel, knots.size);
  [...knots.values()].forEach((p, i) => {
    balls.setMatrixAt(i, place.makeTranslation(p.x, p.y, p.z));
    balls.setColorAt(i, lit(p.y).multiplyScalar(1.3));
  });
  const globe = new THREE.Group();
  for (const m of [beams, balls]) {
    m.position.set(X, 0, Z);
    m.computeBoundingSphere();
    globe.add(m);
  }
  root.add(globe);
  const top = CY + B;
  batch.add("metal", CYL, mat4(X, top + 0.05, Z, 0.95, 0.14, 0.95), "#2d4b48");
  batch.add("glow", CYL, mat4(X, top + 0.5, Z, 0.66, 0.74, 0.66), "#c98a3c");
  for (let i = 0; i < 10; i++) batch.add("metal", BOX, mat4(X + Math.cos(i * 0.6283) * 0.7, top + 0.5, Z + Math.sin(i * 0.6283) * 0.7, 0.08, 0.8, 0.08, 0, -i * 0.6283, 0), "#2d4b48");
  batch.add("metal", new THREE.ConeGeometry(0.98, 0.42, 20), mat4(X, top + 1.1, Z), "#2d4b48");
  things.push({ kind: "globe", at: [X, 0, Z], size: [A * 2, top + 1.2, A * 2] });

  /* ---- the wall of the old medina, and its gate ---- */
  const gx = -30;
  const wz = TOWER.z + 0.4;
  const run = (x0, x1) => {
    batch.add("plaster", BOX, mat4((x0 + x1) / 2, 3, wz, x1 - x0, 6, 1.3), "#d9b088");
    batch.add("smooth", BOX, mat4((x0 + x1) / 2, 6.05, wz, x1 - x0, 0.16, 1.5), LIME);
    const n = Math.round((x1 - x0) / 1.15);
    for (let i = 0; i < n; i++) {
      const x = x0 + ((i + 0.5) / n) * (x1 - x0);
      batch.add("plaster", BOX, mat4(x, 6.55, wz, 0.72, 0.9, 0.6), "#d9b088");
      batch.add("plaster", new THREE.ConeGeometry(0.5, 0.42, 4), mat4(x, 7.2, wz, 1, 1, 0.85, 0, Math.PI / 4, 0), "#d9b088");
    }
  };
  run(-64, gx - 3.6);
  run(gx + 3.6, TOWER.x - 2.6);
  const slab = (name, shape, depth, z, colour, ...uv) => batch.add(name, new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 }), mat4(gx, 0, z), colour, ...uv);
  slab("plaster", arch(7.4, 8.4, 3.7, 5.3), 2, wz - 1, "#cd9a66");
  slab("zellige", arch(6, 6.9, 4.1, 5.6), 0.06, wz - 1.06, 0xffffff, "world", 1.4);
  batch.add("smooth", BOX, mat4(gx, 8.5, wz, 7.8, 0.24, 2.4), LIME);
  for (let i = 0; i < 7; i++) batch.add("plaster", BOX, mat4(gx - 3.2 + i * 1.066, 9, wz, 0.66, 0.8, 0.6), "#cd9a66");
  // a lane goes on behind it
  batch.add("plaster", BOX, mat4(gx - 3.4, 3, wz + 5, 0.6, 6, 8), "#c2a892");
  batch.add("plaster", BOX, mat4(gx + 3.4, 3, wz + 5, 0.6, 6, 8), "#cfcabb");
  batch.add("wood", BOX, mat4(gx, 1.5, wz + 8.9, 2, 3, 0.2), "#1f5a49");
  batch.add("plaster", BOX, mat4(gx, 3, wz + 9.2, 7, 6, 0.4), "#d9c6a8");
  const lantern = lanterns(batch);
  for (const [dx, y, dz, c] of [[0, 4.1, 0, "#ffb347"], [-1.6, 3.5, 3.4, "#ff8a4a"], [1.5, 3.7, 5.6, "#4fd0b8"]]) lantern(gx + dx, y, wz + dz, 0.5, c);
  floorPool(gx, wz + 3, 6, 9, "#ffb866", 0.8);
  floorPool(gx, wz - 2.6, 9, 6, "#ffb866", 0.55);
  // it is lit from the ground, like the real walls
  for (let x = -60; x < -17; x += 5.4) if (Math.abs(x - gx) > 3) pool(mat4(x, 1.7, wz - 0.68, 5.6, 6, 1, 0, Math.PI), "#ff9f52", 0.55);
  for (const s of [-1, 1]) pool(mat4(gx + s * 2.9, 3, wz - 1.1, 3, 7, 1, 0, Math.PI), "#ffb866", 0.7);
  things.push({ kind: "gate", at: [gx, 0, wz], size: [7.4, 9.2, 2] });

  /* ---- the clock tower: square, twenty metres, in the form of a minaret ---- */
  const { x: tx, z: tz } = TOWER;
  const at = (dx, y, dz, w, h, d, name, colour, ...uv) => batch.add(name, BOX, mat4(tx + dx, y + h / 2, tz + dz, w, h, d), colour, ...uv);
  at(0, 0, 0, 5.2, 1.1, 5.2, "smooth", "#b9b09a");
  at(0, 1.1, 0, 4.7, 13.9, 4.7, "plaster", LIME);
  at(0, 9.6, 0, 4.95, 0.26, 4.95, "smooth", "#fff8e6");
  at(0, 14.7, 0, 5.2, 0.4, 5.2, "smooth", "#fff8e6");
  at(0, 15.1, 0, 2.5, 3, 2.5, "plaster", LIME);
  at(0, 18, 0, 2.8, 0.26, 2.8, "smooth", "#fff8e6");
  batch.add("glaze", new THREE.ConeGeometry(1.75, 1.3, 4), mat4(tx, 18.9, tz, 1, 1, 1, 0, Math.PI / 4), "#1f7a58");
  batch.add("metal", CYL, mat4(tx, 19.85, tz, 0.035, 0.7, 0.035), "#c9973a");
  for (const [y, s] of [[19.6, 0.15], [19.85, 0.11], [20.05, 0.07]]) batch.add("metal", new THREE.SphereGeometry(s, 10, 8), mat4(tx, y, tz), "#c9973a");
  const dial = face();
  const glass = new THREE.MeshBasicMaterial({ map: dial.map });
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    // something on this side: across, up, out from the wall
    const on = (name, geo, u, y, out, w, h, d, colour, ...uv) => batch.add(name, geo, mat4(tx + c * u + s * out, y, tz - s * u + c * out, w, h, d, 0, a, 0), colour, ...uv);
    for (let i = 0; i < 5; i++) on("smooth", BOX, -2.1 + i * 1.05, 15.45, 2.42, 0.56, 0.7, 0.3, LIME);
    on("zellige", BOX, 0, 10.25, 2.36, 4.5, 0.75, 0.05, 0xffffff, "world", 0.8);
    on("smooth", new THREE.CylinderGeometry(1.62, 1.62, 0.16, 40).rotateX(Math.PI / 2), 0, 12.75, 2.38, 1, 1, 1, "#23423d");
    const m = new THREE.Mesh(new THREE.CircleGeometry(1.45, 40), glass);
    m.position.set(tx + s * 2.48, 12.75, tz + c * 2.48);
    m.rotation.y = a;
    root.add(m);
    // blind arches and a slit of light
    for (const u of [-1.15, 1.15]) {
      batch.add("smooth", new THREE.ExtrudeGeometry(arch(1.7, 5.6, 1.1, 5), { depth: 0.12, bevelEnabled: false, curveSegments: 14 }), mat4(tx + c * u + s * 2.34, 3.3, tz - s * u + c * 2.34, 1, 1, 1, 0, a, 0), "#fff8e6");
      on("glow", BOX, u, 6.2, 2.36, 0.22, 1.5, 0.03, "#8a5a24");
    }
    on("glow", BOX, 0, 16.7, 1.26, 0.5, 1.3, 0.03, "#a87434");
    pool(mat4(tx + s * 2.52, 4.6, tz + c * 2.52, 5.4, 11, 1, 0, a, 0), "#ffc98a", 0.62);
    pool(mat4(tx + s * 2.54, 12.7, tz + c * 2.54, 6, 6, 1, 0, a, 0), "#ffdf9a", 0.3);
  }
  things.push({ kind: "clock", at: [tx, 0, tz], size: [5.2, 20, 5.2] });
  let told = "";
  moving.push(() => {
    const now = clockAt();
    if (now.text === told) return;
    told = now.text;
    dial.draw(now);
  });

  /* ---- benches, and lamps with five globes ---- */
  for (const [x, z, a] of [[-13.2, 21.5, 0.6], [-27.8, 21, -0.6], [-31.6, 33, -Math.PI / 2], [-13, 45, 2.5]]) {
    const [s, c] = [Math.sin(a), Math.cos(a)];
    for (const [y, d, w, h, t] of [[0.46, 0, 0.42, 0.06, 0], [0.78, -0.22, 0.05, 0.36, 0]]) batch.add("wood", BOX, mat4(x + s * d, KERB + y, z + c * d, 1.8, h, w, t, a, 0), "#7a4a2a");
    for (const u of [-0.7, 0.7]) batch.add("metal", BOX, mat4(x + c * u, KERB + 0.23, z - s * u, 0.06, 0.46, 0.4, 0, a, 0), "#17211f");
    block(x - 0.8, x + 0.8, z - 0.8, z + 0.8);
  }
  for (const [x, z] of [[-11.2, 20], [-31.5, 19], [-34, 34], [-28.5, 47], [-11, 39]]) {
    batch.add("metal", CYL, mat4(x, KERB + 0.3, z, 0.17, 0.6, 0.17), "#14211f");
    batch.add("metal", CYL, mat4(x, KERB + 2, z, 0.06, 3.6, 0.06), "#14211f");
    for (let k = 0; k < 5; k++) {
      const a = (k / 4) * Math.PI * 2;
      const o = k < 4 ? 0.46 : 0;
      batch.add("glow", new THREE.SphereGeometry(0.17, 12, 8), mat4(x + Math.cos(a) * o, KERB + (k < 4 ? 3.62 : 4.05), z + Math.sin(a) * o), "#d9a860");
      if (o) batch.add("metal", BOX, mat4(x + Math.cos(a) * 0.23, KERB + 3.42, z + Math.sin(a) * 0.23, 0.46, 0.04, 0.04, 0, -a, 0), "#14211f");
    }
    floorPool(x, z, 9, 9, "#ffd29a", 0.5, KERB + 0.03);
    block(x - 0.2, x + 0.2, z - 0.2, z + 0.2);
  }
  const birds = pigeons(root, [[X + W + 1.8, 24], [-14, 28], [-15, 42.5], [-26.5, 45.5], [-20, 20]]);
  moving.push(birds.step);
  return { globe, birds: birds.all };
}
