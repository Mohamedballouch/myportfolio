// Everyone else on the street: the cat, people going home, and whoever is still at the café.
import * as THREE from "three";
import { Batch, BOX, CYL, mat4, rand } from "./city-kit.js";

const SPH = new THREE.SphereGeometry(1, 24, 18);
const BALL = new THREE.SphereGeometry(1, 14, 10);
const DOT = new THREE.SphereGeometry(1, 8, 6);
const cap = (r, l, n = 14) => new THREE.CapsuleGeometry(r, l, n > 9 ? 6 : 3, n);
// wool and gabardine: a fine twill, soft creases, a lighter edge where the light comes from behind
export const cloth = () => {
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
// Merge a set of parts into one mesh per joint.
export function part(mat, list) {
  const b = new Batch(1e9);
  for (const [g, c, ...m] of list) b.add("m", (g === SPH || g === BALL) && Math.max(m[3], m[4], m[5]) < 0.045 ? DOT : g, mat4(...m), c, null);
  const o = new THREE.Group();
  b.build({ m: mat }, o);
  return o;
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
// hail: one arm is free to wave down a taxi
export function passer(seed, { hail = false } = {}) {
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
  let sleeve = coat;
  if (hooded) {
    const robe = pickOf(["#8d8272", "#5d4a3a", "#c9bda2", "#3f4a52"]);
    const band = pickOf(["#2c241c", "#e6dcc2"]);
    sleeve = robe;
    up.add(part(mat, [
      [lathe([[0, 0], [0.29, 0], [0.27, 0.3], [0.21, 0.8], [0.225, 1.02], [0.2, 1.16], [0.1, 1.25], [0, 1.27]], 24), robe, 0, 0.22, 0, 1.02, 1, 0.82],
      [BALL, skin, 0, 1.6, 0.035, 0.086, 0.112, 0.092],
      [new THREE.SphereGeometry(1, 20, 14, Math.PI * 0.82, Math.PI * 1.36, 0, Math.PI * 0.72), robe, 0, 1.6, 0.0, 0.142, 0.17, 0.15],
      [new THREE.ConeGeometry(0.12, 0.26, 16), robe, 0, 1.66, -0.15, 1, 1, 0.8, -1.95],
      [lathe([[0.17, 0], [0.19, 0.05], [0.13, 0.14], [0.08, 0.16]], 20), robe, 0, 1.4, -0.02, 1, 1, 0.95],
      [BOX, band, 0, 1.0, 0.176, 0.02, 0.86, 0.012, -0.03],
      ...[0, 1, 2, 3, 4, 5].map((k) => [BALL, band, 0, 0.72 + k * 0.12, 0.186, 0.014, 0.014, 0.01]),
      ...(hail ? [1] : [-1, 1]).flatMap((s) => [[lathe([[0.09, 0], [0.075, 0.2], [0.062, 0.44], [0.03, 0.5]], 14), robe, s * 0.235, 0.94, 0.02, 1, 1, 1, 0.1, 0, s * -0.08], [BALL, skin, s * 0.245, 0.92, 0.03, 0.032, 0.05, 0.03]]),
      ...(seed % 2 ? [[BOX, "#a3522a", 0.27, 0.62, 0.05, 0.1, 0.34, 0.3], [BOX, "#5b3419", 0.27, 0.84, 0.05, 0.02, 0.18, 0.2]] : []),
    ]));
  }
  const ribs = lathe([[0, 0.3], [0.2, 0.27], [0.42, 0.16], [0.58, 0], [0.57, -0.005], [0.4, 0.13], [0, 0.26]], 8);
  if (!hooded) up.add(part(mat, [
    [lathe([[0, 0], [skirt ? 0.25 : 0.21, 0], [0.16, 0.5], [0.185, 0.78], [0.17, 0.9], [0.06, 0.98]], 18), coat, 0, 0.52, 0, 1.05, 1, 0.78],
    [BALL, skin, 0, 1.6, 0.01, 0.09, 0.115, 0.1],
    [BALL, hair, 0, 1.635, -0.026, 0.108, 0.118, 0.108],
    [BALL, hair, 0, 1.54, -0.03, 0.095, 0.09, 0.08],
    ...(hail ? [] : [[cap(0.05, 0.42, 9), coat, -0.21, 1.16, 0.02, 1, 1, 1, 0.12]]),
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
  let arm = null;
  if (hail) {
    const wide = hooded ? 1.35 : 1;
    arm = new THREE.Group();
    arm.position.set(hooded ? -0.2 : -0.19, 1.38, 0.01);
    arm.add(part(mat, [[cap(0.05, 0.22, 9), sleeve, 0, -0.14, 0, wide, 1, wide]]));
    const fore = new THREE.Group();
    fore.position.y = -0.29;
    fore.add(part(mat, [[cap(0.043, 0.18, 9), sleeve, 0, -0.11, 0, wide, 1, wide], [BALL, skin, 0, -0.27, 0.005, 0.034, 0.055, 0.026]]));
    arm.add(fore);
    up.add(arm);
    arm.fore = fore;
  }
  let raised = hail ? 1 : 0;
  let ph = r() * 6;
  return {
    root,
    hooded,
    // up from 0 to 1, t swings it
    wave(up, t) {
      raised += (up - raised) * 0.12;
      arm.rotation.set(-0.12 * raised, 0, -2.55 * raised);
      arm.fore.rotation.set(0, 0, raised * (-0.35 + Math.sin(t) * 0.4));
    },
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
