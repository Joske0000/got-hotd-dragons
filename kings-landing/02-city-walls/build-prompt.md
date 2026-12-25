# 02 — Gradske zidine i sedam vrata

> **Cilj:** `kings-landing/02-city-walls/model.js`  
> **Uz prompt zalijepi:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Što mora imati
- [ ] Zid 20 m visok i 8 m debeo koji prati `layout.walls.segments` i teren
- [ ] Kruništa i hodnu stazu na vrhu
- [ ] Okrugle kule (30 m) otprilike svakih 140 m
- [ ] Svih sedam vrata po imenu, s kulama, lučnim prolazom, rešetkom i drvenim krilima
- [ ] Otvoren dio kod Crvene utvrde (tamo zid preuzima modul 04)

## Kontekst (zalijepi uz svaku fazu)

```text
ROLE: Senior Three.js procedural architecture engineer.
TASK: Build `kings-landing/02-city-walls/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
Weathered warm-grey medieval stone walls, 20 m high, 8 m thick. Path = each polyline in options.layout.walls.segments (NOT closed - the gap belongs to the Red Keep).
Wall base follows options.terrain.getHeight and extends 3 m below ground so no gap shows on slopes.
```

## Faza 1 — zid i kule

```text
IMPLEMENT PHASE 1:
- Subdivide the polyline every <= 20 m, extrude a wall section with walkway, parapet and merlons following the ground.
- InstancedMesh for merlons and towers (towers at vertices with a sharp turn and every ~140 m between).
- Skip wall sections that fall inside a gatehouse footprint.
- Procedural stone block CanvasTexture with correct world-space tiling (one block about 1.2 x 0.6 m).
```

## Faza 2 — sedam vrata

```text
PHASE 2 (keep Phase 1):
- A gatehouse at every layout.walls.gates position, rotated to the local wall direction: two flanking towers, arched passage 10 x 12 m, portcullis, wooden doors, Targaryen banners (black with red three-headed dragon drawn on a canvas).
- options.gatesOpen (default true) and a method setGatesOpen(bool).
- Name each gatehouse group with the gate id.
```

## Kontrola
- [ ] Nigdje ne lebdi i nema rupa na padinama
- [ ] Prolaz vrata širok je 10 m i poklapa se s ulicom iz `layout.streets`
- [ ] Do 150.000 trokuta
