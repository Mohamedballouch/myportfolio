// Hands Off on screen. The rules live in hands-off.js; this file draws them on
// the computer itself: the CRT tells the story and the keyboard is the board.
// One control, the space bar, runs the whole game.
import {
  HOME,
  YESES,
  BOARD_COUNT,
  createGame,
  advance,
  sayYes,
  retry,
  arrows,
  keysFromHome,
} from "./hands-off.js";
import { handsOffCopy } from "./hands-off-copy.js";
import { createSound } from "./hands-off-sound.js";
import { flyCursor } from "./cursor-flight.js";
import { KEY_ROWS } from "./keyboard.js";
import { fill } from "./views.js";

const PACE = {
  guess: 340, // one key at a time while it wanders
  known: 230, // it walks faster where it has an arrow
  bump: 700,
  arrived: 2400, // time to say yes once it is home
  heard: 750,
  tired: 1300,
  wave: 70, // arrows spread back from each yes, one key at a time
  dawn: 900,
  ready: 1100, // "hands off" is up before it starts to walk
  exam: 200,
  flag: 1300,
  spill: 2300,
  calm: 450, // a key mashed at the end of a scene does not skip the next one
};
const LISTENING = ["lesson", "arrived", "tired"];
const RESTING = ["title", "lost", "out", "passed", "won"]; // waits for the player
const RECORD = "hands-off";

const element = (tag, className, attributes = {}) => {
  const node = document.createElement(tag);
  node.className = className;
  for (const [name, value] of Object.entries(attributes))
    node.setAttribute(name, value);
  return node;
};
const newSeed = () => (Date.now() ^ (Math.random() * 2 ** 32)) >>> 0;
const readRecord = () => {
  try {
    return JSON.parse(localStorage.getItem(RECORD));
  } catch {
    return null;
  }
};
export const hasWonHandsOff = () => Boolean(readRecord());
const saveRecord = (record) => {
  try {
    localStorage.setItem(RECORD, JSON.stringify(record));
  } catch {
    /* The record is optional. */
  }
};

export function createHandsOff({
  root,
  language,
  reducedMotion,
  onLeave,
  onWin,
}) {
  const sound = createSound();
  let parts = null, // the game's elements, while it is on screen
    game = null,
    mode = "title",
    line = null, // what the CRT says, as functions of the copy
    next = null, // the beat to come: { run, ms, paced }
    timer = null,
    flight = null,
    paused = false,
    stepwise = false,
    pressed = false, // the pointer already said it; ignore the click after it
    calmUntil = 0,
    silentNights = 0; // in a row, on this board

  const copy = () => handsOffCopy[language()];
  const cell = (key) => (key === HOME ? parts.enter : parts.keys[key]);
  function name(key) {
    if (key === HOME) return copy().enter;
    const letter = [...KEY_ROWS[language()][Math.floor(key / 10)]][key % 10];
    return copy().keyNames[letter] ?? letter.toUpperCase();
  }

  /* ---- Drawing ---- */

  function build() {
    const screen = element("section", "ho-screen");
    screen.innerHTML = `<div class="ho-bar"><strong></strong><span class="ho-board"></span><span class="ho-lamps" role="img"><b></b>${"<i></i>".repeat(YESES)}</span><span class="ho-tools"><button type="button" data-ho="sound"></button><button type="button" data-ho="pause"></button><button type="button" data-ho="leave"></button></span></div>
      <div class="ho-story"><p class="ho-prompt"><span aria-hidden="true">$ </span><span class="ho-typed"></span><i class="ho-hole" aria-hidden="true"></i></p>
      <div class="ho-said" role="status"><h2></h2><p id="ho-message"></p></div><div class="ho-links"></div></div><div class="ho-eyes" aria-hidden="true"><i></i><i></i></div>`;
    const board = element("div", "ho-keyboard", { role: "group" });
    const keys = Array.from({ length: HOME }, () => {
      const key = element("span", "ho-key", { "aria-hidden": "true" });
      key.innerHTML = "<b></b><i>↑</i><em>⚑</em>";
      return key;
    });
    const word = element("button", "ho-word", { type: "button" });
    const step = element("button", "ho-step", { type: "button" });
    const enter = element("span", "ho-key ho-enter", { "aria-hidden": "true" });
    enter.innerHTML = "<b></b>";
    const describe = element("p", "ho-describe", { id: "ho-describe" });
    word.setAttribute("aria-describedby", "ho-message ho-describe");
    board.append(...keys, word, step, enter, describe);
    const find = (selector) => screen.querySelector(selector);
    parts = {
      screen,
      board,
      keys,
      word,
      step,
      enter,
      describe,
      title: find("strong"),
      number: find(".ho-board"),
      lamps: find(".ho-lamps"),
      typed: find(".ho-typed"),
      hole: find(".ho-hole"),
      eyes: find(".ho-eyes"),
      head: find("h2"),
      message: find(".ho-said p"),
      links: find(".ho-links"),
      tool: (tool) => find(`[data-ho="${tool}"]`),
    };
  }

  function drawArrows(known, { spread = false } = {}) {
    parts.keys.forEach((key) => {
      key.classList.remove("has-arrow", "is-new", "is-used");
      key.style.removeProperty("--wave");
    });
    for (const { key, direction, strength, distance } of known) {
      const target = parts.keys[key];
      target.style.setProperty("--turn", `${direction * 90}deg`);
      target.style.setProperty("--sure", (0.4 + 0.6 * strength).toFixed(2));
      target.style.setProperty("--wave", `${distance * PACE.wave}ms`);
      target.classList.add("has-arrow");
      target.classList.toggle("is-new", spread);
    }
  }

  function drawBoard() {
    parts.keys.forEach((key, index) => {
      key.classList.toggle("is-stuck", Boolean(game?.stuck[index]));
      const flag = game ? game.flags.indexOf(index) : -1;
      key.classList.toggle("has-flag", flag >= 0);
      key.classList.remove("is-heard");
    });
    drawArrows(game ? arrows(game) : []);
  }

  const LEAN = ["0deg", "3deg", "0deg", "-3deg"];
  const GAZE = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  function stand(key, { direction = 0, guess = false, look = false } = {}) {
    for (const other of [...parts.keys, parts.enter])
      other.classList.remove("is-up", "is-guess", "is-looking", "is-bumping");
    if (key === null) return;
    const target = cell(key);
    target.style.setProperty("--lean", LEAN[direction]);
    target.classList.add("is-up");
    target.classList.toggle("is-guess", guess);
    target.classList.toggle("is-looking", look);
    // On the screen its eyes look where it is going, or straight at the player.
    const [x, y] = look ? [0, 0] : GAZE[direction];
    parts.eyes.style.setProperty("--look-x", x);
    parts.eyes.style.setProperty("--look-y", y);
  }

  function say(head, message) {
    line = { head, message };
    write();
  }

  function write() {
    const c = copy();
    const { controls } = c;
    parts.screen.setAttribute("aria-label", c.region);
    parts.screen.dataset.mode = parts.board.dataset.mode = mode;
    parts.screen.dataset.paused = parts.board.dataset.paused = String(paused);
    parts.title.textContent = c.title;
    parts.number.textContent = fill(
      c.boardOf,
      (game?.board ?? 0) + 1,
      BOARD_COUNT,
    );
    const left = game?.yes ?? YESES;
    parts.lamps.setAttribute(
      "aria-label",
      left > 1 ? fill(c.left.many, left) : left ? c.left.one : c.left.none,
    );
    parts.lamps.firstChild.textContent = c.word;
    parts.lamps
      .querySelectorAll("i")
      .forEach((lamp, index) =>
        lamp.classList.toggle("is-spent", index >= left),
      );
    for (const tool of ["pause", "leave"])
      parts.tool(tool).textContent = controls[tool];
    parts.tool("sound").textContent = controls.sound[sound.on ? 1 : 0];
    parts.tool("pause").hidden = paused || RESTING.includes(mode);
    parts.word.textContent = paused
      ? controls.resume
      : ({
          title: controls.start,
          asleep: controls.asleep,
          exam: controls.exam,
          spill: controls.exam,
          lost: controls.next,
          out: controls.again,
          passed: controls.more,
          won: controls.replay,
        }[mode] ?? c.word);
    parts.word.setAttribute(
      "aria-disabled",
      String(
        !paused &&
          (["asleep", "exam", "spill"].includes(mode) ||
            (LISTENING.includes(mode) && !left)),
      ),
    );
    parts.step.hidden = !stepwise || paused || !LISTENING.includes(mode);
    parts.step.textContent = mode === "lesson" ? controls.step : controls.sleep;
    parts.keys.forEach((key, index) => {
      key.firstChild.textContent = [
        ...KEY_ROWS[language()][Math.floor(index / 10)],
      ][index % 10];
    });
    parts.enter.firstChild.textContent = c.enter;
    parts.head.textContent = paused ? c.paused.head : line.head(c);
    parts.message.textContent = paused
      ? fill(c.paused.message, name(game?.at ?? HOME))
      : line.message(c);
    parts.typed.textContent =
      mode === "passed" || mode === "won" ? c.passed.lines[game.board] : "";
    parts.hole.classList.toggle(
      "is-home",
      (mode === "passed" && !flight) || mode === "won",
    );
    if (game)
      parts.describe.textContent = fill(
        c.describe,
        game.flags.map(name).join(", "),
        game.stuck
          .map((stuck, key) => (stuck ? name(key) : null))
          .filter(Boolean)
          .join(", "),
      );
    writeLinks(c);
  }

  function writeLinks(c) {
    const { controls } = c;
    const action = (key, text) => {
      const button = element("button", "ho-link", {
        type: "button",
        "data-ho": key,
      });
      button.textContent = text;
      return button;
    };
    const pace = action(
      "pace",
      stepwise ? controls.flowing : controls.stepwise,
    );
    const links = [];
    if (paused) {
      links.push(pace);
      if (game && mode !== "won")
        links.push(action("restart", controls.restart));
    } else if (mode === "title") links.push(pace);
    else if (mode === "won") {
      const papers = element("a", "ho-link", { href: "#research" });
      papers.dataset.ho = "leave-link";
      papers.textContent = c.won.papers;
      links.push(
        papers,
        action("lab", c.won.lab),
        action("contact", c.won.contact),
      );
    }
    // Rebuild only when something changed, so a focused link keeps its focus.
    const signature = links.map((link) => link.textContent).join("|");
    if (parts.links.dataset.signature === signature) return;
    parts.links.dataset.signature = signature;
    parts.links.replaceChildren(...links);
  }

  // The cursor itself, on its way between the screen and the keyboard.
  function fly(from, to, ms, land) {
    flight?.cancel();
    const { animation, landed } = flyCursor(root, from, to, {
      ms,
      still: reducedMotion(),
    });
    flight = animation;
    landed.then((didLand) => {
      if (flight === animation) flight = null;
      if (didLand && parts) land();
    });
  }

  /* ---- Time ---- */

  // Every beat goes through here, so pausing and stepping work everywhere.
  // `paced` beats belong to the lesson: step by step, they wait for the player.
  function after(ms, run, { paced = false } = {}) {
    next = { ms, run, paced };
    arm();
  }
  function arm() {
    clearTimeout(timer);
    timer = null;
    if (!next || paused || (stepwise && next.paced)) return;
    timer = setTimeout(go, next.ms);
  }
  function go() {
    clearTimeout(timer);
    timer = null;
    const run = next?.run;
    next = null;
    run?.();
  }
  function enter(scene) {
    mode = scene;
    calmUntil = performance.now() + PACE.calm;
  }

  /* ---- The story, scene by scene ---- */

  function title() {
    enter("title");
    next = null;
    game = createGame({ seed: newSeed() }); // the real thing, idling
    drawBoard();
    stand(game.at);
    const record = readRecord();
    say(
      (c) => c.title,
      (c) =>
        `${c.intro} ${record ? fill(c.best, record.said, record.nights) : ""}`.trim(),
    );
    idle();
  }
  // Behind the title it really wanders, and nobody says anything.
  function idle() {
    if (reducedMotion()) return;
    after(PACE.guess * 1.6, () => {
      if (game.phase !== "lesson") game = createGame({ seed: newSeed() });
      const event = advance(game);
      stand(event.to, event);
      idle();
    });
  }

  function begin() {
    game = createGame({ seed: newSeed() });
    board();
  }

  function board({ again = false } = {}) {
    enter("lesson");
    silentNights = 0;
    drawBoard();
    stand(null);
    const intro = game.board;
    say(
      (c) => c.lesson.head,
      (c) => (again ? fill(c.lesson.again, name(game.at)) : c.boards[intro]),
    );
    fly(parts.hole, cell(game.at), 720, lesson);
  }

  function lesson() {
    stand(game.at, { look: true });
    write();
    after(PACE.guess * 1.5, wander, { paced: true });
  }

  function wander() {
    const event = advance(game);
    if (event.type === "bump") {
      sound.bump();
      stand(event.at, { direction: event.direction, look: true });
      cell(event.at).classList.add("is-bumping");
      drawArrows(arrows(game));
      say(
        (c) => c.lesson.head,
        (c) => fill(c.lesson.bump, name(event.into)),
      );
      return after(PACE.bump, game.phase === "tired" ? tire : wander, {
        paced: true,
      });
    }
    sound.step(event.to);
    stand(event.to, event);
    if (game.phase === "arrived") return arrive(event);
    if (stepwise) describeStep(event);
    else if (event.guess === Boolean(line.known)) {
      // Say it once when it reaches ground it knows, and once when it leaves it.
      say(
        (c) => c.lesson.head,
        (c) => (event.guess ? c.lesson.unknown : c.lesson.known),
      );
      line.known = !event.guess;
    }
    if (game.phase === "tired") return after(PACE.known, tire, { paced: true });
    after(event.guess ? PACE.guess : PACE.known, wander, { paced: true });
  }

  function describeStep({ from, to, guess }) {
    const away = keysFromHome(game, to);
    say(
      (c) => c.lesson.head,
      (c) =>
        fill(
          c.lesson.step,
          name(from),
          name(to),
          guess ? c.lesson.guessing : c.lesson.knowing,
          away,
        ),
    );
  }

  function arrive(event) {
    enter("arrived");
    calmUntil = 0; // this is the moment to say it
    stand(HOME, { look: true });
    say(
      (c) => c.lesson.homeHead,
      (c) =>
        !game.yes
          ? c.lesson.homeSpent
          : event.guess
            ? c.lesson.luck
            : c.lesson.homeAgain,
    );
    after(game.yes ? PACE.arrived : PACE.heard, sleep, { paced: true });
  }

  function tire() {
    enter("tired");
    calmUntil = 0;
    stand(game.at, { look: true });
    say(
      (c) => c.lesson.tiredHead,
      (c) => fill(c.lesson.tired, name(game.at)),
    );
    after(PACE.tired, sleep, { paced: true });
  }

  function praise() {
    const at = game.at;
    const event = sayYes(game);
    if (!event) return sound.refuse();
    sound.yes();
    for (const [part, reaction] of [
      [parts.word, "is-said"],
      [parts.eyes, "is-glad"],
    ]) {
      part.classList.remove(reaction);
      void part.offsetWidth; // restarts the animation
      part.classList.add(reaction);
    }
    for (const { key, credit } of event.credited) {
      parts.keys[key].classList.add("is-heard");
      const heard = Number(parts.keys[key].style.getPropertyValue("--heard"));
      parts.keys[key].style.setProperty("--heard", Math.max(heard, credit));
    }
    const { left } = event;
    say(
      mode === "arrived" ? (c) => c.lesson.homeHead : (c) => c.lesson.head,
      (c) =>
        [
          at === HOME ? c.lesson.heardHome : fill(c.lesson.heard, name(at)),
          left ? "" : c.lesson.spent,
        ]
          .filter(Boolean)
          .join(" "),
    );
    // Once it has been told at home there is nothing left to wait for.
    if (mode === "arrived" && !stepwise) after(PACE.heard, sleep);
  }

  function sleep() {
    const event = advance(game);
    enter("asleep");
    stand(null);
    parts.keys.forEach((key) => {
      key.classList.remove("is-heard");
      key.style.removeProperty("--heard");
    });
    const waves = Math.max(0, ...event.arrows.map(({ distance }) => distance));
    drawArrows(event.arrows, { spread: !reducedMotion() });
    if (event.arrows.length) sound.sleep(waves);
    say(
      (c) => c.night.head,
      (c) =>
        event.arrows.length || event.heard ? c.night.learned : c.night.nothing,
    );
    after(
      waves * PACE.wave + PACE.dawn * (event.arrows.length ? 1.4 : 1.6),
      exam,
    );
  }

  function exam() {
    enter("exam");
    drawArrows(arrows(game));
    stand(game.at, { look: true });
    say(
      (c) => c.exam.head,
      (c) => c.exam.walk,
    );
    after(PACE.ready, walk);
  }

  function walk() {
    const event = advance(game);
    if (event.type === "lost") return lose(event);
    sound.step(event.to);
    parts.keys[event.from].classList.add("is-used");
    stand(event.to, event);
    if (game.phase === "passed") return after(PACE.exam * 2, pass);
    if (event.to !== HOME)
      return after(reducedMotion() ? PACE.exam * 2 : PACE.exam, walk);
    // Home from the first flag. The second one is still to come.
    sound.yes();
    say(
      (c) => c.exam.head,
      (c) => c.exam.halfway,
    );
    after(PACE.flag, () => {
      parts.keys.forEach((key) => key.classList.remove("is-used"));
      stand(game.at, { look: true });
      after(PACE.heard, walk);
    });
  }

  function lose(event) {
    enter(game.phase); // "lost", or "out" when no yes is left
    next = null;
    stand(event.at, { direction: event.direction, look: true });
    if (event.reason === "stuck") sound.bump();
    else sound.lost();
    silentNights = event.reason === "empty" ? silentNights + 1 : 0;
    const stranded = silentNights > 1;
    say(
      (c) => (mode === "out" ? c.out.head : c.lost.head),
      (c) =>
        [
          fill(c.lost[event.reason], name(event.into ?? event.at)),
          mode === "out" ? c.out.tip : stranded ? c.lost.far : "",
        ]
          .filter(Boolean)
          .join(" "),
    );
  }

  function pass() {
    enter("passed");
    next = null;
    sound.home();
    const last = game.board + 1 === BOARD_COUNT;
    stand(null);
    const done = () => write();
    fly(parts.enter, parts.hole, 620, done);
    say(
      (c) => c.passed.head,
      (c) => (last ? c.passed.last : c.passed.next),
    );
  }

  function onward() {
    const event = advance(game);
    if (event.type === "won") return win();
    if (event.spilled === undefined) return board();
    // The same keyboard, but the coffee has found the way it learned.
    enter("spill");
    parts.keys.forEach((key) => key.classList.remove("is-used"));
    const spilled = parts.keys[event.spilled];
    spilled.classList.add("is-stuck", "is-pouring");
    drawArrows(arrows(game));
    stand(game.at, { look: true });
    sound.bump();
    say(
      (c) => c.exam.spill,
      (c) => c.boards[BOARD_COUNT - 1],
    );
    after(PACE.spill, () => {
      spilled.classList.remove("is-pouring");
      exam();
    });
  }

  function win() {
    enter("won");
    next = null;
    onWin();
    stand(null);
    const result = { said: game.said, nights: game.nights };
    const record = readRecord();
    if (
      !record ||
      result.said < record.said ||
      (result.said === record.said && result.nights < record.nights)
    )
      saveRecord(result);
    say(
      (c) => c.won.head,
      (c) => `${fill(c.won.score, result.said, result.nights)} ${c.won.real}`,
    );
  }

  /* ---- The player ---- */

  function press() {
    if (paused) return resume();
    if (LISTENING.includes(mode)) return praise();
    if (mode === "exam" || mode === "spill") {
      sound.refuse();
      parts.screen.classList.remove("is-refusing");
      void parts.screen.offsetWidth;
      parts.screen.classList.add("is-refusing");
      parts.message.textContent = copy().exam.refuse;
      return;
    }
    if (mode === "asleep" || performance.now() < calmUntil) return;
    if (mode === "title" || mode === "won") begin();
    else if (mode === "lost") {
      advance(game);
      enter("lesson");
      drawBoard();
      say(
        (c) => c.lesson.head,
        (c) => fill(c.lesson.again, name(game.at)),
      );
      lesson();
    } else if (mode === "out") {
      retry(game);
      if (game.phase === "exam") {
        drawBoard();
        exam();
      } else board({ again: true });
    } else if (mode === "passed") onward();
  }

  function stepOnce() {
    if (stepwise && !paused && next?.paced) go();
  }

  function pause() {
    if (!parts || paused || RESTING.includes(mode)) return;
    paused = true;
    clearTimeout(timer);
    timer = null;
    write();
  }
  function resume() {
    if (!paused) return;
    paused = false;
    write();
    arm();
  }

  function act(action) {
    if (action === "leave") return onLeave();
    if (action === "lab" || action === "contact") return onLeave(action);
    if (action === "leave-link") return onLeave(null, { follow: true });
    if (action === "pause") pause();
    else if (action === "sound") sound.toggle();
    else if (action === "pace") {
      stepwise = !stepwise;
      if (!paused) arm();
    } else if (action === "restart") {
      paused = false;
      next = null;
      retry(game);
      if (game.phase === "exam") {
        drawBoard();
        exam();
      } else board({ again: true });
    }
    write();
    parts.word.focus({ preventScroll: true });
  }

  function onKeydown(event) {
    if (!parts || event.altKey || event.ctrlKey || event.metaKey) return;
    const { target, key } = event;
    const elsewhere = target.closest?.(
      "a, button, input, select, textarea, summary, dialog",
    );
    const ours =
      elsewhere === parts.word ||
      elsewhere === parts.step ||
      (!elsewhere && onScreen());
    if (key === " " && ours && elsewhere !== parts.step) {
      event.preventDefault();
      if (!event.repeat) press();
    } else if (key === "ArrowRight" && ours && stepwise) {
      event.preventDefault();
      if (!event.repeat) stepOnce();
    } else if (
      (key === "Escape" || key === "p" || key === "P") &&
      (ours || root.contains(elsewhere))
    ) {
      event.preventDefault();
      if (paused) resume();
      else if (!RESTING.includes(mode)) pause();
      else if (key === "Escape") onLeave();
      parts?.word.focus({ preventScroll: true });
    }
  }
  // Once the computer has scrolled away, the space bar belongs to the page again.
  function onScreen() {
    const box = parts.board.getBoundingClientRect();
    return box.bottom > 0 && box.top < window.innerHeight;
  }
  // Space already acted on the way down. Without this, some browsers would
  // also click the button on the way up.
  function onKeyup(event) {
    if (parts && event.key === " " && event.target === parts.word)
      event.preventDefault();
  }

  const release = () => setTimeout(() => (pressed = false));

  function listenToButtons() {
    const { word, step, screen, board: keys } = parts;
    // While it is listening, the moment matters: act on press, not on release.
    word.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || paused) return;
      if (!LISTENING.includes(mode) && mode !== "exam") return;
      pressed = true;
      press();
    });
    word.addEventListener("click", () => {
      if (!pressed) press();
    });
    step.addEventListener("click", (event) => {
      stepOnce();
      // After a mouse click or a tap, the space bar still means yes.
      if (event.detail) word.focus({ preventScroll: true });
    });
    screen.addEventListener("click", (event) => {
      const action = event.target.closest("[data-ho]")?.dataset.ho;
      if (action) act(action);
    });
    keys.addEventListener("click", (event) => {
      if (!event.target.closest(".ho-key")) return;
      if (mode === "lesson" && !paused)
        parts.message.textContent = copy().steer;
      word.focus({ preventScroll: true });
    });
  }

  function start() {
    if (parts) return;
    build();
    stepwise = reducedMotion();
    paused = false;
    root.dataset.playing = "true";
    root.querySelector(".bos-screen").append(parts.screen);
    root.querySelector(".bos-keyboard").append(parts.board);
    listenToButtons();
    window.addEventListener("keydown", onKeydown);
    window.addEventListener("keyup", onKeyup);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    title();
    root.querySelector(".bos-machine").scrollIntoView({
      block: "start",
      behavior: reducedMotion() ? "auto" : "smooth",
    });
    parts.word.focus({ preventScroll: true });
  }

  function stop() {
    if (!parts) return;
    clearTimeout(timer);
    timer = null;
    next = null;
    flight?.cancel();
    flight = null;
    window.removeEventListener("keydown", onKeydown);
    window.removeEventListener("keyup", onKeyup);
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", release);
    parts.screen.remove();
    parts.board.remove();
    parts = null;
    game = null;
    root.dataset.playing = "false";
  }

  return {
    start,
    stop,
    pause,
    localize: () => parts && write(),
    get active() {
      return parts !== null;
    },
  };
}
