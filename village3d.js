// KSL home page: a small low-poly 3D village built with Three.js.
// It sits over the drawn SVG village, which stays as the fallback when
// WebGL or the Three.js download is not available.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { garageModel, vehicleModel } from './kit3d.js';

const box = document.getElementById('box');
const svg = document.getElementById('scene');
const labels = [...document.querySelectorAll('.hs')];

function hasGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch (e) { return false; }
}
const dbg = m => { if (window.KSLDBG) window.KSLDBG(m); };
if (box && svg && hasGL()) { try { init(); dbg('GL ok'); } catch (e) { console.warn('3D village off:', e); dbg('INIT ' + e.message); box.classList.remove('gl'); document.querySelector('.gl3d')?.remove(); } } else dbg('no WebGL');

function init() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const darkQ = matchMedia('(prefers-color-scheme: dark)');
  const small = Math.min(innerWidth, innerHeight) < 700;

  const canvas = document.createElement('canvas');
  canvas.className = 'gl3d';
  canvas.setAttribute('aria-hidden', 'true');
  svg.after(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x9fd4f5, 45, 95);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 200);
  const HOME = { pos: new THREE.Vector3(2, 21, 36), target: new THREE.Vector3(1, 1.5, -1) };
  camera.position.copy(HOME.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(HOME.target);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.6;
  controls.minDistance = 12;
  controls.maxDistance = 52;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = 1.32;
  controls.minAzimuthAngle = -1.2;
  controls.maxAzimuthAngle = 1.2;
  controls.update();
  canvas.style.touchAction = 'pan-y'; // vertical swipes still scroll the page on phones

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xe6f4ff, 0x5d7a35, 1.2);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.4);
  sun.position.set(18, 30, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 80 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  const bulbLight = new THREE.PointLight(0xffc860, 0, 9, 1.6);
  bulbLight.position.set(7.4, 1.9, -0.3);
  scene.add(bulbLight);

  // ---------- helpers ----------
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, ...o });
  const mats = {
    wood: M(0x6e4a2c), wood2: M(0xa46c3c), woodDark: M(0x4e3220), roof: M(0xb4542e), roofDark: M(0x8e3e20),
    tank: M(0x2f6fd1, { roughness: 0.45 }), pipe: M(0x8f99a6, { roughness: 0.5, metalness: 0.3 }), red: M(0xd24b3e),
    clay: M(0xa8552f), straw: M(0xe2b94b), ox: M(0xf1ead9), oxDark: M(0xcfc3a8), horn: M(0xe8e0cc), hoof: M(0x5b4a3a),
    leaf: M(0x4f9e3f, { roughness: 0.6 }), leafDark: M(0x3c7f30), palm: M(0x3f8a3a), trunk: M(0x6b4a2f),
    dike: M(0x9b8a55), ground: M(0x7fb24a), road: M(0xc9a56e), rut: M(0xb08c56), lotus: M(0xef8fb0), lotusIn: M(0xf7c6d4),
    hill: M(0x6f9f5f), hill2: M(0x5f8f55), cloud: M(0xffffff, { roughness: 1 }), wire: M(0x333333),
    water: new THREE.MeshStandardMaterial({ color: 0x5aa9c9, roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.92 }),
    paddyWater: new THREE.MeshStandardMaterial({ color: 0x7fc0c8, roughness: 0.2, metalness: 0.05 }),
    drop: new THREE.MeshStandardMaterial({ color: 0xe6f7ff, roughness: 0.02, metalness: 0.1, transparent: true, opacity: 0.6 }),
    win: new THREE.MeshStandardMaterial({ color: 0x3a2a1c, emissive: 0xffd56b, emissiveIntensity: 0, roughness: 0.8 }),
    bulb: new THREE.MeshStandardMaterial({ color: 0x9a8f75, emissive: 0xfff2a8, emissiveIntensity: 0 }),
    stream: new THREE.MeshStandardMaterial({ color: 0x7cc7f0, roughness: 0.1, transparent: true, opacity: 0.75 })
  };
  function mesh(geo, mat, x = 0, y = 0, z = 0, parent = scene, shadow = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (shadow) { m.castShadow = true; m.receiveShadow = true; }
    parent.add(m);
    return m;
  }
  const group = (x = 0, y = 0, z = 0, parent = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

  // ---------- ground, hills, road ----------
  const ground = mesh(new THREE.PlaneGeometry(140, 140), mats.ground, 0, 0, 0, scene, false);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  [[-30, -48, 26, 9, 0], [5, -55, 34, 12, 1], [38, -46, 24, 8, 0], [-55, -40, 20, 7, 1]].forEach(([x, z, sx, sy, k]) => {
    const h = mesh(new THREE.IcosahedronGeometry(1, 1), k ? mats.hill2 : mats.hill, x, 0, z, scene, false);
    h.scale.set(sx, sy, sx * 0.5);
  });
  const road = mesh(new THREE.PlaneGeometry(70, 3.4), mats.road, 0, 0.03, 5.6, scene, false);
  road.rotation.x = -Math.PI / 2; road.receiveShadow = true;
  [5.0, 6.2].forEach(z => { const r = mesh(new THREE.PlaneGeometry(70, 0.25), mats.rut, 0, 0.04, z, scene, false); r.rotation.x = -Math.PI / 2; });

  // ---------- rice paddies with swaying rice ----------
  const windU = { value: 0 };
  const riceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.8 });
  riceMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = windU;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
#ifdef USE_INSTANCING
float ph = instanceMatrix[3].x * 0.45 + instanceMatrix[3].z * 0.3;
#else
float ph = 0.0;
#endif
transformed.x += sin(uTime * 1.5 + ph) * 0.14 * max(position.y, 0.0);
transformed.z += cos(uTime * 1.1 + ph) * 0.06 * max(position.y, 0.0);`);
  };
  const tuft = mergeGeometries([0, 1, 2].map(i => {
    const g = new THREE.ConeGeometry(0.09, 0.85, 3);
    g.translate(0, 0.42, 0); g.rotateZ((i - 1) * 0.25); g.rotateY(i * 2.1);
    return g;
  }));
  const plots = [];
  for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) plots.push({ x: -13.5 + c * 8.6, z: -20 + r * 5.4, w: 8.2, d: 5, flooded: (c === 0 && r === 2) || (c === 3 && r === 0) });
  plots.push({ x: -23, z: -1.5, w: 7, d: 5, flooded: false }, { x: 14.5, z: 10.5, w: 7, d: 5, flooded: true });
  const tuftPos = [];
  plots.forEach(p => {
    const w = mesh(new THREE.PlaneGeometry(p.w - 0.5, p.d - 0.5), mats.paddyWater, p.x, 0.06, p.z, scene, false);
    w.rotation.x = -Math.PI / 2; w.receiveShadow = true;
    [[0, -p.d / 2, p.w, 0.5], [0, p.d / 2, p.w, 0.5], [-p.w / 2, 0, 0.5, p.d], [p.w / 2, 0, 0.5, p.d]].forEach(([dx, dz, sx, sz]) =>
      mesh(new THREE.BoxGeometry(sx, 0.3, sz), mats.dike, p.x + dx, 0.15, p.z + dz, scene, false).receiveShadow = true);
    const step = p.flooded ? 1.3 : 0.62;
    for (let i = -p.w / 2 + 0.6; i < p.w / 2 - 0.4; i += step) for (let j = -p.d / 2 + 0.6; j < p.d / 2 - 0.4; j += step)
      tuftPos.push([p.x + i + (Math.random() - 0.5) * 0.15, p.z + j + (Math.random() - 0.5) * 0.15, p.flooded ? 0.55 : 1]);
  });
  const rice = new THREE.InstancedMesh(tuft, riceMat, tuftPos.length);
  const tmp = new THREE.Object3D(), col = new THREE.Color();
  tuftPos.forEach(([x, z, s], i) => {
    tmp.position.set(x, 0.05, z); tmp.rotation.y = Math.random() * 6.3; tmp.scale.setScalar(s * (0.85 + Math.random() * 0.35)); tmp.updateMatrix();
    rice.setMatrixAt(i, tmp.matrix);
    rice.setColorAt(i, col.setHSL(0.24 + Math.random() * 0.04, 0.6, 0.38 + Math.random() * 0.1));
  });
  rice.castShadow = true; rice.receiveShadow = true;
  scene.add(rice);

  // ---------- sugar palms ----------
  const frondGeo = mergeGeometries(Array.from({ length: 13 }, (_, i) => {
    const g = new THREE.ConeGeometry(0.42, 2.8, 3);
    g.scale(1, 1, 0.22); g.translate(0, 1.4, 0);
    g.rotateZ(0.95 + (i % 3) * 0.32); g.rotateY(i * (Math.PI * 2 / 13));
    return g;
  }));
  const palms = [];
  [[-17, -4.5, 9], [-12, -23, 8], [-3, -24.5, 9.5], [9, -23, 8.5], [17, -14, 9], [16.5, 3, 8], [-18, 9, 7.5], [12.5, -7, 7], [-9, -9, 6.5], [2, -10, 7.5],
   [-24, -26, 7], [22, -27, 7.5], [27, -8, 8], [-27, 4, 8]].forEach(([x, z, h], i) => {
    const g = group(x, 0, z);
    mesh(new THREE.CylinderGeometry(0.16, 0.27, h, 6), mats.trunk, 0, h / 2, 0, g);
    const crown = group(0, h, 0, g);
    mesh(frondGeo, mats.palm, 0, 0, 0, crown);
    mesh(new THREE.IcosahedronGeometry(0.45, 0), mats.leafDark, 0, -0.1, 0, crown);
    crown.rotation.y = i;
    palms.push({ crown, ph: i * 1.7 });
  });

  // ---------- water tower, tap and clay jar ----------
  const tower = group(-6, 0, 0.5);
  [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].forEach(([x, z]) => mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.2, 6), mats.wood, x, 2.6, z, tower));
  [[0, 0.8], [0, -0.8]].forEach(([x, z]) => { const b = mesh(new THREE.BoxGeometry(2.2, 0.1, 0.1), mats.wood, x, 2.6, z, tower); b.rotation.z = 0.62; });
  mesh(new THREE.BoxGeometry(2.2, 0.22, 2.2), mats.wood, 0, 5.3, 0, tower);
  const tank = mesh(new THREE.CylinderGeometry(1, 1, 1.7, 14), mats.tank, 0, 6.25, 0, tower);
  mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 12), mats.tank, 0, 7.2, 0, tower);
  [5.85, 6.65].forEach(y => mesh(new THREE.TorusGeometry(1.01, 0.04, 4, 20), mats.tank, 0, y, 0, tower).rotation.x = Math.PI / 2);
  const pipePath = new THREE.CatmullRomCurve3([new THREE.Vector3(0.6, 5.4, 0.85), new THREE.Vector3(0.85, 5.0, 0.9), new THREE.Vector3(0.85, 2.1, 0.9), new THREE.Vector3(1.05, 1.85, 0.95), new THREE.Vector3(1.45, 1.85, 0.95)], false, 'catmullrom', 0.1);
  mesh(new THREE.TubeGeometry(pipePath, 24, 0.07, 6), mats.pipe, 0, 0, 0, tower);
  mesh(new THREE.BoxGeometry(0.2, 0.18, 0.18), mats.pipe, 1.5, 1.82, 0.95, tower);
  mesh(new THREE.BoxGeometry(0.06, 0.18, 0.22), mats.red, 1.48, 2.0, 0.95, tower);
  const jarPts = [[0, 0], [0.42, 0.02], [0.62, 0.35], [0.6, 0.72], [0.4, 0.98], [0.36, 1.06], [0.42, 1.12], [0.38, 1.16]].map(([a, b]) => new THREE.Vector2(a, b));
  const jar = mesh(new THREE.LatheGeometry(jarPts, 12), mats.clay, 1.58, 0, 0.95, tower);
  jar.material.side = THREE.DoubleSide;
  const stream = mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.62, 6), mats.stream, 1.6, 1.43, 0.95, tower, false);
  stream.visible = false;
  const drops = Array.from({ length: 5 }, () => { const d = mesh(new THREE.SphereGeometry(0.06, 6, 4), mats.stream, 1.6, 1.6, 0.95, tower, false); d.visible = false; return d; });
  const tankRipple = mesh(new THREE.TorusGeometry(0.7, 0.03, 4, 20), mats.stream, 0, 7.12, 0, tower, false);
  tankRipple.rotation.x = Math.PI / 2; tankRipple.visible = false;

  // ---------- stilt house with power line ----------
  const house = group(6.5, 0, -1.2);
  [-2.6, -0.9, 0.9, 2.6].forEach(x => [-1.6, 1.6].forEach(z => mesh(new THREE.CylinderGeometry(0.13, 0.15, 2.2, 6), mats.wood, x, 1.1, z, house)));
  mesh(new THREE.BoxGeometry(6.2, 0.25, 4), mats.woodDark, 0, 2.3, 0, house);
  mesh(new THREE.BoxGeometry(5.6, 2.2, 3.6), mats.wood2, 0, 3.52, 0, house);
  [2.95, 3.55, 4.15].forEach(y => mesh(new THREE.BoxGeometry(5.64, 0.04, 3.64), mats.wood, 0, y, 0, house, false));
  const wins = [-1.65, 1.65].map(x => mesh(new THREE.BoxGeometry(0.95, 0.85, 0.06), mats.win, x, 3.65, 1.81, house, false));
  [-1.65, 1.65].forEach(x => [-0.72, 0.72].forEach(dx => mesh(new THREE.BoxGeometry(0.46, 0.85, 0.05), mats.wood, x + dx, 3.65, 1.86, house)));
  [-0.28, 0.28].forEach(dx => [-1.65, 1.65].forEach(x => mesh(new THREE.BoxGeometry(0.05, 0.85, 0.08), mats.wood, x + dx, 3.65, 1.84, house, false)));
  mesh(new THREE.BoxGeometry(0.85, 1.6, 0.06), mats.woodDark, 0, 3.25, 1.82, house);
  const roofShape = new THREE.Shape([new THREE.Vector2(-2.75, 0), new THREE.Vector2(2.75, 0), new THREE.Vector2(0, 2.6)]);
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 6.8, bevelEnabled: false });
  roofGeo.translate(0, 0, -3.4); roofGeo.rotateY(Math.PI / 2);
  mesh(roofGeo, mats.roof, 0, 4.6, 0, house);
  const gable = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-1.7, 0.1), new THREE.Vector2(1.7, 0.1), new THREE.Vector2(0, 1.7)]));
  [3.42, -3.42].forEach((x, k) => { const gm = mesh(gable, mats.roofDark, x, 4.6, 0, house, false); gm.rotation.y = k ? -Math.PI / 2 : Math.PI / 2; });
  [3.4, -3.4].forEach(x => { const f = mesh(new THREE.ConeGeometry(0.12, 0.9, 5), mats.roofDark, x, 7.55, 0, house); f.rotation.z = x > 0 ? -0.5 : 0.5; });
  const ladder = group(0, 0, 2.55, house); ladder.rotation.x = -0.32;
  [-0.38, 0.38].forEach(x => mesh(new THREE.BoxGeometry(0.08, 2.5, 0.08), mats.wood, x, 1.2, 0, ladder));
  for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(0.76, 0.06, 0.08), mats.wood, 0, 0.3 + i * 0.45, 0, ladder);
  const ham = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-2.6, 1.55, -1.6), new THREE.Vector3(-1.75, 0.6, -1.6), new THREE.Vector3(-0.9, 1.55, -1.6));
  mesh(new THREE.TubeGeometry(ham, 12, 0.09, 5), mats.red, 0, 0, 0, house);
  mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35), mats.wire, 0.9, 1.98, 0.9, house, false);
  const bulb = mesh(new THREE.SphereGeometry(0.13, 8, 6), mats.bulb, 0.9, 1.75, 0.9, house, false);
  const pole = group(12.5, 0, 1.5);
  mesh(new THREE.CylinderGeometry(0.12, 0.16, 7.8, 6), mats.wood, 0, 3.9, 0, pole);
  mesh(new THREE.BoxGeometry(1.7, 0.12, 0.12), mats.wood, 0, 7.4, 0, pole);
  const wire1 = new THREE.QuadraticBezierCurve3(new THREE.Vector3(11.8, 7.4, 1.5), new THREE.Vector3(10.6, 5.6, 0.9), new THREE.Vector3(9.2, 4.6, 0.6));
  mesh(new THREE.TubeGeometry(wire1, 16, 0.025, 4), mats.wire, 0, 0, 0, scene, false);
  const wire2 = new THREE.QuadraticBezierCurve3(new THREE.Vector3(13.3, 7.4, 1.5), new THREE.Vector3(18, 6.2, -6), new THREE.Vector3(22, 7.6, -14));
  mesh(new THREE.TubeGeometry(wire2, 16, 0.025, 4), mats.wire, 0, 0, 0, scene, false);
  [[3, 0.9, 1.4], [10.8, 0.7, -3.6], [-9.6, 0.8, 2.6]].forEach(([x, s, z]) => mesh(new THREE.IcosahedronGeometry(s, 0), mats.leaf, x, s * 0.7, z));

  // ---------- ox cart ----------
  const cart = group(-7, 0, 5.6);
  const bed = group(0, 0, 0, cart);
  mesh(new THREE.BoxGeometry(2.5, 0.22, 1.5), mats.wood2, 0, 1.15, 0, bed);
  [-0.75, 0.75].forEach(z => mesh(new THREE.BoxGeometry(2.5, 0.3, 0.08), mats.wood, 0, 1.38, z, bed));
  const load = mesh(new THREE.SphereGeometry(1, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), mats.straw, 0, 1.28, 0, bed);
  load.scale.set(1.2, 0.85, 0.72);
  mesh(new THREE.BoxGeometry(2.8, 0.1, 0.1), mats.wood, 2.5, 1.05, 0, cart);
  mesh(new THREE.BoxGeometry(0.12, 0.12, 1.7), mats.wood, 3.85, 1.72, 0, cart);
  const wheels = [-0.88, 0.88].map(z => {
    const w = group(0, 0.78, z, cart);
    mesh(new THREE.TorusGeometry(0.72, 0.07, 5, 16), mats.wood, 0, 0, 0, w);
    for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(1.4, 0.06, 0.06), mats.wood, 0, 0, 0, w).rotation.z = i * Math.PI / 4;
    mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 8), mats.wood, 0, 0, 0, w).rotation.x = Math.PI / 2;
    return w;
  });
  const oxLegs = [];
  [-0.48, 0.48].forEach((z, k) => {
    const ox = group(4.6, 0, z, cart);
    const body = mesh(new THREE.CapsuleGeometry(0.4, 1.25, 3, 8), k ? mats.oxDark : mats.ox, 0, 1.3, 0, ox); body.rotation.z = Math.PI / 2;
    mesh(new THREE.SphereGeometry(0.3, 6, 5), k ? mats.oxDark : mats.ox, 0.45, 1.72, 0, ox);
    const head = mesh(new THREE.BoxGeometry(0.62, 0.42, 0.4), k ? mats.oxDark : mats.ox, 1.25, 1.42, 0, ox); head.rotation.z = -0.35;
    [-0.16, 0.16].forEach(hz => { const h = mesh(new THREE.ConeGeometry(0.05, 0.32, 4), mats.horn, 1.08, 1.78, hz, ox); h.rotation.x = hz > 0 ? 0.5 : -0.5; });
    mesh(new THREE.SphereGeometry(0.06, 4, 3), mats.hoof, 1.5, 1.4, 0.15, ox, false);
    [[-0.6, -0.2], [-0.6, 0.2], [0.6, -0.2], [0.6, 0.2]].forEach(([lx, lz], j) => {
      const leg = group(lx, 1.0, lz, ox);
      mesh(new THREE.CylinderGeometry(0.08, 0.07, 1.0, 5), mats.ox, 0, -0.5, 0, leg);
      mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 5), mats.hoof, 0, -0.98, 0, leg);
      oxLegs.push({ leg, ph: j % 2 ? Math.PI : 0 });
    });
    const tail = mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.8, 4), mats.ox, -1.1, 1.05, 0, ox); tail.rotation.z = -0.2;
  });
  [[-14, 9.5, 1.3, 2.3], [-11.6, 11, 0.9, 1.6]].forEach(([x, z, r, h]) => mesh(new THREE.ConeGeometry(r, h, 9), mats.straw, x, h / 2, z));

  // ---------- lotus pond with a water drop ----------
  const pond = mesh(new THREE.CircleGeometry(4.6, 28), mats.water, 5.8, 0.05, 11, scene, false);
  pond.rotation.x = -Math.PI / 2; pond.scale.set(1, 0.68, 1); pond.receiveShadow = true;
  const rim = mesh(new THREE.RingGeometry(4.55, 4.95, 28), mats.dike, 5.8, 0.045, 11, scene, false);
  rim.rotation.x = -Math.PI / 2; rim.scale.set(1, 0.68, 1);
  const leafGeo = new THREE.CylinderGeometry(1, 1, 0.05, 16, 1, false, 0.25, Math.PI * 2 - 0.5);
  [[4.1, 10.2, 1.15], [7.6, 11.3, 0.8], [8.4, 9.8, 0.6], [5.6, 12.4, 0.7], [3.3, 12, 0.5], [6.4, 9.3, 0.45]].forEach(([x, z, r], i) => {
    const l = mesh(leafGeo, i ? mats.leaf : mats.leafDark, x, 0.1 + i * 0.003, z, scene, false);
    l.scale.set(r, 1, r); l.rotation.y = i * 1.3; l.receiveShadow = true;
  });
  const flower = group(7.9, 0, 10.9);
  mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 4), mats.leafDark, 0, 0.55, 0, flower);
  for (let i = 0; i < 7; i++) {
    const p = mesh(new THREE.ConeGeometry(0.16, 0.6, 4), i % 2 ? mats.lotusIn : mats.lotus, 0, 1.25, 0, flower);
    p.geometry.translate(0, 0.25, 0); p.rotation.set(0.5, i * 0.9, 0, 'YXZ');
  }
  const dropG = group(4.25, 0.3, 10.0);
  const drop = mesh(new THREE.SphereGeometry(0.24, 14, 10), mats.drop, 0, 0, 0, dropG, false);
  drop.scale.set(1, 0.8, 1);
  mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), -0.08, 0.1, 0.08, dropG, false);

  // ---------- clouds ----------
  const clouds = [[-20, 20, -30], [12, 23, -36], [30, 19, -22]].map(([x, y, z]) => {
    const g = group(x, y, z);
    [[0, 0, 0, 2.2], [2, -0.3, 0.4, 1.7], [-2, -0.4, 0, 1.6], [0.8, 0.8, -0.3, 1.5]].forEach(([a, b, c, r]) => { const s = mesh(new THREE.IcosahedronGeometry(r, 1), mats.cloud, a, b, c, g, false); s.scale.y = 0.6; });
    return g;
  });

  // ---------- repair garage with a car on its hydraulic lift ----------
  const garageG = group(-0.9, 0, -1.6);
  garageG.scale.setScalar(0.8);
  const garage = garageModel(garageG);
  garage.ride.add(vehicleModel('c'));
  let liftH = 0.35;

  // ---------- story spots ----------
  const spots = [
    { act: 'water', anchor: new THREE.Vector3(-6, 8.4, 0.5), focus: new THREE.Vector3(-5.4, 3.8, 0.8), dist: 21, pick: tower },
    { act: 'cart', anchor: new THREE.Vector3(0, 3.4, 0), focus: new THREE.Vector3(-4.4, 1.2, 5.6), dist: 19, pick: cart, follow: cart },
    { act: 'drop', anchor: new THREE.Vector3(4.25, 1.9, 10), focus: new THREE.Vector3(4.6, 0.4, 10.2), dist: 9, pick: dropG },
    { act: 'garage', anchor: new THREE.Vector3(-0.9, 3.9, -1.2), focus: new THREE.Vector3(-0.7, 1.2, -1.0), dist: 10.5, pick: garageG, dir: new THREE.Vector3(0.18, 0.2, 1).normalize() },
    { act: 'house', anchor: new THREE.Vector3(6.5, 8.3, -1.2), focus: new THREE.Vector3(6.5, 4.2, -1.2), dist: 25, pick: house }
  ];
  const pickables = spots.map((s, i) => { s.pick.traverse(o => { o.userData.spot = i; }); return s.pick; });
  pickables.push(pond); pond.userData.spot = 2;

  // ---------- time of day ----------
  const looks = {
    day: { sky: 0x9fd4f5, hemi: 1.2, sun: 2.4, sunCol: 0xfff0d6, sunPos: [18, 30, 14], win: 0, bulb: 0, light: 0 },
    dusk: { sky: 0x3b3a6e, hemi: 0.35, sun: 0.7, sunCol: 0xff9a5a, sunPos: [26, 8, 4], win: 2.6, bulb: 3, light: 6 },
    night: { sky: 0x152245, hemi: 0.6, sun: 0.9, sunCol: 0x9fb4e8, sunPos: [-14, 26, 10], win: 1.8, bulb: 2.2, light: 4 }
  };
  const cur = { sky: new THREE.Color(looks.day.sky), hemi: 1.2, sun: 2.4, sunCol: new THREE.Color(looks.day.sunCol), sunPos: new THREE.Vector3(...looks.day.sunPos), win: 0, bulb: 0, light: 0 };
  let act = null;
  ['water', 'cart', 'drop', 'garage', 'house'].forEach(a => { if (box.classList.contains('act-' + a)) act = a; });
  function lookTarget() { return act === 'house' ? (darkQ.matches ? looks.night : looks.dusk) : (darkQ.matches ? looks.night : looks.day); }
  function applyLook(k) {
    const t = lookTarget(), c2 = new THREE.Color();
    cur.sky.lerp(c2.set(t.sky), k); cur.sunCol.lerp(c2.set(t.sunCol), k); cur.sunPos.lerp(new THREE.Vector3(...t.sunPos), k);
    ['hemi', 'sun', 'win', 'bulb', 'light'].forEach(p => { cur[p] += (t[p] - cur[p]) * k; });
    scene.background = cur.sky; scene.fog.color.copy(cur.sky);
    hemi.intensity = cur.hemi; sun.intensity = cur.sun; sun.color.copy(cur.sunCol); sun.position.copy(cur.sunPos);
    mats.win.emissiveIntensity = cur.win; mats.bulb.emissiveIntensity = cur.bulb; bulbLight.intensity = cur.light;
  }
  applyLook(1);

  // ---------- camera moves for the story ----------
  let fly = null, userMoved = false;
  function flyTo(i) {
    const s = i == null ? null : spots[i];
    const target = s ? s.focus.clone() : HOME.target.clone();
    const dir = s && s.dir ? s.dir.clone() : camera.position.clone().sub(controls.target).normalize();
    if (!(s && s.dir) && dir.y < 0.45) { dir.y = 0.45; dir.normalize(); }
    const offset = s ? dir.multiplyScalar(s.dist) : HOME.pos.clone().sub(HOME.target);
    fly = { target, pos: target.clone().add(offset), offset, follow: !!(s && s.follow) };
  }
  controls.addEventListener('start', () => { fly = null; userMoved = true; box.classList.add('moved'); });
  document.addEventListener('ksl-act', e => {
    act = e.detail || null;
    const i = spots.findIndex(s => s.act === act);
    flyTo(i < 0 ? null : i);
    kick();
  });
  if (act) { const i = spots.findIndex(s => s.act === act); const s = spots[i]; controls.target.copy(s.focus); camera.position.copy(s.focus.clone().add((s.dir || HOME.pos.clone().sub(HOME.target).normalize()).clone().multiplyScalar(s.dist))); }

  // ---------- tap an object to open its story ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, true)[0];
    if (hit && hit.object.userData.spot != null) labels[hit.object.userData.spot].click();
  });

  // ---------- size, visibility, loop ----------
  function resize() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    kick();
  }
  new ResizeObserver(resize).observe(box);
  let onScreen = true, running = false;
  new IntersectionObserver(es => { onScreen = es[0].isIntersecting; kick(); }).observe(box);
  document.addEventListener('visibilitychange', kick);
  darkQ.addEventListener && darkQ.addEventListener('change', kick);
  function kick() { if (!running && onScreen && !document.hidden) { running = true; requestAnimationFrame(frame); } }

  const v = new THREE.Vector3(), clock = new THREE.Clock();
  let cartX = 0, wheelAng = 0;
  function placeLabels() {
    spots.forEach((s, i) => {
      v.copy(s.anchor);
      if (s.follow) s.follow.localToWorld(v);
      v.project(camera);
      const el = labels[i];
      const show = v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15;
      el.style.setProperty('--x', Math.min(94, Math.max(6, (v.x + 1) * 50)) + '%');
      el.style.setProperty('--y', Math.min(95, Math.max(5, (1 - v.y) * 50)) + '%');
      el.style.visibility = show ? '' : 'hidden';
    });
  }
  function frame() {
    if (!onScreen || document.hidden) { running = false; return; }
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (!still) {
      windU.value = t;
      palms.forEach(p => { p.crown.rotation.z = Math.sin(t * 0.8 + p.ph) * 0.04; p.crown.rotation.x = Math.cos(t * 0.6 + p.ph) * 0.03; });
      clouds.forEach((c, i) => { c.position.x += dt * (0.4 + i * 0.15); if (c.position.x > 45) c.position.x = -45; });
    }
    // water story: tap pours into the jar
    const pour = act === 'water';
    stream.visible = pour; tankRipple.visible = pour;
    drops.forEach((d, i) => { d.visible = pour && !still; if (pour) d.position.y = 1.75 - ((t * 1.4 + i / 5) % 1) * 0.65; });
    if (pour) tankRipple.scale.setScalar(0.6 + ((t * 0.7) % 1) * 0.5);
    // cart story: oxen pull the cart along the road
    const goal = act === 'cart' && !still ? 3.5 + Math.sin(t * 0.5) * 2.5 : 0;
    const before = cartX;
    cartX += (goal - cartX) * Math.min(1, dt * 1.5);
    cart.position.x = -7 + cartX;
    wheelAng -= (cartX - before) / 0.72;
    wheels.forEach(w => { w.rotation.z = wheelAng; });
    const walking = Math.abs(cartX - before) > 0.0005;
    oxLegs.forEach(o => { o.leg.rotation.z = walking ? Math.sin(t * 7 + o.ph) * 0.35 : o.leg.rotation.z * 0.8; });
    // garage story: a few pushes on the hand pump lift the car
    const up = act === 'garage' ? (still ? 1.1 : 0.75 + Math.sin(t * 0.7) * 0.45) : 0.35;
    liftH += (up - liftH) * Math.min(1, dt * 2);
    garage.setLift(liftH, act === 'garage' && !still ? Math.abs(Math.sin(t * 4)) : 0);
    // drop story: the drop grows like a magnifier
    const ds = act === 'drop' ? 2.1 + (still ? 0 : Math.sin(t * 2) * 0.12) : 1;
    dropG.scale.setScalar(dropG.scale.x + (ds - dropG.scale.x) * Math.min(1, dt * 4));
    applyLook(still ? 1 : Math.min(1, dt * 2.5));
    if (fly) {
      if (fly.follow) { fly.target.set(cart.position.x + 2.6, 1.2, cart.position.z); fly.pos.copy(fly.target).add(fly.offset); }
      const k = still ? 1 : Math.min(1, dt * 2.2);
      controls.target.lerp(fly.target, k); camera.position.lerp(fly.pos, k);
      if (!fly.follow && camera.position.distanceTo(fly.pos) < 0.05) fly = null;
    }
    controls.update();
    renderer.render(scene, camera);
    placeLabels();
    requestAnimationFrame(frame);
  }
  box.classList.add('gl');
  resize();
  kick();
}
