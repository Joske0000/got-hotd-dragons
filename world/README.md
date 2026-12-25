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
Press **M** for the world map: click a mark, or any other spot, to travel there. The map pauses the flight. A small map of the whole world stays in the top right corner while you fly; a click on it opens the large one.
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
| `map.json` | the shared continent: coasts, lakes, mountains, rivers, forests, names and places to be built |
| `land.js` | turns `map.json` into heights, colours, climate and trees; pure maths, also used by the tests |
| `land-worker.js` | works out pieces of the land in the background |
| `ground.js` | draws the land round the camera: ground, trees, grass, standing stones, and the coast map for the sea |
| `atlas.js` | world map, travel and the small map in the corner |
| `regions/` | new regions, one folder each |
| `regions/cinderhold/` | volcanic island fortress: `terrain.js` ground, `cliffs.js` basalt columns, `fortress.js` castle, `harbour.js` village and boats, `volcano.js` lava and smoke, `effects.js` shaders, `shapes.js` hexagons |
| `REFERENCE.md` | short research notes, to help choose what to build next |
| `PLAN.md` | build order |

## The shared land

The continent, Aldermarch, is an original design of about 57 by 135 km. All sea, rivers and lakes lie at height 0.
`map.json` uses kilometres; its `places` are level building sites with a ring of standing stones, waiting for a region.
Round a region the land blends into the region's own terrain over 1.6 km, so a coast or river that leaves a region
should be continued in `map.json`.

## Adding a region

1. Copy `regions/test-island/` to `regions/<name>/`.
2. `layout.json`: palette and `dragon_anchors` (starting points and landing spots).
3. `terrain.js`: `createTerrainMath(layout)` returns `getHeight(x, z)` and `isWater(x, z)`.
4. Modules follow the [contract](../kings-landing/WORLD_MODULE_CONTRACT.md).
5. Add an entry to `world.json`: `origin` (position in the world, metres), `half_size` and `load_distance`.
   To build on a prepared site, set `place` to its `id` and `origin` to its position; the stones and the empty mark on the map then disappear.
   Modules get `shared: true` in the world: draw nothing beyond `half_size`, and no sea.

There are two kinds of ground:

- **Own ground** (King's Landing): the first module draws it, and the shared land leaves a hole there.
- **Shared ground** (Cinderhold): set `"ground": "shared"` in `world.json`. `terrain.js` then also returns
  `join(shape)`, which is called once with the natural height of the land, `shape(x, z)`; `getHeight` adds to that, so
  there is no seam. Optional are `paint(x, z, h, out)` for colours and forest, and `bare(x, z)` from 0 to 1 for places
  without trees (above 0.2) and grass (above 0.35). The shared land draws the ground, with finer squares there.

A region is built in its own coordinates around `(0, 0)`; the world moves it to `origin`.
Regions must not overlap.

## Limitations

- Buildings are solid as seen from above: a dragon cannot fly under arches or into halls, and ships count where they
  stood at loading. The exceptions are hollow, and dragons can walk or fly in through the
  door: the Dragonpit (starting points `dragonpit_forecourt` and `dragonpit_arena`) and the Ember Vault of Cinderhold
  (`dragon_court` and `ember_vault`). See "Hollow buildings" in the module contract.
- Trees, bushes, hedges and grass do not stop a dragon.
- Resolution drops by itself where a view is too heavy for the computer, and rises again afterwards.
- On steep roofs the feet can sink in or hover a little. The camera can still pass into buildings.
- `rig.js` looks for exact places in the dragon models. If a model changes there, that dragon still flies but does not walk; `test-gait.mjs` reports it.
- Chimney smoke, dust and birds exist only over King's Landing.
- Lava is only to look at: a dragon can walk over it.
