// Draws the shared land round the camera: ground in squares that get finer the closer they are, trees, grass, and
// a ring of standing stones at every place that is still to be built. All numbers come from land.js by way of
// four workers, so nothing here holds up a frame.
import { createKit, createRandom } from '../kings-landing/shared/kit.js';
import { createTrees, createMeadow } from '../kings-landing/shared/plants.js';
import { WIND, windOf } from '../kings-landing/shared/wind.js';
import { createSnow } from './snow.js';
import { createWilds } from './wilds.js';
import { detailData, FIELDS, SIZE } from './fields.js';
import { createIce } from './ice.js';
import { STONE } from './stone.js';

const RES = 48; // cells along the side of a square
const ROOT = 28800; // metres, the largest squares
const LEAF = 56.25; // the smallest
const SPLIT = 1.6; // a square is divided when it is nearer than this many times its size
const FINE_LEAF = 112.5; // the same two for regions that are built on the shared ground
const FINE_SPLIT = 2.8;
const BLOCK = 1440; // squares of trees
const TREE_SIZE = 8; // numbers per tree, see trees() in land.js
const REACH = 260; // metres from the shore up to which the sea knows its distance

function createWorkers(url, start) {
  let next = 0;
  // The first worker keeps the ground coming, the second does the long jobs, the third the grass close by, the fourth that further away.
  const slots = [0, 1, 2, 3].map(() => {
    const slot = { worker: null, open: new Map(), tries: 0, timer: 0 };
    const run = () => {
      const worker = (slot.worker = new Worker(url, { type: 'module' }));
      let ready = false;
      // Without its land the world is empty, so a worker that could not be loaded is started again, with all its jobs.
      const fail = (reason) => {
        if (slot.worker !== worker) return;
        if (ready || slot.tries >= 6) {
          console.error('land worker:', reason ?? 'could not be loaded');
          return;
        }
        worker.terminate();
        slot.worker = null;
        slot.timer = setTimeout(run, 300 * 2 ** slot.tries++);
      };
      worker.onerror = (e) => fail(e.message);
      worker.onmessage = ({ data: { id, result, state, reason } }) => {
        if (state === 'failed') fail(reason);
        else if (state === 'ready') ready = true;
        else {
          slot.open.get(id).resolve(result);
          slot.open.delete(id);
        }
      };
      worker.postMessage({ job: 'start', options: start });
      for (const [id, { job, options }] of slot.open) worker.postMessage({ id, job, options });
    };
    run();
    return slot;
  });
  return {
    ask: (job, options, which = 0) =>
      new Promise((resolve) => {
        const { open, worker } = slots[which];
        open.set(++next, { resolve, job, options });
        worker?.postMessage({ id: next, job, options });
      }),
    dispose() {
      for (const slot of slots) {
        clearTimeout(slot.timer);
        slot.worker?.terminate();
        slot.worker = null;
      }
    },
  };
}

function detailMap(THREE) {
  const map = new THREE.DataTexture(detailData(), SIZE, SIZE, THREE.RGBAFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}

/** Broken rock; plain grey until a worker has made it, see stone.js. */
function stoneMap(THREE) {
  const map = new THREE.DataTexture(new Uint8Array(STONE * STONE * 4).fill(150), STONE, STONE, THREE.RGBAFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}

/** Where the middle of the Wall is (red, z) and how high it is there (green), from west to east. */
function wallMap(THREE, wall) {
  const count = 1024;
  const data = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const x = wall.from + ((i + 0.5) / count) * (wall.to - wall.from);
    data.set([wall.centre(x), wall.crown(x)], i * 2);
  }
  const map = new THREE.DataTexture(data, count, 1, THREE.RGFormat, THREE.FloatType);
  map.needsUpdate = true;
  // The sun shines through a breach.
  map.userData.refresh = () => {
    for (let i = 0; i < count; i++) data[i * 2 + 1] = wall.wounds.now(wall.from + ((i + 0.5) / count) * (wall.to - wall.from));
    map.needsUpdate = true;
  };
  return map;
}

function groundMaterial(THREE, kit, { eye, holes, mouths, stone, shingle, wall, shade, weather }) {
  const wallLine = wall ? { landWall: { value: shade }, landWallEnds: { value: new THREE.Vector2(wall.from, wall.to) } } : {};
  const detail = kit.own(detailMap(THREE));
  const material = kit.material({ vertexColors: true, roughness: 1 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, windOf(THREE), wallLine, weather, { landEye: eye, landHoles: holes, landMouths: mouths, landDetail: { value: detail }, landStone: { value: stone }, landShingle: { value: shingle } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float low;
        attribute vec4 grow;
        attribute vec2 crag;
        varying vec2 vCrag; // how rocky the shore is (2 = trodden, neither sand nor shingle), how close a volcano
        uniform vec3 landEye;
        uniform float landSize;
        varying vec3 vLand;
        varying vec3 vUp;
        varying vec4 vGrow; // snow, wood, fields, sand`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        // Far squares take over from near ones without a jump: heights slide to the coarser grid first.
        vec3 landAt = (modelMatrix * vec4(position, 1.0)).xyz;
        transformed.y = mix(position.y, low, smoothstep(1.45, 1.95, distance(landAt, landEye) / (float(${SPLIT}) * landSize)));
        vLand = vec3(landAt.x, transformed.y, landAt.z);
        vUp = normal;
        vGrow = grow;
        vCrag = crag;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D landDetail;
        uniform float landWet;
        uniform vec4 landHoles[4];
        uniform vec4 landMouths[8]; // two for each cave: x, z, sine and cosine of the way it looks; half its width, floor, height, depth
        varying vec3 vLand;
        varying vec3 vUp;
        varying vec4 vGrow; // snow, wood, fields, sand
        varying vec2 vCrag;
        ${WIND}
        ${FIELDS}
        vec4 landMix(vec2 p, float size, float which) {
          vec4 a = texture2D(landDetail, mat2(0.8, 0.6, -0.6, 0.8) * p / size);
          vec4 b = texture2D(landDetail, mat2(0.29, -0.957, 0.957, 0.29) * p / (size * 1.37));
          return mix(a, b, smoothstep(0.35, 0.65, which));
        }
        uniform sampler2D landStone;
        ${wall ? 'uniform sampler2D landWall;\n        uniform vec2 landWallEnds;' : ''}
        uniform sampler2D landShingle;
        vec2 landHash(vec2 p);
        vec4 landRock(vec2 size, float side, float top, vec2 off) {
          return mix(mix(texture2D(landStone, vLand.xy / size + off), texture2D(landStone, vLand.zy / size + off.yx + 0.31), side), texture2D(landStone, vLand.xz / size + off), top);
        }
        // The same picture on an upright face, seen from the south or the east, whichever fits.
        vec4 landFace(vec2 size, float side) {
          return mix(texture2D(landDetail, vLand.xy / size), texture2D(landDetail, vLand.zy / size + 0.31), side);
        }
        vec2 landHash(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `
        // Regions that are loaded bring their own ground.
        for (int i = 0; i < 4; i++) {
          vec4 hole = landHoles[i];
          if (vLand.x > hole.x && vLand.z > hole.y && vLand.x < hole.z && vLand.z < hole.w) discard;
        }
        // The face of a rock stands open where a cave begins, see builder/caves.js.
        for (int i = 0; i < 8; i += 2) {
          vec4 way = landMouths[i], size = landMouths[i + 1];
          vec2 from = vLand.xz - way.xy;
          float across = abs(from.x * way.w - from.y * way.z) / size.x, inwards = -dot(from, way.zw);
          if (across < 1.0 && inwards > -12.0 && inwards < size.w && vLand.y > size.y + 0.4 && vLand.y < size.y + size.z * (1.0 - pow(across, 2.6))) discard;
        }
        #include <color_fragment>
        float landRange = length(vViewPosition);
        vec2 p = vLand.xz;
        // Every size is two copies turned apart and mixed by a third, and it fades out before its repeats could
        // line up into a pattern in the distance.
        vec4 d4 = texture2D(landDetail, p / 5300.0);
        vec4 d3 = landMix(p, 730.0, d4.b);
        vec4 d2 = mix(vec4(0.5), landMix(p + 40.0, 97.0, d3.b), 1.0 - smoothstep(1800.0, 7000.0, landRange));
        vec4 d1 = mix(vec4(0.5), landMix(p, 13.0, d3.r), 1.0 - smoothstep(350.0, 1900.0, landRange));
        // Up close: clods, tufts and grains.
        float close = 1.0 - smoothstep(25.0, 170.0, landRange);
        vec4 d0 = close > 0.0 ? mix(vec4(0.5), landMix(p + 7.0, 2.7, d2.b), close) : vec4(0.5);
        float closest = 1.0 - smoothstep(6.0, 45.0, landRange);
        vec4 dd = closest > 0.0 ? mix(vec4(0.5), landMix(p + 3.0, 0.61, d1.b), closest) : vec4(0.5);
        float mottle = d1.b * 0.22 + d2.b * 0.3 + d3.b * 0.28 + d4.b * 0.2;
        float steep = 1.0 - normalize(vUp).y;

        // Fields: patches with straight edges, each with its own crop; see fields.js.
        float farmed = 0.0;
        float near = 1.0 - smoothstep(4000.0, 9000.0, landRange);
        if (vGrow.b > 0.03 && near > 0.0) {
          vec3 field = fieldAt(p, texture2D(landDetail, p / 5300.0).rg);
          float crop = fieldDice(field.yz, 2).x;
          // Rows of plants or furrows, and the lanes the carts use.
          float turnTo = fieldDice(field.yz, 2).y * 3.14159;
          float row = dot(p, vec2(cos(turnTo), sin(turnTo)));
          float inside = smoothstep(3.6, 6.5, field.x);
          float rows = (0.5 + 0.5 * cos(row * 5.2 + (d1.b - 0.5) * 2.0)) * (1.0 - smoothstep(40.0, 190.0, landRange));
          float beds = (0.5 + 0.5 * cos(row * 0.52)) * (1.0 - smoothstep(500.0, 1700.0, landRange));
          float lane = smoothstep(0.93, 0.99, abs(fract(row / 21.0) - 0.5) * 2.0) * (1.0 - smoothstep(300.0, 1000.0, landRange));
          vec3 tone = cropTone(crop);
          tone *= mix(1.0, (1.0 - 0.42 * rows) * (0.9 + 0.2 * beds) * mix(1.0, 0.62, lane), inside);
          // A hedge along the edge: bushes in a row, light on top, with their shadow to the north-east.
          float bushes = 0.55 * d1.b + 0.45 * (landRange < 1400.0 ? landMix(p + 19.0, 7.3, d2.b).b : 0.5);
          float hedge = smoothstep(3.2, 1.5, field.x + (bushes - 0.5) * 3.4);
          float shaded = smoothstep(7.5, 3.0, fieldAt(p + vec2(-2.4, 2.4), texture2D(landDetail, p / 5300.0).rg).x) * step(landRange, 2500.0);
          tone *= 1.0 - 0.45 * shaded * (1.0 - hedge);
          tone = mix(tone, vec3(0.045, 0.07, 0.018) * (0.45 + 1.5 * bushes), hedge);
          diffuseColor.rgb = mix(diffuseColor.rgb, tone, vGrow.b * near * 0.8 * (1.0 - smoothstep(0.03, 0.1, steep)));
          farmed = vGrow.b * near;
        }
        diffuseColor.rgb *= mix(vec3(0.62, 0.66, 0.6), vec3(1.4, 1.34, 1.28), mottle);
        // Growth on open land: tufts, bare spots, gusts that run over the grass, and shade between the blades.
        float green = (1.0 - vGrow.a) * (1.0 - vGrow.r) * smoothstep(1.5, 5.0, vLand.y);
        diffuseColor.rgb *= mix(1.0, 0.5 + 0.55 * d0.b + 0.45 * dd.b, green * max(close, 0.001));
        diffuseColor.rgb *= 1.0 + green * (1.0 - vGrow.g) * 0.42 * (windAt(p) - 0.38) * (1.0 - smoothstep(500.0, 2500.0, landRange));
        diffuseColor.rgb *= mix(1.0, 0.7, green * (1.0 - smoothstep(30.0, 170.0, landRange)));
        // Seen from the air open land is not a carpet: tussocks, patches of taller and drier grass, bushes.
        float open = green * (1.0 - vGrow.g) * (1.0 - smoothstep(0.12, 0.25, steep));
        float aloft = smoothstep(90.0, 260.0, landRange);
        if (open > 0.02 && aloft > 0.0) {
          float seen = 1.0 - smoothstep(1500.0, 4200.0, landRange);
          vec4 tuft = landMix(p + 63.0, 34.0, d3.g);
          float dryer = smoothstep(0.5, 0.78, d2.b * 0.55 + d3.b * 0.25 + tuft.b * 0.2);
          vec3 grassy = diffuseColor.rgb * mix(vec3(0.78, 0.84, 0.72), vec3(1.42, 1.22, 0.92), dryer);
          grassy *= 0.62 + 0.76 * mix(0.5, tuft.b, seen) * (0.55 + 0.9 * d1.b);
          diffuseColor.rgb = mix(diffuseColor.rgb, grassy, open * aloft * (1.0 - 0.75 * farmed));
          // Single bushes with a lit side and a shadow, until they are smaller than a point of the picture.
          float dots = open * aloft * (1.0 - smoothstep(900.0, 2300.0, landRange)) * (1.0 - farmed);
          if (dots > 0.02) {
            float crowd = smoothstep(0.42, 0.75, d3.b * 0.5 + d2.r * 0.5);
            for (int k = 0; k < 2; k++) {
              float grid = k == 0 ? 11.0 : 19.0;
              vec2 q = p / grid + float(k) * 0.37;
              vec2 cell = floor(q);
              vec2 roll = fieldDice(mod(cell, 4000.0), 5 + k);
              if (roll.x > 0.16 + 0.5 * crowd) continue;
              vec2 more = fieldDice(mod(cell, 4000.0), 9 + k);
              float r = (0.09 + 0.13 * more.y) * (0.85 + 0.5 * d1.b);
              vec2 off = q - cell - 0.28 - 0.44 * vec2(more.x, roll.y);
              float shadow = smoothstep(r * 1.25, r * 0.6, length(off - vec2(0.8, -0.8) * r));
              float crown = smoothstep(r, r * 0.8, length(off));
              float lit = 0.75 + 0.55 * dot(off / r, vec2(-0.7, 0.7)) + (d1.r - 0.5) * 0.8;
              diffuseColor.rgb *= 1.0 - 0.42 * shadow * dots;
              diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.05, 0.075, 0.02), vec3(0.1, 0.1, 0.03), more.x) * lit, crown * dots);
            }
          }
        }
        // Tree tops from afar: light and shade.
        diffuseColor.rgb *= mix(1.0, 0.45 + 1.1 * d2.b, vGrow.g * 0.8);

        // Sand: ripples on the backs of the dunes, larger waves, dark grains in the hollows, pans of cracked clay.
        float sand = smoothstep(0.25, 0.7, vGrow.a + (d2.b - 0.5) * 0.3) + smoothstep(4.0, 2.2, vLand.y) * (1.0 - vGrow.r) * smoothstep(0.75, 0.35, vCrag.x + (d2.b - 0.5) * 0.5);
        sand = min(sand, 1.0);
        vec2 landSlope = vec2(0.0);
        float landGloss = 0.0;
        float landSpark = 0.0;
        float landWetness = 0.0;
        float slush = 0.0;
        float run = dot(p, windWay), wide = dot(p, vec2(-windWay.y, windWay.x));
        if (sand > 0.01) {
          float lee = smoothstep(0.075, 0.13, steep);
          float warp = (d2.b - 0.5) * 9.0 + (d1.b - 0.5) * 3.2;
          float a = (run + warp * 0.35 + (d0.b - 0.5) * 0.35) * 14.0;
          float b = (run + warp * 0.55) * 1.9;
          // The sea smooths a beach; only dunes are rippled all over.
          float combed = mix(0.3, 1.0, vGrow.a);
          float fineRipple = combed * (1.0 - smoothstep(12.0, 75.0, landRange)) * (1.0 - lee) * (0.45 + 0.9 * d1.b);
          float broadRipple = combed * (1.0 - smoothstep(90.0, 420.0, landRange)) * (1.0 - lee);
          landSlope += windWay * (0.55 * fineRipple * (cos(a) + 0.35 * cos(2.0 * a + 0.8)) + 0.26 * broadRipple * (cos(b) + 0.4 * cos(2.0 * b + 0.8)));
          vec3 grain = mix(vec3(0.44, 0.29, 0.135), vec3(0.62, 0.45, 0.25), 0.2 + 0.8 * mottle);
          grain = mix(grain, vec3(0.5, 0.27, 0.12), 0.45 * smoothstep(0.45, 0.8, d4.b * 0.6 + d3.b * 0.4));
          grain *= 1.0 - 0.17 * fineRipple * (0.5 - 0.5 * sin(a)) - 0.1 * broadRipple * (0.5 - 0.5 * sin(b));
          grain *= 0.86 + 0.28 * mix(0.5, landHash(mod(floor(p * 90.0), 997.0)).x, closest);
          grain *= mix(1.0, 1.1, lee);
          // Clay pans lie in the flats between the dunes.
          float pan = smoothstep(0.6, 0.72, d3.b * 0.65 + d2.b * 0.35) * (1.0 - smoothstep(0.004, 0.02, steep)) * vGrow.a;
          if (pan > 0.01) {
            vec2 q = p / 0.9 + (d0.rg - 0.5) * 0.35;
            vec2 base = floor(q);
            float first = 9.0, second = 9.0;
            for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
              vec2 c = base + vec2(float(i), float(j));
              float far = length(c + 0.1 + 0.8 * landHash(mod(c, 997.0)) - q);
              if (far < first) { second = first; first = far; } else second = min(second, far);
            }
            float crack = smoothstep(0.02, 0.085, second - first);
            float seen = 1.0 - smoothstep(20.0, 110.0, landRange);
            grain = mix(grain, mix(vec3(0.36, 0.25, 0.145), vec3(0.5, 0.375, 0.24), d1.b) * mix(1.0, 0.42 + 0.58 * crack, seen), pan);
            landSlope *= 1.0 - pan;
          }
          diffuseColor.rgb = mix(diffuseColor.rgb, grain, sand);
          landSlope *= sand;
          landSpark = sand * 0.5;
          // What the last high tide left behind, and sand that is still wet.
          float beach = sand * (1.0 - vGrow.a);
          float tideline = smoothstep(0.35, 0.0, abs(vLand.y - 1.75 - (d1.b - 0.5) * 1.1 - (d2.b - 0.5) * 0.8)) * smoothstep(0.4, 0.6, d0.b * 0.6 + dd.b * 0.4) * (1.0 - smoothstep(60.0, 260.0, landRange));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.06, 0.05, 0.025), beach * tideline * 0.7);
          // Shells and small round stones, most of them along that line.
          if (beach > 0.01 && landRange < 45.0) {
            vec2 cell = floor(p * 6.0);
            vec2 roll = landHash(mod(cell, 997.0));
            vec2 o = fract(p * 6.0) - 0.3 - 0.4 * landHash(mod(cell + 71.0, 997.0));
            float turn = roll.y * 6.28;
            o = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * o * vec2(1.0, 1.5);
            float size = 0.1 + 0.2 * fract(roll.y * 7.0);
            float lies = step(roll.x, 0.05 + 0.3 * smoothstep(0.9, 0.0, abs(vLand.y - 1.6))) * smoothstep(size, size * 0.8, length(o)) * beach * (1.0 - smoothstep(25.0, 45.0, landRange));
            float shade = fract(roll.x * 91.0);
            diffuseColor.rgb = mix(diffuseColor.rgb, shade < 0.4 ? vec3(0.62, 0.56, 0.48) * (0.75 + 0.25 * cos(o.x * 60.0)) : mix(vec3(0.16, 0.15, 0.14), vec3(0.36, 0.3, 0.25), shade), lies);
            landSlope = mix(landSlope, mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * o * -4.0, lies);
          }
          float wetness = beach * smoothstep(1.15, 0.3, vLand.y + (d1.b - 0.5) * 0.6);
          landGloss = wetness * 0.75;
          landSlope *= 1.0 - 0.6 * wetness;
          landSpark *= 1.0 - wetness;
        }

        // Dead leaves and needles under the trees.
        float litter = vGrow.g * (1.0 - vGrow.r) * max(close, 0.3);
        if (litter > 0.01) {
          vec3 fallen = vec3(0.105, 0.066, 0.032) * (0.6 + 0.8 * d0.b);
          vec2 lying = vec2(0.0);
          // Single leaves in three layers, each turned its own way, until they are too small to be seen.
          if (closest > 0.0) for (int k = 0; k < 3; k++) {
            vec2 q = p * (6.5 + 1.7 * float(k)) + float(k) * 13.7;
            vec2 cell = floor(q);
            vec2 dice = landHash(mod(cell, 997.0)), more = landHash(mod(cell + 31.0, 997.0));
            vec2 off = q - cell - 0.3 - 0.4 * dice;
            vec2 way = vec2(cos(more.x * 6.283), sin(more.x * 6.283));
            off = vec2(dot(off, way), dot(off, vec2(-way.y, way.x)));
            float blade = smoothstep(0.05, -0.03, abs(off.y) - 0.19 * (1.0 - off.x * off.x * 9.0)) * step(abs(off.x), 0.333) * closest * step(0.12, dice.x);
            vec3 dry = more.y < 0.4 ? vec3(0.24, 0.125, 0.045) : more.y < 0.75 ? vec3(0.3, 0.2, 0.075) : vec3(0.15, 0.1, 0.055);
            fallen = mix(fallen * (1.0 - 0.3 * blade), dry * (0.65 + 0.6 * dice.y) * (1.0 - 0.35 * smoothstep(0.03, 0.0, abs(off.y))), blade);
            lying = mix(lying, (dice - 0.5) * 0.9 + vec2(-way.y, way.x) * off.y * 2.5, blade);
          }
          float strewn = litter * smoothstep(0.24, 0.5, d1.b * 0.6 + d0.b * 0.4);
          diffuseColor.rgb = mix(diffuseColor.rgb, fallen, strewn * 0.92);
          landSlope += lying * strewn;
          // Moss in cushions where it stays damp.
          float moss = vGrow.g * (1.0 - vGrow.r) * smoothstep(0.52, 0.68, d2.b * 0.6 + d1.g * 0.4) * max(close, 0.3);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.095, 0.02) * (0.55 + 0.6 * d0.b + 0.5 * dd.b), moss * 0.85);
          landSlope += (dd.rg - 0.5) * 0.8 * moss * closest;
        }

        // Rock where it is too steep for soil, in tilted layers.
        float bare = smoothstep(0.13, 0.27, steep + (d2.b - 0.5) * 0.14 + (d3.b - 0.5) * 0.08);
        float fold = (d3.b - 0.5) * 60.0;
        vec3 upright = normalize(vUp);
        float side = smoothstep(0.4, 0.6, abs(upright.x) / (abs(upright.x) + abs(upright.z) + 0.0001));
        float top = smoothstep(0.62, 0.8, upright.y);
        vec2 stoneSlope = vec2(0.0); // along the face and up it
        // Shingle: stones the surf has rounded, large ones and small ones between them.
        float shingle = min(vCrag.x, 1.0) * smoothstep(1.7, 1.3, vCrag.x) * (1.0 - vGrow.r) * smoothstep(7.0, 3.4, vLand.y + (d2.b - 0.5) * 5.0) * smoothstep(0.25, 0.6, vCrag.x + (d2.b - 0.5) * 0.5);
        if (shingle > 0.01) {
          // The same heap at two sizes, in patches, so that it never repeats itself.
          vec4 fist = texture2D(landShingle, p / 5.3);
          vec4 head = texture2D(landShingle, vec2(p.y, -p.x) / 13.0 + 0.3);
          float coarse = smoothstep(0.47, 0.56, d2.b * 0.5 + d1.b * 0.5);
          vec4 heap4 = mix(fist, vec4(head.r, head.g, head.b, head.a), coarse);
          vec2 roundness = mix(fist.rg - 0.5, vec2(-(head.g - 0.5), head.r - 0.5), coarse);
          vec3 heap = mix(vec3(0.11, 0.108, 0.105), vec3(0.37, 0.35, 0.31), heap4.b);
          heap = mix(heap, vec3(0.27, 0.19, 0.145) * (0.6 + heap4.b), 0.55 * smoothstep(0.55, 0.62, fract(heap4.b * 5.0)) * smoothstep(0.4, 0.6, d1.r));
          heap *= heap4.a * heap4.a * 1.25;
          heap *= 1.0 - 0.6 * vCrag.y;
          landSlope += roundness * 5.5 * shingle * (1.0 - smoothstep(40.0, 200.0, landRange));
          float soaked = smoothstep(1.7, 0.4, vLand.y + (d1.b - 0.5) * 0.8);
          diffuseColor.rgb = mix(diffuseColor.rgb, heap * mix(1.0, 0.6, soaked), shingle);
          landGloss = max(landGloss, soaked * shingle * 0.6);
          landSpark *= 1.0 - shingle;
        }
        vec4 strata = mix(vec4(0.5), texture2D(landDetail, vec2((p.x - p.y) / 1900.0, (vLand.y + 0.16 * p.x + fold) / 310.0)), 1.0 - 0.6 * smoothstep(3000.0, 9000.0, landRange));
        vec3 stone = mix(vec3(0.085, 0.076, 0.066), vec3(0.25, 0.225, 0.195), strata.b * 0.6 + d1.b * 0.15 + d2.b * 0.25);
        if (bare > 0.01) {
          // Everything on a face is laid over the face itself, not looked down upon, so that nothing is drawn out.
          vec4 f3 = landFace(vec2(170.0, 120.0), side);
          vec4 f2 = landFace(vec2(41.0, 31.0), side);
          vec4 f1 = landFace(vec2(9.7, 7.9), side);
          vec4 f0 = mix(vec4(0.5), landFace(vec2(1.9, 1.6), side), 1.0 - smoothstep(30.0, 150.0, landRange));
          // The same broken rock four times, from whole walls down to chips; what is too small to see drops out.
          vec4 huge = landRock(vec2(530.0, 410.0), side, top, vec2(0.0));
          vec4 wall = landRock(vec2(121.0, 97.0), side, top, vec2(0.13, 0.57));
          vec4 block = landRock(vec2(27.0, 23.0), side, top, vec2(0.37, 0.81));
          vec4 chip = landRock(vec2(5.3, 4.7), side, top, vec2(0.71, 0.29));
          vec4 weigh = vec4(smoothstep(150.0, 900.0, landRange), 1.0 - 0.6 * smoothstep(1500.0, 5000.0, landRange), 1.0 - smoothstep(350.0, 1300.0, landRange), 1.0 - smoothstep(60.0, 240.0, landRange));
          // Beds of harder and softer stone, bent a little.
          float level = vLand.y + (f3.b - 0.5) * 22.0 + (f2.b - 0.5) * 3.0 + (p.x - p.y) * 0.035;
          float beds = texture2D(landDetail, vec2(level / 83.0, 0.37)).b;
          float thin = mix(0.5, texture2D(landDetail, vec2(level / 14.0, 0.71)).b, 1.0 - smoothstep(700.0, 2600.0, landRange));
          float value = 0.5 + (beds - 0.5) * 1.05 + (thin - 0.5) * 0.45 + (f2.b - 0.5) * 0.2 + (f0.b - 0.5) * 0.15 + dot(vec4(huge.b, wall.b, block.b, chip.b) - 0.5, weigh * vec4(0.45, 0.5, 0.45, 0.35));
          value = clamp(value, 0.0, 1.0);
          float warmStone = smoothstep(0.35, 0.7, d4.b);
          vec3 low = mix(vec3(0.085, 0.083, 0.08), vec3(0.12, 0.092, 0.07), warmStone);
          vec3 high = mix(vec3(0.31, 0.305, 0.295), vec3(0.36, 0.3, 0.225), warmStone * 0.6 + beds * 0.3);
          stone = mix(mix(low, high, value), stone, smoothstep(2500.0, 9000.0, landRange) * 0.5);
          vec4 open = mix(vec4(1.0), vec4(huge.a, wall.a, block.a, chip.a) * 1.35, weigh * vec4(0.55, 0.6, 0.75, 0.6));
          stone *= clamp(open.x * open.y * open.z * open.w, 0.12, 1.3);
          stoneSlope += (huge.rg - 0.5) * 1.3 * weigh.x + (wall.rg - 0.5) * 1.7 * weigh.y + (block.rg - 0.5) * 1.6 * weigh.z + (chip.rg - 0.5) * 1.1 * weigh.w + (f0.rg - 0.5) * 0.4;
          stone = mix(stone, stone * vec3(0.36, 0.33, 0.34), vCrag.y);
          // The rock of the desert is sandstone.
          stone = mix(stone, stone * vec3(1.95, 1.36, 0.88) + vec3(0.03, 0.014, 0.0), smoothstep(0.15, 0.6, vGrow.a));
          // Seen from afar a coast falls into wide pale, dark and rusty stretches, crossed by a few thick beds.
          float stretch = landFace(vec2(640.0, 210.0), side).b * 0.7 + f3.b * 0.3;
          stone *= mix(0.6, 1.24, smoothstep(0.34, 0.64, stretch));
          stone = mix(stone, stone * vec3(1.12, 0.92, 0.74), smoothstep(0.5, 0.66, landFace(vec2(430.0, 330.0), side).r));
          stone *= 1.0 - 0.34 * smoothstep(0.56, 0.64, texture2D(landDetail, vec2(level / 210.0, 0.13)).b);
          // Lichen, water that runs down, grass on the ledges.
          float streak = landFace(vec2(6.5, 90.0), side).b;
          stone *= 0.86 + 0.26 * smoothstep(0.3, 0.6, streak);
          stone = mix(stone, vec3(0.3, 0.29, 0.17) * (0.6 + 0.8 * f0.b), 0.3 * smoothstep(0.6, 0.78, f1.b * 0.6 + f2.r * 0.4));
          float ledge = smoothstep(0.42, 0.22, steep) * smoothstep(0.5, 0.66, f2.b * 0.5 + f1.b * 0.5) * (1.0 - vGrow.a) * smoothstep(7.0, 13.0, vLand.y);
          stone = mix(stone, vec3(0.1, 0.125, 0.035) * (0.5 + f0.b), ledge * 0.55);
          // Chalk: a pale tone that is neither snow nor sand makes white cliffs, stained where water runs down.
          float chalk = smoothstep(0.4, 0.52, vColor.b) * (1.0 - vGrow.r) * (1.0 - vGrow.a);
          if (chalk > 0.0) {
            float grey = dot(stone, vec3(0.33));
            vec3 white = mix(vec3(0.4, 0.385, 0.35), vec3(0.8, 0.785, 0.74), smoothstep(0.05, 0.3, grey)) * (0.72 + 0.5 * f0.b);
            white *= mix(vec3(1.0), vec3(0.62, 0.6, 0.5), smoothstep(0.55, 0.72, streak) * 0.7);
            stone = mix(stone, white, chalk * (1.0 - 0.8 * ledge));
          }
          // Below the tide line rock is dark, slippery and green.
          float tide = smoothstep(3.0, 0.9, vLand.y + (f1.b - 0.5) * 2.4);
          stone = mix(stone, stone * vec3(0.4, 0.42, 0.36) + vec3(0.004, 0.012, 0.0), tide);
          landGloss = max(landGloss * (1.0 - bare), tide * bare * 0.7);
        }
        // Dark, not green: the rock of a volcano, in thin level layers of its own colours.
        float lava = smoothstep(0.1, 0.07, vColor.g) * smoothstep(-0.001, 0.0015, vColor.r - vColor.g);
        if (lava > 0.0) {
          float thin = landMix(vec2(vLand.y * 1.3 + fold * 0.12, (p.x + p.y) * 0.06), 23.0, 0.5).b;
          vec3 burnt = vColor.rgb * (0.45 + 1.0 * d1.b + 0.7 * thin) + vec3(0.028, 0.008, 0.002) * smoothstep(0.55, 0.8, thin);
          stone = mix(stone, burnt, lava);
        }
        // Turf that clings to a cliff is darker than a meadow.
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.062, 0.088, 0.026) * (0.6 + 0.8 * d0.b), 0.75 * min(vCrag.x, 1.0) * smoothstep(0.02, 0.09, steep) * (1.0 - sand) * smoothstep(6.0, 10.0, vLand.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, stone, bare);
        // Snow lies on everything that is not a cliff.
        float snow = smoothstep(0.32, 0.6, vGrow.r + (d2.b - 0.5) * 0.35 + (d3.b - 0.5) * 0.3) * (1.0 - smoothstep(0.17, 0.33, steep + (d2.b - 0.5) * 0.12)) * (1.0 - 0.35 * vGrow.g);
        // Fire takes the snow away and leaves wet black earth, puddles and a dirty rim of slush.
        float landFar = smoothstep(640.0, 730.0, landRange) * smoothstep(2700.0, 2300.0, landRange);
        landFar = landFar > 0.0 ? landFar * burnFar(p + (d2.rg - 0.5) * 16.0) : 0.0;
        float landCold = snow;
        float landMelt = snow > 0.01 ? (landRange < 760.0 ? meltAt(p) : 0.0) + landFar : 0.0;
        if (landMelt > 0.0) {
          float thaw = landMelt + (d1.b - 0.5) * 0.34 + (d0.b - 0.5) * 0.16;
          float open = smoothstep(0.2, 0.42, thaw) * snow;
          float pool = smoothstep(0.46, 0.6, d2.b * 0.5 + d1.b * 0.5) * (1.0 - smoothstep(0.03, 0.09, steep)) * smoothstep(0.4, 0.7, landMelt);
          vec3 mud = mix(vec3(0.05, 0.038, 0.026), vec3(0.115, 0.09, 0.055), d0.b * 0.6 + dd.b * 0.4);
          mud = mix(mud, vec3(0.1, 0.095, 0.04), 0.55 * smoothstep(0.5, 0.7, d1.b * 0.5 + d0.b * 0.5));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(mud, vec3(0.03, 0.032, 0.034), pool), open);
          landSlope = mix(landSlope, (d0.rg - 0.5) * 0.9 * (1.0 - pool), open);
          landWetness = open * mix(0.45, 1.0, pool);
          snow *= 1.0 - open;
          slush = smoothstep(0.02, 0.24, thaw) * snow;
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.7, 0.745, 0.8) * (0.86 + 0.2 * mottle), snow);
        if (snow > 0.01) {
          // Wind carves snow into long ridges and polishes the bare spots between them to ice.
          vec4 ridge = texture2D(landDetail, vec2(run / 27.0 + d2.r * 0.5, wide / 6.5 + d2.g * 0.6));
          vec4 crust = texture2D(landDetail, vec2(run / 4.6 + d1.r * 0.4, wide / 1.25));
          float ridges = 1.0 - smoothstep(130.0, 650.0, landRange);
          float crusts = 1.0 - smoothstep(18.0, 110.0, landRange);
          vec2 carve = (windWay * (ridge.r - 0.5) * 0.35 + vec2(-windWay.y, windWay.x) * (ridge.g - 0.5) * 2.6) * ridges + (windWay * (crust.r - 0.5) * 0.3 + vec2(-windWay.y, windWay.x) * (crust.g - 0.5) * 1.9) * crusts;
          carve += (dd.rg - 0.5) * 0.35;
          float ice = smoothstep(0.62, 0.74, d3.b * 0.7 + d2.b * 0.3) * (1.0 - smoothstep(0.02, 0.06, steep)) * snow;
          landSlope = mix(landSlope, carve * (1.0 - 0.85 * ice), snow);
          // Hollows are bluer than crests.
          float hollow = (1.0 - ridge.b) * ridges * 0.6 + (1.0 - crust.b) * crusts * 0.4;
          vec3 firn = mix(vec3(0.84, 0.88, 0.93), vec3(0.46, 0.58, 0.76), hollow * 0.95 + 0.2 * (1.0 - d3.b));
          vec3 blue = mix(vec3(0.2, 0.36, 0.46), vec3(0.42, 0.58, 0.66), d1.b * 0.6 + 0.4 * d0.b);
          // White veins where the ice has cracked.
          blue = mix(blue, vec3(0.75, 0.84, 0.9), smoothstep(0.05, 0.0, abs(d1.b - 0.5)) * 0.6 + smoothstep(0.04, 0.0, abs(d2.b - 0.48)) * 0.5);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(firn, blue, ice), snow * 0.95);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.33, 0.36), slush * 0.6);
          landGloss = max(ice, slush * 0.5);
          landSpark = max(landSpark * (1.0 - snow), snow * (1.0 - ice)) * (1.0 - slush);
        }
        landGloss = max(landGloss, landWetness);
        // Loose sand and powder snow that the wind drives over the ground in long wisps.
        float loose = max(sand * vGrow.a, snow) * (1.0 - smoothstep(60.0, 420.0, landRange));
        if (loose > 0.01) {
          float wisp = texture2D(windMap, vec2(run / 95.0 - windTime * 0.16, wide / 13.0 + (d2.b - 0.5) * 0.4)).g * 0.6 + texture2D(windMap, vec2(run / 38.0 - windTime * 0.42, wide / 5.0 + d1.b * 0.3)).g * 0.4;
          wisp = smoothstep(0.56, 0.8, wisp) * smoothstep(0.35, 0.75, windAt(p)) * loose;
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.7, 0.53, 0.32), vec3(0.95, 0.97, 1.0), snow), wisp * 0.5);
          landSlope *= 1.0 - wisp * 0.7;
        }
        // Where a fire has been: ash and charcoal, and a glow that dies away.
        vec2 landBurn = landRange < 760.0 ? burnAt(p + (d1.rg - 0.5) * 3.5) * smoothstep(750.0, 680.0, landRange) : vec2(0.0);
        landBurn.x += landFar * (1.0 - landCold);
        landBurn.x = smoothstep(0.15, 0.7, landBurn.x + (d1.b - 0.5) * 0.35);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.014, 0.012, 0.011), vec3(0.085, 0.08, 0.075), smoothstep(0.55, 0.85, d0.b * 0.5 + d1.b * 0.5)), landBurn.x * 0.94);
        vec3 landGlow = vec3(2.6, 0.48, 0.05) * landBurn.y * smoothstep(0.45, 0.75, d0.b * 0.6 + d1.b * 0.4 + 0.16 * sin(windTime * 3.0 + d1.r * 40.0));
        // Rain darkens everything and stands in the hollows.
        if (landWet > 0.0) {
          float level = 1.0 - smoothstep(0.02, 0.09, steep);
          float puddle = landWet * level * smoothstep(0.6, 0.67, d2.b * 0.55 + d1.b * 0.45 + (d0.b - 0.5) * 0.1) * (1.0 - snow) * (1.0 - smoothstep(60.0, 260.0, landRange));
          diffuseColor.rgb *= 1.0 - landWet * (1.0 - snow) * mix(0.2, 0.1, sand);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.145, 0.15), puddle * 0.8);
          landSlope *= 1.0 - puddle;
          landGloss = max(landGloss, max(puddle, landWet * 0.42 * (1.0 - snow)));
        }
        // Wet sand at the water's edge.
        diffuseColor.rgb *= mix(0.55, 1.0, smoothstep(0.1, 1.7, vLand.y + d1.b));`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += landGlow;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.16, landGloss);')
      // The shadow map ends a few hundred metres from the camera, the shadow of the Wall does not.
      .replace('#include <lights_fragment_begin>', !wall ? '#include <lights_fragment_begin>' : THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `$&
        {
          vec3 sun = (vec4(directionalLight.direction, 0.0) * viewMatrix).xyz;
          vec2 at = texture2D(landWall, vec2((vLand.x - landWallEnds.x) / (landWallEnds.y - landWallEnds.x), 0.5)).rg;
          float far = (at.x - vLand.z) / (abs(sun.z) < 1e-3 ? 1e-3 : sun.z);
          for (int k = 0; k < 3; k++) {
            at = texture2D(landWall, vec2((vLand.x + sun.x * far - landWallEnds.x) / (landWallEnds.y - landWallEnds.x), 0.5)).rg;
            far = (at.x - vLand.z) / (abs(sun.z) < 1e-3 ? 1e-3 : sun.z);
          }
          float hit = vLand.x + sun.x * far;
          if (far > 0.0 && far < 9000.0 && hit > landWallEnds.x && hit < landWallEnds.y) directLight.color *= smoothstep(-3.0, 3.0 + far * 0.012, vLand.y + sun.y * far - at.y);
        }`))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          // Single grains and crystals that catch the sun; which ones do depends on where one looks from.
          float glint = landSpark * (1.0 - smoothstep(14.0, 95.0, landRange));
          if (glint > 0.01) {
            float grid = landRange < 22.0 ? 38.0 : landRange < 45.0 ? 17.0 : 8.0;
            vec2 grainAt = floor(p * grid);
            vec2 roll = landHash(mod(grainAt, 991.0));
            vec2 within = fract(p * grid) - 0.5;
            vec3 facet = normalize(vec3(roll.x - 0.5, 0.75, roll.y - 0.5));
            vec3 halfway = normalize(directionalLights[0].direction + geometryViewDir);
            float hit = smoothstep(0.988, 0.999, dot(facet, normalize((vec4(halfway, 0.0) * viewMatrix).xyz)));
            reflectedLight.directSpecular += directLight.color * hit * glint * smoothstep(0.42, 0.1, length(within)) * 1.7;
          }
        #endif`)
      .replace('#include <normal_fragment_maps>', `
        float rough = mix(0.16, 0.3, bare) * (1.0 - 0.6 * snow);
        vec2 bumps = (d1.rg - 0.5) * 0.55 * (1.0 - smoothstep(60.0, 500.0, landRange)) + (d2.rg - 0.5) * 0.7 + (d3.rg - 0.5) * 0.45 * bare + (d0.rg - 0.5) * 0.8 * (1.0 - sand) + (dd.rg - 0.5) * 0.8 * (1.0 - sand);
        normal = normalize((viewMatrix * vec4(normalize(normalize(vUp) - vec3(bumps.x, 0.0, bumps.y) * rough - vec3(landSlope.x, 0.0, landSlope.y) * 0.5 * (1.0 - bare) - mix(vec3(0.0, stoneSlope.y, 0.0) + stoneSlope.x * (side > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0)), vec3(stoneSlope.x, 0.0, stoneSlope.y), top) * 0.62 * bare * (1.0 - snow)), 0.0)).xyz);`);
    // Hidden from clone(), which would try to write the textures out as text.
    Object.defineProperty(material.userData, 'shader', { value: shader, configurable: true });
  };
  return material;
}

/**
 * @param options.map parsed map.json, options.land from createLand(map, regions)
 * @param options.regions the regions of the world; those with modules_ loaded cover the ground with their own
 * @param options.weather { landWet } uniform, how wet the rain has made everything, see weather.js
 */
export function createGround(THREE, { scene, map, land, regions, traces = null, quality = 'medium', weather = { landWet: { value: 0 } } }) {
  const kit = createKit(THREE, 'land');
  scene.add(kit.group);
  const workers = createWorkers(new URL('./land-worker.js', import.meta.url), {
    map,
    regions: regions.map(({ origin, half_size, outworks, place, layout, base, terrain_path }) => ({ origin, half_size, outworks, place, layout, terrain: base + terrain_path })),
  });

  // ---------- Ground ----------
  const eye = { value: new THREE.Vector3() };
  const holes = { value: Array.from({ length: 4 }, () => new THREE.Vector4(1, 1, 0, 0)) };
  const mouths = { value: Array.from({ length: 8 }, () => new THREE.Vector4(1, 1, 1, 0)) };
  const cliff = kit.own(stoneMap(THREE));
  const shingle = kit.own(stoneMap(THREE));
  workers.ask('stone', {}, 1).then((made) => {
    for (const [map, data] of [[cliff, made.rock], [shingle, made.shingle]]) {
      map.image.data.set(data);
      map.needsUpdate = true;
    }
  });
  const ice = land.wall && createIce(THREE, { scene, wall: land.wall, ground: land.getHeight, stone: cliff });
  const shade = land.wall && kit.own(wallMap(THREE, land.wall));
  const template = groundMaterial(THREE, kit, { eye, holes, mouths, stone: cliff, shingle, wall: land.wall, shade, weather });
  // One material per size of square: the shader needs to know the size.
  const materials = new Map();
  const guests = regions.filter((r) => r.ground === 'shared');
  const careful = (x, z, size) => guests.some(({ origin: [ox, oz], half_size: [w, d], outworks }) => [[-w, -d, w, d], outworks].some((r) => r && x < ox + r[2] && x + size > ox + r[0] && z < oz + r[3] && z + size > oz + r[1]));
  const materialFor = (size) => {
    if (!materials.has(size)) {
      const material = kit.own(template.clone());
      material.onBeforeCompile = (shader, renderer) => {
        template.onBeforeCompile(shader, renderer);
        shader.uniforms.landSize = { value: size };
      };
      material.customProgramCacheKey = () => 'shared-land';
      materials.set(size, material);
    }
    return materials.get(size);
  };
  // The same ground for the sheet of deep snow, which finds its own shape: `head` and `body` go into its vertex shader.
  const snowMaterial = (uniforms, head, body) => {
    const material = kit.own(template.clone());
    material.onBeforeCompile = (shader, renderer) => {
      template.onBeforeCompile(shader, renderer);
      Object.assign(shader.uniforms, uniforms, { landSize: { value: 1 } });
      const cut = (text, from, to, into) => {
        const [a, b] = [text.indexOf(from), text.indexOf(to)];
        return text.slice(0, a) + into + text.slice(b + to.length);
      };
      shader.vertexShader = cut(shader.vertexShader, '// Far squares take over', 'vCrag = crag;', body)
        .replace('attribute float low;', '').replace('attribute vec4 grow;', '').replace('attribute vec2 crag;', '')
        .replace('void main() {', `${head}\nvoid main() {`)
        .replace('#include <color_vertex>', 'vColor = vec3(1.0);')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);');
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', `uniform sampler2D traceMap;
          uniform vec3 tracePlace;
          varying vec4 vSnow;
          float snowTread(vec2 p) { vec4 t = texture2D(traceMap, (p - tracePlace.xy) / tracePlace.z); return t.g * 0.3 * (1.0 - t.r) - 0.9 * t.r; }
          void main() {`)
        .replace('float ice = smooth', 'float ice = 0.0 * smooth') // it lies too deep for that
        .replace('// Loose sand and powder', `{
            if (vSnow.w < 0.03) discard;
            // Trodden snow is denser and bluer, and its walls lie in their own shade.
            float down = clamp(-snowTread(p), 0.0, 1.0);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.27, 0.38, 0.56) * (0.8 + 0.4 * d0.b), down * 0.8);
            landSpark *= 1.0 - down;
            landGloss *= 1.0 - down;
          }
          // Loose sand and powder`)
        .replace('#include <lights_physical_fragment>', `{
            vec2 p = vLand.xz;
            float e = tracePlace.z / 1024.0;
            vec2 tread = vec2(snowTread(p + vec2(e, 0.0)) - snowTread(p - vec2(e, 0.0)), snowTread(p + vec2(0.0, e)) - snowTread(p - vec2(0.0, e))) / (2.0 * e) * vSnow.z;
            vec3 upward = (vec4(normal, 0.0) * viewMatrix).xyz;
            normal = normalize((viewMatrix * vec4(normalize(upward / max(0.3, upward.y) - vec3(vSnow.x + tread.x, 0.0, vSnow.y + tread.y)), 0.0)).xyz);
          }
          #include <lights_physical_fragment>`);
    };
    material.customProgramCacheKey = () => 'shared-land-snow';
    return material;
  };
  const snow = traces && createSnow(THREE, { scene: kit.group, workers, material: snowMaterial, traces });
  const side = RES + 1;
  const faces = [];
  for (let j = 0; j < RES; j++) {
    for (let i = 0; i < RES; i++) {
      const a = j * side + i;
      faces.push(a, a + side, a + 1, a + side, a + side + 1, a + 1);
    }
  }
  for (let e = 0; e < 4; e++) {
    for (let i = 0; i < RES; i++) {
      const [a, b] = [i, i + 1].map((k) => [k, side * RES + k, k * side, k * side + RES][e]);
      const c = side * side + e * side + i;
      if (e === 0 || e === 3) faces.push(a, b, c, b, c + 1, c);
      else faces.push(a, c, b, b, c, c + 1);
    }
  }
  const index = new THREE.BufferAttribute(new Uint16Array(faces), 1);

  const tiles = new Map();
  let asked = 0;
  let turn = 0;
  function tile(x, z, size) {
    const key = `${size},${x},${z}`;
    let entry = tiles.get(key);
    if (!entry) tiles.set(key, (entry = { x, z, size, fine: careful(x, z, size), state: 'new', mesh: null, used: 0 }));
    entry.used = turn;
    return entry;
  }
  async function build(entry) {
    entry.state = 'asked';
    asked++;
    const data = await workers.ask('tile', { x: entry.x, z: entry.z, size: entry.size, res: RES });
    asked--;
    entry.state = 'ready';
    if (data.empty) return;
    const g = new THREE.BufferGeometry();
    for (const [name, width] of [['position', 3], ['normal', 3], ['color', 3], ['low', 1], ['crag', 2]]) g.setAttribute(name, new THREE.BufferAttribute(data[name], width));
    g.setAttribute('grow', new THREE.BufferAttribute(data.grow, 4, true));
    g.setIndex(index);
    g.computeBoundingSphere();
    // The shader slides between grids at a distance that follows from the size and from how early squares divide.
    const mesh = new THREE.Mesh(g, materialFor(entry.fine ? (entry.size * FINE_SPLIT) / SPLIT : entry.size));
    mesh.position.set(entry.x, 0, entry.z);
    mesh.updateMatrixWorld();
    mesh.matrixAutoUpdate = false;
    mesh.receiveShadow = true;
    mesh.visible = false;
    kit.group.add(mesh);
    entry.mesh = mesh;
  }

  let missing = [];
  function visit(x, z, size) {
    const entry = tile(x, z, size);
    const { x: ex, y: ey, z: ez } = eye.value;
    const d = Math.hypot(Math.max(x - ex, 0, ex - x - size), Math.max(z - ez, 0, ez - z - size), Math.max(0, ey - 1200));
    if (entry.state !== 'ready') {
      if (entry.state === 'new') missing.push([entry, d / size]);
      return false;
    }
    if (size > (entry.fine ? FINE_LEAF : LEAF) && d < (entry.fine ? FINE_SPLIT : SPLIT) * size && (entry.mesh || size > 3600)) {
      const half = size / 2;
      const parts = [[x, z], [x + half, z], [x, z + half], [x + half, z + half]];
      const before = shown.length;
      let whole = true;
      for (const [px, pz] of parts) whole = visit(px, pz, half) && whole;
      if (whole) return true;
      shown.length = before; // not all quarters are here yet: keep the whole square for now
    }
    shown.push(entry);
    return true;
  }
  let shown = [];
  function layGround() {
    turn++;
    for (const entry of shown) if (entry.mesh) entry.mesh.visible = false;
    shown = [];
    missing = [];
    for (let x = -land.half; x < land.half; x += ROOT) for (let z = -land.half; z < land.half; z += ROOT) visit(x, z, ROOT);
    for (const entry of shown) if (entry.mesh) entry.mesh.visible = true;
    missing.sort((a, b) => a[1] - b[1]);
    for (const [entry] of missing) {
      if (asked >= 6) break;
      build(entry);
    }
    if (tiles.size > 700) {
      for (const [key, entry] of tiles) {
        if (entry.state !== 'ready' || turn - entry.used < 600) continue;
        if (entry.mesh) {
          kit.group.remove(entry.mesh);
          entry.mesh.geometry.dispose();
        }
        tiles.delete(key);
      }
    }
  }

  // ---------- Distance to the coast, for shallows and surf ----------
  const FINE = { count: 512, size: 6144 };
  const texture = (count) => {
    const map = kit.own(new THREE.DataTexture(new Uint16Array(count * count * 2).fill(THREE.DataUtils.toHalfFloat(1)), count, count, THREE.RGFormat, THREE.HalfFloatType));
    map.magFilter = map.minFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    return map;
  };
  const fine = texture(FINE.count);
  const coarse = texture(1024);
  const shore = {
    map: { value: fine },
    bounds: { value: new THREE.Vector4(1e7, 1e7, 1, 1) },
    reach: { value: REACH },
    wide: { value: coarse },
    wideBounds: { value: new THREE.Vector4(-land.half, -land.half, land.half * 2, land.half * 2) },
  };
  const fill = (map, data) => {
    const { data: to } = map.image;
    for (let i = 0; i < data.length; i++) to[i] = THREE.DataUtils.toHalfFloat(data[i]);
    map.needsUpdate = true;
  };
  workers.ask('shore', { x: -land.half, z: -land.half, size: land.half * 2, count: 1024, reach: REACH, open: 700 }, 1).then(({ data }) => fill(coarse, data));
  const coast = { x: Infinity, z: Infinity, busy: false };
  async function layShore() {
    const { x, z } = eye.value;
    if (coast.busy || Math.hypot(x - coast.x, z - coast.z) < 700) return;
    coast.busy = true;
    const step = FINE.size / FINE.count;
    const [cx, cz] = [Math.round(x / step) * step, Math.round(z / step) * step];
    const { data } = await workers.ask('shore', { x: cx - FINE.size / 2, z: cz - FINE.size / 2, size: FINE.size, count: FINE.count, reach: REACH }, 1);
    fill(fine, data);
    shore.bounds.value.set(cx - FINE.size / 2, cz - FINE.size / 2, FINE.size, FINE.size);
    Object.assign(coast, { x: cx, z: cz, busy: false });
  }

  // ---------- Trees and grass ----------
  const forest = createTrees(THREE, kit, [], { terrain: land, quality, streaming: true });
  const VIEW = { low: 2200, medium: 3600, high: 5200, extreme: 6600 }[quality] ?? 3600;
  const blocks = new Map();
  let planting = 0;
  async function plant(key, x, z) {
    const block = { x, z, trees: null, gone: false };
    blocks.set(key, block);
    planting++;
    const { list: trees } = await workers.ask('trees', { x, z, size: BLOCK }, 1);
    planting--;
    if (block.gone || !trees.length) return;
    // In any order, so that a part of the list is an even thinning of the whole.
    const random = createRandom(trees.length);
    const swap = new Float32Array(TREE_SIZE);
    for (let i = trees.length / TREE_SIZE - 1; i > 0; i--) {
      const [a, b] = [i * TREE_SIZE, Math.floor(random() * (i + 1)) * TREE_SIZE];
      swap.set(trees.subarray(a, a + TREE_SIZE));
      trees.copyWithin(a, b, b + TREE_SIZE);
      trees.set(swap, b);
    }
    block.count = trees.length / TREE_SIZE;
    block.trees = forest.add(trees);
  }
  function layForest() {
    const { x, y, z } = eye.value;
    const view = y > 3600 ? 0 : VIEW;
    const away = (b) => Math.hypot(b.x + BLOCK / 2 - x, b.z + BLOCK / 2 - z);
    for (const [key, block] of blocks) {
      if (away(block) > VIEW + BLOCK * 1.3) {
        block.gone = true;
        block.trees?.remove();
        blocks.delete(key);
      } else if (block.trees) {
        const d = away(block);
        block.trees.mesh.visible = d < view + BLOCK * 0.8;
        block.trees.mesh.count = Math.ceil(block.count * (d < 2600 ? 1 : d < 4200 ? 0.75 : 0.5));
      }
    }
    if (!view) return;
    const wanted = [];
    for (let i = Math.floor((x - view) / BLOCK); i * BLOCK < x + view; i++) {
      for (let j = Math.floor((z - view) / BLOCK); j * BLOCK < z + view; j++) {
        const spot = { x: i * BLOCK, z: j * BLOCK };
        if (!blocks.has(`${i},${j}`) && away(spot) < view + BLOCK * 0.5) wanted.push([away(spot), `${i},${j}`, spot]);
      }
    }
    wanted.sort((a, b) => a[0] - b[0]);
    for (const [, key, spot] of wanted.slice(0, 2 - planting)) plant(key, spot.x, spot.z);
  }

  const meadow = createMeadow(THREE, kit, {
    terrain: land,
    trees: forest,
    quality,
    texel: 1,
    fetch: (x, z, count, step) => workers.ask('turf', { x, z, count, step }, step > 1 ? 3 : 2),
    sample: land.growth,
  });
  const wilds = createWilds(THREE, kit, { land, quality, rock: cliff });

  // ---------- Standing stones at places still to be built ----------
  const random = createRandom(5);
  const stone = kit.own(new THREE.IcosahedronGeometry(1, 2));
  {
    // A weathered pillar: drawn out, flattened and dented.
    const p = stone.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const dent = 1 + 0.09 * Math.sin(v.x * 5 + v.y * 3) + 0.07 * Math.sin(v.z * 7 - v.y * 4);
      p.setXYZ(i, Math.sign(v.x) * Math.abs(v.x) ** 0.65 * dent, Math.sign(v.y) * Math.abs(v.y) ** 0.8, Math.sign(v.z) * Math.abs(v.z) ** 0.65 * dent);
    }
    stone.computeVertexNormals();
  }
  const open = land.sites;
  const granite = kit.material({ color: '#8b8880', roughness: 0.95 });
  const glow = kit.material({ color: '#000000', emissive: '#ffb35c', emissiveIntensity: 2.4 });
  for (const site of open) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      const [x, z] = [site.x + Math.cos(a) * 62, site.z + Math.sin(a) * 62];
      const tall = random.range(7, 11);
      const y = land.getHeight(x, z);
      kit.add(stone, granite, { x, y: y + tall * 0.72, z, sx: 3.2, sy: tall, sz: 1.9, ry: Math.PI / 2 - a + random.range(-0.15, 0.15), rz: random.range(-0.06, 0.06) });
      // A small fire bowl at the foot of every stone.
      kit.add(stone, glow, { x: x - Math.cos(a) * 5, y: y + 1.2, z: z - Math.sin(a) * 5, sx: 0.7, sy: 1.1, sz: 0.7 });
    }
  }
  const { update: _, dispose } = kit.finish();

  let wait = 0;
  return {
    shore,
    workers,
    snow,
    ice,
    /** The Wall has come down somewhere: its shadow has a gap. */
    breached: () => shade.userData.refresh(),
    /** Call every frame. */
    update(dt, { camera, time, bright = 1, roofed = false }) {
      eye.value.copy(camera.position);
      ice?.update(camera);
      let n = 0;
      for (const region of regions) {
        if (n === 4 || !region.covers) continue;
        const [x, z] = region.origin;
        const [w, d] = region.half_size;
        holes.value[n++].set(x - w + 3, z - d + 3, x + w - 3, z + d - 3);
      }
      for (; n < 4; n++) holes.value[n].set(1, 1, 0, 0);
      let m = 0;
      for (const { layout, origin: [ox, oz], modules_ } of regions) for (const cave of (modules_.length && layout.caves) || []) {
        if (m === 8) break;
        const a = (cave.facing_deg * Math.PI) / 180;
        mouths.value[m++].set(cave.at[0] + ox, cave.at[1] + oz, Math.sin(a), Math.cos(a));
        mouths.value[m++].set(cave.wide / 2, cave.floor, cave.high, cave.deep);
      }
      for (; m < 8; m += 2) mouths.value[m + 1].set(0.001, 0, 0, 0);
      if ((wait -= dt) <= 0) {
        wait = 0.12;
        layGround();
        layForest();
        layShore();
      }
      forest.update(camera, time);
      meadow.update(camera);
      wilds.update(camera, dt, bright, roofed);
    },
    /** Resolves when the ground, coast and trees round a point are there, or after `limit` milliseconds. */
    async settle(position, limit = 9000) {
      const end = performance.now() + limit;
      eye.value.copy(position);
      while (ice?.update({ position }, 4)) await new Promise((resolve) => setTimeout(resolve, 0));
      do {
        layGround();
        layForest();
        layShore();
        await new Promise((resolve) => setTimeout(resolve, 30));
      } while (performance.now() < end && (missing.length || asked || planting || coast.busy || Math.hypot(position.x - coast.x, position.z - coast.z) > 700));
    },
    dispose() {
      workers.dispose();
      ice?.dispose();
      scene.remove(kit.group);
      dispose();
    },
  };
}
