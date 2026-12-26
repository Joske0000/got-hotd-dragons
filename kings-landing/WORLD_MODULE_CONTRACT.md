# King's Landing — technical contract for all modules

Paste this document and `layout.json` to the model building any part of the city.
It applies alongside the [dragon contract](../THREEJS_MODULE_CONTRACT.md): same scale (`1 unit = 1 m`), same rule of no external files.

## 1. Module signature

Every module lives in `kings-landing/<nn-name>/model.js`:

```js
/**
 * @param {typeof import('three')} THREE - passed in, do NOT import
 * @param {Object} options
 * @param {Object} options.layout - parsed kings-landing/layout.json (required)
 * @param {Object} options.terrain - { getHeight(x,z), isWater(x,z) } from shared/terrain-math.js (required)
 * @param {'low'|'medium'|'high'|'extreme'} [options.quality='medium'] - how far and how dense the detail goes
 * @param {number}  [options.seed=129]
 * @param {boolean} [options.debugBounds=false]
 * @returns {{
 *   group: THREE.Group,
 *   update: (dt: number, state?: { camera?: THREE.Camera, time?: number }) => void,
 *   anchors: Record<string, THREE.Object3D>,
 *   getStats: () => { id: string, triangleCount: number, drawCalls: number },
 *   dispose: () => void
 * }}
 */
export function createModule(THREE, options = {}) { ... }
```

## 2. Rules

- `+X` east, `-Z` north, `+Y` up, `y = 0` water level. `group` stays at `(0,0,0)`; everything is in world coordinates.
- Ground height comes **only** from `options.terrain.getHeight(x, z)`. No module has its own formula.
- Positions and footprints come from `layout.json`; they are not typed into the code by hand.
- No network calls, `.png/.jpg/.glb` files or CDN imports. Textures only through `CanvasTexture`, with a fallback colour if `document` does not exist.
- No `Math.random()`: use a seeded generator (`seed`) so the city is assembled the same way every time.
- A module does not import other modules.
- `dispose()` frees all geometries, materials and textures, except what `kit.painted(name, make)` made: that is painted once, shared by all modules and kept.
- A module that builds for longer than a few hundredths of a second also exports `function* build(THREE, options)`. It
  yields now and then and returns the module; the world runs it in short pieces while the dragon flies, and
  `createModule` runs it in one go (see `06-streets-and-houses`).

### Hollow buildings and soft things

- The world makes every module solid as seen from above. A building that can be entered returns `interior(x, z)`:
  `{ floor, ceiling }` in world heights where there is a room or a passage at that point, otherwise `null`. Where water
  stands inside, `floor` is its surface and `bed` the ground below it.
- Single pieces added with `kit.add` can burn, break and fall (see `ruins.js` in the [world README](../world/README.md)). A module must
  build the same pieces in the same order from the same `seed`, or the world cannot find its ruins again.
- Plants, cloth and other things a dragon can push through set `mesh.userData.soft = true`, so nothing lands on them.

### Shared tools

- `shared/kit.js` surfaces in real metres (`masonry`, `planks`, `roofing`), `shared/surface.js` weather, moss and the fine relief seen from close by.
- `createKit(THREE, id, { snow })` lays snow, 0 to 1, on every surface the kit makes.
- `../world/builder/` parts for castles and towns; see "The builder" in the [world README](../world/README.md).
- `shared/afloat.js` signs in ships (`signShips`), so that dragon fire can burn and sink them.
- `shared/near.js` parts that exist only round the camera; pass it `quality`.
- `shared/plants.js` trees (`createTrees`) and grass (`createMeadow`), `shared/sculpt.js` organic shapes. See "Plants and wind" in the [world README](../world/README.md).

## 3. Performance

Targets for the whole city on a laptop (a yardstick, not a guarantee): 60 fps, up to 2 million visible triangles, up to 300 draw calls. At `extreme` a street of the finished city draws about 8 million triangles in some 650 calls, which a recent graphics chip does in about 16 ms.

- Draw repeated objects with `InstancedMesh` or `BatchedMesh`.
- An `InstancedMesh` is frustum-culled only as a whole, so split it into 500 m tiles and call `computeBoundingSphere()` after `setMatrixAt`.
- Distant parts have simpler geometry (LOD per tile).
- The hosts use a plain depth buffer (a logarithmic one makes a frame about three times slower) and move the
  camera's near plane out with its height. Keep surfaces that lie on each other at least 0.25 m apart, or use
  `polygonOffset`.

## 4. Connecting with dragons

- `layout.json` → `cliffs` are bands where the rock is a model of its own; dragons may climb there.
- `layout.json` → `dragon_anchors` are spots for landing, perching and flight, with the largest wingspan that fits.
- A module that owns such a spot returns it in `anchors[id]` as a `THREE.Object3D`.
- A dragon is never scaled. If it does not fit, another spot is chosen.
