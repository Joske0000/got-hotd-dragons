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
 * @param {'low'|'medium'|'high'} [options.quality='medium']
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
- `dispose()` frees all geometries, materials and textures.

## 3. Performance

Targets for the whole city on a laptop (a yardstick, not a guarantee): 60 fps, up to 2 million visible triangles, up to 300 draw calls.

- Draw repeated objects with `InstancedMesh` or `BatchedMesh`.
- An `InstancedMesh` is frustum-culled only as a whole, so split it into 500 m tiles and call `computeBoundingSphere()` after `setMatrixAt`.
- Distant parts have simpler geometry (LOD per tile).
- The viewer uses `logarithmicDepthBuffer: true`; custom shaders must support it, so use standard materials.

## 4. Connecting with dragons

- `layout.json` → `dragon_anchors` are spots for landing, perching and flight, with the largest wingspan that fits.
- A module that owns such a spot returns it in `anchors[id]` as a `THREE.Object3D`.
- A dragon is never scaled. If it does not fit, another spot is chosen.
