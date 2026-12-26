// Dust, spray and the shake of a heavy landing.

const COUNT = 1300;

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
  // Spray and powder snow: a handful of drops instead of a cloud.
  const drops = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  const pen = drops.getContext('2d');
  for (let i = 0; i < 130; i++) {
    const a = i * 2.39996;
    const r = 60 * Math.sqrt(i / 130) * (0.8 + 0.2 * Math.sin(i * 5.1));
    const size = 1.2 + 5.5 * Math.abs(Math.sin(i * 12.9)) ** 5 + (i < 16 ? 7 : 0);
    const [x, y] = [64 + Math.cos(a) * r * 0.92, 64 + Math.sin(a) * r * 0.92];
    const g = pen.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, `rgba(255,255,255,${i < 16 ? 0.5 : 0.95})`);
    g.addColorStop(0.5, `rgba(255,255,255,${i < 16 ? 0.25 : 0.7})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    pen.fillStyle = g;
    pen.fillRect(0, 0, 128, 128);
  }
  const material = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false });
  const dropMap = { value: new THREE.CanvasTexture(drops) };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.dropMap = dropMap;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float fade;\nattribute float wet;\nvarying float vFade;\nvarying float vWet;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = fade;\nvWet = wet;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;\nvarying float vWet;\nuniform sampler2D dropMap;').replace('#include <map_fragment>', 'diffuseColor *= vWet > 0.5 ? texture2D(dropMap, vMapUv) : texture2D(map, vMapUv);\ndiffuseColor.a *= vFade;');
  };
  const quad = new THREE.PlaneGeometry(1, 1);
  const fade = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1).setUsage(THREE.DynamicDrawUsage);
  quad.setAttribute('fade', fade);
  const wet = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1).setUsage(THREE.DynamicDrawUsage);
  quad.setAttribute('wet', wet);
  const mesh = new THREE.InstancedMesh(quad, material, COUNT);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 3).fill(1), 3);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  scene.add(mesh);

  const puffs = Array.from({ length: COUNT }, () => ({ age: 1, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 1, spin: 0, strength: 0, fall: 0, grow: 2.2 }));
  const DUST = new THREE.Color('#b39a78');
  const ASH = new THREE.Color('#5f5a55');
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
  const eye = new THREE.Vector3();
  let washed = 0;
  let ploughed = 0;

  function puff(x, y, z, { size, speed, up = 0.3, life = 1.6, strength = 0.5, water = false, angle = random() * Math.PI * 2, tone = water ? SPRAY : DUST, fall = 0, grow = 2.2 }) {
    const p = puffs[next];
    Object.assign(p, { age: 0, fall, grow, life: life * (0.7 + 0.6 * random()), x, y: y + size * 0.25, z, vx: Math.cos(angle) * speed, vz: Math.sin(angle) * speed, vy: up * speed * (0.5 + random()), size: size * (0.7 + 0.6 * random()), spin: random() * 6.28, strength });
    wet.setX(next, fall ? 1 : 0);
    wet.needsUpdate = true;
    mesh.setColorAt(next, tint.copy(tone));
    mesh.instanceColor.needsUpdate = true;
    next = (next + 1) % COUNT;
  }

  const powder = new THREE.Color('#e9f1f8');
  const dust = new THREE.Color();
  return {
    /** The ground trembles, less the further away it is. */
    quake(strength, { x, y, z }) {
      shake = Math.max(shake, strength * Math.min(1, 160 / (60 + Math.hypot(x - eye.x, y - eye.y, z - eye.z))));
    },
    /** Something small falls into snow. */
    powder({ x, y, z }, strength) {
      for (let i = 0; i < 2; i++) puff(x, y, z, { size: 1.6, speed: 3, up: 0.7, life: 1.4, strength, tone: powder });
    },
    /** A building has come down: `body` as in ruins.js. Dust rolls out along the ground and towers over the heap; ash if it was `burnt`. */
    collapse(body, ground, color, burnt = false) {
      const size = Math.sqrt(body.hw * body.hd) * 2;
      const n = Math.round(Math.min(120, 22 + size * 2 + body.high));
      for (let i = 0; i < n; i++) {
        const [u, v] = [(random() - 0.5) * 2.1 * body.hw, (random() - 0.5) * 2.1 * body.hd];
        const [x, z] = [body.x + body.ux * u + body.vx * v, body.z + body.uz * u + body.vz * v];
        dust.copy(burnt ? ASH : DUST).lerp(color, 0.35).multiplyScalar(0.75 + 0.4 * random());
        const low = i % 3 > 0;
        puff(x, ground + (low ? 0.5 : random() * body.high * 0.8), z, { size: 1.6 + size * (low ? 0.24 : 0.34), speed: (low ? 5 : 2) + size * 0.35 * random(), up: low ? 0.12 : 0.8, life: low ? 2.6 : 4.2, strength: 0.42, angle: Math.atan2(z - body.z, x - body.x) + (random() - 0.5), tone: dust });
      }
      shake = Math.max(shake, Math.min(0.5, 0.06 + body.high * size * 0.0011));
    },
    /** A foot comes down in snow, or in water (`water`): it flies up all round and falls back. */
    splash({ x, z }, y, stand, strength, water) {
      const n = Math.round(10 + 16 * strength);
      for (let i = 0; i < n; i++) {
        const angle = (i / n) * 6.283 + random() * 0.5;
        const r = stand * 0.16;
        puff(x + Math.cos(angle) * r, y, z + Math.sin(angle) * r, { size: stand * (0.07 + 0.1 * random()), speed: stand * 0.34 * strength * (0.5 + random()) + 0.6, up: 1.5, life: 0.9 + 0.12 * Math.sqrt(stand), strength: 0.75, fall: water ? 9.8 : 5, grow: 1.4, angle, tone: water ? SPRAY : powder });
      }
    },
    /** Something is drawn through the water at speed: a fan of spray to both sides and a plume behind it. */
    plough(dt, { x, z }, y, yaw, speed, stand) {
      const force = Math.min(1, speed / 40);
      ploughed += dt * (90 + 130 * force);
      for (; ploughed > 1; ploughed--) {
        const side = random() < 0.5 ? -1 : 1;
        const back = random() * speed * 0.03;
        const plume = random() < 0.35;
        const out = plume ? (random() - 0.5) * 0.5 : side * (0.7 + 0.5 * random());
        // `angle` runs from +x towards +z, the way of the dragon from +z towards +x.
        const angle = Math.PI / 2 - yaw + Math.PI * (plume ? 1 : 0) - out;
        puff(x - Math.sin(yaw) * back, y, z - Math.cos(yaw) * back, { size: stand * (0.12 + 0.2 * random()) * (plume ? 1.4 : 1), speed: (0.55 * stand + speed * 0.16) * (0.5 + 0.7 * random()), up: plume ? 1.5 : 0.95, life: 0.8 + 0.2 * Math.sqrt(stand), strength: 0.7, fall: 9.8, grow: 1.9, angle, tone: SPRAY });
      }
    },
    /** The whole weight comes down, or pushes off (`leaving`, which stirs up dust but shakes nothing). */
    burst({ x, y, z }, stand, strength, water, leaving = false) {
      const n = Math.round(18 + 26 * strength);
      for (let i = 0; i < n; i++) {
        const angle = (i / n) * Math.PI * 2 + random() * 0.3;
        const r = stand * (0.5 + random() * 0.6);
        puff(x + Math.cos(angle) * r, y, z + Math.sin(angle) * r, { size: stand * 0.75, speed: stand * (0.6 + strength), life: 2.2, strength: 0.3 + 0.4 * strength, water, angle });
      }
      if (!leaving) shake = Math.max(shake, 0.6 * strength * Math.min(1, stand / 9));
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
      eye.copy(camera.position);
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
          p.vy -= p.fall * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          dummy.position.set(p.x, p.y, p.z);
          dummy.quaternion.copy(camera.quaternion).multiply(turn.setFromAxisAngle(FORWARD, p.spin));
          dummy.scale.setScalar(p.size * (1 + p.grow * Math.sqrt(Math.min(1, p.age))));
          fade.array[i] = p.strength * Math.min(1, p.age * 8) * Math.max(0, 1 - p.age) ** 1.4;
        }
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      fade.needsUpdate = mesh.instanceMatrix.needsUpdate = true;
      shake *= Math.exp(-4.5 * dt);
      if (shake > 0.002) {
        camera.position.y += Math.sin(clock * 31) * shake * 0.9;
        camera.rotateZ(Math.sin(clock * 26 + 1) * shake * 0.01);
      }
    },
  };
}
