# 00 — World viewer

> **Target:** `kings-landing/viewer.html`  
> **Paste with the prompt:** `../WORLD_MODULE_CONTRACT.md`, `../layout.json`, `./data.json`

## Must have
- [ ] Loads modules in order and works when one does not exist yet (skips and reports it)
- [ ] A checkbox to switch each module on and off
- [ ] Cameras from `data.json` + free orbit and keyboard flight
- [ ] Scale: human 1.8 m, house 9 m, wall 20 m
- [ ] Menu for the dragon and the spot (`dragon_anchors`) it is placed on
- [ ] Shows FPS, triangle count and draw calls

## Phase 1 — scene and module loading

```text
Create `kings-landing/viewer.html` using three@0.170.0 from an import map (same setup as ../viewer.html).
- WebGLRenderer with antialias; camera fov 50, near 1 (farther out the higher the camera is), far 25000.
- OrbitControls plus WASD/QE fly movement (Shift = faster).
- Fetch ./layout.json, build terrain = createTerrainMath(layout) from ./shared/terrain-math.js.
- Dynamically import ./01-terrain/model.js ... ./09-atmosphere/model.js. A missing or failing module is listed in the HUD and skipped; it must not stop the others.
- Call createModule(THREE, { layout, terrain, quality, scene }) (scene is used only by 09-atmosphere), add result.group, call result.update(dt, { camera, time }) every frame.
- HUD: per-module checkbox, camera preset buttons, FPS, renderer.info triangles and draw calls.
- Until modules exist, show a fallback ground mesh sampled from terrain.getHeight and simple boxes for the landmarks in layout.json.
- URL params: ?cam=<preset>&hud=0 (for screenshots). Set window.__WORLD_READY__ when loaded.
```

## Phase 2 — dragons

```text
Extend viewer.html (keep Phase 1 intact):
- Dropdown with dragons from ../data/dragons.json; import ../dragons/<slug>/model.js -> createDragon(THREE, {}).
- Dropdown with layout.dragon_anchors. Put the dragon inside a holder THREE.Group and move the holder, never the dragon.group itself, so its own animation is not overwritten. Never scale a dragon.
- Warn in the HUD when the dragon wingspan exceeds anchor.max_wingspan_m.
- Pose buttons idle/fly/roar/attack and fire toggle.
- "Fly path" mode: holder follows a CatmullRomCurve3 through the anchors of kind "flight" at 40 m/s, facing the direction of travel (dragons face +Z).
```

## Checklist
Start a local server from the repository root (`python3 -m http.server`) and open `/kings-landing/viewer.html`. Check that the city works with no finished module at all.
