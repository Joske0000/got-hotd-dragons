# Vermax — *Jacaerys's Mount*

> **Serijal:** House of the Dragon | **Frakcija:** The Blacks | **Kategorija veličine:** Small (Tier 4 - Adolescent)  
> **Jahači:** Prince Jacaerys Velaryon  
> **Status:** Active in HotD S2 (Black Faction)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Vermax  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **22.0 m** | ~72 ft |
| **Raspon krila (wingspan)** | **36.0 m** | ~118 ft |
| **Visina u stajanju** | **6.2 m** | ~20 ft |
| **Duljina lubanje** | **2.2 m** | ~7 ft |
| **Procijenjena masa** | **~14 t** | ~30,864 lb |
| **Bounding Box (`[W, H, L]`)** | `[36.0, 6.2, 22.0]` | — |

> **Napomena o skali:** Adolescent dragon—fast and capable of long northern flights (Winterfell), still far smaller than adult war dragons.

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Dinosaur / Juvenile Stout
- **Građa tijela:** Stout, energetic adolescent dragon; thicker neck and chest than Moondancer or Arrax.
- **Glava i rogovi:** Short, sturdy juvenile saurian snout with developing ridged horns and pale orange throat plates.
- **Vrat i rep:** Compact muscular neck; medium spiked tail.
- **Krila:** Strong olive-green wings with warm orange-brown membranes.
- **Posebne značajke:** Thrives in long-distance flights; dislikes cold/snowy climates; bold, spirited temperament.

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Olive-Forest Green | `#465E3D` |
| Sekundarni akcenti | Pale Orange-Tan & Warm Ochre Plates | `#B57845` |
| Membrana krila | Muted Burnt-Orange & Olive | `#8A5B36` |
| Oči | Bright Amber-Yellow | `#E3A82B` |
| Vatra (emissive) | Bright fiery orange | `#FF7315` |

- **Preporučeni PBR parametri:** `roughness: 0.58`, `metalness: 0.14`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **8.5/10** | **8.5/10** | **5/10** | **6/10** | **4/10** |

- **Stil borbe:** Low-altitude swift passes, messenger & escort sorties.
- **Zvuk / rika:** Energetic, sharp adolescent roar.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Vermax (Jacaerys's Mount) from House of the Dragon, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 22.0 meters nose-to-tail, 36.0 meters wingspan, 6.2 meters standing height. Skull archetype: Dinosaur / Juvenile Stout. Short, sturdy juvenile saurian snout with developing ridged horns and pale orange throat plates. Body build: Stout, energetic adolescent dragon; thicker neck and chest than Moondancer or Arrax. Compact muscular neck; medium spiked tail. Wings: Strong olive-green wings with warm orange-brown membranes. Color & PBR materials: primary scales in Olive-Forest Green (#465E3D), secondary accents in Pale Orange-Tan & Warm Ochre Plates (#B57845), translucent leathery wing membranes in Muted Burnt-Orange & Olive (#8A5B36), glowing eyes in Bright Amber-Yellow (#E3A82B). Surface roughness ~0.58, subtle metallic sheen ~0.14. Distinctive details: Thrives in long-distance flights; dislikes cold/snowy climates; bold, spirited temperament. Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Vermax (Jacaerys's Mount), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Short, sturdy juvenile saurian snout with developing ridged horns and pale orange throat plates. Stout, energetic adolescent dragon; thicker neck and chest than Moondancer or Arrax. Thrives in long-distance flights; dislikes cold/snowy climates; bold, spirited temperament. Palette: Olive-Forest Green (#465E3D), Pale Orange-Tan & Warm Ochre Plates (#B57845), wing membranes Muted Burnt-Orange & Olive (#8A5B36), eyes Bright Amber-Yellow. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (22.0m long, 36.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Vermax (Jacaerys's Mount), a massive 22.0-meter-long wyvern dragon with a 36.0-meter wingspan. Appearance: Olive-Forest Green scales, Muted Burnt-Orange & Olive wings, Dinosaur / Juvenile Stout head, Thrives in long-distance flights; dislikes cold/snowy climates; bold, spirited temperament. Motion & combat behavior: Low-altitude swift passes, messenger & escort sorties. Breath weapon: unleashes Bright fiery orange (#FF7315) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Energetic, sharp adolescent roar. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Vermax - 01_main.jpg](../../reference-images/vermax/01_main.jpg) — `reference-images/vermax/01_main.jpg` (61.4 KB, [Izvor](https://www.thewrap.com/wp-content/uploads/2024/06/Vermax.jpg?width=1024&height=576&fit=bounds))
- ![Vermax - 02_ref_1.png](../../reference-images/vermax/02_ref_1.png) — `reference-images/vermax/02_ref_1.png` (694.7 KB, [Izvor](https://cdn.mos.cms.futurecdn.net/nEDMh8MjTJZp5Ff6e965PS.png))
- ![Vermax - 03_ref_2.jpg](../../reference-images/vermax/03_ref_2.jpg) — `reference-images/vermax/03_ref_2.jpg` (34.5 KB, [Izvor](https://images.production.immediate.co.uk/volatile/sites/3/2024/07/037301VHA9010COMPPXOV0011frame24R1-d05c13a-e1781787782154.jpg?quality=90&fit=700,385))
