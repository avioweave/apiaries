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

## Scope & what to build next (read this first)

**Lewis's own words** (Dec 2026, describing what he wanted alongside wineries): *"if you could work in
apiaries and all the stuff people use for the tools, processing, and labeling of different honey products,
that would be a nice add-on."* The repo name itself is his — this is not a tentative placeholder waiting
on confirmation, it's a real, named ask with three distinct parts, **in priority order as he described them**:

1. **The tools and equipment people actually use to run hives and harvest honey** — this is the explicit
   emphasis in his own phrasing ("the stuff people use for the tools"), not just pretty hive boxes. Think:
   smokers, hive tools (the actual pry-bar tool, not generic "a tool"), bee suits/veils/gloves, frames
   (removable, holding the comb), supers (the stacked boxes), and the Langstroth box style common locally.
2. **Processing** — what happens after honey leaves the hive: uncapping knives/tools, extractors
   (the spinning centrifuge devices that pull honey out of frames), filtering/straining, bottling.
3. **Labeling** — the conventions real honey producers put on jars: varietal (what the bees foraged —
   clover, wildflower, etc.), harvest date, local-source claims. This is a real, research-grounded
   labeling-convention task, not invented text.

**What exists today (already built, see "Try the planner" above):** a top-down hive LAYOUT planner only —
rows/columns/spacing/entrance-heading for an apiary site plan, exported as JSON or SVG. This is the
*site-planning* piece, not the tools/processing/labeling Lewis actually asked for. **The three items above
are the real remaining scope** — don't treat the layout planner as "done" in a way that closes out the ask;
it's one small piece of a bigger, still-open brief.

**Possible future tie-in, not required now:** bee flight/foraging behavior tied into pollination could
eventually connect to Plants/Trees' bloom timing and Wildlife's pollinator-relevant species — worth knowing
about, not a blocker for the tools/processing/labeling work above.
