import * as THREE from 'three';

// Original deterministic albedo maps. No canvas, image downloads, or random runtime state.
function hash(x, y, seed) {
  let n = Math.imul(x + seed * 17, 374761393) + Math.imul(y + seed * 31, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function texture(kind, size = 128) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const noise = hash(x, y, kind === 'wood' ? 7 : 19);
    let shade;
    if (kind === 'wood') {
      // Long horizontal, slightly wandering wood fibres with occasional dark pores.
      const wave = y * 0.32 + 1.7 * Math.sin(x * 0.09) + 0.5 * Math.sin(x * 0.32);
      shade = 220 + 21 * Math.sin(wave) + 8 * Math.sin(wave * 2.3) + 11 * (noise - 0.5);
      if (noise < 0.025) shade -= 25;
    } else {
      // Galvanized roof grain, periodic narrow rolls and low-amplitude wear.
      const seam = Math.pow(Math.max(0, Math.cos(x / size * Math.PI * 16)), 18);
      shade = 213 + 15 * Math.sin(x * 0.21 + Math.sin(y * 0.08)) + 8 * (noise - 0.5) + 25 * seam;
    }
    const value = Math.max(100, Math.min(255, Math.round(shade)));
    const i = (y * size + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = value;
    data[i + 3] = 255;
  }
  const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  map.name = kind === 'wood' ? 'procedural-wood-grain' : 'procedural-roof-grain';
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

let maps;
export function getHiveTextures() {
  return maps ||= { wood: texture('wood'), roof: texture('roof') };
}
