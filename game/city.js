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
import { caseHTML, contactHTML, jobHTML, projectTitle, researchHTML, schoolHTML, stopLine } from "./cards.js";
import { boardHTML, follow, isShared, tie } from "./board.js";
import { words } from "./copy.js";
import { ORDER, STREETS, ZONES, ZONE_STREETS } from "./places.js";
import { picture } from "./pictures.js";
import { FINDS, TOOLS } from "./icons.js";
import { OUTLINE, TILES, outline, starSVG } from "./star.js";
import { sfx } from "./sound.js";
import { drawSight } from "./sight.js";
import { postcard } from "./postcard.js";
import { buildWorld, KERB } from "./city-world.js";
import { makePaths } from "./city-paths.js";
import { detective } from "./city-hero.js";
import { makeTorch, SPREAD } from "./city-torch.js";
import { makeFinds } from "./city-finds.js";
import { GATE } from "./city-gate.js";
import { cat, passer } from "./city-people.js";
import { car, carsWet } from "./city-car.js";
import { footprint, kerbside, makeCab } from "./city-drive.js";
import { makeFares, makeFireworks } from "./city-fares.js";
import { COLOURS, makeBeacons } from "./city-beacons.js";
import { makeSearch, pieces } from "./search.js";
import { makeTramRide } from "./city-tram.js";
import { EDGE, FLOOR, GLOBE, SOUTH, TOWER, clockAt, holed } from "./city-square.js";
import { GOAL, makeGoal, zoneAt } from "./city-goal.js";
import { CORNERS, makeKeeper } from "./keeper.js";
import { makeSky, makeSea, makeRain, makeSplashes, makeMirror, makeMist, makeFilm } from "./city-sky.js";
import { makeCoast } from "./city-coast.js";
import { MINARET, STOPS, clearOf } from "./city-mosque.js";
import { Lens } from "./city-lens.js";
import { makeProbes } from "./city-probes.js";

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
  <div class="menu"><button type="button" data-do="start"></button><button type="button" data-do="list"></button><button type="button" data-do="ask"></button><button type="button" data-do="tram"></button></div>
  <p class="keys"></p>
</div>
<div class="goal"><span class="tiles"></span><button type="button" data-do="lead"><span class="what"></span><small></small></button><p class="count" role="status"></p></div>
<canvas class="radar" width="176" height="176" aria-hidden="true"></canvas>
<div class="meter" hidden><b>0</b><i>km/h</i><span></span></div><p class="helm" role="status"></p><p class="talk" role="status"></p>
<div class="belt">${[["ask", "query", "ask", "/"], ["board", "open-list", "list", "L"], ["bag", "bag", "bag", "B"], ["torch", "torch", "torch", "F"], ["sight", "sense", "sight", "V"], ["card", "snap", "card", "P"], ["taxi", "hail", "taxi", "T"]].map(([icon, name, act, key]) => `<button type="button" class="${name}" data-do="${act}"${/torch|sense/.test(name) ? ' aria-pressed="false"' : ""}><i>${TOOLS[icon]}</i><span></span><kbd aria-hidden="true">${key}</kbd></button>`).join("")}</div>
<canvas class="marks" aria-hidden="true"></canvas>
<p class="caption" role="status"></p>
<div class="place" aria-live="polite"><p class="street"><b></b> <bdi lang="ar"></bdi></p><strong></strong><span></span></div>
<div class="pin" aria-hidden="true"><i></i><b></b></div>
<button type="button" class="act" data-do="open"><kbd>E</kbd><span></span></button>
<div class="hold" hidden><button type="button" data-do="flip"><span></span><kbd>T</kbd></button><p role="status"></p></div>
<div class="stick" aria-hidden="true"><i></i></div>
<button type="button" class="run"></button>
<aside class="file" hidden><div class="in"></div></aside>
<div class="cases" hidden role="dialog"><div class="in"></div></div>
<div class="card" hidden role="dialog"><div class="in"></div></div>
<div class="trove" hidden role="dialog"><div class="in"></div></div>
<div class="found" role="status"></div>
<div class="scope" hidden role="dialog"><header><h2 tabindex="-1"></h2><bdi lang="ar"></bdi></header><p class="about" aria-live="polite"></p><p class="turn"></p><div class="row"><button type="button" class="hot" data-do="stop"><i aria-hidden="true"></i><span></span></button><button type="button" data-do="hours"></button><button type="button" data-do="close"></button></div></div>
<div class="tops" aria-hidden="true"><b>1</b><b>2</b><b>3</b></div>
<form class="ask" hidden role="search"><header><h2 tabindex="-1"></h2><button type="button" data-do="close"></button></header><div class="line"><input type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="120"></div><p class="tally" role="status"></p><p class="tries"></p><p class="why"></p><ol></ol><p class="about"></p></form>
<section class="tour" hidden><ol></ol><div class="now"><h2 tabindex="-1"></h2><p class="when"></p><p class="what"></p><p class="by" aria-live="polite"></p></div><div class="row"><button type="button" class="hot" data-do="onward"></button><button type="button" data-do="alight"></button><button type="button" data-do="match" hidden></button></div></section>
<section class="match" hidden><div class="mouth">${Array.from({ length: CORNERS }, (_, a) => `<button type="button" data-zone="${a}"><b></b></button>`).join("")}</div><div class="panel"><div class="now"><h2 tabindex="-1"></h2><p class="told" aria-live="polite"></p><p class="mind"></p></div><ol class="pips"></ol><div class="row"><button type="button" class="hot" data-do="again"></button><button type="button" data-do="fresh"></button><button type="button" data-do="study"></button><button type="button" class="peek" data-do="peek" aria-pressed="false"></button><button type="button" data-do="close"></button></div></div></section>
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
    Promise.all([document.fonts.load("700 100px 'League Gothic'", "INPT"), document.fonts.load("600 100px 'Reem Kufi'", `مقهى بقالة أتاي سينما ريالطو السوق المركزي الدار البيضاء مسجد الحسن الثاني ${Object.values(STREETS).map((s) => s[1] ?? "").join(" ")}`)]),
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
  scene.fog = new THREE.FogExp2("#14262f", 0.0125);
  const cam = new THREE.PerspectiveCamera(52, 1, 0.12, 2000);

  // three grades of picture; the game drops a grade by itself when a device struggles
  const GRADES = [
    { ratio: 0.8, mirror: 0.32, shadow: 1024, samples: 0, shade: 0, focus: 0 },
    { ratio: 1.25, mirror: 0.45, shadow: 1024, samples: 2, shade: 0.9, focus: 1 },
    { ratio: 2, mirror: 0.6, shadow: 2048, samples: 4, shade: 1, focus: 1 },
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
  const toolsOf = (id) => projects.find((p) => p.id === id).tech;
  const texts = () => ({ ...w.signs, mural: copy[lang].heroTitle, ...Object.fromEntries(ORDER.flatMap((id) => [[id, projectTitle(id, lang)], [`back:${id}`, { made: w.made, tools: toolsOf(id) }]])) });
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
  {
    const m = new THREE.Mesh(holed(...FLOOR), mirror.mat);
    m.position.y = KERB + 0.006;
    m.renderOrder = 1;
    scene.add(m);
    wetParts.push(m);
  }
  const probes = makeProbes(renderer, scene);
  const finds = makeFinds(scene, world.finds);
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
  const parked = [["#d9cda8", -4.02, -20, 0], ["#7a2a22", 4.02, -39, 0], ["#38424a", -4.02, -55, 0], ["#c7b07a", 4.02, -57.5, 0], ["#1f3b4a", 4.02, -88, 0], ["#d5d3c8", -4.02, -86.4, 0], ["#4a2320", -4.02, -118, 0], ["#2d4a3c", 4.02, -135, 0]];
  const still = [];
  for (const [c, x, z] of parked) {
    const k = car(c);
    k.root.position.set(x, 0, z);
    k.root.rotation.y = x > 0 ? Math.PI : 0;
    scene.add(k.root);
    still.push(k.root);
    world.colliders.push([x - 0.95, x + 0.95, z - 2.15, z + 2.15]);
  }
  const cab = makeCab(scene, world.colliders); // waits at the kerb where the walk begins
  const CORNER = -158.6;
  const traffic = [["#b3271e", true, 0.1, 1], ["#b3271e", true, 0.62, -1], ["#d8d2bd", false, 0.42, 1]].map(([c, taxi, at, dir]) => {
    const k = car(c, { taxi, lights: true });
    scene.add(k.root);
    return { ...k, taxi, s: at * 300, dir, v: 8, now: 8, off: 0, fed: 0, box: [] };
  });
  // the road: out of a side street by the square, down the boulevard, round the corner, along the sea
  const LEN = 74 - CORNER;
  const SIDE = 40;
  const TURN = 59; // where the side street has joined the boulevard
  const place = (t) => {
    const all = 330 + SIDE;
    let s = ((t.s % all) + all) % all;
    if (t.dir < 0) s = all - s;
    s -= SIDE;
    const lane = t.dir > 0 ? 1.75 : -1.75;
    if (s < 74 - TURN) {
      const R = 10 - lane;
      const u = 74 - TURN - s;
      const bend = (10 * Math.PI) / 2;
      if (u > bend) return [10 + u - bend, TURN + R, t.dir > 0 ? -Math.PI / 2 : Math.PI / 2];
      const ang = u / 10;
      return [10 - Math.cos(ang) * R, TURN + Math.sin(ang) * R, t.dir > 0 ? Math.PI + ang : ang];
    }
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
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: GRADES[grade].samples, depthTexture: new THREE.DepthTexture(4, 4) });
  const composer = new EffectComposer(renderer, target);
  // a cloned target shares its depth with the first one, and a pass may not read the depth it is writing to
  composer.renderTarget2.depthTexture = new THREE.DepthTexture(2, 2);
  composer.addPass(new RenderPass(scene, cam));
  const lens = new Lens(cam);
  composer.addPass(lens);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.72, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const film = makeFilm(sky.u.hour);
  composer.addPass(film);

  const resample = () => {
    for (const t of [composer.renderTarget1, composer.renderTarget2]) {
      t.samples = GRADES[grade].samples;
      t.dispose();
    }
  };

  let W = 2;
  let H = 2;
  let marksRatio = 1;
  let keepClear = []; // where the machine view may not write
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
    marksRatio = Math.min(2, window.devicePixelRatio || 1);
    Object.assign($(".marks"), { width: W * marksRatio, height: H * marksRatio });
    root.dataset.tall = String(H > W * 1.1);
    root.dataset.low = String(H < 480);
    // the tools: a row along the foot of a wide screen, a column under the compass, or two short ones
    root.dataset.belt = (H < 480 && W > H * 0.9) || (H < (touch ? 690 : 560) && W >= 760 && (touch || W < 1120)) ? "beside" : W >= 1120 && !touch ? "row" : H >= 560 && W >= 600 ? "column" : "pairs";
    keepClear = [".goal", ".radar", ".belt", ".caption"].map((q) => $(q)).map((e) => [e.offsetLeft - 4, e.offsetTop - 4, e.offsetWidth + 8, e.offsetHeight + 8]);
  }

  /* ---- state ---- */
  let mode = "title"; // title, play, file, scope, ask, tram, match
  let clock = 0;
  let hour = 0;
  let near = null;
  let current = null;
  let route = [];
  let after = null;
  let zone = -1;
  let zoneTimer = 0;
  const seen = new Set();
  const bag = new Set(); // souvenirs found
  const look = { yaw: 0, pitch: 0.16, idle: 9 };
  const keys = new Set();
  const stick = { x: 0, y: 0, on: false };
  let runKey = false;
  const eye = new THREE.Vector3(-1.9, 0.62, 3.4);
  const aim = new THREE.Vector3(0.3, 1.5, -8);
  let fov = 52;
  const spots = world.spots;
  const fares = makeFares(scene, spots);
  const sparks = makeFireworks(scene);
  const beacons = makeBeacons(scene);
  const search = makeSearch();
  const line = makeTramRide(scene, spots);
  const pitch = makeGoal(scene, world.colliders);
  const brain = makeKeeper();
  let answer = { asked: [], answers: [], total: 0 }; // what the city said last
  let marked = null; // the words to pick out in the file it led to
  let high = 0; // 0 in the street, 1 over the roofs
  let gala = 0; // the night holds its breath while they burn
  const nameOf = (s) => (s.kind === "case" ? projectTitle(s.id, lang) : (w.names[s.id] ?? s.id));
  const nextCase = () => ORDER.map((id) => spots.find((s) => s.id === id)).find((s) => !seen.has(s.id)) ?? spots.find((s) => s.id === "phone");
  let goal = nextCase();
  // the telescope: which stop, how far the visitor has turned from it, and where the eye is on its way there
  const scope = { stop: 0, hour: 1, yaw: 0, up: 0, at: null, aim: new THREE.Vector3() };

  const { blocked, pathTo, changed } = makePaths(world.colliders);
  // how far the camera can pull back before it meets a wall
  const seesThrough = (x0, z0, x1, z1) => {
    let f = 1;
    for (let i = 1; i <= 14; i++) {
      const k = i / 14;
      const x = x0 + (x1 - x0) * k;
      const z = z0 + (z1 - z0) * k;
      // the lantern passage is the one place where you can step off the street
      const open = x < 0 && z > EDGE + 0.5; // the square
      if (Math.abs(x) > (open ? 36 : 8.55) && z > -152.4 && !(x < 0 && x > -16 && Math.abs(z + 80) < (x > -9.8 && x < -8.9 ? 1.2 : 1.7))) {
        f = (i - 1) / 14;
        break;
      }
      // nor among the ribs of the globe
      if (open && Math.hypot(x - GLOBE.x, z - GLOBE.z) < 6.9) {
        f = (i - 1) / 14;
        break;
      }
      // nor should it end up inside the gate
      if (Math.abs(z - GATE) < 1.1 && (Math.abs(Math.abs(x) - 5.3) < 1.15 || Math.abs(x) > 8.5)) {
        f = (i - 1) / 14;
        break;
      }
      // or inside a planter
      if (i > 3 && world.planters.some(([px, pz]) => Math.abs(x - px) < 0.75 && Math.abs(z - pz) < 1.25)) {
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
  /* ---- the torch: it follows the look, and shows the chalk that leads to the next case ---- */
  const torch = makeTorch();
  scene.add(torch.chalk, torch.beam);
  let carried = false;
  let lit = 0;
  let trail = { to: null, marks: [], when: -9 };
  const lens3 = new THREE.Vector3();
  const ray = new THREE.Vector3(0, 0, 1);
  const held3 = { torch: false, aim: 0, tilt: 0.24 };
  const floorAt = (x, z) => ((Math.abs(x) < 5.1 && z > -153) || (z < -154.4 && z > -166) ? 0 : KERB);
  function setTorch(on = !carried) {
    carried = on;
    $(".torch").setAttribute("aria-pressed", String(on));
    sfx.clunk();
  }
  function hold(dt) {
    held3.torch = carried && mode === "play" && flight < 0;
    lit = damp(lit, held3.torch ? 1 : 0, 9, dt);
    if (lit < 0.01 && !held3.torch) lit = 0;
    // as far round as a wrist goes
    const turn = look.yaw + Math.PI - you.yaw;
    let aim3 = Math.atan2(Math.sin(turn), Math.cos(turn));
    let tilt = 0.25 + clamp(look.pitch - 0.1, -0.2, 0.35) * 0.6;
    // left alone, the beam finds the next mark by itself
    if (look.idle > 0.5) {
      let best = 9;
      for (const [x, z] of trail.marks) {
        const d = Math.hypot(x - you.x, z - you.z);
        const b = Math.atan2(x - you.x, z - you.z) - you.yaw;
        const by = Math.atan2(Math.sin(b), Math.cos(b));
        if (d < 2 || Math.abs(by) > 1.1 || Math.abs(d - 4) + Math.abs(by) > best) continue;
        best = Math.abs(d - 4) + Math.abs(by);
        aim3 = by;
        tilt = Math.atan2(1.2, d);
      }
    }
    held3.aim = damp(held3.aim, clamp(aim3, -1.1, 1.1), 5, dt);
    held3.tilt = damp(held3.tilt, clamp(tilt, 0.05, 0.6) + (calm.matches ? 0 : Math.sin(clock * 1.3) * 0.008), 5, dt);
    return held3;
  }
  function shine() {
    const a = you.yaw + held3.aim;
    const c = Math.cos(held3.tilt);
    ray.set(Math.sin(a) * c, -Math.sin(held3.tilt), Math.cos(a) * c);
    lens3.copy(hero.torch.position).applyAxisAngle(THREE.Object3D.DEFAULT_UP, you.yaw).add(hero.root.position).addScaledVector(ray, 0.11);
    const power = Math.max(0, lit * 2 - 1);
    torch.shine(lens3, ray, power);
    rain.u.torch.value.set(lens3.x, lens3.y, lens3.z, power);
    rain.u.aim.value.copy(ray);
    if (!power || clock - trail.when < 0.7 || goal === fares.aboard?.to || goal.kind === "fare") return;
    // new chalk for a new case, or when the old line is out of reach
    const far = trail.marks.every(([x, z]) => Math.hypot(x - you.x, z - you.z) > 6);
    if (trail.to === goal && !far) return;
    const way = [[you.x, you.z], ...pathTo(you, goal.pos)];
    trail = { to: goal, when: clock, marks: torch.mark(way, floorAt, goal.kind === "phone" ? "phone" : String(ORDER.indexOf(goal.id) + 1)) };
  }

  // which way the keys or the stick point: right, and ahead
  function wish() {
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
    return [ix, iz];
  }

  /* ---- the taxi ---- */
  const ride = { spot: { id: "cab", kind: "cab", pos: new THREE.Vector3(), look: new THREE.Vector3() }, leave: null, bump: 0, honk: false, drip: 0 };
  const besideCab = () => {
    const { x, z, yaw } = cab.c;
    ride.spot.pos.set(x + Math.cos(yaw) * 1.5, 0, z - Math.sin(yaw) * 1.5);
    ride.spot.look.set(x, 1, z);
    return ride.spot;
  };
  function getIn() {
    if (cab.on || cab.coming) return;
    land();
    finds.stow();
    route = [];
    after = null;
    ride.leave = null;
    keys.clear();
    cab.seat(true);
    changed();
    hero.root.visible = puss.root.visible = false;
    lit = 0;
    torch.shine(lens3, ray, 0);
    you.speed = 0;
    look.idle = 9;
    root.dataset.drive = "true";
    $(".meter").hidden = false;
    $(".run").setAttribute("aria-pressed", "false");
    runKey = false;
    label();
    sfx.door();
    renderer.domElement.focus({ preventScroll: true });
  }
  // the seat is empty again; where you stand is up to the caller
  function emptySeat() {
    cab.seat(false);
    changed();
    hero.root.visible = puss.root.visible = true;
    ride.leave = null;
    delete root.dataset.drive;
    $(".meter").hidden = true;
    keys.clear();
    label();
    sfx.engine(null);
    sfx.clunk();
  }
  // brake first, then step out on the side you want to go to
  const getOut = (to = null) => (ride.leave = { to });
  function stepOut() {
    const { to } = ride.leave;
    const { x, z, yaw } = cab.c;
    emptySeat();
    const want = to?.pos ?? { x: x >= 0 ? 9 : -9, z };
    const spot = [1.5, 2.3, 3.1]
      .flatMap((d) => [1, -1].map((s) => [x + Math.cos(yaw) * d * s, z - Math.sin(yaw) * d * s]).sort((a, b) => Math.hypot(a[0] - want.x, a[1] - want.z) - Math.hypot(b[0] - want.x, b[1] - want.z)))
      .concat([[x - Math.sin(yaw) * 2.9, z - Math.cos(yaw) * 2.9]])
      .find(([a, b]) => !blocked(a, b) && !coast.tram.inside(a, b));
    if (spot) [you.x, you.z] = spot;
    you.yaw = Math.atan2(want.x - you.x, want.z - you.z);
    kitty.x = you.x + 0.5;
    kitty.z = you.z + 0.9;
    look.idle = 0;
    if (to) walkTo(to);
  }
  // T: get out, walk over to it, or have it come to you
  function taxi() {
    if (mode !== "play" || cab.coming) return;
    if (cab.on) return getOut();
    land();
    finds.stow();
    if (Math.hypot(cab.c.x - you.x, cab.c.z - you.z) < 10) return walkTo(besideCab());
    const to = kerbside(you.x, you.z);
    // it joins the road in front of any car it would otherwise run into
    const behind = traffic.map((t) => [(to.x - t.root.position.x) * Math.sin(to.yaw) + (to.z - t.root.position.z) * Math.cos(to.yaw), Math.abs((to.x - t.root.position.x) * Math.cos(to.yaw) - (to.z - t.root.position.z) * Math.sin(to.yaw))]);
    cab.come(to, Math.min(34, ...behind.filter(([along, across]) => across < 2 && along > 14 && along < 42).map(([along]) => along - 7)));
    changed();
    sfx.horn(true);
  }
  function atTheWheel(dt) {
    let [steer, go] = wish();
    let hand = keys.has(" ") && mode === "play";
    if (ride.leave) {
      hand = Math.abs(cab.c.speed) > 0.3;
      go = hand ? -Math.sign(cab.c.speed) * 0.9 : 0;
    }
    const near = traffic.filter((t) => t.root.visible && Math.hypot(t.root.position.x - cab.c.x, t.root.position.z - cab.c.z) < 9);
    const hit = cab.drive({ go, steer, hand }, dt, near.map((t) => footprint({ x: t.root.position.x, z: t.root.position.z, yaw: t.root.rotation.y }, t.box)));
    ride.go = go;
    ride.stop = hand || go * cab.c.speed < -0.2;
    if (hit > 1.4 && clock > ride.bump) {
      ride.bump = clock + 0.35;
      sfx.bump(clamp(hit / 12, 0, 1));
    }
    you.x = kitty.x = cab.c.x;
    you.z = kitty.z = cab.c.z;
    you.yaw = cab.c.yaw;
    you.y = 0;
    rain.u.torch.value.set(cab.lamp.x, cab.lamp.y, cab.lamp.z, 0.8 * (1 - hour));
    rain.u.aim.value.copy(cab.ray);
    // rings on the wet road where the tyres have been
    if (cab.c.way > ride.drip) {
      ride.drip = cab.c.way + 1.1;
      const side = (footfall = (footfall + 1) % 6) % 2 ? 0.72 : -0.72;
      mirror.u.feet.value[footfall].set(you.x - Math.sin(you.yaw) * 1.3 + Math.cos(you.yaw) * side, you.z - Math.cos(you.yaw) * 1.3 - Math.sin(you.yaw) * side, clock);
    }
    if (sfx.on) {
      const v = Math.abs(cab.c.speed);
      sfx.engine(v < 6 ? v / 7 : v < 10.5 ? 0.45 + (v - 6) / 10 : 0.5 + (v - 10.5) / 9, Math.abs(go) * 0.9, clamp(cab.c.slide / 4, 0, 1));
    }
    if (ride.leave && Math.abs(cab.c.speed) < 0.35) stepOut();
  }

  function move(dt) {
    if (line.on) return aboard(dt);
    if (mode === "match") return strike(dt);
    if (cab.on) return atTheWheel(dt);
    const [ix, iz] = wish();
    let len = Math.hypot(ix, iz);
    const wasX = seenX;
    const wasZ = seenZ;
    seenX = you.x;
    seenZ = you.z;
    let want = 0;
    let dir = you.yaw;
    if (len > 0.12) {
      if (flight >= 0) land();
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
    const nz = clamp(you.z + vz, -176.5, SOUTH);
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
    hero.update(dt, clock, you.speed, you.turn, { pockets: mode === "title", look: mode === "file" ? -0.08 : 0, rain: rain.u.amount.value, wind: calm.matches ? 0 : 0.6 + hour * 0.8, ...hold(dt) });
    shine();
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
      p.root.visible = Math.abs(p.z - eye.z) < 70 && hour < 0.7 && clear(p) && Math.hypot(p.x - eye.x, p.z - eye.z) > 3.4 && mode !== "match";
      if (p.root.visible) p.update(dt, Math.abs(p.v));
    }
    for (const t of traffic) {
      const [x, z] = place(t);
      const [ax, az] = place({ ...t, s: t.s + 7 });
      const room = cab.on ? 2 : 0;
      let wait = Math.hypot(ax + t.off - you.x, az - you.z) < 4.2 + room || Math.hypot((x + ax) / 2 + t.off - you.x, (z + az) / 2 - you.z) < 3.2 + room;
      // pull out round a taxi that somebody has left in the road
      const lane = t.dir > 0 ? 1.75 : -1.75;
      const ahead = (z - cab.c.z) * t.dir;
      const round = !cab.on && z > -146 && ahead > -6 && ahead < 15 && Math.abs(cab.c.x - lane) < 2.1;
      const past = cab.c.x - t.dir * 2.5; // where there is room to pass it
      const [bx0, bx1, bz0, bz1] = footprint(cab.c, t.box);
      const inWay = (x, z) => x > bx0 - 0.95 && x < bx1 + 0.95 && z > bz0 - 0.95 && z < bz1 + 0.95;
      // wait for whoever is coming the other way
      const met = round && ahead > 5 && traffic.some((o) => o.dir !== t.dir && Math.abs(o.root.position.x - past) < 2 && (z - o.root.position.z) * t.dir > 0 && (z - o.root.position.z) * t.dir < 26);
      if (met) wait = ahead < 11 || wait;
      t.off = damp(t.off, round && !met ? clamp(past - lane, -3.4, 3.4) : 0, 1.8, dt);
      if (!cab.on && !round && (inWay(ax + t.off, az) || inWay((x + ax) / 2 + t.off, (z + az) / 2))) {
        wait = true;
        // nobody comes back for it: it goes and parks itself
        if ((t.fed += dt) > 6) cab.put({ x: 4.02, z: -6, yaw: Math.PI });
      } else t.fed = 0;
      if (traffic.some((o) => o !== t && o.dir === t.dir && Math.hypot(o.root.position.x - ax, o.root.position.z - az) < 4.6)) wait = true;
      t.now = damp(t.now, wait ? 0 : t.v, wait ? 6 : 1.4, dt);
      t.s += t.now * dt;
      const [px, pz, yaw] = place(t);
      t.root.position.set(px + t.off, Math.sin(clock * 11 + t.s) * 0.004, pz);
      t.root.rotation.y = yaw;
      t.wheels.forEach((w) => (w.rotation.x += (t.now * dt) / 0.31));
      t.root.visible = Math.hypot(px - eye.x, pz - eye.z) < 110 && !line.on && mode !== "match" && !(cab.on && Math.hypot(px + t.off - eye.x, pz - eye.z) < 3) && (mode !== "file" || Math.abs(pz - current.look.z) > 7.5);
    }
  }

  function rank(dt) {
    if (cab.update(dt, clock, { calm: calm.matches, dark: 1 - hour, wet: rain.u.amount.value, braking: cab.on && ride.stop })) {
      changed();
      sfx.horn(true);
    }
    besideCab();
    cab.root.visible = mode === "title" || mode === "play" || mode === "tram" || (mode === "match" && cab.c.z > -153) || (mode === "file" && (Math.abs(cab.c.z - current.look.z) > 7.5 || Math.sign(cab.c.x) !== Math.sign(current.look.x)));
    if (!cab.on) return;
    const dial = $(".meter b");
    const v = String(Math.round(Math.abs(cab.c.speed) * 3.6));
    if (dial.textContent !== v) dial.textContent = v;
    const rides = w.fares.count(fares.done);
    const tally = $(".meter span");
    if (tally.textContent !== rides) tally.textContent = rides;
  }

  /* ---- passengers ---- */
  let said = { part: "", id: "", until: -1 };
  function tellRide() {
    const f = said.id && w.fares[said.id];
    const lines = { q: () => `<b>${lang === "fr" ? `«\u00a0${esc(f.q)}\u00a0»` : `“${esc(f.q)}”`}</b><span>${esc(w.fares.go(nameOf(fares.items.find((i) => i.id === said.id).to)))}</span>`, a: () => `<b>${esc(f.a)}</b><span>${fares.done === fares.items.length - 1 ? esc(w.fares.last) : ""}</span>`, done: () => `<b>${esc(w.fares.done)}</b>` };
    $(".talk").innerHTML = lines[said.part]?.() ?? "";
    root.classList.toggle("talking", Boolean(said.part));
    root.classList.toggle("gala", sparks.on || said.part === "done");
  }
  function say(part = "", id = "", seconds = 11) {
    said = { part, id, until: clock + seconds };
    tellRide();
  }
  const arrived = (i) => {
    cab.guest.visible = false;
    if (fares.done === fares.items.length) sparks.start(calm.matches ? 20 : 28);
    say("a", i.id);
    lead();
    sfx.find();
  };
  function rides(dt) {
    const news = fares.update(dt, clock, cab.c, {
      driving: cab.on && mode === "play" && !ride.leave,
      quiet: line.on, // no taxi to hail from the tram
      eye,
      calm: calm.matches,
      clear: (p) => mode !== "scope" && (mode !== "file" || Math.abs(p.z - current.look.z) > 7.5),
    });
    if (news?.type === "in") {
      cab.guest.visible = true;
      sfx.door();
      say("q", news.fare.id, 14);
      lead();
    } else if (news) {
      sfx.clunk();
      arrived(news.fare);
    }
    if (said.part && clock > said.until && mode === "play") said.part === "a" && fares.done === fares.items.length ? say("done", "", 9) : say();
    sparks.update(dt, { calm: calm.matches, height: H * Math.min(2, window.devicePixelRatio || 1), bang: () => sfx.bang(smooth(-60, -165, you.z) * 0.8 + 0.2) });
    gala = damp(gala, sparks.on ? 1 : 0, sparks.on ? 1.4 : 0.35, dt);
  }

  /* ---- camera ---- */
  let flight = -1; // 0 to 1 while the camera comes in over the roofs
  const land = () => {
    if (flight >= 0) zone = -1; // say where we are, now that there is somebody to read it
    flight = -1;
    root.classList.remove("arrive");
  };
  // through the telescope: over the water and round the mosque, always outside its walls
  function glide(dt, snap) {
    const s = STOPS[scope.stop];
    for (const [k, by] of [["ArrowLeft", -1], ["ArrowRight", 1]]) if (keys.has(k)) scope.yaw += by * dt * 0.7;
    for (const [k, by] of [["ArrowDown", -1], ["ArrowUp", 1]]) if (keys.has(k)) scope.up += by * dt * 26;
    if (!calm.matches && !drag) scope.yaw += dt * 0.012;
    const slim = cam.aspect < 0.9;
    const high = clamp(s.high + scope.up, 3, 96);
    scope.up = high - s.high;
    const turn = s.turn + scope.yaw;
    // the town stands along the coast to the west, so stay on this side of it
    const far = clearOf(Math.min(s.far * (slim ? 1.6 : 1), 210 - 72 * smooth(-0.1, 0.5, -Math.sin(turn))), high);
    if (!scope.at || snap || calm.matches) scope.at = { turn, far, high, ...(!scope.at && !snap && !calm.matches ? { turn: Math.atan2(eye.x - MINARET.x, eye.z - MINARET.z), far: Math.hypot(eye.x - MINARET.x, eye.z - MINARET.z), high: eye.y } : {}) };
    const p = scope.at;
    p.turn = damp(p.turn, turn, drag ? 6 : 1.5, dt);
    p.high = damp(p.high, high, drag ? 6 : 1.5, dt);
    p.far = damp(p.far, far, 1.5, dt);
    const safe = Math.max(p.far, clearOf(0, p.high));
    eye.set(MINARET.x + Math.sin(p.turn) * safe, p.high, MINARET.z + Math.cos(p.turn) * safe);
    // the words stand on the left, or underneath on a phone, so the building moves the other way
    const side = slim ? 0 : cam.aspect > 1.2 ? 0.2 : 0.1;
    wantAim.copy(MINARET).add(v3.fromArray(s.aim));
    const reach = eye.distanceTo(wantAim);
    wantAim.x -= Math.cos(p.turn) * reach * side;
    wantAim.z += Math.sin(p.turn) * reach * side;
    if (slim) wantAim.y -= reach * 0.2;
    aim.lerp(wantAim, snap || calm.matches ? 1 : 1 - Math.exp(-dt * 2.2));
    const f = slim ? 60 : 50;
    fov += (f - fov) * (snap ? 1 : 1 - Math.exp(-dt * 3));
    cam.position.copy(eye);
    cam.lookAt(aim);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    lens.blur = damp(lens.blur, 0, snap ? 60 : 3, snap ? 1 : dt);
    lens.shade = GRADES[grade].shade;
  }
  // up over the roofs, always above the middle of the street, where nothing stands in the way
  function soar(dt, snap) {
    const slim = cam.aspect < 0.9;
    const best = answer.answers.find((a) => a.at)?.at;
    const sway = calm.matches ? 0 : Math.sin(clock * 0.13) * 2.2;
    if (best) {
      // far enough back to see every door that answered, unless that would lose the best one
      const back = Math.min(Math.max(...answer.answers.filter((a) => a.at).map((a) => a.at.pos.z)) - best.pos.z, 34);
      wantEye.set(sway, 29 + back * 0.35 + (slim ? 6 : 0), best.pos.z + 48 + back + (slim ? 8 : 0));
      wantAim.set(best.pos.x * 0.55, slim ? 24 : 12, best.pos.z - 4);
    } else {
      wantEye.set(sway * 1.6, 60, 62);
      wantAim.set(0, slim ? 14 : 2, -62);
    }
    // the words stand on the left, or on top on a phone, so the street moves the other way
    if (!slim) wantAim.x -= wantEye.distanceTo(wantAim) * (cam.aspect > 1.2 ? 0.24 : 0.16);
    const t = snap || calm.matches ? 1 : 1 - Math.exp(-dt * 1.7);
    eye.lerp(wantEye, t);
    aim.lerp(wantAim, t);
    fov += ((slim ? 60 : 50) - fov) * (snap ? 1 : 1 - Math.exp(-dt * 3));
    cam.position.copy(eye);
    cam.lookAt(aim);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    lens.blur = damp(lens.blur, 0, snap ? 60 : 3, snap ? 1 : dt);
    lens.shade = GRADES[grade].shade;
  }
  const v3 = new THREE.Vector3();
  const wantEye = new THREE.Vector3();
  const wantAim = new THREE.Vector3();
  function shoot(dt, snap = false) {
    let k = 6;
    let f = 52;
    const slim = cam.aspect < 0.9;
    if (mode === "scope") return glide(dt, snap);
    if (mode === "ask") return soar(dt, snap);
    if (mode === "tram") return byTheWindow(dt, snap);
    if (mode === "match") return behindTheBall(dt, snap);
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
      wantAim.copy(c.look).addScaledVector(side, slim ? 0.1 : cam.aspect > 2.2 ? 2.9 : 1.4); // on a low, wide screen the file takes half
      wantAim.y = slim ? (c.item ? 0 : 0.35) : 1.86;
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
      if (c.door?.open > 0.45) {
        // the door is open: step up to the sill and look in
        const sway = Math.sin(clock * 0.16) * 0.1;
        wantEye.copy(c.sill).addScaledVector(c.out, slim ? 2.3 : 1.45).addScaledVector(side, slim ? 0 : 0.22 - sway);
        wantEye.y = c.sill.y + 1.62;
        wantAim.copy(c.sill).addScaledVector(c.out, -4).addScaledVector(side, slim ? 0 : cam.aspect > 2.2 ? 1.9 : 1.45);
        wantAim.y = c.sill.y + (slim ? -0.5 : 1.42);
        k = 1.5;
        f = slim ? 62 : 54;
      }
    } else if (cab.on) {
      // behind the taxi, swinging wide in the bends
      look.idle += dt;
      const v = Math.abs(cab.c.speed);
      if (look.idle > 0.9 && v > 0.6) {
        const d = you.yaw - Math.PI - look.yaw;
        look.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * (cab.c.speed < 0 ? 0.6 : 1.3 + v * 0.2)));
        look.pitch = damp(look.pitch, 0.13, 1, dt);
      }
      const run = calm.matches ? 0 : smooth(4, 15, v);
      const dist = (slim ? 8.4 : 6.5) + run * 1.3;
      const cp = Math.cos(look.pitch);
      const ex = you.x + Math.sin(look.yaw) * cp * dist;
      const ez = you.z + Math.cos(look.yaw) * cp * dist;
      const s = Math.max(0.5, seesThrough(you.x, you.z, ex, ez));
      wantEye.set(you.x + (ex - you.x) * s, Math.max(0.5, 1.95 + Math.sin(look.pitch) * dist), you.z + (ez - you.z) * s);
      wantAim.set(you.x - Math.sin(look.yaw) * 3.4, 1.5 - look.pitch * 0.6 + gala * 1.7, you.z - Math.cos(look.yaw) * 3.4); // up, when there is something to see
      f = 55 + run * 13;
      k = 11;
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
      const dist = (slim ? 5.2 : 4.7) + run * 0.7 - lit * 0.8;
      const aside = 0.5 + lit * (slim ? 0.05 : 0.4); // over the shoulder with the torch, to see what it shows
      const cp = Math.cos(look.pitch);
      const hx = you.x + Math.cos(look.yaw) * aside;
      const hz = you.z - Math.sin(look.yaw) * aside;
      wantAim.set(hx - Math.sin(look.yaw) * 1.4, you.y + 1.62 - look.pitch * 0.5, hz - Math.cos(look.yaw) * 1.4);
      const ex = hx + Math.sin(look.yaw) * cp * dist;
      const ez = hz + Math.cos(look.yaw) * cp * dist;
      const s = seesThrough(you.x, you.z, ex, ez);
      wantEye.set(you.x + (ex - you.x) * Math.max(0.28, s), you.y + 1.62 + Math.sin(look.pitch) * dist + 0.1 + lit * 0.3, you.z + (ez - you.z) * Math.max(0.28, s));
      wantEye.y = Math.max(0.35, wantEye.y);
      f = 54 + run * 7;
      k = 9;
    }
    const t = snap || calm.matches ? 1 : 1 - Math.exp(-dt * k);
    if (flight >= 0) {
      // over the roofs and down to the street
      flight = Math.min(1, flight + dt / 5);
      const e = flight * flight * (3 - 2 * flight);
      const a = (1 - e) * (1 - e);
      const b = 2 * e * (1 - e);
      const c = e * e;
      eye.set(5 * a + 2.4 * b + wantEye.x * c, 26 * a + 14 * b + wantEye.y * c, 70 * a + 26 * b + wantEye.z * c);
      const g = smooth(0.35, 1, flight);
      aim.set(wantAim.x * g, 7 + (wantAim.y - 7) * g, -46 + (wantAim.z + 46) * g);
      if (flight === 1) land();
    } else {
      eye.lerp(wantEye, t);
      aim.lerp(wantAim, t);
    }
    fov += (f - fov) * (snap ? 1 : 1 - Math.exp(-dt * 3));
    cam.position.copy(eye);
    if (mode === "play" && !calm.matches) {
      cam.position.y += Math.sin(clock * 1.3) * 0.012 + Math.sin(clock * 9.4) * 0.012 * smooth(3, 6, you.speed);
      cam.position.x += Math.sin(clock * 0.9) * 0.012;
    }
    cam.lookAt(aim);
    // film shots are shallow, the walk is sharp
    const soft = GRADES[grade].focus * (mode === "title" ? 0.4 : mode === "file" && current && !current.wide && !current.door ? 0.42 : 0);
    lens.blur = damp(lens.blur, soft, snap ? 60 : 3, snap ? 1 : dt);
    lens.focus = mode === "file" && current ? eye.distanceTo(current.item?.g.position ?? current.look) - 0.3 : Math.hypot(you.x - eye.x, you.z - eye.z, 1);
    lens.shade = GRADES[grade].shade;
    if (Math.abs(cam.fov - fov) > 0.02) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
  }

  /* ---- the hour, the lamps ---- */
  const fogN = new THREE.Color("#152833");
  const fogD = new THREE.Color("#9a5334");
  const hemiN = [new THREE.Color("#7fa3bd"), new THREE.Color("#26231f")];
  const hemiD = [new THREE.Color("#ffd2ae"), new THREE.Color("#5a5048")];
  const keyN = new THREE.Color("#b3cee6");
  const keyD = new THREE.Color("#ffb074");
  const flashC = new THREE.Color("#cfe6f2");
  const cues = { you, eye, storm: false, roof: false, calm: false, bell: () => sfx.bell(), cry: () => sfx.gulls() };
  let thunder = 0;
  const hear = (what) => mode === "play" && flight < 0 && sfx[what]();
  const order = world.lamps.map((p) => ({ p, d: 0 }));
  // set: the hour to use at once, for the pictures that shiny things reflect
  function lightUp(dt, set) {
    for (const m of mist) {
      const d = m.userData;
      const z = eye.z - 10 - ((((d.z + clock * d.v - eye.z) % 144) + 144) % 144) + 20;
      m.position.set(d.x + Math.sin(clock * 0.07 + d.z) * 2, m.scale.y * 0.4, z);
      m.material.opacity = d.o * (1 - hour) * smooth(5, 16, Math.abs(z - eye.z)) * (0.25 + 0.75 * Math.cos(look.yaw) ** 2);
      m.material.rotation = Math.sin(clock * 0.04 + d.z) * 0.06;
    }
    const z = mode === "title" ? 0 : you.z;
    hour = set ?? damp(hour, mode === "scope" ? scope.hour : mode === "ask" ? 0 : line.on ? smooth(-143.5, -151, z) * 0.92 : smooth(-138, -164, z) * (1 - gala), gala > 0.02 ? 0.7 : 1.2, dt);
    sky.u.hour.value = hour;
    sky.u.time.value = clock;
    sea.u.time.value = clock;
    scene.fog.color.lerpColors(fogN, fogD, hour);
    scene.fog.density = (0.0125 - hour * 0.0055) * (flight >= 0 ? 0.45 + 0.55 * smooth(0.3, 1, flight) : 1 - 0.62 * high);
    hemi.color.lerpColors(hemiN[0], hemiD[0], hour);
    hemi.groundColor.lerpColors(hemiN[1], hemiD[1], hour);
    hemi.intensity = 1.05;
    key.color.lerpColors(keyN, keyD, hour);
    key.intensity = 1.7 + hour * 1.5;
    // one soft flash, never while someone reads, never with reduced motion
    cues.roof = mode === "scope" && Boolean(STOPS[scope.stop].roof);
    cues.calm = calm.matches;
    cues.storm = !calm.matches && mode !== "file" && mode !== "scope" && mode !== "ask" && mode !== "tram" && mode !== "match" && !sight && $(".cases").hidden && $(".card").hidden && $(".trove").hidden;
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
    world.M.panes.emissiveIntensity = 1.25 - hour * 0.8;
    world.rooms.u.roomTime.value = clock;
    world.rooms.u.lit.value = 1 - hour * 0.85;
    carsWet(rain.u.amount.value);
    world.M.glow.color.setScalar(2.6 - hour * 1.1);
    for (const n of world.neons) n.mat.color.setScalar(n.base * (1 - hour * 0.45) * (n.flicker && Math.sin(clock * 37 + n.seed) + Math.sin(clock * 11.3 + n.seed * 2) > 2 - n.flicker * 2.4 ? 0.35 : 1));
    rain.u.time.value = clock;
    rain.u.cam.value.copy(eye);
    rain.u.amount.value = mode === "scope" ? 0 : (1 - smooth(0.05, 0.6, hour)) * (1 - smooth(0, 0.5, gala)); // it stays dry out there
    rain.mesh.visible = rain.u.amount.value > 0.02;
    mirror.u.time.value = clock;
    drops.u.time.value = clock;
    drops.u.cam.value.set(you.x, 0, you.z).lerp(eye, 0.3);
    drops.u.amount.value = rain.u.amount.value;
    drops.mesh.visible = rain.mesh.visible;
    mirror.u.rain.value = rain.u.amount.value;
    scene.environmentIntensity = 0.95 - hour * 0.3;
    bloom.strength = 0.42 - hour * 0.16;

    for (const o of order) o.d = Math.hypot(o.p.x - you.x, o.p.z - you.z);
    order.sort((a, b) => a.d - b.d);
    beams.forEach((l, i) => {
      const o = order[i];
      if (i === 2 && set === undefined && cab.on) {
        // or to the headlights
        l.angle = 0.5;
        l.penumbra = 0.85;
        l.color.set("#ffeccb");
        l.position.copy(cab.lamp);
        l.target.position.copy(cab.lamp).addScaledVector(cab.ray, 8);
        l.decay = 1.1;
        l.distance = 34;
        l.intensity = 210 * (1 - hour * 0.8);
        return;
      }
      l.distance = 17;
      const hand = i === 2 && set === undefined ? lit : 0; // the third lamp away lends its light to the torch
      l.angle = hand > 0.5 ? SPREAD : 1.08;
      l.penumbra = hand > 0.5 ? 0.6 : 0.75;
      l.color.set(hand > 0.5 ? "#fff0d2" : "#ffd592");
      if (hand > 0.5) {
        l.position.copy(lens3);
        l.target.position.copy(lens3).addScaledVector(ray, 6);
        l.decay = 1.2;
        l.intensity = 280 * (hand * 2 - 1);
        return;
      }
      l.decay = 1.7;
      l.position.copy(o.p);
      l.target.position.set(o.p.x, 0, o.p.z);
      l.intensity = 150 * dim * smooth(26, 13, o.d) * (i === 0 ? smooth(1.0, 1.25, order[1].d / Math.max(0.01, o.d)) * 0.35 + 0.65 : 1) * (1 - hand * 2);
    });
    back.position.set(you.x + (eye.x - you.x) * 0.55, you.y + 2.7, you.z + (eye.z - you.z) * 0.55);
    back.intensity = mode === "title" ? 2.2 : 3.4 * (1 - hour * 0.5);
    if (line.inside) {
      // the lamps in the ceiling of the tram
      back.position.set(0, 2.7, line.z - 1.6);
      back.intensity = 4.2;
    }
    rain.u.roof.value = line.inside ? 1 : 0;
    rain.u.lamps.value.forEach((v, i) => order[i] && v.copy(order[i].p));
    const by = spots.map((s) => [s, Math.hypot(s.light.x - you.x, s.light.z - you.z)]).sort((a, b) => a[1] - b[1]);
    fills.forEach((l, i) => {
      const inside = i ? 0 : (by[i][0].door?.open ?? 0);
      l.position.copy(by[i][0].light);
      if (inside) l.position.lerp(by[i][0].room, inside);
      // what is held up stands right under this light
      l.intensity = 10 * (1 - hour * 0.6) * smooth(17, 8, by[i][1]) * (1 - 0.72 * (by[i][0].item?.held ?? 0)) * (1 + inside);
    });
    for (const f of world.moving) f(clock, { x: you.x, z: you.z, calm: calm.matches, hear, flutter: () => sfx.wings(), ringing: mode !== "title" && (hour > 0.4 || seen.size === 8) });
  }

  /* ---- the tram ---- */
  const tour = { shot: 0, yaw: 0, turn: 0, tilt: 0, push: 0, lift: 0 };
  function boardTram() {
    if (mode === "title") begin();
    if (mode !== "play" || cab.on || line.on) return;
    finds.stow();
    land();
    current = null;
    route = [];
    after = null;
    keys.clear();
    stick.x = stick.y = 0;
    if (sight) setSight(false);
    clearTimeout(cutting);
    root.classList.add("dark-cut");
    cutting = setTimeout(() => {
      mode = "tram";
      root.dataset.mode = "tram";
      // nothing may be left standing on the rails
      if (cab.coming || Math.abs(cab.c.x) < 3) cab.put({ x: 4.02, z: -6, yaw: Math.PI });
      hero.root.visible = false;
      lit = 0;
      torch.shine(lens3, ray, 0);
      sfx.bell();
      if (calm.matches || grade === 0) takeSeat();
      else {
        line.phase = "come";
        tour.shot = 0;
        root.classList.add("arrive");
        aboard(0);
      }
      shoot(0.016, true);
      root.classList.remove("dark-cut");
    }, calm.matches ? 0 : 430);
  }
  function takeSeat() {
    coast.tram.leave();
    root.classList.remove("arrive");
    line.board();
    Object.assign(tour, { yaw: 0, turn: 0, tilt: 0, push: 0, lift: 0 });
    $(".tour").hidden = false;
    aboard(0);
    fillTour();
    $(".tour h2").focus({ preventScroll: true });
    sfx.doors();
  }
  // in place of walking: the line carries you
  function aboard(dt) {
    you.x = 0;
    if (line.phase === "come") {
      // from the kerb: it comes down the wet street and stops
      const was = tour.shot;
      tour.shot = Math.min(1, tour.shot + dt / 3.6);
      const nose = -5 + 34 * (1 - tour.shot) ** 2;
      you.z = -8;
      coast.tram.lend(nose);
      puss.root.visible = false;
      if (was < 1 && tour.shot === 1) cutTo(takeSeat);
      return;
    }
    const news = line.update(dt, clock, { calm: calm.matches });
    you.z = line.z;
    you.y = 0;
    puss.root.visible = true;
    puss.root.position.copy(line.seat).add(line.car.position);
    puss.root.rotation.y = 0.35; // it would rather watch you than the street
    puss.update(dt, clock, 0);
    Object.assign(kitty, { x: 1, z: you.z, speed: 0 });
    if (news === "stop" || news === "end") sfx.doors();
    if (news === "go") sfx.bell();
    if (news) fillTour();
    sfx.rails(line.v / 8, line.way);
  }
  const cutTo = (f) => {
    clearTimeout(cutting);
    root.classList.add("dark-cut");
    cutting = setTimeout(() => {
      f();
      shoot(0.016, true);
      root.classList.remove("dark-cut");
    }, calm.matches ? 0 : 430);
  };
  const stopName = (i) => (i === line.stops.length - 1 ? w.zones[7][0] : line.stops[i].id === "lab" ? w.names.lab : line.stops[i].id === "inpt" ? w.zones[0][0] : line.stops[i].id);
  // what is said at a stop comes from the same place as the files behind the doors
  function fillTour() {
    const { i, phase, stops, pass } = line;
    const still = phase !== "ride";
    const last = i === stops.length - 1;
    const first = w.zones[[0, 1, 2, 4, 5, 6, 7][i]][1];
    const t = $(".tour");
    t.setAttribute("aria-label", w.tram.title);
    t.dataset.phase = phase;
    const say = (q, text) => {
      const e = t.querySelector(q);
      if (e.textContent !== text) e.textContent = text;
    };
    say("h2", still ? stopName(i) : w.tram.to(stopName(i)));
    say(".when", still && last ? w.tram.end : first);
    say(".what", still && !last ? stopLine(stops[i].id, lang) : "");
    say(".by", pass ? (pass.look.x < 0 ? w.tram.left : w.tram.right)(nameOf(pass)) : "");
    t.querySelector("ol").innerHTML = stops.map((s, k) => `<li class="${k < i ? "past" : k === i ? "here" : ""}"><button type="button" data-stop="${k}" aria-label="${esc(stopName(k))}"${k === i ? ' aria-current="step"' : ""} title="${esc(stopName(k))}"><i></i><span>${esc(w.tram.short[k])}</span></button></li>`).join("");
    t.querySelector('[data-do="onward"]').textContent = phase === "end" ? w.answer : w.tram.next;
    const more = t.querySelector('[data-do="match"]');
    more.hidden = phase !== "end";
    more.textContent = w.match.act;
    t.querySelector('[data-do="alight"]').textContent = phase === "end" ? w.tram.again : still ? w.tram.off : w.tram.leave;
    line.write(still ? stopName(i) : w.tram.to(stopName(i)));
  }
  function rideTo(i) {
    cutTo(() => {
      line.jump(i, calm.matches);
      aboard(0);
      fillTour();
    });
  }
  function onward() {
    if (line.phase === "come") return cutTo(takeSeat); // no need to wait for it to stop
    if (!line.inside) return;
    if (line.phase === "end") return travel(line.stops.at(-1).spot);
    if (line.phase === "stop") {
      line.go();
      sfx.bell();
      return fillTour();
    }
    // already rolling: straight to the stop it is on its way to
    rideTo(line.i);
  }
  function alight() {
    if (!line.inside) return;
    if (line.phase === "end") return cutTo(takeSeat);
    const s = line.stops[line.i].spot;
    travel(line.phase === "stop" ? s : { ...s, pos: v3.set(s.pos.x, 0, clamp(line.z, -146, 8)).clone() }, line.phase === "stop");
  }
  // back on your feet; where you stand is up to the caller
  function stepDown() {
    line.leave();
    $(".tour").hidden = true;
    root.classList.remove("arrive");
    hero.root.visible = puss.root.visible = true;
    sfx.rails(0, 0);
  }
  function byTheWindow(dt, snap) {
    const slim = cam.aspect < 0.9;
    let f = slim ? 66 : 56;
    if (line.phase === "come") {
      eye.set(-3.1, 1.15 + tour.shot * 0.25, -15.5 - tour.shot * 0.6);
      const nose = -5 + 34 * (1 - tour.shot) ** 2;
      aim.set(0.1, 1.75, Math.min(nose, 6));
      f = slim ? 58 : 44;
      snap = true;
    } else {
      const { spot } = line.stops[line.i];
      const end = line.i === line.stops.length - 1;
      const gap = line.z - line.stops[line.i].z;
      const side = end ? 0 : Math.sign(spot.look.x);
      // ahead down the street, then round to whatever is outside
      const there = end ? 0 : Math.atan2(spot.look.x * 0.96, line.z - spot.look.z);
      const near = 1 - smooth(1.5, 11, gap);
      let yaw = side * 0.5;
      if (line.pass) yaw = Math.sign(line.pass.look.x) * clamp(Math.atan2(7.6, line.z - line.pass.look.z), 0.72, 1.3); // follow the window as it goes by
      yaw += (there - yaw) * near;
      const tilt = (spot.wide && near > 0.5 ? 0.09 : 0) - (slim ? 0.2 : 0.075);
      const k = snap || calm.matches ? 1 : 1 - Math.exp(-dt * 2.6);
      tour.yaw += (yaw - tour.yaw) * k;
      tour.tilt += (tilt - tour.tilt) * k;
      // a look round by hand, which fades when it is let go
      look.idle += dt;
      for (const [q, by] of [["ArrowLeft", -1], ["ArrowRight", 1]]) if (keys.has(q)) (tour.push += by * dt * 1.4), (look.idle = 0);
      tour.push = clamp(tour.push, -2.6, 2.6);
      if (!drag && look.idle > 2.5) {
        tour.push = damp(tour.push, 0, 1.6, dt);
        tour.lift = damp(tour.lift, 0, 1.6, dt);
      }
      const a = tour.yaw + tour.push;
      const e = tour.tilt + tour.lift;
      const sway = calm.matches ? 0 : line.v / 8;
      eye.set(-Math.sin(a) * 0.34 + Math.sin(clock * 1.7) * 0.012 * sway, 1.96 + Math.sin(clock * 6.3) * 0.005 * sway, line.z);
      aim.set(eye.x + Math.sin(a) * Math.cos(e) * 5, eye.y + Math.sin(e) * 5, eye.z - Math.cos(a) * Math.cos(e) * 5);
    }
    fov += (f - fov) * (snap ? 1 : 1 - Math.exp(-dt * 3));
    cam.position.copy(eye);
    cam.lookAt(aim);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    lens.blur = damp(lens.blur, 0, snap ? 60 : 3, snap ? 1 : dt);
    lens.shade = GRADES[grade].shade;
  }

  /* ---- penalties by the sea ---- */
  const ROUND = 10;
  const score = { shots: [], saves: 0, all: 0, open: false };
  function playMatch() {
    if (cab.on || !["play", "file", "tram"].includes(mode) || (mode === "tram" && line.phase !== "end")) return;
    finds.stow();
    land();
    if (!$(".cases").hidden) list(false);
    if (sight) setSight(false);
    route = [];
    after = null;
    keys.clear();
    stick.x = stick.y = 0;
    clearTimeout(cutting);
    root.classList.add("dark-cut");
    cutting = setTimeout(() => {
      if (line.on) stepDown();
      $(".file").hidden = $(".hold").hidden = true;
      current = null;
      mode = "match";
      root.dataset.mode = "match";
      coast.tram.leave();
      coast.tram.t.lent = true; // it waits up the line until the game is over
      if (cab.coming || cab.c.z < -153) cab.put({ x: 4.02, z: -6, yaw: Math.PI });
      torch.shine(lens3, ray, 0);
      lit = 0;
      hour = 0.96;
      score.shots = [];
      pitch.ready();
      Object.assign(you, { ...pitch.you, yaw: Math.PI, turn: 0 });
      $(".match").hidden = false;
      strike(0);
      shoot(0.016, true);
      fillMatch();
      root.classList.remove("dark-cut");
      $(".match h2").focus({ preventScroll: true });
    }, calm.matches ? 0 : 430);
  }
  function endMatch() {
    $(".match").hidden = true;
    pitch.ready();
    coast.tram.leave();
    Object.assign(you, { x: GOAL.x + 0.8, z: -167.6, speed: 0 });
    kitty.x = you.x + 0.9;
    kitty.z = you.z + 0.4;
  }
  function nextRound(fresh) {
    if (fresh) {
      brain.forget();
      score.saves = score.all = 0;
    }
    score.shots = [];
    pitch.ready();
    fillMatch();
    $(".match h2").focus({ preventScroll: true });
  }
  function kickAt(zone) {
    if (mode !== "match" || score.shots.length >= ROUND) return;
    if (pitch.phase === "after") settle(); // no need to wait for the ball to stop
    // the keeper makes up its mind before it can know
    if (pitch.shoot(zone, brain.dive())) fillMatch();
  }
  function settle() {
    pitch.ready();
    fillMatch();
  }
  function peek() {
    score.open = !score.open;
    fillMatch();
  }
  function strike(dt) {
    const news = pitch.update(dt, clock, calm.matches);
    you.x = pitch.you.x;
    you.z = pitch.you.z;
    you.y = you.z > -166 ? 0 : damp(you.y, KERB, 18, dt);
    you.yaw = Math.PI;
    you.speed = pitch.you.speed;
    hero.root.position.set(you.x, you.y, you.z);
    hero.root.rotation.y = you.yaw;
    hero.update(dt, clock, you.speed, 0, { kick: pitch.kick, look: 0.05, turn: 0, rain: 0, wind: calm.matches ? 0 : 1.2 });
    puss.root.position.set(GOAL.x + 3.5, KERB, -170.2); // the linesman
    puss.root.rotation.y = -1.9;
    puss.update(dt, clock, 0);
    if (!news) return;
    if (news === "kick" || news === "save" || news === "goal") sfx.ball(news);
    if (news === "save" || news === "goal") {
      brain.learn(pitch.shot);
      score.shots.push(news);
      score.all++;
      if (news === "save") score.saves++;
      fillMatch();
      if (score.shots.length === ROUND) {
        sfx.stamp();
        if (document.activeElement?.dataset.zone) $(".match h2").focus({ preventScroll: true });
      }
    }
    if (news === "over" && score.shots.length < ROUND) settle();
  }
  function fillMatch() {
    const t = $(".match");
    const m = w.match;
    const { shots } = score;
    const end = shots.length >= ROUND;
    const busy = pitch.phase === "run" || pitch.phase === "fly";
    const goals = shots.filter((s) => s === "goal").length;
    t.setAttribute("aria-label", m.title);
    t.classList.toggle("open", score.open);
    t.classList.toggle("busy", busy);
    t.classList.toggle("after", pitch.phase === "after");
    t.classList.toggle("end", end);
    const say = (q, text) => {
      const e = t.querySelector(q);
      if (e.textContent !== text) e.textContent = text;
    };
    say("h2", shots.length ? m.score(goals, shots.length - goals) : m.title);
    say(".told", busy ? "" : end ? m.sum(score.saves, score.all) : shots.length ? (pitch.saved ? m.saved(m.zones[pitch.dive]) : m.goal(m.zones[pitch.dive])) : brain.shots ? m.remembers : m.start);
    const share = brain.expects();
    const top = Math.max(...share);
    const sure = top - 1 / CORNERS > 0.02;
    say(".mind", end ? m.how : score.open ? (sure ? m.expects(m.zones[share.indexOf(top)], Math.round(top * 100)) : m.blank) : "");
    t.querySelectorAll("[data-zone]").forEach((b, a) => {
      const p = Math.round(share[a] * 100);
      b.style.setProperty("--p", share[a].toFixed(3));
      b.firstChild.textContent = score.open ? `${p}${lang === "fr" ? "\u202f" : ""}%` : "";
      b.setAttribute("aria-label", score.open ? `${m.zones[a]}, ${m.chance(p)}` : m.zones[a]);
      b.setAttribute("aria-disabled", String(busy || end));
    });
    t.querySelector(".pips").innerHTML = Array.from({ length: ROUND }, (_, i) => `<li class="${{ goal: "in", save: "out" }[shots[i]] ?? ""}"><span>${shots[i] ? m[shots[i] === "save" ? "asSave" : "asGoal"] : ""}</span></li>`).join("");
    for (const [name, text, on] of [["again", m.again, end], ["fresh", m.fresh, end], ["study", m.study, end], ["peek", score.open ? m.hide : m.show, !end], ["close", w.back, true]]) {
      const b = t.querySelector(`[data-do="${name}"]`);
      b.textContent = text;
      b.hidden = !on;
    }
    t.querySelector(".peek").setAttribute("aria-pressed", String(score.open));
  }
  function behindTheBall(dt, snap) {
    const box = $(".match .panel");
    // the part of the picture that the words leave free: above them, or beside them on a low, wide screen
    const aside = box.offsetWidth < W * 0.8 ? box.offsetWidth / W : 0;
    const free = aside ? 1 : clamp(1 - box.offsetHeight / Math.max(1, H), 0.35, 1);
    const far = 15.2;
    const slim = cam.aspect < 0.9;
    const way = slim ? 1.15 : 2; // a step to the right, so that nobody stands in front of the goal
    // what has to fit above the words, as slopes: the ball at the bottom, the goal and some sky above it
    const low = -0.285;
    const tall = Math.max((GOAL.wide + 0.9) / far / cam.aspect / (1 - aside), 0.39 / free);
    const chase = !calm.matches && (pitch.phase === "fly" || (pitch.phase === "after" && pitch.t < 1.1)) ? 1 : 0;
    pitch.still = snap ? chase : damp(pitch.still, chase, 2.4, dt);
    const near = pitch.still;
    eye.set(GOAL.x + way, 2.35, GOAL.z + far);
    const mid = low + tall * (free - 0.5);
    aim.set(GOAL.x - (slim ? 0.02 : aside ? (aside / 2) * tall * cam.aspect * far : 0.35) + (pitch.ball.position.x - GOAL.x) * near * 0.16, eye.y + mid * far, GOAL.z);
    fov = (Math.atan((tall * (1 - near * 0.08)) / 2) * 360) / Math.PI;
    cam.position.copy(eye);
    cam.lookAt(aim);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    lens.blur = damp(lens.blur, 0, snap ? 60 : 3, snap ? 1 : dt);
    lens.shade = GRADES[grade].shade;
    // the six buttons lie over the six parts of the goal
    if (near < 0.02 || snap)
      $(".match").querySelectorAll("[data-zone]").forEach((b, a) => {
        const z = zoneAt(a);
        const [p, q] = [v.set(z.x - z.w, z.y + z.h, GOAL.z).project(cam).clone(), v3.set(z.x + z.w, z.y - z.h, GOAL.z).project(cam)];
        const at = [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H, ((q.x - p.x) / 2) * W, ((p.y - q.y) / 2) * H].map((n) => n.toFixed(1)).join("px ");
        if (b.dataset.at === at) return;
        b.dataset.at = at;
        const [x0, y0, bw, bh] = at.split("px ");
        b.style.cssText = `--p:${b.style.getPropertyValue("--p")};left:${x0}px;top:${y0}px;width:${bw}px;height:${bh}px`;
      });
  }

  /* ---- on screen ---- */
  const radar = $(".radar").getContext("2d");
  const FRAME = outline(83);
  const BLIP = outline(1.7);
  const v = new THREE.Vector3();
  function hud(dt) {
    if (mode === "title") return;
    near = mode === "play" ? [...spots, ...finds.items.filter((i) => i.taken < 0)].filter((s) => Math.hypot(s.pos.x - you.x, s.pos.z - you.z) < (s.kind === "phone" ? 3 : 2.4)).sort((a, b) => a.pos.distanceTo(hero.root.position) - b.pos.distanceTo(hero.root.position))[0] ?? null : null;
    if (cab.on) near = mode === "play" ? { id: "out", kind: "out", to: spots.map((s) => [s, Math.hypot(s.pos.x - you.x, s.pos.z - you.z)]).filter(([, d]) => d < 9).sort((a, b) => a[1] - b[1])[0]?.[0] ?? null } : null;
    else if (!near && mode === "play" && !cab.coming && Math.hypot(cab.c.x - you.x, cab.c.z - you.z) < 5.8) near = ride.spot;
    if (mode === "play" && !cab.on && (!near || near === ride.spot) && Math.hypot(line.spot.pos.x - you.x, line.spot.pos.z - you.z) < 2.1) near = line.spot;
    if (mode === "play" && !cab.on && !near && Math.hypot(pitch.spot.pos.x - you.x, pitch.spot.pos.z - you.z) < 3) near = pitch.spot;
    if (!near && mode === "play" && !cab.on && !cab.coming && !fares.aboard) near = fares.waiting().find((i) => Math.hypot(i.x - you.x, i.z - you.z) < 2.2) ?? null;
    const act = $(".act");
    act.classList.toggle("show", Boolean(near) && !route.length && !(cab.on && !touch && !near.to && Math.abs(cab.c.speed) > 2));
    if (near?.kind === "out" && act.dataset.id !== `out:${near.to?.id}`) {
      act.dataset.id = `out:${near.to?.id}`;
      act.querySelector("span").textContent = near.to ? w.cab.outAt(nameOf(near.to)) : w.cab.out;
    } else if (near?.kind === "cab" && act.dataset.id !== "cab") {
      act.dataset.id = "cab";
      act.querySelector("span").textContent = w.cab.drive;
    }
    if (near && near.kind !== "out" && act.dataset.id !== near.id) {
      act.dataset.id = near.id;
      act.querySelector("span").textContent = near.kind === "case" ? w.openCase(nameOf(near)) : near.kind === "fare" ? w.fares.wave : near.kind === "tram" ? w.tram.menu : near.kind === "goal" ? w.match.act : near.kind === "phone" ? w.answer : near.kind === "scope" ? w.scope.look : near.kind === "find" ? w.pickUp(w.finds[near.id].name) : w.lookInside(nameOf(near));
    }
    const p = $(".pin");
    v.copy(goal.look).setY(goal.kind === "phone" ? 3.5 : 4);
    const far = Math.hypot(goal.pos.x - you.x, goal.pos.z - you.z);
    v.project(cam);
    const show = mode === "play" && v.z < 1 && Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.96 && far > 3;
    p.style.opacity = show ? 1 : 0;
    if (show) {
      let px = ((v.x + 1) / 2) * W;
      let py = ((1 - v.y) / 2) * H;
      // under the goal, not over its words
      const [gx, gy, gw, gh] = keepClear[0] ?? [0, 0, 0, 0];
      if (px - 26 < gx + gw && px + 26 > gx && py + 40 > gy && py - 18 < gy + gh) py = gy + gh + 22;
      // step aside for the compass and the buttons under it
      for (const [x, y, wide, high] of keepClear.slice(1, 3)) if (px + 26 > x && px - 26 < x + wide && py + 40 > y && py - 14 < y + high) px = x - 26;
      p.style.transform = `translate(${px}px,${py}px)`;
    }
    p.lastElementChild.textContent = `${Math.round(far)} m`;
    const g = radar;
    const R = 88;
    g.clearRect(0, 0, 176, 176);
    g.save();
    g.beginPath();
    for (const [x, y] of FRAME) g.lineTo(R + x, R + y);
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
    g.fillStyle = "#28423f";
    g.fillRect(-36, EDGE, 28, 47);
    g.strokeStyle = "#c98a3c";
    g.lineWidth = 0.9;
    g.beginPath();
    g.arc(GLOBE.x, GLOBE.z, GLOBE.well, 0, 7);
    g.stroke();
    g.fillStyle = "#f6e7c4";
    g.fillRect(TOWER.x - 2, TOWER.z - 2, 4, 4);
    for (const s of spots) {
      const c = s.kind === "case";
      g.fillStyle = s === goal ? "#ffd21f" : c ? (seen.has(s.id) ? "#7fae9b" : "#f6e7c4") : s.kind === "phone" ? "#ff6b57" : "#7a938c";
      g.beginPath();
      g.arc(s.pos.x, s.pos.z, c || s === goal ? 1.9 : 1.2, 0, 7);
      g.fill();
    }
    if (!fares.aboard)
      for (const i of fares.waiting()) {
        g.fillStyle = "#ff9c3d";
        g.beginPath();
        for (const [x, y] of BLIP) g.lineTo(i.x + x * 1.15, i.z + y * 1.15);
        g.fill();
      }
    // souvenirs show up once you are close
    g.fillStyle = "#58d6c0";
    for (const i of finds.items) {
      if (i.taken >= 0 || Math.abs(i.home.z - you.z) > 26) continue;
      g.beginPath();
      for (const [x, y] of BLIP) g.lineTo(i.home.x + x, i.home.z + y);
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
    // a brass star round the map, with a bead in every corner
    for (const [colour, wide] of [["#5a3d12", 9], ["#d9a13a", 5], ["#ffe3a0", 1.4]]) {
      g.strokeStyle = colour;
      g.lineWidth = wide;
      g.beginPath();
      for (const [x, y] of FRAME) g.lineTo(R + x, R + y);
      g.closePath();
      g.stroke();
    }
    // the passage is off the street and the souk has one pavement to itself, so they have their own names
    const here = you.z > ZONES[0][0] ? ZONES.length + 2 : you.x < -9.4 && Math.abs(you.z + 80) < 2 ? ZONES.length : you.x < -5.2 && you.z < -129 && you.z > -148 ? ZONES.length + 1 : ZONES.findIndex(([a, b]) => you.z <= a && you.z > b);
    if (here >= 0 && here !== zone && flight < 0) {
      zone = here;
      zoneTimer = 5.2;
      nameZone();
    }
    zoneTimer -= dt;
    $(".place").classList.toggle("show", zoneTimer > 0 && mode === "play");
  }
  // the numbers that float in front of the columns
  function tops() {
    const on = mode === "ask";
    const wall = on && cam.aspect >= 0.9 ? $(".ask").offsetLeft + $(".ask").offsetWidth : 0;
    const taken = [];
    [...$(".tops").children].forEach((e, i) => {
      const b = beacons.items[i];
      let show = on && b.g.visible && !b.leaving;
      if (show) {
        v.set(b.g.position.x, Math.min(b.top, 8 + i * 4.5), b.g.position.z).project(cam);
        let px = ((v.x + 1) / 2) * W;
        const py = Math.max(wall ? 34 : $(".ask").offsetTop + $(".ask").offsetHeight + 30, ((1 - v.y) / 2) * H);
        // neighbours on the street stand side by side on the screen
        for (const [x, y] of taken) if (Math.abs(px - x) < 42 && Math.abs(py - y) < 42) px = x + (px < x ? -42 : 42);
        show = v.z < 1 && px > wall + 22 && px < W - 22 && py < H - 30;
        if (show) {
          taken.push([px, py]);
          e.style.transform = `translate(${px}px,${py}px)`;
        }
      }
      e.classList.toggle("show", show);
    });
  }
  function lead() {
    // a passenger comes first; then the last one, who is waiting back at the start
    const last = cab.on && fares.waiting().find((i) => i.last);
    goal = fares.aboard?.to ?? (last || nextCase());
    const fare = Boolean(fares.aboard || last);
    $(".goal .what").textContent = goal === last ? w.fares.last : goal.kind === "phone" && !fare ? w.goalPhone : nameOf(goal);
    $(".goal small").textContent = fares.aboard ? w.fares.lead : goal.kind === "phone" || fare ? w.leadPhone : w.lead;
    $(".count").textContent = w.opened(seen.size);
    const laid = ORDER.map((id) => seen.has(id));
    $(".goal .tiles").innerHTML = starSVG(laid, fare ? -1 : ORDER.indexOf(goal.id));
    world.progress(laid, bag.size);
  }
  function nameZone() {
    const [name, about] = [...w.zones, w.passage, w.souk, [w.square[0], w.square[1](clockAt().text)]][zone];
    $(".place strong").textContent = name;
    $(".place span").textContent = about;
    const [street, arabic] = STREETS[ZONE_STREETS[zone]];
    $(".place b").textContent = street;
    $(".place bdi").textContent = arabic ?? "";
  }
  // the parts that are only words
  function label() {
    $(".front h1").textContent = copy[lang].heroTitle;
    $(".intro").textContent = copy[lang].heroIntro;
    $('.menu [data-do="start"]').textContent = w.start;
    $('.menu [data-do="list"]').textContent = w.list;
    $('.menu [data-do="ask"]').textContent = w.ask.menu;
    $('.menu [data-do="tram"]').textContent = w.tram.menu;
    if (line.inside) fillTour();
    fillMatch();
    for (const [name, key, full] of [["query", "ask", w.ask.title], ["open-list", "board", w.list], ["bag", "bag", w.bag], ["torch", "torch", w.torch], ["sense", "sight", w.sight], ["snap", "card", w.card], ["hail", "taxi", w.cab.call]]) {
      const b = $(`.${name}`);
      b.querySelector("span").textContent = b.title = w.belt[key];
      b.title = full;
      // the full name starts with the word on the button
      b.setAttribute("aria-label", full.toLowerCase().includes(w.belt[key].toLowerCase()) ? full : `${w.belt[key]}: ${full}`);
    }
    $(".keys").innerHTML = w.keys;
    $(".run").textContent = cab.on ? w.cab.horn : w.run;
    $(".helm").innerHTML = cab.on ? `${touch ? w.cab.touch : `${w.cab.help}.`}${fares.done ? "" : ` <span>${w.fares.how}</span>`}` : "";
    tellRide();
    $(".caption").textContent = sight ? w.sightNote : "";
    $(".card").setAttribute("aria-label", w.cardTitle);
    $(".trove").setAttribute("aria-label", w.bag);
    tellFind();
    $(".hint").textContent = w.slow;
    $(".file").setAttribute("aria-label", w.panel);
    $(".cases").setAttribute("aria-label", w.list);
    renderer.domElement.setAttribute("aria-label", w.canvas);
    delete $(".act").dataset.id;
    fillScope();
    fillAsk();
    if (zone >= 0) nameZone();
    lead();
  }

  /* ---- the object in the window: pick it up, turn it over ---- */
  let read = null; // whether the label on the back is in view
  function turnBy(yaw, pitch = 0) {
    const i = current?.item;
    if (!i) return;
    i.wantYaw += yaw;
    i.wantPitch = clamp(i.wantPitch + pitch, -0.6, 0.6);
    i.touched = true;
  }
  const flip = () => {
    const i = current?.item;
    if (!i) return;
    // always end square to the visitor, front or back
    i.wantYaw = (Math.round(i.wantYaw / Math.PI) + 1) * Math.PI;
    i.wantPitch = 0;
    i.touched = true;
    sfx.clunk();
  };
  function handle(dt) {
    for (const s of spots) {
      if (s.door) {
        // ajar when you come close, wide open while you look in
        const want = mode === "file" && current === s ? 1 : mode === "play" && near === s ? 0.09 : 0;
        if (want > 0.5 && s.door.want < 0.5) sfx.door();
        s.door.want = want;
        const k = calm.matches ? want : damp(s.door.open, want, want > 0.5 ? 2 : 3.4, dt);
        if (k > 0.002 || s.door.open) s.door.set(k > 0.002 ? k : 0, calm.matches ? 3 : clock, 1 - hour * 0.8);
      }
      const i = s.item;
      if (!i) continue;
      const on = mode === "file" && current === s;
      if (!on && i.held < 0.001) continue;
      if (!on) {
        // back in the window the short way round
        i.wantYaw = Math.round(i.wantYaw / (Math.PI * 2)) * Math.PI * 2;
        i.wantPitch = 0;
        i.touched = false;
      }
      const ease = (a, b, k) => damp(a, b, k, calm.matches ? 9 : dt);
      i.held = ease(i.held, on ? 1 : 0, on ? 2.6 : 5);
      if (!on && i.held < 0.001) {
        i.held = i.yaw = i.pitch = i.wantYaw = 0;
      }
      i.yaw = ease(i.yaw, i.wantYaw, 7);
      i.pitch = ease(i.pitch, i.wantPitch, 7);
      const e = smooth(0, 1, i.held);
      const slim = cam.aspect < 0.9;
      i.g.position.copy(i.home).addScaledVector(i.out, e * (slim ? 1.5 : 1.95));
      i.g.position.x += i.out.z * e * 0.33;
      i.g.position.z -= i.out.x * e * 0.33;
      i.g.position.y += e * 0.12;
      i.g.scale.setScalar(1 - e * 0.26);
      i.turn.rotation.set(i.pitch, i.yaw + (i.touched || calm.matches ? 0 : Math.sin(clock * 0.6) * 0.16 * e), 0);
      if (!on) continue;
      // which way the visitor sees it, whatever side they stand on
      const back = Math.cos(i.yaw) < -0.45;
      if (back !== read) {
        read = back;
        holdText();
      }
    }
  }
  function holdText() {
    $(".hold span").textContent = w.flip;
    $(".hold p").textContent = !current?.item ? (w.rooms[current?.id] ?? "") : read ? w.onBack(toolsOf(current.id).join(", ")) : w.turn;
  }

  /* ---- ask the city ---- */
  function fillAsk() {
    const f = $(".ask");
    const input = f.querySelector("input");
    f.setAttribute("aria-label", w.ask.title);
    f.querySelector("h2").textContent = w.ask.title;
    f.querySelector('header [data-do="close"]').textContent = w.back;
    input.placeholder = w.ask.hint;
    input.setAttribute("aria-label", w.ask.hint);
    f.querySelector(".about").textContent = w.ask.about(search.size);
    f.querySelector(".tries").innerHTML = w.ask.tries.map((t) => `<button type="button" data-ask="${esc(t)}">${esc(t)}</button>`).join("");
    fillAnswers();
  }
  function fillAnswers() {
    const f = $(".ask");
    const { asked, answers, total } = answer;
    const blank = !asked.length;
    f.dataset.state = blank ? "blank" : answers.length ? "found" : "none";
    f.querySelector(".tally").textContent = blank ? "" : answers.length ? w.ask.tally(total, answers.length) : w.ask.none;
    const most = Math.max(...asked.map((a) => a.weight), 0.01);
    f.querySelector(".why").innerHTML = answers.length ? `<span>${w.ask.why}</span> ${asked.map((a) => `<span class="word ${a.how}" title="${esc(w.ask[{ none: "not", near: "near" }[a.how] ?? "exact"])}">${esc(a.word)}<i style="--much:${(a.weight / most).toFixed(2)}"></i></span>`).join(" ")}` : "";
    const quote = (text, found) => pieces(text, found).map(([t, on]) => (on ? `<mark>${esc(t)}</mark>` : esc(t))).join("");
    const doors = answers.filter((a) => a.at);
    f.querySelector("ol").innerHTML = answers
      .map((a, i) => {
        const name = a.at ? nameOf(a.at) : w.ask.page[a.anchor];
        const go = a.at ? `<button type="button" data-visit="${i}" aria-label="${esc(`${w.guide}: ${name}`)}">${w.guide}</button>` : `<a href="#${a.anchor}">${w.ask.below}</a>`;
        return `<li${a.at ? ` style="--c:${COLOURS[doors.indexOf(a)]}"` : ' class="off"'}><b>${quote(name, a.found)}</b><p>${quote(a.text[lang], a.found)}</p>${go}</li>`;
      })
      .join("");
  }
  function askCity(question, typing = false) {
    const r = search.ask(question, { typing });
    answer = { ...r, answers: r.answers.map((a) => ({ ...a, at: spots.find((s) => s.id === a.spot) ?? null })) };
    beacons.show(answer.answers.map((a) => a.at && { spot: a.at, share: a.share }).filter(Boolean));
    fillAnswers();
    $(".ask").scrollTop = 0;
    if (!typing && answer.answers.length) sfx.find();
  }
  function rise() {
    if (mode === "title") begin();
    if (mode !== "play") return;
    finds.stow();
    land();
    current = null;
    route = [];
    after = null;
    keys.clear();
    stick.x = stick.y = 0;
    if (sight) setSight(false);
    mode = "ask";
    root.dataset.mode = "ask";
    const f = $(".ask");
    f.hidden = false;
    askCity(f.querySelector("input").value, true);
    sfx.paper();
    // on a phone the keyboard would hide the view, so it waits for a tap
    f.querySelector(touch ? "h2" : "input").focus({ preventScroll: true });
    if (!touch) f.querySelector("input").select();
  }
  function comeDown() {
    $(".ask").hidden = true;
    beacons.show([]);
  }
  $(".ask").addEventListener("submit", (e) => {
    e.preventDefault();
    askCity($(".ask input").value);
    if (touch) $(".ask input").blur();
  });
  $(".ask input").addEventListener("input", (e) => askCity(e.target.value, true));
  // the words that were asked for, picked out in the file
  function pickOut() {
    if (!marked || marked.at !== current) return;
    const walk = document.createTreeWalker($(".file .in"), NodeFilter.SHOW_TEXT, (n) => (n.parentElement.closest("button, svg, figure, a") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
    const nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    for (const n of nodes) {
      const parts = pieces(n.data, marked.found);
      if (!parts.some(([, on]) => on)) continue;
      n.replaceWith(...parts.map(([t, on]) => (on ? Object.assign(document.createElement("mark"), { textContent: t }) : t)));
    }
  }

  /* ---- opening a case ---- */
  function fill() {
    const project = projects.find((p) => p.id === current.id);
    const card = project
      ? `<figure>${picture(project.id, lang)}</figure>${caseHTML(project, lang, isShared, w.shared)}`
      : { inpt: schoolHTML, lab: researchHTML, phone: contactHTML }[current.id]?.(lang) ?? jobHTML(current.id, lang);
    const next = current.kind === "phone" ? "" : `<button type="button" class="hot" data-do="next">${nextCase().kind === "phone" ? w.last : w.next}</button>`;
    $(".file .in").innerHTML = `${card}<div class="row"><button type="button" data-do="close">${w.back}</button>${next}</div>`;
    // the research in the lab has a small game to go with it
    if (current.id === "lab") $(".file .in .row").insertAdjacentHTML("beforebegin", `<p class="toy">${esc(w.match.toy)} <button type="button" data-do="match">${esc(w.match.act)}</button></p>`);
    pickOut();
  }
  function open(s) {
    if (s.kind === "find") return pick(s);
    if (s.kind === "scope") return lookOut();
    if (s.kind === "cab") return Math.hypot(s.pos.x - you.x, s.pos.z - you.z) < 2.6 ? getIn() : walkTo(s);
    if (s.kind === "out") return getOut(s.to);
    if (s.kind === "fare") return taxi();
    if (s.kind === "tram") return boardTram();
    if (s.kind === "goal") return playMatch();
    finds.stow();
    land();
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
    read = false;
    $(".hold").hidden = !s.item && !s.door;
    $(".hold button").hidden = !s.item;
    holdText();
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
    if (mode === "tram") return line.phase === "come" ? onward() : line.phase === "end" ? travel(line.stops.at(-1).spot, false) : alight();
    if (mode === "scope" || mode === "ask" || mode === "match") return lookBack();
    if (mode !== "file") return;
    $(".file").hidden = $(".hold").hidden = true;
    mode = "play";
    root.dataset.mode = "play";
    const o = current.out;
    look.yaw = Math.atan2(o.x, o.z) + (o.x > 0 ? -0.9 : 0.9);
    look.idle = 0;
    current = null;
    renderer.domElement.focus({ preventScroll: true });
  }
  let cutting = 0;

  /* ---- the telescope on the sea wall ---- */
  function fillScope() {
    const [name, about] = w.scope.stops[scope.stop];
    const c = $(".scope");
    c.setAttribute("aria-label", w.names.mosque);
    c.querySelector("h2").textContent = name;
    c.querySelector("bdi").textContent = scope.stop ? "" : w.scope.arabic;
    c.querySelector(".about").textContent = about;
    c.querySelector(".turn").textContent = touch ? w.scope.drag : w.scope.turn;
    c.querySelector('[data-do="stop"] i').textContent = `${scope.stop + 1}/${STOPS.length}`;
    c.querySelector('[data-do="stop"] span').textContent = scope.stop === STOPS.length - 1 ? w.scope.again : w.scope.next;
    c.querySelector('[data-do="hours"]').textContent = scope.hour ? w.scope.night : w.scope.dawn;
    c.querySelector('[data-do="close"]').textContent = w.scope.back;
  }
  function goStop(i) {
    scope.stop = i % STOPS.length;
    scope.hour = STOPS[scope.stop].hour;
    // the short way round from wherever the visitor has turned to
    if (scope.at) scope.at.turn -= Math.round((scope.at.turn - STOPS[scope.stop].turn) / (Math.PI * 2)) * Math.PI * 2;
    scope.yaw = scope.up = 0;
    fillScope();
  }
  function lookOut() {
    finds.stow();
    land();
    current = null;
    route = [];
    after = null;
    keys.clear();
    stick.x = stick.y = 0;
    you.yaw = Math.atan2(MINARET.x - you.x, MINARET.z - you.z);
    if (sight) setSight(false);
    mode = "scope";
    root.dataset.mode = "scope";
    scope.at = null;
    goStop(0);
    $(".scope").hidden = false;
    sfx.clunk();
    $(".scope h2").focus({ preventScroll: true });
  }
  // a cut to black, and back beside the telescope
  function lookBack() {
    clearTimeout(cutting);
    const was = mode;
    $(".scope").hidden = true;
    if (was === "ask") comeDown();
    root.classList.add("dark-cut");
    cutting = setTimeout(() => {
      mode = "play";
      root.dataset.mode = "play";
      keys.clear();
      if (was === "match") endMatch();
      if (was === "scope") {
        look.yaw = 0.12;
        look.pitch = 0.1;
      }
      high = 0;
      look.idle = 0;
      hour = smooth(-138, -164, you.z);
      shoot(0.016, true);
      root.classList.remove("dark-cut");
      renderer.domElement.focus({ preventScroll: true });
    }, calm.matches ? 0 : 430);
  }
  // a cut to black, then you are a few steps from the door
  function travel(s, thenOpen = true) {
    clearTimeout(cutting);
    land();
    if (!$(".cases").hidden) list(false);
    if (mode === "ask") comeDown();
    marked = null;
    root.classList.add("dark-cut");
    cutting = setTimeout(() => {
      coast.tram.leave();
      if (line.on) stepDown();
      if (mode === "match") endMatch();
      if (cab.on) {
        // it drops you off
        cab.put(kerbside(s.pos.x, s.pos.z + 3.4));
        const i = fares.aboard;
        if (i?.to === s) fares.drop(i, cab.c);
        emptySeat();
        if (i?.to === s) arrived(i);
      }
      $(".file").hidden = $(".hold").hidden = true;
      current = null;
      high = 0;
      mode = "play";
      root.dataset.mode = "play";
      const sea = s.kind === "phone" || s.kind === "scope";
      const along = s.id === "lantern" ? 0.6 : 3.4;
      you.x = s.pos.x + (sea ? 0.6 : 0);
      you.z = s.pos.z + (sea ? 5 : along);
      if (!sea) you.x = Math.sign(s.pos.x) * 7.4;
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
    if (!calm.matches && grade > 0) {
      flight = 0;
      root.classList.add("arrive");
      shoot(0, true);
    }
    renderer.domElement.focus({ preventScroll: true });
  }

  /* ---- the machine view ---- */
  let sight = false;
  let reach = 0;
  const marks = $(".marks").getContext("2d");
  function setSight(on = !sight) {
    sight = on;
    reach = calm.matches ? 60 : 0;
    root.classList.toggle("sight", on);
    $(".sense").setAttribute("aria-pressed", String(on));
    $(".caption").textContent = on ? w.sightNote : "";
    layout();
    if (on) sfx.clunk();
    else marks.clearRect(0, 0, 9999, 9999);
  }
  function sense(dt) {
    const on = sight && mode === "play" && flight < 0;
    if (on) reach = Math.min(60, reach + dt * (9 + reach * 0.6));
    lens.scan = damp(lens.scan, on ? 1 : 0, 7, calm.matches ? 1 : dt);
    if (lens.scan < 0.004) lens.scan = 0;
    lens.mix.uniforms.reach.value = on ? reach : 60;
    lens.mix.uniforms.sensor.value.set(you.x, you.y + 1.3, you.z);
    const clean = lens.scan < 0.5;
    rain.mesh.visible = drops.mesh.visible = clean;
    world.cones.visible = clean;
    if (!clean) torch.beam.visible = false;
    for (const m of mist) m.visible = clean;
    if (!clean) coast.steam.mesh.visible = false;
    if (!sight) return;
    if (!on) return marks.clearRect(0, 0, 9999, 9999);
    const person = [0.72, 1.86, 0.6];
    const box = (k) => (Math.abs(Math.sin(k.rotation.y)) > 0.7 ? [4.2, 1.5, 1.75] : [1.75, 1.5, 4.2]);
    const at = (o) => [o.position.x, o.position.y, o.position.z];
    const list = [
      ...world.things,
      ...crowd.filter((p) => p.root.visible).map((p) => ({ kind: "person", at: at(p.root), size: p.hooded ? person : [1.1, 2.15, 1.1] })),
      ...still.filter((k) => k.visible).map((k) => ({ kind: "car", at: at(k), size: box(k) })),
      ...traffic.filter((k) => k.root.visible).map((k) => ({ kind: k.taxi ? "taxi" : "car", at: at(k.root), size: box(k.root) })),
      ...fares.items.filter((i) => i.fig.root.visible).map((i) => ({ kind: "person", at: at(i.fig.root), size: i.fig.hooded ? person : [1.1, 2.15, 1.1] })),
      ...(cab.on || !cab.root.visible ? [] : [{ kind: "taxi", at: at(cab.root), size: box(cab.root) }]),
      ...(you.z > -10 ? world.square.birds : []).map((b) => ({ kind: "pigeon", at: [b.p.x, b.p.y - 0.1, b.p.z], size: [0.3, 0.26, 0.36] })),
      { kind: "cat", at: at(puss.root), size: [0.34, 0.42, 0.44] },
      { kind: "tram", at: [coast.tram.t.x, 0.1, -163.6], size: [26, 3.4, 2.6] },
      ...spots.filter((s) => s.kind !== "scope").map((s) => ({ kind: "case", at: [s.look.x, KERB, s.look.z], size: s.kind === "phone" ? [1.2, 2.7, 1.2] : s.wide ? [1, 5.4, 3] : [1, 3.1, 3], name: nameOf(s) })),
    ];
    drawSight(marks, list, { cam, from: you, reach, W, H, ratio: marksRatio, names: w.kinds, max: W < 700 ? 8 : 14, keep: keepClear });
  }

  /* ---- a postcard of this very view ---- */
  function takeCard() {
    if (mode === "title" || !$(".cases").hidden || !$(".trove").hidden) return;
    draw();
    const src = postcard(renderer.domElement, { title: hour > 0.5 ? w.cardDawn : w.cardNight, line: w.cardLine });
    keys.clear();
    sfx.stamp();
    fillCard(src);
    showCard(true);
  }
  function fillCard(src) {
    $(".card .in").innerHTML = `<h2 tabindex="-1">${w.cardTitle}</h2><img src="${src}" alt="${esc(w.cardAlt)}" width="1600" height="1130"><div class="row"><a class="hot" download="ballouch-files-casablanca.jpg" href="${src}">${w.cardSave}</a><button type="button" data-do="cardClose">${w.back}</button></div>`;
  }
  function showCard(on, c = $(".card")) {
    if (c.hidden === !on) return;
    c.hidden = !on;
    for (const el of shell.children) if (el !== c) el.inert = on;
    if (on) c.querySelector("h2").focus({ preventScroll: true });
    else {
      c.querySelector(".in").innerHTML = "";
      renderer.domElement.focus({ preventScroll: true });
    }
  }

  /* ---- souvenirs ---- */
  function pick(s) {
    if (s.taken >= 0) return;
    finds.stow();
    finds.take(s);
    bag.add(s.id);
    route = [];
    sfx.find();
    lead();
    tellFind();
  }
  // the words beside the thing in your hand
  function tellFind() {
    const s = finds.held();
    const f = s && w.finds[s.id];
    root.classList.toggle("holding", Boolean(s));
    $(".found").innerHTML = s ? `<b>${esc(f.name)}</b><i lang="ar" dir="rtl">${f.arabic}</i><span>${esc(f.line)}</span><small>${w.bagCount(bag.size)}</small>` : "";
  }
  function fillBag() {
    $(".trove .in").innerHTML = `<header><h2 tabindex="-1">${w.bag}</h2><button type="button" data-do="bag">${w.bagClose}</button></header><p>${w.bagCount(bag.size)}</p><ul>${finds.items
      .map(({ id }) => {
        const f = w.finds[id];
        return bag.has(id)
          ? `<li class="got"><i>${FINDS[id]}</i><b>${esc(f.name)}</b><em lang="ar" dir="rtl">${f.arabic}</em><span>${esc(f.line)}</span></li>`
          : `<li><i>${FINDS[id]}</i><b>${esc(f.where)}</b><button type="button" data-find="${id}" aria-label="${esc(`${w.guide}: ${f.where}`)}">${w.guide}</button></li>`;
      })
      .join("")}</ul>`;
  }
  function showBag(on) {
    if (on && (mode === "title" || !$(".cases").hidden)) return;
    if (on) {
      keys.clear();
      sfx.paper();
      fillBag();
    }
    showCard(on, $(".trove"));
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
    } else (mode === "file" ? $(".file h2") : mode === "scope" ? $(".scope h2") : renderer.domElement).focus({ preventScroll: true });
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
    if (cab.on) return travel(s);
    land();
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
    if (b.dataset.ask) {
      $(".ask input").value = b.dataset.ask;
      return askCity(b.dataset.ask);
    }
    if (b.dataset.visit) {
      const a = answer.answers[b.dataset.visit];
      travel(a.at);
      marked = { at: a.at, found: a.found };
      return;
    }
    if (b.dataset.zone) return kickAt(Number(b.dataset.zone));
    if (b.dataset.stop) return rideTo(Number(b.dataset.stop));
    if (b.dataset.find) {
      showBag(false);
      const s = finds.items.find((i) => i.id === b.dataset.find);
      return Math.sqrt((s.pos.x - you.x) ** 2 + (s.pos.z - you.z) ** 2) > 40 ? travel(s) : walkTo(s);
    }
    if (b.dataset.tool) {
      // from a case file to the board, or along the board
      const tool = b.dataset.tool.split("/").find(isShared);
      if ($(".cases").hidden) return list(true, tool);
      sfx.clunk();
      return trace(thread === tool ? null : tool);
    }
    ({ start: begin, ask: rise, match: playMatch, again: () => nextRound(false), fresh: () => nextRound(true), study: () => travel(spots.find((s) => s.id === "lab")), peek, tram: boardTram, onward, alight, sight: () => setSight(), torch: () => setTorch(), card: takeCard, taxi, bag: () => showBag($(".trove").hidden), cardClose: () => showCard(false), list: () => list(), open: () => near && open(near), flip, close, stop: () => goStop(scope.stop + 1), hours: () => {
      scope.hour = 1 - scope.hour;
      fillScope();
    }, next: () => travel(nextCase()), lead: () => walkTo(goal) })[b.dataset.do]?.();
  });
  function keydown(e) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (flight >= 0) land();
    if (!$(".card").hidden) return k === "Escape" ? showCard(false) : undefined;
    if (!$(".trove").hidden) return k === "Escape" || k === "b" ? showBag(false) : undefined;
    if (k === "Escape") {
      if (!$(".cases").hidden) return list(false);
      return close();
    }
    if (!$(".cases").hidden) return;
    if (mode === "title") {
      if (k === "Enter" && !e.target.closest("button, a")) begin();
      return;
    }
    if (k === "/" && mode === "play") {
      e.preventDefault();
      return rise();
    }
    if (mode === "tram") {
      if (/^Arrow(Left|Right)$/.test(k)) {
        e.preventDefault();
        keys.add(k);
      } else if ((k === " " || k === "Enter") && !e.target.closest("button, a")) {
        e.preventDefault();
        if (!e.repeat) onward();
      } else if (k === "e") alight();
      return;
    }
    if (mode === "match") {
      if (k.startsWith("Arrow")) {
        e.preventDefault();
        const at = Number(document.activeElement?.dataset.zone ?? -1);
        const [col, row] = at < 0 ? [1, 1] : [at % 3, (at / 3) | 0];
        const to = at < 0 && !/Left|Right/.test(k) ? [1, k === "ArrowUp" ? 0 : 1] : [clamp(col + (k === "ArrowRight") - (k === "ArrowLeft"), 0, 2), k === "ArrowUp" ? 0 : k === "ArrowDown" ? 1 : row];
        $(`[data-zone="${to[1] * 3 + to[0]}"]`).focus({ preventScroll: true });
      } else if (k === "v") peek();
      return;
    }
    if (k === "g" && mode === "play") return playMatch();
    if (k === "r" && mode === "play") return boardTram();
    if (k === "l" && mode === "play") return list(true);
    if (k === "b" && mode === "play") return showBag(true);
    if (k === "f" && mode === "play") return cab.on ? undefined : setTorch();
    if (k === "t" && mode === "play") return taxi();
    if (cab.on && mode === "play" && (k === "h" || k === " ") && !e.target.closest("button, a")) {
      e.preventDefault();
      if (k === " ") keys.add(k);
      else if (!e.repeat) sfx.horn();
      return;
    }
    if (k === "v" && mode === "play") return setSight();
    if (k === "p" && mode === "play") return takeCard();
    if (mode === "file") {
      if (k === "t") return flip();
      const by = { ArrowLeft: -0.4, ArrowRight: 0.4 }[k];
      if (by && current.item) {
        e.preventDefault();
        turnBy(by);
      }
      return;
    }
    if (mode === "scope") {
      if (/^Arrow/.test(k)) {
        e.preventDefault();
        keys.add(k);
      }
      return;
    }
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
    if (flight >= 0) land();
    renderer.domElement.setPointerCapture(e.pointerId);
  });
  renderer.domElement.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    if (mode === "file") {
      turnBy((e.clientX - drag.x) * 0.011, (e.clientY - drag.y) * 0.006);
      drag.x = e.clientX;
      drag.y = e.clientY;
      return;
    }
    if (mode === "scope") {
      scope.yaw -= (e.clientX - drag.x) * 0.0052;
      scope.up += (e.clientY - drag.y) * 0.16;
      drag.x = e.clientX;
      drag.y = e.clientY;
      return;
    }
    if (mode === "tram") {
      tour.push -= (e.clientX - drag.x) * 0.0046;
      tour.lift = clamp(tour.lift + (e.clientY - drag.y) * 0.003, -0.35, 0.35);
      look.idle = 0;
      drag.x = e.clientX;
      drag.y = e.clientY;
      return;
    }
    if (mode !== "play") return;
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
    if (cab.on) return sfx.horn();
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
  const hidden = [line.car, cab.spray, torch.chalk, torch.beam, rain.mesh, drops.mesh, ...wetParts, sea.mesh, ...mist, coast.steam.mesh];
  function step(dt) {
    clock += dt;
    move(dt);
    others(dt);
    rank(dt);
    rides(dt);
    high = damp(high, mode === "ask" ? 1 : 0, 1.8, calm.matches ? 9 : dt);
    beacons.update(dt, clock, calm.matches);
    handle(dt);
    shoot(dt);
    lightUp(dt);
    finds.update(dt, clock, eye, cam, calm.matches, cam.aspect < 0.9 ? [0, 0.12] : [cam.aspect > 2.2 ? -0.95 : -0.72, -0.02]);
    if (root.classList.contains("holding") !== Boolean(finds.held())) tellFind();
    sense(dt);
    hud(dt);
    tops();
    if (sfx.on) sfx.music({ hour, open: cab.on || line.inside ? 0.7 : (current?.door?.open ?? 0) }); // the car has a radio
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
    const glass = lens.mix.uniforms;
    lens.glass = line.inside;
    glass.car.value.copy(line.car.position);
    glass.time.value = calm.matches ? 40 : clock;
    glass.run.value = line.v / 8;
    glass.wet.value = 0.55 + rain.u.amount.value * 0.45;
    sky.mesh.position.copy(cam.position);
    cam.updateMatrixWorld();
    probes.at(eye.z - hour * 40);
    mirror.render(renderer, scene, cam, hidden);
    composer.render();
  }
  // one more picture of the street for shiny things to reflect
  const views = [[-12, 0], [-68, 0], [-122, 0], [-206, 1]];
  const unseen = [...hidden, ...finds.items.flatMap((i) => [i.g, i.mark]), hero.root, puss.root, cab.root, coast.tram.root].filter(Boolean);
  function reflect() {
    const [z, h] = views.shift();
    const at = { x: you.x, z: you.z, hour };
    const was = eye.clone();
    you.x = 0;
    you.z = Math.max(z, -168);
    eye.set(0, 2, you.z);
    others(0);
    lightUp(0, h);
    sky.mesh.position.copy(eye);
    probes.take(you.z, z, unseen);
    you.x = at.x;
    you.z = at.z;
    eye.copy(was);
    others(0);
    lightUp(0, at.hour);
    if (!views.length) probes.done();
  }
  function frame(now) {
    if (!running) return;
    const raw = (now - last) / 1000;
    last = now;
    // the way in lasts as long on a slow device as on a fast one
    if (flight >= 0) flight = Math.min(1, flight + (Math.min(raw, 0.5) - Math.min(raw, 0.05)) / 5);
    step(clamp(raw, 0.001, 0.05));
    draw();
    frames++;
    // not while something is being read or flown through, and not counted as a slow frame
    if (views.length && frames % 24 === 0 && flight < 0 && mode !== "file" && mode !== "scope" && mode !== "ask" && mode !== "tram" && mode !== "match") {
      reflect();
      last = performance.now();
    }
    // then the rooms behind the doors, one at a time
    if (!views.length && frames % 24 === 12 && mode !== "file" && mode !== "ask" && mode !== "tram" && mode !== "match" && spots.some((s) => s.door?.furnish())) last = performance.now();
    // too slow for a second and a half? take a simpler picture
    slow = raw > 0.03 ? slow + Math.min(raw, 0.4) : Math.max(0, slow - raw * 2);
    if (slow > 1.6 && grade > 0 && frames > (raw > 0.15 ? 5 : 40)) {
      grade--;
      slow = 0;
      frames = 0;
      resample();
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
  root.style.setProperty("--star", `polygon(${OUTLINE})`);
  TILES.slice(0, 4).forEach((c, i) => root.style.setProperty(`--tile-${i}`, c));
  label();
  shoot(0.016, true);
  step(0.016);
  // let the graphics card prepare everything while the page stays free to move and scroll
  renderer.setRenderTarget(composer.renderTarget1);
  const ready = renderer.compileAsync(scene, cam);
  renderer.setRenderTarget(null);
  await Promise.race([ready, new Promise((r) => setTimeout(r, 6000))]);
  reflect();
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
      holdText();
      if (!$(".cases").hidden) fillList();
      if (!$(".card").hidden) fillCard($(".card img").src);
      if (!$(".trove").hidden) fillBag();
    },
  };
}
