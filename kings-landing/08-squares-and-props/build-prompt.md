# 08 — Trgovi, tržnice, ljudi i turnirsko polje

> **Cilj:** `kings-landing/08-squares-and-props/model.js`  
> **Uz prompt zalijepi:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Što mora imati
- [ ] Tri trga iz `layout.squares` s popločenjem
- [ ] Kip zmaja na postolju na `statue_square`
- [ ] Štandove, tende, kola, bačve, rublje na užadi
- [ ] Ljude točnog mjerila (1,6–1,85 m), koji hodaju blizu kamere
- [ ] Turnirsko polje ispred King's Gatea s tribinama i šatorima

## Kontekst (zalijepi uz svaku fazu)

```text
ROLE: Senior Three.js procedural props and crowd engineer.
TASK: Build `kings-landing/08-squares-and-props/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
Street life of House of the Dragon King's Landing: dusty, busy, warm. Exact metric scale - people give the viewer the sense of how huge the dragons are.
```

## Faza 1 — trgovi i kip

```text
IMPLEMENT PHASE 1:
- Paving for layout.squares, dragon statue (6 m pedestal, 8 m bronze-black dragon) on statue_square.
- Instanced stalls, canopies, carts, barrels on squares and along main streets without blocking the middle of the street.
```

## Faza 2 — ljudi

```text
PHASE 2 (keep Phase 1):
- InstancedMesh crowd (simple low-poly figures, varied clothing colors, gold cloaks at gates). Walk along streets only within 150 m of the camera; static or hidden beyond.
```

## Faza 3 — turnirsko polje

```text
PHASE 3 (keep Phase 1-2):
- Lists with barrier, wooden stands, tents and banners at layout.landmarks.tourney_grounds.
```

## Kontrola
- [ ] Ljudi stoje na tlu i nisu veći od vrata kuća
- [ ] Do 200.000 trokuta
