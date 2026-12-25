// Water surface: layered travelling waves in the shader, sky tint at grazing angles. The open sea of the
// world uses it too, so there is no seam at the edge of the region.
export function createWater(material) {
  const clock = { value: 0 };
  const water = material({ color: '#4a6d72', roughness: 0.2, metalness: 0.1 });
  water.onBeforeCompile = (shader) => {
    shader.uniforms.seaTime = clock;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSea;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSea = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float seaTime;
        varying vec3 vSea;
        float seaHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float seaNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(seaHash(i), seaHash(i + vec2(1, 0)), f.x), mix(seaHash(i + vec2(0, 1)), seaHash(i + 1.0), f.x), f.y);
        }
        float seaHeight(vec2 p, float fine) {
          float t = seaTime;
          return seaNoise(p * 0.035 + vec2(t * 0.11, t * 0.05)) * 1.6
            + seaNoise(p * 0.11 + vec2(-t * 0.17, t * 0.21)) * 0.55
            + (seaNoise(p * 0.37 + vec2(t * 0.5, -t * 0.34)) * 0.18 + seaNoise(p * 1.1 - t * 0.7) * 0.05) * fine;
        }`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        float seaRange = length(vViewPosition);
        float fine = 1.0 - smoothstep(80.0, 500.0, seaRange);
        float calm = 1.0 - 0.75 * smoothstep(400.0, 4000.0, seaRange);
        float e = 0.3;
        float here = seaHeight(vSea.xz, fine);
        vec3 seaNormal = normalize(vec3((here - seaHeight(vSea.xz + vec2(e, 0.0), fine)) / e * calm, 1.0, (here - seaHeight(vSea.xz + vec2(0.0, e), fine)) / e * calm));
        normal = normalize((viewMatrix * vec4(seaNormal, 0.0)).xyz);`
      )
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.8 + 0.4 * seaNoise(vSea.xz * 0.004 + seaTime * 0.01);')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        #ifdef USE_FOG
          float grazing = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 4.0);
          totalEmissiveRadiance += fogColor * grazing * 0.45;
        #endif`
      );
  };
  return { water, clock };
}

/** River and sea of the region, with foam along the shores. */
export function createSea(THREE, kit, layout, far) {
  const { water, clock } = createWater((params) => kit.material(params));
  kit.mesh(new THREE.PlaneGeometry(far * 2, far * 2).rotateX(-Math.PI / 2), water).castShadow = false;

  // Foam: a strip on the water side of both shores; broken white streaks that wash in and out.
  const foamMap = kit.texture(256, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    let n = 12345;
    const r = () => ((n = (n * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 700; i++) {
      const v = r() ** 2;
      ctx.fillStyle = `rgba(235,240,238,${(1 - v) * 0.5})`;
      ctx.beginPath();
      ctx.ellipse(r() * w, v * h, 2 + r() * 9, 1 + r() * 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  if (foamMap) {
    const positions = [];
    const uvs = [];
    for (const [line, side] of [[layout.water.north_shore, 1], [layout.water.south_shore, -1]]) {
      let along = 0;
      for (let i = 1; i < line.length; i++) {
        const [ax, az] = line[i - 1];
        const [bx, bz] = line[i];
        const next = along + Math.hypot(bx - ax, bz - az) / 40;
        const width = 9 * side;
        const a = [ax, 0.12, az - side * 1.5], b = [bx, 0.12, bz - side * 1.5], c = [bx, 0.12, bz + width], d = [ax, 0.12, az + width];
        // v = 0 is the bright edge of the canvas, at the shore.
        const corners = side > 0 ? [[a, along, 1], [d, along, 0], [c, next, 0], [a, along, 1], [c, next, 0], [b, next, 1]] : [[a, along, 1], [c, next, 0], [d, along, 0], [a, along, 1], [b, next, 1], [c, next, 0]];
        for (const [p, u, v] of corners) {
          positions.push(...p);
          uvs.push(u, v);
        }
        along = next;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    const foam = kit.mesh(g, kit.material({ color: 0xffffff, map: foamMap, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    foam.castShadow = false;
  }

  return {
    update(time) {
      clock.value = time;
      if (!foamMap) return;
      foamMap.offset.x = (time * 0.015) % 1;
      foamMap.offset.y = Math.sin(time * 0.7) * 0.08;
    },
  };
}
