import { createKit, createRandom, walk } from '../shared/kit.js';

export function createModule(THREE, { layout, terrain, gatesOpen = true, seed = 129 } = {}) {
  const kit = createKit(THREE, 'city-walls');
  const random = createRandom(seed);
  const { height, thickness, tower_height: towerHeight, tower_spacing: spacing, segments, gates } = layout.walls;

  const stone = kit.material({ color: '#9a8c76', map: kit.blocks(16, 6) });
  const trim = kit.material({ color: '#a89a83', map: kit.blocks(2, 8) });
  const towerStone = kit.material({ color: '#958771', map: kit.blocks(20, 12) });
  const roof = kit.material({ color: layout.palette.roof_dark });
  const dark = kit.material({ color: '#1d1712' });
  const wood = kit.material({ color: '#4a3423' });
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
      kit.add(kit.box, mat, { x: x + Math.cos(a) * radius, y, z: z + Math.sin(a) * radius, sx: 1.6, sy: 2, sz: 1.2, ry: -a + Math.PI / 2, tile: 2000 });
    }
  }

  function tower(x, z) {
    const g = ground(x, z);
    const h = towerHeight + random.range(-2, 3);
    kit.add(kit.cylinder, towerStone, { x, y: g - 5, z, sx: 14, sy: h + 5, sz: 14, tile: 2000 });
    kit.add(kit.cylinder, towerStone, { x, y: g - 5, z, sx: 16.5, sy: 9, sz: 16.5, tile: 2000 });
    kit.add(kit.cylinder, trim, { x, y: g + h - 3.5, z, sx: 16.4, sy: 4, sz: 16.4, tile: 2000 });
    merlonRing(x, g + h + 0.5, z, 7.6, 14, trim);
    if (random() < 0.45) kit.add(kit.cone, roof, { x, y: g + h + 0.5, z, sx: 12, sy: 9, sz: 12, tile: 2000 });
    for (let level = 9; level < h - 6; level += 8) {
      const a = random() * Math.PI * 2;
      for (const da of [0, 1.6, 3.1, 4.7]) {
        kit.add(kit.box, dark, { x: x + Math.cos(a + da) * 6.95, y: g + level, z: z + Math.sin(a + da) * 6.95, sx: 0.5, sy: 2.2, sz: 0.3, ry: -(a + da) + Math.PI / 2, tile: 2000, shadow: false });
      }
    }
  }

  for (const line of segments) {
    walk(line, 10, ({ x, z, dx, dz, length, ry }) => {
      if (nearGate(x, z, 21)) return;
      const g = ground(x, z);
      kit.add(kit.box, stone, { x, y: g - 6, z, sx: length + 0.6, sy: height + 6, sz: thickness, ry, tile: 2000 });
      kit.add(kit.box, trim, { x, y: g + height, z, sx: length + 0.6, sy: 0.7, sz: thickness + 1.4, ry, tile: 2000 });
      for (const side of [-1, 1]) {
        for (const o of [-length / 4, length / 4]) {
          kit.add(kit.box, trim, { x: x + dx * o - dz * side * (thickness / 2 + 0.2), y: g + height + 0.7, z: z + dz * o + dx * side * (thickness / 2 + 0.2), sx: length / 4, sy: 1.6, sz: 0.8, ry, tile: 2000 });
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
    for (let k = -4; k <= 4; k += 2) part(kit.box, iron, k, gatesOpen ? 10 : 0, -6, 0.35, 12, 0.35);
    part(kit.box, trim, 0, 28, 0, 18, 1.5, 17);
    for (let k = -6; k <= 6; k += 4) for (const f of [-1, 1]) part(kit.box, trim, k, 29.5, f * 8, 2, 2, 1.2);
  }

  const doors = new THREE.InstancedMesh(kit.box, wood, leaves.length);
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
      dummy.scale.set(5, 11, 0.6);
      dummy.updateMatrix();
      doors.setMatrixAt(i, dummy.matrix);
    });
    doors.instanceMatrix.needsUpdate = true;
    doors.computeBoundingSphere();
  };
  swing();

  return kit.finish({
    update(dt) {
      const target = open ? 1 : 0;
      if (amount === target) return;
      amount = THREE.MathUtils.clamp(amount + Math.sign(target - amount) * dt * 0.4, 0, 1);
      swing();
    },
    setGatesOpen: (value) => (open = value),
  });
}
