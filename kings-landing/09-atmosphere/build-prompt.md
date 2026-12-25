# 09 — Nebo, svjetlo i atmosfera

> **Cilj:** `kings-landing/09-atmosphere/model.js`  
> **Uz prompt zalijepi:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Što mora imati
- [ ] Topli, zamagljeni izgled iz serije, s oblacima
- [ ] Sunce sa sjenama koje prate kameru
- [ ] Izmaglicu koja daje dubinu na više kilometara
- [ ] Stupove dima iz dimnjaka, prašinu i ptice
- [ ] Tri načina: zlatni sat, oblačno, noć

## Kontekst (zalijepi uz svaku fazu)

```text
ROLE: Senior Three.js lighting and atmosphere engineer.
TASK: Build `kings-landing/09-atmosphere/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
Extra option: options.scene - use it to set scene.fog and scene.background, and restore both in dispose().
Warm hazy House of the Dragon mood over a 7 x 6 km world.
```

## Faza 1 — nebo i svjetlo

```text
IMPLEMENT PHASE 1:
- Gradient sky dome with procedural cumulus clouds, HemisphereLight, DirectionalLight sun whose 600 m shadow box follows the camera, FogExp2.
- setTime('golden' | 'overcast' | 'night').
```

## Faza 2 — život u zraku

```text
PHASE 2 (keep Phase 1):
- Instanced billboard chimney smoke, drifting dust, bird flocks.
```

## Kontrola
- [ ] Dragonpit se jasno vidi s udaljenosti 2 km
- [ ] Sjene ne trepere pri pomicanju kamere
- [ ] Viewer mora predati `scene` ovom modulu
