// The lab on screen: runs the training show, paints the day chart, the
// learning curve and the figures, and lets visitors read the chart hour by
// hour with the pointer or the arrow keys. The run itself lives in
// lab-state.js; this file only draws it.
import {
  CURVE_TOP,
  LAB_FRAMES,
  plant,
  createLabSession,
  stepLab,
  finishLab,
  pauseLab,
  labSnapshot,
} from "./lab-state.js";

const FRAME_MS = 100; // ten steps a second: lively, and far from flashing
// Tallest possible hourly bill bar: lights and machine at the peak price.
const BILL_TOP = (plant.lights + plant.machine) * Math.max(...plant.price);
const newSeed = () => (Date.now() ^ (Math.random() * 2 ** 32)) >>> 0;
const fill = (template, ...values) =>
  template.replace(/\{(\d)\}/g, (_, index) => values[Number(index)]);

export function createLab({ root, copy, language, reducedMotion, announce }) {
  let session = createLabSession({ seed: newSeed() });
  let timer = null;
  let cursor = null; // the hour being read, or null
  let parts = null; // the window's elements, while the lab is on screen
  let shown = labSnapshot(session);
  const find = (selector) => root.querySelector(selector);
  const number = (value, digits = 0) =>
    new Intl.NumberFormat(language(), {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  const clock = (hour) => String(hour).padStart(2, "0");
  // The day the schedule on screen belongs to: day 1 before any practice.
  const today = () => Math.min(shown.day + 1, shown.days);
  const curveX = (day) => Math.sqrt(day / shown.days) * 100;
  const curveY = (bill) => 100 - (Math.min(bill, CURVE_TOP) / CURVE_TOP) * 100;

  function caption(ui) {
    const { phase, facts, days } = shown;
    if (phase !== "done") return ui.captions[phase];
    const lines = [
      fill(ui.captions.done, number(days), number(Math.round(days / 365))),
    ];
    if (facts.sunnyRuns >= 6 && facts.peakRuns === 0)
      lines.push(ui.captions.sunny);
    if (facts.dayCharges >= 2 && facts.peakDischarges >= 2)
      lines.push(ui.captions.battery);
    return lines.join(" ");
  }

  function hourText(ui, hour) {
    const state = shown.hours[hour];
    return fill(
      ui.hour,
      clock(hour),
      number(plant.sun[hour]),
      state.run ? ui.on : ui.off,
      state.charge,
      plant.capacity,
      number(state.cost, 1),
    );
  }

  function summary(ui) {
    const at = (test) =>
      shown.hours
        .map((hour, index) => (test(hour) ? `${clock(index)}:00` : null))
        .filter(Boolean)
        .join(", ") || ui.none;
    return fill(
      ui.summary,
      number(today()),
      at((hour) => hour.run),
      at((hour) => hour.battery === 1),
      at((hour) => hour.battery === -1),
      number(shown.bill, 1),
    );
  }

  function paint() {
    shown = labSnapshot(session);
    if (!parts?.chart.isConnected) return;
    const ui = copy().lab;
    shown.hours.forEach((hour, index) => {
      parts.machine[index].classList.toggle("is-on", hour.run);
      parts.battery[index].style.setProperty(
        "--level",
        hour.charge / plant.capacity,
      );
      parts.bill[index].style.setProperty(
        "--level",
        Math.min(1, hour.cost / BILL_TOP),
      );
    });
    parts.figures.day.textContent = number(today());
    parts.figures.bill.textContent = number(shown.bill, 1);
    parts.figures.office.textContent = number(shown.office, 1);
    parts.figures.best.textContent = number(shown.best, 1);
    parts.line.setAttribute(
      "points",
      session.curve
        .map(
          (point) =>
            `${curveX(point.day).toFixed(2)},${curveY(point.bill).toFixed(2)}`,
        )
        .join(" "),
    );
    parts.dot.style.left = `${curveX(shown.day)}%`;
    parts.dot.style.top = `${curveY(shown.bill)}%`;
    parts.toggle.hidden = shown.phase === "done";
    parts.toggle.textContent =
      shown.phase === "running"
        ? ui.pause
        : shown.phase === "paused"
          ? ui.resume
          : ui.start;
    if (cursor === null) parts.readout.textContent = caption(ui);
    else parts.readout.textContent = hourText(ui, cursor);
    // Spoken descriptions change only between runs of the animation, so a
    // screen reader is not interrupted ten times a second.
    if (shown.phase !== "running") {
      parts.chart.setAttribute(
        "aria-label",
        `${ui.chart}. ${summary(ui)} ${ui.explore}`,
      );
      parts.curve.setAttribute(
        "aria-label",
        `${ui.curve}. ${fill(ui.trend, number(shown.first, 1), number(shown.bill, 1), number(today()))}`,
      );
    }
  }

  function status() {
    const ui = copy().lab;
    return shown.phase === "done"
      ? fill(ui.status.done, number(shown.bill, 1), number(shown.best, 1))
      : ui.status[shown.phase === "idle" ? "ready" : shown.phase];
  }

  function halt() {
    clearTimeout(timer);
    timer = null;
  }

  function tick() {
    const more = stepLab(session);
    paint();
    if (more) timer = setTimeout(tick, FRAME_MS);
    else {
      timer = null;
      announce(status());
    }
  }

  function start() {
    if (timer !== null || session.phase === "done") return;
    if (reducedMotion()) {
      finishLab(session);
      paint();
      announce(status());
      return;
    }
    announce(copy().lab.status.running);
    tick();
  }

  function pause({ quiet = false } = {}) {
    if (timer === null) return;
    halt();
    pauseLab(session);
    paint();
    if (!quiet) announce(status());
  }

  function reset() {
    halt();
    session = createLabSession({ seed: newSeed() });
    cursor = null;
    paint();
    announce(status());
  }

  function read(hour, { spoken = false } = {}) {
    cursor = hour;
    const ui = copy().lab;
    if (hour === null) parts.chart.removeAttribute("data-cursor");
    else {
      parts.chart.dataset.cursor = String(hour);
      parts.chart.style.setProperty("--cursor", hour);
    }
    parts.readout.textContent =
      hour === null ? caption(ui) : hourText(ui, hour);
    if (spoken)
      parts.spoken.textContent = hour === null ? "" : hourText(ui, hour);
  }

  // Called each time the desktop has drawn the lab window.
  function mount() {
    const chart = find(".bos-lab-chart");
    if (!chart) return;
    const cells = (row) => [...chart.querySelectorAll(`[data-cell="${row}"]`)];
    const figure = (name) => find(`[data-figure="${name}"] dd`);
    parts = {
      chart,
      machine: cells("machine"),
      battery: cells("battery"),
      bill: cells("bill"),
      figures: {
        day: figure("day"),
        bill: figure("bill"),
        office: figure("office"),
        best: figure("best"),
      },
      line: find(".bos-lab-line"),
      dot: find(".bos-lab-dot"),
      curve: find(".bos-lab-curve"),
      readout: find(".bos-lab-readout"),
      spoken: find(".bos-lab-spoken"),
      toggle: find('[data-lab-action="toggle"]'),
    };
    cursor = null;
    const line = find(".bos-lab-best");
    line.setAttribute("y1", curveY(shown.best).toFixed(2));
    line.setAttribute("y2", curveY(shown.best).toFixed(2));
    const label = find(".bos-lab-best-label");
    label.style.setProperty("--best", shown.best / CURVE_TOP);
    label.textContent = fill(copy().lab.bestLine, number(shown.best, 1));
    const plotArea = chart.querySelector('[data-row="sun"]');
    chart.addEventListener("pointermove", (event) => {
      const box = plotArea.getBoundingClientRect();
      const hour = Math.floor(
        ((event.clientX - box.left) / box.width) * plant.hours,
      );
      read(hour >= 0 && hour < plant.hours ? hour : null);
    });
    chart.addEventListener("pointerleave", () => read(null));
    chart.addEventListener("blur", () => read(null, { spoken: true }));
    chart.addEventListener("keydown", (event) => {
      const last = plant.hours - 1;
      const moves = {
        ArrowRight: cursor === null ? 0 : Math.min(last, cursor + 1),
        ArrowLeft: cursor === null ? last : Math.max(0, cursor - 1),
        Home: 0,
        End: last,
      };
      if (event.key in moves) {
        event.preventDefault();
        read(moves[event.key], { spoken: true });
      } else if (event.key === "Escape" && cursor !== null) {
        event.preventDefault();
        event.stopPropagation();
        read(null, { spoken: true });
      }
    });
    find(".bos-lab-actions").addEventListener("click", (event) => {
      const action =
        event.target.closest("[data-lab-action]")?.dataset.labAction;
      if (action === "reset") reset();
      else if (action === "toggle") timer === null ? start() : pause();
    });
    paint();
  }

  return { mount, start, pause, status, frames: LAB_FRAMES };
}
