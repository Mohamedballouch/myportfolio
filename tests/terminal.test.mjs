import test from "node:test";
import assert from "node:assert/strict";
import { projects } from "../content.js";
import { copy } from "../translations.js";
import { desktopCopy } from "../computer-copy.js";
import { terminalCopy } from "../terminal-copy.js";
import { createSession, run, complete } from "../terminal.js";

const text = (result) => result.lines.map((line) => line.text).join("\n");
const fresh = () => createSession();

test("help documents every command, and every documented command exists", () => {
  for (const language of ["en", "fr"]) {
    const help = run(fresh(), "help", language);
    const names = help.lines
      .filter((line) => line.note)
      .map((line) => line.text.split(" ")[0]);
    assert.deepEqual(names, [
      "ask",
      "ls",
      "cd",
      "cat",
      "open",
      "train",
      "lang",
      "theme",
      "history",
      "clear",
      "reboot",
      "exit",
    ]);
    for (const name of names) {
      const result = run(fresh(), name, language);
      assert.doesNotMatch(
        text(result),
        /Command not found|Commande introuvable/,
        `${name} is documented but unknown`,
      );
    }
  }
});

test("ls lists a folder and every entry can be clicked to go further", () => {
  const root = run(fresh(), "ls");
  assert.deepEqual(
    root.lines.map((line) => [line.text, line.command]),
    [
      ["work/", "ls /work"],
      ["experience/", "ls /experience"],
      ["research/", "ls /research"],
      ["lab/", "ls /lab"],
      ["about.txt", "cat /about.txt"],
      ["contact.txt", "cat /contact.txt"],
      ["skills.txt", "cat /skills.txt"],
      ["education.txt", "cat /education.txt"],
      ["certifications.txt", "cat /certifications.txt"],
    ],
  );
  const work = run(fresh(), "ls work");
  assert.deepEqual(
    work.lines.map((line) => line.text),
    projects.map((project) => `${project.id}.app`),
  );
  assert.match(text(run(fresh(), "ls nowhere")), /No such folder: nowhere/);
});

test("cd moves between folders and refuses anything that is not one", () => {
  const session = fresh();
  assert.equal(session.cwd, "/");
  run(session, "cd work");
  assert.equal(session.cwd, "/work");
  assert.deepEqual(
    run(session, "ls").lines.map((line) => line.text),
    projects.map((project) => `${project.id}.app`),
  );
  run(session, "cd ..");
  assert.equal(session.cwd, "/");
  run(session, "cd /research/");
  assert.equal(session.cwd, "/research");
  assert.match(text(run(session, "cd nowhere")), /No such folder/);
  assert.match(text(run(session, "cd /about.txt")), /is a file/);
  assert.equal(session.cwd, "/research");
  run(session, "cd");
  assert.equal(session.cwd, "/");
  assert.equal(text(run(session, "pwd")), "/");
  // A folder can be named from anywhere, as files can.
  run(session, "cd research");
  run(session, "cd lab");
  assert.equal(session.cwd, "/lab");
  assert.deepEqual(
    run(session, "ls work").lines.map((line) => line.text),
    projects.map((project) => `${project.id}.app`),
  );
});

test("cat prints a file, finds it by a short name, and links what can be opened", () => {
  const about = run(fresh(), "cat about.txt");
  assert.ok(text(about).includes(copy.en.profile));
  const french = run(fresh(), "cat about.txt", "fr");
  assert.ok(text(french).includes(copy.fr.profile));
  const session = fresh();
  run(session, "cd experience");
  assert.ok(text(run(session, "cat dxc")).includes("DXC Technology"));
  assert.ok(
    text(run(session, "cat /work/agents.app")).includes(projects[0].summary.en),
  );
  const byName = run(fresh(), "cat agents");
  assert.ok(text(byName).includes(projects[0].summary.en));
  assert.ok(byName.lines.some((line) => line.command === "open agents"));
  const paper = run(fresh(), "cat /research/paper-2025.txt");
  assert.ok(
    paper.lines.some(
      (line) => line.href === "https://doi.org/10.1016/j.ifacol.2025.09.231",
    ),
  );
  const contact = run(fresh(), "cat contact");
  assert.ok(
    contact.lines.some((line) => line.href === "mailto:ballouch.mo@gmail.com"),
  );
  assert.match(
    text(run(fresh(), "cat missing.txt")),
    /No such file: missing.txt/,
  );
  assert.match(text(run(fresh(), "cat work")), /is a folder/);
  assert.match(text(run(fresh(), "cat")), /Usage: cat <file>/);
});

test("open asks the desktop for the right window and never invents one", () => {
  const view = (input) => run(fresh(), input).effects;
  assert.deepEqual(view("open agents"), [{ type: "open", view: "agents" }]);
  assert.deepEqual(view("open /work/chart.app"), [
    { type: "open", view: "chart" },
  ]);
  assert.deepEqual(view("open work"), [{ type: "open", view: "work" }]);
  assert.deepEqual(view("open contact"), [{ type: "open", view: "contact" }]);
  assert.deepEqual(view("open desktop"), [{ type: "open", view: "home" }]);
  assert.deepEqual(view("open lab"), [{ type: "open", view: "lab" }]);
  assert.deepEqual(view("open about.txt"), [{ type: "open", view: "about" }]);
  assert.deepEqual(view("train"), [{ type: "train" }]);
  const textFile = run(fresh(), "open skills.txt");
  assert.deepEqual(textFile.effects, []);
  assert.ok(textFile.lines.some((line) => line.command === "cat /skills.txt"));
  assert.deepEqual(view("open nothing"), []);
  assert.deepEqual(view("open terminal"), []);
});

test("preferences are changed only for values the site supports", () => {
  assert.deepEqual(run(fresh(), "lang fr").effects, [
    { type: "language", value: "fr" },
  ]);
  assert.match(text(run(fresh(), "lang fr")), /français/);
  assert.deepEqual(run(fresh(), "lang en", "fr").effects, [
    { type: "language", value: "en" },
  ]);
  assert.deepEqual(run(fresh(), "lang de").effects, []);
  assert.match(text(run(fresh(), "lang de")), /Usage: lang en\|fr/);
  assert.deepEqual(run(fresh(), "theme dark").effects, [
    { type: "theme", value: "dark" },
  ]);
  assert.deepEqual(run(fresh(), "theme neon").effects, []);
});

test("ask quotes its sources and each source can be opened with one click", () => {
  const answer = run(fresh(), "ask what did you do at DXC?");
  const source = answer.lines.find(
    (line) => line.command === "cat /experience/dxc-technology.txt",
  );
  assert.ok(source, text(answer));
  assert.ok(
    answer.lines.some(
      (line) =>
        line.tone === "quote" &&
        line.text ===
          "Designed enterprise LLM and generative AI pipelines for insurance on AWS and Amazon Bedrock.",
    ),
  );
  assert.match(text(answer), /No language model wrote this/);
  assert.match(text(run(fresh(), "ask")), /Usage: ask <question>/);
});

test("ask admits when there is no evidence and points to the real person", () => {
  const answer = run(fresh(), "ask do you like pizza?");
  assert.match(text(answer), /No evidence/);
  assert.ok(
    answer.lines.some((line) => line.href === "mailto:ballouch.mo@gmail.com"),
  );
  assert.ok(!answer.lines.some((line) => line.tone === "quote"));
});

test("a question typed without a command is answered; a typo gets a suggestion", () => {
  const typed = run(fresh(), "do you know Kubernetes?");
  assert.ok(typed.lines.some((line) => line.command === "cat /skills.txt"));
  const french = run(fresh(), "tu connais Kubernetes ?", "fr");
  assert.ok(french.lines.some((line) => line.command === "cat /skills.txt"));
  const typo = run(fresh(), "hlep");
  assert.match(text(typo), /Command not found: hlep/);
  assert.ok(typo.lines.some((line) => line.command === "help"));
  const unknown = run(fresh(), "xyzzy");
  assert.match(text(unknown), /Command not found: xyzzy/);
  assert.ok(!unknown.lines.some((line) => line.command));
  const question = run(fresh(), "what is your favourite football team?");
  assert.match(text(question), /No evidence/);
});

test("history remembers what was typed, in order, and clear asks for a clean screen", () => {
  const session = fresh();
  run(session, "ls");
  run(session, "   ");
  run(session, "cat about.txt");
  assert.deepEqual(
    run(session, "history").lines.map((line) => line.text),
    ["1  ls", "2  cat about.txt", "3  history"],
  );
  assert.deepEqual(run(session, "clear"), {
    lines: [],
    effects: [{ type: "clear" }],
  });
  assert.deepEqual(run(session, "").lines, []);
});

test("the disk is read-only and guests have no extra powers", () => {
  for (const input of ["sudo rm -rf /", "rm -rf work", "mv about.txt x"]) {
    const result = run(fresh(), input);
    assert.deepEqual(result.effects, [], input);
    assert.equal(result.lines.length, 1, input);
    assert.equal(result.lines[0].tone, "error", input);
  }
  assert.deepEqual(run(fresh(), "reboot").effects, [{ type: "reboot" }]);
  assert.deepEqual(run(fresh(), "exit").effects, [{ type: "exit" }]);
});

test("tab completes commands, folders, files and preference values", () => {
  const session = fresh();
  const cases = [
    ["he", "help "],
    ["cd w", "cd work/"],
    ["cat /work/ag", "cat /work/agents.app "],
    ["cat ab", "cat about.txt "],
    ["open ins", "open insurance-rag "],
    ["lang f", "lang fr "],
    ["theme d", "theme dark "],
    ["ask wh", "ask wh"],
    ["", ""],
  ];
  for (const [typed, completed] of cases)
    assert.equal(complete(session, typed).value, completed, typed);
  assert.deepEqual(complete(session, "c"), {
    value: "c",
    options: ["cat", "cd", "clear"],
  });
  assert.deepEqual(complete(session, "cat /work/c"), {
    value: "cat /work/ch",
    options: ["chart.app", "churn.app"],
  });
  run(session, "cd work");
  assert.equal(complete(session, "cat bert").value, "cat bertopic.app ");
});

function shape(value) {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, shape(value[key])]),
    );
  return typeof value;
}

test("terminal and desktop copy have the same structure in both languages", () => {
  assert.deepEqual(shape(terminalCopy.fr), shape(terminalCopy.en));
  assert.deepEqual(shape(desktopCopy.fr), shape(desktopCopy.en));
});

test("French sessions answer in French", () => {
  assert.match(
    text(run(fresh(), "xyzzy", "fr")),
    /Commande introuvable : xyzzy/,
  );
  assert.match(
    text(run(fresh(), "ask aimez-vous la pizza ?", "fr")),
    /Aucun élément/,
  );
  assert.match(text(run(fresh(), "cat", "fr")), /Usage : cat <fichier>/);
});
