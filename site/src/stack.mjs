// Orthographic assembly drawing. All three plates share a 320-unit machining pattern.
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
const paints = {
  steel: ["#eeeDE9", "#fff", "#d7d6d1", "#faf9f6"],
  silver: ["#999994", "#e6e5df", "#aeadab", "#858581", "#d6d5d0"],
  ember: ["#ff4510", "#ff7b32", "#ff5112", "#ff4705"],
  rust: ["#b02a06", "#fc4400", "#ff6115", "#ba3000", "#f9540c"],
  coal: ["#30312f", "#494a47", "#212220"],
  black: ["#0b0b0a", "#30312e", "#181916", "#070806", "#242521"],
};
const corners = [
  [20, 20],
  [300, 20],
  [20, 300],
  [300, 300],
];
const outline = 'width="320" height="320" rx="14"';
function plate(index, y, top, edge, depth) {
  const dark = index === 3;
  const ink = dark ? "#e5e4d9" : "#1d1e1a";
  return `<g transform="translate(320 ${y})">
    <g transform="scale(1 .5) rotate(45) translate(-160 -160)">
      ${repeat(depth, (i) => `<rect ${outline} transform="translate(${(depth - i) * 1.414} ${(depth - i) * 1.414})" fill="url(#${edge})"/>`)}
      <rect ${outline} fill="url(#${top})" stroke="${dark ? "#60615c" : "#fff7e6"}" stroke-width="1.5"/>
      <rect x="7" y="7" width="306" height="306" rx="9" stroke="${ink}" stroke-opacity=".35" fill="none"/>
      ${
        index === 1
          ? `<g stroke="#777" stroke-width=".6" fill="none">
        <path d="M37 37H283V283H37Z" stroke-dasharray="2 4"/>
        ${repeat(29, (i) => `<path d="M${48 + i * 8} 13v${i % 7 ? 5 : 12} M${48 + i * 8} 307v-${i % 7 ? 5 : 12}"/>`)}
        <path d="M155 51h10m-5-5v10M155 269h10m-5-5v10M46 160h10m-5-5v10M264 160h10m-5-5v10"/>
      </g>`
          : `<rect x="38" y="38" width="244" height="244" rx="9" fill="#080705" opacity=".46" filter="url(#blur)"/>
        ${repeat(5, (i) => `<rect x="${13 + i * 5}" y="${13 + i * 5}" width="${294 - i * 10}" height="${294 - i * 10}" rx="16" stroke="${ink}" opacity=".28" fill="none"/>`)}`
      }
      ${corners
        .map(
          ([x, y]) => `<g transform="translate(${x} ${y})">
      <circle r="9" fill="#fff" opacity=".45"/><circle cy="-1" r="8" fill="#171815"/><circle cy="1" r="5" fill="#575854"/>
      <path d="M-3 3L3 -2" stroke="#111" stroke-width="2"/></g>`,
        )
        .join("")}
    </g>
    <g transform="matrix(.707 .354 0 1 -226 0)" fill="${ink}">
      <text x="23" y="${depth / 2 + 4}" font-family="monospace" font-size="12" font-weight="bold" letter-spacing="1.5">0${index} / ${["AGENTS", "SKILLS", "CHECKS"][index - 1]}</text>
      ${repeat(18, (i) => `<rect x="${190 + i * 6}" y="7" width="2.8" height="${depth - 14}" fill="#10110e" stroke="#fff" stroke-opacity=".26"/>`)}
    </g>
    <g transform="matrix(.707 -.354 0 1 0 113)">
      ${repeat(42, (i) => `<rect x="${19 + i * 5}" y="6" width="2" height="${depth - 12}" fill="#100c08" opacity=".75"/>`)}
      ${repeat(3, (i) => `<circle cx="${255 + i * 18}" cy="${depth / 2}" r="4" fill="#0b0c09"/><circle cx="${255 + i * 18}" cy="${depth / 2}" r="2.8" fill="${index === 2 ? "#fff" : "#ff5316"}"/>`)}
    </g>
    ${index === 1 ? `<path d="M0 -43 78 -9 0 25 -78 -9ZM-78 7 -61 0 0 27 61 0 78 7 0 42ZM-78 24 -61 17 0 44 61 17 78 24 0 59Z" fill="#20211e" transform="translate(0 -8)"/>` : ""}
  </g>`;
}

export function stack() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 570" role="img" aria-label="Exploded view of Foundation’s three layers. Agent instructions, project skills and automated checks.">
  <defs>
    ${Object.entries(paints)
      .map(
        ([id, colors]) => `<linearGradient id="${id}" x2="1" y2="${["silver", "rust", "black"].includes(id) ? 1 : 0}">
      ${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>`,
      )
      .join("")}
    <filter id="blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="17"/></filter>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" stitchTiles="stitch"/></filter>
    <pattern id="grid" width="64" height="32" patternUnits="userSpaceOnUse"><path d="M0 0 64 32M0 32 64 0" fill="none" stroke="#646456" stroke-opacity=".23" stroke-width=".65"/></pattern>
    <radialGradient id="fade"><stop offset=".54" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
    <mask id="fading"><rect width="640" height="570" fill="url(#fade)"/></mask>
  </defs>
  <rect width="640" height="570" fill="url(#grid)" mask="url(#fading)"/>
  <g stroke="#55574d" fill="none" stroke-width=".8" stroke-dasharray="4 5">
    <path d="M94 95V454M546 95V454M320 10V540M24 205 371 32M24 315 371 142M24 425 371 252M616 205 269 32M616 315 269 142M616 425 269 252"/>
  </g>
  <path d="M320 300 555 418 320 536 85 418Z" filter="url(#blur)" opacity=".34"/>
  ${plate(3, 365, "coal", "black", 44)}
  ${plate(2, 255, "ember", "rust", 32)}
  ${plate(1, 145, "steel", "silver", 32)}
  <rect x="95" y="33" width="450" height="490" filter="url(#grain)" opacity=".12" style="mix-blend-mode:multiply" mask="url(#fading)"/>
  <g fill="none" stroke="#74756d"><path d="M565 145h14m-7 0v110m-7 0h14m-7 0v110m-7 0h14"/>
  ${[94, 546].map((x) => [95, 454].map((y) => `<path d="M${x - 5} ${y}h10m-5-5v10"/>`).join("")).join("")}</g>
  <g fill="#696960" font-family="monospace" font-size="11"><text x="583" y="204">01</text><text x="583" y="314">02</text></g>
  </svg>`;
}
