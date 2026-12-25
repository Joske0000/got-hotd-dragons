# Build Prompt za lokalni model — Rhaegal (*The Green Dragon*)

> **Ciljna datoteka:** `dragons/rhaegal/model.js`  
> **Zajednički ugovor:** `../../THREEJS_MODULE_CONTRACT.md`  
> **Podaci zmaja:** `./data.json`

Ovaj dokument je napisan tako da ga možeš **direktno kopirati lokalnom modelu** fazu po fazu. Nakon svake faze predaj generirani kod na kontrolu prije prelaska na sljedeću fazu.

---

## Kontekst i fiksne mjere (UVIJEK zalijepi uz svaku fazu)

```text
ROLE: Senior Three.js Procedural 3D Creature Engineer.
TASK: Build a self-contained, production-quality procedural Three.js ES module for the Game of Thrones / House of the Dragon wyvern "Rhaegal (The Green Dragon)" in file `dragons/rhaegal/model.js`.

STRICT RULES:
1. Export signature: `export function createDragon(THREE, options = {})`
   - NEVER import Three.js from a URL or npm inside this file; use the passed-in `THREE` argument.
   - Return `{ group, update, setPose, setFireBreath, getStats, dispose }`.
2. Coordinate system & exact scale (1 unit = 1 meter):
   - Total Length (nose to tail tip along Z): 36.0 m
   - Total Wingspan (left tip to right tip along X): 55.0 m (each wing = 27.5 m)
   - Standing Height (ground y=0 to crown/shoulder): 10.5 m
   - Skull Length: 3.6 m
   - Proportional Z breakdown: Skull ~3.6m | Neck ~7.92m | Torso ~9.36m | Tail ~15.48m
   - Facing +Z, tail towards -Z, standing feet resting cleanly on y = 0.
3. WYVERN ANATOMY ONLY:
   - Strictly 2 muscular hind legs + 2 forelimb bat-like wings with wing-claws.
   - NEVER add separate front arms/legs (no 6-limbed dragons!).
4. NO external assets:
   - Generate all scale/membrane bump & color detail procedurally via offscreen CanvasTexture (with safe fallback if `document` is undefined).
   - Keep total triangle count reasonable (target 8,000–25,000 triangles) and smooth shading via computed vertex normals.

EXACT VISUAL & ANATOMICAL SPEC FOR RHAEGAL:
- Skull Archetype: Classic Valyrian (Pixomondo GoT Blueprint)
- Body Build: Athletic, leaner than Drogon, classic agile GoT war-dragon frame.
- Head & Horns: Classic triangular GoT head with slightly finer swept-back dark bronze horns and sharp cheek spikes.
- Neck & Tail: Lean muscular green-scaled neck with bronze dorsal spines; agile spiked tail.
- Wings: Strong dark-green wings with warm translucent olive-gold membranes.
- Distinctive Traits: Emerald/jade coloration with bronze chest plates; ferocious aerial fighter at Winterfell against undead Viserion.
- Colors (HEX):
  * Primary Scales: #355E3B (Jade & Moss Forest Green)
  * Secondary Accents / Belly / Horns: #8B693B (Metallic Bronze & Warm Copper Underbelly)
  * Wing Membrane: #7D7035 (Earthy Yellow-Orange & Olive-Green)
  * Eyes (emissive): #D49B2A (Bright Bronze-Gold)
  * Fire Breath (emissive): #FF7700 (Vibrant orange-yellow fire shot with green-gold sparks)
- PBR Material Targets: roughness = 0.55, metalness = 0.22
- Realistic Wingbeat Frequency in Flight: ~0.96 Hz

DRAGON-SPECIFIC GEOMETRY REQUIREMENTS:
- Use the classic GoT Valyrian wyvern blueprint (~85% of Drogon's scale) with forest-jade green scales (`#355E3B`), metallic bronze belly plates (`#8B693B`), and olive-gold translucent wing membranes.
```

---

## FAZA 1 — Kostur, proporcije, trup, stražnje noge i rep

Kopiraj ovo lokalnom modelu za **prvi korak**:

```text
IMPLEMENT PHASE 1 of `dragons/rhaegal/model.js` for Rhaegal (36.0m long, 55.0m wingspan, 10.5m tall).

Build ONLY the clean modular skeleton and Phase 1 geometry inside `createDragon(THREE, options = {})`:
1. Root `group = new THREE.Group()` named "rhaegal_root", with organized sub-groups:
   - `bodyPivot`, `torsoGroup`, `pelvisGroup`, `leftLegPivot`, `rightLegPivot`, `tailRoot`
   - Empty placeholder pivots ready for later phases: `neckRoot`, `leftWingPivot`, `rightWingPivot`
2. Procedural base materials (temporary clean PBR materials using primary `#355E3B` and secondary `#8B693B`, roughness 0.55, metalness 0.22).
3. Sculpted Torso (~9.36m long):
   - Use tapered segmented spline/TubeGeometry or custom Lathe/lofted ribcage + muscular chest keel + armored belly plates along the underside.
   - Add a row of dorsal spine osteoderms/spikes along the back using `InstancedMesh` or merged cones.
4. Two Digitigrade Hind Legs (`leftLegPivot`, `rightLegPivot`):
   - Powerful thigh -> reverse knee -> shin -> ankle -> 3 forward talons + 1 rear dewclaw.
   - Position legs so the bottom of the talons touches `y = 0.0` accurately when standing in `idle` pose.
5. Articulated Multi-Segment Tail (~15.48m long):
   - Build 8–12 chained `THREE.Group` segments (`tailSegments[]`) tapering smoothly from pelvis to whip tip along `-Z`, with dorsal spikes along the top ridge.
6. Debug Scale Box (`options.debugBounds`):
   - When `options.debugBounds === true`, attach a subtle wireframe Box3 helper matching `[55.0, 10.5, 36.0]` centered on X/Z with bottom at `y = 0` so we can visually verify exact metric proportions.
7. Export stub `update(dt, state)`, `setPose(pose)`, `setFireBreath(active)`, `getStats()`, and working `dispose()`.

Output the complete runnable `dragons/rhaegal/model.js` for Phase 1. Do NOT omit code with comments like "// add more here".
```

> **Kontrolna točka 1 (pošalji meni na provjeru):** Provjeravam je li `export` točan, stoje li stopala na `y = 0`, odgovaraju li proporcije (`36.0m`), jesu li segmenti repa ispravno ugniježđeni za animaciju i ima li memory leakova.

---

## FAZA 2 — Vrat, lubanja (Classic Valyrian (Pixomondo GoT Blueprint)), čeljust, rogovi i oči

Nakon što prođe Faza 1, kopiraj ovo lokalnom modelu:

```text
UPGRADE `dragons/rhaegal/model.js` to PHASE 2 (keep all approved Phase 1 torso, legs, tail, and debugBounds intact).

Implement `neckRoot` and the complete head/skull of Rhaegal:
1. Articulated Neck (~7.92m long):
   - Build 5–8 chained `THREE.Group` segments (`neckSegments[]`) curving naturally forward (+Z) and slightly upward (+Y), with armored dorsal ridge plates and ventral throat scales.
2. Skull (`headGroup` attached to the last neck segment, total skull length ~3.6m):
   - Match the exact skull archetype: Classic Valyrian (Pixomondo GoT Blueprint).
   - Upper cranium, brow ridges, nostrils, sculpted snout, and sharp upper teeth.
   - Separate articulated lower jaw (`jawPivot`) with lower teeth and tongue so `jawPivot.rotation.x` opens the mouth cleanly up to 50 degrees without clipping.
   - Horns & crests: Classic triangular GoT head with slightly finer swept-back dark bronze horns and sharp cheek spikes.
   - Apply all Rhaegal-specific head/neck traits:
- Use the classic GoT Valyrian wyvern blueprint (~85% of Drogon's scale) with forest-jade green scales (`#355E3B`), metallic bronze belly plates (`#8B693B`), and olive-gold translucent wing membranes.
3. Eyes & Throat Fire Glow:
   - Two glowing eyes (`emissive: #D49B2A`) with slit pupils.
   - An inner throat `PointLight` + subtle emissive throat core (`#FF7700`, intensity 0 by default) that illuminates the inside of the jaws when roaring or breathing fire.

Output the full updated `dragons/rhaegal/model.js` (no placeholders).
```

> **Kontrolna točka 2 (pošalji meni na provjeru):** Provjeravam siluetu glave, zglob čeljusti (`jawPivot`), specifične rogove/detalje za Rhaegal i poziciju vrata u odnosu na trup.

---

## FAZA 3 — Krila (55.0 m raspon), kožne membrane i proceduralne PBR teksture

Nakon što prođe Faza 2, kopiraj ovo lokalnom modelu:

```text
UPGRADE `dragons/rhaegal/model.js` to PHASE 3 (keep all approved Phase 1 & Phase 2 code intact).

Implement the wings and procedural PBR scale/membrane textures for Rhaegal:
1. Procedural CanvasTexture Generator (`createScaleTextures(THREE)`):
   - Generate a reusable 512x512 procedural reptilian scale albedo + bump/roughness `CanvasTexture` in `#355E3B` / `#8B693B` (with subtle scale tiling and weathering).
   - Generate a 512x512 leathery veined wing-membrane `CanvasTexture` in `#7D7035` (using `DoubleSide`, slight translucency/emissive rim feel, roughness ~0.75).
   - Safely fall back to solid `MeshStandardMaterial` if `typeof document === 'undefined'`.
2. Articulated Wyvern Wings (`leftWingPivot`, `rightWingPivot`):
   - Total wingspan when spread horizontally = EXACTLY 55.0 m (27.5 m per wing from centerline to wingtip).
   - Structure per wing: muscular shoulder -> humerus -> elbow -> forearm -> wrist with curved wing-claw -> 4 elongated wing-finger bones fanning outward and backward.
   - Connect the finger bones and body flank with a custom curved `THREE.BufferGeometry` leathery membrane (with properly computed vertex normals and UVs) that attaches cleanly to the torso flank.
   - Apply all Rhaegal-specific wing details:
- Use the classic GoT Valyrian wyvern blueprint (~85% of Drogon's scale) with forest-jade green scales (`#355E3B`), metallic bronze belly plates (`#8B693B`), and olive-gold translucent wing membranes.
3. Wing Fold Support:
   - Store references to `shoulder`, `elbow`, `wrist` pivots on both wings so Phase 4 can fold wings neatly in `idle` pose and spread them to full 55.0m in `fly` pose.

Output the full updated `dragons/rhaegal/model.js`.
```

> **Kontrolna točka 3 (pošalji meni na provjeru):** Provjeravam točan raspon krila (`55.0 m`), orijentaciju normala na custom `BufferGeometry` membranama, spajanje krila na trup i `CanvasTexture` dispose logiku.

---

## FAZA 4 — Animacije (`idle`, `fly`, `roar`, `attack`), vatra i finalno čišćenje

Nakon što prođe Faza 3, kopiraj ovo lokalnom modelu:

```text
FINALIZE `dragons/rhaegal/model.js` with PHASE 4 (keep all approved Phase 1–3 geometry and materials intact).

Implement full procedural animation, fire breath, stats, and GPU cleanup:
1. `setPose(pose)` supporting `'idle' | 'fly' | 'roar' | 'attack'` with smooth interpolation (lerp) in `update(dt, state)`:
   - `'idle'`: Grounded (`y = 0`), wings partially folded, slow rhythmic chest breathing, gentle S-wave sway along `neckSegments` and `tailSegments`.
   - `'fly'`: Body pitched slightly forward, hind legs tucked backward, full 55.0m wingspan flapping realistically at ~0.96 Hz with secondary wrist/finger lag (outer wingtips trail slightly behind the shoulder stroke!), sinusoidal vertical bobbing.
   - `'roar'`: Neck arches high, wings flare wide for intimidation, `jawPivot` opens wide, throat glow ramps up, subtle head tremor.
   - `'attack'`: Aggressive forward lunge pose, `jawPivot` open, active fire breath emitter.
2. `setFireBreath(active)` & Volumetric-Style Fire Emitter:
   - Attach a procedural fire-breath system inside the mouth (`headGroup`) aimed along `+Z`: layered animated cone/ribbon meshes + lightweight pooled ember particles (`InstancedMesh` or `Points`) in `#FF7700` that expand, flicker, and fade forward when active.
   - Ramp throat `PointLight` intensity smoothly up/down.
3. `getStats()`:
   - Traverse `group` to compute actual triangle count and return `{ id: 'rhaegal', name: 'Rhaegal', length_m: 36.0, wingspan_m: 55.0, height_m: 10.5, triangleCount }`.
4. `dispose()`:
   - Traverse `group` and dispose ALL geometries, materials, and procedural `CanvasTexture` instances cleanly.

Output the complete, final, self-contained `dragons/rhaegal/model.js`.
```

---

## Brza QA checklista (za mene kad mi pošalješ kod na kontrolu)

- [ ] `export function createDragon(THREE, options = {})` bez hardcoded CDN importa
- [ ] Točna skala: duljina `36.0 m`, raspon krila `55.0 m`, visina `10.5 m`, stopala na `y = 0`, gleda prema `+Z`
- [ ] Stroga wyvern anatomija (2 stražnje noge + 2 krila, bez prednjih ruku)
- [ ] Svi specifični detalji za **Rhaegal** prisutni (Classic Valyrian (Pixomondo GoT Blueprint), boje `#355E3B` / `#7D7035` / `#FF7700`)
- [ ] Glatke `idle` / `fly` / `roar` / `attack` animacije bez pucanja zglobova
- [ ] `dispose()` uredno oslobađa sve geometrije, materijale i `CanvasTexture`
