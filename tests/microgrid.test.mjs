import test from "node:test";
import assert from "node:assert/strict";
import {
  ACT,
  createPlant,
  allowed,
  expectedCost,
  bestPlan,
  officeHours,
  runDay,
  createLearner,
  practice,
  learned,
} from "../microgrid.js";

const plant = createPlant();
const near = (actual, expected, message) =>
  assert.ok(
    Math.abs(actual - expected) < 1e-6,
    `${message ?? "value"}: expected ${expected}, got ${actual}`,
  );

test("the factory must finish its orders, and cannot run with none due", () => {
  // 8 orders due at 15:00 leaves one spare hour; at 16:00 every hour is needed.
  assert.equal(allowed(plant, 15, 0, 8, ACT.idle), true);
  assert.equal(allowed(plant, 16, 0, 8, ACT.idle), false);
  assert.equal(allowed(plant, 16, 0, 8, ACT.run), true);
  assert.equal(allowed(plant, 3, 0, 0, ACT.run), false);
  assert.equal(allowed(plant, 3, 0, 0, ACT.idle), true);
});

test("the battery cannot charge past full or discharge when empty", () => {
  assert.equal(allowed(plant, 12, 4, 0, ACT.idleCharge), false);
  assert.equal(allowed(plant, 12, 3, 0, ACT.idleCharge), true);
  assert.equal(allowed(plant, 12, 0, 0, ACT.idleDischarge), false);
  assert.equal(allowed(plant, 12, 1, 0, ACT.idleDischarge), true);
});

test("an hour's expected cost follows the energy balance", () => {
  const cases = [
    // [hour, action, expected cost, why]
    [2, ACT.idle, 2, "night: 1 kWh of lights at price 2"],
    [2, ACT.run, 12, "night: lights + machine = 6 kWh at price 2"],
    [
      2,
      ACT.idleCharge,
      4.25,
      "night: 2 kWh at price 2, plus 0.25 battery wear",
    ],
    [20, ACT.idleDischarge, 0, "peak: the battery covers the lights"],
    [20, ACT.run, 30, "peak: 6 kWh at price 5"],
    [
      12,
      ACT.run,
      0.72,
      "noon: free when clear, 1.2 kWh short on a cloudy hour",
    ],
    [
      12,
      ACT.idleCharge,
      0.25,
      "noon: the sun pays for charging, only wear is left",
    ],
  ];
  for (const [hour, action, cost, why] of cases)
    near(expectedCost(plant, hour, action), cost, why);
});

test("an untrained learner procrastinates and pays the evening peak", () => {
  const day = runDay(plant, learned(plant, createLearner(plant)));
  assert.deepEqual(
    day.hours.map((hour) => hour.run),
    [...Array(16).fill(false), ...Array(8).fill(true)],
  );
  assert.ok(day.hours.every((hour) => hour.battery === 0 && hour.charge === 0));
  near(day.bill, 178, "bill of a day worked from 16:00 to midnight");
});

test("a fixed 9-to-5 shift without the battery costs 44", () => {
  const day = runDay(plant, officeHours(plant));
  assert.deepEqual(
    day.hours
      .map((hour, index) => (hour.run ? index : null))
      .filter((h) => h !== null),
    [9, 10, 11, 12, 13, 14, 15, 16],
  );
  near(day.bill, 44, "bill");
});

test("a day reports where the money went, hour by hour", () => {
  const day = runDay(plant, officeHours(plant));
  near(day.hours[3].cost, 2, "03:00 lights");
  near(day.hours[16].cost, 4.96, "16:00 machine under a low sun");
  near(day.hours[20].cost, 5, "20:00 lights at peak price");
  near(
    day.hours.reduce((sum, hour) => sum + hour.cost, 0),
    day.bill,
    "hourly costs add up to the bill",
  );
});

test("exact planning finds the hand-solved optimum of a three-hour plant", () => {
  // Sun only at 01:00 (4 kWh): run the machine and charge there, then let the
  // battery carry the lights through the expensive last hour.
  // 00:00 lights 1×1 = 1 · 01:00 free + 0.5 wear · 02:00 battery → 0. Total 1.5.
  const tiny = createPlant({
    sun: [0, 4, 0],
    price: [1, 1, 3],
    lights: 1,
    machine: 2,
    orders: 1,
    capacity: 1,
    cloudChance: 0,
    wear: 0.5,
  });
  const plan = bestPlan(tiny);
  const day = runDay(tiny, plan.choose);
  near(plan.bill, 1.5, "planned bill");
  near(day.bill, 1.5, "bill of the planned day");
  assert.deepEqual(
    day.hours.map((hour) => [hour.run, hour.battery]),
    [
      [false, 0],
      [true, 1],
      [false, -1],
    ],
  );
});

test("on the full plant the plan is achievable and no schedule beats it", () => {
  const plan = bestPlan(plant);
  near(
    runDay(plant, plan.choose).bill,
    plan.bill,
    "the plan achieves its own bill",
  );
  // A good hand-written day: machine 08–16, charge on spare sun, discharge at peak.
  const moves = {
    7: 1,
    8: -1,
    12: 1,
    13: 1,
    14: 1,
    16: 1,
    19: -1,
    20: -1,
    21: -1,
    23: -1,
  };
  const byHand = runDay(plant, (hour) => {
    const run = hour >= 8 && hour < 16;
    const move = moves[hour] ?? 0;
    return (run ? 3 : 0) + (move === 1 ? 1 : move === -1 ? 2 : 0);
  });
  assert.ok(
    byHand.bill < 30,
    `hand-written day should be cheap, got ${byHand.bill}`,
  );
  assert.ok(plan.bill <= byHand.bill + 1e-9);
  assert.ok(plan.bill < runDay(plant, officeHours(plant)).bill);
});

test("a century of practice brings the learner within 6% of exact planning", () => {
  const best = bestPlan(plant).bill;
  for (const seed of [1, 2, 3]) {
    const learner = createLearner(plant, { seed });
    practice(plant, learner, Infinity);
    const bill = runDay(plant, learned(plant, learner)).bill;
    assert.ok(bill >= best - 1e-9, "nothing beats the exact plan");
    assert.ok(bill <= best * 1.06, `seed ${seed}: ${bill} vs best ${best}`);
  }
});

test("practice stops at the end of its curriculum", () => {
  const learner = createLearner(plant, { days: 300 });
  assert.equal(practice(plant, learner, 120), 120);
  assert.equal(learner.day, 120);
  assert.equal(practice(plant, learner, 1000), 180);
  assert.equal(learner.day, 300);
  assert.equal(practice(plant, learner, 50), 0);
});

test("practising in small steps teaches exactly the same lesson as one long session", () => {
  const whole = createLearner(plant, { seed: 7, days: 2000 });
  practice(plant, whole, 2000);
  const stepped = createLearner(plant, { seed: 7, days: 2000 });
  while (practice(plant, stepped, 137) > 0);
  assert.deepEqual(
    runDay(plant, learned(plant, stepped)),
    runDay(plant, learned(plant, whole)),
  );
  assert.deepEqual(Array.from(stepped.q), Array.from(whole.q));
});

test("at every stage of training the learned day finishes all orders within battery limits", () => {
  const learner = createLearner(plant, { seed: 5 });
  for (const days of [0, 1, 40, 400, 4000]) {
    practice(plant, learner, days);
    const day = runDay(plant, learned(plant, learner));
    assert.equal(day.due, 0);
    assert.equal(day.hours.filter((hour) => hour.run).length, 8);
    assert.ok(day.hours.every((hour) => hour.charge >= 0 && hour.charge <= 4));
  }
});

test("a schedule that breaks the rules is rejected instead of billed", () => {
  assert.throws(() => runDay(plant, () => ACT.idleDischarge), /not allowed/);
});
