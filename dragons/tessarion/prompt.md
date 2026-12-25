# Tessarion — *The Blue Queen*

> **Series:** House of the Dragon | **Faction:** The Greens | **Size category:** Small-Medium (Tier 4 - Young Agile War Dragon)  
> **Riders:** Prince Daeron Targaryen  
> **Status:** Active in HotD S2 Finale (Green Faction, Reach)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Tessarion  
> **Three.js build prompt for a local model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parameter | Metric (Three.js) | Imperial |
| :--- | :--- | :--- |
| **Length (snout → tail)** | **26.0 m** | ~85 ft |
| **Wingspan** | **44.0 m** | ~144 ft |
| **Standing height** | **7.5 m** | ~25 ft |
| **Skull length** | **2.6 m** | ~9 ft |
| **Procijenjena masa** | **~22 t** | ~48,501 lb |
| **Bounding Box (`[W, H, L]`)** | `[44.0, 7.5, 26.0]` | — |

> **Napomena o skali:** Young fighting-age dragon (~1/3 the size of Vermithor); trades bulk for blinding speed and agility.

---

## 2. Anatomy, colours and PBR materials

- **Tip lubanje (HotD / GoT klasifikacija):** Horse / Sleek Agile
- **Body build:** Sleek, youthful, hawk-like aerial build—compact torso with wide high-aspect-ratio wings for nimble maneuvering.
- **Head and horns:** Refined sleek head with copper-tinted swept horns and delicate crest.
- **Neck and tail:** Graceful slender cobalt neck; nimble whip-like tail.
- **Wings:** Deep blue leathery wings with metallic copper leading-edge claws.
- **Special features:** Unique cobalt-blue scales paired with copper belly/claws and cobalt-blue dragonfire.

### Colour palette (for textures and Three.js shaders)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primary scales | Vivid Cobalt & Royal Sapphire Blue | `#234E8E` |
| Secondary accents | Bright Burnished Copper Claws, Crest & Belly | `#B86B35` |
| Wing membrane | Deep Midnight-Cobalt Blue | `#1B3B6B` |
| Eyes | Brilliant Copper-Gold | `#E6942E` |
| Fire (emissive) | Distinctive vivid cobalt-blue flame | `#2E7DFF` |

- **Recommended PBR parameters:** `roughness: 0.42`, `metalness: 0.35`

---

## 3. Combat profile (for future video battles)

| Speed | Agility | Armour | Firepower | Experience |
| :---: | :---: | :---: | :---: | :---: |
| **9.5/10** | **9.5/10** | **5.5/10** | **7/10** | **6/10** |

- **Stil borbe:** High-speed scouting, rapid dive-bombing, agile aerial evasion.
- **Zvuk / rika:** Sharp, piercing, youthful clarion shriek.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Tessarion (The Blue Queen) from House of the Dragon, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 26.0 meters nose-to-tail, 44.0 meters wingspan, 7.5 meters standing height. Skull archetype: Horse / Sleek Agile. Refined sleek head with copper-tinted swept horns and delicate crest. Body build: Sleek, youthful, hawk-like aerial build—compact torso with wide high-aspect-ratio wings for nimble maneuvering. Graceful slender cobalt neck; nimble whip-like tail. Wings: Deep blue leathery wings with metallic copper leading-edge claws. Color & PBR materials: primary scales in Vivid Cobalt & Royal Sapphire Blue (#234E8E), secondary accents in Bright Burnished Copper Claws, Crest & Belly (#B86B35), translucent leathery wing membranes in Deep Midnight-Cobalt Blue (#1B3B6B), glowing eyes in Brilliant Copper-Gold (#E6942E). Surface roughness ~0.42, subtle metallic sheen ~0.35. Distinctive details: Unique cobalt-blue scales paired with copper belly/claws and cobalt-blue dragonfire. Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Tessarion (The Blue Queen), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Refined sleek head with copper-tinted swept horns and delicate crest. Sleek, youthful, hawk-like aerial build—compact torso with wide high-aspect-ratio wings for nimble maneuvering. Unique cobalt-blue scales paired with copper belly/claws and cobalt-blue dragonfire. Palette: Vivid Cobalt & Royal Sapphire Blue (#234E8E), Bright Burnished Copper Claws, Crest & Belly (#B86B35), wing membranes Deep Midnight-Cobalt Blue (#1B3B6B), eyes Brilliant Copper-Gold. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (26.0m long, 44.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Tessarion (The Blue Queen), a massive 26.0-meter-long wyvern dragon with a 44.0-meter wingspan. Appearance: Vivid Cobalt & Royal Sapphire Blue scales, Deep Midnight-Cobalt Blue wings, Horse / Sleek Agile head, Unique cobalt-blue scales paired with copper belly/claws and cobalt-blue dragonfire. Motion & combat behavior: High-speed scouting, rapid dive-bombing, agile aerial evasion. Breath weapon: unleashes Distinctive vivid cobalt-blue flame (#2E7DFF) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Sharp, piercing, youthful clarion shriek. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Tessarion - 01_main.png](../../reference-images/tessarion/01_main.png) — `reference-images/tessarion/01_main.png` (109.5 KB, [Izvor](https://images.production.immediate.co.uk/volatile/sites/3/2024/07/Screenshot-2024-07-31-at-12.51.38-c837186.png?quality=90&fit=700,397))
- ![Tessarion - 02_ref_1.jpg](../../reference-images/tessarion/02_ref_1.jpg) — `reference-images/tessarion/02_ref_1.jpg` (58.7 KB, [Izvor](https://www.denofgeek.com/wp-content/uploads/2024/06/house-of-the-dragon_3.jpg?resize=1024,576))