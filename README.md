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
import { createHive, createTopBarHive, createApiary, createSmoker, createHiveTool, createBeeVeil, createSiteOverlay, HIVE_COLORS, HIVE_ROOFS } from '@avioweave/apiaries';
import { generateApiary, planApiaryInPolygon, renderApiarySvg } from '@avioweave/apiaries/planner';
import { seasonForMonth, createSeasonDetails } from '@avioweave/apiaries/season';

const hive = createHive({ color: 'sage', roof: 'pitched' }); // THREE.Group
const openHive = createHive({ color: 'sage', roof: 'pitched', inspection: true }); // alternative static inspection pose
const topBar = createTopBarHive({ roofOpen: true, month: 7 }); // open 27-bar trough, roof set behind it
scene.add(topBar); // same +Z entrance; omit roofOpen for the closed roof
scene.add(hive); // local +Z is the entrance/front; base at y=0, metres
const plan = generateApiary({ rows: 2, columns: 3, columnSpacing: 1.2, rowSpacing: 2, facing: 'south' });
const apiary = createApiary(plan, { color: 'ochre', roof: 'flat' });
scene.add(apiary); // plan +x east → world +x, plan +y south → world +z
const smoker = createSmoker(); // standalone THREE.Group, roughly 28 cm tall, base at y=0
smoker.position.set(plan.hives[0].x + 0.47, 0, plan.hives[0].y + 0.36);
scene.add(smoker);
const hiveTool = createHiveTool(); // standalone THREE.Group, ~25 cm flat steel bar, lies on the ground
hiveTool.position.set(plan.hives[0].x + 0.7, 0, plan.hives[0].y + 0.2);
scene.add(hiveTool);
const veil = createBeeVeil(); // standalone THREE.Group: helmet + netted veil on a stand, gloves laid at its base
veil.position.set(plan.hives[0].x - 0.5, 0, plan.hives[0].y + 0.3);
scene.add(veil);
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

Use Three.js `>=0.160.0` as a peer dependency in the sim. Returned hive groups contain named meshes for stand, bottom board, brood and super boxes, painted trim, side handles, an open lower-front entrance passage with recessed dark backing, landing board and metal lid; all meshes cast and receive shadows with `MeshStandardMaterial` finishes. The wood and paint sample a deterministic procedural grain map; roof panels sample a galvanized pattern and have raised seams. `createSmoker()` provides a vented metal can, conical lid/spout, handle and wooden/leather bellows. `createHiveTool()` provides a flat steel bar with a beveled scraper paddle at one end and a curled hook at the other, lying flat on the ground (~25 cm). `createBeeVeil()` provides a wide-brimmed helmet with a netted veil and drawstring band on a peg stand, with a laid pair of gauntlet gloves at its base (~0.5 m tall); it is a stylized helmet-and-veil illustration, not a full protective suit, and has no wearer attachment/rigging. Colors: `ochre`, `sage`, `ivory`, `blue`; roof shapes: `pitched`, `flat`. Each call creates independently owned geometry/materials; procedural texture maps are shared and should be disposed only after all assets are finished. The scene demo adds its own lights and ground; factories do not.

`inspection: true` on `createHive` (also forwarded by `createApiary`) replaces the solid super with four walls and an open rim containing seven wooden frames. One frame is raised in a **static illustrative pose** with two-sided hexagonal wax relief; the roof rests beside the hive on the ground, and winter roof snow follows it. The ordinary closed hive remains lightweight and unchanged. Use the demo's `?mode=inspection&camera=close&month=7` or `month=1` for this standalone view. This is not an animated lift, removable frame interface, fully detailed brood chamber, colony state, or a colony-handling simulation. The detached lid extends beyond the closed hive's polygon equipment envelope, so the demo does not show inspection within a polygon site.

`planApiaryInPolygon` accepts a simple (non-self-intersecting), nonzero-area polygon of finite `[east,south]` metre pairs, including concave shapes and translated/negative coordinates. It scans a deterministic grid anchored at the polygon's minimum x/y. By default, the legacy API tests each entire rotated **box footprint** (0.51 × 0.42 m) against the polygon and setback. For site-aware use, pass `footprint: 'equipment', frontAccess: 0.3`: a conservative rotated 0.60 m roof-width envelope extends 0.245 m behind the hive center and 0.335 m to the landing edge, then the requested 0.3 m further in front. The whole envelope plus `setback` must fit; clearance rectangles are included in JSON (`hive.clearance`), outlined cyan in SVG/3D, and determine spacing validation. `frontAccess` is an illustrative requested buffer, not a mandated working aisle. The rectangular `generateApiary` API and its output remain unchanged and do **not** claim whole-equipment containment. Grid candidates are capped at 100,000, accepted hives at 1,000. The 3D overlay and SVG export show the site boundary. The demo defaults to equipment fit for polygon sites and omits its loose smoker prop in that mode.

`month` is an optional integer 1–12 on `createHive` and `createApiary`. January/February/December add a light snow cap and entrance reducer; spring and summer add small decorative planting; autumn adds ground leaves. The month picker changes visible geometry in the demo, not bee population, foraging, actual weather, phenology or honey yield. Omitting `month` preserves the existing unseasoned model. Reproducible local views: `?shape=polygon&month=1&camera=quarter` and `?mode=single&month=7&camera=close`.

Coordinates and dimensions are metres, with planner origin at the **north-west** corner, +x east and +y south. Legacy stacked-hive centers use a 0.51 × 0.42 m **box** footprint; roof and landing board project beyond that. Top-bar polygons use their own dimensions and envelope below. Rows/columns range from 1 to 100 with at most 1000 hives, and pitches cannot be smaller than the selected polygon footprint. For tight placement, allow extra space for roof overhangs, landings, aisles and access. This is stylized simulation equipment, not engineering or beekeeping advice.

## Top-bar hive and site fit

`createTopBarHive({ roofOpen: false, month })` returns a standalone, metre-scale `THREE.Group` with a tapering open wooden trough, 27 adjacent crosswise bars with starter guides, a front opening and landing, a stand, and a removable flat roof. `roofOpen: true` places the whole roof on the ground behind the trough (a static demonstration, not an articulated hinge). `createApiary(plan, { type: 'topbar', month })` uses this form instead of the existing stacked-frame form. The existing `createHive({ inspection: true })` scene remains independent. Demo presets: `?mode=topbar&camera=close&month=7`, `?mode=topbar&camera=close&month=1`, or `?mode=apiary&hiveType=topbar&shape=polygon&camera=quarter`.

For whole-equipment polygon siting use `planApiaryInPolygon({ polygon, footprint: 'topbar', frontAccess: 0.3, ... })`. The rotated clearance is ±0.54 m along the trough, 1.00 m behind its center (including a removed roof lying behind), and 0.39 m plus user-chosen access ahead. It conservatively contains the closed roof, placed roof and landing; it is **not** a certified working aisle or biological siting guarantee. The demo automatically selects that envelope for top-bar hives on polygon sites. Rectangle-grid output retains its legacy bounds and cannot claim the whole opened equipment fits. The roof and bars are geometric illustrations; no comb colony, ventilation, beekeeper clearance or engineering performance is simulated.

Proportions were informed by the UN Food and Agriculture Organization's *Beekeeping in Africa*, Chapter 4, “The top-bar hive” and its Kenyan top-bar specifications (https://www.fao.org/4/t0104e/t0104e07.htm). FAO describes comb hanging from movable bars and specifies 32 mm bar width for its **tropical honeybee** example; this model's 27 bars are 32 mm wide on 33 mm centers, across a roughly 0.92 m long trough. That regional measurement is **not** a recommendation for every species or location, particularly not an assumption about US bees. The roof, stand, landing and access buffer are illustrative choices, not a reproduction of an approved construction drawing; measure real equipment and consult local beekeeping guidance.

## Equipment coverage

| Item | State |
|---|---|
| Layered hive with stand, brood/super, entrance, wood grain and ridged lid | Scene-verified |
| Handheld bee smoker with bellows | Scene-verified |
| Hive tool (scraper paddle + curled pry hook) | Scene-verified |
| Bee veil helmet, netting and gauntlet gloves (illustrative, no wearer rig) | Scene-verified |
| Flat/ pitched roof and four paint colors | Scene-verified |
| Deterministic planned apiary | Scene-verified |
| Open-super inspection pose with seven framed comb panels | Scene-verified at 1440px summer/winter and 390px narrow width |
| Full bee suit body/jacket, interactive frame removal, extractor, bottles | Not modeled |
| Bee flight/foraging, honey processing, physics | Not simulated |

## Scope & what to build next (read this first)

**Lewis's own words** (Dec 2026, describing what he wanted alongside wineries): *"if you could work in
apiaries and all the stuff people use for the tools, processing, and labeling of different honey products,
that would be a nice add-on."* The repo name itself is his — this is not a tentative placeholder waiting
on confirmation, it's a real, named ask with three distinct parts, **in priority order as he described them**:

1. **The tools and equipment people actually use to run hives and harvest honey** — this is the explicit
   emphasis in his own phrasing ("the stuff people use for the tools"), not just pretty hive boxes. Smoker,
   hive tool (the real pry-bar/scraper, `createHiveTool()`) and a bee veil/helmet with netting and gauntlet
   gloves (`createBeeVeil()`, a helmet-and-veil illustration on a stand, not a full wearable suit) are now
   scene-verified. Still open: a full bee suit body/jacket, frames removable as their own standalone prop
   (today frames only exist inside the inspection pose), and the Langstroth box style's remaining detail.
2. **Processing** — what happens after honey leaves the hive: uncapping knives/tools, extractors
   (the spinning centrifuge devices that pull honey out of frames), filtering/straining, bottling.
3. **Labeling** — the conventions real honey producers put on jars: varietal (what the bees foraged —
   clover, wildflower, etc.), harvest date, local-source claims. This is a real, research-grounded
   labeling-convention task, not invented text.

**What exists now:** the 3D hive and apiary composition above, alongside the retained JSON/SVG footprint planner. This first asset slice is not the tools, processing and labeling Lewis also asked for. **The three items above remain open scope**; do not treat the hive scene as closing out the broader brief.

**Possible future tie-in, not required now:** bee flight/foraging behavior tied into pollination could
eventually connect to Plants/Trees' bloom timing and Wildlife's pollinator-relevant species — worth knowing
about, not a blocker for the tools/processing/labeling work above.
