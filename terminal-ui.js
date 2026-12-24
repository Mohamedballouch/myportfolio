// The terminal on screen: prints what terminal.js returns, keeps the session
// while the visitor moves between windows, and handles typing, history and
// tab completion. Everything typed is inserted as text, never as markup.
import { createSession, run, complete } from "./terminal.js";
import { terminalCopy } from "./terminal-copy.js";

const KEEP_LINES = 300;

export function createTerminalUI({ root, language, perform, pressKey }) {
  const session = createSession();
  let printed = []; // survives window changes and language switches
  let recall = null; // position in the history while browsing with the arrows
  let draft = "";
  const find = (selector) => root.querySelector(selector);
  const coarse = matchMedia("(pointer: coarse)");

  function node(entry) {
    const tag = entry.command ? "button" : entry.href ? "a" : "div";
    const line = document.createElement(tag);
    line.className = "bos-term-line";
    if (entry.tone) line.dataset.tone = entry.tone;
    if (entry.input !== undefined) {
      line.classList.add("is-input");
      const prompt = document.createElement("span");
      prompt.className = "bos-term-prompt";
      prompt.textContent = `${entry.cwd} $ `;
      line.append(prompt, entry.input);
      return line;
    }
    if (entry.command) {
      line.type = "button";
      line.dataset.termRun = entry.command;
    }
    if (entry.href) {
      line.href = entry.href;
      if (!entry.href.startsWith("mailto:")) {
        line.target = "_blank";
        line.rel = "noopener noreferrer";
      }
    }
    const text = document.createElement("span");
    text.textContent = entry.text;
    line.append(text);
    if (entry.note) {
      line.classList.add("has-note");
      const note = document.createElement("span");
      note.className = "bos-term-note";
      note.textContent = entry.note;
      line.append(note);
    }
    return line;
  }

  function showPrompt() {
    const prompt = find(".bos-term-form .bos-term-prompt");
    if (prompt) prompt.textContent = `${session.cwd} $`;
  }

  function paint() {
    const log = find(".bos-term-log");
    if (!log) return;
    const welcome = terminalCopy[language()].welcome.map((text) => ({
      text,
      tone: "dim",
    }));
    log.replaceChildren(...[...welcome, ...printed].map(node));
    log.scrollTop = log.scrollHeight;
    showPrompt();
  }

  function print(entries) {
    printed.push(...entries);
    if (printed.length > KEEP_LINES) {
      printed = printed.slice(-KEEP_LINES);
      paint();
      return;
    }
    const log = find(".bos-term-log");
    if (!log) return;
    log.append(...entries.map(node));
    log.scrollTop = log.scrollHeight;
  }

  function submit(text) {
    const typed = text.trim();
    recall = null;
    draft = "";
    if (!typed) return;
    print([{ input: typed, cwd: session.cwd }]);
    const result = run(session, typed, language());
    if (result.effects.some((effect) => effect.type === "clear")) {
      printed = [];
      paint();
    }
    print(result.lines);
    showPrompt();
    for (const effect of result.effects) perform(effect);
  }

  function browse(input, step) {
    const { history } = session;
    if (!history.length) return;
    if (recall === null) {
      if (step > 0) return;
      draft = input.value;
      recall = history.length;
    }
    recall = Math.max(0, Math.min(history.length, recall + step));
    input.value = recall === history.length ? draft : history[recall];
    if (recall === history.length) recall = null;
  }

  function onKey(event) {
    const input = event.currentTarget;
    pressKey(event.key);
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      browse(input, event.key === "ArrowUp" ? -1 : 1);
    } else if (
      event.key === "Tab" &&
      !event.shiftKey &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      // Tab keeps its normal job (moving focus) unless it can complete something.
      const result = complete(session, input.value);
      if (result.value === input.value && !result.options.length) return;
      event.preventDefault();
      input.value = result.value;
      if (result.options.length)
        print([{ text: result.options.join("   "), tone: "dim" }]);
    } else if (event.key === "Escape" && input.value) {
      event.preventDefault();
      event.stopPropagation();
      input.value = "";
      recall = null;
    } else if (event.key.toLowerCase() === "l" && event.ctrlKey) {
      event.preventDefault();
      printed = [];
      paint();
    }
  }

  // Called each time the desktop has drawn the terminal window.
  function mount({ focus = false, typing = false } = {}) {
    const input = find(".bos-term-input");
    if (!input) return;
    paint();
    input.addEventListener("keydown", onKey);
    find(".bos-term-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const text = input.value;
      input.value = "";
      submit(text);
    });
    find(".bos-term").addEventListener("click", (event) => {
      const button = event.target.closest("[data-term-run]");
      if (button) submit(button.dataset.termRun);
    });
    // On touch screens, focusing the input would raise the keyboard over the
    // window the visitor has just opened, so the heading takes focus instead.
    if (typing || (focus && !coarse.matches))
      input.focus({ preventScroll: true });
    else if (focus) find("#os-window-heading").focus({ preventScroll: true });
  }

  // A key of the on-screen keyboard was clicked.
  function type(key) {
    const input = find(".bos-term-input");
    if (!input) return;
    if (key === "Enter") {
      const text = input.value;
      input.value = "";
      submit(text);
    } else if (key === "Backspace") input.value = input.value.slice(0, -1);
    else input.value += key;
    input.focus({ preventScroll: true });
  }

  return { mount, type };
}
