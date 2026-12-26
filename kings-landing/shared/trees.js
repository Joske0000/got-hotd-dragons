// Draws trees. Close to the camera a tree has every twig and spray of leaves; at middle range a light version of
// the same tree; far away a picture of it, taken from the side it is seen from. The trees themselves are in
// species.js. All of them are "soft": nothing lands on a tree (see WORLD_MODULE_CONTRACT.md).
import { plantlifeOf } from './plantlife.js';
import { createPools } from './pools.js';
import { growShrub, paintFoliage, SPECIES, treeShape, VARIANTS } from './species.js';
import { THROUGH, WIND, windOf } from './wind.js';

const paints = new WeakMap();
/** The painted leaves and bark, shared by everything that grows. */
export function foliageMap(THREE) {
  if (!paints.has(THREE)) paints.set(THREE, paintFoliage(THREE));
  return paints.get(THREE);
}

// The tint of an instance carries the snow on it: ten is added to red for every tenth of snow. What a fire has
// done to it goes on top, a thousand for every hundredth.
export const withSnow = (red, snow) => red + 10 * Math.round(Math.min(1, Math.max(0, snow)) * 10);
const SNOW = `
  float charred = floor(instanceColor.r / 1000.0);
  float snowLoad = floor((instanceColor.r - charred * 1000.0) / 10.0);
  vec3 leafTint = vec3(instanceColor.r - charred * 1000.0 - snowLoad * 10.0, instanceColor.gb);
  charred *= 0.01;
  snowLoad *= 0.1;`;

/** Material for everything made of the painted leaves and bark: one per kit. */
export function foliageMaterial(THREE, kit) {
  const map = foliageMap(THREE);
  const material = kit.material({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, roughness: 0.78, ...(map && { map, alphaTest: 0.42 }) });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, windOf(THREE));
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float part;
        attribute float flex;
        varying vec3 vPlant;
        varying vec3 vBough;
        varying float vChar;
        ${WIND}`)
      .replace('#include <color_vertex>', `
        vColor = color;
        vPlant = vec3(part, 0.0, normal.y);
        vBough = position + 40.0;
        vChar = 0.0;
        #ifdef USE_INSTANCING_COLOR
          ${SNOW}
          if (part > 0.5) vColor *= leafTint;
          // Heat takes the snow off a tree before the tree itself burns.
          snowLoad *= 1.0 - smoothstep(0.1, 0.6, meltAt((modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xz));
          vPlant.y = snowLoad * (1.0 - smoothstep(0.0, 0.12, charred));
          vChar = charred;
        #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 rootAt = instanceMatrix[3].xz;
          float gust = windAt(rootAt + position.xz);
          float beat = sin(windTime * 1.4 + rootAt.x * 0.21 + rootAt.y * 0.17);
          // The whole tree leans with the gust, boughs rock and leaves flutter.
          vec3 blow = vec3(windWay.x, 0.0, windWay.y) * flex * (gust * 0.34 + beat * 0.05);
          blow += vec3(sin(windTime * 2.3 + position.y * 1.7 + rootAt.x), 0.7 * sin(windTime * 2.9 + position.x * 1.9), cos(windTime * 2.1 + position.z * 1.8)) * flex * 0.045 * (0.4 + gust);
          // A dragon close by blows the crown aside.
          vec2 fromBody = rootAt + (mat3(instanceMatrix) * position).xz - windBody.xy;
          float bodyRange = length(fromBody) / max(windBody.z * 1.15, 0.1);
          if (bodyRange < 1.0) blow += vec3(fromBody.x, -0.15 * length(fromBody), fromBody.y) / max(length(fromBody), 0.5) * flex * windBody.w * (1.0 - bodyRange) * (1.6 + 0.5 * sin(windTime * 13.0 + position.y * 2.0));
          blow += part * 0.02 * (0.3 + gust) * sin(windTime * 9.0 + position.yzx * 23.0);
          transformed += blow * mat3(instanceMatrix) / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz);
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vPlant;
        varying vec3 vBough;
        varying float vChar;
        uniform vec4 windView;
        float clumpHash(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
        float clumps(vec3 p) {
          vec3 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(clumpHash(i), clumpHash(i + vec3(1, 0, 0)), f.x), mix(clumpHash(i + vec3(0, 1, 0)), clumpHash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(clumpHash(i + vec3(0, 0, 1)), clumpHash(i + vec3(1, 0, 1)), f.x), mix(clumpHash(i + vec3(0, 1, 1)), clumpHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }`)
      .replace('#include <map_fragment>', `
        // Crowns between the camera and the dragon open up, so that one can see it in a wood.
        if (windView.w > 0.0) {
          float t = dot(-vViewPosition, windView.xyz) / dot(windView.xyz, windView.xyz);
          if (t < 0.97) {
            float off = length(-vViewPosition - windView.xyz * max(t, 0.0)) / (windView.w * mix(0.45, 1.0, max(t, 0.0)));
            float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
            if (off < 0.72 + 0.4 * grain && smoothstep(0.97, 0.85, t) > grain) discard;
          }
        }
        #ifdef USE_MAP
          vec4 leafColor = texture2D(map, vMapUv);
          // Smaller copies of the picture lose their thin parts: keep crowns as full as they are up close.
          vec2 leafStep = fwidth(vMapUv) * 2048.0;
          leafColor.a = mix(1.0, leafColor.a * (1.0 + 0.22 * max(0.0, log2(max(leafStep.x, leafStep.y)))), step(0.5, vPlant.x));
          diffuseColor *= leafColor;
        #else
          vec4 leafColor = vec4(1.0);
        #endif`)
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
        float laden = vPlant.y * smoothstep(0.5, 1.1, vPlant.z * 0.8 + dot(leafColor.rgb, vec3(0.4))) * mix(0.55, 1.0, vPlant.x);
        // It lies in clumps; needles show between them.
        if (laden > 0.0) laden *= 0.25 + 0.75 * smoothstep(0.3, 0.62, clumps(vBough * 2.3) * 0.65 + clumps(vBough * 6.1) * 0.35);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.85, 0.92), laden * 0.9);
        float ember = 0.0;
        if (vChar > 0.0) {
          // Leaves curl up and are eaten away in patches with a glowing edge; wood turns to charcoal.
          float eaten = clumps(vBough * 1.6) * 0.6 + clumps(vBough * 5.3) * 0.4;
          float front = vChar * 1.25 - eaten;
          if (vPlant.x > 0.5 && front > 0.0) discard;
          float scorched = smoothstep(-0.3, -0.05, front);
          diffuseColor.rgb = mix(diffuseColor.rgb, vPlant.x > 0.5 ? vec3(0.05, 0.025, 0.012) : vec3(0.012, 0.011, 0.011) * (0.6 + eaten), scorched);
          float alight = smoothstep(0.02, 0.15, vChar) * smoothstep(1.0, 0.86, vChar);
          ember = alight * (vPlant.x > 0.5 ? smoothstep(-0.1, 0.0, front) : 0.55 * smoothstep(0.5, 0.75, clumps(vBough * 3.7 + vec3(0.0, vChar * 9.0, 0.0))));
        }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += ember * vec3(3.2, 0.75, 0.08);')
      // Both sides of a leaf keep the normal of the crown.
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (vPlant.x > 0.5) normal = normalize(vNormal);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nif (vPlant.x > 0.5) {${THROUGH(1.25, 0.12)}\n}`);
  };
  material.customProgramCacheKey = () => 'foliage-4';
  return material;
}

// ---------- Pictures of whole trees ----------
const TURNS = 8;
const LIFTS = [0.06, 0.62, 1.2]; // how high the picture was taken from, in radians
const CELL = 128;
const COLUMNS = TURNS * 2;
const ROWS = Math.ceil(SPECIES.length / 2) * LIFTS.length;
const albums = new WeakMap();

/** The album of pictures: { map, frames }; it is filled the first time a renderer comes by. */
function albumOf(THREE) {
  if (albums.has(THREE)) return albums.get(THREE);
  const frames = SPECIES.map((_, kind) => {
    const { centre, reach } = treeShape(THREE, kind, 0);
    return new THREE.Vector4(...centre, reach);
  });
  const target = new THREE.WebGLRenderTarget(COLUMNS * CELL, ROWS * CELL, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, samples: 4 });
  target.texture.anisotropy = 2;
  const album = { map: { value: target.texture }, frames: { value: frames }, done: false, take };
  function take(renderer) {
    album.done = true;
    const material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { map: { value: foliageMap(THREE) }, tone: { value: new THREE.Color() } },
      vertexShader: `attribute float part; attribute vec3 color; varying vec2 vAt; varying vec4 vTone;
        void main() { vAt = uv; vTone = vec4(color, part); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      // Bark is divided by the usual tint of the leaves, because the whole picture is tinted later.
      fragmentShader: `uniform sampler2D map; uniform vec3 tone; varying vec2 vAt; varying vec4 vTone;
        void main() {
          vec4 c = texture2D(map, vAt);
          if (vTone.a > 0.5 && c.a < 0.3) discard;
          gl_FragColor = vec4(sqrt(clamp(c.rgb * vTone.rgb / mix(max(tone, 0.12), vec3(1.0), step(0.5, vTone.a)), 0.0, 1.0)), 1.0);
        }`,
    });
    const scene = new THREE.Scene();
    const mesh = new THREE.Mesh(treeShape(THREE, 0, 0).near, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    const before = { target: renderer.getRenderTarget(), auto: renderer.autoClear, shadow: renderer.shadowMap.autoUpdate, color: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha() };
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = false;
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    SPECIES.forEach((s, kind) => {
      const { near } = treeShape(THREE, kind, 0);
      const { x, y, z, w } = frames[kind];
      mesh.geometry = near;
      material.uniforms.tone.value.set(s.tones[0]);
      Object.assign(camera, { left: -w, right: w, top: w, bottom: -w });
      camera.updateProjectionMatrix();
      for (let l = 0; l < LIFTS.length; l++) {
        for (let t = 0; t < TURNS; t++) {
          const a = (t / TURNS) * Math.PI * 2;
          camera.position.set(x + Math.cos(a) * Math.cos(LIFTS[l]) * 40, y + Math.sin(LIFTS[l]) * 40, z + Math.sin(a) * Math.cos(LIFTS[l]) * 40);
          camera.lookAt(x, y, z);
          target.viewport.set(((kind % 2) * TURNS + t) * CELL, (Math.floor(kind / 2) * LIFTS.length + l) * CELL, CELL, CELL);
          renderer.setRenderTarget(target);
          renderer.render(scene, camera);
        }
      }
    });
    renderer.setRenderTarget(before.target);
    renderer.setClearColor(before.color, before.alpha);
    renderer.autoClear = before.auto;
    renderer.shadowMap.autoUpdate = before.shadow;
    material.dispose();
  }
  albums.set(THREE, album);
  return album;
}

function pictureMaterial(THREE, kit, album, hole) {
  const material = kit.material({ color: 0xffffff, roughness: 1 });
  material.userData.straight = true;
  material.defines = { ...material.defines, USE_UV: '' };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, windOf(THREE), { treeAlbum: album.map, treeFrames: album.frames, plantHole: hole });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float kind;
        uniform vec4 treeFrames[${SPECIES.length}];
        uniform vec3 plantHole;
        varying vec4 vFrame;
        varying vec3 vMixes;
        varying vec3 vRight;
        varying vec3 vOver;
        varying vec3 vOut;
        varying float vChar;
        ${WIND}`)
      .replace('#include <color_vertex>', `${SNOW}
        vChar = charred;
        snowLoad *= (1.0 - smoothstep(0.1, 0.6, meltAt((modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xz))) * (1.0 - smoothstep(0.0, 0.12, charred));
        vColor = leafTint;`)
      .replace('#include <beginnormal_vertex>', `
        vec4 frame = treeFrames[int(kind + 0.5)];
        float treeSize = length(instanceMatrix[0].xyz);
        vec3 heart = (instanceMatrix * vec4(frame.xyz, 1.0)).xyz;
        vec3 toEye = normalize((inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz - heart);
        vec3 across = normalize(vec3(toEye.z, 0.0, -toEye.x));
        vec3 above = cross(toEye, across);
        vec3 objectNormal = toEye;
        // Which pictures show the tree from here.
        vec3 local = normalize(toEye * mat3(instanceMatrix));
        float turn = fract(atan(local.z, local.x) / 6.2831853) * ${TURNS}.0;
        float lift = clamp(asin(clamp(local.y, -1.0, 1.0)), ${LIFTS[0]}, ${LIFTS[2]});
        lift = lift < ${LIFTS[1]} ? (lift - ${LIFTS[0]}) / ${(LIFTS[1] - LIFTS[0]).toFixed(3)} : 1.0 + (lift - ${LIFTS[1]}) / ${(LIFTS[2] - LIFTS[1]).toFixed(3)};
        float page = floor(kind + 0.5);
        float low = min(floor(lift), 1.0);
        vFrame = vec4(mod(page, 2.0) * ${TURNS}.0, floor(page / 2.0) * ${LIFTS.length}.0 + low, floor(turn), mod(floor(turn) + 1.0, ${TURNS}.0));
        vMixes = vec3(smoothstep(0.15, 0.85, turn - floor(turn)), smoothstep(0.15, 0.85, lift - low), snowLoad);
        vRight = normalMatrix * across;
        vOver = normalMatrix * above;
        vOut = normalMatrix * toEye;`)
      .replace('#include <begin_vertex>', `
        float swing = (windAt(heart.xz) * 0.4 + 0.1 * sin(windTime * 1.4 + heart.x * 0.21)) * uv.y * uv.y * treeSize * 0.5;
        vec3 transformed = heart + (across * position.x + above * position.y) * frame.w * treeSize + vec3(windWay.x, 0.0, windWay.y) * swing;
        if (distance(instanceMatrix[3].xz, plantHole.xy) < plantHole.z) transformed = vec3(0.0);`)
      // Positions are in the space of the group already.
      .replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix * modelMatrix * vec4(transformed, 1.0);\ngl_Position = projectionMatrix * mvPosition;')
      .replace('#include <worldpos_vertex>', '')
      .replace('#include <shadowmap_vertex>', '');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D treeAlbum;
        varying vec4 vFrame;
        varying vec3 vMixes;
        varying vec3 vRight;
        varying vec3 vOver;
        varying vec3 vOut;
        varying float vChar;`)
      .replace('#include <map_fragment>', `
        vec2 leaf = (clamp(vUv, 0.01, 0.99) + vFrame.xy) / vec2(${COLUMNS}.0, ${ROWS}.0);
        vec2 leafStep = fwidth(vUv) * ${CELL}.0;
        vec2 dx = dFdx(vUv) / vec2(${COLUMNS}.0, ${ROWS}.0), dy = dFdy(vUv) / vec2(${COLUMNS}.0, ${ROWS}.0);
        vec2 one = vec2(vFrame.z / ${COLUMNS}.0, 0.0), two = vec2(vFrame.w / ${COLUMNS}.0, 0.0), up = vec2(0.0, 1.0 / ${ROWS}.0);
        vec4 view = mix(mix(textureGrad(treeAlbum, leaf + one, dx, dy), textureGrad(treeAlbum, leaf + two, dx, dy), vMixes.x),
          mix(textureGrad(treeAlbum, leaf + one + up, dx, dy), textureGrad(treeAlbum, leaf + two + up, dx, dy), vMixes.x), vMixes.y);
        // Colours are stored multiplied by how much of the point is covered.
        view.rgb /= max(view.a, 0.02);
        view.a *= 1.0 + 0.3 * max(0.0, log2(max(leafStep.x, leafStep.y)));
        if (view.a < 0.42) discard;
        diffuseColor.rgb *= view.rgb * view.rgb;
        if (vChar > 0.0) {
          float eaten = fract(sin(dot(floor(vUv * 34.0) + vFrame.xy, vec2(127.1, 311.7))) * 43758.5453);
          if (eaten < vChar * 0.8 && abs(vUv.x - 0.5) > 0.02 + 0.1 * eaten) discard;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.016, 0.014, 0.013), smoothstep(0.0, 0.35, vChar));
        }`)
      .replace('#include <normal_fragment_begin>', `
        vec2 bulge = (vUv - 0.5) * 2.0;
        float faceDirection = 1.0;
        vec3 normal = normalize(vRight * bulge.x * 0.9 + vOver * (bulge.y * 0.9 + 0.18) + vOut * sqrt(max(0.05, 1.0 - dot(bulge, bulge) * 0.8)));
        vec3 nonPerturbedNormal = normal;
        float laden = vMixes.z * smoothstep(0.3, 1.0, dot(normal, vOver) * 0.45 + dot(view.rgb * view.rgb, vec3(0.4)) + 0.42);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.83, 0.9), laden * 0.66);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${THROUGH(0.9, 0.12)}`);
  };
  material.customProgramCacheKey = () => 'tree-pictures-3';
  return material;
}

/**
 * @param trees list of { x, y, z, kind, size, ry, tint, color?, snow? }, or eight numbers per tree in that order
 *   (without color) in a Float32Array
 * @param options.streaming squares of trees come and go through add(list); `trees` may be empty
 * Returns { update(camera, time), add(list), sprig, leaves } - `sprig` is a handful of leaves for pots and ivy.
 */
export function createTrees(THREE, kit, trees, { terrain, quality = 'medium', streaming = false }) {
  const NEAR = { low: 45, medium: 65, high: 85, extreme: 88 }[quality] ?? 65;
  const MID = { low: 170, medium: 260, high: 340, extreme: 420 }[quality] ?? 260;
  const NEAR_CAP = { low: 50, medium: 90, high: 140, extreme: 220 }[quality] ?? 90;
  const MID_CAP = { low: 700, medium: 1300, high: 2000, extreme: 3600 }[quality] ?? 1300;
  const TILE = 1750;
  const SQUARE = 50;
  const KINDS = SPECIES.length * VARIANTS;
  const STRIDE = 8;

  const tones = SPECIES.map((s) => s.tones.map((c) => new THREE.Color(c)));
  const tint = new THREE.Color();
  const cells = new Map(); // squares of SQUARE metres: [block, tree, block, tree, ...]
  const keyOf = (x, z) => Math.floor(x / SQUARE) * 65536 + Math.floor(z / SQUARE);
  const { scars } = plantlifeOf(THREE);
  const nameOf = (x, z) => `${kit.group.name}|${x.toFixed(1)},${z.toFixed(1)}`;
  /** What the world remembers of a tree: { char, matrix if it lies }. */
  function scarOf(block, i) {
    if (!block.homes.has(i)) block.homes.set(i, nameOf(block.matrices[i * 16 + 12], block.matrices[i * 16 + 14]));
    const name = block.homes.get(i);
    if (!scars.has(name)) scars.set(name, { char: 0, matrix: null });
    scars.touch(name);
    return scars.get(name);
  }
  // Matrices and colours are worked out once per block of trees; moving about only copies them.
  function createBlock(list) {
    const flat = list instanceof Float32Array;
    const count = flat ? list.length / STRIDE : list.length;
    const block = { count, matrices: new Float32Array(count * 16), colors: new Float32Array(count * 3), forms: new Uint8Array(count), keys: new Set(), away: new Uint8Array(count), cards: [], homes: new Map() };
    for (let i = 0; i < count; i++) {
      const tree = flat ? null : list[i];
      const [x, y, z, kind, size, ry, shade, snow] = flat ? list.subarray(i * STRIDE, i * STRIDE + STRIDE) : [tree.x, tree.y, tree.z, tree.kind, tree.size, tree.ry, tree.tint, tree.snow ?? 0];
      const dice = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
      const [c, s] = [Math.cos(ry) * size, Math.sin(ry) * size];
      // No two trees are equally slender.
      const tall = size * (0.92 + 0.2 * ((dice * 7) % 1));
      block.matrices.set([c, 0, -s, 0, 0, tall, 0, 0, s, 0, c, 0, x, y, z, 1], i * 16);
      tint.copy(tree?.color ? tint.set(tree.color) : tones[kind][Math.floor(dice * tones[kind].length)]).multiplyScalar(shade * 1.25);
      block.colors.set([withSnow(Math.min(1.9, tint.r), snow), tint.g, tint.b], i * 3);
      block.forms[i] = kind * VARIANTS + (Math.floor(dice * 97) % VARIANTS);
      const scar = scars.size ? scars.get(nameOf(x, z)) : null;
      if (scar) {
        block.homes.set(i, nameOf(x, z));
        // One that was left while it burned has burnt out since, or it would glow for ever.
        if (scar.char > 0) {
          scar.char = 1;
          block.colors[i * 3] += 1000 * 100;
        }
        if (scar.matrix) {
          block.matrices.set(scar.matrix, i * 16);
          block.away[i] = 2;
        }
      }
      const key = keyOf(x, z);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(block, i);
      block.keys.add(key);
    }
    return block;
  }

  // Far: one picture per tree, folded away in the shader where the middle range takes over.
  const album = albumOf(THREE);
  const hole = { value: new THREE.Vector3(0, 0, -1) };
  const farMaterial = pictureMaterial(THREE, kit, album, hole);
  const card = new THREE.PlaneGeometry(2, 2);
  function pictures(block, indices) {
    const g = card.clone();
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 6, 0), 9);
    const kinds = new Float32Array(indices.length);
    const mesh = new THREE.InstancedMesh(g, farMaterial, indices.length);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(indices.length * 3), 3);
    indices.forEach((i, n) => {
      if (!block.away[i]) mesh.instanceMatrix.array.set(block.matrices.subarray(i * 16, i * 16 + 16), n * 16);
      mesh.instanceColor.array.set(block.colors.subarray(i * 3, i * 3 + 3), n * 3);
      kinds[n] = Math.floor(block.forms[i] / VARIANTS);
    });
    g.setAttribute('kind', new THREE.InstancedBufferAttribute(kinds, 1));
    block.cards.push({ mesh, place: new Map(indices.map((i, n) => [i, n])) });
    mesh.computeBoundingSphere();
    mesh.userData.soft = true;
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.onBeforeRender = (renderer) => album.done || album.take(renderer);
    kit.group.add(mesh);
    return mesh;
  }
  const count = streaming ? 0 : trees.length;
  if (count) {
    const block = createBlock(trees);
    const tiles = new Map();
    trees.forEach((tree, i) => {
      const key = `${Math.floor(tree.x / TILE)},${Math.floor(tree.z / TILE)}`;
      if (!tiles.has(key)) tiles.set(key, []);
      tiles.get(key).push(i);
    });
    for (const indices of tiles.values()) kit.own(pictures(block, indices).geometry);
  }

  const { pool, ...pools } = createPools(THREE, kit);
  const leaves = foliageMaterial(THREE, kit);
  const near = [];
  const middle = [];
  for (let form = 0; form < KINDS; form++) {
    const kind = Math.floor(form / VARIANTS);
    if (!streaming && !trees.some((t) => t.kind === kind)) continue;
    const shape = treeShape(THREE, kind, form % VARIANTS);
    near[form] = pool(shape.near, leaves, NEAR_CAP, true);
    middle[form] = pool(shape.middle, leaves, MID_CAP, true);
  }
  const copy = (to, block, i) => {
    const n = to.count++;
    to.matrix.set(block.matrices.subarray(i * 16, i * 16 + 16), n * 16);
    to.color.set(block.colors.subarray(i * 3, i * 3 + 3), n * 3);
  };

  const RINGS = 40;
  let radius = 0;
  function* gather(cx, cz, close) {
    const found = [];
    const rings = new Uint32Array(RINGS);
    const reach = Math.ceil(MID / SQUARE);
    const [ci, cj] = [Math.floor(cx / SQUARE), Math.floor(cz / SQUARE)];
    for (let a = ci - reach; a <= ci + reach; a++) {
      for (let b = cj - reach; b <= cj + reach; b++) {
        const cell = cells.get(a * 65536 + b);
        for (let k = 0; cell && k < cell.length; k += 2) {
          const m = cell[k].matrices;
          const o = cell[k + 1] * 16;
          const d = Math.hypot(m[o + 12] - cx, m[o + 14] - cz);
          if (d >= MID || cell[k].away[cell[k + 1]] === 1) continue;
          found.push([cell[k], cell[k + 1], d]);
          rings[Math.floor((d / MID) * RINGS)]++;
        }
      }
      yield;
    }
    // In thick forest the middle range ends sooner, so its pools never run out.
    radius = 0;
    for (let k = 0, sum = 0; k < RINGS && (sum += rings[k]) <= MID_CAP; k++) radius = ((k + 1) / RINGS) * MID;
    let n = 0;
    for (const [block, i, d] of found) {
      if (++n % 256 === 0) yield;
      if (d >= radius) continue;
      const form = block.forms[i];
      copy(d < close && near[form].count < NEAR_CAP ? near[form] : middle[form], block, i);
    }
  }

  // ---------- For whoever meets a tree ----------
  /** Changes a tree wherever it is drawn at the moment. */
  function touch(block, i, visit) {
    const [x, z] = [block.matrices[i * 16 + 12], block.matrices[i * 16 + 14]];
    for (const list of [near, middle]) {
      const entry = list[block.forms[i]];
      if (!entry) continue;
      const { mesh } = entry;
      for (const [count, matrix, color, shown] of [[mesh.count, mesh.instanceMatrix.array, mesh.instanceColor.array, true], [entry.count, entry.matrix, entry.color, false]]) {
        for (let n = 0; n < count; n++) {
          if (matrix[n * 16 + 12] !== x || matrix[n * 16 + 14] !== z) continue;
          visit(matrix, color, n);
          if (shown) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
        }
      }
    }
    for (const { mesh, place } of block.cards) {
      const n = place.get(i);
      if (n === undefined) continue;
      visit(mesh.instanceMatrix.array, mesh.instanceColor.array, n);
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    }
  }
  const heights = [];
  const heightOf = (form) => {
    if (heights[form] === undefined) {
      const { near: shape } = treeShape(THREE, Math.floor(form / VARIANTS), form % VARIANTS);
      shape.computeBoundingBox();
      heights[form] = shape.boundingBox.max.y;
    }
    return heights[form];
  };
  const forest = {
    group: kit.group,
    leaves,
    /** Calls visit(block, i, distance) for the trees within `reach` of a point of this group. */
    find(x, z, reach, visit) {
      for (let a = Math.floor((x - reach) / SQUARE); a <= Math.floor((x + reach) / SQUARE); a++) {
        for (let b = Math.floor((z - reach) / SQUARE); b <= Math.floor((z + reach) / SQUARE); b++) {
          const cell = cells.get(a * 65536 + b);
          for (let k = 0; cell && k < cell.length; k += 2) {
            const [block, i] = [cell[k], cell[k + 1]];
            if (block.away[i] === 1) continue;
            const d = Math.hypot(block.matrices[i * 16 + 12] - x, block.matrices[i * 16 + 14] - z);
            if (d < reach) visit(block, i, d);
          }
        }
      }
    },
    /** What a tree is like: place, form, height and radius of the trunk in metres, how charred it is. */
    about(block, i) {
      const m = block.matrices;
      const o = i * 16;
      const form = block.forms[i];
      const size = Math.hypot(m[o], m[o + 2]);
      return { x: m[o + 12], y: m[o + 13], z: m[o + 14], form, size, height: heightOf(form) * m[o + 5], trunk: SPECIES[Math.floor(form / VARIANTS)].trunk * size, char: Math.floor(block.colors[i * 3] / 1000) / 100, lies: block.away[i] === 2, matrix: m.slice(o, o + 16), color: block.colors.slice(i * 3, i * 3 + 3) };
    },
    /** Takes a tree away, for good or until it is put back with put(). */
    hide(block, i) {
      block.away[i] = 1;
      touch(block, i, (matrix, _, n) => matrix.fill(0, n * 16, n * 16 + 12));
    },
    /** Puts a tree back as it is now; one that lies on the ground has no picture for far away. */
    put(block, i, matrix, color) {
      scarOf(block, i).matrix = Float32Array.from(matrix);
      block.matrices.set(matrix, i * 16);
      block.colors.set(color, i * 3);
      block.away[i] = 2;
      stale = true;
    },
    /** Back to where it always stood. */
    restore(block, i) {
      block.away[i] = 0;
      const m = block.matrices.subarray(i * 16, i * 16 + 16);
      touch(block, i, (matrix, _, n) => matrix.set(m, n * 16));
    },
    char(block, i, amount) {
      scarOf(block, i).char = Math.min(1, amount);
      const c = block.colors;
      const red = (c[i * 3] % 1000) + 1000 * Math.round(Math.min(1, amount) * 100);
      c[i * 3] = red;
      if (block.away[i] !== 1) touch(block, i, (_, color, n) => (color[n * 3] = red));
    },
  };
  const life = plantlifeOf(THREE);
  life.forests.add(forest);
  kit.own({ dispose: () => life.forests.delete(forest) });

  let stale = false;
  const last = { x: Infinity, z: Infinity, level: -1 };
  const forward = new THREE.Vector3();
  const wind = windOf(THREE);
  return {
    leaves,
    sprig: kit.own(growShrub(THREE, 'sprig')),
    /** With `streaming`: adds a square of trees and returns { mesh, remove }. Lower mesh.count to thin it out. */
    add(list) {
      const block = createBlock(list);
      const mesh = pictures(block, Array.from({ length: block.count }, (_, i) => i));
      stale = true;
      return {
        mesh,
        remove() {
          block.gone = true;
          for (const key of block.keys) {
            const rest = cells.get(key).filter((v, k, all) => (k % 2 ? all[k - 1] : v) !== block);
            if (rest.length) cells.set(key, rest);
            else cells.delete(key);
          }
          kit.group.remove(mesh);
          mesh.geometry.dispose();
          mesh.dispose();
        },
      };
    },
    update(camera, time = 0) {
      wind.windTime.value = time;
      if (!camera) return;
      const { x, y, z } = camera.position;
      const above = y - Math.max(0, terrain.getHeight(x, z));
      // It goes higher up than it comes, or it would blink with every wingbeat of a dragon at that height.
      const level = above < (last.level === 2 ? 150 : 110) ? 2 : above < (last.level > 0 ? 520 : 420) ? 1 : 0;
      camera.getWorldDirection(forward).setY(0).normalize();
      const ahead = level === 2 ? NEAR * 0.72 : MID * 0.5;
      const cx = x + forward.x * ahead;
      const cz = z + forward.z * ahead;
      const moved = Math.hypot(cx - last.x, cz - last.z);
      if (pools.busy() && moved < MID * 0.5) return pools.step();
      if (level === last.level && !stale && moved < (level === 2 ? 14 : 50)) return;
      stale = false;
      const now = moved > MID * 0.5 || !last.level;
      Object.assign(last, { x: cx, z: cz, level });
      if (level) pools.start(gather(cx, cz, level === 2 ? NEAR : 0), { now, done: () => hole.value.set(cx, cz, radius) });
      else {
        hole.value.z = -1;
        pools.clear();
      }
    },
  };
}
