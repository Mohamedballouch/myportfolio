// During each answer, the case plays out as shadows on the wall. One small shadow play per project.
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const env = (x, y, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-26-17h52v34h-52z"/><path d="M-24-15L0 3l24-18" fill="none" class="cut"/></g>`;
const person = (x, y, s = 1, hat = false) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 0c0-34 4-58 22-58s22 24 22 58z"/><circle cy="-72" r="13"/>${hat ? '<path d="M-25-78c12-8 38-8 50 0-10 6-40 6-50 0z"/><path d="M-13-80c-1-18 5-22 13-20 8-2 14 2 13 20z"/>' : ""}</g>`;

export const SHADOWS = {
  "insurance-rag": `
    <path d="M40 150h130v230H40z"/><g class="s-drawer"><path d="M30 206h150v62H30z"/><path d="M52 176h34v34H52zM92 164h40v46H92zM136 180h26v30h-26z"/></g>
    ${range(4, (i) => `<g class="s-fly" style="--d:${i * 0.9}s"><path d="M-22-28h44v56h-44z"/><path d="M-13-14h26M-13-4h26M-13 6h18" class="cut"/></g>`)}
    <g class="s-lens"><path fill-rule="evenodd" d="M300 60a62 62 0 1 1-.1 0zM300 74a48 48 0 1 0 .1 0z"/><path d="M340 168l52 58-16 15-52-58z"/><path d="M272 104h56M272 122h56M272 140h34" class="ink"/></g>`,
  agents: `
    ${range(3, (i) => `<g class="s-pop" style="--d:${i * 0.55}s">${person(80 + i * 122, 380, 1.75, true)}<g transform="translate(${118 + i * 122} 236) rotate(${[-8, 6, -4][i]})"><path d="M-20-28h40v56h-40z"/><path d="M-11-14h22M-11-4h22M-11 6h14" class="cut"/></g></g>`)}
    ${range(4, (i) => `<g class="s-bell" style="--d:${i * 0.22}s"><path d="M${56 + i * 94} 40h8v22h-8z"/><path d="M${34 + i * 94} 104c2-30 8-44 26-44s24 14 26 44z"/><circle cx="${60 + i * 94}" cy="110" r="7"/></g>`)}`,
  archive: `
    <g class="s-reel" style="transform-origin:122px 130px"><path fill-rule="evenodd" d="M122 32a98 98 0 1 1-.1 0z${range(5, (i) => {
      const a = (i / 5) * Math.PI * 2;
      const x = 122 + Math.cos(a) * 56;
      const y = 130 + Math.sin(a) * 56;
      return `M${x.toFixed(1)} ${(y - 21).toFixed(1)}a21 21 0 1 0 .1 0z`;
    })}"/></g>
    <g class="s-reel two" style="transform-origin:290px 168px"><path fill-rule="evenodd" d="M290 98a70 70 0 1 1-.1 0z${range(5, (i) => {
      const a = (i / 5) * Math.PI * 2;
      const x = 290 + Math.cos(a) * 40;
      const y = 168 + Math.sin(a) * 40;
      return `M${x.toFixed(1)} ${(y - 15).toFixed(1)}a15 15 0 1 0 .1 0z`;
    })}"/></g>
    <g class="s-strip"><path d="M-80 286h640v78H-80z"/>${range(16, (i) => `<path d="M${-72 + i * 40} 292h16v8h-16zM${-72 + i * 40} 350h16v8h-16zM${-74 + i * 40} 306h32v38h-32z" class="hole"/>`)}</g>
    <path d="M176 280h70v90h-70z" class="ring"/>`,
  chart: `
    <path d="M30 60h10v300H30zM30 350h340v10H30z"/>
    ${[90, 140, 116, 196, 170, 262].map((h, i) => `<path class="s-bar" style="--d:${i * 0.16}s" d="M${62 + i * 50} ${350 - h}h34v${h}h-34z"/>`).join("")}
    <g class="s-scan"><path fill-rule="evenodd" d="M0-58a58 58 0 1 1-.1 0zM0-44a44 44 0 1 0 .1 0z"/><path d="M38 38l54 58-14 13-54-58z"/></g>`,
  churn: `
    <path fill-rule="evenodd" d="M290 80h100v300H290zM304 94h72v286h-72z"/><path d="M304 94l34 18v268h-34z"/>
    ${range(3, (i) => `<g class="s-bob" style="--d:${i * 0.5}s">${person(44 + i * 56, 380, 1.15)}</g>`)}
    <g class="s-leave">${person(0, 380, 1.45)}<path d="M-6-20h12v-44h-12zM-6-2h12v-10h-12z" transform="translate(0 246)" class="s-mark"/></g>`,
  bertopic: `
    ${range(15, (i) => {
      const c = i % 3;
      const x = [92, 210, 318][c] + ((i * 37) % 50) - 25;
      const y = [150, 290, 130][c] + ((i * 53) % 70) - 35;
      return `<g class="s-sort" style="--x:${((i * 89) % 340) - 170 + (200 - x) * 0.5}px;--y:${((i * 61) % 260) - 130}px;--r:${((i * 47) % 120) - 60}deg;--d:${(i % 5) * 0.08}s">${env(x, y, ((i * 13) % 24) - 12)}</g>`;
    })}`,
  electricity: `
    ${[70, 330].map((x) => `<path d="M${x - 5} 60h10l34 320h-16l-23-220-23 220h-16zM${x - 62} 112h124v9H${x - 62}zM${x - 44} 166h88v9H${x - 44}zM${x - 26} 250h52v7h-52z"/>`).join("")}
    <path d="M10 120c60 60 120 60 180 0s120-60 200 0M-30 176c80 50 200 50 260 0" class="ink thin"/>
    <path d="M8 116Q200 190 392 116M26 170Q200 236 374 170" class="ink thin"/>
    ${range(4, (i) => `<circle r="9" class="s-spark" style="--d:${i * 0.5}s"/>`)}
    <g class="s-bulb"><path d="M200 250c34 0 56 24 56 54 0 26-22 36-26 58h-60c-4-22-26-32-26-58 0-30 22-54 56-54z"/><path d="M174 368h52v9h-52zM180 382h40v9h-40z"/></g>`,
  "social-data": `
    <path fill-rule="evenodd" d="M44 110c0-12 8-20 20-20h92c12 0 20 8 20 20v250c0 12-8 20-20 20H64c-12 0-20-8-20-20zM58 116h104v222H58z"/>
    <path d="M70 134h80v34H70zM70 180h80v34H70zM70 226h80v34H70zM70 272h80v34H70z"/>
    ${range(4, (i) => `<g class="s-rise" style="--d:${i * 0.8}s;--x:${[0, 36, -10, 24][i]}px"><path d="M0 26C-34 2-30-24-14-24c8 0 12 6 14 10 2-4 6-10 14-10C30-24 34 2 0 26z"/></g>`)}
    ${range(3, (i) => `<g class="s-rise" style="--d:${0.4 + i * 1.1}s;--x:${[90, 60, 104][i]}px"><path d="M-40-28h80c6 0 10 4 10 10v34c0 6-4 10-10 10h-50l-20 20v-20h-10c-6 0-10-4-10-10v-34c0-6 4-10 10-10z"/><path d="M-32-12h62M-32 2h44" class="cut"/></g>`)}`,
};
