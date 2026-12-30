// Street football on the sea front: a goal by the balustrade, a ball, and a keeper who dives where game/keeper.js says.
import * as THREE from "three";
import { Batch, BOX, CYL, mat4, paint } from "./city-kit.js";
import { KERB } from "./city-world.js";
import { cloth, part } from "./city-people.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (x) => 1 - (1 - clamp(x, 0, 1)) ** 2.2;

export const GOAL = { x: -16.5, z: -175.5, wide: 4.6, high: 2.15 };
const SPOT = { x: GOAL.x, z: -168.6 };
const START = { x: GOAL.x - 0.95, z: -166.75 };
const R = 0.115;
const FLY = 0.62; // seconds from the foot to the net
const RUN = 0.62;
// the six parts of the goal: the middle of each, and how far it reaches
export const zoneAt = (a) => ({ x: GOAL.x + ((a % 3) - 1) * 1.53, y: KERB + (a < 3 ? 1.6 : 0.52), w: 0.74, h: a < 3 ? 0.5 : 0.5 });

const SPH = new THREE.SphereGeometry(1, 20, 14);
const cap = (r, l, n = 12) => new THREE.CapsuleGeometry(r, l, 5, n);

/* ---- the keeper: every joint turns about its own end ---- */
function figure() {
  const mat = cloth();
  const SHIRT = "#1f7a4d";
  const SKIN = "#a86c46";
  const RED = "#b3271e";
  const root = new THREE.Group();
  const body = new THREE.Group(); // turns about the feet
  const trunk = new THREE.Group(); // from the hips up
  root.add(body);
  body.add(trunk);
  trunk.position.y = 0.9;
  trunk.add(part(mat, [
    [new THREE.LatheGeometry([[0, -0.1], [0.155, -0.08], [0.16, 0.05], [0.185, 0.3], [0.2, 0.44], [0.12, 0.54], [0.06, 0.58], [0, 0.58]].map(([x, y]) => new THREE.Vector2(x, y)), 22), SHIRT, 0, 0, 0, 1.08, 1, 0.74],
    [cap(0.062, 0.05), RED, 0, 0.555, 0.004, 1.15, 0.5, 1],
    [cap(0.05, 0.08), SKIN, 0, 0.6, 0],
    [BOX, "#efe6cf", 0, 0.29, 0.137, 0.035, 0.15, 0.012, -0.12],
    [new THREE.CylinderGeometry(0.185, 0.21, 0.2, 18), "#18262b", 0, -0.09, 0, 1, 1, 0.8],
  ]));
  const head = new THREE.Group();
  head.position.y = 0.74;
  head.add(part(mat, [
    [SPH, SKIN, 0, 0, 0.005, 0.088, 0.115, 0.1],
    [new THREE.ConeGeometry(0.017, 0.05, 8), SKIN, 0, -0.012, 0.1, 1, 1, 1, -0.32],
    [new THREE.SphereGeometry(1, 20, 12, 0, 6.283, 0, 1.6), RED, 0, 0.022, -0.004, 0.102, 0.11, 0.11],
    [new THREE.CylinderGeometry(0.075, 0.08, 0.012, 18, 1, false, -1.25, 2.5), RED, 0, 0.035, 0.075, 1, 1, 1.35, 0.12],
    ...[-1, 1].map((s) => [SPH, "#17100d", s * 0.034, 0.004, 0.091, 0.011, 0.012, 0.008]),
  ]));
  trunk.add(head);
  const arms = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.205, 0.45, 0);
    g.add(part(mat, [
      [cap(0.052, 0.24), SHIRT, 0, -0.15, 0],
      [cap(0.043, 0.2), SHIRT, 0, -0.38, 0],
      [SPH, "#f3d36a", 0, -0.57, 0.01, 0.062, 0.095, 0.042],
      [SPH, "#f3d36a", s * -0.045, -0.54, 0.02, 0.025, 0.05, 0.025],
      [cap(0.05, 0.03), RED, 0, -0.475, 0],
    ]));
    const palm = new THREE.Object3D();
    palm.position.set(0, -0.6, 0.06);
    g.add(palm);
    trunk.add(g);
    return Object.assign(g, { palm });
  });
  const legs = [-1, 1].map((s) => {
    const thigh = new THREE.Group();
    thigh.position.set(s * 0.095, 0.86, 0);
    thigh.add(part(mat, [[cap(0.082, 0.24), "#18262b", 0, -0.13, 0, 1.08, 1, 1.05], [cap(0.06, 0.2), SKIN, 0, -0.3, 0]]));
    const shin = new THREE.Group();
    shin.position.y = -0.42;
    shin.add(part(mat, [[cap(0.053, 0.26), "#efe6cf", 0, -0.18, 0], [cap(0.058, 0.02), RED, 0, -0.045, 0, 1, 0.6, 1], [cap(0.045, 0.13), "#c9371f", 0, -0.395, 0.055, 1, 1, 0.85, Math.PI / 2]]));
    thigh.add(shin);
    body.add(thigh);
    return [thigh, shin];
  });
  const a = new THREE.Vector3();
  const one = {
    root,
    // between the two gloves at the end of a dive
    gloves(way, high, out) {
      one.pose(0, way, high, 1, 0, true);
      root.updateMatrixWorld(true);
      arms[1].palm.getWorldPosition(a);
      return arms[0].palm.getWorldPosition(out).add(a).multiplyScalar(0.5);
    },
    // way: -1, 0, 1 to the shooter's left and right; high; d: how far into the dive; down: how far back to the ground
    pose(t, way, high, d, down, still) {
      const live = 1 - d;
      const bounce = still ? 0 : Math.abs(Math.sin(t * 4.2)) * 0.035 * live;
      const shift = still ? 0 : Math.sin(t * 2.1) * 0.07 * live;
      const tilt = way ? (high ? 0.82 + down * 0.7 : 1.46) * d : 0;
      const low = !way && !high ? d : 0;
      const squat = 0.42 * live + low * 1.25; // knees
      root.position.set(GOAL.x + shift + way * (high ? 0.35 : 0.05) * d, KERB + bounce + (way ? (high ? 0.3 * (1 - down) + 0.16 : 0.16) * d : high ? 0.34 * Math.sin(Math.min(1, d) * Math.PI * 0.6) * (1 - down) : 0), GOAL.z + 0.42);
      body.rotation.z = -way * tilt;
      const drop = 0.86 - (0.42 * Math.cos(squat) + 0.44 * Math.cos(squat * 0.9));
      body.position.y = -drop;
      trunk.rotation.x = 0.3 * live + low * 0.75;
      head.rotation.x = -0.22 * live - low * 0.5;
      legs.forEach(([thigh, shin], i) => {
        const s = i ? 1 : -1;
        const kickOut = way && s === -way ? 0.35 * d : 0; // the far leg trails open
        thigh.rotation.set(-squat, 0, s * (0.2 * live + 0.1 * low) + s * kickOut);
        shin.rotation.x = squat * 1.9 + (way && s === way ? 0.5 * d : 0);
      });
      arms.forEach((g, i) => {
        const s = i ? 1 : -1;
        // ready: low and wide; diving: both reach along the body, past the head
        const up = high || way ? d : 0;
        g.rotation.set(-0.75 * live - low * 1.15, 0, s * (0.62 * live + up * 2.98 + low * 0.12));
      });
    },
  };
  return one;
}

function football() {
  const map = paint(512, 256, (g, w, h) => {
    g.fillStyle = "#f4f0e4";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#9a9484";
    g.lineWidth = 2;
    // the twelve dark patches of an old leather ball, drawn round the globe
    const up = Math.atan(0.5);
    const patches = [[0, Math.PI / 2], [0, -Math.PI / 2], ...Array.from({ length: 10 }, (_, i) => [(i * Math.PI) / 5, i % 2 ? -up : up])];
    const image = g.getImageData(0, 0, w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const lat = Math.PI / 2 - (y / h) * Math.PI;
        const lon = (x / w) * Math.PI * 2;
        let best = -1;
        let next = -1;
        for (const [a, b] of patches) {
          const c = Math.sin(lat) * Math.sin(b) + Math.cos(lat) * Math.cos(b) * Math.cos(lon - a);
          if (c > best) [next, best] = [best, c];
          else if (c > next) next = c;
        }
        const k = (y * w + x) * 4;
        const v = best > 0.93 ? [24, 24, 26] : best - next < 0.018 ? [168, 160, 142] : null;
        if (v) image.data.set(v, k);
      }
    g.putImageData(image, 0, 0);
  }, { repeat: false });
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 20), new THREE.MeshStandardMaterial({ map, roughness: 0.5, envMapIntensity: 0.8 }));
  m.castShadow = true;
  return m;
}

export function makeGoal(scene, colliders) {
  const root = new THREE.Group();
  scene.add(root);
  /* ---- frame, spot and net ---- */
  const b = new Batch(1e9);
  const { x: X, z: Z, wide, high } = GOAL;
  for (const s of [-1, 1]) {
    b.add("m", CYL, mat4(X + (s * wide) / 2, KERB + high / 2, Z, 0.045, high, 0.045), "#f1ead8");
    for (const y of [0.5, 1.1, 1.7]) b.add("m", CYL, mat4(X + (s * wide) / 2, KERB + y, Z, 0.0465, 0.2, 0.0465), "#b3271e");
    b.add("m", CYL, mat4(X + (s * wide) / 2, KERB + 0.03, Z - 0.5, 0.03, 1, 0.03, Math.PI / 2), "#c9c2b0");
  }
  b.add("m", CYL, mat4(X, KERB + high, Z, 0.045, wide + 0.09, 0.045, 0, 0, Math.PI / 2), "#f1ead8");
  b.add("m", CYL, mat4(X, KERB + 0.03, Z - 1, 0.03, wide, 0.03, 0, 0, Math.PI / 2), "#c9c2b0");
  b.add("m", new THREE.CircleGeometry(0.16, 24), mat4(SPOT.x, KERB + 0.012, SPOT.z, 1, 1, 1, -Math.PI / 2), "#f1ead8");
  b.build({ m: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }) }, root);
  const cord = paint(64, 64, (g) => {
    g.clearRect(0, 0, 64, 64);
    g.strokeStyle = "#fffaf0";
    g.lineWidth = 5;
    g.strokeRect(0, 0, 64, 64);
  });
  cord.repeat.set(wide / 0.16, high / 0.16);
  const NX = 30;
  const NY = 14;
  const net = new THREE.Mesh(new THREE.PlaneGeometry(wide, high, NX, NY), new THREE.MeshStandardMaterial({ map: cord, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false, roughness: 0.9 }));
  net.position.set(X, KERB + high / 2, Z);
  root.add(net);
  const P = net.geometry.attributes.position;
  const rest = P.array.slice();
  let hit = null;
  function hang(t = 0) {
    for (let i = 0; i < P.count; i++) {
      const x = rest[i * 3];
      const y = rest[i * 3 + 1];
      const v = clamp((y + high / 2) / high, 0, 1);
      let z = -(1 - v ** 1.6 * 0.72) + Math.sin((x / wide + 0.5) * Math.PI) * 0.06 * (1 - v);
      if (Math.abs(x) > wide / 2 - 0.02) z *= 0.98;
      if (hit) {
        const d2 = (x - hit.x) ** 2 + (y - hit.y) ** 2;
        z -= Math.exp(-d2 * 3.2) * 0.42 * Math.exp(-t * 2.4) * Math.cos(t * 13) + Math.exp(-d2 * 0.7) * 0.1 * Math.exp(-t * 3);
      }
      P.setZ(i, z);
    }
    P.needsUpdate = true;
  }
  hang();
  net.geometry.computeVertexNormals();
  // the two short sides
  for (const s of [-1, 1]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, high, 0, 0, 0, -1, 0, high, -0.28], 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 0, 1, 1 / wide, 0, 0.28 / wide, 1], 2));
    g.setIndex([0, 1, 2, 1, 3, 2]);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, net.material);
    m.position.set(X + (s * wide) / 2, KERB, Z);
    root.add(m);
  }
  colliders.push([X - wide / 2 - 0.1, X + wide / 2 + 0.1, -177, Z + 0.2]);

  const keeper = figure();
  const ball = football();
  root.add(keeper.root, ball);
  const v = new THREE.Vector3();
  const from = new THREE.Vector3(SPOT.x, KERB + R, SPOT.z);
  const to = new THREE.Vector3();
  const roll = new THREE.Vector3();
  const axis = new THREE.Vector3();

  const play = {
    root, ball, keeper: keeper.root,
    spot: { id: "goal", kind: "goal", pos: new THREE.Vector3(X, KERB, -170.6), look: new THREE.Vector3(X, 1.4, Z) },
    phase: "aim", // aim, run, fly, after
    t: 0, shot: 0, dive: 0, kick: 0, still: 0, over: false,
    you: { x: START.x, z: START.z, speed: 0 },
    get saved() {
      return play.shot === play.dive;
    },
    ready() {
      Object.assign(play, { phase: "aim", t: 0, kick: 0, over: false });
      Object.assign(play.you, { x: START.x, z: START.z, speed: 0 });
      ball.position.copy(from);
      ball.rotation.set(0.4, 0.6, 0);
      hit = null;
      hang();
    },
    shoot(shot, dive, random = Math.random) {
      if (play.phase !== "aim") return false;
      const z = zoneAt(shot);
      to.set(z.x + (random() - 0.5) * 0.55, z.y + (random() - 0.5) * 0.36, Z);
      if (shot === dive) {
        // the ball meets the gloves
        keeper.gloves((dive % 3) - 1, dive < 3, to);
        to.x = clamp(to.x, X - wide / 2 + 0.16, X + wide / 2 - 0.16);
        to.y = clamp(to.y, KERB + R, KERB + high - 0.16);
      }
      Object.assign(play, { phase: "run", t: 0, shot, dive });
      return true;
    },
    // says what happened: "kick", "save", "goal", "over"
    update(dt, clock, calm) {
      let news = null;
      // the last stretch of the flight, slower, to see it happen
      const slow = !calm && play.phase === "fly" && play.t > FLY * 0.5 ? 0.42 : 1;
      play.t += dt * slow;
      const { t, phase } = play;
      const way = (play.dive % 3) - 1;
      const up = play.dive < 3;
      if (phase === "run") {
        const k = clamp(t / RUN, 0, 1);
        play.you.x = START.x + (SPOT.x - 0.24 - START.x) * k;
        play.you.z = START.z + (SPOT.z + 0.3 - START.z) * k;
        play.you.speed = k < 0.85 ? 3.1 : 1.6;
        play.kick = k > 0.62 ? -Math.sin(((k - 0.62) / 0.38) * Math.PI * 0.75) : 0;
        if (t >= RUN) {
          Object.assign(play, { phase: "fly", t: 0 });
          play.kick = 1;
          news = "kick";
        }
      } else if (phase === "fly") {
        const k = clamp(t / FLY, 0, 1);
        ball.position.lerpVectors(from, to, k);
        ball.position.y += Math.sin(k * Math.PI) * 0.32;
        ball.position.x += Math.sin(k * Math.PI) * 0.16 * -Math.sign(to.x - X);
        play.you.speed = 0.8 * (1 - k);
        play.kick = Math.max(0, 1 - t * 2.2);
        if (k >= 1) {
          Object.assign(play, { phase: "after", t: 0 });
          if (play.saved) roll.set(((way || (Math.random() < 0.5 ? -1 : 1)) * (1.6 + Math.random())), up ? 2.4 : 1.5, 3.1);
          else {
            roll.set(0, 0.3, -0.5);
            hit = { x: to.x - X, y: to.y - KERB - high / 2 };
          }
          news = play.saved ? "save" : "goal";
        }
      } else if (phase === "after") {
        play.kick = 0;
        play.you.speed = 0;
        roll.y -= 9.8 * dt;
        v.copy(roll).multiplyScalar(dt);
        ball.position.add(v);
        if (ball.position.y < KERB + R) {
          ball.position.y = KERB + R;
          roll.y = Math.abs(roll.y) > 0.9 ? -roll.y * 0.52 : 0;
          roll.multiplyScalar(0.9);
        }
        const back = Z - 0.78; // the net holds it
        if (!play.saved && ball.position.z < back) {
          ball.position.z = back;
          roll.z = Math.abs(roll.z) * 0.4;
        }
        if (hit) hang(t);
        if (t > 1.7 && !play.over) {
          play.over = true;
          news = "over";
        }
      }
      if (phase !== "aim") {
        const turn = (phase === "fly" ? 14 : roll.length() * 5) * dt * slow;
        ball.rotateOnWorldAxis(axis.set(phase === "fly" ? -1 : roll.z, 0.15, -roll.x).normalize(), turn);
      }
      // the keeper goes as the ball is struck, and not a moment before
      const dive = play.phase === "fly" ? ease((play.t - 0.06) / 0.44) : play.phase === "after" ? 1 : 0;
      const down = play.phase === "after" ? ease(play.t / 0.45) : 0;
      keeper.pose(clock, way, up, dive, down, calm);
      return news;
    },
  };
  play.ready();
  keeper.pose(0, 0, true, 0, 0, true);
  return play;
}
