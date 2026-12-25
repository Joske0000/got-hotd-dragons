import { createKit, createRandom, insidePolygon, walk } from '../shared/kit.js';
import { createWallDetail } from './detail.js';

export function createModule(THREE, { layout, terrain, gatesOpen = true, quality = 'medium', seed = 129 } = {}) {
  const kit = createKit(THREE, 'city-walls');
  const random = createRandom(seed);
  const { height, thickness, tower_height: towerHeight, tower_spacing: spacing, segments, gates } = layout.walls;

  const stone = kit.masonry({ color: '#a89a83' }, { course: 0.7, moss: 6 });
  const trim = kit.masonry({ color: '#b5a78f' }, { course: 0.5 });
  const towerStone = kit.masonry({ color: '#a39580' }, { course: 0.6, moss: 5 });
  const roof = kit.roofing({ color: '#8a4d3a' });
  const dark = kit.material({ color: '#1d1712' });
  const wood = kit.planks({ color: 0xffffff, vertexColors: true }, { size: 4 });
  const shaft = kit.round(26);
  const batter = kit.round(26, 0.425);
  const cap = kit.spire(26);
  const TILE = 4000; // two by two tiles: enough culling without multiplying draw calls
  const wallItems = [];
  const towerItems = [];
  const gateItems = [];
  const iron = kit.material({ color: '#33302e', metalness: 0.6, roughness: 0.5 });
  const banner = kit.material({
    color: '#ffffff',
    side: THREE.DoubleSide,
    map: kit.texture(128, 256, (ctx) => {
      ctx.fillStyle = '#141012';
      ctx.fillRect(0, 0, 128, 256);
      ctx.strokeStyle = ctx.fillStyle = '#a3151a';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      for (const [x, y] of [[30, 70], [64, 48], [98, 70]]) {
        ctx.beginPath();
        ctx.moveTo(64, 140);
        ctx.quadraticCurveTo(x, 120, x, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, 7);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(10, 120);
      ctx.lineTo(64, 140);
      ctx.lineTo(118, 120);
      ctx.lineTo(80, 190);
      ctx.lineTo(64, 225);
      ctx.lineTo(48, 190);
      ctx.closePath();
      ctx.fill();
    }),
  });

  const nearGate = (x, z, r) => gates.some((g) => Math.hypot(x - g.pos[0], z - g.pos[1]) < r);
  const ground = (x, z) => terrain.getHeight(x, z);

  function merlonRing(x, y, z, radius, count, mat) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      kit.add(kit.box, mat, { x: x + Math.cos(a) * radius, y, z: z + Math.sin(a) * radius, sx: 1.6, sy: 2, sz: 1.2, ry: -a + Math.PI / 2, tile: TILE });
    }
  }

  function tower(x, z) {
    const g = ground(x, z);
    const h = towerHeight + random.range(-2, 3);
    kit.add(shaft, towerStone, { x, y: g - 5, z, sx: 14, sy: h + 5, sz: 14, tile: TILE });
    kit.add(batter, towerStone, { x, y: g - 5, z, sx: 17, sy: 10, sz: 17, tile: TILE });
    kit.add(shaft, trim, { x, y: g + h - 3.5, z, sx: 16.4, sy: 4, sz: 16.4, tile: TILE });
    merlonRing(x, g + h + 0.5, z, 7.6, 14, trim);
    const roofed = random() < 0.45;
    if (roofed) kit.add(cap, roof, { x, y: g + h + 0.5, z, sx: 13, sy: 10, sz: 13, tile: TILE });
    const slits = [];
    towerItems.push({ x, z, g, h, roofed, slits });
    for (let level = 9; level < h - 6; level += 8) {
      const a = random() * Math.PI * 2;
      for (const da of [0, 1.6, 3.1, 4.7]) {
        slits.push([a + da, level]);
        kit.add(kit.box, dark, { x: x + Math.cos(a + da) * 6.95, y: g + level, z: z + Math.sin(a + da) * 6.95, sx: 0.5, sy: 2.2, sz: 0.3, ry: -(a + da) + Math.PI / 2, tile: TILE, shadow: false });
      }
    }
  }

  for (const line of segments) {
    walk(line, 10, ({ x, z, dx, dz, length, ry }) => {
      if (nearGate(x, z, 21)) return;
      const g = ground(x, z);
      // Which side of this stretch faces the countryside.
      const outer = insidePolygon(segments[0], x - dz * 8, z + dx * 8) ? -1 : 1;
      wallItems.push({ x, z, dx, dz, length, ry, g, outer });
      kit.add(kit.box, stone, { x, y: g - 6, z, sx: length + 0.6, sy: height + 6, sz: thickness, ry, tile: TILE });
      kit.add(kit.box, trim, { x, y: g + height, z, sx: length + 0.6, sy: 0.7, sz: thickness + 1.4, ry, tile: TILE });
      for (const side of [-1, 1]) {
        for (const o of [-length / 4, length / 4]) {
          kit.add(kit.box, trim, { x: x + dx * o - dz * side * (thickness / 2 + 0.2), y: g + height + 0.7, z: z + dz * o + dx * side * (thickness / 2 + 0.2), sx: length / 4, sy: 1.6, sz: 0.8, ry, tile: TILE });
        }
      }
    });

    let since = spacing;
    for (let i = 0; i < line.length; i++) {
      const [x, z] = line[i];
      if (!nearGate(x, z, 45)) tower(x, z);
      if (i === line.length - 1) break;
      const [bx, bz] = line[i + 1];
      const length = Math.hypot(bx - x, bz - z);
      const count = Math.round(length / spacing);
      for (let k = 1; k < count; k++) {
        const px = x + ((bx - x) * k) / count;
        const pz = z + ((bz - z) * k) / count;
        if (!nearGate(px, pz, 45)) tower(px, pz);
      }
    }
  }

  // Gate parts go through kit.add, so all seven gatehouses share one draw call per geometry and material.
  const shape = new THREE.Shape();
  shape.moveTo(-9, 0).lineTo(-5, 0).lineTo(-5, 7).absarc(0, 7, 5, Math.PI, 0, true).lineTo(5, 0).lineTo(9, 0).lineTo(9, 28).lineTo(-9, 28).closePath();
  const middle = kit.own(new THREE.ExtrudeGeometry(shape, { depth: 16, bevelEnabled: false }));
  middle.translate(0, 0, -8);
  const uv = middle.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / 18, uv.getY(k) / 28);
  const wedge = kit.own(new THREE.BoxGeometry(1, 1, 1));

  // Door leaves move, so they get their own instanced mesh that update() rewrites.
  const leaves = [];
  const ring = segments[0];
  for (const gate of gates) {
    const i = ring.findIndex((p) => p[0] === gate.pos[0] && p[1] === gate.pos[1]);
    const prev = ring[Math.max(0, i - 1)];
    const next = ring[Math.min(ring.length - 1, i + 1)];
    const [x, z] = gate.pos;
    const y = ground(x, z);
    const ry = -Math.atan2(next[1] - prev[1], next[0] - prev[0]);
    const cos = Math.cos(ry);
    const sin = Math.sin(ry);
    const world = (px, py, pz) => ({ x: x + px * cos + pz * sin, y: y + py, z: z - px * sin + pz * cos });
    const part = (geometry, mat, px, py, pz, sx, sy, sz) => kit.add(geometry, mat, { ...world(px, py, pz), sx, sy, sz, ry });

    part(middle, stone, 0, 0, 0, 1, 1, 1);
    for (const side of [-1, 1]) {
      part(kit.box, towerStone, side * 15.5, -5, 0, 13, 39, 21);
      part(kit.box, trim, side * 15.5, 34, 0, 15, 2.5, 23);
      for (let k = -1; k <= 1; k++) {
        for (const f of [-1, 1]) part(kit.box, trim, side * 15.5 + k * 5, 36.5, f * 10.7, 2.6, 2, 1.4);
      }
      for (const f of [-1, 1]) {
        part(kit.box, dark, side * 15.5, 20, f * 10.6, 1.2, 4, 0.3);
        part(kit.box, banner, side * 15.5, 6, f * 10.9, 5, 11, 0.15);
      }
      leaves.push({ hinge: world(side * 5, 0, 6), ry, side });
    }
    for (let k = -4.5; k <= 4.5; k += 1.5) {
      part(kit.box, iron, k, gatesOpen ? 8.6 : 0, -6, 0.3, 12, 0.3);
      part(kit.cone, iron, k, gatesOpen ? 8.6 : 0, -6, 0.42, -0.9, 0.42);
    }
    for (let v = 1; v < 12; v += 1.8) part(kit.box, iron, 0, (gatesOpen ? 8.6 : 0) + v, -6, 9.6, 0.25, 0.25);
    // Ring of wedge stones round the passage, on both faces.
    for (const f of [-1, 1]) {
      for (let k = 0; k <= 12; k++) {
        const a = (k / 12) * Math.PI;
        const key = k === 6 ? 1.25 : 1;
        const at = world(Math.cos(a) * 5.7, 7 + Math.sin(a) * 5.7, f * 8.1);
        kit.add(wedge, trim, { ...at, sx: 1.4 * key, sy: 1.45 * key, sz: 0.7 * key, ry, rz: a - Math.PI / 2 });
      }
      for (const side of [-1, 1]) for (let v = 0; v < 7; v += 1.4) part(kit.box, trim, side * 5.6, v, f * 8.1, v % 2.8 ? 1.1 : 1.6, 1.3, 0.6);
      part(kit.box, trim, 0, 15.5, f * 8.1, 17, 0.7, 0.8);
      for (let k = -8; k <= 8; k += 1.6) part(kit.box, trim, k, 26.4, f * 8.2, 0.7, 1.6, 1.3);
      for (const side of [-1, 1]) {
        for (let k = -5.6; k <= 5.6; k += 1.4) part(kit.box, trim, side * 15.5 + k, 32.6, f * 10.8, 0.6, 1.5, 1.2);
        for (const v of [11.5, 23]) part(kit.box, trim, side * 15.5, v, f * 10.5, 13.4, 0.6, 0.7);
        part(kit.box, trim, side * 15.5, -5, f * 10.4, 14, 7.5, 1.4);
      }
    }
    gateItems.push({ x, y, z, world, ry });
    part(kit.box, trim, 0, 28, 0, 18, 1.5, 17);
    for (let k = -6; k <= 6; k += 4) for (const f of [-1, 1]) part(kit.box, trim, k, 29.5, f * 8, 2, 2, 1.2);
  }

  // One leaf, 5 x 11 m: boards, iron straps with studs, a ring.
  const straps = [];
  for (const v of [1.6, 5.2, 8.8]) {
    for (const f of [-1, 1]) {
      straps.push({ geometry: kit.box, y: v, z: f * 0.33, sx: 4.7, sy: 0.45, sz: 0.1, color: '#2b2826' });
      for (let k = -2; k <= 2; k += 0.8) straps.push({ geometry: kit.box, x: k, y: v + 0.13, z: f * 0.42, sx: 0.18, sy: 0.18, sz: 0.12, color: '#4a4643' });
    }
  }
  const leaf = kit.merge([{ geometry: kit.box, sx: 5, sy: 11, sz: 0.6, color: '#6b4a30' }, ...straps]);
  const doors = new THREE.InstancedMesh(leaf, wood, leaves.length);
  doors.castShadow = doors.receiveShadow = true;
  kit.group.add(doors);
  const dummy = new THREE.Object3D();

  let open = gatesOpen;
  let amount = open ? 1 : 0;
  const swing = () => {
    leaves.forEach(({ hinge, ry, side }, i) => {
      const angle = ry - side * amount * 1.75;
      dummy.position.set(hinge.x - side * 2.5 * Math.cos(angle), hinge.y, hinge.z + side * 2.5 * Math.sin(angle));
      dummy.rotation.y = angle;
      dummy.updateMatrix();
      doors.setMatrixAt(i, dummy.matrix);
    });
    doors.instanceMatrix.needsUpdate = true;
    doors.computeBoundingSphere();
  };
  swing();

  const detail = createWallDetail(THREE, kit, { walls: wallItems, towers: towerItems, gates: gateItems, height, thickness, terrain, quality, seed });

  return kit.finish({
    update(dt, { camera } = {}) {
      detail.update(camera);
      const target = open ? 1 : 0;
      if (amount === target) return;
      amount = THREE.MathUtils.clamp(amount + Math.sign(target - amount) * dt * 0.4, 0, 1);
      swing();
    },
    setGatesOpen: (value) => (open = value),
  });
}
