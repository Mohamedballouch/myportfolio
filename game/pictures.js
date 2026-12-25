// One small picture per project, for the photo clipped to its case file.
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
    <path d="M${x - 35} 128h70v20h-70z" fill="${PAPER}"/><text x="${x}" y="143" text-anchor="middle" font-size="12.5" font-weight="700" fill="${INK}">${n}</text>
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

export const PICTURES = [
  { id: "agents", art: bells, w: 340, h: 204 },
  { id: "chart", art: () => chart, w: 300, h: 266 },
  { id: "social-data", art: () => clips, w: 296, h: 236 },
  { id: "electricity", art: () => fuse, w: 236, h: 302 },
  { id: "churn", art: () => phone, w: 206, h: 486 },
  { id: "bertopic", art: () => letters, w: 356, h: 302 },
  { id: "insurance-rag", art: cabinet, w: 250, h: 420 },
  { id: "archive", art: () => projector, w: 414, h: 452 },
];

// The picture alone, centred in a square.
export function picture(id, lang) {
  const { art, w, h } = PICTURES.find((p) => p.id === id);
  const side = Math.max(w, h) * 1.16;
  return `<svg viewBox="${(w - side) / 2} ${(h - side) / 2} ${side} ${side}" aria-hidden="true">${art(lang)}</svg>`;
}
