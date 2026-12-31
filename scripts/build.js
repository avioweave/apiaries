import { copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('docs/vendor/addons', { recursive: true });
for (const [source, dest] of [
  ['src/apiary.js', 'docs/apiary.js'],
  ['src/assets.js', 'docs/assets.js'],
  ['src/textures.js', 'docs/textures.js'],
  ['src/season.js', 'docs/season.js'],
  ['demo/app.js', 'docs/app.js'],
  ['demo/presentation.js', 'docs/presentation.js'],
  ['icon.svg', 'docs/icon.svg'],
  ['node_modules/three/build/three.module.min.js', 'docs/vendor/three.module.min.js'],
  ['node_modules/three/examples/jsm/controls/OrbitControls.js', 'docs/vendor/addons/OrbitControls.js'],
  ['node_modules/three/LICENSE', 'docs/vendor/three-LICENSE'],
]) copyFileSync(source, dest);
console.log('Mirrored assets, planner, demo, favicon and pinned MIT Three.js into docs/');
