# Caraxes — *The Blood Wyrm*

> **Serijal:** House of the Dragon | **Frakcija:** The Blacks | **Kategorija veličine:** Large-Elongated (Tier 2 - Apex Duelist)  
> **Jahači:** Aemon Targaryen, Daemon Targaryen  
> **Status:** Active in HotD (Black Faction)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Caraxes  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **66.0 m** | ~217 ft |
| **Raspon krila (wingspan)** | **102.0 m** | ~335 ft |
| **Visina u stajanju** | **16.0 m** | ~52 ft |
| **Duljina lubanje** | **4.8 m** | ~16 ft |
| **Procijenjena masa** | **~88 t** | ~194,005 lb |
| **Bounding Box (`[W, H, L]`)** | `[102.0, 16.0, 66.0]` | — |

> **Napomena o skali:** Exceptionally long serpentine neck and tail (~66m total length) with a lean, whip-like torso (~half Vhagar's mass).

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Canine / Serpentine Mutant
- **Građa tijela:** Unmistakable mutated serpentine physique—hyper-elongated neck, narrow sinuous body, and secondary wing-fins on his hind legs.
- **Glava i rogovi:** Feral canine-like angular skull with dramatic swept-back curved horns and sharp predatory jaws.
- **Vrat i rep:** Extraordinarily long, flexible snake-like neck allowing 180-degree strikes; ultra-long whip tail.
- **Krila:** Large primary bat-like wings PLUS unique smaller stabilizer wing-membranes attached to his hind legs (four-winged silhouette in flight).
- **Posebne značajke:** Double-winged hind legs, serpentine neck, high-pitched dolphin/whistle-like screeching roar (deviated trachea).

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Deep Blood Crimson & Scarlet | `#8C1919` |
| Sekundarni akcenti | Dark Oxblood & Charred Black-Red | `#4A0E0E` |
| Membrana krila | Veined Dark Crimson-Red | `#6B1414` |
| Oči | Piercing Burning Yellow-Orange | `#F5A623` |
| Vatra (emissive) | Intense scorching crimson-orange fire | `#FF3B00` |

- **Preporučeni PBR parametri:** `roughness: 0.55`, `metalness: 0.15`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **9/10** | **9.5/10** | **7.5/10** | **9/10** | **10/10** |

- **Stil borbe:** Hyper-aggressive aerial dogfighter; uses insane maneuverability and long neck to latch onto larger dragons' throats.
- **Zvuk / rika:** Iconic eerie high-pitched metallic screech and wheezing whistle—totally unique among all dragons.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Caraxes (The Blood Wyrm) from House of the Dragon, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 66.0 meters nose-to-tail, 102.0 meters wingspan, 16.0 meters standing height. Skull archetype: Canine / Serpentine Mutant. Feral canine-like angular skull with dramatic swept-back curved horns and sharp predatory jaws. Body build: Unmistakable mutated serpentine physique—hyper-elongated neck, narrow sinuous body, and secondary wing-fins on his hind legs. Extraordinarily long, flexible snake-like neck allowing 180-degree strikes; ultra-long whip tail. Wings: Large primary bat-like wings PLUS unique smaller stabilizer wing-membranes attached to his hind legs (four-winged silhouette in flight). Color & PBR materials: primary scales in Deep Blood Crimson & Scarlet (#8C1919), secondary accents in Dark Oxblood & Charred Black-Red (#4A0E0E), translucent leathery wing membranes in Veined Dark Crimson-Red (#6B1414), glowing eyes in Piercing Burning Yellow-Orange (#F5A623). Surface roughness ~0.55, subtle metallic sheen ~0.15. Distinctive details: Double-winged hind legs, serpentine neck, high-pitched dolphin/whistle-like screeching roar (deviated trachea). Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Caraxes (The Blood Wyrm), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Feral canine-like angular skull with dramatic swept-back curved horns and sharp predatory jaws. Unmistakable mutated serpentine physique—hyper-elongated neck, narrow sinuous body, and secondary wing-fins on his hind legs. Double-winged hind legs, serpentine neck, high-pitched dolphin/whistle-like screeching roar (deviated trachea). Palette: Deep Blood Crimson & Scarlet (#8C1919), Dark Oxblood & Charred Black-Red (#4A0E0E), wing membranes Veined Dark Crimson-Red (#6B1414), eyes Piercing Burning Yellow-Orange. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (66.0m long, 102.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Caraxes (The Blood Wyrm), a massive 66.0-meter-long wyvern dragon with a 102.0-meter wingspan. Appearance: Deep Blood Crimson & Scarlet scales, Veined Dark Crimson-Red wings, Canine / Serpentine Mutant head, Double-winged hind legs, serpentine neck, high-pitched dolphin/whistle-like screeching roar (deviated trachea). Motion & combat behavior: Hyper-aggressive aerial dogfighter; uses insane maneuverability and long neck to latch onto larger dragons' throats. Breath weapon: unleashes Intense scorching crimson-orange fire (#FF3B00) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Iconic eerie high-pitched metallic screech and wheezing whistle—totally unique among all dragons. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Caraxes - 01_main.jpg](../../reference-images/caraxes/01_main.jpg) — `reference-images/caraxes/01_main.jpg` (43.1 KB, [Izvor](https://www.thewrap.com/wp-content/uploads/2024/06/Caraxes.jpg?width=990&height=557&fit=bounds))
- ![Caraxes - 02_ref_1.png](../../reference-images/caraxes/02_ref_1.png) — `reference-images/caraxes/02_ref_1.png` (579.4 KB, [Izvor](https://cdn.mos.cms.futurecdn.net/aJmRLmw8A86SFHLLe3cJoY.png))
- ![Caraxes - 03_ref_2.jpg](../../reference-images/caraxes/03_ref_2.jpg) — `reference-images/caraxes/03_ref_2.jpg` (44.8 KB, [Izvor](https://www.denofgeek.com/wp-content/uploads/2022/09/house-of-the-dragon-2.jpg?resize=768%2C432))
