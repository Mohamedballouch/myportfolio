// Lights out: find eight projects by torchlight, or throw the breaker and see the whole room.
import "./lights-out.css";
import { projects } from "../content.js";
import { escapeHTML as esc } from "../views.js";
import { caseHTML, contactHTML, projectTitle } from "./cards.js";
import { words } from "./copy.js";
import { THINGS, ROOMS, cat, room } from "./room-art.js";
import { sfx } from "./sound.js";

export function mount(root, lang) {
  let say = words[lang];
  const title = (id) => projectTitle(id, lang);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  root.innerHTML = `
  <div class="room">
    <div class="back"></div>
    ${THINGS.map((t) => `<button type="button" class="thing" data-thing="${t.id}">
      <svg class="sh" viewBox="0 0 ${t.w} ${t.h}" aria-hidden="true"></svg>
      <svg class="art" viewBox="0 0 ${t.w} ${t.h}" aria-hidden="true"></svg>
      <span class="tag"></span><b class="tent" hidden></b></button>`).join("")}
    <div class="cat">${cat}</div>
  </div>
  <div class="warm"></div><div class="night"></div>
  <div class="eyes" aria-hidden="true"><i></i><i></i></div><div class="name" aria-hidden="true"></div>
  <header><h1 id="hero-title"></h1><p></p></header>
  <div class="bar">
    <ol class="slots" aria-hidden="true">${THINGS.map(() => "<li></li>").join("")}</ol>
    <p class="count" role="status"></p>
    <button type="button" class="switch"><i aria-hidden="true"></i><span></span></button>
  </div>
  <aside class="card" hidden><div class="in"></div></aside>`;
  const $ = (s) => root.querySelector(s);
  const things = THINGS.map((t) => ({ ...t, el: $(`[data-thing="${t.id}"]`) }));
  const found = [];
  let inHand = null; // the project on the card, or "contact"
  const torch = { x: 0, y: 0, tx: 0, ty: 0 };
  let auto = true;
  let on = false;
  let R = 200;
  let k = 1;
  let box = { x: 0, y: 0 };
  let kitty = { x: 0, y: 0 };
  let vw = 1;
  let vh = 1;

  function layout() {
    vw = root.clientWidth || 360;
    vh = root.clientHeight || 640;
    const bar = $(".bar").offsetHeight;
    const aspect = vw / vh;
    const name = aspect >= 1.25 ? "wide" : aspect >= 0.72 ? "mid" : "tall";
    const r = ROOMS[name];
    root.dataset.room = name;
    // the room fits under the words, whatever the window's shape
    const head = $("header").offsetHeight + $("header").offsetTop + 10;
    k = Math.min(vw / r.w, (vh - bar) / (r.h - 20), (vh - bar - head) / (r.h - r.top - 20));
    box = { x: (vw - r.w * k) / 2, y: vh - bar - (r.h - 20) * k };
    const el = $(".room");
    el.style.width = `${r.w}px`;
    el.style.height = `${r.h}px`;
    el.style.transform = `translate(${box.x}px,${box.y}px) scale(${k})`;
    const back = $(".back");
    if (back.dataset.room !== name) {
      back.dataset.room = name;
      back.innerHTML = room(1500 + r.dado, 1500 + r.floor);
      back.style.cssText = `left:${r.w / 2 - 2500}px;top:-1500px`;
    }
    for (const t of things) {
      const [x, y, s] = t[name];
      t.cx = box.x + (x + (t.w * s) / 2) * k;
      t.cy = box.y + (y + (t.h * s) / 2) * k;
      t.reach = (Math.min(t.w, t.h) * s * k) / 2;
      t.foot = box.y + (y + t.h * s * (["churn", "archive", "insurance-rag"].includes(t.id) && name !== "tall" ? 0.62 : 1)) * k;
      t.el.style.cssText = `left:${x}px;top:${y}px;width:${t.w * s}px;height:${t.h * s}px;--k:${Math.min(2.6, 1 / k)}`;
    }
    const [cx, cy, cs] = r.cat;
    $(".cat").style.cssText = `left:${cx}px;top:${cy}px;transform:scale(${cs})`;
    kitty = { x: box.x + (cx + 61 * cs) * k, y: box.y + (cy + 47 * cs) * k };
    $(".eyes").style.transform = `translate(${kitty.x}px,${kitty.y}px) scale(${k * cs})`;
    R = Math.max(112, Math.min(250, Math.min(vw, vh) * 0.29));
    root.style.setProperty("--r", `${R}px`);
    const night = $(".night");
    night.style.width = `${vw * 2 + 8}px`;
    night.style.height = `${vh * 2 + 8}px`;
    night.style.margin = `${-vh - 4}px 0 0 ${-vw - 4}px`;
  }

  function paint() {
    const at = `translate3d(${torch.x}px,${torch.y}px,0)`;
    $(".night").style.transform = at;
    $(".warm").style.transform = at;
    for (const t of things) {
      const dx = t.cx - torch.x;
      const dy = t.cy - torch.y;
      const d = Math.hypot(dx, dy);
      const lit = on || d < R * 0.62 + t.reach * 0.55;
      if (lit !== t.lit) t.el.classList.toggle("lit", (t.lit = lit));
      if (on) {
        if (t.sh !== "on") t.el.firstElementChild.style.transform = "translate(9px,12px)";
        t.sh = "on";
      } else if (d < R * 2.4) {
        t.sh = "";
        t.el.firstElementChild.style.transform = `translate(${((dx / R) * 15).toFixed(1)}px,${((dy / R) * 13 + 4).toFixed(1)}px)`;
      }
    }
    // the name of what the torch is on, above the darkness so it stays readable
    const name = $(".name");
    const best = on ? null : things.filter((t) => t.lit).sort((a, b) => Math.hypot(a.cx - torch.x, a.cy - torch.y) - Math.hypot(b.cx - torch.x, b.cy - torch.y))[0];
    if (best !== name.now) {
      name.now = best;
      name.classList.toggle("show", Boolean(best));
      if (best) name.textContent = title(best.id);
    }
    if (best) name.style.transform = `translate(-50%, 0) translate3d(${Math.max(96, Math.min(vw - 96, best.cx))}px,${Math.min(best.foot + 6, vh - $(".bar").offsetHeight - name.offsetHeight - 6)}px,0)`;
    const seen = on || Math.hypot(kitty.x - torch.x, kitty.y - torch.y) < R * 0.9;
    $(".eyes").classList.toggle("off", seen);
  }

  function lights(v) {
    on = v;
    root.dataset.lights = v ? "on" : "off";
    label();
    paint();
  }
  // everything on screen that depends on the light or the language
  function label() {
    const w = on ? say.lit : say.dark;
    $("header h1").textContent = w.title;
    const [first, ...rest] = w.intro.split(/(?<=\.) /);
    $("header p").innerHTML = `<span class="first">${esc(first)} </span>${esc(rest.join(" "))}`;
    $(".switch span").textContent = w.button;
    $(".count").textContent = say.found(found.length);
    $(".card").setAttribute("aria-label", say.card);
  }
  function draw() {
    for (const t of things) {
      const art = t.art(lang);
      t.el.setAttribute("aria-label", title(t.id));
      t.el.querySelector(".sh").innerHTML = art;
      t.el.querySelector(".art").innerHTML = art;
      t.el.querySelector(".tag").textContent = title(t.id);
    }
    $(".name").now = undefined;
  }
  function pick(id) {
    const t = things.find((q) => q.id === id);
    if (!found.includes(id)) found.push(id);
    const n = found.indexOf(id) + 1;
    const tent = t.el.querySelector(".tent");
    tent.hidden = false;
    tent.textContent = n;
    root.querySelectorAll(".slots li").forEach((li, i) => {
      li.textContent = found[i] ? i + 1 : "";
      li.classList.toggle("full", Boolean(found[i]));
    });
    label();
    inHand = id;
    if (found.length === 8 && !on) lights(true);
    fill();
    show();
  }
  function fill() {
    if (inHand === "contact") {
      $(".card .in").innerHTML = `${contactHTML(lang)}<div class="row"><button type="button" data-close>${say.putDown}</button></div>`;
      return;
    }
    const power = inHand === "electricity" && !on;
    $(".card .in").innerHTML = `<p class="disc" aria-hidden="true">${found.indexOf(inHand) + 1}</p>${caseHTML(projects.find((p) => p.id === inHand), lang)}
      <div class="row"><button type="button" data-close>${on ? say.putDown : say.keepLooking}</button>${power ? `<button type="button" data-power class="hot">${say.breaker}</button>` : ""}${found.length === 8 ? `<button type="button" data-call class="hot">${say.write}</button>` : ""}</div>`;
  }
  function show() {
    const c = $(".card");
    c.hidden = false;
    sfx.paper();
    c.scrollTop = 0;
    c.style.animation = "none";
    void c.offsetWidth;
    c.style.animation = "";
    root.dataset.card = "true";
    const h = $(".card h2");
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
  function shut() {
    if (!inHand) return;
    const held = $(".card").contains(document.activeElement);
    $(".card").hidden = true;
    root.dataset.card = "false";
    if (held) (things.find((t) => t.id === inHand)?.el ?? $(".switch")).focus({ preventScroll: true });
    inHand = null;
  }

  const listen = (type, fn) => root.addEventListener(type, fn);
  const aim = (e) => {
    if (e.target.closest?.(".card,.bar")) return;
    const r = root.getBoundingClientRect();
    auto = false;
    torch.tx = e.clientX - r.left;
    torch.ty = e.clientY - r.top - (e.pointerType === "touch" ? 46 : 0);
    if (calm.matches) {
      torch.x = torch.tx;
      torch.y = torch.ty;
      paint();
    }
  };
  listen("pointermove", aim);
  listen("pointerdown", aim);
  listen("click", (e) => {
    const b = e.target.closest("button");
    if (!b) {
      if (!e.target.closest(".card")) shut();
      return;
    }
    if (b.dataset.thing) pick(b.dataset.thing);
    else if (b.classList.contains("switch")) {
      sfx.clunk();
      lights(!on);
    }
    else if ("close" in b.dataset) shut();
    else if ("power" in b.dataset) {
      shut();
      sfx.clunk();
      lights(true);
    } else if ("call" in b.dataset) {
      inHand = "contact";
      fill();
      show();
    }
  });
  listen("focusin", (e) => {
    const t = things.find((q) => q.el === e.target);
    if (!t || !t.el.matches(":focus-visible")) return;
    auto = false;
    torch.tx = t.cx;
    torch.ty = t.cy;
    if (calm.matches) {
      torch.x = t.cx;
      torch.y = t.cy;
      paint();
    }
  });

  let raf = 0;
  let running = false;
  let t0 = 0;
  let last = 0;
  function frame(now) {
    if (auto) {
      // until you take the torch, it wanders from one thing to the next
      const s = Math.max(0, (now - t0) / 1000);
      const order = ["chart", "agents", "insurance-rag", "churn", "bertopic", "archive", "electricity", "social-data"].map((id) => things.find((t) => t.id === id));
      const i = Math.floor(s / 1.9);
      const f = Math.min(1, ((s / 1.9) % 1) * 1.7);
      const ease = f * f * (3 - 2 * f);
      const a = order[i % 8];
      const b = order[(i + 1) % 8];
      torch.tx = a.cx + (b.cx - a.cx) * ease + Math.sin(s * 2.1) * 8;
      torch.ty = a.cy + (b.cy - a.cy) * ease + Math.cos(s * 1.7) * 8;
    }
    const ease = 1 - Math.exp(-Math.min(0.1, Math.max(0, (now - last) / 1000)) * 14);
    last = now;
    torch.x += (torch.tx - torch.x) * ease;
    torch.y += (torch.ty - torch.y) * ease;
    paint();
    if (running) raf = requestAnimationFrame(frame);
  }
  const ro = new ResizeObserver(() => {
    layout();
    paint();
  });
  draw();
  lights(false);
  return {
    keydown(e) {
      if (e.key === "Escape") shut();
    },
    setLanguage(next) {
      lang = next;
      say = words[lang];
      draw();
      label();
      if (inHand) fill();
      layout();
      paint();
    },
    start() {
      if (running) return;
      running = true;
      ro.observe(root);
      layout();
      const c = things.find((t) => t.id === "chart");
      if (!torch.x) Object.assign(torch, { x: c.cx, y: c.cy, tx: c.cx, ty: c.cy });
      t0 = performance.now();
      if (calm.matches) {
        paint();
        running = false;
      } else raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
    },
  };
}
