// Columns of light over the doors that hold an answer: the better the match, the taller the column.
import * as THREE from "three";
import { outline } from "./star.js";

const MAX = 3;
export const COLOURS = ["#ff9d1c", "#35dcbc", "#86a8ff"];
export const TALL = 34;

// the walls of a star, open at both ends, one unit high
function walls(R) {
  const pts = outline(R);
  const pos = [];
  const along = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    for (const [p, y, u] of [[a, 0, 0], [b, 0, 1], [b, 1, 1], [a, 0, 0], [b, 1, 1], [a, 1, 0]]) {
      pos.push(p[0], y, p[1]);
      along.push(u, y);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(along, 2));
  return g;
}

const material = (uniforms, fragmentShader, extra = {}) =>
  new THREE.ShaderMaterial({
    uniforms,
    vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    ...extra,
  });

const SHAFT = `
  uniform vec3 colour; uniform float power, time, tall; varying vec2 at;
  void main() {
    float y = at.y * tall;
    float fade = pow(1. - at.y, .9) * (.45 + .55 * exp(-y * .12)) * smoothstep(0., .7, y);
    float edge = pow(abs(at.x - .5) * 2., 7.);           // the corners of the star burn brighter
    float rise = .62 + .38 * smoothstep(.1, .9, fract(y * .2 - time * .55)); // light climbing
    gl_FragColor = vec4(colour * (.075 + edge * .34) * rise * fade * power, 1.);
  }`;
const FLOOR = `
  uniform vec3 colour; uniform float power, time; varying vec2 at;
  void main() {
    vec2 p = at * 2. - 1.; float r = length(p);
    float ring = exp(-pow((r - .42) * 15., 2.)) + .5 * exp(-pow((r - fract(time * .28)) * 11., 2.)) * (1. - r);
    gl_FragColor = vec4(colour * (ring * .9 + exp(-r * r * 9.) * .75) * power * smoothstep(1., .8, r), 1.);
  }`;

export function makeBeacons(scene) {
  const outer = walls(1.35);
  const inner = walls(0.42);
  const flat = new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2);
  const items = COLOURS.slice(0, MAX).map((c) => {
    const u = { colour: { value: new THREE.Color(c) }, power: { value: 0 }, time: { value: 0 }, tall: { value: 1 } };
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(outer, material(u, SHAFT));
    const core = new THREE.Mesh(inner, material({ ...u, colour: { value: new THREE.Color(c).lerp(new THREE.Color("#fff"), 0.1) } }, SHAFT));
    const floor = new THREE.Mesh(flat, material(u, FLOOR));
    floor.position.y = 0.06;
    for (const m of [shaft, core, floor]) m.renderOrder = 6;
    for (const m of [shaft, core]) m.frustumCulled = false;
    g.add(shaft, core, floor);
    g.visible = false;
    scene.add(g);
    return { g, shaft, core, u, spot: null, share: 0, next: null, up: 0 };
  });

  // answers: [{ spot, share }], best first. A column that moves to another door goes down first.
  function show(answers) {
    items.forEach((b, i) => {
      const a = answers[i] ?? null;
      if (a && b.spot === a.spot) Object.assign(b, { share: a.share, next: null, leaving: false });
      else Object.assign(b, { next: a, leaving: true });
    });
  }
  function update(dt, clock, calm) {
    for (const b of items) {
      if (b.leaving) {
        b.up = calm ? 0 : Math.max(0, b.up - dt * 3.4);
        if (!b.up) {
          Object.assign(b, { spot: b.next?.spot ?? null, share: b.next?.share ?? 0, next: null, leaving: false, high: 0 });
          if (b.spot) b.g.position.set(b.spot.pos.x + Math.sign(b.spot.pos.x) * 0.2, 0.16, b.spot.pos.z);
        }
      } else if (b.spot) b.up = calm ? 1 : Math.min(1, b.up + dt * 1.15);
      b.g.visible = b.up > 0 && Boolean(b.spot);
      if (!b.g.visible) continue;
      const ease = 1 - (1 - b.up) ** 3;
      const want = TALL * (0.2 + 0.8 * b.share);
      b.high = calm || !b.high ? want : b.high + (want - b.high) * (1 - Math.exp(-dt * 4));
      const tall = Math.max(0.1, b.high * ease);
      b.shaft.scale.y = b.core.scale.y = b.u.tall.value = tall;
      b.top = tall;
      b.u.power.value = ease;
      b.u.time.value = calm ? 0.4 : clock;
      if (!calm) b.shaft.rotation.y = clock * 0.12;
    }
  }
  return { items, show, update };
}
