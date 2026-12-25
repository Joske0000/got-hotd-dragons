# Balerion — *The Black Dread*

> **Serijal:** House of the Dragon (lore/skull), Game of Thrones (skull) | **Frakcija:** House Targaryen (Pre-Dance) | **Kategorija veličine:** Colossal (Tier 0 - Apex Legend)  
> **Jahači:** Aegon I Targaryen, Maegor I Targaryen, Princess Aerea Targaryen, Viserys I Targaryen  
> **Status:** Deceased (old age, ~208 years old)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Balerion  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **125.0 m** | ~410 ft |
| **Raspon krila (wingspan)** | **205.0 m** | ~673 ft |
| **Visina u stajanju** | **34.0 m** | ~112 ft |
| **Duljina lubanje** | **11.5 m** | ~38 ft |
| **Procijenjena masa** | **~420 t** | ~925,932 lb |
| **Bounding Box (`[W, H, L]`)** | `[205.0, 34.0, 125.0]` | — |

> **Napomena o skali:** Lore & skull-extrapolated peak size (~35–40% larger than Vhagar). Jaws could swallow a mammoth whole; shadow engulfed entire towns.

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Dinosaur / Ancient Theropod (Apex)
- **Građa tijela:** Titanic, barrel-chested, overwhelmingly muscular, prehistoric apex predator.
- **Glava i rogovi:** Enormous heavy-jawed skull (larger than a carriage), thick jagged obsidian horns sweeping back like a crown, massive fang-like black teeth the size of longswords.
- **Vrat i rep:** Thick, armored, pillar-like neck; heavy spiked tail capable of shattering stone towers.
- **Krila:** Monstrous bat-like leathery wings with thick scarred leading edges and massive wing-claws; beats create gale-force windstorms.
- **Posebne značajke:** Black bones and teeth infused with high iron content; ancient battle scars from Valyria and his mysterious trip with Aerea.

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Obsidian Pitch Black | `#121316` |
| Sekundarni akcenti | Charred Charcoal & Iron-Gray | `#2A2D34` |
| Membrana krila | Smoky Dark Slate Black | `#1A181B` |
| Oči | Glowing Molten Amber-Red | `#D94E1F` |
| Vatra (emissive) | Black fire shot through with swirling crimson-red | `#FF2A00` |

- **Preporučeni PBR parametri:** `roughness: 0.72`, `metalness: 0.18`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **4/10** | **3/10** | **10/10** | **10/10** | **10/10** |

- **Stil borbe:** Overwhelming brute force, apocalyptic black-flame breath capable of melting Harrenhal's stone towers, crushing aerial dives.
- **Zvuk / rika:** Earth-shaking subterranean bass roar that rattles armor and stone.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Balerion (The Black Dread) from House of the Dragon (lore/skull), Game of Thrones (skull), quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 125.0 meters nose-to-tail, 205.0 meters wingspan, 34.0 meters standing height. Skull archetype: Dinosaur / Ancient Theropod (Apex). Enormous heavy-jawed skull (larger than a carriage), thick jagged obsidian horns sweeping back like a crown, massive fang-like black teeth the size of longswords. Body build: Titanic, barrel-chested, overwhelmingly muscular, prehistoric apex predator. Thick, armored, pillar-like neck; heavy spiked tail capable of shattering stone towers. Wings: Monstrous bat-like leathery wings with thick scarred leading edges and massive wing-claws; beats create gale-force windstorms. Color & PBR materials: primary scales in Obsidian Pitch Black (#121316), secondary accents in Charred Charcoal & Iron-Gray (#2A2D34), translucent leathery wing membranes in Smoky Dark Slate Black (#1A181B), glowing eyes in Glowing Molten Amber-Red (#D94E1F). Surface roughness ~0.72, subtle metallic sheen ~0.18. Distinctive details: Black bones and teeth infused with high iron content; ancient battle scars from Valyria and his mysterious trip with Aerea. Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Balerion (The Black Dread), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Enormous heavy-jawed skull (larger than a carriage), thick jagged obsidian horns sweeping back like a crown, massive fang-like black teeth the size of longswords. Titanic, barrel-chested, overwhelmingly muscular, prehistoric apex predator. Black bones and teeth infused with high iron content; ancient battle scars from Valyria and his mysterious trip with Aerea. Palette: Obsidian Pitch Black (#121316), Charred Charcoal & Iron-Gray (#2A2D34), wing membranes Smoky Dark Slate Black (#1A181B), eyes Glowing Molten Amber-Red. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (125.0m long, 205.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Balerion (The Black Dread), a massive 125.0-meter-long wyvern dragon with a 205.0-meter wingspan. Appearance: Obsidian Pitch Black scales, Smoky Dark Slate Black wings, Dinosaur / Ancient Theropod (Apex) head, Black bones and teeth infused with high iron content; ancient battle scars from Valyria and his mysterious trip with Aerea. Motion & combat behavior: Overwhelming brute force, apocalyptic black-flame breath capable of melting Harrenhal's stone towers, crushing aerial dives. Breath weapon: unleashes Black fire shot through with swirling crimson-red (#FF2A00) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Earth-shaking subterranean bass roar that rattles armor and stone. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Balerion - 01_main.jpg](../../reference-images/balerion/01_main.jpg) — `reference-images/balerion/01_main.jpg` (2297.3 KB, [Izvor](https://cdn.mos.cms.futurecdn.net/SQQA7D9T2crsC9U33Edy6R.jpg))
