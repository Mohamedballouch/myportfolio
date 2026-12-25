// The client: tell the detective your problem and the case that matches comes out of the cabinet.
import "./the-client.css";
import { projects } from "../content.js";
import { escapeHTML as esc } from "../views.js";
import { caseHTML, contactHTML } from "./cards.js";
import { words } from "./copy.js";
import { listen } from "./listen.js";
import { officeSVG } from "./office-art.js";
import { SHADOWS } from "./office-shadows.js";
import { picture } from "./pictures.js";
import { sfx } from "./sound.js";

export function mount(root, lang) {
  let w = words[lang];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  root.innerHTML = `
  <div class="stage">${officeSVG}<div class="grain"></div><div class="dim"></div></div>
  <div class="talk">
    <h1 class="line" id="hero-title" aria-live="polite"></h1>
    <form class="own"><textarea rows="2" maxlength="240" enterkeyhint="send" autocomplete="off"></textarea><small></small><button type="submit"></button></form>
    <div class="ask"></div>
  </div>
  <div class="folder" hidden><button type="button" class="tab" data-pick="more"></button><div class="sheet" tabindex="-1"></div></div>`;
  const $ = (s) => root.querySelector(s);
  const heard = new Set();
  let now = null; // what was asked last: a project, "who", "take", "skill", "none", or nothing yet
  let told = null; // what the visitor typed, and what listen() made of it
  let timer = 0;

  function say(text, atOnce = calm.matches) {
    clearInterval(timer);
    const line = $(".line");
    line.innerHTML = `<span class="sr-only">${esc(text)}</span><span aria-hidden="true"><span class="said"></span><span class="unsaid"></span></span>`;
    const said = $(".said");
    const rest = $(".unsaid");
    let n = 0;
    const put = () => {
      said.textContent = text.slice(0, n);
      rest.textContent = text.slice(n);
    };
    const end = () => {
      n = text.length;
      put();
      clearInterval(timer);
      root.classList.remove("speaking");
    };
    if (atOnce) return end();
    put();
    root.classList.add("speaking");
    timer = setInterval(() => {
      n += 1;
      put();
      if (n % 3 === 0 && text[n - 1] !== " ") sfx.voice();
      if (n >= text.length) end();
    }, 27);
    say.finish = end;
  }
  const choice = (id, text, cls = "") => `<li class="${cls}"><button type="button" data-pick="${id}"${cls === "now" ? ' aria-current="true"' : ""}${heard.has(id) ? ' class="heard"' : ""}>${esc(text)}</button></li>`;
  function ask() {
    now = null;
    told = null;
    say(w.again);
    shut();
    list();
    root.dataset.said = "false";
    if (document.activeElement === document.body) $(".many button").focus({ preventScroll: true });
  }
  function list() {
    $(".ask").innerHTML = `<ul class="many">${w.problems.map(([id, q]) => choice(id, q, id === now ? "now" : "")).join("")}</ul><ul class="few">${choice("more", w.more, "back")}${choice("who", w.who, "who")}${choice("take", w.take, "take")}</ul>`;
  }
  const reply = () => (now === "who" ? w.whoAnswer : now === "take" ? w.takeAnswer : now ? w.problems.find(([id]) => id === now)[2] : heard.size ? w.again : w.hello);
  function answer() {
    if (now === "none") return w.none;
    if (now === "skill") return w.skill(told.skill, told.group[lang]);
    if (!told?.heard?.length || now === "who" || now === "take") return reply();
    return `${(told.tool ? w.used : w.heard)(told.heard)} ${reply()}`;
  }
  const file = () =>
    now === "take" || now === "none"
      ? contactHTML(lang, "Mohamed Ballouch", now === "none" ? told.text : "")
      : `<figure class="photo">${picture(now, lang)}</figure>${caseHTML(projects.find((p) => p.id === now), lang)}`;
  function hand(cls = "") {
    const f = $(".folder");
    $(".sheet").innerHTML = file();
    f.className = `folder ${cls}`;
    f.hidden = false;
    f.style.animation = "none";
    void f.offsetWidth;
    f.style.animation = "";
    $(".sheet").scrollTop = 0;
    root.dataset.file = "true";
    sfx.paper();
    if (!cls) setTimeout(() => sfx.stamp(), calm.matches ? 0 : 780);
  }
  // The lamp throws the story on the wall while he tells it.
  function tell(id) {
    $(".shadowplay").innerHTML = id ? SHADOWS[id] : "";
    root.dataset.tale = id ?? "";
  }
  function tip() {
    root.classList.remove("tips");
    void root.offsetWidth;
    root.classList.add("tips");
  }
  function shut() {
    tell(null);
    $(".folder").hidden = true;
    root.dataset.file = "false";
  }
  // Finds the case that fits the words in the box.
  const box = $(".own textarea");
  function hear() {
    const text = box.value.trim();
    const found = listen(text);
    if (!found) {
      if (!now) say(w.listening);
      return box.focus({ preventScroll: true });
    }
    const here = document.activeElement === box && matchMedia("(pointer: fine)").matches;
    if (found.id !== "none") box.value = "";
    else box.blur();
    pick(found.id, { ...found, text });
    if (here && box.offsetParent) box.focus({ preventScroll: true });
  }
  function pick(id, words = null) {
    if (id === "more") return ask();
    told = words;
    if (id !== "skill" && id !== "none") heard.add(id);
    now = id;
    say(answer());
    if (id === "who" || id === "skill") shut();
    else if (id === "take" || id === "none") {
      tell(null);
      tip();
      hand("card");
    } else {
      hand();
      tell(id);
    }
    root.dataset.said = String(id !== "skill"); // that one ends on a question, so the box stays
    list();
    const again = root.querySelector(`.ask [data-pick="${id}"]`);
    (again?.offsetParent ? again : $(".back button, .take button"))?.focus({ preventScroll: true });
  }
  // the parts that are only words
  function label() {
    $(".stage svg").setAttribute("aria-label", w.scene);
    $(".plate").textContent = w.plate;
    $(".tab").textContent = w.putBack;
    box.placeholder = w.own;
    box.setAttribute("aria-label", w.own);
    $(".own small").textContent = w.stays;
    $(".own button").textContent = w.say;
    list();
  }

  const on = (type, fn) => root.addEventListener(type, fn);
  on("click", (e) => {
    const b = e.target.closest("[data-pick]");
    if (b) pick(b.dataset.pick);
    else if (root.classList.contains("speaking")) say.finish?.();
  });
  root.querySelector(".own").addEventListener("submit", (e) => {
    e.preventDefault();
    hear();
  });
  on("keydown", (e) => {
    if (e.target === box && e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      hear();
    }
  });
  // He looks at you, turns his head a little, and reads along while you type.
  const irises = root.querySelectorAll(".iris");
  const pupils = root.querySelectorAll(".catiris");
  const faces = root.querySelectorAll(".face");
  const turn = root.querySelector(".turn");
  const head = root.querySelector(".head");
  const layers = [...root.querySelectorAll(".deep")];
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  const aim = { x: 0, y: 0 };
  const eye = { x: 0, y: 0 };
  const gaze = { x: 0, y: 0.2 };
  const look = { x: 0, y: 0.2 };
  let drifting = 0;
  let moved = 0;
  const wake = () => (drifting ||= calm.matches ? 0 : requestAnimationFrame(drift));
  function lookAt(x, y) {
    const r = head.getBoundingClientRect();
    gaze.x = clamp((x - r.left - r.width / 2) / 420);
    gaze.y = clamp((y - r.top - r.height * 0.62) / 320);
    moved = performance.now();
    wake();
  }
  const watch = () => {
    const r = box.getBoundingClientRect();
    lookAt(r.left + Math.min(r.width, 24 + box.value.length * 6), r.top + r.height / 2);
  };
  on("pointermove", (e) => {
    const s = $(".stage").getBoundingClientRect();
    aim.x = clamp(((e.clientX - s.left) / s.width) * 2 - 1);
    aim.y = clamp(((e.clientY - s.top) / s.height) * 2 - 1);
    lookAt(e.clientX, e.clientY);
  });
  on("pointerdown", (e) => lookAt(e.clientX, e.clientY));
  on("input", () => {
    root.classList.toggle("listening", box.value.trim() !== "");
    watch();
  });
  on("focusout", () => root.classList.remove("listening"));
  function drift() {
    eye.x += (aim.x - eye.x) * 0.08;
    eye.y += (aim.y - eye.y) * 0.08;
    look.x += (gaze.x - look.x) * 0.14;
    look.y += (gaze.y - look.y) * 0.14;
    const depth = [[-7, -4], [-14, -7], [9, 4], [24, 6], [66, 14]];
    const move = (el, x, y, more = "") => (el.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)${more}`);
    layers.forEach((l, i) => move(l, -eye.x * depth[i][0], -eye.y * depth[i][1]));
    irises.forEach((i) => move(i, look.x * 4.4, look.y * 1.8));
    pupils.forEach((i) => move(i, look.x * 2.6, look.y * 1.4));
    faces.forEach((f) => move(f, look.x * 5, look.y * 3));
    move(turn, look.x * 5, Math.max(0, look.y) * 4, ` rotate(${(look.x * 1.7).toFixed(2)}deg)`);
    const more = Math.abs(aim.x - eye.x) + Math.abs(aim.y - eye.y) + Math.abs(gaze.x - look.x) + Math.abs(gaze.y - look.y) > 0.004;
    drifting = more && root.classList.contains("live") ? requestAnimationFrame(drift) : 0;
  }
  // Left alone, he glances around and comes back to you.
  const idle = () => {
    if (performance.now() - moved < 4500 || calm.matches) return;
    const away = Math.abs(gaze.x) < 0.1 && gaze.y > 0;
    gaze.x = away ? [-0.8, 0.75, -0.5][Math.floor(Math.random() * 3)] : 0;
    gaze.y = away ? 0 : 0.2;
    wake();
  };

  // The storm: one soft flash, then a long wait. Never while a file is open, someone is typing, or motion is reduced.
  let storm = 0;
  let calmUntil = 0;
  function strike() {
    const busy = calm.matches || !$(".folder").hidden || root.classList.contains("listening") || root.classList.contains("speaking");
    const wait = calmUntil - performance.now();
    if (busy || wait > 0) return void (storm = setTimeout(strike, Math.max(2500, wait)));
    root.dataset.bolt = root.dataset.bolt === "a" ? "b" : "a";
    root.classList.remove("strike");
    void root.offsetWidth;
    root.classList.add("strike");
    setTimeout(() => sfx.thunder(), 1500);
    calmUntil = performance.now() + 16000 + Math.random() * 9000;
    storm = setTimeout(strike, calmUntil - performance.now());
  }
  // film grain, made once
  {
    const c = document.createElement("canvas");
    c.width = c.height = 160;
    const g = c.getContext("2d");
    const im = g.createImageData(160, 160);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = Math.random() * 255;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
      im.data[i + 3] = 34;
    }
    g.putImageData(im, 0, 0);
    $(".grain").style.backgroundImage = `url(${c.toDataURL()})`;
  }
  // Whatever the window's shape, the hat stays in the picture.
  const HAT = 84;
  const art = $(".stage svg");
  const ro = new ResizeObserver(() => {
    root.style.setProperty("--talk", `${$(".talk").offsetHeight}px`);
    const { clientWidth: w, clientHeight: h } = $(".stage");
    const wide = w / h > 1600 / 700;
    const cut = wide ? Math.min(HAT, 700 - (1600 * h) / w) : 0;
    art.setAttribute("viewBox", `0 ${cut} 1600 ${700 - cut}`);
    art.setAttribute("preserveAspectRatio", wide ? "xMidYMax meet" : "xMidYMax slice");
  });
  ro.observe($(".talk"));
  ro.observe($(".stage"));
  label();
  say(w.hello, true);
  let begun = false;
  let glance = 0;
  return {
    start() {
      root.classList.add("live");
      clearInterval(glance);
      clearTimeout(storm);
      glance = setInterval(idle, 2600);
      calmUntil = Math.max(calmUntil, performance.now() + 6500);
      storm = setTimeout(strike, 6500);
      if (!begun) {
        begun = true;
        if (!calm.matches)
          setTimeout(() => {
            if (heard.size) return;
            say(w.hello);
            tip();
          }, 750);
      }
    },
    stop() {
      root.classList.remove("live", "strike");
      clearInterval(glance);
      clearTimeout(storm);
      say.finish?.();
    },
    keydown(e) {
      if (e.key === "Escape" && !$(".folder").hidden) ask();
    },
    setLanguage(next) {
      lang = next;
      w = words[lang];
      label();
      say(answer(), true);
      if (!$(".folder").hidden) $(".sheet").innerHTML = file();
    },
  };
}
