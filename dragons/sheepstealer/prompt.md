# Sheepstealer — *The Wild Mud-Dragon*

> **Serijal:** House of the Dragon | **Frakcija:** Wild / Unaligned | **Kategorija veličine:** Medium-Large (Tier 3 - Rugged Wild Adult)  
> **Jahači:** Unclaimed in S2 (tracked by Rhaena Targaryen; Nettles in book)  
> **Status:** Active in HotD S2 (Wild, in the Vale)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Sheepstealer  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **44.0 m** | ~144 ft |
| **Raspon krila (wingspan)** | **74.0 m** | ~243 ft |
| **Visina u stajanju** | **12.5 m** | ~41 ft |
| **Duljina lubanje** | **4.0 m** | ~13 ft |
| **Procijenjena masa** | **~58 t** | ~127,867 lb |
| **Bounding Box (`[W, H, L]`)** | `[74.0, 12.5, 44.0]` | — |

> **Napomena o skali:** HotD S2 production scale ~145 ft (~44 m) long; lean, rugged, wild-grown build.

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Canine / Feral Scavenger
- **Građa tijela:** Wiry, rugged, untamed feral physique—never pampered in a pit, covered in dirt, soot, and rock scrapes.
- **Glava i rogovi:** Sharp, jagged, asymmetrical wild horns; wolfish predatory snout stained with soot and blood from livestock.
- **Vrat i rep:** Sinewy rough-scaled neck; scarred jagged tail.
- **Krila:** Broad, rugged, dirt-dusted wings suited for mountain thermals in the Vale.
- **Posebne značajke:** Camouflages naturally against rocky cliffs and mud; untamed, unpredictable body language.

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Muddy Earth Brown & Drab Clay | `#5C4938` |
| Sekundarni akcenti | Dusty Ochre & Sooty Charcoal | `#7D6852` |
| Membrana krila | Dull Weathered Bark-Brown | `#4A3A2C` |
| Oči | Wild Piercing Amber-Yellow | `#D9A426` |
| Vatra (emissive) | Smoky, hot orange-yellow fire | `#FF7714` |

- **Preporučeni PBR parametri:** `roughness: 0.88`, `metalness: 0.05`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **8/10** | **8/10** | **7/10** | **7.5/10** | **7.5/10** |

- **Stil borbe:** Cunning, territorial ambush hunter; fights dirty to survive.
- **Zvuk / rika:** Harsh, feral, raspy snarl-roar.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Sheepstealer (The Wild Mud-Dragon) from House of the Dragon, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 44.0 meters nose-to-tail, 74.0 meters wingspan, 12.5 meters standing height. Skull archetype: Canine / Feral Scavenger. Sharp, jagged, asymmetrical wild horns; wolfish predatory snout stained with soot and blood from livestock. Body build: Wiry, rugged, untamed feral physique—never pampered in a pit, covered in dirt, soot, and rock scrapes. Sinewy rough-scaled neck; scarred jagged tail. Wings: Broad, rugged, dirt-dusted wings suited for mountain thermals in the Vale. Color & PBR materials: primary scales in Muddy Earth Brown & Drab Clay (#5C4938), secondary accents in Dusty Ochre & Sooty Charcoal (#7D6852), translucent leathery wing membranes in Dull Weathered Bark-Brown (#4A3A2C), glowing eyes in Wild Piercing Amber-Yellow (#D9A426). Surface roughness ~0.88, subtle metallic sheen ~0.05. Distinctive details: Camouflages naturally against rocky cliffs and mud; untamed, unpredictable body language. Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Sheepstealer (The Wild Mud-Dragon), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Sharp, jagged, asymmetrical wild horns; wolfish predatory snout stained with soot and blood from livestock. Wiry, rugged, untamed feral physique—never pampered in a pit, covered in dirt, soot, and rock scrapes. Camouflages naturally against rocky cliffs and mud; untamed, unpredictable body language. Palette: Muddy Earth Brown & Drab Clay (#5C4938), Dusty Ochre & Sooty Charcoal (#7D6852), wing membranes Dull Weathered Bark-Brown (#4A3A2C), eyes Wild Piercing Amber-Yellow. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (44.0m long, 74.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Sheepstealer (The Wild Mud-Dragon), a massive 44.0-meter-long wyvern dragon with a 74.0-meter wingspan. Appearance: Muddy Earth Brown & Drab Clay scales, Dull Weathered Bark-Brown wings, Canine / Feral Scavenger head, Camouflages naturally against rocky cliffs and mud; untamed, unpredictable body language. Motion & combat behavior: Cunning, territorial ambush hunter; fights dirty to survive. Breath weapon: unleashes Smoky, hot orange-yellow fire (#FF7714) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Harsh, feral, raspy snarl-roar. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Sheepstealer - 01_main.jpg](../../reference-images/sheepstealer/01_main.jpg) — `reference-images/sheepstealer/01_main.jpg` (117.0 KB, [Izvor](https://images.production.immediate.co.uk/volatile/sites/3/2026/06/025307MAF9020COMPPXOV0013frame18R1-1-5be916b-e1781788121332.jpg?quality=90&resize=980,654))
- ![Sheepstealer - 02_ref_1.png](../../reference-images/sheepstealer/02_ref_1.png) — `reference-images/sheepstealer/02_ref_1.png` (450.7 KB, [Izvor](https://cdn.mos.cms.futurecdn.net/YTwuTfvcxa5zeucoghqVPa.png))
