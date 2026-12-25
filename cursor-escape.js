// How the game begins, before anyone plays: the cursor blinking at the end of
// the greeting falls out of the screen and disappears under the keyboard,
// where something then moves now and again. It happens once per visit.
import { HOME, neighbour } from "./hands-off.js";
import { flyCursor } from "./cursor-flight.js";

const PATIENCE = 5000; // it blinks for a moment first
const STEP = 300,
  WALK = 9, // keys per outing
  REST = 6500,
  OUTINGS = 5; // then it leaves the visitor in peace

export function createEscape({ root, reducedMotion, isIdle, onFall }) {
  let timer = null,
    flight = null,
    outings = 0,
    at = 14, // near the middle of the keyboard
    keysVisible = false;
  const cursor = () => root.querySelector(".bos-cursor");
  const keys = () => [...root.querySelectorAll(".bos-key-rows span")];
  const later = (ms, run) => {
    clearTimeout(timer);
    timer = setTimeout(run, ms);
  };
  const lower = () =>
    root
      .querySelectorAll(".is-lump")
      .forEach((key) => key.classList.remove("is-lump"));

  const watcher = new IntersectionObserver(([entry]) => {
    keysVisible = entry.isIntersecting;
  });
  watcher.observe(root.querySelector(".bos-key-rows"));

  function onView() {
    const box = root.querySelector(".bos-screen").getBoundingClientRect();
    return box.bottom > 0 && box.top < window.innerHeight * 0.8;
  }

  // The home window is on screen and the cursor is still in it.
  function wait() {
    later(PATIENCE, () => {
      // Only while the greeting is really being looked at.
      if (document.hidden || !isIdle() || !cursor()?.offsetParent || !onView())
        return wait();
      fall();
    });
  }

  function fall() {
    const start = cursor();
    const { animation, landed } = flyCursor(root, start, keys()[at], {
      ms: 1150,
      still: reducedMotion(),
    });
    flight = animation;
    onFall();
    landed.then((didLand) => {
      flight = null;
      if (didLand && !reducedMotion()) outing(3);
    });
  }

  function outing(steps = WALK) {
    if (outings >= OUTINGS || reducedMotion()) return;
    if (!keysVisible || !isIdle()) return later(REST, () => outing());
    outings++;
    let left = steps;
    const step = () => {
      lower();
      if (!left-- || !isIdle()) return later(REST, () => outing());
      const ways = [0, 1, 2, 3]
        .map((direction) => neighbour(at, direction))
        .filter((key) => key !== null && key !== HOME);
      at = ways[Math.floor(Math.random() * ways.length)];
      keys()[at]?.classList.add("is-lump");
      later(STEP, step);
    };
    step();
  }

  function rest() {
    clearTimeout(timer);
    timer = null;
    flight?.cancel();
    flight = null;
    lower();
  }

  return {
    wait,
    // Called when it is already gone, for example after a window was reopened.
    roam: () => later(REST, () => outing()),
    rest,
    dispose() {
      rest();
      watcher.disconnect();
    },
  };
}
