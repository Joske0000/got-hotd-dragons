# Build plan

One piece at a time; each is usable as soon as it is added to `world.json`. The continent, the names and the arrangement of the places follow the maps the project owner supplied; coast, buildings and streets are drawn anew.

| Step | Content | Status |
|---|---|---|
| 1 | Framework: region loading, dragon choice, free flight | done |
| 2 | King's Landing | done |
| 3 | Shared map: coasts, rivers and mountains between regions | done |
| 4 | Building collision, landing physics and walking | done |
| 5 | Dragonstone (folder `cinderhold`) | done |
| 6 | World map and fast travel to a region | done |
| 7 | The continent redrawn after the new map, with all eighteen places | done |
| 8 | Ground, grass and trees seen from above; fire that spreads; trees that break; a better volcano | done |
| 9 | Winterfell, and the shared builder (`builder/`) for all towns to come | done |
| 10 | Harrenhal: melted towers and walls, a hall to walk into, a village with piers on the lake | done |
| 11 | The Eyrie: seven white towers on a pinnacle, a stair with three waycastles, a moated castle and a village below, a gate in the gorge | done |
| 12 | Driftmark: a silver-roofed castle on a tidal rock, a spice port with moles, a fleet at anchor, a shipyard with a flooded dock | done |
| 13 | Highgarden: three rings of white wall on a terraced hill, a briar maze, gardens, rose fields, a tourney ground, a river town with a long bridge | done |
| 14 | Oldtown: a white tower in six steps on a black fortress in the river's mouth, a citadel on both banks with a bridge of halls, a sept full of stars, a walled city of tall stone houses, a port | done |
| 15 | Sunspear: three winding walls with three gates in one line, a palace with a dome of gold and glass, a spear of a tower and a keep like a ship, a mud-brick city, a port, water gardens, date groves | done |
| 16 | Pyke: a crescent wall across a headland, keeps on five pillars in the sea joined by a stone bridge, a covered way and swinging bridges of rope, a salt-white tower, a poor port with longships on the shingle, ship sheds, furnaces, dry stone walls | done |
| 17 | White Harbor: straight streets of whitewashed houses inside white walls, a stair between mermaids with lamps up to the pale castle, a sept under a white dome, the black old den with its heart tree, a harbour behind a sea wall with towers, a fortified rock full of seals | done |
| 18 | Casterly Rock and Lannisport: a lion of rock 300 m high by the sea with windows, balconies and halls in its cliffs, a cavern as its gate, a sea cave with ships, a summer keep and a beacon on top, gold mines; beside it a walled city of ochre houses with four squares, a palace, a great sept with a ribbed dome, a gilded tower and a wide harbour | done |
| 19 | Castle Black and the Wall: 213 m of ice over 22 km from sea to sea, with a walkway on top, a tunnel a light dragon can walk through, a shadow at any distance and the old forest cut back beyond it; at its foot towers and timber halls round a muddy yard, a stair of twelve flights and a winch that rides up and down | done |
| 20 | Storm's End: the first place with weather of its own, a storm that gathers over the last seven kilometres (rain, lightning, high seas, wet ground, lamps by day); one smooth oval wall, twelve metres thick towards the land and twice that towards the sea, and in it a single drum tower that ends in a fist of sixteen stone horns, with a fire on the roof; white cliffs with spray, a cavern with a barred landing below the castle that a dragon can fly into, wrecks on the reefs, old standing stones, a hamlet on the road | done |
| 21 | Riverrun: three red walls that rise straight out of two rivers and a moat, a three-sided keep with a hall like a ship's bow, a tower with a turning water wheel, a water gate, a godswood; mills, a ferry, a village and an army camp on the banks; a muddy red river that mixes with a clear one | done |
| 22 | Dragonstone built anew: an island half as wide with the volcano close behind, a crag with a castle of horned towers round one tall keep, a hall like a sleeping dragon to walk into through its jaws, a walled stair down to a gate on the beach, a fishing village in the bay | done |
| 23 | Ships that burn and sink; dragons that land in the sea, swim and climb out over cliffs | done |
| 24 | A sea without a visible pattern: tiles of waves that each lie another way under one wind, small waves laid anew from patch to patch, softer mirrored clouds; shores of King's Landing that go down slowly into the bay; dragons that climb from the water onto quays | done |
| 25 | Gulltown: houses of pale stone on three terraces of white cliff, streets that climb through arches of living rock, a white castle whose tower burns with a beacon, a bay between two chalk arms with a light, a tower of gulls and an island of sisters, a red temple, a great house with gardens, a quarry, windmills and farms | done |
| 26 | The Stepstones: a pale beach full of burnt ships, stakes and crabs under red and green cliffs, the pirates' lair between two hills, dens and a cave for swimmers, black columns that go out to sea like stairs, a gallows on its islet, an arch to fly through, the sea-lord's camp with its fleet; waves of the sea spread without a seam, their glitter without a raster | done |
| 27 | Fire and ruin: houses that catch fire, light each other downwind and burn down, great halls that lose their roof, stone that turns black, paving and snowy roofs that show where a fire was; nothing hangs in the air once its walls are gone; ruins, wrecks, trees and burnt land stay as they are when one comes back, and burnt land is seen from afar | done |
| 28 | The Wall can be broken: fire melts a hollow into it, cracks run up from where it is too thin, a stretch of 150 m comes down in blocks and snow and leaves a breach that one can walk or fly through; stairs, winch and huts fall with it, the tunnel is buried, and light falls through the gap | done |
| 29 | Mole's Town: a poor village on the kingsroad with inn, smithy, mill and fields, houses of turf and sheds over stairs, steam that rises from the hill, and below it the town itself, a street from one mouth to the other that one can walk through; the kingsroad runs unbroken from there to Castle Black | done |
| 30 | King's Landing again, the oldest place: ground, woods, fields and grass of the shared land up to its walls, great roads from every gate with avenues, camps, mills, orchards, vines and six villages; a cliff with ribs and gullies below the Red Keep; a paved quay with granaries, market halls and a customs house; the Great Sept in marble and gold with statues of the Seven; loading without a long stop | done |
| 31 | Ruins that last: broken and burnt buildings, breaches in the Wall, burnt land, trees and wrecks are still there on the next visit, kept in the browser; a button in the menu rebuilds the world | done |
| 32 | Dragons with a pace of their own: speed and wingbeat follow from size and character, and a dragon that stops in the air rears up and hangs on its beating wings | done |

## Places still to be built

None: every place of the map stands. What comes next is depth, not breadth: more ways to walk, and details of the places
built first.

`regions/test-island` is a temporary template and is not part of the world any more; `test-world.mjs` uses it as a second region.
