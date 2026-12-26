// Solid tops of everything a region has built. The region is drawn once from above into a height map, so a
// dragon can land on walls, roofs and towers without any module describing its collision shape.

const SIZE = 2048;

export function createSurface(THREE, renderer, region) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) return null;
  const [hx, hz] = region.half_size;
  const { x: ox, z: oz } = region.root.position;
  const camera = new THREE.OrthographicCamera(-hx, hx, hz, -hz, 1, 6000);
  camera.position.set(ox, 3000, oz);
  camera.up.set(0, 0, -1);
  camera.lookAt(ox, 0, oz);

  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: `varying float vTop;
      void main() {
        vec4 p = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
        #endif
        p = modelMatrix * p;
        vTop = p.y;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: 'varying float vTop; void main() { gl_FragColor = vec4(vTop, 0.0, 0.0, 1.0); }',
  });
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.FloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
  const stage = new THREE.Scene();
  stage.overrideMaterial = material;

  // Smoke, foam, glass and leaves are not something to stand on.
  const hidden = [];
  region.root.traverse((o) => {
    if (o.visible && o.isMesh && (o.userData.soft || [o.material].flat().some((m) => m.transparent))) hidden.push(o);
  });
  for (const o of hidden) o.visible = false;
  const parent = region.root.parent;
  const color = renderer.getClearColor(new THREE.Color());
  const alpha = renderer.getClearAlpha();
  const pixels = new Float32Array(SIZE * SIZE * 4);
  try {
    stage.add(region.root);
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(stage, camera);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, pixels);
  } finally {
    renderer.setRenderTarget(null);
    renderer.setClearColor(color, alpha);
    parent.add(region.root);
    for (const o of hidden) o.visible = true;
    target.dispose();
    material.dispose();
  }

  const top = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < top.length; i++) top[i] = pixels[i * 4 + 3] ? pixels[i * 4] : -1000;
  const at = (column, row) => top[Math.min(SIZE - 1, Math.max(0, row)) * SIZE + Math.min(SIZE - 1, Math.max(0, column))];

  /** Height at a point in the region's own coordinates. */
  const surface = (x, z) => {
    const u = ((x + hx) / (2 * hx)) * SIZE - 0.5;
    const v = ((hz - z) / (2 * hz)) * SIZE - 0.5;
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - i, v - j];
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
  /** Something is gone: `height(x, z)` gives the new top within `r` metres, or null where nothing changed. */
  surface.lower = (x, z, r, height) => {
    const [du, dv] = [(2 * hx) / SIZE, (2 * hz) / SIZE];
    for (let row = Math.max(0, Math.floor((hz - z - r) / dv)); row <= Math.min(SIZE - 1, (hz - z + r) / dv); row++) {
      for (let column = Math.max(0, Math.floor((x + hx - r) / du)); column <= Math.min(SIZE - 1, (x + hx + r) / du); column++) {
        const y = height((column + 0.5) * du - hx, hz - (row + 0.5) * dv);
        if (y !== null) top[row * SIZE + column] = Math.min(top[row * SIZE + column], y);
      }
    }
  };
  return surface;
}
