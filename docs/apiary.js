const WIDTH = 0.51;
const DEPTH = 0.42;
const round = value => Math.round(value * 1000) / 1000;
const faces = {
  north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0],
};

/** Plan hive footprints in metres, with origin at the north-west site corner. */
export function generateApiary({ rows = 3, columns = 4, columnSpacing = 1.2, rowSpacing = 2, facing = 'south' } = {}) {
  for (const [name, count] of Object.entries({ rows, columns })) {
    if (!Number.isInteger(count) || count < 1 || count > 100) throw new RangeError(`${name} must be an integer from 1 to 100`);
  }
  if (rows * columns > 1000) throw new RangeError('maximum 1000 hives');
  if (!Number.isFinite(columnSpacing) || columnSpacing < WIDTH ||
      !Number.isFinite(rowSpacing) || rowSpacing < DEPTH) throw new RangeError('spacing must exceed hive footprint');
  if (!Object.hasOwn(faces, facing)) throw new RangeError('unknown facing');
  const [dx, dy] = faces[facing];
  const hives = Array.from({ length: rows * columns }, (_, i) => {
    const row = Math.floor(i / columns);
    const column = i % columns;
    const x = round(WIDTH / 2 + column * columnSpacing);
    const y = round(DEPTH / 2 + row * rowSpacing);
    return { id: `hive-${row + 1}-${column + 1}`, row: row + 1, column: column + 1,
      x, y, width: WIDTH, depth: DEPTH, facing,
      entrance: { x: round(x + dx * WIDTH / 2), y: round(y + dy * DEPTH / 2) } };
  });
  return { unit: 'm', hives, bounds: { width: round((columns - 1) * columnSpacing + WIDTH), depth: round((rows - 1) * rowSpacing + DEPTH) } };
}

/** Self-contained, scalable top-down plan; no external artwork or fonts. */
export function renderApiarySvg(plan) {
  const scale = 120, pad = 40;
  const width = Math.ceil(plan.bounds.width * scale + pad * 2);
  const height = Math.ceil(plan.bounds.depth * scale + pad * 2);
  const cells = plan.hives.map(h => {
    const x = pad + (h.x - h.width / 2) * scale;
    const y = pad + (h.y - h.depth / 2) * scale;
    const w = h.width * scale, d = h.depth * scale;
    const ex = pad + h.entrance.x * scale, ey = pad + h.entrance.y * scale;
    return `<g class="hive" aria-label="Hive ${h.row}-${h.column}">
      <title>Hive ${h.row}-${h.column}, facing ${h.facing}</title>
      <rect x="${x}" y="${y}" width="${w}" height="${d}" rx="3" fill="#61442a"/>
      <rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${d - 8}" fill="#dba852" stroke="#f4db91" stroke-width="2"/>
      <path d="M ${x + 7} ${y + d / 2} H ${x + w - 7}" stroke="#704924" stroke-width="2"/>
      <rect class="roof" x="${x + 10}" y="${y + 10}" width="${w - 20}" height="${d - 20}" fill="#b8893c" stroke="#664623" stroke-width="1"/>
      <circle class="entrance" cx="${ex}" cy="${ey}" r="5" fill="#191a13" stroke="#fff1ad" stroke-width="2"/>
      <text x="${x + w / 2}" y="${y - 8}" text-anchor="middle" fill="#f7e9c1" font-size="12">${h.row}-${h.column}</text>
    </g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Apiary layout: ${plan.hives.length} hives" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="#273c30"/>
    <path d="M 24 24 v 18 M 24 24 l -5 8 M 24 24 l 5 8" stroke="#ecdbab" fill="none" stroke-width="2"/>
    <text x="19" y="19" fill="#ecdbab" font-size="12">N</text>${cells}
    <text x="${width - 10}" y="${height - 10}" text-anchor="end" fill="#ecdbab" font-size="12">${plan.bounds.width} × ${plan.bounds.depth} m</text>
  </svg>`;
}
