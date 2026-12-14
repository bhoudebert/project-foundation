// Orthographic projection. Each tile is drawn back to front with separate glass edges.
const range = (n) => Array.from({ length: n }, (_, i) => i);
const point = (x, y, z = 0) => [320 + (x - y) * 25, 318 + (x + y) * 12 - z];
const line = (points, color, width = 1, extra = "") =>
  `<polyline points="${points.map((p) => point(...p).join(",")).join(" ")}" fill="none" stroke="${color}" stroke-width="${width}" ${extra}/>`;
const dot = (p, r = 2) => `<circle cx="${point(...p)[0]}" cy="${point(...p)[1]}" r="${r}" fill="#bffaff"/>`;
const face = (points, fill, stroke) =>
  `<polygon points="${points.map((p) => point(...p).join(",")).join(" ")}" fill="${fill}" stroke="${stroke}" stroke-linejoin="round"/>`;
function slab(x, y, size, z, depth, top, edge) {
  const a = x + size,
    b = y + size,
    base = z - depth;
  return (
    face(
      [
        [x, b, z],
        [a, b, z],
        [a, b, base],
        [x, b, base],
      ],
      "url(#left)",
      edge,
    ) +
    face(
      [
        [a, y, z],
        [a, b, z],
        [a, b, base],
        [a, y, base],
      ],
      "url(#right)",
      edge,
    ) +
    face(
      [
        [x, y, z],
        [a, y, z],
        [a, b, z],
        [x, b, z],
      ],
      top,
      edge,
    )
  );
}

export function stack() {
  let art = "";
  for (let i = -15; i <= 15; i++) {
    art +=
      line(
        [
          [-16, i, -95],
          [16, i, -95],
        ],
        "#4278cc38",
      ) +
      line(
        [
          [i, -16, -95],
          [i, 16, -95],
        ],
        "#4278cc38",
      );
  }
  for (const sign of [-1, 1])
    for (const rotate of [true, false]) {
      const project = (x, y) => (rotate ? [x * sign, y, -95] : [y, x * sign, -95]);
      for (const i of [-3, -1, 1, 3]) {
        const end = project(8 + i / 2, i + 1);
        const points = [project(4, i), project(6, i), project(7, i + 1), end];
        art += line(points, "#397bf9", 1.3) + dot(end) + line(points, "#adeaff", 2, 'class="signal"');
      }
    }
  for (const x of [-4, 4])
    for (const y of [-4, 4]) {
      art +=
        line(
          [
            [x, y, -90],
            [x, y, 180],
          ],
          "#6587ca99",
          1,
          'stroke-dasharray="3 5"',
        ) + dot([x, y, 180]);
    }
  art += slab(-4, -4, 8, -52, 40, "url(#dark)", "#4261a6");
  for (const n of range(32)) {
    const u = n / 4 - 4;
    art +=
      line(
        [
          [u, 4, -64],
          [u, 4, -84],
        ],
        "#3866bb88",
      ) +
      line(
        [
          [4, u, -64],
          [4, u, -84],
        ],
        "#4270bf66",
      );
  }
  for (const z of [-49, 30, 110]) {
    art += line(
      [
        [-4, 4, z],
        [4, 4, z],
        [4, -4, z],
      ],
      "#1f69ff",
      14,
      'filter="url(#blur)"',
    );
    art += line(
      [
        [-4, 4, z],
        [4, 4, z],
        [4, -4, z],
      ],
      "#92eeff",
      2,
    );
  }
  art += '<g class="middle">';
  for (const i of range(4))
    for (const j of range(4)) {
      art += slab(i * 2 - 4, j * 2 - 4, 1.93, 34, 32, "url(#ice)", "#70cfff");
    }
  art += '</g><g class="cap">';
  art += slab(-4, -4, 8, 134, 27, "url(#blue)", "#9ddcff");
  for (let i = -3; i <= 3; i++) {
    art +=
      line(
        [
          [-4, i, 134],
          [4, i, 134],
        ],
        "#b2eeff33",
      ) +
      line(
        [
          [i, -4, 134],
          [i, 4, 134],
        ],
        "#b2eeff33",
      );
  }
  for (const i of [-3, 3]) for (const j of [-3, 3]) art += dot([i, j, 134], 2.5);
  art +=
    '<g transform="translate(320 184) scale(1.7 1.1) translate(-32 -32)" fill="white"><path d="M32 2 63 18 32 34 1 18ZM1 32 10 27.5 32 39 54 27.5 63 32 32 48ZM1 46 10 41.5 32 53 54 41.5 63 46 32 62Z"/></g></g>';
  return `<svg viewBox="0 0 640 600" role="img" aria-label="Three architectural layers of Foundation suspended above a circuit grid">
  <defs>
    <filter id="blur" x="-60%" y="-100%" width="220%" height="300%"><feGaussianBlur stdDeviation="9"/></filter>
    ${Object.entries({
      left: ["#193d90", "#071538", "#386cca"],
      right: ["#071027", "#193986", "#0a1637"],
      blue: ["#183ebe", "#356aff", "#53cbff"],
      ice: ["#2453e4", "#207dff", "#95fbff"],
      dark: ["#1a3672", "#061332", "#375baf"],
    })
      .map(
        ([id, colors]) =>
          `<linearGradient id="${id}" x2="1" y2="${["left", "right"].includes(id) ? 0 : 0.65}">${colors.map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join("")}</linearGradient>`,
      )
      .join("")}
  </defs>${art}</svg>`;
}
