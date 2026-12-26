# King's Landing

The world for this repository's dragons, in the *House of the Dragon* version. Scale is `1 unit = 1 m`, the same as for the dragons.

## Shared foundation

| File | Purpose |
|---|---|
| [WORLD_MODULE_CONTRACT.md](./WORLD_MODULE_CONTRACT.md) | technical rules that apply to every module |
| [layout.json](./layout.json) | map: hills, river, walls, gates, landmarks, streets, dragon anchors |
| [shared/terrain-math.js](./shared/terrain-math.js) | the only formula for ground height |
| [shared/kit.js](./shared/kit.js) | building parts, stone, roof tile and plank materials, instancing by tile; what is `painted` is shared by all modules |
| [shared/surface.js](./shared/surface.js) | textures measured in metres, stains, moss, windows lit at night |
| [shared/near.js](./shared/near.js) | small details drawn only around the camera |
| [shared/plants.js](./shared/plants.js) | trees in three ranges, grass, flowers and bushes round the camera |
| [shared/pools.js](./shared/pools.js) | swaps what surrounds the camera a little per frame, so flying does not stutter |

References: `../reference-images/kings-landing/` (kept locally, not in the repository)

## Modules (build in this order)

| Module | Content | Status |
|---|---|---|
| [00-viewer](./00-viewer/build-prompt.md) | viewer and dragon integration (phase 1 goes before the terrain) | phase 1 done ([viewer.html](./viewer.html)), phase 2 (dragons) next |
| [01-terrain](./01-terrain/build-prompt.md) | three hills, river, bay, surroundings | done; only for this viewer, in `world/` the shared land draws the ground |
| [02-city-walls](./02-city-walls/build-prompt.md) | walls and seven gates | done |
| [03-dragonpit](./03-dragonpit/build-prompt.md) | the Dragonpit | done |
| [04-red-keep](./04-red-keep/build-prompt.md) | the Red Keep | done |
| [05-grand-sept](./05-grand-sept/build-prompt.md) | sept on Visenya's Hill | done; the statues of the Seven are in figures.js |
| [06-streets-and-houses](./06-streets-and-houses/build-prompt.md) | streets and houses | done: about 16,500 houses of 14 kinds in six sorts of district, with yards, lanes, orchards, parks, chapels, wells and windmills (layout.js, houses.js), near-camera detail (detail.js) |
| [07-harbour](./07-harbour/build-prompt.md) | harbour and ships | done; paving, granaries, market halls and customs house are in quayside.js |
| [08-squares-and-props](./08-squares-and-props/build-prompt.md) | squares, people, tourney grounds | done |
| [09-atmosphere](./09-atmosphere/build-prompt.md) | sky, light, smoke | done |

## Working with another model

1. Paste the contract, `layout.json`, the module's `data.json` (a local file, not in the repository) and the "Context" block.
2. Paste **one phase only**.
3. Save the code to that module's `model.js` and check it in the viewer.
4. Go through the "Checklist", and only then the next phase.

For a model that reads files itself (an agent with repository access) the path to `build-prompt.md` and the phase number are enough.

## Known limitations

- The widest views draw about 2.1 to 2.6 million triangles, above the 2 million target in the contract; draw calls stay under 300.
- Buildings have no collision in this viewer; in `world/` they are solid.
- Sizes are design estimates. From the books: Dragonpit doors wide enough for 30 knights, 80,000 seats and 40 vaults.
- The Dragonpit vaults (10 × 9 m) are too small for adult dragons; they only fit on the arena sand.
- Balerion (34 m tall) does not fit through the Dragonpit doors (28 m).
