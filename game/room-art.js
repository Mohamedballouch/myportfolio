// Eight things in a dark room, one for each project. Flat shapes, lit by the torch.
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const INK = "#17110d";
const PAPER = "#fff3d2";
const RED = "#d63a26";
const TEAL = "#0d7f86";
const WOOD = "#8a4a22";
const DEEP = "#5b2b14";
const BRASS = "#e0a93a";
const LABELS = {
  bells: {
    en: ["HR", "Purchasing", "Sea safety", "Directors"],
    fr: ["RH", "Achats", "Mer", "Direction"],
  },
  folder: { en: "Insurance", fr: "Assurance" },
};

const bells = (lang) => `
  <path d="M0 26h340v176H0z" fill="${WOOD}"/><path d="M0 26h340v9H0z" fill="#b56a35"/><path d="M0 192h340v10H0z" fill="${DEEP}"/><path d="M14 46h312v136H14z" fill="${DEEP}"/>
  ${LABELS.bells[lang].map((n, i) => {
    const x = 54 + i * 77;
    return `<g class="bell" style="--d:${i * 70}ms"><path d="M${x - 3} 40h6v26h-6z" fill="#9a9184"/><path d="M${x - 27} 104c2-26 8-42 27-42s25 16 27 42z" fill="${BRASS}"/><path d="M${x - 27} 104c2-26 8-42 27-42-12 6-16 20-16 42z" fill="#ffe09a"/><path d="M${x - 31} 102h62v7h-62z" fill="#a8741c"/><circle cx="${x}" cy="113" r="6" fill="${INK}"/></g>
    <path d="M${x - 35} 128h70v20h-70z" fill="${PAPER}"/><text x="${x}" y="143" text-anchor="middle" font-size="16" font-weight="700" fill="${INK}">${n}</text>
    <path d="M${x - 14} 154h28v22h-28z" fill="${INK}"/><path class="flag" d="M${x - 10} 157h20v16h-20z" fill="${RED}"/>`;
  }).join("")}`;

const chart = `
  <path d="M150 0l-92 34M150 0l92 34" stroke="${INK}" stroke-width="3" fill="none"/><circle cx="150" cy="2" r="5" fill="${INK}"/>
  <path d="M0 32h300v12H0zM0 252h300v12H0z" fill="${DEEP}"/><path d="M0 32h300v4H0zM0 252h300v4H0z" fill="#b56a35"/><path d="M12 44h276v208H12z" fill="${PAPER}"/><path d="M12 44h276v14H12z" fill="#e8d5a4"/>
  <path d="M40 72v150h220" stroke="${INK}" stroke-width="4" fill="none"/>
  <g class="bars">${[46, 74, 60, 104, 92, 132].map((h, i) => `<path style="--d:${i * 60}ms" d="M${54 + i * 34} ${220 - h}h22v${h}h-22z" fill="${i === 5 ? RED : TEAL}"/>`).join("")}</g>
  <g class="lens"><path d="M232 196l44 50" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M236 200l36 41" stroke="${DEEP}" stroke-width="7" stroke-linecap="round"/><circle cx="198" cy="156" r="50" fill="#dff1e4"/><path d="M160 208v-58h28v50zM198 206v-88h30v76z" fill="${TEAL}" opacity=".0"/><path d="M172 199v-62h24v69zM204 206V110h26v84z" fill="${RED}"/><circle cx="198" cy="156" r="50" fill="none" stroke="${INK}" stroke-width="11"/><circle cx="198" cy="156" r="50" fill="none" stroke="${BRASS}" stroke-width="4"/><path d="M168 134c6-12 16-18 28-19" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/></g>`;

const clips = `
  <g class="clip" style="--r:-7deg"><path d="M6 30h118v150H6z" fill="${PAPER}"/><path d="M18 44h94v12H18z" fill="${INK}"/><path d="M18 64h94v44H18z" fill="${TEAL}"/><path d="M40 108c2-20 12-26 22-26s20 6 22 26z" fill="${INK}"/><circle cx="62" cy="78" r="10" fill="${INK}"/><path d="M18 118h94M18 128h94M18 138h94M18 148h70M18 158h84" stroke="#a08c68" stroke-width="4"/></g>
  <g class="clip" style="--r:5deg"><path d="M140 6h150v96H140z" fill="#f2dfae"/><path d="M152 20h70v62h-70z" fill="${INK}"/><path d="M186 64c-20-12-24-20-24-28 0-10 14-14 24-2 10-12 24-8 24 2 0 8-4 16-24 28z" fill="${RED}"/><path d="M232 26h46M232 38h46M232 50h46M232 62h30M232 74h40" stroke="#a08c68" stroke-width="4"/></g>
  <g class="clip" style="--r:-3deg"><path d="M152 122h138v108H152z" fill="${PAPER}"/><path d="M166 138h64c6 0 10 4 10 10v28c0 6-4 10-10 10h-34l-18 18v-18h-12c-6 0-10-4-10-10v-28c0-6 4-10 10-10z" fill="${TEAL}"/><path d="M172 154h52M172 168h36" stroke="${PAPER}" stroke-width="5"/><path d="M252 142h26M252 154h26M252 166h26M252 178h18M166 214h112" stroke="#a08c68" stroke-width="4"/></g>
  <path d="M64 34L210 12M64 34L222 126" stroke="${RED}" stroke-width="3" fill="none"/>
  ${[[64, 34], [210, 12], [222, 126]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${RED}"/><circle cx="${x - 2}" cy="${y - 3}" r="3" fill="#ff9d86"/>`).join("")}`;

const fuse = `
  <g class="pipes"><path d="M92 -420h14V20H92zM132 -420h14V20h-14z" fill="#6f6a62"/><path d="M92 -420h5V20h-5zM132 -420h5V20h-5z" fill="#a49d90"/></g>
  <path d="M0 16h236v284H0z" fill="#4c5553"/><path d="M0 16h236v8H0zM0 16h8v284H0z" fill="#8d9a94"/><path d="M16 34h204v250H16z" fill="#28302f"/>
  <circle cx="82" cy="104" r="54" fill="#0f1413"/><circle cx="82" cy="104" r="47" fill="${PAPER}"/>
  <path d="M50 76h64v18H50z" fill="${INK}"/><text x="82" y="91" text-anchor="middle" font-size="17" font-weight="700" fill="#ffe09a" letter-spacing="3">2019</text>
  <g class="disc"><ellipse cx="82" cy="118" rx="36" ry="7" fill="#9a9184"/><ellipse cx="82" cy="116" rx="36" ry="7" fill="#d8d0bd"/><path class="tick" d="M78 110h8v12h-8z" fill="${RED}"/></g>
  <path d="M50 84c8-14 20-22 36-24" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".8"/>
  ${range(3, (i) => `<path d="M${32 + i * 36} 184h26v62h-26z" fill="${PAPER}"/><path d="M${32 + i * 36} 184h8v62h-8z" fill="#fff"/><path d="M${36 + i * 36} 176h18v10h-18zM${36 + i * 36} 244h18v10h-18z" fill="${BRASS}"/><path d="M${40 + i * 36} 204h10v22h-10z" fill="${i === 1 ? RED : TEAL}"/>`)}
  <path d="M158 76h44v150h-44z" fill="#0f1413"/><path d="M176 90h8v122h-8z" fill="#6f6a62"/>
  <g class="lever"><path d="M172 150h16v44h-16z" fill="#b8b0a0"/><rect x="160" y="184" width="40" height="30" rx="8" fill="${RED}"/><rect x="160" y="184" width="40" height="9" rx="4" fill="#ff8a6e"/></g>
  <text x="180" y="66" text-anchor="middle" font-size="17" font-weight="700" fill="${PAPER}">ON</text><text x="180" y="250" text-anchor="middle" font-size="17" font-weight="700" fill="${PAPER}">OFF</text>`;

const cabinet = (lang) => `
  <path d="M0 0h250v420H0z" fill="#2c5c5a"/><path d="M0 0h250v10H0zM0 0h9v420H0z" fill="#64a39a"/><path d="M234 0h16v420h-16z" fill="#173a3a"/><path d="M8 412h226v8H8z" fill="#0c2020"/>
  ${[0, 2, 3].map((i) => `<path d="M18 ${20 + i * 98}h208v88H18z" fill="#24504f"/><path d="M18 ${20 + i * 98}h208v5H18z" fill="#64a39a"/><path d="M82 ${38 + i * 98}h80v22H82z" fill="${PAPER}"/><path d="M92 ${46 + i * 98}h60v6H92z" fill="#a08c68"/><rect x="92" y="${72 + i * 98}" width="60" height="11" rx="5" fill="${BRASS}"/>`).join("")}
  <path d="M18 118h208v88H18z" fill="#0c1a1a"/>
  <g class="drawer">
    <path d="M36 84h52v60H36z" fill="#e4c47e"/><path d="M80 74h62v70H80z" fill="${PAPER}"/><path d="M92 88h38M92 98h38" stroke="#a08c68" stroke-width="4"/><path d="M90 104h42v11H90z" fill="#ffd21f"/><path d="M134 88h46v56h-46z" fill="#e4c47e"/><path d="M172 80h40v64h-40z" fill="${RED}"/>
    <path d="M6 134h238v90H6z" fill="#357370"/><path d="M6 134h238v6H6z" fill="#8cc5ba"/><path d="M78 154h92v24H78z" fill="${PAPER}"/><text x="124" y="172" text-anchor="middle" font-size="18" font-weight="700" fill="${INK}">${LABELS.folder[lang]}</text><rect x="90" y="192" width="68" height="12" rx="6" fill="${BRASS}"/></g>`;

const phone = `
  <path d="M30 40h170v240H30z" fill="${WOOD}"/><path d="M30 40h170v9H30zM30 40h9v240h-9z" fill="#b56a35"/><path d="M186 40h14v240h-14z" fill="${DEEP}"/>
  <circle cx="82" cy="34" r="25" fill="${BRASS}"/><circle cx="76" cy="27" r="11" fill="#ffe09a"/><circle cx="148" cy="34" r="25" fill="#c58f2c"/><circle cx="142" cy="27" r="9" fill="#ffe09a"/><circle cx="115" cy="46" r="7" fill="${INK}"/>
  <circle cx="112" cy="132" r="46" fill="${INK}"/><circle cx="112" cy="132" r="17" fill="${PAPER}"/>${range(9, (i) => {
    const a = -2.2 + i * 0.52;
    return `<circle cx="${(112 + Math.cos(a) * 31).toFixed(1)}" cy="${(132 + Math.sin(a) * 31).toFixed(1)}" r="6.500" fill="${PAPER}"/>`;
  })}
  <path d="M96 196h32l12 52H84z" fill="${INK}"/><path d="M80 244h64v12H80z" fill="${BRASS}"/>
  <path d="M30 88h-22v-10h22z" fill="${BRASS}"/><path d="M2 70c0 18 12 18 12 4" stroke="${BRASS}" stroke-width="7" fill="none" stroke-linecap="round"/>
  <g class="handset"><path d="M52 278c-4 26-30 20-28 48s26 24 18 52" fill="none" stroke="${INK}" stroke-width="5" stroke-dasharray="7 3"/><path d="M26 372h36c10 0 16 8 14 18l-4 10H16l-4-10c-2-10 4-18 14-18z" fill="${INK}"/><path d="M34 396h20v62H34z" fill="${INK}"/><path d="M34 396h6v62h-6z" fill="#5a4a3c"/><path d="M18 452h52l6 14c2 10-4 18-14 18H26c-10 0-16-8-14-18z" fill="${INK}"/><path d="M20 474h48" stroke="#5a4a3c" stroke-width="5"/></g>`;

const letters = `
  <path d="M0 0h356v290H0z" fill="${WOOD}"/><path d="M0 0h356v10H0z" fill="#b56a35"/><path d="M344 0h12v290h-12z" fill="${DEEP}"/>
  ${range(12, (i) => {
    const x = 14 + (i % 4) * 83;
    const y = 18 + Math.floor(i / 4) * 88;
    const topic = [0, 0, 1, 1, 0, 2, 1, 1, 2, 2, 2, -1][i];
    const c = [TEAL, RED, "#f3e3b4"][topic];
    const n = [3, 2, 2, 3, 2, 3, 3, 2, 3, 2, 3, 0][i];
    return `<path d="M${x} ${y}h75v78h-75z" fill="#2e1409"/>${range(n, (k) => `<g class="env" style="--d:${(i % 4) * 50 + k * 60}ms"><path d="M${x + 6 + k * 5} ${y + 16 + k * 10}h52v36h-52z" fill="${c}"/><path d="M${x + 6 + k * 5} ${y + 16 + k * 10}l26 20 26-20" fill="none" stroke="${INK}" stroke-width="2.500" opacity=".55"/></g>`)}<path d="M${x} ${y + 72}h75v8h-75z" fill="#b56a35"/>`;
  })}
  <path d="M-8 288h372v14H-8z" fill="${DEEP}"/><path d="M-8 288h372v5H-8z" fill="#b56a35"/>`;

const reel = (x, y, r, cls) => `<g class="reel ${cls}" style="transform-origin:${x}px ${y}px"><circle cx="${x}" cy="${y}" r="${r}" fill="#a9a296"/><circle cx="${x}" cy="${y}" r="${r - 6}" fill="${INK}"/><circle cx="${x}" cy="${y}" r="${r - 12}" fill="#cfc7b6"/>${range(5, (i) => {
  const a = (i / 5) * Math.PI * 2;
  return `<circle cx="${(x + Math.cos(a) * (r - 32)).toFixed(1)}" cy="${(y + Math.sin(a) * (r - 32)).toFixed(1)}" r="${(r * 0.2).toFixed(1)}" fill="${INK}"/>`;
})}<circle cx="${x}" cy="${y}" r="8" fill="${RED}"/></g>`;
const projector = `
  <path d="M176 262L92 452h16l84-180zM190 262v190h14V262zM210 262l92 190h-16l-92-180z" fill="${DEEP}"/><path d="M130 252h130v16H130z" fill="#b56a35"/>
  ${reel(118, 74, 70, "a")}${reel(262, 84, 62, "b")}
  <path d="M112 142h178v112H112z" fill="${TEAL}"/><path d="M112 142h178v9H112z" fill="#5fc0bd"/><path d="M270 142h20v112h-20z" fill="#075055"/>
  <path d="M60 180h54v44H60z" fill="${INK}"/><path d="M36 172h26v60H36z" fill="#a9a296"/><path d="M36 172h8v60h-8z" fill="#efe7d4"/><ellipse cx="37" cy="202" rx="7" ry="26" fill="#fff6d0"/>
  <circle cx="160" cy="200" r="22" fill="${INK}"/><circle cx="160" cy="200" r="12" fill="${BRASS}"/><path d="M200 178h56M200 192h56M200 206h56M200 220h56" stroke="#075055" stroke-width="7"/>
  <path d="M188 74c30 20 12 66 26 74" fill="none" stroke="${INK}" stroke-width="7"/>
  <path d="M318 424h96v28h-96z" fill="#a9a296"/><path d="M318 424h96v7h-96z" fill="#efe7d4"/><path d="M326 396h84v28h-84z" fill="${RED}"/><path d="M326 396h84v7h-84z" fill="#ff8a6e"/><path d="M320 368h90v28h-90z" fill="#a9a296"/><path d="M320 368h90v7h-90z" fill="#efe7d4"/>`;

export const ROOMS = {
  wide: { w: 1600, h: 900, dado: 648, floor: 830, top: 96, cat: [196, 351, 0.78] },
  mid: { w: 1180, h: 1240, dado: 900, floor: 1118, top: 150, cat: [112, 608, 0.92] },
  tall: { w: 900, h: 1330, dado: 1040, floor: 1240, top: -6, cat: [262, 1166, 0.92] },
};
// w, h: drawing size. Then x, y, scale in each of the three room layouts.
export const THINGS = [
  { id: "agents", art: bells, w: 340, h: 204, wide: [70, 100, 1], mid: [28, 210, 0.98], tall: [24, 34, 1.12] },
  { id: "chart", art: () => chart, w: 300, h: 266, wide: [500, 150, 1], mid: [440, 176, 1], tall: [512, 4, 1.08] },
  { id: "social-data", art: () => clips, w: 296, h: 236, wide: [872, 168, 1.02], mid: [420, 520, 1], tall: [522, 338, 1.08] },
  { id: "electricity", art: () => fuse, w: 236, h: 302, wide: [1290, 136, 0.96], mid: [900, 150, 0.95], tall: [566, 642, 0.98] },
  { id: "churn", art: () => phone, w: 206, h: 486, wide: [474, 500, 0.66], mid: [944, 536, 0.62], tall: [134, 660, 0.62] },
  { id: "bertopic", art: () => letters, w: 356, h: 302, wide: [776, 482, 0.94], mid: [318, 820, 0.84], tall: [24, 318, 0.98] },
  { id: "insurance-rag", art: cabinet, w: 250, h: 420, wide: [92, 452, 0.98], mid: [32, 726, 1], tall: [44, 976, 0.74] },
  { id: "archive", art: () => projector, w: 414, h: 452, wide: [1186, 474, 0.86], mid: [620, 776, 0.92], tall: [470, 958, 0.76] },
];

// How far each thing stands out from the wall. The further out, the longer its shadow.
export const DEPTH = { agents: 0.09, chart: 0.06, "social-data": 0.045, electricity: 0.1, churn: 0.13, bertopic: 0.12, "insurance-rag": 0.2, archive: 0.24, cat: 0.5 };

// Paw prints in invisible ink: from the cabinet, across the tiles, to the projector.
export const paws = (name) => {
  const [x0, x1, y] = { wide: [360, 1180, 800], mid: [300, 640, 1180], tall: [250, 520, 1290] }[name];
  const n = Math.round((x1 - x0) / 74);
  return range(n, (i) => `<g transform="translate(${x0 + i * 74} ${y + (i % 2 ? 15 : -15)}) rotate(${80 + (i % 2 ? 12 : -12)})"><ellipse cy="7" rx="11" ry="9"/><circle cx="-12" cy="-6" r="4.500"/><circle cx="-4.500" cy="-12" r="4.500"/><circle cx="4.500" cy="-12" r="4.500"/><circle cx="12" cy="-6" r="4.500"/></g>`);
};

export const cat = `<svg viewBox="0 0 120 130" width="120" height="130" aria-hidden="true"><path class="tail" d="M96 116c30 0 34-30 16-48" fill="none" stroke="#0f0b0b" stroke-width="10" stroke-linecap="round"/><path d="M22 128c-6-34 6-58 22-66-6-9-8-24-6-38l12 11c7-4 16-4 23 0l12-11c2 14 0 29-6 38 18 11 26 38 20 66z" fill="#0f0b0b"/><path d="M22 128c-6-34 6-58 22-66-6-9-8-24-6-38l4 4c-1 12 2 24 8 33-16 12-24 34-20 67z" fill="#4b3a33"/><g fill="#b9ec8f"><path d="M47 47c4-5 9-5 12 0-3 4-9 4-12 0z"/><path d="M64 47c4-5 9-5 12 0-3 4-9 4-12 0z"/></g></svg>`;

// The wall, the tiled dado and the floor. Drawn far wider than any screen.
export const room = (dado, floor) => `
<svg class="walls" viewBox="0 0 5000 3200" width="5000" height="3200" aria-hidden="true">
<defs>
  <pattern id="paper" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M0 0h80v80H0z" fill="#f5b916"/><path d="M40 14l8 18 18 8-18 8-8 18-8-18-18-8 18-8z" fill="#eaa90a"/><circle cx="0" cy="0" r="5" fill="#eaa90a"/><circle cx="80" cy="0" r="5" fill="#eaa90a"/><circle cx="0" cy="80" r="5" fill="#eaa90a"/><circle cx="80" cy="80" r="5" fill="#eaa90a"/></pattern>
  <pattern id="tiles" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M0 0h64v64H0z" fill="${TEAL}"/><path d="M32 2l8.800 8.800H53.200V23.200L62 32l-8.800 8.800V53.200H40.800L32 62l-8.800-8.800H10.800V40.800L2 32l8.800-8.800V10.800h12.400z" fill="${PAPER}"/><path d="M32 20l3.500 8.500L44 32l-8.500 3.500L32 44l-3.500-8.500L20 32l8.500-3.500z" fill="${RED}"/></pattern>
</defs>
<path d="M0 0h5000v${dado}H0z" fill="url(#paper)"/>
<path d="M0 ${dado}h5000v${floor - dado}H0z" fill="url(#tiles)"/><path d="M0 ${dado - 14}h5000v14H0z" fill="${DEEP}"/><path d="M0 ${dado - 14}h5000v5H0z" fill="#b56a35"/>
<path d="M0 ${floor}h5000v${3200 - floor}H0z" fill="#a3521f"/><path d="M0 ${floor}h5000v10H0z" fill="${DEEP}"/>
${range(26, (i) => `<path d="M${i * 200} ${floor + 10}l${(i - 12.5) * 46} ${3200 - floor}" stroke="#7d3a14" stroke-width="5"/>`)}
</svg>`;
