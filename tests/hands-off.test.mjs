import test from "node:test";
import assert from "node:assert/strict";
import {
  HOME,
  YESES,
  BOARD_COUNT,
  neighbour,
  createGame,
  advance,
  sayYes,
  retry,
  arrows,
  keysFromHome,
} from "../hands-off.js";
import { handsOffCopy } from "../hands-off-copy.js";
import { KEY_ROWS } from "../keyboard.js";
import { desktopWindow } from "../computer-views.js";
import { createDesktopState } from "../computer-state.js";
import { desktopCopy } from "../computer-copy.js";

const UP = 0,
  RIGHT = 1,
  DOWN = 2,
  LEFT = 3;

// Runs the current lesson, calling `teacher(event, game)` after every move and
// saying yes when it returns true, then sleeps and sits the exam.
function teach(game, teacher) {
  while (game.phase === "lesson") {
    const event = advance(game);
    if (event.type === "move" && teacher(event, game)) sayYes(game);
  }
  advance(game); // sleep
}
function examine(game) {
  const walked = [];
  let event = null;
  while (game.phase === "exam") {
    event = advance(game);
    walked.push(event);
  }
  return { event, walked };
}
// Plays a board until it is passed or the yeses run out.
function playBoard(game, teacher, lessons = 12) {
  for (let lesson = 0; lesson < lessons; lesson++) {
    if (game.phase === "lost") advance(game);
    teach(game, teacher);
    examine(game);
    if (game.phase !== "lost") return game.phase;
  }
  return game.phase;
}
function playGame(seed, teacher) {
  const game = createGame({ seed });
  for (let board = 0; board < BOARD_COUNT; board++) {
    if (game.phase === "exam") examine(game); // the last board opens with one
    if (playBoard(game, teacher) !== "passed") return game;
    advance(game);
  }
  return game;
}
const atHome = (event) => event.to === HOME;
const always = () => true;
const never = () => false;
// It wanders, so not every first lesson reaches Enter. This is one that did,
// with a single yes on arrival, followed by a night's sleep.
function taughtInOneLesson() {
  for (let seed = 1; ; seed++) {
    const game = createGame({ seed });
    teach(game, atHome);
    if (game.said === 1) return game;
  }
}

test("the board is three rows of ten keys, with Enter under the last three columns", () => {
  assert.equal(neighbour(0, UP), null);
  assert.equal(neighbour(0, LEFT), null);
  assert.equal(neighbour(0, RIGHT), 1);
  assert.equal(neighbour(0, DOWN), 10);
  assert.equal(neighbour(9, RIGHT), null);
  assert.equal(neighbour(10, LEFT), null);
  assert.equal(neighbour(19, DOWN), 29);
  assert.equal(neighbour(26, DOWN), null);
  assert.equal(neighbour(27, DOWN), HOME);
  assert.equal(neighbour(28, DOWN), HOME);
  assert.equal(neighbour(29, DOWN), HOME);
});

test("every board can be solved from every flag, and no flag is under coffee", () => {
  for (let board = 0; board < BOARD_COUNT - 1; board++) {
    const game = createGame({ seed: 1, board });
    assert.ok(game.flags.length >= 1);
    for (const flag of game.flags) {
      assert.equal(game.stuck[flag], false);
      // An independent flood fill from the flag must reach Enter.
      const seen = new Set([flag]);
      const queue = [flag];
      while (queue.length) {
        const key = queue.shift();
        for (const direction of [UP, RIGHT, DOWN, LEFT]) {
          const next = neighbour(key, direction);
          if (next === null || seen.has(next) || game.stuck[next]) continue;
          seen.add(next);
          if (next !== HOME) queue.push(next);
        }
      }
      assert.ok(seen.has(HOME), `board ${board}, flag ${flag}`);
    }
  }
});

test("it wanders over free, neighbouring keys only", () => {
  const game = createGame({ seed: 4, board: 1 });
  while (game.phase === "lesson") {
    const event = advance(game);
    assert.equal(event.type, "move");
    assert.equal(neighbour(event.from, event.direction), event.to);
    assert.ok(event.to === HOME || !game.stuck[event.to]);
    assert.equal(event.guess, true, "an empty mind can only guess");
  }
  assert.ok(["arrived", "tired"].includes(game.phase));
});

test("without a yes it never learns anything, however many nights go by", () => {
  const game = createGame({ seed: 2 });
  for (let night = 1; night <= 5; night++) {
    teach(game, never);
    assert.equal(game.nights, night);
    assert.deepEqual(arrows(game), []);
    const { event } = examine(game);
    assert.equal(event.type, "lost");
    assert.equal(event.reason, "empty");
    assert.equal(game.phase, "lost");
    advance(game);
  }
});

test("one yes at Enter, and one night, teach the whole way home", () => {
  const game = taughtInOneLesson();
  assert.equal(game.yes, YESES - 1);
  const { walked } = examine(game);
  assert.equal(game.phase, "passed");
  assert.ok(walked.every((event) => event.type === "move" && !event.guess));
  assert.equal(walked[0].from, game.flags[0]);
  assert.equal(walked.at(-1).to, HOME);
});

test("the arrows lead from the flag to the praised move, fading with distance", () => {
  const game = taughtInOneLesson();
  const map = new Map(arrows(game).map((arrow) => [arrow.key, arrow]));
  let key = game.flags[0];
  let previous = null;
  while (key !== HOME) {
    const arrow = map.get(key);
    assert.ok(arrow, `no arrow on key ${key}`);
    if (previous) {
      assert.equal(arrow.distance, previous.distance - 1);
      assert.ok(arrow.strength > previous.strength);
    }
    previous = arrow;
    key = neighbour(key, arrow.direction);
  }
  assert.equal(
    previous.distance,
    0,
    "the praised move is where the wave starts",
  );
});

test("a yes counts fully for the last move and less for the three before it", () => {
  const game = createGame({ seed: 3, board: 1 });
  const moves = [];
  for (let step = 0; step < 6; step++) moves.push(advance(game));
  const event = sayYes(game);
  assert.equal(event.type, "yes");
  assert.equal(event.left, YESES - 1);
  assert.deepEqual(
    event.credited.map(({ key, credit }) => [key, Number(credit.toFixed(3))]),
    [
      [moves[5].from, 1],
      [moves[4].from, 0.6],
      [moves[3].from, 0.36],
      [moves[2].from, 0.216],
    ],
  );
});

test("there is nothing to praise before it has moved, and five yeses at most", () => {
  const game = createGame({ seed: 3, board: 1 });
  assert.equal(sayYes(game), null);
  assert.equal(game.yes, YESES);
  for (let count = 1; count <= YESES; count++) {
    advance(game);
    assert.equal(sayYes(game).left, YESES - count);
  }
  advance(game);
  assert.equal(sayYes(game), null);
  assert.equal(game.said, YESES);
});

test("during the exam a yes is refused and changes nothing", () => {
  const game = taughtInOneLesson();
  const before = JSON.stringify([game.yes, game.said, arrows(game), game.at]);
  assert.deepEqual(sayYes(game), { type: "hands-off" });
  assert.equal(
    JSON.stringify([game.yes, game.said, arrows(game), game.at]),
    before,
  );
  examine(game);
  assert.equal(game.phase, "passed");
});

test("the exam starts from every flag, and a new lesson from the one that failed", () => {
  // Board 3 has two flags. Teach only the first one's way home.
  let checked = 0;
  for (let seed = 1; seed <= 60 && checked < 5; seed++) {
    const game = createGame({ seed, board: 2 });
    assert.equal(game.flags.length, 2);
    teach(game, atHome);
    const { event, walked } = examine(game);
    if (event.type !== "lost" || event.flag !== 1) continue;
    checked++;
    assert.equal(walked[0].from, game.flags[0]);
    assert.ok(walked.some((step) => step.to === HOME));
    assert.equal(advance(game).type, "lesson");
    assert.equal(game.at, game.flags[1]);
  }
  assert.equal(checked, 5);
});

test("a habit that is no longer praised fades by half each night", () => {
  const game = taughtInOneLesson();
  const strength = () =>
    Math.max(...arrows(game).map((arrow) => arrow.strength));
  const first = strength();
  // Put it back at school without saying yes again.
  for (const share of [0.5, 0.25]) {
    game.phase = "lost";
    advance(game);
    teach(game, never);
    assert.ok(Math.abs(strength() - first * share) < 1e-9);
  }
});

test("praise in the wrong place is remembered too: it goes there and waits", () => {
  // Praise the first move only: it learns to make that move and stop.
  const game = createGame({ seed: 6, board: 1 });
  let first = null;
  teach(game, (event) => {
    if (first) return false;
    first = event;
    return true;
  });
  const { event, walked } = examine(game);
  assert.equal(walked[0].from, first.from);
  assert.equal(walked[0].to, first.to);
  assert.equal(event.type, "lost");
  assert.equal(event.reason, "waiting");
  assert.equal(event.at, first.to);
});

test("coffee then lands on the way it learned: it walks into it, forgets, and finds another", () => {
  let checked = 0;
  for (let seed = 1; seed <= 40 && checked < 10; seed++) {
    const game = createGame({ seed, board: 2 });
    if (playBoard(game, atHome) !== "passed") continue;
    const before = [...game.stuck];
    const event = advance(game);
    assert.equal(event.type, "board");
    assert.equal(event.board, 3);
    assert.equal(game.phase, "exam", "the last board opens with the exam");
    assert.equal(
      game.stuck.filter((stuck, key) => stuck !== before[key]).length,
      1,
    );
    assert.equal(game.stuck[event.spilled], true);
    for (const flag of game.flags)
      assert.ok(keysFromHome(game, flag) < Infinity, "a detour exists");
    const exam = examine(game).event;
    assert.equal(exam.type, "lost");
    assert.equal(exam.reason, "stuck");
    assert.equal(exam.into, event.spilled);
    // In the next lesson it bumps into the coffee once and remembers that.
    advance(game);
    const bumps = [];
    while (game.phase === "lesson") {
      const step = advance(game);
      if (step.type === "bump") bumps.push(step);
      else if (step.to === HOME) sayYes(game);
    }
    assert.ok(bumps.length >= 1);
    assert.ok(bumps.every((bump) => bump.into === event.spilled));
    assert.equal(
      new Set(bumps.map((bump) => bump.at)).size,
      bumps.length,
      "it never bumps twice from the same key",
    );
    checked++;
  }
  assert.equal(checked, 10);
});

test("out of yeses ends the board, and trying again restores it", () => {
  const game = createGame({ seed: 5, board: 1 });
  assert.equal(playBoard(game, always), "out");
  assert.equal(game.yes, 0);
  assert.equal(game.said, YESES);
  retry(game);
  assert.equal(game.phase, "lesson");
  assert.equal(game.board, 1);
  assert.equal(game.yes, YESES);
  assert.deepEqual(arrows(game), []);
  assert.equal(game.said, YESES, "the yeses already said still count");
});

test("retrying the last board gives back what it knew before the coffee moved", () => {
  let game;
  for (let seed = 1; ; seed++) {
    game = createGame({ seed, board: 2 });
    if (playBoard(game, atHome) === "passed") break;
  }
  const knew = arrows(game);
  advance(game);
  const spilled = [...game.stuck];
  examine(game);
  advance(game);
  // Waste every yes on the first moves.
  game.yes = 0;
  teach(game, never);
  examine(game);
  if (game.phase !== "out") return; // it found its own way round: nothing to retry
  retry(game);
  assert.equal(game.phase, "exam");
  assert.deepEqual(game.stuck, spilled);
  assert.deepEqual(
    arrows(game).map(({ key, direction }) => [key, direction]),
    knew
      .filter(({ key }) => !spilled[key])
      .map(({ key, direction }) => [key, direction]),
  );
});

test("the same seed and the same words give the same game", () => {
  const run = () => {
    const game = playGame(12, atHome);
    return [game.phase, game.nights, game.said, arrows(game)];
  };
  assert.deepEqual(run(), run());
});

test("saying yes only at Enter usually wins the whole game; mashing never does", () => {
  let thrifty = 0;
  for (let seed = 1; seed <= 120; seed++) {
    if (playGame(seed, atHome).phase === "won") thrifty++;
    assert.notEqual(
      playGame(seed, always).phase,
      "won",
      `masher, seed ${seed}`,
    );
  }
  assert.ok(thrifty >= 96, `thrifty players won ${thrifty} of 120`);
});

test("three yeses can be enough for the whole game", () => {
  // One per empty mind. The last board starts from what it already knows.
  let fewest = Infinity;
  for (let seed = 1; seed <= 200; seed++) {
    const game = playGame(
      seed,
      (event, current) =>
        atHome(event) && current.yes === YESES && current.board < 3,
    );
    if (game.phase === "won") fewest = Math.min(fewest, game.said);
  }
  assert.equal(fewest, 3);
});

test("the distance to Enter goes around the coffee", () => {
  const game = createGame({ seed: 1, board: 1 });
  assert.equal(keysFromHome(game, HOME), 0);
  assert.equal(keysFromHome(game, 28), 1);
  assert.equal(keysFromHome(game, 18), 2);
  assert.equal(keysFromHome(game, game.stuck.indexOf(true)), Infinity);
  // Flag at the far left: 7 columns to cross and 3 rows down, no detour needed.
  assert.equal(keysFromHome(game, 0), 10);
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
const placeholders = (value) =>
  typeof value === "string"
    ? (value.match(/\{\d\}/g) ?? []).sort()
    : Object.keys(value)
        .sort()
        .map((key) => placeholders(value[key]));

test("the game says the same things in both languages", () => {
  const { en, fr } = handsOffCopy;
  // Key names differ with the layout; everything else has the same structure.
  const { keyNames: _en, ...english } = en;
  const { keyNames: _fr, ...french } = fr;
  assert.deepEqual(shape(french), shape(english));
  assert.deepEqual(placeholders(french), placeholders(english));
  for (const copy of [en, fr]) {
    assert.equal(copy.boards.length, BOARD_COUNT);
    assert.equal(copy.passed.lines.length, BOARD_COUNT);
    for (const reason of ["empty", "flag", "waiting", "stuck"])
      assert.ok(copy.lost[reason], reason);
  }
});

test("both keyboards have thirty letter keys, and every symbol has a spoken name", () => {
  for (const language of ["en", "fr"]) {
    const letters = KEY_ROWS[language].slice(0, 3).map((row) => [...row]);
    assert.deepEqual(
      letters.map((row) => row.length),
      [10, 10, 10],
    );
    for (const letter of letters.flat())
      assert.ok(
        /[a-z]/.test(letter) || handsOffCopy[language].keyNames[letter],
        `${language}: ${letter}`,
      );
  }
});

test("the greeting shows where the cursor is and always offers the game", () => {
  for (const language of ["en", "fr"])
    for (const cursor of ["screen", "lost", "home"]) {
      const { html } = desktopWindow(
        { ...createDesktopState(), cursor },
        language,
      );
      assert.ok(html.includes(`data-cursor="${cursor}"`));
      assert.ok(html.includes('data-open="game"'));
      assert.ok(html.includes(desktopCopy[language].playGame[cursor]));
    }
});
