# Three.js Dragon Module Contract (Specifikacija za lokalni model)

Svi zmajevi u ovom repozitoriju grade se kao **nezavisni ES moduli** (`dragons/<slug>/model.js`) koji poštuju potpuno isti tehnički ugovor kako bi se bez ikakvih prilagodbi mogli učitati u istu Three.js scenu za usporedbu veličina i buduće video okršaje.

---

## 1. Obavezna datoteka i potpis funkcije

Svaki zmaj mora živjeti u `dragons/<slug>/model.js` i eksportirati:

```js
/**
 * @param {typeof import('three')} THREE - Three.js instanca proslijeđena izvana (NE importirati CDN URL unutra!)
 * @param {Object} [options]
 * @param {boolean} [options.debugBounds=false] - Prikaži wireframe bounding box [wingspan, height, length]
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

> **KRITIČNO PRAVILO:** `model.js` **NE SMIJE** imati vanjske mrežne pozive, vanjske `.png/.jpg` teksture ni hardcoded `import * as THREE from 'https://...'`. Sve teksture (ljuske, vene na krilima, ožiljci) generiraju se proceduralno putem `THREE.CanvasTexture` (offscreen `document.createElement('canvas')` s fallbackom ako `document` nije dostupan).

---

## 2. Koordinatni sustav i skala (`1 unit = 1 meter`)

- **Mjerna jedinica:** `1.0 Three.js unit = 1.0 metar` (točno prema `data.json`).
- **Orijentacija:**
  - `+Z` = naprijed (glava i njuška gledaju prema `+Z`)
  - `-Z` = nazad (rep se proteže prema `-Z`)
  - `+Y` = gore (`y = 0` je tlo — kandže stražnjih nogu u `idle` pozi stoje točno na `y = 0`!)
  - `-X` / `+X` = lijevo i desno krilo (`total X span = wingspan_m`)
- **Centar (`0, 0, 0`):** Težište trupa u XZ ravnini, a dno stopala na `y = 0`.
- **Wyvern anatomija (OBAVEZNO za GoT / HotD):**
  - **2 stražnje noge** (digitigradne, snažna bedra + kandže)
  - **2 prednja krila** (rameni zglob → lakat → zapešće s kandžom na krilu → 4 duga prsta s kožnom membranom)
  - **STROGO BEZ zasebnih prednjih ruku/nogu!** (GoT/HotD zmajevi su wyverni, nikad četveronožni zmajevi sa 6 udova).

---

## 3. Standardni 4-fazni workflow (Lokalni model → Kontrola → Sljedeća faza)

Da lokalni model ne bi halucinirao ili skratio kod, svakog zmaja radimo u **4 jasne faze**:

1. **Faza 1 — Kostur, proporcije, trup, noge i rep** (`Torso + Hind Legs + Tail + Scale Debug Box`)
2. **Faza 2 — Vrat, lubanja, čeljust, rogovi i oči** (`Neck + Skull Archetype + Articulated Jaw + Throat Glow`)
3. **Faza 3 — Krila, membrane i proceduralne PBR teksture** (`Wings + Wing Fingers + Membrane BufferGeometry + CanvasTexture Scales`)
4. **Faza 4 — Animacije, poze, vatra i `dispose()`** (`idle`, `fly`, `roar`, `attack` + fire breath particles/cone + cleanup)

Nakon svake faze zalijepi kod u chat na kontrolu — provjerit ću geometriju, proporcije, rotacije zglobova, performanse i kompatibilnost s ugovorom, te ti dati točan korektivni prompt ili zeleno svjetlo za sljedeću fazu.
