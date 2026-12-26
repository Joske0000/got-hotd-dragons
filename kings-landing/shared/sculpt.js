// Tools for organic shapes made of code: cacti, bones, logs, stone dragons.

/** Collects parts with a colour each into one geometry; dents and ribs come from `shape(v)`. */
export function sculpt(THREE) {
  const position = [];
  const normal = [];
  const color = [];
  const tone = new THREE.Color();
  return {
    add(geometry, paint, { at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1], shape = null } = {}) {
      const g = geometry.index ? geometry : geometry.clone();
      const p = g.attributes.position;
      const v = new THREE.Vector3();
      if (shape) for (let i = 0; i < p.count; i++) p.setXYZ(i, ...shape(v.fromBufferAttribute(p, i)).toArray());
      g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...scale)));
      g.computeVertexNormals();
      const flat = g.index ? g.toNonIndexed() : g;
      for (const value of flat.attributes.position.array) position.push(value);
      for (const value of flat.attributes.normal.array) normal.push(value);
      for (let i = 0; i < flat.attributes.position.count; i++) color.push(...(typeof paint === 'function' ? tone.set(paint(v.fromBufferAttribute(flat.attributes.position, i))) : tone.set(paint)).toArray());
    },
    build() {
      const g = new THREE.BufferGeometry();
      for (const [name, data] of [['position', position], ['normal', normal], ['color', color]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, 3));
      return g;
    },
  };
}

/** A tube through points [x, y, z, radius] with `ribs` ridges along it. */
export function pipe(THREE, points, sides = 12, ribs = 0, depth = 0.16) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const rows = points.length * 3;
  const frames = curve.computeFrenetFrames(rows, false);
  const position = [];
  const index = [];
  const c = new THREE.Vector3();
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    curve.getPoint(t, c);
    const u = t * (points.length - 1);
    const k = Math.min(points.length - 2, Math.floor(u));
    const radius = points[k][3] + (points[k + 1][3] - points[k][3]) * (u - k);
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      const r = radius * (1 - (ribs ? depth * (0.5 + 0.5 * Math.cos(a * ribs)) : 0));
      const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
      position.push(c.x + frames.normals[i].x * x + frames.binormals[i].x * y, c.y + frames.normals[i].y * x + frames.binormals[i].y * y, c.z + frames.normals[i].z * x + frames.binormals[i].z * y);
      if (i < rows) {
        const [p, q] = [i * sides + s, i * sides + ((s + 1) % sides)];
        index.push(p, q, p + sides, q, q + sides, p + sides);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  return g;
}
