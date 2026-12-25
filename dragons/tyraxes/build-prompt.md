# Build Prompt za lokalni model — Tyraxes (*Joffrey's Young Dragon*)

> **Ciljna datoteka:** `dragons/tyraxes/model.js`  
> **Zajednički ugovor:** `../../THREEJS_MODULE_CONTRACT.md`  
> **Podaci zmaja:** `./data.json`

Ovaj dokument je napisan tako da ga možeš **direktno kopirati lokalnom modelu** fazu po fazu. Nakon svake faze predaj generirani kod na kontrolu prije prelaska na sljedeću fazu.

---

## Kontekst i fiksne mjere (UVIJEK zalijepi uz svaku fazu)

```text
ROLE: Senior Three.js Procedural 3D Creature Engineer.
TASK: Build a self-contained, production-quality procedural Three.js ES module for the Game of Thrones / House of the Dragon wyvern "Tyraxes (Joffrey's Young Dragon)" in file `dragons/tyraxes/model.js`.

STRICT RULES:
1. Export signature: `export function createDragon(THREE, options = {})`
   - NEVER import Three.js from a URL or npm inside this file; use the passed-in `THREE` argument.
   - Return `{ group, update, setPose, setFireBreath, getStats, dispose }`.
2. Coordinate system & exact scale (1 unit = 1 meter):
   - Total Length (nose to tail tip along Z): 6.0 m
   - Total Wingspan (left tip to right tip along X): 10.0 m (each wing = 5.0 m)
   - Standing Height (ground y=0 to crown/shoulder): 1.8 m
   - Skull Length: 0.65 m
   - Proportional Z breakdown: Skull ~0.65m | Neck ~1.32m | Torso ~1.56m | Tail ~2.58m
   - Facing +Z, tail towards -Z, standing feet resting cleanly on y = 0.
3. WYVERN ANATOMY ONLY:
   - Strictly 2 muscular hind legs + 2 forelimb bat-like wings with wing-claws.
   - NEVER add separate front arms/legs (no 6-limbed dragons!).
4. NO external assets:
   - Generate all scale/membrane bump & color detail procedurally via offscreen CanvasTexture (with safe fallback if `document` is undefined).
   - Keep total triangle count reasonable (target 8,000–25,000 triangles) and smooth shading via computed vertex normals.

EXACT VISUAL & ANATOMICAL SPEC FOR TYRAXES:
- Skull Archetype: Dinosaur / Juvenile
- Body Build: Small, compact juvenile dragon roughly the size of a large pony/elk with proportionately large wings.
- Head & Horns: Small nubby horns, large expressive juvenile eyes, short snappy snout.
- Neck & Tail: Thin energetic neck and tail.
- Wings: Delicate juvenile wings capable of short flights.
- Distinctive Traits: Young, fiercely protective of Joffrey, still years away from war-readiness.
- Colors (HEX):
  * Primary Scales: #3A453B (Dark Olive-Charcoal & Muted Forest Green)
  * Secondary Accents / Belly / Horns: #5C474B (Muted Plum-Brown & Dark Bronze)
  * Wing Membrane: #453E3C (Dusky Slate-Brown)
  * Eyes (emissive): #E09B2D (Bright Amber)
  * Fire Breath (emissive): #FF7A1A (Short hot orange bursts)
- PBR Material Targets: roughness = 0.6, metalness = 0.1
- Realistic Wingbeat Frequency in Flight: ~2.2 Hz

DRAGON-SPECIFIC GEOMETRY REQUIREMENTS:
- Build a small, pony-sized juvenile dragon (6m length) in dark olive-charcoal (`#3A453B`) with muted plum-bronze accents (`#5C474B`), proportionally larger juvenile head/eyes, and stubby budding horns.
```

---

## FAZA 1 — Kostur, proporcije, trup, stražnje noge i rep

Kopiraj ovo lokalnom modelu za **prvi korak**:

```text
IMPLEMENT PHASE 1 of `dragons/tyraxes/model.js` for Tyraxes (6.0m long, 10.0m wingspan, 1.8m tall).

Build ONLY the clean modular skeleton and Phase 1 geometry inside `createDragon(THREE, options = {})`:
1. Root `group = new THREE.Group()` named "tyraxes_root", with organized sub-groups:
   - `bodyPivot`, `torsoGroup`, `pelvisGroup`, `leftLegPivot`, `rightLegPivot`, `tailRoot`
   - Empty placeholder pivots ready for later phases: `neckRoot`, `leftWingPivot`, `rightWingPivot`
2. Procedural base materials (temporary clean PBR materials using primary `#3A453B` and secondary `#5C474B`, roughness 0.6, metalness 0.1).
3. Sculpted Torso (~1.56m long):
   - Use tapered segmented spline/TubeGeometry or custom Lathe/lofted ribcage + muscular chest keel + armored belly plates along the underside.
   - Add a row of dorsal spine osteoderms/spikes along the back using `InstancedMesh` or merged cones.
4. Two Digitigrade Hind Legs (`leftLegPivot`, `rightLegPivot`):
   - Powerful thigh -> reverse knee -> shin -> ankle -> 3 forward talons + 1 rear dewclaw.
   - Position legs so the bottom of the talons touches `y = 0.0` accurately when standing in `idle` pose.
5. Articulated Multi-Segment Tail (~2.58m long):
   - Build 8–12 chained `THREE.Group` segments (`tailSegments[]`) tapering smoothly from pelvis to whip tip along `-Z`, with dorsal spikes along the top ridge.
6. Debug Scale Box (`options.debugBounds`):
   - When `options.debugBounds === true`, attach a subtle wireframe Box3 helper matching `[10.0, 1.8, 6.0]` centered on X/Z with bottom at `y = 0` so we can visually verify exact metric proportions.
7. Export stub `update(dt, state)`, `setPose(pose)`, `setFireBreath(active)`, `getStats()`, and working `dispose()`.

Output the complete runnable `dragons/tyraxes/model.js` for Phase 1. Do NOT omit code with comments like "// add more here".
```

> **Kontrolna točka 1 (pošalji meni na provjeru):** Provjeravam je li `export` točan, stoje li stopala na `y = 0`, odgovaraju li proporcije (`6.0m`), jesu li segmenti repa ispravno ugniježđeni za animaciju i ima li memory leakova.

---

## FAZA 2 — Vrat, lubanja (Dinosaur / Juvenile), čeljust, rogovi i oči

Nakon što prođe Faza 1, kopiraj ovo lokalnom modelu:

```text
UPGRADE `dragons/tyraxes/model.js` to PHASE 2 (keep all approved Phase 1 torso, legs, tail, and debugBounds intact).

Implement `neckRoot` and the complete head/skull of Tyraxes:
1. Articulated Neck (~1.32m long):
   - Build 5–8 chained `THREE.Group` segments (`neckSegments[]`) curving naturally forward (+Z) and slightly upward (+Y), with armored dorsal ridge plates and ventral throat scales.
2. Skull (`headGroup` attached to the last neck segment, total skull length ~0.65m):
   - Match the exact skull archetype: Dinosaur / Juvenile.
   - Upper cranium, brow ridges, nostrils, sculpted snout, and sharp upper teeth.
   - Separate articulated lower jaw (`jawPivot`) with lower teeth and tongue so `jawPivot.rotation.x` opens the mouth cleanly up to 50 degrees without clipping.
   - Horns & crests: Small nubby horns, large expressive juvenile eyes, short snappy snout.
   - Apply all Tyraxes-specific head/neck traits:
- Build a small, pony-sized juvenile dragon (6m length) in dark olive-charcoal (`#3A453B`) with muted plum-bronze accents (`#5C474B`), proportionally larger juvenile head/eyes, and stubby budding horns.
3. Eyes & Throat Fire Glow:
   - Two glowing eyes (`emissive: #E09B2D`) with slit pupils.
   - An inner throat `PointLight` + subtle emissive throat core (`#FF7A1A`, intensity 0 by default) that illuminates the inside of the jaws when roaring or breathing fire.

Output the full updated `dragons/tyraxes/model.js` (no placeholders).
```

> **Kontrolna točka 2 (pošalji meni na provjeru):** Provjeravam siluetu glave, zglob čeljusti (`jawPivot`), specifične rogove/detalje za Tyraxes i poziciju vrata u odnosu na trup.

---

## FAZA 3 — Krila (10.0 m raspon), kožne membrane i proceduralne PBR teksture

Nakon što prođe Faza 2, kopiraj ovo lokalnom modelu:

```text
UPGRADE `dragons/tyraxes/model.js` to PHASE 3 (keep all approved Phase 1 & Phase 2 code intact).

Implement the wings and procedural PBR scale/membrane textures for Tyraxes:
1. Procedural CanvasTexture Generator (`createScaleTextures(THREE)`):
   - Generate a reusable 512x512 procedural reptilian scale albedo + bump/roughness `CanvasTexture` in `#3A453B` / `#5C474B` (with subtle scale tiling and weathering).
   - Generate a 512x512 leathery veined wing-membrane `CanvasTexture` in `#453E3C` (using `DoubleSide`, slight translucency/emissive rim feel, roughness ~0.75).
   - Safely fall back to solid `MeshStandardMaterial` if `typeof document === 'undefined'`.
2. Articulated Wyvern Wings (`leftWingPivot`, `rightWingPivot`):
   - Total wingspan when spread horizontally = EXACTLY 10.0 m (5.0 m per wing from centerline to wingtip).
   - Structure per wing: muscular shoulder -> humerus -> elbow -> forearm -> wrist with curved wing-claw -> 4 elongated wing-finger bones fanning outward and backward.
   - Connect the finger bones and body flank with a custom curved `THREE.BufferGeometry` leathery membrane (with properly computed vertex normals and UVs) that attaches cleanly to the torso flank.
   - Apply all Tyraxes-specific wing details:
- Build a small, pony-sized juvenile dragon (6m length) in dark olive-charcoal (`#3A453B`) with muted plum-bronze accents (`#5C474B`), proportionally larger juvenile head/eyes, and stubby budding horns.
3. Wing Fold Support:
   - Store references to `shoulder`, `elbow`, `wrist` pivots on both wings so Phase 4 can fold wings neatly in `idle` pose and spread them to full 10.0m in `fly` pose.

Output the full updated `dragons/tyraxes/model.js`.
```

> **Kontrolna točka 3 (pošalji meni na provjeru):** Provjeravam točan raspon krila (`10.0 m`), orijentaciju normala na custom `BufferGeometry` membranama, spajanje krila na trup i `CanvasTexture` dispose logiku.

---

## FAZA 4 — Animacije (`idle`, `fly`, `roar`, `attack`), vatra i finalno čišćenje

Nakon što prođe Faza 3, kopiraj ovo lokalnom modelu:

```text
FINALIZE `dragons/tyraxes/model.js` with PHASE 4 (keep all approved Phase 1–3 geometry and materials intact).

Implement full procedural animation, fire breath, stats, and GPU cleanup:
1. `setPose(pose)` supporting `'idle' | 'fly' | 'roar' | 'attack'` with smooth interpolation (lerp) in `update(dt, state)`:
   - `'idle'`: Grounded (`y = 0`), wings partially folded, slow rhythmic chest breathing, gentle S-wave sway along `neckSegments` and `tailSegments`.
   - `'fly'`: Body pitched slightly forward, hind legs tucked backward, full 10.0m wingspan flapping realistically at ~2.2 Hz with secondary wrist/finger lag (outer wingtips trail slightly behind the shoulder stroke!), sinusoidal vertical bobbing.
   - `'roar'`: Neck arches high, wings flare wide for intimidation, `jawPivot` opens wide, throat glow ramps up, subtle head tremor.
   - `'attack'`: Aggressive forward lunge pose, `jawPivot` open, active fire breath emitter.
2. `setFireBreath(active)` & Volumetric-Style Fire Emitter:
   - Attach a procedural fire-breath system inside the mouth (`headGroup`) aimed along `+Z`: layered animated cone/ribbon meshes + lightweight pooled ember particles (`InstancedMesh` or `Points`) in `#FF7A1A` that expand, flicker, and fade forward when active.
   - Ramp throat `PointLight` intensity smoothly up/down.
3. `getStats()`:
   - Traverse `group` to compute actual triangle count and return `{ id: 'tyraxes', name: 'Tyraxes', length_m: 6.0, wingspan_m: 10.0, height_m: 1.8, triangleCount }`.
4. `dispose()`:
   - Traverse `group` and dispose ALL geometries, materials, and procedural `CanvasTexture` instances cleanly.

Output the complete, final, self-contained `dragons/tyraxes/model.js`.
```

---

## Brza QA checklista (za mene kad mi pošalješ kod na kontrolu)

- [ ] `export function createDragon(THREE, options = {})` bez hardcoded CDN importa
- [ ] Točna skala: duljina `6.0 m`, raspon krila `10.0 m`, visina `1.8 m`, stopala na `y = 0`, gleda prema `+Z`
- [ ] Stroga wyvern anatomija (2 stražnje noge + 2 krila, bez prednjih ruku)
- [ ] Svi specifični detalji za **Tyraxes** prisutni (Dinosaur / Juvenile, boje `#3A453B` / `#453E3C` / `#FF7A1A`)
- [ ] Glatke `idle` / `fly` / `roar` / `attack` animacije bez pucanja zglobova
- [ ] `dispose()` uredno oslobađa sve geometrije, materijale i `CanvasTexture`
