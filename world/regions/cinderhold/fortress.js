// Cinderhold itself: curtain wall, the Talon Gate, the landing court, the citadel that rises like a set of organ
// pipes, the hollow Ember Vault where dragons sleep, and the bridge to the beacon on the rock stack.
import { createKit, createRandom, walk } from '../../../kings-landing/shared/kit.js';
import { createTrees, TREE } from '../../../kings-landing/shared/plants.js';
import { createNear } from '../../../kings-landing/shared/near.js';
import { createFlames } from './effects.js';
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
      for (const s of [-1, 1]) add(kit.box, cloth, gate[0] + dx * s * 19 - dz * f * 9.4, G + 10, gate[1] + dz * s * 19 + dx * f * 9.4, 4.4, 17, 0.2, { ry: a });
    }
    // Doors stand open, the portcullis is half up.
    for (const s of [-1, 1]) add(kit.box, bronze, gate[0] + dx * s * 9.5 + dz * -6, G, gate[1] + dz * s * 9.5 + dx * 6, 9, 15, 0.8, { ry: ry + s * 1.15 });
    for (let o = -8; o <= 8; o += 1.6) add(kit.box, iron, gate[0] + dx * o, G + 11, gate[1] + dz * o, 0.35, 7, 0.35, { ry });
    for (const y of [12, 14.5]) add(kit.box, iron, gate[0], G + y, gate[1], 17, 0.35, 0.35, { ry });
    for (const s of [-1, 1]) for (const f of [1, 2.4]) brazier(gate[0] + dx * s * 13 + dz * 17 * f, terrain.getHeight(gate[0] + dx * s * 13 + dz * 17 * f, gate[1] + dz * s * 13 - dx * 17 * f), gate[1] + dz * s * 13 - dx * 17 * f, 1.3);
  }

  // ---------- Yard: paved from wall to wall, with raised beds of trees ----------
  {
    const paving = new THREE.ShapeGeometry(new THREE.Shape(wall.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2);
    kit.mesh(paving, kit.masonry({ color: '#5d585e' }, { course: 0.75, weather: 1 }), 0, G + 0.22, 0).castShadow = false;
    const free = (x, z, r) =>
      terrain.toLine(loop, x, z)[0] > r + 30 && Math.hypot(x - court.center[0], z - court.center[1]) > court.radius + r + 16 && Math.hypot(x - citadel.center[0], z - citadel.center[1]) > r + 128 &&
      Math.hypot(x - vault.center[0], z - vault.center[1]) > r + 82 && Math.hypot(x - gate[0], z - gate[1]) > r + 46 && Math.hypot(x - citadel.center[0] - 150, z - citadel.center[1] - 132) > r + 38 && Math.hypot(x - citadel.center[0] + 36, z - citadel.center[1] - 176) > r + 30;
    const beds = [];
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
  function house(x, z, a, w, d, h, { cap = slate, rise = d * 0.62 } = {}) {
    // `a` is where the front looks; the ridge runs across it.
    const ry = a;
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
    const e = terrain.onMesa(x, z);
    const nearWall = terrain.toLine(loop, x, z)[0];
    if (e < 6 || nearWall < 32 || nearWall > 74 || Math.hypot(x - gate[0], z - gate[1]) < 60 || Math.hypot(x - court.center[0], z - court.center[1]) < court.radius + 20) continue;
    if (Math.hypot(x - vx, z - vz) < 86 || Math.hypot(x - cx, z - cz) < 128 || Math.hypot(x - cx - 150, z - cz - 132) < 42 || Math.hypot(x - cx + 36, z - cz - 176) < 32) continue;
    greens.push({ x, y: G - 0.2, z, kind: dice(i, 2) < 0.6 ? TREE.fir : TREE.cypress, size: 0.7 + 0.5 * dice(i, 4), ry: i, tint: 0.85 + 0.2 * dice(i, 6) });
  }
  const forest = createTrees(THREE, kit, greens, { terrain, quality });

  // ---------- Close up: window frames, banners, stores ----------
  const frame = kit.lancet().frame;
  const near = createNear(THREE, kit, {
    radius: 150,
    pools: {
      frame: { geometry: frame, material: kit.material({ color: 0xffffff, vertexColors: true }), capacity: 900 },
      crate: { geometry: kit.box, material: wood, capacity: 260, shadow: true },
      barrel: { geometry: kit.cylinder, material: wood, capacity: 260, shadow: true },
    },
  });
  for (const [x, y, z, a, w, h] of windows) near.add(x, y, z, (put) => put('frame', { x: x + Math.sin(a) * 0.05, y, z: z + Math.cos(a) * 0.05, sx: w * 1.1, sy: h * 1.02, sz: 0.35, ry: a, color: '#9a949c' }));
  for (let i = 0; i < 90; i++) {
    const s = 1 + Math.floor(random() * (loop.length - 1));
    const t = random.range(0.15, 0.85);
    const x = loop[s - 1][0] + (loop[s][0] - loop[s - 1][0]) * t;
    const z = loop[s - 1][1] + (loop[s][1] - loop[s - 1][1]) * t;
    if (Math.hypot(x - gate[0], z - gate[1]) < 34) continue;
    const l = Math.hypot(middle[0] - x, middle[1] - z);
    const [px, pz] = [x + ((middle[0] - x) / l) * 6.5, z + ((middle[1] - z) / l) * 6.5];
    near.add(px, G, pz, (put, r) => {
      for (let k = 0; k < 5; k++) {
        const size = r.range(0.9, 1.5);
        put(k % 2 ? 'crate' : 'barrel', { x: px + r.range(-2.4, 2.4), y: G, z: pz + r.range(-2.4, 2.4), sx: size, sy: size * 1.1, sz: size, ry: r() * 3, color: r.pick(['#ffffff', '#d8c8b8', '#b8a898']) });
      }
    });
  }

  const flames = createFlames(THREE, kit, fires);
  const inner = { l: V.l + 7, w: V.w - 5 }; // reaches out from under the front arch
  return kit.finish({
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
    },
  });
}
