// The torch in your hand, its beam, the dust that drifts through it and the odd spark from the fuse box.
const TAU = Math.PI * 2;
const LOOK = {
  torch: { beam: "255,236,176", dust: "255,244,206", glass: "#fff6cf", body: ["#d63a26", "#ff7a5c", "#8c1f14"] },
  uv: { beam: "146,104,255", dust: "196,170,255", glass: "#d9c6ff", body: ["#4b2fb8", "#8f74ff", "#27136d"] },
};

export function makeAir(canvas) {
  const g = canvas.getContext("2d");
  let w = 1;
  let h = 1;
  let scale = 1;
  let dust = [];
  const sparks = [];
  let rest = 5;
  let hand = null;
  let side = 1;

  function size(width, height) {
    w = width;
    h = height;
    hand = null;
    scale = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const n = Math.round(Math.min(260, 70 + (w * h) / 4200));
    dust = Array.from({ length: n }, (_, i) => ({ x: Math.random() * w, y: Math.random() * h, r: 0.8 + (i % 5) * 0.4, p: Math.random() * TAU, v: 4 + Math.random() * 9 }));
  }

  // Where the hand is, and where the light leaves the torch.
  function hold(torch, R, dt, still) {
    const s = Math.max(0.34, Math.min(0.92, Math.max(0.56, w / 1400), h / 560));
    let to = w * 0.6 + (torch.x - w * 0.5) * 0.34;
    // light something low and the hand steps aside, so it never covers what it shows
    if ((to - torch.x) * side < -w * 0.04) side = -side;
    const low = Math.max(0, Math.min(1, 1.25 - (h - 150 * s - torch.y) / (R * 1.1)));
    const clear = R * 1.05 * low;
    if ((to - torch.x) * side < clear) to = torch.x + side * clear;
    hand = hand === null || still ? to : hand + (to - hand) * (1 - Math.exp(-dt * 9));
    const x = hand;
    const y = h + 26 * s;
    const a = Math.atan2(torch.x - x, y - Math.min(torch.y, y - 190 * s));
    return { x, y, a, s, lx: x + Math.sin(a) * 150 * s, ly: y - Math.cos(a) * 150 * s };
  }

  function body(at, look) {
    const [mid, light, dark] = look.body;
    g.save();
    g.translate(at.x, at.y);
    g.rotate(at.a);
    g.scale(at.s, at.s);
    const box = (x, y, bw, bh, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, bw, bh);
    };
    // glow on the glass
    const glow = g.createRadialGradient(0, -150, 2, 0, -150, 74);
    glow.addColorStop(0, `rgba(${look.beam},.75)`);
    glow.addColorStop(1, `rgba(${look.beam},0)`);
    g.fillStyle = glow;
    g.fillRect(-74, -224, 148, 148);
    // the barrel, the head and the rim
    box(-19, -92, 38, 150, mid);
    box(-19, -92, 9, 150, light);
    box(9, -92, 10, 150, dark);
    const shape = (pts, c) => {
      g.fillStyle = c;
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.fill();
    };
    shape([[-19, -90], [19, -90], [34, -128], [-34, -128]], mid);
    shape([[-19, -90], [-10, -90], [-19, -128], [-34, -128]], light);
    shape([[9, -90], [19, -90], [34, -128], [18, -128]], dark);
    box(-37, -146, 74, 19, "#2a201a");
    box(-37, -146, 18, 19, "#6d5a48");
    box(-19, -84, 38, 7, "#2a201a");
    g.fillStyle = look.glass;
    g.beginPath();
    g.ellipse(0, -147, 34, 7, 0, 0, TAU);
    g.fill();
    // the hand and the sleeve
    g.fillStyle = "#5b2b14";
    g.beginPath();
    g.moveTo(-44, 34);
    g.lineTo(46, 30);
    g.lineTo(66, 120);
    g.lineTo(-62, 120);
    g.fill();
    box(-47, 26, 95, 14, "#8a4a22");
    const finger = (x, y, fw, fh, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(x, y, fw, fh, 9);
      g.fill();
    };
    finger(-34, -36, 66, 70, "#a9643f");
    for (let i = 0; i < 4; i++) finger(-30, -42 + i * 17, 58 - (i === 3 ? 8 : 0), 19, i % 2 ? "#cf8d5a" : "#dc9b68");
    finger(-37, -58, 21, 62, "#eab07a");
    g.restore();
  }

  // t: seconds; still: draw once, nothing moves
  function draw({ torch, R, uv, t, dt, still, fuse }) {
    const look = uv ? LOOK.uv : LOOK.torch;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.clearRect(0, 0, w, h);
    const at = hold(torch, R, dt, still);
    const dx = torch.x - at.lx;
    const dy = torch.y - at.ly;
    const long = Math.hypot(dx, dy) || 1;
    const nx = -dy / long;
    const ny = dx / long;
    const far = R * 0.62;
    const near = 30 * at.s;
    // the beam, in three soft layers
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 3; i++) {
      const wide = 1 - i * 0.24;
      const beam = g.createLinearGradient(at.lx, at.ly, torch.x, torch.y);
      beam.addColorStop(0, `rgba(${look.beam},${uv ? 0.13 : 0.15})`);
      beam.addColorStop(0.7, `rgba(${look.beam},.045)`);
      beam.addColorStop(1, `rgba(${look.beam},0)`);
      g.fillStyle = beam;
      g.beginPath();
      g.moveTo(at.lx - nx * near * wide, at.ly - ny * near * wide);
      g.lineTo(torch.x - nx * far * wide, torch.y - ny * far * wide);
      g.lineTo(torch.x + nx * far * wide, torch.y + ny * far * wide);
      g.lineTo(at.lx + nx * near * wide, at.ly + ny * near * wide);
      g.fill();
    }
    // dust is only there where the light is
    for (const d of dust) {
      if (!still) {
        d.x += Math.sin(t * 0.5 + d.p) * d.v * dt;
        d.y += (Math.cos(t * 0.37 + d.p * 2) * 0.7 - 0.35) * d.v * dt;
        if (d.y < -4) d.y = h + 4;
        if (d.y > h + 4) d.y = -4;
        if (d.x < -4) d.x = w + 4;
        if (d.x > w + 4) d.x = -4;
      }
      const px = d.x - at.lx;
      const py = d.y - at.ly;
      const along = (px * dx + py * dy) / long;
      if (along < 0 || along > long + R * 0.5) continue;
      const off = Math.abs(px * nx + py * ny);
      const half = along > long ? Math.sqrt(Math.max(0, R * R * 0.4 - (along - long) ** 2)) : near + (far - near) * (along / long);
      const inside = 1 - off / Math.max(1, half);
      if (inside <= 0) continue;
      g.fillStyle = `rgba(${look.dust},${(Math.min(1, inside * 2) * (0.55 + 0.35 * Math.sin(t * 1.3 + d.p * 3))).toFixed(3)})`;
      g.beginPath();
      g.arc(d.x, d.y, d.r, 0, TAU);
      g.fill();
    }
    // something is loose in the fuse box
    if (!still) {
      rest -= dt;
      if (rest < 0) {
        rest = 7 + Math.random() * 6;
        for (let i = 0; i < 16; i++) sparks.push({ x: fuse.x, y: fuse.y, vx: (Math.random() - 0.5) * 170, vy: -40 - Math.random() * 130, life: 0.5 + Math.random() * 0.5 });
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        s.vy += 460 * dt;
        g.strokeStyle = `rgba(255,205,110,${Math.min(1, s.life * 2.4).toFixed(2)})`;
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(s.x, s.y);
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        g.lineTo(s.x + s.vx * 0.02, s.y + s.vy * 0.02);
        g.stroke();
      }
    }
    g.globalCompositeOperation = "source-over";
    body(at, look);
    return at;
  }
  return { size, draw };
}
