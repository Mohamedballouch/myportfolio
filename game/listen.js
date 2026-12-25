// Finds the case that fits what a visitor typed. It compares words, in English and French,
// right here in the page: no AI, and nothing is sent anywhere.
import { projects, skills } from "../content.js";

const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’']/g, " ");

// Beginnings of words, and how much each one says. "=word" must match the whole word;
// a phrase with a space must appear as it is.
const CLUES = {
  "insurance-rag": "document:2.5 insur:3 assur:3 =rag:3 retriev:2 knowledge:2 connaissance:2 contract:2 contrat:2 =pdf:2 =pdfs:2 claim:2 sinistre:2 hallucinat:2.5 polic:1.5 wiki:2 intranet:2 procedure:2 file:1.5 fichier:1.5 dossier:1.5 find:1 search:1 cherch:1 trouv:1 retrouv:1 page:0.5",
  agents: "agent:3 chatbot:3 =bot:3 =bots:3 copilot:3 assistant:2.5 question:2 automat:2 workflow:2 procurement:2 maritime:2.5 =hr:2 =rh:2 human resources:2 ressources humaines:2 sharepoint:2.5 employ:1.5 achats:1.5 microsoft:1.5 repeat:1.5 repet:1.5 answer:1 repond:1 repons:1 team:1 equipe:1 support:1 task:1 tache:1 email:1 mail:1 same:0.5 meme:0.5",
  churn: "churn:3 attrition:3 retention:2.5 telecom:2 leav:1.5 =left:1.5 cancel:2 unsubscri:2 resili:2 desabonn:2.5 quitt:1.5 =part:1 partent:1.5 partir:1.5 depart:1 customer:1.5 client:1.5 subscriber:1.5 abonne:1.5 loyal:2 fidel:2 lose:1 losing:1 perd:1",
  archive: "video:3 archive:3 footage:3 film:2 recording:2 enregistrement:2 audio:1.5 media:1.5 mlops:2 deploy:2 deploie:2 production:1.5 search:0.5 cherch:0.5 years:0.5 annees:0.5",
  chart: "chart:3 graph:3 diagram:2.5 =plot:2 =plots:2 dashboard:2 tableau:1 tableaux:1.5 figure:1.5 report:1.5 rapport:1.5 slide:1.5 powerpoint:1.5 visual:1.5 image:1 read:0.5 lit:0.5",
  bertopic: "topic:3 theme:3 cluster:2.5 text:2 comment:2 review:2 feedback:2.5 survey:2.5 sondage:2.5 enquete:2 verbatim:2.5 =avis:2.5 opinion:2 tweet:2 article:1.5 message:1.5 categor:1.5 class:1 sentiment:1.5 retours:1.5 group:1 regroup:1 thousand:0.5 millier:0.5",
  electricity: "electric:3 energ:3 =power:2 consum:2 consomm:2 forecast:2.5 previsi:2.5 prevoir:2 predict:1.5 predire:1.5 demand:1.5 =grid:2 =kwh:3 =load:1.5 courant:2 time series:2.5 series temporelles:2.5 sales:0.5 ventes:0.5 future:1 futur:1",
  "social-data": "facebook:3 scrap:3 crawl:3 social:2 reseaux sociaux:2 instagram:2.5 linkedin:2 twitter:2 extract:2 extraction:0.5 collect:2 =post:1.5 =posts:1.5 publication:1.5 scatter:1.5 eparpill:1.5 website:1.5 web:1.5 engagement:1.5 data:0.5 donnee:0.5",
  take: "hire:2.5 hiring:2.5 recruit:2.5 recrut:2.5 embauch:2.5 freelance:2.5 price:2 pricing:2 =prix:2 tarif:2 =cost:2 budget:2 availab:2 disponib:2 contact:2 rendez:2 meeting:1.5 mission:1.5 work with you:2.5 travailler avec vous:2.5",
  who: "who are you:3 qui etes vous:3 qui es tu:3 your name:2 votre nom:2 =cv:2.5 diplom:2 certificat:2 =phd:2.5 doctor:2.5 background:2 parcours:2.5 =experience:2 yourself:2 sur vous:1.5",
};
const clues = Object.entries(CLUES).map(([id, text]) => [id, [...text.matchAll(/(\S.*?):([\d.]+)/g)].map(([, word, weight]) => [word, +weight])]);

const kit = skills.flatMap((group) => group.items.flatMap((item) => (item === "TensorFlow/Keras" ? item.split("/") : [item]).map((name) => ({ name, group: group.title }))));

// A tool named in one project only points to that project. So does a shared tool that the skills list leaves out.
for (const [id, list] of clues) {
  const tech = projects.find((p) => p.id === id)?.tech ?? [];
  for (const tool of tech) {
    const alone = projects.filter((p) => p.tech.includes(tool)).length === 1;
    if (alone || !kit.some(({ name }) => name === tool)) list.push([`${plain(tool)} `, 2, tool]);
  }
}

const ENOUGH = 2;

// → { id, heard, tool } for a case, "who" or "take"; { id: "skill", skill, group }; { id: "none" }; or null for nothing at all
export function listen(text) {
  const said = [...text.matchAll(/[\p{L}\p{N}+#]+/gu)].map(([word]) => ({ word, bare: plain(word) }));
  if (!said.length) return null;
  const line = ` ${plain(text).replace(/[^\p{L}\p{N}+#]+/gu, " ").trim()} `;
  let best = null;
  for (const [id, list] of clues) {
    let score = 0;
    const heard = [];
    for (const [clue, weight, tool] of list) {
      if (tool || clue.includes(" ")) {
        if (!line.includes(` ${clue.trim().replace(/[^\p{L}\p{N}+#]+/gu, " ")} `)) continue;
        score += weight;
        if (tool && !heard.some(([, word]) => plain(tool).includes(plain(word)))) heard.push([weight, tool, true]);
        continue;
      }
      const whole = clue[0] === "=";
      const hit = said.find(({ bare }) => (whole ? bare === clue.slice(1) : bare.startsWith(clue)));
      if (!hit) continue;
      score += weight;
      if (weight >= 1 && !heard.some(([, word]) => word === hit.word)) heard.push([weight, hit.word]);
    }
    if (score >= ENOUGH && score > (best?.score ?? 0)) best = { id, score, heard };
  }
  if (best) {
    const sure = best.heard.filter(([weight]) => weight >= 1.5);
    const heard = (sure.length ? sure : best.heard).sort((a, b) => b[0] - a[0]).slice(0, 2);
    // tool: only the name of a tool gave it away
    return { id: best.id, heard: heard.map(([, word]) => word), tool: heard.length > 0 && heard.every(([, , tool]) => tool) };
  }
  const known = kit.find(({ name }) => line.includes(` ${plain(name).replace(/[^\p{L}\p{N}+#]+/gu, " ").trim()} `));
  return known ? { id: "skill", skill: known.name, group: known.group } : { id: "none" };
}
