# Audit — 2027-01-01

## State found
`apiaries` is **not** scope-doc-only — it already had a real, tested Three.js build (36 passing
tests, live Pages demo) covering hive geometry, a top-bar hive, an inspection pose, seasonal
detail, polygon siting, and a bee smoker, before this audit. The repo's own README already had an
accurate "Scope & what to build next" section quoting Lewis's 3-part ask (tools/equipment,
processing, labeling) and an honest equipment-coverage table.

## What this pass did
Per the task's instruction to fix genuine gaps rather than rebuild, added the two items the
README's own coverage table listed as "Not modeled" that fall under part 1 (tools/equipment):

- `createHiveTool()` — a flat steel hive tool with a scraper paddle and a curled pry hook.
- `createBeeVeil()` — a wide-brimmed helmet with netted veil and drawstring band on a peg stand,
  with a laid pair of gauntlet gloves at its base.

Both are reusable `THREE.Group` factories with full test coverage (2 new tests, 38 total passing),
wired into the interactive demo next to the existing smoker, and documented in the README
(equipment table, API section, and the scope-and-what's-next section). Verified live via a local
headless browser render before pushing; GitHub Pages build succeeded and the live URL returns 200.

## Still open (needs Lewis's call, not invented here)
1. **Full bee suit body/jacket** — `createBeeVeil()` covers head protection only (helmet + veil +
   gloves); a full suit/jacket was explicitly named in the original ask and is still unbuilt. It's
   a materially bigger asset (clothed-figure geometry or a wearer rig) than the helmet-on-a-stand
   approach used here, and needs a decision on whether it should be a standalone ground prop (like
   the veil) or attached to a simple human figure — the repo has no human character asset today.
2. **Standalone removable frame prop** — frames currently only exist inside the `inspection: true`
   hive pose. A frame as its own independent `create*()` factory (for a processing/extraction scene
   later) is not yet built.
3. **Processing equipment** (part 2 of the 3-part ask: uncapping knife, extractor, filtering,
   bottling) and **labeling conventions** (part 3: varietal, harvest date, local-source claims) are
   both still fully unbuilt — this pass deliberately scoped to part 1 only, per the task brief.
   Labeling in particular needs real research into honey-labeling conventions before building
   anything, not invented text.
