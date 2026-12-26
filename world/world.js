// Streams regions in and out. Every region lives in its own local coordinates;
// the world only moves its root group and hands modules a camera in local space.
// Between the regions lies the shared land from land.js.
import { paintSurfaces } from '../kings-landing/shared/kit.js';
import { createLand } from './land.js';
import { edgeOf } from './builder/maths.js';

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
      return { ...definition, layout, terrain: createTerrainMath(layout), terrain_path: definition.terrain, cliffs: (layout.cliffs ?? []).map(edgeOf), root, modules_: [], covers: false, surface: null, wanted: false, busy: null };
    })
  );

  const map = config.land ? await loadJson(config.land) : null;
  const land = map && createLand(map, regions);
  const proxy = new THREE.PerspectiveCamera();

  function unload(region) {
    for (const module of region.modules_) module.dispose();
    region.modules_ = [];
    region.surface = null;
    region.covers = false;
  }

  const breath = () => new Promise((resolve) => setTimeout(resolve, 0));
  // Runs a builder that yields, a few thousandths of a second at a time.
  async function inPieces(steps) {
    for (let from = performance.now(), step = steps.next(); ; step = steps.next()) {
      if (step.done) return step.value;
      if (performance.now() - from < 7) continue;
      await breath();
      from = performance.now();
    }
  }
  // A hidden page draws no pictures, so do not wait for one for ever.
  const picture = () => new Promise((resolve) => {
    setTimeout(resolve, 60);
    globalThis.requestAnimationFrame?.(() => setTimeout(resolve, 0));
  });
  let surfaces = null; // the pictures of stone, tiles and boards that every place needs

  async function load(region) {
    surfaces ??= (async () => {
      for (const _ of paintSurfaces(THREE)) await breath();
    })();
    await surfaces;
    for (const path of region.modules) {
      try {
        const { createModule, build } = await loadModule(region.base + path);
        // Let a picture through between modules, so flying does not freeze.
        await picture();
        // Half a region would count as loaded when the dragon comes back.
        if (!region.wanted) return unload(region);
        const options = { layout: region.layout, terrain: region.terrain, quality, scene, shared: !!land };
        const module = build ? await inPieces(build(THREE, options)) : createModule(THREE, options);
        region.root.add(module.group);
        region.modules_.push(module);
        region.covers = region.ground !== 'shared'; // the first module of a region is its ground
      } catch (error) {
        onError(`${region.id}/${path}`, error);
      }
    }
    onLoad?.(region);
  }

  // The Wall belongs to the land and to no region.
  const rampart = (x, z) => land?.wall?.top(x, z) ?? -Infinity;

  // Room or passage around a point, for modules that describe their inside; see WORLD_MODULE_CONTRACT.md.
  function room(x, z, y) {
    if (y === undefined) return null;
    for (const region of regions) {
      for (const module of region.modules_) {
        const found = module.interior?.(x - region.origin[0], z - region.origin[1]);
        // Where a gatehouse has come down there is no way through it any more, only a heap.
        if (found && y < found.ceiling && y > found.floor - 30 && !region.open?.(x, z)) return found;
      }
    }
    return null;
  }

  return {
    regions,
    map,
    land,
    // What is overhead at height `y`: a finite number only inside a building.
    ceiling: (x, z, y) => room(x, z, y)?.ceiling ?? Infinity,
    // Highest solid surface (sea, ground or, once a region has its height map, a building) under a world position.
    // Give `y` to ask from inside a building; without it the roof counts.
    floor(x, z, y) {
      const inside = room(x, z, y);
      if (inside) return inside.floor;
      let height = Math.max(0, rampart(x, z));
      let covered = false;
      for (const region of regions) {
        if (distanceToRegion(region, x, z) > 0) continue;
        covered = true;
        const [lx, lz] = [x - region.origin[0], z - region.origin[1]];
        height = Math.max(height, region.terrain.getHeight(lx, lz), region.surface?.(lx, lz) ?? 0);
      }
      return covered || !land ? height : Math.max(height, land.getHeight(x, z));
    },
    // The bare ground, whatever has been built on it.
    ground(x, z) {
      const region = regions.find((r) => distanceToRegion(r, x, z) === 0);
      return region ? region.terrain.getHeight(x - region.origin[0], z - region.origin[1]) : land ? land.getHeight(x, z) : 0;
    },
    // Bare rock or earth, which claws can climb, and nothing that was built. `cliffs` in a layout: bands where the
    // rock is a model of its own and stands out from the ground.
    rock(x, z) {
      if (this.floor(x, z) - Math.max(0, this.ground(x, z)) < 1 || land?.wall?.wounds?.heapTop(x, z) > 0) return true;
      return regions.some((r) => distanceToRegion(r, x, z) === 0 && r.cliffs.some(({ edge }) => edge(x - r.origin[0], z - r.origin[1]) > 0));
    },
    // The ground below the water, which floor() leaves out.
    bed(x, z, y) {
      const inside = room(x, z, y);
      if (inside) return inside.bed ?? inside.floor;
      const region = regions.find((r) => distanceToRegion(r, x, z) === 0);
      if (!region) return land ? Math.max(land.getHeight(x, z), rampart(x, z)) : 0;
      const [lx, lz] = [x - region.origin[0], z - region.origin[1]];
      return Math.max(region.terrain.getHeight(lx, lz), region.surface?.(lx, lz) ?? -1000, rampart(x, z));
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
