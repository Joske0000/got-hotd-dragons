// Streams regions in and out. Every region lives in its own local coordinates;
// the world only moves its root group and hands modules a camera in local space.

export function distanceToRegion(region, x, z) {
  const dx = Math.max(0, Math.abs(x - region.origin[0]) - region.half_size[0]);
  const dz = Math.max(0, Math.abs(z - region.origin[1]) - region.half_size[1]);
  return Math.hypot(dx, dz);
}

export async function createWorld(THREE, { scene, config, loadJson, loadModule, quality = 'medium', onError = console.error, onLoad = null }) {
  const regions = await Promise.all(
    config.regions.map(async (definition) => {
      const layout = await loadJson(definition.base + definition.layout);
      const { createTerrainMath } = await loadModule(definition.base + definition.terrain);
      const root = new THREE.Group();
      root.name = definition.id;
      root.position.set(definition.origin[0], 0, definition.origin[1]);
      scene.add(root);
      return { ...definition, layout, terrain: createTerrainMath(layout), root, modules_: [], surface: null, wanted: false, busy: null };
    })
  );

  const proxy = new THREE.PerspectiveCamera();

  function unload(region) {
    for (const module of region.modules_) module.dispose();
    region.modules_ = [];
    region.surface = null;
  }

  async function load(region) {
    for (const path of region.modules) {
      try {
        const { createModule } = await loadModule(region.base + path);
        // Let a frame through between modules, so flying does not freeze.
        await new Promise((resolve) => setTimeout(resolve, 0));
        if (!region.wanted) return;
        const module = createModule(THREE, { layout: region.layout, terrain: region.terrain, quality, scene });
        region.root.add(module.group);
        region.modules_.push(module);
      } catch (error) {
        onError(`${region.id}/${path}`, error);
      }
    }
    onLoad?.(region);
  }

  // Room or passage around a point, for modules that describe their inside; see WORLD_MODULE_CONTRACT.md.
  function room(x, z, y) {
    if (y === undefined) return null;
    for (const region of regions) {
      for (const module of region.modules_) {
        const found = module.interior?.(x - region.origin[0], z - region.origin[1]);
        if (found && y < found.ceiling && y > found.floor - 30) return found;
      }
    }
    return null;
  }

  return {
    regions,
    // What is overhead at height `y`: a finite number only inside a building.
    ceiling: (x, z, y) => room(x, z, y)?.ceiling ?? Infinity,
    // Highest solid surface (sea, ground or, once a region has its height map, a building) under a world position.
    // Give `y` to ask from inside a building; without it the roof counts.
    floor(x, z, y) {
      const inside = room(x, z, y);
      if (inside) return inside.floor;
      let height = 0;
      for (const region of regions) {
        if (distanceToRegion(region, x, z) > 0) continue;
        const [lx, lz] = [x - region.origin[0], z - region.origin[1]];
        height = Math.max(height, region.terrain.getHeight(lx, lz), region.surface?.(lx, lz) ?? 0);
      }
      return height;
    },
    anchor(regionId, anchorId) {
      const region = regions.find((r) => r.id === regionId);
      const anchor = region.layout.dragon_anchors.find((a) => a.id === anchorId);
      return { ...anchor, pos: [anchor.pos[0] + region.origin[0], anchor.pos[1], anchor.pos[2] + region.origin[1]] };
    },
    // Loads what is near `focus`, drops what is far. Returns when the loads it started are done.
    stream(focus) {
      const started = [];
      for (const region of regions) {
        const distance = distanceToRegion(region, focus.x, focus.z);
        if (distance < region.load_distance) {
          region.wanted = true;
          if (!region.busy && !region.modules_.length) {
            region.busy = load(region).finally(() => (region.busy = null));
            started.push(region.busy);
          }
        } else if (distance > region.load_distance * 1.3) {
          region.wanted = false;
          if (!region.busy) unload(region);
        }
      }
      return Promise.all(started);
    },
    update(dt, { camera, time }) {
      for (const region of regions) {
        if (!region.modules_.length) continue;
        proxy.copy(camera);
        proxy.position.sub(region.root.position);
        proxy.updateMatrixWorld();
        for (const module of region.modules_) module.update?.(dt, { camera: proxy, time });
      }
    },
    loaded: () => regions.filter((r) => r.modules_.length).map((r) => r.id),
  };
}
