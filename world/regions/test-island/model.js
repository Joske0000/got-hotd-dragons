import { createKit, createRandom } from '../../../kings-landing/shared/kit.js';

export function createModule(THREE, { layout, terrain, seed = 7 } = {}) {
  const kit = createKit(THREE, 'test-island');
  const random = createRandom(seed);
  const color = (name) => new THREE.Color(layout.palette[name]);

  const size = layout.radius * 2.2;
  const ground = new THREE.PlaneGeometry(size, size, 140, 140).rotateX(-Math.PI / 2);
  const position = ground.attributes.position;
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const h = terrain.getHeight(x, z);
    position.setY(i, h);
    const slope = Math.hypot(terrain.getHeight(x + 8, z) - h, terrain.getHeight(x, z + 8) - h) / 8;
    const c = color(slope > 0.45 || h < 6 ? 'rock' : 'grass');
    colors.push(c.r, c.g, c.b);
  }
  ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  kit.mesh(ground, kit.material({ vertexColors: true }));

  const stone = kit.material({ color: layout.palette.stone, map: kit.blocks(10, 6) });
  const roof = kit.material({ color: layout.palette.roof });
  // A ring of watch towers round the summit, leaving the middle free for a dragon.
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const x = Math.cos(a) * 150;
    const z = Math.sin(a) * 150;
    const y = terrain.getHeight(x, z) - 4;
    const height = random.range(30, 55);
    kit.add(kit.cylinder, stone, { x, y, z, sx: 18, sy: height, sz: 18 });
    kit.add(kit.cone, roof, { x, y: y + height, z, sx: 23, sy: 20, sz: 23 });
  }

  const leaves = kit.material({ color: layout.palette.tree });
  for (let i = 0; i < 900; i++) {
    const a = random() * Math.PI * 2;
    const r = random.range(190, layout.radius);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = terrain.getHeight(x, z);
    if (y < 5) continue;
    const s = random.range(7, 15);
    kit.add(kit.cone, leaves, { x, y: y - 1, z, sx: s * 0.6, sy: s, sz: s * 0.6 });
  }

  return kit.finish();
}
