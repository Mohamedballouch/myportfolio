// Name plates: blue enamel at the street corners, carved stone over the doors.
import * as THREE from "three";
import { PLANE, paint } from "./city-kit.js";

const ARABIC = "'Reem Kufi', sans-serif";
const LATIN = "'League Gothic', Impact, sans-serif";

// one line, as large as the room allows
function line(g, text, font, size, x, y, room) {
  g.font = `${size}px ${font}`;
  const k = Math.min(1, room / g.measureText(text).width);
  g.font = `${size * k}px ${font}`;
  g.fillText(text, x, y);
}
function enamel(name, arabic) {
  return [2.25, paint(720, 320, (g, w, h) => {
    g.fillStyle = "#e9e4d2";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#123f8c";
    g.fillRect(12, 12, w - 24, h - 24);
    g.strokeStyle = "#f4f1e4";
    g.lineWidth = 6;
    g.strokeRect(26, 26, w - 52, h - 52);
    g.fillStyle = "#fbf8ec";
    g.textAlign = "center";
    g.textBaseline = "middle";
    // two lines of Latin letters when the name is long and there is no Arabic one
    const cut = name.indexOf(" ", name.length > 26 ? 12 : 1);
    const parts = arabic ? [name] : [name.slice(0, cut), name.slice(cut + 1)];
    if (arabic) line(g, arabic, ARABIC, 104, w / 2, 108, w - 110);
    parts.forEach((t, i) => line(g, t.toUpperCase(), LATIN, arabic ? 116 : 118, w / 2, arabic ? 226 : 104 + i * 116, w - 110));
    // screws, and enamel that has chipped round them
    for (const [x, y] of [[44, 44], [w - 44, 44], [44, h - 44], [w - 44, h - 44]]) {
      g.fillStyle = "#5b3a26";
      g.beginPath();
      g.ellipse(x + 3, y + 3, 13, 10, x + y, 0, 7);
      g.fill();
      g.fillStyle = "#b9b6a8";
      g.beginPath();
      g.arc(x, y, 7, 0, 7);
      g.fill();
    }
  }, { repeat: false })];
}
function stone(name) {
  return [8, paint(1024, 128, (g, w, h) => {
    g.fillStyle = "#cfc3a6";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#8d8068";
    g.lineWidth = 5;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.letterSpacing = "10px";
    for (const [c, d] of [["#f3ead2", 3], ["#4a3f30", 0]]) {
      g.fillStyle = c;
      line(g, name, LATIN, 96, w / 2 + d, h / 2 + 5 + d, w - 70);
    }
  }, { repeat: false })];
}

const KINDS = { enamel, stone };
// m puts the middle of the plate in place, facing its own Z
export const plates = (root) => {
  const made = new Map();
  return (m, width, name, arabic, kind = "enamel") => {
    const key = kind + name;
    if (!made.has(key)) {
      const [aspect, map] = KINDS[kind](name, arabic);
      made.set(key, [aspect, new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(kind === "stone" ? 0.62 : 0.8) })]);
    }
    const [aspect, mat] = made.get(key);
    const o = new THREE.Mesh(PLANE, mat);
    o.matrixAutoUpdate = false;
    o.matrix.copy(m).scale(new THREE.Vector3(width, width / aspect, 1));
    root.add(o);
  };
};
