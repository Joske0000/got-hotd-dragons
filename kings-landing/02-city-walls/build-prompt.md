# 02 — City walls and seven gates

> **Target:** `kings-landing/02-city-walls/model.js`  
> **Paste with the prompt:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Must have
- [ ] A wall 20 m high and 8 m thick following `layout.walls.segments` and the terrain
- [ ] Crenellations and a walkway on top
- [ ] Round towers (30 m) roughly every 140 m
- [ ] All seven gates by name, with towers, arched passage, portcullis and wooden leaves
- [ ] An open section at the Red Keep (module 04 takes over the wall there)

## Context (paste with every phase)

```text
ROLE: Senior Three.js procedural architecture engineer.
TASK: Build `kings-landing/02-city-walls/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
Weathered warm-grey medieval stone walls, 20 m high, 8 m thick. Path = each polyline in options.layout.walls.segments (NOT closed - the gap belongs to the Red Keep).
Wall base follows options.terrain.getHeight and extends 3 m below ground so no gap shows on slopes.
```

## Phase 1 — wall and towers

```text
IMPLEMENT PHASE 1:
- Subdivide the polyline every <= 20 m, extrude a wall section with walkway, parapet and merlons following the ground.
- InstancedMesh for merlons and towers (towers at vertices with a sharp turn and every ~140 m between).
- Skip wall sections that fall inside a gatehouse footprint.
- Procedural stone block CanvasTexture with correct world-space tiling (one block about 1.2 x 0.6 m).
```

## Phase 2 — seven gates

```text
PHASE 2 (keep Phase 1):
- A gatehouse at every layout.walls.gates position, rotated to the local wall direction: two flanking towers, arched passage 10 x 12 m, portcullis, wooden doors, Targaryen banners (black with red three-headed dragon drawn on a canvas).
- options.gatesOpen (default true) and a method setGatesOpen(bool).
- Name each gatehouse group with the gate id.
```

## Checklist
- [ ] Nothing floats and there are no holes on slopes
- [ ] The gate passage is 10 m wide and lines up with the street in `layout.streets`
- [ ] Up to 150,000 triangles
