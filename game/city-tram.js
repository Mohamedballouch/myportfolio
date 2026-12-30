// The tram down Boulevard Mohammed V, seen from a place by the window. It stops where I studied and worked,
// which on this street is also the order it happened in. The words are in copy.js and content.js.
import * as THREE from "three";
import { Batch, BOX, CYL, mat4, paint } from "./city-kit.js";
import { KERB } from "./city-world.js";
import { passer, sitter } from "./city-people.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const LINE = ["inpt", "3W Media", "BlackStone Eit", "DXC Technology", "Exakis Nelite", "lab", "phone"];
export const HALF = 1.2; // from the middle of the car to its windows
export const NOSE = 6.2; // from where you stand to the windscreen
export const SILL = 1.1;
export const TOP = 2.62;
const FLOOR = 0.35;
const START = 7;
const END = -151.4; // through the gate, with the sea in the windscreen
const BEFORE = 3.2; // stop a little short of the door, so that it is seen at an angle
const WAIT = 4.6; // seconds at a stop
// slow past the shop windows, so that there is time to look
const speedAt = (z) => ((z < -39 && z > -73) || (z < -95 && z > -107) ? 4.1 : 8.8);

export function makeTramRide(scene, spots) {
  const at = (id) => spots.find((s) => s.id === id);
  const stops = LINE.map((id, i) => ({ id, spot: at(id), z: i === LINE.length - 1 ? END : at(id).pos.z + BEFORE }));
  const cases = spots.filter((s) => s.kind === "case");

  /* ---- in the street: rails, and the sign where it stops ---- */
  const steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.75 });
  const street = new Batch(48);
  for (const x of [-0.72, 0.72])
    for (let z = 70; z > -152; z -= 12) {
      street.add("m", BOX, mat4(x, 0.002, z - 6, 0.2, 0.02, 12), "#141a1a");
      street.add("m", BOX, mat4(x, 0.006, z - 6, 0.07, 0.02, 12), "#a9b0ab");
    }
  const post = { x: -5.45, z: -4.6 };
  street.add("m", CYL, mat4(post.x, KERB + 1.45, post.z, 0.045, 2.9, 0.045), "#20302e");
  street.add("m", BOX, mat4(post.x, KERB + 2.62, post.z, 0.62, 0.62, 0.06), "#20302e");
  street.build({ m: steel }, scene, { cast: false });
  const plate = paint(256, 256, (c, w, h) => {
    c.fillStyle = "#a81f1b";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#fff0c4";
    c.textAlign = "center";
    c.font = "800 132px Archivo, Arial, sans-serif";
    c.fillText("T1", w / 2, 146);
    c.font = "700 58px 'League Gothic', Impact, sans-serif";
    c.fillText("TRAMWAY", w / 2, 220);
  }, { repeat: false });
  const face = new THREE.MeshBasicMaterial({ map: plate, color: new THREE.Color(1.15, 1.15, 1.15) });
  for (const s of [1, -1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), face);
    m.position.set(post.x, KERB + 2.62, post.z + s * 0.034);
    m.rotation.y = s > 0 ? 0 : Math.PI;
    scene.add(m);
  }
  const spot = { id: "tram", kind: "tram", pos: new THREE.Vector3(post.x - 0.9, KERB, post.z + 0.7), look: new THREE.Vector3(post.x, 1.5, post.z) };

  /* ---- the car, from the inside; it runs towards -z ---- */
  const car = new THREE.Group();
  car.visible = false;
  scene.add(car);
  const b = new Batch(1e9);
  const RED = "#a3231d";
  const PALE = "#c9c6b8";
  const DARK = "#1c2527";
  const box = (x, y, z, w, h, d, c, key = "m", ...turn) => b.add(key, BOX, mat4(x, y, z, w, h, d, ...turn), c);
  const LONG = NOSE + 5;
  const MID = (5 - NOSE) / 2;
  box(0, FLOOR - 0.03, MID, HALF * 2, 0.06, LONG, "#3b4144");
  for (const x of [-0.42, 0.42]) box(x, FLOOR + 0.004, MID, 0.05, 0.006, LONG, "#d8a23a");
  box(0, 3.06, MID, HALF * 2, 0.06, LONG, "#b9b7aa");
  for (const x of [-0.62, 0.62]) box(x, 3.02, MID, 0.16, 0.03, LONG - 0.6, "#ffffff", "lamp");
  for (const s of [-1, 1]) {
    box(s * (HALF + 0.03), (FLOOR + SILL) / 2, MID, 0.06, SILL - FLOOR, LONG, PALE);
    box(s * (HALF + 0.005), SILL, MID, 0.09, 0.05, LONG, RED);
    box(s * (HALF + 0.03), (TOP + 3.06) / 2, MID, 0.06, 3.06 - TOP, LONG, PALE);
    box(s * (HALF - 0.012), TOP + 0.02, MID, 0.02, 0.05, LONG, RED);
    for (let z = -5; z <= 5; z += 2) box(s * (HALF + 0.02), (SILL + TOP) / 2, z, 0.07, TOP - SILL, 0.09, DARK);
    // rails to hold on to
    b.add("rail", CYL, mat4(s * 0.8, 2.5, MID + 0.4, 0.017, LONG - 1.6, 0.017, Math.PI / 2), "#e9b53a");
    for (const z of [-3.05, 2.6]) b.add("rail", CYL, mat4(s * 0.62, (FLOOR + 3.03) / 2, z, 0.019, 3.03 - FLOOR, 0.019), "#e9b53a");
  }
  // the driver's end, and the other one
  for (const [z, s] of [[-NOSE, 1], [5, -1]]) {
    box(0, (FLOOR + SILL) / 2 + 0.04, z, HALF * 2, SILL - FLOOR + 0.08, 0.08, DARK);
    box(0, (TOP + 3.06) / 2, z, HALF * 2, 3.06 - TOP, 0.08, PALE);
    for (const x of [-1, 1]) box(x * (HALF - 0.03), (SILL + TOP) / 2, z, 0.12, TOP - SILL, 0.12, DARK);
    box(0, SILL + 0.03, z + s * 0.26, HALF * 1.7, 0.06, 0.46, "#2c3537", "m", s * 0.12);
  }
  for (const [x, c] of [[-0.5, "#46d18a"], [-0.42, "#ffb52e"], [0.42, "#ff5a40"]]) box(x, SILL + 0.075, -NOSE + 0.3, 0.035, 0.02, 0.035, c, "lamp");
  // the glass wall behind the driver is only a frame
  for (const x of [-1.13, -0.44, 0.44, 1.13]) box(x, (FLOOR + TOP) / 2, -4.9, 0.04, TOP - FLOOR, 0.05, DARK);
  box(0, TOP, -4.9, HALF * 2, 0.06, 0.06, DARK);
  for (const s of [-1, 1]) box(s * 0.79, 0.78, -4.9, 0.7, 0.8, 0.03, PALE);
  // seats, two and two, facing forward
  const seats = [];
  for (const s of [-1, 1])
    for (const z of [-4.15, -2.05, 1.5, 3.2]) {
      box(s * 0.86, FLOOR + 0.42, z, 0.56, 0.1, 0.46, RED);
      box(s * 0.86, FLOOR + 0.75, z + 0.24, 0.56, 0.58, 0.07, RED, "m", -0.14);
      box(s * 0.86, FLOOR + 1.03, z + 0.285, 0.58, 0.035, 0.09, "#e9b53a", "m", -0.14);
      box(s * 0.86, FLOOR + 0.19, z, 0.1, 0.38, 0.3, DARK);
      seats.push([s, z]);
    }
  box(0, FLOOR + 0.24, -5.5, 0.5, 0.46, 0.46, DARK);
  box(0, FLOOR + 0.75, -5.24, 0.5, 0.6, 0.07, DARK);
  b.build(
    {
      m: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05 }),
      rail: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.35 }),
      lamp: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.5, 1.42, 1.22) }),
    },
    car,
    { cast: false },
  );
  // loops on the rail that swing when it brakes
  const loops3 = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1 });
  const loops = [-1, 1].flatMap((s) =>
    [-3.7, -2.5, -1.35, 1.2, 2.1].map((z) => {
      const g = new THREE.Group();
      g.position.set(s * 0.8, 2.49, z);
      const k = new Batch(1e9);
      k.add("m", BOX, mat4(0, -0.1, 0, 0.022, 0.2, 0.012), "#20282a");
      k.add("m", new THREE.TorusGeometry(0.062, 0.011, 8, 20), mat4(0, -0.255, 0, 1, 1, 1, 0, 0, 0), "#e6dfc9");
      k.build({ m: loops3 }, g, { cast: false });
      car.add(g);
      return g;
    }),
  );
  // going home
  const riders = [sitter(5), sitter(2)];
  for (const [i, [x, z]] of [[0.86, -4.12], [0, -5.5]].entries()) {
    riders[i].root.position.set(x, FLOOR - 0.02, z);
    riders[i].root.rotation.y = Math.PI;
    car.add(riders[i].root);
  }
  const standing = passer(6, { hail: true });
  standing.root.position.set(0.4, FLOOR, -3.3);
  standing.root.rotation.y = Math.PI - 0.5;
  car.add(standing.root);
  for (let i = 0; i < 90; i++) standing.wave(0.92, 0); // one hand on the loop

  // the sign over the driver's door: rows of small amber lamps
  const board = document.createElement("canvas");
  board.width = 768;
  board.height = 96;
  const ink = board.getContext("2d");
  const boardMap = new THREE.CanvasTexture(board);
  boardMap.colorSpace = THREE.SRGBColorSpace;
  boardMap.anisotropy = 4;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.25), new THREE.MeshBasicMaterial({ map: boardMap, color: new THREE.Color(1.7, 1.7, 1.7) }));
  sign.position.set(0, 2.85, -4.86);
  car.add(sign);
  let shown = "";
  function write(text) {
    if (text === shown) return;
    shown = text;
    ink.fillStyle = "#0a0806";
    ink.fillRect(0, 0, 768, 96);
    ink.fillStyle = "#ffae35";
    ink.textAlign = "center";
    ink.textBaseline = "middle";
    let size = 66;
    do ink.font = `600 ${size}px Archivo, Arial, sans-serif`;
    while (ink.measureText(text).width > 720 && (size -= 3) > 20);
    ink.fillText(text, 384, 51);
    ink.fillStyle = "#0a0806";
    for (let x = 0; x < 768; x += 5) ink.fillRect(x, 0, 1.4, 96);
    for (let y = 0; y < 96; y += 5) ink.fillRect(0, y, 768, 1.4);
    boardMap.needsUpdate = true;
  }

  const ride = {
    car, spot, stops, write,
    phase: "off", // off, come (seen from the street), ride, stop, end
    i: 0, z: START, v: 0, pull: 0, held: 0, way: 0, swing: 0, spin: 0,
    pass: null, // the window it is going by
    seat: new THREE.Vector3(-1.0, FLOOR + 1.05, -3.87), // the cat has the best place, on the back of a seat
    get on() {
      return ride.phase !== "off";
    },
    get inside() {
      return ride.on && ride.phase !== "come";
    },
    board() {
      Object.assign(ride, { phase: "ride", i: 0, z: START, v: 0, pull: 0, held: 0, pass: null });
    },
    // straight to a stop, rolling the last few metres
    jump(i, calm) {
      const z = stops[i].z + (calm ? 0 : 6);
      Object.assign(ride, { phase: "ride", i, z, v: calm ? 0 : 3, held: 0, pass: null });
    },
    go() {
      if (ride.phase !== "stop") return false;
      Object.assign(ride, { phase: "ride", i: ride.i + 1, held: 0 });
      return true;
    },
    leave() {
      ride.phase = "off";
      ride.pass = null;
      car.visible = false;
    },
    // says what happened: "stop", "go", "pass" or "end"
    update(dt, clock, { calm }) {
      car.visible = ride.inside;
      if (!ride.inside) return null;
      let news = null;
      const was = ride.v;
      if (ride.phase === "ride") {
        const to = stops[ride.i];
        const left = ride.z - to.z;
        if (calm || left < 0.02) {
          // with reduced motion the street changes at once, and nothing rolls by
          ride.z = to.z;
          ride.v = 0;
          ride.phase = ride.i === stops.length - 1 ? "end" : "stop";
          ride.held = 0;
          ride.pass = null;
          news = ride.phase;
        } else {
          const want = Math.min(speedAt(ride.z - 3), Math.sqrt(2 * 1.9 * left) + 0.05);
          ride.v += clamp(want - ride.v, -5 * dt, 2.3 * dt);
          const d = Math.min(left, ride.v * dt);
          ride.z -= d;
          ride.way += d;
          const ahead = (c) => ride.z - c.look.z;
          const now = cases.filter((c) => ahead(c) > 0 && ahead(c) < 6).sort((a, c) => Math.abs(ahead(a) - 3) - Math.abs(ahead(c) - 3))[0] ?? null;
          if (now !== ride.pass) {
            ride.pass = now;
            news = "pass";
          }
        }
      } else if (ride.phase === "stop") {
        ride.held += dt;
        if (!calm && ride.held > WAIT) {
          ride.go();
          news = "go";
        }
      }
      // everything that hangs leans against the change of speed
      ride.pull += ((dt > 0 ? (ride.v - was) / dt : 0) - ride.pull) * Math.min(1, dt * 4);
      ride.spin += (-(ride.swing - ride.pull * 0.09) * 40 - ride.spin * 3.2) * dt;
      ride.swing += ride.spin * dt;
      const shake = calm ? 0 : ride.v / 8;
      loops.forEach((g, i) => g.rotation.set(ride.swing + Math.sin(clock * 5.2 + i * 1.7) * 0.03 * shake, 0, Math.sin(clock * 3.1 + i) * 0.05 * shake));
      car.position.set(Math.sin(clock * 2.3) * 0.006 * shake, Math.sin(clock * 7.1) * 0.004 * shake, ride.z);
      if (!calm) for (const r of riders) r.update(clock);
      return news;
    },
  };
  return ride;
}
