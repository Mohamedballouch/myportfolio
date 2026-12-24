// The computer's read-only disk: the portfolio's canonical content laid out as
// plain-text files. The terminal lists and prints them, and `ask` quotes them,
// so nothing can appear on screen that is not in content.js or the copy files.
import {
  projects,
  experience,
  skills,
  publications,
  education,
  certifications,
  contact,
} from "./content.js";
import { copy } from "./translations.js";
import { desktopCopy } from "./computer-copy.js";
import { localized } from "./views.js";

export const FOLDERS = ["/", "/work", "/experience", "/research", "/lab"];

const slug = (value) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Words a visitor might use for a whole category, in both languages. They only
// steer the search towards a file; they are never shown as an answer.
const HINTS = {
  about:
    "who bio profile person yourself based location live city country years languages speak spoken qui profil presentation ville pays habite annees langues parle parles",
  contact:
    "reach hire email mail message write linkedin github available contacter joindre embaucher recruter courriel ecrire disponible",
  skills: "skills tools stack technologies toolkit competences outils maitrise",
  education:
    "degree school university study studied studies diploma graduate graduated phd doctorate thesis engineer formation diplome ecole universite etudes etudie doctorat these ingenieur",
  certifications: "certified certificate certifie certificat",
  work: "project projects built build portfolio projet projets realisation realisations construit",
  experience:
    "experience job jobs work worked company employer role position career emploi poste entreprise employeur carriere parcours travaille",
  research:
    "research paper papers publication publications published article doi journal conference recherche articles publie revue",
  lab: "demo toy agent train simulation demonstration entrainer",
};

function paperNames() {
  const seen = new Map();
  return publications.map((paper) => {
    const count = seen.get(paper.year) ?? 0;
    seen.set(paper.year, count + 1);
    // A second paper in the same year becomes paper-2025b.txt, and so on.
    return `paper-${paper.year}${count ? String.fromCharCode(97 + count) : ""}.txt`;
  });
}

function build(language) {
  const page = copy[language],
    os = desktopCopy[language];
  const t = (value) => localized(value, language);
  const colon = language === "fr" ? " : " : ": ";
  const file = (path, lines, hints, open = null) => ({
    path,
    lines,
    hints,
    open,
  });
  const names = paperNames();
  return [
    file(
      "/about.txt",
      [
        "Mohamed Ballouch",
        os.heroIntro.replaceAll("\n", " "),
        page.profile,
        page.experienceIntro,
        os.intro,
        os.researchIntro,
        `${os.languagesLabel}${colon}${page.languages}`,
      ],
      HINTS.about,
      "about",
    ),
    file(
      "/contact.txt",
      [
        `Email${colon}${contact.email}`,
        `LinkedIn${colon}${contact.linkedin}`,
        `GitHub${colon}${contact.github}`,
      ],
      HINTS.contact,
      "contact",
    ),
    file(
      "/skills.txt",
      skills.map(
        (group) => `${t(group.title)}${colon}${group.items.join(", ")}`,
      ),
      HINTS.skills,
    ),
    file(
      "/education.txt",
      education.map(
        (item) => `${t(item.title)} — ${item.school} (${item.dates})`,
      ),
      HINTS.education,
    ),
    file("/certifications.txt", [...certifications], HINTS.certifications),
    ...projects.map((project) =>
      file(
        `/work/${project.id}.app`,
        [
          t(project.title),
          t(project.context),
          t(project.summary),
          ...project.details.map(t),
          `${page.stack}${colon}${project.tech.join(", ")}`,
        ],
        HINTS.work,
        project.id,
      ),
    ),
    ...experience.map((job) =>
      file(
        `/experience/${slug(job.company)}.txt`,
        [
          `${job.company} — ${t(job.role)}`,
          `${t(job.dates)} · ${t(job.location)}`,
          ...job.bullets.map(t),
        ],
        HINTS.experience,
      ),
    ),
    ...publications.map((paper, index) =>
      file(
        `/research/${names[index]}`,
        [paper.title, `${paper.venue} (${paper.year})`, paper.url],
        HINTS.research,
      ),
    ),
    file("/lab/microgrid.lab", [...os.lab.file], HINTS.lab, "lab"),
  ];
}

const cache = new Map();
export function files(language = "en") {
  const key = language === "fr" ? "fr" : "en";
  if (!cache.has(key)) cache.set(key, build(key));
  return cache.get(key);
}

export function findFile(path, language = "en") {
  return files(language).find((file) => file.path === path) ?? null;
}

const parentOf = (path) => path.slice(0, path.lastIndexOf("/")) || "/";
const nameOf = (path) => path.slice(path.lastIndexOf("/") + 1);

export function listFolder(path) {
  if (!FOLDERS.includes(path)) return null;
  return {
    folders: FOLDERS.filter(
      (folder) => folder !== "/" && parentOf(folder) === path,
    ).map(nameOf),
    files: files("en")
      .filter((file) => parentOf(file.path) === path)
      .map((file) => nameOf(file.path)),
  };
}
