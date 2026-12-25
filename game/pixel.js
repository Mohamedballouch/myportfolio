// A very small pixel-art painter. Things are painted as "material + brightness level";
// lamps then raise the level, and an ordered dither turns levels into a few flat colours.

export const RAMPS = {
  PL: ["#0c2028", "#14323a", "#21494c", "#436659", "#86906c", "#c8bb88", "#f1e3b6"], // cream plaster
  ST: ["#0a1b22", "#10292f", "#1a3c40", "#2f5450", "#587062", "#8f9a78", "#cfc797"], // grey-green stone
  OC: ["#12202a", "#1f3138", "#3a4640", "#6f6544", "#a98647", "#d9ae5b", "#f7d98a"], // ochre
  RS: ["#141f2a", "#232f39", "#45414a", "#7a5552", "#b5766a", "#dfa183", "#f8d0a4"], // rose plaster
  GR: ["#08201f", "#0c302c", "#12483d", "#1f6a52", "#3c8f69", "#74b585", "#b7d9a4"], // shutters, tiles
  RD: ["#1d1219", "#35161d", "#5f1c20", "#982a25", "#cf4430", "#ee7a50", "#ffb587"], // taxi red
  WD: ["#150f14", "#261719", "#41241e", "#6b3d27", "#9b6036", "#c98c52", "#f0bd82"], // wood, the coat
  DK: ["#060f14", "#0a181e", "#10252c", "#1a383e", "#2d5353", "#4f7569", "#86997a"], // iron, glass
  SK: ["#1c1416", "#3a2320", "#653a2b", "#95583a", "#c2814f", "#e5ab74", "#fbd6a4"], // skin
  BR: ["#08090c", "#10100f", "#1c1714", "#2c211a", "#443225", "#664b35", "#8c6c4c"], // hair and beard
  WH: ["#12262d", "#22424a", "#3f6a6b", "#76988a", "#b6c2a2", "#e6dfba", "#fff6dc"], // white
  BL: ["#0a1c2c", "#0f2c44", "#184566", "#25658c", "#4a8fae", "#8dbcc2", "#cfe2d2"], // enamel blue
};
const names = Object.keys(RAMPS);
export const abgr = (h) => {
  const n = parseInt(h.slice(1), 16);
  return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
};
const table = names.map((n) => RAMPS[n].map(abgr));
const ids = Object.fromEntries(names.map((n, i) => [n, i + 1]));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
export const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

const F5 = {
  A: "0e11111f111111", B: "1e11111e11111e", C: "0e11101010110e", D: "1e11111111111e", E: "1f10101e10101f",
  F: "1f10101e101010", G: "0e11101711110e", H: "1111111f111111", I: "0e04040404040e", J: "0702020202120c",
  K: "11121418141211", L: "1010101010101f", M: "111b1515111111", N: "11191513111111", O: "0e11111111110e",
  P: "1e11111e101010", Q: "0e11111115120d", R: "1e11111e141211", S: "0f10100e01011e", T: "1f040404040404",
  U: "1111111111110e", V: "11111111110a04", W: "11111115151b11", X: "11110a040a1111", Y: "11110a04040404",
  Z: "1f01020408101f", 0: "0e11131519110e", 1: "040c040404040e", 2: "0e11010608101f", 3: "1e01010e01011e",
  4: "02060a121f0202", 5: "1f101e0101110e", 6: "0e10101e11110e", 7: "1f010204080808", 8: "0e11110e11110e",
  9: "0e11110f01010e", "-": "0000000e000000", "’": "04080000000000", " ": "00000000000000",
};
const F3 = {
  0: "75557", 1: "26227", 2: "71747", 3: "71717", 4: "55711", 5: "74717", 6: "74757", 7: "71222", 8: "75757", 9: "75717", "-": "00700",
};

export class Buf {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.m = new Uint8Array(w * h);
    this.l = new Float32Array(w * h);
    this.e = new Uint32Array(w * h);
  }
  px(x, y, m, l) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    this.m[i] = ids[m];
    this.l[i] = l;
    this.e[i] = 0;
  }
  add(x, y, d) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.l[(y | 0) * this.w + (x | 0)] += d;
  }
  shade(x, y, w, h, d) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.add(x + i, y + j, typeof d === "function" ? d(i, j) : d);
  }
  rect(x, y, w, h, m, l) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, m, typeof l === "function" ? l(i, j) : l);
  }
  glow(x, y, w, h, colour) {
    const c = abgr(colour);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const X = (x + i) | 0;
        const Y = (y + j) | 0;
        if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
        this.m[Y * this.w + X] = 255;
        this.e[Y * this.w + X] = c;
      }
  }
  cut(x, y, w, h) {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const X = (x + i) | 0;
        const Y = (y + j) | 0;
        if (X >= 0 && Y >= 0 && X < this.w && Y < this.h) this.m[Y * this.w + X] = 0;
      }
  }
  disc(cx, cy, r, m, l, part = "all") {
    for (let dy = -r; dy <= r; dy++) {
      if (part === "top" && dy > 0) continue;
      const half = Math.floor(Math.sqrt(r * r - dy * dy + r * 0.6));
      for (let dx = -half; dx <= half; dx++) this.px(cx + dx, cy + dy, m, typeof l === "function" ? l(dx, dy) : l);
    }
  }
  line(x0, y0, x1, y1, m, l, t = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let k = 0; k <= n; k++) {
      const x = Math.round(x0 + ((x1 - x0) * k) / n - (t - 1) / 2);
      const y = Math.round(y0 + ((y1 - y0) * k) / n);
      for (let i = 0; i < t; i++) this.px(x + i, y, m, l);
    }
  }
  // paint(x, y) is called for every set pixel of the text
  text(x, y, s, paint, k = 1, vertical = false) {
    let cx = x;
    let cy = y;
    for (const ch of s) {
      const g = F5[ch];
      if (g)
        for (let r = 0; r < 7; r++) {
          const bits = parseInt(g.slice(r * 2, r * 2 + 2), 16);
          for (let c = 0; c < 5; c++)
            if (bits & (16 >> c)) for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) paint(cx + c * k + a, cy + r * k + b);
        }
      if (vertical) cy += 8 * k;
      else cx += (ch === " " ? 4 : 6) * k;
    }
  }
  small(x, y, s, paint) {
    let cx = x;
    for (const ch of s) {
      const g = F3[ch];
      if (g) for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (parseInt(g[r], 16) & (4 >> c)) paint(cx + c, y + r);
      cx += 4;
    }
  }
  map(x, y, rows, paint) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => ch !== "." && ch !== " " && paint(x + i, y + j, ch)));
  }
  bake(light, spread = 0.95) {
    const c = document.createElement("canvas");
    c.width = this.w;
    c.height = this.h;
    const ctx = c.getContext("2d");
    const im = ctx.createImageData(this.w, this.h);
    const out = new Uint32Array(im.data.buffer);
    for (let y = 0, i = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++, i++) {
        const m = this.m[i];
        if (!m) continue;
        if (m === 255) out[i] = this.e[i];
        else {
          const v = this.l[i] + (light ? (typeof light === "number" ? light : light[i]) : 0) + bayer(x, y) * spread;
          out[i] = table[m - 1][v < 0 ? 0 : v > 6 ? 6 : Math.round(v)];
        }
      }
    ctx.putImageData(im, 0, 0);
    return c;
  }
}

// Vertical gradient through a list of colours, dithered.
export function gradient(w, h, stops) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  const im = ctx.createImageData(w, h);
  const out = new Uint32Array(im.data.buffer);
  const cols = stops.map((s) => abgr(s[0]));
  for (let y = 0, i = 0; y < h; y++) {
    const t = y / (h - 1);
    let k = 0;
    while (k < stops.length - 2 && t > stops[k + 1][1]) k++;
    const f = (t - stops[k][1]) / (stops[k + 1][1] - stops[k][1]);
    for (let x = 0; x < w; x++, i++) out[i] = f + bayer(x, y) * 0.9 > 0.5 ? cols[k + 1] : cols[k];
  }
  ctx.putImageData(im, 0, 0);
  return c;
}
export function textWidth(s) {
  return [...s].reduce((n, ch) => n + (ch === " " ? 4 : 6), -1);
}
