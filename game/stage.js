// The page opens with a game. This file loads it, runs it only while it is on screen,
// keeps it in the visitor's language and hands it the keyboard when nothing else needs it.
import { sfx } from "./sound.js";
import { copy } from "../translations.js";

const load = () => import("./city.js");
const RAIN = 0.075; // how loud the rain is once sound is on

const root = document.getElementById("stage");
const header = document.querySelector(".site-header");
const soundButton = document.getElementById("sound-toggle");
let game = null;
let onScreen = false;

const language = () => (document.documentElement.lang === "fr" ? "fr" : "en");

function run() {
  const on = onScreen && !document.hidden;
  if (on) game?.start();
  else game?.stop();
  if (sfx.on) sfx.rain(on ? RAIN : 0);
}

function labelSound() {
  const words = copy[language()];
  soundButton.setAttribute("aria-label", sfx.on ? words.soundOff : words.soundOn);
  soundButton.dataset.on = String(sfx.on);
}

soundButton.addEventListener("click", () => {
  try {
    sfx.set(!sfx.on);
  } catch {
    soundButton.disabled = true; // this browser has no sound
    return;
  }
  labelSound();
  run();
});

window.addEventListener("portfolio:language", () => {
  labelSound();
  game?.setLanguage(language());
});

document.addEventListener("visibilitychange", run);
new IntersectionObserver(
  ([entry]) => {
    onScreen = entry.intersectionRatio > 0.2;
    run();
  },
  { threshold: [0, 0.2, 0.21, 0.5] },
).observe(root);

// Keys belong to the game while it is on screen, unless the visitor is using something further down.
document.addEventListener("keydown", (e) => {
  if (!onScreen || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  if (document.querySelector("dialog[open]")) return;
  const free = e.target === document.body || root.contains(e.target) || header.contains(e.target);
  if (free) game?.keydown?.(e);
});

// Building a city takes a moment. The opening text and a still picture stay up until it is ready,
// and they stay for good on a device that cannot show 3D.
const line = root.querySelector(".wait");
const say = (key) => {
  line.dataset.copy = key;
  line.textContent = copy[language()][key];
};
const first = language();
root.classList.add("loading");
load()
  .then((module) => module.mount(root, first))
  .then(
    (built) => {
      game = built;
      root.classList.replace("loading", "ready");
      if (language() !== first) game.setLanguage(language());
      run();
    },
    (error) => {
      root.classList.replace("loading", "flat");
      say("flat");
      console.warn("The 3D city could not load. The page below still has everything.", error);
    },
  );
