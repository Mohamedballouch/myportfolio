// The words of the game itself. The opening title and line are shared with the page.
import { copy } from "../translations.js";

export const words = {
  en: {
    dark: { title: copy.en.heroTitle, intro: copy.en.heroIntro, button: "Turn the lights on" },
    lit: {
      title: "The lights are on.",
      intro: "Eight of my projects, in plain view. Pick any of them up.",
      button: "Turn the lights off",
    },
    found: (n) => (n === 8 ? "All eight found" : `${n} of 8 found`),
    card: "Case file",
    keepLooking: "Keep looking",
    putDown: "Put it down",
    breaker: "Throw the breaker",
    write: "Write to me",
  },
  fr: {
    dark: { title: copy.fr.heroTitle, intro: copy.fr.heroIntro, button: "Allumer la lumière" },
    lit: {
      title: "La lumière est revenue.",
      intro: "Huit de mes projets, bien en vue. Prenez celui que vous voulez.",
      button: "Éteindre la lumière",
    },
    found: (n) => (n === 8 ? "Les huit sont trouvés" : `${n} sur 8 trouvé${n > 1 ? "s" : ""}`),
    card: "Dossier",
    keepLooking: "Continuer à chercher",
    putDown: "Reposer",
    breaker: "Remettre le courant",
    write: "M’écrire",
  },
};
