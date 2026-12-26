// Draws the Wall (its maths are in wall.js): one long strip of ice from the northern foot over the walkway to the
// southern foot, in pieces that get finer as one comes closer. The shader breaks it into facets, cracks and frozen
// meltwater, lays snow on its ledges and leaves the gates open. Where fire has hurt it (wounds.js) the columns concerned
// are laid anew; breach.js uses the same ice for blocks that fall and for the heaps they make.
import { HALF } from './wall.js';

const PIECE = 400; // metres
// Up to which distance: metres between columns, rows on each face, does it cast shadows.
const LEVELS = [[620, 2.5, 80, true], [1700, 6.7, 34, true], [5200, 25, 11, false], [Infinity, 100, 4, false]];
const PARAPET = 1.3;

const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (i, j) => {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
/** Smooth noise, 0..1. */
function noise(x, y) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  let [a, b] = [x - i, y - j];
  a = a * a * (3 - 2 * a);
  b = b * b * (3 - 2 * b);
  return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}
const rib = (x, y) => 1 - Math.abs(noise(x, y) * 2 - 1);

export function createIce(THREE, { scene, wall, ground, stone }) {
  const group = new THREE.Group();
  group.name = 'wall';
  scene.add(group);

  /** How far the ice stands out of the plain slope: buttresses, ribs, ledges and what has broken off below. */
  function relief(x, y, side, foot, crown) {
    let gate = Infinity;
    for (const g of wall.gates) gate = Math.min(gate, Math.abs(x - g.at));
    const wild = 0.16 + 0.84 * smooth(130, 260, gate);
    const u = x + side * 5300;
    const layer = y / 15 + noise(u / 48, y / 60) * 1.4;
    const ledge = layer - Math.floor(layer);
    let out = wild * (15 * (noise(u / 88, y / 340) - 0.42) + 8 * (rib(u / 31, y / 190) - 0.5) + 2.4 * (rib(u / 8.3, y / 75) - 0.5) + 1.5 * (1 - ledge) * noise(u / 21, y / 9 + 40));
    // Fallen ice, but not in front of a gate.
    const heap = smooth(26, 0, y - foot) * smooth(24, 70, gate);
    out += heap * (2 + 7 * noise(u / 15, 3) * noise(u / 47, 9) + 2 * noise(u / 4, y / 4));
    return out * smooth(0, 9, crown - y) + 0.5 * (noise(u / 3, y / 2) - 0.5);
  }

  // Offsets of the walkway from north to south, with their height above it.
  const TOP = [[-HALF, PARAPET], [-HALF + 1.2, PARAPET], [-HALF + 1.6, 0], [0, 0], [HALF - 1.6, 0], [HALF - 1.2, PARAPET], [HALF, PARAPET]];
  const WHOLE = [0, 0, 99]; // of `raw`: melted, broken, metres of ice left

  /** Lays the columns from `first` to `last` of a piece. */
  function lay({ x0, step, rows, down, across, place, brink, raw }, first, last) {
    const { wounds } = wall;
    for (let i = Math.max(0, first); i <= Math.min(across - 1, last); i++) {
      const x = Math.min(wall.to, Math.max(wall.from, x0 + (i - 1) * step));
      const [middle, slant, whole] = [wall.centre(x), wall.slant(x), wall.crown(x)];
      const cut = wounds?.hurt ? wounds.drop(x, step > 3 ? step / 2 : 0) : 0;
      const crown = whole - cut;
      const torn = smooth(0.6, 5, cut);
      // Further down it is thicker, so a broken top is wider than the walkway was.
      const wide = cut ? wall.half(x, crown) : HALF;
      const [north, south] = wounds?.hurt ? [-1, 1].map((side) => Math.min(wide - 0.3, wounds.depth(x, crown - 1, side))) : [0, 0];
      for (let j = 0; j < down; j++) {
        let [off, y] = [0, 0];
        let state = WHOLE;
        if (j >= rows && j < rows + TOP.length) {
          const [o, rise] = TOP[j - rows];
          const share = o / HALF;
          off = share * (wide - (share < 0 ? north : south));
          const worn = rise && 0.9 * (noise(x / 2.6, o + 50) - 0.5) + 0.9 * (noise(x / 9, o + 9) - 0.5);
          y = crown + (1 - torn) * (rise + worn + (rise ? 1.6 * Math.max(0, noise(x / 27, o + 31) - 0.45) : 0));
          if (torn) {
            y += torn * (5 * (noise(x / 7, off / 9 + 80) - 0.6) + 2.4 * (noise(x / 2.7, off / 3.1 + 20) - 0.5)) * (Math.abs(share) === 1 ? 0.4 : 1);
            state = [0, torn, 99];
          }
        } else {
          const side = j < rows ? -1 : 1;
          const t = side < 0 ? j / rows : (down - 1 - j) / rows;
          const foot = Math.max(-26, ground(x, middle + (side * wall.half(x, whole - 200)) / slant));
          y = mix(foot - 7, crown + PARAPET * (1 - torn), t);
          const melted = wounds?.hurt ? wounds.depth(x, y, side) : 0;
          const stands = relief(x, y, side, foot, crown) * (1 - 0.8 * smooth(0, 9, melted));
          off = side * (wall.half(x, y) + stands - melted);
          if (melted || cut) {
            const left = 2 * wall.half(x, y) - melted - wounds.depth(x, y, -side) + stands;
            // Where both hollows meet there is a hole: the two faces lie on each other and the shader leaves them out.
            if (left < 0.4) off = (wounds.depth(x, y, -1) - wounds.depth(x, y, 1)) / 2;
            state = [smooth(0.15, 2.5, melted), torn * smooth(9, 0, crown - y), left];
          }
        }
        const n = i * down + j;
        place.set([x - x0, y, middle + off / slant], n * 3);
        brink.set([off, y - crown], n * 2);
        raw.set(state, n * 3);
      }
    }
  }
  function light({ down, across, place, normal }, first, last) {
    const at = (i, j, k) => place[(i * down + j) * 3 + k];
    for (let i = Math.max(0, first); i <= Math.min(across - 1, last); i++) {
      const [a, b] = [Math.max(0, i - 1), Math.min(across - 1, i + 1)];
      for (let j = 0; j < down; j++) {
        const [c, d] = [Math.max(0, j - 1), Math.min(down - 1, j + 1)];
        const [ux, uy, uz] = [0, 1, 2].map((k) => at(b, j, k) - at(a, j, k));
        const [vx, vy, vz] = [0, 1, 2].map((k) => at(i, d, k) - at(i, c, k));
        const [nx, ny, nz] = [vy * uz - vz * uy, vz * ux - vx * uz, vx * uy - vy * ux];
        const l = Math.hypot(nx, ny, nz) || 1;
        normal.set([nx / l, ny / l, nz / l], (i * down + j) * 3);
      }
    }
  }
  /** Folds the outermost columns in, to close the seams between pieces. */
  function fold({ down, across, place, normal, brink }) {
    for (const [i, from] of [[0, 1], [across - 1, across - 2]]) {
      for (let j = 0; j < down; j++) {
        const n = (from * down + j) * 3;
        const off = brink[(from * down + j) * 2];
        const top = j >= (down - TOP.length) / 2 && j < (down + TOP.length) / 2;
        place.set([place[n], place[n + 1] - (top ? 3 : 0), place[n + 2] - Math.sign(off) * Math.min(5, Math.abs(off))], (i * down + j) * 3);
        normal.set(normal.subarray(n, n + 3), (i * down + j) * 3);
      }
    }
  }

  function shape(x0, step, rows) {
    const columns = Math.round(PIECE / step) + 1;
    const across = columns + 2; // one more on each side for even light, folded in afterwards
    const down = rows * 2 + TOP.length;
    const sheet = { x0, step, rows, down, across, place: new Float32Array(across * down * 3), brink: new Float32Array(across * down * 2), raw: new Float32Array(across * down * 3), normal: new Float32Array(across * down * 3) };
    const { place, brink, raw, normal } = sheet;
    lay(sheet, 0, across - 1);
    light(sheet, 0, across - 1);
    fold(sheet);
    const index = [];
    for (let i = 0; i < across - 1; i++) {
      for (let j = 0; j < down - 1; j++) {
        const [a, b, c, d] = [i * down + j, i * down + j + 1, (i + 1) * down + j, (i + 1) * down + j + 1];
        index.push(a, b, c, b, d, c);
      }
    }
    // Where it ends in the sea.
    for (const [i, turn] of [[0, 0], [across - 1, 1]]) {
      const x = x0 + (i ? PIECE : 0);
      if (i ? x < wall.to - 1 : x > wall.from + 1) continue;
      for (let j = 1; j < down - 1; j++) index.push(i * down, i * down + (turn ? j + 1 : j), i * down + (turn ? j : j + 1));
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(place, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    geometry.setAttribute('brink', new THREE.BufferAttribute(brink, 2));
    geometry.setAttribute('raw', new THREE.BufferAttribute(raw, 3));
    geometry.setIndex(index);
    geometry.computeBoundingSphere();
    geometry.userData.sheet = sheet;
    return geometry;
  }
  /** Lays the part of a piece between two places anew. */
  function mend(geometry, from, to) {
    const { sheet } = geometry.userData;
    const { x0, step, down, across } = sheet;
    let [a, b] = [Math.floor((from - x0) / step), Math.ceil((to - x0) / step) + 2];
    if (step > 3) [a, b] = [a - 1, b + 1];
    [a, b] = [Math.max(0, a), Math.min(across - 1, b)];
    if (b < a) return;
    lay(sheet, a, b);
    // Near a seam the folded columns have to lie open for the light.
    if (a <= 2) lay(sheet, 0, 0);
    if (b >= across - 3) lay(sheet, across - 1, across - 1);
    light(sheet, a - 1, b + 1);
    fold(sheet);
    for (const [name, size] of [['position', 3], ['normal', 3], ['brink', 2], ['raw', 3]]) {
      const attribute = geometry.attributes[name];
      const [first, last] = [a <= 2 ? 0 : a - 1, b >= across - 3 ? across - 1 : b + 1];
      attribute.addUpdateRange(first * down * size, (last - first + 1) * down * size);
      attribute.needsUpdate = true;
    }
  }

  const gates = { value: Array.from({ length: 4 }, (_, k) => {
    const g = wall.gates[k];
    return g ? new THREE.Vector4(g.at, g.half, Math.max(0, ground(g.at, wall.centre(g.at))), g.high) : new THREE.Vector4(0, -1, 0, 0);
  }) };
  // Where it is about to break: from, to, height of the weak place, how far the cracks have run; how steep they are.
  const crack = { value: new THREE.Vector4(0, 0, 0, -1) };
  const crackSteep = { value: new THREE.Vector2(2, 2) };
  const material = iceMaterial();
  const blocks = iceMaterial(true);
  /** `block`: for instances that move, so the ice is marked in their own measure and not in that of the world. */
  function iceMaterial(block = false) {
    const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 });
    if (block) material.defines = { ...material.defines, ICE_BLOCK: '' };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { iceStone: { value: stone }, iceGates: gates, iceCrack: crack, iceSteep: crackSteep });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
          #ifndef ICE_BLOCK
            attribute vec2 brink;
            attribute vec3 raw;
          #else
            attribute vec3 home; // where in the Wall it was
          #endif
          varying vec3 vIce; // where in the ice
          varying vec3 vIceAt; // where in the world
          varying vec2 vBrink;
          varying vec3 vIceUp;
          varying vec3 vIceFace;
          varying vec3 vRaw;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef ICE_BLOCK
            vec3 iceSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)) + 1e-4;
            vIce = position * iceSize + home;
            vIceAt = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
            vBrink = vec2(normal.z < 0.0 ? -20.0 : 20.0, -60.0);
            vIceUp = normalize(mat3(instanceMatrix) * (normal / (iceSize * iceSize)));
            vRaw = vec3(0.0, abs(normal.z) > 0.8 ? 0.2 : 0.85, 99.0); // its old faces and its new ones
          #else
            vIce = vIceAt = (modelMatrix * vec4(position, 1.0)).xyz;
            vBrink = brink;
            vIceUp = normal;
            vRaw = raw;
          #endif
          vIceFace = normal;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform sampler2D iceStone;
          uniform vec4 iceGates[4];
          uniform vec4 iceCrack;
          uniform vec2 iceSteep;
          varying vec3 vIce;
          varying vec3 vIceAt;
          varying vec2 vBrink;
          varying vec3 vIceUp;
          varying vec3 vIceFace;
          varying vec3 vRaw;
          float iceGloss;
          float iceGlow;
          vec2 iceSlope;`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          // Melted through; heaps (more than 150 in vRaw.z) have no gates in them.
          if (vRaw.z < 0.4) discard;
          if (vRaw.z < 150.0) for (int k = 0; k < 4; k++) {
            vec4 g = iceGates[k];
            vec2 q = vec2(abs(vIce.x - g.x), vIce.y - g.z);
            // An upright opening with a round head.
            if (q.x < g.y && (q.y < g.w - g.y || length(vec2(q.x, q.y - g.w + g.y)) < g.y)) discard;
          }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          {
            float side = sign(vBrink.x);
            float level = step(abs(vBrink.x), ${(HALF - 1.5).toFixed(1)}) * smoothstep(-1.5, -0.4, vBrink.y);
            float melted = vRaw.x;
            float broken = vRaw.y;
            vec3 faces = abs(vIceFace);
            vec2 w = level > 0.5 ? vIce.xz : vec2(vIce.x * side, vIce.y);
            // Broken ice has faces in all directions.
            if (broken > 0.25) w = faces.y > max(faces.x, faces.z) ? vIce.xz : faces.x > faces.z ? vIce.zy : w;
            float range = distance(cameraPosition, vIceAt);
            vec4 huge = texture2D(iceStone, w / vec2(118.0, 190.0));
            vec4 block = texture2D(iceStone, w / vec2(41.0, 73.0) + 0.37);
            vec4 chip = texture2D(iceStone, w / vec2(12.0, 19.0) + 0.61);
            vec4 fine = texture2D(iceStone, w / vec2(3.1, 4.3) + 0.13);
            float close = smoothstep(260.0, 60.0, range);
            // Meltwater that froze on its way down, in long smooth tongues.
            float run = texture2D(iceStone, vec2(w.x / 23.0 + block.r * 0.05, w.y / 420.0)).b;
            float tongue = smoothstep(0.52, 0.66, run) * (1.0 - level) * (1.0 - broken);
            // Fire leaves it smooth and wet, in shallow bowls with sharp rims.
            tongue = max(tongue, melted * 0.9);
            // The years lie in it as bands, some of them grey with dust.
            float year = w.y / 7.0 + 1.6 * huge.b + 0.4 * sin(w.x / 60.0);
            float band = texture2D(iceStone, vec2(w.x / 1300.0, year / 41.0)).b;
            float open = mix(1.0, huge.a, 0.75) * mix(1.0, block.a, 0.75) * mix(1.0, chip.a, 0.6 * (1.0 - tongue));
            float deep = clamp(1.25 * (1.0 - open) + 0.75 * (block.b - 0.42) + 0.6 * (huge.b - 0.45) + 0.45 * tongue, 0.0, 1.0);
            vec3 pale = vec3(0.60, 0.67, 0.73);
            vec3 blue = vec3(0.21, 0.35, 0.46);
            vec3 ice = mix(pale, blue, deep);
            ice *= 0.84 + 0.34 * chip.b;
            ice = mix(ice, ice * vec3(0.70, 0.72, 0.72), smoothstep(0.55, 0.72, band) * 0.6 * (1.0 - tongue));
            ice = mix(ice, vec3(0.06, 0.14, 0.21), smoothstep(0.42, 0.1, open) * 0.75);
            if (melted > 0.01) {
              float bowl = texture2D(iceStone, w / vec2(9.0, 7.0) + 0.21).b * 0.6 + texture2D(iceStone, w / vec2(21.0, 16.0)).b * 0.4;
              vec3 clear = mix(vec3(0.05, 0.17, 0.25), vec3(0.30, 0.50, 0.60), smoothstep(0.3, 0.7, bowl));
              ice = mix(ice, clear, melted * 0.85);
            }
            if (broken > 0.01) {
              // Fresh ice from inside: pale blue faces, white where it has splintered.
              float splinter = smoothstep(0.5, 0.75, chip.b * 0.6 + fine.b * 0.4);
              vec3 fresh = mix(mix(vec3(0.20, 0.38, 0.49), vec3(0.50, 0.66, 0.75), block.b * 0.7 + chip.r * 0.3), vec3(0.78, 0.86, 0.91), splinter * 0.7);
              ice = mix(ice, fresh * (0.55 + 0.45 * open), broken * 0.85);
            }
            // Cracks that run up before it gives way.
            if (iceCrack.w > 0.0 && vRaw.z < 150.0) {
              float high = vIceAt.y - iceCrack.z;
              bool west = vIceAt.x < (iceCrack.x + iceCrack.y) * 0.5;
              float out_ = west ? iceCrack.x - vIceAt.x : vIceAt.x - iceCrack.y;
              float line = out_ - max(0.0, high) / (west ? iceSteep.x : iceSteep.y) + (chip.b - 0.5) * 5.0 + (block.b - 0.5) * 13.0;
              float gap = smoothstep(0.9, 0.15, abs(line)) * step(0.0, high) + smoothstep(0.8, 0.1, abs(high + (chip.b - 0.5) * 5.0)) * step(out_, 0.0);
              float thin = smoothstep(0.5, 0.0, abs(line * 0.35 + (fine.b - 0.5) * 2.0 + 1.6)) * step(0.0, high) * 0.6;
              ice = mix(ice, vec3(0.015, 0.05, 0.08), min(1.0, gap + thin) * step(high, iceCrack.w));
            }
            iceSlope = (huge.rg - 0.5) * 1.1 + (block.rg - 0.5) * 1.3 * (1.0 - 0.5 * tongue) + (chip.rg - 0.5) * 1.0 * (1.0 - tongue) + (fine.rg - 0.5) * 0.8 * close * (1.0 - tongue);
            iceGloss = 0.35 + 0.65 * tongue;
            // Snow clings to whatever faces up.
            float lies = vIceUp.y * 1.6 - melted * 1.6 - broken * 0.75 + (0.5 - (block.g * 0.5 + chip.g * 0.5)) * 1.7 + 0.35 * (fine.b - 0.5);
            float snow = max(smoothstep(0.2, 0.46, lies), smoothstep(-2.4, -0.4, vBrink.y + chip.b) * (1.0 - max(melted, broken)));
            vec3 white = vec3(0.80, 0.84, 0.90) * (0.92 + 0.14 * fine.b);
            // Gravel is strewn on the walkway, or nobody could stand there.
            float grit = level * smoothstep(4.9, 3.2, abs(vBrink.x) + (texture2D(iceStone, vIce.xz / 14.0).b - 0.5) * 3.0) * (0.4 + 0.45 * smoothstep(0.3, 0.7, texture2D(iceStone, vIce.xz / 9.0).b)) * (1.0 - broken);
            white = mix(white, vec3(0.20, 0.18, 0.165) * (0.5 + texture2D(iceStone, vIce.xz / 2.3).b), grit);
            ice = mix(ice, white, snow);
            iceSlope *= 1.0 - 0.6 * snow;
            iceGloss *= 1.0 - snow;
            // Thin ice lets the light through.
            iceGlow = (1.0 - snow) * (0.4 + 0.6 * deep + 5.0 * smoothstep(9.0, 0.5, vRaw.z));
            diffuseColor.rgb = ice;
          }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.72, 0.2, iceGloss);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          {
            vec3 n = normalize(vIceUp);
            vec3 along = normalize(cross(vec3(0.0, 1.0, 0.0), n) + vec3(1e-4, 0.0, 0.0));
            vec3 up = cross(n, along);
            normal = normalize((viewMatrix * vec4(normalize(n - along * iceSlope.x - up * iceSlope.y), 0.0)).xyz);
          }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          // Light wanders through ice and comes out blue where the sun does not reach.
          totalEmissiveRadiance += vec3(0.055, 0.12, 0.18) * iceGlow * dot(fogColor, vec3(0.3, 0.5, 0.2)) * 0.7;`);
    };
    return material;
  }

  const pieces = [];
  for (let x = wall.from; x < wall.to; x += PIECE) pieces.push({ x, mesh: null, level: -1, worn: null });

  /** Builds at most `most` pieces anew, the nearest first. Returns how many are still waiting. */
  function update(camera, most = 1) {
    const { x, y, z } = camera.position;
    const waiting = [];
    for (const piece of pieces) {
      const near = Math.max(piece.x, Math.min(piece.x + PIECE, x));
      const middle = wall.centre(near);
      const distance = Math.hypot(near - x, middle - z, Math.max(0, y - wall.crown(near)));
      let level = LEVELS.findIndex(([to]) => distance < to);
      // Not back and forth at the border between two of them.
      if (piece.level >= 0 && level === piece.level + 1 && distance < LEVELS[piece.level][0] * 1.12) level = piece.level;
      if (level !== piece.level) waiting.push([distance, piece, level]);
    }
    waiting.sort((a, b) => a[0] - b[0]);
    for (const piece of pieces) {
      if (piece.worn && piece.mesh) mend(piece.mesh.geometry, ...piece.worn);
      piece.worn = null;
    }
    for (const [, piece, level] of waiting.slice(0, most)) {
      const [, step, rows, shadows] = LEVELS[level];
      const geometry = shape(piece.x, step, rows);
      if (!piece.mesh) {
        piece.mesh = new THREE.Mesh(geometry, material);
        piece.mesh.position.x = piece.x;
        piece.mesh.receiveShadow = true;
        group.add(piece.mesh);
      } else {
        piece.mesh.geometry.dispose();
        piece.mesh.geometry = geometry;
      }
      piece.mesh.castShadow = shadows;
      piece.level = level;
    }
    return Math.max(0, waiting.length - most);
  }

  return {
    group,
    update,
    material,
    blocks,
    crack,
    crackSteep,
    /** The ice has changed between two places. */
    touch(from, to) {
      for (const piece of pieces) {
        if (piece.x > to + 100 || piece.x + PIECE < from - 100) continue;
        piece.worn = piece.worn ? [Math.min(piece.worn[0], from), Math.max(piece.worn[1], to)] : [from, to];
      }
    },
    /** A gate that lies buried is no opening any more. */
    close(gate) {
      gates.value[wall.gates.indexOf(gate)]?.setY(-1);
    },
    dispose() {
      for (const { mesh } of pieces) mesh?.geometry.dispose();
      material.dispose();
      blocks.dispose();
      scene.remove(group);
    },
  };
}
