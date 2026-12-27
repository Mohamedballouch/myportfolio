// The torch: a beam in the air, and the chalk on the ground that only shows inside it.
// It adds no light of its own; the city lends it one of its lamps.
import * as THREE from "three";

export const SPREAD = 0.36;
const CELL = 128;

// a dry stroke: many short, slightly wrong lines
function stroke(c, pts, w) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2.2);
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      for (let q = 0; q < 5; q++) {
        c.globalAlpha = 0.25 + Math.random() * 0.6;
        const r = 0.6 + Math.random() * 1.7;
        c.fillRect(ax + (bx - ax) * t + (Math.random() - 0.5) * w, ay + (by - ay) * t + (Math.random() - 0.5) * w, r, r);
      }
    }
  }
}
const arc = (x, y, r, from, to, n = 26) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(from + ((to - from) * i) / n) * r, y + Math.sin(from + ((to - from) * i) / n) * r]);

export function makeTorch() {
  const canvas = document.createElement("canvas");
  canvas.width = CELL * 2;
  canvas.height = CELL;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  c.fillStyle = "#fff";
  stroke(c, [[64, 112], [66, 64], [63, 18]], 8);
  stroke(c, [[34, 50], [63, 16], [94, 52]], 8);
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 8;
  // the mark at the end: a ring with the number of the case, or a telephone
  function sign(what) {
    c.globalAlpha = 1;
    c.clearRect(CELL, 0, CELL, CELL);
    const x = CELL * 1.5;
    stroke(c, arc(x, 64, 54, -1.9, 4.7), 6);
    if (what === "phone") {
      stroke(c, arc(x, 84, 34, Math.PI * 1.12, Math.PI * 1.88), 13);
      stroke(c, [[x - 35, 68], [x - 25, 78]], 17);
      stroke(c, [[x + 35, 68], [x + 25, 78]], 17);
    } else {
      // write the number, then rub some of it off again
      c.globalAlpha = 1;
      c.font = "400 78px 'League Gothic', Impact, sans-serif";
      c.textAlign = "center";
      c.fillText(what, x, 92);
      c.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 520; i++) {
        c.globalAlpha = Math.random() * 0.8;
        c.fillRect(x - 40 + Math.random() * 80, 24 + Math.random() * 74, 1 + Math.random() * 2.2, 1 + Math.random() * 1.6);
      }
      c.globalCompositeOperation = "source-over";
    }
    map.needsUpdate = true;
  }

  const u = { map: { value: map }, from: { value: new THREE.Vector4() }, aim: { value: new THREE.Vector3(0, 0, 1) } };
  const chalk = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: u,
    vertexShader: "varying vec2 t; varying vec3 w; void main(){ t = uv; w = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }",
    fragmentShader: `uniform sampler2D map; uniform vec4 from; uniform vec3 aim; varying vec2 t; varying vec3 w;
      void main(){
        vec3 d = w - from.xyz; float l = length(d);
        float seen = smoothstep(${Math.cos(SPREAD * 1.25).toFixed(4)}, ${Math.cos(SPREAD * 0.6).toFixed(4)}, dot(d, aim) / l) * smoothstep(17., 5., l) * from.w;
        float a = texture2D(map, t).a * seen;
        if (a < .01) discard;
        gl_FragColor = vec4(vec3(1.35, 1.28, 1.08) * a, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  chalk.renderOrder = 3;
  chalk.frustumCulled = false;

  // draws arrows along a way of [x, z] points, `floor` giving the height of the ground
  function mark(way, floor, what) {
    sign(what);
    const p = [];
    const uv = [];
    const ix = [];
    const put = (x, z, a, size, cell) => {
      const y = floor(x, z) + 0.022;
      const [s, k] = [Math.sin(a), Math.cos(a)];
      const at = p.length / 3;
      for (const [i, j] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
        // the top of the drawing points the way
        p.push(x + (s * j - k * i) * size, y, z + (k * j + s * i) * size);
        uv.push((cell + (i + 1) / 2) / 2, (j + 1) / 2);
      }
      ix.push(at, at + 2, at + 1, at + 1, at + 2, at + 3);
    };
    const marks = [];
    let left = 1.8;
    for (let n = 1; n < way.length; n++) {
      const [ax, az] = way[n - 1];
      const [bx, bz] = way[n];
      const l = Math.hypot(bx - ax, bz - az);
      const last = n === way.length - 1;
      let s = left;
      for (; s < l - (last ? 1.5 : 0); s += 2.1) {
        const x = ax + ((bx - ax) * s) / l;
        const z = az + ((bz - az) * s) / l;
        put(x, z, Math.atan2(bx - ax, bz - az) + Math.sin(marks.length * 2.4) * 0.09, 0.5, 0);
        marks.push([x, z]);
      }
      left = s - l;
    }
    const [ex, ez] = way[way.length - 1];
    const [bx, bz] = way[way.length - 2] ?? way[0];
    put(ex, ez, Math.atan2(ex - bx, ez - bz || 1e-4), 0.72, 1);
    marks.push([ex, ez]);
    const g = chalk.geometry;
    g.dispose();
    chalk.geometry = new THREE.BufferGeometry();
    chalk.geometry.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    chalk.geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    chalk.geometry.setIndex(ix);
    return marks;
  }

  /* ---- the beam in the wet air ---- */
  const LONG = 8;
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(Math.tan(SPREAD * 0.85) * LONG, 0.024, LONG, 40, 1, true).translate(0, LONG / 2, 0).rotateX(Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { power: { value: 0 } },
      vertexShader: "varying vec3 n; varying vec3 e; varying float s; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; e = -p.xyz; s = position.z; gl_Position = projectionMatrix * p; }",
      fragmentShader: "uniform float power; varying vec3 n; varying vec3 e; varying float s; void main(){ float k = pow(abs(dot(normalize(n), normalize(e))), 1.8); float a = k * power * exp(-s * .3) * smoothstep(8., 5., s); gl_FragColor = vec4(vec3(1., .93, .74) * a, a); }",
    }),
  );
  beam.renderOrder = 5;
  beam.frustumCulled = false;
  chalk.visible = beam.visible = false;
  const to = new THREE.Vector3();
  function shine(from, aim, power) {
    chalk.visible = beam.visible = power > 0.01;
    u.from.value.set(from.x, from.y, from.z, power);
    u.aim.value.copy(aim);
    beam.position.copy(from);
    beam.lookAt(to.copy(from).add(aim));
    beam.material.uniforms.power.value = power * 0.95;
  }
  return { chalk, beam, mark, shine, u };
}
