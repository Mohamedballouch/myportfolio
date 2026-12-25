// Everything the street says. Captions and districts follow the order in places.js.
import { copy } from "../translations.js";

export const words = {
  en: {
    captions: [
      [copy.en.heroTitle, copy.en.heroIntro],
      ["June to December 2020", "Data scientist and machine learning engineer at 3W Media."],
      [
        "December 2020 to December 2023",
        "Data scientist and ML engineer at BlackStone Eit, Seattle, working remotely.",
      ],
      [
        "My own projects",
        "Five windows, five projects: charts, churn, social data, topics and electricity.",
      ],
      [
        "January 2024 to January 2025",
        "Senior machine learning engineer at DXC Technology, for the insurance sector.",
      ],
      [
        "Since February 2025",
        "Generative AI consultant at Exakis Nelite. This case is still open.",
      ],
      [
        "And at night, research",
        "PhD candidate at INPT, with publications on learning and forecasting.",
      ],
      ["The rain has stopped.", "The phone is ringing. It’s for you."],
    ],
    districts: [
      ["2016", "INPT"],
      ["2020", "3W Media"],
      ["2020–23", "BlackStone Eit"],
      ["Projects", "my own projects"],
      ["2024", "DXC Technology"],
      ["2025–", "Exakis Nelite"],
      ["Lab", "the research lab"],
      ["Call", "the phone"],
    ],
    names: { inpt: "INPT, engineering school", lab: "The research lab", phone: "The phone" },
    signs: { workshop: "WORKSHOP", lab: "THE LAB" },
    departments: ["HR", "BUY", "SEA", "DIR"],
    enter: { case: "Open the case", job: "Look inside", study: "Look inside", phone: "Answer it" },
    walkLeft: "Walk left",
    walkRight: "Walk right",
    walkTo: (name) => `Walk to ${name}`,
    panel: "Case file",
    back: "Back to the street",
    next: "Next case",
    last: "To the phone",
    opened: (n) => (n === 8 ? "All 8 cases opened" : `${n} of 8 cases opened`),
    found: (n) => (n === 8 ? "All 8 tools found" : `${n} of 8 tools found`),
    jump: { key: "Space to jump", tap: "Tap to jump" },
    jumpFor: (tool) => `Jump for ${tool}`,
    used: (names) => (names.length > 1 ? `I used it in ${names.length} cases` : `I used it in: ${names[0]}`),
  },
  fr: {
    captions: [
      [copy.fr.heroTitle, copy.fr.heroIntro],
      [
        "De juin à décembre 2020",
        "Data scientist et ingénieur machine learning chez 3W Media.",
      ],
      [
        "De décembre 2020 à décembre 2023",
        "Data scientist et ingénieur ML chez BlackStone Eit, à Seattle, en télétravail.",
      ],
      [
        "Mes propres projets",
        "Cinq fenêtres, cinq projets : graphiques, départs de clients, données sociales, thèmes et électricité.",
      ],
      [
        "De janvier 2024 à janvier 2025",
        "Ingénieur machine learning senior chez DXC Technology, pour le secteur de l’assurance.",
      ],
      [
        "Depuis février 2025",
        "Consultant en IA générative chez Exakis Nelite. Cette affaire est toujours en cours.",
      ],
      [
        "Et la nuit, la recherche",
        "Doctorant à l’INPT, avec des publications sur l’apprentissage et la prévision.",
      ],
      ["La pluie a cessé.", "Le téléphone sonne. C’est pour vous."],
    ],
    districts: [
      ["2016", "INPT"],
      ["2020", "3W Media"],
      ["2020–23", "BlackStone Eit"],
      ["Projets", "mes propres projets"],
      ["2024", "DXC Technology"],
      ["2025–", "Exakis Nelite"],
      ["Labo", "le laboratoire de recherche"],
      ["Appel", "le téléphone"],
    ],
    names: { inpt: "INPT, école d’ingénieurs", lab: "Le laboratoire de recherche", phone: "Le téléphone" },
    signs: { workshop: "ATELIER", lab: "LE LABO" },
    departments: ["RH", "ACH", "MER", "DIR"],
    enter: { case: "Ouvrir le dossier", job: "Regarder", study: "Regarder", phone: "Décrocher" },
    walkLeft: "Marcher vers la gauche",
    walkRight: "Marcher vers la droite",
    walkTo: (name) => `Marcher jusqu’ici : ${name}`,
    panel: "Dossier",
    back: "Retour à la rue",
    next: "Dossier suivant",
    last: "Vers le téléphone",
    opened: (n) =>
      n === 8 ? "Les 8 dossiers sont ouverts" : `${n} ${n > 1 ? "dossiers ouverts" : "dossier ouvert"} sur 8`,
    found: (n) => (n === 8 ? "Les 8 outils sont trouvés" : `${n} ${n > 1 ? "outils trouvés" : "outil trouvé"} sur 8`),
    jump: { key: "Espace pour sauter", tap: "Touchez pour sauter" },
    jumpFor: (tool) => `Sauter pour attraper ${tool}`,
    used: (names) => (names.length > 1 ? `Je l’ai utilisé dans ${names.length} dossiers` : `Je l’ai utilisé dans : ${names[0]}`),
  },
};
