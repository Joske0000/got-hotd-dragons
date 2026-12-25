import * as THREE from 'three';
import { createDragon as cv } from '../dragons/caraxes/model.js';
import { createDragon as bv } from '../dragons/balerion/model.js';
import { createDragon as vh } from '../dragons/vhagar/model.js';

for (const [name, fn] of [['caraxes', cv], ['balerion', bv], ['vhagar', vh]]) {
  const d = fn(THREE, {});
  let tris = 0, meshes = 0, inst = 0;
  d.group.traverse((o) => {
    if (o.isMesh || o.isInstancedMesh) {
      meshes++;
      const g = o.geometry;
      if (!g) return;
      const t = g.index ? g.index.count / 3 : (g.attributes.position?.count || 0) / 3;
      tris += t * (o.isInstancedMesh ? o.count : 1);
      if (o.isInstancedMesh) inst += o.count;
    }
  });
  console.log(`${name}: ${Math.round(tris)} tris | meshes=${meshes} | instanced=${inst}`);
  d.dispose();
}
