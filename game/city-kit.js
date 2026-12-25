// Tools for the 3D city: seeded noise, painted textures, and a batcher that turns thousands of
// small parts into a handful of draw calls.
import * as THREE from "three";

export const rand = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export function paint(w, h, draw, { srgb = true, repeat = true } = {}) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
// soft blotches that tile
const blots = (g, w, h, n, r0, r1, colour, r) => {
  for (let i = 0; i < n; i++) {
    const x = r() * w;
    const y = r() * h;
    const s = r0 + r() * (r1 - r0);
    for (const dx of [-w, 0, w])
      for (const dy of [-h, 0, h]) {
        if (x + dx + s < 0 || x + dx - s > w || y + dy + s < 0 || y + dy - s > h) continue;
        const f = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, s);
        f.addColorStop(0, colour(r));
        f.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = f;
        g.fillRect(x + dx - s, y + dy - s, s * 2, s * 2);
      }
  }
};
const speckle = (g, w, h, amount, r) => {
  const im = g.getImageData(0, 0, w, h);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = (r() - 0.5) * amount;
    im.data[i] += v;
    im.data[i + 1] += v;
    im.data[i + 2] += v;
  }
  g.putImageData(im, 0, 0);
};

export function textures() {
  const r = rand(7);
  const plaster = paint(512, 512, (g, w, h) => {
    g.fillStyle = "#d9d6cf";
    g.fillRect(0, 0, w, h);
    blots(g, w, h, 60, 30, 130, (q) => (q() > 0.5 ? "rgba(255,255,250,.20)" : "rgba(70,72,66,.16)"), r);
    for (let i = 0; i < 46; i++) {
      const x = r() * w;
      const len = 60 + r() * 300;
      const y = r() * h;
      const f = g.createLinearGradient(0, y, 0, y + len);
      f.addColorStop(0, `rgba(50,54,50,${0.03 + r() * 0.08})`);
      f.addColorStop(1, "rgba(50,54,50,0)");
      g.fillStyle = f;
      g.fillRect(x, y, 2 + r() * 9, len);
    }
    g.strokeStyle = "rgba(40,42,40,.35)";
    for (let i = 0; i < 7; i++) {
      let x = r() * w;
      let y = r() * h;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 9; k++) g.lineTo((x += (r() - 0.5) * 30), (y += r() * 24));
      g.lineWidth = 0.8;
      g.stroke();
    }
    speckle(g, w, h, 30, r);
  });
  const asphalt = paint(1024, 1024, (g, w, h) => {
    g.fillStyle = "#3a3f40";
    g.fillRect(0, 0, w, h);
    blots(g, w, h, 80, 30, 200, (q) => (q() > 0.5 ? "rgba(96,102,100,.18)" : "rgba(10,12,14,.30)"), r);
    speckle(g, w, h, 46, r);
    g.strokeStyle = "rgba(12,14,16,.75)";
    for (let i = 0; i < 12; i++) {
      let x = r() * w;
      let y = r() * h;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 16; k++) g.lineTo((x += (r() - 0.5) * 60), (y += (r() - 0.3) * 60));
      g.lineWidth = 1 + r() * 2;
      g.stroke();
    }
  });
  const paving = paint(512, 512, (g, w, h) => {
    g.fillStyle = "#777a74";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++)
      for (let x = -1; x < 5; x++) {
        const v = 104 + r() * 34;
        g.fillStyle = `rgb(${v},${v + 1},${v - 5})`;
        g.fillRect(x * 128 + (y % 2) * 64 + 2, y * 64 + 2, 124, 60);
      }
    blots(g, w, h, 40, 20, 110, () => "rgba(20,24,24,.22)", r);
    speckle(g, w, h, 28, r);
  });
  const louvre = paint(64, 256, (g, w, h) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, w, h);
    for (let y = 14; y < h - 12; y += 12) {
      g.fillStyle = "#5c5c5c";
      g.fillRect(8, y, w - 16, 5);
      g.fillStyle = "#d8d8d8";
      g.fillRect(8, y + 5, w - 16, 3);
    }
    g.fillStyle = "#777";
    g.fillRect(0, h / 2 - 4, w, 8);
  });
  const roller = paint(64, 128, (g, w, h) => {
    for (let y = 0; y < h; y += 8) {
      g.fillStyle = "#b9b9b9";
      g.fillRect(0, y, w, 5);
      g.fillStyle = "#4b4b4b";
      g.fillRect(0, y + 5, w, 3);
    }
  });
  const awning = paint(128, 64, (g, w, h) => {
    for (let x = 0; x < 8; x++) {
      g.fillStyle = x % 2 ? "#f0e2bd" : "#fff";
      if (x % 2 === 0) g.fillStyle = "#a02b22";
      g.fillRect(x * 16, 0, 16, h);
    }
  });
  const zellige = paint(256, 256, (g, w, h) => {
    g.fillStyle = "#0d6e74";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const cx = x * 64 + 32;
        const cy = y * 64 + 32;
        const star = (rad, c) => {
          g.fillStyle = c;
          g.beginPath();
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * Math.PI * 2;
            const q = k % 2 ? rad * 0.74 : rad;
            g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
          }
          g.fill();
        };
        star(31, "#efe6cc");
        star(17, "#c2402c");
        star(8, "#f0c04a");
      }
  });
  // Eight window panes in one sheet: how a window looks lit, and how much it glows.
  const pane = (glow) =>
    paint(1024, 512, (g) => {
      for (let i = 0; i < 8; i++) {
        const x = (i % 4) * 256;
        const y = Math.floor(i / 4) * 256;
        const lit = i < 6;
        if (!lit) {
          g.fillStyle = glow ? "#000" : i === 6 ? "#0b1a1f" : "#122227";
          g.fillRect(x, y, 256, 256);
          if (!glow) {
            const f = g.createLinearGradient(x, y, x + 256, y + 256);
            f.addColorStop(0.2, "rgba(120,180,180,0)");
            f.addColorStop(0.5, "rgba(120,180,180,.20)");
            f.addColorStop(0.6, "rgba(120,180,180,0)");
            g.fillStyle = f;
            g.fillRect(x, y, 256, 256);
          }
        } else {
          const tint = [["#ffe6a8", "#f0b45e"], ["#ffd98c", "#d98d3e"], ["#fff0c6", "#ecc27a"], ["#ffcf84", "#c97434"], ["#e6f2cf", "#9fbf8c"], ["#ffe2a0", "#e0a04c"]][i];
          const f = g.createRadialGradient(x + 128, y + 90, 10, x + 128, y + 128, 210);
          f.addColorStop(0, tint[0]);
          f.addColorStop(1, tint[1]);
          g.fillStyle = f;
          g.fillRect(x, y, 256, 256);
          g.fillStyle = "rgba(120,60,30,.55)";
          if (i !== 2 && i !== 4) {
            for (const [a, b] of [[0, 46], [210, 46]]) {
              g.fillRect(x + a, y, b, 256);
              g.fillStyle = "rgba(255,226,170,.25)";
              for (let k = 8; k < b; k += 14) g.fillRect(x + a + k, y, 4, 256);
              g.fillStyle = "rgba(120,60,30,.55)";
            }
          }
          g.fillStyle = "rgba(40,20,16,.86)";
          if (i === 1) {
            g.beginPath();
            g.arc(x + 120, y + 120, 25, 0, 7);
            g.fill();
            g.fillRect(x + 84, y + 146, 72, 110);
          }
          if (i === 3) {
            g.fillRect(x + 146, y + 170, 8, 86);
            g.beginPath();
            g.moveTo(x + 120, y + 172);
            g.lineTo(x + 180, y + 172);
            g.lineTo(x + 164, y + 128);
            g.lineTo(x + 136, y + 128);
            g.fill();
          }
          if (i === 5) {
            g.fillRect(x + 60, y + 196, 130, 60);
            for (let k = 0; k < 7; k++) {
              g.beginPath();
              g.ellipse(x + 126 + (k - 3) * 17, y + 176 - Math.abs(3 - k) * -6, 9, 34, (k - 3) * 0.3, 0, 7);
              g.fill();
            }
          }
          if (i === 4) for (let k = 0; k < 9; k++) g.fillRect(x, y + k * 29, 256, 4);
        }
        // glazing bars
        g.fillStyle = glow ? "#000" : "#1b2422";
        g.fillRect(x, y, 256, 9);
        g.fillRect(x, y + 247, 256, 9);
        g.fillRect(x, y, 9, 256);
        g.fillRect(x + 247, y, 9, 256);
        g.fillRect(x + 123, y, 10, 256);
        g.fillRect(x, y + 84, 256, 8);
      }
    }, { repeat: false });
  // What you see through a shop window: shelves, lamps, people.
  const shops = paint(1024, 1024, (g) => {
    const people = (x, y, s, c = "rgba(38,18,12,.94)") => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y - 66 * s, 13 * s, 0, 7);
      g.fill();
      g.beginPath();
      g.moveTo(x - 25 * s, y);
      g.quadraticCurveTo(x - 27 * s, y - 52 * s, x, y - 53 * s);
      g.quadraticCurveTo(x + 27 * s, y - 52 * s, x + 25 * s, y);
      g.fill();
    };
    const room = (y0, a, b) => {
      const f = g.createLinearGradient(0, y0, 0, y0 + 256);
      f.addColorStop(0, a);
      f.addColorStop(1, b);
      g.fillStyle = f;
      g.fillRect(0, y0, 1024, 256);
    };
    const shelves = (y0, rows, cols, colours, h0) => {
      for (let j = 0; j < rows; j++) {
        const y = y0 + 34 + j * h0;
        g.fillStyle = "rgba(60,28,14,.8)";
        g.fillRect(40, y + h0 - 12, 944, 6);
        for (let i = 0; i < cols; i++) {
          const w = 944 / cols;
          const h = h0 * (0.34 + r() * 0.36);
          g.fillStyle = colours[Math.floor(r() * colours.length)];
          g.fillRect(42 + i * w + 2, y + h0 - 12 - h, w * (0.45 + r() * 0.35), h);
        }
      }
    };
    const lampsAt = (y0, xs) => {
      for (const x of xs) {
        g.fillStyle = "#2a130b";
        g.fillRect(x - 1, y0, 3, 34);
        const f = g.createRadialGradient(x, y0 + 44, 2, x, y0 + 44, 70);
        f.addColorStop(0, "rgba(255,246,214,1)");
        f.addColorStop(0.16, "rgba(255,226,150,.8)");
        f.addColorStop(1, "rgba(255,200,110,0)");
        g.fillStyle = f;
        g.fillRect(x - 70, y0, 140, 120);
      }
    };
    room(0, "#a8682c", "#5c2c12"); // cafe
    shelves(0, 2, 46, ["#d9a04a", "#7a2f1a", "#2f5a3c", "#efd9a0", "#a8521f"], 52);
    lampsAt(0, [160, 390, 640, 870]);
    g.fillStyle = "#3a1a0c";
    g.fillRect(0, 196, 1024, 60);
    g.fillStyle = "#8a4a20";
    g.fillRect(0, 192, 1024, 8);
    for (const [x, s] of [[150, 1.3], [262, 1.16], [520, 1.36], [800, 1.24], [900, 1.3]]) people(x, 252, s);
    room(256, "#b9d9b0", "#5d8a64"); // pharmacy
    shelves(256, 4, 60, ["#f4fbe8", "#e4f2d8", "#6fb08a", "#c8e0c0", "#d8604a"], 50);
    people(700, 510, 1.5, "rgba(20,40,34,.92)");
    room(512, "#c98a3c", "#6a3512"); // grocer
    shelves(512, 3, 40, ["#d8552a", "#e8b23a", "#5a8a3a", "#f0dca0", "#8a3a1a"], 54);
    lampsAt(512, [240, 520, 800]);
    people(360, 766, 1.36);
    people(720, 766, 1.26);
    room(768, "#c04a30", "#4a120c"); // cinema foyer
    for (let i = 0; i < 5; i++) {
      g.fillStyle = "#f2dca6";
      g.fillRect(66 + i * 196, 806, 118, 160);
      g.fillStyle = ["#1c5a5a", "#a82a1c", "#23304a", "#7a5a1c", "#2c4a2c"][i];
      g.fillRect(74 + i * 196, 814, 102, 118);
      g.fillStyle = "#f2dca6";
      g.beginPath();
      g.arc(125 + i * 196, 866, 24, 0, 7);
      g.fill();
    }
    lampsAt(768, [190, 510, 830]);
    people(420, 1022, 1.4);
    people(505, 1022, 1.3);
    // frames
    for (let k = 0; k < 4; k++) {
      g.fillStyle = "#17100c";
      for (const x of [0, 338, 676, 1012]) g.fillRect(x, k * 256, 12, 256);
      g.fillRect(0, k * 256, 1024, 10);
      g.fillRect(0, k * 256 + 246, 1024, 10);
    }
  }, { repeat: false });
  const back = paint(256, 256, (g) => {
    const f = g.createRadialGradient(128, 96, 6, 128, 120, 190);
    f.addColorStop(0, "#ffe7b4");
    f.addColorStop(0.5, "#e2a052");
    f.addColorStop(1, "#7a3f17");
    g.fillStyle = f;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "rgba(90,40,14,.22)";
    for (let x = 0; x < 256; x += 22) g.fillRect(x, 0, 3, 256);
  }, { repeat: false });
  return { shops, back, plaster, asphalt, paving, louvre, roller, awning, zellige, panes: pane(false), panesGlow: pane(true) };
}

/* ---- the batcher ---- */
const v = new THREE.Vector3();
const n3 = new THREE.Matrix3();
const col = new THREE.Color();
export class Batch {
  constructor(sector = 48) {
    this.sector = sector;
    this.bins = new Map();
  }
  // uv: "world" lays the texture over the surface at a fixed scale; [u0,v0,u1,v1] picks a rectangle; null keeps the shape's own
  add(key, geo, m, colour = 0xffffff, uv = "world", scale = 4) {
    const p = geo.attributes.position;
    const n = geo.attributes.normal;
    const t = geo.attributes.uv;
    v.setFromMatrixPosition(m);
    const id = `${key}|${Math.floor(v.z / this.sector)}`;
    let b = this.bins.get(id);
    if (!b) this.bins.set(id, (b = { key, p: [], n: [], u: [], c: [], i: [], count: 0 }));
    n3.getNormalMatrix(m);
    col.set(colour);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      const { x, y, z } = v;
      b.p.push(x, y, z);
      v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize();
      b.n.push(v.x, v.y, v.z);
      if (uv === "world") {
        const ax = Math.abs(v.x);
        const ay = Math.abs(v.y);
        const az = Math.abs(v.z);
        if (ay > ax && ay > az) b.u.push(x / scale, z / scale);
        else if (ax > az) b.u.push(z / scale, y / scale);
        else b.u.push(x / scale, y / scale);
      } else if (uv) b.u.push(uv[0] + t.getX(i) * (uv[2] - uv[0]), uv[1] + t.getY(i) * (uv[3] - uv[1]));
      else b.u.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0);
      b.c.push(col.r, col.g, col.b);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) b.i.push(geo.index.getX(i) + b.count);
    else for (let i = 0; i < p.count; i++) b.i.push(i + b.count);
    b.count += p.count;
  }
  build(materials, parent, { cast = true, receive = true } = {}) {
    for (const b of this.bins.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(b.u, 2));
      g.setAttribute("color", new THREE.Float32BufferAttribute(b.c, 3));
      g.setIndex(b.count > 65535 ? new THREE.Uint32BufferAttribute(b.i, 1) : new THREE.Uint16BufferAttribute(b.i, 1));
      const m = new THREE.Mesh(g, materials[b.key]);
      const flat = ["panes", "glow", "shops", "back"].includes(b.key);
      m.castShadow = cast && !flat;
      m.receiveShadow = receive;
      parent.add(m);
    }
    this.bins.clear();
  }
}
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const PLANE = new THREE.PlaneGeometry(1, 1);
export const CYL = new THREE.CylinderGeometry(1, 1, 1, 16);
export const mat4 = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

// Lit lettering on a transparent sheet.
export function lettering(text, { font = "700 120px 'League Gothic', Impact, sans-serif", colour = "#fff0c8", pad = 26, halo = 0.6, vertical = false, space = 0 } = {}) {
  const c = document.createElement("canvas");
  let g = c.getContext("2d");
  g.font = font;
  g.letterSpacing = `${space}px`;
  const size = parseInt(font.match(/(\d+)px/)[1], 10);
  if (vertical) {
    c.width = size + pad * 2;
    c.height = text.length * size * 0.98 + pad * 2;
  } else {
    c.width = Math.ceil(g.measureText(text).width) + pad * 2;
    c.height = size * 1.16 + pad * 2;
  }
  g = c.getContext("2d");
  g.font = font;
  g.letterSpacing = `${space}px`;
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.shadowColor = colour;
  g.shadowBlur = 22 * halo;
  g.fillStyle = colour;
  if (vertical) [...text].forEach((ch, i) => g.fillText(ch, c.width / 2, pad + size * (0.5 + i * 0.98)));
  else g.fillText(text, c.width / 2, c.height / 2 + size * 0.03);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return { map: t, aspect: c.width / c.height };
}
