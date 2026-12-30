// The words inside every case file. All facts come from content.js.
import { education, experience, projects, publications } from "../content.js";
import { escapeHTML as esc, localized } from "../views.js";

const words = {
  en: {
    open: "Case open",
    closed: "Case closed",
    since: "since",
    to: "to",
    and: "and",
    did: "What I built",
    tools: "Tools",
    research: "Research",
    contact: "What are you building?",
    write: "Write to me at",
    find: "You can also find me on",
  },
  fr: {
    open: "Affaire en cours",
    closed: "Affaire classée",
    since: "depuis",
    to: "à",
    and: "et",
    did: "Ma contribution",
    tools: "Outils",
    research: "Recherche",
    contact: "Que construisez-vous ?",
    write: "Écrivez-moi à",
    find: "Vous pouvez aussi me retrouver sur",
  },
};

export const projectTitle = (id, lang) => localized(projects.find((p) => p.id === id).title, lang);
export const isOpen = (project) => project.year.endsWith("–");

// "DXC Technology · Insurance sector" reads "DXC Technology, insurance sector" in a sentence.
function where(project, lang) {
  const w = words[lang];
  const place = localized(project.context, lang).replace(/ · (\w)(\w*)/, (_, first, rest) => `, ${/^icrosoft/.test(rest) ? first : first.toLowerCase()}${rest}`);
  const years = isOpen(project) ? `${w.since} ${project.year.slice(0, 4)}` : project.year.replace("–", ` ${w.to} `);
  return [place, years].filter(Boolean).join(", ");
}

// shared(tool) says whether the tool should lead to the evidence board
export function caseHTML(project, lang, shared = () => false, note = "") {
  const w = words[lang];
  const t = (value) => esc(localized(value, lang));
  return `<h2>${t(project.title)}</h2>
<p class="where">${esc(where(project, lang))}</p>
<p class="stamp${isOpen(project) ? " open" : ""}">${isOpen(project) ? w.open : w.closed}</p>
<p>${t(project.summary)}</p>
<h3>${w.did}</h3>
<ul>${project.details.map((d) => `<li>${t(d)}</li>`).join("")}</ul>
<h3>${w.tools}</h3>
<p class="tools">${project.tech.map((tool) => `<span>${shared(tool) ? `<button type="button" data-tool="${esc(tool)}">${esc(tool)}</button>` : esc(tool)}</span>`).join("")}</p>${project.tech.some(shared) ? `<p class="note">${esc(note)}</p>` : ""}`;
}

export function jobHTML(company, lang) {
  const job = experience.find((e) => e.company === company);
  const t = (value) => esc(localized(value, lang).replace(" || ", ` ${words[lang].and} `));
  return `<h2>${esc(job.company)}</h2>
<p class="where">${t(job.role)}, ${t(job.dates)}, ${t(job.location)}</p>
<ul>${job.bullets.map((b) => `<li>${t(b)}</li>`).join("")}</ul>`;
}

const [phd, ...studies] = education;

export function schoolHTML(lang) {
  return `<h2>${esc(studies[0].school)}</h2>
<ul>${studies.map((e) => `<li><b>${esc(localized(e.title, lang))}</b><br>${esc(e.school)}, ${esc(e.dates)}</li>`).join("")}</ul>`;
}

export function researchHTML(lang) {
  return `<h2>${words[lang].research}</h2>
<p>${esc(localized(phd.title, lang))}, ${esc(phd.school)}, ${esc(phd.dates)}.</p>
<ul>${publications.map((p) => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a><br>${esc(p.venue)}, ${p.year}</li>`).join("")}</ul>`;
}

// one thing I did there, for the tram that stops outside
export function stopLine(id, lang) {
  const job = experience.find((e) => e.company === id);
  if (job) return localized(job.bullets[id === "3W Media" || id === "BlackStone Eit" ? 1 : 0], lang);
  if (id === "inpt") return `${localized(studies[1].title, lang)}, ${studies[1].school}, ${studies[1].dates}`;
  return `${publications[0].title}, ${publications[0].year}`;
}

export function contactHTML(lang, title = words[lang].contact) {
  const w = words[lang];
  return `<h2>${esc(title)}</h2>
<p>${w.write} <a href="mailto:ballouch.mo@gmail.com">ballouch.mo@gmail.com</a>.</p>
<p>${w.find} <a href="https://linkedin.com/in/mohamed-ballouch" target="_blank" rel="noopener noreferrer">LinkedIn</a> ${w.and} <a href="https://github.com/Mohamedballouch" target="_blank" rel="noopener noreferrer">GitHub</a>.</p>`;
}
