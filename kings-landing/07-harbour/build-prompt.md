# 07 — Luka na Blackwateru

> **Cilj:** `kings-landing/07-harbour/model.js`  
> **Uz prompt zalijepi:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Što mora imati
- [ ] Kameni pristan između zidina i rijeke, ispred Mud Gatea
- [ ] 14 drvenih molova
- [ ] Galije, teretne brodove i ribarske čamce koji se lagano ljuljaju
- [ ] Skladišta, dizalice, bačve, mreže i štandove s ribom

## Kontekst (zalijepi uz svaku fazu)

```text
ROLE: Senior Three.js procedural environment engineer.
TASK: Build `kings-landing/07-harbour/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
Busy medieval river harbour along the north bank of the Blackwater between layout.landmarks.harbour.quay_x, outside the city wall. Water level is y = 0; use terrain.isWater to find the shoreline.
```

## Faza 1 — pristan i molovi

```text
IMPLEMENT PHASE 1:
- Quay following the shoreline, deck at y = 2.5, piers reaching into the water on wooden piles (InstancedMesh).
- Keep the River Gate approach clear.
```

## Faza 2 — brodovi i teret

```text
PHASE 2 (keep Phase 1):
- Procedural galley (hull, mast, furled sail, oars), cog and small boat; moored along piers and a few on the river.
- Gentle bobbing and roll in update().
- Warehouses, cranes, barrels, crates, nets, fish stalls (instanced).
```

## Kontrola
- [ ] Brodovi su na vodi, a ne u tlu
- [ ] Ništa ne prolazi kroz zid
- [ ] Do 150.000 trokuta
