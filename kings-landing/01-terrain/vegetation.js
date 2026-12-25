// Trees, grass and shrubs. Far trees are cheap blobs; near the camera they are swapped for trees with a
// trunk, limbs and hundreds of leaves, and the ground gets grass tufts and bushes.
import { createRandom, insidePolygon } from '../shared/kit.js';

export function createVegetation(THREE, kit, { layout, terrain, quality, seed, colorAt }) {
  const random = createRandom(seed + 5);
  const ring = layout.walls.segments[0];
  const tourney = layout.landmarks.tourney_grounds;
  const treeRadius = { low: 150, medium: 260, high: 380 }[quality] ?? 260;
  const grassRadius = { low: 45, medium: 75, high: 110 }[quality] ?? 75;
  const spacing = 1.5;

  function open(x, z) {
    if (insidePolygon(ring, x, z) || terrain.isWater(x, z) || terrain.getHeight(x, z) < 5) return false;
    if (Math.abs(x - tourney.center[0]) < 150 && Math.abs(z - tourney.center[1]) < 100) return false;
    return !(Math.abs(x - 1350) < 260 && Math.abs(z - 800) < 210);
  }

  // ---------- Where the trees stand ----------
  const trees = [];
  const [x0, x1] = layout.world_bounds.x;
  const [z0, z1] = layout.world_bounds.z;
  for (let grove = 0; grove < 750; grove++) {
    const gx = random.range(x0 - 800, x1 + 800);
    const gz = random.range(z0 - 800, z1 + 800);
    // Each grove is mostly one kind.
    const kind = random() < 0.55 ? 0 : random() < 0.6 ? 1 : 2;
    for (let t = random.range(4, 22); t > 0; t--) {
      const x = gx + random.range(-45, 45);
      const z = gz + random.range(-45, 45);
      if (!open(x, z)) continue;
      if (layout.walls.gates.some((g) => Math.hypot(x - g.pos[0], z - g.pos[1]) < 150) || ring.some((p) => Math.hypot(x - p[0], z - p[1]) < 60)) continue;
      trees.push({ x, y: terrain.getHeight(x, z) - 0.3, z, kind: random() < 0.85 ? kind : 0, size: random.range(0.75, 1.35), ry: random() * 6.28, tint: random.range(0.8, 1.15) });
    }
  }

  // ---------- Far trees ----------
  const tileSize = 3000;
  const blob = (kind) => {
    const g = new THREE.IcosahedronGeometry(1, 0);
    if (kind === 0) g.scale(3.6, 3.2, 3.6).translate(0, 5.2, 0);
    else if (kind === 1) g.scale(1.3, 5.2, 1.3).translate(0, 5.2, 0);
    else g.scale(3.4, 2.2, 3.4).translate(0, 7.4, 0);
    return kit.own(g);
  };
  const farShapes = [blob(0), blob(1), blob(2)];
  const farMaterial = kit.material({ color: 0xffffff, flatShading: true });
  const greens = ['#4f5f2c', '#2f4a2b', '#43552f'].map((c) => new THREE.Color(c));
  const tiles = new Map();
  for (const tree of trees) {
    const key = `${tree.kind}|${Math.floor(tree.x / tileSize)},${Math.floor(tree.z / tileSize)}`;
    if (!tiles.has(key)) tiles.set(key, []);
    tiles.get(key).push(tree);
  }
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const place = (x, y, z, ry, scale) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    return dummy.matrix;
  };
  for (const list of tiles.values()) {
    const mesh = new THREE.InstancedMesh(farShapes[list[0].kind], farMaterial, list.length);
    list.forEach((tree, i) => {
      mesh.setMatrixAt(i, place(tree.x, tree.y, tree.z, tree.ry, tree.size));
      mesh.setColorAt(i, tint.copy(greens[tree.kind]).multiplyScalar(tree.tint));
      tree.far = [mesh, i];
    });
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    kit.group.add(mesh);
  }

  // ---------- Near trees ----------
  // A spray of leaves (or needles) with a transparent background.
  const spray = (needles, seedValue) =>
    kit.texture(256, 256, (ctx, w, h) => {
      const r = createRandom(seedValue);
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < (needles ? 900 : 260); i++) {
        const a = r() * 6.28;
        const d = Math.sqrt(r()) * w * 0.44;
        const v = Math.floor(r.range(120, 255));
        ctx.save();
        ctx.translate(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d);
        ctx.rotate(r() * 6.28);
        ctx.fillStyle = `rgb(${Math.floor(v * 0.86)},${v},${Math.floor(v * 0.62)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, needles ? 9 : 12, needles ? 1.7 : 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });
  const leafMaterial = (needles, seedValue) => {
    const map = spray(needles, seedValue);
    return kit.material({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.85, ...(map && { map, alphaTest: 0.45 }) });
  };

  const up = new THREE.Vector3(0, 1, 0);
  function merge(build) {
    const data = { position: [], normal: [], uv: [] };
    build((geometry, matrix, normalFrom) => {
      const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
      g.applyMatrix4(matrix);
      const p = g.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        data.position.push(v.x, v.y, v.z);
        // Leaves take the normal of the whole crown, so it shades as one rounded mass.
        const n = normalFrom ? v.clone().sub(normalFrom).normalize() : new THREE.Vector3().fromBufferAttribute(g.attributes.normal, i);
        data.normal.push(n.x, n.y, n.z);
        data.uv.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i));
      }
      g.dispose();
    });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(data.position, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(data.normal, 3));
    out.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
    return kit.own(out);
  }
  const trunk = new THREE.CylinderGeometry(0.55, 1, 1, 8, 1, true).translate(0, 0.5, 0);
  const card = new THREE.PlaneGeometry(1, 1);
  const limb = (add, from, to, radius) => {
    const way = to.clone().sub(from);
    const q = new THREE.Quaternion().setFromUnitVectors(up, way.clone().normalize());
    add(trunk, new THREE.Matrix4().compose(from, q, new THREE.Vector3(radius, way.length(), radius)));
  };
  const leaf = (add, at, size, centre, r) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r.range(-1.2, 1.2), r() * 6.28, r.range(-1.2, 1.2)));
    add(card, new THREE.Matrix4().compose(at, q, new THREE.Vector3(size, size, size)), centre);
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const inBall = (r, cx, cy, cz, rx, ry, rz) => {
    for (;;) {
      const x = r.range(-1, 1), y = r.range(-1, 1), z = r.range(-1, 1);
      if (x * x + y * y + z * z <= 1) return V(cx + x * rx, cy + y * ry, cz + z * rz);
    }
  };

  // Broadleaf, cypress, umbrella pine: the same heights as their far blobs.
  const shapes = [0, 1, 2].map((kind) => {
    const r = createRandom(31 + kind);
    const wood = merge((add) => {
      if (kind === 1) return limb(add, V(0, 0, 0), V(0, 8, 0), 0.28);
      const fork = V(0.2, kind === 0 ? 2.8 : 5.2, 0);
      limb(add, V(0, 0, 0), fork, kind === 0 ? 0.45 : 0.38);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.28 + r.range(-0.3, 0.3);
        const reach = r.range(1.6, 2.6);
        const end = V(Math.cos(a) * reach, kind === 0 ? r.range(4.6, 6.6) : r.range(6.8, 7.6), Math.sin(a) * reach);
        limb(add, fork, end, 0.17);
        limb(add, end, end.clone().add(V(Math.cos(a) * 0.7, 0.9, Math.sin(a) * 0.7)), 0.07);
      }
    });
    const crown = merge((add) => {
      if (kind === 1) {
        for (let i = 0; i < 230; i++) {
          const t = r();
          const wide = 1.25 * Math.sin(Math.PI * (0.12 + t * 0.88)) + 0.12;
          const a = r() * 6.28;
          const d = Math.sqrt(r.range(0.25, 1)) * wide;
          leaf(add, V(Math.cos(a) * d, 0.9 + t * 9.6, Math.sin(a) * d), r.range(0.8, 1.3), V(0, 0.9 + t * 9.6, 0), r);
        }
        return;
      }
      const [cy, rx, ry, count, size] = kind === 0 ? [5.6, 3.5, 2.9, 260, 1.5] : [7.8, 3.8, 1.2, 210, 1.45];
      const centre = V(0, cy - (kind === 0 ? 1 : 1.6), 0);
      for (let i = 0; i < count; i++) leaf(add, inBall(r, 0, cy, 0, rx, ry, rx), r.range(size * 0.75, size * 1.15), centre, r);
    });
    return { wood, crown };
  });

  const bark = kit.material({ color: '#4c3b2b' });
  const leafKinds = [leafMaterial(false, 5), leafMaterial(true, 9), leafMaterial(true, 13)];
  function pool(geometry, material, capacity, shadow) {
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);
    mesh.setColorAt(0, tint.set('#ffffff'));
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    kit.group.add(mesh);
    return mesh;
  }
  const near = shapes.map((shape, kind) => ({ wood: pool(shape.wood, bark, 260, true), crown: pool(shape.crown, leafKinds[kind], 260, true) }));
  const leafTints = ['#8fa44e', '#55764a', '#77915a'].map((c) => new THREE.Color(c));

  // ---------- Grass and bushes ----------
  const blade = (() => {
    const r = createRandom(77);
    const position = [];
    const color = [];
    for (let i = 0; i < 11; i++) {
      const a = r() * 6.28, d = r() * 0.38, lean = r.range(0.1, 0.35), height = r.range(0.28, 0.62), width = r.range(0.018, 0.034);
      const bx = Math.cos(a) * d, bz = Math.sin(a) * d;
      const sx = -Math.sin(a) * width, sz = Math.cos(a) * width;
      const mid = [bx + Math.cos(a) * lean * 0.4, height * 0.65, bz + Math.sin(a) * lean * 0.4];
      const tip = [bx + Math.cos(a) * lean, height, bz + Math.sin(a) * lean];
      const p = [[bx - sx, 0, bz - sz], [bx + sx, 0, bz + sz], [mid[0] + sx * 0.6, mid[1], mid[2] + sz * 0.6], [mid[0] - sx * 0.6, mid[1], mid[2] - sz * 0.6], tip];
      for (const k of [0, 1, 2, 0, 2, 3, 3, 2, 4]) {
        position.push(...p[k]);
        const shade = 0.45 + (p[k][1] / 0.62) * 0.75;
        color.push(shade, shade, shade);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    // All blades point their normal up, so the field is lit like the ground under it.
    g.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    return kit.own(g);
  })();
  const wind = { value: 0 };
  const grassMaterial = kit.material({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
  grassMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = wind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float windTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float gust = sin(windTime * 1.7 + instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.09) + 0.4 * sin(windTime * 4.1 + instanceMatrix[3].x);
        transformed.xz += vec2(0.09, 0.05) * gust * position.y * position.y * 2.0;`
      );
    // Both sides of a blade keep the upward normal.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  const capacity = Math.ceil((Math.PI * grassRadius * grassRadius) / (spacing * spacing));
  const grass = pool(blade, grassMaterial, capacity, false);
  const bushes = pool(shapes[0].crown.clone().translate(0, -5.6, 0).scale(0.26, 0.22, 0.26).translate(0, 0.45, 0), leafKinds[0], 500, true);
  kit.own(bushes.geometry);

  const hash = (a, b, k) => {
    const v = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const ground = new THREE.Color();
  function sow(cx, cz) {
    let tufts = 0;
    let shrubs = 0;
    const n = Math.ceil(grassRadius / spacing);
    const ix = Math.round(cx / spacing);
    const iz = Math.round(cz / spacing);
    for (let i = ix - n; i <= ix + n; i++) {
      for (let j = iz - n; j <= iz + n; j++) {
        // Positions are fixed in the world, so tufts do not jump when the camera moves.
        const x = (i + hash(i, j, 1) - 0.5) * spacing;
        const z = (j + hash(i, j, 2) - 0.5) * spacing;
        const distance = Math.hypot(x - cx, z - cz);
        if (distance > grassRadius || !open(x, z)) continue;
        const h = terrain.getHeight(x, z);
        const slope = Math.hypot(terrain.getHeight(x + 2, z) - h, terrain.getHeight(x, z + 2) - h) / 2;
        if (slope > 0.45) continue;
        const fade = Math.min(1, (grassRadius - distance) / (grassRadius * 0.25));
        colorAt(x, z, h, slope, ground);
        if (shrubs < 500 && hash(i, j, 3) < 0.006) {
          bushes.setMatrixAt(shrubs, place(x, h - 0.2, z, hash(i, j, 4) * 6.28, (0.6 + hash(i, j, 5)) * fade));
          bushes.setColorAt(shrubs++, tint.copy(leafTints[0]).multiplyScalar(0.7 + hash(i, j, 6) * 0.5));
        }
        if (tufts >= capacity) continue;
        grass.setMatrixAt(tufts, place(x, h - 0.03, z, hash(i, j, 7) * 6.28, (0.7 + hash(i, j, 8) * 0.8) * fade));
        grass.setColorAt(tufts++, ground.multiplyScalar(1.05 + hash(i, j, 9) * 0.45));
      }
    }
    grass.count = tufts;
    bushes.count = shrubs;
    for (const mesh of [grass, bushes]) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }

  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  let swapped = [];
  function grow(cx, cz) {
    for (const tree of swapped) tree.far[0].setMatrixAt(tree.far[1], place(tree.x, tree.y, tree.z, tree.ry, tree.size));
    const changed = new Set(swapped.map((tree) => tree.far[0]));
    swapped = [];
    const counts = [0, 0, 0];
    for (const tree of trees) {
      if (Math.abs(tree.x - cx) > treeRadius || Math.abs(tree.z - cz) > treeRadius || Math.hypot(tree.x - cx, tree.z - cz) > treeRadius) continue;
      const i = counts[tree.kind];
      if (i >= 260) continue;
      counts[tree.kind]++;
      const { wood, crown } = near[tree.kind];
      const matrix = place(tree.x, tree.y, tree.z, tree.ry, tree.size);
      wood.setMatrixAt(i, matrix);
      wood.setColorAt(i, tint.set('#ffffff'));
      crown.setMatrixAt(i, matrix);
      crown.setColorAt(i, tint.copy(leafTints[tree.kind]).multiplyScalar(tree.tint));
      tree.far[0].setMatrixAt(tree.far[1], zero);
      changed.add(tree.far[0]);
      swapped.push(tree);
    }
    near.forEach(({ wood, crown }, kind) => {
      for (const mesh of [wood, crown]) {
        mesh.count = counts[kind];
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
      }
    });
    for (const mesh of changed) mesh.instanceMatrix.needsUpdate = true;
  }

  const last = { x: Infinity, z: Infinity, level: -1 };
  const forward = new THREE.Vector3();
  return {
    update(camera, time = 0) {
      wind.value = time;
      if (!camera) return;
      const { x, y, z } = camera.position;
      const above = y - Math.max(0, terrain.getHeight(x, z));
      const level = above < 80 ? 2 : above < 220 ? 1 : 0;
      camera.getWorldDirection(forward).setY(0).normalize();
      const cx = x + forward.x * grassRadius * 0.6;
      const cz = z + forward.z * grassRadius * 0.6;
      if (level === last.level && Math.hypot(cx - last.x, cz - last.z) < 10) return;
      Object.assign(last, { x: cx, z: cz, level });
      if (level === 2) sow(cx, cz);
      else grass.count = bushes.count = 0;
      if (level) grow(x + forward.x * treeRadius * 0.6, z + forward.z * treeRadius * 0.6);
      else grow(1e9, 1e9);
    },
  };
}
