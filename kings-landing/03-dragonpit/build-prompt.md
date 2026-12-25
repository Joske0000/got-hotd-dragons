# 03 — Dragonpit (zmajska jama)

> **Cilj:** `kings-landing/03-dragonpit/model.js`  
> **Uz prompt zalijepi:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Što mora imati
- [ ] Četvrtastu osnovu 280 × 280 m s kolonadama (kao u seriji, **ne** okrugli koloseum)
- [ ] Stepenastu kupolu do 110 m s malim kulama i šiljcima na uglovima
- [ ] Glavna brončana vrata 36 × 28 m prema zapadu, koja se otvaraju
- [ ] Unutrašnjost: pješčanu arenu (radijus 80 m), tribine i 40 podzemnih svodova
- [ ] Predvorje 120 × 200 m za slijetanje
- [ ] Točke za zmajeve: `dragonpit_forecourt`, `dragonpit_dome`, `dragonpit_floor`

## Kontekst (zalijepi uz svaku fazu)

```text
ROLE: Senior Three.js procedural architecture engineer.
TASK: Build `kings-landing/03-dragonpit/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
The Dragonpit of House of the Dragon: a colossal square stone base with colonnaded facades and a huge stepped dome on Rhaenys's Hill. Centre = layout.landmarks.dragonpit.center, ground = terrain.getHeight (flat 70 m plateau). Main door faces -X (west).
Real dragons up to 25 m tall and 150 m wingspan must fit inside, so the interior is genuinely hollow.
```

## Faza 1 — vanjski oblik

```text
IMPLEMENT PHASE 1:
- Four facades 280 m wide, 55 m high: two storeys of columns and arches (InstancedMesh), cornices, slightly projecting corner pavilions with spikes.
- Stepped dome in 3 tiers up to 110 m with ribs, a crowning smaller dome and small turrets (LatheGeometry).
- Walls and dome must be shells with inner faces, not solid blocks.
- Forecourt paving and wide steps on the west side.
```

## Faza 2 — vrata

```text
PHASE 2 (keep Phase 1):
- 36 x 28 m arched portal with two bronze-and-iron leaves on hinge pivots; setDoorsOpen(bool) animates them in update().
- A score of smaller side doors.
```

## Faza 3 — unutrašnjost

```text
PHASE 3 (keep Phase 1-2):
- Sand floor radius 80 m, tiered seating rings out to radius 135 m, a royal balcony facing the door.
- 40 undervault openings (10 x 9 m, 40 m deep) evenly around the floor with iron doors (InstancedMesh).
- Torches as emissive meshes, at most 6 PointLights. Openings high in the dome that let light in.
- Add anchors dragonpit_forecourt, dragonpit_dome (from layout.dragon_anchors) and dragonpit_floor (centre of the sand).
- options.cutaway = true hides the south half so the interior can be inspected.
```

## Kontrola
- [ ] Syrax (11 m visine) prolazi kroz vrata, Vhagar (25 m) jedva, Balerion (34 m) ne
- [ ] Vhagar stane na pijesak arene bez probijanja tribina
- [ ] Silueta odgovara slici `01_grad_i_dragonpit.jpg`
- [ ] Do 200.000 trokuta
