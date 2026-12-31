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

// Conservative ground envelope in hive-local metres: pitched eaves, flat lid,
// and landing board. Access extends from the landing edge, not the box face.
const EQUIPMENT_HALF_WIDTH = 0.30;
const EQUIPMENT_BACK = -0.245;
const EQUIPMENT_FRONT = 0.335;
function equipmentOffsets(facing, frontAccess) {
  const front = EQUIPMENT_FRONT + frontAccess;
  const corners = [[-EQUIPMENT_HALF_WIDTH, EQUIPMENT_BACK], [EQUIPMENT_HALF_WIDTH, EQUIPMENT_BACK],
    [EQUIPMENT_HALF_WIDTH, front], [-EQUIPMENT_HALF_WIDTH, front]];
  const rotated = corners.map(([x, y]) => {
    if (facing === 'north') return [-x, -y];
    if (facing === 'east') return [y, -x];
    if (facing === 'west') return [-y, x];
    return [x, y];
  });
  return { minX: Math.min(...rotated.map(p => p[0])), maxX: Math.max(...rotated.map(p => p[0])),
    minY: Math.min(...rotated.map(p => p[1])), maxY: Math.max(...rotated.map(p => p[1])) };
}

const TOPBAR_HALF_LENGTH = 0.54, TOPBAR_BACK = -1.0, TOPBAR_FRONT = 0.39;
function topBarOffsets(facing, frontAccess) {
  const corners = [[-TOPBAR_HALF_LENGTH, TOPBAR_BACK], [TOPBAR_HALF_LENGTH, TOPBAR_BACK],
    [TOPBAR_HALF_LENGTH, TOPBAR_FRONT + frontAccess], [-TOPBAR_HALF_LENGTH, TOPBAR_FRONT + frontAccess]];
  const rotated = corners.map(([x, y]) => {
    if (facing === 'north') return [-x, -y];
    if (facing === 'east') return [y, -x];
    if (facing === 'west') return [-y, x];
    return [x, y];
  });
  return { minX: Math.min(...rotated.map(p => p[0])), maxX: Math.max(...rotated.map(p => p[0])),
    minY: Math.min(...rotated.map(p => p[1])), maxY: Math.max(...rotated.map(p => p[1])) };
}

const EPS = 1e-9;
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const between = (a, b, c) => Math.min(a, b) - EPS <= c && c <= Math.max(a, b) + EPS;
const onSegment = (a, b, p) => Math.abs(cross(a, b, p)) <= EPS && between(a[0], b[0], p[0]) && between(a[1], b[1], p[1]);
function segmentsIntersect(a, b, c, d) {
  const o1 = cross(a, b, c), o2 = cross(a, b, d), o3 = cross(c, d, a), o4 = cross(c, d, b);
  if ((o1 > EPS && o2 < -EPS || o1 < -EPS && o2 > EPS) &&
      (o3 > EPS && o4 < -EPS || o3 < -EPS && o4 > EPS)) return true;
  return onSegment(a, b, c) || onSegment(a, b, d) || onSegment(c, d, a) || onSegment(c, d, b);
}
function properCross(a, b, c, d) {
  const u = cross(a, b, c), v = cross(a, b, d), w = cross(c, d, a), z = cross(c, d, b);
  return (u > EPS && v < -EPS || u < -EPS && v > EPS) &&
    (w > EPS && z < -EPS || w < -EPS && z > EPS);
}
function validatePolygon(polygon) {
  if (!Array.isArray(polygon) || polygon.length < 3 || polygon.length > 1000) throw new RangeError('polygon needs 3–1000 vertices');
  const points = polygon.map(p => {
    if (!Array.isArray(p) || p.length !== 2 || p.some(n => !Number.isFinite(n) || Math.abs(n) > 1e6)) throw new RangeError('polygon coordinates must be finite metre pairs');
    return [...p];
  });
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const a = points[i], b = points[(i + 1) % n];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < EPS) throw new RangeError('polygon has a zero-length edge');
    for (let j = i + 1; j < n; j++) {
      if (j === i + 1 || (i === 0 && j === n - 1)) continue;
      if (segmentsIntersect(a, b, points[j], points[(j + 1) % n])) throw new RangeError('polygon self-intersects');
    }
  }
  const area2 = points.reduce((sum, p, i) => sum + p[0] * points[(i + 1) % n][1] - points[(i + 1) % n][0] * p[1], 0);
  if (Math.abs(area2) < EPS) throw new RangeError('polygon has zero area');
  return points;
}
function inside(point, polygon) {
  let hits = false;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length];
    if (onSegment(a, b, point)) return true;
    if ((a[1] > point[1]) !== (b[1] > point[1]) &&
        point[0] < a[0] + (point[1] - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) hits = !hits;
  }
  return hits;
}
function pointSegmentDistance(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
function rectangleFits(x, y, width, depth, polygon, setback) {
  const r = [[x - width / 2, y - depth / 2], [x + width / 2, y - depth / 2],
    [x + width / 2, y + depth / 2], [x - width / 2, y + depth / 2]];
  if (!r.every(p => inside(p, polygon))) return false;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length];
    // A concavity can slice through the rectangle while all corners are inside.
    if (a[0] > r[0][0] + EPS && a[0] < r[1][0] - EPS && a[1] > r[0][1] + EPS && a[1] < r[2][1] - EPS) return false;
    for (let j = 0; j < 4; j++) {
      const c = r[j], d = r[(j + 1) % 4];
      if (properCross(a, b, c, d)) return false;
      if (setback > 0 && Math.min(pointSegmentDistance(a, c, d), pointSegmentDistance(b, c, d),
        pointSegmentDistance(c, a, b), pointSegmentDistance(d, a, b)) < setback - EPS) return false;
    }
  }
  return true;
}

/** Deterministic row-major grid clipped by a finite simple polygon. Default preserves box-only placements. */
export function planApiaryInPolygon({ polygon, columnSpacing = 1.2, rowSpacing = 2, setback = 0,
  facing = 'south', footprint = 'box', frontAccess = 0 } = {}) {
  const site = validatePolygon(polygon);
  if (!Object.hasOwn(faces, facing)) throw new RangeError('unknown facing');
  if (!['box', 'equipment', 'topbar'].includes(footprint)) throw new RangeError('unknown footprint');
  if (!Number.isFinite(frontAccess) || frontAccess < 0) throw new RangeError('frontAccess must be nonnegative and finite');
  const bodyWidth = footprint === 'topbar' ? 0.92 : WIDTH;
  const bodyDepth = footprint === 'topbar' ? 0.49 : DEPTH;
  const width = facing === 'east' || facing === 'west' ? bodyDepth : bodyWidth;
  const depth = facing === 'east' || facing === 'west' ? bodyWidth : bodyDepth;
  const offsets = footprint === 'topbar' ? topBarOffsets(facing, frontAccess) :
    footprint === 'equipment' ? equipmentOffsets(facing, frontAccess) :
    { minX: -width / 2, maxX: width / 2, minY: -depth / 2, maxY: depth / 2 };
  const envelopeWidth = offsets.maxX - offsets.minX, envelopeDepth = offsets.maxY - offsets.minY;
  if (!Number.isFinite(columnSpacing) || columnSpacing < envelopeWidth ||
      !Number.isFinite(rowSpacing) || rowSpacing < envelopeDepth) throw new RangeError('spacing must exceed selected footprint');
  if (!Number.isFinite(setback) || setback < 0) throw new RangeError('setback must be nonnegative and finite');
  const xs = site.map(p => p[0]), ys = site.map(p => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const columns = Math.max(0, Math.floor((maxX - minX - envelopeWidth - 2 * setback + EPS) / columnSpacing) + 1);
  const rows = Math.max(0, Math.floor((maxY - minY - envelopeDepth - 2 * setback + EPS) / rowSpacing) + 1);
  if (columns * rows > 100000) throw new RangeError('site grid exceeds 100000 candidates');
  const [dx, dy] = faces[facing], hives = [];
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const x = round(footprint !== 'box' ? minX + setback - offsets.minX + column * columnSpacing :
      minX + setback + width / 2 + column * columnSpacing);
    const y = round(footprint !== 'box' ? minY + setback - offsets.minY + row * rowSpacing :
      minY + setback + depth / 2 + row * rowSpacing);
    const centerX = x + (offsets.minX + offsets.maxX) / 2;
    const centerY = y + (offsets.minY + offsets.maxY) / 2;
    if (!rectangleFits(centerX, centerY, envelopeWidth, envelopeDepth, site, setback)) continue;
    if (hives.length >= 1000) throw new RangeError('maximum 1000 hives');
    const clearance = { minX: x + offsets.minX, maxX: x + offsets.maxX,
      minY: y + offsets.minY, maxY: y + offsets.maxY };
    hives.push({ id: `hive-${row + 1}-${column + 1}`, row: row + 1, column: column + 1,
      x: round(x), y: round(y), width, depth, facing,
      ...(footprint !== 'box' ? { clearance } : {}),
      entrance: { x: round(x + dx * width / 2), y: round(y + dy * depth / 2) } });
  }
  return { unit: 'm', hives, bounds: { width: round(maxX - minX), depth: round(maxY - minY) },
    site: { polygon: site, setback, ...(footprint !== 'box' ? { footprint, frontAccess } : {}) } };
}

export function renderApiarySvg(plan) {
  const scale = 120, pad = 40;
  const width = Math.ceil(plan.bounds.width * scale + pad * 2);
  const height = Math.ceil(plan.bounds.depth * scale + pad * 2);
  const originX = plan.site ? Math.min(...plan.site.polygon.map(p => p[0])) : 0;
  const originY = plan.site ? Math.min(...plan.site.polygon.map(p => p[1])) : 0;
  const toX = x => round((pad + (x - originX) * scale) * 1000) / 1000;
  const toY = y => round((pad + (y - originY) * scale) * 1000) / 1000;
  const siteShape = plan.site ? `<polygon class="site-boundary" points="${plan.site.polygon.map(([x, y]) => `${toX(x)},${toY(y)}`).join(' ')}" fill="#577653" stroke="#f3cc72" stroke-width="3"/>` : '';
  const cells = plan.hives.map(h => {
    const x = toX(h.x - h.width / 2);
    const y = toY(h.y - h.depth / 2);
    const w = h.width * scale, d = h.depth * scale;
    const ex = toX(h.entrance.x), ey = toY(h.entrance.y);
    const envelope = h.clearance ? `<rect class="equipment-envelope" x="${toX(h.clearance.minX)}" y="${toY(h.clearance.minY)}" width="${(h.clearance.maxX - h.clearance.minX) * scale}" height="${(h.clearance.maxY - h.clearance.minY) * scale}" fill="none" stroke="#9de4d5" stroke-width="2" stroke-dasharray="5 3"/>` : '';
    return `<g class="hive" aria-label="Hive ${h.row}-${h.column}">
      <title>Hive ${h.row}-${h.column}, facing ${h.facing}</title>
      ${envelope}<rect x="${x}" y="${y}" width="${w}" height="${d}" rx="3" fill="#61442a"/>
      <rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${d - 8}" fill="#dba852" stroke="#f4db91" stroke-width="2"/>
      <path d="M ${x + 7} ${y + d / 2} H ${x + w - 7}" stroke="#704924" stroke-width="2"/>
      <rect class="roof" x="${x + 10}" y="${y + 10}" width="${w - 20}" height="${d - 20}" fill="#b8893c" stroke="#664623" stroke-width="1"/>
      <circle class="entrance" cx="${ex}" cy="${ey}" r="5" fill="#191a13" stroke="#fff1ad" stroke-width="2"/>
      <text x="${x + w / 2}" y="${y - 8}" text-anchor="middle" fill="#f7e9c1" font-size="12">${h.row}-${h.column}</text>
    </g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Apiary layout: ${plan.hives.length} hives" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="#273c30"/>${siteShape}
    <path d="M 24 24 v 18 M 24 24 l -5 8 M 24 24 l 5 8" stroke="#ecdbab" fill="none" stroke-width="2"/>
    <text x="19" y="19" fill="#ecdbab" font-size="12">N</text>${cells}
    <text x="${width - 10}" y="${height - 10}" text-anchor="end" fill="#ecdbab" font-size="12">${plan.bounds.width} × ${plan.bounds.depth} m</text>
  </svg>`;
}
