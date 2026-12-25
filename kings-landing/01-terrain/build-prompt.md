# 01 — Terrain: three hills, the Blackwater river and the bay

> **Target:** `kings-landing/01-terrain/model.js`  
> **Paste with the prompt:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `../shared/terrain-math.js`, `./data.json`

## Must have
- [ ] Ground whose height matches `terrain.getHeight(x, z)` exactly
- [ ] Aegon's (80 m), Rhaenys's (70 m) and Visenya's Hill (60 m), with flat tops
- [ ] The Blackwater river in the south and the bay in the east: waves that really rise at sea and break on the coast, calm water in the river
- [ ] A rocky cliff below the Red Keep
- [ ] Colours by slope and position: street dirt inside the walls, dry grass outside, rock on steep parts
- [ ] Surroundings: fields, scattered trees and mountains on the horizon

## Context (paste with every phase)

```text
ROLE: Senior Three.js procedural environment engineer.
TASK: Build `kings-landing/01-terrain/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
World is 7000 x 6000 m, 1 unit = 1 m. Ground height MUST come from options.terrain.getHeight(x, z).
Mood: House of the Dragon King's Landing - dry, dusty, warm, Mediterranean coast.
```

## Phase 1 — relief

```text
IMPLEMENT PHASE 1:
- Indexed grid BufferGeometry split into 500 m tiles, cell size 40/20/12 m by options.quality, vertex y = terrain.getHeight(x, z), computed normals.
- Vertex colors from layout.palette by height, slope, distance to shore and whether the point is inside layout.walls.
- Tiles share edge vertices positions so there are no cracks.
- getStats(), dispose(), debugBounds.
```

## Phase 2 — water and cliffs

```text
PHASE 2 (keep Phase 1):
- Water surface at y = 0 covering the river and bay, plus a fine mesh round the camera whose vertices rise and fall with the swell (sea.js; up to about 5 m in gusts).
- Colour by distance to land, breakers that run towards the open coast, foam on crests and along both shores.
- Rock outcrops (InstancedMesh, seeded) on the Aegon hill slope facing the water and along the bay.
```

## Phase 3 — surroundings

```text
PHASE 3 (keep Phase 1-2):
- Farm field patches and instanced low-poly trees outside the walls only; none on layout.landmarks, squares or streets.
- Low-poly mountain ring about 8000 m from the centre, 250-600 m high, hazy tint.
```

## Checklist
- [ ] Each hilltop has the height from `layout.json`
- [ ] No cracks between tiles and no water on land
- [ ] Up to 150,000 triangles on `medium`
