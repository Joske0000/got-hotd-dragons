# 05 — Grand sept on Visenya's Hill (pre-Baelor version)

> **Target:** `kings-landing/05-grand-sept/model.js`  
> **Paste with the prompt:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Must have
- [ ] A pale stone building 120 × 90 m with a dome up to 55 m
- [ ] Seven domes (one central and six smaller) for the seven faces of the Faith
- [ ] Stairs and a plaza with a 100 m radius
- [ ] **No** seven crystal towers; they belong to the later Sept of Baelor

The reference image is weak (the sept is only seen far off), so the shape is a design proposal.

## Context (paste with every phase)

```text
ROLE: Senior Three.js procedural architecture engineer.
TASK: Build `kings-landing/05-grand-sept/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
A domed pale-stone sept on Visenya's Hill, House of the Dragon era. Centre = layout.landmarks.grand_sept.center, ground = terrain.getHeight (flat 60 m plateau).
```

## Phase 1 — shape

```text
IMPLEMENT PHASE 1:
- Seven-sided central hall under the main dome, six smaller domes, entrance portico facing the Street of the Sisters (east), arched windows (InstancedMesh).
```

## Phase 2 — plaza

```text
PHASE 2 (keep Phase 1):
- Paved plaza radius 100 m, wide stairs, low balustrade, seven statues on plinths.
```

## Checklist
- [ ] Visible from afar, but smaller than the Dragonpit and the Red Keep
- [ ] Up to 60,000 triangles
