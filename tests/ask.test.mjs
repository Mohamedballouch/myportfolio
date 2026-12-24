import test from "node:test";
import assert from "node:assert/strict";
import { projects, experience, publications } from "../content.js";
import { files, findFile, listFolder } from "../files.js";
import { ask } from "../ask.js";

test("every project, employer and paper has a file, and nothing else is invented", () => {
  for (const language of ["en", "fr"])
    assert.deepEqual(
      files(language).map((file) => file.path),
      [
        "/about.txt",
        "/contact.txt",
        "/skills.txt",
        "/education.txt",
        "/certifications.txt",
        "/work/agents.app",
        "/work/insurance-rag.app",
        "/work/archive.app",
        "/work/chart.app",
        "/work/churn.app",
        "/work/social-data.app",
        "/work/bertopic.app",
        "/work/electricity.app",
        "/experience/exakis-nelite.txt",
        "/experience/dxc-technology.txt",
        "/experience/blackstone-eit.txt",
        "/experience/3w-media.txt",
        "/research/paper-2025.txt",
        "/research/paper-2023.txt",
        "/research/paper-2021.txt",
        "/lab/microgrid.lab",
      ],
    );
});

test("files carry the canonical portfolio content in the requested language", () => {
  const agents = findFile("/work/agents.app", "en");
  assert.ok(agents.lines.includes(projects[0].summary.en));
  assert.ok(agents.lines.includes(projects[0].details[1].en));
  assert.ok(agents.lines.some((line) => line.includes("Copilot Studio")));
  assert.equal(agents.open, "agents");
  const french = findFile("/work/agents.app", "fr");
  assert.ok(french.lines.includes(projects[0].summary.fr));
  const dxc = findFile("/experience/dxc-technology.txt", "fr");
  assert.ok(dxc.lines.includes(experience[1].bullets[0].fr));
  const paper = findFile("/research/paper-2023.txt", "en");
  assert.ok(paper.lines.includes(publications[1].title));
  assert.ok(paper.lines.includes(publications[1].url));
  assert.equal(findFile("/work/nothing.app", "en"), null);
});

test("folders list their own entries only", () => {
  assert.deepEqual(listFolder("/"), {
    folders: ["work", "experience", "research", "lab"],
    files: [
      "about.txt",
      "contact.txt",
      "skills.txt",
      "education.txt",
      "certifications.txt",
    ],
  });
  assert.deepEqual(listFolder("/research"), {
    folders: [],
    files: ["paper-2025.txt", "paper-2023.txt", "paper-2021.txt"],
  });
  assert.equal(listFolder("/about.txt"), null);
  assert.equal(listFolder("/nowhere"), null);
});

const firstSource = (question, language) => ask(question, language).sources[0];

test("questions are answered from the most relevant file", () => {
  const cases = [
    ["What did you do at DXC?", "en", "/experience/dxc-technology.txt"],
    ["Do you know Kubernetes?", "en", "/skills.txt"],
    ["How can I contact you?", "en", "/contact.txt"],
    ["Where did you study?", "en", "/education.txt"],
    ["Which certifications do you have?", "en", "/certifications.txt"],
    ["What languages do you speak?", "en", "/about.txt"],
    ["customer churn", "en", "/work/churn.app"],
    ["Qu’as-tu fait chez DXC ?", "fr", "/experience/dxc-technology.txt"],
    ["Tu connais Kubernetes ?", "fr", "/skills.txt"],
    ["Comment te contacter ?", "fr", "/contact.txt"],
    ["Où as-tu étudié ?", "fr", "/education.txt"],
    ["Quelles langues parles-tu ?", "fr", "/about.txt"],
    ["prédiction de l’attrition", "fr", "/work/churn.app"],
  ];
  for (const [question, language, path] of cases)
    assert.equal(firstSource(question, language)?.path, path, question);
});

test("the quoted lines are the ones that answer the question", () => {
  assert.ok(
    firstSource("What did you do at DXC?", "en").lines.includes(
      "Designed enterprise LLM and generative AI pipelines for insurance on AWS and Amazon Bedrock.",
    ),
  );
  assert.ok(
    firstSource("Do you know Kubernetes?", "en").lines.some((line) =>
      line.startsWith("Cloud & delivery:"),
    ),
  );
  assert.ok(
    firstSource("Quelles langues parles-tu ?", "fr").lines.some((line) =>
      line.includes("Arabe & amazigh"),
    ),
  );
  const research = ask("reinforcement learning research", "en").sources;
  assert.ok(research.some((source) => source.path.startsWith("/research/")));
});

test("research questions lead to the papers, in either language", () => {
  assert.match(
    firstSource("reinforcement learning", "en").path,
    /^\/research\//,
  );
  const french = ask("apprentissage par renforcement", "fr").sources;
  assert.ok(french.some((source) => source.path.startsWith("/research/")));
  const thesis = ask("Sur quoi porte ta thèse ?", "fr").sources;
  assert.ok(
    thesis.some((source) =>
      source.lines.some((line) => line.startsWith("Doctorant à l’INPT")),
    ),
  );
});

test("labels follow each language's punctuation", () => {
  assert.ok(
    findFile("/skills.txt", "fr").lines[0].startsWith(
      "Agents et orchestration : ",
    ),
  );
  assert.ok(
    findFile("/skills.txt", "en").lines[0].startsWith(
      "Agents & orchestration: ",
    ),
  );
});

test("it does not guess when the portfolio has no evidence", () => {
  for (const question of [
    "Do you like pizza?",
    "What is your favourite football team?",
    "Aimes-tu la pizza ?",
    "???",
    "",
  ])
    assert.deepEqual(ask(question, "en").sources, [], question);
});

test("every quoted line is copied verbatim from the file it cites", () => {
  for (const language of ["en", "fr"])
    for (const question of [
      "azure",
      "python",
      "rag evaluation",
      "phd",
      "agents",
      "forecasting",
      "casablanca",
    ]) {
      const { sources } = ask(question, language);
      assert.ok(sources.length > 0, question);
      for (const source of sources)
        for (const line of source.lines)
          assert.ok(
            findFile(source.path, language).lines.includes(line),
            `${question}: "${line}" is not in ${source.path}`,
          );
    }
});

test("answers stay short: three sources, three lines each, and say what was left out", () => {
  const { sources } = ask("python", "en");
  assert.ok(sources.length <= 3);
  for (const source of sources) {
    assert.ok(source.lines.length >= 1 && source.lines.length <= 3);
    assert.equal(
      source.more,
      findFile(source.path, "en").lines.length - source.lines.length,
    );
  }
  const certifications = firstSource("Which certifications do you have?", "en");
  assert.equal(certifications.lines.length, 3);
  assert.equal(certifications.more, 6);
});
