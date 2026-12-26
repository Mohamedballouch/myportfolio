// The cars: rounded pressings, chrome, seats behind the glass, and rain standing in beads on the paint.
import * as THREE from "three";
import { Batch, BOX, CYL, PLANE, mat4, lettering } from "./city-kit.js";

const BEADS = `varying vec3 vObj; varying vec3 vObjN; uniform float wet;
float bh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 beads(vec2 p, float size){ vec2 i = floor(p), f = fract(p) - .5; vec2 o = (vec2(bh(i), bh(i + 7.7)) - .5) * .56; float r = .10 + .26 * bh(i + 3.3) * bh(i + 5.1); vec2 d = f - o; float l = length(d); return vec3(d / r, 1.) * step(l, r) * step(.38, bh(i + 1.9)); }`;
// water that has not run off yet: small lenses that bend the light
export const wetPaint = (m, wet) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.wet = wet;
    s.vertexShader = `varying vec3 vObj; varying vec3 vObjN;\n${s.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\n vObj = position; vObjN = normal;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${BEADS}`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { vec3 a = abs(vObjN); vec2 q = a.y > .6 ? vObj.xz : a.x > a.z ? vObj.zy : vObj.xy; float near = smoothstep(11., 4., length(vViewPosition)) * wet;
        if (near > 0.) { vec3 b = beads(q * 58., 1.) + beads(q * 37. + 4., 1.) * .8; vec3 side = a.y > .6 ? vec3(b.x, 0., b.y) : a.x > a.z ? vec3(0., b.y, b.x) : vec3(b.x, b.y, 0.); normal = normalize(normal + mat3(viewMatrix) * side * .62 * near); } }`)
      .replace("#include <clearcoat_normal_fragment_begin>", "vec3 clearcoatNormal = normal;");
  };
  return m;
};

const shape = (pts) => {
  // points with a third number are rounded by that much
  const s = new THREE.Shape();
  const n = pts.length;
  pts.forEach(([x, y, r = 0.05], i) => {
    const [ax, ay] = pts[(i + n - 1) % n];
    const [bx, by] = pts[(i + 1) % n];
    const la = Math.hypot(ax - x, ay - y);
    const lb = Math.hypot(bx - x, by - y);
    const k = Math.min(r, la * 0.48, lb * 0.48);
    const p = [x + ((ax - x) / la) * k, y + ((ay - y) / la) * k];
    const q = [x + ((bx - x) / lb) * k, y + ((by - y) / lb) * k];
    if (i) s.lineTo(...p);
    else s.moveTo(...p);
    s.quadraticCurveTo(x, y, ...q);
  });
  s.closePath();
  return s;
};
const press = (s, wide, bevel, seg = 3) => new THREE.ExtrudeGeometry(s, { depth: wide - bevel * 2, bevelEnabled: true, bevelSize: bevel * 0.7, bevelThickness: bevel, bevelSegments: seg, curveSegments: 3 }).translate(0, 0, -(wide - bevel * 2) / 2).rotateY(-Math.PI / 2);

// side view, nose to +x (turned so the car drives towards +z), with the wheel arches cut out
const lower = shape([[-1.98, 0.34, 0.08], [-2.03, 0.66, 0.12], [-1.93, 0.86, 0.1], [-1.05, 0.93, 0.2], [0.86, 0.92, 0.2], [1.8, 0.78, 0.22], [2.03, 0.62, 0.1], [2.02, 0.32, 0.08], [1.7, 0.24, 0.05], [1.66, 0.36, 0.1], [1.5, 0.62, 0.16], [1.28, 0.68, 0.16], [1.06, 0.62, 0.16], [0.9, 0.36, 0.1], [0.86, 0.22, 0.04], [-0.82, 0.22, 0.04], [-0.86, 0.36, 0.1], [-1.02, 0.62, 0.16], [-1.24, 0.68, 0.16], [-1.46, 0.62, 0.16], [-1.62, 0.36, 0.1], [-1.66, 0.24, 0.05]]);
const roof = shape([[-1.44, 0.88, 0.04], [-1.12, 1.33, 0.16], [-0.78, 1.45, 0.2], [0.14, 1.45, 0.24], [0.44, 1.36, 0.16], [0.98, 0.88, 0.04]]);
const GEO = {};
const geometry = () => {
  if (GEO.body) return GEO;
  GEO.body = press(lower, 1.62, 0.13);
  GEO.top = press(shape([[-1.13, 1.33, 0.12], [-0.8, 1.46, 0.2], [0.16, 1.46, 0.24], [0.45, 1.36, 0.14], [0.38, 1.31, 0.05], [-1.02, 1.3, 0.05]]), 1.26, 0.1);
  GEO.glass = press(roof, 1.27, 0.09, 2);
  return GEO;
};
const wetness = { value: 1 };
export const carsWet = (v) => (wetness.value = v);

export function car(colour, { taxi = false, lights = false } = {}) {
  const g = new THREE.Group();
  const G = geometry();
  const paintMat = wetPaint(new THREE.MeshPhysicalMaterial({ color: colour, roughness: 0.42, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.5 }), wetness);
  const glass = wetPaint(new THREE.MeshPhysicalMaterial({ color: "#0c1517", roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.62, envMapIntensity: 1.7 }), wetness);
  const add = (geo, m, order) => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = m !== glass;
    o.receiveShadow = true;
    if (order) o.renderOrder = order;
    g.add(o);
    return o;
  };
  add(G.body, paintMat);
  add(G.top, paintMat);
  const b = new Batch(1e9);
  const trim = "#c4c8c0";
  const dark = "#0d1010";
  // pillars between the windows
  for (const s of [-1, 1]) {
    for (const [z, y, len, tilt] of [[-1.28, 1.1, 0.56, 0.62], [-0.3, 1.13, 0.5, 0.02], [0.74, 1.12, 0.66, -0.84]]) b.add("paint", BOX, mat4(s * 0.6, y, z, 0.05, len, 0.07, tilt, 0, s * 0.09), 0xffffff);
    b.add("metal", BOX, mat4(s * 0.816, 0.755, 0.02, 0.012, 0.022, 3.3), trim);
    for (const z of [-0.32, 0.72, -1.14]) b.add("metal", BOX, mat4(s * 0.8105, 0.6, z, 0.004, 0.54, 0.007), dark);
    for (const z of [-0.12, -0.98]) b.add("metal", BOX, mat4(s * 0.828, 0.8, z, 0.026, 0.022, 0.13), trim);
    b.add("metal", BOX, mat4(s * 0.8, 1.0, 0.72, 0.12, 0.02, 0.03), dark);
    b.add("metal", BOX, mat4(s * 0.9, 1.03, 0.72, 0.13, 0.11, 0.05), dark);
    b.add("metal", new THREE.TorusGeometry(0.135, 0.02, 8, 20), mat4(s * 0.57, 0.62, 2.05), trim);
    b.add("glow", CYL, mat4(s * 0.57, 0.62, 2.045, 0.122, 0.03, 0.122, Math.PI / 2), lights ? "#fff4cf" : "#4d4a42");
    b.add("glow", BOX, mat4(s * 0.6, 0.66, -2.03, 0.26, 0.12, 0.03), lights ? "#ff2a18" : "#4a0f0a");
    b.add("glow", BOX, mat4(s * 0.6, 0.57, -2.035, 0.26, 0.05, 0.03), "#5a3208");
    b.add("metal", BOX, mat4(s * 0.26, 0.965, 0.96, 0.36, 0.012, 0.018, 0.4, 0, s * 0.1), dark); // wipers
    // seats and headrests
    for (const z of [0.12, -0.72]) {
      b.add("seat", BOX, mat4(s * 0.3, 0.86, z, 0.44, 0.56, 0.12, -0.16), "#2c2622");
      b.add("seat", BOX, mat4(s * 0.3, 1.2, z - 0.06, 0.2, 0.13, 0.08), "#2c2622");
    }
  }
  for (const z of [2.1, -2.1]) {
    b.add("metal", new THREE.CapsuleGeometry(0.07, 1.42, 4, 10), mat4(0, 0.4, z, 1, 1, 0.8, 0, 0, Math.PI / 2), trim);
    b.add("metal", BOX, mat4(0, 0.53, z * 0.995, 0.46, 0.11, 0.02), "#e4e2d6");
  }
  b.add("metal", BOX, mat4(0, 0.64, 2.055, 0.78, 0.13, 0.03), dark);
  for (let k = 0; k < 4; k++) b.add("metal", BOX, mat4(0, 0.595 + k * 0.03, 2.075, 0.76, 0.008, 0.01), trim);
  b.add("metal", new THREE.TorusGeometry(0.17, 0.014, 6, 18), mat4(-0.3, 1.02, 0.5, 1, 1, 1, -0.5), dark);
  b.add("metal", CYL, mat4(0.62, 1.18, 0.95, 0.006, 0.62, 0.006, 0.3), dark);
  b.add("seat", BOX, mat4(0, 0.3, 0, 1.3, 0.12, 3.1), "#060808");
  if (taxi) {
    b.add("metal", BOX, mat4(0, 1.5, -0.35, 1.1, 0.03, 0.03), dark);
    for (let k = 0; k < 6; k++) b.add("metal", BOX, mat4(0, 1.6, -0.95 + k * 0.24, 1.14, 0.025, 0.03), "#20262a");
    for (const s of [-1, 1]) {
      b.add("metal", BOX, mat4(s * 0.56, 1.63, -0.35, 0.03, 0.03, 1.26), "#20262a");
      for (const z of [-0.9, 0.2]) b.add("metal", BOX, mat4(s * 0.54, 1.53, z, 0.03, 0.18, 0.03), "#20262a");
    }
    b.add("glow", BOX, mat4(0, 1.74, 0.18, 0.62, 0.17, 0.16), "#ffe6a8");
    const { map } = lettering("PETIT TAXI", { font: "700 90px 'League Gothic', Impact, sans-serif", colour: "#5e120d", halo: 0 });
    for (const s of [1, -1]) {
      const p = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ map, transparent: true }));
      p.scale.set(0.56, 0.17, 1);
      p.position.set(0, 1.74, 0.18 + s * 0.085);
      p.rotation.y = s > 0 ? 0 : Math.PI;
      g.add(p);
    }
  }
  b.build({ paint: paintMat, seat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.9, envMapIntensity: 1.4 }), glow: Object.assign(new THREE.MeshBasicMaterial({ vertexColors: true }), { color: new THREE.Color(3, 3, 3) }) }, g);
  add(G.glass, glass, 2);
  const wheels = [];
  const hub = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.85 });
  const tyreGeo = new THREE.LatheGeometry([[0.19, -0.09], [0.29, -0.1], [0.315, -0.07], [0.32, 0], [0.315, 0.07], [0.29, 0.1], [0.19, 0.09]].map(([x, y]) => new THREE.Vector2(x, y)), 22).rotateZ(Math.PI / 2);
  for (const [x, z] of [[-0.72, 1.28], [0.72, 1.28], [-0.72, -1.24], [0.72, -1.24]]) {
    const w = new THREE.Group();
    const h = new Batch(1e9);
    h.add("hub", tyreGeo, mat4(0, 0, 0), "#070808", null);
    h.add("hub", CYL, mat4(0, 0, 0, 0.2, 0.12, 0.2, 0, 0, Math.PI / 2), "#8d918b");
    const s = Math.sign(x);
    h.add("hub", CYL, mat4(s * 0.07, 0, 0, 0.075, 0.03, 0.075, 0, 0, Math.PI / 2), "#e2e4dc");
    for (let k = 0; k < 8; k++) h.add("hub", CYL, mat4(s * 0.062, Math.cos((k / 8) * 6.283) * 0.14, Math.sin((k / 8) * 6.283) * 0.14, 0.024, 0.01, 0.024, 0, 0, Math.PI / 2), "#101212");
    h.build({ hub }, w);
    w.position.set(x, 0.32, z);
    g.add(w);
    wheels.push(w);
  }
  if (lights) {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: "varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); vY = uv.y; gl_Position = projectionMatrix * p; }",
      fragmentShader: "varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 2.0); float a = e * pow(vY, 2.2) * 0.22; gl_FragColor = vec4(vec3(1.,.93,.75) * a * 2., a); }",
    });
    for (const s of [-1, 1]) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(1.5, 9, 20, 1, true).translate(0, -4.5, 0), m);
      c.rotation.x = -Math.PI / 2 + 0.05;
      c.position.set(s * 0.57, 0.62, 2.1);
      c.renderOrder = 5;
      g.add(c);
    }
  }
  return { root: g, wheels };
}
