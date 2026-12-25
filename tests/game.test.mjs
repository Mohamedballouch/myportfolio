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

test("every project has a window and a scene, and every employer a door", async () => {
  const { STOPS } = await import("../game/places.js");
  const { SCENES } = await import("../game/scenes.js");
  const { ICONS } = await import("../game/street.js");
  const of = (kind) => STOPS.filter((s) => s.kind === kind).map((s) => s.id);
  assert.deepEqual(of("case").sort(), [...ids].sort());
  assert.deepEqual(of("job").sort(), experience.map((job) => job.company).sort());
  for (const id of ids) {
    assert.equal(typeof SCENES[id], "function", id);
    assert.ok(ICONS[id], id);
  }
});

test("captions and districts have a place each and stay on the street", async () => {
  const { STOPS, CAPTIONS, DISTRICTS } = await import("../game/places.js");
  const { WORLD } = await import("../game/street.js");
  for (const lang of languages) {
    assert.equal(words[lang].captions.length, CAPTIONS.length);
    assert.equal(words[lang].districts.length, DISTRICTS.length);
  }
  CAPTIONS.forEach((c, i) => assert.ok(c.x + c.w <= (CAPTIONS[i + 1]?.x ?? WORLD), `caption ${i} has room`));
  for (const d of DISTRICTS) assert.ok(STOPS.some((s) => s.id === d.to), d.to);
  for (const s of STOPS) assert.ok(s.x > 0 && s.x < WORLD, s.id);
});

test("school and research cards use the canonical records", async () => {
  const { schoolHTML, researchHTML } = await import("../game/cards.js");
  const { publications } = await import("../content.js");
  assert.match(researchHTML("en"), /PhD Candidate/);
  assert.match(researchHTML("fr"), /Doctorant/);
  for (const lang of languages) {
    assert.match(schoolHTML(lang), /INPT, Rabat/);
    publications.forEach((p) => assert.ok(researchHTML(lang).includes(p.url)));
  }
});

test("every tool above the street belongs to a real project and hangs where it can be reached", async () => {
  const { TOOLS, casesWith } = await import("../game/tools.js");
  const { STOPS } = await import("../game/places.js");
  const { WORLD } = await import("../game/street.js");
  assert.equal(TOOLS.length, 8);
  assert.equal(new Set(TOOLS.map((k) => k.tool)).size, 8);
  TOOLS.forEach((k, i) => {
    assert.ok(casesWith(k.tool).length > 0, `${k.tool} is not in content.js`);
    assert.ok(k.x > 40 && k.x < WORLD - 62);
    assert.ok(STOPS.every((s) => Math.abs(s.x - k.x) > 24), `${k.tool} hangs over a door`);
    if (i) assert.ok(k.x - TOOLS[i - 1].x > 60);
  });
  for (const lang of languages) {
    assert.match(words[lang].used(["A"]), /A/);
    assert.match(words[lang].used(["A", "B"]), /2/);
    assert.match(words[lang].found(1), /1/);
    assert.match(words[lang].found(8), /8/);
  }
});

test("the counter counts", () => {
  assert.equal(words.en.opened(1), "1 of 8 cases opened");
  assert.equal(words.fr.opened(1), "1 dossier ouvert sur 8");
  assert.equal(words.fr.opened(2), "2 dossiers ouverts sur 8");
  assert.equal(words.en.opened(8), "All 8 cases opened");
});
