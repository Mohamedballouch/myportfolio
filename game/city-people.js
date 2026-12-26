// Everyone on the street: the detective, his cat, people going home, and whoever is still at the café.
import * as THREE from "three";
import { Batch, BOX, CYL, mat4, rand } from "./city-kit.js";

// the detective is seen from close by; everybody else can do with fewer faces
const SPH = new THREE.SphereGeometry(1, 24, 18);
const BALL = new THREE.SphereGeometry(1, 14, 10);
const DOT = new THREE.SphereGeometry(1, 8, 6);
const cap = (r, l, n = 14) => new THREE.CapsuleGeometry(r, l, n > 9 ? 6 : 3, n);
// wool and gabardine: a fine twill, soft creases, a lighter edge where the light comes from behind
const cloth = () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, envMapIntensity: 0.8, shadowSide: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = `varying vec3 vObj;\n${s.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\n vObj = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vObj; float ch(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        float cn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(ch(i), ch(i+vec3(1,0,0)), f.x), mix(ch(i+vec3(0,1,0)), ch(i+vec3(1,1,0)), f.x), f.y), mix(mix(ch(i+vec3(0,0,1)), ch(i+vec3(1,0,1)), f.x), mix(ch(i+vec3(0,1,1)), ch(i+vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float fold = cn(vObj * vec3(17., 5.5, 17.)) * .65 + cn(vObj * vec3(38., 15., 38.) + 9.) * .35;
        diffuseColor.rgb *= .80 + fold * .42; diffuseColor.rgb *= .93 + .07 * sin((vObj.x + vObj.y + vObj.z) * 900.) * (1. - smoothstep(.35, 1.1, fwidth((vObj.x + vObj.y + vObj.z) * 900.)));`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec3 q = vObj * vec3(17., 5.5, 17.); float e = .22; vec3 gr = vec3(cn(q + vec3(e,0.,0.)), cn(q + vec3(0.,e,0.)), cn(q + vec3(0.,0.,e))) - cn(q); normal = normalize(normal - mat3(viewMatrix) * gr * .85); }`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.) * .10;`);
  };
  return m;
};
const lathe = (pts, n = 28, from = 0, turn = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n, from, turn);
// Cloth that lies on the chest. rows: [height, from x, to x]; lift: how far it stands off the coat.
const CHEST = [[0.0, 0.165], [0.08, 0.162], [0.18, 0.17], [0.32, 0.19], [0.42, 0.198], [0.5, 0.175], [0.555, 0.11], [0.57, 0.06]];
const chest = (x, y) => {
  const i = Math.max(1, CHEST.findIndex(([h]) => h >= y));
  const [h0, r0] = CHEST[i - 1];
  const [h1, r1] = CHEST[i];
  const r = r0 + ((r1 - r0) * (y - h0)) / (h1 - h0);
  return 0.74 * Math.sqrt(Math.max(0, r * r - (x / 1.06) ** 2));
};
function laid(rows, lift) {
  const across = 5;
  const p = [];
  const at = [];
  for (const [y, a, b] of rows)
    for (let i = 0; i <= across; i++) {
      const x = a + ((b - a) * i) / across;
      p.push(x, y + 0.02, chest(x, y) + lift);
    }
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < across; i++) {
      const k = j * (across + 1) + i;
      at.push(k, k + 1, k + across + 1, k + 1, k + across + 2, k + across + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(at);
  g.computeVertexNormals();
  return g;
}

// Merge a set of parts into one mesh per joint.
function part(mat, list) {
  const b = new Batch(1e9);
  for (const [g, c, ...m] of list) b.add("m", (g === SPH || g === BALL) && Math.max(m[3], m[4], m[5]) < 0.045 ? DOT : g, mat4(...m), c, null);
  const o = new THREE.Group();
  b.build({ m: mat }, o);
  return o;
}

export function detective() {
  const mat = cloth();
  const COAT = "#86643f";
  const COAT2 = "#6c4e30";
  const SKIN = "#b97a50";
  const HAIR = "#17100d";
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const hips = new THREE.Group();
  hips.position.y = 0.95;
  body.add(hips);

  // torso: a lathe squashed to a chest, with lapels, collar, shirt, tie, belt
  const trunk = lathe([[0.0, 0], [0.165, 0], [0.162, 0.08], [0.17, 0.18], [0.19, 0.32], [0.198, 0.42], [0.175, 0.5], [0.11, 0.555], [0.06, 0.57]]);
  const torso = part(mat, [
    [trunk, COAT, 0, 0.02, 0, 1.06, 1, 0.74],
    [SPH, COAT, -0.168, 0.395, -0.002, 0.096, 0.122, 0.077, 0, 0, 0.12],
    [SPH, COAT, 0.168, 0.395, -0.002, 0.096, 0.122, 0.077, 0, 0, -0.12],
    [BOX, COAT2, -0.156, 0.516, -0.002, 0.11, 0.012, 0.045, 0, 0, 0.42],
    [BOX, COAT2, 0.156, 0.516, -0.002, 0.11, 0.012, 0.045, 0, 0, -0.42],
    [lathe([[0.176, 0], [0.182, 0.01], [0.182, 0.055], [0.176, 0.065]]), "#5b3419", 0, 0.05, 0, 1.06, 1, 0.76],
    [BOX, "#caa04a", 0.0, 0.082, 0.139, 0.06, 0.055, 0.012],
    // the storm cape across the shoulders, straps, a pocket flap on each side
    [lathe([[0.19, 0.03], [0.199, 0.04], [0.203, 0.13], [0.19, 0.2], [0.15, 0.258], [0.1, 0.29]], 30, 0.95, Math.PI * 2 - 1.9), COAT, 0, 0.262, -0.006, 1.03, 0.96, 0.78],
    ...[-1, 1].flatMap((s) => [[SPH, "#caa04a", s * 0.116, 0.537, -0.004, 0.009, 0.007, 0.009], [BOX, COAT2, s * 0.16, 0.02, 0.095, 0.1, 0.05, 0.02, 0, s * 0.6, s * -0.2], [BOX, "#5b3419", s * 0.13, 0.082, 0.098, 0.016, 0.075, 0.014, 0, s * 0.7]]),
    // shirt, tie and notched lapels, folded back from the top button
    [laid([[0.22, -0.004, 0.004], [0.32, -0.026, 0.026], [0.42, -0.046, 0.046], [0.5, -0.056, 0.056], [0.54, -0.056, 0.056]], 0.003), "#efe6d0"],
    [laid([[0.235, -0.002, 0.002], [0.27, -0.019, 0.019], [0.4, -0.014, 0.014], [0.5, -0.01, 0.01]], 0.007), "#26262e"],
    [laid([[0.492, -0.015, 0.015], [0.505, -0.02, 0.02], [0.53, -0.016, 0.016]], 0.014), "#26262e"],
    ...[-1, 1].map((s) => [laid([[0.2, 0.0, 0.01], [0.24, 0.007, 0.052], [0.3, 0.02, 0.084], [0.385, 0.038, 0.118], [0.402, 0.041, 0.09], [0.42, 0.045, 0.116], [0.47, 0.052, 0.1], [0.54, 0.056, 0.076]].map(([y, a, b]) => (s > 0 ? [y, a, b] : [y, -b, -a])), 0.0115), COAT2]),
    [lathe([[0.07, 0], [0.105, 0.03], [0.118, 0.1], [0.108, 0.11], [0.09, 0.05]], 20), COAT2, 0, 0.5, -0.012, 1.05, 1, 0.95],
    [CYL, SKIN, 0, 0.585, 0.005, 0.055, 0.1, 0.055],
    ...[0.18, 0.28].flatMap((y) => [-0.075, 0.075].map((x) => [SPH, "#2a170c", x, y, 0.137, 0.012, 0.012, 0.006])),
  ]);
  hips.add(torso);

  const head = new THREE.Group();
  head.position.set(0, 0.66, 0.012);
  hips.add(head);
  const skinMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  head.add(part(skinMat, [
    [SPH, SKIN, 0, 0.035, 0, 0.092, 0.122, 0.106],
    [SPH, SKIN, 0, -0.03, 0.026, 0.066, 0.068, 0.072],
    [new THREE.ConeGeometry(0.018, 0.056, 8), SKIN, 0, 0.018, 0.112, 1, 1, 1, -0.32],
    [SPH, SKIN, 0, -0.004, 0.114, 0.017, 0.012, 0.014],
    [SPH, SKIN, -0.092, 0.018, 0.0, 0.014, 0.028, 0.02],
    [SPH, SKIN, 0.092, 0.018, 0.0, 0.014, 0.028, 0.02],
    ...[-1, 1].flatMap((s) => [
      [SPH, "#cbb9a4", s * 0.034, 0.036, 0.0905, 0.0135, 0.0062, 0.009],
      [SPH, "#170d08", s * 0.034, 0.0362, 0.097, 0.0066, 0.0066, 0.004],
      [SPH, SKIN, s * 0.034, 0.0465, 0.0905, 0.0175, 0.008, 0.012],
      [BOX, HAIR, s * 0.036, 0.061, 0.098, 0.04, 0.009, 0.012, 0, s * 0.3, s * -0.08],
    ]),
    [BOX, "#8a4a38", 0, -0.045, 0.1, 0.036, 0.008, 0.01],
  ]));
  head.add(part(mat, [
    // short beard and moustache, a shell over the jaw
    [new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48), HAIR, 0, -0.018, 0.02, 0.078, 0.088, 0.09],
    [new THREE.SphereGeometry(1, 20, 12, Math.PI * 0.94, Math.PI * 1.12, Math.PI * 0.36, Math.PI * 0.3), HAIR, 0, 0.0, -0.002, 0.099, 0.134, 0.115],
    [BOX, HAIR, 0, -0.03, 0.1, 0.06, 0.013, 0.016],
    [SPH, HAIR, 0, 0.06, -0.018, 0.096, 0.105, 0.104],
    // the hat
    [lathe([[0, 0.135], [0.03, 0.128], [0.07, 0.14], [0.098, 0.125], [0.108, 0.06], [0.112, 0.012], [0.112, 0]]), "#7a4a29", 0, 0.095, -0.004, 1, 1, 1.12],
    [lathe([[0.1135, 0], [0.1165, 0.004], [0.115, 0.034], [0.1115, 0.036]]), "#a52a1f", 0, 0.1, -0.004, 1, 1, 1.12],
    [lathe([[0.1, 0.004], [0.112, 0.0], [0.15, -0.012], [0.185, -0.004], [0.196, 0.008], [0.19, 0.0], [0.15, -0.02], [0.1, -0.008]], 40), "#6f4224", 0, 0.1, 0.004, 1, 1, 1.12, 0.07],
  ]));

  const arm = (s) => {
    const up = new THREE.Group();
    up.position.set(s * 0.196, 0.436, -0.002);
    up.add(part(mat, [[lathe([[0, -0.335], [0.03, -0.33], [0.052, -0.3], [0.058, -0.2], [0.066, -0.08], [0.069, -0.02], [0.062, 0.03], [0.04, 0.054], [0, 0.062]], 20), COAT, 0, 0, 0]]));
    const low = new THREE.Group();
    low.position.y = -0.285;
    low.add(part(mat, [
      [lathe([[0, -0.225], [0.05, -0.225], [0.053, -0.2], [0.05, -0.13], [0.055, -0.04], [0.055, -0.01], [0.042, 0.022], [0, 0.036]], 18), COAT, 0, 0, 0],
      [lathe([[0.05, -0.226], [0.058, -0.224], [0.058, -0.165], [0.051, -0.162]], 18), COAT2, 0, 0, 0],
      [CYL, "#efe6d0", 0, -0.232, 0, 0.042, 0.02, 0.042],
      [SPH, SKIN, 0, -0.275, 0.004, 0.033, 0.05, 0.027],
      [SPH, SKIN, s * -0.012, -0.262, 0.028, 0.012, 0.03, 0.013],
    ]));
    up.add(low);
    hips.add(up);
    return { up, low };
  };
  const arms = [arm(1), arm(-1)];
  const leg = (s) => {
    const up = new THREE.Group();
    up.position.set(s * 0.088, 0.0, 0);
    up.add(part(mat, [[cap(0.075, 0.32), "#22262c", 0, -0.22, 0]]));
    const low = new THREE.Group();
    low.position.y = -0.44;
    low.add(part(mat, [
      [lathe([[0, -0.462], [0.062, -0.462], [0.06, -0.36], [0.058, -0.1], [0.066, 0.02], [0.05, 0.06], [0, 0.075]], 16), "#22262c", 0, 0, 0],
      [cap(0.045, 0.16), "#120c09", 0, -0.462, 0.045, 1, 1, 0.8, Math.PI / 2],
      [BOX, "#0b0706", 0, -0.492, 0.04, 0.085, 0.022, 0.25],
    ]));
    up.add(low);
    hips.add(up);
    return { up, low };
  };
  const legs = [leg(1), leg(-1)];

  // the skirt of the coat is a real sheet: its hem follows the knees and trails behind
  const N = 30;
  const R = 7;
  const skirtGeo = new THREE.BufferGeometry();
  const pos = new Float32Array((N + 1) * (R + 1) * 3);
  const colr = new Float32Array(pos.length);
  const c = new THREE.Color();
  const idx = [];
  for (let j = 0; j <= R; j++)
    for (let i = 0; i <= N; i++) {
      const k = (j * (N + 1) + i) * 3;
      c.set(COAT).multiplyScalar(0.92 + (i % 5 === 0 ? -0.16 : 0) - (j === R ? 0.12 : 0));
      colr.set([c.r, c.g, c.b], k);
      if (j < R && i < N) {
        const a = j * (N + 1) + i;
        idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2);
      }
    }
  skirtGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  skirtGeo.setAttribute("color", new THREE.BufferAttribute(colr, 3));
  skirtGeo.setIndex(idx);
  const skirtMat = cloth();
  skirtMat.side = THREE.DoubleSide;
  const skirt = new THREE.Mesh(skirtGeo, skirtMat);
  skirt.castShadow = skirt.receiveShadow = true;
  skirt.frustumCulled = false;
  hips.add(skirt);
  let sway = 0;
  let swing = 0;
  function drape(L, Rr, speed, t, dt) {
    sway += (speed * 0.05 - sway) * Math.min(1, dt * 5);
    swing += ((Rr - L) * 0.05 - swing) * Math.min(1, dt * 9);
    for (let j = 0; j <= R; j++) {
      const f = j / R;
      for (let i = 0; i <= N; i++) {
        // the opening is at the front, so start and end there
        const a = (i / N) * Math.PI * 2;
        const s = Math.sin(a);
        const z = Math.cos(a);
        const side = s > 0 ? L : Rr; // knee angle on this side
        const front = Math.max(0, z);
        const back = Math.max(0, -z);
        const push = Math.abs(s) * 0.4 + 0.6;
        let r = 0.18 + f * 0.085 + Math.sin(a * 5 + 1) * 0.012 * f;
        let x = s * r * 1.05;
        let zz = z * (0.128 + f * 0.09);
        zz += f * f * (front * Math.max(0, side) * 0.34 + back * Math.min(0, side) * 0.3) * push;
        zz -= f * f * (sway * (0.45 + back) + Math.sin(t * 7 + a * 2) * 0.012 * speed * 0.3);
        x += f * f * swing * 0.35;
        const y = 0.06 - f * 0.5 + f * f * (back * sway * 0.35 + front * Math.max(0, side) * 0.05);
        pos.set([x, y, zz], (j * (N + 1) + i) * 3);
      }
    }
    skirtGeo.attributes.position.needsUpdate = true;
    skirtGeo.computeVertexNormals();
  }

  let phase = 0;
  let lean = 0;
  const st = { steps: 0, foot: false };
  function update(dt, t, speed, turn = 0, mood = {}) {
    const run = Math.min(1, Math.max(0, (speed - 2.4) / 3));
    const go = Math.min(1, speed / 1.4);
    const before = Math.floor(phase / Math.PI);
    phase += dt * (speed < 0.05 ? 0 : 3.6 + speed * 1.35);
    st.foot = Math.floor(phase / Math.PI) !== before && go > 0.3;
    if (speed < 0.05) phase += (Math.round(phase / Math.PI) * Math.PI - phase) * Math.min(1, dt * 8);
    const s = Math.sin(phase);
    const cc = Math.cos(phase);
    const amp = (0.46 + run * 0.4) * go;
    legs.forEach((l, i) => {
      const q = i ? -1 : 1;
      const th = s * q * amp;
      l.up.rotation.x = -th;
      l.low.rotation.x = Math.max(0, -cc * q) * (0.75 + run * 0.9) * go + 0.05;
    });
    const calmArm = 1 - go;
    arms.forEach((a, i) => {
      const q = i ? -1 : 1;
      a.up.rotation.set(s * q * amp * 0.78 + 0.05, 0, q * (0.13 + run * 0.05));
      a.low.rotation.x = -(0.22 + run * 1.1 + Math.max(0, -s * q) * 0.3 * go);
      if (mood.point && i === 1) {
        a.up.rotation.x = -1.25;
        a.low.rotation.x = -0.25;
      }
      if (calmArm > 0.6 && mood.pockets) {
        a.up.rotation.set(0.12, 0, q * 0.2);
        a.low.rotation.x = -0.75;
      }
    });
    lean += (run * 0.2 + go * 0.04 - lean) * Math.min(1, dt * 6);
    hips.position.y = 0.95 + Math.abs(cc) * 0.026 * go - 0.013 * go + Math.sin(t * 1.7) * 0.003;
    hips.rotation.set(0, s * 0.09 * go, 0);
    torso.rotation.set(lean + Math.sin(t * 1.7) * 0.006, -s * 0.16 * go, -turn * 0.06);
    head.rotation.set((mood.look ?? 0) - lean * 0.6 + 0.04, (mood.turn ?? 0) + s * 0.05 * go, 0);
    drape(-legs[0].up.rotation.x, -legs[1].up.rotation.x, speed, t, dt);
  }
  update(0.016, 0, 0);
  return { root, head, update, st, mat };
}

export function cat(coat) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
  const K = coat ?? "#15131a";
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const trunk = part(mat, [
    [cap(0.072, 0.18, 9), K, 0, 0.2, -0.01, 0.92, 1, 1, Math.PI / 2],
    [BALL, K, 0, 0.21, 0.12, 0.062, 0.07, 0.07],
    [BALL, "#d9d4cc", 0, 0.185, 0.165, 0.03, 0.04, 0.025],
  ]);
  body.add(trunk);
  const head = new THREE.Group();
  head.position.set(0, 0.285, 0.2);
  head.add(part(mat, [
    [BALL, K, 0, 0, 0, 0.056, 0.05, 0.052],
    [BALL, K, 0, -0.014, 0.04, 0.026, 0.02, 0.022],
    [new THREE.ConeGeometry(0.02, 0.045, 4), K, -0.032, 0.052, 0, 1, 1, 1, 0, 0, 0.2],
    [new THREE.ConeGeometry(0.02, 0.045, 4), K, 0.032, 0.052, 0, 1, 1, 1, 0, 0, -0.2],
  ]));
  const eye = new THREE.MeshBasicMaterial({ color: "#b7f28a" });
  eye.color.multiplyScalar(1.6);
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(BALL, eye);
    e.scale.set(0.0085, 0.0085, 0.004);
    e.position.set(s * 0.02, 0.008, 0.05);
    head.add(e);
  }
  body.add(head);
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => {
    const g = new THREE.Group();
    g.position.set(x * 0.036, 0.17, z * 0.11);
    g.add(part(mat, [[cap(0.017, 0.12, 9), K, 0, -0.08, 0], [BALL, z > 0 ? "#d9d4cc" : K, 0, -0.158, 0.008, 0.02, 0.014, 0.026]]));
    body.add(g);
    return g;
  });
  const tail = [];
  let at = body;
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    g.position.set(0, i ? 0.055 : 0.225, i ? 0 : -0.15);
    g.add(part(mat, [[cap(0.014 - i * 0.0012, 0.05), i === 5 ? "#d9d4cc" : K, 0, 0.028, 0]]));
    at.add(g);
    at = g;
    tail.push(g);
  }
  let ph = 0;
  let rest = 1;
  return {
    root,
    update(dt, t, speed) {
      ph += dt * (4 + speed * 5) * (speed > 0.05 ? 1 : 0);
      const go = Math.min(1, speed / 1.2);
      rest += ((speed < 0.05 ? 1 : 0) - rest) * Math.min(1, dt * 5);
      legs.forEach((l, i) => {
        const back = i > 1;
        l.rotation.x = Math.sin(ph + [0, Math.PI, Math.PI, 0][i]) * 0.62 * go + rest * (back ? -0.62 : 0.62);
        l.scale.y = 1 + rest * (back ? -0.55 : 0.32);
      });
      body.rotation.x = -0.62 * rest;
      body.position.set(0, Math.abs(Math.sin(ph)) * 0.012 * go - 0.012 * rest, 0);
      head.rotation.x = 0.6 * rest;
      head.rotation.y = rest * Math.sin(t * 0.5) * 0.5;
      tail.forEach((g, i) => (g.rotation.set(i === 0 ? -0.75 : 0.16, 0, Math.sin(t * 2.1 + i * 0.6) * 0.16)));
    },
  };
}

/* ---- people going home ---- */
export function passer(seed) {
  const r = rand(seed * 71 + 3);
  const mat = cloth();
  const pickOf = (a) => a[Math.floor(r() * a.length)];
  const coat = pickOf(["#34424a", "#5a3038", "#3c4a3c", "#6b5a44", "#2c3140", "#7a6a58"]);
  const brolly = pickOf(["#b3271e", "#1f5a56", "#d8a23a", "#20262c", "#e6dcc2"]);
  const skin = pickOf(["#c58a60", "#a86c46", "#d6a27c"]);
  const hair = pickOf(["#120c0a", "#1f120b", "#5c1f24", "#1f4a4a"]);
  const skirt = r() < 0.4;
  const root = new THREE.Group();
  const up = new THREE.Group();
  root.add(up);
  // every third one wears a djellaba with the hood up, and needs no umbrella
  const hooded = seed % 3 === 0;
  if (hooded) {
    const robe = pickOf(["#8d8272", "#5d4a3a", "#c9bda2", "#3f4a52"]);
    const band = pickOf(["#2c241c", "#e6dcc2"]);
    up.add(part(mat, [
      [lathe([[0, 0], [0.29, 0], [0.27, 0.3], [0.21, 0.8], [0.225, 1.02], [0.2, 1.16], [0.1, 1.25], [0, 1.27]], 24), robe, 0, 0.22, 0, 1.02, 1, 0.82],
      [BALL, skin, 0, 1.6, 0.035, 0.086, 0.112, 0.092],
      [new THREE.SphereGeometry(1, 20, 14, Math.PI * 0.82, Math.PI * 1.36, 0, Math.PI * 0.72), robe, 0, 1.6, 0.0, 0.142, 0.17, 0.15],
      [new THREE.ConeGeometry(0.12, 0.26, 16), robe, 0, 1.66, -0.15, 1, 1, 0.8, -1.95],
      [lathe([[0.17, 0], [0.19, 0.05], [0.13, 0.14], [0.08, 0.16]], 20), robe, 0, 1.4, -0.02, 1, 1, 0.95],
      [BOX, band, 0, 1.0, 0.176, 0.02, 0.86, 0.012, -0.03],
      ...[0, 1, 2, 3, 4, 5].map((k) => [BALL, band, 0, 0.72 + k * 0.12, 0.186, 0.014, 0.014, 0.01]),
      ...[-1, 1].flatMap((s) => [[lathe([[0.09, 0], [0.075, 0.2], [0.062, 0.44], [0.03, 0.5]], 14), robe, s * 0.235, 0.94, 0.02, 1, 1, 1, 0.1, 0, s * -0.08], [BALL, skin, s * 0.245, 0.92, 0.03, 0.032, 0.05, 0.03]]),
      ...(seed % 2 ? [[BOX, "#a3522a", 0.27, 0.62, 0.05, 0.1, 0.34, 0.3], [BOX, "#5b3419", 0.27, 0.84, 0.05, 0.02, 0.18, 0.2]] : []),
    ]));
  }
  const ribs = lathe([[0, 0.3], [0.2, 0.27], [0.42, 0.16], [0.58, 0], [0.57, -0.005], [0.4, 0.13], [0, 0.26]], 8);
  if (!hooded) up.add(part(mat, [
    [lathe([[0, 0], [skirt ? 0.25 : 0.21, 0], [0.16, 0.5], [0.185, 0.78], [0.17, 0.9], [0.06, 0.98]], 18), coat, 0, 0.52, 0, 1.05, 1, 0.78],
    [BALL, skin, 0, 1.6, 0.01, 0.09, 0.115, 0.1],
    [BALL, hair, 0, 1.635, -0.026, 0.108, 0.118, 0.108],
    [BALL, hair, 0, 1.54, -0.03, 0.095, 0.09, 0.08],
    [cap(0.05, 0.42, 9), coat, -0.21, 1.16, 0.02, 1, 1, 1, 0.12],
    [cap(0.05, 0.2, 9), coat, 0.2, 1.26, 0.04, 1, 1, 1, -0.4],
    [cap(0.045, 0.2, 9), coat, 0.17, 1.2, 0.17, 1, 1, 1, -2.2],
    [BALL, skin, 0.15, 1.28, 0.27, 0.035, 0.04, 0.035],
    [CYL, "#1c1410", 0.15, 1.62, 0.27, 0.011, 0.95, 0.011],
    [ribs, brolly, 0.1, 1.82, 0.16],
    ...Array.from({ length: 8 }, (_, k) => [CYL, "#c9ccc4", 0.1 + Math.sin((k / 8) * 6.283) * 0.56, 1.815, 0.16 + Math.cos((k / 8) * 6.283) * 0.56, 0.008, 0.05, 0.008]),
    [cap(0.055, 0.1, 9), pickOf(["#b3271e", "#e6dcc2", "#1f5a56"]), 0, 1.47, 0.02, 1.7, 0.8, 1.2, 0, 0, Math.PI / 2],
  ]));
  const legs = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.08, 0.86, 0);
    g.add(part(mat, [[cap(0.055, 0.66, 9), "#1d2126", 0, -0.4, 0], [cap(0.042, 0.14, 9), "#0e0a08", 0, -0.82, 0.05, 1, 1, 0.8, Math.PI / 2]]));
    root.add(g);
    return g;
  });
  let ph = r() * 6;
  return {
    root,
    hooded,
    update(dt, speed) {
      ph += dt * speed * 4.6;
      legs.forEach((l, i) => (l.rotation.x = Math.sin(ph + i * Math.PI) * 0.42));
      up.position.y = Math.abs(Math.cos(ph)) * 0.02;
    },
  };
}

/* ---- someone at a café table ---- */
export function sitter(seed) {
  const r = rand(seed * 131 + 7);
  const mat = cloth();
  const pickOf = (a) => a[Math.floor(r() * a.length)];
  const coat = pickOf(["#3d4f5c", "#7a4a36", "#4a5a44", "#2e3340", "#8d8272"]);
  const skin = pickOf(["#c58a60", "#a86c46", "#d6a27c"]);
  const hair = pickOf(["#120c0a", "#1f120b", "#6a6660"]);
  const root = new THREE.Group();
  root.add(part(mat, [
    ...[-1, 1].flatMap((s) => [[cap(0.075, 0.34, 9), "#22262c", s * 0.1, 0.52, 0.2, 1, 1, 1, Math.PI / 2 - 0.05], [cap(0.055, 0.36, 9), "#22262c", s * 0.1, 0.27, 0.42, 1, 1, 1, 0.06], [cap(0.044, 0.14, 9), "#120c09", s * 0.1, 0.06, 0.48, 1, 1, 0.8, Math.PI / 2]]),
  ]));
  const up = new THREE.Group();
  up.position.y = 0.5;
  root.add(up);
  up.add(part(mat, [
    [lathe([[0, 0], [0.17, 0], [0.175, 0.16], [0.2, 0.4], [0.18, 0.52], [0.08, 0.6], [0, 0.61]], 20), coat, 0, -0.03, 0, 1.04, 1, 0.76],
    ...[-1, 1].flatMap((s) => [[cap(0.052, 0.2, 9), coat, s * 0.215, 0.36, 0.05, 1, 1, 1, -0.5, 0, s * 0.1], [cap(0.045, 0.2, 9), coat, s * 0.17, 0.24, 0.2, 1, 1, 1, -1.4, 0, s * -0.4], [BALL, skin, s * 0.11, 0.26, 0.34, 0.035, 0.03, 0.045]]),
    [cap(0.055, 0.1, 9), pickOf(["#b3271e", "#d8a23a", "#e6dcc2"]), 0, 0.565, 0.01, 1.6, 0.8, 1.2, 0, 0, Math.PI / 2],
  ]));
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0.02);
  head.add(part(mat, [
    [BALL, skin, 0, 0, 0, 0.09, 0.118, 0.1],
    [new THREE.ConeGeometry(0.017, 0.05, 8), skin, 0, -0.01, 0.1, 1, 1, 1, -0.32],
    [new THREE.SphereGeometry(1, 20, 12, 0, 6.283, 0, 1.75), hair, 0, 0.018, -0.014, 0.1, 0.115, 0.106],
    ...(seed % 2 ? [[new THREE.CylinderGeometry(0.085, 0.1, 0.1, 18), "#8f2a22", 0, 0.12, -0.01], [CYL, "#17100d", 0.02, 0.18, -0.03, 0.006, 0.04, 0.006]] : []),
  ]));
  up.add(head);
  return {
    root,
    update(t) {
      up.rotation.x = 0.1 + Math.sin(t * 0.6) * 0.025;
      head.rotation.set(Math.sin(t * 0.43) * 0.09, Math.sin(t * 0.31) * 0.5, 0);
    },
  };
}
