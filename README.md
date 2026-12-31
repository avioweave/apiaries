# AvioWeave Apiaries

<img src="icon.svg" width="72" height="72" alt="icon" align="right">

Beekeeping for browser flight sims: hives, apiary layouts, and the tools and labeling used to harvest and sell honey. Part of the [AvioWeave](https://github.com/avioweave) family.

## Try the planner

[Open the interactive apiary planner](https://avioweave.github.io/apiaries/). Adjust rows, columns, center-to-center pitches and entrance heading; preview the top-down hive layout and export either coordinates (JSON) or a self-contained SVG. The artwork is original procedural SVG, with no third-party assets.

For local development, use Node.js 18+ (no install or external packages):

```sh
npm run check
python3 -m http.server 8000 --directory docs
# Open http://localhost:8000/
```

`npm run build` mirrors the browser module, demo controller and favicon into `docs/`. `npm test` checks generated layout, errors, SVG geometry and byte parity for the mirrored Pages assets. Commit `docs/` after building: Pages serves `main:/docs`, not repository-root source files.

## JS API

```js
import { generateApiary, renderApiarySvg } from './src/apiary.js';
const plan = generateApiary({ rows: 2, columns: 3, columnSpacing: 1.2, rowSpacing: 2, facing: 'south' });
console.log(plan.bounds, plan.hives[0].entrance);
const svg = renderApiarySvg(plan);
```

Coordinates and dimensions are metres, with origin at the **north-west** corner, +x east and +y south. Hive centers use a 0.51 × 0.42 m footprint; `entrance` is on the selected face. Rows/columns range from 1 to 100 with at most 1000 hives, and pitches cannot be smaller than a hive footprint. The footprint bounding box includes hives only, **not** access aisles, setbacks, terrain, or local requirements. This is a schematic sim/layout primitive, not a site-safety recommendation or an architectural hive model.

## Vision
- Hive/apiary models (Langstroth boxes most common locally, frames, smokers, bee suits)
- The processing side: extractors, uncapping tools, filtering, bottling, labeling conventions real honey producers use (varietal, harvest date, local-source claims)
- Bee flight/foraging behavior tied into pollination, which could tie into Plants/Trees' bloom timing and Wildlife's pollinator-relevant species

> **Working codename — not yet confirmed by Lewis.**
