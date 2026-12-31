# AvioWeave Apiaries

<img src="icon.svg" width="72" height="72" alt="icon" align="right">

Beekeeping for browser flight sims: hives, apiary layouts, and the tools and labeling used to harvest and sell honey. Part of the [AvioWeave](https://github.com/avioweave) family.

## Try the 3D demo

[Open the interactive Three.js apiary](https://avioweave.github.io/apiaries/). Drag to orbit, scroll to zoom; switch between an arranged apiary and a single hive with quarter, side, top and close camera presets. Change the paint and roof, or adjust rows, spacing and orientation. JSON and SVG footprint exports remain available.

For local development, use Node.js 18+:

```sh
npm ci
npm run check
python3 -m http.server 8000 --directory docs
# Open http://localhost:8000/
```

`npm run build` mirrors the source modules, demo, favicon and a pinned Three.js 0.170.0 runtime plus OrbitControls into `docs/`. Three.js is MIT licensed; the exact license is mirrored in `docs/vendor/three-LICENSE`. No external artwork or network dependencies at runtime. `npm test` checks layout, SVG, model geometry/materials, orientation and Pages mirror parity. Commit `docs/` after building: Pages serves `main:/docs`.

## Three.js asset API

```js
import * as THREE from 'three';
import { createHive, createApiary, createSmoker, createSiteOverlay, HIVE_COLORS, HIVE_ROOFS } from '@avioweave/apiaries';
import { generateApiary, planApiaryInPolygon, renderApiarySvg } from '@avioweave/apiaries/planner';
import { seasonForMonth, createSeasonDetails } from '@avioweave/apiaries/season';

const hive = createHive({ color: 'sage', roof: 'pitched' }); // THREE.Group
const openHive = createHive({ color: 'sage', roof: 'pitched', inspection: true }); // alternative static inspection pose
scene.add(hive); // local +Z is the entrance/front; base at y=0, metres
const plan = generateApiary({ rows: 2, columns: 3, columnSpacing: 1.2, rowSpacing: 2, facing: 'south' });
const apiary = createApiary(plan, { color: 'ochre', roof: 'flat' });
scene.add(apiary); // plan +x east → world +x, plan +y south → world +z
const smoker = createSmoker(); // standalone THREE.Group, roughly 28 cm tall, base at y=0
smoker.position.set(plan.hives[0].x + 0.47, 0, plan.hives[0].y + 0.36);
scene.add(smoker);
const svg = renderApiarySvg(plan); // retained planner/export

const shaped = planApiaryInPolygon({
  polygon: [[0, 0], [5, 0], [5, 2], [3, 2], [3, 5], [0, 5]],
  columnSpacing: 1.2, rowSpacing: 2, setback: 0.2, facing: 'south',
  footprint: 'equipment', frontAccess: 0.3,
});
scene.add(createApiary(shaped, { month: 1 })); // January: snow and entrance reducer
scene.add(createSiteOverlay(shaped)); // ground XZ site boundary
const summerDetail = createSeasonDetails({ month: 7 }); // attach to another hive to show flowers
console.log(seasonForMonth(1), summerDetail.name);
```

Use Three.js `>=0.160.0` as a peer dependency in the sim. Returned hive groups contain named meshes for stand, bottom board, brood and super boxes, painted trim, side handles, an open lower-front entrance passage with recessed dark backing, landing board and metal lid; all meshes cast and receive shadows with `MeshStandardMaterial` finishes. The wood and paint sample a deterministic procedural grain map; roof panels sample a galvanized pattern and have raised seams. `createSmoker()` provides a vented metal can, conical lid/spout, handle and wooden/leather bellows. Colors: `ochre`, `sage`, `ivory`, `blue`; roof shapes: `pitched`, `flat`. Each call creates independently owned geometry/materials; procedural texture maps are shared and should be disposed only after all assets are finished. The scene demo adds its own lights and ground; factories do not.

`inspection: true` on `createHive` (also forwarded by `createApiary`) replaces the solid super with four walls and an open rim containing seven wooden frames. One frame is raised in a **static illustrative pose** with two-sided hexagonal wax relief; the roof rests beside the hive on the ground, and winter roof snow follows it. The ordinary closed hive remains lightweight and unchanged. Use the demo's `?mode=inspection&camera=close&month=7` or `month=1` for this standalone view. This is not an animated lift, removable frame interface, fully detailed brood chamber, colony state, or a colony-handling simulation. The detached lid extends beyond the closed hive's polygon equipment envelope, so the demo does not show inspection within a polygon site.

`planApiaryInPolygon` accepts a simple (non-self-intersecting), nonzero-area polygon of finite `[east,south]` metre pairs, including concave shapes and translated/negative coordinates. It scans a deterministic grid anchored at the polygon's minimum x/y. By default, the legacy API tests each entire rotated **box footprint** (0.51 × 0.42 m) against the polygon and setback. For site-aware use, pass `footprint: 'equipment', frontAccess: 0.3`: a conservative rotated 0.60 m roof-width envelope extends 0.245 m behind the hive center and 0.335 m to the landing edge, then the requested 0.3 m further in front. The whole envelope plus `setback` must fit; clearance rectangles are included in JSON (`hive.clearance`), outlined cyan in SVG/3D, and determine spacing validation. `frontAccess` is an illustrative requested buffer, not a mandated working aisle. The rectangular `generateApiary` API and its output remain unchanged and do **not** claim whole-equipment containment. Grid candidates are capped at 100,000, accepted hives at 1,000. The 3D overlay and SVG export show the site boundary. The demo defaults to equipment fit for polygon sites and omits its loose smoker prop in that mode.

`month` is an optional integer 1–12 on `createHive` and `createApiary`. January/February/December add a light snow cap and entrance reducer; spring and summer add small decorative planting; autumn adds ground leaves. The month picker changes visible geometry in the demo, not bee population, foraging, actual weather, phenology or honey yield. Omitting `month` preserves the existing unseasoned model. Reproducible local views: `?shape=polygon&month=1&camera=quarter` and `?mode=single&month=7&camera=close`.

Coordinates and dimensions are metres, with planner origin at the **north-west** corner, +x east and +y south. Hive centers use a 0.51 × 0.42 m **box** footprint; roof and landing board project beyond that. Rows/columns range from 1 to 100 with at most 1000 hives, and pitches cannot be smaller than the box footprint. For tight placement, allow extra space for roof overhangs, landings, aisles and access. This is stylized simulation equipment, not engineering or beekeeping advice.

## Equipment coverage

| Item | State |
|---|---|
| Layered hive with stand, brood/super, entrance, wood grain and ridged lid | Scene-verified |
| Handheld bee smoker with bellows | Scene-verified |
| Flat/ pitched roof and four paint colors | Scene-verified |
| Deterministic planned apiary | Scene-verified |
| Open-super inspection pose with seven framed comb panels | Scene-verified at 1440px summer/winter and 390px narrow width |
| Interactive frame removal, hive tool, bee suit, extractor, bottles | Not modeled |
| Bee flight/foraging, honey processing, physics | Not simulated |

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

**What exists now:** the 3D hive and apiary composition above, alongside the retained JSON/SVG footprint planner. This first asset slice is not the tools, processing and labeling Lewis also asked for. **The three items above remain open scope**; do not treat the hive scene as closing out the broader brief.

**Possible future tie-in, not required now:** bee flight/foraging behavior tied into pollination could
eventually connect to Plants/Trees' bloom timing and Wildlife's pollinator-relevant species — worth knowing
about, not a blocker for the tools/processing/labeling work above.
