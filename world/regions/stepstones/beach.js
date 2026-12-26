// The war beach and what the sea does with it: burnt and buried ships, stakes that the tide covers, crabs, pools between
// the rocks, black columns that go out to sea like stairs, the gallows on its islet, pillars, an arch and a blowhole.
import { createFleet } from '../../builder/boats.js';
import { dice, edgeOf } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { skeleton } from '../driftmark/parts.js';
import { chalkRock, naturalArch } from '../gulltown/parts.js';
import { softly } from '../highgarden/parts.js';
import { ravens } from '../oldtown/parts.js';
import { crab, gibbet, hexagon, stake, whaleBones } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 419 } = {}) {
  const { palette: P, wrecks, tide, pools, steps, gallows, stacks, reef, arch, blowhole } = layout;
  const stage = createStage(THREE, {
    id: 'stepstones-beach', terrain, quality, seed, course: 0.8, moss: 0.4,
    colours: { stone: P.stone, dark: P.stone_shade, trim: P.trim, paving: '#8d7a62', roof: P.roof, timber: P.timber, wood: P.wood, banner: P.pirate },
  });
  const { kit, mat, shapes, random, add, ground, beside, flames, near } = stage;
  const painted = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.85 });
  const jet = (x, y, z, power, more = {}) => stage.smokes.push({ at: [x, y, z], spread: 4 * power, rise: 15 * power, drift: [-5, -2], size: [2.4 * power, 11 * power], life: 3.4 + 1.3 * dice(x, z), count: 10, shade: 1.5, glow: 0, thick: 0.6, ...more });

  // ---------- Ships that did not get away ----------
  const char = kit.material({ color: '#564a40', vertexColors: true, roughness: 0.95 });
  const planks = kit.material({ color: '#8d7f6c', vertexColors: true, roughness: 0.95 });
  const hulls = [0.5, 0.8, 0.3].map((share) => skeleton(THREE, kit, share));
  const sail = kit.material({ color: '#b7a888', side: THREE.DoubleSide, roughness: 0.95 });
  wrecks.forEach(([x, z, yaw, rx, rz], k) => {
    const y = ground(x, z);
    const burnt = k % 2 === 0;
    const wood = burnt ? char : planks;
    add(hulls[k % 3], wood, x, y - 2.2 - 0.6 * (k % 2), z, 1.12, 1.12, 1.12, { ry: yaw, rx, rz: rz * 0.4 });
    // The mast has gone over the side, with what is left of the sail.
    const [mx, mz] = beside(x, z, yaw, -3, rx > 0 ? 3 : -3);
    add(kit.cylinder, burnt ? char : mat.timber, mx, y - 1, mz, 0.62, 19, 0.62, { ry: yaw, rz: 0.9, rx: 0.35 });
    add(kit.box, mat.timber, ...[mx - 4, y + 4.4, mz + 1], 0.32, 0.32, 9, { ry: yaw + 0.6, rx: 0.25 });
    if (!burnt) for (const s of [-1, 1]) add(shapes.cloth(), sail, mx - 4 + s * 1.7, y + 4.6, mz + 1 + s * 2.2, 3.2, 4.4, 1, { ry: yaw + 2.1 });
    for (let n = 0; n < 22; n++) {
      const [px, pz] = [x + (dice(n, k) - 0.5) * 46, z + (dice(n, k, 2) - 0.5) * 34];
      const h = ground(px, pz);
      if (h < -0.6) continue;
      if (n % 5 === 0) add(kit.cylinder, wood, px, h - 0.5, pz, 0.4, 2.4 + 2 * dice(n, 7), 0.4, { ry: n, rx: 0.7 });
      else add(kit.box, wood, px, Math.max(h, 0) + 0.04, pz, 0.42, 0.14, 2 + 4 * dice(n, 5), { ry: n * 1.3, rx: 0.06 });
    }
    if (burnt) {
      // It still burns in three or four places; the rest only glows.
      for (let n = 0; n < 15; n++) {
        const seat = Math.floor(n / 4);
        const c = -14 + seat * 8.5 + (dice(n, k) - 0.5) * 3.4;
        const s = Math.sin(yaw);
        const [fx, fz] = [x + Math.cos(yaw) * c + s * (dice(n, k, 4) - 0.5) * 3.6, z - s * c + Math.cos(yaw) * (dice(n, k, 4) - 0.5) * 3.6];
        flames.push([fx, y + 0.2 + 1.3 * dice(k, n), fz, 0.45 + 0.8 * dice(n, k, 6) ** 2]);
        if (n % 2) add(kit.box, mat.embers, fx, y + 0.1 + dice(k, n), fz, 2.2, 0.3, 0.3, { ry: yaw + dice(n) });
      }
      stage.smoke(x, y + 4, z, { rise: 85, size: [3, 34], life: 24, count: 13, thick: 0.55, shade: 0.34, spread: 5 });
    }
  });
  // Two more lie on the reefs; one of them still burns.
  reef.slice(0, 2).forEach(([x, z], k) => {
    add(hulls[k + 1], k ? planks : char, x + 4, -1.8, z - 3, 1.1, 1.1, 1.1, { ry: 0.8 + k * 1.7, rx: k ? -0.5 : 0.4, rz: 0.14 });
    if (k) return;
    for (let n = 0; n < 5; n++) flames.push([x - 7 + n * 5, 2.6 + dice(n), z - 6 + n * 2.6, 2.2 + 1.6 * dice(n, 3)]);
    stage.smoke(x, 7, z, { rise: 150, size: [4, 60], life: 30, count: 16, thick: 0.62, shade: 0.26, spread: 6 });
  });

  // ---------- Stakes for the tide ----------
  const posts = [0, 1, 2].map((n) => stake(THREE, kit, n));
  const [[x0, x1], [z0, z1]] = [tide.x, tide.z];
  for (let row = 0; row < 4; row++) for (let k = 0; k < 24; k++) {
    const [x, z] = [x0 + ((row + 0.3 * dice(k, row)) / 3.4) * (x1 - x0), z0 + ((k + 0.7 * dice(row, k)) / 24) * (z1 - z0)];
    if (dice(k, row, 3) < 0.3 || wrecks.some((w) => Math.hypot(w[0] - x, w[1] - z) < 24)) continue;
    const h = ground(x, z);
    if (h < -1.4 || h > 3.6) continue;
    add(posts[(k + row) % 3], painted, x, h, z, 1.15, 0.95 + 0.25 * dice(k, 8), 1.15, { ry: 1.57 + (dice(k, row, 4) - 0.5) * 1.2, rx: (dice(row, k, 5) - 0.5) * 0.28, rz: (dice(k, row, 6) - 0.5) * 0.3 });
  }

  // ---------- Crabs ----------
  const many = quality === 'low' ? 140 : 300;
  const crabs = new THREE.InstancedMesh(crab(THREE, kit), kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.55 }), many);
  crabs.userData.soft = true;
  crabs.frustumCulled = false;
  crabs.receiveShadow = true;
  kit.group.add(crabs);
  const shells = ['#b8482c', '#c75f35', '#9c3a2a', '#a8623c', '#7f4436'].map((c) => new THREE.Color(c));
  const homes = [];
  for (let i = 0; homes.length < many && i < many * 30; i++) {
    // Most of them sit where the stakes are, some in the wrecks and on the rocks.
    const [x, z] = [random.range(x0 - 26, x1 + 16), random.range(z0 - 130, z1 + 70)];
    const h = ground(x, z);
    if (h < 0.25 || h > 4.4) continue;
    homes.push({ x, z, a: random() * 6.283, size: 0.45 + 0.75 * random() ** 2, reach: 1.5 + 5 * random(), pace: 0.16 + 0.24 * random(), late: random() * 40 });
    crabs.setColorAt(homes.length - 1, random.pick(shells));
  }
  crabs.count = homes.length;
  const spot = new THREE.Object3D();
  const scuttle = (time, camera) => {
    crabs.visible = Math.hypot(camera.position.x - 140, camera.position.z - 80) < 620;
    if (!crabs.visible) return;
    homes.forEach((c, i) => {
      // They run sideways, stop, and run back.
      const t = (time * c.pace + c.late) % 2;
      const share = Math.min(1, Math.max(0, (Math.abs(t - 1) - 0.3) / 0.4));
      const way = share * share * (3 - 2 * share) - 0.5;
      const running = share > 0 && share < 1 ? 1 : 0;
      const [x, z] = [c.x + Math.cos(c.a) * way * c.reach, c.z - Math.sin(c.a) * way * c.reach];
      spot.position.set(x, ground(x, z) + 0.03 * running * Math.abs(Math.sin(time * 19 + i)), z);
      spot.rotation.set(0, c.a + 0.12 * running * Math.sin(time * 23 + i), 0);
      spot.scale.setScalar(c.size);
      spot.updateMatrix();
      crabs.setMatrixAt(i, spot.matrix);
    });
    crabs.instanceMatrix.needsUpdate = true;
  };

  // ---------- Pools that the tide leaves between the rocks ----------
  const red = kit.clay({ color: P.rock, roughness: 0.95 }, { size: 6, weather: 1 });
  const green = kit.clay({ color: P.green, roughness: 0.9 }, { size: 6, weather: 1 });
  const clear = kit.material({ color: '#3f8f8c', roughness: 0.05, transparent: true, opacity: 0.72, envMapIntensity: 0.9 });
  const life = ['#c4533f', '#d98a4a', '#8a4a7a', '#4f7a4a', '#d8c25a'];
  pools.forEach(([x, z, r], k) => {
    const y = ground(x, z);
    stage.sheet(stage.ring([x, z], r), [], y + 0.42, clear).userData.soft = true;
    for (let i = 0, n = Math.round(r * 3.4); i < n; i++) {
      const [a, d] = [(i / n) * 6.283, r + 0.8 + 1.6 * dice(i, k)];
      const w = 1.7 + 2 * dice(k, i);
      const [px, pz] = [x + Math.sin(a) * d, z + Math.cos(a) * d];
      add(shapes.rock(i), i % 3 ? red : green, px, ground(px, pz) + w * 0.12, pz, w * 1.25, w * 0.75, w, { ry: i * 1.7 });
    }
    near.add(x, y, z, (put, rnd) => {
      for (let i = 0; i < r * 9; i++) {
        const [a, d] = [rnd() * 6.283, r * Math.sqrt(rnd()) * 0.92];
        put(i % 3 ? 'stone' : 'cone', { x: x + Math.sin(a) * d, y: y + 0.02, z: z + Math.cos(a) * d, sx: rnd.range(0.15, 0.6), sy: rnd.range(0.1, 0.36), sz: rnd.range(0.15, 0.6), ry: rnd() * 6, color: rnd.pick(life) });
      }
    });
  });
  // Broken rock at the foot of the headland and round the pillars.
  for (let i = 0; i < 130; i++) {
    const [x, z] = i % 2 ? [random.range(-60, 150), random.range(-548, -400)] : [176 + random.range(-52, 52), -268 + random.range(-52, 52)];
    const h = ground(x, z);
    if (h < -3 || h > 6 || pools.some((p) => Math.hypot(p[0] - x, p[1] - z) < p[2] + 4)) continue;
    const w = 1.2 + 4.4 * random() ** 3;
    add(shapes.rock(i), i % 4 ? red : green, x, h + w * 0.2, z, w * 1.3, w, w, { ry: random() * 6 });
  }

  // ---------- The black stairs ----------
  const basalt = kit.clay({ color: '#6b6c70', roughness: 0.85 }, { size: 4, weather: 1 });
  const hex = hexagon(THREE, kit);
  const R = 2;
  const reach = edgeOf({ line: steps.line, width: steps.width + 26, rough: 7 });
  const isles = steps.stones.map(([x, z, r]) => edgeOf({ at: [x, z], radius: r + 8, rough: 3 }));
  const [ax, az, bx, bz] = [-70, 440, 540, 590];
  for (let j = 0; az + j * 1.5 * R < bz; j++) for (let i = 0; ax + i * 1.732 * R < bx; i++) {
    const [x, z] = [ax + (i + (j % 2) / 2) * 1.732 * R, az + j * 1.5 * R];
    const main = reach.edge(x, z);
    const inside = Math.max(main, ...isles.map((s) => s.edge(x, z)));
    if (inside < 0 || (inside < 4 && dice(i, j) < 0.35)) continue;
    const h = ground(x, z);
    // They follow the land in steps of one stone. Feet stand on the land itself, so nothing stops a dragon here and
    // nothing breaks.
    const top = Math.round((Math.max(h, main > 0 ? 0.5 : 0.3) + 0.7 * dice(Math.floor(i / 3), Math.floor(j / 3)) + 0.5 * dice(i, j, 2)) / 0.5) * 0.5 - 0.15;
    const tone = 0.78 + 0.34 * dice(i, j, 5);
    add(hex, basalt, x, Math.min(h, top) - 3.5, z, R, top - Math.min(h, top) + 3.5, R, { color: new THREE.Color(tone, tone, tone * 1.02) });
  }

  // ---------- The gallows ----------
  {
    const { at: [x, z], top: Y } = gallows;
    const cage = gibbet(THREE, kit);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 6.283 + 0.3;
      const [px, pz] = [x + Math.sin(a) * 25, z + Math.cos(a) * 25];
      add(cage, painted, px, ground(px, pz), pz, 1.35, 1.35, 1.35, { ry: a - 1.571, rx: (dice(k, 2) - 0.5) * 0.12 });
    }
    add(cage, painted, x, Y, z, 2.1, 2.1, 2.1, { ry: 0.6 });
    for (let k = 0; k < 9; k++) add(shapes.rock(k), basalt, x + (dice(k, 1) - 0.5) * 9, Y + 0.6, z + (dice(k, 3) - 0.5) * 9, 2.6, 1.8, 2.2, { ry: k });
    stage.brazier(x + 7, z - 6, 1.1, Y);
  }

  // ---------- Pillars, arch and blowhole ----------
  const cliff = chalkRock(THREE, kit, '#8f6153');
  // The pillars themselves are part of the land; blocks that broke off lie round them.
  stacks.forEach(([x, z, r], k) => {
    if (ground(x + r + 14, z) < 0) jet(x + r + 6, 0.5, z + 2, 0.45 + 0.3 * dice(k));
    for (let i = 0; i < 9; i++) {
      const [a, d] = [dice(i, k) * 6.283, r + 5 + 7 * dice(k, i)];
      const w = 1.6 + 3 * dice(i, k, 3);
      const [px, pz] = [x + Math.sin(a) * d, z + Math.cos(a) * d];
      const h = ground(px, pz);
      if (h > -4 && h < 7) add(shapes.rock(i), i % 3 ? red : green, px, h + w * 0.2, pz, w * 1.4, w, w, { ry: i });
    }
  });
  {
    const { at: [x, z], facing_deg, span, ceil } = arch;
    const a = (facing_deg * Math.PI) / 180;
    const m = kit.mesh(naturalArch(THREE, kit, { span, ceil, fine: 2 }, 3), cliff, x, 0, z);
    m.rotation.y = a;
    m.scale.set(1, 1, 1.5);
    for (let v = -24; v <= 24; v += 3) {
      const [px, pz] = beside(x, z, a, 0, v);
      stage.passages.push({ x: px, z: pz, a, w: span / 2 - 1.5, d: 1.6, floor: ground(px, pz), ceiling: ceil - 1.5 });
    }
    for (const s of [-1, 1]) jet(...((p) => [p[0], 0.5, p[1]])(beside(x, z, a, s * (span / 2 + 3), 16)), 0.6);
  }
  jet(blowhole[0], ground(...blowhole) - 1, blowhole[1], 1.1, { spread: 1.6, rise: 30, life: 3.1, count: 14 });
  for (let k = 0; k < 14; k++) add(shapes.rock(k), k % 3 ? red : green, blowhole[0] + Math.sin(k * 0.45) * 5, ground(...blowhole) + 0.2, blowhole[1] + Math.cos(k * 0.45) * 5, 3, 1.7, 2.4, { ry: k });
  for (const [n, [x, z, r]] of reef.entries()) {
    jet(x + r, 0.4, z, 0.6);
    for (let k = 0; k < r * 2.2; k++) {
      const [a, d] = [dice(k, n) * 6.283, r * 1.25 * Math.sqrt(dice(n, k))];
      const w = 2 + 5 * dice(k, n, 3) ** 2;
      const [px, pz] = [x + Math.sin(a) * d, z + Math.cos(a) * d];
      add(shapes.rock(k), k % 4 ? red : green, px, ground(px, pz) + w * 0.18, pz, w * 1.5, w * (0.7 + 0.8 * dice(k, 9)), w, { ry: k * 1.3 });
    }
  }

  // ---------- What else the sea has brought ----------
  const bones = kit.material({ color: 0xffffff, vertexColors: true, roughness: 0.75 });
  add(whaleBones(THREE, kit), bones, 96, ground(96, 398) - 0.5, 398, 1.1, 1.1, 1.1, { ry: 0.7 });
  for (let i = 0; i < 120; i++) {
    const [x, z] = [random.range(10, 175), random.range(-400, 440)];
    const h = ground(x, z);
    if (h < 0.2 || h > 5) continue;
    if (i % 3) add(kit.cylinder, mat.wood, x, h + 0.12, z, 0.16 + 0.24 * random(), 2 + 4 * random(), 0.2, { ry: random() * 6, rx: 1.5 });
    else add(shapes.rock(i), i % 2 ? red : green, x, h, z, 0.7 + random(), 0.5, 0.8, { ry: i });
  }
  // Boats that nobody will push out again.
  const fleet = createFleet(THREE, kit, { random, livery: { hull: '#5a4a3a', stripe: P.pirate, sail: '#b7a888' }, ground, swell: 1 });
  for (const [x, z, a] of [[30, -90, 0.4], [44, -160, 1.9], [18, 330, 2.6], [70, 20, 1.2], [36, 196, 0.1]]) fleet.beach('boat', x, z, a, 1.2);
  const afloat = fleet.finish();

  const birds = [
    ravens(THREE, kit, [140, 26, 90], 46, 130, '#e9e9e4'),
    ravens(THREE, kit, [gallows.at[0], 34, gallows.at[1]], 20, 46),
    ravens(THREE, kit, [330, 52, -620], 44, 110, '#e9e9e4'),
  ];
  return softly([basalt], [hex], stage.finish({
    update(dt, camera, time) {
      afloat.update(time, camera);
      scuttle(time, camera);
      for (const fly of birds) fly(time);
    },
  }));
}
