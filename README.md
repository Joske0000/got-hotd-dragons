# GoT & HotD Dragons — Modular Dataset, Prompts & Scale Reference

Modularni repozitorij sa strukturiranim podacima, realnim veličinama, referentnim slikama i detaljnim AI promptovima za **20 glavnih zmajeva** iz serija *Game of Thrones* i *House of the Dragon*.

Dizajniran tako da svaki zmaj ima vlastiti izolirani modul spreman za:
- **Izgradnju u Three.js pomoću lokalnog modela** (zajednički ugovor [THREEJS_MODULE_CONTRACT.md](./THREEJS_MODULE_CONTRACT.md) + 4-fazni `build-prompt.md` za svakog zmaja),
- **Three.js 3D scenu usporedbe veličina** (`1 unit = 1 meter`, svaki modul ima `bounding_box_m`, HEX paletu i PBR parametre),
- **Generiranje 3D modela** (Meshy / Tripo3D / Rodin / Blender → `.glb`),
- **Generiranje konceptualnih slika i video okršaja** (Veo / Sora / Runway / Kling).

## Struktura repozitorija

```text
got-hotd-dragons/
├── README.md                    # Pregled projekta i upute
├── SIZE_COMPARISON.md           # Usporedna tablica i vizualna skala svih 20 zmajeva
├── THREEJS_MODULE_CONTRACT.md   # Tehnički ugovor za sve Three.js module (model.js)
├── data/
│   └── dragons.json             # Glavni katalog svih zmajeva (spreman za import u Three.js)
├── reference-images/            # Izdvojene referentne slike (isključivo za vizualnu QA usporedbu)
│   └── <slug>/
│       ├── 01_main.jpg ...
│       └── manifest.json
├── scripts/
│   ├── fetch_images.py          # Skripta za preuzimanje referentnih slika
│   └── build_dataset.py         # Generator svih modula, JSON-a i .md promptova
└── dragons/                     # Čisti radni folderi za lokalnog agenta (bez binarnih slika)
    └── <slug>/
        ├── data.json            # Strukturirani podaci + Three.js scale/PBR metadata
        ├── build-prompt.md      # 4-fazni Three.js build prompt za lokalni model
        ├── prompt.md            # Detaljni 3D, Image i Video promptovi + anatomija
        └── model.js             # (kreira lokalni agent)
```

## Brzi pregled veličina

Pogledaj kompletnu usporedbu u [SIZE_COMPARISON.md](./SIZE_COMPARISON.md).

## Moduli zmajeva (od najvećeg do najmanjeg)

- **[Balerion](./dragons/balerion/prompt.md)** (`125.0 m` / wingspan `205.0 m`) — The Black Dread ([build-prompt.md](./dragons/balerion/build-prompt.md) | [data.json](./dragons/balerion/data.json))
- **[Vhagar](./dragons/vhagar/prompt.md)** (`90.0 m` / wingspan `150.0 m`) — Queen of All Dragons ([build-prompt.md](./dragons/vhagar/build-prompt.md) | [data.json](./dragons/vhagar/data.json))
- **[Vermithor](./dragons/vermithor/prompt.md)** (`78.0 m` / wingspan `130.0 m`) — The Bronze Fury ([build-prompt.md](./dragons/vermithor/build-prompt.md) | [data.json](./dragons/vermithor/data.json))
- **[Silverwing](./dragons/silverwing/prompt.md)** (`68.0 m` / wingspan `115.0 m`) — The Silver Queen's Mount ([build-prompt.md](./dragons/silverwing/build-prompt.md) | [data.json](./dragons/silverwing/data.json))
- **[Caraxes](./dragons/caraxes/prompt.md)** (`66.0 m` / wingspan `102.0 m`) — The Blood Wyrm ([build-prompt.md](./dragons/caraxes/build-prompt.md) | [data.json](./dragons/caraxes/data.json))
- **[Dreamfyre](./dragons/dreamfyre/prompt.md)** (`62.0 m` / wingspan `105.0 m`) — Mother of Daenerys's Eggs (rumored) ([build-prompt.md](./dragons/dreamfyre/build-prompt.md) | [data.json](./dragons/dreamfyre/data.json))
- **[Meleys](./dragons/meleys/prompt.md)** (`58.0 m` / wingspan `96.0 m`) — The Red Queen ([build-prompt.md](./dragons/meleys/build-prompt.md) | [data.json](./dragons/meleys/data.json))
- **[Sheepstealer](./dragons/sheepstealer/prompt.md)** (`44.0 m` / wingspan `74.0 m`) — The Wild Mud-Dragon ([build-prompt.md](./dragons/sheepstealer/build-prompt.md) | [data.json](./dragons/sheepstealer/data.json))
- **[Drogon](./dragons/drogon/prompt.md)** (`42.0 m` / wingspan `64.0 m`) — The Winged Shadow / Balerion Reborn ([build-prompt.md](./dragons/drogon/build-prompt.md) | [data.json](./dragons/drogon/data.json))
- **[Syrax](./dragons/syrax/prompt.md)** (`38.0 m` / wingspan `62.0 m`) — The Golden Queen's Mount ([build-prompt.md](./dragons/syrax/build-prompt.md) | [data.json](./dragons/syrax/data.json))
- **[Rhaegal](./dragons/rhaegal/prompt.md)** (`36.0 m` / wingspan `55.0 m`) — The Green Dragon ([build-prompt.md](./dragons/rhaegal/build-prompt.md) | [data.json](./dragons/rhaegal/data.json))
- **[Viserion](./dragons/viserion/prompt.md)** (`35.0 m` / wingspan `54.0 m`) — The Cream & Gold / Undead Ice-Flame Wight Dragon ([build-prompt.md](./dragons/viserion/build-prompt.md) | [data.json](./dragons/viserion/data.json))
- **[Seasmoke](./dragons/seasmoke/prompt.md)** (`34.0 m` / wingspan `56.0 m`) — The Pale Silver-Gray ([build-prompt.md](./dragons/seasmoke/build-prompt.md) | [data.json](./dragons/seasmoke/data.json))
- **[Sunfyre](./dragons/sunfyre/prompt.md)** (`32.0 m` / wingspan `54.0 m`) — The Golden ([build-prompt.md](./dragons/sunfyre/build-prompt.md) | [data.json](./dragons/sunfyre/data.json))
- **[Tessarion](./dragons/tessarion/prompt.md)** (`26.0 m` / wingspan `44.0 m`) — The Blue Queen ([build-prompt.md](./dragons/tessarion/build-prompt.md) | [data.json](./dragons/tessarion/data.json))
- **[Vermax](./dragons/vermax/prompt.md)** (`22.0 m` / wingspan `36.0 m`) — Jacaerys's Mount ([build-prompt.md](./dragons/vermax/build-prompt.md) | [data.json](./dragons/vermax/data.json))
- **[Arrax](./dragons/arrax/prompt.md)** (`18.0 m` / wingspan `30.0 m`) — The Pearlescent Youngster ([build-prompt.md](./dragons/arrax/build-prompt.md) | [data.json](./dragons/arrax/data.json))
- **[Moondancer](./dragons/moondancer/prompt.md)** (`14.5 m` / wingspan `24.0 m`) — The Slender Swift ([build-prompt.md](./dragons/moondancer/build-prompt.md) | [data.json](./dragons/moondancer/data.json))
- **[Tyraxes](./dragons/tyraxes/prompt.md)** (`6.0 m` / wingspan `10.0 m`) — Joffrey's Young Dragon ([build-prompt.md](./dragons/tyraxes/build-prompt.md) | [data.json](./dragons/tyraxes/data.json))
- **[Stormcloud](./dragons/stormcloud/prompt.md)** (`3.2 m` / wingspan `5.5 m`) — Aegon III's Hatchling ([build-prompt.md](./dragons/stormcloud/build-prompt.md) | [data.json](./dragons/stormcloud/data.json))

## Sljedeći korak (Three.js)

Kad budeš spreman za Three.js fazu, svaki `dragons/<slug>/data.json` već sadrži:
- `dimensions.length_m`, `dimensions.wingspan_m`, `dimensions.height_standing_m`
- `colors.*_hex` za proceduralne materijale / shadere
- `threejs_hints.bounding_box_m`, `roughness`, `metalness`, `emissive_flame`
- `images` putanje za teksturirane info-kartice u 3D sceni.
