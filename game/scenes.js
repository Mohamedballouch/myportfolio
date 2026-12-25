// A small animated pixel scene for each project, 128 by 72, drawn from scratch every frame.
export const W = 128;
export const H = 72;
const NIGHT = "#0c2630";
const DEEP = "#071920";
const TEAL = "#1f6a6b";
const MINT = "#8fd1b0";
const CREAM = "#ffe9a6";
const PAPER = "#f6ebc4";
const RED = "#cf4430";
const OCHRE = "#e0a93a";
const WOOD = "#7a4526";
const YELLOW = "#ffd21f";
const rnd = (n) => {
  const v = Math.sin(n * 91.7 + 13.3) * 43758.5453;
  return v - Math.floor(v);
};
const mix = (a, b, f) => a + (b - a) * Math.max(0, Math.min(1, f));
const soft = (f) => {
  const x = Math.max(0, Math.min(1, f));
  return x * x * (3 - 2 * x);
};
const LETTERS = { C: "74447", M: "57755", H: "55755", R: "65655", B: "65656", U: "55557", Y: "55222", S: "74717", E: "74647", A: "25755", D: "65556", I: "72227", "?": "71302", "!": "22202" };

function tools(g) {
  const R = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const word = (x, y, s, c) => {
    [...s].forEach((ch, k) => [...(LETTERS[ch] ?? "00000")].forEach((r, j) => [4, 2, 1].forEach((b, i) => parseInt(r, 16) & b && R(x + k * 4 + i, y + j, 1, 1, c))));
  };
  // a small person, standing on y
  const guy = (x, y, coat, step = 0, o = {}) => {
    const s = Math.floor(step) % 2;
    const d = o.dir ?? 1;
    x = Math.round(x);
    y = Math.round(y);
    if (!o.seat) {
      R(x - 2 - s, y - 4, 2, 4, "#1b2f38");
      R(x + s, y - 4, 2, 4, "#0f1f27");
    }
    R(x - 3, y - 11, 6, 8, coat);
    R(x + (d > 0 ? -3 : 2), y - 11, 1, 8, "rgba(0,0,0,.28)");
    R(x - 2, y - 15, 4, 4, "#c2814f");
    R(x + (d > 0 ? -2 : 1), y - 15, 1, 3, o.hair ?? "#1c1714");
    R(x - 2, y - 16, 4, 2, o.hair ?? "#1c1714");
    if (o.beard) R(x - 1 + (d > 0 ? 0 : -1), y - 12, 3, 1, "#1c1714");
    if (o.hat) {
      R(x - 4, y - 16, 8, 1, "#5e3520");
      R(x - 2, y - 19, 4, 3, "#9b6036");
      R(x - 2, y - 17, 4, 1, RED);
    }
  };
  const bubble = (x, y, w, h, c = PAPER, tail = 1) => {
    R(x + 1, y, w - 2, h, c);
    R(x, y + 1, w, h - 2, c);
    if (tail) {
      R(x + 3, y + h, 3, 1, c);
      R(x + 3, y + h + 1, 1, 1, c);
    }
  };
  const tick = (x, y, c = "#1f8a55") => {
    R(x, y + 2, 1, 2, c);
    R(x + 1, y + 3, 1, 2, c);
    R(x + 2, y + 2, 1, 2, c);
    R(x + 3, y + 1, 1, 2, c);
    R(x + 4, y, 1, 2, c);
  };
  const heart = (x, y, c = RED) => {
    R(x, y, 2, 2, c);
    R(x + 3, y, 2, 2, c);
    R(x, y + 1, 5, 2, c);
    R(x + 1, y + 3, 3, 1, c);
    R(x + 2, y + 4, 1, 1, c);
  };
  const frame = (x, y, w, h, c) => {
    R(x, y, w, 1, c);
    R(x, y + h - 1, w, 1, c);
    R(x, y, 1, h, c);
    R(x + w - 1, y, 1, h, c);
  };
  return { R, word, guy, bubble, tick, heart, frame };
}

export const SCENES = {
  // Search the shelves, pull one page, mark the line that answers.
  "insurance-rag"(g, t) {
    const { R, guy, bubble, tick, frame } = tools(g);
    R(0, 0, W, H, "#12363e");
    for (let r = 0; r < 5; r++) {
      const y = 3 + r * 12;
      R(3, y, 80, 11, "#0b252c");
      for (let c = 0; c < 13; c++) {
        const h = Math.floor(rnd(r * 13 + c) * 3);
        const col = ["#8a2f27", TEAL, "#b98a3a", "#5c7f6a", "#d9c58e"][Math.floor(rnd(c * 7 + r) * 5)];
        R(5 + c * 6, y + 1 + h, 5, 10 - h, col);
        R(6 + c * 6, y + 3 + h, 3, 1, "rgba(255,240,200,.5)");
      }
      R(2, y + 11, 82, 1, WOOD);
    }
    R(0, 64, W, 8, "#0a1d25");
    const k = t % 7.4;
    const stops = [[1, 0], [6, 1], [3, 3], [10, 0], [8, 4], [2, 2], [9, 2]];
    const [c, r] = stops[Math.min(6, Math.floor(k / 0.36))];
    const bx = 5 + c * 6;
    const by = 3 + r * 12;
    if (k < 2.8) {
      g.fillStyle = "rgba(255,240,180,.16)";
      g.beginPath();
      g.moveTo(104, 47);
      g.lineTo(bx - 1, by);
      g.lineTo(bx + 6, by + 11);
      g.fill();
    }
    frame(bx - 1, by, 7, 11, k > 2.5 ? YELLOW : CREAM);
    const f = soft((k - 2.8) / 0.8);
    const x = mix(bx, 92, f);
    const y = mix(by, 12, f);
    if (k > 2.8) {
      R(x, y, mix(5, 32, f), mix(10, 40, f), PAPER);
      if (f === 1) {
        for (let i = 0; i < 7; i++) if (i !== 3) R(95, 16 + i * 5, i % 3 === 2 ? 17 : 26, 2, "#a39a78");
        const m = soft((k - 3.9) / 0.6);
        R(94, 30, 28 * m, 4, YELLOW);
        R(95, 31, 26, 2, "#3a3222");
      }
    }
    guy(100, 66, "#9b6036", 0, { hat: true, beard: true, dir: k < 3.4 ? -1 : 1 });
    R(104, 57, 5, 2, "#c2814f");
    if (k > 5) {
      bubble(66, 38, 24, 12);
      tick(70, 41);
      R(78, 42, 9, 1, "#3a3222");
      R(78, 45, 7, 1, "#3a3222");
    }
  },
  // Four departments ask. The agents answer, each with its source.
  agents(g, t, departments) {
    const { R, word, guy, bubble, frame } = tools(g);
    R(0, 0, W, H, NIGHT);
    ["#8a2f27", "#a9782c", "#25658c", "#1f6a52"].forEach((col, i) => {
      const n = departments[i];
      const x = i * 32;
      R(x + 1, 2, 30, 62, "#183f47");
      R(x + 1, 2, 30, 9, col);
      word(x + 16 - n.length * 2, 4, n, "#fff6dc");
      R(x + 1, 62, 30, 2, "#0a1d25");
      if (i === 2) {
        R(x + 5, 16, 20, 9, "#8dbcc2");
        R(x + 5, 21 + Math.round(Math.sin(t * 2)), 20, 4, "#25658c");
        R(x + 12 + Math.round(Math.sin(t)), 18 + Math.round(Math.sin(t * 2)), 7, 3, "#f6ebc4");
      } else {
        R(x + 5, 16, 20, 9, "#0c2630");
        for (let c = 0; c < 3; c++) R(x + 7 + c * 6, 18, 4, 5, ["#d9c58e", "#8fd1b0", "#ee7a50"][(c + i) % 3]);
      }
      const k = (t + i * 1.7) % 6.8;
      guy(x + 10, 60, ["#d9c58e", "#ee7a50", "#fff6dc", "#5c7f6a"][i], 0, { seat: true, hair: ["#443225", "#1c1714", "#8c6c4c", "#76988a"][i] });
      R(x + 3, 54, 16, 8, WOOD);
      R(x + 3, 54, 16, 1, "#c98c52");
      if (k > 0.4 && k < 3) {
        bubble(x + 9, 30, 9, 9);
        word(x + 12, 32, "?", RED);
      }
      const come = k < 2 ? 0 : k < 3 ? soft(k - 2) : k < 5.6 ? 1 : 1 - soft((k - 5.6) / 0.8);
      if (come > 0) {
        const ax = mix(x + 38, x + 25, come);
        g.save();
        g.beginPath();
        g.rect(x + 1, 0, 30, H);
        g.clip();
        guy(ax, 62, "#9b6036", come < 1 ? t * 9 : 0, { hat: true, dir: -1 });
        R(ax - 6, 53, 4, 5, PAPER);
        g.restore();
      }
      if (k > 3.1 && k < 5.8) {
        bubble(x + 5, 28, 22, 13);
        R(x + 8, 31, 15, 1, "#3a3222");
        R(x + 8, 33, 12, 1, "#3a3222");
        R(x + 8, 37, 6, 2, "#25658c");
        R(x + 15, 37, 4, 2, "#25658c");
      }
      frame(x, 1, 32, 64, DEEP);
    });
    R(0, 65, W, 7, DEEP);
    for (let i = 0; i < 9; i++) R(((i * 16 - t * 14) % 144 + 144) % 144 - 8, 68, 7, 1, TEAL);
  },
  // Years of film. The search stops on one frame.
  archive(g, t) {
    const { R, guy, frame } = tools(g);
    R(0, 0, W, H, "#0a1a20");
    const k = t % 7;
    const found = k > 4 && k < 6.6;
    const speed = k < 4 ? k * 32.8 - 3.2 * k * k : 80;
    const pic = (x, y, w, h, n) => {
      const p = ((n % 5) + 5) % 5;
      R(x, y, w, h, ["#7fb7a4", "#d9ae5b", "#4a8fae", "#cf6a50", "#cfe2b0"][p]);
      R(x, y + h * 0.62, w, h * 0.38, ["#1f6a52", "#7a4526", "#184566", "#5f1c20", "#2d5353"][p]);
      if (p === 0) R(x + w * 0.62, y + h * 0.14, w * 0.18, h * 0.26, CREAM);
      if (p === 1) R(x + w * 0.2, y + h * 0.3, w * 0.26, h * 0.5, "#2a120f");
      if (p === 2) R(x + w * 0.3, y + h * 0.46, w * 0.4, h * 0.2, PAPER);
      if (p === 3) {
        R(x + w * 0.4, y + h * 0.26, w * 0.2, h * 0.24, "#c2814f");
        R(x + w * 0.32, y + h * 0.5, w * 0.36, h * 0.5, "#14222a");
        R(x + w * 0.3, y + h * 0.22, w * 0.4, h * 0.08, "#3a2320");
      }
      if (p === 4) for (let i = 0; i < 3; i++) R(x + w * (0.16 + i * 0.26), y + h * (0.5 - i * 0.1), w * 0.14, h * (0.5 + i * 0.1), "#0b252c");
    };
    const n = found || k >= 6.6 ? 7 : Math.floor(t * 7);
    g.fillStyle = "rgba(255,244,200,.13)";
    g.beginPath();
    g.moveTo(31, 33);
    g.lineTo(58, 3);
    g.lineTo(58, 45);
    g.fill();
    R(56, 2, 66, 44, "#05100f");
    pic(58, 4, 62, 40, n);
    if (!found) R(58, 4 + Math.floor((t * 60) % 40), 62, 1, "rgba(255,255,255,.18)");
    if (found) frame(56, 2, 66, 44, Math.floor(t * 5) % 2 ? YELLOW : "#fff6dc");
    // projector
    const reel = (x, y, r, a) => {
      for (let dy = -r; dy <= r; dy++) {
        const h = Math.floor(Math.sqrt(r * r - dy * dy));
        R(x - h, y + dy, h * 2 + 1, 1, "#8f9a78");
      }
      for (let i = 0; i < 4; i++) R(x + Math.cos(a + i * 1.57) * (r - 3) - 1, y + Math.sin(a + i * 1.57) * (r - 3) - 1, 2, 2, "#0a1a20");
    };
    const a = found ? 2 : t * 5;
    reel(11, 17, 8, a);
    reel(25, 19, 6, -a);
    R(6, 26, 22, 14, TEAL);
    R(6, 26, 22, 1, MINT);
    R(28, 30, 5, 6, "#d4c89c");
    R(10, 40, 2, 9, WOOD);
    R(22, 40, 2, 9, WOOD);
    guy(42, 50, "#9b6036", 0, { hat: true, beard: true });
    // film strip
    R(0, 51, W, 20, "#05100f");
    const shift = speed % 18;
    const first = Math.floor(speed / 18);
    for (let i = -1; i < 8; i++) {
      const x = i * 18 - shift + 10;
      pic(x, 54, 16, 13, first + i);
      for (let j = 0; j < 4; j++) {
        R(x + j * 5, 52, 2, 1, "#8f9a78");
        R(x + j * 5, 69, 2, 1, "#8f9a78");
      }
    }
    frame(54, 52, 20, 18, found ? YELLOW : RED);
  },
  // Look at the chart, then say it in words.
  chart(g, t) {
    const { R, guy, frame } = tools(g);
    R(0, 0, W, H, "#15424a");
    for (let i = 0; i < 9; i++) R(i * 16, 0, 1, 64, "#184b53");
    R(0, 62, W, 10, WOOD);
    R(0, 62, W, 1, "#c98c52");
    R(5, 4, 72, 50, "#3a2320");
    R(7, 6, 68, 46, PAPER);
    R(12, 10, 1, 37, "#3a3222");
    R(12, 47, 58, 1, "#3a3222");
    const k = t % 6.4;
    const sx = 13 + Math.min(1, k / 2.8) * 57;
    [12, 19, 15, 26, 22, 34].forEach((h, i) => {
      const x = 16 + i * 9;
      const seen = x + 3 < sx;
      R(x, 47 - h, 6, h, seen ? (i === 5 ? RED : TEAL) : "#c9bd96");
      if (seen && i === 5 && k > 3) {
        frame(x - 2, 10, 10, 38, YELLOW);
      }
    });
    if (k < 2.8) {
      R(sx, 8, 1, 42, RED);
      R(sx - 6, 8, 6, 42, "rgba(207,68,48,.16)");
    }
    R(84, 5, 39, 45, "#fff6dc");
    R(84, 5, 39, 5, RED);
    const lines = [31, 26, 29, 18, 30, 23];
    let left = Math.max(0, k - 0.5) * 38;
    lines.forEach((w, i) => {
      const w2 = Math.min(w, Math.max(0, left));
      left -= w;
      R(88, 14 + i * 6, w2, 2, i === 3 ? RED : "#3a3222");
      if (w2 > 0 && w2 < w && Math.floor(t * 6) % 2) R(88 + w2 + 1, 13 + i * 6, 1, 4, "#3a3222");
    });
    guy(80, 66, "#9b6036", 0, { hat: true, beard: true, dir: k < 2.8 ? -1 : 1 });
    R(72 + (k < 2.8 ? 0 : 12), 55, 5, 1, "#c2814f");
  },
  // One customer in the crowd is about to leave. Notice before the door.
  churn(g, t) {
    const { R, guy, heart, word, bubble } = tools(g);
    R(0, 0, W, H, "#173e46");
    R(0, 58, W, 14, "#0d2a31");
    R(0, 58, W, 1, MINT);
    for (let i = 0; i < 5; i++) R(6 + i * 15, 8, 10, 14, "#0f3038");
    // the door
    R(108, 26, 18, 33, "#3a2320");
    R(110, 28, 14, 31, CREAM);
    R(110, 28, 5, 31, "#fff6dc");
    R(106, 16, 21, 8, RED);
    R(111, 19, 9, 2, "#fff6dc");
    R(118, 18, 1, 4, "#fff6dc");
    R(119, 19, 1, 2, "#fff6dc");
    // the gate that reads the signs
    const k = t % 7;
    const x = k < 3.1 ? mix(6, 82, k / 3.1) : k < 4.4 ? 82 : mix(82, 6, (k - 4.4) / 2.6);
    const near = Math.abs(x - 58) < 9 && k < 3.1;
    R(50, 24, 2, 35, "#8f9a78");
    R(66, 24, 2, 35, "#8f9a78");
    R(49, 22, 20, 3, "#d4c89c");
    R(57, 23, 4, 1, near ? RED : MINT);
    if (near) R(52, 25 + ((t * 40) % 32), 14, 1, RED);
    const crowd = ["#d9c58e", "#4a8fae", "#1f6a52", "#b5766a", "#e6dfba"];
    crowd.forEach((c, i) => guy(8 + i * 8, 62 + (i % 2) * 5 + (Math.sin(t * 1.4 + i) > 0.7 ? -1 : 0), c, 0, { dir: i % 2 ? 1 : -1, hair: ["#1c1714", "#8c6c4c", "#443225"][i % 3] }));
    const walking = k < 3.1 || k > 4.4;
    guy(x, 66, "#ee7a50", walking ? t * 7 : 0, { dir: k < 4.4 ? 1 : -1 });
    if (k > 2.1 && k < 4.2) {
      R(x - 2, 41, 5, 7, RED);
      word(x - 1, 42, "!", "#fff6dc");
    }
    // somebody calls in time
    guy(97, 66, "#9b6036", 0, { hat: true, beard: true, dir: -1 });
    if (k > 3.2 && k < 4.5) {
      bubble(86, 34, 16, 9, PAPER);
      R(89, 37, 10, 1, "#3a3222");
      R(89, 39, 7, 1, "#3a3222");
    }
    if (k > 4.4) heart(x - 2, 42 - Math.sin(t * 5), RED);
  },
  // Posts come in mixed and leave sorted.
  "social-data"(g, t) {
    const { R, heart, guy } = tools(g);
    R(0, 0, W, H, "#123640");
    R(2, 10, 20, 40, DEEP);
    R(4, 13, 16, 32, "#25658c");
    R(9, 47, 6, 1, "#4a8fae");
    for (let i = 0; i < 5; i++) {
      const y = 13 + ((i * 9 - t * 12) % 36 + 36) % 36;
      if (y < 40) R(6, y, 12, 5, i % 2 ? PAPER : "#8dbcc2");
    }
    R(22, 44, 58, 4, "#3a4640");
    for (let i = 0; i < 9; i++) R(24 + ((i * 7 + t * 16) % 58), 45, 2, 2, "#8f9a78");
    for (const x of [28, 50, 72]) R(x, 48, 2, 12, "#2f5450");
    // the reader
    R(44, 16, 16, 14, TEAL);
    R(44, 16, 16, 1, MINT);
    R(50, 30, 4, 3, "#d4c89c");
    g.fillStyle = "rgba(143,209,176,.22)";
    g.beginPath();
    g.moveTo(50, 33);
    g.lineTo(54, 33);
    g.lineTo(60, 44);
    g.lineTo(44, 44);
    g.fill();
    const bins = [[88, "#8a2f27"], [102, "#a9782c"], [116, "#1f6a52"]];
    const card = (x, y, k) => {
      R(x, y, 10, 10, PAPER);
      if (k === 0) heart(x + 2.5, y + 2.5);
      else if (k === 1) for (let i = 0; i < 3; i++) R(x + 2, y + 2 + i * 2.6, i === 2 ? 4 : 6, 1, "#3a3222");
      else {
        R(x + 1, y + 1, 8, 8, "#7fb7a4");
        R(x + 1, y + 6, 8, 3, "#1f6a52");
        R(x + 6, y + 2, 2, 2, CREAM);
      }
    };
    for (let i = 0; i < 5; i++) {
      const k = (t * 0.32 + i / 5) % 1;
      const kind = Math.floor(t * 0.32 + i / 5 + i * 1.7) % 3;
      if (k < 0.62) card(mix(18, 74, k / 0.62), 34, kind);
      else {
        const f = (k - 0.62) / 0.38;
        card(mix(74, bins[kind][0] - 4, f), mix(34, 48, f) - Math.sin(f * Math.PI) * 18, kind);
      }
    }
    for (const [x, c] of bins) {
      R(x - 6, 52, 13, 14, c);
      R(x - 7, 51, 15, 2, "rgba(255,246,220,.55)");
    }
    heart(86, 57, "#ffb587");
    for (let i = 0; i < 3; i++) R(99, 56 + i * 3, 7, 1, "#fff6dc");
    R(113, 56, 7, 6, "#8fd1b0");
    R(0, 66, W, 6, DEEP);
    guy(36, 68, "#9b6036", 0, { hat: true, beard: true });
  },
  // Letters with nothing in common, until you put them side by side.
  bertopic(g, t) {
    const { R, guy, frame } = tools(g);
    R(0, 0, W, H, "#11323a");
    for (let i = 0; i < 40; i++) R(rnd(i) * W, rnd(i + 50) * 60, 1, 1, "#1f5a60");
    const k = t % 8.4;
    const f = k < 1.6 ? 0 : k < 3.8 ? soft((k - 1.6) / 2.2) : k < 7.4 ? 1 : 1 - soft((k - 7.4) / 1);
    const spots = [[24, 18, "#ee7a50"], [64, 27, "#8fd1b0"], [104, 17, YELLOW], [96, 48, "#8dbcc2"]];
    if (f > 0.96)
      spots.forEach(([x, y, c], i) => {
        const r = [17, 15, 16, 13][i];
        for (let a = 0; a < 40; a++) if ((a + Math.floor(t * 8)) % 4 < 2) R(x + Math.cos(a / 6.4) * r, y + Math.sin(a / 6.4) * r * 0.72, 1, 1, c);
        R(x - 8, y + r * 0.72 + 3, 16, 2, c);
      });
    for (let i = 0; i < 46; i++) {
      const [cx, cy, col] = spots[i % 4];
      const a = rnd(i + 7) * 6.28;
      const d = Math.sqrt(rnd(i + 90)) * [12, 10, 11, 9][i % 4];
      const wx = 6 + rnd(i * 3) * 112 + Math.sin(t * 0.9 + i) * 4;
      const wy = 5 + rnd(i * 3 + 1) * 48 + Math.cos(t * 0.8 + i * 2) * 3;
      const x = mix(wx, cx + Math.cos(a) * d, f);
      const y = mix(wy, cy + Math.sin(a) * d * 0.62, f);
      R(x - 2, y - 1, 5, 4, f > 0.55 ? col : "#b6c2a2");
      R(x - 1, y, 1, 1, "rgba(10,29,37,.6)");
      R(x, y + 1, 1, 1, "rgba(10,29,37,.6)");
      R(x + 1, y, 1, 1, "rgba(10,29,37,.6)");
    }
    R(0, 63, W, 9, DEEP);
    guy(44, 67, "#9b6036", 0, { hat: true, beard: true });
    frame(0, 0, W, H, DEEP);
  },
  // Yesterday's curve teaches tomorrow's.
  electricity(g, t) {
    const { R, guy } = tools(g);
    const demand = (x) => 17 + Math.sin(x / 9) * 6 + Math.sin(x / 4.1 + 1) * 2.5 + Math.sin(x / 27) * 4;
    R(0, 0, W, H, "#0b222b");
    for (let i = 1; i < 5; i++) R(0, i * 8, W, 1, "#12323b");
    const now = 74;
    const s = t * 7;
    for (let x = 0; x < now; x++) {
      const y = 38 - demand(x + s);
      R(x, y, 1, 38 - y, "rgba(143,209,176,.12)");
      R(x, y, 1, 2, MINT);
    }
    for (let x = now + 2; x < W; x += 3) R(x, 38 - demand(x + s), 2, 2, YELLOW);
    R(now, 3, 1, 37, "#e6dfba");
    R(now - 2, 38 - demand(now + s) - 1, 5, 4, "#fff6dc");
    // the town lights up with the demand
    const level = (demand(now + s) - 6) / 24;
    for (let i = 0; i < 9; i++) {
      const bx = 20 + i * 10;
      const bh = 12 + Math.floor(rnd(i + 3) * 13);
      R(bx, 64 - bh, 9, bh, i % 2 ? "#16424a" : "#1c4f55");
      for (let y = 64 - bh + 2; y < 61; y += 4) for (let x = bx + 1; x < bx + 8; x += 3) R(x, y, 2, 2, rnd(x * 7 + y) < level ? CREAM : "#0e2c34");
    }
    const pylon = (x) => {
      for (let i = 0; i < 22; i++) {
        R(x - i * 0.22, 42 + i, 1, 1, "#8f9a78");
        R(x + 1 + i * 0.22, 42 + i, 1, 1, "#8f9a78");
      }
      R(x - 5, 45, 12, 1, "#8f9a78");
      R(x - 3, 50, 8, 1, "#8f9a78");
    };
    pylon(9);
    pylon(118);
    for (let i = 0; i < 100; i += 1) if (i % 2 === 0) R(12 + i, 46 + Math.sin((i / 100) * Math.PI) * 5, 1, 1, "#4f7569");
    for (let i = 0; i < 5; i++) {
      const p = (t * 0.35 + i / 5) % 1;
      R(12 + p * 100, 45 + Math.sin(p * Math.PI) * 5, 3, 2, YELLOW);
    }
    R(0, 64, W, 8, DEEP);
    guy(64, 70, "#9b6036", 0, { hat: true, beard: true });
  },
};
