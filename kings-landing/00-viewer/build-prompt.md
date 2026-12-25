# 00 — Preglednik svijeta

> **Cilj:** `kings-landing/viewer.html`  
> **Uz prompt zalijepi:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Što mora imati
- [ ] Učitava module redom i radi i kad neki još ne postoji (samo ga preskoči i ispiše)
- [ ] Kvačica za uključivanje/isključivanje svakog modula
- [ ] Kamere iz `data.json` + slobodna orbita i let tipkama
- [ ] Mjerilo: čovjek 1,8 m, kuća 9 m, zid 20 m
- [ ] Izbornik zmaja i točke (`dragon_anchors`) na koju se zmaj postavlja
- [ ] Prikaz FPS-a, broja trokuta i poziva crtanja

## Faza 1 — scena i učitavanje modula

```text
Create `kings-landing/viewer.html` using three@0.170.0 from an import map (same setup as ../viewer.html).
- WebGLRenderer with antialias and logarithmicDepthBuffer: true; camera fov 50, near 1, far 25000.
- OrbitControls plus WASD/QE fly movement (Shift = faster).
- Fetch ./layout.json, build terrain = createTerrainMath(layout) from ./shared/terrain-math.js.
- Dynamically import ./01-terrain/model.js ... ./09-atmosphere/model.js. A missing or failing module is listed in the HUD and skipped; it must not stop the others.
- Call createModule(THREE, { layout, terrain, quality, scene }) (scene is used only by 09-atmosphere), add result.group, call result.update(dt, { camera, time }) every frame.
- HUD: per-module checkbox, camera preset buttons, FPS, renderer.info triangles and draw calls.
- Until modules exist, show a fallback ground mesh sampled from terrain.getHeight and simple boxes for the landmarks in layout.json.
- URL params: ?cam=<preset>&hud=0 (for screenshots). Set window.__WORLD_READY__ when loaded.
```

## Faza 2 — zmajevi

```text
Extend viewer.html (keep Phase 1 intact):
- Dropdown with dragons from ../data/dragons.json; import ../dragons/<slug>/model.js -> createDragon(THREE, {}).
- Dropdown with layout.dragon_anchors. Put the dragon inside a holder THREE.Group and move the holder, never the dragon.group itself, so its own animation is not overwritten. Never scale a dragon.
- Warn in the HUD when the dragon wingspan exceeds anchor.max_wingspan_m.
- Pose buttons idle/fly/roar/attack and fire toggle.
- "Fly path" mode: holder follows a CatmullRomCurve3 through the anchors of kind "flight" at 40 m/s, facing the direction of travel (dragons face +Z).
```

## Kontrola
Pokreni lokalni server iz korijena repozitorija (`python3 -m http.server`) i otvori `/kings-landing/viewer.html`. Provjeri da grad radi i bez ijednog gotovog modula.
