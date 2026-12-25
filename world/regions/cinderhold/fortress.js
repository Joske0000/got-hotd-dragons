// Cinderhold itself: curtain wall, the Talon Gate, the landing court, the citadel that rises like a set of organ
// pipes, the hollow Ember Vault where dragons sleep, and the bridge to the beacon on the rock stack.
import { createKit, createRandom, insidePolygon, walk } from '../../../kings-landing/shared/kit.js';
import { createTrees, TREE } from '../../../kings-landing/shared/plants.js';
import { createNear } from '../../../kings-landing/shared/near.js';
import { between, rope } from '../../../kings-landing/shared/near.js';
import { createFlames } from './effects.js';
import { createLife, gargoyle, sittingDragon } from './life.js';
import { createShapes, dice } from './shapes.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 41 } = {}) {
  const kit = createKit(THREE, 'cinderhold-fortress');
  const random = createRandom(seed);
  const shapes = createShapes(THREE, kit);
  const { hex, taper, bowl, spire, fang, face, APOTHEM } = shapes;
  const { palette, wall, citadel, court, vault, stack, mesa } = layout;
  const G = mesa.top;

  const stone = kit.masonry({ color: '#6b666e' }, { course: 0.9, weather: 1, moss: 6 });
  const smoothStone = kit.masonry({ color: '#8b858d' }, { course: 0.55, weather: 0.9 });
  const dark = kit.masonry({ color: '#4b474e' }, { course: 1.3, weather: 1 });
  const flags = kit.masonry({ color: '#767178' }, { course: 1.7, weather: 0.8 });
  const copper = kit.roofing({ color: '#74a294', roughness: 0.6, metalness: 0.15, side: THREE.DoubleSide }, { size: 7 });
  const slate = kit.roofing({ color: '#6a707a' }, { size: 5 });
  const bronze = kit.material({ color: palette.bronze, metalness: 0.75, roughness: 0.38 });
  const iron = kit.material({ color: '#2c2a2d', metalness: 0.7, roughness: 0.5 });
  const wood = kit.planks({ color: '#6e5440' });
  const cloth = kit.material({ color: palette.ember, side: THREE.DoubleSide, roughness: 0.9 });
  const glass = kit.glow({ color: '#1a1112', emissive: '#ff8a3c' });
  const embers = kit.material({ color: '#160805', emissive: '#ff3c0a', emissiveIntensity: 1.25 });
  const { pane } = kit.lancet();

  const windows = [];
  const shafts = []; // towers: { x, z, r, y, clear, low }
  const fires = []; // [x, y, z, size]
  const add = (geometry, mat, x, y, z, sx, sy, sz, extra = {}) => kit.add(geometry, mat, { x, y, z, sx, sy, sz, ...extra });

  function slit(x, y, z, a, w = 1.1, h = 4) {
    add(pane, glass, x - Math.sin(a) * 0.12, y, z - Math.cos(a) * 0.12, w, h, 0.3, { ry: a, shadow: false });
    windows.push([x, y, z, a, w, h]);
  }
  function brazier(x, y, z, size = 1) {
    add(hex, smoothStone, x, y, z, 1.3 * size, 1.6 * size, 1.3 * size);
    add(bowl, bronze, x, y + 1.6 * size, z, 3 * size, 1.1 * size, 3 * size);
    add(hex, embers, x, y + 2.55 * size, z, 2.4 * size, 0.2 * size, 2.4 * size, { shadow: false });
    fires.push([x, y + 2.7 * size, z, size]);
  }
  /** Teeth round the top of a hexagon of radius r. */
  function teeth(x, z, y, r, { tall = 3.4, gap = 3.6, skip = null } = {}) {
    for (let k = 0; k < 6; k++) {
      if (skip?.includes(k)) continue;
      const a = face(k);
      const n = Math.max(1, Math.round(r / gap));
      for (let i = 0; i < n; i++) {
        const o = ((i + 0.5) / n - 0.5) * r;
        add(fang, smoothStone, x + Math.sin(a) * r * APOTHEM + Math.cos(a) * o, y, z + Math.cos(a) * r * APOTHEM - Math.sin(a) * o, Math.min(2.2, (r / n) * 0.62), tall, 1.5, { ry: a });
      }
    }
  }
  /**
   * A six-sided tower from y0 to y1. `clear[k]` is the height from which face k is free of neighbours.
   * roof: 'spire', 'teeth', 'garden' or null.
   */
  function pipe(x, z, r, y0, y1, { roof = 'spire', pitch = 2.1, clear = null, mat = stone, lit = true, foot = 8, cap = copper, bands = 13 } = {}) {
    add(hex, mat, x, y0 - foot, z, r * 2, y1 - y0 + foot, r * 2);
    const low = clear ? Math.min(...clear) : y0;
    for (let y = low + bands; y < y1 - 6; y += bands) add(hex, smoothStone, x, y, z, r * 2 + 0.8, 0.7, r * 2 + 0.8);
    // Ribs up the corners, as if the stone had split along them.
    if (r > 5) {
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const from = clear ? Math.min(clear[k], clear[(k + 5) % 6]) : y0 - 4;
        if (from < y1 - 4) add(hex, mat, x + Math.sin(a) * r, from - 1, z + Math.cos(a) * r, r * 0.17, y1 - from + 2, r * 0.17);
      }
    }
    if (lit) {
      for (let k = 0; k < 6; k++) {
        const from = clear ? clear[k] : y0;
        const a = face(k);
        const n = r > 12 ? 2 : 1;
        for (let y = from + 5; y < y1 - 8; y += bands / 2) {
          if (dice(Math.round(x + k * 7), Math.round(y + z)) < 0.3) continue;
          for (let i = 0; i < n; i++) {
            const o = ((i + 0.5) / n - 0.5) * r * 0.9;
            slit(x + Math.sin(a) * r * APOTHEM + Math.cos(a) * o, y, z + Math.cos(a) * r * APOTHEM - Math.sin(a) * o, a, r * 0.09 + 0.25, 3.1 + r * 0.07);
          }
        }
      }
    }
    shafts.push({ x, z, r, y: y1, low, clear });
    // A collar carries the top out over the shaft.
    add(hex, smoothStone, x, y1 - 1.6, z, r * 2.12, 1.1, r * 2.12);
    add(hex, smoothStone, x, y1 - 0.5, z, r * 2.24, 1.1, r * 2.24);
    if (roof === 'spire') {
      const tall = r * pitch;
      add(spire, cap, x, y1 + 0.6, z, r * 2.2, tall, r * 2.2);
      add(kit.cone, bronze, x, y1 + tall - 0.6, z, 0.7, 4.2, 0.7, { shadow: false });
      return y1 + tall;
    }
    if (roof) teeth(x, z, y1 + 0.5, r * 1.06, { tall: 1.6 + r * 0.12 });
    if (roof === 'garden') {
      for (let k = 0; k < 5; k++) {
        const a = k * 1.26 + dice(x, z) * 6;
        greens.push({ x: x + Math.sin(a) * r * 0.55, y: y1 + 0.5, z: z + Math.cos(a) * r * 0.55, kind: k % 2 ? TREE.cypress : TREE.orchard, size: 0.5 + 0.3 * dice(k, x), ry: a, tint: 0.95 });
      }
      add(hex, turf, x, y1 + 0.55, z, r * 1.86, 0.35, r * 1.86, { shadow: false });
    }
    return y1;
  }
  const greens = [];
  const turf = kit.material({ color: '#5f6c3a', roughness: 1 });

  /** A tower with smaller ones grown to its sides. */
  function cluster(x, z, r, y, height, { ry = 0, count = 4, roof = 'spire' } = {}) {
    const top = pipe(x, z, r, y, y + height, { roof, foot: 24, pitch: 2.3 });
    for (let i = 0; i < count; i++) {
      const k = Math.round(ry / (Math.PI / 3) + [0, 1, 5, 3, 2, 4][i]);
      const small = r * 0.58;
      const a = face(k);
      const d = (r + small) * APOTHEM;
      pipe(x + Math.sin(a) * d, z + Math.cos(a) * d, small, y, y + height * (0.82 - i * 0.15), { roof: i % 2 ? 'teeth' : 'spire', foot: 24, pitch: 2.2, bands: 11 });
    }
    return top;
  }

  // ---------- Curtain wall ----------
  const HIGH = 15;
  const loop = [...wall, wall[0]];
  const [ga, gb] = layout.gate.between.map((i) => wall[i]);
  const gate = [(ga[0] + gb[0]) / 2, (ga[1] + gb[1]) / 2];
  const middle = [wall.reduce((s, p) => s + p[0], 0) / wall.length, wall.reduce((s, p) => s + p[1], 0) / wall.length];
  for (let s = 1; s < loop.length; s++) {
    walk([loop[s - 1], loop[s]], 8, ({ x, z, dx, dz, length, ry }) => {
      if (Math.hypot(x - gate[0], z - gate[1]) < 17) return;
      // (nx, nz) looks out of the castle.
      const side = (x - middle[0]) * dz - (z - middle[1]) * dx > 0 ? 1 : -1;
      const [nx, nz] = [dz * side, -dx * side];
      const a = Math.atan2(nx, nz);
      add(kit.box, stone, x, G - 12, z, length + 0.6, HIGH + 12, 6.4, { ry });
      add(kit.box, dark, x + nx * 2.4, G - 12, z + nz * 2.4, length + 0.6, 17, 4.6, { ry });
      add(kit.box, smoothStone, x + nx * 0.7, G + HIGH - 0.7, z + nz * 0.7, length + 0.6, 1, 8, { ry });
      add(kit.box, smoothStone, x + nx * 4.2, G + HIGH + 0.3, z + nz * 4.2, length + 0.6, 1.1, 0.8, { ry });
      for (const o of [-length / 3, 0, length / 3]) add(fang, smoothStone, x + nx * 4.2 + dx * o, G + HIGH + 1.2, z + nz * 4.2 + dz * o, 1.7, 3.1, 1.3, { ry: a });
      // Buttresses between the bays.
      add(taper, stone, x + nx * 5.2 + (dx * length) / 2, G - 14, z + nz * 5.2 + (dz * length) / 2, 3.4, HIGH + 13, 3.4);
    });
  }
  wall.forEach(([x, z], i) => {
    const out = Math.atan2(x - middle[0], z - middle[1]);
    cluster(x, z, i % 2 ? 10 : 12, G, 30 + 7 * dice(i, 5), { ry: out, count: 3 + (i % 2) });
  });

  // ---------- The Talon Gate: two towers whose claws meet over the way in ----------
  {
    const [dx, dz] = [(gb[0] - ga[0]), (gb[1] - ga[1])].map((v) => v / Math.hypot(gb[0] - ga[0], gb[1] - ga[1]));
    const ry = -Math.atan2(dz, dx);
    for (const s of [-1, 1]) {
      const [x, z] = [gate[0] + dx * s * 19, gate[1] + dz * s * 19];
      pipe(x, z, 10.5, G, G + 33, { roof: 'teeth', foot: 20 });
      for (const f of [-1, 1]) pipe(x + dx * s * 9 - dz * f * 9, z + dz * s * 9 + dx * f * 9, 5.6, G, G + 24 + f * 3, { roof: 'spire', foot: 20 });
      // Three claws from each side, thinner towards the point.
      for (let c = -1; c <= 1; c++) {
        let last = null;
        for (let i = 0; i <= 13; i++) {
          const t = i / 13;
          const o = s * (17.5 - 17 * Math.sin((t * Math.PI) / 2) ** 1.4);
          const y = G + 31 + 24 * Math.sin(t * Math.PI * 0.62) - 5 * t;
          const p = [gate[0] + dx * o - dz * c * 6.5, y, gate[1] + dz * o + dx * c * 6.5];
          if (last) {
            const l = Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]);
            const thick = 3.6 * (1 - t * 0.86);
            add(kit.cylinder, i % 4 === 0 ? bronze : dark, last[0], last[1], last[2], thick, l + thick * 0.3, thick, { rx: Math.acos((p[1] - last[1]) / l), ry: Math.atan2(p[0] - last[0], p[2] - last[2]) });
          }
          last = p;
        }
      }
    }
    add(kit.box, stone, gate[0], G + 17, gate[1], 24, 14, 12, { ry });
    add(kit.box, smoothStone, gate[0], G + 30.4, gate[1], 26, 1.2, 14, { ry });
    for (const f of [-1, 1]) {
      const a = ry + (f > 0 ? 0 : Math.PI);
      for (let i = -1; i <= 1; i++) slit(gate[0] + dx * i * 6 - dz * f * 6, G + 21, gate[1] + dz * i * 6 + dx * f * 6, Math.atan2(-dz * f, dx * f), 1.3, 5);
      for (const s of [-1, 1]) add(kit.box, cloth, gate[0] + dx * s * 19 - dz * f * 9.9, G + 10, gate[1] + dz * s * 19 + dx * f * 9.9, 4.4, 17, 0.2, { ry: a });
    }
    // Doors stand open, the portcullis is half up.
    for (const s of [-1, 1]) add(kit.box, bronze, gate[0] + dx * s * 9.5 + dz * -6, G, gate[1] + dz * s * 9.5 + dx * 6, 9, 15, 0.8, { ry: ry + s * 1.15 });
    for (let o = -8; o <= 8; o += 1.6) add(kit.box, iron, gate[0] + dx * o, G + 11, gate[1] + dz * o, 0.35, 7, 0.35, { ry });
    for (const y of [12, 14.5]) add(kit.box, iron, gate[0], G + y, gate[1], 17, 0.35, 0.35, { ry });
    for (const s of [-1, 1]) for (const f of [1, 2.4]) brazier(gate[0] + dx * s * 13 + dz * 17 * f, terrain.getHeight(gate[0] + dx * s * 13 + dz * 17 * f, gate[1] + dz * s * 13 - dx * 17 * f), gate[1] + dz * s * 13 - dx * 17 * f, 1.3);
  }

  const beds = [];
  // ---------- Yard: paved from wall to wall, with raised beds of trees ----------
  {
    const paving = new THREE.ShapeGeometry(new THREE.Shape(wall.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2);
    kit.mesh(paving, kit.masonry({ color: '#5d585e' }, { course: 0.75, weather: 1 }), 0, G + 0.22, 0).castShadow = false;
    const free = (x, z, r) =>
      insidePolygon(wall, x, z) && terrain.toLine(loop, x, z)[0] > r + 30 && Math.hypot(x - court.center[0], z - court.center[1]) > court.radius + r + 16 && Math.hypot(x - citadel.center[0], z - citadel.center[1]) > r + 128 &&
      Math.hypot(x - vault.center[0], z - vault.center[1]) > r + 82 && Math.hypot(x - gate[0], z - gate[1]) > r + 46 && Math.hypot(x - citadel.center[0] - 150, z - citadel.center[1] - 132) > r + 38 && Math.hypot(x - citadel.center[0] + 36, z - citadel.center[1] - 176) > r + 30;
    beds.free = free;
    for (let i = 0; i < 900 && beds.length < 46; i++) {
      const r = 5 + 6 * dice(i, 1);
      const [x, z] = [random.range(-760, -130), random.range(130, 790)];
      if (!free(x, z, r) || beds.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + r + 7)) continue;
      beds.push({ x, z, r });
      add(hex, smoothStone, x, G - 0.5, z, r * 2, 1.5, r * 2);
      add(hex, turf, x, G - 0.4, z, r * 1.8, 1.55, r * 1.8, { shadow: false });
      if (beds.length % 6 === 0) {
        // Some hold a standing column of basalt instead of trees.
        for (let k = 0; k < 7; k++) add(hex, dark, x + (k ? Math.sin(face(k)) * 1.75 : 0), G, z + (k ? Math.cos(face(k)) * 1.75 : 0), 2.02, 5 + 9 * dice(i, k) + (k ? 0 : 5), 2.02);
        continue;
      }
      const n = 2 + Math.floor(r / 2.6);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.283 + dice(i, 7);
        greens.push({ x: x + Math.sin(a) * r * 0.52, y: G + 1, z: z + Math.cos(a) * r * 0.52, kind: dice(i, k) < 0.6 ? TREE.fir : TREE.cypress, size: 0.6 + 0.5 * dice(k, i), ry: k, tint: 0.85 + 0.2 * dice(i, k + 9) });
      }
    }
  }

  // ---------- Landing court ----------
  {
    const [x, z] = court.center;
    const R = court.radius;
    add(hex, smoothStone, x, G - 1, z, R * 2 + 5, 1.35, R * 2 + 5, { shadow: false });
    add(hex, flags, x, G - 1, z, R * 2, 1.6, R * 2, { shadow: false });
    add(hex, dark, x, G - 1, z, 44, 1.88, 44, { shadow: false });
    add(hex, flags, x, G - 1, z, 38, 2.16, 38, { shadow: false });
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      const [px, pz] = [x + Math.sin(a) * (R + 7), z + Math.cos(a) * (R + 7)];
      // Obelisks with a fire on top mark the corners, low enough to land between.
      add(hex, dark, px, G - 2, pz, 8, 4, 8);
      add(taper, stone, px, G + 2, pz, 5, 17, 5);
      add(bowl, bronze, px, G + 19, pz, 6, 1.8, 6);
      add(hex, embers, px, G + 20.6, pz, 5, 0.25, 5, { shadow: false });
      fires.push([px, G + 20.8, pz, 2.1]);
    }
  }

  // ---------- Citadel ----------
  const [cx, cz] = citadel.center;
  {
    const P = citadel.pitch;
    const r = P / Math.sqrt(3);
    const toCourt = Math.atan2(court.center[0] - cx, court.center[1] - cz);
    const cells = new Map();
    const key = (q, s) => `${q},${s}`;
    // Neighbours lie in the directions the faces look.
    const step = Array.from({ length: 6 }, (_, k) => face(k)).map((a) => [Math.sin(a) * P, Math.cos(a) * P]);
    const axial = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
    for (let q = -3; q <= 3; q++) {
      for (let s = -3; s <= 3; s++) {
        const ring = Math.max(Math.abs(q), Math.abs(s), Math.abs(q + s));
        if (ring > 3) continue;
        // q runs along face 0, s against face 2.
        const x = cx + q * step[0][0] - s * step[2][0];
        const z = cz + q * step[0][1] - s * step[2][1];
        const a = Math.atan2(x - cx, z - cz);
        const turn = Math.abs(Math.atan2(Math.sin(a - toCourt), Math.cos(a - toCourt)));
        const roll = dice(q * 3 + 11, s * 5 + 7);
        const corner = ring === 2 && Math.abs(Math.hypot(x - cx, z - cz) - P * Math.sqrt(3)) < 2;
        if (ring === 3 && (turn < 0.42 || roll < 0.2)) continue;
        const top = ring === 0 ? citadel.crown - G - 5 : ring === 1 ? 84 + roll * 17 : ring === 2 ? (corner ? 34 + roll * 9 : 58 + roll * 14) : 15 + roll * 19;
        cells.set(key(q, s), { q, s, x, z, ring, roll, corner, top: G + top });
      }
    }
    for (const c of cells.values()) {
      const clear = axial.map((_, k) => {
        const n = [...cells.values()].find((o) => Math.hypot(o.x - c.x - step[k][0], o.z - c.z - step[k][1]) < 1);
        return n ? n.top : G;
      });
      const roof = c.ring === 0 ? null : c.ring === 1 ? 'spire' : c.ring === 2 ? (c.corner ? 'garden' : 'spire') : c.roll > 0.62 ? 'spire' : c.roll > 0.4 ? 'garden' : 'teeth';
      pipe(c.x, c.z, r + 0.02, G, c.top, { roof, clear, pitch: c.ring === 1 ? 1.75 : c.ring === 2 ? 1.6 : 1.2, mat: c.ring === 3 ? dark : stone });
      if (roof === 'teeth') brazier(c.x, c.top + 0.6, c.z, 1.2);
    }
    // The crown: a broad open platform for the greatest dragons, carried out on brackets.
    const y = citadel.crown;
    for (let i = 0; i < 4; i++) add(hex, i % 2 ? smoothStone : stone, cx, y - 8 + i * 1.7, cz, (r + 1.5 + i * 2) * 2, 1.8, (r + 1.5 + i * 2) * 2);
    add(hex, flags, cx, y - 1.2, cz, (r + 8.5) * 2, 1.2, (r + 8.5) * 2);
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      add(taper, dark, cx + Math.sin(a) * (r + 7.6), y - 14, cz + Math.cos(a) * (r + 7.6), 3, 17.5, 3);
      fires.push([cx + Math.sin(a) * (r + 7.6), y + 3.6, cz + Math.cos(a) * (r + 7.6), 1.2]);
    }

    // Six stone wings rise between the towers, folded like those of a resting dragon.
    const shape = new THREE.Shape();
    shape.moveTo(-4, 0).lineTo(-4, 100).quadraticCurveTo(-4, 117, 3, 125).quadraticCurveTo(3, 108, 13, 98);
    shape.quadraticCurveTo(10, 84, 27, 73).quadraticCurveTo(22, 56, 41, 45).quadraticCurveTo(36, 26, 54, 13).lineTo(54, 0).closePath();
    const web = kit.own(new THREE.ExtrudeGeometry(shape, { depth: 1.8, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, -0.9));
    web.setAttribute('surf', new THREE.Float32BufferAttribute(new Array(web.attributes.position.count).fill(0), 1));
    const SPREAD = 1.75;
    const tips = [[3, 125], [13, 98], [27, 73], [41, 45], [54, 13]];
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      const at = (d) => [cx + Math.sin(a) * (22 + d * SPREAD), cz + Math.cos(a) * (22 + d * SPREAD)];
      add(web, dark, ...[at(0)[0], G - 1, at(0)[1]], SPREAD, 1.01, 1.3, { ry: a - Math.PI / 2 });
      // Finger bones from the root to every point.
      for (const [d, h] of tips) {
        const [bx, bz] = at(-3);
        const [tx, tz] = at(d);
        const [y0, y1] = [G + h * 0.28, G + h];
        const l = Math.hypot(tx - bx, y1 - y0, tz - bz);
        add(taper, smoothStone, bx, y0, bz, 3.4, l, 3.4, { rx: Math.acos((y1 - y0) / l), ry: Math.atan2(tx - bx, tz - bz) });
        add(kit.cone, bronze, tx, y1 - 1.5, tz, 1.6, 6.5, 1.6, { shadow: false });
      }
    }

    // Way from the court to the door: broad steps between fires.
    const [ux, uz] = [Math.sin(toCourt), Math.cos(toCourt)];
    const from = court.radius + 4;
    const total = Math.hypot(court.center[0] - cx, court.center[1] - cz);
    for (let d = 62; d < total - from; d += 3) {
      const high = Math.max(0, (98 - d) * 0.16);
      add(kit.box, flags, cx + ux * d, G - 1, cz + uz * d, 26, 1.4 + high, 3.1, { ry: toCourt, shadow: high > 0 });
    }
    for (let d = 92; d < total - from; d += 22) {
      for (const s of [-1, 1]) {
        const [x, z] = [cx + ux * d + uz * s * 17, cz + uz * d - ux * s * 17];
        brazier(x, G, z, 1.5);
      }
    }
    // The door: a pointed arch in a thick frame.
    const [dx, dz] = [cx + ux * 63, cz + uz * 63];
    add(kit.box, stone, dx, G, dz, 30, 30, 9, { ry: toCourt });
    add(pane, smoothStone, dx + ux * 4.2, G + 4, dz + uz * 4.2, 17, 24, 1, { ry: toCourt });
    add(pane, bronze, dx + ux * 4.9, G + 4.5, dz + uz * 4.9, 12, 19, 1, { ry: toCourt });
    for (const s of [-1, 1]) {
      pipe(dx + uz * s * 16, dz - ux * s * 16, 6, G, G + 37, { roof: 'spire' });
      add(kit.box, cloth, dx + ux * 5.4 + uz * s * 10.4, G + 8, dz + uz * 5.4 - ux * s * 10.4, 3, 18, 0.2, { ry: toCourt });
    }
  }

  // ---------- Ember Vault: a hall for dragons, open towards the court ----------
  const [vx, vz] = vault.center;
  const va = Math.atan2(court.center[0] - vx, court.center[1] - vz);
  const V = { l: vault.length / 2, w: vault.width / 2, h: vault.height };
  const [sa, ca] = [Math.sin(va), Math.cos(va)];
  // u runs along the hall towards the door, v across it.
  const hall = (u, v) => [vx + sa * u + ca * v, vz + ca * u - sa * v];
  const arch = (v, grow = 0) => (V.h + grow) * Math.max(0, 1 - (Math.abs(v) / (V.w + grow)) ** 2.3) ** 0.72;
  {
    const profile = (grow) => Array.from({ length: 41 }, (_, i) => {
      const t = i / 20 - 1;
      const v = Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.5) * (V.w + grow);
      return [v, arch(v, grow)];
    });
    function shell(grow, inward, u0, u1) {
      const p = profile(grow);
      const position = [];
      const uv = [];
      const index = [];
      let run = 0;
      p.forEach(([v, y], i) => {
        if (i) run += Math.hypot(v - p[i - 1][0], y - p[i - 1][1]);
        for (const u of [u0, u1]) {
          const [x, z] = hall(u, v);
          position.push(x, G + y - (i === 0 || i === 40 ? 3 : 0), z);
          uv.push(u / 7, run / 7);
        }
        if (i) index.push(...(inward ? [i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1] : [i * 2 - 2, i * 2, i * 2 - 1, i * 2, i * 2 + 1, i * 2 - 1]));
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(index);
      g.computeVertexNormals();
      return g;
    }
    const tiles = kit.material({ color: '#74a294', roughness: 0.6, metalness: 0.15, side: THREE.DoubleSide, map: copper.map ?? null, normalMap: copper.normalMap ?? null });
    const lining = kit.material({ color: '#6b646c', emissive: '#1c0a05', side: THREE.DoubleSide, map: dark.map ?? null, normalMap: dark.normalMap ?? null });
    kit.mesh(shell(2.6, false, -V.l, V.l), tiles);
    kit.mesh(shell(0, true, -V.l, V.l), lining);
    // Ribs outside and in, like the inside of a rib cage; the front one is the doorway.
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const u = -V.l + (i / n) * V.l * 2;
      const front = i === n;
      for (const [grow, thick] of front ? [[3.4, 6.5]] : [[2.7, 3.2], [-0.5, 2.4]]) {
       const p = profile(grow).filter((_, k) => k % 2 === 0);
       for (let k = 1; k < p.length; k++) {
        const [[v0, y0], [v1, y1]] = [p[k - 1], p[k]];
        const [ax, az] = hall(u, v0);
        const l = Math.hypot(v1 - v0, y1 - y0);
        add(kit.box, front || grow < 0 ? smoothStone : stone, ax, G + y0, az, thick, l + 0.8, thick, { rx: Math.acos(Math.min(1, Math.max(-1, (y1 - y0) / l))), ry: Math.atan2(ca * (v1 - v0), -sa * (v1 - v0)) });
       }
      }
      // Spikes along the ridge, highest at the door.
      const [x, z] = hall(u, 0);
      add(taper, dark, x, G + V.h, z, front ? 7 : 4, front ? 12 : 7, front ? 7 : 4);
      add(kit.cone, bronze, x, G + V.h + (front ? 11 : 6), z, front ? 5 : 3, front ? 17 : 9, front ? 5 : 3);
      for (const s of [-1, 1]) {
        const [bx, bz] = hall(u, s * (V.w + 5));
        pipe(bx, bz, front ? 7.5 : 4, G, G + (front ? 30 : 13), { roof: 'spire', lit: front, foot: 6 });
      }
    }
    // Back wall with a great six-sided window.
    const outline = new THREE.Shape(profile(1).map(([v, y]) => new THREE.Vector2(v, y)));
    const hole = new THREE.Path();
    for (let k = 0; k < 6; k++) hole[k ? 'lineTo' : 'moveTo'](Math.sin((k * Math.PI) / 3) * 11, 23 + Math.cos((k * Math.PI) / 3) * 11);
    outline.holes.push(hole);
    const back = kit.mesh(new THREE.ExtrudeGeometry(outline, { depth: 3, bevelEnabled: false }), kit.masonry({ color: '#726c75', emissive: '#140804', side: THREE.DoubleSide }, { course: 1.1 }));
    const [bx, bz] = hall(-V.l, 0);
    back.position.set(bx, G, bz);
    back.rotation.y = va;
    for (let k = 0; k < 3; k++) {
      const [x, z] = hall(-V.l + 1.5, 0);
      kit.add(kit.cylinder, bronze, { x: x - ca * Math.sin((k * Math.PI) / 3) * 11, y: G + 23 - Math.cos((k * Math.PI) / 3) * 11, z: z + sa * Math.sin((k * Math.PI) / 3) * 11, sx: 0.7, sy: 22, sz: 0.7, rx: (k * Math.PI) / 3, ry: Math.atan2(ca, -sa) });
    }
    // Floor with a glowing crack down the middle, and nests along the sides.
    const [fx, fz] = [vx, vz];
    add(kit.box, flags, fx, G - 1, fz, V.w * 2 - 3, 1.5, V.l * 2 + 6, { ry: va, shadow: false });
    for (let i = 0; i < 17; i++) {
      const u = -V.l + 14 + i * 5.6;
      const [x, z] = hall(u, 3.2 * Math.sin(i * 1.3));
      add(hex, embers, x, G - 0.6, z, 2 + 2.6 * dice(i, 3), 1.22, 7.4, { ry: va + 0.5 * Math.cos(i * 1.3), shadow: false });
    }
    const egg = kit.own(new THREE.SphereGeometry(0.5, 12, 9).scale(1, 1.35, 1));
    const scales = kit.material({ color: 0xffffff, roughness: 0.35, metalness: 0.3 });
    for (let i = 0; i < 8; i++) {
      const [x, z] = hall(-V.l + 16 + Math.floor(i / 2) * 27, (i % 2 ? 1 : -1) * (V.w - 13));
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        const s = 2 + 1.4 * dice(i, k);
        add(hex, dark, x + Math.sin(a) * 6.5, G - 0.6, z + Math.cos(a) * 6.5, s, 1.4 + 1.7 * dice(k, i), s, { ry: k });
      }
      add(hex, embers, x, G + 0.2, z, 10, 0.45, 10, { shadow: false });
      for (let k = 0; k < 3 + (i % 3); k++) {
        const a = k * 2.2 + i;
        add(egg, scales, x + Math.sin(a) * 2.1, G + 1.3, z + Math.cos(a) * 2.1, 1.5, 1.5, 1.5, { rx: 0.3, ry: a, color: ['#7d2a22', '#3f6b5e', '#b08a3c', '#4b4a78', '#8a8790'][(i + k) % 5] });
      }
    }
  }

  // ---------- Halls and workshops along the wall ----------
  const halls = [];
  function house(x, z, a, w, d, h, { cap = slate, rise = d * 0.62 } = {}) {
    // `a` is where the front looks; the ridge runs across it.
    const ry = a;
    halls.push({ x, z, a, w, d, h });
    add(kit.box, stone, x, G - 3, z, w, h + 3, d, { ry });
    add(kit.box, dark, x, G - 3, z, w + 0.9, 4.4, d + 0.9, { ry });
    add(kit.box, smoothStone, x, G + h - 0.7, z, w + 0.8, 0.8, d + 0.8, { ry });
    add(kit.prism, stone, x, G + h, z, w - 0.5, rise, d, { ry });
    kit.gable(cap, { x, y: G + h - 0.25, z, w: w + 1.8, d: d + 2.4, rise: rise + 0.8, ry, thick: 0.45 });
    const n = Math.max(1, Math.round(w / 6.5));
    for (const s of [0, 1]) {
      const b = a + s * Math.PI;
      for (let i = 0; i < n; i++) {
        const o = ((i + 0.5) / n - 0.5) * w;
        for (let y = 3; y < h - 3.4; y += 6) slit(x + Math.sin(b) * (d / 2) + Math.cos(b) * o, G + y, z + Math.cos(b) * (d / 2) - Math.sin(b) * o, b, 1.2, 3);
        if (i) add(taper, stone, x + Math.sin(b) * (d / 2 + 0.5) + Math.cos(b) * (o - w / n / 2), G - 3, z + Math.cos(b) * (d / 2 + 0.5) - Math.sin(b) * (o - w / n / 2), 2.2, h + 2.4, 2.2);
      }
    }
    for (const s of [-1, 1]) {
      const [ex, ez] = [x + Math.cos(a) * s * (w / 2 - 2), z - Math.sin(a) * s * (w / 2 - 2)];
      add(hex, dark, ex, G + h, ez, 2.6, rise + 3.4, 2.6);
      add(hex, smoothStone, ex, G + h + rise + 3, ez, 3.2, 0.7, 3.2);
    }
    add(pane, wood, x + Math.sin(a) * (d / 2), G, z + Math.cos(a) * (d / 2), 3.4, 5.2, 0.3, { ry: a });
  }
  for (let s = 1; s < loop.length; s++) {
    const [[ax, az], [bx, bz]] = [loop[s - 1], loop[s]];
    const long = Math.hypot(bx - ax, bz - az);
    const [mx, mz] = [(ax + bx) / 2, (az + bz) / 2];
    const inward = Math.atan2(middle[0] - mx, middle[1] - mz);
    const [px, pz] = [(bx - ax) / long, (bz - az) / long];
    const a = Math.atan2(-pz, px);
    const front = Math.cos(a - inward) > 0 ? a : a + Math.PI;
    const depth = 13 + 4 * dice(s, 9);
    const count = Math.floor((long - 56) / 34);
    for (let i = 0; i < count; i++) {
      const o = ((i + 0.5) / count - 0.5) * (long - 56);
      const x = mx + px * o + Math.sin(front) * (depth / 2 + 9);
      const z = mz + pz * o + Math.cos(front) * (depth / 2 + 9);
      if (Math.hypot(x - gate[0], z - gate[1]) < 52 || Math.hypot(x - court.center[0], z - court.center[1]) < court.radius + 27 || Math.hypot(x - vx, z - vz) < 78 || Math.hypot(x - cx, z - cz) < 132) continue;
      house(x, z, front, (long - 56) / count - 5, depth, 9 + 7 * dice(s, i), { cap: dice(i, s) > 0.45 ? slate : copper });
    }
  }
  // Two free-standing halls south of the citadel.
  house(cx + 150, cz + 132, 2.6, 62, 22, 17, { cap: copper, rise: 17 });
  house(cx - 36, cz + 176, Math.PI - 0.15, 48, 17, 12);

  // ---------- Bridge to the stack, and the beacon ----------
  {
    const [sx, sz] = stack.center;
    const post = wall[8];
    const span = Math.hypot(sx - post[0], sz - post[1]);
    const [dx, dz] = [(sx - post[0]) / span, (sz - post[1]) / span];
    const end = span - stack.radius + 8;
    const a = Math.atan2(dx, dz);
    const height = (d) => G - 0.5 + (stack.top - G + 0.8) * Math.min(1, d / end) + 3.5 * Math.sin(Math.PI * Math.min(1, d / end));
    for (let d = 6; d < end; d += 4) {
      const [x, z] = [post[0] + dx * d, post[1] + dz * d];
      const y = height(d);
      add(kit.box, flags, x, y - 1.6, z, 9, 1.8, 4.3, { ry: a });
      for (const s of [-1, 1]) {
        add(kit.box, smoothStone, x + dz * s * 4.3, y, z - dx * s * 4.3, 0.8, 1.4, 4.2, { ry: a });
        add(fang, smoothStone, x + dz * s * 4.3, y + 1.3, z - dx * s * 4.3, 1.4, 2, 1, { ry: a + (s * Math.PI) / 2 });
      }
    }
    // Pointed arches on six-sided piers that stand in the sea.
    const piers = [22, 22 + (end - 22) / 3, 22 + ((end - 22) * 2) / 3, end - 1];
    for (let i = 1; i < piers.length; i++) {
      const [d0, d1] = [piers[i - 1], piers[i]];
      if (i < 3) {
        const [x, z] = [post[0] + dx * d1, post[1] + dz * d1];
        add(taper, dark, x, -12, z, 17, height(d1) + 6, 17);
        for (let k = 0; k < 6; k++) add(hex, stone, x + Math.sin(face(k)) * 9.5, -12, z + Math.cos(face(k)) * 9.5, 7, 16 + 22 * dice(k, i), 7);
      }
      const rise = Math.min(46, height((d0 + d1) / 2) - 16);
      const bow = (t) => [post[0] + dx * (d0 + (d1 - d0) * t), height((d0 + d1) / 2) - 3 - rise * Math.abs(2 * t - 1) ** 2.2, post[1] + dz * (d0 + (d1 - d0) * t)];
      for (let k = 0; k < 18; k++) {
        const [p, q] = [bow(k / 18), bow((k + 1) / 18)];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
        add(kit.box, stone, p[0], p[1], p[2], 7, l + 0.7, 3.4, { rx: Math.acos((q[1] - p[1]) / l), ry: a });
        // Slim posts carry the way on the arch.
        const top = height(d0 + ((d1 - d0) * k) / 18) - 1.5;
        if (k && top - p[1] > 3) for (const s of [-1, 1]) add(hex, smoothStone, p[0] + dz * s * 2.6, p[1], p[2] - dx * s * 2.6, 1.5, top - p[1], 1.5);
      }
    }
    // The beacon: tall, with an open fire between six horns.
    const [bx, bz] = [sx + dx * 17, sz + dz * 17];
    cluster(bx, bz, 8.5, stack.top, 41, { ry: a, count: 5, roof: 'teeth' });
    add(bowl, bronze, bx, stack.top + 41.6, bz, 12, 4, 12);
    add(hex, embers, bx, stack.top + 45.2, bz, 10.5, 0.4, 10.5, { shadow: false });
    fires.push([bx, stack.top + 45.5, bz, 5]);
    for (let k = 0; k < 6; k++) add(taper, dark, bx + Math.sin(k * 1.0472) * 8.4, stack.top + 41, bz + Math.cos(k * 1.0472) * 8.4, 1.8, 14, 1.8);
  }

  // ---------- Steps and lamps on the road from the harbour ----------
  walk(layout.road, 1.6, ({ x, z, dx, dz, length, ry }) => {
    const y = terrain.getHeight(x, z);
    const slope = Math.abs(terrain.getHeight(x + dx * 2, z + dz * 2) - y) / 2;
    if (slope > 0.1) add(kit.box, flags, x, y - 0.9, z, length * 0.98, 1.12, 8, { ry, tile: 400, shadow: false });
  });
  let post = 0;
  walk(layout.road, 26, ({ x, z, dx, dz }) => {
    const s = post++ % 2 ? 1 : -1;
    const [px, pz] = [x + dz * s * 6.2, z - dx * s * 6.2];
    brazier(px, terrain.getHeight(px, pz) - 0.2, pz, 0.8);
  });

  // ---------- Dark pines in the corners of the yards ----------
  for (let i = 0; i < 420 && greens.length < 260; i++) {
    const x = random.range(-760, -130);
    const z = random.range(130, 790);
    const e = insidePolygon(wall, x, z) ? terrain.onMesa(x, z) : 0;
    const nearWall = terrain.toLine(loop, x, z)[0];
    if (e < 6 || nearWall < 32 || nearWall > 74 || Math.hypot(x - gate[0], z - gate[1]) < 60 || Math.hypot(x - court.center[0], z - court.center[1]) < court.radius + 20) continue;
    if (Math.hypot(x - vx, z - vz) < 86 || Math.hypot(x - cx, z - cz) < 128 || Math.hypot(x - cx - 150, z - cz - 132) < 42 || Math.hypot(x - cx + 36, z - cz - 176) < 32) continue;
    greens.push({ x, y: G - 0.2, z, kind: dice(i, 2) < 0.6 ? TREE.fir : TREE.cypress, size: 0.7 + 0.5 * dice(i, 4), ry: i, tint: 0.85 + 0.2 * dice(i, 6) });
  }
  const forest = createTrees(THREE, kit, greens, { terrain, quality });

  // ---------- Stone dragons beside the way to the citadel, before the gate and in the court ----------
  const carved = kit.shade(kit.material({ color: '#5d5860', vertexColors: true, side: THREE.DoubleSide, roughness: 0.82 }), { weather: 1.5, moss: 0.4 });
  const dragon = kit.own(sittingDragon(THREE));
  function statue(x, z, yaw, size, y = G) {
    add(hex, dark, x, y - 3, z, 8.4 * size, 4, 8.4 * size, { ry: yaw });
    add(hex, smoothStone, x, y + 1, z, 7.6 * size, 1.4 * size, 7.6 * size, { ry: yaw });
    add(dragon, carved, x, y + 1 + 1.4 * size, z, size, size, size, { ry: yaw });
  }
  const toCourt = Math.atan2(court.center[0] - cx, court.center[1] - cz);
  const [ux, uz] = [Math.sin(toCourt), Math.cos(toCourt)];
  for (const d of [116, 146, 176]) for (const s of [-1, 1]) statue(cx + ux * d + uz * s * 27, cz + uz * d - ux * s * 27, toCourt - s * 0.9, 1.05);
  const outward = Math.atan2(gate[0] - middle[0], gate[1] - middle[1]);
  const [ox, oz] = [Math.sin(outward), Math.cos(outward)];
  for (const s of [-1, 1]) {
    const [x, z] = [gate[0] + ox * 34 + oz * s * 21, gate[1] + oz * 34 - ox * s * 21];
    statue(x, z, outward - s * 0.35, 1.7, terrain.getHeight(x, z));
  }

  // ---------- Places in the yard: training ground, smithies, stores, a market inside the gate ----------
  const spots = [];
  const spotFree = (x, z, r) => beds.free(x, z, r) && beds.every((b) => Math.hypot(b.x - x, b.z - z) > b.r + r + 2) && spots.every((b) => Math.hypot(b.x - x, b.z - z) > b.r + r + 3) && greens.every((b) => b.y > G + 5 || Math.hypot(b.x - x, b.z - z) > r + 2) && halls.every((b) => Math.hypot(b.x - x, b.z - z) > r + Math.hypot(b.w, b.d) / 2);
  const kinds = ['market', 'drill', 'forge', 'hay', 'market', 'saddles', 'drill', 'wood', 'forge', 'cages', 'hay', 'well'];
  for (let i = 0; i < 9000 && spots.length < 54; i++) {
    const [x, z, r] = [random.range(-760, -130), random.range(130, 790), 5.5];
    if (spotFree(x, z, r)) spots.push({ x, z, r, kind: kinds[spots.length % kinds.length], a: random() * 6.28 });
  }
  const at = ({ x, z, a }, u, v) => [x + Math.cos(a) * u + Math.sin(a) * v, z - Math.sin(a) * u + Math.cos(a) * v];
  const floor = G + 0.22;
  const stalls = [];
  const carts = [];
  const standing = [];
  for (const s of spots) {
    const [x, z] = [s.x, s.z];
    if (s.kind === 'market') {
      for (const [u, v] of [[-2.6, -2], [2.6, -2], [0, 3.2]]) stalls.push({ x: at(s, u, v)[0], z: at(s, u, v)[1], ry: s.a + (v > 0 ? 0 : Math.PI) });
      for (let k = 0; k < 6; k++) standing.push({ x: x + random.range(-4, 4), z: z + random.range(-1, 1) });
    } else if (s.kind === 'forge') {
      // An open smithy: four posts, a copper roof, a hearth that glows.
      for (const u of [-3.2, 3.2]) for (const v of [-2.6, 2.6]) add(kit.box, wood, at(s, u, v)[0], floor, at(s, u, v)[1], 0.35, 3.4, 0.35, { ry: s.a });
      kit.gable(copper, { x, y: floor + 3.3, z, w: 7.6, d: 6.6, rise: 2.4, ry: s.a, thick: 0.2 });
      const [hx, hz] = at(s, -2, 0);
      add(kit.box, stone, hx, floor, hz, 1.8, 1.1, 2.2, { ry: s.a });
      add(kit.box, embers, hx, floor + 1.05, hz, 1.3, 0.12, 1.6, { ry: s.a, shadow: false });
      add(taper, stone, hx, floor + 2.6, hz, 1.8, 4.6, 1.8);
      fires.push([hx, floor + 1.1, hz, 0.5]);
      standing.push({ x: at(s, 0.9, 1.1)[0], z: at(s, 0.9, 1.1)[1], yaw: s.a + Math.PI }, { x: at(s, 2.6, -1)[0], z: at(s, 2.6, -1)[1] });
    } else if (s.kind === 'well') {
      add(hex, smoothStone, x, floor, z, 3.2, 1, 3.2);
      add(hex, iron, x, floor + 0.7, z, 2.4, 0.32, 2.4, { shadow: false });
      for (const u of [-1.5, 1.5]) add(kit.box, wood, at(s, u, 0)[0], floor, at(s, u, 0)[1], 0.25, 3, 0.25, { ry: s.a });
      kit.gable(slate, { x, y: floor + 2.9, z, w: 4, d: 2.8, rise: 1.1, ry: s.a, thick: 0.15 });
      standing.push({ x: x + 2.4, z: z + 0.8 }, { x: x - 0.6, z: z - 2.6 });
    } else if (s.kind === 'drill') for (const u of [-3, 0, 3]) standing.push({ x: at(s, u, 1.6)[0], z: at(s, u, 1.6)[1], yaw: s.a + Math.PI, guard: true });
    else if (s.kind === 'hay' || s.kind === 'wood') {
      carts.push({ x: at(s, 1, 3.6)[0], z: at(s, 1, 3.6)[1], ry: s.a });
      standing.push({ x: at(s, -2, 2.4)[0], z: at(s, -2, 2.4)[1] });
    } else standing.push({ x: at(s, 0, 2.6)[0], z: at(s, 0, 2.6)[1], yaw: s.a + Math.PI });
  }

  // Guards: at the gate, by the door, round the court and up on the wall.
  for (const s of [-1, 1]) {
    for (const d of [10, 14, 20]) standing.push({ x: gate[0] + ox * d + oz * s * 6.4, z: gate[1] + oz * d - ox * s * 6.4, yaw: outward - s * 0.4, guard: true });
    for (const d of [74, 82, 94, 106]) standing.push({ x: cx + ux * d + uz * s * 11, z: cz + uz * d - ux * s * 11, yaw: toCourt, guard: true, y: G + 0.4 + Math.max(0, (98 - d) * 0.16) });
  }
  for (let k = 0; k < 12; k++) standing.push({ x: court.center[0] + Math.sin(k * 0.5236 + 0.2) * (court.radius + 4), z: court.center[1] + Math.cos(k * 0.5236 + 0.2) * (court.radius + 4), yaw: k * 0.5236 + 0.2 + Math.PI, guard: true });
  for (let s = 1; s < loop.length; s++) {
    walk([loop[s - 1], loop[s]], 26, ({ x, z, dx, dz }) => {
      if (Math.hypot(x - gate[0], z - gate[1]) < 34 || wall.some(([wx, wz]) => Math.hypot(x - wx, z - wz) < 14)) return;
      const side = (x - middle[0]) * dz - (z - middle[1]) * dx > 0 ? 1 : -1;
      standing.push({ x: x + dz * side * 2.2, z: z - dx * side * 2.2, yaw: Math.atan2(dz * side, -dx * side), guard: true, y: G + HIGH + 0.3 });
    });
  }
  const edgeOf = (a, r) => [court.center[0] + Math.sin(a) * r, court.center[1] + Math.cos(a) * r];
  const toGate = Math.atan2(gate[0] - court.center[0], gate[1] - court.center[1]);
  const round = Array.from({ length: 13 }, (_, k) => edgeOf(toGate + (k * Math.PI) / 6, court.radius + 12));
  const people = createLife(THREE, kit, {
    ground: (x, z) => {
      const h = terrain.getHeight(x, z);
      if (h < G - 0.4 || beds.free === undefined) return h + 0.24;
      return Math.hypot(x - court.center[0], z - court.center[1]) < court.radius ? G + 0.6 : floor;
    },
    routes: [
      [[gate[0] + ox * 30, gate[1] + oz * 30], [gate[0], gate[1]], edgeOf(toGate, court.radius + 12)],
      round,
      [edgeOf(toCourt + Math.PI, court.radius + 12), [cx + ux * 104, cz + uz * 104]],
      [edgeOf(va + Math.PI, court.radius + 12), hall(V.l + 6, 0), hall(-V.l + 24, 12)],
      [...layout.road].reverse(),
    ],
    perRoute: { low: 8, medium: 16, high: 24, extreme: 32 }[quality] ?? 16,
    standing,
    stalls,
    carts,
    quality,
    seed: 83,
  });

  // ---------- Close up: window frames, brackets, gargoyles, loose stones, banners, stores ----------
  const frame = kit.lancet().frame;
  const plain = kit.material({ color: 0xffffff });
  const near = createNear(THREE, kit, {
    radius: 150,
    quality,
    pools: {
      frame: { geometry: frame, material: kit.material({ color: 0xffffff, vertexColors: true }), capacity: 900 },
      block: { geometry: kit.box, material: kit.masonry({ color: 0xffffff }, { course: 0.9, weather: 0.7 }), capacity: 9000, shadow: true },
      head: { geometry: kit.own(gargoyle(THREE)), material: carved, capacity: 260, shadow: true },
      crate: { geometry: kit.box, material: wood, capacity: 1800, shadow: true },
      barrel: { geometry: kit.cylinder, material: wood, capacity: 700, shadow: true },
      bar: { geometry: kit.cylinder, material: plain, capacity: 3600, shadow: true },
      box: { geometry: kit.box, material: plain, capacity: 3600, shadow: true },
      cone: { geometry: kit.cone, material: plain, capacity: 500, shadow: true },
      ember: { geometry: hex, material: embers, capacity: 160 },
    },
  });
  for (const [x, y, z, a, w, h] of windows) near.add(x, y, z, (put) => put('frame', { x: x + Math.sin(a) * 0.05, y, z: z + Math.cos(a) * 0.05, sx: w * 1.1, sy: h * 1.02, sz: 0.35, ry: a, color: '#9a949c' }));
  const greys = ['#8b858d', '#7a747c', '#6b666e', '#968f97', '#5f5a62'];
  for (const { x, z, r, y, low, clear } of shafts) {
    // Under the collar: brackets, and a dragon's head at each corner.
    near.add(x, y - 2, z, (put, rand) => {
      for (let k = 0; k < 6; k++) {
        if (clear && clear[k] > y - 3) continue;
        const a = face(k);
        const n = Math.max(2, Math.round(r / 1.5));
        for (let i = 0; i < n; i++) {
          const o = ((i + 0.5) / n - 0.5) * r * 0.98;
          const [px, pz] = [x + Math.sin(a) * r * APOTHEM + Math.cos(a) * o, z + Math.cos(a) * r * APOTHEM - Math.sin(a) * o];
          put('block', { x: px, y: y - 2.6, z: pz, sx: 0.45, sy: 1.1, sz: 0.9, ry: a, color: '#8b858d' });
          put('block', { x: px, y: y - 3.2, z: pz, sx: 0.4, sy: 0.7, sz: 0.5, ry: a, color: '#7a747c' });
        }
        if (r > 5) {
          const c = (k * Math.PI) / 3;
          const size = 1.6 + r * 0.12;
          put('head', { x: x + Math.sin(c) * r * 1.08, y: y - 1.2, z: z + Math.cos(c) * r * 1.08, sx: size, sy: size, sz: size * 1.25, ry: c, rx: 0.12, color: rand.pick(greys) });
        }
      }
    });
    // Stones that stand a little proud of the wall, floor by floor; not behind the banners of the gate.
    if (Math.hypot(x - gate[0], z - gate[1]) < 24) continue;
    for (let h = low; h < y - 6; h += 9) {
      near.add(x, h + 4, z, (put, rand) => {
        for (let k = 0; k < 6; k++) {
          if (clear && clear[k] > h + 8) continue;
          const a = face(k);
          for (let i = 0; i < 2 + r * 0.8; i++) {
            const o = rand.range(-0.44, 0.44) * r;
            const wide = rand.range(0.7, 1.9);
            put('block', { x: x + Math.sin(a) * (r * APOTHEM - 0.2) + Math.cos(a) * o, y: h + Math.floor(rand() * 10) * 0.9, z: z + Math.cos(a) * (r * APOTHEM - 0.2) - Math.sin(a) * o, sx: wide, sy: 0.84, sz: rand.range(0.5, 0.68), ry: a, color: rand.pick(greys) });
          }
        }
      });
    }
  }

  // Curtain wall: a corbel table under the walk, banners and torches inside, weather-beaten stones outside.
  let bay = 0;
  for (let s = 1; s < loop.length; s++) {
    walk([loop[s - 1], loop[s]], 8, ({ x, z, dx, dz, length }) => {
      if (Math.hypot(x - gate[0], z - gate[1]) < 17) return;
      const side = (x - middle[0]) * dz - (z - middle[1]) * dx > 0 ? 1 : -1;
      const [nx, nz] = [dz * side, -dx * side];
      const a = Math.atan2(nx, nz);
      const i = bay++;
      near.add(x, G + HIGH - 3, z, (put, rand) => {
        for (let o = -length / 2 + 0.6; o < length / 2; o += 1.3) {
          put('block', { x: x + nx * 3.5 + dx * o, y: G + HIGH - 1.8, z: z + nz * 3.5 + dz * o, sx: 0.5, sy: 1.1, sz: 1.5, ry: a, color: '#8b858d' });
          put('block', { x: x - nx * 3.3 + dx * o, y: G + HIGH - 1.5, z: z - nz * 3.3 + dz * o, sx: 0.45, sy: 0.8, sz: 0.6, ry: a, color: '#7a747c' });
        }
        for (const f of [-1, 1]) for (let k = 0; k < 9; k++) {
          const o = rand.range(-0.46, 0.46) * length;
          const off = f > 0 ? 3.05 : -3.05;
          put('block', { x: x + nx * off + dx * o, y: (f > 0 ? G + 5 : G) + Math.floor(rand() * 10) * 0.9, z: z + nz * off + dz * o, sx: rand.range(0.7, 1.8), sy: 0.84, sz: rand.range(0.4, 0.6), ry: a, color: rand.pick(greys) });
        }
        if (i % 3 === 0) {
          // A long banner with a pale flame on it.
          const [bx, bz] = [x - nx * 3.75, z - nz * 3.75];
          put('bar', { ...between([bx + dx * 1.3, G + 12.6, bz + dz * 1.3], [bx - dx * 1.3, G + 12.6, bz - dz * 1.3], 0.12), color: '#8a6a3c' });
          put('box', { x: bx, y: G + 5.6, z: bz, sx: 2.1, sy: 7, sz: 0.06, ry: a, color: '#8a2418' });
          for (const e of [-1, 1]) put('box', { x: bx + dx * e * 0.98, y: G + 5.6, z: bz + dz * e * 0.98, sx: 0.12, sy: 7, sz: 0.09, ry: a, color: '#c79a4a' });
          for (const [w, h, y0] of [[0.9, 1.9, 9], [0.5, 1.5, 8.2]]) put('cone', { x: bx - nx * 0.05, y: G + y0, z: bz - nz * 0.05, sx: w, sy: h, sz: 0.09, ry: a, color: '#e0c48a' });
        } else if (i % 3 === 1) {
          const [bx, bz] = [x - nx * 3.7, z - nz * 3.7];
          put('bar', { ...between([bx, G + 4, bz], [bx - nx * 0.6, G + 5, bz - nz * 0.6], 0.11), color: '#2c2a2d' });
          put('ember', { x: bx - nx * 0.62, y: G + 5, z: bz - nz * 0.62, sx: 0.4, sy: 0.35, sz: 0.4 });
        }
      });
    });
  }

  for (const s of spots) {
    const [x, z] = [s.x, s.z];
    const y = floor;
    const spot = (u, v) => at(s, u, v);
    near.add(x, y, z, (put, rand) => {
      if (s.kind === 'drill') {
        // Straw men on posts, a rack of spears and swords, shields leaning against it.
        for (const u of [-3, 0, 3]) {
          const [px, pz] = spot(u, 0);
          put('bar', { x: px, y, z: pz, sx: 0.13, sy: 2, sz: 0.13, color: '#5a4433' });
          put('bar', { x: px, y: y + 0.85, z: pz, sx: 0.55, sy: 0.85, sz: 0.45, color: '#b89a5e' });
          put('bar', { x: px, y: y + 1.72, z: pz, sx: 0.32, sy: 0.38, sz: 0.32, color: '#a98a52' });
          put('box', { x: px, y: y + 1.42, z: pz, sx: 1.5, sy: 0.1, sz: 0.1, ry: s.a, color: '#5a4433' });
        }
        const [p, q] = [spot(-2.6, -3.4), spot(2.6, -3.4)];
        for (const h of [0.5, 1.3]) put('bar', { ...between([p[0], y + h, p[1]], [q[0], y + h, q[1]], 0.12), color: '#5a4433' });
        for (const e of [p, q]) put('bar', { x: e[0], y, z: e[1], sx: 0.16, sy: 1.5, sz: 0.16, color: '#4a382b' });
        for (let k = 0; k < 11; k++) {
          const [a, b] = [spot(-2.3 + k * 0.46, -3), spot(-2.3 + k * 0.46, -3.5)];
          const tall = k % 3 ? 2.6 : 1.5;
          put('bar', { ...between([a[0], y, a[1]], [b[0], y + tall, b[1]], 0.055), color: k % 3 ? '#7a6048' : '#aeb4ba' });
          if (k % 3) put('cone', { x: b[0], y: y + tall, z: b[1], sx: 0.12, sy: 0.4, sz: 0.05, ry: s.a, color: '#b8bec4' });
        }
        for (const u of [-1.6, 0.2, 1.9]) put('bar', { x: spot(u, -2.75)[0], y: y + 0.5, z: spot(u, -2.75)[1], sx: 1, sy: 0.08, sz: 1, rx: 1.3, ry: s.a, color: rand.pick(['#7a2418', '#3a363c', '#8a6a3c']) });
      } else if (s.kind === 'forge') {
        const [ax, az] = spot(0.6, 0.2);
        put('barrel', { x: ax, y, z: az, sx: 0.8, sy: 0.65, sz: 0.8 });
        put('box', { x: ax, y: y + 0.65, z: az, sx: 0.4, sy: 0.18, sz: 0.4, ry: s.a, color: '#2c2a2d' });
        put('box', { x: ax, y: y + 0.82, z: az, sx: 1, sy: 0.2, sz: 0.32, ry: s.a, color: '#3a383c' });
        for (let k = 0; k < 9; k++) put('box', { x: spot(-2 + rand.range(-0.7, 0.7), 2 + rand.range(-0.5, 0.5))[0], y: y + rand.range(0, 0.3), z: spot(-2, 2 + rand.range(-0.6, 0.6))[1], sx: 0.36, sy: 0.3, sz: 0.36, ry: rand() * 3, rx: rand(), color: '#1c1a1d' });
        for (let k = 0; k < 7; k++) {
          const [px, pz] = spot(-1 + k * 0.4, -2.6);
          put('bar', { x: px, y: y + 1.5, z: pz, sx: 0.05, sy: rand.range(0.5, 1), sz: 0.05, color: '#6a6c72' });
        }
        put('barrel', { x: spot(2.5, 1.9)[0], y, z: spot(2.5, 1.9)[1], sx: 0.9, sy: 0.9, sz: 0.9 });
      } else if (s.kind === 'hay') {
        for (let k = 0; k < 16; k++) put('box', { x: spot(-2.4 + (k % 6) * 1.05, -1)[0], y: y + Math.floor(k / 6) * 0.62, z: spot(-2.4 + (k % 6) * 1.05, -1 + rand.range(-0.1, 0.1))[1], sx: 1, sy: 0.6, sz: 1.5, ry: s.a + rand.range(-0.06, 0.06), color: rand.pick(['#c4a65c', '#b89850', '#cdb26c']) });
      } else if (s.kind === 'wood') {
        for (let k = 0; k < 30; k++) {
          const row = Math.floor(k / 8);
          const u = -1.9 + (k % 8) * 0.5 + (row % 2) * 0.25;
          const [a, b] = [spot(u, -1.6), spot(u, 0.6)];
          put('bar', { ...between([a[0], y + 0.24 + row * 0.42, a[1]], [b[0], y + 0.24 + row * 0.42, b[1]], 0.46), color: rand.pick(['#6a543f', '#5c4836', '#7a624a']) });
        }
      } else if (s.kind === 'saddles') {
        // Riding gear for dragons, wide as a horse is long, on trestles.
        for (const u of [-2.2, 2.2]) {
          for (const e of [-1, 1]) for (const f of [-0.5, 0.5]) put('bar', { ...between([spot(u + e, f)[0], y, spot(u + e, f)[1]], [spot(u + e * 0.8, 0)[0], y + 1.3, spot(u + e * 0.8, 0)[1]], 0.12), color: '#5a4433' });
          const [p, q] = [spot(u - 1.2, 0), spot(u + 1.2, 0)];
          put('bar', { ...between([p[0], y + 1.3, p[1]], [q[0], y + 1.3, q[1]], 0.9), color: '#5a3020' });
          for (const e of [-0.95, 0.95]) put('bar', { x: spot(u + e, 0)[0], y: y + 1.4, z: spot(u + e, 0)[1], sx: 0.3, sy: 0.85, sz: 0.75, color: '#7a4028' });
          for (const f of [-1, 1]) {
            const line = rope([spot(u, f * 0.4)[0], y + 1.3, spot(u, f * 0.4)[1]], [spot(u + 0.5, f * 1.2)[0], y + 0.06, spot(u + 0.5, f * 1.2)[1]], 0.08, 4);
            for (let k = 1; k < line.length; k++) put('bar', { ...between(line[k - 1], line[k], 0.07), color: '#3a2418' });
          }
        }
      } else if (s.kind === 'cages') {
        for (const u of [-1.8, 1.8]) {
          const [px, pz] = spot(u, 0);
          put('crate', { x: px, y, z: pz, sx: 2.6, sy: 0.25, sz: 2.2, ry: s.a });
          put('crate', { x: px, y: y + 1.9, z: pz, sx: 2.6, sy: 0.18, sz: 2.2, ry: s.a });
          for (let k = 0; k < 8; k++) for (const v of [-1, 1]) put('bar', { x: spot(u - 1.2 + k * 0.343, v)[0], y: y + 0.2, z: spot(u - 1.2 + k * 0.343, v)[1], sx: 0.07, sy: 1.75, sz: 0.07, color: '#3a383c' });
        }
      }
      // Something always stands about.
      for (let k = 0; k < 5; k++) {
        const [px, pz] = spot(rand.range(-4.6, 4.6), (k % 2 ? 1 : -1) * rand.range(3.8, 5));
        const size = rand.range(0.6, 1.1);
        put(k % 2 ? 'crate' : 'barrel', { x: px, y, z: pz, sx: size, sy: size * 1.15, sz: size, ry: rand() * 3, color: rand.pick(['#ffffff', '#d8c8b8', '#b8a898']) });
      }
    });
  }
  for (const { x, z, a, w, d, h } of halls) {
    near.add(x, G + 4, z, (put, rand) => {
      const spot = (u, v) => [x + Math.cos(a) * u + Math.sin(a) * v, z - Math.sin(a) * u + Math.cos(a) * v];
      // Dentils under the eaves, steps, barrels and firewood along the front.
      for (const s of [-1, 1]) for (let u = -w / 2 + 0.6; u < w / 2; u += 1.5) put('block', { x: spot(u, s * (d / 2 + 0.15))[0], y: G + h - 1.5, z: spot(u, s * (d / 2 + 0.15))[1], sx: 0.5, sy: 0.8, sz: 0.5, ry: a, color: '#8b858d' });
      for (let k = 0; k < 3; k++) put('block', { x: spot(0, d / 2 + 0.9 + k * 0.5)[0], y: G, z: spot(0, d / 2 + 0.9 + k * 0.5)[1], sx: 4.6 + k * 0.7, sy: 0.75 - k * 0.2, sz: 1.2, ry: a, color: '#8b858d' });
      for (let k = 0; k < 18; k++) {
        const [px, pz] = spot(w * 0.3 + (k % 6) * 0.34 - 0.9, d / 2 + 1.4);
        const [qx, qz] = spot(w * 0.3 + (k % 6) * 0.34 - 0.9, d / 2 + 0.6);
        put('bar', { ...between([px, floor + 0.17 + Math.floor(k / 6) * 0.3, pz], [qx, floor + 0.17 + Math.floor(k / 6) * 0.3, qz], 0.3), color: rand.pick(['#7a624a', '#6a543f', '#8a7054']) });
      }
      for (let k = 0; k < 4; k++) put('barrel', { x: spot(-w * 0.28 + k * 0.95, d / 2 + 1.3)[0], y: floor, z: spot(-w * 0.28 + k * 0.95, d / 2 + 1.3)[1], sx: 0.85, sy: rand.range(1, 1.25), sz: 0.85 });
    });
  }

  const flames = createFlames(THREE, kit, fires);
  const inner = { l: V.l + 7, w: V.w - 5 }; // reaches out from under the front arch
  return kit.finish({
    peopleCount: people.count,
    spots: spots.map(({ x, z, kind }) => ({ x: Math.round(x), z: Math.round(z), kind })),
    anchors: Object.fromEntries(['crown', 'dragon_court', 'ember_vault'].map((id) => [id, kit.anchor(layout, id)])),
    /** The vault is hollow: dragons walk in from the court. */
    interior(x, z) {
      const u = (x - vx) * sa + (z - vz) * ca;
      const v = (x - vx) * ca - (z - vz) * sa;
      if (Math.abs(v) > inner.w || u < -V.l + 5 || u > inner.l) return null;
      return { floor: G + 0.5, ceiling: G + arch(v) - 1.5 };
    },
    update(dt, { camera, time = 0 } = {}) {
      flames.update(time);
      if (!camera) return;
      forest.update(camera, time);
      near.update(camera);
      people.update(dt, camera);
    },
  });
}
