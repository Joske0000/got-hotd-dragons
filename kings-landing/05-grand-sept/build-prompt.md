# 05 — Veliki sept na Visenyinom brdu (verzija prije Baelora)

> **Cilj:** `kings-landing/05-grand-sept/model.js`  
> **Uz prompt zalijepi:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Što mora imati
- [ ] Svijetlu kamenu građevinu 120 × 90 m s kupolom do 55 m
- [ ] Sedam kupola (središnja i šest manjih) za sedam lica Vjere
- [ ] Stepenište i trg radijusa 100 m
- [ ] **Bez** sedam kristalnih tornjeva, oni pripadaju kasnijem Baelorovom septu

Referentna slika je slaba (sept se vidi samo u daljini), pa je oblik projektni prijedlog.

## Kontekst (zalijepi uz svaku fazu)

```text
ROLE: Senior Three.js procedural architecture engineer.
TASK: Build `kings-landing/05-grand-sept/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
A domed pale-stone sept on Visenya's Hill, House of the Dragon era. Centre = layout.landmarks.grand_sept.center, ground = terrain.getHeight (flat 60 m plateau).
```

## Faza 1 — oblik

```text
IMPLEMENT PHASE 1:
- Seven-sided central hall under the main dome, six smaller domes, entrance portico facing the Street of the Sisters (east), arched windows (InstancedMesh).
```

## Faza 2 — trg

```text
PHASE 2 (keep Phase 1):
- Paved plaza radius 100 m, wide stairs, low balustrade, seven statues on plinths.
```

## Kontrola
- [ ] Vidljiv iz daljine, ali manji od Dragonpita i Crvene utvrde
- [ ] Do 60.000 trokuta
