# World (free flight)

A frame that ties regions and dragons together. The city and the dragons stay in their own folders; this is only a layer on top.

## Running

From the repository root run `python3 -m http.server 8000`, then open `http://localhost:8000/world/`.
The world runs at 60 frames a second at most and starts at the highest level of detail; `?quality=low`, `medium` or `high` in the address asks for less.
Headless checks: `node world/test-world.mjs` (world and flight) and `node world/test-gait.mjs [dragon ...]` (every dragon lands, walks, runs and takes off).

## Controls

| Key | In the air | On the ground |
|---|---|---|
| W / S | faster / slower, then stop in the air | walk / step back |
| A / D | turn | turn |
| Space | climb | crouch and jump off |
| C | descend | |
| Shift | boost | run |

Stopping in the air: hold S until the dragon rears up and hangs on its beating wings, then let go. It stays there, turns with A and D, rises with Space, sinks with C and breathes fire; W sends it on. Keep holding S and it comes down to land.
Every dragon has its own speed: the young are slower than the grown, Meleys is the fastest, Vhagar and Balerion are slow for their size. The menu shows how fast each one gets.
Landing: hold S near the ground. The dragon sinks fast, rears up, beats its wings hard, touches down and runs off the remaining speed. Roofs, towers and the open sea work too.
In water the dragon swims; walk on towards the land and it wades out. Cliffs of natural rock it climbs, out of the sea as well; walls it does not.
Press **M** for the world map: click a mark, or any other spot, to travel there. The map pauses the flight. A small map of the whole world stays in the top right corner while you fly; a click on it opens the large one.
What is broken and burnt stays that way, also on the next visit. Once there are ruins, the menu (Esc) has a button to rebuild the world.
The wings beat faster when speeding up or climbing, the more often the smaller the dragon, and slower or not at all when slowing down or gliding.

## Files

| File | Purpose |
|---|---|
| `world.json` | list of regions, their position and module order |
| `world.js` | loads a region when the dragon is near and frees it when it moves away |
| `flight.js` | flight, landing, walking and take-off model |
| `gait.js` | walking: feet planted in the world, bending knees, wings on their knuckles |
| `rig.js` | loads a dragon model and adds the hooks `gait.js` needs; the files in `dragons/` stay as they are |
| `surface.js` | height map of a loaded region seen from above, so buildings are solid |
| `sight.js` | keeps a camera out of walls, above the ground and above the waves; used here and by `kings-landing/viewer.html` |
| `ruins.js` | houses, walls and towers that give way under a heavy dragon, and hold a light one; what loses its support falls, and ruins stay |
| `blaze.js` | buildings on fire: flames that run up the roof and on to the next house, soot, roofs that fall in, smouldering heaps |
| `body.js` | where the parts of the body are, for whatever they run into |
| `traces.js` | prints in snow and foam on water round the dragon, as one picture that shaders read |
| `snow.js` | deep snow round the dragon, with drifts and thin places; feet and tail press it down |
| `effects.js` | dust, spray, powder snow and camera shake |
| `fire.js` | the jet of fire with sparks and smoke, burning grass and trees; melts snow on ground and trees to steam, mud and puddles |
| `weather.js` | storms that belong to a place (`storms` in `map.json`): rain, lightning, dark sky, high seas, wet ground, lamps by day |
| `index.html` | dragon and starting point menu, controls, camera |
| `map.json` | the shared continent: coasts, lakes, mountains, rivers, forests, names and places to be built |
| `land.js` | turns `map.json` into heights, dunes, colours, climate, trees and what grows where (`growth`); pure maths, also used by the tests |
| `land-worker.js` | works out pieces of the land in the background |
| `ground.js` | draws the land round the camera: ground, trees, grass, standing stones, and the coast map for the sea |
| `view.js` | draws each picture off screen first and hands a copy of its colours and depth to the water |
| `water.js` | sea, lakes and rivers: moving waves, the bed seen through the water, reflections, foam (`kings-landing/01-terrain/sea.js` is the simpler sea of the city's own viewer) |
| `stone.js` | the pictures of broken rock and of surf-worn stones that cover cliffs, boulders and shingle beaches |
| `controls.js` | the see-through control buttons on the screen, for mouse and touch too |
| `wilds.js` | boulders, stones and driftwood on the shore, logs, cacti, bones and ice round the camera; falling snow, blowing sand, pollen and leaves in the air |
| `atlas.js` | world map, travel and the small map in the corner |
| `regions/` | new regions, one folder each |
| `regions/cinderhold/` | Dragonstone, the volcanic island: `terrain.js` ground, crater and lava beds (`stream.js`), `castle.js` horned bastions, keep, dragon hall, stair and beach gate, `shore.js` tilted rock, ruin on the stack and ships, `volcano.js` lava and smoke, `parts.js` horned towers, vault, jaws and scales, `effects.js` shaders, `life.js` people, stalls, sheep and stone dragons |
| `regions/winterfell/` | the northern castle: `castle.js` walls, keeps, glass gardens and the old wood; its town comes from `builder/town.js` |
| `regions/driftmark/` | the sea castle on its tidal rock: `castle.js`, `harbour.js` quay, moles and fleet, `shipyard.js`, `parts.js` cranes, sea horses and hulls in frames |
| `regions/kings-landing/` | the country round King's Landing, whose city is built in `../kings-landing/`: `terrain.js` the city's heights with the cliff of the Red Keep on top, `plan.js` great roads, lanes, six villages, orchards, vines and woods, `country.js` avenues, mills, camps before the gates and a wayside sept, `villages.js` the villages |
| `regions/highgarden/` | the garden castle: `castle.js` three rings and the heart, `gardens.js` maze, pools, arbour, weirwoods and sept, `fields.js` roses, mills, tourney ground and bridge, `parts.js` hedges, blossoms, tents, sails, places on the rings |
| `regions/oldtown/` | the oldest city: `tower.js` the great light on its island, `citadel.js` both banks, bridge of halls, ravens' keep and inn, `sept.js` the starry sept, shrines and old bridge, `harbour.js` port and city walls, `parts.js` sphinx, star, armillary sphere, ravens, arms |
| `regions/sunspear/` | the desert city: `palace.js` tower of the sun, spear tower, ship-shaped keep and court, `walls.js` three winding walls, gates, cloths over the lanes and port, `gardens.js` water gardens, riding ground and groves, `parts.js` sun and spear, domes, hull, arcades, pools |
| `regions/pyke/` | the castle in the sea: `castle.js` crescent wall, keeps on pillars, bridges and salt tower, `harbour.js` port, beached longships, sheds, lord's tower, ruined sept, shrine, furnaces and field walls, `parts.js` kraken, rope bridge, ship shed, fish rack |
| `regions/whiteharbor/` | the white city of the north: `castle.js` castle and mermaid stair, `city.js` walls, gates, sept, fountain yard, mint, mills and farms, `harbour.js` quay, sea wall and ships, `den.js` old black den and seal rock, `parts.js` sea folk, emblem, trident, seal |
| `regions/casterlyrock/` | the castle in a rock like a lying lion: `terrain.js` the rock, `caves.js` the Lion's Mouth and the harbour cave, `castle.js` yard, windows and balconies in the cliffs, golden gallery, garden, summer keep and ring fort, `works.js` gold mines and farms |
| `regions/lannisport/` | the city under the Rock: `city.js` walls and lion gates, squares, palace, great sept, goldsmiths' tower, family towers, tourney field and farms, `harbour.js` quay, moles with the great light, ships, `parts.js` lions in stone and gold, the lion of the shield, colours (shared with the Rock) |
| `regions/castleblack/` | the castle at the foot of the Wall: `castle.js` yard, towers (one leans, one crumbles), timber halls, covered ways, graves and the white trees beyond, `ascent.js` tunnel, stair, winch with a moving cage, cells, huts and engines on top, `parts.js` timber houses, galleries, trebuchet |
| `regions/molestown/` | the village that feeds the Watch: `village.js` inn, smithy and mill, houses of turf, sheds over stairs, hoods over air shafts, the pit with its barns, pens and fires, fields, `burrow.js` the town below the hill: a street of 370 m from mouth to mouth with house fronts, pens and stores, and the common hall with tavern, hearth, warm pool and millstone, `parts.js` turf mounds, sheds, sledges, lanterns, props |
| `regions/stormsend/` | the castle in the storm: `castle.js` oval wall, gate, drum tower and yard, `shore.js` cavern with its landing, ships, wrecks, spray and old stones, `parts.js` the wall, the horns of the tower, the stag |
| `regions/riverrun/` | the castle between two rivers: `castle.js` three walls in the water, gate with drawbridge, water gate, wheel tower, three-sided keep, sept and godswood, `banks.js` sluices, mills, ferry, orchard and the army camp, `parts.js` the trout, the wave cloth, the water wheel |
| `regions/gulltown/` | the port of the Vale: `castle.js` the white castle and its burning tower, `city.js` walls, gates, arches of rock, great sept, rich house, red temple, `harbour.js` quay, light, tower of the gulls, septry, sisters' island, pillars of chalk, whalers and ships, `fields.js` quarry, mills, farms, tents, `parts.js` chalk, arches, burning tower, stone gulls |
| `regions/stepstones/` | war on the bare islands: `lair.js` the pirates' caves between two hills with jaws of a whale before them, stairs of driftwood, huts under upturned boats, old tower, catapult, look-out with its rope bridge, `beach.js` burnt ships, stakes for the tide, crabs that scuttle, pools, black columns, gallows, arch and blowhole, `camp.js` the sea-lord's tents, palisade, landing stage, fleet and the field for dragons, `parts.js` crab, stake, cage, columns, hedgehog, boat hut, whale bones |
| `wall.js`, `ice.js` | the Wall from sea to sea: `wall.js` its line, height, gates, cleared forest and snow drifts from `wall` in `map.json` (pure maths), `ice.js` draws it in pieces that get finer near the camera |
| `wounds.js`, `breach.js` | the Wall under fire: what has melted, when it gives way and what is left (pure maths, tested in node), and the blocks, cracks and snow of the fall |
| `memory.js` | writes down what was broken and burnt, and brings it back on the next visit |
| `builder/` | parts for new towns, see below |
| `REFERENCE.md` | short research notes, to help choose what to build next |
| `PLAN.md` | build order |

## The shared land

The continent follows the arrangement of Westeros on the maps supplied by the project owner, with a coast drawn anew, and is about 65 by 145 km. All sea, rivers and lakes lie at height 0.

Speed: at `extreme` the aim is at least 40 pictures per second (25 ms each) on a recent graphics chip; the page lowers its resolution below 38 and never draws more than 60.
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

### The builder

Most of a town can be written down in its `layout.json`; `regions/winterfell/` is the example. `regions/harrenhal/melted.js` shows how a castle brings shapes of its own.

| File | Purpose |
|---|---|
| `builder/ground.js` | use it as `terrain` with shared ground: `layout.ground.forms` level, dig, raise and colour the land, `snow` lays or clears snow, `last` puts parks over trodden ground, `sand` clears the desert's sand |
| `builder/mount.js` | `ground.js` with a mountain on top: `layout.mountain` has peaks, ridges and gorges that lead a way up (Eyrie, Driftmark) |
| `builder/caves.js` | caves under shared land: `layout.caves` says where a mouth is, `ground.js` of the world leaves the rock face open there, the region builds what lies behind, `caveSpace` gives its walls, floor and `interior` (Casterly Rock); `burrowSpace` does the same for a street below ground that bends and has two mouths, `layout.burrow` (Mole's Town) |
| `builder/hollow.js` | walls and vault of bare rock behind such a mouth, with teeth of stone (Casterly Rock, Storm's End); `hollow.burrow` builds a street below ground, its light painted on by `lit` |
| `builder/plan.js` | streets drawn by hand (`streets`) and quarters filled with lanes (`districts`); `keep` stays free |
| `builder/town.js` | a whole module: houses along the streets, squares with stalls, lamps, trees, people, sheep, landing stages with boats (`layout.town`, `piers`) |
| `builder/homes.js` | houses of logs and rubble with steep roofs; with `style: 'city'` it lines the streets with `builder/townhouse.js`, with `style: 'mud'` with `builder/mudhouse.js` |
| `builder/townhouse.js` | tall houses of stone, some timbered above, with stepped gables, dormers, turrets and shops; `washed` walls, `pitch` and `steps` of the roofs can be set |
| `builder/mudhouse.js` | flat-roofed houses of mud and straw with rooms and awnings on the roof, small domes, wind towers and shops |
| `builder/port.js` | quay, warehouses, landing stages with ships, cranes and moles with lights (Driftmark, Oldtown, Sunspear, Pyke, White Harbor, Lannisport, Gulltown); `shed` builds other warehouses |
| `builder/stage.js` | parts for castles: `tower`, `curtain`, `gatehouse` (dragons that fit can walk through), `hall`, `bridge`, `statue`, `well`, `banner`, `torch`, `brazier`, smoke, barrels and crates; `finish` adds people and trees |
| `builder/weirwood.js` | a white tree with red leaves and a face, `sad` or `angry` |
| `builder/shapes.js`, `builder/boats.js`, `builder/maths.js` | domes, arches, stone figures, rocks; boats; plane geometry |

There are two kinds of ground:

- **Own ground** (only the test island): the first module draws it, and the shared land leaves a hole there.
- **Shared ground** (every place of the world): set `"ground": "shared"` in `world.json`. `terrain.js` then also returns
  `join(shape)`, which is called once with the natural height of the land, `shape(x, z)`; `getHeight` adds to that, so
  there is no seam. Optional are `paint(x, z, h, out)` for colours and forest, and `bare(x, z)` from 0 to 1 for places
  without trees (above 0.2) and grass (above 0.35), and `rocky(x, z)` for boulders on a shore. The shared land draws
  the ground, with finer squares there. A terrain without `join` keeps its own heights, and the land blends into them
  as it does for own ground (King's Landing).

A region is built in its own coordinates around `(0, 0)`; the world moves it to `origin`.
Regions must not overlap.

A region is loaded while the dragon flies, one module per picture. A module that takes longer than a few hundredths of a
second should also export `build`, see the module contract.

## Plants and wind

These live in `kings-landing/shared/`, so cities and the open land use the same ones:

| File | Purpose |
|---|---|
| `species.js` | twelve kinds of tree with two shapes each (oak, cypress, stone pine, birch, orchard, fir, maple, willow, palm, acacia, beech, dead snag), and bushes, ferns and scrub |
| `trees.js` | draws any number of them: full trees close by, light ones further off, pictures from many sides in the distance; snow on the boughs |
| `grass.js` | single blades placed by the graphics card, with flowers; it bends under the wind and under the dragon |
| `wind.js` | one wind for everything that moves in it |
| `plants.js` | grass and undergrowth together (`createMeadow`) |
| `sculpt.js` | tools for organic shapes: tubes with a changing width, dented balls |

`treeKind` in `land.js` decides which trees stand where, by climate and place. To add a species, describe it in
`SPECIES`, give it a number in `TREE` and name it in `treeKind`.

## Limitations

- Buildings are solid as seen from above: a dragon cannot fly under arches or into halls, and ships count where they
  stood at loading. The exceptions are hollow, and dragons can walk or fly in through the
  door: gates, the Dragonpit (starting points `dragonpit_forecourt` and `dragonpit_arena`), the great hall of
  Dragonstone (`dragon_court` and `throne_hall`), the caves of Casterly Rock, Storm's End and the Stepstones, and the
  street below Mole's Town (`the_pit`). See "Hollow buildings" in the module contract.
- Trees, bushes, hedges and grass do not stop a dragon.
- Resolution drops by itself where a view is too heavy for the computer, and rises again afterwards.
- On steep roofs the feet can sink in or hover a little. The camera can still pass into buildings.
- `rig.js` looks for exact places in the dragon models. If a model changes there, that dragon still flies but does not walk; `test-gait.mjs` reports it.
- Birds and street dust exist only over King's Landing.
- Ruins are kept in the browser they were made in. A private window forgets them when it is closed, and a tree or a house that is just falling when the page is closed stands again.
- What stands in a cave or below ground does not burn or break.
- Lava is only to look at: a dragon can walk over it.

## Fire, trees and lava

- `fire.js`: the jet of the dragon, grass that burns in squares of 3 m and passes the fire on with the wind, trees that
  char. What grows where comes from `../kings-landing/shared/plantlife.js`, where every meadow and forest signs in; the
  burnt ground is a map in `wind.js` that the shaders of ground, paving, snowy roofs, grass and leaves read. It has two
  parts: 3 m squares round the dragon, and 12 m squares that show burnt land up to about 2.5 km away.
- Cliffs and the walls of a cave throw the jet back. A puff that has gone in below ground (`under`) melts and lights
  nothing on the hill above it.
- `blaze.js`: `fuel(body)` in `ruins.js` says what burns. A house (1) burns down in about half a minute and lights others
  downwind, each time with less strength, so a fire in a city ends by itself; a great roofed building (0.5) loses its
  roof and keeps its walls; bare stone (0) only turns black.
- `ruins.js`: a building bears `strength(wide, high)` tons; the weight of a dragon is `estimated_weight_tons` in
  `../data/dragons.json`. What falls signs out through `../kings-landing/shared/ruin.js`, so its windows, people and
  flames go too. Large pieces and other buildings that rested on it come down a moment later.
- The world remembers: ruins and soot (`ledger` in `ruins.js`), sunken ships, burnt and felled trees (`scars` in
  `plantlife.js`), burnt ground and the wounds of the Wall are all there when a region is left and loaded anew, and on the
  next visit too. Buildings and trees are known by their place, so a module must build the same thing from the same seed
  every time; where a region is changed later, only the ruins of what stands elsewhere now are lost.
- `memory.js` keeps it in the store of the browser (IndexedDB, database `westeros`); nothing is sent anywhere. Whatever
  remembers something has a `past` with `take()` (what is new since the last call, as key and value) and
  `give(key, value)`. Every 3 seconds and when the page is hidden or left, only the new records are written: a burnt
  street takes about 50 kB, half a city 1 MB. The page reads them back before the first region is loaded. Raise `FORMAT`
  when old records can no longer be read; then they are dropped. Without a store the world works and forgets.
- Rubble of long ago is not kept stone by stone: `tend()` in `ruins.js` lays it anew, always the same, round the dragon.
- The Wall is not in `ruins.js`, because it belongs to the land. `wounds.js` keeps how deep fire has melted into each face
  (columns of 2.5 m), finds where less than two fifths of the ice is left over 14 m, and says what comes down and how high
  the heap lies. It is pure maths and hangs on the wall as `wall.wounds`, so floors, shadows and flight know of the
  breach. `breach.js` moves it all: the jet that runs along the ice, chunks, cracks, falling blocks, the cloud of snow and
  the heap that rises. `ruins.undermine(zone)` then takes along what stood on the ice and crushes what is under it. A
  gate under a heap is shut.
- Ships burn too: they char, take in water, heel over and sink in about half a minute. Every fleet signs in through
  `../kings-landing/shared/afloat.js` (`signShips`), which also says how a wreck lies at any moment (`wreck`).
- Heights for `flight.js`: exactly 0 is the open sea, where a dragon lands and swims; below 0 is the bed of a river or of
  shallows, which it wades or swims through. `rock(x, z)` says whether a steep place is natural and may be climbed.
  `cliffs` in a layout (`[{line, width}]` or any other area) marks bands where the rock is a model that stands out from
  the ground, such as the cliff of the Red Keep. Onto a quay up to about 5 m high a dragon heaves itself out of the
  water, and off it it drops back in.
- `water.js`: the waves are three moving tiles under one wind. Every tile is laid another way (`laid`) and its waves are
  turned back, and the smallest are laid anew from patch to patch, so that nothing repeats. Copies of a tile must point
  the same way as the tile: at an angle to it they cross and look like a net.
- `silt` in `map.json`: lines of rivers that carry red mud, up to six pieces. The water takes its colour from them and
  mixes where a clear river joins (the Red Fork at Riverrun).
- `flight.js`: a dragon in the air rises before a wall, but flies into an opening its wings fit in (`interior` with a wide
  and high enough room). `interior` may add `bed`, the ground below the water in there.
- `woodland.js`: trees bend, break and fall when a dragon walks or flies into them.
- `fields.js`: farmland, its crops and hedges, once in JavaScript and once in GLSL. Change both together.
- `outworks` in `world.json` (`[x0, z0, x1, z1]` in metres from the origin of the region): a part of a region with
  shared ground that lies outside its square, such as the volcano of Dragonstone (`regions/cinderhold/stream.js`).
