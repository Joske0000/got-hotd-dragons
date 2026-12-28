# GoT & HotD Dragons — Modular Dataset, Prompts & Scale Reference

## Disclaimer & Intellectual Property

This is an **unofficial, non-commercial fan project** built with Three.js for educational, technical demonstration, and artistic purposes only. It is completely free to access and involves no monetization of any kind (no advertisements, paywalls, sponsorships, or donations).

This project is not affiliated with, associated with, authorized, endorsed by, or in any way officially connected with **Home Box Office, Inc. (HBO)**, **Warner Bros. Discovery, Inc.**, **George R.R. Martin**, or any of their subsidiaries or affiliates.

*A Song of Ice and Fire*, *Game of Thrones*, *House of the Dragon*, *Westeros*, and all related names, characters, dragons, and locations are the intellectual property and trademarks of their respective rights holders. All source code and procedural 3D environments in this repository are original fan-created works, and no official audio, video, or extracted assets from the series or licensed games are used.

### Rights Holder Notice

No copyright or trademark infringement is intended. If you are a rights holder and have any concerns regarding this project, please open an issue in this repository or reach out directly via GitHub, and the requested content will be promptly modified or removed.

## What is in here

A modular repository with structured data, true-to-scale sizes, 3D models and detailed AI prompts for **20 main dragons** from the *Game of Thrones* and *House of the Dragon* series.

## Run it

**Online:** <https://joske0000.github.io/got-hotd-dragons/>. Pick a dragon there and fly, look at the dragons, or explore King's Landing. Flying needs a keyboard or a gamepad; on a phone use the dragon viewer.

**On your computer:** the pages load their models from separate files, which browsers block when a page is opened by double click, so serve the folder:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000/>. An internet connection is needed, because Three.js comes from a public server (unpkg).

| Page | What it is |
|---|---|
| `index.html` | Start page: dragon choice and links to the pages below |
| `world/` | Free flight, see [world/README.md](./world/README.md) for the controls |
| `viewer.html` | One dragon with poses, fire and measurements |
| `mobile/` | Dragon viewer for phones |
| `kings-landing/viewer.html` | The city without flying |

## About the dataset

Designed so that every dragon has its own isolated module ready for:
- **Building in Three.js with a local model** (shared contract [THREEJS_MODULE_CONTRACT.md](./THREEJS_MODULE_CONTRACT.md) + a 4-phase `build-prompt.md` for every dragon),
- **A Three.js 3D size comparison scene** (`1 unit = 1 meter`, every module has `bounding_box_m`, a HEX palette and PBR parameters),
- **Generating 3D models** (Meshy / Tripo3D / Rodin / Blender → `.glb`),
- **Generating concept images and video battles** (Veo / Sora / Runway / Kling).

## Repository structure

```text
got-hotd-dragons/
├── README.md                    # Project overview and instructions
├── SIZE_COMPARISON.md           # Comparison table and visual scale of all 20 dragons
├── THREEJS_MODULE_CONTRACT.md   # Technical contract for all Three.js modules (model.js)
├── data/
│   └── dragons.json             # Master catalog of all dragons (ready to import in Three.js)
├── reference-images/            # Not in the repository: pictures for comparison, scripts/fetch_images.py downloads them
│   └── <slug>/
│       ├── 01_main.jpg ...
│       └── manifest.json
├── scripts/
│   ├── fetch_images.py          # Script that downloads reference images
│   └── build_dataset.py         # Generator of all modules, JSON files and .md prompts
└── dragons/                     # Clean working folders for the local agent (no binary images)
    └── <slug>/
        ├── data.json            # Not in the repository: scripts/build_dataset.py writes it from its own data
        ├── build-prompt.md      # 4-phase Three.js build prompt for a local model
        ├── prompt.md            # Detailed 3D, image and video prompts + anatomy
        └── model.js             # Three.js model of the dragon
```

## Quick size overview

See the complete comparison in [SIZE_COMPARISON.md](./SIZE_COMPARISON.md).

## Dragon modules (largest to smallest)

- **[Balerion](./dragons/balerion/prompt.md)** (`125.0 m` / wingspan `205.0 m`) — The Black Dread ([build-prompt.md](./dragons/balerion/build-prompt.md))
- **[Vhagar](./dragons/vhagar/prompt.md)** (`90.0 m` / wingspan `150.0 m`) — Queen of All Dragons ([build-prompt.md](./dragons/vhagar/build-prompt.md))
- **[Vermithor](./dragons/vermithor/prompt.md)** (`78.0 m` / wingspan `130.0 m`) — The Bronze Fury ([build-prompt.md](./dragons/vermithor/build-prompt.md))
- **[Silverwing](./dragons/silverwing/prompt.md)** (`68.0 m` / wingspan `115.0 m`) — The Silver Queen's Mount ([build-prompt.md](./dragons/silverwing/build-prompt.md))
- **[Caraxes](./dragons/caraxes/prompt.md)** (`66.0 m` / wingspan `102.0 m`) — The Blood Wyrm ([build-prompt.md](./dragons/caraxes/build-prompt.md))
- **[Dreamfyre](./dragons/dreamfyre/prompt.md)** (`62.0 m` / wingspan `105.0 m`) — Mother of Daenerys's Eggs (rumored) ([build-prompt.md](./dragons/dreamfyre/build-prompt.md))
- **[Meleys](./dragons/meleys/prompt.md)** (`58.0 m` / wingspan `96.0 m`) — The Red Queen ([build-prompt.md](./dragons/meleys/build-prompt.md))
- **[Sheepstealer](./dragons/sheepstealer/prompt.md)** (`44.0 m` / wingspan `74.0 m`) — The Wild Mud-Dragon ([build-prompt.md](./dragons/sheepstealer/build-prompt.md))
- **[Drogon](./dragons/drogon/prompt.md)** (`42.0 m` / wingspan `64.0 m`) — The Winged Shadow / Balerion Reborn ([build-prompt.md](./dragons/drogon/build-prompt.md))
- **[Syrax](./dragons/syrax/prompt.md)** (`38.0 m` / wingspan `62.0 m`) — The Golden Queen's Mount ([build-prompt.md](./dragons/syrax/build-prompt.md))
- **[Rhaegal](./dragons/rhaegal/prompt.md)** (`36.0 m` / wingspan `55.0 m`) — The Green Dragon ([build-prompt.md](./dragons/rhaegal/build-prompt.md))
- **[Viserion](./dragons/viserion/prompt.md)** (`35.0 m` / wingspan `54.0 m`) — The Cream & Gold / Undead Ice-Flame Wight Dragon ([build-prompt.md](./dragons/viserion/build-prompt.md))
- **[Seasmoke](./dragons/seasmoke/prompt.md)** (`34.0 m` / wingspan `56.0 m`) — The Pale Silver-Gray ([build-prompt.md](./dragons/seasmoke/build-prompt.md))
- **[Sunfyre](./dragons/sunfyre/prompt.md)** (`32.0 m` / wingspan `54.0 m`) — The Golden ([build-prompt.md](./dragons/sunfyre/build-prompt.md))
- **[Tessarion](./dragons/tessarion/prompt.md)** (`26.0 m` / wingspan `44.0 m`) — The Blue Queen ([build-prompt.md](./dragons/tessarion/build-prompt.md))
- **[Vermax](./dragons/vermax/prompt.md)** (`22.0 m` / wingspan `36.0 m`) — Jacaerys's Mount ([build-prompt.md](./dragons/vermax/build-prompt.md))
- **[Arrax](./dragons/arrax/prompt.md)** (`18.0 m` / wingspan `30.0 m`) — The Pearlescent Youngster ([build-prompt.md](./dragons/arrax/build-prompt.md))
- **[Moondancer](./dragons/moondancer/prompt.md)** (`14.5 m` / wingspan `24.0 m`) — The Slender Swift ([build-prompt.md](./dragons/moondancer/build-prompt.md))
- **[Tyraxes](./dragons/tyraxes/prompt.md)** (`6.0 m` / wingspan `10.0 m`) — Joffrey's Young Dragon ([build-prompt.md](./dragons/tyraxes/build-prompt.md))
- **[Stormcloud](./dragons/stormcloud/prompt.md)** (`3.2 m` / wingspan `5.5 m`) — Aegon III's Hatchling ([build-prompt.md](./dragons/stormcloud/build-prompt.md))

## Next step (Three.js)

When you are ready for the Three.js phase, the entry of every dragon in `data/dragons.json` already contains:
- `dimensions.length_m`, `dimensions.wingspan_m`, `dimensions.height_standing_m`
- `flight.swiftness`: 1 is usual for its size, more is faster (`speedsOf()` in `world/flight.js` turns it into speeds)
- `colors.*_hex` for procedural materials / shaders
- `threejs_hints.bounding_box_m`, `roughness`, `metalness`, `emissive_flame`