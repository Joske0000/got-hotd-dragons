// Below and around the castle: the cavern that the sea runs into, with its landing; the spray at the foot of the cliffs,
// the ships that the bay has broken, and the old stones on the moor.
import { createFleet } from '../../builder/boats.js';
import { createHollow } from '../../builder/hollow.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { skeleton } from '../driftmark/parts.js';
import { ravens } from '../oldtown/parts.js';
import { CLOTHS, LIVERY } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 137 } = {}) {
  const { palette: P } = layout;
  const stage = createStage(THREE, {
    id: 'stormsend-shore', terrain, quality, seed, course: 0.8, moss: 1.6,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#77766f', roof: P.roof, timber: P.timber, wood: P.wood, banner: P.banner },
  });
  const { kit, mat, shapes, random, add, ground, flames, people } = stage;
  const [cave] = layout.caves;
  const space = createHollow(THREE, stage, terrain, { stone: '#b6b7b0', glow: '#9db0b4' })(cave, '#b9b8b0');
  const { a } = space;
  const put = (geometry, m, u, y, v, sx, sy, sz, extra = {}) => {
    const [x, z] = space.place(u, v);
    add(geometry, m, x, y, z, sx, sy, sz, { ry: a, ...extra });
  };

  // ---------- The barred passage ----------
  const water = kit.material({ color: '#1c4148', roughness: 0.16, envMapIntensity: 0.3 });
  put(kit.own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), water, 0, 0.22, cave.deep / 2 + 3, cave.wide * 1.6, 1, cave.deep - 4, { shadow: false });
  {
    const G = 27;
    const w = space.half(G);
    // The grate hangs up in the vault; its two wings stand open against the walls.
    const crown = space.height(G);
    for (let u = -w + 2; u < w - 1; u += 1.5) {
      const high = crown * (1 - Math.abs(u / w) ** 2.6);
      if (high > crown - 7) put(kit.box, mat.metal, u, crown - 8, G, 0.32, high - crown + 9, 0.32);
    }
    for (const h of [6.4, 3.2]) put(kit.box, mat.metal, 0, crown - h, G, w * 1.3, 0.4, 0.44);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 8; k++) put(kit.box, mat.metal, s * (w - 3.4 - k * 0.12), -3, G + 1 + k * 1.4, 0.3, 14, 0.3);
      for (const h of [2, 6, 10]) put(kit.box, mat.metal, s * (w - 3.8), h, G + 6, 0.36, 0.4, 11, { ry: a - s * 0.085 });
      put(kit.box, mat.stone, s * (w - 1.6), -6, G - 0.6, 4, 22, 3.4);
      put(kit.box, mat.trim, s * (w - 1.6), 16, G - 0.6, 4.6, 0.8, 4);
    }
    // A landing along the east side and at the back, with a stair that goes up into the rock.
    for (let v = 40; v < 100; v += 6) {
      const e = space.half(v);
      put(kit.box, mat.dark, e - 3, -8, v, 10, 10.2, 6.05);
      put(kit.box, mat.paving, e - 3, 2.2, v, 10, 0.35, 6.05);
      if (v % 12 < 6) put(kit.cylinder, mat.timber, e - 7.6, 2.4, v, 0.5, 1.1, 0.5);
    }
    put(kit.box, mat.dark, 0, -8, 100, 54, 10.55, 12);
    for (let k = 0; k < 14; k++) put(kit.box, mat.paving, 0, 1, 96 + k * 0.6, 7, 1.7 + k * 0.42, 0.65);
    put(shapes.arch(0.3, 0.45, 0.75, true), mat.trim, 0, 7.8, 104.4, 9, 9, 2.4);
    put(kit.box, mat.timber, 0, 7.8, 104.6, 5.2, 6, 1.4);
    for (let v = 34; v < 98; v += 13) for (const s of [-1, 1]) {
      const [x, z] = space.place(s * (space.half(v) - 2.4), v);
      put(kit.box, mat.metal, s * (space.half(v) - 2.2), 5.4, v, 0.9, 0.2, 0.2);
      flames.push([x, 6, z, 0.5]);
      if (s > 0) {
        const [px, pz] = space.place(space.half(v) - 5, v + 4);
        people.standing.push({ x: px, z: pz, y: 2.55, yaw: a - 1.4, guard: v > 60 });
        for (const k of [0, 1.7]) put(kit.box, k ? mat.wood : mat.timber, space.half(v) - 3.4, 2.5, v + 6 + k, 1.4, 1.2 + k * 0.3, 1.4);
      }
    }
  }

  // ---------- Ships ----------
  const fleet = createFleet(THREE, kit, { random, swell: 2.6, livery: { hull: '#4c4034', stripe: '#c4942a', sail: '#c9a03a' }, ground: (x, z) => (space.inside(x, z) ? -9 : ground(x, z)) });
  for (const [u, v, yaw] of [[-3, 50, a + 0.1], [6, 74, a - 0.2], [-8, 34, a + 0.4], [2, 12, a - 0.1]]) fleet.float('boat', ...space.place(u, v), yaw, { tight: 0.5 });
  // They ride out the weather in the lee of the headland.
  for (const [type, x, z, yaw] of [['galley', 270, 330, 0.5], ['cog', 360, 390, 0.7], ['cog', 250, -330, 0.6], ['cog_sailing', 640, 420, 0.9], ['galley_sailing', 720, -380, 0.8], ['cog_sailing', 700, 130, 1.1]]) fleet.float(type, x, z, yaw, { deep: -6 });
  for (let k = 0; k < 9; k++) fleet.float('boat', random.range(200, 340), random.range(230, 420), random() * 6.28, { deep: -4 });
  const afloat = fleet.finish();

  // Those that did not get so far lie on the reefs.
  const wreck = kit.material({ color: '#6e6a62', vertexColors: true, roughness: 0.95 });
  layout.reef.forEach(([x, z], k) => {
    const y = ground(x, z);
    add(skeleton(THREE, kit, [0.75, 0.4, 0.6][k]), wreck, x, y - 1.6, z, 0.95, 0.95, 0.95, { ry: 0.7 + k * 1.9, rx: [0.42, -0.5, 0.3][k], rz: [0.12, -0.16, 0.2][k] });
    add(kit.cylinder, mat.timber, x + 3, y - 1, z - 4, 0.7, 17, 0.7, { rz: 0.5 + k * 0.2, rx: 0.3 });
    add(kit.box, mat.timber, x - 2, y + 7, z - 3, 0.4, 0.4, 9, { rx: 0.3, ry: k });
    for (let n = 0; n < 14; n++) {
      const [px, pz] = [x + (dice(n, k) - 0.5) * 34, z + (dice(n, k, 2) - 0.5) * 30];
      const h = ground(px, pz);
      if (h > -2) add(kit.box, wreck, px, Math.max(h, 0) + 0.1, pz, 0.35, 0.16, 2 + 4 * dice(n, 5), { ry: n * 1.3, rx: 0.1 });
    }
  });

  // ---------- Spray ----------
  // Where the swell breaks on the rock it goes up as white water.
  const jet = (x, z, power) => stage.smokes.push({ at: [x, 0.5, z], spread: 5 * power, rise: 17 * power, drift: [-9, -3], size: [3 * power, 13 * power], life: 3.4 + 1.3 * dice(x, z), count: 11, shade: 1.5, glow: 0, thick: 0.62 });
  for (let k = 0; k < 13; k++) {
    // Outwards from the headland until the water begins.
    const b = 0.42 + (k / 12) * 2.3;
    for (let r = 120; r < 260; r += 3) {
      const [x, z] = [190 + Math.sin(b) * r, Math.cos(b) * r];
      if (ground(x, z) > -1.5) continue;
      jet(x, z, 0.7 + 0.6 * dice(k, 4));
      break;
    }
  }
  for (const [x, z, r] of layout.stacks) jet(x + r + 5, z + 2, 0.5 + 0.3 * dice(x));
  for (const [x, z, r] of layout.reef) jet(x + r, z, 0.6);

  // ---------- The old stones ----------
  // Older than the castle; people say the spells in its walls were first tried here.
  {
    const old = kit.clay({ color: '#7d7f7a', roughness: 0.95 }, { size: 6, weather: 1 });
    const [ox, oz] = [-345, -205];
    for (let k = 0; k < 13; k++) {
      const b = (k / 13) * Math.PI * 2;
      const fallen = k === 4 || k === 9;
      const [x, z] = [ox + Math.sin(b) * 19, oz + Math.cos(b) * 19];
      const h = 5 + 3 * dice(k, 8);
      const y = ground(x, z);
      if (fallen) add(shapes.rock(k), old, x, y + 0.7, z, 3, 2, h, { ry: b });
      else add(shapes.rock(k), old, x, y + h * 0.42, z, 3.2, h * 1.35, 2, { ry: b, rx: (dice(k, 9) - 0.5) * 0.2 });
    }
    add(shapes.rock(1), old, ox, ground(ox, oz) + 0.4, oz, 6, 2, 3.4, { ry: 0.7 });
  }

  const gulls = ravens(THREE, kit, [430, 34, 90], 40, 120, '#e4e6e4');
  return stage.finish({
    livery: LIVERY, cloths: CLOTHS, perRoute: 8,
    update(dt, camera, time) {
      afloat.update(time, camera);
      gulls(time);
    },
    interior: (x, z) => space.inside(x, z),
  });
}
