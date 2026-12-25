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

test("every project has its place in the order and a picture", async () => {
  const { ORDER } = await import("../game/places.js");
  const { PICTURES, picture } = await import("../game/pictures.js");
  assert.deepEqual([...ORDER].sort(), [...ids].sort());
  assert.deepEqual(PICTURES.map((p) => p.id).sort(), [...ids].sort());
  for (const id of ids)
    for (const lang of languages) assert.ok(!/undefined|NaN/.test(picture(id, lang)));
});

test("the evidence board links cases only by the tools content.js gives them", async () => {
  const { boardHTML, isShared, links } = await import("../game/board.js");
  const all = links();
  assert.ok(all.length >= 5);
  for (const { tool, ids: at } of all) {
    assert.ok(at.length > 1 && isShared(tool));
    const real = projects.filter((p) => p.tech.some((t) => t.split("/").includes(tool))).map((p) => p.id);
    assert.deepEqual([...at].sort(), real.sort(), tool);
  }
  assert.ok(!isShared("BERTopic"));
  for (const lang of languages) {
    const html = boardHTML({ lang, w: words[lang], seen: new Set(["churn"]), name: (id) => projectTitle(id, lang), others: [{ id: "phone", name: "x" }] });
    for (const id of ids) assert.ok(html.includes(`data-go="${id}"`) && html.includes(escapeHTML(projectTitle(id, lang))));
    assert.equal(html.split(words[lang].seen).length, 2 + (words[lang].opened(1).includes(words[lang].seen) ? 1 : 0));
    assert.ok(!/undefined|NaN/.test(html));
  }
});

test("the stretches of the street join up and all have a name", async () => {
  const { ZONES } = await import("../game/places.js");
  for (const lang of languages) assert.equal(words[lang].zones.length, ZONES.length);
  ZONES.forEach(([from, to], i) => {
    assert.ok(from > to);
    if (i) assert.equal(from, ZONES[i - 1][1]);
  });
});

test("the building signs and doors exist in the city", () => {
  const world = readFileSync(new URL("../game/city-world.js", import.meta.url), "utf8");
  for (const job of experience) assert.ok(world.includes(`doorSpot(H, "${job.company}"`), job.company);
  for (const id of ids) assert.match(world, new RegExp(`vitrine\\(H, "${id}"|\\["?${id}"?|"${id}"`), id);
});

test("a route goes round what is in the way and ends where it should", async () => {
  const { makePaths } = await import("../game/city-paths.js");
  // a wall across the pavement, with the road free
  const { blocked, pathTo } = makePaths([[5.4, 9, -22, -20]]);
  const from = { x: 7.2, z: -10 };
  const to = { x: 7.2, z: -34 };
  const route = pathTo(from, to);
  assert.deepEqual(route.at(-1), [to.x, to.z]);
  let [x, z] = [from.x, from.z];
  for (const [a, b] of route) {
    const steps = Math.ceil(Math.hypot(a - x, b - z) / 0.1);
    for (let i = 1; i <= steps; i++)
      assert.ok(!blocked(x + ((a - x) * i) / steps, z + ((b - z) * i) / steps), "never through the wall");
    [x, z] = [a, b];
  }
});

test("three.js is the only runtime dependency, pinned", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.deepEqual(pkg.dependencies, { three: "0.170.0" });
});
