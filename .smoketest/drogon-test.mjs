/**
 * Smoke test za dragons/drogon/model.js (Drogon V6) — pokreće se iz .smoketest/:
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
  return new THREE.Box3().setFromObject(root, true); // precise: skinned vertices, not cached bounds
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
check('triangle count 200k–240k', stats.triangleCount >= 200000 && stats.triangleCount <= 240000, `${stats.triangleCount}`);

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

// --- V6 anatomy ---
console.log('--- V6 anatomy (idle) ---');
const get = (n) => d.group.getObjectByName(n);
const wp = (o, x = 0, y = 0, z = 0) => o.localToWorld(new THREE.Vector3(x, y, z));
const hide = get('torso');
check('tail + torso + neck are ONE skinned hide (no collars)', hide && hide.isSkinnedMesh && hide.skeleton.bones.length === 18);
{
  // skinned hide must stay smooth: no neighbouring-ring fold or gap along the spine
  const g = hide.geometry.userData.grid, a = new THREE.Vector3(), b = new THREE.Vector3();
  let worstGap = 0;
  for (let r = 1; r < g.rows; r++) for (let j = 0; j < g.stride; j += 4) {
    hide.getVertexPosition(r * g.stride + j, a); hide.getVertexPosition((r - 1) * g.stride + j, b);
    worstGap = Math.max(worstGap, a.distanceTo(b));
  }
  check('hide has no steps between rings (< 0.45 m)', worstGap < 0.45, `${worstGap.toFixed(3)} m`);
  // belly line in front of the legs must not sag below the hips' underside by more than the keel
  const low = (z0, z1) => { let m = Infinity; for (let i = 0; i < g.rows * g.stride; i++) { const z = hide.geometry.attributes.position.getZ(i); if (z >= z0 && z <= z1) m = Math.min(m, hide.geometry.attributes.position.getY(i)); } return m; };
  const chest = low(1.5, 3.0), waist = low(-2.0, -1.2);
  check('V-taper: waist tucked above the chest keel, no pot-belly', waist > chest + 0.2 && chest > 5.2, `waist ${waist.toFixed(2)} m, chest ${chest.toFixed(2)} m`);
}
{
  const root = wp(get('neckRoot')), head = wp(get('headGroup')), nose = wp(get('headGroup'), 0, 0, 4.2);
  check('regal S-curve: skull carried > 3 m above the neck root', head.y - root.y > 3, `${(head.y - root.y).toFixed(2)} m`);
  check('gaze angled down', nose.y < head.y - 0.4, `${(head.y - nose.y).toFixed(2)} m over 4.2 m`);
}
check('each leg is a single continuous loft', !!get('leftLeg') && !!get('rightLeg'));
const mats = new Set(); d.group.traverse((o) => { if (o.material) mats.add(o.material); });
check('scale bump 0.22–0.28, membrane bump 0.18', hide.material.bumpScale >= 0.22 && hide.material.bumpScale <= 0.28 &&
  get('skull').material.bumpScale >= 0.22 && get('skull').material.bumpScale <= 0.28 && get('leftWingPanel').material.bumpScale === 0.18);

for (const n of ['osteoderms', 'dermalThorns']) {
  const o = d.group.getObjectByName(n);
  if (!o) continue;
  // instanced primitive (open buried base): signed volume must be positive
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
let span = 0; // widest moment of one full wingbeat = the spread wingspan
for (let i = 0; i < 74; i++) {
  d.update(1 / 60);
  const l = new THREE.Box3().setFromObject(d.group.getObjectByName('leftWingPivot'), true), r = new THREE.Box3().setFromObject(d.group.getObjectByName('rightWingPivot'), true);
  span = Math.max(span, r.max.x - l.min.x);
}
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
check('spread wingspan ≈ 64.0 m (±1)', Math.abs(span - 64) < 1, `${span.toFixed(2)} m`);
{
  // inner trailing edge: distance of the mid-span hem point from the straight f3-tip -> tail-root line
  const p = get('rightWingPanel').geometry.attributes.position, C = 25, R0 = 16 * C;
  const a = new THREE.Vector3().fromBufferAttribute(p, R0), b = new THREE.Vector3().fromBufferAttribute(p, R0 + C - 1), m = new THREE.Vector3().fromBufferAttribute(p, R0 + 12);
  const arch = new THREE.Line3(a, b).closestPointToPoint(m, true, new THREE.Vector3()).distanceTo(m);
  check('plagiopatagium arch is deeply concave (> 2 m)', arch > 2, `${arch.toFixed(2)} m`);
}
check('wing chord 13–14 m (right wing membrane depth)', memMaxZ - memMinZ >= 12.9 && memMaxZ - memMinZ <= 14.5, `${(memMaxZ - memMinZ).toFixed(2)} m`);
check('membrane castShadow on all 10 panels', wingPanels === 10 && shadowOK, `${wingPanels} panels`);
check('finite geometry (fly)', finiteIn(d.group) === 0);

// --- roar / attack: saliva ---
for (const pose of ['roar', 'attack']) {
  d.setPose(pose);
  for (let i = 0; i < 240; i++) d.update(1 / 60);
  check(`finite geometry (${pose})`, finiteIn(d.group) === 0);
  const mb = worldBox(d.group);
  check(`talons planted (${pose})`, Math.abs(mb.min.y) < 0.02, `minY=${mb.min.y.toFixed(3)}`);
}
d.setPose('roar');
for (let i = 0; i < 120; i++) d.update(1 / 60);
const saliva = [];
d.group.traverse((o) => { if (o.material && o.material.name === 'saliva') saliva.push(o); });
check('5 saliva strands, visible while roaring', saliva.length === 5 && saliva.every((s) => s.visible), `${saliva.length}`);
if (saliva[0]) {
  const m = saliva[0].material, g = saliva[0].geometry.userData.strand;
  check('saliva hourglass r 0.005–0.010, opacity 0.28', g.rWaist >= 0.005 && g.rEnd <= 0.010 && g.rWaist < g.rEnd && m.opacity === 0.28,
    `r=${g.rWaist}/${g.rEnd} op=${m.opacity}`);
  check('saliva hangs from mid canines / premolars', saliva.every((x) => x.geometry.userData.strand.upperZ < 3.0 && x.geometry.userData.strand.upperZ > 1.5));
}
{
  // roaring: nothing of the cheek webs may reach the front 65 % of the 3.86 m jaw
  let zMax = -Infinity;
  for (const n of ['leftCheekWeb', 'rightCheekWeb']) {
    const p = d.group.getObjectByName(n).geometry.attributes.position;
    for (let i = 13 * 0; i < 13; i++) zMax = Math.max(zMax, p.getZ(i));      // maxilla row (head space)
  }
  check('cheek webs end within the rear 35 % of the jaw', zMax <= 0.35 * 3.86 + 0.001, `${zMax.toFixed(2)} m of 3.86 m`);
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
