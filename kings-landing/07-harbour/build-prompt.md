# 07 — Harbour on the Blackwater

> **Target:** `kings-landing/07-harbour/model.js`  
> **Paste with the prompt:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Must have
- [ ] A stone quay between the walls and the river, outside the Mud Gate
- [ ] 14 wooden piers
- [ ] Galleys, cargo ships and fishing boats that rock gently
- [ ] Warehouses, cranes, barrels, nets and fish stalls

## Context (paste with every phase)

```text
ROLE: Senior Three.js procedural environment engineer.
TASK: Build `kings-landing/07-harbour/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
Busy medieval river harbour along the north bank of the Blackwater between layout.landmarks.harbour.quay_x, outside the city wall. Water level is y = 0; use terrain.isWater to find the shoreline.
```

## Phase 1 — quay and piers

```text
IMPLEMENT PHASE 1:
- Quay following the shoreline, deck at y = 2.5, piers reaching into the water on wooden piles (InstancedMesh).
- Keep the River Gate approach clear.
```

## Phase 2 — ships and cargo

```text
PHASE 2 (keep Phase 1):
- Procedural galley (hull, mast, furled sail, oars), cog and small boat; moored along piers and a few on the river.
- Gentle bobbing and roll in update().
- Warehouses, cranes, barrels, crates, nets, fish stalls (instanced).
```

## Checklist
- [ ] Ships sit on the water, not in the ground
- [ ] Nothing passes through the wall
- [ ] Up to 150,000 triangles
