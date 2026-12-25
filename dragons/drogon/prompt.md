# Drogon — *The Winged Shadow / Balerion Reborn*

> **Serijal:** Game of Thrones | **Frakcija:** House Targaryen (Daenerys) | **Kategorija veličine:** Medium-Large (Tier 3 - Prime Apex GoT Dragon)  
> **Jahači:** Daenerys Targaryen  
> **Status:** Alive (flew east after S8)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Drogon  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **42.0 m** | ~138 ft |
| **Raspon krila (wingspan)** | **64.0 m** | ~210 ft |
| **Visina u stajanju** | **12.5 m** | ~41 ft |
| **Duljina lubanje** | **4.2 m** | ~14 ft |
| **Procijenjena masa** | **~55 t** | ~121,253 lb |
| **Bounding Box (`[W, H, L]`)** | `[64.0, 12.5, 42.0]` | — |

> **Napomena o skali:** GoT S7-S8 practical VFX size ~40–45m length, ~64m wingspan (production cited '747-class' wingspan ~64–68m). Largest of Daenerys's trio.

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Classic Valyrian / Dinosaur-Fierce (Pixomondo GoT Blueprint)
- **Građa tijela:** Iconic muscular, balanced, ferocious war-dragon silhouette; broad chest, powerful talons, razor-sharp dorsal spikes.
- **Glava i rogovi:** Classic fierce triangular GoT skull with swept-back ribbed black horns tipped with crimson-red, sharp cheek-frill spikes.
- **Vrat i rep:** Muscular ridged neck with prominent red-tinted spinal fins; whip-strong spiked tail.
- **Krila:** Massive dark bat-like wings with rich crimson-red translucent membranes when backlit by fire or sunlight.
- **Posebne značajke:** Explosive concussive firebreath (melted the Iron Throne & Red Keep towers); black-and-red coloration mirroring Balerion.

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Coal Black & Deep Charcoal | `#1B1B1E` |
| Sekundarni akcenti | Blood-Red Horn & Spine Highlights | `#8A1C1C` |
| Membrana krila | Leathery Black-Red with Crimson Veining | `#4D1616` |
| Oči | Fiery Molten Red-Gold | `#E05A1E` |
| Vatra (emissive) | Explosive kinetic golden-orange firestream (~9m wide beam) capable of blasting masonry | `#FF6A00` |

- **Preporučeni PBR parametri:** `roughness: 0.62`, `metalness: 0.16`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **8.5/10** | **8.5/10** | **7.5/10** | **9.5/10** | **9/10** |

- **Stil borbe:** Relentless close-air support, devastating low-altitude strafing runs, ruthless precision strikes.
- **Zvuk / rika:** Iconic layered GoT dragon roar (lion, alligator, elephant, tortoise vocal synthesis).

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Drogon (The Winged Shadow / Balerion Reborn) from Game of Thrones, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 42.0 meters nose-to-tail, 64.0 meters wingspan, 12.5 meters standing height. Skull archetype: Classic Valyrian / Dinosaur-Fierce (Pixomondo GoT Blueprint). Classic fierce triangular GoT skull with swept-back ribbed black horns tipped with crimson-red, sharp cheek-frill spikes. Body build: Iconic muscular, balanced, ferocious war-dragon silhouette; broad chest, powerful talons, razor-sharp dorsal spikes. Muscular ridged neck with prominent red-tinted spinal fins; whip-strong spiked tail. Wings: Massive dark bat-like wings with rich crimson-red translucent membranes when backlit by fire or sunlight. Color & PBR materials: primary scales in Coal Black & Deep Charcoal (#1B1B1E), secondary accents in Blood-Red Horn & Spine Highlights (#8A1C1C), translucent leathery wing membranes in Leathery Black-Red with Crimson Veining (#4D1616), glowing eyes in Fiery Molten Red-Gold (#E05A1E). Surface roughness ~0.62, subtle metallic sheen ~0.16. Distinctive details: Explosive concussive firebreath (melted the Iron Throne & Red Keep towers); black-and-red coloration mirroring Balerion. Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Drogon (The Winged Shadow / Balerion Reborn), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Classic fierce triangular GoT skull with swept-back ribbed black horns tipped with crimson-red, sharp cheek-frill spikes. Iconic muscular, balanced, ferocious war-dragon silhouette; broad chest, powerful talons, razor-sharp dorsal spikes. Explosive concussive firebreath (melted the Iron Throne & Red Keep towers); black-and-red coloration mirroring Balerion. Palette: Coal Black & Deep Charcoal (#1B1B1E), Blood-Red Horn & Spine Highlights (#8A1C1C), wing membranes Leathery Black-Red with Crimson Veining (#4D1616), eyes Fiery Molten Red-Gold. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (42.0m long, 64.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Drogon (The Winged Shadow / Balerion Reborn), a massive 42.0-meter-long wyvern dragon with a 64.0-meter wingspan. Appearance: Coal Black & Deep Charcoal scales, Leathery Black-Red with Crimson Veining wings, Classic Valyrian / Dinosaur-Fierce (Pixomondo GoT Blueprint) head, Explosive concussive firebreath (melted the Iron Throne & Red Keep towers); black-and-red coloration mirroring Balerion. Motion & combat behavior: Relentless close-air support, devastating low-altitude strafing runs, ruthless precision strikes. Breath weapon: unleashes Explosive kinetic golden-orange firestream (~9m wide beam) capable of blasting masonry (#FF6A00) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Iconic layered GoT dragon roar (lion, alligator, elephant, tortoise vocal synthesis). Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Drogon - 01_main.jpg](../../reference-images/drogon/01_main.jpg) — `reference-images/drogon/01_main.jpg` (128.5 KB, [Izvor](https://hbowatch.com/wp-content/uploads/2012/04/Drogon-Game-of-Thrones.jpg))
