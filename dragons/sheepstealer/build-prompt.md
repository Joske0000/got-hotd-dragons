# Build prompt for a local model — Sheepstealer (*The Wild Mud-Dragon*)

> **Ciljna datoteka:** `dragons/sheepstealer/model.js`  
> **Shared contract:** `../../THREEJS_MODULE_CONTRACT.md`  
> **Dragon data:** `./data.json`

This document is written so that you can **copy it straight to a local model** phase by phase. After each phase hand in the generated code for review before moving on to the next one.

---

## Context and fixed measurements (ALWAYS paste with every phase)

```text
ROLE: Senior Three.js Procedural 3D Creature Engineer.
TASK: Build a self-contained, production-quality procedural Three.js ES module for the Game of Thrones / House of the Dragon wyvern "Sheepstealer (The Wild Mud-Dragon)" in file `dragons/sheepstealer/model.js`.

STRICT RULES:
1. Export signature: `export function createDragon(THREE, options = {})`
   - NEVER import Three.js from a URL or npm inside this file; use the passed-in `THREE` argument.
   - Return `{ group, update, setPose, setFireBreath, getStats, dispose }`.
2. Coordinate system & exact scale (1 unit = 1 meter):
   - Total Length (nose to tail tip along Z): 44.0 m
   - Total Wingspan (left tip to right tip along X): 74.0 m (each wing = 37.0 m)
   - Standing Height (ground y=0 to crown/shoulder): 12.5 m
   - Skull Length: 4.0 m
   - Proportional Z breakdown: Skull ~4.0m | Neck ~9.68m | Torso ~11.44m | Tail ~18.92m
   - Facing +Z, tail towards -Z, standing feet resting cleanly on y = 0.
3. WYVERN ANATOMY ONLY:
   - Strictly 2 muscular hind legs + 2 forelimb bat-like wings with wing-claws.
   - NEVER add separate front arms/legs (no 6-limbed dragons!).
4. NO external assets:
   - Generate all scale/membrane bump & color detail procedurally via offscreen CanvasTexture (with safe fallback if `document` is undefined).
   - Keep total triangle count reasonable (target 8,000–25,000 triangles) and smooth shading via computed vertex normals.

EXACT VISUAL & ANATOMICAL SPEC FOR SHEEPSTEALER:
- Skull Archetype: Canine / Feral Scavenger
- Body Build: Wiry, rugged, untamed feral physique—never pampered in a pit, covered in dirt, soot, and rock scrapes.
- Head & Horns: Sharp, jagged, asymmetrical wild horns; wolfish predatory snout stained with soot and blood from livestock.
- Neck & Tail: Sinewy rough-scaled neck; scarred jagged tail.
- Wings: Broad, rugged, dirt-dusted wings suited for mountain thermals in the Vale.
- Distinctive Traits: Camouflages naturally against rocky cliffs and mud; untamed, unpredictable body language.
- Colors (HEX):
  * Primary Scales: #5C4938 (Muddy Earth Brown & Drab Clay)
  * Secondary Accents / Belly / Horns: #7D6852 (Dusty Ochre & Sooty Charcoal)
  * Wing Membrane: #4A3A2C (Dull Weathered Bark-Brown)
  * Eyes (emissive): #D9A426 (Wild Piercing Amber-Yellow)
  * Fire Breath (emissive): #FF7714 (Smoky, hot orange-yellow fire)
- PBR Material Targets: roughness = 0.88, metalness = 0.05
- Realistic Wingbeat Frequency in Flight: ~0.71 Hz

DRAGON-SPECIFIC GEOMETRY REQUIREMENTS:
- Give him a rugged, asymmetrical, unkempt wild silhouette with muddy earth-brown scales (`#5C4938`, high `roughness: 0.88`) and irregular jagged wild horns.
- Add subtle procedural dirt/soot mottling in the canvas scale texture so he looks camouflaged against rocky cliffs.
```

---

## PHASE 1 — Skeleton, proportions, torso, hind legs and tail

Copy this to the local model for the **first step**:

```text
IMPLEMENT PHASE 1 of `dragons/sheepstealer/model.js` for Sheepstealer (44.0m long, 74.0m wingspan, 12.5m tall).

Build ONLY the clean modular skeleton and Phase 1 geometry inside `createDragon(THREE, options = {})`:
1. Root `group = new THREE.Group()` named "sheepstealer_root", with organized sub-groups:
   - `bodyPivot`, `torsoGroup`, `pelvisGroup`, `leftLegPivot`, `rightLegPivot`, `tailRoot`
   - Empty placeholder pivots ready for later phases: `neckRoot`, `leftWingPivot`, `rightWingPivot`
2. Procedural base materials (temporary clean PBR materials using primary `#5C4938` and secondary `#7D6852`, roughness 0.88, metalness 0.05).
3. Sculpted Torso (~11.44m long):
   - Use tapered segmented spline/TubeGeometry or custom Lathe/lofted ribcage + muscular chest keel + armored belly plates along the underside.
   - Add a row of dorsal spine osteoderms/spikes along the back using `InstancedMesh` or merged cones.
4. Two Digitigrade Hind Legs (`leftLegPivot`, `rightLegPivot`):
   - Powerful thigh -> reverse knee -> shin -> ankle -> 3 forward talons + 1 rear dewclaw.
   - Position legs so the bottom of the talons touches `y = 0.0` accurately when standing in `idle` pose.
5. Articulated Multi-Segment Tail (~18.92m long):
   - Build 8–12 chained `THREE.Group` segments (`tailSegments[]`) tapering smoothly from pelvis to whip tip along `-Z`, with dorsal spikes along the top ridge.
6. Debug Scale Box (`options.debugBounds`):
   - When `options.debugBounds === true`, attach a subtle wireframe Box3 helper matching `[74.0, 12.5, 44.0]` centered on X/Z with bottom at `y = 0` so we can visually verify exact metric proportions.
7. Export stub `update(dt, state)`, `setPose(pose)`, `setFireBreath(active)`, `getStats()`, and working `dispose()`.

Output the complete runnable `dragons/sheepstealer/model.js` for Phase 1. Do NOT omit code with comments like "// add more here".
```

> **Checkpoint 1 (send to me for review):** I check that `export` is correct, that the feet stand on `y = 0`, that the proportions match (`44.0m`), that the tail segments are nested correctly for animation and that there are no memory leaks.

---

## PHASE 2 — Neck, skull (Canine / Feral Scavenger), jaw, horns and eyes

Once Phase 1, passes, copy this to the local model:

```text
UPGRADE `dragons/sheepstealer/model.js` to PHASE 2 (keep all approved Phase 1 torso, legs, tail, and debugBounds intact).

Implement `neckRoot` and the complete head/skull of Sheepstealer:
1. Articulated Neck (~9.68m long):
   - Build 5–8 chained `THREE.Group` segments (`neckSegments[]`) curving naturally forward (+Z) and slightly upward (+Y), with armored dorsal ridge plates and ventral throat scales.
2. Skull (`headGroup` attached to the last neck segment, total skull length ~4.0m):
   - Match the exact skull archetype: Canine / Feral Scavenger.
   - Upper cranium, brow ridges, nostrils, sculpted snout, and sharp upper teeth.
   - Separate articulated lower jaw (`jawPivot`) with lower teeth and tongue so `jawPivot.rotation.x` opens the mouth cleanly up to 50 degrees without clipping.
   - Horns & crests: Sharp, jagged, asymmetrical wild horns; wolfish predatory snout stained with soot and blood from livestock.
   - Apply all Sheepstealer-specific head/neck traits:
- Give him a rugged, asymmetrical, unkempt wild silhouette with muddy earth-brown scales (`#5C4938`, high `roughness: 0.88`) and irregular jagged wild horns.
- Add subtle procedural dirt/soot mottling in the canvas scale texture so he looks camouflaged against rocky cliffs.
3. Eyes & Throat Fire Glow:
   - Two glowing eyes (`emissive: #D9A426`) with slit pupils.
   - An inner throat `PointLight` + subtle emissive throat core (`#FF7714`, intensity 0 by default) that illuminates the inside of the jaws when roaring or breathing fire.

Output the full updated `dragons/sheepstealer/model.js` (no placeholders).
```

> **Checkpoint 2 (send to me for review):** I check the head silhouette, the jaw joint (`jawPivot`), the specific horns/details for Sheepstealer and the neck position relative to the torso.

---

## PHASE 3 — Wings (74.0 m span), leathery membranes and procedural PBR textures

Once Phase 2, passes, copy this to the local model:

```text
UPGRADE `dragons/sheepstealer/model.js` to PHASE 3 (keep all approved Phase 1 & Phase 2 code intact).

Implement the wings and procedural PBR scale/membrane textures for Sheepstealer:
1. Procedural CanvasTexture Generator (`createScaleTextures(THREE)`):
   - Generate a reusable 512x512 procedural reptilian scale albedo + bump/roughness `CanvasTexture` in `#5C4938` / `#7D6852` (with subtle scale tiling and weathering).
   - Generate a 512x512 leathery veined wing-membrane `CanvasTexture` in `#4A3A2C` (using `DoubleSide`, slight translucency/emissive rim feel, roughness ~0.75).
   - Safely fall back to solid `MeshStandardMaterial` if `typeof document === 'undefined'`.
2. Articulated Wyvern Wings (`leftWingPivot`, `rightWingPivot`):
   - Total wingspan when spread horizontally = EXACTLY 74.0 m (37.0 m per wing from centerline to wingtip).
   - Structure per wing: muscular shoulder -> humerus -> elbow -> forearm -> wrist with curved wing-claw -> 4 elongated wing-finger bones fanning outward and backward.
   - Connect the finger bones and body flank with a custom curved `THREE.BufferGeometry` leathery membrane (with properly computed vertex normals and UVs) that attaches cleanly to the torso flank.
   - Apply all Sheepstealer-specific wing details:
- Give him a rugged, asymmetrical, unkempt wild silhouette with muddy earth-brown scales (`#5C4938`, high `roughness: 0.88`) and irregular jagged wild horns.
- Add subtle procedural dirt/soot mottling in the canvas scale texture so he looks camouflaged against rocky cliffs.
3. Wing Fold Support:
   - Store references to `shoulder`, `elbow`, `wrist` pivots on both wings so Phase 4 can fold wings neatly in `idle` pose and spread them to full 74.0m in `fly` pose.

Output the full updated `dragons/sheepstealer/model.js`.
```

> **Checkpoint 3 (send to me for review):** I check the exact wingspan (`74.0 m`), the normal orientation on the custom `BufferGeometry` membranes, the joint between wings and torso and the `CanvasTexture` dispose logic.

---

## PHASE 4 — Animations (`idle`, `fly`, `roar`, `attack`), fire and final cleanup

Once Phase 3, passes, copy this to the local model:

```text
FINALIZE `dragons/sheepstealer/model.js` with PHASE 4 (keep all approved Phase 1–3 geometry and materials intact).

Implement full procedural animation, fire breath, stats, and GPU cleanup:
1. `setPose(pose)` supporting `'idle' | 'fly' | 'roar' | 'attack'` with smooth interpolation (lerp) in `update(dt, state)`:
   - `'idle'`: Grounded (`y = 0`), wings partially folded, slow rhythmic chest breathing, gentle S-wave sway along `neckSegments` and `tailSegments`.
   - `'fly'`: Body pitched slightly forward, hind legs tucked backward, full 74.0m wingspan flapping realistically at ~0.71 Hz with secondary wrist/finger lag (outer wingtips trail slightly behind the shoulder stroke!), sinusoidal vertical bobbing.
   - `'roar'`: Neck arches high, wings flare wide for intimidation, `jawPivot` opens wide, throat glow ramps up, subtle head tremor.
   - `'attack'`: Aggressive forward lunge pose, `jawPivot` open, active fire breath emitter.
2. `setFireBreath(active)` & Volumetric-Style Fire Emitter:
   - Attach a procedural fire-breath system inside the mouth (`headGroup`) aimed along `+Z`: layered animated cone/ribbon meshes + lightweight pooled ember particles (`InstancedMesh` or `Points`) in `#FF7714` that expand, flicker, and fade forward when active.
   - Ramp throat `PointLight` intensity smoothly up/down.
3. `getStats()`:
   - Traverse `group` to compute actual triangle count and return `{ id: 'sheepstealer', name: 'Sheepstealer', length_m: 44.0, wingspan_m: 74.0, height_m: 12.5, triangleCount }`.
4. `dispose()`:
   - Traverse `group` and dispose ALL geometries, materials, and procedural `CanvasTexture` instances cleanly.

Output the complete, final, self-contained `dragons/sheepstealer/model.js`.
```

---

## Quick QA checklist (for me, when you send the code for review)

- [ ] `export function createDragon(THREE, options = {})` without a hardcoded CDN import
- [ ] Exact scale: length `44.0 m`, wingspan `74.0 m`, height `12.5 m`, feet on `y = 0`, facing `+Z`
- [ ] Strict wyvern anatomy (2 hind legs + 2 wings, no front arms)
- [ ] All specific details for **Sheepstealer** present (Canine / Feral Scavenger, colours `#5C4938` / `#4A3A2C` / `#FF7714`)
- [ ] Smooth `idle` / `fly` / `roar` / `attack` animations with no joint tearing
- [ ] `dispose()` cleanly frees all geometries, materials and `CanvasTexture`