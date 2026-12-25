# Build prompt for a local model — Viserion (*The Cream & Gold / Undead Ice-Flame Wight Dragon*)

> **Ciljna datoteka:** `dragons/viserion/model.js`  
> **Shared contract:** `../../THREEJS_MODULE_CONTRACT.md`  
> **Dragon data:** `./data.json`

This document is written so that you can **copy it straight to a local model** phase by phase. After each phase hand in the generated code for review before moving on to the next one.

---

## Context and fixed measurements (ALWAYS paste with every phase)

```text
ROLE: Senior Three.js Procedural 3D Creature Engineer.
TASK: Build a self-contained, production-quality procedural Three.js ES module for the Game of Thrones / House of the Dragon wyvern "Viserion (The Cream & Gold / Undead Ice-Flame Wight Dragon)" in file `dragons/viserion/model.js`.

STRICT RULES:
1. Export signature: `export function createDragon(THREE, options = {})`
   - NEVER import Three.js from a URL or npm inside this file; use the passed-in `THREE` argument.
   - Return `{ group, update, setPose, setFireBreath, getStats, dispose }`.
2. Coordinate system & exact scale (1 unit = 1 meter):
   - Total Length (nose to tail tip along Z): 35.0 m
   - Total Wingspan (left tip to right tip along X): 54.0 m (each wing = 27.0 m)
   - Standing Height (ground y=0 to crown/shoulder): 10.2 m
   - Skull Length: 3.5 m
   - Proportional Z breakdown: Skull ~3.5m | Neck ~7.7m | Torso ~9.1m | Tail ~15.05m
   - Facing +Z, tail towards -Z, standing feet resting cleanly on y = 0.
3. WYVERN ANATOMY ONLY:
   - Strictly 2 muscular hind legs + 2 forelimb bat-like wings with wing-claws.
   - NEVER add separate front arms/legs (no 6-limbed dragons!).
4. NO external assets:
   - Generate all scale/membrane bump & color detail procedurally via offscreen CanvasTexture (with safe fallback if `document` is undefined).
   - Keep total triangle count reasonable (target 8,000–25,000 triangles) and smooth shading via computed vertex normals.

EXACT VISUAL & ANATOMICAL SPEC FOR VISERION:
- Skull Archetype: Classic Valyrian (Pixomondo GoT Blueprint)
- Body Build: Sleek, agile GoT dragon frame; in Wight form, tattered wings, exposed frozen wounds on neck/jaw, relentless undead stamina.
- Head & Horns: Classic GoT skull with pale gold horns (frosted and cracked in Wight form) and glowing blue ocular sockets when undead.
- Neck & Tail: Graceful neck (showing spear-wound scar and leaking blue flame in S8); sharp spiked tail.
- Wings: Sleek cream-gold wings (heavily perforated and shredded in Wight form, yet flying faster than living dragons).
- Distinctive Traits: Dual-state visual icon: majestic pale cream/gold in life, terrifying blue-eyed, blue-flame undead terror in death.
- Colors (HEX):
  * Primary Scales: #C8B898 (Living: Cream-Ivory & Pale Gold | Wight: Decayed Frost-Gray & Ashen Blue)
  * Secondary Accents / Belly / Horns: #3898FF (Living: Burnished Gold | Wight: Glowing Ice-Blue Veins)
  * Wing Membrane: #A69374 (Living: Pale Gold-Tan | Wight: Tattered Frozen Translucent Gray)
  * Eyes (emissive): #2EB5FF (Living: Molten Gold | Wight: Blinding Electric Ice-Blue)
  * Fire Breath (emissive): #1E90FF (Living: Pale gold-orange | Wight: Blinding blue magical ice-fire that shattered the Wall)
- PBR Material Targets: roughness = 0.52, metalness = 0.2
- Realistic Wingbeat Frequency in Flight: ~0.98 Hz

DRAGON-SPECIFIC GEOMETRY REQUIREMENTS:
- CRITICAL SIGNATURE: Support `options.variant` (`'living'` | `'wight'`, default `'wight'`).
- In `'living'` mode: cream-ivory & pale gold scales (`#C8B898`), warm gold eyes, orange-gold fire.
- In `'wight'` mode: decayed frost-gray scales, shredded/tattered wing trailing edges, glowing electric ice-blue eyes (`#2EB5FF`), glowing neck-wound seam, and blinding blue ice-flame (`#1E90FF`).
```

---

## PHASE 1 — Skeleton, proportions, torso, hind legs and tail

Copy this to the local model for the **first step**:

```text
IMPLEMENT PHASE 1 of `dragons/viserion/model.js` for Viserion (35.0m long, 54.0m wingspan, 10.2m tall).

Build ONLY the clean modular skeleton and Phase 1 geometry inside `createDragon(THREE, options = {})`:
1. Root `group = new THREE.Group()` named "viserion_root", with organized sub-groups:
   - `bodyPivot`, `torsoGroup`, `pelvisGroup`, `leftLegPivot`, `rightLegPivot`, `tailRoot`
   - Empty placeholder pivots ready for later phases: `neckRoot`, `leftWingPivot`, `rightWingPivot`
2. Procedural base materials (temporary clean PBR materials using primary `#C8B898` and secondary `#3898FF`, roughness 0.52, metalness 0.2).
3. Sculpted Torso (~9.1m long):
   - Use tapered segmented spline/TubeGeometry or custom Lathe/lofted ribcage + muscular chest keel + armored belly plates along the underside.
   - Add a row of dorsal spine osteoderms/spikes along the back using `InstancedMesh` or merged cones.
4. Two Digitigrade Hind Legs (`leftLegPivot`, `rightLegPivot`):
   - Powerful thigh -> reverse knee -> shin -> ankle -> 3 forward talons + 1 rear dewclaw.
   - Position legs so the bottom of the talons touches `y = 0.0` accurately when standing in `idle` pose.
5. Articulated Multi-Segment Tail (~15.05m long):
   - Build 8–12 chained `THREE.Group` segments (`tailSegments[]`) tapering smoothly from pelvis to whip tip along `-Z`, with dorsal spikes along the top ridge.
6. Debug Scale Box (`options.debugBounds`):
   - When `options.debugBounds === true`, attach a subtle wireframe Box3 helper matching `[54.0, 10.2, 35.0]` centered on X/Z with bottom at `y = 0` so we can visually verify exact metric proportions.
7. Export stub `update(dt, state)`, `setPose(pose)`, `setFireBreath(active)`, `getStats()`, and working `dispose()`.

Output the complete runnable `dragons/viserion/model.js` for Phase 1. Do NOT omit code with comments like "// add more here".
```

> **Checkpoint 1 (send to me for review):** I check that `export` is correct, that the feet stand on `y = 0`, that the proportions match (`35.0m`), that the tail segments are nested correctly for animation and that there are no memory leaks.

---

## PHASE 2 — Neck, skull (Classic Valyrian (Pixomondo GoT Blueprint)), jaw, horns and eyes

Once Phase 1, passes, copy this to the local model:

```text
UPGRADE `dragons/viserion/model.js` to PHASE 2 (keep all approved Phase 1 torso, legs, tail, and debugBounds intact).

Implement `neckRoot` and the complete head/skull of Viserion:
1. Articulated Neck (~7.7m long):
   - Build 5–8 chained `THREE.Group` segments (`neckSegments[]`) curving naturally forward (+Z) and slightly upward (+Y), with armored dorsal ridge plates and ventral throat scales.
2. Skull (`headGroup` attached to the last neck segment, total skull length ~3.5m):
   - Match the exact skull archetype: Classic Valyrian (Pixomondo GoT Blueprint).
   - Upper cranium, brow ridges, nostrils, sculpted snout, and sharp upper teeth.
   - Separate articulated lower jaw (`jawPivot`) with lower teeth and tongue so `jawPivot.rotation.x` opens the mouth cleanly up to 50 degrees without clipping.
   - Horns & crests: Classic GoT skull with pale gold horns (frosted and cracked in Wight form) and glowing blue ocular sockets when undead.
   - Apply all Viserion-specific head/neck traits:
- CRITICAL SIGNATURE: Support `options.variant` (`'living'` | `'wight'`, default `'wight'`).
- In `'living'` mode: cream-ivory & pale gold scales (`#C8B898`), warm gold eyes, orange-gold fire.
- In `'wight'` mode: decayed frost-gray scales, shredded/tattered wing trailing edges, glowing electric ice-blue eyes (`#2EB5FF`), glowing neck-wound seam, and blinding blue ice-flame (`#1E90FF`).
3. Eyes & Throat Fire Glow:
   - Two glowing eyes (`emissive: #2EB5FF`) with slit pupils.
   - An inner throat `PointLight` + subtle emissive throat core (`#1E90FF`, intensity 0 by default) that illuminates the inside of the jaws when roaring or breathing fire.

Output the full updated `dragons/viserion/model.js` (no placeholders).
```

> **Checkpoint 2 (send to me for review):** I check the head silhouette, the jaw joint (`jawPivot`), the specific horns/details for Viserion and the neck position relative to the torso.

---

## PHASE 3 — Wings (54.0 m span), leathery membranes and procedural PBR textures

Once Phase 2, passes, copy this to the local model:

```text
UPGRADE `dragons/viserion/model.js` to PHASE 3 (keep all approved Phase 1 & Phase 2 code intact).

Implement the wings and procedural PBR scale/membrane textures for Viserion:
1. Procedural CanvasTexture Generator (`createScaleTextures(THREE)`):
   - Generate a reusable 512x512 procedural reptilian scale albedo + bump/roughness `CanvasTexture` in `#C8B898` / `#3898FF` (with subtle scale tiling and weathering).
   - Generate a 512x512 leathery veined wing-membrane `CanvasTexture` in `#A69374` (using `DoubleSide`, slight translucency/emissive rim feel, roughness ~0.75).
   - Safely fall back to solid `MeshStandardMaterial` if `typeof document === 'undefined'`.
2. Articulated Wyvern Wings (`leftWingPivot`, `rightWingPivot`):
   - Total wingspan when spread horizontally = EXACTLY 54.0 m (27.0 m per wing from centerline to wingtip).
   - Structure per wing: muscular shoulder -> humerus -> elbow -> forearm -> wrist with curved wing-claw -> 4 elongated wing-finger bones fanning outward and backward.
   - Connect the finger bones and body flank with a custom curved `THREE.BufferGeometry` leathery membrane (with properly computed vertex normals and UVs) that attaches cleanly to the torso flank.
   - Apply all Viserion-specific wing details:
- CRITICAL SIGNATURE: Support `options.variant` (`'living'` | `'wight'`, default `'wight'`).
- In `'living'` mode: cream-ivory & pale gold scales (`#C8B898`), warm gold eyes, orange-gold fire.
- In `'wight'` mode: decayed frost-gray scales, shredded/tattered wing trailing edges, glowing electric ice-blue eyes (`#2EB5FF`), glowing neck-wound seam, and blinding blue ice-flame (`#1E90FF`).
3. Wing Fold Support:
   - Store references to `shoulder`, `elbow`, `wrist` pivots on both wings so Phase 4 can fold wings neatly in `idle` pose and spread them to full 54.0m in `fly` pose.

Output the full updated `dragons/viserion/model.js`.
```

> **Checkpoint 3 (send to me for review):** I check the exact wingspan (`54.0 m`), the normal orientation on the custom `BufferGeometry` membranes, the joint between wings and torso and the `CanvasTexture` dispose logic.

---

## PHASE 4 — Animations (`idle`, `fly`, `roar`, `attack`), fire and final cleanup

Once Phase 3, passes, copy this to the local model:

```text
FINALIZE `dragons/viserion/model.js` with PHASE 4 (keep all approved Phase 1–3 geometry and materials intact).

Implement full procedural animation, fire breath, stats, and GPU cleanup:
1. `setPose(pose)` supporting `'idle' | 'fly' | 'roar' | 'attack'` with smooth interpolation (lerp) in `update(dt, state)`:
   - `'idle'`: Grounded (`y = 0`), wings partially folded, slow rhythmic chest breathing, gentle S-wave sway along `neckSegments` and `tailSegments`.
   - `'fly'`: Body pitched slightly forward, hind legs tucked backward, full 54.0m wingspan flapping realistically at ~0.98 Hz with secondary wrist/finger lag (outer wingtips trail slightly behind the shoulder stroke!), sinusoidal vertical bobbing.
   - `'roar'`: Neck arches high, wings flare wide for intimidation, `jawPivot` opens wide, throat glow ramps up, subtle head tremor.
   - `'attack'`: Aggressive forward lunge pose, `jawPivot` open, active fire breath emitter.
2. `setFireBreath(active)` & Volumetric-Style Fire Emitter:
   - Attach a procedural fire-breath system inside the mouth (`headGroup`) aimed along `+Z`: layered animated cone/ribbon meshes + lightweight pooled ember particles (`InstancedMesh` or `Points`) in `#1E90FF` that expand, flicker, and fade forward when active.
   - Ramp throat `PointLight` intensity smoothly up/down.
3. `getStats()`:
   - Traverse `group` to compute actual triangle count and return `{ id: 'viserion', name: 'Viserion', length_m: 35.0, wingspan_m: 54.0, height_m: 10.2, triangleCount }`.
4. `dispose()`:
   - Traverse `group` and dispose ALL geometries, materials, and procedural `CanvasTexture` instances cleanly.

Output the complete, final, self-contained `dragons/viserion/model.js`.
```

---

## Quick QA checklist (for me, when you send the code for review)

- [ ] `export function createDragon(THREE, options = {})` without a hardcoded CDN import
- [ ] Exact scale: length `35.0 m`, wingspan `54.0 m`, height `10.2 m`, feet on `y = 0`, facing `+Z`
- [ ] Strict wyvern anatomy (2 hind legs + 2 wings, no front arms)
- [ ] All specific details for **Viserion** present (Classic Valyrian (Pixomondo GoT Blueprint), colours `#C8B898` / `#A69374` / `#1E90FF`)
- [ ] Smooth `idle` / `fly` / `roar` / `attack` animations with no joint tearing
- [ ] `dispose()` cleanly frees all geometries, materials and `CanvasTexture`