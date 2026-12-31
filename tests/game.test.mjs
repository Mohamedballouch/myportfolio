import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { projects } from "../content.js";
import { escapeHTML, localized } from "../views.js";
import { words } from "../game/copy.js";
import { CORNERS, makeKeeper } from "../game/keeper.js";
import { caseHTML, contactHTML, jobHTML, projectTitle } from "../game/cards.js";
import { certifications, education, experience, publications, skills } from "../content.js";

const ids = projects.map((p) => p.id);
const languages = ["en", "fr"];

// The shape of a copy object: same keys, same nesting, same list lengths, same functions.
const shape = (value) => {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object")
    return Object.fromEntries(Object.keys(value).sort().map((k) => [k, shape(value[k])]));
  return typeof value;
};

test("the game says everything in both languages", () => {
  assert.deepEqual(shape(words.en), shape(words.fr));
});

test("every case file carries the full facts from content.js in both languages", () => {
  for (const lang of languages)
    for (const p of projects) {
      const html = caseHTML(p, lang);
      assert.ok(html.includes(escapeHTML(projectTitle(p.id, lang))));
      assert.ok(html.includes(escapeHTML(localized(p.summary, lang))));
      p.details.forEach((d) => assert.ok(html.includes(escapeHTML(localized(d, lang)))));
      p.tech.forEach((tool) => assert.ok(html.includes(escapeHTML(tool))));
      assert.ok(!/undefined|\[object/.test(html));
    }
});

test("only the current engagement is shown as an open case", () => {
  const open = projects.filter((p) => caseHTML(p, "en").includes("Case open"));
  assert.deepEqual(open.map((p) => p.id), ["agents"]);
  assert.match(caseHTML(open[0], "en"), /since 2025/);
  assert.match(caseHTML(open[0], "fr"), /depuis 2025/);
});

test("jobs and contact details use the canonical records", () => {
  for (const lang of languages) {
    for (const job of experience) {
      const html = jobHTML(job.company, lang);
      job.bullets.forEach((b) => assert.ok(html.includes(escapeHTML(localized(b, lang)))));
      assert.ok(!html.includes("||"));
    }
    const contact = contactHTML(lang);
    assert.ok(contact.includes("mailto:ballouch.mo@gmail.com"));
    assert.ok(contact.includes("https://linkedin.com/in/mohamed-ballouch"));
    assert.ok(contact.includes("https://github.com/Mohamedballouch"));
  }
});

test("game files keep clear of leftovers from the mock-ups", () => {
  const folder = new URL("../game/", import.meta.url);
  for (const file of readdirSync(folder)) {
    if (!/\.(js|css)$/.test(file)) continue;
    const source = readFileSync(new URL(file, folder), "utf8");
    assert.ok(!/window\.mock|TODO|FIXME|cdn\.jsdelivr/.test(source), file);
  }
});

test("every project has its place in the order and a picture", async () => {
  const { ORDER } = await import("../game/places.js");
  const { PICTURES, picture } = await import("../game/pictures.js");
  assert.deepEqual([...ORDER].sort(), [...ids].sort());
  assert.deepEqual(PICTURES.map((p) => p.id).sort(), [...ids].sort());
  for (const id of ids)
    for (const lang of languages) assert.ok(!/undefined|NaN/.test(picture(id, lang)));
});

test("the evidence board links cases only by the tools content.js gives them", async () => {
  const { boardHTML, isShared, links } = await import("../game/board.js");
  const all = links();
  assert.ok(all.length >= 5);
  for (const { tool, ids: at } of all) {
    assert.ok(at.length > 1 && isShared(tool));
    const real = projects.filter((p) => p.tech.some((t) => t.split("/").includes(tool))).map((p) => p.id);
    assert.deepEqual([...at].sort(), real.sort(), tool);
  }
  assert.ok(!isShared("BERTopic"));
  for (const lang of languages) {
    const html = boardHTML({ lang, w: words[lang], seen: new Set(["churn"]), name: (id) => projectTitle(id, lang), others: [{ id: "phone", name: "x" }] });
    for (const id of ids) assert.ok(html.includes(`data-go="${id}"`) && html.includes(escapeHTML(projectTitle(id, lang))));
    assert.equal(html.split(words[lang].seen).length, 2 + (words[lang].opened(1).includes(words[lang].seen) ? 1 : 0));
    assert.ok(!/undefined|NaN/.test(html));
  }
});

test("the stretches of the street join up and all have a name", async () => {
  const { ZONES } = await import("../game/places.js");
  for (const lang of languages) assert.equal(words[lang].zones.length, ZONES.length);
  ZONES.forEach(([from, to], i) => {
    assert.ok(from > to);
    if (i) assert.equal(from, ZONES[i - 1][1]);
  });
});

test("the building signs and doors exist in the city", () => {
  const world = readFileSync(new URL("../game/city-world.js", import.meta.url), "utf8");
  for (const job of experience) assert.ok(world.includes(`doorSpot(H, "${job.company}"`), job.company);
  for (const id of ids) assert.match(world, new RegExp(`vitrine\\(H, "${id}"|\\["?${id}"?|"${id}"`), id);
});

test("a route goes round what is in the way and ends where it should", async () => {
  const { makePaths } = await import("../game/city-paths.js");
  // a wall across the pavement, with the road free
  const { blocked, pathTo } = makePaths([[5.4, 9, -22, -20]]);
  const from = { x: 7.2, z: -10 };
  const to = { x: 7.2, z: -34 };
  const route = pathTo(from, to);
  assert.deepEqual(route.at(-1), [to.x, to.z]);
  let [x, z] = [from.x, from.z];
  for (const [a, b] of route) {
    const steps = Math.ceil(Math.hypot(a - x, b - z) / 0.1);
    for (let i = 1; i <= steps; i++)
      assert.ok(!blocked(x + ((a - x) * i) / steps, z + ((b - z) * i) / steps), "never through the wall");
    [x, z] = [a, b];
  }
});

test("every project has its object in the window, with a label for the back", async () => {
  const { THINGS } = await import("../game/city-things.js");
  assert.deepEqual(Object.keys(THINGS).sort(), [...ids].sort());
  for (const p of projects) assert.ok(p.tech.length > 2, p.id);
  assert.match(words.en.onBack("Python"), /Python/);
  assert.match(words.fr.onBack("Python"), /Python/);
});

test("every job, the school and the lab have a room behind their door, and a line about it in both languages", async () => {
  const { ROOMS } = await import("../game/city-offices.js");
  const { experience } = await import("../content.js");
  const doors = [...experience.map((e) => e.company), "inpt", "lab"].sort();
  assert.deepEqual(Object.keys(ROOMS).sort(), doors);
  for (const l of ["en", "fr"]) assert.deepEqual(Object.keys(words[l].rooms).sort(), doors);
});

test("the music keeps to its two keys", async () => {
  const { NIGHT, DAWN } = await import("../game/music.js");
  const inKey = (key, notes) => key.scale.every((n) => notes.includes(n % 12));
  assert.ok(inKey(NIGHT, [2, 3, 6, 7, 9, 10, 0]));
  assert.ok(inKey(DAWN, [2, 4, 6, 7, 9, 11, 1]));
  for (const key of [NIGHT, DAWN]) assert.deepEqual([key.roots.length, key.third.length], [8, 8]);
});

test("the machine view names what is in sight, in both languages, and says that no model is running", async () => {
  const THREE = await import("three");
  const { KINDS, drawSight, frameOf } = await import("../game/sight.js");
  for (const lang of languages) assert.deepEqual(Object.keys(words[lang].kinds).sort(), [...KINDS].sort());
  assert.match(words.en.sightNote, /no AI model is running/);
  assert.match(words.fr.sightNote, /aucun modèle d’IA/);

  const cam = new THREE.PerspectiveCamera(50, 1000 / 600, 0.1, 200);
  cam.position.set(0, 1.6, 0);
  cam.updateMatrixWorld();
  const thing = (kind, x, z) => ({ kind, at: [x, 0, z], size: [0.7, 1.8, 0.6] });
  assert.equal(frameOf(thing("person", 0, 8), cam, 1000, 600), null, "behind the camera");
  const [x, y, w, h] = frameOf(thing("person", 0, -8), cam, 1000, 600);
  assert.ok(x > 400 && x + w < 600 && y > 0 && y + h < 600 && h > w);

  // a page that only remembers what was written on it
  const written = [];
  const page = new Proxy({}, { get: (o, k) => (k === "measureText" ? (t) => ({ width: t.length * 7 }) : k === "fillText" ? (...a) => written.push(a) : (o[k] ?? (() => {}))), set: (o, k, v) => ((o[k] = v), true) });
  const crowd = Array.from({ length: 40 }, (_, i) => thing("person", (i % 8) - 4, -6 - i));
  const keep = [[0, 0, 300, 200]];
  drawSight(page, crowd, { cam, from: { x: 0, z: 0 }, reach: 20, W: 1000, H: 600, ratio: 1, names: words.en.kinds, max: 9, keep });
  assert.ok(written.length > 2 && written.length <= 9);
  const boxes = written.map(([t, a, b]) => [a - 7, b - 11.5, t.length * 7 + 14, 22]);
  const meet = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
  boxes.forEach((a, i) => {
    assert.ok(parseInt(written[i][0].match(/(\d+) m$/)[1]) <= 20, "not beyond the reach of the scan");
    assert.ok(!meet(a, keep[0]), "clear of the buttons");
    boxes.slice(i + 1).forEach((b) => assert.ok(!meet(a, b), "labels never cover each other"));
  });
});

test("eight souvenirs wait in the street, each with a drawing and its name in both languages", async () => {
  const { FINDS } = await import("../game/icons.js");
  const souk = readFileSync(new URL("../game/city-souk.js", import.meta.url), "utf8");
  const names = Object.keys(FINDS);
  assert.equal(names.length, 8);
  for (const id of names) assert.ok(souk.includes(`id: "${id}"`), id);
  for (const lang of languages) {
    assert.deepEqual(Object.keys(words[lang].finds).sort(), [...names].sort());
    for (const [id, f] of Object.entries(words[lang].finds)) {
      assert.match(f.arabic, /^[\u0600-\u06ff ]+$/, id);
      assert.equal(f.arabic, words.en.finds[id].arabic);
    }
    for (let n = 0; n <= 8; n++) assert.ok(!/undefined/.test(words[lang].bagCount(n)));
  }
});

test("the star has one piece of tile for each case, and lays only the opened ones", async () => {
  const { TILES, OUTLINE, piece, starSVG } = await import("../game/star.js");
  assert.equal(TILES.length, projects.length);
  assert.equal(OUTLINE.split(",").length, 16);
  for (let i = 0; i < 8; i++) for (const [x, y] of piece(i)) assert.ok(x * x + y * y <= 1.0001);
  const half = starSVG(TILES.map((_, i) => i < 3), 3);
  assert.equal(half.match(/ laid"/g).length, 3);
  assert.equal(half.match(/ next"/g).length, 1);
  assert.ok(!/NaN|undefined/.test(half));
});

test("three.js is the only runtime dependency, pinned", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.deepEqual(pkg.dependencies, { three: "0.170.0" });
});

test("a sculpted skin is closed and lies on its shape", async () => {
  const { ball, melt, skin } = await import("../game/city-sculpt.js");
  const f = (x, y, z) => melt(ball(x, y, z, -0.3, 0, 0, 0.4), ball(x, y, z, 0.3, 0.1, 0, 0.3), 0.1);
  const g = skin(f, [-1, -1, -1], [1, 1, 1], 0.06, () => [1, 1, 1]);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) assert.ok(Math.abs(f(p.getX(i), p.getY(i), p.getZ(i))) < 0.02);
  const edges = new Map();
  for (let i = 0; i < g.index.count; i += 3)
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
      const k = `${g.index.array[i + a]}>${g.index.array[i + b]}`;
      edges.set(k, (edges.get(k) ?? 0) + 1);
    }
  for (const k of edges.keys()) assert.ok(edges.has(k.split(">").reverse().join(">")), k);
});

test("the detective keeps a foot on the ground, limbs in one piece, and a coat that settles", async () => {
  globalThis.document ??= { createElement: () => ({ getContext: () => null }) };
  const { detective } = await import("../game/city-hero.js");
  const h = detective();
  const bone = (n) => h.root.children.find((b) => b.name === n);
  let t = 0;
  const walk = (speed, frames, mood = {}) => {
    for (let i = 0; i < frames; i++) {
      t += 1 / 60;
      h.root.position.z += speed / 60;
      h.update(1 / 60, t, speed, 0, { wind: 0.6, rain: 1, ...mood });
      for (const s of ["R", "L"]) {
        const knee = bone(`shin${s}`).position;
        assert.ok(Math.abs(bone(`thigh${s}`).position.distanceTo(knee) - 0.43) < 0.01);
        assert.ok(Math.abs(knee.distanceTo(bone(`foot${s}`).position) - 0.42) < 0.03);
        assert.ok(bone(`foot${s}`).position.y > 0.05);
      }
      if (speed < 3) assert.ok(Math.min(bone("footR").position.y, bone("footL").position.y) < 0.16);
      for (const v of h.skirt.out) assert.ok(Number.isFinite(v) && Math.abs(v) < 1.3);
    }
  };
  walk(0, 60, { pockets: true });
  walk(2.1, 120);
  walk(5.6, 120, { torch: true });
  assert.ok(h.torch.visible);
  walk(0, 200, { wind: 0 });
  assert.ok(!h.torch.visible);
  const before = Float32Array.from(h.skirt.out);
  walk(0, 1, { wind: 0 });
  assert.ok(h.skirt.out.every((v, i) => Math.abs(v - before[i]) < 0.004));
});

test("every stretch of the walk has a real street, and every street has its plate", async () => {
  const { STREETS, ZONES, ZONE_STREETS } = await import("../game/places.js");
  assert.equal(ZONE_STREETS.length, ZONES.length + 3);
  for (const key of ZONE_STREETS) assert.ok(STREETS[key], key);
  const city = readFileSync(new URL("../game/city-world.js", import.meta.url), "utf8");
  for (const [key, [name, arabic]] of Object.entries(STREETS)) {
    assert.ok(city.includes(`H.street("${key}"`) || city.includes(`STREETS.${key})`), key);
    assert.match(name, /^[A-Z][A-Za-z ]+$/);
    if (arabic) assert.match(arabic, /^[\u0600-\u06ff ]+$/);
  }
});

test("the telescope has words for every stop and never goes inside the mosque", async () => {
  const { STOPS, clearOf } = await import("../game/city-mosque.js");
  for (const lang of languages) assert.equal(words[lang].scope.stops.length, STOPS.length);
  // the furthest corner of the hall is 84 from the minaret, and its roof is 24 high
  for (let high = 0; high <= 96; high++) assert.ok(clearOf(0, high) >= (high < 24 ? 76 : 50), `${high}`);
  assert.equal(STOPS.filter((s) => s.roof).length, 1);
});

test("the taxi keeps to the road, brakes, and never goes through a wall", async () => {
  const { drive, newCab, kerbside, TOP } = await import("../game/city-drive.js");
  const walls = [[-1, 1, -72, -70], [3.07, 4.97, -92.15, -87.85]];
  const c = newCab();
  const run = (n, input) => {
    let hit = 0;
    for (let i = 0; i < n; i++) hit = Math.max(hit, drive(c, input, 1 / 60, walls));
    return hit;
  };
  run(30, { go: 1, steer: -1 });
  run(150, { go: 1 });
  assert.ok(c.speed > 9 && c.speed <= TOP && c.z < -20, "it pulls away towards the sea");
  run(90, { go: -1 });
  assert.ok(c.speed < 0.5, "and stops");
  Object.assign(c, newCab(), { x: 0, z: -60, vz: -12 });
  assert.ok(run(60, {}) > 5 && c.z > -70 + 1.25 + 0.8, "a wall is a wall");
  let seed = 11;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  Object.assign(c, newCab());
  for (let n = 0; n < 200; n++) {
    run(40, { go: r() * 2 - 0.6, steer: r() * 2 - 1, hand: r() > 0.9 });
    for (const k of [1.25, 0, -1.25]) {
      const x = c.x + Math.sin(c.yaw) * k;
      const z = c.z + Math.cos(c.yaw) * k;
      assert.ok((Math.abs(x) < 4.5 && z < 11) || (Math.abs(x) < 33 && z < -154.9), `${x} ${z}`);
      assert.ok(z > -161.8);
    }
  }
  for (const [x, z] of [[8, 5], [-8, -80], [0, -148], [20, -170], [-33, -156]]) {
    const p = kerbside(x, z);
    assert.ok(Math.hypot(p.x - x, p.z - z) < 14 && (Math.abs(p.x) < 4.2 || p.z < -156));
  }
  for (const lang of languages) assert.ok(words[lang].cab.outAt("X").includes("X"));
});

test("every passenger gets a true answer, at the door that proves it", async () => {
  const { FARES, CLOSE } = await import("../game/city-fares.js");
  const { kerbside } = await import("../game/city-drive.js");
  const ids = FARES.map((f) => f.id);
  for (const lang of languages) {
    const w = words[lang].fares;
    for (const id of ids) assert.ok(w[id].q.endsWith("?") && w[id].a.length > 20 && w[id].a.length < 170, `${lang} ${id}`);
    assert.ok(w.count(3).includes(String(FARES.length)));
  }
  const job = (name) => experience.find((e) => e.company === name);
  const en = words.en.fares;
  // the places are real entries, and so are the years and the numbers
  for (const f of FARES) assert.ok(job(f.to) || ["inpt", "lab", "phone"].includes(f.to), f.to);
  assert.ok(en.now.a.includes("Exakis Nelite") && /Feb 2025 – Present/.test(job("Exakis Nelite").dates.en) && en.now.a.includes("February 2025"));
  assert.match(job("Exakis Nelite").bullets.map((b) => b.en).join(" "), /Microsoft 365/);
  assert.ok(/Seattle/.test(job("BlackStone Eit").location.en) && /Remote/.test(job("BlackStone Eit").role.en) && job("BlackStone Eit").dates.en === "Dec 2020 – Dec 2023" && /three years/.test(en.abroad.a));
  assert.match(job("DXC Technology").bullets.map((b) => b.en).join(" "), /insurance.*evaluation/s);
  assert.ok(publications.length === 3 && /three publications/.test(en.research.a) && /trois publications/.test(words.fr.fares.research.a));
  assert.ok(education.some((e) => /PhD Candidate/.test(e.title.en) && /INPT/.test(e.school)) && education.some((e) => /Exchange/.test(e.title.en) && /Adana/.test(e.school)));
  // they stand on the pavement, and the taxi can reach the kerb beside them
  for (const f of FARES) {
    assert.ok(Math.abs(f.x) > 5.2 && Math.abs(f.x) < 6.5);
    assert.ok(Math.abs(kerbside(f.x, f.z).z - f.z) < CLOSE);
  }
});

test("ask the city: real sentences, best door first, honest when there is nothing", async () => {
  const { makeSearch, passages, pieces, slip, stem } = await import("../game/search.js");
  const { ask } = makeSearch();
  const doors = ["inpt", "lab", "phone", ...projects.map((p) => p.id), ...experience.map((e) => e.company)];
  const source = JSON.stringify({ projects, experience, education, publications, skills, certifications });
  for (const p of passages()) {
    assert.ok(p.spot ? doors.includes(p.spot) : ["skills", "research"].includes(p.anchor), p.text.en);
    // every piece of a sentence is in content.js, apart from the one that says how to write
    if (p.spot !== "phone") for (const l of languages) for (const part of p.text[l].split(/, |: | and | et /)) assert.ok(source.includes(part) || source.includes(`${part}–`) || /^\d{4}$/.test(part), part);
  }
  const best = (q) => ask(q).answers[0]?.spot ?? ask(q).answers[0]?.anchor ?? null;
  for (const [q, spot] of [["Where do you work now?", "Exakis Nelite"], ["Où travaillez-vous aujourd’hui ?", "Exakis Nelite"], ["Agents for HR", "agents"], ["Des agents pour les RH", "agents"], ["insurance", "insurance-rag"], ["assurance", "insurance-rag"], ["Where did you study?", "inpt"], ["What do you research?", "lab"], ["publications", "lab"], ["reinforcment learning", "lab"], ["Power BI", "3W Media"], ["a job in Seattle", "BlackStone Eit"], ["kubernetes", "skills"], ["certifications", "research"], ["How can I contact you?", "phone"], ["churn", "churn"], ["prévision électricité", "electricity"]]) assert.equal(best(q), spot, q);
  for (const q of ["", "   ", "the of and", "salary", "do you speak Klingon", "???", "<script>"]) assert.equal(ask(q).answers.length, 0, q);
  // every suggestion finds something, in both languages
  for (const l of languages) {
    const w = words[l].ask;
    for (const t of w.tries) assert.ok(ask(t).answers.some((a) => a.spot), t);
    assert.ok(w.about(77).includes("77") && w.page.skills && w.page.research);
  }
  const r = ask("Azure agents");
  assert.ok(r.answers.every((a, i) => a.share <= 1 && a.share > 0 && (!i || a.share <= r.answers[i - 1].share)));
  const text = "Built agents, tested agents.";
  assert.equal(pieces(text, new Set([stem("agent")])).map(([t]) => t).join(""), text);
  assert.ok(slip("azure", "azrue") && slip("azure", "azur") && slip("azure", "azura") && !slip("azure", "aws"));
  assert.equal(stem("évaluation"), stem("evaluated"));
});

test("the tram: every stop says something true, in both languages", async () => {
  const { LINE } = await import("../game/city-tram.js");
  const { stopLine } = await import("../game/cards.js");
  assert.deepEqual(LINE.slice(1, 5), [...experience].reverse().map((e) => e.company)); // the order it happened in
  assert.equal(LINE[0], "inpt");
  assert.equal(LINE.at(-1), "phone");
  const source = JSON.stringify({ experience, education, publications });
  for (const l of languages) {
    assert.equal(words[l].tram.short.length, LINE.length);
    for (const id of LINE.slice(0, -1)) for (const part of stopLine(id, l).split(", ")) assert.ok(source.includes(part) || source.includes(`"year":${part}`), part);
    for (const f of ["to", "left", "right"]) assert.ok(words[l].tram[f]("X").endsWith("X"));
  }
});

test("the keeper really learns, and only from the shots", () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // the share saved between two shots of a game, over many games
  const play = (shoot, from, to, games = 400) => {
    let saves = 0;
    for (let g = 0; g < games; g++) {
      const k = makeKeeper({ random });
      for (let n = 0; n < to; n++) {
        const dive = k.dive(); // decided before the shot is known
        const shot = shoot(n);
        if (n >= from && dive === shot) saves++;
        k.learn(shot);
      }
    }
    return saves / games / (to - from);
  };
  const guess = 1 / CORNERS;
  assert.ok(Math.abs(play(() => Math.floor(random() * CORNERS), 0, 30) - guess) < 0.02); // nothing to learn
  assert.ok(Math.abs(play(() => 2, 0, 1, 3000) - guess) < 0.03); // it starts out knowing nothing
  assert.ok(play(() => 2, 2, 10) > 0.95); // one habit
  assert.ok(play((n) => (n % 2 ? 5 : 0), 10, 20) > 0.95); // a pattern
  assert.ok(play(() => (random() < 0.6 ? 3 : Math.floor(random() * CORNERS)), 10, 30) > 0.45); // a favourite corner
  const k = makeKeeper({ random });
  for (let i = 0; i < 5; i++) k.learn(4);
  assert.ok(Math.abs(k.expects().reduce((a, b) => a + b, 0) - 1) < 1e-9);
  k.forget();
  assert.ok(k.expects().every((p) => Math.abs(p - guess) < 1e-9));
  for (const l of languages) assert.equal(new Set(words[l].match.zones).size, CORNERS);
});

test("the clock on the square shows the time in Casablanca", async () => {
  const { clockAt } = await import("../game/city-square.js");
  const { hour, minute, text } = clockAt(new Date("2025-07-01T14:30:00Z"));
  assert.equal(text, "15:30");
  assert.ok(Math.abs(hour - 3.5 / 12) < 1e-9);
  assert.equal(minute, 0.5);
});

test("the way back from the far corner of the square is found at once", async () => {
  const { makePaths } = await import("../game/city-paths.js");
  // a wall with one gap, and a round thing in the middle of the square
  const { pathTo, blocked } = makePaths([[-40, -9.4, -150, 6.2], [9.4, 40, -150, 60], [-29, -12, 25, 41], [-9.4, 3, -60, -58]]);
  const started = performance.now();
  const way = pathTo({ x: -32, z: 46 }, { x: 7, z: -120 });
  assert.ok(performance.now() - started < 1500);
  assert.deepEqual(way.at(-1), [7, -120]);
  let [x, z] = [-32, 46];
  for (const [a, b] of way) {
    for (let k = 0; k <= 40; k++) assert.ok(!blocked(x + ((a - x) * k) / 40, z + ((b - z) * k) / 40, 0.3));
    [x, z] = [a, b];
  }
});
