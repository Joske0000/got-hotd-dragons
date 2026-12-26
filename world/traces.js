// What the dragon leaves behind round itself: prints and furrows in snow, foam on water. One picture, seen from above,
// moves along with the dragon; red is how far the snow is trodden down, green the rim pushed up round it, blue foam.
const SIDE = 1024;
const MOST = 24; // marks per frame

export function createTraces(THREE, renderer) {
  const make = () => new THREE.WebGLRenderTarget(SIDE, SIDE, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  let [now, last] = [make(), make()];
  const uniforms = {
    before: { value: null },
    shift: { value: new THREE.Vector2() }, // how far the picture has moved, in pictures
    at: { value: new THREE.Vector3() }, // corner x, z and size in metres
    time: { value: 0 },
    count: { value: 0 },
    line: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }, // from x, z to x, z
    kind: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }, // radius, tread, foam
  };
  const scene = new THREE.Scene();
  const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, uniforms,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D before;
      uniform vec2 shift;
      uniform vec3 at;
      uniform float time;
      uniform int count;
      uniform vec4 line[${MOST}], kind[${MOST}];
      varying vec2 vUv;
      void main() {
        vec2 from = vUv + shift;
        vec4 old = vec4(0.0);
        if (from.x > 0.0 && from.y > 0.0 && from.x < 1.0 && from.y < 1.0) {
          old = texture2D(before, from);
          // Foam spreads while it dies away; snow stays as it was trodden.
          float px = 1.0 / ${SIDE}.0;
          float round = (texture2D(before, from + vec2(px, 0.0)).b + texture2D(before, from - vec2(px, 0.0)).b + texture2D(before, from + vec2(0.0, px)).b + texture2D(before, from - vec2(0.0, px)).b) * 0.25;
          old.b = max(0.0, mix(old.b, round, min(0.8, time * 9.0)) * exp(-time * 0.3) - time * 0.012);
        }
        vec2 p = at.xy + vUv * at.z;
        for (int i = 0; i < ${MOST}; i++) {
          if (i >= count) break;
          vec2 a = line[i].xy, along = line[i].zw - a;
          float t = clamp(dot(p - a, along) / max(1e-4, dot(along, along)), 0.0, 1.0);
          float d = length(p - a - along * t) / kind[i].x;
          if (d > 2.0) continue;
          old.r = max(old.r, kind[i].y * (1.0 - smoothstep(0.72, 1.08, d)));
          old.g = max(old.g, kind[i].y * smoothstep(0.85, 1.12, d) * (1.0 - smoothstep(1.12, 1.75, d)));
          old.b = max(old.b, kind[i].z * (1.0 - smoothstep(0.3, 1.3, d)));
        }
        gl_FragColor = old;
      }`,
  }));
  sheet.frustumCulled = false;
  scene.add(sheet);

  const trace = { value: null };
  const place = { value: new THREE.Vector3(1e7, 1e7, 1) };
  const marks = [];
  let foam = 0; // seconds for which there is still foam to fade

  return {
    /** For shaders: the picture, and its corner (x, z) and size in metres. */
    uniforms: { traceMap: trace, tracePlace: place },
    /** A mark from (x, z) to (tx, tz), `r` metres wide to each side; `tread` and `foam` from 0 to 1. */
    mark(x, z, tx, tz, r, tread, foamy = 0) {
      if (marks.length < MOST) marks.push([x, z, tx, tz, r, tread, foamy]);
      if (foamy) foam = 14;
    },
    /** Call once per frame. `size`: how many metres the picture covers. */
    update(dt, { x, z }, size) {
      const texel = size / SIDE;
      const [cx, cz] = [x, z].map((v) => Math.round((v - size / 2) / texel) * texel);
      const old = place.value;
      foam -= dt;
      const far = Math.max(Math.abs(cx - old.x), Math.abs(cz - old.y));
      // Nothing new, nothing fading and still well covered: the picture can stay.
      if (!marks.length && foam <= 0 && old.z === size && far < size * 0.06) return;
      uniforms.shift.value.set((cx - old.x) / size, (cz - old.y) / size);
      if (old.z !== size) uniforms.shift.value.set(9, 9);
      place.value.set(cx, cz, size);
      uniforms.at.value.copy(place.value);
      uniforms.time.value = dt;
      uniforms.count.value = marks.length;
      marks.forEach(([ax, az, bx, bz, r, tread, foamy], i) => {
        uniforms.line.value[i].set(ax, az, bx, bz);
        uniforms.kind.value[i].set(r, tread, foamy, 0);
      });
      marks.length = 0;
      [now, last] = [last, now];
      uniforms.before.value = last.texture;
      const target = renderer.getRenderTarget();
      renderer.setRenderTarget(now);
      renderer.render(scene, eye);
      renderer.setRenderTarget(target);
      trace.value = now.texture;
    },
  };
}
