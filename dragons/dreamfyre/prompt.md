# Dreamfyre — *Mother of Daenerys's Eggs (rumored)*

> **Serijal:** House of the Dragon | **Frakcija:** The Greens | **Kategorija veličine:** Huge (Tier 2 - Ancient Adult)  
> **Jahači:** Rhaena Targaryen, Queen Helaena Targaryen  
> **Status:** Active in HotD (Green Faction, Dragonpit)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Dreamfyre  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **62.0 m** | ~203 ft |
| **Raspon krila (wingspan)** | **105.0 m** | ~344 ft |
| **Visina u stajanju** | **17.5 m** | ~57 ft |
| **Duljina lubanje** | **5.6 m** | ~18 ft |
| **Procijenjena masa** | **~115 t** | ~253,529 lb |
| **Bounding Box (`[W, H, L]`)** | `[105.0, 17.5, 62.0]` | — |

> **Napomena o skali:** Older than Vermithor & Silverwing, though slightly more slender due to decades spent inside the Dragonpit.

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Dinosaur / Classic Valyrian (GoT Ancestral Lineage)
- **Građa tijela:** Classic lithe-yet-massive Valyrian dragon build—direct visual ancestor to Drogon, Rhaegal, and Viserion.
- **Glava i rogovi:** Angular triangular skull with swept-back silver-crested horns and pronounced cheek spikes.
- **Vrat i rep:** Well-proportioned muscular neck with neat dorsal spines; long balanced tail.
- **Krila:** Broad, sweeping pale-blue wings with silver-veined membranes.
- **Posebne značajke:** Slender ancient beauty; rarely leaves the cavernous darkness of the King's Landing Dragonpit.

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Pale Sky Blue & Glacial Slate-Blue | `#6A8EAE` |
| Sekundarni akcenti | Silvery Frost Markings & Pale Underbelly | `#C2D1DF` |
| Membrana krila | Silvery Blue-Gray | `#54728C` |
| Oči | Bright Pale Blue-Silver | `#9CD3F5` |
| Vatra (emissive) | Luminous hot orange-gold with pale blue-white core | `#FF9436` |

- **Preporučeni PBR parametri:** `roughness: 0.5`, `metalness: 0.25`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **7.5/10** | **7/10** | **8/10** | **8.5/10** | **5/10** |

- **Stil borbe:** Fiercely territorial defensive bursts; massive latent power rarely unleashed in war.
- **Zvuk / rika:** Sharp, echoing cavernous roar that reverberates through stone vaults.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Dreamfyre (Mother of Daenerys's Eggs (rumored)) from House of the Dragon, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 62.0 meters nose-to-tail, 105.0 meters wingspan, 17.5 meters standing height. Skull archetype: Dinosaur / Classic Valyrian (GoT Ancestral Lineage). Angular triangular skull with swept-back silver-crested horns and pronounced cheek spikes. Body build: Classic lithe-yet-massive Valyrian dragon build—direct visual ancestor to Drogon, Rhaegal, and Viserion. Well-proportioned muscular neck with neat dorsal spines; long balanced tail. Wings: Broad, sweeping pale-blue wings with silver-veined membranes. Color & PBR materials: primary scales in Pale Sky Blue & Glacial Slate-Blue (#6A8EAE), secondary accents in Silvery Frost Markings & Pale Underbelly (#C2D1DF), translucent leathery wing membranes in Silvery Blue-Gray (#54728C), glowing eyes in Bright Pale Blue-Silver (#9CD3F5). Surface roughness ~0.5, subtle metallic sheen ~0.25. Distinctive details: Slender ancient beauty; rarely leaves the cavernous darkness of the King's Landing Dragonpit. Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Dreamfyre (Mother of Daenerys's Eggs (rumored)), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Angular triangular skull with swept-back silver-crested horns and pronounced cheek spikes. Classic lithe-yet-massive Valyrian dragon build—direct visual ancestor to Drogon, Rhaegal, and Viserion. Slender ancient beauty; rarely leaves the cavernous darkness of the King's Landing Dragonpit. Palette: Pale Sky Blue & Glacial Slate-Blue (#6A8EAE), Silvery Frost Markings & Pale Underbelly (#C2D1DF), wing membranes Silvery Blue-Gray (#54728C), eyes Bright Pale Blue-Silver. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (62.0m long, 105.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Dreamfyre (Mother of Daenerys's Eggs (rumored)), a massive 62.0-meter-long wyvern dragon with a 105.0-meter wingspan. Appearance: Pale Sky Blue & Glacial Slate-Blue scales, Silvery Blue-Gray wings, Dinosaur / Classic Valyrian (GoT Ancestral Lineage) head, Slender ancient beauty; rarely leaves the cavernous darkness of the King's Landing Dragonpit. Motion & combat behavior: Fiercely territorial defensive bursts; massive latent power rarely unleashed in war. Breath weapon: unleashes Luminous hot orange-gold with pale blue-white core (#FF9436) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Sharp, echoing cavernous roar that reverberates through stone vaults. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Dreamfyre - 01_main.jpg](../../reference-images/dreamfyre/01_main.jpg) — `reference-images/dreamfyre/01_main.jpg` (54.3 KB, [Izvor](https://www.thewrap.com/wp-content/uploads/2024/06/Dreamfyre.jpg?width=1024&height=576&fit=bounds))
- ![Dreamfyre - 02_ref_1.png](../../reference-images/dreamfyre/02_ref_1.png) — `reference-images/dreamfyre/02_ref_1.png` (1153.7 KB, [Izvor](https://cdn.mos.cms.futurecdn.net/6DTkEqPohUsAGSkdtN4SLH.png))
