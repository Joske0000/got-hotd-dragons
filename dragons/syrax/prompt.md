# Syrax — *The Golden Queen's Mount*

> **Serijal:** House of the Dragon | **Frakcija:** The Blacks | **Kategorija veličine:** Medium (Tier 3 - Well-Fed Royal Adult)  
> **Jahači:** Queen Rhaenyra Targaryen  
> **Status:** Active in HotD (Black Faction)  
> **Wiki izvor:** https://gameofthrones.fandom.com/wiki/Syrax  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **38.0 m** | ~125 ft |
| **Raspon krila (wingspan)** | **62.0 m** | ~203 ft |
| **Visina u stajanju** | **11.0 m** | ~36 ft |
| **Duljina lubanje** | **3.6 m** | ~12 ft |
| **Procijenjena masa** | **~48 t** | ~105,821 lb |
| **Bounding Box (`[W, H, L]`)** | `[62.0, 11.0, 38.0]` | — |

> **Napomena o skali:** Heavy-bodied, pampered royal mount; sleek equine head with solid mid-tier bulk.

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** Horse / Equine-Sleek
- **Građa tijela:** Smooth, rounded, heavily built royal dragon; fewer jagged battle scars than war dragons.
- **Glava i rogovi:** Signature smooth horse-like skull with a gentle snout bridge, small swept-back ear-like horns, and prominent jaw ridges.
- **Vrat i rep:** Graceful, sleek, golden-scaled neck; smooth tapered tail with subtle dorsal crest.
- **Krila:** Clean, broad golden-amber wings; fitted with an ornate royal Valyrian saddle.
- **Posebne značajke:** Iconic equine skull blueprint; distinctive heart-shaped/shield-like chest scales; deeply bonded to Rhaenyra.

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | Warm Mustard-Gold & Rich Yellow | `#C89D3C` |
| Sekundarni akcenti | Pale Cream-Gold & Soft Ochre | `#E2C374` |
| Membrana krila | Warm Translucent Amber-Yellow | `#B88C34` |
| Oči | Expressive Warm Amber | `#E5A020` |
| Vatra (emissive) | Bright golden-orange fire | `#FF8811` |

- **Preporučeni PBR parametri:** `roughness: 0.45`, `metalness: 0.28`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **7.5/10** | **7.5/10** | **6.5/10** | **7.5/10** | **5/10** |

- **Stil borbe:** Protective, loyal, swift aerial intimidation; less seasoned in dragon-on-dragon duels.
- **Zvuk / rika:** Deep, expressive, slightly throaty royal roar.

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
Photorealistic 3D game/VFX creature model of Syrax (The Golden Queen's Mount) from House of the Dragon, quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). Scale: 38.0 meters nose-to-tail, 62.0 meters wingspan, 11.0 meters standing height. Skull archetype: Horse / Equine-Sleek. Signature smooth horse-like skull with a gentle snout bridge, small swept-back ear-like horns, and prominent jaw ridges. Body build: Smooth, rounded, heavily built royal dragon; fewer jagged battle scars than war dragons. Graceful, sleek, golden-scaled neck; smooth tapered tail with subtle dorsal crest. Wings: Clean, broad golden-amber wings; fitted with an ornate royal Valyrian saddle. Color & PBR materials: primary scales in Warm Mustard-Gold & Rich Yellow (#C89D3C), secondary accents in Pale Cream-Gold & Soft Ochre (#E2C374), translucent leathery wing membranes in Warm Translucent Amber-Yellow (#B88C34), glowing eyes in Expressive Warm Amber (#E5A020). Surface roughness ~0.45, subtle metallic sheen ~0.28. Distinctive details: Iconic equine skull blueprint; distinctive heart-shaped/shield-like chest scales; deeply bonded to Rhaenyra. Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js.
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
Cinematic concept art & orthographic reference sheet of Syrax (The Golden Queen's Mount), Westeros wyvern dragon (2 hind legs, 2 massive wings). Include full side profile, 3/4 heroic view, and close-up head portrait. Exact visual traits: Signature smooth horse-like skull with a gentle snout bridge, small swept-back ear-like horns, and prominent jaw ridges. Smooth, rounded, heavily built royal dragon; fewer jagged battle scars than war dragons. Iconic equine skull blueprint; distinctive heart-shaped/shield-like chest scales; deeply bonded to Rhaenyra. Palette: Warm Mustard-Gold & Rich Yellow (#C89D3C), Pale Cream-Gold & Soft Ochre (#E2C374), wing membranes Warm Translucent Amber-Yellow (#B88C34), eyes Expressive Warm Amber. Include a tiny 1.8m human silhouette next to its hind foot for true scale reference (38.0m long, 62.0m wingspan). HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K.
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
Photorealistic HBO-grade VFX aerial battle shot featuring Syrax (The Golden Queen's Mount), a massive 38.0-meter-long wyvern dragon with a 62.0-meter wingspan. Appearance: Warm Mustard-Gold & Rich Yellow scales, Warm Translucent Amber-Yellow wings, Horse / Equine-Sleek head, Iconic equine skull blueprint; distinctive heart-shaped/shield-like chest scales; deeply bonded to Rhaenyra. Motion & combat behavior: Protective, loyal, swift aerial intimidation; less seasoned in dragon-on-dragon duels. Breath weapon: unleashes Bright golden-orange fire (#FF8811) illuminating clouds and scales with realistic volumetric smoke and embers. Sound/atmosphere cue: Deep, expressive, slightly throaty royal roar. Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur.
```

---

## 5. Referentne slike

- ![Syrax - 01_main.jpg](../../reference-images/syrax/01_main.jpg) — `reference-images/syrax/01_main.jpg` (48.4 KB, [Izvor](https://www.thewrap.com/wp-content/uploads/2024/06/Syrax.jpg?width=1024&height=576&fit=bounds))
- ![Syrax - 02_ref_1.jpg](../../reference-images/syrax/02_ref_1.jpg) — `reference-images/syrax/02_ref_1.jpg` (80.8 KB, [Izvor](https://images.production.immediate.co.uk/volatile/sites/3/2022/08/0176HouseOfTheDragonS01-4a8d507.jpg?quality=90&fit=700,349))
- ![Syrax - 03_ref_2.png](../../reference-images/syrax/03_ref_2.png) — `reference-images/syrax/03_ref_2.png` (1654.8 KB, [Izvor](https://cdn.mos.cms.futurecdn.net/u7htJEh8B83egraVKdecRP.png))
