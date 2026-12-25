// Trees and ground plants for any module. A tree is drawn in one of three ways: leaf by leaf close to the
// camera, as a leafy mass at middle range and as a single tinted crown far away. All of them are "soft":
// nothing lands on a tree (see WORLD_MODULE_CONTRACT.md).
import { createRandom } from './kit.js';
import { createPools } from './pools.js';

export const TREE = { oak: 0, cypress: 1, pine: 2, birch: 3, orchard: 4, fir: 5 };

// Crown centre and radii in metres for a tree of size 1; `form` is the outline of the crown.
const FORMS = [
  { form: 'ball', cy: 6.1, rx: 4.1, ry: 3.3, fork: 2.8, trunk: 0.48, cards: 330, card: 1.75, far: '#4d6128', near: '#8ba54a', bark: '#5a4634' },
  { form: 'flame', cy: 5.6, rx: 1.25, ry: 5.2, fork: 8, trunk: 0.26, cards: 240, card: 1.15, needles: true, far: '#2c4527', near: '#587c46', bark: '#5a4634' },
  { form: 'ball', cy: 8.6, rx: 4.3, ry: 1.5, fork: 5.8, trunk: 0.38, cards: 250, card: 1.6, needles: true, far: '#405a2c', near: '#76955a', bark: '#7a5a44' },
  { form: 'ball', cy: 7.4, rx: 2.4, ry: 4.0, fork: 4.2, trunk: 0.22, cards: 260, card: 1.35, far: '#68793a', near: '#a9ba5e', bark: '#d8d2c4' },
  { form: 'ball', cy: 3.3, rx: 2.2, ry: 1.7, fork: 1.5, trunk: 0.2, cards: 170, card: 1.1, far: '#5b7130', near: '#9ab558', bark: '#5f4b3a' },
  { form: 'cone', cy: 6.4, rx: 2.7, ry: 6.2, fork: 11, trunk: 0.3, cards: 290, card: 1.75, needles: true, far: '#2a4226', near: '#4f7343', bark: '#5a4434' },
];

const V = (THREE) => (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Adds patches of light and shade, and a ragged leafy outline, to a smooth low-poly crown.
function leafy(material, hole = null) {
  material.onBeforeCompile = (shader) => {
    if (hole) shader.uniforms.plantHole = hole;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vLeaf;
        varying float vUp;
        ${hole ? 'uniform vec3 plantHole;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vUp = normal.y;
        #ifdef USE_INSTANCING
          vLeaf = (instanceMatrix * vec4(position, 1.0)).xyz;
          ${hole ? 'if (distance(instanceMatrix[3].xz, plantHole.xy) < plantHole.z) transformed = vec3(0.0);' : ''}
        #else
          vLeaf = position;
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vLeaf;
        varying float vUp;
        float plantHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float plantNoise(vec3 p) {
          vec3 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(plantHash(i), plantHash(i + vec3(1, 0, 0)), f.x), mix(plantHash(i + vec3(0, 1, 0)), plantHash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(plantHash(i + vec3(0, 0, 1)), plantHash(i + vec3(1, 0, 1)), f.x), mix(plantHash(i + vec3(0, 1, 1)), plantHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float leafRange = length(vViewPosition);
        float leafNear = 1.0 - smoothstep(150.0, 700.0, leafRange);
        float clump = plantNoise(vLeaf * 0.75);
        float leaves = leafNear > 0.0 ? mix(0.5, plantNoise(vLeaf * 2.6), leafNear) : 0.5;
        if (abs(dot(normalize(vViewPosition), normal)) < (0.12 + 0.5 * leaves * clump) * leafNear) discard;
        diffuseColor.rgb *= (0.42 + 0.75 * clump + 0.5 * (leaves - 0.5)) * mix(0.55, 1.18, smoothstep(-0.9, 0.7, vUp));`);
  };
  material.customProgramCacheKey = () => `leafy|${!!hole}`;
  return material;
}

/** Leafy material for hedges and the like: any smooth shape, tinted per instance. */
export const hedgeMaterial = (kit) => leafy(kit.material({ color: 0xffffff, roughness: 0.95 }));

const smoothNormals = (geometry, cy, squash) => {
  const p = geometry.attributes.position;
  const n = [];
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), (p.getY(i) - cy) / squash, p.getZ(i)];
    const l = Math.hypot(x, y, z) || 1;
    n.push(x / l, y / l, z / l);
  }
  return n;
};

function shapes(THREE, kit) {
  const v = V(THREE);
  const up = v(0, 1, 0);
  const trunk = new THREE.CylinderGeometry(0.5, 1, 1, 7, 1, true).translate(0, 0.5, 0);
  const card = new THREE.PlaneGeometry(1, 1);

  function merge(build) {
    const data = { position: [], normal: [], uv: [], color: [] };
    const p = v();
    build((geometry, matrix, { centre = null, shade = 1 } = {}) => {
      const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
      g.applyMatrix4(matrix);
      for (let i = 0; i < g.attributes.position.count; i++) {
        p.fromBufferAttribute(g.attributes.position, i);
        data.position.push(p.x, p.y, p.z);
        // Leaves take the normal of the whole crown, so it shades as one rounded mass.
        const n = centre ? p.clone().sub(centre).normalize() : v().fromBufferAttribute(g.attributes.normal, i);
        data.normal.push(n.x, n.y, n.z);
        data.uv.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i));
        data.color.push(shade, shade, shade);
      }
      g.dispose();
    });
    const out = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) out.setAttribute(name, new THREE.Float32BufferAttribute(data[name], size));
    return kit.own(out);
  }
  const limb = (add, from, to, radius) => {
    const way = to.clone().sub(from);
    add(trunk, new THREE.Matrix4().compose(from, new THREE.Quaternion().setFromUnitVectors(up, way.clone().normalize()), v(radius, way.length(), radius)));
  };

  const full = FORMS.map((f, kind) => {
    const r = createRandom(31 + kind);
    const wood = merge((add) => {
      const fork = v(f.form === 'ball' ? 0.2 : 0, f.fork, 0);
      limb(add, v(0, -0.6, 0), fork, f.trunk);
      if (f.form !== 'ball') return;
      // Roots flare out, limbs reach into the crown.
      for (let i = 0; i < 4; i++) limb(add, v(0, 0.7, 0), v(Math.cos(i * 1.7) * f.trunk * 2.4, -0.4, Math.sin(i * 1.7) * f.trunk * 2.4), f.trunk * 0.45);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.28 + r.range(-0.3, 0.3);
        const end = v(Math.cos(a) * f.rx * r.range(0.4, 0.68), f.cy + f.ry * r.range(-0.35, 0.45), Math.sin(a) * f.rx * r.range(0.4, 0.68));
        limb(add, fork, end, f.trunk * 0.38);
        limb(add, end, end.clone().add(v(Math.cos(a) * f.rx * 0.25, f.ry * 0.25, Math.sin(a) * f.rx * 0.25)), f.trunk * 0.16);
      }
    });
    const crown = merge((add) => {
      for (let i = 0; i < f.cards; i++) {
        let at;
        let centre;
        let depth;
        const a = r() * 6.28;
        if (f.form === 'ball') {
          // Clumps of leaves on a sphere rather than an even cloud.
          const d = Math.cbrt(r.range(0.18, 1));
          const h = r.range(-0.75, 1);
          const w = Math.sqrt(1 - h * h) * (0.86 + 0.18 * Math.sin(a * 5 + h * 4));
          at = v(Math.cos(a) * w * d * f.rx, f.cy + h * d * f.ry, Math.sin(a) * w * d * f.rx);
          centre = v(0, f.cy - f.ry * 0.5, 0);
          depth = d;
        } else {
          const t = f.form === 'flame' ? r() : 1 - Math.sqrt(r());
          const wide = f.form === 'flame' ? f.rx * (Math.sin(Math.PI * (0.12 + t * 0.88)) + 0.1) : f.rx * (1.02 - t) * (0.72 + 0.28 * Math.abs(Math.sin(t * 22)));
          const d = Math.sqrt(r.range(0.25, 1));
          at = v(Math.cos(a) * wide * d, f.cy - f.ry + 0.7 + t * (f.ry * 2 - 0.4), Math.sin(a) * wide * d);
          centre = v(0, at.y - (f.form === 'cone' ? 0.8 : 0), 0);
          depth = d;
        }
        const size = f.card * r.range(0.7, 1.15);
        const droop = f.form === 'cone' ? 0.5 : 1.2;
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r.range(-droop, droop) + (f.form === 'cone' ? 1.2 : 0), r() * 6.28, r.range(-droop, droop)));
        add(card, new THREE.Matrix4().compose(at, q, v(size, size, size)), { centre, shade: (0.5 + 0.5 * depth) * r.range(0.8, 1.2) });
      }
    });
    return { wood, crown };
  });

  // Middle range: a few overlapping lumps on a stick.
  const mass = FORMS.map((f, kind) => {
    const r = createRandom(71 + kind);
    const position = [];
    const normal = [];
    const color = [];
    const put = (g, cy, squash, tone = [1, 1, 1]) => {
      const flat = g.index ? g.toNonIndexed() : g;
      position.push(...flat.attributes.position.array);
      normal.push(...smoothNormals(flat, cy, squash));
      for (let i = 0; i < flat.attributes.position.count; i++) color.push(...tone);
    };
    if (f.form === 'cone') {
      for (let k = 0; k < 3; k++) put(new THREE.ConeGeometry(f.rx * (1.05 - k * 0.27), f.ry * 0.95, 8, 1, true).rotateY(k).translate(0, 2.8 + k * f.ry * 0.5, 0), 1.5 + k * f.ry * 0.45, 2.2);
    } else {
      const main = new THREE.IcosahedronGeometry(1, 1);
      const p = main.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
        const bump = 0.94 + 0.13 * Math.sin(x * 5 + kind) * Math.cos(z * 6 + y * 4);
        p.setXYZ(i, x * bump, y * bump, z * bump);
      }
      put(main.scale(f.rx, f.ry, f.rx).translate(0, f.cy, 0), f.cy, f.ry / f.rx);
      if (f.form === 'ball') {
        for (let k = 0; k < 3; k++) {
          const a = k * 2.1 + r();
          const [x, y, z] = [Math.cos(a) * f.rx * 0.6, f.cy + f.ry * r.range(-0.15, 0.6), Math.sin(a) * f.rx * 0.6];
          put(new THREE.IcosahedronGeometry(1, 0).scale(f.rx * 0.56, f.ry * 0.56, f.rx * 0.56).translate(x, y, z), f.cy, f.ry / f.rx);
        }
      }
    }
    put(new THREE.CylinderGeometry(f.trunk * 0.8, f.trunk, f.cy, 4, 1, true).translate(0, f.cy / 2, 0), 0, 1, [1.1, 0.62, 0.9]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    return kit.own(g);
  });

  // A handful of leaves, one metre across, for flower boxes, ivy and pots.
  const r = createRandom(5);
  const sprig = merge((add) => {
    for (let i = 0; i < 15; i++) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r.range(-1, 1), r() * 6.28, r.range(-1, 1)));
      add(card, new THREE.Matrix4().compose(v(r.range(-0.3, 0.3), r.range(-0.3, 0.3), r.range(-0.3, 0.3)), q, v(0.6, 0.6, 0.6)), { centre: v(0, -0.5, 0), shade: r.range(0.7, 1.2) });
    }
  });

  const lump = new THREE.IcosahedronGeometry(1, 0);
  lump.setAttribute('normal', new THREE.Float32BufferAttribute(smoothNormals(lump, 0, 1), 3));
  return { full, mass, sprig, lump: kit.own(lump) };
}

// A spray of leaves (or needles) with a transparent background.
function spray(kit, needles, seed) {
  return kit.texture(256, 256, (ctx, w, h) => {
    const r = createRandom(seed);
    ctx.clearRect(0, 0, w, h);
    const total = needles ? 1000 : 330;
    for (let i = 0; i < total; i++) {
      const a = r() * 6.28;
      const d = Math.sqrt(r()) * w * 0.45;
      // Later leaves lie on top and catch more light.
      const v = Math.floor(90 + 165 * (0.25 + 0.75 * (i / total)) * r.range(0.75, 1));
      ctx.save();
      ctx.translate(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d);
      ctx.rotate(needles ? a + r.range(-0.5, 0.5) : r() * 6.28);
      ctx.fillStyle = `rgb(${Math.floor(v * 0.88)},${v},${Math.floor(v * 0.6)})`;
      ctx.beginPath();
      if (needles) ctx.ellipse(0, 0, 11, 1.8, 0, 0, Math.PI * 2);
      else {
        ctx.moveTo(-13, 0);
        ctx.quadraticCurveTo(0, -9, 13, 0);
        ctx.quadraticCurveTo(0, 9, -13, 0);
      }
      ctx.fill();
      ctx.restore();
    }
  });
}

/** Sways vertices with the wind; `reach` scales the sway, `bend` is the height at which it is one metre-ish. */
function windy(material, wind, code) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = wind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float windTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${code}`);
    // Both sides of a leaf keep the normal of the plant.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  material.customProgramCacheKey = () => `windy|${code}`;
  return material;
}

/**
 * @param trees list of { x, y, z, kind, size, ry, tint, color? }
 * @param options.streaming squares of trees come and go through add(list); `trees` may be empty
 * Returns { update(camera, time), crown } - `crown` is the leafy geometry of an oak, handy for bushes.
 */
export function createTrees(THREE, kit, trees, { terrain, quality = 'medium', streaming = false }) {
  const NEAR = { low: 90, medium: 150, high: 230 }[quality] ?? 150;
  const MID = { low: 350, medium: 620, high: 900 }[quality] ?? 620;
  const NEAR_CAP = 200;
  const MID_CAP = { low: 2500, medium: 5000, high: 9000 }[quality] ?? 5000;
  const TILE = 1750;
  const CELL = 60;
  const { full, mass, sprig, lump } = shapes(THREE, kit);

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const cells = new Map(); // squares of CELL metres: [block, tree, block, tree, ...]
  const farTones = FORMS.map((f) => new THREE.Color(f.far));
  const nearTones = FORMS.map((f) => new THREE.Color(f.near));
  const bucket = (map, key, ...values) => (map.has(key) ? map.get(key).push(...values) : map.set(key, values));
  // Matrices and colours are worked out once per block of trees; moving about only copies them.
  function createBlock(list) {
    const block = { list, matrices: new Float32Array(list.length * 16), farColors: new Float32Array(list.length * 3), nearColors: new Float32Array(list.length * 3), keys: new Set() };
    list.forEach((tree, i) => {
      dummy.position.set(tree.x, tree.y, tree.z);
      dummy.rotation.set(0, tree.ry, 0);
      dummy.scale.setScalar(tree.size);
      dummy.updateMatrix();
      dummy.matrix.toArray(block.matrices, i * 16);
      tint.copy(tree.color ? tint.set(tree.color) : farTones[tree.kind]).multiplyScalar(tree.tint * (tree.color ? 0.6 : 1)).toArray(block.farColors, i * 3);
      tint.copy(tree.color ? tint.set(tree.color) : nearTones[tree.kind]).multiplyScalar(tree.tint).toArray(block.nearColors, i * 3);
      const key = `${Math.floor(tree.x / CELL)},${Math.floor(tree.z / CELL)}`;
      block.keys.add(key);
      bucket(cells, key, block, i);
    });
    return block;
  }

  const soft = (mesh, shadow) => {
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.userData.soft = true;
    kit.group.add(mesh);
    return mesh;
  };

  // Far: one stretched crown per tree, folded away in the shader where the middle range takes over.
  const hole = { value: new THREE.Vector3(0, 0, -1) };
  const farMaterial = leafy(kit.material({ color: 0xffffff }), hole);
  function crowns(block, indices) {
    const mesh = new THREE.InstancedMesh(lump, farMaterial, indices.length);
    indices.forEach((i, n) => {
      const tree = block.list[i];
      const f = FORMS[tree.kind];
      dummy.position.set(tree.x, tree.y + f.cy * tree.size, tree.z);
      dummy.rotation.set(0, tree.ry, 0);
      dummy.scale.set(f.rx * tree.size, f.ry * tree.size, f.rx * tree.size);
      dummy.updateMatrix();
      mesh.setMatrixAt(n, dummy.matrix);
      mesh.setColorAt(n, tint.fromArray(block.farColors, i * 3));
    });
    mesh.computeBoundingSphere();
    soft(mesh, false).receiveShadow = false;
    return mesh;
  }
  {
    const block = createBlock(trees);
    const tiles = new Map();
    trees.forEach((tree, i) => bucket(tiles, `${Math.floor(tree.x / TILE)},${Math.floor(tree.z / TILE)}`, i));
    for (const indices of tiles.values()) crowns(block, indices);
  }

  const { pool, ...pools } = createPools(THREE, kit);
  const wind = { value: 0 };
  const used = FORMS.map((_, kind) => streaming || trees.some((t) => t.kind === kind));
  const massMaterial = leafy(kit.material({ color: 0xffffff, vertexColors: true }));
  const barkMap = kit.texture(64, 256, (ctx, w, h) => {
    const r = createRandom(3);
    ctx.fillStyle = '#c8c0b6';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = `rgba(${r() < 0.6 ? '30,22,16' : '255,250,240'},${r.range(0.1, 0.4)})`;
      ctx.fillRect(r() * w, r() * h, r.range(1, 4), r.range(8, 50));
    }
  });
  const bark = kit.material({ color: 0xffffff, map: barkMap });
  const leafMaterial = (needles, seed) =>
    windy(
      kit.material({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, roughness: 0.8, map: spray(kit, needles, seed), alphaTest: typeof document === 'undefined' ? null : 0.38 }),
      wind,
      `#ifdef USE_INSTANCING
        float sway = sin(windTime * 1.3 + instanceMatrix[3].x * 0.21 + instanceMatrix[3].z * 0.17) + 0.5 * sin(windTime * 3.7 + position.x * 1.9 + position.z * 1.3);
        transformed.xz += vec2(0.014, 0.009) * sway * position.y;
      #endif`
    );
  const leaves = [leafMaterial(false, 5), leafMaterial(true, 9)];
  const near = FORMS.map((f, kind) => used[kind] && { wood: pool(full[kind].wood, bark, NEAR_CAP, true), crown: pool(full[kind].crown, leaves[f.needles ? 1 : 0], NEAR_CAP, true) });
  const middle = FORMS.map((_, kind) => used[kind] && pool(mass[kind], massMaterial, MID_CAP, true));
  const barkTones = FORMS.map((f) => new THREE.Color(f.bark).toArray());

  const copy = (to, { matrices }, i, colors) => {
    const n = to.count++;
    to.matrix.set(matrices.subarray(i * 16, i * 16 + 16), n * 16);
    if (colors) to.color.set(colors.subarray(i * 3, i * 3 + 3), n * 3);
    return n;
  };

  let radius = 0;
  function* grow(cx, cz, close) {
    const found = [];
    const rings = new Uint32Array(32);
    const reach = Math.ceil(MID / CELL);
    const [ci, cj] = [Math.floor(cx / CELL), Math.floor(cz / CELL)];
    for (let a = ci - reach; a <= ci + reach; a++) {
      for (let b = cj - reach; b <= cj + reach; b++) {
        const cell = cells.get(`${a},${b}`) ?? [];
        for (let k = 0; k < cell.length; k += 2) {
          const tree = cell[k].list[cell[k + 1]];
          const d = Math.hypot(tree.x - cx, tree.z - cz);
          if (d >= MID) continue;
          found.push(cell[k], cell[k + 1], d);
          rings[Math.floor((d / MID) * 32)]++;
        }
      }
      yield;
    }
    // In thick forest the middle range ends sooner, so its pools never run out.
    radius = 0;
    for (let k = 0, sum = 0; k < 32 && (sum += rings[k]) <= MID_CAP; k++) radius = ((k + 1) / 32) * MID;
    for (let k = 0; k < found.length; k += 3) {
      if (k % 768 === 0) yield;
      const [block, i, d] = [found[k], found[k + 1], found[k + 2]];
      if (d >= radius) continue;
      const { kind } = block.list[i];
      if (d < close && near[kind].wood.count < NEAR_CAP) {
        const n = copy(near[kind].wood, block, i, null);
        near[kind].wood.color.set(barkTones[kind], n * 3);
        copy(near[kind].crown, block, i, block.nearColors);
      } else copy(middle[kind], block, i, block.farColors);
    }
  }

  let stale = false;
  const last = { x: Infinity, z: Infinity, level: -1 };
  const forward = new THREE.Vector3();
  return {
    wind,
    crown: full[TREE.oak].crown,
    sprig,
    leaves: leaves[0],
    /** With `streaming`: adds a square of trees and returns { mesh, remove }. Lower mesh.count to thin it out. */
    add(list) {
      const block = createBlock(list);
      const mesh = crowns(block, list.map((_, i) => i));
      stale = true;
      return {
        mesh,
        remove() {
          for (const key of block.keys) {
            const rest = cells.get(key).filter((v, k, all) => (k % 2 ? all[k - 1] : v) !== block);
            if (rest.length) cells.set(key, rest);
            else cells.delete(key);
          }
          kit.group.remove(mesh);
          mesh.dispose();
        },
      };
    },
    update(camera, time = 0) {
      wind.value = time;
      if (!camera) return;
      const { x, y, z } = camera.position;
      const above = y - Math.max(0, terrain.getHeight(x, z));
      const level = above < 130 ? 2 : above < 520 ? 1 : 0;
      camera.getWorldDirection(forward).setY(0).normalize();
      const ahead = level === 2 ? NEAR * 0.7 : MID * 0.5;
      const cx = x + forward.x * ahead;
      const cz = z + forward.z * ahead;
      const moved = Math.hypot(cx - last.x, cz - last.z);
      if (pools.busy() && moved < MID * 0.5) return pools.step();
      if (level === last.level && !stale && moved < (level === 2 ? 22 : 60)) return;
      stale = false;
      const now = moved > MID * 0.5 || !last.level;
      Object.assign(last, { x: cx, z: cz, level });
      if (level) pools.start(grow(cx, cz, level === 2 ? NEAR : 0), { now, done: () => hole.value.set(cx, cz, radius) });
      else {
        hole.value.z = -1;
        pools.clear();
      }
    },
  };
}

/**
 * Grass, flowers and bushes round the camera.
 * sample(x, z, out) puts { y, color, height, flowers, bush } of the ground there into `out`, or returns false.
 */
export function createMeadow(THREE, kit, { terrain, trees, sample, quality = 'medium', radius: wanted }) {
  const RADIUS = wanted ?? { low: 45, medium: 100, high: 140 }[quality] ?? 100;
  const SPACING = 1.15;
  const { wind } = trees;

  const blades = (count, seed, spread) => {
    const r = createRandom(seed);
    const position = [];
    const color = [];
    for (let i = 0; i < count; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * spread, lean = r.range(0.08, 0.34), height = r.range(0.3, 0.8), width = r.range(0.022, 0.046);
      const bx = Math.cos(a) * d, bz = Math.sin(a) * d;
      const sx = -Math.sin(a) * width, sz = Math.cos(a) * width;
      const mid = [bx + Math.cos(a) * lean * 0.4, height * 0.65, bz + Math.sin(a) * lean * 0.4];
      const tip = [bx + Math.cos(a) * lean, height, bz + Math.sin(a) * lean];
      const p = [[bx - sx, 0, bz - sz], [bx + sx, 0, bz + sz], [mid[0] + sx * 0.6, mid[1], mid[2] + sz * 0.6], [mid[0] - sx * 0.6, mid[1], mid[2] - sz * 0.6], tip];
      for (const k of [0, 1, 2, 0, 2, 3, 3, 2, 4]) {
        position.push(...p[k]);
        const shade = 0.42 + (p[k][1] / 0.8) * 0.8;
        color.push(shade, shade, shade * 0.9);
      }
    }
    return { position, color };
  };
  const plant = ({ position, color }) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    // Everything points its normal up, so the field is lit like the ground under it.
    g.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    return kit.own(g);
  };
  const tuft = plant(blades(24, 77, 0.75));
  const flower = plant(
    (() => {
      const r = createRandom(19);
      const position = [];
      const color = [];
      for (let i = 0; i < 6; i++) {
        const [x, z, h, s] = [r.range(-0.5, 0.5), r.range(-0.5, 0.5), r.range(0.34, 0.7), r.range(0.045, 0.085)];
        position.push(x - 0.008, 0, z, x + 0.008, 0, z, x, h, z);
        for (let k = 0; k < 3; k++) color.push(0.12, 0.2, 0.05);
        for (let k = 0; k < 4; k++) {
          const [a, b] = [(k / 4) * 6.28, ((k + 1) / 4) * 6.28];
          position.push(x, h - s * 0.3, z, x + Math.cos(a) * s, h + s * 0.35, z + Math.sin(a) * s, x + Math.cos(b) * s, h + s * 0.35, z + Math.sin(b) * s);
          color.push(0.75, 0.6, 0.3, 1.15, 1.15, 1.15, 1.15, 1.15, 1.15);
        }
      }
      return { position, color };
    })()
  );
  const material = windy(kit.material({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, roughness: 1 }), wind,
    `#ifdef USE_INSTANCING
      float gust = sin(windTime * 1.7 + instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.09) + 0.4 * sin(windTime * 4.1 + instanceMatrix[3].x);
      transformed.xz += vec2(0.09, 0.05) * gust * position.y * position.y * 2.0;
    #endif`);

  const { pool, ...pools } = createPools(THREE, kit);
  const capacity = Math.ceil((Math.PI * RADIUS * RADIUS * 0.62) / (SPACING * SPACING));
  const grass = pool(tuft, material, capacity, false);
  const flowers = pool(flower, material, 2600, false);
  const bushes = pool(kit.own(trees.crown.clone().translate(0, -6.1, 0).scale(0.27, 0.24, 0.27).translate(0, 0.5, 0)), trees.leaves, 420, true);
  const petals = ['#d8483a', '#e6c23e', '#e9e4d6', '#7f6ac2', '#d883a6', '#5f86c9'].map((c) => new THREE.Color(c));

  const hash = (a, b, k) => {
    const v = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const tint = new THREE.Color();
  const spot = { y: 0, color: new THREE.Color(), height: 1, flowers: 0, bush: 0 };
  function put(to, x, y, z, ry, sx, sy, color) {
    if (to.count >= to.capacity) return;
    const n = to.count++;
    const m = to.matrix;
    const [c, s, o] = [Math.cos(ry), Math.sin(ry), n * 16];
    m[o] = c * sx; m[o + 1] = 0; m[o + 2] = -s * sx; m[o + 3] = 0;
    m[o + 4] = 0; m[o + 5] = sy; m[o + 6] = 0; m[o + 7] = 0;
    m[o + 8] = s * sx; m[o + 9] = 0; m[o + 10] = c * sx; m[o + 11] = 0;
    m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
    color.toArray(to.color, n * 3);
  }

  function* sow(cx, cz) {
    const n = Math.ceil(RADIUS / SPACING);
    const ix = Math.round(cx / SPACING);
    const iz = Math.round(cz / SPACING);
    for (let i = ix - n; i <= ix + n; i++) {
      yield;
      for (let j = iz - n; j <= iz + n; j++) {
        // Positions are fixed in the world, so tufts do not jump when the camera moves.
        const x = (i + hash(i, j, 1) - 0.5) * SPACING;
        const z = (j + hash(i, j, 2) - 0.5) * SPACING;
        const distance = Math.hypot(x - cx, z - cz);
        // Thinner, but wider, tufts further out.
        const outer = distance > RADIUS * 0.5;
        if (distance > RADIUS || (outer && hash(i, j, 10) < 0.52)) continue;
        if (!sample(x, z, spot)) continue;
        const fade = Math.min(1, (RADIUS - distance) / (RADIUS * 0.2));
        const lush = (0.7 + hash(i, j, 8) * 0.8) * spot.height;
        if (hash(i, j, 3) < spot.bush) put(bushes, x, spot.y - 0.2, z, hash(i, j, 4) * 6.28, (0.6 + hash(i, j, 5)) * fade, (0.6 + hash(i, j, 5)) * fade, tint.set('#86a04a').multiplyScalar(0.65 + hash(i, j, 6) * 0.5));
        if (hash(i, j, 11) < spot.flowers) {
          // One colour per patch of a few metres.
          const petal = petals[Math.floor(hash(Math.floor(x / 9), Math.floor(z / 9), 12) * petals.length)];
          put(flowers, x, spot.y - 0.03, z, hash(i, j, 7) * 6.28, fade, (0.7 + hash(i, j, 8) * 0.5) * fade, petal);
        }
        put(grass, x, spot.y - 0.03, z, hash(i, j, 7) * 6.28, (outer ? 1.5 : 1) * Math.sqrt(lush) * fade, lush * fade, spot.color.multiplyScalar(1.1 + hash(i, j, 9) * 0.5));
      }
    }
  }

  const last = { x: Infinity, z: Infinity, on: false };
  const forward = new THREE.Vector3();
  return {
    update(camera) {
      if (!camera) return;
      const { x, y, z } = camera.position;
      const on = y - Math.max(0, terrain.getHeight(x, z)) < 60;
      if (!on) {
        if (last.on) pools.clear();
        last.on = false;
        return;
      }
      camera.getWorldDirection(forward).setY(0).normalize();
      const cx = x + forward.x * RADIUS * 0.6;
      const cz = z + forward.z * RADIUS * 0.6;
      const moved = Math.hypot(cx - last.x, cz - last.z);
      if (pools.busy() && moved < RADIUS) return pools.step();
      if (last.on && moved < 11) return;
      // A jump, as opposed to flying there, gets its meadow at once.
      const now = moved > RADIUS;
      Object.assign(last, { x: cx, z: cz, on });
      pools.start(sow(cx, cz), { now });
    },
  };
}
