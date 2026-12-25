# Vhagar — *Queen of All Dragons*

> **Serijal:** House of the Dragon | **Frakcija:** The Greens | **Kategorija veličine:** Colossal (Tier 1 - Living Titan)  
> **Jahači:** Visenya Targaryen, Baelon Targaryen, Laena Velaryon, Aemond Targaryen  
> **Status:** Active in HotD (Green Faction)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Vhagar  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **90.0 m** | ~295 ft |
| **Raspon krila (wingspan)** | **150.0 m** | ~492 ft |
| **Visina u stajanju** | **25.0 m** | ~82 ft |
| **Duljina lubanje** | **8.2 m** | ~27 ft |
| **Procijenjena masa** | **~240 t** | ~529,104 lb |
| **Bounding Box (`[W, H, L]`)** | `[150.0, 25.0, 90.0]` | — |

> **Napomena o skali:** Official HBO HotD VFX scale anchor: ~90 m length, ~150 m wingspan (roughly 3x bulk of adult war dragons).

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Dinosaur / Iguana-Theropod Hybrid
- **Građa tijela:** Hulking, ancient, heavy-bellied juggernaut with sagging, battle-worn skin and massive muscular shoulders.
- **Glava i rogovi:** Broad, heavy dinosaur-like skull with a pronounced sagging throat pouch (dewlap), worn/blunted osteoderms, minimal broken horns, scarred snout.
- **Vrat i rep:** Massive, thick, wrinkled neck with heavy armored plates; long heavy tail scarred from a century of wars.
- **Krila:** Colossal weathered wings with visible holes, tears, and notched trailing edges from age and combat.
- **Posebne značajke:** Iconic hanging throat gullet/dewlap, torn wing membranes, mossy ancient hide, slow menacing wingbeats.

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Weathered Bronze-Olive & Mossy Dark Green | `#3B4A37` |
| Sekundarni akcenti | Muted Copper-Bronze & Ash-Gray | `#6E5A44` |
| Membrana krila | Tattered Earthy Brown-Olive | `#4A3F33` |
| Oči | Pale Aged Yellow-Green | `#A8B058` |
| Vatra (emissive) | Blinding incandescent orange-gold with white-hot core | `#FF7A1A` |

- **Preporučeni PBR parametri:** `roughness: 0.82`, `metalness: 0.08`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **4/10** | **3/10** | **10/10** | **9.5/10** | **10/10** |

- **Stil borbe:** Ambush tactics using cloud cover, devastating bone-crushing bite, unstoppable momentum, massive thermal shockwaves.
- **Zvuk / rika:** Deep, gravelly, foghorn-like ancient bellow mixed with metallic rasp.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Vhagar (Queen of All Dragons) from House of the Dragon, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 90.0 meters nose-to-tail, 150.0 meters wingspan, 25.0 meters standing height. Skull archetype: Dinosaur / Iguana-Theropod Hybrid. Broad, heavy dinosaur-like skull with a pronounced sagging throat pouch (dewlap), worn/blunted osteoderms, minimal broken horns, scarred snout. Body build: Hulking, ancient, heavy-bellied juggernaut with sagging, battle-worn skin and massive muscular shoulders. Massive, thick, wrinkled neck with heavy armored plates; long heavy tail scarred from a century of wars. Wings: Colossal weathered wings with visible holes, tears, and notched trailing edges from age and combat. Color & PBR materials: primary scales in Weathered Bronze-Olive & Mossy Dark Green (#3B4A37), secondary accents in Muted Copper-Bronze & Ash-Gray (#6E5A44), translucent leathery wing membranes in Tattered Earthy Brown-Olive (#4A3F33), glowing eyes in Pale Aged Yellow-Green (#A8B058). Surface roughness ~0.82, subtle metallic sheen ~0.08. Distinctive details: Iconic hanging throat gullet/dewlap, torn wing membranes, mossy ancient hide, slow menacing wingbeats. Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Vhagar (Queen of All Dragons), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Broad, heavy dinosaur-like skull with a pronounced sagging throat pouch (dewlap), worn/blunted osteoderms, minimal broken horns, scarred snout. Hulking, ancient, heavy-bellied juggernaut with sagging, battle-worn skin and massive muscular shoulders. Iconic hanging throat gullet/dewlap, torn wing membranes, mossy ancient hide, slow menacing wingbeats. Palette: Weathered Bronze-Olive & Mossy Dark Green (#3B4A37), Muted Copper-Bronze & Ash-Gray (#6E5A44), wing membranes Tattered Earthy Brown-Olive (#4A3F33), eyes Pale Aged Yellow-Green. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (90.0m long, 150.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Vhagar (Queen of All Dragons), a massive 90.0-meter-long wyvern dragon with a 150.0-meter wingspan. Appearance: Weathered Bronze-Olive & Mossy Dark Green scales, Tattered Earthy Brown-Olive wings, Dinosaur / Iguana-Theropod Hybrid head, Iconic hanging throat gullet/dewlap, torn wing membranes, mossy ancient hide, slow menacing wingbeats. Motion & combat behavior: Ambush tactics using cloud cover, devastating bone-crushing bite, unstoppable momentum, massive thermal shockwaves. Breath weapon: unleashes Blinding incandescent orange-gold with white-hot core (#FF7A1A) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Deep, gravelly, foghorn-like ancient bellow mixed with metallic rasp. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Vhagar - 01_main.jpg](../../reference-images/vhagar/01_main.jpg) — `reference-images/vhagar/01_main.jpg` (33.4 KB, [Izvor](https://www.thewrap.com/wp-content/uploads/2024/06/Vhagar-1.jpg?width=1024&height=576&fit=bounds))
- ![Vhagar - 02_ref_1.png](../../reference-images/vhagar/02_ref_1.png) — `reference-images/vhagar/02_ref_1.png` (1087.1 KB, [Izvor](https://cdn.mos.cms.futurecdn.net/E7A7DCGH9tHqREKXhznkMf.png))
- ![Vhagar - 03_ref_2.jpg](../../reference-images/vhagar/03_ref_2.jpg) — `reference-images/vhagar/03_ref_2.jpg` (49.5 KB, [Izvor](https://images.production.immediate.co.uk/volatile/sites/3/2024/07/House-of-the-Dragon-63a4c24.jpg?quality=90&fit=700,467))
