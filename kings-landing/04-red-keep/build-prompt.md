# 04 — Red Keep

> **Target:** `kings-landing/04-red-keep/model.js`  
> **Paste with the prompt:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Must have
- [ ] Pale red stone, 400 × 300 m footprint on Aegon's Hill
- [ ] Curtain walls with seven drum towers with iron crowns
- [ ] A dense central cluster of tall towers (as in the series), the tallest 90 m above the plateau
- [ ] Tower of the Hand, White Sword Tower, Maegor's Holdfast with dry moat and spikes, the great hall
- [ ] A barbican with bronze doors at `layout.landmarks.red_keep.main_gate`
- [ ] Courtyards, bridges between towers and a garden facing the bay
- [ ] A `red_keep_top` anchor for a smaller dragon to perch (wingspan up to 70 m)

## Context (paste with every phase)

```text
ROLE: Senior Three.js procedural castle engineer.
TASK: Build `kings-landing/04-red-keep/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
The Red Keep: pale red stone royal castle on Aegon's High Hill above the bay. Centre and footprint from layout.landmarks.red_keep, ground = terrain.getHeight (flat 80 m plateau).
Silhouette: tall, dense, vertical core towers (HBO House of the Dragon) inside a wide ring of red curtain walls (the books).
```

## Phase 1 — walls and towers

```text
IMPLEMENT PHASE 1:
- Curtain wall 24 m around the footprint with merlons, 7 drum towers with iron crowns, barbican and main gate on the west side.
- The city wall ends at (1550, 650) and (1150, 950): join both points to the curtain wall with no gap.
```

## Phase 2 — core

```text
PHASE 2 (keep Phase 1):
- Central keep with a cluster of square and octagonal towers up to 90 m, Tower of the Hand, White Sword Tower, Maegor's Holdfast with dry moat and spikes, Great Hall with a steep roof and tall windows.
- Reusable helpers for tower, turret, window row (InstancedMesh) and buttress.
```

## Phase 3 — details and anchors

```text
PHASE 3 (keep Phase 1-2):
- Covered bridges, stairs, courtyards, garden with trees facing the bay, Targaryen banners, emissive windows (options.night).
- Anchor red_keep_top on a flat tower roof built to carry a dragon; keep that roof free of spikes.
```

## Checklist
- [ ] The silhouette matches `02_crvena_utvrda.jpg`
- [ ] No gap between the city wall and the keep
- [ ] Up to 250,000 triangles
