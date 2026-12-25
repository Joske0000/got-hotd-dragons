// Headless smoke test: node kings-landing/test-modules.mjs (uses three from .smoketest/node_modules).
import fs from 'node:fs';
import * as THREE from '../.smoketest/node_modules/three/build/three.module.js';
import { createTerrainMath } from './shared/terrain-math.js';

const here = new URL('./', import.meta.url);
const layout = JSON.parse(fs.readFileSync(new URL('layout.json', here)));
const terrain = createTerrainMath(layout);
let triangles = 0;
let calls = 0;

for (const id of fs.readdirSync(here).filter((n) => /^0[1-9]-/.test(n)).sort()) {
  if (!fs.existsSync(new URL(`${id}/model.js`, here))) continue;
  const { createModule } = await import(new URL(`${id}/model.js`, here));
  const module = createModule(THREE, { layout, terrain, scene: new THREE.Scene() });
  module.update(0.016, { camera: new THREE.PerspectiveCamera(), time: 1 });
  module.group.updateMatrixWorld(true);
  let broken = 0;
  module.group.traverse((o) => {
    const arrays = [o.geometry?.attributes.position.array, o.instanceMatrix?.array];
    if (arrays.some((a) => a && a.some((v) => !Number.isFinite(v)))) broken++;
  });
  const stats = module.getStats();
  triangles += stats.triangleCount;
  calls += stats.drawCalls;
  console.log(`${id.padEnd(24)} triangles=${stats.triangleCount} drawCalls=${stats.drawCalls}${broken ? ` BROKEN=${broken}` : ''}`);
  if (broken) process.exitCode = 1;
  module.dispose();
}
console.log(`total triangles=${triangles} drawCalls=${calls}`);
