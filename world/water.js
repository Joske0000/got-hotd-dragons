// The water of the world: sea, lakes and rivers.
//   Waves      three tiles of real waves, long, middle and short, worked out anew for every picture on the graphics card
//   Below      the ground that lies under it, seen through water that swallows red first
//   Above      the shore, ships and dragons that are in the picture, and else the sky with its clouds
//   Foam       on steep crests, where breakers fall and along the waterline
import { createSwell } from '../kings-landing/01-terrain/sea.js';
import { createRandom } from '../kings-landing/shared/kit.js';

const RADIUS = 1600; // metres round the camera in which the surface really rises and falls (see createSwell)
// Everything repeats after this many metres; positions are folded into it, so waves stay exact far from the middle.
const PERIOD = 8192;
const TURN = (Math.PI * 2) / PERIOD;
const WIND = Math.atan2(0.24, -0.97);
const WAVES = 64; // in each tile
// How often a tile fits the period (as a direction: every tile lies turned another way, so that their repeats never line
// up into a grid), the wave numbers in it, how steep they are together, how far they fan out and how much `calm`er the
// shortest are than the longest.
const TILES = [
  { laid: [28, -11], from: 1.5, to: 14, steep: 0.088, fan: 0.95, side: 128 },
  { laid: [57, 43], from: 5.2, to: 34, steep: 0.108, fan: 1.4, side: 256 },
  { laid: [225, -215], from: 5.6, to: 50, steep: 0.15, fan: 1.45, side: 512, calm: 0.55 },
];
const number = (v) => v.toFixed(9);
const times = ({ laid }) => Math.hypot(...laid);
const laid = (i) => `vec2(${TILES[i].laid.map((v) => v.toFixed(1)).join(', ')})`;
const turn = (n) => number(n * TURN);

/** The moving tiles: `rise` holds the way a point has moved (x, y, z), `lean` slope (x, z), how much it is
 * squeezed and the square of the slope: in the smaller copies of the picture that tells how rough a smooth dot really is. */
function createWaves(THREE, renderer) {
  const random = createRandom(90210);
  const scene = new THREE.Scene();
  const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  sheet.frustumCulled = false;
  scene.add(sheet);
  const tiles = TILES.map((tile) => {
    const { from, to, steep, fan, side, calm = 0 } = tile;
    const length = PERIOD / times(tile);
    const wind = WIND + Math.atan2(tile.laid[1], tile.laid[0]);
    const waves = [];
    const pace = [];
    while (waves.length < WAVES) {
      const n = from * (to / from) ** ((waves.length + random()) / WAVES);
      // Turns by the golden cut fill the fan evenly, so that nowhere two trains of waves cross alone and draw a net.
      // Waves across the wind are low, and the shorter a wave, the further it strays.
      const off = (((waves.length * 0.6180339887 + 0.13 * random()) % 1) * 2 - 1) * fan * (0.75 + 0.35 * Math.log(n / from) / Math.log(to / from));
      const a = wind + off;
      const [x, z] = [Math.round(n * Math.cos(a)), Math.round(n * Math.sin(a))];
      if (!x && !z) continue;
      const k = (Math.hypot(x, z) * Math.PI * 2) / length;
      waves.push(new THREE.Vector4(x, z, (steep * (from / n) ** calm * Math.sqrt(2 / WAVES) * (0.42 + 1.05 * Math.cos(off) ** 2) * random.range(0.8, 1.2)) / k, random() * Math.PI * 2));
      pace.push(Math.sqrt(9.81 * k + 7.3e-5 * k ** 3));
    }
    const target = new THREE.WebGLRenderTarget(side, side, {
      count: 2, type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
    });
    for (const t of target.textures) t.anisotropy = 8;
    const start = waves.map((w) => w.w);
    const material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
      uniforms: { waves: { value: waves } },
      vertexShader: 'out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        in vec2 vUv;
        layout(location = 0) out vec4 rise;
        layout(location = 1) out vec4 lean;
        uniform vec4 waves[${WAVES}];
        void main() {
          vec3 moved = vec3(0.0), squeeze = vec3(0.0);
          vec2 slope = vec2(0.0);
          for (int i = 0; i < ${WAVES}; i++) {
            vec2 n = waves[i].xy, way = normalize(n);
            float k = length(n) * ${number((Math.PI * 2) / length)}, a = waves[i].z;
            float angle = 6.283185307 * dot(n, vUv) + waves[i].w;
            float s = sin(angle), c = cos(angle);
            // Points circle: they are drawn together under a crest, which makes it narrow and the trough wide.
            moved += a * vec3(-way.x * s, c, -way.y * s);
            slope -= way * k * a * s;
            squeeze += k * a * c * vec3(way.x * way.x, way.y * way.y, way.x * way.y);
          }
          rise = vec4(moved.x * 1.1, moved.y, moved.z * 1.1, 1.0);
          squeeze *= 1.1;
          lean = vec4(slope, (1.0 - squeeze.x) * (1.0 - squeeze.y) - squeeze.z * squeeze.z, dot(slope, slope));
        }`,
    });
    return { waves, pace, start, target, material };
  });
  function update(time) {
    const before = renderer.getRenderTarget();
    for (const { waves, pace, start, target, material } of tiles) {
      waves.forEach((w, i) => (w.w = (start[i] - pace[i] * time) % (Math.PI * 2)));
      sheet.material = material;
      renderer.setRenderTarget(target);
      renderer.render(scene, eye);
    }
    renderer.setRenderTarget(before);
  }
  return { update, rise: tiles.map((t) => t.target.textures[0]), lean: tiles.map((t) => t.target.textures[1]) };
}

// The way back from finished colours to light: the opposite of three.js' ACESFilmicToneMapping.
const BACK = (THREE) => {
  const back = (columns) => `mat3(${new THREE.Matrix3().fromArray(columns).invert().elements.map((v) => v.toFixed(7)).join(', ')})`;
  return `
  vec3 lightOf(vec3 c, float exposure) {
    c = clamp(${back([1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602])} * c, 0.0, 0.97);
    vec3 a = 1.0 - 0.983729 * c, b = 0.0245786 - 0.432951 * c, d = -0.000090537 - 0.238081 * c;
    c = (sqrt(max(vec3(0.0), b * b - 4.0 * a * d)) - b) / (2.0 * a);
    return max(vec3(0.0), ${back([0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777])} * c) * 0.6 / exposure;
  }`;
};

/** The sky as seen from the water, blurred copies included: a disc with the zenith in the middle, the horizon at its rim. */
function createMirror(THREE, renderer, sky) {
  const target = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const scene = new THREE.Scene();
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: sky.uniforms,
    // The sky is painted in finished colours; in the water it has to be light again.
    fragmentShader: `${BACK(THREE)}\n${sky.fragmentShader.replace('gl_FragColor = vec4(color, 1.0);', `gl_FragColor = vec4(lightOf(min(color, 1.0), ${renderer.toneMappingExposure.toFixed(4)}) + max(color - 1.0, 0.0), 1.0);`)}`,
    vertexShader: 'varying vec3 vRay; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); vRay = vec3(2.0 * position.x, max(0.002, 1.0 - dot(position.xy, position.xy)), 2.0 * position.y); }',
  }));
  // The rays bend across the sheet, so it needs more than four corners.
  sheet.geometry.dispose();
  sheet.geometry = new THREE.PlaneGeometry(2, 2, 96, 96);
  sheet.frustumCulled = false;
  scene.add(sheet);
  const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    map: target.texture,
    update() {
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.render(scene, eye);
      renderer.setRenderTarget(before);
    },
  };
}

/** What bubbles leave behind: a torn web of threads (red), fine froth (green) and slow patches (blue). */
function foamTile(THREE) {
  const SIDE = 512;
  const random = createRandom(77);
  const data = new Uint8Array(SIDE * SIDE * 4);
  const layers = [[11, 0], [29, 0], [61, 1]].map(([cells, channel]) => ({ cells, channel, dots: Array.from({ length: cells * cells }, () => [random(), random(), random()]) }));
  const bends = Array.from({ length: 14 }, () => [Math.round(random.range(-5, 5)), Math.round(random.range(-5, 5)), random() * 6.28]);
  for (let j = 0, n = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++, n += 4) {
    const [u, v] = [i / SIDE, j / SIDE];
    let [bx, bz] = [0, 0];
    bends.forEach(([x, z, p], k) => {
      const w = Math.sin((x * u + z * v) * Math.PI * 2 + p);
      if (k % 2) bx += w; else bz += w;
    });
    const sum = [0, 0];
    for (const { cells, channel, dots } of layers) {
      const [x, z] = [(u + bx * 0.006) * cells + cells, (v + bz * 0.006) * cells + cells];
      let [first, second] = [9, 9];
      for (let a = Math.floor(x) - 1; a <= Math.floor(x) + 1; a++) for (let b = Math.floor(z) - 1; b <= Math.floor(z) + 1; b++) {
        const dot = dots[(b % cells) * cells + (a % cells)];
        const d = Math.hypot(a + dot[0] - x, b + dot[1] - z);
        if (d < first) [first, second] = [d, first];
        else if (d < second) second = d;
      }
      sum[channel] += channel ? Math.max(0, 1 - first * 1.5) : Math.max(0, 1 - (second - first) * (cells < 20 ? 3.4 : 2.4)) * (cells < 20 ? 0.65 : 0.45);
    }
    data[n] = Math.min(255, sum[0] * 255);
    data[n + 1] = Math.min(255, sum[1] * 255);
    data[n + 2] = Math.max(0, Math.min(255, 127 + (bx + bz) * 24));
    data[n + 3] = 255;
  }
  const map = new THREE.DataTexture(data, SIDE, SIDE, THREE.RGBAFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}

const COMMON = `
  uniform float seaTime;
  uniform vec2 seaShift;
  uniform sampler2D seaShore, seaWide;
  uniform vec4 seaBounds, seaWideBounds;
  uniform float seaReach;
  #define SILTS 6
  uniform vec4 seaSilt[SILTS]; // pieces of rivers that carry red mud: from x, z to x, z
  uniform vec4 seaStorm; // x, z, how far from there the sea rages and from where on it is calm
  varying vec3 vSea; // position in the world
  varying vec2 vWave; // where the point would lie on calm water, folded into one period
  // Metres to the nearest land (negative on land) and how open the water is.
  vec2 seaLand(vec2 p) {
    vec2 uv = (p - seaBounds.xy) / seaBounds.zw;
    vec2 rim = min(uv, 1.0 - uv);
    vec2 beyond = texture2D(seaWide, (p - seaWideBounds.xy) / seaWideBounds.zw).rg * vec2(seaReach, 1.0);
    float near = texture2D(seaShore, uv).r * seaReach;
    return vec2(mix(beyond.x, near, smoothstep(0.0, 0.04, min(rim.x, rim.y))), beyond.y);
  }
  // Gusts and groups of waves: whole stretches are livelier than others.
  float seaGust(vec2 p) {
    return 0.5 + 0.25 * sin(p.x * ${turn(6)} + 1.7 * sin(p.y * ${turn(4)}) + seaTime * 0.02) + 0.25 * sin(p.y * ${turn(9)} - p.x * ${turn(3)} + 1.3 * sin(p.x * ${turn(7)}));
  }
  // Turns and scales the water so that a tile lies on it 'n' times per period, in the direction of n.
  mat2 seaLaid(vec2 n) { return mat2(n.x, n.y, -n.y, n.x) / ${number(PERIOD)}; }
  vec2 seaBack(vec2 n, vec2 v) { n = normalize(n); return vec2(n.x * v.x + n.y * v.y, n.x * v.y - n.y * v.x); }
  float seaRage(vec2 p) { return 1.0 - smoothstep(seaStorm.z, seaStorm.w, distance(p, seaStorm.xy)); }
  // 1 in the middle of a river that carries red mud, with torn edges where it meets clear water.
  float seaMud(vec2 p) {
    float nearest = 1e6;
    for (int i = 0; i < SILTS; i++) {
      vec2 a = seaSilt[i].xy, b = seaSilt[i].zw - a;
      nearest = min(nearest, distance(p, a + b * clamp(dot(p - a, b) / max(1.0, dot(b, b)), 0.0, 1.0)));
    }
    float torn = 16.0 * sin(p.x * 0.031 + 2.0 * sin(p.y * 0.017)) + 9.0 * sin(p.y * 0.083 + 1.7 * sin(p.x * 0.061) + seaTime * 0.03);
    return 1.0 - smoothstep(66.0, 150.0, nearest + torn);
  }
  // In a storm the waves are twice as high and do not lie down before they reach the rocks.
  float seaForce(vec2 land, float gust, float rage) {
    return (0.06 + 0.94 * smoothstep(12.0 - 14.0 * rage, 240.0 - 170.0 * rage, land.x)) * mix(0.12, 1.0, land.y) * (0.7 + 0.6 * gust) * (1.0 + 1.15 * rage);
  }
  // Breakers run towards the land: 0 at the foot of the steep front, then the crest, then the long back.
  float seaBeat(float land, vec2 p) {
    return fract(land / 31.0 + seaTime * 0.13 + 0.4 * sin(p.x * ${turn(22)} + p.y * ${turn(14)}) + 0.22 * sin(p.y * ${turn(40)} - p.x * ${turn(30)}) + 0.06 * sin(p.x * ${turn(170)} + p.y * ${turn(117)}));
  }
  float seaBreaker(vec2 land, vec2 p) {
    float beat = seaBeat(land.x, p);
    float shape = smoothstep(0.0, 0.12, beat) * (1.0 - smoothstep(0.1, 0.62, beat));
    float reach = smoothstep(1.0, 16.0, land.x) * (1.0 - smoothstep(34.0, 95.0, land.x));
    return 1.5 * shape * reach * land.y * (0.6 + 0.28 * sin(p.x * ${turn(56)} + p.y * ${turn(38)} + seaTime * 0.1) + 0.24 * sin(p.y * ${turn(119)} - p.x * ${turn(82)} - seaTime * 0.07));
  }`;

const VERTEX = `
  #include <common>
  #include <fog_pars_vertex>
  #include <shadowmap_pars_vertex>
  ${COMMON}
  uniform sampler2D rise0, rise1;
  void main() {
    vec3 transformed = position;
    vec3 calm = (modelMatrix * vec4(position, 1.0)).xyz;
    vWave = position.xz + seaShift;
    #ifdef SEA_SWELL
      float out2 = length(position.xz);
      float edge = 1.0 - smoothstep(0.7, 0.98, out2 / ${RADIUS.toFixed(1)});
      vec2 land = seaLand(calm.xz);
      float rage = seaRage(calm.xz);
      float force = seaForce(land, seaGust(vWave), rage);
      // Waves too short for the mesh here are left out, or it would jump about.
      float gap = 0.25 + out2 * 0.02;
      vec3 long0 = textureLod(rise0, seaLaid(${laid(0)}) * vWave, log2(max(1.0, gap * ${number((times(TILES[0]) * TILES[0].side) / PERIOD)}))).xyz;
      long0.xz = seaBack(${laid(0)}, long0.xz);
      vec3 long1 = textureLod(rise1, seaLaid(${laid(1)}) * vWave, log2(max(1.0, gap * ${number((times(TILES[1]) * TILES[1].side) / PERIOD)}))).xyz;
      long1.xz = seaBack(${laid(1)}, long1.xz);
      transformed += (long0 * force * 1.25 + long1 * (0.25 + 0.75 * force) * mix(0.35, 1.0, land.y)) * edge;
      transformed.y += seaBreaker(land, vWave) * (1.0 + 1.1 * rage) * edge;
    #endif
    vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);
    vSea = worldPosition.xyz;
    vec4 mvPosition = viewMatrix * worldPosition;
    gl_Position = projectionMatrix * mvPosition;
    vec3 transformedNormal = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
    #include <shadowmap_vertex>
    #include <fog_vertex>
  }`;

const FRAGMENT = (THREE) => `
  #include <common>
  #include <packing>
  #include <fog_pars_fragment>
  #include <bsdfs>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  ${COMMON}
  uniform sampler2D lean0, lean1, lean2, seaFoam, seaSky, seenColor;
  uniform highp sampler2D seenDepth;
  uniform vec2 seenSize, seenRange;
  uniform mat4 seenLens;
  uniform float seaHole;
  uniform sampler2D traceMap;
  uniform vec3 tracePlace;
  ${BACK(THREE)}
  vec3 seenLight(vec2 uv) {
    vec3 c = texture2D(seenColor, uv).rgb;
    c = mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
    #ifdef TONE_MAPPING
      c = lightOf(c, toneMappingExposure);
    #endif
    return c;
  }
  float seenAway(vec2 uv) {
    float d = texture2D(seenDepth, uv).r;
    return d >= 0.9999999 ? 1e6 : seenRange.x * seenRange.y / (seenRange.y - d * (seenRange.y - seenRange.x));
  }
  // Waves without a pattern that repeats. The water is divided into triangles with sides of PERIOD / many metres; at
  // each corner lies another piece of the tile, and between the corners they flow into each other. All pieces lie the
  // same way, because copies at an angle would cross like a net. Returns slope, squeeze, and in w how much slope is lost
  // because it is smaller than a dot of the picture: that part still scatters light, see 'lost' below.
  vec2 stepX, stepY; // how far the water goes on from one dot of the picture to the next; measured once, outside every 'if'
  vec2 seaDice(vec2 cell, float many) {
    float turns = floor(cell.y / many);
    cell = vec2(mod(cell.x + turns * many * 0.5, many), cell.y - turns * many);
    vec3 q = fract(cell.xyx * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.xx + q.yz) * q.zy);
  }
  vec4 leanSpread(sampler2D map, vec2 p, vec2 n, float many, float blur) {
    mat2 laid = seaLaid(n);
    vec2 at = laid * p, dx = laid * stepX * blur, dy = laid * stepY * blur;
    vec2 g = p * many / ${number(PERIOD)};
    g.x -= g.y * 0.5;
    vec2 cell = floor(g), f = g - cell;
    bool upper = f.x + f.y > 1.0;
    vec3 share = upper ? vec3(f.x + f.y - 1.0, 1.0 - f.yx) : vec3(1.0 - f.x - f.y, f.xy);
    share = share * share * share;
    share /= share.x + share.y + share.z;
    vec4 one = textureGrad(map, at + seaDice(cell + (upper ? vec2(1.0) : vec2(0.0)), many), dx, dy);
    vec4 two = textureGrad(map, at + seaDice(cell + vec2(1.0, 0.0), many), dx, dy);
    vec4 three = textureGrad(map, at + seaDice(cell + vec2(0.0, 1.0), many), dx, dy);
    vec3 lost = max(vec3(0.0), vec3(one.w - dot(one.xy, one.xy), two.w - dot(two.xy, two.xy), three.w - dot(three.xy, three.xy)));
    // Where pieces overlap they would cancel each other and leave the water flat: that is made good.
    float full = 1.0 / sqrt(dot(share, share));
    vec3 sum = one.xyz * share.x + two.xyz * share.y + three.xyz * share.z;
    return vec4(seaBack(n, sum.xy) * full, 1.0 + (sum.z - 1.0) * full, dot(lost, share * share) * full * full);
  }
  // Near by, a long or middle wave must fit the surface that rises and falls with it; further off the pattern goes.
  vec4 leanAt(sampler2D map, vec2 p, vec2 n, float blur, float far) {
    vec4 t = vec4(0.0, 0.0, 1.0, 0.0);
    mat2 laid = seaLaid(n);
    vec2 at = laid * p, dx = laid * stepX * blur, dy = laid * stepY * blur;
    if (far < 1.0) {
      t = textureGrad(map, at, dx, dy);
      t = vec4(seaBack(n, t.xy), t.z, max(0.0, t.w - dot(t.xy, t.xy)));
    }
    return t;
  }
  vec3 skyAt(vec3 ray, float rough) {
    ray.y = max(ray.y, 0.015);
    ray = normalize(ray);
    vec2 at = 0.5 + 0.5 * ray.xz / (1.0 + ray.y);
    // Four looks into the blurred copy, or the corners of its few dots would show.
    vec2 wide = vec2(0.6, 0.25) * exp2(rough) / 512.0;
    vec3 seen = 0.25 * (textureLod(seaSky, at + wide, rough).rgb + textureLod(seaSky, at - wide, rough).rgb
      + textureLod(seaSky, at + vec2(-wide.y, wide.x), rough).rgb + textureLod(seaSky, at + vec2(wide.y, -wide.x), rough).rgb);
    // Clouds are only a few times brighter than the blue between them, not twenty times.
    float bright = max(seen.r, max(seen.g, seen.b));
    return seen * (bright > 0.8 ? (0.8 + 0.7 * (1.0 - exp((0.8 - bright) / 0.7))) / bright : 1.0);
  }
  // Follows a mirrored ray through the picture. Colour, and how sure it is of it.
  vec4 shoreIn(vec3 from, vec3 way, float dither) {
    float t = 0.0, last = 0.0, stride = max(0.5, -from.z * 0.014);
    t = stride * dither;
    for (int i = 0; i < 36; i++) {
      last = t;
      t += stride;
      vec3 at = from + way * t;
      if (at.z > -seenRange.x) break;
      vec4 clip = seenLens * vec4(at, 1.0);
      vec2 uv = clip.xy / clip.w * 0.5 + 0.5;
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y > 1.0 || uv.y < 0.0) break;
      float behind = -at.z - seenAway(uv);
      if (behind > 0.0 && behind < stride * 2.2 + 0.015 * -at.z) {
        for (int k = 0; k < 5; k++) {
          float middle = (last + t) * 0.5;
          vec3 half2 = from + way * middle;
          clip = seenLens * vec4(half2, 1.0);
          uv = clip.xy / clip.w * 0.5 + 0.5;
          if (-half2.z > seenAway(uv)) t = middle; else last = middle;
        }
        vec2 rim = smoothstep(vec2(0.0), vec2(0.07, 0.12), min(uv, 1.0 - uv));
        return vec4(min(seenLight(uv), vec3(1.5)), rim.x * smoothstep(1.0, 0.86, uv.y) * (1.0 - smoothstep(110.0, 480.0, t)));
      }
      stride *= 1.18;
    }
    return vec4(0.0);
  }
  void main() {
    vec3 toEye = cameraPosition - vSea;
    float range = length(toEye);
    toEye /= range;
    // The flat sheet leaves out what the moving one covers.
    if (seaHole > 0.0 && length(vSea.xz - cameraPosition.xz) < seaHole) discard;

    vec2 land = seaLand(vSea.xz);
    float gust = seaGust(vWave);
    float rage = seaRage(vSea.xz);
    float force = seaForce(land, gust, rage);
    float open = mix(0.3, 1.0, land.y);

    // ---------- Shape ----------
    stepX = dFdx(vWave);
    stepY = dFdy(vWave);
    float breath = 0.5 + 0.75 * texture2D(seaFoam, vWave * ${number(9 / PERIOD)} + seaTime * 0.0006).b;
    float farA = smoothstep(350.0, 900.0, range), farB = smoothstep(60.0, 220.0, range);
    vec4 a = leanAt(lean0, vWave, ${laid(0)}, 1.0, farA);
    if (farA > 0.0) a = mix(a, leanSpread(lean0, vWave, ${laid(0)}, 44.0, 1.0), farA);
    vec4 b = leanAt(lean1, vWave, ${laid(1)}, 1.2, farB);
    if (farB > 0.0) b = mix(b, leanSpread(lean1, vWave, ${laid(1)}, 112.0, 1.2), farB);
    vec4 c = leanSpread(lean2, vWave, ${laid(2)}, 420.0, mix(0.75, 1.4, smoothstep(15.0, 120.0, range)));
    vec4 fine = vec4(0.0);
    float nearby = 1.0 - smoothstep(8.0, 75.0, range);
    if (nearby > 0.0) fine = leanSpread(lean2, vWave, vec2(640.0, -590.0), 1180.0, 0.75) * nearby;
    // How strong each kind is here; what is lost of it counts with the square.
    vec4 much = vec4(force * 1.3, (0.3 + 0.75 * force) * open, vec2(1.0, 1.3) * breath * open * (0.55 + 0.45 * force));
    vec2 slope = a.xy * much.x + b.xy * much.y + c.xy * much.z + fine.xy * much.w;
    float lost = dot(vec4(a.w, b.w, c.w, fine.w), much * much);
    float surge = seaBreaker(land, vWave);
    vec2 inland = vec2(seaLand(vSea.xz + vec2(6.0, 0.0)).x - seaLand(vSea.xz - vec2(6.0, 0.0)).x, seaLand(vSea.xz + vec2(0.0, 6.0)).x - seaLand(vSea.xz - vec2(0.0, 6.0)).x) / 12.0;
    slope += (seaBreaker(land + vec2(0.8, 0.0), vWave) - surge) / 0.8 * inland;
    // Waves too small to be seen from here still scatter the light: they turn into roughness.
    float near = 1.0 / (1.0 + range / (190.0 + 4.0 * cameraPosition.y));
    slope *= mix(0.42, 1.0, near);
    vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
    float facing = dot(N, toEye);
    if (facing < 0.03) N = normalize(N + toEye * (0.04 - facing));
    float rough = 0.003 + min(0.07, 0.75 * lost) + 0.012 * (1.0 - near) * breath * open;
    float alpha = sqrt(rough);
    float mirror = 0.02 + 0.98 * pow(1.0 - max(0.0, dot(N, toEye)), 5.0) / (1.0 + 6.0 * alpha);

    // ---------- Light ----------
    vec3 toSun = vec3(0.0, 1.0, 0.0), sun = vec3(0.0), dome = vec3(0.5);
    #if NUM_DIR_LIGHTS > 0
      toSun = inverseTransformDirection(directionalLights[0].direction, viewMatrix);
      sun = directionalLights[0].color;
    #endif
    #if NUM_HEMI_LIGHTS > 0
      dome = hemisphereLights[0].skyColor;
    #endif
    float shade = getShadowMask();
    vec3 day = (dome * 1.25 + sun * toSun.y * mix(0.35, 1.0, shade)) * RECIPROCAL_PI;

    // ---------- Below: the ground through the water ----------
    vec2 uv = gl_FragCoord.xy / seenSize;
    vec3 eyeWay = (viewMatrix * vec4(toEye, 0.0)).xyz;
    float away = -(viewMatrix * vec4(vSea, 1.0)).z;
    float bed = seenAway(uv);
    vec2 bent = uv - N.xz * 0.05 * clamp((bed - away) * 0.6, 0.0, 2.5) * clamp(10.0 / range, 0.02, 1.0);
    float bentBed = seenAway(bent);
    if (bentBed < away) { bent = uv; bentBed = bed; }
    float through = clamp(range * (bentBed / away - 1.0), 0.0, 400.0);
    vec3 floorAt = vSea - toEye * through;
    float deep = max(0.0, vSea.y - floorAt.y);
    vec3 below = seenLight(bent);
    // Sunlight gathers in a moving net of lines on the bottom.
    vec2 net = floorAt.xz - cameraPosition.xz + seaShift;
    float lines = min(texture2D(seaFoam, net * ${number(560 / PERIOD)} + slope * 0.02 + seaTime * vec2(0.011, 0.006)).r, texture2D(seaFoam, net.yx * ${number(690 / PERIOD)} - seaTime * vec2(0.008, 0.012)).r + 0.18);
    below *= 1.0 + (2.6 * lines - 0.35) * smoothstep(0.15, 1.2, deep) * exp(-deep * 0.16) * shade * (1.0 - smoothstep(80.0, 420.0, range)) * min(1.0, dot(sun, vec3(0.33)));
    // Rivers and lakes are green and brown and not as clear as the sea.
    float fresh = 1.0 - smoothstep(0.04, 0.5, land.y);
    float mud = fresh * seaMud(vSea.xz);
    vec3 thick = mix(mix(vec3(0.34, 0.072, 0.058), vec3(0.4, 0.2, 0.29), fresh), vec3(0.34, 0.5, 0.72), mud);
    vec3 left = exp(-thick * (through + deep * 0.8));
    vec3 body = mix(vec3(0.012, 0.125, 0.135), vec3(0.004, 0.047, 0.082), smoothstep(3.0, 24.0, deep));
    body = mix(mix(body, vec3(0.022, 0.056, 0.042), 0.86 * fresh), vec3(0.128, 0.062, 0.036), 0.85 * mud);
    // By moonlight the water is nearly black.
    float noon = clamp(dot(sun, vec3(0.33)) * 0.6 - 0.35, 0.22, 1.0);
    // Stirred up, the bay is grey and green instead of blue.
    body = mix(body, vec3(0.022, 0.062, 0.062), 0.7 * rage);
    vec3 glow = body * day * 1.25 * mix(noon, max(noon, 0.6), rage);
    // Low light behind a wave shines through its crest.
    float lift = max(0.0, vSea.y + 0.2);
    glow += mix(vec3(0.01, 0.13, 0.115), vec3(0.04, 0.07, 0.03), fresh) * sun * mix(0.4, 1.0, shade) * (0.1 * pow(max(0.0, dot(-toEye, toSun) * 0.5 + 0.5), 3.0) * lift + 0.035 * max(0.0, dot(slope, toSun.xz)));
    vec3 color = below * left + glow * (1.0 - left.g * 0.97);

    // ---------- Above: what it mirrors ----------
    vec3 ray = reflect(-toEye, N);
    ray.y = abs(ray.y) + alpha * 0.18;
    // Ripples too small to be drawn smear the clouds: open water never shows them with an edge.
    vec3 image = skyAt(ray, min(6.5, 3.9 + 14.0 * alpha));
    float worth = smoothstep(0.024, 0.05, mirror);
    if (worth > 0.0) {
      // The picture keeps the long waves and is only stirred by the small ones.
      vec2 bend = (a.xy * force * 0.8 + b.xy * (0.2 + 0.4 * force) * open) * mix(0.3, 1.0, near) + (c.xy * 0.22 + fine.xy * 0.12) * breath * open * near;
      vec3 way = reflect(-toEye, normalize(vec3(-bend.x, 1.0, -bend.y)));
      way.y = abs(way.y) + 0.004;
      vec3 stirred = way;
      stirred.y += 0.012 + 0.09 * alpha + 0.05 * abs(c.x) * open;
      vec3 from = (viewMatrix * vec4(vSea, 1.0)).xyz;
      float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      vec4 one = shoreIn(from, normalize((viewMatrix * vec4(way, 0.0)).xyz), dither);
      vec4 two = shoreIn(from, normalize((viewMatrix * vec4(stirred, 0.0)).xyz), 1.0 - dither);
      image = mix(image, one.rgb, one.a * worth) * 0.5 + mix(image, two.rgb, two.a * worth) * 0.5;
    }
    color = mix(color, image, mirror);
    vec3 between = normalize(toSun + toEye);
    float nh = max(0.0, dot(N, between));
    float a2 = 0.0012 + min(0.12, lost);
    float spread = nh * nh * (a2 - 1.0) + 1.0;
    float shine = a2 / (PI * spread * spread) * (0.02 + 0.98 * pow(1.0 - max(0.0, dot(toEye, between)), 5.0)) * 0.25 / max(0.1, dot(N, toEye) * 0.7 + 0.3 * toSun.y);
    color += sun * shade * min(shine * toSun.y, 14.0);

    // ---------- Foam ----------
    vec2 drift = slope * 0.03;
    vec3 f1 = texture2D(seaFoam, vWave * ${number(880 / PERIOD)} + drift + vec2(seaTime * 0.006, 0.0)).rgb;
    vec3 f2 = texture2D(seaFoam, mat2(0.8, 0.6, -0.6, 0.8) * vWave * 0.37 - drift).rgb;
    float web = f1.r * 0.62 + f2.r * 0.38 * (1.0 - smoothstep(60.0, 200.0, range)) + f2.g * 0.16 + 0.1 * smoothstep(60.0, 400.0, range);
    float squeezed = (1.0 - a.z) * force + (1.0 - b.z) * force * 0.85 + (1.0 - c.z) * 0.2;
    float caps = smoothstep(0.27 + 0.04 * rage, 0.62 + 0.3 * rage, squeezed + 0.12 * (gust - 0.5) + 0.1 * (breath - 0.9)) * smoothstep(40.0 - 40.0 * rage, 180.0 - 130.0 * rage, land.x) * land.y * (1.0 - smoothstep(1200.0, 4200.0, range) * 0.7);
    float beat = seaBeat(land.x, vWave);
    float breaker = smoothstep(0.02, 0.09, beat) * (1.0 - smoothstep(0.1, 0.8, beat)) * smoothstep(0.15, 0.9, land.y) * (1.0 - smoothstep(16.0, 58.0, land.x + (f1.b - 0.5) * 34.0)) * smoothstep(-4.0, 4.0, land.x);
    breaker = max(breaker * 0.8, smoothstep(0.55, 1.25, surge + (f1.b - 0.5) * 0.8));
    // The last thin sheet of a wave runs up the sand; it follows the real depth, so rocks and hulls get their ring too.
    float wash = (1.0 - smoothstep(0.02, 0.5 + 0.35 * sin(seaTime * 0.7 + f1.b * 9.0), deep)) * mix(0.35, 1.0, land.y);
    // Where something has been dragged through the water.
    vec2 wakeAt = (vSea.xz - tracePlace.xy) / tracePlace.z;
    float wake = wakeAt.x > 0.0 && wakeAt.y > 0.0 && wakeAt.x < 1.0 && wakeAt.y < 1.0 ? texture2D(traceMap, wakeAt).b : 0.0;
    float cover = clamp(max(max(caps * 0.85, wake), max(breaker, wash)), 0.0, 1.0);
    float foam = smoothstep(1.0 - cover, 1.5 - cover * 0.8, web + 0.16) * smoothstep(0.02, 0.25, cover);
    foam = max(foam, cover * cover * 0.2);
    color = mix(color, vec3(0.78, 0.84, 0.85) * day * 1.05 * mix(0.35, 1.0, noon) * (0.72 + 0.4 * web), foam * 0.9);

    // The very edge is a film of water on the sand.
    color = mix(seenLight(uv), color, smoothstep(0.0, 0.16, deep + max(0.0, through - 0.4) * 0.1));
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

/** `storm`: see weather.js. `silt`: lines of points in metres, rivers that carry red mud. `shore`: see createGround(). `view`: see view.js. `sky`: material of the sky with varying vRay. */
export function createSea(THREE, renderer, { shore, view, sky, traces, storm = { value: new THREE.Vector4(0, 0, -2, -1) }, silt = [], level = 0 }) {
  const muddy = silt.flatMap((line) => line.slice(1).map((p, i) => new THREE.Vector4(...line[i], ...p)));
  while (muddy.length < 6) muddy.push(new THREE.Vector4(1e7, 1e7, 1e7, 1e7));
  const waves = createWaves(THREE, renderer);
  const mirror = createMirror(THREE, renderer, sky);
  const shift = { value: new THREE.Vector2() };
  const clock = { value: 0 };
  const hole = { value: 0 };
  const foam = foamTile(THREE);
  const group = new THREE.Group();
  const make = (moving) => {
    const uniforms = {
      ...THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog]),
      ...view.uniforms,
      ...traces.uniforms,
      seaTime: clock, seaShift: shift, seaHole: moving ? { value: 0 } : hole, seaStorm: storm, seaSilt: { value: muddy.slice(0, 6) },
      seaShore: shore.map, seaBounds: shore.bounds, seaReach: { value: shore.reach?.value ?? shore.reach }, seaWide: shore.wide, seaWideBounds: shore.wideBounds,
      seaFoam: { value: foam }, seaSky: { value: mirror.map },
      rise0: { value: waves.rise[0] }, rise1: { value: waves.rise[1] },
      lean0: { value: waves.lean[0] }, lean1: { value: waves.lean[1] }, lean2: { value: waves.lean[2] },
    };
    // Counted as transparent only so that it is drawn after everything solid and the sky.
    const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT(THREE), lights: true, fog: true, transparent: true, blending: THREE.NoBlending, defines: moving ? { SEA_SWELL: 1 } : {} });
    const mesh = new THREE.Mesh(moving ? createSwell(THREE) : new THREE.PlaneGeometry(80000, 80000, 8, 8).rotateX(-Math.PI / 2), material);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.renderOrder = moving ? -10 : -11;
    mesh.onBeforeRender = view.look;
    group.add(mesh);
    return mesh;
  };
  const [flat, swell] = [make(false), make(true)];
  const fold = (v) => v - Math.floor(v / PERIOD) * PERIOD;
  let age = Infinity;
  return {
    group,
    /** The light has changed: the sky in the water is out of date. */
    refresh: () => (age = Infinity),
    update(time, camera) {
      clock.value = time;
      const { x, y, z } = camera.position;
      shift.value.set(fold(x), fold(z));
      for (const mesh of [flat, swell]) mesh.position.set(x, level, z);
      swell.visible = y < 420;
      hole.value = swell.visible ? RADIUS * 0.985 : 0;
      waves.update(time);
      if (++age > 40) {
        mirror.update();
        age = 0;
      }
    },
  };
}
