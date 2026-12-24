// `ask`: a small search engine over the portfolio's own files. It ranks lines
// with BM25 and quotes them with their source. It never writes a sentence of
// its own, so when nothing matches it returns nothing.
import { files } from "./files.js";

const ENGLISH =
  "a an the and or of to in on at for with by from about into over is are was were be been am do does did done you your yours i me my mine he his him she her we our they their it its this that these those there here what which who whom whose where when why how tell show give list can could would should will shall may might must have has had having any some all more most much many very also just so than then if but not no yes please like know knows use uses used using get got make made thing things something anything";
const FRENCH =
  "le la les un une des du de et ou au aux en dans sur sous pour par avec chez sans vers est es sont suis ete etre etes as avez ai ont avons a tu vous te ton ta tes votre vos il elle ils elles son sa ses je me mon ma mes nous notre nos que qui quoi quel quelle quels quelles ou quand comment pourquoi ce cet cette ces cela ca ne pas plus moins tres aussi si mais non oui svp fait faire fais peux peut pouvez connais connaissez sais savez aime aimes dis dites montre montrez quelque chose";
const stopwords = (language) => {
  const list = new Set(`${ENGLISH} ${FRENCH}`.split(" "));
  if (language === "fr") list.delete("these"); // « thèse » once accents are folded
  return list;
};

// Spellings a visitor may use for a term the portfolio writes differently.
const ALIASES = {
  k8s: ["kubernetes"],
  genai: ["generative", "ai"],
  llms: ["llm"],
  rl: ["reinforcement", "learning"],
  ml: ["machine", "learning"],
  thesis: ["phd"],
  doctorate: ["phd"],
  mail: ["email"],
  // French questions about work that is published under English titles.
  these: ["these", "doctorant"],
  renforcement: ["renforcement", "reinforcement"],
  apprentissage: ["apprentissage", "learning"],
};

const singular = (word) =>
  word.length > 3 && word.endsWith("s") && !word.endsWith("ss")
    ? word.slice(0, -1)
    : word;

function words(text, stop, aliases = false) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 2 && !stop.has(word))
    .flatMap((word) => (aliases && ALIASES[word]) || [word])
    .map(singular)
    .filter((word) => !stop.has(word));
}

// How well a question word matches a file word: exact, or one extends the
// other ("forecast" / "forecasting") when both are long enough to be safe.
const affinity = (asked, written) =>
  asked === written
    ? 1
    : asked.length >= 5 &&
        written.length >= 5 &&
        (asked.startsWith(written) || written.startsWith(asked))
      ? 0.75
      : 0;

const rarity = (total, containing) =>
  Math.log(1 + (total - containing + 0.5) / (containing + 0.5));

function buildIndex(language) {
  const stop = stopwords(language);
  const documents = files(language).map((file) => {
    const name = file.path
      .slice(file.path.lastIndexOf("/") + 1)
      .replace(/\.[a-z]+$/, "");
    return {
      file,
      name: new Set(words(name, stop)),
      hints: new Set(words(file.hints, stop)),
      lines: file.lines.map((text) => {
        const counts = new Map();
        for (const word of words(text, stop))
          counts.set(word, (counts.get(word) ?? 0) + 1);
        return {
          text,
          counts,
          length: [...counts.values()].reduce((a, b) => a + b, 0),
        };
      }),
    };
  });
  const lines = documents.flatMap((document) => document.lines);
  const inLines = new Map(),
    inNames = new Map(),
    inHints = new Map();
  const count = (map, word) => map.set(word, (map.get(word) ?? 0) + 1);
  for (const line of lines)
    for (const word of line.counts.keys()) count(inLines, word);
  for (const document of documents) {
    for (const word of document.name) count(inNames, word);
    for (const word of document.hints) count(inHints, word);
  }
  return {
    stop,
    documents,
    lineCount: lines.length,
    averageLength:
      lines.reduce((sum, line) => sum + line.length, 0) / lines.length,
    inLines,
    inNames,
    inHints,
  };
}

const indexes = new Map();
const indexFor = (language) => {
  if (!indexes.has(language)) indexes.set(language, buildIndex(language));
  return indexes.get(language);
};

const SATURATION = 1.2, // BM25 k1
  LENGTH_WEIGHT = 0.5, // BM25 b: lines are short, so normalise gently
  NAME_WEIGHT = 1.5,
  HINT_WEIGHT = 1,
  MAX_SOURCES = 3,
  MAX_LINES = 3,
  KEEP_ABOVE = 0.4; // drop sources far weaker than the best one

function lineScore(index, line, asked) {
  let score = 0;
  for (const word of asked) {
    let best = 0;
    for (const [written, frequency] of line.counts) {
      const match = affinity(word, written);
      if (!match) continue;
      const weight =
        (frequency * (SATURATION + 1)) /
        (frequency +
          SATURATION *
            (1 -
              LENGTH_WEIGHT +
              (LENGTH_WEIGHT * line.length) / index.averageLength));
      best = Math.max(
        best,
        match * rarity(index.lineCount, index.inLines.get(written)) * weight,
      );
    }
    score += best;
  }
  return score;
}

function labelScore(index, labels, seenIn, asked) {
  let score = 0;
  for (const word of asked) {
    let best = 0;
    for (const written of labels)
      best = Math.max(
        best,
        affinity(word, written) *
          rarity(index.documents.length, seenIn.get(written)),
      );
    score += best;
  }
  return score;
}

export function ask(question, language = "en") {
  const index = indexFor(language === "fr" ? "fr" : "en");
  const asked = [...new Set(words(String(question ?? ""), index.stop, true))];
  if (!asked.length) return { sources: [] };
  const ranked = index.documents
    .map((document) => {
      const named =
        NAME_WEIGHT * labelScore(index, document.name, index.inNames, asked);
      const hinted =
        HINT_WEIGHT * labelScore(index, document.hints, index.inHints, asked);
      const lines = document.lines.map((line, position) => ({
        position,
        text: line.text,
        score: lineScore(index, line, asked),
      }));
      const matching = lines.filter((line) => line.score > 0);
      // A question that names the file ("DXC", "churn") or only its category
      // ("study") is about the whole file: quote it from the top. Otherwise
      // quote just the lines that matched.
      const pool = named > 0 || !matching.length ? lines : matching;
      const quoted = [...pool]
        .sort((a, b) => b.score - a.score || a.position - b.position)
        .slice(0, MAX_LINES)
        .sort((a, b) => a.position - b.position);
      return {
        path: document.file.path,
        score: named + hinted + Math.max(0, ...lines.map((line) => line.score)),
        lines: quoted.map((line) => line.text),
        more: document.lines.length - quoted.length,
      };
    })
    .filter((source) => source.score > 0)
    .sort((a, b) => b.score - a.score);
  const best = ranked[0]?.score ?? 0;
  return {
    sources: ranked
      .filter((source) => source.score >= best * KEEP_ABOVE)
      .slice(0, MAX_SOURCES)
      .map(({ path, lines, more }) => ({ path, lines, more })),
  };
}
