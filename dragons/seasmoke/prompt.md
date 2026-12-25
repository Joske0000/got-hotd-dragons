# Seasmoke — *The Pale Silver-Gray*

> **Serijal:** House of the Dragon | **Frakcija:** The Blacks | **Kategorija veličine:** Medium (Tier 3 - Agile Young Adult)  
> **Jahači:** Laenor Velaryon, Addam of Hull  
> **Status:** Active in HotD (Black Faction)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Seasmoke  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **34.0 m** | ~112 ft |
| **Raspon krila (wingspan)** | **56.0 m** | ~184 ft |
| **Visina u stajanju** | **9.8 m** | ~32 ft |
| **Duljina lubanje** | **3.4 m** | ~11 ft |
| **Procijenjena masa** | **~38 t** | ~83,775 lb |
| **Bounding Box (`[W, H, L]`)** | `[56.0, 9.8, 34.0]` | — |

> **Napomena o skali:** Mid-sized agile combat dragon; comparable in overall size to Drogon S6/S7 and Sunfyre, built for speed.

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Classic Valyrian / Dinosaur-Agile
- **Građa tijela:** Lean, muscular, athletic war-dragon build; shares anatomical lineage cues with Drogon/Dreamfyre.
- **Glava i rogovi:** Sharp angular skull with neat rows of pale horns and cheek spines; alert, expressive predator posture.
- **Vrat i rep:** Flexible athletic neck with sharp dorsal fin-spines; balanced maneuverable tail.
- **Krila:** Sleek silver-gray wings with subtle rosy translucency in sunlight.
- **Posebne značajke:** Restless, proud, combat-tested at the Stepstones; actively chooses his own rider (Addam of Hull).

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Pale Silver-Gray & Sea-Mist | `#9BA3AB` |
| Sekundarni akcenti | Soft Blush-Pink & Pale Pearl Underside | `#C4B4B4` |
| Membrana krila | Translucent Dusty Rose-Gray | `#8A838A` |
| Oči | Bright Pale Amber-Gold | `#D9A84E` |
| Vatra (emissive) | Hot bright orange-yellow flame | `#FF7A1F` |

- **Preporučeni PBR parametri:** `roughness: 0.5`, `metalness: 0.25`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **9/10** | **9/10** | **6.5/10** | **7.5/10** | **8/10** |

- **Stil borbe:** Acrobatic aerial strafing, canyon weaving, rapid flanking maneuvers.
- **Zvuk / rika:** Crisp, resonant, agile war-cry.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Seasmoke (The Pale Silver-Gray) from House of the Dragon, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 34.0 meters nose-to-tail, 56.0 meters wingspan, 9.8 meters standing height. Skull archetype: Classic Valyrian / Dinosaur-Agile. Sharp angular skull with neat rows of pale horns and cheek spines; alert, expressive predator posture. Body build: Lean, muscular, athletic war-dragon build; shares anatomical lineage cues with Drogon/Dreamfyre. Flexible athletic neck with sharp dorsal fin-spines; balanced maneuverable tail. Wings: Sleek silver-gray wings with subtle rosy translucency in sunlight. Color & PBR materials: primary scales in Pale Silver-Gray & Sea-Mist (#9BA3AB), secondary accents in Soft Blush-Pink & Pale Pearl Underside (#C4B4B4), translucent leathery wing membranes in Translucent Dusty Rose-Gray (#8A838A), glowing eyes in Bright Pale Amber-Gold (#D9A84E). Surface roughness ~0.5, subtle metallic sheen ~0.25. Distinctive details: Restless, proud, combat-tested at the Stepstones; actively chooses his own rider (Addam of Hull). Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Seasmoke (The Pale Silver-Gray), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Sharp angular skull with neat rows of pale horns and cheek spines; alert, expressive predator posture. Lean, muscular, athletic war-dragon build; shares anatomical lineage cues with Drogon/Dreamfyre. Restless, proud, combat-tested at the Stepstones; actively chooses his own rider (Addam of Hull). Palette: Pale Silver-Gray & Sea-Mist (#9BA3AB), Soft Blush-Pink & Pale Pearl Underside (#C4B4B4), wing membranes Translucent Dusty Rose-Gray (#8A838A), eyes Bright Pale Amber-Gold. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (34.0m long, 56.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Seasmoke (The Pale Silver-Gray), a massive 34.0-meter-long wyvern dragon with a 56.0-meter wingspan. Appearance: Pale Silver-Gray & Sea-Mist scales, Translucent Dusty Rose-Gray wings, Classic Valyrian / Dinosaur-Agile head, Restless, proud, combat-tested at the Stepstones; actively chooses his own rider (Addam of Hull). Motion & combat behavior: Acrobatic aerial strafing, canyon weaving, rapid flanking maneuvers. Breath weapon: unleashes Hot bright orange-yellow flame (#FF7A1F) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Crisp, resonant, agile war-cry. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Seasmoke - 01_main.jpg](../../reference-images/seasmoke/01_main.jpg) — `reference-images/seasmoke/01_main.jpg` (56.2 KB, [Izvor](https://www.thewrap.com/wp-content/uploads/2024/06/Seasmoke.jpg?width=1024&height=576&fit=bounds))
- ![Seasmoke - 02_ref_1.jpg](../../reference-images/seasmoke/02_ref_1.jpg) — `reference-images/seasmoke/02_ref_1.jpg` (1047.5 KB, [Izvor](https://cdn.mos.cms.futurecdn.net/tAPZys2D56F2pZ8jAakH2B.jpg))
- ![Seasmoke - 03_ref_2.jpg](../../reference-images/seasmoke/03_ref_2.jpg) — `reference-images/seasmoke/03_ref_2.jpg` (48.1 KB, [Izvor](https://images.production.immediate.co.uk/volatile/sites/3/2024/06/0727HOTDS02-29e5d07.jpg?quality=90&fit=700,467))
