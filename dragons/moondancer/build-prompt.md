# Build Prompt za lokalni model — Moondancer (*The Slender Swift*)

> **Ciljna datoteka:** `dragons/moondancer/model.js`  
> **Zajednički ugovor:** `../../THREEJS_MODULE_CONTRACT.md`  
> **Podaci zmaja:** `./data.json`

Ovaj dokument je napisan tako da ga možeš **direktno kopirati lokalnom modelu** fazu po fazu. Nakon svake faze predaj generirani kod na kontrolu prije prelaska na sljedeću fazu.

---

## Kontekst i fiksne mjere (UVIJEK zalijepi uz svaku fazu)

```text
ROLE: Senior Three.js Procedural 3D Creature Engineer.
TASK: Build a self-contained, production-quality procedural Three.js ES module for the Game of Thrones / House of the Dragon wyvern "Moondancer (The Slender Swift)" in file `dragons/moondancer/model.js`.

STRICT RULES:
1. Export signature: `export function createDragon(THREE, options = {})`
   - NEVER import Three.js from a URL or npm inside this file; use the passed-in `THREE` argument.
   - Return `{ group, update, setPose, setFireBreath, getStats, dispose }`.
2. Coordinate system & exact scale (1 unit = 1 meter):
   - Total Length (nose to tail tip along Z): 14.5 m
   - Total Wingspan (left tip to right tip along X): 24.0 m (each wing = 12.0 m)
   - Standing Height (ground y=0 to crown/shoulder): 4.0 m
   - Skull Length: 1.5 m
   - Proportional Z breakdown: Skull ~1.5m | Neck ~3.19m | Torso ~3.77m | Tail ~6.24m
   - Facing +Z, tail towards -Z, standing feet resting cleanly on y = 0.
3. WYVERN ANATOMY ONLY:
   - Strictly 2 muscular hind legs + 2 forelimb bat-like wings with wing-claws.
   - NEVER add separate front arms/legs (no 6-limbed dragons!).
4. NO external assets:
   - Generate all scale/membrane bump & color detail procedurally via offscreen CanvasTexture (with safe fallback if `document` is undefined).
   - Keep total triangle count reasonable (target 8,000–25,000 triangles) and smooth shading via computed vertex normals.

EXACT VISUAL & ANATOMICAL SPEC FOR MOONDANCER:
- Skull Archetype: Canine / Razor-Sleek
- Body Build: Ultra-lean, lithe, falcon-like juvenile body; distinctive subtle dark striping along her pale green hide.
- Head & Horns: Sharp, crested canine-like head with a striking pale pearlescent mohawk-like dorsal crest.
- Neck & Tail: Thin, whip-like neck and tail built for extreme banking turns.
- Wings: Pointed, high-speed falcon-like wings ideal for treetop-level pursuit.
- Distinctive Traits: Iconic pale green striped scales + pearl crest; dives like a peregrine falcon (seen chasing Criston Cole's column in S2).
- Colors (HEX):
  * Primary Scales: #6BA375 (Pale Mint-Emerald Green with Dark Stripes)
  * Secondary Accents / Belly / Horns: #E3E6DC (Pearlescent Ivory Horns, Crest & Belly)
  * Wing Membrane: #85B88E (Pale Translucent Jade-Green)
  * Eyes (emissive): #C8E040 (Sharp Bright Green-Gold)
  * Fire Breath (emissive): #FF801A (Bright sharp orange-yellow)
- PBR Material Targets: roughness = 0.45, metalness = 0.18
- Realistic Wingbeat Frequency in Flight: ~2.2 Hz

DRAGON-SPECIFIC GEOMETRY REQUIREMENTS:
- CRITICAL SIGNATURE: Ultra-lean, falcon-like juvenile scout (14.5m) with pale mint-green scales (`#6BA375`), subtle darker stripes on the procedural canvas texture, and a striking pearlescent ivory mohawk-like dorsal crest (`#E3E6DC`).
- Use fast, nimble wingbeat speed (`~1.25 Hz`) in `fly` pose.
```

---

## FAZA 1 — Kostur, proporcije, trup, stražnje noge i rep

Kopiraj ovo lokalnom modelu za **prvi korak**:

```text
IMPLEMENT PHASE 1 of `dragons/moondancer/model.js` for Moondancer (14.5m long, 24.0m wingspan, 4.0m tall).

Build ONLY the clean modular skeleton and Phase 1 geometry inside `createDragon(THREE, options = {})`:
1. Root `group = new THREE.Group()` named "moondancer_root", with organized sub-groups:
   - `bodyPivot`, `torsoGroup`, `pelvisGroup`, `leftLegPivot`, `rightLegPivot`, `tailRoot`
   - Empty placeholder pivots ready for later phases: `neckRoot`, `leftWingPivot`, `rightWingPivot`
2. Procedural base materials (temporary clean PBR materials using primary `#6BA375` and secondary `#E3E6DC`, roughness 0.45, metalness 0.18).
3. Sculpted Torso (~3.77m long):
   - Use tapered segmented spline/TubeGeometry or custom Lathe/lofted ribcage + muscular chest keel + armored belly plates along the underside.
   - Add a row of dorsal spine osteoderms/spikes along the back using `InstancedMesh` or merged cones.
4. Two Digitigrade Hind Legs (`leftLegPivot`, `rightLegPivot`):
   - Powerful thigh -> reverse knee -> shin -> ankle -> 3 forward talons + 1 rear dewclaw.
   - Position legs so the bottom of the talons touches `y = 0.0` accurately when standing in `idle` pose.
5. Articulated Multi-Segment Tail (~6.24m long):
   - Build 8–12 chained `THREE.Group` segments (`tailSegments[]`) tapering smoothly from pelvis to whip tip along `-Z`, with dorsal spikes along the top ridge.
6. Debug Scale Box (`options.debugBounds`):
   - When `options.debugBounds === true`, attach a subtle wireframe Box3 helper matching `[24.0, 4.0, 14.5]` centered on X/Z with bottom at `y = 0` so we can visually verify exact metric proportions.
7. Export stub `update(dt, state)`, `setPose(pose)`, `setFireBreath(active)`, `getStats()`, and working `dispose()`.

Output the complete runnable `dragons/moondancer/model.js` for Phase 1. Do NOT omit code with comments like "// add more here".
```

> **Kontrolna točka 1 (pošalji meni na provjeru):** Provjeravam je li `export` točan, stoje li stopala na `y = 0`, odgovaraju li proporcije (`14.5m`), jesu li segmenti repa ispravno ugniježđeni za animaciju i ima li memory leakova.

---

## FAZA 2 — Vrat, lubanja (Canine / Razor-Sleek), čeljust, rogovi i oči

Nakon što prođe Faza 1, kopiraj ovo lokalnom modelu:

```text
UPGRADE `dragons/moondancer/model.js` to PHASE 2 (keep all approved Phase 1 torso, legs, tail, and debugBounds intact).

Implement `neckRoot` and the complete head/skull of Moondancer:
1. Articulated Neck (~3.19m long):
   - Build 5–8 chained `THREE.Group` segments (`neckSegments[]`) curving naturally forward (+Z) and slightly upward (+Y), with armored dorsal ridge plates and ventral throat scales.
2. Skull (`headGroup` attached to the last neck segment, total skull length ~1.5m):
   - Match the exact skull archetype: Canine / Razor-Sleek.
   - Upper cranium, brow ridges, nostrils, sculpted snout, and sharp upper teeth.
   - Separate articulated lower jaw (`jawPivot`) with lower teeth and tongue so `jawPivot.rotation.x` opens the mouth cleanly up to 50 degrees without clipping.
   - Horns & crests: Sharp, crested canine-like head with a striking pale pearlescent mohawk-like dorsal crest.
   - Apply all Moondancer-specific head/neck traits:
- CRITICAL SIGNATURE: Ultra-lean, falcon-like juvenile scout (14.5m) with pale mint-green scales (`#6BA375`), subtle darker stripes on the procedural canvas texture, and a striking pearlescent ivory mohawk-like dorsal crest (`#E3E6DC`).
- Use fast, nimble wingbeat speed (`~1.25 Hz`) in `fly` pose.
3. Eyes & Throat Fire Glow:
   - Two glowing eyes (`emissive: #C8E040`) with slit pupils.
   - An inner throat `PointLight` + subtle emissive throat core (`#FF801A`, intensity 0 by default) that illuminates the inside of the jaws when roaring or breathing fire.

Output the full updated `dragons/moondancer/model.js` (no placeholders).
```

> **Kontrolna točka 2 (pošalji meni na provjeru):** Provjeravam siluetu glave, zglob čeljusti (`jawPivot`), specifične rogove/detalje za Moondancer i poziciju vrata u odnosu na trup.

---

## FAZA 3 — Krila (24.0 m raspon), kožne membrane i proceduralne PBR teksture

Nakon što prođe Faza 2, kopiraj ovo lokalnom modelu:

```text
UPGRADE `dragons/moondancer/model.js` to PHASE 3 (keep all approved Phase 1 & Phase 2 code intact).

Implement the wings and procedural PBR scale/membrane textures for Moondancer:
1. Procedural CanvasTexture Generator (`createScaleTextures(THREE)`):
   - Generate a reusable 512x512 procedural reptilian scale albedo + bump/roughness `CanvasTexture` in `#6BA375` / `#E3E6DC` (with subtle scale tiling and weathering).
   - Generate a 512x512 leathery veined wing-membrane `CanvasTexture` in `#85B88E` (using `DoubleSide`, slight translucency/emissive rim feel, roughness ~0.75).
   - Safely fall back to solid `MeshStandardMaterial` if `typeof document === 'undefined'`.
2. Articulated Wyvern Wings (`leftWingPivot`, `rightWingPivot`):
   - Total wingspan when spread horizontally = EXACTLY 24.0 m (12.0 m per wing from centerline to wingtip).
   - Structure per wing: muscular shoulder -> humerus -> elbow -> forearm -> wrist with curved wing-claw -> 4 elongated wing-finger bones fanning outward and backward.
   - Connect the finger bones and body flank with a custom curved `THREE.BufferGeometry` leathery membrane (with properly computed vertex normals and UVs) that attaches cleanly to the torso flank.
   - Apply all Moondancer-specific wing details:
- CRITICAL SIGNATURE: Ultra-lean, falcon-like juvenile scout (14.5m) with pale mint-green scales (`#6BA375`), subtle darker stripes on the procedural canvas texture, and a striking pearlescent ivory mohawk-like dorsal crest (`#E3E6DC`).
- Use fast, nimble wingbeat speed (`~1.25 Hz`) in `fly` pose.
3. Wing Fold Support:
   - Store references to `shoulder`, `elbow`, `wrist` pivots on both wings so Phase 4 can fold wings neatly in `idle` pose and spread them to full 24.0m in `fly` pose.

Output the full updated `dragons/moondancer/model.js`.
```

> **Kontrolna točka 3 (pošalji meni na provjeru):** Provjeravam točan raspon krila (`24.0 m`), orijentaciju normala na custom `BufferGeometry` membranama, spajanje krila na trup i `CanvasTexture` dispose logiku.

---

## FAZA 4 — Animacije (`idle`, `fly`, `roar`, `attack`), vatra i finalno čišćenje

Nakon što prođe Faza 3, kopiraj ovo lokalnom modelu:

```text
FINALIZE `dragons/moondancer/model.js` with PHASE 4 (keep all approved Phase 1–3 geometry and materials intact).

Implement full procedural animation, fire breath, stats, and GPU cleanup:
1. `setPose(pose)` supporting `'idle' | 'fly' | 'roar' | 'attack'` with smooth interpolation (lerp) in `update(dt, state)`:
   - `'idle'`: Grounded (`y = 0`), wings partially folded, slow rhythmic chest breathing, gentle S-wave sway along `neckSegments` and `tailSegments`.
   - `'fly'`: Body pitched slightly forward, hind legs tucked backward, full 24.0m wingspan flapping realistically at ~2.2 Hz with secondary wrist/finger lag (outer wingtips trail slightly behind the shoulder stroke!), sinusoidal vertical bobbing.
   - `'roar'`: Neck arches high, wings flare wide for intimidation, `jawPivot` opens wide, throat glow ramps up, subtle head tremor.
   - `'attack'`: Aggressive forward lunge pose, `jawPivot` open, active fire breath emitter.
2. `setFireBreath(active)` & Volumetric-Style Fire Emitter:
   - Attach a procedural fire-breath system inside the mouth (`headGroup`) aimed along `+Z`: layered animated cone/ribbon meshes + lightweight pooled ember particles (`InstancedMesh` or `Points`) in `#FF801A` that expand, flicker, and fade forward when active.
   - Ramp throat `PointLight` intensity smoothly up/down.
3. `getStats()`:
   - Traverse `group` to compute actual triangle count and return `{ id: 'moondancer', name: 'Moondancer', length_m: 14.5, wingspan_m: 24.0, height_m: 4.0, triangleCount }`.
4. `dispose()`:
   - Traverse `group` and dispose ALL geometries, materials, and procedural `CanvasTexture` instances cleanly.

Output the complete, final, self-contained `dragons/moondancer/model.js`.
```

---

## Brza QA checklista (za mene kad mi pošalješ kod na kontrolu)

- [ ] `export function createDragon(THREE, options = {})` bez hardcoded CDN importa
- [ ] Točna skala: duljina `14.5 m`, raspon krila `24.0 m`, visina `4.0 m`, stopala na `y = 0`, gleda prema `+Z`
- [ ] Stroga wyvern anatomija (2 stražnje noge + 2 krila, bez prednjih ruku)
- [ ] Svi specifični detalji za **Moondancer** prisutni (Canine / Razor-Sleek, boje `#6BA375` / `#85B88E` / `#FF801A`)
- [ ] Glatke `idle` / `fly` / `roar` / `attack` animacije bez pucanja zglobova
- [ ] `dispose()` uredno oslobađa sve geometrije, materijale i `CanvasTexture`
