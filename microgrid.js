// A toy factory with solar panels and a small battery, and a learner that
// practises running it. This is an illustration of the idea behind Mohamed's
// research (control learned by trial and error), not the model from his papers.
// Pure logic: no DOM, no timers, and all randomness comes from a seed.

// Each hour the learner picks one of six moves: machine idle or running,
// combined with holding, charging or discharging the battery.
export const ACT = Object.freeze({
  idle: 0,
  idleCharge: 1,
  idleDischarge: 2,
  run: 3,
  runCharge: 4,
  runDischarge: 5,
});
const ACTIONS = 6;
const runs = (action) => action >= 3;
const batteryMove = (action) => [0, 1, -1][action % 3];

export function createPlant(overrides = {}) {
  const plant = {
    // kWh the panels deliver in each clear hour, midnight to midnight.
    sun: [
      0, 0, 0, 0, 0, 0, 1, 2, 4, 6, 7, 8, 8, 8, 7, 6, 4, 2, 1, 0, 0, 0, 0, 0,
    ],
    // Grid price per kWh. The evening peak (17:00–22:00) costs 2.5× more.
    price: [
      2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 5, 5, 5, 5, 5, 2, 2,
    ],
    lights: 1, // kWh the building draws every hour
    machine: 5, // kWh for one hour of production
    orders: 8, // machine-hours that must be finished by midnight
    capacity: 4, // battery size in kWh; it moves 1 kWh per hour
    cloudChance: 0.3, // each hour is cloudy with this probability
    cloudSun: 0.6, // share of the sun that gets through a cloud
    wear: 0.25, // battery wear, charged for every kWh stored
    ...overrides,
  };
  plant.hours = plant.sun.length;
  return Object.freeze(plant);
}

const stateCount = (plant) =>
  plant.hours * (plant.capacity + 1) * (plant.orders + 1);
const stateIndex = (plant, hour, charge, due) =>
  (hour * (plant.capacity + 1) + charge) * (plant.orders + 1) + due;

export function allowed(plant, hour, charge, due, action) {
  if (!Number.isInteger(action) || action < 0 || action >= ACTIONS)
    return false;
  // Orders are a hard deadline: the machine may wait only while spare hours remain.
  if (runs(action) ? due === 0 : due >= plant.hours - hour) return false;
  const move = batteryMove(action);
  if (move === 1 && charge >= plant.capacity) return false;
  if (move === -1 && charge <= 0) return false;
  return true;
}

function gridKwh(plant, action, sunlight) {
  const move = batteryMove(action);
  const demand =
    plant.lights + (runs(action) ? plant.machine : 0) + (move === 1 ? 1 : 0);
  const supply = sunlight + (move === -1 ? 1 : 0);
  return Math.max(0, demand - supply); // spare sun is not sold back
}

function hourCost(plant, hour, action, cloudy) {
  const sunlight = plant.sun[hour] * (cloudy ? plant.cloudSun : 1);
  return (
    gridKwh(plant, action, sunlight) * plant.price[hour] +
    (batteryMove(action) === 1 ? plant.wear : 0)
  );
}

export function expectedCost(plant, hour, action) {
  return (
    (1 - plant.cloudChance) * hourCost(plant, hour, action, false) +
    plant.cloudChance * hourCost(plant, hour, action, true)
  );
}

const advance = (charge, due, action) => [
  charge + batteryMove(action),
  due - (runs(action) ? 1 : 0),
];

// The cheapest possible day, by exact backward induction over every
// hour × battery level × orders-left. Possible here only because the toy is
// tiny and its rules are known; the learner below gets neither advantage.
export function bestPlan(plant) {
  const perHour = (plant.capacity + 1) * (plant.orders + 1);
  const value = new Float64Array(stateCount(plant) + perHour); // zeros after the last hour
  const choice = new Int8Array(stateCount(plant));
  for (let hour = plant.hours - 1; hour >= 0; hour--)
    for (let charge = 0; charge <= plant.capacity; charge++)
      for (let due = 0; due <= plant.orders; due++) {
        let best = Infinity,
          pick = ACT.idle;
        for (let action = 0; action < ACTIONS; action++) {
          if (!allowed(plant, hour, charge, due, action)) continue;
          const [nextCharge, nextDue] = advance(charge, due, action);
          const total =
            expectedCost(plant, hour, action) +
            value[stateIndex(plant, hour + 1, nextCharge, nextDue)];
          if (total < best - 1e-9) {
            best = total;
            pick = action;
          }
        }
        const index = stateIndex(plant, hour, charge, due);
        value[index] = best; // Infinity marks states no valid day can reach
        choice[index] = pick;
      }
  return {
    bill: value[stateIndex(plant, 0, 0, plant.orders)],
    choose: (hour, charge, due) => choice[stateIndex(plant, hour, charge, due)],
  };
}

// The human baseline: machine on from 09:00 to 17:00, battery never used.
export function officeHours(plant) {
  return (hour, charge, due) =>
    due > 0 && ((hour >= 9 && hour < 17) || due >= plant.hours - hour)
      ? ACT.run
      : ACT.idle;
}

// Plays one day with `choose(hour, charge, due)` and bills it at the expected
// cost, so the same schedule always gets the same bill whatever the weather.
export function runDay(plant, choose) {
  let charge = 0,
    due = plant.orders,
    bill = 0;
  const hours = [];
  for (let hour = 0; hour < plant.hours; hour++) {
    const action = choose(hour, charge, due);
    if (!allowed(plant, hour, charge, due, action))
      throw new Error(
        `Action ${action} is not allowed at hour ${hour} (charge ${charge}, ${due} due)`,
      );
    const cost = expectedCost(plant, hour, action);
    [charge, due] = advance(charge, due, action);
    bill += cost;
    hours.push({
      run: runs(action),
      battery: batteryMove(action),
      charge,
      cost,
    });
  }
  return { bill, due, hours };
}

// Small, fast, seedable generator (mulberry32) so a lesson can be replayed.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const CENTURY = 36500; // days in the default curriculum

export function createLearner(plant, { seed = 1, days = CENTURY } = {}) {
  return {
    // One estimate per situation and move: "how much will the rest of today
    // cost if I do this now?", stored as a negative number. All start at zero,
    // which is optimistic, so untried moves look attractive until tested.
    q: new Float32Array(stateCount(plant) * ACTIONS),
    day: 0,
    days,
    random: seededRandom(seed),
  };
}

function bestKnown(plant, q, hour, charge, due) {
  const base = stateIndex(plant, hour, charge, due) * ACTIONS;
  let best = -Infinity,
    pick = -1;
  for (let action = 0; action < ACTIONS; action++) {
    if (!allowed(plant, hour, charge, due, action)) continue;
    if (q[base + action] > best) {
      best = q[base + action];
      pick = action;
    }
  }
  return { pick, value: best };
}

// What the learner would do today if it stopped experimenting.
export function learned(plant, learner) {
  return (hour, charge, due) =>
    bestKnown(plant, learner.q, hour, charge, due).pick;
}

const EXPLORE = [0.3, 0.02]; // share of random moves, first day → last day
const STEP = [0.3, 0.03]; // how far one experience shifts an estimate
const blend = ([from, to], progress) => from + (to - from) * progress;

// Tabular Q-learning. The learner never sees the plant's rules or a forecast:
// only the hour, its battery, its orders left, and the bill after each move.
// Returns how many days were actually practised.
export function practice(plant, learner, days) {
  const count = Math.max(
    0,
    Math.min(Math.floor(days), learner.days - learner.day),
  );
  const { q, random } = learner;
  for (let n = 0; n < count; n++) {
    const progress = learner.day / learner.days;
    const explore = blend(EXPLORE, progress);
    const step = blend(STEP, progress);
    let charge = 0,
      due = plant.orders;
    for (let hour = 0; hour < plant.hours; hour++) {
      let action;
      if (random() < explore)
        do action = Math.floor(random() * ACTIONS);
        while (!allowed(plant, hour, charge, due, action));
      else action = bestKnown(plant, q, hour, charge, due).pick;
      const cloudy = random() < plant.cloudChance;
      const reward = -hourCost(plant, hour, action, cloudy);
      const [nextCharge, nextDue] = advance(charge, due, action);
      const future =
        hour + 1 < plant.hours
          ? bestKnown(plant, q, hour + 1, nextCharge, nextDue).value
          : 0;
      const index = stateIndex(plant, hour, charge, due) * ACTIONS + action;
      q[index] += step * (reward + future - q[index]);
      charge = nextCharge;
      due = nextDue;
    }
    learner.day++;
  }
  return count;
}
