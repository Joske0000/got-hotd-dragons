// Battle Isle: a fortress of smooth black stone that nobody remembers building, and on it the white tower that rises
// in six steps to the great fire, 240 m above the sea. Two bridges lead over to the city.
import { TREE } from '../../../kings-landing/shared/plants.js';
import { createFleet } from '../../builder/boats.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { arms, CLOTHS, LIVERY } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 131 } = {}) {
  const { palette: P, isle } = layout;
  const stage = createStage(THREE, {
    id: 'oldtown-tower', terrain, quality, seed, course: 1.05,
    colours: { stone: P.tower, dark: P.tower_shade, trim: '#fbf8f0', paving: P.stone, roof: P.roof, timber: P.timber, wood: '#8d7556', banner: P.banner },
  });
  const { kit, mat, shapes, random, add, beside, people, trees, flames, pane } = stage;
  mat.stone = kit.masonry({ color: P.tower }, { course: 1.05, weather: 0.12 });
  mat.trim = kit.masonry({ color: '#ffffff' }, { course: 0.7, weather: 0.2 });
  const [X, Z] = isle.at;
  // No joints and a dull gleam: the black stone looks melted.
  const black = kit.material({ color: P.black, roughness: 0.34, metalness: 0.15 });
  const gleam = kit.material({ color: '#3a3d47', roughness: 0.22, metalness: 0.2 });
  const { size: S, high: H, turn_deg: turn } = isle.fort;
  const A = (turn * Math.PI) / 180;
  const at = (u, v) => beside(X, Z, A, u, v);
  const G = isle.top;
  const root2 = Math.SQRT2;

  // ---------- The black fortress ----------
  add(shapes.column(4, 0.93), black, X, G - 16, Z, S * root2 * 1.03, H + 16, S * root2 * 1.03, { ry: A + Math.PI / 4 });
  add(shapes.column(4, 0.985), gleam, X, G + H - 1.6, Z, S * root2 * 0.985, 1.7, S * root2 * 0.985, { ry: A + Math.PI / 4 });
  const T = G + H; // the terrace the tower stands on
  add(shapes.column(4), mat.paving, X, T, Z, (S - 7) * root2, 0.25, (S - 7) * root2, { ry: A + Math.PI / 4 });
  for (let side = 0; side < 4; side++) {
    const a = A + (side * Math.PI) / 2;
    const face = (u, v) => beside(X, Z, a, u, v);
    // Fins that lean in, like frozen waves.
    for (let k = -4; k <= 4; k++) {
      if (!k && side % 2) continue;
      const [x, z] = face(k * 8.6, S / 2 + 1.4);
      add(shapes.column(4, 0.25), black, x, G - 14, z, 5.4, H + 13 + 2.6 * dice(k, side), 7.5, { ry: a + Math.PI / 4, rx: -0.09 });
    }
    for (let k = -8; k <= 8; k++) {
      const [x, z] = face(k * 4.7, S / 2 - 2.4);
      add(shapes.column(4, 0.4), gleam, x, T - 0.2, z, 3.3, 2.5, 2.1, { ry: a + Math.PI / 4 });
      add(kit.box, black, x, T, z, 4.8, 1.05, 1.1, { ry: a });
    }
    const [cx, cz] = [...beside(X, Z, a, S / 2 - 2, S / 2 - 2)];
    add(shapes.column(0, 0.8), black, cx, G - 18, cz, 23, H + 23, 23);
    add(shapes.hoop(0), gleam, cx, T + 4.6, cz, 18.8, 1.7, 18.8);
    for (let k = 0; k < 8; k++) add(kit.cone, black, cx + Math.sin(k * 0.785) * 8.6, T + 6, cz + Math.cos(k * 0.785) * 8.6, 1.8, 3.4, 1.8);
    stage.brazier(cx, cz, 2.4, T + 5);
    people.standing.push({ x: cx + 3, z: cz + 2, y: T + 5, yaw: a, guard: true });
    // Gates to both bridges: a pointed mouth of black stone with a white door.
    if (side % 2) {
      const [x, z] = face(0, S / 2 - 1);
      add(shapes.arch(0.3, 0.42, 0.8, true), black, x, G - 0.5, z, 17, 17.5, 9, { ry: a });
      add(pane, mat.timber, face(0, S / 2 + 1)[0], G - 0.3, face(0, S / 2 + 1)[1], 10, 13, 1.4, { ry: a });
      for (const u of [-2.6, 2.6]) for (const h of [2, 5, 8]) add(kit.box, mat.metal, face(u, S / 2 + 1.7)[0], G + h, face(u, S / 2 + 1.7)[1], 4.4, 0.35, 0.3, { ry: a });
      for (const u of [-7.4, 7.4]) {
        stage.torch(face(u, S / 2 + 3.4)[0], G + 5, face(u, S / 2 + 3.4)[1], a, 1.6);
        stage.banner(face(u * 1.75, S / 2 + 2.9)[0], T - 1.5, face(u * 1.75, S / 2 + 2.9)[1], a, 4.4, 13);
        arms(stage, ...[beside(face(u * 1.75, S / 2 + 2.9)[0], face(u * 1.75, S / 2 + 2.9)[1], a, 0, 0.5)[0], T - 9.5, beside(face(u * 1.75, S / 2 + 2.9)[0], face(u * 1.75, S / 2 + 2.9)[1], a, 0, 0.5)[1]], a, 4);
        for (const v of [7, 11]) people.standing.push({ x: face(u * 0.7, S / 2 + v)[0], z: face(u * 0.7, S / 2 + v)[1], yaw: a, guard: true });
      }
    }
  }

  // ---------- The tower ----------
  let y = T;
  isle.tiers.forEach(({ r, high }, i) => {
    const last = i === isle.tiers.length - 1;
    const D = (r * 2) / Math.cos(Math.PI / 8);
    const turnBy = { ry: A + Math.PI / 8 };
    add(shapes.column(8, 0.955), mat.stone, X, y - 1, Z, D, high + 1, D, turnBy);
    add(shapes.column(8, 0.95), mat.dark, X, y - 0.4, Z, D * 1.09, 3.2, D * 1.09, turnBy);
    for (const h of [0.36, 0.7]) add(shapes.column(8), mat.trim, X, y + high * h, Z, D * (1.012 - h * 0.03), 0.8, D * (1.012 - h * 0.03), turnBy);
    const per = Math.max(1, Math.round(r / 8.5));
    const rows = Math.max(1, Math.floor((high - 8) / 9.5));
    for (let k = 0; k < 8; k++) {
      const a = A + (k * Math.PI) / 4;
      const face = (u, v) => beside(X, Z, a, u, v);
      const wide = r * 0.8;
      for (let row = 0; row < rows; row++) for (let n = 0; n < per; n++) {
        const h = 6 + row * ((high - 8) / rows);
        const lean = r * (1 - (h / high) * 0.045);
        const tall = 4 + r * 0.09;
        const [x, z] = face(((n + 0.5) / per - 0.5) * wide * 1.7 * (per > 1 ? 1 : 0), lean);
        add(pane, mat.trim, x, y + h - 0.5, z, 2.5, tall + 1.2, 0.5, { ry: a });
        add(pane, mat.glass, x, y + h, z, 1.6, tall, 0.8, { ry: a, shadow: false });
      }
      // Buttresses run up the corners and end in pinnacles above the parapet.
      const b = a + Math.PI / 8;
      const corner = D / 2;
      const [bx, bz] = beside(X, Z, b, 0, corner * 0.985);
      add(shapes.column(4, 0.72), mat.stone, bx, y - 1, bz, 1.5 + r * 0.12, high + 2.5, 1.5 + r * 0.12, { ry: b + Math.PI / 4 });
      add(shapes.roof(4), mat.trim, bx, y + high + 1.5, bz, 1.6 + r * 0.09, 3.4 + r * 0.16, 1.6 + r * 0.09, { ry: b + Math.PI / 4 });
      // A gallery on corbels under the crown.
      const [gx, gz] = face(0, r * 0.96 + 0.8);
      for (let n = -2; n <= 2; n++) add(kit.box, mat.dark, face((n * wide) / 2.6, r * 0.955 + 0.7)[0], y + high - 2.6, face((n * wide) / 2.6, r * 0.955 + 0.7)[1], 0.8, 2.2, 1.9, { ry: a });
      add(kit.box, mat.trim, gx, y + high - 0.5, gz, wide + 1.2, 0.7, 2.6, { ry: a });
      add(kit.box, mat.stone, face(0, r * 0.96 + 1.7)[0], y + high + 0.2, face(0, r * 0.96 + 1.7)[1], wide + 1.4, 1.1, 0.5, { ry: a });
      for (let u = -wide / 2; u <= wide / 2; u += 2.1) add(kit.box, mat.stone, face(u, r * 0.96 + 1.7)[0], y + high + 1.3, face(u, r * 0.96 + 1.7)[1], 1.15, 1, 0.5, { ry: a });
      if (i < 2 && k % 2) {
        stage.banner(face(0, r + 0.6)[0], y + high - 3, face(0, r + 0.6)[1], a, 5.4 - i, high * 0.55);
        arms(stage, face(0, r + 1.1)[0], y + high - 13, face(0, r + 1.1)[1], a, 5);
      }
      // Gardens on the lower steps.
      if (i < 3) {
        const step = (r + isle.tiers[i + 1].r) / 2 + 0.6;
        const [tx, tz] = beside(X, Z, a + 0.2, 0, step);
        add(kit.box, mat.dark, tx, y + high, tz, 2, 0.8, 2, { ry: a });
        trees.push({ x: tx, z: tz, y: y + high + 0.5, kind: k % 2 ? TREE.cypress : TREE.orchard, size: 0.5 });
      }
    }
    add(shapes.column(8), mat.trim, X, y + high - 0.4, Z, D * 1.02, 0.6, D * 1.02, turnBy);
    if (last) return;
    y += high;
  });
  y += isle.tiers.at(-1).high;

  // A great stair and door on the terrace, statues of the first lords beside it.
  for (const f of [0, Math.PI]) {
    const a = A + f;
    const r = isle.tiers[0].r;
    for (let k = 0; k < 5; k++) add(kit.box, mat.trim, ...[beside(X, Z, a, 0, r + 1.5 + k * 0.9)[0], T, beside(X, Z, a, 0, r + 1.5 + k * 0.9)[1]], 13, 2.2 - k * 0.44, 1, { ry: a });
    add(shapes.arch(0.3, 0.45, 0.82, true), mat.trim, ...[beside(X, Z, a, 0, r + 0.2)[0], T + 1.5, beside(X, Z, a, 0, r + 0.2)[1]], 11, 13, 2.4, { ry: a });
    add(pane, mat.timber, ...[beside(X, Z, a, 0, r + 0.2)[0], T + 1.6, beside(X, Z, a, 0, r + 0.2)[1]], 6.4, 9.6, 1.2, { ry: a });
    for (const s of [-1, 1]) stage.statue(shapes.figure(s > 0 ? 'sword' : 'staff'), mat.trim, ...beside(X, Z, a, s * 11, r + 6), a, 3.4, { y: T, plinth: 2.4, wide: 1 });
  }

  // ---------- The great fire ----------
  const B = isle.beacon;
  add(shapes.column(8, 1.12), mat.stone, X, y, Z, 14, 3, 14, { ry: A + Math.PI / 8 });
  for (let k = 0; k < 8; k++) {
    const a = A + (k * Math.PI) / 4 + Math.PI / 8;
    const [x, z] = beside(X, Z, a, 0, 6.7);
    add(shapes.column(4, 0.6), mat.trim, x, y + 2.8, z, 1.9, B, 1.9, { ry: a + Math.PI / 4 });
  }
  add(shapes.hoop(8), mat.trim, X, y + 2.6 + B, Z, 15.6, 1.5, 15.6, { ry: A + Math.PI / 8 });
  add(shapes.ribs('pointed', 8), mat.trim, X, y + 3.6 + B, Z, 14.4, 12, 14.4, { ry: A + Math.PI / 8 });
  add(shapes.column(8, 1.4), mat.metal, X, y + 2.8, Z, 6.6, 2.2, 6.6);
  add(kit.cylinder, mat.embers, X, y + 4.9, Z, 8.6, 0.5, 8.6, { shadow: false });
  flames.push([X, y + 4.6, Z, 4.4]);
  for (let k = 0; k < 6; k++) flames.push([X + Math.sin(k * 1.047) * 2.6, y + 4.8, Z + Math.cos(k * 1.047) * 2.6, 2.3 + dice(k)]);
  stage.smoke(X, y + 20, Z, { count: 22, spread: 3, rise: 120, size: [6, 46], life: 26, drift: [150, 60], thick: 0.34 });

  // ---------- Bridges, and life at the water ----------
  for (const { from, to, arches } of isle.bridges) {
    const flip = (p) => [p[0], p[2], p[1]];
    const [p, q] = [flip(from), flip(to)];
    stage.bridge(p, q, { wide: 13, arches, foot: -9, thick: 1.5, material: mat.paving });
    const ry = -Math.atan2(q[2] - p[2], q[0] - p[0]);
    for (let k = 0; k <= arches; k++) for (const s of [-1, 1]) {
      const [x, h, z] = p.map((v, i) => v + ((q[i] - v) * k) / arches);
      const [px, pz] = beside(x, z, ry, 0, s * 6.6);
      add(shapes.column(8), mat.dark, px, -10, pz, 4.4, h + 10.9, 4.4);
      add(shapes.roof(8), mat.trim, px, h + 0.9, pz, 4, 1.6, 4);
      if (k % 2) stage.torch(px, h + 3.4, pz, ry + (s < 0 ? 0 : Math.PI), 1);
    }
    people.routes.push([[p[0], p[2]], [q[0], q[2]]]);
  }
  const fleet = createFleet(THREE, kit, { livery: layout.fleet, ground: stage.ground, random, swell: 0.2 });
  for (let k = 0; k < 90 && (fleet.lists.boat?.length ?? 0) < 26; k++) {
    const a = random() * 6.283;
    fleet.float('boat', X + Math.sin(a) * random.range(113, 126), Z + Math.cos(a) * random.range(112, 124), a + 1.571, { scale: random.range(0.9, 1.2) });
  }
  const afloat = fleet.finish();
  people.routes.push(Array.from({ length: 21 }, (_, k) => [X + Math.sin(k * 0.314) * 79, Z + Math.cos(k * 0.314) * 79]));

  return stage.finish({ livery: LIVERY, cloths: CLOTHS, perRoute: 14, beaconTop: y + B + 15, update: (dt, camera, time) => afloat.update(time, camera) });
}
