// The evidence board: eight cases, and the tools that link them. All of it comes from content.js.
import { projects } from "../content.js";
import { escapeHTML as esc } from "../views.js";
import { picture } from "./pictures.js";
import { ORDER } from "./places.js";

// "TensorFlow/Keras" names two tools
export const toolsOf = (id) => projects.find((p) => p.id === id).tech.flatMap((t) => t.split("/"));

// Every tool used in more than one case, and where.
export function links() {
  const at = new Map();
  for (const id of ORDER) for (const tool of toolsOf(id)) at.set(tool, [...(at.get(tool) ?? []), id]);
  return [...at].filter(([, ids]) => ids.length > 1).map(([tool, ids]) => ({ tool, ids }));
}
const LINKS = links();
export const isShared = (tool) => tool.split("/").some((t) => LINKS.some((l) => l.tool === t));

// Left to right, close to the photos they belong to, so the strings cross as little as possible.
const COLUMNS = 4;
const middle = ({ ids }) => ids.reduce((s, id) => s + (ORDER.indexOf(id) % COLUMNS), 0) / ids.length;
const LAID = [...LINKS].sort((a, b) => middle(a) - middle(b));

// s: { lang, w, seen, name(id), others: [{ id, name }] }
export function boardHTML({ lang, w, seen, name, others }) {
  const photo = (id) => `<li data-id="${esc(id)}"><button type="button" data-go="${esc(id)}"><span class="shot">${picture(id, lang)}</span><b>${esc(name(id))}</b>${seen.has(id) ? `<small class="stamp">${w.seen}</small>` : ""}</button></li>`;
  const tag = ({ tool, ids }) => `<li><button type="button" data-tool="${esc(tool)}" aria-pressed="false">${esc(tool)} <small>${w.uses(ids.length)}</small></button></li>`;
  return `<header><h2 tabindex="-1">${w.list}</h2><p class="done">${w.opened(seen.size)}</p><button type="button" data-do="list">${w.closeList}</button></header>
<p class="how" role="status">${w.how}</p>
<div class="board"><svg class="strings" aria-hidden="true"></svg><ul class="photos">${ORDER.map(photo).join("")}</ul><ul class="tags">${LAID.map(tag).join("")}</ul></div>
<h3>${w.also}</h3><ul class="also">${others.map((o) => `<li><button type="button" data-go="${esc(o.id)}">${esc(o.name)}</button></li>`).join("")}</ul>
<p class="real">${w.real}</p>`;
}

// Strings run from each tool to its cases. With no room for that, they run from case to case.
export function tie(board) {
  const photos = Object.fromEntries([...board.querySelectorAll(".photos li")].map((el) => [el.dataset.id, el]));
  const tags = [...board.querySelectorAll("[data-tool]")];
  const o = board.getBoundingClientRect();
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2 - o.x, y: r.y + r.height / 2 - o.y, top: r.y - o.y };
  };
  const mid = (el) => [box(el).x, box(el).y];
  const wide = box(tags[0]).y > box(photos[ORDER[0]]).y;
  const line = (tool, ids, [x1, y1], [x2, y2]) => {
    const sag = 5 + Math.hypot(x2 - x1, y2 - y1) * 0.07;
    return `<path data-tool="${esc(tool)}" data-ids="${esc(ids.join(" "))}" pathLength="1" d="M${x1.toFixed(1)} ${y1.toFixed(1)}Q${((x1 + x2) / 2).toFixed(1)} ${((y1 + y2) / 2 + sag).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
  };
  const paths = LAID.flatMap(({ tool, ids }) => {
    if (!wide) return ids.slice(1).map((id, i) => line(tool, [ids[i], id], mid(photos[ids[i]]), mid(photos[id])));
    const from = mid(tags.find((t) => t.dataset.tool === tool));
    from[1] -= 20; // the pin
    return ids.map((id) => {
      const b = box(photos[id]);
      return line(tool, [id], from, [b.x, b.y < from[1] ? b.y : b.top + 6]);
    });
  });
  const svg = board.querySelector(".strings");
  svg.setAttribute("viewBox", `0 0 ${board.clientWidth} ${board.clientHeight}`);
  svg.innerHTML = paths.join("");
}

// Follow one tool, or everything that leads to one case.
export function follow(board, { tool = null, id = null } = {}) {
  const ids = tool ? LINKS.find((l) => l.tool === tool).ids : id ? [id] : [];
  const mine = (el) => (tool ? el.dataset.tool === tool : el.dataset.ids.split(" ").includes(id));
  board.classList.toggle("picked", Boolean(tool));
  board.classList.toggle("near", Boolean(id));
  for (const el of board.querySelectorAll(".photos li")) el.classList.toggle("on", ids.includes(el.dataset.id));
  for (const el of board.querySelectorAll(".strings path")) el.classList.toggle("on", mine(el));
  for (const el of board.querySelectorAll("button[data-tool]")) {
    el.classList.toggle("on", tool ? el.dataset.tool === tool : Boolean(id) && LINKS.find((l) => l.tool === el.dataset.tool).ids.includes(id));
    if (!id) el.setAttribute("aria-pressed", String(el.dataset.tool === tool));
  }
  return ids;
}
