/**
 * Smoke test za dragons/drogon/model.js (Drogon V7) — pokreće se iz .smoketest/:
 *   node drogon-test.mjs
 * Node nema `document` -> testira i fallback-putanju bez CanvasTexture.
 * Težište: fizika krila (membrana prati kosti, puni se zrakom, stabilna je),
 * oslonac na zglobove krila i Drogonova anatomija (koža, lubanja, slina).
 */
import * as THREE from 'three';
import { createDragon } from '../dragons/drogon/model.js';

const DU = 42 / 42; // meters per design unit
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
  return new THREE.Box3().setFromObject(root, true);
}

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
const get = (n) => d.group.getObjectByName(n);
const at = (n) => new THREE.Vector3().setFromMatrixPosition(get(n).matrixWorld);
const run = (seconds, dt = 1 / 60, each) => {
  for (let i = 0; i < Math.round(seconds / dt); i++) { d.update(dt); if (each) { d.group.updateMatrixWorld(true); each(i); } }
  d.group.updateMatrixWorld(true);
};
const panels = [];
d.group.traverse((o) => { if (/^(left|right)WingPanel$/.test(o.name)) panels.push(o); });

console.log('--- API i anatomija ---');
check('API', ['update', 'setPose', 'setFireBreath', 'getStats', 'dispose'].every((k) => typeof d[k] === 'function'));
let legs = 0, wingPivots = 0, stray = 0;
d.group.traverse((o) => {
  if (/^(left|right)LegPivot$/.test(o.name)) legs++;
  if (/^(left|right)WingPivot$/.test(o.name)) wingPivots++;
  if (/frontLeg|frontArm|foreleg/i.test(o.name)) stray++;
});
check('wyvern: 2 noge + 2 krila, bez prednjih nogu', legs === 2 && wingPivots === 2 && stray === 0);
const stats = d.getStats();
check('trokuta <= 300k', stats.triangleCount > 150000 && stats.triangleCount <= 300000, `${stats.triangleCount}`);

console.log('--- mirovanje ---');
run(5);
let box = worldBox(d.group);
check('kandže na y = 0', Math.abs(box.min.y) < 0.15, `${box.min.y.toFixed(2)} m`);
check('dužina 42 m (±1)', Math.abs(box.max.z - box.min.z - 42) < 1, `${(box.max.z - box.min.z).toFixed(1)} m`);
const withers = (() => {
  const h = get('torso'), v = new THREE.Vector3(), rest = h.geometry.attributes.position;
  let top = 0;
  for (let i = 0; i < rest.count; i++) if (rest.getZ(i) > 1.5 && rest.getZ(i) < 3.5) top = Math.max(top, h.localToWorld(h.getVertexPosition(i, v)).y);
  return top;
})();
check('greben (koža, bez bodlji) 10,8–12,5 m', withers > 10.8 && withers < 12.5, `${withers.toFixed(1)} m`);
{ // vodeći prst sklopljenog krila strši kao u seriji, ali ne nadvisuje glavu
  let tip = 0;
  const q = new THREE.Vector3();
  for (const m of panels) for (let i = 0; i < 425; i++) tip = Math.max(tip, m.localToWorld(q.fromBufferAttribute(m.geometry.attributes.position, i)).y);
  check('vrhovi krila iznad leđa (1,0–1,25 visine grebena)', tip / withers > 1.0 && tip / withers < 1.25, `${(tip / withers).toFixed(2)}`);
}
{ // sklopljeni vodeći prst ide iza ruke: nijedna njegova točka nije unutar nadlaktice, lakta ni podlaktice
  const q = new THREE.Vector3(), n = new THREE.Vector3(), knuckle = at('leftWrist'), arm = [];
  const solid = (o) => o.children.filter((m) => m.isMesh && !m.isInstancedMesh && !/Panel/.test(m.name) && m.geometry.attributes.position.count >= 150);
  for (const m of [...solid(get('leftWingPivot')), ...solid(get('leftWrist').parent)]) {
    const g = m.geometry.attributes;
    for (let i = 0; i < g.position.count; i++) arm.push([m.localToWorld(q.fromBufferAttribute(g.position, i)).clone(), n.fromBufferAttribute(g.normal, i).transformDirection(m.matrixWorld).clone()]);
  }
  let gap = 1e9;
  for (const j of [0, 1, 2]) for (const m of solid(get(`leftFinger0_${j}`))) for (let i = 0; i < m.geometry.attributes.position.count; i++) {
    m.localToWorld(q.fromBufferAttribute(m.geometry.attributes.position, i));
    if (q.distanceTo(knuckle) < 2.5 * DU) continue;
    let near = 1e9, hit = null;
    for (const a of arm) { const r = q.distanceToSquared(a[0]); if (r < near) { near = r; hit = a; } }
    gap = Math.min(gap, Math.sign(n.subVectors(q, hit[0]).dot(hit[1])) * Math.sqrt(near) / DU);
  }
  check('vodeći prst ne prolazi kroz ruku', gap > 0.1, `razmak ${(gap * DU).toFixed(2)} m`);
  // gornja tri prsta leže iza stražnjeg jedra; dodir je dopušten samo uz zapešće, gdje se sve sastaje
  const sail = []; d.group.traverse((m) => { if (m.name === 'leftWingPanel' && m.geometry.attributes.position.count === 425) sail.push(m); });
  const side = sail[0].material.side; sail[0].material.side = THREE.DoubleSide;
  sail[0].geometry.computeBoundingSphere(); sail[0].geometry.computeBoundingBox();
  const ray = new THREE.Raycaster(); let far = 0;
  for (const F of [0, 1, 2]) for (const j of [0, 1, 2]) {
    const from = at(`leftFinger${F}_${j}`), to = from.clone();
    for (const m of solid(get(`leftFinger${F}_${j}`))) for (let i = 0; i < m.geometry.attributes.position.count; i++) if (m.localToWorld(q.fromBufferAttribute(m.geometry.attributes.position, i)).distanceTo(from) > to.distanceTo(from)) to.copy(q);
    ray.set(from, n.subVectors(to, from).normalize()); ray.far = from.distanceTo(to);
    for (const h of ray.intersectObject(sail[0], false)) far = Math.max(far, h.point.distanceTo(knuckle) / DU);
  }
  sail[0].material.side = side;
  check('prsti ne prolaze kroz stražnje jedro', far < 5.5, `najdalji dodir ${(far * DU).toFixed(1)} m od zapešća`);
}
{
  const L = at('leftWrist'), R = at('rightWrist');
  check('lijevo i desno krilo stoje zrcalno', Math.abs(L.x + R.x) < 0.05 && Math.abs(L.y - R.y) < 0.05 && Math.abs(L.z - R.z) < 0.05);
  const p0 = L.clone();
  let drift = 0, low = 9;
  run(6, 1 / 60, (i) => {
    drift = Math.max(drift, at('leftWrist').distanceTo(p0));
    if (i % 20 === 0) low = Math.min(low, new THREE.Box3().setFromObject(get('leftWristKnuckle'), true).min.y);
  });
  check('zglob krila stoji na istom mjestu dok tijelo diše', drift < 0.05, `pomak ${(drift * 100).toFixed(1)} cm`);
  check('zglob krila dodiruje tlo', low > -0.05 && low < 0.6, `${low.toFixed(2)} m`);
}

console.log('--- anatomija ---');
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

{ // bridovi sklopljene membrane protiv mreže noge; dodir je dopušten samo na kuku, gdje je jedro prirašteno
  const ray = new THREE.Raycaster(), a = new THREE.Vector3(), b = new THREE.Vector3(), edge = new THREE.Box3();
  let low = 0, hip = 0;
  for (const side of ['left', 'right']) {
    const leg = get(side + 'LegPivot'), box = new THREE.Box3().setFromObject(leg, true);
    for (const m of panels.filter((q) => q.name.startsWith(side))) {
      const p = m.geometry.attributes.position;
      for (let r = 0; r < 17; r++) for (let c = 0; c < 25; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
        if (r + dr > 16 || c + dc > 24) continue;
        m.localToWorld(a.fromBufferAttribute(p, r * 25 + c));
        m.localToWorld(b.fromBufferAttribute(p, (r + dr) * 25 + c + dc));
        if (!edge.makeEmpty().expandByPoint(a).expandByPoint(b).intersectsBox(box)) continue;
        ray.far = a.distanceTo(b);
        ray.set(a, b.clone().sub(a).normalize());
        const hit = ray.intersectObject(leg, true)[0];
        if (hit) { if (hit.point.y < 5) low++; else hip++; }
      }
    }
  }
  check('sklopljeno krilo ne siječe koljeno, potkoljenicu ni stopalo', low === 0 && hip < 20, `${low} ispod kuka, ${hip} na hvatištu`);
}

console.log('--- normale ---');
{
  const audit = [];
  d.group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry.userData.grid) return;
    if (o.material && o.material.side === THREE.BackSide) return;
    audit.push({ name: o.name || o.parent.name, share: outwardShare(o.geometry) });
  });
  const worst = audit.reduce((w, a) => (a.share < w.share ? a : w), { share: 1, name: '-' });
  check(`svih ${audit.length} mreža okrenuto prema van`, worst.share >= 0.96, `najgora ${worst.name} ${(worst.share * 100).toFixed(1)} %`);
}

console.log('--- let i fizika krila ---');
d.setPose('fly');
run(6);
const COLS = 25, ROWS = 17;
/** Largest distance (du) of the panel's bone edges from the finger bones. */
function edgeGap() {
  let worst = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3();
  for (const side of ['left', 'right']) {
    const mine = panels.filter((m) => m.name.startsWith(side));
    [[1, 3, 2], [2, 2, 1], [3, 1, 0]].forEach(([pi, fa, fb]) => {
      const mesh = mine[pi];
      [[0, fa], [COLS - 1, fb]].forEach(([col, f]) => {
        const joints = [0, 1, 2].map((j) => at(`${side}Finger${f}_${j}`));
        for (let r = 0; r < ROWS * 0.6; r++) { // tip phalanx has no end marker
          mesh.localToWorld(p.fromBufferAttribute(mesh.geometry.attributes.position, r * COLS + col));
          let best = Infinity;
          for (let j = 0; j < 2; j++) {
            a.copy(joints[j]); b.copy(joints[j + 1]).sub(a);
            const t = Math.max(0, Math.min(1, q.copy(p).sub(a).dot(b) / b.lengthSq()));
            best = Math.min(best, q.copy(a).addScaledVector(b, t).distanceTo(p));
          }
          worst = Math.max(worst, best / DU);
        }
      });
    });
  }
  return worst;
}
/** Billow of the middle of the big outer panels, relative to the chord between their bones. */
function billow(mesh) {
  const P = mesh.geometry.attributes.position, r = 12;
  const m = new THREE.Vector3().fromBufferAttribute(P, r * COLS + 12);
  const c = new THREE.Vector3().fromBufferAttribute(P, r * COLS).add(new THREE.Vector3().fromBufferAttribute(P, r * COLS + COLS - 1)).multiplyScalar(0.5);
  return m.y - c.y;
}
let span = 0, gap = 0, lowest = 1e9, upBillow = -9, downBillow = 9, maxStep = 0, bad = 0;
const tipY = [];
const last = panels.map((m) => m.geometry.attributes.position.array.slice());
const vel = last.map((a) => new Float32Array(a.length));
let maxJolt = 0;
run(20, 1 / 60, (i) => {
  const l = at('leftFinger0_2'), w = at('leftWrist');
  tipY.push(l.y - at('leftWingPivot').y);
  if (i % 5 === 0) {
    const b = new THREE.Box3();
    for (const m of panels) b.union(new THREE.Box3().setFromObject(m));
    span = Math.max(span, b.max.x - b.min.x);
    lowest = Math.min(lowest, b.min.y);
    gap = Math.max(gap, edgeGap());
  }
  const h = billow(panels[1]);
  upBillow = Math.max(upBillow, h); downBillow = Math.min(downBillow, h);
  panels.forEach((m, k) => {
    const A = m.geometry.attributes.position.array, B = last[k];
    for (let q = 0; q < A.length; q += 3) maxStep = Math.max(maxStep, Math.hypot(A[q] - B[q], A[q + 1] - B[q + 1], A[q + 2] - B[q + 2]));
    for (let q = 0; q < A.length; q++) { const v = A[q] - B[q]; if (i > 1) maxJolt = Math.max(maxJolt, Math.abs(v - vel[k][q])); vel[k][q] = v; }
    B.set(A);
  });
  if (i % 60 === 0) bad += finiteIn(d.group);
});
for (const m of panels) m.geometry.computeBoundingBox();
check('raspon 64 m (±1,5)', Math.abs(span - 64) < 1.5, `${span.toFixed(1)} m`);
check('krila u letu ne diraju tlo', lowest > 3, `najniže ${lowest.toFixed(1)} m`);
check('membrana ostaje na kostima', gap < 0.12, `najveći razmak ${(gap * DU * 100).toFixed(0)} cm`);
check('zamah ima stvarnu amplitudu', Math.max(...tipY) - Math.min(...tipY) > 18, `${(Math.max(...tipY) - Math.min(...tipY)).toFixed(1)} m`);
check('membrana se puni i prazni kroz zamah', upBillow - downBillow > 0.15, `${((upBillow - downBillow) * DU).toFixed(2)} m`);
check('vrh krila < 130 m/s', maxStep * 60 < 130, `${(maxStep * 60).toFixed(0)} m/s`);
check('bez trzaja (promjena pomaka po sličici < 0,45 m)', maxJolt < 0.45, `${maxJolt.toFixed(2)} m`);
check('konačne koordinate', bad === 0);

console.log('--- prijelazi, rika, napad, vatra ---');
for (const pose of ['roar', 'attack', 'fly', 'idle', 'attack', 'roar', 'idle']) {
  d.setPose(pose);
  let low = 1e9, nan = 0;
  run(4, 1 / 60, (i) => { if (i % 30 === 0) { low = Math.min(low, worldBox(d.group).min.y); nan += finiteIn(d.group); } });
  const fire = get('fireBreath').visible;
  check(`${pose}: ništa pod zemljom, bez NaN`, low > -0.6 && nan === 0, `najniže ${low.toFixed(2)} m`);
  if (pose === 'attack') check('napad riga vatru', fire);
  if (pose === 'fly' || pose === 'idle') check(`${pose}: vatra se ugasila`, !fire);
}
d.setFireBreath(true); run(1);
check('setFireBreath(true)', get('fireBreath').visible);
d.setFireBreath(false); run(4);
check('setFireBreath(false)', !get('fireBreath').visible);

console.log('--- usta ---');
d.setPose('roar');
for (let i = 0; i < 240; i++) d.update(1 / 60);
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

console.log('--- robusnost ---');
d.setPose('fly');
for (const dt of [0, 0.1, 0.1, 5, 0.0001, -1, NaN, undefined]) d.update(dt);
for (let i = 0; i < 200; i++) d.update(0.1, { speed: 2 });
check('grubi i neispravni koraci vremena', finiteIn(d.group) === 0);
const calm = Math.max(...panels.map((m) => { m.geometry.computeBoundingSphere(); return m.geometry.boundingSphere.radius; }));
check('simulacija ne eksplodira pri 10 sličica/s', calm < 25, `${calm.toFixed(1)} du`);
const t0 = performance.now();
for (let i = 0; i < 600; i++) d.update(1 / 60);
const ms = (performance.now() - t0) / 600;
check('update() < 4 ms', ms < 4, `${ms.toFixed(2)} ms`);

const scene = new THREE.Scene();
scene.add(d.group);
d.dispose();
check('dispose() miče zmaja iz scene', scene.children.length === 0);

console.log(failures ? `\n${failures} FAIL` : '\nSVE PROLAZI');
process.exit(failures ? 1 : 0);
