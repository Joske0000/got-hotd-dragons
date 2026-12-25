# Arrax — *The Pearlescent Youngster*

> **Series:** House of the Dragon | **Faction:** The Blacks | **Size category:** Small (Tier 4 - Adolescent)  
> **Riders:** Prince Lucerys Velaryon  
> **Status:** Killed by Vhagar over Shipbreaker Bay (HotD S1)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Arrax  
> **Three.js build prompt for a local model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parameter | Metric (Three.js) | Imperial |
| :--- | :--- | :--- |
| **Length (snout → tail)** | **18.0 m** | ~59 ft |
| **Wingspan** | **30.0 m** | ~98 ft |
| **Standing height** | **5.0 m** | ~16 ft |
| **Skull length** | **1.8 m** | ~6 ft |
| **Procijenjena masa** | **~8.5 t** | ~18,739 lb |
| **Bounding Box (`[W, H, L]`)** | `[30.0, 5.0, 18.0]` | — |

> **Napomena o skali:** Iconic scale reference: ~1/5 the length of Vhagar during the Storm's End storm chase—dwarfed completely by Vhagar's jaws.

---

## 2. Anatomy, colours and PBR materials

- **Tip lubanje (HotD / GoT klasifikacija):** Horse / Delicate Juvenile
- **Body build:** Slender, graceful, youthful dragon; delicate bone structure compared to war-hardened veterans.
- **Head and horns:** Delicate smooth equine-like juvenile skull with golden crest ridges and bright golden eyes.
- **Neck and tail:** Slender pearlescent neck; long thin tail.
- **Wings:** Nimble pearlescent wings built for agile canyon dodging, overwhelmed by heavy storm gales.
- **Special features:** Gleaming pearl-white and gold livery; tragic symbol of the size disparity between young dragons and Vhagar.

### Colour palette (for textures and Three.js shaders)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primary scales | Pearlescent White & Ivory | `#DDDAD2` |
| Secondary accents | Burnished Gold Chest, Horns & Frills | `#C8A048` |
| Wing membrane | Pale Translucent Ivory-Gold | `#CFC4A8` |
| Eyes | Luminous Golden-Yellow | `#F2C037` |
| Fire (emissive) | Bright golden-yellow defensive flame | `#FF9E1B` |

- **Recommended PBR parameters:** `roughness: 0.4`, `metalness: 0.25`

---

## 3. Combat profile (for future video battles)

| Speed | Agility | Armour | Firepower | Experience |
| :---: | :---: | :---: | :---: | :---: |
| **9/10** | **9.5/10** | **3.5/10** | **5/10** | **2/10** |

- **Stil borbe:** Evasive darting, tight terrain weaving, defensive flame bursts.
- **Zvuk / rika:** High, panicked, youthful shriek-roar.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Arrax (The Pearlescent Youngster) from House of the Dragon, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 18.0 meters nose-to-tail, 30.0 meters wingspan, 5.0 meters standing height. Skull archetype: Horse / Delicate Juvenile. Delicate smooth equine-like juvenile skull with golden crest ridges and bright golden eyes. Body build: Slender, graceful, youthful dragon; delicate bone structure compared to war-hardened veterans. Slender pearlescent neck; long thin tail. Wings: Nimble pearlescent wings built for agile canyon dodging, overwhelmed by heavy storm gales. Color & PBR materials: primary scales in Pearlescent White & Ivory (#DDDAD2), secondary accents in Burnished Gold Chest, Horns & Frills (#C8A048), translucent leathery wing membranes in Pale Translucent Ivory-Gold (#CFC4A8), glowing eyes in Luminous Golden-Yellow (#F2C037). Surface roughness ~0.4, subtle metallic sheen ~0.25. Distinctive details: Gleaming pearl-white and gold livery; tragic symbol of the size disparity between young dragons and Vhagar. Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Arrax (The Pearlescent Youngster), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Delicate smooth equine-like juvenile skull with golden crest ridges and bright golden eyes. Slender, graceful, youthful dragon; delicate bone structure compared to war-hardened veterans. Gleaming pearl-white and gold livery; tragic symbol of the size disparity between young dragons and Vhagar. Palette: Pearlescent White & Ivory (#DDDAD2), Burnished Gold Chest, Horns & Frills (#C8A048), wing membranes Pale Translucent Ivory-Gold (#CFC4A8), eyes Luminous Golden-Yellow. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (18.0m long, 30.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Arrax (The Pearlescent Youngster), a massive 18.0-meter-long wyvern dragon with a 30.0-meter wingspan. Appearance: Pearlescent White & Ivory scales, Pale Translucent Ivory-Gold wings, Horse / Delicate Juvenile head, Gleaming pearl-white and gold livery; tragic symbol of the size disparity between young dragons and Vhagar. Motion & combat behavior: Evasive darting, tight terrain weaving, defensive flame bursts. Breath weapon: unleashes Bright golden-yellow defensive flame (#FF9E1B) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: High, panicked, youthful shriek-roar. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Arrax - 01_main.jpg](../../reference-images/arrax/01_main.jpg) — `reference-images/arrax/01_main.jpg` (28.1 KB, [Izvor](https://www.thewrap.com/wp-content/uploads/2024/06/Arrax.jpg?width=1024&height=576&fit=bounds))
- ![Arrax - 02_ref_1.png](../../reference-images/arrax/02_ref_1.png) — `reference-images/arrax/02_ref_1.png` (763.2 KB, [Izvor](https://cdn.mos.cms.futurecdn.net/CJhtVytjUMhAhGaXvMPyiX.png))