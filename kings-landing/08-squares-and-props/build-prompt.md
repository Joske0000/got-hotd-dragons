# 08 — Squares, markets, people and tourney grounds

> **Target:** `kings-landing/08-squares-and-props/model.js`  
> **Paste with the prompt:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Must have
- [ ] The three squares from `layout.squares`, paved
- [ ] A dragon statue on a pedestal at `statue_square`
- [ ] Stalls, awnings, carts, barrels, laundry on lines
- [ ] Correctly scaled people (1.6–1.85 m) who walk near the camera
- [ ] Tourney grounds outside the King's Gate with stands and tents

## Context (paste with every phase)

```text
ROLE: Senior Three.js procedural props and crowd engineer.
TASK: Build `kings-landing/08-squares-and-props/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
Street life of House of the Dragon King's Landing: dusty, busy, warm. Exact metric scale - people give the viewer the sense of how huge the dragons are.
```

## Phase 1 — squares and statue

```text
IMPLEMENT PHASE 1:
- Paving for layout.squares, dragon statue (6 m pedestal, 8 m bronze-black dragon) on statue_square.
- Instanced stalls, canopies, carts, barrels on squares and along main streets without blocking the middle of the street.
```

## Phase 2 — people

```text
PHASE 2 (keep Phase 1):
- InstancedMesh crowd (simple low-poly figures, varied clothing colors, gold cloaks at gates). Walk along streets only within 150 m of the camera; static or hidden beyond.
```

## Phase 3 — tourney grounds

```text
PHASE 3 (keep Phase 1-2):
- Lists with barrier, wooden stands, tents and banners at layout.landmarks.tourney_grounds.
```

## Checklist
- [ ] People stand on the ground and are no taller than house doors
- [ ] Up to 200,000 triangles
