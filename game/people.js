// The detective, the cat and the taxi, painted frame by frame.
import { Buf } from "./pixel.js";

export const MAN = { w: 34, h: 40, cx: 16 };

// One pose. s: stride (-1..1), k1/k2: knee bends, bob: body drop in pixels, sway: how far the coat trails.
function man(s, k1, k2, bob, sway, arm, blink) {
  const { w, h, cx } = MAN;
  const B = new Buf(w, h);
  const foot = h - 1;
  const hip = foot - 13 + bob;
  const leg = (dir, knee, l, x0) => {
    const a = dir * 0.56;
    const kx = x0 + Math.sin(a) * 6.5;
    const ky = hip + Math.cos(a) * 6;
    const b = a - knee;
    const fx = kx + Math.sin(b) * 6;
    const fy = Math.min(foot - 1, ky + Math.cos(b) * 6.4);
    B.line(x0, hip, kx, ky, "DK", l, 4);
    B.line(kx, ky, fx, fy, "DK", l, 3);
    B.rect(Math.round(fx) - 1, Math.round(fy) + (fy >= foot - 1.6 ? 1 : 0), 5, 1, "BR", l + 0.5);
    B.rect(Math.round(fx) - 1, Math.round(fy) + (fy >= foot - 1.6 ? 0 : -1), 3, 1, "BR", l + 0.9);
  };
  const y0 = 13 + bob;
  // far arm and far leg
  B.line(cx + 1, y0 + 3, cx + 1 + Math.sin(-arm) * 9, y0 + 12, "WD", 0.8, 3);
  leg(-s, k2, 0.6, cx - 1);
  leg(s, k1, 1.5, cx);
  // coat
  const hem = foot - 7 + bob;
  for (let y = y0; y <= hem; y++) {
    const f = (y - y0) / (hem - y0);
    const spread = Math.abs(s) * 2.6;
    const left = Math.round(cx - 5 - f * 2.2 - (spread + sway) * f * f);
    const right = Math.round(cx + 4 + f * 1.8 + spread * 0.8 * f * f);
    for (let x = left; x <= right; x++) {
      let l = 2.2;
      if (x <= left + 1) l = 1.2;
      if (x >= right - 1) l = 3.1;
      if (y === y0) l += 0.4;
      B.px(x, y, "WD", l);
    }
    if (f > 0.7 && Math.abs(s) > 0.35) B.px(cx + 1, y, "WD", 0.6);
  }
  // belt, buckle, pocket
  for (let x = cx - 6; x <= cx + 5; x++) if (B.m[(y0 + 8) * w + x]) B.px(x, y0 + 8, "WD", 0.9);
  B.px(cx + 3, y0 + 8, "OC", 4.4);
  B.rect(cx + 1, y0 + 11, 3, 1, "WD", 1.2);
  // shirt, tie, lapel
  B.rect(cx + 3, y0, 2, 4, "WH", 4);
  B.px(cx + 4, y0 + 1, "DK", 0.6);
  B.px(cx + 4, y0 + 2, "DK", 0.6);
  B.px(cx + 3, y0 + 3, "DK", 0.6);
  B.line(cx + 2, y0, cx + 3, y0 + 5, "WD", 3.4);
  // near arm
  const ax = cx - 1 + Math.sin(arm) * 5;
  const ay = y0 + 7;
  const hx = ax + Math.sin(arm + 0.35) * 5;
  const hy = ay + 5;
  B.line(cx - 1, y0 + 2, ax, ay, "WD", 2.9, 3);
  B.line(ax, ay, hx, hy, "WD", 2.9, 3);
  B.line(cx - 3, y0 + 3, ax - 2, ay, "WD", 1.1);
  B.rect(Math.round(hx) - 1, Math.round(hy) + 1, 3, 2, "SK", 3.4);
  // head
  const hy0 = 5 + bob;
  B.rect(cx - 3, hy0, 7, 8, "SK", 2.7);
  B.rect(cx + 2, hy0, 2, 5, "SK", 3.5);
  B.px(cx + 4, hy0 + 3, "SK", 3.7);
  B.rect(cx - 4, hy0, 3, 5, "BR", 1.6);
  B.px(cx - 1, hy0 + 2, "SK", 2.2);
  B.px(cx - 1, hy0 + 3, "SK", 2);
  B.rect(cx - 3, hy0, 7, 1, "SK", 1.3);
  B.rect(cx - 3, hy0 + 5, 7, 3, "BR", 1.5);
  B.rect(cx - 2, hy0 + 4, 1, 2, "BR", 1.5);
  B.px(cx + 3, hy0 + 4, "BR", 1.5);
  B.px(cx + 2, hy0 + 5, "SK", 2);
  B.px(cx + 3, hy0 + 5, "SK", 2.2);
  if (!blink) B.px(cx + 2, hy0 + 2, "BR", 0.5);
  // popped collar
  B.rect(cx - 4, y0 - 2, 5, 2, "WD", 3);
  B.px(cx - 5, y0 - 1, "WD", 2.2);
  // hat
  B.rect(cx - 7, hy0 - 1, 14, 1, "WD", 1.6);
  B.px(cx + 7, hy0, "WD", 1.6);
  B.px(cx - 8, hy0 - 1, "WD", 1.2);
  B.rect(cx - 4, hy0 - 3, 8, 2, "RD", 2.4);
  B.rect(cx - 4, hy0 - 5, 8, 2, "WD", 2.6);
  B.rect(cx - 3, hy0 - 6, 3, 1, "WD", 2.9);
  B.rect(cx + 1, hy0 - 6, 2, 1, "WD", 2.9);
  B.rect(cx + 2, hy0 - 5, 2, 2, "WD", 3.3);
  return B;
}
export function detective() {
  const poses = [];
  for (let i = 0; i < 8; i++) {
    const p = (i / 8) * Math.PI * 2;
    const s = Math.sin(p);
    const c = Math.cos(p);
    poses.push(man(s, Math.max(0, c) * 1.05, Math.max(0, -c) * 1.05, Math.round(Math.abs(s) * 1.2), 1.2 + Math.abs(c), -s * 0.75, false));
  }
  const idle = [man(0.12, 0, 0, 0, 0, 0.06, false), man(0.12, 0, 0, 1, 0.3, 0.06, false), man(0.12, 0, 0, 0, 0, 0.06, true)];
  const bake = (list) => [0, 0.88, 1.86].map((l) => list.map((b) => b.bake(l, 0.5)));
  const jump = [man(0.85, 0.25, 1.3, 0, 2.6, -1, false), man(0.7, 0.9, 0.2, 0, -0.6, 0.9, false)]; // up, down
  return { walk: bake(poses), idle: bake(idle), jump: bake(jump) };
}

const CAT = {
  sit: [
    ["..........1.1", ".........1111", ".........1e1e", ".........1111", "........1112.", ".......1111..", "......11111..", ".....111111..", ".2...111111..", ".1...111111..", ".11.1111.11..", "..111111.11.."],
    ["..........1.1", ".........1111", ".........1e1e", ".........1111", "........1112.", ".......1111..", "......11111..", ".....111111..", ".....111111..", "2....111111..", "11..1111.11..", ".1111111.11.."],
  ],
  walk: [
    [".2...............", ".1............1.1", ".1...........1111", ".11..........1e1e", "..111111111111112", "..1111111111111..", "..111111111111...", "..11.111111.11...", "..11........11...", ".11........11.1..", ".1.........1...1."],
    ["2................", "1.............1.1", "11...........1111", ".11..........1e1e", "..111111111111112", "..1111111111111..", "..111111111111...", "...11.1111.11....", "...11......11....", "....11....11.....", ".....1....1......"],
    ["2................", "1.............1.1", "1............1111", ".1...........1e1e", "..111111111111112", "..1111111111111..", "..111111111111...", "..11.111111.11...", ".11..........11..", ".1............1..", "1..............1."],
    [".2...............", ".1............1.1", ".11..........1111", "..1..........1e1e", "..111111111111112", "..1111111111111..", "..111111111111...", "...11.1111.11....", "....11....11.....", "...11......11....", "...1........1...."],
  ],
};
export function cat() {
  const make = (rows) => {
    const B = new Buf(18, 12);
    const at = (x, y) => (rows[y] ?? "")[x] ?? ".";
    B.map(0, 12 - rows.length, rows, (x, y, ch) => {
      const r = y - (12 - rows.length);
      const edge = at(x, r - 1) === "." || at(x + 1, r) === ".";
      if (ch === "e") B.px(x, y, "GR", 5);
      else if (ch === "2") B.px(x, y, "WH", 3.4);
      else B.px(x, y, edge ? "DK" : "BR", edge ? 3 : 0.4);
    });
    return B;
  };
  const bake = (list) => [0, 0.9, 1.8].map((l) => list.map((r) => make(r).bake(l, 0.5)));
  return { sit: bake(CAT.sit), walk: bake(CAT.walk) };
}

export function taxi() {
  const B = new Buf(58, 24);
  const r = (x, y, w, h, m, l) => B.rect(x, y, w, h, m, l);
  // body
  r(4, 10, 50, 9, "RD", 3.3);
  r(2, 12, 54, 6, "RD", 3.1);
  r(4, 10, 50, 1, "RD", 4.6);
  r(2, 17, 54, 2, "RD", 1.8);
  for (let k = 0; k < 7; k++) r(14 + k - (k > 4 ? 0 : 0), 10 - k, 32 - k * 2, 1, "RD", 3.4);
  r(18, 3, 24, 1, "RD", 4.6);
  // glass
  for (let k = 0; k < 5; k++) {
    B.glow(17 + (4 - k), 5 + k, 10 - (4 - k) + 0, 1, k < 2 ? "#cfe2b0" : "#8fb596");
    B.glow(30, 5 + k, 10 - (4 - k), 1, k < 2 ? "#cfe2b0" : "#8fb596");
  }
  r(28, 4, 2, 6, "RD", 2.6);
  // driver
  B.glow(34, 6, 3, 4, "#1f3a3c");
  // roof rack and lamp
  r(20, 1, 20, 1, "DK", 2);
  r(21, 2, 1, 1, "DK", 2);
  r(38, 2, 1, 1, "DK", 2);
  B.glow(27, 0, 6, 2, "#fff6d0");
  // door line, handle
  r(29, 10, 1, 8, "RD", 1.9);
  r(32, 12, 3, 1, "WH", 4);
  r(24, 12, 3, 1, "WH", 4);
  // lights
  B.glow(53, 12, 3, 3, "#fff6d0");
  B.glow(2, 12, 2, 3, "#ff8a5a");
  // wheels
  for (const x of [13, 44]) {
    B.disc(x, 19, 4, "DK", 0.6);
    B.disc(x, 19, 2, "ST", 3.2);
  }
  return B.bake(0.3, 0.5);
}

// People hurrying home under umbrellas.
export function passers() {
  const make = (coat, brolly, f) => {
    const B = new Buf(24, 38);
    const s = [1, 0.3, -1, -0.3][f];
    const bob = f % 2 ? 0 : 1;
    B.line(11, 26 + bob, 11 + s * 4, 36, "DK", 0.9, 2);
    B.line(12, 26 + bob, 12 - s * 4, 36, "DK", 1.5, 2);
    for (let y = 14; y < 28; y++) for (let x = 8 - ((y - 14) >> 3); x < 15 + ((y - 14) >> 3); x++) B.px(x, y + bob, coat, x < 9 ? 1.2 : x > 13 ? 2.9 : 2.1);
    B.rect(9, 9 + bob, 5, 5, "SK", 2.4);
    B.rect(9, 8 + bob, 5, 2, "BR", 1);
    B.rect(9, 9 + bob, 2, 4, "BR", 1);
    B.line(14, 17 + bob, 17, 14 + bob, coat, 2.7, 2);
    B.rect(17, 3 + bob, 1, 12, "DK", 2.4);
    for (let dy = -8; dy <= 0; dy++) {
      const half = Math.floor(Math.sqrt(64 - dy * dy) * 1.35);
      for (let dx = -half; dx <= half; dx++) B.px(13 + dx, 9 + dy + bob, brolly, 2.6 - dx * 0.09 - dy * 0.06 + (Math.abs(dx % 5) === 0 ? -0.7 : 0));
    }
    B.rect(13, bob, 1, 1, "DK", 2);
    return B;
  };
  return [["BL", "RD"], ["DK", "OC"], ["RD", "WH"], ["GR", "BL"], ["OC", "GR"]].map(([c, b]) => [0, 0.9, 1.8].map((l) => [0, 1, 2, 3].map((f) => make(c, b, f).bake(l, 0.5))));
}
export function tram() {
  const B = new Buf(170, 34);
  for (const x0 of [0, 57, 114]) {
    B.rect(x0 + (x0 ? 2 : 0), 6, 54, 24, "RD", 2.6);
    B.rect(x0 + 2, 4, 52, 2, "WH", 3);
    B.rect(x0 + 2, 24, 52, 1, "WH", 4);
    for (let i = 0; i < 5; i++) {
      B.glow(x0 + 5 + i * 10, 9, 8, 10, i % 3 === 1 ? "#ffe9a6" : "#fff2c8");
      if ((x0 + i * 7) % 3 !== 0) B.glow(x0 + 7 + i * 10, 13, 4, 6, "#3a3b3a");
    }
    B.rect(x0 + 8, 30, 10, 3, "DK", 1);
    B.rect(x0 + 36, 30, 10, 3, "DK", 1);
  }
  B.rect(54, 8, 5, 20, "DK", 1);
  B.rect(111, 8, 5, 20, "DK", 1);
  B.line(84, 4, 90, 0, "DK", 2);
  return B.bake(0.6, 0.5);
}
