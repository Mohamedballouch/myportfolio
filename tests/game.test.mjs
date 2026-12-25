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

test("every project has one problem, one picture and one shadow play", async () => {
  const { PICTURES, picture } = await import("../game/pictures.js");
  const { SHADOWS } = await import("../game/office-shadows.js");
  for (const lang of languages)
    assert.deepEqual(words[lang].problems.map(([id]) => id).sort(), [...ids].sort());
  assert.deepEqual(words.en.problems.map(([id]) => id), words.fr.problems.map(([id]) => id));
  assert.deepEqual(PICTURES.map((p) => p.id).sort(), [...ids].sort());
  assert.deepEqual(Object.keys(SHADOWS).sort(), [...ids].sort());
  for (const id of ids)
    for (const lang of languages) assert.ok(!/undefined|NaN/.test(picture(id, lang) + SHADOWS[id]));
});

test("numbers in the answers match content.js", async () => {
  const { certifications } = await import("../content.js");
  assert.equal(certifications.length, 9);
  assert.match(words.en.whoAnswer, /nine certificates/);
  assert.match(words.fr.whoAnswer, /neuf certificats/);
  const churn = projects.find((p) => p.id === "churn");
  assert.match(churn.details[0].en, /7,000/);
  assert.match(words.en.problems.find(([id]) => id === "churn")[2], /7,000/);
});

test("the office leaves its words to the visitor's language", async () => {
  const { officeSVG } = await import("../game/office-art.js");
  assert.ok(officeSVG.includes('class="plate"'));
  assert.ok(!officeSVG.includes("AI engineer"));
});
