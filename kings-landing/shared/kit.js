// Small helpers shared by the world modules. THREE is always passed in.

export function createRandom(seed) {
  let a = seed >>> 0;
  const random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  random.range = (lo, hi) => lo + random() * (hi - lo);
  random.pick = (list) => list[Math.floor(random() * list.length)];
  return random;
}

export function insidePolygon(points, x, z) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, zi] = points[i];
    const [xj, zj] = points[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// Walks a polyline in steps of at most `step`, giving the position and direction of every piece.
export function walk(points, step, visit) {
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1];
    const [bx, bz] = points[i];
    const length = Math.hypot(bx - ax, bz - az);
    const pieces = Math.max(1, Math.ceil(length / step));
    const dx = (bx - ax) / length;
    const dz = (bz - az) / length;
    for (let p = 0; p < pieces; p++) {
      const t = (p + 0.5) / pieces;
      visit({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx, dz, length: length / pieces, ry: -Math.atan2(dz, dx) });
    }
  }
}

export function createKit(THREE, id) {
  const group = new THREE.Group();
  group.name = id;
  const owned = new Set();
  const own = (resource) => (owned.add(resource), resource);
  const batches = new Map();
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  const box = own(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  const cylinder = own(new THREE.CylinderGeometry(0.5, 0.5, 1, 14).translate(0, 0.5, 0));
  const cone = own(new THREE.ConeGeometry(0.5, 1, 14).translate(0, 0.5, 0));
  const pyramid = own(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0));

  function texture(width, height, draw, repeat = [1, 1]) {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d'), width, height);
    const map = own(new THREE.CanvasTexture(canvas));
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(...repeat);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  }

  // Relief from a painted texture: its brightness is read as height.
  function normalMap(map, strength = 2) {
    if (!map) return null;
    const { width: w, height: h } = map.image;
    const source = map.image.getContext('2d').getImageData(0, 0, w, h).data;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const out = ctx.createImageData(w, h);
    const at = (x, y) => source[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (at(x - 1, y) - at(x + 1, y)) * strength;
        // Canvas rows run downwards, texture v runs upwards.
        const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
        const length = Math.hypot(dx, dy, 1);
        out.data.set([128 + (127 * dx) / length, 128 + (127 * dy) / length, 128 + 127 / length, 255], (y * w + x) * 4);
      }
    }
    ctx.putImageData(out, 0, 0);
    const result = own(new THREE.CanvasTexture(canvas));
    result.wrapS = result.wrapT = THREE.RepeatWrapping;
    result.repeat.copy(map.repeat);
    result.anisotropy = 8;
    return result;
  }

  function material(params) {
    const clean = Object.fromEntries(Object.entries({ roughness: 0.95, ...params }).filter(([, v]) => v !== null));
    return own(new THREE.MeshStandardMaterial(clean));
  }

  // Near-white block pattern, meant to be tinted by the material or instance color.
  function blocks(rows, columns, repeat) {
    return texture(256, 256, (ctx, w, h) => {
      const random = createRandom(rows * 31 + columns);
      ctx.fillStyle = '#8d8880';
      ctx.fillRect(0, 0, w, h);
      for (let r = 0; r < rows; r++) {
        for (let c = -1; c < columns; c++) {
          const v = Math.floor(random.range(200, 250));
          ctx.fillStyle = `rgb(${v},${v - 3},${v - 9})`;
          ctx.fillRect((c + (r % 2) / 2) * (w / columns) + 1, r * (h / rows) + 1, w / columns - 2, h / rows - 2);
        }
      }
    }, repeat);
  }

  function add(geometry, mat, { x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, color, tile = 0, shadow = true }) {
    const cell = tile ? `${Math.floor(x / tile)},${Math.floor(z / tile)}` : '';
    const key = `${geometry.uuid}|${mat.uuid}|${cell}|${shadow}`;
    let batch = batches.get(key);
    if (!batch) batches.set(key, (batch = { geometry, mat, shadow, items: [] }));
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz, 'YXZ');
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    batch.items.push({ matrix: dummy.matrix.clone(), color });
  }

  function flush(parent = group) {
    const meshes = [];
    for (const { geometry, mat, items, shadow } of batches.values()) {
      const mesh = new THREE.InstancedMesh(geometry, mat, items.length);
      items.forEach((item, i) => {
        mesh.setMatrixAt(i, item.matrix);
        if (item.color !== undefined) mesh.setColorAt(i, tint.set(item.color));
      });
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      parent.add(mesh);
      meshes.push(mesh);
    }
    batches.clear();
    return meshes;
  }

  function mesh(geometry, mat, x = 0, y = 0, z = 0, parent = group) {
    const m = new THREE.Mesh(own(geometry), mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function finish({ update = () => {}, anchors = {}, ...extra } = {}) {
    flush();
    for (const anchor of Object.values(anchors)) group.add(anchor);
    return {
      group,
      update,
      anchors,
      ...extra,
      getStats() {
        let triangleCount = 0;
        let drawCalls = 0;
        group.traverse((o) => {
          if (!o.isMesh) return;
          const g = o.geometry;
          triangleCount += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1);
          drawCalls++;
        });
        return { id, triangleCount: Math.round(triangleCount), drawCalls };
      },
      dispose() {
        group.traverse((o) => {
          if (o.isInstancedMesh) o.dispose();
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose();
        });
        owned.forEach((resource) => resource.dispose());
        group.removeFromParent();
      },
    };
  }

  function anchor(layout, anchorId) {
    const data = layout.dragon_anchors.find((a) => a.id === anchorId);
    const object = new THREE.Object3D();
    object.name = anchorId;
    object.position.fromArray(data.pos);
    return object;
  }

  return { group, own, texture, normalMap, material, blocks, add, flush, mesh, finish, anchor, box, cylinder, cone, pyramid };
}
