// What makes it Casablanca at street level: the lantern passage and its fountain, the orange juice cart, the tea tray,
// mopeds, bougainvillea, people at the café tables, and a couple of cats who live here.
import * as THREE from "three";
import { BOX, CYL, PLANE, mat4, paint, rand } from "./city-kit.js";
import { cat, passer, sitter } from "./city-people.js";

const KERB = 0.16;
const pick = (r, a) => a[Math.floor(r() * a.length)];

// many small leaves on a ball, for pots, hedges and climbers
export const BUSH = (() => {
  const r = rand(91);
  const p = [];
  const n = [];
  for (let k = 0; k < 110; k++) {
    const y = r() * 2 - 1;
    const a = r() * 6.283;
    const d = Math.sqrt(1 - y * y);
    const N = new THREE.Vector3(Math.cos(a) * d, y, Math.sin(a) * d);
    const at = N.clone().multiplyScalar(0.62 + r() * 0.4);
    const u = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(N).normalize();
    const v = N.clone().cross(u).multiplyScalar(0.6).addScaledVector(N, 0.7).normalize();
    const l = 0.17 + r() * 0.14;
    const w = l * 0.25;
    const pts = [at, at.clone().addScaledVector(v, l * 0.42).addScaledVector(u, w), at.clone().addScaledVector(v, l), at.clone().addScaledVector(v, l * 0.42).addScaledVector(u, -w)];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      p.push(pts[i].x, pts[i].y, pts[i].z);
      n.push(N.x, N.y * 0.7 + 0.4, N.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
  return g;
})();

// a woven rug: bands, diamonds, tassels
const rug = (seed) =>
  paint(128, 224, (g, w, h) => {
    const r = rand(seed);
    const c = [["#8c2a22", "#e4c48a", "#1f3b4a"], ["#22476a", "#e9dcc0", "#b0472c"], ["#b86a24", "#f0dfb8", "#5a1f1c"], ["#5a2348", "#e0b86a", "#1f5a5a"]][seed % 4];
    g.fillStyle = c[0];
    g.fillRect(0, 0, w, h);
    for (let y = 8; y < h - 8; ) {
      const b = 8 + Math.floor(r() * 22);
      g.fillStyle = c[Math.floor(r() * 3)];
      g.fillRect(6, y, w - 12, b);
      g.fillStyle = c[Math.floor(r() * 3)];
      const n = 4 + Math.floor(r() * 5);
      for (let i = 0; i < n; i++) {
        const x = 6 + ((i + 0.5) * (w - 12)) / n;
        g.beginPath();
        g.moveTo(x, y + 1);
        g.lineTo(x + b * 0.42, y + b / 2);
        g.lineTo(x, y + b - 1);
        g.lineTo(x - b * 0.42, y + b / 2);
        g.fill();
      }
      y += b + 3;
    }
    g.fillStyle = "rgba(0,0,0,.14)";
    for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  }, { repeat: false });

// the light a pierced lantern throws: rings of small stars
export const starLight = () =>
  paint(256, 256, (g) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, 256, 256);
    for (let ring = 1; ring < 7; ring++)
      for (let k = 0; k < ring * 6; k++) {
        const a = (k / (ring * 6)) * 6.283 + ring * 0.3;
        const x = 128 + Math.cos(a) * ring * 18;
        const y = 128 + Math.sin(a) * ring * 18;
        const s = 3 + ring * 0.9;
        const f = Math.pow(1 - ring / 7.4, 1.1);
        g.fillStyle = `rgba(255,255,255,${f})`;
        g.beginPath();
        for (let q = 0; q < 10; q++) g.lineTo(x + Math.cos(a + (q * Math.PI) / 5) * (q % 2 ? s * 0.45 : s), y + Math.sin(a + (q * Math.PI) / 5) * (q % 2 ? s * 0.45 : s));
        g.fill();
      }
    const f = g.createRadialGradient(128, 128, 0, 128, 128, 120);
    f.addColorStop(0, "rgba(255,255,255,.55)");
    f.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = f;
    g.fillRect(0, 0, 256, 256);
  }, { repeat: false });

// a wall with a horseshoe arch in it
export const arch = (w, h, open, tall) => {
  const s = new THREE.Shape().moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(w / 2, h).lineTo(-w / 2, h).lineTo(-w / 2, 0);
  const R = open / 2;
  const cy = tall - R;
  const p = new THREE.Path().moveTo(-R * 0.86, 0).lineTo(-R * 0.86, cy - R * 0.5).absarc(0, cy, R, Math.PI + 0.53, -0.53, true).lineTo(R * 0.86, 0).lineTo(-R * 0.86, 0);
  s.holes.push(p);
  return s;
};

/* ---- a pierced brass lantern: without a colour it comes without its light ---- */
export const lanterns = (batch) => (x, y, z, s, colour, chain = 0.6) => {
  batch.add("metal", CYL, mat4(x, y + s + chain / 2, z, 0.008, chain, 0.008), "#2a2118");
  batch.add("metal", new THREE.ConeGeometry(0.62, 0.7, 8), mat4(x, y + s * 0.78, z, s, s, s), "#b98a3c");
  batch.add("metal", new THREE.SphereGeometry(0.12, 8, 6), mat4(x, y + s * 1.18, z, s, s, s), "#b98a3c");
  if (colour) batch.add("glow", new THREE.CylinderGeometry(0.56, 0.4, 0.74, 8), mat4(x, y + s * 0.06, z, s, s, s), colour);
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) / 8) * 6.283;
    batch.add("metal", BOX, mat4(x + Math.sin(a) * 0.5 * s, y + s * 0.06, z + Math.cos(a) * 0.5 * s, 0.06 * s, 0.78 * s, 0.05 * s, -0.2 * Math.cos(a), 0, 0.2 * Math.sin(a)), "#8d6628");
  }
  for (const [yy, rr] of [[0.44, 0.59], [-0.32, 0.43], [0.08, 0.53]]) batch.add("metal", new THREE.CylinderGeometry(rr, rr, 0.05, 8), mat4(x, y + yy * s, z, s, s, s), "#b98a3c");
  batch.add("metal", new THREE.ConeGeometry(0.4, 0.34, 8), mat4(x, y - s * 0.5, z, s, s, s, Math.PI), "#b98a3c");
};

export function makeLife({ root, batch, pool, floorPool, block, moving, things }) {
  const r = rand(2024);
  const stars = [];
  const starry = (m, colour, k) => stars.push([m, new THREE.Color(colour).multiplyScalar(k)]);

  const lantern = lanterns(batch);

  /* ---- a gate with a horseshoe arch, facing the street, and what is behind it ---- */
  const gate = (side, z0, w, { wall = "#e9e2d2", open = w - 0.9, tall = 4, h = 6.2 }) => {
    // local X along the street, Z out of the wall
    const at = (m) => m.premultiply(new THREE.Matrix4().makeRotationY(side < 0 ? Math.PI / 2 : -Math.PI / 2).setPosition(side * 9.35, KERB, z0));
    batch.add("plaster", new THREE.ExtrudeGeometry(arch(w + 0.1, h, open, tall), { depth: 0.5, bevelEnabled: false, curveSegments: 22 }), at(mat4(0, 0, -0.25)), wall);
    const ring = arch(open + 0.62, tall + 0.36, open + 0.06, tall + 0.03);
    batch.add("zellige", new THREE.ExtrudeGeometry(ring, { depth: 0.06, bevelEnabled: false, curveSegments: 22 }), at(mat4(0, 0, 0.25)), 0xffffff, "world", 0.7);
    batch.add("smooth", BOX, at(mat4(0, h + 0.1, 0.05, w + 0.1, 0.24, 0.9)), "#f4eee0");
    for (let i = 0; i < Math.floor(w / 0.32); i++) batch.add("wood", CYL, at(mat4(-w / 2 + 0.2 + i * 0.32, h + 0.42, 0.18, 0.14, 0.95, 0.14, 1.0)), i % 2 ? "#1c6b50" : "#17583f");
    return at;
  };

  // the lantern passage, between the workshop and the hotel
  {
    const z = -80;
    const w = 4;
    gate(-1, z, w, { tall: 4.3, open: 3 });
    batch.add("paving", BOX, mat4(-14, KERB / 2, z, 9.6, KERB, w), "#c8bda6", "world", 2.2);
    // the fountain at the end
    const X = -17.6;
    batch.add("plaster", BOX, mat4(X - 0.2, 4, z, 0.5, 8, w), "#e4d7bd");
    batch.add("zellige", BOX, mat4(X + 0.08, 1.5, z, 0.1, 3, w), 0xffffff, "world", 1.3);
    const niche = new THREE.ExtrudeGeometry(arch(2.9, 3.6, 1.7, 2.9), { depth: 0.3, bevelEnabled: false, curveSegments: 20 });
    batch.add("smooth", niche, mat4(X + 0.12, KERB, z, 1, 1, 1, 0, Math.PI / 2, 0), "#f1e8d4");
    batch.add("smooth", BOX, mat4(X + 0.72, KERB + 0.36, z, 1.2, 0.72, 2.5), "#efe6d2");
    batch.add("zellige", BOX, mat4(X + 1.33, KERB + 0.34, z, 0.03, 0.5, 2.4), 0xffffff, "world", 0.8);
    batch.add("metal", CYL, mat4(X + 0.3, KERB + 1.5, z, 0.04, 0.34, 0.04, 0, 0, Math.PI / 2 - 0.2), "#c9973a");
    things.push({ kind: "fountain", at: [X + 0.6, KERB, z], size: [1.4, 3.4, 2.9] });
    const water = { time: { value: 0 } };
    const wet = new THREE.ShaderMaterial({
      uniforms: water, transparent: true, depthWrite: false,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "uniform float time; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9,78.2))) * 43758.5); } void main(){ float s = .5 + .5 * sin(vUv.y * 40. + time * 19. + sin(vUv.x * 9.) * 2.); float e = smoothstep(0., .35, vUv.x) * smoothstep(1., .65, vUv.x); gl_FragColor = vec4(vec3(1.05,.92,.68) * (.5 + s * .8), e * (.42 + .3 * s)); }",
    });
    const jet = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.86), wet);
    jet.position.set(X + 0.5, KERB + 1.06, z);
    jet.rotation.y = Math.PI / 2;
    const basin = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 2.3).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: water,
        vertexShader: "varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
        fragmentShader: `uniform float time; varying vec3 w; void main(){ float d = length(w.xz - vec2(${(X + 0.5).toFixed(2)}, ${z.toFixed(1)})); float q = sin(d * 34. - time * 9.) * exp(-d * 1.6) + sin(w.z * 21. + time * 2.) * .2; gl_FragColor = vec4(mix(vec3(.02,.09,.10), vec3(1.2,.85,.45), smoothstep(.35, 1.1, q)) , 1.); }`,
      }),
    );
    basin.position.set(X + 0.74, KERB + 0.7, z);
    root.add(jet, basin);
    moving.push((t, s) => {
      jet.visible = basin.visible = Math.abs(s.z - z) < 40;
      water.time.value = t;
    });
    // lanterns at every height
    const tints = ["#ffb347", "#ff6a3a", "#4fd0b8", "#ffd27a", "#d9486a", "#5aa7e8"];
    for (let k = 0; k < 13; k++) {
      const x = -10.4 - k * 0.52;
      const zz = z + [-1.1, 0.7, -0.2, 1.25, -0.8, 0.3][k % 6];
      const y = 3.5 + ((k * 7) % 5) * 0.34;
      const c = tints[k % tints.length];
      lantern(x, y, zz, 0.3 + (k % 3) * 0.08, c, 6.6 - y);
      if (k % 3 === 0) {
        starry(mat4(x, 2.6, z - w / 2 + 0.04, 4.2, 4.2, 1), c, 0.42);
        starry(mat4(x, 2.6, z + w / 2 - 0.04, 4.2, 4.2, 1, 0, Math.PI, 0), c, 0.42);
        starry(mat4(x, KERB + 0.03, z, 3.9, 3.9, 1, -Math.PI / 2), c, 0.4);
      }
    }
    for (let k = 0; k < 4; k++) batch.add("metal", BOX, mat4(-10.6 - k * 1.9, 6.6, z, 0.06, 0.06, w), "#2a2118");
    starry(mat4(-7.6, KERB + 0.035, z, 5.5, 5.5, 1, -Math.PI / 2, 0, 0.3), "#ffb347", 0.42);
    pool(mat4(X + 0.36, 2.4, z, 5.6, 6, 1, 0, Math.PI / 2, 0), "#ffb866", 0.55);
    for (const s of [-1, 1]) pool(mat4(-13.4, 2.8, z + s * (w / 2 - 0.03), 11, 7, 1, 0, s < 0 ? 0 : Math.PI, 0), "#ff9a4a", 0.42);
    floorPool(-13.4, z, 10, 4.4, "#ffa552", 0.6);
    // rugs on the walls, pots and drums along the foot
    [0, 1, 2, 3].forEach((k) => {
      const m = new THREE.MeshStandardMaterial({ map: rug(k + 4), roughness: 1, side: THREE.DoubleSide });
      const s = k % 2 ? 1 : -1;
      const o = new THREE.Mesh(PLANE, m);
      o.scale.set(1.3, 2.3, 1);
      o.position.set(-11 - k * 1.45, 1.85, z + s * (w / 2 - 0.05));
      o.rotation.y = s < 0 ? 0 : Math.PI;
      o.receiveShadow = true;
      root.add(o);
    });
    const pot = new THREE.LatheGeometry([[0, 0], [0.16, 0], [0.3, 0.2], [0.33, 0.4], [0.22, 0.62], [0.15, 0.7], [0.2, 0.78]].map(([a, b]) => new THREE.Vector2(a, b)), 16);
    for (let k = 0; k < 9; k++) {
      const s = k % 2 ? 1 : -1;
      const q = 0.6 + r() * 0.5;
      batch.add("smooth", pot, mat4(-10.6 - k * 0.68, KERB, z + s * (w / 2 - 0.34), q, q, q), pick(r, ["#a3573a", "#1d5f74", "#c9b48a", "#8f4a30", "#23604d"]));
    }
    block(-60, -16.3, z - w, z + w);
    block(-17, -9.9, z - w / 2 - 0.1, z - w / 2 + 0.6);
    block(-17, -9.9, z + w / 2 - 0.6, z + w / 2 + 0.1);
    block(-9.7, -9.1, z - w / 2, z - 1.2);
    block(-9.7, -9.1, z + 1.2, z + w / 2);
  }

  // across the road: a flight of steps under bougainvillea
  {
    const z = -77;
    gate(1, z, 4, { wall: "#4f7fa3", tall: 3.9, open: 2.9, h: 5.4 });
    for (let k = 0; k < 11; k++) batch.add("smooth", BOX, mat4(10.6 + k * 0.42, KERB + (k + 1) * 0.1, z, 0.46, 0.2 * (k + 1), 3.9), k % 2 ? "#9db7c4" : "#dfe4df");
    batch.add("plaster", BOX, mat4(15.8, 4, z, 0.4, 8, 4), "#4f7fa3");
    for (const s of [-1, 1]) batch.add("plaster", BOX, mat4(12.6, 1.4, z + s * 1.94, 6.4, 2.8, 0.1), "#5b8bb0");
    batch.add("wood", BOX, mat4(15.52, KERB + 3.6, z, 0.1, 2.6, 1.3), "#1f4f6e");
    lantern(9.0, 4.7, z - 1.75, 0.3, "#ffc46a", 0.7);
    lantern(14.6, 5.4, z, 0.4, "#ffc46a", 1.2);
    pool(mat4(15.55, 4.4, z, 5, 6, 1, 0, -Math.PI / 2, 0), "#ffc27a", 0.5);
    floorPool(8, z, 5, 5, "#ffc27a", 0.34);
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * 5.4 - 2.7;
      const s = 0.3 + r() * 0.3;
      batch.add("leaf", BUSH, mat4(8.95 + r() * 0.5, 5.2 + r() * 0.7 - (Math.abs(a) > 1.6 ? r() * 2.6 : 0), z + a * 0.86, s, s, s, r() * 6, r() * 6, 0), pick(r, ["#b3246a", "#c93a7e", "#8f1c58", "#23593a", "#c93a7e"]));
    }
    block(10.2, 60, z - 2, z + 2);
    block(9, 10.2, z - 2, z - 1.3);
    block(9, 10.2, z + 1.3, z + 2);
  }
  // the other gaps are closed by a garden wall and something green
  for (const [s, z, w] of [[-1, -27.5, 3], [-1, -126.5, 3], [1, -32.5, 3], [1, -126.5, 3]]) {
    batch.add("plaster", BOX, mat4(s * 9.4, 1.7, z, 0.4, 3.4, w + 0.1), "#dcd2bd");
    batch.add("smooth", BOX, mat4(s * 9.38, 3.46, z, 0.62, 0.14, w + 0.1), "#f4eee0");
    batch.add("wood", BOX, mat4(s * 9.16, KERB + 1.15, z, 0.1, 2.3, 1.2), "#1c5a6e");
    batch.add("smooth", BOX, mat4(s * 9.17, KERB + 2.36, z, 0.14, 0.14, 1.5), "#f4eee0");
    for (let k = 0; k < 20; k++) {
      const q = 0.26 + r() * 0.26;
      batch.add("leaf", BUSH, mat4(s * (9.2 + r() * 0.5), 3.5 + r() * 0.5 - (r() < 0.3 ? r() * 1.2 : 0), z + (r() - 0.5) * w, q, q, q, r() * 6, r() * 6, 0), pick(r, ["#23593a", "#2f6f48", "#1d4a32", s > 0 ? "#c93a7e" : "#e3b23c"]));
    }
    block(s * 9, s * 60, z - w / 2, z + w / 2);
  }

  /* ---- the orange juice cart ---- */
  {
    const x = -6.35;
    const z = -94.6;
    const B = (key, X, y, Z, w, h, d, c, ...rot) => batch.add(key, BOX, mat4(x + X, KERB + y, z + Z, w, h, d, ...rot), c);
    B("wood", 0, 0.62, 0, 0.95, 0.5, 2.1, "#1d6f86");
    B("wood", 0, 0.9, 0, 1.05, 0.06, 2.2, "#e7d6ae");
    for (const s of [-1, 1]) {
      batch.add("metal", new THREE.TorusGeometry(0.3, 0.03, 8, 22), mat4(x + s * 0.5, KERB + 0.31, z + 0.6, 1, 1, 1, 0, Math.PI / 2, 0), "#1a1f1f");
      for (let k = 0; k < 6; k++) batch.add("metal", BOX, mat4(x + s * 0.5, KERB + 0.31, z + 0.6, 0.015, 0.58, 0.015, (k * Math.PI) / 6), "#8b8f88");
      for (const e of [-0.95, 0.95]) B("wood", s * 0.44, 1.6, e, 0.05, 1.45, 0.05, "#e7d6ae");
    }
    batch.add("awning", BOX, mat4(x, KERB + 2.38, z, 1.5, 0.04, 2.7, 0, 0, 0.12), 0xffffff, [0, 0, 1.6, 1]);
    for (let k = 0; k < 9; k++) B("awning", 0.72, 2.22, -1.2 + k * 0.3, 0.03, 0.2, 0.28, k % 2 ? "#ffffff" : "#d9d2c0");
    B("glow", 0, 2.2, 0, 0.12, 0.16, 0.12, "#fff0c4");
    floorPool(x + 0.6, z, 4.6, 4.8, "#ffd08a", 0.75);
    pool(mat4(x, KERB + 0.95, z, 2.6, 3.4, 1, -Math.PI / 2), "#ffd08a", 0.5);
    const fruit = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.052, 1), new THREE.MeshStandardMaterial({ color: "#f0821c", roughness: 0.45, emissive: "#7a3000", emissiveIntensity: 0.5 }), 150);
    let i = 0;
    for (let l = 0; l < 5; l++) for (let a = 0; a < 5 - l; a++) for (let b = 0; b < 9 - l; b++) if (i < 150) fruit.setMatrixAt(i++, mat4(x + (a - (4 - l) / 2) * 0.1, KERB + 0.98 + l * 0.084, z + (b - (8 - l) / 2) * 0.1 - 0.4));
    fruit.count = i;
    fruit.frustumCulled = false;
    root.add(fruit);
    for (let k = 0; k < 4; k++) {
      batch.add("metal", CYL, mat4(x + 0.24, KERB + 1.02, z + 0.36 + k * 0.17, 0.045, 0.2, 0.045), "#f6b24a");
    }
    batch.add("metal", CYL, mat4(x - 0.2, KERB + 1.1, z + 0.6, 0.12, 0.34, 0.12), "#c9ccc4");
    block(x - 0.62, x + 0.62, z - 1.15, z + 1.15);
    things.push({ kind: "cart", at: [x, KERB, z], size: [1.5, 2.4, 2.7] }, { kind: "person", at: [x + 0.05, KERB, z + 1.55], size: [0.7, 1.85, 0.6] });
    const seller = passer(3);
    seller.root.position.set(x + 0.05, KERB, z + 1.55);
    seller.root.rotation.y = Math.PI;
    root.add(seller.root);
    block(x - 0.3, x + 0.4, z + 1.2, z + 1.85);
    moving.push((t, s) => (seller.root.visible = Math.abs(s.z - z) < 45));
  }

  /* ---- mopeds ---- */
  const moped = (x, z, yaw, colour) => {
    const at = (X, y, Z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => mat4(X, y, Z, sx, sy, sz, rx, ry, rz).premultiply(new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationZ(0.13)).setPosition(x, KERB, z));
    const tube = (a, b, t, c) => {
      const A = new THREE.Vector3(...a);
      const D = new THREE.Vector3(...b).sub(A);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize());
      const m = new THREE.Matrix4().compose(A.clone().addScaledVector(D, 0.5), q, new THREE.Vector3(t, D.length(), t));
      batch.add("metal", CYL, m.premultiply(at(0, 0, 0, 1, 1, 1)), c);
    };
    for (const zz of [-0.6, 0.6]) {
      batch.add("metal", new THREE.TorusGeometry(0.27, 0.035, 8, 24), at(0, 0.29, zz, 1, 1, 1, 0, Math.PI / 2), "#0c0d0d");
      batch.add("metal", new THREE.TorusGeometry(0.235, 0.012, 6, 24), at(0, 0.29, zz, 1, 1, 1, 0, Math.PI / 2), "#c9ccc4");
      batch.add("metal", CYL, at(0, 0.29, zz, 0.04, 0.12, 0.04, 0, 0, Math.PI / 2), "#c9ccc4");
      for (let k = 0; k < 7; k++) batch.add("metal", BOX, at(0, 0.29, zz, 0.006, 0.46, 0.006, (k * Math.PI) / 7), "#a9ada6");
    }
    tube([0, 0.3, 0.6], [0, 0.98, 0.36], 0.024, colour);
    tube([0, 0.62, 0.46], [0, 0.34, 0.02], 0.045, colour);
    tube([0, 0.34, 0.02], [0, 0.72, -0.26], 0.03, colour);
    tube([0, 0.3, -0.6], [0, 0.34, 0.02], 0.024, colour);
    tube([-0.3, 1.03, 0.28], [0.3, 1.03, 0.28], 0.014, "#c9ccc4");
    batch.add("wood", new THREE.CapsuleGeometry(0.09, 0.32, 4, 10), at(0, 0.8, -0.32, 1.1, 1, 0.7, Math.PI / 2), "#17110d");
    batch.add("metal", BOX, at(0, 0.36, -0.05, 0.16, 0.24, 0.26), "#6d736f");
    batch.add("metal", CYL, at(0, 0.88, 0.47, 0.075, 0.09, 0.075, Math.PI / 2), "#c9ccc4");
    batch.add("metal", BOX, at(0, 0.6, -0.72, 0.26, 0.02, 0.36), "#23292a");
    batch.add("wood", BOX, at(0, 0.74, -0.74, 0.36, 0.26, 0.32), pick(r, ["#8a5a34", "#2a4a5a", "#7a2a22"]));
    for (const e of [-0.27, 0.27]) batch.add("wood", CYL, at(e, 1.03, 0.28, 0.02, 0.1, 0.02, 0, 0, Math.PI / 2), "#0c0d0d");
    things.push({ kind: "moped", at: [x, KERB, z], size: [0.7, 1.15, 1.7] });
    const s = Math.abs(Math.sin(yaw));
    block(x - 0.25 - s * 0.6, x + 0.25 + s * 0.6, z - 0.85 + s * 0.6, z + 0.85 - s * 0.6);
  };
  for (const [x, z, yaw, c] of [[-5.75, -31.6, 0.35, "#1d5f86"], [-5.8, -32.9, 0.3, "#a3342a"], [5.8, -59.8, -0.3, "#d8a63a"], [-5.8, -90.5, 0.2, "#2b6e58"], [5.8, -104.9, -0.35, "#a3342a"], [5.85, -106.1, -0.3, "#3a4550"], [-5.8, -121.5, 0.25, "#d9d2c0"]]) moped(x, z, yaw, c);

  /* ---- at the café tables ---- */
  const guests = [[-6.4, -35.66, 0, 3], [-6.4, -38.26, 0, 8], [-6.4, -36.94, Math.PI, 5], [-6.4, -40.86, 0, 11]].map(([x, z, yaw, seed]) => {
    const g = sitter(seed);
    g.root.position.set(x, KERB, z);
    g.root.rotation.y = yaw;
    root.add(g.root);
    things.push({ kind: "person", at: [x, KERB, z], size: [0.6, 1.4, 0.8] });
    return [g, z];
  });
  // a silver teapot and glasses
  const silver = "#d6d9d2";
  for (const [x, z] of [[-6.4, -35], [-6.4, -37.6]]) {
    batch.add("metal", CYL, mat4(x - 0.05, KERB + 0.745, z - 0.12, 0.19, 0.012, 0.19), silver);
    batch.add("metal", new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.075, 0.05], [0.07, 0.1], [0.03, 0.15], [0.035, 0.16], [0.012, 0.2], [0, 0.23]].map(([a, b]) => new THREE.Vector2(a, b)), 14), mat4(x - 0.05, KERB + 0.75, z - 0.12), silver);
    batch.add("metal", CYL, mat4(x + 0.05, KERB + 0.85, z - 0.12, 0.009, 0.14, 0.009, 0, 0, -0.8), silver);
  }

  /* ---- two cats of the street ---- */
  const strays = [[8.35, -30.9, 1.2, "#8a6a4a"], [-9.3, -28.2, 1.7, "#d2cdc2"]].map(([x, z, yaw, c], i) => {
    const k = cat(c);
    k.root.position.set(x, i ? 3.53 : KERB, z);
    k.root.rotation.y = yaw;
    root.add(k.root);
    things.push({ kind: "cat", at: [x, i ? 3.53 : KERB, z], size: [0.4, 0.42, 0.5] });
    return k;
  });
  let last = 0;
  moving.push((t, s) => {
    const dt = Math.min(0.05, Math.max(0.001, t - last));
    last = t;
    guests.forEach(([g, z], i) => {
      g.root.visible = Math.abs(s.z - z) < 45;
      if (g.root.visible) g.update(t + i * 2.3);
    });
    strays.forEach((k, i) => {
      k.root.visible = Math.abs(s.z - k.root.position.z) < 40;
      if (k.root.visible) k.update(dt, t + i * 5, 0);
    });
  });
  return stars;
}
