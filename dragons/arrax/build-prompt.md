# Build prompt for a local model — Arrax (*The Pearlescent Youngster*)

> **Ciljna datoteka:** `dragons/arrax/model.js`  
> **Shared contract:** `../../THREEJS_MODULE_CONTRACT.md`  
> **Dragon data:** `./data.json`

This document is written so that you can **copy it straight to a local model** phase by phase. After each phase hand in the generated code for review before moving on to the next one.

---

## Context and fixed measurements (ALWAYS paste with every phase)

```text
ROLE: Senior Three.js Procedural 3D Creature Engineer.
TASK: Build a self-contained, production-quality procedural Three.js ES module for the Game of Thrones / House of the Dragon wyvern "Arrax (The Pearlescent Youngster)" in file `dragons/arrax/model.js`.

STRICT RULES:
1. Export signature: `export function createDragon(THREE, options = {})`
   - NEVER import Three.js from a URL or npm inside this file; use the passed-in `THREE` argument.
   - Return `{ group, update, setPose, setFireBreath, getStats, dispose }`.
2. Coordinate system & exact scale (1 unit = 1 meter):
   - Total Length (nose to tail tip along Z): 18.0 m
   - Total Wingspan (left tip to right tip along X): 30.0 m (each wing = 15.0 m)
   - Standing Height (ground y=0 to crown/shoulder): 5.0 m
   - Skull Length: 1.8 m
   - Proportional Z breakdown: Skull ~1.8m | Neck ~3.96m | Torso ~4.68m | Tail ~7.74m
   - Facing +Z, tail towards -Z, standing feet resting cleanly on y = 0.
3. WYVERN ANATOMY ONLY:
   - Strictly 2 muscular hind legs + 2 forelimb bat-like wings with wing-claws.
   - NEVER add separate front arms/legs (no 6-limbed dragons!).
4. NO external assets:
   - Generate all scale/membrane bump & color detail procedurally via offscreen CanvasTexture (with safe fallback if `document` is undefined).
   - Keep total triangle count reasonable (target 8,000–25,000 triangles) and smooth shading via computed vertex normals.

EXACT VISUAL & ANATOMICAL SPEC FOR ARRAX:
- Skull Archetype: Horse / Delicate Juvenile
- Body Build: Slender, graceful, youthful dragon; delicate bone structure compared to war-hardened veterans.
- Head & Horns: Delicate smooth equine-like juvenile skull with golden crest ridges and bright golden eyes.
- Neck & Tail: Slender pearlescent neck; long thin tail.
- Wings: Nimble pearlescent wings built for agile canyon dodging, overwhelmed by heavy storm gales.
- Distinctive Traits: Gleaming pearl-white and gold livery; tragic symbol of the size disparity between young dragons and Vhagar.
- Colors (HEX):
  * Primary Scales: #DDDAD2 (Pearlescent White & Ivory)
  * Secondary Accents / Belly / Horns: #C8A048 (Burnished Gold Chest, Horns & Frills)
  * Wing Membrane: #CFC4A8 (Pale Translucent Ivory-Gold)
  * Eyes (emissive): #F2C037 (Luminous Golden-Yellow)
  * Fire Breath (emissive): #FF9E1B (Bright golden-yellow defensive flame)
- PBR Material Targets: roughness = 0.4, metalness = 0.25
- Realistic Wingbeat Frequency in Flight: ~1.76 Hz

DRAGON-SPECIFIC GEOMETRY REQUIREMENTS:
- Build a slender, delicate adolescent dragon (18m) in pearlescent ivory-white (`#DDDAD2`) with burnished gold chest plates, horns, and frills (`#C8A048`), scaled to ~1/5 of Vhagar.
```

---

## PHASE 1 — Skeleton, proportions, torso, hind legs and tail

Copy this to the local model for the **first step**:

```text
IMPLEMENT PHASE 1 of `dragons/arrax/model.js` for Arrax (18.0m long, 30.0m wingspan, 5.0m tall).

Build ONLY the clean modular skeleton and Phase 1 geometry inside `createDragon(THREE, options = {})`:
1. Root `group = new THREE.Group()` named "arrax_root", with organized sub-groups:
   - `bodyPivot`, `torsoGroup`, `pelvisGroup`, `leftLegPivot`, `rightLegPivot`, `tailRoot`
   - Empty placeholder pivots ready for later phases: `neckRoot`, `leftWingPivot`, `rightWingPivot`
2. Procedural base materials (temporary clean PBR materials using primary `#DDDAD2` and secondary `#C8A048`, roughness 0.4, metalness 0.25).
3. Sculpted Torso (~4.68m long):
   - Use tapered segmented spline/TubeGeometry or custom Lathe/lofted ribcage + muscular chest keel + armored belly plates along the underside.
   - Add a row of dorsal spine osteoderms/spikes along the back using `InstancedMesh` or merged cones.
4. Two Digitigrade Hind Legs (`leftLegPivot`, `rightLegPivot`):
   - Powerful thigh -> reverse knee -> shin -> ankle -> 3 forward talons + 1 rear dewclaw.
   - Position legs so the bottom of the talons touches `y = 0.0` accurately when standing in `idle` pose.
5. Articulated Multi-Segment Tail (~7.74m long):
   - Build 8–12 chained `THREE.Group` segments (`tailSegments[]`) tapering smoothly from pelvis to whip tip along `-Z`, with dorsal spikes along the top ridge.
6. Debug Scale Box (`options.debugBounds`):
   - When `options.debugBounds === true`, attach a subtle wireframe Box3 helper matching `[30.0, 5.0, 18.0]` centered on X/Z with bottom at `y = 0` so we can visually verify exact metric proportions.
7. Export stub `update(dt, state)`, `setPose(pose)`, `setFireBreath(active)`, `getStats()`, and working `dispose()`.

Output the complete runnable `dragons/arrax/model.js` for Phase 1. Do NOT omit code with comments like "// add more here".
```

> **Checkpoint 1 (send to me for review):** I check that `export` is correct, that the feet stand on `y = 0`, that the proportions match (`18.0m`), that the tail segments are nested correctly for animation and that there are no memory leaks.

---

## PHASE 2 — Neck, skull (Horse / Delicate Juvenile), jaw, horns and eyes

Once Phase 1, passes, copy this to the local model:

```text
UPGRADE `dragons/arrax/model.js` to PHASE 2 (keep all approved Phase 1 torso, legs, tail, and debugBounds intact).

Implement `neckRoot` and the complete head/skull of Arrax:
1. Articulated Neck (~3.96m long):
   - Build 5–8 chained `THREE.Group` segments (`neckSegments[]`) curving naturally forward (+Z) and slightly upward (+Y), with armored dorsal ridge plates and ventral throat scales.
2. Skull (`headGroup` attached to the last neck segment, total skull length ~1.8m):
   - Match the exact skull archetype: Horse / Delicate Juvenile.
   - Upper cranium, brow ridges, nostrils, sculpted snout, and sharp upper teeth.
   - Separate articulated lower jaw (`jawPivot`) with lower teeth and tongue so `jawPivot.rotation.x` opens the mouth cleanly up to 50 degrees without clipping.
   - Horns & crests: Delicate smooth equine-like juvenile skull with golden crest ridges and bright golden eyes.
   - Apply all Arrax-specific head/neck traits:
- Build a slender, delicate adolescent dragon (18m) in pearlescent ivory-white (`#DDDAD2`) with burnished gold chest plates, horns, and frills (`#C8A048`), scaled to ~1/5 of Vhagar.
3. Eyes & Throat Fire Glow:
   - Two glowing eyes (`emissive: #F2C037`) with slit pupils.
   - An inner throat `PointLight` + subtle emissive throat core (`#FF9E1B`, intensity 0 by default) that illuminates the inside of the jaws when roaring or breathing fire.

Output the full updated `dragons/arrax/model.js` (no placeholders).
```

> **Checkpoint 2 (send to me for review):** I check the head silhouette, the jaw joint (`jawPivot`), the specific horns/details for Arrax and the neck position relative to the torso.

---

## PHASE 3 — Wings (30.0 m span), leathery membranes and procedural PBR textures

Once Phase 2, passes, copy this to the local model:

```text
UPGRADE `dragons/arrax/model.js` to PHASE 3 (keep all approved Phase 1 & Phase 2 code intact).

Implement the wings and procedural PBR scale/membrane textures for Arrax:
1. Procedural CanvasTexture Generator (`createScaleTextures(THREE)`):
   - Generate a reusable 512x512 procedural reptilian scale albedo + bump/roughness `CanvasTexture` in `#DDDAD2` / `#C8A048` (with subtle scale tiling and weathering).
   - Generate a 512x512 leathery veined wing-membrane `CanvasTexture` in `#CFC4A8` (using `DoubleSide`, slight translucency/emissive rim feel, roughness ~0.75).
   - Safely fall back to solid `MeshStandardMaterial` if `typeof document === 'undefined'`.
2. Articulated Wyvern Wings (`leftWingPivot`, `rightWingPivot`):
   - Total wingspan when spread horizontally = EXACTLY 30.0 m (15.0 m per wing from centerline to wingtip).
   - Structure per wing: muscular shoulder -> humerus -> elbow -> forearm -> wrist with curved wing-claw -> 4 elongated wing-finger bones fanning outward and backward.
   - Connect the finger bones and body flank with a custom curved `THREE.BufferGeometry` leathery membrane (with properly computed vertex normals and UVs) that attaches cleanly to the torso flank.
   - Apply all Arrax-specific wing details:
- Build a slender, delicate adolescent dragon (18m) in pearlescent ivory-white (`#DDDAD2`) with burnished gold chest plates, horns, and frills (`#C8A048`), scaled to ~1/5 of Vhagar.
3. Wing Fold Support:
   - Store references to `shoulder`, `elbow`, `wrist` pivots on both wings so Phase 4 can fold wings neatly in `idle` pose and spread them to full 30.0m in `fly` pose.

Output the full updated `dragons/arrax/model.js`.
```

> **Checkpoint 3 (send to me for review):** I check the exact wingspan (`30.0 m`), the normal orientation on the custom `BufferGeometry` membranes, the joint between wings and torso and the `CanvasTexture` dispose logic.

---

## PHASE 4 — Animations (`idle`, `fly`, `roar`, `attack`), fire and final cleanup

Once Phase 3, passes, copy this to the local model:

```text
FINALIZE `dragons/arrax/model.js` with PHASE 4 (keep all approved Phase 1–3 geometry and materials intact).

Implement full procedural animation, fire breath, stats, and GPU cleanup:
1. `setPose(pose)` supporting `'idle' | 'fly' | 'roar' | 'attack'` with smooth interpolation (lerp) in `update(dt, state)`:
   - `'idle'`: Grounded (`y = 0`), wings partially folded, slow rhythmic chest breathing, gentle S-wave sway along `neckSegments` and `tailSegments`.
   - `'fly'`: Body pitched slightly forward, hind legs tucked backward, full 30.0m wingspan flapping realistically at ~1.76 Hz with secondary wrist/finger lag (outer wingtips trail slightly behind the shoulder stroke!), sinusoidal vertical bobbing.
   - `'roar'`: Neck arches high, wings flare wide for intimidation, `jawPivot` opens wide, throat glow ramps up, subtle head tremor.
   - `'attack'`: Aggressive forward lunge pose, `jawPivot` open, active fire breath emitter.
2. `setFireBreath(active)` & Volumetric-Style Fire Emitter:
   - Attach a procedural fire-breath system inside the mouth (`headGroup`) aimed along `+Z`: layered animated cone/ribbon meshes + lightweight pooled ember particles (`InstancedMesh` or `Points`) in `#FF9E1B` that expand, flicker, and fade forward when active.
   - Ramp throat `PointLight` intensity smoothly up/down.
3. `getStats()`:
   - Traverse `group` to compute actual triangle count and return `{ id: 'arrax', name: 'Arrax', length_m: 18.0, wingspan_m: 30.0, height_m: 5.0, triangleCount }`.
4. `dispose()`:
   - Traverse `group` and dispose ALL geometries, materials, and procedural `CanvasTexture` instances cleanly.

Output the complete, final, self-contained `dragons/arrax/model.js`.
```

---

## Quick QA checklist (for me, when you send the code for review)

- [ ] `export function createDragon(THREE, options = {})` without a hardcoded CDN import
- [ ] Exact scale: length `18.0 m`, wingspan `30.0 m`, height `5.0 m`, feet on `y = 0`, facing `+Z`
- [ ] Strict wyvern anatomy (2 hind legs + 2 wings, no front arms)
- [ ] All specific details for **Arrax** present (Horse / Delicate Juvenile, colours `#DDDAD2` / `#CFC4A8` / `#FF9E1B`)
- [ ] Smooth `idle` / `fly` / `roar` / `attack` animations with no joint tearing
- [ ] `dispose()` cleanly frees all geometries, materials and `CanvasTexture`