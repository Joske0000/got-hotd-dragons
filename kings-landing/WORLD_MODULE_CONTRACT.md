# King's Landing — tehnički ugovor za sve module

Zalijepi ovaj dokument i `layout.json` modelu koji gradi bilo koji dio grada.
Vrijedi uz [ugovor za zmajeve](../THREEJS_MODULE_CONTRACT.md): isto mjerilo (`1 unit = 1 m`), ista pravila bez vanjskih datoteka.

## 1. Potpis modula

Svaki modul živi u `kings-landing/<nn-ime>/model.js`:

```js
/**
 * @param {typeof import('three')} THREE - proslijeđena izvana, NE importirati
 * @param {Object} options
 * @param {Object} options.layout - parsirani kings-landing/layout.json (obavezno)
 * @param {Object} options.terrain - { getHeight(x,z), isWater(x,z) } iz shared/terrain-math.js (obavezno)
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

## 2. Pravila

- `+X` istok, `-Z` sjever, `+Y` gore, `y = 0` razina vode. `group` ostaje na `(0,0,0)`; sve je u koordinatama svijeta.
- Visina tla dolazi **samo** iz `options.terrain.getHeight(x, z)`. Nijedan modul nema svoju formulu.
- Položaji i tlocrti dolaze iz `layout.json`, ne upisuju se ručno u kod.
- Bez mrežnih poziva, `.png/.jpg/.glb` datoteka i CDN importa. Teksture samo preko `CanvasTexture`, s rezervnom bojom ako `document` ne postoji.
- Bez `Math.random()`: koristi generator sa sjemenom (`seed`), da se grad svaki put jednako složi.
- Modul ne importira druge module.
- `dispose()` oslobađa sve geometrije, materijale i teksture.

## 3. Performanse

Ciljevi za cijeli grad na laptopu (mjerilo za kontrolu, ne jamstvo): 60 fps, do 2 milijuna vidljivih trokuta, do 300 poziva crtanja.

- Ponavljajuće objekte crtaj preko `InstancedMesh` ili `BatchedMesh`.
- `InstancedMesh` se odbacuje iz kadra samo kao cjelina, zato ga dijeli na pločice od 500 m i nakon `setMatrixAt` pozovi `computeBoundingSphere()`.
- Udaljeni dijelovi imaju jednostavniju geometriju (LOD po pločici).
- Viewer koristi `logarithmicDepthBuffer: true`; vlastiti shaderi to moraju podržati, pa koristi standardne materijale.

## 4. Spajanje sa zmajevima

- `layout.json` → `dragon_anchors` su točke za slijetanje, sjedenje i let, s najvećim rasponom krila koji stane.
- Modul koji ima takvu točku vraća je u `anchors[id]` kao `THREE.Object3D`.
- Zmaj se nikad ne skalira. Ako ne stane, bira se druga točka.
