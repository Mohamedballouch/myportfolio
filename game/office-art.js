// The detective's office, drawn as one SVG. Light comes from the desk lamp on the left.
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

const blinds = () => {
  // One dented corner, where somebody has been looking out.
  const dent = (i) => (i === 9 ? 9 : i === 10 ? 4 : i === 12 ? -5 : i === 11 ? 0 : 0);
  return range(23, (i) => {
    const y = 58 + i * 20;
    const d = dent(i);
    const top = d ? `M484 ${y} H1010 L1050 ${y - d} L1090 ${y} H1116 V${y + 9} H1090 L1050 ${y + 9 - d} L1010 ${y + 9} H484Z` : `M484 ${y}H1116V${y + 9}H484Z`;
    return `<path d="${top}" fill="url(#slat)"/><path d="M484 ${y}H1116" stroke="#4f9c98" stroke-opacity=".55" stroke-width="1.5"/>`;
  });
};
const BOLTS = [
  ["a", "M936 50l-14 48 22 20-30 58 18 14-34 72 12 14-22 66M914 176l-34 30-6 34-26 28M898 262l28 30 4 34"],
  ["b", "M560 50l16 40-24 26 20 48-26 34 18 60-14 46M572 164l34 26 8 40 24 20"],
];
const city = `
  <rect x="484" y="50" width="632" height="466" fill="url(#night)"/>
  <circle cx="610" cy="118" r="70" fill="#e9e3bd" opacity=".1"/><circle cx="610" cy="118" r="34" fill="#e9e3bd"/>
  <g fill="#0b3440" opacity=".55"><path d="M484 92c60-26 120-6 150 10 50-14 90-2 110 16h-260z"/><path d="M820 84c50-30 110-20 140 4 50-16 110-8 156 14v34H800c-10-24 0-44 20-52z"/><path d="M560 190c60-20 110-10 150 8 40-10 80-4 100 12H540z"/></g>
  <rect class="flash" x="484" y="50" width="632" height="466" fill="#c9f2e6"/>
  <g class="bolt" fill="none" stroke-linejoin="round" stroke-linecap="round">${BOLTS.map(([k, d]) => `<g class="${k}"><path d="${d}" stroke="#bff3ea" stroke-width="13" opacity=".35"/><path d="${d}" stroke="#fbfff2" stroke-width="4.500"/></g>`).join("")}</g>
  <path d="M484 516V330h54v-40h40v40h34v-96h60v96h30V300h70v60h40v-88h52v88h36V286h64v50h48v-74h58v74h46v180z" fill="#0f4350"/>
  <path d="M484 516V400h40v-36h66v36h60v-26h44v60h70v-40h60v40h52v-64h66v64h50v-34h70v34h54v116z" fill="#0a2f3a"/>
  <g fill="#f3e6a6">${range(34, (i) => `<rect x="${500 + ((i * 73) % 600)}" y="${300 + ((i * 47) % 200)}" width="7" height="10" opacity="${0.4 + ((i * 7) % 6) / 10}"/>`)}</g>
  <g class="neon">
    <rect x="1036" y="196" width="50" height="196" rx="6" fill="#0a2530"/>
    <rect x="1036" y="196" width="50" height="196" rx="6" fill="none" stroke="#ff8d74" stroke-width="4"/>
    <g fill="#ffd9c4" font-family="Alegreya Sans, sans-serif" font-weight="800" font-size="34" text-anchor="middle">${[..."HÔTEL"].map((c, i) => `<text x="1061" y="${234 + i * 36}">${c}</text>`).join("")}</g>
  </g>
  <g class="rain" stroke="#d6efe4" stroke-width="2" stroke-linecap="round" opacity=".55">${range(46, (i) => {
    const x = 490 + ((i * 97) % 620);
    const y = 40 + ((i * 151) % 480);
    return `<path d="M${x} ${y}l-5 ${20 + (i % 4) * 8}"/><path d="M${x} ${y + 480}l-5 ${20 + (i % 4) * 8}"/>`;
  })}</g>
  <g class="drops" fill="#d6efe4">${range(13, (i) => `<path style="--d:${(-i * 1.9).toFixed(1)}s;--t:${5 + (i % 4) * 1.7}s" d="M${506 + ((i * 149) % 600)} 40c4 9 5 12 5 16a5 5 0 0 1-10 0c0-4 1-7 5-16z"/>`)}</g>`;

const certificates = range(9, (i) => {
  const x = 70 + (i % 3) * 122 + [0, 4, -3][(i * 2) % 3];
  const y = 74 + Math.floor(i / 3) * 104 + [0, 3, -2][i % 3];
  return `<g transform="translate(${x} ${y}) rotate(${[-1.2, 0.6, 0, 1, -0.5, 0.4, -0.8, 1.3, 0][i]})">
    <path d="M6 8h100v78H6z" fill="#1c070c" opacity=".55"/>
    <rect width="100" height="78" fill="#2a0c10"/><rect x="2" y="2" width="96" height="2.5" fill="#a5543a"/><rect x="2" y="2" width="2.5" height="74" fill="#a5543a"/>
    <rect x="9" y="9" width="82" height="60" fill="${i % 3 === 0 ? "#f4e4bd" : i % 3 === 1 ? "#ead3a4" : "#d9bb8c"}"/>
    <path d="M22 24h56M28 35h44M28 43h44" stroke="#8a4a35" stroke-width="${i % 2 ? 2.4 : 3}" opacity=".7"/>
    <circle cx="50" cy="57" r="6" fill="${["#b3342b", "#17614b", "#b3342b"][i % 3]}"/>
  </g>`;
});

const cabinet = `
  <path d="M1306 214h222v346h-222z" fill="#17080c" opacity=".5" transform="translate(16 8)"/>
  <rect x="1296" y="206" width="214" height="354" fill="url(#steel)"/>
  <path d="M1296 206h214v8h-214z" fill="#7b6a4c"/>
  ${range(4, (i) => {
    const y = 224 + i * 83;
    const open = i === 1;
    return `<g>${open ? `<path d="M1288 ${y + 6}h206v70h-206z" fill="#17080c" opacity=".55"/><path d="M1300 ${y - 16}h26v24h-26zM1330 ${y - 20}h30v28h-30zM1364 ${y - 14}h24v22h-24zM1392 ${y - 22}h34v30h-34z" fill="#d6b57e"/><path d="M1330 ${y - 20}h30v5h-30zM1392 ${y - 22}h34v5h-34z" fill="#b3342b"/>` : ""}
      <rect x="${open ? 1282 : 1306}" y="${y}" width="${open ? 214 : 194}" height="72" fill="${open ? "#5d5140" : "#4a3f34"}"/>
      <path d="M${open ? 1282 : 1306} ${y}h${open ? 214 : 194}v3h-${open ? 214 : 194}z" fill="#8c7a58"/>
      <rect x="${open ? 1346 : 1364}" y="${y + 14}" width="80" height="20" fill="#e8d3a0"/>
      <text x="${open ? 1386 : 1404}" y="${y + 30}" text-anchor="middle" font-family="Courier Prime, monospace" font-weight="700" font-size="16" fill="#2a0c10">${["2025", "2024", "2020", "2019"][i]}</text>
      <rect x="${open ? 1362 : 1380}" y="${y + 46}" width="48" height="8" rx="4" fill="#c9a96c"/><rect x="${open ? 1362 : 1380}" y="${y + 50}" width="48" height="4" rx="2" fill="#5c451f"/></g>`;
  })}
  <g class="cat">
    <path class="tail" d="M1416 200c36-4 40 34 24 62" fill="none" stroke="#140a10" stroke-width="11" stroke-linecap="round"/>
    <path d="M1338 207c-6-36 8-62 26-70-7-10-9-26-7-41l12 11c8-4 18-4 26 0l12-11c2 15 0 31-7 41 20 12 28 42 22 70z" fill="#140a10"/>
    <path d="M1338 207c-6-36 8-62 26-70-7-10-9-26-7-41l4 4c-1 14 2 26 9 36-18 12-28 36-24 71z" fill="#a4472f"/>
    <g class="cateyes" fill="#a5e08f"><path d="M1368 121c4-5 9-5 12 0-3 4-9 4-12 0z"/><path d="M1386 121c4-5 9-5 12 0-3 4-9 4-12 0z"/><g fill="#140a10"><ellipse class="catiris" cx="1374" cy="120.500" rx="1.400" ry="3.200"/><ellipse class="catiris" cx="1392" cy="120.500" rx="1.400" ry="3.200"/></g></g>
  </g>`;

const man = `
<g class="man">
  <g class="torso">
    <path d="M742 350C700 368 640 390 594 412c-36 20-58 62-68 160h548c-10-98-32-140-68-160-46-22-106-44-148-62z" fill="url(#coat)"/>
    <path d="M594 412c-36 20-58 62-68 160h64c2-56 8-104 30-140z" fill="#d99a5e" opacity=".55"/>
    <path d="M1006 412c36 20 58 62 68 160h-96c10-70 8-116-12-150z" fill="#2a120f" opacity=".5"/>
    <path d="M758 366h84l-42 196z" fill="#f6e7c4"/><path d="M800 380l42-14-42 196z" fill="#a68c74"/>
    <path d="M764 326h72v52l-36 24-36-24z" fill="#7a412c"/><path d="M764 326h72v18c-20 24-52 24-72 6z" fill="#35130f"/>
    <path d="M756 356l44 40-24 22-32-42z" fill="#fff3d6"/><path d="M844 356l-44 40 24 22 32-42z" fill="#b59b80"/>
    <path d="M787 392h26l-5 20h-16z" fill="#3a3a44"/><path d="M792 412h16l15 132-23 22-23-22z" fill="#2c2b33"/><path d="M792 412h8v154l-23-22z" fill="#50505e"/>
    <path d="M744 344l-46 34 26 44-20 14 90 128h6L758 396z" fill="#d18f57"/><path d="M744 344l-46 34 26 44 34-26z" fill="#e6aa6e"/>
    <path d="M856 344l46 34-26 44 20 14-90 128h-6l42-168z" fill="#54301f"/><path d="M856 344l46 34-26 44-34-26z" fill="#6a3f28"/>
    <path d="M862 352c44 18 98 40 144 60 36 20 58 62 68 160" fill="none" stroke="#5fb3ac" stroke-width="5" opacity=".6"/>
    <circle cx="742" cy="520" r="7" fill="#2a120f"/><circle cx="740" cy="518" r="4" fill="#a86a3c"/>
  </g>
  <g class="turn"><g class="head"><g transform="rotate(-2.5 800 360)">
    <ellipse cx="735" cy="288" rx="9" ry="17" fill="#d6935f"/><ellipse cx="865" cy="288" rx="9" ry="17" fill="#5a2c20"/>
    <path d="M738 222l-2 58c1 38 16 68 40 84 14 9 34 9 48 0 24-16 39-46 40-84l-2-58z" fill="url(#skin)"/>
    <path d="M736 220l-3 54 12 20 6-40 2-34zM864 220l3 54-12 20-6-40-2-34z" fill="#1d0f0d"/>
    <g class="face"><path d="M806 262l4 38 9 8c-1 8-9 10-17 9l-3-55z" fill="#7a412c"/><path d="M796 262c-2 22-10 34-11 44 1 8 9 9 15 9l2-53z" fill="#f0b680" opacity=".8"/></g>
    <path class="beard" d="M737 282c6 22 12 32 24 35 14-7 26 2 39 2s25-9 39-2c12-3 18-13 24-35 1 44-16 74-41 88-14 8-30 8-44 0-25-14-42-44-41-88z" fill="#21110e"/>
    <path d="M737 282c6 22 12 32 24 35l-4 10c-8 0-13-6-18-14 4 26 16 44 34 56-22-16-36-44-36-87z" fill="#6b3c28"/>
    <g class="face"><path d="M766 325c10-12 26-10 34-5 8-5 24-7 34 5-12 4-24 2-34 3-10-1-22 1-34-3z" fill="#170b09"/>
    <g class="mouth"><path d="M783 333c10-5 24-5 34 0-8 9-26 9-34 0z" fill="#b1624b"/><path d="M785 333.500c10-2 20-2 30 0-9 2-21 2-30 0z" fill="#3a120f"/></g></g>
    <path d="M734 216h132v52c-34 20-98 20-132-4z" fill="#33120f" opacity=".86"/>
    <g class="face"><g class="eyes"><path d="M758 266c6-7 20-8 27-1-7 7-20 7-27 1z" fill="#f8deb0"/><path d="M815 265c7-7 21-6 27 1-7 6-20 6-27-1z" fill="#c69a74"/>
      <g class="iris" fill="#24100d"><circle cx="772" cy="264.500" r="4.600"/><circle cx="828" cy="264.500" r="4.600"/></g><circle class="iris" cx="770.500" cy="263" r="1.300" fill="#fff"/></g>
    <g class="lids" fill="#4a1f18"><path d="M756 256h31v16h-31z"/><path d="M813 256h31v16h-31z"/></g>
    <g class="brows" stroke="#120807" stroke-width="6" stroke-linecap="round" fill="none"><path d="M756 254c8-5 18-6 29-3"/><path d="M815 251c11-3 21-2 29 3"/></g></g>
    <path d="M737 226c-6-52 22-78 63-78s69 26 63 78c-30-16-96-16-126 0z" fill="#1d0f0d"/><path d="M737 226c-6-52 22-78 63-78-34 8-52 34-52 70z" fill="#4b2a1e"/>
    <g class="hat">
    <path d="M728 200c-4-48 10-88 38-95 14-3 26 9 34 9s20-12 34-9c28 7 42 47 38 95z" fill="url(#felt)"/>
    <path d="M800 114c-12 14-16 36-12 60 8-20 16-20 24 0 4-24 0-46-12-60z" fill="#2a120f" opacity=".45"/>
    <path d="M728 176c34 16 110 16 144 0v28c-34 16-110 16-144 0z" fill="url(#band)"/>
    <path d="M654 212c28-28 82-24 146-8 64-16 118-20 146 8-24 20-78 34-146 34s-122-14-146-34z" fill="url(#felt)"/>
    <path d="M654 212c30 14 86 22 146 22s116-8 146-22c-24 20-78 34-146 34s-122-14-146-34z" fill="#240d0b"/>
    <path d="M654 212c28-28 82-24 146-8" fill="none" stroke="#f0b680" stroke-width="3" opacity=".7"/><path d="M872 194c32-4 58 0 74 18M870 128c4 14 4 34 2 50" fill="none" stroke="#5fb3ac" stroke-width="4" opacity=".7"/>
    <g class="rim" fill="none" stroke="#dffbf0" stroke-width="5" stroke-linecap="round"><path d="M872 194c32-4 58 0 74 18M654 212c28-28 82-24 104-16M728 196c-2-44 12-80 38-90M872 196c2-44-12-80-38-90"/></g>
    </g>
  </g></g></g>
  <g class="rim" fill="none" stroke="#dffbf0" stroke-width="6" stroke-linecap="round"><path d="M862 350c44 18 98 42 144 62 36 20 58 62 68 160M738 350c-44 18-98 42-144 62-36 20-58 62-68 160"/></g>
</g>`;

const hands = `
<g class="hands">
  <path d="M526 566c10 34 56 58 150 60l74-4-2-40-96-10c-34-6-52-16-62-34z" fill="#c07d49"/><path d="M526 566c10 34 56 58 150 60l74-4-1-12c-110 8-190-6-223-44z" fill="#6a3b24"/>
  <path d="M1074 566c-10 34-56 58-150 60l-74-4 2-40 96-10c34-6 52-16 62-34z" fill="#54301f"/><path d="M1074 566c-10 34-56 58-150 60l-74-4 1-12c110 8 190-6 223-44z" fill="#2a120f"/>
  <path d="M742 580l14-1 2 42-14 1z" fill="#f6e7c4"/><path d="M858 580l-14-1-2 42 14 1z" fill="#8d7763"/>
  <path d="M756 584c20-12 44-14 62-6l24 6v36c-24 10-62 12-86 2z" fill="#a9643f"/>
  <g fill="#dc9b68" stroke="#7a412c" stroke-width="2"><rect x="770" y="576" width="60" height="14" rx="7" transform="rotate(6 800 583)"/><rect x="768" y="588" width="64" height="14" rx="7" transform="rotate(3 800 595)"/><rect x="769" y="600" width="61" height="14" rx="7"/><rect x="773" y="612" width="52" height="13" rx="6.500" transform="rotate(-3 800 618)"/></g>
  <path d="M760 588c10-16 26-22 40-18-4 10-14 14-22 20-4 8-10 12-18 10z" fill="#eab07a"/>
</g>`;

const lamp = `
  <ellipse cx="330" cy="652" rx="82" ry="15" fill="#1d080c"/><ellipse cx="326" cy="646" rx="76" ry="14" fill="#8a6a34"/><ellipse cx="326" cy="643" rx="76" ry="13" fill="#d3ab5b"/>
  <path d="M320 640V470h12v170z" fill="#d3ab5b"/><path d="M327 640V470h5v170z" fill="#7d5c28"/>
  <path d="M212 474c10-52 60-74 116-74s106 22 116 74z" fill="#17614b"/><path d="M212 474c10-52 60-74 116-74-46 12-70 40-74 74z" fill="#3aa27c"/><path d="M380 474c-2-34-20-60-52-74 56 0 106 22 116 74z" fill="#0d3d30"/>
  <path d="M206 474h244l-4 10H210z" fill="#d3ab5b"/><ellipse cx="328" cy="484" rx="112" ry="8" fill="#fff6d8"/>
  <path d="M388 484v34" stroke="#d3ab5b" stroke-width="3"/><circle cx="388" cy="521" r="5" fill="#d3ab5b"/>`;

const tea = `
  <ellipse cx="1156" cy="650" rx="62" ry="12" fill="#1d080c" opacity=".7"/>
  <ellipse cx="1150" cy="644" rx="58" ry="11" fill="#cdbb95"/><ellipse cx="1150" cy="641" rx="58" ry="11" fill="#efe0b8"/>
  <path d="M1122 566h56l-7 74h-42z" fill="#5d9c54"/><path d="M1122 566h16l-4 74h-5z" fill="#b9d88a"/><path d="M1166 566h12l-7 74h-9z" fill="#2f6236"/>
  <path d="M1121 562h58l-1 10h-56z" fill="#f0cf7e"/><path d="M1124 596h52l-1 9h-50z" fill="#d3ab5b"/>
  <path d="M1140 566c-12-18-8-34 4-40 8 12 8 26-4 40zM1152 566c0-20 12-32 26-32 0 16-10 28-26 32z" fill="#3f8a4a"/>
  <g class="steam" fill="none" stroke="#fbeccb" stroke-width="5" stroke-linecap="round" opacity=".42"><path d="M1142 536c-14-18 12-30 0-50s10-30 2-46"/><path d="M1160 530c-12-20 12-30 2-50s10-26 4-42"/></g>
  <path d="M1218 646c-26-8-34-44-16-74 12-20 60-20 72 0 18 30 10 66-16 74z" fill="#9a9384"/><path d="M1218 646c-26-8-34-44-16-74 6-10 20-15 34-15-20 20-24 62-2 89z" fill="#ece3c8"/><path d="M1250 646c22-20 26-60 10-80 22 24 24 70-2 80z" fill="#4a4238"/>
  <path d="M1206 566c4-26 20-36 32-52 12 16 28 26 32 52-20 8-44 8-64 0z" fill="#c2b99f"/><circle cx="1238" cy="508" r="7" fill="#ece3c8"/>
  <path d="M1204 604c-22 2-30-14-40-40l8-4c10 20 20 28 34 26z" fill="#d6ccb0"/><path d="M1272 584c30-14 40 16 10 40" fill="none" stroke="#8a8272" stroke-width="8" stroke-linecap="round"/>`;

// You, seen from behind: a coat on the back of the client's chair, close to the camera and out of focus.
const visitor = `
  <g class="you"><path d="M1500 760c4-96 22-150 74-176 40-20 74-26 92-44 8-40-6-60-4-104 4-56 44-92 104-92 62 0 104 38 106 96 2 46-14 62-6 100 22 20 66 22 110 46 50 28 66 88 70 174z" fill="#12050a"/>
  <path d="M1500 760c4-96 22-150 74-176 40-20 74-26 92-44 8-40-6-60-4-104 4-56 44-92 104-92" fill="none" stroke="#c4663a" stroke-width="8" opacity=".55"/></g>`;

const files = range(8, (i) => {
  const y = 640 - i * 13;
  const x = 1364 + [0, 8, -6, 5, -9, 3, -4, 6][i];
  return `<g><path d="M${x} ${y}h170l6 12h-170z" fill="${["#c79d62", "#b98a50", "#d6b57e", "#a97a45"][i % 4]}"/><path d="M${x} ${y}h170v3h-170z" fill="#e6cd98"/><path d="M${x + 22 + ((i * 31) % 90)} ${y - 5}h34l3 6h-38z" fill="${i % 2 ? "#b3342b" : "#17614b"}"/></g>`;
});

export const officeSVG = `
<svg viewBox="0 0 1600 700" preserveAspectRatio="xMidYMax slice" role="img">
<defs>
  <linearGradient id="wall" gradientUnits="userSpaceOnUse" x1="0" x2="1600" y1="0" y2="0"><stop stop-color="#7c2523"/><stop offset=".34" stop-color="#6a1c20"/><stop offset=".7" stop-color="#431118"/><stop offset="1" stop-color="#2a0a11"/></linearGradient>
  <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop stop-color="#ffcf8a" stop-opacity=".62"/><stop offset=".45" stop-color="#f08a55" stop-opacity=".26"/><stop offset="1" stop-color="#f08a55" stop-opacity="0"/></radialGradient>
  <radialGradient id="neonglow" cx=".5" cy=".5" r=".5"><stop stop-color="#ff7d5e" stop-opacity=".34"/><stop offset="1" stop-color="#ff7d5e" stop-opacity="0"/></radialGradient>
  <linearGradient id="throw" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#d9fff2" stop-opacity=".5"/><stop offset="1" stop-color="#d9fff2" stop-opacity="0"/></linearGradient>
  <linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0c3b48"/><stop offset=".55" stop-color="#1f7276"/><stop offset="1" stop-color="#6db49b"/></linearGradient>
  <linearGradient id="slat" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1f4b50"/><stop offset="1" stop-color="#0b1f26"/></linearGradient>
  <linearGradient id="coat" x1="0" x2="1" y1="0" y2="0"><stop stop-color="#cf8b53"/><stop offset=".42" stop-color="#965a35"/><stop offset=".72" stop-color="#5c3321"/><stop offset="1" stop-color="#331812"/></linearGradient>
  <linearGradient id="skin" x1="0" x2="1" y1="0" y2="0"><stop stop-color="#efb27b"/><stop offset=".45" stop-color="#c98355"/><stop offset="1" stop-color="#5c2e21"/></linearGradient>
  <linearGradient id="felt" x1="0" x2="1" y1="0" y2="0"><stop stop-color="#d0915a"/><stop offset=".5" stop-color="#8d5433"/><stop offset="1" stop-color="#3c1e16"/></linearGradient>
  <linearGradient id="band" x1="0" x2="1" y1="0" y2="0"><stop stop-color="#d94c3a"/><stop offset=".5" stop-color="#9c2a24"/><stop offset="1" stop-color="#4c1215"/></linearGradient>
  <linearGradient id="steel" x1="0" x2="1" y1="0" y2="0"><stop stop-color="#5a4d3c"/><stop offset="1" stop-color="#2e251f"/></linearGradient>
  <linearGradient id="desk" gradientUnits="userSpaceOnUse" x1="0" x2="1600" y1="0" y2="0"><stop stop-color="#8a4427"/><stop offset=".25" stop-color="#b1602f"/><stop offset=".6" stop-color="#6c301f"/><stop offset="1" stop-color="#3a1714"/></linearGradient>
  <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffedb8" stop-opacity=".5"/><stop offset="1" stop-color="#ffedb8" stop-opacity=".06"/></linearGradient>
  <radialGradient id="pool" cx=".5" cy=".5" r=".5"><stop stop-color="#ffd79a"/><stop offset=".62" stop-color="#f2a566" stop-opacity=".86"/><stop offset="1" stop-color="#d9623e" stop-opacity="0"/></radialGradient>
  <clipPath id="pane"><path d="M484 50h632v466H484z"/></clipPath>
  <clipPath id="room"><path d="M0 0h1600v560H0z"/></clipPath>
</defs>
<rect x="-1600" width="4800" height="700" fill="url(#wall)"/>
<g opacity=".5">${range(46, (i) => `<path d="M${(i - 15) * 104} 0v560" stroke="#2a0a11" stroke-width="3" opacity=".5"/><path d="M${(i - 15) * 104 + 3} 0v560" stroke="#a83c33" stroke-width="1.500" opacity=".5"/>`)}</g>
<path d="M-1600 470h4800v14h-4800z" fill="#2a0a11" opacity=".75"/><path d="M-1600 466h4800v5h-4800z" fill="#a4472f" opacity=".7"/>
<path d="M-1600 484h4800v76h-4800z" fill="#23080e" opacity=".55"/>
<ellipse class="halo" cx="330" cy="420" rx="520" ry="400" fill="url(#glow)"/>
<g class="deep d1"><g class="certs">${certificates}</g>
<g class="onwall"><ellipse cx="236" cy="236" rx="330" ry="270" fill="url(#pool)"/><svg class="shadowplay" x="26" y="40" width="430" height="430" viewBox="0 0 400 400"></svg></g>
${cabinet}</g>
<g class="deep d2"><path d="M462 30h676v508H462z" fill="#1c070c"/><path d="M462 30h676v6H462zM462 30h6v508h-6z" fill="#8a3a2c"/>
<g clip-path="url(#pane)">${city}</g>
<g clip-path="url(#pane)">${blinds()}<path d="M600 50v466M1000 50v466" stroke="#08171c" stroke-width="3"/></g>
<ellipse class="blush" cx="1120" cy="300" rx="250" ry="270" fill="url(#neonglow)"/>
<path d="M450 520h700v20H450z" fill="#3a0f14"/><path d="M450 520h700v5H450z" fill="#a4472f"/></g>
<g clip-path="url(#room)"><g class="sweep">${range(17, (i) => `<path d="M0 ${20 + i * 32}l420 ${-14}v12l-420 14z" fill="#ffe9bf" opacity="${(0.17 - Math.abs(i - 8) * 0.012).toFixed(3)}"/>`)}</g></g>
<g class="deep d3">${man}</g>
<g class="deep d4"><path d="M-1600 560h4800v160h-4800z" fill="url(#desk)"/><path d="M-1600 560h4800v4h-4800z" fill="#e09a5a" opacity=".55"/>
<g opacity=".32" stroke="#3a1714" stroke-width="2" fill="none"><path d="M0 590c300 14 700-10 1600 6M0 624c500-12 900 18 1600 2M0 668c360 10 820-14 1600 8"/></g>
<ellipse cx="370" cy="636" rx="330" ry="50" fill="#ffd894" opacity=".42"/><ellipse cx="350" cy="636" rx="190" ry="30" fill="#fff0c2" opacity=".5"/>
<ellipse cx="800" cy="626" rx="300" ry="20" fill="#1d080c" opacity=".45"/>
${hands}
<path d="M216 486h224l210 160H60z" fill="url(#cone)"/>
${lamp}
<g><path d="M476 654h330l10 34H466z" fill="#1d080c" opacity=".6" transform="translate(8 5)"/><path d="M476 650h330l10 34H466z" fill="#c99b4c"/><path d="M476 650h330l1 5H475z" fill="#ffe2a0"/><text class="plate" x="641" y="675" text-anchor="middle" font-family="Alegreya Sans, sans-serif" font-weight="800" font-size="24" fill="#3a1714"></text></g>
${tea}
<g class="pile">${files}</g>
<g class="dust" fill="#fff0c2">${range(18, (i) => `<circle style="--d:${(-i * 1.37).toFixed(2)}s;--x:${((i * 41) % 60) - 30}px" cx="${150 + ((i * 67) % 380)}" cy="${500 + ((i * 53) % 140)}" r="${1.4 + (i % 3) * 0.8}"/>`)}</g></g>
<g class="throw">${range(7, (i) => `<path d="M${500 - i * 26} ${566 + i * 19}h${600 + i * 52}l12 9H${488 - i * 26}z" fill="#d9fff2" opacity="${(0.34 - i * 0.04).toFixed(2)}"/>`)}</g>
<g class="deep d5">${visitor}</g>
</svg>`;
