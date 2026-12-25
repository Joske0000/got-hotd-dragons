/**
 * Smoke test za dragons/drogon/model.js (Drogon V5.1) — pokreće se iz .smoketest/:
 *   node drogon-test.mjs
 * Node nema `document` -> testira i fallback-putanju bez CanvasTexture.
 */
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { createDragon } from '../dragons/drogon/model.js';

let failures = 0;
function check(label, cond, info = '') {
  console.log(`  ${cond ? 'PASS' : 'FAIL'} — ${label}${info ? ` (${info})` : ''}`);
  if (!cond) failures++;
}
function finiteIn(root) {
  let bad = 0;
  root.traverse((o) => {
    const p = o.geometry && o.geometry.attributes && o.geometry.attributes.position;
    if (p) for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i])) bad++;
  });
  return bad;
}
function worldBox(root) {
  root.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(root);
}
const fmt = (b) => `X ${b.min.x.toFixed(2)}..${b.max.x.toFixed(2)} | Y ${b.min.y.toFixed(2)}..${b.max.y.toFixed(2)} | Z ${b.min.z.toFixed(2)}..${b.max.z.toFixed(2)}`;

/**
 * Winding audit for tube-like meshes: share of triangles whose face normal
 * points away from the local axis (estimated per ring of the grid stored in
 * geometry.userData.grid, else from the geometry's centroid).
 */
function outwardShare(geo) {
  const pos = geo.attributes.position;
  const idx = geo.index ? geo.index.array : null;
  if (!idx) return 1;
  const grid = geo.userData && geo.userData.grid;
  const centers = [];
  if (grid) {
    for (let r = 0; r < grid.rows; r++) {
      const c = new THREE.Vector3();
      for (let j = 0; j < grid.stride - 1; j++) c.add(new THREE.Vector3().fromBufferAttribute(pos, r * grid.stride + j));
      centers.push(c.multiplyScalar(1 / (grid.stride - 1)));
    }
  }
  geo.computeBoundingBox();
  const gc = geo.boundingBox.getCenter(new THREE.Vector3());
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const n = new THREE.Vector3(), m = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  let out = 0, total = 0;
  const gridVerts = grid ? grid.rows * grid.stride : 0;
  for (let t = 0; t < idx.length; t += 3) {
    if (grid && (idx[t] >= gridVerts || idx[t + 1] >= gridVerts || idx[t + 2] >= gridVerts)) continue; // caps
    if (grid) { // skip sub-centimetre needle-tip rings (fang/talon points): normals there are noise
      const row = Math.floor(idx[t] / grid.stride);
      if (a.fromBufferAttribute(pos, row * grid.stride).distanceTo(centers[row]) < 0.012) continue;
    }
    a.fromBufferAttribute(pos, idx[t]); b.fromBufferAttribute(pos, idx[t + 1]); c.fromBufferAttribute(pos, idx[t + 2]);
    n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
    if (n.lengthSq() < 1e-14) continue;
    m.copy(a).add(b).add(c).multiplyScalar(1 / 3);
    const ref = grid ? centers[Math.floor(idx[t] / grid.stride)] : gc;
    if (n.dot(m.sub(ref)) > 0) out++;
    total++;
  }
  return total ? out / total : 1;
}

const d = createDragon(THREE, {});

console.log('--- API & anatomy ---');
check('API surface', typeof d.group === 'object' &&
  ['update', 'setPose', 'setFireBreath', 'getStats', 'dispose'].every((k) => typeof d[k] === 'function'));
check('root name "drogon_root"', d.group.name === 'drogon_root', d.group.name);
let legs = 0, wingPivots = 0, stray = 0;
d.group.traverse((o) => {
  if (/^(left|right)LegPivot$/.test(o.name)) legs++;
  if (/^(left|right)WingPivot$/.test(o.name)) wingPivots++;
  if (/frontLeg|frontArm|foreleg/i.test(o.name)) stray++;
});
check('strict wyvern: 2 legs + 2 wings, no forelimbs', legs === 2 && wingPivots === 2 && stray === 0);
const osteo = d.group.getObjectByName('osteoderms');
const thorns = d.group.getObjectByName('dermalThorns');
check('osteoderms InstancedMesh ~850', osteo && osteo.isInstancedMesh && osteo.count >= 800, osteo ? `${osteo.count}` : 'missing');
check('dermalThorns InstancedMesh 1,100–1,400', thorns && thorns.isInstancedMesh && thorns.count >= 1100 && thorns.count <= 1400,
  thorns ? `${thorns.count}` : 'missing');

// --- IDLE ---
console.log('--- IDLE (300 frames) ---');
for (let i = 0; i < 300; i++) d.update(1 / 60);
let box = worldBox(d.group);
console.log('  bbox:', fmt(box));
const W = box.max.x - box.min.x, H = box.max.y - box.min.y, Z = box.max.z - box.min.z;
check('talons on y = 0', Math.abs(box.min.y) < 0.05, `minY=${box.min.y.toFixed(3)}`);
check('length Z ≈ 42.0 m (±1)', Math.abs(Z - 42) < 1, `${Z.toFixed(2)} m`);
check('finite geometry (idle)', finiteIn(d.group) === 0);
const stats = d.getStats();
console.log('  stats:', JSON.stringify(stats));
check('triangle count 180k–220k', stats.triangleCount >= 180000 && stats.triangleCount <= 220000, `${stats.triangleCount}`);

// --- winding audit on lofted/tube meshes ---
console.log('--- outward winding audit ---');
const audit = [];
d.group.traverse((o) => {
  if (!o.isMesh || o.isInstancedMesh || !o.geometry.userData.grid) return;
  if (o.material && o.material.side === THREE.BackSide) return; // pharynx is meant to face inward
  audit.push({ name: o.name || o.parent.name, share: outwardShare(o.geometry) });
});
const worst = audit.reduce((w, a) => (a.share < w.share ? a : w), { share: 1, name: '-' });
check(`all ${audit.length} grid meshes outward (>= 97% faces)`, worst.share >= 0.97, `worst ${worst.name} ${(worst.share * 100).toFixed(1)}%`);
const tailAudit = audit.filter((a) => /^tailSegment/.test(a.name));
check('all 10 tail segments outward (V4 had them inside-out)', tailAudit.length >= 10 && tailAudit.every((a) => a.share > 0.99),
  tailAudit.map((a) => `${(a.share * 100).toFixed(0)}%`).join(' '));
for (const n of ['osteoderms', 'dermalThorns']) {
  const o = d.group.getObjectByName(n);
  if (!o) continue;
  // closed instanced primitive: signed volume must be positive
  const g = o.geometry, p = g.attributes.position, ix = g.index.array;
  let vol = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < ix.length; t += 3) {
    a.fromBufferAttribute(p, ix[t]); b.fromBufferAttribute(p, ix[t + 1]); c.fromBufferAttribute(p, ix[t + 2]);
    vol += a.dot(b.clone().cross(c)) / 6;
  }
  check(`${n} primitive outward (signed volume > 0)`, vol > 0, vol.toExponential(2));
}

// --- wings ---
let memMinZ = Infinity, memMaxZ = -Infinity, shadowOK = true, wingPanels = 0;
d.setPose('fly');
for (let i = 0; i < 240; i++) d.update(1 / 60);
d.group.updateMatrixWorld(true);
d.group.traverse((o) => {
  if (/WingPanel$/.test(o.name)) {
    wingPanels++;
    if (!o.castShadow) shadowOK = false;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (o.parent && Math.sign(p.getX(i)) > 0) { memMinZ = Math.min(memMinZ, p.getZ(i)); memMaxZ = Math.max(memMaxZ, p.getZ(i)); }
    }
  }
});
console.log('--- FLY ---');
box = worldBox(d.group);
console.log('  bbox:', fmt(box));
check('wingspan ≈ 64.0 m in fly (±1.5)', Math.abs(box.max.x - box.min.x - 64) < 1.5, `${(box.max.x - box.min.x).toFixed(2)} m`);
check('wing chord 13–14 m (right wing membrane depth)', memMaxZ - memMinZ >= 12.9 && memMaxZ - memMinZ <= 14.5, `${(memMaxZ - memMinZ).toFixed(2)} m`);
check('membrane castShadow on all 10 panels', wingPanels === 10 && shadowOK, `${wingPanels} panels`);
check('finite geometry (fly)', finiteIn(d.group) === 0);

// --- roar / attack: saliva ---
for (const pose of ['roar', 'attack']) {
  d.setPose(pose);
  for (let i = 0; i < 240; i++) d.update(1 / 60);
  check(`finite geometry (${pose})`, finiteIn(d.group) === 0);
}
d.setPose('roar');
for (let i = 0; i < 120; i++) d.update(1 / 60);
const saliva = [];
d.group.traverse((o) => { if (o.material && o.material.name === 'saliva') saliva.push(o); });
check('5 saliva strands, visible while roaring', saliva.length === 5 && saliva.every((s) => s.visible), `${saliva.length}`);
if (saliva[0]) {
  const m = saliva[0].material, g = saliva[0].geometry.parameters;
  check('saliva razor-thin & translucent', g.radiusTop <= 0.014 && g.radiusTop >= 0.010 && m.opacity >= 0.28 && m.opacity <= 0.32 && m.roughness <= 0.08 && m.clearcoat === 1,
    `r=${g.radiusTop}/${g.radiusBottom} op=${m.opacity} rough=${m.roughness}`);
}
d.setPose('idle');
for (let i = 0; i < 300; i++) d.update(1 / 60);
check('saliva hidden with jaw closed (idle)', saliva.every((s) => !s.visible));
box = worldBox(d.group);
check('back to idle: talons on y = 0', Math.abs(box.min.y) < 0.05, `minY=${box.min.y.toFixed(3)}`);

d.dispose();
const lines = readFileSync(new URL('../dragons/drogon/model.js', import.meta.url), 'utf8').split('\n').length;
console.log(`\nlines: ${lines} | tris: ${stats.triangleCount} | idle W×H×Z: ${W.toFixed(2)} × ${H.toFixed(2)} × ${Z.toFixed(2)} m`);
console.log(failures ? `\n${failures} FAIL` : '\nALL PASS');
process.exit(failures ? 1 : 0);
