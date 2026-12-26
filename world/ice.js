// Draws the Wall (its maths are in wall.js): one long strip of ice from the northern foot over the walkway to the
// southern foot, in pieces that get finer as one comes closer. The shader breaks it into facets, cracks and frozen
// meltwater, lays snow on its ledges and leaves the gates open.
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

  function shape(x0, step, rows) {
    const columns = Math.round(PIECE / step) + 1;
    const across = columns + 2; // one more on each side for even light, folded in afterwards to close the seams
    // Offsets of the walkway from north to south, with their height above it.
    const top = [[-HALF, PARAPET], [-HALF + 1.2, PARAPET], [-HALF + 1.6, 0], [0, 0], [HALF - 1.6, 0], [HALF - 1.2, PARAPET], [HALF, PARAPET]];
    const down = rows * 2 + top.length;
    const place = new Float32Array(across * down * 3);
    const brink = new Float32Array(across * down * 2);
    for (let i = 0; i < across; i++) {
      const x = Math.min(wall.to, Math.max(wall.from, x0 + (i - 1) * step));
      const [middle, slant, crown] = [wall.centre(x), wall.slant(x), wall.crown(x)];
      for (let j = 0; j < down; j++) {
        let [off, y] = [0, 0];
        if (j >= rows && j < rows + top.length) {
          const [o, rise] = top[j - rows];
          off = o;
          const worn = rise && 0.9 * (noise(x / 2.6, o + 50) - 0.5) + 0.9 * (noise(x / 9, o + 9) - 0.5);
          y = crown + rise + worn + (rise ? 1.6 * Math.max(0, noise(x / 27, o + 31) - 0.45) : 0);
        } else {
          const side = j < rows ? -1 : 1;
          const t = side < 0 ? j / rows : (down - 1 - j) / rows;
          const foot = Math.max(-26, ground(x, middle + (side * wall.half(x, crown - 200)) / slant));
          y = mix(foot - 7, crown + PARAPET, t);
          off = side * (wall.half(x, y) + relief(x, y, side, foot, crown));
        }
        const n = i * down + j;
        place.set([x - x0, y, middle + off / slant], n * 3);
        brink.set([off, y - crown], n * 2);
      }
    }
    const normal = new Float32Array(place.length);
    const at = (i, j, k) => place[(i * down + j) * 3 + k];
    for (let i = 0; i < across; i++) {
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
    for (const [i, from] of [[0, 1], [across - 1, across - 2]]) {
      for (let j = 0; j < down; j++) {
        const n = (from * down + j) * 3;
        const off = brink[(from * down + j) * 2];
        place.set([place[n], place[n + 1] - (Math.abs(off) < HALF ? 3 : 0), place[n + 2] - Math.sign(off) * Math.min(5, Math.abs(off))], (i * down + j) * 3);
        normal.set(normal.subarray(n, n + 3), (i * down + j) * 3);
      }
    }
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
    geometry.setIndex(index);
    geometry.computeBoundingSphere();
    return geometry;
  }

  const gates = { value: Array.from({ length: 4 }, (_, k) => {
    const g = wall.gates[k];
    return g ? new THREE.Vector4(g.at, g.half, Math.max(0, ground(g.at, wall.centre(g.at))), g.high) : new THREE.Vector4(0, -1, 0, 0);
  }) };
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { iceStone: { value: stone }, iceGates: gates });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 brink;\nvarying vec3 vIce;\nvarying vec2 vBrink;\nvarying vec3 vIceUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIce = (modelMatrix * vec4(position, 1.0)).xyz;\nvBrink = brink;\nvIceUp = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D iceStone;
        uniform vec4 iceGates[4];
        varying vec3 vIce;
        varying vec2 vBrink;
        varying vec3 vIceUp;
        float iceGloss;
        float iceGlow;
        vec2 iceSlope;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        for (int k = 0; k < 4; k++) {
          vec4 g = iceGates[k];
          vec2 q = vec2(abs(vIce.x - g.x), vIce.y - g.z);
          // An upright opening with a round head.
          if (q.x < g.y && (q.y < g.w - g.y || length(vec2(q.x, q.y - g.w + g.y)) < g.y)) discard;
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float side = sign(vBrink.x);
          float level = step(abs(vBrink.x), ${(HALF - 1.5).toFixed(1)}) * smoothstep(-1.5, -0.4, vBrink.y);
          vec2 w = level > 0.5 ? vIce.xz : vec2(vIce.x * side, vIce.y);
          float range = distance(cameraPosition, vIce);
          vec4 huge = texture2D(iceStone, w / vec2(118.0, 190.0));
          vec4 block = texture2D(iceStone, w / vec2(41.0, 73.0) + 0.37);
          vec4 chip = texture2D(iceStone, w / vec2(12.0, 19.0) + 0.61);
          vec4 fine = texture2D(iceStone, w / vec2(3.1, 4.3) + 0.13);
          float close = smoothstep(260.0, 60.0, range);
          // Meltwater that froze on its way down, in long smooth tongues.
          float run = texture2D(iceStone, vec2(w.x / 23.0 + block.r * 0.05, w.y / 420.0)).b;
          float tongue = smoothstep(0.52, 0.66, run) * (1.0 - level);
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
          iceSlope = (huge.rg - 0.5) * 1.1 + (block.rg - 0.5) * 1.3 * (1.0 - 0.5 * tongue) + (chip.rg - 0.5) * 1.0 * (1.0 - tongue) + (fine.rg - 0.5) * 0.8 * close * (1.0 - tongue);
          iceGloss = 0.35 + 0.65 * tongue;
          // Snow clings to whatever faces up.
          float lies = vIceUp.y * 1.6 + (0.5 - (block.g * 0.5 + chip.g * 0.5)) * 1.7 + 0.35 * (fine.b - 0.5);
          float snow = max(smoothstep(0.2, 0.46, lies), smoothstep(-2.4, -0.4, vBrink.y + chip.b));
          vec3 white = vec3(0.80, 0.84, 0.90) * (0.92 + 0.14 * fine.b);
          // Gravel is strewn on the walkway, or nobody could stand there.
          float grit = level * smoothstep(4.9, 3.2, abs(vBrink.x) + (texture2D(iceStone, vIce.xz / 14.0).b - 0.5) * 3.0) * (0.4 + 0.45 * smoothstep(0.3, 0.7, texture2D(iceStone, vIce.xz / 9.0).b));
          white = mix(white, vec3(0.20, 0.18, 0.165) * (0.5 + texture2D(iceStone, vIce.xz / 2.3).b), grit);
          ice = mix(ice, white, snow);
          iceSlope *= 1.0 - 0.6 * snow;
          iceGloss *= 1.0 - snow;
          iceGlow = (1.0 - snow) * (0.4 + 0.6 * deep);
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

  const pieces = [];
  for (let x = wall.from; x < wall.to; x += PIECE) pieces.push({ x, mesh: null, level: -1 });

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
    dispose() {
      for (const { mesh } of pieces) mesh?.geometry.dispose();
      material.dispose();
      scene.remove(group);
    },
  };
}
