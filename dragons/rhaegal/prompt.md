# Rhaegal — *The Green Dragon*

> **Serijal:** Game of Thrones | **Frakcija:** House Targaryen / North | **Kategorija veličine:** Medium (Tier 3 - Mature GoT Dragon)  
> **Jahači:** Jon Snow (Aegon Targaryen)  
> **Status:** Killed by Iron Fleet scorpions (GoT S8)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Rhaegal  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **36.0 m** | ~118 ft |
| **Raspon krila (wingspan)** | **55.0 m** | ~180 ft |
| **Visina u stajanju** | **10.5 m** | ~34 ft |
| **Duljina lubanje** | **3.6 m** | ~12 ft |
| **Procijenjena masa** | **~42 t** | ~92,593 lb |
| **Bounding Box (`[W, H, L]`)** | `[55.0, 10.5, 36.0]` | — |

> **Napomena o skali:** Second-largest of Daenerys's trio (~85% of Drogon's size; growth slightly slowed during Meereen captivity).

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Classic Valyrian (Pixomondo GoT Blueprint)
- **Građa tijela:** Athletic, leaner than Drogon, classic agile GoT war-dragon frame.
- **Glava i rogovi:** Classic triangular GoT head with slightly finer swept-back dark bronze horns and sharp cheek spikes.
- **Vrat i rep:** Lean muscular green-scaled neck with bronze dorsal spines; agile spiked tail.
- **Krila:** Strong dark-green wings with warm translucent olive-gold membranes.
- **Posebne značajke:** Emerald/jade coloration with bronze chest plates; ferocious aerial fighter at Winterfell against undead Viserion.

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Jade & Moss Forest Green | `#355E3B` |
| Sekundarni akcenti | Metallic Bronze & Warm Copper Underbelly | `#8B693B` |
| Membrana krila | Earthy Yellow-Orange & Olive-Green | `#7D7035` |
| Oči | Bright Bronze-Gold | `#D49B2A` |
| Vatra (emissive) | Vibrant orange-yellow fire shot with green-gold sparks | `#FF7700` |

- **Preporučeni PBR parametri:** `roughness: 0.55`, `metalness: 0.22`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **8.5/10** | **8.5/10** | **6.5/10** | **8.5/10** | **7.5/10** |

- **Stil borbe:** Swift aerial skirmisher, fierce close-quarters grappling in snowstorms.
- **Zvuk / rika:** Slightly higher, sharper timbre than Drogon's roar.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Rhaegal (The Green Dragon) from Game of Thrones, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 36.0 meters nose-to-tail, 55.0 meters wingspan, 10.5 meters standing height. Skull archetype: Classic Valyrian (Pixomondo GoT Blueprint). Classic triangular GoT head with slightly finer swept-back dark bronze horns and sharp cheek spikes. Body build: Athletic, leaner than Drogon, classic agile GoT war-dragon frame. Lean muscular green-scaled neck with bronze dorsal spines; agile spiked tail. Wings: Strong dark-green wings with warm translucent olive-gold membranes. Color & PBR materials: primary scales in Jade & Moss Forest Green (#355E3B), secondary accents in Metallic Bronze & Warm Copper Underbelly (#8B693B), translucent leathery wing membranes in Earthy Yellow-Orange & Olive-Green (#7D7035), glowing eyes in Bright Bronze-Gold (#D49B2A). Surface roughness ~0.55, subtle metallic sheen ~0.22. Distinctive details: Emerald/jade coloration with bronze chest plates; ferocious aerial fighter at Winterfell against undead Viserion. Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Rhaegal (The Green Dragon), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Classic triangular GoT head with slightly finer swept-back dark bronze horns and sharp cheek spikes. Athletic, leaner than Drogon, classic agile GoT war-dragon frame. Emerald/jade coloration with bronze chest plates; ferocious aerial fighter at Winterfell against undead Viserion. Palette: Jade & Moss Forest Green (#355E3B), Metallic Bronze & Warm Copper Underbelly (#8B693B), wing membranes Earthy Yellow-Orange & Olive-Green (#7D7035), eyes Bright Bronze-Gold. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (36.0m long, 55.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Rhaegal (The Green Dragon), a massive 36.0-meter-long wyvern dragon with a 55.0-meter wingspan. Appearance: Jade & Moss Forest Green scales, Earthy Yellow-Orange & Olive-Green wings, Classic Valyrian (Pixomondo GoT Blueprint) head, Emerald/jade coloration with bronze chest plates; ferocious aerial fighter at Winterfell against undead Viserion. Motion & combat behavior: Swift aerial skirmisher, fierce close-quarters grappling in snowstorms. Breath weapon: unleashes Vibrant orange-yellow fire shot with green-gold sparks (#FF7700) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Slightly higher, sharper timbre than Drogon's roar. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Rhaegal - 01_main.jpg](../../reference-images/rhaegal/01_main.jpg) — `reference-images/rhaegal/01_main.jpg` (110.9 KB, [Izvor](https://hbowatch.com/wp-content/uploads/2012/04/Rhaegal-Game-of-Thrones.jpg))
