# Silverwing — *The Silver Queen's Mount*

> **Serijal:** House of the Dragon | **Frakcija:** The Blacks | **Kategorija veličine:** Gargantuan (Tier 2 - Ancient Giant)  
> **Jahači:** Queen Alysanne Targaryen, Ulf White  
> **Status:** Active in HotD (Black Faction)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Silverwing  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **68.0 m** | ~223 ft |
| **Raspon krila (wingspan)** | **115.0 m** | ~377 ft |
| **Visina u stajanju** | **18.5 m** | ~61 ft |
| **Duljina lubanje** | **6.0 m** | ~20 ft |
| **Procijenjena masa** | **~135 t** | ~297,621 lb |
| **Bounding Box (`[W, H, L]`)** | `[115.0, 18.5, 68.0]` | — |

> **Napomena o skali:** Mate of Vermithor; one of the oldest and largest dragons alive, slightly sleeker and smaller than Vermithor.

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Dinosaur / Sleek Armored
- **Građa tijela:** Large, graceful yet immensely powerful ancient dragon; cleaner, more aerodynamic silhouette than Vhagar.
- **Glava i rogovi:** Regal horned head with smooth silver-plated snout, sweeping symmetrical horns, and expressive intelligent eyes.
- **Vrat i rep:** Long, elegant, muscular neck; gracefully tapering spiked tail.
- **Krila:** Huge silver-toned wings that catch sunlight like polished steel in flight.
- **Posebne značajke:** Docile, curious demeanor toward riders; luminous silvery sheen contrasting sharply with Vermithor's bronze.

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Iridescent Pale Silver-Gray | `#B4BCC4` |
| Sekundarni akcenti | Cool Pewter & Frosted Pearl | `#D8DFE6` |
| Membrana krila | Translucent Pale Silver-White | `#9EA7B0` |
| Oči | Bright Pale Silver-Amber | `#D4C68E` |
| Vatra (emissive) | Brilliant white-gold core with bright orange edges | `#FFB347` |

- **Preporučeni PBR parametri:** `roughness: 0.42`, `metalness: 0.45`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **7/10** | **6.5/10** | **8.5/10** | **8.5/10** | **7.5/10** |

- **Stil borbe:** High-altitude soaring, coordinated flanking alongside Vermithor, sweeping aerial fire passes.
- **Zvuk / rika:** Clear, echoing resonant cry with a melodic metallic undertone.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Silverwing (The Silver Queen's Mount) from House of the Dragon, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 68.0 meters nose-to-tail, 115.0 meters wingspan, 18.5 meters standing height. Skull archetype: Dinosaur / Sleek Armored. Regal horned head with smooth silver-plated snout, sweeping symmetrical horns, and expressive intelligent eyes. Body build: Large, graceful yet immensely powerful ancient dragon; cleaner, more aerodynamic silhouette than Vhagar. Long, elegant, muscular neck; gracefully tapering spiked tail. Wings: Huge silver-toned wings that catch sunlight like polished steel in flight. Color & PBR materials: primary scales in Iridescent Pale Silver-Gray (#B4BCC4), secondary accents in Cool Pewter & Frosted Pearl (#D8DFE6), translucent leathery wing membranes in Translucent Pale Silver-White (#9EA7B0), glowing eyes in Bright Pale Silver-Amber (#D4C68E). Surface roughness ~0.42, subtle metallic sheen ~0.45. Distinctive details: Docile, curious demeanor toward riders; luminous silvery sheen contrasting sharply with Vermithor's bronze. Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Silverwing (The Silver Queen's Mount), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Regal horned head with smooth silver-plated snout, sweeping symmetrical horns, and expressive intelligent eyes. Large, graceful yet immensely powerful ancient dragon; cleaner, more aerodynamic silhouette than Vhagar. Docile, curious demeanor toward riders; luminous silvery sheen contrasting sharply with Vermithor's bronze. Palette: Iridescent Pale Silver-Gray (#B4BCC4), Cool Pewter & Frosted Pearl (#D8DFE6), wing membranes Translucent Pale Silver-White (#9EA7B0), eyes Bright Pale Silver-Amber. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (68.0m long, 115.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Silverwing (The Silver Queen's Mount), a massive 68.0-meter-long wyvern dragon with a 115.0-meter wingspan. Appearance: Iridescent Pale Silver-Gray scales, Translucent Pale Silver-White wings, Dinosaur / Sleek Armored head, Docile, curious demeanor toward riders; luminous silvery sheen contrasting sharply with Vermithor's bronze. Motion & combat behavior: High-altitude soaring, coordinated flanking alongside Vermithor, sweeping aerial fire passes. Breath weapon: unleashes Brilliant white-gold core with bright orange edges (#FFB347) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Clear, echoing resonant cry with a melodic metallic undertone. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Silverwing - 01_main.png](../../reference-images/silverwing/01_main.png) — `reference-images/silverwing/01_main.png` (774.6 KB, [Izvor](https://cdn.mos.cms.futurecdn.net/6UrTa4pQxsUgiSD9UNLUbD.png))
