# Viserion — *The Cream & Gold / Undead Ice-Flame Wight Dragon*

> **Serijal:** Game of Thrones | **Frakcija:** House Targaryen -> Army of the Dead | **Kategorija veličine:** Medium (Tier 3 - Mature GoT Dragon)  
> **Jahači:** The Night King (as Wight Dragon)  
> **Status:** Killed by Night King, resurrected as Wight Dragon, destroyed at Winterfell  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Viserion  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **35.0 m** | ~115 ft |
| **Raspon krila (wingspan)** | **54.0 m** | ~177 ft |
| **Visina u stajanju** | **10.2 m** | ~33 ft |
| **Duljina lubanje** | **3.5 m** | ~11 ft |
| **Procijenjena masa** | **~40 t** | ~88,184 lb |
| **Bounding Box (`[W, H, L]`)** | `[54.0, 10.2, 35.0]` | — |

> **Napomena o skali:** Comparable to Rhaegal (~83% of Drogon). Includes both Living (Cream/Gold) and Wight (Frost-Rot/Blue Flame) variants.

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Classic Valyrian (Pixomondo GoT Blueprint)
- **Građa tijela:** Sleek, agile GoT dragon frame; in Wight form, tattered wings, exposed frozen wounds on neck/jaw, relentless undead stamina.
- **Glava i rogovi:** Classic GoT skull with pale gold horns (frosted and cracked in Wight form) and glowing blue ocular sockets when undead.
- **Vrat i rep:** Graceful neck (showing spear-wound scar and leaking blue flame in S8); sharp spiked tail.
- **Krila:** Sleek cream-gold wings (heavily perforated and shredded in Wight form, yet flying faster than living dragons).
- **Posebne značajke:** Dual-state visual icon: majestic pale cream/gold in life, terrifying blue-eyed, blue-flame undead terror in death.

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Living: Cream-Ivory & Pale Gold | Wight: Decayed Frost-Gray & Ashen Blue | `#C8B898` |
| Sekundarni akcenti | Living: Burnished Gold | Wight: Glowing Ice-Blue Veins | `#3898FF` |
| Membrana krila | Living: Pale Gold-Tan | Wight: Tattered Frozen Translucent Gray | `#A69374` |
| Oči | Living: Molten Gold | Wight: Blinding Electric Ice-Blue | `#2EB5FF` |
| Vatra (emissive) | Living: Pale gold-orange | Wight: Blinding blue magical ice-fire that shattered the Wall | `#1E90FF` |

- **Preporučeni PBR parametri:** `roughness: 0.52`, `metalness: 0.2`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **9/10** | **8.5/10** | **6.5/10** | **9.5/10** | **7/10** |

- **Stil borbe:** Relentless, fearless, high-speed dives; blue fire cuts through ancient magic ice and stone walls.
- **Zvuk / rika:** Living: resonant roar; Wight: chilling, hollow, screeching undead shriek.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Viserion (The Cream & Gold / Undead Ice-Flame Wight Dragon) from Game of Thrones, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 35.0 meters nose-to-tail, 54.0 meters wingspan, 10.2 meters standing height. Skull archetype: Classic Valyrian (Pixomondo GoT Blueprint). Classic GoT skull with pale gold horns (frosted and cracked in Wight form) and glowing blue ocular sockets when undead. Body build: Sleek, agile GoT dragon frame; in Wight form, tattered wings, exposed frozen wounds on neck/jaw, relentless undead stamina. Graceful neck (showing spear-wound scar and leaking blue flame in S8); sharp spiked tail. Wings: Sleek cream-gold wings (heavily perforated and shredded in Wight form, yet flying faster than living dragons). Color & PBR materials: primary scales in Living: Cream-Ivory & Pale Gold | Wight: Decayed Frost-Gray & Ashen Blue (#C8B898), secondary accents in Living: Burnished Gold | Wight: Glowing Ice-Blue Veins (#3898FF), translucent leathery wing membranes in Living: Pale Gold-Tan | Wight: Tattered Frozen Translucent Gray (#A69374), glowing eyes in Living: Molten Gold | Wight: Blinding Electric Ice-Blue (#2EB5FF). Surface roughness ~0.52, subtle metallic sheen ~0.2. Distinctive details: Dual-state visual icon: majestic pale cream/gold in life, terrifying blue-eyed, blue-flame undead terror in death. Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Viserion (The Cream & Gold / Undead Ice-Flame Wight Dragon), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Classic GoT skull with pale gold horns (frosted and cracked in Wight form) and glowing blue ocular sockets when undead. Sleek, agile GoT dragon frame; in Wight form, tattered wings, exposed frozen wounds on neck/jaw, relentless undead stamina. Dual-state visual icon: majestic pale cream/gold in life, terrifying blue-eyed, blue-flame undead terror in death. Palette: Living: Cream-Ivory & Pale Gold | Wight: Decayed Frost-Gray & Ashen Blue (#C8B898), Living: Burnished Gold | Wight: Glowing Ice-Blue Veins (#3898FF), wing membranes Living: Pale Gold-Tan | Wight: Tattered Frozen Translucent Gray (#A69374), eyes Living: Molten Gold | Wight: Blinding Electric Ice-Blue. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (35.0m long, 54.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Viserion (The Cream & Gold / Undead Ice-Flame Wight Dragon), a massive 35.0-meter-long wyvern dragon with a 54.0-meter wingspan. Appearance: Living: Cream-Ivory & Pale Gold | Wight: Decayed Frost-Gray & Ashen Blue scales, Living: Pale Gold-Tan | Wight: Tattered Frozen Translucent Gray wings, Classic Valyrian (Pixomondo GoT Blueprint) head, Dual-state visual icon: majestic pale cream/gold in life, terrifying blue-eyed, blue-flame undead terror in death. Motion & combat behavior: Relentless, fearless, high-speed dives; blue fire cuts through ancient magic ice and stone walls. Breath weapon: unleashes Living: Pale gold-orange | Wight: Blinding blue magical ice-fire that shattered the Wall (#1E90FF) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Living: resonant roar; Wight: chilling, hollow, screeching undead shriek. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Viserion - 01_main.jpg](../../reference-images/viserion/01_main.jpg) — `reference-images/viserion/01_main.jpg` (115.8 KB, [Izvor](https://hbowatch.com/wp-content/uploads/2012/04/Viserion-Game-of-Thrones.jpg))
