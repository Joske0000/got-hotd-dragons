# 01 — Teren: tri brda, rijeka Blackwater i zaljev

> **Cilj:** `kings-landing/01-terrain/model.js`  
> **Uz prompt zalijepi:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `../shared/terrain-math.js`, `./data.json`

## Što mora imati
- [ ] Tlo čija se visina točno poklapa s `terrain.getHeight(x, z)`
- [ ] Aegonovo (80 m), Rhaenysino (70 m) i Visenyino brdo (60 m), sa zaravnjenim vrhovima
- [ ] Rijeku Blackwater na jugu i zaljev na istoku, s pomičnom vodom
- [ ] Stjenovitu liticu ispod Crvene utvrde
- [ ] Boje po nagibu i položaju: ulična zemlja unutar zidina, suha trava izvan, stijena na strminama
- [ ] Okolicu: polja, raštrkano drveće i planine na horizontu

## Kontekst (zalijepi uz svaku fazu)

```text
ROLE: Senior Three.js procedural environment engineer.
TASK: Build `kings-landing/01-terrain/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
World is 7000 x 6000 m, 1 unit = 1 m. Ground height MUST come from options.terrain.getHeight(x, z).
Mood: House of the Dragon King's Landing - dry, dusty, warm, Mediterranean coast.
```

## Faza 1 — reljef

```text
IMPLEMENT PHASE 1:
- Indexed grid BufferGeometry split into 500 m tiles, cell size 40/20/12 m by options.quality, vertex y = terrain.getHeight(x, z), computed normals.
- Vertex colors from layout.palette by height, slope, distance to shore and whether the point is inside layout.walls.
- Tiles share edge vertices positions so there are no cracks.
- getStats(), dispose(), debugBounds.
```

## Faza 2 — voda i litice

```text
PHASE 2 (keep Phase 1):
- Water surface at y = 0 covering the river and bay (MeshStandardMaterial, roughness ~0.25, animated procedural normal map from CanvasTexture, scrolled in update()).
- Darker shallow band and light foam along both shores.
- Rock outcrops (InstancedMesh, seeded) on the Aegon hill slope facing the water and along the bay.
```

## Faza 3 — okolica

```text
PHASE 3 (keep Phase 1-2):
- Farm field patches and instanced low-poly trees outside the walls only; none on layout.landmarks, squares or streets.
- Low-poly mountain ring about 8000 m from the centre, 250-600 m high, hazy tint.
```

## Kontrola
- [ ] Vrh svakog brda ima visinu iz `layout.json`
- [ ] Nema pukotina među pločicama ni vode na kopnu
- [ ] Do 150.000 trokuta na `medium`
