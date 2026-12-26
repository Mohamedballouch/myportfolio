// The city: a boulevard in Casablanca from the school gate to the sea, built from parts.
import * as THREE from "three";
import { Batch, BOX, PLANE, CYL, mat4, rand, textures, lettering, paint, weather } from "./city-kit.js";
import { makeRooms, ROOM } from "./city-rooms.js";
import { BUSH, makeLife, starLight } from "./city-life.js";

export const FRONT = 9; // distance from the middle of the road to the house fronts
export const KERB = 0.16;
const CREAM = "#e6dcc2";
const CLOTH = new THREE.PlaneGeometry(1, 1, 1, 3).translate(0, -0.5, 0);
const pick = (r, a) => a[Math.floor(r() * a.length)];

// leaves give way when the camera is in among them
const clearNear = (m) => {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      if (smoothstep(1.7, 3.1, length(vViewPosition)) < fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) + .001) discard;`);
  };
  return m;
};

// the painted wall: a hat, a lens and the name of the place
const mural = (title) =>
  paint(1024, 1100, (g, w, h) => {
    const r = rand(31);
    g.fillStyle = "#1f5f68";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#e9d9ae";
    g.fillRect(0, 700, w, 400);
    g.strokeStyle = "#e9d9ae";
    g.lineWidth = 14;
    g.strokeRect(26, 26, w - 52, h - 52);
    g.fillStyle = "#e3a63c";
    g.beginPath();
    g.arc(660, 330, 210, 0, 7);
    g.fill();
    g.fillStyle = "#d9c795";
    g.fillRect(820, 250, 74, 450);
    g.fillRect(838, 190, 38, 70);
    g.beginPath();
    g.moveTo(838, 190);
    g.lineTo(857, 140);
    g.lineTo(876, 190);
    g.fill();
    g.fillStyle = "#1f5f68";
    for (const y of [300, 400, 500]) {
      g.beginPath();
      g.arc(857, y, 15, Math.PI, 0);
      g.fill();
      g.fillRect(842, y, 30, 34);
    }
    // the detective, from behind
    g.fillStyle = "#17201f";
    g.beginPath();
    g.moveTo(180, 700);
    g.quadraticCurveTo(200, 500, 330, 470);
    g.lineTo(460, 470);
    g.quadraticCurveTo(590, 500, 610, 700);
    g.fill();
    g.fillRect(345, 390, 100, 100);
    g.beginPath();
    g.ellipse(395, 372, 190, 30, -0.05, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(298, 368);
    g.quadraticCurveTo(300, 236, 352, 232);
    g.quadraticCurveTo(395, 256, 440, 232);
    g.quadraticCurveTo(494, 236, 494, 360);
    g.fill();
    g.fillStyle = "#b5341f";
    g.fillRect(299, 330, 195, 26);
    // the title, as large as it will go
    g.fillStyle = "#a82e1c";
    g.textAlign = "center";
    const words = title.toUpperCase().split(" ");
    const lines = [words.slice(0, -1).join(" "), words.at(-1)];
    lines.forEach((t, i) => {
      g.font = "400 200px 'League Gothic', Impact, sans-serif";
      const k = Math.min(1, 900 / g.measureText(t).width);
      g.font = `400 ${200 * k}px 'League Gothic', Impact, sans-serif`;
      g.fillText(t, w / 2, 868 + i * 176);
    });
    // flaking
    g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 900; i++) {
      g.globalAlpha = 0.25 + r() * 0.6;
      g.beginPath();
      g.ellipse(r() * w, Math.pow(r(), 0.8) * h, 2 + r() * 15, 2 + r() * 8, r() * 3, 0, 7);
      g.fill();
    }
    g.globalAlpha = 0.2;
    for (let i = 0; i < 60; i++) g.fillRect(r() * w, 0, 1 + r() * 5, h);
  }, { repeat: false });

// texts: what the signs that change with the language say, by project id, plus workshop and lab
export function buildWorld(scene, texts) {
  const tex = textures();
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, ...o });
  const rooms = makeRooms(tex.shops);
  const M = {
    plaster: weather(std({ map: tex.plaster, normalMap: tex.reliefs.plaster })),
    smooth: weather(std({ map: tex.plaster, roughness: 0.72 }), 0.7),
    paving: std({ map: tex.paving, normalMap: tex.reliefs.paving, roughness: 0.62 }),
    louvre: std({ map: tex.louvre, normalMap: tex.reliefs.louvre, roughness: 0.6 }),
    roller: std({ map: tex.roller, normalMap: tex.reliefs.roller, roughness: 0.45, metalness: 0.5 }),
    awning: std({ map: tex.awning, roughness: 0.8, side: THREE.DoubleSide }),
    zellige: std({ map: tex.zellige, roughness: 0.28 }),
    metal: std({ roughness: 0.42, metalness: 0.75 }),
    wood: std({ roughness: 0.55 }),
    panes: rooms.material,
    leaf: clearNear(std({ roughness: 0.6, side: THREE.DoubleSide })),
    cloth: rooms.sway(std({ roughness: 0.95, side: THREE.DoubleSide })),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    back: new THREE.MeshBasicMaterial({ map: tex.back }),
  };
  M.glow.color.setScalar(2.6);
  const batch = new Batch();
  const root = new THREE.Group();
  scene.add(root);
  const colliders = []; // [minX, maxX, minZ, maxZ]
  const spots = [];
  const moving = [];
  const neons = [];
  const named = []; // signs that can be lettered again
  const things = []; // what stands still in the street, for the machine view
  const pools = new Batch(1e9);
  const block = (x0, x1, z0, z1) => colliders.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]);

  // light that has already landed: soft pools on walls and ground
  const pool = (m, colour, k) => pools.add("pool", PLANE, m, new THREE.Color(colour).multiplyScalar(k), null);
  const floorPool = (x, z, w, d, colour, k, y = KERB + 0.02) => pool(mat4(x, y, z, w, d, 1, -Math.PI / 2, 0, 0), colour, k);

  const glass = (seed, pw, ph) => new THREE.Color(Math.floor(seed * 256) / 256, pw / 12, ph / 12);

  /* ---- shapes that the Art Deco fronts share ---- */
  const HALF = new THREE.CylinderGeometry(1, 1, 1, 26, 1, false, -Math.PI / 2, Math.PI);
  const decks = new Map();
  // a balcony with rounded corners: its floor, a low solid front, and three streamlined rails
  const deck = (bw) => {
    const key = bw.toFixed(2);
    if (!decks.has(key)) {
      const R = 0.5;
      const D = 1.02;
      const x = bw / 2;
      const plan = (inset) => {
        const a = x - inset;
        const d = D - inset;
        const q = R - inset;
        return new THREE.Shape().moveTo(-a, 0).lineTo(-a, d - q).absarc(-a + q, d - q, q, Math.PI, Math.PI / 2, true).lineTo(a - q, d).absarc(a - q, d - q, q, Math.PI / 2, 0, true).lineTo(a, 0);
      };
      const up = (shape, h) => new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 7 }).rotateX(-Math.PI / 2).scale(1, 1, -1);
      const wall = plan(0);
      wall.holes.push(new THREE.Path(plan(0.09).getPoints(7)));
      const line = plan(0.045).getPoints(7).map((p) => new THREE.Vector3(p.x, 0, p.y));
      const rail = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line, false, "catmullrom", 0.02), 34, 0.021, 5);
      const flip = (g) => {
        const i = g.index;
        if (i) for (let k = 0; k < i.count; k += 3) { const t = i.getX(k); i.setX(k, i.getX(k + 2)); i.setX(k + 2, t); }
        else for (const n of ["position", "uv"]) { const t = g.attributes[n]; for (let k = 0; k < t.count; k += 3) for (let c = 0; c < t.itemSize; c++) { const v = t.getComponent(k, c); t.setComponent(k, c, t.getComponent(k + 2, c)); t.setComponent(k + 2, c, v); } }
        g.computeVertexNormals();
        return g;
      };
      decks.set(key, { slab: flip(up(plan(0), 0.2)), wall: flip(up(wall, 0.5)), rail });
    }
    return decks.get(key);
  };
  const dish = new THREE.SphereGeometry(1, 16, 5, 0, Math.PI * 2, 0, 0.62).translate(0, -1, 0);

  /* ---- one house, in its own frame: X along the street, Y up, Z out towards the road ---- */
  function house(o) {
    const { side, z, w, tone, seed = 1 } = o;
    const r = rand(seed * 977 + 13);
    const base = side < 0 ? new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-FRONT, KERB, z) : new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(FRONT, KERB, z - w);
    const at = (m) => m.premultiply(base);
    const H = {
      r, w, o,
      box: (key, x, y, zz, bw, bh, bd, colour, uv = "world", s = 4) => batch.add(key, BOX, at(mat4(x, y + bh / 2, zz, bw, bh, bd)), colour, uv, s),
      geo: (key, g, x, y, zz, colour, { s = [1, 1, 1], rot = [0, 0, 0], uv = "world", scale = 4 } = {}) => batch.add(key, g, at(mat4(x, y, zz, ...s, ...rot)), colour, uv, scale),
      // the colour of the pane carries its size and a number that decides what the room looks like
      pane: (kind, x, y, zz, pw, ph, turn = 0) => batch.add("panes", PLANE, at(mat4(x, y + ph / 2, zz, pw, ph, 1, 0, turn, 0)), glass(r(), pw, ph), [kind * 2, 0, kind * 2 + 1, 1]),
      world: (x, y, zz) => new THREE.Vector3(x, y, zz).applyMatrix4(base),
      out: new THREE.Vector3(side < 0 ? 1 : -1, 0, 0),
      wallPool: (x, y, pw, ph, c, k, zz = 0.06) => pool(at(mat4(x, y, zz, pw, ph, 1)), c, k),
      floor: (x, zz, pw, pd, c, k) => pool(at(mat4(x, 0.02, zz, pw, pd, 1, -Math.PI / 2)), c, k),
      sign(text, x, y, zz, h, opt = {}) {
        const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: opt.vertical ? THREE.DoubleSide : THREE.FrontSide });
        mat.color.setScalar(opt.power ?? 1.9);
        const m = new THREE.Mesh(PLANE, mat);
        m.matrixAutoUpdate = false;
        m.renderOrder = 2;
        root.add(m);
        const letter = (words) => {
          const { map, aspect } = lettering(words, opt);
          const k = Math.min(opt.vertical ? h : h * 1.5, (opt.fit ?? 1e9) / aspect);
          mat.map?.dispose();
          mat.map = map;
          m.matrix.copy(base).multiply(mat4(x, y, zz, k * aspect, k, 1, 0, opt.vertical ? Math.PI / 2 : 0, 0));
          m.matrixWorldNeedsUpdate = true;
        };
        letter(text);
        if (opt.name) named.push([opt.name, letter]);
        neons.push({ mat, base: opt.power ?? 1.9, flicker: opt.flicker ?? 0, seed: r() * 100 });
      },
      group(x, y, zz) {
        const g = new THREE.Group();
        g.applyMatrix4(base.clone().multiply(mat4(x, y, zz)));
        root.add(g);
        return g;
      },
      window(x, y, ww = 1.15, wh = 1.75, w2 = {}) {
        const lit = w2.lit ?? r() < (o.lit ?? 0.3);
        const T = o.trim ?? CREAM;
        H.pane(lit ? ROOM.home : ROOM.dark, x, y, 0.03, ww, wh);
        H.box("smooth", x, y - 0.14, 0.1, ww + 0.36, 0.14, 0.24, T);
        H.box("smooth", x, y + wh, 0.07, ww + 0.3, 0.12, 0.16, T);
        for (const s of [-1, 1]) H.box("smooth", x + s * (ww / 2 + 0.06), y, 0.06, 0.12, wh, 0.13, T);
        if (o.shutters && w2.shutters !== false)
          for (const s of [-1, 1]) {
            const open = r() < 0.8;
            if (open) H.box("louvre", x + s * (ww + 0.13), y + 0.02, 0.09, ww / 2 - 0.02, wh, 0.05, o.shutters, null);
            else H.box("louvre", x + s * ww * 0.25, y + 0.02, 0.09, ww / 2 - 0.02, wh, 0.05, o.shutters, null);
          }
        if (lit) H.wallPool(x, y + wh / 2, 3.4, 3.8, "#ffc777", 0.12);
      },
      balcony(x, y, bw) {
        const T = o.trim ?? CREAM;
        if (o.deco) {
          const d = deck(bw);
          H.geo("smooth", d.slab, x, y - 0.24, 0, T);
          H.geo("smooth", d.wall, x, y - 0.06, 0, tone);
          for (const k of [0.6, 0.78, 0.96]) H.geo("metal", d.rail, x, y + k, 0, "#1b2624");
          for (const s of [-1, 1]) H.box("metal", x + s * (bw / 2 - 0.36), y + 0.42, 0.93, 0.03, 0.54, 0.03, "#1b2624");
          if (r() < 0.34) H.wash(x, y + 0.72, 1.12, bw * 0.7);
          else if (r() < 0.4) for (let k = 0; k < 3; k++) H.plant(x - bw / 2 + 0.5 + k * (bw - 1) * 0.5, y + 0.02, 0.62, 0.26);
          return;
        }
        H.box("smooth", x, y - 0.24, 0.5, bw, 0.18, 1.0, T);
        for (const s of [-1, 1]) H.box("smooth", x + s * (bw / 2 - 0.25), y - 0.62, 0.28, 0.18, 0.4, 0.5, T);
        const iron = "#1b2624";
        H.box("metal", x, y + 0.92, 0.95, bw, 0.05, 0.05, iron);
        H.box("metal", x, y - 0.02, 0.95, bw, 0.04, 0.04, iron);
        for (const s of [-1, 1]) {
          H.box("metal", x + s * (bw / 2 - 0.02), y + 0.92, 0.5, 0.04, 0.05, 0.95, iron);
          for (let k = 0; k < 5; k++) H.box("metal", x + s * (bw / 2 - 0.02), y, 0.12 + k * 0.2, 0.02, 0.94, 0.02, iron);
        }
        for (let k = 0; k <= bw / 0.16; k++) H.box("metal", x - bw / 2 + k * 0.16, y, 0.95, 0.022, 0.94, 0.022, iron);
      },
      door(x, dw = 1.7, dh = 2.7, { lit = true, c = "#5c3018" } = {}) {
        const T = o.trim ?? CREAM;
        H.box("smooth", x, 0, 0.1, dw + 0.7, dh + 1.05, 0.22, T);
        for (const s of [-1, 1]) {
          H.box("wood", x + (s * dw) / 4, 0.04, 0.2, dw / 2 - 0.03, dh, 0.09, c);
          for (const [yy, hh] of [[0.3, 0.8], [1.35, 1.1]]) H.box("wood", x + (s * dw) / 4, yy, 0.25, dw / 2 - 0.34, hh, 0.04, "#7a4526");
          H.geo("metal", CYL, x + s * 0.12, 1.15, 0.3, "#d8a94a", { s: [0.035, 0.09, 0.035], rot: [Math.PI / 2, 0, 0] });
        }
        H.pane(lit ? ROOM.hall : ROOM.dark, x, dh + 0.1, 0.235, dw, 0.62);
        H.box("smooth", x, 0, 0.35, dw + 0.9, 0.12, 0.6, "#9b978a");
        if (lit) {
          H.box("glow", x, dh + 1.15, 0.45, 0.24, 0.3, 0.24, "#ffd48a");
          H.wallPool(x, dh, 4.4, 4.6, "#ffc06a", 0.3, 0.24);
          H.floor(x, 1.7, 4.4, 3.6, "#ffc06a", 0.4);
        }
      },
      // a rounded bay running up the front, with a stepped crown: the signature of Casablanca's Art Deco
      bay(x, R, y0, y1, turnedOn = o.lit ?? 0.3) {
        const T = o.trim ?? CREAM;
        const D = R * 0.82;
        const half = (key, k, y, h, c) => H.geo(key, HALF, x, y + h / 2, 0, c, { s: [R * k, h, D * k] });
        half("plaster", 1, y0, y1 - y0, tone);
        half("smooth", 1.12, y0 - 0.26, 0.26, T);
        half("smooth", 0.8, y0 - 0.5, 0.24, T);
        for (let f = 0; y0 + (f + 1) * fh < y1 + 0.4; f++) {
          const y = y0 + f * fh;
          for (const [d, c] of [[0.74, 1.05], [2.86, 1.05], [3.02, 1.09]]) half("smooth", c, y + d, 0.1, T);
          for (const a of [-0.88, 0, 0.88]) {
            const px = x + Math.sin(a) * R * 1.02;
            const pz = Math.cos(a) * D * 1.02 + 0.03;
            H.pane(r() < turnedOn ? ROOM.home : ROOM.dark, px, y + 0.98, pz, R * 0.62, 1.78, a * 0.9);
            for (const s of [-1, 1]) H.geo("smooth", BOX, px + Math.cos(a * 0.9) * s * R * 0.34, y + 1.87, pz - Math.sin(a * 0.9) * s * R * 0.34, T, { s: [0.12, 1.9, 0.14], rot: [0, a * 0.9, 0] });
          }
        }
        half("smooth", 1.16, y1 + 0.3, 0.32, T);
        half("plaster", 0.98, y1 + 0.6, 0.8, tone);
        half("smooth", 1.04, y1 + 1.4, 0.16, T);
        half("plaster", 0.66, y1 + 1.56, 0.7, tone);
        half("smooth", 0.72, y1 + 2.26, 0.14, T);
        half("plaster", 0.34, y1 + 2.4, 0.6, tone);
        H.box("metal", x, y1 + 3, R * 0.12, 0.05, 2.6, 0.05, "#39433f");
      },
      // washing on a line
      wash(x, y, zz, len) {
        H.box("metal", x, y + 0.02, zz, len + 0.3, 0.012, 0.012, "#c9c9bd");
        for (let k = 0, a = -len / 2; a < len / 2 - 0.2; k++) {
          const ww = 0.26 + r() * 0.42;
          const hh = 0.42 + r() * 0.5;
          batch.add("cloth", CLOTH, at(mat4(x + a + ww / 2, y, zz, ww, hh, 1)), pick(r, ["#e9e6da", "#d9dfe2", "#9c3f36", "#40627a", "#d7b56a", "#efe9dc", "#5f7f6c"]), null);
          a += ww + 0.05 + r() * 0.12;
        }
      },
      plant(x, y, zz, s = 0.3) {
        H.geo("smooth", CYL, x, y + s * 0.4, zz, pick(r, ["#a3573a", "#8f4a30", "#1d5f74", "#c9b48a"]), { s: [s * 0.55, s * 0.8, s * 0.55] });
        for (let k = 0; k < 2; k++) H.geo("leaf", BUSH, x + (r() - 0.5) * s * 0.4, y + s * (1.2 + k * 0.5), zz, pick(r, ["#2a6a44", "#357a50", "#1f5238"]), { s: [s * 0.9, s * 0.9, s * 0.9], rot: [0, r() * 6, 0] });
      },
      // what collects on a flat roof
      roof() {
        const y = top + 1.1;
        const n = Math.round(w / 5);
        for (let k = 0; k < n; k++) {
          const x = 1.5 + (w - 3) * ((k + r() * 0.7) / n);
          const zz = -0.55 - r() * 0.8;
          const what = r();
          if (what < 0.5) {
            const s = 0.42 + r() * 0.16;
            H.box("metal", x, y, zz, 0.05, 0.72, 0.05, "#7b817c");
            H.geo("metal", dish, x, y + 0.8, zz + 0.1, "#b9beb6", { s: [s, s * 0.5, s], rot: [-1.15, 0.3 + r() * 0.3, 0] });
            H.box("metal", x, y + 0.86, zz + 0.36, 0.03, 0.03, 0.4, "#7b817c");
          } else if (what < 0.68) {
            H.geo("smooth", CYL, x, y + 0.85, zz - 1, "#5d7f92", { s: [0.6, 1.3, 0.6] });
            H.geo("smooth", CYL, x, y + 1.55, zz - 1, "#4a6a7c", { s: [0.42, 0.14, 0.42] });
          } else if (what < 0.86) {
            for (const s of [-1.1, 1.1]) H.box("metal", x + s, y, zz, 0.05, 1.5, 0.05, "#59615d");
            H.wash(x, y + 1.42, zz, 2);
          } else {
            H.box("metal", x, y, zz, 0.05, 2.6, 0.05, "#59615d");
            for (let j = 0; j < 4; j++) H.box("metal", x, y + 2.5 - j * 0.22, zz, 1.1 - j * 0.2, 0.03, 0.03, "#59615d");
          }
        }
      },
      ledge: (y, h2 = 0.3, d = 0.5, x = w / 2, lw = w + 0.4) => H.box("smooth", x, y, d / 2 - 0.1, lw, h2, d, o.trim ?? CREAM),
    };
    const gh = o.gh ?? 4.4;
    const fh = o.fh ?? 3.5;
    const top = gh + (o.floors - 1) * fh;
    H.gh = gh;
    H.fh = fh;
    H.top = top;
    const depth = o.depth ?? 12;
    H.box("plaster", w / 2, -KERB, -depth / 2, w, top + KERB, depth, tone);
    // the roof: a pale screed, a parapet, a stair hut, a skylight and somebody's chairs
    H.box("smooth", w / 2, top, -depth / 2, w - 0.3, 0.05, depth - 0.3, "#aaa593");
    H.box("smooth", w / 2, top, -depth + 0.1, w, 0.9, 0.2, tone);
    for (const x of [0.1, w - 0.1]) H.box("smooth", x, top, -depth / 2, 0.2, 0.9, depth, tone);
    if (o.floors > 1 && o.roof !== false && w > 9) {
      const hx = w * (0.3 + r() * 0.4);
      H.box("smooth", hx, top, -depth * 0.62, 2.8, 2.5, 2.6, tone);
      H.box("wood", hx, top, -depth * 0.62 + 1.32, 0.9, 2, 0.05, "#3f5f55");
      H.box("glow", hx, top + 2.12, -depth * 0.62 + 1.34, 0.34, 0.1, 0.06, "#e0a050");
      H.box("glow", hx + (hx > w / 2 ? -3.4 : 3.4), top + 0.05, -depth * 0.55, 1.5, 0.22, 1.1, r() < 0.5 ? "#6d5a34" : "#1c2628");
      H.geo("smooth", CYL, hx + (hx > w / 2 ? -3.2 : 3.2), top + 0.9, -depth * 0.82, "#5d7f92", { s: [0.7, 1.5, 0.7] });
    }
    H.box("smooth", w / 2, 0, 0.06, w, 0.7, 0.16, o.plinth ?? "#8f8b7c");
    if (o.floors > 1 && !o.bare) {
      H.ledge(gh - 0.2);
      const cols = o.cols ?? Math.max(2, Math.round(w / 3.3));
      for (let f = 1; f < o.floors; f++) {
        const y = gh + (f - 1) * fh + 0.95;
        for (let c = 0; c < cols; c++) {
          const x = (w / cols) * (c + 0.5);
          H.window(x, y);
          if (o.balconies && o.balconies(f, c)) H.balcony(x, y - 0.55, Math.min(2.7, w / cols - 0.3));
          else if (r() < 0.12) {
            H.box("metal", x + 0.1, y - 0.75, 0.3, 0.85, 0.55, 0.4, "#b9b9ad");
            H.geo("metal", CYL, x + 0.22, y - 0.48, 0.51, "#3a4140", { s: [0.2, 0.02, 0.2], rot: [Math.PI / 2, 0, 0] });
          }
        }
        if (f > 1 && o.bands) H.ledge(gh + (f - 1) * fh - 0.1, 0.14, 0.3);
      }
    }
    if (!o.noCornice) {
      H.ledge(top - 0.1, 0.34, 0.8);
      H.box("plaster", w / 2, top + 0.2, -0.2, w, 0.9, 0.4, tone);
      H.ledge(top + 1.05, 0.16, 0.55);
      if (o.frieze) {
        H.box("zellige", w / 2, top + 0.32, 0.0, w, 0.62, 0.06, 0xffffff, "world", 1.24);
        H.box("smooth", w / 2, top + 1.2, -0.1, w * 0.34, 0.8, 0.5, o.trim ?? CREAM);
        H.box("smooth", w / 2, top + 2, -0.1, w * 0.2, 0.55, 0.5, o.trim ?? CREAM);
      }
    }
    if (o.piers) for (let k = 0; k <= o.piers; k++) H.box("smooth", (w / o.piers) * k, gh - 0.1, 0.16, 0.34, top - gh + 1.5, 0.4, o.trim ?? CREAM);
    if (o.floors > 1 && o.roof !== false) H.roof();
    // a cable along the front, the way they all have one
    if (o.floors > 1) {
      const pts = [];
      for (let k = 0; k <= 24; k++) pts.push(H.world((w * k) / 24, gh + 0.34 - Math.abs(Math.sin((k / 24) * Math.PI * Math.max(2, Math.round(w / 6)))) * 0.24, 0.42));
      batch.add("metal", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.018, 4), mat4(0, 0, 0), "#0d1210");
    }
    o.build?.(H);
    if (side < 0) block(-60, -FRONT, z, z - w);
    else block(FRONT, 60, z, z - w);
    return H;
  }

  /* ---- a lit window that belongs to a project ---- */
  function vitrine(H, id, x, vw = 2.9) {
    const y = 0.72;
    const h = 2.35;
    const d = 0.75;
    H.box("wood", x, 0, d / 2, vw + 0.3, y, d + 0.05, "#3c2114");
    H.box("wood", x, y + h, d / 2 + 0.04, vw + 0.4, 0.22, d + 0.2, "#3c2114");
    for (const s of [-1, 1]) H.box("wood", x + s * (vw / 2 + 0.07), y, d - 0.05, 0.14, h, 0.14, "#5a3018");
    H.geo("back", PLANE, x, y + h / 2, 0.24, 0xffffff, { s: [vw, h, 1], uv: null });
    H.box("glow", x, y + h - 0.07, 0.4, vw * 0.9, 0.05, 0.12, "#fff0cc");
    H.box("wood", x, y, d / 2, vw, 0.05, d - 0.1, "#8a5a34");
    H.wallPool(x, 2, 6.6, 6, "#ffb866", 0.32, 0.12);
    H.floor(x, 2.1, 5.2, 4.4, "#ffc37a", 0.6);
    H.sign(texts[id], x, 0.38, d + 0.045, 0.23, { name: id, fit: vw + 0.1, font: "400 90px 'League Gothic', Impact, sans-serif", colour: "#ffdf9c", halo: 0.2, power: 1.25, space: 3, pad: 10 });
    const g = H.group(x, y + 0.05, 0.42);
    const p = PROPS[id](g);
    if (p) moving.push((t, s) => {
      g.visible = !s || Math.abs(s.z - g.position.z) < 60;
      if (g.visible) p(t);
    });
    const pos = H.world(x - 0.85, 0, 1.75);
    spots.push({ id, kind: "case", pos, look: H.world(x, 1.75, 0.3), out: H.out.clone(), light: H.world(x, 2.5, 2.1) });
    block(H.world(x - vw / 2 - 0.1, 0, 0).x, H.world(0, 0, d + 0.05).x, H.world(x - vw / 2 - 0.1, 0, 0).z, H.world(x + vw / 2 + 0.1, 0, 0).z);
  }
  const doorSpot = (H, id, x, kind = "job") => spots.push({ id, kind, pos: H.world(x - 0.95, 0, 1.75), look: H.world(x, 1.9, 0.2), out: H.out.clone(), light: H.world(x, 3.2, 1.4) });

  /* ---- the houses ---- */
  const GREEN = "#1f5a49";
  const shop = (H, x, sw, { awning = true, open = false, kind = 0, sign, colour = "#ffe3a6", arabic } = {}) => {
    if (open) {
      H.pane(ROOM.cafe + kind, x, 0.72, 0.13, sw, 2.36);
      H.wallPool(x, 1.8, sw + 2.4, 4.6, "#ffb866", 0.24, 0.15);
      H.floor(x, 1.9, sw + 1.6, 3.8, "#ffbf74", 0.5);
    } else H.box("roller", x, 0.1, 0.12, sw, 3, 0.08, "#6f7a76", null);
    H.box("smooth", x, 3.2, 0.14, sw + 0.5, 0.75, 0.24, "#1a2220");
    for (const s of [-1, 1]) H.box("smooth", x + s * (sw / 2 + 0.16), 0, 0.12, 0.3, 3.3, 0.26, H.o.trim ?? CREAM);
    if (sign) H.sign(sign, x + (arabic ? -sw * 0.18 : 0), 3.58, 0.29, 0.42, { colour, flicker: 0.04 });
    if (arabic) H.sign(arabic, x + sw * 0.3, 3.58, 0.29, 0.4, { colour, font: "600 100px 'Reem Kufi', sans-serif" });
    if (awning) H.geo("awning", BOX, x, 3.05, 0.95, 0xffffff, { s: [sw + 0.3, 0.04, 1.7], rot: [0.38, 0, 0], uv: [0, 0, sw / 2, 1] });
  };
  const blade = (H, text, x, y, h, colour) => {
    H.box("metal", x, y - h / 2 - 0.15, 0.75, 0.16, h + 0.3, 0.95, "#141a1a");
    for (const s of [-1, 1]) H.box("metal", x, y + s * (h / 2 - 0.2), 0.15, 0.06, 0.06, 0.4, "#2a3331");
    H.sign(text, x + 0.1, y, 0.75, h, { vertical: true, colour, font: "700 120px 'League Gothic', Impact, sans-serif", flicker: 0.12, power: 2.1 });
    H.sign(text, x - 0.1, y, 0.75, h, { vertical: true, colour, font: "700 120px 'League Gothic', Impact, sans-serif", flicker: 0.12, power: 2.1 });
  };

  // left side
  house({ side: -1, z: 6, w: 32, floors: 1, gh: 9.4, tone: "#dcd6c6", seed: 3, bare: true, plinth: "#9a9584", build(H) {
    for (let i = 0; i < 4; i++) H.box("smooth", 16, i * 0.16 - 0.0, 1.35 - i * 0.32, 30 - i * 0.5, 0.17, 1.6, "#b8b29d");
    for (let i = 0; i < 9; i++) {
      const x = 1.8 + i * 3.55;
      H.geo("smooth", CYL, x, 0.62 + 3.5, 1.05, "#e9e0c6", { s: [0.4, 7, 0.4] });
      H.box("smooth", x, 0.6, 1.05, 1.1, 0.3, 1.1, "#ddd3b6");
      H.box("smooth", x, 7.5, 1.05, 1.15, 0.36, 1.1, "#ddd3b6");
      if (i < 8 && i !== 4) {
        const wx = x + 1.78;
        H.pane(i % 3 === 0 ? ROOM.hall : ROOM.dark, wx, 1.7, 0.04, 1.5, 4.6);
        H.box("smooth", wx, 1.45, 0.12, 1.9, 0.22, 0.3, "#e9e0c6");
        H.box("smooth", wx, 6.3, 0.1, 1.9, 0.25, 0.26, "#e9e0c6");
      }
    }
    H.box("smooth", 16, 7.85, 0.7, 32.4, 1.1, 1.9, "#ddd3b6");
    H.box("smooth", 16, 8.95, 0.8, 33, 0.3, 2.3, "#e9e0c6");
    H.box("plaster", 16, 9.2, 0.2, 13, 2.7, 1.4, "#cfc7ab");
    H.box("smooth", 16, 11.9, 0.3, 13.6, 0.3, 1.8, "#e9e0c6");
    H.sign("INPT", 16, 10.55, 0.96, 1.25, { font: "700 180px 'League Gothic', Impact, sans-serif", space: 16, power: 1.6 });
    H.box("smooth", 17.78, 0.6, 0.2, 2.6, 5, 0.3, "#e9e0c6");
    for (const s of [-1, 1]) {
      H.box("wood", 17.78 + s * 0.48, 0.62, 0.32, 0.93, 3.4, 0.12, "#5c3018");
      for (const [yy, hh] of [[0.95, 0.9], [2.1, 1.6]]) H.box("wood", 17.78 + s * 0.48, yy, 0.39, 0.6, hh, 0.04, "#7a4526");
    }
    H.pane(ROOM.hall, 17.78, 4.1, 0.37, 1.9, 1.1);
    H.wallPool(17.78, 3, 7, 7, "#ffc06a", 0.4, 0.4);
    H.floor(17.78, 3.2, 5, 4, "#ffc06a", 0.5);
    doorSpot(H, "inpt", 17.78, "study");
    const s = spots.at(-1);
    s.pos.x += 1.6;
    s.wide = true;
  } });
  house({ side: -1, z: -29, w: 14, floors: 4, tone: "#dccdb0", trim: "#f4eee0", shutters: GREEN, seed: 5, lit: 0.4, deco: true, frieze: true, balconies: (f, c) => c % 2 === 0, build(H) {
    shop(H, 3.6, 5, { open: true, sign: "CAFÉ", arabic: "مقهى", colour: "#ffd48a" });
    shop(H, 10.4, 5, { sign: "TABAC", colour: "#ff9d7a" });
    H.wallPool(7, 8, 16, 12, "#ff9a5a", 0.06);
  } });
  house({ side: -1, z: -44, w: 34, floors: 1, gh: 5.6, tone: "#c79a4c", trim: "#eedcae", seed: 8, bare: true, noCornice: true, build(H) {
    ["chart", "churn", "social-data", "bertopic", "electricity"].forEach((id, i) => vitrine(H, id, 3.6 + i * 6.7));
    for (let i = 0; i < 6; i++) H.box("smooth", 0.3 + i * 6.68, 0, 0.18, 0.55, 5.6, 0.4, "#e2c98e");
    H.ledge(5.3, 0.35, 0.8);
    const tri = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(6.6, 0), new THREE.Vector2(6.6, 2.7)]);
    const wedge = new THREE.ExtrudeGeometry(tri, { depth: 11.5, bevelEnabled: false });
    for (let i = 0; i < 5; i++) {
      H.geo("plaster", wedge, 0.3 + i * 6.7, 5.6, -11.8, "#b98a40");
      H.pane(ROOM.office, 0.3 + i * 6.7 + 4.6, 6, 0.0 - 0.27, 3, 1.1);
      H.box("metal", 0.3 + i * 6.7 + 4.6, 5.92, -0.24, 3.2, 0.08, 0.1, "#2a3331");
    }
    H.box("smooth", 17, 4.1, 0.2, 9.4, 1.02, 0.2, "#141a1a");
    H.sign(texts.workshop, 17, 4.62, 0.34, 0.72, { name: "workshop", space: 10, flicker: 0.05 });
    H.wallPool(17, 4.6, 16, 4, "#ffdf9a", 0.2, 0.32);
  } });
  house({ side: -1, z: -82, w: 16, floors: 5, tone: "#e3ded2", trim: "#f6f2e8", shutters: "#3d6f86", seed: 12, lit: 0.38, bands: true, deco: true, cols: 5, balconies: (f, c) => c === 0 || c === 4, build(H) {
    H.bay(8, 1.75, H.gh, H.top);
    H.door(8, 1.9, 2.7);
    shop(H, 3, 4, { sign: "BARBIER", colour: "#a6f0d6", open: true, awning: false });
    shop(H, 13, 4, { sign: "PHOTO", colour: "#ffe3a6" });
    blade(H, "HÔTEL", 6, 10.2, 5.4, "#ff6b57");
    H.wallPool(6, 10, 9, 9, "#ff5a48", 0.2);
  } });
  house({ side: -1, z: -99, w: 26, floors: 4, gh: 5.4, tone: "#e2d8bb", trim: "#f3ead0", shutters: GREEN, seed: 17, lit: 0.34, cols: 8, balconies: (f, c) => (f === 1 ? c > 0 && c < 7 : f === 3 && (c === 2 || c === 5)), noCornice: true, build(H) {
    // horseshoe arches over the ground floor
    const arch = new THREE.Shape();
    arch.moveTo(0, 0).lineTo(5.2, 0).lineTo(5.2, 4.9).lineTo(0, 4.9).lineTo(0, 0);
    const hole = new THREE.Path();
    hole.moveTo(0.75, 0).lineTo(0.75, 2.5).absarc(2.6, 2.75, 1.95, Math.PI + 0.13, -0.13, true).lineTo(4.45, 0).lineTo(0.75, 0);
    arch.holes.push(hole);
    const ring = new THREE.ExtrudeGeometry(arch, { depth: 0.5, bevelEnabled: false, curveSegments: 24 });
    for (let i = 0; i < 5; i++) H.geo("smooth", ring, i * 5.2, 0, 0.3, "#efe5c8");
    H.box("zellige", 13, 4.9, 0.45, 26, 0.75, 0.75, 0xffffff, "world", 1.5);
    H.box("zellige", 13, 0, 0.12, 26, 1.1, 0.2, 0xffffff, "world", 1.5);
    vitrine(H, "agents", 7.8, 2.9);
    H.door(18.2, 1.9, 2.8);
    doorSpot(H, "Exakis Nelite", 18.2);
    H.box("smooth", 13, 5.75, 0.5, 11, 0.95, 0.3, "#13201d");
    H.sign("EXAKIS NELITE", 13, 6.24, 0.68, 0.66, { space: 6 });
    H.ledge(H.top - 0.1, 0.3, 1);
    for (let i = 0; i < 65; i++) H.geo("wood", CYL, 0.2 + i * 0.4, H.top + 0.45, 0.35, i % 2 ? "#1c6b50" : "#17583f", { s: [0.17, 1.5, 0.17], rot: [1.05, 0, 0] });
    H.box("plaster", 13, H.top + 0.2, -1.2, 26, 1.1, 0.4, "#e2d8bb");
  } });
  house({ side: -1, z: -128, w: 20, floors: 4, tone: "#d8cbb4", trim: "#f3ecdc", shutters: "#235a72", seed: 23, lit: 0.36, deco: true, frieze: true, balconies: (f, c) => (f + c) % 3 === 0, build(H) {
    shop(H, 4.2, 5.4, { sign: "POISSONS", colour: "#9fe3e8" });
    shop(H, 10.6, 5, { open: true, sign: "THÉ", arabic: "أتاي", colour: "#b6ec9c" });
    H.door(16.4);
  } });
  // right side
  house({ side: 1, z: 6, w: 20, floors: 4, tone: "#e6e0d2", trim: "#f7f3e9", shutters: "#2f6b5a", seed: 31, lit: 0.36, deco: true, cols: 6, balconies: (f, c) => c === 1 || c === 4, build(H) {
    H.bay(1.7, 1.45, H.gh, H.top);
    H.bay(18.3, 1.45, H.gh, H.top);
    shop(H, 5, 6, { open: true, kind: 1, sign: "PHARMACIE", colour: "#7dffb0", awning: false });
    H.door(12.2);
    shop(H, 16.8, 4.6, { sign: "TAILLEUR", colour: "#ffe3a6" });
    H.box("glow", 1.2, 5, 0.9, 0.16, 0.42, 1.2, "#2be07c");
    H.box("glow", 1.2, 4.6, 0.9, 0.16, 1.2, 0.42, "#2be07c");
    H.wallPool(1.4, 5, 7, 7, "#2be07c", 0.24);
  } });
  house({ side: 1, z: -15, w: 16, floors: 3, tone: "#c98a70", trim: "#f3e2c6", deco: true, frieze: true, shutters: "#f0e2c4", seed: 37, lit: 0.3, build(H) {
    H.box("wood", 10.4, 0.6, 0.14, 8, 2.6, 0.2, "#2f5a55");
    for (let i = 0; i < 3; i++) {
      const g = H.group(7.8 + i * 2.6, 1.55, 0.34);
      const set = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.15, 0.3), new THREE.MeshStandardMaterial({ color: "#20282a", roughness: 0.4 }));
      const scr = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ color: "#8fd6c4" }));
      scr.scale.set(1.36, 0.92, 1);
      scr.position.z = 0.16;
      g.add(set, scr);
      const hues = ["#8fd6c4", "#e9f2d0", "#5fa7b8", "#f0c58a", "#c8e6d4"];
      moving.push((t) => scr.material.color.set(hues[Math.floor(t * (3 + i) + i * 2) % 5]).multiplyScalar(0.62 + Math.sin(t * 23 + i) * 0.05));
    }
    H.floor(10.4, 2.2, 10, 4.4, "#8fe0d0", 0.42);
    H.wallPool(10.4, 1.8, 11, 5, "#8fe0d0", 0.2, 0.2);
    H.geo("awning", BOX, 10.4, 3.5, 1, 0xffffff, { s: [8.4, 0.04, 1.9], rot: [0.36, 0, 0], uv: [0, 0, 4, 1] });
    H.sign("3W MEDIA", 10.4, 4.5, 0.3, 0.75, { colour: "#fff0c8" });
    H.door(3.2, 1.7, 2.7, { c: "#7c1f1a" });
    doorSpot(H, "3W Media", 3.2);
    blade(H, "MEDIA", 15.2, 8.4, 5, "#ff8a5e");
    H.wallPool(14, 8, 7, 8, "#ff7a4a", 0.2);
    for (const [x, h] of [[4, 3], [6.5, 2]]) {
      H.box("metal", x, H.top + 1, -2, 0.06, h, 0.06, "#58605c");
      for (let k = 0; k < 3; k++) H.box("metal", x, H.top + h - k * 0.35, -2, 1.3 - k * 0.3, 0.04, 0.04, "#58605c");
    }
  } });
  house({ side: 1, z: -34, w: 26, floors: 6, gh: 5.6, tone: "#a9ada9", trim: "#d3d5cc", plinth: "#3a4442", roof: false, seed: 41, lit: 0.5, cols: 9, noCornice: true, build(H) {
    for (let i = 0; i <= 18; i++) H.box("smooth", i * (26 / 18), 5.7, 0.2, 0.28, H.top - 5 + (i > 4 && i < 14 ? 4.6 : 0), 0.46, "#cfd2c8");
    H.box("plaster", 13, H.top, -4, 14, 4.4, 8, "#9da29e");
    H.box("plaster", 13, H.top + 4.4, -4.6, 8, 3.4, 6, "#9da29e");
    H.box("metal", 13, H.top + 7.8, -4.6, 0.2, 7, 0.2, "#9aa59a");
    H.box("glow", 13, H.top + 14.8, -4.6, 0.32, 0.32, 0.32, "#ff3b2a");
    for (let i = 0; i < 4; i++) H.pane(ROOM.home, 8.6 + i * 2.95, H.top + 1.2, 0.03, 1.3, 2);
    H.box("smooth", 13, 4.1, 0.24, 26, 1.25, 0.4, "#0e1414");
    H.sign("BLACKSTONE EIT", 13, 4.72, 0.48, 0.78, { space: 8 });
    vitrine(H, "archive", 5.6, 3.2);
    H.door(16.6, 2.1, 2.8, { c: "#2a2320" });
    doorSpot(H, "BlackStone Eit", 16.6);
    H.wallPool(13, 4.7, 22, 5, "#ffe0a0", 0.3, 0.46);
    H.wallPool(13, 12, 24, 16, "#bfe0d0", 0.12, 0.48);
  } });
  house({ side: 1, z: -61, w: 14, floors: 3, tone: "#e0cba4", trim: "#f6edd8", shutters: GREEN, seed: 47, lit: 0.4, deco: true, frieze: true, balconies: (f, c) => c === 1 || c === 2, build(H) {
    shop(H, 3.6, 5, { open: true, kind: 2, sign: "ÉPICERIE", arabic: "بقالة", colour: "#ffd48a" });
    shop(H, 10.4, 5, { sign: "LIBRAIRIE", colour: "#ffe9c2" });
  } });
  house({ side: 1, z: -79, w: 28, floors: 5, gh: 5, fh: 3.3, tone: "#dcdcd0", trim: "#f2f0e6", seed: 53, bare: true, roof: false, build(H) {
    for (let f = 1; f < 5; f++) {
      const y = 5 + (f - 1) * 3.3 + 0.9;
      H.box("smooth", 14, y - 0.45, 0.3, 28.6, 0.35, 0.9, "#eeead6");
      H.box("smooth", 14, y + 1.75, 0.24, 28.4, 0.28, 0.7, "#eeead6");
      for (let i = 0; i < 17; i++) {
        const lit = H.r() < 0.46;
        H.pane(lit ? ROOM.office : ROOM.dark, 0.95 + i * 1.63, y, 0.04, 1.55, 1.72);
      }
      H.wallPool(14, y + 0.9, 26, 4, "#fff0c0", 0.08, 0.1);
    }
    for (let i = 0; i < 7; i++) H.box("metal", 4 + i * 3.3, H.top + 1.1, -0.6, 0.1, 1.5, 0.1, "#2a3331");
    H.sign("DXC TECHNOLOGY", 14, H.top + 3.1, -0.5, 1.45, { space: 10, power: 1.7 });
    vitrine(H, "insurance-rag", 6.4, 3);
    for (const x of [0.4, 3.6, 9.2, 13.4, 22.6, 27.6]) H.box("smooth", x, 0, 0.16, 0.62, 5, 0.42, "#eeeade");
    H.box("smooth", 14, 4.55, 0.3, 28.4, 0.5, 0.7, "#f2f0e6");
    for (const [x, ww] of [[1.98, 2.2], [11.3, 3.1], [25.1, 4]]) {
      H.pane(ROOM.office, x, 1.0, 0.05, ww, 2.7);
      H.box("smooth", x, 0.86, 0.14, ww + 0.3, 0.14, 0.3, "#f2f0e6");
      H.floor(x, 1.9, ww + 1.4, 3.4, "#dfeee6", 0.2);
    }
    H.box("smooth", 18, 3.4, 1.1, 5.4, 0.3, 2.2, "#eeead6");
    H.door(18, 2.2, 2.7, { c: "#24403c" });
    doorSpot(H, "DXC Technology", 18);
  } });
  house({ side: 1, z: -108, w: 17, floors: 4, tone: "#dfd3bf", trim: "#f5efe2", shutters: "#7a3a2c", seed: 59, lit: 0.36, deco: true, cols: 5, piers: 5, balconies: (f, c) => c === 1 || c === 3, build(H) {
    H.bay(8.5, 1.5, H.gh, H.top);
    shop(H, 4, 5.6, { sign: "CINÉMA", arabic: "سينما", colour: "#ff7a66", open: true, kind: 3, awning: false });
    H.door(9.6);
    shop(H, 14, 4.4, { sign: "RADIO", colour: "#ffe3a6" });
    blade(H, "CINÉMA", 0.9, 9.4, 6, "#ff6b57");
    H.wallPool(1.4, 9, 8, 9, "#ff5a48", 0.18);
  } });
  house({ side: 1, z: -128, w: 24, floors: 2, gh: 4.6, fh: 3.4, tone: "#d5d8cc", trim: "#f0efe4", seed: 61, roof: false, lit: 0.6, cols: 7, build(H) {
    H.geo("smooth", new THREE.SphereGeometry(4.6, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), 8, H.top + 1.1, -5.6, "#c9d2bd");
    H.geo("glow", new THREE.SphereGeometry(4.66, 8, 18, 1.4, 0.32, 0.15, 1.3), 8, H.top + 1.1, -5.6, "#ffd890");
    H.geo("metal", CYL, 8, H.top + 6.2, -2.6, "#d0c9b4", { s: [0.42, 5, 0.42], rot: [0.75, 0, 0] });
    for (let i = 0; i < 4; i++) {
      H.geo("metal", BOX, 15.4 + i * 2, H.top + 2, -2.4, "#1d3f63", { s: [1.8, 0.06, 2.6], rot: [0.62, 0, 0] });
      H.box("metal", 15.4 + i * 2, H.top + 0.9, -3.1, 0.08, 1.4, 0.08, "#9aa59a");
    }
    H.box("smooth", 8, 3.5, 0.2, 7, 0.95, 0.24, "#13201d");
    H.sign(texts.lab, 8, 3.98, 0.36, 0.66, { name: "lab", space: 8, colour: "#e2ffd8" });
    H.door(8, 1.9, 2.5, { c: "#24403c" });
    doorSpot(H, "lab", 8, "study");
    H.box("metal", 17.6, 0, 0.6, 3.4, 2.1, 1, "#3d4a47");
    for (let i = 0; i < 6; i++) H.box("glow", 16.4 + i * 0.48, 0.6, 1.12, 0.3, 1.1, 0.04, i < 5 ? "#3fae5a" : "#123a22");
    H.floor(17.6, 2, 4, 3, "#66ff8c", 0.18);
  } });
  // the street carries on behind you, but you do not
  for (const [side, z, w, floors, tone, shutters, seed] of [[-1, 24, 17, 4, "#d9c6a8", GREEN, 71], [-1, 42, 17, 3, "#e2ddcf", "#74382a", 72], [-1, 62, 19, 5, "#d6cbb6", GREEN, 73], [1, 24, 17, 5, "#e6e0d2", "#235a72", 74], [1, 42, 17, 4, "#cf9c84", GREEN, 75], [1, 62, 19, 3, "#dcdcd0", "#74382a", 76]]) house({ side, z, w, floors, tone, shutters, seed, lit: 0.36, deco: seed % 2 === 0, frieze: seed % 3 === 0, trim: "#f4eddc", build(H) { shop(H, w * 0.28, 5, {}); shop(H, w * 0.74, 5, { open: seed % 2 === 0, kind: seed % 4 }); } });
  batch.add("plaster", BOX, mat4(0, 10, 80, 60, 20, 10), "#8c7f6c");
  block(-40, 40, 12, 14);

  /* ---- behind the first row: the rest of the town ---- */
  {
    const r = rand(77);
    const far = [];
    const rim = (x, y, z, w, d, c) => {
      for (const e of [-1, 1]) {
        batch.add("smooth", BOX, mat4(x + e * (w / 2 - 0.1), y + 0.3, z, 0.2, 0.7, d), c);
        batch.add("smooth", BOX, mat4(x, y + 0.3, z + e * (d / 2 - 0.1), w, 0.7, 0.2), c);
      }
    };
    for (let i = 0; i < 34; i++) {
      const s = i % 2 ? 1 : -1;
      const z = 10 - Math.floor(i / 2) * 9.6;
      const h = 13 + r() * 16;
      const x = s * (30 + r() * 12);
      const bw = 12 + r() * 6;
      const tone = pick(r, ["#d3d0c3", "#c9bca3", "#c2a892", "#c6cbc5"]);
      far.push([mat4(x, h / 2, z, bw, h, 9.4), tone]);
      rim(x, h, z, bw, 9.4, tone);
      // the way up to the roof, and a tank
      const hx = x + (r() - 0.5) * (bw - 5);
      batch.add("smooth", BOX, mat4(hx, h + 1.2, z - 2, 3, 2.4, 2.6), tone);
      if (r() < 0.5) batch.add("glow", BOX, mat4(hx, h + 1.9, z - 0.68, 0.5, 0.16, 0.06), "#c98f45");
      if (r() < 0.7) batch.add("smooth", CYL, mat4(x + (r() - 0.5) * (bw - 4), h + 0.9, z + 2.4, 0.8, 1.7, 0.8), "#5d7f92");
    }
    // and the town beyond, as far as the haze lets you see
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 21; j++) {
          if (r() < 0.1) continue;
          const h = 8 + r() * 9 + (r() < 0.08 ? 16 : 0);
          far.push([mat4(s * (52 + i * 15 + r() * 3), h / 2 - 0.3, 132 - j * 14 + r() * 2, 11 + r() * 3, h, 10 + r() * 3), pick(r, ["#cfcabb", "#c6b89e", "#d9d5c8", "#bfa58e", "#c9cdc6"])]);
        }
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) far.push([mat4(-64 + i * 16, 5 + r() * 4, 92 + j * 15, 12, 12 + r() * 9, 11), pick(r, ["#cfcabb", "#c6b89e", "#d9d5c8"])]);
    const town = new THREE.InstancedMesh(BOX, rooms.distant(new THREE.MeshStandardMaterial({ roughness: 0.95 })), far.length);
    const tint = new THREE.Color();
    far.forEach(([m, c], i) => {
      town.setMatrixAt(i, m);
      town.setColorAt(i, tint.set(c));
    });
    town.frustumCulled = false;
    root.add(town);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(560, 420).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#2a3032", roughness: 1 }));
    ground.position.set(0, -0.3, 33);
    root.add(ground);
    // a minaret on the skyline
    const mx = -58;
    const mz = -150;
    batch.add("smooth", BOX, mat4(mx, 26, mz, 8, 52, 8), "#a9a48e");
    batch.add("zellige", BOX, mat4(mx, 48, mz, 8.3, 4, 8.3), 0xffffff, "world", 3);
    batch.add("smooth", BOX, mat4(mx, 56, mz, 4.6, 9, 4.6), "#b9b49c");
    batch.add("glow", BOX, mat4(mx, 57, mz, 4.7, 1.4, 1.2), "#8a7040");
    batch.add("metal", new THREE.ConeGeometry(2.4, 5, 4), mat4(mx, 63, mz, 1, 1, 1, 0, Math.PI / 4, 0), "#2f8a66");
    batch.add("glow", new THREE.SphereGeometry(0.5, 8, 6), mat4(mx, 66.4, mz), "#ffd48a");
  }

  /* ---- ground ---- */
  const asphalt = new THREE.MeshStandardMaterial({ map: tex.asphalt, normalMap: tex.reliefs.asphalt, roughness: 0.5, metalness: 0.05, color: "#9aa3a2" });
  const flat = (w, d, x, z, m, rep, y = 0) => {
    const g = new THREE.PlaneGeometry(w, d);
    const u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * w) / rep, (u.getY(i) * d) / rep);
    const mesh = new THREE.Mesh(g, m);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };
  flat(18.2, 246, 0, -39, asphalt, 7);
  flat(140, 12, 0, -160, asphalt, 7, 0.002);
  for (const s of [-1, 1]) {
    batch.add("paving", BOX, mat4(s * 7.2, KERB / 2, -38, 4.4, KERB, 232), "#c9c9bd", "world", 3);
    for (let z = 70; z > -153; z -= 1.5) batch.add("smooth", BOX, mat4(s * 5.05, KERB / 2 + 0.005, z, 0.3, KERB + 0.02, 1.46), "#a9a89a");
    batch.add("paving", BOX, mat4(s * 40, KERB / 2, -153.2, 70, KERB, 2.4), "#c9c9bd", "world", 3);
  }
  batch.add("paving", BOX, mat4(0, KERB / 2, -172, 150, KERB, 12), "#cfcabb", "world", 3);
  for (let z = 70; z > -150; z -= 5) batch.add("smooth", BOX, mat4(0, 0.004, z, 0.16, 0.012, 2.2), "#d8d4c2");
  for (let x = -60; x < 60; x += 5) batch.add("smooth", BOX, mat4(x, 0.008, -160, 2.2, 0.012, 0.16), "#d8d4c2");
  for (const z of [-32.5, -80, -126.5, -152]) for (let i = 0; i < 9; i++) batch.add("smooth", BOX, mat4(-4 + i, 0.006, z, 0.5, 0.014, 3), "#cfcbb9");
  for (const [x, z] of [[1.4, -8], [-2, -40], [2.2, -70], [-1.2, -101], [1, -138]]) batch.add("metal", CYL, mat4(x, 0.008, z, 0.36, 0.016, 0.36), "#30383a");

  /* ---- lamps ---- */
  const lamps = [];
  for (const [s, z] of [[-1, 0], [1, -14.5], [-1, -29], [1, -38], [-1, -58], [1, -72.5], [-1, -87], [1, -94.5], [-1, -112], [1, -130.5], [-1, -145]]) lamps.push([s * 5.5, z, s]);
  for (const x of [-26, -13, 0, 13, 26]) lamps.push([x + 6, -167, 0]);
  const cones = [];
  for (const L of lamps) {
    const [x, z, s] = L;
    const iron = "#17211f";
    const arm = s ? -s : 0;
    batch.add("metal", CYL, mat4(x, KERB + 0.4, z, 0.16, 0.8, 0.16), iron);
    batch.add("metal", CYL, mat4(x, KERB + 0.86, z, 0.2, 0.1, 0.2), iron);
    batch.add("metal", CYL, mat4(x, KERB + 2.8, z, 0.07, 4.6, 0.07), iron);
    const dx = arm ? arm * 1.5 : 0;
    const dz = arm ? 0 : 1.2;
    batch.add("metal", CYL, mat4(x + dx / 2, KERB + 5.12, z + dz / 2, 0.045, 1.6, 0.045, arm ? 0 : Math.PI / 2 - 0.12, 0, arm ? arm * -(Math.PI / 2 - 0.12) : 0), iron);
    for (const k of [0.4, 0.8]) batch.add("metal", new THREE.TorusGeometry(0.22, 0.025, 6, 16, Math.PI * 1.4), mat4(x + dx * k * 0.6, KERB + 4.8, z + dz * k * 0.6, 1, 1, 1, 0, arm ? 0 : Math.PI / 2, 0), iron);
    batch.add("metal", new THREE.ConeGeometry(0.42, 0.3, 16), mat4(x + dx, KERB + 5.16, z + dz), iron);
    batch.add("glow", new THREE.SphereGeometry(0.19, 14, 10), mat4(x + dx, KERB + 4.93, z + dz), "#fff0c4");
    L.head = new THREE.Vector3(x + dx, KERB + 4.95, z + dz);
    floorPool(x + dx, z + dz, 11, 11, "#ffd29a", 0.5, 0.03);
    if (s) floorPool(x + s * 1.6, z + dz, 5.6, 10, "#ffd88f", 0.34, KERB + 0.03);
    if (s) pool(mat4(s * (FRONT - 0.32), 3.1, z, 10, 8.4, 1, 0, -s * Math.PI / 2, 0), "#ffcf84", 0.5);
    if (s) block(x - 0.15, x + 0.15, z - 0.15, z + 0.15);
    things.push({ kind: "lamp", at: [x, KERB, z], size: [0.5, 5.4, 0.5] });
    cones.push(L.head);
  }
  const coneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { power: { value: 0.2 }, tint: { value: new THREE.Color("#ffdf9c") } },
    vertexShader: "varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 p = modelViewMatrix * instanceMatrix * vec4(position,1.); vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = normalize(-p.xyz); vY = uv.y; gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform float power; uniform vec3 tint; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float a = e * pow(vY, 1.35) * power; gl_FragColor = vec4(tint * a * 2.0, a); }",
  });
  const coneGeo = new THREE.ConeGeometry(3.1, 4.9, 32, 1, true).translate(0, -2.45, 0);
  const coneMesh = new THREE.InstancedMesh(coneGeo, coneMat, cones.length);
  cones.forEach((p, i) => coneMesh.setMatrixAt(i, mat4(p.x, p.y, p.z)));
  coneMesh.renderOrder = 5;
  coneMesh.frustumCulled = false;
  root.add(coneMesh);

  /* ---- strings of bulbs across the road ---- */
  for (const z of [-22, -52, -66, -92, -114]) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const f = i / 24;
      const x = -8.8 + f * 17.6;
      const y = 7.4 - Math.sin(f * Math.PI) * 1.5;
      pts.push(new THREE.Vector3(x, y, z + Math.sin(f * 3) * 0.6));
      if (i > 0 && i < 24) batch.add("glow", new THREE.SphereGeometry(0.075, 8, 6), mat4(x, y - 0.14, z + Math.sin(f * 3) * 0.6), i % 4 === 0 ? "#ff7a55" : i % 4 === 2 ? "#a8f0cf" : "#ffe2a0");
    }
    batch.add("metal", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.018, 4), mat4(0, 0, 0), "#0d1413");
    floorPool(0, z, 16, 5, "#ffd9a0", 0.16, 0.034);
  }

  /* ---- street furniture ---- */
  const r = rand(5);
  const bench = (x, z, ry) => {
    for (let k = 0; k < 4; k++) batch.add("wood", BOX, mat4(x - 0.17 + k * 0.12, KERB + 0.47, z, 0.09, 0.05, 1.7), "#7a4526");
    for (let k = 0; k < 3; k++) batch.add("wood", BOX, mat4(x + ry * (0.26 + k * 0.03), KERB + 0.62 + k * 0.14, z, 0.04, 0.1, 1.7), "#8a5230");
    for (const e of [-0.7, 0.7]) batch.add("metal", BOX, mat4(x, KERB + 0.22, z + e, 0.5, 0.44, 0.06), "#17211f");
    block(x - 0.3, x + 0.3, z - 0.9, z + 0.9);
  };
  bench(6.1, -4, 1);
  bench(-6.1, -83, -1);
  bench(6.1, -120, 1);
  const planters = [];
  const planter = (x, z) => {
    planters.push([x, z]);
    batch.add("smooth", BOX, mat4(x, KERB + 0.28, z, 0.7, 0.56, 1.5), "#8f8b7c");
    batch.add("smooth", BOX, mat4(x, KERB + 0.55, z, 0.78, 0.07, 1.58), "#a5a192");
    for (let k = 0; k < 11; k++) {
      const s = 0.26 + r() * 0.14;
      batch.add("leaf", BUSH, mat4(x + (r() - 0.5) * 0.3, KERB + 0.72 + r() * 0.24, z + (k / 10 - 0.5) * 1.25, s, s, s, r() * 6, r() * 6, 0), pick(r, ["#23603f", "#2f7450", "#1a4c36", "#3b7d4c"]));
    }
    block(x - 0.36, x + 0.36, z - 0.76, z + 0.76);
  };
  for (const [x, z] of [[6.1, -34.6], [-6.1, -27], [6.1, -74.2], [-6.1, -129.6], [6.1, -123.4]]) planter(x, z);
  // the cafe spills onto the pavement
  for (const [x, z] of [[-6.4, -35], [-6.4, -37.6], [-6.4, -40.2]]) {
    batch.add("metal", CYL, mat4(x, KERB + 0.72, z, 0.36, 0.03, 0.36), "#c9c4b2");
    batch.add("metal", CYL, mat4(x, KERB + 0.36, z, 0.03, 0.72, 0.03), "#17211f");
    batch.add("glow", CYL, mat4(x + 0.08, KERB + 0.8, z, 0.035, 0.12, 0.035), "#7ac87a");
    batch.add("glow", CYL, mat4(x - 0.1, KERB + 0.8, z + 0.08, 0.035, 0.12, 0.035), "#7ac87a");
    for (const e of [-1, 1]) {
      batch.add("wood", BOX, mat4(x, KERB + 0.45, z + e * 0.66, 0.4, 0.04, 0.4), "#a3342a");
      batch.add("wood", BOX, mat4(x, KERB + 0.72, z + e * 0.86, 0.4, 0.5, 0.04), "#a3342a");
      for (const [a, b] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) batch.add("metal", BOX, mat4(x + a, KERB + 0.22, z + e * 0.66 + b, 0.03, 0.45, 0.03), "#17211f");
    }
    block(x - 0.5, x + 0.5, z - 0.9, z + 0.9);
  }
  // bins, crates, bollards
  for (const [x, z] of [[-6, -46], [6.2, -62], [-6, -98.4], [6.2, -109]]) {
    batch.add("metal", CYL, mat4(x, KERB + 0.42, z, 0.24, 0.84, 0.24), "#24443c");
    batch.add("metal", CYL, mat4(x, KERB + 0.86, z, 0.27, 0.06, 0.27), "#17211f");
    block(x - 0.26, x + 0.26, z - 0.26, z + 0.26);
  }
  for (const [x, z, n] of [[8.2, -32, 3], [8.2, -126.3, 3]]) for (let k = 0; k < n; k++) batch.add("wood", BOX, mat4(x - (k % 2) * 0.1, KERB + 0.22 + Math.floor(k / 2) * 0.46, z + (k % 2) * 0.75, 0.62, 0.42, 0.62, 0, k * 0.2, 0), "#8a5a34");
  // newsstand
  {
    const x = 6.1;
    const z = -66.5;
    batch.add("wood", BOX, mat4(x, KERB + 1.2, z, 1.5, 2.4, 2.4), "#1d5a4a");
    batch.add("wood", BOX, mat4(x, KERB + 2.5, z, 2, 0.16, 3), "#13403a");
    batch.add("back", PLANE, mat4(x - 0.76, KERB + 1.6, z, 2, 1.1, 1, 0, -Math.PI / 2, 0), 0xffffff, null);
    batch.add("wood", BOX, mat4(x - 0.95, KERB + 2.28, z, 0.7, 0.05, 2.7, 0, 0, 0.3), "#1d5a4a");
    for (let j = 0; j < 2; j++) for (let k = 0; k < 8; k++) batch.add("smooth", BOX, mat4(x - 0.79, KERB + 1.35 + j * 0.42, z - 0.84 + k * 0.24, 0.02, 0.31, 0.2), pick(r, ["#efe3c4", "#c2402c", "#d9c58e", "#4a8fae", "#1f5a49"]));
    for (let k = 0; k < 7; k++) batch.add("smooth", BOX, mat4(x - 0.86, KERB + 0.86 + (k % 2) * 0.28, z - 0.95 + k * 0.31, 0.05, 0.26, 0.24, 0, 0, 0.3), pick(r, ["#efe3c4", "#c2402c", "#d9c58e", "#4a8fae"]));
    floorPool(x - 1.8, z, 3.4, 4, "#ffb866", 0.4);
    block(x - 0.9, x + 0.9, z - 1.3, z + 1.3);
  }

  /* ---- palms ---- */
  const palmSpots = [[-6.2, -21], [6.2, -21], [-6.2, -42.6], [6.2, -47], [-6.2, -65.2], [6.2, -91], [-6.2, -103.4], [6.2, -139], [-6.2, -142]];
  for (let x = -44; x <= 44; x += 11) if (Math.abs(x - 3) > 3) palmSpots.push([x, -170.5]);
  {
    const trunk = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.12, 2.4, 0.05), new THREE.Vector3(0.1, 4.8, 0), new THREE.Vector3(-0.1, 7, 0)]), 14, 0.17, 8);
    const leaf = [];
    const idx = [];
    const cols = [];
    const nor = [];
    for (let f = 0; f < 19; f++) {
      const a = (f / 19) * Math.PI * 2 + (f % 3) * 0.2;
      const rise = 0.75 - (f % 3) * 0.42;
      const len = 2.7 + (f % 2) * 0.5;
      for (let k = 0; k < 24; k++) {
        const s = k / 23;
        const d = s * len;
        const y = 7 + rise * d - 0.36 * d * d;
        const px = Math.cos(a) * d - 0.1;
        const pz = Math.sin(a) * d;
        for (const e of [-1, 1]) {
          const w = Math.sin(Math.min(1, s * 1.15) * Math.PI) * 0.78 + 0.03;
          const o = leaf.length / 3;
          const qx = px - Math.sin(a) * e * w + Math.cos(a) * 0.3;
          const qz = pz + Math.cos(a) * e * w + Math.sin(a) * 0.3;
          const t2 = 0.17;
          leaf.push(px, y, pz, px + Math.cos(a) * t2, y - 0.02, pz + Math.sin(a) * t2, qx, y - w * 0.5, qz);
          for (let q2 = 0; q2 < 3; q2++) {
            nor.push(Math.cos(a) * -0.3, 0.9, Math.sin(a) * -0.3);
            const g = 0.5 + s * 0.5;
            cols.push(0.05 * g, 0.19 * g, 0.1 * g);
          }
          idx.push(o, o + 1, o + 2, o, o + 2, o + 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(leaf, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    g.setIndex(idx);
    const leaves = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), palmSpots.length);
    const trunks = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: "#6b4a30", roughness: 0.95 }), palmSpots.length);
    palmSpots.forEach(([x, z], i) => {
      const s = 0.86 + ((i * 37) % 10) / 34;
      const m = mat4(x, KERB, z, s, s, s, 0, i * 1.7, 0);
      leaves.setMatrixAt(i, m);
      trunks.setMatrixAt(i, m);
      block(x - 0.2, x + 0.2, z - 0.2, z + 0.2);
      things.push({ kind: "palm", at: [x, KERB, z], size: [1.6, 7.6 * s, 1.6] });
      batch.add("smooth", BOX, mat4(x, KERB + 0.03, z, 1.1, 0.08, 1.1), "#4a3a2a");
    });
    leaves.castShadow = trunks.castShadow = true;
    trunks.receiveShadow = true;
    root.add(leaves, trunks);
  }

  /* ---- the two end walls, seen from the sea ---- */
  {
    // a painted advertisement, faded by the salt
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, transparent: true });
    const wall = new THREE.Mesh(PLANE, mat);
    wall.scale.set(10.6, 11.4, 1);
    wall.position.set(-15, 7.6, -148.06);
    wall.rotation.y = Math.PI;
    wall.receiveShadow = true;
    root.add(wall);
    const letter = (title) => {
      mat.map?.dispose();
      mat.map = mural(title);
      mat.needsUpdate = true;
    };
    letter(texts.mural);
    named.push(["mural", letter]);
    pool(mat4(-15, 8.4, -148.12, 15, 15, 1, 0, Math.PI, 0), "#ffd29a", 0.34);
    // the lab: windows and a climbing plant
    const q = rand(404);
    for (const y of [1.3, 5.2])
      for (let k = 0; k < 4; k++) {
        const x = 11 + k * 2.7;
        batch.add("panes", PLANE, mat4(x, KERB + y + 0.95, -152.05, 1.3, 1.9, 1, 0, Math.PI, 0), glass(q(), 1.3, 1.9), [q() < 0.5 ? 4 : 0, 0, q() < 0.5 ? 5 : 1, 1].map((n, i, a) => (i === 2 ? a[0] + 1 : n)));
        batch.add("smooth", BOX, mat4(x, KERB + y - 0.08, -152.14, 1.7, 0.14, 0.26), "#f0efe4");
        batch.add("smooth", BOX, mat4(x, KERB + y + 1.98, -152.1, 1.6, 0.14, 0.2), "#f0efe4");
        for (const s of [-1, 1]) batch.add("smooth", BOX, mat4(x + s * 0.72, KERB + y + 0.95, -152.08, 0.14, 1.95, 0.16), "#f0efe4");
      }
    batch.add("zellige", BOX, mat4(15, KERB + 0.45, -152.1, 12, 0.9, 0.12), 0xffffff, "world", 1.5);
    for (let k = 0; k < 46; k++) {
      const s = 0.3 + q() * 0.34;
      const h = q();
      batch.add("leaf", BUSH, mat4(19.4 + (q() - 0.5) * (1.2 + h * 3), KERB + 0.4 + h * 7.4, -152.2 - q() * 0.2, s, s, s, q() * 6, q() * 6, 0), pick(q, ["#23593a", "#2f6f48", "#1d4a32", "#c93a7e"]));
    }
  }

  /* ---- the sea front ---- */
  for (let x = -70; x <= 70; x += 0.62) if (Math.abs(x) < 70) batch.add("smooth", new THREE.CylinderGeometry(0.075, 0.1, 0.72, 8), mat4(x, KERB + 0.5, -177.4), "#ded6bf");
  batch.add("smooth", BOX, mat4(0, KERB + 0.95, -177.4, 140, 0.18, 0.42), "#ebe3cc");
  batch.add("smooth", BOX, mat4(0, KERB + 0.07, -177.4, 140, 0.14, 0.5), "#ebe3cc");
  batch.add("smooth", BOX, mat4(0, -1.6, -178.2, 140, 3.4, 0.6), "#8f8b7c");
  block(-80, 80, -177, -190);
  block(-80, -34, -152, -190);
  block(34, 80, -152, -190);
  bench(-6, -174.5, 0);
  bench(11, -174.5, 0);
  // lighthouse
  const light = new THREE.Vector3(52, 24.6, -236);
  for (let i = 0; i < 6; i++) batch.add("smooth", new THREE.CylinderGeometry(2.5 - i * 0.2, 2.7 - i * 0.2, 4, 20), mat4(light.x, i * 4, light.z), i % 2 ? "#a3342a" : "#e6dcc2");
  batch.add("glow", new THREE.CylinderGeometry(1.1, 1.1, 1.8, 16), mat4(light.x, light.y - 0.6, light.z), "#fff3cf");
  batch.add("metal", new THREE.ConeGeometry(1.7, 1.6, 16), mat4(light.x, light.y + 1.1, light.z), "#17211f");
  batch.add("smooth", new THREE.ConeGeometry(14, 6, 9), mat4(light.x, -3, light.z + 1), "#4a5450");
  const beamMat = coneMat.clone();
  beamMat.uniforms = { power: { value: 0.2 }, tint: { value: new THREE.Color("#fff0c4") } };
  beamMat.vertexShader = coneMat.vertexShader.replaceAll("instanceMatrix * ", "").replace("mat3(instanceMatrix) * ", "").replace("normalMatrix * mat3(instanceMatrix)", "normalMatrix");
  const beam = new THREE.Group();
  for (const s of [0, Math.PI]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(8, 130, 24, 1, true).translate(0, -65, 0), beamMat);
    m.rotation.set(0, 0, Math.PI / 2);
    const h = new THREE.Group();
    h.rotation.y = s;
    h.add(m);
    beam.add(h);
  }
  beam.position.copy(light);
  root.add(beam);
  moving.push((t) => (beam.rotation.y = t * 0.42));
  // the phone box
  {
    const x = 3;
    const z = -173.6;
    const red = "#b3271e";
    const g = new Batch(1e9);
    const B = (y, h, w, c, key = "metal") => g.add(key, BOX, mat4(0, y + h / 2, 0, w, h, w), c);
    B(0, 0.16, 1.16, "#1b1f1e");
    B(2.32, 0.4, 1.12, red);
    B(2.72, 0.12, 1, red);
    for (const [a, b] of [[-0.47, -0.47], [0.47, -0.47], [-0.47, 0.47], [0.47, 0.47]]) g.add("metal", BOX, mat4(a, 1.24, b, 0.13, 2.2, 0.13), red);
    for (const [sx, sz, ry] of [[0.49, 0, Math.PI / 2], [-0.49, 0, Math.PI / 2], [0, -0.49, 0]]) {
      for (let k = 0; k < 5; k++) g.add("metal", BOX, mat4(sx, 0.5 + k * 0.42, sz, 0.82, 0.04, 0.04, 0, ry, 0), red);
      for (const e of [-0.14, 0.14]) g.add("metal", BOX, mat4(sx + (ry ? 0 : e), 1.24, sz + (ry ? e : 0), 0.03, 2.1, 0.03), red);
    }
    g.add("glow", BOX, mat4(0, 2.26, 0, 0.7, 0.06, 0.7), "#fff0cc");
    g.add("glow", BOX, mat4(0, 2.52, 0.57, 0.86, 0.24, 0.02), "#e8c98c");
    g.add("metal", BOX, mat4(0, 1.45, -0.36, 0.42, 0.62, 0.16), "#20282a");
    g.add("metal", CYL, mat4(0.04, 1.5, -0.26, 0.11, 0.03, 0.11, Math.PI / 2, 0, 0), "#c9c4b2");
    const box = new THREE.Group();
    box.position.set(x, KERB, z);
    g.build(M, box);
    const { map } = lettering("TÉLÉPHONE", { font: "700 90px 'League Gothic', Impact, sans-serif", colour: "#5e120d", halo: 0, space: 6 });
    const plate = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ map, transparent: true }));
    plate.scale.set(0.82, 0.26, 1);
    plate.position.set(0, 2.52, 0.585);
    box.add(plate);
    const hand = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.2, 4, 8), new THREE.MeshStandardMaterial({ color: "#0c0f0f", roughness: 0.3 }));
    hand.rotation.z = Math.PI / 2;
    hand.position.set(-0.02, 1.72, -0.22);
    box.add(hand);
    root.add(box);
    moving.push((t, s) => {
      const on = s.ringing && t % 2.1 < 1;
      hand.position.y = 1.72 + (on ? Math.sin(t * 90) * 0.012 : 0);
      box.rotation.z = on ? Math.sin(t * 70) * 0.004 : 0;
    });
    floorPool(x, z + 0.9, 5, 5, "#ffcf8a", 0.8, KERB + 0.03);
    block(x - 0.62, x + 0.62, z - 0.62, z + 0.62);
    spots.push({ id: "phone", kind: "phone", pos: new THREE.Vector3(x, 0, z + 1.8), look: new THREE.Vector3(x, 1.6, z), out: new THREE.Vector3(0, 0, 1), light: new THREE.Vector3(x, 2.2, z + 0.8) });
  }

  const stars = makeLife({ root, batch, pool, floorPool, block, moving, things });
  for (const [m, c] of stars) pools.add("star", PLANE, m, c, null);

  batch.build(M, root);
  const poolMat = new THREE.MeshBasicMaterial({
    map: paint(128, 128, (g) => {
      const f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      f.addColorStop(0, "#fff");
      f.addColorStop(0.35, "#8a8a8a");
      f.addColorStop(0.7, "#262626");
      f.addColorStop(1, "#000");
      g.fillStyle = f;
      g.fillRect(0, 0, 128, 128);
    }, { repeat: false }),
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const starMat = poolMat.clone();
  starMat.map = starLight();
  starMat.color = poolMat.color; // one dimmer for both
  pools.build({ pool: poolMat, star: starMat }, root, { cast: false, receive: false });

  const reletter = (next) => named.forEach(([name, letter]) => letter(next[name]));

  return { root, M, tex, rooms, reletter, lamps: lamps.map((l) => l.head), spots, things, planters, colliders, moving, neons, poolMat, cones: coneMesh, coneMat, beamMat };
}

/* ---- what stands in each project's window ---- */
const m = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, emissive: c, emissiveIntensity: 0.12, ...o });
const mesh = (g, mat, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, mat);
  o.position.set(x, y, z);
  o.castShadow = false;
  return o;
};
const lensOf = (R) => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.TorusGeometry(R, R * 0.13, 10, 36), m("#c9973a", { metalness: 0.7, roughness: 0.25 })));
  g.add(mesh(new THREE.CircleGeometry(R * 0.95, 32), new THREE.MeshPhysicalMaterial({ color: "#dff4ee", transparent: true, opacity: 0.32, roughness: 0.05 })));
  const h = mesh(new THREE.CylinderGeometry(R * 0.12, R * 0.15, R * 1.5, 12), m("#3a1f12"));
  h.position.set(R * 1.25, -R * 1.25, 0);
  h.rotation.z = Math.PI / 4;
  g.add(h);
  return g;
};
export const PROPS = {
  archive(g) {
    const reel = (R) => {
      const s = new THREE.Shape().absarc(0, 0, R, 0, Math.PI * 2);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        s.holes.push(new THREE.Path().absarc(Math.cos(a) * R * 0.58, Math.sin(a) * R * 0.58, R * 0.21, 0, Math.PI * 2));
      }
      const k = new THREE.Group();
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, curveSegments: 28 });
      k.add(mesh(geo, m("#b9b7aa", { metalness: 0.7, roughness: 0.3 }), 0, 0, 0.07), mesh(geo, m("#8c8a7e", { metalness: 0.7, roughness: 0.3 }), 0, 0, -0.1), mesh(new THREE.CylinderGeometry(R * 0.72, R * 0.72, 0.16, 28).rotateX(Math.PI / 2), m("#2a1d18")));
      return k;
    };
    const a = reel(0.72);
    const b = reel(0.5);
    a.position.set(-0.62, 1.12, 0);
    b.position.set(0.78, 1.28, 0);
    g.add(a, b, mesh(new THREE.BoxGeometry(1.5, 0.5, 0.36), m("#1d6a66"), 0.1, 0.32, 0), mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.42, 20).rotateZ(Math.PI / 2), m("#15191a", { roughness: 0.25 }), -0.82, 0.36, 0));
    return (t) => {
      a.rotation.z = t * 1.3;
      b.rotation.z = -t * 1.9;
    };
  },
  chart(g) {
    const bars = [0.5, 0.85, 0.68, 1.2, 1.02, 1.6].map((h, i) => {
      const b = mesh(new THREE.BoxGeometry(0.28, 1, 0.28), m(i === 5 ? "#c93a26" : "#1c7a78"), -1.05 + i * 0.4, h / 2, 0);
      b.scale.y = h;
      g.add(b);
      return [b, h];
    });
    const l = lensOf(0.42);
    g.add(l);
    return (t) => {
      bars.forEach(([b, h], i) => {
        b.scale.y = h * (0.92 + 0.08 * Math.sin(t * 1.6 + i));
        b.position.y = b.scale.y / 2;
      });
      l.position.set(Math.sin(t * 0.7) * 0.7, 1.15 + Math.sin(t * 1.1) * 0.18, 0.28);
    };
  },
  churn(g) {
    g.add(mesh(new THREE.CylinderGeometry(0.52, 0.72, 0.62, 4, 1).rotateY(Math.PI / 4), m("#1b1a1c", { roughness: 0.22 }), 0, 0.33, 0));
    const dial = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 28).rotateX(1.15), m("#e6dcc2"), 0, 0.42, 0.42);
    g.add(dial);
    const h = new THREE.Group();
    h.add(mesh(new THREE.CapsuleGeometry(0.09, 1, 6, 12).rotateZ(Math.PI / 2), m("#1b1a1c", { roughness: 0.22 })));
    for (const s of [-1, 1]) h.add(mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.2, 20), m("#1b1a1c", { roughness: 0.22 }), s * 0.56, -0.1, 0));
    g.add(h);
    return (t) => {
      const r = t % 3 < 1.1 ? 1 : 0;
      h.position.y = 0.9 + r * (0.1 + Math.abs(Math.sin(t * 30)) * 0.04);
      h.rotation.z = r * Math.sin(t * 44) * 0.05;
    };
  },
  "social-data"(g) {
    const bub = new THREE.Shape();
    bub.moveTo(-0.5, -0.3).lineTo(-0.2, -0.3).lineTo(-0.3, -0.56).lineTo(0.05, -0.3).lineTo(0.5, -0.3).quadraticCurveTo(0.62, -0.3, 0.62, -0.18).lineTo(0.62, 0.24).quadraticCurveTo(0.62, 0.36, 0.5, 0.36).lineTo(-0.5, 0.36).quadraticCurveTo(-0.62, 0.36, -0.62, 0.24).lineTo(-0.62, -0.18).quadraticCurveTo(-0.62, -0.3, -0.5, -0.3);
    const heart = new THREE.Shape();
    heart.moveTo(0, -0.42).bezierCurveTo(-0.75, 0.1, -0.42, 0.55, 0, 0.2).bezierCurveTo(0.42, 0.55, 0.75, 0.1, 0, -0.42);
    const ex = (s, c) => mesh(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, curveSegments: 16 }), m(c));
    const a = ex(bub, "#1c7a78");
    const b = ex(bub, "#f0e4c4");
    const c = ex(heart, "#c93a26");
    b.scale.set(-0.8, 0.8, 0.8);
    g.add(a, b, c);
    for (let i = 0; i < 3; i++) g.add(mesh(new THREE.BoxGeometry(0.16, 0.05, 0.05), m("#f0e4c4"), -0.86 + i * 0.26, 1.28, 0.22));
    return (t) => {
      a.position.set(-0.6, 1.25 + Math.sin(t) * 0.04, 0);
      b.position.set(0.68, 1.6 + Math.sin(t + 2) * 0.05, 0);
      c.position.set(0.55, 0.62, 0.1);
      const s = 0.92 + Math.max(0, Math.sin(t * 5)) * 0.1;
      c.scale.set(s, s, 1);
    };
  },
  bertopic(g) {
    const cs = ["#1c7a78", "#c93a26", "#f0e4c4"];
    for (let i = 0; i < 4; i++) g.add(mesh(new THREE.BoxGeometry(2.5, 0.05, 0.5), m("#5a3018"), 0, 0.02 + i * 0.62, 0));
    for (let i = 0; i < 5; i++) g.add(mesh(new THREE.BoxGeometry(0.05, 1.9, 0.5), m("#5a3018"), -1.25 + i * 0.625, 0.95, 0));
    const env = [];
    for (let r2 = 0; r2 < 3; r2++)
      for (let c = 0; c < 4; c++)
        for (let k = 0; k < 3; k++) {
          const e = mesh(new THREE.BoxGeometry(0.44, 0.3, 0.025), m(cs[[0, 0, 1, 1, 0, 2, 1, 1, 2, 2, 2, 0][r2 * 4 + c]]), -0.94 + c * 0.625 + k * 0.03, 0.23 + r2 * 0.62 + k * 0.03, 0.12 - k * 0.08);
          e.rotation.z = (k - 1) * 0.09;
          g.add(e);
          if (k === 0) env.push(e);
        }
    return (t) => env.forEach((e, i) => (e.position.z = 0.12 + Math.max(0, Math.sin(t * 1.4 - i * 0.5)) * 0.1));
  },
  electricity(g) {
    const glass = new THREE.MeshBasicMaterial({ color: "#ffd98a" });
    const b = mesh(new THREE.SphereGeometry(0.52, 28, 20), glass, 0, 1.36, 0);
    g.add(b, mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.32, 20), m("#b9b7aa", { metalness: 0.8, roughness: 0.3 }), 0, 0.76, 0), mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.6, 24), m("#2a1d18"), 0, 0.3, 0));
    const ps = [-0.95, 0.95].map((x) => {
      const k = new THREE.Group();
      for (const s of [-1, 1]) {
        const leg = mesh(new THREE.BoxGeometry(0.05, 1.8, 0.05), m("#8c8a7e"), s * 0.12, 0.9, 0);
        leg.rotation.z = s * 0.13;
        k.add(leg);
      }
      for (const y of [1.2, 1.5]) k.add(mesh(new THREE.BoxGeometry(0.7, 0.05, 0.05), m("#8c8a7e"), 0, y, 0));
      k.position.x = x;
      g.add(k);
      return k;
    });
    void ps;
    return (t) => glass.color.set("#ffd98a").multiplyScalar(0.95 + 0.3 * Math.sin(t * 1.3) + (Math.sin(t * 31) > 0.96 ? -0.4 : 0));
  },
  "insurance-rag"(g) {
    const pages = [];
    for (let i = 0; i < 15; i++) {
      const p = mesh(new THREE.BoxGeometry(0.95, 0.055, 0.4), m(["#f0e4c4", "#e2d2a8", "#d9c58e"][i % 3]), -0.55 + ((i * 7) % 5) * 0.02, 0.05 + i * 0.062, ((i * 3) % 5) * 0.012);
      p.rotation.y = (((i * 5) % 7) - 3) * 0.035;
      g.add(p);
    }
    const sheet = mesh(new THREE.BoxGeometry(0.85, 1.15, 0.02), m("#fbf3dc", { emissiveIntensity: 0.4 }), 0.68, 0.98, 0.02);
    g.add(sheet);
    for (let i = 0; i < 6; i++) g.add(mesh(new THREE.BoxGeometry(i % 3 === 2 ? 0.4 : 0.62, 0.035, 0.01), m("#4a3a2a"), 0.66, 1.42 - i * 0.16, 0.036));
    const hi = mesh(new THREE.BoxGeometry(0.7, 0.1, 0.012), new THREE.MeshBasicMaterial({ color: "#ffd21f" }), 0.67, 1.1, 0.034);
    g.add(hi);
    const l = lensOf(0.36);
    g.add(l);
    void pages;
    return (t) => {
      l.position.set(0.62 + Math.sin(t * 0.9) * 0.14, 1.16 + Math.sin(t * 0.6) * 0.2, 0.26);
      hi.scale.x = 0.55 + 0.45 * Math.abs(Math.sin(t * 0.8));
    };
  },
  agents(g) {
    // four bells on a board, and a hat waiting for the next call
    g.add(mesh(new THREE.BoxGeometry(2.5, 0.16, 0.14), m("#5a3018"), 0, 2, 0));
    const bells = [0, 1, 2, 3].map((i) => {
      const k = new THREE.Group();
      k.position.set(-0.96 + i * 0.64, 1.92, 0);
      const pts = [[0.02, 0], [0.09, -0.02], [0.14, -0.16], [0.17, -0.34], [0.24, -0.42]].map(([x, y]) => new THREE.Vector2(x, y));
      k.add(mesh(new THREE.LatheGeometry(pts, 24), m("#d8a23a", { metalness: 0.85, roughness: 0.22, side: THREE.DoubleSide })), mesh(new THREE.SphereGeometry(0.05, 10, 8), m("#3a2a1a"), 0, -0.43, 0));
      g.add(k);
      return k;
    });
    const pts = [[0, 0.42], [0.2, 0.44], [0.27, 0.36], [0.3, 0.12], [0.31, 0.06], [0.6, 0.02], [0.62, 0], [0.3, 0]].map(([x, y]) => new THREE.Vector2(x, y));
    const hat = mesh(new THREE.LatheGeometry(pts, 32), m("#8a5a34", { roughness: 0.8, side: THREE.DoubleSide }), 0, 0.62, 0);
    hat.scale.set(1, 1, 0.8);
    g.add(hat, mesh(new THREE.CylinderGeometry(0.305, 0.31, 0.1, 32), m("#b32c20"), 0, 0.74, 0), mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.6, 20), m("#3a1f12"), 0, 0.3, 0));
    return (t) => bells.forEach((b, i) => (b.rotation.z = (t + i * 0.8) % 3.2 < 0.9 ? Math.sin(t * 26) * 0.3 : 0));
  },
};
