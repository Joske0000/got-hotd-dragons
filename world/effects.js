// Dust, spray and the shake of a heavy landing.

const COUNT = 320;

export function createEffects(THREE, scene) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  const ctx = canvas.getContext('2d');
  // A ragged puff: many soft blobs instead of one round gradient.
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4;
    const r = 34 * Math.sqrt(i / 46);
    const [x, y, size] = [64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 12 + ((i * 7) % 11)];
    const g = ctx.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const material = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float fade;\nvarying float vFade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = fade;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vFade;');
  };
  const quad = new THREE.PlaneGeometry(1, 1);
  const fade = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1).setUsage(THREE.DynamicDrawUsage);
  quad.setAttribute('fade', fade);
  const mesh = new THREE.InstancedMesh(quad, material, COUNT);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 3).fill(1), 3);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  scene.add(mesh);

  const puffs = Array.from({ length: COUNT }, () => ({ age: 1, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 1, spin: 0, strength: 0 }));
  const DUST = new THREE.Color('#b39a78');
  const SPRAY = new THREE.Color('#dfe8ea');
  const CHIPS = new THREE.Color('#8a7350');
  const LEAVES = new THREE.Color('#6d7440');
  const tint = new THREE.Color();
  const dummy = new THREE.Object3D();
  const turn = new THREE.Quaternion();
  const FORWARD = new THREE.Vector3(0, 0, 1);
  let next = 0;
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let shake = 0;
  let clock = 0;
  let washed = 0;

  function puff(x, y, z, { size, speed, up = 0.3, life = 1.6, strength = 0.5, water = false, angle = random() * Math.PI * 2, tone = water ? SPRAY : DUST }) {
    const p = puffs[next];
    Object.assign(p, { age: 0, life: life * (0.7 + 0.6 * random()), x, y: y + size * 0.25, z, vx: Math.cos(angle) * speed, vz: Math.sin(angle) * speed, vy: up * speed * (0.5 + random()), size: size * (0.7 + 0.6 * random()), spin: random() * 6.28, strength });
    mesh.setColorAt(next, tint.copy(tone));
    mesh.instanceColor.needsUpdate = true;
    next = (next + 1) % COUNT;
  }

  return {
    /** The whole weight comes down, or pushes off. */
    burst({ x, y, z }, stand, strength, water) {
      const n = Math.round(18 + 26 * strength);
      for (let i = 0; i < n; i++) {
        const angle = (i / n) * Math.PI * 2 + random() * 0.3;
        const r = stand * (0.5 + random() * 0.6);
        puff(x + Math.cos(angle) * r, y, z + Math.sin(angle) * r, { size: stand * 0.75, speed: stand * (0.6 + strength), life: 2.2, strength: 0.3 + 0.4 * strength, water, angle });
      }
      shake = Math.max(shake, strength * Math.min(1, stand / 9));
    },
    footfall({ x, y, z }, stand, running) {
      for (let i = 0; i < 3 + running * 3; i++) puff(x, y, z, { size: stand * 0.24, speed: stand * 0.22, life: 1.1, strength: 0.3 + 0.2 * running });
      shake = Math.max(shake, 0.05 * Math.min(1, stand / 12) * (1 + running));
    },
    /** A trunk breaks: splinters fly the way it was hit. */
    splinter({ x, y, z }, trunk, dx, dz) {
      const way = Math.atan2(dz, dx);
      for (let i = 0; i < 7; i++) puff(x, y, z, { size: 0.5 + trunk * 1.6, speed: 4 + 5 * random(), up: 0.35, life: 0.8, strength: 0.55, angle: way + (random() - 0.5) * 1.6, tone: CHIPS });
      shake = Math.max(shake, Math.min(0.25, trunk * 0.4));
    },
    /** A tree comes down along (dx, dz): dust and leaves all along it. */
    crash({ x, z, dx, dz }, height, speed, floor) {
      for (let i = 0; i < 20; i++) {
        const t = (0.25 + 0.75 * random()) * height;
        const [px, pz] = [x + dx * t + (random() - 0.5) * height * 0.3, z + dz * t + (random() - 0.5) * height * 0.3];
        puff(px, floor(px, pz), pz, { size: height * 0.12, speed: 2 + 2.5 * speed * random(), up: 0.4, life: 1.6, strength: 0.4, tone: i % 3 ? DUST : LEAVES });
      }
      shake = Math.max(shake, Math.min(0.35, height * speed * 0.012));
    },
    /** Wings beating close to the ground or the water. */
    downwash(dt, { x, z }, ground, height, wingspan, beat) {
      const near = 1 - height / (wingspan * 0.4);
      if (near <= 0) return;
      washed += dt * near * beat * 34;
      for (; washed > 1; washed--) {
        const angle = random() * Math.PI * 2;
        const r = wingspan * (0.08 + 0.2 * random());
        puff(x + Math.cos(angle) * r, ground, z + Math.sin(angle) * r, { size: wingspan * 0.06, speed: wingspan * 0.13, up: 0.12, life: 1.5, strength: 0.32 * near, water: ground <= 0, angle });
      }
    },
    /** `light` dims the dust at night. */
    update(dt, camera, light = 1) {
      clock += dt;
      material.color.setScalar(light);
      puffs.forEach((p, i) => {
        if (p.age >= 1) {
          dummy.scale.setScalar(0);
          fade.array[i] = 0;
        } else {
          p.age += dt / p.life;
          const drag = Math.exp(-1.6 * dt);
          p.vx *= drag;
          p.vy *= drag;
          p.vz *= drag;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          dummy.position.set(p.x, p.y, p.z);
          dummy.quaternion.copy(camera.quaternion).multiply(turn.setFromAxisAngle(FORWARD, p.spin));
          dummy.scale.setScalar(p.size * (1 + 2.2 * Math.sqrt(Math.min(1, p.age))));
          fade.array[i] = p.strength * Math.min(1, p.age * 8) * Math.max(0, 1 - p.age) ** 1.4;
        }
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      fade.needsUpdate = mesh.instanceMatrix.needsUpdate = true;
      shake *= Math.exp(-3.2 * dt);
      if (shake > 0.002) {
        camera.position.y += Math.sin(clock * 47) * shake * 1.6;
        camera.rotateZ(Math.sin(clock * 39 + 1) * shake * 0.012);
      }
    },
  };
}
