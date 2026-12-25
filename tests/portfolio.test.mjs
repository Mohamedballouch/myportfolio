import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  projects,
  experience,
  publications,
  education,
  certifications,
} from "../content.js";
import { copy } from "../translations.js";
import { projectCard, projectDetails, escapeHTML } from "../views.js";

const ids = projects.map((p) => p.id);
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("all sourced work, employers, education, certifications and DOI links are retained", () => {
  assert.equal(projects.length, 8);
  assert.equal(new Set(ids).size, 8);
  assert.equal(projects.filter((p) => p.kind === "project").length, 5);
  assert.equal(experience.length, 4);
  assert.equal(publications.length, 3);
  assert.equal(certifications.length, 9);
  assert.match(education[0].title.en, /Candidate/);
  publications.forEach((p) => assert.equal(new URL(p.url).hostname, "doi.org"));
});

test("all static page labels exist in both languages", () => {
  assert.deepEqual(Object.keys(copy.en).sort(), Object.keys(copy.fr).sort());
  for (const [, key] of html.matchAll(/data-copy="([^"]+)"/g))
    for (const lang of ["en", "fr"]) assert.ok(copy[lang][key], key);
});

test("full case studies escape content and preserve honest project links", () => {
  for (const language of ["en", "fr"])
    for (const p of projects) {
      const card = projectCard(p, 0, language, copy[language]);
      const details = projectDetails(p, language, copy[language]);
      assert.ok(card.includes(escapeHTML(p.title[language])));
      assert.ok(!details.includes("undefined"));
    }
  const p = {
    ...projects[3],
    title: { en: '<img onerror="bad">', fr: "Test" },
    summary: { en: "A & B", fr: "Test" },
  };
  const rendered = projectCard(p, 0, "en", copy.en);
  assert.ok(!rendered.includes("<img onerror"));
  assert.ok(rendered.includes("&lt;img"));
  assert.ok(rendered.includes("A &amp; B"));
  assert.ok(
    projectDetails(p, "en", copy.en).includes(
      'https://github.com/Mohamedballouch"',
    ),
  );
  assert.ok(!projectDetails(p, "en", copy.en).includes("Live demo"));
});

test("page links point to sections that exist, and earlier openings are gone", () => {
  const documentIds = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(documentIds).size, documentIds.length);
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g))
    assert.ok(documentIds.includes(id), id);
  assert.ok(!html.includes("compact-ai-factory"));
  assert.ok(!html.includes("CV_MOHAMED_BALLOUCH.pdf"));
  assert.ok(!html.includes("data-lucide"));
  for (const file of [
    "factory.js",
    "factory.css",
    "factory-ai.js",
    "missions.js",
    "computer.js",
    "computer.css",
  ])
    assert.ok(!existsSync(new URL("../" + file, import.meta.url)));
});
