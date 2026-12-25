# Sunfyre — *The Golden*

> **Serijal:** House of the Dragon | **Frakcija:** The Greens | **Kategorija veličine:** Medium (Tier 3 - Young Adult Royal)  
> **Jahači:** King Aegon II Targaryen  
> **Status:** Gravely wounded at Rook's Rest (HotD S2)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Sunfyre  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **32.0 m** | ~105 ft |
| **Raspon krila (wingspan)** | **54.0 m** | ~177 ft |
| **Visina u stajanju** | **9.5 m** | ~31 ft |
| **Duljina lubanje** | **3.2 m** | ~10 ft |
| **Procijenjena masa** | **~35 t** | ~77,161 lb |
| **Bounding Box (`[W, H, L]`)** | `[54.0, 9.5, 32.0]` | — |

> **Napomena o skali:** Roughly 1/3 Vhagar's length and ~half Meleys's bulk; compact, gleaming, fiercely resilient.

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Horse / Regal Ornate
- **Građa tijela:** Widely acclaimed as the most magnificent dragon ever seen—sleek, proud, harmoniously proportioned, gleaming like hammered gold in sunlight.
- **Glava i rogovi:** Refined regal skull with graceful swept-back golden horns and delicate crest ridges.
- **Vrat i rep:** Elegant arching golden neck; long graceful tail with bright metallic dorsal ridge.
- **Krila:** Stunning pale pink wing membranes that glow like stained glass against his metallic gold wing-arms.
- **Posebne značajke:** Shimmers like real bullion gold; deeply affectionate and fiercely loyal to Aegon II; extraordinary will to survive.

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Gleaming Metallic 24k Gold | `#D4A438` |
| Sekundarni akcenti | Iridescent Champagne & Rose-Gold | `#F0CC70` |
| Membrana krila | Luminous Pale Rose-Pink | `#D98A8A` |
| Oči | Radiant Golden Amber | `#FFBE2E` |
| Vatra (emissive) | Shimmering golden fire | `#FFA81A` |

- **Preporučeni PBR parametri:** `roughness: 0.3`, `metalness: 0.65`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **8.5/10** | **8.5/10** | **6.5/10** | **7.5/10** | **5.5/10** |

- **Stil borbe:** Fearless, scrappy, refuses to back down even against much larger dragons.
- **Zvuk / rika:** Clear, high-spirited, almost playful chirps when calm; fierce ringing roar in combat.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Sunfyre (The Golden) from House of the Dragon, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 32.0 meters nose-to-tail, 54.0 meters wingspan, 9.5 meters standing height. Skull archetype: Horse / Regal Ornate. Refined regal skull with graceful swept-back golden horns and delicate crest ridges. Body build: Widely acclaimed as the most magnificent dragon ever seen—sleek, proud, harmoniously proportioned, gleaming like hammered gold in sunlight. Elegant arching golden neck; long graceful tail with bright metallic dorsal ridge. Wings: Stunning pale pink wing membranes that glow like stained glass against his metallic gold wing-arms. Color & PBR materials: primary scales in Gleaming Metallic 24k Gold (#D4A438), secondary accents in Iridescent Champagne & Rose-Gold (#F0CC70), translucent leathery wing membranes in Luminous Pale Rose-Pink (#D98A8A), glowing eyes in Radiant Golden Amber (#FFBE2E). Surface roughness ~0.3, subtle metallic sheen ~0.65. Distinctive details: Shimmers like real bullion gold; deeply affectionate and fiercely loyal to Aegon II; extraordinary will to survive. Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Sunfyre (The Golden), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Refined regal skull with graceful swept-back golden horns and delicate crest ridges. Widely acclaimed as the most magnificent dragon ever seen—sleek, proud, harmoniously proportioned, gleaming like hammered gold in sunlight. Shimmers like real bullion gold; deeply affectionate and fiercely loyal to Aegon II; extraordinary will to survive. Palette: Gleaming Metallic 24k Gold (#D4A438), Iridescent Champagne & Rose-Gold (#F0CC70), wing membranes Luminous Pale Rose-Pink (#D98A8A), eyes Radiant Golden Amber. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (32.0m long, 54.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Sunfyre (The Golden), a massive 32.0-meter-long wyvern dragon with a 54.0-meter wingspan. Appearance: Gleaming Metallic 24k Gold scales, Luminous Pale Rose-Pink wings, Horse / Regal Ornate head, Shimmers like real bullion gold; deeply affectionate and fiercely loyal to Aegon II; extraordinary will to survive. Motion & combat behavior: Fearless, scrappy, refuses to back down even against much larger dragons. Breath weapon: unleashes Shimmering golden fire (#FFA81A) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Clear, high-spirited, almost playful chirps when calm; fierce ringing roar in combat. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Sunfyre - 01_main.jpg](../../reference-images/sunfyre/01_main.jpg) — `reference-images/sunfyre/01_main.jpg` (30.4 KB, [Izvor](https://www.thewrap.com/wp-content/uploads/2024/06/Sunfyre.jpg?width=1024&height=576&fit=bounds))
- ![Sunfyre - 02_ref_1.jpg](../../reference-images/sunfyre/02_ref_1.jpg) — `reference-images/sunfyre/02_ref_1.jpg` (70.3 KB, [Izvor](https://cdn.mos.cms.futurecdn.net/dEEPnYDDMPqKJdXLXKzqQi.jpg))
