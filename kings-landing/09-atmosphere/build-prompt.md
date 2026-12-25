# 09 — Sky, light and atmosphere

> **Target:** `kings-landing/09-atmosphere/model.js`  
> **Paste with the prompt:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Must have
- [ ] The warm, hazy look of the series, with clouds
- [ ] A sun with shadows that follow the camera
- [ ] Haze that gives depth over several kilometres
- [ ] Chimney smoke columns, dust and birds
- [ ] Three modes: golden hour, overcast, night

## Context (paste with every phase)

```text
ROLE: Senior Three.js lighting and atmosphere engineer.
TASK: Build `kings-landing/09-atmosphere/model.js`, exporting createModule(THREE, options) as defined in WORLD_MODULE_CONTRACT.md.
Extra option: options.scene - use it to set scene.fog and scene.background, and restore both in dispose().
Warm hazy House of the Dragon mood over a 7 x 6 km world.
```

## Phase 1 — sky and light

```text
IMPLEMENT PHASE 1:
- Gradient sky dome with procedural cumulus clouds, HemisphereLight, DirectionalLight sun whose 600 m shadow box follows the camera, FogExp2.
- setTime('golden' | 'overcast' | 'night').
```

## Phase 2 — life in the air

```text
PHASE 2 (keep Phase 1):
- Instanced billboard chimney smoke, drifting dust, bird flocks.
```

## Checklist
- [ ] The Dragonpit is clearly visible from 2 km
- [ ] Shadows do not flicker when the camera moves
- [ ] The viewer must pass `scene` to this module
