# Three.js Dragon Module Contract (specification for a local model)

All dragons in this repository are built as **independent ES modules** (`dragons/<slug>/model.js`) that follow exactly the same technical contract, so they can be loaded into the same Three.js scene without any adaptation, for size comparison and future video battles.

---

## 1. Obavezna datoteka i potpis funkcije

Every dragon must live in `dragons/<slug>/model.js` and export:

```js
/**
 * @param {typeof import('three')} THREE - Three.js instance passed in from outside (do NOT import a CDN URL inside!)
 * @param {Object} [options]
 * @param {boolean} [options.debugBounds=false] - Show wireframe bounding box [wingspan, height, length]
 * @param {boolean} [options.castShadow=true]
 * @param {boolean} [options.receiveShadow=true]
 * @param {string}  [options.initialPose='idle'] - 'idle' | 'fly' | 'roar' | 'attack'
 * @param {string}  [options.variant] - Opcionalno (npr. Viserion: 'living' | 'wight')
 * @returns {{
 *   group: THREE.Group,
 *   update: (dt: number, state?: { pose?: string, fire?: boolean, speed?: number }) => void,
 *   setPose: (pose: 'idle' | 'fly' | 'roar' | 'attack') => void,
 *   setFireBreath: (active: boolean) => void,
 *   getStats: () => { id: string, length_m: number, wingspan_m: number, height_m: number, triangleCount: number },
 *   dispose: () => void
 * }}
 */
export function createDragon(THREE, options = {}) { ... }
```

> **CRITICAL RULE:** `model.js` **MUST NOT** have external network calls, external `.png/.jpg` textures or a hardcoded `import * as THREE from 'https://...'`. All textures (scales, wing veins, scars) are generated procedurally through `THREE.CanvasTexture` (offscreen `document.createElement('canvas')` with a fallback if `document` is not available).

---

## 2. Koordinatni sustav i skala (`1 unit = 1 meter`)

- **Unit of measure:** `1.0 Three.js unit = 1.0 metar` (exactly as in `data.json`).
- **Orijentacija:**
  - `+Z` = forward (head and snout face `+Z`)
  - `-Z` = backward (the tail extends towards `-Z`)
  - `+Y` = up (`y = 0` is the ground — hind claws in the `idle` pose stand exactly on `y = 0`!)
  - `-X` / `+X` = lijevo i desno krilo (`total X span = wingspan_m`)
- **Centre (`0, 0, 0`):** Torso centre of mass in the XZ plane, soles of the feet at `y = 0`.
- **Wyvern anatomy (MANDATORY for GoT / HotD):**
  - **2 hind legs** (digitigrade, strong thighs + claws)
  - **2 fore wings** (shoulder joint → elbow → wrist with a wing claw → 4 long fingers with a leathery membrane)
  - **STRICTLY NO separate front arms/legs!** (GoT/HotD dragons are wyverns, never four-legged dragons with 6 limbs).

---

## 3. Standard 4-phase workflow (Local model → Review → Next phase)

So that the local model does not hallucinate or truncate code, every dragon is built in **4 clear phases**:

1. **Phase 1 — Skeleton, proportions, torso, legs and tail** (`Torso + Hind Legs + Tail + Scale Debug Box`)
2. **Phase 2 — Neck, skull, jaw, horns and eyes** (`Neck + Skull Archetype + Articulated Jaw + Throat Glow`)
3. **Phase 3 — Wings, membranes and procedural PBR textures** (`Wings + Wing Fingers + Membrane BufferGeometry + CanvasTexture Scales`)
4. **Phase 4 — Animations, poses, fire and `dispose()`** (`idle`, `fly`, `roar`, `attack` + fire breath particles/cone + cleanup)

After each phase paste the code into the chat for review — I will check geometry, proportions, joint rotations, performance and compatibility with the contract, and give you an exact corrective prompt or the green light for the next phase.