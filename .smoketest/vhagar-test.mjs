/**
 * Smoke test za dragons/vhagar/model.js (Vhagar) — pokreće se iz .smoketest/:
 *   node vhagar-test.mjs
 * Node nema `document` -> testira i fallback-putanju bez CanvasTexture.
 */
import * as THREE from 'three';
import { createDragon } from '../dragons/vhagar/model.js';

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

const d = createDragon(THREE, {});

// --- API & anatomija ---
check('API surface', ['group'].every((k) => typeof d[k] === 'object') &&
  ['update', 'setPose', 'setFireBreath', 'getStats', 'dispose'].every((k) => typeof d[k] === 'function'));
check('root naziv "vhagar_root"', d.group.name === 'vhagar_root', d.group.name);

let legs = 0, wings = 0, strayLimbs = 0;
d.group.traverse((o) => {
  if (/^(left|right)LegPivot$/.test(o.name)) legs++;
  if (/^(left|right)WingPivot$/.test(o.name)) wings++;
  if (/frontLeg|frontArm|foreleg/i.test(o.name)) strayLimbs++;
});
check('strogi wyvern: 2 noge + 2 krila, bez prednjih udova', legs === 2 && wings === 2 && strayLimbs === 0,
  `legs=${legs} wings=${wings} stray=${strayLimbs}`);

const named = (n) => !!d.group.getObjectByName(n);
check('sig. detalji: dewlap drape, jawPivot, throatLight, embers',
  named('dewlapContinuous') && named('jawPivot') && named('throatLight') && named('embers'));
check('krila: 5 membrane panela + elbow/wrist pivoti (L/R)',
  named('membranePropatagium_L') && named('membraneFlank_R') &&
  named('membraneDigit0_L') && named('elbowPivot_L') && named('wristPivot_R'));

function worldBox(root) {
  root.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(root);
}

// --- IDLE ---
console.log('--- IDLE (300 frameova) ---');
for (let i = 0; i < 300; i++) d.update(1 / 60);
let box = worldBox(d.group);
console.log('  min:', box.min.toArray().map((v) => v.toFixed(2)).join(', '));
console.log('  max:', box.max.toArray().map((v) => v.toFixed(2)).join(', '));
check('stopala na y=0', Math.abs(box.min.y) < 0.05, `minY=${box.min.y.toFixed(3)}`);
check('gleda u +Z (njuska naprijed, rep nazad)', box.max.z > 30 && box.min.z < -40,
  `z=${box.min.z.toFixed(1)}..${box.max.z.toFixed(1)}`);
const bodyLen = box.max.z - box.min.z;
check('duljina ~90 m (±4)', Math.abs(bodyLen - 90) < 4, `${bodyLen.toFixed(2)} m`);
check('visina ~25 m (±3)', Math.abs(box.max.y - 25) < 3, `${box.max.y.toFixed(2)} m`);
const idleSpan = box.max.x - box.min.x;
check('krila slopeena u idle (< 140 m)', idleSpan < 140, `${idleSpan.toFixed(2)} m`);
check('finite geometrija (idle)', finiteIn(d.group) === 0);

// --- FLY ---
console.log('--- FLY (900 frameova) ---');
d.setPose('fly');
let maxSpan = 0, minFlyY = Infinity;
for (let i = 0; i < 900; i++) {
  d.update(1 / 60);
  // uzorkuj tek nakon polijetanja (prije toga zmaja još "ustaje" s tla — transition)
  if (i >= 120 && i % 10 === 0) {
    const b = worldBox(d.group);
    maxSpan = Math.max(maxSpan, b.max.x - b.min.x);
    minFlyY = Math.min(minFlyY, b.min.y);
  }
}
check('raspon krila ~150 m (±2)', Math.abs(maxSpan - 150) < 2, `${maxSpan.toFixed(2)} m`);
check('zrno u letu (min Y > 4)', minFlyY > 4, `minY=${minFlyY.toFixed(2)}`);
check('finite geometrija (fly)', finiteIn(d.group) === 0);

// V2: FK-membrana ne smije otpasti s kostiju — unija svih 5 panela po krilu
// mora pratiti pun raspon krila (unutar 6 m od bbox raspona).
const memBox = new THREE.Box3();
d.group.traverse((o) => {
  if (!/^membrane/.test(o.name || '') || !o.geometry) return;
  o.geometry.computeBoundingBox(); // vertices deform every frame -> recompute fresh
  memBox.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
});
const memSpan = memBox.max.x - memBox.min.x;
check('membrane prate raspon krila (±6 m)', Math.abs(memSpan - maxSpan) < 6, `mem=${memSpan.toFixed(1)} box=${maxSpan.toFixed(1)}`);

// --- ROAR ---
console.log('--- ROAR ---');
d.setPose('roar');
for (let i = 0; i < 240; i++) d.update(1 / 60);
const jaw = d.group.getObjectByName('jawPivot');
const light = d.group.getObjectByName('throatLight');
const jawDeg = jaw.rotation.x * 180 / Math.PI;
check('čeljust otvorena široko (≥45°)', jawDeg >= 45, `${jawDeg.toFixed(1)}°`);
check('čeljust ≤ 50° (clamp bez clippinga)', jaw.rotation.x <= 0.871 + 1e-6, `${jaw.rotation.x.toFixed(3)} rad`);
check('throat glow rampa gore', light.intensity > 60, `${light.intensity.toFixed(0)}`);

// --- ATTACK (vatra) ---
console.log('--- ATTACK (vatra) ---');
d.setPose('attack');
for (let i = 0; i < 240; i++) d.update(1 / 60);
const fire = d.group.getObjectByName('fireBreath');
check('vatra aktivna', fire && fire.visible);
const emberPts = fire.getObjectByName('embers');
check('ember čestice finite', (() => {
  const a = emberPts.geometry.attributes.position.array;
  for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return false;
  return true;
})());
check('finite geometrija (attack)', finiteIn(d.group) === 0);

console.log('--- setFireBreath(false) gašenje ---');
d.setFireBreath(false);
for (let i = 0; i < 180; i++) d.update(1 / 60);
check('vatra se ugasila', !fire.visible);

// --- STATS ---
console.log('--- getStats() ---');
const stats = d.getStats();
console.log(' ', JSON.stringify(stats));
check('id/name', stats.id === 'vhagar' && stats.name === 'Vhagar');
check('metrike: 90 / 150 / 25', stats.length_m === 90 && stats.wingspan_m === 150 && stats.height_m === 25);
check('trokuti 120k–160k (V4 macro cinema)', stats.triangleCount >= 120000 && stats.triangleCount <= 160000, `${stats.triangleCount}`);

// --- DEBUG BOUNDS varijanta ---
console.log('--- debugBounds + initialPose:fly ---');
const d2 = createDragon(THREE, { debugBounds: true, initialPose: 'fly' });
check('debugBounds helper prisutan', !!d2.group.getObjectByName('debugBounds'));
for (let i = 0; i < 60; i++) d2.update(1 / 60);
check('finite (debug varijanta)', finiteIn(d2.group) === 0);
d2.dispose();
check('dispose d2 bez iznimke', true);

// --- DISPOSE ---
console.log('--- dispose() ---');
d.dispose();
d.dispose(); // idempotentno
d.update(1 / 60); // ne smije baciti nakon dispose
d.setPose('fly');
d.setFireBreath(true);
check('dispose idempotentan + API tiho nakon disposala', true);

console.log(failures === 0 ? '\nSVI CHECKOVI PROŠLI' : `\n${failures} CHECK(A) PALO`);
process.exit(failures === 0 ? 0 : 1);
