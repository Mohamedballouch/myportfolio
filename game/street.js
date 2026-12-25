// Paints the whole street once, at low resolution, with the lamps' light baked in.
import { Buf, textWidth } from "./pixel.js";

export const BASE = 150; // y of the top of the pavement in the painted street
export const HEIGHT = 160;
export const WORLD = 1600;
export const LAMPS = [118, 284, 436, 616, 850, 1026, 1200, 1364, 1526];
const LAMP_H = 64;
const CREAM = "#ffe9a6";
const GOLD = "#f3c66a";

const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

export const ICONS = {
  archive: ["....####....", "..########..", ".###.##.###.", ".##...#..##.", "###..##..###", "############", "############", "###..##..###", ".##..##..##.", ".###.##.###.", "..########..", "....####...."],
  chart: ["............", ".........##.", ".........##.", "......#..##.", ".....##..##.", ".....##..##.", ".##..##..##.", ".##..##..##.", ".##..##..##.", ".##..##..##.", "............", "############"],
  churn: ["..########..", ".##########.", "###......###", "###......###", "............", "...######...", "..########..", "..##.##.##..", "..########..", "..##.##.##..", "..########..", ".##########."],
  "social-data": ["############", "############", "##........##", "##.##..##.##", "##.##..##.##", "##........##", "############", "############", "...###......", "..##........", ".#..........", "............"],
  bertopic: [".###....##..", "#####..####.", "#####..####.", ".###....##..", "............", "......####..", ".....######.", ".....######.", ".##..######.", "####..####..", "####........", ".##........."],
  electricity: [".......##...", "......##....", ".....##.....", "....##......", "...#######..", "..#######...", ".....##.....", "....##......", "...##.......", "..##........", "..#.........", "............"],
  "insurance-rag": ["########....", "#......##...", "#.####.#.#..", "#......####.", "#.####....#.", "#....####.#.", "#.#.##..##..", "#...#....#..", "#.#.#....#..", "#...##..##..", "#######.###.", ".........###"],
  agents: ["...######...", "...######...", "..########..", "############", "...######...", "...######...", "....####....", "..########..", ".##########.", "############", "############", "############"],
};

// Everything that shines, blurred twice and added back as light.
function bloom(W) {
  const { w, h } = W;
  const n = w * h;
  const blur = (src, r) => {
    let a = src;
    for (let pass = 0; pass < 2; pass++) {
      const b = new Float32Array(n);
      for (let y = 0; y < h; y++) {
        let s = 0;
        for (let x = -r; x < w; x++) {
          if (x + r < w) s += a[y * w + x + r];
          if (x - r - 1 >= 0) s -= a[y * w + x - r - 1];
          if (x >= 0) b[y * w + x] = s / (2 * r + 1);
        }
      }
      const c = new Float32Array(n);
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let y = -r; y < h; y++) {
          if (y + r < h) s += b[(y + r) * w + x];
          if (y - r - 1 >= 0) s -= b[(y - r - 1) * w + x];
          if (y >= 0) c[y * w + x] = s / (2 * r + 1);
        }
      }
      a = c;
    }
    return a;
  };
  const im = new ImageData(w, h);
  for (let ch = 0; ch < 3; ch++) {
    const src = new Float32Array(n);
    for (let i = 0; i < n; i++)
      if (W.m[i] === 255) {
        const c = W.e[i];
        const lum = ((c & 255) + ((c >> 8) & 255) + ((c >> 16) & 255)) / 765;
        if (lum > 0.42) src[i] = (c >> (ch * 8)) & 255;
      }
    const tight = blur(src, 2);
    const wide = blur(src, 9);
    // light falls around a lamp or a window, not on top of it: that keeps signs and icons crisp
    for (let i = 0; i < n; i++) im.data[i * 4 + ch] = Math.min(120, tight[i] * 0.14 + wide[i] * 0.72) * (W.m[i] === 255 ? 0.12 : 1);
  }
  for (let i = 0; i < n; i++) im.data[i * 4 + 3] = 255;
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  out.getContext("2d").putImageData(im, 0, 0);
  return out;
}

export function paintStreet(stops, signs) {
  const W = new Buf(WORLD, HEIGHT);
  const up = (u, h = 1) => BASE - u - h;
  const R = (x, u, w, h, m, l) => W.rect(x, up(u, h), w, h, m, l);
  const E = (x, u, w, h, c) => W.glow(x, up(u, h), w, h, c);
  const D = (x, u, w, h, d) => W.shade(x, up(u, h), w, h, d);
  const lights = [];

  const wall = (x, u, w, h, m, l) => {
    R(x, u, w, h, m, (i, j) => l + (hash(x + i, j) - 0.5) * 0.5 - (h - j < 10 ? 0.3 : 0));
    R(x, u, 1, h, m, l + 1);
    R(x + w - 2, u, 2, h, m, l - 0.8);
  };
  const ledge = (x, u, w, m, l) => {
    R(x, u, w, 2, m, l);
    D(x + 1, u - 2, w - 2, 2, -0.9);
  };
  const arch = (x, u, w, h, paint) => {
    const r = w / 2;
    for (let j = 0; j < h; j++) {
      const cut = j < r ? Math.round(r - Math.sqrt(r * r - (r - j - 0.5) ** 2)) : 0;
      for (let i = cut; i < w - cut; i++) paint(x + i, up(u, h) + j, i, j);
    }
  };
  const win = (x, u, w, h, o = {}) => {
    R(x - 1, u - 1, w + 2, h + 2, o.frame ?? "DK", 0.8);
    if (o.lit) {
      E(x, u, w, h, o.lit === true ? CREAM : o.lit);
      if (o.curtain) {
        E(x, u, 2, h, GOLD);
        E(x + w - 2, u, 2, h, GOLD);
      }
      lights.push([x + w / 2, up(u, h) + h / 2, w * 1.4 + 6, 1.5]);
    } else {
      R(x, u, w, h, "DK", 1.1);
      for (let k = 0; k < Math.min(w, h) - 2; k++) W.px(x + 1 + k, up(u, h) + h - 3 - k, "DK", 2.4);
    }
    if (o.mull) for (let k = o.mull; k < w; k += o.mull + 1) R(x + k, u, 1, h, "DK", 1);
    if (o.bar) R(x, u + Math.floor(h / 2), w, 1, "DK", 1);
    if (o.sill) {
      R(x - 2, u - 2, w + 4, 1, o.sill, 3.4);
      D(x - 1, u - 3, w + 2, 1, -0.8);
    }
    if (o.shutters)
      for (const s of [x - 6, x + w + 1]) {
        R(s, u - 1, 5, h + 2, "GR", (i, j) => (j % 2 ? 1.7 : 2.6));
        R(s, u - 1, 1, h + 2, "GR", 3);
      }
  };
  // A window that belongs to a project: bigger, brighter, with its sign in the glass.
  const caseWin = (stop, u, w = 18, h = 18, power = 2.4) => {
    const x = stop.x - w / 2;
    R(x - 2, u - 2, w + 4, h + 4, "WD", 2);
    R(x - 2, u - 3, w + 4, 1, "PL", 4);
    E(x, u, w, h, CREAM);
    E(x, u, w, 2, "#fff6d0");
    W.map(stop.x - 6, up(u, h) + Math.round((h - 12) / 2), ICONS[stop.id], (px, py) => W.glow(px, py, 1, 1, "#3a2320"));
    lights.push([stop.x, up(u, h) + h / 2, power > 2 ? 30 : 17, power]);
    lights.push([stop.x, BASE + 3, 18, power * 0.8]);
    stop.y = u + h + 6;
  };
  const plate = (x, u, s) => {
    const w = s.length * 4 + 3;
    R(x, u, w, 9, "BL", 3);
    R(x + 1, u + 1, w - 2, 7, "BL", 2);
    W.small(x + 2, up(u, 9) + 2, s, (a, b) => W.px(a, b, "WH", 5.4));
  };
  const sign = (x, u, s, c, k = 1) => {
    W.text(x, up(u, 7 * k), s, (a, b) => W.glow(a, b, 1, 1, c), k);
    lights.push([x + (textWidth(s) * k) / 2, up(u, 4), textWidth(s) * k * 0.6, 1.1]);
  };
  const board = (x, u, w, h) => {
    E(x, u, w, h, "#0c1c22");
    R(x, u + h, w, 1, "PL", 4);
    R(x, u - 1, w, 1, "DK", 0.6);
  };
  const doorway = (x, u, w, h, o = {}) => {
    arch(x - 2, u, w + 4, h + 2, (a, b) => W.px(a, b, o.trim ?? "PL", 3.6));
    if (o.lit) {
      arch(x, u, w, h, (a, b, i, j) => W.glow(a, b, 1, 1, j > h * 0.7 ? GOLD : CREAM));
      lights.push([x + w / 2, up(u, h * 0.4), w + 10, 2.2]);
      lights.push([x + w / 2, BASE + 3, w + 8, 2.4]);
    } else {
      arch(x, u, w, h, (a, b, i) => W.px(a, b, o.m ?? "WD", i === Math.floor(w / 2) ? 0.6 : 2.1));
      W.px(x + w / 2 - 2, up(u + h * 0.45), "OC", 5);
    }
  };
  const palm = (x, h, s = 1) => {
    for (let k = 0; k < h; k++) {
      const dx = Math.round(Math.sin(k / h) * 5 * s);
      R(x + dx, k, 3, 1, "WD", k % 3 ? 1.2 : 2);
    }
    const tx = x + Math.round(Math.sin(1) * 5 * s) + 1;
    const ty = up(h);
    for (const [a, len, sag] of [[-2.9, 17, 9], [-2.45, 17, 4], [-1.95, 13, 1], [-1.2, 13, 1], [-0.7, 17, 4], [-0.25, 17, 9], [2.9, 13, 13], [0.2, 13, 13]])
      for (let k = 0; k <= len; k++) {
        const f = k / len;
        const px = tx + Math.cos(a) * k;
        const py = ty + Math.sin(a) * k + sag * f * f;
        W.px(px, py, "GR", 1.7 + (1 - f));
        if (k > 2) {
          W.px(px, py + 1, "GR", 1.1);
          if (k % 2) W.px(px, py + 2, "GR", 0.8);
        }
      }
  };

  /* ---- between the houses: low garden walls ---- */
  for (let x = 0; x < WORLD; x++) {
    if (x > 1372) break;
    R(x, 0, 1, 17, "PL", 1.1 + (hash(x, 1) - 0.5) * 0.4);
    R(x, 17, 1, 2, "PL", 2.3);
    if (hash(Math.floor(x / 3), 9) > 0.45) R(x, 19, 1, 2 + Math.floor(hash(x, 5) * 5), "GR", 1.1 + hash(x, 3));
  }

  /* ---- start: a bench and a street sign ---- */
  R(22, 0, 2, 40, "DK", 2);
  R(94, 0, 2, 40, "DK", 2);
  R(18, 40, 82, 13, "BL", 2.2);
  R(18, 52, 82, 1, "BL", 4);
  R(18, 40, 82, 1, "BL", 1);
  W.text(18 + Math.round((82 - textWidth("CASABLANCA")) / 2), up(43, 7), "CASABLANCA", (a, b) => W.px(a, b, "WH", 5));
  R(40, 7, 34, 2, "WD", 3);
  R(40, 12, 34, 3, "WD", 2.6);
  R(43, 0, 2, 7, "DK", 1.4);
  R(69, 0, 2, 7, "DK", 1.4);

  /* ---- INPT, 2016 ---- */
  {
    const x = 150;
    const w = 124;
    R(x - 6, 0, w + 12, 2, "ST", 3);
    R(x - 4, 2, w + 8, 2, "ST", 2.5);
    R(x - 2, 4, w + 4, 2, "ST", 2);
    wall(x, 6, w, 66, "PL", 2.1);
    for (let i = 0; i < 7; i++) {
      const bx = x + 5 + i * 17;
      if (i === 3) doorway(bx, 6, 12, 40, { lit: true });
      else {
        arch(bx, 18, 11, 38, (a, b, k, j) => W.px(a, b, "DK", k === 5 || j === 18 ? 0.6 : 1.4 + (k + j) * 0.03));
        R(bx - 1, 16, 13, 2, "PL", 3);
      }
    }
    for (let i = 0; i < 8; i++) {
      const px = x + 1 + i * 17;
      if (px + 3 > x + w) continue;
      R(px - 1, 6, 4, 62, "PL", (a) => (a === 0 ? 3 : a === 3 ? 1 : 2.4));
      R(px - 2, 66, 6, 2, "PL", 3);
    }
    ledge(x - 4, 72, w + 8, "PL", 3);
    R(x - 2, 74, w + 4, 2, "PL", 1.4);
    wall(x + 34, 76, 56, 20, "PL", 1.9);
    ledge(x + 31, 96, 62, "PL", 3);
    sign(x + 39, 79, "INPT", CREAM, 2);
    plate(x + 72, 24, "2016");
  }

  /* ---- 3W Media, 2020 ---- */
  {
    const x = 330;
    const w = 86;
    wall(x, 0, w, 78, "RS", 1.8);
    D(x + w - 16, 0, 16, 78, (i) => -i * 0.07);
    for (const u of [40, 60]) for (let i = 0; i < 3; i++) win(x + 26 + i * 18, u, 9, 13, { sill: "RS", mull: 4, lit: u === 60 && i === 1 ? GOLD : null });
    ledge(x - 2, 36, w + 4, "RS", 3);
    ledge(x - 2, 78, w + 4, "RS", 3);
    R(x + 8, 80, w - 30, 5, "RS", 1.6);
    // shop window with screens
    R(x + 28, 5, 50, 26, "DK", 1);
    R(x + 27, 4, 52, 1, "RS", 3.6);
    R(x + 26, 31, 54, 4, "RD", (i) => (Math.floor(i / 4) % 2 ? 3 : 4.6));
    D(x + 28, 27, 50, 4, -1);
    doorway(x + 8, 0, 12, 32, { m: "RD", trim: "RS" });
    // blade sign
    E(x - 10, 34, 11, 46, "#140f14");
    R(x - 11, 33, 13, 1, "DK", 3);
    R(x - 11, 80, 13, 1, "DK", 3);
    W.text(x - 7, up(71, 7), "MEDIA", (a, b) => W.glow(a, b, 1, 1, "#ff9d6b"), 1, true);
    lights.push([x - 4, up(56), 26, 1.6]);
    W.text(x + 34, up(22, 7), "3W MEDIA", (a, b) => W.glow(a, b, 1, 1, CREAM));
    // aerial and dish
    R(x + 60, 80, 1, 24, "DK", 2.4);
    for (const [u, r] of [[90, 7], [95, 5], [100, 3]]) R(x + 60 - r, u, r * 2 + 1, 1, "DK", 2.4);
    W.disc(x + 20, up(92), 5, "ST", 3);
    W.disc(x + 22, up(94), 4, "ST", 1.4);
    R(x + 19, 85, 2, 4, "DK", 2);
    plate(x + 6, 40, "2020");
  }

  /* ---- BlackStone Eit, 2020 to 2023 ---- */
  {
    const x = 462;
    const w = 134;
    wall(x, 0, w, 70, "DK", 1.6);
    wall(x + 17, 70, w - 34, 22, "DK", 1.8);
    wall(x + 41, 92, w - 82, 18, "DK", 2);
    R(x + w / 2 - 1, 110, 2, 18, "ST", 3);
    R(x + w / 2 - 4, 110, 8, 3, "ST", 3);
    E(x + w / 2 - 1, 128, 2, 2, "#ff7a55");
    for (let i = 0; i <= w - 6; i += 8) {
      const h = i < 17 || i > w - 20 ? 70 : i < 41 || i > w - 46 ? 92 : 110;
      R(x + i, 36, 2, h - 36, "ST", 2.7);
      for (let u = 47; u < h - 8; u += 11) if (hash(i, u) > 0.72 && i + 7 < w - 4) win(x + i + 3, u, 4, 6, { lit: hash(u, i) > 0.4 ? GOLD : CREAM });
    }
    ledge(x - 2, 70, w + 4, "ST", 3.4);
    ledge(x + 15, 92, w - 30, "ST", 3.4);
    ledge(x + 39, 110, w - 78, "ST", 3.4);
    E(x, 30, w, 13, "#0a161b");
    R(x, 43, w, 1, "ST", 4);
    R(x, 29, w, 1, "ST", 2.4);
    sign(x + Math.round((w - textWidth("BLACKSTONE EIT")) / 2), 33, "BLACKSTONE EIT", CREAM);
    doorway(x + 78, 0, 14, 26, { lit: true, trim: "ST" });
    plate(x + 98, 12, "2020-23");
    R(x + 6, 6, 24, 18, "DK", 1.1);
    caseWin(stops.find((s) => s.id === "archive"), 7);
  }

  /* ---- The workshop: his own projects ---- */
  {
    const x = 640;
    const w = 190;
    wall(x, 0, w, 50, "OC", 1.7);
    for (let i = 0; i < 5; i++) {
      const tx = x + i * 38;
      for (let k = 0; k < 38; k++) {
        const h = Math.round((k / 38) * 17);
        R(tx + k, 50, 1, h, "OC", 1.5);
        R(tx + k, 50 + h, 1, 2, "OC", 3);
      }
      R(tx + 36, 50, 2, 18, "DK", 1);
      for (let k = 8; k < 34; k++) E(tx + k, 52, 1, Math.max(1, Math.round((k / 38) * 17) - 4), k % 7 ? "#dff0c8" : "#6b8f7c");
    }
    lights.push([x + 95, up(62), 90, 0.4]);
    ledge(x - 2, 48, w + 4, "OC", 3.2);
    for (let i = 0; i < 6; i++) R(x + 1 + i * 37, 0, 3, 48, "OC", 2.6);
    R(x, 0, w, 3, "OC", 1);
    board(x + 64, 34, 62, 11);
    sign(x + 64 + Math.round((61 - textWidth(signs.workshop)) / 2), 36, signs.workshop, CREAM);
    for (const s of stops.filter((s) => s.shop)) caseWin(s, 8, 18, 18, 1.1);
  }

  /* ---- DXC Technology, 2024 ---- */
  {
    const x = 876;
    const w = 130;
    wall(x, 0, w, 88, "ST", 1.8);
    D(x, 0, 16, 88, (i) => (16 - i) * -0.06);
    for (const u of [40, 57, 74]) {
      R(x, u - 2, w, 1, "ST", 3.6);
      R(x, u + 10, w, 1, "ST", 3);
      for (let i = 0; i < 12; i++) {
        const lit = hash(i, u) > 0.52;
        win(x + 5 + i * 10, u, 9, 9, { lit: lit ? (hash(u, i) > 0.5 ? CREAM : "#cfe2b0") : null });
      }
    }
    ledge(x - 2, 88, w + 4, "ST", 3.4);
    for (let i = 0; i < 6; i++) R(x + 22 + i * 18, 90, 1, 8, "DK", 2.4);
    R(x + 18, 97, 96, 1, "DK", 2.4);
    sign(x + 24, 99, "DXC TECHNOLOGY", CREAM);
    R(x, 30, w, 6, "ST", 1);
    R(x + 64, 27, 36, 3, "ST", 3.4);
    D(x + 64, 22, 36, 5, -0.8);
    doorway(x + 72, 0, 16, 25, { lit: true, trim: "ST" });
    plate(x + 104, 12, "2024");
    for (const px of [x + 54]) {
      W.disc(px, up(16), 5, "ST", 3.6);
      W.disc(px, up(16), 4, "DK", 1.4);
    }
    caseWin(stops.find((s) => s.id === "insurance-rag"), 7);
  }

  /* ---- Exakis Nelite, 2025 ---- */
  {
    const x = 1050;
    const w = 130;
    wall(x, 0, w, 90, "PL", 2);
    for (const u of [48, 69]) for (let i = 0; i < 4; i++) {
      const wx = x + 14 + i * 30;
      win(wx, u, 9, 14, { shutters: true, sill: "PL", bar: true, lit: (i + u) % 3 === 0 ? GOLD : null });
      if (u === 48) {
        R(wx - 8, u - 4, 25, 1, "DK", 2.4);
        for (let k = 0; k < 25; k += 2) R(wx - 8 + k, u - 4, 1, 6, "DK", 2);
        R(wx - 8, u + 2, 25, 1, "DK", 2.8);
      }
    }
    // tiled frieze: a tiny star-and-cross pattern
    R(x, 38, w, 5, "GR", (i, j) => ([2, 3].includes(i % 6) || j === 2 ? 4.4 : 1.8));
    R(x, 43, w, 1, "PL", 3.6);
    R(x, 37, w, 1, "PL", 3);
    // green roof tiles
    ledge(x - 3, 90, w + 6, "PL", 3.4);
    R(x - 4, 92, w + 8, 5, "GR", (i, j) => (i % 4 === 0 ? 1 : 3 - j * 0.35));
    board(x + 22, 26, 86, 10);
    sign(x + Math.round((w - textWidth("EXAKIS NELITE")) / 2), 28, "EXAKIS NELITE", CREAM);
    for (let i = 0; i < 2; i++) {
      const ax = x + 50 + i * 40;
      if (i === 0) doorway(ax, 0, 15, 24, { lit: true });
      else {
        arch(ax - 2, 0, 19, 26, (a, b) => W.px(a, b, "PL", 3.4));
        arch(ax, 0, 15, 24, (a, b, k, j) => W.px(a, b, "DK", 0.8 + j * 0.03));
      }
    }
    plate(x + 69, 10, "2025-");
    caseWin(stops.find((s) => s.id === "agents"), 6);
  }

  /* ---- The research lab: solar roof, battery, dome ---- */
  {
    const x = 1224;
    const w = 116;
    W.disc(x + 40, up(52), 27, "ST", (dx, dy) => 2.4 - dx * 0.035 + dy * 0.02, "top");
    for (let k = 0; k < 24; k++) {
      R(x + 46, 53 + k, 1, 1, "DK", 1);
      E(x + 47, 53 + k, 6, 1, k < 5 ? GOLD : CREAM);
      R(x + 53, 53 + k, 1, 1, "ST", 4);
    }
    W.line(x + 48, up(60), x + 60, up(82), "DK", 1.6, 4);
    W.line(x + 58, up(79), x + 61, up(84), "OC", 4, 5);
    lights.push([x + 48, up(66), 24, 1.2]);
    wall(x, 0, w, 52, "ST", 1.8);
    ledge(x - 2, 52, w + 4, "ST", 3.4);
    for (let i = 0; i < 2; i++) {
      const sx = x + 76 + i * 19;
      for (let k = 0; k < 10; k++) R(sx + k, 56 + k, 9, 1, "BL", k % 3 ? 2.6 : 4);
      R(sx + 5, 54, 1, 3, "DK", 2);
      R(sx + 12, 54, 1, 8, "DK", 2);
    }
    for (let i = 0; i < 4; i++) win(x + 58 + i * 14, 30, 9, 12, { lit: i === 1 || i === 2 ? "#cfe2b0" : null, bar: true });
    board(x + 8, 34, 48, 11);
    sign(x + 8 + Math.round((48 - textWidth(signs.lab)) / 2), 36, signs.lab, CREAM);
    doorway(x + 22, 0, 14, 28, { lit: true, trim: "ST" });
    plate(x + 42, 12, "2024-26");
    // battery cabinet
    R(x + 82, 0, 24, 19, "DK", 2.2);
    R(x + 82, 18, 24, 1, "DK", 3.6);
    for (let i = 0; i < 4; i++) E(x + 86 + i * 4, 5, 3, 9, i < 3 ? "#8fd18a" : "#1f4a3c");
  }

  /* ---- the sea front ---- */
  for (let x = 1372; x < WORLD; x++) {
    R(x, 0, 1, 3, "PL", 2);
    if ((x - 1372) % 9 === 0) R(x, 3, 1, 14, "WH", 2.6);
    R(x, 16, 1, 1, "WH", 3.4);
    R(x, 9, 1, 1, "WH", 2);
  }
  // phone box
  {
    const x = 1450;
    R(x - 1, 0, 24, 2, "DK", 1);
    R(x, 2, 22, 42, "RD", 3);
    R(x, 2, 2, 42, "RD", 4);
    R(x + 20, 2, 2, 42, "RD", 1.8);
    R(x - 2, 44, 26, 3, "RD", 4);
    R(x + 1, 47, 20, 2, "RD", 2.4);
    E(x + 3, 36, 16, 7, CREAM);
    W.map(x + 6, up(37, 5), ["###.###.#..", ".#..#...#..", ".#..##..#..", ".#..#...#..", ".#..###.###"], (a, b) => W.glow(a, b, 1, 1, "#8a2a22"));
    E(x + 3, 6, 16, 28, "#ffedb8");
    for (const k of [13, 21, 29]) R(x + 3, k, 16, 1, "RD", 2.6);
    R(x + 8, 18, 6, 10, "DK", 1.6);
    R(x + 9, 24, 4, 2, "DK", 3.4);
    lights.push([x + 11, up(22), 34, 3]);
    lights.push([x + 11, BASE + 3, 28, 3]);
  }
  // cafe table for two, with tea
  R(1500, 0, 1, 11, "DK", 2.4);
  R(1493, 11, 15, 2, "WH", 3.4);
  R(1496, 0, 9, 1, "DK", 2.4);
  E(1497, 13, 2, 3, "#8fd18a");
  E(1503, 13, 2, 3, "#8fd18a");
  for (const c of [1483, 1512]) {
    R(c, 6, 8, 1, "RD", 3);
    R(c, 0, 1, 6, "DK", 2);
    R(c + 7, 0, 1, 6, "DK", 2);
    R(c === 1483 ? c : c + 7, 6, 1, 10, "RD", 3);
  }

  palm(306, 78, 1);
  palm(424, 72, 1);
  palm(602, 92, 1);
  palm(838, 76, 1);
  palm(1012, 88, 1);
  palm(1188, 74, 1);
  palm(1350, 90, 1);
  palm(1556, 82, -1);

  /* ---- pavement ---- */
  for (let x = 0; x < WORLD; x++)
    for (let y = BASE; y < HEIGHT; y++) W.px(x, y, "ST", y === BASE ? 1 : y >= HEIGHT - 2 ? (y === HEIGHT - 2 ? 2.4 : 0.6) : 1.5 + ((x + (y > BASE + 3 ? 5 : 0)) % 14 === 0 || y === BASE + 4 ? -0.7 : 0) + (hash(x, y) - 0.5) * 0.3);

  /* ---- lamps ---- */
  for (const x of LAMPS) {
    R(x - 2, -4, 6, 3, "DK", 1.6);
    R(x - 1, -2, 4, 4, "DK", 2);
    R(x, 2, 2, LAMP_H, "DK", (i) => 2.6 - i);
    R(x - 1, 30, 4, 1, "DK", 3);
    R(x + 2, LAMP_H, 8, 1, "DK", 2.6);
    R(x + 8, LAMP_H - 3, 1, 3, "DK", 2.6);
    R(x + 5, LAMP_H - 4, 8, 1, "DK", 2.2);
    E(x + 6, LAMP_H - 7, 6, 3, "#fff6d0");
  }

  /* ---- light ---- */
  const L = new Float32Array(WORLD * HEIGHT);
  const splash = (cx, cy, rx, ry, power) => {
    for (let y = Math.max(0, Math.floor(cy - ry * 2.2)); y < Math.min(HEIGHT, cy + ry * 2.2); y++)
      for (let x = Math.max(0, Math.floor(cx - rx * 2.2)); x < Math.min(WORLD, cx + rx * 2.2); x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        L[y * WORLD + x] += power * Math.exp(-d);
      }
  };
  for (const x of LAMPS) {
    splash(x + 9, up(LAMP_H - 26), 40, 34, 3.3);
    splash(x + 9, BASE + 4, 34, 6, 3.4);
  }
  for (const [x, y, r, p] of lights) splash(x, y, r, Math.min(r, 24), p);

  // Lamp cones and halos, drawn over the people.
  const cones = document.createElement("canvas");
  cones.width = WORLD;
  cones.height = HEIGHT;
  const c = cones.getContext("2d");
  for (const x of LAMPS) {
    const cx = x + 9;
    const top = up(LAMP_H - 7);
    for (let y = top; y < BASE + 6; y++) {
      const f = (y - top) / (BASE + 6 - top);
      const half = 3 + f * 27;
      for (let i = -Math.floor(half); i <= half; i++) {
        const edge = 1 - Math.abs(i) / half;
        const a = Math.min(1, edge * 2.4) * (0.3 - f * 0.17);
        c.fillStyle = `rgba(255,240,180,${(Math.round(a * 10 + ((i + y) & 1) * 0.5) / 10).toFixed(2)})`;
        c.fillRect(cx + i, y, 1, 1);
      }
    }
    for (const [r, a] of [[11, 0.1], [7, 0.16], [4, 0.3]]) {
      c.fillStyle = `rgba(255,244,196,${a})`;
      for (let dy = -r; dy <= r; dy++) {
        const h = Math.floor(Math.sqrt(r * r - dy * dy));
        c.fillRect(cx - h, up(LAMP_H - 5) + dy, h * 2 + 1, 1);
      }
    }
  }
  // The same street at three times of day.
  const at = (lamps, sky) => {
    const v = new Float32Array(L.length);
    for (let i = 0; i < v.length; i++) v[i] = L[i] * lamps + sky;
    return W.bake(v);
  };
  return { main: W.bake(L), dusk: at(0.86, 0.85), dawn: at(0.3, 1.75), glow: bloom(W), cones, light: L };
}
