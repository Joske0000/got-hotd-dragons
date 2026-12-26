/** 0..1: people light their lamps although it is not night, because a storm has made it dark; see 09-atmosphere. */
export const lamps = { value: 0 };

// Shader additions for MeshStandardMaterial, all driven by where a surface is, so they cost no geometry:
//   metric [w, h]  the texture covers w x h metres on every object, whatever its scale. Courses line up
//                  between neighbouring boxes because the pattern is anchored in the world.
//   weather 0..1   large stains and rain streaks
//   moss           metres of the object hidden below ground; green damp grows just above that
//   night          emissive light shows only when the fog is dark, i.e. at night
//   windows [c, r] emissive map holds c x r window panes; each house lights its own random choice
//   variants n     the texture is a row of n alternatives, one picked per instance
//   melt           burn map of wind.js: where fire has been, that snow is gone
//   scorch         the same map, for paving and lanes: soot where fire has been
//   snow 0..1      snow lies on everything that faces up; steep roofs keep it in patches
//   grain 0..1     pits, scratches and roughness seen from close by (0 turns it off)
//   local          the pattern moves with the object; for things that are not fixed to the ground
// The geometry attribute `surf` tells how a metric texture wraps: 1 round, 2 conical, 3 gable roof with its
// ridge along x, 4 no pattern at all, 5 the ends of a hipped roof, none for boxes. The kit's own shapes carry it.
export function shade(material, { metric = null, weather = 0, moss = null, night = false, windows = null, variants = 0, local = false, snow = 0, melt = null, scorch = null, grain = night ? 0 : 1 } = {}) {
  const uniforms = {
    surfMetric: { value: metric ?? [1, 1] },
    surfWeather: { value: weather },
    surfMoss: { value: moss ?? 0 },
    surfVariants: { value: variants },
    surfPanes: { value: windows ?? [1, 1] },
    surfGrain: { value: grain },
    surfSnow: { value: snow },
    ...(((snow && melt) || scorch) && { surfMelt: melt ?? scorch }),
    surfLamps: lamps,
  };
  const flags = [metric && 'SURF_METRIC', moss !== null && 'SURF_MOSS', night && 'SURF_NIGHT', windows && 'SURF_WINDOWS', variants && 'SURF_VARIANTS', local && 'SURF_LOCAL', snow && 'SURF_SNOW', snow && melt && 'SURF_MELT', scorch && 'SURF_SCORCH', grain && 'SURF_GRAIN'].filter(Boolean);
  const defines = flags.map((f) => `#define ${f}\n`).join('');

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = defines + shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float surf;
        uniform vec2 surfMetric;
        uniform float surfVariants;
        varying vec3 vPlace;
        varying float vRise;
        varying float vHouse;
        varying vec3 vGrain;
        #ifdef SURF_SNOW
          varying vec3 vFacing;
        #endif
        #if defined(SURF_MELT) || defined(SURF_SCORCH)
          varying vec2 vThere;
        #endif`
      )
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        {
          mat4 im = mat4(1.0);
          #ifdef USE_INSTANCING
            im = instanceMatrix;
          #endif
          vec3 size = max(vec3(length(im[0].xyz), length(im[1].xyz), length(im[2].xyz)), vec3(1e-5));
          vPlace = (im * vec4(position, 1.0)).xyz;
          vRise = position.y * size.y;
          vGrain = position * size + fract(im[3].xyz * 0.137) * 7.0;
          #ifdef SURF_SNOW
            vFacing = mat3(im) * (normal / (size * size));
          #endif
          #if defined(SURF_MELT) || defined(SURF_SCORCH)
            vThere = modelMatrix[3].xz;
          #endif
          vHouse = fract(sin(dot(im[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
          #ifdef SURF_METRIC
            vec3 from = vPlace;
            #ifdef SURF_LOCAL
              from -= im[3].xyz;
            #endif
            vec3 along = vec3(dot(from, im[0].xyz / size.x), dot(from, im[1].xyz / size.y), dot(from, im[2].xyz / size.z));
            vec3 face = abs(normal / size);
            vec2 metres;
            if (surf > 4.5) metres = vec2(along.z, position.y * length(vec2(size.y, size.x * 0.3)));
            else if (surf > 3.5) metres = surfMetric * 0.04;
            else if (surf > 2.5) metres = vec2(along.x, position.y * length(vec2(size.y, size.z * 0.5)));
            else if (surf > 1.5) metres = vec2(uv.x * 3.14159 * size.x, position.y * length(vec2(size.y, size.x * 0.5)));
            else if (face.y > max(face.x, face.z) * 1.2) metres = along.xz;
            else if (surf > 0.5) metres = vec2(uv.x * 3.14159 * size.x, along.y);
            else metres = face.x > face.z ? along.zy : along.xy;
            #ifdef USE_MAP
              vMapUv = metres / surfMetric;
            #endif
            #ifdef USE_NORMALMAP
              vNormalMapUv = metres / surfMetric;
            #endif
          #endif
          #ifdef SURF_VARIANTS
            // The texture holds several facades side by side; every house keeps to one of them.
            float pick = floor(vHouse * surfVariants);
            #ifdef USE_MAP
              vMapUv.x = (vMapUv.x + pick) / surfVariants;
            #endif
            #ifdef USE_NORMALMAP
              vNormalMapUv.x = (vNormalMapUv.x + pick) / surfVariants;
            #endif
            #ifdef USE_EMISSIVEMAP
              vEmissiveMapUv.x = (vEmissiveMapUv.x + pick) / surfVariants;
            #endif
          #endif
        }`
      );
    shader.fragmentShader = defines + shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float surfWeather;
        uniform float surfMoss;
        uniform vec2 surfPanes;
        varying vec3 vPlace;
        varying float vRise;
        varying float vHouse;
        varying vec3 vGrain;
        uniform float surfGrain;
        uniform float surfLamps;
        #ifdef SURF_SNOW
          uniform float surfSnow;
          varying vec3 vFacing;
        #endif
        #if defined(SURF_MELT) || defined(SURF_SCORCH)
          uniform sampler2D surfMelt;
          varying vec2 vThere;
        #endif
        float grainHash(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
        float grainNoise(vec3 p) {
          vec3 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(grainHash(i), grainHash(i + vec3(1, 0, 0)), f.x), mix(grainHash(i + vec3(0, 1, 0)), grainHash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(grainHash(i + vec3(0, 0, 1)), grainHash(i + vec3(1, 0, 1)), f.x), mix(grainHash(i + vec3(0, 1, 1)), grainHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }
        float surfHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float surfNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(surfHash(i), surfHash(i + vec2(1, 0)), f.x), mix(surfHash(i + vec2(0, 1)), surfHash(i + 1.0), f.x), f.y);
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (surfWeather > 0.0) {
          float side = vPlace.x + vPlace.z * 1.13;
          float stain = surfNoise(vec2(side * 0.09, vPlace.y * 0.13)) * 0.6 + surfNoise(vec2(side * 0.31, vPlace.y * 0.37 + 9.0)) * 0.4;
          float streak = smoothstep(0.55, 0.95, surfNoise(vec2(side * 1.3, vPlace.y * 0.06)));
          diffuseColor.rgb *= 1.0 + surfWeather * ((stain - 0.5) * 0.75 - streak * 0.28);
        }
        #ifdef SURF_MOSS
          float damp = smoothstep(4.5, 0.2, vRise - surfMoss + surfNoise(vPlace.xz * 0.35 + vPlace.y * 0.2) * 3.0);
          float patches = smoothstep(0.35, 0.75, surfNoise(vec2(vPlace.x + vPlace.z, vPlace.y) * 0.9));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.075, 0.09, 0.035), damp * (0.35 + 0.45 * patches));
        #endif
        float grainHeight = 0.0;
        #ifdef SURF_GRAIN
          float grainRange = length(vViewPosition);
          if (grainRange < 60.0) {
            float close = 1.0 - smoothstep(20.0, 60.0, grainRange);
            float coarse = grainNoise(vGrain * 5.0);
            float medium = grainNoise(vGrain * 17.0);
            float fine = grainRange < 22.0 ? mix(grainNoise(vGrain * 53.0), 0.5, smoothstep(10.0, 22.0, grainRange)) : 0.5;
            float pits = smoothstep(0.34, 0.2, coarse * 0.45 + medium * 0.55);
            grainHeight = (coarse * 0.5 + medium * 0.32 + fine * 0.18 - pits * 0.35) * close * surfGrain;
            diffuseColor.rgb *= 1.0 + close * surfGrain * ((coarse - 0.5) * 0.22 + (medium - 0.5) * 0.24 + (fine - 0.5) * 0.26 - pits * 0.3);
          }
        #endif
        #ifdef SURF_SNOW
        {
          float up = normalize(vFacing).y;
          float drift = grainNoise(vPlace * 0.22) * 0.55 + grainNoise(vPlace * 0.9 + 11.0) * 0.3 + grainNoise(vPlace * 3.7) * 0.15;
          float lies = smoothstep(0.06, 0.2, up * surfSnow - 0.02 - (1.0 - up) * 0.35 - (1.0 - drift) * 0.62 + 0.12);
          // Wind presses some of it against walls.
          lies = max(lies, 0.55 * surfSnow * smoothstep(0.66, 0.86, drift) * step(-0.2, up));
          #ifdef SURF_MELT
            vec2 there = vPlace.xz + vThere;
            float heat = textureLod(surfMelt, there / 1536.0, 0.0).b * smoothstep(740.0, 660.0, distance(there, cameraPosition.xz));
            lies *= 1.0 - smoothstep(0.15, 0.5, heat + (drift - 0.5) * 0.3);
          #endif
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.85, 0.93) * (0.9 + 0.16 * drift), lies);
          grainHeight = mix(grainHeight, drift * 0.8, lies);
        }
        #endif
        #ifdef SURF_SCORCH
        {
          vec2 there = vPlace.xz + vThere;
          float range = distance(there, cameraPosition.xz);
          if (range < 760.0) {
            float ash = grainNoise(vPlace * 0.8) * 0.6 + grainNoise(vPlace * 2.9) * 0.4;
            float black = smoothstep(0.15, 0.7, textureLod(surfMelt, there / 1536.0, 0.0).r + (ash - 0.5) * 0.4) * smoothstep(750.0, 680.0, range);
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.018, 0.016, 0.014), vec3(0.1, 0.095, 0.09), smoothstep(0.55, 0.85, ash)), black * 0.9);
          }
        }
        #endif`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        #ifdef SURF_GRAIN
        {
          vec3 across = dFdx(-vViewPosition), down = dFdy(-vViewPosition);
          vec3 r1 = cross(down, normal), r2 = cross(normal, across);
          float area = dot(across, r1);
          float h = grainHeight * 0.035;
          normal = normalize(abs(area) * normal - sign(area) * (dFdx(h) * r1 + dFdy(h) * r2) + normal * 1e-9);
        }
        #endif`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        #ifdef SURF_NIGHT
          #ifdef USE_FOG
            totalEmissiveRadiance *= max(surfLamps, 1.0 - smoothstep(0.02, 0.12, dot(fogColor, vec3(0.3, 0.6, 0.1))));
          #else
            totalEmissiveRadiance *= 0.0;
          #endif
        #endif
        #ifdef SURF_WINDOWS
          float pane = surfHash(floor(vEmissiveMapUv * surfPanes) + vHouse * 91.0);
          totalEmissiveRadiance *= step(0.62, pane) * (0.5 + 0.9 * fract(pane * 17.0));
        #endif`
      );
  };
  material.customProgramCacheKey = () => `surface|${flags.join()}`;
  return material;
}

/**
 * Old houses are never quite straight: they lean and tilt a little, each street another way, by up to `most` metres.
 * The bend depends only on the place in the world and is much wider than a house, so a long wall and the small
 * parts on it move together and nothing opens up. Materials with `userData.straight` stay as they are.
 */
export function soften(material, most = 0.8) {
  if (!material.isMeshStandardMaterial || material.userData.straight) return material;
  material.userData.straight = true;
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `vec4 mvPosition = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      {
        mvPosition = modelMatrix * mvPosition;
        vec3 q = mvPosition.xyz;
        mvPosition.xyz += ${most.toFixed(3)} * vec3(
          sin(q.y * 0.075 + q.z * 0.055 + 1.0),
          0.3 * sin(q.x * 0.06 + q.z * 0.05 + 2.0),
          sin(q.y * 0.07 - q.x * 0.058 + 4.0));
      }
      mvPosition = viewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`
    );
  };
  material.customProgramCacheKey = () => `soft${most}|${key}`;
  return material;
}
