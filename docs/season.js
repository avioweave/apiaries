import * as THREE from 'three';

/** Visual season labels only: no bee population, bloom, weather, or honey simulation. */
export function seasonForMonth(month) {
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new RangeError('month must be an integer from 1 to 12');
  if (month === 12 || month <= 2) return 'winter';
  if (month <= 5) return 'spring';
  if (month <= 8) return 'summer';
  return 'autumn';
}
function add(group, name, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name; mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

/** Local +Z is the hive front. Add to a hive or scene at its local origin. */
export function createSeasonDetails({ month, roof = 'pitched' } = {}) {
  const season = seasonForMonth(month);
  if (!['pitched', 'flat'].includes(roof)) throw new RangeError('unknown roof');
  const group = new THREE.Group(); group.name = `season-${season}`;
  if (season === 'winter') {
    const snow = new THREE.MeshStandardMaterial({ name: 'snow', color: 0xf3f5ee, roughness: 1 });
    const wood = new THREE.MeshStandardMaterial({ name: 'reducer-wood', color: 0x69462b, roughness: 0.9 });
    if (roof === 'flat') {
      add(group, 'roof-snow', new THREE.BoxGeometry(0.535, 0.017, 0.445), snow, 0, 0.721, 0);
    } else {
      const half = 0.286, rise = 0.105, angle = Math.atan2(rise, half);
      for (const side of [-1, 1]) {
        const panel = add(group, 'roof-snow', new THREE.BoxGeometry(Math.hypot(half, rise) - 0.025, 0.015, 0.455), snow,
          side * half / 2, 0.674 + rise / 2 + 0.018, 0);
        panel.rotation.z = -side * angle;
      }
    }
    // Narrow visible reducer bar at the entrance, shorter than the landing board.
    add(group, 'entrance-reducer', new THREE.BoxGeometry(0.19, 0.018, 0.008), wood, 0, 0.249, 0.22);
  } else if (season === 'spring' || season === 'summer') {
    const stem = new THREE.MeshStandardMaterial({ name: 'plant-stem', color: 0x537a3b, roughness: 1 });
    const petals = new THREE.MeshStandardMaterial({ name: `${season}-petal`, color: season === 'spring' ? 0xf4c2b5 : 0xf3c348, roughness: 0.9 });
    for (const [x, z, h] of [[-0.32, 0.28, 0.08], [0.31, 0.31, 0.11], [-0.33, -0.23, 0.07]]) {
      add(group, 'plant-stem', new THREE.CylinderGeometry(0.003, 0.004, h, 6), stem, x, h / 2, z);
      add(group, `${season}-flower`, new THREE.SphereGeometry(0.017, 8, 6), petals, x, h, z);
    }
  } else {
    const leaf = new THREE.MeshStandardMaterial({ name: 'autumn-leaf', color: 0xc87832, roughness: 1, side: THREE.DoubleSide });
    for (const [x, z] of [[-0.31, 0.27], [0.32, 0.31], [0.1, -0.28]]) {
      const mesh = add(group, 'autumn-leaf', new THREE.PlaneGeometry(0.045, 0.028), leaf, x, 0.014, z);
      mesh.rotation.x = -Math.PI / 2; mesh.rotation.z = x;
    }
  }
  return group;
}
