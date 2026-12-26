// The greater part of Mole's Town: a street below the hill from one mouth to the other, propped with trunks and lined
// with the fronts of dug-out houses, and where it bends the common hall with its hearth, its warm pool and the tavern.
import { burrowSpace } from '../../builder/caves.js';
import { createHollow } from '../../builder/hollow.js';
import { dice } from '../../builder/maths.js';
import { createStage } from '../../builder/stage.js';
import { beam } from '../castleblack/parts.js';
import { byFirelight, CLOTHS, lantern, LIVERY, rib } from './parts.js';

export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 509 } = {}) {
  const { palette: P, burrow, mill } = layout;
  const stage = createStage(THREE, {
    id: 'molestown-burrow', terrain, quality, seed, course: 0.45,
    colours: { stone: '#8d867b', dark: '#5f5850', trim: '#8a8174', paving: '#75695b', roof: '#5b4e40', timber: '#6a543c', wood: '#82694c', banner: P.banner, glow: P.glow },
  });
  const { kit, mat, shapes, add, beside, ground, flames, smokes, people, near } = stage;
  const soil = kit.clay({ color: '#9a7d5e', roughness: 1, vertexColors: true }, { size: 5, weather: 0.8 });
  const daub = kit.clay({ color: 0xffffff, roughness: 1 }, { size: 4, weather: 1 });
  // Lamps and windows burn by day too: down here there is none.
  const lamp = kit.material({ color: '#2a1505', emissive: '#ff9a35', emissiveIntensity: 2.6 });
  const pane = kit.material({ color: '#1d1206', emissive: '#ff9238', emissiveIntensity: 1.25 });
  const night = kit.material({ color: '#0d0906', roughness: 1 });
  const water = kit.material({ color: '#2b6a66', roughness: 0.12, transparent: true, opacity: 0.86, envMapIntensity: 0.4 });
  const linen = kit.material({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.95 });
  const root = kit.own(new THREE.ConeGeometry(0.5, 1, 6, 5).rotateX(Math.PI).translate(0, -0.5, 0));
  const hollow = createHollow(THREE, stage, terrain, { stone: '#b39674', glow: null });
  const { long } = burrowSpace(burrow);
  const shelf = burrow.shelf;
  const MID = long / 2;
  const ribs = [];
  for (let m = 10; m < long - 6; m += 9.4) ribs.push(m);
  // Pools of light round the lamps and the hearth, painted on walls and floor.
  const lights = [];
  {
    const { at, over, place } = burrowSpace(burrow);
    ribs.forEach((m, k) => {
      const { half, floor } = at(m);
      for (const u of k % 2 ? [-half * 0.5, half * 0.5] : [0]) lights.push([place(m, u)[0], floor + over(m, half * 0.5) - 2, place(m, u)[1], 1, 6]);
      for (const s of [-1, 1]) lights.push([place(m + 4, s * (half - shelf - 1))[0], floor + 2.4, place(m + 4, s * (half - shelf - 1))[1], 0.9, 3.6]);
    });
    for (const s of [-1, 1]) lights.push([place(MID - 4, s * 12)[0], at(MID).floor + 4, place(MID - 4, s * 12)[1], 1.5, 12]);
  }
  const lit = (x, y, z) => Math.min(2.5, lights.reduce((sum, [lx, ly, lz, much, r]) => sum + much / (1 + ((x - lx) ** 2 + (y - ly) ** 2 + (z - lz) ** 2) / r ** 2), 0.12));
  const space = hollow.burrow(burrow, P.earth, soil, lit);

  /** Something on the wall of side `s`, `m` metres in, whose front looks into the street: at(u, v, h). */
  function spot(m, s, inset = shelf) {
    const p = space.at(m);
    const a = p.a - (s * Math.PI) / 2;
    const [x, z] = space.place(m, s * (p.half - inset));
    const at = (u, v, h = 0) => [beside(x, z, a, u, v)[0], p.floor + h, beside(x, z, a, u, v)[1]];
    return { ...p, x, z, a, at, room: space.over(m, p.half - inset) };
  }
  /** Straight across the street: at(u, h). */
  const across = (m) => {
    const p = space.at(m);
    return { ...p, at: (u, h) => [space.place(m, u)[0], p.floor + h, space.place(m, u)[1]] };
  };
  const stand = (x, z, yaw, guard = false) => people.standing.push({ x, z, yaw, guard });

  // ---------- What holds the hill up ----------
  ribs.forEach((m, k) => {
    const { half, high, at } = across(m);
    const hall = Math.abs(m - MID) < 30;
    const h = (u) => space.over(m, u);
    rib(stage, at, { foot: [half - shelf + 0.4, h(half - shelf + 0.4) - 0.7], knee: [half * 0.5, h(half * 0.5) - 0.9], crown: high - 0.9, thick: hall ? 0.8 : 0.55 });
    // Lanterns on chains, lower at the sides, so that wings pass between them.
    for (const u of k % 2 ? [-half * 0.5, half * 0.5] : [0]) {
      const [x, y, z] = at(u, h(half * 0.5) - 1 - (u ? 1.4 : 0));
      add(kit.cylinder, mat.metal, x, y, z, 0.05, u ? 1.5 : 0.8, 0.05, { shadow: false });
      lantern(stage, x, y, z, lamp, hall ? 1 : 0.75);
    }
    if (k) {
      // Laths behind the props keep the earth from falling.
      const before = across(ribs[k - 1]);
      for (const s of [-1, 1]) for (const t of [0.5, 0.72, 0.86]) {
        const [p, q] = [before, { half, high, at }];
        const [u, w] = [p.half * t, q.half * t];
        beam(stage, p.at(s * u, space.over(ribs[k - 1], u) - 0.45), q.at(s * w, h(w) - 0.45), 0.16, mat.wood, 0.42);
      }
    }
    // Roots come through the vault.
    for (let i = 0; i < 7; i++) {
      const u = (dice(k, i, 1) - 0.5) * half * 1.3;
      const [x, y, z] = across(m + 4.7 * dice(k, i, 2)).at(u, h(u) + 0.6);
      const l = 1.2 + 2.4 * dice(k, i, 3) ** 2;
      add(root, mat.timber, x, y, z, 0.12 + 0.1 * l * 0.3, l, 0.12 + 0.1 * l * 0.3, { ry: i, rz: 0.3 * (dice(k, i, 4) - 0.5), shadow: false });
    }
  });

  // ---------- Fronts of the houses ----------
  const PLASTER = ['#c9b18c', '#b89b76', '#d6c19c', '#a98c6b', '#bfa486'];
  const DOORS = ['#5a3328', '#3c4644', '#4d4a35', '#6b4a2a', '#43352a', '#5c2f26'];
  /** The front of a dug-out house, w wide; what shows of it is set into the earth between two props. */
  function front(m, s, w, k, { floors = null, sign = null } = {}) {
    const { at, a, room } = spot(m, s);
    const tall = floors ?? (room > 7 && dice(k, 3) < 0.55 ? 2 : 1);
    const H = 3.1;
    const h = Math.min(room - 0.4, H * tall);
    const kind = dice(k, 5);
    const [skin, tone] = kind < 0.45 ? [daub, PLASTER[k % 5]] : kind < 0.8 ? [mat.wood, ['#ffffff', '#d8cbb8', '#c0b19c'][k % 3]] : [mat.stone, '#ffffff'];
    add(kit.box, skin, ...at(0, -0.6, -0.5), w, h + 0.5, 1.2, { ry: a, color: tone });
    add(kit.box, mat.dark, ...at(0, -0.5, -0.6), w + 0.2, 1.1, 1.3, { ry: a });
    for (const u of [-w / 2, w / 2]) add(kit.box, mat.timber, ...at(u, 0.02, -0.4), 0.34, h + 0.6, 0.4, { ry: a });
    for (let f = 0; f <= tall; f++) add(kit.box, mat.timber, ...at(0, 0.04, Math.min(h, f * H) - (f ? 0.16 : -0.42)), w, 0.28, 0.36, { ry: a });
    if (kind < 0.45) for (const u of [-w / 4, w / 4]) beam(stage, at(u - 0.7, 0.03, 0.6), at(u + 0.7, 0.03, Math.min(H, h) - 0.2), 0.16, mat.timber, 0.16);
    const doorAt = (k % 2 ? 1 : -1) * w * 0.24;
    const window = (u, y, big = 0.9) => {
      add(kit.box, mat.timber, ...at(u, 0.06, y - 0.12), big + 0.3, big + 0.3, 0.2, { ry: a });
      add(kit.box, pane, ...at(u, 0.1, y + 0.02), big, big, 0.2, { ry: a, shadow: false });
      for (const d of [-1, 1]) add(kit.box, mat.plain, ...at(u + d * (big * 0.5 + 0.34), 0.12, y - 0.04), big * 0.52, big + 0.12, 0.08, { ry: a, color: DOORS[(k + 2) % 6] });
      add(kit.box, mat.metal, ...at(u, 0.22, y + 0.02), 0.06, big, 0.04, { ry: a, shadow: false });
    };
    add(kit.box, mat.timber, ...at(doorAt, 0.08, -0.1), 1.6, 2.5, 0.26, { ry: a });
    add(kit.box, mat.plain, ...at(doorAt, 0.16, 0), 1.16, 2.15, 0.24, { ry: a, color: DOORS[k % 6] });
    for (const y of [0.45, 1.55]) add(kit.box, mat.metal, ...at(doorAt, 0.28, y), 1.1, 0.08, 0.06, { ry: a, shadow: false });
    add(kit.box, mat.paving, ...at(doorAt, 0.75, -0.5), 1.9, 0.62, 0.9, { ry: a });
    window(-doorAt, 1.05, w > 7 ? 1.15 : 0.9);
    if (w > 8.4) window(doorAt * 0.05, 1.05, 0.8);
    lantern(stage, ...at(doorAt + 1.15, 0.4, 2.45), lamp, 0.36);
    if (tall > 1) {
      // Upstairs a gallery of planks with a ladder to it.
      for (const u of [-w * 0.26, w * 0.26]) window(u, H + 0.75, 0.85);
      const deep = 1.5;
      add(kit.box, mat.wood, ...at(0, deep / 2, H - 0.12), w - 0.3, 0.16, deep, { ry: a });
      for (const u of [-w / 2 + 0.3, 0, w / 2 - 0.3]) {
        beam(stage, at(u, 0.1, H - 1.2), at(u, deep - 0.1, H - 0.1), 0.16);
        add(kit.box, mat.timber, ...at(u, deep - 0.08, H), 0.12, 1.1, 0.12, { ry: a });
      }
      for (const y of [0.55, 1.05]) add(kit.box, mat.timber, ...at(0, deep - 0.08, H + y), w - 0.3, 0.09, 0.1, { ry: a });
      if (k % 2) for (const u of [-0.32, 0.32]) beam(stage, at(-doorAt * 1.7 + u, 2.7, 0), at(-doorAt * 1.7 + u, 1.5, H + 0.9), 0.11);
      if (k % 2) for (let y = 0.4; y < H + 0.7; y += 0.42) add(kit.box, mat.timber, ...at(-doorAt * 1.7, 2.7 - 1.2 * (y / (H + 0.9)), y), 0.66, 0.07, 0.08, { ry: a, shadow: false });
      if (k % 5 === 1) stand(at(0.6, 0.9)[0], at(0.6, 0.9)[2], a);
    } else {
      // One floor: a short roof of shingles against the drip.
      add(kit.box, mat.roof, ...at(0, 0.62, Math.min(h, H) - 0.1), w + 0.3, 0.14, 1.7, { ry: a, rx: 0.42 });
    }
    if (sign) {
      beam(stage, at(doorAt - 1.1, 0.2, 2.9), at(doorAt - 1.1, 1.9, 2.95), 0.12);
      add(kit.box, mat.plain, ...at(doorAt - 1.1, 1.3, 1.95), 0.1, 0.85, 1, { ry: a, color: sign });
    }
    // A stovepipe of clay finds its way up through the hill.
    const pipe = at(w * (k % 3 ? 0.36 : -0.36), 0.1, Math.min(h, H * tall) - 0.3);
    if (kind > 0.3) add(kit.cylinder, mat.dark, ...pipe, 0.5, room * 0.8, 0.5, { ry: a, rx: 0.45 });

    near.add(...at(0, 1), (put, r) => {
      const thing = Math.floor(dice(k, 9) * 5);
      const at2 = (u, v) => at(u, v);
      const u0 = -doorAt;
      if (thing === 0) for (let i = 0; i < 26; i++) {
        const p = at2(u0 - 1 + (i % 9) * 0.25, 0.75);
        put('tun', { x: p[0], y: p[1] + 0.12 + Math.floor(i / 9) * 0.22, z: p[2], sx: 0.23, sy: 0.8, sz: 0.23, rx: Math.PI / 2, ry: a, color: r.pick(['#8d7252', '#a58a66', '#6e563f']) });
      }
      if (thing === 1 || thing === 4) for (let i = 0; i < 4; i++) {
        const p = at2(u0 - 0.9 + (i % 3) * 0.85, 1 + Math.floor(i / 3) * 0.7);
        put('tun', { x: p[0], y: p[1], z: p[2], sx: 0.68, sy: 0.95, sz: 0.68, color: r.pick(['#8a6c4c', '#7a5f45', '#97784f']) });
        for (const h2 of [0.14, 0.7]) put('tun', { x: p[0], y: p[1] + h2, z: p[2], sx: 0.72, sy: 0.07, sz: 0.72, color: '#3b3835' });
      }
      if (thing === 2) for (let i = 0; i < 9; i++) {
        const p = at2(u0 + r.range(-1.2, 1.2), 0.9 + r.range(0, 0.7));
        put('cone', { x: p[0], y: p[1] - 0.05, z: p[2], sx: 0.75, sy: r.range(0.7, 1), sz: 0.6, ry: r() * 6, color: r.pick(['#b8a37c', '#a8916a', '#c7b48e']) });
      }
      if (thing === 3) {
        const p = at2(u0, 0.9);
        put('box', { x: p[0], y: p[1] + 0.42, z: p[2], sx: 1.8, sy: 0.1, sz: 0.42, ry: a, color: '#7d654a' });
        for (const d of [-0.7, 0.7]) put('box', { x: at2(u0 + d, 0.9)[0], y: p[1], z: at2(u0 + d, 0.9)[2], sx: 0.12, sy: 0.44, sz: 0.36, ry: a, color: '#5f4b36' });
      }
      // Onions, herbs and hams under the eaves.
      for (let i = 0; i < 5; i++) {
        const p = at2(u0 - 0.9 + i * 0.45, 0.35);
        put('cone', { x: p[0], y: p[1] + 2.75, z: p[2], sx: 0.2, sy: -r.range(0.35, 0.6), sz: 0.2, color: r.pick(['#a5562e', '#7f8a4a', '#8a3f34', '#c9a25a']) });
      }
    });
    if (k % 3 === 0) stand(at(doorAt + 0.2, 1.7)[0], at(doorAt + 0.2, 1.7)[2], a + (dice(k, 7) - 0.5));
    if (k % 4 === 1) for (const d of [0, 1]) stand(at(-doorAt + d * 1.1, 2.6)[0], at(-doorAt + d * 1.1, 2.6)[2], a + (d ? -1.6 : 1.6));
  }

  /** A place dug out of the wall without a front: `fill` puts things into it. */
  function bay(m, s, w, fill) {
    const { at, a, room } = spot(m, s);
    const h = Math.min(room - 0.6, 4.4);
    add(kit.box, night, ...at(0, -0.9, -0.4), w, h + 0.4, 0.3, { ry: a, shadow: false });
    for (const u of [-w / 2, w / 2]) add(kit.box, mat.timber, ...at(u, 0, -0.4), 0.42, h + 0.4, 0.42, { ry: a });
    add(kit.box, mat.timber, ...at(0, 0, h - 0.3), w + 0.7, 0.46, 0.5, { ry: a });
    fill(at, a, h, w);
  }
  const pen = (at, a, h, w) => {
    for (const y of [0.45, 0.95]) add(kit.box, mat.timber, ...at(0, 3.2, y), w, 0.11, 0.1, { ry: a });
    for (const u of [-w / 2, 0, w / 2]) add(kit.box, mat.timber, ...at(u, 3.2, -0.3), 0.18, 1.55, 0.18, { ry: a });
    for (const u of [-w / 2, w / 2]) for (const y of [0.45, 0.95]) add(kit.box, mat.timber, ...at(u, 1.6, y), 0.1, 0.11, 3.2, { ry: a });
    for (let i = 0; i < Math.round(w * 0.9); i++) people.flock.push([at((dice(i, w) - 0.5) * (w - 1.2), 0.5 + 2.2 * dice(i, w, 2))[0], at((dice(i, w) - 0.5) * (w - 1.2), 0.5 + 2.2 * dice(i, w, 2))[2]]);
    lantern(stage, ...at(w * 0.3, 0.6, h - 0.5), lamp, 0.4);
    near.add(...at(0, 1.4), (put, r) => {
      for (let i = 0; i < 46; i++) {
        const p = at(r.range(-w / 2, w / 2), r.range(-0.4, 3));
        put('box', { x: p[0], y: p[1] + r.range(0, 0.06), z: p[2], sx: r.range(0.5, 1.2), sy: 0.07, sz: 0.3, ry: r() * 6, color: r.pick(['#b59a58', '#a48a4c', '#c2a866']) });
      }
    });
  };
  const store = (at, a, h, w) => {
    for (const y of [1.2, 2.3, 3.4]) if (y < h - 0.5) add(kit.box, mat.wood, ...at(0, -0.1, y), w - 0.5, 0.12, 1.2, { ry: a });
    lantern(stage, ...at(0, 0.9, h - 0.4), lamp, 0.42);
    near.add(...at(0, 1), (put, r) => {
      for (const y of [0, 1.32, 2.42]) for (let u = -w / 2 + 0.7; u < w / 2 - 0.4; u += 0.72) {
        const p = at(u, -0.1);
        const what = r();
        if (y > h - 1.4) continue;
        if (what < 0.4) put('tun', { x: p[0], y: p[1] + y, z: p[2], sx: 0.62, sy: 0.8, sz: 0.62, color: r.pick(['#8a6c4c', '#7a5f45', '#97784f']) });
        else if (what < 0.75) put('cone', { x: p[0], y: p[1] + y, z: p[2], sx: 0.66, sy: 0.8, sz: 0.66, color: r.pick(['#b8a37c', '#a8916a', '#c7b48e']) });
        else put('box', { x: p[0], y: p[1] + y, z: p[2], sx: 0.6, sy: 0.5, sz: 0.6, ry: a, color: r.pick(['#7a5f45', '#927856']) });
      }
      for (let i = 0; i < 7; i++) {
        const p = at(-w / 2 + 0.8 + (i * (w - 1.6)) / 6, 0.7);
        put('cone', { x: p[0], y: p[1] + h - 0.5, z: p[2], sx: 0.36, sy: -r.range(0.8, 1.2), sz: 0.3, color: r.pick(['#8a3f34', '#9a5a40', '#7a3a2c']) });
      }
    });
    stand(at(1, 2)[0], at(1, 2)[2], a);
  };
  /** A side way: narrower, dark, with a lantern a little way in. */
  const sideway = (at, a, h, w) => {
    add(shapes.arch(0.36, 0.42, 0.86), mat.stone, ...at(0, -0.3, -0.2), w, h, 0.9, { ry: a });
    for (let k = 0; k < 4; k++) add(kit.box, mat.paving, ...at(0, 0.9 - k * 0.4, -0.75), w * 0.66, 0.85, 0.42, { ry: a });
    lantern(stage, ...at(0, -0.55, h * 0.72), lamp, 0.4);
  };

  // Along both sides, in a row, with a pen, a store or a side way now and then.
  let k = 0;
  for (const s of [-1, 1]) for (let m = 21; m < long - 16; k++) {
    // Fronts stand on the inside or the outside of the bend, where a metre of the middle line is less or more.
    const [p, q] = [m, m + 2].map((v) => space.place(v, s * (space.at(v).half - shelf)));
    const stretch = Math.max(0.35, Math.hypot(q[0] - p[0], q[1] - p[1]) / 2);
    const what = k % 7;
    const w = what === 2 ? 9 : what === 5 ? 7 : 5.8 + 3.2 * dice(k, 1);
    const step = w / stretch;
    const middle = m + step / 2;
    m += step + 0.9 / stretch;
    if (m > long - 14) break;
    if (Math.abs(middle - MID) < 25) continue; // the hall has its own
    if (what === 2) bay(middle, s, w, k % 2 ? pen : store);
    else if (what === 5) bay(middle, s, w - 1.4, k % 3 ? sideway : store);
    else front(middle, s, w, k, { sign: k % 5 === 1 ? ['#8c6a3e', '#6f7f4a', '#8a4a34'][k % 3] : null });
  }

  // ---------- The common hall ----------
  {
    const { floor, a } = across(MID);
    // Which side is the outside of the bend: the one away from the mouths.
    const outer = space.place(MID, 10)[1] < space.place(MID, -10)[1] ? 1 : -1;
    // Trunks of old trees carry the vault.
    for (const m of [-19, 19]) for (const u of [-13, 13]) {
      const [x, z] = space.place(MID + m, u);
      const top = space.over(MID + m, u);
      add(shapes.column(0, 0.8), mat.timber, x, floor - 1, z, 2.1, top + 1.6, 2.1);
      add(shapes.column(8, 1.12), mat.dark, x, floor - 0.6, z, 3.2, 1.5, 3.2);
      for (let i = 0; i < 5; i++) {
        const b = i * 1.257 + m;
        beam(stage, [x + Math.sin(b) * 0.6, floor + top * 0.56, z + Math.cos(b) * 0.6], [x + Math.sin(b) * 4.6, floor + top - 1.6, z + Math.cos(b) * 4.6], 0.5);
      }
      for (let i = 0; i < 4; i++) lantern(stage, x + Math.sin(i * 1.571 + 0.4) * 1.35, floor + 4.6, z + Math.cos(i * 1.571 + 0.4) * 1.35, lamp, 0.55);
    }
    // The tavern takes the whole outer wall: three floors of galleries.
    {
      const { at, a: b, room } = spot(MID, outer, 5.5);
      const wide = 25;
      const floors = Math.floor((room - 0.8) / 3.3);
      const H = 3.3;
      add(kit.box, daub, ...at(0, -0.8, -0.5), wide, floors * H + 0.5, 1.4, { ry: b, color: '#c4a77e' });
      for (let f = 0; f <= floors; f++) add(kit.box, mat.timber, ...at(0, 0, f * H - 0.2), wide + 0.5, 0.4, 0.5, { ry: b });
      for (let i = 0; i <= 8; i++) {
        const u = (i / 8 - 0.5) * wide;
        add(kit.box, mat.timber, ...at(u, 0, -0.4), 0.4, floors * H + 0.5, 0.45, { ry: b });
        add(kit.box, mat.timber, ...at(u, 2.6, -0.4), 0.32, floors * H + 0.3, 0.32, { ry: b });
        if (i === 8) continue;
        for (let f = 0; f < floors; f++) {
          const c = u + wide / 16;
          if (!f && (i === 3 || i === 4)) continue;
          add(kit.box, mat.timber, ...at(c, 0.04, f * H + 0.75), 1.6, 1.6, 0.24, { ry: b });
          add(kit.box, pane, ...at(c, 0.09, f * H + 0.92), 1.25, 1.25, 0.24, { ry: b, shadow: false });
          add(kit.box, mat.metal, ...at(c, 0.24, f * H + 0.92), 0.07, 1.25, 0.04, { ry: b, shadow: false });
          add(kit.box, mat.metal, ...at(c, 0.24, f * H + 1.5), 1.25, 0.07, 0.04, { ry: b, shadow: false });
        }
      }
      for (let f = 1; f < floors; f++) {
        add(kit.box, mat.wood, ...at(0, 1.4, f * H - 0.12), wide, 0.18, 2.8, { ry: b });
        for (const y of [0.55, 1.1]) add(kit.box, mat.timber, ...at(0, 2.62, f * H + y), wide, 0.1, 0.12, { ry: b });
        for (let u = -wide / 2 + 0.4; u < wide / 2; u += 0.8) add(kit.box, mat.wood, ...at(u, 2.62, f * H), 0.09, 1.1, 0.09, { ry: b, shadow: false });
        for (const u of [-9, -4, 5, 10]) stand(at(u, 1.7)[0], at(u, 1.7)[2], b);
      }
      // The door stands open, twice as wide as others; behind it is light.
      add(kit.box, mat.timber, ...at(0, 0.1, -0.1), 5, 3.1, 0.3, { ry: b });
      add(kit.box, lamp, ...at(0, 0.18, 0), 4.2, 2.6, 0.24, { ry: b, shadow: false });
      add(kit.box, mat.timber, ...at(0, 0.24, 0), 0.24, 2.7, 0.26, { ry: b });
      add(kit.box, mat.wood, ...at(0, 2.8, H * Math.min(2, floors) + 0.2), 6.4, 1.5, 0.2, { ry: b });
      add(shapes.dome('round'), mat.metal, ...at(0, 2.95, H * Math.min(2, floors) + 0.5), 2.2, 0.95, 0.2, { ry: b, shadow: false });
      // Tables, benches and those who sit there after work.
      for (let i = 0; i < 6; i++) {
        const [u, v] = [(i % 3 - 1) * 8 + (i > 2 ? 2 : 0), 6.2 + Math.floor(i / 3) * 5];
        add(kit.box, mat.wood, ...at(u, v, 0.72), 4.6, 0.14, 1.2, { ry: b });
        for (const d of [-1.9, 1.9]) add(kit.box, mat.timber, ...at(u + d, v, -0.1), 0.2, 0.9, 1, { ry: b });
        for (const d of [-1.15, 1.15]) add(kit.box, mat.wood, ...at(u, v + d, 0.4), 4.4, 0.1, 0.42, { ry: b });
        for (let c = 0; c < 4; c++) {
          const [du, dv] = [(c % 2 ? 1 : -1) * 1.1 + 0.3 * dice(i, c), c < 2 ? -1.6 : 1.6];
          stand(at(u + du, v + dv)[0], at(u + du, v + dv)[2], b + (c < 2 ? 0 : Math.PI), dice(c, i) < 0.3);
        }
        near.add(...at(u, v), (put, r) => {
          for (let c = 0; c < 9; c++) {
            const p = at(u + r.range(-2, 2), v + r.range(-0.45, 0.45), 0.86);
            put('tun', { x: p[0], y: p[1], z: p[2], sx: r.range(0.12, 0.3), sy: r.range(0.06, 0.24), sz: r.range(0.12, 0.3), color: r.pick(['#8a6c4c', '#c9b18c', '#6b6f73', '#a5562e']) });
          }
        });
      }
    }
    // Over the hearth hangs a hood that takes the smoke away through the hill.
    {
      const [x, z] = space.place(MID - 4, -outer * 13.5);
      const y = floor;
      add(shapes.hoop(0), mat.stone, x, y - 0.4, z, 7, 1.35, 7);
      add(kit.cylinder, mat.embers, x, y + 0.2, z, 5.9, 0.3, 5.9, { shadow: false });
      for (let i = 0; i < 9; i++) beam(stage, [x + Math.sin(i * 0.7) * 1.9, y + 0.4, z + Math.cos(i * 0.7) * 1.9], [x + Math.sin(i * 0.7 + 0.3) * 0.2, y + 2, z + Math.cos(i * 0.7 + 0.3) * 0.2], 0.4);
      flames.push([x, y + 0.6, z, 2.6], [x + 1.2, y + 0.5, z - 0.7, 1.5], [x - 1.1, y + 0.5, z + 0.8, 1.6]);
      const top = space.over(MID - 4, 13.5);
      add(shapes.column(0, 0.3), mat.dark, x, y + 6.2, z, 8, 5, 8);
      add(kit.cylinder, mat.dark, x, y + 11, z, 2.4, Math.max(1, top - 9.5), 2.4);
      for (const b of [0.6, 2.2, 3.8, 5.4]) add(kit.box, mat.metal, x + Math.sin(b) * 3.7, y + 0.6, z + Math.cos(b) * 3.7, 0.16, 6, 0.16);
      // A kettle, benches in a ring.
      add(shapes.dome('round'), mat.metal, x + 2.2, y + 3, z + 0.4, 1.5, -1.1, 1.5);
      for (let i = 0; i < 8; i++) {
        const b = i * 0.785 + 0.2;
        const [px, pz] = [x + Math.sin(b) * 6, z + Math.cos(b) * 6];
        add(kit.box, mat.wood, px, y + 0.4, pz, 3, 0.12, 0.5, { ry: b });
        add(kit.box, mat.timber, px, y - 0.1, pz, 2.6, 0.52, 0.3, { ry: b });
        if (i % 3) for (const d of [-0.7, 0.8]) stand(x + Math.sin(b) * 6.6 + Math.cos(b) * d, z + Math.cos(b) * 6.6 - Math.sin(b) * d, b + Math.PI, i === 4);
      }
      smokes.push({ at: [x, y + 2.4, z], spread: 0.9, rise: 5, drift: [0.2, 0.1], size: [1.2, 3.4], life: 5, count: 7, shade: 0.4, glow: 0.3, thick: 0.2 });
    }
    // A warm spring: people wash, and the whole town is as damp as it is warm.
    {
      const [x, z] = space.place(MID + 13, -outer * 14.5);
      const y = floor;
      add(shapes.hoop(0), mat.stone, x, y - 0.5, z, 9.4, 1.15, 9.4);
      add(kit.cylinder, water, x, y, z, 8.8, 0.42, 8.8, { shadow: false });
      for (let i = 0; i < 3; i++) add(kit.box, mat.paving, x + Math.sin(a + 1.2) * (5.1 + i * 0.5), y - 0.5, z + Math.cos(a + 1.2) * (5.1 + i * 0.5), 2.6, 0.95 - i * 0.2, 0.6, { ry: a + 1.2 });
      for (let i = 0; i < 4; i++) smokes.push({ at: [x + Math.sin(i * 1.6) * 2.2, y + 0.4, z + Math.cos(i * 1.6) * 2.2], spread: 1.3, rise: 6, drift: [0.7, 0.4], size: [1.4, 5], life: 7, count: 7, shade: 0.85, glow: 0.12, thick: 0.17 });
      for (let i = 0; i < 5; i++) stand(x + Math.sin(i * 1.1 + 0.5) * 5.6, z + Math.cos(i * 1.1 + 0.5) * 5.6, i * 1.1 + 3.6);
      // Washing on lines between the props.
      for (const d of [0, 1]) {
        const [p, q] = [across(MID + 22 + d * 9).at(-outer * 15, 6.4), across(MID + 23 + d * 9).at(outer * 13, 6.6)];
        beam(stage, p, q, 0.05);
        for (let i = 1; i < 12; i++) {
          if (i > 4 && i < 8) continue;
          const t = i / 12;
          add(shapes.cloth(), linen, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, 1.3, 1.1 + 0.9 * dice(i, d), 1, { ry: Math.atan2(q[0] - p[0], q[2] - p[2]) + Math.PI / 2, color: ['#d8cfbd', '#8f7a5e', '#6f6a62', '#a3856a'][(i + d) % 4] });
        }
      }
    }
  }

  // ---------- The millstone under the mill ----------
  const stones = new THREE.Group();
  {
    const [x, z] = mill.at;
    const floor = space.at(MID).floor;
    const inside = space.inside(x, z);
    const top = inside ? inside.ceiling : floor + 8;
    if (inside) {
      add(shapes.column(0), mat.stone, x, floor - 0.3, z, 3.4, 1.3, 3.4);
      add(shapes.hoop(12), mat.wood, x, floor + 0.7, z, 4.4, 0.7, 4.4);
      const shaft = kit.mesh(kit.cylinder, mat.timber, 0, 0, 0, stones);
      shaft.scale.set(0.5, top - floor, 0.5);
      const stone = kit.mesh(kit.cylinder, mat.trim, 0, 1.05, 0, stones);
      stone.scale.set(3, 0.55, 3);
      for (let i = 0; i < 4; i++) {
        const spoke = kit.mesh(kit.box, mat.timber, 0, 3.4, 0, stones);
        spoke.scale.set(0.24, 0.24, 3.4);
        spoke.rotation.y = (i * Math.PI) / 4;
      }
      stones.position.set(x, floor, z);
      kit.group.add(stones);
      for (const b of [0.8, 2.6, 4.4]) stand(x + Math.sin(b) * 3.4, z + Math.cos(b) * 3.4, b + Math.PI);
    }
  }

  // ---------- People ----------
  const way = (from, to, u) => {
    const line = [];
    for (let m = from; from < to ? m <= to : m >= to; m += from < to ? 11 : -11) line.push(space.place(m, u));
    return line;
  };
  people.routes.push(way(-8, MID - 20, 3), way(MID - 30, MID + 34, 5), way(MID + 14, long + 8, -3), way(8, long * 0.3, -6), way(long * 0.7, long - 8, 6));
  for (const [m, u] of [[40, 5], [96, -6], [262, 6], [330, -5]]) {
    const p = space.at(m);
    const [x, z] = space.place(m, u);
    people.carts.push({ x, z, ry: p.a + Math.PI / 2 + 0.2 });
  }
  for (const [m, u] of [[62, -7], [76, 7], [118, 8], [280, -8], [300, 8], [318, -7]]) {
    const p = space.at(m);
    const [x, z] = space.place(m, u);
    people.stalls.push({ x, z, ry: p.a - (Math.sign(u) * Math.PI) / 2 });
    for (const d of [-1, 0.9]) stand(...space.place(m + d, u - Math.sign(u) * 2.4), p.a + (Math.sign(u) * Math.PI) / 2);
  }

  const floorAt = (x, z) => space.inside(x, z)?.floor ?? ground(x, z);
  const module = stage.finish({
    livery: LIVERY, cloths: CLOTHS, perRoute: 13, floor: floorAt,
    awnings: ['#8a6a48', '#6f5a48', '#7a4a38', '#5f6048'],
    interior: (x, z) => space.inside(x, z),
    update: (dt, camera, time) => {
      stones.rotation.y = -time * 0.7;
    },
  });
  // There is no sky to light things here, only fires.
  module.group.traverse((o) => o.isMesh && [o.material].flat().forEach((m) => byFirelight(m, m === soil || o.geometry.index?.count > 9000 ? 0.4 : 0.58)));
  return module;
}
