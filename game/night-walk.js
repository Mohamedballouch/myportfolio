// Night walk: a side-scrolling street. House numbers are years, lit windows are projects.
import "./night-walk.css";
import { projects } from "../content.js";
import { escapeHTML as esc } from "../views.js";
import { caseHTML, contactHTML, jobHTML, projectTitle, researchHTML, schoolHTML } from "./cards.js";
import { words } from "./copy.js";
import { CAPTIONS, DISTRICTS, STOPS } from "./places.js";
import { bayer } from "./pixel.js";
import { FAR, MID, paintBackdrop, rnd } from "./backdrop.js";
import { paintStreet, BASE, HEIGHT, WORLD } from "./street.js";
import { detective, cat, taxi, passers, tram, MAN } from "./people.js";
import { SCENES, W as SW, H as SH } from "./scenes.js";
import { chip, makeFront, makeStorm } from "./weather.js";
import { casesWith, TOOLS } from "./tools.js";
import { sfx } from "./sound.js";

export function mount(root, lang) {
  let w = words[lang];
  root.tabIndex = -1;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  root.innerHTML = `
  <canvas class="world" aria-hidden="true"></canvas>
  <div class="skyline">${CAPTIONS.map((_, i) => `<div class="cap${i ? "" : " first"}">${i ? "<h2></h2>" : '<h1 id="hero-title"></h1>'}<p></p></div>`).join("")}</div>
  <div class="marks">${STOPS.map((s) => `<button type="button" class="mark ${s.kind}" data-stop="${esc(s.id)}" tabindex="-1"><span></span></button>`).join("")}${TOOLS.map((k) => `<button type="button" class="mark tool" data-tool="${esc(k.tool)}" tabindex="-1"><span></span></button>`).join("")}</div>
  <p class="got" role="status"></p>
  <div class="hud">
    <button type="button" class="key" data-hold="-1"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M8 1v10H6V9H4V7H2V5h2V3h2V1z"/></svg></button>
    <div class="map">
      <canvas aria-hidden="true"></canvas><canvas class="me" aria-hidden="true"></canvas>
      <div class="places">${DISTRICTS.map((d) => `<button type="button" data-go="${esc(d.to)}" style="left:${((d.x - 14) / WORLD) * 100}%;width:${((d.w + 28) / WORLD) * 100}%"><b></b></button>`).join("")}</div>
    </div>
    <p class="tally" role="status"></p>
    <button type="button" class="key" data-hold="1"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4 1v10h2V9h2V7h2V5H8V3H6V1z"/></svg></button>
  </div>
  <aside class="panel" hidden><div class="paper"></div></aside>`;
  const $ = (s) => root.querySelector(s);
  const caps = [...root.querySelectorAll(".cap")];
  const panel = $(".panel");
  for (const s of STOPS) s.el = root.querySelector(`.mark[data-stop="${CSS.escape(s.id)}"]`);
  const tools = TOOLS.map((k) => ({ ...k, el: root.querySelector(`.mark[data-tool="${CSS.escape(k.tool)}"]`), found: false }));
  const got = $(".got");
  const view = $(".world");
  const g = view.getContext("2d");
  const reflect = document.createElement("canvas");
  const rg = reflect.getContext("2d");

  let street = paintStreet(STOPS, w.signs); // painted once per language: some shop signs are words
  const crowd = passers();
  const rails = tram();
  const hero = detective();
  const puss = cat();
  const chipArt = chip();
  const storm = makeStorm();
  const touch = matchMedia("(pointer: coarse)").matches;
  const cab = taxi();
  const cabHeads = (() => {
    const c = document.createElement("canvas");
    c.width = 90;
    c.height = 26;
    const x = c.getContext("2d");
    for (let i = 0; i < 90; i++)
      for (let j = 0; j < 26; j++) {
        const half = 2 + i * 0.13;
        const a = Math.max(0, 1 - Math.abs(j - 11 - i * 0.05) / half) * (1 - i / 90) * 0.6;
        if (a + bayer(i, j) * 0.2 > 0.12) {
          x.fillStyle = `rgba(255,244,196,${(Math.round(a * 6) / 10).toFixed(2)})`;
          x.fillRect(i, j, 1, 1);
        }
      }
    return c;
  })();

  let W = 360;
  let H = 215;
  let S = 4;
  let groundY = 170;
  let sky, skies, far, mid, clouds, road, fog, front;
  let pinned = false; // narrow screens: one caption at a time, fixed in place
  function layout() {
    const vw = root.clientWidth || 360;
    const vh = root.clientHeight || 640;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    S = Math.max(2, Math.min(Math.round(vh / 212), Math.floor((vw / 156) * dpr) / dpr));
    W = Math.ceil(vw / S);
    H = Math.ceil(vh / S);
    const tall = vh > vw * 1.15;
    groundY = H - (tall ? Math.max(46, Math.round(168 / S)) : 46);
    view.width = W;
    view.height = H;
    view.style.width = `${W * S}px`;
    view.style.height = `${H * S}px`;
    g.imageSmoothingEnabled = false;
    reflect.width = W;
    reflect.height = 90;
    root.style.setProperty("--s", `${S}px`);
    root.dataset.tall = String(tall);
    pinned = W < 240;
    root.dataset.pinned = String(pinned);

    ({ sky, skies, clouds, fog, far, mid, road } = paintBackdrop({ W, S, groundY, tall }));
    front = makeFront(H, Math.min(H, groundY + 56) + 4);

    drawMap();
    CAPTIONS.forEach((c, i) => {
      caps[i].style.width = `${Math.min(pinned ? 9999 : c.w * S - 20, vw - 32, i ? 580 : 620)}px`;
    });
  }
  function drawMap() {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const mapEl = $(".map canvas");
    const mw = Math.max(200, $(".map").clientWidth);
    mapEl.width = mw * dpr;
    mapEl.height = Math.round((mw * dpr * 118) / WORLD);
    const m = mapEl.getContext("2d");
    m.imageSmoothingQuality = "high";
    m.drawImage(street.main, 0, HEIGHT - 118, WORLD, 118, 0, 0, mapEl.width, mapEl.height);
  }
  // the parts that are only words
  function label() {
    caps.forEach((el, i) => {
      el.firstElementChild.textContent = w.captions[i][0];
      el.lastElementChild.textContent = w.captions[i][1];
    });
    for (const s of STOPS) {
      s.el.setAttribute("aria-label", s.kind === "case" ? projectTitle(s.id, lang) : (w.names[s.id] ?? s.id));
      s.el.firstElementChild.textContent = w.enter[s.kind];
    }
    for (const k of tools) {
      k.el.setAttribute("aria-label", w.jumpFor(k.tool));
      k.el.firstElementChild.textContent = w.jump[touch ? "tap" : "key"];
    }
    if (lastFound) tell(lastFound);
    root.querySelectorAll("[data-go]").forEach((b, i) => {
      const [when, name] = w.districts[i];
      b.firstElementChild.textContent = when;
      b.setAttribute("aria-label", /\d/.test(when) ? `${w.walkTo(name)}, ${when}` : w.walkTo(name));
    });
    $('[data-hold="-1"]').setAttribute("aria-label", w.walkLeft);
    $('[data-hold="1"]').setAttribute("aria-label", w.walkRight);
    panel.setAttribute("aria-label", w.panel);
    tally();
  }
  const tally = () => ($(".tally").innerHTML = `${w.opened(opened.size)}<br><b>${w.found(tools.filter((k) => k.found).length)}</b>`);
  let lastFound = null;
  const tell = (k) => (got.innerHTML = `<b>${esc(k.tool)}</b> ${esc(w.used(casesWith(k.tool).map((id) => projectTitle(id, lang))))}`);

  /* ---- actors ---- */
  const you = { x: -14, y: 0, vy: 0, v: 0, dir: 1, phase: 0, target: 74, idle: 0 };
  const kitty = { x: -44, y: 0, vy: 0, hop: 0, dir: 1, phase: 0, rest: 0 };
  const car = { x: -400, wait: 5 };
  let cam = 0;
  let ringing = 0;
  let hold = 0;
  let thunder = 0;
  let shown = 0;
  let played = false; // until the first step, Space still scrolls the page
  let wheel = 0;
  let nearStop = null;
  let open = null;
  const opened = new Set();
  const drops = Array.from({ length: 150 }, (_, i) => ({ x: rnd(i) * 500, y: rnd(i + 200) * 260, v: 210 + rnd(i + 400) * 120 }));
  const rings = Array.from({ length: 26 }, (_, i) => ({ x: rnd(i + 11) * 500, y: rnd(i + 77), t: rnd(i + 5) }));
  const puffs = [];
  const walkers = [[330, 15], [520, -19], [690, 13], [930, -16], [1130, 18], [230, -14], [820, 21]].map(([x, v]) => ({ x, v }));

  function step(dt) {
    let want = 0;
    if (hold) {
      want = hold * 78;
      you.target = null;
    } else if (Math.abs(wheel) > 1) {
      want = Math.sign(wheel) * Math.min(260, 60 + Math.abs(wheel) * 1.2);
      wheel *= Math.exp(-dt * 7);
      you.target = null;
    } else if (you.target !== null) {
      const d = you.target - you.x;
      if (Math.abs(d) < 0.8) {
        you.x = you.target;
        you.target = null;
        you.arrive?.();
        you.arrive = null;
      } else want = Math.sign(d) * Math.min(Math.max(46, Math.abs(d) * 1.5), 560);
    }
    if (open) want = 0;
    you.v += (want - you.v) * Math.min(1, dt * 14);
    if (you.target !== null && Math.abs(you.v * dt) > Math.abs(you.target - you.x)) you.x = you.target;
    else you.x += you.v * dt;
    you.x = Math.max(8, Math.min(WORLD - 60, you.x));
    if (you.target !== null && you.x <= 8 && you.target < 8) you.target = null;
    fall(dt);
    if (Math.abs(you.v) > 6 && !open && you.y === 0) {
      you.dir = Math.sign(you.v);
      const before = Math.floor(you.phase / Math.PI);
      you.phase += dt * Math.min(19, 3.4 + Math.abs(you.v) * 0.095);
      you.idle = 0;
      if (Math.floor(you.phase / Math.PI) !== before) {
        sfx.step();
        for (let i = 0; i < 3; i++) puffs.push({ x: you.x + (rnd(you.phase + i) - 0.5) * 8, y: BASE + 6, vx: (rnd(you.phase * 3 + i) - 0.5) * 26, vy: -18 - rnd(i + you.phase) * 14, t: 0 });
      }
    } else {
      you.idle += dt;
      you.phase = 0;
    }
    if (thunder > 0 && (thunder -= dt) <= 0) sfx.thunder();
    const spot = cam + W * 0.42;
    if (storm.step(dt, !open && spot > 330 && spot < 1210, W, groundY)) thunder = 1.6;
    for (const p of walkers) {
      p.x += p.v * dt;
      if (p.x > 1290 || p.x < 130) p.v = -p.v;
    }
    // the cat keeps up, then sits
    const goal = you.x - you.dir * 26;
    const gap = goal - kitty.x;
    if (Math.abs(gap) > (kitty.rest > 0.4 ? 16 : 3)) {
      const v = Math.sign(gap) * Math.min(600, 30 + Math.abs(gap) * 2.4);
      kitty.x += v * dt;
      kitty.dir = Math.sign(gap);
      kitty.phase += dt * Math.min(22, 7 + Math.abs(v) * 0.06);
      kitty.rest = 0;
    } else kitty.rest += dt;
    ringing -= dt;
    if (you.x > 1330 && !open && ringing <= 0) {
      ringing = 2.1;
      sfx.ring();
    }
    // the taxi
    if (car.wait > 0) {
      car.wait -= dt;
      if (car.wait <= 0) car.x = cam - 140;
    } else {
      car.x += 135 * dt;
      if (car.x > cam + W + 160) car.wait = 9 + rnd(car.x) * 9;
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 150 * dt;
      if (p.t > 0.28) puffs.splice(i, 1);
    }
    const lead = open && !tallView() ? W * 0.3 : W * 0.42;
    const goalCam = Math.max(0, Math.min(WORLD - W, you.x - lead + (open ? 0 : you.dir * W * 0.05)));
    cam += (goalCam - cam) * Math.min(1, dt * 5.5);
  }
  // up and down again; whatever hangs over your hat is yours
  function jump() {
    if (open || you.y > 0) return;
    if (calm.matches) {
      grab();
      return frame(performance.now());
    }
    you.vy = 158;
    kitty.hop = 0.13;
    sfx.jump();
  }
  function fall(dt) {
    if (you.y > 0 || you.vy > 0) {
      you.vy -= 520 * dt;
      you.y += you.vy * dt;
      if (you.y > 11) grab();
      if (you.y <= 0) {
        you.y = you.vy = 0;
        sfx.land();
        for (let i = 0; i < 14; i++) puffs.push({ x: you.x + (i - 6.5) * 1.6, y: BASE + 6, vx: (i - 6.5) * 9, vy: -34 - rnd(i + you.x) * 34, t: -0.12 });
      }
    }
    if (kitty.hop > 0 && (kitty.hop -= dt) <= 0) kitty.vy = 96;
    if (kitty.y > 0 || kitty.vy > 0) {
      kitty.vy -= 520 * dt;
      kitty.y = Math.max(0, kitty.y + kitty.vy * dt);
      if (!kitty.y) kitty.vy = 0;
    }
  }
  const over = (k) => !k.found && Math.abs(k.x - you.x) < 14;
  function grab() {
    const k = tools.find(over);
    if (!k) return;
    k.found = true;
    k.el.hidden = true;
    lastFound = k;
    shown = 3.4;
    tell(k);
    got.classList.add("show");
    tally();
    sfx.pick();
    for (let i = 0; i < 16; i++) puffs.push({ x: k.x, y: BASE - 62, vx: Math.cos(i * 0.39) * 52, vy: Math.sin(i * 0.39) * 52 - 20, t: -0.34, gold: true });
  }
  const tallView = () => root.dataset.tall === "true";

  function draw(t) {
    const c = Math.round(cam);
    const top = groundY - BASE;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.fillStyle = "#081a21";
    g.fillRect(0, 0, W, H);
    // the hour changes as you walk: dusk, night, then sunrise at the sea
    const ramp = (a, b, x) => {
      const f = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return f * f * (3 - 2 * f);
    };
    const eve = 1 - ramp(110, 400, cam + W * 0.42);
    const morn = ramp(1140, 1420, cam + W * 0.42);
    root.dataset.hour = morn > 0.62 ? "dawn" : "night";
    const fade = (set, x, y) => {
      g.drawImage(set.night, x, y);
      if (eve > 0) {
        g.globalAlpha = eve;
        g.drawImage(set.dusk, x, y);
      }
      if (morn > 0) {
        g.globalAlpha = morn;
        g.drawImage(set.dawn, x, y);
      }
      g.globalAlpha = 1;
    };
    fade({ night: sky, ...skies }, 0, 0);
    if (morn > 0.02) {
      const sx = Math.round(W * (tallView() ? 0.3 : 0.4) - (cam - (WORLD - W)) * 0.12);
      const sy = Math.round(groundY - 6 - morn * 46);
      for (const [r, a] of [[30, 0.1], [23, 0.16], [17, 0.3], [13, 1]]) {
        g.fillStyle = `rgba(255,${a === 1 ? 246 : 226},${a === 1 ? 208 : 160},${a * morn})`;
        for (let dy = -r; dy <= r; dy++) {
          const h = Math.floor(Math.sqrt(r * r - dy * dy));
          g.fillRect(sx - h, sy + dy, h * 2 + 1, 1);
        }
      }
    }
    const drift = Math.round((t * 3 + cam * 0.05) % 700);
    const cy = Math.round(groundY * (tallView() ? 0.16 : 0.12));
    const shift = (set, a) => {
      if (a <= 0) return;
      g.globalAlpha = a;
      for (let x = -drift; x < W; x += 700) g.drawImage(set, x, cy);
      g.globalAlpha = 1;
    };
    shift(clouds.night, 1 - Math.max(eve, morn));
    shift(clouds.dusk, eve);
    shift(clouds.dawn, morn);
    const flash = calm.matches ? 0 : storm.flash;
    if (flash > 0.01) {
      g.globalCompositeOperation = "lighter";
      g.fillStyle = `rgba(84,132,134,${0.38 * flash})`;
      g.fillRect(0, 0, W, groundY);
      g.globalCompositeOperation = "source-over";
      storm.bolt(g);
    }

    // lighthouse, at the far end of the sky
    const lx = Math.round(W * 0.9 + (WORLD - W) * FAR - cam * FAR - 6);
    const ly = groundY - 66;
    if (lx > -60 && lx < W + 260) {
      const a = calm.matches ? 2.6 : t * 0.7;
      const reach = Math.cos(a);
      const len = 260 * reach;
      const fade = g.createLinearGradient(lx + 3, 0, lx + 3 + (Math.abs(len) < 1 ? 1 : len), 0);
      fade.addColorStop(0, `rgba(255,246,208,${0.16 + 0.22 * Math.abs(reach)})`);
      fade.addColorStop(1, "rgba(255,246,208,0)");
      g.fillStyle = fade;
      g.beginPath();
      g.moveTo(lx + 3, ly + 2);
      g.lineTo(lx + 3 + len, ly - 12 - 10 * Math.abs(reach));
      g.lineTo(lx + 3 + len, ly + 16 + 6 * Math.abs(reach));
      g.fill();
      g.fillStyle = "#3c7d74";
      g.fillRect(lx, ly + 5, 7, 50);
      g.fillRect(lx - 1, ly + 30, 9, 30);
      g.fillRect(lx - 1, ly + 4, 9, 1);
      g.fillRect(lx + 1, ly - 2, 5, 1);
      g.fillStyle = "#fff6d0";
      g.fillRect(lx + 2, ly, 3, 3);
    }
    fade(far, -Math.round(cam * FAR), groundY - 84);
    if (morn > 0.05) {
      const px = Math.round(W * (tallView() ? 0.3 : 0.4) - (cam - (WORLD - W)) * 0.12);
      for (let i = 0; i < 9; i++) {
        const w = 4 + i * 2 + Math.round(Math.sin(t * 3 + i * 1.9) * 3);
        g.fillStyle = `rgba(255,246,208,${(0.75 - i * 0.05) * morn})`;
        g.fillRect(px - w + Math.round(Math.sin(t * 1.6 + i * 2.4) * 2), groundY - 9 + i, w * 2, 1);
      }
      if (!calm.matches)
        for (let i = 0; i < 4; i++) {
          const bx = ((t * (9 + i * 2) + i * 90) % (W + 60)) - 30;
          const by = groundY - 92 - i * 9 + Math.sin(t * 1.3 + i) * 4;
          const up = Math.sin(t * 9 + i * 2) > 0 ? -1 : 1;
          g.fillStyle = `rgba(255,250,235,${morn})`;
          for (const [dx, dy] of [[-3, up], [-2, 0], [-1, 0], [0, 1], [1, 0], [2, 0], [3, up]]) g.fillRect(Math.round(bx + dx), Math.round(by + dy), 1, 1);
        }
    }
    fade(mid, -Math.round(cam * MID), groundY - 96);
    const mist = 1 - morn * 0.75;
    g.globalAlpha = mist;
    for (let x = -Math.round((t * 5 + cam * 0.5) % 512); x < W; x += 512) g.drawImage(fog, x, groundY - 44);
    g.globalAlpha = 1;
    if (!calm.matches) {
      const run = (t * 74) % 2600;
      const tx = Math.round(1900 - run - cam * 0.62);
      if (tx > -180 && tx < W + 10) g.drawImage(rails, tx, groundY - 42);
    }
    fade({ night: street.main, dusk: street.dusk, dawn: street.dawn }, -c, top);
    // light spills out of everything that shines
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = (1 - morn * 0.75) * (0.86 + (calm.matches ? 0 : Math.sin(t * 9) * 0.02 + Math.sin(t * 2.3) * 0.03));
    g.drawImage(street.glow, -c, top);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";

    // living details
    const u = (y) => groundY - y;
    if (Math.sin(t * 2.4) < 0) {
      g.fillStyle = "#4a2a26";
      g.fillRect(462 + 66 - c, u(130), 2, 2);
    }
    for (let i = 0; i < 3; i++) {
      const f = calm.matches ? 1 : Math.floor(t * (5 + i * 2) + i * 3) % 5;
      g.fillStyle = ["#7fb7a4", "#cfe2b0", "#5d9c90", "#e6dfba", "#9ac7a0"][(f + i) % 5];
      g.fillRect(330 + 34 + i * 14 - c, u(19), 11, 8);
      g.fillStyle = "#0a181e";
      g.fillRect(330 + 36 + ((f * 3 + i) % 6) + i * 14 - c, u(17), 3, 6);
      g.fillRect(330 + 38 + i * 14 - c, u(11), 3, 1);
    }
    const ring = Math.floor(t * 12) % 24;
    if (!calm.matches && ring < 12 && !open) {
      g.fillStyle = "#fff6d0";
      const j = ring % 2;
      for (const [a, b] of [[-5, 52], [-8, 47], [27, 52], [30, 47]]) g.fillRect(1450 + a + (a < 0 ? -j : j) - c, u(b), 2, 1);
      g.fillStyle = "#ffedb8";
      g.fillRect(1450 + 8 - c, u(28), 6, 5);
      g.fillStyle = "#1a383e";
      g.fillRect(1450 + 8 + j - c, u(28) - 1, 5, 2);
    }
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.6 + i * 0.25) % 1;
      g.fillStyle = `rgba(230,223,186,${0.5 * (1 - k)})`;
      g.fillRect(1497 + (i % 2) * 6 + Math.round(Math.sin(k * 6 + i)) - c, u(17 + k * 12), 1, 2);
    }
    if (nearStop && !open) {
      const s = nearStop;
      if (s.kind === "case") {
        g.fillStyle = Math.sin(t * 6) > 0 ? "#fff6d0" : "#ee7a50";
        const h = s.y;
        g.fillRect(s.x - 12 - c, u(h - 2), 24, 1);
        g.fillRect(s.x - 12 - c, u(h - 26), 24, 1);
        g.fillRect(s.x - 12 - c, u(h - 2), 1, 24);
        g.fillRect(s.x + 11 - c, u(h - 2), 1, 25);
      }
    }

    // passers-by, cat, then the walker
    const lit = (x) => {
      const v = street.light[(BASE - 14) * WORLD + Math.max(0, Math.min(WORLD - 1, Math.round(x)))];
      return v < 0.75 ? 0 : v < 2 ? 1 : 2;
    };
    const sprite = (img, x, y, dir, cx) => {
      g.save();
      g.translate(Math.round(x) - c, y);
      if (dir < 0) g.scale(-1, 1);
      g.drawImage(img, -cx, 0);
      g.restore();
    };
    if (!calm.matches)
      walkers.forEach((p, i) => {
        if (p.x < c - 20 || p.x > c + W + 20) return;
        g.fillStyle = "rgba(6,16,20,.45)";
        g.fillRect(Math.round(p.x) - 6 - c, groundY + 3, 13, 1);
        sprite(crowd[i % 5][lit(p.x)][Math.floor(t * 5.4 + i) % 4], p.x, groundY + 4 - 37, Math.sign(p.v), 12);
      });
    // the tools that hang over the street
    for (const k of tools) {
      const x = k.x - c;
      if (k.found || x < -20 || x > W + 20) continue;
      const y = groundY - 62 + (calm.matches ? 0 : Math.round(Math.sin(t * 2.4 + k.x) * 2));
      g.globalAlpha = calm.matches ? 1 : 0.86 + Math.sin(t * 5 + k.x) * 0.14;
      g.drawImage(chipArt, x - 16, y - 16);
      g.globalAlpha = 1;
    }
    g.fillStyle = "rgba(6,16,20,.5)";
    g.fillRect(Math.round(kitty.x) - 7 - c, groundY + 5, 13, 1);
    g.fillRect(Math.round(you.x) - 9 - c, groundY + 6, 19, 1);
    g.fillRect(Math.round(you.x) - 7 - c, groundY + 7, 15, 1);
    if (kitty.y > 0) sprite(puss.walk[lit(kitty.x)][0], kitty.x, groundY - 6 - Math.round(kitty.y), kitty.dir, 9);
    else if (kitty.rest > 0.25) sprite(puss.sit[lit(kitty.x)][Math.floor(t * 1.6) % 2], kitty.x, groundY - 6, you.x > kitty.x ? 1 : -1, 9);
    else sprite(puss.walk[lit(kitty.x)][Math.floor(kitty.phase) % 4], kitty.x, groundY - 6, kitty.dir, 9);
    const L = lit(you.x);
    const img = you.y > 0 ? hero.jump[L][you.vy > 0 ? 0 : 1] : Math.abs(you.v) > 6 ? hero.walk[L][Math.floor((you.phase / (Math.PI * 2)) * 8) % 8] : hero.idle[L][you.idle % 4.2 > 4.05 ? 2 : Math.floor(you.idle * 1.1) % 2];
    sprite(img, you.x, groundY + 7 - MAN.h - Math.round(you.y), you.dir, MAN.cx);
    for (const p of puffs) {
      g.fillStyle = p.gold ? "#ffe9a6" : "rgba(214,230,200,.8)";
      g.fillRect(Math.round(p.x) - c, Math.round(p.y + top), p.gold ? 2 : 1, p.gold ? 2 : 1);
    }
    g.globalAlpha = 1 - morn * 0.85;
    g.drawImage(street.cones, -c, top);
    g.globalAlpha = mist * 0.8;
    for (let x = -Math.round((t * 9 + cam * 1.1) % 512); x < W; x += 512) g.drawImage(fog, x, groundY - 15);
    g.globalAlpha = 1;
    // one warm wash over the evening and the morning, so sky and street belong together
    if (eve > 0.01 || morn > 0.01) {
      g.globalCompositeOperation = "soft-light";
      g.fillStyle = eve > 0.01 ? `rgba(255,120,80,${0.5 * eve})` : `rgba(255,190,130,${0.6 * morn})`;
      g.fillRect(0, 0, W, groundY + 12);
      g.globalCompositeOperation = "source-over";
    }
    if (flash > 0.01) {
      g.globalCompositeOperation = "lighter";
      g.fillStyle = `rgba(70,104,104,${0.26 * flash})`;
      g.fillRect(0, 0, W, groundY + 12);
      g.globalCompositeOperation = "source-over";
    }

    // wet road
    const ry = groundY + HEIGHT - BASE;
    const rh = H - ry;
    if (rh > 0) {
      rg.setTransform(1, 0, 0, -1, 0, 90);
      rg.drawImage(view, 0, groundY - 88, W, 90, 0, 0, W, 90);
      g.fillStyle = "#0b222a";
      g.fillRect(0, ry, W, rh);
      for (let i = 0; i < rh; i++) {
        const sy = Math.min(89, Math.round(i * 1.55));
        const w = calm.matches ? 0 : Math.round(Math.sin(i * 0.9 + t * 2.1) * (0.6 + i * 0.045));
        g.globalAlpha = Math.max(0.12, 0.8 - (i / rh) * 0.45);
        g.drawImage(reflect, 0, sy, W, 1, w, ry + i, W, 1);
      }
      g.globalAlpha = 1;
      for (let x = -(c % 256); x < W; x += 256) for (let y = 0; y < rh; y += 60) g.drawImage(road, x, ry + y);
      if (!calm.matches)
        for (const r of rings) {
          r.t += 0.022;
          if (r.t > 1) {
            r.t = 0;
            r.x = Math.random() * W + c;
            r.y = Math.random();
          }
          const w = 1 + Math.floor(r.t * 7);
          const x = Math.round(r.x - c);
          const y = ry + 2 + Math.floor(r.y * (rh - 4));
          g.fillStyle = `rgba(207,226,210,${0.5 * (1 - r.t)})`;
          g.fillRect(x - w, y, 2, 1);
          g.fillRect(x + w - 1, y, 2, 1);
          if (w > 2) {
            g.fillRect(x - w + 2, y - 1, w * 2 - 3, 1);
            g.fillRect(x - w + 2, y + 1, w * 2 - 3, 1);
          }
        }
    }
    if (car.wait <= 0) {
      const x = Math.round(car.x - c);
      const y = ry - 9;
      const b = Math.floor(t * 9) % 2;
      g.fillStyle = "rgba(4,12,16,.6)";
      g.fillRect(x + 4, y + 23, 52, 2);
      g.drawImage(cab, x, y + (b && Math.floor(t * 3) % 3 === 0 ? 1 : 0));
      g.drawImage(cabHeads, x + 55, y + 2);
      g.fillStyle = "rgba(207,226,210,.55)";
      for (let i = 0; i < 6; i++) g.fillRect(x + 6 - i * 3 - (b ? 1 : 0), y + 22 - ((i * 3 + Math.floor(t * 20)) % 7), 2, 1);
    }
    front(g, cam, W);
    if (!calm.matches) {
      const wet = Math.min(1 - eve * 0.7, 1 - morn * 1.15);
      for (let i = 0; i < drops.length * wet; i++) {
        const d = drops[i];
        const x = ((((d.x - c * 1.15 - d.y * 0.2) % (W + 20)) + W + 20) % (W + 20)) - 10;
        g.fillStyle = d.v > 280 ? "rgba(214,232,214,.42)" : "rgba(150,196,186,.32)";
        const l = d.v > 280 ? 6 : 4;
        g.fillRect(Math.round(x), Math.round(d.y), 1, l >> 1);
        g.fillRect(Math.round(x) - 1, Math.round(d.y) + (l >> 1), 1, l >> 1);
      }
    }
  }

  function place() {
    const c = Math.round(cam);
    const now = CAPTIONS.findLastIndex((s) => s.x <= you.x + 26);
    caps.forEach((el, i) => {
      if (pinned) {
        el.style.transform = "";
        el.classList.toggle("now", i === now || (now < 0 && i === 0));
      } else el.style.transform = `translate3d(${(CAPTIONS[i].x - c) * S}px,0,0)`;
    });
    for (const s of STOPS) {
      const x = (s.x - c) * S;
      const seen = x > -80 && x < W * S + 80;
      s.el.style.visibility = seen ? "visible" : "hidden";
      if (seen) s.el.style.transform = `translate3d(${x}px,${(groundY - s.y) * S}px,0)`;
    }
    for (const k of tools) {
      const x = (k.x - c) * S;
      const seen = !k.found && x > -80 && x < W * S + 80;
      k.el.style.visibility = seen ? "visible" : "hidden";
      if (seen) k.el.style.transform = `translate3d(${x}px,${(groundY - 74) * S}px,0)`;
      k.el.classList.toggle("near", seen && Math.abs(k.x - you.x) < 24);
    }
    if (got.classList.contains("show")) {
      const half = got.offsetWidth / 2 + 10;
      const x = Math.max(half, Math.min(W * S - half, (you.x - c) * S));
      const y = Math.max(got.offsetHeight + 10, (groundY - 78) * S);
      got.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-100%)`;
    }
    $(".me").style.left = `${(you.x / WORLD) * 100}%`;
  }

  /* ---- opening things ---- */
  let film = null;
  let filmStart = 0;
  function fill() {
    const p = projects.find((q) => q.id === open.id);
    const card = p
      ? caseHTML(p, lang)
      : { inpt: schoolHTML, lab: researchHTML, phone: contactHTML }[open.id]?.(lang) ?? jobHTML(open.id, lang);
    const next = open.kind === "phone" ? "" : `<button type="button" data-next>${nextCase() ? w.next : w.last}</button>`;
    $(".paper").innerHTML =
      `<canvas class="film" width="${SW}" height="${SH}" aria-hidden="true"></canvas>${card}<div class="row"><button type="button" data-close>${w.back}</button>${next}</div>`;
  }
  function show(stop) {
    open = stop;
    filmStart = performance.now() / 1000;
    you.v = 0;
    you.dir = stop.x >= you.x - 2 ? 1 : -1;
    if (stop.kind === "case") opened.add(stop.id);
    fill();
    film = $(".film").getContext("2d");
    playFilm(calm.matches ? 4.9 : performance.now() / 1000);
    panel.hidden = false;
    sfx.paper();
    panel.scrollTop = 0;
    root.dataset.open = "true";
    tally();
    $(".paper h2")?.setAttribute("tabindex", "-1");
    $(".paper h2")?.focus({ preventScroll: true });
  }
  // A project shows its own scene; a door shows the building it belongs to.
  function playFilm(t) {
    if (!film || !open) return;
    const show = SCENES[open.id];
    if (show) return show(film, calm.matches ? t : Math.max(0, t - filmStart), w.departments);
    film.drawImage(open.kind === "phone" ? skies.dawn : sky, 0, Math.max(0, sky.height - SH), SW, SH, 0, 0, SW, SH);
    film.drawImage(open.kind === "phone" ? street.dawn : street.main, Math.round(open.x - SW / 2), BASE + 8 - SH, SW, SH, 0, 0, SW, SH);
  }
  function close() {
    film = null;
    open = null;
    panel.hidden = true;
    root.dataset.open = "false";
    root.focus({ preventScroll: true });
  }
  const nextCase = () => {
    const left = STOPS.filter((s) => s.kind === "case" && !opened.has(s.id) && s !== open);
    return left.find((s) => s.x > you.x) ?? left[0];
  };
  function go(x, then) {
    if (open) close();
    played = true;
    if (calm.matches) {
      got.classList.remove("show");
      you.x = x;
      cam = Math.max(0, Math.min(WORLD - W, x - W * 0.42));
      kitty.x = x - 26;
      then?.();
      frame(performance.now());
      return;
    }
    hold = 0;
    wheel = 0;
    you.target = x;
    you.arrive = then ?? null;
  }
  const visit = (s) => go(s.x - 9, () => show(s));

  /* ---- input ---- */
  const on = (el, type, fn, opt) => el.addEventListener(type, fn, opt);
  on(root, "click", (e) => {
    const b = e.target.closest("button");
    if (!b) {
      if (e.target.closest(".panel")) return;
      const r = root.getBoundingClientRect();
      const x = (e.clientX - r.left) / S + cam;
      const up = groundY - (e.clientY - r.top) / S;
      if (Math.abs(x - you.x) < 13 && up > -10 && up < 44) return jump();
      go(Math.max(10, Math.min(WORLD - 62, x)));
      return;
    }
    if (b.dataset.tool) go(TOOLS.find((k) => k.tool === b.dataset.tool).x, jump);
    else if (b.dataset.stop) visit(STOPS.find((s) => s.id === b.dataset.stop));
    else if (b.dataset.go) {
      go(STOPS.find((s) => s.id === b.dataset.go).x - 16);
    } else if ("close" in b.dataset) close();
    else if ("next" in b.dataset) visit(nextCase() ?? STOPS.at(-1));
  });
  for (const b of root.querySelectorAll("[data-hold]")) {
    on(b, "pointerdown", (e) => {
      e.preventDefault();
      if (open) close();
      if (calm.matches) return go(Math.max(10, Math.min(WORLD - 62, you.x + +b.dataset.hold * 60)));
      hold = +b.dataset.hold;
      played = true;
      b.setPointerCapture?.(e.pointerId);
    });
    for (const end of ["pointerup", "pointercancel", "lostpointercapture"]) on(b, end, () => (hold = 0));
    on(b, "keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") go(Math.max(10, Math.min(WORLD - 62, you.x + +b.dataset.hold * 60)));
    });
  }
  on(document, "keyup", (e) => {
    if (/^Arrow|^[adq]$/i.test(e.key)) hold = 0;
  });
  // Sideways scrolling walks; up and down still scrolls the page.
  on(root, "wheel", (e) => {
    if (open || calm.matches || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    wheel = Math.max(-240, Math.min(240, wheel + e.deltaX * 0.9));
  }, { passive: false });
  on(root, "focusout", () => (hold = 0));
  on(window, "blur", () => (hold = 0));

  /* ---- loop ---- */
  let raf = 0;
  let last = 0;
  let running = false;
  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0.016));
    last = now;
    if (!calm.matches) {
      step(dt);
      for (const d of drops) {
        d.y += d.v * dt;
        if (d.y > groundY + 8 + (d.v % 30)) d.y -= groundY + 30;
      }
    }
    const was = nearStop;
    nearStop = STOPS.reduce((best, s) => (Math.abs(s.x - you.x - 6) < 17 && (!best || Math.abs(s.x - you.x - 6) < Math.abs(best.x - you.x - 6)) ? s : best), null);
    if (was !== nearStop) {
      was?.el.classList.remove("near");
      nearStop?.el.classList.add("near");
    }
    if (shown > 0 && (shown -= dt) <= 0) got.classList.remove("show");
    draw(calm.matches ? 1.2 : now / 1000);
    if (film && !calm.matches) playFilm(now / 1000);
    place();
    if (nearStop && !nearStop.el.classList.contains("near")) nearStop.el.classList.add("near");
    if (running && !calm.matches) raf = requestAnimationFrame(frame);
  }
  label();
  const ro = new ResizeObserver(() => {
    layout();
    cam = Math.max(0, Math.min(WORLD - W, cam));
    if (!running || calm.matches) frame(performance.now());
  });
  {
    const me = $(".me");
    const f = hero.idle[2][0];
    me.width = f.width;
    me.height = f.height;
    me.getContext("2d").drawImage(f, 0, 0);
  }
  return {
    start() {
      if (running) return;
      running = true;
      ro.observe(root);
      layout();
      if (you.x < 0) you.target = Math.min(74, Math.round(W * 0.38));
      last = performance.now();
      if (calm.matches && you.x < 20) {
        you.x = 74;
        kitty.x = 48;
      }
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      hold = 0;
      cancelAnimationFrame(raf);
      ro.disconnect();
    },
    keydown(e) {
      if (e.key === "Escape" && open) return close();
      if (open) return;
      const d = { ArrowRight: 1, d: 1, ArrowLeft: -1, a: -1, q: -1 }[e.key.length > 1 ? e.key : e.key.toLowerCase()];
      if (d) {
        e.preventDefault();
        if (calm.matches) go(Math.max(10, Math.min(WORLD - 62, you.x + d * 40)));
        else hold = d;
        played = true;
      } else if (e.key === " " && played && !e.target.closest("button, a")) {
        e.preventDefault();
        jump();
      } else if (["Enter", "ArrowUp"].includes(e.key) && nearStop && !e.target.closest("button, a")) {
        e.preventDefault();
        visit(nearStop);
      }
    },
    setLanguage(next) {
      lang = next;
      w = words[lang];
      street = paintStreet(STOPS, w.signs);
      label();
      drawMap();
      if (open) {
        fill();
        film = $(".film").getContext("2d");
        playFilm(calm.matches ? 4.9 : performance.now() / 1000);
      }
      if (calm.matches) frame(performance.now());
    },
  };
}
