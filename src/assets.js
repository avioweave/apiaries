import * as THREE from 'three';
import { getHiveTextures } from './textures.js';
import { createSeasonDetails } from './season.js';

/** Metres; local +Z is the entrance/front, +Y is up, centered on the hive footprint. */
export const HIVE_COLORS = Object.freeze({ ochre: 0xd9a24f, sage: 0x78977d, ivory: 0xe9d7ad, blue: 0x648c9f });
export const HIVE_ROOFS = Object.freeze(['pitched', 'flat']);
const WIDTH = 0.51, DEPTH = 0.42;

function piece(parent, name, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function box(parent, name, size, material, center) {
  return piece(parent, name, new THREE.BoxGeometry(...size), material, ...center);
}

function inspectionFrames(hive, wood) {
  const frames = new THREE.Group(); frames.name = 'inspection-frames'; hive.add(frames);
  const wax = new THREE.MeshStandardMaterial({ name: 'wax-comb', color: 0xc9933b, roughness: 0.92 });
  const cell = new THREE.MeshStandardMaterial({ name: 'wax-cell', color: 0x9a6327, roughness: 0.9 });
  for (let i = 0; i < 7; i++) {
    const frame = new THREE.Group();
    frame.name = i === 3 ? 'lifted-frame' : 'seated-frame';
    frame.position.set(0, i === 3 ? 0.23 : 0, (i - 3) * 0.05);
    frames.add(frame);
    box(frame, 'frame-top', [0.455, 0.016, 0.028], wood, [0, 0.65, 0]);
    for (const x of [-0.209, 0.209]) box(frame, 'frame-side', [0.013, 0.129, 0.021], wood, [x, 0.5775, 0]);
    box(frame, 'frame-bottom', [0.427, 0.011, 0.021], wood, [0, 0.512, 0]);
    box(frame, 'comb', [0.403, 0.105, 0.012], wax, [0, 0.578, 0]);
    // A shallow hexagonal relief on the lifted comb's two visible faces.
    if (i === 3) for (const side of [-1, 1]) {
      for (let row = 0; row < 4; row++) for (let column = 0; column < 9; column++) {
        const hex = piece(frame, 'comb-cell', new THREE.CylinderGeometry(0.016, 0.016, 0.002, 6), cell,
          (column - 4) * 0.041 + (row % 2) * 0.02, 0.535 + row * 0.027, side * 0.007);
        hex.rotation.x = Math.PI / 2;
      }
    }
  }
  return frames;
}

/** Create a standalone reusable THREE.Group hive. Caller owns its geometry/material disposal. */
export function createHive({ color = 'ochre', roof = 'pitched', month, inspection = false } = {}) {
  if (typeof inspection !== 'boolean') throw new TypeError('inspection must be boolean');
  if (!Object.hasOwn(HIVE_COLORS, color)) throw new RangeError(`unknown hive color: ${color}`);
  if (!HIVE_ROOFS.includes(roof)) throw new RangeError(`unknown roof: ${roof}`);
  const hive = new THREE.Group(); hive.name = 'hive';
  const maps = getHiveTextures();
  const paint = new THREE.MeshStandardMaterial({ name: 'paint', color: HIVE_COLORS[color], map: maps.wood, roughness: 0.8 });
  const wood = new THREE.MeshStandardMaterial({ name: 'wood', color: 0x755030, map: maps.wood, roughness: 0.94 });
  const trim = new THREE.MeshStandardMaterial({ name: 'trim', color: 0xf1dfb7, roughness: 0.85 });
  const metal = new THREE.MeshStandardMaterial({ name: 'metal', color: 0x78858a, map: maps.roof, metalness: 0.65, roughness: 0.38, side: THREE.DoubleSide });
  const dark = new THREE.MeshStandardMaterial({ name: 'entrance', color: 0x20190e, roughness: 1 });

  // Four feet and two rails leave visible air under the bottom board.
  const stand = new THREE.Group(); stand.name = 'stand'; hive.add(stand);
  for (const x of [-0.205, 0.205]) for (const z of [-0.16, 0.16])
    box(stand, 'stand-leg', [0.052, 0.17, 0.052], wood, [x, 0.085, z]);
  for (const x of [-0.205, 0.205]) box(stand, 'stand-rail', [0.057, 0.045, 0.4], wood, [x, 0.18, 0]);
  box(hive, 'bottom-board', [WIDTH, 0.043, DEPTH], wood, [0, 0.217, 0]);
  // The lower front wall stops around a real entrance opening; the dark
  // surface sits behind the opening rather than being painted on a solid box.
  const broodWidth = WIDTH - 0.015, broodDepth = DEPTH - 0.012;
  const broodBottom = 0.2395, broodTop = 0.4845, openingTop = 0.2685;
  const frontZ = broodDepth / 2 - 0.008;
  box(hive, 'brood-box', [broodWidth, broodTop - openingTop, 0.016], paint,
    [0, (broodTop + openingTop) / 2, frontZ]);
  for (const side of [-1, 1]) {
    box(hive, 'brood-side', [0.016, broodTop - broodBottom, broodDepth], paint,
      [side * (broodWidth / 2 - 0.008), (broodTop + broodBottom) / 2, 0]);
    box(hive, 'entrance-cheek', [(broodWidth - 0.23) / 2 - 0.016, openingTop - broodBottom, 0.016], paint,
      [side * (0.23 / 2 + ((broodWidth - 0.23) / 2 - 0.016) / 2), (openingTop + broodBottom) / 2, frontZ]);
  }
  box(hive, 'brood-back', [broodWidth - 0.032, broodTop - broodBottom, 0.016], paint,
    [0, (broodTop + broodBottom) / 2, -frontZ]);
  box(hive, 'entrance', [0.23, openingTop - broodBottom, 0.008], dark,
    [0, (openingTop + broodBottom) / 2, 0.165]);
  box(hive, 'entrance-sill', [0.23, 0.005, 0.044], wood, [0, broodBottom + 0.0025, 0.182]);
  box(hive, 'brood-rim', [WIDTH + 0.003, 0.016, DEPTH + 0.003], trim, [0, 0.492, 0]);
  if (inspection) {
    const bodyWidth = WIDTH - 0.015, bodyDepth = DEPTH - 0.012;
    // Four real walls and four independent rim rails leave the frame opening clear.
    for (const z of [-1, 1]) box(hive, z > 0 ? 'super-box' : 'super-back',
      [bodyWidth, 0.143, 0.018], paint, [0, 0.572, z * (bodyDepth / 2 - 0.009)]);
    for (const x of [-1, 1]) box(hive, 'super-side', [0.018, 0.143, bodyDepth - 0.036], paint,
      [x * (bodyWidth / 2 - 0.009), 0.572, 0]);
    for (const z of [-1, 1]) box(hive, 'super-rim', [WIDTH + 0.003, 0.014, 0.018], trim,
      [0, 0.65, z * (DEPTH / 2 - 0.009)]);
    for (const x of [-1, 1]) box(hive, 'super-rim', [0.018, 0.014, DEPTH - 0.036], trim,
      [x * (WIDTH / 2 - 0.009), 0.65, 0]);
    inspectionFrames(hive, wood);
  } else {
    box(hive, 'super-box', [WIDTH - 0.015, 0.143, DEPTH - 0.012], paint, [0, 0.572, 0]);
    box(hive, 'super-rim', [WIDTH + 0.003, 0.014, DEPTH + 0.003], trim, [0, 0.65, 0]);
  }
  for (const y of [0.29, 0.36, 0.43, 0.56]) {
    for (const z of [-0.208, 0.208]) box(hive, 'wood-joint', [0.485, 0.003, 0.004], wood, [0, y, z]);
  }
  // Projecting landing board marks the open front passage.
  box(hive, 'landing-board', [0.32, 0.016, 0.16], wood, [0, 0.222, 0.255]);
  for (const x of [-0.255, 0.255]) {
    box(hive, x < 0 ? 'handle-left' : 'handle-right', [0.015, 0.023, 0.108], wood, [x, 0.575, 0]);
    box(hive, 'handle-bracket', [0.013, 0.04, 0.012], metal, [x * 1.035, 0.575, -0.055]);
    box(hive, 'handle-bracket', [0.013, 0.04, 0.012], metal, [x * 1.035, 0.575, 0.055]);
  }
  const cap = new THREE.Group(); cap.name = 'roof'; hive.add(cap);
  if (roof === 'flat') {
    box(cap, 'roof-flashing', [0.56, 0.052, 0.47], metal, [0, 0.687, 0]);
    box(cap, 'roof-lip', [0.565, 0.018, 0.476], metal, [0, 0.664, 0]);
  } else {
    const half = 0.286, rise = 0.105, angle = Math.atan2(rise, half);
    for (const side of [-1, 1]) {
      const slope = box(cap, 'roof-panel', [Math.hypot(half, rise) + 0.012, 0.022, 0.48], metal,
        [side * half / 2, 0.674 + rise / 2, 0]);
      slope.rotation.z = -side * angle;
      for (const distance of [0.085, 0.18, 0.245]) {
        const x = side * distance;
        box(cap, 'roof-seam', [0.008, 0.014, 0.46], metal, [x, 0.674 + rise * (1 - distance / half) + 0.012, 0]);
      }
      box(cap, 'eave', [0.018, 0.04, 0.49], metal, [side * half, 0.671, 0]);
    }
    box(cap, 'ridge', [0.025, 0.027, 0.49], metal, [0, 0.787, 0]);
    const triangle = new THREE.Shape();
    triangle.moveTo(-0.255, 0.667); triangle.lineTo(0.255, 0.667); triangle.lineTo(0, 0.767); triangle.closePath();
    const gable = new THREE.ExtrudeGeometry(triangle, { depth: 0.014, bevelEnabled: false });
    piece(cap, 'front-gable', gable, trim, 0, 0, 0.211);
    piece(cap, 'back-gable', gable, trim, 0, 0, -0.225);
  }
  if (month !== undefined) {
    const details = createSeasonDetails({ month, roof });
    if (inspection) for (const snow of [...details.children].filter(child => child.name === 'roof-snow')) {
      details.remove(snow);
      cap.add(snow); // snow remains on the detached lid, never floating above the super
    }
    hive.add(details);
  }
  if (inspection) cap.position.set(0.75, -0.64, -0.28);
  return hive;
}

/** Illustrative long top-bar hive; +Z faces its entrance, dimensions in metres. */
export function createTopBarHive({ roofOpen = false, month } = {}) {
  if (typeof roofOpen !== 'boolean') throw new TypeError('roofOpen must be boolean');
  if (month !== undefined && (!Number.isInteger(month) || month < 1 || month > 12)) throw new RangeError('month must be 1–12');
  const hive = new THREE.Group(); hive.name = 'top-bar-hive';
  const maps = getHiveTextures();
  const wood = new THREE.MeshStandardMaterial({ name: 'topbar-wood', color: 0xa67742, map: maps.wood, roughness: 0.9, side: THREE.DoubleSide });
  const edge = new THREE.MeshStandardMaterial({ name: 'topbar-edge', color: 0x624426, map: maps.wood, roughness: 0.9 });
  const metal = new THREE.MeshStandardMaterial({ name: 'topbar-roof-metal', color: 0x8e9996, map: maps.roof, metalness: 0.55, roughness: 0.45 });
  const dark = new THREE.MeshStandardMaterial({ name: 'topbar-entrance', color: 0x272016, roughness: 1 });
  const stand = new THREE.Group(); stand.name = 'stand'; hive.add(stand);
  for (const x of [-0.39, 0.39]) for (const z of [-0.17, 0.17]) {
    box(stand, 'stand-leg', [0.055, 0.35, 0.055], edge, [x, 0.175, z]);
  }
  for (const z of [-0.17, 0.17]) box(stand, 'stand-rail', [0.87, 0.045, 0.055], edge, [0, 0.325, z]);
  // Four separate panels surround an actual hollow trapezoidal trough.
  const panel = (name, verts) => {
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(verts.flat(), 3));
    shape.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    shape.setIndex([0, 1, 2, 0, 2, 3]); shape.computeVertexNormals();
    return piece(hive, name, shape, wood, 0, 0, 0);
  };
  for (const s of [-1, 1]) {
    const zAt = y => s * (0.12 + (y - 0.37) * 0.125 / 0.26);
    const sideQuad = (x0, x1, y0, y1) => panel('trough-side',
      [[x0, y0, zAt(y0)], [x1, y0, zAt(y0)], [x1, y1, zAt(y1)], [x0, y1, zAt(y1)]]);
    if (s < 0) sideQuad(-0.46, 0.46, 0.37, 0.63);
    else {
      sideQuad(-0.46, 0.46, 0.37, 0.394);
      sideQuad(-0.46, -0.065, 0.394, 0.416);
      sideQuad(0.065, 0.46, 0.394, 0.416);
      sideQuad(-0.46, 0.46, 0.416, 0.63);
    }
    panel('trough-end', [[s * 0.46, 0.37, -0.12], [s * 0.46, 0.37, 0.12],
      [s * 0.46, 0.63, 0.245], [s * 0.46, 0.63, -0.245]]);
    box(hive, 'top-rim', [0.95, 0.018, 0.022], edge, [0, 0.635, s * 0.25]);
  }
  box(hive, 'trough-floor', [0.92, 0.018, 0.25], edge, [0, 0.37, 0]);
  const bars = new THREE.Group(); bars.name = 'top-bars'; hive.add(bars);
  for (let i = 0; i < 27; i++) {
    const bar = box(bars, 'top-bar', [0.032, 0.022, 0.52], wood, [(i - 13) * 0.033, 0.661, 0]);
    // A guide underneath each bar suggests where the comb would start.
    box(bar, 'comb-guide', [0.009, 0.008, 0.42], edge, [0, -0.015, 0]);
  }
  box(hive, 'entrance', [0.13, 0.022, 0.006], dark, [0, 0.405, 0.105]);
  box(hive, 'landing-board', [0.21, 0.016, 0.18], edge, [0, 0.38, 0.295]);
  const roof = new THREE.Group(); roof.name = 'roof'; hive.add(roof);
  box(roof, 'roof-skin', [1.04, 0.024, 0.58], metal, [0, 0.765, 0]);
  for (const x of [-0.49, 0.49]) box(roof, 'roof-end', [0.023, 0.075, 0.58], edge, [x, 0.724, 0]);
  for (const z of [-0.27, 0.27]) box(roof, 'roof-rail', [0.98, 0.035, 0.024], edge, [0, 0.733, z]);
  if ([12, 1, 2].includes(month)) box(roof, 'roof-snow', [1.0, 0.012, 0.54],
    new THREE.MeshStandardMaterial({ name: 'snow', color: 0xe8f1eb, roughness: 1 }), [0, 0.784, 0]);
  if (month !== undefined && ![12, 1, 2].includes(month)) hive.add(createSeasonDetails({ month }));
  // Detached lid lies flat behind the trough, leaving the bars readable.
  roof.position.set(0, roofOpen ? -0.685 : -0.011, roofOpen ? -0.68 : 0);
  return hive;
}

/** Handheld bee smoker, grounded at y=0, about 28 cm tall. No simulated smoke. */
export function createSmoker() {
  const smoker = new THREE.Group(); smoker.name = 'smoker';
  const metal = new THREE.MeshStandardMaterial({ name: 'smoker-metal', color: 0x8b9695, metalness: 0.78, roughness: 0.34 });
  const leather = new THREE.MeshStandardMaterial({ name: 'bellows-leather', color: 0x563527, roughness: 0.95 });
  const wood = new THREE.MeshStandardMaterial({ name: 'smoker-wood', color: 0x9c7145, map: getHiveTextures().wood, roughness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ name: 'vent-dark', color: 0x252b2b, roughness: 0.9 });
  const cylinder = (name, top, bottom, height, material, x, y, z) =>
    piece(smoker, name, new THREE.CylinderGeometry(top, bottom, height, 24), material, x, y, z);
  cylinder('foot-ring', 0.067, 0.068, 0.016, metal, 0, 0.012, 0);
  cylinder('firebox', 0.062, 0.062, 0.15, metal, 0, 0.095, 0);
  cylinder('lid-rim', 0.077, 0.067, 0.019, metal, 0, 0.179, 0);
  cylinder('lid', 0.032, 0.077, 0.063, metal, 0, 0.218, 0);
  const spout = cylinder('spout', 0.018, 0.034, 0.062, metal, 0.023, 0.259, 0);
  spout.rotation.z = -0.26;
  cylinder('spout-mouth', 0.02, 0.02, 0.006, dark, 0.031, 0.29, 0);
  for (const a of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
    const vent = piece(smoker, 'vent', new THREE.SphereGeometry(0.009, 8, 6), dark,
      0.052 * Math.cos(a), 0.207, 0.052 * Math.sin(a));
    vent.scale.set(1, 0.6, 1);
  }
  // Wooden squeeze paddles and folded leather bellows behind the cylindrical firebox.
  box(smoker, 'bellows', [0.02, 0.105, 0.1], leather, [-0.105, 0.085, 0]);
  for (const x of [-0.121, -0.086]) box(smoker, 'bellows-paddle', [0.012, 0.12, 0.116], wood, [x, 0.09, 0]);
  for (const y of [0.06, 0.08, 0.10, 0.12]) box(smoker, 'bellows-fold', [0.033, 0.005, 0.108], leather, [-0.105, y, 0]);
  cylinder('air-pipe', 0.011, 0.011, 0.055, metal, -0.057, 0.125, 0).rotation.z = Math.PI / 2;
  const handle = piece(smoker, 'handle', new THREE.TorusGeometry(0.055, 0.006, 8, 24), metal, 0.047, 0.105, -0.016);
  handle.rotation.y = Math.PI / 2;
  return smoker;
}

/** Handheld steel hive tool, grounded at y=0, about 25 cm long, lying flat. */
export function createHiveTool() {
  const tool = new THREE.Group(); tool.name = 'hive-tool';
  const steel = new THREE.MeshStandardMaterial({ name: 'tool-steel', color: 0xb7c1c4, metalness: 0.85, roughness: 0.3 });
  const thickness = 0.0045, half = thickness / 2;
  box(tool, 'tool-shaft', [0.15, thickness, 0.022], steel, [0, half, 0]);
  // Flattened beveled scraper paddle at one end, slightly wider than the shaft.
  box(tool, 'tool-scraper', [0.05, thickness, 0.033], steel, [0.1, half, 0]);
  box(tool, 'tool-bevel', [0.014, thickness * 0.6, 0.03], steel, [0.122, half, 0]);
  // Curled hook at the other end, bent in the plane of the flat bar, for prying frames/nails.
  const hook = piece(tool, 'tool-hook', new THREE.TorusGeometry(0.021, 0.0032, 8, 20, Math.PI * 1.2),
    steel, -0.096, half, 0);
  hook.rotation.x = Math.PI / 2;
  hook.rotation.z = Math.PI * 0.35;
  box(tool, 'tool-notch', [0.016, thickness, 0.009], steel, [-0.116, half, 0.013]);
  return tool;
}

/** Bee veil helmet on a stand with a laid pair of gauntlet gloves, grounded at y=0, ~0.52 m tall. */
export function createBeeVeil() {
  const gear = new THREE.Group(); gear.name = 'bee-veil';
  const wood = new THREE.MeshStandardMaterial({ name: 'veil-stand-wood', color: 0x8a6643, map: getHiveTextures().wood, roughness: 0.9 });
  const fabric = new THREE.MeshStandardMaterial({ name: 'veil-helmet', color: 0xf3efe0, roughness: 0.82 });
  const net = new THREE.MeshStandardMaterial({ name: 'veil-net', color: 0x1c1f1d, roughness: 0.75, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const band = new THREE.MeshStandardMaterial({ name: 'veil-band', color: 0x2c2c2c, roughness: 0.8 });
  const leather = new THREE.MeshStandardMaterial({ name: 'glove-leather', color: 0xd8c08a, roughness: 0.88 });
  const cuff = new THREE.MeshStandardMaterial({ name: 'glove-cuff', color: 0xe9dcb8, roughness: 0.85 });

  // Upright peg stand the helmet rests on, like a hat stand.
  piece(gear, 'stand-base', new THREE.CylinderGeometry(0.07, 0.078, 0.018, 20), wood, 0, 0.009, 0);
  piece(gear, 'stand-pole', new THREE.CylinderGeometry(0.014, 0.017, 0.4, 14), wood, 0, 0.218, 0);

  // Wide-brimmed pith-style helmet with an attached netted veil draping below the brim.
  const helmet = new THREE.Group(); helmet.name = 'helmet'; helmet.position.set(0, 0.418, 0); gear.add(helmet);
  piece(helmet, 'helmet-crown', new THREE.SphereGeometry(0.095, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), fabric, 0, 0.01, 0);
  piece(helmet, 'helmet-brim', new THREE.CylinderGeometry(0.15, 0.15, 0.012, 24), fabric, 0, -0.03, 0);
  piece(helmet, 'veil-net', new THREE.CylinderGeometry(0.145, 0.12, 0.2, 20, 1, true), net, 0, -0.14, 0);
  piece(helmet, 'veil-band', new THREE.TorusGeometry(0.12, 0.006, 8, 24), band, 0, -0.238, 0).rotation.x = Math.PI / 2;

  // A laid pair of gauntlet gloves resting at the base of the stand.
  for (const side of [-1, 1]) {
    const glove = new THREE.Group(); glove.name = 'glove'; glove.position.set(side * 0.13, 0, 0.09); gear.add(glove);
    glove.rotation.y = side * 0.35;
    box(glove, 'glove-palm', [0.09, 0.012, 0.12], leather, [0, 0.006, 0]);
    for (let i = 0; i < 4; i++) box(glove, 'glove-finger', [0.016, 0.01, 0.055], leather, [-0.03 + i * 0.02, 0.006, 0.083]);
    box(glove, 'glove-thumb', [0.022, 0.01, 0.045], leather, [-0.05, 0.006, 0.01]);
    box(glove, 'glove-cuff', [0.1, 0.014, 0.085], cuff, [0, 0.007, -0.085]);
  }
  return gear;
}

/** Ground-level, transparent polygon fill and boundary in world metres (+Z south). */
export function createSiteOverlay(plan) {
  if (!plan?.site?.polygon) throw new TypeError('expected a polygon apiary plan');
  const points = plan.site.polygon;
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  for (const point of points.slice(1)) shape.lineTo(...point);
  shape.closePath();
  const overlay = new THREE.Group(); overlay.name = 'site-overlay';
  const fill = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({
    name: 'site-fill', color: 0x527965, transparent: true, opacity: 0.58, depthWrite: false, side: THREE.DoubleSide,
  }));
  fill.name = 'site-fill'; fill.rotation.x = Math.PI / 2; fill.position.y = 0.006;
  overlay.add(fill);
  const vertices = points.flatMap(([x, z]) => [x, 0.016, z]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  const outline = new THREE.LineLoop(geometry, new THREE.LineBasicMaterial({ name: 'site-outline', color: 0xffdc78 }));
  outline.name = 'site-outline'; overlay.add(outline);
  for (const h of plan.hives) if (h.clearance) {
    const { minX, maxX, minY, maxY } = h.clearance;
    const envelope = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(minX, 0.023, minY), new THREE.Vector3(maxX, 0.023, minY),
      new THREE.Vector3(maxX, 0.023, maxY), new THREE.Vector3(minX, 0.023, maxY),
    ]);
    const line = new THREE.LineLoop(envelope, new THREE.LineBasicMaterial({ color: 0x9de4d5 }));
    line.name = 'equipment-envelope'; overlay.add(line);
  }
  return overlay;
}

/** Plan x (east) becomes world x; plan y (south) becomes world z, origin NW corner. */
export function createApiary(plan, options = {}) {
  if (!plan || !Array.isArray(plan.hives)) throw new TypeError('expected a generated apiary plan');
  const group = new THREE.Group(); group.name = 'apiary';
  const headings = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 };
  const type = options.type ?? (plan.site?.footprint === 'topbar' ? 'topbar' : 'langstroth');
  if (!['topbar', 'langstroth'].includes(type)) throw new RangeError('unknown hive type');
  for (const h of plan.hives) {
    if (!Object.hasOwn(headings, h.facing)) throw new RangeError('unknown hive facing');
    const hive = type === 'topbar' ? createTopBarHive(options) : createHive(options);
    hive.name = h.id;
    hive.position.set(h.x, 0, h.y);
    hive.rotation.y = headings[h.facing];
    group.add(hive);
  }
  return group;
}
