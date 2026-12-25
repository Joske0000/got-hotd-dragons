# Moondancer — *The Slender Swift*

> **Serijal:** House of the Dragon | **Frakcija:** The Blacks | **Kategorija veličine:** Very Small (Tier 5 - Juvenile Scout)  
> **Jahači:** Lady Baela Targaryen  
> **Status:** Active in HotD S2 (Black Faction)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Moondancer  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **14.5 m** | ~48 ft |
| **Raspon krila (wingspan)** | **24.0 m** | ~79 ft |
| **Visina u stajanju** | **4.0 m** | ~13 ft |
| **Duljina lubanje** | **1.5 m** | ~5 ft |
| **Procijenjena masa** | **~4.2 t** | ~9,259 lb |
| **Bounding Box (`[W, H, L]`)** | `[24.0, 4.0, 14.5]` | — |

> **Napomena o skali:** Very lean, barely rideable war-horse-sized torso with long swift wings; fastest juvenile scout in HotD S2.

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Canine / Razor-Sleek
- **Građa tijela:** Ultra-lean, lithe, falcon-like juvenile body; distinctive subtle dark striping along her pale green hide.
- **Glava i rogovi:** Sharp, crested canine-like head with a striking pale pearlescent mohawk-like dorsal crest.
- **Vrat i rep:** Thin, whip-like neck and tail built for extreme banking turns.
- **Krila:** Pointed, high-speed falcon-like wings ideal for treetop-level pursuit.
- **Posebne značajke:** Iconic pale green striped scales + pearl crest; dives like a peregrine falcon (seen chasing Criston Cole's column in S2).

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Pale Mint-Emerald Green with Dark Stripes | `#6BA375` |
| Sekundarni akcenti | Pearlescent Ivory Horns, Crest & Belly | `#E3E6DC` |
| Membrana krila | Pale Translucent Jade-Green | `#85B88E` |
| Oči | Sharp Bright Green-Gold | `#C8E040` |
| Vatra (emissive) | Bright sharp orange-yellow | `#FF801A` |

- **Preporučeni PBR parametri:** `roughness: 0.45`, `metalness: 0.18`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **9.5/10** | **10/10** | **3/10** | **4.5/10** | **3.5/10** |

- **Stil borbe:** Reconnaissance, treetop dive-attacks, extreme agility.
- **Zvuk / rika:** Sharp, piercing, falcon-like screech.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Moondancer (The Slender Swift) from House of the Dragon, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 14.5 meters nose-to-tail, 24.0 meters wingspan, 4.0 meters standing height. Skull archetype: Canine / Razor-Sleek. Sharp, crested canine-like head with a striking pale pearlescent mohawk-like dorsal crest. Body build: Ultra-lean, lithe, falcon-like juvenile body; distinctive subtle dark striping along her pale green hide. Thin, whip-like neck and tail built for extreme banking turns. Wings: Pointed, high-speed falcon-like wings ideal for treetop-level pursuit. Color & PBR materials: primary scales in Pale Mint-Emerald Green with Dark Stripes (#6BA375), secondary accents in Pearlescent Ivory Horns, Crest & Belly (#E3E6DC), translucent leathery wing membranes in Pale Translucent Jade-Green (#85B88E), glowing eyes in Sharp Bright Green-Gold (#C8E040). Surface roughness ~0.45, subtle metallic sheen ~0.18. Distinctive details: Iconic pale green striped scales + pearl crest; dives like a peregrine falcon (seen chasing Criston Cole's column in S2). Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Moondancer (The Slender Swift), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Sharp, crested canine-like head with a striking pale pearlescent mohawk-like dorsal crest. Ultra-lean, lithe, falcon-like juvenile body; distinctive subtle dark striping along her pale green hide. Iconic pale green striped scales + pearl crest; dives like a peregrine falcon (seen chasing Criston Cole's column in S2). Palette: Pale Mint-Emerald Green with Dark Stripes (#6BA375), Pearlescent Ivory Horns, Crest & Belly (#E3E6DC), wing membranes Pale Translucent Jade-Green (#85B88E), eyes Sharp Bright Green-Gold. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (14.5m long, 24.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Moondancer (The Slender Swift), a massive 14.5-meter-long wyvern dragon with a 24.0-meter wingspan. Appearance: Pale Mint-Emerald Green with Dark Stripes scales, Pale Translucent Jade-Green wings, Canine / Razor-Sleek head, Iconic pale green striped scales + pearl crest; dives like a peregrine falcon (seen chasing Criston Cole's column in S2). Motion & combat behavior: Reconnaissance, treetop dive-attacks, extreme agility. Breath weapon: unleashes Bright sharp orange-yellow (#FF801A) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Sharp, piercing, falcon-like screech. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Moondancer - 01_main.jpg](../../reference-images/moondancer/01_main.jpg) — `reference-images/moondancer/01_main.jpg` (48.9 KB, [Izvor](https://www.thewrap.com/wp-content/uploads/2024/06/Moondancer.jpg?width=1024&height=576&fit=bounds))
- ![Moondancer - 02_ref_1.jpg](../../reference-images/moondancer/02_ref_1.jpg) — `reference-images/moondancer/02_ref_1.jpg` (2160.0 KB, [Izvor](https://cdn.mos.cms.futurecdn.net/h643SVWuEUjWpjykCmDCSH.jpg))
