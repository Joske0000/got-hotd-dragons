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

// --- V5 feature-film parity checks ---
const d3 = createDragon(THREE, {});
const g3 = d3.group;
const v5names = new Set();
let thornCount = 0, bladeCount = 0, inst3 = 0;
g3.traverse((o) => {
  if (o.name) v5names.add(o.name);
  if (o.isInstancedMesh) {
    inst3 += o.count;
    if (/Thorns/.test(o.name)) thornCount += o.count;
    if (/CrestBlades/.test(o.name)) bladeCount += o.count;
  }
});
ok('V5: >= 1200 dermal thorns', thornCount >= 1200, `${thornCount}`);
ok('V5: >= 90 crest blades', bladeCount >= 90, `${bladeCount}`);
ok('V5: >= 2000 instances total', inst3 >= 2000, `${inst3}`);
ok('V5: beard frills 96 (48/side)',
  [0, 1, 2, 3].every((t) => v5names.has(`frillSpike_R_${t}_0`) && v5names.has(`frillSpike_L_${t}_11`)));
ok('V5: caruncles + tongue forks',
  v5names.has('caruncle_R') && v5names.has('caruncle_L')
  && v5names.has('tongueFork_R') && v5names.has('tongueFork_L'));
ok('V5: saddle studs + medallion + bolsters + buckles',
  v5names.has('saddleStuds') && v5names.has('saddleMedallion')
  && v5names.has('saddleBolster_R') && v5names.has('saddleBuckle_R_17.7'));
ok('V5: wing tendons + triple claws',
  v5names.has('propatagialTendon0_R') && v5names.has('patagialTendon3_L')
  && v5names.has('wingClaw2_R') && v5names.has('wingClawSheath2_L'));
let memVerts = 0;
g3.traverse((o) => {
  if (o.isMesh && /^membrane/.test(o.name)) memVerts = Math.max(memVerts, o.geometry.attributes.position.count);
});
ok('V5: membrane panels 24x16 (425 verts)', memVerts === 25 * 17, `${memVerts}`);
ok('V5.1: crest webs + tip claws + inner fangs',
  v5names.has('neckCrestWeb_0') && v5names.has('tailCrestWeb_9')
  && v5names.has('wingTipClaw3_R') && v5names.has('fangUpInner_1_5')
  && v5names.has('fangUpInner_-1_0') && v5names.has('fangLowInner_1_0')
  && v5names.has('fangLowInner_-1_5'));
ok('V5.1: big plates + keloids + rhinarium + rugae + brow fringe',
  v5names.has('bigPlate_0') && v5names.has('bigPlate_11')
  && v5names.has('keloidRidge_0_a') && v5names.has('rhinarium_R')
  && v5names.has('palatalRugae_2') && v5names.has('browFringe_L_7'));
let smokeParked = true;
{
  let found = 0;
  g3.traverse((o) => {
    if (/^smokePlume_/.test(o.name)) {
      found++;
      if (o.visible || o.scale.x > 0.01) smokeParked = false;
    }
  });
  ok('V5.1: 3 smoke plumes exist + parked', found === 3 && smokeParked, `${found}`);
}
d3.dispose();

console.log('V4+V5 PROBE DONE');
