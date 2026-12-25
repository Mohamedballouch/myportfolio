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

test("a problem in the visitor's own words finds the right case, in both languages", async () => {
  const { listen } = await import("../game/listen.js");
  const said = {
    "insurance-rag": ["We can't find anything in our contracts", "Nos documents sont introuvables", "our insurance claims are a mess"],
    agents: ["I want a chatbot for my employees", "Je voudrais automatiser des tâches", "people keep asking HR the same thing"],
    churn: ["my customers are leaving", "Nos abonnés résilient", "les clients partent"],
    archive: ["hours of video recordings", "nos archives vidéo", "déployer un modèle en production"],
    chart: ["nobody reads our graphs", "Je ne comprends pas ces graphiques"],
    bertopic: ["thousands of customer reviews", "analyser les avis clients"],
    electricity: ["forecast energy demand", "prévoir la consommation"],
    "social-data": ["scrape a website", "récupérer des données des réseaux sociaux"],
    take: ["are you available?", "Quel est votre tarif ?"],
    who: ["who are you?", "Qui êtes-vous ?"],
    none: ["my cat is sick", "mon vélo est cassé", "hello"],
  };
  for (const [id, lines] of Object.entries(said)) for (const line of lines) assert.equal(listen(line).id, id, line);
  assert.equal(listen("  ?! "), null);
  assert.deepEqual(listen("our contracts").heard, ["contracts"]);
  // a tool named in one project leads there; any other skill is only confirmed
  assert.deepEqual(listen("Docker"), { id: "chart", heard: ["Docker"], tool: true });
  assert.equal(listen("do you know Kubernetes").skill, "Kubernetes");
});

test("every tool and skill in content.js is understood by name", async () => {
  const { listen } = await import("../game/listen.js");
  const { skills } = await import("../content.js");
  for (const name of [...projects.flatMap((p) => p.tech), ...skills.flatMap((s) => s.items)]) assert.notEqual(listen(name).id, "none", name);
});

test("what the visitor typed only goes into the draft of their own email", () => {
  assert.ok(contactHTML("en", "M", "a & b \"c\" <d>").includes("mailto:ballouch.mo@gmail.com?body=a%20%26%20b%20%22c%22%20%3Cd%3E"));
  assert.ok(!contactHTML("en").includes("body="));
  const source = readFileSync(new URL("../game/listen.js", import.meta.url), "utf8") + readFileSync(new URL("../game/the-client.js", import.meta.url), "utf8");
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|localStorage/.test(source));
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
