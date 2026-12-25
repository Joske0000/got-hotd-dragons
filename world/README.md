# World (free flight)

A frame that ties regions and dragons together. The city and the dragons stay in their own folders; this is only a layer on top.

## Running

From the repository root run `python3 -m http.server 8000`, then open `http://localhost:8000/world/`.
Headless check: `node world/test-world.mjs`.

## Files

| File | Purpose |
|---|---|
| `world.json` | list of regions, their position and module order |
| `world.js` | loads a region when the dragon is near and frees it when it moves away |
| `flight.js` | flight, landing and take-off model |
| `index.html` | dragon and starting point menu, controls, camera |
| `regions/` | new regions, one folder each |
| `PLAN.md` | build order |

## Adding a region

1. Copy `regions/test-island/` to `regions/<name>/`.
2. `layout.json`: palette and `dragon_anchors` (starting points and landing spots).
3. `terrain.js`: `createTerrainMath(layout)` returns `getHeight(x, z)` and `isWater(x, z)`.
4. Modules follow the [contract](../kings-landing/WORLD_MODULE_CONTRACT.md).
5. Add an entry to `world.json`: `origin` (position in the world, metres), `half_size` and `load_distance`.

A region is built in its own coordinates around `(0, 0)`; the world moves it to `origin`.
Regions must not overlap.

## Limitations

- There is no collision with buildings, only with ground and sea. The camera can also pass into buildings.
- Smoke, dust and birds exist only over King's Landing.
