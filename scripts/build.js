import { copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('docs', { recursive: true });
for (const [source, dest] of [
  ['src/apiary.js', 'docs/apiary.js'],
  ['demo/app.js', 'docs/app.js'],
  ['icon.svg', 'docs/icon.svg'],
]) copyFileSync(source, dest);
console.log('Mirrored apiary module, demo controller and favicon into docs/');
