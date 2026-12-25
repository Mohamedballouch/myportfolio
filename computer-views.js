import { projects, experience, publications } from "./content.js";
import { escapeHTML as esc, localized } from "./views.js";
import { desktopCopy } from "./computer-copy.js";
import { terminalCopy } from "./terminal-copy.js";
import { DIRECTORY_SIZE } from "./computer-state.js";
import { plant, CURVE_TOP } from "./lab-state.js";

export const featuredDisks = ["agents", "insurance-rag", "chart"];
// The papers the lab is a miniature of: the ones about reinforcement learning.
export const labPapers = publications.filter((paper) =>
  /reinforcement learning/i.test(paper.title),
);

// The terminal's frame. terminal-ui.js fills the log and handles typing.
function terminalWindow(lang) {
  const ui = terminalCopy[lang];
  return {
    title: "terminal",
    html: `<h2 id="os-window-heading" tabindex="-1" class="bos-hidden-heading">${esc(desktopCopy[lang].terminal)}</h2>
      <div class="bos-term">
        <div class="bos-term-log" role="log" aria-live="polite" aria-label="${esc(ui.logLabel)}" tabindex="0"></div>
        <form class="bos-term-form" novalidate>
          <span class="bos-term-prompt" aria-hidden="true">/ $</span>
          <input class="bos-term-input" type="text" aria-label="${esc(ui.inputLabel)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" />
        </form>
        <div class="bos-term-try"><span>${esc(ui.tryLabel)}</span>${ui.suggestions
          .map(
            (command) =>
              `<button type="button" data-term-run="${esc(command)}">${esc(command)}</button>`,
          )
          .join("")}</div>
      </div>`,
  };
}

// The lab's frame: one cell per hour in each row. lab.js paints the cells and
// figures from the live training run; only the sun row is fixed.
function labWindow(lang, heading, label) {
  const ui = desktopCopy[lang].lab;
  const hours = plant.sun.map((_, hour) => hour);
  const brightest = Math.max(...plant.sun);
  const cheapest = Math.min(...plant.price);
  const peak = hours.filter((hour) => plant.price[hour] > cheapest);
  const row = (name, level = () => 0) =>
    `<div class="bos-lab-row"><span class="bos-lab-name">${esc(ui.rows[name])}</span><div class="bos-lab-cells" data-row="${name}">${hours
      .map(
        (hour) =>
          `<i data-cell="${name}" style="--level:${level(hour).toFixed(3)}"></i>`,
      )
      .join("")}</div></div>`;
  const tick = (at, text) =>
    `<b style="--at:${at.toFixed(3)}">${esc(text)}</b>`;
  return {
    title: "microgrid.lab",
    html: `${label(ui.label)}${heading(ui.title)}
      <div class="bos-lab">
        <div class="bos-lab-day">
          <p class="bos-lab-caption">${esc(ui.chart)}</p>
          <div class="bos-lab-chart" tabindex="0" role="group" aria-label="${esc(ui.chart)}. ${esc(ui.explore)}">
            <div class="bos-lab-peak" aria-hidden="true" style="--from:${peak[0]};--span:${peak.length};--hours:${hours.length}"><span>${esc(ui.peak)}</span></div>
            ${row("sun", (hour) => plant.sun[hour] / brightest)}${row("machine")}${row("battery")}${row("bill")}
            <div class="bos-lab-axis" aria-hidden="true"><span></span><div>${[
              0, 6, 12, 18,
            ]
              .map((hour) =>
                tick(hour / hours.length, String(hour).padStart(2, "0")),
              )
              .join("")}</div></div>
          </div>
          <p class="bos-lab-readout"></p>
          <span class="bos-lab-spoken" aria-live="polite"></span>
          <p class="bos-lab-note">${esc(ui.note)} ${esc(ui.papers)} ${labPapers
            .map(
              (paper, index) =>
                `<a class="bos-screen-link" href="${esc(paper.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(paper.title)}">[${index + 1}] ${esc(paper.year)} ↗</a>`,
            )
            .join(" ")}</p>
        </div>
        <div class="bos-lab-progress">
          <dl class="bos-lab-figures">${["day", "bill", "office", "best"]
            .map(
              (name) =>
                `<div data-figure="${name}"><dt>${esc(ui.figures[name])}</dt><dd>–</dd></div>`,
            )
            .join("")}</dl>
          <p class="bos-lab-caption">${esc(ui.curve)}</p>
          <div class="bos-lab-curve" role="img" aria-label="${esc(ui.curve)}">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line class="bos-lab-best" x1="0" x2="100" y1="0" y2="0"/><polyline class="bos-lab-line" points=""/></svg>
            <span class="bos-lab-best-label"></span>
            <span class="bos-lab-dot" aria-hidden="true"></span>
            <span class="bos-lab-scale" aria-hidden="true"><b>${CURVE_TOP}</b><b>0</b></span>
          </div>
          <div class="bos-lab-years" aria-hidden="true"><div>${[
            1, 10, 25, 50, 100,
          ]
            .map((years) => tick(Math.sqrt(years / 100), String(years)))
            .join("")}</div><span>${esc(ui.years)}</span></div>
          <div class="bos-lab-actions"><button type="button" class="bos-screen-button" data-lab-action="toggle">${esc(ui.start)}</button><button type="button" class="bos-screen-link bos-back" data-lab-action="reset">${esc(ui.reset)}</button></div>
        </div>
      </div>`,
  };
}

export function desktopWindow(state, language = "en") {
  const lang = language === "fr" ? "fr" : "en",
    ui = desktopCopy[lang];
  const t = (value) => esc(localized(value, lang));
  const heading = (value) =>
    `<h2 id="os-window-heading" tabindex="-1">${esc(value).replaceAll("\n", "<br>")}</h2>`;
  const project = projects.find((p) => p.id === state.view);
  const label = (value) => `<span class="bos-small">${esc(value)}</span>`;
  if (project)
    return {
      title: `${project.id}.app`,
      html: `${label(localized(project.context, lang))}${heading(localized(project.title, lang))}
      <div class="bos-case-tabs" role="group" aria-label="${esc(ui.fullCase)}">
        ${["overview", "toolkit"].map((tab) => `<button type="button" data-os-tab="${tab}" aria-pressed="${state.tab === tab}">${esc(ui[tab])}</button>`).join("")}
      </div>
      ${state.tab === "toolkit" ? `<p>${project.tech.map(esc).join(" · ")}</p>` : `<p>${t(project.summary)}</p>`}
      <div class="bos-case-actions"><button type="button" class="bos-screen-button" data-project="${esc(project.id)}">${esc(ui.fullCase)}</button>
      <button type="button" class="bos-screen-link bos-back" data-open="work">${esc(ui.allDisks)}</button></div>`,
    };
  if (state.view === "work") {
    const pages = Math.ceil(projects.length / DIRECTORY_SIZE);
    const page = Math.max(0, Math.min(pages - 1, state.page));
    return {
      title: "work / directory",
      html: `${label(ui.selected + " · " + projects.length + " " + ui.projects)}${heading(ui.workTitle)}
      <div class="bos-list">${projects
        .slice(page * DIRECTORY_SIZE, (page + 1) * DIRECTORY_SIZE)
        .map(
          (p) =>
            `<button type="button" data-os-project="${esc(p.id)}"><span>${t(p.title)}<small>${t(p.context)}</small></span><span aria-hidden="true">↗</span></button>`,
        )
        .join("")}</div>
      <div class="bos-pagination"><button type="button" data-os-page="${page - 1}" ${page === 0 ? "disabled" : ""}>${esc(ui.previous)}</button><span>${esc(ui.page)} ${page + 1} ${esc(ui.of)} ${pages}</span><button type="button" data-os-page="${page + 1}" ${page === pages - 1 ? "disabled" : ""}>${esc(ui.next)}</button></div>`,
    };
  }
  if (state.view === "about")
    return {
      title: "about.txt",
      html: `${label(ui.aboutLabel)}${heading(ui.aboutTitle)}<p>${esc(ui.aboutIntro)}</p><p class="bos-small">${experience.map((job) => esc(job.company)).join(" · ")}</p><a class="bos-screen-button" href="#experience">${esc(ui.fullExperience)}</a>`,
    };
  if (state.view === "research")
    return {
      title: "research / notes",
      html: `${label(ui.researchLabel)}${heading(ui.researchTitle)}<p>${esc(ui.researchIntro)}</p><div class="bos-papers">${publications.map((paper, i) => `<a class="bos-screen-link" href="${esc(paper.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(paper.title)}">[${i + 1}] ${esc(paper.year)} ↗</a>`).join(" ")}</div><div class="bos-case-actions"><a class="bos-screen-button" href="#research">${esc(ui.fullResearch)}</a><button type="button" class="bos-screen-link bos-back" data-open="lab">${esc(ui.watchLearn)}</button></div>`,
    };
  if (state.view === "terminal") return terminalWindow(lang);
  if (state.view === "lab") return labWindow(lang, heading, label);
  if (state.view === "contact")
    return {
      title: "contact.txt",
      html: `${label(ui.contactLabel)}${heading(ui.contactTitle)}<p><a class="bos-screen-link" href="mailto:ballouch.mo@gmail.com">ballouch.mo@gmail.com</a></p><p><a class="bos-screen-link" href="https://linkedin.com/in/mohamed-ballouch" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a> · <a class="bos-screen-link" href="https://github.com/Mohamedballouch" target="_blank" rel="noopener noreferrer">GitHub ↗</a></p>`,
    };
  const cursor = `<span class="bos-cursor" data-cursor="${esc(state.cursor)}" aria-hidden="true"></span>`;
  return {
    title: "hello.txt",
    html: `${label(ui.hello)}${heading(ui.welcome).replace("</h2>", `${cursor}</h2>`)}<p>${esc(ui.intro)}</p><div class="bos-case-actions"><button type="button" class="bos-screen-button" data-open="work">${esc(ui.openWork)}</button><button type="button" class="bos-screen-link bos-back" data-open="game">${esc(ui.playGame[state.cursor])}</button></div>`,
  };
}
