import * as THREE from 'three';
import { createDragon } from '../dragons/vhagar/model.js';

const ok = (name, cond, extra = '') =>
  console.log(`${cond ? 'PASS' : 'FAIL'} — ${name}${extra ? ' (' + extra + ')' : ''}`);

const dragon = createDragon(THREE, {});
const { group, setPose, update } = dragon;

// --- structural V4 presence ---
const names = new Set();
let instanced = 0, instCount = 0;
group.traverse((o) => {
  if (o.name) names.add(o.name);
  if (o.isInstancedMesh) { instanced++; instCount += o.count; }
});
ok('buccal webs L/R', names.has('buccalWeb_L') && names.has('buccalWeb_R'));
ok('pharynxTunnel', names.has('pharynxTunnel'));
ok('corneas L/R', names.has('cornea_L') && names.has('cornea_R'));
ok('saliva 5 strands', [0, 1, 2, 3, 4].every((k) => names.has(`salivaStrand_${k}`)));
ok('war saddle default ON', names.has('warSaddle'));
ok('saddle panels+pommel+cantle+ropes',
  names.has('saddlePanel_R') && names.has('saddlePommel') && names.has('saddleCantle')
  && names.has('netRopeL0') && names.has('netRopeT3'));
ok('talon sheaths 8 + dew 2 + wing 4',
  [0, 1, 2].every((t) => names.has(`talonSheath_L_${t}`) && names.has(`talonSheath_R_${t}`))
  && names.has('dewClawSheath_L') && names.has('dewClawSheath_R')
  && names.has('wingClawSheath0_L') && names.has('wingClawSheath1_R'));
ok('foot pads 6', [0, 1, 2].every((t) => names.has(`footPad_L_${t}`) && names.has(`footPad_R_${t}`)));
ok('crusts >= 800 instances', instCount >= 800, `meshes=${instanced} instances=${instCount}`);
ok('snapped LEFT horn intact', names.has('horn_L_stub') && names.has('horn_R'));

// --- roar: buccal webs deform, saliva appears, finite ---
setPose('roar');
for (let i = 0; i < 240; i++) update(1 / 60);
const jaw = group.getObjectByName('jawPivot');
const webL = group.getObjectByName('buccalWeb_L');
const posAttr = webL.geometry.attributes.position;
let finite = true, moved = 0;
for (let i = 0; i < posAttr.count; i++) {
  const x = posAttr.getX(i), y = posAttr.getY(i), z = posAttr.getZ(i);
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) finite = false;
  if (y < -2.0) moved++; // jaw-open lower rim hangs well below
}
ok('jaw open ~49deg', jaw.rotation.x > 0.8, `${jaw.rotation.x.toFixed(2)} rad`);
ok('buccal web finite + deformed', finite && moved > 30, `lowVerts=${moved}`);
const sal0 = group.getObjectByName('salivaStrand_0');
ok('saliva visible in roar', sal0.visible && sal0.scale.y > 0.5,
  `len=${sal0.scale.y.toFixed(2)}`);

// --- idle: saliva hidden ---
setPose('idle');
for (let i = 0; i < 240; i++) update(1 / 60);
ok('saliva hidden in idle', !sal0.visible);

dragon.dispose();

// --- withSaddle:false removes the saddle ---
const d2 = createDragon(THREE, { withSaddle: false });
let hasSaddle = false;
d2.group.traverse((o) => { if (o.name === 'warSaddle') hasSaddle = true; });
ok('withSaddle:false removes warSaddle', !hasSaddle);
d2.dispose();

console.log('V4 PROBE DONE');
