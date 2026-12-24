// The terminal's brain: it turns a typed line into lines to print and effects
// for the desktop to carry out (open a window, switch language…). Pure logic,
// so every command can be tested without a browser.
import { projects, contact } from "./content.js";
import { files, findFile, listFolder, FOLDERS } from "./files.js";
import { ask } from "./ask.js";
import { terminalCopy } from "./terminal-copy.js";

const APPS = {
  work: "work",
  about: "about",
  research: "research",
  contact: "contact",
  home: "home",
  desktop: "home",
  lab: "lab",
};
const COMMANDS = [
  "ask",
  "cat",
  "cd",
  "clear",
  "exit",
  "help",
  "history",
  "lang",
  "ls",
  "open",
  "pwd",
  "reboot",
  "theme",
  "train",
  "whoami",
];
const WRITES = ["rm", "rmdir", "mv", "cp", "touch", "mkdir", "chmod", "chown"];
const GREETINGS = ["hello", "hi", "hey", "bonjour", "salut", "salam", "hola"];
// First words that mark free text as a question even when nothing matches it.
const QUESTION =
  /^(what|who|whom|whose|where|when|why|how|which|do|does|did|is|are|was|were|can|could|have|has|tell|qui|que|quoi|quel|quelle|quels|quelles|ou|où|quand|comment|pourquoi|est-ce|as-tu|es-tu|avez-vous|etes-vous|êtes-vous|peux-tu|pouvez-vous|parles-tu|parlez-vous|connais-tu|connaissez-vous)\b/i;

export function createSession() {
  return { cwd: "/", history: [] };
}

const fill = (template, ...values) =>
  template.replace(/\{(\d)\}/g, (_, index) => values[Number(index)]);
const baseName = (path) => path.slice(path.lastIndexOf("/") + 1);
const bareName = (path) => baseName(path).replace(/\.[a-z]+$/, "");

function absolute(cwd, target) {
  const from = target.startsWith("~") ? target.slice(1) || "/" : target;
  const parts = [];
  for (const part of (from.startsWith("/") ? from : `${cwd}/${from}`).split(
    "/",
  ))
    if (part === "..") parts.pop();
    else if (part && part !== ".") parts.push(part);
  return "/" + parts.join("/");
}

// Finds what a visitor meant: an exact path, a path without its extension, or
// a name that points to exactly one file ("agents", "dxc").
function locate(session, typed) {
  const name = typed.toLowerCase();
  const path = absolute(session.cwd, name);
  if (FOLDERS.includes(path)) return { folder: path };
  const all = files("en");
  const exact =
    all.find((file) => file.path === path) ??
    all.find((file) => file.path.replace(/\.[a-z]+$/, "") === path);
  if (exact) return { file: exact.path };
  if (name.includes("/")) return null;
  const folder = FOLDERS.find((entry) => baseName(entry) === name);
  if (folder) return { folder };
  for (const matches of [
    (file) => baseName(file.path) === name || bareName(file.path) === name,
    (file) => bareName(file.path).startsWith(name),
  ]) {
    const found = all.filter(matches);
    if (found.length === 1) return { file: found[0].path };
  }
  return null;
}

function linkIn(line) {
  const url = line.match(/https?:\/\/\S+/);
  if (url) return url[0];
  const mail = line.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
  return mail ? `mailto:${mail[0]}` : undefined;
}

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(
        row[j] + 1,
        next[j - 1] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    row = next;
  }
  return row[b.length];
}

function answer(question, language, ui) {
  const { sources } = ask(question, language);
  if (!sources.length)
    return [
      { text: ui.noEvidence },
      {
        text: fill(ui.noEvidenceNext, contact.email),
        href: `mailto:${contact.email}`,
      },
    ];
  const lines = [];
  sources.forEach((source, index) => {
    lines.push({
      text: `[${index + 1}] ${source.path}`,
      tone: "source",
      command: `cat ${source.path}`,
    });
    for (const quote of source.lines)
      lines.push({ text: quote, tone: "quote" });
    if (source.more)
      lines.push({
        text: fill(
          source.more === 1 ? ui.moreLine : ui.moreLines,
          source.more,
          source.path,
        ),
        tone: "dim",
        command: `cat ${source.path}`,
      });
  });
  lines.push({
    text: fill(sources.length === 1 ? ui.quotedOne : ui.quoted, sources.length),
    tone: "dim",
  });
  return lines;
}

export function run(session, input, language = "en") {
  const lang = language === "fr" ? "fr" : "en";
  const ui = terminalCopy[lang];
  const typed = String(input ?? "").trim();
  const lines = [],
    effects = [];
  const say = (text, extra = {}) => lines.push({ text, ...extra });
  const fail = (text, extra = {}) => say(text, { tone: "error", ...extra });
  if (!typed) return { lines, effects };
  if (session.history.at(-1) !== typed) session.history.push(typed);
  const [first, ...rest] = typed.split(/\s+/);
  const command = first.toLowerCase();
  const argument = rest.join(" ");
  const usage = (name) => fail(fill(ui.usage, ui.usages[name]));

  if (command === "help" || command === "man" || command === "?") {
    for (const [name, note] of ui.help) say(name, { note });
    say(ui.helpTip, { tone: "dim" });
    say(ui.example, { command: ui.example });
  } else if (command === "ls") {
    const target = argument
      ? locate(session, argument)
      : { folder: session.cwd };
    if (!target) fail(fill(ui.noFolder, argument));
    else if (target.file) fail(fill(ui.isFile, target.file));
    else {
      const prefix = target.folder === "/" ? "/" : `${target.folder}/`;
      const entries = listFolder(target.folder);
      for (const name of entries.folders)
        say(`${name}/`, { command: `ls ${prefix}${name}` });
      for (const name of entries.files)
        say(name, { command: `cat ${prefix}${name}` });
    }
  } else if (command === "cd") {
    const target = argument ? locate(session, argument) : { folder: "/" };
    if (!target) fail(fill(ui.noFolder, argument));
    else if (target.file) fail(fill(ui.isFile, target.file));
    else session.cwd = target.folder;
  } else if (command === "pwd") {
    say(session.cwd);
  } else if (command === "cat") {
    const target = argument && locate(session, argument);
    if (!argument) usage("cat");
    else if (!target) fail(fill(ui.noFile, argument));
    else if (target.folder) fail(fill(ui.isFolder, target.folder));
    else {
      const file = findFile(target.file, lang);
      file.lines.forEach((text, index) =>
        say(text, { tone: index ? undefined : "strong", href: linkIn(text) }),
      );
      if (file.open)
        say(`open ${file.open}`, {
          note: ui.openNote,
          command: `open ${file.open}`,
        });
    }
  } else if (command === "open") {
    const name = argument.toLowerCase();
    const target = argument && locate(session, argument);
    const view =
      APPS[name] ??
      projects.find((project) => project.id === name)?.id ??
      (target?.file && findFile(target.file, lang).open);
    if (!argument) usage("open");
    else if (name === "terminal") say(ui.here);
    else if (view) {
      say(fill(ui.opening, view), { tone: "dim" });
      effects.push({ type: "open", view });
    } else if (target?.file)
      say(fill(ui.notWindow, target.file), {
        command: `cat ${target.file}`,
      });
    else if (target?.folder) fail(fill(ui.isFolder, target.folder));
    else fail(fill(ui.noFile, argument));
  } else if (command === "train") {
    say(ui.training, { tone: "dim" });
    effects.push({ type: "train" });
  } else if (command === "ask") {
    if (!argument) usage("ask");
    else lines.push(...answer(argument, lang, ui));
  } else if (command === "lang") {
    if (argument === "en" || argument === "fr") {
      say(terminalCopy[argument].language, { tone: "dim" });
      effects.push({ type: "language", value: argument });
    } else usage("lang");
  } else if (command === "theme") {
    if (argument === "light" || argument === "dark") {
      say(ui.theme[argument], { tone: "dim" });
      effects.push({ type: "theme", value: argument });
    } else usage("theme");
  } else if (command === "history") {
    session.history.forEach((entry, index) => say(`${index + 1}  ${entry}`));
  } else if (command === "clear") {
    effects.push({ type: "clear" });
  } else if (command === "reboot") {
    say(ui.rebooting, { tone: "dim" });
    effects.push({ type: "reboot" });
  } else if (command === "exit" || command === "quit") {
    effects.push({ type: "exit" });
  } else if (command === "whoami") {
    say(ui.whoami);
    say(ui.whoamiNote, { tone: "dim", command: "cat /about.txt" });
  } else if (command === "sudo") {
    fail(ui.sudo);
  } else if (WRITES.includes(command)) {
    fail(ui.readOnly);
  } else if (GREETINGS.includes(command) && !argument) {
    say(ui.hello);
  } else {
    // Not a command. If the portfolio has something to say about these words,
    // or the line is clearly a question, treat it as one.
    const reply = answer(typed, lang, ui);
    const found = reply.some((line) => line.tone === "quote");
    if (found || /\?\s*$/.test(typed) || QUESTION.test(typed)) {
      if (found) say(ui.asked, { tone: "dim" });
      lines.push(...reply);
    } else {
      fail(fill(ui.notFound, first));
      const close = COMMANDS.map((name) => [distance(command, name), name])
        .filter(([gap, name]) => gap <= 2 && gap < name.length)
        .sort(([a], [b]) => a - b)[0];
      if (close) say(fill(ui.didYouMean, close[1]), { command: close[1] });
    }
  }
  return { lines, effects };
}

const commonPrefix = (values) =>
  values.reduce((prefix, value) => {
    let length = 0;
    while (length < prefix.length && prefix[length] === value[length]) length++;
    return prefix.slice(0, length);
  });

// Tab completion: fills in the only possible ending, or as much as the
// candidates share, and returns the candidates so they can be shown.
export function complete(session, input) {
  const value = String(input ?? "");
  const pieces = value.split(" ");
  const fragment = pieces.at(-1);
  const head = value.slice(0, value.length - fragment.length);
  const command = pieces[0].toLowerCase();
  let candidates = [];
  if (pieces.length === 1) {
    candidates = fragment
      ? COMMANDS.filter((name) => name.startsWith(command)).map(
          (name) => `${name} `,
        )
      : [];
  } else if (command === "lang") candidates = ["en ", "fr "];
  else if (command === "theme") candidates = ["light ", "dark "];
  else if (["ls", "cd", "cat", "open"].includes(command)) {
    const slash = fragment.lastIndexOf("/") + 1;
    const folder = absolute(session.cwd, fragment.slice(0, slash) || ".");
    const entries = listFolder(folder) ?? { folders: [], files: [] };
    if (command !== "open")
      candidates.push(
        ...entries.folders.map((name) => `${fragment.slice(0, slash)}${name}/`),
      );
    if (command === "cat" || command === "open")
      candidates.push(
        ...entries.files.map((name) => `${fragment.slice(0, slash)}${name} `),
      );
    if (command === "open" && !slash)
      candidates.push(
        ...[...Object.keys(APPS), ...projects.map((project) => project.id)].map(
          (name) => `${name} `,
        ),
      );
  }
  const matches = [
    ...new Set(
      candidates.filter((candidate) =>
        candidate.toLowerCase().startsWith(fragment.toLowerCase()),
      ),
    ),
  ];
  if (!matches.length) return { value, options: [] };
  if (matches.length === 1) return { value: head + matches[0], options: [] };
  const label = (match) => {
    const folder = match.endsWith("/");
    return (
      baseName(folder ? match.slice(0, -1) : match.trim()) + (folder ? "/" : "")
    );
  };
  return {
    value: head + commonPrefix(matches).trimEnd(),
    options: matches.map(label),
  };
}
