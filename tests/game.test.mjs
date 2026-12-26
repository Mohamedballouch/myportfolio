import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { projects } from "../content.js";
import { escapeHTML, localized } from "../views.js";
import { words } from "../game/copy.js";
import { caseHTML, contactHTML, jobHTML, projectTitle } from "../game/cards.js";
import { experience } from "../content.js";

const ids = projects.map((p) => p.id);
const languages = ["en", "fr"];

// The shape of a copy object: same keys, same nesting, same list lengths, same functions.
const shape = (value) => {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object")
    return Object.fromEntries(Object.keys(value).sort().map((k) => [k, shape(value[k])]));
  return typeof value;
};

test("the game says everything in both languages", () => {
  assert.deepEqual(shape(words.en), shape(words.fr));
});

test("every case file carries the full facts from content.js in both languages", () => {
  for (const lang of languages)
    for (const p of projects) {
      const html = caseHTML(p, lang);
      assert.ok(html.includes(escapeHTML(projectTitle(p.id, lang))));
      assert.ok(html.includes(escapeHTML(localized(p.summary, lang))));
      p.details.forEach((d) => assert.ok(html.includes(escapeHTML(localized(d, lang)))));
      p.tech.forEach((tool) => assert.ok(html.includes(escapeHTML(tool))));
      assert.ok(!/undefined|\[object/.test(html));
    }
});

test("only the current engagement is shown as an open case", () => {
  const open = projects.filter((p) => caseHTML(p, "en").includes("Case open"));
  assert.deepEqual(open.map((p) => p.id), ["agents"]);
  assert.match(caseHTML(open[0], "en"), /since 2025/);
  assert.match(caseHTML(open[0], "fr"), /depuis 2025/);
});

test("jobs and contact details use the canonical records", () => {
  for (const lang of languages) {
    for (const job of experience) {
      const html = jobHTML(job.company, lang);
      job.bullets.forEach((b) => assert.ok(html.includes(escapeHTML(localized(b, lang)))));
      assert.ok(!html.includes("||"));
    }
    const contact = contactHTML(lang);
    assert.ok(contact.includes("mailto:ballouch.mo@gmail.com"));
    assert.ok(contact.includes("https://linkedin.com/in/mohamed-ballouch"));
    assert.ok(contact.includes("https://github.com/Mohamedballouch"));
  }
});

test("game files keep clear of leftovers from the mock-ups", () => {
  const folder = new URL("../game/", import.meta.url);
  for (const file of readdirSync(folder)) {
    if (!/\.(js|css)$/.test(file)) continue;
    const source = readFileSync(new URL(file, folder), "utf8");
    assert.ok(!/window\.mock|TODO|FIXME|cdn\.jsdelivr/.test(source), file);
  }
});

test("the room holds one object per project, inside every layout", async () => {
  const { THINGS, ROOMS } = await import("../game/room-art.js");
  assert.deepEqual(THINGS.map((t) => t.id).sort(), [...ids].sort());
  for (const [name, room] of Object.entries(ROOMS))
    for (const t of THINGS) {
      const [x, y, scale] = t[name];
      assert.ok(x >= 0 && x + t.w * scale <= room.w, `${t.id} fits across the ${name} room`);
      assert.ok(y >= room.top && y + t.h * scale <= room.h, `${t.id} fits down the ${name} room`);
      for (const lang of languages) assert.ok(!t.art(lang).includes("undefined"));
    }
});

test("the counter counts", () => {
  assert.equal(words.en.found(1), "1 of 8 found");
  assert.equal(words.fr.found(1), "1 sur 8 trouvé");
  assert.equal(words.fr.found(2), "2 sur 8 trouvés");
  assert.equal(words.en.found(8), "All eight found");
});

test("every object throws a shadow, and the paw prints stay in the room", async () => {
  const { DEPTH, ROOMS, paws } = await import("../game/room-art.js");
  for (const id of [...ids, "cat"]) assert.ok(DEPTH[id] > 0 && DEPTH[id] < 1, id);
  for (const [name, room] of Object.entries(ROOMS)) {
    const spots = [...paws(name).matchAll(/translate\((\S+) (\S+)\)/g)].map((m) => [Number(m[1]), Number(m[2])]);
    assert.ok(spots.length > 2, name);
    for (const [x, y] of spots) assert.ok(x > 0 && x < room.w && y > room.dado && y < room.h, `${name} ${x} ${y}`);
  }
});

test("both lamps are explained in both languages", () => {
  for (const lang of languages) {
    assert.ok(words[lang].uv && words[lang].uvIntro);
    assert.equal(words[lang].uvIntro.split(/(?<=\.) /).length, 2); // small screens drop the first sentence
  }
});
