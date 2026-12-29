// A small, real search engine over the portfolio's own words. It ranks sentences with BM25: a word counts
// for more when few sentences use it. Both languages are indexed, so a question in one finds the other.
// No AI model runs here, and nothing is written for the visitor: every answer is a sentence from content.js.
import { certifications, education, experience, projects, publications, skills } from "../content.js";

const both = (v) => (typeof v === "string" ? { en: v, fr: v } : v);
const join = (sep, ...parts) => Object.fromEntries(["en", "fr"].map((l) => [l, parts.map((p) => both(p)[l]).filter(Boolean).join(sep)]));
const tidy = (v) => Object.fromEntries(Object.entries(both(v)).map(([l, s]) => [l, s.replace(" || ", l === "fr" ? " et " : " and ")]));

// Words a visitor may use that the files do not. They count for less than a word that is really there.
const RELATED = [
  [["job", "work", "company", "employer", "career", "experience", "travail", "emploi", "poste", "entreprise", "carriere", "metier", "now", "currently", "today", "actuellement"], "#job"],
  [["study", "studied", "school", "university", "diploma", "education", "graduate", "etude", "etudie", "ecole", "universite", "formation", "diplome", "degree"], "#degree"],
  [["contact", "email", "mail", "reach", "hire", "hiring", "recruit", "write", "talk", "call", "phone", "linkedin", "joindre", "recruter", "embaucher", "ecrire", "appeler", "telephone", "contacter"], "#contact"],
  [["test", "tested", "testing", "check", "measure", "accuracy", "reliable", "trust", "tester", "verifier", "mesurer", "fiable", "fiabilite", "confiance", "quality", "qualite"], "evaluation"],
  [["chatbot", "bot", "copilot", "gpt", "assistant"], "assistant"],
  [["genai", "generative", "llm", "llms"], "llm"],
  [["cloud"], "azure"],
  [["cloud"], "aws"],
  [["production", "deploy", "deployed", "deployment", "ship", "deployer", "deploiement"], "mlops"],
  [["research", "paper", "thesis", "phd", "published", "article", "recherche", "these", "doctorat", "publie", "publication", "academic", "r&d"], "#paper"],
  [["picture", "photo", "vision", "video", "image"], "image"],
  [["predict", "prediction", "forecast", "predire", "prevoir", "prevision"], "forecasting"],
  [["text", "language", "nlp", "texte", "langage"], "nlp"],
  [["energy", "energie"], "electricity"],
  [["customer", "client", "telecom"], "churn"],
  [["facebook", "scraping", "scrape", "crawler"], "extraction"],
  [["abroad", "america", "american", "usa", "etranger", "amerique"], "seattle"],
  [["factory", "industry", "usine", "industrie"], "manufacturing"],
];
const STOP = new Set(
  "a an and are as at be been by can could did do does for from had has have he her him his how i in into is it its me my of on or our she so than that the their them then they this to us use used using was we were what when where which who whom why will with would you your about any ever some tell show know give please mohamed ballouch au aux avec avez avoir ce ces cette comment dans de des du elle en es est et etes eu il ils je la le les leur lui ma mais mes moi mon ne nous on ou par pas pour pourquoi quand que quel quelle quelles quels qui quoi sa se ses son sont sur ta te tes toi ton tu un une vos votre vous y fait faites etait parlez dites many much long year years an ans annee annees combien deja n l d s c j m t qu".split(" "),
);

const plain = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/g, "oe");
// "evaluated", "evaluation" and "évaluer" should all meet
const SUFFIX = /(?:i[sz](?:ations?|e[ds]?|er|ing)|at(?:e[ds]?|ing|ions?|ors?)|ements?|ments?|ations?|ateurs?|ators?|itions?|ings?|ives?|ions?|eurs?|euses?|ites?|ies|ied|ees?|ers?|ors?|ez|ed|es|al|e|s|y)$/;
export const stem = (word) => {
  const w = plain(word);
  if (w.length < 5 || /\d/.test(w)) return w.length > 3 ? w.replace(/s$/, "") : w;
  if (/^certifi/.test(w)) return "certif";
  const cut = w.replace(SUFFIX, "");
  // a long ending may only come off a long word: "réalisation" is not "real"
  return cut.length >= (w.length - cut.length > 3 ? 5 : 4) ? cut : w.replace(/s$/, "");
};
const WORD = /[\p{L}\p{N}]+(?:&[\p{L}\p{N}]+)*/gu;
const words = (s) => (s.match(WORD) ?? []).map((w) => ({ raw: w, stem: stem(w) }));
const key = (to) => (to[0] === "#" ? to : stem(to)); // "#job" is a mark on a sentence, not a word in it

// Every sentence, with the door it belongs to. No door: the page below holds it.
export function passages() {
  const out = [];
  const add = (spot, text, extra = {}) => out.push({ spot, text: tidy(text), tags: "", about: [], boost: 1, ...extra });
  for (const p of projects) {
    add(p.id, p.summary, { tags: Object.values(p.title).join(" ") });
    for (const d of p.details) add(p.id, d);
    add(p.id, join(", ", p.context, p.year.replace(/–$/, "")), { boost: 0.7 });
    add(p.id, p.tech.join(", "), { boost: 0.9 });
  }
  for (const e of experience) {
    add(e.company, join(", ", tidy(e.role), e.dates, e.location), { tags: e.company, about: ["#job"], boost: e === experience[0] ? 1.3 : 1.1 });
    for (const b of e.bullets) add(e.company, b, { tags: e.company });
  }
  const [phd, ...studies] = education;
  add("lab", join(", ", phd.title, phd.school, phd.dates), { tags: "phd", about: ["#degree", "#paper"], boost: 1.15 });
  for (const p of publications) add("lab", `${p.title}, ${p.year}`, { tags: "publication", about: ["#paper"], url: p.url });
  for (const s of studies) add("inpt", join(", ", s.title, s.school, s.dates), { about: ["#degree"], boost: 1.2 });
  add("phone", { en: "Write to me at ballouch.mo@gmail.com, or find me on LinkedIn and GitHub.", fr: "Écrivez-moi à ballouch.mo@gmail.com, ou retrouvez-moi sur LinkedIn et GitHub." }, { about: ["#contact"] });
  for (const s of skills) add(null, join(": ", s.title, s.items.join(", ")), { boost: 0.9, anchor: "skills" });
  for (const c of certifications) add(null, c, { tags: "certified", anchor: "research", boost: /^Microsoft/.test(c) ? 1.2 : 1 });
  return out;
}

const K = 1.3;
const B = 0.6;

// is b one slip away from a: a letter missing, extra, wrong or swapped with its neighbour?
export function slip(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i);
  const y = b.slice(i);
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

export function makeSearch(list = passages()) {
  const docs = list.map((p) => {
    // a word that stands in both languages is still one word
    const count = new Map();
    for (const l of new Set(Object.values(p.text))) {
      const here = new Map();
      for (const { stem: s } of words(l)) here.set(s, (here.get(s) ?? 0) + 1);
      for (const [s, n] of here) count.set(s, Math.max(count.get(s) ?? 0, n));
    }
    for (const { stem: s } of words(p.tags)) count.set(s, (count.get(s) ?? 0) + 1);
    for (const a of p.about) count.set(a, 1);
    return { ...p, count, size: words(p.text.en).length };
  });
  const average = docs.reduce((s, d) => s + d.size, 0) / docs.length;
  const seen = new Map();
  for (const d of docs) for (const s of d.count.keys()) seen.set(s, (seen.get(s) ?? 0) + 1);
  const rare = (s) => Math.log(1 + (docs.length - seen.get(s) + 0.5) / (seen.get(s) + 0.5));
  const vocabulary = [...seen.keys()].filter((s) => s[0] !== "#");
  const related = new Map();
  for (const [from, to] of RELATED) for (const f of from) related.set(stem(f), [...(related.get(stem(f)) ?? []), key(to)]);

  // what the question is really looking for: [{ word, terms: [[stem, weight]], how }]
  function read(question, typing = false) {
    const all = words(question);
    const out = [];
    all.forEach(({ raw, stem: s }, i) => {
      if (STOP.has(plain(raw)) || (plain(raw).length < 2 && !/\d/.test(raw)) || out.some((o) => o.stem === s)) return;
      const terms = new Map();
      if (seen.has(s)) terms.set(s, 1);
      for (const t of related.get(s) ?? []) if (seen.has(t) && !terms.has(t)) terms.set(t, 0.55);
      let how = terms.size ? (seen.has(s) ? "" : "near") : "none";
      const last = typing && i === all.length - 1 && /[\p{L}\p{N}]$/u.test(question);
      const p = plain(raw);
      if (!terms.size && p.length > 2) {
        // still being typed, or typed with a slip
        const begins = vocabulary.filter((v) => v.startsWith(p)).slice(0, 6);
        const slips = p.length > 4 ? vocabulary.filter((v) => v.length > 3 && (slip(s, v) || slip(p, v))).slice(0, 3) : [];
        for (const v of last && begins.length ? begins : slips.length ? slips : p.length > 3 ? begins : []) terms.set(v, 0.7);
        if (terms.size) how = "near";
        else for (const [k, to] of related) if (slip(s, k) && s.length > 4) for (const t of to) if (seen.has(t)) terms.set(t, (how = "near") && 0.5);
      }
      out.push({ word: raw, stem: s, how, terms: [...terms] });
    });
    return out;
  }

  // the doors in order of merit, each with its best sentence
  function ask(question, { typing = false, max = 3 } = {}) {
    const asked = read(question, typing);
    const weight = new Map();
    const hits = docs
      .map((d) => {
        let score = 0;
        const found = new Set();
        let met = 0;
        for (const a of asked) {
          let best = 0;
          for (const [t, w] of a.terms) {
            const n = d.count.get(t);
            if (!n) continue;
            const s = w * rare(t) * ((n * (K + 1)) / (n + K * (1 - B + (B * d.size) / average)));
            found.add(t);
            best = Math.max(best, s);
          }
          if (best) met++;
          score += best;
          weight.set(a.word, Math.max(weight.get(a.word) ?? 0, best));
        }
        // a sentence that meets the whole question beats one that repeats a single word
        score *= asked.length ? 0.55 + (0.45 * met) / asked.length : 0;
        return { ...d, score: score * d.boost, found };
      })
      .filter((d) => d.score > 0)
      .sort((a, b) => b.score - a.score);
    const doors = new Map();
    for (const h of hits) {
      const k = h.spot ?? h.anchor;
      const door = doors.get(k);
      if (!door) doors.set(k, { spot: h.spot, anchor: h.anchor, url: h.url, text: h.text, found: h.found, score: h.score, more: 0 });
      else if (door.more++ < 2) door.score += h.score * 0.12;
    }
    const answers = [...doors.values()].sort((a, b) => b.score - a.score);
    const top = answers[0]?.score ?? 0;
    return {
      asked: asked.map((a) => ({ word: a.word, how: weight.get(a.word) ? a.how : "none", weight: weight.get(a.word) ?? 0 })),
      total: answers.length,
      answers: answers.filter((a) => a.score > top * 0.25).slice(0, max).map((a) => ({ ...a, share: a.score / top })),
    };
  }
  return { ask, read, size: docs.length };
}

// the sentence in pieces, with the words that were found marked: [[text, isFound]]
export function pieces(text, found) {
  const out = [];
  let at = 0;
  for (const m of text.matchAll(WORD)) {
    if (!found.has(stem(m[0]))) continue;
    if (m.index > at) out.push([text.slice(at, m.index), false]);
    out.push([m[0], true]);
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push([text.slice(at), false]);
  return out;
}
