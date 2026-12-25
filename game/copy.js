// The conversation. Each problem: the project it leads to, what the client says, what I answer.
import { copy } from "../translations.js";

export const words = {
  en: {
    scene:
      "A detective’s office at night. Mohamed Ballouch, bearded, in a brown coat, tie and hat, sits behind a desk with a green lamp and a glass of mint tea. Rain falls behind the blinds.",
    plate: "Mohamed Ballouch, AI engineer",
    hello: copy.en.heroTitle,
    again: "What else is on your mind?",
    more: "I have another problem.",
    who: "Who are you?",
    whoAnswer:
      "Mohamed Ballouch, AI engineer in Casablanca. Six years on the job, nine certificates on that wall, and a PhD I haven’t closed yet.",
    take: "Will you take my case?",
    takeAnswer: "Write to me. Tell me what you’re building.",
    putBack: "Put it back",
    own: "Or say it in your own words",
    say: "Tell me",
    stays: "I only match words. Nothing is sent.",
    listening: "Go on. I’m listening.",
    heard: (list) => `You said ${list.map((x) => `“${x}”`).join(" and ")}.`,
    used: (list) => `I used ${list.join(" and ")} on this one.`,
    skill: (name, group) => `${name}? It’s in my kit, under “${group}”. What do you need done with it?`,
    none: "I have no case like that in these files. Write to me about it. I’ve put your words in the email for you.",
    problems: [
      [
        "insurance-rag",
        "Nobody can find anything in our documents.",
        "I worked that one in insurance, in 2024. Find the right passage first. Then answer. Then check the answer.",
      ],
      [
        "agents",
        "My teams answer the same questions all day.",
        "I’m on a case like that right now. HR, procurement, maritime safety: my agents answer them, and they cite their sources.",
      ],
      [
        "churn",
        "Our customers leave before we see it coming.",
        "They leave tracks. I went through more than 7,000 telecom customer records to learn what the tracks look like.",
      ],
      [
        "archive",
        "We have years of video and no way to search it.",
        "I made an archive like that searchable, video included. I built a knowledge assistant there too, so people could just ask.",
      ],
      [
        "chart",
        "Our reports are full of charts nobody reads.",
        "Slide one over. I built a system that looks at a chart and tells you what it says, in plain words.",
      ],
      [
        "bertopic",
        "We have thousands of texts. What do they say?",
        "Don’t read them one by one. Group them by meaning, and the themes walk out on their own.",
      ],
      [
        "electricity",
        "I need to know how much power we’ll use.",
        "Demand has habits. I trained models to learn them, for the short run and the long run.",
      ],
      [
        "social-data",
        "The data I need is scattered across Facebook.",
        "Then someone has to go and get it. I built a pipeline for that: posts, engagement, pictures, all filed.",
      ],
    ],
  },
  fr: {
    scene:
      "Un bureau de détective, la nuit. Mohamed Ballouch, barbu, en manteau brun, cravate et chapeau, est assis derrière un bureau avec une lampe verte et un verre de thé à la menthe. La pluie tombe derrière les stores.",
    plate: "Mohamed Ballouch, ingénieur IA",
    hello: copy.fr.heroTitle,
    again: "Et à part ça, qu’est-ce qui vous préoccupe ?",
    more: "J’ai un autre problème.",
    who: "Qui êtes-vous ?",
    whoAnswer:
      "Mohamed Ballouch, ingénieur IA à Casablanca. Six ans de métier, neuf certificats sur ce mur et une thèse que je n’ai pas encore bouclée.",
    take: "Vous prenez mon affaire ?",
    takeAnswer: "Écrivez-moi. Dites-moi ce que vous construisez.",
    putBack: "Le ranger",
    own: "Ou dites-le avec vos mots",
    say: "Racontez",
    stays: "Je compare des mots, rien n’est envoyé.",
    listening: "Allez-y, je vous écoute.",
    heard: (list) => `Vous avez dit ${list.map((x) => `« ${x} »`).join(" et ")}.`,
    used: (list) => `${list.join(" et ")} : je m’en suis servi pour celle-ci.`,
    skill: (name, group) => `${name} ? Je connais, c’est dans mes compétences « ${group} ». Que voulez-vous en faire ?`,
    none: "Je n’ai pas d’affaire de ce genre dans ces dossiers. Écrivez-moi pour m’en parler. J’ai déjà mis vos mots dans l’e-mail.",
    problems: [
      [
        "insurance-rag",
        "Personne ne retrouve rien dans nos documents.",
        "J’ai travaillé là-dessus dans l’assurance, en 2024. On trouve d’abord le bon passage. Ensuite, on répond. Puis on vérifie la réponse.",
      ],
      [
        "agents",
        "Mes équipes répondent toujours aux mêmes questions.",
        "Je suis sur une affaire de ce genre en ce moment. RH, achats, sécurité maritime : mes agents répondent, et ils citent leurs sources.",
      ],
      [
        "churn",
        "Nos clients partent sans qu’on le voie venir.",
        "Ils laissent des traces. J’ai parcouru plus de 7 000 dossiers de clients télécom pour apprendre à les reconnaître.",
      ],
      [
        "archive",
        "Des années de vidéos, et aucun moyen d’y chercher.",
        "J’ai déjà rendu une archive de ce genre consultable, vidéos comprises. J’y ai aussi créé un assistant : il suffit de poser la question.",
      ],
      [
        "chart",
        "Personne ne lit les graphiques de nos rapports.",
        "Faites-m’en passer un. J’ai construit un système qui regarde un graphique et vous dit ce qu’il raconte, en mots simples.",
      ],
      [
        "bertopic",
        "Nous avons des milliers de textes. Que disent-ils ?",
        "Ne les lisez pas un par un. Regroupez-les par sens, et les thèmes apparaissent d’eux-mêmes.",
      ],
      [
        "electricity",
        "Combien d’électricité allons-nous consommer ?",
        "La demande a ses habitudes. J’ai entraîné des modèles à les apprendre, à court et à long terme.",
      ],
      [
        "social-data",
        "Mes données sont éparpillées sur Facebook.",
        "Alors il faut aller les chercher. J’ai construit un pipeline pour ça : publications, engagement, images, tout est classé.",
      ],
    ],
  },
};
