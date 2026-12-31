// The machine view: a box and a name on everything in sight, the way a vision system would report it.
// Nothing is being recognised here. The city already knows what it is made of; this only draws it.
import * as THREE from "three";

export const KINDS = ["person", "cat", "car", "taxi", "tram", "moped", "palm", "lamp", "cart", "fountain", "stall", "tea", "gate", "globe", "clock", "pigeon", "flag", "case"];
const COLOUR = { globe: "#7fd4e8", clock: "#7fd4e8", pigeon: "#b7f28a", person: "#ff9a76", cat: "#b7f28a", car: "#ffd257", taxi: "#ffd257", tram: "#ffd257", moped: "#ffd257", palm: "#6fe0a8", lamp: "#7fd4e8", cart: "#7fd4e8", fountain: "#7fd4e8", stall: "#7fd4e8", tea: "#7fd4e8", gate: "#7fd4e8", flag: "#ff9a76", case: "#fff2cf" };
const v = new THREE.Vector3();

// one thing on the screen: its box in pixels, or null when it is out of sight
export function frameOf(thing, cam, W, H) {
  const [x, y, z] = thing.at;
  const [w, h, d] = thing.size;
  let x0 = 1e9;
  let y0 = 1e9;
  let x1 = -1e9;
  let y1 = -1e9;
  for (let i = 0; i < 8; i++) {
    v.set(x + (i & 1 ? w : -w) / 2, y + (i & 2 ? h : 0), z + (i & 4 ? d : -d) / 2).applyMatrix4(cam.matrixWorldInverse);
    if (v.z > -0.3) return null;
    v.applyMatrix4(cam.projectionMatrix);
    x0 = Math.min(x0, v.x);
    x1 = Math.max(x1, v.x);
    y0 = Math.min(y0, v.y);
    y1 = Math.max(y1, v.y);
  }
  if (x1 < -1 || x0 > 1 || y1 < -1 || y0 > 1) return null;
  return [((x0 + 1) / 2) * W, ((1 - y1) / 2) * H, ((x1 - x0) / 2) * W, ((y1 - y0) / 2) * H];
}

// things: { kind, at: [x, y, z] of the foot, size: [w, h, d], name? }. reach: how far the scan has got, in metres
export function drawSight(g, things, { cam, from, reach, W, H, ratio, names, max = 14, keep = [] }) {
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  g.clearRect(0, 0, W, H);
  const seen = [];
  for (const t of things) {
    const far = Math.hypot(t.at[0] - from.x, t.at[2] - from.z);
    if (far > 48 || far > reach) continue;
    const box = frameOf(t, cam, W, H);
    if (box && box[2] > 9 && box[3] > 13 && box[2] < W * 0.72 && box[3] < H * 0.95) seen.push({ t, far, box });
  }
  // cases first, then whatever is nearest
  seen.sort((a, b) => (b.t.kind === "case") - (a.t.kind === "case") || a.far - b.far);
  g.font = "600 14px Archivo, system-ui, sans-serif";
  g.textBaseline = "middle";
  const taken = [...keep];
  let n = 0;
  for (const { t, far, box } of seen) {
    if (n >= max) break;
    const [x, y, w, h] = box;
    const text = `${t.name ?? names[t.kind]}  ${Math.round(far)} m`;
    const tw = g.measureText(text).width + 14;
    const lx = Math.max(4, Math.min(W - tw - 4, x));
    const ly = Math.max(4, y - 24);
    if (taken.some((q) => lx < q[0] + q[2] + 4 && lx + tw + 4 > q[0] && ly < q[1] + q[3] && ly + 26 > q[1])) continue;
    taken.push([lx, ly, tw, 26]);
    n++;
    const c = COLOUR[t.kind];
    const k = Math.min(16, w * 0.28, h * 0.28);
    g.strokeStyle = c;
    g.lineWidth = 2;
    g.beginPath();
    for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
      g.moveTo(px + sx * k, py);
      g.lineTo(px, py);
      g.lineTo(px, py + sy * k);
    }
    g.stroke();
    g.fillStyle = c;
    g.fillRect(lx, ly, tw, 22);
    g.fillStyle = "#0b1513";
    g.fillText(text, lx + 7, ly + 11.5);
  }
  return n;
}
