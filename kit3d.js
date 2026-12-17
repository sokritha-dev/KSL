// KSL shared 3D kit for the labs: a small Three.js stage in the same
// low-poly style and colours as the village on the home page.
// Each lab module builds its own object (the water tank, the stilt house)
// on top of this stage. Without WebGL the labs keep their 2D drawings.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE, mergeGeometries };

export function hasGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch (e) { return false; }
}

export const LOOKS = {
  day: { sky: 0x9fd4f5, hemi: 1.2, sun: 2.4, sunCol: 0xfff0d6, sunPos: [18, 30, 14] },
  dusk: { sky: 0x3b3a6e, hemi: 0.55, sun: 0.75, sunCol: 0xff9a5a, sunPos: [26, 8, 6] },
  night: { sky: 0x152245, hemi: 0.6, sun: 0.9, sunCol: 0x9fb4e8, sunPos: [-14, 26, 10] },
  blackout: { sky: 0x23264a, hemi: 0.42, sun: 0.45, sunCol: 0xa9b8ff, sunPos: [-10, 22, 14] }
};

export function makeMats() {
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, ...o });
  return {
    M,
    wood: M(0x6e4a2c), wood2: M(0xa46c3c), woodDark: M(0x4e3220), roof: M(0xb4542e), roofDark: M(0x8e3e20),
    tank: M(0x2f6fd1, { roughness: 0.45 }), pipe: M(0x8f99a6, { roughness: 0.5, metalness: 0.3 }), red: M(0xd24b3e),
    clay: M(0xa8552f), straw: M(0xe2b94b), leaf: M(0x4f9e3f, { roughness: 0.6 }), leafDark: M(0x3c7f30),
    palm: M(0x3f8a3a), trunk: M(0x6b4a2f), dike: M(0x9b8a55), ground: M(0x7fb24a), road: M(0xc9a56e),
    hill: M(0x6f9f5f), hill2: M(0x5f8f55), cloud: M(0xffffff, { roughness: 1 }), wire: M(0x333333),
    white: M(0xf4f1e8), metal: M(0xb9c2cc, { roughness: 0.35, metalness: 0.5 }), black: M(0x222222),
    paddyWater: new THREE.MeshStandardMaterial({ color: 0x7fc0c8, roughness: 0.2, metalness: 0.05 })
  };
}

// host: an element that is position:relative; the canvas and label layer go inside it.
export function makeStage(host, opt = {}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const canvas = document.createElement('canvas');
  canvas.className = 'c3d';
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const layer = document.createElement('div');
  layer.className = 'l3d';
  host.append(layer);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x9fd4f5, opt.fogNear || 40, opt.fogFar || 90);
  const camera = new THREE.PerspectiveCamera(opt.fov || 40, 1, 0.1, 200);
  const home = opt.home;
  camera.position.copy(home.pos);
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(home.target);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.6;
  Object.assign(controls, { minDistance: 4, maxDistance: 30, minPolarAngle: 0.3, maxPolarAngle: 1.45, minAzimuthAngle: -1.1, maxAzimuthAngle: 1.1 }, opt.limits || {});
  controls.update();
  canvas.style.touchAction = 'pan-y'; // vertical swipes still scroll the page on phones

  const hemi = new THREE.HemisphereLight(0xe6f4ff, 0x5d7a35, 1.2);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.4);
  sun.castShadow = true;
  const sm = small ? 1024 : 2048, sb = opt.shadowBox || 12;
  sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -sb, right: sb, top: sb, bottom: -sb, near: 1, far: 90 });
  sun.shadow.bias = -0.0008;
  scene.add(sun, sun.target);
  if (opt.shadowCenter) sun.target.position.copy(opt.shadowCenter);

  const mats = makeMats();
  const mesh = (geo, mat, x = 0, y = 0, z = 0, parent = scene, shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (shadow) { m.castShadow = true; m.receiveShadow = true; }
    parent.add(m);
    return m;
  };
  const group = (x = 0, y = 0, z = 0, parent = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

  // ---- time of day ----
  let look = LOOKS[opt.look || 'day'];
  const cur = { sky: new THREE.Color(look.sky), sunCol: new THREE.Color(look.sunCol), sunPos: new THREE.Vector3(...look.sunPos), hemi: look.hemi, sun: look.sun };
  function applyLook(k) {
    const c2 = new THREE.Color();
    cur.sky.lerp(c2.set(look.sky), k); cur.sunCol.lerp(c2.set(look.sunCol), k);
    cur.sunPos.lerp(new THREE.Vector3(...look.sunPos), k);
    cur.hemi += (look.hemi - cur.hemi) * k; cur.sun += (look.sun - cur.sun) * k;
    scene.background = cur.sky; scene.fog.color.copy(cur.sky);
    hemi.intensity = cur.hemi; sun.intensity = cur.sun; sun.color.copy(cur.sunCol);
    sun.position.copy(sun.target.position).add(cur.sunPos);
  }
  applyLook(1);

  // ---- HTML labels pinned to 3D points ----
  const labels = [];
  const v = new THREE.Vector3();
  function label(cls = '') {
    const el = document.createElement('span'), b = document.createElement('b');
    el.className = 'lb3 ' + cls;
    el.append(b);
    layer.append(el);
    const L = { el, at: new THREE.Vector3(), obj: null, on: true, text(h) { if (el._h !== h) { b.innerHTML = h; el._h = h; } return L; }, show(x) { L.on = !!x; return L; } };
    labels.push(L);
    return L;
  }
  function placeLabels() {
    const w = host.clientWidth, h = host.clientHeight;
    labels.forEach(L => {
      v.copy(L.at);
      if (L.obj) L.obj.localToWorld(v);
      v.project(camera);
      const show = L.on && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      L.el.style.visibility = show ? '' : 'hidden';
      if (show) L.el.style.transform = `translate(${((v.x + 1) * 0.5 * w).toFixed(1)}px,${((1 - v.y) * 0.5 * h).toFixed(1)}px)`;
    });
  }

  // ---- tap on objects ----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const picks = [];
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(picks.map(p => p.obj), true);
    for (const hit of hits) {
      let o = hit.object;
      while (o && !o.userData.pick) o = o.parent;
      if (o && o.visible !== false) { o.userData.pick(); kick(); return; }
    }
  });
  function pick(obj, fn) { obj.userData.pick = fn; picks.push({ obj }); }

  // ---- loop ----
  const frames = [];
  const clock = new THREE.Clock();
  let onScreen = true, running = false;
  function shown() { return onScreen && !document.hidden && host.offsetParent !== null; }
  // on narrow screens, step the camera back so the whole object still fits across
  let moved = false;
  controls.addEventListener('start', () => { moved = true; });
  const fit = () => Math.min(1.5, Math.max(1, (opt.wide || 0) / camera.aspect));
  function homeAt(v) { return v.copy(home.pos).sub(home.target).multiplyScalar(fit()).add(home.target); }
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (!moved) { homeAt(camera.position); controls.target.copy(home.target); controls.update(); }
    kick();
  }
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(es => { onScreen = es[0].isIntersecting; kick(); }).observe(host);
  document.addEventListener('visibilitychange', kick);
  function kick() { if (!running && shown()) { running = true; clock.getDelta(); requestAnimationFrame(frame); } }
  function step(dt, t) {
    frames.forEach(f => f(dt, t, still));
    applyLook(still ? 1 : Math.min(1, dt * 2.5));
    controls.update();
    renderer.render(scene, camera);
    placeLabels();
  }
  function frame() {
    if (!shown()) { running = false; return; }
    const dt = Math.min(clock.getDelta(), 0.05);
    step(dt, clock.elapsedTime);
    requestAnimationFrame(frame);
  }
  function setLook(name) { look = LOOKS[name] || LOOKS.day; kick(); }
  function reset() { moved = false; homeAt(camera.position); controls.target.copy(home.target); controls.update(); kick(); }

  const stage = { homeAt, fit, sun, scene, camera, controls, renderer, canvas, host, mats, mesh, group, label, pick, kick, resize, setLook, reset, still, small, onFrame: f => frames.push(f), step };
  window.__ksl3d = stage; // handy when checking the scene from the console
  resize();
  return stage;
}

// Rice paddies, sugar palms, hills and clouds around the lab object, like the village.
export function backdrop(st, o = {}) {
  const { scene, mats, mesh, group } = st;
  const ground = mesh(new THREE.PlaneGeometry(160, 160), mats.ground, 0, 0, 0, scene, false);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  (o.hills || [[-30, -48, 26, 9, 0], [5, -55, 34, 12, 1], [38, -46, 24, 8, 0], [-55, -40, 20, 7, 1]]).forEach(([x, z, sx, sy, k]) => {
    const h = mesh(new THREE.IcosahedronGeometry(1, 1), k ? mats.hill2 : mats.hill, x, 0, z, scene, false);
    h.scale.set(sx, sy, sx * 0.5);
  });
  if (o.road) { const r = mesh(new THREE.PlaneGeometry(70, 3.4), mats.road, o.road[0], 0.03, o.road[1], scene, false); r.rotation.x = -Math.PI / 2; r.receiveShadow = true; }

  // paddies with swaying rice
  const windU = { value: 0 };
  const riceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.8 });
  riceMat.onBeforeCompile = sh => {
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
  const tuftPos = [];
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  (o.paddies || []).forEach(([x, z, w, d, flooded]) => {
    const wm = mesh(new THREE.PlaneGeometry(w - 0.5, d - 0.5), mats.paddyWater, x, 0.06, z, scene, false);
    wm.rotation.x = -Math.PI / 2; wm.receiveShadow = true;
    [[0, -d / 2, w, 0.5], [0, d / 2, w, 0.5], [-w / 2, 0, 0.5, d], [w / 2, 0, 0.5, d]].forEach(([dx, dz, sx, sz]) =>
      mesh(new THREE.BoxGeometry(sx, 0.3, sz), mats.dike, x + dx, 0.15, z + dz, scene, false).receiveShadow = true);
    const step = flooded ? 1.3 : 0.7;
    for (let i = -w / 2 + 0.6; i < w / 2 - 0.4; i += step) for (let j = -d / 2 + 0.6; j < d / 2 - 0.4; j += step)
      tuftPos.push([x + i + (rnd() - 0.5) * 0.15, z + j + (rnd() - 0.5) * 0.15, flooded ? 0.55 : 1]);
  });
  if (tuftPos.length) {
    const rice = new THREE.InstancedMesh(tuft, riceMat, tuftPos.length);
    const tmp = new THREE.Object3D(), col = new THREE.Color();
    tuftPos.forEach(([x, z, s], i) => {
      tmp.position.set(x, 0.05, z); tmp.rotation.y = rnd() * 6.3; tmp.scale.setScalar(s * (0.85 + rnd() * 0.35)); tmp.updateMatrix();
      rice.setMatrixAt(i, tmp.matrix);
      rice.setColorAt(i, col.setHSL(0.24 + rnd() * 0.04, 0.6, 0.38 + rnd() * 0.1));
    });
    rice.castShadow = true; rice.receiveShadow = true;
    scene.add(rice);
  }

  // sugar palms
  const frondGeo = mergeGeometries(Array.from({ length: 13 }, (_, i) => {
    const g = new THREE.ConeGeometry(0.42, 2.8, 3);
    g.scale(1, 1, 0.22); g.translate(0, 1.4, 0);
    g.rotateZ(0.95 + (i % 3) * 0.32); g.rotateY(i * (Math.PI * 2 / 13));
    return g;
  }));
  const palms = (o.palms || []).map(([x, z, h], i) => {
    const g = group(x, 0, z);
    mesh(new THREE.CylinderGeometry(0.16, 0.27, h, 6), mats.trunk, 0, h / 2, 0, g);
    const crown = group(0, h, 0, g);
    mesh(frondGeo, mats.palm, 0, 0, 0, crown);
    mesh(new THREE.IcosahedronGeometry(0.45, 0), mats.leafDark, 0, -0.1, 0, crown);
    crown.rotation.y = i;
    return { crown, ph: i * 1.7 };
  });
  (o.bushes || []).forEach(([x, z, s]) => mesh(new THREE.IcosahedronGeometry(s, 0), mats.leaf, x, s * 0.7, z));

  const clouds = (o.clouds || [[-20, 20, -30], [12, 23, -36], [30, 19, -22]]).map(([x, y, z]) => {
    const g = group(x, y, z);
    [[0, 0, 0, 2.2], [2, -0.3, 0.4, 1.7], [-2, -0.4, 0, 1.6], [0.8, 0.8, -0.3, 1.5]].forEach(([a, b, c, r]) => { const s = mesh(new THREE.IcosahedronGeometry(r, 1), mats.cloud, a, b, c, g, false); s.scale.y = 0.6; });
    return g;
  });

  st.onFrame((dt, t, still) => {
    if (still) return;
    windU.value = t;
    palms.forEach(p => { p.crown.rotation.z = Math.sin(t * 0.8 + p.ph) * 0.04; p.crown.rotation.x = Math.cos(t * 0.6 + p.ph) * 0.03; });
    clouds.forEach((c, i) => { c.position.x += dt * (0.4 + i * 0.15); if (c.position.x > 45) c.position.x = -45; });
  });
  return { ground, palms, clouds };
}

// A 3D arrow made of a cylinder and a cone, pointing along +Y before rotation.
export function arrowGeo(len, r = 0.03) {
  const head = Math.min(0.16, len * 0.45);
  const shaft = new THREE.CylinderGeometry(r, r, Math.max(0.001, len - head), 6);
  shaft.translate(0, (len - head) / 2, 0);
  const cone = new THREE.ConeGeometry(r * 2.6, head, 8);
  cone.translate(0, len - head / 2, 0);
  return mergeGeometries([shaft.toNonIndexed(), cone.toNonIndexed()]);
}

// Wire the lab page to its 3D module: the lab script publishes its state
// on window.__labState and with a 'lab-state' event; taps in 3D go back as 'lab-act'.
export function connect(onState) {
  if (window.__labState) onState(window.__labState);
  document.addEventListener('lab-state', e => onState(e.detail));
}
export const act = detail => document.dispatchEvent(new CustomEvent('lab-act', { detail }));
export const ready = () => document.dispatchEvent(new CustomEvent('lab3d-ready'));
export const KM = '០១២៣៤៥៦៧៨៩';
export const kd = s => String(s).replace(/[0-9]/g, d => KM[d]);

// ---------- the village repair garage with its hydraulic car lift ----------
// Used by the home page (as a story spot) and by the pressure lab (car lift view).
// Local frame: floor centre at the origin, open front facing +z.
// The big lift cylinder is under the platform at x = 0; the hand pump stands at the front right.
export function garageModel(parent, o = {}) {
  const M = (color, x = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, ...x });
  const mat = {
    slab: M(0x9a9a94), tin: M(0x8fa3b0, { metalness: 0.3, roughness: 0.5 }), tinDark: M(0x6e8290, { metalness: 0.3 }),
    post: M(0x55606b, { metalness: 0.4, roughness: 0.5 }), plank: M(0xa46c3c), plankDark: M(0x6e4a2c),
    steel: M(0xc0c7cf, { metalness: 0.6, roughness: 0.35 }), yellow: M(0xf2b632, { roughness: 0.6 }), oil: M(0xd9a520, { roughness: 0.3, transparent: true, opacity: 0.85 }),
    red: M(0xd24b3e), black: M(0x222222), tire: M(0x2a2a2a), drum: M(0x2f6fd1), sign: M(0xd9822b)
  };
  const mesh = (geo, m, x, y, z, p, sh = true) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); if (sh) { k.castShadow = true; k.receiveShadow = true; } p.add(k); return k; };
  const grp = (x, y, z, p) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const W = 6.6, D = 4.6, H = 3.5;
  const root = grp(0, 0, 0, parent);
  mesh(new THREE.BoxGeometry(W + 0.4, 0.12, D + 0.6), mat.slab, 0, 0.06, 0.2, root).receiveShadow = true;
  [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]].forEach(([x, z]) => mesh(new THREE.BoxGeometry(0.14, H, 0.14), mat.post, x, H / 2 + 0.12, z, root));
  const roof = mesh(new THREE.BoxGeometry(W + 0.8, 0.07, D + 1.0), mat.tin, 0, H + 0.2, 0.2, root);
  roof.rotation.x = 0.09;
  for (let x = -W / 2 - 0.3; x <= W / 2 + 0.31; x += 0.45) { const r = mesh(new THREE.BoxGeometry(0.06, 0.05, D + 1.0), mat.tinDark, x, H + 0.25, 0.2, root, false); r.rotation.x = 0.09; }
  mesh(new THREE.BoxGeometry(W, H, 0.08), mat.plank, 0, H / 2 + 0.12, -D / 2, root);
  for (let y = 0.6; y < H; y += 0.55) mesh(new THREE.BoxGeometry(W, 0.03, 0.03), mat.plankDark, 0, y, -D / 2 + 0.05, root, false);
  mesh(new THREE.BoxGeometry(0.08, H, D), mat.plank, -W / 2, H / 2 + 0.12, 0, root);
  // sign over the front: a wrench on orange
  const sign = grp(0, H + 0.75, D / 2 + 0.45, root);
  mesh(new THREE.BoxGeometry(2.4, 0.6, 0.06), mat.sign, 0, 0, 0, sign);
  const wr = grp(0, 0, 0.05, sign); wr.rotation.z = 0.5;
  mesh(new THREE.BoxGeometry(0.9, 0.09, 0.02), mat.steel, 0, 0, 0, wr, false);
  mesh(new THREE.TorusGeometry(0.12, 0.04, 5, 10, 4.6), mat.steel, 0.52, 0, 0, wr, false);
  mesh(new THREE.TorusGeometry(0.1, 0.035, 5, 10), mat.steel, -0.5, 0, 0, wr, false);
  // tyres, an oil drum and a tool board on the back wall
  [0, 0.25, 0.5].forEach(y => mesh(new THREE.TorusGeometry(0.36, 0.13, 6, 14), mat.tire, -W / 2 + 0.6, 0.25 + y, -D / 2 + 0.7, root).rotation.x = Math.PI / 2);
  mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.9, 12), mat.drum, W / 2 - 0.55, 0.57, -D / 2 + 0.55, root);
  mesh(new THREE.BoxGeometry(1.6, 0.9, 0.04), mat.plankDark, 1.3, 1.9, -D / 2 + 0.06, root);
  [[0.8, 2.1], [1.15, 1.8], [1.5, 2.05], [1.85, 1.75]].forEach(([x, y]) => mesh(new THREE.BoxGeometry(0.05, 0.4, 0.04), mat.steel, x, y, -D / 2 + 0.1, root, false));

  // ---- the lift: big cylinder in a pit, platform on its piston ----
  const PY = 0.12; // floor top
  const big = grp(0, PY, -0.1, root);
  const collar = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 20), mat.post, 0, 0.03, 0, big);
  const ram = mesh(new THREE.CylinderGeometry(1, 1, 1, 20), mat.steel.clone(), 0, 0, 0, big); // radius and height set by setBig / setLift
  const lift = grp(0, 0, 0, big); // platform + vehicle ride on this
  const PL = o.platLen || 4.6;
  const plat = mesh(new THREE.BoxGeometry(PL, 0.12, 1.9), mat.yellow, 0, 0.06, 0, lift);
  [-0.7, 0.7].forEach(z => mesh(new THREE.BoxGeometry(PL, 0.08, 0.36), mat.post, 0, 0.16, z, lift));
  const ride = grp(0, 0.2, 0, lift);
  // ---- hand pump at the front right, with a T-handle plunger ----
  const pump = grp(W / 2 - 1.0, PY, D / 2 - 0.55, root);
  const pCyl = mesh(new THREE.CylinderGeometry(1, 1, 0.9, 16), new THREE.MeshStandardMaterial({ color: 0x8fa3b0, metalness: 0.3, roughness: 0.4, transparent: true, opacity: 0.55, depthWrite: false }), 0, 0.45, 0, pump, false);
  const pOil = mesh(new THREE.CylinderGeometry(1, 1, 1, 16), mat.oil, 0, 0, 0, pump, false);
  const plunger = grp(0, 0, 0, pump);
  const pHead = mesh(new THREE.CylinderGeometry(1, 1, 0.05, 16), mat.red, 0, 0, 0, plunger, false);
  mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8), mat.steel, 0, 0.35, 0, plunger, false);
  mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), mat.black, 0, 0.72, 0, plunger);
  // oil pipe along the floor from the pump to the lift cylinder
  const pipe = new THREE.CatmullRomCurve3([new THREE.Vector3(W / 2 - 1.0, PY + 0.05, D / 2 - 0.55), new THREE.Vector3(W / 2 - 1.0, PY + 0.05, 0.9), new THREE.Vector3(0.6, PY + 0.05, 0.9), new THREE.Vector3(0.35, PY + 0.05, -0.1)]);
  const oilMat = mat.oil.clone(); oilMat.emissive = new THREE.Color(0); 
  const pipeMesh = mesh(new THREE.TubeGeometry(pipe, 24, 0.05, 6), oilMat, 0, 0, 0, root, false);
  let r1 = 0.08, r2 = 0.3;
  function setPump(r) { r1 = r; pCyl.scale.set(r + 0.02, 1, r + 0.02); pOil.scale.set(r, 1, r); pHead.scale.set(r, 1, r); }
  function setBig(r) { r2 = r; collar.scale.set((r + 0.12) / 0.5, 1, (r + 0.12) / 0.5); ram.scale.x = ram.scale.z = r; }
  // h: height of the platform's underside above the floor (m); k: plunger push 0..1 (0.2 m stroke)
  function setLift(h, k = 0) {
    lift.position.y = h; ram.scale.y = h; ram.position.y = h / 2;
    const top = 0.9 - 0.06 - 0.2 * k;
    plunger.position.y = top; pOil.scale.y = top; pOil.position.y = top / 2;
  }
  setPump(0.08); setBig(0.3); setLift(0.55);
  return { root, lift, ride, plat, pump, plunger, big, pipe, pipeMesh, oilMat, setPump, setBig, setLift, W, D, H, PY, mat };
}

// Low-poly vehicles for the lift, sitting on y = 0 and facing +x: 'm' motorbike, 'c' car, 't' truck.
export function vehicleModel(kind) {
  const M = (color, x = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.6, ...x });
  const g = new THREE.Group();
  const add = (geo, m, x, y, z) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; g.add(k); return k; };
  const tire = M(0x222222), hub = M(0xc0c7cf, { metalness: 0.5 }), glass = M(0x9fd0f0, { roughness: 0.1, metalness: 0.2 });
  const wheel = (x, z, r, w) => { const t = add(new THREE.CylinderGeometry(r, r, w, 14), tire, x, r, z); t.rotation.x = Math.PI / 2; const h = add(new THREE.CylinderGeometry(r * 0.45, r * 0.45, w + 0.02, 10), hub, x, r, z); h.rotation.x = Math.PI / 2; };
  if (kind === 'm') {
    const body = M(0xd24b3e);
    wheel(-0.65, 0, 0.3, 0.1); wheel(0.65, 0, 0.3, 0.1);
    add(new THREE.BoxGeometry(1.0, 0.25, 0.3), body, 0, 0.6, 0);
    add(new THREE.BoxGeometry(0.6, 0.1, 0.28), M(0x222222), -0.2, 0.78, 0);
    const fork = add(new THREE.BoxGeometry(0.06, 0.65, 0.06), hub, 0.6, 0.6, 0); fork.rotation.z = -0.35;
    add(new THREE.BoxGeometry(0.06, 0.06, 0.6), M(0x222222), 0.72, 0.95, 0);
    g.userData.len = 1.9;
  } else if (kind === 't') {
    const body = M(0x2f6fd1), box = M(0xe2b94b);
    [-1.7, -0.6, 1.7].forEach(x => [-0.85, 0.85].forEach(z => wheel(x, z, 0.45, 0.32)));
    add(new THREE.BoxGeometry(5.0, 0.3, 1.9), M(0x333333), -0.1, 0.65, 0);
    add(new THREE.BoxGeometry(3.4, 1.9, 2.1), box, -0.85, 1.75, 0);
    add(new THREE.BoxGeometry(1.4, 1.6, 2.0), body, 1.75, 1.6, 0);
    add(new THREE.BoxGeometry(0.06, 0.7, 1.7), glass, 2.46, 1.95, 0);
    g.scale.setScalar(0.78); // a small village lorry, so it fits under the garage roof
    g.userData.len = 4.1;
  } else {
    const body = M(0xf4f1e8);
    [-1.25, 1.25].forEach(x => [-0.78, 0.78].forEach(z => wheel(x, z, 0.33, 0.24)));
    add(new THREE.BoxGeometry(4.1, 0.6, 1.72), body, 0, 0.72, 0);
    const cab = add(new THREE.BoxGeometry(2.1, 0.55, 1.6), body, -0.25, 1.28, 0);
    add(new THREE.BoxGeometry(0.06, 0.45, 1.5), glass, 0.82, 1.28, 0).rotation.z = -0.5;
    add(new THREE.BoxGeometry(1.9, 0.4, 1.62), glass, -0.3, 1.3, 0);
    add(new THREE.BoxGeometry(0.1, 0.12, 1.4), M(0xd24b3e), -2.06, 0.85, 0);
    g.userData.len = 4.1;
  }
  return g;
}
