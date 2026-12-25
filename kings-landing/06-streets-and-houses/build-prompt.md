# 06 — Streets and houses

> **Target:** `kings-landing/06-streets-and-houses/model.js`  
> **Paste with the prompt:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Must have
- [ ] About 16,500 well-made houses with space between them: yards, orchards, trees, hedges, lanes and parks
- [ ] 14 kinds of house, from huts to courtyard houses and family towers, in many sizes, shapes and heights
- [ ] Districts with a character of their own: old core, burghers, lords, farms by the walls, craftsmen, Flea Bottom
- [ ] Chapels, squares with wells, and windmills with turning sails
- [ ] Main streets exactly as in `layout.streets`
- [ ] Flea Bottom: lower, denser and darker
- [ ] Shanties outside some gates
- [ ] No houses on landmarks, squares, streets, walls or water

## Context (paste with every phase)

```text
ROLE: Senior Three.js procedural city generation engineer.
TASK: Build `kings-landing/06-streets-and-houses/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
Medieval city inside layout.walls: town houses along the main streets, cottages and manors with green yards along lanes, crowded huts only in Flea Bottom; terracotta and thatch roofs, half-timber, pale plaster and warm stone, dirt lanes. Everything sits on terrain.getHeight and is deterministic from options.seed.
```

## Phase 1 — street network and lots

```text
IMPLEMENT PHASE 1:
- Main streets as ribbons following the terrain (layout.streets, given widths).
- Secondary alleys 2-5 m, organic, aligned to the nearest main street and to hill contours.
- isReserved(x, z): water, outside walls, within 12 m of the wall polyline, street width, squares, landmarks (footprint + 15 m margin, dragonpit forecourt, sept plaza).
- Lot placement with no overlaps. Return lot count and draw a debug view of lots as flat quads.
```

## Phase 2 — houses

```text
PHASE 2 (keep Phase 1):
- 14 procedural house kinds (hut, cottage, longhouse, smithy, round house, narrow house, row, town house, T- and L-shape, tower, inn, manor, courtyard house), with windows and doors via CanvasTexture atlas.
- Chunk by 500 m tiles: one BatchedMesh (or InstancedMesh per type) per tile, per-instance color variation.
- Sink foundations so no house floats on slopes.
```

## Phase 3 — LOD and details

```text
PHASE 3 (keep Phase 1-2):
- Per tile three levels by camera distance: full < 400 m, simple box + roof < 1500 m, merged very low poly beyond.
- Flea Bottom style, shanties outside gates, chimneys, a few trees and courtyards.
```

## Checklist
- [ ] No houses through the wall, a street, a landmark or in water
- [ ] From the air it looks like `01_grad_i_dragonpit.jpg`
- [ ] A frame stays under 16 ms at 2048 x 1536 (small parts are hidden far from the camera)
