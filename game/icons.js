// Small drawings for the screen: the tools on the belt, and the eight souvenirs.
const svg = (inner) => `<svg viewBox="0 0 48 48" aria-hidden="true">${inner}</svg>`;
const line = (d, w = 3) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d, c = "currentColor") => `<path d="${d}" fill="${c}"/>`;
const dot = (x, y, r, c = "currentColor") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;

export const TOOLS = {
  ask: svg(line("M21 8A13 13 0 1 1 20.9 8M30.5 30.5 41 41", 5) + `<path d="m21 14.5 1.9 2.6 3.2-.5-.5 3.2 2.6 1.9-2.6 1.9.5 3.2-3.2-.5-1.9 2.6-1.9-2.6-3.2.5.5-3.2-2.6-1.9 2.6-1.9-.5-3.2 3.2.5Z" fill="currentColor"/>`),
  board: svg(line("M12 15 34 13 24 35Z", 2) + `<rect x="6" y="8" width="13" height="12" rx="1" fill="currentColor"/><rect x="28" y="6" width="13" height="12" rx="1" fill="currentColor"/><rect x="17" y="29" width="14" height="12" rx="1" fill="currentColor"/>`),
  bag: svg(line("M15 20C15 6 33 6 33 20") + fill("M8 19H40L37 40Q36 42 34 42H14Q12 42 11 40Z") + `<path d="m24 23 2.3 4.3 4.7-1.2-1.2 4.7 4.2 2.2-4.2 2.3 1.2 4.7-4.7-1.2L24 43l-2.3-4.2-4.7 1.2 1.2-4.7-4.2-2.3 4.2-2.2-1.2-4.7 4.7 1.2Z" transform="translate(6.7 6.4) scale(.72)" fill="var(--tile)"/>`),
  torch: svg(fill("M6 30 20 16 32 28 18 42Q15 44 12 41L7 36Q4 33 6 30Z") + fill("M22 14 27 9 39 21 34 26Z") + line("M34 7 36 3M41 14l4-2M39 9l4-4", 2.6)),
  taxi: svg(fill("M19 5H29V11H19ZM14 12H34L38 23Q43 24 43 28V37H40V41H33V37H15V41H8V37H5V28Q5 24 10 23Z") + `<path d="M16.5 15H31.5L34 23H14Z" fill="var(--tile)"/>` + dot(12, 30, 2.8, "var(--tile)") + dot(36, 30, 2.8, "var(--tile)")),
  sight: svg(line("M6 14V7H13M35 7H42V14M42 34V41H35M13 41H6V34") + line("M11 24Q24 10 37 24 24 38 11 24Z", 2.6) + dot(24, 24, 5)),
  card: svg(`<path d="M5 14H15L18 9H30L33 14H43V39H5Z" fill="currentColor"/><circle cx="24" cy="26" r="8.5" fill="var(--tile)"/><circle cx="24" cy="26" r="5" fill="currentColor"/>`),
};

const G = "#d9a13a";
export const FINDS = {
  coffee: svg(fill("M13 8H35L31 42H17Z", "#f3e6cf") + fill("M14 15H34L33 23H15Z", "#5a321a") + fill("M15 23H33L32.2 30H15.9Z", "#a9764a") + line("M13 8H35L31 42H17Z", 2.4) + `<path d="M13.4 12H34.6" stroke="${G}" stroke-width="2"/>`),
  spices: svg(fill("M24 7Q27 8 30 15T41 28H7Q14 24 18 15T24 7Z", "#e07a24") + dot(24, 15, 1.4, "#ffd08a") + dot(19, 23, 1.4, "#ffd08a") + dot(29, 22, 1.4, "#ffd08a") + dot(24, 25, 1.4, "#ffd08a") + fill("M3 27H45Q43 37 31 39V42H17V39Q5 37 3 27Z", "#2f6fb5") + fill("M4 30H44L43.2 33H4.8Z", "#f3e6cf")),
  cup: svg(fill("M7 18H34Q33 36 20.5 36T7 18Z", G) + fill("M7 18H34L33.4 22H7.6Z", "#f3cf7a") + fill("M14 36H27V40H14Z", "#a8761f") + `<g fill="none" stroke="${G}" stroke-width="2.3"><circle cx="36.5" cy="16" r="2.6"/><circle cx="40" cy="20.5" r="2.6"/><circle cx="41" cy="26" r="2.6"/><circle cx="39.6" cy="31.3" r="2.6"/></g>`),
  lantern: svg(`<circle cx="24" cy="6" r="2.6" fill="none" stroke="${G}" stroke-width="2"/>` + fill("M24 8 37 19H11Z", G) + fill("M13 20H35L32 35H16Z", "#ffb347") + fill("m24 22 1.6 3.2 3.4-1-1 3.4 3.2 1.6-3.2 1.6 1 3.4-3.4-1L24 36.4l-1.6-3.2-3.4 1 1-3.4-3.2-1.6 3.2-1.6-1-3.4 3.4 1Z", "#fff3cf") + `<path d="M13 20 16 35M35 20 32 35" stroke="${G}" stroke-width="2.4"/>` + fill("M14 35.5H34L30 42H18Z", G)),
  tea: svg(fill("M14 16H34L31 42H17Z", "#c47a24") + line("M12.6 10H35.4L31 42H17Z", 2.4) + `<path d="M14 21H34M15 28H33" stroke="${G}" stroke-width="2"/>` + fill("M24 15Q12 13 13 4 24 4 24 15ZM24 15Q25 5 36 5 36 15 24 15Z", "#3f9a4c")),
  slippers: svg(fill("M14 5Q22 10 21.5 24L20 40Q14 46 8.5 40L7 24Q7 10 14 5Z", "#e8a52c") + fill("M34 5Q41 10 41 24L39.5 40Q34 46 28 40L26.5 24Q26 10 34 5Z", "#e8a52c") + fill("M8 27H20.8L20 40Q14 46 8.5 40ZM27 27H40.6L39.5 40Q34 46 28 40Z", "#8a5427")),
  tagine: svg(dot(24, 7, 3.6, "#cf5a30") + fill("M24 8Q27 9 27 13L37 32H11L21 13Q21 9 24 8Z", "#cf5a30") + `<path d="M17.2 21.5H30.8M14 27.5H34" stroke="#f3e6cf" stroke-width="2.4"/>` + fill("M5 32H43Q41 41 33 41H15Q7 41 5 32Z", "#9c3f1e")),
  tile: svg(`<rect x="5" y="5" width="38" height="38" rx="2" fill="#f3e6cf"/>` + fill("m24 8 4.7 4.7h6.6v6.6L40 24l-4.7 4.7v6.6h-6.6L24 40l-4.7-4.7h-6.6v-6.6L8 24l4.7-4.7v-6.6h6.6Z", "#23895d") + fill("m24 14 2.9 3h4.1v4.1l3 2.9-3 2.9V31h-4.1L24 34l-2.9-3H17v-4.1L14 24l3-2.9V17h4.1Z", "#f3e6cf") + dot(24, 24, 4.6, "#cf4630")),
};
