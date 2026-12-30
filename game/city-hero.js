// The detective. Body, face, gloves and shoes are sculpted; the skirt of the coat is cloth that swings by itself;
// feet and hands are told where to be, and knees and elbows follow.
// Everything is in the detective's own frame: feet on the ground at the origin, looking towards +z.
import * as THREE from "three";
import { cloth } from "./city-people.js";
import { rand } from "./city-kit.js";
import { outline } from "./star.js";
import { ball, bend, carve, egg, lay, limb, melt, mix, ramp, skin } from "./city-sculpt.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rgb = (c, k = 1) => {
  const q = new THREE.Color(c).multiplyScalar(k);
  return [q.r, q.g, q.b];
};
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const COAT = rgb("#9b6f45");
const EDGE = rgb("#5a3f22");
const LINING = "#5a1c16";
const LEATHER = rgb("#4d2c17");
const GLOVE = rgb("#2f1d13");
const BRASS = rgb("#c69a45");
const SKIN = rgb("#b67b52");
// the scarf: wool in the colours of a Middle Atlas rug
const WOOL = ["#7d1c1a", "#7d1c1a", "#d9a441", "#7d1c1a", "#1d4f52", "#efe2c4", "#1d4f52", "#7d1c1a"].map((c) => rgb(c));
const HAIR = rgb("#15100d");

/* ---- the body at rest, arms held a little away ---- */
const UPPER = 0.29;
const FORE = 0.265;
const THIGH = 0.43;
const SHIN = 0.42;
const HIP = 0.918;
const ANKLE = 0.085;
const WAIST = 1.0;
const FRONT = V(0, 0, 1);
const shoulder = (s) => V(s * 0.178, 1.415, -0.012);
const armLine = (s) => V(s * 0.46, -0.885, 0.07).normalize();

// half width and half depth of the coat, from the belt to the neck
const FORM = [[0.94, 0.17, 0.132], [1.0, 0.163, 0.126], [1.06, 0.16, 0.124], [1.16, 0.173, 0.134], [1.28, 0.19, 0.142], [1.36, 0.19, 0.134], [1.42, 0.158, 0.11], [1.465, 0.105, 0.09], [1.5, 0.076, 0.078], [1.56, 0.07, 0.074]];
const form = (y) => {
  let i = 1;
  while (i < FORM.length - 1 && FORM[i][0] < y) i++;
  const [y0, w0, d0] = FORM[i - 1];
  const [y1, w1, d1] = FORM[i];
  const t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
  return [mix(w0, w1, t), mix(d0, d1, t)];
};
const trunk = (x, y, z) => {
  const [w, d] = form(y);
  // the back is flatter than the chest
  const v = (z + 0.008) / (d * (z < 0 ? 0.94 : 1));
  const k = Math.sqrt((x / w) ** 2 + v * v);
  return Math.max((k - 1) * Math.min(w, d) * 0.92, 0.975 - y, y - 1.505);
};
const LIMBS = [1, -1].map((s) => {
  const a = shoulder(s);
  const l = armLine(s);
  const end = (d) => a.clone().addScaledVector(l, d).toArray();
  return { a, l, from: a.toArray(), elbow: end(UPPER), wrist: end(UPPER + FORE - 0.012) };
});
const limbOf = (x) => LIMBS[x > 0 ? 0 : 1];
const sleeve = (x, y, z, { l, from, elbow, wrist: c }) => {
  const arm = melt(limb(x, y, z, from, elbow, 0.07, 0.058), limb(x, y, z, elbow, c, 0.058, 0.053), 0.03);
  // cut the cuff square
  return Math.max(arm, (x - c[0]) * l.x + (y - c[1]) * l.y + (z - c[2]) * l.z);
};
const along = (x, y, z, { a, l }) => (x - a.x) * l.x + (y - a.y) * l.y + (z - a.z) * l.z;
// straps, storm flap and cuffs stand a little off the coat
const raised = (x, y, z) => {
  const flap = (z < 0 ? ramp(1.262, 1.274, y + Math.abs(x) * 0.1) : x < 0 ? ramp(1.285, 1.297, y - x * 0.35) * ramp(0.02, 0.04, -x) : 0) * ramp(1.47, 1.45, y);
  return flap * 0.006;
};
const cuff = (x, y, z) => {
  const q = limbOf(x);
  const t = along(x, y, z, q);
  return ramp(UPPER + 0.155, UPPER + 0.163, t) * 0.006;
};
const coat = (x, y, z) => {
  const t = trunk(x, y, z) - (y > 1.2 ? raised(x, y, z) : 0);
  if (Math.abs(x) < 0.07) return t;
  // creases where the sleeve bends
  const k = along(x, y, z, limbOf(x));
  const fold = Math.sin(k * 150 + z * 40) * 0.0022 * ramp(0.11, 0.02, Math.abs(k - UPPER));
  return melt(t, sleeve(x, y, z, limbOf(x)) - cuff(x, y, z) + fold, 0.045);
};
const BONES = ["hips", "chest", "head", "upR", "lowR", "handR", "upL", "lowL", "handL", "thighR", "shinR", "footR", "thighL", "shinL", "footL"];
const B = Object.fromEntries(BONES.map((n, i) => [n, i]));
const coatHold = (x, y, z) => {
  const low = ramp(1.12, 0.99, y);
  const s = x > 0 ? 1 : -1;
  const q = limbOf(x);
  const t = along(x, y, z, q);
  const arm = Math.abs(x) < 0.06 ? 0 : ramp(-0.035, 0.035, trunk(x, y, z) - sleeve(x, y, z, limbOf(x))) * ramp(-0.05, 0.09, t);
  const fore = arm * ramp(UPPER - 0.05, UPPER + 0.05, t);
  const [u, f] = s > 0 ? [B.upR, B.lowR] : [B.upL, B.lowL];
  return [[B.chest, (1 - arm) * (1 - low)], [B.hips, (1 - arm) * low], [u, arm - fore], [f, fore]];
};
// tell every point of a shape which bones it follows
function hold(g, weigh) {
  const p = g.attributes.position;
  const si = new Uint16Array(p.count * 4);
  const sw = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) weigh(p.getX(i), p.getY(i), p.getZ(i)).forEach(([b, w], k) => ((si[i * 4 + k] = b), (sw[i * 4 + k] = w)));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
  return g;
}
// a sheet through rows of points, all rows equally long; colour may be a function of [row, column]
function sheet(rows, colour) {
  const n = rows[0].length;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(rows.flat(2), 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(rows.flatMap((r, j) => r.flatMap((_, i) => (typeof colour === "function" ? colour(j, i) : colour))), 3));
  const ix = [];
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      ix.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
    }
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
const join = (list) => {
  const g = new THREE.BufferGeometry();
  const ix = [];
  let from = 0;
  const all = {};
  for (const q of list) {
    if (!q.index) q.setIndex([...Array(q.attributes.position.count).keys()]);
    for (const k of Object.keys(list[0].attributes)) (all[k] ??= []).push(...q.attributes[k].array);
    for (const i of q.index.array) ix.push(i + from);
    from += q.attributes.position.count;
  }
  for (const [k, a] of Object.entries(all)) g.setAttribute(k, k === "skinIndex" ? new THREE.Uint16BufferAttribute(a, 4) : new THREE.Float32BufferAttribute(a, k === "skinWeight" ? 4 : 3));
  g.setIndex(ix);
  return g;
};
const tint = (g, c) => {
  g.deleteAttribute("uv");
  g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => c).flat(), 3));
  return g;
};
// the front of the coat at (x, y), found by coming in from the street
const front = (x, y, lift = 0) => {
  let z = 0.2;
  for (let i = 0; i < 60; i++) {
    const d = coat(x, y, z) - lift;
    if (d < 0.0004) break;
    z -= Math.max(0.0006, d * 0.8);
  }
  return z;
};
// cloth laid on the chest. rows: [height, from x, to x, lift]
const FINE = 6;
const laid = (rows, colour, across = 7) => {
  const all = rows.flatMap((r, j) => (j ? Array.from({ length: FINE }, (_, k) => r.map((v, c) => mix(rows[j - 1][c], v, (k + 1) / FINE))) : [r]));
  return sheet(all.map(([y, a, b, lift]) => Array.from({ length: across + 1 }, (_, i) => {
    const x = mix(a, b, i / across);
    return [x, y, front(x, y, lift)];
  })), typeof colour === "function" ? (j, i) => colour(Math.round(j / FINE), i) : colour);
};

// the top of the shoulder at (x, z), found by coming down from above
const top = (x, z) => {
  let y = 1.54;
  for (let i = 0; i < 60; i++) {
    const d = coat(x, y, z);
    if (d < 0.0004) break;
    y -= Math.max(0.0006, d * 0.8);
  }
  return y;
};

function upperCoat() {
  const g = skin(coat, [-0.5, 0.955, -0.2], [0.5, 1.53, 0.2], 0.0125, (x, y, z) => {
    const r = y > 1.2 ? raised(x, y, z) : 0;
    return r > 0.0008 && r < 0.005 ? blend(COAT, EDGE, 0.7) : COAT;
  });
  const parts = [g];
  // shirt and tie, seen in the opening
  parts.push(laid([[1.2, -0.012, 0.012, 0.0015], [1.28, -0.035, 0.035, 0.0015], [1.38, -0.055, 0.055, 0.0015], [1.45, -0.056, 0.056, 0.0015], [1.485, -0.05, 0.05, 0.002]], rgb("#d8cdb4")));
  parts.push(laid([[1.2, -0.003, 0.003, 0.006], [1.235, -0.021, 0.021, 0.008], [1.35, -0.016, 0.016, 0.009], [1.452, -0.011, 0.011, 0.011]], (j, i) => rgb("#5f1a18", (i + j) % 2 ? 1 : 0.8)));
  parts.push(laid([[1.448, -0.012, 0.012, 0.016], [1.462, -0.019, 0.019, 0.018], [1.485, -0.015, 0.015, 0.013]], rgb("#6d1f1c")));
  // lapels fold back from the top button; the right front lies over the left
  for (const s of [-1, 1]) {
    const rows = [[1.165, 0.002, 0.006, 0.004], [1.2, 0.012, 0.045, 0.008], [1.26, 0.026, 0.082, 0.011], [1.345, 0.042, 0.122, 0.012], [1.37, 0.046, 0.13, 0.012], [1.378, 0.047, 0.094, 0.012], [1.394, 0.049, 0.112, 0.013], [1.44, 0.052, 0.104, 0.015], [1.475, 0.05, 0.084, 0.016]];
    parts.push(laid(rows.map(([y, a, b, l]) => (s > 0 ? [y, a, b, l] : [y, -b, -a, l])), (j, i) => blend(COAT, EDGE, (s > 0 ? i === 7 : i === 0) || j === 5 ? 1 : 0.35), 7));
  }
  parts.push(laid([[1.17, 0.0, 0.085, 0.005], [1.12, 0.0, 0.084, 0.005], [1.07, 0.0, 0.083, 0.005]], (j, i) => (i === 7 ? EDGE : COAT)));
  for (const y of [1.085, 1.145, 1.205]) for (const x of [-0.06 - (y - 1.085) * 0.12, 0.066 + (y - 1.085) * 0.12]) parts.push(tint(new THREE.SphereGeometry(0.0118, 12, 8).scale(1, 1, 0.5).translate(x, y, front(x, y, 0.009) + 0.003), rgb("#3b2012")));
  for (const s of [-1, 1]) parts.push(tint(new THREE.SphereGeometry(0.008, 10, 8).scale(1, 0.7, 1).translate(s * 0.118, top(s * 0.118, -0.012) + 0.01, -0.012), BRASS));
  // a leather-edged strap and a buckle round each cuff
  for (const s of [-1, 1]) {
    const q2 = limbOf(s);
    const l = new THREE.Vector3(q2.l.x, q2.l.y, q2.l.z).normalize();
    const u = new THREE.Vector3(0, 0, 1).addScaledVector(l, -l.z).normalize();
    const v = new THREE.Vector3().crossVectors(l, u);
    const at = (a, t, lift) => {
      const d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
      const o = new THREE.Vector3(q2.a.x, q2.a.y, q2.a.z).addScaledVector(l, t);
      let k = 0.03;
      while (k < 0.1 && sleeve(o.x + d.x * k, o.y + d.y * k, o.z + d.z * k, q2) < lift) k += 0.001;
      return o.addScaledVector(d, k);
    };
    const T = UPPER + 0.118;
    parts.push(sheet([[-0.013, 0], [-0.011, 0.007], [0.011, 0.007], [0.013, 0]].map(([t, lift]) => Array.from({ length: 29 }, (_, i) => at((i / 28) * Math.PI * 2, T + t, lift).toArray())), (j) => (j === 0 || j === 3 ? EDGE : blend(COAT, EDGE, 0.55))));
    const b = at(0.5, T, 0.009);
    parts.push(tint(new THREE.TorusGeometry(0.0135, 0.0025, 6, 4).rotateZ(Math.PI / 4).translate(b.x, b.y, b.z), BRASS));
  }
  // the storm flap on the right breast, and the yoke across the back, both with a stitched edge
  parts.push(laid([[1.425, 0.1, 0.158, 0.009], [1.36, 0.104, 0.172, 0.012], [1.3, 0.1, 0.17, 0.015], [1.262, 0.088, 0.15, 0.016], [1.252, 0.086, 0.146, 0.008]], (j, i) => (j >= 3 || i === 0 ? EDGE : blend(COAT, EDGE, 0.12))));
  const yoke = [[1.44, 0.11, 0.006], [1.38, 0.16, 0.009], [1.31, 0.168, 0.012], [1.262, 0.16, 0.014], [1.25, 0.158, 0.007]].map(([y, half, lift], j) => Array.from({ length: 23 }, (_, i) => {
    const k = i / 11 - 1;
    const yy = y - (j > 1 ? 0.03 * (1 - k * k) : 0);
    const [w2, d2] = form(yy);
    const x = -k * half;
    return [x, yy, -Math.sqrt(Math.max(0, 1 - (x / (w2 + 0.012)) ** 2)) * (d2 * 0.94 + lift) - 0.008];
  }));
  parts.push(sheet(yoke, (j) => (j >= 3 ? EDGE : blend(COAT, EDGE, 0.12))));
  // shoulder straps, each with a button
  for (const s of [-1, 1]) {
    const rows = [0, 0.25, 0.5, 0.75, 1].map((t) => [-0.021, -0.017, 0.017, 0.021].map((z, i) => [s * mix(0.105, 0.2, t), top(s * mix(0.105, 0.2, t), -0.012 + z * s) + (i === 1 || i === 2 ? 0.007 : 0.001), -0.012 + z * s]));
    parts.push(sheet(rows, (j, i) => (i === 0 || i === 3 || j === 4 ? EDGE : blend(COAT, EDGE, 0.2))));
  }
  // the collar stands up against the rain, open at the throat
  const ring = Array.from({ length: 27 }, (_, i) => -2.62 + (i / 26) * 5.24);
  const wrap = (r, y) => ring.map((a) => {
    const up = ramp(2.75, 1.4, Math.abs(a));
    return [Math.sin(a) * (r + 0.006), y * (0.35 + 0.65 * up) + 1.462 - 0.012 * (1 - up), -Math.cos(a) * (r * 1.02) - 0.012 - y * 0.12];
  });
  parts.push(sheet([wrap(0.083, -0.02), wrap(0.088, 0.03), wrap(0.099, 0.075), wrap(0.112, 0.094), wrap(0.115, 0.092), wrap(0.12, 0.06), wrap(0.123, 0.02)], (j) => (j === 3 || j === 4 ? EDGE : blend(COAT, EDGE, 0.3))));
  const girth = Array.from({ length: 41 }, (_, i) => (i / 40) * Math.PI * 2);
  const round = (y, lift) => girth.map((a) => {
    const [w, d] = form(y);
    return [Math.sin(a) * (w + lift), y, Math.cos(a) * (d * (Math.cos(a) < 0 ? 0.94 : 1) + lift) - 0.008];
  });
  // the strap of the satchel, over the right shoulder and down to the left hip
  const slung = (off, lift) => girth.map((a) => {
    const [ux, uy] = [0.5, 0.866];
    const [c, d] = [Math.cos(a), Math.sin(a)];
    const o = [0.012 + uy * off, 1.25 - ux * off, -0.008];
    let k = 0.06;
    while (k < 0.34 && trunk(o[0] + ux * c * k, o[1] + uy * c * k, o[2] + d * k) < lift * (d > 0 ? 1.5 : 1)) k += 0.001;
    return [o[0] + ux * c * k, o[1] + uy * c * k, o[2] + d * k];
  });
  const strap = sheet([slung(0.0145, 0.005), slung(0.013, 0.011), slung(0, 0.0125), slung(-0.013, 0.011), slung(-0.0145, 0.005)], (j) => (j === 2 ? blend(LEATHER, BRASS, 0.12) : j === 1 || j === 3 ? rgb("#2b170b") : LEATHER));
  // the scarf, wound once and tucked in
  const wound = [[0.062, 1.452, 0.4], [0.082, 1.462, 0.7], [0.093, 1.483, 1], [0.09, 1.506, 1], [0.076, 1.522, 0.8], [0.06, 1.522, 0.5]].map(([r2, y, k]) => girth.map((a) => [Math.sin(a) * (r2 + 0.003 * Math.sin(a * 9 + y * 200) * k), y - 0.022 * Math.max(0, Math.cos(a)) + 0.004 * Math.sin(a * 2 + 0.8) * k, Math.cos(a) * (r2 * 1.04 + 0.004 * Math.sin(a * 7) * k) - 0.004]));
  const muffler = sheet(wound, (j, i) => WOOL[Math.floor(i / 2.5) % 8]);
  const end = laid([[1.46, -0.044, 0.014, 0.024], [1.42, -0.052, 0.004, 0.028], [1.34, -0.058, -0.006, 0.026], [1.27, -0.062, -0.012, 0.023], [1.262, -0.062, -0.012, 0.012]], WOOL[0]);
  {
    const c = end.attributes.color;
    for (let i = 0; i < c.count; i++) c.setXYZ(i, ...WOOL[Math.floor((1.47 - end.attributes.position.getY(i)) / 0.0125) % 8]);
  }
  const belt = [];
  belt.push(sheet([round(1.052, 0.002), round(1.05, 0.009), round(1.03, 0.011), round(1.008, 0.0095), round(1.004, 0.001)], (j) => (j === 1 || j === 3 ? rgb("#3a2010") : LEATHER)));
  belt.push(tint(new THREE.TorusGeometry(0.027, 0.0045, 8, 4).rotateZ(Math.PI / 4).scale(1.05, 1, 1).translate(0.0, 1.03, 0.143), BRASS));
  // the end of the belt, pushed through and hanging
  belt.push(sheet([[0.03, 1.046, 0.141], [0.085, 1.042, 0.128], [0.1, 1.0, 0.133], [0.108, 0.93, 0.146], [0.112, 0.89, 0.15]].map(([x, y, z], i) => [[x - (i > 1 ? 0.018 : 0), y - (i > 1 ? 0 : 0.018), z + 0.001], [x + (i > 1 ? 0.018 : 0), y + (i > 1 ? 0 : 0.018), z - 0.004]]), LEATHER));
  // rings the straps used to carry maps on
  for (const x of [-0.1, 0.13]) belt.push(tint(new THREE.TorusGeometry(0.014, 0.003, 6, 12).rotateY(x * 2.4).translate(x, 0.995, form(1)[1] * Math.sqrt(1 - (x / 0.17) ** 2) + 0.004), BRASS));
  // straps and scarf stay on the chest when an arm goes up
  const chestOnly = (x, y) => [[B.chest, 1 - ramp(1.12, 0.99, y)], [B.hips, ramp(1.12, 0.99, y)]];
  for (const q of [strap, muffler, end]) hold(q, chestOnly);
  for (const q of belt) hold(q, () => [[B.hips, 1]]);
  for (const q of parts) hold(q, coatHold);
  return join([...parts, strap, muffler, end, ...belt]);
}

/* ---- the head, measured from the top of the neck ---- */
const speck = (x, y, z) => Math.sin(x * 911 + y * 317) * Math.sin(y * 743 - z * 521) * Math.sin(z * 877 + x * 269);
const beard = (x, y, z) => {
  const ax = Math.abs(x);
  // full on the jaw, up to the ear in a narrow strip; the line on the cheek is never quite straight
  const rough = speck(x, y, z) * 0.004;
  const jaw = ramp(0.007, -0.009, y - (0.03 + ramp(0.07, -0.005, z) * 0.05) + rough) * ramp(-0.02, -0.004, z);
  const lip = ramp(0.034, 0.025, ax) * ramp(0.0625, 0.056, y + ax * 0.12 + rough) * ramp(0.0435, 0.0465, y) * ramp(0.056, 0.066, z);
  const mouth = ramp(0.025, 0.019, ax) * ramp(0.0088, 0.006, Math.abs(y - 0.037)) * ramp(0.05, 0.06, z);
  return Math.max(jaw * (1 - mouth) * ramp(-0.012, 0.002, y), lip);
};
const earAt = (ax, y, z) => egg(ax, y, z, 0.0765, 0.091, -0.01, 0.011, 0.031, 0.02);
// in front of the ear, from the beard up to the hat
const temple = (ax, y, z) => ramp(0.052, 0.061, ax + ramp(0.1, 0.15, y) * 0.012) * ramp(0.031, 0.02, z + speck(ax, y, z) * 0.003) * ramp(-0.004, 0.006, z) * ramp(0.04, 0.056, y) * ramp(0, 0.007, earAt(ax, y, z));
const mane = (x, y, z) => Math.max(temple(Math.abs(x), y, z) * 0.7, ramp(0.004, -0.008, z + 0.012 - ramp(0.09, 0.13, y) * 0.03) * ramp(0.016, 0.045, y) * ramp(0.052, 0.062, Math.abs(x) + ramp(-0.02, -0.06, z) * 0.08) * ramp(0.002, 0.009, earAt(Math.abs(x), y, z)));
const face = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, 0, 0.125, -0.012, 0.0755, 0.097, 0.097);
  d = melt(d, egg(x, y, z, 0, 0.05, 0.018, 0.052, 0.056, 0.064), 0.045);
  // chin, corners of the jaw, cheekbones and the hollow under them
  d = melt(d, egg(x, y, z, 0, 0.004, 0.066, 0.021, 0.015, 0.016), 0.03);
  d = melt(d, ball(ax, y, z, 0.05, 0.028, 0.004, 0.014), 0.03);
  d = melt(d, egg(ax, y, z, 0.046, 0.076, 0.055, 0.021, 0.0125, 0.019), 0.022);
  d = carve(d, ball(ax, y, z, 0.066, 0.047, 0.068, 0.0145), 0.026);
  // brow, eye sockets
  d = melt(d, limb(ax, y, z, [0.01, 0.114, 0.0845], [0.051, 0.1175, 0.06], 0.0095, 0.0085), 0.016);
  d = carve(d, egg(ax, y, z, 0.031, 0.098, 0.1035, 0.0195, 0.0145, 0.0185), 0.012);
  // nose, with a slight bridge
  d = melt(d, limb(x, y, z, [0, 0.11, 0.084], [0, 0.092, 0.0985], 0.0068, 0.0085), 0.013);
  d = melt(d, limb(x, y, z, [0, 0.092, 0.0985], [0, 0.071, 0.108], 0.0082, 0.0092), 0.01);
  d = melt(d, ball(x, y, z, 0, 0.0675, 0.1095, 0.0098), 0.007);
  d = melt(d, egg(ax, y, z, 0.0125, 0.065, 0.0985, 0.0068, 0.0062, 0.009), 0.006);
  d = carve(d, ball(ax, y, z, 0.0062, 0.0585, 0.1055, 0.0028), 0.003);
  // the fold from the nose to the mouth, and the lips
  d = carve(d, limb(ax, y, z, [0.019, 0.064, 0.096], [0.031, 0.044, 0.09], 0.0022, 0.0018), 0.007);
  d = melt(d, egg(x, y, z, 0, 0.0405, 0.083, 0.0225, 0.0043, 0.0095), 0.006);
  d = melt(d, egg(x, y, z, 0, 0.0318, 0.0822, 0.0185, 0.0055, 0.0095), 0.005);
  const ear = Math.max(earAt(ax, y, z), -egg(ax, y, z, 0.0875, 0.093, -0.006, 0.008, 0.021, 0.0115));
  d = melt(d, ear, 0.006);
  d = melt(d, ball(ax, y, z, 0.0745, 0.066, -0.002, 0.0065), 0.008);
  d = melt(d, limb(x, y, z, [0, 0.03, -0.016], [0, -0.09, -0.026], 0.052, 0.056), 0.03);
  const strand = Math.sin(x * 760 + z * 420) * Math.sin(y * 260 + x * 300);
  return d - beard(x, y, z) * (0.0035 + strand * 0.0007) - mane(x, y, z) * (0.0075 + strand * 0.0011);
};
function headShape() {
  const lips = rgb("#8a4a3b");
  const deep = rgb("#5d3522");
  const grey = rgb("#4c423a");
  return skin(face, [-0.105, -0.075, -0.125], [0.105, 0.2, 0.13], 0.0036, (x, y, z) => {
    let c = blend(SKIN, rgb("#c98f63"), 0.35 * ramp(0.12, 0.15, y));
    const ax = Math.abs(x);
    c = blend(c, rgb("#a04f34"), 0.38 * ramp(0.03, 0.0, Math.hypot(ax - 0.045, y - 0.07)) + 0.4 * ramp(0.02, 0.004, Math.hypot(x, y - 0.068, z - 0.11)) + 0.4 * ramp(0.066, 0.08, ax) * ramp(0.125, 0.1, y));
    c = blend(c, deep, 0.5 * ramp(0.021, 0.009, Math.hypot(ax - 0.031, (y - 0.099) * 1.25)) * ramp(0.04, 0.06, z));
    c = blend(c, deep, 0.8 * ramp(0.0045, 0.0025, Math.hypot(ax - 0.0062, y - 0.0585)) * ramp(0.09, 0.1, z));
    c = blend(c, lips, ramp(0.022, 0.016, ax) * ramp(0.0085, 0.005, Math.abs(y - 0.036)) * ramp(0.06, 0.07, z));
    c = blend(c, rgb("#3c1a14"), 0.8 * ramp(0.02, 0.014, ax) * ramp(0.0017, 0.0008, Math.abs(y - 0.0366)) * ramp(0.06, 0.07, z));
    // eyebrows: thick near the nose, thin at the temple
    const arch = 0.1172 + ramp(0.012, 0.036, ax) * 0.0042 - ramp(0.038, 0.056, ax) * 0.007;
    c = blend(c, HAIR, 0.95 * ramp(1, 0.55, Math.abs(y - arch + speck(x, y, z) * 0.0008) / mix(0.0058, 0.0032, ramp(0.014, 0.056, ax))) * ramp(0.009, 0.013, ax) * ramp(0.058, 0.052, ax) * ramp(0.035, 0.05, z));
    const b = beard(x, y, z);
    c = blend(c, blend(HAIR, grey, 0.35 * ramp(0.018, 0.0, ax) * ramp(0.03, 0.01, y) + 0.25 * Math.max(0, speck(x * 0.7, y, z))), ramp(0.1, 0.75, b + speck(x, y * 1.3, z) * 0.12) * 0.92);
    const m = mane(x, y, z);
    return blend(c, blend(HAIR, grey, 0.4 * ramp(0.05, -0.01, Math.abs(z + 0.01)) * ramp(0.1, 0.06, y)), ramp(0.2, 0.6, m + speck(x, y, z) * 0.1));
  });
}
function hatShape() {
  const FELT = rgb("#4a2d1c");
  const around = 56;
  const A = Array.from({ length: around + 1 }, (_, i) => (i / around) * Math.PI * 2);
  // brim: down in front, up at the sides and the back
  const brim = (t, under) => A.map((a) => {
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const rx = mix(0.0865, 0.148, t);
    const rz = mix(0.104, c > 0 ? 0.174 : 0.16, t);
    const curl = t * t * (c > 0 ? -0.027 * c * c + 0.022 * s * s * (1 - c * c * 0.5) : 0.016 * c * c + 0.02 * s * s);
    return [s * rx, curl - (under ? 0.0045 : 0) + 0.003 * Math.sin(a * 3 + 1) * t, c * rz];
  });
  // crown: a crease from front to back, and a pinch on both sides of the front
  const crown = (t) => A.map((a) => {
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const k = t < 0.72 ? 1 - 0.1 * (t / 0.72) ** 2 : 0.9 * Math.sqrt(Math.max(0, 1 - ((t - 0.72) / 0.28) ** 2 * 0.999));
    const pinch = 0.3 * Math.exp(-(((Math.abs(Math.atan2(s, c)) - 0.62) / 0.3) ** 2)) * ramp(0.25, 0.75, t);
    const x = s * 0.0855 * k * (1 - pinch);
    const z = c * 0.104 * k * (1 - pinch * 0.5);
    const top = 0.094 * (t < 0.72 ? (t / 0.72) * 0.84 : 0.84 + 0.16 * Math.sin(((t - 0.72) / 0.28) * Math.PI * 0.5));
    return [x, top - 0.026 * Math.exp(-((x / 0.024) ** 2)) * ramp(0.65, 0.95, t) * (1 - 0.35 * Math.abs(z / 0.1)) + z * 0.05 * t, z];
  });
  const rows = [brim(0, true), brim(0.5, true), brim(0.95, true), brim(1, true), brim(1, false), brim(0.9, false), brim(0.5, false), brim(0.15, false), brim(0, false)];
  for (let i = 1; i <= 18; i++) rows.push(crown(i / 18));
  const g = sheet(rows, (j) => (j > 1 && j < 5 ? blend(FELT, HAIR, 0.35) : blend(FELT, HAIR, j < 2 ? 0.3 : 0)));
  const band = (y, r) => A.map((a) => [Math.sin(a) * (0.0875 - y * 0.03) * r, y, Math.cos(a) * (0.1045 - y * 0.03) * r]);
  const strip = sheet([band(0.001, 1.0), band(0.002, 1.04), band(0.024, 1.035), band(0.025, 0.98)], rgb("#1c1210"));
  // the bow on the left
  const bow = sheet([0.003, 0.0125, 0.022].map((y) => [-0.03, -0.022, -0.004, 0, 0.004, 0.022, 0.03].map((z) => [0.09 + 0.006 * Math.cos(z * 90) - y * 0.04, y, z])), (j, i) => rgb("#1c1210", i === 3 ? 0.5 : 1.3));
  // faces that look inwards are seen from below, so both sides are drawn
  return join([g, strip, bow]).rotateX(-0.035).rotateZ(-0.045).translate(0, 0.1485, -0.004);
}
function handShape(s) {
  const f = [-0.027, -0.009, 0.009, 0.026];
  const grip = (x, y, z) => {
    let d = egg(x, y, z, 0, -0.042, 0.0, 0.037, 0.045, 0.0185);
    d = melt(d, limb(x, y, z, [0, 0.01, 0], [0, -0.02, 0], 0.03, 0.03), 0.02);
    f.forEach((q, i) => {
      const l = [0.92, 1, 0.97, 0.82][i];
      let k = limb(x, y, z, [q, -0.072, 0.002], [q * 1.02, -0.072 - 0.034 * l, 0.013], 0.0102, 0.0095);
      k = melt(k, limb(x, y, z, [q * 1.02, -0.072 - 0.034 * l, 0.013], [q, -0.1 * l - 0.004, 0.036], 0.0095, 0.009), 0.004);
      k = melt(k, limb(x, y, z, [q, -0.1 * l - 0.004, 0.036], [q * 0.96, -0.078, 0.042], 0.009, 0.008), 0.004);
      d = melt(d, k, 0.006);
    });
    const t = -s;
    d = melt(d, limb(x, y, z, [t * 0.028, -0.026, 0.006], [t * 0.04, -0.058, 0.026], 0.0135, 0.0115), 0.012);
    return melt(d, limb(x, y, z, [t * 0.04, -0.058, 0.026], [t * 0.027, -0.084, 0.042], 0.0115, 0.0095), 0.005);
  };
  return skin(grip, [-0.065, -0.13, -0.035], [0.065, 0.03, 0.065], 0.0062, (x, y) => (y > -0.004 ? blend(GLOVE, HAIR, 0.5) : GLOVE));
}
const shoe = (x, y, z) => {
  let d = egg(x, y, z, 0, -0.048, 0.082, 0.043, 0.031, 0.1);
  d = melt(d, egg(x, y, z, 0, -0.04, -0.012, 0.037, 0.044, 0.05), 0.04);
  d = melt(d, limb(x, y, z, [0, 0.0, -0.008], [0, 0.05, -0.01], 0.036, 0.038), 0.04);
  d -= y < -0.066 ? 0.0055 : 0;
  return Math.max(d, -(y + ANKLE - 0.002));
};
function legsShape() {
  const CLOTH = rgb("#23272e");
  const list = [];
  for (const s of [1, -1]) {
    const rows = [];
    const n = 22;
    for (let j = 0; j <= 26; j++) {
      const t = j / 26;
      const y = mix(HIP + 0.04, 0.075, t);
      const r = t < 0.5 ? mix(0.092, 0.068, ramp(0, 1, t * 2)) : mix(0.068, 0.076, ramp(0, 1, t * 2 - 1));
      rows.push(Array.from({ length: n + 1 }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        const press = 0.007 * Math.abs(Math.cos(a)) ** 14;
        const slack = 0.003 * Math.sin(y * 95 + a * 2 + s) * (ramp(0.16, 0.06, Math.abs(y - 0.49)) + ramp(0.24, 0.1, y) * 1.6);
        return [s * 0.088 + Math.sin(a) * (r + slack), y, Math.cos(a) * (r + press + slack) * 1.02 + (y < 0.2 ? (0.2 - y) * 0.06 : 0)];
      }));
    }
    const [t, k] = s > 0 ? [B.thighR, B.shinR] : [B.thighL, B.shinL];
    const knee = HIP - THIGH;
    list.push(hold(sheet(rows, (j) => (j > 24 ? blend(CLOTH, HAIR, 0.4) : CLOTH)), (x, y) => {
      const w = ramp(knee + 0.055, knee - 0.055, y);
      return [[t, 1 - w], [k, w]];
    }));
    const g = skin(shoe, [-0.06, -0.095, -0.075], [0.06, 0.06, 0.2], 0.0085, (x, y) => (y < -0.062 ? rgb("#0a0706") : rgb("#24130b")));
    list.push(hold(g.translate(s * 0.088, ANKLE, 0), () => [[s > 0 ? B.footR : B.footL, 1]]));
  }
  return join(list);
}

/* ---- the skirt of the coat: cloth hung from the belt ---- */
const ACROSS = 41;
const DOWN = 10;
const LONG = 0.5;
const VENT = [20, 21]; // the slit at the back is between these two
function makeSkirt() {
  const n = ACROSS * (DOWN + 1);
  const rest = new Float32Array(n * 3);
  const at = (j, i) => j * ACROSS + i;
  for (let j = 0; j <= DOWN; j++)
    for (let i = 0; i < ACROSS; i++) {
      const t = j / DOWN;
      // the two fronts overlap by a hand
      const u = i / (ACROSS - 1);
      const a = mix(-0.3, Math.PI * 2 + 0.3, u) - (i > VENT[0] ? 0.05 : i <= VENT[0] ? -0.05 : 0) * ramp(0, 10, Math.min(i, ACROSS - 1 - i));
      const over = u > 0.9 ? 0.01 : 0;
      const pleat = 1 + 0.035 * t * Math.sin(a * 6 + 0.7);
      rest.set([Math.sin(a) * (mix(0.166, 0.262, t ** 0.85) * pleat + over), 1.026 - t * LONG, Math.cos(a) * (mix(0.13, 0.215, t ** 0.85) * pleat + over) - 0.008], at(j, i) * 3);
    }
  const g = new THREE.BufferGeometry();
  const out = new Float32Array(rest);
  const col = new Float32Array(n * 3);
  for (let j = 0; j <= DOWN; j++)
    for (let i = 0; i < ACROSS; i++) {
      col.set(j === DOWN || i === ACROSS - 1 ? EDGE : COAT, at(j, i) * 3);
    }
  const ix = [];
  const slit = (j, i) => i === VENT[0] && j >= 4;
  for (let j = 0; j < DOWN; j++)
    for (let i = 0; i < ACROSS - 1; i++) {
      if (slit(j, i)) continue;
      const a = at(j, i);
      ix.push(a, a + ACROSS, a + 1, a + 1, a + ACROSS, a + ACROSS + 1);
    }
  g.setAttribute("position", new THREE.BufferAttribute(out, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  const mat = cloth();
  mat.side = THREE.DoubleSide;
  const wool = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    wool(s, r);
    const l = new THREE.Color(LINING);
    s.fragmentShader = s.fragmentShader.replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n if (!gl_FrontFacing) { diffuseColor.rgb = vec3(${l.r.toFixed(4)}, ${l.g.toFixed(4)}, ${l.b.toFixed(4)}); roughnessFactor = .42; }`);
  };
  const mesh = new THREE.Mesh(g, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  // threads: [a, b, length, stiffness]
  const ties = [];
  const tie = (a, b, k) => ties.push([a, b, Math.hypot(rest[a * 3] - rest[b * 3], rest[a * 3 + 1] - rest[b * 3 + 1], rest[a * 3 + 2] - rest[b * 3 + 2]), k]);
  for (let j = 0; j <= DOWN; j++)
    for (let i = 0; i < ACROSS; i++) {
      if (j < DOWN) tie(at(j, i), at(j + 1, i), 1);
      if (i < ACROSS - 1 && j && !slit(j, i)) tie(at(j, i), at(j, i + 1), 0.8);
      if (i < ACROSS - 1 && j < DOWN && !slit(j, i)) tie(at(j, i), at(j + 1, i + 1), 0.25), tie(at(j, i + 1), at(j + 1, i), 0.25);
      if (j < DOWN - 1) tie(at(j, i), at(j + 2, i), 0.18);
    }
  return { mesh, rest, out, ties, now: new Float32Array(n * 3), was: new Float32Array(n * 3), fresh: true, n };
}

export function detective() {
  const root = new THREE.Group();
  const bones = BONES.map((name) => Object.assign(new THREE.Bone(), { name }));
  const bone = (n) => bones[B[n]];
  root.add(...bones);
  const wool = cloth();
  wool.side = THREE.DoubleSide;
  const flesh = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, envMapIntensity: 0.7 });
  const hide = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 });

  /* ---- joints, for a given pose ---- */
  const S = [V(0, 0, 0), V(0, 0, 0)];
  const E = [V(0, 0, 0), V(0, 0, 0)];
  const H = [V(0, 0, 0), V(0, 0, 0)];
  const P = [V(0, 0, 0), V(0, 0, 0)]; // hip joints
  const K = [V(0, 0, 0), V(0, 0, 0)];
  const F = [V(0, 0, 0), V(0, 0, 0)];
  const side = [1, -1];
  const pole = V(0, 0, 0);
  const ahead = V(0, 0, 0);
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, "YXZ");
  const names = ["R", "L"];
  function armTo(i, x, y, z, px, py, pz) {
    // hand and elbow direction are given in the frame of the chest
    const c = bone("chest");
    S[i].copy(shoulder(side[i])).sub(V(0, WAIST, 0)).applyQuaternion(c.quaternion).add(c.position);
    H[i].set(x, y - WAIST, z).applyQuaternion(c.quaternion).add(c.position);
    pole.set(px, py, pz).applyQuaternion(c.quaternion);
    bend(S[i], H[i], UPPER, FORE, pole, E[i]);
    ahead.subVectors(H[i], S[i]).multiplyScalar(0.5).add(S[i]).sub(E[i]);
    if (ahead.lengthSq() < 1e-5) ahead.copy(pole).negate();
    lay(bone(`up${names[i]}`), S[i], E[i], ahead);
    lay(bone(`low${names[i]}`), E[i], H[i], ahead);
    bone(`hand${names[i]}`).position.copy(H[i]);
    bone(`hand${names[i]}`).quaternion.copy(bone(`low${names[i]}`).quaternion);
  }
  function legTo(i, x, y, z, pitch, yaw = 0) {
    const h = bone("hips");
    P[i].set(side[i] * 0.088, 0, 0).applyQuaternion(h.quaternion).add(h.position);
    F[i].set(x, y, z);
    pole.set(side[i] * 0.12, 0, 1);
    bend(P[i], F[i], THIGH, SHIN, pole, K[i]);
    lay(bone(`thigh${names[i]}`), P[i], K[i], FRONT);
    lay(bone(`shin${names[i]}`), K[i], F[i], FRONT);
    bone(`foot${names[i]}`).position.copy(F[i]);
    bone(`foot${names[i]}`).quaternion.setFromEuler(e.set(pitch, yaw, 0));
  }
  // at rest, as the shapes were made
  bone("hips").position.set(0, HIP, 0);
  bone("chest").position.set(0, WAIST, 0);
  bone("head").position.set(0, 1.525, -0.004);
  side.forEach((s, i) => {
    const h = shoulder(s).addScaledVector(armLine(s), (UPPER + FORE) * 0.9994);
    armTo(i, h.x, h.y, h.z, s * 0.3, 0, -1);
    legTo(i, s * 0.088, ANKLE, 0, 0);
  });
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  const dress = (g, m) => {
    const o = new THREE.SkinnedMesh(g, m);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    root.add(o);
    o.bind(skeleton);
    return o;
  };
  dress(upperCoat(), wool);
  dress(legsShape(), wool);
  const on = (b, g, m) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    bone(b).add(o);
    return o;
  };
  const head = bone("head");
  on("head", headShape(), flesh);
  on("head", hatShape(), wool);
  const white = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12 });
  const spark = new THREE.MeshBasicMaterial({ color: "#9a9284" });
  const lids = [];
  for (const s of [-1, 1]) {
    // iris and pupil are painted on the ball
    const g = new THREE.SphereGeometry(0.0138, 28, 28).rotateX(Math.PI / 2);
    g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, (_, i) => {
      const r = Math.hypot(g.attributes.position.getX(i), g.attributes.position.getY(i)) / 0.0138;
      return g.attributes.position.getZ(i) < 0 || r > 0.56 ? rgb("#cfc3b4") : r > 0.48 ? rgb("#1d0f07") : r > 0.24 ? rgb("#5c3416") : rgb("#050302");
    }).flat(), 3));
    on("head", g, white).position.set(s * 0.031, 0.099, 0.075);
    const lid = on("head", tint(new THREE.SphereGeometry(0.0149, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), blend(SKIN, rgb("#5d3522"), 0.35)), flesh);
    lid.position.set(s * 0.031, 0.099, 0.075);
    const under = on("head", tint(new THREE.SphereGeometry(0.0147, 16, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), blend(SKIN, rgb("#5d3522"), 0.3)), flesh);
    under.position.copy(lid.position);
    under.rotation.x = 0.3;
    // a spark in the eye
    on("head", new THREE.SphereGeometry(0.001, 8, 6), spark).position.set(s * 0.031 + 0.0026, 0.1016, 0.0883);
    lids.push(lid);
  }
  const hands = side.map((s, i) => on(`hand${names[i]}`, handShape(s), hide));

  /* ---- the torch, in the right hand ---- */
  const torch = new THREE.Group();
  const tube = new THREE.LatheGeometry([[0, -0.09], [0.0165, -0.09], [0.0175, -0.085], [0.0175, 0.05], [0.0195, 0.055], [0.028, 0.085], [0.0285, 0.105], [0.0255, 0.106], [0.0235, 0.095]].map(([x, y]) => new THREE.Vector2(x, y)), 22).rotateX(Math.PI / 2);
  const body = new THREE.Mesh(tint(tube, rgb("#8b8d88")), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.85, side: THREE.DoubleSide }));
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.025, 20).translate(0, 0, 0.098), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff0cf").multiplyScalar(5) }));
  torch.add(body, glass);
  torch.visible = false;
  root.add(torch);

  /* ---- the satchel for the souvenirs, on the left hip, with a brass star on the flap ---- */
  const satchel = new THREE.Group();
  const LEATH = rgb("#6b3a1b");
  const block = (w2, h, d, c, x, y, z, rx = 0) => tint(new THREE.BoxGeometry(w2, h, d, 6, 3, 2).rotateX(rx).translate(x, y, z), c);
  const bagBody = new THREE.BoxGeometry(0.215, 0.155, 0.062, 8, 6, 4);
  const bp = bagBody.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const [x, y] = [bp.getX(i) / 0.1075, bp.getY(i) / 0.0775];
    // full below, soft at the corners
    bp.setXYZ(i, bp.getX(i) * (1 - 0.06 * y - 0.05 * y * y), bp.getY(i) * (1 - 0.05 * x * x), bp.getZ(i) * (1.12 - 0.3 * x * x - 0.28 * y));
  }
  bagBody.computeVertexNormals();
  const flap = new THREE.CylinderGeometry(0.034, 0.034, 0.212, 10, 4, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 0.55, 1.05).translate(0, 0.07, 0);
  const cover = new THREE.PlaneGeometry(0.212, 0.1, 8, 4).translate(0, 0.022, 0.0375);
  const star = new THREE.ExtrudeGeometry(new THREE.Shape(outline(0.029).map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.004, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 1 }).translate(0, -0.012, 0.0385);
  const skinny = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide });
  const gold = new THREE.MeshStandardMaterial({ color: "#d8a94a", roughness: 0.24, metalness: 0.9 });
  const trims = [-1, 1].map((k) => block(0.012, 0.13, 0.004, rgb("#3f200e"), k * 0.062, 0.01, 0.0395));
  for (const [g, m] of [[join([tint(bagBody, LEATH), tint(flap, LEATH), tint(cover, rgb("#7a4420")), block(0.212, 0.006, 0.004, rgb("#3f200e"), 0, -0.027, 0.0385), ...trims]), skinny], [star, gold]]) {
    const o = new THREE.Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    satchel.add(o);
  }
  satchel.position.set(-0.118, 0.0, -0.205);
  satchel.rotation.order = "YXZ";
  bone("hips").add(satchel);
  let sway = 0;
  let push = 0;

  /* ---- the loose end of the scarf, over the left shoulder and down the back ---- */
  const TAIL = 32;
  const tail = sheet(Array.from({ length: TAIL + 1 }, () => [-1, -0.5, 0, 0.5, 1].map((k) => [k, 0, 0])), (j) => WOOL[Math.floor(j / 2) % 8]);
  const scarf = new THREE.Mesh(tail, wool);
  scarf.castShadow = scarf.receiveShadow = true;
  scarf.frustumCulled = false;
  bone("chest").add(scarf);
  const STEP = 0.42 / TAIL;
  let blow = 0;
  function trail(dt, t, speed, turn, wind) {
    blow += (Math.min(1.15, speed * 0.2 + wind * 0.05) - blow) * (1 - Math.exp(-dt * 3.5));
    const a = tail.attributes.position.array;
    let y = 0.468;
    let z = -0.132;
    let x = -0.066;
    for (let j = 0; j <= TAIL; j++) {
      const k = j / TAIL;
      const wave = Math.sin(t * (3 + blow * 6) - k * 9) * (0.1 + blow * 0.42) * k;
      for (let i = 0; i < 5; i++) {
        const u = i / 2 - 1;
        a.set([x + u * 0.034 * (1 - 0.18 * Math.sin(k * 5)), y + u * 0.006 * wave * 4, z - 0.005 * Math.cos(u * 2.4 + k * 12) * k], (j * 5 + i) * 3);
      }
      // from lying on the back to flying behind
      const lift = Math.max(k < 0.12 ? 0.3 : 0.06, blow * 1.15 * k ** 0.5 + wave);
      y -= STEP * Math.cos(lift);
      z -= STEP * Math.sin(lift);
      x += STEP * (-0.06 - turn * 0.05 * k + wave * 0.12);
    }
    tail.attributes.position.needsUpdate = true;
    tail.computeVertexNormals();
  }

  /* ---- notebook and pencil, for when nothing moves ---- */
  const pad = new THREE.Group();
  pad.add(new THREE.Mesh(join([block(0.088, 0.008, 0.124, rgb("#1d1512"), 0, 0, 0), block(0.082, 0.007, 0.118, rgb("#efe4c8"), 0, 0.006, 0), block(0.082, 0.007, 0.055, rgb("#f6eed8"), 0, 0.03, -0.083, 0.7), ...[0, 1, 2, 3, 4].map((i) => block(i % 2 ? 0.05 : 0.062, 0.001, 0.002, rgb("#4b5560"), i % 2 ? -0.006 : 0, 0.0102, -0.04 + i * 0.017))]), skinny));
  const pencil = new THREE.Mesh(join([tint(new THREE.CylinderGeometry(0.0034, 0.0034, 0.1, 6).translate(0, 0.02, 0), rgb("#c98a1e")), tint(new THREE.ConeGeometry(0.0034, 0.012, 6).rotateX(Math.PI).translate(0, -0.036, 0), rgb("#e6cfa0"))]), skinny);
  root.add(pad, pencil);
  pad.visible = pencil.visible = false;
  let note = 0;

  /* ---- water running off the brim ---- */
  const DROPS = 12;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0017, 6, 5).scale(0.7, 2.4, 0.7), new THREE.MeshStandardMaterial({ color: "#dff0ec", roughness: 0.05, transparent: true, opacity: 0.65 }), DROPS);
  drops.frustumCulled = false;
  root.add(drops);
  const r = rand(3);
  const drip = Array.from({ length: DROPS }, () => ({ a: 0, t: 1, wait: r() * 2, from: V(0, -9, 0) }));
  const M = new THREE.Matrix4();

  /* ---- cloth ---- */
  const skirt = makeSkirt();
  root.add(skirt.mesh);
  // pocket flaps ride on the cloth; each corner is a place between four knots of it
  const FLAP = [[7.7, 0, -1], [7.7, 0.006, 0], [8.6, 0.009, 0], [9.5, 0.009, 0], [10.4, 0.006, 0], [10.4, 0, 1]];
  const FALL = [[1.75, 0.001], [1.8, 0.8], [2.3, 1.1], [2.72, 1.25], [2.78, 0.1]];
  const flaps = [8.4, 29.4].map((from) => {
    const g = sheet(FALL.map(([j]) => FLAP.map(([i]) => [i, j, 0])), (j, i) => (j >= 3 || i < 2 || i > 3 ? EDGE : blend(COAT, EDGE, 0.15)));
    const o = new THREE.Mesh(g, wool);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    root.add(o);
    return { g, from };
  });
  function pin() {
    const a = skirt.mesh.geometry.attributes.position.array;
    const m = skirt.mesh.geometry.attributes.normal.array;
    for (const { g, from } of flaps) {
      const b = g.attributes.position.array;
      let o = 0;
      for (const [j, up] of FALL)
        for (const [col, lift] of FLAP) {
          const i = from + col - 7.7;
          const i0 = Math.floor(i);
          const j0 = Math.floor(j);
          const [u, v] = [i - i0, j - j0];
          const k = j0 * ACROSS + i0;
          for (let c = 0; c < 3; c++) {
            const q2 = (f) => (f[k * 3 + c] * (1 - u) + f[k * 3 + 3 + c] * u) * (1 - v) + (f[(k + ACROSS) * 3 + c] * (1 - u) + f[(k + ACROSS) * 3 + 3 + c] * u) * v;
            b[o++] = q2(a) + q2(m) * (0.002 + lift * up);
          }
        }
      g.attributes.position.needsUpdate = true;
      g.computeVertexNormals();
    }
  }
  const w = V(0, 0, 0);
  const L = [0, 1, 2, 3].map(() => [V(0, 0, 0), V(0, 0, 0)]);
  function swing(dt, t, wind) {
    const { now, was, rest, ties, n, out } = skirt;
    const yaw = root.rotation.y;
    const [sy, cy] = [Math.sin(yaw), Math.cos(yaw)];
    const { x: ox, y: oy, z: oz } = root.position;
    const h = bone("hips");
    const world = (p) => {
      const { x, z } = p;
      return p.set(ox + x * cy + z * sy, oy + p.y, oz - x * sy + z * cy);
    };
    const hung = (k) => world(w.set(rest[k], rest[k + 1] - HIP, rest[k + 2]).applyQuaternion(h.quaternion).add(h.position));
    // after a cut the coat starts from rest
    hung(0);
    if (skirt.fresh || Math.hypot(now[0] - w.x, now[2] - w.z) > 0.8) {
      for (let k = 0; k < n * 3; k += 3) {
        hung(k);
        now.set([w.x, w.y, w.z], k);
        was.set([w.x, w.y, w.z], k);
      }
      skirt.fresh = false;
    }
    [[P[0], K[0]], [K[0], F[0]], [P[1], K[1]], [K[1], F[1]]].forEach(([a, b], i) => {
      world(L[i][0].copy(a));
      world(L[i][1].copy(b));
    });
    const turns = Math.max(1, Math.min(3, Math.round(dt * 60)));
    const s = Math.min(dt / turns, 0.02);
    for (let u = 0; u < turns; u++) {
      const first = (u + 1) / turns;
      for (let i = 0; i < n; i++) {
        const k = i * 3;
        hung(k);
        if (i < ACROSS) {
          for (const [c, v] of [[0, w.x], [1, w.y], [2, w.z]]) (was[k + c] = now[k + c]), (now[k + c] = mix(now[k + c], v, first));
          continue;
        }
        const f = Math.floor(i / ACROSS) / DOWN;
        const gust = wind * f * (0.6 + 0.4 * Math.sin(t * 1.7 + now[k + 2] * 2) + 0.5 * Math.sin(t * 5.3 + i));
        const ax = -gust * 1.1;
        const az = gust * 0.7;
        // wool is heavy and stiff: it is drawn back to its cut
        const stiff = mix(0.09, 0.018, f);
        for (const [c, a, v] of [[0, ax, w.x], [1, -9.8, w.y], [2, az, w.z]]) {
          const x = now[k + c];
          const go = (x - was[k + c]) * 0.955;
          was[k + c] = x;
          now[k + c] = x + go + a * s * s + (v - x) * stiff;
        }
      }
      for (let pass = 0; pass < 4; pass++) {
        for (const [a, b, l, k] of ties) {
          const [i, j] = [a * 3, b * 3];
          const dx = now[j] - now[i];
          const dy = now[j + 1] - now[i + 1];
          const dz = now[j + 2] - now[i + 2];
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
          const pin = a < ACROSS;
          const m = ((d - l) / d) * k * (pin ? 1 : 0.5);
          if (!pin) (now[i] += dx * m), (now[i + 1] += dy * m), (now[i + 2] += dz * m);
          now[j] -= dx * m;
          now[j + 1] -= dy * m;
          now[j + 2] -= dz * m;
        }
        // the legs push it out
        for (let k = ACROSS * 3; k < n * 3; k += 3)
          for (let g = 0; g < 4; g++) {
            const [a, b] = L[g];
            const ex = b.x - a.x;
            const ey = b.y - a.y;
            const ez = b.z - a.z;
            const c = Math.max(0, Math.min(1, ((now[k] - a.x) * ex + (now[k + 1] - a.y) * ey + (now[k + 2] - a.z) * ez) / (ex * ex + ey * ey + ez * ez)));
            const px = now[k] - a.x - ex * c;
            const py = now[k + 1] - a.y - ey * c;
            const pz = now[k + 2] - a.z - ez * c;
            const d = Math.sqrt(px * px + py * py + pz * pz) || 1e-6;
            const R = g % 2 ? 0.09 : mix(0.112, 0.096, c);
            if (d < R) (now[k] += (px / d) * (R - d)), (now[k + 1] += (py / d) * (R - d)), (now[k + 2] += (pz / d) * (R - d));
          }
      }
    }
    for (let k = 0; k < n * 3; k += 3) {
      const x = now[k] - ox;
      const z = now[k + 2] - oz;
      out[k] = x * cy - z * sy;
      out[k + 1] = now[k + 1] - oy;
      out[k + 2] = x * sy + z * cy;
    }
    skirt.mesh.geometry.attributes.position.needsUpdate = true;
    skirt.mesh.geometry.computeVertexNormals();
    pin();
  }

  /* ---- how the detective moves ---- */
  let phase = 0;
  let lean = 0;
  let idle = 0;
  let pocket = 1;
  let lit = 0;
  let brim = 0;
  const st = { steps: 0, foot: false };
  // one foot, for its place in the stride: on the ground it goes back as fast as the detective goes forward
  function stride(u, on, half, lift, go) {
    if (u < on) {
      const k = u / on;
      const heel = ramp(0.62, 1, k);
      return [mix(half, -half, k), heel * 0.075 * go, heel * 0.62 * go - ramp(0.16, 0, k) * 0.3 * go];
    }
    const k = (u - on) / (1 - on);
    return [mix(-half, half, ramp(0, 1, k)), (Math.sin(k * Math.PI) * lift + 0.075 * (1 - k) ** 2) * go, mix(0.75, -0.3, ramp(0, 0.85, k)) * go];
  }
  function update(dt, t, speed, turn = 0, mood = {}) {
    const run = ramp(2.6, 5.4, speed);
    const go = Math.min(1, speed / 1.1);
    const beat = 0.92 + 0.17 * speed; // strides in a second
    const before = Math.floor(phase / Math.PI);
    if (speed > 0.04) phase += dt * beat * Math.PI * 2 * Math.min(1, speed / 0.5);
    st.foot = Math.floor(phase / Math.PI) !== before && go > 0.3;
    if (st.foot) st.steps++;
    idle = speed > 0.04 || mood.pockets ? 0 : idle + dt;
    const ease = (a, b, k) => a + (b - a) * (1 - Math.exp(-dt * k));
    lean = ease(lean, run * 0.2 + go * 0.045, 6);
    pocket = ease(pocket, go < 0.2 && mood.pockets ? 1 : 0, 5);
    lit = ease(lit, mood.torch ? 1 : 0, 9);
    // now and then, a hand to the brim
    const n = idle % 17;
    brim = ease(brim, !mood.pockets && !mood.torch && n > 12 && n < 13.7 ? 1 : 0, 6);
    // a few words in the notebook
    note = ease(note, !mood.pockets && !mood.torch && n > 4 && n < 9.5 ? 1 : 0, 5);
    const breath = Math.sin(t * 1.6);
    const s = Math.sin(phase);
    const on = mix(0.6, 0.38, run);
    const half = Math.min(0.5, ((speed / beat) * on) / 2);
    const shift = Math.sin(t * 0.37) * 0.014 * (1 - go);
    const bob = Math.cos(phase * 2);

    const hips = bone("hips");
    hips.position.set(shift - s * 0.012 * go, HIP - 0.004 - half * half * 0.3 - bob * (0.014 + run * 0.018) * go, 0);
    hips.quaternion.setFromEuler(e.set(lean * 0.35, -s * 0.13 * go, s * 0.035 * go + shift * 1.5));
    const chest = bone("chest");
    q.copy(hips.quaternion);
    chest.position.set(0, WAIST - HIP, 0).applyQuaternion(q).add(hips.position);
    chest.quaternion.setFromEuler(e.set(lean + breath * 0.006, s * 0.13 * go, -turn * 0.07 - shift));
    head.position.set(0, 0.525, -0.004 + 0.006 * breath * 0.2).applyQuaternion(chest.quaternion).add(chest.position);
    const look = Math.sin(t * 0.21) * Math.sin(t * 0.13 + 1) * 0.5 * (1 - go);
    head.quaternion.setFromEuler(e.set((mood.look ?? 0) + lean * 0.35 + 0.02 + brim * 0.12 + note * 0.4, (mood.turn ?? look * (1 - note)) + turn * 0.16, 0));

    [0, 1].forEach((i) => {
      const u = (((phase / (Math.PI * 2) + (i ? 0.5 : 0)) % 1) + 1) % 1;
      const [z, y, pitch] = stride(u, on, half, 0.07 + run * 0.16, go);
      const wide = side[i] * mix(0.105, 0.07, go);
      // the ankle turns about the ball of the foot when the heel is up, about the heel when the toes are
      const [py, pz] = pitch > 0 ? [ANKLE, -0.11] : [ANKLE, 0.045];
      const c = Math.cos(pitch);
      const v = Math.sin(pitch);
      // the right foot goes back for a ball, and through it
      const hit = i ? 0 : (mood.kick ?? 0);
      legTo(i, wide + side[i] * 0.006 - side[i] * Math.max(0, hit) * 0.08, y * 0.35 + py * c - pz * v + Math.abs(hit) * (hit > 0 ? 0.42 : 0.3), hit * (hit > 0 ? 0.62 : 0.4) + z + (i ? -0.035 : 0.045) * (1 - go) - pz + py * v + pz * c, pitch, side[i] * mix(0.2, 0.06, go));

      // the arm swings against the leg
      const w2 = -Math.cos(u * Math.PI * 2 - 0.35) * go;
      const x = side[i];
      const reach = mix(0.505, 0.33, run);
      let hx = x * mix(0.246, 0.215, run);
      let hy = 1.415 - reach + Math.max(0, w2) * 0.05 + breath * 0.002;
      let hz = 0.045 + run * 0.12 + w2 * mix(0.19, 0.24, run);
      let [ex, ey, ez] = [x * 0.35, -0.2, -1];
      const to = (k, a, b, c2, f, g, h2) => {
        hx = mix(hx, a, k);
        hy = mix(hy, b, k);
        hz = mix(hz, c2, k);
        ex = mix(ex, f, k);
        ey = mix(ey, g, k);
        ez = mix(ez, h2, k);
      };
      to(ramp(0, 1, pocket), x * 0.2, 0.925, 0.055, x * 0.45, 0, -1);
      const writing = ramp(0, 1, note);
      if (i) to(writing, -0.085, 1.135, 0.27, -0.6, -1, -0.3);
      else to(writing, 0.052 + Math.sin(t * 9) * 0.006 + Math.sin(t * 1.3) * 0.014, 1.232 + Math.sin(t * 13) * 0.002, 0.262, 0.7, -1, -0.3);
      if (i === 0) {
        to(ramp(0, 1, lit), 0.19, 1.2 + breath * 0.004 + bob * 0.008 * go, 0.3, 0.5, -1, -0.5);
        to(ramp(0, 1, brim), 0.115, 1.655, 0.175, 0.9, -0.35, 0.15);
      }
      armTo(i, hx, hy, hz, ex, ey, ez);
      // hands go into the pockets
      hands[i].visible = pocket < 0.7;
    });
    const blink = t % 4.3 < 0.13 || t % 11.7 < 0.13 ? 1 : 0;
    for (const l of lids) l.rotation.x = mix(-0.25, 1.0, blink);

    pad.visible = pencil.visible = note > 0.55 && lit < 0.3;
    if (pad.visible) {
      const c = chest.quaternion;
      pad.position.set(-0.03, 0.235, 0.335).applyQuaternion(c).add(chest.position);
      pad.quaternion.copy(c).multiply(q.setFromEuler(e.set(0.42, 0.12, 0)));
      pencil.position.copy(V(0.004, -0.05, 0.045)).applyQuaternion(bone("handR").quaternion).add(bone("handR").position);
      pencil.quaternion.copy(c).multiply(q.setFromEuler(e.set(0.5, 0, -0.5)));
    }
    // the satchel knocks against the hip and lifts with the coat
    sway = ease(sway, -s * 0.13 * go - turn * 0.1, 8);
    push = ease(push, Math.min(0.09, speed * 0.018), 5);
    satchel.position.z = -0.205 - push;
    satchel.rotation.set(0.1 + push * 4 + bob * 0.03 * go, Math.PI + 0.42, sway);
    if (dt > 0) trail(dt, t, speed, turn, mood.wind ?? 0.6);

    torch.visible = lit > 0.35;
    if (torch.visible) {
      torch.position.copy(V(0, -0.078, 0.022)).applyQuaternion(bone("handR").quaternion).add(bone("handR").position);
      torch.rotation.set(mood.tilt ?? 0.12, mood.aim ?? 0, 0, "YXZ");
    }
    const wet = mood.rain ?? 0;
    drops.visible = wet > 0.1;
    if (drops.visible) {
      drip.forEach((d, i) => {
        d.t += dt;
        if (d.t > d.wait) {
          d.t = 0;
          d.wait = 0.5 + r() * 1.4;
          // mostly from the front, where the brim is lowest
          d.a = (r() - 0.5) * (i % 3 ? 1.5 : 5.5);
          d.from.set(Math.sin(d.a) * 0.15, 0.135 - 0.02 * Math.max(0, Math.cos(d.a)), Math.cos(d.a) * 0.172).applyQuaternion(head.quaternion).add(head.position);
        }
        M.makeTranslation(d.from.x, d.from.y - 4.9 * d.t * d.t, d.from.z - speed * d.t);
        drops.setMatrixAt(i, M);
      });
      drops.instanceMatrix.needsUpdate = true;
    }
    if (dt > 0) swing(dt, t, mood.wind ?? 0.6);
  }
  update(0.016, 0, 0);
  return { root, head, update, satchel, st, mat: wool, torch, skirt };
}
