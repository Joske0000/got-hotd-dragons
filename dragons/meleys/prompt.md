# Meleys — *The Red Queen*

> **Serijal:** House of the Dragon | **Frakcija:** The Blacks | **Kategorija veličine:** Large (Tier 2 - Veteran War Dragon)  
> **Jahači:** Alyssa Targaryen, Princess Rhaenys Targaryen  
> **Status:** Killed at Battle of Rook's Rest (HotD S2)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Meleys  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **58.0 m** | ~190 ft |
| **Raspon krila (wingspan)** | **96.0 m** | ~315 ft |
| **Visina u stajanju** | **16.5 m** | ~54 ft |
| **Duljina lubanje** | **5.2 m** | ~17 ft |
| **Procijenjena masa** | **~98 t** | ~216,051 lb |
| **Bounding Box (`[W, H, L]`)** | `[96.0, 16.5, 58.0]` | — |

> **Napomena o skali:** Roughly 2/3 Vhagar's length; fastest large dragon in Westeros, capable of matching Vhagar briefly in close combat.

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Horse / Crowned Regal Hybrid
- **Građa tijela:** Athletic, streamlined, deep-chested speedster with powerful wing musculature.
- **Glava i rogovi:** Unmistakable dramatic crown of long, spiky, thorn-like horns radiating around the back of her skull like a royal tiara.
- **Vrat i rep:** Graceful, sinewy, spiky neck; agile balanced tail for tight aerial turns.
- **Krila:** Huge, swept-back aerodynamic wings with glowing coral-pink membranes when backlit by the sun.
- **Posebne značajke:** Iconic spiked 'queen's crown' of horns; copper claws and belly plates; legendary top airspeed.

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Rich Scarlet Crimson | `#A82020` |
| Sekundarni akcenti | Bright Copper-Gold & Rose-Pink Underside | `#C97A4A` |
| Membrana krila | Translucent Coral-Pink & Deep Red | `#B84B4B` |
| Oči | Fierce Bright Copper-Gold | `#F0A830` |
| Vatra (emissive) | Furious bright scarlet-orange torrent | `#FF4D12` |

- **Preporučeni PBR parametri:** `roughness: 0.48`, `metalness: 0.22`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **9.5/10** | **9/10** | **8/10** | **8.5/10** | **9/10** |

- **Stil borbe:** High-speed hit-and-run dives, vicious talon rakes, fearless aerial dogfighting even against larger titans.
- **Zvuk / rika:** Fierce, resonant regal shriek-roar.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Meleys (The Red Queen) from House of the Dragon, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 58.0 meters nose-to-tail, 96.0 meters wingspan, 16.5 meters standing height. Skull archetype: Horse / Crowned Regal Hybrid. Unmistakable dramatic crown of long, spiky, thorn-like horns radiating around the back of her skull like a royal tiara. Body build: Athletic, streamlined, deep-chested speedster with powerful wing musculature. Graceful, sinewy, spiky neck; agile balanced tail for tight aerial turns. Wings: Huge, swept-back aerodynamic wings with glowing coral-pink membranes when backlit by the sun. Color & PBR materials: primary scales in Rich Scarlet Crimson (#A82020), secondary accents in Bright Copper-Gold & Rose-Pink Underside (#C97A4A), translucent leathery wing membranes in Translucent Coral-Pink & Deep Red (#B84B4B), glowing eyes in Fierce Bright Copper-Gold (#F0A830). Surface roughness ~0.48, subtle metallic sheen ~0.22. Distinctive details: Iconic spiked 'queen's crown' of horns; copper claws and belly plates; legendary top airspeed. Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Meleys (The Red Queen), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Unmistakable dramatic crown of long, spiky, thorn-like horns radiating around the back of her skull like a royal tiara. Athletic, streamlined, deep-chested speedster with powerful wing musculature. Iconic spiked 'queen's crown' of horns; copper claws and belly plates; legendary top airspeed. Palette: Rich Scarlet Crimson (#A82020), Bright Copper-Gold & Rose-Pink Underside (#C97A4A), wing membranes Translucent Coral-Pink & Deep Red (#B84B4B), eyes Fierce Bright Copper-Gold. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (58.0m long, 96.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Meleys (The Red Queen), a massive 58.0-meter-long wyvern dragon with a 96.0-meter wingspan. Appearance: Rich Scarlet Crimson scales, Translucent Coral-Pink & Deep Red wings, Horse / Crowned Regal Hybrid head, Iconic spiked 'queen's crown' of horns; copper claws and belly plates; legendary top airspeed. Motion & combat behavior: High-speed hit-and-run dives, vicious talon rakes, fearless aerial dogfighting even against larger titans. Breath weapon: unleashes Furious bright scarlet-orange torrent (#FF4D12) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Fierce, resonant regal shriek-roar. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Meleys - 01_main.jpg](../../reference-images/meleys/01_main.jpg) — `reference-images/meleys/01_main.jpg` (29.8 KB, [Izvor](https://www.thewrap.com/wp-content/uploads/2024/06/Meleys.jpg?width=1024&height=576&fit=bounds))
- ![Meleys - 02_ref_1.png](../../reference-images/meleys/02_ref_1.png) — `reference-images/meleys/02_ref_1.png` (494.5 KB, [Izvor](https://cdn.mos.cms.futurecdn.net/chTTiuZz5oVUAjLYhDmBUf.png))
- ![Meleys - 03_ref_2.jpg](../../reference-images/meleys/03_ref_2.jpg) — `reference-images/meleys/03_ref_2.jpg` (158.8 KB, [Izvor](https://assets-prd.ignimgs.com/2022/08/30/eve-best-princess-rhaenys-targaryen-1280-1661877423757.jpg))
