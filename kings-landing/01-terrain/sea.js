// Water surface: long swell plus layered travelling waves in the shader, whitecaps offshore, shallows and
// breaking foam along the coast. The open sea of the world uses it too, so there is no seam at the edge of
// the region.
//   shore  { map, bounds: [x, z, width, depth], reach }  distance to the nearest land, for shallows and surf
//   swell  true for a fine mesh round the camera whose vertices really rise and fall
export function createWater(material, { shore = null, swell = false } = {}) {
  const clock = { value: 0 };
  const water = material({ color: '#2c5963', roughness: 0.16, metalness: 0.05 });
  const defines = `${shore ? '#define SEA_SHORE\n' : ''}${swell ? '#define SEA_SWELL\n' : ''}`;
  const common = `
    uniform float seaTime;
    varying vec3 vSea;
    #ifdef SEA_SHORE
      uniform sampler2D seaShore;
      uniform vec4 seaBounds;
      uniform float seaReach;
      float seaLand(vec2 p) { return texture2D(seaShore, (p - seaBounds.xy) / seaBounds.zw).r * seaReach; }
    #else
      float seaLand(vec2 p) { return 1000.0; }
    #endif
    // Height (x) and slope (yz) of the long waves.
    vec3 seaWave(vec2 p, vec2 d, float len, float a) {
      float k = 6.28318 / len;
      float w = dot(p, d) * k - seaTime * sqrt(9.8 * k) * 0.8;
      return vec3(a * sin(w), a * k * cos(w) * d);
    }
    vec3 seaSwell(vec2 p) {
      vec2 q = p + 9.0 * vec2(sin(p.y * 0.013), cos(p.x * 0.011));
      return seaWave(q, vec2(-0.94, 0.34), 71.0, 0.62) + seaWave(q, vec2(-0.77, -0.64), 43.0, 0.38) + seaWave(q, vec2(-0.99, 0.12), 26.0, 0.22)
        + seaWave(q, vec2(-0.5, 0.87), 17.0, 0.13) + seaWave(q, vec2(-0.6, -0.8), 11.0, 0.08);
    }
    // Calm along the banks and in the river, lively out at sea.
    float seaForce(float land) { return 0.05 + 0.95 * smoothstep(20.0, 230.0, land); }`;

  water.onBeforeCompile = (shader) => {
    shader.uniforms.seaTime = clock;
    if (shore) Object.assign(shader.uniforms, { seaShore: { value: shore.map }, seaBounds: { value: shore.bounds }, seaReach: { value: shore.reach } });
    shader.vertexShader = defines + shader.vertexShader
      .replace('#include <common>', `#include <common>\n${common}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSea = (modelMatrix * vec4(position, 1.0)).xyz;
        #ifdef SEA_SWELL
          float edge = 1.0 - smoothstep(0.6, 0.98, length(position.xz) / 900.0);
          transformed.y += 0.05 + max(0.0, seaSwell(vSea.xz).x + 0.95) * seaForce(seaLand(vSea.xz)) * edge;
        #endif`);
    shader.fragmentShader = defines + shader.fragmentShader
      .replace('#include <common>', `#include <common>
        ${common}
        float seaHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float seaNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(seaHash(i), seaHash(i + vec2(1, 0)), f.x), mix(seaHash(i + vec2(0, 1)), seaHash(i + 1.0), f.x), f.y);
        }
        float seaHeight(vec2 p, float fine) {
          float t = seaTime;
          return seaNoise(p * 0.11 + vec2(-t * 0.17, t * 0.21)) * 0.6
            + (seaNoise(p * 0.37 + vec2(t * 0.5, -t * 0.34)) * 0.2 + seaNoise(p * 1.1 - t * 0.7) * 0.06) * fine;
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float seaRange = length(vViewPosition);
        float land = seaLand(vSea.xz);
        float force = seaForce(land);
        vec3 roll = seaSwell(vSea.xz) * force;
        diffuseColor.rgb *= 0.78 + 0.44 * seaNoise(vSea.xz * 0.004 + seaTime * 0.01);
        // Sunlit, thinner water in the crests.
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.25, 0.25), 0.5 * smoothstep(0.15, 1.3, roll.x));
        // Shallows turn green, then sandy.
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.075, 0.24, 0.22), 0.75 * (1.0 - smoothstep(6.0, 95.0, land)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.27, 0.27, 0.18), 0.6 * (1.0 - smoothstep(0.0, 16.0, land)));
        float near = 1.0 - smoothstep(500.0, 2600.0, seaRange);
        float froth = seaNoise(vSea.xz * 0.55 + seaTime * 0.35) * 0.6 + seaNoise(vSea.xz * 1.7 - seaTime * 0.5) * 0.4;
        // Whitecaps where the swell peaks.
        float caps = smoothstep(0.62, 1.15, roll.x + (seaNoise(vSea.xz * 0.045 + seaTime * 0.06) - 0.5) * 1.1) * smoothstep(0.5, 0.72, froth) * near;
        // Lines of surf rolling in, and a wet white rim.
        float wash = sin(land * 0.42 + seaTime * 0.85 + seaNoise(vSea.xz * 0.05) * 7.0);
        float surf = smoothstep(0.55, 1.0, wash) * (1.0 - smoothstep(5.0, 30.0, land)) * smoothstep(0.32, 0.62, froth);
        surf = max(surf, (1.0 - smoothstep(0.5, 4.5 + 1.5 * wash, land)) * smoothstep(0.25, 0.55, froth));
        float foam = clamp(caps * 0.85 + surf * 0.8 * near, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.83, 0.82), foam);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.9, foam);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float fine = 1.0 - smoothstep(80.0, 500.0, seaRange);
        float calm = 1.0 - 0.75 * smoothstep(400.0, 4000.0, seaRange);
        float e = 0.3;
        float here = seaHeight(vSea.xz, fine);
        vec2 ripple = vec2(here - seaHeight(vSea.xz + vec2(e, 0.0), fine), here - seaHeight(vSea.xz + vec2(0.0, e), fine)) / e;
        vec3 seaNormal = normalize(vec3((ripple.x * (0.6 + 0.6 * force) - roll.y) * calm, 1.0, (ripple.y * (0.6 + 0.6 * force) - roll.z) * calm));
        normal = normalize((viewMatrix * vec4(seaNormal, 0.0)).xyz);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        #ifdef USE_FOG
          float grazing = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 4.0);
          totalEmissiveRadiance += fogColor * grazing * 0.4 * (1.0 - foam);
        #endif`);
  };
  water.customProgramCacheKey = () => `sea|${defines}`;
  return { water, clock };
}

/** River and sea of the region. */
export function createSea(THREE, kit, layout, terrain, far) {
  // Distance to land on a coarse grid; the shader reads shallows and surf from it.
  const reach = 260;
  const [x0, x1] = layout.world_bounds.x;
  const [z0, z1] = layout.world_bounds.z;
  const [nx, nz] = [384, 320];
  const shores = [layout.water.north_shore, layout.water.south_shore].flatMap((line) => line.slice(1).map((b, i) => [...line[i], ...b]));
  const data = new Uint16Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = x0 + ((i + 0.5) / nx) * (x1 - x0);
      const z = z0 + ((j + 0.5) / nz) * (z1 - z0);
      let d = reach;
      for (const [ax, az, bx, bz] of shores) {
        const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
        d = Math.min(d, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
      }
      // Negative on land, so the waterline stays sharp between grid points.
      data[j * nx + i] = THREE.DataUtils.toHalfFloat((terrain.isWater(x, z) ? d : -d) / reach);
    }
  }
  const map = kit.own(new THREE.DataTexture(data, nx, nz, THREE.RedFormat, THREE.HalfFloatType));
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const shore = { map, bounds: new THREE.Vector4(x0, z0, x1 - x0, z1 - z0), reach };

  const flat = createWater((params) => kit.material(params), { shore });
  kit.mesh(new THREE.PlaneGeometry(far * 2, far * 2).rotateX(-Math.PI / 2), flat.water).castShadow = false;

  // Rings that get wider with distance, always centred on the camera.
  const rings = 84;
  const sectors = 132;
  const positions = [0, 0, 0];
  const index = [];
  for (let r = 1; r <= rings; r++) {
    const radius = 900 * (r / rings) ** 2.1;
    for (let s = 0; s < sectors; s++) positions.push(Math.cos((s / sectors) * Math.PI * 2) * radius, 0, Math.sin((s / sectors) * Math.PI * 2) * radius);
  }
  for (let s = 0; s < sectors; s++) index.push(0, 1 + ((s + 1) % sectors), 1 + s);
  for (let r = 1; r < rings; r++) {
    for (let s = 0; s < sectors; s++) {
      const [a, b] = [1 + (r - 1) * sectors + s, 1 + (r - 1) * sectors + ((s + 1) % sectors)];
      index.push(a, b, a + sectors, b, b + sectors, a + sectors);
    }
  }
  const disc = new THREE.BufferGeometry();
  disc.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  disc.setAttribute('normal', new THREE.Float32BufferAttribute(positions.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  disc.setIndex(index);
  const moving = createWater((params) => kit.material(params), { shore, swell: true });
  const swell = kit.mesh(disc, moving.water);
  swell.castShadow = false;
  swell.frustumCulled = false;
  swell.userData.soft = true;

  return {
    update(time, camera) {
      flat.clock.value = moving.clock.value = time;
      if (!camera) return;
      // Only worth its triangles low over the water.
      const { x, y, z } = camera.position;
      swell.visible = y < 260;
      swell.position.set(Math.round(x / 2) * 2, 0, Math.round(z / 2) * 2);
    },
  };
}
