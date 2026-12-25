# 06 — Ulice i kuće

> **Cilj:** `kings-landing/06-streets-and-houses/model.js`  
> **Uz prompt zalijepi:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Što mora imati
- [ ] 25.000–35.000 kuća od 2–3 kata s crvenim crijepom, zbijenih, s uskim uličicama
- [ ] 12 tipova kuća s varijacijama boje i veličine
- [ ] Glavne ulice točno po `layout.streets`
- [ ] Flea Bottom: niže, gušće i tamnije
- [ ] Sirotinjske kolibe ispred nekih vrata
- [ ] Bez kuća na znamenitostima, trgovima, ulicama, zidinama i vodi

## Kontekst (zalijepi uz svaku fazu)

```text
ROLE: Senior Three.js procedural city generation engineer.
TASK: Build `kings-landing/06-streets-and-houses/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
Dense medieval Mediterranean city inside layout.walls: low houses (7-11 m), terracotta roofs, pale plaster and warm stone, dusty dirt streets. Everything sits on terrain.getHeight and is deterministic from options.seed.
```

## Faza 1 — ulična mreža i parcele

```text
IMPLEMENT PHASE 1:
- Main streets as ribbons following the terrain (layout.streets, given widths).
- Secondary alleys 2-5 m, organic, aligned to the nearest main street and to hill contours.
- isReserved(x, z): water, outside walls, within 12 m of the wall polyline, street width, squares, landmarks (footprint + 15 m margin, dragonpit forecourt, sept plaza).
- Lot placement with no overlaps. Return lot count and draw a debug view of lots as flat quads.
```

## Faza 2 — kuće

```text
PHASE 2 (keep Phase 1):
- 12 procedural house types (gable, hip, L-shape, tower house, shop with awning, inn...), with windows and doors via CanvasTexture atlas.
- Chunk by 500 m tiles: one BatchedMesh (or InstancedMesh per type) per tile, per-instance color variation.
- Sink foundations so no house floats on slopes.
```

## Faza 3 — LOD i detalji

```text
PHASE 3 (keep Phase 1-2):
- Per tile three levels by camera distance: full < 400 m, simple box + roof < 1500 m, merged very low poly beyond.
- Flea Bottom style, shanties outside gates, chimneys, a few trees and courtyards.
```

## Kontrola
- [ ] Nema kuća kroz zid, ulicu, znamenitost ili u vodi
- [ ] Iz zraka izgleda kao `01_grad_i_dragonpit.jpg`
- [ ] Do 800.000 vidljivih trokuta, do 150 poziva crtanja
