# Build prompt for a local model — Silverwing (*The Silver Queen's Mount*)

> **Ciljna datoteka:** `dragons/silverwing/model.js`  
> **Shared contract:** `../../THREEJS_MODULE_CONTRACT.md`  
> **Dragon data:** `./data.json`

This document is written so that you can **copy it straight to a local model** phase by phase. After each phase hand in the generated code for review before moving on to the next one.

---

## Context and fixed measurements (ALWAYS paste with every phase)

```text
ROLE: Senior Three.js Procedural 3D Creature Engineer.
TASK: Build a self-contained, production-quality procedural Three.js ES module for the Game of Thrones / House of the Dragon wyvern "Silverwing (The Silver Queen's Mount)" in file `dragons/silverwing/model.js`.

STRICT RULES:
1. Export signature: `export function createDragon(THREE, options = {})`
   - NEVER import Three.js from a URL or npm inside this file; use the passed-in `THREE` argument.
   - Return `{ group, update, setPose, setFireBreath, getStats, dispose }`.
2. Coordinate system & exact scale (1 unit = 1 meter):
   - Total Length (nose to tail tip along Z): 68.0 m
   - Total Wingspan (left tip to right tip along X): 115.0 m (each wing = 57.5 m)
   - Standing Height (ground y=0 to crown/shoulder): 18.5 m
   - Skull Length: 6.0 m
   - Proportional Z breakdown: Skull ~6.0m | Neck ~14.96m | Torso ~17.68m | Tail ~29.24m
   - Facing +Z, tail towards -Z, standing feet resting cleanly on y = 0.
3. WYVERN ANATOMY ONLY:
   - Strictly 2 muscular hind legs + 2 forelimb bat-like wings with wing-claws.
   - NEVER add separate front arms/legs (no 6-limbed dragons!).
4. NO external assets:
   - Generate all scale/membrane bump & color detail procedurally via offscreen CanvasTexture (with safe fallback if `document` is undefined).
   - Keep total triangle count reasonable (target 8,000–25,000 triangles) and smooth shading via computed vertex normals.

EXACT VISUAL & ANATOMICAL SPEC FOR SILVERWING:
- Skull Archetype: Dinosaur / Sleek Armored
- Body Build: Large, graceful yet immensely powerful ancient dragon; cleaner, more aerodynamic silhouette than Vhagar.
- Head & Horns: Regal horned head with smooth silver-plated snout, sweeping symmetrical horns, and expressive intelligent eyes.
- Neck & Tail: Long, elegant, muscular neck; gracefully tapering spiked tail.
- Wings: Huge silver-toned wings that catch sunlight like polished steel in flight.
- Distinctive Traits: Docile, curious demeanor toward riders; luminous silvery sheen contrasting sharply with Vermithor's bronze.
- Colors (HEX):
  * Primary Scales: #B4BCC4 (Iridescent Pale Silver-Gray)
  * Secondary Accents / Belly / Horns: #D8DFE6 (Cool Pewter & Frosted Pearl)
  * Wing Membrane: #9EA7B0 (Translucent Pale Silver-White)
  * Eyes (emissive): #D4C68E (Bright Pale Silver-Amber)
  * Fire Breath (emissive): #FFB347 (Brilliant white-gold core with bright orange edges)
- PBR Material Targets: roughness = 0.42, metalness = 0.45
- Realistic Wingbeat Frequency in Flight: ~0.46 Hz

DRAGON-SPECIFIC GEOMETRY REQUIREMENTS:
- Build a sleek, luminous ancient dragon with polished silver-pewter scales (`#B4BCC4`, `metalness: 0.45`, `roughness: 0.42`) and symmetrical sweeping horns.
- Give her clean, intact, wide aerodynamic wings with pale translucent silver-white membranes (`#9EA7B0`).
```

---

## PHASE 1 — Skeleton, proportions, torso, hind legs and tail

Copy this to the local model for the **first step**:

```text
IMPLEMENT PHASE 1 of `dragons/silverwing/model.js` for Silverwing (68.0m long, 115.0m wingspan, 18.5m tall).

Build ONLY the clean modular skeleton and Phase 1 geometry inside `createDragon(THREE, options = {})`:
1. Root `group = new THREE.Group()` named "silverwing_root", with organized sub-groups:
   - `bodyPivot`, `torsoGroup`, `pelvisGroup`, `leftLegPivot`, `rightLegPivot`, `tailRoot`
   - Empty placeholder pivots ready for later phases: `neckRoot`, `leftWingPivot`, `rightWingPivot`
2. Procedural base materials (temporary clean PBR materials using primary `#B4BCC4` and secondary `#D8DFE6`, roughness 0.42, metalness 0.45).
3. Sculpted Torso (~17.68m long):
   - Use tapered segmented spline/TubeGeometry or custom Lathe/lofted ribcage + muscular chest keel + armored belly plates along the underside.
   - Add a row of dorsal spine osteoderms/spikes along the back using `InstancedMesh` or merged cones.
4. Two Digitigrade Hind Legs (`leftLegPivot`, `rightLegPivot`):
   - Powerful thigh -> reverse knee -> shin -> ankle -> 3 forward talons + 1 rear dewclaw.
   - Position legs so the bottom of the talons touches `y = 0.0` accurately when standing in `idle` pose.
5. Articulated Multi-Segment Tail (~29.24m long):
   - Build 8–12 chained `THREE.Group` segments (`tailSegments[]`) tapering smoothly from pelvis to whip tip along `-Z`, with dorsal spikes along the top ridge.
6. Debug Scale Box (`options.debugBounds`):
   - When `options.debugBounds === true`, attach a subtle wireframe Box3 helper matching `[115.0, 18.5, 68.0]` centered on X/Z with bottom at `y = 0` so we can visually verify exact metric proportions.
7. Export stub `update(dt, state)`, `setPose(pose)`, `setFireBreath(active)`, `getStats()`, and working `dispose()`.

Output the complete runnable `dragons/silverwing/model.js` for Phase 1. Do NOT omit code with comments like "// add more here".
```

> **Checkpoint 1 (send to me for review):** I check that `export` is correct, that the feet stand on `y = 0`, that the proportions match (`68.0m`), that the tail segments are nested correctly for animation and that there are no memory leaks.

---

## PHASE 2 — Neck, skull (Dinosaur / Sleek Armored), jaw, horns and eyes

Once Phase 1, passes, copy this to the local model:

```text
UPGRADE `dragons/silverwing/model.js` to PHASE 2 (keep all approved Phase 1 torso, legs, tail, and debugBounds intact).

Implement `neckRoot` and the complete head/skull of Silverwing:
1. Articulated Neck (~14.96m long):
   - Build 5–8 chained `THREE.Group` segments (`neckSegments[]`) curving naturally forward (+Z) and slightly upward (+Y), with armored dorsal ridge plates and ventral throat scales.
2. Skull (`headGroup` attached to the last neck segment, total skull length ~6.0m):
   - Match the exact skull archetype: Dinosaur / Sleek Armored.
   - Upper cranium, brow ridges, nostrils, sculpted snout, and sharp upper teeth.
   - Separate articulated lower jaw (`jawPivot`) with lower teeth and tongue so `jawPivot.rotation.x` opens the mouth cleanly up to 50 degrees without clipping.
   - Horns & crests: Regal horned head with smooth silver-plated snout, sweeping symmetrical horns, and expressive intelligent eyes.
   - Apply all Silverwing-specific head/neck traits:
- Build a sleek, luminous ancient dragon with polished silver-pewter scales (`#B4BCC4`, `metalness: 0.45`, `roughness: 0.42`) and symmetrical sweeping horns.
- Give her clean, intact, wide aerodynamic wings with pale translucent silver-white membranes (`#9EA7B0`).
3. Eyes & Throat Fire Glow:
   - Two glowing eyes (`emissive: #D4C68E`) with slit pupils.
   - An inner throat `PointLight` + subtle emissive throat core (`#FFB347`, intensity 0 by default) that illuminates the inside of the jaws when roaring or breathing fire.

Output the full updated `dragons/silverwing/model.js` (no placeholders).
```

> **Checkpoint 2 (send to me for review):** I check the head silhouette, the jaw joint (`jawPivot`), the specific horns/details for Silverwing and the neck position relative to the torso.

---

## PHASE 3 — Wings (115.0 m span), leathery membranes and procedural PBR textures

Once Phase 2, passes, copy this to the local model:

```text
UPGRADE `dragons/silverwing/model.js` to PHASE 3 (keep all approved Phase 1 & Phase 2 code intact).

Implement the wings and procedural PBR scale/membrane textures for Silverwing:
1. Procedural CanvasTexture Generator (`createScaleTextures(THREE)`):
   - Generate a reusable 512x512 procedural reptilian scale albedo + bump/roughness `CanvasTexture` in `#B4BCC4` / `#D8DFE6` (with subtle scale tiling and weathering).
   - Generate a 512x512 leathery veined wing-membrane `CanvasTexture` in `#9EA7B0` (using `DoubleSide`, slight translucency/emissive rim feel, roughness ~0.75).
   - Safely fall back to solid `MeshStandardMaterial` if `typeof document === 'undefined'`.
2. Articulated Wyvern Wings (`leftWingPivot`, `rightWingPivot`):
   - Total wingspan when spread horizontally = EXACTLY 115.0 m (57.5 m per wing from centerline to wingtip).
   - Structure per wing: muscular shoulder -> humerus -> elbow -> forearm -> wrist with curved wing-claw -> 4 elongated wing-finger bones fanning outward and backward.
   - Connect the finger bones and body flank with a custom curved `THREE.BufferGeometry` leathery membrane (with properly computed vertex normals and UVs) that attaches cleanly to the torso flank.
   - Apply all Silverwing-specific wing details:
- Build a sleek, luminous ancient dragon with polished silver-pewter scales (`#B4BCC4`, `metalness: 0.45`, `roughness: 0.42`) and symmetrical sweeping horns.
- Give her clean, intact, wide aerodynamic wings with pale translucent silver-white membranes (`#9EA7B0`).
3. Wing Fold Support:
   - Store references to `shoulder`, `elbow`, `wrist` pivots on both wings so Phase 4 can fold wings neatly in `idle` pose and spread them to full 115.0m in `fly` pose.

Output the full updated `dragons/silverwing/model.js`.
```

> **Checkpoint 3 (send to me for review):** I check the exact wingspan (`115.0 m`), the normal orientation on the custom `BufferGeometry` membranes, the joint between wings and torso and the `CanvasTexture` dispose logic.

---

## PHASE 4 — Animations (`idle`, `fly`, `roar`, `attack`), fire and final cleanup

Once Phase 3, passes, copy this to the local model:

```text
FINALIZE `dragons/silverwing/model.js` with PHASE 4 (keep all approved Phase 1–3 geometry and materials intact).

Implement full procedural animation, fire breath, stats, and GPU cleanup:
1. `setPose(pose)` supporting `'idle' | 'fly' | 'roar' | 'attack'` with smooth interpolation (lerp) in `update(dt, state)`:
   - `'idle'`: Grounded (`y = 0`), wings partially folded, slow rhythmic chest breathing, gentle S-wave sway along `neckSegments` and `tailSegments`.
   - `'fly'`: Body pitched slightly forward, hind legs tucked backward, full 115.0m wingspan flapping realistically at ~0.46 Hz with secondary wrist/finger lag (outer wingtips trail slightly behind the shoulder stroke!), sinusoidal vertical bobbing.
   - `'roar'`: Neck arches high, wings flare wide for intimidation, `jawPivot` opens wide, throat glow ramps up, subtle head tremor.
   - `'attack'`: Aggressive forward lunge pose, `jawPivot` open, active fire breath emitter.
2. `setFireBreath(active)` & Volumetric-Style Fire Emitter:
   - Attach a procedural fire-breath system inside the mouth (`headGroup`) aimed along `+Z`: layered animated cone/ribbon meshes + lightweight pooled ember particles (`InstancedMesh` or `Points`) in `#FFB347` that expand, flicker, and fade forward when active.
   - Ramp throat `PointLight` intensity smoothly up/down.
3. `getStats()`:
   - Traverse `group` to compute actual triangle count and return `{ id: 'silverwing', name: 'Silverwing', length_m: 68.0, wingspan_m: 115.0, height_m: 18.5, triangleCount }`.
4. `dispose()`:
   - Traverse `group` and dispose ALL geometries, materials, and procedural `CanvasTexture` instances cleanly.

Output the complete, final, self-contained `dragons/silverwing/model.js`.
```

---

## Quick QA checklist (for me, when you send the code for review)

- [ ] `export function createDragon(THREE, options = {})` without a hardcoded CDN import
- [ ] Exact scale: length `68.0 m`, wingspan `115.0 m`, height `18.5 m`, feet on `y = 0`, facing `+Z`
- [ ] Strict wyvern anatomy (2 hind legs + 2 wings, no front arms)
- [ ] All specific details for **Silverwing** present (Dinosaur / Sleek Armored, colours `#B4BCC4` / `#9EA7B0` / `#FFB347`)
- [ ] Smooth `idle` / `fly` / `roar` / `attack` animations with no joint tearing
- [ ] `dispose()` cleanly frees all geometries, materials and `CanvasTexture`