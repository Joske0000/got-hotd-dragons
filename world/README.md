# World (free flight)

A frame that ties regions and dragons together. The city and the dragons stay in their own folders; this is only a layer on top.

## Running

From the repository root run `python3 -m http.server 8000`, then open `http://localhost:8000/world/`.
Headless checks: `node world/test-world.mjs` (world and flight) and `node world/test-gait.mjs [dragon ...]` (every dragon lands, walks, runs and takes off).

## Controls

| Key | In the air | On the ground |
|---|---|---|
| W / S | faster / slower | walk / step back |
| A / D | turn | turn |
| Space | climb | crouch and jump off |
| C | descend | |
| Shift | boost | run |

Landing: hold S near the ground. The dragon sinks, flares, touches down and runs off the remaining speed. Roofs and towers work too.
The wings beat faster when speeding up or climbing, and slower or not at all when slowing down or gliding.

## Files

| File | Purpose |
|---|---|
| `world.json` | list of regions, their position and module order |
| `world.js` | loads a region when the dragon is near and frees it when it moves away |
| `flight.js` | flight, landing, walking and take-off model |
| `gait.js` | walking: feet planted in the world, bending knees, wings on their knuckles |
| `rig.js` | loads a dragon model and adds the hooks `gait.js` needs; the files in `dragons/` stay as they are |
| `surface.js` | height map of a loaded region seen from above, so buildings are solid |
| `effects.js` | dust, spray and camera shake |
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

- Buildings are solid as seen from above: a dragon cannot fly under arches or into halls, and ships count where they
  stood at loading. The Dragonpit is the exception: it is hollow, and dragons can walk or fly in through its door
  (starting points `dragonpit_forecourt` and `dragonpit_arena`). See "Hollow buildings" in the module contract.
- Trees, bushes, hedges and grass do not stop a dragon.
- Resolution drops by itself where a view is too heavy for the computer, and rises again afterwards.
- On steep roofs the feet can sink in or hover a little. The camera can still pass into buildings.
- `rig.js` looks for exact places in the dragon models. If a model changes there, that dragon still flies but does not walk; `test-gait.mjs` reports it.
- Smoke, dust and birds exist only over King's Landing.
