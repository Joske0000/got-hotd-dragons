# 04 — Crvena utvrda (Red Keep)

> **Cilj:** `kings-landing/04-red-keep/model.js`  
> **Uz prompt zalijepi:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Što mora imati
- [ ] Blijedocrveni kamen, tlocrt 400 × 300 m na Aegonovom brdu
- [ ] Vanjske zidine sa sedam okruglih kula sa željeznim krunama
- [ ] Zbijenu središnju skupinu visokih tornjeva (kao u seriji), najviši 90 m iznad platoa
- [ ] Tower of the Hand, White Sword Tower, Maegor's Holdfast sa suhim jarkom i šiljcima, veliku dvoranu
- [ ] Barbakan s brončanim vratima na `layout.landmarks.red_keep.main_gate`
- [ ] Dvorišta, mostove među tornjevima i vrt prema zaljevu
- [ ] Točku `red_keep_top` za sjedenje manjeg zmaja (raspon do 70 m)

## Kontekst (zalijepi uz svaku fazu)

```text
ROLE: Senior Three.js procedural castle engineer.
TASK: Build `kings-landing/04-red-keep/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
The Red Keep: pale red stone royal castle on Aegon's High Hill above the bay. Centre and footprint from layout.landmarks.red_keep, ground = terrain.getHeight (flat 80 m plateau).
Silhouette: tall, dense, vertical core towers (HBO House of the Dragon) inside a wide ring of red curtain walls (the books).
```

## Faza 1 — zidine i kule

```text
IMPLEMENT PHASE 1:
- Curtain wall 24 m around the footprint with merlons, 7 drum towers with iron crowns, barbican and main gate on the west side.
- The city wall ends at (1550, 650) and (1150, 950): join both points to the curtain wall with no gap.
```

## Faza 2 — jezgra

```text
PHASE 2 (keep Phase 1):
- Central keep with a cluster of square and octagonal towers up to 90 m, Tower of the Hand, White Sword Tower, Maegor's Holdfast with dry moat and spikes, Great Hall with a steep roof and tall windows.
- Reusable helpers for tower, turret, window row (InstancedMesh) and buttress.
```

## Faza 3 — detalji i točke

```text
PHASE 3 (keep Phase 1-2):
- Covered bridges, stairs, courtyards, garden with trees facing the bay, Targaryen banners, emissive windows (options.night).
- Anchor red_keep_top on a flat tower roof built to carry a dragon; keep that roof free of spikes.
```

## Kontrola
- [ ] Siluetom odgovara slici `02_crvena_utvrda.jpg`
- [ ] Nema otvora između gradskog zida i utvrde
- [ ] Do 250.000 trokuta
