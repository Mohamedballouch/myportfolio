// The goalkeeper's head: a small piece of reinforcement learning that runs in the page.
// State: the last two shots. Action: which of six parts of the goal to dive for. Reward: 1 for a save, 0 for a goal.
// The value of a dive is a sum of three learnt numbers (in general, after your last shot, after your last two),
// moved a little towards the reward after every ball. Where the ball went is seen each time, so the reward
// of all six dives is known, and all six values are updated. It starts out knowing nothing.
export const CORNERS = 6; // high left, high middle, high right, low left, low middle, low right

export function makeKeeper({ rates = [0.1, 0.2, 0.2], random = Math.random } = {}) {
  let tables;
  let past;
  const keeper = {
    shots: 0,
    forget() {
      tables = rates.map(() => new Map());
      past = [];
      keeper.shots = 0;
    },
    // the three rows of numbers that apply right now
    rows() {
      const [b, a] = [past.at(-1), past.at(-2)];
      return ["", b === undefined ? null : `${b}`, a === undefined ? null : `${a}${b}`].map((state, i) => {
        if (state === null) return null;
        if (!tables[i].has(state)) tables[i].set(state, new Float64Array(CORNERS));
        return tables[i].get(state);
      });
    },
    // the value of each dive: how likely the keeper thinks a save is
    values() {
      const rows = keeper.rows();
      return Array.from({ length: CORNERS }, (_, a) => rows.reduce((sum, row) => sum + (row ? row[a] : 0), 1 / CORNERS));
    },
    // the same as shares of a whole, for showing
    expects() {
      const v = keeper.values().map((x) => Math.max(0, x));
      const all = v.reduce((a, b) => a + b, 0);
      return v.map((x) => x / all);
    },
    // the best dive; a coin decides between equals
    dive() {
      const v = keeper.values();
      const top = Math.max(...v);
      const best = v.flatMap((x, a) => (top - x < 1e-6 ? [a] : []));
      return best[Math.floor(random() * best.length)];
    },
    learn(shot) {
      const v = keeper.values();
      keeper.rows().forEach((row, i) => {
        if (row) for (let a = 0; a < CORNERS; a++) row[a] += rates[i] * ((a === shot ? 1 : 0) - v[a]);
      });
      past.push(shot);
      if (past.length > 2) past.shift();
      keeper.shots++;
    },
  };
  keeper.forget();
  return keeper;
}
