# Tyraxes — *Joffrey's Young Dragon*

> **Serijal:** House of the Dragon | **Frakcija:** The Blacks | **Kategorija veličine:** Tiny / Juvenile Hatchling (Tier 5)  
> **Jahači:** Prince Joffrey Velaryon  
> **Status:** Active in HotD S2 (Sent to the Vale)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Tyraxes  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **6.0 m** | ~20 ft |
| **Raspon krila (wingspan)** | **10.0 m** | ~33 ft |
| **Visina u stajanju** | **1.8 m** | ~6 ft |
| **Duljina lubanje** | **0.65 m** | ~2 ft |
| **Procijenjena masa** | **~0.45 t** | ~992 lb |
| **Bounding Box (`[W, H, L]`)** | `[10.0, 1.8, 6.0]` | — |

> **Napomena o skali:** Too small for combat in HotD S2; transported in a travel crate/cage to the Eyrie.

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Dinosaur / Juvenile
- **Građa tijela:** Small, compact juvenile dragon roughly the size of a large pony/elk with proportionately large wings.
- **Glava i rogovi:** Small nubby horns, large expressive juvenile eyes, short snappy snout.
- **Vrat i rep:** Thin energetic neck and tail.
- **Krila:** Delicate juvenile wings capable of short flights.
- **Posebne značajke:** Young, fiercely protective of Joffrey, still years away from war-readiness.

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Dark Olive-Charcoal & Muted Forest Green | `#3A453B` |
| Sekundarni akcenti | Muted Plum-Brown & Dark Bronze | `#5C474B` |
| Membrana krila | Dusky Slate-Brown | `#453E3C` |
| Oči | Bright Amber | `#E09B2D` |
| Vatra (emissive) | Short hot orange bursts | `#FF7A1A` |

- **Preporučeni PBR parametri:** `roughness: 0.6`, `metalness: 0.1`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **6.5/10** | **8.5/10** | **2/10** | **3/10** | **1/10** |

- **Stil borbe:** Defensive snapping and short flame jets; non-combatant in S2.
- **Zvuk / rika:** High-pitched snarling hiss and sharp chirps.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Tyraxes (Joffrey's Young Dragon) from House of the Dragon, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 6.0 meters nose-to-tail, 10.0 meters wingspan, 1.8 meters standing height. Skull archetype: Dinosaur / Juvenile. Small nubby horns, large expressive juvenile eyes, short snappy snout. Body build: Small, compact juvenile dragon roughly the size of a large pony/elk with proportionately large wings. Thin energetic neck and tail. Wings: Delicate juvenile wings capable of short flights. Color & PBR materials: primary scales in Dark Olive-Charcoal & Muted Forest Green (#3A453B), secondary accents in Muted Plum-Brown & Dark Bronze (#5C474B), translucent leathery wing membranes in Dusky Slate-Brown (#453E3C), glowing eyes in Bright Amber (#E09B2D). Surface roughness ~0.6, subtle metallic sheen ~0.1. Distinctive details: Young, fiercely protective of Joffrey, still years away from war-readiness. Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Tyraxes (Joffrey's Young Dragon), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Small nubby horns, large expressive juvenile eyes, short snappy snout. Small, compact juvenile dragon roughly the size of a large pony/elk with proportionately large wings. Young, fiercely protective of Joffrey, still years away from war-readiness. Palette: Dark Olive-Charcoal & Muted Forest Green (#3A453B), Muted Plum-Brown & Dark Bronze (#5C474B), wing membranes Dusky Slate-Brown (#453E3C), eyes Bright Amber. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (6.0m long, 10.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Tyraxes (Joffrey's Young Dragon), a massive 6.0-meter-long wyvern dragon with a 10.0-meter wingspan. Appearance: Dark Olive-Charcoal & Muted Forest Green scales, Dusky Slate-Brown wings, Dinosaur / Juvenile head, Young, fiercely protective of Joffrey, still years away from war-readiness. Motion & combat behavior: Defensive snapping and short flame jets; non-combatant in S2. Breath weapon: unleashes Short hot orange bursts (#FF7A1A) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: High-pitched snarling hiss and sharp chirps. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- *(Referentne slike za QA još nisu dodane — vidi [Wiki](https://gameofthrones.fandom.com/wiki/Tyraxes))*
