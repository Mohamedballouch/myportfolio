// Paints everything behind the street for one window size: skies, clouds, old town, houses, fog and wet asphalt.
import { gradient, bayer } from "./pixel.js";
import { WORLD } from "./street.js";

// How fast the far town and the houses behind the street pass by.
export const FAR = 0.1;
export const MID = 0.36;

const silhouette = (w, h, paint) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d"), w, h);
  return c;
};
export const rnd = (n) => {
  const v = Math.sin(n * 91.7 + 13.3) * 43758.5453;
  return v - Math.floor(v);
};
const noise = (x, y) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const f = (a) => a * a * (3 - 2 * a);
  const u = f(x - xi);
  const v = f(y - yi);
  const r = (a, b) => rnd(a * 57 + b * 131);
  return (r(xi, yi) * (1 - u) + r(xi + 1, yi) * u) * (1 - v) + (r(xi, yi + 1) * (1 - u) + r(xi + 1, yi + 1) * u) * v;
};


export function paintBackdrop({ W, S, groundY, tall }) {
  const skyH = groundY + 4;
  const sky = gradient(W, skyH, [["#0a2531", 0], ["#0d303c", 0.22], ["#134650", 0.45], ["#24666a", 0.64], ["#4f8d78", 0.8], ["#9ab584", 0.92], ["#dfd49c", 1]]);
  const sg = sky.getContext("2d");
  for (let i = 0; i < W * 0.12; i++) {
    sg.fillStyle = i % 3 ? "#3f8177" : "#b7d2b4";
    sg.fillRect(Math.floor(rnd(i) * W), Math.floor(rnd(i + 99) * skyH * 0.42), 1, 1);
  }
  const mx = Math.round(W * (tall ? 0.88 : 0.83));
  const my = tall ? Math.round(44 / S) : Math.round(skyH * 0.42);
  for (const [r, c] of [[15, "rgba(241,227,182,.07)"], [12, "rgba(241,227,182,.1)"], [9, "#f1e3b6"]]) {
    sg.fillStyle = c;
    for (let dy = -r; dy <= r; dy++) {
      const h = Math.floor(Math.sqrt(r * r - dy * dy));
      sg.fillRect(mx - h, my + dy, h * 2 + 1, 1);
    }
  }
  sg.fillStyle = "#c8bb88";
  for (const [x, y, w, h] of [[-4, -3, 3, 2], [2, 1, 4, 3], [-3, 4, 2, 1], [3, -5, 2, 1]]) sg.fillRect(mx + x, my + y, w, h);

  const skies = {
    dusk: gradient(W, skyH, [["#13263c", 0], ["#22405a", 0.24], ["#4f5676", 0.46], ["#96627a", 0.64], ["#dd7f69", 0.8], ["#f6b276", 0.92], ["#ffe3a4", 1]]),
    dawn: gradient(W, skyH, [["#2b6c82", 0], ["#5b9fa3", 0.16], ["#a4c9b3", 0.34], ["#efd4a6", 0.5], ["#ffbd92", 0.66], ["#ff9a80", 0.8], ["#ffcf9a", 0.92], ["#fff0bf", 1]]),
  };
  {
    const d = skies.dusk.getContext("2d");
    for (let i = 0; i < W * 0.05; i++) {
      d.fillStyle = "#b7c2c4";
      d.fillRect(Math.floor(rnd(i + 31) * W), Math.floor(rnd(i + 63) * skyH * 0.26), 1, 1);
    }
  }
  const fog = silhouette(512, 34, (c) => {
    for (let y = 0; y < 34; y++)
      for (let x = 0; x < 512; x++) {
        const wrap = x < 90 ? x / 90 : 1;
        const n = (a) => noise(a / 34, y / 8 + 40) * 0.65 + noise(a / 12, y / 4 + 9) * 0.35;
        const v = (n(x) * wrap + n(x + 512) * (1 - wrap)) * Math.sin((y / 34) * Math.PI);
        if (v + bayer(x, y) * 0.16 > 0.36) {
          c.fillStyle = v > 0.5 ? "rgba(196,214,190,.26)" : "rgba(170,200,184,.15)";
          c.fillRect(x, y, 1, 1);
        }
      }
  });
  const cloudsOf = ([bright, dim]) => silhouette(700, 60, (c) => {
    for (let y = 0; y < 60; y++)
      for (let x = 0; x < 700; x++) {
        const wrap = x < 100 ? x / 100 : 1;
        const n = (a) => noise(a / 46, y / 9) * 0.6 + noise(a / 19, y / 5) * 0.28 + noise(a / 7, y / 3) * 0.12;
        const v = n(x) * wrap + n(x + 700) * (1 - wrap) - Math.abs(y - 30) / 70;
        if (v + bayer(x, y) * 0.12 > 0.4) {
          c.fillStyle = v > 0.52 ? bright : dim;
          c.fillRect(x, y, 1, 1);
        }
      }
  });
  const clouds = {
    night: cloudsOf(["rgba(120,170,150,.5)", "rgba(58,122,116,.55)"]),
    dusk: cloudsOf(["rgba(255,176,140,.62)", "rgba(150,96,128,.55)"]),
    dawn: cloudsOf(["rgba(255,240,214,.75)", "rgba(255,190,164,.6)"]),
  };

  const farOf = ([col, sea, glint, lamp]) => silhouette(Math.ceil(W + WORLD * FAR) + 10, 90, (c, w) => {
    c.fillStyle = sea;
    c.fillRect(0, 74, w, 16);
    for (let i = 0; i < w / 3; i++) {
      c.fillStyle = i % 2 ? glint : col;
      c.fillRect(Math.floor(rnd(i + 5) * w), 75 + Math.floor(rnd(i + 71) * 14), 2 + Math.floor(rnd(i) * 4), 1);
    }
    c.fillStyle = col;
    // the old town, a minaret, harbour cranes
    for (let i = 0, x = 0; x < (WORLD - W) * FAR + W * 0.3; i++) {
      const bw = 6 + Math.floor(rnd(i + 3) * 12);
      const bh = 8 + Math.floor(rnd(i + 33) * 14);
      c.fillRect(x, 76 - bh, bw, bh);
      x += bw + (rnd(i) > 0.8 ? 3 : 0);
    }
    const mt = Math.round(w * 0.3);
    c.fillRect(mt, 26, 11, 50);
    c.fillRect(mt - 1, 30, 13, 1);
    c.fillRect(mt + 2, 17, 7, 9);
    c.fillRect(mt + 4, 11, 3, 6);
    c.fillRect(mt + 5, 7, 1, 4);
    c.fillStyle = lamp;
    c.fillRect(mt + 5, 20, 1, 3);
    c.fillStyle = col;
    for (const x of [w * 0.52, w * 0.6]) {
      const X = Math.round(x);
      c.fillRect(X, 38, 2, 38);
      c.fillRect(X + 8, 46, 2, 30);
      c.fillRect(X - 14, 38, 28, 2);
      c.fillRect(X, 32, 2, 6);
      c.fillRect(X - 10, 40, 1, 8);
      for (let k = 0; k < 8; k++) c.fillRect(X + 1 + k, 46 - k, 1, 1);
    }
  });
  const far = {
    night: farOf(["#3c7d74", "#4b8c7c", "#8fb087", "#dfd49c"]),
    dusk: farOf(["#6d5673", "#96677d", "#ffc58a", "#ffe9a6"]),
    dawn: farOf(["#8aa9a0", "#a9c4b0", "#fff3c4", "#ffe9a6"]),
  };
  const midOf = ([wall, edge, lit]) => silhouette(Math.ceil(W + WORLD * MID) + 10, 96, (c, w) => {
    for (let i = 0, x = -4; x < (WORLD - W) * MID + W * (tall ? -0.1 : 0.2); i++) {
      const bw = 16 + Math.floor(rnd(i + 7) * 26);
      const bh = 34 + Math.floor(rnd(i + 21) * 44);
      c.fillStyle = wall;
      c.fillRect(x, 96 - bh, bw, bh);
      c.fillStyle = edge;
      c.fillRect(x, 96 - bh, 1, bh);
      c.fillRect(x, 96 - bh, bw, 1);
      if (rnd(i + 40) > 0.5) c.fillRect(x + 4, 96 - bh - 5, 1, 5);
      if (rnd(i + 41) > 0.6) {
        c.fillStyle = wall;
        c.fillRect(x + bw - 9, 96 - bh - 5, 6, 5);
      }
      for (let yy = 96 - bh + 5; yy < 88; yy += 6)
        for (let xx = x + 4; xx < x + bw - 4; xx += 5)
          if (rnd(xx * 3.1 + yy * 7.7) > lit) {
            c.fillStyle = rnd(xx + yy) > 0.4 ? "#c9c083" : "#86a877";
            c.fillRect(xx, yy, 2, 3);
          }
      x += bw + Math.floor(rnd(i + 60) * 5);
    }
  });
  const mid = {
    night: midOf(["#1d5055", "#29646a", 0.72]),
    dusk: midOf(["#3e3a55", "#5b4b67", 0.84]),
    dawn: midOf(["#4f8483", "#7fa99b", 0.95]),
  };
  // asphalt with holes where the reflection shows best
  const road = silhouette(256, 60, (c) => {
    for (let y = 0; y < 60; y++)
      for (let x = 0; x < 256; x++) {
        const wet = noise(x / 22, y / 3.2);
        const a = wet > 0.56 ? 0.05 : wet > 0.44 ? 0.34 : 0.6;
        c.fillStyle = `rgba(8,24,31,${a})`;
        c.fillRect(x, y, 1, 1);
        if (rnd(x * 3 + y * 311) > 0.985) {
          c.fillStyle = "rgba(143,176,135,.35)";
          c.fillRect(x, y, 2, 1);
        }
      }
  });
  return { sky, skies, clouds, fog, far, mid, road };
}
