// The petit taxi you can drive: how it holds the wet road, what it does when it meets a wall, and what it looks like with somebody in it.
import * as THREE from "three";
import { Batch, BOX, CYL, mat4 } from "./city-kit.js";
import { car } from "./city-car.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const BASE = 2.5; // metres between the axles
const ROUND = 0.86; // the car is three circles in a row
const ALONG = [1.25, 0, -1.25];
export const TOP = 15; // metres a second

// The road, kerb to kerb: the boulevard, and the road along the sea as far as the tram rails.
const ROADS = [
  [-5.05, 5.05, -162, 11.2],
  [-33, 33, -162, -154.4],
];
export const newCab = () => ({ x: 4.02, z: -6, yaw: Math.PI, vx: 0, vz: 0, steer: 0, speed: 0, slide: 0, way: 0 });

// push the car out of whatever it is in, and say how hard it hit
function settle(c, walls) {
  let hit = 0;
  for (const along of ALONG) {
    const ox = Math.sin(c.yaw) * along;
    const oz = Math.cos(c.yaw) * along;
    const out = (nx, nz, deep) => {
      c.x += nx * deep;
      c.z += nz * deep;
      c.yaw += clamp((nx * oz - nz * ox) * deep * 0.35, -0.06, 0.06);
      const into = c.vx * nx + c.vz * nz;
      if (into >= 0) return;
      c.vx -= nx * into * 1.2;
      c.vz -= nz * into * 1.2;
      hit = Math.max(hit, -into);
    };
    let px = c.x + ox;
    let pz = c.z + oz;
    for (const w of walls) {
      if (px < w[0] - ROUND || px > w[1] + ROUND || pz < w[2] - ROUND || pz > w[3] + ROUND) continue;
      const qx = clamp(px, w[0], w[1]);
      const qz = clamp(pz, w[2], w[3]);
      const d = Math.hypot(px - qx, pz - qz);
      if (d >= ROUND) continue;
      if (d > 1e-4) out((px - qx) / d, (pz - qz) / d, ROUND - d);
      else {
        // the middle of the circle is inside: leave by the nearest side
        const [far, nx, nz] = [[px - w[0], -1, 0], [w[1] - px, 1, 0], [pz - w[2], 0, -1], [w[3] - pz, 0, 1]].sort((a, b) => a[0] - b[0])[0];
        out(nx, nz, far + ROUND);
      }
      px = c.x + ox;
      pz = c.z + oz;
    }
    // stay between the kerbs
    let best = null;
    for (const [x0, x1, z0, z1] of ROADS) {
      const qx = clamp(px, x0 + ROUND, x1 - ROUND);
      const qz = clamp(pz, z0 + ROUND, z1 - ROUND);
      const d = Math.hypot(px - qx, pz - qz);
      if (!best || d < best[0]) best = [d, qx - px, qz - pz];
    }
    if (best[0] > 1e-5) out(best[1] / best[0], best[2] / best[0], best[0]);
  }
  return hit;
}

// go and steer run from -1 to 1 (steer 1 is right); hand is the handbrake. Returns how hard the car hit something.
export function drive(c, { go = 0, steer = 0, hand = false }, dt, walls = []) {
  c.steer = damp(c.steer, clamp(steer, -1, 1), steer ? 5 : 9, dt);
  let f = c.vx * Math.sin(c.yaw) + c.vz * Math.cos(c.yaw);
  c.yaw -= (f / BASE) * Math.tan((c.steer * 0.74) / (1 + Math.abs(f) * 0.17)) * (hand ? 1.7 : 1) * dt;
  // let go of the wheel at speed and the car straightens up along the boulevard
  if (!steer && Math.abs(f) > 3 && c.z > -148) {
    const off = Math.atan2(Math.sin(c.yaw * 2), Math.cos(c.yaw * 2)) / 2;
    if (Math.abs(off) < 0.5) c.yaw -= off * (1 - Math.exp(-dt * 1.6));
  }
  const sx = Math.sin(c.yaw);
  const sz = Math.cos(c.yaw);
  f = c.vx * sx + c.vz * sz;
  let s = c.vx * sz - c.vz * sx;
  if (go > 0) f += (f < -0.2 ? 13 : 7.5 * Math.max(0, 1 - f / TOP)) * go * dt;
  else if (go < 0) f += (f > 0.4 ? 13 : 5 * Math.max(0, 1 + f / 5)) * go * dt;
  else f -= Math.sign(f) * Math.min(Math.abs(f), (0.9 + Math.abs(f) * 0.28) * dt);
  if (hand) f -= Math.sign(f) * Math.min(Math.abs(f), 6 * dt);
  s *= Math.exp(-(hand ? 1.3 : 5.5) * dt); // tyres on a wet road
  c.vx = sx * f + sz * s;
  c.vz = sz * f - sx * s;
  c.x += c.vx * dt;
  c.z += c.vz * dt;
  c.way += Math.abs(f) * dt;
  let hit = 0;
  for (let i = 0; i < 2; i++) hit = Math.max(hit, settle(c, walls.filter((w) => w[0] < c.x + 4 && w[1] > c.x - 4 && w[2] < c.z + 4 && w[3] > c.z - 4)));
  c.speed = c.vx * Math.sin(c.yaw) + c.vz * Math.cos(c.yaw);
  c.slide = Math.abs(s);
  return hit;
}

// the box a standing car takes up, for those who walk round it
export function footprint(c, out = []) {
  const s = Math.abs(Math.sin(c.yaw));
  const k = Math.abs(Math.cos(c.yaw));
  const a = s * 2.12 + k * 0.92;
  const b = k * 2.12 + s * 0.92;
  out[0] = c.x - a;
  out[1] = c.x + a;
  out[2] = c.z - b;
  out[3] = c.z + b;
  return out;
}

// where a taxi pulls up for somebody standing at x, z: beside the parked cars, on the right-hand side of the road
export function kerbside(x, z) {
  if (z < -152) return { x: clamp(x, -28, 28), z: -160.4, yaw: -Math.PI / 2 };
  const side = x >= 0 ? 1 : -1;
  const near = Math.abs(x - side * 1.95) < 2.2;
  return { x: side * 1.95, z: clamp(z + (near ? side * 4.4 : 0), -147 + 6, 7), yaw: side > 0 ? Math.PI : 0 };
}

const soft = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,.9)");
  r.addColorStop(0.35, "rgba(255,255,255,.35)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};

export function makeCab(scene, walls) {
  const c = newCab();
  const body = car("#b3271e", { taxi: true, lights: true });
  const root = body.root;
  root.rotation.order = "YXZ";
  for (const w of body.wheels) w.rotation.order = "YXZ";
  scene.add(root);

  // the detective at the wheel, and the cat in the other seat
  const inside = new THREE.Group();
  const b = new Batch(1e9);
  const ball = new THREE.SphereGeometry(1, 16, 12);
  const coat = "#b07a3c";
  b.add("cloth", new THREE.CapsuleGeometry(0.16, 0.26, 4, 12), mat4(0.3, 0.86, 0.2, 1.2, 1, 0.8), coat);
  b.add("cloth", ball, mat4(0.3, 1.2, 0.23, 0.095, 0.12, 0.105), "#b98058");
  b.add("cloth", CYL, mat4(0.3, 1.275, 0.23, 0.17, 0.014, 0.18), "#3a2a1c");
  b.add("cloth", CYL, mat4(0.3, 1.33, 0.225, 0.095, 0.1, 0.105), "#3a2a1c");
  b.add("cloth", new THREE.TorusGeometry(0.1, 0.035, 8, 16), mat4(0.3, 1.075, 0.22, 1, 1, 1, Math.PI / 2), "#a8322a");
  for (const s of [-1, 1]) b.add("cloth", new THREE.CapsuleGeometry(0.05, 0.3, 3, 8), mat4(0.3 + s * 0.15, 0.98, 0.38, 1, 1, 1, 1.35), coat);
  b.add("cloth", ball, mat4(-0.3, 0.86, 0.18, 0.1, 0.17, 0.12), "#15171a");
  b.add("cloth", ball, mat4(-0.3, 1.06, 0.25, 0.075, 0.07, 0.075), "#15171a");
  for (const s of [-1, 1]) {
    b.add("cloth", new THREE.ConeGeometry(0.028, 0.065, 5), mat4(-0.3 + s * 0.042, 1.135, 0.24), "#15171a");
    b.add("glow", ball, mat4(-0.3 + s * 0.028, 1.07, 0.318, 0.011, 0.013, 0.008), "#d8f26a");
  }
  b.add("glow", BOX, mat4(0.3, 0.95, 0.72, 0.34, 0.05, 0.02), "#ffb45e"); // the dials
  const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color(3, 3, 3), roughness: 0.9 });
  b.build({ cloth, glow: new THREE.MeshBasicMaterial({ vertexColors: true }) }, inside);
  // whoever is in the back
  const guest = new THREE.Group();
  const q = new Batch(1e9);
  q.add("cloth", new THREE.CapsuleGeometry(0.16, 0.26, 4, 12), mat4(-0.28, 0.88, -0.52, 1.2, 1, 0.8), "#5f7078");
  q.add("cloth", ball, mat4(-0.28, 1.21, -0.5, 0.09, 0.115, 0.1), "#c58a60");
  q.add("cloth", ball, mat4(-0.28, 1.245, -0.535, 0.106, 0.112, 0.104), "#1f120b");
  q.build({ cloth }, guest);
  guest.visible = false;
  inside.add(guest);
  inside.visible = false;
  root.add(inside);

  // brake lights, and the red they throw on the road
  const red = new THREE.MeshBasicMaterial({ color: "#ff2a18", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(BOX, red);
    m.scale.set(0.3, 0.15, 0.02);
    m.position.set(s * 0.6, 0.66, -2.055);
    root.add(m);
  }
  const map = soft();
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, color: "#ff2412", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  spill.position.set(0, 0.03, -3);
  spill.renderOrder = 3;
  root.add(spill);
  // the headlights on the ground
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 11).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, color: "#ffe6b0", transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }));
  pool.position.set(0, 0.028, 7);
  pool.renderOrder = 3;
  root.add(pool);

  // water thrown up by the back wheels
  const N = 110;
  const at = new Float32Array(N * 3).fill(-50);
  const drops = Array.from({ length: N }, () => ({ v: [0, 0, 0], left: 0 }));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(at, 3));
  const spray = new THREE.Points(geo, new THREE.PointsMaterial({ map, color: "#b9cdd2", size: 0.42, transparent: true, opacity: 0.2, depthWrite: false }));
  spray.frustumCulled = false;
  scene.add(spray);
  let turn = 0;
  let due = 0;

  const box = footprint(c);
  walls.push(box);
  const others = walls.filter((w) => w !== box);
  const front = new THREE.Vector3();
  const lamp = new THREE.Vector3();
  const ray = new THREE.Vector3();
  let lean = 0;
  let nod = 0;
  let was = 0;
  let brake = 0;
  let glide = null;

  return {
    c, root, guest, spray, box, lamp, ray, front,
    on: false,
    get coming() {
      return Boolean(glide);
    },
    // somebody gets in, or out
    seat(on) {
      this.on = on;
      inside.visible = on;
      if (!on) {
        c.vx = c.vz = c.speed = c.slide = c.steer = 0;
        footprint(c, box);
      } else box.fill(1e6);
    },
    put(p) {
      Object.assign(c, { vx: 0, vz: 0, speed: 0, slide: 0, steer: 0 }, p);
      glide = null;
      if (!this.on) footprint(c, box);
    },
    // called from far away: it comes up the road and stops
    come(p, from = 34) {
      const to = { ...p };
      const x = clamp(to.x - Math.sin(to.yaw) * from, -33, 33);
      Object.assign(c, { x, z: to.z - Math.cos(to.yaw) * from, yaw: to.yaw, vx: 0, vz: 0, slide: 0, steer: 0 });
      glide = { to, t: 0, long: Math.hypot(to.x - x, to.z - c.z) };
      box.fill(1e6);
    },
    // one step at the wheel; cars and trams in the way are given as boxes
    drive: (input, dt, moving) => drive(c, input, dt, [...others, ...moving]),
    update(dt, clock, { calm, dark, wet, braking }) {
      let arrived = false;
      if (glide) {
        const g = glide;
        g.t = Math.min(1, g.t + dt / 2.8);
        const k = 1 - (1 - g.t) ** 2;
        c.x = g.to.x - Math.sin(c.yaw) * g.long * (1 - k);
        c.z = g.to.z - Math.cos(c.yaw) * g.long * (1 - k);
        c.speed = (g.long * 2 * (1 - g.t)) / 2.8;
        if (g.t === 1) {
          glide = null;
          c.speed = 0;
          footprint(c, box);
          arrived = true;
        }
      }
      const push = (c.speed - was) / Math.max(dt, 1e-3);
      was = c.speed;
      nod = damp(nod, calm ? 0 : clamp(-push * 0.0035, -0.035, 0.045), 6, dt);
      lean = damp(lean, calm ? 0 : clamp(c.steer * c.speed * 0.0062, -0.055, 0.055), 5, dt);
      root.position.set(c.x, calm || Math.abs(c.speed) < 0.2 ? 0 : Math.sin(clock * 23) * 0.004 + Math.sin(clock * 7.1) * 0.005, c.z);
      root.rotation.set(nod, c.yaw, lean);
      body.wheels.forEach((w, i) => {
        w.rotation.x += (c.speed * dt) / 0.32;
        if (i < 2) w.rotation.y = -c.steer * 0.5;
      });
      brake = damp(brake, braking || (glide && glide.t > 0.45) ? 1 : 0, 14, dt);
      red.opacity = brake;
      spill.material.opacity = 0.5 * brake * dark;
      pool.material.opacity = 0.22 * dark;
      const s = Math.sin(c.yaw);
      const k = Math.cos(c.yaw);
      front.set(c.x + s * 1.9, 0, c.z + k * 1.9);
      lamp.set(c.x + s * 2, 0.7, c.z + k * 2);
      ray.set(s * 0.992, -0.12, k * 0.992);

      const fast = clamp((Math.abs(c.speed) - 3) / 8, 0, 1) + clamp(c.slide / 4, 0, 0.8);
      due = Math.min(6, due + fast * wet * (calm ? 0 : 70) * dt);
      for (; due >= 1; due--) {
        const d = drops[(turn = (turn + 1) % N)];
        const side = turn % 2 ? 0.74 : -0.74;
        at.set([c.x - s * 1.5 + k * side, 0.1, c.z - k * 1.5 - s * side], turn * 3);
        d.left = 0.42 + Math.random() * 0.25;
        const out = Math.sign(side) * (0.3 + Math.random() * 0.9);
        const back = c.speed * 0.35;
        d.v = [s * back + k * out, 1.1 + Math.random() * 1.5 * fast, k * back - s * out];
      }
      drops.forEach((d, i) => {
        if (d.left <= 0) return;
        d.left -= dt;
        d.v[1] -= 6 * dt;
        for (let a = 0; a < 3; a++) at[i * 3 + a] += d.v[a] * dt;
        if (d.left <= 0 || at[i * 3 + 1] < 0) at[i * 3 + 1] = -50;
      });
      geo.attributes.position.needsUpdate = true;
      return arrived;
    },
  };
}
