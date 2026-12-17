// Pressure lab in 3D: the village water tank on its tall legs, from the
// home page story. The lab page's own controls drive it (depth of the gauge,
// liquid, gauge mouth direction, the three holes, pressure arrows).
// Physics as in the 2D view: p = d × h; a jet from a hole at depth h leaves at
// v = √(2gh) and lands 2√(h × H) away, H = height of the hole above the ground.
import { THREE, hasGL, makeStage, backdrop, arrowGeo, connect, ready, kd, garageModel, vehicleModel } from '../kit3d.js';

const host = document.getElementById('s3d');
const lab = document.getElementById('lab');
if (host && hasGL()) {
  try { init(); lab.classList.add('gl'); ready(); }
  catch (e) { console.warn('3D tank off:', e); host.querySelector('canvas')?.remove(); lab.classList.remove('gl'); }
}

function init() {
  const LIQ = { o: 0xf0cf5a, w: 0x4aa3ff, s: 0x2b8aa6 };
  const HOLES = [0.2, 0.5, 0.8];
  const G = 10; // m/s², as in the lessons (1 kg weighs 10 N)
  const GX = 40; // the repair garage stands further down the road
  const LEG = 4, R = 0.8, TH = 1.15, Y0 = LEG + 0.08, YS = Y0 + 1.0; // tank bottom, water surface
  const VIEWS = {
    tank: { pos: new THREE.Vector3(1.9, 5.85, 4.9), target: new THREE.Vector3(-0.1, 4.6, 0.3) },
    jets: { pos: new THREE.Vector3(-4.8, 6.4, 10.4), target: new THREE.Vector3(1.2, 3.0, 1.3) },
    lift: { pos: new THREE.Vector3(GX + 3.2, 3.4, 9.6), target: new THREE.Vector3(GX + 1.0, 1.35, 0.3) }
  };
  const SHADE = { tank: new THREE.Vector3(0, 0, 1.5), lift: new THREE.Vector3(GX, 0, 0) };
  const st = makeStage(host, {
    home: VIEWS.tank, look: 'day', shadowBox: 9, shadowCenter: new THREE.Vector3(0, 0, 1.5),
    limits: { minDistance: 3.2, maxDistance: 22, maxPolarAngle: 1.5 }
  });
  const { scene, mats, mesh, group, label } = st;

  backdrop(st, {
    paddies: [[-9, -8, 7, 5, 0], [-1.5, -8.5, 7, 5, 1], [6, -8, 7, 5, 0], [-9, -2.6, 6, 4.6, 0], [10, 4, 6, 5, 1], [-8, 9, 6, 5, 0]],
    palms: [[-6.5, -5, 8.5], [5.5, -3.5, 7.5], [-12, -13, 9], [3, -14, 8], [13, -10, 8.5], [-9, 4, 7], [12.5, -1, 7.5], [-14, 2, 8]],
    bushes: [[2.6, -1.6, 0.8], [-2.8, 2.6, 0.7], [4.4, 7.6, 0.9]],
    road: [0, 10]
  });
  backdrop(st, { hills: [], clouds: [], paddies: [[GX - 6, -9, 7, 5, 1], [GX + 2, -9, 7, 5, 0], [GX + 10, -8, 6, 5, 0]],
    palms: [[GX - 6, -4.5, 8], [GX + 6, -4, 7.5], [GX - 9, 2, 7], [GX + 9.5, 3, 8], [GX + 3, -12, 8.5]], bushes: [[GX - 4.6, 2.8, 0.8], [GX + 4.8, 3.2, 0.7]], road: [GX, 6.2] });
  // the family's stilt house in the distance
  const far = group(9.5, 0, -6);
  [-1.8, 0, 1.8].forEach(x => [-1.1, 1.1].forEach(z => mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.8, 6), mats.wood, x, 0.9, z, far)));
  mesh(new THREE.BoxGeometry(4.2, 1.7, 2.6), mats.wood2, 0, 2.65, 0, far);
  const rs = new THREE.Shape([new THREE.Vector2(-2, 0), new THREE.Vector2(2, 0), new THREE.Vector2(0, 1.9)]);
  const rg = new THREE.ExtrudeGeometry(rs, { depth: 5, bevelEnabled: false }); rg.translate(0, 0, -2.5); rg.rotateY(Math.PI / 2);
  mesh(rg, mats.roof, 0, 3.5, 0, far);

  // ---------- tower ----------
  const tower = group(0, 0, 0);
  [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]].forEach(([x, z]) => mesh(new THREE.CylinderGeometry(0.09, 0.12, LEG, 6), mats.wood, x, LEG / 2, z, tower));
  [[0, 0.75, 0], [0, -0.75, 0], [0.75, 0, 1], [-0.75, 0, 1]].forEach(([x, z, k]) => [1.3, 2.9].forEach((y, j) => {
    const b = mesh(new THREE.BoxGeometry(2.1, 0.08, 0.08), mats.wood, x, y, z, tower);
    if (k) b.rotation.y = Math.PI / 2;
    b.rotation[k ? 'x' : 'z'] = j ? -0.62 : 0.62;
  }));
  mesh(new THREE.BoxGeometry(2.0, 0.16, 2.0), mats.wood, 0, LEG, 0, tower);
  // ladder on the back left
  const lad = group(-1.05, 0, -0.55, tower); lad.rotation.z = -0.12;
  [-0.22, 0.22].forEach(z => mesh(new THREE.BoxGeometry(0.06, LEG, 0.06), mats.woodDark, 0, LEG / 2, z, lad));
  for (let i = 0; i < 9; i++) mesh(new THREE.BoxGeometry(0.05, 0.05, 0.44), mats.woodDark, 0, 0.35 + i * 0.42, 0, lad);

  // ---------- tank, cut away at the front ----------
  const tankBack = new THREE.MeshStandardMaterial({ color: 0x2f6fd1, roughness: 0.5, side: THREE.DoubleSide, flatShading: true });
  const tankGlass = new THREE.MeshStandardMaterial({ color: 0x8fc4ff, roughness: 0.15, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
  mesh(new THREE.CylinderGeometry(R, R, TH, 28, 1, true, Math.PI / 2, Math.PI), tankBack, 0, Y0 + TH / 2, 0, tower);
  const glass = mesh(new THREE.CylinderGeometry(R, R, TH, 28, 1, true, -Math.PI / 2, Math.PI), tankGlass, 0, Y0 + TH / 2, 0, tower, false);
  glass.renderOrder = 3;
  mesh(new THREE.CylinderGeometry(R, R, 0.06, 28), tankBack, 0, Y0 - 0.03, 0, tower);
  [Y0, Y0 + TH].forEach(y => mesh(new THREE.TorusGeometry(R, 0.035, 5, 32), mats.tank, 0, y, 0, tower).rotation.x = Math.PI / 2);
  // cut edges of the front, so the eye reads it as a cutaway
  [-1, 1].forEach(s => mesh(new THREE.BoxGeometry(0.04, TH, 0.04), mats.tank, s * R, Y0 + TH / 2, 0, tower));

  // liquid
  const liqMat = new THREE.MeshStandardMaterial({ color: LIQ.w, roughness: 0.2, transparent: true, opacity: 0.55, depthWrite: false, emissive: 0x000000 });
  const liquid = mesh(new THREE.CylinderGeometry(R - 0.03, R - 0.03, 1.0, 28), liqMat, 0, Y0 + 0.5, 0, tower, false);
  liquid.renderOrder = 2;
  const ripple = mesh(new THREE.TorusGeometry(0.3, 0.012, 4, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }), -0.35, YS + 0.005, -0.25, tower, false);
  ripple.rotation.x = Math.PI / 2; ripple.visible = false;

  // depth ruler on the inside back wall, facing the viewer
  const rulerMat = new THREE.MeshStandardMaterial({ color: 0xfff7e0, roughness: 0.8, emissive: 0x000000 });
  const ruler = group(-0.5, 0, -0.5, tower);
  ruler.rotation.y = 0.75;
  mesh(new THREE.BoxGeometry(0.16, 1.08, 0.03), rulerMat, 0, YS - 0.5, 0, ruler, false);
  for (let i = 0; i <= 10; i++) mesh(new THREE.BoxGeometry(i % 5 ? 0.06 : 0.12, 0.012, 0.01), mats.black, 0.02, YS - i / 10, 0.02, ruler, false);
  [0, 0.5, 1].forEach(d => { const L = label('rul r'); L.at.set(-0.09, YS - d, 0.02); L.obj = ruler; L.text(kd(d) + (d === 1 ? ' m' : '')); });

  // inlet pipe over the rim (it keeps the tank full while the holes are open)
  const inlet = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.9, 0, -1.2), new THREE.Vector3(-1.9, LEG + 1.6, -1.2), new THREE.Vector3(-1.2, Y0 + TH + 0.3, -0.7), new THREE.Vector3(-0.45, Y0 + TH + 0.12, -0.3)]);
  mesh(new THREE.TubeGeometry(inlet, 30, 0.05, 6), mats.pipe, 0, 0, 0, tower);
  const inflow = mesh(new THREE.CylinderGeometry(0.035, 0.045, Y0 + TH + 0.1 - YS, 6), new THREE.MeshStandardMaterial({ color: 0x7cc7f0, transparent: true, opacity: 0.75 }), -0.42, (Y0 + TH + 0.1 + YS) / 2, -0.28, tower, false);
  inflow.visible = false;

  // outlet pipe, tap and clay jar like on the home page
  const outlet = new THREE.CatmullRomCurve3([new THREE.Vector3(0.45, Y0, -0.45), new THREE.Vector3(0.62, LEG - 0.2, -0.75), new THREE.Vector3(0.78, 1.1, -0.78), new THREE.Vector3(1.0, 0.92, -0.85), new THREE.Vector3(1.35, 0.92, -0.85)], false, 'catmullrom', 0.1);
  mesh(new THREE.TubeGeometry(outlet, 30, 0.05, 6), mats.pipe, 0, 0, 0, tower);
  mesh(new THREE.BoxGeometry(0.16, 0.14, 0.14), mats.pipe, 1.4, 0.9, -0.85, tower);
  mesh(new THREE.BoxGeometry(0.05, 0.14, 0.18), mats.red, 1.38, 1.04, -0.85, tower);
  const jarPts = [[0, 0], [0.32, 0.02], [0.47, 0.27], [0.45, 0.55], [0.3, 0.74], [0.27, 0.8], [0.32, 0.85], [0.29, 0.88]].map(([a, b]) => new THREE.Vector2(a, b));
  const jar = mesh(new THREE.LatheGeometry(jarPts, 12), mats.clay, 1.48, 0, -0.85, tower);
  jar.material = mats.clay.clone(); jar.material.side = THREE.DoubleSide;

  // ---------- holes, plugs and jets on the front ----------
  const TH0 = 0.85; // holes sit on the front right, clear of the gauge
  const nrm = new THREE.Vector3(Math.sin(TH0), 0, Math.cos(TH0));
  const holeAt = dp => new THREE.Vector3(R * nrm.x, YS - dp, R * nrm.z);
  const plugMat = mats.red;
  const jetMat = new THREE.MeshStandardMaterial({ color: LIQ.w, roughness: 0.1, transparent: true, opacity: 0.7 });
  const holes = HOLES.map(dp => {
    const p = holeAt(dp);
    const plug = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 8), plugMat, p.x, p.y, p.z, tower, false);
    plug.lookAt(p.clone().add(nrm).add(new THREE.Vector3(0, 0, 0))); plug.rotateX(Math.PI / 2);
    mesh(new THREE.TorusGeometry(0.05, 0.015, 4, 10), mats.black, p.x, p.y, p.z, tower, false).lookAt(p.clone().add(nrm));
    // trajectory
    const H = p.y, v0 = Math.sqrt(2 * G * dp), tf = Math.sqrt(2 * H / G), range = v0 * tf;
    const pts = [];
    for (let i = 0; i <= 24; i++) { const s = tf * i / 24; pts.push(p.clone().addScaledVector(nrm, v0 * s).add(new THREE.Vector3(0, -0.5 * G * s * s, 0))); }
    const curve = new THREE.CatmullRomCurve3(pts);
    const jet = mesh(new THREE.TubeGeometry(curve, 40, 0.045 + 0.03 * dp, 6), jetMat, 0, 0, 0, tower, false);
    const land = pts[pts.length - 1];
    const pud = mesh(new THREE.CircleGeometry(0.28 + 0.18 * dp, 16), jetMat, land.x, 0.03, land.z, tower, false);
    pud.rotation.x = -Math.PI / 2; pud.scale.set(1.4, 1, 1);
    const RL = label('rng c'); RL.at.set(land.x, 0.5, land.z);
    RL.text(kd(fmt(range)) + ' m');
    return { dp, plug, jet, pud, RL, curve, speed: v0, range };
  });
  // flowing drops along the jets
  const DROPS = 10;
  const dropMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshStandardMaterial({ color: 0xe8f6ff, roughness: 0.1 }), DROPS * 3);
  dropMesh.frustumCulled = false; tower.add(dropMesh);

  // ---------- gauge: probe on a rod, tube, dial ----------
  const PX = -0.05, PZ = 0.2, TOP = Y0 + TH + 0.18;
  mesh(new THREE.BoxGeometry(2.1, 0.08, 0.1), mats.woodDark, PX, Y0 + TH + 0.22, PZ, tower);
  [-1, 1].forEach(s => mesh(new THREE.BoxGeometry(0.08, 0.32, 0.08), mats.woodDark, PX + s * 0.95, Y0 + TH + 0.06, PZ, tower));
  const rod = mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 6), mats.metal, PX, 0, PZ, tower, false);
  const probe = group(PX, 0, PZ, tower);
  const funnel = mesh(new THREE.ConeGeometry(0.11, 0.16, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0x4a4f57, side: THREE.DoubleSide, roughness: 0.5 }), 0, 0, 0, probe, false);
  const memb = mesh(new THREE.CircleGeometry(0.105, 14), new THREE.MeshStandardMaterial({ color: 0xe04a7a, side: THREE.DoubleSide }), 0, 0, 0, probe, false);
  const hL = label('h'); hL.obj = probe;
  // dial gauge on a post at the platform's front left corner
  const dial = group(-1.12, LEG + 1.05, 0.72, tower);
  dial.rotation.y = 0.3;
  mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.0, 6), mats.woodDark, 0, -0.55, -0.06, dial);
  const face = document.createElement('canvas'); face.width = face.height = 256;
  const fx = face.getContext('2d');
  fx.fillStyle = '#fbfaf5'; fx.beginPath(); fx.arc(128, 128, 126, 0, 7); fx.fill();
  fx.strokeStyle = '#333'; fx.lineWidth = 6;
  for (let i = 0; i <= 12; i++) { const a = (-60 + 10 * i) * Math.PI / 180, r1 = i % 2 ? 88 : 78; fx.beginPath(); fx.moveTo(128 + r1 * Math.sin(a), 150 - r1 * Math.cos(a)); fx.lineTo(128 + 102 * Math.sin(a), 150 - 102 * Math.cos(a)); fx.stroke(); }
  fx.lineWidth = 10; fx.strokeStyle = '#c62828'; fx.beginPath(); fx.arc(128, 150, 112, (-90 + 40) * Math.PI / 180, (-90 + 60) * Math.PI / 180); fx.stroke();
  fx.fillStyle = '#333'; fx.font = 'bold 34px sans-serif'; fx.textAlign = 'center'; fx.fillText('Pa', 128, 212);
  const faceTex = new THREE.CanvasTexture(face); faceTex.colorSpace = THREE.SRGBColorSpace;
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x3d4450, metalness: 0.4, roughness: 0.4, emissive: 0x000000 });
  mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 24), rimMat, 0, 0, -0.02, dial).rotation.x = Math.PI / 2;
  mesh(new THREE.CircleGeometry(0.27, 24), new THREE.MeshBasicMaterial({ map: faceTex }), 0, 0, 0.035, dial, false);
  const needle = group(0, -0.042, 0.045, dial);
  mesh(new THREE.BoxGeometry(0.018, 0.22, 0.012), mats.red, 0, 0.1, 0, needle, false);
  mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10), mats.black, 0, 0, 0, needle, false).rotation.x = Math.PI / 2;
  const pL = label('p c'); pL.obj = dial; pL.at.set(0, -0.4, 0.05);
  const tubePts = [new THREE.Vector3(PX, TOP, PZ), new THREE.Vector3(PX - 0.05, TOP + 0.35, PZ + 0.1), new THREE.Vector3(-0.8, TOP + 0.3, 0.6), new THREE.Vector3(-1.1, LEG + 1.05, 0.66)];
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tubePts), 24, 0.025, 6), new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.6 }), 0, 0, 0, tower, false);

  // ---------- pressure arrows (rebuilt on change) ----------
  const arrowMat = new THREE.MeshStandardMaterial({ color: 0xd32f2f, emissive: 0x5a0000, roughness: 0.5 });
  const arrows = group(0, 0, 0, tower);
  function buildArrows(d) {
    arrows.children.forEach(c => c.geometry.dispose()); arrows.clear();
    for (let i = 1; i <= 5; i++) {
      const dp = i / 5, len = 0.07 + 0.38 * d * dp / 12000, y = YS - dp + (i === 5 ? 0.05 : 0);
      [-1, 1].forEach(s => { const a = mesh(arrowGeo(len, 0.016), arrowMat, s * (R - 0.04 - len), y, 0, arrows, false); a.rotation.z = -s * Math.PI / 2; });
    }
    [-0.4, 0, 0.4].forEach(x => { const len = 0.07 + 0.38 * d / 12000; const a = mesh(arrowGeo(len, 0.016), arrowMat, x, Y0 + 0.02 + len, 0.1, arrows, false); a.rotation.z = Math.PI; });
  }

  // ---------- the village repair garage: hydraulic car lift (the lab's “ម៉ាស៊ីនលើក” view) ----------
  const garageG = group(GX, 0, -0.4);
  const gar = garageModel(garageG);
  const cars = { m: vehicleModel('m'), c: vehicleModel('c'), t: vehicleModel('t') };
  Object.values(cars).forEach(v => { v.visible = false; gar.ride.add(v); });
  const fMat = new THREE.MeshStandardMaterial({ color: 0xd32f2f, emissive: 0x5a0000, roughness: 0.5 });
  const f1A = mesh(arrowGeo(0.5, 0.03), fMat, 0, 0, 0, gar.pump, false); f1A.rotation.z = Math.PI;
  const f2A = mesh(arrowGeo(0.5, 0.045), fMat, 0, 0, 0, gar.big, false);
  const handleMat = gar.plunger.children[2].material;
  const F1L = label('p'); F1L.obj = gar.plunger; F1L.at.set(0.3, 0.75, 0);
  const pPL = label('rng c'); pPL.obj = garageG; pPL.at.copy(gar.pipe.getPointAt(0.3)).add(new THREE.Vector3(0, 0.2, 0));
  const F2L = label('p r'); F2L.obj = gar.big;
  const WL = label('bi c'); WL.obj = gar.lift;
  const upL = label('h'); upL.obj = gar.lift; upL.at.set(-1.2, 0.1, 1.0);
  let carKey = '', f1Len = -1, f2Len = -1;
  function applyLift(s) {
    const P = s.P, m = s.pm;
    gar.setPump(Math.sqrt(m.s1 / Math.PI)); gar.setBig(Math.sqrt(m.s2 / Math.PI));
    if (carKey !== P.load) { carKey = P.load; Object.entries(cars).forEach(([k, v]) => { v.visible = k === P.load; }); }
    const h = 0.8 + P.lift / 100; // the lift rises up to 20 cm, true to scale
    gar.setLift(h, s.pk || 0);
    const l1 = 0.15 + 0.55 * Math.min(1, P.F / 1000);
    if (l1 !== f1Len) { f1Len = l1; f1A.geometry.dispose(); f1A.geometry = arrowGeo(l1, 0.03); }
    f1A.visible = P.F > 0; f1A.position.set(0, gar.plunger.position.y + 0.8 + l1, 0);
    const l2 = 0.12 + 0.3 * Math.min(1, Math.log10(1 + m.F2 / 1000) / Math.log10(51));
    if (l2 !== f2Len) { f2Len = l2; f2A.geometry.dispose(); f2A.geometry = arrowGeo(l2, 0.045); }
    f2A.position.set(Math.sqrt(m.s2 / Math.PI) + 0.12, Math.max(0.02, h - l2 - 0.02), 0);
    F1L.text('F₁ = ' + kd(group3(P.F)) + ' N');
    pPL.text('p = ' + kd(group3(m.p)) + ' Pa');
    F2L.at.set(-Math.sqrt(m.s2 / Math.PI) - 0.1, h * 0.45, 0.3); F2L.text('F₂ = ' + kd(group3(m.F2)) + ' N');
    WL.at.set(0, 0.2 + (P.load === 't' ? 2.35 : P.load === 'c' ? 1.75 : 1.2), 0); WL.text('W = ' + kd(group3(m.W)) + ' N');
    upL.show(P.lift > 0).text('↑ ' + kd(fmt(P.lift)) + ' cm');
  }

  // ---------- state from the lab page ----------
  let S = null, fly = null, userMoved = false;
  st.controls.addEventListener('start', () => { fly = null; userMoved = true; });
  function flyTo(name) { if (userMoved) return; fly = VIEWS[name]; st.kick(); }
  let view = '';
  function snap(name) { const v = VIEWS[name]; st.camera.position.copy(v.pos); st.controls.target.copy(v.target); st.controls.update(); fly = null; userMoved = false; }
  function apply(s) {
    const prev = S; S = s;
    if (s.view !== view) {
      view = s.view;
      const lift = view === 'press';
      st.sun.target.position.copy(lift ? SHADE.lift : SHADE.tank);
      if (lift) snap('lift'); else snap(s.J.holes ? 'jets' : 'tank');
      host.setAttribute('aria-label', lift ? 'The village repair garage with its hydraulic car lift, in 3D' : 'The village water tank in 3D');
    }
    if (s.P) applyLift(s);
    const J = s.J, d = s.d;
    liqMat.color.setHex(LIQ[J.liq]); jetMat.color.setHex(LIQ[J.liq]);
    // probe at depth h, its mouth turned down, sideways or up
    const yp = YS - J.h;
    rod.scale.y = TOP - yp; rod.position.y = (TOP + yp) / 2;
    probe.position.y = yp;
    funnel.rotation.set(0, 0, 0); memb.rotation.set(0, 0, 0);
    if (J.dir === 'd') { funnel.position.set(0, -0.06, 0); funnel.rotation.x = Math.PI; memb.position.set(0, -0.14, 0); memb.rotation.x = Math.PI / 2; }
    else if (J.dir === 'u') { funnel.position.set(0, 0.06, 0); memb.position.set(0, 0.14, 0); memb.rotation.x = -Math.PI / 2; }
    else { funnel.position.set(0.07, 0, 0); funnel.rotation.z = -Math.PI / 2; memb.position.set(0.15, 0, 0); memb.rotation.y = Math.PI / 2; }
    hL.at.set(0.13, 0, 0); hL.text('h = ' + kd(fmt(J.h)) + ' m');
    pL.text('p = ' + kd(group3(J.h * d)) + ' Pa');
    holes.forEach(H => { H.plug.visible = !J.holes; H.jet.visible = H.pud.visible = !!J.holes; H.RL.show(!!J.holes); });
    inflow.visible = ripple.visible = !!J.holes;
    arrows.visible = !!J.arrows;
    if (J.arrows && (!prev || prev.J.arrows !== J.arrows || prev.d !== d)) buildArrows(d);
    if (prev && prev.J.holes !== J.holes && view === 'jar') flyTo(J.holes ? 'jets' : 'tank');
    st.kick();
  }

  // ---------- animation ----------
  const tmp = new THREE.Object3D();
  let needleA = -60;
  st.onFrame((dt, t, still) => {
    if (!S) return;
    const p = S.J.h * S.d, target = -60 + 120 * Math.min(1, p / 12000);
    needleA += (target - needleA) * (still ? 1 : Math.min(1, dt * 6));
    needle.rotation.z = -needleA * Math.PI / 180;
    let n = 0;
    if (S.J.holes) {
      holes.forEach(H => {
        for (let i = 0; i < DROPS; i++) {
          const u = still ? i / DROPS : ((t * H.speed / 3.2 + i / DROPS) % 1);
          tmp.position.copy(H.curve.getPointAt(u)); tmp.scale.setScalar(0.8 + 0.6 * H.dp); tmp.updateMatrix();
          dropMesh.setMatrixAt(n++, tmp.matrix);
        }
      });
      if (!still) ripple.scale.setScalar(0.6 + ((t * 0.8) % 1) * 1.1);
    }
    dropMesh.count = n; dropMesh.instanceMatrix.needsUpdate = true;
    // gentle highlight when a word under the picture is tapped
    const pulse = 0.25 + 0.25 * Math.sin(t * 6);
    rimMat.emissive.setHex(S.HL === 'p' ? 0xffb300 : 0); rimMat.emissiveIntensity = pulse * 3;
    rulerMat.emissive.setHex(S.HL === 'h' ? 0xffb300 : 0); rulerMat.emissiveIntensity = pulse;
    liqMat.emissive.setHex(S.HL === 'd' ? 0x3a6dff : 0); liqMat.emissiveIntensity = pulse;
    gar.oilMat.emissive.setHex(S.HL === 'P' || (S.HL === 'p' && view === 'press') ? 0xffb300 : 0); gar.oilMat.emissiveIntensity = pulse * 2;
    handleMat.emissive && handleMat.emissive.setHex(S.HL === 'F' ? 0xffb300 : 0); handleMat.emissiveIntensity = pulse * 3;
    if (fly) {
      const k = still ? 1 : Math.min(1, dt * 2.2);
      st.controls.target.lerp(fly.target, k); st.camera.position.lerp(fly.pos, k);
      if (st.camera.position.distanceTo(fly.pos) < 0.03) fly = null;
    }
  });

  connect(apply);
  const back = () => { userMoved = false; flyTo(view === 'press' ? 'lift' : S && S.J.holes ? 'jets' : 'tank'); };
  document.getElementById('s3r')?.addEventListener('click', back);
  document.getElementById('jr')?.addEventListener('click', () => setTimeout(back));
}

function fmt(x) { return String(Math.round(x * 100) / 100); }
function group3(x) { x = Math.round(x); const s = String(x); return s.length > 4 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : s; }
