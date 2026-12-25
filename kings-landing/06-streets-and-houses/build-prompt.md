# 06 — Streets and houses

> **Target:** `kings-landing/06-streets-and-houses/model.js`  
> **Paste with the prompt:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Must have
- [ ] 25,000–35,000 houses of 2–3 storeys with red tiles, packed, with narrow alleys
- [ ] 12 house types with colour and size variation
- [ ] Main streets exactly as in `layout.streets`
- [ ] Flea Bottom: lower, denser and darker
- [ ] Shanties outside some gates
- [ ] No houses on landmarks, squares, streets, walls or water

## Context (paste with every phase)

```text
ROLE: Senior Three.js procedural city generation engineer.
TASK: Build `kings-landing/06-streets-and-houses/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
Dense medieval Mediterranean city inside layout.walls: low houses (7-11 m), terracotta roofs, pale plaster and warm stone, dusty dirt streets. Everything sits on terrain.getHeight and is deterministic from options.seed.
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
- 12 procedural house types (gable, hip, L-shape, tower house, shop with awning, inn...), with windows and doors via CanvasTexture atlas.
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
- [ ] Up to 800,000 visible triangles, up to 150 draw calls
