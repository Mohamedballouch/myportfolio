// The eight-point star of Moroccan tilework: two squares, one turned. One piece for each case.
// The same eight pieces are used on the screen, on the compass and over the city gate.
export const TILES = ["#2f6fb5", "#e8a52c", "#23895d", "#cf4630", "#2f6fb5", "#e8a52c", "#23895d", "#cf4630"];
const NOTCH = Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8);
const at = (r, a) => [r * Math.sin(a), -r * Math.cos(a)]; // first point at the top, then clockwise, y down
const EIGHTH = Math.PI / 4;

export const outline = (R = 1) => Array.from({ length: 16 }, (_, k) => at(k % 2 ? R * NOTCH : R, (k * EIGHTH) / 2));
// a kite with its point outwards; gap is the line of plaster between the pieces
export const piece = (i, R = 1, gap = 0.05) => {
  const a = i * EIGHTH;
  const k = R * gap;
  const pts = [at(R * 0.36, a - EIGHTH / 2), at(R * NOTCH, a - EIGHTH / 2), at(R, a), at(R * NOTCH, a + EIGHTH / 2), at(R * 0.36, a + EIGHTH / 2)];
  const mid = at(R * 0.68, a);
  return pts.map(([x, y]) => {
    const d = Math.sqrt((x - mid[0]) ** 2 + (y - mid[1]) ** 2);
    return [x - ((x - mid[0]) / d) * k, y - ((y - mid[1]) / d) * k];
  });
};
export const heart = (R = 1) => Array.from({ length: 16 }, (_, k) => at(k % 2 ? R * 0.3 * NOTCH : R * 0.3, (k * EIGHTH) / 2));

const path = (pts) => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
// done: which of the eight are laid, next: the one being looked for
export const starSVG = (done, next = -1) =>
  `<svg class="star" viewBox="-50 -50 100 100" aria-hidden="true"><path class="bed" d="${path(outline(50))}"/>${TILES.map((c, i) => `<path class="bit${done[i] ? " laid" : ""}${i === next ? " next" : ""}" style="--c:${c}" d="${path(piece(i, 46))}"/>`).join("")}<path class="heart" d="${path(heart(46))}"/></svg>`;
export const OUTLINE = outline(50).map(([x, y]) => `${(x + 50).toFixed(2)}% ${(y + 50).toFixed(2)}%`).join(",");
