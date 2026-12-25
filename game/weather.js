// What passes between you and the street, the storm behind it, and the tools that hang above it.
import { Buf, bayer } from "./pixel.js";
import { rnd } from "./backdrop.js";

/* ---- close to the lens: dark shapes that slide by faster than the street ---- */
const CLOSE = 1.6;
function shapes(H) {
  const agave = new Buf(54, 50);
  for (let k = 0; k < 11; k++) {
    const a = -Math.PI * (0.08 + (k / 10) * 0.84);
    const l = 20 + (k % 3) * 5;
    for (let s = 0; s < l; s++) {
      const x = 27 + Math.cos(a) * s;
      const y = 32 + Math.sin(a) * s + s * s * 0.012;
      const wide = Math.max(1, Math.round(4 * (1 - s / l)));
      agave.rect(Math.round(x), Math.round(y), wide, 2, "GR", k % 2 ? 0.5 : 1.3);
    }
  }
  agave.rect(12, 32, 31, 18, "DK", (i, j) => (j < 2 ? 2.2 : 0.4));

  const post = new Buf(22, H + 10);
  post.rect(8, 0, 5, H + 10, "DK", (i) => (i === 4 ? 1.7 : i === 0 ? 0.9 : 0.2));
  post.rect(6, H - 24, 9, 34, "DK", (i) => (i === 7 ? 1.8 : 0.3));
  post.rect(5, H - 26, 11, 2, "DK", 2);

  const trunk = new Buf(20, H + 10);
  for (let y = 0; y < H + 10; y++) {
    const x = 5 + Math.round(Math.sin(y * 0.018) * 3);
    for (let i = 0; i < 11; i++) trunk.px(x + i, y, "WD", y % 7 < 2 ? 0 : i > 8 ? 1.7 : 0.5);
  }
  return Object.fromEntries(Object.entries({ agave, post, trunk }).map(([k, b]) => [k, b.bake(0, 0.6)]));
}
// kept clear of the places where you stop, so nothing hides you or a window for long
const ROW = [["agave", 92], ["post", 397], ["agave", 465], ["trunk", 595], ["agave", 945], ["post", 1220], ["agave", 1308]];
export function makeFront(H, floor) {
  const set = shapes(H);
  return (g, cam, W) => {
    for (const [name, x] of ROW) {
      const img = set[name];
      const sx = Math.round(W / 2 + (x - cam - W / 2) * CLOSE - img.width / 2);
      if (sx > W || sx + img.width < 0) continue;
      g.drawImage(img, sx, img.height > H ? 0 : floor - img.height);
    }
  };
}

/* ---- lightning: one soft flash, then a long wait ---- */
export function makeStorm() {
  const s = { wait: 6, age: 9, seed: 1, path: [] };
  const grow = (x, y, end, r, w) => {
    let i = 0;
    while (y < end) {
      const dx = Math.round((rnd(r + i) - 0.5) * 7);
      const dy = 3 + Math.round(rnd(r + i + 50) * 5);
      for (let k = 0; k < dy; k++) s.path.push([Math.round(x + (dx * k) / dy), y + k, w]);
      x += dx;
      y += dy;
      if (w > 1 && rnd(r + i + 90) < 0.22) grow(x, y, Math.min(end, y + 14 + rnd(r + i) * 26), r + i * 7 + 13, 1);
      i++;
    }
  };
  return {
    s,
    // true at the moment it strikes
    step(dt, on, W, groundY) {
      s.age += dt;
      s.wait -= dt;
      if (s.wait > 0 || !on) return false;
      s.wait = 15 + rnd(s.seed * 3) * 9;
      s.age = 0;
      s.seed += 17;
      s.path = [];
      s.x = 0.12 + rnd(s.seed) * 0.7;
      grow(Math.round(W * s.x), Math.round(groundY * 0.2), groundY - 26, s.seed, 2);
      return true;
    },
    get flash() {
      return s.age < 0.06 ? s.age / 0.06 : s.age > 2 ? 0 : Math.exp(-(s.age - 0.06) / 0.34);
    },
    bolt(g) {
      const a = Math.max(0, 1 - s.age / 0.36);
      if (!a) return;
      for (const [x, y, w] of s.path) {
        g.fillStyle = `rgba(150,220,220,${0.3 * a})`;
        g.fillRect(x - w, y, w * 3, 1);
        g.fillStyle = `rgba(246,255,238,${a})`;
        g.fillRect(x, y, w, 1);
      }
    },
  };
}

/* ---- a tool to jump for: a little chip in a halo ---- */
export function chip() {
  const c = document.createElement("canvas");
  c.width = c.height = 33;
  const g = c.getContext("2d");
  for (let y = 0; y < 33; y++)
    for (let x = 0; x < 33; x++) {
      const a = Math.max(0, 1 - Math.hypot(x - 16, y - 16) / 16.5) ** 1.5;
      if (a + bayer(x, y) * 0.24 > 0.16) {
        g.fillStyle = `rgba(255,226,140,${(Math.ceil(a * 5) / 10).toFixed(2)})`;
        g.fillRect(x, y, 1, 1);
      }
    }
  const r = (x, y, w, h, f) => {
    g.fillStyle = f;
    g.fillRect(x, y, w, h);
  };
  for (const k of [12, 15, 18]) {
    r(k, 9, 2, 15, "#f7d98a");
    r(9, k, 15, 2, "#f7d98a");
  }
  r(10, 10, 13, 13, "#0a181e");
  r(11, 11, 11, 11, "#1f6a52");
  r(11, 11, 11, 1, "#74b585");
  r(14, 14, 5, 5, "#fff6d0");
  r(15, 15, 3, 3, "#ee7a50");
  return c;
}
