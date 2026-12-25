// The Ballouch Files: a small third-person detective game. Walk the boulevard, open eight cases,
// answer the phone at sunrise. The words and facts all come from content.js.
import "./city.css";
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { projects } from "../content.js";
import { escapeHTML as esc } from "../views.js";
import { copy } from "../translations.js";
import { caseHTML, contactHTML, jobHTML, projectTitle, researchHTML, schoolHTML } from "./cards.js";
import { boardHTML, follow, isShared, tie } from "./board.js";
import { words } from "./copy.js";
import { ORDER, ZONES } from "./places.js";
import { picture } from "./pictures.js";
import { sfx } from "./sound.js";
import { buildWorld, KERB } from "./city-world.js";
import { makePaths } from "./city-paths.js";
import { detective, cat, passer, car } from "./city-people.js";
import { makeSky, makeSea, makeRain, makeSplashes, makeMirror, makeMist, makeFilm } from "./city-sky.js";
import { makeCoast } from "./city-coast.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => {
  const f = clamp((v - a) / (b - a), 0, 1);
  return f * f * (3 - 2 * f);
};
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

const HTML = `
<div class="view"></div>
<div class="bars" aria-hidden="true"></div>
<div class="front">
  <h1 id="hero-title"></h1>
  <p class="intro"></p>
  <div class="menu"><button type="button" data-do="start"></button><button type="button" data-do="list"></button></div>
  <p class="keys"></p>
</div>
<div class="goal"><button type="button" data-do="lead"><span class="what"></span><small></small></button><p class="count" role="status"></p></div>
<canvas class="radar" width="176" height="176" aria-hidden="true"></canvas>
<button type="button" class="open-list" data-do="list"></button>
<div class="place" aria-live="polite"><strong></strong><span></span></div>
<div class="pin" aria-hidden="true"><i></i><b></b></div>
<button type="button" class="act" data-do="open"><kbd>E</kbd><span></span></button>
<div class="stick" aria-hidden="true"><i></i></div>
<button type="button" class="run"></button>
<aside class="file" hidden><div class="in"></div></aside>
<div class="cases" hidden role="dialog"><div class="in"></div></div>
<div class="black" aria-hidden="true"></div>
<p class="hint"></p>`;

// Builds the city out of sight while the opening text stays up, then takes its place.
export async function mount(root, lang) {
  const shell = document.createElement("div");
  shell.className = "shell";
  shell.innerHTML = HTML;
  root.append(shell);
  try {
    const game = await build(root, shell, lang);
    root.querySelector(".opening").remove();
    return game;
  } catch (error) {
    shell.remove();
    throw error;
  }
}

async function build(root, shell, lang) {
  const $ = (s) => shell.querySelector(s);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let w = words[lang];
  await Promise.race([
    Promise.all([document.fonts.load("700 100px 'League Gothic'", "INPT"), document.fonts.load("600 100px 'Reem Kufi'", "مقهى سينما بقالة أتاي")]),
    new Promise((r) => setTimeout(r, 3000)),
  ]);
  const touch = matchMedia("(pointer: coarse)").matches;
  const view = $(".view");
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", stencil: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  view.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2("#14302f", 0.0125);
  const cam = new THREE.PerspectiveCamera(52, 1, 0.12, 900);

  // three grades of picture; the game drops a grade by itself when a device struggles
  const GRADES = [
    { ratio: 0.8, mirror: 0.32, shadow: 1024, samples: 0, bloom: true },
    { ratio: 1.25, mirror: 0.45, shadow: 1024, samples: 2, bloom: true },
    { ratio: 2, mirror: 0.6, shadow: 2048, samples: 4, bloom: true },
  ];
  let grade = touch ? 1 : 2;

  /* ---- light ---- */
  const hemi = new THREE.HemisphereLight("#7cb8b2", "#2a2f28", 1);
  scene.add(hemi);
  const key = new THREE.DirectionalLight("#a8d8cf", 0.75);
  key.castShadow = true;
  key.shadow.mapSize.set(GRADES[grade].shadow, GRADES[grade].shadow);
  Object.assign(key.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.05;
  scene.add(key, key.target);
  const beams = [0, 1, 2].map((i) => {
    const l = new THREE.SpotLight("#ffd592", 0, 17, 1.08, 0.75, 1.7);
    l.castShadow = i === 0;
    if (i === 0) {
      l.shadow.mapSize.set(1024, 1024);
      l.shadow.bias = -0.0012;
      l.shadow.normalBias = 0.03;
      l.shadow.camera.near = 0.4;
    }
    scene.add(l, l.target);
    return l;
  });
  const fills = [0, 1].map(() => {
    const l = new THREE.PointLight("#ffbf74", 0, 9, 1.8);
    scene.add(l);
    return l;
  });

  const back = new THREE.PointLight("#cfe6da", 3.2, 7, 1.6);
  scene.add(back);
  const texts = () => ({ ...w.signs, ...Object.fromEntries(ORDER.map((id) => [id, projectTitle(id, lang)])) });
  const world = buildWorld(scene, texts());
  const sky = makeSky();
  const sea = makeSea(sky);
  const rain = makeRain(touch ? 3200 : 7000);
  const drops = makeSplashes(touch ? 260 : 620);
  drops.u.lamps.value = rain.u.lamps.value;
  scene.add(sky.mesh, sea.mesh, rain.mesh, drops.mesh);
  const mirror = makeMirror(GRADES[grade].mirror, sky.u.hour);
  const wetParts = [];
  for (const [w, d, x, z, y] of [[10.1, 236, 0, -34, 0.006], [150, 11.8, 0, -160, 0.009], [3.9, 228, 7.2, -38, KERB + 0.006], [3.9, 228, -7.2, -38, KERB + 0.006], [150, 11.4, 0, -171.8, KERB + 0.006]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mirror.mat);
    m.position.set(x, y, z);
    m.renderOrder = 1;
    scene.add(m);
    wetParts.push(m);
  }
  // soft reflections for paint, brass and glass
  {
    const s = new THREE.Scene();
    s.background = new THREE.Color("#122a2b");
    for (const [x, y, z, w, h, c, p] of [[-6, 3, -4, 3, 3, "#ffc676", 5], [6, 4, 3, 2, 5, "#ffb060", 4], [0, 7, 0, 8, 1, "#9fd6cf", 1.6], [5, 2, -6, 2, 2, "#ff5a40", 3], [-5, 5, 6, 3, 2, "#ffe0a0", 4]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(p) }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    }
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(s, 0.03).texture;
    scene.environmentIntensity = 0.34;
    pm.dispose();
  }

  const mist = makeMist(scene);
  const coast = makeCoast(scene, sky, { gulls: touch ? 7 : 10 });

  /* ---- cast ---- */
  const hero = detective();
  scene.add(hero.root);
  const you = { x: 1.15, z: -2.6, yaw: Math.PI, speed: 0, turn: 0, y: 0 };
  const puss = cat();
  scene.add(puss.root);
  const kitty = { x: 2.05, z: -2.1, yaw: Math.PI + 0.5, speed: 0 };
  const crowd = Array.from({ length: touch ? 6 : 10 }, (_, i) => {
    const p = passer(i + 1);
    scene.add(p.root);
    const side = i % 2 ? 1 : -1;
    return { ...p, x: side * 7.55, lane: side * 7.55, z: -8 - i * 14, v: (i % 3 ? 1 : -1) * (1 + (i % 4) * 0.12) };
  });
  const parked = [["#20453f", 4.02, -6, 0], ["#d9cda8", -4.02, -20, 0], ["#7a2a22", 4.02, -39, 0], ["#38424a", -4.02, -55, 0], ["#c7b07a", 4.02, -57.5, 0], ["#1f3b4a", 4.02, -88, 0], ["#8f8b7c", -4.02, -93, 0], ["#4a2320", -4.02, -118, 0], ["#2d4a3c", 4.02, -135, 0]];
  const still = [];
  for (const [c, x, z] of parked) {
    const k = car(c);
    k.root.position.set(x, 0, z);
    k.root.rotation.y = x > 0 ? Math.PI : 0;
    scene.add(k.root);
    still.push(k.root);
    world.colliders.push([x - 0.95, x + 0.95, z - 2.15, z + 2.15]);
  }
  const CORNER = -158.6;
  const traffic = [["#b3271e", true, 0.1, 1], ["#b3271e", true, 0.62, -1], ["#d8d2bd", false, 0.42, 1]].map(([c, taxi, at, dir]) => {
    const k = car(c, { taxi, lights: true });
    scene.add(k.root);
    return { ...k, s: at * 300, dir, v: 8, now: 8 };
  });
  // the road: down the boulevard, round the corner, along the sea
  const LEN = 74 - CORNER;
  const place = (t) => {
    let s = ((t.s % 330) + 330) % 330;
    if (t.dir < 0) s = 330 - s;
    const lane = t.dir > 0 ? 1.75 : -1.75;
    const r = 4;
    const a = LEN - r;
    if (s < a) return [lane, 74 - s, t.dir > 0 ? Math.PI : 0];
    const arc = (r * Math.PI) / 2;
    const turn = t.dir > 0 ? r - lane : r - lane;
    if (s < a + arc) {
      const f = (s - a) / arc;
      const ang = f * Math.PI * 0.5;
      const R = turn;
      return [4 - Math.cos(ang) * R, CORNER + r - Math.sin(ang) * R, (t.dir > 0 ? Math.PI - ang : -ang)];
    }
    const far = s - a - arc;
    return [4 + far, CORNER + r - turn, t.dir > 0 ? Math.PI / 2 : -Math.PI / 2];
  };

  /* ---- lens and film ---- */
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: GRADES[grade].samples });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.72, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const film = makeFilm(sky.u.hour);
  composer.addPass(film);

  let W = 2;
  let H = 2;
  function layout() {
    W = Math.max(2, root.clientWidth);
    H = Math.max(2, root.clientHeight);
    const q = GRADES[grade];
    const ratio = Math.min(q.ratio, window.devicePixelRatio || 1, 2200 / Math.max(W, H));
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H);
    composer.setPixelRatio(ratio);
    composer.setSize(W, H);
    mirror.scale = q.mirror;
    drops.u.scale.value = H * ratio * 1.05;
    coast.steam.u.scale.value = H * ratio * 1.05;
    mirror.size(W * ratio, H * ratio);
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
    root.dataset.tall = String(H > W * 1.1);
    root.dataset.low = String(H < 480);
  }

  /* ---- state ---- */
  let mode = "title"; // title, play, file
  let clock = 0;
  let hour = 0;
  let near = null;
  let current = null;
  let route = [];
  let after = null;
  let zone = -1;
  let zoneTimer = 0;
  const seen = new Set();
  const look = { yaw: 0, pitch: 0.16, idle: 9 };
  const keys = new Set();
  const stick = { x: 0, y: 0, on: false };
  let runKey = false;
  const eye = new THREE.Vector3(-1.9, 0.62, 3.4);
  const aim = new THREE.Vector3(0.3, 1.5, -8);
  let fov = 52;
  const spots = world.spots;
  const nameOf = (s) => (s.kind === "case" ? projectTitle(s.id, lang) : (w.names[s.id] ?? s.id));
  const nextCase = () => ORDER.map((id) => spots.find((s) => s.id === id)).find((s) => !seen.has(s.id)) ?? spots.find((s) => s.id === "phone");
  let goal = nextCase();

  const { blocked, pathTo } = makePaths(world.colliders);
  // how far the camera can pull back before it meets a wall
  const seesThrough = (x0, z0, x1, z1) => {
    let f = 1;
    for (let i = 1; i <= 14; i++) {
      const k = i / 14;
      const x = x0 + (x1 - x0) * k;
      const z = z0 + (z1 - z0) * k;
      if (Math.abs(x) > 8.55 && z > -152.4) {
        f = (i - 1) / 14;
        break;
      }
    }
    return f;
  };

  /* ---- moving ---- */
  let footfall = 0;
  let held = 0;
  let seenX = 0;
  let seenZ = 0;
  function move(dt) {
    let ix = 0;
    let iz = 0;
    if (mode === "play") {
      if (keys.has("w") || keys.has("ArrowUp") || keys.has("z")) iz += 1;
      if (keys.has("s") || keys.has("ArrowDown")) iz -= 1;
      if (keys.has("a") || keys.has("ArrowLeft") || keys.has("q")) ix -= 1;
      if (keys.has("d") || keys.has("ArrowRight")) ix += 1;
      ix += stick.x;
      iz += stick.y;
    }
    let len = Math.hypot(ix, iz);
    const wasX = seenX;
    const wasZ = seenZ;
    seenX = you.x;
    seenZ = you.z;
    let want = 0;
    let dir = you.yaw;
    if (len > 0.12) {
      route = [];
      after = null;
      len = Math.min(1, len);
      dir = look.yaw + Math.PI + Math.atan2(-ix, iz);
      want = (keys.has("Shift") || runKey ? 5.6 : 2.1) * len;
    } else if (route.length && mode !== "title") {
      const [tx, tz] = route[0];
      const dx = tx - you.x;
      const dz = tz - you.z;
      const d = Math.hypot(dx, dz);
      const left = route.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - route[i - 1][0], p[1] - route[i - 1][1]) : d), 0);
      held = you.speed < 0.25 || Math.hypot(you.x - wasX, you.z - wasZ) < 0.004 ? held + dt : 0;
      if (held > 1.4) {
        // something is in the way: step past it
        you.x = tx;
        you.z = tz;
        held = 0;
      }
      if (d < (route.length > 1 ? 0.45 : 0.16)) {
        route.shift();
        if (!route.length) {
          const f = after;
          after = null;
          f?.();
        }
      } else {
        dir = Math.atan2(dx, dz);
        want = left > 6 ? 6.4 : left > 1.4 ? 2.8 : 1.4;
      }
    }
    if (want > 0) {
      let dy = dir - you.yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      you.yaw += dy * (1 - Math.exp(-dt * 9));
      you.turn = damp(you.turn, clamp(dy, -1, 1), 6, dt);
    } else you.turn = damp(you.turn, 0, 6, dt);
    you.speed = damp(you.speed, want, want > you.speed ? 5 : 9, dt);
    if (you.speed < 0.03 && !want) you.speed = 0;
    const vx = Math.sin(you.yaw) * you.speed * dt;
    const vz = Math.cos(you.yaw) * you.speed * dt;
    const nx = clamp(you.x + vx, -33, 33);
    const nz = clamp(you.z + vz, -176.5, 11.4);
    const stuck = blocked(you.x, you.z);
    if (coast.tram.inside(nx, nz)) held = 0; // let the tram go by
    else {
      if (stuck || !blocked(nx, you.z)) you.x = nx;
      if (stuck || !blocked(you.x, nz)) you.z = nz;
    }
    const onRoad = (Math.abs(you.x) < 5.1 && you.z > -153) || (you.z < -154.4 && you.z > -166);
    you.y = damp(you.y, onRoad ? 0 : KERB, 14, dt);
    hero.root.position.set(you.x, you.y, you.z);
    hero.root.rotation.y = you.yaw;
    hero.update(dt, clock, you.speed, you.turn, { pockets: mode === "title", look: mode === "file" ? -0.08 : 0 });
    if (hero.st.foot) {
      sfx.step();
      const q = (footfall = (footfall + 1) % 6) % 2 ? 0.1 : -0.1;
      mirror.u.feet.value[footfall].set(you.x + Math.cos(you.yaw) * q, you.z - Math.sin(you.yaw) * q, clock);
    }

    // the cat keeps two steps behind
    const bx = you.x - Math.sin(you.yaw) * 1.15 + Math.cos(you.yaw) * 0.65;
    const bz = you.z - Math.cos(you.yaw) * 1.15 - Math.sin(you.yaw) * 0.65;
    const cx = bx - kitty.x;
    const cz = bz - kitty.z;
    const cd = Math.hypot(cx, cz);
    const go = cd > (kitty.speed > 0.1 ? 0.3 : 1.1) ? Math.min(7.5, 0.6 + cd * 1.7) : 0;
    kitty.speed = damp(kitty.speed, go, 7, dt);
    if (kitty.speed < 0.04) kitty.speed = 0;
    if (cd > 14) {
      kitty.x = bx;
      kitty.z = bz;
    }
    if (go) {
      let dy = Math.atan2(cx, cz) - kitty.yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      kitty.yaw += dy * (1 - Math.exp(-dt * 8));
      kitty.x += (cx / cd) * kitty.speed * dt;
      kitty.z += (cz / cd) * kitty.speed * dt;
    }
    const road = (Math.abs(kitty.x) < 5.1 && kitty.z > -153) || (kitty.z < -154.4 && kitty.z > -166);
    puss.root.position.set(kitty.x, damp(puss.root.position.y, road ? 0 : KERB, 14, dt), kitty.z);
    puss.root.rotation.y = kitty.yaw;
    puss.update(dt, clock, kitty.speed);
  }

  function others(dt) {
    // nothing may stand in front of a case while it is open
    const clear = (p) => mode !== "file" || Math.abs(p.z - current.look.z) > 7.5 || Math.sign(p.x) !== Math.sign(current.look.x);
    for (const k of still) k.visible = Math.abs(k.position.z - eye.z) < 75 && clear(k.position);
    for (const p of crowd) {
      p.z += p.v * dt;
      if (p.z < -150 || p.z > 60) p.v *= -1;
      const dodge = Math.abs(p.z - you.z) < 1.8 && Math.abs(p.x - you.x) < 1.1 ? (p.x > you.x ? 0.7 : -0.7) : 0;
      p.x = damp(p.x, clamp(p.lane + dodge, Math.sign(p.lane) > 0 ? 6.8 : -8.1, Math.sign(p.lane) > 0 ? 8.1 : -6.8), 3, dt);
      p.root.position.set(p.x, KERB, p.z);
      p.root.rotation.y = p.v > 0 ? 0 : Math.PI;
      p.root.visible = Math.abs(p.z - eye.z) < 70 && hour < 0.7 && clear(p) && Math.hypot(p.x - eye.x, p.z - eye.z) > 3.4;
      if (p.root.visible) p.update(dt, Math.abs(p.v));
    }
    for (const t of traffic) {
      const [x, z] = place(t);
      const [ax, az] = place({ ...t, s: t.s + 7 });
      const wait = Math.hypot(ax - you.x, az - you.z) < 4.2 || Math.hypot((x + ax) / 2 - you.x, (z + az) / 2 - you.z) < 3.2;
      t.now = damp(t.now, wait ? 0 : t.v, wait ? 6 : 1.4, dt);
      t.s += t.now * dt;
      const [px, pz, yaw] = place(t);
      t.root.position.set(px, Math.sin(clock * 11 + t.s) * 0.004, pz);
      t.root.rotation.y = yaw;
      t.wheels.forEach((w) => (w.rotation.x += (t.now * dt) / 0.31));
      t.root.visible = Math.hypot(px - eye.x, pz - eye.z) < 110 && (mode !== "file" || Math.abs(pz - current.look.z) > 7.5);
    }
  }

  /* ---- camera ---- */
  const wantEye = new THREE.Vector3();
  const wantAim = new THREE.Vector3();
  function shoot(dt, snap = false) {
    let k = 6;
    let f = 52;
    const slim = cam.aspect < 0.9;
    if (mode === "title") {
      const s = Math.sin(clock * 0.09);
      wantEye.set(-0.9 + s * 0.5, 0.42, 2.9 - Math.cos(clock * 0.07) * 0.4);
      wantAim.set(slim ? 1.5 : -0.62, slim ? -0.2 : 1.95, -6);
      k = 1.6;
      f = slim ? 58 : 46;
    } else if (mode === "file" && current) {
      // low and close, past his shoulder to the lit window
      const c = current;
      const side = new THREE.Vector3(c.out.z, 0, -c.out.x);
      wantEye.copy(c.look).addScaledVector(c.out, slim ? 6 : 4.9).addScaledVector(side, 1.2 - Math.sin(clock * 0.16) * 0.2);
      wantEye.y = KERB + 1.45;
      wantAim.copy(c.look).addScaledVector(side, slim ? 0.1 : 1.4);
      wantAim.y = slim ? 0.35 : 1.86;
      if (c.wide) {
        // the school is a big building, so stand across the road
        wantEye.copy(c.look).addScaledVector(c.out, 12.5).addScaledVector(side, 3 - Math.sin(clock * 0.16) * 0.4);
        wantEye.y = 0.75;
        wantAim.copy(c.look).addScaledVector(side, slim ? 0 : 3.4);
        wantAim.y = slim ? 2.4 : 4.9;
      }
      if (c.kind === "phone") {
        wantEye.set(c.look.x - 2.6, 1.5, c.look.z + 5.2);
        wantAim.set(c.look.x + (slim ? 0 : 1.5), slim ? 0.9 : 1.75, c.look.z);
      }
      k = 2.6;
      f = slim ? 56 : 50;
    } else {
      look.idle += dt;
      const moving = you.speed > 0.4;
      if (moving && look.idle > 0.9) {
        let d = you.yaw - Math.PI - look.yaw;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        if (Math.abs(d) < 2.6 || route.length) look.yaw += d * (1 - Math.exp(-dt * (route.length ? 2.2 : 1.1)));
        look.pitch = damp(look.pitch, 0.15, 1, dt);
      }
      const run = smooth(3, 6, you.speed);
      const dist = (slim ? 5.2 : 4.7) + run * 0.7;
      const cp = Math.cos(look.pitch);
      const hx = you.x + Math.cos(look.yaw) * 0.5;
      const hz = you.z - Math.sin(look.yaw) * 0.5;
      wantAim.set(hx - Math.sin(look.yaw) * 1.4, you.y + 1.62 - look.pitch * 0.5, hz - Math.cos(look.yaw) * 1.4);
      const ex = hx + Math.sin(look.yaw) * cp * dist;
      const ez = hz + Math.cos(look.yaw) * cp * dist;
      const s = seesThrough(you.x, you.z, ex, ez);
      wantEye.set(you.x + (ex - you.x) * Math.max(0.28, s), you.y + 1.62 + Math.sin(look.pitch) * dist + 0.1, you.z + (ez - you.z) * Math.max(0.28, s));
      wantEye.y = Math.max(0.35, wantEye.y);
      f = 54 + run * 7;
      k = 9;
    }
    const t = snap || calm.matches ? 1 : 1 - Math.exp(-dt * k);
    eye.lerp(wantEye, t);
    aim.lerp(wantAim, t);
    fov += (f - fov) * (snap ? 1 : 1 - Math.exp(-dt * 3));
    cam.position.copy(eye);
    if (mode === "play" && !calm.matches) {
      cam.position.y += Math.sin(clock * 1.3) * 0.012 + Math.sin(clock * 9.4) * 0.012 * smooth(3, 6, you.speed);
      cam.position.x += Math.sin(clock * 0.9) * 0.012;
    }
    cam.lookAt(aim);
    if (Math.abs(cam.fov - fov) > 0.02) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
  }

  /* ---- the hour, the lamps ---- */
  const fogN = new THREE.Color("#15312f");
  const fogD = new THREE.Color("#9a5334");
  const hemiN = [new THREE.Color("#6fb0ab"), new THREE.Color("#1c2622")];
  const hemiD = [new THREE.Color("#ffd2ae"), new THREE.Color("#5a5048")];
  const keyN = new THREE.Color("#a8d8cf");
  const keyD = new THREE.Color("#ffb074");
  const flashC = new THREE.Color("#cfe6f2");
  const cues = { you, eye, storm: false, bell: () => sfx.bell(), cry: () => sfx.gulls() };
  let thunder = 0;
  const order = world.lamps.map((p) => ({ p, d: 0 }));
  function lightUp(dt) {
    for (const m of mist) {
      const d = m.userData;
      const z = eye.z - 10 - ((((d.z + clock * d.v - eye.z) % 144) + 144) % 144) + 20;
      m.position.set(d.x + Math.sin(clock * 0.07 + d.z) * 2, m.scale.y * 0.4, z);
      m.material.opacity = d.o * (1 - hour) * smooth(5, 16, Math.abs(z - eye.z));
      m.material.rotation = Math.sin(clock * 0.04 + d.z) * 0.06;
    }
    const z = mode === "title" ? 0 : you.z;
    hour = damp(hour, smooth(-138, -164, z), 1.2, dt);
    sky.u.hour.value = hour;
    sky.u.time.value = clock;
    sea.u.time.value = clock;
    scene.fog.color.lerpColors(fogN, fogD, hour);
    scene.fog.density = 0.0125 - hour * 0.0055;
    hemi.color.lerpColors(hemiN[0], hemiD[0], hour);
    hemi.groundColor.lerpColors(hemiN[1], hemiD[1], hour);
    hemi.intensity = 1 + hour * 0.2;
    key.color.lerpColors(keyN, keyD, hour);
    key.intensity = 1.05 + hour * 2.1;
    // one soft flash, never while someone reads, never with reduced motion
    cues.storm = !calm.matches && mode !== "file" && $(".cases").hidden;
    coast.steam.mesh.visible = grade > 0;
    if (coast.step(dt, clock, cues)) thunder = clock + 1.7;
    if (thunder && clock > thunder) {
      thunder = 0;
      sfx.thunder();
    }
    const fl = sky.u.flash.value;
    if (fl) {
      hemi.intensity += fl * 1.5;
      key.intensity += fl * 1.7;
      key.color.lerp(flashC, fl);
      scene.fog.color.lerp(flashC, fl * 0.16);
    }
    const mx = you.x * 0.3;
    key.target.position.set(mx, 0, you.z - 6);
    key.position.set(mx + 16 - hour * 8, 30 - hour * 15, you.z - 6 - 26 - hour * 12);
    const dim = 1 - hour * 0.86;
    world.coneMat.uniforms.power.value = 0.3 * dim;
    world.beamMat.uniforms.power.value = 0.2 * dim;
    world.poolMat.color.setScalar(1.05 * (1 - hour * 0.8));
    world.M.panes.emissiveIntensity = 1.15 - hour * 0.6;
    world.M.shops.emissiveIntensity = 1.05 - hour * 0.6;
    world.M.glow.color.setScalar(2.6 - hour * 1.1);
    for (const n of world.neons) n.mat.color.setScalar(n.base * (1 - hour * 0.45) * (n.flicker && Math.sin(clock * 37 + n.seed) + Math.sin(clock * 11.3 + n.seed * 2) > 2 - n.flicker * 2.4 ? 0.35 : 1));
    rain.u.time.value = clock;
    rain.u.cam.value.copy(eye);
    rain.u.amount.value = 1 - smooth(0.05, 0.6, hour);
    rain.mesh.visible = rain.u.amount.value > 0.02;
    mirror.u.time.value = clock;
    drops.u.time.value = clock;
    drops.u.cam.value.set(you.x, 0, you.z).lerp(eye, 0.3);
    drops.u.amount.value = rain.u.amount.value;
    drops.mesh.visible = rain.mesh.visible;
    mirror.u.rain.value = rain.u.amount.value;
    scene.environmentIntensity = 0.34 + hour * 0.3;
    bloom.strength = 0.42 - hour * 0.16;

    for (const o of order) o.d = Math.hypot(o.p.x - you.x, o.p.z - you.z);
    order.sort((a, b) => a.d - b.d);
    beams.forEach((l, i) => {
      const o = order[i];
      l.position.copy(o.p);
      l.target.position.set(o.p.x, 0, o.p.z);
      l.intensity = 150 * dim * smooth(26, 13, o.d) * (i === 0 ? smooth(1.0, 1.25, order[1].d / Math.max(0.01, o.d)) * 0.35 + 0.65 : 1);
    });
    back.position.set(you.x + (eye.x - you.x) * 0.55, you.y + 2.7, you.z + (eye.z - you.z) * 0.55);
    back.intensity = mode === "title" ? 2.2 : 3.4 * (1 - hour * 0.5);
    rain.u.lamps.value.forEach((v, i) => order[i] && v.copy(order[i].p));
    const by = spots.map((s) => [s, Math.hypot(s.light.x - you.x, s.light.z - you.z)]).sort((a, b) => a[1] - b[1]);
    fills.forEach((l, i) => {
      l.position.copy(by[i][0].light);
      l.intensity = 10 * (1 - hour * 0.6) * smooth(17, 8, by[i][1]);
    });
    for (const f of world.moving) f(clock, { z: you.z, ringing: mode !== "title" && (hour > 0.4 || seen.size === 8) });
  }

  /* ---- on screen ---- */
  const radar = $(".radar").getContext("2d");
  const v = new THREE.Vector3();
  function hud(dt) {
    if (mode === "title") return;
    near = mode === "play" ? spots.filter((s) => Math.hypot(s.pos.x - you.x, s.pos.z - you.z) < (s.kind === "phone" ? 3 : 2.4)).sort((a, b) => a.pos.distanceTo(hero.root.position) - b.pos.distanceTo(hero.root.position))[0] ?? null : null;
    const act = $(".act");
    act.classList.toggle("show", Boolean(near) && !route.length);
    if (near && act.dataset.id !== near.id) {
      act.dataset.id = near.id;
      act.querySelector("span").textContent = near.kind === "case" ? w.openCase(nameOf(near)) : near.kind === "phone" ? w.answer : w.lookInside(nameOf(near));
    }
    const p = $(".pin");
    v.copy(goal.look).setY(goal.kind === "phone" ? 3.5 : 4);
    const far = Math.hypot(goal.pos.x - you.x, goal.pos.z - you.z);
    v.project(cam);
    const show = mode === "play" && v.z < 1 && Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.96 && far > 3;
    p.style.opacity = show ? 1 : 0;
    if (show) p.style.transform = `translate(${((v.x + 1) / 2) * W}px,${((1 - v.y) / 2) * H}px)`;
    p.lastElementChild.textContent = `${Math.round(far)} m`;
    const g = radar;
    const R = 88;
    g.clearRect(0, 0, 176, 176);
    g.save();
    g.beginPath();
    g.arc(R, R, 84, 0, 7);
    g.clip();
    g.fillStyle = "rgba(8,22,24,.82)";
    g.fillRect(0, 0, 176, 176);
    g.translate(R, R + 14);
    g.rotate(look.yaw);
    g.scale(2.5, 2.5);
    g.translate(-you.x, -you.z);
    g.fillStyle = "#28423f";
    g.fillRect(-9, -153, 18, 240);
    g.fillRect(-90, -178, 180, 25);
    g.fillStyle = "#3b5a55";
    g.fillRect(-5, -153, 10, 240);
    g.fillRect(-90, -166, 180, 12);
    for (const s of spots) {
      const c = s.kind === "case";
      g.fillStyle = s === goal ? "#ffd21f" : c ? (seen.has(s.id) ? "#7fae9b" : "#f6e7c4") : s.kind === "phone" ? "#ff6b57" : "#7a938c";
      g.beginPath();
      g.arc(s.pos.x, s.pos.z, c || s === goal ? 1.9 : 1.2, 0, 7);
      g.fill();
    }
    g.translate(you.x, you.z);
    g.rotate(-you.yaw);
    g.fillStyle = "#ff6b57";
    g.beginPath();
    g.moveTo(0, 3.6);
    g.lineTo(2.3, -2.4);
    g.lineTo(0, -1.2);
    g.lineTo(-2.3, -2.4);
    g.fill();
    g.restore();
    g.strokeStyle = "rgba(246,231,196,.75)";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(R, R, 85, 0, 7);
    g.stroke();
    const here = ZONES.findIndex(([a, b]) => you.z <= a && you.z > b);
    if (here >= 0 && here !== zone) {
      zone = here;
      zoneTimer = 5.2;
      nameZone();
    }
    zoneTimer -= dt;
    $(".place").classList.toggle("show", zoneTimer > 0 && mode === "play");
  }
  function lead() {
    goal = nextCase();
    $(".goal .what").textContent = goal.kind === "phone" ? w.goalPhone : nameOf(goal);
    $(".goal small").textContent = goal.kind === "phone" ? w.leadPhone : w.lead;
    $(".count").textContent = w.opened(seen.size);
  }
  function nameZone() {
    $(".place strong").textContent = w.zones[zone][0];
    $(".place span").textContent = w.zones[zone][1];
  }
  // the parts that are only words
  function label() {
    $(".front h1").textContent = copy[lang].heroTitle;
    $(".intro").textContent = copy[lang].heroIntro;
    $('.menu [data-do="start"]').textContent = w.start;
    for (const b of shell.querySelectorAll('.menu [data-do="list"], .open-list')) b.textContent = w.list;
    $(".keys").innerHTML = w.keys;
    $(".run").textContent = w.run;
    $(".hint").textContent = w.slow;
    $(".file").setAttribute("aria-label", w.panel);
    $(".cases").setAttribute("aria-label", w.list);
    renderer.domElement.setAttribute("aria-label", w.canvas);
    delete $(".act").dataset.id;
    if (zone >= 0) nameZone();
    lead();
  }

  /* ---- opening a case ---- */
  function fill() {
    const project = projects.find((p) => p.id === current.id);
    const card = project
      ? `<figure>${picture(project.id, lang)}</figure>${caseHTML(project, lang, isShared, w.shared)}`
      : { inpt: schoolHTML, lab: researchHTML, phone: contactHTML }[current.id]?.(lang) ?? jobHTML(current.id, lang);
    const next = current.kind === "phone" ? "" : `<button type="button" class="hot" data-do="next">${nextCase().kind === "phone" ? w.last : w.next}</button>`;
    $(".file .in").innerHTML = `${card}<div class="row"><button type="button" data-do="close">${w.back}</button>${next}</div>`;
  }
  function open(s) {
    current = s;
    route = [];
    after = null;
    keys.clear();
    stick.x = stick.y = 0;
    mode = "file";
    root.dataset.mode = "file";
    you.yaw = Math.atan2(s.look.x - you.x, s.look.z - you.z);
    if (s.kind === "case") seen.add(s.id);
    lead();
    fill();
    const f = $(".file");
    f.hidden = false;
    f.scrollTop = 0;
    sfx.paper();
    if (s.kind === "case") setTimeout(() => sfx.stamp(), 700);
    const h = f.querySelector("h2");
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
  function close() {
    if (mode !== "file") return;
    $(".file").hidden = true;
    mode = "play";
    root.dataset.mode = "play";
    const o = current.out;
    look.yaw = Math.atan2(o.x, o.z) + (o.x > 0 ? -0.9 : 0.9);
    look.idle = 0;
    current = null;
    renderer.domElement.focus({ preventScroll: true });
  }
  let cutting = 0;
  // a cut to black, then you are a few steps from the door
  function travel(s, thenOpen = true) {
    clearTimeout(cutting);
    if (!$(".cases").hidden) list(false);
    root.classList.add("dark-cut");
    cutting = setTimeout(() => {
      coast.tram.leave();
      $(".file").hidden = true;
      current = null;
      mode = "play";
      root.dataset.mode = "play";
      const along = s.kind === "phone" ? 0 : 3.4;
      you.x = s.pos.x + (s.kind === "phone" ? 0.6 : 0);
      you.z = s.pos.z + (s.kind === "phone" ? 5 : along);
      if (s.kind !== "phone") you.x = Math.sign(s.pos.x) * 7.2;
      you.yaw = Math.PI;
      you.speed = 0;
      kitty.x = you.x - Math.sign(you.x) * 0.8;
      kitty.z = you.z + 1;
      look.yaw = 0;
      look.idle = 9;
      look.pitch = 0.13;
      shoot(0.016, true);
      root.classList.remove("dark-cut");
      if (blocked(you.x, you.z)) {
        you.x = Math.sign(you.x) * 7.6;
        you.z += 1.2;
      }
      route = pathTo(you, s.pos);
      after = thenOpen ? () => open(s) : null;
    }, calm.matches ? 0 : 430);
  }
  function begin() {
    if (mode !== "title") return;
    mode = "play";
    root.dataset.mode = "play";
    look.yaw = 0;
    lead();
    renderer.domElement.focus({ preventScroll: true });
  }
  /* ---- the evidence board ---- */
  let thread = null;
  function fillList() {
    const others = spots.filter((s) => s.kind !== "case").map((s) => ({ id: s.id, name: nameOf(s) }));
    $(".cases .in").innerHTML = boardHTML({ lang, w, seen, others, name: (id) => projectTitle(id, lang) });
    tie($(".board"));
    trace(thread);
  }
  // follow the string of one tool, or let go of it
  function trace(tool) {
    thread = tool;
    const ids = follow($(".board"), { tool });
    $(".cases .how").textContent = tool ? w.follows(tool, ids.map((id) => projectTitle(id, lang))) : w.how;
  }
  function list(show = $(".cases").hidden, tool = null) {
    const c = $(".cases");
    c.hidden = !show;
    for (const el of shell.children) if (el !== c) el.inert = show;
    if (show) {
      keys.clear();
      thread = tool;
      fillList();
      c.scrollTop = 0;
      sfx.paper();
      c.querySelector(tool ? "[aria-pressed=true]" : "h2").focus({ preventScroll: true });
    } else (mode === "file" ? $(".file h2") : renderer.domElement).focus({ preventScroll: true });
  }
  const tieAgain = () => {
    tie($(".board"));
    follow($(".board"), { tool: thread });
  };
  const board = (e) => (thread ? null : $(".board")?.contains(e.target) ? e.target.closest(".photos li") : null);
  for (const [t, on] of [["pointerover", 1], ["pointerout", 0], ["focusin", 1], ["focusout", 0]])
    $(".cases").addEventListener(t, (e) => {
      const li = !(touch && t.startsWith("pointer")) && board(e);
      if (li) follow($(".board"), on ? { id: li.dataset.id } : {});
    });
  const walkTo = (s) => {
    if (mode === "file") close();
    route = pathTo(you, s.pos);
    after = () => open(s);
  };

  /* ---- input ---- */
  renderer.domElement.tabIndex = 0;
  shell.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.go) {
      begin();
      return travel(spots.find((s) => s.id === b.dataset.go));
    }
    if (b.dataset.tool) {
      // from a case file to the board, or along the board
      const tool = b.dataset.tool.split("/").find(isShared);
      if ($(".cases").hidden) return list(true, tool);
      sfx.clunk();
      return trace(thread === tool ? null : tool);
    }
    ({ start: begin, list: () => list(), open: () => near && open(near), close, next: () => travel(nextCase()), lead: () => walkTo(goal) })[b.dataset.do]?.();
  });
  function keydown(e) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === "Escape") {
      if (!$(".cases").hidden) return list(false);
      return close();
    }
    if (!$(".cases").hidden) return;
    if (mode === "title") {
      if (k === "Enter" && !e.target.closest("button, a")) begin();
      return;
    }
    if (k === "l" && mode === "play") return list(true);
    if (mode !== "play") return;
    if ((k === "e" || k === "Enter") && near && !(k === "Enter" && e.target.closest("button, a"))) {
      e.preventDefault();
      return open(near);
    }
    if (/^(w|a|s|d|z|q|Shift|Arrow(Up|Down|Left|Right))$/.test(k)) {
      if (k !== "Shift") e.preventDefault();
      keys.add(k);
    }
  }
  document.addEventListener("keyup", (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
  addEventListener("blur", () => keys.clear());
  let drag = null;
  renderer.domElement.addEventListener("pointerdown", (e) => {
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    renderer.domElement.setPointerCapture(e.pointerId);
  });
  renderer.domElement.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId || mode !== "play") return;
    look.yaw -= (e.clientX - drag.x) * 0.0052;
    look.pitch = clamp(look.pitch + (e.clientY - drag.y) * 0.003, -0.22, 0.85);
    look.idle = 0;
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) renderer.domElement.addEventListener(t, () => (drag = null));
  const pad = $(".stick");
  const knob = pad.firstElementChild;
  const tilt = (e) => {
    const r = pad.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / (r.width / 2);
    let y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    stick.x = x;
    stick.y = -y;
    knob.style.transform = `translate(${x * 34}px,${y * 34}px)`;
  };
  pad.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    stick.on = true;
    tilt(e);
  });
  pad.addEventListener("pointermove", (e) => stick.on && tilt(e));
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"])
    pad.addEventListener(t, () => {
      stick.on = false;
      stick.x = stick.y = 0;
      knob.style.transform = "";
    });
  const runner = $(".run");
  runner.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    runKey = !runKey;
    runner.setAttribute("aria-pressed", String(runKey));
  });

  /* ---- loop ---- */
  let running = false;
  let raf = 0;
  let last = 0;
  let slow = 0;
  let frames = 0;
  let ringAt = 0;
  let rainAt = 0;
  const hidden = [rain.mesh, drops.mesh, ...wetParts, sea.mesh, ...mist, coast.steam.mesh];
  function step(dt) {
    clock += dt;
    move(dt);
    others(dt);
    shoot(dt);
    lightUp(dt);
    hud(dt);
    if (sfx.on && clock > rainAt) {
      rainAt = clock + 0.6;
      sfx.rain(0.075 * rain.u.amount.value);
    }
    if (hour > 0.4 && mode === "play" && clock > ringAt) {
      ringAt = clock + 2.1;
      sfx.ring();
    }
  }
  function draw() {
    film.uniforms.time.value = clock;
    sky.mesh.position.copy(cam.position);
    cam.updateMatrixWorld();
    mirror.render(renderer, scene, cam, hidden);
    composer.render();
  }
  function frame(now) {
    if (!running) return;
    const raw = (now - last) / 1000;
    last = now;
    step(clamp(raw, 0.001, 0.05));
    draw();
    // too slow for a second and a half? take a simpler picture
    frames++;
    slow = raw > 0.03 ? slow + Math.min(raw, 0.4) : Math.max(0, slow - raw * 2);
    if (slow > 1.6 && grade > 0 && frames > (raw > 0.15 ? 5 : 40)) {
      grade--;
      slow = 0;
      frames = 0;
      target.samples = GRADES[grade].samples;
      layout();
    }
    if (grade === 0 && slow > 4) root.classList.add("slow");
    raf = requestAnimationFrame(frame);
  }
  const ro = new ResizeObserver(() => {
    layout();
    if (!$(".cases").hidden) tieAgain();
    if (!running) return;
    shoot(0.016, true);
  });
  layout();
  root.dataset.mode = "title";
  label();
  shoot(0.016, true);
  step(0.016);
  // the first picture is the slow one, so draw it while the loading line is still up
  await new Promise((r) => setTimeout(r, 30));
  draw();
  return {
    start() {
      if (running) return;
      running = true;
      ro.observe(root);
      layout();
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      keys.clear();
      ro.disconnect();
    },
    keydown,
    setLanguage(next) {
      lang = next;
      w = words[lang];
      world.reletter(texts());
      label();
      if (mode === "file") fill();
      if (!$(".cases").hidden) fillList();
    },
  };
}
