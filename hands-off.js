// Hands Off: the rules of the game, without any drawing.
//
// The cursor has fallen under the keyboard. It knows nothing and wants nothing
// except the player's "yes". By day it follows the arrows it has, or wanders.
// By night it goes over its day and turns every yes into arrows. A board is
// won when it walks home to Enter with nobody helping.
//
// All of its behaviour comes from this small reinforcement learner. Nothing is
// scripted, and it is never told where home is.
import { seededRandom } from "./microgrid.js";

const COLUMNS = 10,
  KEYS = 30, // three rows of letter keys, 0 at the top left
  MOVES = KEYS * 4;
export const HOME = 30; // Enter, under the last three columns
export const YESES = 5; // per board
const LESSON_STEPS = 40;

// # is a key stuck with spilled coffee; the digits are the flags it starts from.
const BOARDS = [
  [
    "####1.....", //
    "####......",
    "#####.....",
  ],
  [
    "1...##....", //
    ".#..##....",
    ".#........",
  ],
  [
    "1..#...#..", //
    "...#...#..",
    "2....#....",
  ],
];
// The last board is the third one again, with coffee on the way it has learned.
export const BOARD_COUNT = BOARDS.length + 1;

const NEARBY = 0.9; // a praise is worth a little less for each key before it
const LEARN = 0.8; // how much of a yes is remembered after one night
const FADE = 0.5; // how much is forgotten when an expected yes does not come
const ECHO = 0.6; // a yes also reaches earlier moves, weaker each time…
const MEMORY = 4; // …up to this many
const DOUBT = 0.02; // below this it would rather guess
const NOWHERE = -1;

// Directions, clockwise: up, right, down, left.
export function neighbour(key, direction) {
  const column = key % COLUMNS,
    row = Math.floor(key / COLUMNS);
  if (direction === 0) return row > 0 ? key - COLUMNS : null;
  if (direction === 1) return column < COLUMNS - 1 ? key + 1 : null;
  if (direction === 3) return column > 0 ? key - 1 : null;
  if (key + COLUMNS < KEYS) return key + COLUMNS;
  return column >= COLUMNS - 3 ? HOME : null;
}

const blankMind = () => ({
  praise: new Float64Array(MOVES), // the yes it expects for each move
  tried: new Uint16Array(MOVES), // how often it has made each move
  leads: new Int16Array(MOVES).fill(NOWHERE), // where each move took it
});
const copyMind = (mind) => ({
  praise: mind.praise.slice(),
  tried: mind.tried.slice(),
  leads: mind.leads.slice(),
});

// What each remembered move is worth: the best single yes it can lead to,
// a little less for every key in between. Moves in `spent` have already had
// their chance today, so it looks past them to the next yes.
function plan(mind, spent = new Set()) {
  const worth = new Float64Array(MOVES),
    distance = new Uint16Array(MOVES),
    best = new Float64Array(KEYS),
    far = new Uint16Array(KEYS);
  let changed = true;
  while (changed) {
    changed = false;
    for (let move = 0; move < MOVES; move++) {
      const next = mind.leads[move];
      if (next === NOWHERE) continue;
      const now = spent.has(move) ? 0 : mind.praise[move];
      const later = next === HOME ? 0 : NEARBY * best[next];
      const value = Math.max(now, later);
      if (value <= worth[move] + 1e-12) continue;
      worth[move] = value;
      distance[move] = now >= later ? 0 : far[next] + 1;
      changed = true;
      const key = move >> 2;
      if (value > best[key]) {
        best[key] = value;
        far[key] = distance[move];
      }
    }
  }
  return { worth, distance };
}

// The move it believes in most from this key, or null when it would guess.
function belief(worth, key) {
  let pick = null,
    best = DOUBT;
  for (let direction = 0; direction < 4; direction++)
    if (worth[key * 4 + direction] > best + 1e-12) {
      best = worth[key * 4 + direction];
      pick = direction;
    }
  return pick;
}

const isFree = (game, key) =>
  key !== null && (key === HOME || !game.stuck[key]);

// Wandering is curious, not blind: it takes the way it has tried least, and
// turns back only at a dead end.
function guess(game) {
  let options = [0, 1, 2, 3].filter((direction) =>
    isFree(game, neighbour(game.at, direction)),
  );
  if (game.last !== null && options.length > 1)
    options = options.filter((direction) => direction !== (game.last + 2) % 4);
  const tried = (direction) => game.mind.tried[game.at * 4 + direction];
  const least = Math.min(...options.map(tried));
  options = options.filter((direction) => tried(direction) === least);
  return options[Math.floor(game.random() * options.length)];
}

function startLesson(game) {
  Object.assign(game, {
    phase: "lesson",
    at: game.flags[game.flag],
    last: null,
    steps: 0,
    log: [], // moves made today, oldest first
    spent: new Set(),
    heard: new Map(), // move → how strongly it was praised today
  });
}

function startExam(game) {
  Object.assign(game, {
    phase: "exam",
    flag: 0,
    at: game.flags[0],
    last: null,
    spent: new Set(),
  });
}

function setBoard(game, board) {
  const cells = [...BOARDS[board].join("")];
  Object.assign(game, {
    board,
    stuck: cells.map((cell) => cell === "#"),
    flags: ["1", "2"].map((flag) => cells.indexOf(flag)).filter((k) => k >= 0),
    flag: 0,
    mind: blankMind(),
    yes: YESES,
    before: null,
  });
  startLesson(game);
}

export function createGame({ seed = 1, board = 0 } = {}) {
  const game = { random: seededRandom(seed), said: 0, nights: 0 };
  setBoard(game, board);
  return game;
}

export function keysFromHome(game, target) {
  const distance = new Map([[HOME, 0]]);
  for (const key of distance.keys()) {
    if (key === target) return distance.get(key);
    for (let from = 0; from < KEYS; from++)
      if (!game.stuck[from] && !distance.has(from))
        for (let direction = 0; direction < 4; direction++)
          if (neighbour(from, direction) === key)
            distance.set(from, distance.get(key) + 1);
  }
  return Infinity;
}

// What it believes, one arrow per key it knows. `distance` counts the keys
// between the arrow and the yes it comes from.
export function arrows(game) {
  const { worth, distance } = plan(game.mind);
  const known = [];
  for (let key = 0; key < KEYS; key++) {
    if (game.stuck[key]) continue;
    const direction = belief(worth, key);
    if (direction === null) continue;
    const move = key * 4 + direction;
    known.push({
      key,
      direction,
      strength: worth[move],
      distance: distance[move],
    });
  }
  return known;
}

function wander(game) {
  const { mind, at: from } = game;
  const known = belief(plan(mind, game.spent).worth, from);
  const tired = ++game.steps >= LESSON_STEPS;
  if (known !== null && !isFree(game, neighbour(from, known))) {
    // It remembered a way that is now under coffee. Bump, and forget that way.
    const move = from * 4 + known;
    mind.praise[move] = 0;
    mind.leads[move] = NOWHERE;
    if (tired) game.phase = "tired";
    return {
      type: "bump",
      at: from,
      direction: known,
      into: neighbour(from, known),
    };
  }
  const direction = known ?? guess(game);
  const to = neighbour(from, direction),
    move = from * 4 + direction;
  mind.tried[move]++;
  mind.leads[move] = to;
  game.log.push(move);
  game.spent.add(move);
  game.at = to;
  game.last = direction;
  if (to === HOME) game.phase = "arrived";
  else if (tired) game.phase = "tired";
  return { type: "move", from, to, direction, guess: known === null };
}

// The player's only word. It reaches the move just made, and more faintly the
// few before it, because nobody praises at exactly the right moment.
export function sayYes(game) {
  if (game.phase === "exam") return { type: "hands-off" };
  const listening = ["lesson", "arrived", "tired"].includes(game.phase);
  if (!listening || !game.yes || !game.log.length) return null;
  game.yes--;
  game.said++;
  const credited = game.log
    .slice(-MEMORY)
    .reverse()
    .map((move, age) => ({ move, key: move >> 2, credit: ECHO ** age }));
  for (const { move, credit } of credited)
    game.heard.set(move, Math.max(game.heard.get(move) ?? 0, credit));
  return {
    type: "yes",
    left: game.yes,
    credited: credited.map(({ key, credit }) => ({ key, credit })),
  };
}

function sleep(game) {
  const { praise } = game.mind;
  for (const move of new Set(game.log)) {
    const credit = game.heard.get(move) ?? 0;
    if (!credit) praise[move] *= 1 - FADE;
    else if (credit > praise[move])
      praise[move] += LEARN * (credit - praise[move]);
  }
  game.nights++;
  startExam(game);
  return { type: "sleep", heard: game.heard.size > 0, arrows: arrows(game) };
}

function lose(game, reason, extra = {}) {
  game.phase = game.yes > 0 ? "lost" : "out";
  return { type: "lost", reason, at: game.at, flag: game.flag, ...extra };
}

function walkAlone(game) {
  const { mind, at: from, flag } = game;
  const direction = belief(plan(mind, game.spent).worth, from);
  if (direction === null) {
    if (!arrows(game).length) return lose(game, "empty");
    // Every arrow leads to a yes. If it has walked, this is where one was.
    return lose(game, game.last === null ? "flag" : "waiting");
  }
  const to = neighbour(from, direction);
  if (!isFree(game, to)) return lose(game, "stuck", { into: to });
  game.spent.add(from * 4 + direction);
  game.at = to;
  game.last = direction;
  if (to === HOME) {
    if (flag + 1 === game.flags.length) game.phase = "passed";
    else
      Object.assign(game, {
        flag: flag + 1,
        at: game.flags[flag + 1],
        last: null,
        spent: new Set(),
      });
  }
  return { type: "move", from, to, direction, guess: false, flag };
}

// The keys it would cross on its own from the first flag.
function learnedRoute(game) {
  const trial = { ...game, mind: game.mind, yes: 1 };
  startExam(trial);
  const route = [];
  while (trial.phase === "exam" && trial.flag === 0) {
    route.push(trial.at);
    walkAlone(trial);
  }
  return route;
}

// Spills coffee on the middle of the way it has learned, where every flag
// still has another way home. Returns null in the rare case there is no such key.
function spillOnRoute(game) {
  const route = learnedRoute(game).filter((key) => !game.flags.includes(key));
  const middle = (route.length - 1) / 2;
  const byMiddle = [...new Set(route)].sort(
    (a, b) =>
      Math.abs(route.indexOf(a) - middle) - Math.abs(route.indexOf(b) - middle),
  );
  for (const key of byMiddle) {
    const stuck = [...game.stuck];
    stuck[key] = true;
    if (game.flags.every((flag) => keysFromHome({ stuck }, flag) < Infinity)) {
      game.stuck = stuck;
      return key;
    }
  }
  return null;
}

function nextBoard(game) {
  if (game.board + 1 < BOARDS.length) {
    setBoard(game, game.board + 1);
    return { type: "board", board: game.board };
  }
  if (game.board + 1 < BOARD_COUNT) {
    const spilled = spillOnRoute(game);
    if (spilled !== null) {
      game.board++;
      game.yes = YESES;
      game.before = copyMind(game.mind);
      startExam(game);
      return { type: "board", board: game.board, spilled };
    }
  }
  game.phase = "won";
  return { type: "won" };
}

// Tries the current board again with all its yeses. The last board gets back
// the mind it started with; the others start from an empty one.
export function retry(game) {
  if (!game.before) {
    setBoard(game, game.board);
    return;
  }
  game.mind = copyMind(game.before);
  game.yes = YESES;
  startExam(game);
}

// Moves the game on by one beat and says what happened.
export function advance(game) {
  if (game.phase === "lesson") return wander(game);
  if (game.phase === "arrived" || game.phase === "tired") return sleep(game);
  if (game.phase === "exam") return walkAlone(game);
  if (game.phase === "lost") {
    startLesson(game);
    return { type: "lesson", flag: game.flag };
  }
  if (game.phase === "passed") return nextBoard(game);
  return { type: game.phase };
}
