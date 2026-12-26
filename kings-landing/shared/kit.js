// Small helpers shared by the world modules. THREE is always passed in.
import { shade as surface } from './surface.js';
import { windOf } from './wind.js';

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

// Painted surfaces look the same in every module of every place. They are painted once and then stay for good, since
// painting takes longer than anything else a module does.
const shelves = new WeakMap();

/** Paints the surfaces all kits share, one per step, so that no single frame has to wait for all of them. */
export function* paintSurfaces(THREE) {
  const kit = createKit(THREE, 'paint');
  for (const paint of [kit.masonry, kit.roofing, kit.planks, kit.clay]) {
    paint({});
    yield;
  }
  kit.finish().dispose();
}

/** `snow` 0..1 lays snow on everything this kit makes a surface for. */
export function createKit(THREE, id, { snow = 0 } = {}) {
  const shade = (material, effects = {}) => surface(material, { snow: effects.local ? 0 : snow, melt: snow ? windOf(THREE).burnMap : null, ...effects, scorch: effects.scorch ? windOf(THREE).burnMap : null });
  const group = new THREE.Group();
  group.name = id;
  const owned = new Set();
  let lasting = false;
  const own = (resource) => {
    if (!lasting) owned.add(resource);
    return resource;
  };
  if (!shelves.has(THREE)) shelves.set(THREE, new Map());
  const shelf = shelves.get(THREE);
  /** What `make` paints under this name is made once and shared by all kits; it is never thrown away. */
  function painted(name, make) {
    if (shelf.has(name)) return shelf.get(name);
    const before = lasting;
    lasting = true;
    try {
      shelf.set(name, make());
    } finally {
      lasting = before;
    }
    return shelf.get(name);
  }
  const batches = new Map();
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  const box = own(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  // Marks a geometry as round (1) or conical (2), so metric textures wrap around it; see surface.js.
  const wrapped = (geometry, kind) => own(geometry.setAttribute('surf', new THREE.Float32BufferAttribute(new Array(geometry.attributes.position.count).fill(kind), 1)));
  const round = (segments, top = 0.5) => wrapped(new THREE.CylinderGeometry(top, 0.5, 1, segments).translate(0, 0.5, 0), 1);
  const spire = (segments) => wrapped(new THREE.ConeGeometry(0.5, 1, segments, 1, true).translate(0, 0.5, 0), 2);
  const cylinder = round(14);
  const cone = wrapped(new THREE.ConeGeometry(0.5, 1, 14).translate(0, 0.5, 0), 2);
  const pyramid = wrapped(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), 2);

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
    map.userData.painted = lasting;
    return map;
  }

  // Relief from a painted texture: its brightness is read as height.
  function normalMap(map, strength = 2) {
    if (!map) return null;
    const name = `relief ${map.uuid} ${strength}`;
    if (map.userData.painted) return painted(name, () => relief(map, strength));
    return relief(map, strength);
  }
  function relief(map, strength) {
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
        const i = (y * w + x) * 4;
        out.data[i] = 128 + (127 * dx) / length;
        out.data[i + 1] = 128 + (127 * dy) / length;
        out.data[i + 2] = 128 + 127 / length;
        out.data[i + 3] = 255;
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

  // Gable roof (or any prism): ridge along x, unit size, origin at the middle of the eaves.
  const prism = (() => {
    const a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], c = [0.5, 1, 0], d = [-0.5, 1, 0], e = [0.5, 0, -0.5], f = [-0.5, 0, -0.5];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d, e, f, d, e, d, c, b, e, c, f, a, d].flat(), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(36).fill(0), 2));
    g.setAttribute('surf', new THREE.Float32BufferAttribute([...new Array(12).fill(3), ...new Array(6).fill(0)], 1));
    g.computeVertexNormals();
    return own(g);
  })();

  // Joins small parts into one vertex-coloured geometry (use with a material that has vertexColors).
  function merge(parts) {
    const position = [];
    const normal = [];
    const colors = [];
    const v = new THREE.Vector3();
    const normals = new THREE.Matrix3();
    for (const { geometry, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, color = '#ffffff' } of parts) {
      const flat = geometry.index ? geometry.toNonIndexed() : geometry;
      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, rz, 'YXZ');
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      normals.getNormalMatrix(dummy.matrix);
      tint.set(color);
      for (let i = 0; i < flat.attributes.position.count; i++) {
        position.push(...v.fromBufferAttribute(flat.attributes.position, i).applyMatrix4(dummy.matrix));
        normal.push(...v.fromBufferAttribute(flat.attributes.normal, i).applyMatrix3(normals).normalize());
        colors.push(tint.r, tint.g, tint.b);
      }
      if (flat !== geometry) flat.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return own(g);
  }

  // Pointed window: a pane and its stone surround. Unit opening x in [-0.5, 0.5], y in [0, 1], facing +z.
  const lancet = () =>
    once('lancet', () => {
      const outline = (path, w, foot, top) => path.moveTo(-w, foot).lineTo(w, foot).lineTo(w, top * 0.72).quadraticCurveTo(w, top * 0.9, 0, top).quadraticCurveTo(-w, top * 0.9, -w, top * 0.72).closePath();
      const flat = outline(new THREE.Shape(), 0.5, 0, 1);
      const ring = outline(new THREE.Shape(), 0.72, -0.05, 1.12);
      ring.holes.push(outline(new THREE.Path(), 0.46, 0.02, 0.98));
      const extrude = (shape) => new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 3 });
      return {
        pane: own(extrude(flat)),
        frame: merge([
          { geometry: extrude(ring) },
          { geometry: box, y: -0.09, z: 0.7, sx: 1.7, sy: 0.05, sz: 1.5 },
          { geometry: box, z: 0.35, sx: 0.08, sy: 0.94, sz: 0.5 },
          { geometry: box, y: 0.45, z: 0.35, sx: 0.94, sy: 0.03, sz: 0.5 },
        ]),
      };
    });

  // ---------- Surfaces in real metres, with relief ----------
  function speckle(ctx, w, h, random, count, strength) {
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = random() < 0.6 ? `rgba(50,42,34,${random.range(0.03, strength)})` : `rgba(255,250,238,${random.range(0.03, strength)})`;
      ctx.fillRect(random() * w, random() * h, random.range(1, 5), random.range(1, 4));
    }
  }
  const made = {};
  const once = (key, make) => (key in made ? made[key] : (made[key] = make()));
  function surfaced(params, map, strength, effects) {
    return shade(material({ ...params, map, normalMap: normalMap(map, strength) }), effects);
  }

  // Dressed stone laid in courses; `course` is the height of one course in metres.
  function masonry(params, { course = 0.6, weather = 0.8, moss = null, scorch = false } = {}) {
    const map = painted('ashlar', () =>
      texture(1024, 1024, (ctx, w, h) => {
        const random = createRandom(97);
        ctx.fillStyle = '#6f695f';
        ctx.fillRect(0, 0, w, h);
        const rows = 16;
        const rh = h / rows;
        for (let row = 0; row < rows; row++) {
          const start = random() * w;
          for (let x = 0; x < w - 1; ) {
            let bw = random.range(0.9, 2.4) * rh;
            if (w - x - bw < rh * 0.9) bw = w - x;
            const v = Math.floor(random.range(188, 246));
            // Drawn twice so a block that runs over the edge continues on the other side.
            for (const left of [start + x, start + x - w]) {
              const rect = [left + 2.5, row * rh + 2.5, bw - 5, rh - 5];
              ctx.fillStyle = `rgb(${v - 34},${v - 38},${v - 46})`;
              ctx.beginPath();
              ctx.roundRect(...rect, 7);
              ctx.fill();
              ctx.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
              ctx.beginPath();
              ctx.roundRect(rect[0] + 3, rect[1] + 3, rect[2] - 6, rect[3] - 6, 6);
              ctx.fill();
            }
            x += bw;
          }
        }
        speckle(ctx, w, h, random, 16000, 0.2);
        // Chips and cracks.
        for (let i = 0; i < 120; i++) {
          ctx.strokeStyle = `rgba(60,52,44,${random.range(0.2, 0.5)})`;
          ctx.lineWidth = random.range(1, 2.4);
          let x = random() * w, y = random() * h;
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (let k = 0; k < 4; k++) ctx.lineTo((x += random.range(-14, 14)), (y += random.range(3, 16)));
          ctx.stroke();
        }
      })
    );
    return surfaced(params, map, 2.6, { metric: [course * 16, course * 16], weather, moss, scorch });
  }

  // Overlapping roof slates or clay tiles, 16 rows over `size` metres.
  function roofing(params, { size = 5, weather = 0.8 } = {}) {
    const map = painted('slates', () =>
      texture(512, 512, (ctx, w, h) => {
        const random = createRandom(53);
        const rows = 16;
        const th = h / rows;
        const tw = w / 16;
        for (let row = rows - 1; row >= -1; row--) {
          for (let col = -1; col < 17; col++) {
            const v = Math.floor(createRandom(((row + rows) % rows) * 37 + ((col + 16) % 16)).range(165, 245));
            const x = (col + (row % 2 ? 0.5 : 0)) * tw;
            const fall = ctx.createLinearGradient(0, row * th, 0, (row + 1.2) * th);
            fall.addColorStop(0, `rgb(${v - 95},${v - 97},${v - 100})`);
            fall.addColorStop(0.35, `rgb(${v - 25},${v - 27},${v - 30})`);
            fall.addColorStop(1, `rgb(${v},${v - 2},${v - 5})`);
            ctx.fillStyle = fall;
            ctx.beginPath();
            ctx.roundRect(x + 1, row * th, tw - 2, th * 1.12, [0, 0, 9, 9]);
            ctx.fill();
          }
        }
        speckle(ctx, w, h, random, 4000, 0.16);
      })
    );
    return surfaced(params, map, 2.4, { metric: [size, size], weather });
  }

  // Sawn boards running along the texture's u axis, 12 over `size` metres.
  function planks(params, { size = 3, weather = 0.6, local = false } = {}) {
    const map = painted('planks', () =>
      texture(512, 512, (ctx, w, h) => {
        const random = createRandom(29);
        const boards = 12;
        const bh = h / boards;
        ctx.fillStyle = '#3a332c';
        ctx.fillRect(0, 0, w, h);
        for (let b = 0; b < boards; b++) {
          const v = Math.floor(random.range(170, 245));
          ctx.fillStyle = `rgb(${v},${v - 8},${v - 18})`;
          ctx.fillRect(0, b * bh + 1.5, w, bh - 3);
          for (let i = 0; i < 26; i++) {
            ctx.strokeStyle = `rgba(60,44,30,${random.range(0.08, 0.34)})`;
            ctx.lineWidth = random.range(0.6, 1.8);
            const y = b * bh + random.range(3, bh - 3);
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.bezierCurveTo(w * 0.3, y + random.range(-3, 3), w * 0.6, y + random.range(-3, 3), w, y);
            ctx.stroke();
          }
          const joint = random() * w;
          ctx.fillStyle = '#3a332c';
          ctx.fillRect(joint, b * bh, 3, bh);
          for (const o of [-8, 10]) for (const k of [0.28, 0.72]) ctx.fillRect(joint + o, b * bh + bh * k, 3, 3);
        }
      })
    );
    return surfaced(params, map, 2, { metric: [size, size], weather, local });
  }

  // Walls of mud and straw: smooth, hand rubbed, with cracks where the sun dried them.
  function clay(params, { size = 7, weather = 0.7 } = {}) {
    const map = painted('clay', () =>
      texture(512, 512, (ctx, w, h) => {
        const random = createRandom(71);
        ctx.fillStyle = '#e9e2d6';
        ctx.fillRect(0, 0, w, h);
        // Broad strokes of the hand, drawn again over the edges so that the pattern closes.
        for (let i = 0; i < 900; i++) {
          const [x, y, r, t] = [random() * w, random() * h, random.range(10, 46), random.range(-0.5, 0.5)];
          ctx.strokeStyle = random() < 0.5 ? `rgba(120,98,72,${random.range(0.02, 0.09)})` : `rgba(255,252,244,${random.range(0.03, 0.12)})`;
          ctx.lineWidth = random.range(3, 11);
          for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
            if (x + ox < -60 || x + ox > w + 60 || y + oy < -60 || y + oy > h + 60) continue;
            ctx.beginPath();
            ctx.arc(x + ox, y + oy, r, t + 3.6, t + 5.6);
            ctx.stroke();
          }
        }
        for (let i = 0; i < 1500; i++) {
          // Straw.
          const [x, y, a] = [random() * w, random() * h, random() * 3.1];
          ctx.strokeStyle = random() < 0.6 ? 'rgba(96,74,46,0.3)' : 'rgba(255,244,206,0.4)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6);
          ctx.stroke();
        }
        for (let i = 0; i < 16; i++) {
          ctx.strokeStyle = 'rgba(78,58,38,0.42)';
          ctx.lineWidth = random.range(0.7, 1.5);
          let [x, y] = [random.range(40, w - 40), random.range(40, h - 40)];
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (let k = 0; k < 6; k++) ctx.lineTo((x += random.range(-9, 9)), (y += random.range(2, 12)));
          ctx.stroke();
        }
        speckle(ctx, w, h, random, 3000, 0.12);
      })
    );
    return surfaced(params, map, 1.8, { metric: [size, size], weather, grain: 0.35 });
  }

  // Lit from inside, but only at night.
  const glow = (params) => shade(material({ emissive: '#ffb45a', emissiveIntensity: 4, ...params }), { night: true });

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

  // Two roof slabs over a w x d plan, ridge along the local x axis; (x, y, z) is the middle of the eaves.
  function gable(mat, { x, y, z, w, d, rise, ry = 0, thick = 0.25, ...rest }) {
    const slope = Math.hypot(rise, d / 2);
    const pitch = Math.atan2(rise, d / 2);
    for (const side of [-1, 1]) {
      const v = (side * d) / 4;
      add(box, mat, { ...rest, x: x + Math.sin(ry) * v, y: y + rise / 2, z: z + Math.cos(ry) * v, sx: w, sy: thick, sz: slope + thick, rx: -pitch, ry: ry + (side > 0 ? Math.PI : 0) });
    }
  }

  function flush(parent = group) {
    const meshes = [];
    for (const { geometry, mat, items, shadow } of batches.values()) {
      const mesh = new THREE.InstancedMesh(geometry, mat, items.length);
      items.forEach((item, i) => {
        mesh.setMatrixAt(i, item.matrix);
        if (item.color !== undefined) mesh.setColorAt(i, tint.set(item.color));
      });
      // Always there, so that a fire can blacken single pieces later without a new shader.
      if (!mesh.instanceColor) mesh.setColorAt(0, tint.set('#ffffff'));
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      mesh.userData.parts = true; // single pieces of buildings, which world/ruins.js can tear down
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

  return { group, own, painted, texture, normalMap, material, shade, masonry, roofing, planks, clay, glow, round, spire, prism, merge, lancet, blocks, add, gable, flush, mesh, finish, anchor, box, cylinder, cone, pyramid };
}
