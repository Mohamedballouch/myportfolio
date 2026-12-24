// One training run in the lab: the learner, how far the show has advanced,
// and the numbers the window displays. No DOM and no timers, so a run can be
// stepped, skipped and compared in tests.
import {
  createPlant,
  bestPlan,
  officeHours,
  runDay,
  createLearner,
  practice,
  learned,
} from "./microgrid.js";

export const plant = createPlant();
// A run is shown in this many steps. Each step covers more days than the one
// before (the day count grows with the square of the step), so the first days
// can be watched one by one and the last decades fly past.
export const LAB_FRAMES = 110;
// The bill at the top edge of the learning curve (an untrained day costs 178).
export const CURVE_TOP = 200;

const BEST = bestPlan(plant).bill;
const OFFICE = runDay(plant, officeHours(plant)).bill;
const today = (session) => runDay(plant, learned(plant, session.learner));

function record(session) {
  session.curve.push({
    day: session.learner.day,
    bill: today(session).bill,
  });
}

export function createLabSession({ seed = 1 } = {}) {
  const session = {
    learner: createLearner(plant, { seed }),
    phase: "idle", // idle → running ⇄ paused → done
    frame: 0,
    curve: [],
  };
  record(session);
  return session;
}

// Practises up to the next step of the show. Returns false once the run is over.
export function stepLab(session) {
  if (session.phase === "done") return false;
  const { learner } = session;
  session.frame++;
  const target = Math.ceil(learner.days * (session.frame / LAB_FRAMES) ** 2);
  practice(plant, learner, Math.max(1, target - learner.day));
  record(session);
  session.phase = learner.day >= learner.days ? "done" : "running";
  return session.phase !== "done";
}

// The whole run in one go, for visitors who prefer no animation.
export function finishLab(session) {
  if (session.phase === "done") return;
  practice(plant, session.learner, Infinity);
  session.frame = LAB_FRAMES;
  record(session);
  session.phase = "done";
}

export function pauseLab(session) {
  if (session.phase === "running") session.phase = "paused";
}

export function labSnapshot(session) {
  const { hours, bill } = today(session);
  const cheapest = Math.min(...plant.price);
  const count = (test) =>
    hours.filter((hour, index) => test(hour, index)).length;
  return {
    phase: session.phase,
    day: session.learner.day,
    days: session.learner.days,
    bill,
    first: session.curve[0].bill,
    office: OFFICE,
    best: BEST,
    hours,
    // What the schedule really does; the captions only claim what these show.
    facts: {
      sunnyRuns: count((hour, h) => hour.run && plant.sun[h] >= plant.machine),
      peakRuns: count((hour, h) => hour.run && plant.price[h] > cheapest),
      dayCharges: count((hour, h) => hour.battery === 1 && plant.sun[h] > 0),
      peakDischarges: count(
        (hour, h) => hour.battery === -1 && plant.price[h] > cheapest,
      ),
    },
  };
}
