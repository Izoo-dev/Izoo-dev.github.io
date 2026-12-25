// Steel balls, two rails and a trapdoor. Rapier 2D gives them weight, Three.js shows them.
// Units are roughly centimetres. Nothing is drawn while everything rests.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier2d-compat';
import type { Verdict } from './gate';
import { pause } from './pause';
import { room } from './room';

export type Scene = { launch(v: Verdict): void };
type Events = { arrive(v: Verdict): void; land(ok: boolean): void };
type Ball = { body: RAPIER.RigidBody; v: Verdict; judged: boolean; landed: boolean; gone: number; slot: number };

const R = 0.62, G = 30, STEP = 1 / 120, Z = 1.25;
const SPACE = 0.36;             // seconds between two balls out of the block
const DOOR_OPEN = -1.32;        // radians
const FULL = 13;                // balls one container holds before the oldest leaves
const KIND = { world: 1, yes: 2, no: 4, door: 8, bridge: 16 };
const groups = (member: number, filter: number) => (member << 16) | filter;

const WIDE = { start: -11.8, hinge: -4.8, door: 4.3, end: 7.4, tray: [7.8, 14.0], bin: [-6.0, 2.2], half: 15.4, top: 6.1, low: -7.6 };
const SMALL = { start: -5.6, hinge: -2.7, door: 3.7, end: 3.0, tray: [3.4, 7.8], bin: [-4.4, 2.2], half: 9.3, top: 6.1, low: -7.6 };

export async function create(box: HTMLElement, canvas: HTMLCanvasElement, calm: boolean, on: Events): Promise<Scene | undefined> {
  const [reflected] = await Promise.all([room(), RAPIER.init()]);
  await pause(box);
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' });
  if (!context) return undefined;
  const L = box.clientWidth < 760 ? SMALL : WIDE;
  const SLOPE = -0.095;
  const y0 = 4.0, at = (x: number) => y0 + (x - L.start) * SLOPE;   // top edge of the rails

  // ---------- look ----------
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  renderer.debug.checkShaderErrors = import.meta.env.DEV;   // reading the log makes the page wait for the driver
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 2, 1, 200);

  scene.environment = reflected;
  scene.environmentIntensity = 0.75;

  const loader = new THREE.TextureLoader();
  const granite = await loader.loadAsync('/lamp/row/granite.webp');
  await pause(box);
  granite.colorSpace = THREE.SRGBColorSpace;
  granite.wrapS = granite.wrapT = THREE.MirroredRepeatWrapping;
  granite.repeat.set(5, 11);
  granite.anisotropy = 8;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(110, 60), new THREE.MeshStandardMaterial({ map: granite, color: 0xb4b0ac, roughness: 0.58, metalness: 0, envMapIntensity: 0.12 }));
  wall.receiveShadow = true;
  scene.add(wall);

  const brushed = brush(0.05, 0.4);
  await pause(box);
  const scratched = brush(1, 1);
  await pause(box);
  brushed.repeat.set(0.3, 0.3);
  const alu = new THREE.MeshStandardMaterial({ color: 0xdedcd8, metalness: 1, roughness: 0.52, roughnessMap: brushed });
  const blue = new THREE.MeshStandardMaterial({ color: 0x1a5cff, metalness: 1, roughness: 0.5, roughnessMap: brushed, envMapIntensity: 1.7 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xe8e6e2, metalness: 1, roughness: 0.3, roughnessMap: scratched, envMapIntensity: 1.5 });
  const oxide = new THREE.MeshStandardMaterial({ color: 0x17161a, metalness: 1, roughness: 0.45 });

  const solid = (pts: [number, number][], depth: number, mat: THREE.Material, z = 0.02) => {
    const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelOffset: -0.07, bevelSegments: 3 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.z = z;
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  const screw = (x: number, y: number, z: number, r = 0.26) => {
    const head = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.22, 28), oxide);
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.02, 6), new THREE.MeshBasicMaterial({ color: 0x020202 }));
    head.rotation.x = Math.PI / 2;
    head.position.set(x, y, z + 0.11);
    hex.position.y = 0.111;
    head.add(hex);
    head.castShadow = true;
    scene.add(head);
  };

  // ---------- parts, each one drawn and given to the physics ----------
  const world = new RAPIER.World({ x: 0, y: -G });
  world.timestep = STEP;
  const wallHit = groups(KIND.world, 0xffff);
  const hit = (pts: [number, number][], group = wallHit, friction = 0.55) => {
    const hull = RAPIER.ColliderDesc.convexHull(new Float32Array(pts.flat()));
    if (hull) world.createCollider(hull.setFriction(friction).setRestitution(0.12).setCollisionGroups(group));
  };
  const T = 0.62, DEPTH = 2.5;
  const rail = (x0: number, x1: number): [number, number][] => [[x0, at(x0) - T], [x1, at(x1) - T], [x1, at(x1)], [x0, at(x0)]];

  const doorEnd = L.hinge + L.door;
  const a = rail(L.start - 1.6, L.hinge - 0.05), b = rail(doorEnd + 0.08, L.end);
  for (const r of [a, b]) {
    solid(r, DEPTH, alu);
    hit(r);
    const mid = (r[0][0] + r[1][0]) / 2, wide = r[1][0] - r[0][0];
    for (const x of wide > 5 ? [mid - wide * 0.32, mid + wide * 0.32] : [mid]) screw(x, at(x) - T / 2, DEPTH + 0.06, 0.2);
  }

  await pause(box);

  // The block the requests come out of. Nothing rolls back past it.
  hit([[L.start - 3.4, at(L.start) - 1], [L.start - 2.4, at(L.start) - 1], [L.start - 2.4, at(L.start) + 5], [L.start - 3.4, at(L.start) + 5]]);
  const bx = L.start - 3.2, by = at(L.start - 1.6);
  solid([[bx, by - 0.7], [L.start - 0.5, by - 0.7], [L.start - 0.5, by - 0.02], [L.start - 0.5, by + 1.55], [L.start - 1.3, by + 2.35], [bx + 0.8, by + 2.35], [bx, by + 1.55]], DEPTH + 0.35, alu);
  const mouth = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.22, R * 1.22, 0.05, 40), new THREE.MeshBasicMaterial({ color: 0x030303 }));
  mouth.rotation.z = Math.PI / 2;
  mouth.position.set(L.start - 0.5, by + 0.72, Z);
  scene.add(mouth);
  for (const [x, y] of [[bx + 0.5, by - 0.2], [L.start - 1.0, by + 1.5], [bx + 0.5, by + 1.5]]) screw(x, y, DEPTH + 0.44, 0.22);

  const tub = (x0: number, x1: number, floor: number, left: number, right: number, guard = 0) => {
    const w = 0.5, c = 0.7;
    solid([[x0 + c, floor - w], [x1 - c, floor - w], [x1, floor - w + c], [x1, right], [x1 - w, right], [x1 - w, floor + c - 0.25], [x1 - c - 0.2, floor], [x0 + c + 0.2, floor], [x0 + w, floor + c - 0.25], [x0 + w, left], [x0, left], [x0, floor - w + c]], DEPTH, alu);
    hit([[x0, floor - 1.6], [x1, floor - 1.6], [x1, floor], [x0, floor]]);
    hit([[x0 - 0.6, floor - 1], [x0 + w, floor - 1], [x0 + w, left], [x0 - 0.6, left]]);
    hit([[x1 - w, floor - 1], [x1 + 0.6, floor - 1], [x1 + 0.6, right + guard], [x1 - w, right + guard]]);
    hit([[x0 + w, floor], [x0 + c + 0.2, floor], [x0 + w, floor + c - 0.25]]);
    hit([[x1 - w, floor], [x1 - c - 0.2, floor], [x1 - w, floor + c - 0.25]]);
    screw((x0 + x1) / 2 - 1.2, floor - w / 2, DEPTH + 0.06, 0.17);
    screw((x0 + x1) / 2 + 1.2, floor - w / 2, DEPTH + 0.06, 0.17);
  };
  const trayFloor = -3.1, binFloor = -4.9;
  tub(L.tray[0], L.tray[1], trayFloor, at(L.end) - 1.5, at(L.end) + 0.9, 6);
  tub(L.bin[0], L.bin[1], binFloor, -1.5, -1.5);
  hit([[L.bin[1] - 0.5, -1.6], [L.bin[1] + 0.4, -1.6], [L.bin[1] + 0.4, at(L.bin[1]) - 1.2], [L.bin[1] - 0.5, at(L.bin[1]) - 1.2]], groups(KIND.world, KIND.no));

  await pause(box);

  // The door. Accepted balls always have a floor there; only refused ones feel the moving part.
  const hingeY = at(L.hinge);
  hit([[L.hinge - 0.1, at(L.hinge) - T], [doorEnd + 0.1, at(doorEnd) - T], [doorEnd + 0.1, at(doorEnd)], [L.hinge - 0.1, hingeY]], groups(KIND.bridge, KIND.yes));
  const leafPts: [number, number][] = [[0, -T], [L.door, L.door * SLOPE - T], [L.door, L.door * SLOPE], [0, 0]];
  const leaf = solid(leafPts, DEPTH + 0.1, blue);
  leaf.position.set(L.hinge, hingeY, 0.02);
  const doorBody = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(L.hinge, hingeY));
  world.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(leafPts.flat()))!.setFriction(0.55).setCollisionGroups(groups(KIND.door, KIND.no)), doorBody);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, DEPTH + 0.5, 28), oxide);
  pin.rotation.x = Math.PI / 2;
  pin.position.set(L.hinge, hingeY - T / 2, DEPTH / 2 + 0.2);
  pin.castShadow = true;
  scene.add(pin);

  // ---------- light ----------
  const lamp = new THREE.SpotLight(0xffe4c6, 2100, 0, 0.8, 1, 2);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.radius = 5;
  lamp.shadow.bias = -0.0006;
  lamp.shadow.normalBias = 0.03;
  lamp.shadow.camera.near = 4;
  lamp.shadow.camera.far = 40;
  scene.add(lamp, lamp.target);
  scene.add(new THREE.HemisphereLight(0xaebdd0, 0x2a2119, 0.3));
  const light = { x: L.hinge + 1, goal: L.hinge + 1 };
  const aim = () => { lamp.position.set(light.x - 3.2, 9.4, 15); lamp.target.position.set(light.x + 0.6, 0, 0); };
  aim();

  await pause(box);

  // ---------- balls ----------
  const MAX = FULL * 2 + 14;
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(R, 40, 26), steel, MAX);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), size = new THREE.Vector3(), axis = new THREE.Vector3(0, 0, 1), tilt = new THREE.Quaternion();
  for (let i = 0; i < MAX; i++) mesh.setMatrixAt(i, hidden);
  scene.add(mesh);
  const free = [...Array(MAX).keys()];
  const balls: Ball[] = [], queue: Verdict[] = [];
  let wait = 0, last = true, door = 0, clock = 0;

  const spawn = (v: Verdict) => {
    const slot = free.pop();
    if (slot === undefined) return false;
    const x = L.start - 1.5;
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, at(x) + R + 0.01).setLinvel(L === SMALL ? 3.6 : 4.4, 0).setAngvel(-(L === SMALL ? 3.6 : 4.4) / R).setCcdEnabled(true));
    world.createCollider(RAPIER.ColliderDesc.ball(R).setDensity(1).setFriction(0.55).setRestitution(0.22)
      .setCollisionGroups(v.ok ? groups(KIND.yes, KIND.world | KIND.yes | KIND.no | KIND.bridge) : groups(KIND.no, KIND.world | KIND.yes | KIND.no | KIND.door)), body);
    balls.push({ body, v, judged: false, landed: false, gone: 0, slot });
    return true;
  };

  /** One fixed step. Returns true while something still moves. */
  const step = () => {
    clock += STEP;
    wait -= STEP;
    if (queue.length && wait <= 0 && spawn(queue[0])) {
      const v = queue.shift()!;
      last = v.ok;
      wait = queue.length && queue[0].ok && !last ? 1 : SPACE;
    }
    let open = false, busy = false;
    for (const b of balls) {
      const p = b.body.translation(), over = p.x > L.hinge - 0.2 && p.x < doorEnd + 0.3 && p.y > at(p.x);
      if (!b.judged && p.x > L.hinge + 0.45) { b.judged = true; on.arrive(b.v); }
      if (over && b.v.ok) busy = true;
      if (!b.v.ok && b.judged && p.x < doorEnd + 1 && p.y > -1.2) open = true;
      // Counted on the way in, not on the floor: a full container keeps the last ones high up.
      if (!b.landed && p.y < (b.v.ok ? at(L.end) - 1.5 : -0.4)) {
        b.landed = true;
        on.land(b.v.ok);
        const same = balls.filter((o) => o.landed && !o.gone && o.v.ok === b.v.ok);
        if (same.length > FULL) same[0].gone = clock;
      }
    }
    const goal = open && !busy ? DOOR_OPEN : 0;
    const speed = goal ? 14 : 6;
    door += Math.sign(goal - door) * Math.min(Math.abs(goal - door), speed * STEP);
    doorBody.setNextKinematicRotation(door);
    world.step();
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      if ((b.gone && clock - b.gone > 0.28) || b.body.translation().y < -30) {
        mesh.setMatrixAt(b.slot, hidden);
        free.push(b.slot);
        world.removeRigidBody(b.body);
        balls.splice(i, 1);
      }
    }
    return queue.length > 0 || Math.abs(goal - door) > 0.001 || door !== 0 || balls.some((b) => b.gone || !b.body.isSleeping());
  };

  const place = () => {
    leaf.rotation.z = door;
    for (const b of balls) {
      const p = b.body.translation(), k = b.gone ? Math.max(0.001, 1 - (clock - b.gone) / 0.28) : 1;
      tilt.setFromAxisAngle(size.set(1, 0, 0), b.slot * 1.7);
      q.setFromAxisAngle(axis, b.body.rotation()).multiply(tilt);
      m4.compose(pos.set(p.x, p.y, Z), q, size.set(k, k, k));
      mesh.setMatrixAt(b.slot, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  // ---------- frame ----------
  let raf = 0, before = 0, debt = 0, seen = true, pointer = false, built = false;
  const draw = () => { if (built) { place(); aim(); renderer.render(scene, camera); } };
  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - before) / 1000 || STEP);
    before = now;
    debt += dt;
    let moving = true;   // a frame too short for a step decides nothing
    while (debt >= STEP) { moving = step(); debt -= STEP; }
    if (!pointer) {
      const lead = balls.find((b) => !b.landed);
      if (lead) light.goal = lead.body.translation().x;
    }
    light.x += (light.goal - light.x) * (1 - Math.exp(-dt / 0.22));
    draw();
    if (moving || Math.abs(light.goal - light.x) > 0.01) wake();
  };
  const wake = () => {
    if (raf || !seen || !built) return;
    if (!before || performance.now() - before > 100) { before = performance.now(); debt = 0; }
    raf = requestAnimationFrame(frame);
  };
  const sum = (x: number, y: number) => {
    const p = new THREE.Vector3(x, y, DEPTH).project(camera);
    return [`${((p.x + 1) * 50).toFixed(2)}%`, `${((1 - p.y) * 50).toFixed(2)}%`];
  };
  const fit = () => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, L === SMALL ? 2 : 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), high = (L.top - L.low) / 2, cy = (L.top + L.low) / 2;
    const d = Math.max(L.half / (tan * camera.aspect), high / tan) + DEPTH;
    camera.position.set(0, cy + d * 0.13, d);
    camera.lookAt(0, cy, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const [yx, yy] = sum((L.tray[0] + L.tray[1]) / 2, trayFloor - 1.0), [nx, ny] = sum((L.bin[0] + L.bin[1]) / 2, binFloor - 1.0);
    box.style.setProperty('--yx', yx); box.style.setProperty('--yy', yy);
    box.style.setProperty('--nx', nx); box.style.setProperty('--ny', ny);
    draw();
  };
  new ResizeObserver(fit).observe(box);
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; if (seen) wake(); }).observe(box);
  box.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = box.getBoundingClientRect();
    pointer = true;
    light.goal = ((e.clientX - r.left) / r.width * 2 - 1) * L.half;
    if (calm) { light.x = light.goal; draw(); } else wake();
  });
  box.addEventListener('pointerleave', () => { pointer = false; });

  const readyDoor = world.step.bind(world);
  readyDoor();
  await renderer.compileAsync(scene, camera);
  await pause(box);
  built = true;
  fit();
  canvas.classList.add('is-ready');

  return {
    launch(v) {
      queue.push(v);
      if (!calm) return wake();
      // Less motion: the same physics, but only the result is shown.
      for (let i = 0; i < 1400 && step(); i++);
      light.x = light.goal;
      draw();
    },
  };
}

/** Grey noise stretched along one direction: brushing marks (bump and roughness). */
function brush(flat: number, contrast: number) {
  const n = 256, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  g.fillStyle = '#9a9a9a';
  g.fillRect(0, 0, n, n);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) {
    const v = Math.round(154 + (rnd() - 0.5) * 150 * contrast), len = 20 + rnd() * 130, x = rnd() * n, y = rnd() * n;
    g.strokeStyle = `rgb(${v} ${v} ${v} / 0.35)`;
    g.lineWidth = 0.5 + rnd();
    g.beginPath();
    g.moveTo(x, y);
    const turn = flat < 0.5 ? (rnd() - 0.5) * 0.06 : rnd() * Math.PI;
    g.lineTo(x + Math.cos(turn) * len, y + Math.sin(turn) * len);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
