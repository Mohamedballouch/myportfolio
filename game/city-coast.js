// Casablanca itself: the great mosque over the water, the red tram, gulls, a storm far out at sea,
// and what gives a wet street its air: steam from the drains and strings of bulbs overhead.
import * as THREE from "three";
import { Batch, BOX, CYL, mat4, paint, rand } from "./city-kit.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---- the minaret, seen across the water ---- */
const STONE = "#e8d9b8";
const GREEN = "#1c7f70";
// woven arches, the way they are carved on Moroccan minarets
function lattice(g, x, y, w, h, cell, colour, line) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.strokeStyle = colour;
  g.lineWidth = line;
  for (let j = -1; j * cell * 0.86 < h + cell; j++)
    for (let i = -1; i * cell < w + cell; i++) {
      const cx = x + (i + (j % 2 ? 0.5 : 0)) * cell;
      const cy = y + j * cell * 0.86;
      g.beginPath();
      g.moveTo(cx - cell / 2, cy + cell * 0.86);
      g.quadraticCurveTo(cx - cell * 0.5, cy + cell * 0.2, cx, cy);
      g.quadraticCurveTo(cx + cell * 0.5, cy + cell * 0.2, cx + cell / 2, cy + cell * 0.86);
      g.stroke();
    }
  g.restore();
}
function arch(g, x, y, w, h) {
  g.beginPath();
  g.moveTo(x, y + h);
  g.lineTo(x, y + w * 0.5);
  g.arc(x + w / 2, y + w * 0.5, w / 2, Math.PI, 0);
  g.lineTo(x + w, y + h);
  g.closePath();
}
const shaft = () =>
  paint(256, 1536, (g, w, h) => {
    g.fillStyle = STONE;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(80,60,30,.10)";
    for (let y = 0; y < h; y += 24) g.fillRect(0, y, w, 2);
    // the green crown
    g.fillStyle = GREEN;
    g.fillRect(0, 40, w, 210);
    lattice(g, 0, 40, w, 210, 32, "#d9efe0", 4);
    g.fillStyle = STONE;
    g.fillRect(0, 26, w, 18);
    g.fillRect(0, 246, w, 14);
    for (let i = 0; i < 8; i++) {
      g.fillRect(i * 32 + 4, 0, 24, 30);
      g.fillStyle = "rgba(30,40,30,.9)";
      g.fillRect(i * 32 + 28, 0, 8, 24);
      g.fillStyle = STONE;
    }
    // three tall panels, one above the other
    [[300, 330], [670, 330], [1040, 400]].forEach(([y, l], k) => {
      g.fillStyle = "#cdb98f";
      arch(g, 34, y, w - 68, l);
      g.fill();
      g.save();
      arch(g, 46, y + 14, w - 92, l - 22);
      g.clip();
      g.fillStyle = k === 1 ? "#e2d2ab" : "#2a8676";
      g.fillRect(0, y, w, l);
      lattice(g, 40, y, w - 80, l, 27, k === 1 ? GREEN : "#f0e4c4", 4);
      g.fillStyle = "#1a2a26";
      arch(g, w / 2 - 15, y + l * 0.62, 30, l * 0.3);
      g.fill();
      g.restore();
    });
    g.fillStyle = "#b9a679";
    g.fillRect(0, 1470, w, 66);
  }, { repeat: false });
const hall = () =>
  paint(1024, 256, (g, w, h) => {
    g.fillStyle = GREEN;
    g.fillRect(0, 0, w, 74);
    g.fillStyle = "rgba(230,245,225,.22)";
    for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 3, 74);
    g.fillStyle = STONE;
    g.fillRect(0, 74, w, h);
    lattice(g, 0, 78, w, 22, 16, "#2a8676", 3);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = "#a98f5c";
      arch(g, i * 64 + 8, 108, 48, 122);
      g.fill();
      g.fillStyle = i % 5 === 2 ? "#5d4a28" : "#ffd892";
      arch(g, i * 64 + 15, 118, 34, 112);
      g.fill();
    }
    g.fillStyle = "#8f7f59";
    g.fillRect(0, 230, w, 26);
  }, { repeat: false });

function makeMosque(root, hour, flash) {
  // far things would vanish in the fog, so this one carries its own haze
  const look = (map, tall) =>
    new THREE.ShaderMaterial({
      uniforms: { map: { value: map }, hour, flash, tall: { value: tall } },
      vertexShader: "varying vec2 vUv; varying vec3 n; varying float y; void main(){ vUv = uv; n = normal; vec4 p = modelMatrix * vec4(position,1.); y = p.y; gl_Position = projectionMatrix * viewMatrix * p; }",
      fragmentShader: `uniform sampler2D map; uniform float hour, flash, tall; varying vec2 vUv; varying vec3 n; varying float y;
        void main(){
          vec3 t = texture2D(map, vUv).rgb; float up = clamp(y / tall, 0., 1.);
          float side = .55 + .45 * max(0., n.z) + .25 * max(0., n.x);
          vec3 flood = mix(vec3(1.25,.98,.56), vec3(.34,.50,.44), smoothstep(0., .8, up)) * side + vec3(.30,.42,.30) * smoothstep(.82, .9, up);
          vec3 c = t * mix(flood * .62, vec3(1.0,.58,.40) * (side * .55 + .15), hour);
          vec3 haze = mix(vec3(.075,.135,.125), vec3(.74,.36,.23), hour);
          c = mix(c, haze, mix(.30, .34, hour) + (1. - smoothstep(0., .16, up)) * .3);
          c *= 1. - flash * .55;
          gl_FragColor = vec4(c, 1.);
        }`,
    });
  const at = new THREE.Vector3(-17, -2, -330);
  const g = new THREE.Group();
  g.position.copy(at);
  const tower = look(shaft(), 74);
  const low = look(hall(), 74);
  const add = (geo, m, x, y, z) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    g.add(o);
    return o;
  };
  add(new THREE.BoxGeometry(10.5, 58, 10.5), tower, 0, 29, 0);
  add(new THREE.BoxGeometry(4.4, 10, 4.4), tower, 0, 63, 0);
  add(new THREE.ConeGeometry(3.1, 3.6, 4).rotateY(Math.PI / 4), low, 0, 69.8, 0);
  // three golden balls, large to small
  const gold = new THREE.MeshBasicMaterial({ color: "#e9b64a", fog: false });
  add(new THREE.CylinderGeometry(0.16, 0.16, 7, 6), gold, 0, 73.5, 0);
  [[1.1, 72.4], [0.78, 74.4], [0.5, 75.9]].forEach(([r, y]) => add(new THREE.SphereGeometry(r, 14, 10), gold, 0, y, 0));
  add(new THREE.BoxGeometry(46, 15, 20), low, -30, 7.5, -8);
  add(new THREE.BoxGeometry(30, 6, 14), low, -30, 17.6, -8);
  const quay = look(paint(64, 64, (c) => {
    c.fillStyle = "#8f8468";
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = "#6f664f";
    for (let y = 0; y < 64; y += 16) c.fillRect(0, y, 64, 4);
  }, { repeat: false }), 74);
  add(new THREE.BoxGeometry(84, 5, 34), quay, -26, -0.6, -4);
  root.add(g);

  // the green light that leaves the top of the minaret at night
  const from = at.clone().add(new THREE.Vector3(0, 71, 0));
  const to = new THREE.Vector3(150, 118, -60);
  const len = from.distanceTo(to);
  const power = { value: 0 };
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.2, len, 8, 1, true).translate(0, len / 2, 0).rotateX(Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { power },
      vertexShader: "varying float k; varying vec3 vN; varying vec3 vV; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); k = uv.y; vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
      fragmentShader: "uniform float power; varying float k; varying vec3 vN; varying vec3 vV; void main(){ float a = pow(abs(dot(normalize(vN), normalize(vV))), 1.6) * pow(1. - k, 1.5) * power; gl_FragColor = vec4(vec3(.42,1.,.62) * a, a); }",
    }),
  );
  beam.position.copy(from);
  beam.lookAt(to);
  beam.renderOrder = 4;
  root.add(beam);
  return { gold, power };
}

/* ---- the tram along the coast ---- */
export const TRACK = -163.6;
const LONG = 26;
const WIDE = 2.4;
const HIGH = 3.25;
function makeTram(root) {
  const g = new THREE.Group();
  const sheet = (windows) =>
    paint(2048, 256, (c, w, h) => {
      const m = w / LONG;
      const px = (y) => h - (y / HIGH) * h;
      c.fillStyle = windows ? "#000" : "#a81f1b";
      c.fillRect(0, 0, w, h);
      if (!windows) {
        c.fillStyle = "#e9dfc8";
        c.fillRect(0, px(3.02), w, px(2.72) - px(3.02));
        c.fillRect(0, px(0.72), w, 5);
        c.fillStyle = "#6e1210";
        c.fillRect(0, px(0.42), w, h);
      }
      const r = rand(8);
      for (let s = 0; s < 4; s++) {
        const x0 = s * (w / 4);
        for (let k = 0; k < 5; k++) {
          const door = k === 2;
          const x = x0 + (0.42 + k * 1.2) * m;
          const l = (door ? 1.05 : 1.1) * m;
          const top = px(2.66);
          const low = px(door ? 0.5 : 1.12);
          const f = c.createLinearGradient(0, top, 0, low);
          f.addColorStop(0, windows ? "#fff0c4" : "#2a2016");
          f.addColorStop(1, windows ? "#c98a4a" : "#1a1410");
          c.fillStyle = f;
          c.fillRect(x, top, l, low - top);
          c.fillStyle = windows ? "#000" : "#171c1c";
          if (door) c.fillRect(x + l / 2 - 2, top, 4, low - top);
          // people going home
          if (r() < 0.72) {
            c.fillStyle = windows ? "#241409" : "#120c08";
            const p = x + l * (0.25 + r() * 0.5);
            const y = px(1.86 + r() * 0.14);
            c.beginPath();
            c.arc(p, y, 0.12 * m, 0, 7);
            c.fill();
            c.beginPath();
            c.ellipse(p, y + 0.52 * m, 0.24 * m, 0.4 * m, 0, 0, 7);
            c.fill();
          }
        }
        if (s) {
          c.fillStyle = windows ? "#000" : "#15100e";
          c.fillRect(x0 - 0.2 * m, 0, 0.4 * m, h);
        }
      }
    }, { repeat: false, srgb: true });
  const side = sheet(false);
  const lit = sheet(true);
  for (const t of [side, lit]) {
    // the extruded side uses metres, so scale them to the sheet
    t.repeat.set(1 / LONG, 1 / HIGH);
    t.offset.set(0.5, 0);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  }
  const H = LONG / 2;
  const s = new THREE.Shape();
  s.moveTo(-H + 0.3, 0.24).lineTo(H - 0.3, 0.24).quadraticCurveTo(H, 0.3, H, 0.8).quadraticCurveTo(H - 0.05, 1.5, H - 0.55, 2.5).quadraticCurveTo(H - 0.9, HIGH, H - 1.7, HIGH);
  s.lineTo(-H + 1.7, HIGH).quadraticCurveTo(-H + 0.9, HIGH, -H + 0.55, 2.5).quadraticCurveTo(-H + 0.05, 1.5, -H, 0.8).quadraticCurveTo(-H, 0.3, -H + 0.3, 0.24);
  const body = new THREE.ExtrudeGeometry(s, { depth: WIDE - 0.16, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.08, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -WIDE / 2 + 0.08);
  const skin = new THREE.MeshStandardMaterial({ map: side, emissiveMap: lit, emissive: "#ffffff", emissiveIntensity: 1.5, roughness: 0.3, metalness: 0.15 });
  const red = new THREE.MeshPhysicalMaterial({ color: "#a81f1b", roughness: 0.32, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12 });
  const shell = new THREE.Mesh(body, [skin, red]);
  shell.castShadow = shell.receiveShadow = true;
  g.add(shell);
  const glass = new THREE.MeshStandardMaterial({ color: "#0d1a1c", roughness: 0.06, metalness: 0.4 });
  const ends = [-1, 1].map((d) => {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 1.9), glass);
    pane.position.set(d * (H - 0.2), 1.84, 0);
    pane.rotation.z = d * 0.36;
    g.add(pane);
    const lamp = new THREE.MeshBasicMaterial({ color: "#fff" });
    for (const z of [-0.8, 0.8]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), lamp);
      m.position.set(d * (H + 0.04), 0.86, z);
      m.scale.x = 0.4;
      g.add(m);
    }
    return lamp;
  });
  const roof = new Batch(1e9);
  for (const [x, l] of [[-7.6, 3.4], [-1, 2.6], [6.8, 3.8]]) roof.add("m", BOX, mat4(x, HIGH + 0.2, 0, l, 0.34, 1.5), "#8d9189");
  for (const e of [-1, 1]) roof.add("m", BOX, mat4(1.6 + e * 0.5, HIGH + 0.75, 0, 1.4, 0.05, 0.05, 0, 0, e * 0.7), "#23292a");
  roof.add("m", BOX, mat4(1.6, HIGH + 1.22, 0, 0.12, 0.05, 1.5), "#23292a");
  roof.build({ m: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.5 }) }, g);
  // its light on the wet road
  const spill = new THREE.Mesh(
    new THREE.PlaneGeometry(LONG + 5, 9).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: paint(128, 64, (c, w, h) => {
        const f = c.createLinearGradient(0, 0, 0, h);
        [["0", 0], ["#8a5a2a", 0.32], ["#c08848", 0.5], ["#8a5a2a", 0.68], ["0", 1]].forEach(([k, a]) => f.addColorStop(a, k === "0" ? "#000" : k));
        c.fillStyle = f;
        c.fillRect(0, 0, w, h);
        const e = c.createLinearGradient(0, 0, w, 0);
        [[0, "#000"], [0.16, "transparent"], [0.84, "transparent"], [1, "#000"]].forEach(([a, k]) => e.addColorStop(a, k));
        c.fillStyle = e;
        c.fillRect(0, 0, w, h);
      }, { repeat: false }),
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    }),
  );
  spill.position.y = 0.03;
  spill.renderOrder = 2;
  g.add(spill);
  g.position.set(-120, 0, TRACK);
  g.visible = false;
  root.add(g);

  // rails, poles and the wire
  const b = new Batch(1e9);
  for (const z of [-0.72, 0.72]) {
    b.add("m", BOX, mat4(0, 0.004, TRACK + z, 200, 0.03, 0.2), "#161b1b");
    b.add("m", BOX, mat4(0, 0.014, TRACK + z, 200, 0.03, 0.07), "#b9bfba");
  }
  b.add("m", BOX, mat4(0, HIGH + 1.26, TRACK, 200, 0.022, 0.022), "#0d1413");
  for (let x = -65; x <= 65; x += 26) {
    b.add("m", CYL, mat4(x + 0.4, 2.5, -166.5, 0.07, 5, 0.07), "#1b2624");
    b.add("m", BOX, mat4(x + 0.4, 4.78, -165, 0.05, 0.05, 3.1), "#1b2624");
  }
  b.build({ m: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.7 }) }, root);

  const t = { x: -120, dir: 1, v: 0, hold: 5, bell: false };
  const white = new THREE.Color(3.4, 3.1, 2.4);
  const tail = new THREE.Color(2.6, 0.2, 0.12);
  const face = () => ends.forEach((m, i) => m.color.copy((i ? 1 : -1) === t.dir ? white : tail));
  face();
  return {
    t,
    skin,
    spill: spill.material,
    // is this point inside the tram?
    inside: (x, z, r = 0.4) => g.visible && Math.abs(z - TRACK) < WIDE / 2 + r && Math.abs(x - t.x) < H + r,
    leave() {
      t.x = -t.dir * 120;
      t.v = 0;
      t.hold = Math.max(t.hold, 6);
      g.visible = false;
    },
    step(dt, you, eye, bell) {
      if (t.hold > 0) {
        t.hold -= dt;
        return;
      }
      const gap = (you.x - (t.x + t.dir * H)) * t.dir;
      const near = Math.abs(you.z - TRACK) < 3.6;
      const wait = near && gap > -0.6 && gap < 11;
      t.v += (((wait ? 0 : 9.5) - t.v) * (1 - Math.exp(-dt * (wait ? 3.4 : 0.9))));
      if (wait && !t.bell) bell();
      t.bell = wait;
      if (wait && gap < 1.2) t.v = 0;
      t.x += t.v * t.dir * dt;
      g.position.x = t.x;
      g.visible = Math.abs(t.x) < 118;
      // never slide through the lens
      shell.visible = !(Math.abs(eye.z - TRACK) < WIDE / 2 + 0.5 && Math.abs(eye.x - t.x) < H + 0.5);
      if (t.x * t.dir > 119) {
        t.dir *= -1;
        t.x = -t.dir * 119;
        t.hold = 9;
        face();
      }
    },
  };
}

/* ---- gulls: on the wall until you come close, then up and over the water ---- */
function makeGulls(root, n) {
  const white = new THREE.MeshStandardMaterial({ color: "#f3efe4", roughness: 0.8, emissive: "#6b4a3a", emissiveIntensity: 0.35 });
  const wingGeo = new THREE.BufferGeometry();
  // shoulder, elbow, tip
  wingGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.12, 0, 0, -0.1, 0.34, 0.06, 0.16, 0.34, 0.06, -0.06, 0.78, 0.0, -0.12, 0.7, 0.0, -0.2], 3));
  wingGeo.setAttribute("color", new THREE.Float32BufferAttribute([1, 1, 1, 0.8, 0.82, 0.84, 0.95, 0.95, 0.95, 0.7, 0.73, 0.76, 0.06, 0.06, 0.07, 0.06, 0.06, 0.07], 3));
  wingGeo.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]);
  wingGeo.computeVertexNormals();
  const wingMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8, emissive: "#6b4a3a", emissiveIntensity: 0.3 });
  const bodies = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8).scale(0.085, 0.085, 0.24), white, n);
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.062, 10, 8), white, n);
  const beaks = new THREE.InstancedMesh(new THREE.ConeGeometry(0.018, 0.09, 6).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#d98a1f" }), n);
  const wings = new THREE.InstancedMesh(wingGeo, wingMat, n * 2);
  const all = [bodies, heads, beaks, wings];
  for (const m of all) {
    m.frustumCulled = false;
    root.add(m);
  }
  const r = rand(77);
  const WALL = 1.28;
  const birds = Array.from({ length: n }, (_, i) => {
    const home = new THREE.Vector3([-12.4, -9.1, -8.3, -2.6, 0.4, 7.2, 8.1, 13.5, 14.2, 19][i % 10] + r() * 0.3, WALL, -177.4);
    const sits = i % 3 !== 2;
    return { home, sits, down: sits, up: 0, a: r() * 6.28, rad: 9 + r() * 15, h: 7 + r() * 9, w: (r() < 0.5 ? 1 : -1) * (0.28 + r() * 0.2), p: home.clone(), yaw: r() * 6.28, bank: 0, s: r() * 9 };
  });
  const base = new THREE.Matrix4();
  const part = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, "YXZ");
  const one = new THREE.Vector3(1, 1, 1);
  const to = new THREE.Vector3();
  return {
    birds,
    step(dt, t, you, hour, cry) {
      const show = hour > 0.12;
      for (const m of all) m.visible = show;
      if (!show) return;
      let started = false;
      birds.forEach((b, i) => {
        const far = Math.hypot(b.home.x - you.x, b.home.z - you.z);
        if (b.down && far < 5.2) {
          b.down = false;
          b.up = 0;
          b.a = Math.atan2(b.p.z + 205, b.p.x);
          started = true;
        }
        let flap;
        if (b.down) {
          b.p.lerp(b.home, 1 - Math.exp(-dt * 2));
          const settled = b.p.distanceTo(b.home) < 0.12;
          flap = settled ? null : Math.sin(t * 13 + b.s) * 0.7 + 0.3;
          b.yaw += (Math.sin(t * 0.3 + b.s) * 1.2 - b.yaw) * Math.min(1, dt * 1.5);
          b.bank *= 0.9;
        } else {
          b.up += dt;
          b.a += b.w * dt;
          to.set(Math.cos(b.a) * b.rad, b.h + Math.sin(t * 0.4 + b.s) * 1.4, -205 + Math.sin(b.a) * b.rad * 0.8);
          const was = b.p.clone();
          b.p.lerp(to, 1 - Math.exp(-dt * Math.min(1.4, 0.25 + b.up * 0.3)));
          const dx = b.p.x - was.x;
          const dz = b.p.z - was.z;
          if (Math.hypot(dx, dz) > 1e-4) {
            let d = Math.atan2(dx, dz) - b.yaw;
            d = Math.atan2(Math.sin(d), Math.cos(d));
            b.yaw += d * Math.min(1, dt * 5);
          }
          b.bank += (Math.sign(b.w) * -0.4 - b.bank) * Math.min(1, dt);
          // beat hard to climb, then glide
          const beat = clamp(1.6 - b.up * 0.4, 0, 1) + clamp(Math.sin(t * 0.5 + b.s) * 1.6 - 0.4, 0, 0.8);
          flap = Math.sin(t * (9 + (i % 3)) + b.s) * 0.62 * clamp(beat, 0, 1) + 0.16;
          if (b.sits && b.up > 16 && far > 13) b.down = true;
        }
        e.set(flap === null ? -0.12 : 0, b.yaw, b.bank);
        base.compose(b.p, q.setFromEuler(e), one);
        bodies.setMatrixAt(i, base);
        heads.setMatrixAt(i, part.makeTranslation(0, flap === null ? 0.11 : 0.03, flap === null ? 0.17 : 0.24).premultiply(base));
        beaks.setMatrixAt(i, part.makeTranslation(0, flap === null ? 0.1 : 0.02, flap === null ? 0.26 : 0.33).premultiply(base));
        for (const s of [0, 1]) {
          part.makeRotationZ(flap === null ? -1.25 : flap);
          // folded along the back when it sits
          if (flap === null) part.multiply(new THREE.Matrix4().makeRotationY(1.15)).scale(new THREE.Vector3(0.42, 1, 0.8));
          if (s) part.premultiply(new THREE.Matrix4().makeScale(-1, 1, 1));
          part.premultiply(base);
          wings.setMatrixAt(i * 2 + s, part);
        }
      });
      if (started) cry();
      for (const m of all) m.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ---- lightning far out at sea: one soft flash, never a flicker ---- */
function makeStorm(root, flash, strikeAt) {
  const bolts = [3, 11, 24, 40].map((seed) => {
    const r = rand(seed);
    const p = [];
    const idx = [];
    const ribbon = (pts, w) => {
      pts.forEach(([x, y], i) => {
        const o = p.length / 3;
        const k = w * (1 - (i / pts.length) * 0.55);
        p.push(x - k, y, 0, x + k, y, 0);
        if (i) idx.push(o - 2, o - 1, o, o - 1, o + 1, o);
      });
    };
    const run = (x, y, end, sway, w, depth) => {
      const pts = [[x, y]];
      while (y > end) {
        y -= 3 + r() * 6;
        x += (r() - 0.5) * sway;
        pts.push([x, y]);
        if (depth && r() < 0.24) run(x, y, y - 16 - r() * 26, sway * 1.4, w * 0.4, depth - 1);
      }
      ribbon(pts, w);
    };
    run(0, 128, -4, 9, 0.55, 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: "#dff2ff", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    m.renderOrder = 3;
    m.visible = false;
    m.frustumCulled = false;
    root.add(m);
    return m;
  });
  const s = { next: 5, age: 9, bolt: null, count: 0 };
  return {
    s,
    // returns true at the moment it strikes
    step(dt, clock, eye, on) {
      s.age += dt;
      let struck = false;
      if (on && clock > s.next) {
        const wide = eye.z < -140;
        const turn = wide ? -0.5 + ((s.count * 0.37) % 1) : 0.015 + ((s.count * 0.03) % 0.05);
        s.bolt = bolts[s.count % bolts.length];
        s.bolt.position.set(eye.x + Math.sin(turn) * 420, 0, eye.z - Math.cos(turn) * 420);
        s.bolt.rotation.y = -turn;
        strikeAt.set(Math.sin(turn), 0.2, -Math.cos(turn)).normalize();
        s.age = 0;
        s.count++;
        s.next = clock + 15 + ((s.count * 7.3) % 11);
        struck = true;
      }
      // a quick rise and a long fall
      const f = s.age < 0.07 ? s.age / 0.07 : Math.exp(-(s.age - 0.07) / 0.42);
      flash.value = f < 0.004 ? 0 : f;
      if (s.bolt) {
        const b = clamp(1 - s.age / 0.34, 0, 1);
        s.bolt.material.opacity = b * b;
        s.bolt.visible = b > 0;
        s.bolt.material.color.setRGB(2.6, 3, 3.3);
      }
      return struck;
    },
  };
}

/* ---- steam from the drains ---- */
const DRAINS = [[-1.3, -11.5, 1], [2.5, -30.4, 0], [-2.2, -59, 1], [1.6, -85.5, 1], [-2.7, -110.5, 1], [2.1, -129, 0]];
function makeSteam(root) {
  const per = 9;
  const p = [];
  const k = [];
  DRAINS.forEach(([x, z, warm], i) => {
    for (let j = 0; j < per; j++) {
      p.push(x, 0.05, z);
      k.push(j / per + i * 0.13, (i * 31 + j * 17) % 13, warm);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("k", new THREE.Float32BufferAttribute(k, 3));
  const u = { time: { value: 0 }, scale: { value: 500 }, dim: { value: 1 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `attribute vec3 k; uniform float time, scale; varying float a; varying vec2 s; varying float warm;
      void main(){
        float l = fract(time * .13 + k.x); vec3 p = position;
        p.x += sin(k.y * 5. + l * 3.) * .22 * l + l * l * .9; p.z += cos(k.y * 3. + l * 2.) * .3 * l; p.y += .25 + l * 3.1;
        vec4 e = viewMatrix * vec4(p, 1.); float d = -e.z;
        a = pow(sin(3.1416 * pow(l, .6)), 1.3) * .40 * smoothstep(1.4, 4., d) * exp(-d * d * .0005); s = vec2(k.y * 3.7, l * .5); warm = k.z;
        gl_Position = projectionMatrix * e; gl_PointSize = min(700., scale * (.6 + l * 2.7) / max(.6, d));
      }`,
    fragmentShader: `uniform float dim; varying float a; varying vec2 s; varying float warm;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 p = gl_PointCoord * 2. - 1.; float r = dot(p, p); if (r > 1.) discard;
        float c = n(gl_PointCoord * 3. + s) * .6 + n(gl_PointCoord * 7. + s * 2.) * .4;
        float d = pow(1. - r, 1.6) * smoothstep(.05, .9, c) * a * dim;
        gl_FragColor = vec4(mix(vec3(.30,.44,.42), vec3(.78,.62,.40), warm * .8), d);
      }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 6;
  root.add(m);
  const b = new Batch(1e9);
  for (const [x, z] of DRAINS) {
    b.add("m", CYL, mat4(x, 0.004, z, 0.44, 0.02, 0.44), "#2c3432");
    b.add("m", CYL, mat4(x, 0.008, z, 0.37, 0.02, 0.37), "#0d1212");
    for (let i = -2; i <= 2; i++) b.add("m", BOX, mat4(x + i * 0.13, 0.016, z, 0.045, 0.02, 0.62 - Math.abs(i) * 0.12), "#38423f");
  }
  b.build({ m: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.7 }) }, root);
  return { mesh: m, u };
}

/* ---- bulbs strung from house to house ---- */
function makeBulbs(root) {
  const spans = [[-7, -13, 6.4], [-24, -19.5, 6.9], [-49, -54, 6.5], [-66, -61, 6.8], [-83, -89, 6.4], [-107, -102, 6.8], [-120, -126, 6.5], [-141, -146, 6.7]];
  const N = 15;
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.075, 1), new THREE.MeshBasicMaterial(), spans.length * N);
  const wire = [];
  const c = new THREE.Color();
  const at = (a, b, y, f) => new THREE.Vector3(-8.85 + f * 17.7, y - Math.sin(f * Math.PI) * 1.25 + (f - 0.5) * 0.3, a + (b - a) * f);
  spans.forEach(([a, b, y], s) => {
    for (let i = 0; i < 40; i++) wire.push(at(a, b, y, i / 40), at(a, b, y, (i + 1) / 40));
    for (let i = 0; i < N; i++) {
      const p = at(a, b, y, (i + 0.5) / N);
      mesh.setMatrixAt(s * N + i, mat4(p.x, p.y - 0.12, p.z, 1, 1.25, 1));
      mesh.setColorAt(s * N + i, c.set(i % 5 === 2 ? "#ff7a4a" : i % 5 === 4 ? "#6fd9c4" : "#ffd890"));
    }
  });
  mesh.frustumCulled = false;
  const line = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wire), new THREE.LineBasicMaterial({ color: "#0a1312" }));
  root.add(mesh, line);
  return mesh.material;
}

export function makeCoast(scene, sky, { gulls = 10 } = {}) {
  const root = new THREE.Group();
  scene.add(root);
  const { hour, flash, strike } = sky.u;
  const mosque = makeMosque(root, hour, flash);
  const tram = makeTram(root);
  const birds = makeGulls(root, gulls);
  const storm = makeStorm(root, flash, strike.value);
  const steam = makeSteam(root);
  const bulbs = makeBulbs(root);
  const goldN = new THREE.Color("#9a8a4e");
  const goldD = new THREE.Color("#ffcf7a");
  return {
    tram,
    birds,
    storm,
    steam,
    // s: { you, eye, storm: may it strike now, sfx }
    step(dt, clock, s) {
      const h = hour.value;
      mosque.power.value = (1 - h) * 0.85;
      mosque.gold.color.lerpColors(goldN, goldD, h);
      steam.u.time.value = clock;
      steam.u.dim.value = 1 - h * 0.7;
      bulbs.color.setScalar(3 - h * 1.9);
      tram.skin.emissiveIntensity = 1.5 - h * 1.05;
      tram.spill.color.setScalar(0.85 * (1 - h * 0.85));
      tram.step(dt, s.you, s.eye, s.bell);
      birds.step(dt, clock, s.you, h, s.cry);
      return storm.step(dt, clock, s.eye, s.storm && h < 0.45);
    },
  };
}
