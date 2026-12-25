# 03 — Dragonpit

> **Target:** `kings-landing/03-dragonpit/model.js`  
> **Paste with the prompt:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Must have
- [ ] A square 280 × 280 m base with colonnades (as in the series, **not** a round colosseum)
- [ ] A stepped dome up to 110 m with small towers and spikes on the corners
- [ ] Main bronze doors 36 × 28 m facing west, which open
- [ ] Interior: sand arena (radius 80 m), stands and 40 undervaults
- [ ] A 120 × 200 m forecourt for landing
- [ ] Dragon anchors: `dragonpit_forecourt`, `dragonpit_dome`, `dragonpit_floor`

## Context (paste with every phase)

```text
ROLE: Senior Three.js procedural architecture engineer.
TASK: Build `kings-landing/03-dragonpit/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
The Dragonpit of House of the Dragon: a colossal square stone base with colonnaded facades and a huge stepped dome on Rhaenys's Hill. Centre = layout.landmarks.dragonpit.center, ground = terrain.getHeight (flat 70 m plateau). Main door faces -X (west).
Real dragons up to 25 m tall and 150 m wingspan must fit inside, so the interior is genuinely hollow.
```

## Phase 1 — exterior shape

```text
IMPLEMENT PHASE 1:
- Four facades 280 m wide, 55 m high: two storeys of columns and arches (InstancedMesh), cornices, slightly projecting corner pavilions with spikes.
- Stepped dome in 3 tiers up to 110 m with ribs, a crowning smaller dome and small turrets (LatheGeometry).
- Walls and dome must be shells with inner faces, not solid blocks.
- Forecourt paving and wide steps on the west side.
```

## Phase 2 — doors

```text
PHASE 2 (keep Phase 1):
- 36 x 28 m arched portal with two bronze-and-iron leaves on hinge pivots; setDoorsOpen(bool) animates them in update().
- A score of smaller side doors.
```

## Phase 3 — interior

```text
PHASE 3 (keep Phase 1-2):
- Sand floor radius 80 m, tiered seating rings out to radius 135 m, a royal balcony facing the door.
- 40 undervault openings (10 x 9 m, 40 m deep) evenly around the floor with iron doors (InstancedMesh).
- Torches as emissive meshes, at most 6 PointLights. Openings high in the dome that let light in.
- Add anchors dragonpit_forecourt, dragonpit_dome (from layout.dragon_anchors) and dragonpit_floor (centre of the sand).
- options.cutaway = true hides the south half so the interior can be inspected.
```

## Checklist
- [ ] Syrax (11 m tall) fits through the doors, Vhagar (25 m) barely, Balerion (34 m) does not
- [ ] Vhagar fits on the arena sand without clipping the stands
- [ ] The silhouette matches `01_grad_i_dragonpit.jpg`
- [ ] Up to 200,000 triangles
