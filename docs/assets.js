import * as THREE from 'three';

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

/** Create a standalone reusable THREE.Group hive. Caller owns its geometry/material disposal. */
export function createHive({ color = 'ochre', roof = 'pitched' } = {}) {
  if (!Object.hasOwn(HIVE_COLORS, color)) throw new RangeError(`unknown hive color: ${color}`);
  if (!HIVE_ROOFS.includes(roof)) throw new RangeError(`unknown roof: ${roof}`);
  const hive = new THREE.Group(); hive.name = 'hive';
  const paint = new THREE.MeshStandardMaterial({ name: 'paint', color: HIVE_COLORS[color], roughness: 0.8 });
  const wood = new THREE.MeshStandardMaterial({ name: 'wood', color: 0x755030, roughness: 0.94 });
  const trim = new THREE.MeshStandardMaterial({ name: 'trim', color: 0xf1dfb7, roughness: 0.85 });
  const metal = new THREE.MeshStandardMaterial({ name: 'metal', color: 0x78858a, metalness: 0.65, roughness: 0.38, side: THREE.DoubleSide });
  const dark = new THREE.MeshStandardMaterial({ name: 'entrance', color: 0x20190e, roughness: 1 });

  // Four feet and two rails leave visible air under the bottom board.
  const stand = new THREE.Group(); stand.name = 'stand'; hive.add(stand);
  for (const x of [-0.205, 0.205]) for (const z of [-0.16, 0.16])
    box(stand, 'stand-leg', [0.052, 0.17, 0.052], wood, [x, 0.085, z]);
  for (const x of [-0.205, 0.205]) box(stand, 'stand-rail', [0.057, 0.045, 0.4], wood, [x, 0.18, 0]);
  box(hive, 'bottom-board', [WIDTH, 0.043, DEPTH], wood, [0, 0.217, 0]);
  box(hive, 'brood-box', [WIDTH - 0.015, 0.245, DEPTH - 0.012], paint, [0, 0.362, 0]);
  box(hive, 'brood-rim', [WIDTH + 0.003, 0.016, DEPTH + 0.003], trim, [0, 0.492, 0]);
  box(hive, 'super-box', [WIDTH - 0.015, 0.143, DEPTH - 0.012], paint, [0, 0.572, 0]);
  box(hive, 'super-rim', [WIDTH + 0.003, 0.014, DEPTH + 0.003], trim, [0, 0.65, 0]);
  // Recessed-looking dark slot below the brood box; projecting landing board marks the front.
  box(hive, 'entrance', [0.23, 0.018, 0.007], dark, [0, 0.249, 0.212]);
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
      box(cap, 'eave', [0.018, 0.04, 0.49], metal, [side * half, 0.671, 0]);
    }
    box(cap, 'ridge', [0.025, 0.027, 0.49], metal, [0, 0.787, 0]);
    const triangle = new THREE.Shape();
    triangle.moveTo(-0.255, 0.667); triangle.lineTo(0.255, 0.667); triangle.lineTo(0, 0.767); triangle.closePath();
    const gable = new THREE.ExtrudeGeometry(triangle, { depth: 0.014, bevelEnabled: false });
    piece(cap, 'front-gable', gable, trim, 0, 0, 0.211);
    piece(cap, 'back-gable', gable, trim, 0, 0, -0.225);
  }
  return hive;
}

/** Plan x (east) becomes world x; plan y (south) becomes world z, origin NW corner. */
export function createApiary(plan, options = {}) {
  if (!plan || !Array.isArray(plan.hives)) throw new TypeError('expected a generated apiary plan');
  const group = new THREE.Group(); group.name = 'apiary';
  const headings = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 };
  for (const h of plan.hives) {
    if (!Object.hasOwn(headings, h.facing)) throw new RangeError('unknown hive facing');
    const hive = createHive(options);
    hive.name = h.id;
    hive.position.set(h.x, 0, h.y);
    hive.rotation.y = headings[h.facing];
    group.add(hive);
  }
  return group;
}
