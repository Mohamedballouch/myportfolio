// The client: tell the detective your problem and the case that matches comes out of the cabinet.
import "./the-client.css";
import { projects } from "../content.js";
import { escapeHTML as esc } from "../views.js";
import { caseHTML, contactHTML } from "./cards.js";
import { words } from "./copy.js";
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
    <h1 class="line" id="hero-title"></h1>
    <div class="ask"></div>
  </div>
  <div class="folder" hidden><button type="button" class="tab" data-pick="more"></button><div class="sheet" tabindex="-1"></div></div>`;
  const $ = (s) => root.querySelector(s);
  const heard = new Set();
  let now = null; // what was asked last: a project, "who", "take", or nothing yet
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
    say(w.again);
    shut();
    list();
    root.dataset.said = "false";
    if (document.activeElement === document.body) $(".many button").focus({ preventScroll: true });
  }
  function list() {
    $(".ask").innerHTML = `<ul class="many">${w.problems.map(([id, q]) => choice(id, q, id === now ? "now" : "")).join("")}</ul><ul class="few">${choice("more", w.more, "back")}${choice("who", w.who, "who")}${choice("take", w.take, "take")}</ul>`;
  }
  const answer = () => (now === "who" ? w.whoAnswer : now === "take" ? w.takeAnswer : now ? w.problems.find(([id]) => id === now)[2] : heard.size ? w.again : w.hello);
  const file = () =>
    now === "take"
      ? contactHTML(lang, "Mohamed Ballouch")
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
  function pick(id) {
    if (id === "more") return ask();
    heard.add(id);
    now = id;
    say(answer());
    if (id === "who") shut();
    else if (id === "take") {
      tell(null);
      tip();
      hand("card");
    } else {
      hand();
      tell(id);
    }
    root.dataset.said = "true";
    list();
    const again = root.querySelector(`.ask [data-pick="${id}"]`);
    (again?.offsetParent ? again : $(".back button, .take button"))?.focus({ preventScroll: true });
  }
  // the parts that are only words
  function label() {
    $(".stage svg").setAttribute("aria-label", w.scene);
    $(".plate").textContent = w.plate;
    $(".tab").textContent = w.putBack;
    list();
  }

  const on = (type, fn) => root.addEventListener(type, fn);
  on("click", (e) => {
    const b = e.target.closest("[data-pick]");
    if (b) pick(b.dataset.pick);
    else if (root.classList.contains("speaking")) say.finish?.();
  });
  // the eyes follow you
  const irises = root.querySelectorAll(".iris");
  const head = root.querySelector(".head");
  on("pointermove", (e) => {
    if (calm.matches) return;
    const r = head.getBoundingClientRect();
    const dx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / 420));
    const dy = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height * 0.62) / 320));
    irises.forEach((i) => (i.style.transform = `translate(${dx * 5}px,${dy * 1.8}px)`));
    const s = $(".stage").getBoundingClientRect();
    aim.x = Math.max(-1, Math.min(1, ((e.clientX - s.left) / s.width) * 2 - 1));
    aim.y = Math.max(-1, Math.min(1, ((e.clientY - s.top) / s.height) * 2 - 1));
    if (!drifting) drifting = requestAnimationFrame(drift);
  });
  const layers = [...root.querySelectorAll(".deep")];
  const aim = { x: 0, y: 0 };
  const eye = { x: 0, y: 0 };
  let drifting = 0;
  function drift() {
    eye.x += (aim.x - eye.x) * 0.08;
    eye.y += (aim.y - eye.y) * 0.08;
    const depth = [[-7, -4], [-14, -7], [9, 4], [24, 6]];
    layers.forEach((l, i) => (l.style.transform = `translate(${(-eye.x * depth[i][0]).toFixed(2)}px,${(-eye.y * depth[i][1]).toFixed(2)}px)`));
    const more = Math.abs(aim.x - eye.x) + Math.abs(aim.y - eye.y) > 0.004;
    drifting = more && root.classList.contains("live") ? requestAnimationFrame(drift) : 0;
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
  return {
    start() {
      root.classList.add("live");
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
      root.classList.remove("live");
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
