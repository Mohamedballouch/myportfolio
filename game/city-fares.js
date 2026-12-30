// People who need a taxi. Each has a question about me and wants to go to the door that answers it.
// The words are in copy.js; the last one only turns up when the others have been driven.
import * as THREE from "three";
import { KERB } from "./city-world.js";
import { passer } from "./city-people.js";
import { kerbside } from "./city-drive.js";
import { outline } from "./star.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// who, where they stand at the kerb, and the place they want to go to
export const FARES = [
  { id: "now", x: 5.7, z: -17.6, to: "Exakis Nelite", seed: 4 },
  { id: "study", x: 5.75, z: -73, to: "inpt", seed: 6 },
  { id: "abroad", x: -5.7, z: -99.4, to: "BlackStone Eit", seed: 8 },
  { id: "trust", x: 5.75, z: -51, to: "DXC Technology", seed: 9 },
  { id: "research", x: -5.75, z: -49.5, to: "lab", seed: 5 },
  { id: "reach", x: 5.75, z: 1, to: "phone", seed: 7, last: true },
];
export const CLOSE = 3.4; // how near the middle of the star the taxi has to stop

function star(size, draw) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  g.translate(size / 2, size / 2);
  const path = (r) => {
    g.beginPath();
    for (const [x, y] of outline(r)) g.lineTo(x, y);
    g.closePath();
  };
  draw(g, path, size / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function makeFares(scene, spots) {
  // over their heads: a gold star with a question mark
  const sign = star(128, (g, path, r) => {
    g.shadowColor = "#ffb52e";
    g.shadowBlur = 12;
    g.fillStyle = "#ffd21f";
    path(r * 0.8);
    g.fill();
    g.shadowBlur = 0;
    g.fillStyle = "#b3271e";
    path(r * 0.66);
    g.fill();
    g.fillStyle = "#fff0c4";
    g.font = `700 ${r * 0.92}px Archivo, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("?", 0, r * 0.05);
  });
  // on the road: where to stop
  const floor = star(512, (g, path, r) => {
    const glow = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.95);
    glow.addColorStop(0, "rgba(255,190,60,.05)");
    glow.addColorStop(0.7, "rgba(255,190,60,.28)");
    glow.addColorStop(1, "rgba(255,190,60,0)");
    g.fillStyle = glow;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.lineJoin = "round";
    for (const [k, w] of [[0.86, 16], [0.7, 5], [0.34, 5]]) {
      g.strokeStyle = "#ffcb52";
      g.lineWidth = w;
      path(r * k);
      g.stroke();
    }
  });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: floor, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.renderOrder = 3;
  ring.position.y = 0.032;
  ring.visible = false;
  scene.add(ring);

  const items = FARES.map((f) => {
    const fig = passer(f.seed, { hail: true });
    const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: sign, transparent: true, depthWrite: false }));
    mark.scale.setScalar(0.78);
    scene.add(fig.root, mark);
    const to = spots.find((s) => s.id === f.to);
    const at = kerbside(f.x, f.z);
    // stands facing the road
    return { ...f, kind: "fare", to, fig, mark, at: { x: at.x, z: f.z }, stop: kerbside(to.pos.x, to.pos.z), pos: new THREE.Vector3(f.x, KERB, f.z), look: new THREE.Vector3(f.x, 0, f.z), phase: "wait", t: 0, px: f.x, pz: f.z, yaw: f.x > 0 ? -Math.PI / 2 : Math.PI / 2 };
  });
  const walk = (i, tx, tz, v, dt) => {
    const dx = tx - i.px;
    const dz = tz - i.pz;
    const d = Math.hypot(dx, dz);
    if (d < 0.12) return true;
    i.px += (dx / d) * Math.min(d, v * dt);
    i.pz += (dz / d) * Math.min(d, v * dt);
    i.yaw = Math.atan2(dx, dz);
    return false;
  };

  const fares = {
    items,
    ring,
    aboard: null,
    get done() {
      return items.filter((i) => i.phase === "out" || i.phase === "gone").length;
    },
    waiting: () => items.filter((i) => i.phase === "wait" && (!i.last || fares.done === items.length - 1)),
    // the passenger gets out here
    drop(i, cab) {
      const s = Math.sign((i.to.pos.x - cab.x) * Math.cos(cab.yaw) - (i.to.pos.z - cab.z) * Math.sin(cab.yaw)) || 1;
      i.px = cab.x + Math.cos(cab.yaw) * 1.45 * s;
      i.pz = cab.z - Math.sin(cab.yaw) * 1.45 * s;
      i.phase = "out";
      i.t = 0;
      fares.aboard = null;
    },
    // returns what just happened: somebody got in, or arrived
    update(dt, clock, cab, { driving, quiet, eye, calm, clear }) {
      let news = null;
      const still = driving && Math.abs(cab.speed) < 0.9;
      const free = fares.waiting();
      const near = (p) => Math.hypot(p.x - cab.x, p.z - cab.z);
      for (const i of items) {
        let speed = 0;
        if (i.phase === "wait" && free.includes(i) && !fares.aboard && still && near(i.at) < CLOSE && !items.some((o) => o.phase === "in")) i.phase = "in";
        else if (i.phase === "in") {
          speed = 2;
          if (!driving || near(i.at) > CLOSE + 2.5) {
            // drove off without them: back to the kerb
            if (walk(i, i.x, i.z, 2, dt)) {
              i.phase = "wait";
              i.yaw = i.x > 0 ? -Math.PI / 2 : Math.PI / 2;
            }
          } else {
            const s = Math.sign((i.x - cab.x) * Math.cos(cab.yaw) - (i.z - cab.z) * Math.sin(cab.yaw)) || 1;
            if (walk(i, cab.x + Math.cos(cab.yaw) * 1.2 * s - Math.sin(cab.yaw) * 0.6, cab.z - Math.sin(cab.yaw) * 1.2 * s - Math.cos(cab.yaw) * 0.6, 3.2, dt)) {
              i.phase = "aboard";
              fares.aboard = i;
              news = { type: "in", fare: i };
            }
          }
        } else if (i.phase === "aboard" && still && near(i.stop) < CLOSE) {
          fares.drop(i, cab);
          news = { type: "out", fare: i };
        } else if (i.phase === "out") {
          i.t += dt;
          // through the door, or to the rail to watch the sea
          const [tx, tz] = i.last ? [i.to.pos.x + 3.6, -174.6] : [i.to.look.x, i.to.look.z];
          if (walk(i, tx, tz, 1.7, dt)) i.last ? (i.yaw = Math.PI) : (i.phase = "gone");
          else speed = 1.7;
        }
        const here = i.phase === "in" || i.phase === "out" || (i.phase === "wait" && free.includes(i));
        i.fig.root.visible = here && Math.abs(i.pz - eye.z) < 90 && Math.hypot(i.px - eye.x, i.pz - eye.z) > 1.6 && clear({ x: i.px, z: i.pz });
        i.mark.visible = i.fig.root.visible && i.phase === "wait" && !fares.aboard && !quiet;
        const y = Math.abs(i.px) > 5.1 && i.pz > -153 ? KERB : i.pz < -166 ? KERB : 0;
        i.fig.root.position.set(i.px, y, i.pz);
        i.fig.root.rotation.y = i.yaw;
        i.mark.position.set(i.px, y + 2.62 + (calm ? 0 : Math.sin(clock * 2.4 + i.seed) * 0.05), i.pz);
        if (i.fig.root.visible) {
          i.fig.update(dt, speed);
          i.fig.wave(i.phase === "wait" ? 1 : 0, calm ? 0 : clock * 5 + i.seed);
        }
      }
      // the star on the road: where the passenger goes, or the nearest person waving
      const to = fares.aboard ? fares.aboard.stop : free.filter((i) => near(i.at) < 60).sort((a, b) => near(a.at) - near(b.at))[0]?.at;
      const on = driving && to ? 1 : 0;
      ring.visible = on > 0 && clear(to);
      if (on) {
        ring.position.set(to.x, 0.032, to.z);
        if (!calm) ring.rotation.y = clock * 0.25;
        ring.material.opacity = calm ? 0.8 : 0.72 + Math.sin(clock * 3) * 0.16;
      }
      return news;
    },
  };
  return fares;
}

/* ---- fireworks over the sea ---- */
const SHELLS = 7;
const SPARKS = 170;
const TAIL = 7; // every spark drags its last moments behind it
const COLOURS = [["#ff4a34", "#ffd27a"], ["#43e08c", "#fff3c4"], ["#ffc83d", "#fff0c4"], ["#6fb4ff", "#ffffff"], ["#ff7a2e", "#ffe08a"]];
export function makeFireworks(scene) {
  const dir = new Float32Array(SPARKS * TAIL * 3);
  const seed = new Float32Array(SPARKS * TAIL);
  const lag = new Float32Array(SPARKS * TAIL);
  for (let i = 0; i < SPARKS; i++) {
    const y = 1 - (2 * (i + 0.5)) / SPARKS;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    const s = Math.abs((Math.sin(i * 91.7) * 43758.5453) % 1);
    for (let k = 0; k < TAIL; k++) {
      dir.set([Math.cos(a) * r, y, Math.sin(a) * r], (i * TAIL + k) * 3);
      seed[i * TAIL + k] = s;
      lag[i * TAIL + k] = k / (TAIL - 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(dir, 3));
  geo.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("lag", new THREE.BufferAttribute(lag, 1));
  const shells = Array.from({ length: SHELLS }, () => {
    const u = { age: { value: -1 }, size: { value: 12 }, wide: { value: 10 }, still: { value: 0 }, one: { value: new THREE.Color() }, two: { value: new THREE.Color() }, scale: { value: 700 } };
    const m = new THREE.Points(geo, new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute float seed, lag; uniform float age, size, wide, still, scale; varying float a; varying float s;
      void main() {
        s = abs(seed);
        vec3 p; float r = 1.;
        if (age < 1.) { // climbing: a short tail of sparks
          float t = max(0., age - (s + lag) * .1);
          p = vec3(sin(s * 40.) * .12, mix(-26., 0., 1. - (1. - t) * (1. - t)), cos(s * 31.) * .12);
          a = (1. - s) * (1. - lag) * .35 * (1. - still); r = .7;
        } else {
          float now = age - 1.; float t = max(0., now - lag * mix(.1, .5, smoothstep(0., 1.6, now)) * (1. - still));
          p = position * wide * (.86 + s * .2) * mix(1. - exp(-2.6 * t), 1., still);
          p.y -= t * t * 1.05 * (1. - still);
          a = mix(1. - smoothstep(1.2 + s * .8, 2.7 + s * .8, now), smoothstep(0., 1.4, t) * (1. - smoothstep(1.8, 3., t)), still);
          a *= mix(.65 + .35 * sin(t * (24. + s * 20.) + s * 60.), 1., max(still, 1. - smoothstep(.9, 1.4, now)));
          a *= mix(1., .16, lag); r = mix(1.25, .6, lag) * (1. + 2.2 * exp(-now * 9.));
        }
        vec4 v = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * v;
        gl_PointSize = r * scale * 1.05 / -v.z;
      }`,
      fragmentShader: `uniform vec3 one, two; uniform float age; varying float a; varying float s;
      void main() { float d = length(gl_PointCoord - .5) * 2.; float k = exp(-d * d * 5.) - .007; vec3 c = mix(two, one, smoothstep(1., 1.7, age + s * .3)); gl_FragColor = vec4(c * 2.6, 1.) * max(k, 0.) * a; }`,
    }));
    m.frustumCulled = false;
    m.visible = false;
    m.renderOrder = 4;
    scene.add(m);
    return { m, u };
  });
  let left = 0;
  let next = 0;
  let turn = 0;
  let n = 0;
  return {
    shells,
    get on() {
      return left > 0;
    },
    start(seconds = 26) {
      left = seconds;
      next = 0.6;
      n = 0;
    },
    stop() {
      left = 0;
      for (const { m, u } of shells) {
        m.visible = false;
        u.age.value = -1;
      }
    },
    // bang(near) is called when one opens
    update(dt, { calm, height, bang }) {
      if (left > 0) left -= dt;
      next -= dt;
      if (left > 4 && next <= 0) {
        const { m, u } = shells[(turn = (turn + 1) % SHELLS)];
        const [one, two] = COLOURS[n % COLOURS.length];
        const finale = left < 9;
        u.one.value.set(one);
        u.two.value.set(two);
        u.age.value = 0;
        u.still.value = calm ? 1 : 0;
        u.wide.value = 12 + ((n * 7) % 5) * 1.8;
        m.position.set(((n * 37) % 70) - 4, 20 + ((n * 13) % 17), -240 - ((n * 11) % 18));
        m.visible = true;
        n++;
        next = calm ? 2.4 : finale ? 0.45 : 1;
      }
      for (const { m, u } of shells) {
        if (!m.visible) continue;
        const was = u.age.value;
        u.age.value += dt;
        u.scale.value = height;
        if (was < 1 && u.age.value >= 1) bang(m.position);
        if (u.age.value > 4.8) m.visible = false;
      }
    },
  };
}
