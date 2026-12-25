# Build prompt for a local model — Vhagar (*Queen of All Dragons*)

> **Ciljna datoteka:** `dragons/vhagar/model.js`  
> **Shared contract:** `../../THREEJS_MODULE_CONTRACT.md`  
> **Dragon data:** `./data.json`

This document is written so that you can **copy it straight to a local model** phase by phase. After each phase hand in the generated code for review before moving on to the next one.

---

## Context and fixed measurements (ALWAYS paste with every phase)

```text
ROLE: Senior Three.js Procedural 3D Creature Engineer.
TASK: Build a self-contained, production-quality procedural Three.js ES module for the Game of Thrones / House of the Dragon wyvern "Vhagar (Queen of All Dragons)" in file `dragons/vhagar/model.js`.

STRICT RULES:
1. Export signature: `export function createDragon(THREE, options = {})`
   - NEVER import Three.js from a URL or npm inside this file; use the passed-in `THREE` argument.
   - Return `{ group, update, setPose, setFireBreath, getStats, dispose }`.
2. Coordinate system & exact scale (1 unit = 1 meter):
   - Total Length (nose to tail tip along Z): 90.0 m
   - Total Wingspan (left tip to right tip along X): 150.0 m (each wing = 75.0 m)
   - Standing Height (ground y=0 to crown/shoulder): 25.0 m
   - Skull Length: 8.2 m
   - Proportional Z breakdown: Skull ~8.2m | Neck ~19.8m | Torso ~23.4m | Tail ~38.7m
   - Facing +Z, tail towards -Z, standing feet resting cleanly on y = 0.
3. WYVERN ANATOMY ONLY:
   - Strictly 2 muscular hind legs + 2 forelimb bat-like wings with wing-claws.
   - NEVER add separate front arms/legs (no 6-limbed dragons!).
4. NO external assets:
   - Generate all scale/membrane bump & color detail procedurally via offscreen CanvasTexture (with safe fallback if `document` is undefined).
   - Keep total triangle count reasonable (target 8,000–25,000 triangles) and smooth shading via computed vertex normals.

EXACT VISUAL & ANATOMICAL SPEC FOR VHAGAR:
- Skull Archetype: Dinosaur / Iguana-Theropod Hybrid
- Body Build: Hulking, ancient, heavy-bellied juggernaut with sagging, battle-worn skin and massive muscular shoulders.
- Head & Horns: Broad, heavy dinosaur-like skull with a pronounced sagging throat pouch (dewlap), worn/blunted osteoderms, minimal broken horns, scarred snout.
- Neck & Tail: Massive, thick, wrinkled neck with heavy armored plates; long heavy tail scarred from a century of wars.
- Wings: Colossal weathered wings with visible holes, tears, and notched trailing edges from age and combat.
- Distinctive Traits: Iconic hanging throat gullet/dewlap, torn wing membranes, mossy ancient hide, slow menacing wingbeats.
- Colors (HEX):
  * Primary Scales: #3B4A37 (Weathered Bronze-Olive & Mossy Dark Green)
  * Secondary Accents / Belly / Horns: #6E5A44 (Muted Copper-Bronze & Ash-Gray)
  * Wing Membrane: #4A3F33 (Tattered Earthy Brown-Olive)
  * Eyes (emissive): #A8B058 (Pale Aged Yellow-Green)
  * Fire Breath (emissive): #FF7A1A (Blinding incandescent orange-gold with white-hot core)
- PBR Material Targets: roughness = 0.82, metalness = 0.08
- Realistic Wingbeat Frequency in Flight: ~0.35 Hz

DRAGON-SPECIFIC GEOMETRY REQUIREMENTS:
- CRITICAL SIGNATURE: Model Vhagar's iconic heavy, sagging throat pouch / dewlap hanging beneath her jaw and upper neck.
- CRITICAL SIGNATURE: Make her wing trailing edges visibly tattered, notched, and scarred (use irregular vertex offsets along the trailing edge of the wing membrane `BufferGeometry` + a few alpha-cutout tear holes on the procedural canvas texture).
- Give her blunted, broken, battle-worn horns and heavy mossy-olive weathered plates (`#3B4A37` / `#6E5A44`) with slow, heavy wingbeat frequency (`~0.35 Hz`).
```

---

## PHASE 1 — Skeleton, proportions, torso, hind legs and tail

Copy this to the local model for the **first step**:

```text
IMPLEMENT PHASE 1 of `dragons/vhagar/model.js` for Vhagar (90.0m long, 150.0m wingspan, 25.0m tall).

Build ONLY the clean modular skeleton and Phase 1 geometry inside `createDragon(THREE, options = {})`:
1. Root `group = new THREE.Group()` named "vhagar_root", with organized sub-groups:
   - `bodyPivot`, `torsoGroup`, `pelvisGroup`, `leftLegPivot`, `rightLegPivot`, `tailRoot`
   - Empty placeholder pivots ready for later phases: `neckRoot`, `leftWingPivot`, `rightWingPivot`
2. Procedural base materials (temporary clean PBR materials using primary `#3B4A37` and secondary `#6E5A44`, roughness 0.82, metalness 0.08).
3. Sculpted Torso (~23.4m long):
   - Use tapered segmented spline/TubeGeometry or custom Lathe/lofted ribcage + muscular chest keel + armored belly plates along the underside.
   - Add a row of dorsal spine osteoderms/spikes along the back using `InstancedMesh` or merged cones.
4. Two Digitigrade Hind Legs (`leftLegPivot`, `rightLegPivot`):
   - Powerful thigh -> reverse knee -> shin -> ankle -> 3 forward talons + 1 rear dewclaw.
   - Position legs so the bottom of the talons touches `y = 0.0` accurately when standing in `idle` pose.
5. Articulated Multi-Segment Tail (~38.7m long):
   - Build 8–12 chained `THREE.Group` segments (`tailSegments[]`) tapering smoothly from pelvis to whip tip along `-Z`, with dorsal spikes along the top ridge.
6. Debug Scale Box (`options.debugBounds`):
   - When `options.debugBounds === true`, attach a subtle wireframe Box3 helper matching `[150.0, 25.0, 90.0]` centered on X/Z with bottom at `y = 0` so we can visually verify exact metric proportions.
7. Export stub `update(dt, state)`, `setPose(pose)`, `setFireBreath(active)`, `getStats()`, and working `dispose()`.

Output the complete runnable `dragons/vhagar/model.js` for Phase 1. Do NOT omit code with comments like "// add more here".
```

> **Checkpoint 1 (send to me for review):** I check that `export` is correct, that the feet stand on `y = 0`, that the proportions match (`90.0m`), that the tail segments are nested correctly for animation and that there are no memory leaks.

---

## PHASE 2 — Neck, skull (Dinosaur / Iguana-Theropod Hybrid), jaw, horns and eyes

Once Phase 1, passes, copy this to the local model:

```text
UPGRADE `dragons/vhagar/model.js` to PHASE 2 (keep all approved Phase 1 torso, legs, tail, and debugBounds intact).

Implement `neckRoot` and the complete head/skull of Vhagar:
1. Articulated Neck (~19.8m long):
   - Build 5–8 chained `THREE.Group` segments (`neckSegments[]`) curving naturally forward (+Z) and slightly upward (+Y), with armored dorsal ridge plates and ventral throat scales.
2. Skull (`headGroup` attached to the last neck segment, total skull length ~8.2m):
   - Match the exact skull archetype: Dinosaur / Iguana-Theropod Hybrid.
   - Upper cranium, brow ridges, nostrils, sculpted snout, and sharp upper teeth.
   - Separate articulated lower jaw (`jawPivot`) with lower teeth and tongue so `jawPivot.rotation.x` opens the mouth cleanly up to 50 degrees without clipping.
   - Horns & crests: Broad, heavy dinosaur-like skull with a pronounced sagging throat pouch (dewlap), worn/blunted osteoderms, minimal broken horns, scarred snout.
   - Apply all Vhagar-specific head/neck traits:
- CRITICAL SIGNATURE: Model Vhagar's iconic heavy, sagging throat pouch / dewlap hanging beneath her jaw and upper neck.
- CRITICAL SIGNATURE: Make her wing trailing edges visibly tattered, notched, and scarred (use irregular vertex offsets along the trailing edge of the wing membrane `BufferGeometry` + a few alpha-cutout tear holes on the procedural canvas texture).
- Give her blunted, broken, battle-worn horns and heavy mossy-olive weathered plates (`#3B4A37` / `#6E5A44`) with slow, heavy wingbeat frequency (`~0.35 Hz`).
3. Eyes & Throat Fire Glow:
   - Two glowing eyes (`emissive: #A8B058`) with slit pupils.
   - An inner throat `PointLight` + subtle emissive throat core (`#FF7A1A`, intensity 0 by default) that illuminates the inside of the jaws when roaring or breathing fire.

Output the full updated `dragons/vhagar/model.js` (no placeholders).
```

> **Checkpoint 2 (send to me for review):** I check the head silhouette, the jaw joint (`jawPivot`), the specific horns/details for Vhagar and the neck position relative to the torso.

---

## PHASE 3 — Wings (150.0 m span), leathery membranes and procedural PBR textures

Once Phase 2, passes, copy this to the local model:

```text
UPGRADE `dragons/vhagar/model.js` to PHASE 3 (keep all approved Phase 1 & Phase 2 code intact).

Implement the wings and procedural PBR scale/membrane textures for Vhagar:
1. Procedural CanvasTexture Generator (`createScaleTextures(THREE)`):
   - Generate a reusable 512x512 procedural reptilian scale albedo + bump/roughness `CanvasTexture` in `#3B4A37` / `#6E5A44` (with subtle scale tiling and weathering).
   - Generate a 512x512 leathery veined wing-membrane `CanvasTexture` in `#4A3F33` (using `DoubleSide`, slight translucency/emissive rim feel, roughness ~0.75).
   - Safely fall back to solid `MeshStandardMaterial` if `typeof document === 'undefined'`.
2. Articulated Wyvern Wings (`leftWingPivot`, `rightWingPivot`):
   - Total wingspan when spread horizontally = EXACTLY 150.0 m (75.0 m per wing from centerline to wingtip).
   - Structure per wing: muscular shoulder -> humerus -> elbow -> forearm -> wrist with curved wing-claw -> 4 elongated wing-finger bones fanning outward and backward.
   - Connect the finger bones and body flank with a custom curved `THREE.BufferGeometry` leathery membrane (with properly computed vertex normals and UVs) that attaches cleanly to the torso flank.
   - Apply all Vhagar-specific wing details:
- CRITICAL SIGNATURE: Model Vhagar's iconic heavy, sagging throat pouch / dewlap hanging beneath her jaw and upper neck.
- CRITICAL SIGNATURE: Make her wing trailing edges visibly tattered, notched, and scarred (use irregular vertex offsets along the trailing edge of the wing membrane `BufferGeometry` + a few alpha-cutout tear holes on the procedural canvas texture).
- Give her blunted, broken, battle-worn horns and heavy mossy-olive weathered plates (`#3B4A37` / `#6E5A44`) with slow, heavy wingbeat frequency (`~0.35 Hz`).
3. Wing Fold Support:
   - Store references to `shoulder`, `elbow`, `wrist` pivots on both wings so Phase 4 can fold wings neatly in `idle` pose and spread them to full 150.0m in `fly` pose.

Output the full updated `dragons/vhagar/model.js`.
```

> **Checkpoint 3 (send to me for review):** I check the exact wingspan (`150.0 m`), the normal orientation on the custom `BufferGeometry` membranes, the joint between wings and torso and the `CanvasTexture` dispose logic.

---

## PHASE 4 — Animations (`idle`, `fly`, `roar`, `attack`), fire and final cleanup

Once Phase 3, passes, copy this to the local model:

```text
FINALIZE `dragons/vhagar/model.js` with PHASE 4 (keep all approved Phase 1–3 geometry and materials intact).

Implement full procedural animation, fire breath, stats, and GPU cleanup:
1. `setPose(pose)` supporting `'idle' | 'fly' | 'roar' | 'attack'` with smooth interpolation (lerp) in `update(dt, state)`:
   - `'idle'`: Grounded (`y = 0`), wings partially folded, slow rhythmic chest breathing, gentle S-wave sway along `neckSegments` and `tailSegments`.
   - `'fly'`: Body pitched slightly forward, hind legs tucked backward, full 150.0m wingspan flapping realistically at ~0.35 Hz with secondary wrist/finger lag (outer wingtips trail slightly behind the shoulder stroke!), sinusoidal vertical bobbing.
   - `'roar'`: Neck arches high, wings flare wide for intimidation, `jawPivot` opens wide, throat glow ramps up, subtle head tremor.
   - `'attack'`: Aggressive forward lunge pose, `jawPivot` open, active fire breath emitter.
2. `setFireBreath(active)` & Volumetric-Style Fire Emitter:
   - Attach a procedural fire-breath system inside the mouth (`headGroup`) aimed along `+Z`: layered animated cone/ribbon meshes + lightweight pooled ember particles (`InstancedMesh` or `Points`) in `#FF7A1A` that expand, flicker, and fade forward when active.
   - Ramp throat `PointLight` intensity smoothly up/down.
3. `getStats()`:
   - Traverse `group` to compute actual triangle count and return `{ id: 'vhagar', name: 'Vhagar', length_m: 90.0, wingspan_m: 150.0, height_m: 25.0, triangleCount }`.
4. `dispose()`:
   - Traverse `group` and dispose ALL geometries, materials, and procedural `CanvasTexture` instances cleanly.

Output the complete, final, self-contained `dragons/vhagar/model.js`.
```

---

## Quick QA checklist (for me, when you send the code for review)

- [ ] `export function createDragon(THREE, options = {})` without a hardcoded CDN import
- [ ] Exact scale: length `90.0 m`, wingspan `150.0 m`, height `25.0 m`, feet on `y = 0`, facing `+Z`
- [ ] Strict wyvern anatomy (2 hind legs + 2 wings, no front arms)
- [ ] All specific details for **Vhagar** present (Dinosaur / Iguana-Theropod Hybrid, colours `#3B4A37` / `#4A3F33` / `#FF7A1A`)
- [ ] Smooth `idle` / `fly` / `roar` / `attack` animations with no joint tearing
- [ ] `dispose()` cleanly frees all geometries, materials and `CanvasTexture`