# Vermithor — *The Bronze Fury*

> **Serijal:** House of the Dragon | **Frakcija:** The Blacks | **Kategorija veličine:** Gargantuan (Tier 1 - Ancient Heavyweight)  
> **Jahači:** King Jaehaerys I Targaryen, Hugh Hammer  
> **Status:** Active in HotD (Black Faction)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Vermithor  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **78.0 m** | ~256 ft |
| **Raspon krila (wingspan)** | **130.0 m** | ~427 ft |
| **Visina u stajanju** | **21.5 m** | ~71 ft |
| **Duljina lubanje** | **7.0 m** | ~23 ft |
| **Procijenjena masa** | **~185 t** | ~407,851 lb |
| **Bounding Box (`[W, H, L]`)** | `[130.0, 21.5, 78.0]` | — |

> **Napomena o skali:** Second-largest living dragon in HotD; nearly rivals Vhagar in raw bulk while being significantly faster and in his prime.

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Dinosaur / Armored Theropod
- **Građa tijela:** Powerfully proportioned, broad-shouldered, prime-condition heavyweight war dragon—less sagging than Vhagar, pure dense muscle.
- **Glava i rogovi:** Massive armored dinosaur skull with sweeping heavy brow ridges, jagged jaw-spikes, and prominent chin beard-like osteoderms.
- **Vrat i rep:** Thick heavily plated neck with a strong dorsal ridge; muscular whip-like tail.
- **Krila:** Immense, intact, leathery tan-bronze wings built for sustained high-power flight.
- **Posebne značajke:** Internal furnace glow visible in his throat before breathing fire (iconic Dragonmont cavern reveal); metallic bronze sheen.

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Burnished Metallic Bronze & Deep Umber | `#7A5230` |
| Sekundarni akcenti | Tarnished Tan-Gold & Charcoal Underbelly | `#A67C52` |
| Membrana krila | Leathery Warm Tan-Bronze | `#6E4F37` |
| Oči | Fierce Molten Amber | `#E89825` |
| Vatra (emissive) | Roaring furnace-gold and searing bronze-orange | `#FF8C1A` |

- **Preporučeni PBR parametri:** `roughness: 0.58`, `metalness: 0.32`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **6/10** | **5/10** | **9.5/10** | **9.5/10** | **9/10** |

- **Stil borbe:** Relentless frontal assault, devastating sweeping firestorms, lethal grappling power.
- **Zvuk / rika:** Thunderous, resonant bronze-bell roar with deep chest rumble.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Vermithor (The Bronze Fury) from House of the Dragon, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 78.0 meters nose-to-tail, 130.0 meters wingspan, 21.5 meters standing height. Skull archetype: Dinosaur / Armored Theropod. Massive armored dinosaur skull with sweeping heavy brow ridges, jagged jaw-spikes, and prominent chin beard-like osteoderms. Body build: Powerfully proportioned, broad-shouldered, prime-condition heavyweight war dragon—less sagging than Vhagar, pure dense muscle. Thick heavily plated neck with a strong dorsal ridge; muscular whip-like tail. Wings: Immense, intact, leathery tan-bronze wings built for sustained high-power flight. Color & PBR materials: primary scales in Burnished Metallic Bronze & Deep Umber (#7A5230), secondary accents in Tarnished Tan-Gold & Charcoal Underbelly (#A67C52), translucent leathery wing membranes in Leathery Warm Tan-Bronze (#6E4F37), glowing eyes in Fierce Molten Amber (#E89825). Surface roughness ~0.58, subtle metallic sheen ~0.32. Distinctive details: Internal furnace glow visible in his throat before breathing fire (iconic Dragonmont cavern reveal); metallic bronze sheen. Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Vermithor (The Bronze Fury), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Massive armored dinosaur skull with sweeping heavy brow ridges, jagged jaw-spikes, and prominent chin beard-like osteoderms. Powerfully proportioned, broad-shouldered, prime-condition heavyweight war dragon—less sagging than Vhagar, pure dense muscle. Internal furnace glow visible in his throat before breathing fire (iconic Dragonmont cavern reveal); metallic bronze sheen. Palette: Burnished Metallic Bronze & Deep Umber (#7A5230), Tarnished Tan-Gold & Charcoal Underbelly (#A67C52), wing membranes Leathery Warm Tan-Bronze (#6E4F37), eyes Fierce Molten Amber. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (78.0m long, 130.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Vermithor (The Bronze Fury), a massive 78.0-meter-long wyvern dragon with a 130.0-meter wingspan. Appearance: Burnished Metallic Bronze & Deep Umber scales, Leathery Warm Tan-Bronze wings, Dinosaur / Armored Theropod head, Internal furnace glow visible in his throat before breathing fire (iconic Dragonmont cavern reveal); metallic bronze sheen. Motion & combat behavior: Relentless frontal assault, devastating sweeping firestorms, lethal grappling power. Breath weapon: unleashes Roaring furnace-gold and searing bronze-orange (#FF8C1A) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Thunderous, resonant bronze-bell roar with deep chest rumble. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Vermithor - 01_main.jpg](../../reference-images/vermithor/01_main.jpg) — `reference-images/vermithor/01_main.jpg` (32.6 KB, [Izvor](https://www.thewrap.com/wp-content/uploads/2024/06/Vermithor.jpg?width=1024&height=576&fit=bounds))
- ![Vermithor - 02_ref_1.jpg](../../reference-images/vermithor/02_ref_1.jpg) — `reference-images/vermithor/02_ref_1.jpg` (1561.1 KB, [Izvor](https://cdn.mos.cms.futurecdn.net/AyY9vffjFBbreUqm9c4xzN.jpg))
- ![Vermithor - 03_ref_2.jpg](../../reference-images/vermithor/03_ref_2.jpg) — `reference-images/vermithor/03_ref_2.jpg` (39.1 KB, [Izvor](https://www.denofgeek.com/wp-content/uploads/2024/06/house-of-the-dragon_2.jpg?resize=1024,576))
