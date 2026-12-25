import { createKit, createRandom, walk } from '../shared/kit.js';
import { createKeepDetail } from './detail.js';

// Castle on the sea cliff: a grey outer ward, red stone buildings inside and a tight cluster of tall towers.
// The model below is what is seen from afar; detail.js adds the parts that only matter close up.
export function createModule(THREE, { layout, terrain, quality = 'medium', seed = 129 } = {}) {
  const kit = createKit(THREE, 'red-keep');
  const random = createRandom(seed);
  const { center, footprint } = layout.landmarks.red_keep;
  const [cx, cz] = center;
  const y = terrain.getHeight(cx, cz);
  const [w, d] = footprint;
  const perch = layout.dragon_anchors.find((a) => a.id === 'red_keep_top').pos[1] - y;

  const red = kit.masonry({ color: '#bd8b73' }, { course: 0.8, weather: 1 });
  const pale = kit.masonry({ color: '#d2a78f' }, { course: 0.5, weather: 0.8 });
  const grey = kit.masonry({ color: '#9f9a92' }, { course: 1, weather: 1, moss: 14 });
  const greyTrim = kit.masonry({ color: '#b3ada3' }, { course: 0.5 });
  const white = kit.masonry({ color: '#e2dacb' }, { course: 0.7 });
  const lead = kit.roofing({ color: '#7f8288', roughness: 0.6 }, { size: 6 });
  const tiles = kit.roofing({ color: '#b5764f' });
  const flags = kit.masonry({ color: '#a8957c' }, { course: 1.4, weather: 0.9 });
  const lawn = kit.material({ color: '#66703a' });
  const iron = kit.material({ color: '#34302f', metalness: 0.7, roughness: 0.45 });
  const gilt = kit.material({ color: '#b8924a', metalness: 0.8, roughness: 0.4 });
  const glass = kit.glow({ color: '#1b1412' });
  const banner = kit.material({ color: '#6c1218', side: THREE.DoubleSide });
  const leaves = kit.material({ color: '#5d6b34', flatShading: true });
  const bark = kit.material({ color: '#54402e' });
  const water = kit.material({ color: '#1c1512' });

  const shaft = kit.round(24);
  const flare = kit.round(24, 0.42);
  const spire = kit.spire(20);
  const { pane } = kit.lancet();
  // What stands where, for the close-up layer.
  const sites = { towers: [], windows: [], curtain: [], buttresses: [], blocks: [] };

  const add = (geometry, mat, x, yy, z, sx, sy, sz, extra = {}) => kit.add(geometry, mat, { x, y: y + yy, z, sx, sy, sz, ...extra });

  // A pointed window in a wall whose outward direction is (sin a, cos a).
  function window(x, v, z, a, width = 1.2, height = 3.2) {
    add(pane, glass, x - Math.sin(a) * 0.1, v, z - Math.cos(a) * 0.1, width, height, 0.25, { ry: a, shadow: false });
    sites.windows.push([x, y + v, z, a, width, height]);
  }
  function windows(x, z, sx, sz, from, to, { step = 8, spread = 9, tall = 3.2 } = {}) {
    for (let v = from; v < to; v += step) {
      for (let f = 0; f < 4; f++) {
        const a = (f * Math.PI) / 2;
        const long = f % 2 ? sz : sx;
        const out = (f % 2 ? sx : sz) / 2;
        const n = Math.max(1, Math.floor((long - 3) / spread));
        for (let i = 0; i < n; i++) {
          const o = ((i + 0.5) / n - 0.5) * (long - 2);
          window(x + Math.sin(a) * out + Math.cos(a) * o, v, z + Math.cos(a) * out - Math.sin(a) * o, a, 1.3, tall);
        }
      }
    }
  }

  function crown(x, z, top, size, round, { spikes = false, trim = pale } = {}) {
    add(round ? shaft : kit.box, trim, x, top - 3, z, size + 2.6, 4, size + 2.6);
    const r = size / 2 + 0.9;
    const count = Math.max(8, Math.round((round ? Math.PI * 2 * r : r * 8) / 3.4 / 4) * 4);
    for (let i = 0; i < count; i++) {
      let px, pz, ry;
      if (round) {
        const a = (i / count) * Math.PI * 2;
        [px, pz, ry] = [Math.cos(a) * r, Math.sin(a) * r, Math.PI / 2 - a];
      } else {
        const side = Math.floor((i / count) * 4);
        const u = ((((i / count) * 4) % 1) + 2 / count) * 2 - 1;
        [px, pz] = [[u * r, r], [r, -u * r], [-u * r, -r], [-r, u * r]][side];
        ry = (side * Math.PI) / 2;
      }
      add(kit.box, trim, x + px, top + 1, z + pz, 1.7, 2, 0.9, { ry });
      if (spikes) add(kit.cone, iron, x + px * 1.04, top + 3, z + pz * 1.04, 0.6, 3, 0.6, { shadow: false });
    }
  }

  // A tower: shaft with ribs and string courses, windows, battlements and an optional spire.
  function tower(x, z, size, height, { round = false, roof = 0, spikes = false, mat = red, trim = pale, base = 0, cap = lead, lit = true } = {}) {
    const foot = base ? base - 6 : -10;
    add(round ? shaft : kit.box, mat, x, foot, z, size, height - foot, size);
    if (!base) add(round ? flare : kit.box, mat, x, -10, z, size * 1.16, round ? 22 : 15, size * 1.16);
    const bands = [];
    for (let v = base + 14; v < height - 8; v += 14) {
      bands.push(v);
      add(round ? shaft : kit.box, trim, x, v, z, size + 0.9, 0.8, size + 0.9);
    }
    if (!round && size > 10) {
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add(kit.box, mat, x + (i * size) / 2, foot, z + (j * size) / 2, size * 0.16, height - foot - 2, size * 0.16);
    }
    if (lit) {
      if (round) {
        const faces = size > 13 ? 6 : 4;
        for (let v = Math.max(base, 4) + 5; v < height - 7; v += 7) {
          for (let f = 0; f < faces; f++) {
            const a = ((f + (Math.round(v / 7) % 2) * 0.5) / faces) * Math.PI * 2;
            window(x + Math.sin(a) * (size / 2 - 0.08), v, z + Math.cos(a) * (size / 2 - 0.08), a, 0.9, 2.6);
          }
        }
      } else windows(x, z, size, size, Math.max(base, 4) + 5, height - 8, { step: 7, spread: 6 });
    }
    crown(x, z, height, size, round, { spikes, trim });
    if (roof) {
      const wide = size * 0.98;
      add(round ? spire : kit.pyramid, cap, x, height + 1, z, wide, roof, wide);
      add(kit.cylinder, gilt, x, height + roof, z, 0.35, 3, 0.35, { shadow: false });
    }
    sites.towers.push({ x, z, y, size, height, round, roof, base, bands, grey: mat === grey });
  }

  // ---------- Outer ward: grey curtain wall ----------
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;
  const gateZ = layout.landmarks.red_keep.main_gate[1];
  add(kit.box, flags, cx, -0.25, cz, w - 6, 0.5, d - 6, { shadow: false });
  walk([[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]], 10, ({ x, z, dx, dz, length, ry }) => {
    if (Math.abs(x - x0) < 1 && Math.abs(z - gateZ) < 18) return;
    const base = terrain.getHeight(x, z) - y;
    add(kit.box, grey, x, base - 14, z, length + 0.5, 24 - base + 14, 8, { ry });
    add(kit.box, greyTrim, x, 23.4, z, length + 0.5, 1.2, 9.4, { ry });
    for (const o of [-length / 4, length / 4]) add(kit.box, greyTrim, x + dx * o + dz * 4.2, 24.6, z + dz * o - dx * 4.2, length / 4, 2, 1, { ry });
    add(kit.box, grey, x + dz * 4.8, base - 14, z - dx * 4.8, 2.6, 32 - base, 2.6, { ry });
    sites.curtain.push({ x, z, dx, dz, length, ry, y });
  });

  const stoneGrey = { mat: grey, trim: greyTrim };
  const drums = [[x0, z0, 46], [cx, z0, 38], [x1, z0, 44], [x1, cz, 40], [x1, z1, 48], [cx, z1, 42], [x0, z1, 46]];
  drums.forEach(([x, z, h], i) => {
    tower(x, z, 21, h, { ...stoneGrey, round: i % 2 === 0, spikes: true });
    add(shaft, grey, x, -24, z, 27, 30, 27);
  });

  // Barbican and bronze gates.
  for (const side of [-1, 1]) tower(x0, gateZ + side * 17, 15, 40, { ...stoneGrey, roof: 13 });
  add(kit.box, grey, x0, 16, gateZ, 12, 18, 20);
  crown(x0, gateZ, 34, 13, false, { trim: greyTrim });
  const bronze = kit.material({ color: '#7d5c34', metalness: 0.7, roughness: 0.4 });
  for (const side of [-1, 1]) add(kit.box, bronze, x0 - 5, 0, gateZ + side * 8, 7, 14, 1, { ry: side * 0.5 });
  for (let o = -5; o <= 5; o += 1.25) add(kit.box, iron, x0, 11, gateZ + o, 0.3, 5, 0.3);
  for (const v of [12, 13.5, 15]) add(kit.box, iron, x0, v, gateZ, 0.3, 0.25, 11);
  for (const side of [-1, 1]) add(kit.box, banner, x0 - 8.1, 14, gateZ + side * 17, 0.2, 18, 6);

  // ---------- The great keep: stepped blocks that rise into the tower cluster ----------
  function block(bx, bz, sx, sz, from, to, { mat = red, spread = 9, tall = 4.2, step = 11 } = {}) {
    add(kit.box, mat, bx, from - 5, bz, sx, to - from + 5, sz);
    add(kit.box, pale, bx, to - 1.6, bz, sx + 2, 1.8, sz + 2);
    for (let v = from + step; v < to - 5; v += step) add(kit.box, pale, bx, v, bz, sx + 0.8, 0.7, sz + 0.8);
    windows(bx, bz, sx, sz, from + 5, to - 6, { step, spread, tall });
    sites.blocks.push({ x: bx, z: bz, sx, sz, top: y + to });
    for (const [length, across, f] of [[sx, sz, 0], [sz, sx, 1]]) {
      const n = Math.round(length / 4);
      for (let i = 0; i < n; i++) {
        const o = ((i + 0.5) / n - 0.5) * length;
        for (const s of [-1, 1]) {
          const e = (s * (across + 1.4)) / 2;
          add(kit.box, pale, bx + (f ? e : o), to, bz + (f ? o : e), f ? 0.8 : 1.8, 1.7, f ? 1.8 : 0.8);
        }
      }
    }
  }
  block(cx, cz, 104, 72, 0, 44, { spread: 11, tall: 6 });
  block(cx + 2, cz - 1, 76, 58, 44, 66);
  for (let o = -46; o <= 46; o += 11.5) {
    for (const side of [-1, 1]) {
      add(kit.box, red, cx + o, -4, cz + side * 38, 3, 38, 5);
      add(kit.box, red, cx + o, 34, cz + side * 37, 2.6, 9, 3);
      add(kit.pyramid, pale, cx + o, 43, cz + side * 37, 2.8, 9, 3.2);
      sites.buttresses.push([cx + o, y, cz + side * 38, side]);
    }
  }
  // Flat-topped great tower without a roof or spikes, so a dragon can perch on it. Everything else stays lower.
  const top = perch;
  tower(cx, cz, 32, top, { base: 60 });
  tower(cx - 27, cz - 15, 19, top - 12, { base: 40 });
  tower(cx + 26, cz - 17, 17, top - 22, { round: true, base: 40, roof: 9 });
  tower(cx + 24, cz + 19, 20, top - 30, { base: 40 });
  tower(cx - 22, cz + 21, 15, top - 20, { round: true, base: 40, roof: 8 });
  tower(cx + 3, cz - 29, 12, top - 18, { round: true, base: 40, roof: 7 });
  tower(cx + 2, cz + 27, 11, top - 38, { round: true, base: 40, roof: 9 });
  tower(cx + 43, cz + 2, 15, 78, { base: 40, roof: 11 });
  tower(cx - 44, cz + 4, 14, 84, { round: true, base: 40, roof: 11 });
  tower(cx - 40, cz - 30, 12, 72, { round: true, roof: 10 });
  tower(cx + 44, cz + 30, 13, 64, { round: true, roof: 10 });
  tower(cx + 46, cz - 30, 11, 58, { round: true, roof: 9 });
  tower(cx - 46, cz + 32, 11, 62, { round: true, roof: 9 });
  for (const [dx, dz] of [[-16, -16], [16, -16], [16, 16], [-16, 16]]) tower(cx + dx, cz + dz, 7, top - 6, { round: true, base: 62, lit: false });

  // ---------- Tower of the Hand, White Sword Tower ----------
  tower(cx - 118, cz - 78, 24, 78, { round: true, roof: 17 });
  tower(cx - 118, cz - 78, 36, 24, { round: true });
  tower(cx + 140, cz + 92, 17, 52, { mat: white, trim: white, roof: 16, round: true });

  // ---------- Maegor's Holdfast behind a dry moat full of spikes ----------
  const [mx, mz] = [cx + 112, cz - 66];
  add(kit.box, water, mx, 0.3, mz, 94, 0.2, 84, { shadow: false });
  block(mx, mz, 70, 60, 0, 32, { step: 9, tall: 3.4 });
  for (const [dx, dz] of [[-35, -30], [35, -30], [35, 30], [-35, 30]]) tower(mx + dx, mz + dz, 13, 42, { round: true, roof: 13 });
  add(kit.pyramid, lead, mx, 32, mz, 58, 12, 48);
  for (let i = 0; i < 160; i++) {
    const side = i % 4;
    const u = random.range(-1, 1);
    const off = random.range(3, 10);
    const [px, pz] = [[u * 45, 30 + off], [35 + off, u * 40], [u * 45, -30 - off], [-35 - off, u * 40]][side];
    add(kit.cone, iron, mx + px, 0.4, mz + pz, 0.8, random.range(2.5, 4.5), 0.8, { shadow: false });
  }
  add(kit.box, pale, mx - 45, 1, mz, 22, 1, 6);

  // ---------- Great Hall: steep roof, tall windows, flying buttresses ----------
  const [hx, hz] = [cx - 105, cz + 66];
  add(kit.box, red, hx, -4, hz, 84, 34, 34);
  add(kit.prism, red, hx, 30, hz, 84, 19, 34);
  kit.gable(lead, { x: hx, y: y + 29.6, z: hz, w: 86, d: 37, rise: 20.4, thick: 0.6 });
  for (let o = -36; o <= 36; o += 9) {
    for (const side of [-1, 1]) {
      window(hx + o, 7, hz + side * 17, side > 0 ? 0 : Math.PI, 4, 17);
      if (o === 36) continue;
      const bx = hx + o + 4.5;
      add(kit.box, red, bx, -4, hz + side * 24, 2, 24, 3.4);
      add(kit.pyramid, pale, bx, 20, hz + side * 24, 2.2, 7, 3.4);
      const reach = Math.hypot(6, 9);
      kit.add(kit.box, pale, { x: bx, y: y + 17, z: hz + side * 23, sx: 1.1, sy: reach, sz: 1.4, rx: -side * Math.atan2(6, 9) });
      sites.buttresses.push([bx, y, hz + side * 24, side]);
    }
  }
  for (const side of [-1, 1]) window(hx + side * 42, 8, hz, (side * Math.PI) / 2, 9, 22);
  for (const side of [-1, 1]) for (const e of [-1, 1]) tower(hx + side * 42, hz + e * 16, 8, 42, { round: true, roof: 13 });

  // ---------- Covered bridges, inner buildings ----------
  for (const [ax, az, bx, bz, h] of [[cx - 118, cz - 78, cx - 40, cz - 30, 34], [cx + 44, cz + 30, cx + 140, cz + 92, 28], [cx + 43, cz - 10, mx - 20, mz + 10, 26]]) {
    const length = Math.hypot(bx - ax, bz - az);
    const ry = -Math.atan2(bz - az, bx - ax);
    const at = { x: (ax + bx) / 2, z: (az + bz) / 2, ry };
    kit.add(kit.box, red, { ...at, y: y + h, sx: length, sy: 5, sz: 6 });
    kit.gable(tiles, { ...at, y: y + h + 4.8, w: length, d: 7.4, rise: 2.8 });
    // Piers with arches between them.
    const n = Math.max(2, Math.round(length / 20));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      add(kit.box, red, ax + (bx - ax) * t, -2, az + (bz - az) * t, 3.4, h + 2, 5, { ry });
      add(kit.box, pale, ax + (bx - ax) * t, h - 2, az + (bz - az) * t, 7, 2, 5.4, { ry });
    }
  }
  for (const [dx, dz, bw, bd, h] of [[-60, -125, 90, 24, 16], [40, -128, 70, 20, 13], [-170, 44, 22, 90, 14], [172, -2, 22, 60, 15], [-10, 122, 80, 20, 12], [-150, 118, 50, 16, 11], [-62, -84, 30, 18, 12]]) {
    const [bx, bz] = [cx + dx, cz + dz];
    const along = bw > bd;
    add(kit.box, red, bx, -2, bz, bw, h + 2, bd);
    add(kit.box, pale, bx, h - 0.8, bz, bw + 0.9, 0.9, bd + 0.9);
    kit.add(kit.prism, red, { x: bx, y: y + h, z: bz, sx: Math.max(bw, bd), sy: 7, sz: Math.min(bw, bd), ry: along ? 0 : Math.PI / 2 });
    kit.gable(tiles, { x: bx, y: y + h - 0.2, z: bz, w: Math.max(bw, bd) + 1.6, d: Math.min(bw, bd) + 2, rise: 7.8, ry: along ? 0 : Math.PI / 2, thick: 0.35 });
    windows(bx, bz, bw, bd, 4, h - 3, { step: 6, spread: 6, tall: 2.8 });
  }

  // ---------- Godswood and garden towards the bay ----------
  add(kit.box, lawn, cx + 104, 0.1, cz + 100, 168, 0.35, 78, { shadow: false });
  const crownShape = kit.own(new THREE.IcosahedronGeometry(1, 1));
  for (let i = 0; i < 150; i++) {
    const x = cx + random.range(24, 184);
    const z = cz + random.range(66, 136);
    if (Math.hypot(x - cx - 140, z - cz - 92) < 15 || (Math.abs(x - cx + 10) < 45 && Math.abs(z - cz - 122) < 16)) continue;
    const s = random.range(1.6, 4.2);
    const lift = s > 2.6 ? s * 1.5 : s * 0.7;
    if (s > 2.6) add(kit.cylinder, bark, x, 0, z, 0.5, lift, 0.5);
    for (let k = 0; k < (s > 2.6 ? 3 : 1); k++) {
      add(crownShape, leaves, x + random.range(-0.4, 0.4) * s, lift + k * s * 0.4, z + random.range(-0.4, 0.4) * s, s * (1 - k * 0.2), s * (0.8 - k * 0.12), s * (1 - k * 0.2), { ry: random() * 6, color: random.pick(['#e8efc8', '#c9d6a0', '#ffffff', '#b8c890']) });
    }
  }

  const detail = createKeepDetail(THREE, kit, { sites, y, center, quality, seed });
  return kit.finish({
    anchors: { red_keep_top: kit.anchor(layout, 'red_keep_top') },
    update(dt, { camera } = {}) {
      detail.update(camera);
    },
  });
}
