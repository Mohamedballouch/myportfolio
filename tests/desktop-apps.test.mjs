import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { projects, publications } from "../content.js";
import { desktopCopy } from "../computer-copy.js";
import { terminalCopy } from "../terminal-copy.js";
import { desktopWindow } from "../computer-views.js";
import { createDesktopState, navigateDesktop } from "../computer-state.js";
import {
  LAB_FRAMES,
  createLabSession,
  stepLab,
  finishLab,
  labSnapshot,
} from "../lab-state.js";

const ids = projects.map((project) => project.id);
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const windowFor = (view, language = "en") => {
  const state = createDesktopState();
  assert.equal(navigateDesktop(state, view, ids), true, view);
  return desktopWindow(state, language);
};
const near = (actual, expected, message) =>
  assert.ok(Math.abs(actual - expected) < 1e-6, `${message}: ${actual}`);

test("the terminal and the lab are desktop apps with their own windows", () => {
  assert.equal(windowFor("terminal").title, "terminal");
  assert.equal(windowFor("lab").title, "microgrid.lab");
  assert.match(html, /data-open="terminal"/);
  assert.match(html, /data-os-disk="game"/);
});

test("the terminal window offers each suggestion as a button that runs it", () => {
  for (const language of ["en", "fr"]) {
    const screen = windowFor("terminal", language).html;
    for (const suggestion of terminalCopy[language].suggestions)
      assert.ok(
        screen.includes(`data-term-run="${suggestion}"`),
        `${language}: ${suggestion}`,
      );
    assert.ok(
      screen.includes(`aria-label="${terminalCopy[language].inputLabel}"`),
    );
  }
});

test("the lab window draws every hour of the day in every row", () => {
  for (const language of ["en", "fr"]) {
    const screen = windowFor("lab", language).html;
    for (const row of ["sun", "machine", "battery", "bill"]) {
      const cells = screen.match(new RegExp(`data-cell="${row}"`, "g")) ?? [];
      assert.equal(cells.length, 24, `${language} ${row}`);
      assert.ok(screen.includes(desktopCopy[language].lab.rows[row]));
    }
    assert.ok(!screen.includes("undefined"));
  }
});

test("the lab links exactly the papers it illustrates", () => {
  const screen = windowFor("lab").html;
  const linked = publications.filter((paper) => screen.includes(paper.url));
  assert.deepEqual(
    linked.map((paper) => paper.year),
    [2025, 2023],
  );
  assert.ok(screen.includes(desktopCopy.en.lab.note));
});

test("the research window invites visitors into the lab", () => {
  for (const language of ["en", "fr"]) {
    const screen = windowFor("research", language).html;
    assert.ok(screen.includes('data-open="lab"'));
    assert.ok(screen.includes(desktopCopy[language].watchLearn));
  }
});

test("a training run starts slowly, speeds up, and ends exactly on the last day", () => {
  const session = createLabSession({ seed: 3 });
  assert.equal(session.phase, "idle");
  const days = [];
  while (stepLab(session)) {
    assert.equal(session.phase, "running");
    days.push(session.learner.day);
  }
  days.push(session.learner.day);
  assert.equal(session.phase, "done");
  assert.equal(days.length, LAB_FRAMES);
  assert.equal(days.at(-1), 36500);
  assert.ok(days.every((day, index) => index === 0 || day > days[index - 1]));
  assert.ok(days[0] <= 10, `first step should be a few days, got ${days[0]}`);
  assert.ok(days.at(-1) - days.at(-2) > 300, "last step should cover months");
  assert.equal(stepLab(session), false);
  assert.equal(session.learner.day, 36500);
});

test("the session keeps the bill after every step, starting from the untrained day", () => {
  const session = createLabSession({ seed: 3 });
  near(session.curve[0].bill, 178, "first point");
  assert.equal(session.curve[0].day, 0);
  stepLab(session);
  stepLab(session);
  assert.equal(session.curve.length, 3);
  assert.equal(session.curve[2].day, session.learner.day);
  near(session.curve[2].bill, labSnapshot(session).bill, "latest point");
});

test("finishing at once teaches the same lesson as watching every step", () => {
  const watched = createLabSession({ seed: 11 });
  while (stepLab(watched));
  const skipped = createLabSession({ seed: 11 });
  finishLab(skipped);
  assert.equal(skipped.phase, "done");
  assert.deepEqual(labSnapshot(skipped).hours, labSnapshot(watched).hours);
  assert.equal(skipped.curve.length, 2);
});

test("the snapshot compares the learner with honest references", () => {
  const snapshot = labSnapshot(createLabSession({ seed: 1 }));
  near(snapshot.bill, 178, "untrained bill");
  near(snapshot.office, 44, "9-to-5 without battery");
  assert.ok(snapshot.best > 28 && snapshot.best < 29, `best ${snapshot.best}`);
  assert.equal(snapshot.day, 0);
  assert.equal(snapshot.days, 36500);
  assert.equal(snapshot.hours.length, 24);
});

test("the facts behind the captions are read off the schedule itself", () => {
  const session = createLabSession({ seed: 1 });
  assert.deepEqual(labSnapshot(session).facts, {
    sunnyRuns: 0,
    peakRuns: 5,
    dayCharges: 0,
    peakDischarges: 0,
  });
  finishLab(session);
  const { facts } = labSnapshot(session);
  assert.ok(facts.sunnyRuns >= 6, `sunny runs ${facts.sunnyRuns}`);
  assert.equal(facts.peakRuns, 0);
  assert.ok(facts.dayCharges >= 2, `day charges ${facts.dayCharges}`);
  assert.ok(
    facts.peakDischarges >= 2,
    `peak discharges ${facts.peakDischarges}`,
  );
});
