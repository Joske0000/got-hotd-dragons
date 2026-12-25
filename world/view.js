// Draws the world into a picture of its own first. Before the water is drawn it takes a copy of what is there already,
// colour and depth, so that the water can show the ground below it and mirror the shore.
export function createView(THREE, renderer, { samples = 4 } = {}) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const target = (extra) => {
    const t = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, ...extra });
    // Filled with finished colours, exactly as the screen would be, so materials need no second program.
    t.texture.colorSpace = THREE.SRGBColorSpace;
    t.texture.internalFormat = 'RGBA8';
    t.isXRRenderTarget = true;
    return t;
  };
  const canvas = target({ samples, resolveDepthBuffer: false });
  const depth = new THREE.DepthTexture(size.x, size.y, THREE.UnsignedIntType);
  depth.minFilter = depth.magFilter = THREE.NearestFilter;
  const copy = target({ depthTexture: depth });

  const screen = new THREE.Scene();
  const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { map: { value: canvas.texture } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(map, vUv).rgb, 1.0); }',
  }));
  sheet.frustumCulled = false;
  screen.add(sheet);

  const uniforms = {
    seenColor: { value: copy.texture },
    seenDepth: { value: depth },
    seenSize: { value: size.clone() },
    seenRange: { value: new THREE.Vector2(1, 1000) }, // near and far plane
    seenLens: { value: new THREE.Matrix4() },
  };
  let taken = true;

  /** To be called by whatever wants to look at the picture so far (onBeforeRender of the water). */
  function look() {
    if (taken) return;
    taken = true;
    const gl = renderer.getContext();
    const [from, to] = [canvas, copy].map((t) => renderer.properties.get(t));
    const source = from.__webglMultisampledFramebuffer ?? from.__webglFramebuffer;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, source);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.__webglFramebuffer);
    gl.blitFramebuffer(0, 0, size.x, size.y, 0, 0, size.x, size.y, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, source);
  }

  function render(scene, camera) {
    const now = renderer.getDrawingBufferSize(new THREE.Vector2());
    if (!now.equals(size)) {
      size.copy(now);
      canvas.setSize(size.x, size.y);
      copy.setSize(size.x, size.y);
      uniforms.seenSize.value.copy(size);
    }
    renderer.initRenderTarget(copy);
    uniforms.seenRange.value.set(camera.near, camera.far);
    uniforms.seenLens.value.copy(camera.projectionMatrix);
    taken = false;
    renderer.setRenderTarget(canvas);
    renderer.render(scene, camera);
    taken = true;
    const { calls, triangles } = renderer.info.render;
    renderer.setRenderTarget(null);
    renderer.render(screen, eye);
    Object.assign(renderer.info.render, { calls, triangles });
  }
  return { render, look, uniforms, target: canvas };
}
