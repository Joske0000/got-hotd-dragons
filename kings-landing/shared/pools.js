// Instanced meshes whose contents follow the camera (grass, near trees, house details). A new set is worked out
// a little per frame in spare arrays and swapped in when it is complete, so moving about never stalls a frame.

export function createPools(THREE, kit) {
  const pools = [];
  let job = null;

  /** A pool to write to: raise `count` and fill `matrix` (16 numbers each) and `color` (3 each). */
  function pool(geometry, material, capacity, shadow = false) {
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);
    mesh.setColorAt(0, new THREE.Color());
    mesh.count = 0;
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.userData.soft = true;
    kit.group.add(mesh);
    const entry = { mesh, capacity, count: 0, matrix: new Float32Array(capacity * 16), color: new Float32Array(capacity * 3) };
    pools.push(entry);
    return entry;
  }

  function finish() {
    for (const entry of pools) {
      const { mesh } = entry;
      mesh.count = entry.count;
      mesh.visible = entry.count > 0;
      for (const [attribute, key] of [[mesh.instanceMatrix, 'matrix'], [mesh.instanceColor, 'color']]) {
        [attribute.array, entry[key]] = [entry[key], attribute.array];
        // Uploads only the part that is in use.
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, entry.count * attribute.itemSize);
        attribute.needsUpdate = true;
      }
    }
    job.done?.();
    job = null;
  }

  /** Works on the running job for about `budget` milliseconds. */
  function step(budget = 1.5) {
    if (!job) return;
    const until = performance.now() + budget;
    do if (job.steps.next().done) return finish();
    while (performance.now() < until);
  }

  return {
    pool,
    step,
    busy: () => job !== null,
    /** `steps` is a generator that fills the pools and yields now and then. With `now` it runs to the end at once. */
    start(steps, { done, now = false } = {}) {
      for (const entry of pools) entry.count = 0;
      job = { steps, done };
      if (now) step(Infinity);
    },
    /** Takes away what stands where `inside(x, z)` holds, from the picture and from the running job. */
    raze(inside) {
      for (const { mesh, count, matrix } of pools) {
        const shown = mesh.instanceMatrix;
        for (const [list, n] of [[shown.array, mesh.count], [matrix, count]]) {
          for (let o = 0; o < n * 16; o += 16) {
            if (!list[o + 15] || !inside(list[o + 12], list[o + 14])) continue;
            list.fill(0, o, o + 12);
            if (list === shown.array) shown.needsUpdate = true;
          }
        }
      }
    },
    clear() {
      job = null;
      for (const { mesh } of pools) {
        mesh.count = 0;
        mesh.visible = false;
      }
    },
  };
}
