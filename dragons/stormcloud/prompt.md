# Stormcloud — *Aegon III's Hatchling*

> **Serijal:** House of the Dragon | **Frakcija:** The Blacks | **Kategorija veličine:** Hatchling (Tier 5 - Smallest Shown)  
> **Jahači:** Prince Aegon the Younger (Aegon III)  
> **Status:** Active in HotD S2 (Sent to the Vale)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Stormcloud  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **3.2 m** | ~10 ft |
| **Raspon krila (wingspan)** | **5.5 m** | ~18 ft |
| **Visina u stajanju** | **1.0 m** | ~3 ft |
| **Duljina lubanje** | **0.35 m** | ~1 ft |
| **Procijenjena masa** | **~0.09 t** | ~198 lb |
| **Bounding Box (`[W, H, L]`)** | `[5.5, 1.0, 3.2]` | — |

> **Napomena o skali:** Smallest dragon in HotD S2; Lady Jeyne Arryn jokes her hunting hounds are larger and fiercer.

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Dinosaur / Hatchling
- **Građa tijela:** Tiny, hound-sized hatchling with oversized feet, big eyes, and thin agile wings.
- **Glava i rogovi:** Tiny budding horn nubs, expressive puppy-like yet reptilian snout.
- **Vrat i rep:** Slender, quick-moving hatchling neck and whip-thin tail.
- **Krila:** Small leathery wings suited for hopping and short glides.
- **Posebne značajke:** Great scale-anchor at the bottom end of the Three.js lineup (~1/40th the length of Balerion!).

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Stormy Dark Charcoal & Slate Black | `#2B2F36` |
| Sekundarni akcenti | Ash-Gray & Subtle Silver-Blue Highlights | `#5A626E` |
| Membrana krila | Smoky Dark Gray | `#3B4048` |
| Oči | Bright Yellow-Amber | `#E8B535` |
| Vatra (emissive) | Small fierce sparks and short orange-flame puffs | `#FF851B` |

- **Preporučeni PBR parametri:** `roughness: 0.62`, `metalness: 0.12`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **5.5/10** | **9/10** | **1/10** | **2/10** | **1/10** |

- **Stil borbe:** Purely a hatchling; flees threats and puffs defensive fire.
- **Zvuk / rika:** High squeaking chirps and fierce tiny hisses.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Stormcloud (Aegon III's Hatchling) from House of the Dragon, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 3.2 meters nose-to-tail, 5.5 meters wingspan, 1.0 meters standing height. Skull archetype: Dinosaur / Hatchling. Tiny budding horn nubs, expressive puppy-like yet reptilian snout. Body build: Tiny, hound-sized hatchling with oversized feet, big eyes, and thin agile wings. Slender, quick-moving hatchling neck and whip-thin tail. Wings: Small leathery wings suited for hopping and short glides. Color & PBR materials: primary scales in Stormy Dark Charcoal & Slate Black (#2B2F36), secondary accents in Ash-Gray & Subtle Silver-Blue Highlights (#5A626E), translucent leathery wing membranes in Smoky Dark Gray (#3B4048), glowing eyes in Bright Yellow-Amber (#E8B535). Surface roughness ~0.62, subtle metallic sheen ~0.12. Distinctive details: Great scale-anchor at the bottom end of the Three.js lineup (~1/40th the length of Balerion!). Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Stormcloud (Aegon III's Hatchling), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Tiny budding horn nubs, expressive puppy-like yet reptilian snout. Tiny, hound-sized hatchling with oversized feet, big eyes, and thin agile wings. Great scale-anchor at the bottom end of the Three.js lineup (~1/40th the length of Balerion!). Palette: Stormy Dark Charcoal & Slate Black (#2B2F36), Ash-Gray & Subtle Silver-Blue Highlights (#5A626E), wing membranes Smoky Dark Gray (#3B4048), eyes Bright Yellow-Amber. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (3.2m long, 5.5m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Stormcloud (Aegon III's Hatchling), a massive 3.2-meter-long wyvern dragon with a 5.5-meter wingspan. Appearance: Stormy Dark Charcoal & Slate Black scales, Smoky Dark Gray wings, Dinosaur / Hatchling head, Great scale-anchor at the bottom end of the Three.js lineup (~1/40th the length of Balerion!). Motion & combat behavior: Purely a hatchling; flees threats and puffs defensive fire. Breath weapon: unleashes Small fierce sparks and short orange-flame puffs (#FF851B) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: High squeaking chirps and fierce tiny hisses. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- *(Referentne slike za QA još nisu dodane — vidi [Wiki](https://gameofthrones.fandom.com/wiki/Stormcloud))*
