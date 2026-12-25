// Forms shared by the parts of Cinderhold. The island's basalt breaks into six-sided columns and its builders
// followed the stone, so nearly everything here is a hexagon. Hexagons stand with a corner to the south (+z).
export function createShapes(THREE, kit) {
  const flat = (geometry, wrap = 1) => {
    const g = geometry.toNonIndexed();
    g.computeVertexNormals();
    g.setAttribute('surf', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(wrap), 1));
    geometry.dispose();
    return kit.own(g);
  };
  const prism = (top = 0.5) => flat(new THREE.CylinderGeometry(top, 0.5, 1, 6).translate(0, 0.5, 0));
  const hex = prism();
  const taper = prism(0.45);
  const bowl = flat(new THREE.CylinderGeometry(0.5, 0.26, 1, 6).translate(0, 0.5, 0));
  const spire = flat(new THREE.ConeGeometry(0.5, 1, 6, 1, true).translate(0, 0.5, 0), 2);
  // A battlement like a tooth: thick at the root, its tip bent towards the outside (+z).
  const fang = (() => {
    const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0).toNonIndexed();
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) p.setXYZ(i, p.getX(i) * 0.3, 1, p.getZ(i) * 0.3 + 0.22);
    g.computeVertexNormals();
    return kit.own(g);
  })();

  const face = (k) => ((k + 0.5) * Math.PI) / 3; // direction a face looks: (sin, cos)
  const APOTHEM = Math.sqrt(3) / 2;
  return { hex, taper, bowl, spire, fang, face, APOTHEM };
}

/** Deterministic value for a cell. */
export const dice = (a, b = 0, k = 0) => {
  const v = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Visits the points of a hexagonal grid whose cells touch side by side. */
export function hexGrid(x0, z0, x1, z1, pitch, visit) {
  const row = (pitch * Math.sqrt(3)) / 2;
  for (let j = Math.floor(z0 / row); j * row <= z1; j++) for (let i = Math.floor(x0 / pitch); i * pitch <= x1; i++) visit((i + (j & 1 ? 0.5 : 0)) * pitch, j * row, i, j);
}
